"use client";

import React, { useState } from "react";

interface RegisterFormProps {
  onSuccess: (user: { id: string; name: string; email: string; role: string }) => void;
  onSwitchToLogin: () => void;
}

export default function RegisterForm({
  onSuccess,
  onSwitchToLogin,
}: RegisterFormProps) {
  const [role, setRole] = useState<"Student" | "Teacher">("Student");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim()) {
      setErrorMessage("Please enter your full name.");
      return;
    }

    if (!email.trim()) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          role,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Registration failed. Please check inputs.");
        return;
      }

      onSuccess(data.user);
    } catch {
      setErrorMessage("Network error occurred during registration. Please retry.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="learnity-card w-full max-w-[430px] p-7 sm:p-9 border border-[#FFE8E6]">
      {/* Verbatim Card Heading */}
      <h2 className="font-display text-[#753B2A] text-3xl sm:text-[36px] font-bold leading-tight mb-1">
        Create Your Account
      </h2>

      {/* Verbatim Card Subtitle */}
      <p className="font-tagline text-[#753B2A] text-xs sm:text-[13.5px] mb-5 tracking-tight">
        Join Learnity and be part of our learning community.
      </p>

      {/* Verbatim Role Selector Pills */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <button
          type="button"
          onClick={() => setRole("Student")}
          className={`learnity-pill-btn py-2 text-base sm:text-lg font-bold transition-all ${
            role === "Student"
              ? "bg-[#FFB8B4] text-[#753B2A] ring-2 ring-[#753B2A]/30 shadow-2xs"
              : "bg-[#FFEBE9] text-[#8B5E52] hover:bg-[#FFD8D4]"
          }`}
        >
          Student
        </button>

        <button
          type="button"
          onClick={() => setRole("Teacher")}
          className={`learnity-pill-btn py-2 text-base sm:text-lg font-bold transition-all ${
            role === "Teacher"
              ? "bg-[#FFB8B4] text-[#753B2A] ring-2 ring-[#753B2A]/30 shadow-2xs"
              : "bg-[#FFEBE9] text-[#8B5E52] hover:bg-[#FFD8D4]"
          }`}
        >
          Teacher
        </button>
      </div>

      {/* Inline Feedback Alerts */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-4 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-mono"
        >
          {errorMessage}
        </div>
      )}

      {/* Registration Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {/* Full Name Input Field */}
        <div className="learnity-input-wrapper px-3.5 py-2.5 flex items-center gap-3">
          <div className="w-7 h-7 shrink-0 flex items-center justify-center select-none">
            <img src="/User.png" alt="User Icon" className="w-full h-auto object-contain" draggable={false} />
          </div>

          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            // Exact verbatim spelling from Reference Image 3
            placeholder="Full Name"
            required
            className="w-full bg-transparent border-0 outline-none text-[#753B2A] placeholder-[#8B5E52] text-sm sm:text-base font-sans"
          />
        </div>

        {/* Email Address Input Field */}
        <div className="learnity-input-wrapper px-3.5 py-2.5 flex items-center gap-3">
          <div className="w-7 h-7 shrink-0 flex items-center justify-center select-none">
            <img src="/emiallogo.png" alt="Email Icon" className="w-full h-auto object-contain" draggable={false} />
          </div>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            // Exact verbatim spelling from Reference Image 3 ("Email Address")
            placeholder="Email Address"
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
            // Exact verbatim spelling from Reference Image 3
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

        {/* Sign Up Button (Verbatim) */}
        <button
          type="submit"
          disabled={isLoading}
          className="learnity-pill-btn w-full py-3 mt-1.5 text-xl sm:text-[22px] font-bold"
        >
          {isLoading ? "Creating Account..." : "Sign Up"}
        </button>

        {/* Switcher Text Link (Verbatim) */}
        <div className="text-center font-tagline text-[#753B2A] text-xs sm:text-sm mt-1">
          Already have an account?{" "}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-bold underline cursor-pointer hover:text-[#52291d] bg-transparent border-0 p-0"
          >
            Log In
          </button>
        </div>
      </form>
    </div>
  );
}
