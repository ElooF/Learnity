"use client";

import React, { useState } from "react";
import ProfileModal, { ProfileUser } from "./ProfileModal";

interface DashboardTopBarProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenJoinModal: () => void;
  user: ProfileUser | null;
  onUserUpdated?: (updated: ProfileUser) => void;
  onLogout: () => void;
  onReturnHome: () => void;
  breadcrumb?: string | null;
}

export default function DashboardTopBar({
  onToggleSidebar,
  onOpenJoinModal,
  user,
  onUserUpdated,
  onLogout,
  onReturnHome,
  breadcrumb,
}: DashboardTopBarProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : "U";
  const avatarSrc = user?.avatarUrl || (user?.role === "Student" ? "/User.png" : "");

  return (
    <>
      <header className="relative z-30 w-full px-4 sm:px-8 py-3.5 flex items-center justify-between select-none bg-transparent">
        {/* Left: Hamburger Toggle + Brand Identity */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg hover:bg-[#FFE7E5] transition-colors cursor-pointer border-0 bg-transparent flex flex-col gap-1 items-center justify-center w-8 h-8 shrink-0"
            title="Toggle Navigation Sidebar"
            aria-label="Toggle Navigation Sidebar"
          >
            <span className="w-5 h-0.5 rounded-full bg-[#FCA7A3]" />
            <span className="w-5 h-0.5 rounded-full bg-[#FCA7A3]" />
            <span className="w-5 h-0.5 rounded-full bg-[#FCA7A3]" />
          </button>

          <button
            type="button"
            onClick={onReturnHome}
            className="flex items-center gap-0.5 bg-transparent border-0 cursor-pointer p-0 text-left shrink-0"
            title="Return to Home"
          >
            <div
              className="w-14 h-3 flex items-center justify-center shrink-0"
              aria-label="Graduation Cap Icon"
            >
              <img
                src="/gradcap.png"
                alt="Icon Logo"
                className="w-full h-auto object-contain select-none filter drop-shadow-xs"
                draggable={false}
              />
            </div>

            <span className="font-display text-2xl tracking-normal text-[#753B2A]">
              Learnity
            </span>
          </button>

          {breadcrumb && (
            <div className="flex items-center gap-1 ml-1 min-w-0">
              <span className="text-[#8B5E52] font-tagline text-sm font-bold shrink-0">›</span>
              <span className="font-tagline text-sm font-bold text-[#753B2A] truncate">{breadcrumb}</span>
            </div>
          )}
        </div>

        {/* Right: Plus Button (+) & User Avatar */}
        <div className="flex items-center gap-3 sm:gap-4 relative shrink-0">
          <button
            type="button"
            onClick={onOpenJoinModal}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#753B2A] hover:bg-[#FFE7E5] hover:scale-105 active:scale-95 transition-all cursor-pointer border-0 bg-transparent text-2xl sm:text-3xl font-light leading-none"
            title={user?.role === "Teacher" ? "Create a Class" : "Join a Class"}
            aria-label={user?.role === "Teacher" ? "Create a Class" : "Join a Class"}
          >
            +
          </button>

          <button
            type="button"
            onClick={() => setIsProfileOpen((prev) => !prev)}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 border-[#FED7D5] overflow-hidden flex items-center justify-center text-center shadow-2xs hover:border-[#FCA7A3] hover:scale-105 active:scale-95 transition-all cursor-pointer select-none bg-[#FFAFA8]"
            title={`Account Menu (${user?.name || "User"})`}
            aria-label={`Account Menu for ${user?.name || "User"}`}
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={user?.name || "User Avatar"}
                className="w-full h-full object-cover select-none"
                draggable={false}
              />
            ) : (
              <span className="font-tagline font-bold text-sm text-[#753B2A]">{userInitial}</span>
            )}
          </button>

          {isProfileOpen && (
            <div
              className="absolute top-12 right-0 z-50 w-80 sm:w-96 bg-white rounded-[26px] shadow-2xl border border-[#FED7D5] p-5 text-left animate-in fade-in zoom-in-95 duration-150"
              role="menu"
            >
              <div className="flex justify-end mb-1">
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(false)}
                  className="text-[#8B5E52] hover:text-[#753B2A] font-bold text-sm bg-transparent border-0 cursor-pointer p-1 leading-none"
                  title="Close"
                >
                  ✕
                </button>
              </div>

              {/* User Info Card */}
              <div className="bg-[#FFF4F4] rounded-[20px] p-3.5 mb-3 flex items-center gap-3 border border-[#FED7D5]/40">
                <div
                  className="w-11 h-11 rounded-full overflow-hidden border border-[#FCA7A3] bg-[#FFEAE8] flex items-center justify-center shrink-0 shadow-2xs select-none"
                  aria-label="User Avatar"
                >
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={user?.name || "User Avatar"}
                      className="w-full h-full object-cover select-none"
                      draggable={false}
                    />
                  ) : (
                    <span className="font-tagline font-bold text-base text-[#753B2A]">{userInitial}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-tagline font-bold text-sm text-[#753B2A] truncate">
                      {user?.name || "User"}
                    </p>
                    <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FFEAE8] text-[#753B2A] border border-[#FED7D5]">
                      {user?.role || "Student"}
                    </span>
                  </div>
                  <p className="font-tagline text-xs text-[#8B5E52] truncate">
                    {user?.email || ""}
                  </p>
                  {user?.bio && (
                    <p className="font-tagline text-[11px] text-[#753B2A]/80 truncate mt-0.5">
                      {user.bio}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    setIsEditProfileOpen(true);
                  }}
                  className="w-full py-2 px-3 rounded-full bg-[#FED7D5] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline text-xs font-bold transition-colors cursor-pointer border-0 text-center shadow-2xs"
                >
                  Edit Profile &amp; Photo
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      onReturnHome();
                    }}
                    className="flex-1 py-2 px-3 rounded-full bg-[#FFF4F4] hover:bg-[#FFE7E5] text-[#753B2A] font-tagline text-xs font-bold transition-colors cursor-pointer border-0 text-center shadow-2xs"
                  >
                    + Add Another Account
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      onLogout();
                    }}
                    className="py-2 px-4 rounded-full bg-[#FFF4F4] hover:bg-red-50 text-[#753B2A] hover:text-red-600 font-tagline text-xs font-bold transition-colors cursor-pointer border-0 shadow-2xs"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      <ProfileModal
        isOpen={isEditProfileOpen}
        user={user}
        onClose={() => setIsEditProfileOpen(false)}
        onUpdated={(updated) => {
          onUserUpdated?.(updated);
        }}
      />
    </>
  );
}
