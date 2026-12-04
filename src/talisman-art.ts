/**
 * talisman-art.ts — v2.0「机房渡劫（道法即代码）」black-gold silicon-wafer lithography art kit.
 *
 * Rules honoured by every function in this module:
 *  - Pure DOM construction via createElementNS / createElement (no HTML string injection).
 *  - Zero inline attribute styling or runtime style writes: only SVG presentation attributes,
 *    `class`, `data-*` and `aria-*`.
 *  - Zero OS emoji glyphs: every pictogram is hand-built vector geometry.
 *  - Every <defs> id is unique per instance (safe to render many copies at once).
 *
 * CSS hooks exposed:
 *  .ui-icon / .ui-icon--{name}            stroke = currentColor
 *  .talisman-seal / .talisman-seal--{variant}
 *  .jade-hp-bar[data-compact] > .jade-pip(.jade-pip--full|--empty|--critical) > .jade-pip__gem
 *  .talisman-art / .talisman-art--{kind} / .talisman-art--plus
 *  .etched-crest / .etched-crest--{kind} / .etched-crest--{pillar}
 *  .boss-portrait / .boss-portrait--stage-{n}
 *  .bagua-arena > .bagua-ring-outer / .bagua-ring-inner / .bagua-eye
 *  .talisman-card-back
 */
import type { BuildPillarId, CombatCardKind } from "./types";

const SVG_NS = "http://www.w3.org/2000/svg";

/* ------------------------------------------------------------------ */
/* Unified v2.0 Silicon-Wafer & Gold-Lithography Tokens                */
/* ------------------------------------------------------------------ */

export const TALISMAN_PALETTE = {
  void0: "#05070e",
  inkAbyss: "#080c18",
  inkLacquer: "#0e1324",
  waferMid: "#12192e",
  indigoSlate: "#151d34",
  gold: "#c9a45c",
  goldHi: "#e2c280",
  goldDeep: "#8f6d32",
  jade: "#7fd1c1",
  jadeDeep: "#2f7f73",
  cinnabar: "#b8332a",
  cinnabarHi: "#d84b3e",
  paper: "#f3ead6",
  paperDeep: "#d4c39e",
  inkLine: "#05070e",
  pillarBerserk: "#d8863e",
  pillarDrama: "#d84b3e",
  pillarHoarder: "#7fb2d8",
  pillarGuardian: "#7fd1c1",
} as const;

export const PILLAR_LITH_COLORS: Record<BuildPillarId, string> = {
  berserk: "#d8863e",
  drama: "#d84b3e",
  hoarder: "#7fb2d8",
  guardian: "#7fd1c1",
};

export const PILLAR_SEAL_CHARS: Record<BuildPillarId, string> = {
  berserk: "F",
  drama: "B",
  hoarder: "S",
  guardian: "A",
};

const P = TALISMAN_PALETTE;
const SERIF_FONT =
  '"STZhongsong", "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "STKaiti", "KaiTi", serif';
const SEAL_FONT =
  '"STKaiti", "KaiTi", "Kaiti SC", "STZhongsong", "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif';
const MONO_FONT = '"JetBrains Mono", "Cascadia Mono", "SFMono-Regular", Consolas, monospace';

/* ------------------------------------------------------------------ */
/* Low-level helpers                                                   */
/* ------------------------------------------------------------------ */

type Attrs = Record<string, string | number>;

let uidSeq = 0;
function uid(prefix: string): string {
  uidSeq += 1;
  return `ta-${prefix}-${uidSeq.toString(36)}`;
}

function el<K extends keyof SVGElementTagNameMap>(
  parent: Element | null,
  tag: K,
  attrs: Attrs = {}
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key of Object.keys(attrs)) {
    node.setAttribute(key, String(attrs[key]));
  }
  if (parent) parent.appendChild(node);
  return node;
}

function makeSvg(viewBox: string, className: string, label?: string): SVGSVGElement {
  const svg = el(null, "svg", { viewBox, class: className, focusable: "false" });
  if (label) {
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
  } else {
    svg.setAttribute("aria-hidden", "true");
  }
  return svg;
}

type Stop = [offset: number, color: string, opacity?: number];

function addStops(grad: Element, stops: Stop[]): void {
  for (const [offset, color, opacity] of stops) {
    el(grad, "stop", {
      offset,
      "stop-color": color,
      "stop-opacity": opacity ?? 1,
    });
  }
}

function linGrad(defs: Element, stops: Stop[], x1 = 0, y1 = 0, x2 = 0, y2 = 1): string {
  const id = uid("lg");
  const grad = el(defs, "linearGradient", { id, x1, y1, x2, y2 });
  addStops(grad, stops);
  return `url(#${id})`;
}

function radGrad(defs: Element, stops: Stop[], cx = 0.5, cy = 0.5, r = 0.5): string {
  const id = uid("rg");
  const grad = el(defs, "radialGradient", { id, cx, cy, r });
  addStops(grad, stops);
  return `url(#${id})`;
}

function hashStr(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rngFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clampInt(n: number, lo: number, hi: number): number {
  if (!Number.isFinite(n)) return lo;
  return Math.min(hi, Math.max(lo, Math.floor(n)));
}

/** Four-point star path centred on (x, y). */
function starPath(x: number, y: number, r: number): string {
  const k = r * 0.2;
  return (
    `M${r2(x)} ${r2(y - r)} Q${r2(x + k)} ${r2(y - k)} ${r2(x + r)} ${r2(y)} ` +
    `Q${r2(x + k)} ${r2(y + k)} ${r2(x)} ${r2(y + r)} ` +
    `Q${r2(x - k)} ${r2(y + k)} ${r2(x - r)} ${r2(y)} ` +
    `Q${r2(x - k)} ${r2(y - k)} ${r2(x)} ${r2(y - r)} Z`
  );
}

function sparkle(g: Element, x: number, y: number, r: number, fill: string = P.goldHi, opacity = 1): void {
  el(g, "path", { d: starPath(x, y, r), fill, opacity });
}

/** Archimedean spiral as a polyline path. */
function spiralPath(cx: number, cy: number, r0: number, r1: number, turns: number, start = 0): string {
  const steps = Math.max(12, Math.round(turns * 28));
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = start + t * turns * Math.PI * 2;
    const r = r0 + (r1 - r0) * t;
    d += `${i === 0 ? "M" : "L"}${r2(cx + Math.cos(a) * r)} ${r2(cy + Math.sin(a) * r)} `;
  }
  return d.trim();
}

/** Etched circuit-cloud motif, 30 x 12 units at scale 1. */
const CLOUD_D =
  "M2 12 C-1 12 -1 7 3 7 C3 3 8 1 11 4 C13 0 20 0 21 4 C24 2 29 4 28 8 C31 8 31 12 28 12 Z";
const CLOUD_CURL = "M11 4 C10 7 13 8.4 14.6 6.4 M21 4 C20.2 6.4 22.4 8.2 24.4 7";

function drawCloud(
  parent: Element,
  x: number,
  y: number,
  s: number,
  fill: string,
  stroke: string,
  opacity = 1,
  flip = false
): void {
  const g = el(parent, "g", {
    transform: `translate(${r2(x)} ${r2(y)}) scale(${flip ? -s : s} ${s})`,
    opacity,
  });
  el(g, "path", {
    d: CLOUD_D,
    fill,
    stroke,
    "stroke-width": 0.9,
    "vector-effect": "non-scaling-stroke",
    "stroke-linejoin": "round",
  });
  el(g, "path", {
    d: CLOUD_CURL,
    fill: "none",
    stroke,
    "stroke-width": 0.8,
    "vector-effect": "non-scaling-stroke",
    "stroke-linecap": "round",
  });
}

function taijiPath(cx: number, cy: number, r: number): string {
  const h = r / 2;
  return (
    `M${cx} ${cy - r} A${r} ${r} 0 0 1 ${cx} ${cy + r} ` +
    `A${h} ${h} 0 0 1 ${cx} ${cy} A${h} ${h} 0 0 0 ${cx} ${cy - r} Z`
  );
}

/* ------------------------------------------------------------------ */
/* UI icons (24 x 24, stroke = currentColor)                           */
/* ------------------------------------------------------------------ */

export type UiIconName =
  | "sword"
  | "shield"
  | "scroll"
  | "crown"
  | "spark"
  | "deck"
  | "discard"
  | "timer"
  | "bolt"
  | "eye"
  | "volume_on"
  | "volume_off"
  | "fullscreen"
  | "viewport"
  | "refresh"
  | "more"
  | "tea"
  | "seal_pass"
  | "warning"
  | "lock"
  | "close"
  | "swap"
  | "dice";

type IconPart =
  | { p: string; fill?: boolean }
  | { c: [number, number, number]; fill?: boolean }
  | { rect: [number, number, number, number, number]; fill?: boolean };

const ICON_PARTS: Record<UiIconName, IconPart[]> = {
  sword: [
    { p: "M20 4 V8 L10.5 17.5 L6.5 13.5 L16 4 Z" },
    { p: "M4.5 12.5 L11.5 19.5" },
    { p: "M7.5 16.5 L3.8 20.2" },
    { p: "M18 6 L9 15" },
  ],
  shield: [
    { p: "M12 3 L19 6 V11 C19 16 15.5 19.5 12 21 C8.5 19.5 5 16 5 11 V6 Z" },
    { p: "M12 7 V17 M8.5 11.5 H15.5" },
  ],
  scroll: [
    { p: "M7 5 H16 V18.5 A2 2 0 0 1 14 20.5 H7.5 A2 2 0 0 1 5.5 18.5 V6.5 A1.5 1.5 0 0 1 7 5 Z" },
    { p: "M16 5 A2 2 0 0 1 18.5 7 V8.5 H16" },
    { p: "M8.5 9.5 H13 M8.5 12.5 H13 M8.5 15.5 H11.5" },
  ],
  crown: [
    { p: "M4.5 17.5 L5.5 8 L9.5 11.5 L12 5.5 L14.5 11.5 L18.5 8 L19.5 17.5 Z" },
    { p: "M5 20.5 H19" },
    { c: [12, 14, 1.1], fill: true },
  ],
  spark: [
    { p: "M12 3 C12.8 9 15 11.2 21 12 C15 12.8 12.8 15 12 21 C11.2 15 9 12.8 3 12 C9 11.2 11.2 9 12 3 Z" },
  ],
  deck: [
    { rect: [8, 4, 11, 15, 1.5] },
    { p: "M5.5 7 V19.5 A1.5 1.5 0 0 0 7 21 H15" },
    { p: "M13.5 8.5 L15.8 11.5 L13.5 14.5 L11.2 11.5 Z" },
  ],
  discard: [
    { p: "M8.5 3.8 L18.5 5.6 L16 20.2 L6 18.4 Z" },
    { p: "M9.8 9.6 L14.4 13.6 M14.6 9.6 L9.6 13.6" },
  ],
  timer: [
    { c: [12, 13.5, 7] },
    { p: "M12 13.5 V9.5 M12 13.5 L14.8 15.6" },
    { p: "M9.5 3 H14.5 M12 3 V6.5" },
  ],
  bolt: [{ p: "M13.5 3 L5 13.5 H11 L10 21 L19 10 H13 Z" }],
  eye: [
    { p: "M2.5 12 C5 7 8.5 5 12 5 C15.5 5 19 7 21.5 12 C19 17 15.5 19 12 19 C8.5 19 5 17 2.5 12 Z" },
    { c: [12, 12, 3] },
  ],
  volume_on: [
    { p: "M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4 Z" },
    { p: "M15.5 9 C17 10.5 17 13.5 15.5 15" },
    { p: "M18 6.5 C21 9.5 21 14.5 18 17.5" },
  ],
  volume_off: [
    { p: "M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4 Z" },
    { p: "M15.5 9.5 L20.5 14.5 M20.5 9.5 L15.5 14.5" },
  ],
  fullscreen: [{ p: "M4 9 V4 H9 M15 4 H20 V9 M20 15 V20 H15 M9 20 H4 V15" }],
  viewport: [
    { rect: [3, 4.5, 18, 12, 1.5] },
    { p: "M9 20 H15 M12 16.5 V20" },
  ],
  refresh: [
    { p: "M19.5 12 A7.5 7.5 0 1 1 16.8 6.2" },
    { p: "M17.5 2.8 V6.8 H13.5" },
  ],
  more: [
    { c: [6, 12, 1.5], fill: true },
    { c: [12, 12, 1.5], fill: true },
    { c: [18, 12, 1.5], fill: true },
  ],
  tea: [
    { p: "M5 10 H17 V14 C17 17.3 14.3 20 11 20 C7.7 20 5 17.3 5 14 Z" },
    { p: "M17 11.5 H18.5 A2.5 2.5 0 0 1 18.5 16.5 H16.5" },
    { p: "M9 3.5 C8 5 10 6 9 7.5 M13 3.5 C12 5 14 6 13 7.5" },
  ],
  seal_pass: [
    { p: "M10 3.5 H14 V8 L17.5 11 H6.5 L10 8 Z" },
    { rect: [4.5, 11.5, 15, 4, 1] },
    { p: "M8.5 19 L11 21 L15.5 17.5" },
  ],
  warning: [
    { p: "M12 3.5 L21 19.5 H3 Z" },
    { p: "M12 9.5 V14" },
    { c: [12, 16.8, 0.9], fill: true },
  ],
  lock: [
    { rect: [5, 10.5, 14, 10, 1.5] },
    { p: "M8 10.5 V7.5 A4 4 0 0 1 16 7.5 V10.5" },
    { p: "M12 14.5 V16.5" },
  ],
  close: [{ p: "M6 6 L18 18 M18 6 L6 18" }],
  swap: [
    { p: "M4 8 H18 M14.5 4.5 L18 8 L14.5 11.5" },
    { p: "M20 16 H6 M9.5 12.5 L6 16 L9.5 19.5" },
  ],
  dice: [
    { rect: [4, 4, 16, 16, 3] },
    { c: [8.5, 8.5, 1.2], fill: true },
    { c: [15.5, 8.5, 1.2], fill: true },
    { c: [12, 12, 1.2], fill: true },
    { c: [8.5, 15.5, 1.2], fill: true },
    { c: [15.5, 15.5, 1.2], fill: true },
  ],
};

export function createUiIconSvg(name: UiIconName, size?: number): SVGSVGElement {
  const svg = makeSvg("0 0 24 24", `ui-icon ui-icon--${name}`);
  const dim = typeof size === "number" && size > 0 ? String(size) : "1em";
  svg.setAttribute("width", dim);
  svg.setAttribute("height", dim);
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.6");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const parts = ICON_PARTS[name] ?? ICON_PARTS.spark;
  for (const part of parts) {
    const fillAttrs: Attrs = part.fill ? { fill: "currentColor", stroke: "none" } : {};
    if ("p" in part) {
      el(svg, "path", { d: part.p, ...fillAttrs });
    } else if ("c" in part) {
      el(svg, "circle", { cx: part.c[0], cy: part.c[1], r: part.c[2], ...fillAttrs });
    } else {
      const [x, y, w, h, rx] = part.rect;
      el(svg, "rect", { x, y, width: w, height: h, rx, ...fillAttrs });
    }
  }
  return svg;
}

/* ------------------------------------------------------------------ */
/* Carved wafer seals (敕令与道统单字印)                                 */
/* ------------------------------------------------------------------ */

export type SealVariant = "cinnabar" | "gold" | "jade" | "ink";

const SEAL_COLORS: Record<SealVariant, { fill: string; ink: string; edge: string }> = {
  cinnabar: { fill: "#b8332a", ink: "#f3ead6", edge: "#d84b3e" },
  gold: { fill: "#9e7936", ink: "#f3ead6", edge: "#e2c280" },
  jade: { fill: "#23645b", ink: "#eaf7f2", edge: "#7fd1c1" },
  ink: { fill: "#0e1324", ink: "#e2c280", edge: "#c9a45c" },
};

function sealOutline(seed: number): string {
  const rnd = rngFrom(seed);
  const pts: Array<[number, number]> = [];
  const lo = 2;
  const hi = 34;
  const step = 4;
  const bigBiteA = Math.floor(rnd() * 32);
  const bigBiteB = (bigBiteA + 13 + Math.floor(rnd() * 6)) % 32;
  let idx = 0;
  const push = (x: number, y: number, nx: number, ny: number) => {
    const bite = idx === bigBiteA || idx === bigBiteB ? 1.3 : rnd() * 0.65;
    pts.push([x + nx * bite, y + ny * bite]);
    idx += 1;
  };
  for (let x = lo; x < hi; x += step) push(x, lo, 0, 1);
  for (let y = lo; y < hi; y += step) push(hi, y, -1, 0);
  for (let x = hi; x > lo; x -= step) push(x, hi, 0, -1);
  for (let y = hi; y > lo; y -= step) push(lo, y, 1, 0);
  return `M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join(" L")} Z`;
}

export function createCinnabarSealSvg(label: string, variant: SealVariant = "cinnabar"): SVGSVGElement {
  const v: SealVariant = variant in SEAL_COLORS ? variant : "cinnabar";
  const colors = SEAL_COLORS[v];
  const text = (label ?? "").trim();
  const chars = Array.from(text.length > 0 ? text : "V").slice(0, 4);
  const svg = makeSvg("0 0 36 36", `talisman-seal talisman-seal--${v}`, chars.join(""));
  const seed = hashStr(`${chars.join("")}|${v}`);
  const rnd = rngFrom(seed ^ 0x9e3779b9);

  el(svg, "path", {
    d: sealOutline(seed),
    fill: colors.fill,
    stroke: colors.edge,
    "stroke-width": 0.7,
    "stroke-linejoin": "round",
  });
  el(svg, "rect", {
    x: 5,
    y: 5,
    width: 26,
    height: 26,
    rx: 1.5,
    fill: "none",
    stroke: colors.ink,
    "stroke-width": 1.15,
    opacity: 0.9,
  });

  const textAttrs = (x: number, y: number, size: number): Attrs => ({
    x,
    y,
    "font-size": size,
    "font-family": SEAL_FONT,
    "font-weight": 600,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    fill: colors.ink,
  });
  const layout: Array<[number, number]> =
    chars.length === 1
      ? [[18, 18.6]]
      : chars.length === 2
        ? [
            [18, 12.4],
            [18, 24.2],
          ]
        : chars.length === 3
          ? [
              [18, 10.6],
              [18, 18.2],
              [18, 25.8],
            ]
          : [
              [23.4, 12.6],
              [23.4, 23.8],
              [12.6, 12.6],
              [12.6, 23.8],
            ];
  const size = chars.length === 1 ? 17 : chars.length === 2 ? 10.6 : chars.length === 3 ? 7.4 : 9.4;
  chars.forEach((ch, i) => {
    const [x, y] = layout[i] ?? [18, 18];
    const t = el(svg, "text", textAttrs(x, y, size));
    t.textContent = ch;
  });

  const specks = el(svg, "g", { class: "talisman-seal__wear" });
  for (let i = 0; i < 5; i++) {
    el(specks, "circle", {
      cx: r2(6 + rnd() * 24),
      cy: r2(6 + rnd() * 24),
      r: r2(0.3 + rnd() * 0.45),
      fill: colors.fill,
    });
  }
  return svg;
}

/**
 * Maps signature move kinds strictly to v2.0 pillar & verdict seal glyphs
 * (狂 / 破 / 奇 / 镇 / 克 / 压 / 斩).
 */
export function getCardSealChar(kind: CombatCardKind): { seal: string; variant: SealVariant } {
  switch (kind) {
    case "strike":
      return { seal: "F", variant: "cinnabar" };
    case "espresso":
      return { seal: "F", variant: "gold" };
    case "repeater":
      return { seal: "F", variant: "gold" };
    case "duel":
      return { seal: "B", variant: "cinnabar" };
    case "melon":
      return { seal: "B", variant: "cinnabar" };
    case "storm429":
      return { seal: "S", variant: "cinnabar" };
    case "steal":
      return { seal: "S", variant: "ink" };
    case "unplug":
      return { seal: "S", variant: "jade" };
    case "mute":
      return { seal: "S", variant: "cinnabar" };
    case "qin_ward":
      return { seal: "A", variant: "gold" };
    case "vps_shield":
      return { seal: "A", variant: "jade" };
    case "dodge":
      return { seal: "A", variant: "jade" };
    case "peach":
      return { seal: "A", variant: "jade" };
    default:
      return { seal: "C", variant: "gold" };
  }
}

/* ------------------------------------------------------------------ */
/* Dao-Heart magatama bar (道心勾玉条)                                  */
/* ------------------------------------------------------------------ */

const MAGATAMA_D =
  "M10 1.5 A6.5 6.5 0 0 1 16.3 9.6 C15.4 15.8 10.6 20.6 4.4 22.4 C7.6 19.2 8.6 16.4 7.8 14.2 A6.5 6.5 0 0 1 10 1.5 Z";

function createMagatamaSvg(state: "full" | "empty" | "critical"): SVGSVGElement {
  const svg = makeSvg("0 0 20 24", `jade-pip__gem jade-pip__gem--${state}`);
  if (state === "empty") {
    el(svg, "path", {
      d: MAGATAMA_D,
      fill: "#0b1020",
      stroke: "rgba(201,164,92,0.52)",
      "stroke-width": 0.9,
    });
    el(svg, "path", {
      d: "M9.2 3.6 L11 7.6 L8.6 10.8 L10.4 14.6 L8.8 17.4",
      fill: "none",
      stroke: "#36405a",
      "stroke-width": 0.75,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    });
    el(svg, "circle", { cx: 10, cy: 8.2, r: 1.8, fill: "none", stroke: "#36405a", "stroke-width": 0.6 });
    return svg;
  }
  const defs = el(svg, "defs");
  const crit = state === "critical";
  const body = linGrad(
    defs,
    crit
      ? [
          [0, "#f3ead6"],
          [0.45, "#d84b3e"],
          [1, "#7e1f18"],
        ]
      : [
          [0, "#e2f7f1"],
          [0.45, P.jade],
          [1, P.jadeDeep],
        ],
    0.15,
    0,
    0.85,
    1
  );
  const glow = radGrad(
    defs,
    [
      [0, crit ? "#d84b3e" : "#bff2e6", 0.55],
      [1, crit ? "#d84b3e" : "#bff2e6", 0],
    ],
    0.5,
    0.4,
    0.6
  );
  el(svg, "circle", { cx: 10, cy: 11, r: 10, fill: glow });
  el(svg, "path", {
    d: MAGATAMA_D,
    fill: body,
    stroke: crit ? "#e2c280" : "#1c5249",
    "stroke-width": 0.85,
    "stroke-linejoin": "round",
  });
  el(svg, "path", {
    d: "M6.2 5.4 C7.4 3.6 9.8 3 11.8 3.7",
    fill: "none",
    stroke: "#f3ead6",
    "stroke-width": 1.2,
    "stroke-linecap": "round",
    opacity: 0.78,
  });
  el(svg, "path", {
    d: "M14.6 12.4 C13.8 15.4 11.6 18 8.6 19.8",
    fill: "none",
    stroke: "#f3ead6",
    "stroke-width": 0.6,
    "stroke-linecap": "round",
    opacity: 0.35,
  });
  el(svg, "circle", { cx: 10, cy: 8.2, r: 2, fill: P.goldHi, stroke: "#5c4318", "stroke-width": 0.5 });
  el(svg, "circle", { cx: 9.4, cy: 7.6, r: 0.6, fill: "#f3ead6", opacity: 0.88 });
  return svg;
}

export function createJadeHpBarElement(
  hp: number,
  maxHp: number,
  opts?: { compact?: boolean }
): HTMLElement {
  const max = clampInt(maxHp, 0, 99);
  const cur = clampInt(hp, 0, max);
  const critical = cur > 0 && cur <= 1;
  const bar = document.createElement("div");
  bar.className = critical ? "jade-hp-bar jade-hp-bar--critical" : "jade-hp-bar";
  bar.setAttribute("data-compact", opts?.compact ? "true" : "false");
  bar.setAttribute("data-hp", String(cur));
  bar.setAttribute("data-max-hp", String(max));
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", `Core ${cur}/${max}`);
  for (let i = 0; i < max; i++) {
    const pip = document.createElement("span");
    const full = i < cur;
    const state: "full" | "empty" | "critical" = !full ? "empty" : critical ? "critical" : "full";
    pip.className =
      state === "empty"
        ? "jade-pip jade-pip--empty"
        : state === "critical"
          ? "jade-pip jade-pip--full jade-pip--critical"
          : "jade-pip jade-pip--full";
    pip.appendChild(createMagatamaSvg(state));
    bar.appendChild(pip);
  }
  return bar;
}

export const createDaoHeartBarElement = createJadeHpBarElement;

/* ------------------------------------------------------------------ */
/* Silicon-Wafer Gold-Lithography Vector Illustrations (0 0 120 128)   */
/* ------------------------------------------------------------------ */

const ETCH_GOLD = P.goldHi;
const ETCH_BRASS = P.gold;
const ETCH_ICE = "#7fb2d8";
const ETCH_JADE = P.jade;
const ETCH_ALERT = P.cinnabarHi;
const ETCH_PAPER = P.paper;
const WAFER_DEEP = "#070b16";
const WAFER_FILL = "#0d1426";
const WAFER_SLATE = "#151f38";

const W1 = 1.65; // primary lithography trace
const W2 = 0.9; // secondary trace

interface ArtCtx {
  svg: SVGSVGElement;
  defs: SVGDefsElement;
  art: SVGGElement;
  accent: string;
}

function line(g: Element, d: string, stroke: string, width: number, extra: Attrs = {}): SVGPathElement {
  return el(g, "path", {
    d,
    fill: "none",
    stroke,
    "stroke-width": width,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    ...extra,
  });
}

function shape(
  g: Element,
  d: string,
  fill: string,
  stroke: string = ETCH_GOLD,
  width: number = W2,
  extra: Attrs = {}
): SVGPathElement {
  return el(g, "path", {
    d,
    fill,
    stroke,
    "stroke-width": width,
    "stroke-linejoin": "round",
    ...extra,
  });
}

function bladeFill(defs: Element): string {
  return linGrad(defs, [
    [0, "#f3ead6"],
    [0.52, "#7fd1c1"],
    [1, "#204e54"],
  ]);
}

function bronzeFill(defs: Element): string {
  return linGrad(
    defs,
    [
      [0, "#e2c280"],
      [0.5, "#9e7936"],
      [1, "#2a1f10"],
    ],
    0,
    0,
    1,
    1
  );
}

function waferPlateFill(defs: Element): string {
  return linGrad(defs, [
    [0, "#18233e"],
    [1, "#090e1c"],
  ]);
}

/** Flying sword pointing along +x from the guard at (0,0), rendered in gold/jade lithography. */
function drawSword(ctx: ArtCtx, parent: Element, x: number, y: number, angle: number, len: number, ghost = false): void {
  const s = el(parent, "g", { transform: `translate(${x} ${y}) rotate(${angle})` });
  if (ghost) s.setAttribute("opacity", "0.44");
  shape(
    s,
    `M0 -2.4 L${len - 9} -2.4 L${len} 0 L${len - 9} 2.4 L0 2.4 Z`,
    ghost ? "none" : bladeFill(ctx.defs),
    ghost ? ETCH_ICE : ETCH_GOLD,
    W2,
    ghost ? { "stroke-dasharray": "3 2" } : {}
  );
  line(s, `M2 0 L${len - 11} 0`, ETCH_PAPER, 0.55, { opacity: 0.72 });
  shape(s, "M-1 -6.5 Q1.5 0 -1 6.5 L1.6 6.5 Q3.4 0 1.6 -6.5 Z", ETCH_GOLD, WAFER_DEEP, 0.7);
  el(s, "rect", { x: -13, y: -1.7, width: 12, height: 3.4, rx: 1, fill: P.cinnabar, stroke: ETCH_GOLD, "stroke-width": 0.65 });
  el(s, "circle", { cx: -14.8, cy: 0, r: 2.3, fill: ETCH_GOLD, stroke: WAFER_DEEP, "stroke-width": 0.6 });
  line(s, "M-16 1.5 C-20 6 -16 10 -21 14", ETCH_ALERT, W2);
}

function drawPagoda(
  g: Element,
  cx: number,
  baseY: number,
  tiers: number,
  w0: number,
  roof: string,
  body: string,
  stroke: string = ETCH_GOLD
): number {
  let y = baseY;
  let w = w0;
  for (let i = 0; i < tiers; i++) {
    el(g, "rect", {
      x: r2(cx - w / 2 + 3),
      y: r2(y - 7),
      width: r2(w - 6),
      height: 7,
      fill: body,
      stroke,
      "stroke-width": W2,
    });
    // Server rack LED / comment traces on every floor
    line(g, `M${r2(cx - w / 2 + 6)} ${r2(y - 3.5)} H${r2(cx + w / 2 - 6)}`, ETCH_JADE, 0.65, {
      "stroke-dasharray": "2.5 1.5",
      opacity: 0.82,
    });
    shape(
      g,
      `M${r2(cx - w / 2 - 3)} ${r2(y - 7)} Q${r2(cx - w / 2 + 1)} ${r2(y - 8)} ${r2(cx - w / 2 + 4)} ${r2(y - 12)} ` +
        `L${r2(cx + w / 2 - 4)} ${r2(y - 12)} Q${r2(cx + w / 2 - 1)} ${r2(y - 8)} ${r2(cx + w / 2 + 3)} ${r2(y - 7)} Z`,
      roof,
      stroke,
      W2
    );
    y -= 12;
    w -= w0 * 0.16;
  }
  line(g, `M${cx} ${y} V${y - 9}`, ETCH_GOLD, W2);
  el(g, "circle", { cx, cy: y - 10, r: 1.7, fill: ETCH_GOLD, stroke: WAFER_DEEP, "stroke-width": 0.5 });
  return y;
}

function drawWaferCircuitTraces(parent: Element, seedKey: string, accent: string, subtle = false): void {
  const traces = el(parent, "g", {
    class: "talisman-art__wafer-grid",
    opacity: subtle ? 0.28 : 0.34,
  });
  // Fine silicon die grid
  if (!subtle) {
    for (let x = 12; x < 120; x += 12) {
      line(traces, `M${x} 4 V124`, ETCH_BRASS, 0.3, { opacity: 0.28 });
    }
    for (let y = 12; y < 128; y += 12) {
      line(traces, `M4 ${y} H116`, ETCH_BRASS, 0.3, { opacity: 0.28 });
    }
  }

  // Deterministic 45-deg PCB photolithography traces + gold via pads
  const rnd = rngFrom(hashStr(seedKey));
  const busCoords: Array<[string, number, number]> = [
    ["M10 22 H24 L32 30", 32, 30],
    ["M110 24 H96 L88 32", 88, 32],
    ["M10 104 H22 L30 96", 30, 96],
    ["M110 102 H96 L88 94", 88, 94],
  ];
  busCoords.forEach(([d, vx, vy], idx) => {
    const col = idx % 2 === 0 ? ETCH_BRASS : accent;
    line(traces, d, col, 0.75, { opacity: 0.75 });
    el(traces, "circle", {
      cx: vx + Math.round((rnd() - 0.5) * 1.2),
      cy: vy,
      r: 1.35,
      fill: WAFER_DEEP,
      stroke: col,
      "stroke-width": 0.75,
    });
  });
}

function cardArtBase(kind: CombatCardKind, tint: string, isPlus: boolean): ArtCtx {
  const svg = makeSvg("0 0 120 128", `talisman-art talisman-art--${kind}${isPlus ? " talisman-art--plus" : ""}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  const defs = el(svg, "defs");

  // Black-lacquer silicon wafer substrate (#080c18 -> #12192e)
  const waferBg = linGrad(
    defs,
    [
      [0, "#080c18"],
      [0.52, "#0e1324"],
      [1, "#12192e"],
    ],
    0.15,
    0,
    0.85,
    1
  );
  el(svg, "rect", { x: 0, y: 0, width: 120, height: 128, rx: 4.8, fill: waferBg });

  const glow = radGrad(
    defs,
    [
      [0, tint, 0.34],
      [0.58, tint, 0.1],
      [1, tint, 0],
    ],
    0.5,
    0.46,
    0.56
  );
  el(svg, "rect", { x: 0, y: 0, width: 120, height: 128, rx: 4.8, fill: glow });

  drawWaferCircuitTraces(svg, kind, tint, false);

  el(svg, "circle", {
    cx: 60,
    cy: 60,
    r: 44,
    fill: "none",
    stroke: ETCH_BRASS,
    "stroke-width": 0.7,
    "stroke-dasharray": "2 3",
    opacity: 0.52,
  });

  if (isPlus) {
    const halo = el(svg, "g", { class: "talisman-art__plus-halo" });
    el(halo, "circle", { cx: 60, cy: 60, r: 50, fill: "none", stroke: ETCH_GOLD, "stroke-width": 1.3, opacity: 0.9 });
    el(halo, "circle", {
      cx: 60,
      cy: 60,
      r: 54.5,
      fill: "none",
      stroke: tint,
      "stroke-width": 0.85,
      "stroke-dasharray": "4 2.5",
      opacity: 0.85,
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(
        halo,
        `M${r2(60 + Math.cos(a) * 50)} ${r2(60 + Math.sin(a) * 50)} L${r2(60 + Math.cos(a) * 54.5)} ${r2(60 + Math.sin(a) * 54.5)}`,
        ETCH_GOLD,
        0.75,
        { opacity: 0.82 }
      );
    }
  }

  const art = el(svg, "g", { class: "talisman-art__figure" });
  return { svg, defs, art, accent: tint };
}

function cardArtFinish(ctx: ArtCtx, isPlus: boolean): SVGSVGElement {
  const { svg, accent } = ctx;
  const fg = el(svg, "g", { class: "talisman-art__frame" });
  // Dark obsidian wafer clouds with etched gold contours
  drawCloud(fg, -6, 111, 1.35, "#0b1122", ETCH_BRASS, 0.88);
  drawCloud(fg, 126, 113, 1.15, "#0b1122", ETCH_BRASS, 0.88, true);
  drawCloud(fg, 40, 119, 0.85, "#111a32", ETCH_GOLD, 0.72);
  el(fg, "rect", {
    x: 2.5,
    y: 2.5,
    width: 115,
    height: 123,
    rx: 3.6,
    fill: "none",
    stroke: ETCH_BRASS,
    "stroke-width": 0.85,
    opacity: 0.72,
  });
  // Photolithography wafer alignment L-fiducials
  const corners = [
    "M5.5 14.5 V5.5 H14.5",
    "M105.5 5.5 H114.5 V14.5",
    "M114.5 113.5 V122.5 H105.5",
    "M14.5 122.5 H5.5 V113.5",
  ];
  for (const d of corners) line(fg, d, accent, 1.05, { opacity: 0.9 });
  if (isPlus) {
    for (const [x, y] of [
      [11, 11],
      [109, 11],
      [11, 117],
      [109, 117],
    ] as Array<[number, number]>) {
      sparkle(fg, x, y, 4.2, ETCH_GOLD);
      sparkle(fg, x, y, 1.6, ETCH_PAPER);
    }
  }
  return svg;
}

type ArtPainter = (ctx: ArtCtx) => void;

const paintStrike: ArtPainter = (ctx) => {
  const g = ctx.art;
  // Server-rack comment pagoda cleaved by twin lithography blades
  drawPagoda(g, 90, 114, 4, 36, "#1f2a48", WAFER_FILL, ETCH_GOLD);
  line(g, "M78 60 L86 72 L82 80 L92 90 L88 100 L96 112", ETCH_ALERT, W1);
  for (const [x, y, a] of [
    [70, 70, 20],
    [104, 66, -30],
    [74, 84, 45],
  ] as Array<[number, number, number]>) {
    el(g, "rect", {
      x,
      y,
      width: 4,
      height: 2.4,
      fill: ETCH_GOLD,
      stroke: WAFER_DEEP,
      "stroke-width": 0.5,
      transform: `rotate(${a} ${x} ${y})`,
    });
  }
  // Laser qi arcs
  line(g, "M54 34 Q84 40 98 70", ETCH_ALERT, W1, { opacity: 0.9 });
  line(g, "M44 48 Q70 56 80 86", ETCH_GOLD, W2, { opacity: 0.8 });
  line(g, "M62 24 Q92 30 108 56", ETCH_ALERT, 0.7, { opacity: 0.68, "stroke-dasharray": "3 2" });
  drawSword(ctx, g, 18, 30, 32, 66);
  drawSword(ctx, g, 32, 14, 42, 62);
  sparkle(g, 76, 66, 4.6, ETCH_GOLD);
  sparkle(g, 80, 56, 3.2, ETCH_ALERT);
  sparkle(g, 26, 60, 2.4, ETCH_JADE, 0.85);
};

const paintDodge: ArtPainter = (ctx) => {
  const g = ctx.art;
  drawSword(ctx, g, 18, 104, -40, 92, true);
  // Phase-shift crescent slip
  shape(g, "M28 94 A42 42 0 1 1 94 30 A34 34 0 1 0 28 94 Z", ETCH_JADE, ETCH_JADE, W2, {
    "fill-opacity": 0.22,
    opacity: 0.85,
  });
  line(g, spiralPath(36, 40, 1, 11, 2.2), ETCH_JADE, W2, { opacity: 0.85 });
  line(g, spiralPath(92, 92, 1, 9, 1.8, 1.4), ETCH_ICE, W2, { opacity: 0.75 });
  line(g, spiralPath(84, 40, 0.5, 6, 1.6, 2.2), ETCH_GOLD, 0.75, { opacity: 0.7 });
  // Holographic silhouette in dark obsidian robe with ice-jade & gold etched contours
  const robe =
    "M64 46 C56 48 50 58 48 72 C46 82 42 88 38 92 C48 92 56 88 62 84 C66 90 74 92 82 90 C76 84 74 76 74 66 C74 56 70 48 64 46 Z";
  shape(g, robe, "none", ETCH_JADE, W2, { transform: "translate(14 -2)", "stroke-dasharray": "3 2", opacity: 0.6 });
  shape(g, robe, "none", ETCH_ICE, 0.65, { transform: "translate(26 -3)", "stroke-dasharray": "1.5 2.5", opacity: 0.35 });
  const fig = el(g, "g", {});
  line(fig, "M60 49 C72 44 84 52 98 44 C94 53 84 56 72 53", ETCH_JADE, 2.1);
  shape(fig, "M58 54 C50 57 42 52 32 57 C38 62 48 63 57 60 Z", WAFER_SLATE, ETCH_GOLD, W2);
  shape(fig, robe, waferPlateFill(ctx.defs), ETCH_GOLD, W1);
  line(fig, "M64 52 C62 62 60 74 62 84 M58 70 C54 76 50 82 44 88", ETCH_JADE, 0.75, { opacity: 0.78 });
  shape(fig, "M66 56 C72 58 78 62 84 60 C80 66 72 66 68 62 Z", WAFER_SLATE, ETCH_GOLD, W2);
  el(fig, "circle", { cx: 64, cy: 40, r: 5.6, fill: WAFER_SLATE, stroke: ETCH_GOLD, "stroke-width": W1 });
  el(fig, "circle", { cx: 66, cy: 34.2, r: 2.4, fill: ETCH_GOLD });
  line(fig, "M66 32 L71 30", ETCH_JADE, 1.0);
  shape(fig, "M40 92 C38 98 46 102 52 98 C58 102 66 100 66 94 C72 98 80 96 82 90", "#0e2228", ETCH_JADE, W2);
  for (const [x, y, r] of [
    [84, 82, 1.6],
    [90, 76, 1.1],
    [96, 84, 0.9],
    [100, 78, 0.6],
  ] as Array<[number, number, number]>) {
    el(g, "circle", { cx: x, cy: y, r, fill: ETCH_JADE, opacity: 0.82 });
  }
  for (const y of [36, 70, 98]) line(g, `M12 ${y} H30`, ETCH_GOLD, W2, { opacity: 0.82 });
  sparkle(g, 96, 30, 3.6, ETCH_GOLD);
};

const paintPeach: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  // Dark crimson-gold lotus base
  for (const [d, o] of [
    ["M60 112 C44 112 36 104 38 96 C46 98 54 104 60 112 Z", 0.92],
    ["M60 112 C76 112 84 104 82 96 C74 98 66 104 60 112 Z", 0.92],
    ["M60 112 C50 104 50 94 56 88 C60 94 62 104 60 112 Z", 0.96],
    ["M60 112 C70 104 70 94 64 88 C60 94 58 104 60 112 Z", 0.96],
  ] as Array<[string, number]>) {
    shape(g, d, "#2c1620", ETCH_GOLD, W2, { opacity: o });
  }
  // Obsidian-jade vacuum thermos
  const jadeBody = linGrad(
    defs,
    [
      [0, "#1d574f"],
      [0.55, "#113634"],
      [1, "#091b1f"],
    ],
    0,
    0,
    1,
    0
  );
  el(g, "rect", { x: 45, y: 50, width: 30, height: 50, rx: 6, fill: jadeBody, stroke: ETCH_GOLD, "stroke-width": W1 });
  el(g, "rect", { x: 45, y: 58, width: 30, height: 4, fill: bronzeFill(defs), stroke: ETCH_GOLD, "stroke-width": 0.65 });
  el(g, "rect", { x: 45, y: 91, width: 30, height: 4, fill: bronzeFill(defs), stroke: ETCH_GOLD, "stroke-width": 0.65 });
  line(g, "M50 64 V88", ETCH_JADE, 1.4, { opacity: 0.72 });
  drawCloud(g, 53, 72, 0.5, WAFER_FILL, ETCH_GOLD, 0.92);
  // Lid
  el(g, "rect", { x: 42.5, y: 42, width: 35, height: 9, rx: 3, fill: bronzeFill(defs), stroke: ETCH_GOLD, "stroke-width": 1.2 });
  el(g, "rect", { x: 55, y: 37, width: 10, height: 5.5, rx: 1.5, fill: ETCH_BRASS, stroke: ETCH_GOLD, "stroke-width": 0.8 });
  // Goji vapour traces
  line(g, "M56 35 C49 28 61 24 55 16 C51 11 57 7 59 3", ETCH_JADE, 1.35, { opacity: 0.92 });
  line(g, "M64 35 C70 28 60 23 66 15 C70 10 66 6 68 2", ETCH_GOLD, 1.15, { opacity: 0.85 });
  line(g, "M60 34 C57 28 63 25 60 19", ETCH_ALERT, 0.85, { opacity: 0.8 });
  for (const [x, y, a] of [
    [46, 24, -30],
    [74, 22, 25],
    [52, 12, 10],
    [70, 9, -15],
    [40, 34, 40],
    [80, 32, -40],
  ] as Array<[number, number, number]>) {
    el(g, "ellipse", {
      cx: x,
      cy: y,
      rx: 1.9,
      ry: 2.9,
      fill: ETCH_ALERT,
      stroke: ETCH_GOLD,
      "stroke-width": 0.55,
      transform: `rotate(${a} ${x} ${y})`,
    });
  }
  sparkle(g, 30, 50, 3, ETCH_GOLD);
  sparkle(g, 90, 58, 3.6, ETCH_JADE);
};

const paintEspresso: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  // 3AM crescent moon & overclock thunderbolt
  shape(g, "M98 10 A14 14 0 1 0 108 34 A11 11 0 1 1 98 10 Z", ETCH_GOLD, ETCH_BRASS, W2);
  sparkle(g, 84, 14, 2.2, ETCH_GOLD);
  sparkle(g, 108, 46, 1.8, ETCH_GOLD);
  shape(g, "M32 14 L46 14 L38 36 L50 36 L26 74 L33 46 L22 46 Z", P.pillarBerserk, ETCH_GOLD, W2);
  // Dark crystal espresso tumbler
  const coffee = linGrad(defs, [
    [0, "#5c3318"],
    [0.5, "#2b160b"],
    [1, "#0d0806"],
  ]);
  shape(g, "M42.5 62 L77.5 62 L74.6 106 Q60 110 45.4 106 Z", coffee, "none", 0);
  for (const [x, y, a] of [
    [47, 52, 15],
    [60, 49, -12],
    [52, 64, 30],
  ] as Array<[number, number, number]>) {
    el(g, "rect", {
      x,
      y,
      width: 12,
      height: 12,
      rx: 1.5,
      fill: "#132c38",
      stroke: ETCH_JADE,
      "stroke-width": W2,
      opacity: 0.9,
      transform: `rotate(${a} ${x + 6} ${y + 6})`,
    });
  }
  line(g, "M66 104 L76 26", ETCH_ALERT, 3);
  line(g, "M66.6 99 L75.2 31", ETCH_GOLD, 0.75, { opacity: 0.88 });
  shape(g, "M40 44 L80 44 L75 108 Q60 113 45 108 Z", ETCH_ICE, ETCH_GOLD, W1, { "fill-opacity": 0.08 });
  line(g, "M45 50 L48 100", ETCH_PAPER, 1.3, { opacity: 0.65 });
  line(g, "M42.5 62 H77.5", P.pillarBerserk, 1.1);
  for (const [x, y] of [
    [72, 70],
    [74, 84],
    [44, 80],
  ] as Array<[number, number]>) {
    el(g, "ellipse", { cx: x, cy: y, rx: 0.9, ry: 1.4, fill: ETCH_JADE, opacity: 0.88 });
  }
  sparkle(g, 86, 60, 3, ETCH_GOLD);
  sparkle(g, 36, 92, 2.4, ETCH_JADE);
};

const paintSteal: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  drawCloud(g, 6, 82, 1.1, WAFER_FILL, ETCH_BRASS, 0.9);
  // Crimson-gold fiber silk ribbon
  line(g, "M116 8 C92 18 104 40 82 46 C68 50 72 32 58 40", P.cinnabar, 4.0, { opacity: 0.9 });
  line(g, "M116 8 C92 18 104 40 82 46 C68 50 72 32 58 40", ETCH_GOLD, 1.0, { opacity: 0.92 });
  // Dark silicon open-source repo scroll
  const sc = el(g, "g", { transform: "rotate(-12 60 70)" });
  el(sc, "rect", { x: 36, y: 56, width: 48, height: 30, fill: WAFER_FILL, stroke: ETCH_GOLD, "stroke-width": W1 });
  const rod = bronzeFill(defs);
  el(sc, "rect", { x: 32, y: 52, width: 56, height: 5, rx: 2.5, fill: rod, stroke: ETCH_GOLD, "stroke-width": W2 });
  el(sc, "rect", { x: 32, y: 85, width: 56, height: 5, rx: 2.5, fill: rod, stroke: ETCH_GOLD, "stroke-width": W2 });
  line(sc, "M51 65 L46 70 L51 75", ETCH_JADE, 1.7);
  line(sc, "M69 65 L74 70 L69 75", ETCH_JADE, 1.7);
  line(sc, "M62.5 63 L57.5 77", ETCH_GOLD, 1.6);
  line(sc, "M42 81 H64 M68 81 H78", ETCH_ICE, 0.7, { opacity: 0.72 });
  el(sc, "rect", { x: 72, y: 60, width: 7, height: 7, fill: P.cinnabar, stroke: ETCH_GOLD, "stroke-width": 0.45, opacity: 0.92 });
  // Etched cyber-crane talon plucking the scroll
  for (const d of ["M84 40 C90 46 90 52 86 57", "M80 42 C83 49 82 55 78 59", "M88 38 C95 42 97 48 95 53"]) {
    line(g, d, ETCH_GOLD, W1);
  }
  for (const [x, y] of [
    [86, 57],
    [78, 59],
    [95, 53],
  ] as Array<[number, number]>) {
    el(g, "circle", { cx: x, cy: y, r: 1.4, fill: ETCH_JADE, stroke: WAFER_DEEP, "stroke-width": 0.5 });
  }
  shape(g, "M80 40 C84 32 92 30 98 34 C94 38 90 40 88 38 Z", WAFER_SLATE, ETCH_GOLD, W2);
  for (const d of ["M100 20 C104 26 102 30 98 32", "M106 26 C108 30 106 34 102 34"]) {
    line(g, d, ETCH_ICE, 0.8, { opacity: 0.72 });
  }
  sparkle(g, 60, 40, 3.4, ETCH_GOLD);
  sparkle(g, 30, 50, 2.4, ETCH_ICE);
};

const paintUnplug: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  // Optical fiber trunk (left)
  line(g, "M4 76 C22 62 36 90 54 74", P.jadeDeep, 4.8);
  line(g, "M4 76 C22 62 36 90 54 74", ETCH_JADE, 2.4);
  for (const d of ["M54 74 L57 71", "M54 74 L57.5 75.5", "M54 74 L56 78"]) line(g, d, ETCH_ALERT, 0.9);
  // Right trunk + dark crystal RJ45 connector
  line(g, "M66 72 C80 60 90 82 100 68", P.jadeDeep, 4.8);
  line(g, "M66 72 C80 60 90 82 100 68", ETCH_JADE, 2.4);
  const head = el(g, "g", { transform: "rotate(-28 106 64)" });
  el(head, "rect", { x: 99, y: 58, width: 15, height: 11, rx: 1.5, fill: WAFER_SLATE, stroke: ETCH_ICE, "stroke-width": W1 });
  for (let i = 0; i < 4; i++) line(head, `M${102.5 + i * 3} 59.5 V63.5`, ETCH_GOLD, 1.1);
  el(head, "rect", { x: 103, y: 69, width: 7, height: 3, fill: WAFER_FILL, stroke: ETCH_ICE, "stroke-width": 0.65 });
  // Gold-lithography ritual shears
  const blade = bladeFill(defs);
  shape(g, "M58 50 L49 80 L52.6 81 L62.4 51 Z", blade, ETCH_GOLD, W2);
  shape(g, "M62 50 L71 80 L67.4 81 L57.6 51 Z", blade, ETCH_GOLD, W2);
  line(g, "M58 50 L52 36 M62 50 L68 36", ETCH_GOLD, 2.4);
  el(g, "circle", { cx: 49, cy: 30, r: 7, fill: "none", stroke: ETCH_GOLD, "stroke-width": 2.4 });
  el(g, "circle", { cx: 71, cy: 30, r: 7, fill: "none", stroke: ETCH_GOLD, "stroke-width": 2.4 });
  el(g, "circle", { cx: 60, cy: 50, r: 2.6, fill: ETCH_ALERT, stroke: ETCH_GOLD, "stroke-width": 0.7 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const r0 = 5;
    const r1 = 11 + (i % 3) * 3;
    line(
      g,
      `M${r2(60 + Math.cos(a) * r0)} ${r2(74 + Math.sin(a) * r0)} L${r2(60 + Math.cos(a) * r1)} ${r2(74 + Math.sin(a) * r1)}`,
      i % 2 ? ETCH_ALERT : ETCH_GOLD,
      i % 2 ? W2 : 1.25
    );
  }
  sparkle(g, 60, 74, 5, ETCH_GOLD);
  sparkle(g, 88, 44, 2.6, ETCH_ICE);
};

const paintMelon: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  // Dark wafer gossip slips rising
  for (const [x, y, a, c] of [
    [34, 22, -14, "#1e1a12"],
    [52, 12, 8, WAFER_SLATE],
    [72, 18, -6, "#1e1a12"],
    [88, 30, 16, WAFER_SLATE],
    [24, 44, 22, WAFER_SLATE],
  ] as Array<[number, number, number, string]>) {
    const slip = el(g, "g", { transform: `rotate(${a} ${x} ${y})` });
    el(slip, "rect", { x: x - 3, y: y - 8, width: 6, height: 16, fill: c, stroke: ETCH_GOLD, "stroke-width": 0.75 });
    line(slip, `M${x} ${y - 5} V${y - 1} M${x - 1.5} ${y + 1.5} H${x + 1.5} M${x} ${y + 3} V${y + 5}`, ETCH_ALERT, 0.85);
  }
  const pulp = linGrad(defs, [
    [0, ETCH_ALERT],
    [1, "#6e1914"],
  ]);
  shape(g, "M22 80 A38 30 0 0 0 98 80 Z", "#14453d", ETCH_JADE, W1);
  for (const d of ["M30 92 Q34 100 40 104", "M46 100 Q50 106 56 108", "M66 108 Q72 106 76 100", "M82 102 Q88 98 92 90"]) {
    line(g, d, ETCH_JADE, 1.0, { opacity: 0.55 });
  }
  shape(g, "M26.5 80 A33.5 25.5 0 0 0 93.5 80 Z", "#296e62", "none", 0);
  shape(g, "M30 80 A30 22 0 0 0 90 80 Z", pulp, "none", 0);
  line(g, "M22 80 H98", ETCH_GOLD, W1);
  const rnd = rngFrom(7331);
  for (let i = 0; i < 11; i++) {
    const t = rnd();
    const x = 36 + t * 48;
    const depth = Math.sqrt(Math.max(0, 1 - ((x - 60) / 30) ** 2)) * 22;
    const y = 84 + rnd() * Math.max(2, depth - 8);
    el(g, "ellipse", {
      cx: r2(x),
      cy: r2(y),
      rx: 1,
      ry: 1.7,
      fill: ETCH_GOLD,
      transform: `rotate(${r2((t - 0.5) * 50)} ${r2(x)} ${r2(y)})`,
    });
  }
  shape(g, "M84 114 Q97 92 110 114 Z", pulp, ETCH_GOLD, W2);
  line(g, "M84 114 H110", ETCH_JADE, 2.4);
  // Dark HUD gossip bubble
  shape(
    g,
    "M70 50 C70 44 76 41 82 41 H94 C100 41 104 44 104 50 C104 56 100 59 94 59 H82 L76 64 L77 58 C73 57 70 54 70 50 Z",
    WAFER_FILL,
    ETCH_GOLD,
    W2
  );
  for (const x of [80, 87, 94]) el(g, "circle", { cx: x, cy: 50, r: 1.6, fill: ETCH_ALERT });
  sparkle(g, 104, 24, 3, ETCH_GOLD);
};

const paintDuel: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  drawPagoda(g, 22, 116, 5, 26, "#1f2a48", WAFER_FILL, ETCH_BRASS);
  drawPagoda(g, 98, 116, 5, 26, "#1f2a48", WAFER_FILL, ETCH_BRASS);
  const halberd = (x: number, y: number, a: number) => {
    const h = el(g, "g", { transform: `translate(${x} ${y}) rotate(${a})` });
    line(h, "M0 0 V-100", ETCH_BRASS, 2.6);
    line(h, "M0 0 V-100", ETCH_GOLD, 0.9, { opacity: 0.85 });
    shape(h, "M0 -114 L-3.2 -100 L3.2 -100 Z", bladeFill(defs), ETCH_GOLD, W2);
    shape(h, "M3 -101 C14 -101 19 -91 15 -82 C13 -88 9 -93 3 -93 Z", bladeFill(defs), ETCH_GOLD, W2);
    shape(h, "M-1.6 -99 C-6 -96 -5 -90 -8 -86 C-4 -88 -2 -92 -1.6 -95 Z", ETCH_ALERT, ETCH_GOLD, 0.6);
  };
  halberd(24, 118, 37);
  halberd(96, 118, -37);
  el(g, "circle", { cx: 60, cy: 64, r: 15, fill: "none", stroke: ETCH_ALERT, "stroke-width": 1.1, "stroke-dasharray": "3 2.5" });
  shape(g, "M62 40 L52 62 L60 62 L54 88 L70 58 L62 58 L68 40 Z", ETCH_GOLD, ETCH_ALERT, W2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    line(
      g,
      `M${r2(60 + Math.cos(a) * 19)} ${r2(64 + Math.sin(a) * 19)} L${r2(60 + Math.cos(a) * 24)} ${r2(64 + Math.sin(a) * 24)}`,
      ETCH_ALERT,
      1.0
    );
  }
  sparkle(g, 40, 30, 3, ETCH_GOLD);
  sparkle(g, 82, 28, 3, ETCH_GOLD);
};

/** Hand-stroked "429" digits (each ~10 x 16). */
function draw429(parent: Element, x: number, y: number, s: number, stroke: string, width: number): void {
  const g = el(parent, "g", { transform: `translate(${x} ${y}) scale(${s})` });
  const a: Attrs = { "vector-effect": "non-scaling-stroke" };
  line(g, "M7 16 V0 L0 11 H10", stroke, width, a);
  line(g, "M15.5 4 C15.5 0.5 24.5 0.5 24.5 4.5 C24.5 8 16 11 15.5 16 H25", stroke, width, a);
  el(g, "ellipse", { cx: 35, cy: 5.5, rx: 4.5, ry: 5, fill: "none", stroke, "stroke-width": width, ...a });
  line(g, "M39.5 5.5 V10 C39.5 14.5 35.5 16.5 31 15.5", stroke, width, a);
}

const paintStorm429: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  const cloud = linGrad(defs, [
    [0, "#1c2748"],
    [1, "#090e1d"],
  ]);
  shape(
    g,
    "M-4 4 H124 V40 C118 48 108 44 104 50 C98 58 86 50 80 56 C72 62 64 52 56 58 C48 64 38 54 30 58 C22 62 14 52 6 56 C2 58 -2 54 -4 52 Z",
    cloud,
    ETCH_BRASS,
    1.2
  );
  line(g, "M8 48 C16 42 22 50 30 46 M84 48 C92 42 100 50 110 44", ETCH_GOLD, W2, { opacity: 0.78 });
  line(g, spiralPath(20, 26, 0.5, 7, 1.6), ETCH_ICE, 0.75, { opacity: 0.6 });
  line(g, spiralPath(102, 22, 0.5, 6, 1.5, 2), ETCH_ICE, 0.75, { opacity: 0.6 });
  draw429(g, 39, 14, 1, ETCH_GOLD, 2.3);
  line(g, "M30 58 L26 70 L32 72 L24 90", ETCH_ALERT, 1.35);
  line(g, "M90 56 L95 68 L89 70 L96 86", ETCH_ALERT, 1.35);
  const daggers: Array<[number, number]> = [
    [22, 66],
    [38, 76],
    [52, 64],
    [66, 80],
    [80, 66],
    [96, 78],
    [32, 96],
    [58, 98],
    [84, 96],
  ];
  for (const [x, y] of daggers) {
    const d = el(g, "g", { transform: `translate(${x} ${y}) rotate(18)` });
    line(d, "M0 -6 V-14", ETCH_ICE, 0.85, { opacity: 0.68 });
    shape(d, "M0 0 L1.7 9 L0 12.5 L-1.7 9 Z", ETCH_GOLD, WAFER_DEEP, 0.45);
    line(d, "M-3 0 H3", ETCH_BRASS, 1.0);
    line(d, "M0 0 V-4", ETCH_ALERT, 1.3);
  }
};

const paintMute: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  const dark = linGrad(defs, [
    [0, "#18223c"],
    [1, "#070a14"],
  ]);
  shape(g, "M34 100 V50 Q60 16 86 50 V100 Z", dark, "none", 0, { opacity: 0.94 });
  shape(g, "M46 62 H74 V78 H60 L54 84 V78 H46 Z", "none", ETCH_ICE, W2, { opacity: 0.55 });
  for (const x of [54, 60, 66]) el(g, "circle", { cx: x, cy: 70, r: 1.2, fill: ETCH_ICE, opacity: 0.65 });
  // Etched cage bars
  const barStroke = "#8aa0c0";
  line(g, "M34 100 V50 Q60 16 86 50 V100", ETCH_BRASS, 2.2);
  for (const x of [42, 50, 58, 66, 74]) {
    const top = 50 - Math.sqrt(Math.max(0, 1 - ((x - 60) / 26) ** 2)) * 17;
    line(g, `M${x} ${r2(top + 4)} V100`, barStroke, 1.5, { opacity: 0.85 });
  }
  line(g, "M34 72 H86", ETCH_BRASS, 1.1);
  el(g, "circle", { cx: 60, cy: 25, r: 4, fill: "none", stroke: ETCH_GOLD, "stroke-width": 1.5 });
  el(g, "rect", { x: 28, y: 100, width: 64, height: 8, rx: 1.5, fill: WAFER_FILL, stroke: ETCH_GOLD, "stroke-width": W2 });
  // Crossed cinnabar sealing strips
  for (const a of [-28, 28]) {
    const s = el(g, "g", { transform: `rotate(${a} 60 66)` });
    el(s, "rect", { x: 22, y: 61, width: 76, height: 10, fill: P.cinnabar, stroke: ETCH_GOLD, "stroke-width": 0.7 });
    el(s, "rect", { x: 24, y: 63, width: 72, height: 6, fill: "none", stroke: ETCH_PAPER, "stroke-width": 0.5, opacity: 0.8 });
    line(s, "M30 66 H40 M80 66 H90", ETCH_GOLD, 0.65, { opacity: 0.88 });
  }
  el(g, "rect", { x: 49, y: 55, width: 22, height: 22, rx: 1.5, fill: P.cinnabar, stroke: ETCH_GOLD, "stroke-width": 0.9 });
  el(g, "rect", { x: 51.5, y: 57.5, width: 17, height: 17, fill: "none", stroke: ETCH_PAPER, "stroke-width": 0.8 });
  const t = el(g, "text", {
    x: 60,
    y: 66.6,
    "font-size": 13,
    "font-family": SEAL_FONT,
    "font-weight": 600,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    fill: ETCH_PAPER,
  });
  t.textContent = "X";
  line(g, "M56 94 V90 A4 4 0 0 1 64 90 V94", ETCH_GOLD, 2);
  el(g, "rect", { x: 53, y: 93, width: 14, height: 11, rx: 1.5, fill: bronzeFill(defs), stroke: ETCH_GOLD, "stroke-width": W2 });
  el(g, "circle", { cx: 60, cy: 98, r: 1.4, fill: WAFER_DEEP });
  line(g, "M60 98 V101.5", WAFER_DEEP, 1);
};

const paintQinWard: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  const hex = (r: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      pts.push(`${r2(60 + Math.cos(a) * r)} ${r2(66 + Math.sin(a) * r)}`);
    }
    return `M${pts.join(" L")} Z`;
  };
  shape(g, hex(48), ETCH_JADE, ETCH_JADE, 1.2, { "fill-opacity": 0.12 });
  shape(g, hex(40), "none", ETCH_GOLD, W2, { "stroke-dasharray": "4 2" });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    el(g, "circle", {
      cx: r2(60 + Math.cos(a) * 48),
      cy: r2(66 + Math.sin(a) * 48),
      r: 1.9,
      fill: ETCH_GOLD,
      stroke: WAFER_DEEP,
      "stroke-width": 0.5,
    });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(
      g,
      `M${r2(60 + Math.cos(a) * 28)} ${r2(70 + Math.sin(a) * 28)} L${r2(60 + Math.cos(a) * 36)} ${r2(70 + Math.sin(a) * 36)}`,
      ETCH_GOLD,
      W2,
      { opacity: 0.85 }
    );
  }
  // Sovereign bronze-wafer mirror
  el(g, "circle", { cx: 60, cy: 70, r: 24, fill: bronzeFill(defs), stroke: ETCH_GOLD, "stroke-width": W1 });
  el(g, "circle", { cx: 60, cy: 70, r: 18, fill: WAFER_FILL, stroke: ETCH_GOLD, "stroke-width": W2 });
  line(g, spiralPath(60, 70, 4, 15, 1.6, 0.6), ETCH_GOLD, 1.1, { opacity: 0.85 });
  el(g, "circle", { cx: 60, cy: 70, r: 4.2, fill: ETCH_JADE, stroke: ETCH_GOLD, "stroke-width": 0.8 });
  line(g, "M46 62 A16 16 0 0 1 56 55", ETCH_PAPER, 1.2, { opacity: 0.72 });
  // Twelve-strand 冕旒 crown
  el(g, "rect", { x: 50, y: 37, width: 20, height: 9, rx: 1, fill: ETCH_BRASS, stroke: ETCH_GOLD, "stroke-width": W2 });
  shape(g, "M34 32 L86 30 L86 35 L34 37 Z", WAFER_DEEP, ETCH_GOLD, 1.1);
  for (let i = 0; i < 7; i++) {
    const x = 37 + i * 7.6;
    const y0 = 36.6 - i * 0.33;
    line(g, `M${r2(x)} ${r2(y0)} V${r2(y0 + 11)}`, ETCH_GOLD, 0.65);
    for (let k = 0; k < 3; k++) {
      el(g, "circle", {
        cx: r2(x),
        cy: r2(y0 + 3 + k * 3.6),
        r: 1.25,
        fill: k % 2 ? ETCH_JADE : ETCH_ALERT,
        stroke: WAFER_DEEP,
        "stroke-width": 0.35,
      });
    }
  }
  sparkle(g, 60, 22, 4, ETCH_GOLD);
};

const paintRepeater: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  const bow = el(g, "g", { transform: "translate(58 66) rotate(-10)" });
  for (const dy of [-8, -4, 0, 4, 8]) {
    el(bow, "circle", { cx: 50, cy: dy, r: 3.6, fill: ETCH_JADE, opacity: 0.34 });
  }
  shape(
    bow,
    "M-46 -3 L34 -4 L38 0 L34 4 L-46 3 L-50 11 L-55 9 Z",
    waferPlateFill(defs),
    ETCH_GOLD,
    1.2
  );
  line(bow, "M24 -32 Q40 0 24 32", ETCH_BRASS, 3.0);
  line(bow, "M24 -32 Q40 0 24 32", ETCH_GOLD, 1.3);
  line(bow, "M24 -32 L-4 0 L24 32", ETCH_ICE, 0.85, { opacity: 0.82 });
  el(bow, "rect", { x: -16, y: -16, width: 28, height: 11, rx: 1.5, fill: bronzeFill(defs), stroke: ETCH_GOLD, "stroke-width": W2 });
  for (let i = 0; i < 5; i++) line(bow, `M${-12 + i * 5} -14 V-7`, WAFER_DEEP, 0.6, { opacity: 0.72 });
  for (const dy of [-8, -4, 0, 4, 8]) {
    line(bow, `M-6 ${dy} H46`, ETCH_GOLD, 1.15);
    shape(bow, `M46 ${dy - 2} L52 ${dy} L46 ${dy + 2} Z`, ETCH_JADE, ETCH_PAPER, 0.6);
    line(bow, `M-6 ${dy} L-9 ${dy - 2} M-6 ${dy} L-9 ${dy + 2}`, P.pillarBerserk, 0.9);
  }
  for (const [y, len] of [
    [36, 20],
    [46, 28],
    [92, 24],
  ] as Array<[number, number]>) {
    line(g, `M${110 - len} ${y} H110`, ETCH_JADE, W2, { opacity: 0.72, "stroke-dasharray": "4 2" });
  }
  sparkle(g, 108, 56, 3.6, ETCH_GOLD);
  sparkle(g, 20, 40, 2.6, P.pillarBerserk);
};

/** Tiny 3-bit trigram drawn with bar strokes; lines listed inner (bottom) -> outer (top). */
function drawTrigram(
  parent: Element,
  cx: number,
  cy: number,
  w: number,
  h: number,
  gap: number,
  lines: [boolean, boolean, boolean],
  fill: string
): void {
  const ys = [cy + h + gap, cy, cy - h - gap];
  for (let i = 0; i < 3; i++) {
    const y = ys[i]! - h / 2;
    if (lines[i]) {
      el(parent, "rect", { x: r2(cx - w / 2), y: r2(y), width: r2(w), height: r2(h), fill });
    } else {
      const seg = (w - w * 0.18) / 2;
      el(parent, "rect", { x: r2(cx - w / 2), y: r2(y), width: r2(seg), height: r2(h), fill });
      el(parent, "rect", { x: r2(cx + w / 2 - seg), y: r2(y), width: r2(seg), height: r2(h), fill });
    }
  }
}

/** 先天八卦 = 3-bit binary tuple (inner -> outer line). */
const TRIGRAMS: Array<[boolean, boolean, boolean]> = [
  [true, true, true],
  [false, true, true],
  [false, true, false],
  [false, false, true],
  [false, false, false],
  [true, false, false],
  [true, false, true],
  [true, true, false],
];

const TRIGRAM_BITS = ["111", "011", "010", "001", "000", "100", "101", "110"] as const;

const paintVpsShield: ArtPainter = (ctx) => {
  const g = ctx.art;
  const { defs } = ctx;
  for (const [r, o] of [
    [52, 0.36],
    [45, 0.58],
    [39, 0.84],
  ] as Array<[number, number]>) {
    el(g, "circle", { cx: 60, cy: 64, r, fill: "none", stroke: ETCH_JADE, "stroke-width": W2, "stroke-dasharray": "5 3", opacity: o });
  }
  el(g, "circle", { cx: 60, cy: 64, r: 33, fill: bronzeFill(defs), stroke: ETCH_GOLD, "stroke-width": W1 });
  el(g, "circle", { cx: 60, cy: 64, r: 23, fill: WAFER_FILL, stroke: ETCH_GOLD, "stroke-width": W2 });
  const hexAt = (cx: number, cy: number, r: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      pts.push(`${r2(cx + Math.cos(a) * r)} ${r2(cy + Math.sin(a) * r)}`);
    }
    return `M${pts.join(" L")} Z`;
  };
  shape(g, hexAt(60, 64, 7), "none", ETCH_GOLD, W2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    shape(g, hexAt(60 + Math.cos(a) * 12.2, 64 + Math.sin(a) * 12.2, 7), "none", ETCH_BRASS, 0.75, { opacity: 0.82 });
  }
  for (let k = 0; k < 8; k++) {
    const tg = el(g, "g", { transform: `rotate(${k * 45} 60 64)` });
    drawTrigram(tg, 60, 36, 7, 1.1, 0.7, TRIGRAMS[k]!, WAFER_DEEP);
  }
  // Taiji core on silicon die
  el(g, "circle", { cx: 60, cy: 64, r: 6.2, fill: ETCH_GOLD, stroke: WAFER_DEEP, "stroke-width": 0.8 });
  shape(g, taijiPath(60, 64, 6.2), WAFER_DEEP, "none", 0);
  el(g, "circle", { cx: 60, cy: 61, r: 1.05, fill: WAFER_DEEP });
  el(g, "circle", { cx: 60, cy: 67, r: 1.05, fill: ETCH_GOLD });
  line(g, "M38 50 A26 26 0 0 1 50 38", ETCH_PAPER, 1.2, { opacity: 0.72 });
  sparkle(g, 98, 26, 3.4, ETCH_GOLD);
  sparkle(g, 22, 100, 2.6, ETCH_JADE);
};

const CARD_PAINTERS: Record<CombatCardKind, { tint: string; paint: ArtPainter }> = {
  strike: { tint: P.pillarBerserk, paint: paintStrike },
  dodge: { tint: P.pillarGuardian, paint: paintDodge },
  peach: { tint: P.pillarGuardian, paint: paintPeach },
  espresso: { tint: P.pillarBerserk, paint: paintEspresso },
  steal: { tint: P.pillarHoarder, paint: paintSteal },
  unplug: { tint: P.pillarHoarder, paint: paintUnplug },
  melon: { tint: P.pillarDrama, paint: paintMelon },
  duel: { tint: P.pillarDrama, paint: paintDuel },
  storm429: { tint: P.pillarHoarder, paint: paintStorm429 },
  mute: { tint: P.pillarHoarder, paint: paintMute },
  qin_ward: { tint: P.pillarGuardian, paint: paintQinWard },
  repeater: { tint: P.pillarBerserk, paint: paintRepeater },
  vps_shield: { tint: P.pillarHoarder, paint: paintVpsShield },
};

export function createCardTalismanSvg(
  kind: CombatCardKind,
  opts?: { isPlus?: boolean; pillar?: BuildPillarId }
): SVGSVGElement {
  const isPlus = Boolean(opts?.isPlus);
  const entry = CARD_PAINTERS[kind] ?? CARD_PAINTERS.strike;
  const tint = opts?.pillar ? PILLAR_LITH_COLORS[opts.pillar] : entry.tint;
  const ctx = cardArtBase(kind, tint, isPlus);
  entry.paint(ctx);
  return cardArtFinish(ctx, isPlus);
}

/**
 * Transparent-ground gold-lithography crest SVG (`viewBox 0 0 120 128`)
 * for embedding signature moves into `.holo-card` wafer watermarks and Clash skill banners.
 */
export function createEtchedCrestSvg(kind: CombatCardKind, pillar?: BuildPillarId): SVGSVGElement {
  const entry = CARD_PAINTERS[kind] ?? CARD_PAINTERS.strike;
  const accent = pillar ? PILLAR_LITH_COLORS[pillar] : entry.tint;
  const cls = `etched-crest etched-crest--${kind}${pillar ? ` etched-crest--${pillar}` : ""}`;
  const svg = makeSvg("0 0 120 128", cls);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("data-kind", kind);
  if (pillar) {
    svg.setAttribute("data-pillar", pillar);
  }

  const defs = el(svg, "defs");
  const halo = radGrad(
    defs,
    [
      [0, accent, 0.28],
      [0.62, ETCH_BRASS, 0.08],
      [1, accent, 0],
    ],
    0.5,
    0.5,
    0.5
  );
  el(svg, "circle", { cx: 60, cy: 62, r: 54, fill: halo });

  drawWaferCircuitTraces(svg, `crest|${kind}|${pillar ?? "base"}`, accent, true);

  // Concentric silicon lithography reticle
  el(svg, "circle", {
    cx: 60,
    cy: 62,
    r: 46,
    fill: "none",
    stroke: ETCH_GOLD,
    "stroke-width": 0.9,
    opacity: 0.68,
  });
  el(svg, "circle", {
    cx: 60,
    cy: 62,
    r: 41,
    fill: "none",
    stroke: accent,
    "stroke-width": 0.75,
    "stroke-dasharray": "3 2.5",
    opacity: 0.72,
  });

  const art = el(svg, "g", { class: "etched-crest__figure" });
  entry.paint({ svg, defs, art, accent });

  // Corner lithography alignment marks
  const marks = el(svg, "g", { class: "etched-crest__fiducials", opacity: 0.78 });
  for (const d of [
    "M8 18 V8 H18",
    "M102 8 H112 V18",
    "M112 110 V120 H102",
    "M18 120 H8 V110",
  ]) {
    line(marks, d, ETCH_GOLD, 0.95);
  }
  return svg;
}

/* ------------------------------------------------------------------ */
/* PvE boss portraits (viewBox 0 0 120 120, obsidian wafer shrine)     */
/* ------------------------------------------------------------------ */

const BOSS_NAMES = ["Echo Bot", "Free Tier Raider", "429 Breaker", "T4 Auditor"] as const;
const DARK = "#05070e";

function bossBase(stage: number, aura: string): { svg: SVGSVGElement; defs: SVGDefsElement; g: SVGGElement } {
  const svg = makeSvg("0 0 120 120", `boss-portrait boss-portrait--stage-${stage}`, BOSS_NAMES[stage]);
  const defs = el(svg, "defs");
  const bg = radGrad(defs, [
    [0, "#151d34"],
    [0.7, P.inkLacquer],
    [1, "#05070e"],
  ]);
  el(svg, "rect", { x: 0, y: 0, width: 120, height: 120, rx: 4.8, fill: bg });
  const glow = radGrad(
    defs,
    [
      [0, aura, 0.46],
      [0.55, aura, 0.14],
      [1, aura, 0],
    ],
    0.5,
    0.45,
    0.5
  );
  el(svg, "circle", { cx: 60, cy: 54, r: 52, fill: glow });
  el(svg, "circle", {
    cx: 60,
    cy: 54,
    r: 50,
    fill: "none",
    stroke: P.gold,
    "stroke-width": 0.75,
    "stroke-dasharray": "2 3",
    opacity: 0.55,
  });
  const g = el(svg, "g", { class: "boss-portrait__figure" });
  return { svg, defs, g };
}

function bossFinish(svg: SVGSVGElement): SVGSVGElement {
  const fg = el(svg, "g", { class: "boss-portrait__clouds" });
  drawCloud(fg, -6, 104, 1.4, "#0b1122", P.gold, 0.88);
  drawCloud(fg, 126, 106, 1.2, "#0b1122", P.gold, 0.88, true);
  return svg;
}

function bossEcho(): SVGSVGElement {
  const { svg, defs, g } = bossBase(0, P.jade);
  const slate = waferPlateFill(defs);
  // Obsidian wafer scroll body of endless spam posts
  shape(g, "M30 120 C34 98 50 92 60 78 C70 92 86 98 90 120 Z", slate, ETCH_GOLD, 1.1);
  for (let i = 0; i < 5; i++) {
    const y = 94 + i * 5;
    const half = 8 + i * 4.5;
    line(g, `M${r2(60 - half)} ${y} H${r2(60 + half)}`, ETCH_JADE, 0.8, { "stroke-dasharray": "4 2 7 2", opacity: 0.72 });
  }
  el(g, "circle", { cx: 40, cy: 52, r: 16, fill: "none", stroke: P.jade, "stroke-width": 1, "stroke-dasharray": "3 2", opacity: 0.45 });
  el(g, "circle", { cx: 24, cy: 55, r: 13, fill: "none", stroke: P.jade, "stroke-width": 0.8, "stroke-dasharray": "2 2", opacity: 0.25 });
  shape(g, "M54 36 C46 24 52 14 58 10 C56 20 58 28 62 34 Z", P.cinnabar, ETCH_GOLD, 0.7);
  shape(g, "M60 34 C58 22 64 14 72 12 C66 20 66 28 66 34 Z", P.cinnabarHi, ETCH_GOLD, 0.7);
  shape(g, "M48 40 C38 34 38 24 42 18 C44 26 48 32 54 36 Z", P.cinnabar, ETCH_GOLD, 0.7, { opacity: 0.85 });
  el(g, "circle", { cx: 62, cy: 52, r: 18, fill: slate, stroke: ETCH_GOLD, "stroke-width": 1.3 });
  shape(g, "M77 47 C90 46 92 57 84 64 C83 58 80 56 75 56 Z", ETCH_GOLD, DARK, 0.9);
  line(g, "M77 52 C81 52 83 54 84 57", DARK, 0.65);
  el(g, "circle", { cx: 68, cy: 47, r: 4.8, fill: P.jade, stroke: DARK, "stroke-width": 0.8 });
  el(g, "circle", { cx: 68.6, cy: 47, r: 2.1, fill: DARK });
  el(g, "circle", { cx: 67.4, cy: 45.8, r: 0.8, fill: ETCH_PAPER });
  el(g, "ellipse", { cx: 62, cy: 58, rx: 4, ry: 2.4, fill: P.cinnabarHi, opacity: 0.62 });
  line(g, "M94 46 Q99 55 94 64", P.jade, 1.5, { opacity: 0.9 });
  line(g, "M100 41 Q108 55 100 69", P.jade, 1.1, { opacity: 0.6 });
  line(g, "M106 36 Q116 55 106 74", P.jade, 0.8, { opacity: 0.35 });
  for (const [x, y, o, s] of [
    [92, 28, 0.92, 8],
    [102, 20, 0.65, 7],
    [24, 30, 0.5, 7],
  ] as Array<[number, number, number, number]>) {
    const t = el(g, "text", {
      x,
      y,
      "font-size": s,
      "font-family": MONO_FONT,
      "font-weight": 700,
      "text-anchor": "middle",
      fill: P.goldHi,
      opacity: o,
    });
    t.textContent = "+1";
  }
  return bossFinish(svg);
}

function bossGolem(): SVGSVGElement {
  const amber = P.pillarBerserk;
  const { svg, defs, g } = bossBase(1, amber);
  const stone = linGrad(
    defs,
    [
      [0, "#3a3228"],
      [1, "#12100e"],
    ],
    0.2,
    0,
    0.8,
    1
  );
  const stoneHi = linGrad(defs, [
    [0, "#594b38"],
    [1, "#221c16"],
  ]);
  shape(g, "M28 116 L24 80 L34 52 L52 38 L72 36 L90 48 L98 76 L94 116 Z", stone, ETCH_GOLD, 1.2);
  line(
    g,
    "M34 52 L48 62 L52 38 M72 36 L70 56 L90 48 M48 62 L70 56 M24 80 L44 84 L48 62 M98 76 L76 82 L70 56",
    ETCH_BRASS,
    0.75,
    { opacity: 0.55 }
  );
  line(g, "M58 62 L54 74 L60 82 L56 96 L60 110", amber, 3, { opacity: 0.35 });
  line(g, "M58 62 L54 74 L60 82 L56 96 L60 110", ETCH_GOLD, 1.25);
  line(g, "M76 86 L82 96 L78 106", ETCH_GOLD, 0.9, { opacity: 0.85 });
  shape(g, "M44 54 L56 57 L44 60 Z", ETCH_GOLD, DARK, 0.5);
  shape(g, "M76 54 L64 57 L76 60 Z", ETCH_GOLD, DARK, 0.5);
  shape(g, "M48 68 L52 72 L56 68 L60 72 L64 68 L68 72 L72 68 L70 76 L50 76 Z", DARK, ETCH_BRASS, 0.65);
  const hand = (x: number, y: number, a: number, flip: boolean) => {
    const h = el(g, "g", { transform: `translate(${x} ${y}) rotate(${a}) scale(${flip ? -1 : 1} 1)` });
    shape(h, "M-11 2 Q-13 -13 0 -15 Q13 -13 11 2 Q0 8 -11 2 Z", stoneHi, ETCH_GOLD, 1.0);
    for (const [fx, len] of [
      [-10, 13],
      [-4.6, 16],
      [0.8, 15],
      [6.2, 12],
    ] as Array<[number, number]>) {
      el(h, "rect", { x: fx, y: -13 - len, width: 4.4, height: len + 2, rx: 2.2, fill: stoneHi, stroke: ETCH_GOLD, "stroke-width": 0.8 });
    }
    el(h, "rect", { x: 9, y: -12, width: 4.2, height: 12, rx: 2.1, fill: stoneHi, stroke: ETCH_GOLD, "stroke-width": 0.8, transform: "rotate(40 11 -6)" });
  };
  hand(20, 72, -28, false);
  hand(100, 72, 28, true);
  for (const [x, y] of [
    [16, 30],
    [104, 28],
    [60, 22],
  ] as Array<[number, number]>) {
    el(g, "circle", { cx: x, cy: y, r: 5, fill: P.gold, stroke: DARK, "stroke-width": 0.8 });
    el(g, "rect", { x: x - 1.6, y: y - 1.6, width: 3.2, height: 3.2, fill: DARK });
  }
  return bossFinish(svg);
}

function bossFiend(): SVGSVGElement {
  const { svg, defs, g } = bossBase(2, P.cinnabarHi);
  line(g, "M12 8 L22 26 L16 28 L28 50", P.goldHi, 1.25, { opacity: 0.65 });
  line(g, "M108 6 L98 26 L104 28 L92 48", P.goldHi, 1.25, { opacity: 0.65 });
  const shoulders: Array<[number, number, number]> = [
    [48, 68, -140],
    [48, 70, 180],
    [48, 72, 142],
    [72, 68, -40],
    [72, 70, 0],
    [72, 72, 38],
  ];
  shoulders.forEach(([sx, sy, deg], i) => {
    const a = (deg * Math.PI) / 180;
    const len = 36;
    const ex = sx + Math.cos(a) * len;
    const ey = sy + Math.sin(a) * len;
    const mx = (sx + ex) / 2 - Math.sin(a) * 7;
    const my = (sy + ey) / 2 + Math.cos(a) * 7;
    const d = `M${sx} ${sy} Q${r2(mx)} ${r2(my)} ${r2(ex)} ${r2(ey)}`;
    line(g, d, "#4e1512", 6);
    line(g, d, P.cinnabarHi, 3.2);
    el(g, "circle", { cx: r2(ex), cy: r2(ey), r: 4.2, fill: P.cinnabarHi, stroke: ETCH_GOLD, "stroke-width": 0.85 });
    if (i === 0 || i === 3) {
      const bx = ex;
      const by = ey - 6;
      shape(
        g,
        `M${r2(bx + 1)} ${r2(by - 10)} L${r2(bx - 4)} ${r2(by)} L${r2(bx)} ${r2(by)} L${r2(bx - 2)} ${r2(by + 8)} L${r2(bx + 5)} ${r2(by - 3)} L${r2(bx + 1)} ${r2(by - 3)} Z`,
        P.goldHi,
        DARK,
        0.6
      );
    }
  });
  const armor = linGrad(defs, [
    [0, "#321218"],
    [1, "#0d060a"],
  ]);
  shape(g, "M44 116 L48 70 Q60 62 72 70 L76 116 Z", armor, P.gold, 1.0);
  line(g, "M52 80 Q60 86 68 80 M50 92 Q60 98 70 92", P.gold, 0.75, { opacity: 0.78 });
  draw429(g, 51, 101, 0.45, P.goldHi, 1.1);
  const face = linGrad(defs, [
    [0, P.cinnabarHi],
    [1, "#6e1a16"],
  ]);
  shape(g, "M50 30 C42 22 42 12 47 5 C48 14 52 21 56 26 Z", P.gold, DARK, 0.7);
  shape(g, "M70 30 C78 22 78 12 73 5 C72 14 68 21 64 26 Z", P.gold, DARK, 0.7);
  shape(g, "M48 40 Q48 26 60 24 Q72 26 72 40 Q72 54 60 58 Q48 54 48 40 Z", face, ETCH_GOLD, 1.1);
  shape(g, "M51 40 L57 43 L51 44 Z", P.goldHi, DARK, 0.5);
  shape(g, "M69 40 L63 43 L69 44 Z", P.goldHi, DARK, 0.5);
  el(g, "ellipse", { cx: 60, cy: 33, rx: 1.6, ry: 3, fill: P.goldHi, stroke: DARK, "stroke-width": 0.5 });
  line(g, "M54 50 Q60 53 66 50", DARK, 1);
  shape(g, "M55 50.4 L56.4 54 L57.6 51 Z M65 50.4 L63.6 54 L62.4 51 Z", ETCH_PAPER, "none", 0);
  return bossFinish(svg);
}

function bossJudge(): SVGSVGElement {
  const { svg, defs, g } = bossBase(3, P.goldHi);
  el(g, "circle", { cx: 60, cy: 44, r: 30, fill: "none", stroke: P.goldHi, "stroke-width": 1.15, opacity: 0.88 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    line(
      g,
      `M${r2(60 + Math.cos(a) * 32)} ${r2(44 + Math.sin(a) * 32)} L${r2(60 + Math.cos(a) * (i % 2 ? 36 : 40))} ${r2(44 + Math.sin(a) * (i % 2 ? 36 : 40))}`,
      P.gold,
      0.85,
      { opacity: 0.75 }
    );
  }
  const robe = linGrad(defs, [
    [0, "#192440"],
    [1, "#080c18"],
  ]);
  shape(g, "M30 120 L40 70 Q60 60 80 70 L90 120 Z", robe, P.gold, 1.0);
  line(g, "M60 66 V120 M50 66 L60 82 L70 66", P.goldHi, 0.95);
  line(g, "M36 100 Q60 108 84 100", P.jade, 0.8, { opacity: 0.7 });
  line(g, "M30 82 L30 60", P.gold, 1);
  line(g, "M14 60 L46 56", P.goldHi, 1.3);
  el(g, "circle", { cx: 30, cy: 58, r: 2, fill: P.goldHi });
  line(g, "M14 60 L10 72 M14 60 L18 72 M46 56 L42 66 M46 56 L50 66", P.gold, 0.65);
  shape(g, "M8 72 Q14 78 20 72 Z", P.gold, DARK, 0.6);
  shape(g, "M40 66 Q46 72 52 66 Z", P.gold, DARK, 0.6);
  shape(g, "M90 44 L94 44 L94 98 L92 104 L90 98 Z", bladeFill(defs), ETCH_GOLD, 0.65);
  el(g, "rect", { x: 85, y: 40, width: 14, height: 4, rx: 1, fill: P.gold, stroke: DARK, "stroke-width": 0.6 });
  el(g, "rect", { x: 90.5, y: 30, width: 3, height: 10, fill: P.cinnabar });
  el(g, "circle", { cx: 92, cy: 28.5, r: 2.4, fill: P.goldHi });
  const mask = linGrad(defs, [
    [0, "#242e4c"],
    [1, "#0d1324"],
  ]);
  el(g, "ellipse", { cx: 60, cy: 47, rx: 13, ry: 16, fill: mask, stroke: P.goldHi, "stroke-width": 1.15 });
  line(g, "M51 46 Q54.5 48.6 58 46 M62 46 Q65.5 48.6 69 46", P.jade, 1.15);
  shape(g, "M60 34 L61.6 37.5 L60 41 L58.4 37.5 Z", P.cinnabarHi, "none", 0);
  line(g, "M57 56 Q60 57.6 63 56", P.gold, 0.9);
  shape(g, "M46 33 L48 18 L53.5 24 L60 11 L66.5 24 L72 18 L74 33 Z", P.goldHi, DARK, 0.85);
  el(g, "circle", { cx: 60, cy: 25, r: 2.6, fill: P.jade, stroke: DARK, "stroke-width": 0.5 });
  line(g, "M46 33 H74", P.gold, 1.2);
  return bossFinish(svg);
}

export function createBossPortraitSvg(stage: number): SVGSVGElement {
  const s = clampInt(stage, 0, 3);
  switch (s) {
    case 0:
      return bossEcho();
    case 1:
      return bossGolem();
    case 2:
      return bossFiend();
    default:
      return bossJudge();
  }
}

/* ------------------------------------------------------------------ */
/* Black-Gold 3-Bit Tribulation Compass (`viewBox 0 0 420 420`)        */
/* ------------------------------------------------------------------ */

export function createBaguaArenaSvg(): SVGSVGElement {
  const svg = makeSvg("0 0 420 420", "bagua-arena");
  const C = 210;
  const defs = el(svg, "defs");
  const waferPlate = radGrad(defs, [
    [0, "#12192e", 0.72],
    [0.56, "#080c18", 0.45],
    [1, "#05070e", 0],
  ]);
  const thunderGlow = radGrad(defs, [
    [0, P.cinnabarHi, 0.16],
    [0.45, P.gold, 0.08],
    [1, P.gold, 0],
  ]);
  el(svg, "circle", { cx: C, cy: C, r: 208, fill: waferPlate });
  el(svg, "circle", { cx: C, cy: C, r: 190, fill: thunderGlow });

  // Outer ring: 64 silicon wafer degree ticks + 8 3-Bit Trigram sectors + 4 Pillar Cardinal Nodes
  const outer = el(svg, "g", { class: "bagua-ring-outer" });
  el(outer, "circle", { cx: C, cy: C, r: 204, fill: "none", stroke: P.gold, "stroke-width": 1.1, opacity: 0.62 });
  el(outer, "circle", { cx: C, cy: C, r: 196, fill: "none", stroke: P.gold, "stroke-width": 0.6, opacity: 0.36 });

  const pillarCardinalColors = [
    P.pillarBerserk,
    P.pillarHoarder,
    P.pillarGuardian,
    P.pillarDrama,
  ];

  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 - Math.PI / 2;
    const isOctant = i % 8 === 0;
    const isCardinal = i % 16 === 0;
    const r0 = isCardinal ? 180 : isOctant ? 185 : 190;
    const col = isCardinal
      ? pillarCardinalColors[(i / 16) % 4]!
      : isOctant
        ? P.goldHi
        : P.gold;
    line(
      outer,
      `M${r2(C + Math.cos(a) * r0)} ${r2(C + Math.sin(a) * r0)} L${r2(C + Math.cos(a) * 196)} ${r2(C + Math.sin(a) * 196)}`,
      col,
      isCardinal ? 1.8 : isOctant ? 1.2 : 0.65,
      { opacity: isCardinal ? 0.92 : isOctant ? 0.72 : 0.38 }
    );
  }

  el(outer, "circle", { cx: C, cy: C, r: 176, fill: "none", stroke: P.gold, "stroke-width": 0.9, opacity: 0.55 });
  el(outer, "circle", { cx: C, cy: C, r: 126, fill: "none", stroke: P.gold, "stroke-width": 0.9, opacity: 0.55 });

  for (let k = 0; k < 8; k++) {
    const divAng = ((k * 45 + 22.5) * Math.PI) / 180 - Math.PI / 2;
    // PCB bus divider with solder via
    line(
      outer,
      `M${r2(C + Math.cos(divAng) * 126)} ${r2(C + Math.sin(divAng) * 126)} L${r2(C + Math.cos(divAng) * 176)} ${r2(C + Math.sin(divAng) * 176)}`,
      P.gold,
      0.7,
      { opacity: 0.44 }
    );
    el(outer, "circle", {
      cx: r2(C + Math.cos(divAng) * 151),
      cy: r2(C + Math.sin(divAng) * 151),
      r: 1.8,
      fill: WAFER_DEEP,
      stroke: P.goldHi,
      "stroke-width": 0.8,
      opacity: 0.72,
    });

    const tg = el(outer, "g", { transform: `rotate(${k * 45} ${C} ${C})` });
    drawTrigram(tg, C, C - 154, 34, 3.8, 4.2, TRIGRAMS[k]!, P.goldHi);
    const bitText = el(tg, "text", {
      x: C,
      y: C - 134,
      "font-size": 7.5,
      "font-family": MONO_FONT,
      "font-weight": 700,
      "letter-spacing": "1.2",
      "text-anchor": "middle",
      fill: k % 2 === 0 ? P.jade : P.gold,
      opacity: 0.72,
    });
    bitText.textContent = TRIGRAM_BITS[k]!;
  }

  // Inner ring: counter-rotating octagonal PCB trace bus + 16 tribulation lightning teeth
  const inner = el(svg, "g", { class: "bagua-ring-inner" });
  let octPath = "";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
    octPath += `${i === 0 ? "M" : "L"}${r2(C + Math.cos(a) * 116)} ${r2(C + Math.sin(a) * 116)} `;
  }
  el(inner, "path", {
    d: `${octPath}Z`,
    fill: "none",
    stroke: P.gold,
    "stroke-width": 0.9,
    opacity: 0.52,
  });
  el(inner, "circle", {
    cx: C,
    cy: C,
    r: 104,
    fill: "none",
    stroke: P.jade,
    "stroke-width": 0.85,
    "stroke-dasharray": "4 4",
    opacity: 0.58,
  });
  for (let i = 0; i < 16; i++) {
    const tooth = el(inner, "path", {
      d: `M${C - 4} ${C - 76} L${C} ${C - 101} L${C + 4} ${C - 76} L${C} ${C - 83} Z`,
      fill: i % 4 === 0 ? P.cinnabarHi : "none",
      "fill-opacity": 0.42,
      stroke: i % 4 === 0 ? P.goldHi : i % 2 === 0 ? P.jade : P.gold,
      "stroke-width": 0.8,
      opacity: 0.58,
    });
    tooth.setAttribute("transform", `rotate(${i * 22.5} ${C} ${C})`);
  }

  // Central Tribulation Capacitor Die (.bagua-eye)
  const eye = el(svg, "g", { class: "bagua-eye" });
  const eyeFill = radGrad(defs, [
    [0, "#080c18", 0.92],
    [0.75, "#0e1324", 0.65],
    [1, "#0e1324", 0],
  ]);
  el(eye, "circle", { cx: C, cy: C, r: 70, fill: eyeFill });
  el(eye, "circle", { cx: C, cy: C, r: 54, fill: "none", stroke: P.goldHi, "stroke-width": 1.1, opacity: 0.72 });
  el(eye, "circle", {
    cx: C,
    cy: C,
    r: 46,
    fill: "none",
    stroke: P.cinnabarHi,
    "stroke-width": 0.8,
    "stroke-dasharray": "3 3",
    opacity: 0.55,
  });
  let star = "";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const r = i % 4 === 0 ? 44 : i % 2 === 0 ? 28 : 14;
    star += `${i === 0 ? "M" : "L"}${r2(C + Math.cos(a) * r)} ${r2(C + Math.sin(a) * r)} `;
  }
  el(eye, "path", {
    d: `${star}Z`,
    fill: P.gold,
    "fill-opacity": 0.12,
    stroke: P.goldHi,
    "stroke-width": 0.8,
    opacity: 0.75,
  });
  el(eye, "circle", { cx: C, cy: C, r: 14, fill: "#05070e", stroke: P.goldHi, "stroke-width": 0.9, opacity: 0.85 });
  el(eye, "path", { d: taijiPath(C, C, 13), fill: P.gold, opacity: 0.46 });
  return svg;
}

/* ------------------------------------------------------------------ */
/* Black-Gold Silicon-Wafer Card Back (`viewBox 0 0 80 112`)           */
/* ------------------------------------------------------------------ */

export function createCardBackTalismanSvg(): SVGSVGElement {
  const svg = makeSvg("0 0 80 112", "talisman-card-back");
  const defs = el(svg, "defs");
  const bg = linGrad(
    defs,
    [
      [0, "#05070e"],
      [0.5, "#0e1324"],
      [1, "#080c18"],
    ],
    0.15,
    0,
    0.85,
    1
  );
  const coreGlow = radGrad(defs, [
    [0, P.gold, 0.24],
    [0.6, P.jade, 0.06],
    [1, P.gold, 0],
  ]);
  const clipId = uid("cb");
  const clip = el(defs, "clipPath", { id: clipId });
  el(clip, "rect", { x: 0, y: 0, width: 80, height: 112, rx: 3.2 });
  el(svg, "rect", { x: 0, y: 0, width: 80, height: 112, rx: 3.2, fill: bg });
  el(svg, "rect", { x: 0, y: 0, width: 80, height: 112, rx: 3.2, fill: coreGlow });

  // Fine silicon wafer orthogonal + 45-deg copper traces
  const lattice = el(svg, "g", { "clip-path": `url(#${clipId})`, opacity: 0.2 });
  for (let x = 8; x < 80; x += 8) line(lattice, `M${x} 0 V112`, P.gold, 0.35);
  for (let y = 8; y < 112; y += 8) line(lattice, `M0 ${y} H80`, P.gold, 0.35);
  for (const [d, vx, vy] of [
    ["M8 20 H20 L28 28", 28, 28],
    ["M72 20 H60 L52 28", 52, 28],
    ["M8 92 H20 L28 84", 28, 84],
    ["M72 92 H60 L52 84", 52, 84],
  ] as Array<[string, number, number]>) {
    line(svg, d, P.goldHi, 0.7, { opacity: 0.62 });
    el(svg, "circle", { cx: vx, cy: vy, r: 1.2, fill: "#05070e", stroke: P.jade, "stroke-width": 0.65, opacity: 0.8 });
  }

  // Central tribulation bus strip
  el(svg, "rect", { x: 36, y: 9, width: 8, height: 94, rx: 1, fill: P.cinnabar, stroke: P.gold, "stroke-width": 0.5, opacity: 0.88 });
  line(svg, "M38 14 H42 M40 14 V21 M38 91 H42 M40 91 V98", P.paper, 0.7, { opacity: 0.88 });

  // Precision double wafer bevel frames (4% radius = 3.2 on 80w)
  el(svg, "rect", { x: 2.5, y: 2.5, width: 75, height: 107, rx: 2.8, fill: "none", stroke: P.goldHi, "stroke-width": 1.05, opacity: 0.92 });
  el(svg, "rect", { x: 5.5, y: 5.5, width: 69, height: 101, rx: 1.8, fill: "none", stroke: P.gold, "stroke-width": 0.55, opacity: 0.58 });
  for (const d of ["M8.5 16.5 V8.5 H16.5", "M63.5 8.5 H71.5 V16.5", "M71.5 95.5 V103.5 H63.5", "M16.5 103.5 H8.5 V95.5"]) {
    line(svg, d, P.goldHi, 0.95, { opacity: 0.9 });
  }

  // Central 3-bit Bagua wafer die
  el(svg, "circle", { cx: 40, cy: 56, r: 22, fill: "#080c18", stroke: P.goldHi, "stroke-width": 1.0 });
  for (let k = 0; k < 8; k++) {
    const tg = el(svg, "g", { transform: `rotate(${k * 45} 40 56)` });
    drawTrigram(tg, 40, 39.2, 5.6, 0.9, 0.6, TRIGRAMS[k]!, P.goldHi);
  }
  el(svg, "circle", { cx: 40, cy: 56, r: 13.5, fill: "#05070e", stroke: P.jade, "stroke-width": 0.75 });
  for (const [ch, y] of [
    ["V", 50.8],
    ["C", 61.4],
  ] as Array<[string, number]>) {
    const t = el(svg, "text", {
      x: 40,
      y,
      "font-size": 8.8,
      "font-family": SERIF_FONT,
      "font-weight": 600,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      fill: P.goldHi,
    });
    t.textContent = ch;
  }
  return svg;
}

/* ------------------------------------------------------------------ */
/* Obsidian Server-Rack Wafer Stage Backdrop (Canvas2D)                */
/* ------------------------------------------------------------------ */

const CORNER_INLAY_D = [
  "M6 74 V14 A8 8 0 0 1 14 6 H74",
  "M15 54 V22 A7 7 0 0 1 22 15 H54",
  "M24 24 L38 24 L46 32 H62",
  "M24 34 L34 34 L42 42",
  "M6 84 L14 92 V104",
  "M84 6 L92 14 H104",
];

export function paintXianxiaTableBackdrop(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  if (w <= 0 || h <= 0) return;
  const unit = Math.max(1, Math.min(w, h) / 720);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, w, h);

  // Obsidian server-rack void base (--void-0..2)
  const base = ctx.createRadialGradient(w / 2, h * 0.44, 0, w / 2, h * 0.44, Math.max(w, h) * 0.78);
  base.addColorStop(0, "#151d34");
  base.addColorStop(0.42, "#0e1324");
  base.addColorStop(0.8, "#080c18");
  base.addColorStop(1, "#05070e");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const overhead = ctx.createRadialGradient(w / 2, h * 0.1, 0, w / 2, h * 0.1, Math.min(w, h) * 0.72);
  overhead.addColorStop(0, "rgba(226,194,128,0.12)");
  overhead.addColorStop(0.48, "rgba(127,209,193,0.035)");
  overhead.addColorStop(1, "rgba(5,7,14,0)");
  ctx.fillStyle = overhead;
  ctx.fillRect(0, 0, w, h);

  // Precision silicon wafer die sub-grid
  const gridStep = Math.max(18, Math.round(28 * unit));
  ctx.lineWidth = Math.max(1, unit * 0.65);
  ctx.strokeStyle = "rgba(201,164,92,0.036)";
  ctx.beginPath();
  for (let x = gridStep; x < w; x += gridStep) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = gridStep; y < h; y += gridStep) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Subtle matte lacquer micro-grain
  const rnd = rngFrom(0x20429a);
  const dots = Math.min(12000, Math.round((w * h) / 1100));
  const size = Math.max(1, Math.round(unit));
  for (let i = 0; i < dots; i++) {
    const light = rnd() > 0.54;
    ctx.fillStyle = light
      ? `rgba(226,194,128,${r2(0.015 + rnd() * 0.04)})`
      : `rgba(0,0,0,${r2(0.1 + rnd() * 0.14)})`;
    ctx.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), size, size);
  }

  // Gold-finger photolithography PCB corner inlays
  if (typeof Path2D !== "undefined") {
    const paths = CORNER_INLAY_D.map((d) => new Path2D(d));
    const scale = Math.max(0.7, Math.min(w, h) / 560) * 1.12;
    const pad = 10 * unit;
    const corners: Array<[number, number, number, number]> = [
      [pad, pad, 1, 1],
      [w - pad, pad, -1, 1],
      [pad, h - pad, 1, -1],
      [w - pad, h - pad, -1, -1],
    ];
    for (const [x, y, sx, sy] of corners) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx * scale, sy * scale);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = (1.35 / scale) * unit;
      ctx.strokeStyle = "rgba(201,164,92,0.38)";
      paths.forEach((p, i) => {
        ctx.globalAlpha = i < 2 ? 0.95 : 0.68;
        ctx.stroke(p);
      });
      // Solder via pads on PCB trace ends
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = "#e2c280";
      for (const [vx, vy] of [
        [62, 32],
        [42, 42],
        [14, 104],
        [104, 14],
      ] as Array<[number, number]>) {
        ctx.beginPath();
        ctx.arc(vx, vy, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // Hairline wafer edge frame
  ctx.strokeStyle = "rgba(201,164,92,0.16)";
  ctx.lineWidth = Math.max(1, unit);
  const inset = 6 * unit;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

  // Rack vignette
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.36, w / 2, h / 2, Math.max(w, h) * 0.76);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(5,7,14,0.62)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}
