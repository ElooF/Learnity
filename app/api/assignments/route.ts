import { NextResponse } from "next/server";
import { getDb } from "@/lib/database";
import { generateId } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { getCourseByCode, canAccessCourse } from "@/lib/access";
import { AssignmentItem, StudentSubmissionSummary } from "@/lib/db";

export type Assignment = AssignmentItem;
export interface SubmittedFile {
  id: string;
  name: string;
  type: "link" | "file";
  url: string;
  submittedAt: string;
}

interface AssignmentRow {
  id: string;
  course_id: string;
  class_code: string;
  teacher_id: string;
  title: string;
  description: string;
  points: number;
  due_date: string | null;
  due_time: string | null;
  due_at: string | null;
  posted_date: string;
}

interface SubmissionRow {
  id: string;
  student_id: string;
  name: string;
  type: "link" | "file";
  url: string;
  submitted_at: string;
}

interface GradeRow {
  student_id: string;
  score: number | null;
  feedback: string;
  graded_at: string;
}

interface EnrolledStudentRow {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string;
}

export function isPastDeadline(dueAt: string | null, dueDate: string | null, dueTime: string | null): boolean {
  if (dueAt) {
    const parsed = new Date(dueAt);
    if (!isNaN(parsed.getTime())) {
      return Date.now() > parsed.getTime();
    }
  }
  if (dueDate) {
    const year = new Date().getFullYear();
    const withYear = /\d{4}/.test(dueDate) ? dueDate : `${dueDate}, ${year}`;
    const parsed = new Date(`${withYear} ${dueTime || "11:59 PM"}`);
    if (!isNaN(parsed.getTime())) {
      return Date.now() > parsed.getTime();
    }
  }
  return false;
}

function hydrateAssignment(
  db: ReturnType<typeof getDb>,
  row: AssignmentRow,
  userId?: string,
  userRole?: string
): AssignmentItem {
  const closed = isPastDeadline(row.due_at, row.due_date, row.due_time);

  if (userRole === "Teacher") {
    const enrolled = db
      .prepare(
        `SELECT u.id, u.full_name, u.email, u.avatar_url
         FROM enrollments e
         JOIN users u ON u.id = e.student_id
         WHERE e.course_id = ?
         ORDER BY u.full_name ASC`
      )
      .all(row.course_id) as EnrolledStudentRow[];

    const allSubs = db
      .prepare("SELECT id, student_id, name, type, url, submitted_at FROM submissions WHERE assignment_id = ?")
      .all(row.id) as SubmissionRow[];

    const allGrades = db
      .prepare("SELECT student_id, score, feedback, graded_at FROM assignment_grades WHERE assignment_id = ?")
      .all(row.id) as GradeRow[];

    const studentSubmissions: StudentSubmissionSummary[] = enrolled.map((s) => {
      const files = allSubs
        .filter((sub) => sub.student_id === s.id)
        .map((sub) => ({
          id: sub.id,
          name: sub.name,
          type: sub.type,
          url: sub.url,
          submittedAt: sub.submitted_at,
        }));
      const g = allGrades.find((gr) => gr.student_id === s.id);
      return {
        studentId: s.id,
        studentName: s.full_name,
        studentEmail: s.email,
        studentAvatar: s.avatar_url || "/User.png",
        files,
        score: g ? g.score : null,
        feedback: g ? g.feedback : "",
        gradedAt: g ? g.graded_at : null,
      };
    });

    return {
      id: row.id,
      classCode: row.class_code,
      title: row.title,
      description: row.description,
      postedDate: row.posted_date,
      dueDate: row.due_date,
      dueTime: row.due_time,
      dueAt: row.due_at,
      isClosed: closed,
      points: row.points,
      status: closed ? "Done" : "Assigned",
      submittedFiles: [],
      studentSubmissions,
    };
  }

  const subs = db
    .prepare("SELECT id, student_id, name, type, url, submitted_at FROM submissions WHERE assignment_id = ? AND student_id = ?")
    .all(row.id, userId || "") as SubmissionRow[];

  const submittedFiles: SubmittedFile[] = subs.map((s) => ({
    id: s.id,
    name: s.name,
    type: s.type,
    url: s.url,
    submittedAt: s.submitted_at,
  }));

  const gradeRow = db
    .prepare("SELECT score, feedback, graded_at FROM assignment_grades WHERE assignment_id = ? AND student_id = ?")
    .get(row.id, userId || "") as Omit<GradeRow, "student_id"> | undefined;

  let status: AssignmentItem["status"] = "Assigned";
  if (submittedFiles.length > 0) {
    status = gradeRow ? "Done" : "Submitted";
  } else if (closed) {
    status = "Missing";
  }

  return {
    id: row.id,
    classCode: row.class_code,
    title: row.title,
    description: row.description,
    postedDate: row.posted_date,
    dueDate: row.due_date,
    dueTime: row.due_time,
    dueAt: row.due_at,
    isClosed: closed,
    points: row.points,
    status,
    grade: gradeRow ? gradeRow.score : null,
    feedback: gradeRow ? gradeRow.feedback : null,
    gradedAt: gradeRow ? gradeRow.graded_at : null,
    submittedFiles,
  };
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: true, assignments: [] });
  }

  const { searchParams } = new URL(request.url);
  const codesParam = searchParams.get("classCodes");
  const assignmentId = searchParams.get("id");
  const db = getDb();

  if (assignmentId) {
    const row = db.prepare("SELECT * FROM assignments WHERE id = ?").get(assignmentId) as AssignmentRow | undefined;
    if (!row) {
      return NextResponse.json({ success: false, error: "Assignment not found." }, { status: 404 });
    }
    if (!canAccessCourse(session.id, row.course_id)) {
      return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
    }
    return NextResponse.json({
      success: true,
      assignment: hydrateAssignment(db, row, session.id, session.role),
    });
  }

  let rows: AssignmentRow[] = [];
  if (codesParam) {
    const codes = codesParam
      .split(",")
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);

    if (codes.length === 0) {
      return NextResponse.json({ success: true, assignments: [] });
    }

    const placeholders = codes.map(() => "?").join(",");
    if (session.role === "Teacher") {
      rows = db
        .prepare(
          `SELECT * FROM assignments WHERE class_code IN (${placeholders}) AND teacher_id = ? ORDER BY created_at DESC`
        )
        .all(...codes, session.id) as AssignmentRow[];
    } else {
      rows = db
        .prepare(
          `SELECT a.* FROM assignments a
           JOIN enrollments e ON e.course_id = a.course_id
           WHERE a.class_code IN (${placeholders}) AND e.student_id = ?
           ORDER BY a.created_at DESC`
        )
        .all(...codes, session.id) as AssignmentRow[];
    }
  } else {
    if (session.role === "Teacher") {
      rows = db
        .prepare("SELECT * FROM assignments WHERE teacher_id = ? ORDER BY created_at DESC")
        .all(session.id) as AssignmentRow[];
    } else {
      rows = db
        .prepare(
          `SELECT a.* FROM assignments a
           JOIN enrollments e ON e.course_id = a.course_id
           WHERE e.student_id = ?
           ORDER BY a.created_at DESC`
        )
        .all(session.id) as AssignmentRow[];
    }
  }

  return NextResponse.json({
    success: true,
    assignments: rows.map((r) => hydrateAssignment(db, r, session.id, session.role)),
  });
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const { assignmentId, classCode, title, description, points, dueDate, dueTime, dueAt, type, name, url } = body;
    const db = getDb();

    // Student work submission
    if (assignmentId && (type === "link" || type === "file")) {
      const assignment = db.prepare("SELECT * FROM assignments WHERE id = ?").get(assignmentId) as
        | AssignmentRow
        | undefined;
      if (!assignment) {
        return NextResponse.json({ success: false, error: "Assignment not found." }, { status: 404 });
      }
      if (!canAccessCourse(session.id, assignment.course_id)) {
        return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
      }
      if (isPastDeadline(assignment.due_at, assignment.due_date, assignment.due_time)) {
        return NextResponse.json(
          { success: false, error: "This activity is closed. The deadline has passed." },
          { status: 403 }
        );
      }

      const subId = generateId("sub");
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO submissions (id, assignment_id, student_id, name, type, url, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(subId, assignment.id, session.id, name || "Submission", type, url || "", now);

      const subFile: SubmittedFile = {
        id: subId,
        name: name || "Submission",
        type,
        url: url || "",
        submittedAt: now,
      };

      return NextResponse.json({
        success: true,
        file: subFile,
        assignment: hydrateAssignment(db, assignment, session.id, session.role),
      });
    }

    // Teacher creates activity
    if (session.role !== "Teacher") {
      return NextResponse.json({ success: false, error: "Only teachers can create activities." }, { status: 403 });
    }

    const code = (classCode || "").trim().toUpperCase();
    const course = getCourseByCode(code);
    if (!course) {
      return NextResponse.json({ success: false, error: "Class not found." }, { status: 404 });
    }
    if (course.teacher_id !== session.id) {
      return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
    }

    const now = new Date().toISOString();
    const actId = generateId("act");
    db.prepare(
      `INSERT INTO assignments (id, course_id, class_code, teacher_id, title, description, points, due_date, due_time, due_at, posted_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      actId,
      course.id,
      course.class_code,
      session.id,
      title || "New Activity",
      description || "",
      Number(points) || 100,
      dueDate || null,
      dueTime || "11:59 PM",
      dueAt || null,
      now,
      now,
      now
    );

    const created = db.prepare("SELECT * FROM assignments WHERE id = ?").get(actId) as AssignmentRow;
    return NextResponse.json({
      success: true,
      assignment: hydrateAssignment(db, created, session.id, session.role),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to process assignment." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }
    if (session.role !== "Teacher") {
      return NextResponse.json({ success: false, error: "Only teachers can update or grade activities." }, { status: 403 });
    }

    const body = await request.json();
    const db = getDb();

    // Teacher manual grading of a student's submission
    if (body.action === "grade") {
      const { assignmentId, studentId, score, feedback } = body;
      if (!assignmentId || !studentId) {
        return NextResponse.json({ success: false, error: "assignmentId and studentId are required." }, { status: 400 });
      }
      const assignment = db
        .prepare("SELECT * FROM assignments WHERE id = ? AND teacher_id = ?")
        .get(assignmentId, session.id) as AssignmentRow | undefined;
      if (!assignment) {
        return NextResponse.json({ success: false, error: "Activity not found." }, { status: 404 });
      }

      const numericScore = score === null || score === "" || score === undefined ? null : Number(score);
      if (numericScore !== null && (isNaN(numericScore) || numericScore < 0 || numericScore > assignment.points)) {
        return NextResponse.json(
          { success: false, error: `Score must be between 0 and ${assignment.points}.` },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();
      const gradeId = generateId("grd");
      db.prepare(
        `INSERT INTO assignment_grades (id, assignment_id, student_id, score, feedback, graded_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(assignment_id, student_id) DO UPDATE SET
           score = excluded.score,
           feedback = excluded.feedback,
           graded_at = excluded.graded_at`
      ).run(gradeId, assignmentId, studentId, numericScore, typeof feedback === "string" ? feedback.trim() : "", now);

      return NextResponse.json({
        success: true,
        assignment: hydrateAssignment(db, assignment, session.id, session.role),
      });
    }

    const { id, title, description, points, dueDate, dueTime, dueAt } = body;
    if (!id) {
      return NextResponse.json({ success: false, error: "Activity ID is required." }, { status: 400 });
    }

    const current = db
      .prepare("SELECT * FROM assignments WHERE id = ? AND teacher_id = ?")
      .get(id, session.id) as AssignmentRow | undefined;

    if (!current) {
      return NextResponse.json({ success: false, error: "Activity not found." }, { status: 404 });
    }

    const nextTitle = title !== undefined ? title : current.title;
    const nextDesc = description !== undefined ? description : current.description;
    const nextPoints = points !== undefined ? Number(points) : current.points;
    const nextDue = dueDate !== undefined ? dueDate : current.due_date;
    const nextDueTime = dueTime !== undefined ? dueTime : current.due_time;
    const nextDueAt = dueAt !== undefined ? dueAt : current.due_at;
    const now = new Date().toISOString();

    db.prepare(
      "UPDATE assignments SET title = ?, description = ?, points = ?, due_date = ?, due_time = ?, due_at = ?, updated_at = ? WHERE id = ? AND teacher_id = ?"
    ).run(nextTitle, nextDesc, nextPoints, nextDue, nextDueTime, nextDueAt, now, id, session.id);

    const updated = db.prepare("SELECT * FROM assignments WHERE id = ?").get(id) as AssignmentRow;
    return NextResponse.json({
      success: true,
      assignment: hydrateAssignment(db, updated, session.id, session.role),
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to update activity." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const fileId = searchParams.get("fileId")?.trim();
    const assignmentId = searchParams.get("assignmentId")?.trim();
    const id = searchParams.get("id")?.trim();
    const db = getDb();

    if (fileId && assignmentId) {
      const assignment = db.prepare("SELECT due_at, due_date, due_time FROM assignments WHERE id = ?").get(assignmentId) as
        | { due_at: string | null; due_date: string | null; due_time: string | null }
        | undefined;
      if (assignment && isPastDeadline(assignment.due_at, assignment.due_date, assignment.due_time)) {
        return NextResponse.json(
          { success: false, error: "Cannot modify submissions after the deadline." },
          { status: 403 }
        );
      }

      const result = db
        .prepare("DELETE FROM submissions WHERE id = ? AND assignment_id = ? AND student_id = ?")
        .run(fileId, assignmentId, session.id);
      if (result.changes === 0) {
        return NextResponse.json({ success: false, error: "Submission not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true, message: "Submission removed." });
    }

    if (!id) {
      return NextResponse.json({ success: false, error: "Activity ID is required." }, { status: 400 });
    }
    if (session.role !== "Teacher") {
      return NextResponse.json({ success: false, error: "Only teachers can delete activities." }, { status: 403 });
    }

    const result = db.prepare("DELETE FROM assignments WHERE id = ? AND teacher_id = ?").run(id, session.id);
    if (result.changes === 0) {
      return NextResponse.json({ success: false, error: "Activity not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Activity deleted." });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to delete assignment." }, { status: 500 });
  }
}
