import { NextResponse } from "next/server";
import { checkDbConnection } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbOk = await checkDbConnection();

  if (!dbOk) {
    return NextResponse.json(
      { status: "error", db: "disconnected" },
      { status: 503 }
    );
  }

  return NextResponse.json({ status: "ok", db: "connected" }, { status: 200 });
}
