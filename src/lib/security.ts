import crypto from "crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

export const RATE_LIMIT_MAX_REQUESTS = 10;
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

export function hashIp(ip: string, salt?: string): string {
  const effectiveSalt =
    salt ?? process.env.IP_HASH_SALT ?? "dev-only-flechazo-salt";
  return crypto
    .createHash("sha256")
    .update(`${effectiveSalt}:${ip.trim()}`)
    .digest("hex");
}

export function getClientIp(headers: Headers): string {
  const cfIp = headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  return "127.0.0.1";
}

export function getRateLimitWindowKey(nowMs: number = Date.now()): string {
  const bucket = Math.floor(nowMs / RATE_LIMIT_WINDOW_MS);
  return `m10:${bucket}`;
}

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
}

export function evaluateRateLimitCount(
  count: number,
  nowMs: number = Date.now()
): RateLimitResult {
  const allowed = count <= RATE_LIMIT_MAX_REQUESTS;
  const remaining = Math.max(0, RATE_LIMIT_MAX_REQUESTS - count);
  const windowEnd =
    (Math.floor(nowMs / RATE_LIMIT_WINDOW_MS) + 1) * RATE_LIMIT_WINDOW_MS;
  const retryAfterSeconds = Math.max(1, Math.ceil((windowEnd - nowMs) / 1000));

  return {
    allowed,
    count,
    remaining,
    limit: RATE_LIMIT_MAX_REQUESTS,
    retryAfterSeconds,
  };
}

/**
 * Atomically increments the rate-limit bucket in PostgreSQL and checks the limit.
 */
export async function checkAndIncrementRateLimit(
  ipHash: string,
  nowMs: number = Date.now()
): Promise<RateLimitResult> {
  const db = getDb();
  const windowKey = getRateLimitWindowKey(nowMs);

  const [row] = await db
    .insert(rateLimits)
    .values({
      ipHash,
      windowKey,
      count: 1,
    })
    .onConflictDoUpdate({
      target: [rateLimits.ipHash, rateLimits.windowKey],
      set: {
        count: sql`${rateLimits.count} + 1`,
      },
    })
    .returning({ count: rateLimits.count });

  const count = row?.count ?? 1;
  return evaluateRateLimitCount(count, nowMs);
}

/**
 * Verifies Cloudflare Turnstile token when TURNSTILE_SECRET_KEY is configured.
 * Allows controlled bypass ONLY when secret is unset (local development or before Turnstile setup).
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp: string
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();

  if (!secret) {
    if (process.env.NODE_ENV === "production" && process.env.REQUIRE_TURNSTILE === "true") {
      return {
        ok: false,
        error: "Protección anti-spam no configurada en el servidor.",
      };
    }
    return { ok: true };
  }

  if (!token || token.trim().length < 5) {
    return {
      ok: false,
      error: "Completa la verificación anti-bots antes de enviar.",
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.append("secret", secret);
    formData.append("response", token);
    formData.append("remoteip", remoteIp);

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
      }
    );

    if (!res.ok) {
      return { ok: false, error: "No pudimos validar la verificación anti-bots." };
    }

    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return {
        ok: false,
        error: "La verificación expiró o falló. Intenta de nuevo.",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Error de conexión al verificar anti-bots. Intenta otra vez.",
    };
  }
}
