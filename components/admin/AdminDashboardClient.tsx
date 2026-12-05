"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type BirthdayProfile,
  type Reaction,
} from "@/lib/schema/profile";

interface AdminDashboardClientProps {
  initialProfiles: BirthdayProfile[];
  initialReactions: Reaction[];
  supabaseConnected: boolean;
}

export function AdminDashboardClient({
  initialProfiles,
  initialReactions,
  supabaseConnected,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [profiles, setProfiles] = useState(initialProfiles);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"profiles" | "reactions">("profiles");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = profiles.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      (p.nickname?.toLowerCase().includes(q) ?? false)
    );
  });

  const buildSharePath = (p: BirthdayProfile) =>
    p.requireToken
      ? `/birthday/${p.slug}?t=${p.accessToken}`
      : `/birthday/${p.slug}`;

  const handleCopyLink = async (p: BirthdayProfile) => {
    const fullUrl = `${window.location.origin}${buildSharePath(p)}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(p.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt("Copy shareable link:", fullUrl);
    }
  };

  const handleRegenerateToken = async (p: BirthdayProfile) => {
    setBusyId(p.id);
    try {
      const res = await fetch(`/api/admin/profiles/${p.id}/regenerate-link`, {
        method: "POST",
      });
      if (res.ok) {
        const data = (await res.json()) as { profile: BirthdayProfile };
        setProfiles((prev) =>
          prev.map((item) => (item.id === p.id ? data.profile : item))
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (p: BirthdayProfile) => {
    setBusyId(p.id);
    try {
      const res = await fetch("/api/admin/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...p,
          id: undefined,
          accessToken: undefined,
          slug: `${p.slug}-copy-${Math.floor(Math.random() * 90 + 10)}`,
          name: `${p.name} (Copy)`,
          status: "draft",
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { profile: BirthdayProfile };
        setProfiles((prev) => [data.profile, ...prev]);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p: BirthdayProfile) => {
    if (!window.confirm(`Delete birthday profile for ${p.name}?`)) return;
    setBusyId(p.id);
    try {
      const res = await fetch(`/api/admin/profiles/${p.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProfiles((prev) => prev.filter((item) => item.id !== p.id));
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.refresh();
  };

  return (
    <div className="bg-dossier-grid min-h-[100dvh] text-zinc-100">
      <header className="border-b border-white/10 bg-[#090b10]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400">
              CREATOR DASHBOARD
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
              Birthday Profiles
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
                supabaseConnected
                  ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                  : "border-amber-400/40 bg-amber-400/10 text-amber-200"
              }`}
            >
              {supabaseConnected ? "Supabase DB" : "Local JSON Mode"}
            </span>
            <Link
              href="/admin/new"
              className="rounded-xl bg-amber-400 px-4 py-2 font-display text-sm font-bold text-zinc-950 hover:bg-amber-300 transition-colors"
            >
              + New Birthday
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-white/15 px-3.5 py-2 text-xs text-zinc-300 hover:bg-white/5 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("profiles")}
              className={`rounded-xl px-4 py-2 text-sm font-medium cursor-pointer ${
                tab === "profiles"
                  ? "bg-white text-zinc-950"
                  : "border border-white/10 bg-white/5 text-zinc-300"
              }`}
            >
              Profiles ({profiles.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("reactions")}
              className={`rounded-xl px-4 py-2 text-sm font-medium cursor-pointer ${
                tab === "reactions"
                  ? "bg-white text-zinc-950"
                  : "border border-white/10 bg-white/5 text-zinc-300"
              }`}
            >
              Reactions Inbox ({initialReactions.length})
            </button>
          </div>

          {tab === "profiles" && (
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or slug..."
              className="w-full sm:w-64 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          )}
        </div>

        {tab === "profiles" ? (
          <div className="grid grid-cols-1 gap-4">
            {filtered.map((p) => {
              const sharePath = buildSharePath(p);
              const langBadge = (p.language ?? "en").toUpperCase();
              const moodBadge = (p.mood ?? "cute").toUpperCase();
              const typeLabel =
                p.recipientType === "custom" && p.customRecipientType
                  ? p.customRecipientType
                  : p.recipientType ?? "friend";
              const catCount =
                p.experienceContent?.catDialogues?.length ??
                p.catMessages?.length ??
                0;
              return (
                <article
                  key={p.id}
                  className="rounded-2xl border border-white/10 bg-[#111520]/90 p-5 sm:p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-bold text-white">
                          {p.name}
                        </h2>
                        {p.nickname && (
                          <span className="text-sm text-zinc-400">
                            &ldquo;{p.nickname}&rdquo;
                          </span>
                        )}
                        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] uppercase text-zinc-300">
                          {p.status}
                        </span>
                        <span className="rounded-full border border-rose-400/30 bg-rose-400/10 px-2.5 py-0.5 font-mono text-[10px] text-rose-200">
                          {moodBadge}
                        </span>
                        <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 font-mono text-[10px] text-sky-200">
                          {langBadge}
                        </span>
                        <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-amber-200">
                          {typeLabel}
                        </span>
                      </div>
                      <p className="mt-1.5 font-mono text-xs text-zinc-400 break-all">
                        {sharePath}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(p)}
                        className="rounded-lg bg-amber-400 px-3.5 py-1.5 font-mono text-xs font-bold text-zinc-950 hover:bg-amber-300 cursor-pointer"
                      >
                        {copiedId === p.id ? "Copied!" : "Copy Link"}
                      </button>
                      <Link
                        href={`/birthday/${p.slug}?preview=1`}
                        target="_blank"
                        className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 font-mono text-xs text-white hover:bg-white/10"
                      >
                        Preview
                      </Link>
                      <Link
                        href={`/admin/profiles/${p.id}`}
                        className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 font-mono text-xs text-white hover:bg-white/10"
                      >
                        Edit
                      </Link>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-zinc-400">
                    <span>
                      {p.photos.length > 0
                        ? `${p.photos.length} memory photo${p.photos.length === 1 ? "" : "s"}`
                        : "No photos (section hidden)"}{" "}
                      · Music: {p.musicTrack}
                      {catCount > 0 ? ` · ${catCount} cat dialogue(s)` : ""}
                      {p.experienceContent?.contentSource
                        ? ` · Source: ${p.experienceContent.contentSource}`
                        : ""}
                    </span>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleRegenerateToken(p)}
                        className="hover:text-amber-300 cursor-pointer"
                      >
                        Rotate Token
                      </button>
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleDuplicate(p)}
                        className="hover:text-white cursor-pointer"
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleDelete(p)}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            {filtered.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#111520] p-10 text-center text-zinc-400">
                No matching profiles found. Click &ldquo;+ New Birthday&rdquo; to
                create one.
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {initialReactions.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#111520] p-10 text-center text-zinc-400">
                No recipient reactions received yet. When someone finishes their
                birthday cake and sends a reaction, it appears here.
              </div>
            ) : (
              initialReactions.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl border border-white/10 bg-[#111520] p-5 flex items-start gap-4"
                >
                  <span className="text-3xl">{r.emoji}</span>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-amber-300">
                        /{r.profileSlug}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {new Date(r.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {r.message ? (
                      <p className="mt-2 text-zinc-200 text-sm leading-relaxed">
                        {r.message}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-zinc-500 italic">
                        Sent emoji reaction
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
