"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Download, Share2, X, Check } from "lucide-react";
import {
  STORY_THEMES,
  renderCompletedStoryCanvas,
  renderLinkStickerCanvas,
} from "@/lib/story-card";

const emptySubscribe = () => () => {};
const getCanShareClient = () =>
  typeof navigator !== "undefined" && typeof navigator.share === "function";
const getCanShareServer = () => false;

interface StoryCardModalProps {
  open: boolean;
  onClose: () => void;
  mode: "completed" | "sticker";
  handle: string;
  streak: number;
  dareKey?: string;
  body?: string;
}

export function StoryCardModal({
  open,
  onClose,
  mode,
  handle,
  streak,
  dareKey = "raw",
  body = "",
}: StoryCardModalProps) {
  const [themeId, setThemeId] = useState<string>(STORY_THEMES[0].id);
  const canShare = useSyncExternalStore(
    emptySubscribe,
    getCanShareClient,
    getCanShareServer
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    if (mode === "completed") {
      renderCompletedStoryCanvas(canvasRef.current, {
        handle,
        dareKey,
        body,
        streak,
        themeId,
      });
    } else {
      renderLinkStickerCanvas(canvasRef.current, {
        handle,
        streak,
        themeId,
      });
    }
  }, [open, mode, handle, dareKey, body, streak, themeId]);

  if (!open) return null;

  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download =
      mode === "completed"
        ? `flechazo-reto-${handle}.png`
        : `flechazo-link-${handle}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setStatusMsg("PNG 9:16 descargado (1080×1920)");
    setTimeout(() => setStatusMsg(null), 2600);
  }

  async function handleShare() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!blob) return;
      const file = new File([blob], `flechazo-${handle}.png`, {
        type: "image/png",
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Flechazo IG",
          text:
            mode === "completed"
              ? `¡Reto cumplido! Llevo racha de ${streak} en flechazoig.com/@${handle}`
              : `Mándame un reto anónimo en flechazoig.com/@${handle}`,
          files: [file],
        });
      } else {
        handleDownload();
      }
    } catch {
      // User cancelled share sheet
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Generador de tarjeta 9:16 para Instagram Stories"
    >
      <div className="surface-card relative flex max-h-[94dvh] w-full max-w-md flex-col overflow-y-auto rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--fg-primary)]">
              {mode === "completed"
                ? "Tarjeta 9:16 lista para Stories"
                : "Fondo 9:16 para tu Sticker"}
            </h2>
            <p className="text-xs text-[var(--fg-secondary)]">
              Formato HD 1080×1920 px — elige tu fondo y súbela a IG.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-surface-muted)] text-[var(--fg-primary)] transition hover:opacity-80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Canvas Preview */}
        <div className="mx-auto mb-4 w-full max-w-[230px] overflow-hidden rounded-2xl shadow-xl ring-1 ring-black/10">
          <canvas
            ref={canvasRef}
            id="story-card-canvas"
            className="aspect-[9/16] w-full block"
          />
        </div>

        {/* 4 Gradient Theme Pickers */}
        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            Fondo degradado
          </p>
          <div className="grid grid-cols-4 gap-2">
            {STORY_THEMES.map((t) => {
              const active = t.id === themeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  className={`flex flex-col items-center gap-1 rounded-2xl p-1.5 text-xs font-medium transition ${
                    active
                      ? "ring-2 ring-[#FF2E7A] bg-[var(--bg-surface-muted)]"
                      : "hover:bg-[var(--bg-surface-muted)]"
                  }`}
                >
                  <span
                    className="h-8 w-full rounded-xl"
                    style={{
                      background: `linear-gradient(135deg, ${t.stops[0]}, ${t.stops[1]}, ${t.stops[2]})`,
                    }}
                  />
                  <span className="text-[11px] text-[var(--fg-secondary)]">
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {statusMsg && (
          <div className="mb-3 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
            <Check className="h-4 w-4" />
            {statusMsg}
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            id="download-story-png-btn"
            type="button"
            onClick={handleDownload}
            className="brand-gradient inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-110 active:scale-[0.99]"
          >
            <Download className="h-4 w-4" />
            Descargar PNG 9:16
          </button>
          {canShare && (
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm font-bold text-[var(--fg-primary)] transition hover:opacity-90"
            >
              <Share2 className="h-4 w-4" />
              Compartir
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
