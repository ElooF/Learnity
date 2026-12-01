import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { getDb } from "@/lib/database";
import { getSession } from "@/lib/session";
import { canAccessCourse } from "@/lib/access";

interface MaterialRow {
  id: string;
  course_id: string | null;
  uploaded_by: string;
  original_name: string;
  stored_path: string;
  mime_type: string;
  title: string;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const forceDownload = searchParams.get("download") === "1";

  const { id } = await context.params;
  const db = getDb();
  const material = db
    .prepare("SELECT id, course_id, uploaded_by, original_name, stored_path, mime_type, title FROM materials WHERE id = ?")
    .get(id) as MaterialRow | undefined;

  if (!material) {
    return NextResponse.json({ success: false, error: "File not found." }, { status: 404 });
  }

  const isPublicProfileOrBanner = material.title === "__avatar__" || material.title === "__banner__";
  if (!isPublicProfileOrBanner) {
    if (material.course_id) {
      if (!canAccessCourse(session.id, material.course_id)) {
        return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
      }
    } else if (material.uploaded_by !== session.id) {
      return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
    }
  }

  try {
    const fullPath = path.join(process.cwd(), "data", "uploads", path.basename(material.stored_path));
    const buffer = await readFile(fullPath);

    const disposition = forceDownload ? "attachment" : "inline";

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": material.mime_type || "application/octet-stream",
        "Content-Disposition": `${disposition}; filename="${material.original_name.replace(/"/g, "")}"`,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "File missing on disk." }, { status: 404 });
  }
}
