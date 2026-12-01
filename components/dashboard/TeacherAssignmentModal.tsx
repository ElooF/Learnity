"use client";

import React, { useState, useEffect } from "react";
import { AssignmentItem } from "@/lib/db";
import { CloseIcon, CalendarIcon } from "@/components/icons/LearnityIcons";

interface TeacherAssignmentModalProps {
  isOpen: boolean;
  mode: "create" | "edit-title" | "edit-description";
  classCode: string;
  assignment: AssignmentItem | null;
  onClose: () => void;
  onSuccess: (saved: AssignmentItem, isNew: boolean) => void;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function formatDisplayDate(year: number, month: number, day: number): string {
  const d = new Date(year, month, day);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDisplayTime(time24: string): string {
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (isNaN(h) || isNaN(m)) return "11:59 PM";
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export default function TeacherAssignmentModal({
  isOpen,
  mode,
  classCode,
  assignment,
  onClose,
  onSuccess,
}: TeacherAssignmentModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [points, setPoints] = useState(100);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [selectedDate, setSelectedDate] = useState<{ y: number; m: number; d: number }>(() => {
    const t = new Date();
    return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() };
  });
  const [endTime24, setEndTime24] = useState("23:59");
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isRubricOpen, setIsRubricOpen] = useState(false);
  const [tempScore, setTempScore] = useState("100");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setIsDatePickerOpen(false);
    setIsRubricOpen(false);

    if (mode === "create" || !assignment) {
      const t = new Date();
      t.setDate(t.getDate() + 2);
      setTitle("");
      setDescription("");
      setPoints(100);
      setTempScore("100");
      setViewYear(t.getFullYear());
      setViewMonth(t.getMonth());
      setSelectedDate({ y: t.getFullYear(), m: t.getMonth(), d: t.getDate() });
      setEndTime24("23:59");
    } else {
      setTitle(assignment.title || "");
      setDescription(assignment.description || "");
      setPoints(assignment.points || 100);
      setTempScore(String(assignment.points || 100));

      const base = assignment.dueAt ? new Date(assignment.dueAt) : new Date();
      if (!isNaN(base.getTime())) {
        setViewYear(base.getFullYear());
        setViewMonth(base.getMonth());
        setSelectedDate({ y: base.getFullYear(), m: base.getMonth(), d: base.getDate() });
        setEndTime24(
          `${String(base.getHours()).padStart(2, "0")}:${String(base.getMinutes()).padStart(2, "0")}`
        );
      }
    }
  }, [isOpen, mode, assignment]);

  if (!isOpen) return null;

  const isCreate = mode === "create";
  const isDescOnly = mode === "edit-description";

  const dueDateDisplay = formatDisplayDate(selectedDate.y, selectedDate.m, selectedDate.d);
  const dueTimeDisplay = formatDisplayTime(endTime24);

  const buildDueAtIso = () => {
    const [hStr, mStr] = endTime24.split(":");
    const h = Number(hStr) || 23;
    const m = Number(mStr) || 59;
    return new Date(selectedDate.y, selectedDate.m, selectedDate.d, h, m, 59).toISOString();
  };

  const handleSave = async () => {
    if (isCreate && !title.trim()) {
      setErrorMsg("Please enter a title for your activity.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    const dueAt = buildDueAtIso();

    try {
      if (isCreate) {
        const res = await fetch("/api/assignments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            classCode,
            title: title.trim(),
            description: description.trim(),
            points: Number(points) || 100,
            dueDate: dueDateDisplay,
            dueTime: dueTimeDisplay,
            dueAt,
          }),
        });
        const data = await res.json();
        if (data.success && data.assignment) {
          onSuccess(data.assignment, true);
          onClose();
        } else {
          setErrorMsg(data.error || "Failed to create activity.");
        }
      } else if (assignment) {
        const res = await fetch("/api/assignments", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: assignment.id,
            title: title.trim() || assignment.title,
            description: description.trim(),
            points: Number(points) || 100,
            dueDate: dueDateDisplay,
            dueTime: dueTimeDisplay,
            dueAt,
          }),
        });
        const data = await res.json();
        if (data.success && data.assignment) {
          onSuccess(data.assignment, false);
          onClose();
        } else {
          setErrorMsg(data.error || "Failed to update activity.");
        }
      }
    } catch {
      setErrorMsg("Network error while saving activity.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-xs p-4 animate-in fade-in duration-150"
        onClick={onClose}
      >
        <div
          className="w-full max-w-[620px] bg-white rounded-[28px] p-7 sm:p-8 shadow-2xl border border-[#FED7D5] relative animate-in zoom-in-95 duration-150 flex flex-col gap-4"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between">
            <h2 className="font-tagline font-bold text-2xl text-[#753B2A] tracking-tight">
              {isCreate
                ? "Create Activity"
                : isDescOnly
                ? "Instructions of the Activity"
                : "Title of the Activity"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full hover:bg-[#FFEAE8] text-[#8B5E52] hover:text-[#753B2A] flex items-center justify-center bg-transparent border-0 cursor-pointer leading-none"
              title="Close"
              aria-label="Close"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>

          {!isDescOnly && (
            <div className="bg-[#FFF4F4] rounded-[20px] p-4 border border-[#FED7D5]/60 min-h-[110px] flex flex-col">
              <textarea
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter the title of your activity."
                rows={isCreate ? 2 : 4}
                className="w-full bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52] resize-none leading-relaxed flex-1"
              />
            </div>
          )}

          {(isCreate || isDescOnly) && (
            <div className="bg-[#FFF4F4] rounded-[20px] p-4 border border-[#FED7D5]/60 min-h-[110px] flex flex-col">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter the instructions or details of your activity."
                rows={4}
                className="w-full bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52] resize-none leading-relaxed flex-1"
              />
            </div>
          )}

          {errorMsg && (
            <p className="font-tagline text-xs text-[#943C47] font-bold px-1">{errorMsg}</p>
          )}

          {/* Bottom Bar: Calendar + Deadline Summary & Score on Left, Cancel & Done on Right */}
          <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => setIsDatePickerOpen(true)}
                className="h-10 px-3.5 rounded-full bg-[#943C47] text-white flex items-center gap-2 hover:bg-[#7d323b] transition-colors cursor-pointer shadow-xs border-0"
                title="Select Due Date & End Time"
                aria-label="Select Due Date & End Time"
              >
                <CalendarIcon className="w-4 h-4 shrink-0" />
                <span className="font-tagline font-bold text-xs whitespace-nowrap">
                  {dueDateDisplay} · {dueTimeDisplay}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsRubricOpen(true)}
                className="px-4 py-2.5 rounded-lg bg-[#943C47] text-white font-tagline font-bold text-xs hover:bg-[#7d323b] transition-colors cursor-pointer shadow-xs border-0"
                title="Edit Score / Rubric"
              >
                0 / {points}
              </button>
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 text-sm font-tagline font-bold text-[#8B5E52] hover:text-[#753B2A] bg-transparent border-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSubmitting}
                className="px-7 py-2 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-sm shadow-xs transition-all cursor-pointer border-0 disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Done"}
              </button>
            </div>
          </div>

          {/* 2. DYNAMIC YEAR / MONTH / DAY + END TIME PICKER */}
          {isDatePickerOpen && (
            <div
              className="fixed inset-0 z-60 flex items-center justify-center bg-black/35 backdrop-blur-xs p-4 animate-in fade-in duration-150"
              onClick={() => setIsDatePickerOpen(false)}
            >
              <div
                className="w-full max-w-[360px] bg-white rounded-[26px] p-5 shadow-2xl border border-[#753B2A]/30 relative animate-in zoom-in-95 duration-150 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Month & Year Navigation */}
                <div className="flex items-center justify-between pb-2 border-b border-[#753B2A]/20 gap-2">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    className="w-7 h-7 rounded-full hover:bg-[#FFEAE8] text-[#753B2A] font-bold text-sm bg-transparent border-0 cursor-pointer"
                    aria-label="Previous Month"
                  >
                    ‹
                  </button>

                  <div className="flex items-center gap-1.5">
                    <select
                      value={viewMonth}
                      onChange={(e) => setViewMonth(Number(e.target.value))}
                      className="font-tagline font-bold text-sm text-[#753B2A] bg-[#FFF4F4] border border-[#FED7D5] rounded-lg px-2 py-1 outline-none cursor-pointer"
                      aria-label="Select Month"
                    >
                      {MONTHS.map((m, idx) => (
                        <option key={m} value={idx}>{m}</option>
                      ))}
                    </select>

                    <select
                      value={viewYear}
                      onChange={(e) => setViewYear(Number(e.target.value))}
                      className="font-tagline font-bold text-sm text-[#753B2A] bg-[#FFF4F4] border border-[#FED7D5] rounded-lg px-2 py-1 outline-none cursor-pointer"
                      aria-label="Select Year"
                    >
                      {Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 1 + i).map((yr) => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    className="w-7 h-7 rounded-full hover:bg-[#FFEAE8] text-[#753B2A] font-bold text-sm bg-transparent border-0 cursor-pointer"
                    aria-label="Next Month"
                  >
                    ›
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDatePickerOpen(false)}
                    className="text-[#8B5E52] hover:text-[#753B2A] flex items-center justify-center bg-transparent border-0 cursor-pointer p-1 leading-none"
                    aria-label="Close Calendar"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </div>

                {/* Days of week header */}
                <div className="grid grid-cols-7 gap-1 text-center font-tagline text-[11px] font-bold text-[#8B5E52]">
                  <span>SUN</span>
                  <span>MON</span>
                  <span>TUE</span>
                  <span>WED</span>
                  <span>THU</span>
                  <span>FRI</span>
                  <span>SAT</span>
                </div>

                {/* Calendar Days Grid */}
                <div className="grid grid-cols-7 gap-1 text-center font-tagline text-xs font-medium text-[#753B2A]">
                  {Array.from({ length: firstWeekday }, (_, i) => (
                    <div key={`empty-${i}`} className="w-8 h-8" />
                  ))}
                  {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => {
                    const isSelected =
                      selectedDate.y === viewYear &&
                      selectedDate.m === viewMonth &&
                      selectedDate.d === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDate({ y: viewYear, m: viewMonth, d })}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer border-0 font-bold mx-auto ${
                          isSelected
                            ? "bg-[#943C47] text-white shadow-2xs"
                            : "hover:bg-[#FFEAE8] text-[#753B2A] bg-transparent"
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>

                {/* End Time Selector */}
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#FED7D5]/60">
                  <label className="font-tagline font-bold text-xs text-[#753B2A]">
                    End Time
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={endTime24}
                      onChange={(e) => setEndTime24(e.target.value || "23:59")}
                      className="bg-[#FFF4F4] border border-[#FED7D5] rounded-xl px-3 py-1.5 font-tagline text-xs font-bold text-[#753B2A] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setIsDatePickerOpen(false)}
                      className="px-4 py-1.5 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-xs border-0 cursor-pointer"
                    >
                      Set
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. RUBRIC / SCORE MODAL */}
          {isRubricOpen && (
            <div
              className="fixed inset-0 z-60 flex items-center justify-center bg-black/35 backdrop-blur-xs p-4 animate-in fade-in duration-150"
              onClick={() => setIsRubricOpen(false)}
            >
              <div
                className="w-full max-w-[320px] bg-white rounded-[26px] p-5 shadow-2xl border border-[#753B2A]/30 relative animate-in zoom-in-95 duration-150 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-tagline font-bold text-lg text-[#753B2A]">Rubric</h3>
                  <button
                    type="button"
                    onClick={() => setIsRubricOpen(false)}
                    className="text-[#8B5E52] hover:text-[#753B2A] flex items-center justify-center bg-transparent border-0 cursor-pointer p-1 leading-none"
                    aria-label="Close Rubric"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={tempScore}
                    onChange={(e) => setTempScore(e.target.value)}
                    placeholder="Enter Score"
                    className="flex-1 rounded-full bg-[#FFAFA8]/60 px-4 py-2 font-tagline text-xs font-bold text-[#753B2A] placeholder-[#8B5E52] outline-none border-0"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPoints(Math.max(1, Number(tempScore) || 100));
                      setIsRubricOpen(false);
                    }}
                    className="px-5 py-2 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-xs shadow-2xs border-0 cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
