"use client";

import { useState } from "react";
import { DARES, type DareKey } from "@/lib/dares";
import { Flame, CheckCircle2, Sparkles } from "lucide-react";

const SAMPLE_MESSAGES: Record<DareKey, string> = {
  selfie: "Muestra tu cara ahorita mismo sin filtro y di en qué estabas pensando 👀",
  song: "Pon la rola que te recuerda a alguien que todavía no superas 🎶",
  gallery: "Sin hacer trampa: sube la foto #3 de tu galería ahorita mismo",
  video: "Cuenta en 5 segundos cuál es tu red flag más grande",
  yesno: "¿Volverías a salir con tu último crush si te escribiera hoy?",
  raw: "Di la inicial de la persona que más te trae de cabeza últimamente",
};

export function LandingPreview() {
  const [selected, setSelected] = useState<DareKey>("selfie");
  const activeDare = DARES.find((d) => d.key === selected) ?? DARES[0];

  return (
    <div className="relative mx-auto w-full max-w-sm">
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-[#FF2E7A]/20 via-fuchsia-500/15 to-[#7C3AED]/20 blur-2xl"
      />

      {/* Interactive Mockup Card */}
      <div className="surface-card relative overflow-hidden rounded-[2rem] p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-white">
              VA
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[var(--fg-primary)]">
                @valeria.mx
              </p>
              <p className="truncate text-xs text-[var(--fg-muted)]">
                flechazoig.com/@valeria.mx
              </p>
            </div>
          </div>

          <span className="animate-streak inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FF2E7A]/12 px-3 py-1 text-xs font-extrabold text-[#FF2E7A]">
            <Flame className="h-3.5 w-3.5 fill-[#FF2E7A]" />
            Racha 7
          </span>
        </div>

        {/* Interactive Dare Chips */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {DARES.map((dare) => {
            const isSelected = dare.key === selected;
            return (
              <button
                key={dare.key}
                type="button"
                onClick={() => setSelected(dare.key)}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                  isSelected
                    ? "brand-gradient text-white shadow-sm"
                    : "bg-[var(--bg-surface-muted)] text-[var(--fg-secondary)] hover:opacity-80"
                }`}
              >
                {dare.emoji} {dare.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Preview Card */}
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)]">
          <div className="brand-gradient px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-white">
            {activeDare.emoji} {activeDare.label}
          </div>
          <div className="p-5 text-center">
            <p className="font-display text-base font-bold leading-snug text-[var(--fg-primary)]">
              “{SAMPLE_MESSAGES[selected]}”
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3.5 py-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              RETO CUMPLIDO ✓ · Tarjeta 9:16
            </div>
          </div>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--fg-muted)]">
          <Sparkles className="h-3.5 w-3.5 text-[#FF2E7A]" />
          Toca cualquier reto para ver cómo llega a tu buzón
        </p>
      </div>
    </div>
  );
}
