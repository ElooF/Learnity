import { NextResponse } from "next/server";
import { getDb } from "@/lib/database";
import { getSession } from "@/lib/session";
import { canAccessCourse } from "@/lib/access";

export interface ThreadSummary {
  id: string;
  type: "gc" | "dm";
  courseId: string;
  classCode: string;
  title: string;
  letterBadge: string;
  bannerUrl?: string;
  bannerColor?: string;
  recipientId?: string;
  recipientRole?: "Teacher" | "Student";
  avatar?: string;
}

interface CourseTeacherRow {
  id: string;
  title: string;
  class_code: string;
  letter_badge: string;
  banner_url: string;
  banner_color: string;
  teacher_id: string;
  teacher_name: string;
  teacher_avatar: string;
}

interface EnrolledStudentRow {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string;
}

function buildCourseThreads(
  db: ReturnType<typeof getDb>,
  course: CourseTeacherRow,
  role: "Teacher" | "Student",
  userId: string
): ThreadSummary[] {
  const threads: ThreadSummary[] = [
    {
      id: `${course.class_code}-gc`,
      type: "gc",
      courseId: course.id,
      classCode: course.class_code,
      title: course.title,
      letterBadge: course.letter_badge,
      bannerUrl: course.banner_url || "",
      bannerColor: course.banner_color || "",
    },
  ];

  if (role === "Student") {
    threads.push({
      id: `${course.class_code}-dm-${userId}`,
      type: "dm",
      courseId: course.id,
      classCode: course.class_code,
      title: course.teacher_name,
      letterBadge: course.letter_badge,
      recipientId: course.teacher_id,
      recipientRole: "Teacher",
      avatar: course.teacher_avatar || "",
    });
  } else {
    const students = db
      .prepare(
        `SELECT u.id, u.full_name, u.email, u.avatar_url
         FROM enrollments e
         JOIN users u ON u.id = e.student_id
         WHERE e.course_id = ?
         ORDER BY u.full_name ASC`
      )
      .all(course.id) as EnrolledStudentRow[];

    for (const s of students) {
      threads.push({
        id: `${course.class_code}-dm-${s.id}`,
        type: "dm",
        courseId: course.id,
        classCode: course.class_code,
        title: s.full_name,
        letterBadge: course.letter_badge,
        recipientId: s.id,
        recipientRole: "Student",
        avatar: s.avatar_url || "/User.png",
      });
    }
  }

  return threads;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const classCode = searchParams.get("classCode")?.trim().toUpperCase();
  const db = getDb();

  if (classCode) {
    const course = db
      .prepare(
        `SELECT c.id, c.title, c.class_code, c.letter_badge, c.banner_url, c.banner_color, c.teacher_id, u.full_name AS teacher_name, u.avatar_url AS teacher_avatar
         FROM courses c
         JOIN users u ON u.id = c.teacher_id
         WHERE c.class_code = ?`
      )
      .get(classCode) as CourseTeacherRow | undefined;

    if (!course) {
      return NextResponse.json({ success: false, error: "Class not found." }, { status: 404 });
    }

    if (!canAccessCourse(session.id, course.id)) {
      return NextResponse.json({ success: false, error: "Access denied to this class." }, { status: 403 });
    }

    const threads = buildCourseThreads(db, course, session.role, session.id);
    return NextResponse.json({ success: true, threads });
  }

  const courses =
    session.role === "Teacher"
      ? (db
          .prepare(
            `SELECT c.id, c.title, c.class_code, c.letter_badge, c.banner_url, c.banner_color, c.teacher_id, u.full_name AS teacher_name, u.avatar_url AS teacher_avatar
             FROM courses c
             JOIN users u ON u.id = c.teacher_id
             WHERE c.teacher_id = ?
             ORDER BY c.created_at DESC`
          )
          .all(session.id) as CourseTeacherRow[])
      : (db
          .prepare(
            `SELECT c.id, c.title, c.class_code, c.letter_badge, c.banner_url, c.banner_color, c.teacher_id, u.full_name AS teacher_name, u.avatar_url AS teacher_avatar
             FROM enrollments e
             JOIN courses c ON c.id = e.course_id
             JOIN users u ON u.id = c.teacher_id
             WHERE e.student_id = ?
             ORDER BY e.enrolled_at DESC`
          )
          .all(session.id) as CourseTeacherRow[]);

  const threads = courses.flatMap((c) => buildCourseThreads(db, c, session.role, session.id));
  return NextResponse.json({ success: true, threads });
}
