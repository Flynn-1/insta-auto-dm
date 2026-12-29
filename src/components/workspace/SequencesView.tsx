"use client";

import React from "react";
import Link from "next/link";
import { Clock, ListOrdered, Plus } from "lucide-react";

export default function SequencesView() {
  return (
    <div className="space-y-6 text-[var(--lg-text-primary)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em]">
            Sequences
          </h1>
        </div>
        <Link
          href="/dashboard/studio?template=follow-gate"
          className="lg-prominent inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Sequence
        </Link>
      </div>

      <section className="flex flex-col items-center justify-center rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-6 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--lg-surface-2)] text-[var(--lg-accent-text)]">
          <ListOrdered className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-display text-lg font-semibold">
          Create your first Sequence
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--lg-text-muted)]">
          Schedule timed follow-up messages automatically inside Meta&apos;s
          24-hour messaging window. Today, every automation supports a built-in{" "}
          <span className="font-semibold text-[var(--lg-text-primary)]">
            23h Follow-Up Nudge
          </span>
          .
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/dashboard/studio"
            className="lg-prominent inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Add a Follow-Up Nudge
          </Link>
          <Link
            href="/dashboard/automations"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-4 text-xs font-semibold text-[var(--lg-text-primary)] hover:opacity-85"
          >
            Back to My Automations
          </Link>
        </div>
      </section>
    </div>
  );
}
