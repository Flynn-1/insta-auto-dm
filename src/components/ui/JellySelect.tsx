"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface JellySelectOption {
  value: string;
  label: string;
}

interface JellySelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: JellySelectOption[];
  placeholder?: string;
  disabled?: boolean;
  variant?: "light" | "dark";
  className?: string;
  triggerClassName?: string;
}

export default function JellySelect({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  disabled = false,
  variant = "light",
  className = "",
  triggerClassName = "",
}: JellySelectProps) {
  const autoId = useId();
  const triggerId = id || autoId;
  const listboxId = `${triggerId}-listbox`;

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value)
    )
  );

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const toggleOpen = () => {
    if (disabled || options.length === 0) return;
    if (!open) {
      const idx = options.findIndex((o) => o.value === value);
      setActiveIndex(idx >= 0 ? idx : 0);
    }
    setOpen((prev) => !prev);
  };

  const commit = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || options.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        const idx = options.findIndex((o) => o.value === value);
        setActiveIndex(idx >= 0 ? idx : 0);
        setOpen(true);
      } else {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        const idx = options.findIndex((o) => o.value === value);
        setActiveIndex(idx >= 0 ? idx : options.length - 1);
        setOpen(true);
      } else {
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      const target = options[activeIndex];
      if (target) commit(target.value);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-full border px-4 text-left font-medium transition-transform active:scale-[0.985] disabled:opacity-50 ${
          variant === "dark"
            ? "h-10 border-white/15 bg-[#232326] text-xs text-white hover:border-white/30 focus:border-[#fff100]"
            : "h-11 border-[var(--lg-glass-border)] bg-[var(--lg-surface)] text-sm text-[var(--lg-text-primary)] focus:border-[var(--lg-accent-fill)]"
        } ${triggerClassName}`}
      >
        <span className="truncate">{selected?.label || placeholder}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 opacity-70 transition-transform duration-200 ${
            open ? "rotate-180 opacity-100" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-labelledby={triggerId}
          className={`jelly-menu-panel no-scrollbar absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-64 overflow-y-auto rounded-2xl border p-1.5 ${
            variant === "dark"
              ? "border-white/15 bg-[#1c1c1f] text-white shadow-[0_20px_48px_rgba(0,0,0,0.65)]"
              : "border-[#0f0f0f]/15 bg-white text-[#0f0f0f] shadow-[0_18px_44px_rgba(15,15,15,0.16)]"
          }`}
        >
          {options.map((option, idx) => {
            const isSelected = option.value === value;
            const isActive = idx === activeIndex;
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => commit(option.value)}
                className={`flex min-h-[40px] cursor-pointer items-center justify-between gap-2 rounded-xl px-3 text-xs font-medium transition-colors sm:text-sm ${
                  isSelected
                    ? "bg-[#fff100] font-bold text-[#0f0f0f]"
                    : variant === "dark"
                      ? isActive
                        ? "bg-white/10 text-white"
                        : "text-white/90 hover:bg-white/10"
                      : isActive
                        ? "bg-[#f5f5f5] text-[#0f0f0f]"
                        : "text-[#0f0f0f] hover:bg-[#f5f5f5]"
                }`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && (
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
