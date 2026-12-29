"use client";

import React, { useLayoutEffect, useRef, useState } from "react";

export interface JellyTabItem<T extends string | number> {
  value: T;
  label: React.ReactNode;
}

interface JellyTabsProps<T extends string | number> {
  items: JellyTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  fullWidth?: boolean;
  size?: "sm" | "md";
  variant?: "light" | "cobalt" | "ink";
  className?: string;
}

export default function JellyTabs<T extends string | number>({
  items,
  value,
  onChange,
  ariaLabel,
  fullWidth = false,
  size = "md",
  variant = "light",
  className = "",
}: JellyTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const prevValueRef = useRef<T>(value);

  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });
  const [bounceKey, setBounceKey] = useState(0);

  useLayoutEffect(() => {
    const activeIndex = items.findIndex((item) => item.value === value);
    const activeBtn = btnRefs.current[activeIndex];
    if (!activeBtn) return;

    const measure = () => {
      setIndicator({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
        ready: true,
      });
    };

    measure();

    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      setBounceKey((k) => k + 1);
    }

    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    observer.observe(activeBtn);
    return () => observer.disconnect();
  }, [items, value]);

  const pillClass =
    variant === "cobalt"
      ? "lg-liquid-pill jelly-pill-gloss"
      : variant === "ink"
        ? "bg-[var(--lg-text-primary)] jelly-pill-gloss"
        : "lg-liquid-pill jelly-pill-gloss";

  const activeTextClass =
    variant === "cobalt"
      ? "text-[var(--lg-front-btn-text)]"
      : variant === "ink"
        ? "text-[var(--lg-surface)]"
        : "text-[var(--lg-front-btn-text)]";

  const heightClass =
    size === "sm"
      ? "min-h-[38px] px-3 text-xs"
      : "min-h-[44px] px-3.5 text-sm";

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] p-1 shadow-[inset_0_1px_0_var(--lg-gloss-rim)] ${
        fullWidth
          ? "grid"
          : className.includes("flex-nowrap")
            ? "inline-flex gap-0.5"
            : "inline-flex flex-wrap gap-0.5"
      } ${className}`}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {/* Shared sliding active pill translated via transform only */}
      {indicator.ready && (
        <span
          aria-hidden="true"
          className="jelly-pill-track pointer-events-none absolute inset-y-1 left-0"
          style={{
            width: indicator.width,
            transform: `translate3d(${indicator.left}px, 0, 0)`,
          }}
        >
          <span
            key={bounceKey}
            className={`block h-full w-full rounded-full ${pillClass} ${
              bounceKey > 0 ? "jelly-pill-squish" : ""
            }`}
          />
        </span>
      )}

      {items.map((item, idx) => {
        const active = item.value === value;
        return (
          <button
            key={String(item.value)}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur();
              onChange(item.value);
            }}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors ${heightClass} ${
              active
                ? activeTextClass
                : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
