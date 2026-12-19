export interface DareDefinition {
  key: DareKey;
  emoji: string;
  label: string;
  shortLabel: string;
  placeholder: string;
  accent: string;
}

export const DARE_KEYS = [
  "selfie",
  "song",
  "gallery",
  "video",
  "yesno",
  "raw",
] as const;

export type DareKey = (typeof DARE_KEYS)[number];

export const DARES: readonly DareDefinition[] = [
  {
    key: "selfie",
    emoji: "🤳",
    label: "Responde con selfie",
    shortLabel: "Con selfie",
    placeholder: "Pregúntale algo que tenga que contestar con su cara actual...",
    accent: "#FF2E7A",
  },
  {
    key: "song",
    emoji: "🎵",
    label: "Pon 1 canción",
    shortLabel: "Con 1 canción",
    placeholder: "¿Qué rolita le pedirías o qué situación quieres musicalizar?",
    accent: "#7C3AED",
  },
  {
    key: "gallery",
    emoji: "📸",
    label: "Foto #3 de tu galería",
    shortLabel: "Foto #3 galería",
    placeholder: "Rétale a mostrar la foto #3 de su carrete sin hacer trampa...",
    accent: "#EC4899",
  },
  {
    key: "video",
    emoji: "🎥",
    label: "Contesta en video",
    shortLabel: "En video",
    placeholder: "Mándale un reto o pregunta para que la conteste hablando a cámara...",
    accent: "#F97316",
  },
  {
    key: "yesno",
    emoji: "⚡",
    label: "Solo SÍ o NO",
    shortLabel: "Solo SÍ o NO",
    placeholder: "Tírale una pregunta directa que solo se pueda responder SÍ o NO...",
    accent: "#10B981",
  },
  {
    key: "raw",
    emoji: "😏",
    label: "Sin rodeos",
    shortLabel: "Sin rodeos",
    placeholder: "Suelta la pregunta incómoda o confesión que nunca te atreviste...",
    accent: "#EF4444",
  },
] as const;

export const DARE_MAP: Record<DareKey, DareDefinition> = Object.fromEntries(
  DARES.map((d) => [d.key, d])
) as Record<DareKey, DareDefinition>;

export function getDare(key: string): DareDefinition {
  if (key in DARE_MAP) {
    return DARE_MAP[key as DareKey];
  }
  return DARE_MAP.raw;
}

export interface RouletteItem {
  dareKey: DareKey;
  prompt: string;
}

export const ROULETTE_POOL: readonly RouletteItem[] = [
  {
    dareKey: "selfie",
    prompt: "Muestra tu cara ahorita mismo sin filtro y di en qué estabas pensando.",
  },
  {
    dareKey: "selfie",
    prompt: "¿Con quién te gustaría estar ahorita? Contesta con selfie seria.",
  },
  {
    dareKey: "song",
    prompt: "La canción que mejor describe tu situación sentimental hoy.",
  },
  {
    dareKey: "song",
    prompt: "Pon la rola que te recuerda a alguien que todavía no superas.",
  },
  {
    dareKey: "gallery",
    prompt: "Sube la foto #3 de tu galería y explica el contexto sin mentir.",
  },
  {
    dareKey: "gallery",
    prompt: "No borres nada: foto #3 de tu carrete ahorita mismo.",
  },
  {
    dareKey: "video",
    prompt: "Cuenta en 5 segundos la última vez que te pusiste nervioso por alguien.",
  },
  {
    dareKey: "video",
    prompt: "¿Cuál es tu red flag más grande? Dilo viendo a la cámara.",
  },
  {
    dareKey: "yesno",
    prompt: "¿Volverías a salir con tu último crush si te escribiera hoy?",
  },
  {
    dareKey: "yesno",
    prompt: "¿Alguna vez stalkeaste a alguien de tus seguidores esta semana?",
  },
  {
    dareKey: "yesno",
    prompt: "¿Te gusta alguien que probablemente va a ver esta historia?",
  },
  {
    dareKey: "raw",
    prompt: "Di la inicial de la persona que más te trae de cabeza últimamente.",
  },
  {
    dareKey: "raw",
    prompt: "¿Qué es lo más atrevido que has hecho por llamar la atención de alguien?",
  },
  {
    dareKey: "raw",
    prompt: "Confiesa algo que tus amigos cercanos todavía no saben de ti.",
  },
];

export function spinRoulette(previousPrompt?: string): RouletteItem {
  const candidates = previousPrompt
    ? ROULETTE_POOL.filter((item) => item.prompt !== previousPrompt)
    : ROULETTE_POOL;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx] ?? ROULETTE_POOL[0];
}
