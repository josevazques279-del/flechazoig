import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { BrandHeader } from "@/components/BrandHeader";
import { PublicSendClient } from "@/components/PublicSendClient";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { normalizeHandle } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface HandlePageProps {
  params: Promise<{ handle: string }>;
}

export async function generateMetadata({
  params,
}: HandlePageProps): Promise<Metadata> {
  const { handle: raw } = await params;
  const decoded = decodeURIComponent(raw);
  const clean = normalizeHandle(decoded);

  return {
    title: `Mándale un reto anónimo a @${clean}`,
    description: `Elige 1 de 6 retos o gira la ruleta y mándale un mensaje 100% anónimo a @${clean} en Flechazo IG.`,
    openGraph: {
      title: `Mándale un reto anónimo a @${clean} | Flechazo IG`,
      description: `Intenta romper la racha de @${clean}. Sin registro y 100% anónimo.`,
      images: [
        {
          url: `/api/og/${encodeURIComponent(clean)}`,
          width: 1200,
          height: 630,
          alt: `Buzón anónimo de @${clean} en Flechazo IG`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `Reta a @${clean} en Flechazo IG`,
      description: `Mándale un mensaje anónimo con reto sin registrarte.`,
      images: [`/api/og/${encodeURIComponent(clean)}`],
    },
  };
}

export default async function PublicHandlePage({ params }: HandlePageProps) {
  const { handle: raw } = await params;
  const decoded = decodeURIComponent(raw);

  // Automatic redirect if someone visits /@handle or uppercase variant
  if (decoded.startsWith("@") || decoded !== decoded.toLowerCase()) {
    const clean = normalizeHandle(decoded);
    if (clean) {
      redirect(`/${clean}`);
    }
  }

  const handle = normalizeHandle(decoded);

  let profile: {
    handle: string | null;
    displayName: string;
    avatarUrl: string | null;
    streak: number;
    bestStreak: number;
  } | null = null;

  try {
    const db = getDb();
    const [found] = await db
      .select({
        handle: users.handle,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        streak: users.streak,
        bestStreak: users.bestStreak,
      })
      .from(users)
      .where(eq(users.handle, handle))
      .limit(1);
    profile = found ?? null;
  } catch {
    profile = null;
  }

  if (!profile || !profile.handle) {
    return (
      <div className="flex min-h-dvh flex-col">
        <BrandHeader />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-14 text-center">
          <div className="surface-card w-full rounded-3xl p-8">
            <p className="text-4xl">👀</p>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-[var(--fg-primary)]">
              @{handle || "usuario"} aún no existe
            </h1>
            <p className="mt-2 text-sm text-[var(--fg-secondary)]">
              ¿Es tu usuario de Instagram? Apártalo ahorita mismo antes de que
              alguien más te lo gane.
            </p>
            <Link
              href="/"
              className="brand-gradient mt-6 inline-flex w-full items-center justify-center rounded-2xl px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110"
            >
              Apartar @{handle || "miusuario"} gratis
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <BrandHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-8 sm:py-12">
        <PublicSendClient
          handle={profile.handle}
          displayName={profile.displayName}
          avatarUrl={profile.avatarUrl}
          streak={profile.streak}
          bestStreak={profile.bestStreak}
        />
      </main>
    </div>
  );
}
