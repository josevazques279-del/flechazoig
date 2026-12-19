"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Dices,
  Flame,
  Send,
  CheckCircle2,
  Loader2,
  Lock,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { DARES, spinRoulette, type DareKey } from "@/lib/dares";
import { TurnstileWidget } from "./TurnstileWidget";

interface PublicSendClientProps {
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  streak: number;
  bestStreak: number;
}

export function PublicSendClient({
  handle,
  displayName,
  avatarUrl,
  streak,
  bestStreak,
}: PublicSendClientProps) {
  const [dareKey, setDareKey] = useState<DareKey>("selfie");
  const [body, setBody] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const [resetTurnstile, setResetTurnstile] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [spinning, setSpinning] = useState(false);

  const selectedDare = DARES.find((d) => d.key === dareKey) ?? DARES[0];
  const remaining = 200 - body.length;

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const handleTurnstileExpire = useCallback(() => {
    setTurnstileToken("");
  }, []);

  function handleRoulette() {
    setSpinning(true);
    const pick = spinRoulette(body);
    setDareKey(pick.dareKey);
    setBody(pick.prompt);
    setError(null);
    setTimeout(() => setSpinning(false), 320);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;

    const trimmed = body.trim();
    if (trimmed.length < 2) {
      setError("Escribe un mensaje o toca 🎲 Ruleta para inspirarte.");
      return;
    }

    setSending(true);
    setError(null);

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle,
          dareKey,
          body: trimmed,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "No pudimos enviar tu mensaje.");
        setResetTurnstile((n) => n + 1);
        return;
      }

      setSent(true);
      setBody("");
      setTurnstileToken("");
      setResetTurnstile((n) => n + 1);
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setSending(false);
    }
  }

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("") || handle.slice(0, 2).toUpperCase();

  if (sent) {
    return (
      <div className="surface-card mx-auto w-full max-w-md rounded-3xl p-7 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-[var(--fg-primary)]">
          ¡Flechazo enviado en secreto!
        </h1>
        <p className="mt-2 text-sm text-[var(--fg-secondary)]">
          Tu mensaje con el reto{" "}
          <span className="font-bold text-[var(--fg-primary)]">
            {selectedDare.emoji} {selectedDare.label}
          </span>{" "}
          ya cayó en el buzón de{" "}
          <span className="font-bold text-[#FF2E7A]">@{handle}</span>. Estate
          pendiente de sus Stories 👀
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setSent(false)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-5 py-3.5 text-sm font-bold text-[var(--fg-primary)] transition hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" />
            Mandar otro reto anónimo
          </button>

          <Link
            href="/"
            className="brand-gradient inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" />
            Crea tu propio enlace de Flechazo IG
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      {/* Profile Header Card */}
      <div className="surface-card overflow-hidden rounded-3xl">
        <div className="brand-gradient px-5 py-5 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={displayName}
                  width={52}
                  height={52}
                  className="h-13 w-13 shrink-0 rounded-full border-2 border-white/60 object-cover"
                />
              ) : (
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full border-2 border-white/60 bg-black/25 font-display text-lg font-extrabold text-white">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="truncate font-display text-xl font-extrabold leading-tight">
                  @{handle}
                </h1>
                <p className="truncate text-xs font-medium text-white/85">
                  Mándame un mensaje anónimo con reto
                </p>
              </div>
            </div>

            <div className="animate-streak shrink-0 rounded-2xl bg-black/25 px-3 py-2 text-center backdrop-blur-sm">
              <div className="flex items-center justify-center gap-1 text-sm font-extrabold">
                <Flame className="h-4 w-4 fill-amber-300 text-amber-300" />
                <span>{streak}</span>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                Racha
              </p>
            </div>
          </div>

          {streak > 0 && (
            <p className="mt-3 rounded-xl bg-black/20 px-3 py-1.5 text-center text-xs font-semibold text-white/95">
              🔥 Lleva {streak} {streak === 1 ? "reto cumplido" : "retos cumplidos"} al hilo
              {bestStreak > streak ? ` (récord: ${bestStreak})` : ""}. ¿Puedes rompérsela?
            </p>
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              1. Elige el reto
            </span>
            <button
              id="roulette-btn"
              type="button"
              onClick={handleRoulette}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED]/12 px-3 py-1.5 text-xs font-extrabold text-[#7C3AED] transition hover:bg-[#7C3AED]/20 dark:bg-[#7C3AED]/25 dark:text-violet-300"
            >
              <Dices
                className={`h-4 w-4 transition-transform duration-300 ${
                  spinning ? "rotate-180 scale-110" : ""
                }`}
              />
              🎲 Ruleta
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {DARES.map((dare) => {
              const active = dare.key === dareKey;
              return (
                <button
                  key={dare.key}
                  type="button"
                  onClick={() => setDareKey(dare.key)}
                  className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs font-bold transition sm:text-sm ${
                    active
                      ? "border-[#FF2E7A] bg-[#FF2E7A]/10 text-[var(--fg-primary)] ring-1 ring-[#FF2E7A]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--fg-secondary)] hover:border-[#FF2E7A]/40"
                  }`}
                >
                  <span className="text-base">{dare.emoji}</span>
                  <span className="leading-tight">{dare.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="anonymous-message"
                className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]"
              >
                2. Tu mensaje anónimo
              </label>
              <span
                className={`text-xs font-bold ${
                  remaining < 20
                    ? "text-rose-500"
                    : "text-[var(--fg-muted)]"
                }`}
              >
                {remaining}
              </span>
            </div>

            <textarea
              id="anonymous-message"
              value={body}
              onChange={(e) => setBody(e.target.value.slice(0, 200))}
              rows={4}
              maxLength={200}
              placeholder={selectedDare.placeholder}
              className="w-full resize-none rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 text-base text-[var(--fg-primary)] outline-none transition placeholder:text-[var(--fg-muted)]/70 focus:border-[#FF2E7A] focus:ring-2 focus:ring-[#FF2E7A]/20"
            />
          </div>

          <TurnstileWidget
            onVerify={handleTurnstileVerify}
            onExpire={handleTurnstileExpire}
            resetTrigger={resetTurnstile}
          />

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-rose-500/12 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              {error}
            </p>
          )}

          <button
            id="send-anonymous-btn"
            type="submit"
            disabled={sending || body.trim().length < 2}
            className="brand-gradient mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-[#FF2E7A]/25 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Enviando en secreto...
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                Enviar flechazo anónimo
              </>
            )}
          </button>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--fg-muted)]">
            <Lock className="h-3.5 w-3.5" />
            100% anónimo · Sin registro · @{handle} nunca sabrá quién fuiste
          </p>
        </form>
      </div>

      {/* Viral CTA footer */}
      <div className="mt-5 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FF2E7A] transition hover:underline"
        >
          <Sparkles className="h-4 w-4" />
          ¿Quieres recibir retos en tus Stories? Crea tu link gratis
        </Link>
      </div>
    </div>
  );
}
