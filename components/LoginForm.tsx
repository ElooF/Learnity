"use client";

import React, { useState } from "react";

interface LoginFormProps {
  onSuccess: (user: { id: string; name: string; email: string; role: string }) => void;
  onSwitchToSignup: () => void;
}

export default function LoginForm({ onSuccess, onSwitchToSignup }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim()) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Authentication failed. Please verify credentials.");
        return;
      }

      onSuccess(data.user);
    } catch {
      setErrorMessage("Network error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="learnity-card w-full max-w-[430px] p-7 sm:p-9 border border-[#FFE8E6]">
      {/* Verbatim Card Heading */}
      <h2 className="font-display text-[#753B2A] text-4xl sm:text-[42px] font-bold leading-none mb-1">
        Welcome!
      </h2>

      {/* Verbatim Card Subtitle */}
      <p className="font-tagline text-[#753B2A] text-sm sm:text-[15px] mb-6 tracking-tight">
        Log in to continue your journey.
      </p>

      {/* Inline Feedback Alerts */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-4 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-mono"
        >
          {errorMessage}
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Email Input Field */}
        <div className="learnity-input-wrapper px-3.5 py-2.5 flex items-center gap-3">
          <div className="w-7 h-7 shrink-0 flex items-center justify-center select-none">
            <img src="/emiallogo.png" alt="Email Icon" className="w-full h-auto object-contain" draggable={false} />
          </div>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            // Exact verbatim spelling from Reference Image 2
            placeholder="Email Adress"
            required
            className="w-full bg-transparent border-0 outline-none text-[#753B2A] placeholder-[#8B5E52] text-sm sm:text-base font-sans"
          />
        </div>

        {/* Password Input Field */}
        <div className="learnity-input-wrapper px-3.5 py-2.5 flex items-center gap-3">
          <div className="w-7 h-7 shrink-0 flex items-center justify-center select-none">
            <img src="/password.png" alt="Password Icon" className="w-full h-auto object-contain" draggable={false} />
          </div>

          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
            className="w-full bg-transparent border-0 outline-none text-[#753B2A] placeholder-[#8B5E52] text-sm sm:text-base font-sans"
          />

          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="w-7 h-7 shrink-0 flex items-center justify-center hover:opacity-80 transition-opacity cursor-pointer bg-transparent border-0 p-0"
            title={showPassword ? "Hide password" : "Show password"}
          >
            <img
              src={showPassword ? "/passwordunhide.png" : "/passwordhide.png"}
              alt={showPassword ? "Hide password" : "Show password"}
              className="w-full h-auto object-contain"
              draggable={false}
            />
          </button>
        </div>

        {/* Log In Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="learnity-pill-btn w-full py-3 mt-1 text-xl sm:text-[22px] font-bold"
        >
          {isLoading ? "Logging In..." : "Log In"}
        </button>

        {/* Divider / Prompt */}
        <div className="text-center font-tagline text-[#753B2A] text-xs sm:text-sm my-0.5">
          Don’t have an account?
        </div>

        {/* Sign Up Button*/}
        <button
          type="button"
          onClick={onSwitchToSignup}
          className="learnity-pill-btn w-full py-3 text-xl sm:text-[22px] font-bold"
        >
          Sign Up
        </button>
      </form>
    </div>
  );
}
