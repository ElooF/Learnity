"use client";

import React, { useState, useEffect, useCallback } from "react";
import { MessageItem } from "../../app/api/messages/route";
import { Assignment } from "../../app/api/assignments/route";
import { MessagesIcon, FileIcon, LinkIcon, ActivityIcon } from "../icons/LearnityIcons";

interface ClassViewProps {
  classCode: string;
  classTitle?: string;
  classSection?: string;
  bannerUrl?: string;
  bannerColor?: string;
  onOpenMessages: () => void;
  onSelectAssignment?: (assignment: Assignment) => void;
}

export default function ClassView({
  classCode,
  classTitle,
  classSection = "BSIT",
  bannerUrl,
  bannerColor,
  onOpenMessages,
  onSelectAssignment,
}: ClassViewProps) {
  const [activeTab, setActiveTab] = useState<"stream" | "activities">("stream");
  const [announcements, setAnnouncements] = useState<MessageItem[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [newAnnouncement, setNewAnnouncement] = useState("");
  const [isPosting, setIsPosting] = useState(false);

  const fetchClassData = useCallback(async () => {
    try {
      const [annRes, assignRes] = await Promise.all([
        fetch(`/api/messages?classCode=${encodeURIComponent(classCode)}&type=announcement`),
        fetch(`/api/assignments?classCodes=${encodeURIComponent(classCode)}`),
      ]);
      const annData = await annRes.json();
      if (annData.success && Array.isArray(annData.messages)) {
        setAnnouncements(annData.messages);
      }
      const assignData = await assignRes.json();
      if (assignData.success && Array.isArray(assignData.assignments)) {
        setAssignments(assignData.assignments);
      }
    } catch {}
  }, [classCode]);

  useEffect(() => {
    fetchClassData();
  }, [fetchClassData]);

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncement.trim() || isPosting) return;

    setIsPosting(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classCode,
          content: newAnnouncement.trim(),
          type: "announcement",
        }),
      });
      const data = await res.json();
      if (data.success && data.message) {
        setAnnouncements((prev) => [data.message, ...prev]);
        setNewAnnouncement("");
      }
    } catch {
    } finally {
      setIsPosting(false);
    }
  };

  const hasBannerImage = Boolean(bannerUrl);
  const isDarkBanner = bannerColor === "#943C47" || bannerColor === "#753B2A";

  return (
    <div className="flex-1 min-w-0 flex flex-col select-none gap-4">
      {/* 1. Google Classroom-style Class Header Card */}
      <div
        className="rounded-[24px] p-6 shadow-xs border border-[#FCA7A3]/30 relative overflow-hidden min-h-[124px] flex items-end"
        style={{ backgroundColor: bannerColor || "#FED7D5" }}
      >
        {hasBannerImage && (
          <img
            src={bannerUrl}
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
            {classTitle || classCode}
          </h2>
          <p
            className={`font-tagline text-sm mt-0.5 ${
              hasBannerImage || isDarkBanner ? "text-white/90" : "text-[#8B5E52]"
            }`}
          >
            {classSection} · {classCode}
          </p>
        </div>
      </div>

      {/* 2. Messages Pill Button & Tabs */}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          onClick={onOpenMessages}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FED7D5] hover:bg-[#FCA7A3]/60 text-[#753B2A] font-tagline font-bold text-sm shadow-2xs transition-all cursor-pointer border-0"
          title="Open Class Messages"
          aria-label="Open Class Messages"
        >
          <div
            className="w-5 h-5 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] flex items-center justify-center text-[#753B2A] shrink-0"
            aria-hidden="true"
          >
            <MessagesIcon className="w-3 h-3" />
          </div>
          <span>Messages</span>
        </button>

        <div className="flex items-center gap-1 bg-[#FED7D5]/40 p-1 rounded-full border border-[#FED7D5]">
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
            Activities ({assignments.length})
          </button>
        </div>
      </div>

      {activeTab === "stream" ? (
        <>
          {/* Post Something in Class Input */}
          <form onSubmit={handlePostAnnouncement} className="flex gap-2">
            <input
              type="text"
              value={newAnnouncement}
              onChange={(e) => setNewAnnouncement(e.target.value)}
              placeholder="Share something in the class..."
              className="flex-1 bg-white border border-[#FED7D5] rounded-2xl px-4 py-2.5 font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52] outline-none focus:ring-2 focus:ring-[#FCA7A3] shadow-2xs"
            />
            <button
              type="submit"
              disabled={!newAnnouncement.trim() || isPosting}
              className="px-5 py-2.5 rounded-2xl bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-sm transition-colors cursor-pointer border-0 shadow-2xs disabled:opacity-50"
            >
              {isPosting ? "Posting..." : "Post"}
            </button>
          </form>

          {/* Class Announcements Feed */}
          <div className="flex flex-col gap-3.5 flex-1">
            {announcements.length === 0 ? (
              <div className="bg-[#FED7D5] rounded-[20px] p-8 text-center font-tagline text-sm text-[#8B5E52]">
                No announcements posted yet.
              </div>
            ) : (
              announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="bg-[#FED7D5] rounded-[22px] p-5 border border-[#FCA7A3]/30 shadow-xs flex flex-col gap-2"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] text-xs font-tagline font-bold flex items-center justify-center shrink-0">
                      {ann.authorAvatar ? (
                        <img src={ann.authorAvatar} alt={ann.sender} className="w-full h-full object-cover" />
                      ) : (
                        <span>{ann.avatarLabel || ann.sender.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-tagline font-bold text-sm text-[#753B2A] leading-tight">
                          {ann.sender}
                        </h4>
                        {ann.authorRole && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/70 text-[#8B5E52]">
                            {ann.authorRole}
                          </span>
                        )}
                      </div>
                      <span className="font-tagline text-[11px] text-[#8B5E52]">
                        {ann.postedDate}
                      </span>
                    </div>
                  </div>

                  {ann.content && (
                    <p className="font-tagline text-sm text-[#753B2A] leading-relaxed pt-1 whitespace-pre-wrap">
                      {ann.content}
                    </p>
                  )}

                  {((ann.files && ann.files.length > 0) || (ann.links && ann.links.length > 0)) && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[#FCA7A3]/30">
                      {ann.files?.map((f) => (
                        <a
                          key={f.id}
                          href={`${f.url}${f.url.includes("?") ? "&" : "?"}download=1`}
                          download={f.name}
                          className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-full border border-[#FED7D5] text-xs font-tagline font-bold text-[#753B2A] hover:bg-[#FFF4F4] transition-colors shadow-2xs no-underline"
                        >
                          <FileIcon className="w-3.5 h-3.5 text-[#8B5E52] shrink-0" />
                          <span className="truncate max-w-[200px]">{f.name}</span>
                          {typeof f.size === "number" && (
                            <span className="text-[10px] text-[#8B5E52]">
                              ({Math.max(1, Math.round(f.size / 1024))} KB)
                            </span>
                          )}
                          <span className="text-[10px] text-[#B86862]">↓</span>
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
        </>
      ) : (
        /* Class Activities List for Students */
        <div className="flex flex-col gap-3">
          {assignments.length === 0 ? (
            <div className="bg-[#FED7D5] rounded-[20px] p-8 text-center font-tagline text-sm text-[#8B5E52]">
              No activities posted in {classCode} yet.
            </div>
          ) : (
            assignments.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onSelectAssignment?.(a)}
                className="w-full bg-[#FED7D5] hover:bg-[#FCA7A3]/50 rounded-[22px] p-5 border border-[#FCA7A3]/30 shadow-xs flex items-center justify-between gap-4 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#943C47] text-white flex items-center justify-center shrink-0">
                    <ActivityIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-tagline font-bold text-base text-[#753B2A] truncate">{a.title}</h4>
                    <p className="font-tagline text-xs text-[#8B5E52]">
                      {a.points} points
                      {a.dueDate ? ` · Due ${a.dueDate}${a.dueTime ? `, ${a.dueTime}` : ""}` : ""}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-white text-[#753B2A] font-tagline font-bold text-xs shrink-0">
                  {a.grade !== null && a.grade !== undefined ? `${a.grade}/${a.points}` : a.status}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
