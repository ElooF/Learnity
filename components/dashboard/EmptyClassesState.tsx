"use client";

import React from "react";

interface EmptyClassesStateProps {
  onOpenJoinModal: () => void;
}

export default function EmptyClassesState({ onOpenJoinModal }: EmptyClassesStateProps) {
  return (
    <div className="w-full py-12 px-4 flex flex-col items-center justify-center text-center select-none">
      <div className="mb-3 flex items-center justify-center">
        <img
          src="/Learnity%20Logo.png"
          alt="Learnity Logo"
          className="w-[120px] h-auto object-contain select-none"
          draggable={false}
        />
      </div>

      <h4 className="font-tagline font-bold text-base text-[#753B2A] mb-1">
        No classes enrolled yet
      </h4>
      <p className="font-tagline text-xs text-[#8B5E52] max-w-sm mb-4 leading-relaxed">
        Click the &apos;+&apos; button in the top bar or &apos;+ Join Class&apos; above to enroll with your class code.
      </p>

      <button
        type="button"
        onClick={onOpenJoinModal}
        className="px-4 py-2 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-xs shadow-2xs transition-all cursor-pointer"
      >
        + Join Class
      </button>
    </div>
  );
}
