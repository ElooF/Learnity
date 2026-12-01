import { NextResponse } from "next/server";

interface CourseItem {
  id: string;
  title: string;
  roleScope: "Student" | "Teacher" | "Both";
  category: string;
  enrolledStudents?: number;
  progress?: number;
  instructor: string;
}

const COURSES: CourseItem[] = [
  {
    id: "cs101",
    title: "Full-Stack Web Development Foundations",
    roleScope: "Both",
    category: "Computer Science",
    enrolledStudents: 142,
    progress: 68,
    instructor: "Prof. Seth",
  },
  {
    id: "ds201",
    title: "Data Structures & Algorithmic Thinking",
    roleScope: "Both",
    category: "Computer Science",
    enrolledStudents: 98,
    progress: 45,
    instructor: "Dr. Elena Vance",
  },
  {
    id: "ux102",
    title: "User Experience & Visual Interaction Systems",
    roleScope: "Both",
    category: "Design",
    enrolledStudents: 85,
    progress: 90,
    instructor: "Prof. Seth",
  },
  {
    id: "tc301",
    title: "Curriculum Planning & Active Learning Strategies",
    roleScope: "Teacher",
    category: "Pedagogy",
    enrolledStudents: 34,
    progress: 30,
    instructor: "Dean Henderson",
  },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const role = searchParams.get("role");
  const query = searchParams.get("q")?.toLowerCase();

  let filtered = COURSES;

  if (role === "Teacher") {
    filtered = filtered.filter((c) => c.roleScope === "Teacher" || c.roleScope === "Both");
  } else if (role === "Student") {
    filtered = filtered.filter((c) => c.roleScope === "Student" || c.roleScope === "Both");
  }

  if (query) {
    filtered = filtered.filter(
      (c) =>
        c.title.toLowerCase().includes(query) ||
        c.category.toLowerCase().includes(query) ||
        c.instructor.toLowerCase().includes(query)
    );
  }

  return NextResponse.json({
    success: true,
    count: filtered.length,
    courses: filtered,
  });
}
