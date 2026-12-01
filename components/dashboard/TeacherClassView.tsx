"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import TeacherUploadModal from "./TeacherUploadModal";
import TeacherAssignmentModal from "./TeacherAssignmentModal";
import CustomizeClassModal from "./CustomizeClassModal";
import { AnnouncementItem, AssignmentItem, ClassRoom } from "@/lib/db";
import {
  MessagesIcon,
  PlusIcon,
  UploadIcon,
  ActivityIcon,
  FileIcon,
  LinkIcon,
  EditPencilIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/icons/LearnityIcons";

interface TeacherClassViewProps {
  classItem: ClassRoom;
  onOpenMessages: () => void;
  onClassUpdated?: (updated: ClassRoom) => void;
  onRosterChanged?: () => void;
}

export default function TeacherClassView({
  classItem,
  onOpenMessages,
  onClassUpdated,
  onRosterChanged,
}: TeacherClassViewProps) {
  const classCode = classItem.code;
  const classSection = classItem.section || "BSIT";

  const [activeTab, setActiveTab] = useState<"stream" | "activities" | "roster">("stream");
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [expandedGradingId, setExpandedGradingId] = useState<string | null>(null);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; feedback: string }>>({});
  const [savingGradeKey, setSavingGradeKey] = useState<string | null>(null);
  const [removingStudentId, setRemovingStudentId] = useState<string | null>(null);
  const [activityModalState, setActivityModalState] = useState<{
    isOpen: boolean;
    mode: "create" | "edit-title" | "edit-description";
    assignment: AssignmentItem | null;
  }>({
    isOpen: false,
    mode: "create",
    assignment: null,
  });

  const actionMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setIsActionMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const fetchClassData = useCallback(async () => {
    try {
      const annRes = await fetch(`/api/messages?classCode=${encodeURIComponent(classCode)}&type=announcement`);
      const annData = await annRes.json();
      if (annData.success && Array.isArray(annData.messages)) {
        setAnnouncements(annData.messages);
      }

      const assignRes = await fetch(`/api/assignments?classCodes=${encodeURIComponent(classCode)}`);
      const assignData = await assignRes.json();
      if (assignData.success && Array.isArray(assignData.assignments)) {
        setAssignments(assignData.assignments);
      }
    } catch {}
  }, [classCode]);

  useEffect(() => {
    fetchClassData();
  }, [fetchClassData]);

  const handleDeletePost = async (postId: string) => {
    try {
      const res = await fetch(
        `/api/messages?type=announcement&id=${encodeURIComponent(postId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        setAnnouncements((prev) => prev.filter((a) => a.id !== postId));
      }
    } catch {}
  };

  const handleRemoveStudent = async (studentId: string) => {
    setRemovingStudentId(studentId);
    try {
      const res = await fetch(
        `/api/enroll?code=${encodeURIComponent(classCode)}&studentId=${encodeURIComponent(studentId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        onRosterChanged?.();
        fetchClassData();
      }
    } catch {
    } finally {
      setRemovingStudentId(null);
    }
  };

  const handleSaveGrade = async (assignmentId: string, studentId: string, maxPoints: number) => {
    const key = `${assignmentId}:${studentId}`;
    const draft = gradeDrafts[key];
    const scoreVal = draft?.score ?? "";
    const feedbackVal = draft?.feedback ?? "";

    setSavingGradeKey(key);
    try {
      const res = await fetch("/api/assignments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grade",
          assignmentId,
          studentId,
          score: scoreVal === "" ? null : Math.min(maxPoints, Math.max(0, Number(scoreVal))),
          feedback: feedbackVal,
        }),
      });
      const data = await res.json();
      if (data.success && data.assignment) {
        setAssignments((prev) => prev.map((a) => (a.id === data.assignment.id ? data.assignment : a)));
      }
    } catch {
    } finally {
      setSavingGradeKey(null);
    }
  };

  const hasBannerImage = Boolean(classItem.bannerUrl);
  const isDarkBanner = classItem.bannerColor === "#943C47" || classItem.bannerColor === "#753B2A";

  return (
    <div className="flex-1 min-w-0 flex flex-col select-none gap-4">
      {/* 1. Google Classroom-style Class Header Card */}
      <div
        className="rounded-[24px] p-6 shadow-xs border border-[#FCA7A3]/30 relative overflow-hidden min-h-[132px] flex items-end justify-between gap-4"
        style={{ backgroundColor: classItem.bannerColor || "#FED7D5" }}
      >
        {hasBannerImage && (
          <img
            src={classItem.bannerUrl}
            alt={`${classCode} banner`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className={`relative z-10 ${
            hasBannerImage ? "bg-black/40 backdrop-blur-[2px] rounded-2xl px-4 py-2" : ""
          }`}
        >
          <h2
            className={`font-tagline font-bold text-2xl tracking-tight ${
              hasBannerImage || isDarkBanner ? "text-white" : "text-[#753B2A]"
            }`}
          >
            {classItem.name || classCode}
          </h2>
          <p
            className={`font-tagline text-sm mt-0.5 ${
              hasBannerImage || isDarkBanner ? "text-white/90" : "text-[#8B5E52]"
            }`}
          >
            {classSection} · Code: {classCode}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCustomizeOpen(true)}
          className="relative z-10 px-4 py-2 rounded-full bg-white/90 hover:bg-white text-[#753B2A] font-tagline font-bold text-xs shadow-xs border border-[#FED7D5] cursor-pointer transition-all shrink-0"
        >
          Customize Class
        </button>
      </div>

      {/* 2. Top Action Controls & Tab Row */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={onOpenMessages}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FED7D5] hover:bg-[#FCA7A3]/60 text-[#753B2A] font-tagline font-bold text-sm shadow-2xs transition-all cursor-pointer border-0"
            title="Open Class Messages"
          >
            <div
              className="w-5 h-5 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] flex items-center justify-center text-[#753B2A] shrink-0"
              aria-hidden="true"
            >
              <MessagesIcon className="w-3 h-3" />
            </div>
            <span>Messages</span>
          </button>

          {/* Stream vs Activities vs Roster Tabs */}
          <div className="flex items-center gap-1 bg-[#FED7D5]/40 p-1 rounded-full border border-[#FED7D5] flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab("stream")}
              className={`px-4 py-1.5 rounded-full font-tagline font-bold text-xs transition-all cursor-pointer border-0 ${
                activeTab === "stream" ? "bg-[#FED7D5] text-[#753B2A] shadow-2xs" : "text-[#8B5E52] hover:text-[#753B2A]"
              }`}
            >
              Class Announcement
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("activities")}
              className={`px-4 py-1.5 rounded-full font-tagline font-bold text-xs transition-all cursor-pointer border-0 ${
                activeTab === "activities" ? "bg-[#FED7D5] text-[#753B2A] shadow-2xs" : "text-[#8B5E52] hover:text-[#753B2A]"
              }`}
            >
              Activities &amp; Assignments
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("roster")}
              className={`px-4 py-1.5 rounded-full font-tagline font-bold text-xs transition-all cursor-pointer border-0 inline-flex items-center gap-1.5 ${
                activeTab === "roster" ? "bg-[#FED7D5] text-[#753B2A] shadow-2xs" : "text-[#8B5E52] hover:text-[#753B2A]"
              }`}
            >
              <UsersIcon className="w-3.5 h-3.5" />
              <span>Students ({classItem.students.length})</span>
            </button>
          </div>
        </div>

        {/* Single Unified Teacher Action Button with Choice Menu */}
        <div className="relative" ref={actionMenuRef}>
          <button
            type="button"
            onClick={() => setIsActionMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-xs shadow-2xs transition-all cursor-pointer border-0"
            aria-expanded={isActionMenuOpen}
            aria-haspopup="menu"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>Create</span>
          </button>

          {isActionMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 bg-white rounded-[22px] p-2 shadow-xl border border-[#FED7D5] z-30 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-150"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsActionMenuOpen(false);
                  setIsUploadModalOpen(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-[16px] hover:bg-[#FFF4F4] text-left transition-colors cursor-pointer border-0 bg-transparent"
              >
                <div
                  className="w-8 h-8 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <UploadIcon className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-tagline font-bold text-xs text-[#753B2A]">
                    Announce / Upload Material
                  </p>
                  <p className="font-tagline text-[10px] text-[#8B5E52]">
                    Post announcement or class files
                  </p>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsActionMenuOpen(false);
                  setActivityModalState({
                    isOpen: true,
                    mode: "create",
                    assignment: null,
                  });
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-[16px] hover:bg-[#FFF4F4] text-left transition-colors cursor-pointer border-0 bg-transparent"
              >
                <div
                  className="w-8 h-8 rounded-full bg-[#943C47] text-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <ActivityIcon className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-tagline font-bold text-xs text-[#753B2A]">
                    Create Activity
                  </p>
                  <p className="font-tagline text-[10px] text-[#8B5E52]">
                    Add assignment with due date &amp; rubric
                  </p>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Class Stream / Announcements Feed */}
      {activeTab === "stream" && (
        <div className="flex flex-col gap-3.5 flex-1">
          {announcements.length === 0 ? (
            <div className="bg-[#FED7D5] rounded-[20px] p-8 text-center font-tagline text-sm text-[#8B5E52]">
              No posts yet. Click &apos;Create&apos; above to announce or upload materials.
            </div>
          ) : (
            announcements.map((ann) => (
              <div
                key={ann.id}
                className="bg-[#FED7D5] rounded-[22px] p-5 border border-[#FCA7A3]/30 shadow-xs flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] text-xs font-tagline font-bold flex items-center justify-center shrink-0">
                      {ann.authorAvatar ? (
                        <img src={ann.authorAvatar} alt={ann.author} className="w-full h-full object-cover" />
                      ) : (
                        <span>{ann.avatarLabel || ann.author.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-tagline font-bold text-sm text-[#753B2A] leading-tight truncate">
                          {ann.author}
                        </h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/70 text-[#8B5E52]">
                          {ann.authorRole}
                        </span>
                      </div>
                      <span className="font-tagline text-[11px] text-[#8B5E52]">
                        {ann.postedDate}
                      </span>
                    </div>
                  </div>

                  {/* Delete Any Post (Teacher or Student) */}
                  <button
                    type="button"
                    onClick={() => handleDeletePost(ann.id)}
                    className="w-8 h-8 rounded-full hover:bg-white/60 text-[#8B5E52] hover:text-red-600 flex items-center justify-center border-0 bg-transparent cursor-pointer transition-colors shrink-0"
                    title="Delete Post"
                    aria-label="Delete Post"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>

                {ann.content && (
                  <p className="font-tagline text-sm text-[#753B2A] leading-relaxed whitespace-pre-wrap">
                    {ann.content}
                  </p>
                )}

                {((ann.files && ann.files.length > 0) || (ann.links && ann.links.length > 0)) && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#FCA7A3]/30">
                    {ann.files?.map((f) => (
                      <a
                        key={f.id}
                        href={f.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-full border border-[#FED7D5] text-xs font-tagline font-bold text-[#753B2A] hover:bg-[#FFF4F4] transition-colors shadow-2xs no-underline"
                      >
                        <FileIcon className="w-3.5 h-3.5 text-[#8B5E52] shrink-0" />
                        <span className="truncate max-w-[200px]">{f.name}</span>
                        <span className="text-[10px] text-[#8B5E52]">
                          ({Math.max(1, Math.round(f.size / 1024))} KB)
                        </span>
                      </a>
                    ))}
                    {ann.links?.map((l, i) => (
                      <a
                        key={i}
                        href={l}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-full border border-[#FED7D5] text-xs font-tagline font-bold text-[#753B2A] hover:bg-[#FFF4F4] transition-colors shadow-2xs no-underline"
                      >
                        <LinkIcon className="w-3.5 h-3.5 text-[#8B5E52] shrink-0" />
                        <span className="truncate max-w-[220px]">{l}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* 4. Teacher Assignment / Activities View + Submissions & Grading */}
      {activeTab === "activities" && (
        <div className="flex flex-col gap-4 flex-1">
          {assignments.length === 0 ? (
            <div className="bg-[#FED7D5] rounded-[20px] p-8 text-center font-tagline text-sm text-[#8B5E52]">
              No activities created for this course yet. Click &apos;Create&apos; above to add an activity.
            </div>
          ) : (
            assignments.map((assignment) => {
              const subs = assignment.studentSubmissions || [];
              const submittedCount = subs.filter((s) => s.files.length > 0).length;
              const isGradingOpen = expandedGradingId === assignment.id;

              return (
                <div
                  key={assignment.id}
                  className="bg-[#FED7D5] rounded-[22px] p-6 shadow-xs border border-[#FCA7A3]/30 flex flex-col gap-3 relative"
                >
                  {/* Header with Edit Pencil */}
                  <div className="flex items-start justify-between pb-3 border-b border-[#753B2A]/35">
                    <div className="flex items-start gap-3">
                      <div
                        className="w-9 h-9 rounded-full bg-[#943C47] text-white flex items-center justify-center shrink-0 shadow-2xs"
                        aria-hidden="true"
                      >
                        <ActivityIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-tagline font-bold text-lg text-[#753B2A] leading-tight">
                          {assignment.title}
                        </h3>
                        <p className="font-tagline text-[11px] text-[#8B5E52] mt-0.5">
                          {classCode} • {assignment.dueTime || "11:59 PM"}
                          {assignment.isClosed ? " · Closed" : ""}
                        </p>
                        <p className="font-tagline font-bold text-xs text-[#753B2A] mt-0.5">
                          {assignment.points} points | Due {assignment.dueDate || "No due date"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setActivityModalState({
                          isOpen: true,
                          mode: "edit-title",
                          assignment,
                        })
                      }
                      className="w-8 h-8 rounded-full hover:bg-white/60 flex items-center justify-center text-[#753B2A] cursor-pointer border-0 bg-transparent transition-colors shrink-0"
                      title="Edit Activity Title, Date & Points"
                      aria-label="Edit Activity Title"
                    >
                      <EditPencilIcon className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Description with Top-Right Edit Pencil */}
                  <div className="flex items-start justify-between gap-4 pt-1 min-h-[80px]">
                    <p className="font-tagline text-sm text-[#753B2A] leading-relaxed whitespace-pre-wrap flex-1">
                      {assignment.description || "No instructions provided yet."}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setActivityModalState({
                          isOpen: true,
                          mode: "edit-description",
                          assignment,
                        })
                      }
                      className="w-8 h-8 rounded-full hover:bg-white/60 flex items-center justify-center text-[#753B2A] cursor-pointer border-0 bg-transparent transition-colors shrink-0"
                      title="Edit Activity Instructions"
                      aria-label="Edit Activity Instructions"
                    >
                      <EditPencilIcon className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Student Submissions & Manual Grading Toggle */}
                  <div className="pt-2 border-t border-[#FCA7A3]/40 flex items-center justify-between flex-wrap gap-2">
                    <span className="font-tagline text-xs text-[#8B5E52]">
                      {submittedCount} of {subs.length} students submitted
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGradingId((prev) => (prev === assignment.id ? null : assignment.id))
                      }
                      className="px-4 py-1.5 rounded-full bg-white hover:bg-[#FFF4F4] text-[#753B2A] font-tagline font-bold text-xs border border-[#FCA7A3]/40 cursor-pointer shadow-2xs"
                    >
                      {isGradingOpen ? "Hide Submissions" : "View Submissions & Grade"}
                    </button>
                  </div>

                  {isGradingOpen && (
                    <div className="mt-2 bg-[#FFF4F4] rounded-[18px] p-4 border border-[#FED7D5] flex flex-col gap-3">
                      {subs.length === 0 ? (
                        <p className="font-tagline text-xs text-[#8B5E52] italic text-center py-3">
                          No students enrolled in this class yet.
                        </p>
                      ) : (
                        subs.map((sub) => {
                          const key = `${assignment.id}:${sub.studentId}`;
                          const draft = gradeDrafts[key] ?? {
                            score: sub.score !== null ? String(sub.score) : "",
                            feedback: sub.feedback || "",
                          };
                          return (
                            <div
                              key={sub.studentId}
                              className="bg-white rounded-2xl p-3.5 border border-[#FED7D5] flex flex-col gap-2.5"
                            >
                              <div className="flex items-center justify-between gap-3 flex-wrap">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <img
                                    src={sub.studentAvatar || "/User.png"}
                                    alt={sub.studentName}
                                    className="w-8 h-8 rounded-full object-cover border border-[#FED7D5] shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-tagline font-bold text-xs text-[#753B2A] truncate">
                                      {sub.studentName}
                                    </p>
                                    <p className="font-tagline text-[10px] text-[#8B5E52] truncate">
                                      {sub.files.length > 0 ? "Submitted" : assignment.isClosed ? "Missing" : "Not submitted"}
                                    </p>
                                  </div>
                                </div>

                                {/* Manual Grade Input */}
                                <div className="flex items-center gap-2 flex-wrap">
                                  <input
                                    type="number"
                                    min={0}
                                    max={assignment.points}
                                    value={draft.score}
                                    onChange={(e) =>
                                      setGradeDrafts((prev) => ({
                                        ...prev,
                                        [key]: { ...draft, score: e.target.value },
                                      }))
                                    }
                                    placeholder={`0-${assignment.points}`}
                                    className="w-20 bg-[#FFF4F4] border border-[#FED7D5] rounded-xl px-2.5 py-1 font-tagline text-xs font-bold text-[#753B2A] outline-none"
                                  />
                                  <span className="font-tagline text-xs text-[#8B5E52]">/ {assignment.points}</span>
                                  <input
                                    type="text"
                                    value={draft.feedback}
                                    onChange={(e) =>
                                      setGradeDrafts((prev) => ({
                                        ...prev,
                                        [key]: { ...draft, feedback: e.target.value },
                                      }))
                                    }
                                    placeholder="Feedback (optional)"
                                    className="w-40 bg-[#FFF4F4] border border-[#FED7D5] rounded-xl px-2.5 py-1 font-tagline text-xs text-[#753B2A] outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSaveGrade(assignment.id, sub.studentId, assignment.points)}
                                    disabled={savingGradeKey === key}
                                    className="px-3.5 py-1 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-xs border-0 cursor-pointer disabled:opacity-50"
                                  >
                                    {savingGradeKey === key ? "Saving..." : "Save Grade"}
                                  </button>
                                </div>
                              </div>

                              {/* Submitted Files / Links */}
                              {sub.files.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {sub.files.map((f) => (
                                    <a
                                      key={f.id}
                                      href={f.type === "file" && f.url ? `${f.url}?download=1` : f.url || "#"}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 bg-[#FFF4F4] px-3 py-1 rounded-full border border-[#FED7D5] text-[11px] font-tagline font-bold text-[#753B2A] hover:bg-[#FFEAE8] no-underline"
                                    >
                                      {f.type === "link" ? (
                                        <LinkIcon className="w-3 h-3 text-[#8B5E52]" />
                                      ) : (
                                        <FileIcon className="w-3 h-3 text-[#8B5E52]" />
                                      )}
                                      <span className="truncate max-w-[180px]">{f.name}</span>
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 5. Teacher Class Roster & Remove Student */}
      {activeTab === "roster" && (
        <div className="bg-[#FED7D5] rounded-[22px] p-6 shadow-xs border border-[#FCA7A3]/30 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-tagline font-bold text-lg text-[#753B2A]">Enrolled Students</h3>
              <p className="font-tagline text-xs text-[#8B5E52]">
                Share class code <span className="font-bold text-[#753B2A]">{classCode}</span> with students to join
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/80 font-tagline font-bold text-xs text-[#753B2A]">
              {classItem.students.length} {classItem.students.length === 1 ? "Student" : "Students"}
            </span>
          </div>

          {classItem.students.length === 0 ? (
            <div className="bg-[#FFF4F4] rounded-[18px] p-8 text-center font-tagline text-sm text-[#8B5E52]">
              No students enrolled in {classCode} yet.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {classItem.students.map((std) => (
                <div
                  key={std.id}
                  className="bg-[#FFF4F4] rounded-2xl px-4 py-3 border border-[#FED7D5] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={std.avatar || "/User.png"}
                      alt={std.name}
                      className="w-10 h-10 rounded-full object-cover border border-[#FCA7A3] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-tagline font-bold text-sm text-[#753B2A] truncate">{std.name}</p>
                      <p className="font-tagline text-xs text-[#8B5E52] truncate">{std.email}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveStudent(std.id)}
                    disabled={removingStudentId === std.id}
                    className="px-4 py-1.5 rounded-full bg-white hover:bg-red-50 text-[#943C47] font-tagline font-bold text-xs border border-[#FED7D5] cursor-pointer transition-colors disabled:opacity-50 shrink-0"
                  >
                    {removingStudentId === std.id ? "Removing..." : "Remove"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <TeacherUploadModal
        isOpen={isUploadModalOpen}
        classCode={classCode}
        onClose={() => setIsUploadModalOpen(false)}
        onUploadSuccess={() => {
          setActiveTab("stream");
          fetchClassData();
        }}
      />

      <TeacherAssignmentModal
        isOpen={activityModalState.isOpen}
        mode={activityModalState.mode}
        classCode={classCode}
        assignment={activityModalState.assignment}
        onClose={() =>
          setActivityModalState((prev) => ({
            ...prev,
            isOpen: false,
          }))
        }
        onSuccess={(saved, isNew) => {
          if (isNew) {
            setAssignments((prev) => [saved, ...prev]);
            setActiveTab("activities");
          } else {
            setAssignments((prev) => prev.map((a) => (a.id === saved.id ? saved : a)));
          }
        }}
      />

      <CustomizeClassModal
        isOpen={isCustomizeOpen}
        classItem={classItem}
        onClose={() => setIsCustomizeOpen(false)}
        onUpdated={(updated) => {
          onClassUpdated?.(updated);
        }}
      />
    </div>
  );
}
