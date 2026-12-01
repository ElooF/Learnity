"use client";

import React, { useState, useRef } from "react";
import { UploadedFileItem } from "@/lib/db";

interface TeacherUploadModalProps {
  isOpen: boolean;
  classCode: string;
  onClose: () => void;
  onUploadSuccess: () => void;
}

export default function TeacherUploadModal({
  isOpen,
  classCode,
  onClose,
  onUploadSuccess,
}: TeacherUploadModalProps) {
  const [content, setContent] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<UploadedFileItem[]>([]);
  const [attachedLinks, setAttachedLinks] = useState<string[]>([]);
  const [isInsertFileOpen, setIsInsertFileOpen] = useState(false);
  const [isAddLinkOpen, setIsAddLinkOpen] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Real file upload to backend /api/upload
  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("classCode", classCode);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.success && data.file) {
        setAttachedFiles((prev) => [...prev, data.file]);
        setIsInsertFileOpen(false);
      }
    } catch {
      // Error handling
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFileUpload(droppedFile);
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkInput.trim();
    if (!trimmed) return;
    setAttachedLinks((prev) => [...prev, trimmed]);
    setLinkInput("");
    setIsAddLinkOpen(false);
  };

  const handlePublishAnnouncement = async () => {
    if (!content.trim() && attachedFiles.length === 0 && attachedLinks.length === 0) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classCode,
          sender: "Ben & Ben",
          senderRole: "Teacher",
          avatarLabel: "BB",
          content: content.trim() || "Uploaded class materials.",
          type: "announcement",
          files: attachedFiles,
          links: attachedLinks,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setContent("");
        setAttachedFiles([]);
        setAttachedLinks([]);
        onUploadSuccess();
        onClose();
      }
    } catch {
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* ─────────────────────────────────────────────────────────────
          1. MAIN UPLOAD / ANNOUNCEMENT MODAL (Image 6)
          ───────────────────────────────────────────────────────────── */}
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
              Upload
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="text-[#8B5E52] hover:text-[#753B2A] font-bold text-base bg-transparent border-0 cursor-pointer p-1 leading-none"
              title="Close"
            >
              ✕
            </button>
          </div>

          {/* Textarea: Announce something to your class */}
          <div className="bg-[#FFF4F4] rounded-[20px] p-4 border border-[#FED7D5]/60 min-h-[160px] flex flex-col">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Announce something to your class."
              rows={5}
              className="w-full bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52] resize-none leading-relaxed flex-1"
            />

            {/* Attached Items Previews */}
            {(attachedFiles.length > 0 || attachedLinks.length > 0) && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#FED7D5]/60 mt-2">
                {attachedFiles.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center gap-1.5 bg-white px-3 py-1 rounded-full border border-[#FED7D5] text-xs font-tagline text-[#753B2A] shadow-2xs"
                  >
                    <span>📄 {f.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedFiles((prev) => prev.filter((item) => item.id !== f.id))}
                      className="text-red-500 font-bold ml-1 hover:text-red-700 bg-transparent border-0 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {attachedLinks.map((l, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-1.5 bg-white px-3 py-1 rounded-full border border-[#FED7D5] text-xs font-tagline text-[#753B2A] shadow-2xs"
                  >
                    <span>🔗 {l}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedLinks((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-500 font-bold ml-1 hover:text-red-700 bg-transparent border-0 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Bar: Action Icons on Left, Buttons on Right */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-3">
              {/* Insert File Icon Button (Image 6 & 8) */}
              <button
                type="button"
                onClick={() => setIsInsertFileOpen(true)}
                className="w-10 h-10 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] flex items-center justify-center font-bold hover:bg-[#FCA7A3]/30 transition-colors cursor-pointer text-base shadow-2xs"
                title="Insert File"
                aria-label="Insert File"
              >
                ⇪
              </button>

              {/* Add Link Icon Button (Image 6 & 7) */}
              <button
                type="button"
                onClick={() => setIsAddLinkOpen(true)}
                className="w-10 h-10 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] flex items-center justify-center font-bold hover:bg-[#FCA7A3]/30 transition-colors cursor-pointer text-base shadow-2xs"
                title="Add Link"
                aria-label="Add Link"
              >
                🔗
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 text-sm font-tagline font-bold text-[#8B5E52] hover:text-[#753B2A] bg-transparent border-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePublishAnnouncement}
                disabled={isSubmitting}
                className="px-7 py-2 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-sm shadow-xs transition-all cursor-pointer border-0 disabled:opacity-50"
              >
                {isSubmitting ? "Uploading..." : "Upload"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. INSERT FILE MODAL (Image 8)
          ───────────────────────────────────────────────────────────── */}
      {isInsertFileOpen && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-in fade-in duration-150"
          onClick={() => setIsInsertFileOpen(false)}
        >
          <div
            className="w-full max-w-[660px] bg-white rounded-[28px] p-7 sm:p-8 shadow-2xl border border-[#FED7D5] relative animate-in zoom-in-95 duration-150 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <h3 className="font-tagline font-bold text-2xl text-[#753B2A] tracking-tight">
                Insert File
              </h3>
              <button
                type="button"
                onClick={() => setIsInsertFileOpen(false)}
                className="text-[#8B5E52] hover:text-[#753B2A] font-bold text-base bg-transparent border-0 cursor-pointer p-1 leading-none"
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* Tab: Upload */}
            <div>
              <span className="inline-block px-5 py-1.5 rounded-full bg-[#FFAFA8] text-[#753B2A] font-tagline font-bold text-xs shadow-2xs">
                Upload
              </span>
            </div>

            {/* Dashed Dropzone */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className="border-2 border-dashed border-[#753B2A]/40 rounded-[22px] py-14 px-6 flex flex-col items-center justify-center text-center gap-3 bg-[#FFFDFD] hover:bg-[#FFF7F7] transition-colors"
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="px-7 py-2.5 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-sm shadow-xs transition-all cursor-pointer border-0"
              >
                {isUploading ? "Uploading..." : "Browse"}
              </button>
              <p className="font-tagline text-xs text-[#8B5E52]">
                or drag file to upload and select.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileUpload(f);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          3. ADD LINK MODAL (Image 7)
          ───────────────────────────────────────────────────────────── */}
      {isAddLinkOpen && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-in fade-in duration-150"
          onClick={() => setIsAddLinkOpen(false)}
        >
          <div
            className="w-full max-w-[460px] bg-white rounded-[28px] p-7 sm:p-8 shadow-2xl border border-[#FED7D5] relative animate-in zoom-in-95 duration-150 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <h3 className="font-tagline font-bold text-2xl text-[#753B2A] tracking-tight">
                Add Link
              </h3>
              <button
                type="button"
                onClick={() => setIsAddLinkOpen(false)}
                className="text-[#8B5E52] hover:text-[#753B2A] font-bold text-base bg-transparent border-0 cursor-pointer p-1 leading-none"
                title="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddLink} className="flex flex-col gap-4">
              <div className="bg-[#FFF4F4] rounded-[18px] p-4 border border-[#FED7D5]">
                <input
                  type="url"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="Link (https://...)"
                  required
                  autoFocus
                  className="w-full bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddLinkOpen(false)}
                  className="px-4 py-2 text-sm font-tagline font-bold text-[#8B5E52] hover:text-[#753B2A] bg-transparent border-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-sm shadow-xs transition-all cursor-pointer border-0"
                >
                  Add Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
