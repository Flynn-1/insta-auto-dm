"use client";

import React from "react";

const LETTERS = ["c", "y", "l", "r", "c", "D", "M"];

export default function FooterBrandMotion() {
  return (
    <div
      aria-hidden="true"
      className="relative mt-6 flex flex-1 min-h-[96px] items-end justify-center overflow-hidden pb-3 pt-4 select-none sm:min-h-[120px] lg:min-h-[200px] lg:justify-end lg:overflow-visible lg:pb-4"
    >
      <div className="footer-jelly-wordmark flex items-baseline font-display text-[clamp(3.75rem,23vw,7.5rem)] font-bold leading-[1.02] tracking-[-0.055em] text-white/[0.14] lg:text-[clamp(4.5rem,9.5vw,10.5rem)]">
        {LETTERS.map((char, idx) => (
          <span
            key={idx}
            className="footer-jelly-letter inline-block origin-bottom transition-colors duration-200 hover:text-[#fff100]"
          >
            {char}
          </span>
        ))}
      </div>

      <style jsx>{`
        .footer-jelly-letter {
          will-change: transform;
        }

        .footer-jelly-letter:hover {
          animation: footerJelly 560ms cubic-bezier(0.34, 1.45, 0.64, 1) both;
        }

        @keyframes footerJelly {
          0% {
            transform: scale3d(1, 1, 1) translate3d(0, 0, 0);
          }
          28% {
            transform: scale3d(1.16, 0.84, 1) translate3d(0, 3px, 0);
          }
          52% {
            transform: scale3d(0.92, 1.12, 1) translate3d(0, -6px, 0);
          }
          72% {
            transform: scale3d(1.05, 0.96, 1) translate3d(0, 1px, 0);
          }
          86% {
            transform: scale3d(0.985, 1.02, 1) translate3d(0, -1px, 0);
          }
          100% {
            transform: scale3d(1, 1, 1) translate3d(0, 0, 0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .footer-jelly-letter:hover {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
