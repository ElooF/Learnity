"use client";

import React, { useState, useEffect, useRef } from "react";
import { CloseIcon, UploadIcon } from "@/components/icons/LearnityIcons";
import { ClassRoom } from "@/lib/db";

interface CustomizeClassModalProps {
  isOpen: boolean;
  classItem: ClassRoom | null;
  onClose: () => void;
  onUpdated: (updated: ClassRoom) => void;
}

const BANNER_THEMES = [
  { label: "Blush Pink", value: "#FED7D5" },
  { label: "Rose Coral", value: "#FCA7A3" },
  { label: "Berry Plum", value: "#943C47" },
  { label: "Warm Cocoa", value: "#753B2A" },
  { label: "Peach Cream", value: "#FFD9C8" },
];

export default function CustomizeClassModal({
  isOpen,
  classItem,
  onClose,
  onUpdated,
}: CustomizeClassModalProps) {
  const [name, setName] = useState("");
  const [section, setSection] = useState("");
  const [subject, setSubject] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerColor, setBannerColor] = useState("#FED7D5");
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || !classItem) return;
    setErrorMsg(null);
    setName(classItem.name || "");
    setSection(classItem.section || "");
    setSubject(classItem.subject || "");
    setBannerUrl(classItem.bannerUrl || "");
    setBannerColor(classItem.bannerColor || "#FED7D5");
  }, [isOpen, classItem]);

  if (!isOpen || !classItem) return null;

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("classCode", classItem.code);
      formData.append("purpose", "banner");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success && data.file?.url) {
        setBannerUrl(data.file.url);
      } else {
        setErrorMsg(data.error || "Failed to upload banner.");
      }
    } catch {
      setErrorMsg("Network error uploading banner.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Class title is required.");
      return;
    }
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/classes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: classItem.id,
          name: name.trim(),
          section: section.trim() || "BSIT",
          subject: subject.trim() || name.trim(),
          bannerUrl,
          bannerColor,
        }),
      });
      const data = await res.json();
      if (data.success && data.classItem) {
        onUpdated(data.classItem);
        onClose();
      } else {
        setErrorMsg(data.error || "Failed to update class.");
      }
    } catch {
      setErrorMsg("Network error updating class.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] bg-white rounded-[28px] p-7 shadow-2xl border border-[#FED7D5] relative animate-in zoom-in-95 duration-150 flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-tagline font-bold text-xl text-[#753B2A]">Customize Class</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-[#FFEAE8] text-[#8B5E52] hover:text-[#753B2A] flex items-center justify-center bg-transparent border-0 cursor-pointer"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Live Google Classroom-style Banner Preview */}
        <div
          className="w-full h-28 rounded-[20px] overflow-hidden relative flex flex-col justify-end p-4 border border-[#FCA7A3]/40"
          style={{ backgroundColor: bannerColor || "#FED7D5" }}
        >
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt="Class Banner Preview"
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div
            className={`relative z-10 ${
              bannerUrl ? "bg-black/35 backdrop-blur-[2px] rounded-xl px-3 py-1.5 inline-block w-fit text-white" : ""
            }`}
          >
            <p className={`font-tagline font-bold text-base leading-tight ${bannerUrl ? "text-white" : bannerColor === "#943C47" || bannerColor === "#753B2A" ? "text-white" : "text-[#753B2A]"}`}>
              {name || classItem.code}
            </p>
            <p className={`font-tagline text-xs ${bannerUrl ? "text-white/90" : bannerColor === "#943C47" || bannerColor === "#753B2A" ? "text-white/85" : "text-[#8B5E52]"}`}>
              {section || "BSIT"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex flex-col gap-3.5">
          {/* Banner Upload & Theme Color */}
          <div className="flex flex-col gap-2 bg-[#FFF4F4] rounded-[18px] p-3.5 border border-[#FED7D5]/60">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-tagline font-bold text-xs text-[#753B2A]">Class Banner</span>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FED7D5] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-[11px] cursor-pointer border-0"
                >
                  <UploadIcon className="w-3.5 h-3.5" />
                  <span>{isUploading ? "Uploading..." : "Upload Banner Image"}</span>
                </button>
                {bannerUrl && (
                  <button
                    type="button"
                    onClick={() => setBannerUrl("")}
                    className="px-2.5 py-1.5 rounded-full bg-white text-[#943C47] font-tagline font-bold text-[11px] border border-[#FED7D5] cursor-pointer"
                  >
                    Remove Image
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="font-tagline text-[11px] text-[#8B5E52]">Theme:</span>
              {BANNER_THEMES.map((theme) => (
                <button
                  key={theme.value}
                  type="button"
                  onClick={() => setBannerColor(theme.value)}
                  title={theme.label}
                  className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                    bannerColor === theme.value ? "border-[#753B2A] scale-110" : "border-white"
                  }`}
                  style={{ backgroundColor: theme.value }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-tagline font-bold text-xs text-[#753B2A] px-1">Class Title</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#FFF4F4] border border-[#FED7D5] rounded-2xl px-4 py-2.5 font-tagline text-sm text-[#753B2A] outline-none focus:ring-2 focus:ring-[#FCA7A3]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="font-tagline font-bold text-xs text-[#753B2A] px-1">Section</label>
              <input
                type="text"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="w-full bg-[#FFF4F4] border border-[#FED7D5] rounded-2xl px-4 py-2.5 font-tagline text-sm text-[#753B2A] outline-none focus:ring-2 focus:ring-[#FCA7A3]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-tagline font-bold text-xs text-[#753B2A] px-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full bg-[#FFF4F4] border border-[#FED7D5] rounded-2xl px-4 py-2.5 font-tagline text-sm text-[#753B2A] outline-none focus:ring-2 focus:ring-[#FCA7A3]"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="font-tagline text-xs font-bold text-[#943C47] px-1">{errorMsg}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-tagline font-bold text-sm text-[#8B5E52] hover:text-[#753B2A] bg-transparent border-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="px-6 py-2 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-sm shadow-xs border-0 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
