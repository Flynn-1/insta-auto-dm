"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
} from "lucide-react";
import JellyTabs from "@/components/ui/JellyTabs";

type AuthMode = "login" | "register" | "forgot";

export default function LoginForm({
  demoEnabled = false,
  redirectTo = "/dashboard",
}: {
  demoEnabled?: boolean;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [enteringDemo, setEnteringDemo] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "forgot") {
      if (!email.trim()) {
        setError("Enter a valid email address.");
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error || "Something went wrong. Please try again.");
          return;
        }
        setNotice(
          data.message ||
            "If an account exists for that email, we've sent a password reset link. It expires in 15 minutes."
        );
      } catch {
        setError("Network error. Check your connection and try again.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === "register" && !name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (mode === "register" && password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoMode = async () => {
    setError(null);
    setEnteringDemo(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Demo mode is currently unavailable.");
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Network error while starting demo mode.");
    } finally {
      setEnteringDemo(false);
    }
  };

  const errorId = "auth-form-error";

  return (
    <div className="rounded-[28px] border border-[#0f0f0f]/12 bg-white p-5 text-[#0f0f0f] shadow-[0_20px_50px_rgba(15,15,15,0.08)] sm:p-8">
      <div className="mb-4 min-h-[80px] sm:mb-6 sm:min-h-[84px]">
        <h2 className="heading-balance whitespace-nowrap font-display text-2xl font-bold leading-tight tracking-[-0.025em] text-[#0f0f0f] sm:text-[28px]">
          {mode === "login"
            ? "Welcome back"
            : mode === "forgot"
              ? "Reset your password"
              : "Create your free account"}
        </h2>
        <p className="mt-1.5 min-h-[36px] text-xs text-[#525252] sm:min-h-[40px] sm:text-sm">
          {mode === "login"
            ? "Sign in to manage your Instagram automations and inbox."
            : mode === "forgot"
              ? "Enter your email and we'll send a reset link that expires in 15 minutes."
              : "Start automating comments, Story replies, and DMs in minutes."}
        </p>
      </div>

      {mode !== "forgot" && (
        <JellyTabs<"login" | "register">
          ariaLabel="Authentication mode"
          value={mode}
          onChange={switchMode}
          fullWidth
          size="sm"
          variant="editorial"
          className="mb-4 sm:mb-6"
          items={[
            { value: "login", label: "Log in" },
            { value: "register", label: "Sign up free" },
          ]}
        />
      )}

      <div className="mb-3 min-h-[44px] sm:mb-4">
        {notice ? (
          <div
            role="status"
            className="rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-xs font-medium text-[#166534] sm:text-sm"
          >
            {notice}
          </div>
        ) : error ? (
          <div
            id={errorId}
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs font-medium text-[#991b1b] sm:text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4">
        {mode === "register" && (
          <div>
            <label
              htmlFor="auth-name"
              className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#444444]"
            >
              Full name
            </label>
            <input
              id="auth-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(error && !name.trim())}
              aria-describedby={error ? errorId : undefined}
              placeholder="Alex Rivera"
              className="h-11 w-full rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] px-4 text-base text-[#0f0f0f] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#444444]"
          >
            Email address
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            placeholder="you@brand.com"
            className="h-11 w-full rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] px-4 text-base text-[#0f0f0f] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        {mode !== "forgot" && (
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="auth-password"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#444444]"
              >
                Password
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="font-mono text-[11px] font-semibold text-[#525252] underline-offset-2 transition hover:text-[#0f0f0f] hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={mode === "register" ? 8 : 1}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                placeholder={
                  mode === "login" ? "Enter your password" : "Minimum 8 characters"
                }
                className="h-11 w-full rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] pl-4 pr-12 text-base text-[#0f0f0f] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex h-11 w-11 items-center justify-center rounded-full text-[#525252] transition-colors hover:text-[#0f0f0f]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || enteringDemo}
          className="kinetic-cta mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#0f0f0f] px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-white transition-colors hover:bg-[#fa0cf7] hover:text-[#0f0f0f] disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {mode === "login"
                ? "Logging in..."
                : mode === "forgot"
                  ? "Sending reset link..."
                  : "Creating account..."}
            </>
          ) : (
            <>
              {mode === "login"
                ? "Log In"
                : mode === "forgot"
                  ? "Send Reset Link"
                  : "Get Started Free"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>

        {mode === "forgot" && (
          <button
            type="button"
            onClick={() => switchMode("login")}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full font-mono text-xs font-semibold text-[#525252] transition hover:text-[#0f0f0f]"
          >
            Back to log in
          </button>
        )}
      </form>

      {demoEnabled && (
        <>
          <div className="my-4 flex items-center gap-3 font-mono text-[11px] uppercase text-[#737373] sm:my-5">
            <span className="h-px flex-1 bg-[#0f0f0f]/12" aria-hidden="true" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#0f0f0f]/12" aria-hidden="true" />
          </div>

          <button
            type="button"
            onClick={handleDemoMode}
            disabled={enteringDemo || submitting}
            className="kinetic-cta inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#fff100] px-4 font-mono text-xs font-bold uppercase tracking-[0.03em] text-[#0f0f0f] transition-colors hover:bg-[#f2e200] disabled:opacity-60"
          >
            {enteringDemo ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Opening Live Demo...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Try Instant Interactive Demo
              </>
            )}
          </button>
          <p className="mt-2 text-center text-xs text-[#666666]">
            Test sample Reels, templates, and live phone previews with 1 click.
          </p>
        </>
      )}
    </div>
  );
}
