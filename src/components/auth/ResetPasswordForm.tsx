"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";

export default function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!token) {
    return (
      <div className="rounded-[28px] border border-[#0f0f0f]/12 bg-white p-6 text-[#0f0f0f] shadow-[0_20px_50px_rgba(15,15,15,0.08)] sm:p-8">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Invalid reset link
        </h1>
        <p className="mt-2 text-sm text-[#525252]">
          This password reset link is missing or incomplete. Please request a new one from the login page.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#0f0f0f] px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-white transition hover:bg-[#fa0cf7] hover:text-[#0f0f0f]"
        >
          Back to Log In
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to reset password. Please try again.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-[28px] border border-[#0f0f0f]/12 bg-white p-6 text-[#0f0f0f] shadow-[0_20px_50px_rgba(15,15,15,0.08)] sm:p-8">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#dcfce7] text-[#15803d]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">
          Password updated
        </h1>
        <p className="mt-2 text-sm text-[#525252]">
          Your password has been changed and the reset link has expired. You can now sign in with your new password.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0f0f0f] px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-white transition hover:bg-[#fa0cf7] hover:text-[#0f0f0f]"
        >
          Log In Now
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-[28px] border border-[#0f0f0f]/12 bg-white p-6 text-[#0f0f0f] shadow-[0_20px_50px_rgba(15,15,15,0.08)] sm:p-8">
      <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
        Choose a new password
      </h1>
      <p className="mt-1.5 text-sm text-[#525252]">
        Enter a new password of at least 8 characters. Reset links expire after 15 minutes.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm font-medium text-[#991b1b]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="new-password"
            className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#444444]"
          >
            New password
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="h-11 w-full rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] pl-4 pr-12 text-sm text-[#0f0f0f] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex h-11 w-11 items-center justify-center rounded-full text-[#525252] hover:text-[#0f0f0f]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="confirm-password"
            className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#444444]"
          >
            Confirm password
          </label>
          <input
            id="confirm-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter your new password"
            className="h-11 w-full rounded-full border border-[#0f0f0f]/15 bg-[#f5f5f5] px-4 text-sm text-[#0f0f0f] placeholder:text-[#737373] focus:border-[#0f0f0f] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="kinetic-cta inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0f0f0f] px-6 font-mono text-xs font-bold uppercase tracking-[0.04em] text-white transition hover:bg-[#fa0cf7] hover:text-[#0f0f0f] disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Updating...
            </>
          ) : (
            <>
              Update Password
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>

        <Link
          href="/login"
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full font-mono text-xs font-semibold text-[#525252] transition hover:text-[#0f0f0f]"
        >
          Back to log in
        </Link>
      </form>
    </div>
  );
}
