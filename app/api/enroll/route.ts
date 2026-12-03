import { NextResponse } from "next/server";
import { getDb } from "@/lib/database";
import { generateId } from "@/lib/auth";
import { getSession } from "@/lib/session";

export interface EnrolledClass {
  id: string;
  code: string;
  title: string;
  section: string;
  letterBadge: string;
  bannerUrl?: string;
  bannerColor?: string;
  enrolledAt: string;
}

interface EnrolledCourseRow {
  id: string;
  class_code: string;
  title: string;
  section: string;
  letter_badge: string;
  banner_url: string;
  banner_color: string;
  enrolled_at: string;
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: true, classes: [] });
  }

  const db = await getDb();
  const rows = await db.all<EnrolledCourseRow>(
    `SELECT c.id, c.class_code, c.title, c.section, c.letter_badge, c.banner_url, c.banner_color, e.enrolled_at
     FROM enrollments e
     JOIN courses c ON c.id = e.course_id
     WHERE e.student_id = ?
     ORDER BY e.enrolled_at DESC`,
    [session.id]
  );

  const classes: EnrolledClass[] = rows.map((r) => ({
    id: r.id,
    code: r.class_code,
    title: r.title,
    section: r.section,
    letterBadge: r.letter_badge,
    bannerUrl: r.banner_url || "",
    bannerColor: r.banner_color || "",
    enrolledAt: r.enrolled_at,
  }));

  return NextResponse.json({ success: true, classes });
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Please log in to join a class." }, { status: 401 });
    }

    const body = await request.json();
    const rawCode = body.classCode;

    if (!rawCode || typeof rawCode !== "string") {
      return NextResponse.json({ success: false, error: "Class code is required." }, { status: 400 });
    }

    const trimmedCode = rawCode.trim().toUpperCase();
    const db = await getDb();

    const targetClass = await db.get<Omit<EnrolledCourseRow, "enrolled_at">>(
      "SELECT id, class_code, title, section, letter_badge, banner_url, banner_color FROM courses WHERE class_code = ?",
      [trimmedCode]
    );

    if (!targetClass) {
      return NextResponse.json(
        { success: false, error: `Class code '${trimmedCode}' does not exist. Please check with your teacher.` },
        { status: 404 }
      );
    }

    const existing = await db.get(
      "SELECT id FROM enrollments WHERE course_id = ? AND student_id = ?",
      [targetClass.id, session.id]
    );

    if (existing) {
      return NextResponse.json(
        { success: false, error: "You are already enrolled in this class." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    await db.run(
      "INSERT INTO enrollments (id, course_id, student_id, enrolled_at) VALUES (?, ?, ?, ?)",
      [generateId("enr"), targetClass.id, session.id, now]
    );

    const enrolledClass: EnrolledClass = {
      id: targetClass.id,
      code: targetClass.class_code,
      title: targetClass.title,
      section: targetClass.section,
      letterBadge: targetClass.letter_badge,
      bannerUrl: targetClass.banner_url || "",
      bannerColor: targetClass.banner_color || "",
      enrolledAt: now,
    };

    return NextResponse.json({
      success: true,
      message: `Successfully enrolled in ${targetClass.title}!`,
      enrolledClass,
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to process enrollment." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code")?.trim().toUpperCase();
    const studentIdParam = searchParams.get("studentId")?.trim();

    if (!code) {
      return NextResponse.json({ success: false, error: "Class code is required." }, { status: 400 });
    }

    const db = await getDb();

    if (studentIdParam) {
      if (session.role !== "Teacher") {
        return NextResponse.json({ success: false, error: "Only teachers can remove students." }, { status: 403 });
      }
      const course = await db.get<{ id: string }>(
        "SELECT id FROM courses WHERE class_code = ? AND teacher_id = ?",
        [code, session.id]
      );
      if (!course) {
        return NextResponse.json({ success: false, error: "Class not found or access denied." }, { status: 404 });
      }

      await db.run("DELETE FROM enrollments WHERE course_id = ? AND student_id = ?", [course.id, studentIdParam]);
      return NextResponse.json({ success: true, message: `Student removed from ${code}.` });
    }

    await db.run(
      `DELETE FROM enrollments
       WHERE student_id = ?
         AND course_id IN (SELECT id FROM courses WHERE class_code = ?)`,
      [session.id, code]
    );

    return NextResponse.json({ success: true, message: `Unenrolled from ${code}.` });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to unenroll." }, { status: 500 });
  }
}
