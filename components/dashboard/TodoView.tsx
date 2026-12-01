"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Assignment } from "../../app/api/assignments/route";
import { EnrolledClass } from "../../app/api/enroll/route";
import { ActivityIcon } from "../icons/LearnityIcons";

interface TodoViewProps {
  enrolledClasses: EnrolledClass[];
  onSelectAssignment: (assignment: Assignment) => void;
}

type TodoTab = "Assigned" | "Missing" | "Done";

function formatPostedDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `Posted ${d.toLocaleDateString("en-US", { weekday: "long" })}, ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

export default function TodoView({ enrolledClasses, onSelectAssignment }: TodoViewProps) {
  const [activeTab, setActiveTab] = useState<TodoTab>("Assigned");
  const [filterClass, setFilterClass] = useState("All Classes");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    noDueDate: true,
    thisWeek: true,
    nextWeek: true,
    later: true,
  });

  const fetchAssignments = useCallback(async () => {
    if (enrolledClasses.length === 0) {
      setAssignments([]);
      return;
    }
    const codes = enrolledClasses.map((c) => c.code).join(",");
    try {
      const res = await fetch(`/api/assignments?classCodes=${encodeURIComponent(codes)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.assignments)) {
        setAssignments(data.assignments);
      }
    } catch {}
  }, [enrolledClasses]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  const endOfThisWeek = new Date(startOfWeek);
  endOfThisWeek.setDate(startOfWeek.getDate() + 6);
  endOfThisWeek.setHours(23, 59, 59, 999);
  const endOfNextWeek = new Date(endOfThisWeek);
  endOfNextWeek.setDate(endOfThisWeek.getDate() + 7);

  const filtered = assignments.filter((a) => {
    const matchClass = filterClass === "All Classes" || a.classCode === filterClass;
    const matchTab =
      activeTab === "Assigned"
        ? a.status === "Assigned"
        : activeTab === "Missing"
        ? a.status === "Missing"
        : a.status === "Done" || a.status === "Submitted";
    return matchClass && matchTab;
  });

  function bucketAssignment(a: Assignment): "noDueDate" | "thisWeek" | "nextWeek" | "later" {
    const raw = a.dueAt || a.dueDate;
    if (!raw) return "noDueDate";
    const due = new Date(raw);
    if (isNaN(due.getTime())) return "thisWeek";
    if (due <= endOfThisWeek) return "thisWeek";
    if (due <= endOfNextWeek) return "nextWeek";
    return "later";
  }

  const sections: { key: string; label: string; items: Assignment[] }[] = [
    { key: "noDueDate", label: "No Due Date", items: filtered.filter((a) => bucketAssignment(a) === "noDueDate") },
    { key: "thisWeek", label: "This Week", items: filtered.filter((a) => bucketAssignment(a) === "thisWeek") },
    { key: "nextWeek", label: "Next Week", items: filtered.filter((a) => bucketAssignment(a) === "nextWeek") },
    { key: "later", label: "Later", items: filtered.filter((a) => bucketAssignment(a) === "later") },
  ];

  function toggleSection(key: string) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const renderAssignmentRow = (assignment: Assignment, showDivider: boolean) => (
    <button
      key={assignment.id}
      type="button"
      onClick={() => onSelectAssignment(assignment)}
      className={`w-full flex items-center justify-between py-3 px-2 bg-transparent border-0 cursor-pointer text-left hover:bg-[#FFF4F4] rounded-xl transition-colors ${
        showDivider ? "border-b border-[#FED7D5]" : ""
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-8 h-8 rounded-full bg-[#943C47] text-white shrink-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <ActivityIcon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="font-tagline font-bold text-sm text-[#753B2A] truncate">{assignment.title}</p>
          <p className="font-tagline text-[11px] text-[#8B5E52]">{assignment.classCode}</p>
          <p className="font-tagline text-[10.5px] text-[#8B5E52]">{formatPostedDate(assignment.postedDate)}</p>
        </div>
      </div>
      <div className="flex items-center gap-2.5 shrink-0 ml-3">
        {assignment.grade !== null && assignment.grade !== undefined && (
          <span className="px-2.5 py-0.5 rounded-full bg-[#FED7D5] text-[#943C47] font-tagline font-bold text-[11px]">
            {assignment.grade} / {assignment.points}
          </span>
        )}
        {assignment.dueDate && (
          <span className="font-tagline text-xs text-[#8B5E52]">
            {assignment.dueDate}{assignment.dueTime ? `, ${assignment.dueTime}` : ""}
          </span>
        )}
      </div>
    </button>
  );

  return (
    <div className="flex-1 min-w-0 flex flex-col select-none">
      {/* Tabs Row */}
      <div className="flex items-center gap-1 mb-5">
        {(["Assigned", "Missing", "Done"] as TodoTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-full font-tagline font-bold text-sm transition-all cursor-pointer border-0 ${
              activeTab === tab
                ? "bg-[#FED7D5] text-[#753B2A] shadow-2xs"
                : "bg-transparent text-[#8B5E52] hover:bg-[#FFF0EF]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Class Filter Dropdown */}
      <div className="mb-5">
        <select
          value={filterClass}
          onChange={(e) => setFilterClass(e.target.value)}
          className="bg-white border border-[#FED7D5] rounded-xl px-4 py-2 font-tagline text-sm text-[#753B2A] font-bold cursor-pointer outline-none focus:ring-2 focus:ring-[#FCA7A3] min-w-[160px] shadow-2xs"
        >
          <option value="All Classes">All Classes</option>
          {enrolledClasses.map((c) => (
            <option key={c.code} value={c.code}>{c.code}</option>
          ))}
        </select>
      </div>

      {/* Missing & Done Dedicated Views */}
      {activeTab === "Missing" ? (
        filtered.length === 0 ? (
          <div className="bg-[#FED7D5]/60 rounded-[22px] p-10 text-center border border-[#FCA7A3]/30">
            <p className="font-tagline font-bold text-sm sm:text-base text-[#753B2A]">
              You don&apos;t have tasks missing.
            </p>
          </div>
        ) : (
          <div className="bg-white/70 rounded-[22px] p-3 border border-[#FED7D5] flex flex-col">
            {filtered.map((a, idx) => renderAssignmentRow(a, idx < filtered.length - 1))}
          </div>
        )
      ) : activeTab === "Done" ? (
        filtered.length === 0 ? (
          <div className="bg-[#FED7D5]/60 rounded-[22px] p-10 text-center border border-[#FCA7A3]/30">
            <p className="font-tagline font-bold text-sm sm:text-base text-[#753B2A]">
              You haven&apos;t done any activities yet.
            </p>
          </div>
        ) : (
          <div className="bg-white/70 rounded-[22px] p-3 border border-[#FED7D5] flex flex-col">
            {filtered.map((a, idx) => renderAssignmentRow(a, idx < filtered.length - 1))}
          </div>
        )
      ) : (
        /* Assigned Accordion Sections */
        <div className="flex flex-col gap-0">
          {sections.map((section) => (
            <div key={section.key} className="border-b border-[#FED7D5]">
              <button
                type="button"
                onClick={() => toggleSection(section.key)}
                className="w-full flex items-center justify-between py-3.5 px-1 bg-transparent border-0 cursor-pointer text-left group"
              >
                <span className="font-tagline font-bold text-base text-[#753B2A]">{section.label}</span>
                <div className="flex items-center gap-3">
                  <span className="font-tagline text-sm text-[#8B5E52] font-bold">{section.items.length}</span>
                  <span className="text-[#8B5E52] text-sm font-bold">
                    {openSections[section.key] ? "∨" : "∧"}
                  </span>
                </div>
              </button>

              {openSections[section.key] && section.items.length > 0 && (
                <div className="pb-2 flex flex-col gap-0">
                  {section.items.map((assignment, idx) =>
                    renderAssignmentRow(assignment, idx < section.items.length - 1)
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
