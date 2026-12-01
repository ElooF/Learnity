"use client";

import React from "react";
import { EnrolledClass } from "../../app/api/enroll/route";

interface ClassCardProps {
  classItem: EnrolledClass;
  isMenuOpen: boolean;
  onToggleMenu: () => void;
  onUnenroll: (code: string) => void;
  onOpenClass: () => void;
  menuLabel?: string;
}

export default function ClassCard({
  classItem,
  isMenuOpen,
  onToggleMenu,
  onUnenroll,
  onOpenClass,
  menuLabel = "Unenroll",
}: ClassCardProps) {
  const hasBannerImage = Boolean(classItem.bannerUrl);
  const hasDarkBg = classItem.bannerColor === "#943C47" || classItem.bannerColor === "#753B2A";

  return (
    <div
      className="bg-[#FFF4F4] rounded-[18px] overflow-hidden flex flex-col justify-between h-[155px] sm:h-[168px] relative border border-[#FED7D5] hover:shadow-xs transition-all select-none"
    >
      {/* Google Classroom-style Banner Strip */}
      <button
        type="button"
        onClick={onOpenClass}
        className="w-full px-4 py-3.5 flex items-center gap-2.5 border-0 cursor-pointer text-left relative overflow-hidden"
        style={{ backgroundColor: classItem.bannerColor || "#FFF4F4" }}
      >
        {hasBannerImage && (
          <img
            src={classItem.bannerUrl}
            alt={`${classItem.code} banner`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className={`relative z-10 flex items-center gap-2.5 min-w-0 w-full ${
            hasBannerImage ? "bg-black/35 backdrop-blur-[1px] rounded-xl px-2.5 py-1" : ""
          }`}
        >
          <div
            className="w-7 h-7 rounded-full bg-[#FFAFA8] text-[#753B2A] flex items-center justify-center font-tagline font-bold text-xs shrink-0 shadow-2xs"
            aria-label={`Class badge for ${classItem.code}`}
          >
            {classItem.letterBadge}
          </div>
          <div className="min-w-0 flex-1">
            <span
              className={`font-tagline font-bold text-sm sm:text-base tracking-tight block truncate ${
                hasBannerImage || hasDarkBg ? "text-white" : "text-[#753B2A]"
              }`}
            >
              {classItem.title}
            </span>
            {classItem.section && (
              <span
                className={`font-tagline text-[11px] block truncate ${
                  hasBannerImage || hasDarkBg ? "text-white/85" : "text-[#8B5E52]"
                }`}
              >
                {classItem.section}
              </span>
            )}
          </div>
        </div>
      </button>

      {/* 3-Dots Action Button & Menu */}
      <div className="flex justify-end px-4 pb-3 relative">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMenu();
          }}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#8B5E52] hover:text-[#753B2A] hover:bg-[#FFEAE8] transition-colors cursor-pointer text-lg leading-none border-0 bg-transparent"
          title="More options"
          aria-label="More options"
        >
          ⋮
        </button>

        {isMenuOpen && (
          <div
            className="absolute bottom-9 right-3 z-40 bg-[#FED7D5] text-[#753B2A] rounded-xl shadow-lg border border-[#FCA7A3] p-1 animate-in fade-in zoom-in-95 duration-150"
            role="menu"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUnenroll(classItem.code);
              }}
              className="px-4 py-1.5 rounded-lg text-xs font-tagline font-bold text-[#753B2A] hover:bg-[#FFAFA8] transition-colors whitespace-nowrap cursor-pointer block border-0 bg-transparent"
              role="menuitem"
            >
              {menuLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
