import { getDare } from "./dares";

export interface StoryTheme {
  id: string;
  name: string;
  stops: [string, string, string];
  accent: string;
}

export const STORY_THEMES: readonly StoryTheme[] = [
  {
    id: "flechazo",
    name: "Flechazo",
    stops: ["#FF2E7A", "#C026D3", "#7C3AED"],
    accent: "#FFE4F0",
  },
  {
    id: "medianoche",
    name: "Medianoche",
    stops: ["#0F0B17", "#3B1366", "#FF2E7A"],
    accent: "#FFD1E6",
  },
  {
    id: "atardecer",
    name: "Atardecer",
    stops: ["#FF512F", "#DD2476", "#6D28D9"],
    accent: "#FFEDD5",
  },
  {
    id: "neon",
    name: "Neón",
    stops: ["#0EA5E9", "#7C3AED", "#EC4899"],
    accent: "#E0F2FE",
  },
] as const;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: StoryTheme
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, theme.stops[0]);
  grad.addColorStop(0.52, theme.stops[1]);
  grad.addColorStop(1, theme.stops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft ambient light orbs
  const orb1 = ctx.createRadialGradient(w * 0.2, h * 0.16, 20, w * 0.2, h * 0.16, 460);
  orb1.addColorStop(0, "rgba(255,255,255,0.22)");
  orb1.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, w, h);

  const orb2 = ctx.createRadialGradient(w * 0.85, h * 0.82, 20, w * 0.85, h * 0.82, 520);
  orb2.addColorStop(0, "rgba(15,11,23,0.34)");
  orb2.addColorStop(1, "rgba(15,11,23,0)");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, w, h);
}

export interface CompletedStoryOptions {
  handle: string;
  dareKey: string;
  body: string;
  streak: number;
  themeId?: string;
}

/**
 * Renders a crisp 1080x1920 (9:16) PNG card ready for Instagram Stories.
 */
export function renderCompletedStoryCanvas(
  canvas: HTMLCanvasElement,
  opts: CompletedStoryOptions
): void {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const theme =
    STORY_THEMES.find((t) => t.id === opts.themeId) ?? STORY_THEMES[0];
  const dare = getDare(opts.dareKey);

  drawBackground(ctx, W, H, theme);

  // Top brand pill
  ctx.save();
  drawRoundedRect(ctx, W / 2 - 220, 148, 440, 78, 39);
  ctx.fillStyle = "rgba(15, 11, 23, 0.34)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 34px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("💘 FLECHAZO IG", W / 2, 188);
  ctx.restore();

  // Main Card
  const cardX = 86;
  const cardY = 470;
  const cardW = W - 172;
  const cardH = 860;

  ctx.save();
  ctx.shadowColor = "rgba(15, 11, 23, 0.38)";
  ctx.shadowBlur = 64;
  ctx.shadowOffsetY = 28;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 54);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.restore();

  // Card header strip
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, 180, 54);
  const headerGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + 180);
  headerGrad.addColorStop(0, "#171026");
  headerGrad.addColorStop(1, "#2E174C");
  ctx.fillStyle = headerGrad;
  ctx.fill();
  // Square off bottom corners of header strip
  ctx.fillRect(cardX, cardY + 126, cardW, 54);

  // Dare condition label
  ctx.fillStyle = "#FF7AB0";
  ctx.font = "700 28px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CONDICIÓN DEL RETO", W / 2, cardY + 62);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${dare.emoji} ${dare.label}`, W / 2, cardY + 122);
  ctx.restore();

  // Message text inside card
  ctx.save();
  ctx.fillStyle = "#171026";
  ctx.font = "700 54px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = wrapLines(ctx, `“${opts.body}”`, cardW - 120, 6);
  const lineHeight = 74;
  const startY = cardY + 180 + (cardH - 310) / 2 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, startY + i * lineHeight);
  });
  ctx.restore();

  // Stamp: RETO CUMPLIDO ✓
  ctx.save();
  const stampW = 460;
  const stampH = 82;
  const stampX = W / 2 - stampW / 2;
  const stampY = cardY + cardH - 124;
  drawRoundedRect(ctx, stampX, stampY, stampW, stampH, 41);
  const stampGrad = ctx.createLinearGradient(stampX, stampY, stampX + stampW, stampY);
  stampGrad.addColorStop(0, "#10B981");
  stampGrad.addColorStop(1, "#059669");
  ctx.fillStyle = stampGrad;
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 34px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RETO CUMPLIDO ✓", W / 2, stampY + stampH / 2 + 2);
  ctx.restore();

  // Streak badge below card
  ctx.save();
  const streakY = cardY + cardH + 74;
  drawRoundedRect(ctx, W / 2 - 260, streakY, 520, 96, 48);
  ctx.fillStyle = "rgba(15, 11, 23, 0.45)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 40px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `🔥 Racha actual: ${opts.streak} ${opts.streak === 1 ? "reto" : "retos"}`,
    W / 2,
    streakY + 49
  );
  ctx.restore();

  // Footer CTA
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = "700 34px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Rétame en flechazoig.com/@${opts.handle}`, W / 2, H - 156);
  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "600 26px system-ui, -apple-system, sans-serif";
  ctx.fillText("100% anónimo • intenta romper mi racha", W / 2, H - 104);
  ctx.restore();
}

export interface LinkStickerOptions {
  handle: string;
  streak: number;
  themeId?: string;
}

/**
 * Renders a 1080x1920 (9:16) Story background with space for Instagram's Link Sticker.
 */
export function renderLinkStickerCanvas(
  canvas: HTMLCanvasElement,
  opts: LinkStickerOptions
): void {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const theme =
    STORY_THEMES.find((t) => t.id === opts.themeId) ?? STORY_THEMES[0];

  drawBackground(ctx, W, H, theme);

  // Header
  ctx.save();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("💘 FLECHAZO IG", W / 2, 230);

  ctx.font = "800 84px system-ui, -apple-system, sans-serif";
  ctx.fillText("Mándame un reto", W / 2, 430);
  ctx.fillText("anónimo 👀", W / 2, 530);

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = "600 38px system-ui, -apple-system, sans-serif";
  ctx.fillText("Elige 1 de 6 retos y te contesto en Stories", W / 2, 620);
  ctx.restore();

  // Streak highlight pill
  ctx.save();
  drawRoundedRect(ctx, W / 2 - 290, 700, 580, 108, 54);
  ctx.fillStyle = "rgba(15, 11, 23, 0.42)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.32)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 42px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    opts.streak > 0
      ? `🔥 Llevo ${opts.streak} ${opts.streak === 1 ? "reto seguido" : "retos seguidos"}`
      : "🔥 ¿Puedes romper mi racha?",
    W / 2,
    755
  );
  ctx.restore();

  // Placeholder box for IG Link Sticker
  ctx.save();
  const boxW = 760;
  const boxH = 220;
  const boxX = W / 2 - boxW / 2;
  const boxY = 930;
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 44);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fill();
  ctx.setLineDash([18, 14]);
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 34px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("👇 PEGA AQUÍ TU STICKER DE ENLACE 👇", W / 2, boxY + 86);
  ctx.font = "800 38px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = theme.accent;
  ctx.fillText(`flechazoig.com/@${opts.handle}`, W / 2, boxY + 148);
  ctx.restore();

  // 6 Dare pills preview
  const tags = ["🤳 Selfie", "🎵 1 canción", "📸 Foto #3", "🎥 Video", "⚡ SÍ o NO", "😏 Sin rodeos"];
  ctx.save();
  ctx.font = "700 30px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  tags.forEach((tag, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const pw = 340;
    const ph = 78;
    const px = W / 2 - pw - 16 + col * (pw + 32);
    const py = 1280 + row * (ph + 24);
    drawRoundedRect(ctx, px, py, pw, ph, 39);
    ctx.fillStyle = "rgba(15, 11, 23, 0.34)";
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(tag, px + pw / 2, py + ph / 2 + 2);
  });
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = "700 32px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`@${opts.handle} • flechazoig.com`, W / 2, H - 120);
  ctx.restore();
}
