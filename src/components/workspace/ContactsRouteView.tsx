"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ContactsPanel from "@/components/portal/ContactsPanel";
import type { IgAccount } from "./types";

export default function ContactsRouteView() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<IgAccount[]>([]);

  useEffect(() => {
    fetch("/api/accounts")
      .then((res) => {
        if (res.status === 401) {
          router.push("/login");
          router.refresh();
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (data?.accounts) setAccounts(data.accounts);
      })
      .catch(() => {});
  }, [router]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-balance font-display text-3xl font-semibold tracking-[-0.025em] text-[var(--lg-text-primary)]">
          Contacts
        </h1>
        <p className="mt-1 text-sm text-[var(--lg-text-secondary)]">
          Manage followers captured from Instagram comments, Story replies, and
          DMs.
        </p>
      </div>

      <ContactsPanel
        selectedAccountId={accounts[0]?.id}
        accounts={accounts.map((a) => ({ id: a.id, username: a.username }))}
      />
    </div>
  );
}
