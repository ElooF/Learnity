import { NextResponse } from "next/server";
import { getDb } from "@/lib/database";
import { generateId } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { ClassRoom, StudentMember } from "@/lib/db";

interface CourseRow {
  id: string;
  teacher_id: string;
  teacher_name: string;
  title: string;
  section: string;
  level: string;
  subject: string;
  class_code: string;
  letter_badge: string;
  banner_url: string;
  banner_color: string;
  created_at: string;
}

interface EnrolledStudentRow {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string;
  enrolled_at: string;
}

function hydrateCourse(db: ReturnType<typeof getDb>, row: CourseRow): ClassRoom {
  const students = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.avatar_url, e.enrolled_at
       FROM enrollments e
       JOIN users u ON u.id = e.student_id
       WHERE e.course_id = ?
       ORDER BY e.enrolled_at ASC`
    )
    .all(row.id) as EnrolledStudentRow[];

  const mappedStudents: StudentMember[] = students.map((s) => ({
    id: s.id,
    name: s.full_name,
    email: s.email,
    avatar: s.avatar_url || "/User.png",
    enrolledAt: s.enrolled_at,
  }));

  return {
    id: row.id,
    code: row.class_code,
    name: row.title,
    section: row.section,
    level: row.level,
    subject: row.subject,
    teacherId: row.teacher_id,
    teacherName: row.teacher_name,
    letterBadge: row.letter_badge,
    bannerUrl: row.banner_url || "",
    bannerColor: row.banner_color || "",
    createdAt: row.created_at,
    students: mappedStudents,
  };
}

export async function GET(request: Request) {
  const session = await getSession();
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();
  const db = getDb();

  if (code) {
    const row = db
      .prepare(
        `SELECT c.*, u.full_name AS teacher_name
         FROM courses c
         JOIN users u ON u.id = c.teacher_id
         WHERE c.class_code = ?`
      )
      .get(code) as CourseRow | undefined;

    if (!row) {
      return NextResponse.json({ success: false, error: "Class not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, classItem: hydrateCourse(db, row) });
  }

  if (!session) {
    return NextResponse.json({ success: true, classes: [] });
  }

  let rows: CourseRow[] = [];
  if (session.role === "Teacher") {
    rows = db
      .prepare(
        `SELECT c.*, u.full_name AS teacher_name
         FROM courses c
         JOIN users u ON u.id = c.teacher_id
         WHERE c.teacher_id = ?
         ORDER BY c.created_at DESC`
      )
      .all(session.id) as CourseRow[];
  } else {
    rows = db
      .prepare(
        `SELECT c.*, u.full_name AS teacher_name
         FROM courses c
         JOIN users u ON u.id = c.teacher_id
         JOIN enrollments e ON e.course_id = c.id
         WHERE e.student_id = ?
         ORDER BY e.enrolled_at DESC`
      )
      .all(session.id) as CourseRow[];
  }

  const classes = rows.map((r) => hydrateCourse(db, r));
  return NextResponse.json({ success: true, classes });
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }
    if (session.role !== "Teacher") {
      return NextResponse.json({ success: false, error: "Only teachers can create classes." }, { status: 403 });
    }

    const body = await request.json();
    const { name, section, level, subject, code } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ success: false, error: "Class Name is required." }, { status: 400 });
    }

    const rawCode = (code || name).trim().toUpperCase();
    const cleanCode = rawCode.replace(/[^A-Z0-9]/g, "");

    if (cleanCode.length < 3 || cleanCode.length > 10) {
      return NextResponse.json(
        { success: false, error: "Class code must be between 3 and 10 alphanumeric characters." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM courses WHERE class_code = ?").get(cleanCode);
    if (existing) {
      return NextResponse.json(
        { success: false, error: `A class with code ${cleanCode} already exists.` },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const courseId = generateId("cls");
    const cleanSection = (section || "BSIT").trim();
    const cleanLevel = (level || "College").trim();
    const cleanSubject = (subject || name).trim();
    const letterBadge = cleanCode.charAt(0);

    db.prepare(
      `INSERT INTO courses (id, teacher_id, title, section, level, subject, class_code, letter_badge, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(courseId, session.id, name.trim(), cleanSection, cleanLevel, cleanSubject, cleanCode, letterBadge, now, now);

    const rows = db
      .prepare(
        `SELECT c.*, u.full_name AS teacher_name
         FROM courses c
         JOIN users u ON u.id = c.teacher_id
         WHERE c.teacher_id = ?
         ORDER BY c.created_at DESC`
      )
      .all(session.id) as CourseRow[];

    const classes = rows.map((r) => hydrateCourse(db, r));
    const classItem = classes.find((c) => c.id === courseId)!;

    return NextResponse.json({
      success: true,
      message: `Class ${cleanCode} created successfully!`,
      classItem,
      classes,
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to create class." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }
    if (session.role !== "Teacher") {
      return NextResponse.json({ success: false, error: "Only teachers can update classes." }, { status: 403 });
    }

    const body = await request.json();
    const { id, name, section, level, subject, code, bannerUrl, bannerColor } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Class ID is required." }, { status: 400 });
    }

    const db = getDb();
    const current = db.prepare("SELECT * FROM courses WHERE id = ? AND teacher_id = ?").get(id, session.id) as
      | (CourseRow & { updated_at: string })
      | undefined;

    if (!current) {
      return NextResponse.json({ success: false, error: "Class not found or access denied." }, { status: 404 });
    }

    let nextCode = current.class_code;
    if (typeof code === "string" && code.trim()) {
      const cleaned = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (cleaned.length < 3 || cleaned.length > 10) {
        return NextResponse.json(
          { success: false, error: "Class code must be between 3 and 10 alphanumeric characters." },
          { status: 400 }
        );
      }
      if (cleaned !== current.class_code) {
        const conflict = db.prepare("SELECT id FROM courses WHERE class_code = ? AND id != ?").get(cleaned, id);
        if (conflict) {
          return NextResponse.json({ success: false, error: `Class code ${cleaned} is already taken.` }, { status: 409 });
        }
        nextCode = cleaned;
      }
    }

    const nextTitle = typeof name === "string" && name.trim() ? name.trim() : current.title;
    const nextSection = typeof section === "string" && section.trim() ? section.trim() : current.section;
    const nextLevel = typeof level === "string" && level.trim() ? level.trim() : current.level;
    const nextSubject = typeof subject === "string" && subject.trim() ? subject.trim() : current.subject;
    const nextBannerUrl = typeof bannerUrl === "string" ? bannerUrl.trim() : (current.banner_url || "");
    const nextBannerColor = typeof bannerColor === "string" ? bannerColor.trim() : (current.banner_color || "");
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE courses SET title = ?, section = ?, level = ?, subject = ?, class_code = ?, letter_badge = ?, banner_url = ?, banner_color = ?, updated_at = ?
       WHERE id = ? AND teacher_id = ?`
    ).run(nextTitle, nextSection, nextLevel, nextSubject, nextCode, nextCode.charAt(0), nextBannerUrl, nextBannerColor, now, id, session.id);

    const updatedRow = db
      .prepare(
        `SELECT c.*, u.full_name AS teacher_name
         FROM courses c
         JOIN users u ON u.id = c.teacher_id
         WHERE c.id = ?`
      )
      .get(id) as CourseRow;

    return NextResponse.json({ success: true, classItem: hydrateCourse(db, updatedRow) });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to update class." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }
    if (session.role !== "Teacher") {
      return NextResponse.json({ success: false, error: "Only teachers can delete classes." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    const code = searchParams.get("code")?.trim().toUpperCase();

    if (!id && !code) {
      return NextResponse.json({ success: false, error: "Class id or code is required." }, { status: 400 });
    }

    const db = getDb();
    const result = id
      ? db.prepare("DELETE FROM courses WHERE id = ? AND teacher_id = ?").run(id, session.id)
      : db.prepare("DELETE FROM courses WHERE class_code = ? AND teacher_id = ?").run(code, session.id);

    if (result.changes === 0) {
      return NextResponse.json({ success: false, error: "Class not found or access denied." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Class deleted." });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to delete class." }, { status: 500 });
  }
}
