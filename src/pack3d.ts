import type { HoloRarity } from "./types";

export type PackVisualTier = "starter" | "lv1" | "lv2" | "lv3" | "daily";

export interface Pack3DSceneOptions {
  container: HTMLElement;
  tier: PackVisualTier;
  title: string;
  subtitle: string;
  weatherChip: string;
  highestRarity: HoloRarity;
  packVariantIndex?: number;
  reducedMotion?: boolean;
  onSpin?: (velocity: number) => void;
  onTearProgress?: (progress01: number) => void;
  onTearComplete?: () => void;
}

export interface Pack3DController {
  setPackVariant(index: number, title?: string): void;
  pulseEntrance(): void;
  triggerQuickRip(): void;
  dispose(): void;
}

export interface HoloTiltHandle {
  updateRarity(rarity: HoloRarity, starLevel?: 1 | 2 | 3): void;
  pulseUpgrade(): void;
  dispose(): void;
}

// ============================================================================
// SHARED MOTION & ENVIRONMENT HELPERS (ZERO INLINE STYLE ATTRIBUTE MUTATIONS)
// ============================================================================

interface PersistentAnimEntry {
  effect: KeyframeEffect;
  anim: Animation;
}

const animMap = new WeakMap<Element, PersistentAnimEntry>();

function detectReducedMotion(explicit?: boolean): boolean {
  if (typeof explicit === "boolean") return explicit;
  if (
    typeof document !== "undefined" &&
    document.documentElement?.dataset?.reducedMotion === "true"
  ) {
    return true;
  }
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return false;
}

function applyKeyframeState(el: Element, frame: Keyframe): void {
  try {
    if (typeof KeyframeEffect === "undefined" || typeof Animation === "undefined") {
      return;
    }
    const existing = animMap.get(el);
    if (existing) {
      existing.effect.setKeyframes([frame]);
      return;
    }
    const effect = new KeyframeEffect(el, [frame], {
      duration: 1,
      fill: "forwards",
    });
    const anim = new Animation(effect, document.timeline);
    anim.play();
    animMap.set(el, { effect, anim });
  } catch {
    // Safe no-op in headless/non-WAAPI test runners
  }
}

function releaseKeyframeState(el: Element): void {
  const existing = animMap.get(el);
  if (!existing) return;
  try {
    existing.anim.cancel();
  } catch {
    // Ignore cancel errors
  }
  animMap.delete(el);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

// ============================================================================
// PART 1: PROCEDURAL HIGH-RES PACK TEXTURES (768x1080 ALBEDO + 512x512 MAPS)
// ============================================================================

interface TierPalette {
  bgDeep: string;
  bgMid: string;
  bgBright: string;
  accentMain: string;
  accentSub: string;
  foilTint: [number, number, number];
  crestGlyph: string;
  editionTag: string;
}

const TIER_PALETTES: Record<PackVisualTier, TierPalette> = {
  starter: {
    bgDeep: "#05070E",
    bgMid: "#0E1628",
    bgBright: "#152538",
    accentMain: "#7FD1C1",
    accentSub: "#C9A45C",
    foilTint: [0.5, 0.82, 0.76],
    crestGlyph: "B",
    editionTag: "Boot Wafer Casket",
  },
  lv1: {
    bgDeep: "#05070E",
    bgMid: "#0D1528",
    bgBright: "#15233E",
    accentMain: "#7FB2D8",
    accentSub: "#C9A45C",
    foilTint: [0.5, 0.7, 0.85],
    crestGlyph: "C",
    editionTag: "Cryo Silicon Array",
  },
  lv2: {
    bgDeep: "#05070E",
    bgMid: "#14100E",
    bgBright: "#2C1D12",
    accentMain: "#D8863E",
    accentSub: "#E2C280",
    foilTint: [0.85, 0.64, 0.36],
    crestGlyph: "R",
    editionTag: "Redline Copper Casket",
  },
  lv3: {
    bgDeep: "#05070E",
    bgMid: "#120F0A",
    bgBright: "#30220E",
    accentMain: "#E2C280",
    accentSub: "#C9A45C",
    foilTint: [0.89, 0.76, 0.48],
    crestGlyph: "O",
    editionTag: "Black Gold Overclock",
  },
  daily: {
    bgDeep: "#05070E",
    bgMid: "#091C1D",
    bgBright: "#113332",
    accentMain: "#7FD1C1",
    accentSub: "#E2C280",
    foilTint: [0.5, 0.82, 0.76],
    crestGlyph: "J",
    editionTag: "Jade Audit Casket",
  },
};

const RARITY_HDR_COLORS: Record<
  HoloRarity,
  { core: [number, number, number]; outer: [number, number, number]; cssHex: string }
> = {
  common: {
    core: [0.78, 0.84, 0.9],
    outer: [0.46, 0.58, 0.7],
    cssHex: "#94A3B8",
  },
  rare: {
    core: [0.5, 0.7, 0.85],
    outer: [0.79, 0.64, 0.36],
    cssHex: "#7FB2D8",
  },
  phantom: {
    core: [0.89, 0.76, 0.5],
    outer: [0.5, 0.82, 0.76],
    cssHex: "#C9A45C",
  },
  legendary: {
    core: [0.95, 0.92, 0.84],
    outer: [0.85, 0.53, 0.24],
    cssHex: "#E2C280",
  },
};

const SANS_STACK = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif';
const SERIF_STACK = '"Noto Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function drawWaferPhotolithographyGrid(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  accentHex: string
): void {
  ctx.save();
  ctx.strokeStyle = "rgba(201, 164, 92, 0.09)";
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = step; x < W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 120);
    ctx.lineTo(x, H - 88);
    ctx.stroke();
  }
  for (let y = 144; y < H - 88; y += step) {
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(W - 32, y);
    ctx.stroke();
  }

  // Orthogonal gold PCB bus traces & solder via nodes along outer wafer margins
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = 1.8;
  const traces: Array<Array<[number, number]>> = [
    [
      [64, 268],
      [64, 344],
      [96, 376],
      [96, 456],
    ],
    [
      [W - 64, 268],
      [W - 64, 344],
      [W - 96, 376],
      [W - 96, 456],
    ],
    [
      [64, 796],
      [64, 720],
      [96, 688],
      [96, 616],
    ],
    [
      [W - 64, 796],
      [W - 64, 720],
      [W - 96, 688],
      [W - 96, 616],
    ],
  ];
  ctx.fillStyle = "#E2C280";
  for (const pts of traces) {
    ctx.beginPath();
    pts.forEach(([px, py], idx) => {
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    const last = pts[pts.length - 1]!;
    ctx.beginPath();
    ctx.arc(last[0], last[1], 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function renderFrontPackCanvas(
  tier: PackVisualTier,
  title: string,
  subtitle: string,
  weatherChip: string,
  variantIndex: number
): HTMLCanvasElement {
  const W = 768;
  const H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const pal = TIER_PALETTES[tier];
  const vIdx = ((variantIndex % 3) + 3) % 3;
  const lotCode = ["LOT A01", "LOT B02", "LOT C03"][vIdx] ?? "LOT A01";

  // 1. Obsidian Silicon-Wafer & Matte-Gold Foil Base Gradient
  const baseGrad = ctx.createLinearGradient(0, 0, W * 0.85, H);
  baseGrad.addColorStop(0, pal.bgDeep);
  baseGrad.addColorStop(0.28 + vIdx * 0.04, pal.bgMid);
  baseGrad.addColorStop(0.54, pal.bgBright);
  baseGrad.addColorStop(0.78, pal.bgMid);
  baseGrad.addColorStop(1, pal.bgDeep);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  drawWaferPhotolithographyGrid(ctx, W, H, pal.accentMain);

  // Subtle diagonal brushed gold/jade wafer sheen bands
  ctx.save();
  ctx.globalAlpha = 0.12;
  for (let i = -8; i < 18; i++) {
    const x0 = i * 92 + vIdx * 18;
    const bandGrad = ctx.createLinearGradient(x0, 0, x0 + 64, 0);
    bandGrad.addColorStop(0, "rgba(243,234,214,0)");
    bandGrad.addColorStop(0.5, pal.accentMain);
    bandGrad.addColorStop(1, "rgba(243,234,214,0)");
    ctx.fillStyle = bandGrad;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + 54, 0);
    ctx.lineTo(x0 - 240, H);
    ctx.lineTo(x0 - 294, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Radial core glow behind center 3-Bit Tribulation Compass medallion
  const auraGrad = ctx.createRadialGradient(W * 0.5, 520, 24, W * 0.5, 520, 340);
  auraGrad.addColorStop(0, pal.accentMain);
  auraGrad.addColorStop(0.35, pal.bgBright);
  auraGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = auraGrad;
  ctx.fillRect(0, 140, W, 760);
  ctx.restore();

  // 2. Top (v > 0.88 => y < 130) & Bottom (v < 0.08 => y > 994) Crimped Foil-Seal Bands
  const drawCrimpBand = (yStart: number, bandH: number) => {
    const cGrad = ctx.createLinearGradient(0, yStart, W, yStart);
    cGrad.addColorStop(0, "#080C18");
    cGrad.addColorStop(0.24, "#4A402E");
    cGrad.addColorStop(0.5, "#C9A45C");
    cGrad.addColorStop(0.76, "#4A402E");
    cGrad.addColorStop(1, "#080C18");
    ctx.save();
    ctx.globalAlpha = 0.46;
    ctx.fillStyle = cGrad;
    ctx.fillRect(0, yStart, W, bandH);

    // Fine vertical heat-crimp teeth
    for (let x = 0; x < W; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? "rgba(243, 234, 214, 0.24)" : "rgba(0, 0, 0, 0.48)";
      ctx.fillRect(x, yStart, 4, bandH);
    }
    // Horizontal weld bar
    ctx.fillStyle = "rgba(226, 194, 128, 0.32)";
    ctx.fillRect(0, yStart + bandH * 0.5 - 2, W, 3);
    ctx.restore();
  };
  drawCrimpBand(0, 118);
  drawCrimpBand(996, 84);

  // Top gold-leaf wafer header between crimp & laser tear line
  ctx.save();
  ctx.font = `700 18px ${SANS_STACK}`;
  ctx.fillStyle = "rgba(243, 234, 214, 0.88)";
  ctx.textAlign = "left";
  ctx.fillText("BLACK GOLD · WAFER CASKET", 44, 152);
  ctx.textAlign = "right";
  ctx.fillStyle = pal.accentMain;
  ctx.fillText(lotCode, W - 44, 152);
  ctx.restore();

  // 3. Laser-Etched Perforated Tear-Line at v = 0.83 (y = 184)
  const tearY = Math.round((1 - 0.83) * H);
  ctx.save();
  const tearBandGrad = ctx.createLinearGradient(0, tearY - 22, 0, tearY + 22);
  tearBandGrad.addColorStop(0, "rgba(5, 7, 14, 0.86)");
  tearBandGrad.addColorStop(0.5, "rgba(14, 19, 36, 0.96)");
  tearBandGrad.addColorStop(1, "rgba(5, 7, 14, 0.86)");
  ctx.fillStyle = tearBandGrad;
  ctx.fillRect(0, tearY - 22, W, 44);

  // Dashed matte-gold perforation line
  ctx.strokeStyle = "#E2C280";
  ctx.lineWidth = 3.0;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(28, tearY + 15);
  ctx.lineTo(W - 28, tearY + 15);
  ctx.stroke();
  ctx.setLineDash([]);

  // Left physical cinnabar & gold-leaf V-notch indicator
  ctx.fillStyle = "#B8332A";
  ctx.beginPath();
  ctx.moveTo(0, tearY - 1);
  ctx.lineTo(28, tearY + 15);
  ctx.lineTo(0, tearY + 31);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#E2C280";
  ctx.beginPath();
  ctx.moveTo(0, tearY + 4);
  ctx.lineTo(20, tearY + 15);
  ctx.lineTo(0, tearY + 26);
  ctx.closePath();
  ctx.fill();

  // Crisp Tear Cue Text (zero emojis)
  ctx.font = `800 22px ${SANS_STACK}`;
  ctx.fillStyle = "#E2C280";
  ctx.textAlign = "center";
  ctx.fillText("SLIDE TO RIP  >>", W * 0.5, tearY + 5);
  ctx.restore();

  // 4. Double Matte-Gold Wafer Alignment Frame (tightened 4px-6px wafer radius)
  ctx.save();
  ctx.strokeStyle = pal.accentMain;
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, 36, 224, W - 72, 744, 6);
  ctx.stroke();

  ctx.strokeStyle = "#C9A45C";
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 48, 236, W - 96, 720, 4);
  ctx.stroke();

  // Corner silicon-wafer fiducial crosshairs & diamonds
  const corners: Array<[number, number]> = [
    [56, 244],
    [W - 56, 244],
    [56, 948],
    [W - 56, 948],
  ];
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = pal.accentSub;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 8);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 5. Rack Anomaly / Weather Plaque (y ~ 256, 4px wafer chamfer)
  if (weatherChip) {
    ctx.save();
    ctx.font = `700 22px ${SANS_STACK}`;
    const chipLabel = fitText(ctx, `“${weatherChip}”`, W - 180);
    const textW = ctx.measureText(chipLabel).width;
    const plaqueW = Math.max(220, textW + 52);
    const plaqueH = 46;
    const plaqueX = (W - plaqueW) * 0.5;
    const plaqueY = 256;

    drawRoundedRect(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 4);
    ctx.fillStyle = "rgba(5, 7, 14, 0.9)";
    ctx.fill();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = pal.accentMain;
    ctx.stroke();

    ctx.fillStyle = "#F3EAD6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(chipLabel, W * 0.5, plaqueY + plaqueH * 0.52);
    ctx.restore();
  }

  // 6. Center 3-Bit Tribulation Compass & Lithography Medallion (cx = 384, cy = 532)
  const cx = W * 0.5;
  const cy = 532;
  ctx.save();
  ctx.translate(cx, cy);

  // Sunburst wafer diffraction rays
  const spokeCount = 32;
  for (let i = 0; i < spokeCount; i++) {
    const ang = (i / spokeCount) * Math.PI * 2 + vIdx * 0.18;
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? pal.accentMain : pal.accentSub;
    ctx.globalAlpha = i % 4 === 0 ? 0.32 : 0.14;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-8, -198);
    ctx.lineTo(8, -198);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Concentric wafer compass rings + 64 degree ticks
  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = pal.accentMain;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(0, 0, 174, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  for (let t = 0; t < 64; t++) {
    const a = (t / 64) * Math.PI * 2;
    const r0 = t % 8 === 0 ? 156 : 165;
    ctx.strokeStyle = t % 8 === 0 ? "#E2C280" : pal.accentSub;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * 173, Math.sin(a) * 173);
    ctx.stroke();
  }

  ctx.strokeStyle = pal.accentSub;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 148, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 8-point rotated wafer die star polygon
  for (let pass = 0; pass < 2; pass++) {
    ctx.save();
    ctx.rotate((pass * Math.PI) / 4 + vIdx * 0.12);
    ctx.strokeStyle = pass === 0 ? "#E2C280" : pal.accentMain;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(-96, -96, 192, 192);
    ctx.restore();
  }

  // Dark obsidian wafer core medallion with cinnabar-gold seal frame
  const coreMedallion = ctx.createRadialGradient(0, -18, 12, 0, 0, 108);
  coreMedallion.addColorStop(0, pal.bgBright);
  coreMedallion.addColorStop(0.65, "#080C18");
  coreMedallion.addColorStop(1, "#05070E");
  ctx.fillStyle = coreMedallion;
  ctx.beginPath();
  ctx.arc(0, 0, 106, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4.2;
  ctx.strokeStyle = "#C9A45C";
  ctx.stroke();

  drawRoundedRect(ctx, -56, -64, 112, 104, 4);
  ctx.strokeStyle = "rgba(184, 51, 42, 0.82)";
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Center classical seal character
  ctx.fillStyle = "#F3EAD6";
  ctx.font = `600 84px ${SERIF_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(pal.crestGlyph, 0, -10);

  // Lower seal inscription plaque
  ctx.font = `700 15px ${SANS_STACK}`;
  ctx.fillStyle = "#E2C280";
  ctx.fillText("VOLT CIRCUIT · WAFER SEAL", 0, 66);
  ctx.restore();

  // 7. Edition Tag, Hot-Stamped Classical Title & Subtitle
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = `700 19px ${SANS_STACK}`;
  ctx.fillStyle = pal.accentMain;
  ctx.fillText(pal.editionTag, W * 0.5, 756);

  const rawTitle = title || "HOLO WAFER CASKET";
  const maxTitleW = W - 108;
  let titleFontPx = 54;
  ctx.font = `600 ${titleFontPx}px ${SERIF_STACK}`;
  while (titleFontPx > 28 && ctx.measureText(rawTitle).width > maxTitleW) {
    titleFontPx -= 2;
    ctx.font = `600 ${titleFontPx}px ${SERIF_STACK}`;
  }
  const cleanTitle = fitText(ctx, rawTitle, maxTitleW);
  ctx.lineWidth = Math.max(6, Math.round(titleFontPx * 0.185));
  ctx.strokeStyle = "rgba(5, 7, 14, 0.96)";
  ctx.lineJoin = "round";
  ctx.strokeText(cleanTitle, W * 0.5, 822);

  const titleGrad = ctx.createLinearGradient(0, 822 - titleFontPx, 0, 834);
  titleGrad.addColorStop(0, "#F3EAD6");
  titleGrad.addColorStop(0.52, "#E2C280");
  titleGrad.addColorStop(1, pal.accentMain);
  ctx.fillStyle = titleGrad;
  ctx.fillText(cleanTitle, W * 0.5, 822);

  if (subtitle) {
    const maxSubW = W - 124;
    let subFontPx = 23;
    ctx.font = `700 ${subFontPx}px ${SANS_STACK}`;
    while (subFontPx > 16 && ctx.measureText(subtitle).width > maxSubW) {
      subFontPx -= 1;
      ctx.font = `700 ${subFontPx}px ${SANS_STACK}`;
    }
    const cleanSub = fitText(ctx, subtitle, maxSubW);
    ctx.fillStyle = "rgba(243, 234, 214, 0.92)";
    ctx.fillText(cleanSub, W * 0.5, 872);
  }

  // Bottom wafer collector plaque
  drawRoundedRect(ctx, 142, 904, W - 284, 38, 4);
  ctx.fillStyle = "rgba(5, 7, 14, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(201, 164, 92, 0.58)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.font = `700 17px ${SANS_STACK}`;
  ctx.fillStyle = "#E2C280";
  ctx.fillText("3 HOLO UNIT CARDS · ROTATE TO INSPECT", W * 0.5, 929);
  ctx.restore();

  return canvas;
}

function renderBackPackCanvas(
  tier: PackVisualTier,
  variantIndex: number
): HTMLCanvasElement {
  const W = 768;
  const H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const pal = TIER_PALETTES[tier];
  const vIdx = ((variantIndex % 3) + 3) % 3;

  // Brushed obsidian silicon-wafer reverse foil base
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#05070E");
  bg.addColorStop(0.45, pal.bgMid);
  bg.addColorStop(1, "#080C18");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawWaferPhotolithographyGrid(ctx, W, H, pal.accentMain);

  // Top & Bottom Crimp Teeth
  const drawBackCrimp = (y0: number, h: number) => {
    ctx.fillStyle = "rgba(201, 164, 92, 0.2)";
    ctx.fillRect(0, y0, W, h);
    for (let x = 0; x < W; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? "rgba(243, 234, 214, 0.2)" : "rgba(0, 0, 0, 0.46)";
      ctx.fillRect(x, y0, 4, h);
    }
  };
  drawBackCrimp(0, 118);
  drawBackCrimp(996, 84);

  // Back Tear Perforation Line at y = 184
  ctx.save();
  ctx.strokeStyle = "rgba(226, 194, 128, 0.58)";
  ctx.lineWidth = 2.4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(24, 184);
  ctx.lineTo(W - 24, 184);
  ctx.stroke();
  ctx.restore();

  // Outer matte-gold wafer border
  ctx.save();
  ctx.strokeStyle = "rgba(201, 164, 92, 0.4)";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 42, 224, W - 84, 740, 6);
  ctx.stroke();
  ctx.restore();

  // Upper Inscription Plaque
  ctx.save();
  drawRoundedRect(ctx, 72, 256, W - 144, 116, 4);
  ctx.fillStyle = "rgba(5, 7, 14, 0.9)";
  ctx.fill();
  ctx.strokeStyle = pal.accentMain;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.font = `600 26px ${SERIF_STACK}`;
  ctx.fillStyle = "#F3EAD6";
  ctx.fillText("VOLT CIRCUIT · BLACK GOLD SERIES", W * 0.5, 304);
  ctx.font = `700 18px ${SANS_STACK}`;
  ctx.fillStyle = pal.accentMain;
  ctx.fillText(`CONTENTS: 3 HOLO UNITS · WAFER LOT 0x0${vIdx + 1}`, W * 0.5, 344);
  ctx.restore();

  // Rarity Seal-Rate Plaque
  ctx.save();
  drawRoundedRect(ctx, 72, 412, W - 144, 286, 4);
  ctx.fillStyle = "rgba(5, 7, 14, 0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(201, 164, 92, 0.36)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = `800 22px ${SANS_STACK}`;
  ctx.fillStyle = "#E2C280";
  ctx.fillText("WAFER DROP RATES", 104, 458);

  const rows: Array<[string, string, string]> = [
    ["Black Gold", "4.5%", "#E2C280"],
    ["Jade Master", "16.5%", "#7FD1C1"],
    ["Cryo Operative", "39.0%", "#7FB2D8"],
    ["Grid Runner", "40.0%", "#CBD5E1"],
  ];
  rows.forEach(([label, pct, col], idx) => {
    const ry = 512 + idx * 46;
    ctx.font = `700 20px ${SANS_STACK}`;
    ctx.fillStyle = col;
    ctx.textAlign = "left";
    ctx.fillText(label, 104, ry);

    ctx.textAlign = "right";
    ctx.font = `700 21px ${SANS_STACK}`;
    ctx.fillText(pct, W - 104, ry);

    ctx.fillStyle = "rgba(201, 164, 92, 0.14)";
    ctx.fillRect(104, ry + 12, W - 208, 1.5);
  });
  ctx.restore();

  // Bottom Row: Cinnabar Verification Seal (Left) + 3-Bit Binary Trigram Wafer Tally (Right)
  ctx.save();
  const sx = 200;
  const sy = 836;
  const sealGrad = ctx.createLinearGradient(sx - 92, sy - 64, sx + 92, sy + 64);
  sealGrad.addColorStop(0, "#9E2820");
  sealGrad.addColorStop(0.5, "#B8332A");
  sealGrad.addColorStop(1, "#7D1E18");
  drawRoundedRect(ctx, sx - 92, sy - 64, 184, 128, 4);
  ctx.fillStyle = sealGrad;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = "#E2C280";
  ctx.stroke();

  drawRoundedRect(ctx, sx - 80, sy - 52, 160, 104, 3);
  ctx.strokeStyle = "rgba(243, 234, 214, 0.72)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.font = `600 26px ${SERIF_STACK}`;
  ctx.fillStyle = "#F3EAD6";
  ctx.fillText("FACTORY SEAL", sx, sy - 6);
  ctx.font = `700 16px ${SANS_STACK}`;
  ctx.fillStyle = "#E2C280";
  ctx.fillText("RACK CONTROL", sx, sy + 28);

  // 3-Bit Binary Trigram Lithography Verification Plaque at right
  const bx = 348;
  const by = 772;
  const bw = 348;
  const bh = 128;
  drawRoundedRect(ctx, bx, by, bw, bh, 4);
  ctx.fillStyle = "rgba(5, 7, 14, 0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(201, 164, 92, 0.62)";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  drawRoundedRect(ctx, bx + 8, by + 8, bw - 16, bh - 16, 3);
  ctx.strokeStyle = "rgba(127, 209, 193, 0.24)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Four 3-bit binary Bagua trigrams (1 = continuous bus, 0 = split gate) + PCB solder vias
  const trigrams: Array<[number, number, number]> = [
    [1, 1, 1],
    [1, 0, 1],
    [0, 1, 0],
    [1, 1, 0],
  ];
  for (let t = 0; t < 4; t++) {
    const tri = trigrams[(t + vIdx) % trigrams.length]!;
    const tx = bx + 26 + t * 62;
    const ty0 = by + 26;
    const barLen = 44;
    const barH = 5.5;
    for (let row = 0; row < 3; row++) {
      const ry = ty0 + row * 15;
      ctx.fillStyle = row === 1 ? "#7FD1C1" : "#E2C280";
      if (tri[row] === 1) {
        ctx.fillRect(tx, ry, barLen, barH);
      } else {
        ctx.fillRect(tx, ry, 18, barH);
        ctx.fillRect(tx + 26, ry, 18, barH);
      }
      ctx.beginPath();
      ctx.arc(tx, ry + barH * 0.5, 2.2, 0, Math.PI * 2);
      ctx.arc(tx + barLen, ry + barH * 0.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Miniature cinnabar verification chop at far right of plaque
  drawRoundedRect(ctx, bx + bw - 68, by + 22, 44, 44, 3);
  ctx.fillStyle = "#B8332A";
  ctx.fill();
  ctx.strokeStyle = "#E2C280";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = "#F3EAD6";
  ctx.font = `600 22px ${SERIF_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("V", bx + bw - 46, by + 45);
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "#E2C280";
  ctx.font = `700 15px ${SANS_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText(`WAFER CHECKSUM · 0x403-${vIdx + 1}`, bx + bw * 0.5, by + bh - 18);
  ctx.restore();

  // Center Vertical Foil-Seal Fin Overlay (Authentic booster pack center weld seam)
  ctx.save();
  const finX = W * 0.5 - 22;
  const finW = 44;
  const finGrad = ctx.createLinearGradient(finX, 0, finX + finW, 0);
  finGrad.addColorStop(0, "rgba(0, 0, 0, 0.62)");
  finGrad.addColorStop(0.22, "rgba(226, 194, 128, 0.2)");
  finGrad.addColorStop(0.5, "rgba(5, 7, 14, 0.5)");
  finGrad.addColorStop(0.82, "rgba(226, 194, 128, 0.24)");
  finGrad.addColorStop(1, "rgba(0, 0, 0, 0.62)");
  ctx.fillStyle = finGrad;
  ctx.fillRect(finX, 0, finW, H);

  // Subtle knurled weld ticks along vertical fin
  ctx.fillStyle = "rgba(243, 234, 214, 0.12)";
  for (let y = 16; y < H; y += 12) {
    ctx.fillRect(finX + 8, y, finW - 16, 3);
  }
  ctx.restore();

  return canvas;
}

/**
 * Generates 512x512 Holo Optical Mask:
 * R = Rainbow Diffraction Intensity
 * G = Radial/Guilloche Phase Angle
 * B = Pinpoint Micro-Glitter Sparkle Lattice
 */
function buildHoloMaskData(size = 512): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = 1 - y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const idx = (y * size + x) * 4;

      // Distance from center crest (u=0.5, v=0.507)
      const dx = u - 0.5;
      const dy = (v - 0.507) * (1080 / 768);
      const dist = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);

      // Crest ring + sunburst + border filigree + title hot-stamp zones
      let holo = 0.12;
      if (dist > 0.14 && dist < 0.34) {
        holo = 0.88;
      } else if (dist <= 0.14) {
        holo = 0.52;
      }
      // Filigree border frame
      if (
        (Math.abs(u - 0.5) > 0.41 && Math.abs(u - 0.5) < 0.46 && v > 0.11 && v < 0.8) ||
        ((Math.abs(v - 0.78) < 0.018 || Math.abs(v - 0.13) < 0.018) && Math.abs(u - 0.5) < 0.46)
      ) {
        holo = Math.max(holo, 0.84);
      }
      // Laser tear line & title hot-stamp zone
      if (Math.abs(v - 0.83) < 0.015) {
        holo = 0.95;
      } else if (v > 0.21 && v < 0.29 && Math.abs(u - 0.5) < 0.36) {
        holo = Math.max(holo, 0.72);
      }

      // Guilloche grating phase
      const phase =
        0.5 +
        0.5 *
          Math.sin(dist * 48.0 + Math.sin(ang * 8.0) * 1.8);

      // Deterministic pseudo-random pinpoint glitter grains
      const hash =
        Math.imul(x * 73856093, 19349663) ^ Math.imul(y * 83492791, 2971215073);
      const rand01 = ((hash >>> 0) % 10000) / 10000;
      const glitter = rand01 > 0.88 ? Math.round(((rand01 - 0.88) / 0.12) * 255) : 0;

      data[idx] = Math.round(clamp(holo, 0, 1) * 255);
      data[idx + 1] = Math.round(clamp(phase, 0, 1) * 255);
      data[idx + 2] = glitter;
      data[idx + 3] = 255;
    }
  }
  return data;
}

/**
 * Generates 512x512 Crimp Ridges & Mylar Creases Normal + Roughness Map:
 * R = Normal X (0..255 => -1..+1)
 * G = Normal Y (0..255 => -1..+1)
 * B = Roughness (0..255)
 * A = Metallic Sheen Weight
 */
function buildNormalRoughnessData(size = 512): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = 1 - y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const idx = (y * size + x) * 4;

      let nx = 0;
      let ny = 0;
      let roughness = 0.26;

      // Top (v > 0.88) & Bottom (v < 0.08) vertical heat-seal crimp ridges
      if (v > 0.885 || v < 0.078) {
        nx += Math.cos(u * Math.PI * 192) * 0.68;
        ny += Math.sin(v * Math.PI * 40) * 0.16;
        roughness = 0.36;
      }

      // Weld transition crease at v = 0.885 and v = 0.08
      const topSeam = Math.exp(-Math.pow((v - 0.885) / 0.008, 2));
      const botSeam = Math.exp(-Math.pow((v - 0.078) / 0.008, 2));
      ny += (v > 0.885 ? 0.55 : -0.55) * topSeam;
      ny += (v > 0.078 ? 0.55 : -0.55) * botSeam;

      // Subtle diagonal corner Mylar tension creases
      const cornerDist = Math.min(
        Math.hypot(u - 0.08, v - 0.86),
        Math.hypot(u - 0.92, v - 0.86),
        Math.hypot(u - 0.08, v - 0.1),
        Math.hypot(u - 0.92, v - 0.1)
      );
      if (cornerDist < 0.26) {
        const w = (1 - cornerDist / 0.26) * 0.24;
        const ripple = Math.sin((u * 38 + v * 29) * Math.PI);
        nx += ripple * w;
        ny += ripple * w * 0.7;
      }

      // Center crest embossed ring normal
      const dx = u - 0.5;
      const dy = (v - 0.507) * (1080 / 768);
      const r = Math.hypot(dx, dy);
      const ringEdge = Math.exp(-Math.pow((r - 0.225) / 0.01, 2));
      if (r > 0.001) {
        nx += (dx / r) * ringEdge * 0.45;
        ny += (dy / r) * ringEdge * 0.45;
      }

      // Brushed metal micro-grain in roughness
      const brush = 0.05 * Math.sin(y * 1.9 + x * 0.25);
      roughness = clamp(roughness + brush, 0.12, 0.65);

      data[idx] = Math.round(clamp(nx * 0.5 + 0.5, 0, 1) * 255);
      data[idx + 1] = Math.round(clamp(ny * 0.5 + 0.5, 0, 1) * 255);
      data[idx + 2] = Math.round(roughness * 255);
      data[idx + 3] = 235;
    }
  }
  return data;
}

// ============================================================================
// PART 2: WEBGL2 SHADERS & 64x96 WATERTIGHT PILLOW + CYLINDER-CURL GEOMETRY
// ============================================================================

const PACK_VERT_GLSL = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aUv;
layout(location = 1) in float aSide;
layout(location = 2) in float aStrip;

uniform mat4 uProj;
uniform mat4 uView;
uniform float uRotX;
uniform float uRotY;
uniform float uBobY;
uniform float uShakeX;
uniform float uTearProgress;
uniform float uCompletePhase;
uniform float uTime;

out vec2 vUv;
out vec3 vNormal;
out vec3 vWorldPos;
out float vSide;
out float vStrip;
out float vPeelAmt;

const float PI = 3.14159265;
const float PACK_W = 1.30;
const float PACK_H = 1.84;

float tearCurveV(float u) {
  return 0.825 + 0.009 * (abs(fract(u * 28.0) * 2.0 - 1.0) - 0.5);
}

vec3 rotateXY(vec3 p, float rx, float ry) {
  float cy = cos(ry);
  float sy = sin(ry);
  vec3 py = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  float cx = cos(rx);
  float sx = sin(rx);
  return vec3(py.x, py.y * cx - py.z * sx, py.y * sx + py.z * cx);
}

vec3 evalPackSurface(vec2 uv, float side, float strip, out float peelOut) {
  peelOut = 0.0;
  float x = (uv.x - 0.5) * PACK_W;
  float y = (uv.y - 0.5) * PACK_H;

  // Inner Collector Card-Stack rising inside the shadowed foil pouch (side == 0.0)
  if (abs(side) < 0.5) {
    float peelFrontCard = uTearProgress * 1.06;
    float localOpen = smoothstep(uv.x - 0.14, uv.x + 0.05, peelFrontCard);
    float rise = (0.014 + 0.095 * smoothstep(0.03, 0.78, uTearProgress)) * (0.32 + 0.68 * localOpen);
    rise += 0.065 * uCompletePhase;
    float zCard = 0.002 * sin(uv.x * PI);
    return vec3(x, y + rise, zCard);
  }

  // Smooth 3D Pillow Inflation Profile tapering to flat heat-sealed crimped top (v > 0.86) & bottom (v < 0.08)
  float uClamped = clamp(uv.x, 0.0, 1.0);
  float vClamped = clamp(uv.y, 0.0, 1.0);
  float pillow = 0.16 * sin(uClamped * PI) * pow(max(0.0, sin(vClamped * PI)), 0.7);

  float bottomSeal = smoothstep(0.065, 0.135, vClamped);
  float topSeal = 1.0 - smoothstep(0.810, 0.865, vClamped);
  float sideSeal = smoothstep(0.0, 0.045, uClamped) * smoothstep(0.0, 0.045, 1.0 - uClamped);
  float env = bottomSeal * topSeal * sideSeal;

  float cardBrick = 0.022 *
    smoothstep(0.09, 0.18, uClamped) *
    smoothstep(0.09, 0.18, 1.0 - uClamped) *
    smoothstep(0.12, 0.20, vClamped) *
 (1.0 - smoothstep(0.75, 0.81, vClamped));

  float mylarCrease = 0.0036 *
    sin(uClamped * 27.0 + vClamped * 19.0) *
    sin(vClamped * 23.0 - uClamped * 14.0) *
    env * (1.0 - env * 0.65);

  // Back center vertical heat-seal fin ridge
  float backFin = (side < 0.0 && strip < 0.5)
    ? (0.018 * exp(-pow((uClamped - 0.5) / 0.024, 2.0)) * bottomSeal * topSeal)
    : 0.0;

  float zThickness = 0.0032 + (pillow + cardBrick) * env + mylarCrease + backFin;
  vec3 pos = vec3(x, y, side * zThickness);

  // Unified Laminated Mylar Tear-Strip: inextensible 3D cylindrical roll + wide crisp V-gap!
  float tV = tearCurveV(uClamped);
  float peelFront = uTearProgress * 1.06;

  if (strip > 0.5 && uTearProgress > 0.0005 && uClamped < peelFront) {
    float uHinge = min(peelFront, 1.0);
    float dU = uHinge - uClamped;
    float act = smoothstep(0.0, 0.048, dU);
    peelOut = act;

    float seamY = (tV - 0.5) * PACK_H;
    float localS = max(0.0, vClamped - tV) * PACK_H;

    // Exact arclength L from active tear tooth (L = 0) toward free left foil tab
    float L = dU * PACK_W;
    float k = mix(5.50, 3.85, clamp(uTearProgress, 0.0, 1.0));
    float phi = min(k * L, 2.76);

    float xHinge = (uHinge - 0.5) * PACK_W;
    float cylX = xHinge - sin(phi) / k;
    float cylZ = zThickness * (1.0 - act * 0.72) + (1.0 - cos(phi)) / k;

    // Crisp V-gap upward lift (+0.15..+0.19) exposing all 3 collector cards while staying cleanly below kicker text!
    float liftY = (0.152 + 0.036 * uTearProgress) * (1.0 - exp(-L * 3.2));

    // Cross-section crimp arch so top edge stays compactly rolled around y <= +1.00 (never overlapping UI text)
    float kCross = max(0.05, act * 3.5);
    float psi = kCross * localS;
    float sVert = ((sin(psi) / kCross) * mix(1.0, 0.62, smoothstep(0.22, 1.85, phi)));
    float sDepth = (1.0 - cos(psi)) / kCross;

    vec3 ribCenter = vec3(
      cylX + 0.08 * sin(phi) * localS,
      seamY + liftY + sVert,
      cylZ - sDepth * 0.65
    );

    // Outward normal sweeps from (0,0,+1) past 90 deg to ~158 deg, exposing bright silver aluminum underside!
    vec3 ribNormal = normalize(vec3(-sin(phi), 0.22 * sin(psi) + 0.12 * sin(phi * 0.8), cos(phi) * cos(psi * 0.55)));

    // Both front (+1) and back (-1) stay fused as ONE crisp laminated foil strip!
    float lamHalfThick = mix(zThickness, 0.0030, act);

    // Physical Two-Piece Climax Whip (uCompletePhase 0 -> 1): severed top strip whips UP-RIGHT!
    if (uCompletePhase > 0.0005) {
      float cp = uCompletePhase * uCompletePhase * (3.0 - 2.0 * uCompletePhase);
      float whipAng = -0.46 * cp;
      float cw = cos(whipAng);
      float sw = sin(whipAng);
      vec2 pivot = vec2(0.18, seamY + 0.22);
      vec2 rel = ribCenter.xy - pivot;
      ribCenter.xy = pivot + vec2(rel.x * cw - rel.y * sw, rel.x * sw + rel.y * cw);
      ribCenter.x += 0.62 * cp;
      ribCenter.y += 0.48 * cp;
      ribCenter.z += 0.14 * cp;
    }

    vec3 peeledPos = ribCenter + ribNormal * (side * lamHalfThick);
    pos = mix(pos, peeledPos, act);
  } else if (strip < 0.5 && uTearProgress > 0.001) {
    // Open lower pouch mouth gap + downward recoil
    float opened = smoothstep(uClamped - 0.04, uClamped + 0.04, peelFront);
    float nearSeam = smoothstep(0.70, 0.83, vClamped);
    pos.y -= 0.010 * opened * nearSeam;
    pos.z += side * 0.018 * opened * nearSeam * sin(uClamped * PI);

    if (uCompletePhase > 0.0005) {
      float cp = uCompletePhase * uCompletePhase * (3.0 - 2.0 * uCompletePhase);
      pos.y -= 0.34 * cp;
      pos.x -= 0.04 * cp;
    }
  }

  return pos;
}

void main() {
  float peelAmt = 0.0;
  vec3 p0 = evalPackSurface(aUv, aSide, aStrip, peelAmt);

  // Finite-difference surface normal for accurate 3D pillow & unified laminated ribbon lighting
  float dummy = 0.0;
  float eps = 0.0035;
  float uPlus = min(1.0, aUv.x + eps);
  float uMinus = max(0.0, aUv.x - eps);
  float vLo = (aStrip > 0.5) ? tearCurveV(aUv.x) : 0.0;
  float vHi = (aStrip > 0.5) ? 1.0 : tearCurveV(aUv.x);
  float vPlus = min(vHi, aUv.y + eps);
  float vMinus = max(vLo, aUv.y - eps);

  vec3 dPdu = evalPackSurface(vec2(uPlus, aUv.y), aSide, aStrip, dummy) -
              evalPackSurface(vec2(uMinus, aUv.y), aSide, aStrip, dummy);
  vec3 dPdv = evalPackSurface(vec2(aUv.x, vPlus), aSide, aStrip, dummy) -
              evalPackSurface(vec2(aUv.x, vMinus), aSide, aStrip, dummy);

  vec3 rawCross = cross(dPdu, dPdv);
  if (dot(rawCross, rawCross) < 1e-12) {
    rawCross = vec3(0.0, 0.0, 1.0);
  }
  vec3 localNormal = normalize(rawCross);
  if (aSide < -0.5) {
    localNormal = -localNormal;
  } else if (abs(aSide) < 0.5) {
    localNormal = vec3(0.0, 0.12, 0.993);
  }

  vec3 worldPos = rotateXY(p0, uRotX, uRotY);
  worldPos.x += uShakeX;
  worldPos.y += uBobY;
  vec3 worldNorm = normalize(rotateXY(localNormal, uRotX, uRotY));

  vUv = aUv;
  vNormal = worldNorm;
  vWorldPos = worldPos;
  vSide = aSide;
  vStrip = aStrip;
  vPeelAmt = peelAmt;

  gl_Position = uProj * uView * vec4(worldPos, 1.0);
}
`;

const PACK_FRAG_GLSL = `#version 300 es
precision highp float;

in vec2 vUv;
in vec3 vNormal;
in vec3 vWorldPos;
in float vSide;
in float vStrip;
in float vPeelAmt;

uniform sampler2D uTexFront;
uniform sampler2D uTexBack;
uniform sampler2D uTexHolo;
uniform sampler2D uTexNormal;
uniform vec3 uCamPos;
uniform vec3 uFoilTint;
uniform vec3 uRarityCore;
uniform vec3 uRarityOuter;
uniform float uTearProgress;
uniform float uVariant;
uniform float uTime;
uniform float uIsLegendary;
uniform float uSweep;

out vec4 fragColor;

vec3 rainbowSpectrum(float t) {
  // Silicon-wafer thin-film interference: warm gold (#e2c280), celadon (#7fd1c1), ice-silicon (#7fb2d8), amber (#d8863e)
  float s0 = 0.5 + 0.5 * cos(6.2831853 * t);
  float s1 = 0.5 + 0.5 * cos(6.2831853 * (t + 0.34));
  vec3 goldLeaf = vec3(0.89, 0.76, 0.50);
  vec3 celadon = vec3(0.50, 0.82, 0.76);
  vec3 iceCyan = vec3(0.50, 0.70, 0.85);
  vec3 copper = vec3(0.85, 0.53, 0.24);
  return mix(mix(celadon, goldLeaf, s0), mix(iceCyan, copper, s0), s1 * 0.62);
}

float tearCurveV(float u) {
  return 0.825 + 0.009 * (abs(fract(u * 28.0) * 2.0 - 1.0) - 0.5);
}

float sdCardBox(vec2 uv, vec2 centerUv, vec2 halfSize, float radius, float tiltRad, out vec2 localP) {
  vec2 d = uv - centerUv;
  vec2 p = vec2(d.x * 1.30, d.y * 1.84);
  float c = cos(tiltRad);
  float s = sin(tiltRad);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  localP = p;
  vec2 q = abs(p) - (halfSize - vec2(radius));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

vec3 evalCardFace(vec2 lp, vec2 hs, float dist, vec3 borderCol, float shimmerSeed) {
  // Crisp beveled wafer-stock border + obsidian #080c18 inner surface + photolithography grid + holo sweep
  float outerLip = smoothstep(-0.0035, 0.0, dist);
  float inBody = 1.0 - smoothstep(-0.015, -0.011, dist);
  float innerRule = smoothstep(-0.027, -0.024, dist) * (1.0 - smoothstep(-0.023, -0.020, dist));

  vec3 darkSurface = vec3(0.031, 0.047, 0.094);
  float gridLine = max(step(0.93, fract(lp.x * 46.0)), step(0.93, fract(lp.y * 46.0)));
  darkSurface += vec3(0.79, 0.64, 0.36) * gridLine * 0.08;

  // Portrait art window inside the collector card top
  float inArt = step(abs(lp.x), hs.x - 0.034) * step(abs(lp.y + 0.018), hs.y - 0.046);
  vec3 artGrad = mix(vec3(0.04, 0.06, 0.12), borderCol * 0.24, clamp((lp.y + hs.y) / (2.0 * hs.y), 0.0, 1.0));
  float foilDiag = pow(max(0.0, sin((lp.x * 9.5 + lp.y * 6.5) - uTime * 1.4 + shimmerSeed)), 6.0);
  vec3 holoSweep = rainbowSpectrum(lp.x * 3.2 + lp.y * 2.1 + shimmerSeed - uTime * 0.35) * (0.18 + 0.34 * foilDiag);

  // Miniature top-left chamfered rarity badge
  vec2 badgeP = abs(lp - vec2(-hs.x + 0.062, hs.y - 0.032));
  float badgeMask = 1.0 - smoothstep(0.0, 0.0025, max(badgeP.x - 0.023, badgeP.y - 0.007));

  vec3 innerCol = mix(darkSurface, artGrad + holoSweep, inArt * 0.88);
  innerCol = mix(innerCol, borderCol * 0.92, innerRule * 0.68);
  innerCol = mix(innerCol, mix(borderCol, vec3(0.95, 0.92, 0.84), 0.45), badgeMask * 0.92);

  vec3 metallicBorder = borderCol * (0.86 + 0.32 * sin(lp.x * 28.0 + lp.y * 18.0));
  metallicBorder += vec3(0.95, 0.92, 0.84) * outerLip * 0.42;

  return mix(metallicBorder, innerCol, inBody);
}

void main() {
  vec3 V = normalize(uCamPos - vWorldPos);
  vec3 L1 = normalize(vec3(0.48, 0.72, 0.86));
  vec3 L2 = normalize(vec3(-0.62, 0.28, 0.72));

  // 1. 3 Distinct Staggered 4%-Wafer-Corner Collector Cards Peeking Inside the Pouch (abs(vSide) < 0.5)
  if (abs(vSide) < 0.5) {
    vec2 lp0;
    vec2 lp1;
    vec2 lp2;
    vec2 hsSide = vec2(0.235, 0.340);
    vec2 hsHero = vec2(0.248, 0.346);

    float d0 = sdCardBox(vUv, vec2(0.335, 0.628), hsSide, 0.011, 0.078, lp0);
    float d1 = sdCardBox(vUv, vec2(0.665, 0.630), hsSide, 0.011, -0.072, lp1);
    float d2 = sdCardBox(vUv, vec2(0.500, 0.640), hsHero, 0.012, -0.010, lp2);

    float minD = min(d0, min(d1, d2));
    if (minD > 0.001) {
      discard;
    }

    vec3 heroRim = (uIsLegendary > 0.5)
      ? rainbowSpectrum(vUv.x * 2.2 - uTime * 0.7) * 1.25
      : mix(uRarityOuter, uRarityCore, 0.68) * 1.18;

    vec3 cardRgb = vec3(0.02, 0.03, 0.06);
    if (d0 <= 0.001) {
      cardRgb = evalCardFace(lp0, hsSide, d0, vec3(0.50, 0.70, 0.85), 0.7);
    }
    if (d1 <= 0.001) {
      float shadowFrom0 = 0.72 + 0.28 * smoothstep(0.0, 0.018, d0);
      cardRgb = evalCardFace(lp1, hsSide, d1, vec3(0.79, 0.64, 0.36), 2.1) * shadowFrom0;
    }
    // Cast crisp overlap drop-shadow from front Hero Card onto flanking cards
    if (d2 > 0.001) {
      cardRgb *= 0.46 + 0.54 * smoothstep(0.0, 0.022, d2);
    } else {
      cardRgb = evalCardFace(lp2, hsHero, d2, heroRim, 4.2);
    }

    // Deep pouch pocket lighting: shadowed inside unpeeled region, gleaming under open V-gap
    float openMask = smoothstep(vUv.x - 0.08, vUv.x + 0.04, uTearProgress * 1.06);
    float heightLight = smoothstep(0.71, 0.825, vUv.y);
    cardRgb *= (0.28 + 0.78 * openMask) * (0.45 + 0.62 * heightLight);
    fragColor = vec4(cardRgb, 1.0);
    return;
  }

  // 2. Brushed-Silver Laminated Aluminum Underside & Dark Shadowed Pouch Interior Cavity
  bool isRibbonUnderside = (vStrip > 0.5 && vSide < 0.0 && vPeelAmt > 0.05);
  if (!gl_FrontFacing || isRibbonUnderside) {
    vec3 N = normalize(gl_FrontFacing ? vNormal : -vNormal);
    float crimpGroove = (vStrip > 0.5) ? (sin(vUv.x * 310.0) * 0.065) : 0.0;
    float brush = sin(vUv.y * 420.0 + vUv.x * 36.0) * 0.042 + crimpGroove;
    vec3 silverBase = vec3(0.84, 0.89, 0.96) + brush;

    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float cylBand = pow(max(0.0, 1.0 - abs(N.x * 0.82 - 0.32)), 5.0) * 0.44;
    float specWide = pow(max(0.0, dot(N, H1)), 14.0) * 0.62 + cylBand;
    float specSharp = pow(max(0.0, dot(N, H1)), 76.0) * 0.98 +
                      pow(max(0.0, dot(N, H2)), 36.0) * 0.48;
    float diff = 0.52 + 0.48 * max(max(0.0, dot(N, L1)), max(0.0, dot(N, V)));

    vec3 polyIridescence = rainbowSpectrum(dot(N, V) * 2.2 + vUv.x * 1.4) * 0.14;
    vec3 innerFoil = silverBase * diff + vec3(0.96, 0.98, 1.0) * (specWide + specSharp) + polyIridescence;

    // Deep cavity ambient occlusion inside the lower pouch so peeking cards pop cleanly!
    if (vStrip < 0.5) {
      float cavityAo = 0.08 + 0.16 * smoothstep(0.77, 0.83, vUv.y);
      vec3 cardBounce = uRarityCore * (0.14 * smoothstep(0.73, 0.82, vUv.y) * uTearProgress);
      innerFoil = innerFoil * cavityAo + cardBounce;
    }

    fragColor = vec4(innerFoil, 1.0);
    return;
  }

  // 3. Exterior Printed Mylar Foil + Normal/Roughness + Multi-Channel Holo Diffraction
  vec2 sampleUv = (vSide > 0.0) ? vUv : vec2(1.0 - vUv.x, vUv.y);
  vec4 albedo = (vSide > 0.0) ? texture(uTexFront, sampleUv) : texture(uTexBack, sampleUv);
  vec4 holoSample = texture(uTexHolo, sampleUv);
  vec4 normSample = texture(uTexNormal, sampleUv);

  vec2 nXY = (normSample.rg * 2.0 - 1.0) * 0.55;
  float roughness = normSample.b;
  vec3 N = normalize(vNormal + vec3(nXY.x * (vSide > 0.0 ? 1.0 : -1.0), nXY.y, 0.0));

  float ndl1 = max(0.0, dot(N, L1));
  float ndl2 = max(0.0, dot(N, L2));
  float ndv = max(0.0, dot(N, V));

  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  float shininess = mix(96.0, 18.0, roughness);
  float spec1 = pow(max(0.0, dot(N, H1)), shininess);
  float spec2 = pow(max(0.0, dot(N, H2)), shininess * 0.65) * 0.45;

  // Anisotropic metallic sheen sweep across the curved pillow
  float anisoSweep = pow(max(0.0, 1.0 - abs(N.x * 1.35 + V.x * 0.5 - 0.15)), 7.0) * 0.34;

  // Thin-film rainbow holographic diffraction weighted by uTexHolo.r
  float holoWeight = (vSide > 0.0)
    ? holoSample.r
    : (0.16 + 0.72 * step(0.14, sampleUv.x) * step(sampleUv.x, 0.38) * step(0.16, sampleUv.y) * step(sampleUv.y, 0.29));
  float phase = ndv * 3.8 + N.x * 2.7 + N.y * 1.9 + holoSample.g * 2.4 + uVariant * 0.37;
  vec3 rainbow = rainbowSpectrum(phase);
  float viewMotion = clamp(1.15 - ndv * 0.65 + abs(N.x) * 0.85, 0.25, 1.25);

  // Pinpoint micro-glitter flashes from uTexHolo.b
  float sparkleWave = sin((sampleUv.x * 89.0 + sampleUv.y * 113.0) + (N.x * 28.0 - N.y * 24.0));
  float glitter = holoSample.b * pow(max(0.0, sparkleWave), 22.0) * 1.45;

  // Fresnel rim glow
  float fresnel = pow(1.0 - ndv, 3.4);

  vec3 litColor = albedo.rgb * (0.54 + 0.52 * ndl1 + 0.24 * ndl2);
  litColor += mix(vec3(1.0), uFoilTint, 0.45) * (spec1 * 0.78 + spec2 + anisoSweep);
  litColor += rainbow * holoWeight * viewMotion * 0.48;
  litColor += vec3(1.0, 0.97, 0.86) * glitter;
  litColor += uFoilTint * fresnel * 0.30;

  // Entrance / variant-swap gleaming foil light-blade sweep across the curved pillow
  if (uSweep > -2.5 && vSide > 0.0) {
    float diagCoord = sampleUv.x * 0.82 + (1.0 - sampleUv.y) * 0.48;
    float sweepBlade = exp(-pow((diagCoord - uSweep) / 0.115, 2.0));
    float sweepHalo = exp(-pow((diagCoord - uSweep) / 0.26, 2.0)) * 0.35;
    vec3 sweepTint = mix(vec3(1.0, 0.98, 0.88), rainbow, 0.44);
    litColor += sweepTint * (sweepBlade * 0.82 + sweepHalo);
  }

  // Razor-sharp metallic glint right on the sawtooth cut edge & active tear tooth
  float tV = tearCurveV(vUv.x);
  float seamDist = abs(vUv.y - tV);
  if (uTearProgress > 0.005) {
    float cutU = uTearProgress * 1.06;
    float tipDist = length(vec2((vUv.x - cutU) * 1.4, (vUv.y - tV) * 1.84));
    float tipGlow = exp(-tipDist * 46.0) * smoothstep(0.0, 0.04, uTearProgress) * (1.0 - smoothstep(0.92, 1.02, cutU));
    float tornRim = exp(-seamDist * 260.0) * smoothstep(vUv.x - 0.02, vUv.x + 0.015, cutU);
    vec3 edgeHdr = (uIsLegendary > 0.5)
      ? rainbowSpectrum(vUv.x * 3.0 - uTime * 1.4) * 1.45
      : mix(uRarityCore, vec3(1.0), 0.35) * 1.25;
    litColor += edgeHdr * (tipGlow * 1.15 + tornRim * 0.42);
  }

  fragColor = vec4(litColor, 1.0);
}
`;

// Surgical Depth-Tested Prismatic Light Shafts, Cut-Tooth Flare & Pinpoint Sparks Shader
const RAY_VERT_GLSL = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aRayUv;
layout(location = 2) in float aKind;

uniform mat4 uProj;
uniform mat4 uView;
uniform float uRotX;
uniform float uRotY;
uniform float uBobY;
uniform float uShakeX;

out vec2 vRayUv;
out float vKind;
out vec2 vNdc;

vec3 rotateXY(vec3 p, float rx, float ry) {
  float cy = cos(ry);
  float sy = sin(ry);
  vec3 py = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  float cx = cos(rx);
  float sx = sin(rx);
  return vec3(py.x, py.y * cx - py.z * sx, py.y * sx + py.z * cx);
}

void main() {
  vec3 wp = rotateXY(aPos, uRotX, uRotY);
  wp.x += uShakeX;
  wp.y += uBobY;
  vRayUv = aRayUv;
  vKind = aKind;
  vec4 clip = uProj * uView * vec4(wp, 1.0);
  vNdc = clip.xy / max(0.0001, clip.w);
  gl_Position = clip;
}
`;

const RAY_FRAG_GLSL = `#version 300 es
precision highp float;

in vec2 vRayUv;
in float vKind;
in vec2 vNdc;

uniform vec3 uRarityCore;
uniform vec3 uRarityOuter;
uniform float uTime;
uniform float uIsLegendary;
uniform float uIntensity;

out vec4 fragColor;

vec3 rainbowSpectrum(float t) {
  float s0 = 0.5 + 0.5 * cos(6.2831853 * t);
  float s1 = 0.5 + 0.5 * cos(6.2831853 * (t + 0.34));
  vec3 goldLeaf = vec3(0.92, 0.80, 0.54);
  vec3 celadon = vec3(0.50, 0.84, 0.78);
  vec3 iceCyan = vec3(0.52, 0.72, 0.88);
  vec3 copper = vec3(0.86, 0.56, 0.28);
  return mix(mix(celadon, goldLeaf, s0), mix(iceCyan, copper, s0), s1 * 0.58);
}

void main() {
  // Smooth radial screen-edge fade: strictly 0.0 before reaching within 12% of expanded canvas edge!
  float edgeFade = (1.0 - smoothstep(0.64, 0.88, abs(vNdc.x))) *
 (1.0 - smoothstep(0.64, 0.88, abs(vNdc.y)));
  if (edgeFade <= 0.0005) {
    discard;
  }

  vec3 col = (uIsLegendary > 0.5)
    ? rainbowSpectrum(vRayUv.x * 1.4 + vRayUv.y * 0.9 - uTime * 1.1)
    : mix(uRarityCore, uRarityOuter, vRayUv.y);

  vec3 hdrRgb = vec3(0.0);

  if (vKind < 0.5) {
    // Slender high-contrast prismatic light shaft emerging from inside the pouch
    float sideFade = pow(max(0.0, 1.0 - abs(vRayUv.x * 2.0 - 1.0)), 3.2);
    float lenFade = smoothstep(0.0, 0.10, vRayUv.y) * pow(max(0.0, 1.0 - vRayUv.y), 1.50);
    float filament = 0.84 + 0.16 * sin(vRayUv.x * 14.0 + uTime * 4.2);
    float beam = sideFade * lenFade * filament * uIntensity;
    hdrRgb = mix(col, vec3(1.0), 0.32 * sideFade) * beam * 0.96;
  } else if (vKind < 1.5) {
    // Surgical 4-point diamond laser-spark flare right at the active cut tooth
    vec2 p = vRayUv * 2.0 - 1.0;
    float r = length(p);
    float crossSpike = exp(-abs(p.x) * 15.0) * exp(-abs(p.y) * 2.4) +
                       exp(-abs(p.y) * 15.0) * exp(-abs(p.x) * 2.4);
    float pinCore = exp(-r * r * 20.0);
    float flare = (pinCore * 1.15 + crossSpike * 0.68) * max(0.0, 1.0 - r) * uIntensity;
    hdrRgb = mix(col, vec3(1.0), 0.65) * flare * 1.25;
  } else if (vKind < 2.5) {
    // Crisp pinpoint rising foil micro-spark
    vec2 p = abs(vRayUv * 2.0 - 1.0);
    float star = max(0.0, 1.0 - (p.x + p.y));
    float g = pow(star, 2.6) * uIntensity;
    hdrRgb = mix(col, vec3(1.0), 0.52) * g * 1.25;
  } else {
    // Inner pouch backlight behind the 3 collector cards (z = -0.016), silhouetting their rounded frames!
    float horiz = smoothstep(0.0, 0.14, vRayUv.x) * smoothstep(1.0, 0.84, vRayUv.x);
    float vert = smoothstep(0.0, 0.28, vRayUv.y) * pow(max(0.0, 1.0 - vRayUv.y), 1.85);
    hdrRgb = mix(uRarityOuter, col, 0.65) * (horiz * vert * uIntensity * 0.72);
  }

  // Output alpha = 0.0 for pure borderless premultiplied additive light over HTML!
  fragColor = vec4(hdrRgb * edgeFade, 0.0);
}
`;

// ============================================================================
// PART 3: MESH BUILDERS & MATRIX HELPERS
// ============================================================================

interface PackMeshBuffers {
  positionsUvs: Float32Array; // [u, v, side, strip] per vertex
  indices: Uint32Array;
}

function tearVAt(u: number): number {
  const f = (((u * 28.0) % 1) + 1) % 1;
  return 0.825 + 0.009 * (Math.abs(f * 2.0 - 1.0) - 0.5);
}

/**
 * Builds the 112x100 subdivided pillow Mylar pouch (80 lower body rows + 20 upper tear-strip rows
 * cleanly split along the 28-tooth sawtooth laser tear line so every peak/valley lands on an exact vertex!)
 * for Front & Back sheets, plus the 3-card staggered inner collector card stack.
 */
function buildPillowPackMesh(): PackMeshBuffers {
  const cols = 112; // 28 sawtooth teeth * 4 cols/tooth = exact geometric zig-zag teeth!
  const lowerRows = 80;
  const upperRows = 20;

  const verts: number[] = [];
  const indices: number[] = [];

  const appendGridPatch = (
    nx: number,
    ny: number,
    side: number,
    strip: number,
    flipWinding: boolean,
    uFn: (i: number) => number,
    vFn: (u: number, j: number) => number
  ) => {
    const baseVertex = verts.length / 4;
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const u = uFn(i / nx);
        const v = vFn(u, j / ny);
        verts.push(u, v, side, strip);
      }
    }
    const stride = nx + 1;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const i0 = baseVertex + j * stride + i;
        const i1 = i0 + 1;
        const i2 = i0 + stride;
        const i3 = i2 + 1;
        if (!flipWinding) {
          indices.push(i0, i1, i2, i1, i3, i2);
        } else {
          indices.push(i0, i2, i1, i1, i2, i3);
        }
      }
    }
  };

  // Front Sheet (+1.0): Lower Body + Upper Tear Strip
  appendGridPatch(
    cols,
    lowerRows,
    1.0,
    0.0,
    false,
    (t) => t,
    (u, s) => s * tearVAt(u)
  );
  appendGridPatch(
    cols,
    upperRows,
    1.0,
    1.0,
    false,
    (t) => t,
    (u, s) => {
      const tv = tearVAt(u);
      return tv + s * (1.0 - tv);
    }
  );

  // Back Sheet (-1.0): Lower Body + Upper Tear Strip (flipped winding so outward -Z is front-facing)
  appendGridPatch(
    cols,
    lowerRows,
    -1.0,
    0.0,
    true,
    (t) => t,
    (u, s) => s * tearVAt(u)
  );
  appendGridPatch(
    cols,
    upperRows,
    -1.0,
    1.0,
    true,
    (t) => t,
    (u, s) => {
      const tv = tearVAt(u);
      return tv + s * (1.0 - tv);
    }
  );

  // Inner Collector Card-Stack Patch (0.0) peeking inside the shadowed foil pouch
  appendGridPatch(
    40,
    12,
    0.0,
    0.0,
    false,
    (t) => 0.08 + t * 0.84,
    (_u, s) => 0.62 + s * 0.214
  );

  return {
    positionsUvs: new Float32Array(verts),
    indices: new Uint32Array(indices),
  };
}

function makePerspective(
  fovRad: number,
  aspect: number,
  near: number,
  far: number,
  bleedScale = 1.64,
  ndcShiftY = 40 / 164
): Float32Array {
  const f = 1.0 / (Math.tan(fovRad * 0.5) * bleedScale);
  const nf = 1.0 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / Math.max(0.2, aspect);
  out[5] = f;
  out[9] = ndcShiftY;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

function makeTranslationView(camZ: number): Float32Array {
  const out = new Float32Array(16);
  out[0] = 1;
  out[5] = 1;
  out[10] = 1;
  out[14] = -camZ;
  out[15] = 1;
  return out;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function linkProgram(
  gl: WebGL2RenderingContext,
  vsSrc: string,
  fsSrc: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function uploadCanvasTexture(
  gl: WebGL2RenderingContext,
  tex: WebGLTexture,
  source: HTMLCanvasElement
): void {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

function uploadDataTexture(
  gl: WebGL2RenderingContext,
  tex: WebGLTexture,
  width: number,
  height: number,
  data: Uint8Array
): void {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    width,
    height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    data
  );
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/**
 * Builds surgical depth-tested additive geometry:
 * - 8 slender prismatic light shafts emerging from z = 0.002 INSIDE the pouch (behind the front foil lip!)
 * - 1 tight diamond laser-spark flare right at the active cut tooth
 * - 18 crisp pinpoint foil micro-sparks rising out of the open V-gap
 */
function fillVolumetricRayVertices(
  out: Float32Array,
  tearProgress: number,
  completePhase: number,
  timeSec: number
): number {
  if (tearProgress <= 0.014) return 0;

  const PACK_W = 1.30;
  const PACK_H = 1.84;
  const openU = clamp(tearProgress * 1.06, 0.04, 0.96);
  let ptr = 0;

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    kind: number
  ) => {
    if (ptr + 36 > out.length) return;
    out[ptr++] = p0[0];
    out[ptr++] = p0[1];
    out[ptr++] = p0[2];
    out[ptr++] = 0;
    out[ptr++] = 0;
    out[ptr++] = kind;

    out[ptr++] = p1[0];
    out[ptr++] = p1[1];
    out[ptr++] = p1[2];
    out[ptr++] = 1;
    out[ptr++] = 0;
    out[ptr++] = kind;

    out[ptr++] = p2[0];
    out[ptr++] = p2[1];
    out[ptr++] = p2[2];
    out[ptr++] = 0;
    out[ptr++] = 1;
    out[ptr++] = kind;

    out[ptr++] = p1[0];
    out[ptr++] = p1[1];
    out[ptr++] = p1[2];
    out[ptr++] = 1;
    out[ptr++] = 0;
    out[ptr++] = kind;

    out[ptr++] = p3[0];
    out[ptr++] = p3[1];
    out[ptr++] = p3[2];
    out[ptr++] = 1;
    out[ptr++] = 1;
    out[ptr++] = kind;

    out[ptr++] = p2[0];
    out[ptr++] = p2[1];
    out[ptr++] = p2[2];
    out[ptr++] = 0;
    out[ptr++] = 1;
    out[ptr++] = kind;
  };

  const seamY = (0.825 - 0.5) * PACK_H;
  const climax = clamp((tearProgress - 0.18) / 0.62, 0, 1);

  // 0. Inner Pouch Rim Backlight (z = -0.016, BEHIND the 3 collector cards so they silhouette crisply!)
  {
    const xL = (0.07 - 0.5) * PACK_W;
    const xR = (Math.min(0.93, openU + 0.02) - 0.5) * PACK_W;
    if (xR > xL + 0.03) {
      pushQuad(
        [xL, seamY - 0.055, -0.016],
        [xR, seamY - 0.055, -0.016],
        [xL, seamY + 0.175 + climax * 0.08, -0.016],
        [xR, seamY + 0.175 + climax * 0.08, -0.016],
        3.0
      );
    }
  }

  // 1. 8 Slender Prismatic Light Shafts inside pouch (z = 0.010 -> 0.048, in front of cards & behind front foil lip!)
  const shaftCount = 8;
  for (let i = 0; i < shaftCount; i++) {
    const uSlot = 0.11 + (i / (shaftCount - 1)) * 0.75;
    if (openU < uSlot - 0.02) continue;

    const slotUnlock = clamp((openU - (uSlot - 0.02)) / 0.085, 0, 1);
    const rx = (uSlot - 0.5) * PACK_W;
    const fanFrac = i / (shaftCount - 1) - 0.36;
    const fanAngle =
      fanFrac * (0.44 + climax * 0.24) +
      Math.sin(timeSec * 2.4 + i * 1.3) * 0.028;

    // Slender, well-separated shafts fanning cleanly through the open V-mouth
    const rayLen =
      slotUnlock *
      (0.32 + tearProgress * 0.36 + climax * 0.12) *
      (i % 2 === 0 ? 1.0 : 0.84);
    const baseHalfW = (0.014 + climax * 0.006) * slotUnlock;
    const topHalfW = (0.038 + climax * 0.022) * slotUnlock;

    const baseY = seamY - 0.042 + completePhase * 0.04;
    const topCx = rx + Math.sin(fanAngle) * rayLen;
    const topCy = baseY + Math.cos(fanAngle) * rayLen;

    pushQuad(
      [rx - baseHalfW, baseY, 0.010],
      [rx + baseHalfW, baseY, 0.010],
      [topCx - topHalfW, topCy, 0.046],
      [topCx + topHalfW, topCy, 0.046],
      0.0
    );
  }

  // 2. 1 Tight Surgical Diamond Laser-Spark Flare right at the active cut tooth (z = 0.118, in front of pillow!)
  const cutU = tearProgress * 1.06;
  if (cutU > 0.02 && cutU < 0.98 && completePhase < 0.2) {
    const cutX = (cutU - 0.5) * PACK_W;
    const cutY = (tearVAt(cutU) - 0.5) * PACK_H;
    const cutZ = 0.118;
    const flareR = 0.068 + 0.014 * Math.sin(timeSec * 28.0);
    pushQuad(
      [cutX - flareR, cutY - flareR, cutZ],
      [cutX + flareR, cutY - flareR, cutZ],
      [cutX - flareR, cutY + flareR, cutZ],
      [cutX + flareR, cutY + flareR, cutZ],
      1.0
    );
  }

  // 3. 18 Crisp Pinpoint Foil Micro-Sparks rising out of the open pouch cavity (kind = 2.0)
  const sparkCount = 18;
  for (let i = 0; i < sparkCount; i++) {
    const seed = (i * 0.6180339887) % 1;
    const life = (timeSec * (0.58 + (i % 5) * 0.12) + seed) % 1;
    const uSpark = 0.08 + ((i * 0.3719) % 1) * Math.max(0.03, openU - 0.1);
    if (uSpark > openU) continue;
    const sx = (uSpark - 0.5) * PACK_W + Math.sin(life * 7.4 + i) * 0.038 * life;
    const sy = seamY - 0.010 + life * (0.20 + tearProgress * 0.34);
    const sz = 0.014 + life * 0.075;
    const r = (0.0095 + (i % 3) * 0.0038) * (1.0 - life * 0.62);

    pushQuad(
      [sx - r, sy - r, sz],
      [sx + r, sy - r, sz],
      [sx - r, sy + r, sz],
      [sx + r, sy + r, sz],
      2.0
    );
  }

  return ptr / 6;
}

// ============================================================================
// PART 4: `mountPack3DStage` — PUBLIC 3D BOOSTER PACK CONTROLLER
// ============================================================================

export function mountPack3DStage(options: Pack3DSceneOptions): Pack3DController {
  const { container } = options;
  const reducedMotion = detectReducedMotion(options.reducedMotion);

  // Remove any previous pack3d mount in this container cleanly
  for (let i = container.children.length - 1; i >= 0; i--) {
    const child = container.children[i];
    if (child && child.classList.contains("pack3d-stage-wrap")) {
      child.remove();
    }
  }

  const stageWrap = document.createElement("div");
  stageWrap.className = "pack3d-stage-wrap";
  stageWrap.dataset.tier = options.tier;

  const canvas = document.createElement("canvas");
  canvas.className = "pack3d-canvas";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `${options.title} 3D Foil Pack`);
  stageWrap.appendChild(canvas);
  container.appendChild(stageWrap);

  let currentVariant = options.packVariantIndex ?? 0;
  let currentTitle = options.title;

  // Offscreen high-res Front & Back canvases (also reused by 2D fallback if WebGL2 is unavailable!)
  let frontTexCanvas = renderFrontPackCanvas(
    options.tier,
    currentTitle,
    options.subtitle,
    options.weatherChip,
    currentVariant
  );
  let backTexCanvas = renderBackPackCanvas(options.tier, currentVariant);

  // Physics & Tear State
  let rotY = 0;
  let rotX = 0;
  let velY = 0;
  let variantSpinTargetY: number | null = null;
  let targetRotX = 0;
  let tearProgress = 0;
  let targetTearProgress = 0;

  let activePointerId: number | null = null;
  let dragMode: "none" | "spin" | "tear" = "none";
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastReportedTear = -1;

  let completingRip = false;
  let completePhase = 0;
  let ripCompleteFired = false;
  let ripAnimStartMs = 0;
  let completeTimerId = 0;
  let disposed = false;
  let rafId = 0;
  let startTimeMs = typeof performance !== "undefined" ? performance.now() : 0;
  let entranceStartMs = reducedMotion ? -99999 : startTimeMs;

  function triggerEntranceLunge(): void {
    if (disposed || completingRip || reducedMotion) return;
    entranceStartMs = typeof performance !== "undefined" ? performance.now() : Date.now();
  }

  function smooth01(t: number): number {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }

  // Oversized 164% bleed-free canvas resolution synced from stageWrap via ResizeObserver
  const BLEED_SCALE = 1.64;
  let wrapLogicalW = 300;
  let wrapLogicalH = 412;
  let logicalW = Math.round(300 * BLEED_SCALE);
  let logicalH = Math.round(412 * BLEED_SCALE);
  let pixelW = logicalW * 2;
  let pixelH = logicalH * 2;

  const syncDimensions = () => {
    if (disposed) return;
    const rect = stageWrap.getBoundingClientRect();
    const dpr =
      typeof window !== "undefined"
        ? Math.min(2, Math.max(1, window.devicePixelRatio || 1))
        : 1;
    const baseW = rect.width > 24 ? Math.round(rect.width) : 300;
    const baseH = rect.height > 24 ? Math.round(rect.height) : 412;
    const nextW = Math.round(baseW * BLEED_SCALE);
    const nextH = Math.round(baseH * BLEED_SCALE);
    const nextPW = Math.round(nextW * dpr);
    const nextPH = Math.round(nextH * dpr);
    if (
      wrapLogicalW !== baseW ||
      wrapLogicalH !== baseH ||
      canvas.width !== nextPW ||
      canvas.height !== nextPH
    ) {
      wrapLogicalW = baseW;
      wrapLogicalH = baseH;
      logicalW = nextW;
      logicalH = nextH;
      pixelW = nextPW;
      pixelH = nextPH;
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
  };
  syncDimensions();

  let resizeObs: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    resizeObs = new ResizeObserver(() => {
      syncDimensions();
    });
    resizeObs.observe(stageWrap);
  }

  // Attempt WebGL2 initialization (premultipliedAlpha: true for pure borderless additive rays!);
  // fall back cleanly to 2D Canvas if null in headless environments
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      depth: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    }) as WebGL2RenderingContext | null;
  } catch {
    gl = null;
  }

  interface GlBundle {
    packProg: WebGLProgram;
    rayProg: WebGLProgram;
    packVao: WebGLVertexArrayObject;
    packVbo: WebGLBuffer;
    packIbo: WebGLBuffer;
    indexCount: number;
    rayVao: WebGLVertexArrayObject;
    rayVbo: WebGLBuffer;
    rayScratch: Float32Array;
    texFront: WebGLTexture;
    texBack: WebGLTexture;
    texHolo: WebGLTexture;
    texNormal: WebGLTexture;
    uPack: Record<string, WebGLUniformLocation | null>;
    uRay: Record<string, WebGLUniformLocation | null>;
  }

  let glRes: GlBundle | null = null;

  if (gl) {
    const packProg = linkProgram(gl, PACK_VERT_GLSL, PACK_FRAG_GLSL);
    const rayProg = linkProgram(gl, RAY_VERT_GLSL, RAY_FRAG_GLSL);
    const packVao = gl.createVertexArray();
    const packVbo = gl.createBuffer();
    const packIbo = gl.createBuffer();
    const rayVao = gl.createVertexArray();
    const rayVbo = gl.createBuffer();
    const texFront = gl.createTexture();
    const texBack = gl.createTexture();
    const texHolo = gl.createTexture();
    const texNormal = gl.createTexture();

    if (
      packProg &&
      rayProg &&
      packVao &&
      packVbo &&
      packIbo &&
      rayVao &&
      rayVbo &&
      texFront &&
      texBack &&
      texHolo &&
      texNormal
    ) {
      const mesh = buildPillowPackMesh();
      gl.bindVertexArray(packVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, packVbo);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.positionsUvs, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, packIbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

      const stride = 4 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, stride, 8);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, stride, 12);

      // Ray dynamic VAO: [x, y, z, u, v, kind] (up to 128 quads for doubled rays + sparks)
      const rayScratch = new Float32Array(128 * 6 * 6);
      gl.bindVertexArray(rayVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, rayVbo);
      gl.bufferData(gl.ARRAY_BUFFER, rayScratch.byteLength, gl.DYNAMIC_DRAW);
      const rStride = 6 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, rStride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, rStride, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, rStride, 20);
      gl.bindVertexArray(null);

      uploadCanvasTexture(gl, texFront, frontTexCanvas);
      uploadCanvasTexture(gl, texBack, backTexCanvas);
      uploadDataTexture(gl, texHolo, 512, 512, buildHoloMaskData(512));
      uploadDataTexture(gl, texNormal, 512, 512, buildNormalRoughnessData(512));

      glRes = {
        packProg,
        rayProg,
        packVao,
        packVbo,
        packIbo,
        indexCount: mesh.indices.length,
        rayVao,
        rayVbo,
        rayScratch,
        texFront,
        texBack,
        texHolo,
        texNormal,
        uPack: {
          uProj: gl.getUniformLocation(packProg, "uProj"),
          uView: gl.getUniformLocation(packProg, "uView"),
          uRotX: gl.getUniformLocation(packProg, "uRotX"),
          uRotY: gl.getUniformLocation(packProg, "uRotY"),
          uBobY: gl.getUniformLocation(packProg, "uBobY"),
          uShakeX: gl.getUniformLocation(packProg, "uShakeX"),
          uTearProgress: gl.getUniformLocation(packProg, "uTearProgress"),
          uCompletePhase: gl.getUniformLocation(packProg, "uCompletePhase"),
          uTime: gl.getUniformLocation(packProg, "uTime"),
          uTexFront: gl.getUniformLocation(packProg, "uTexFront"),
          uTexBack: gl.getUniformLocation(packProg, "uTexBack"),
          uTexHolo: gl.getUniformLocation(packProg, "uTexHolo"),
          uTexNormal: gl.getUniformLocation(packProg, "uTexNormal"),
          uCamPos: gl.getUniformLocation(packProg, "uCamPos"),
          uFoilTint: gl.getUniformLocation(packProg, "uFoilTint"),
          uRarityCore: gl.getUniformLocation(packProg, "uRarityCore"),
          uRarityOuter: gl.getUniformLocation(packProg, "uRarityOuter"),
          uVariant: gl.getUniformLocation(packProg, "uVariant"),
          uIsLegendary: gl.getUniformLocation(packProg, "uIsLegendary"),
          uSweep: gl.getUniformLocation(packProg, "uSweep"),
        },
        uRay: {
          uProj: gl.getUniformLocation(rayProg, "uProj"),
          uView: gl.getUniformLocation(rayProg, "uView"),
          uRotX: gl.getUniformLocation(rayProg, "uRotX"),
          uRotY: gl.getUniformLocation(rayProg, "uRotY"),
          uBobY: gl.getUniformLocation(rayProg, "uBobY"),
          uShakeX: gl.getUniformLocation(rayProg, "uShakeX"),
          uRarityCore: gl.getUniformLocation(rayProg, "uRarityCore"),
          uRarityOuter: gl.getUniformLocation(rayProg, "uRarityOuter"),
          uTime: gl.getUniformLocation(rayProg, "uTime"),
          uIsLegendary: gl.getUniformLocation(rayProg, "uIsLegendary"),
          uIntensity: gl.getUniformLocation(rayProg, "uIntensity"),
        },
      };
    }
  }

  const ctx2d = !glRes ? canvas.getContext("2d") : null;

  function emitTearProgress(val: number): void {
    const clamped = clamp(val, 0, 1);
    if (Math.abs(clamped - lastReportedTear) >= 0.008 || clamped === 1 || clamped === 0) {
      lastReportedTear = clamped;
      options.onTearProgress?.(clamped);
    }
  }

  function startFinalRipSequence(): void {
    if (completingRip || disposed) return;
    completingRip = true;
    targetTearProgress = 1;
    ripAnimStartMs = typeof performance !== "undefined" ? performance.now() : Date.now();

    // Align front-facing smoothly so the two-piece foil whip & peeking cards face the player
    const twoPi = Math.PI * 2;
    const nearestFront = Math.round(rotY / twoPi) * twoPi;
    variantSpinTargetY = nearestFront;
    velY = 0;

    const climaxDuration = reducedMotion ? 90 : 290;
    try {
      if (typeof stageWrap.animate === "function") {
        stageWrap.animate(
          [
            { transform: "translate3d(0, 0px, 0) scale(1)", opacity: 1 },
            { transform: "translate3d(0, 4px, 0) scale(1.01)", opacity: 1, offset: 0.54 },
            { transform: "translate3d(0, 18px, 0) scale(0.97)", opacity: 0 },
          ],
          {
            duration: climaxDuration,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "forwards",
          }
        );
      }
    } catch {
      // Safe fallback in headless tests
    }

    completeTimerId = window.setTimeout(() => {
      if (disposed || ripCompleteFired) return;
      ripCompleteFired = true;
      tearProgress = 1;
      completePhase = 1;
      emitTearProgress(1);
      options.onTearComplete?.();
    }, climaxDuration);
  }

  // Dual-Zone Pointer Interaction mapped strictly against stageWrap (exact 100%x100% pack box)
  function isInTearZone(clientX: number, clientY: number): boolean {
    const rect = stageWrap.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const ux = (clientX - rect.left) / rect.width;
    const uy = (clientY - rect.top) / rect.height;
    return uy <= 0.34 || (uy <= 0.42 && ux <= 0.35);
  }

  const onPointerDown = (e: PointerEvent) => {
    if (disposed || completingRip) return;
    const wrapRect = stageWrap.getBoundingClientRect();
    if (wrapRect.width > 0 && wrapRect.height > 0) {
      const ux = (e.clientX - wrapRect.left) / wrapRect.width;
      const uy = (e.clientY - wrapRect.top) / wrapRect.height;
      // Ignore stray clicks way out in the outer transparent bleed margin
      if (ux < -0.12 || ux > 1.12 || uy < -0.16 || uy > 1.08) {
        return;
      }
    }
    activePointerId = e.pointerId;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without capture
    }

    variantSpinTargetY = null;
    if (isInTearZone(e.clientX, e.clientY)) {
      dragMode = "tear";
      stageWrap.dataset.dragging = "tear";
      // Gently orient pack toward front if torn while looking at back
      const twoPi = Math.PI * 2;
      const nearestFront = Math.round(rotY / twoPi) * twoPi;
      if (Math.abs(rotY - nearestFront) > 0.35) {
        rotY = nearestFront + (rotY - nearestFront) * 0.35;
      }
      velY = 0;
    } else {
      dragMode = "spin";
      stageWrap.dataset.dragging = "spin";
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (disposed || completingRip) return;

    if (activePointerId === null) {
      stageWrap.dataset.zone = isInTearZone(e.clientX, e.clientY) ? "tear" : "spin";
      return;
    }
    if (e.pointerId !== activePointerId) return;

    const rect = stageWrap.getBoundingClientRect();
    const w = Math.max(180, rect.width || wrapLogicalW);
    const h = Math.max(240, rect.height || wrapLogicalH);
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    if (dragMode === "tear") {
      const ux = clamp((e.clientX - rect.left) / w, 0, 1);
      const posMapped = clamp((ux - 0.12) / 0.70, 0, 1);
      const deltaStep = Math.max(0, dx / (w * 0.58));
      const nextTear = clamp(
        Math.max(targetTearProgress + deltaStep, posMapped * 0.94),
        0,
        1
      );
      if (nextTear > targetTearProgress) {
        targetTearProgress = nextTear;
        emitTearProgress(targetTearProgress);
      }
      // Subtle sympathetic tilt while pulling foil strip
      targetRotX = clamp(((e.clientY - rect.top) / h - 0.22) * 0.18, -0.18, 0.18);

      if (targetTearProgress >= 0.78) {
        startFinalRipSequence();
      }
    } else if (dragMode === "spin") {
      const spinDelta = dx * 0.0115;
      rotY += spinDelta;
      velY = velY * 0.45 + spinDelta * 0.55;
      const maxTiltRad = (18 * Math.PI) / 180;
      targetRotX = clamp(targetRotX + dy * 0.0065, -maxTiltRad, maxTiltRad);

      const speedNorm = clamp(Math.abs(velY) * 14, 0, 1);
      if (speedNorm > 0.035) {
        options.onSpin?.(speedNorm);
      }
    }
  };

  const endPointerGesture = (e: PointerEvent) => {
    if (activePointerId !== null && e.pointerId === activePointerId) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      activePointerId = null;
      if (dragMode === "tear" && !completingRip && targetTearProgress < 0.07) {
        targetTearProgress = 0;
        emitTearProgress(0);
      }
      dragMode = "none";
      delete stageWrap.dataset.dragging;
      targetRotX = 0;
    }
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", endPointerGesture);
  canvas.addEventListener("pointercancel", endPointerGesture);
  canvas.addEventListener("pointerleave", (e) => {
    if (activePointerId === null) {
      delete stageWrap.dataset.zone;
    } else {
      endPointerGesture(e);
    }
  });

  function renderWebGLFrame(
    nowSec: number,
    effRotX: number,
    effRotY: number,
    bobY: number,
    shakeX: number,
    camZDelta: number,
    sweepPhase: number
  ): void {
    if (!gl || !glRes) return;
    gl.viewport(0, 0, pixelW, pixelH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const aspect = pixelW / Math.max(1, pixelH);
    // Looming ~91%-92% rest framing of #pack-3d-mount with full 360-deg spin frustum clearance
    const fovRad = (37 * Math.PI) / 180;
    const halfTan = Math.tan(fovRad * 0.5);
    const absSinY = Math.abs(Math.sin(effRotY));
    const absCosY = Math.abs(Math.cos(effRotY));
    const absSinX = Math.abs(Math.sin(effRotX));
    const projSpanX = 1.30 * absCosY + 0.40 * absSinY + 0.16;
    const widthFitZ = projSpanX / (2 * halfTan * Math.max(0.46, aspect));
    const spinClearanceZ = 0.72 * absSinY + 0.34 * absSinX;
    const tearPullZ = -0.06 * smooth01((tearProgress - 0.18) / 0.62);
    const camZ = Math.max(
      2.65,
      Math.max(3.09, widthFitZ) + spinClearanceZ + camZDelta + tearPullZ
    );
    const proj = makePerspective(fovRad, aspect, 0.2, 18.0, BLEED_SCALE, 40 / 164);
    const view = makeTranslationView(camZ);

    const pal = TIER_PALETTES[options.tier];
    const rar = RARITY_HDR_COLORS[options.highestRarity];

    // Pass 1: Double-sided 3D Pillow Mylar Foil Pouch + Unified Tear-Strip + 3 Inner Collector Cards
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);

    gl.useProgram(glRes.packProg);
    gl.bindVertexArray(glRes.packVao);

    gl.uniformMatrix4fv(glRes.uPack.uProj, false, proj);
    gl.uniformMatrix4fv(glRes.uPack.uView, false, view);
    gl.uniform1f(glRes.uPack.uRotX, effRotX);
    gl.uniform1f(glRes.uPack.uRotY, effRotY);
    gl.uniform1f(glRes.uPack.uBobY, bobY);
    gl.uniform1f(glRes.uPack.uShakeX, shakeX);
    gl.uniform1f(glRes.uPack.uTearProgress, tearProgress);
    gl.uniform1f(glRes.uPack.uCompletePhase, completePhase);
    gl.uniform1f(glRes.uPack.uTime, nowSec);
    gl.uniform3f(glRes.uPack.uCamPos, 0, 0, camZ);
    gl.uniform3f(
      glRes.uPack.uFoilTint,
      pal.foilTint[0],
      pal.foilTint[1],
      pal.foilTint[2]
    );
    gl.uniform3f(glRes.uPack.uRarityCore, rar.core[0], rar.core[1], rar.core[2]);
    gl.uniform3f(glRes.uPack.uRarityOuter, rar.outer[0], rar.outer[1], rar.outer[2]);
    gl.uniform1f(glRes.uPack.uVariant, currentVariant);
    gl.uniform1f(
      glRes.uPack.uIsLegendary,
      options.highestRarity === "legendary" ? 1.0 : 0.0
    );
    gl.uniform1f(glRes.uPack.uSweep, sweepPhase);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glRes.texFront);
    gl.uniform1i(glRes.uPack.uTexFront, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, glRes.texBack);
    gl.uniform1i(glRes.uPack.uTexBack, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, glRes.texHolo);
    gl.uniform1i(glRes.uPack.uTexHolo, 2);

    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, glRes.texNormal);
    gl.uniform1i(glRes.uPack.uTexNormal, 3);

    gl.drawElements(gl.TRIANGLES, glRes.indexCount, gl.UNSIGNED_INT, 0);

    // Pass 2: Depth-Tested Prismatic Light Shafts (z = 0.002 behind front foil lip) + Cut-Tooth Flare
    if (tearProgress > 0.014) {
      const vertCount = fillVolumetricRayVertices(
        glRes.rayScratch,
        tearProgress,
        completePhase,
        nowSec
      );
      if (vertCount > 0) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);

        gl.useProgram(glRes.rayProg);
        gl.bindVertexArray(glRes.rayVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, glRes.rayVbo);
        gl.bufferSubData(
          gl.ARRAY_BUFFER,
          0,
          glRes.rayScratch.subarray(0, vertCount * 6)
        );

        gl.uniformMatrix4fv(glRes.uRay.uProj, false, proj);
        gl.uniformMatrix4fv(glRes.uRay.uView, false, view);
        gl.uniform1f(glRes.uRay.uRotX, effRotX);
        gl.uniform1f(glRes.uRay.uRotY, effRotY);
        gl.uniform1f(glRes.uRay.uBobY, bobY);
        gl.uniform1f(glRes.uRay.uShakeX, shakeX);
        gl.uniform3f(glRes.uRay.uRarityCore, rar.core[0], rar.core[1], rar.core[2]);
        gl.uniform3f(glRes.uRay.uRarityOuter, rar.outer[0], rar.outer[1], rar.outer[2]);
        gl.uniform1f(glRes.uRay.uTime, nowSec);
        gl.uniform1f(
          glRes.uRay.uIsLegendary,
          options.highestRarity === "legendary" ? 1.0 : 0.0
        );
        const climaxRay = smooth01((tearProgress - 0.16) / 0.64);
        const fadeOutClimax = 1.0 - smooth01((completePhase - 0.45) / 0.55);
        gl.uniform1f(
          glRes.uRay.uIntensity,
          clamp((0.46 + tearProgress * 0.72 + climaxRay * 0.44) * fadeOutClimax, 0, 1.52)
        );

        gl.drawArrays(gl.TRIANGLES, 0, vertCount);

        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }

    gl.bindVertexArray(null);
  }

  function renderFallback2DFrame(
    nowSec: number,
    effRotY: number,
    lungeScale: number,
    shakeX: number
  ): void {
    if (!ctx2d) return;
    ctx2d.clearRect(0, 0, pixelW, pixelH);
    ctx2d.save();
    const cx = pixelW * 0.5 + shakeX * (pixelW / BLEED_SCALE) * 0.3;
    const cy = pixelH * (86 / 164);
    const packH = (pixelH / BLEED_SCALE) * 0.895 * lungeScale;
    const packW = packH * (768 / 1080);

    const cosY = Math.cos(effRotY);
    const showingFront = cosY >= 0;
    const scaleX = Math.max(0.06, Math.abs(cosY));
    const sourceTex = showingFront ? frontTexCanvas : backTexCanvas;

    ctx2d.translate(cx, cy);
    ctx2d.scale(scaleX, 1);

    const splitSrcY = Math.round(sourceTex.height * 0.175);
    const splitDstH = packH * 0.175;
    const bodyDropY = completePhase * packH * 0.2;

    // Lower Pack Body
    ctx2d.drawImage(
      sourceTex,
      0,
      splitSrcY,
      sourceTex.width,
      sourceTex.height - splitSrcY,
      -packW * 0.5,
      -packH * 0.5 + splitDstH + bodyDropY,
      packW,
      packH - splitDstH
    );

    // Subtle seam glow in 2D fallback
    if (tearProgress > 0.02) {
      const rarHex = RARITY_HDR_COLORS[options.highestRarity].cssHex;
      const openW = packW * tearProgress;
      const g = ctx2d.createRadialGradient(
        -packW * 0.5 + openW * 0.5,
        -packH * 0.5 + splitDstH,
        3,
        -packW * 0.5 + openW * 0.5,
        -packH * 0.5 + splitDstH - 28,
        openW * 0.85 + 24
      );
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.38, rarHex);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx2d.save();
      ctx2d.globalCompositeOperation = "lighter";
      ctx2d.fillStyle = g;
      ctx2d.fillRect(-packW * 0.65, -packH * 0.78, packW * 1.3, splitDstH * 2.5);
      ctx2d.restore();
    }

    // Unified Top Tear-Strip lifting & whipping up-right
    ctx2d.save();
    ctx2d.translate(
      tearProgress * packW * 0.08 + completePhase * packW * 0.36,
      -tearProgress * packH * 0.09 - completePhase * packH * 0.24
    );
    ctx2d.rotate(-tearProgress * 0.14 - completePhase * 0.38);
    ctx2d.drawImage(
      sourceTex,
      0,
      0,
      sourceTex.width,
      splitSrcY,
      -packW * 0.5,
      -packH * 0.5,
      packW,
      splitDstH
    );
    ctx2d.restore();

    // Metallic sheen sweep
    const sweepX = Math.sin(effRotY * 2 + nowSec * 1.4) * packW * 0.45;
    const sheen = ctx2d.createLinearGradient(
      sweepX - packW * 0.25,
      -packH * 0.5,
      sweepX + packW * 0.25,
      packH * 0.5
    );
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0.24)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx2d.fillStyle = sheen;
    ctx2d.fillRect(-packW * 0.5, -packH * 0.5 + splitDstH + bodyDropY, packW, packH - splitDstH);
    ctx2d.restore();
  }

  function tick(nowMs: number): void {
    if (disposed) return;

    if (typeof document !== "undefined" && document.hidden) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    const nowSec = (nowMs - startTimeMs) * 0.001;

    // Spring-damped spin & tilt inertia (with exact 360-deg front-facing target on variant swap)
    if (dragMode !== "spin") {
      if (variantSpinTargetY !== null) {
        const rem = variantSpinTargetY - rotY;
        if (Math.abs(rem) > 0.004) {
          const step = rem * 0.24;
          rotY += step;
          velY = 0;
          if (Math.abs(step) > 0.005) {
            options.onSpin?.(clamp(Math.abs(step) * 10, 0, 1));
          }
        } else {
          rotY = variantSpinTargetY;
          variantSpinTargetY = null;
          velY = 0;
        }
      } else {
        rotY += velY;
        velY *= 0.935;
        if (Math.abs(velY) > 0.005) {
          options.onSpin?.(clamp(Math.abs(velY) * 14, 0, 1));
        } else if (Math.abs(velY) < 0.0002) {
          velY = 0;
        }
      }
    }
    rotX += (targetRotX - rotX) * 0.18;

    // Smooth tear progression & two-piece climax whip interpolation
    if (completingRip) {
      const elapsed = Math.max(0, nowMs - ripAnimStartMs);
      const tTear = clamp(elapsed / (reducedMotion ? 50 : 105), 0, 1);
      tearProgress = tearProgress + (1 - tearProgress) * (0.36 + 0.64 * tTear);
      completePhase = clamp(elapsed / (reducedMotion ? 80 : 280), 0, 1);
      emitTearProgress(tearProgress);
    } else {
      tearProgress += (targetTearProgress - tearProgress) * 0.28;
    }

    // Camera-lunge entrance pop + gleaming diagonal foil sweep (520ms, negative Z clamped to -0.08)
    let camZDelta = 0;
    let lungePitchX = 0;
    let sweepPhase = -5.0;
    let lungeScale2D = 1.0;
    const entElapsed = nowMs - entranceStartMs;
    if (!reducedMotion && entElapsed >= 0 && entElapsed < 520) {
      const entT = entElapsed / 520;
      if (entT < 0.34) {
        const s = smooth01(entT / 0.34);
        camZDelta = Math.max(-0.08, 0.30 * (1 - s) - 0.08 * s);
        lungePitchX = -0.08 * Math.sin(s * Math.PI);
      } else {
        const s = smooth01((entT - 0.34) / 0.66);
        camZDelta = Math.max(-0.08, -0.08 * (1 - s));
        lungePitchX = 0.035 * Math.sin(s * Math.PI);
      }
      sweepPhase = -0.35 + entT * 1.95;
      lungeScale2D = clamp(3.09 / (3.09 + camZDelta), 0.9, 1.03);
    }

    // Pre-burst pressurized foil vibration as tearProgress nears 0.76 threshold
    let shakeX = 0;
    let vibRotY = 0;
    let vibRotX = 0;
    if (!reducedMotion && !completingRip && tearProgress > 0.36) {
      const tension = smooth01((tearProgress - 0.36) / 0.40);
      shakeX = Math.sin(nowSec * 64.0) * 0.015 * tension;
      vibRotY = Math.cos(nowSec * 73.0) * 0.012 * tension;
      vibRotX = Math.sin(nowSec * 57.0) * 0.009 * tension;
    }

    const idleAmt = reducedMotion || dragMode !== "none" ? 0 : 1;
    const effRotY = rotY + Math.sin(nowSec * 1.25) * 0.09 * idleAmt + vibRotY;
    const effRotX = rotX + Math.cos(nowSec * 0.92) * 0.038 * idleAmt + lungePitchX + vibRotX;
    const tearHeadroomY = -0.042 * smooth01((tearProgress - 0.15) / 0.65);
    const bobY = Math.sin(nowSec * 1.75) * 0.02 * idleAmt + tearHeadroomY;

    if (glRes) {
      renderWebGLFrame(nowSec, effRotX, effRotY, bobY, shakeX, camZDelta, sweepPhase);
    } else if (ctx2d) {
      renderFallback2DFrame(nowSec, effRotY, lungeScale2D, shakeX);
    }

    rafId = requestAnimationFrame(tick);
  }

  if (typeof requestAnimationFrame === "function") {
    rafId = requestAnimationFrame(tick);
  }

  return {
    setPackVariant(index: number, title?: string): void {
      if (disposed) return;
      currentVariant = index;
      if (typeof title === "string" && title.length > 0) {
        currentTitle = title;
      }
      frontTexCanvas = renderFrontPackCanvas(
        options.tier,
        currentTitle,
        options.subtitle,
        options.weatherChip,
        currentVariant
      );
      backTexCanvas = renderBackPackCanvas(options.tier, currentVariant);
      if (gl && glRes) {
        uploadCanvasTexture(gl, glRes.texFront, frontTexCanvas);
        uploadCanvasTexture(gl, glRes.texBack, backTexCanvas);
      }
      // Exact 360-deg (2*PI) spin settling cleanly front-facing (rotY === 0 mod 2*PI) + entrance lunge
      const twoPi = Math.PI * 2;
      if (completingRip) {
        return;
      }
      if (reducedMotion) {
        rotY = Math.round(rotY / twoPi) * twoPi;
        variantSpinTargetY = null;
        velY = 0;
      } else {
        const anchorFront = Math.round(rotY / twoPi) * twoPi;
        variantSpinTargetY = anchorFront + twoPi;
        velY = 0;
        triggerEntranceLunge();
      }
    },

    pulseEntrance(): void {
      triggerEntranceLunge();
    },

    triggerQuickRip(): void {
      if (disposed || completingRip) return;
      startFinalRipSequence();
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      if (rafId && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
      if (completeTimerId) {
        window.clearTimeout(completeTimerId);
      }
      resizeObs?.disconnect();

      if (gl && glRes) {
        gl.deleteTexture(glRes.texFront);
        gl.deleteTexture(glRes.texBack);
        gl.deleteTexture(glRes.texHolo);
        gl.deleteTexture(glRes.texNormal);
        gl.deleteBuffer(glRes.packVbo);
        gl.deleteBuffer(glRes.packIbo);
        gl.deleteBuffer(glRes.rayVbo);
        gl.deleteVertexArray(glRes.packVao);
        gl.deleteVertexArray(glRes.rayVao);
        gl.deleteProgram(glRes.packProg);
        gl.deleteProgram(glRes.rayProg);
      }
      stageWrap.remove();
    },
  };
}

// ============================================================================
// PART 5: `attachHoloCardPhysics` — MULTI-LAYER OPTICAL FOIL & 2.5D SHADOWBOX
// ============================================================================

const RARITY_FOIL_PEAK: Record<HoloRarity, { etch: number; glitter: number; glare: number }> = {
  common: { etch: 0.36, glitter: 0.24, glare: 0.54 },
  rare: { etch: 0.76, glitter: 0.68, glare: 0.74 },
  phantom: { etch: 0.94, glitter: 0.92, glare: 0.86 },
  legendary: { etch: 1.0, glitter: 1.0, glare: 0.94 },
};

function findDirectChildByClass(parent: HTMLElement, cls: string): HTMLElement | null {
  for (let i = 0; i < parent.children.length; i++) {
    const ch = parent.children[i];
    if (ch instanceof HTMLElement && ch.classList.contains(cls)) {
      return ch;
    }
  }
  return null;
}

function ensureChildDiv(parent: HTMLElement, cls: string): HTMLElement {
  const existing = parent.querySelector<HTMLElement>(`.${cls}`);
  if (existing) return existing;
  const el = document.createElement("div");
  el.className = cls;
  el.setAttribute("aria-hidden", "true");
  parent.appendChild(el);
  return el;
}

export function attachHoloCardPhysics(
  cardEl: HTMLElement,
  options?: {
    rarity?: HoloRarity;
    starLevel?: 1 | 2 | 3;
    interactive?: boolean;
    reducedMotion?: boolean;
  }
): HoloTiltHandle {
  const reducedMotion = detectReducedMotion(options?.reducedMotion);
  const interactive = options?.interactive !== false;

  let currentRarity: HoloRarity =
    options?.rarity ??
    ((cardEl.dataset.rarity as HoloRarity | undefined) || "common");
  let currentStar: 1 | 2 | 3 =
    options?.starLevel ??
    (cardEl.dataset.star === "3" ? 3 : cardEl.dataset.star === "2" ? 2 : 1);

  cardEl.classList.add("holo-card--optical");
  cardEl.dataset.rarity = currentRarity;
  cardEl.dataset.star = String(currentStar);

  // Ensure the 4-layer optical foil rig + beveled card-stock edge + security seal exist
  let foilRig = findDirectChildByClass(cardEl, "holo-foil-rig");
  if (!foilRig) {
    foilRig = document.createElement("div");
    foilRig.className = "holo-foil-rig";
    foilRig.setAttribute("aria-hidden", "true");
    cardEl.appendChild(foilRig);
  }
  const etchLayer = ensureChildDiv(foilRig, "holo-etch-layer");
  const glitterA = ensureChildDiv(foilRig, "holo-glitter-a");
  const glitterB = ensureChildDiv(foilRig, "holo-glitter-b");
  const glareSpot = ensureChildDiv(foilRig, "holo-glare-spot");
  ensureChildDiv(cardEl, "holo-edge-bevel");
  ensureChildDiv(cardEl, "holo-security-seal");

  // On-demand spring physics (consumes 0% CPU while card is at rest!)
  let curNx = 0;
  let curNy = 0;
  let goalNx = 0;
  let goalNy = 0;
  let velNx = 0;
  let velNy = 0;
  let hovering = false;
  let springRaf = 0;
  let disposed = false;

  const getParallaxTargets = (): NodeListOf<Element> =>
    cardEl.querySelectorAll("[data-parallax]");

  const resetLayersToRest = () => {
    cardEl.classList.remove("is-tilting");
    releaseKeyframeState(cardEl);
    releaseKeyframeState(etchLayer);
    releaseKeyframeState(glitterA);
    releaseKeyframeState(glitterB);
    releaseKeyframeState(glareSpot);
    const pNodes = getParallaxTargets();
    for (let i = 0; i < pNodes.length; i++) {
      const node = pNodes[i];
      if (node) releaseKeyframeState(node);
    }
  };

  const stepSpring = () => {
    springRaf = 0;
    if (disposed) return;

    const stiffness = hovering ? 0.24 : 0.14;
    const damping = hovering ? 0.62 : 0.72;

    velNx = (velNx + (goalNx - curNx) * stiffness) * damping;
    velNy = (velNy + (goalNy - curNy) * stiffness) * damping;
    curNx += velNx;
    curNy += velNy;

    const settled =
      !hovering &&
      Math.abs(curNx) < 0.004 &&
      Math.abs(curNy) < 0.004 &&
      Math.abs(velNx) < 0.002 &&
      Math.abs(velNy) < 0.002;

    if (settled) {
      curNx = 0;
      curNy = 0;
      velNx = 0;
      velNy = 0;
      resetLayersToRest();
      return;
    }

    const maxDeg = currentStar === 3 ? 15 : 13.5;
    const rx = (-curNy * maxDeg).toFixed(2);
    const ry = (curNx * maxDeg).toFixed(2);
    const lift = hovering ? 1.032 : 1 + Math.hypot(curNx, curNy) * 0.025;

    applyKeyframeState(cardEl, {
      transform: `perspective(920px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(${lift.toFixed(3)}, ${lift.toFixed(3)}, 1)`,
    });

    const starBoost = currentStar === 3 ? 1.16 : currentStar === 2 ? 1.08 : 1.0;
    const peaks = RARITY_FOIL_PEAK[currentRarity];
    const tiltMag = clamp(Math.hypot(curNx, curNy), 0, 1.25);

    // 1. Guilloche / Sunburst Etched Diffraction shift & rotation
    const etchX = (-curNx * 21).toFixed(2);
    const etchY = (-curNy * 21).toFixed(2);
    const etchRot = (curNx * 22 - curNy * 14).toFixed(2);
    const etchOp = clamp((0.22 + tiltMag * 0.78) * peaks.etch * starBoost, 0.1, 0.98);
    applyKeyframeState(etchLayer, {
      transform: `translate3d(${etchX}%, ${etchY}%, 0) rotate(${etchRot}deg)`,
      opacity: Number(etchOp.toFixed(3)),
    });

    // 2. Opposite sub-pixel Micro-Glitter Lattices twinkling every 1 deg of tilt
    const degPhase = (curNx * maxDeg * 1.15 + curNy * maxDeg * 0.95) * 0.85;
    const twinkleA = 0.45 + 0.55 * Math.abs(Math.sin(degPhase * 2.4));
    const twinkleB = 0.45 + 0.55 * Math.abs(Math.cos(degPhase * 2.7 + 0.8));
    const glitBase = clamp((0.18 + tiltMag * 0.88) * peaks.glitter * starBoost, 0, 0.98);

    const gaX = (curNx * 6.5).toFixed(2);
    const gaY = (curNy * 6.5).toFixed(2);
    const gbX = (-curNx * 7.8).toFixed(2);
    const gbY = (-curNy * 7.8).toFixed(2);

    applyKeyframeState(glitterA, {
      transform: `translate3d(${gaX}px, ${gaY}px, 0)`,
      opacity: Number((glitBase * twinkleA).toFixed(3)),
    });
    applyKeyframeState(glitterB, {
      transform: `translate3d(${gbX}px, ${gbY}px, 0)`,
      opacity: Number((glitBase * twinkleB).toFixed(3)),
    });

    // 3. Specular Glare Spotlight
    const glareX = (curNx * 28).toFixed(2);
    const glareY = (curNy * 28).toFixed(2);
    const glareOp = clamp((0.18 + tiltMag * 0.72) * peaks.glare, 0.1, 0.92);
    applyKeyframeState(glareSpot, {
      transform: `translate3d(${glareX}%, ${glareY}%, 0)`,
      opacity: Number(glareOp.toFixed(3)),
    });

    // 4. 2.5D Shadowbox Parallax ([data-parallax="bg" | "mid" | "fg"])
    const pNodes = getParallaxTargets();
    for (let i = 0; i < pNodes.length; i++) {
      const node = pNodes[i];
      if (!node) continue;
      const layer = node.getAttribute("data-parallax");
      let shiftPx = 3;
      let scale = 1.03;
      if (layer === "bg") {
        shiftPx = 9;
        scale = 1.08;
      } else if (layer === "mid") {
        shiftPx = 3;
        scale = 1.03;
      } else if (layer === "fg") {
        shiftPx = -6;
        scale = 1.02;
      }
      const px = (curNx * shiftPx).toFixed(2);
      const py = (curNy * shiftPx).toFixed(2);
      applyKeyframeState(node, {
        transform: `translate(${px}px, ${py}px) scale(${scale})`,
      });
    }

    if (typeof requestAnimationFrame === "function") {
      springRaf = requestAnimationFrame(stepSpring);
    }
  };

  const ensureSpringRunning = () => {
    if (!springRaf && !disposed && typeof requestAnimationFrame === "function") {
      springRaf = requestAnimationFrame(stepSpring);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (disposed || reducedMotion) return;
    const rect = cardEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    goalNx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    goalNy = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    hovering = true;
    cardEl.classList.add("is-tilting");
    ensureSpringRunning();
  };

  const onPointerLeave = () => {
    if (disposed) return;
    hovering = false;
    goalNx = 0;
    goalNy = 0;
    ensureSpringRunning();
  };

  if (interactive) {
    cardEl.addEventListener("pointermove", onPointerMove);
    cardEl.addEventListener("pointerleave", onPointerLeave);
    cardEl.addEventListener("pointercancel", onPointerLeave);
  }

  return {
    updateRarity(rarity: HoloRarity, starLevel?: 1 | 2 | 3): void {
      if (disposed) return;
      currentRarity = rarity;
      cardEl.dataset.rarity = rarity;
      if (starLevel !== undefined) {
        currentStar = starLevel;
        cardEl.dataset.star = String(starLevel);
      }
    },

    pulseUpgrade(): void {
      if (disposed || reducedMotion) return;
      try {
        if (typeof cardEl.animate === "function") {
          cardEl.animate(
            [
              { transform: "perspective(920px) scale3d(1, 1, 1) rotateY(0deg)" },
              {
                transform:
                  "perspective(920px) scale3d(1.11, 1.11, 1.11) rotateY(14deg) rotateX(-6deg)",
                offset: 0.36,
              },
              {
                transform:
                  "perspective(920px) scale3d(1.04, 1.04, 1.04) rotateY(-5deg) rotateX(3deg)",
                offset: 0.72,
              },
              { transform: "perspective(920px) scale3d(1, 1, 1) rotateY(0deg)" },
            ],
            {
              duration: 560,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            }
          );
        }
        if (typeof etchLayer.animate === "function") {
          etchLayer.animate(
            [
              { opacity: 0.35, transform: "translate3d(-18%, -18%, 0) rotate(-12deg)" },
              { opacity: 1, transform: "translate3d(12%, 10%, 0) rotate(16deg)", offset: 0.45 },
              { opacity: 0.52, transform: "translate3d(0%, 0%, 0) rotate(0deg)" },
            ],
            { duration: 580, easing: "ease-out" }
          );
        }
        if (typeof glareSpot.animate === "function") {
          glareSpot.animate(
            [
              { opacity: 0.2, transform: "translate3d(-32%, -32%, 0)" },
              { opacity: 0.96, transform: "translate3d(28%, 28%, 0)", offset: 0.5 },
              { opacity: 0.24, transform: "translate3d(0%, 0%, 0)" },
            ],
            { duration: 540, easing: "ease-out" }
          );
        }
      } catch {
        // Safe fallback in headless tests
      }
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      if (springRaf && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(springRaf);
        springRaf = 0;
      }
      if (interactive) {
        cardEl.removeEventListener("pointermove", onPointerMove);
        cardEl.removeEventListener("pointerleave", onPointerLeave);
        cardEl.removeEventListener("pointercancel", onPointerLeave);
      }
      resetLayersToRest();
    },
  };
}
