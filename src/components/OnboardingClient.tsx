"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, XCircle, ArrowRight } from "lucide-react";
import { normalizeHandle } from "@/lib/validation";

interface OnboardingClientProps {
  suggestedHandle: string;
  displayName: string;
}

export function OnboardingClient({
  suggestedHandle,
  displayName,
}: OnboardingClientProps) {
  const router = useRouter();
  const [input, setInput] = useState(suggestedHandle);
  const [checking, setChecking] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const normalized = normalizeHandle(input);

  useEffect(() => {
    if (!normalized) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const res = await fetch(
          `/api/handle/check?handle=${encodeURIComponent(normalized)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as {
          available: boolean;
          error?: string;
        };
        setAvailable(data.available);
        setFeedback(
          data.available
            ? "¡Disponible! Nadie lo ha apartado."
            : (data.error ?? "No disponible.")
        );
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setAvailable(null);
        }
      } finally {
        setChecking(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [normalized]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!available || submitting) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/handle/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle: normalized }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setAvailable(false);
        setFeedback(data.error ?? "No pudimos apartar ese usuario.");
        return;
      }
      router.push("/inbox");
      router.refresh();
    } catch {
      setFeedback("Error de red. Intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="surface-card mx-auto w-full max-w-md rounded-3xl p-6 sm:p-8"
    >
      <p className="text-sm font-semibold text-[#FF2E7A]">
        ¡Hola, {displayName.split(" ")[0]}! 👋
      </p>
      <h1 className="mt-1 font-display text-2xl font-extrabold text-[var(--fg-primary)] sm:text-3xl">
        Elige tu @usuario único
      </h1>
      <p className="mt-2 text-sm text-[var(--fg-secondary)]">
        Este será el enlace que vas a pegar en tus Historias de Instagram.
      </p>

      <div className="mt-6">
        <label
          htmlFor="handle-input"
          className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]"
        >
          Tu enlace de Flechazo IG
        </label>
        <div className="flex items-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 focus-within:border-[#FF2E7A] focus-within:ring-2 focus-within:ring-[#FF2E7A]/20">
          <span className="select-none text-sm font-semibold text-[var(--fg-muted)]">
            flechazoig.com/@
          </span>
          <input
            id="handle-input"
            type="text"
            value={input}
            onChange={(e) => {
              const nextVal = e.target.value;
              setInput(nextVal);
              if (!normalizeHandle(nextVal)) {
                setAvailable(null);
                setFeedback(null);
              }
            }}
            placeholder="tuusuario"
            maxLength={20}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-base font-bold text-[var(--fg-primary)] outline-none placeholder:text-[var(--fg-muted)]/60"
          />
          {checking && (
            <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[var(--fg-muted)]" />
          )}
          {!checking && available === true && (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
          )}
          {!checking && available === false && (
            <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
          )}
        </div>

        {feedback && (
          <p
            className={`mt-2 text-xs font-semibold ${
              available
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {feedback}
          </p>
        )}
      </div>

      <button
        id="claim-handle-btn"
        type="submit"
        disabled={!available || checking || submitting}
        className="brand-gradient mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base font-bold text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Apartando @{normalized}...
          </>
        ) : (
          <>
            Apartar @{normalized || "tuusuario"}
            <ArrowRight className="h-5 w-5" />
          </>
        )}
      </button>
    </form>
  );
}
