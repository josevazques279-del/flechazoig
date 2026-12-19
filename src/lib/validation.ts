import { z } from "zod";
import { DARE_KEYS } from "./dares";

export const RESERVED_HANDLES = new Set([
  "api",
  "inbox",
  "onboarding",
  "login",
  "signin",
  "signout",
  "signup",
  "auth",
  "admin",
  "dashboard",
  "settings",
  "profile",
  "account",
  "privacy",
  "privacidad",
  "terms",
  "terminos",
  "help",
  "ayuda",
  "about",
  "pro",
  "pricing",
  "checkout",
  "billing",
  "webhook",
  "webhooks",
  "health",
  "status",
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
  "flechazo",
  "flechazoig",
  "support",
  "soporte",
  "static",
  "_next",
]);

export const HANDLE_REGEX = /^[a-z0-9](?:[a-z0-9._]{1,18}[a-z0-9])?$/;

export function normalizeHandle(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, "")
    .toLowerCase()
    .replace(/\s+/g, "");
}

export interface HandleValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export function validateHandle(raw: string): HandleValidationResult {
  const normalized = normalizeHandle(raw);

  if (normalized.length < 3) {
    return {
      valid: false,
      normalized,
      error: "Tu @usuario debe tener al menos 3 caracteres.",
    };
  }
  if (normalized.length > 20) {
    return {
      valid: false,
      normalized,
      error: "Tu @usuario puede tener máximo 20 caracteres.",
    };
  }
  if (!HANDLE_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error:
        "Usa solo letras minúsculas, números, puntos o guiones bajos (sin empezar ni terminar con punto o guion).",
    };
  }
  if (normalized.includes("..") || normalized.includes("__")) {
    return {
      valid: false,
      normalized,
      error: "No uses dos puntos o dos guiones bajos seguidos.",
    };
  }
  if (RESERVED_HANDLES.has(normalized)) {
    return {
      valid: false,
      normalized,
      error: "Ese @usuario está reservado. Elige otro.",
    };
  }

  return { valid: true, normalized };
}

/**
 * Strips control characters, HTML tags, and collapses excessive whitespace
 * to prevent XSS and layout abuse.
 */
export function sanitizeMessageBody(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Basic hate speech / severe harassment / self-harm filter (Spanish & English).
 * Normalizes accents and common leetspeak substitutions before checking.
 */
const BLOCKED_PATTERNS: RegExp[] = [
  /\bmatat[e3]\b/i,
  /\bsuicidat[e3]\b/i,
  /\bmueret[e3]\b/i,
  /\bojala\s+t[e3]\s+mueras\b/i,
  /\bviolar(te|la|lo)?\b/i,
  /\bnazi\b/i,
  /\bput[o0]\s+negr[o0]\b/i,
  /\bmaric[o0]n\s+d[e3]\s+mierda\b/i,
  /\bpinche\s+indio\b/i,
  /\bkill\s+yourself\b/i,
  /\bkys\b/i,
  /\bnigg[ae3]r\b/i,
  /\bfagg?[o0]t\b/i,
  /\bpedofil[oa]\b/i,
  /\bdoxx?(ear|eo)?\b/i,
];

function normalizeForFilter(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[@4]/g, "a")
    .replace(/[1!]/g, "i")
    .replace(/0/g, "o")
    .replace(/3/g, "e")
    .replace(/\$/g, "s");
}

export function containsSevereAbuse(text: string): boolean {
  const normalized = normalizeForFilter(text);
  return BLOCKED_PATTERNS.some((pattern) => pattern.test(normalized));
}

export const createMessageSchema = z.object({
  handle: z.string().min(1).max(32),
  dareKey: z.enum(DARE_KEYS),
  body: z
    .string()
    .transform((val) => sanitizeMessageBody(val))
    .refine((val) => val.length >= 2, {
      message: "Escribe un mensaje de al menos 2 caracteres.",
    })
    .refine((val) => val.length <= 200, {
      message: "El mensaje no puede pasar de 200 caracteres.",
    })
    .refine((val) => !containsSevereAbuse(val), {
      message:
        "Tu mensaje incluye lenguaje de odio o acoso grave y no puede enviarse.",
    }),
  turnstileToken: z.string().optional(),
});

export const patchMessageSchema = z.object({
  action: z.enum(["complete", "skip"]),
});

export const claimHandleSchema = z.object({
  handle: z.string().min(1).max(32),
});
