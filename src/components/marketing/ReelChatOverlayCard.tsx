import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";

export interface CreatorVerticalCardData {
  vertical: string;
  handle: string;
  metricBadge: string;
  headline: string;
  commentTrigger: string;
  dmPreview: string;
  href: string;
  surfaceBg: string;
}

export default function ReelChatOverlayCard({
  card,
}: {
  card: CreatorVerticalCardData;
}) {
  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#0f0f0f]/12 bg-[#f5f5f5] transition-transform duration-300 hover:-translate-y-1">
      {/* Manychat-style Pastel + Blueprint Grid Stage with Floating Chat Bubbles */}
      <div
        className="bg-blueprint-grid relative flex min-h-[218px] flex-col justify-between border-b border-[#0f0f0f]/10 p-5 text-[#0f0f0f]"
        style={{ backgroundColor: card.surfaceBg }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#0f0f0f] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
            {card.vertical}
          </span>
          <span className="rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#0f0f0f] shadow-xs">
            {card.metricBadge}
          </span>
        </div>

        {/* Floating Comment + Instant DM Bubble Pair */}
        <div className="mt-6 space-y-2">
          <div className="inline-flex max-w-[92%] items-center gap-2 rounded-2xl rounded-bl-sm bg-[#0f0f0f] px-3.5 py-2 text-xs font-medium text-white shadow-md">
            <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#fff100]" aria-hidden="true" />
            <span className="truncate">{card.commentTrigger}</span>
          </div>

          <div className="ml-auto flex max-w-[94%] items-center gap-2 rounded-2xl rounded-br-sm border border-[#0f0f0f]/10 bg-white px-3.5 py-2 text-xs font-bold text-[#0f0f0f] shadow-md">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#007257]" aria-hidden="true" />
            <span className="truncate">{card.dmPreview}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between bg-white p-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#666666]">
            {card.handle}
          </p>
          <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-[#0f0f0f]">
            {card.headline}
          </h3>
        </div>

        <Link
          href={card.href}
          className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0f0f0f] group-hover:underline"
        >
          <span>See Playbook</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
