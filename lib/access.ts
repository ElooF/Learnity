import { getDb } from "@/lib/database";

export interface CourseAccessInfo {
  id: string;
  teacher_id: string;
  class_code: string;
}

export function getCourseByCode(classCode: string): CourseAccessInfo | undefined {
  const db = getDb();
  return db
    .prepare("SELECT id, teacher_id, class_code FROM courses WHERE class_code = ?")
    .get(classCode.trim().toUpperCase()) as CourseAccessInfo | undefined;
}

export function isStudentEnrolled(studentId: string, courseId: string): boolean {
  const db = getDb();
  const enrolled = db
    .prepare("SELECT id FROM enrollments WHERE course_id = ? AND student_id = ?")
    .get(courseId, studentId);
  return Boolean(enrolled);
}

export function canAccessCourse(userId: string, courseId: string): boolean {
  const db = getDb();
  const course = db.prepare("SELECT teacher_id FROM courses WHERE id = ?").get(courseId) as
    | { teacher_id: string }
    | undefined;
  if (!course) return false;
  if (course.teacher_id === userId) return true;
  return isStudentEnrolled(userId, courseId);
}

/**
 * Validates canonical thread IDs:
 * - `${CLASS_CODE}-gc`: accessible by the course teacher or any enrolled student.
 * - `${CLASS_CODE}-dm-${studentId}`: accessible ONLY by the course teacher or that specific enrolled student.
 */
export function canAccessThread(userId: string, threadId: string): { allowed: boolean; classCode: string } {
  const gcMatch = threadId.match(/^([A-Z0-9]+)-gc$/i);
  if (gcMatch) {
    const classCode = gcMatch[1].toUpperCase();
    const course = getCourseByCode(classCode);
    if (!course) return { allowed: false, classCode };
    return { allowed: canAccessCourse(userId, course.id), classCode };
  }

  const dmMatch = threadId.match(/^([A-Z0-9]+)-dm-(.+)$/i);
  if (dmMatch) {
    const classCode = dmMatch[1].toUpperCase();
    const targetStudentId = dmMatch[2];
    const course = getCourseByCode(classCode);
    if (!course) return { allowed: false, classCode };

    const targetEnrolled = isStudentEnrolled(targetStudentId, course.id);
    if (!targetEnrolled) return { allowed: false, classCode };

    const isParticipant = userId === course.teacher_id || userId === targetStudentId;
    return { allowed: isParticipant, classCode };
  }

  return { allowed: false, classCode: "" };
}
