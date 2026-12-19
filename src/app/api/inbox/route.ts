import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/current-user";
import { getDb } from "@/db";
import { messages } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const filter = req.nextUrl.searchParams.get("filter") ?? "all";
  const db = getDb();

  const whereClause =
    filter === "pending"
      ? and(eq(messages.userId, user.id), eq(messages.status, "pending"))
      : filter === "done"
        ? and(eq(messages.userId, user.id), eq(messages.status, "done"))
        : eq(messages.userId, user.id);

  try {
    const items = await db
      .select({
        id: messages.id,
        dareKey: messages.dareKey,
        body: messages.body,
        status: messages.status,
        createdAt: messages.createdAt,
        resolvedAt: messages.resolvedAt,
      })
      .from(messages)
      .where(whereClause)
      .orderBy(desc(messages.createdAt))
      .limit(100);

    return NextResponse.json({
      user: {
        id: user.id,
        handle: user.handle,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        streak: user.streak,
        bestStreak: user.bestStreak,
        isPro: user.isPro,
      },
      messages: items,
    });
  } catch (err) {
    console.error("[api/inbox] DB error:", err);
    return NextResponse.json(
      { error: "No pudimos cargar tu bandeja." },
      { status: 500 }
    );
  }
}
