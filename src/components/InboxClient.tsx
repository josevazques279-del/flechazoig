"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import confetti from "canvas-confetti";
import {
  Check,
  Copy,
  ExternalLink,
  Flame,
  Image as ImageIcon,
  Inbox,
  Link2,
  LogOut,
  SkipForward,
  Sparkles,
  Trash2,
  Trophy,
  RefreshCw,
} from "lucide-react";
import { getDare } from "@/lib/dares";
import { PRO_PLAN } from "@/lib/billing";
import { StoryCardModal } from "./StoryCardModal";
import type { MessageStatus } from "@/db/schema";

export interface InboxMessageItem {
  id: string;
  dareKey: string;
  body: string;
  status: MessageStatus;
  createdAt: string;
  resolvedAt: string | null;
}

export interface InboxUserProfile {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  streak: number;
  bestStreak: number;
  isPro: boolean;
}

interface InboxClientProps {
  initialUser: InboxUserProfile;
  initialMessages: InboxMessageItem[];
  appUrl: string;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  if (mins < 60) return `Hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Hace ${hrs} h`;
  const days = Math.floor(hrs / 24);
  return `Hace ${days} d`;
}

export function InboxClient({
  initialUser,
  initialMessages,
  appUrl,
}: InboxClientProps) {
  const [user, setUser] = useState<InboxUserProfile>(initialUser);
  const [items, setItems] = useState<InboxMessageItem[]>(initialMessages);
  const [activeTab, setActiveTab] = useState<"inbox" | "link">("inbox");
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [storyModal, setStoryModal] = useState<{
    open: boolean;
    mode: "completed" | "sticker";
    dareKey?: string;
    body?: string;
  }>({ open: false, mode: "completed" });

  const shareUrl = `${appUrl.replace(/\/$/, "")}/@${user.handle}`;

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  async function refreshInbox() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/inbox?filter=all", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        user: InboxUserProfile;
        messages: InboxMessageItem[];
      };
      setUser(data.user);
      setItems(data.messages);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleResolve(msg: InboxMessageItem, action: "complete" | "skip") {
    if (busyId) return;

    if (action === "skip" && user.streak > 0) {
      const confirmed = window.confirm(
        `Si saltas este reto, tu racha de 🔥 ${user.streak} volverá a 0. ¿Seguro que quieres saltar?`
      );
      if (!confirmed) return;
    }

    setBusyId(msg.id);
    try {
      const res = await fetch(`/api/messages/${msg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        streak?: number;
        bestStreak?: number;
        message?: { id: string; status: MessageStatus; resolvedAt: string | null };
      };

      if (!res.ok || !data.ok) {
        showToast(data.error ?? "No pudimos actualizar el reto.");
        return;
      }

      const nextStreak = data.streak ?? user.streak;
      const nextBest = data.bestStreak ?? user.bestStreak;

      setUser((prev) => ({
        ...prev,
        streak: nextStreak,
        bestStreak: nextBest,
      }));
      setItems((prev) =>
        prev.map((it) =>
          it.id === msg.id
            ? {
                ...it,
                status: data.message?.status ?? (action === "complete" ? "done" : "skipped"),
                resolvedAt: data.message?.resolvedAt ?? new Date().toISOString(),
              }
            : it
        )
      );

      if (action === "complete") {
        confetti({
          particleCount: 70,
          spread: 68,
          origin: { y: 0.65 },
          colors: ["#FF2E7A", "#7C3AED", "#10B981", "#F59E0B"],
        });
        showToast(`¡Reto cumplido! 🔥 Racha actual: ${nextStreak}`);
        setStoryModal({
          open: true,
          mode: "completed",
          dareKey: msg.dareKey,
          body: msg.body,
        });
      } else {
        showToast("Reto saltado. Tu racha volvió a 0.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(msgId: string) {
    if (busyId) return;
    setBusyId(msgId);
    try {
      const res = await fetch(`/api/messages/${msgId}`, { method: "DELETE" });
      if (!res.ok) {
        showToast("No pudimos eliminar el mensaje.");
        return;
      }
      setItems((prev) => prev.filter((it) => it.id !== msgId));
      showToast("Mensaje eliminado de tu buzón.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast("¡Enlace copiado! Pégalo en tu Story de IG.");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast("Copia tu enlace manualmente.");
    }
  }

  const filteredItems = items.filter((item) => {
    if (filter === "pending") return item.status === "pending";
    if (filter === "done") return item.status === "done";
    return true;
  });

  const pendingCount = items.filter((m) => m.status === "pending").length;
  const doneCount = items.filter((m) => m.status === "done").length;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#171026] px-5 py-2.5 text-xs font-bold text-white shadow-xl ring-1 ring-white/15 dark:bg-white dark:text-[#171026]"
        >
          {toast}
        </div>
      )}

      {/* Streak & Identity Banner */}
      <section className="surface-card overflow-hidden rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Tu buzón privado
            </p>
            <h1 className="mt-0.5 font-display text-2xl font-extrabold text-[var(--fg-primary)]">
              @{user.handle}
            </h1>
            <p className="text-xs text-[var(--fg-secondary)]">
              {shareUrl}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="animate-streak flex items-center gap-2 rounded-2xl bg-[#FF2E7A]/12 px-4 py-2.5 text-[#FF2E7A]">
              <Flame className="h-6 w-6 fill-[#FF2E7A]" />
              <div>
                <p className="text-xl font-extrabold leading-none">
                  {user.streak}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider">
                  Racha
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-2xl bg-[var(--bg-surface-muted)] px-4 py-2.5 text-[var(--fg-primary)]">
              <Trophy className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-xl font-extrabold leading-none">
                  {user.bestStreak}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Mejor
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Nav Tabs */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
          <div className="inline-flex rounded-2xl bg-[var(--bg-surface-muted)] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("inbox")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                activeTab === "inbox"
                  ? "brand-gradient text-white shadow-sm"
                  : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <Inbox className="h-4 w-4" />
              Bandeja ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("link")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                activeTab === "link"
                  ? "brand-gradient text-white shadow-sm"
                  : "text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <Link2 className="h-4 w-4" />
              Mi link
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshInbox}
              disabled={refreshing}
              title="Actualizar mensajes"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-bold text-[var(--fg-secondary)] transition hover:text-[var(--fg-primary)]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Actualizar
            </button>

            <button
              id="signout-btn"
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión
            </button>
          </div>
        </div>
      </section>

      {/* TAB: BANDEJA */}
      {activeTab === "inbox" && (
        <section className="mt-6">
          {/* Filter Pills */}
          <div className="mb-4 flex items-center gap-2">
            {[
              { id: "all" as const, label: `Todos (${items.length})` },
              { id: "pending" as const, label: `Pendientes (${pendingCount})` },
              { id: "done" as const, label: `Cumplidos (${doneCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  filter === f.id
                    ? "bg-[var(--fg-primary)] text-[var(--bg-page)]"
                    : "bg-[var(--bg-surface)] text-[var(--fg-secondary)] border border-[var(--border-subtle)] hover:opacity-85"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredItems.length === 0 ? (
            <div className="surface-card rounded-3xl p-10 text-center">
              <p className="text-4xl">💌</p>
              <h2 className="mt-3 font-display text-lg font-extrabold text-[var(--fg-primary)]">
                {filter === "all"
                  ? "Todavía no llegan flechazos"
                  : filter === "pending"
                    ? "No tienes retos pendientes"
                    : "Aún no cumples ningún reto"}
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-[var(--fg-secondary)]">
                Comparte tu enlace en tus Historias de Instagram para que tus
                amigos empiecen a retarte en secreto.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("link")}
                className="brand-gradient mt-5 inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110"
              >
                <Link2 className="h-4 w-4" />
                Sacar mi link y sticker 9:16
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((msg) => {
                const dare = getDare(msg.dareKey);
                const isBusy = busyId === msg.id;

                return (
                  <article
                    key={msg.id}
                    className="surface-card rounded-3xl p-5 transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF2E7A]/12 px-3 py-1 text-xs font-extrabold text-[#FF2E7A]">
                        <span>{dare.emoji}</span>
                        <span>{dare.label}</span>
                      </span>

                      <div className="flex items-center gap-2 text-xs">
                        {msg.status === "done" && (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-extrabold text-emerald-600 dark:text-emerald-400">
                            Cumplido ✓
                          </span>
                        )}
                        {msg.status === "skipped" && (
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-extrabold text-amber-600 dark:text-amber-400">
                            Saltado
                          </span>
                        )}
                        <span className="text-[var(--fg-muted)]">
                          {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>
                    </div>

                    <p className="mt-3.5 text-base font-semibold leading-relaxed text-[var(--fg-primary)] sm:text-lg">
                      “{msg.body}”
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
                      {msg.status === "pending" && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleResolve(msg, "complete")}
                            className="brand-gradient inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50 sm:flex-none sm:text-sm"
                          >
                            <Check className="h-4 w-4" />
                            Cumplir reto ✓
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleResolve(msg, "skip")}
                            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-xs font-bold text-[var(--fg-secondary)] transition hover:text-[var(--fg-primary)] disabled:opacity-50 sm:text-sm"
                          >
                            <SkipForward className="h-4 w-4" />
                            Saltar
                          </button>
                        </>
                      )}

                      {msg.status === "done" && (
                        <button
                          type="button"
                          onClick={() =>
                            setStoryModal({
                              open: true,
                              mode: "completed",
                              dareKey: msg.dareKey,
                              body: msg.body,
                            })
                          }
                          className="brand-gradient inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-110 sm:text-sm"
                        >
                          <ImageIcon className="h-4 w-4" />
                          Tarjeta 9:16 PNG
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(msg.id)}
                        className="ml-auto inline-flex items-center gap-1 rounded-2xl px-3 py-2.5 text-xs font-bold text-[var(--fg-muted)] transition hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50"
                        title="Eliminar o reportar mensaje"
                      >
                        <Trash2 className="h-4 w-4" />
                        Eliminar
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: MI LINK */}
      {activeTab === "link" && (
        <section className="mt-6 space-y-4">
          <div className="surface-card rounded-3xl p-6">
            <h2 className="font-display text-xl font-extrabold text-[var(--fg-primary)]">
              Tu enlace para Instagram Stories
            </h2>
            <p className="mt-1 text-sm text-[var(--fg-secondary)]">
              Copia tu enlace, abre Instagram Stories, agrega el{" "}
              <strong>Sticker de Enlace</strong> y pégalo ahí.
            </p>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <div className="flex flex-1 items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm font-bold text-[var(--fg-primary)]">
                <span className="truncate">{shareUrl}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyLink}
                className="brand-gradient inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:brightness-110"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copiar enlace
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  setStoryModal({ open: true, mode: "sticker" })
                }
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm font-bold text-[var(--fg-primary)] transition hover:opacity-90"
              >
                <ImageIcon className="h-4 w-4 text-[#FF2E7A]" />
                Descargar fondo sticker 9:16
              </button>

              <Link
                href={`/${user.handle}`}
                target="_blank"
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm font-bold text-[var(--fg-secondary)] transition hover:text-[var(--fg-primary)]"
              >
                <ExternalLink className="h-4 w-4" />
                Ver mi página pública
              </Link>
            </div>
          </div>

          {/* Monetization-ready PRO teaser (non-blocking) */}
          <div className="surface-card rounded-3xl p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#7C3AED] dark:text-violet-300">
                <Sparkles className="h-4 w-4" />
                Flechazo PRO {user.isPro ? "(Activo ✓)" : "— Próximamente"}
              </div>
              <span className="rounded-full bg-[#FF2E7A]/12 px-3 py-1 text-xs font-extrabold text-[#FF2E7A]">
                ${PRO_PLAN.priceUsd.toFixed(2)} USD · pago único
              </span>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-[var(--fg-secondary)]">
              {PRO_PLAN.features.map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <StoryCardModal
        open={storyModal.open}
        onClose={() => setStoryModal((prev) => ({ ...prev, open: false }))}
        mode={storyModal.mode}
        handle={user.handle}
        streak={user.streak}
        dareKey={storyModal.dareKey}
        body={storyModal.body}
      />
    </div>
  );
}
