import { redirect } from "next/navigation";
import { BrandHeader } from "@/components/BrandHeader";
import { OnboardingClient } from "@/components/OnboardingClient";
import { getCurrentUser } from "@/lib/current-user";
import { normalizeHandle } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/");
  }
  if (user.handle) {
    redirect("/inbox");
  }

  const rawSuggestion = user.email.split("@")[0] ?? user.displayName;
  const suggested = normalizeHandle(rawSuggestion)
    .replace(/[^a-z0-9._]/g, "")
    .slice(0, 18);

  return (
    <div className="flex min-h-dvh flex-col">
      <BrandHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12">
        <OnboardingClient
          suggestedHandle={suggested.length >= 3 ? suggested : ""}
          displayName={user.displayName}
        />
      </main>
    </div>
  );
}
