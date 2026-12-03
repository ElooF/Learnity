import { getDb } from "@/lib/database";

export interface CourseAccessInfo {
  id: string;
  teacher_id: string;
  class_code: string;
}

export async function getCourseByCode(classCode: string): Promise<CourseAccessInfo | undefined> {
  const db = await getDb();
  return db.get<CourseAccessInfo>(
    "SELECT id, teacher_id, class_code FROM courses WHERE class_code = ?",
    [classCode.trim().toUpperCase()]
  );
}

export async function isStudentEnrolled(studentId: string, courseId: string): Promise<boolean> {
  const db = await getDb();
  const enrolled = await db.get(
    "SELECT id FROM enrollments WHERE course_id = ? AND student_id = ?",
    [courseId, studentId]
  );
  return Boolean(enrolled);
}

export async function canAccessCourse(userId: string, courseId: string): Promise<boolean> {
  const db = await getDb();
  const course = await db.get<{ teacher_id: string }>(
    "SELECT teacher_id FROM courses WHERE id = ?",
    [courseId]
  );
  if (!course) return false;
  if (course.teacher_id === userId) return true;
  return isStudentEnrolled(userId, courseId);
}

/**
 * Validates canonical thread IDs:
 * - `${CLASS_CODE}-gc`: accessible by the course teacher or any enrolled student.
 * - `${CLASS_CODE}-dm-${studentId}`: accessible ONLY by the course teacher or that specific enrolled student.
 */
export async function canAccessThread(
  userId: string,
  threadId: string
): Promise<{ allowed: boolean; classCode: string }> {
  const gcMatch = threadId.match(/^([A-Z0-9]+)-gc$/i);
  if (gcMatch) {
    const classCode = gcMatch[1].toUpperCase();
    const course = await getCourseByCode(classCode);
    if (!course) return { allowed: false, classCode };
    return { allowed: await canAccessCourse(userId, course.id), classCode };
  }

  const dmMatch = threadId.match(/^([A-Z0-9]+)-dm-(.+)$/i);
  if (dmMatch) {
    const classCode = dmMatch[1].toUpperCase();
    const targetStudentId = dmMatch[2];
    const course = await getCourseByCode(classCode);
    if (!course) return { allowed: false, classCode };

    const targetEnrolled = await isStudentEnrolled(targetStudentId, course.id);
    if (!targetEnrolled) return { allowed: false, classCode };

    const isParticipant = userId === course.teacher_id || userId === targetStudentId;
    return { allowed: isParticipant, classCode };
  }

  return { allowed: false, classCode: "" };
}
