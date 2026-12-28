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
    <div className="hairline card-shadow rounded-2xl bg-surface p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="heading-balance font-display text-3xl font-semibold leading-tight tracking-[-0.02em] text-ink">
          {mode === "login" ? "Sign in to Studio" : "Create your studio"}
        </h2>
        <p className="mt-1.5 text-sm text-muted">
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
        variant="light"
        className="mb-6"
        items={[
          { value: "login", label: "Sign in" },
          { value: "register", label: "Create account" },
        ]}
      />

      {error && (
        <div
          id={errorId}
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {mode === "register" && (
          <div>
            <label
              htmlFor="auth-name"
              className="mb-1.5 block text-sm font-medium text-ink"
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
              placeholder="Smit Mandaliya"
              className="hairline h-11 w-full rounded-[10px] bg-surface px-3.5 text-sm text-ink placeholder:text-stone-400 focus:border-cobalt"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1.5 block text-sm font-medium text-ink"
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
            className="hairline h-11 w-full rounded-[10px] bg-surface px-3.5 text-sm text-ink placeholder:text-stone-400 focus:border-cobalt"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="mb-1.5 block text-sm font-medium text-ink"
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
              className="hairline h-11 w-full rounded-[10px] bg-surface pl-3.5 pr-12 text-sm text-ink placeholder:text-stone-400 focus:border-cobalt"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-[10px] text-muted transition hover:text-ink"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {mode === "register" && (
            <p className="mt-1.5 text-xs text-muted">
              At least 8 characters. Hashed with scrypt before saving.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || enteringDemo}
          className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-cobalt px-5 text-sm font-semibold text-white transition hover:bg-cobalt-hover active:scale-[0.98] disabled:opacity-60"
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

      <div className="my-5 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-black/[0.09]" aria-hidden="true" />
        <span>or</span>
        <span className="h-px flex-1 bg-black/[0.09]" aria-hidden="true" />
      </div>

      <button
        type="button"
        onClick={handleDemoMode}
        disabled={enteringDemo || submitting}
        className="hairline inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-rail px-4 text-sm font-semibold text-ink transition hover:bg-surface-hover active:scale-[0.98] disabled:opacity-60"
      >
        {enteringDemo ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Opening Demo Mode...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4 text-cobalt" aria-hidden="true" />
            Continue in Demo Mode
          </>
        )}
      </button>
      <p className="mt-2 text-center text-xs text-muted">
        Explore sample Reels, rules, and simulator without MySQL.
      </p>
    </div>
  );
}
