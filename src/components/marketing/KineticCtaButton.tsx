import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface KineticCtaButtonProps {
  href: string;
  label: string;
  variant?:
    | "pink"
    | "yellow"
    | "obsidian"
    | "lime"
    | "cobalt"
    | "secondary"
    | "obsidian-light";
  size?: "md" | "lg";
  mono?: boolean;
  showArrow?: boolean;
  rel?: string;
  className?: string;
}

export default function KineticCtaButton({
  href,
  label,
  variant = "pink",
  size = "lg",
  mono = true,
  showArrow = false,
  rel,
  className = "",
}: KineticCtaButtonProps) {
  const sizeCls =
    size === "lg"
      ? "min-h-[50px] px-7 text-xs sm:min-h-[52px] sm:px-8 sm:text-[13px]"
      : "min-h-[44px] px-5 text-xs";

  const variantCls =
    variant === "yellow"
      ? "bg-[#fff100] text-[#0f0f0f] font-bold hover:bg-[#f2e200]"
      : variant === "pink"
        ? "bg-[#fa0cf7] text-[#0f0f0f] font-bold hover:bg-[#e108de]"
        : variant === "lime"
          ? "bg-[#79ff72] text-[#0f0f0f] font-bold hover:bg-[#5ef256]"
          : variant === "obsidian" || variant === "cobalt"
            ? "bg-[#0f0f0f] text-white hover:bg-[#262626]"
            : variant === "obsidian-light"
              ? "border border-[#0f0f0f]/15 bg-white text-[#0f0f0f] hover:bg-[#f5f5f5]"
              : "border border-[#0f0f0f]/20 bg-white text-[#0f0f0f] hover:border-[#0f0f0f] hover:bg-[#f5f5f5]";

  const fontCls = mono
    ? "font-mono uppercase tracking-[0.04em] font-bold"
    : "font-semibold";

  return (
    <Link
      href={href}
      rel={rel}
      className={`kinetic-cta inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full ${sizeCls} ${variantCls} ${fontCls} ${className}`}
    >
      <span className="kinetic-roll-mask">
        <span className="kinetic-roll-primary">
          <span>{label}</span>
          {showArrow && <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
        </span>
        <span className="kinetic-roll-clone" aria-hidden="true">
          <span>{label}</span>
          {showArrow && <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
        </span>
      </span>
    </Link>
  );
}
