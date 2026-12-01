"use client";

import React, { useState } from "react";

interface CreateClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateSuccess: (newClass: { code: string; name: string }) => void;
}

export default function CreateClassModal({
  isOpen,
  onClose,
  onCreateSuccess,
}: CreateClassModalProps) {
  const [className, setClassName] = useState("");
  const [section, setSection] = useState("");
  const [level, setLevel] = useState("");
  const [subject, setSubject] = useState("");
  const [classCode, setClassCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // Auto-generate a clean class code from class name if empty
  const handleNameChange = (nameVal: string) => {
    setClassName(nameVal);
    if (!classCode) {
      const generated = nameVal.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
      if (generated) setClassCode(generated);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!className.trim()) {
      setErrorMessage("Please enter a class name.");
      return;
    }

    const codeToUse = (classCode || className).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (codeToUse.length < 3 || codeToUse.length > 8) {
      setErrorMessage("Class Code must be 3-8 letters or numbers (no spaces).");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: className.trim(),
          section: section.trim() || "BSIT",
          level: level.trim() || "College",
          subject: subject.trim() || className.trim(),
          code: codeToUse,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Failed to create class.");
        return;
      }

      onCreateSuccess({ code: codeToUse, name: className.trim() });
      onClose();
    } catch {
      setErrorMessage("Network error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] bg-white rounded-[28px] p-7 sm:p-8 shadow-2xl border border-[#FED7D5] relative animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header (1:1 with Reference Image 2) */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-tagline font-bold text-2xl text-[#753B2A] tracking-tight">
            Create Class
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

        {errorMessage && (
          <div className="mb-4 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-mono">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {/* 1. Class Name Input */}
          <div className="rounded-[14px] border border-[#753B2A]/50 bg-white px-4 py-2.5 focus-within:ring-2 focus-within:ring-[#FCA7A3] transition-all">
            <input
              type="text"
              value={className}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Class Name"
              required
              className="w-full bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52]"
            />
          </div>

          {/* 2. Section Input */}
          <div className="rounded-[14px] border border-[#753B2A]/50 bg-white px-4 py-2.5 focus-within:ring-2 focus-within:ring-[#FCA7A3] transition-all">
            <input
              type="text"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="Section"
              className="w-full bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52]"
            />
          </div>

          {/* 3. Level Input */}
          <div className="rounded-[14px] border border-[#753B2A]/50 bg-white px-4 py-2.5 focus-within:ring-2 focus-within:ring-[#FCA7A3] transition-all">
            <input
              type="text"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              placeholder="Level"
              className="w-full bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52]"
            />
          </div>

          {/* 4. Subject Input */}
          <div className="rounded-[14px] border border-[#753B2A]/50 bg-white px-4 py-2.5 focus-within:ring-2 focus-within:ring-[#FCA7A3] transition-all">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="w-full bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52]"
            />
          </div>

          {/* 5. Mandatory Unique Class Code */}
          <div className="rounded-[14px] border border-[#753B2A]/50 bg-[#FFF7F7] px-4 py-2.5 focus-within:ring-2 focus-within:ring-[#FCA7A3] transition-all flex items-center justify-between">
            <input
              type="text"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8))}
              placeholder="Class Code (e.g. ADV101)"
              required
              className="w-full bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52] uppercase font-bold tracking-wider"
            />
            <span className="text-[10px] font-mono text-[#8B5E52] shrink-0 font-bold ml-2">REQUIRED</span>
          </div>

          {/* Bottom Action: Create Button */}
          <div className="flex justify-end pt-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-7 py-2.5 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-sm shadow-xs transition-all cursor-pointer border-0 disabled:opacity-50"
            >
              {isSubmitting ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
