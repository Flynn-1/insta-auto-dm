"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";

type AuthMode = "login" | "register";

export default function LoginForm({
  demoEnabled = false,
}: {
  demoEnabled?: boolean;
}) {
  const router = useRouter();
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [enteringDemo, setEnteringDemo] = useState(false);

  const handleDemoEnter = async () => {
    setError(null);
    setEnteringDemo(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Demo mode is unavailable.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while starting demo mode.");
    } finally {
      setEnteringDemo(false);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    // Defer focus until after the target field enters the active tab order
    window.requestAnimationFrame(() => {
      if (next === "register") {
        nameInputRef.current?.focus({ preventScroll: true });
      } else {
        emailInputRef.current?.focus({ preventScroll: true });
      }
    });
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

      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const errorId = "auth-form-error";

  return (
    <div className="flex min-h-[430px] flex-col justify-start">
      <div key={mode} className="animate-auth-fade mb-7">
        <h1 className="heading-balance text-2xl font-semibold tracking-[-0.025em] text-ink sm:text-[28px]">
          {mode === "login" ? "Sign in" : "Create your account"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {mode === "login"
            ? "Welcome back. Enter your details to continue."
            : "Start automating your Instagram replies in minutes."}
        </p>
      </div>

      {error && (
        <div
          id={errorId}
          role="alert"
          className="animate-auth-fade mb-5 flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {/* Keep mounted for smooth grid-row accordion glide without vertical snap */}
        <div
          aria-hidden={mode !== "register"}
          className={`grid transition-[grid-template-rows,opacity,margin] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mode === "register"
              ? "mb-4 grid-rows-[1fr] opacity-100"
              : "pointer-events-none mb-0 grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="-m-1 overflow-hidden p-1">
            <div
              className={`transition-transform duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                mode === "register" ? "translate-y-0" : "-translate-y-1.5"
              }`}
            >
              <label
                htmlFor="auth-name"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Full name
              </label>
              <input
                ref={nameInputRef}
                id="auth-name"
                name="name"
                type="text"
                required={mode === "register"}
                tabIndex={mode === "register" ? 0 : -1}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(error && mode === "register" && !name.trim())}
                aria-describedby={error && mode === "register" ? errorId : undefined}
                placeholder="Alex Rivera"
                className="hairline-border h-11 w-full rounded-lg bg-surface px-3.5 text-base text-ink placeholder:text-[#6B7280] transition-[border-color,box-shadow] duration-150 sm:text-sm"
              />
            </div>
          </div>
        </div>

        <div className="mb-4">
          <label
            htmlFor="auth-email"
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Email
          </label>
          <input
            ref={emailInputRef}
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
            className="hairline-border h-11 w-full rounded-lg bg-surface px-3.5 text-base text-ink placeholder:text-[#6B7280] transition-[border-color,box-shadow] duration-150 sm:text-sm"
          />
        </div>

        <div className="mb-4">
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
              className="hairline-border h-11 w-full rounded-lg bg-surface pl-3.5 pr-12 text-base text-ink placeholder:text-[#6B7280] transition-[border-color,box-shadow] duration-150 sm:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted transition hover:text-ink"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || enteringDemo}
          className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#111827] px-5 text-sm font-semibold text-white transition duration-150 hover:bg-[#1F2937] active:scale-[0.97] disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {mode === "login" ? "Signing in..." : "Creating account..."}
            </>
          ) : mode === "login" ? (
            "Sign in"
          ) : (
            "Create account"
          )}
        </button>

        {demoEnabled && (
          <button
            type="button"
            disabled={submitting || enteringDemo}
            onClick={handleDemoEnter}
            className="hairline-border mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-surface px-5 text-sm font-medium text-ink transition duration-150 hover:bg-canvas active:scale-[0.97] disabled:opacity-60"
          >
            {enteringDemo ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Opening preview...
              </>
            ) : (
              "Preview dashboard (Demo mode)"
            )}
          </button>
        )}
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        {mode === "login" ? (
          <>
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={() => switchMode("register")}
              className="inline-flex min-h-[44px] items-center px-1 font-semibold text-[#1D4ED8] underline-offset-4 transition-colors hover:underline"
            >
              Sign up
            </button>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="inline-flex min-h-[44px] items-center px-1 font-semibold text-[#1D4ED8] underline-offset-4 transition-colors hover:underline"
            >
              Sign in
            </button>
          </>
        )}
      </p>
    </div>
  );
}
