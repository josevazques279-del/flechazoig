"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getIsDarkClient(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getIsDarkServer(): boolean | null {
  return null;
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(
    subscribe,
    getIsDarkClient,
    getIsDarkServer
  );

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("flechazo-theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
    listeners.forEach((cb) => cb());
  }

  return (
    <button
      id="theme-toggle-btn"
      type="button"
      onClick={toggle}
      aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={dark ? "Modo claro" : "Modo oscuro"}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-primary)] transition hover:scale-105 hover:border-[#FF2E7A]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7A]"
    >
      {dark === null ? (
        <span className="h-4 w-4" />
      ) : dark ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4 text-[#7C3AED]" />
      )}
    </button>
  );
}
