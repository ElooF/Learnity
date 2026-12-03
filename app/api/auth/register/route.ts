import { NextResponse } from "next/server";
import { getDb, DatabaseConfigError } from "@/lib/database";
import { hashPassword, generateId } from "@/lib/auth";
import { setSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  let body: { fullName?: unknown; email?: unknown; password?: unknown; role?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Malformed request payload." },
      { status: 400 }
    );
  }

  try {
    const { fullName, email, password, role } = body;

    if (!fullName || typeof fullName !== "string" || fullName.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter your full name." },
        { status: 400 }
      );
    }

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

    if (!password || typeof password !== "string" || password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const existing = await db.get("SELECT id FROM users WHERE LOWER(email) = ?", [cleanEmail]);
    if (existing) {
      return NextResponse.json(
        { success: false, error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const assignedRole: "Teacher" | "Student" = role === "Teacher" ? "Teacher" : "Student";
    const now = new Date().toISOString();
    const userId = generateId(assignedRole === "Teacher" ? "tch" : "std");
    const passwordHash = hashPassword(password);

    await db.run(
      `INSERT INTO users (id, full_name, email, password_hash, role, bio, avatar_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, '', '', ?, ?)`,
      [userId, fullName.trim(), cleanEmail, passwordHash, assignedRole, now, now]
    );

    const user = {
      id: userId,
      name: fullName.trim(),
      email: cleanEmail,
      role: assignedRole,
      bio: "",
      avatarUrl: "",
      createdAt: now,
    };

    const response = NextResponse.json({
      success: true,
      message: "Account created successfully.",
      user,
    });

    setSessionCookie(response, user);
    return response;
  } catch (err: unknown) {
    console.error("Register error:", err);

    if (err instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 503 }
      );
    }

    const pgCode = (err as { code?: string } | null)?.code;
    if (pgCode === "23505" || pgCode === "SQLITE_CONSTRAINT") {
      return NextResponse.json(
        { success: false, error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Unable to complete registration. Please check your database connection and try again." },
      { status: 500 }
    );
  }
}
