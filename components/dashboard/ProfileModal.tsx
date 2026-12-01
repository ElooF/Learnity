"use client";

import React, { useState, useEffect, useRef } from "react";
import { CloseIcon, UploadIcon } from "@/components/icons/LearnityIcons";

export interface ProfileUser {
  id: string;
  name: string;
  email: string;
  role: string;
  bio?: string;
  avatarUrl?: string;
}

interface ProfileModalProps {
  isOpen: boolean;
  user: ProfileUser | null;
  onClose: () => void;
  onUpdated: (updated: ProfileUser) => void;
}

export default function ProfileModal({
  isOpen,
  user,
  onClose,
  onUpdated,
}: ProfileModalProps) {
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setFullName(user?.name || "");
    setBio(user?.bio || "");
    setAvatarUrl(user?.avatarUrl || "");

    fetch("/api/users")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setFullName(data.user.name || "");
          setBio(data.user.bio || "");
          setAvatarUrl(data.user.avatarUrl || "");
        }
      })
      .catch(() => {});
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "avatar");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success && data.file?.url) {
        setAvatarUrl(data.file.url);
      } else {
        setErrorMsg(data.error || "Failed to upload avatar.");
      }
    } catch {
      setErrorMsg("Network error uploading avatar.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setErrorMsg("Display name must be at least 2 characters.");
      return;
    }
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          bio: bio.trim(),
          avatarUrl,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        onUpdated(data.user);
        onClose();
      } else {
        setErrorMsg(data.error || "Failed to save profile.");
      }
    } catch {
      setErrorMsg("Network error saving profile.");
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
        className="w-full max-w-[460px] bg-white rounded-[28px] p-7 shadow-2xl border border-[#FED7D5] relative animate-in zoom-in-95 duration-150 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-tagline font-bold text-xl text-[#753B2A]">Edit Profile</h2>
            <p className="font-tagline text-xs text-[#8B5E52]">{user.role} Account</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-[#FFEAE8] text-[#8B5E52] hover:text-[#753B2A] flex items-center justify-center bg-transparent border-0 cursor-pointer"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-col gap-4">
          {/* Avatar Upload Row */}
          <div className="flex items-center gap-4 bg-[#FFF4F4] rounded-[20px] p-4 border border-[#FED7D5]/60">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#FCA7A3] bg-[#FFEAE8] flex items-center justify-center shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt={fullName || "Avatar"} className="w-full h-full object-cover" />
              ) : (
                <span className="font-tagline font-bold text-lg text-[#753B2A]">
                  {(fullName || user.name || "U").charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-tagline font-bold text-sm text-[#753B2A]">Profile Picture</p>
              <p className="font-tagline text-[11px] text-[#8B5E52] mb-2">
                Shown in rosters, posts, and chats
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FED7D5] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-xs cursor-pointer border-0 transition-colors disabled:opacity-50"
              >
                <UploadIcon className="w-3.5 h-3.5" />
                <span>{isUploading ? "Uploading..." : "Upload Photo"}</span>
              </button>
            </div>
          </div>

          {/* Display Name */}
          <div className="flex flex-col gap-1.5">
            <label className="font-tagline font-bold text-xs text-[#753B2A] px-1">
              Display Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full bg-[#FFF4F4] border border-[#FED7D5] rounded-2xl px-4 py-2.5 font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52] outline-none focus:ring-2 focus:ring-[#FCA7A3]"
            />
          </div>

          {/* Bio */}
          <div className="flex flex-col gap-1.5">
            <label className="font-tagline font-bold text-xs text-[#753B2A] px-1">
              Bio / About
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell your class a little about yourself..."
              rows={3}
              className="w-full bg-[#FFF4F4] border border-[#FED7D5] rounded-2xl px-4 py-2.5 font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52] outline-none focus:ring-2 focus:ring-[#FCA7A3] resize-none"
            />
          </div>

          {errorMsg && (
            <p className="font-tagline text-xs font-bold text-[#943C47] px-1">{errorMsg}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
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
              {isSaving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
