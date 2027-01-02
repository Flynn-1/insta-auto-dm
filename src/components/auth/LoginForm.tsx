"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import JellyTabs from "@/components/ui/JellyTabs";
import { authClient } from "@/lib/authClient";

type AuthMode = "login" | "register" | "forgot" | "verify-otp" | "two-factor";
type TwoFactorMethod = "totp" | "otp" | "backup";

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
  const [otpCode, setOtpCode] = useState("");
  const [twoFactorMethod, setTwoFactorMethod] = useState<TwoFactorMethod>("totp");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [enteringDemo, setEnteringDemo] = useState(false);

  const errorId = "auth-form-error";

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    if (next !== "verify-otp" && next !== "two-factor") {
      setOtpCode("");
    }
  };

  const handleResendVerificationOtp = async () => {
    if (!email.trim()) return;
    setResending(true);
    setError(null);
    try {
      const { error: sendErr } = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim().toLowerCase(),
        type: "email-verification",
      });
      if (sendErr) {
        setError(sendErr.message || "Could not resend verification code.");
        return;
      }
      setNotice("A fresh 6-digit verification code was sent to your email.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const handleSendTwoFactorEmailOtp = async () => {
    setResending(true);
    setError(null);
    try {
      const { error: sendErr } = await authClient.twoFactor.sendOtp();
      if (sendErr) {
        setError(sendErr.message || "Could not send 2FA email code.");
        return;
      }
      setTwoFactorMethod("otp");
      setOtpCode("");
      setNotice("We sent a 6-digit security code to your email.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setResending(false);
    }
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

    if (mode === "verify-otp") {
      const code = otpCode.replace(/\D/g, "").slice(0, 6);
      if (code.length !== 6) {
        setError("Enter the 6-digit code sent to your email.");
        return;
      }
      setSubmitting(true);
      try {
        const { error: verifyErr } = await authClient.emailOtp.verifyEmail({
          email: email.trim().toLowerCase(),
          otp: code,
        });
        if (verifyErr) {
          setError(verifyErr.message || "Invalid or expired verification code.");
          return;
        }
        setNotice("Email verified! You can now log in.");
        setOtpCode("");
        setMode("login");
      } catch {
        setError("Network error. Please try again.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === "two-factor") {
      const cleaned = otpCode.trim();
      if (!cleaned) {
        setError("Enter your verification code.");
        return;
      }
      setSubmitting(true);
      try {
        const result =
          twoFactorMethod === "backup"
            ? await authClient.twoFactor.verifyBackupCode({ code: cleaned })
            : twoFactorMethod === "otp"
              ? await authClient.twoFactor.verifyOtp({ code: cleaned })
              : await authClient.twoFactor.verifyTotp({ code: cleaned });

        if (result.error) {
          setError(result.error.message || "Invalid security code.");
          return;
        }
        router.push(redirectTo);
        router.refresh();
      } catch {
        setError("Network error. Please try again.");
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
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === "register") {
        const { error: signUpErr } = await authClient.signUp.email({
          name: name.trim(),
          email: normalizedEmail,
          password,
        });
        if (signUpErr) {
          const msg = signUpErr.message || "Could not create account.";
          if (
            signUpErr.code === "USER_ALREADY_EXISTS" ||
            /already exists/i.test(msg)
          ) {
            setEmail(normalizedEmail);
            setOtpCode("");
            setMode("login");
            setNotice(
              "An account with this email already exists. Please log in below."
            );
            return;
          }
          setError(msg);
          return;
        }
        // Explicitly send the 6-digit OTP so Hostinger doesn't drop unawaited signup hooks.
        const { error: otpSendErr } =
          await authClient.emailOtp.sendVerificationOtp({
            email: normalizedEmail,
            type: "email-verification",
          });
        setEmail(normalizedEmail);
        setOtpCode("");
        setMode("verify-otp");
        if (otpSendErr) {
          setError(
            otpSendErr.message ||
              "Account created, but we couldn't send the code. Tap Resend code."
          );
        } else {
          setNotice("We sent a 6-digit verification code to your email.");
        }
        return;
      }

      const { data, error: signInErr } = await authClient.signIn.email({
        email: normalizedEmail,
        password,
      });

      if (signInErr) {
        const msg = signInErr.message || "Invalid email or password";
        if (
          signInErr.code === "EMAIL_NOT_VERIFIED" ||
          /not verified/i.test(msg)
        ) {
          await authClient.emailOtp
            .sendVerificationOtp({
              email: email.trim(),
              type: "email-verification",
            })
            .catch(() => null);
          setOtpCode("");
          setMode("verify-otp");
          setNotice("Please verify your email — we sent a fresh 6-digit code.");
          return;
        }
        setError(msg);
        return;
      }

      if (
        data &&
        typeof data === "object" &&
        "twoFactorRedirect" in data &&
        (data as { twoFactorRedirect?: boolean }).twoFactorRedirect
      ) {
        setOtpCode("");
        setTwoFactorMethod("totp");
        setMode("two-factor");
        setNotice("Enter the 6-digit code from your authenticator app.");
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
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Unable to open demo workspace.");
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setEnteringDemo(false);
    }
  };

  const heading =
    mode === "login"
      ? "Welcome back"
      : mode === "forgot"
        ? "Reset your password"
        : mode === "verify-otp"
          ? "Verify your email"
          : mode === "two-factor"
            ? "Two-factor check"
            : "Create your free account";

  const subtitle =
    mode === "login"
      ? "Sign in to manage your Instagram automations and inbox."
      : mode === "forgot"
        ? "Enter your account email and we'll send a secure reset link."
        : mode === "verify-otp"
          ? `Enter the 6-digit code we sent to ${email || "your inbox"}.`
          : mode === "two-factor"
            ? "Confirm your identity to finish signing in."
            : "Start automating comments, Story replies, and DMs in minutes.";

  return (
    <div className="rounded-[28px] border border-[#0f0f0f]/12 bg-white p-5 shadow-[0_24px_60px_rgba(15,15,15,0.08)] sm:p-8">
      <div className="mb-5 sm:mb-6">
        <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#0f0f0f] sm:text-3xl">
          {heading}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#525252]">
          {subtitle}
        </p>
      </div>

      {(mode === "login" || mode === "register") && (
        <JellyTabs
          ariaLabel="Authentication mode"
          value={mode}
          onChange={switchMode}
          fullWidth
          size="sm"
          variant="editorial"
          className="mb-4 sm:mb-5"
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

        {(mode === "login" || mode === "register" || mode === "forgot") && (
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
        )}

        {(mode === "login" || mode === "register") && (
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

        {(mode === "verify-otp" || mode === "two-factor") && (
          <div>
            <label
              htmlFor="auth-otp"
              className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#444444]"
            >
              {mode === "verify-otp" ? (
                <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {mode === "two-factor" && twoFactorMethod === "backup"
                  ? "Backup code"
                  : "6-digit code"}
              </span>
            </label>
            <input
              id="auth-otp"
              name="otp"
              type="text"
              inputMode={twoFactorMethod === "backup" ? "text" : "numeric"}
              autoComplete="one-time-code"
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder={
                mode === "two-factor" && twoFactorMethod === "backup"
                  ? "Enter backup code"
                  : "000000"
              }
              className="h-12 w-full rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] px-4 text-center font-mono text-lg font-bold tracking-[0.25em] text-[#0f0f0f] placeholder:tracking-[0.2em] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
            />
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
                  : mode === "verify-otp"
                    ? "Verifying..."
                    : mode === "two-factor"
                      ? "Checking code..."
                      : "Creating account..."}
            </>
          ) : (
            <>
              {mode === "login"
                ? "Log In"
                : mode === "forgot"
                  ? "Send Reset Link"
                  : mode === "verify-otp"
                    ? "Verify Email"
                    : mode === "two-factor"
                      ? "Verify & Sign In"
                      : "Get Started Free"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>

        {mode === "verify-otp" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={resending}
              onClick={handleResendVerificationOtp}
              className="min-h-[40px] font-mono text-xs font-semibold text-[#0f0f0f] underline underline-offset-4 disabled:opacity-60"
            >
              {resending ? "Sending..." : "Resend code"}
            </button>
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="min-h-[40px] font-mono text-xs font-semibold text-[#525252] hover:text-[#0f0f0f]"
            >
              Back to log in
            </button>
          </div>
        )}

        {mode === "two-factor" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-xs">
            {twoFactorMethod !== "otp" ? (
              <button
                type="button"
                disabled={resending}
                onClick={handleSendTwoFactorEmailOtp}
                className="min-h-[40px] font-semibold text-[#0f0f0f] underline underline-offset-4 disabled:opacity-60"
              >
                {resending ? "Sending..." : "Email me a code"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTwoFactorMethod("totp");
                  setOtpCode("");
                  setError(null);
                }}
                className="min-h-[40px] font-semibold text-[#0f0f0f] underline underline-offset-4"
              >
                Use authenticator app
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTwoFactorMethod(
                  twoFactorMethod === "backup" ? "totp" : "backup"
                );
                setOtpCode("");
                setError(null);
              }}
              className="min-h-[40px] font-semibold text-[#525252] hover:text-[#0f0f0f]"
            >
              {twoFactorMethod === "backup"
                ? "Use 6-digit code"
                : "Use backup code"}
            </button>
          </div>
        )}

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

      {demoEnabled && (mode === "login" || mode === "register") && (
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
