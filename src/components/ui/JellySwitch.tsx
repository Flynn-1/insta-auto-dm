"use client";

import React, { useRef } from "react";

interface JellySwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: React.ReactNode;
  ariaLabel?: string;
  size?: "sm" | "md";
  variant?: "light" | "dark";
  labelPosition?: "left" | "right";
  disabled?: boolean;
  className?: string;
}

export default function JellySwitch({
  checked,
  onChange,
  label,
  ariaLabel,
  size = "md",
  variant = "light",
  labelPosition = "right",
  disabled = false,
  className = "",
}: JellySwitchProps) {
  const thumbInnerRef = useRef<HTMLSpanElement>(null);
  const isSm = size === "sm";

  const trackSize = isSm ? "h-6 w-11 p-[3px]" : "h-7 w-12 p-[3px]";
  const thumbSize = isSm ? "h-[18px] w-[18px]" : "h-[22px] w-[22px]";

  const trackColor =
    variant === "dark"
      ? checked
        ? "bg-[#79ff72] ring-1 ring-inset ring-[#79ff72]"
        : "bg-white/25 ring-1 ring-inset ring-white/20 group-hover:bg-white/35"
      : checked
        ? "bg-[#79ff72] ring-1 ring-inset ring-[#0f0f0f]/25"
        : "bg-[#d4d4d8] ring-1 ring-inset ring-[#0f0f0f]/15 group-hover:bg-[#c4c4cc]";

  const thumbColor = checked
    ? "bg-[#0f0f0f] shadow-[0_1px_2px_rgba(0,0,0,0.25)]"
    : "bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22)]";

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.detail > 0) e.currentTarget.blur();
    const el = thumbInnerRef.current;
    if (el) {
      el.classList.remove("jelly-thumb-squish");
      void el.offsetWidth;
      el.classList.add("jelly-thumb-squish");
    }
    onChange(!checked);
  };

  const trackEl = (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-150 ${trackSize} ${trackColor}`}
    >
      <span
        className={`pointer-events-none block transition-transform duration-[230ms] ease-[cubic-bezier(0.34,1.32,0.64,1)] ${thumbSize} ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      >
        <span
          ref={thumbInnerRef}
          className={`block h-full w-full rounded-full ${thumbColor}`}
        />
      </span>
    </span>
  );

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={!label ? ariaLabel : undefined}
      disabled={disabled}
      onClick={handleToggle}
      className={`group inline-flex min-h-[44px] items-center gap-3 text-left text-xs font-semibold disabled:opacity-50 ${
        variant === "dark" ? "text-white" : "text-[var(--lg-text-primary)]"
      } ${labelPosition === "left" ? "w-full justify-between" : ""} ${className}`}
    >
      {label && labelPosition === "left" && (
        <span className="min-w-0">{label}</span>
      )}
      {trackEl}
      {label && labelPosition === "right" && (
        <span className="min-w-0">{label}</span>
      )}
    </button>
  );
}
