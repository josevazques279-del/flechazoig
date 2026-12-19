import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { normalizeHandle } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ handle: string }> }
) {
  const { handle: rawHandle } = await context.params;
  const handle = normalizeHandle(decodeURIComponent(rawHandle));

  let displayName = `@${handle}`;
  let streak = 0;

  try {
    const db = getDb();
    const [user] = await db
      .select({
        displayName: users.displayName,
        streak: users.streak,
      })
      .from(users)
      .where(eq(users.handle, handle))
      .limit(1);

    if (user) {
      displayName = user.displayName;
      streak = user.streak;
    }
  } catch {
    // Graceful fallback if DB is momentarily unavailable
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #0F0B17 0%, #24103B 55%, #4A1038 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              fontSize: "34px",
              fontWeight: 800,
            }}
          >
            <div
              style={{
                width: "60px",
                height: "60px",
                borderRadius: "18px",
                background: "linear-gradient(135deg, #FF2E7A, #7C3AED)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "32px",
              }}
            >
              💘
            </div>
            <span>Flechazo IG</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "14px 28px",
              borderRadius: "999px",
              background: "rgba(255, 46, 122, 0.2)",
              border: "2px solid rgba(255, 46, 122, 0.65)",
              fontSize: "28px",
              fontWeight: 800,
              color: "#FFE4F0",
            }}
          >
            {`🔥 Racha actual: ${streak}`}
          </div>
        </div>

        {/* Center */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "32px",
              fontWeight: 700,
              color: "#FF7AB0",
            }}
          >
            Mándale un mensaje anónimo con reto a
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "76px",
              fontWeight: 900,
              letterSpacing: "-2px",
              lineHeight: 1.05,
            }}
          >
            {`@${handle}`}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "30px",
              color: "#CFC5E5",
            }}
          >
            {`${displayName} • Elige 1 de 6 retos o gira la ruleta sin registrarte`}
          </div>
        </div>

        {/* Bottom */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "14px",
              fontSize: "22px",
              fontWeight: 700,
            }}
          >
            <span
              style={{
                padding: "10px 22px",
                borderRadius: "999px",
                background: "rgba(255,255,255,0.12)",
              }}
            >
              🤳 Selfie
            </span>
            <span
              style={{
                padding: "10px 22px",
                borderRadius: "999px",
                background: "rgba(255,255,255,0.12)",
              }}
            >
              🎵 1 canción
            </span>
            <span
              style={{
                padding: "10px 22px",
                borderRadius: "999px",
                background: "rgba(255,255,255,0.12)",
              }}
            >
              📸 Foto #3
            </span>
            <span
              style={{
                padding: "10px 22px",
                borderRadius: "999px",
                background: "rgba(255,255,255,0.12)",
              }}
            >
              ⚡ Solo SÍ o NO
            </span>
          </div>

          <div
            style={{
              fontSize: "26px",
              fontWeight: 800,
              color: "#FF7AB0",
            }}
          >
            flechazoig.com
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
