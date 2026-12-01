import { NextResponse } from "next/server";
import { getDb } from "@/lib/database";
import { generateId } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { getCourseByCode, canAccessCourse, canAccessThread } from "@/lib/access";

export interface MessageItem {
  id: string;
  threadId?: string;
  classCode?: string;
  sender: string;
  senderId?: string;
  senderAvatar?: string;
  senderRole?: "Teacher" | "Student";
  authorRole?: "Teacher" | "Student";
  authorId?: string;
  authorAvatar?: string;
  avatarLabel?: string;
  content: string;
  isUser?: boolean;
  isEdited?: boolean;
  editedAt?: string | null;
  timestamp?: string;
  avatarPlaceholder?: string;
  avatarColor?: string;
  files?: { id: string; name: string; url: string; size?: number; type?: string }[];
  links?: string[];
  postedDate?: string;
  createdAt?: string;
}

interface AnnouncementRow {
  id: string;
  course_id: string;
  class_code: string;
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  author_role: "Teacher" | "Student";
  content: string;
  posted_date: string;
  created_at: string;
}

interface AnnouncementFileRow {
  id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  file_type: string;
}

interface MessageRow {
  id: string;
  thread_id: string;
  class_code: string;
  sender_id: string;
  sender_name: string;
  sender_avatar: string | null;
  sender_role: "Teacher" | "Student";
  content: string;
  is_edited: number;
  edited_at: string | null;
  created_at: string;
  posted_date: string;
}

function hydrateAnnouncements(db: ReturnType<typeof getDb>, rows: AnnouncementRow[]) {
  const fileStmt = db.prepare(
    "SELECT id, file_name, file_url, file_size, file_type FROM announcement_files WHERE announcement_id = ?"
  );

  return rows.map((a) => {
    const allAttachments = fileStmt.all(a.id) as AnnouncementFileRow[];
    const files = allAttachments
      .filter((f) => f.file_type !== "link")
      .map((f) => ({
        id: f.id,
        name: f.file_name,
        url: f.file_url,
        size: f.file_size,
        type: f.file_type,
      }));
    const links = allAttachments
      .filter((f) => f.file_type === "link")
      .map((f) => f.file_url);

    return {
      id: a.id,
      classCode: a.class_code,
      author: a.author_name,
      authorId: a.author_id,
      authorAvatar: a.author_avatar || "",
      sender: a.author_name,
      authorRole: a.author_role,
      avatarLabel: a.author_name ? a.author_name.charAt(0).toUpperCase() : "B",
      content: a.content,
      postedDate: a.posted_date,
      createdAt: a.created_at,
      files,
      links,
    };
  });
}

function formatChatMessages(rows: MessageRow[], viewerId?: string, viewerRole?: string): MessageItem[] {
  return rows.map((m) => ({
    id: m.id,
    threadId: m.thread_id,
    classCode: m.class_code,
    sender: m.sender_name,
    senderId: m.sender_id,
    senderAvatar: m.sender_avatar || "",
    senderRole: m.sender_role,
    avatarLabel: m.sender_name ? m.sender_name.charAt(0).toUpperCase() : "U",
    content: m.content,
    isUser: viewerId ? m.sender_id === viewerId : m.sender_role === (viewerRole || "Student"),
    isEdited: Boolean(m.is_edited),
    editedAt: m.edited_at,
    createdAt: m.created_at,
    postedDate: m.posted_date,
    timestamp: m.posted_date || m.created_at,
  }));
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const classCode = searchParams.get("classCode")?.trim().toUpperCase();
  const threadId = searchParams.get("threadId");
  const type = searchParams.get("type") || "chat";
  const db = getDb();

  if (type === "announcement") {
    if (!classCode) {
      return NextResponse.json({ success: false, error: "classCode is required for announcements." }, { status: 400 });
    }

    const course = getCourseByCode(classCode);
    if (!course) {
      return NextResponse.json({ success: true, messages: [] });
    }
    if (!canAccessCourse(session.id, course.id)) {
      return NextResponse.json({ success: false, error: "Access denied to this class." }, { status: 403 });
    }

    const rows = db
      .prepare(
        `SELECT a.*, u.avatar_url AS author_avatar
         FROM announcements a
         LEFT JOIN users u ON u.id = a.author_id
         WHERE a.course_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(course.id) as AnnouncementRow[];

    return NextResponse.json({ success: true, messages: hydrateAnnouncements(db, rows) });
  }

  if (!threadId) {
    return NextResponse.json({ success: false, error: "threadId is required for chat messages." }, { status: 400 });
  }

  const access = canAccessThread(session.id, threadId);
  if (!access.allowed) {
    return NextResponse.json({ success: false, error: "Access denied to this conversation." }, { status: 403 });
  }

  const rows = db
    .prepare(
      `SELECT m.*, u.avatar_url AS sender_avatar
       FROM messages m
       LEFT JOIN users u ON u.id = m.sender_id
       WHERE m.thread_id = ?
       ORDER BY m.created_at ASC`
    )
    .all(threadId) as MessageRow[];

  return NextResponse.json({
    success: true,
    messages: formatChatMessages(rows, session.id, session.role),
  });
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const { threadId, classCode, content, type = "chat", files = [], links = [] } = body;

    if (!content || typeof content !== "string" || !content.trim()) {
      return NextResponse.json({ success: false, error: "Content cannot be empty." }, { status: 400 });
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const formattedDate = now.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const db = getDb();

    if (type === "announcement") {
      const code = (classCode || "").trim().toUpperCase();
      if (!code) {
        return NextResponse.json({ success: false, error: "classCode is required." }, { status: 400 });
      }
      const course = getCourseByCode(code);
      if (!course) {
        return NextResponse.json({ success: false, error: "Class not found." }, { status: 404 });
      }
      if (!canAccessCourse(session.id, course.id)) {
        return NextResponse.json({ success: false, error: "You must belong to this class to post." }, { status: 403 });
      }

      const annId = generateId("ann");
      db.prepare(
        `INSERT INTO announcements (id, course_id, class_code, author_id, author_name, author_role, content, posted_date, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(annId, course.id, course.class_code, session.id, session.name, session.role, content.trim(), formattedDate, nowIso);

      if ((Array.isArray(files) && files.length > 0) || (Array.isArray(links) && links.length > 0)) {
        const insertFile = db.prepare(
          "INSERT INTO announcement_files (id, announcement_id, file_name, file_url, file_size, file_type) VALUES (?, ?, ?, ?, ?, ?)"
        );
        const linkMaterial = db.prepare("UPDATE materials SET course_id = ? WHERE id = ? AND course_id IS NULL");
        if (Array.isArray(files)) {
          for (const f of files) {
            const fId = f.id || generateId("af");
            insertFile.run(fId, annId, f.name || "Attachment", f.url || "", Number(f.size) || 0, f.type || "");
            if (f.id) linkMaterial.run(course.id, f.id);
          }
        }
        if (Array.isArray(links)) {
          for (const l of links) {
            if (typeof l === "string" && l.trim()) {
              insertFile.run(generateId("al"), annId, l.trim(), l.trim(), 0, "link");
            }
          }
        }
      }

      const rows = db
        .prepare(
          `SELECT a.*, u.avatar_url AS author_avatar
           FROM announcements a
           LEFT JOIN users u ON u.id = a.author_id
           WHERE a.course_id = ?
           ORDER BY a.created_at DESC`
        )
        .all(course.id) as AnnouncementRow[];
      const hydrated = hydrateAnnouncements(db, rows);

      return NextResponse.json({
        success: true,
        message: hydrated.find((a) => a.id === annId),
        messages: hydrated,
      });
    }

    const tId = threadId || `${(classCode || "").trim().toUpperCase()}-gc`;
    const access = canAccessThread(session.id, tId);
    if (!access.allowed) {
      return NextResponse.json({ success: false, error: "Access denied to this conversation." }, { status: 403 });
    }

    const code = access.classCode;
    const msgId = generateId("msg");

    db.prepare(
      `INSERT INTO messages (id, thread_id, class_code, sender_id, sender_name, sender_role, content, is_edited, edited_at, created_at, posted_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)`
    ).run(msgId, tId, code, session.id, session.name, session.role, content.trim(), nowIso, formattedDate);

    const rows = db
      .prepare(
        `SELECT m.*, u.avatar_url AS sender_avatar
         FROM messages m
         LEFT JOIN users u ON u.id = m.sender_id
         WHERE m.thread_id = ?
         ORDER BY m.created_at ASC`
      )
      .all(tId) as MessageRow[];
    const formatted = formatChatMessages(rows, session.id, session.role);

    return NextResponse.json({
      success: true,
      message: formatted.find((m) => m.id === msgId),
      messages: formatted,
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to persist message." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const { id, content } = body;

    if (!id || !content || typeof content !== "string" || !content.trim()) {
      return NextResponse.json({ success: false, error: "Message ID and non-empty content are required." }, { status: 400 });
    }

    const db = getDb();
    const now = new Date().toISOString();
    const result = db
      .prepare("UPDATE messages SET content = ?, is_edited = 1, edited_at = ? WHERE id = ? AND sender_id = ?")
      .run(content.trim(), now, id, session.id);

    if (result.changes === 0) {
      return NextResponse.json({ success: false, error: "Message not found or you cannot edit it." }, { status: 404 });
    }

    const updated = db
      .prepare(
        `SELECT m.*, u.avatar_url AS sender_avatar
         FROM messages m
         LEFT JOIN users u ON u.id = m.sender_id
         WHERE m.id = ?`
      )
      .get(id) as MessageRow;
    return NextResponse.json({
      success: true,
      message: formatChatMessages([updated], session.id, session.role)[0],
    });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to update message." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    const type = searchParams.get("type") || "chat";

    if (!id) {
      return NextResponse.json({ success: false, error: "Message ID is required." }, { status: 400 });
    }

    const db = getDb();

    if (type === "announcement") {
      // Allow either the post author OR the teacher who owns the course to delete any post
      const ann = db
        .prepare(
          `SELECT a.id, a.author_id, c.teacher_id
           FROM announcements a
           JOIN courses c ON c.id = a.course_id
           WHERE a.id = ?`
        )
        .get(id) as { id: string; author_id: string; teacher_id: string } | undefined;

      if (!ann) {
        return NextResponse.json({ success: false, error: "Post not found." }, { status: 404 });
      }
      if (ann.author_id !== session.id && ann.teacher_id !== session.id) {
        return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
      }

      db.prepare("DELETE FROM announcements WHERE id = ?").run(id);
      return NextResponse.json({ success: true, message: "Post deleted." });
    }

    const result =
      session.role === "Teacher"
        ? db.prepare("DELETE FROM messages WHERE id = ?").run(id)
        : db.prepare("DELETE FROM messages WHERE id = ? AND sender_id = ?").run(id, session.id);

    if (result.changes === 0) {
      return NextResponse.json({ success: false, error: "Message not found or access denied." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Message deleted." });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to delete message." }, { status: 500 });
  }
}
