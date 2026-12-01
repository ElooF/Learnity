"use client";

import React from "react";

interface HeroBrandingProps {
  layoutMode?: "centered" | "split";
}

export default function HeroBranding({ layoutMode = "centered" }: HeroBrandingProps) {
  const isCentered = layoutMode === "centered";

  return (
    <div
      className={`flex flex-col items-center select-none ${
        isCentered ? "text-center max-w-xl mx-auto" : "text-center lg:text-center w-full"
      }`}
    >
      {/* User Brand Artwork */}
      <div
        className={`flex items-center justify-center transition-all ${
          isCentered
            ? "w-[300px] sm:w-[340px] -mb-10 mb-1"
            : "w-[175px] sm:w-[175px] -mb-7 mb-3"
        }`}
      >
        <img
          src="/Learnity%20Logo.png"
          alt="Learnity Logo"
          className="w-full h-auto object-contain select-none filter drop-shadow-xs"
          draggable={false}
        />
      </div>

      {/* Verbatim Brand Typography Title */}
      <h1
        className={`font-display text-[#753B2A] tracking-normal leading-none font-bold ${
          isCentered
            ? "text-5xl sm:text-6xl md:text-[68px] mb-1"
            : "text-4xl sm:text-5xl md:text-[54px] mb-1"
        }`}
      >
        Learnity
      </h1>

      {/* Verbatim Tagline */}
      <p
        className={`font-tagline text-[#753B2A] font-medium tracking-wide ${
          isCentered
            ? "text-lg sm:text-xl md:text-[22px] mb-5"
            : "text-base sm:text-lg md:text-[19px]"
        }`}
      >
        Learn Together. Grow Together.
      </p>
    </div>
  );
}
