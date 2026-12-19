import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/current-user";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { claimHandleSchema, validateHandle } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Necesitas iniciar sesión con Google." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = claimHandleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Ingresa un @usuario válido." },
      { status: 400 }
    );
  }

  const validation = validateHandle(parsed.data.handle);
  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const db = getDb();

  // Check if taken by someone else
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.handle, validation.normalized))
    .limit(1);

  if (existing && existing.id !== user.id) {
    return NextResponse.json(
      { error: "Ese @usuario ya fue tomado. Intenta con otro." },
      { status: 409 }
    );
  }

  try {
    const [updated] = await db
      .update(users)
      .set({
        handle: validation.normalized,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning({
        id: users.id,
        handle: users.handle,
      });

    return NextResponse.json({
      ok: true,
      handle: updated.handle,
    });
  } catch (err: unknown) {
    const pgCode = (err as { code?: string })?.code;
    if (pgCode === "23505") {
      return NextResponse.json(
        { error: "Ese @usuario ya fue tomado. Intenta con otro." },
        { status: 409 }
      );
    }
    console.error("[api/handle/claim] DB error:", err);
    return NextResponse.json(
      { error: "No pudimos guardar tu @usuario. Intenta de nuevo." },
      { status: 500 }
    );
  }
}
