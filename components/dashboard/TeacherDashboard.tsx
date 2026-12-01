"use client";

import React, { useState, useEffect, useCallback } from "react";
import DashboardTopBar from "./DashboardTopBar";
import CreateClassModal from "./CreateClassModal";
import TeacherClassView from "./TeacherClassView";
import TeacherMessenger from "./TeacherMessenger";
import ClassCard from "./ClassCard";
import { ClassRoom } from "@/lib/db";
import { ProfileUser } from "./ProfileModal";

interface TeacherDashboardProps {
  user: ProfileUser;
  onLogout: () => void;
  onReturnHome: () => void;
}

export default function TeacherDashboard({
  user: initialUser,
  onLogout,
  onReturnHome,
}: TeacherDashboardProps) {
  const [user, setUser] = useState<ProfileUser>(initialUser);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAccordionOpen, setIsAccordionOpen] = useState(true);
  const [activeTab, setActiveTab] = useState("home");
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isMessengerOpen, setIsMessengerOpen] = useState(false);
  const [activeCardMenu, setActiveCardMenu] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const notify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    setUser(initialUser);
    fetch("/api/users")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.user) setUser(d.user);
      })
      .catch(() => {});
  }, [initialUser]);

  const fetchClasses = useCallback(async () => {
    try {
      const res = await fetch("/api/classes");
      const data = await res.json();
      if (data.success && Array.isArray(data.classes)) {
        setClasses(data.classes);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  const handleCreateSuccess = (newClass: { code: string; name: string }) => {
    fetchClasses();
    setActiveTab(newClass.code);
    setIsMessengerOpen(false);
    notify(`Class ${newClass.code} created successfully! Students can now join with this code.`);
  };

  // Close menus when clicking outside
  useEffect(() => {
    const handleOutsideClick = () => setActiveCardMenu(null);
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, []);

  const activeClass = classes.find((c) => c.code === activeTab);

  const getBreadcrumb = (): string | null => {
    if (activeTab === "home") return null;
    if (isMessengerOpen && activeClass) return `${activeClass.name} › Messages`;
    return activeClass ? activeClass.name : null;
  };

  return (
    <div className="relative min-h-screen w-full bg-[#FFF4F4] flex flex-col overflow-x-hidden font-sans">
      {/* Top Bar with Teacher Role Context & Create Class Trigger */}
      <DashboardTopBar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        onOpenJoinModal={() => setIsCreateModalOpen(true)}
        user={user}
        onUserUpdated={(updated) => setUser(updated)}
        onLogout={onLogout}
        onReturnHome={onReturnHome}
        breadcrumb={getBreadcrumb()}
      />

      {notification && (
        <div
          role="status"
          className="fixed top-16 right-6 z-50 px-4 py-2.5 rounded-xl bg-[#753B2A] text-white text-xs font-mono shadow-lg animate-in slide-in-from-top-3 duration-200"
        >
          {notification}
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex gap-4 sm:gap-6 px-4 sm:px-8 pb-8 items-start">
        {/* ─────────────────────────────────────────────────────────────
            TEACHER SIDEBAR: Displays "Courses" instead of "Enrolled"
            ───────────────────────────────────────────────────────────── */}
        {!isSidebarOpen ? (
          /* Collapsed Sidebar Strip */
          <aside className="w-14 sm:w-16 shrink-0 flex flex-col items-center py-4 gap-4 z-20 select-none transition-all duration-300">
            <button
              type="button"
              onClick={() => {
                setActiveTab("home");
                setIsMessengerOpen(false);
              }}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer border-0 shadow-2xs ${
                activeTab === "home" ? "bg-[#943C47] text-white" : "bg-[#FFF4F4] text-[#753B2A] hover:bg-[#FFE7E5]"
              }`}
              title="Home"
            >
              <img src="/Home.png" alt="Home" className="w-5 h-5 object-contain" draggable={false} />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSidebarOpen(true);
                setIsAccordionOpen(true);
              }}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer border-0 ${
                activeTab !== "home" ? "bg-[#FFAFA8] text-[#753B2A] shadow-2xs" : "bg-transparent text-[#753B2A] hover:bg-[#FFE7E5]"
              }`}
              title="Courses"
            >
              <img src="/Enroll.png" alt="Courses" className="w-5 h-5 object-contain" draggable={false} />
            </button>
          </aside>
        ) : (
          /* Expanded Sidebar Panel (Image 3, 4, 5, 6, 9) */
          <aside className="w-56 sm:w-60 shrink-0 bg-[#FED7D5] rounded-tr-[28px] rounded-br-[28px] p-4 flex flex-col gap-2.5 z-20 select-none shadow-sm transition-all duration-300 min-h-[580px]">
            {/* 1. Home Item */}
            <button
              type="button"
              onClick={() => {
                setActiveTab("home");
                setIsMessengerOpen(false);
              }}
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
              {activeTab === "home" && <span className="w-2 h-2 rounded-full bg-[#943C47] shrink-0" />}
            </button>

            {/* 2. Courses Accordion (Labeled "Courses" for Teachers!) */}
            <button
              type="button"
              onClick={() => setIsAccordionOpen((prev) => !prev)}
              className="w-full bg-[#FFF4F4] rounded-[14px] px-3.5 py-2.5 flex items-center justify-between border-0 hover:bg-white transition-all cursor-pointer text-left"
              aria-expanded={isAccordionOpen}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 shrink-0 flex items-center justify-center">
                  <img src="/Enroll.png" alt="Courses" className="w-full h-auto object-contain" draggable={false} />
                </div>
                <span className="font-tagline text-xs sm:text-sm font-bold text-[#753B2A]">
                  Courses
                </span>
              </div>
              <span className="font-tagline font-bold text-xs text-[#753B2A]">
                {isAccordionOpen ? "∨" : "∧"}
              </span>
            </button>

            {/* 3. Courses List */}
            {isAccordionOpen && (
              <div className="flex flex-col gap-2 pt-1 animate-in fade-in duration-150">
                {classes.length === 0 ? (
                  <div className="px-3.5 py-2 text-[10.5px] font-tagline text-[#8B5E52] italic bg-[#FFF4F4]/60 rounded-xl">
                    No courses created yet
                  </div>
                ) : (
                  classes.map((cls) => {
                    const isActive = activeTab === cls.code;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(cls.code);
                          setIsMessengerOpen(false);
                        }}
                        className={`w-full bg-[#FFF4F4] rounded-[14px] px-3 py-2 flex items-center justify-between border-0 hover:bg-white transition-all cursor-pointer text-left ${
                          isActive ? "ring-1 ring-[#943C47]/40 shadow-2xs" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-6 h-6 rounded-full bg-[#FFAFA8] text-[#753B2A] flex items-center justify-center font-tagline font-bold text-[10px] shrink-0">
                            {cls.letterBadge}
                          </div>
                          <span className="font-tagline text-xs font-bold text-[#753B2A] truncate">
                            {cls.name}
                          </span>
                        </div>
                        {isActive && <span className="w-2 h-2 rounded-full bg-[#943C47] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </aside>
        )}

        {/* ─────────────────────────────────────────────────────────────
            MAIN CONTENT AREA
            ───────────────────────────────────────────────────────────── */}
        {activeTab === "home" ? (
          <main className="flex-1 min-w-0 flex flex-col gap-5 select-none">
            {/* Classes Card (Image 1: 1:1 match) */}
            <section
              aria-labelledby="classes-title"
              className="w-full bg-[#FED7D5] rounded-[28px] p-6 sm:p-7 shadow-xs border border-[#FCA7A3]/30 min-h-[460px] flex flex-col justify-between"
            >
              <div>
                {/* Header: "Classes" and "+ Create Class" */}
                <div className="flex items-center justify-between mb-5">
                  <h2 id="classes-title" className="font-tagline font-bold text-xl sm:text-2xl text-[#753B2A]">
                    Classes
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="font-tagline font-bold text-xs sm:text-sm text-[#753B2A] hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    + Create Class
                  </button>
                </div>

                {/* Empty State vs Real Classes Grid */}
                {classes.length === 0 ? (
                  /* 1:1 Match with Image 1: No classes created yet */
                  <div className="w-full py-16 px-4 flex flex-col items-center justify-center text-center select-none">
                    <div className="mb-4 flex items-center justify-center">
                      <img
                        src="/Learnity%20Logo.png"
                        alt="Learnity Logo"
                        className="w-[140px] h-auto object-contain select-none opacity-60"
                        draggable={false}
                      />
                    </div>
                    <h3 className="font-tagline font-bold text-lg text-[#753B2A] mb-1">
                      No classes created yet
                    </h3>
                    <p className="font-tagline text-xs sm:text-sm text-[#8B5E52] max-w-sm mb-5 leading-relaxed">
                      Click the &apos;+&apos; button in the top bar or &apos;+ Create Class&apos; above to make a classroom.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsCreateModalOpen(true)}
                      className="px-6 py-2.5 rounded-full bg-[#FFAFA8] hover:bg-[#FCA7A3] text-[#753B2A] font-tagline font-bold text-xs sm:text-sm shadow-2xs transition-all cursor-pointer border-0"
                    >
                      + Create Class
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {classes.map((cls) => (
                      <ClassCard
                        key={cls.id}
                        classItem={{
                          id: cls.id,
                          code: cls.code,
                          title: cls.name,
                          section: cls.section || "BSIT",
                          letterBadge: cls.letterBadge,
                          bannerUrl: cls.bannerUrl,
                          bannerColor: cls.bannerColor,
                          enrolledAt: cls.createdAt,
                        }}
                        isMenuOpen={activeCardMenu === cls.code}
                        onToggleMenu={() => setActiveCardMenu((prev) => (prev === cls.code ? null : cls.code))}
                        menuLabel="Open Class"
                        onUnenroll={() => {
                          setActiveCardMenu(null);
                          setActiveTab(cls.code);
                          setIsMessengerOpen(false);
                        }}
                        onOpenClass={() => {
                          setActiveTab(cls.code);
                          setIsMessengerOpen(false);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {classes.length > 0 && (
                <div className="pt-4 text-right">
                  <span className="font-tagline text-[11px] text-[#8B5E52]">
                    {classes.length} {classes.length === 1 ? "course" : "courses"} created
                  </span>
                </div>
              )}
            </section>
          </main>
        ) : activeClass ? (
          /* Course / Class Workspace */
          <main className="flex-1 min-w-0 flex flex-col gap-5 pt-1">
            {isMessengerOpen ? (
              /* Teacher Messenger View (Image 3, 4, 5) */
              <TeacherMessenger
                classCode={activeClass.code}
                classTitle={activeClass.name}
                letterBadge={activeClass.letterBadge}
                teacherName={user.name || activeClass.teacherName}
                teacherAvatar={user.avatarUrl}
                students={activeClass.students}
                onBackToClass={() => setIsMessengerOpen(false)}
              />
            ) : (
              /* Teacher Class View (Image 6, 9) */
              <TeacherClassView
                classItem={activeClass}
                onOpenMessages={() => setIsMessengerOpen(true)}
                onClassUpdated={(updated) => {
                  setClasses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
                }}
                onRosterChanged={fetchClasses}
              />
            )}
          </main>
        ) : null}
      </div>

      {/* Create Class Modal (Image 2) */}
      <CreateClassModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateSuccess={handleCreateSuccess}
      />
    </div>
  );
}
