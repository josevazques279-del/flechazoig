import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { messages, users } from "@/db/schema";
import { createMessageSchema, normalizeHandle } from "@/lib/validation";
import {
  checkAndIncrementRateLimit,
  getClientIp,
  hashIp,
  verifyTurnstileToken,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = createMessageSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstErr =
      parsed.error.issues[0]?.message ?? "Revisa tu mensaje e intenta de nuevo.";
    return NextResponse.json({ error: firstErr }, { status: 400 });
  }

  const { handle, dareKey, body, turnstileToken } = parsed.data;
  const normalizedHandle = normalizeHandle(handle);

  const clientIp = getClientIp(req.headers);

  // 1. Verify Turnstile (when configured)
  const turnstile = await verifyTurnstileToken(turnstileToken, clientIp);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error ?? "Verificación anti-bots requerida." },
      { status: 400 }
    );
  }

  // 2. Rate limit by SHA-256(salt + IP) — never store raw IP
  const ipHash = hashIp(clientIp);
  try {
    const rl = await checkAndIncrementRateLimit(ipHash);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error:
            "Mandaste muchos flechazos seguidos. Espera unos minutos e intenta otra vez.",
          retryAfterSeconds: rl.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }
  } catch (err) {
    console.error("[api/messages] Rate limit error:", err);
    return NextResponse.json(
      { error: "Servicio temporalmente ocupado. Intenta en un momento." },
      { status: 503 }
    );
  }

  // 3. Find recipient and insert message
  try {
    const db = getDb();
    const [recipient] = await db
      .select({ id: users.id, handle: users.handle })
      .from(users)
      .where(eq(users.handle, normalizedHandle))
      .limit(1);

    if (!recipient) {
      return NextResponse.json(
        { error: "No encontramos este buzón." },
        { status: 404 }
      );
    }

    const [created] = await db
      .insert(messages)
      .values({
        userId: recipient.id,
        dareKey,
        body,
        status: "pending",
        senderIpHash: ipHash,
      })
      .returning({
        id: messages.id,
        dareKey: messages.dareKey,
        createdAt: messages.createdAt,
      });

    return NextResponse.json(
      {
        ok: true,
        id: created.id,
        dareKey: created.dareKey,
        createdAt: created.createdAt,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[api/messages] Insert error:", err);
    return NextResponse.json(
      { error: "No pudimos enviar tu mensaje. Intenta de nuevo." },
      { status: 500 }
    );
  }
}
