import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { validateHandle } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("handle") ?? "";
  const validation = validateHandle(raw);

  if (!validation.valid) {
    return NextResponse.json({
      available: false,
      normalized: validation.normalized,
      error: validation.error,
    });
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.handle, validation.normalized))
      .limit(1);

    if (existing) {
      return NextResponse.json({
        available: false,
        normalized: validation.normalized,
        error: "Ese @usuario ya está ocupado. Prueba otro.",
      });
    }

    return NextResponse.json({
      available: true,
      normalized: validation.normalized,
    });
  } catch (err) {
    console.error("[api/handle/check] DB error:", err);
    return NextResponse.json(
      { available: false, error: "Error verificando disponibilidad." },
      { status: 500 }
    );
  }
}
