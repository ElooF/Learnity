"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { MessageItem } from "../../app/api/messages/route";
import { ThreadSummary } from "../../app/api/threads/route";
import {
  MessagesIcon,
  BackArrowIcon,
  ImageIcon,
  SendIcon,
  ThumbsUpIcon,
} from "../icons/LearnityIcons";

interface ClassMessengerProps {
  classCode: string;
  classTitle?: string;
  classSection?: string;
  letterBadge: string;
  currentUser: { name: string; email: string; role: string; avatarUrl?: string };
  onBackToClass: () => void;
}

type MessengerSubView = "chat" | "directory";

export default function ClassMessenger({
  classCode,
  classTitle,
  letterBadge,
  currentUser,
  onBackToClass,
}: ClassMessengerProps) {
  const [subView, setSubView] = useState<MessengerSubView>("directory");
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [isLoadingThreads, setIsLoadingThreads] = useState(true);
  const [activeThread, setActiveThread] = useState<ThreadSummary | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeThreadId = activeThread?.id || `${classCode}-gc`;
  const isGroupChat = activeThread ? activeThread.type === "gc" : true;
  const threadTitle = activeThread?.title || classTitle || classCode;

  // Load only database-backed threads for this enrolled class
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

  // Live two-way sync every 3 seconds while viewing a conversation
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
          sender: currentUser?.name || "You",
          senderRole: currentUser?.role || "Student",
          avatarLabel: currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : "U",
          content: trimmed,
          isUser: true,
          type: "chat",
        }),
      });
      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
    } catch {
      // Revert if network error
    }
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
          sender: currentUser?.name || "You",
          senderRole: currentUser?.role || "Student",
          avatarLabel: currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : "U",
          content: "👍",
          isUser: true,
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
  // 1. DIRECTORY VIEW: Lists available chats within this class
  // ─────────────────────────────────────────────────────────────
  if (subView === "directory") {
    return (
      <div className="flex-1 min-w-0 flex flex-col select-none gap-4 animate-in fade-in duration-150">
        {/* Header Bar */}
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

          {/* Back Arrow: Returns to Class View */}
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

        {/* Directory Items List */}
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
                ) : thread.avatar ? (
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-[#FCA7A3] shrink-0 group-hover:scale-105 transition-transform">
                    <img src={thread.avatar} alt={thread.title} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div
                    className="w-10 h-10 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] text-[7.5px] font-mono font-bold flex items-center justify-center shrink-0 text-center p-0.5 leading-tight group-hover:scale-105 transition-transform"
                    aria-label={`Avatar for ${thread.title}`}
                  >
                    [Avatar: {thread.title.split(" ")[0]}]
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
  // 2. CONVERSATION VIEW: Active Messenger View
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
              aria-label={`Class badge for ${threadTitle}`}
            >
              {activeThread?.bannerUrl ? (
                <img src={activeThread.bannerUrl} alt={threadTitle} className="w-full h-full object-cover" />
              ) : (
                activeThread?.letterBadge || letterBadge
              )}
            </div>
          ) : activeThread?.avatar ? (
            <div className="w-9 h-9 rounded-full overflow-hidden border border-[#FCA7A3] shrink-0">
              <img src={activeThread.avatar} alt={threadTitle} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div
              className="w-9 h-9 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] text-[7px] font-mono font-bold flex items-center justify-center shrink-0 text-center p-0.5 leading-tight"
              aria-label={`Avatar for ${threadTitle}`}
            >
              [Avatar: {threadTitle.split(" ")[0]}]
            </div>
          )}

          <span className="font-tagline font-bold text-base text-[#753B2A] tracking-tight">
            {threadTitle}
          </span>
        </div>

        {/* Back Arrow: Returns to Chat Directory */}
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
            const isSelf = msg.isUser;

            if (isSelf) {
              return (
                <div key={msg.id} className="flex justify-end items-end gap-2.5 max-w-full">
                  <div className="bg-white text-[#753B2A] rounded-[22px] rounded-tr-xs px-5 py-3 shadow-xs font-tagline text-sm max-w-[75%] border border-[#FED7D5]/40 leading-relaxed break-words">
                    {msg.content}
                  </div>
                  <div
                    className="w-8 h-8 rounded-full overflow-hidden border border-[#FED7D5] shrink-0 shadow-2xs select-none bg-[#FFAFA8] flex items-center justify-center"
                    aria-label="User Avatar"
                  >
                    <img
                      src={msg.senderAvatar || currentUser.avatarUrl || "/User.png"}
                      alt={currentUser.name || "User Avatar"}
                      className="w-full h-full object-cover select-none"
                      draggable={false}
                    />
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex justify-start items-start gap-2.5 max-w-full">
                {msg.senderAvatar ? (
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-[#FCA7A3] shrink-0 shadow-2xs mt-1">
                    <img src={msg.senderAvatar} alt={msg.sender} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div
                    className="w-8 h-8 rounded-full bg-[#FFEAE8] border border-[#FCA7A3] text-[#753B2A] text-[7px] font-mono font-bold flex items-center justify-center shrink-0 shadow-2xs mt-1 text-center p-0.5 leading-tight select-none"
                    aria-label={`Avatar for ${msg.sender}`}
                  >
                    [{msg.avatarLabel || "Avatar"}]
                  </div>
                )}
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
            const simulatedAttachments = ["Photo_Project_1.png", "Lecture_Notes.pdf"];
            const choice = simulatedAttachments[Math.floor(Math.random() * simulatedAttachments.length)];
            setInputText((prev) => (prev ? `${prev} [Attachment: ${choice}]` : `[Attachment: ${choice}]`));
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
