"use client";

import React, {
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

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
  variant?: "light" | "cobalt" | "ink" | "editorial" | "dark";
  className?: string;
}

function replayCssAnimation(el: HTMLElement | null, cls: string) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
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
  const innerPillRef = useRef<HTMLSpanElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hasMeasuredRef = useRef(false);
  const prevOptimisticRef = useRef<T>(value);

  const [optimisticValue, setOptimisticValue] = useState<T>(value);

  useEffect(() => {
    setOptimisticValue(value);
  }, [value]);

  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animate: boolean;
  }>({ left: 0, width: 0, ready: false, animate: false });

  useLayoutEffect(() => {
    const activeIndex = items.findIndex(
      (item) => item.value === optimisticValue
    );
    const activeBtn = btnRefs.current[activeIndex];
    if (!activeBtn) return;

    const changed = prevOptimisticRef.current !== optimisticValue;
    prevOptimisticRef.current = optimisticValue;

    const measure = () => {
      const shouldAnimate = hasMeasuredRef.current;
      hasMeasuredRef.current = true;
      setIndicator({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
        ready: true,
        animate: shouldAnimate,
      });
    };

    measure();
    if (changed) {
      replayCssAnimation(innerPillRef.current, "jelly-pill-squish");
    }

    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    observer.observe(activeBtn);
    return () => observer.disconnect();
  }, [items, optimisticValue]);

  const selectTab = (next: T) => {
    if (next === optimisticValue && next === value) return;
    setOptimisticValue(next);
    startTransition(() => {
      onChange(next);
    });
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const nextIdx =
      e.key === "ArrowRight"
        ? (idx + 1) % items.length
        : (idx - 1 + items.length) % items.length;
    const target = items[nextIdx];
    if (target) {
      btnRefs.current[nextIdx]?.focus();
      selectTab(target.value);
    }
  };

  const trackClass =
    variant === "dark"
      ? "border-white/15 bg-white/10"
      : variant === "editorial"
        ? "border-[#0f0f0f]/12 bg-[#f5f5f5]"
        : "border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]";

  const pillClass =
    variant === "dark"
      ? "bg-[#fff100] shadow-sm"
      : variant === "editorial"
        ? "bg-[#0f0f0f] shadow-sm"
        : variant === "ink"
          ? "bg-[var(--lg-text-primary)] jelly-pill-gloss"
          : "lg-liquid-pill";

  const activeTextClass =
    variant === "dark"
      ? "text-[#0f0f0f]"
      : variant === "editorial"
        ? "text-white"
        : variant === "ink"
          ? "text-[var(--lg-surface)]"
          : "text-[var(--lg-front-btn-text)]";

  const inactiveTextClass =
    variant === "dark"
      ? "text-white/75 hover:text-white"
      : variant === "editorial"
        ? "text-[#404040] hover:text-[#0f0f0f]"
        : "text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]";

  const heightClass =
    size === "sm"
      ? "min-h-[40px] px-3.5 text-xs sm:min-h-[38px]"
      : "min-h-[44px] px-4 text-sm";

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative rounded-full border p-1 ${trackClass} ${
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
      {indicator.ready && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-1 left-0 ${
            indicator.animate ? "jelly-pill-track" : ""
          }`}
          style={{
            width: indicator.width,
            transform: `translate3d(${indicator.left}px, 0, 0)`,
          }}
        >
          <span
            ref={innerPillRef}
            className={`block h-full w-full rounded-full ${pillClass}`}
          />
        </span>
      )}

      {items.map((item, idx) => {
        const active = item.value === optimisticValue;
        return (
          <button
            key={String(item.value)}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            tabIndex={active ? 0 : -1}
            aria-selected={active}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur();
              selectTab(item.value);
            }}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors duration-150 ${heightClass} ${
              active ? activeTextClass : inactiveTextClass
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
