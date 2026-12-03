import { NextResponse } from "next/server";
import { getDb } from "@/lib/database";
import { hashPassword } from "@/lib/auth";
import { getSession, setSessionCookie } from "@/lib/session";

interface UserProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: "Teacher" | "Student";
  bio: string;
  avatar_url: string;
  created_at: string;
  updated_at: string;
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const db = await getDb();
  const user = await db.get<UserProfileRow>(
    "SELECT id, full_name, email, role, bio, avatar_url, created_at, updated_at FROM users WHERE id = ?",
    [session.id]
  );

  if (!user) {
    return NextResponse.json({ success: false, error: "User not found." }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    user: {
      id: user.id,
      name: user.full_name,
      email: user.email,
      role: user.role,
      bio: user.bio || "",
      avatarUrl: user.avatar_url || "",
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    },
  });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { fullName, email, bio, avatarUrl, password } = body;

    const db = await getDb();
    const current = await db.get<UserProfileRow>(
      "SELECT id, full_name, email, role, bio, avatar_url, created_at FROM users WHERE id = ?",
      [session.id]
    );

    if (!current) {
      return NextResponse.json({ success: false, error: "User not found." }, { status: 404 });
    }

    const nextName = typeof fullName === "string" && fullName.trim().length >= 2 ? fullName.trim() : current.full_name;
    const nextEmail = typeof email === "string" && email.trim() ? email.trim().toLowerCase() : current.email;
    const nextBio = typeof bio === "string" ? bio.trim() : current.bio;
    const nextAvatar = typeof avatarUrl === "string" ? avatarUrl.trim() : (current.avatar_url || "");
    const now = new Date().toISOString();

    if (nextEmail !== current.email) {
      const conflict = await db.get("SELECT id FROM users WHERE LOWER(email) = ? AND id != ?", [
        nextEmail,
        session.id,
      ]);
      if (conflict) {
        return NextResponse.json({ success: false, error: "Email is already in use." }, { status: 409 });
      }
    }

    if (typeof password === "string" && password.length > 0) {
      if (password.length < 6) {
        return NextResponse.json({ success: false, error: "Password must be at least 6 characters." }, { status: 400 });
      }
      await db.run(
        "UPDATE users SET full_name = ?, email = ?, bio = ?, avatar_url = ?, password_hash = ?, updated_at = ? WHERE id = ?",
        [nextName, nextEmail, nextBio, nextAvatar, hashPassword(password), now, session.id]
      );
    } else {
      await db.run(
        "UPDATE users SET full_name = ?, email = ?, bio = ?, avatar_url = ?, updated_at = ? WHERE id = ?",
        [nextName, nextEmail, nextBio, nextAvatar, now, session.id]
      );
    }

    const updatedSession = {
      id: current.id,
      name: nextName,
      email: nextEmail,
      role: current.role,
      bio: nextBio,
      avatarUrl: nextAvatar,
      createdAt: current.created_at,
    };

    const response = NextResponse.json({
      success: true,
      user: { ...updatedSession, updatedAt: now },
    });
    setSessionCookie(response, updatedSession);
    return response;
  } catch {
    return NextResponse.json({ success: false, error: "Failed to update user." }, { status: 500 });
  }
}

export async function DELETE() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const db = await getDb();
  await db.run("DELETE FROM users WHERE id = ?", [session.id]);

  const response = NextResponse.json({ success: true, message: "Account deleted." });
  response.cookies.delete("learnity_session");
  return response;
}
