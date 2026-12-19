import Link from "next/link";
import { ArrowRight, Flame, ShieldCheck, Sparkles } from "lucide-react";
import { BrandHeader } from "@/components/BrandHeader";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { LandingPreview } from "@/components/LandingPreview";
import { DARES } from "@/lib/dares";
import { getCurrentUser } from "@/lib/current-user";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-dvh flex-col">
      <BrandHeader
        rightSlot={
          user ? (
            <Link
              href={user.handle ? "/inbox" : "/onboarding"}
              className="brand-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:brightness-110"
            >
              Mi buzón
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : null
        }
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-16">
        {/* Hero Split */}
        <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[var(--fg-primary)] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.06]">
              Buzón anónimo con reto y racha para tus{" "}
              <span className="brand-gradient-text">Stories de IG</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--fg-secondary)] sm:text-lg">
              Pega tu link en Instagram, deja que tus amigos te manden mensajes
              anónimos con condición — selfie, rolita, foto #3 o sin rodeos — y
              demuestra cuánto aguanta tu 🔥 racha sin rajarte.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              {user ? (
                <Link
                  href={user.handle ? "/inbox" : "/onboarding"}
                  className="brand-gradient inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 text-base font-bold text-white shadow-lg shadow-[#FF2E7A]/25 transition hover:brightness-110"
                >
                  Ir a mi buzón {user.handle ? `(@${user.handle})` : ""}
                  <ArrowRight className="h-5 w-5" />
                </Link>
              ) : (
                <GoogleSignInButton
                  id="hero-google-signin-btn"
                  label="Iniciar sesión con Google"
                  callbackUrl="/inbox"
                  className="w-full sm:w-auto"
                />
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--fg-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Gratis y sin bajar apps
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-[#FF2E7A]" />
                Tarjetas 9:16 listas para IG
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#7C3AED]" />
                Tus amigos no necesitan cuenta
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <LandingPreview />
          </div>
        </section>

        {/* How it works — 3 clean steps */}
        <section className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            {
              step: "1",
              title: "Saca tu link único",
              desc: "Entra con Google, aparta tu flechazoig.com/@tuusuario y pégalo como Sticker de Enlace en Stories.",
            },
            {
              step: "2",
              title: "Recibe retos anónimos",
              desc: "Tus amigos eligen 1 de 6 retos (o giran la 🎲 Ruleta) y mandan su mensaje en segundos sin registrarse.",
            },
            {
              step: "3",
              title: "Cumple y sube tu racha",
              desc: "Cada reto cumplido suma +1 a tu 🔥 racha y genera tu tarjeta PNG 9:16 lista para Instagram. Si saltas, vuelve a 0.",
            },
          ].map((item) => (
            <div key={item.step} className="surface-card rounded-3xl p-5">
              <span className="brand-gradient inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-extrabold text-white">
                {item.step}
              </span>
              <h2 className="mt-3 font-display text-lg font-bold text-[var(--fg-primary)]">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-secondary)]">
                {item.desc}
              </p>
            </div>
          ))}
        </section>

        {/* 6 Dares Strip */}
        <section className="mt-12">
          <p className="mb-3 text-center text-xs font-bold uppercase tracking-widest text-[var(--fg-muted)]">
            Los 6 retos incluidos
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {DARES.map((dare) => (
              <span
                key={dare.key}
                className="surface-card inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-[var(--fg-primary)] sm:text-sm"
              >
                <span>{dare.emoji}</span>
                <span>{dare.label}</span>
              </span>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-6 text-center text-xs text-[var(--fg-muted)]">
        <p>
          © {new Date().getFullYear()} Flechazo IG ·{" "}
          <span className="font-semibold text-[var(--fg-secondary)]">
            flechazoig.com
          </span>{" "}
          · Hecho para Historias de Instagram
        </p>
      </footer>
    </div>
  );
}
