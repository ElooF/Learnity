"use client";

import React from "react";

export default function BackgroundCanvas() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
      {/* Base Canvas Tone */}
      <div className="absolute inset-0 bg-[#FFF4F4]" />

      {/* Top-Left Fluid Wave */}
      <svg
        className="absolute top-0 left-0 w-[55vw] min-w-[460px] max-w-[650px] h-[30vh] min-h-[190px] max-h-[250px] text-[#FED7D5]"
        viewBox="0 0 560 230"
        fill="currentColor"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M 0 0 L 0 220 C 45 215, 85 180, 130 155 C 180 135, 230 144, 280 146 C 330 148, 380 110, 430 55 C 470 20, 510 0, 560 0 Z" />
      </svg>

      {/* Bottom Fluid Wave */}
      <svg
        className="absolute bottom-0 left-0 w-full h-[32vh] min-h-[220px] max-h-[300px] text-[#FED7D5]"
        viewBox="0 0 1004 240"
        fill="currentColor"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M 0 240 L 0 95 C 45 105, 85 130, 130 138 C 165 140, 185 105, 210 101 C 245 96, 280 135, 320 165 C 360 183, 400 170, 440 160 C 480 152, 515 205, 550 230 C 585 240, 620 200, 650 182 C 700 150, 750 96, 800 95 C 850 94, 885 100, 920 85 C 955 68, 980 25, 1004 16 L 1004 240 L 0 240 Z" />
      </svg>
    </div>
  );
}
