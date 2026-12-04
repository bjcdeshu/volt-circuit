import type { HoloRarity, StatKey, Stats } from "./types";

interface MotionHandle {
  effect: KeyframeEffect;
  anim: Animation;
}

const motionRegistry = new WeakMap<Element, MotionHandle>();

export function isReducedMotion(): boolean {
  if (
    typeof document !== "undefined" &&
    document.documentElement.dataset.reducedMotion === "true"
  ) {
    return true;
  }
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return false;
}

/**
 * Updates an element's visual keyframe (3D tilt, foil refraction, drag transform)
 * via the Web Animations API with zero inline attribute mutations.
 */
export function setMotionFrame(el: Element, frame: Keyframe): void {
  try {
    if (typeof KeyframeEffect === "undefined" || typeof Animation === "undefined") {
      return;
    }
    const existing = motionRegistry.get(el);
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
    motionRegistry.set(el, { effect, anim });
  } catch {
    // Graceful no-op in environments without Web Animations API
  }
}

export function clearMotionFrame(el: Element): void {
  const existing = motionRegistry.get(el);
  if (!existing) return;
  try {
    existing.anim.cancel();
  } catch {
    // Ignore cancel errors
  }
  motionRegistry.delete(el);
}

export function playSpringPop(
  el: Element,
  keyframes: Keyframe[],
  durationMs = 340
): void {
  if (isReducedMotion()) return;
  try {
    if (typeof el.animate === "function") {
      el.animate(keyframes, {
        duration: durationMs,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      });
    }
  } catch {
    // Safe fallback
  }
}

/**
 * Attaches real-time 60fps cursor-tracking 3D tilt + holographic diffraction & glare
 * to any card element via Web Animations API keyframes.
 */
export function attachHoloTilt(
  cardEl: HTMLElement,
  foilEl?: HTMLElement | null,
  glareEl?: HTMLElement | null,
  maxTiltDeg = 13
): () => void {
  const onMove = (e: PointerEvent) => {
    if (isReducedMotion()) return;
    const rect = cardEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = Math.max(
      -1,
      Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1)
    );
    const ny = Math.max(
      -1,
      Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1)
    );

    const rotX = (-ny * maxTiltDeg).toFixed(2);
    const rotY = (nx * maxTiltDeg).toFixed(2);
    cardEl.classList.add("is-tilting");

    setMotionFrame(cardEl, {
      transform: `perspective(960px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.03, 1.03, 1.03)`,
    });

    if (foilEl) {
      const fx = (-nx * 22).toFixed(1);
      const fy = (-ny * 22).toFixed(1);
      const fRot = (nx * 18 - ny * 12).toFixed(1);
      setMotionFrame(foilEl, {
        transform: `translate3d(${fx}%, ${fy}%, 0) rotate(${fRot}deg)`,
        opacity: 0.92,
      });
    }

    if (glareEl) {
      const gx = (nx * 28).toFixed(1);
      const gy = (ny * 28).toFixed(1);
      setMotionFrame(glareEl, {
        transform: `translate3d(${gx}%, ${gy}%, 0)`,
        opacity: 0.85,
      });
    }
  };

  const onLeave = () => {
    cardEl.classList.remove("is-tilting");
    clearMotionFrame(cardEl);
    if (foilEl) clearMotionFrame(foilEl);
    if (glareEl) clearMotionFrame(glareEl);
  };

  cardEl.addEventListener("pointermove", onMove);
  cardEl.addEventListener("pointerleave", onLeave);
  cardEl.addEventListener("pointercancel", onLeave);

  return () => {
    cardEl.removeEventListener("pointermove", onMove);
    cardEl.removeEventListener("pointerleave", onLeave);
    cardEl.removeEventListener("pointercancel", onLeave);
    onLeave();
  };
}

// ============================================================================
// v2.0「机房渡劫」黑金光刻 — STAGE VFX & UNCAPPED HEAVY-IMPACT CHOREOGRAPHY
// ============================================================================

const RARITY_PALETTES: Record<HoloRarity, readonly string[]> = {
  common: ["#7fd1c1", "#f3ead6", "#c9a45c"],
  rare: ["#7fb2d8", "#e2c280", "#c9a45c", "#f3ead6"],
  phantom: ["#e2c280", "#d8863e", "#c9a45c", "#f3ead6"],
  legendary: ["#e2c280", "#d84b3e", "#c9a45c", "#7fd1c1", "#f3ead6"],
};

export type ShakeIntensity =
  | "light"
  | "medium"
  | "heavy"
  | "extreme"
  | 1
  | 2
  | 3
  | 4;

export type ClashImpactTier = 1 | 2 | 3 | 4;
export type ClashStampChar = "\u514b" | "\u538b" | "\u50f5" | "\u65a9";

const CLASH_STAMP_LABELS: Record<ClashStampChar, string> = {
  "\u514b": "COUNTER",
  "\u538b": "PRESS",
  "\u50f5": "TIE",
  "\u65a9": "FINISH",
};

export interface ClashImpactOptions {
  x: number;
  y: number;
  tier: 1 | 2 | 3 | 4;
  color?: string;
  stampChar?: "\u514b" | "\u538b" | "\u50f5" | "\u65a9";
  isFinisher?: boolean;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rot: number;
  vRot: number;
  foilShard: boolean;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  growRate: number;
  color: string;
  alpha: number;
  alphaCap: number;
  decay: number;
  lineWidth: number;
}

interface StageFlash {
  cx: number | null;
  cy: number | null;
  coreColor: string;
  edgeColor: string;
  alpha: number;
  decay: number;
  radiusScale: number;
}

interface SpeedLine {
  cx: number;
  cy: number;
  angle: number;
  innerR: number;
  outerR: number;
  velocityR: number;
  halfWidth: number;
  color: string;
  alpha: number;
  decay: number;
}

interface WaferCrack {
  points: ReadonlyArray<{ x: number; y: number }>;
  branches: ReadonlyArray<ReadonlyArray<{ x: number; y: number }>>;
  color: string;
  coreColor: string;
  alpha: number;
  decay: number;
  lineWidth: number;
  revealProgress: number;
}

interface DecreeStamp {
  x: number;
  y: number;
  char: ClashStampChar;
  accentColor: string;
  secondaryColor: string;
  baseSize: number;
  age: number;
  holdFrames: number;
  totalFrames: number;
  reducedMotion: boolean;
}

interface FinisherCleave {
  cx: number;
  cy: number;
  angle: number;
  splitMaxPx: number;
  accentColor: string;
  age: number;
  totalFrames: number;
}

interface FlyingOrb {
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  t: number;
  speed: number;
  color: string;
  onArrive?: () => void;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  gold: boolean;
}

export interface StageVfxController {
  setTargetStats(stats: Stats): void;
  setPackSeam(
    seamCenterX: number,
    seamY: number,
    seamWidth: number,
    progress01: number,
    rarity: HoloRarity
  ): void;
  clearPackSeam(): void;
  burstAt(x: number, y: number, rarity: HoloRarity, count?: number): void;
  impact(opts: {
    x: number;
    y: number;
    tier: 1 | 2 | 3 | 4;
    color?: string;
    stampChar?: "\u514b" | "\u538b" | "\u50f5" | "\u65a9";
    isFinisher?: boolean;
  }): void;
  shakeStage(intensity?: ShakeIntensity): void;
  flashStage(rarity: HoloRarity, alpha?: number): void;
  launchComboOrb(
    fromEl: Element,
    toEl: Element,
    rarity: HoloRarity,
    onArrive?: () => void,
    customColor?: string
  ): void;
  dispose(): void;
}

function resolveImpactAccentColor(opts: ClashImpactOptions): string {
  if (opts.color && opts.color.trim().length > 0) {
    return opts.color;
  }
  if (opts.isFinisher || opts.stampChar === "\u65a9") {
    return "#d84b3e";
  }
  if (opts.stampChar === "\u514b") {
    return "#e2c280";
  }
  if (opts.stampChar === "\u50f5") {
    return "#7fd1c1";
  }
  return opts.tier >= 3 ? "#e2c280" : "#c9a45c";
}

function resolveShakeSpec(intensity: ShakeIntensity): {
  amp: number;
  rot: number;
  dur: number;
} {
  switch (intensity) {
    case 1:
    case "light":
      return { amp: 6, rot: 0.28, dur: 220 };
    case 2:
    case "medium":
      return { amp: 12, rot: 0.54, dur: 320 };
    case 3:
    case "heavy":
      return { amp: 20, rot: 0.92, dur: 430 };
    case 4:
    case "extreme":
    default:
      return { amp: 28, rot: 1.32, dur: 540 };
  }
}

export function createStageVfx(
  stageCanvas: HTMLCanvasElement,
  _orbCanvases?: Partial<Record<StatKey, HTMLCanvasElement>>
): StageVfxController {
  const ctx = stageCanvas.getContext("2d");

  let width = 1280;
  let height = 800;
  let stageLeft = 0;
  let stageTop = 0;
  let dpr = 1;
  let rafId = 0;
  let disposed = false;
  let waveTime = 0;

  let seamState: {
    x: number;
    y: number;
    w: number;
    progress: number;
    rarity: HoloRarity;
  } | null = null;

  const sparks: SparkParticle[] = [];
  const rings: ShockRing[] = [];
  const flashes: StageFlash[] = [];
  const speedLines: SpeedLine[] = [];
  const waferCracks: WaferCrack[] = [];
  const decreeStamps: DecreeStamp[] = [];
  const finisherCleaves: FinisherCleave[] = [];
  const comets: FlyingOrb[] = [];
  const motes: DustMote[] = Array.from({ length: 26 }, (_, i) => ({
    x: ((i * 97) % 100) / 100,
    y: ((i * 53) % 100) / 100,
    r: 0.85 + (i % 3) * 0.6,
    vy: 0.00018 + (i % 4) * 0.00007,
    vx: ((i % 5) - 2) * 0.00006,
    phase: i * 0.9,
    gold: i % 2 === 0,
  }));

  function syncCanvasSize(): void {
    if (typeof window === "undefined") return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = stageCanvas.getBoundingClientRect();
    stageLeft = rect.left;
    stageTop = rect.top;
    const nextW = Math.max(300, Math.round(rect.width || window.innerWidth || 1280));
    const nextH = Math.max(380, Math.round(rect.height || window.innerHeight || 800));
    if (
      nextW !== width ||
      nextH !== height ||
      stageCanvas.width !== Math.round(nextW * dpr)
    ) {
      width = nextW;
      height = nextH;
      stageCanvas.width = Math.round(width * dpr);
      stageCanvas.height = Math.round(height * dpr);
    }
  }

  function toStageX(clientX: number): number {
    const rect = stageCanvas.getBoundingClientRect();
    stageLeft = rect.left;
    const mapped = clientX - stageLeft;
    return Number.isFinite(mapped) ? mapped : width * 0.5;
  }

  function toStageY(clientY: number): number {
    const rect = stageCanvas.getBoundingClientRect();
    stageTop = rect.top;
    const mapped = clientY - stageTop;
    return Number.isFinite(mapped) ? mapped : height * 0.45;
  }

  function resolveShakeTarget(): HTMLElement | null {
    const stageRoot = stageCanvas.parentElement;
    if (!stageRoot) return null;

    const tabletops = stageRoot.querySelectorAll<HTMLElement>(".duel-tabletop");
    for (let i = 0; i < tabletops.length; i++) {
      const candidate = tabletops[i]!;
      if (candidate.closest("[hidden]")) continue;
      const rect = candidate.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return candidate;
      }
    }

    const activeSceneTabletop = stageRoot.querySelector<HTMLElement>(
      ".scene.is-active .duel-tabletop:not([hidden])"
    );
    if (activeSceneTabletop) {
      return activeSceneTabletop;
    }

    return stageRoot;
  }

  function spawnBurstParticles(
    x: number,
    y: number,
    rarity: HoloRarity,
    count: number
  ): void {
    const colors = RARITY_PALETTES[rarity];
    rings.push({
      x,
      y,
      r: 10,
      maxR: rarity === "legendary" ? 260 : rarity === "phantom" ? 215 : 175,
      growRate: 0.14,
      color: colors[0] ?? "#c9a45c",
      alpha: rarity === "legendary" ? 0.32 : 0.25,
      alphaCap: 0.34,
      decay: 0.014,
      lineWidth: rarity === "legendary" ? 1.6 : 1.2,
    });

    const total = isReducedMotion() ? Math.min(12, count) : count;
    for (let i = 0; i < total; i++) {
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.35;
      const speed = 2.4 + Math.random() * 8.2;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.8,
        size: 2.0 + Math.random() * 3.5,
        color: colors[i % colors.length] ?? "#e2c280",
        alpha: 0.78,
        decay: 0.015 + Math.random() * 0.015,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.22,
        foilShard: i % 3 !== 0,
      });
    }
  }

  function spawnWaferFractures(
    cx: number,
    cy: number,
    tier: ClashImpactTier,
    accentColor: string,
    isFinisher: boolean
  ): void {
    const veinCount = 5 + tier * 3 + (isFinisher ? 4 : 0);
    const reachBase = 92 + tier * 54 + (isFinisher ? 76 : 0);

    for (let v = 0; v < veinCount; v++) {
      const baseAngle =
        (Math.PI * 2 * v) / veinCount + (Math.random() - 0.5) * 0.28;
      const segments = 4 + Math.min(3, tier);
      const pts: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];
      const branches: Array<Array<{ x: number; y: number }>> = [];

      let curX = cx;
      let curY = cy;
      let curAngle = baseAngle;
      const segLen = (reachBase * (0.72 + Math.random() * 0.45)) / segments;

      for (let s = 0; s < segments; s++) {
        // Etched silicon-wafer angular snap (circuit trace + crystalline fracture)
        const snapStep =
          s % 2 === 0
            ? (Math.random() - 0.5) * 0.44
            : (Math.random() < 0.5 ? -1 : 1) * (Math.PI / 7);
        curAngle += snapStep;
        curX += Math.cos(curAngle) * segLen;
        curY += Math.sin(curAngle) * segLen;
        pts.push({ x: curX, y: curY });

        if (s === 1 || (tier >= 3 && s === 2)) {
          const branchSign = v % 2 === 0 ? 1 : -1;
          const bAngle = curAngle + branchSign * (Math.PI / 4);
          const bLen = segLen * 0.78;
          const midX = curX + Math.cos(bAngle) * bLen;
          const midY = curY + Math.sin(bAngle) * bLen;
          const tipX = midX + Math.cos(curAngle) * (bLen * 0.65);
          const tipY = midY + Math.sin(curAngle) * (bLen * 0.65);
          branches.push([
            { x: curX, y: curY },
            { x: midX, y: midY },
            { x: tipX, y: tipY },
          ]);
        }
      }

      waferCracks.push({
        points: pts,
        branches,
        color: v % 3 === 0 ? "#e2c280" : accentColor,
        coreColor: "#f3ead6",
        alpha: Math.min(0.96, 0.58 + tier * 0.09 + (isFinisher ? 0.12 : 0)),
        decay: isFinisher ? 0.022 : 0.028,
        lineWidth: 1.6 + tier * 0.55,
        revealProgress: 0.34,
      });
    }
  }

  function drawPolylinePartial(
    c: CanvasRenderingContext2D,
    pts: ReadonlyArray<{ x: number; y: number }>,
    progress01: number
  ): void {
    if (pts.length < 2) return;
    const maxSeg = (pts.length - 1) * Math.max(0, Math.min(1, progress01));
    const whole = Math.floor(maxSeg);
    const rem = maxSeg - whole;

    c.beginPath();
    c.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i <= whole && i < pts.length; i++) {
      c.lineTo(pts[i]!.x, pts[i]!.y);
    }
    if (whole + 1 < pts.length && rem > 0.01) {
      const a = pts[whole]!;
      const b = pts[whole + 1]!;
      c.lineTo(a.x + (b.x - a.x) * rem, a.y + (b.y - a.y) * rem);
    }
    c.stroke();
  }

  function drawChamferRect(
    c: CanvasRenderingContext2D,
    halfW: number,
    halfH: number,
    cut: number
  ): void {
    c.beginPath();
    c.moveTo(-halfW + cut, -halfH);
    c.lineTo(halfW - cut, -halfH);
    c.lineTo(halfW, -halfH + cut);
    c.lineTo(halfW, halfH - cut);
    c.lineTo(halfW - cut, halfH);
    c.lineTo(-halfW + cut, halfH);
    c.lineTo(-halfW, halfH - cut);
    c.lineTo(-halfW, -halfH + cut);
    c.closePath();
  }

  function drawDecreeStamp(c: CanvasRenderingContext2D, st: DecreeStamp): void {
    const slamEnd = 6;
    let scale = 1;
    let alpha = 1;
    let rotRad = (-5.5 * Math.PI) / 180;

    if (st.reducedMotion) {
      const fadeStart = st.holdFrames;
      if (st.age > fadeStart) {
        alpha = Math.max(
          0,
          1 - (st.age - fadeStart) / Math.max(1, st.totalFrames - fadeStart)
        );
      }
      rotRad = (-3 * Math.PI) / 180;
    } else if (st.age <= slamEnd) {
      const t = st.age / slamEnd;
      const eased = 1 - Math.pow(1 - t, 3);
      scale = 1.9 - 0.94 * eased;
      alpha = Math.min(1, 0.36 + t * 0.78);
      rotRad = ((-11 + 5.5 * eased) * Math.PI) / 180;
    } else if (st.age <= st.holdFrames) {
      const settle = (st.age - slamEnd) / Math.max(1, st.holdFrames - slamEnd);
      scale = 0.96 + Math.min(0.05, settle * 0.06);
      alpha = 1;
    } else {
      const fadeT =
        (st.age - st.holdFrames) / Math.max(1, st.totalFrames - st.holdFrames);
      scale = 1.01 + fadeT * 0.09;
      alpha = Math.max(0, 1 - fadeT * fadeT);
    }

    if (alpha <= 0.01) return;

    const halfBox = st.baseSize * 0.56;
    const cut = st.baseSize * 0.12;

    c.save();
    c.translate(st.x, st.y);
    c.rotate(rotRad);

    // Expanding lithography seal afterimage ring on impact lock
    if (!st.reducedMotion && st.age >= slamEnd && st.age <= slamEnd + 16) {
      const ghostT = (st.age - slamEnd) / 16;
      const ghostScale = 1 + ghostT * 0.42;
      c.save();
      c.scale(ghostScale, ghostScale);
      c.globalAlpha = alpha * (1 - ghostT) * 0.65;
      drawChamferRect(c, halfBox, halfBox, cut);
      c.strokeStyle = st.accentColor;
      c.lineWidth = 2.4;
      c.stroke();
      c.restore();
    }

    c.scale(scale, scale);
    c.globalAlpha = alpha;

    // Dark obsidian wafer seal backing plaque
    drawChamferRect(c, halfBox, halfBox, cut);
    c.fillStyle = "rgba(5, 7, 14, 0.86)";
    c.fill();
    c.strokeStyle = st.accentColor;
    c.lineWidth = 2.8;
    c.stroke();

    // Inner double etched gold/crimson circuit frame
    const innerHalf = halfBox - 7;
    drawChamferRect(c, innerHalf, innerHalf, Math.max(4, cut - 3));
    c.strokeStyle = st.secondaryColor;
    c.lineWidth = 1.15;
    c.stroke();

    // Corner lithography registration ticks
    const tick = Math.max(8, st.baseSize * 0.075);
    c.strokeStyle = "#f3ead6";
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-innerHalf + 4, -innerHalf + 4 + tick);
    c.lineTo(-innerHalf + 4, -innerHalf + 4);
    c.lineTo(-innerHalf + 4 + tick, -innerHalf + 4);
    c.moveTo(innerHalf - 4 - tick, innerHalf - 4);
    c.lineTo(innerHalf - 4, innerHalf - 4);
    c.lineTo(innerHalf - 4, innerHalf - 4 - tick);
    c.stroke();

    const label = CLASH_STAMP_LABELS[st.char];
    const labelWidth = innerHalf * 2 - 18;
    const fontPx = Math.round(st.baseSize * 0.35);
    c.font = `600 ${fontPx}px monospace`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";

    c.strokeStyle = "#05070e";
    c.lineWidth = Math.max(7, fontPx * 0.09);
    c.strokeText(label, 0, fontPx * 0.03, labelWidth);

    c.strokeStyle = st.accentColor;
    c.lineWidth = Math.max(2.4, fontPx * 0.032);
    c.strokeText(label, 0, fontPx * 0.03, labelWidth);

    const glyphGrad = c.createLinearGradient(0, -fontPx * 0.46, 0, fontPx * 0.48);
    glyphGrad.addColorStop(0, "#f3ead6");
    glyphGrad.addColorStop(0.52, "#e2c280");
    glyphGrad.addColorStop(1, st.accentColor);
    c.fillStyle = glyphGrad;
    c.fillText(label, 0, fontPx * 0.03, labelWidth);

    c.restore();
  }

  function drawFinisherCleave(
    c: CanvasRenderingContext2D,
    cl: FinisherCleave
  ): void {
    const progress = cl.age / Math.max(1, cl.totalFrames);
    let splitFactor = 1;
    if (cl.age < 3) {
      splitFactor = (cl.age + 1) / 3;
    } else if (progress > 0.55) {
      splitFactor = Math.max(0, 1 - (progress - 0.55) / 0.45);
    }

    const alpha = progress < 0.65 ? 1 : Math.max(0, 1 - (progress - 0.65) / 0.35);
    if (alpha <= 0.01) return;

    const halfGap = (cl.splitMaxPx * 0.5) * splitFactor;
    const span = Math.hypot(width, height) * 1.35;

    c.save();
    c.translate(cl.cx, cl.cy);
    c.rotate(cl.angle);
    c.globalAlpha = alpha;

    // 14px diagonal void cleave band (simulated screen-shear split)
    if (halfGap > 0.4) {
      c.fillStyle = "#05070e";
      c.fillRect(-span * 0.5, -halfGap, span, halfGap * 2);

      // Opposing sheared plasma edges (+14px total split gap)
      c.strokeStyle = cl.accentColor;
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(-span * 0.5, -halfGap);
      c.lineTo(span * 0.5, -halfGap);
      c.moveTo(-span * 0.5, halfGap);
      c.lineTo(span * 0.5, halfGap);
      c.stroke();

      c.strokeStyle = "#f3ead6";
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(-span * 0.5 + 14, -halfGap - 1.5);
      c.lineTo(span * 0.5 + 14, -halfGap - 1.5);
      c.moveTo(-span * 0.5 - 14, halfGap + 1.5);
      c.lineTo(span * 0.5 - 14, halfGap + 1.5);
      c.stroke();
    }

    // Blazing core cleave beam
    c.globalCompositeOperation = "lighter";
    const beamH = Math.max(4, halfGap * 2.6 + 8);
    const beamGrad = c.createLinearGradient(0, -beamH, 0, beamH);
    beamGrad.addColorStop(0, "rgba(0,0,0,0)");
    beamGrad.addColorStop(0.35, cl.accentColor);
    beamGrad.addColorStop(0.5, "#f3ead6");
    beamGrad.addColorStop(0.65, "#e2c280");
    beamGrad.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = beamGrad;
    c.fillRect(-span * 0.5, -beamH, span, beamH * 2);

    // Cross-flare spike at cleave epicenter
    const crossLen = (90 + (1 - progress) * 140) * splitFactor;
    if (crossLen > 6) {
      c.strokeStyle = "#f3ead6";
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(0, -crossLen);
      c.lineTo(0, crossLen);
      c.stroke();
    }

    c.restore();
  }

  function tick(): void {
    if (disposed) return;
    if (typeof document !== "undefined" && document.hidden) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    waveTime += 0.025;

    if (ctx) {
      syncCanvasSize();
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // 1. Subtle drifting black-gold & jade lithography dust motes
      if (!isReducedMotion()) {
        for (const m of motes) {
          m.y -= m.vy;
          m.x += m.vx;
          if (m.y < -0.02) m.y = 1.02;
          if (m.x < -0.02) m.x = 1.02;
          if (m.x > 1.02) m.x = -0.02;

          const pulse = 0.16 + 0.12 * Math.sin(waveTime * 1.7 + m.phase);
          ctx.beginPath();
          ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
          ctx.fillStyle = m.gold
            ? `rgba(201, 164, 92, ${pulse.toFixed(3)})`
            : `rgba(127, 209, 193, ${(pulse * 0.82).toFixed(3)})`;
          ctx.fill();
        }
      }

      // 2. Stage Flashes (ambient clamped + uncapped contact-frame impact flash)
      for (let i = flashes.length - 1; i >= 0; i--) {
        const fl = flashes[i]!;
        fl.alpha -= fl.decay;
        if (fl.alpha <= 0.008) {
          flashes.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.min(1, fl.alpha);

        const cx = fl.cx ?? width * 0.5;
        const cy = fl.cy ?? height * 0.45;
        const maxRad = Math.hypot(width, height) * fl.radiusScale;

        const coreGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxRad);
        coreGrad.addColorStop(0, fl.coreColor);
        coreGrad.addColorStop(0.42, "rgba(0,0,0,0)");
        coreGrad.addColorStop(1, fl.edgeColor);
        ctx.fillStyle = coreGrad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      // 3. Pressurized Booster Pack Seam Volumetric Light Rays
      if (seamState && seamState.progress > 0.01) {
        const { x, y, w, progress, rarity } = seamState;
        const colors = RARITY_PALETTES[rarity];
        const openW = Math.max(18, w * Math.min(1, progress * 1.15));
        const leftX = x - w * 0.5;
        const activeCenterX = leftX + openW * 0.5;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        const rayCount = rarity === "legendary" ? 11 : 8;
        for (let i = 0; i < rayCount; i++) {
          const frac = i / Math.max(1, rayCount - 1) - 0.5;
          const angle =
            -Math.PI / 2 +
            frac * (0.72 + progress * 0.72) +
            Math.sin(waveTime * 3 + i) * 0.05;
          const len = (95 + progress * 240) * (0.8 + (i % 2) * 0.34);
          const spread = 14 + progress * 30;

          const grad = ctx.createLinearGradient(
            activeCenterX,
            y,
            activeCenterX + Math.cos(angle) * len,
            y + Math.sin(angle) * len
          );
          const col = colors[i % colors.length] ?? "#e2c280";
          grad.addColorStop(0, col);
          grad.addColorStop(1, "rgba(0,0,0,0)");

          ctx.globalAlpha = Math.min(0.68, 0.2 + progress * 0.48);
          ctx.beginPath();
          ctx.moveTo(activeCenterX - 7, y);
          ctx.lineTo(
            activeCenterX + Math.cos(angle) * len - spread,
            y + Math.sin(angle) * len
          );
          ctx.lineTo(
            activeCenterX + Math.cos(angle) * len + spread,
            y + Math.sin(angle) * len
          );
          ctx.lineTo(activeCenterX + 7, y);
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();
        }

        const slitRadius = Math.max(16, openW * 0.76);
        const slitGrad = ctx.createRadialGradient(
          activeCenterX,
          y,
          2,
          activeCenterX,
          y,
          slitRadius
        );
        slitGrad.addColorStop(0, "#f3ead6");
        slitGrad.addColorStop(0.35, colors[0] ?? "#e2c280");
        slitGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = Math.min(0.84, 0.34 + progress * 0.5);
        ctx.fillStyle = slitGrad;
        ctx.beginPath();
        ctx.arc(activeCenterX, y, slitRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        if (!isReducedMotion() && Math.random() < 0.58) {
          sparks.push({
            x: leftX + Math.random() * openW,
            y,
            vx: (Math.random() - 0.5) * 3.2,
            vy: -2.2 - Math.random() * 3.8,
            size: 1.8 + Math.random() * 2.4,
            color: colors[Math.floor(Math.random() * colors.length)] ?? "#f3ead6",
            alpha: 0.76,
            decay: 0.028,
            rot: 0,
            vRot: 0.12,
            foilShard: false,
          });
        }
      }

      // 4. Silicon-Wafer Radial Fracture Cracks (晶圆放射裂纹)
      for (let i = waferCracks.length - 1; i >= 0; i--) {
        const cr = waferCracks[i]!;
        cr.revealProgress = Math.min(1, cr.revealProgress + 0.36);
        cr.alpha -= cr.decay;
        if (cr.alpha <= 0.01) {
          waferCracks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.lineCap = "square";
        ctx.lineJoin = "miter";

        // Outer glowing lithography trace
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = cr.alpha * 0.78;
        ctx.strokeStyle = cr.color;
        ctx.lineWidth = cr.lineWidth;
        drawPolylinePartial(ctx, cr.points, cr.revealProgress);
        if (cr.revealProgress > 0.45) {
          const bProg = (cr.revealProgress - 0.45) / 0.55;
          ctx.lineWidth = Math.max(1.1, cr.lineWidth * 0.62);
          for (const br of cr.branches) {
            drawPolylinePartial(ctx, br, bProg);
          }
        }

        // Razor-sharp ink-paper hot core hairline
        ctx.globalAlpha = Math.min(1, cr.alpha * 0.95);
        ctx.strokeStyle = cr.coreColor;
        ctx.lineWidth = Math.max(0.9, cr.lineWidth * 0.38);
        drawPolylinePartial(ctx, cr.points, cr.revealProgress);
        ctx.restore();
      }

      // 5. Centripetal / Radial Speed Lines (向心速度线)
      for (let i = speedLines.length - 1; i >= 0; i--) {
        const sl = speedLines[i]!;
        sl.innerR += sl.velocityR * 0.65;
        sl.outerR += sl.velocityR;
        sl.alpha -= sl.decay;
        if (sl.alpha <= 0.012) {
          speedLines.splice(i, 1);
          continue;
        }

        const cos = Math.cos(sl.angle);
        const sin = Math.sin(sl.angle);
        const px = -sin * sl.halfWidth;
        const py = cos * sl.halfWidth;
        const ix = sl.cx + cos * sl.innerR;
        const iy = sl.cy + sin * sl.innerR;
        const ox = sl.cx + cos * sl.outerR;
        const oy = sl.cy + sin * sl.outerR;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.min(1, sl.alpha);
        ctx.fillStyle = sl.color;
        ctx.beginPath();
        ctx.moveTo(ix, iy);
        ctx.lineTo(ox + px, oy + py);
        ctx.lineTo(ox - px, oy - py);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 6. Shockwave Rings (ambient capped <= 0.34; heavy clash uncapped up to 1.0)
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i]!;
        ring.r += (ring.maxR - ring.r) * ring.growRate;
        ring.alpha -= ring.decay;
        if (ring.alpha <= 0.008) {
          rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = Math.min(ring.alphaCap, ring.alpha);
        ctx.lineWidth = ring.lineWidth;
        ctx.stroke();
        ctx.restore();
      }

      // 7. Finisher Diagonal 14px Screen-Cleave Split (斜切 14px 终结裂屏)
      for (let i = finisherCleaves.length - 1; i >= 0; i--) {
        const cl = finisherCleaves[i]!;
        drawFinisherCleave(ctx, cl);
        cl.age += 1;
        if (cl.age > cl.totalFrames) {
          finisherCleaves.splice(i, 1);
        }
      }

      // 8. Flying Combo / Tribulation Thunder Orbs
      for (let i = comets.length - 1; i >= 0; i--) {
        const c = comets[i]!;
        c.t = Math.min(1, c.t + c.speed);
        const inv = 1 - c.t;
        const px =
          inv * inv * c.sx + 2 * inv * c.t * c.cx + c.t * c.t * c.tx;
        const py =
          inv * inv * c.sy + 2 * inv * c.t * c.cy + c.t * c.t * c.ty;

        if (!isReducedMotion()) {
          sparks.push({
            x: px,
            y: py,
            vx: (Math.random() - 0.5) * 1.4,
            vy: (Math.random() - 0.5) * 1.4,
            size: 2.8,
            color: c.color,
            alpha: 0.82,
            decay: 0.05,
            rot: 0,
            vRot: 0,
            foilShard: false,
          });
        }

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const glow = ctx.createRadialGradient(px, py, 1, px, py, 20);
        glow.addColorStop(0, "#f3ead6");
        glow.addColorStop(0.42, c.color);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (c.t >= 1) {
          comets.splice(i, 1);
          spawnBurstParticles(c.tx, c.ty, "phantom", 18);
          c.onArrive?.();
        }
      }

      // 9. Foil Shards & Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i]!;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.vx *= 0.985;
        p.rot += p.vRot;
        p.alpha -= p.decay;
        if (p.alpha <= 0.01) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.foilShard) {
          ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 10. Giant Calligraphic Decree Single-Character Stamp (巨型书法敕令单字印)
      for (let i = decreeStamps.length - 1; i >= 0; i--) {
        const st = decreeStamps[i]!;
        drawDecreeStamp(ctx, st);
        st.age += 1;
        if (st.age > st.totalFrames) {
          decreeStamps.splice(i, 1);
        }
      }

      ctx.restore();
    }

    rafId = requestAnimationFrame(tick);
  }

  if (typeof window !== "undefined" && typeof requestAnimationFrame === "function") {
    syncCanvasSize();
    rafId = requestAnimationFrame(tick);
  }

  return {
    setTargetStats(_stats: Stats): void {
      // Deprecated dummy survival orbs removed in v2.0; preserved as harmless no-op.
    },

    setPackSeam(
      seamCenterX: number,
      seamY: number,
      seamWidth: number,
      progress01: number,
      rarity: HoloRarity
    ): void {
      seamState = {
        x: toStageX(seamCenterX),
        y: toStageY(seamY),
        w: seamWidth,
        progress: Math.max(0, Math.min(1, progress01)),
        rarity,
      };
    },

    clearPackSeam(): void {
      seamState = null;
    },

    burstAt(x: number, y: number, rarity: HoloRarity, count = 64): void {
      seamState = null;
      spawnBurstParticles(toStageX(x), toStageY(y), rarity, count);
    },

    impact(opts: ClashImpactOptions): void {
      syncCanvasSize();
      const safeTier: ClashImpactTier =
        opts.tier === 4 ? 4 : opts.tier === 3 ? 3 : opts.tier === 2 ? 2 : 1;
      const isFinisher = Boolean(opts.isFinisher);
      const accentColor = resolveImpactAccentColor(opts);
      const secondaryColor =
        isFinisher || opts.stampChar === "\u65a9" ? "#e2c280" : "#c9a45c";
      const reduced = isReducedMotion();

      const rawX = toStageX(opts.x);
      const rawY = toStageY(opts.y);
      const ix = Math.max(40, Math.min(width - 40, rawX));
      const iy = Math.max(40, Math.min(height - 40, rawY));

      if (opts.stampChar) {
        const baseSize = Math.max(
          132,
          Math.min(
            248,
            Math.round(Math.min(width, height) * (isFinisher ? 0.32 : 0.27))
          )
        );
        const pad = baseSize * 0.62;
        const sx = Math.max(pad, Math.min(width - pad, ix));
        const sy = Math.max(pad, Math.min(height - pad, iy));

        // Replace prior lingering stamp so rapid clashes never overlap muddily
        decreeStamps.length = 0;
        decreeStamps.push({
          x: sx,
          y: sy,
          char: opts.stampChar,
          accentColor,
          secondaryColor,
          baseSize,
          age: 0,
          holdFrames: isFinisher ? 32 : 25,
          totalFrames: isFinisher ? 50 : 40,
          reducedMotion: reduced,
        });
      }

      if (reduced) {
        flashes.push({
          cx: ix,
          cy: iy,
          coreColor: accentColor,
          edgeColor: "rgba(0,0,0,0)",
          alpha: 0.2,
          decay: 0.04,
          radiusScale: 0.35,
        });
        return;
      }

      // 1. Uncapped contact-frame white-gold ignition flash + warm accent bloom
      const contactAlpha = isFinisher
        ? 0.96
        : safeTier === 4
          ? 0.9
          : safeTier === 3
            ? 0.76
            : safeTier === 2
              ? 0.6
              : 0.44;
      flashes.push(
        {
          cx: ix,
          cy: iy,
          coreColor: "#f3ead6",
          edgeColor: accentColor,
          alpha: contactAlpha,
          decay: 0.095,
          radiusScale: 0.44 + safeTier * 0.06,
        },
        {
          cx: ix,
          cy: iy,
          coreColor: accentColor,
          edgeColor: secondaryColor,
          alpha: Math.min(0.72, contactAlpha * 0.68),
          decay: 0.032,
          radiusScale: 0.58 + safeTier * 0.05,
        }
      );

      // 2. Uncapped heavy shockwave rings
      rings.push(
        {
          x: ix,
          y: iy,
          r: 14,
          maxR: 185 + safeTier * 82 + (isFinisher ? 95 : 0),
          growRate: 0.2,
          color: "#f3ead6",
          alpha: Math.min(0.95, 0.56 + safeTier * 0.09),
          alphaCap: 1,
          decay: 0.034,
          lineWidth: 2.0 + safeTier * 0.75,
        },
        {
          x: ix,
          y: iy,
          r: 6,
          maxR: 120 + safeTier * 62,
          growRate: 0.16,
          color: accentColor,
          alpha: Math.min(0.88, 0.48 + safeTier * 0.09),
          alphaCap: 1,
          decay: 0.026,
          lineWidth: 1.5 + safeTier * 0.5,
        }
      );

      // 3. Centripetal / radial speed lines (向心速度线)
      const lineCount = 14 + safeTier * 6 + (isFinisher ? 8 : 0);
      for (let i = 0; i < lineCount; i++) {
        const angle =
          (Math.PI * 2 * i) / lineCount + (Math.random() - 0.5) * 0.16;
        const innerR = 26 + Math.random() * 34;
        const streakLen = 78 + safeTier * 42 + Math.random() * 68;
        speedLines.push({
          cx: ix,
          cy: iy,
          angle,
          innerR,
          outerR: innerR + streakLen,
          velocityR: 7.5 + safeTier * 2.8,
          halfWidth: 1.4 + (i % 3 === 0 ? 1.5 : 0.7) + safeTier * 0.3,
          color:
            i % 3 === 0
              ? "#f3ead6"
              : i % 3 === 1
                ? accentColor
                : "#e2c280",
          alpha: Math.min(0.94, 0.55 + safeTier * 0.09),
          decay: 0.048,
        });
      }

      // 4. Silicon-wafer radial fracture cracks (晶圆放射裂纹)
      spawnWaferFractures(ix, iy, safeTier, accentColor, isFinisher);

      // 5. Diagonal 14px finisher screen-cleave split (斜切 14px 终结裂屏)
      if (isFinisher) {
        finisherCleaves.push({
          cx: ix,
          cy: iy,
          angle: -0.33, // -19deg razor diagonal cleave
          splitMaxPx: 14,
          accentColor: "#d84b3e",
          age: 0,
          totalFrames: 30,
        });
      }

      // 6. Lithography gold & cinnabar foil shards
      const sparkCount = 16 + safeTier * 11 + (isFinisher ? 18 : 0);
      const sparkPalette = [accentColor, "#e2c280", "#f3ead6", secondaryColor];
      for (let i = 0; i < sparkCount; i++) {
        const angle =
          (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.32;
        const speed = 3.2 + Math.random() * (6.5 + safeTier * 2.4);
        sparks.push({
          x: ix,
          y: iy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.6,
          size: 2.2 + Math.random() * (2.6 + safeTier * 0.55),
          color: sparkPalette[i % sparkPalette.length] ?? "#e2c280",
          alpha: 0.9,
          decay: 0.018 + Math.random() * 0.016,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.28,
          foilShard: i % 4 !== 0,
        });
      }
    },

    shakeStage(intensity: ShakeIntensity = "medium"): void {
      if (isReducedMotion()) return;
      const target = resolveShakeTarget();
      if (!target || typeof target.animate !== "function") return;

      const { amp, rot, dur } = resolveShakeSpec(intensity);

      try {
        target.animate(
          [
            { transform: "translate3d(0, 0, 0) rotate(0deg)" },
            {
              transform: `translate3d(${-amp}px, ${Math.round(amp * 0.58)}px, 0) rotate(${-rot}deg)`,
            },
            {
              transform: `translate3d(${Math.round(amp * 0.84)}px, ${-Math.round(amp * 0.54)}px, 0) rotate(${(rot * 0.8).toFixed(2)}deg)`,
            },
            {
              transform: `translate3d(${-Math.round(amp * 0.52)}px, ${Math.round(amp * 0.36)}px, 0) rotate(${(-rot * 0.45).toFixed(2)}deg)`,
            },
            {
              transform: `translate3d(${Math.round(amp * 0.25)}px, ${-Math.round(amp * 0.2)}px, 0) rotate(${(rot * 0.2).toFixed(2)}deg)`,
            },
            { transform: "translate3d(0, 0, 0) rotate(0deg)" },
          ],
          {
            duration: dur,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          }
        );
      } catch {
        // Safe fallback if Web Animations API unavailable
      }
    },

    flashStage(rarity: HoloRarity, alpha = 0.34): void {
      syncCanvasSize();
      const palette = RARITY_PALETTES[rarity];
      const clampedAlpha = isReducedMotion()
        ? Math.min(0.14, alpha * 0.4)
        : Math.max(0.06, Math.min(0.32, alpha * 0.68));

      flashes.push({
        cx: null,
        cy: null,
        coreColor: palette[0] ?? "#e2c280",
        edgeColor: palette[1] ?? palette[0] ?? "#7fd1c1",
        alpha: clampedAlpha,
        decay: isReducedMotion() ? 0.04 : 0.024,
        radiusScale: 0.62,
      });

      if (!isReducedMotion()) {
        const cx = width * 0.5;
        const cy = height * 0.45;
        rings.push(
          {
            x: cx,
            y: cy,
            r: 22,
            maxR: Math.max(width, height) * 0.44,
            growRate: 0.14,
            color: palette[0] ?? "#c9a45c",
            alpha: Math.min(0.3, clampedAlpha * 0.9),
            alphaCap: 0.34,
            decay: 0.014,
            lineWidth: rarity === "legendary" ? 1.6 : 1.25,
          },
          {
            x: cx,
            y: cy,
            r: 6,
            maxR: Math.max(width, height) * 0.29,
            growRate: 0.14,
            color: palette[3] ?? "#7fd1c1",
            alpha: Math.min(0.22, clampedAlpha * 0.72),
            alphaCap: 0.34,
            decay: 0.014,
            lineWidth: 1.0,
          }
        );
      }
    },

    launchComboOrb(
      fromEl: Element,
      toEl: Element,
      rarity: HoloRarity,
      onArrive?: () => void,
      customColor?: string
    ): void {
      const f = fromEl.getBoundingClientRect();
      const t = toEl.getBoundingClientRect();
      if (f.width <= 0 || t.width <= 0 || isReducedMotion()) {
        onArrive?.();
        return;
      }
      const sx = toStageX(f.left + f.width / 2);
      const sy = toStageY(f.top + f.height * 0.28);
      const tx = toStageX(t.left + t.width / 2);
      const ty = toStageY(t.top + t.height / 2);
      const cx = (sx + tx) * 0.5 + (sx < width * 0.5 ? -48 : 48);
      const cy = Math.min(sy, ty) - 42;
      const palette = RARITY_PALETTES[rarity];

      comets.push({
        sx,
        sy,
        cx,
        cy,
        tx,
        ty,
        t: 0,
        speed: 0.088,
        color: customColor ?? palette[0] ?? "#e2c280",
        onArrive,
      });
    },

    dispose(): void {
      disposed = true;
      if (rafId && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
    },
  };
}
