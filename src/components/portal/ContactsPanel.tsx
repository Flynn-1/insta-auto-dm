"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Clock,
  Download,
  Mail,
  Phone,
  Plus,
  Search,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";

interface ContactItem {
  id: string;
  accountId: string;
  igUserId: string;
  username: string | null;
  name: string | null;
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [addingTagForId, setAddingTagForId] = useState<string | null>(null);
  const [newTagValue, setNewTagValue] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (selectedAccountId !== undefined) {
      setAccountFilter(selectedAccountId);
    }
  }, [selectedAccountId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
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

  const updateTags = async (contact: ContactItem, nextTags: string[]) => {
    setBusyId(contact.id);
    setError(null);
    try {
      const res = await fetch(`/api/contacts/${contact.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags: nextTags }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to update tags"
        );
      }
      const data = await res.json();
      const updated = data.contact as ContactItem;
      setContacts((prev) => {
        const replaced = prev.map((c) => (c.id === updated.id ? updated : c));
        if (
          tagFilter &&
          !updated.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase())
        ) {
          return replaced.filter((c) => c.id !== updated.id);
        }
        return replaced;
      });
      setAvailableTags((prev) => {
        const merged = new Set([...prev, ...updated.tags]);
        return Array.from(merged).sort((a, b) => a.localeCompare(b));
      });
      setAddingTagForId(null);
      setNewTagValue("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update tags");
    } finally {
      setBusyId(null);
    }
  };

  const handleAddTag = async (contact: ContactItem) => {
    const trimmed = newTagValue.trim();
    if (!trimmed) return;
    if (contact.tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setAddingTagForId(null);
      setNewTagValue("");
      return;
    }
    await updateTags(contact, [...contact.tags, trimmed]);
  };

  const handleRemoveTag = async (contact: ContactItem, tagToRemove: string) => {
    const next = contact.tags.filter((t) => t !== tagToRemove);
    await updateTags(contact, next);
  };

  const handleDelete = async (contactId: string) => {
    setBusyId(contactId);
    setError(null);
    try {
      const res = await fetch(`/api/contacts/${contactId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to delete contact"
        );
      }
      setContacts((prev) => prev.filter((c) => c.id !== contactId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete contact");
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError(null);
    try {
      const qs = buildQueryParams(true);
      const res = await fetch(`/api/contacts?${qs}`, { cache: "no-store" });
      if (!res.ok) {
        throw new Error("CSV export failed");
      }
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
  const leadsWithEmail = contacts.filter((c) => Boolean(c.email)).length;

  const renderTagsEditor = (contact: ContactItem) => {
    const isBusy = busyId === contact.id;
    const isAdding = addingTagForId === contact.id;

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {contact.tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full border border-[#D1D5DB] bg-[#F3F4F6] pl-2.5 pr-1 text-xs font-medium text-[#111827]"
          >
            <span>{tag}</span>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleRemoveTag(contact, tag)}
              aria-label={`Remove tag ${tag} from ${contact.username || contact.igUserId}`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#4B5563] transition hover:bg-[#E5E7EB] hover:text-[#111827] disabled:opacity-50 md:h-6 md:w-6"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}

        {isAdding ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAddTag(contact);
            }}
            className="inline-flex items-center gap-1"
          >
            <input
              type="text"
              value={newTagValue}
              onChange={(e) => setNewTagValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setAddingTagForId(null);
                  setNewTagValue("");
                }
              }}
              placeholder="tag name"
              maxLength={40}
              aria-label="New tag name"
              autoFocus
              className="h-11 w-32 rounded-lg border border-[#D1D5DB] bg-white px-2 text-xs text-[#111827] placeholder:text-[#6B7280] md:h-8 md:w-28"
            />
            <button
              type="submit"
              disabled={isBusy || !newTagValue.trim()}
              aria-label="Save tag"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#111827] text-white transition hover:bg-[#1F2937] disabled:opacity-50 md:h-8 md:w-8"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setAddingTagForId(null);
                setNewTagValue("");
              }}
              aria-label="Cancel adding tag"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#D1D5DB] bg-white text-[#4B5563] transition hover:bg-[#F3F4F6] hover:text-[#111827] md:h-8 md:w-8"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setAddingTagForId(contact.id);
              setNewTagValue("");
            }}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-dashed border-[#9CA3AF] bg-white px-3 text-xs font-medium text-[#4B5563] transition hover:border-[#111827] hover:text-[#111827] disabled:opacity-50 md:min-h-[28px] md:px-2.5"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Add tag
          </button>
        )}
      </div>
    );
  };

  const renderWindowBadge = (contact: ContactItem) => (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
        contact.within24h
          ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
          : "border-[#D1D5DB] bg-[#F3F4F6] text-[#4B5563]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          contact.within24h ? "bg-[#059669]" : "bg-[#6B7280]"
        }`}
        aria-hidden="true"
      />
      {contact.within24h ? "Active" : "Expired"}
    </span>
  );

  const renderDeleteControl = (contact: ContactItem) => {
    const isBusy = busyId === contact.id;
    const confirming = confirmDeleteId === contact.id;

    if (confirming) {
      return (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleDelete(contact.id)}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#B91C1C] px-3 text-xs font-semibold text-white transition hover:bg-[#991B1B] disabled:opacity-50"
          >
            Confirm
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setConfirmDeleteId(null)}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#4B5563] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            Cancel
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        disabled={isBusy}
        onClick={() => setConfirmDeleteId(contact.id)}
        aria-label={`Delete contact ${contact.username || contact.igUserId}`}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#4B5563] transition hover:bg-[#FEF2F2] hover:text-[#B91C1C] disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    );
  };

  return (
    <section aria-labelledby="contacts-heading" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="contacts-heading"
            className="text-xl font-semibold tracking-tight text-[#111827]"
          >
            Contacts &amp; Leads
          </h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Captured Instagram audiences, tags, and live 24-hour messaging
            windows.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleExportCsv()}
          disabled={exporting || contacts.length === 0}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#111827] px-4 text-sm font-medium text-white transition hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {exporting ? "Exporting..." : "Export CSV"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="hairline-border rounded-xl bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#4B5563]">
            <span>Total Contacts</span>
            <Users className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#111827]">
            {contacts.length}
          </p>
        </div>
        <div className="hairline-border rounded-xl bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#4B5563]">
            <span>24h Window Active</span>
            <Clock className="h-4 w-4 text-[#059669]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#111827]">
            {activeWindowCount}
          </p>
        </div>
        <div className="hairline-border rounded-xl bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#4B5563]">
            <span>With Email</span>
            <Mail className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#111827]">
            {leadsWithEmail}
          </p>
        </div>
      </div>

      <div className="hairline-border card-elevation rounded-2xl bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <label htmlFor="contacts-search" className="sr-only">
              Search contacts
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]"
              aria-hidden="true"
            />
            <input
              id="contacts-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search handle, name, email, or phone..."
              className="min-h-[44px] w-full rounded-lg border border-[#D1D5DB] bg-white pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#6B7280]"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <label htmlFor="contacts-tag-filter" className="sr-only">
                Filter by tag
              </label>
              <Tag
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]"
                aria-hidden="true"
              />
              <select
                id="contacts-tag-filter"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#D1D5DB] bg-white pl-9 pr-8 text-sm text-[#111827] sm:w-44"
              >
                <option value="">All tags</option>
                {availableTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            {accounts.length > 1 && (
              <div>
                <label htmlFor="contacts-account-filter" className="sr-only">
                  Filter by account
                </label>
                <select
                  id="contacts-account-filter"
                  value={accountFilter}
                  onChange={(e) => setAccountFilter(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827] sm:w-44"
                >
                  <option value="">All accounts</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      @{acc.username}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#991B1B]"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-5 space-y-2.5" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-lg bg-[#F3F4F6]"
              />
            ))}
          </div>
        ) : contacts.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[#D1D5DB] bg-[#F8F9FA] px-4 py-10 text-center">
            <Users
              className="mx-auto h-6 w-6 text-[#4B5563]"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-medium text-[#111827]">
              No contacts found
            </p>
            <p className="mt-1 text-xs text-[#4B5563]">
              {debouncedSearch || tagFilter
                ? "Try clearing your search or tag filter."
                : "Contacts appear automatically as people trigger your automations."}
            </p>
          </div>
        ) : (
          <>
            <div className="mt-5 hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-xs font-semibold uppercase tracking-wide text-[#4B5563]">
                    <th scope="col" className="rounded-tl-lg px-3 py-2.5">
                      Contact
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Email
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Phone
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Tags
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      24h Window
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Last Seen
                    </th>
                    <th
                      scope="col"
                      className="rounded-tr-lg px-3 py-2.5 text-right"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {contacts.map((contact) => (
                    <tr
                      key={contact.id}
                      className="transition hover:bg-[#F8F9FA]"
                    >
                      <td className="px-3 py-3 align-top">
                        <div className="font-medium text-[#111827]">
                          {contact.username
                            ? `@${contact.username}`
                            : contact.igUserId}
                        </div>
                        {contact.name && (
                          <div className="text-xs text-[#4B5563]">
                            {contact.name}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top text-[#111827]">
                        {contact.email ? (
                          <a
                            href={`mailto:${contact.email}`}
                            className="inline-flex items-center gap-1.5 text-[#1D4ED8] hover:underline"
                          >
                            <Mail
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate max-w-[200px]">
                              {contact.email}
                            </span>
                          </a>
                        ) : (
                          <span className="text-[#6B7280]">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top tabular-nums text-[#111827]">
                        {contact.phone ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone
                              className="h-3.5 w-3.5 shrink-0 text-[#4B5563]"
                              aria-hidden="true"
                            />
                            {contact.phone}
                          </span>
                        ) : (
                          <span className="text-[#6B7280]">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top">
                        {renderTagsEditor(contact)}
                      </td>
                      <td className="px-3 py-3 align-top">
                        {renderWindowBadge(contact)}
                      </td>
                      <td className="px-3 py-3 align-top text-xs tabular-nums text-[#4B5563]">
                        <time dateTime={contact.lastInteractionAt}>
                          {formatRelativeTime(contact.lastInteractionAt)}
                        </time>
                      </td>
                      <td className="px-3 py-2 align-top text-right">
                        {renderDeleteControl(contact)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 space-y-3 md:hidden">
              {contacts.map((contact) => (
                <article
                  key={contact.id}
                  className="hairline-border rounded-xl bg-[#F8F9FA] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#111827]">
                        {contact.username
                          ? `@${contact.username}`
                          : contact.igUserId}
                      </div>
                      {contact.name && (
                        <div className="text-xs text-[#4B5563]">
                          {contact.name}
                        </div>
                      )}
                    </div>
                    {renderWindowBadge(contact)}
                  </div>

                  <dl className="mt-3 space-y-1.5 text-sm">
                    <div className="flex items-center gap-2 text-[#111827]">
                      <dt className="sr-only">Email</dt>
                      <Mail
                        className="h-3.5 w-3.5 shrink-0 text-[#4B5563]"
                        aria-hidden="true"
                      />
                      <dd className="min-w-0 truncate">
                        {contact.email ? (
                          <a
                            href={`mailto:${contact.email}`}
                            className="text-[#1D4ED8] hover:underline"
                          >
                            {contact.email}
                          </a>
                        ) : (
                          <span className="text-[#6B7280]">No email</span>
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums text-[#111827]">
                      <dt className="sr-only">Phone</dt>
                      <Phone
                        className="h-3.5 w-3.5 shrink-0 text-[#4B5563]"
                        aria-hidden="true"
                      />
                      <dd>
                        {contact.phone ?? (
                          <span className="text-[#6B7280]">No phone</span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3">{renderTagsEditor(contact)}</div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#E5E7EB] pt-2">
                    <time
                      dateTime={contact.lastInteractionAt}
                      className="text-xs tabular-nums text-[#4B5563]"
                    >
                      Last seen {formatRelativeTime(contact.lastInteractionAt)}
                    </time>
                    {renderDeleteControl(contact)}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
