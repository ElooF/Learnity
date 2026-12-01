"use client";

import React from "react";
import { EnrolledClass } from "../../app/api/enroll/route";

interface DashboardSidebarProps {
  isOpen: boolean;
  isAccordionOpen: boolean;
  onToggleAccordion: () => void;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  enrolledClasses: EnrolledClass[];
}

export default function DashboardSidebar({
  isOpen,
  isAccordionOpen,
  onToggleAccordion,
  activeTab,
  onSelectTab,
  enrolledClasses,
}: DashboardSidebarProps) {
  // COLLAPSED STATE
  if (!isOpen) {
    return (
      <aside
        className="w-14 sm:w-16 shrink-0 flex flex-col items-center py-4 gap-4 z-20 select-none transition-all duration-300"
        aria-label="Collapsed Navigation Sidebar"
      >
        {/* Home Icon Button */}
        <button
          type="button"
          onClick={() => onSelectTab("home")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer border-0 shadow-2xs ${
            activeTab === "home"
              ? "bg-[#943C47] text-white"
              : "bg-[#FFF4F4] text-[#753B2A] hover:bg-[#FFE7E5]"
          }`}
          title="Home"
          aria-label="Home"
        >
          <img src="/Home.png" alt="Home" className="w-5 h-5 object-contain" draggable={false} />
        </button>

        {/* Enrolled Icon Button */}
        <button
          type="button"
          onClick={() => onSelectTab("enrolled")}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer border-0 ${
            activeTab === "enrolled"
              ? "bg-[#FFAFA8] text-[#753B2A] shadow-2xs"
              : "bg-transparent text-[#753B2A] hover:bg-[#FFE7E5]"
          }`}
          title="Enrolled Classes"
          aria-label="Enrolled Classes"
        >
          <img src="/Enroll.png" alt="Enrolled" className="w-5 h-5 object-contain" draggable={false} />
        </button>
      </aside>
    );
  }

  // EXPANDED STATE
  return (
    <aside
      className="w-56 sm:w-60 shrink-0 bg-[#FED7D5] rounded-tr-[28px] rounded-br-[28px] p-4 flex flex-col gap-2.5 z-20 select-none shadow-sm transition-all duration-300 min-h-[580px]"
      aria-label="Expanded Navigation Sidebar"
    >
      {/*Home Navigation Item */}
      <button
        type="button"
        onClick={() => onSelectTab("home")}
        className={`w-full bg-[#FFF4F4] rounded-[14px] px-3.5 py-2.5 flex items-center justify-between border-0 transition-all cursor-pointer text-left ${
          activeTab === "home" ? "ring-1 ring-[#943C47]/40 shadow-2xs" : "hover:bg-white"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 shrink-0 flex items-center justify-center">
            <img src="/Home.png" alt="Home" className="w-full h-auto object-contain" draggable={false} />
          </div>
          <span className="font-tagline text-xs sm:text-sm font-bold text-[#753B2A]">
            Home
          </span>
        </div>

        {/* Active Maroon Indicator Dot */}
        {activeTab === "home" && (
          <span className="w-2 h-2 rounded-full bg-[#943C47] shrink-0" />
        )}
      </button>

      {/* Enrolled Accordion Item */}
      <button
        type="button"
        onClick={onToggleAccordion}
        className="w-full bg-[#FFF4F4] rounded-[14px] px-3.5 py-2.5 flex items-center justify-between border-0 hover:bg-white transition-all cursor-pointer text-left"
        aria-expanded={isAccordionOpen}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 shrink-0 flex items-center justify-center">
            <img src="/Enroll.png" alt="Enrolled" className="w-full h-auto object-contain" draggable={false} />
          </div>
          <span className="font-tagline text-xs sm:text-sm font-bold text-[#753B2A]">
            Enrolled
          </span>
        </div>

        {/* Accordion Toggle Chevron */}
        <span className="font-tagline font-bold text-xs text-[#753B2A] transition-transform">
          {isAccordionOpen ? "∨" : "∧"}
        </span>
      </button>

      {/* Nested Accordion Drawer */}
      {isAccordionOpen && (
        <div className="flex flex-col gap-2 pt-1 animate-in fade-in slide-in-from-top-2 duration-150">
          {/* To-do Navigation Item */}
          <button
            type="button"
            onClick={() => onSelectTab("todo")}
            className={`w-full bg-[#FFF4F4] rounded-[14px] px-3.5 py-2 flex items-center gap-2.5 border-0 hover:bg-white transition-all cursor-pointer text-left ${
              activeTab === "todo" ? "ring-1 ring-[#943C47]/40 shadow-2xs" : ""
            }`}
          >
            <div
              className="w-5 h-5 flex items-center justify-center font-bold shrink-0"
              aria-label="To-do Icon Placeholder"
            >
              <img src="/todo.png" alt="To-do" className="w-6 h-5 object-contain" draggable={false} />
            </div>
            <span className="font-tagline text-xs font-bold text-[#753B2A]">
              To-do
            </span>
          </button>

          {/* Enrolled Classes List */}
          {enrolledClasses.length === 0 ? (
            <div className="px-3.5 py-2 text-[10.5px] font-tagline text-[#8B5E52] italic bg-[#FFF4F4]/60 rounded-xl">
              No classes enrolled yet
            </div>
          ) : (
            enrolledClasses.map((cls) => (
              <button
                key={cls.id}
                type="button"
                onClick={() => onSelectTab(cls.code)}
                className={`w-full bg-[#FFF4F4] rounded-[14px] px-3 py-2 flex items-center gap-2.5 border-0 hover:bg-white transition-all cursor-pointer text-left ${
                  activeTab === cls.code ? "ring-1 ring-[#943C47]/40 shadow-2xs" : ""
                }`}
              >
                <div className="w-6 h-6 rounded-full bg-[#FFAFA8] text-[#753B2A] flex items-center justify-center font-tagline font-bold text-[10px] shrink-0">
                  {cls.letterBadge}
                </div>
                <span className="font-tagline text-xs font-bold text-[#753B2A] truncate">
                  {cls.title}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </aside>
  );
}
