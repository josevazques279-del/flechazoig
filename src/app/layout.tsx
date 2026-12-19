import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://flechazoig.com";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Flechazo IG — Buzón anónimo con reto y racha para Instagram",
    template: "%s | Flechazo IG",
  },
  description:
    "Crea tu enlace anónimo para Historias de Instagram, recibe mensajes con reto, mantén tu racha viva y descarga tarjetas 9:16 listas para subir.",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "es_MX",
    url: appUrl,
    siteName: "Flechazo IG",
    title: "Flechazo IG — Buzón anónimo con reto y racha",
    description:
      "Pega tu enlace en Instagram Stories, cumple los retos anónimos de tus amigos y sube tu racha.",
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "Flechazo IG — Buzón anónimo con reto + racha",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Flechazo IG — Buzón anónimo con reto y racha",
    description:
      "Pega tu enlace en Instagram Stories, cumple los retos anónimos y presume tu racha.",
    images: ["/og-default.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8F5FF" },
    { media: "(prefers-color-scheme: dark)", color: "#0F0B17" },
  ],
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('flechazo-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-MX"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${spaceGrotesk.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh antialiased selection:bg-[#FF2E7A] selection:text-white">
        {children}
      </body>
    </html>
  );
}
