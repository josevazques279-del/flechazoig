import { describe, it, expect } from "vitest";
import {
  normalizeHandle,
  validateHandle,
  sanitizeMessageBody,
  containsSevereAbuse,
  createMessageSchema,
} from "../validation";
import {
  hashIp,
  getRateLimitWindowKey,
  evaluateRateLimitCount,
  RATE_LIMIT_MAX_REQUESTS,
} from "../security";
import { computeNextStreak } from "../streak";

describe("Handle normalization and validation", () => {
  it("normalizes leading @, whitespace, and uppercase letters", () => {
    expect(normalizeHandle("  @Valeria.MX  ")).toBe("valeria.mx");
    expect(normalizeHandle("@@@Carlos_99")).toBe("carlos_99");
  });

  it("accepts valid handles", () => {
    expect(validateHandle("valeria.mx")).toEqual({
      valid: true,
      normalized: "valeria.mx",
    });
    expect(validateHandle("@sofia_2026")).toEqual({
      valid: true,
      normalized: "sofia_2026",
    });
  });

  it("rejects too short, too long, consecutive punctuation, and reserved handles", () => {
    expect(validateHandle("ab").valid).toBe(false);
    expect(validateHandle("a".repeat(21)).valid).toBe(false);
    expect(validateHandle("val..mx").valid).toBe(false);
    expect(validateHandle(".valeria").valid).toBe(false);
    expect(validateHandle("inbox").valid).toBe(false);
    expect(validateHandle("api").valid).toBe(false);
    expect(validateHandle("onboarding").valid).toBe(false);
  });
});

describe("Text sanitization and abuse filter", () => {
  it("strips HTML tags and control characters without breaking normal text", () => {
    expect(sanitizeMessageBody("  <b>Hola</b> <script>alert(1)</script> mundo!  ")).toBe(
      "Hola alert(1) mundo!"
    );
    expect(sanitizeMessageBody("Línea 1\n\n\n\nLínea 2")).toBe(
      "Línea 1\n\nLínea 2"
    );
  });

  it("blocks severe hate speech and self-harm phrases including leetspeak", () => {
    expect(containsSevereAbuse("mátate ya")).toBe(true);
    expect(containsSevereAbuse("m4tat3 ahorita")).toBe(true);
    expect(containsSevereAbuse("kys bro")).toBe(true);
  });

  it("allows friendly/spicy Mexican Spanish messages", () => {
    expect(
      containsSevereAbuse("¿Volverías a salir con tu último crush si te escribiera hoy?")
    ).toBe(false);
    expect(
      containsSevereAbuse("Pon la rola que más escuchas cuando estás triste 🎵")
    ).toBe(false);
  });

  it("validates full message payload with Zod", () => {
    const ok = createMessageSchema.safeParse({
      handle: "@valeria.mx",
      dareKey: "selfie",
      body: "Muestra tu cara ahorita mismo 👀",
    });
    expect(ok.success).toBe(true);

    const tooLong = createMessageSchema.safeParse({
      handle: "valeria.mx",
      dareKey: "raw",
      body: "a".repeat(201),
    });
    expect(tooLong.success).toBe(false);
  });
});

describe("Rate limiting and IP privacy", () => {
  it("hashes IP deterministically with salt and never contains raw IP", () => {
    const ip = "203.0.113.42";
    const h1 = hashIp(ip, "salt-a");
    const h2 = hashIp(ip, "salt-a");
    const h3 = hashIp(ip, "salt-b");

    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).not.toContain(ip);
    expect(h1).toHaveLength(64);
  });

  it("computes stable 10-minute window keys", () => {
    const t0 = 1_700_000_000_000;
    const t1 = t0 + 60_000; // +1 min, same bucket
    const t2 = t0 + 11 * 60_000; // +11 min, next bucket
    expect(getRateLimitWindowKey(t0)).toBe(getRateLimitWindowKey(t1));
    expect(getRateLimitWindowKey(t0)).not.toBe(getRateLimitWindowKey(t2));
  });

  it("allows up to RATE_LIMIT_MAX_REQUESTS and blocks above it", () => {
    const ok = evaluateRateLimitCount(RATE_LIMIT_MAX_REQUESTS);
    expect(ok.allowed).toBe(true);
    expect(ok.remaining).toBe(0);

    const blocked = evaluateRateLimitCount(RATE_LIMIT_MAX_REQUESTS + 1);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});

describe("Streak state transitions", () => {
  it("increments streak and updates bestStreak on complete", () => {
    expect(computeNextStreak(0, 0, "complete")).toEqual({
      newStatus: "done",
      newStreak: 1,
      newBestStreak: 1,
    });
    expect(computeNextStreak(2, 5, "complete")).toEqual({
      newStatus: "done",
      newStreak: 3,
      newBestStreak: 5,
    });
    expect(computeNextStreak(5, 5, "complete")).toEqual({
      newStatus: "done",
      newStreak: 6,
      newBestStreak: 6,
    });
  });

  it("resets streak to 0 while preserving bestStreak on skip", () => {
    expect(computeNextStreak(7, 7, "skip")).toEqual({
      newStatus: "skipped",
      newStreak: 0,
      newBestStreak: 7,
    });
    expect(computeNextStreak(0, 3, "skip")).toEqual({
      newStatus: "skipped",
      newStreak: 0,
      newBestStreak: 3,
    });
  });
});
