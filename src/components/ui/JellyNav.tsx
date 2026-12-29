"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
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
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const prevActiveRef = useRef<string>(activeHref);

  const [indicator, setIndicator] = useState<{
    offset: number;
    size: number;
    ready: boolean;
  }>({ offset: 0, size: 0, ready: false });
  const [bounceKey, setBounceKey] = useState(0);

  useLayoutEffect(() => {
    const activeIndex = items.findIndex((item) => item.href === activeHref);
    const activeLink = linkRefs.current[activeIndex];
    if (!activeLink) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      prevActiveRef.current = activeHref;
      return;
    }

    const measure = () => {
      if (orientation === "vertical") {
        setIndicator({
          offset: activeLink.offsetTop,
          size: activeLink.offsetHeight,
          ready: true,
        });
      } else {
        setIndicator({
          offset: activeLink.offsetLeft,
          size: activeLink.offsetWidth,
          ready: true,
        });
      }
    };

    measure();

    if (prevActiveRef.current !== activeHref) {
      prevActiveRef.current = activeHref;
      setBounceKey((k) => k + 1);
    }

    const observer = new ResizeObserver(measure);
    if (containerRef.current) observer.observe(containerRef.current);
    observer.observe(activeLink);
    return () => observer.disconnect();
  }, [items, activeHref, orientation, collapsed, compact]);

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
      {/* Shared sliding liquid pill translated via GPU transform only */}
      {indicator.ready && (
        <span
          aria-hidden="true"
          className={`jelly-pill-track pointer-events-none absolute ${
            isVertical ? "inset-x-0 top-0" : "inset-y-0 left-0"
          }`}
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
            key={bounceKey}
            className={`lg-liquid-pill jelly-pill-gloss block h-full w-full rounded-full ${
              bounceKey > 0
                ? isVertical
                  ? "jelly-pill-squish-y"
                  : "jelly-pill-squish"
                : ""
            }`}
          />
        </span>
      )}

      {items.map((item, idx) => {
        const Icon = item.icon;
        const active = item.href === activeHref;

        const itemClass = isVertical
          ? `lg-jelly-btn relative z-10 flex min-h-[42px] items-center rounded-full text-[13px] transition-colors ${
              collapsed ? "justify-center px-0" : "gap-3 px-3.5"
            } ${
              active
                ? "font-semibold text-[var(--lg-front-btn-text)]"
                : "font-medium text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-2)]/60 hover:text-[var(--lg-text-primary)]"
            }`
          : compact
            ? `lg-jelly-btn relative z-10 flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                active
                  ? "text-[var(--lg-accent-text)]"
                  : "text-[var(--lg-text-primary)]"
              }`
            : `lg-jelly-btn relative z-10 inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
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
            title={isVertical && collapsed ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            onClick={(e) => {
              if (e.detail > 0) e.currentTarget.blur();
            }}
            className={itemClass}
          >
            <Icon
              className={
                compact
                  ? "h-4 w-4"
                  : isVertical
                    ? `h-4 w-4 shrink-0 ${active ? "text-[var(--lg-accent-text)]" : ""}`
                    : "h-3.5 w-3.5 shrink-0"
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
