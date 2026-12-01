// Shared TypeScript interfaces for Learnity data models

export interface StudentMember {
  id: string;
  name: string;
  email: string;
  avatar: string;
  enrolledAt: string;
}

export interface ClassRoom {
  id: string;
  code: string;
  name: string;
  section: string;
  level: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  letterBadge: string;
  bannerUrl?: string;
  bannerColor?: string;
  createdAt: string;
  students: StudentMember[];
}

export interface UploadedFileItem {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
  uploadedAt: string;
}

export interface AnnouncementItem {
  id: string;
  classCode: string;
  author: string;
  authorId?: string;
  authorAvatar?: string;
  authorRole: "Teacher" | "Student";
  avatarLabel: string;
  content: string;
  postedDate: string;
  createdAt: string;
  files: UploadedFileItem[];
  links: string[];
}

export interface ChatMessage {
  id: string;
  threadId: string;
  classCode: string;
  sender: string;
  senderId?: string;
  senderAvatar?: string;
  senderRole: "Teacher" | "Student";
  avatarLabel: string;
  content: string;
  createdAt: string;
  postedDate: string;
}

export interface StudentSubmissionSummary {
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentAvatar: string;
  files: { id: string; name: string; type: "link" | "file"; url: string; submittedAt: string }[];
  score: number | null;
  feedback: string;
  gradedAt: string | null;
}

export interface AssignmentItem {
  id: string;
  classCode: string;
  title: string;
  description: string;
  postedDate: string;
  dueDate: string | null;
  dueTime: string | null;
  dueAt?: string | null;
  isClosed?: boolean;
  points: number;
  status: "Assigned" | "Submitted" | "Missing" | "Done";
  grade?: number | null;
  feedback?: string | null;
  gradedAt?: string | null;
  submittedFiles: { id: string; name: string; type: "link" | "file"; url: string; submittedAt: string }[];
  studentSubmissions?: StudentSubmissionSummary[];
}
