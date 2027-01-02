"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AnalyticsPanel from "@/components/portal/AnalyticsPanel";
import type { IgAccount } from "./types";

export default function AnalyticsRouteView() {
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
      .catch(() => undefined);
  }, [router]);

  return (
    <AnalyticsPanel
      selectedAccountId={accounts[0]?.id}
      accounts={accounts.map((a) => ({
        id: a.id,
        username: a.username,
        igUserId: a.igUserId,
        platform: a.platform,
        profilePictureUrl: a.profilePictureUrl,
      }))}
    />
  );
}
