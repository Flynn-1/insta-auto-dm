"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  Download,
  Loader2,
  Mail,
  Phone,
  Plus,
  Search,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import JellySelect from "@/components/ui/JellySelect";

interface ContactItem {
  id: string;
  accountId: string;
  igUserId: string;
  username: string | null;
  name: string | null;
  avatarUrl?: string | null;
  email: string | null;
  phone: string | null;
  tags: string[];
  customFields: Record<string, unknown>;
  lastInteractionAt: string;
  within24h: boolean;
  createdAt: string;
  updatedAt: string;
  account?: { id: string; username: string };
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

function getInitials(c: ContactItem): string {
  const src = (c.name || c.username || c.igUserId || "?").replace(/^@/, "");
  return src.slice(0, 2).toUpperCase();
}

const AVATAR_TONES = [
  "bg-[#fff100] text-[#0f0f0f]",
  "bg-[#98e891] text-[#0f0f0f]",
  "bg-[#96dae2] text-[#0f0f0f]",
  "bg-[#d2b6de] text-[#0f0f0f]",
  "bg-[#e1e090] text-[#0f0f0f]",
];

function avatarTone(id: string): string {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

function ContactAvatar({
  contact,
  sizeClass,
  textClass,
}: {
  contact: ContactItem;
  sizeClass: string;
  textClass: string;
}) {
  const [broken, setBroken] = useState(false);
  const src = contact.avatarUrl && !broken ? contact.avatarUrl : null;

  if (src) {
    return (
      <img
        src={src}
        alt={contact.username ? `@${contact.username}` : contact.name || "Avatar"}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-[#0f0f0f]/10 bg-[#f5f5f5] object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full font-bold ${textClass} ${avatarTone(
        contact.id
      )}`}
    >
      {getInitials(contact)}
    </span>
  );
}

export default function ContactsPanel({
  selectedAccountId,
  accounts = [],
}: {
  selectedAccountId?: string;
  accounts?: Array<{ id: string; username: string }>;
}) {
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [accountFilter, setAccountFilter] = useState(selectedAccountId ?? "");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "EXPIRED">(
    "ALL"
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Selection & bulk actions
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [bulkTagOpen, setBulkTagOpen] = useState(false);
  const [bulkTagValue, setBulkTagValue] = useState("");

  // Drawer (profile edit)
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftEmail, setDraftEmail] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [drawerTagInput, setDrawerTagInput] = useState("");
  const [savingDrawer, setSavingDrawer] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create contact modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newIgUserId, setNewIgUserId] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newTags, setNewTags] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2800);
  };

  useEffect(() => {
    if (selectedAccountId !== undefined) {
      setAccountFilter(selectedAccountId);
    }
  }, [selectedAccountId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const buildQueryParams = useCallback(
    (includeCsv = false) => {
      const params = new URLSearchParams();
      if (accountFilter) params.set("accountId", accountFilter);
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (tagFilter) params.set("tag", tagFilter);
      if (includeCsv) params.set("format", "csv");
      return params.toString();
    },
    [accountFilter, debouncedSearch, tagFilter]
  );

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryParams(false);
      const res = await fetch(`/api/contacts${qs ? `?${qs}` : ""}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Could not load contacts"
        );
      }
      const data = await res.json();
      setContacts(Array.isArray(data.contacts) ? data.contacts : []);
      setAvailableTags(
        Array.isArray(data.availableTags) ? data.availableTags : []
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load contacts");
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    void fetchContacts();
  }, [fetchContacts]);

  const visibleContacts = useMemo(() => {
    if (statusFilter === "ACTIVE") return contacts.filter((c) => c.within24h);
    if (statusFilter === "EXPIRED") return contacts.filter((c) => !c.within24h);
    return contacts;
  }, [contacts, statusFilter]);

  const checkedList = useMemo(
    () => visibleContacts.filter((c) => selectedIds[c.id]),
    [visibleContacts, selectedIds]
  );

  const allChecked =
    visibleContacts.length > 0 && checkedList.length === visibleContacts.length;

  const activeContact = useMemo(
    () => contacts.find((c) => c.id === drawerId) || null,
    [contacts, drawerId]
  );

  const openDrawer = (contact: ContactItem) => {
    setDrawerId(contact.id);
    setDraftName(contact.name || "");
    setDraftEmail(contact.email || "");
    setDraftPhone(contact.phone || "");
    setDrawerTagInput("");
  };

  const patchContact = async (
    id: string,
    payload: {
      name?: string | null;
      email?: string | null;
      phone?: string | null;
      tags?: string[];
    }
  ): Promise<ContactItem | null> => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/contacts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to update contact"
        );
      }
      const data = await res.json();
      const updated = data.contact as ContactItem;
      setContacts((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      setAvailableTags((prev) => {
        const set = new Set([...prev, ...updated.tags]);
        return Array.from(set).sort((a, b) => a.localeCompare(b));
      });
      return updated;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update contact");
      return null;
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeContact) return;
    setSavingDrawer(true);
    const updated = await patchContact(activeContact.id, {
      name: draftName.trim() || null,
      email: draftEmail.trim() || null,
      phone: draftPhone.trim() || null,
    });
    setSavingDrawer(false);
    if (updated) showToast("Contact updated.");
  };

  const handleAddDrawerTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeContact) return;
    const trimmed = drawerTagInput.trim();
    if (!trimmed) return;
    if (
      activeContact.tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())
    ) {
      setDrawerTagInput("");
      return;
    }
    const updated = await patchContact(activeContact.id, {
      tags: [...activeContact.tags, trimmed],
    });
    if (updated) {
      setDrawerTagInput("");
      showToast(`Added tag "${trimmed}".`);
    }
  };

  const handleRemoveTag = async (contact: ContactItem, tag: string) => {
    await patchContact(contact.id, {
      tags: contact.tags.filter((t) => t !== tag),
    });
  };

  const handleDeleteOne = async (contactId: string) => {
    setBusyId(contactId);
    setError(null);
    try {
      const res = await fetch(`/api/contacts/${contactId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete contact");
      setContacts((prev) => prev.filter((c) => c.id !== contactId));
      setSelectedIds((prev) => {
        const next = { ...prev };
        delete next[contactId];
        return next;
      });
      if (drawerId === contactId) setDrawerId(null);
      showToast("Contact deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete contact");
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    const tag = bulkTagValue.trim();
    if (!tag || checkedList.length === 0) return;
    for (const c of checkedList) {
      if (c.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) continue;
      await patchContact(c.id, { tags: [...c.tags, tag] });
    }
    setBulkTagValue("");
    setBulkTagOpen(false);
    setSelectedIds({});
    showToast(`Tagged ${checkedList.length} contact(s).`);
  };

  const handleBulkDelete = async () => {
    if (checkedList.length === 0) return;
    for (const c of checkedList) {
      await fetch(`/api/contacts/${c.id}`, { method: "DELETE" });
    }
    const removed = new Set(checkedList.map((c) => c.id));
    setContacts((prev) => prev.filter((c) => !removed.has(c.id)));
    if (drawerId && removed.has(drawerId)) setDrawerId(null);
    setSelectedIds({});
    showToast(`Deleted ${removed.size} contact(s).`);
  };

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const acctId = accountFilter || accounts[0]?.id;
    if (!acctId) {
      setError("Connect an Instagram account in Settings first.");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: acctId,
          igUserId: newIgUserId.trim() || `manual_${Date.now()}`,
          username: newUsername.trim().replace(/^@/, "") || null,
          name: newName.trim() || null,
          email: newEmail.trim() || "",
          phone: newPhone.trim() || null,
          tags: newTags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Could not create contact"
        );
      }
      setCreateOpen(false);
      setNewIgUserId("");
      setNewUsername("");
      setNewName("");
      setNewEmail("");
      setNewPhone("");
      setNewTags("");
      showToast("Contact created.");
      await fetchContacts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create contact");
    } finally {
      setCreating(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError(null);
    try {
      const qs = buildQueryParams(true);
      const res = await fetch(`/api/contacts?${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error("CSV export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "contacts.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV export failed");
    } finally {
      setExporting(false);
    }
  };

  const activeWindowCount = contacts.filter((c) => c.within24h).length;
  const emailCount = contacts.filter((c) => Boolean(c.email)).length;
  const phoneCount = contacts.filter((c) => Boolean(c.phone)).length;

  return (
    <div className="space-y-5 text-[var(--lg-text-primary)]">
      {/* Header matching ManyChat /subscribers */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="heading-balance font-display text-2xl font-semibold tracking-[-0.025em]">
            Contacts
          </h1>
          <p className="mt-1 font-mono text-xs tabular-nums text-[var(--lg-text-muted)]">
            <strong className="text-[var(--lg-text-primary)]">
              {contacts.length}
            </strong>{" "}
            total ·{" "}
            <strong style={{ color: "var(--lg-positive-text)" }}>
              {activeWindowCount}
            </strong>{" "}
            24h active ·{" "}
            <strong className="text-[var(--lg-text-primary)]">
              {emailCount}
            </strong>{" "}
            emails ·{" "}
            <strong className="text-[var(--lg-text-primary)]">
              {phoneCount}
            </strong>{" "}
            phones
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            disabled={exporting || contacts.length === 0}
            className="lg-jelly-btn inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0f0f0f]/15 bg-white px-4 font-mono text-xs font-bold uppercase text-[#0f0f0f] transition-colors hover:border-[#0f0f0f] hover:bg-[#fff100] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="lg-prominent inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 font-mono text-xs font-bold uppercase tracking-[0.04em]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create New Contact
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <label htmlFor="contacts-search" className="sr-only">
              Search contacts
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lg-text-muted)]"
              aria-hidden="true"
            />
            <input
              id="contacts-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search contacts..."
              className="h-10 w-full rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] pl-9 pr-3 text-base text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:border-[var(--lg-accent-fill)] focus:outline-none sm:h-9 sm:text-xs"
            />
          </div>

          <JellySelect
            ariaLabel="Filter by tag"
            value={tagFilter || "ALL_TAGS"}
            onChange={(v) => setTagFilter(v === "ALL_TAGS" ? "" : v)}
            className="min-w-[140px]"
            options={[
              { value: "ALL_TAGS", label: "All Tags" },
              ...availableTags.map((t) => ({ value: t, label: t })),
            ]}
          />

          <JellySelect
            ariaLabel="Filter by 24h window status"
            value={statusFilter}
            onChange={(v) =>
              setStatusFilter(v as "ALL" | "ACTIVE" | "EXPIRED")
            }
            className="min-w-[140px]"
            options={[
              { value: "ALL", label: "Any Status" },
              { value: "ACTIVE", label: "24h Active" },
              { value: "EXPIRED", label: "Expired" },
            ]}
          />

          {accounts.length > 1 && (
            <JellySelect
              ariaLabel="Filter by account"
              value={accountFilter || "ALL_ACCOUNTS"}
              onChange={(v) => setAccountFilter(v === "ALL_ACCOUNTS" ? "" : v)}
              className="min-w-[150px]"
              options={[
                { value: "ALL_ACCOUNTS", label: "All accounts" },
                ...accounts.map((a) => ({
                  value: a.id,
                  label: `@${a.username}`,
                })),
              ]}
            />
          )}
        </div>

        {/* Bulk Actions bar when selected */}
        {checkedList.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 py-1.5 text-xs">
            <span className="font-mono font-semibold tabular-nums">
              {checkedList.length} selected
            </span>
            {bulkTagOpen ? (
              <form
                onSubmit={handleBulkAddTag}
                className="flex items-center gap-1"
              >
                <input
                  value={bulkTagValue}
                  onChange={(e) => setBulkTagValue(e.target.value)}
                  placeholder="tag"
                  autoFocus
                  className="h-7 w-24 rounded border border-[var(--lg-glass-border)] bg-[var(--lg-surface)] px-2 text-xs"
                />
                <button
                  type="submit"
                  className="lg-prominent rounded-full px-3 py-1 text-[11px] font-semibold"
                >
                  Apply
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setBulkTagOpen(true)}
                className="inline-flex items-center gap-1 font-semibold text-[var(--lg-accent-text)] hover:underline"
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
                Add tag
              </button>
            )}
            <button
              type="button"
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1 font-semibold text-[var(--lg-negative-text)] hover:underline"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Delete
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-negative-bg)] px-4 py-2.5 text-xs text-[var(--lg-negative-text)]"
        >
          {error}
        </div>
      )}

      {/* Contacts Table */}
      <section className="lg-squircle-inner lg-surface-card overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-4" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-lg bg-[var(--lg-surface-2)]"
              />
            ))}
          </div>
        ) : visibleContacts.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--lg-surface-2)] text-[var(--lg-text-muted)]">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold">No contacts found</p>
            <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
              {debouncedSearch || tagFilter || statusFilter !== "ALL"
                ? "Try clearing your search or filters."
                : "Contacts appear automatically as people interact with your Instagram automations."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table (ManyChat /subscribers columns) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)]/60 text-[11px] font-semibold text-[var(--lg-text-muted)]">
                    <th scope="col" className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        aria-label="Select all contacts"
                        checked={allChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            const next: Record<string, boolean> = {};
                            visibleContacts.forEach((c) => (next[c.id] = true));
                            setSelectedIds(next);
                          } else {
                            setSelectedIds({});
                          }
                        }}
                        style={{ accentColor: "var(--lg-accent-fill)" }}
                      />
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Name
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Contact
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Tags
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Subscribed
                    </th>
                    <th scope="col" className="px-4 py-2.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--lg-glass-border)]">
                  {visibleContacts.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => openDrawer(c)}
                      className="cursor-pointer transition-colors hover:bg-[var(--lg-surface-2)]/50"
                    >
                      <td
                        className="px-4 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Select ${c.username || c.igUserId}`}
                          checked={Boolean(selectedIds[c.id])}
                          onChange={(e) =>
                            setSelectedIds((prev) => ({
                              ...prev,
                              [c.id]: e.target.checked,
                            }))
                          }
                          style={{ accentColor: "var(--lg-accent-fill)" }}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <ContactAvatar
                            contact={c}
                            sizeClass="h-8 w-8"
                            textClass="text-[11px]"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--lg-text-primary)]">
                              {c.name || (c.username ? `@${c.username}` : c.igUserId)}
                            </p>
                            <p className="truncate text-[11px] text-[var(--lg-text-muted)]">
                              {c.username ? `@${c.username}` : c.igUserId}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="space-y-0.5 text-[11px]">
                          {c.email ? (
                            <p className="truncate text-[var(--lg-accent-text)]">
                              {c.email}
                            </p>
                          ) : (
                            <p className="text-[var(--lg-text-muted)]">—</p>
                          )}
                          {c.phone && (
                            <p className="font-mono tabular-nums text-[var(--lg-text-secondary)]">
                              {c.phone}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {c.tags.length > 0 ? (
                            c.tags.slice(0, 3).map((t) => (
                              <span
                                key={t}
                                className="rounded-md bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--lg-text-secondary)]"
                              >
                                {t}
                              </span>
                            ))
                          ) : (
                            <span className="text-[var(--lg-text-muted)]">—</span>
                          )}
                          {c.tags.length > 3 && (
                            <span className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                              +{c.tags.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
                          style={
                            c.within24h
                              ? {
                                  backgroundColor: "var(--lg-positive-bg)",
                                  color: "var(--lg-positive-text)",
                                }
                              : {
                                  backgroundColor: "var(--lg-surface-2)",
                                  color: "var(--lg-text-muted)",
                                }
                          }
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: c.within24h
                                ? "var(--lg-positive-text)"
                                : "var(--lg-text-muted)",
                            }}
                            aria-hidden="true"
                          />
                          {c.within24h ? "24h Active" : "Expired"}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] tabular-nums text-[var(--lg-text-muted)]">
                        {formatRelativeTime(c.lastInteractionAt)}
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() => void handleDeleteOne(c.id)}
                          aria-label={`Delete ${c.username || c.igUserId}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-negative-bg)] hover:text-[var(--lg-negative-text)] disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <ul className="divide-y divide-[var(--lg-glass-border)] md:hidden">
              {visibleContacts.map((c) => (
                <li
                  key={c.id}
                  onClick={() => openDrawer(c)}
                  className="space-y-2.5 p-4 active:bg-[var(--lg-surface-2)]/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ContactAvatar
                        contact={c}
                        sizeClass="h-9 w-9"
                        textClass="text-xs"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {c.name || (c.username ? `@${c.username}` : c.igUserId)}
                        </p>
                        <p className="truncate text-xs text-[var(--lg-text-muted)]">
                          {c.username ? `@${c.username}` : c.igUserId}
                        </p>
                      </div>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
                      style={
                        c.within24h
                          ? {
                              backgroundColor: "var(--lg-positive-bg)",
                              color: "var(--lg-positive-text)",
                            }
                          : {
                              backgroundColor: "var(--lg-surface-2)",
                              color: "var(--lg-text-muted)",
                            }
                      }
                    >
                      {c.within24h ? "Active" : "Expired"}
                    </span>
                  </div>

                  {(c.email || c.phone) && (
                    <div className="space-y-1 text-xs text-[var(--lg-text-secondary)]">
                      {c.email && (
                        <p className="flex items-center gap-1.5 truncate">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--lg-text-muted)]" />
                          {c.email}
                        </p>
                      )}
                      {c.phone && (
                        <p className="flex items-center gap-1.5 font-mono">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--lg-text-muted)]" />
                          {c.phone}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      {c.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded bg-[var(--lg-surface-2)] px-2 py-0.5 font-mono text-[10px]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <span className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                      {formatRelativeTime(c.lastInteractionAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Contact Profile Drawer (right-side ManyChat style) */}
      {activeContact && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Contact profile"
          onClick={() => setDrawerId(null)}
          className="fixed inset-0 z-40 flex justify-end bg-black/55"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="lg-glass-sheet flex h-full w-full max-w-md flex-col border-y-0 border-r-0 text-[var(--lg-text-primary)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--lg-glass-border)] px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <ContactAvatar
                  contact={activeContact}
                  sizeClass="h-10 w-10"
                  textClass="text-xs"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold">
                    {activeContact.name ||
                      (activeContact.username
                        ? `@${activeContact.username}`
                        : activeContact.igUserId)}
                  </h2>
                  <p className="truncate text-xs text-[var(--lg-text-muted)]">
                    {activeContact.username
                      ? `@${activeContact.username}`
                      : activeContact.igUserId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerId(null)}
                aria-label="Close contact profile"
                className="rounded-lg p-1.5 text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)] hover:text-[var(--lg-text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3.5 py-2.5">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--lg-text-secondary)]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  24h Messaging Window
                </span>
                <span
                  className="font-mono font-bold"
                  style={{
                    color: activeContact.within24h
                      ? "var(--lg-positive-text)"
                      : "var(--lg-text-muted)",
                  }}
                >
                  {activeContact.within24h ? "ACTIVE" : "EXPIRED"}
                </span>
              </div>

              <form onSubmit={handleSaveDrawer} className="space-y-3">
                <p className="font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                  Contact Fields
                </p>
                <div>
                  <label className="mb-1 block text-[var(--lg-text-muted)]">
                    Full name
                  </label>
                  <input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base sm:h-9 sm:text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[var(--lg-text-muted)]">
                    Email
                  </label>
                  <input
                    type="email"
                    value={draftEmail}
                    onChange={(e) => setDraftEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base sm:h-9 sm:text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[var(--lg-text-muted)]">
                    Phone
                  </label>
                  <input
                    value={draftPhone}
                    onChange={(e) => setDraftPhone(e.target.value)}
                    placeholder="+1 555 000 0000"
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base sm:h-9 sm:text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingDrawer}
                  className="lg-prominent inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold disabled:opacity-60"
                >
                  {savingDrawer ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  Save changes
                </button>
              </form>

              <div className="space-y-2.5 border-t border-[var(--lg-glass-border)] pt-4">
                <p className="font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                  Tags
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeContact.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] pl-2.5 pr-1 py-0.5 font-mono text-[11px]"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() => void handleRemoveTag(activeContact, t)}
                        aria-label={`Remove ${t}`}
                        className="rounded-full p-0.5 hover:bg-[var(--lg-surface)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {activeContact.tags.length === 0 && (
                    <span className="text-[var(--lg-text-muted)]">
                      No tags yet.
                    </span>
                  )}
                </div>
                <form onSubmit={handleAddDrawerTag} className="flex gap-2">
                  <input
                    value={drawerTagInput}
                    onChange={(e) => setDrawerTagInput(e.target.value)}
                    placeholder="Add tag..."
                    maxLength={40}
                    className="h-9 flex-1 rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-canvas)] px-3 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={!drawerTagInput.trim()}
                    className="rounded-lg border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-xs font-semibold hover:opacity-85 disabled:opacity-40"
                  >
                    Add
                  </button>
                </form>
              </div>

              {Object.keys(activeContact.customFields || {}).some(
                (k) => !k.startsWith("_")
              ) && (
                <div className="space-y-2 border-t border-[var(--lg-glass-border)] pt-4">
                  <p className="font-semibold uppercase tracking-wide text-[var(--lg-text-muted)]">
                    Custom Fields
                  </p>
                  <dl className="space-y-1.5 rounded-xl bg-[var(--lg-surface-2)] p-3">
                    {Object.entries(activeContact.customFields)
                      .filter(([k]) => !k.startsWith("_"))
                      .map(([k, v]) => (
                        <div
                          key={k}
                          className="flex items-center justify-between gap-2"
                        >
                          <dt className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                            {k}
                          </dt>
                          <dd className="truncate text-[11px] font-medium">
                            {String(v)}
                          </dd>
                        </div>
                      )
                    )}
                  </dl>
                </div>
              )}
            </div>

            <div className="border-t border-[var(--lg-glass-border)] px-5 py-3">
              <button
                type="button"
                onClick={() => void handleDeleteOne(activeContact.id)}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--lg-glass-border)] text-xs font-semibold text-[var(--lg-negative-text)] transition hover:bg-[var(--lg-negative-bg)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete contact
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Create New Contact Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create new contact"
          onClick={() => setCreateOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <form
            onSubmit={handleCreateContact}
            onClick={(e) => e.stopPropagation()}
            className="lg-glass-sheet max-h-[92svh] w-full max-w-md space-y-4 overflow-y-auto rounded-3xl p-5 text-[var(--lg-text-primary)] sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Create New Contact</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="lg-jelly-btn rounded-full p-1.5 text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[var(--lg-text-muted)]">
                    Instagram username
                  </label>
                  <input
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="@handle"
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base sm:h-9 sm:text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[var(--lg-text-muted)]">
                    IG User ID (optional)
                  </label>
                  <input
                    value={newIgUserId}
                    onChange={(e) => setNewIgUserId(e.target.value)}
                    placeholder="auto-generated"
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base sm:h-9 sm:text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[var(--lg-text-muted)]">
                  Full name
                </label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base sm:h-9 sm:text-xs"
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[var(--lg-text-muted)]">
                    Email
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base sm:h-9 sm:text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[var(--lg-text-muted)]">
                    Phone
                  </label>
                  <input
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+1 555 000 0000"
                    className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base sm:h-9 sm:text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[var(--lg-text-muted)]">
                  Tags (comma-separated)
                </label>
                <input
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder="vip, lead-magnet"
                  className="h-10 w-full rounded-xl border border-[var(--lg-glass-border)] bg-[var(--lg-surface-2)] px-3 text-base sm:h-9 sm:text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="lg-jelly-btn h-10 rounded-full border border-[var(--lg-glass-border)] px-4 text-xs font-semibold hover:bg-[var(--lg-surface-2)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="lg-prominent inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-xs font-semibold disabled:opacity-60"
              >
                {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Create Contact
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--lg-text-primary)] px-4 py-2 text-xs font-semibold text-[var(--lg-surface)] shadow-lg md:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
