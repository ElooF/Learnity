import { NextResponse } from "next/server";
import { getDb } from "@/lib/database";
import { verifyPassword } from "@/lib/auth";
import { setSessionCookie } from "@/lib/session";

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  role: "Teacher" | "Student";
  bio: string;
  avatar_url: string;
  created_at: string;
}

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Malformed request payload." },
      { status: 400 }
    );
  }

  try {
    const { email, password } = body;

    if (!email || typeof email !== "string" || !email.trim()) {
      return NextResponse.json(
        { success: false, error: "Email address is required." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (!password || typeof password !== "string" || password.length < 4) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 4 characters long." },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare("SELECT id, full_name, email, password_hash, role, bio, avatar_url, created_at FROM users WHERE LOWER(email) = ?")
      .get(cleanEmail) as UserRow | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const user = {
      id: row.id,
      name: row.full_name,
      email: row.email,
      role: row.role,
      bio: row.bio || "",
      avatarUrl: row.avatar_url || "",
      createdAt: row.created_at,
    };

    const response = NextResponse.json({
      success: true,
      message: "Successfully logged in.",
      user,
    });

    setSessionCookie(response, user);
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error during login." },
      { status: 500 }
    );
  }
}
