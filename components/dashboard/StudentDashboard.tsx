"use client";

import React, { useState, useEffect, useCallback } from "react";
import DashboardTopBar from "./DashboardTopBar";
import DashboardSidebar from "./DashboardSidebar";
import ClassCard from "./ClassCard";
import EmptyClassesState from "./EmptyClassesState";
import JoinClassModal from "./JoinClassModal";
import TodoView from "./TodoView";
import ClassView from "./ClassView";
import ClassMessenger from "./ClassMessenger";
import AssignmentDetailView from "./AssignmentDetailView";
import { EnrolledClass } from "../../app/api/enroll/route";
import { Assignment } from "../../app/api/assignments/route";
import { ProfileUser } from "./ProfileModal";

interface StudentDashboardProps {
  user: ProfileUser;
  onLogout: () => void;
  onReturnHome: () => void;
}

export default function StudentDashboard({
  user: initialUser,
  onLogout,
  onReturnHome,
}: StudentDashboardProps) {
  const [user, setUser] = useState<ProfileUser>(initialUser);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  const [enrolledClasses, setEnrolledClasses] = useState<EnrolledClass[]>([]);
  const [dueSoonItems, setDueSoonItems] = useState<Assignment[]>([]);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [activeCardMenu, setActiveCardMenu] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [isClassMessengerOpen, setIsClassMessengerOpen] = useState(false);

  useEffect(() => {
    setUser(initialUser);
    fetch("/api/users")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.user) setUser(d.user);
      })
      .catch(() => {});
  }, [initialUser]);

  const fetchEnrollments = useCallback(async () => {
    try {
      const res = await fetch("/api/enroll");
      const data = await res.json();
      if (data.success && Array.isArray(data.classes)) {
        setEnrolledClasses(data.classes);
      }
    } catch {}
  }, []);

  const fetchDueSoon = useCallback(async (classes: EnrolledClass[]) => {
    if (classes.length === 0) {
      setDueSoonItems([]);
      return;
    }
    try {
      const codes = classes.map((c) => c.code).join(",");
      const res = await fetch(`/api/assignments?classCodes=${encodeURIComponent(codes)}`);
      const data = await res.json();
      if (!data.success || !Array.isArray(data.assignments)) {
        setDueSoonItems([]);
        return;
      }
      const nowMs = Date.now();
      const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
      const upcoming = (data.assignments as Assignment[]).filter((a) => {
        if (a.status !== "Assigned" || a.isClosed) return false;
        const raw = a.dueAt || (a.dueDate ? `${a.dueDate} ${a.dueTime || "11:59 PM"}` : null);
        if (!raw) return false;
        const dueMs = new Date(raw).getTime();
        if (isNaN(dueMs)) return false;
        const diff = dueMs - nowMs;
        return diff > 0 && diff <= threeDaysMs;
      });
      setDueSoonItems(upcoming);
    } catch {
      setDueSoonItems([]);
    }
  }, []);

  useEffect(() => {
    fetchEnrollments();
  }, [fetchEnrollments]);

  useEffect(() => {
    fetchDueSoon(enrolledClasses);
  }, [enrolledClasses, fetchDueSoon]);

  const handleEnrollSuccess = (newCode: string) => {
    fetchEnrollments();
    setIsAccordionOpen(true);
    setNotification(`Successfully enrolled in ${newCode}!`);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleUnenroll = async (code: string) => {
    setActiveCardMenu(null);
    try {
      const res = await fetch(`/api/enroll?code=${encodeURIComponent(code)}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setEnrolledClasses((prev) => prev.filter((c) => c.code !== code));
        if (activeTab === code) {
          setActiveTab("home");
          setIsClassMessengerOpen(false);
        }
        setNotification(`Unenrolled from ${code}.`);
        setTimeout(() => setNotification(null), 4000);
      }
    } catch {}
  };

  useEffect(() => {
    const handleOutsideClick = () => setActiveCardMenu(null);
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, []);

  // Derive breadcrumb from active tab & messenger state
  const getBreadcrumb = (): string | null => {
    if (activeTab === "home") return null;
    if (activeTab === "todo") return "To-do";
    const cls = enrolledClasses.find((c) => c.code === activeTab);
    if (selectedAssignment) return cls ? cls.title : activeTab;
    if (!cls) return null;
    if (isClassMessengerOpen) return `${cls.title} › Messages`;
    return cls.title;
  };

  const handleSelectTab = (tab: string) => {
    setActiveTab(tab);
    setSelectedAssignment(null);
    setIsClassMessengerOpen(false); // Reset messenger state on class switch
    if (tab !== "home" && tab !== "todo") {
      setIsAccordionOpen(true);
    }
  };

  const handleSelectAssignment = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
  };

  const isClassTab = activeTab !== "home" && activeTab !== "todo";
  const activeClass = isClassTab ? enrolledClasses.find((c) => c.code === activeTab) : null;

  return (
    <div className="relative min-h-screen w-full bg-[#FFF4F4] flex flex-col overflow-x-hidden font-sans">
      <DashboardTopBar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        onOpenJoinModal={() => setIsJoinModalOpen(true)}
        user={user}
        onUserUpdated={(updated) => setUser(updated)}
        onLogout={onLogout}
        onReturnHome={onReturnHome}
        breadcrumb={getBreadcrumb()}
      />

      {notification && (
        <div
          role="status"
          className="fixed top-16 right-6 z-50 px-4 py-2 rounded-xl bg-[#753B2A] text-white text-xs font-mono shadow-lg animate-in slide-in-from-top-3 duration-200"
        >
          {notification}
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex gap-4 sm:gap-6 px-4 sm:px-8 pb-8 items-start">
        <DashboardSidebar
          isOpen={isSidebarOpen}
          isAccordionOpen={isAccordionOpen}
          onToggleAccordion={() => setIsAccordionOpen((prev) => !prev)}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          enrolledClasses={enrolledClasses}
        />

        {/* ─── HOME VIEW ─── */}
        {activeTab === "home" && (
          <main className="flex-1 min-w-0 flex flex-col gap-5 select-none">
            <section
              aria-labelledby="due-soon-title"
              className="w-full bg-[#FED7D5] rounded-[28px] p-6 sm:p-7 shadow-xs border border-[#FCA7A3]/30"
            >
              <h2
                id="due-soon-title"
                className="font-tagline font-bold text-xl sm:text-2xl text-[#753B2A] mb-2"
              >
                Due Soon
              </h2>
              {dueSoonItems.length === 0 ? (
                <div className="py-6 sm:py-8 text-center">
                  <p className="font-tagline text-xs sm:text-sm text-[#753B2A] tracking-tight">
                    You don&apos;t have any work due tomorrow or within the next 3 days
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2 pt-2">
                  {dueSoonItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedAssignment(item);
                        setActiveTab("todo");
                      }}
                      className="w-full bg-[#FFF4F4] hover:bg-white rounded-2xl px-4 py-3 border border-[#FCA7A3]/30 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-tagline font-bold text-sm text-[#753B2A] truncate">{item.title}</p>
                        <p className="font-tagline text-xs text-[#8B5E52]">{item.classCode}</p>
                      </div>
                      <span className="font-tagline font-bold text-xs text-[#943C47] shrink-0">
                        Due {item.dueDate}{item.dueTime ? ` · ${item.dueTime}` : ""}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section
              aria-labelledby="classes-title"
              className="w-full bg-[#FED7D5] rounded-[28px] p-6 sm:p-7 shadow-xs border border-[#FCA7A3]/30 min-h-[380px] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <h2
                    id="classes-title"
                    className="font-tagline font-bold text-xl sm:text-2xl text-[#753B2A]"
                  >
                    Classes
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsJoinModalOpen(true)}
                    className="font-tagline font-bold text-xs sm:text-sm text-[#753B2A] hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    + Join Class
                  </button>
                </div>

                {enrolledClasses.length === 0 ? (
                  <EmptyClassesState onOpenJoinModal={() => setIsJoinModalOpen(true)} />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {enrolledClasses.map((cls) => (
                      <ClassCard
                        key={cls.id}
                        classItem={cls}
                        isMenuOpen={activeCardMenu === cls.code}
                        onToggleMenu={() =>
                          setActiveCardMenu((prev) => (prev === cls.code ? null : cls.code))
                        }
                        onUnenroll={handleUnenroll}
                        onOpenClass={() => handleSelectTab(cls.code)}
                      />
                    ))}
                  </div>
                )}
              </div>

              {enrolledClasses.length > 0 && (
                <div className="pt-4 text-right">
                  <span className="font-tagline text-[11px] text-[#8B5E52]">
                    {enrolledClasses.length} {enrolledClasses.length === 1 ? "class" : "classes"} enrolled
                  </span>
                </div>
              )}
            </section>
          </main>
        )}

        {/* ─── TO-DO VIEW ─── */}
        {activeTab === "todo" && (
          <main className="flex-1 min-w-0 flex flex-col gap-5 pt-1">
            {selectedAssignment ? (
              <AssignmentDetailView
                assignment={selectedAssignment}
                onBack={() => setSelectedAssignment(null)}
              />
            ) : (
              <TodoView
                enrolledClasses={enrolledClasses}
                onSelectAssignment={handleSelectAssignment}
              />
            )}
          </main>
        )}

        {/* ─── CLASS VIEW / MESSENGER VIEW ─── */}
        {isClassTab && activeClass && (
          <main className="flex-1 min-w-0 flex flex-col gap-5 pt-1">
            {selectedAssignment ? (
              <AssignmentDetailView
                assignment={selectedAssignment}
                onBack={() => setSelectedAssignment(null)}
              />
            ) : isClassMessengerOpen ? (
              /* Class Messenger scoped to this class */
              <ClassMessenger
                classCode={activeClass.code}
                classTitle={activeClass.title}
                classSection={activeClass.section || "BSIT"}
                letterBadge={activeClass.letterBadge}
                currentUser={user}
                onBackToClass={() => setIsClassMessengerOpen(false)}
              />
            ) : (
              /* Standard Class View with Announcement Feed & Messages Button */
              <ClassView
                classCode={activeClass.code}
                classTitle={activeClass.title}
                classSection={activeClass.section || "BSIT"}
                bannerUrl={activeClass.bannerUrl}
                bannerColor={activeClass.bannerColor}
                onOpenMessages={() => setIsClassMessengerOpen(true)}
                onSelectAssignment={handleSelectAssignment}
              />
            )}
          </main>
        )}
      </div>

      <JoinClassModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onEnrollSuccess={handleEnrollSuccess}
      />
    </div>
  );
}
