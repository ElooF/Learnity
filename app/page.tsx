"use client";

import React, { useState, useEffect } from "react";
import BackgroundCanvas from "../components/BackgroundCanvas";
import HeaderBar from "../components/HeaderBar";
import HeroBranding from "../components/HeroBranding";
import LoginForm from "../components/LoginForm";
import RegisterForm from "../components/RegisterForm";
import StudentDashboard from "../components/dashboard/StudentDashboard";
import TeacherDashboard from "../components/dashboard/TeacherDashboard";

export type ViewState = "landing" | "login" | "signup" | "dashboard";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function LearnityApp() {
  const [currentView, setCurrentView] = useState<ViewState>("landing");
  const [user, setUser] = useState<UserProfile | null>(null);

  // Check active session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch("/api/auth/session");
        const data = await res.json();
        if (data.authenticated && data.user) {
          setUser(data.user);
        }
      } catch {
        // Continue unauthenticated
      }
    };
    checkSession();
  }, []);

  const handleLoginSuccess = (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    setCurrentView("dashboard");
  };

  const handleRegisterSuccess = (newUser: UserProfile) => {
    setUser(newUser);
    setCurrentView("dashboard");
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } catch {
      // Continue cleanup
    }
    setUser(null);
    setCurrentView("login");
  };

  if (currentView === "dashboard") {
    if (user?.role === "Teacher") {
      return (
        <TeacherDashboard
          user={user}
          onLogout={handleLogout}
          onReturnHome={() => setCurrentView("landing")}
        />
      );
    }

    return (
      <StudentDashboard
        user={
          user || {
            id: "std_default",
            name: "Marianne Bausa",
            email: "mariannemarie.bausa@hcdc.edu.ph",
            role: "Student",
          }
        }
        onLogout={handleLogout}
        onReturnHome={() => setCurrentView("landing")}
      />
    );
  }

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden">
      <BackgroundCanvas />

      {/* Top Header Bar */}
      <HeaderBar onReturnToHome={() => setCurrentView("landing")} />

      {/* Main View Area */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-8 py-6">
        {/* LANDING / ONBOARDING HERO*/}
        {currentView === "landing" && (
          <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-200">
            <HeroBranding layoutMode="centered" />

            {/* Verbatim Action Button: Clicking triggers navigation to Login */}
            <button
              type="button"
              onClick={() => setCurrentView("login")}
              className="learnity-pill-btn w-[280px] sm:w-[320px] py-3.5 text-2xl sm:text-[28px] font-bold shadow-sm hover:shadow-md cursor-pointer"
            >
              Get Started
            </button>
          </div>
        )}

        {/* LOGIN STATE*/}
        {currentView === "login" && (
          <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center animate-in fade-in duration-200">
            {/* Left Column: Branding Group */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <HeroBranding layoutMode="split" />
            </div>

            {/* Right Column: Verbatim Login Card */}
            <div className="lg:col-span-6 flex justify-center lg:justify-start">
              <LoginForm
                onSuccess={handleLoginSuccess}
                onSwitchToSignup={() => setCurrentView("signup")}
              />
            </div>
          </div>
        )}

        {/*SIGN UP STATE*/}
        {currentView === "signup" && (
          <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center animate-in fade-in duration-200">
            {/* Left Column: Branding Group */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <HeroBranding layoutMode="split" />
            </div>

            {/* Right Column: Verbatim Sign Up Card */}
            <div className="lg:col-span-6 flex justify-center lg:justify-start">
              <RegisterForm
                onSuccess={handleRegisterSuccess}
                onSwitchToLogin={() => setCurrentView("login")}
              />
            </div>
          </div>
        )}
      </main>

      {/* Clean bottom padding */}
      <footer className="relative z-10 w-full py-2 text-center" />
    </div>
  );
}
