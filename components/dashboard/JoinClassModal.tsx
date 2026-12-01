"use client";

import React, { useState } from "react";

interface JoinClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEnrollSuccess: (className: string) => void;
}

export default function JoinClassModal({
  isOpen,
  onClose,
  onEnrollSuccess,
}: JoinClassModalProps) {
  const [classCode, setClassCode] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = classCode.trim().toUpperCase();
    if (!trimmed) {
      setErrorMessage("Please enter a class code.");
      return;
    }

    const codeRegex = /^[A-Z0-9]{3,8}$/;
    if (!codeRegex.test(trimmed)) {
      setErrorMessage(
        "Use a class code with 3-8 letters or numbers, and no spaces or symbols."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classCode: trimmed }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Enrollment failed. Please check the code.");
        return;
      }

      onEnrollSuccess(data.enrolledClass?.title || trimmed);
      setClassCode("");
      onClose();
    } catch {
      setErrorMessage("Network error occurred during enrollment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-2xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[32px] p-7 sm:p-9 max-w-[430px] w-full shadow-2xl border border-[#FFE8E6] relative animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Verbatim Modal Heading */}
        <h3 className="font-display text-[#753B2A] text-2xl sm:text-[28px] font-bold leading-none mb-4 select-none">
          Join Class
        </h3>

        <form onSubmit={handleSubmit} className="flex flex-col">
          {/* Class Code Input Section */}
          <div className="bg-[#FFF4F4] rounded-[20px] p-3.5 mb-4 border border-[#FED7D5]">
            <label
              htmlFor="classCodeInput"
              className="block font-tagline text-xs text-[#753B2A] font-bold mb-1.5"
            >
              Class Code
            </label>

            <div className="border-[1.5px] border-[#3D2722] rounded-[16px] bg-white px-3.5 py-2.5 transition-all focus-within:ring-2 focus-within:ring-[#FFB8B4]">
              <input
                id="classCodeInput"
                type="text"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                placeholder="Enter Class Code"
                maxLength={8}
                autoFocus
                className="w-full bg-transparent border-0 outline-none text-[#753B2A] placeholder-[#8B5E52] text-sm font-tagline"
              />
            </div>
          </div>

          {/* Validation Feedback */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-mono"
            >
              {errorMessage}
            </div>
          )}

          {/* Verbatim Informational Section from Reference */}
          <div className="mb-6 select-none">
            <h4 className="font-tagline text-xs font-bold text-[#753B2A] mb-2">
              To sign in with a class code
            </h4>
            <ul className="font-tagline text-[11px] text-[#753B2A] space-y-1 pl-1 leading-relaxed">
              <li>• Ask your teacher for the class code.</li>
              <li>• Use an authorized account.</li>
              <li>
                • Use a class code with 5-8 letters or numbers, and no spaces or symbols.
              </li>
            </ul>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-tagline font-bold text-[#753B2A] hover:underline cursor-pointer bg-transparent border-0"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !classCode.trim()}
              className="px-6 py-2.5 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-display font-bold text-base transition-all disabled:opacity-50 cursor-pointer border-0 shadow-2xs"
            >
              {isSubmitting ? "Joining..." : "Join"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
