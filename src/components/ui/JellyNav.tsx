"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";

export interface JellyNavItem {
  href: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

interface JellyNavProps {
  items: JellyNavItem[];
  activeHref: string;
  ariaLabel: string;
  orientation: "vertical" | "horizontal";
  collapsed?: boolean;
  compact?: boolean;
  className?: string;
}

function replayNavSquish(el: HTMLElement | null, vertical: boolean) {
  if (!el) return;
  const cls = vertical ? "jelly-pill-squish-y" : "jelly-pill-squish";
  el.classList.remove("jelly-pill-squish", "jelly-pill-squish-y");
  void el.offsetWidth;
  el.classList.add(cls);
}

export default function JellyNav({
  items,
  activeHref,
  ariaLabel,
  orientation,
  collapsed = false,
  compact = false,
  className = "",
}: JellyNavProps) {
  const containerRef = useRef<HTMLElement>(null);
  const innerPillRef = useRef<HTMLSpanElement>(null);
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const hasMeasuredRef = useRef(false);
  const prevHrefRef = useRef<string>(activeHref);

  const [optimisticHref, setOptimisticHref] = useState<string>(activeHref);

  useEffect(() => {
    setOptimisticHref(activeHref);
  }, [activeHref]);

  const [indicator, setIndicator] = useState<{
    offset: number;
    size: number;
    ready: boolean;
    animate: boolean;
  }>({ offset: 0, size: 0, ready: false, animate: false });

  useLayoutEffect(() => {
    const activeIndex = items.findIndex((item) => item.href === optimisticHref);
    const activeLink = linkRefs.current[activeIndex];
    if (!activeLink) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      prevHrefRef.current = optimisticHref;
      return;
    }

    const changed = prevHrefRef.current !== optimisticHref;
    prevHrefRef.current = optimisticHref;

    const measure = () => {
      const shouldAnimate = hasMeasuredRef.current;
      hasMeasuredRef.current = true;
      if (orientation === "vertical") {
        setIndicator({
          offset: activeLink.offsetTop,
          size: activeLink.offsetHeight,
          ready: true,
          animate: shouldAnimate,
        });
      } else {
        setIndicator({
          offset: activeLink.offsetLeft,
          size: activeLink.offsetWidth,
          ready: true,
          animate: shouldAnimate,
        });
      }
    };

    measure();
    if (changed) {
      replayNavSquish(innerPillRef.current, orientation === "vertical");
    }

    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    observer.observe(activeLink);
    return () => observer.disconnect();
  }, [items, optimisticHref, orientation, collapsed, compact]);

  const isVertical = orientation === "vertical";

  const containerLayout = isVertical
    ? "relative space-y-1"
    : compact
      ? "relative grid grid-cols-5"
      : "relative inline-flex gap-1.5";

  return (
    <nav
      ref={containerRef}
      aria-label={ariaLabel}
      className={`${containerLayout} ${className}`}
    >
      {indicator.ready && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute ${
            indicator.animate ? "jelly-pill-track" : ""
          } ${isVertical ? "inset-x-0 top-0" : "inset-y-0 left-0"}`}
          style={
            isVertical
              ? {
                  height: indicator.size,
                  transform: `translate3d(0, ${indicator.offset}px, 0)`,
                }
              : {
                  width: indicator.size,
                  transform: `translate3d(${indicator.offset}px, 0, 0)`,
                }
          }
        >
          <span
            ref={innerPillRef}
            className="lg-liquid-pill block h-full w-full rounded-full"
          />
        </span>
      )}

      {items.map((item, idx) => {
        const Icon = item.icon;
        const active = item.href === optimisticHref;

        const itemClass = isVertical
          ? `lg-jelly-btn relative z-10 flex min-h-[42px] items-center rounded-full text-[13px] transition-colors duration-150 ${
              collapsed ? "justify-center px-0" : "gap-3 px-3.5"
            } ${
              active
                ? "font-semibold text-[var(--lg-front-btn-text)]"
                : "font-medium text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-2)]/60 hover:text-[var(--lg-text-primary)]"
            }`
          : compact
            ? `lg-jelly-btn relative z-10 flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-colors duration-150 ${
                active
                  ? "text-[var(--lg-front-btn-text)]"
                  : "text-[var(--lg-text-primary)]"
              }`
            : `lg-jelly-btn relative z-10 inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                active
                  ? "text-[var(--lg-front-btn-text)]"
                  : "text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]"
              }`;

        return (
          <Link
            key={item.href}
            ref={(el) => {
              linkRefs.current[idx] = el;
            }}
            href={item.href}
            prefetch={true}
            title={isVertical && collapsed ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur();
              setOptimisticHref(item.href);
            }}
            className={itemClass}
          >
            <Icon
              className={
                compact
                  ? `h-4 w-4 ${active ? "text-[var(--lg-nav-active-icon)]" : ""}`
                  : isVertical
                    ? `h-4 w-4 shrink-0 ${active ? "text-[var(--lg-nav-active-icon)]" : ""}`
                    : `h-3.5 w-3.5 shrink-0 ${active ? "text-[var(--lg-nav-active-icon)]" : ""}`
              }
              aria-hidden={true}
            />
            {isVertical ? (
              !collapsed && <span className="truncate">{item.label}</span>
            ) : compact ? (
              <span>{item.shortLabel ?? item.label}</span>
            ) : (
              <span>{item.label}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
