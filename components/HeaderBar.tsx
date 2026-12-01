"use client";

import React from "react";

interface HeaderBarProps {
  onReturnToHome: () => void;
}

export default function HeaderBar({ onReturnToHome }: HeaderBarProps) {
  return (
    <header className="relative z-20 w-full px-6 pt-5 pb-3 sm:px-10 flex items-center justify-between">
      {/* Top-Left Verbatim Brand Identity */}
      <button
        type="button"
        onClick={onReturnToHome}
        className="group flex items-center gap-0.5 bg-transparent border-0 cursor-pointer text-left p-0 focus:outline-none"
        title="Learnity Home"
      >
        {/* Semantic Icon Placeholder per Asset Rules */}
        <div
          className="w-14 h-3 flex items-center justify-center"
          aria-label="Graduation Cap Icon Placeholder"
        >
          <img
          src="/gradcap.png"
          alt="Icon Logo"
          className="w-full h-auto object-contain select-none filter drop-shadow-xs"
          draggable={false}
        />
        </div>

        {/* Verbatim Brand Typography */}
        <span className="font-display text-2xl tracking-normal text-[#753B2A] select-none">
        Learnity
        </span>
      </button>

      {/* Top right is clean with zero extra change-page buttons per reference design */}
      <div aria-hidden="true" />
    </header>
  );
}
