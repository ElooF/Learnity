import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getDb } from "@/lib/database";
import { generateId } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { getCourseByCode, canAccessCourse } from "@/lib/access";

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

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
      return NextResponse.json({ success: false, error: "File exceeds 25 MB limit." }, { status: 400 });
    }

    let courseId: string | null = null;
    if (classCode) {
      const course = getCourseByCode(classCode);
      if (!course) {
        return NextResponse.json({ success: false, error: "Class not found." }, { status: 404 });
      }
      if (!canAccessCourse(session.id, course.id)) {
        return NextResponse.json({ success: false, error: "Access denied to this class." }, { status: 403 });
      }
      courseId = course.id;
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), "data", "uploads");
    await mkdir(uploadDir, { recursive: true });

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniqueFileName = `${Date.now()}_${cleanName}`;
    const storedPath = path.join(uploadDir, uniqueFileName);

    await writeFile(storedPath, buffer);

    const fileId = generateId("file");
    const now = new Date().toISOString();
    const mimeType = file.type || "application/octet-stream";

    const storedTitle =
      purpose === "avatar"
        ? "__avatar__"
        : purpose === "banner"
        ? "__banner__"
        : title || file.name;

    const db = getDb();
    db.prepare(
      `INSERT INTO materials (id, course_id, uploaded_by, original_name, stored_path, mime_type, file_size, title, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(fileId, courseId, session.id, file.name, uniqueFileName, mimeType, file.size, storedTitle, now);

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
