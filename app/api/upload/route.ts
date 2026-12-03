import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getDb } from "@/lib/database";
import { generateId } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { getCourseByCode, canAccessCourse } from "@/lib/access";

// Vercel serverless functions reject request payloads over 4.5 MB; allow larger locally
const MAX_FILE_SIZE_BYTES = process.env.VERCEL === "1" ? 4 * 1024 * 1024 : 25 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized. Please log in." }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const classCode = formData.get("classCode")?.toString().trim().toUpperCase();
    const purpose = formData.get("purpose")?.toString().trim();
    const title = formData.get("title")?.toString().trim();

    if (!file) {
      return NextResponse.json({ success: false, error: "No file uploaded." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const mbLimit = Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024));
      return NextResponse.json({ success: false, error: `File exceeds ${mbLimit} MB limit.` }, { status: 400 });
    }

    let courseId: string | null = null;
    if (classCode) {
      const course = await getCourseByCode(classCode);
      if (!course) {
        return NextResponse.json({ success: false, error: "Class not found." }, { status: 404 });
      }
      if (!(await canAccessCourse(session.id, course.id))) {
        return NextResponse.json({ success: false, error: "Access denied to this class." }, { status: 403 });
      }
      courseId = course.id;
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniqueFileName = `${Date.now()}_${cleanName}`;

    // Persist on local disk only in non-Vercel local environments; always persist BLOB in DB for Vercel compatibility
    const isRemoteOrVercel = Boolean(process.env.VERCEL === "1" || process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL);
    if (!isRemoteOrVercel) {
      const uploadDir = path.join(process.cwd(), "data", "uploads");
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, uniqueFileName), buffer);
    }

    const fileId = generateId("file");
    const now = new Date().toISOString();
    const mimeType = file.type || "application/octet-stream";

    const storedTitle =
      purpose === "avatar"
        ? "__avatar__"
        : purpose === "banner"
        ? "__banner__"
        : title || file.name;

    const db = await getDb();
    await db.run(
      `INSERT INTO materials (id, course_id, uploaded_by, original_name, stored_path, mime_type, file_size, title, file_data, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [fileId, courseId, session.id, file.name, uniqueFileName, mimeType, file.size, storedTitle, new Uint8Array(buffer), now]
    );

    return NextResponse.json({
      success: true,
      file: {
        id: fileId,
        name: file.name,
        size: file.size,
        type: mimeType,
        url: `/api/files/${fileId}`,
        uploadedAt: now,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to upload file.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
