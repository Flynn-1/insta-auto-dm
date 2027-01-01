"use client";

import React, { useState } from "react";
import JellyTabs from "@/components/ui/JellyTabs";

const CONTACT_TIERS = [
  { contacts: 1000, label: "1K", meteredMonthly: 25 },
  { contacts: 5000, label: "5K", meteredMonthly: 45 },
  { contacts: 10000, label: "10K", meteredMonthly: 65 },
  { contacts: 25000, label: "25K", meteredMonthly: 145 },
  { contacts: 50000, label: "50K", meteredMonthly: 265 },
  { contacts: 100000, label: "100K", meteredMonthly: 435 },
] as const;

export default function ViralCostCalculator() {
  const [selectedContacts, setSelectedContacts] = useState<number>(25000);
  const [planMode, setPlanMode] = useState<"pro" | "agency">("pro");

  const activeTier =
    CONTACT_TIERS.find((t) => t.contacts === selectedContacts) ||
    CONTACT_TIERS[3];

  const autoDmMonthly = planMode === "agency" ? 24 : 9;
  const monthlySavings = activeTier.meteredMonthly - autoDmMonthly;
  const yearlySavings = monthlySavings * 12;

  return (
    <div
      id="calculator"
      className="rounded-[32px] border-2 border-[#0f0f0f] bg-[#f5f5f5] p-6 sm:p-8 md:p-10"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex rounded-full bg-[#fff100] px-3 py-1 font-mono text-xs font-bold uppercase text-[#0f0f0f]">
            Savings Calculator
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#0f0f0f] sm:text-3xl">
            See how much you save when a Reel blows up.
          </h2>
        </div>

        <JellyTabs<"pro" | "agency">
          ariaLabel="Select cylrcDM plan"
          size="sm"
          variant="editorial"
          value={planMode}
          onChange={setPlanMode}
          className="!bg-white"
          items={[
            { value: "pro", label: "Pro ($9/mo)" },
            { value: "agency", label: "Agency ($24/mo)" },
          ]}
        />
      </div>

      <div className="mt-7">
        <p className="mb-2.5 font-mono text-xs font-bold uppercase text-[#525252]">
          How many Instagram contacts have interacted with you?
        </p>
        <div className="overflow-x-auto pb-1 no-scrollbar">
          <JellyTabs<number>
            ariaLabel="Select active contact count"
            variant="editorial"
            value={selectedContacts}
            onChange={setSelectedContacts}
            className="flex-nowrap !bg-white"
            items={CONTACT_TIERS.map((t) => ({
              value: t.contacts,
              label: <span className="font-mono font-bold">{t.label} contacts</span>,
            }))}
          />
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-[24px] border border-[#0f0f0f]/12 bg-white p-5 sm:p-6">
          <p className="font-mono text-xs font-bold uppercase text-[#666666]">
            Contact-Metered Tools
          </p>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[#c81e1e]">
            ${activeTier.meteredMonthly}
            <span className="font-mono text-xs font-normal text-[#666666]">
              {" "}
              / mo
            </span>
          </p>
          <p className="mt-2 text-xs text-[#525252]">
            Price climbs automatically as past commenters pile up.
          </p>
        </div>

        <div className="rounded-[24px] bg-[#0f0f0f] p-6 text-white">
          <p className="font-mono text-xs font-bold uppercase text-[#fff100]">
            cylrcDM {planMode === "agency" ? "Agency" : "Pro"}
          </p>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums text-white">
            ${autoDmMonthly}
            <span className="font-mono text-xs font-normal text-white/65">
              {" "}
              / mo
            </span>
          </p>
          <p className="mt-2 text-xs text-white/75">
            Flat monthly price at {activeTier.contacts.toLocaleString()}+ contacts.
          </p>
        </div>

        <div className="rounded-[24px] bg-[#007257] p-5 text-white sm:col-span-2 sm:p-6 lg:col-span-1">
          <p className="font-mono text-xs font-bold uppercase text-[#79ff72]">
            You Keep Every Year
          </p>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[#fff100]">
            ${yearlySavings.toLocaleString()}
            <span className="font-mono text-xs font-normal text-white/80">
              {" "}
              / yr
            </span>
          </p>
          <p className="mt-2 text-xs text-white/85">
            Save ${monthlySavings}/mo without ever deleting old leads.
          </p>
        </div>
      </div>
    </div>
  );
}
