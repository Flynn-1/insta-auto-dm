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

type AuthMode = "login" | "register";

export default function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [enteringDemo, setEnteringDemo] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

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

      router.push("/dashboard");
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
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while starting demo mode.");
    } finally {
      setEnteringDemo(false);
    }
  };

  const errorId = "auth-form-error";

  return (
    <div className="lg-squircle lg-glass-sheet p-3.5 sm:p-8">
      <div className="mb-2.5 sm:mb-6">
        <h2 className="heading-balance font-display text-xl font-semibold leading-tight tracking-[-0.02em] text-[var(--lg-text-primary)] sm:text-3xl">
          {mode === "login" ? "Sign in to Studio" : "Create your studio"}
        </h2>
        <p className="mt-1 hidden text-xs text-[var(--lg-text-secondary)] [@media(min-height:700px)]:block sm:mt-1.5 sm:block sm:text-sm">
          {mode === "login"
            ? "Access your Reels, flows, and live DM activity."
            : "Set up an owner account for your self-hosted dashboard."}
        </p>
      </div>

      <JellyTabs<AuthMode>
        ariaLabel="Authentication mode"
        value={mode}
        onChange={switchMode}
        fullWidth
        size="sm"
        variant="light"
        className="mb-3 sm:mb-6"
        items={[
          { value: "login", label: "Sign in" },
          { value: "register", label: "Create account" },
        ]}
      />

      {error && (
        <div
          id={errorId}
          role="alert"
          className="mb-3 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[var(--lg-negative-bg)] px-3 py-2 text-xs text-[var(--lg-negative-text)] sm:mb-5 sm:gap-2.5 sm:px-3.5 sm:py-3 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-2.5 sm:space-y-4">
        {mode === "register" && (
          <div>
            <label
              htmlFor="auth-name"
              className="mb-0.5 block text-[11px] font-semibold text-[var(--lg-text-secondary)] sm:mb-1.5 sm:text-xs"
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
              className="h-9 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)] sm:h-11 sm:px-3.5 sm:text-sm"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-0.5 block text-[11px] font-semibold text-[var(--lg-text-secondary)] sm:mb-1.5 sm:text-xs"
          >
            Email address
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            required
            autoFocus
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            placeholder="you@yourdomain.com"
            className="h-9 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)] sm:h-11 sm:px-3.5 sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="mb-0.5 block text-[11px] font-semibold text-[var(--lg-text-secondary)] sm:mb-1.5 sm:text-xs"
          >
            Password
          </label>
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
              className="h-9 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] pl-3 pr-10 text-base text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-text)] sm:h-11 sm:pl-3.5 sm:pr-12 sm:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex w-9 items-center justify-center rounded-r-xl text-[var(--lg-text-muted)] transition-opacity hover:opacity-75 sm:w-11"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {mode === "register" && (
            <p className="mt-1 text-[11px] text-[var(--lg-text-muted)] sm:mt-1.5 sm:text-xs">
              Use at least 8 characters.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || enteringDemo}
          className="lg-prominent mt-1 inline-flex min-h-[40px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-semibold disabled:opacity-60 sm:mt-2 sm:min-h-[46px]"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {mode === "login" ? "Signing in..." : "Creating account..."}
            </>
          ) : (
            <>
              {mode === "login" ? "Sign in" : "Create account"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="my-2.5 flex items-center gap-3 text-xs text-[var(--lg-text-muted)] sm:my-5">
        <span className="h-px flex-1 bg-[var(--lg-glass-border)]" aria-hidden="true" />
        <span>or</span>
        <span className="h-px flex-1 bg-[var(--lg-glass-border)]" aria-hidden="true" />
      </div>

      <button
        type="button"
        onClick={handleDemoMode}
        disabled={enteringDemo || submitting}
        className="lg-jelly-btn inline-flex min-h-[38px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] transition-opacity hover:opacity-85 disabled:opacity-60 sm:min-h-[44px] sm:text-sm"
      >
        {enteringDemo ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Opening Demo Mode...
          </>
        ) : (
          <>
            <Sparkles
              className="h-4 w-4 text-[var(--lg-accent-text)]"
              aria-hidden="true"
            />
            Continue in Demo Mode
          </>
        )}
      </button>
      <p className="mt-1.5 hidden text-center text-[11px] text-[var(--lg-text-muted)] [@media(min-height:700px)]:block sm:mt-2 sm:block sm:text-xs">
        Explore sample Reels, rules, and simulator without MySQL.
      </p>
    </div>
  );
}
