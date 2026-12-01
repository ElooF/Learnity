"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { StudentMember } from "@/lib/db";
import { MessageItem } from "@/app/api/messages/route";
import { ThreadSummary } from "@/app/api/threads/route";
import {
  MessagesIcon,
  BackArrowIcon,
  ImageIcon,
  SendIcon,
  ThumbsUpIcon,
} from "@/components/icons/LearnityIcons";

interface TeacherMessengerProps {
  classCode: string;
  classTitle?: string;
  letterBadge: string;
  teacherName: string;
  teacherAvatar?: string;
  students: StudentMember[];
  onBackToClass: () => void;
}

type MessengerSubView = "directory" | "chat";

export default function TeacherMessenger({
  classCode,
  classTitle,
  letterBadge,
  teacherName,
  teacherAvatar,
  onBackToClass,
}: TeacherMessengerProps) {
  const [subView, setSubView] = useState<MessengerSubView>("directory");
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [isLoadingThreads, setIsLoadingThreads] = useState(true);
  const [activeThread, setActiveThread] = useState<ThreadSummary | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeThreadId = activeThread?.id || `${classCode}-gc`;
  const activeRecipientName = activeThread?.title || classTitle || classCode;
  const isGroupChat = activeThread ? activeThread.type === "gc" : true;

  // Load only database-backed threads for this teacher's class (GC + actually enrolled students)
  const fetchThreads = useCallback(async () => {
    setIsLoadingThreads(true);
    try {
      const res = await fetch(`/api/threads?classCode=${encodeURIComponent(classCode)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.threads)) {
        setThreads(data.threads);
      } else {
        setThreads([]);
      }
    } catch {
      setThreads([]);
    } finally {
      setIsLoadingThreads(false);
    }
  }, [classCode]);

  useEffect(() => {
    setSubView("directory");
    setActiveThread(null);
    fetchThreads();
  }, [fetchThreads]);

  const fetchThreadMessages = useCallback(async (showSpinner = true) => {
    if (!activeThread) return;
    if (showSpinner) setIsLoading(true);
    try {
      const res = await fetch(`/api/messages?threadId=${encodeURIComponent(activeThread.id)}&type=chat`);
      const data = await res.json();
      if (data.success && Array.isArray(data.messages)) {
        setMessages(data.messages);
      } else {
        setMessages([]);
      }
    } catch {
      setMessages([]);
    } finally {
      if (showSpinner) setIsLoading(false);
    }
  }, [activeThread]);

  useEffect(() => {
    if (subView === "chat" && activeThread) {
      fetchThreadMessages(true);
    }
  }, [subView, activeThread, fetchThreadMessages]);

  // Real-time polling every 3 seconds to sync two-way messages live
  useEffect(() => {
    if (subView !== "chat" || !activeThread) return;
    const interval = setInterval(() => {
      fetchThreadMessages(false);
    }, 3000);
    return () => clearInterval(interval);
  }, [subView, activeThread, fetchThreadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || !activeThread) return;

    setInputText("");

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: activeThreadId,
          classCode,
          sender: teacherName || "Professor",
          senderRole: "Teacher",
          avatarLabel: teacherName ? teacherName.charAt(0).toUpperCase() : "T",
          content: trimmed,
          type: "chat",
        }),
      });

      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
    } catch {}
  };

  const handleSendLike = async () => {
    if (!activeThread) return;
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: activeThreadId,
          classCode,
          sender: teacherName || "Professor",
          senderRole: "Teacher",
          avatarLabel: teacherName ? teacherName.charAt(0).toUpperCase() : "T",
          content: "👍",
          type: "chat",
        }),
      });

      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
    } catch {}
  };

  // ─────────────────────────────────────────────────────────────
  // 1. DIRECTORY VIEW
  // ─────────────────────────────────────────────────────────────
  if (subView === "directory") {
    return (
      <div className="flex-1 min-w-0 flex flex-col select-none gap-4 animate-in fade-in duration-150">
        {/* Top Header Bar */}
        <div className="bg-white rounded-full px-5 py-3 shadow-2xs border border-[#FED7D5] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] flex items-center justify-center text-[#753B2A] shrink-0"
              aria-hidden="true"
            >
              <MessagesIcon className="w-4 h-4" />
            </div>
            <span className="font-tagline font-bold text-lg text-[#753B2A]">
              {classTitle || classCode}
            </span>
          </div>

          <button
            type="button"
            onClick={onBackToClass}
            className="w-8 h-8 rounded-full hover:bg-[#FFEAE8] flex items-center justify-center text-[#753B2A] cursor-pointer transition-colors border-0 bg-transparent shrink-0"
            title="Back to Class"
            aria-label="Back to Class"
          >
            <BackArrowIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Chats Directory List */}
        <div className="flex flex-col gap-3.5">
          {isLoadingThreads ? (
            <div className="text-center py-8 text-[#8B5E52] font-tagline text-xs">
              Loading conversations...
            </div>
          ) : threads.length === 0 ? (
            <div className="text-center py-8 text-[#8B5E52] font-tagline text-xs italic">
              No conversations available for this class.
            </div>
          ) : (
            threads.map((thread) => (
              <button
                key={thread.id}
                type="button"
                onClick={() => {
                  setActiveThread(thread);
                  setSubView("chat");
                }}
                className="w-full bg-white rounded-full px-5 py-3.5 shadow-xs border border-[#FED7D5] hover:border-[#FCA7A3] hover:shadow-sm flex items-center gap-4 transition-all cursor-pointer text-left group"
              >
                {thread.type === "gc" ? (
                  <div
                    className="w-10 h-10 rounded-full bg-[#FFAFA8] text-[#753B2A] flex items-center justify-center font-tagline font-bold text-base shadow-2xs shrink-0 select-none group-hover:scale-105 transition-transform overflow-hidden"
                    style={thread.bannerColor ? { backgroundColor: thread.bannerColor } : undefined}
                    aria-label={`Group Chat Badge for ${thread.classCode}`}
                  >
                    {thread.bannerUrl ? (
                      <img src={thread.bannerUrl} alt={thread.classCode} className="w-full h-full object-cover" />
                    ) : (
                      thread.letterBadge || letterBadge
                    )}
                  </div>
                ) : (
                  <div
                    className="w-10 h-10 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] text-[7px] font-mono font-bold flex items-center justify-center shrink-0 text-center p-0.5 leading-tight group-hover:scale-105 transition-transform overflow-hidden"
                    aria-label={`Avatar for ${thread.title}`}
                  >
                    <img src={thread.avatar || "/User.png"} alt={thread.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <span className="font-tagline font-bold text-base text-[#753B2A] tracking-tight">
                  {thread.title}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // 2. CONVERSATION VIEW
  // ─────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 min-w-0 flex flex-col select-none gap-3 animate-in fade-in duration-150 h-[calc(100vh-140px)] min-h-[500px]">
      {/* Top Header Bar */}
      <div className="bg-white rounded-full px-5 py-2.5 shadow-2xs border border-[#FED7D5] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          {isGroupChat ? (
            <div
              className="w-9 h-9 rounded-full bg-[#FFAFA8] text-[#753B2A] flex items-center justify-center font-tagline font-bold text-sm shadow-2xs shrink-0 select-none overflow-hidden"
              style={activeThread?.bannerColor ? { backgroundColor: activeThread.bannerColor } : undefined}
              aria-label={`Class badge for ${activeRecipientName}`}
            >
              {activeThread?.bannerUrl ? (
                <img src={activeThread.bannerUrl} alt={activeRecipientName} className="w-full h-full object-cover" />
              ) : (
                activeThread?.letterBadge || letterBadge
              )}
            </div>
          ) : (
            <div
              className="w-9 h-9 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] text-[7px] font-mono font-bold flex items-center justify-center shrink-0 overflow-hidden"
              aria-label={`Avatar for ${activeRecipientName}`}
            >
              <img src={activeThread?.avatar || "/User.png"} alt={activeRecipientName} className="w-full h-full object-cover" />
            </div>
          )}

          <span className="font-tagline font-bold text-base text-[#753B2A] tracking-tight">
            {activeRecipientName}
          </span>
        </div>

        {/* Back Arrow: Returns to Directory View */}
        <button
          type="button"
          onClick={() => setSubView("directory")}
          className="w-8 h-8 rounded-full hover:bg-[#FFEAE8] flex items-center justify-center text-[#753B2A] cursor-pointer transition-colors border-0 bg-transparent shrink-0"
          title="Back to Chats"
          aria-label="Back to Chats"
        >
          <BackArrowIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Message Feed Canvas */}
      <div className="flex-1 overflow-y-auto px-2 py-3 flex flex-col gap-3.5 min-h-0">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center py-20 text-[#8B5E52] font-tagline text-xs">
            Loading conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center py-24 select-none">
            <p className="font-tagline text-sm sm:text-base text-[#8B5E52] italic tracking-tight">
              Message to send your first message
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.isUser ?? msg.senderRole === "Teacher";

            if (isSelf) {
              return (
                <div key={msg.id} className="flex justify-end items-end gap-2.5 max-w-full">
                  <div className="bg-white text-[#753B2A] rounded-[22px] rounded-tr-xs px-5 py-3 shadow-xs font-tagline text-sm max-w-[75%] border border-[#FED7D5]/40 leading-relaxed break-words">
                    {msg.content}
                  </div>
                  {msg.senderAvatar || teacherAvatar ? (
                    <div className="w-8 h-8 rounded-full overflow-hidden border border-[#FCA7A3] shrink-0 shadow-2xs">
                      <img
                        src={msg.senderAvatar || teacherAvatar}
                        alt={teacherName || "Teacher"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div
                      className="w-8 h-8 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] text-[6.5px] font-mono font-bold flex items-center justify-center shrink-0 shadow-2xs select-none text-center p-0.5 leading-tight"
                      aria-label="Teacher Avatar Placeholder"
                    >
                      [Avatar: Teacher]
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex justify-start items-start gap-2.5 max-w-full">
                <div
                  className="w-8 h-8 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] text-[7px] font-mono font-bold flex items-center justify-center shrink-0 shadow-2xs mt-1 overflow-hidden"
                  aria-label={`Avatar for ${msg.sender}`}
                >
                  <img src={msg.senderAvatar || "/User.png"} alt={msg.sender} className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col items-start max-w-[75%]">
                  <span className="font-tagline font-bold text-xs text-[#753B2A] mb-1 pl-1">
                    {msg.sender}
                  </span>
                  <div className="bg-white text-[#753B2A] rounded-[22px] rounded-tl-xs px-5 py-3 shadow-xs font-tagline text-sm border border-[#FED7D5]/40 leading-relaxed break-words">
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Message Input Bar */}
      <div className="flex items-center gap-2 pt-1 pb-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            const sampleDoc = "Assignment_Rubric.pdf";
            setInputText((prev) => (prev ? `${prev} [Attachment: ${sampleDoc}]` : `[Attachment: ${sampleDoc}]`));
          }}
          className="w-9 h-9 rounded-full bg-transparent hover:bg-[#FFEAE8] flex items-center justify-center border-0 cursor-pointer transition-colors shrink-0"
          title="Add Attachment"
          aria-label="Add Attachment"
        >
          <div
            className="w-7 h-7 rounded-lg bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <ImageIcon className="w-4 h-4" />
          </div>
        </button>

        <form
          onSubmit={handleSendMessage}
          className="flex-1 flex items-center bg-white rounded-full px-4 py-2 border border-[#FED7D5] shadow-xs"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Send Message"
            className="flex-1 bg-transparent border-0 outline-none font-tagline text-sm text-[#753B2A] placeholder-[#8B5E52] pr-2"
          />

          <button
            type="submit"
            disabled={!inputText.trim()}
            className="w-7 h-7 rounded-full bg-[#FED7D5] hover:bg-[#FCA7A3] text-[#753B2A] flex items-center justify-center shrink-0 transition-colors cursor-pointer border-0 disabled:opacity-40"
            title="Send Message"
            aria-label="Send Message"
          >
            <SendIcon className="w-3.5 h-3.5" />
          </button>
        </form>

        <button
          type="button"
          onClick={handleSendLike}
          className="w-9 h-9 rounded-full bg-[#FFEAE8] hover:bg-[#FCA7A3] text-[#753B2A] flex items-center justify-center shrink-0 transition-colors cursor-pointer border-0"
          title="Send Thumbs-Up"
          aria-label="Send Thumbs-Up"
        >
          <ThumbsUpIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
