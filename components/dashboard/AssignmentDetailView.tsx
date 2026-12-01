"use client";

import React, { useState, useRef, useEffect } from "react";
import { Assignment, SubmittedFile } from "../../app/api/assignments/route";

interface AssignmentDetailViewProps {
  assignment: Assignment;
  onBack: () => void;
}

export default function AssignmentDetailView({ assignment, onBack }: AssignmentDetailViewProps) {
  const [submittedFiles, setSubmittedFiles] = useState<SubmittedFile[]>(assignment.submittedFiles || []);
  const [uploadDropdownOpen, setUploadDropdownOpen] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [notification, setNotification] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClosed, setIsClosed] = useState(Boolean(assignment.isClosed));
  const dropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSubmittedFiles(assignment.submittedFiles || []);
    setIsClosed(Boolean(assignment.isClosed));
  }, [assignment]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUploadDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const notify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const addSubmission = async (type: "link" | "file", name: string, url: string) => {
    if (isClosed) {
      notify("This activity is closed. The deadline has passed.");
      return;
    }
    try {
      const res = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId: assignment.id, type, name, url }),
      });
      const data = await res.json();
      if (data.success && data.file) {
        setSubmittedFiles((prev) => [...prev, data.file]);
        notify(`Submitted: ${name}`);
      } else {
        if (res.status === 403) setIsClosed(true);
        notify(data.error || "Failed to submit work.");
      }
    } catch {
      notify("Network error submitting work.");
    }
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkInput.trim();
    if (!trimmed) return;
    setLinkModalOpen(false);
    setLinkInput("");
    await addSubmission("link", trimmed, trimmed);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadDropdownOpen(false);

    if (isClosed) {
      notify("This activity is closed. The deadline has passed.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("classCode", assignment.classCode);
      formData.append("purpose", "submission");
      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
      const uploadData = await uploadRes.json();
      if (uploadData.success && uploadData.file) {
        await addSubmission("file", uploadData.file.name, uploadData.file.url);
      } else {
        notify(uploadData.error || "Failed to upload file.");
      }
    } catch {
      notify("Network error uploading file.");
    } finally {
      setIsSubmitting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveFile = async (fileId: string) => {
    if (isClosed) {
      notify("Cannot remove files after the deadline.");
      return;
    }
    try {
      const res = await fetch(
        `/api/assignments?fileId=${encodeURIComponent(fileId)}&assignmentId=${encodeURIComponent(assignment.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        setSubmittedFiles((prev) => prev.filter((f) => f.id !== fileId));
      } else {
        notify(data.error || "Failed to remove file.");
      }
    } catch {}
  };

  const handleSubmit = async () => {
    if (isClosed) {
      notify("This activity is closed. Submissions are locked.");
      return;
    }
    if (submittedFiles.length === 0) {
      notify("Please upload at least one file or link before submitting.");
      return;
    }
    notify("Your work is saved and turned in!");
  };

  function formatPostedDate(iso: string) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return `${d.toLocaleDateString("en-US", { weekday: "long" })} ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  }

  const statusLabel =
    assignment.grade !== null && assignment.grade !== undefined
      ? `Graded: ${assignment.grade} / ${assignment.points}`
      : submittedFiles.length > 0
      ? "Submitted"
      : isClosed
      ? "Closed (Missing)"
      : "Assigned";

  return (
    <div className="flex-1 min-w-0 flex flex-col select-none gap-4 relative">
      {notification && (
        <div
          role="status"
          className="fixed top-16 right-6 z-50 px-4 py-2 rounded-xl bg-[#753B2A] text-white text-xs font-mono shadow-lg animate-in slide-in-from-top-3 duration-200"
        >
          {notification}
        </div>
      )}

      {/* Back Button */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="font-tagline font-bold text-xs text-[#753B2A] hover:underline bg-transparent border-0 cursor-pointer p-0"
        >
          ← Back
        </button>
      </div>

      {/* Assignment Card */}
      <div className="bg-[#FED7D5] rounded-[20px] p-5 shadow-xs border border-[#FCA7A3]/30">
        <div className="flex items-start gap-3 pb-4 border-b border-[#FCA7A3]/40 mb-3">
          <div
            className="w-9 h-9 rounded-full bg-[#943C47] shrink-0 flex items-center justify-center mt-0.5"
            aria-label="Assignment Icon"
          >
            <span className="text-white text-[9px] font-mono font-bold">A</span>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-tagline font-bold text-lg text-[#753B2A] leading-tight">{assignment.title}</h2>
            <p className="font-tagline text-xs text-[#8B5E52] mt-0.5">
              {formatPostedDate(assignment.postedDate)}
            </p>
          </div>
        </div>

        <p className="font-tagline text-xs text-[#8B5E52] mb-4">
          {assignment.points} points
          {assignment.dueDate && (
            <> | Due {assignment.dueDate} {assignment.dueTime || ""}</>
          )}
        </p>

        <div className="font-tagline text-sm text-[#753B2A] leading-relaxed whitespace-pre-wrap border-t border-[#FCA7A3]/40 pt-4">
          {assignment.description}
        </div>
      </div>

      {/* Your Work Card */}
      <div className="bg-[#FFF4F4] rounded-[20px] p-5 shadow-xs border border-[#FED7D5]">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <h3 className="font-tagline font-bold text-base text-[#753B2A]">Your Work</h3>
          <span
            className={`font-tagline text-xs font-bold px-3 py-1 rounded-full ${
              isClosed && submittedFiles.length === 0
                ? "bg-[#943C47] text-white"
                : "bg-[#FED7D5] text-[#753B2A]"
            }`}
          >
            {statusLabel}
          </span>
        </div>

        {/* Teacher Grade & Feedback Banner */}
        {assignment.grade !== null && assignment.grade !== undefined && (
          <div className="mb-4 bg-white rounded-2xl p-3.5 border border-[#FCA7A3]/50">
            <p className="font-tagline font-bold text-sm text-[#943C47]">
              Score: {assignment.grade} / {assignment.points}
            </p>
            {assignment.feedback && (
              <p className="font-tagline text-xs text-[#753B2A] mt-1">
                Feedback: {assignment.feedback}
              </p>
            )}
          </div>
        )}

        {/* Deadline Locked Notice */}
        {isClosed && (
          <div className="mb-4 bg-[#FFEAE8] rounded-xl px-4 py-2.5 border border-[#FCA7A3] font-tagline text-xs font-bold text-[#943C47]">
            This activity is closed because the deadline has passed. Submissions are no longer accepted.
          </div>
        )}

        {/* Submitted Files List */}
        {submittedFiles.length > 0 && (
          <div className="flex flex-col gap-2 mb-4">
            {submittedFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between bg-white rounded-xl px-3 py-2 border border-[#FED7D5] shadow-2xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#FED7D5] text-[#753B2A] shrink-0">
                    {file.type === "link" ? "URL" : "FILE"}
                  </span>
                  {file.url ? (
                    <a
                      href={file.type === "file" ? `${file.url}?download=1` : file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-tagline text-xs text-[#753B2A] hover:underline truncate"
                    >
                      {file.name}
                    </a>
                  ) : (
                    <span className="font-tagline text-xs text-[#753B2A] truncate">{file.name}</span>
                  )}
                </div>
                {!isClosed && (
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(file.id)}
                    className="text-[#8B5E52] hover:text-red-600 text-xs font-bold px-1.5 bg-transparent border-0 cursor-pointer shrink-0"
                    title="Remove"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Buttons Row */}
        {!isClosed && (
          <div className="flex items-center gap-3 relative" ref={dropdownRef}>
            <div className="relative flex-1">
              <button
                type="button"
                onClick={() => setUploadDropdownOpen((p) => !p)}
                disabled={isSubmitting}
                className="w-full py-2 px-4 rounded-full bg-white border border-[#8B5E52]/40 text-[#753B2A] font-tagline font-bold text-xs hover:bg-[#FFEAE8] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "Uploading..." : "+ Upload"}
              </button>

              {uploadDropdownOpen && (
                <div className="absolute bottom-11 left-0 z-40 w-44 bg-white rounded-2xl shadow-xl border border-[#FED7D5] p-1.5 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    type="button"
                    onClick={() => { setUploadDropdownOpen(false); setLinkModalOpen(true); }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FFF4F4] text-[#753B2A] font-tagline text-xs font-bold text-left cursor-pointer border-0 bg-transparent transition-colors"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[8px] font-mono flex items-center justify-center font-bold shrink-0">
                      Link
                    </span>
                    <span>Link</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FFF4F4] text-[#753B2A] font-tagline text-xs font-bold text-left cursor-pointer border-0 bg-transparent transition-colors"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[8px] font-mono flex items-center justify-center font-bold shrink-0">
                      File
                    </span>
                    <span>File</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 py-2 px-4 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-xs shadow-2xs transition-colors cursor-pointer border-0 disabled:opacity-60"
            >
              Submit
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Add Link Modal */}
      {linkModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-xs p-4"
          onClick={() => setLinkModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-[#FED7D5]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-tagline font-bold text-lg text-[#753B2A] mb-3">Add Link</h3>
            <form onSubmit={handleLinkSubmit} className="flex flex-col gap-3">
              <input
                type="url"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="https://..."
                required
                className="w-full px-4 py-2.5 rounded-xl bg-[#FFF4F4] border border-[#FED7D5] text-sm font-tagline text-[#753B2A] outline-none focus:ring-2 focus:ring-[#FCA7A3]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  className="px-4 py-1.5 rounded-full text-xs font-tagline font-bold text-[#8B5E52] bg-transparent border-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-xs font-tagline font-bold text-[#753B2A] border-0 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
