import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { BrandHeader } from "@/components/BrandHeader";
import { InboxClient } from "@/components/InboxClient";
import { getCurrentUser } from "@/lib/current-user";
import { getDb } from "@/db";
import { messages } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/");
  }
  if (!user.handle) {
    redirect("/onboarding");
  }

  const db = getDb();
  const rows = await db
    .select({
      id: messages.id,
      dareKey: messages.dareKey,
      body: messages.body,
      status: messages.status,
      createdAt: messages.createdAt,
      resolvedAt: messages.resolvedAt,
    })
    .from(messages)
    .where(eq(messages.userId, user.id))
    .orderBy(desc(messages.createdAt))
    .limit(100);

  const serializedMessages = rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
  }));

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://flechazoig.com";

  return (
    <div className="flex min-h-dvh flex-col">
      <BrandHeader />
      <main className="flex-1">
        <InboxClient
          initialUser={{
            id: user.id,
            handle: user.handle,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
            streak: user.streak,
            bestStreak: user.bestStreak,
            isPro: user.isPro,
          }}
          initialMessages={serializedMessages}
          appUrl={appUrl}
        />
      </main>
    </div>
  );
}
