"use client";

import React, { useState, useEffect } from "react";
import { SearchIcon } from "./icons/LearnityIcons";

interface CourseItem {
  id: string;
  title: string;
  roleScope: "Student" | "Teacher" | "Both";
  category: string;
  enrolledStudents?: number;
  progress?: number;
  instructor: string;
}

interface DashboardViewProps {
  user: { id: string; name: string; email: string; role: string };
  onLogout: () => void;
  onReturnToHero: () => void;
}

export default function DashboardView({
  user,
  onLogout,
  onReturnToHero,
}: DashboardViewProps) {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      setIsLoading(true);
      try {
        const queryParams = new URLSearchParams();
        if (user.role) queryParams.set("role", user.role);
        if (searchQuery) queryParams.set("q", searchQuery);

        const res = await fetch(`/api/courses?${queryParams.toString()}`);
        const data = await res.json();
        if (data.success) {
          setCourses(data.courses);
        }
      } catch {
        // Fallback gracefully
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourses();
  }, [user.role, searchQuery]);

  const categories = ["All", "Computer Science", "Design", "Pedagogy"];
  const filteredCourses =
    selectedCategory === "All"
      ? courses
      : courses.filter((c) => c.category === selectedCategory);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 relative z-10">
      {/* Session Hero Banner */}
      <div className="learnity-card p-6 sm:p-8 mb-8 border border-[#FFE8E6]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-block px-3 py-1 rounded-full bg-[#FFE7E5] border border-[#FCA7A3] text-[#753B2A] text-xs font-mono font-bold mb-2">
              Role: {user.role}
            </div>
            <h2 className="font-display text-[#753B2A] text-3xl sm:text-4xl font-bold leading-tight">
              Welcome back, {user.name}!
            </h2>
            <p className="font-tagline text-[#8B5E52] text-sm mt-1">
              {user.email} • ID: {user.id}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onReturnToHero}
              className="px-4 py-2 rounded-full border border-[#FED7D5] bg-[#FFF4F4] hover:bg-[#FFE7E5] text-[#753B2A] text-xs font-mono transition-colors"
            >
              View Hero Page
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="learnity-pill-btn px-5 py-2 text-sm font-bold"
            >
              Log Out
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Controls & Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        {/* Search Input */}
        <div className="learnity-input-wrapper w-full sm:w-72 px-3.5 py-2 flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-[#FFF2F1] border border-[#F6AEA8] text-[#D86860] flex items-center justify-center shrink-0">
            <SearchIcon className="w-3.5 h-3.5" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search learning modules..."
            className="w-full bg-transparent border-0 outline-none text-[#753B2A] placeholder-[#8B5E52] text-xs font-sans"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-mono transition-all ${
                selectedCategory === cat
                  ? "bg-[#FFB8B4] text-[#753B2A] font-bold shadow-2xs"
                  : "bg-white/80 border border-[#FED7D5] text-[#8B5E52] hover:bg-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Courses List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading ? (
          <div className="col-span-2 text-center py-12 font-mono text-[#8B5E52] text-sm">
            Loading course modules...
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="col-span-2 text-center py-12 font-mono text-[#8B5E52] text-sm">
            No course modules matching criteria.
          </div>
        ) : (
          filteredCourses.map((c) => (
            <div
              key={c.id}
              className="learnity-card p-5 border border-[#FFE8E6] flex flex-col justify-between hover:border-[#FCA7A3] transition-all hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#FFF0EF] border border-[#FED7D5] text-[#D86860]">
                    {c.category}
                  </span>
                  <span className="text-[10px] font-mono text-[#8B5E52]">
                    {c.instructor}
                  </span>
                </div>
                <h3 className="font-display text-[#753B2A] text-lg font-bold leading-snug">
                  {c.title}
                </h3>
              </div>

              <div className="mt-4 pt-3 border-t border-[#FFEFEF] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-16 bg-[#FFEAE8] rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-[#FFB8B4] h-full rounded-full"
                      style={{ width: `${c.progress || 0}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-[#8B5E52]">
                    {c.progress}%
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[#8B5E52]">
                  {c.enrolledStudents} learners
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
