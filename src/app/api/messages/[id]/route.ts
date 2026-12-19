import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/current-user";
import { getDb } from "@/db";
import { messages } from "@/db/schema";
import { patchMessageSchema } from "@/lib/validation";
import { resolveMessageWithStreak } from "@/lib/streak";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = patchMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Acción inválida. Usa 'complete' o 'skip'." },
      { status: 400 }
    );
  }

  try {
    const result = await resolveMessageWithStreak(
      user.id,
      id,
      parsed.data.action
    );

    if (!result.ok) {
      if (result.code === "NOT_FOUND") {
        return NextResponse.json(
          { error: "Mensaje no encontrado." },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { error: "Este reto ya fue resuelto antes." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: result.data.message,
      streak: result.data.streak,
      bestStreak: result.data.bestStreak,
    });
  } catch (err) {
    console.error("[api/messages/[id]] PATCH error:", err);
    return NextResponse.json(
      { error: "Error actualizando el reto." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  try {
    const db = getDb();
    const deleted = await db
      .delete(messages)
      .where(and(eq(messages.id, id), eq(messages.userId, user.id)))
      .returning({ id: messages.id });

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "Mensaje no encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("[api/messages/[id]] DELETE error:", err);
    return NextResponse.json(
      { error: "No pudimos eliminar el mensaje." },
      { status: 500 }
    );
  }
}
