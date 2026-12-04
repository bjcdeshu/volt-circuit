/**
 * Zero-dependency procedural Web Audio hardware & specialty-paper synthesizer
 * for VOLT CIRCUIT ("Tactile Cyber-Deck" aesthetic).
 *
 * Platform guarantees (WebAudio API `audio.webAudio`):
 * - Zero external `.mp3`/`.wav` assets; 100% native Web Audio synthesis.
 * - Lazy context initialization: never blocks first render, never throws when
 *   `AudioContext` is absent (headless tests / restricted environments) or
 *   suspended prior to a user gesture.
 * - Automatically mutes & suspends output when `document.visibilityState === "hidden"`
 *   and restores output when visible again (unless muted by the user).
 */

export type AudioRarity = "common" | "rare" | "phantom" | "legendary";
export type TrickClashKind = "unplug" | "borrow" | "shield";
export type ScoreSlamTier = 1 | 2 | 3;
export type AssistPillar = "berserk" | "drama" | "hoarder" | "guardian";
export type ClashImpactTier = 1 | 2 | 3 | 4;
export type ClashVerdict = "counter" | "star" | "standoff" | "sudden_death";

export interface TactileAudioEngine {
  unlock(): Promise<void>;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  playMicroSwitch(): void;
  playCardSlide(side: "left" | "right"): void;
  playSlotTrigger(slotIndex: number, multFactor: number): void;
  playResonance(tagCount: number): void;
  playStageClear(newStage: number): void;
  playAscension(): void;
  playCrash(): void;
  playPackTear(progress01?: number): void;
  playPackBurst(rarity: "common" | "rare" | "phantom" | "legendary"): void;
  playHoloFlip(rarity: "common" | "rare" | "phantom" | "legendary"): void;
  playPackSpin(velocity?: number): void;
  playEdgePeek(rarity: "common" | "rare" | "phantom" | "legendary"): void;
  playStarUpgrade(newStar: 2 | 3): void;
  playTrickClash(kind: "unplug" | "borrow" | "shield"): void;
  playScoreSlam(totalGain: number, comboCount?: number): void;
  playHeroSpotlight(rarity: "common" | "rare" | "phantom" | "legendary"): void;
  playBossEntry(): void;
  playMatchFound(): void;
  playCountdownTick(urgent?: boolean): void;
  playOpponentLocked(): void;
  playEmotePop(): void;
  playStrikeSlash(boosted?: boolean): void;
  playDodgeParry(autoShield?: boolean): void;
  playPeachHeal(): void;
  playEspressoBoost(): void;
  playWardShatter(): void;
  playAssistSkill(pillar?: "berserk" | "drama" | "hoarder" | "guardian"): void;
  playClashCharge(roundNumber: number): void;
  playClashImpact(
    tier: 1 | 2 | 3 | 4,
    verdict: "counter" | "star" | "standoff" | "sudden_death"
  ): void;
  playAllInHorn(): void;
  dispose(): void;
}

export type AudioController = TactileAudioEngine;

export interface VisibilityDocLike {
  readonly visibilityState?: DocumentVisibilityState | string;
  addEventListener(type: "visibilitychange", listener: () => void): void;
  removeEventListener(type: "visibilitychange", listener: () => void): void;
}

export interface TactileAudioOptions {
  /** Optional custom factory (primarily for deterministic unit testing). */
  createContext?: (() => AudioContext | null) | null;
  /** Optional document target override for visibility lifecycle testing. */
  visibilityDoc?: VisibilityDocLike | null;
  /** Initial user mute preference. Defaults to `false`. */
  initialMuted?: boolean;
  /** Optional monotonic clock in ms for deterministic throttle testing. */
  nowMs?: () => number;
}

/**
 * D Major 9 / Lydian hardware module chain scale (D4, E4, F#4, A4, C#5, D5).
 * Slots 0..4 step cleanly up indices 0..4; amplifier triggers (`multFactor >= 1.14`)
 * step up +1 scale degree (landing up to D5 587.33 Hz) so boosts stay strictly in key.
 */
export const SLOT_SCALE_HZ: readonly number[] = [
  293.66, // D4
  329.63, // E4
  369.99, // F#4
  440.0, // A4
  554.37, // C#5
  587.33, // D5
];

export const MASTER_GAIN_LEVEL = 0.88;
export const SLOT_BOOST_THRESHOLD = 1.14;
export const BOSS_HORN_NOTES_HZ: readonly [number, number, number] = [
  73.42, // D2
  110.0, // A2
  174.61, // F3
];
const MIN_EXP_GAIN = 0.0001;
const NOISE_DURATION_SEC = 0.55;
const MAX_SUSPENDED_SCHEDULED = 2;

/** Minimum interval (ms) between consecutive `playPackTear` grains during 60fps pointer drags. */
export const PACK_TEAR_THROTTLE_MS = 42;
/** Minimum interval (ms) between consecutive `playPackSpin` grains during 3D pack spinning. */
export const PACK_SPIN_THROTTLE_MS = 55;
/** Minimum interval (ms) between consecutive `playEdgePeek` swells during stack slow-peeling. */
export const EDGE_PEEK_THROTTLE_MS = 80;

export interface SlotTriggerParams {
  clampedSlot: number;
  baseFrequency: number;
  frequency: number;
  isBoosted: boolean;
  peakGain: number;
  shimmerGain: number;
  subStartHz: number;
  subEndHz: number;
  subGain: number;
  coinPrimaryHz: number;
  coinHarmonicHz: number;
  coinGain: number;
  filterCutoffHz: number;
  relayFreqHz: number;
  pan: number;
  durationSec: number;
}

export interface CardSlideParams {
  side: "left" | "right";
  startCutoffHz: number;
  peakCutoffHz: number;
  endCutoffHz: number;
  bodyStartHz: number;
  bodyEndHz: number;
  slapGain: number;
  pan: number;
  durationSec: number;
  peakGain: number;
}

export interface ResonanceParams {
  clampedCount: number;
  frequencies: number[];
  peakFilterHz: number;
  durationSec: number;
  voiceGain: number;
}

const EXTENDED_SLOT_SCALE_HZ: readonly number[] = [
  293.66, // D4 (slot 0)
  329.63, // E4 (slot 1)
  369.99, // F#4 (slot 2)
  440.0, // A4 (slot 3)
  554.37, // C#5 (slot 4)
  587.33, // D5 (slot 5 / boosted slot 4)
  659.25, // E5 (slot 6)
  739.99, // F#5 (slot 7)
  880.0, // A5 (slot 8)
  1108.73, // C#6 (slot 9)
  1174.66, // D6 (cap)
];

/**
 * Pure pitch & synthesis parameter calculation for sequential combo / Dao-Heart pip shatters.
 * Escalates pitch, 808 sub-bass punch, and coin sparkle strictly upward across indices `0..9`,
 * stepping +1 scale degree when `multFactor >= 1.14`.
 */
export function computeSlotTriggerParams(
  slotIndex: number,
  multFactor: number
): SlotTriggerParams {
  const safeSlot = Number.isFinite(slotIndex)
    ? Math.max(0, Math.floor(slotIndex))
    : 0;
  const safeMult = Number.isFinite(multFactor) ? multFactor : 1;
  const isBoosted = safeMult >= SLOT_BOOST_THRESHOLD;

  const extLen = EXTENDED_SLOT_SCALE_HZ.length;
  const baseIdx = Math.min(safeSlot, extLen - 2);
  const baseScaleNote = EXTENDED_SLOT_SCALE_HZ[baseIdx] ?? 293.66;
  const boostedScaleNote =
    EXTENDED_SLOT_SCALE_HZ[Math.min(baseIdx + 1, extLen - 1)] ?? 1174.66;

  const baseFrequency = Math.min(1320, Number(baseScaleNote.toFixed(2)));
  const frequency = Math.min(
    1480,
    Number((isBoosted ? boostedScaleNote : baseScaleNote).toFixed(2))
  );

  const slotStep = Math.min(safeSlot, 4);
  const extraIntensity = isBoosted ? Math.min(1, (safeMult - SLOT_BOOST_THRESHOLD) / 0.28) : 0;
  const peakGain = Number(
    (
      (isBoosted ? 0.155 + extraIntensity * 0.04 : 0.125) +
      slotStep * 0.008
    ).toFixed(4)
  );
  const shimmerGain = Number(
    (
      (isBoosted ? 0.048 + extraIntensity * 0.028 : 0.022) +
      slotStep * 0.006
    ).toFixed(4)
  );

  // Tactile 808 sub-bass thump (62Hz -> 36Hz, stepping slightly tighter down the chain)
  const subStartHz = 62 + slotStep * 4;
  const subEndHz = 36 + slotStep * 2;
  const subGain = Number((isBoosted ? 0.185 + extraIntensity * 0.03 : 0.145).toFixed(4));

  // Crisp metallic coin/bell sparkle (2400Hz + 3600Hz escalating across slots 0->3)
  const coinPrimaryHz = 2400 + slotStep * 210;
  const coinHarmonicHz = 3600 + slotStep * 315;
  const coinGain = Number(
    ((isBoosted ? 0.052 + extraIntensity * 0.022 : 0.026) + slotStep * 0.006).toFixed(4)
  );

  const filterCutoffHz = Math.round(
    (isBoosted ? 3600 + extraIntensity * 750 : 2750) + slotStep * 160
  );
  const relayFreqHz = Math.round(2950 + slotStep * 210);

  // Map slots across stereo field (-0.36 .. +0.36)
  const pan = Number(((slotStep - 2) * 0.18).toFixed(2));
  const durationSec = isBoosted ? 0.245 : 0.205;

  return {
    clampedSlot: safeSlot,
    baseFrequency,
    frequency,
    isBoosted,
    peakGain,
    shimmerGain,
    subStartHz,
    subEndHz,
    subGain,
    coinPrimaryHz,
    coinHarmonicHz,
    coinGain,
    filterCutoffHz,
    relayFreqHz,
    pan,
    durationSec,
  };
}

/**
 * Pure synthesis parameter calculation for meaty velvet-table card-slap + air whoosh.
 */
export function computeCardSlideParams(side: "left" | "right"): CardSlideParams {
  if (side === "left") {
    return {
      side: "left",
      startCutoffHz: 440,
      peakCutoffHz: 1580,
      endCutoffHz: 420,
      bodyStartHz: 168,
      bodyEndHz: 48,
      slapGain: 0.142,
      pan: -0.26,
      durationSec: 0.112,
      peakGain: 0.132,
    };
  }
  return {
    side: "right",
    startCutoffHz: 640,
    peakCutoffHz: 2240,
    endCutoffHz: 610,
    bodyStartHz: 188,
    bodyEndHz: 54,
    slapGain: 0.148,
    pan: 0.26,
    durationSec: 0.112,
    peakGain: 0.138,
  };
}

/**
 * Pure chord & filter parameter calculation for tag synergy resonance swell (~260ms).
 */
export function computeResonanceParams(tagCount: number): ResonanceParams {
  const safeCount = Number.isFinite(tagCount)
    ? Math.min(5, Math.max(2, Math.floor(tagCount)))
    : 2;

  let frequencies: number[];
  if (safeCount <= 2) {
    // Warm analog duo (D4 + A4 open fifth)
    frequencies = [293.66, 440.0];
  } else if (safeCount === 3) {
    // Warm D Major triad (D4 + F#4 + A4)
    frequencies = [293.66, 369.99, 440.0];
  } else {
    // Rich D Major 9 four-voice chord (D4 + F#4 + A4 + E5)
    frequencies = [293.66, 369.99, 440.0, 659.25];
  }

  const voiceGain = Number((0.145 / Math.sqrt(frequencies.length)).toFixed(4));
  const peakFilterHz = 1750 + safeCount * 240;

  return {
    clampedCount: safeCount,
    frequencies,
    peakFilterHz,
    durationSec: 0.265,
    voiceGain,
  };
}

/**
 * Pure 3-note ascending hardware confirmation chime notes for stage breakthroughs.
 */
export function computeStageClearNotes(newStage: number): [number, number, number] {
  const stage = Number.isFinite(newStage)
    ? Math.min(4, Math.max(1, Math.floor(newStage)))
    : 1;

  switch (stage) {
    case 1:
      return [329.63, 440.0, 587.33]; // E4 -> A4 -> D5
    case 2:
      return [369.99, 493.88, 659.25]; // F#4 -> B4 -> E5
    case 3:
      return [440.0, 554.37, 739.99]; // A4 -> C#5 -> F#5
    default:
      return [493.88, 659.25, 880.0]; // B4 -> E5 -> A5
  }
}

/**
 * Pure 6-note D Major 9 / Lydian harmonic arpeggio for VOLT CIRCUIT (~900ms).
 */
export function computeAscensionNotes(): readonly number[] {
  return [293.66, 369.99, 440.0, 554.37, 659.25, 880.0];
}

export interface PackTearParams {
  progress: number;
  zipperStartHz: number;
  zipperEndHz: number;
  crinkleHighpassHz: number;
  plasmaSizzleHz: number;
  plasmaGain: number;
  tensionToneHz: number;
  pan: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for metallic booster pack foil strip tearing (`0..1`).
 * Sweeps resonant zipper foil band-pass upward across `1.2kHz -> 4.8kHz`, adds high-voltage
 * plasma sizzling as `progress -> 1`, and pans left -> right.
 */
export function computePackTearParams(progress01 = 0.5): PackTearParams {
  const progress = Number.isFinite(progress01)
    ? Math.min(1, Math.max(0, progress01))
    : 0.5;

  const zipperCenterHz = 1200 + progress * 3600; // 1200 Hz -> 4800 Hz
  const zipperStartHz = Math.round(Math.max(1100, zipperCenterHz * 0.92));
  const zipperEndHz = Math.round(Math.min(5400, zipperCenterHz * 1.16));
  const crinkleHighpassHz = Math.round(2500 + progress * 1650);
  const plasmaSizzleHz = Math.round(3700 + progress * 2700);
  const plasmaGain = Number((0.018 + Math.pow(progress, 1.35) * 0.068).toFixed(4));
  const tensionToneHz = Math.round(680 + progress * 980);
  const pan = Number((-0.34 + progress * 0.68).toFixed(3));
  const peakGain = Number((0.104 + progress * 0.058).toFixed(4));

  return {
    progress,
    zipperStartHz,
    zipperEndHz,
    crinkleHighpassHz,
    plasmaSizzleHz,
    plasmaGain,
    tensionToneHz,
    pan,
    peakGain,
    durationSec: 0.044,
  };
}

export interface PackBurstParams {
  rarity: AudioRarity;
  sealStartHz: number;
  sealEndHz: number;
  sealGain: number;
  subDropDurSec: number;
  arpeggioNotes: readonly number[];
  prismChordNotes: readonly number[];
  staggerSec: number;
  totalDurationSec: number;
  hasShimmer: boolean;
}

/**
 * Pure parameter calculation for cinematic sub-drop (`95Hz -> 30Hz`) + cascading PTCGP rarity fountain.
 */
export function computePackBurstParams(rarity: AudioRarity): PackBurstParams {
  switch (rarity) {
    case "common":
      return {
        rarity: "common",
        sealStartHz: 95,
        sealEndHz: 34,
        sealGain: 0.175,
        subDropDurSec: 0.21,
        arpeggioNotes: [587.33, 739.99, 880.0], // Bright silver 3-note chime (D5-F#5-A5)
        prismChordNotes: [293.66],
        staggerSec: 0.05,
        totalDurationSec: 0.42,
        hasShimmer: false,
      };
    case "rare":
      return {
        rarity: "rare",
        sealStartHz: 95,
        sealEndHz: 32,
        sealGain: 0.205,
        subDropDurSec: 0.25,
        arpeggioNotes: [440.0, 587.33, 739.99, 1108.73], // Cyan-violet 4-note rising shimmer
        prismChordNotes: [293.66, 440.0],
        staggerSec: 0.048,
        totalDurationSec: 0.56,
        hasShimmer: true,
      };
    case "phantom":
      return {
        rarity: "phantom",
        sealStartHz: 95,
        sealEndHz: 30,
        sealGain: 0.235,
        subDropDurSec: 0.3,
        // Exact D5 - F#5 - A5 - C#6 - D6 sparkling golden bell cascade
        arpeggioNotes: [587.33, 739.99, 880.0, 1108.73, 1174.66],
        prismChordNotes: [146.83, 293.66, 440.0, 659.25],
        staggerSec: 0.046,
        totalDurationSec: 0.78,
        hasShimmer: true,
      };
    case "legendary":
    default:
      return {
        rarity: "legendary",
        sealStartHz: 95,
        sealEndHz: 30,
        sealGain: 0.265,
        subDropDurSec: 0.36,
        // Crown-Rare high crystal Lydian glissando (D5 -> E5 -> F#5 -> G#5 -> A5 -> C#6 -> D6 -> F#6)
        arpeggioNotes: [587.33, 659.25, 739.99, 830.61, 880.0, 1108.73, 1174.66, 1479.98],
        // Radiant black-gold D Lydian prism chord (D3 - D4 - A4 - E5 - G#5 - C#6)
        prismChordNotes: [146.83, 293.66, 440.0, 659.25, 830.61, 1108.73],
        staggerSec: 0.038,
        totalDurationSec: 1.02,
        hasShimmer: true,
      };
  }
}

export interface HoloFlipParams {
  rarity: AudioRarity;
  sheenFreqHz: number;
  overtoneFreqHz: number;
  overtoneGain: number;
  filterCutoffHz: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for silky card-stock snap + holographic sheen ping on flip/zoom.
 */
export function computeHoloFlipParams(rarity: AudioRarity): HoloFlipParams {
  switch (rarity) {
    case "common":
      return {
        rarity: "common",
        sheenFreqHz: 880.0,
        overtoneFreqHz: 1320.0,
        overtoneGain: 0.013,
        filterCutoffHz: 2850,
        durationSec: 0.15,
      };
    case "rare":
      return {
        rarity: "rare",
        sheenFreqHz: 987.77,
        overtoneFreqHz: 1481.65,
        overtoneGain: 0.021,
        filterCutoffHz: 3550,
        durationSec: 0.175,
      };
    case "phantom":
      return {
        rarity: "phantom",
        sheenFreqHz: 1108.73,
        overtoneFreqHz: 2217.46,
        overtoneGain: 0.029,
        filterCutoffHz: 4350,
        durationSec: 0.205,
      };
    case "legendary":
    default:
      return {
        rarity: "legendary",
        sheenFreqHz: 1174.66,
        overtoneFreqHz: 2349.32,
        overtoneGain: 0.038,
        filterCutoffHz: 5200,
        durationSec: 0.24,
      };
  }
}

export interface PackSpinParams {
  velocity: number;
  whooshStartHz: number;
  whooshPeakHz: number;
  sheenBpHz: number;
  sheenToneHz: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for 3D WebGL Mylar booster pack spinning (`0..1` velocity).
 */
export function computePackSpinParams(velocity = 0.5): PackSpinParams {
  const raw = Number.isFinite(velocity) ? Math.abs(velocity) : 0.5;
  const clamped = Math.min(1, Math.max(0.05, raw));
  return {
    velocity: Number(clamped.toFixed(3)),
    whooshStartHz: Math.round(380 + clamped * 320),
    whooshPeakHz: Math.round(920 + clamped * 1480),
    sheenBpHz: Math.round(2750 + clamped * 1650),
    sheenToneHz: Math.round(860 + clamped * 540),
    peakGain: Number((0.028 + clamped * 0.046).toFixed(4)),
    durationSec: Number((0.056 + clamped * 0.022).toFixed(4)),
  };
}

export interface EdgePeekParams {
  rarity: AudioRarity;
  brushPeakHz: number;
  harmonicNotes: readonly number[];
  subOctaveHz: number | null;
  peakGain: number;
  durationSec: number;
  hasCrystalShimmer: boolean;
}

/**
 * Pure parameter calculation for stack slow-peel edge-peek tension ("搓牌咪边蓄力音").
 */
export function computeEdgePeekParams(rarity: AudioRarity): EdgePeekParams {
  switch (rarity) {
    case "common":
      return {
        rarity: "common",
        brushPeakHz: 1180,
        harmonicNotes: [587.33],
        subOctaveHz: null,
        peakGain: 0.048,
        durationSec: 0.125,
        hasCrystalShimmer: false,
      };
    case "rare":
      return {
        rarity: "rare",
        brushPeakHz: 1620,
        harmonicNotes: [440.0, 659.25], // Electric cyan-blue fifth hum
        subOctaveHz: null,
        peakGain: 0.064,
        durationSec: 0.195,
        hasCrystalShimmer: false,
      };
    case "phantom":
      return {
        rarity: "phantom",
        brushPeakHz: 2150,
        harmonicNotes: [587.33, 739.99, 880.0], // Shimmering golden SSR triad swell
        subOctaveHz: null,
        peakGain: 0.082,
        durationSec: 0.275,
        hasCrystalShimmer: true,
      };
    case "legendary":
    default:
      return {
        rarity: "legendary",
        brushPeakHz: 2800,
        // Spine-tingling Lydian #11 high crystal tension cluster
        harmonicNotes: [739.99, 830.61, 1108.73, 1174.66],
        subOctaveHz: 73.42, // Deep D2 sub-octave thrum
        peakGain: 0.104,
        durationSec: 0.36,
        hasCrystalShimmer: true,
      };
  }
}

export interface StarUpgradeParams {
  star: 2 | 3;
  anvilFreqHz: number;
  bloomNotes: readonly number[];
  staggerSec: number;
  totalDurationSec: number;
  peakGain: number;
}

/**
 * Pure parameter calculation for 2-star / 3-star duplicate Fellow Card forge fusion.
 */
export function computeStarUpgradeParams(newStar: 2 | 3): StarUpgradeParams {
  const star: 2 | 3 = newStar >= 3 ? 3 : 2;
  if (star === 2) {
    return {
      star: 2,
      anvilFreqHz: 1318.51, // E6 metallic forge ting
      bloomNotes: [440.0, 587.33, 880.0, 1174.66], // A4 -> D5 -> A5 -> D6 octave bloom
      staggerSec: 0.046,
      totalDurationSec: 0.46,
      peakGain: 0.105,
    };
  }
  return {
    star: 3,
    anvilFreqHz: 1567.98, // G6 sovereign forge ring
    bloomNotes: [293.66, 440.0, 587.33, 739.99, 1174.66, 1760.0], // Radiant 2-octave sovereign bloom
    staggerSec: 0.044,
    totalDurationSec: 0.72,
    peakGain: 0.125,
  };
}

export interface TrickClashParams {
  kind: TrickClashKind;
  primaryNotesHz: readonly number[];
  durationSec: number;
  peakGain: number;
}

/**
 * Pure parameter calculation for PvP tactical trick clashes ("拔他网线" / "开源借鉴" / "始皇护体").
 */
export function computeTrickClashParams(kind: TrickClashKind): TrickClashParams {
  switch (kind) {
    case "unplug":
      return {
        kind: "unplug",
        primaryNotesHz: [780, 68], // Descending power-cut zap
        durationSec: 0.24,
        peakGain: 0.125,
      };
    case "borrow":
      return {
        kind: "borrow",
        primaryNotesHz: [369.99, 554.37, 739.99], // Exact F#4 -> C#5 -> F#5 magnetic yoink
        durationSec: 0.28,
        peakGain: 0.115,
      };
    case "shield":
    default:
      return {
        kind: "shield",
        primaryNotesHz: [146.83, 220.0, 587.33, 880.0, 1479.98], // Golden bell-gong parry + bright ring
        durationSec: 0.52,
        peakGain: 0.135,
      };
  }
}

export interface ScoreSlamParams {
  tier: ScoreSlamTier;
  totalGain: number;
  comboCount: number;
  subStartHz: number;
  subEndHz: number;
  subGain: number;
  chordNotesHz: readonly number[];
  coinFreqsHz: readonly number[];
  durationSec: number;
}

/**
 * Pure parameter calculation for end-of-turn score payoff slam across 3 dopamine tiers:
 * - Tier 1: `totalGain < 65` and `comboCount < 3`
 * - Tier 2: `65 <= totalGain < 125` and `comboCount < 3`
 * - Tier 3: `totalGain >= 125` or `comboCount >= 3`
 */
export function computeScoreSlamParams(
  totalGain: number,
  comboCount = 0
): ScoreSlamParams {
  const safeGain = Number.isFinite(totalGain) ? Math.max(0, totalGain) : 0;
  const safeCombo = Number.isFinite(comboCount)
    ? Math.max(0, Math.floor(comboCount))
    : 0;

  let tier: ScoreSlamTier = 1;
  if (safeGain >= 125 || safeCombo >= 3) {
    tier = 3;
  } else if (safeGain >= 65) {
    tier = 2;
  }

  if (tier === 1) {
    return {
      tier: 1,
      totalGain: safeGain,
      comboCount: safeCombo,
      subStartHz: 84,
      subEndHz: 36,
      subGain: 0.155,
      chordNotesHz: [293.66, 440.0, 587.33], // D4 - A4 - D5
      coinFreqsHz: [2637.02],
      durationSec: 0.3,
    };
  }

  if (tier === 2) {
    return {
      tier: 2,
      totalGain: safeGain,
      comboCount: safeCombo,
      subStartHz: 90,
      subEndHz: 34,
      subGain: 0.205,
      chordNotesHz: [293.66, 369.99, 440.0, 659.25], // D Major 9th bloom
      coinFreqsHz: [2637.02, 3520.0],
      durationSec: 0.44,
    };
  }

  return {
    tier: 3,
    totalGain: safeGain,
    comboCount: safeCombo,
    subStartHz: 96,
    subEndHz: 32,
    subGain: 0.255,
    // Grand D3 + D Major 9th brass/chime payoff bloom
    chordNotesHz: [146.83, 293.66, 369.99, 440.0, 554.37, 659.25, 880.0],
    coinFreqsHz: [2349.32, 2959.96, 3520.0],
    durationSec: 0.62,
  };
}

export interface HeroSpotlightParams {
  rarity: AudioRarity;
  hasRisingSwell: boolean;
  swellSec: number;
  chordNotesHz: readonly number[];
  subImpactGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for close-up Hero Pull Spotlight card reveal fanfare.
 */
export function computeHeroSpotlightParams(rarity: AudioRarity): HeroSpotlightParams {
  switch (rarity) {
    case "common":
      return {
        rarity: "common",
        hasRisingSwell: false,
        swellSec: 0,
        chordNotesHz: [587.33, 880.0],
        subImpactGain: 0.12,
        durationSec: 0.32,
      };
    case "rare":
      return {
        rarity: "rare",
        hasRisingSwell: true,
        swellSec: 0.085,
        chordNotesHz: [293.66, 440.0, 554.37, 739.99, 1108.73],
        subImpactGain: 0.175,
        durationSec: 0.56,
      };
    case "phantom":
      return {
        rarity: "phantom",
        hasRisingSwell: true,
        swellSec: 0.11,
        chordNotesHz: [146.83, 293.66, 440.0, 587.33, 739.99, 1174.66],
        subImpactGain: 0.215,
        durationSec: 0.76,
      };
    case "legendary":
    default:
      return {
        rarity: "legendary",
        hasRisingSwell: true,
        swellSec: 0.135,
        chordNotesHz: [146.83, 293.66, 440.0, 659.25, 830.61, 1108.73, 1479.98],
        subImpactGain: 0.255,
        durationSec: 0.94,
      };
  }
}

export interface BossEntryParams {
  hornNotesHz: readonly [number, number, number];
  warDrumStartHz: number;
  warDrumEndHz: number;
  warDrumGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for Turn-5 Stage Boss table-slam war-drum + D2/A2/F3 low brass horn.
 */
export function computeBossEntryParams(): BossEntryParams {
  return {
    hornNotesHz: BOSS_HORN_NOTES_HZ,
    warDrumStartHz: 118,
    warDrumEndHz: 31,
    warDrumGain: 0.255,
    durationSec: 0.68,
  };
}

export interface MatchFoundParams {
  sheathSweepStartHz: number;
  sheathSweepEndHz: number;
  subSwellStartHz: number;
  subSwellEndHz: number;
  subSwellGain: number;
  jadeChimeNotesHz: readonly [number, number, number];
  durationSec: number;
}

/**
 * Pure parameter calculation for live matchmaking / duel room rival connect (~380ms):
 * crisp metallic sword-unsheathe sweep + warm sub-swell + luminous D-Lydian jade chime.
 */
export function computeMatchFoundParams(): MatchFoundParams {
  return {
    sheathSweepStartHz: 1650,
    sheathSweepEndHz: 5200,
    subSwellStartHz: 86,
    subSwellEndHz: 55,
    subSwellGain: 0.165,
    jadeChimeNotesHz: [880.0, 1174.66, 1479.98], // A5 -> D6 + F#6 jade ring
    durationSec: 0.38,
  };
}

export interface CountdownTickParams {
  urgent: boolean;
  primaryTickHz: number;
  secondaryTickHz: number | null;
  secondaryOffsetSec: number;
  heartbeatStartHz: number | null;
  heartbeatEndHz: number | null;
  heartbeatGain: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for PvP turn countdown clock ticks:
 * subtle wooden/mechanical escapement tick normally, escalating to a tight higher-pitched
 * double-pulse + low heartbeat thump when `urgent = true` (final <= 5 seconds).
 */
export function computeCountdownTickParams(urgent = false): CountdownTickParams {
  const isUrgent = Boolean(urgent);
  if (!isUrgent) {
    return {
      urgent: false,
      primaryTickHz: 520,
      secondaryTickHz: null,
      secondaryOffsetSec: 0,
      heartbeatStartHz: null,
      heartbeatEndHz: null,
      heartbeatGain: 0,
      peakGain: 0.076,
      durationSec: 0.062,
    };
  }
  return {
    urgent: true,
    primaryTickHz: 987.77, // B5 tight escapement pulse
    secondaryTickHz: 1174.66, // D6 double-pulse accent
    secondaryOffsetSec: 0.078,
    heartbeatStartHz: 78,
    heartbeatEndHz: 39,
    heartbeatGain: 0.155,
    peakGain: 0.108,
    durationSec: 0.18,
  };
}

export interface OpponentLockedParams {
  snapStartHz: number;
  snapEndHz: number;
  pingNotesHz: readonly [number, number];
  pan: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for live rival blind move lock-in (~160ms):
 * tactical face-down card snap + brief resonant A4/E5 seal ping.
 */
export function computeOpponentLockedParams(): OpponentLockedParams {
  return {
    snapStartHz: 1920,
    snapEndHz: 620,
    pingNotesHz: [440.0, 659.25], // A4 + E5 resonant lock seal
    pan: 0.14,
    peakGain: 0.118,
    durationSec: 0.16,
  };
}

export interface EmotePopParams {
  firstStartHz: number;
  firstEndHz: number;
  secondStartHz: number;
  secondEndHz: number;
  secondOffsetSec: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for playful crisp two-tone bubble pop (~140ms) on live emotes.
 */
export function computeEmotePopParams(): EmotePopParams {
  return {
    firstStartHz: 369.99, // F#4 -> D5 rounded bubble pop
    firstEndHz: 587.33,
    secondStartHz: 587.33, // D5 -> A5 bright cheerful pop
    secondEndHz: 880.0,
    secondOffsetSec: 0.052,
    peakGain: 0.105,
    durationSec: 0.14,
  };
}

export interface StrikeSlashParams {
  boosted: boolean;
  whooshStartHz: number;
  whooshEndHz: number;
  bladeStartHz: number;
  bladeEndHz: number;
  subStartHz: number;
  subEndHz: number;
  subGain: number;
  fieryRingNotesHz: readonly number[];
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for 【留念对线】 cyber-blade slash:
 * sharp blade whoosh + metallic slash transient; `boosted = true` (2-HP crit) adds
 * heavy 808 sub-punch + fiery harmonic ring.
 */
export function computeStrikeSlashParams(boosted = false): StrikeSlashParams {
  const isBoosted = Boolean(boosted);
  if (!isBoosted) {
    return {
      boosted: false,
      whooshStartHz: 2850,
      whooshEndHz: 520,
      bladeStartHz: 880.0,
      bladeEndHz: 196.0,
      subStartHz: 78,
      subEndHz: 38,
      subGain: 0.118,
      fieryRingNotesHz: [],
      peakGain: 0.142,
      durationSec: 0.21,
    };
  }
  return {
    boosted: true,
    whooshStartHz: 3650,
    whooshEndHz: 460,
    bladeStartHz: 1174.66,
    bladeEndHz: 174.61,
    subStartHz: 96,
    subEndHz: 32,
    subGain: 0.238,
    fieryRingNotesHz: [587.33, 880.0, 1479.98], // D5 + A5 + F#6 fiery harmonic ring
    peakGain: 0.192,
    durationSec: 0.36,
  };
}

export interface DodgeParryParams {
  autoShield: boolean;
  parryRingNotesHz: readonly [number, number, number];
  sidestepStartHz: number;
  sidestepPeakHz: number;
  radarPingNotesHz: readonly number[];
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for 【小而美免责】 steel parry + sidestep:
 * crisp E5/B5/F#6 high-carbon steel ring + nimble air sweep; `autoShield = true`
 * (`传家宝防抖盾` / `八阵绿灯`) adds a clean cyber-radar confirmation ping.
 */
export function computeDodgeParryParams(autoShield = false): DodgeParryParams {
  const isAuto = Boolean(autoShield);
  return {
    autoShield: isAuto,
    parryRingNotesHz: [659.25, 987.77, 1479.98], // E5 + B5 + F#6 high-carbon steel ring
    sidestepStartHz: 740,
    sidestepPeakHz: 2450,
    radarPingNotesHz: isAuto ? [880.0, 1318.51] : [], // A5 -> E6 cyber-radar lock ping
    peakGain: isAuto ? 0.142 : 0.126,
    durationSec: isAuto ? 0.31 : 0.225,
  };
}

export interface PeachHealParams {
  chimeNotesHz: readonly [number, number, number, number];
  bubbleFreqsHz: readonly [number, number, number];
  staggerSec: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for 【枸杞保温杯】 soothing tea-bubble + D-Major healing chime
 * (`D4 -> F#4 -> A4 -> D5`).
 */
export function computePeachHealParams(): PeachHealParams {
  return {
    chimeNotesHz: [293.66, 369.99, 440.0, 587.33], // D4 -> F#4 -> A4 -> D5
    bubbleFreqsHz: [392.0, 466.16, 554.37],
    staggerSec: 0.052,
    peakGain: 0.118,
    durationSec: 0.46,
  };
}

export interface EspressoBoostParams {
  iceClinkNotesHz: readonly [number, number, number];
  chargeStartHz: number;
  chargeEndHz: number;
  filterStartHz: number;
  filterPeakHz: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for 【凌晨冰美式】 ice-glass clink + high-voltage synth charge swell.
 */
export function computeEspressoBoostParams(): EspressoBoostParams {
  return {
    iceClinkNotesHz: [2349.32, 3135.96, 4186.01], // Crisp ice-against-glass crystal clinks
    chargeStartHz: 146.83, // D3 -> D5 high-voltage synth swell
    chargeEndHz: 587.33,
    filterStartHz: 480,
    filterPeakHz: 4600,
    peakGain: 0.148,
    durationSec: 0.36,
  };
}

export interface WardShatterParams {
  gongNotesHz: readonly [number, number, number];
  shatterArpeggioHz: readonly number[];
  staggerSec: number;
  subStartHz: number;
  subEndHz: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for 【始皇护体符（始皇稳压）】 sovereign bronze gong + golden shield shatter.
 */
export function computeWardShatterParams(): WardShatterParams {
  return {
    gongNotesHz: [146.83, 220.0, 293.66], // Sovereign D3 + A3 + D4 bronze gong/bell
    shatterArpeggioHz: [587.33, 739.99, 880.0, 1108.73, 1479.98, 1760.0], // Crystalline golden shatter
    staggerSec: 0.028,
    subStartHz: 92,
    subEndHz: 38,
    peakGain: 0.162,
    durationSec: 0.56,
  };
}

export interface AssistSkillParams {
  pillar: AssistPillar;
  chordNotesHz: readonly number[];
  noteOffsetsSec: readonly number[];
  waveform: OscillatorType;
  filterCutoffHz: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for 助战牌手主动技释放音 across all 4 pillars:
 * - `berserk`: fiery power fifth
 * - `drama`: sharp syncopated Lydian sting
 * - `hoarder`: magnetic rising triad
 * - `guardian`: warm emerald jade chord (default)
 */
export function computeAssistSkillParams(pillar: AssistPillar = "guardian"): AssistSkillParams {
  switch (pillar) {
    case "berserk":
      return {
        pillar: "berserk",
        chordNotesHz: [146.83, 220.0, 293.66, 440.0, 739.99], // Fiery D power fifth + F#5 blaze
        noteOffsetsSec: [0, 0.008, 0.016, 0.024, 0.036],
        waveform: "sawtooth",
        filterCutoffHz: 3850,
        peakGain: 0.158,
        durationSec: 0.34,
      };
    case "drama":
      return {
        pillar: "drama",
        chordNotesHz: [369.99, 554.37, 830.61, 1174.66], // Syncopated F#4 -> C#5 -> G#5 -> D6 sting
        noteOffsetsSec: [0, 0.042, 0.112, 0.152],
        waveform: "triangle",
        filterCutoffHz: 4200,
        peakGain: 0.142,
        durationSec: 0.32,
      };
    case "hoarder":
      return {
        pillar: "hoarder",
        chordNotesHz: [440.0, 554.37, 659.25, 880.0], // Magnetic rising A-major triad
        noteOffsetsSec: [0, 0.034, 0.068, 0.102],
        waveform: "triangle",
        filterCutoffHz: 3600,
        peakGain: 0.136,
        durationSec: 0.33,
      };
    case "guardian":
    default:
      return {
        pillar: "guardian",
        chordNotesHz: [293.66, 369.99, 440.0, 659.25, 880.0], // Warm emerald D-Major9 jade chord
        noteOffsetsSec: [0, 0.018, 0.036, 0.054, 0.072],
        waveform: "sine",
        filterCutoffHz: 2950,
        peakGain: 0.138,
        durationSec: 0.38,
      };
  }
}

const CLASH_CHARGE_BASE_HZ: readonly number[] = [
  146.83, // Round 1: D3
  164.81, // Round 2: E3
  185.0, // Round 3: F#3
  220.0, // Round 4: A3
  246.94, // Round 5: B3
  277.18, // Round 6: C#4
  293.66, // Round 7: D4
  329.63, // Round 8: E4 (Sudden Death climax)
];

export interface ClashChargeParams {
  roundNumber: number;
  chargeStartHz: number;
  chargeEndHz: number;
  fifthStartHz: number;
  fifthEndHz: number;
  subPulseHz: number;
  arcBandpassHz: number;
  filterStartHz: number;
  filterPeakHz: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for v2.0 Simultaneous Holo-Unit Clash pre-collision charge
 * (`playClashCharge(roundNumber)`): escalates pitch, tribulation arc bandpass, and tension
 * across Rounds 1..8.
 */
export function computeClashChargeParams(roundNumber = 1): ClashChargeParams {
  const safeRound = Number.isFinite(roundNumber)
    ? Math.min(8, Math.max(1, Math.floor(roundNumber)))
    : 1;
  const idx = safeRound - 1;
  const chargeStartHz = CLASH_CHARGE_BASE_HZ[idx] ?? 146.83;
  const chargeEndHz = Number((chargeStartHz * 1.5).toFixed(2));
  const fifthStartHz = Number((chargeStartHz * 1.498).toFixed(2));
  const fifthEndHz = Number((chargeStartHz * 2.0).toFixed(2));
  const subPulseHz = 54 + idx * 3;
  const arcBandpassHz = 1480 + idx * 280;
  const filterStartHz = 440 + idx * 70;
  const filterPeakHz = 2150 + idx * 370;
  const peakGain = Number((0.108 + idx * 0.008).toFixed(4));
  const durationSec = Number((0.3 + idx * 0.02).toFixed(3));

  return {
    roundNumber: safeRound,
    chargeStartHz,
    chargeEndHz,
    fifthStartHz,
    fifthEndHz,
    subPulseHz,
    arcBandpassHz,
    filterStartHz,
    filterPeakHz,
    peakGain,
    durationSec,
  };
}

export interface ClashImpactParams {
  tier: ClashImpactTier;
  verdict: ClashVerdict;
  subStartHz: number;
  subEndHz: number;
  subGain: number;
  crackCutoffHz: number;
  bladeSweepStartHz: number | null;
  bladeSweepEndHz: number | null;
  chordNotesHz: readonly number[];
  waveform: OscillatorType;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for v2.0 Holo-Unit center-stage heavy collision
 * (`playClashImpact(tier, verdict)`): scales 808 sub-drop & lithography crack across
 * tiers `1..4` and voices distinct tonal signatures for `counter`, `star`, `standoff`,
 * and `sudden_death`.
 */
export function computeClashImpactParams(
  tier: ClashImpactTier = 2,
  verdict: ClashVerdict = "star"
): ClashImpactParams {
  const safeTier: ClashImpactTier =
    tier === 4 ? 4 : tier === 3 ? 3 : tier === 2 ? 2 : 1;
  const safeVerdict: ClashVerdict =
    verdict === "counter" ||
    verdict === "star" ||
    verdict === "standoff" ||
    verdict === "sudden_death"
      ? verdict
      : "star";

  const subStartHz = 74 + safeTier * 11; // 85 / 96 / 107 / 118 Hz
  const subEndHz = 38 - safeTier * 2; // 36 / 34 / 32 / 30 Hz
  const subGain = Number((0.145 + safeTier * 0.042).toFixed(4));
  const crackCutoffHz = 2400 + safeTier * 680;
  const peakGain = Number((0.132 + safeTier * 0.024).toFixed(4));

  switch (safeVerdict) {
    case "counter": {
      // Armor-piercing lithography blade cleave + bright D-Lydian #11 ring
      const counterChords: Record<ClashImpactTier, readonly number[]> = {
        1: [369.99, 554.37, 830.61],
        2: [369.99, 554.37, 830.61, 1108.73],
        3: [293.66, 440.0, 554.37, 830.61, 1174.66],
        4: [146.83, 293.66, 554.37, 830.61, 1174.66, 1479.98],
      };
      return {
        tier: safeTier,
        verdict: "counter",
        subStartHz,
        subEndHz,
        subGain,
        crackCutoffHz: crackCutoffHz + 520,
        bladeSweepStartHz: 1180 + safeTier * 190,
        bladeSweepEndHz: 196,
        chordNotesHz: counterChords[safeTier],
        waveform: "sawtooth",
        peakGain,
        durationSec: Number((0.31 + safeTier * 0.065).toFixed(3)),
      };
    }
    case "standoff": {
      // Twin metallic deadlock clank + coiled thunder-pool rumble
      const standoffChords: Record<ClashImpactTier, readonly number[]> = {
        1: [293.66, 329.63, 440.0],
        2: [146.83, 293.66, 329.63, 440.0],
        3: [146.83, 220.0, 293.66, 329.63, 659.25],
        4: [110.0, 146.83, 220.0, 329.63, 440.0, 659.25],
      };
      return {
        tier: safeTier,
        verdict: "standoff",
        subStartHz: subStartHz - 6,
        subEndHz: 42,
        subGain: Number((subGain * 0.92).toFixed(4)),
        crackCutoffHz,
        bladeSweepStartHz: null,
        bladeSweepEndHz: null,
        chordNotesHz: standoffChords[safeTier],
        waveform: "triangle",
        peakGain: Number((peakGain * 0.94).toFixed(4)),
        durationSec: Number((0.29 + safeTier * 0.055).toFixed(3)),
      };
    }
    case "sudden_death": {
      // Round-8 Heavenly Tribulation judgment cleave + sovereign brass chord
      const sdChords: Record<ClashImpactTier, readonly number[]> = {
        1: [146.83, 220.0, 293.66, 587.33],
        2: [73.42, 146.83, 220.0, 293.66, 587.33],
        3: [73.42, 146.83, 220.0, 369.99, 587.33, 880.0],
        4: [73.42, 110.0, 146.83, 293.66, 440.0, 587.33, 1174.66],
      };
      return {
        tier: safeTier,
        verdict: "sudden_death",
        subStartHz: subStartHz + 10,
        subEndHz: 28,
        subGain: Number((subGain + 0.03).toFixed(4)),
        crackCutoffHz: crackCutoffHz + 760,
        bladeSweepStartHz: 1560 + safeTier * 160,
        bladeSweepEndHz: 146.83,
        chordNotesHz: sdChords[safeTier],
        waveform: "sawtooth",
        peakGain: Number((peakGain + 0.022).toFixed(4)),
        durationSec: Number((0.42 + safeTier * 0.075).toFixed(3)),
      };
    }
    case "star":
    default: {
      // Heavy gilded bronze anvil crush + warm D5/A4 forge power chord
      const starChords: Record<ClashImpactTier, readonly number[]> = {
        1: [293.66, 440.0, 587.33],
        2: [146.83, 293.66, 440.0, 587.33],
        3: [146.83, 293.66, 369.99, 440.0, 587.33, 880.0],
        4: [73.42, 146.83, 293.66, 369.99, 440.0, 587.33, 1174.66],
      };
      return {
        tier: safeTier,
        verdict: "star",
        subStartHz,
        subEndHz,
        subGain,
        crackCutoffHz,
        bladeSweepStartHz: null,
        bladeSweepEndHz: null,
        chordNotesHz: starChords[safeTier],
        waveform: "triangle",
        peakGain,
        durationSec: Number((0.3 + safeTier * 0.062).toFixed(3)),
      };
    }
  }
}

export interface AllInHornParams {
  hornNotesHz: readonly [number, number, number, number];
  glideStartHz: number;
  glideEndHz: number;
  sealChimeHz: readonly [number, number];
  subStartHz: number;
  subEndHz: number;
  subGain: number;
  peakGain: number;
  durationSec: number;
}

/**
 * Pure parameter calculation for 【始皇滤波】 sovereign circuit war-horn
 * (`playAllInHorn()`): deep sovereign D2/A2/D3/F#3 brass horn + capacitor surge
 * octave swell + jade-gold seal lock (~540ms).
 */
export function computeAllInHornParams(): AllInHornParams {
  return {
    hornNotesHz: [73.42, 110.0, 146.83, 185.0],
    glideStartHz: 293.66,
    glideEndHz: 587.33,
    sealChimeHz: [880.0, 1174.66],
    subStartHz: 108,
    subEndHz: 31,
    subGain: 0.245,
    peakGain: 0.178,
    durationSec: 0.54,
  };
}

/**
 * Fills a mono PCM buffer with deterministic synthesized noise:
 * - `"crisp"`: balanced high-detail transient noise for mechanical switches & relays.
 * - `"paper"`: warm Pink/Brownian-blended fiber noise for specialty card stock sweeps.
 */
export function fillNoiseSamples(
  samples: Float32Array,
  flavor: "crisp" | "paper",
  seed = 0x51f4a2b3
): void {
  let state = seed >>> 0 || 0x12345678;
  const nextWhite = (): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) / 0xffffffff) * 2 - 1;
  };

  if (flavor === "crisp") {
    let prev = 0;
    for (let i = 0; i < samples.length; i++) {
      const w = nextWhite();
      // Slight warmth smoothing so mechanical clicks aren't digital-white harsh
      const val = w * 0.78 + prev * 0.22;
      prev = w;
      samples[i] = Math.max(-1, Math.min(1, val * 0.9));
    }
    return;
  }

  // Paul Kellet pink-noise filter + subtle Brownian integration for organic paper texture
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let brown = 0;
  let peak = 0.001;

  for (let i = 0; i < samples.length; i++) {
    const w = nextWhite();
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    const pink = b0 + b1 + b2 + w * 0.1848;
    brown = (brown + 0.035 * w) / 1.035;
    const mixed = pink * 0.22 + brown * 1.35;
    samples[i] = mixed;
    const abs = Math.abs(mixed);
    if (abs > peak) {
      peak = abs;
    }
  }

  const norm = 0.88 / peak;
  for (let i = 0; i < samples.length; i++) {
    samples[i] = (samples[i] ?? 0) * norm;
  }
}

interface AudioContextConstructorLike {
  new (): AudioContext;
}

function resolveDefaultContextFactory(): (() => AudioContext | null) | null {
  const g = globalThis as unknown as {
    AudioContext?: AudioContextConstructorLike;
    webkitAudioContext?: AudioContextConstructorLike;
  };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  if (typeof Ctor !== "function") {
    return null;
  }
  return () => {
    try {
      return new Ctor();
    } catch {
      return null;
    }
  };
}

function resolveDefaultVisibilityDoc(): VisibilityDocLike | null {
  if (typeof document === "undefined" || !document) {
    return null;
  }
  if (
    typeof document.addEventListener !== "function" ||
    typeof document.removeEventListener !== "function"
  ) {
    return null;
  }
  return document;
}

function setParamAt(param: AudioParam | undefined, value: number, time: number): void {
  if (!param) return;
  const safeVal = Number.isFinite(value) ? value : 0;
  const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0;
  try {
    if (typeof param.setValueAtTime === "function") {
      param.setValueAtTime(safeVal, safeTime);
    } else {
      param.value = safeVal;
    }
  } catch {
    try {
      param.value = safeVal;
    } catch {}
  }
}

function linRampAt(param: AudioParam | undefined, value: number, time: number): void {
  if (!param) return;
  const safeVal = Number.isFinite(value) ? value : 0;
  const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0;
  try {
    if (typeof param.linearRampToValueAtTime === "function") {
      param.linearRampToValueAtTime(safeVal, safeTime);
    } else {
      param.value = safeVal;
    }
  } catch {
    try {
      param.value = safeVal;
    } catch {}
  }
}

function expRampAt(param: AudioParam | undefined, value: number, time: number): void {
  if (!param) return;
  const safeVal = Math.max(MIN_EXP_GAIN, Number.isFinite(value) ? value : MIN_EXP_GAIN);
  const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0;
  try {
    if (typeof param.exponentialRampToValueAtTime === "function") {
      param.exponentialRampToValueAtTime(safeVal, safeTime);
    } else {
      param.value = safeVal;
    }
  } catch {
    try {
      param.value = safeVal;
    } catch {}
  }
}

function setTargetAt(
  param: AudioParam | undefined,
  target: number,
  time: number,
  timeConstant: number
): void {
  if (!param) return;
  const safeVal = Number.isFinite(target) ? target : 0;
  const safeTime = Number.isFinite(time) ? Math.max(0, time) : 0;
  try {
    if (typeof param.setTargetAtTime === "function") {
      param.setTargetAtTime(safeVal, safeTime, Math.max(0.001, timeConstant));
    } else {
      param.value = safeVal;
    }
  } catch {
    try {
      param.value = safeVal;
    } catch {}
  }
}

function safeDisconnect(node: AudioNode | null | undefined): void {
  if (!node) return;
  try {
    node.disconnect();
  } catch {}
}

function bindAutoCleanup(
  source: AudioScheduledSourceNode,
  nodes: Array<AudioNode | null | undefined>
): void {
  const cleanup = () => {
    for (const node of nodes) {
      safeDisconnect(node);
    }
  };
  try {
    source.onended = cleanup;
  } catch {}
}

let activeDefaultEngine: TactileAudioEngine | null = null;
let lazyFallbackEngine: TactileAudioEngine | null = null;

export function createAudioEngine(options: TactileAudioOptions = {}): TactileAudioEngine {
  const contextFactory =
    options.createContext !== undefined
      ? options.createContext
      : resolveDefaultContextFactory();
  const visibilityDoc =
    options.visibilityDoc !== undefined
      ? options.visibilityDoc
      : resolveDefaultVisibilityDoc();

  let userMuted = Boolean(options.initialMuted);
  let pageHidden = visibilityDoc?.visibilityState === "hidden";
  let disposed = false;

  const clockMs: () => number =
    options.nowMs ??
    (() =>
      typeof performance !== "undefined" && typeof performance.now === "function"
        ? performance.now()
        : Date.now());

  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let masterCompressor: DynamicsCompressorNode | null = null;
  let crispNoiseBuffer: AudioBuffer | null = null;
  let paperNoiseBuffer: AudioBuffer | null = null;
  let suspendedScheduleCount = 0;
  let microSwitchVariation = 0;
  let tearGrainVariation = 0;
  let spinGrainVariation = 0;
  let countdownTickVariation = 0;
  let lastPackTearAtMs = -Infinity;
  let lastPackSpinAtMs = -Infinity;
  let lastEdgePeekAtMs = -Infinity;

  const effectiveTargetGain = (): number =>
    disposed || userMuted || pageHidden ? 0 : MASTER_GAIN_LEVEL;

  const syncMasterGain = (immediate = false): void => {
    if (!ctx || !masterGain) return;
    const target = effectiveTargetGain();
    const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    try {
      if (typeof masterGain.gain.cancelScheduledValues === "function") {
        masterGain.gain.cancelScheduledValues(now);
      }
    } catch {}
    if (immediate) {
      setParamAt(masterGain.gain, target, now);
    } else {
      setTargetAt(masterGain.gain, target, now, 0.008);
    }
  };

  const handleStateChange = (): void => {
    if (ctx && ctx.state === "running") {
      suspendedScheduleCount = 0;
    }
  };

  const ensureContext = (): AudioContext | null => {
    if (disposed || !contextFactory) {
      return null;
    }
    if (ctx && ctx.state !== "closed") {
      return ctx;
    }

    let created: AudioContext | null = null;
    try {
      created = contextFactory();
    } catch {
      created = null;
    }
    if (!created) {
      return null;
    }

    ctx = created;
    suspendedScheduleCount = 0;

    try {
      if (typeof created.addEventListener === "function") {
        created.addEventListener("statechange", handleStateChange);
      }
    } catch {}

    try {
      masterGain = created.createGain();
      const initialGain = effectiveTargetGain();
      setParamAt(masterGain.gain, initialGain, created.currentTime || 0);

      if (typeof created.createDynamicsCompressor === "function") {
        masterCompressor = created.createDynamicsCompressor();
        setParamAt(masterCompressor.threshold, -6, created.currentTime || 0);
        setParamAt(masterCompressor.knee, 10, created.currentTime || 0);
        setParamAt(masterCompressor.ratio, 8, created.currentTime || 0);
        setParamAt(masterCompressor.attack, 0.002, created.currentTime || 0);
        setParamAt(masterCompressor.release, 0.11, created.currentTime || 0);
        masterGain.connect(masterCompressor);
        masterCompressor.connect(created.destination);
      } else {
        masterGain.connect(created.destination);
      }
    } catch {
      // Minimal stub contexts without destination wiring fall back gracefully
      masterGain = null;
      masterCompressor = null;
    }

    return created;
  };

  const tryResumeSync = (targetCtx: AudioContext): Promise<void> => {
    if (disposed || userMuted || pageHidden) {
      return Promise.resolve();
    }
    if (targetCtx.state === "running") {
      suspendedScheduleCount = 0;
      return Promise.resolve();
    }
    if (targetCtx.state === "closed" || typeof targetCtx.resume !== "function") {
      return Promise.resolve();
    }
    try {
      const p = targetCtx.resume();
      if (p && typeof p.then === "function") {
        return p
          .then(() => {
            if (targetCtx.state === "running") {
              suspendedScheduleCount = 0;
            }
          })
          .catch(() => {
            // Swallow autoplay NotAllowedError prior to user gesture
          });
      }
    } catch {
      // Ignore synchronous resume errors
    }
    return Promise.resolve();
  };

  const readState = (targetCtx: AudioContext): AudioContextState => targetCtx.state;

  const prepareForPlay = (): { context: AudioContext; destination: AudioNode; now: number } | null => {
    if (disposed || userMuted || pageHidden) {
      return null;
    }
    const activeCtx = ensureContext();
    if (!activeCtx || readState(activeCtx) === "closed") {
      return null;
    }

    if (readState(activeCtx) !== "running") {
      void tryResumeSync(activeCtx);
      // Allow immediate gesture-triggered sounds to play without dropping the first click,
      // while preventing queued pile-up at t=0 if called repeatedly without user gesture.
      if (readState(activeCtx) !== "running") {
        if (suspendedScheduleCount >= MAX_SUSPENDED_SCHEDULED) {
          return null;
        }
        suspendedScheduleCount++;
      }
    } else {
      suspendedScheduleCount = 0;
    }

    const destination = masterGain ?? activeCtx.destination;
    if (!destination) {
      return null;
    }
    const now = Number.isFinite(activeCtx.currentTime) ? activeCtx.currentTime : 0;
    return { context: activeCtx, destination, now };
  };

  const getNoiseBuffer = (
    activeCtx: AudioContext,
    flavor: "crisp" | "paper"
  ): AudioBuffer | null => {
    if (flavor === "crisp" && crispNoiseBuffer) return crispNoiseBuffer;
    if (flavor === "paper" && paperNoiseBuffer) return paperNoiseBuffer;
    if (typeof activeCtx.createBuffer !== "function") return null;

    try {
      const sampleRate =
        Number.isFinite(activeCtx.sampleRate) && activeCtx.sampleRate > 0
          ? activeCtx.sampleRate
          : 44100;
      const frameCount = Math.max(256, Math.floor(sampleRate * NOISE_DURATION_SEC));
      const buffer = activeCtx.createBuffer(1, frameCount, sampleRate);
      const channel = buffer.getChannelData(0);
      fillNoiseSamples(
        channel,
        flavor,
        flavor === "crisp" ? 0x51f4a2b3 : 0x9e3779b9
      );
      if (flavor === "crisp") {
        crispNoiseBuffer = buffer;
      } else {
        paperNoiseBuffer = buffer;
      }
      return buffer;
    } catch {
      return null;
    }
  };

  const connectWithOptionalPan = (
    activeCtx: AudioContext,
    input: AudioNode,
    destination: AudioNode,
    panValue: number,
    now: number
  ): AudioNode | null => {
    if (
      Math.abs(panValue) > 0.001 &&
      typeof activeCtx.createStereoPanner === "function"
    ) {
      try {
        const panner = activeCtx.createStereoPanner();
        setParamAt(panner.pan, Math.max(-1, Math.min(1, panValue)), now);
        input.connect(panner);
        panner.connect(destination);
        return panner;
      } catch {
        // Fallback to direct connection
      }
    }
    input.connect(destination);
    return null;
  };

  const onVisibilityChange = (): void => {
    if (disposed || !visibilityDoc) return;
    const nowHidden = visibilityDoc.visibilityState === "hidden";
    if (nowHidden === pageHidden) return;
    pageHidden = nowHidden;

    if (pageHidden) {
      syncMasterGain(true);
      if (ctx && ctx.state === "running" && typeof ctx.suspend === "function") {
        try {
          const p = ctx.suspend();
          if (p && typeof p.catch === "function") {
            void p.catch(() => {});
          }
        } catch {}
      }
    } else {
      syncMasterGain(false);
      if (
        !userMuted &&
        ctx &&
        ctx.state === "suspended" &&
        typeof ctx.resume === "function"
      ) {
        void tryResumeSync(ctx);
      }
    }
  };

  if (visibilityDoc) {
    try {
      visibilityDoc.addEventListener("visibilitychange", onVisibilityChange);
    } catch {}
  }

  const engine: TactileAudioEngine = {
    async unlock(): Promise<void> {
      if (disposed || pageHidden) {
        return;
      }
      const activeCtx = ensureContext();
      if (!activeCtx || activeCtx.state === "closed") {
        return;
      }
      syncMasterGain(false);

      // Prime hardware audio output on mobile WebKit/Safari with a silent 1-sample buffer
      if (!userMuted) {
        try {
          if (
            typeof activeCtx.createBuffer === "function" &&
            typeof activeCtx.createBufferSource === "function"
          ) {
            const silentBuf = activeCtx.createBuffer(
              1,
              1,
              activeCtx.sampleRate || 22050
            );
            const src = activeCtx.createBufferSource();
            src.buffer = silentBuf;
            src.connect(masterGain ?? activeCtx.destination);
            src.start(0);
            bindAutoCleanup(src, [src]);
          }
        } catch {}
        await tryResumeSync(activeCtx);
      }
    },

    setMuted(muted: boolean): void {
      userMuted = Boolean(muted);
      syncMasterGain(false);
      if (!userMuted && !pageHidden && !disposed && ctx && ctx.state === "suspended") {
        void tryResumeSync(ctx);
      }
    },

    isMuted(): boolean {
      return userMuted;
    },

    /**
     * 1. Subtle, crisp mechanical switch click (~18ms band-passed noise burst +
     *    soft 180Hz->70Hz body thump, low gain so rapid hovering/clicking feels expensive).
     */
    playMicroSwitch(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;

      // Tiny deterministic micro-variation so rapid clicks feel organically physical
      const jitter = ((microSwitchVariation++ % 5) - 2) * 0.018;

      try {
        // Layer A: ~18ms band-passed tactile leaf-spring snap
        const noiseBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          noiseBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const noise = activeCtx.createBufferSource();
          noise.buffer = noiseBuf;
          setParamAt(noise.playbackRate, 1 + jitter, now);

          const bp = activeCtx.createBiquadFilter();
          bp.type = "bandpass";
          setParamAt(bp.frequency, 2450 * (1 + jitter), now);
          setParamAt(bp.Q, 2.2, now);

          const clickGain = activeCtx.createGain();
          setParamAt(clickGain.gain, MIN_EXP_GAIN, now);
          linRampAt(clickGain.gain, 0.046, now + 0.0015);
          expRampAt(clickGain.gain, MIN_EXP_GAIN, now + 0.018);
          linRampAt(clickGain.gain, 0, now + 0.021);

          noise.connect(bp);
          bp.connect(clickGain);
          clickGain.connect(destination);

          bindAutoCleanup(noise, [noise, bp, clickGain]);
          noise.start(now);
          noise.stop(now + 0.024);
        }

        // Layer B: Soft 180Hz -> 70Hz switch housing body thump
        const bodyOsc = activeCtx.createOscillator();
        bodyOsc.type = "triangle";
        setParamAt(bodyOsc.frequency, 180 * (1 + jitter * 0.5), now);
        expRampAt(bodyOsc.frequency, 70, now + 0.021);

        const bodyGain = activeCtx.createGain();
        setParamAt(bodyGain.gain, MIN_EXP_GAIN, now);
        linRampAt(bodyGain.gain, 0.052, now + 0.0018);
        expRampAt(bodyGain.gain, MIN_EXP_GAIN, now + 0.023);
        linRampAt(bodyGain.gain, 0, now + 0.026);

        bodyOsc.connect(bodyGain);
        bodyGain.connect(destination);

        bindAutoCleanup(bodyOsc, [bodyOsc, bodyGain]);
        bodyOsc.start(now);
        bodyOsc.stop(now + 0.03);
      } catch {}
    },

    /**
     * 2. Meaty velvet-table card-slap + warm specialty-paper air whoosh.
     */
    playCardSlide(side: "left" | "right"): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const params = computeCardSlideParams(side);

      try {
        const paperBuf = getNoiseBuffer(activeCtx, "paper");
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          // Layer A: Wide directional air-whoosh + specialty paper brush
          const src = activeCtx.createBufferSource();
          src.buffer = paperBuf;
          setParamAt(src.playbackRate, side === "left" ? 0.96 : 1.1, now);

          const filter = activeCtx.createBiquadFilter();
          filter.type = "bandpass";
          setParamAt(filter.Q, 1.05, now);
          setParamAt(filter.frequency, params.startCutoffHz, now);
          expRampAt(filter.frequency, params.peakCutoffHz, now + 0.042);
          expRampAt(filter.frequency, params.endCutoffHz, now + params.durationSec);

          const env = activeCtx.createGain();
          setParamAt(env.gain, MIN_EXP_GAIN, now);
          linRampAt(env.gain, params.peakGain, now + 0.012);
          expRampAt(env.gain, MIN_EXP_GAIN, now + params.durationSec);
          linRampAt(env.gain, 0, now + params.durationSec + 0.006);

          src.connect(filter);
          filter.connect(env);
          const panner = connectWithOptionalPan(activeCtx, env, destination, params.pan, now);

          bindAutoCleanup(src, [src, filter, env, panner]);
          src.start(now, side === "left" ? 0.02 : 0.12);
          src.stop(now + params.durationSec + 0.015);

          // Layer B: Crisp coated card-edge snap transient
          if (crispBuf) {
            const snapSrc = activeCtx.createBufferSource();
            snapSrc.buffer = crispBuf;
            setParamAt(snapSrc.playbackRate, side === "left" ? 1.05 : 1.2, now);

            const snapBp = activeCtx.createBiquadFilter();
            snapBp.type = "bandpass";
            setParamAt(snapBp.Q, 2.2, now);
            setParamAt(snapBp.frequency, side === "left" ? 1850 : 2350, now);

            const snapGain = activeCtx.createGain();
            setParamAt(snapGain.gain, MIN_EXP_GAIN, now);
            linRampAt(snapGain.gain, 0.072, now + 0.002);
            expRampAt(snapGain.gain, MIN_EXP_GAIN, now + 0.026);
            linRampAt(snapGain.gain, 0, now + 0.03);

            snapSrc.connect(snapBp);
            snapBp.connect(snapGain);
            const snapPan = connectWithOptionalPan(
              activeCtx,
              snapGain,
              destination,
              params.pan,
              now
            );

            bindAutoCleanup(snapSrc, [snapSrc, snapBp, snapGain, snapPan]);
            snapSrc.start(now);
            snapSrc.stop(now + 0.036);
          }
        }

        // Layer C: Meaty velvet-table impact thud (168/188Hz -> 48/54Hz)
        const edgeOsc = activeCtx.createOscillator();
        edgeOsc.type = "triangle";
        setParamAt(edgeOsc.frequency, params.bodyStartHz, now);
        expRampAt(edgeOsc.frequency, params.bodyEndHz, now + 0.072);

        const edgeGain = activeCtx.createGain();
        setParamAt(edgeGain.gain, MIN_EXP_GAIN, now);
        linRampAt(edgeGain.gain, params.slapGain, now + 0.003);
        expRampAt(edgeGain.gain, MIN_EXP_GAIN, now + 0.082);
        linRampAt(edgeGain.gain, 0, now + 0.088);

        edgeOsc.connect(edgeGain);
        const edgePan = connectWithOptionalPan(
          activeCtx,
          edgeGain,
          destination,
          params.pan * 0.7,
          now
        );

        bindAutoCleanup(edgeOsc, [edgeOsc, edgeGain, edgePan]);
        edgeOsc.start(now);
        edgeOsc.stop(now + 0.096);
      } catch {}
    },

    /**
     * 3. Signature Balatro-grade Guardian Dock combo chain!
     *    Escalating 808 sub-bass thump (`62Hz -> 36Hz`) + D Major9/Lydian bell ping +
     *    crisp metallic coin sparkle (`2400Hz + 3600Hz`), boosted when `multFactor >= 1.14`.
     */
    playSlotTrigger(slotIndex: number, multFactor: number): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeSlotTriggerParams(slotIndex, multFactor);

      try {
        // Layer 0: Tactile 808 sub-bass thump (62Hz -> 36Hz rapid pitch envelope)
        const subOsc = activeCtx.createOscillator();
        subOsc.type = "sine";
        setParamAt(subOsc.frequency, p.subStartHz, now);
        expRampAt(subOsc.frequency, p.subEndHz, now + 0.092);

        const subEnv = activeCtx.createGain();
        setParamAt(subEnv.gain, MIN_EXP_GAIN, now);
        linRampAt(subEnv.gain, p.subGain, now + 0.0025);
        expRampAt(subEnv.gain, MIN_EXP_GAIN, now + 0.105);
        linRampAt(subEnv.gain, 0, now + 0.112);

        subOsc.connect(subEnv);
        subEnv.connect(destination);
        bindAutoCleanup(subOsc, [subOsc, subEnv]);
        subOsc.start(now);
        subOsc.stop(now + 0.12);

        // Layer A: Short metallic PCB reed-relay clack (~16ms)
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const relayNoise = activeCtx.createBufferSource();
          relayNoise.buffer = crispBuf;

          const relayBp = activeCtx.createBiquadFilter();
          relayBp.type = "bandpass";
          setParamAt(relayBp.frequency, p.relayFreqHz, now);
          setParamAt(relayBp.Q, 3.0, now);

          const relayGain = activeCtx.createGain();
          setParamAt(relayGain.gain, MIN_EXP_GAIN, now);
          linRampAt(relayGain.gain, p.isBoosted ? 0.078 : 0.058, now + 0.0012);
          expRampAt(relayGain.gain, MIN_EXP_GAIN, now + 0.016);
          linRampAt(relayGain.gain, 0, now + 0.02);

          relayNoise.connect(relayBp);
          relayBp.connect(relayGain);
          const relayPan = connectWithOptionalPan(
            activeCtx,
            relayGain,
            destination,
            p.pan,
            now
          );

          bindAutoCleanup(relayNoise, [relayNoise, relayBp, relayGain, relayPan]);
          relayNoise.start(now);
          relayNoise.stop(now + 0.026);
        }

        // Layer B: Punchy filtered triangle + sine bell ping
        const bellOsc = activeCtx.createOscillator();
        bellOsc.type = "triangle";
        setParamAt(bellOsc.frequency, p.frequency * 1.022, now);
        expRampAt(bellOsc.frequency, p.frequency, now + 0.01);

        const bodySine = activeCtx.createOscillator();
        bodySine.type = "sine";
        setParamAt(bodySine.frequency, p.frequency, now);

        const voiceGain = activeCtx.createGain();
        setParamAt(voiceGain.gain, MIN_EXP_GAIN, now);
        linRampAt(voiceGain.gain, p.peakGain, now + 0.003);
        expRampAt(voiceGain.gain, MIN_EXP_GAIN, now + p.durationSec);
        linRampAt(voiceGain.gain, 0, now + p.durationSec + 0.006);

        let filterNode: BiquadFilterNode | null = null;
        if (typeof activeCtx.createBiquadFilter === "function") {
          filterNode = activeCtx.createBiquadFilter();
          filterNode.type = "lowpass";
          setParamAt(filterNode.frequency, p.filterCutoffHz, now);
          expRampAt(filterNode.frequency, Math.max(1100, p.frequency * 2.5), now + p.durationSec);
          setParamAt(filterNode.Q, 1.1, now);

          bellOsc.connect(filterNode);
          bodySine.connect(filterNode);
          filterNode.connect(voiceGain);
        } else {
          bellOsc.connect(voiceGain);
          bodySine.connect(voiceGain);
        }

        const mainPan = connectWithOptionalPan(
          activeCtx,
          voiceGain,
          destination,
          p.pan,
          now
        );

        bindAutoCleanup(bellOsc, [bellOsc, filterNode, voiceGain, mainPan]);
        bindAutoCleanup(bodySine, [bodySine]);

        bellOsc.start(now);
        bodySine.start(now);
        bellOsc.stop(now + p.durationSec + 0.015);
        bodySine.stop(now + p.durationSec + 0.015);

        // Layer C: Octave harmonic shimmer + crisp metallic coin/bell sparkle (2400Hz + 3600Hz)
        const harmonicOsc = activeCtx.createOscillator();
        harmonicOsc.type = "sine";
        setParamAt(harmonicOsc.frequency, Math.min(2960, p.frequency * 2), now);

        const harmonicGain = activeCtx.createGain();
        const overtoneDur = p.durationSec * 0.68;
        setParamAt(harmonicGain.gain, MIN_EXP_GAIN, now);
        linRampAt(harmonicGain.gain, p.shimmerGain, now + 0.0025);
        expRampAt(harmonicGain.gain, MIN_EXP_GAIN, now + overtoneDur);
        linRampAt(harmonicGain.gain, 0, now + overtoneDur + 0.005);

        harmonicOsc.connect(harmonicGain);
        const harmPan = connectWithOptionalPan(
          activeCtx,
          harmonicGain,
          destination,
          p.pan,
          now
        );

        bindAutoCleanup(harmonicOsc, [harmonicOsc, harmonicGain, harmPan]);
        harmonicOsc.start(now);
        harmonicOsc.stop(now + overtoneDur + 0.012);

        const coinOscA = activeCtx.createOscillator();
        coinOscA.type = "sine";
        setParamAt(coinOscA.frequency, p.coinPrimaryHz, now + 0.005);

        const coinOscB = activeCtx.createOscillator();
        coinOscB.type = "sine";
        setParamAt(coinOscB.frequency, p.coinHarmonicHz, now + 0.014);

        const coinGain = activeCtx.createGain();
        const coinDur = p.isBoosted ? 0.135 : 0.088;
        setParamAt(coinGain.gain, MIN_EXP_GAIN, now + 0.005);
        linRampAt(coinGain.gain, p.coinGain, now + 0.008);
        expRampAt(coinGain.gain, MIN_EXP_GAIN, now + 0.005 + coinDur);
        linRampAt(coinGain.gain, 0, now + 0.01 + coinDur);

        coinOscA.connect(coinGain);
        coinOscB.connect(coinGain);
        const coinPan = connectWithOptionalPan(
          activeCtx,
          coinGain,
          destination,
          p.pan,
          now + 0.005
        );

        bindAutoCleanup(coinOscA, [coinOscA, coinGain, coinPan]);
        bindAutoCleanup(coinOscB, [coinOscB]);
        coinOscA.start(now + 0.005);
        coinOscB.start(now + 0.014);
        coinOscA.stop(now + 0.018 + coinDur);
        coinOscB.stop(now + 0.018 + coinDur);
      } catch {}
    },

    /**
     * 4. Lush warm analog duo/triad swell (~260ms) when tag synergy triggers.
     */
    playResonance(tagCount: number): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const params = computeResonanceParams(tagCount);

      try {
        const chordBus = activeCtx.createGain();
        setParamAt(chordBus.gain, MIN_EXP_GAIN, now);
        linRampAt(chordBus.gain, 1.0, now + 0.042);
        expRampAt(chordBus.gain, 0.68, now + 0.12);
        expRampAt(chordBus.gain, MIN_EXP_GAIN, now + params.durationSec);
        linRampAt(chordBus.gain, 0, now + params.durationSec + 0.008);

        let filter: BiquadFilterNode | null = null;
        if (typeof activeCtx.createBiquadFilter === "function") {
          filter = activeCtx.createBiquadFilter();
          filter.type = "lowpass";
          setParamAt(filter.Q, 1.45, now);
          setParamAt(filter.frequency, 520, now);
          expRampAt(filter.frequency, params.peakFilterHz, now + 0.088);
          expRampAt(filter.frequency, 880, now + params.durationSec);
          filter.connect(chordBus);
        }
        chordBus.connect(destination);

        const targetInput = filter ?? chordBus;
        const count = params.frequencies.length;

        params.frequencies.forEach((freq, idx) => {
          const oscA = activeCtx.createOscillator();
          oscA.type = "triangle";
          setParamAt(oscA.frequency, freq * 0.9985, now);

          const oscB = activeCtx.createOscillator();
          oscB.type = "sawtooth";
          setParamAt(oscB.frequency, freq * 1.0022, now);

          const mixA = activeCtx.createGain();
          setParamAt(mixA.gain, params.voiceGain * 0.72, now);
          const mixB = activeCtx.createGain();
          setParamAt(mixB.gain, params.voiceGain * 0.28, now);

          oscA.connect(mixA);
          oscB.connect(mixB);
          mixA.connect(targetInput);
          mixB.connect(targetInput);

          const isLast = idx === count - 1;
          bindAutoCleanup(
            oscA,
            isLast ? [oscA, mixA, filter, chordBus] : [oscA, mixA]
          );
          bindAutoCleanup(oscB, [oscB, mixB]);

          oscA.start(now);
          oscB.start(now);
          oscA.stop(now + params.durationSec + 0.018);
          oscB.stop(now + params.durationSec + 0.018);
        });
      } catch {}
    },

    /**
     * 5. Crisp 3-note ascending hardware confirmation chime.
     */
    playStageClear(newStage: number): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const notes = computeStageClearNotes(newStage);

      try {
        notes.forEach((freq, idx) => {
          const start = now + idx * 0.068;
          const noteDur = idx === 2 ? 0.25 : 0.145;
          const peak = idx === 2 ? 0.125 : 0.1;
          const pan = (idx - 1) * 0.16;

          const tri = activeCtx.createOscillator();
          tri.type = "triangle";
          setParamAt(tri.frequency, freq, start);

          const overtone = activeCtx.createOscillator();
          overtone.type = "sine";
          setParamAt(overtone.frequency, freq * 2, start);

          const triGain = activeCtx.createGain();
          setParamAt(triGain.gain, MIN_EXP_GAIN, start);
          linRampAt(triGain.gain, peak, start + 0.004);
          expRampAt(triGain.gain, MIN_EXP_GAIN, start + noteDur);
          linRampAt(triGain.gain, 0, start + noteDur + 0.006);

          const ovGain = activeCtx.createGain();
          setParamAt(ovGain.gain, MIN_EXP_GAIN, start);
          linRampAt(ovGain.gain, peak * 0.22, start + 0.003);
          expRampAt(ovGain.gain, MIN_EXP_GAIN, start + noteDur * 0.65);
          linRampAt(ovGain.gain, 0, start + noteDur * 0.65 + 0.005);

          let lp: BiquadFilterNode | null = null;
          if (typeof activeCtx.createBiquadFilter === "function") {
            lp = activeCtx.createBiquadFilter();
            lp.type = "lowpass";
            setParamAt(lp.frequency, 3100, start);
            tri.connect(lp);
            lp.connect(triGain);
          } else {
            tri.connect(triGain);
          }
          overtone.connect(ovGain);

          const panNode = connectWithOptionalPan(activeCtx, triGain, destination, pan, start);
          ovGain.connect(panNode ?? destination);

          bindAutoCleanup(tri, [tri, lp, triGain, panNode]);
          bindAutoCleanup(overtone, [overtone, ovGain]);

          tri.start(start);
          overtone.start(start);
          tri.stop(start + noteDur + 0.015);
          overtone.stop(start + noteDur + 0.015);
        });
      } catch {}
    },

    /**
     * 6. Grand T4 ascension harmonic chord arpeggio + subtle shimmer (~900ms).
     */
    playAscension(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const notes = computeAscensionNotes();
      const totalDur = 0.9;

      try {
        // Warm D3 (146.83 Hz) analog foundation bass pad
        const bassOsc = activeCtx.createOscillator();
        bassOsc.type = "triangle";
        setParamAt(bassOsc.frequency, 146.83, now);

        const bassGain = activeCtx.createGain();
        setParamAt(bassGain.gain, MIN_EXP_GAIN, now);
        linRampAt(bassGain.gain, 0.088, now + 0.045);
        expRampAt(bassGain.gain, 0.048, now + 0.42);
        expRampAt(bassGain.gain, MIN_EXP_GAIN, now + totalDur);
        linRampAt(bassGain.gain, 0, now + totalDur + 0.01);

        let bassLp: BiquadFilterNode | null = null;
        if (typeof activeCtx.createBiquadFilter === "function") {
          bassLp = activeCtx.createBiquadFilter();
          bassLp.type = "lowpass";
          setParamAt(bassLp.frequency, 620, now);
          bassOsc.connect(bassLp);
          bassLp.connect(bassGain);
        } else {
          bassOsc.connect(bassGain);
        }
        bassGain.connect(destination);
        bindAutoCleanup(bassOsc, [bassOsc, bassLp, bassGain]);
        bassOsc.start(now);
        bassOsc.stop(now + totalDur + 0.02);

        // 6-note rising D Major 9 harmonic arpeggio sustaining into warm chord tail
        notes.forEach((freq, idx) => {
          const start = now + idx * 0.056;
          const end = now + totalDur;
          const pan = ((idx / Math.max(1, notes.length - 1)) - 0.5) * 0.56;
          const peak = idx === notes.length - 1 ? 0.085 : 0.072;

          const voiceTri = activeCtx.createOscillator();
          voiceTri.type = "triangle";
          setParamAt(voiceTri.frequency, freq, start);

          const voiceSine = activeCtx.createOscillator();
          voiceSine.type = "sine";
          setParamAt(voiceSine.frequency, freq * 1.0018, start);

          const env = activeCtx.createGain();
          setParamAt(env.gain, MIN_EXP_GAIN, start);
          linRampAt(env.gain, peak, start + 0.01);
          expRampAt(env.gain, peak * 0.42, Math.min(end - 0.08, start + 0.22));
          expRampAt(env.gain, MIN_EXP_GAIN, end);
          linRampAt(env.gain, 0, end + 0.008);

          let lp: BiquadFilterNode | null = null;
          if (typeof activeCtx.createBiquadFilter === "function") {
            lp = activeCtx.createBiquadFilter();
            lp.type = "lowpass";
            setParamAt(lp.frequency, 3200, start);
            expRampAt(lp.frequency, 1500, end);
            voiceTri.connect(lp);
            voiceSine.connect(lp);
            lp.connect(env);
          } else {
            voiceTri.connect(env);
            voiceSine.connect(env);
          }

          const panner = connectWithOptionalPan(activeCtx, env, destination, pan, start);
          bindAutoCleanup(voiceTri, [voiceTri, lp, env, panner]);
          bindAutoCleanup(voiceSine, [voiceSine]);

          voiceTri.start(start);
          voiceSine.start(start);
          voiceTri.stop(end + 0.018);
          voiceSine.stop(end + 0.018);
        });

        // Subtle luminous D6 (1174.66 Hz) + filtered air shimmer halo (~200ms -> 900ms)
        const haloOsc = activeCtx.createOscillator();
        haloOsc.type = "sine";
        setParamAt(haloOsc.frequency, 1174.66, now + 0.18);

        const haloGain = activeCtx.createGain();
        setParamAt(haloGain.gain, MIN_EXP_GAIN, now + 0.18);
        linRampAt(haloGain.gain, 0.024, now + 0.36);
        expRampAt(haloGain.gain, MIN_EXP_GAIN, now + totalDur);
        linRampAt(haloGain.gain, 0, now + totalDur + 0.008);

        haloOsc.connect(haloGain);
        haloGain.connect(destination);
        bindAutoCleanup(haloOsc, [haloOsc, haloGain]);
        haloOsc.start(now + 0.18);
        haloOsc.stop(now + totalDur + 0.018);

        const paperBuf = getNoiseBuffer(activeCtx, "paper");
        if (
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const shimmerSrc = activeCtx.createBufferSource();
          shimmerSrc.buffer = paperBuf;
          shimmerSrc.loop = true;

          const shimmerBp = activeCtx.createBiquadFilter();
          shimmerBp.type = "bandpass";
          setParamAt(shimmerBp.Q, 3.6, now + 0.16);
          setParamAt(shimmerBp.frequency, 2400, now + 0.16);
          expRampAt(shimmerBp.frequency, 3900, now + 0.48);
          expRampAt(shimmerBp.frequency, 2100, now + totalDur);

          const shimmerGain = activeCtx.createGain();
          setParamAt(shimmerGain.gain, MIN_EXP_GAIN, now + 0.16);
          linRampAt(shimmerGain.gain, 0.02, now + 0.34);
          expRampAt(shimmerGain.gain, MIN_EXP_GAIN, now + totalDur);
          linRampAt(shimmerGain.gain, 0, now + totalDur + 0.008);

          shimmerSrc.connect(shimmerBp);
          shimmerBp.connect(shimmerGain);
          shimmerGain.connect(destination);

          bindAutoCleanup(shimmerSrc, [shimmerSrc, shimmerBp, shimmerGain]);
          shimmerSrc.start(now + 0.16);
          shimmerSrc.stop(now + totalDur + 0.018);
        }
      } catch {}
    },

    /**
     * 7. Analog power-down pitch drop + muted relay thud (~450ms) when a survival bar hits 0.
     */
    playCrash(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const totalDur = 0.45;

      try {
        // Layer A: Heavy muted relay breaker trip thud (0 -> 80ms)
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const thudNoise = activeCtx.createBufferSource();
          thudNoise.buffer = crispBuf;
          setParamAt(thudNoise.playbackRate, 0.65, now);

          const thudLp = activeCtx.createBiquadFilter();
          thudLp.type = "lowpass";
          setParamAt(thudLp.frequency, 540, now);
          expRampAt(thudLp.frequency, 160, now + 0.055);
          setParamAt(thudLp.Q, 1.6, now);

          const thudGain = activeCtx.createGain();
          setParamAt(thudGain.gain, MIN_EXP_GAIN, now);
          linRampAt(thudGain.gain, 0.095, now + 0.003);
          expRampAt(thudGain.gain, MIN_EXP_GAIN, now + 0.058);
          linRampAt(thudGain.gain, 0, now + 0.064);

          thudNoise.connect(thudLp);
          thudLp.connect(thudGain);
          thudGain.connect(destination);

          bindAutoCleanup(thudNoise, [thudNoise, thudLp, thudGain]);
          thudNoise.start(now);
          thudNoise.stop(now + 0.072);
        }

        const relayThudOsc = activeCtx.createOscillator();
        relayThudOsc.type = "sine";
        setParamAt(relayThudOsc.frequency, 148, now);
        expRampAt(relayThudOsc.frequency, 42, now + 0.078);

        const relayThudGain = activeCtx.createGain();
        setParamAt(relayThudGain.gain, MIN_EXP_GAIN, now);
        linRampAt(relayThudGain.gain, 0.135, now + 0.003);
        expRampAt(relayThudGain.gain, MIN_EXP_GAIN, now + 0.085);
        linRampAt(relayThudGain.gain, 0, now + 0.09);

        relayThudOsc.connect(relayThudGain);
        relayThudGain.connect(destination);
        bindAutoCleanup(relayThudOsc, [relayThudOsc, relayThudGain]);
        relayThudOsc.start(now);
        relayThudOsc.stop(now + 0.098);

        // Layer B: Analog capacitor power-down pitch drop (12ms -> 450ms)
        const dropStart = now + 0.012;
        const dropEnd = now + totalDur;

        const mainDrop = activeCtx.createOscillator();
        mainDrop.type = "sawtooth";
        setParamAt(mainDrop.frequency, 262, dropStart);
        expRampAt(mainDrop.frequency, 46, dropEnd);

        const subDrop = activeCtx.createOscillator();
        subDrop.type = "triangle";
        setParamAt(subDrop.frequency, 196, dropStart);
        expRampAt(subDrop.frequency, 36, dropEnd);

        const dropEnv = activeCtx.createGain();
        setParamAt(dropEnv.gain, MIN_EXP_GAIN, dropStart);
        linRampAt(dropEnv.gain, 0.11, dropStart + 0.018);
        expRampAt(dropEnv.gain, 0.065, dropStart + 0.18);
        expRampAt(dropEnv.gain, MIN_EXP_GAIN, dropEnd);
        linRampAt(dropEnv.gain, 0, dropEnd + 0.008);

        let dropLp: BiquadFilterNode | null = null;
        if (typeof activeCtx.createBiquadFilter === "function") {
          dropLp = activeCtx.createBiquadFilter();
          dropLp.type = "lowpass";
          setParamAt(dropLp.Q, 1.9, dropStart);
          setParamAt(dropLp.frequency, 1380, dropStart);
          expRampAt(dropLp.frequency, 105, dropEnd);
          mainDrop.connect(dropLp);
          subDrop.connect(dropLp);
          dropLp.connect(dropEnv);
        } else {
          mainDrop.connect(dropEnv);
          subDrop.connect(dropEnv);
        }
        dropEnv.connect(destination);

        bindAutoCleanup(mainDrop, [mainDrop, dropLp, dropEnv]);
        bindAutoCleanup(subDrop, [subDrop]);

        mainDrop.start(dropStart);
        subDrop.start(dropStart);
        mainDrop.stop(dropEnd + 0.018);
        subDrop.stop(dropEnd + 0.018);
      } catch {}
    },

    /**
     * 8. Metallic foil booster pack strip tear (`0..1` progress, throttled ~42ms).
     *    High-passed foil crinkle bursts + upward resonant band-pass "zipper foil" sweep (1.2kHz -> 4.8kHz).
     */
    playPackTear(progress01 = 0.5): void {
      if (disposed || userMuted || pageHidden) return;
      const nowTick = clockMs();
      if (nowTick - lastPackTearAtMs < PACK_TEAR_THROTTLE_MS) {
        return;
      }

      const ready = prepareForPlay();
      if (!ready) return;
      lastPackTearAtMs = nowTick;

      const { context: activeCtx, destination, now } = ready;
      const p = computePackTearParams(progress01);
      const grainIdx = tearGrainVariation++;
      const bufferOffset = ((grainIdx * 0.047) % 0.36);

      try {
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          // Layer A: Upward resonant band-pass "zipper foil" sweep (1.2kHz -> 4.8kHz)
          const zipperSrc = activeCtx.createBufferSource();
          zipperSrc.buffer = crispBuf;
          setParamAt(zipperSrc.playbackRate, 1.02 + p.progress * 0.22, now);

          const zipperBp = activeCtx.createBiquadFilter();
          zipperBp.type = "bandpass";
          setParamAt(zipperBp.Q, 4.1, now);
          setParamAt(zipperBp.frequency, p.zipperStartHz, now);
          expRampAt(zipperBp.frequency, p.zipperEndHz, now + p.durationSec);

          const zipperEnv = activeCtx.createGain();
          setParamAt(zipperEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(zipperEnv.gain, p.peakGain, now + 0.003);
          expRampAt(zipperEnv.gain, p.peakGain * 0.58, now + 0.015);
          linRampAt(zipperEnv.gain, p.peakGain * 0.85, now + 0.022);
          expRampAt(zipperEnv.gain, MIN_EXP_GAIN, now + p.durationSec);
          linRampAt(zipperEnv.gain, 0, now + p.durationSec + 0.005);

          zipperSrc.connect(zipperBp);
          zipperBp.connect(zipperEnv);
          const zipperPan = connectWithOptionalPan(
            activeCtx,
            zipperEnv,
            destination,
            p.pan,
            now
          );

          bindAutoCleanup(zipperSrc, [zipperSrc, zipperBp, zipperEnv, zipperPan]);
          zipperSrc.start(now, bufferOffset);
          zipperSrc.stop(now + p.durationSec + 0.012);

          // Layer B: High-passed mylar foil crinkle + high-voltage plasma sizzle
          const crinkleSrc = activeCtx.createBufferSource();
          crinkleSrc.buffer = crispBuf;
          setParamAt(crinkleSrc.playbackRate, 1.42 + p.progress * 0.35 + (grainIdx % 3) * 0.08, now);

          const crinkleHp = activeCtx.createBiquadFilter();
          crinkleHp.type = "bandpass";
          setParamAt(crinkleHp.frequency, p.plasmaSizzleHz, now);
          setParamAt(crinkleHp.Q, 3.8, now);

          const crinkleEnv = activeCtx.createGain();
          setParamAt(crinkleEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(crinkleEnv.gain, p.peakGain * 0.56 + p.plasmaGain, now + 0.002);
          expRampAt(crinkleEnv.gain, MIN_EXP_GAIN, now + 0.032);
          linRampAt(crinkleEnv.gain, 0, now + 0.036);

          crinkleSrc.connect(crinkleHp);
          crinkleHp.connect(crinkleEnv);
          const crinklePan = connectWithOptionalPan(
            activeCtx,
            crinkleEnv,
            destination,
            p.pan,
            now
          );

          bindAutoCleanup(crinkleSrc, [crinkleSrc, crinkleHp, crinkleEnv, crinklePan]);
          crinkleSrc.start(now, (bufferOffset + 0.11) % 0.4);
          crinkleSrc.stop(now + 0.042);
        }

        // High-voltage plasma arc harmonic sizzling hotter as progress -> 1
        const tensionOsc = activeCtx.createOscillator();
        tensionOsc.type = p.progress > 0.45 ? "sawtooth" : "triangle";
        setParamAt(tensionOsc.frequency, p.tensionToneHz, now);
        expRampAt(tensionOsc.frequency, p.tensionToneHz * (1.18 + p.progress * 0.14), now + 0.028);

        const tensionGain = activeCtx.createGain();
        setParamAt(tensionGain.gain, MIN_EXP_GAIN, now);
        linRampAt(tensionGain.gain, 0.022 + p.plasmaGain * 0.48, now + 0.002);
        expRampAt(tensionGain.gain, MIN_EXP_GAIN, now + 0.03);
        linRampAt(tensionGain.gain, 0, now + 0.034);

        if (typeof activeCtx.createBiquadFilter === "function") {
          const arcBp = activeCtx.createBiquadFilter();
          arcBp.type = "bandpass";
          setParamAt(arcBp.Q, 2.8, now);
          setParamAt(arcBp.frequency, p.crinkleHighpassHz, now);
          tensionOsc.connect(arcBp);
          arcBp.connect(tensionGain);
          const tensionPan = connectWithOptionalPan(
            activeCtx,
            tensionGain,
            destination,
            p.pan,
            now
          );
          bindAutoCleanup(tensionOsc, [tensionOsc, arcBp, tensionGain, tensionPan]);
        } else {
          tensionOsc.connect(tensionGain);
          const tensionPan = connectWithOptionalPan(
            activeCtx,
            tensionGain,
            destination,
            p.pan,
            now
          );
          bindAutoCleanup(tensionOsc, [tensionOsc, tensionGain, tensionPan]);
        }
        tensionOsc.start(now);
        tensionOsc.stop(now + 0.038);
      } catch {}
    },

    /**
     * 9. Cinematic sub-drop (`95Hz -> 30Hz`) + Crown-Rare cascading prismatic fountain!
     */
    playPackBurst(rarity: "common" | "rare" | "phantom" | "legendary"): void {
      lastPackTearAtMs = -Infinity;
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computePackBurstParams(rarity);

      try {
        // Stage A: Explosive foil rip crack + cinematic sub-bass shockwave (95Hz -> 30Hz)
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const snapSrc = activeCtx.createBufferSource();
          snapSrc.buffer = crispBuf;
          setParamAt(snapSrc.playbackRate, rarity === "legendary" ? 1.22 : 1.08, now);

          const snapBp = activeCtx.createBiquadFilter();
          snapBp.type = "bandpass";
          setParamAt(snapBp.Q, 1.8, now);
          setParamAt(snapBp.frequency, rarity === "legendary" ? 3600 : 2650, now);
          expRampAt(snapBp.frequency, 520, now + 0.075);

          const snapEnv = activeCtx.createGain();
          setParamAt(snapEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(snapEnv.gain, p.sealGain * 0.72, now + 0.0025);
          expRampAt(snapEnv.gain, MIN_EXP_GAIN, now + 0.078);
          linRampAt(snapEnv.gain, 0, now + 0.085);

          snapSrc.connect(snapBp);
          snapBp.connect(snapEnv);
          snapEnv.connect(destination);

          bindAutoCleanup(snapSrc, [snapSrc, snapBp, snapEnv]);
          snapSrc.start(now);
          snapSrc.stop(now + 0.095);
        }

        const popDur = p.subDropDurSec;
        const popOsc = activeCtx.createOscillator();
        popOsc.type = "sine";
        setParamAt(popOsc.frequency, p.sealStartHz, now);
        expRampAt(popOsc.frequency, p.sealEndHz, now + popDur);

        const popGain = activeCtx.createGain();
        setParamAt(popGain.gain, MIN_EXP_GAIN, now);
        linRampAt(popGain.gain, p.sealGain, now + 0.003);
        expRampAt(popGain.gain, MIN_EXP_GAIN, now + popDur);
        linRampAt(popGain.gain, 0, now + popDur + 0.008);

        popOsc.connect(popGain);
        popGain.connect(destination);
        bindAutoCleanup(popOsc, [popOsc, popGain]);
        popOsc.start(now);
        popOsc.stop(now + popDur + 0.018);

        // Stage B: Optional warm Lydian prism chord pad (SSR phantom & UR legendary)
        if (p.prismChordNotes.length > 0) {
          const padStart = now + 0.025;
          const padEnd = now + p.totalDurationSec;
          const padBus = activeCtx.createGain();
          setParamAt(padBus.gain, MIN_EXP_GAIN, padStart);
          linRampAt(padBus.gain, 1.0, padStart + 0.065);
          expRampAt(padBus.gain, 0.55, padStart + 0.34);
          expRampAt(padBus.gain, MIN_EXP_GAIN, padEnd);
          linRampAt(padBus.gain, 0, padEnd + 0.008);

          let padFilter: BiquadFilterNode | null = null;
          if (typeof activeCtx.createBiquadFilter === "function") {
            padFilter = activeCtx.createBiquadFilter();
            padFilter.type = "lowpass";
            setParamAt(padFilter.Q, 1.5, padStart);
            setParamAt(padFilter.frequency, 640, padStart);
            expRampAt(padFilter.frequency, rarity === "legendary" ? 3600 : 2500, padStart + 0.16);
            expRampAt(padFilter.frequency, 1500, padEnd);
            padFilter.connect(padBus);
          }
          padBus.connect(destination);

          const padTarget = padFilter ?? padBus;
          const perNoteGain = 0.095 / Math.sqrt(p.prismChordNotes.length);

          p.prismChordNotes.forEach((freq, idx) => {
            const osc = activeCtx.createOscillator();
            osc.type = idx % 2 === 0 ? "triangle" : "sawtooth";
            setParamAt(osc.frequency, freq * (idx % 2 === 0 ? 0.999 : 1.0018), padStart);

            const vGain = activeCtx.createGain();
            setParamAt(vGain.gain, perNoteGain, padStart);

            osc.connect(vGain);
            vGain.connect(padTarget);

            const isLast = idx === p.prismChordNotes.length - 1;
            bindAutoCleanup(
              osc,
              isLast ? [osc, vGain, padFilter, padBus] : [osc, vGain]
            );
            osc.start(padStart);
            osc.stop(padEnd + 0.018);
          });
        }

        // Stage C: Rarity harmonic bell chime / cascade / crystal glissando
        const noteCount = p.arpeggioNotes.length;
        p.arpeggioNotes.forEach((freq, idx) => {
          const start = now + 0.022 + idx * p.staggerSec;
          const isCrown = idx === noteCount - 1;
          const noteDur = isCrown
            ? Math.max(0.24, p.totalDurationSec - (0.022 + idx * p.staggerSec))
            : Math.min(0.28, p.staggerSec * 3.8);
          const pan =
            noteCount > 1
              ? ((idx / (noteCount - 1)) - 0.5) * (rarity === "legendary" ? 0.76 : 0.52)
              : 0;
          const peak = isCrown ? 0.095 : 0.076;

          const bellTri = activeCtx.createOscillator();
          bellTri.type = "triangle";
          setParamAt(bellTri.frequency, freq, start);

          const crystalSine = activeCtx.createOscillator();
          crystalSine.type = "sine";
          setParamAt(crystalSine.frequency, Math.min(3520, freq * 2), start);

          const bellEnv = activeCtx.createGain();
          setParamAt(bellEnv.gain, MIN_EXP_GAIN, start);
          linRampAt(bellEnv.gain, peak, start + 0.004);
          expRampAt(bellEnv.gain, MIN_EXP_GAIN, start + noteDur);
          linRampAt(bellEnv.gain, 0, start + noteDur + 0.006);

          const crystalEnv = activeCtx.createGain();
          const crystalShare =
            rarity === "legendary" ? 0.34 : rarity === "phantom" ? 0.28 : 0.18;
          setParamAt(crystalEnv.gain, MIN_EXP_GAIN, start);
          linRampAt(crystalEnv.gain, peak * crystalShare, start + 0.003);
          expRampAt(crystalEnv.gain, MIN_EXP_GAIN, start + noteDur * 0.72);
          linRampAt(crystalEnv.gain, 0, start + noteDur * 0.72 + 0.005);

          bellTri.connect(bellEnv);
          crystalSine.connect(crystalEnv);

          const panNode = connectWithOptionalPan(activeCtx, bellEnv, destination, pan, start);
          crystalEnv.connect(panNode ?? destination);

          bindAutoCleanup(bellTri, [bellTri, bellEnv, panNode]);
          bindAutoCleanup(crystalSine, [crystalSine, crystalEnv]);

          bellTri.start(start);
          crystalSine.start(start);
          bellTri.stop(start + noteDur + 0.015);
          crystalSine.stop(start + noteDur + 0.015);
        });

        // Stage D: Shimmering light-fountain air breath (SR / SSR / UR)
        if (p.hasShimmer) {
          const paperBuf = getNoiseBuffer(activeCtx, "paper");
          if (
            paperBuf &&
            typeof activeCtx.createBufferSource === "function" &&
            typeof activeCtx.createBiquadFilter === "function"
          ) {
            const shimStart = now + 0.04;
            const shimEnd = now + p.totalDurationSec;
            const shimSrc = activeCtx.createBufferSource();
            shimSrc.buffer = paperBuf;
            shimSrc.loop = true;

            const shimBp = activeCtx.createBiquadFilter();
            shimBp.type = "bandpass";
            setParamAt(shimBp.Q, 3.8, shimStart);
            setParamAt(shimBp.frequency, 2300, shimStart);
            expRampAt(
              shimBp.frequency,
              rarity === "legendary" ? 4600 : 3600,
              shimStart + (p.totalDurationSec - 0.04) * 0.45
            );
            expRampAt(shimBp.frequency, 2000, shimEnd);

            const shimGain = activeCtx.createGain();
            const shimPeak =
              rarity === "legendary" ? 0.026 : rarity === "phantom" ? 0.021 : 0.015;
            setParamAt(shimGain.gain, MIN_EXP_GAIN, shimStart);
            linRampAt(shimGain.gain, shimPeak, shimStart + 0.12);
            expRampAt(shimGain.gain, MIN_EXP_GAIN, shimEnd);
            linRampAt(shimGain.gain, 0, shimEnd + 0.006);

            shimSrc.connect(shimBp);
            shimBp.connect(shimGain);
            shimGain.connect(destination);

            bindAutoCleanup(shimSrc, [shimSrc, shimBp, shimGain]);
            shimSrc.start(shimStart);
            shimSrc.stop(shimEnd + 0.016);
          }
        }
      } catch {}
    },

    /**
     * 10. Silky card-stock snap + crystalline holographic sheen ping on card flip / zoom.
     */
    playHoloFlip(rarity: "common" | "rare" | "phantom" | "legendary"): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeHoloFlipParams(rarity);

      try {
        // Layer A: Silky coated card-stock flip whip (~48ms)
        const paperBuf = getNoiseBuffer(activeCtx, "paper");
        if (
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const flipSrc = activeCtx.createBufferSource();
          flipSrc.buffer = paperBuf;
          setParamAt(flipSrc.playbackRate, 1.14, now);

          const flipBp = activeCtx.createBiquadFilter();
          flipBp.type = "bandpass";
          setParamAt(flipBp.Q, 1.35, now);
          setParamAt(flipBp.frequency, 920, now);
          expRampAt(flipBp.frequency, 2380, now + 0.022);
          expRampAt(flipBp.frequency, 1120, now + 0.048);

          const flipEnv = activeCtx.createGain();
          setParamAt(flipEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(flipEnv.gain, 0.068, now + 0.008);
          expRampAt(flipEnv.gain, MIN_EXP_GAIN, now + 0.048);
          linRampAt(flipEnv.gain, 0, now + 0.054);

          flipSrc.connect(flipBp);
          flipBp.connect(flipEnv);
          flipEnv.connect(destination);

          bindAutoCleanup(flipSrc, [flipSrc, flipBp, flipEnv]);
          flipSrc.start(now, 0.06);
          flipSrc.stop(now + 0.062);
        }

        const snapOsc = activeCtx.createOscillator();
        snapOsc.type = "sine";
        setParamAt(snapOsc.frequency, 212, now);
        expRampAt(snapOsc.frequency, 114, now + 0.028);

        const snapGain = activeCtx.createGain();
        setParamAt(snapGain.gain, MIN_EXP_GAIN, now);
        linRampAt(snapGain.gain, 0.044, now + 0.002);
        expRampAt(snapGain.gain, MIN_EXP_GAIN, now + 0.03);
        linRampAt(snapGain.gain, 0, now + 0.035);

        snapOsc.connect(snapGain);
        snapGain.connect(destination);
        bindAutoCleanup(snapOsc, [snapOsc, snapGain]);
        snapOsc.start(now);
        snapOsc.stop(now + 0.042);

        // Layer B: Crystalline holographic foil diffraction ping (rarity-scaled sheen)
        const pingStart = now + 0.014;
        const pingEnd = pingStart + p.durationSec;

        const sheenOsc = activeCtx.createOscillator();
        sheenOsc.type = "triangle";
        setParamAt(sheenOsc.frequency, p.sheenFreqHz * 0.985, pingStart);
        expRampAt(sheenOsc.frequency, p.sheenFreqHz, pingStart + 0.018);

        const sheenEnv = activeCtx.createGain();
        setParamAt(sheenEnv.gain, MIN_EXP_GAIN, pingStart);
        linRampAt(sheenEnv.gain, 0.062, pingStart + 0.006);
        expRampAt(sheenEnv.gain, MIN_EXP_GAIN, pingEnd);
        linRampAt(sheenEnv.gain, 0, pingEnd + 0.006);

        let sheenLp: BiquadFilterNode | null = null;
        if (typeof activeCtx.createBiquadFilter === "function") {
          sheenLp = activeCtx.createBiquadFilter();
          sheenLp.type = "lowpass";
          setParamAt(sheenLp.frequency, p.filterCutoffHz, pingStart);
          expRampAt(sheenLp.frequency, 1400, pingEnd);
          sheenOsc.connect(sheenLp);
          sheenLp.connect(sheenEnv);
        } else {
          sheenOsc.connect(sheenEnv);
        }
        sheenEnv.connect(destination);

        const overtoneOsc = activeCtx.createOscillator();
        overtoneOsc.type = "sine";
        setParamAt(overtoneOsc.frequency, p.overtoneFreqHz * 0.992, pingStart);
        expRampAt(overtoneOsc.frequency, p.overtoneFreqHz, pingStart + 0.022);

        const overtoneEnv = activeCtx.createGain();
        const ovEnd = pingStart + p.durationSec * 0.78;
        setParamAt(overtoneEnv.gain, MIN_EXP_GAIN, pingStart);
        linRampAt(overtoneEnv.gain, p.overtoneGain, pingStart + 0.005);
        expRampAt(overtoneEnv.gain, MIN_EXP_GAIN, ovEnd);
        linRampAt(overtoneEnv.gain, 0, ovEnd + 0.005);

        overtoneOsc.connect(overtoneEnv);
        overtoneEnv.connect(destination);

        bindAutoCleanup(sheenOsc, [sheenOsc, sheenLp, sheenEnv]);
        bindAutoCleanup(overtoneOsc, [overtoneOsc, overtoneEnv]);

        sheenOsc.start(pingStart);
        overtoneOsc.start(pingStart);
        sheenOsc.stop(pingEnd + 0.014);
        overtoneOsc.stop(ovEnd + 0.014);
      } catch {}
    },

    /**
     * 11. Subtle crinkled Mylar foil air-whoosh + metallic sheen brush when spinning 3D pack
     *     (`velocity` 0..1, built-in `55ms` throttle).
     */
    playPackSpin(velocity = 0.5): void {
      if (disposed || userMuted || pageHidden) return;
      if (Number.isFinite(velocity) && Math.abs(velocity) < 0.015) return;

      const nowTick = clockMs();
      if (nowTick - lastPackSpinAtMs < PACK_SPIN_THROTTLE_MS) {
        return;
      }

      const ready = prepareForPlay();
      if (!ready) return;
      lastPackSpinAtMs = nowTick;

      const { context: activeCtx, destination, now } = ready;
      const p = computePackSpinParams(velocity);
      const spinIdx = spinGrainVariation++;
      const pan = ((spinIdx % 3) - 1) * 0.22;

      try {
        const paperBuf = getNoiseBuffer(activeCtx, "paper");
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          // Layer A: Silky Mylar air-whoosh
          const whooshSrc = activeCtx.createBufferSource();
          whooshSrc.buffer = paperBuf;
          setParamAt(whooshSrc.playbackRate, 0.92 + p.velocity * 0.35, now);

          const whooshBp = activeCtx.createBiquadFilter();
          whooshBp.type = "bandpass";
          setParamAt(whooshBp.Q, 1.25, now);
          setParamAt(whooshBp.frequency, p.whooshStartHz, now);
          expRampAt(whooshBp.frequency, p.whooshPeakHz, now + p.durationSec * 0.45);
          expRampAt(whooshBp.frequency, 420, now + p.durationSec);

          const whooshEnv = activeCtx.createGain();
          setParamAt(whooshEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(whooshEnv.gain, p.peakGain, now + 0.012);
          expRampAt(whooshEnv.gain, MIN_EXP_GAIN, now + p.durationSec);
          linRampAt(whooshEnv.gain, 0, now + p.durationSec + 0.006);

          whooshSrc.connect(whooshBp);
          whooshBp.connect(whooshEnv);
          const whooshPan = connectWithOptionalPan(
            activeCtx,
            whooshEnv,
            destination,
            pan,
            now
          );

          bindAutoCleanup(whooshSrc, [whooshSrc, whooshBp, whooshEnv, whooshPan]);
          whooshSrc.start(now, ((spinIdx * 0.063) % 0.35));
          whooshSrc.stop(now + p.durationSec + 0.014);

          // Layer B: Metallic foil reflection crinkle brush
          if (crispBuf) {
            const sheenSrc = activeCtx.createBufferSource();
            sheenSrc.buffer = crispBuf;
            setParamAt(sheenSrc.playbackRate, 1.15 + p.velocity * 0.25, now);

            const sheenBp = activeCtx.createBiquadFilter();
            sheenBp.type = "bandpass";
            setParamAt(sheenBp.Q, 3.4, now);
            setParamAt(sheenBp.frequency, p.sheenBpHz, now);

            const sheenGain = activeCtx.createGain();
            setParamAt(sheenGain.gain, MIN_EXP_GAIN, now);
            linRampAt(sheenGain.gain, p.peakGain * 0.38, now + 0.005);
            expRampAt(sheenGain.gain, MIN_EXP_GAIN, now + 0.038);
            linRampAt(sheenGain.gain, 0, now + 0.043);

            sheenSrc.connect(sheenBp);
            sheenBp.connect(sheenGain);
            const sheenPan = connectWithOptionalPan(
              activeCtx,
              sheenGain,
              destination,
              -pan,
              now
            );

            bindAutoCleanup(sheenSrc, [sheenSrc, sheenBp, sheenGain, sheenPan]);
            sheenSrc.start(now, ((spinIdx * 0.041) % 0.38));
            sheenSrc.stop(now + 0.05);
          }
        }

        // Whisper-soft anisotropic sheen reflection tone
        const glintOsc = activeCtx.createOscillator();
        glintOsc.type = "sine";
        setParamAt(glintOsc.frequency, p.sheenToneHz * 0.96, now);
        expRampAt(glintOsc.frequency, p.sheenToneHz * 1.06, now + 0.042);

        const glintEnv = activeCtx.createGain();
        setParamAt(glintEnv.gain, MIN_EXP_GAIN, now);
        linRampAt(glintEnv.gain, 0.008 + p.velocity * 0.014, now + 0.008);
        expRampAt(glintEnv.gain, MIN_EXP_GAIN, now + 0.046);
        linRampAt(glintEnv.gain, 0, now + 0.052);

        glintOsc.connect(glintEnv);
        const glintPan = connectWithOptionalPan(activeCtx, glintEnv, destination, pan, now);
        bindAutoCleanup(glintOsc, [glintOsc, glintEnv, glintPan]);
        glintOsc.start(now);
        glintOsc.stop(now + 0.058);
      } catch {}
    },

    /**
     * 12. Signature TCG stack slow-peel edge-peek tension ("搓牌咪边蓄力音", `80ms` throttle).
     */
    playEdgePeek(rarity: "common" | "rare" | "phantom" | "legendary"): void {
      if (disposed || userMuted || pageHidden) return;
      const nowTick = clockMs();
      if (nowTick - lastEdgePeekAtMs < EDGE_PEEK_THROTTLE_MS) {
        return;
      }

      const ready = prepareForPlay();
      if (!ready) return;
      lastEdgePeekAtMs = nowTick;

      const { context: activeCtx, destination, now } = ready;
      const p = computeEdgePeekParams(rarity);

      try {
        // Layer A: Slow-peel thumb-on-card-rim friction brush
        const paperBuf = getNoiseBuffer(activeCtx, "paper");
        if (
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const brushSrc = activeCtx.createBufferSource();
          brushSrc.buffer = paperBuf;
          setParamAt(brushSrc.playbackRate, 0.88, now);

          const brushBp = activeCtx.createBiquadFilter();
          brushBp.type = "bandpass";
          setParamAt(brushBp.Q, 1.4, now);
          setParamAt(brushBp.frequency, 580, now);
          expRampAt(brushBp.frequency, p.brushPeakHz, now + p.durationSec * 0.55);
          expRampAt(brushBp.frequency, 640, now + p.durationSec);

          const brushGain = activeCtx.createGain();
          setParamAt(brushGain.gain, MIN_EXP_GAIN, now);
          linRampAt(brushGain.gain, 0.048, now + 0.018);
          expRampAt(brushGain.gain, MIN_EXP_GAIN, now + Math.min(0.14, p.durationSec));
          linRampAt(brushGain.gain, 0, now + Math.min(0.14, p.durationSec) + 0.006);

          brushSrc.connect(brushBp);
          brushBp.connect(brushGain);
          brushGain.connect(destination);

          bindAutoCleanup(brushSrc, [brushSrc, brushBp, brushGain]);
          brushSrc.start(now, 0.08);
          brushSrc.stop(now + Math.min(0.14, p.durationSec) + 0.015);
        }

        // Layer B: Optional spine-tingling UR sub-octave chest thrum
        if (p.subOctaveHz !== null) {
          const subOsc = activeCtx.createOscillator();
          subOsc.type = "sine";
          setParamAt(subOsc.frequency, p.subOctaveHz, now);
          expRampAt(subOsc.frequency, p.subOctaveHz * 1.04, now + p.durationSec * 0.7);

          const subGain = activeCtx.createGain();
          setParamAt(subGain.gain, MIN_EXP_GAIN, now);
          linRampAt(subGain.gain, 0.092, now + 0.045);
          expRampAt(subGain.gain, MIN_EXP_GAIN, now + p.durationSec);
          linRampAt(subGain.gain, 0, now + p.durationSec + 0.008);

          subOsc.connect(subGain);
          subGain.connect(destination);
          bindAutoCleanup(subOsc, [subOsc, subGain]);
          subOsc.start(now);
          subOsc.stop(now + p.durationSec + 0.016);
        }

        // Layer C: Rarity rim-glow tension harmonic swell
        const voiceShare = p.peakGain / Math.sqrt(Math.max(1, p.harmonicNotes.length));
        p.harmonicNotes.forEach((freq, idx) => {
          const osc = activeCtx.createOscillator();
          osc.type = rarity === "rare" && idx === 0 ? "triangle" : "sine";
          setParamAt(osc.frequency, freq * 0.985, now);
          expRampAt(osc.frequency, freq * 1.018, now + p.durationSec * 0.68);

          const env = activeCtx.createGain();
          setParamAt(env.gain, MIN_EXP_GAIN, now);
          linRampAt(env.gain, voiceShare, now + p.durationSec * 0.36);
          expRampAt(env.gain, MIN_EXP_GAIN, now + p.durationSec);
          linRampAt(env.gain, 0, now + p.durationSec + 0.006);

          const pan =
            p.harmonicNotes.length > 1
              ? ((idx / (p.harmonicNotes.length - 1)) - 0.5) * 0.44
              : 0;
          const panner = connectWithOptionalPan(activeCtx, env, destination, pan, now);
          osc.connect(env);

          bindAutoCleanup(osc, [osc, env, panner]);
          osc.start(now);
          osc.stop(now + p.durationSec + 0.015);
        });

        // Layer D: High crystal aura shimmer for SSR phantom & UR legendary
        if (
          p.hasCrystalShimmer &&
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const auraSrc = activeCtx.createBufferSource();
          auraSrc.buffer = paperBuf;
          auraSrc.loop = true;

          const auraBp = activeCtx.createBiquadFilter();
          auraBp.type = "bandpass";
          setParamAt(auraBp.Q, 4.2, now);
          setParamAt(auraBp.frequency, rarity === "legendary" ? 3500 : 2700, now);
          expRampAt(auraBp.frequency, rarity === "legendary" ? 5100 : 3900, now + p.durationSec * 0.7);

          const auraGain = activeCtx.createGain();
          setParamAt(auraGain.gain, MIN_EXP_GAIN, now);
          linRampAt(auraGain.gain, rarity === "legendary" ? 0.024 : 0.016, now + 0.06);
          expRampAt(auraGain.gain, MIN_EXP_GAIN, now + p.durationSec);
          linRampAt(auraGain.gain, 0, now + p.durationSec + 0.006);

          auraSrc.connect(auraBp);
          auraBp.connect(auraGain);
          auraGain.connect(destination);

          bindAutoCleanup(auraSrc, [auraSrc, auraBp, auraGain]);
          auraSrc.start(now);
          auraSrc.stop(now + p.durationSec + 0.016);
        }
      } catch {}
    },

    /**
     * 13. Satisfying metallic forge-chime + harmonic octave bloom on 2-star / 3-star fusion!
     */
    playStarUpgrade(newStar: 2 | 3): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeStarUpgradeParams(newStar);

      try {
        // Stage A: Precision metallic forge-anvil strike + warm body punch
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const sparkSrc = activeCtx.createBufferSource();
          sparkSrc.buffer = crispBuf;
          setParamAt(sparkSrc.playbackRate, 1.25, now);

          const sparkBp = activeCtx.createBiquadFilter();
          sparkBp.type = "bandpass";
          setParamAt(sparkBp.Q, 3.8, now);
          setParamAt(sparkBp.frequency, 3600, now);

          const sparkEnv = activeCtx.createGain();
          setParamAt(sparkEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(sparkEnv.gain, 0.065, now + 0.002);
          expRampAt(sparkEnv.gain, MIN_EXP_GAIN, now + 0.022);
          linRampAt(sparkEnv.gain, 0, now + 0.026);

          sparkSrc.connect(sparkBp);
          sparkBp.connect(sparkEnv);
          sparkEnv.connect(destination);

          bindAutoCleanup(sparkSrc, [sparkSrc, sparkBp, sparkEnv]);
          sparkSrc.start(now);
          sparkSrc.stop(now + 0.032);
        }

        const anvilOsc = activeCtx.createOscillator();
        anvilOsc.type = "sine";
        setParamAt(anvilOsc.frequency, p.anvilFreqHz, now);

        const anvilEnv = activeCtx.createGain();
        setParamAt(anvilEnv.gain, MIN_EXP_GAIN, now);
        linRampAt(anvilEnv.gain, p.peakGain * 0.85, now + 0.002);
        expRampAt(anvilEnv.gain, MIN_EXP_GAIN, now + 0.11);
        linRampAt(anvilEnv.gain, 0, now + 0.116);

        anvilOsc.connect(anvilEnv);
        anvilEnv.connect(destination);
        bindAutoCleanup(anvilOsc, [anvilOsc, anvilEnv]);
        anvilOsc.start(now);
        anvilOsc.stop(now + 0.125);

        const forgeBody = activeCtx.createOscillator();
        forgeBody.type = "triangle";
        setParamAt(forgeBody.frequency, 162, now);
        expRampAt(forgeBody.frequency, 64, now + 0.075);

        const forgeGain = activeCtx.createGain();
        setParamAt(forgeGain.gain, MIN_EXP_GAIN, now);
        linRampAt(forgeGain.gain, 0.1, now + 0.003);
        expRampAt(forgeGain.gain, MIN_EXP_GAIN, now + 0.082);
        linRampAt(forgeGain.gain, 0, now + 0.088);

        forgeBody.connect(forgeGain);
        forgeGain.connect(destination);
        bindAutoCleanup(forgeBody, [forgeBody, forgeGain]);
        forgeBody.start(now);
        forgeBody.stop(now + 0.096);

        // Stage B: Harmonic octave bloom cascade (2-star crisp 4-note / 3-star radiant 6-note)
        const count = p.bloomNotes.length;
        p.bloomNotes.forEach((freq, idx) => {
          const start = now + 0.018 + idx * p.staggerSec;
          const isTop = idx === count - 1;
          const dur = isTop
            ? Math.max(0.26, p.totalDurationSec - (0.018 + idx * p.staggerSec))
            : 0.22;
          const pan = count > 1 ? ((idx / (count - 1)) - 0.5) * 0.54 : 0;

          const tri = activeCtx.createOscillator();
          tri.type = "triangle";
          setParamAt(tri.frequency, freq, start);

          const octSine = activeCtx.createOscillator();
          octSine.type = "sine";
          setParamAt(octSine.frequency, Math.min(3520, freq * 2), start);

          const triEnv = activeCtx.createGain();
          setParamAt(triEnv.gain, MIN_EXP_GAIN, start);
          linRampAt(triEnv.gain, isTop ? p.peakGain : p.peakGain * 0.82, start + 0.004);
          expRampAt(triEnv.gain, MIN_EXP_GAIN, start + dur);
          linRampAt(triEnv.gain, 0, start + dur + 0.006);

          const octEnv = activeCtx.createGain();
          setParamAt(octEnv.gain, MIN_EXP_GAIN, start);
          linRampAt(octEnv.gain, p.peakGain * (p.star === 3 ? 0.34 : 0.24), start + 0.003);
          expRampAt(octEnv.gain, MIN_EXP_GAIN, start + dur * 0.72);
          linRampAt(octEnv.gain, 0, start + dur * 0.72 + 0.005);

          tri.connect(triEnv);
          octSine.connect(octEnv);

          const panNode = connectWithOptionalPan(activeCtx, triEnv, destination, pan, start);
          octEnv.connect(panNode ?? destination);

          bindAutoCleanup(tri, [tri, triEnv, panNode]);
          bindAutoCleanup(octSine, [octSine, octEnv]);

          tri.start(start);
          octSine.start(start);
          tri.stop(start + dur + 0.015);
          octSine.stop(start + dur + 0.015);
        });
      } catch {}
    },

    /**
     * 14. Crisp PvP tactical trick clash SFX:
     *     - `"unplug"` (`拔他网线`): descending power-cut zap + relay click!
     *     - `"borrow"` (`开源借鉴`): quick magnetic whoosh-yoink (`F#4 -> C#5 -> F#5`)!
     *     - `"shield"` (`始皇护体 / 始皇稳压`): resonant golden bell-gong parry + bright harmonic ring!
     */
    playTrickClash(kind: "unplug" | "borrow" | "shield"): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeTrickClashParams(kind);

      try {
        if (kind === "unplug") {
          // Relay latch click + electric spark + descending power-cut zap (780Hz -> 68Hz)
          const crispBuf = getNoiseBuffer(activeCtx, "crisp");
          if (
            crispBuf &&
            typeof activeCtx.createBufferSource === "function" &&
            typeof activeCtx.createBiquadFilter === "function"
          ) {
            const spark = activeCtx.createBufferSource();
            spark.buffer = crispBuf;
            setParamAt(spark.playbackRate, 1.3, now);

            const hp = activeCtx.createBiquadFilter();
            hp.type = "highpass";
            setParamAt(hp.frequency, 2850, now);
            setParamAt(hp.Q, 2.6, now);

            const sparkGain = activeCtx.createGain();
            setParamAt(sparkGain.gain, MIN_EXP_GAIN, now);
            linRampAt(sparkGain.gain, 0.075, now + 0.0015);
            expRampAt(sparkGain.gain, MIN_EXP_GAIN, now + 0.024);
            linRampAt(sparkGain.gain, 0, now + 0.028);

            spark.connect(hp);
            hp.connect(sparkGain);
            sparkGain.connect(destination);

            bindAutoCleanup(spark, [spark, hp, sparkGain]);
            spark.start(now);
            spark.stop(now + 0.034);
          }

          const zapSaw = activeCtx.createOscillator();
          zapSaw.type = "sawtooth";
          setParamAt(zapSaw.frequency, p.primaryNotesHz[0] ?? 780, now + 0.008);
          expRampAt(zapSaw.frequency, p.primaryNotesHz[1] ?? 68, now + p.durationSec);

          const zapSub = activeCtx.createOscillator();
          zapSub.type = "triangle";
          setParamAt(zapSub.frequency, 390, now + 0.008);
          expRampAt(zapSub.frequency, 44, now + p.durationSec);

          const zapEnv = activeCtx.createGain();
          setParamAt(zapEnv.gain, MIN_EXP_GAIN, now + 0.008);
          linRampAt(zapEnv.gain, p.peakGain, now + 0.016);
          expRampAt(zapEnv.gain, MIN_EXP_GAIN, now + p.durationSec);
          linRampAt(zapEnv.gain, 0, now + p.durationSec + 0.006);

          let zapLp: BiquadFilterNode | null = null;
          if (typeof activeCtx.createBiquadFilter === "function") {
            zapLp = activeCtx.createBiquadFilter();
            zapLp.type = "lowpass";
            setParamAt(zapLp.Q, 3.0, now + 0.008);
            setParamAt(zapLp.frequency, 3800, now + 0.008);
            expRampAt(zapLp.frequency, 170, now + p.durationSec);
            zapSaw.connect(zapLp);
            zapSub.connect(zapLp);
            zapLp.connect(zapEnv);
          } else {
            zapSaw.connect(zapEnv);
            zapSub.connect(zapEnv);
          }
          zapEnv.connect(destination);

          bindAutoCleanup(zapSaw, [zapSaw, zapLp, zapEnv]);
          bindAutoCleanup(zapSub, [zapSub]);
          zapSaw.start(now + 0.008);
          zapSub.start(now + 0.008);
          zapSaw.stop(now + p.durationSec + 0.016);
          zapSub.stop(now + p.durationSec + 0.016);
          return;
        }

        if (kind === "borrow") {
          // Magnetic suction air-whoosh + quick 3-note yoink (F#4 -> C#5 -> F#5)
          const paperBuf = getNoiseBuffer(activeCtx, "paper");
          if (
            paperBuf &&
            typeof activeCtx.createBufferSource === "function" &&
            typeof activeCtx.createBiquadFilter === "function"
          ) {
            const whoosh = activeCtx.createBufferSource();
            whoosh.buffer = paperBuf;
            setParamAt(whoosh.playbackRate, 1.18, now);

            const bp = activeCtx.createBiquadFilter();
            bp.type = "bandpass";
            setParamAt(bp.Q, 1.7, now);
            setParamAt(bp.frequency, 560, now);
            expRampAt(bp.frequency, 2450, now + 0.11);
            expRampAt(bp.frequency, 880, now + 0.22);

            const wGain = activeCtx.createGain();
            setParamAt(wGain.gain, MIN_EXP_GAIN, now);
            linRampAt(wGain.gain, 0.068, now + 0.035);
            expRampAt(wGain.gain, MIN_EXP_GAIN, now + 0.22);
            linRampAt(wGain.gain, 0, now + 0.226);

            whoosh.connect(bp);
            bp.connect(wGain);
            const wPan = connectWithOptionalPan(activeCtx, wGain, destination, 0.2, now);

            bindAutoCleanup(whoosh, [whoosh, bp, wGain, wPan]);
            whoosh.start(now, 0.04);
            whoosh.stop(now + 0.24);
          }

          p.primaryNotesHz.forEach((freq, idx) => {
            const start = now + idx * 0.048;
            const dur = idx === 2 ? 0.175 : 0.105;
            const pan = 0.28 - idx * 0.26; // Yoinks from rival right -> player left

            const osc = activeCtx.createOscillator();
            osc.type = "triangle";
            setParamAt(osc.frequency, freq * 0.88, start);
            expRampAt(osc.frequency, freq, start + 0.022);

            const sine = activeCtx.createOscillator();
            sine.type = "sine";
            setParamAt(sine.frequency, freq * 2, start);

            const env = activeCtx.createGain();
            setParamAt(env.gain, MIN_EXP_GAIN, start);
            linRampAt(env.gain, idx === 2 ? p.peakGain : p.peakGain * 0.84, start + 0.005);
            expRampAt(env.gain, MIN_EXP_GAIN, start + dur);
            linRampAt(env.gain, 0, start + dur + 0.005);

            const sEnv = activeCtx.createGain();
            setParamAt(sEnv.gain, MIN_EXP_GAIN, start);
            linRampAt(sEnv.gain, p.peakGain * 0.22, start + 0.004);
            expRampAt(sEnv.gain, MIN_EXP_GAIN, start + dur * 0.7);
            linRampAt(sEnv.gain, 0, start + dur * 0.7 + 0.005);

            osc.connect(env);
            sine.connect(sEnv);
            const panNode = connectWithOptionalPan(activeCtx, env, destination, pan, start);
            sEnv.connect(panNode ?? destination);

            bindAutoCleanup(osc, [osc, env, panNode]);
            bindAutoCleanup(sine, [sine, sEnv]);

            osc.start(start);
            sine.start(start);
            osc.stop(start + dur + 0.014);
            sine.stop(start + dur + 0.014);
          });
          return;
        }

        // "shield" (始皇护体 / 始皇稳压): Metallic parry clink + resonant golden bell-gong + bright harmonic ring!
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const parry = activeCtx.createBufferSource();
          parry.buffer = crispBuf;
          setParamAt(parry.playbackRate, 1.35, now);

          const bp = activeCtx.createBiquadFilter();
          bp.type = "bandpass";
          setParamAt(bp.Q, 4.4, now);
          setParamAt(bp.frequency, 4100, now);

          const pGain = activeCtx.createGain();
          setParamAt(pGain.gain, MIN_EXP_GAIN, now);
          linRampAt(pGain.gain, 0.072, now + 0.0018);
          expRampAt(pGain.gain, MIN_EXP_GAIN, now + 0.022);
          linRampAt(pGain.gain, 0, now + 0.026);

          parry.connect(bp);
          bp.connect(pGain);
          pGain.connect(destination);

          bindAutoCleanup(parry, [parry, bp, pGain]);
          parry.start(now);
          parry.stop(now + 0.032);
        }

        p.primaryNotesHz.forEach((freq, idx) => {
          const isLowGong = idx < 2;
          const dur = isLowGong ? p.durationSec : p.durationSec * 0.88;
          const osc = activeCtx.createOscillator();
          osc.type = isLowGong ? "triangle" : "sine";
          setParamAt(osc.frequency, freq * (idx % 2 === 0 ? 1.002 : 0.998), now);

          const vGain = activeCtx.createGain();
          const weight = isLowGong ? 0.072 : 0.056 / Math.max(1, idx - 1);
          setParamAt(vGain.gain, MIN_EXP_GAIN, now);
          linRampAt(vGain.gain, weight, now + 0.004);
          expRampAt(vGain.gain, MIN_EXP_GAIN, now + dur);
          linRampAt(vGain.gain, 0, now + dur + 0.008);

          const pan = ((idx % 3) - 1) * 0.24;
          osc.connect(vGain);
          const panNode = connectWithOptionalPan(activeCtx, vGain, destination, pan, now);

          bindAutoCleanup(osc, [osc, vGain, panNode]);
          osc.start(now);
          osc.stop(now + dur + 0.016);
        });
      } catch {}
    },

    /**
     * 15. End-of-turn score payoff slam!
     *     Scales across 3 intensity tiers (`< 65`, `65..125`, `>= 125` or `comboCount >= 3`):
     *     punchy anvil/cash transient + 808 sub-slam + warm D Major-9th brass/chime chord bloom!
     */
    playScoreSlam(totalGain: number, comboCount = 0): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeScoreSlamParams(totalGain, comboCount);

      try {
        // Layer A: Heavy 808 sub-slam + mechanical anvil punch
        const subOsc = activeCtx.createOscillator();
        subOsc.type = "sine";
        setParamAt(subOsc.frequency, p.subStartHz, now);
        expRampAt(subOsc.frequency, p.subEndHz, now + 0.16);

        const subGain = activeCtx.createGain();
        setParamAt(subGain.gain, MIN_EXP_GAIN, now);
        linRampAt(subGain.gain, p.subGain, now + 0.003);
        expRampAt(subGain.gain, MIN_EXP_GAIN, now + 0.19);
        linRampAt(subGain.gain, 0, now + 0.2);

        subOsc.connect(subGain);
        subGain.connect(destination);
        bindAutoCleanup(subOsc, [subOsc, subGain]);
        subOsc.start(now);
        subOsc.stop(now + 0.215);

        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const slamNoise = activeCtx.createBufferSource();
          slamNoise.buffer = crispBuf;
          setParamAt(slamNoise.playbackRate, 0.92 + p.tier * 0.12, now);

          const slamBp = activeCtx.createBiquadFilter();
          slamBp.type = "bandpass";
          setParamAt(slamBp.Q, 2.1, now);
          setParamAt(slamBp.frequency, 1500 + p.tier * 650, now);

          const slamGain = activeCtx.createGain();
          setParamAt(slamGain.gain, MIN_EXP_GAIN, now);
          linRampAt(slamGain.gain, 0.065 + p.tier * 0.024, now + 0.002);
          expRampAt(slamGain.gain, MIN_EXP_GAIN, now + 0.042);
          linRampAt(slamGain.gain, 0, now + 0.048);

          slamNoise.connect(slamBp);
          slamBp.connect(slamGain);
          slamGain.connect(destination);

          bindAutoCleanup(slamNoise, [slamNoise, slamBp, slamGain]);
          slamNoise.start(now);
          slamNoise.stop(now + 0.056);
        }

        // Layer B: Crisp cash-register / coin bell sparkle
        p.coinFreqsHz.forEach((freq, idx) => {
          const cStart = now + 0.008 + idx * 0.028;
          const coinOsc = activeCtx.createOscillator();
          coinOsc.type = "sine";
          setParamAt(coinOsc.frequency, freq, cStart);

          const coinEnv = activeCtx.createGain();
          const cPeak = 0.045 + p.tier * 0.022;
          setParamAt(coinEnv.gain, MIN_EXP_GAIN, cStart);
          linRampAt(coinEnv.gain, cPeak, cStart + 0.003);
          expRampAt(coinEnv.gain, MIN_EXP_GAIN, cStart + 0.14);
          linRampAt(coinEnv.gain, 0, cStart + 0.146);

          coinOsc.connect(coinEnv);
          const panNode = connectWithOptionalPan(
            activeCtx,
            coinEnv,
            destination,
            (idx - 1) * 0.22,
            cStart
          );
          bindAutoCleanup(coinOsc, [coinOsc, coinEnv, panNode]);
          coinOsc.start(cStart);
          coinOsc.stop(cStart + 0.158);
        });

        // Layer C: Warm D Major-9th brass / chime chord bloom
        const bus = activeCtx.createGain();
        setParamAt(bus.gain, MIN_EXP_GAIN, now + 0.01);
        linRampAt(bus.gain, 1.0, now + 0.032);
        expRampAt(bus.gain, 0.58, now + p.durationSec * 0.45);
        expRampAt(bus.gain, MIN_EXP_GAIN, now + p.durationSec);
        linRampAt(bus.gain, 0, now + p.durationSec + 0.008);

        let lp: BiquadFilterNode | null = null;
        if (typeof activeCtx.createBiquadFilter === "function") {
          lp = activeCtx.createBiquadFilter();
          lp.type = "lowpass";
          setParamAt(lp.Q, 1.4, now + 0.01);
          setParamAt(lp.frequency, 900, now + 0.01);
          expRampAt(lp.frequency, 2400 + p.tier * 650, now + 0.085);
          expRampAt(lp.frequency, 1200, now + p.durationSec);
          lp.connect(bus);
        }
        bus.connect(destination);

        const targetIn = lp ?? bus;
        const count = p.chordNotesHz.length;
        const perVoice = (0.115 + p.tier * 0.025) / Math.sqrt(count);

        p.chordNotesHz.forEach((freq, idx) => {
          const osc = activeCtx.createOscillator();
          osc.type = idx % 2 === 0 ? "triangle" : "sawtooth";
          setParamAt(osc.frequency, freq * (idx % 2 === 0 ? 0.999 : 1.0018), now + 0.01);

          const vGain = activeCtx.createGain();
          setParamAt(vGain.gain, perVoice, now + 0.01);

          osc.connect(vGain);
          vGain.connect(targetIn);

          const isLast = idx === count - 1;
          bindAutoCleanup(osc, isLast ? [osc, vGain, lp, bus] : [osc, vGain]);
          osc.start(now + 0.01);
          osc.stop(now + p.durationSec + 0.018);
        });
      } catch {}
    },

    /**
     * 16. Dramatic close-up Hero Pull Spotlight card reveal fanfare!
     *     `rare` / `phantom` / `legendary` get a rising shimmer swell into a radiant celestial chord.
     */
    playHeroSpotlight(rarity: "common" | "rare" | "phantom" | "legendary"): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeHeroSpotlightParams(rarity);
      const hitAt = now + p.swellSec;
      const endAt = now + p.durationSec;

      try {
        const paperBuf = getNoiseBuffer(activeCtx, "paper");
        // Optional rising shimmer swell leading into the close-up lunge
        if (p.hasRisingSwell) {
          const riserOsc = activeCtx.createOscillator();
          riserOsc.type = "triangle";
          setParamAt(riserOsc.frequency, 293.66, now);
          expRampAt(riserOsc.frequency, rarity === "legendary" ? 1174.66 : 880.0, hitAt);

          const riserGain = activeCtx.createGain();
          setParamAt(riserGain.gain, MIN_EXP_GAIN, now);
          linRampAt(riserGain.gain, 0.095, hitAt);
          expRampAt(riserGain.gain, MIN_EXP_GAIN, hitAt + 0.025);
          linRampAt(riserGain.gain, 0, hitAt + 0.03);

          riserOsc.connect(riserGain);
          riserGain.connect(destination);
          bindAutoCleanup(riserOsc, [riserOsc, riserGain]);
          riserOsc.start(now);
          riserOsc.stop(hitAt + 0.036);

          if (
            paperBuf &&
            typeof activeCtx.createBufferSource === "function" &&
            typeof activeCtx.createBiquadFilter === "function"
          ) {
            const whoosh = activeCtx.createBufferSource();
            whoosh.buffer = paperBuf;
            whoosh.loop = true;

            const bp = activeCtx.createBiquadFilter();
            bp.type = "bandpass";
            setParamAt(bp.Q, 3.2, now);
            setParamAt(bp.frequency, 900, now);
            expRampAt(bp.frequency, rarity === "legendary" ? 4800 : 3600, hitAt + 0.08);
            expRampAt(bp.frequency, 1900, endAt);

            const wGain = activeCtx.createGain();
            setParamAt(wGain.gain, MIN_EXP_GAIN, now);
            linRampAt(wGain.gain, rarity === "legendary" ? 0.068 : 0.048, hitAt);
            expRampAt(wGain.gain, MIN_EXP_GAIN, endAt);
            linRampAt(wGain.gain, 0, endAt + 0.006);

            whoosh.connect(bp);
            bp.connect(wGain);
            wGain.connect(destination);
            bindAutoCleanup(whoosh, [whoosh, bp, wGain]);
            whoosh.start(now);
            whoosh.stop(endAt + 0.016);
          }
        }

        // Sub-impact lunge boom at spotlight peak
        const subOsc = activeCtx.createOscillator();
        subOsc.type = "sine";
        setParamAt(subOsc.frequency, rarity === "common" ? 118 : 92, hitAt);
        expRampAt(subOsc.frequency, 33, hitAt + 0.22);

        const subEnv = activeCtx.createGain();
        setParamAt(subEnv.gain, MIN_EXP_GAIN, hitAt);
        linRampAt(subEnv.gain, p.subImpactGain, hitAt + 0.004);
        expRampAt(subEnv.gain, MIN_EXP_GAIN, hitAt + 0.24);
        linRampAt(subEnv.gain, 0, hitAt + 0.25);

        subOsc.connect(subEnv);
        subEnv.connect(destination);
        bindAutoCleanup(subOsc, [subOsc, subEnv]);
        subOsc.start(hitAt);
        subOsc.stop(hitAt + 0.265);

        // Radiant celestial chord fanfare
        const count = p.chordNotesHz.length;
        const perNote = (rarity === "common" ? 0.095 : 0.155) / Math.sqrt(count);
        p.chordNotesHz.forEach((freq, idx) => {
          const noteStart = hitAt + idx * 0.018;
          const tri = activeCtx.createOscillator();
          tri.type = idx === 0 && freq < 200 ? "triangle" : "sine";
          setParamAt(tri.frequency, freq, noteStart);

          const shimmer = activeCtx.createOscillator();
          shimmer.type = "triangle";
          setParamAt(shimmer.frequency, Math.min(3520, freq * (idx % 2 === 0 ? 1.002 : 2)), noteStart);

          const env = activeCtx.createGain();
          setParamAt(env.gain, MIN_EXP_GAIN, noteStart);
          linRampAt(env.gain, perNote, noteStart + 0.012);
          expRampAt(env.gain, MIN_EXP_GAIN, endAt);
          linRampAt(env.gain, 0, endAt + 0.008);

          const sEnv = activeCtx.createGain();
          setParamAt(sEnv.gain, MIN_EXP_GAIN, noteStart);
          linRampAt(sEnv.gain, perNote * 0.42, noteStart + 0.01);
          expRampAt(sEnv.gain, MIN_EXP_GAIN, endAt);
          linRampAt(sEnv.gain, 0, endAt + 0.008);

          const pan = count > 1 ? ((idx / (count - 1)) - 0.5) * 0.62 : 0;
          tri.connect(env);
          shimmer.connect(sEnv);
          const panNode = connectWithOptionalPan(activeCtx, env, destination, pan, noteStart);
          sEnv.connect(panNode ?? destination);

          bindAutoCleanup(tri, [tri, env, panNode]);
          bindAutoCleanup(shimmer, [shimmer, sEnv]);
          tri.start(noteStart);
          shimmer.start(noteStart);
          tri.stop(endAt + 0.018);
          shimmer.stop(endAt + 0.018);
        });
      } catch {}
    },

    /**
     * 17. Deep, ominous war-drum + low brass horn (`D2 + A2 + F3`) when a Turn-5 Stage Boss slams down!
     */
    playBossEntry(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeBossEntryParams();
      const endAt = now + p.durationSec;

      try {
        // Layer A: Seismic double war-drum impact (0ms primary slam + 130ms echo beat)
        for (const [offsetSec, scale] of [
          [0, 1.0],
          [0.13, 0.56],
        ] as const) {
          const hit = now + offsetSec;
          const drumOsc = activeCtx.createOscillator();
          drumOsc.type = "sine";
          setParamAt(drumOsc.frequency, p.warDrumStartHz * (scale === 1 ? 1 : 0.85), hit);
          expRampAt(drumOsc.frequency, p.warDrumEndHz, hit + 0.25);

          const drumEnv = activeCtx.createGain();
          setParamAt(drumEnv.gain, MIN_EXP_GAIN, hit);
          linRampAt(drumEnv.gain, p.warDrumGain * scale, hit + 0.004);
          expRampAt(drumEnv.gain, MIN_EXP_GAIN, hit + 0.28);
          linRampAt(drumEnv.gain, 0, hit + 0.29);

          drumOsc.connect(drumEnv);
          drumEnv.connect(destination);
          bindAutoCleanup(drumOsc, [drumOsc, drumEnv]);
          drumOsc.start(hit);
          drumOsc.stop(hit + 0.305);
        }

        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const skin = activeCtx.createBufferSource();
          skin.buffer = crispBuf;
          setParamAt(skin.playbackRate, 0.58, now);

          const skinLp = activeCtx.createBiquadFilter();
          skinLp.type = "lowpass";
          setParamAt(skinLp.Q, 2.2, now);
          setParamAt(skinLp.frequency, 460, now);
          expRampAt(skinLp.frequency, 95, now + 0.14);

          const skinGain = activeCtx.createGain();
          setParamAt(skinGain.gain, MIN_EXP_GAIN, now);
          linRampAt(skinGain.gain, 0.155, now + 0.003);
          expRampAt(skinGain.gain, MIN_EXP_GAIN, now + 0.145);
          linRampAt(skinGain.gain, 0, now + 0.152);

          skin.connect(skinLp);
          skinLp.connect(skinGain);
          skinGain.connect(destination);
          bindAutoCleanup(skin, [skin, skinLp, skinGain]);
          skin.start(now);
          skin.stop(now + 0.165);
        }

        // Layer B: Ominous low brass horn triad (D2 73.42Hz + A2 110.0Hz + F3 174.61Hz)
        const hornBus = activeCtx.createGain();
        const hornStart = now + 0.022;
        setParamAt(hornBus.gain, MIN_EXP_GAIN, hornStart);
        linRampAt(hornBus.gain, 1.0, hornStart + 0.11);
        expRampAt(hornBus.gain, 0.72, hornStart + 0.34);
        expRampAt(hornBus.gain, MIN_EXP_GAIN, endAt);
        linRampAt(hornBus.gain, 0, endAt + 0.01);

        let brassLp: BiquadFilterNode | null = null;
        if (typeof activeCtx.createBiquadFilter === "function") {
          brassLp = activeCtx.createBiquadFilter();
          brassLp.type = "lowpass";
          setParamAt(brassLp.Q, 2.35, hornStart);
          setParamAt(brassLp.frequency, 220, hornStart);
          expRampAt(brassLp.frequency, 1520, hornStart + 0.14);
          expRampAt(brassLp.frequency, 480, endAt);
          brassLp.connect(hornBus);
        }
        hornBus.connect(destination);

        const brassIn = brassLp ?? hornBus;
        p.hornNotesHz.forEach((freq, idx) => {
          const saw = activeCtx.createOscillator();
          saw.type = "sawtooth";
          setParamAt(saw.frequency, freq * 1.014, hornStart);
          expRampAt(saw.frequency, freq * 0.998, hornStart + 0.065);

          const tri = activeCtx.createOscillator();
          tri.type = "triangle";
          setParamAt(tri.frequency, freq * 1.003, hornStart);

          const sawGain = activeCtx.createGain();
          setParamAt(sawGain.gain, 0.072, hornStart);
          const triGain = activeCtx.createGain();
          setParamAt(triGain.gain, 0.062, hornStart);

          saw.connect(sawGain);
          tri.connect(triGain);
          sawGain.connect(brassIn);
          triGain.connect(brassIn);

          const isLast = idx === p.hornNotesHz.length - 1;
          bindAutoCleanup(saw, isLast ? [saw, sawGain, brassLp, hornBus] : [saw, sawGain]);
          bindAutoCleanup(tri, [tri, triGain]);

          saw.start(hornStart);
          tri.start(hornStart);
          saw.stop(endAt + 0.02);
          tri.stop(endAt + 0.02);
        });
      } catch {}
    },

    /**
     * 18. Crisp metallic sword-unsheathe / jade chime + warm sub-swell (~380ms)
     *     when a real-human opponent enters the duel room or matchmaking connects.
     */
    playMatchFound(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeMatchFoundParams();
      const endAt = now + p.durationSec;

      try {
        // Layer A: Crisp metallic sword-unsheathe scabbard friction sweep (1.65kHz -> 5.2kHz)
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const sheathSrc = activeCtx.createBufferSource();
          sheathSrc.buffer = crispBuf;
          setParamAt(sheathSrc.playbackRate, 1.24, now);

          const sheathBp = activeCtx.createBiquadFilter();
          sheathBp.type = "bandpass";
          setParamAt(sheathBp.Q, 5.2, now);
          setParamAt(sheathBp.frequency, p.sheathSweepStartHz, now);
          expRampAt(sheathBp.frequency, p.sheathSweepEndHz, now + 0.115);

          const sheathGain = activeCtx.createGain();
          setParamAt(sheathGain.gain, MIN_EXP_GAIN, now);
          linRampAt(sheathGain.gain, 0.092, now + 0.012);
          expRampAt(sheathGain.gain, MIN_EXP_GAIN, now + 0.125);
          linRampAt(sheathGain.gain, 0, now + 0.132);

          sheathSrc.connect(sheathBp);
          sheathBp.connect(sheathGain);
          const sheathPan = connectWithOptionalPan(activeCtx, sheathGain, destination, -0.16, now);

          bindAutoCleanup(sheathSrc, [sheathSrc, sheathBp, sheathGain, sheathPan]);
          sheathSrc.start(now, 0.03);
          sheathSrc.stop(now + 0.142);
        }

        // Metallic blade-edge harmonic glint
        const glintOsc = activeCtx.createOscillator();
        glintOsc.type = "triangle";
        setParamAt(glintOsc.frequency, 2349.32, now + 0.004);
        expRampAt(glintOsc.frequency, 4698.64, now + 0.095);

        const glintGain = activeCtx.createGain();
        setParamAt(glintGain.gain, MIN_EXP_GAIN, now + 0.004);
        linRampAt(glintGain.gain, 0.042, now + 0.018);
        expRampAt(glintGain.gain, MIN_EXP_GAIN, now + 0.11);
        linRampAt(glintGain.gain, 0, now + 0.116);

        glintOsc.connect(glintGain);
        const glintPan = connectWithOptionalPan(activeCtx, glintGain, destination, 0.14, now + 0.004);
        bindAutoCleanup(glintOsc, [glintOsc, glintGain, glintPan]);
        glintOsc.start(now + 0.004);
        glintOsc.stop(now + 0.125);

        // Layer B: Warm analog sub-swell (~380ms)
        const subOsc = activeCtx.createOscillator();
        subOsc.type = "sine";
        setParamAt(subOsc.frequency, p.subSwellStartHz, now);
        expRampAt(subOsc.frequency, p.subSwellEndHz, now + 0.28);

        const subGain = activeCtx.createGain();
        setParamAt(subGain.gain, MIN_EXP_GAIN, now);
        linRampAt(subGain.gain, p.subSwellGain, now + 0.052);
        expRampAt(subGain.gain, p.subSwellGain * 0.45, now + 0.21);
        expRampAt(subGain.gain, MIN_EXP_GAIN, endAt);
        linRampAt(subGain.gain, 0, endAt + 0.008);

        subOsc.connect(subGain);
        subGain.connect(destination);
        bindAutoCleanup(subOsc, [subOsc, subGain]);
        subOsc.start(now);
        subOsc.stop(endAt + 0.018);

        // Layer C: Luminous D-Lydian jade chime (A5 -> D6 + F#6 crystal ring)
        p.jadeChimeNotesHz.forEach((freq, idx) => {
          const strikeAt = now + (idx === 0 ? 0.018 : idx === 1 ? 0.072 : 0.082);
          const peak = idx === 1 ? 0.105 : idx === 0 ? 0.088 : 0.056;
          const pan = idx === 0 ? -0.2 : idx === 1 ? 0.18 : 0.26;

          const bellSine = activeCtx.createOscillator();
          bellSine.type = "sine";
          setParamAt(bellSine.frequency, freq, strikeAt);

          const bellTri = activeCtx.createOscillator();
          bellTri.type = "triangle";
          setParamAt(bellTri.frequency, Math.min(3520, freq * 2), strikeAt);

          const bellEnv = activeCtx.createGain();
          setParamAt(bellEnv.gain, MIN_EXP_GAIN, strikeAt);
          linRampAt(bellEnv.gain, peak, strikeAt + 0.004);
          expRampAt(bellEnv.gain, MIN_EXP_GAIN, endAt);
          linRampAt(bellEnv.gain, 0, endAt + 0.008);

          const overtoneEnv = activeCtx.createGain();
          setParamAt(overtoneEnv.gain, MIN_EXP_GAIN, strikeAt);
          linRampAt(overtoneEnv.gain, peak * 0.28, strikeAt + 0.003);
          expRampAt(overtoneEnv.gain, MIN_EXP_GAIN, Math.min(endAt, strikeAt + 0.19));
          linRampAt(overtoneEnv.gain, 0, Math.min(endAt + 0.006, strikeAt + 0.196));

          bellSine.connect(bellEnv);
          bellTri.connect(overtoneEnv);
          const panNode = connectWithOptionalPan(activeCtx, bellEnv, destination, pan, strikeAt);
          overtoneEnv.connect(panNode ?? destination);

          bindAutoCleanup(bellSine, [bellSine, bellEnv, panNode]);
          bindAutoCleanup(bellTri, [bellTri, overtoneEnv]);
          bellSine.start(strikeAt);
          bellTri.start(strikeAt);
          bellSine.stop(endAt + 0.018);
          bellTri.stop(endAt + 0.018);
        });
      } catch {}
    },

    /**
     * 19. Subtle wooden/mechanical table clock tick on countdown
     *     (`urgent = true` for final <= 5s adds tight higher-pitched double-pulse + low heartbeat thump).
     */
    playCountdownTick(urgent = false): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeCountdownTickParams(urgent);
      const tickParity = countdownTickVariation++ % 2 === 0 ? -1 : 1;

      try {
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        const scheduleWoodEscapement = (
          startAt: number,
          pitchHz: number,
          gainPeak: number,
          panSign: number
        ): void => {
          if (
            crispBuf &&
            typeof activeCtx.createBufferSource === "function" &&
            typeof activeCtx.createBiquadFilter === "function"
          ) {
            const clickSrc = activeCtx.createBufferSource();
            clickSrc.buffer = crispBuf;
            setParamAt(clickSrc.playbackRate, p.urgent ? 1.48 : 1.06, startAt);

            const clickBp = activeCtx.createBiquadFilter();
            clickBp.type = "bandpass";
            setParamAt(clickBp.Q, p.urgent ? 4.2 : 3.1, startAt);
            setParamAt(clickBp.frequency, p.urgent ? 3250 : 2150, startAt);

            const clickEnv = activeCtx.createGain();
            setParamAt(clickEnv.gain, MIN_EXP_GAIN, startAt);
            linRampAt(clickEnv.gain, gainPeak * 0.62, startAt + 0.0015);
            expRampAt(clickEnv.gain, MIN_EXP_GAIN, startAt + 0.016);
            linRampAt(clickEnv.gain, 0, startAt + 0.02);

            clickSrc.connect(clickBp);
            clickBp.connect(clickEnv);
            const panNode = connectWithOptionalPan(
              activeCtx,
              clickEnv,
              destination,
              panSign * 0.09,
              startAt
            );
            bindAutoCleanup(clickSrc, [clickSrc, clickBp, clickEnv, panNode]);
            clickSrc.start(startAt, 0.08);
            clickSrc.stop(startAt + 0.026);
          }

          const knockOsc = activeCtx.createOscillator();
          knockOsc.type = p.urgent ? "triangle" : "sine";
          setParamAt(knockOsc.frequency, pitchHz, startAt);
          expRampAt(knockOsc.frequency, pitchHz * 0.54, startAt + 0.044);

          const knockEnv = activeCtx.createGain();
          setParamAt(knockEnv.gain, MIN_EXP_GAIN, startAt);
          linRampAt(knockEnv.gain, gainPeak, startAt + 0.002);
          expRampAt(knockEnv.gain, MIN_EXP_GAIN, startAt + 0.052);
          linRampAt(knockEnv.gain, 0, startAt + 0.058);

          knockOsc.connect(knockEnv);
          const knockPan = connectWithOptionalPan(
            activeCtx,
            knockEnv,
            destination,
            panSign * 0.09,
            startAt
          );
          bindAutoCleanup(knockOsc, [knockOsc, knockEnv, knockPan]);
          knockOsc.start(startAt);
          knockOsc.stop(startAt + 0.065);
        };

        // Primary escapement tick
        scheduleWoodEscapement(now, p.primaryTickHz, p.peakGain, tickParity);

        // Urgent <= 5s mode: tight higher-pitched double-pulse + low lub-dub heartbeat thump
        if (
          p.urgent &&
          p.secondaryTickHz !== null &&
          p.heartbeatStartHz !== null &&
          p.heartbeatEndHz !== null
        ) {
          scheduleWoodEscapement(
            now + p.secondaryOffsetSec,
            p.secondaryTickHz,
            p.peakGain * 0.88,
            -tickParity
          );

          for (const [beatOffset, beatScale] of [
            [0, 1.0],
            [0.086, 0.68],
          ] as const) {
            const beatAt = now + beatOffset;
            const heartOsc = activeCtx.createOscillator();
            heartOsc.type = "sine";
            setParamAt(
              heartOsc.frequency,
              p.heartbeatStartHz * (beatScale === 1 ? 1 : 0.88),
              beatAt
            );
            expRampAt(heartOsc.frequency, p.heartbeatEndHz, beatAt + 0.082);

            const heartEnv = activeCtx.createGain();
            setParamAt(heartEnv.gain, MIN_EXP_GAIN, beatAt);
            linRampAt(heartEnv.gain, p.heartbeatGain * beatScale, beatAt + 0.005);
            expRampAt(heartEnv.gain, MIN_EXP_GAIN, beatAt + 0.09);
            linRampAt(heartEnv.gain, 0, beatAt + 0.096);

            heartOsc.connect(heartEnv);
            heartEnv.connect(destination);
            bindAutoCleanup(heartOsc, [heartOsc, heartEnv]);
            heartOsc.start(beatAt);
            heartOsc.stop(beatAt + 0.105);
          }
        }
      } catch {}
    },

    /**
     * 20. Tactical reactor lock snap + brief resonant ping (~160ms)
     *     when the live rival banks and locks their thunder pool (`对手已收功锁池`).
     */
    playOpponentLocked(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeOpponentLockedParams();
      const endAt = now + p.durationSec;

      try {
        // Layer A: Face-down card velvet snap + table lock thud
        const paperBuf = getNoiseBuffer(activeCtx, "paper");
        if (
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const snapSrc = activeCtx.createBufferSource();
          snapSrc.buffer = paperBuf;
          setParamAt(snapSrc.playbackRate, 1.28, now);

          const snapBp = activeCtx.createBiquadFilter();
          snapBp.type = "bandpass";
          setParamAt(snapBp.Q, 2.4, now);
          setParamAt(snapBp.frequency, p.snapStartHz, now);
          expRampAt(snapBp.frequency, p.snapEndHz, now + 0.048);

          const snapEnv = activeCtx.createGain();
          setParamAt(snapEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(snapEnv.gain, p.peakGain, now + 0.003);
          expRampAt(snapEnv.gain, MIN_EXP_GAIN, now + 0.052);
          linRampAt(snapEnv.gain, 0, now + 0.058);

          snapSrc.connect(snapBp);
          snapBp.connect(snapEnv);
          const snapPan = connectWithOptionalPan(activeCtx, snapEnv, destination, p.pan, now);
          bindAutoCleanup(snapSrc, [snapSrc, snapBp, snapEnv, snapPan]);
          snapSrc.start(now, 0.05);
          snapSrc.stop(now + 0.066);
        }

        const thudOsc = activeCtx.createOscillator();
        thudOsc.type = "sine";
        setParamAt(thudOsc.frequency, 156, now);
        expRampAt(thudOsc.frequency, 52, now + 0.056);

        const thudGain = activeCtx.createGain();
        setParamAt(thudGain.gain, MIN_EXP_GAIN, now);
        linRampAt(thudGain.gain, 0.125, now + 0.0025);
        expRampAt(thudGain.gain, MIN_EXP_GAIN, now + 0.062);
        linRampAt(thudGain.gain, 0, now + 0.068);

        thudOsc.connect(thudGain);
        const thudPan = connectWithOptionalPan(activeCtx, thudGain, destination, p.pan, now);
        bindAutoCleanup(thudOsc, [thudOsc, thudGain, thudPan]);
        thudOsc.start(now);
        thudOsc.stop(now + 0.076);

        // Layer B: Brief resonant A4/E5 cyber-seal ping (~160ms)
        p.pingNotesHz.forEach((freq, idx) => {
          const pingAt = now + 0.014 + idx * 0.012;
          const pingOsc = activeCtx.createOscillator();
          pingOsc.type = idx === 0 ? "triangle" : "sine";
          setParamAt(pingOsc.frequency, freq, pingAt);

          const pingGain = activeCtx.createGain();
          const weight = idx === 0 ? 0.068 : 0.082;
          setParamAt(pingGain.gain, MIN_EXP_GAIN, pingAt);
          linRampAt(pingGain.gain, weight, pingAt + 0.003);
          expRampAt(pingGain.gain, MIN_EXP_GAIN, endAt);
          linRampAt(pingGain.gain, 0, endAt + 0.006);

          pingOsc.connect(pingGain);
          const pingPan = connectWithOptionalPan(activeCtx, pingGain, destination, p.pan, pingAt);
          bindAutoCleanup(pingOsc, [pingOsc, pingGain, pingPan]);
          pingOsc.start(pingAt);
          pingOsc.stop(endAt + 0.015);
        });
      } catch {}
    },

    /**
     * 21. Playful crisp two-tone bubble pop (~140ms) when a live `传音` emote arrives.
     */
    playEmotePop(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeEmotePopParams();
      const endAt = now + p.durationSec;

      try {
        // Tone 1: Rounded upward bubble pop (F#4 -> D5)
        const pop1 = activeCtx.createOscillator();
        pop1.type = "sine";
        setParamAt(pop1.frequency, p.firstStartHz, now);
        expRampAt(pop1.frequency, p.firstEndHz, now + 0.044);

        const env1 = activeCtx.createGain();
        setParamAt(env1.gain, MIN_EXP_GAIN, now);
        linRampAt(env1.gain, p.peakGain * 0.9, now + 0.004);
        expRampAt(env1.gain, MIN_EXP_GAIN, now + 0.056);
        linRampAt(env1.gain, 0, now + 0.062);

        pop1.connect(env1);
        const pan1 = connectWithOptionalPan(activeCtx, env1, destination, -0.08, now);
        bindAutoCleanup(pop1, [pop1, env1, pan1]);
        pop1.start(now);
        pop1.stop(now + 0.07);

        // Tone 2: Bright cheerful upper bubble pop (D5 -> A5 + gentle octave sparkle)
        const t2 = now + p.secondOffsetSec;
        const pop2 = activeCtx.createOscillator();
        pop2.type = "sine";
        setParamAt(pop2.frequency, p.secondStartHz, t2);
        expRampAt(pop2.frequency, p.secondEndHz, t2 + 0.036);

        const sparkle = activeCtx.createOscillator();
        sparkle.type = "triangle";
        setParamAt(sparkle.frequency, p.secondEndHz * 2, t2 + 0.008);

        const env2 = activeCtx.createGain();
        setParamAt(env2.gain, MIN_EXP_GAIN, t2);
        linRampAt(env2.gain, p.peakGain, t2 + 0.003);
        expRampAt(env2.gain, MIN_EXP_GAIN, endAt);
        linRampAt(env2.gain, 0, endAt + 0.006);

        const sEnv = activeCtx.createGain();
        setParamAt(sEnv.gain, MIN_EXP_GAIN, t2 + 0.008);
        linRampAt(sEnv.gain, p.peakGain * 0.24, t2 + 0.012);
        expRampAt(sEnv.gain, MIN_EXP_GAIN, endAt);
        linRampAt(sEnv.gain, 0, endAt + 0.006);

        pop2.connect(env2);
        sparkle.connect(sEnv);
        const pan2 = connectWithOptionalPan(activeCtx, env2, destination, 0.1, t2);
        sEnv.connect(pan2 ?? destination);

        bindAutoCleanup(pop2, [pop2, env2, pan2]);
        bindAutoCleanup(sparkle, [sparkle, sEnv]);
        pop2.start(t2);
        sparkle.start(t2 + 0.008);
        pop2.stop(endAt + 0.014);
        sparkle.stop(endAt + 0.014);
      } catch {}
    },

    /**
     * 22. 【留念对线】劈砍音效:
     *     Sharp cyber-blade air whoosh + metallic slash transient; when `boosted === true`
     *     (2-HP crit from 冰美式 / 修仙烈火 / 429过载), adds heavy 808 sub-punch + fiery harmonic ring!
     */
    playStrikeSlash(boosted = false): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeStrikeSlashParams(boosted);
      const endAt = now + p.durationSec;

      try {
        const paperBuf = getNoiseBuffer(activeCtx, "paper");
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");

        // Layer A: Cyber-blade air whoosh + metallic slash transient
        if (
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const whooshSrc = activeCtx.createBufferSource();
          whooshSrc.buffer = paperBuf;
          setParamAt(whooshSrc.playbackRate, p.boosted ? 1.48 : 1.26, now);

          const whooshBp = activeCtx.createBiquadFilter();
          whooshBp.type = "bandpass";
          setParamAt(whooshBp.Q, 2.4, now);
          setParamAt(whooshBp.frequency, p.whooshStartHz, now);
          expRampAt(whooshBp.frequency, p.whooshEndHz, now + 0.145);

          const whooshEnv = activeCtx.createGain();
          setParamAt(whooshEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(whooshEnv.gain, p.peakGain, now + 0.01);
          expRampAt(whooshEnv.gain, MIN_EXP_GAIN, now + 0.165);
          linRampAt(whooshEnv.gain, 0, now + 0.172);

          whooshSrc.connect(whooshBp);
          whooshBp.connect(whooshEnv);
          const whooshPan = connectWithOptionalPan(activeCtx, whooshEnv, destination, -0.18, now);
          bindAutoCleanup(whooshSrc, [whooshSrc, whooshBp, whooshEnv, whooshPan]);
          whooshSrc.start(now, 0.02);
          whooshSrc.stop(now + 0.185);
        }

        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const edgeSrc = activeCtx.createBufferSource();
          edgeSrc.buffer = crispBuf;
          setParamAt(edgeSrc.playbackRate, p.boosted ? 1.56 : 1.32, now + 0.004);

          const edgeBp = activeCtx.createBiquadFilter();
          edgeBp.type = "bandpass";
          setParamAt(edgeBp.Q, 4.6, now + 0.004);
          setParamAt(edgeBp.frequency, p.boosted ? 4500 : 3850, now + 0.004);

          const edgeEnv = activeCtx.createGain();
          setParamAt(edgeEnv.gain, MIN_EXP_GAIN, now + 0.004);
          linRampAt(edgeEnv.gain, p.peakGain * 0.68, now + 0.007);
          expRampAt(edgeEnv.gain, MIN_EXP_GAIN, now + 0.048);
          linRampAt(edgeEnv.gain, 0, now + 0.054);

          edgeSrc.connect(edgeBp);
          edgeBp.connect(edgeEnv);
          const edgePan = connectWithOptionalPan(activeCtx, edgeEnv, destination, 0.2, now + 0.004);
          bindAutoCleanup(edgeSrc, [edgeSrc, edgeBp, edgeEnv, edgePan]);
          edgeSrc.start(now + 0.004, 0.07);
          edgeSrc.stop(now + 0.064);
        }

        // Layer B: Downward metallic blade bite
        const bladeOsc = activeCtx.createOscillator();
        bladeOsc.type = p.boosted ? "sawtooth" : "triangle";
        setParamAt(bladeOsc.frequency, p.bladeStartHz, now);
        expRampAt(bladeOsc.frequency, p.bladeEndHz, now + 0.115);

        const bladeEnv = activeCtx.createGain();
        setParamAt(bladeEnv.gain, MIN_EXP_GAIN, now);
        linRampAt(bladeEnv.gain, p.peakGain * 0.78, now + 0.004);
        expRampAt(bladeEnv.gain, MIN_EXP_GAIN, now + 0.13);
        linRampAt(bladeEnv.gain, 0, now + 0.138);

        if (typeof activeCtx.createBiquadFilter === "function") {
          const bladeLp = activeCtx.createBiquadFilter();
          bladeLp.type = "lowpass";
          setParamAt(bladeLp.Q, 2.2, now);
          setParamAt(bladeLp.frequency, p.boosted ? 4800 : 3400, now);
          expRampAt(bladeLp.frequency, 720, now + 0.13);
          bladeOsc.connect(bladeLp);
          bladeLp.connect(bladeEnv);
          bindAutoCleanup(bladeOsc, [bladeOsc, bladeLp, bladeEnv]);
        } else {
          bladeOsc.connect(bladeEnv);
          bindAutoCleanup(bladeOsc, [bladeOsc, bladeEnv]);
        }
        bladeEnv.connect(destination);
        bladeOsc.start(now);
        bladeOsc.stop(now + 0.148);

        // Layer C: Tactile sub-bass punch (escalated to heavy 808 slam + fiery harmonic ring when boosted!)
        const subOsc = activeCtx.createOscillator();
        subOsc.type = "sine";
        setParamAt(subOsc.frequency, p.subStartHz, now);
        expRampAt(subOsc.frequency, p.subEndHz, now + (p.boosted ? 0.19 : 0.11));

        const subEnv = activeCtx.createGain();
        const subDur = p.boosted ? 0.22 : 0.125;
        setParamAt(subEnv.gain, MIN_EXP_GAIN, now);
        linRampAt(subEnv.gain, p.subGain, now + 0.003);
        expRampAt(subEnv.gain, MIN_EXP_GAIN, now + subDur);
        linRampAt(subEnv.gain, 0, now + subDur + 0.008);

        subOsc.connect(subEnv);
        subEnv.connect(destination);
        bindAutoCleanup(subOsc, [subOsc, subEnv]);
        subOsc.start(now);
        subOsc.stop(now + subDur + 0.018);

        if (p.boosted && p.fieryRingNotesHz.length > 0) {
          p.fieryRingNotesHz.forEach((freq, idx) => {
            const ringAt = now + 0.018 + idx * 0.014;
            const ringOsc = activeCtx.createOscillator();
            ringOsc.type = idx === 0 ? "sawtooth" : "triangle";
            setParamAt(ringOsc.frequency, freq, ringAt);

            const ringGain = activeCtx.createGain();
            const weight = (0.092 / Math.sqrt(p.fieryRingNotesHz.length)) * (idx === 0 ? 1.1 : 0.9);
            setParamAt(ringGain.gain, MIN_EXP_GAIN, ringAt);
            linRampAt(ringGain.gain, weight, ringAt + 0.006);
            expRampAt(ringGain.gain, MIN_EXP_GAIN, endAt);
            linRampAt(ringGain.gain, 0, endAt + 0.008);

            ringOsc.connect(ringGain);
            const ringPan = connectWithOptionalPan(
              activeCtx,
              ringGain,
              destination,
              (idx - 1) * 0.22,
              ringAt
            );
            bindAutoCleanup(ringOsc, [ringOsc, ringGain, ringPan]);
            ringOsc.start(ringAt);
            ringOsc.stop(endAt + 0.018);
          });
        }
      } catch {}
    },

    /**
     * 23. 【小而美免责】格挡剑鸣:
     *     Crisp high-carbon steel parry ring (E5/B5/F#6) + nimble sidestep air sweep;
     *     when `autoShield === true` (`传家宝防抖盾` / `八阵绿灯`), adds a cyber-radar confirmation ping!
     */
    playDodgeParry(autoShield = false): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeDodgeParryParams(autoShield);
      const endAt = now + p.durationSec;

      try {
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        const paperBuf = getNoiseBuffer(activeCtx, "paper");

        // Layer A: Crisp steel spark transient + E5/B5/F#6 high-carbon parry ring
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const sparkSrc = activeCtx.createBufferSource();
          sparkSrc.buffer = crispBuf;
          setParamAt(sparkSrc.playbackRate, 1.52, now);

          const sparkBp = activeCtx.createBiquadFilter();
          sparkBp.type = "bandpass";
          setParamAt(sparkBp.Q, 5.4, now);
          setParamAt(sparkBp.frequency, 4400, now);

          const sparkEnv = activeCtx.createGain();
          setParamAt(sparkEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(sparkEnv.gain, 0.088, now + 0.0018);
          expRampAt(sparkEnv.gain, MIN_EXP_GAIN, now + 0.026);
          linRampAt(sparkEnv.gain, 0, now + 0.03);

          sparkSrc.connect(sparkBp);
          sparkBp.connect(sparkEnv);
          sparkEnv.connect(destination);
          bindAutoCleanup(sparkSrc, [sparkSrc, sparkBp, sparkEnv]);
          sparkSrc.start(now, 0.04);
          sparkSrc.stop(now + 0.038);
        }

        p.parryRingNotesHz.forEach((freq, idx) => {
          const startAt = now + idx * 0.006;
          const osc = activeCtx.createOscillator();
          osc.type = idx === 0 ? "triangle" : "sine";
          setParamAt(osc.frequency, freq * (idx === 1 ? 1.0015 : 1), startAt);

          const env = activeCtx.createGain();
          const weight = p.peakGain * (idx === 0 ? 0.65 : idx === 1 ? 0.52 : 0.36);
          const ringEnd = now + 0.215;
          setParamAt(env.gain, MIN_EXP_GAIN, startAt);
          linRampAt(env.gain, weight, startAt + 0.0025);
          expRampAt(env.gain, MIN_EXP_GAIN, ringEnd);
          linRampAt(env.gain, 0, ringEnd + 0.006);

          osc.connect(env);
          const panNode = connectWithOptionalPan(
            activeCtx,
            env,
            destination,
            (idx - 1) * 0.18,
            startAt
          );
          bindAutoCleanup(osc, [osc, env, panNode]);
          osc.start(startAt);
          osc.stop(ringEnd + 0.015);
        });

        // Layer B: Nimble sidestep air sweep
        if (
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const stepSrc = activeCtx.createBufferSource();
          stepSrc.buffer = paperBuf;
          setParamAt(stepSrc.playbackRate, 1.34, now + 0.008);

          const stepBp = activeCtx.createBiquadFilter();
          stepBp.type = "bandpass";
          setParamAt(stepBp.Q, 1.9, now + 0.008);
          setParamAt(stepBp.frequency, p.sidestepStartHz, now + 0.008);
          expRampAt(stepBp.frequency, p.sidestepPeakHz, now + 0.068);
          expRampAt(stepBp.frequency, 920, now + 0.165);

          const stepEnv = activeCtx.createGain();
          setParamAt(stepEnv.gain, MIN_EXP_GAIN, now + 0.008);
          linRampAt(stepEnv.gain, 0.095, now + 0.026);
          expRampAt(stepEnv.gain, MIN_EXP_GAIN, now + 0.17);
          linRampAt(stepEnv.gain, 0, now + 0.176);

          stepSrc.connect(stepBp);
          stepBp.connect(stepEnv);
          const stepPan = connectWithOptionalPan(activeCtx, stepEnv, destination, 0.26, now + 0.008);
          bindAutoCleanup(stepSrc, [stepSrc, stepBp, stepEnv, stepPan]);
          stepSrc.start(now + 0.008, 0.09);
          stepSrc.stop(now + 0.186);
        }

        // Layer C: Clean cyber-radar confirmation ping when autoShield === true
        if (p.autoShield && p.radarPingNotesHz.length > 0) {
          p.radarPingNotesHz.forEach((freq, idx) => {
            const pingAt = now + 0.042 + idx * 0.054;
            const radarOsc = activeCtx.createOscillator();
            radarOsc.type = "sine";
            setParamAt(radarOsc.frequency, freq, pingAt);

            const radarEnv = activeCtx.createGain();
            setParamAt(radarEnv.gain, MIN_EXP_GAIN, pingAt);
            linRampAt(radarEnv.gain, idx === 1 ? 0.088 : 0.072, pingAt + 0.003);
            expRampAt(radarEnv.gain, MIN_EXP_GAIN, endAt);
            linRampAt(radarEnv.gain, 0, endAt + 0.006);

            radarOsc.connect(radarEnv);
            const radarPan = connectWithOptionalPan(
              activeCtx,
              radarEnv,
              destination,
              idx === 0 ? -0.14 : 0.16,
              pingAt
            );
            bindAutoCleanup(radarOsc, [radarOsc, radarEnv, radarPan]);
            radarOsc.start(pingAt);
            radarOsc.stop(endAt + 0.015);
          });
        }
      } catch {}
    },

    /**
     * 24. 【枸杞保温杯】泡茶回血音:
     *     Warm tea-bubble filtered noise transient + soothing ascending D-major healing chime
     *     (D4 -> F#4 -> A4 -> D5).
     */
    playPeachHeal(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computePeachHealParams();
      const endAt = now + p.durationSec;

      try {
        const paperBuf = getNoiseBuffer(activeCtx, "paper");

        // Layer A: Warm tea-water pour / bubble filtered noise + organic water droplet pops
        if (
          paperBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const teaSrc = activeCtx.createBufferSource();
          teaSrc.buffer = paperBuf;
          setParamAt(teaSrc.playbackRate, 0.94, now);

          const teaBp = activeCtx.createBiquadFilter();
          teaBp.type = "bandpass";
          setParamAt(teaBp.Q, 4.8, now);
          setParamAt(teaBp.frequency, 660, now);
          expRampAt(teaBp.frequency, 1280, now + 0.13);

          const teaEnv = activeCtx.createGain();
          setParamAt(teaEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(teaEnv.gain, 0.078, now + 0.018);
          expRampAt(teaEnv.gain, MIN_EXP_GAIN, now + 0.145);
          linRampAt(teaEnv.gain, 0, now + 0.152);

          teaSrc.connect(teaBp);
          teaBp.connect(teaEnv);
          teaEnv.connect(destination);
          bindAutoCleanup(teaSrc, [teaSrc, teaBp, teaEnv]);
          teaSrc.start(now, 0.06);
          teaSrc.stop(now + 0.162);
        }

        p.bubbleFreqsHz.forEach((baseHz, idx) => {
          const bAt = now + idx * 0.038;
          const bubOsc = activeCtx.createOscillator();
          bubOsc.type = "sine";
          setParamAt(bubOsc.frequency, baseHz, bAt);
          expRampAt(bubOsc.frequency, baseHz * 1.52, bAt + 0.036);

          const bubEnv = activeCtx.createGain();
          setParamAt(bubEnv.gain, MIN_EXP_GAIN, bAt);
          linRampAt(bubEnv.gain, 0.055, bAt + 0.004);
          expRampAt(bubEnv.gain, MIN_EXP_GAIN, bAt + 0.044);
          linRampAt(bubEnv.gain, 0, bAt + 0.05);

          bubOsc.connect(bubEnv);
          const bubPan = connectWithOptionalPan(
            activeCtx,
            bubEnv,
            destination,
            (idx - 1) * 0.14,
            bAt
          );
          bindAutoCleanup(bubOsc, [bubOsc, bubEnv, bubPan]);
          bubOsc.start(bAt);
          bubOsc.stop(bAt + 0.058);
        });

        // Layer B: Warm D3 foundation + soothing ascending D4 -> F#4 -> A4 -> D5 healing chime
        const warmPad = activeCtx.createOscillator();
        warmPad.type = "sine";
        setParamAt(warmPad.frequency, 146.83, now + 0.02);

        const padEnv = activeCtx.createGain();
        setParamAt(padEnv.gain, MIN_EXP_GAIN, now + 0.02);
        linRampAt(padEnv.gain, 0.082, now + 0.065);
        expRampAt(padEnv.gain, MIN_EXP_GAIN, endAt);
        linRampAt(padEnv.gain, 0, endAt + 0.008);

        warmPad.connect(padEnv);
        padEnv.connect(destination);
        bindAutoCleanup(warmPad, [warmPad, padEnv]);
        warmPad.start(now + 0.02);
        warmPad.stop(endAt + 0.018);

        p.chimeNotesHz.forEach((freq, idx) => {
          const noteAt = now + 0.028 + idx * p.staggerSec;
          const tri = activeCtx.createOscillator();
          tri.type = "triangle";
          setParamAt(tri.frequency, freq, noteAt);

          const octave = activeCtx.createOscillator();
          octave.type = "sine";
          setParamAt(octave.frequency, freq * 2, noteAt);

          const env = activeCtx.createGain();
          const peak = idx === 3 ? p.peakGain : p.peakGain * 0.84;
          setParamAt(env.gain, MIN_EXP_GAIN, noteAt);
          linRampAt(env.gain, peak, noteAt + 0.008);
          expRampAt(env.gain, MIN_EXP_GAIN, endAt);
          linRampAt(env.gain, 0, endAt + 0.008);

          const octEnv = activeCtx.createGain();
          setParamAt(octEnv.gain, MIN_EXP_GAIN, noteAt);
          linRampAt(octEnv.gain, peak * 0.24, noteAt + 0.006);
          expRampAt(octEnv.gain, MIN_EXP_GAIN, endAt);
          linRampAt(octEnv.gain, 0, endAt + 0.008);

          if (typeof activeCtx.createBiquadFilter === "function") {
            const lp = activeCtx.createBiquadFilter();
            lp.type = "lowpass";
            setParamAt(lp.frequency, 2650, noteAt);
            tri.connect(lp);
            lp.connect(env);
            bindAutoCleanup(tri, [tri, lp, env]);
          } else {
            tri.connect(env);
            bindAutoCleanup(tri, [tri, env]);
          }
          octave.connect(octEnv);

          const panNode = connectWithOptionalPan(
            activeCtx,
            env,
            destination,
            (idx - 1.5) * 0.16,
            noteAt
          );
          octEnv.connect(panNode ?? destination);
          bindAutoCleanup(octave, [octave, octEnv, panNode]);

          tri.start(noteAt);
          octave.start(noteAt);
          tri.stop(endAt + 0.018);
          octave.stop(endAt + 0.018);
        });
      } catch {}
    },

    /**
     * 25. 【凌晨冰美式】蓄力暴击音:
     *     Crisp ice-glass clink transient + rising high-voltage synth charge swell.
     */
    playEspressoBoost(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeEspressoBoostParams();
      const endAt = now + p.durationSec;

      try {
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");

        // Layer A: Crisp ice-cube-against-glass clink transients (0ms & +44ms)
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const iceSrc = activeCtx.createBufferSource();
          iceSrc.buffer = crispBuf;
          setParamAt(iceSrc.playbackRate, 1.58, now);

          const iceBp = activeCtx.createBiquadFilter();
          iceBp.type = "bandpass";
          setParamAt(iceBp.Q, 5.6, now);
          setParamAt(iceBp.frequency, 4800, now);

          const iceEnv = activeCtx.createGain();
          setParamAt(iceEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(iceEnv.gain, 0.076, now + 0.002);
          expRampAt(iceEnv.gain, MIN_EXP_GAIN, now + 0.032);
          linRampAt(iceEnv.gain, 0, now + 0.036);

          iceSrc.connect(iceBp);
          iceBp.connect(iceEnv);
          iceEnv.connect(destination);
          bindAutoCleanup(iceSrc, [iceSrc, iceBp, iceEnv]);
          iceSrc.start(now, 0.12);
          iceSrc.stop(now + 0.044);
        }

        p.iceClinkNotesHz.forEach((freq, idx) => {
          const clinkAt = now + (idx === 2 ? 0.044 : idx * 0.012);
          const clinkOsc = activeCtx.createOscillator();
          clinkOsc.type = "sine";
          setParamAt(clinkOsc.frequency, freq, clinkAt);

          const clinkEnv = activeCtx.createGain();
          setParamAt(clinkEnv.gain, MIN_EXP_GAIN, clinkAt);
          linRampAt(clinkEnv.gain, 0.068 - idx * 0.012, clinkAt + 0.002);
          expRampAt(clinkEnv.gain, MIN_EXP_GAIN, clinkAt + 0.095);
          linRampAt(clinkEnv.gain, 0, clinkAt + 0.102);

          clinkOsc.connect(clinkEnv);
          const panNode = connectWithOptionalPan(
            activeCtx,
            clinkEnv,
            destination,
            (idx - 1) * 0.22,
            clinkAt
          );
          bindAutoCleanup(clinkOsc, [clinkOsc, clinkEnv, panNode]);
          clinkOsc.start(clinkAt);
          clinkOsc.stop(clinkAt + 0.112);
        });

        // Layer B: Rising high-voltage synth charge swell (D3 -> D5 & A3 -> A5)
        const chargeStart = now + 0.022;
        const chargePeakAt = now + 0.26;

        const chargeBus = activeCtx.createGain();
        setParamAt(chargeBus.gain, MIN_EXP_GAIN, chargeStart);
        linRampAt(chargeBus.gain, p.peakGain, chargePeakAt);
        expRampAt(chargeBus.gain, MIN_EXP_GAIN, endAt);
        linRampAt(chargeBus.gain, 0, endAt + 0.008);

        let chargeFilter: BiquadFilterNode | null = null;
        if (typeof activeCtx.createBiquadFilter === "function") {
          chargeFilter = activeCtx.createBiquadFilter();
          chargeFilter.type = "lowpass";
          setParamAt(chargeFilter.Q, 2.8, chargeStart);
          setParamAt(chargeFilter.frequency, p.filterStartHz, chargeStart);
          expRampAt(chargeFilter.frequency, p.filterPeakHz, chargePeakAt);
          expRampAt(chargeFilter.frequency, 1800, endAt);
          chargeFilter.connect(chargeBus);
        }
        chargeBus.connect(destination);

        const chargeTarget = chargeFilter ?? chargeBus;
        const sawCharge = activeCtx.createOscillator();
        sawCharge.type = "sawtooth";
        setParamAt(sawCharge.frequency, p.chargeStartHz, chargeStart);
        expRampAt(sawCharge.frequency, p.chargeEndHz, chargePeakAt);

        const fifthCharge = activeCtx.createOscillator();
        fifthCharge.type = "triangle";
        setParamAt(fifthCharge.frequency, p.chargeStartHz * 1.5, chargeStart);
        expRampAt(fifthCharge.frequency, p.chargeEndHz * 1.5, chargePeakAt);

        const sawMix = activeCtx.createGain();
        setParamAt(sawMix.gain, 0.58, chargeStart);
        const fifthMix = activeCtx.createGain();
        setParamAt(fifthMix.gain, 0.48, chargeStart);

        sawCharge.connect(sawMix);
        fifthCharge.connect(fifthMix);
        sawMix.connect(chargeTarget);
        fifthMix.connect(chargeTarget);

        bindAutoCleanup(sawCharge, [sawCharge, sawMix, chargeFilter, chargeBus]);
        bindAutoCleanup(fifthCharge, [fifthCharge, fifthMix]);
        sawCharge.start(chargeStart);
        fifthCharge.start(chargeStart);
        sawCharge.stop(endAt + 0.018);
        fifthCharge.stop(endAt + 0.018);

        // High-voltage D6 ignition lock ping at charge crest
        const lockOsc = activeCtx.createOscillator();
        lockOsc.type = "sine";
        setParamAt(lockOsc.frequency, 1174.66, chargePeakAt - 0.02);

        const lockEnv = activeCtx.createGain();
        setParamAt(lockEnv.gain, MIN_EXP_GAIN, chargePeakAt - 0.02);
        linRampAt(lockEnv.gain, 0.082, chargePeakAt);
        expRampAt(lockEnv.gain, MIN_EXP_GAIN, endAt);
        linRampAt(lockEnv.gain, 0, endAt + 0.006);

        lockOsc.connect(lockEnv);
        lockEnv.connect(destination);
        bindAutoCleanup(lockOsc, [lockOsc, lockEnv]);
        lockOsc.start(chargePeakAt - 0.02);
        lockOsc.stop(endAt + 0.016);
      } catch {}
    },

    /**
     * 26. 【始皇护体符（始皇稳压）】金光碎盾免疫音:
     *     Sovereign bronze gong/bell + crystalline golden shield shatter arpeggio.
     */
    playWardShatter(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeWardShatterParams();
      const endAt = now + p.durationSec;

      try {
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");

        // Layer A: Sovereign imperial sub-impact + bronze gong/bell triad (D3 + A3 + D4)
        const subOsc = activeCtx.createOscillator();
        subOsc.type = "sine";
        setParamAt(subOsc.frequency, p.subStartHz, now);
        expRampAt(subOsc.frequency, p.subEndHz, now + 0.24);

        const subEnv = activeCtx.createGain();
        setParamAt(subEnv.gain, MIN_EXP_GAIN, now);
        linRampAt(subEnv.gain, 0.195, now + 0.004);
        expRampAt(subEnv.gain, MIN_EXP_GAIN, now + 0.27);
        linRampAt(subEnv.gain, 0, now + 0.28);

        subOsc.connect(subEnv);
        subEnv.connect(destination);
        bindAutoCleanup(subOsc, [subOsc, subEnv]);
        subOsc.start(now);
        subOsc.stop(now + 0.295);

        p.gongNotesHz.forEach((freq, idx) => {
          const gongOsc = activeCtx.createOscillator();
          gongOsc.type = idx === 0 ? "triangle" : "sine";
          setParamAt(gongOsc.frequency, freq * (idx === 1 ? 1.003 : 0.998), now);

          const gongEnv = activeCtx.createGain();
          const weight = p.peakGain * (idx === 0 ? 0.62 : idx === 1 ? 0.48 : 0.42);
          setParamAt(gongEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(gongEnv.gain, weight, now + 0.005);
          expRampAt(gongEnv.gain, MIN_EXP_GAIN, endAt);
          linRampAt(gongEnv.gain, 0, endAt + 0.008);

          gongOsc.connect(gongEnv);
          gongEnv.connect(destination);
          bindAutoCleanup(gongOsc, [gongOsc, gongEnv]);
          gongOsc.start(now);
          gongOsc.stop(endAt + 0.018);
        });

        // Layer B: Crystalline golden barrier fracture + 6-note D-Lydian shatter arpeggio
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const burstSrc = activeCtx.createBufferSource();
          burstSrc.buffer = crispBuf;
          setParamAt(burstSrc.playbackRate, 1.46, now + 0.012);

          const burstBp = activeCtx.createBiquadFilter();
          burstBp.type = "bandpass";
          setParamAt(burstBp.Q, 3.8, now + 0.012);
          setParamAt(burstBp.frequency, 4200, now + 0.012);
          expRampAt(burstBp.frequency, 6200, now + 0.14);

          const burstEnv = activeCtx.createGain();
          setParamAt(burstEnv.gain, MIN_EXP_GAIN, now + 0.012);
          linRampAt(burstEnv.gain, 0.092, now + 0.018);
          expRampAt(burstEnv.gain, MIN_EXP_GAIN, now + 0.16);
          linRampAt(burstEnv.gain, 0, now + 0.168);

          burstSrc.connect(burstBp);
          burstBp.connect(burstEnv);
          burstEnv.connect(destination);
          bindAutoCleanup(burstSrc, [burstSrc, burstBp, burstEnv]);
          burstSrc.start(now + 0.012, 0.02);
          burstSrc.stop(now + 0.18);
        }

        const count = p.shatterArpeggioHz.length;
        p.shatterArpeggioHz.forEach((freq, idx) => {
          const shardAt = now + 0.016 + idx * p.staggerSec;
          const shardOsc = activeCtx.createOscillator();
          shardOsc.type = idx % 2 === 0 ? "sine" : "triangle";
          setParamAt(shardOsc.frequency, freq, shardAt);

          const shardEnv = activeCtx.createGain();
          const shardPeak = 0.076 - idx * 0.006;
          setParamAt(shardEnv.gain, MIN_EXP_GAIN, shardAt);
          linRampAt(shardEnv.gain, shardPeak, shardAt + 0.003);
          expRampAt(shardEnv.gain, MIN_EXP_GAIN, endAt);
          linRampAt(shardEnv.gain, 0, endAt + 0.008);

          const pan = count > 1 ? ((idx / (count - 1)) - 0.5) * 0.68 : 0;
          shardOsc.connect(shardEnv);
          const panNode = connectWithOptionalPan(activeCtx, shardEnv, destination, pan, shardAt);
          bindAutoCleanup(shardOsc, [shardOsc, shardEnv, panNode]);
          shardOsc.start(shardAt);
          shardOsc.stop(endAt + 0.018);
        });
      } catch {}
    },

    /**
     * 27. 助战牌手主动技释放音:
     *     Distinct pillar-colored holographic seal chord (`berserk` fiery fifth,
     *     `drama` sharp syncopated sting, `hoarder` magnetic rising triad,
     *     `guardian` warm emerald jade chord).
     */
    playAssistSkill(pillar: AssistPillar = "guardian"): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeAssistSkillParams(pillar);
      const endAt = now + p.durationSec;

      try {
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const sealSrc = activeCtx.createBufferSource();
          sealSrc.buffer = crispBuf;
          setParamAt(sealSrc.playbackRate, p.pillar === "berserk" ? 1.18 : 1.38, now);

          const sealBp = activeCtx.createBiquadFilter();
          sealBp.type = "bandpass";
          setParamAt(sealBp.Q, 3.6, now);
          setParamAt(sealBp.frequency, p.filterCutoffHz * 0.85, now);

          const sealEnv = activeCtx.createGain();
          setParamAt(sealEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(sealEnv.gain, 0.068, now + 0.003);
          expRampAt(sealEnv.gain, MIN_EXP_GAIN, now + 0.045);
          linRampAt(sealEnv.gain, 0, now + 0.052);

          sealSrc.connect(sealBp);
          sealBp.connect(sealEnv);
          sealEnv.connect(destination);
          bindAutoCleanup(sealSrc, [sealSrc, sealBp, sealEnv]);
          sealSrc.start(now, 0.1);
          sealSrc.stop(now + 0.06);
        }

        // Berserk adds a fiery ember sub-thump
        if (p.pillar === "berserk") {
          const emberSub = activeCtx.createOscillator();
          emberSub.type = "sine";
          setParamAt(emberSub.frequency, 108, now);
          expRampAt(emberSub.frequency, 40, now + 0.18);

          const emberEnv = activeCtx.createGain();
          setParamAt(emberEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(emberEnv.gain, 0.185, now + 0.004);
          expRampAt(emberEnv.gain, MIN_EXP_GAIN, now + 0.21);
          linRampAt(emberEnv.gain, 0, now + 0.22);

          emberSub.connect(emberEnv);
          emberEnv.connect(destination);
          bindAutoCleanup(emberSub, [emberSub, emberEnv]);
          emberSub.start(now);
          emberSub.stop(now + 0.235);
        }

        const count = p.chordNotesHz.length;
        const perVoice = p.peakGain / Math.sqrt(Math.max(1, count));

        p.chordNotesHz.forEach((freq, idx) => {
          const offset = p.noteOffsetsSec[idx] ?? idx * 0.024;
          const noteAt = now + offset;
          const noteEnd =
            p.pillar === "drama" && idx < count - 1
              ? Math.min(endAt, noteAt + 0.115)
              : endAt;

          const mainOsc = activeCtx.createOscillator();
          mainOsc.type = p.waveform;
          if (p.pillar === "hoarder") {
            // Magnetic upward pitch-pull into lock
            setParamAt(mainOsc.frequency, freq * 0.86, noteAt);
            expRampAt(mainOsc.frequency, freq, noteAt + 0.032);
          } else {
            setParamAt(mainOsc.frequency, freq, noteAt);
          }

          const shimmerOsc = activeCtx.createOscillator();
          shimmerOsc.type = p.pillar === "berserk" ? "triangle" : "sine";
          setParamAt(
            shimmerOsc.frequency,
            Math.min(3520, freq * (p.pillar === "guardian" ? 2 : 1.003)),
            noteAt
          );

          const vEnv = activeCtx.createGain();
          setParamAt(vEnv.gain, MIN_EXP_GAIN, noteAt);
          linRampAt(vEnv.gain, perVoice, noteAt + 0.005);
          expRampAt(vEnv.gain, MIN_EXP_GAIN, noteEnd);
          linRampAt(vEnv.gain, 0, noteEnd + 0.006);

          const sEnv = activeCtx.createGain();
          setParamAt(sEnv.gain, MIN_EXP_GAIN, noteAt);
          linRampAt(sEnv.gain, perVoice * 0.34, noteAt + 0.004);
          expRampAt(sEnv.gain, MIN_EXP_GAIN, noteEnd);
          linRampAt(sEnv.gain, 0, noteEnd + 0.006);

          if (typeof activeCtx.createBiquadFilter === "function") {
            const lp = activeCtx.createBiquadFilter();
            lp.type = "lowpass";
            setParamAt(lp.Q, p.pillar === "berserk" ? 2.1 : 1.3, noteAt);
            setParamAt(lp.frequency, p.filterCutoffHz, noteAt);
            mainOsc.connect(lp);
            lp.connect(vEnv);
            bindAutoCleanup(mainOsc, [mainOsc, lp, vEnv]);
          } else {
            mainOsc.connect(vEnv);
            bindAutoCleanup(mainOsc, [mainOsc, vEnv]);
          }

          shimmerOsc.connect(sEnv);
          const pan = count > 1 ? ((idx / (count - 1)) - 0.5) * 0.52 : 0;
          const panNode = connectWithOptionalPan(activeCtx, vEnv, destination, pan, noteAt);
          sEnv.connect(panNode ?? destination);
          bindAutoCleanup(shimmerOsc, [shimmerOsc, sEnv, panNode]);

          mainOsc.start(noteAt);
          shimmerOsc.start(noteAt);
          mainOsc.stop(noteEnd + 0.016);
          shimmerOsc.stop(noteEnd + 0.016);
        });
      } catch {}
    },

    /**
     * 28. v2.0 Simultaneous Holo-Unit Clash pre-collision charge (`playClashCharge`):
     *     Escalating D-Major9 / Lydian pull-back tension glide + silicon-wafer
     *     tribulation capacitor arc hum before center-stage impact.
     */
    playClashCharge(roundNumber = 1): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeClashChargeParams(roundNumber);
      const endAt = now + p.durationSec;

      try {
        // Layer A: Coiled low sub-thrum building tension toward collision frame
        const subOsc = activeCtx.createOscillator();
        subOsc.type = "sine";
        setParamAt(subOsc.frequency, p.subPulseHz, now);
        expRampAt(subOsc.frequency, p.subPulseHz * 1.45, endAt);

        const subEnv = activeCtx.createGain();
        setParamAt(subEnv.gain, MIN_EXP_GAIN, now);
        linRampAt(subEnv.gain, p.peakGain * 0.65, endAt - 0.035);
        expRampAt(subEnv.gain, MIN_EXP_GAIN, endAt + 0.012);
        linRampAt(subEnv.gain, 0, endAt + 0.02);

        subOsc.connect(subEnv);
        subEnv.connect(destination);
        bindAutoCleanup(subOsc, [subOsc, subEnv]);
        subOsc.start(now);
        subOsc.stop(endAt + 0.03);

        // Layer B: Dual rising analog tension voices through opening resonant low-pass
        const leadOsc = activeCtx.createOscillator();
        leadOsc.type = "sawtooth";
        setParamAt(leadOsc.frequency, p.chargeStartHz, now);
        expRampAt(leadOsc.frequency, p.chargeEndHz, endAt);

        const fifthOsc = activeCtx.createOscillator();
        fifthOsc.type = "triangle";
        setParamAt(fifthOsc.frequency, p.fifthStartHz, now);
        expRampAt(fifthOsc.frequency, p.fifthEndHz, endAt);

        const chargeEnv = activeCtx.createGain();
        setParamAt(chargeEnv.gain, MIN_EXP_GAIN, now);
        expRampAt(chargeEnv.gain, p.peakGain, endAt - 0.022);
        expRampAt(chargeEnv.gain, MIN_EXP_GAIN, endAt + 0.016);
        linRampAt(chargeEnv.gain, 0, endAt + 0.024);

        if (typeof activeCtx.createBiquadFilter === "function") {
          const lp = activeCtx.createBiquadFilter();
          lp.type = "lowpass";
          setParamAt(lp.Q, 2.8, now);
          setParamAt(lp.frequency, p.filterStartHz, now);
          expRampAt(lp.frequency, p.filterPeakHz, endAt - 0.015);

          leadOsc.connect(lp);
          fifthOsc.connect(lp);
          lp.connect(chargeEnv);
          chargeEnv.connect(destination);
          bindAutoCleanup(leadOsc, [leadOsc, lp, chargeEnv]);
          bindAutoCleanup(fifthOsc, [fifthOsc]);
        } else {
          leadOsc.connect(chargeEnv);
          fifthOsc.connect(chargeEnv);
          chargeEnv.connect(destination);
          bindAutoCleanup(leadOsc, [leadOsc, chargeEnv]);
          bindAutoCleanup(fifthOsc, [fifthOsc]);
        }

        leadOsc.start(now);
        fifthOsc.start(now);
        leadOsc.stop(endAt + 0.032);
        fifthOsc.stop(endAt + 0.032);

        // Layer C: High-voltage tribulation capacitor sizzle sweep
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const arcSrc = activeCtx.createBufferSource();
          arcSrc.buffer = crispBuf;
          setParamAt(arcSrc.playbackRate, 1.15, now);
          linRampAt(arcSrc.playbackRate, 1.55, endAt);

          const arcBp = activeCtx.createBiquadFilter();
          arcBp.type = "bandpass";
          setParamAt(arcBp.Q, 4.2, now);
          setParamAt(arcBp.frequency, p.arcBandpassHz * 0.72, now);
          expRampAt(arcBp.frequency, p.arcBandpassHz * 1.28, endAt);

          const arcEnv = activeCtx.createGain();
          setParamAt(arcEnv.gain, MIN_EXP_GAIN, now);
          expRampAt(arcEnv.gain, p.peakGain * 0.42, endAt - 0.02);
          expRampAt(arcEnv.gain, MIN_EXP_GAIN, endAt + 0.012);
          linRampAt(arcEnv.gain, 0, endAt + 0.02);

          arcSrc.connect(arcBp);
          arcBp.connect(arcEnv);
          arcEnv.connect(destination);
          bindAutoCleanup(arcSrc, [arcSrc, arcBp, arcEnv]);
          arcSrc.start(now, 0.04);
          arcSrc.stop(endAt + 0.028);
        }
      } catch {}
    },

    /**
     * 29. v2.0 Holo-Unit center-stage heavy collision (`playClashImpact`):
     *     4-tier 808 sub-drop + silicon-wafer crack + verdict-specific harmonic signature
     *     (`counter` armor-piercing cleave, `star` gilded anvil crush,
     *      `standoff` twin metallic parry + rolling thunder, `sudden_death` judgment bolt).
     */
    playClashImpact(
      tier: ClashImpactTier = 2,
      verdict: ClashVerdict = "star"
    ): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeClashImpactParams(tier, verdict);
      const endAt = now + p.durationSec;

      try {
        // Layer A: Heavy 808 sub-drop punch scaled by tier 1..4
        const subOsc = activeCtx.createOscillator();
        subOsc.type = "sine";
        setParamAt(subOsc.frequency, p.subStartHz, now);
        expRampAt(subOsc.frequency, p.subEndHz, now + Math.min(0.28, p.durationSec * 0.75));

        const subEnv = activeCtx.createGain();
        setParamAt(subEnv.gain, MIN_EXP_GAIN, now);
        linRampAt(subEnv.gain, p.subGain, now + 0.004);
        expRampAt(subEnv.gain, MIN_EXP_GAIN, now + Math.min(0.36, p.durationSec * 0.88));
        linRampAt(subEnv.gain, 0, now + Math.min(0.37, p.durationSec * 0.92));

        subOsc.connect(subEnv);
        subEnv.connect(destination);
        bindAutoCleanup(subOsc, [subOsc, subEnv]);
        subOsc.start(now);
        subOsc.stop(now + Math.min(0.39, p.durationSec * 0.95));

        // Layer B: Silicon-wafer crack / thunder transient burst
        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const crackSrc = activeCtx.createBufferSource();
          crackSrc.buffer = crispBuf;
          setParamAt(
            crackSrc.playbackRate,
            p.verdict === "counter" || p.verdict === "sudden_death" ? 1.42 : 1.16,
            now
          );

          const crackFilter = activeCtx.createBiquadFilter();
          crackFilter.type = "bandpass";
          setParamAt(crackFilter.Q, p.verdict === "standoff" ? 4.4 : 2.6, now);
          setParamAt(crackFilter.frequency, p.crackCutoffHz, now);
          expRampAt(crackFilter.frequency, Math.max(580, p.crackCutoffHz * 0.34), now + 0.11);

          const crackEnv = activeCtx.createGain();
          setParamAt(crackEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(crackEnv.gain, 0.068 + p.tier * 0.022, now + 0.003);
          expRampAt(crackEnv.gain, MIN_EXP_GAIN, now + 0.125);
          linRampAt(crackEnv.gain, 0, now + 0.134);

          crackSrc.connect(crackFilter);
          crackFilter.connect(crackEnv);
          crackEnv.connect(destination);
          bindAutoCleanup(crackSrc, [crackSrc, crackFilter, crackEnv]);
          crackSrc.start(now, 0.015);
          crackSrc.stop(now + 0.145);
        }

        // Layer C: Armor-piercing blade sweep for `counter` & `sudden_death`
        if (p.bladeSweepStartHz !== null && p.bladeSweepEndHz !== null) {
          const bladeOsc = activeCtx.createOscillator();
          bladeOsc.type = "sawtooth";
          setParamAt(bladeOsc.frequency, p.bladeSweepStartHz, now);
          expRampAt(bladeOsc.frequency, p.bladeSweepEndHz, now + 0.135);

          const bladeEnv = activeCtx.createGain();
          setParamAt(bladeEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(bladeEnv.gain, p.peakGain * 0.78, now + 0.004);
          expRampAt(bladeEnv.gain, MIN_EXP_GAIN, now + 0.15);
          linRampAt(bladeEnv.gain, 0, now + 0.158);

          if (typeof activeCtx.createBiquadFilter === "function") {
            const bladeLp = activeCtx.createBiquadFilter();
            bladeLp.type = "lowpass";
            setParamAt(bladeLp.Q, 3.1, now);
            setParamAt(bladeLp.frequency, p.crackCutoffHz, now);
            expRampAt(bladeLp.frequency, 920, now + 0.15);

            bladeOsc.connect(bladeLp);
            bladeLp.connect(bladeEnv);
            bladeEnv.connect(destination);
            bindAutoCleanup(bladeOsc, [bladeOsc, bladeLp, bladeEnv]);
          } else {
            bladeOsc.connect(bladeEnv);
            bladeEnv.connect(destination);
            bindAutoCleanup(bladeOsc, [bladeOsc, bladeEnv]);
          }
          bladeOsc.start(now);
          bladeOsc.stop(now + 0.172);
        }

        // Layer D: Standoff adds coiled thunder-pool secondary pulse (+1 carryover thunder)
        if (p.verdict === "standoff") {
          const rollAt = now + 0.085;
          const rollOsc = activeCtx.createOscillator();
          rollOsc.type = "triangle";
          setParamAt(rollOsc.frequency, 98.0, rollAt);
          expRampAt(rollOsc.frequency, 55.0, endAt);

          const rollEnv = activeCtx.createGain();
          setParamAt(rollEnv.gain, MIN_EXP_GAIN, rollAt);
          linRampAt(rollEnv.gain, p.peakGain * 0.66, rollAt + 0.018);
          expRampAt(rollEnv.gain, MIN_EXP_GAIN, endAt);
          linRampAt(rollEnv.gain, 0, endAt + 0.008);

          rollOsc.connect(rollEnv);
          rollEnv.connect(destination);
          bindAutoCleanup(rollOsc, [rollOsc, rollEnv]);
          rollOsc.start(rollAt);
          rollOsc.stop(endAt + 0.02);
        }

        // Layer E: Verdict harmonic chord / anvil voices
        const count = p.chordNotesHz.length;
        const perVoice = p.peakGain / Math.sqrt(Math.max(1, count));
        p.chordNotesHz.forEach((freq, idx) => {
          const stagger =
            p.verdict === "counter"
              ? idx * 0.014
              : p.verdict === "standoff"
                ? (idx % 2) * 0.026
                : idx * 0.009;
          const vAt = now + stagger;

          const voiceOsc = activeCtx.createOscillator();
          voiceOsc.type = idx === 0 && p.tier >= 3 ? "sawtooth" : p.waveform;
          setParamAt(
            voiceOsc.frequency,
            freq * (idx % 2 === 0 ? 1.002 : 0.998),
            vAt
          );

          const voiceEnv = activeCtx.createGain();
          setParamAt(voiceEnv.gain, MIN_EXP_GAIN, vAt);
          linRampAt(voiceEnv.gain, perVoice, vAt + 0.004);
          expRampAt(voiceEnv.gain, MIN_EXP_GAIN, endAt);
          linRampAt(voiceEnv.gain, 0, endAt + 0.008);

          if (typeof activeCtx.createBiquadFilter === "function") {
            const lp = activeCtx.createBiquadFilter();
            lp.type = "lowpass";
            setParamAt(lp.Q, 1.5, vAt);
            setParamAt(lp.frequency, p.crackCutoffHz, vAt);
            expRampAt(lp.frequency, 1100, endAt);
            voiceOsc.connect(lp);
            lp.connect(voiceEnv);
            const pan = count > 1 ? ((idx / (count - 1)) - 0.5) * 0.62 : 0;
            const panNode = connectWithOptionalPan(activeCtx, voiceEnv, destination, pan, vAt);
            bindAutoCleanup(voiceOsc, [voiceOsc, lp, voiceEnv, panNode]);
          } else {
            voiceOsc.connect(voiceEnv);
            const pan = count > 1 ? ((idx / (count - 1)) - 0.5) * 0.62 : 0;
            const panNode = connectWithOptionalPan(activeCtx, voiceEnv, destination, pan, vAt);
            bindAutoCleanup(voiceOsc, [voiceOsc, voiceEnv, panNode]);
          }

          voiceOsc.start(vAt);
          voiceOsc.stop(endAt + 0.02);
        });
      } catch {}
    },

    /**
     * 30. 【始皇滤波】 sovereign war-horn + capacitor surge swell (`playAllInHorn`):
     *     Seismic war-drum lock + sovereign D2/A2/D3/F#3 brass horn + rising D4->D5
     *     overload glide + jade-gold seal chime (~540ms).
     */
    playAllInHorn(): void {
      const ready = prepareForPlay();
      if (!ready) return;
      const { context: activeCtx, destination, now } = ready;
      const p = computeAllInHornParams();
      const endAt = now + p.durationSec;

      try {
        // Layer A: Heavy breaker throw & war-drum sub-drop
        const drumOsc = activeCtx.createOscillator();
        drumOsc.type = "sine";
        setParamAt(drumOsc.frequency, p.subStartHz, now);
        expRampAt(drumOsc.frequency, p.subEndHz, now + 0.28);

        const drumEnv = activeCtx.createGain();
        setParamAt(drumEnv.gain, MIN_EXP_GAIN, now);
        linRampAt(drumEnv.gain, p.subGain, now + 0.005);
        expRampAt(drumEnv.gain, MIN_EXP_GAIN, now + 0.36);
        linRampAt(drumEnv.gain, 0, now + 0.37);

        drumOsc.connect(drumEnv);
        drumEnv.connect(destination);
        bindAutoCleanup(drumOsc, [drumOsc, drumEnv]);
        drumOsc.start(now);
        drumOsc.stop(now + 0.385);

        const crispBuf = getNoiseBuffer(activeCtx, "crisp");
        if (
          crispBuf &&
          typeof activeCtx.createBufferSource === "function" &&
          typeof activeCtx.createBiquadFilter === "function"
        ) {
          const clickSrc = activeCtx.createBufferSource();
          clickSrc.buffer = crispBuf;
          setParamAt(clickSrc.playbackRate, 1.32, now);

          const clickBp = activeCtx.createBiquadFilter();
          clickBp.type = "bandpass";
          setParamAt(clickBp.Q, 3.4, now);
          setParamAt(clickBp.frequency, 2850, now);

          const clickEnv = activeCtx.createGain();
          setParamAt(clickEnv.gain, MIN_EXP_GAIN, now);
          linRampAt(clickEnv.gain, 0.088, now + 0.003);
          expRampAt(clickEnv.gain, MIN_EXP_GAIN, now + 0.055);
          linRampAt(clickEnv.gain, 0, now + 0.062);

          clickSrc.connect(clickBp);
          clickBp.connect(clickEnv);
          clickEnv.connect(destination);
          bindAutoCleanup(clickSrc, [clickSrc, clickBp, clickEnv]);
          clickSrc.start(now, 0.02);
          clickSrc.stop(now + 0.072);
        }

        // Layer B: Sovereign D2 / A2 / D3 / F#3 low-brass horn swell
        const hornCount = p.hornNotesHz.length;
        const hornVoiceGain = p.peakGain / Math.sqrt(hornCount);
        p.hornNotesHz.forEach((freq, idx) => {
          const sawOsc = activeCtx.createOscillator();
          sawOsc.type = "sawtooth";
          setParamAt(sawOsc.frequency, freq * 0.996, now + 0.012);
          expRampAt(sawOsc.frequency, freq, now + 0.075);

          const triOsc = activeCtx.createOscillator();
          triOsc.type = "triangle";
          setParamAt(triOsc.frequency, freq * 1.004, now + 0.012);

          const hEnv = activeCtx.createGain();
          setParamAt(hEnv.gain, MIN_EXP_GAIN, now + 0.012);
          linRampAt(hEnv.gain, hornVoiceGain, now + 0.095);
          expRampAt(hEnv.gain, MIN_EXP_GAIN, endAt);
          linRampAt(hEnv.gain, 0, endAt + 0.01);

          const pan = ((idx / (hornCount - 1)) - 0.5) * 0.56;
          if (typeof activeCtx.createBiquadFilter === "function") {
            const brassLp = activeCtx.createBiquadFilter();
            brassLp.type = "lowpass";
            setParamAt(brassLp.Q, 2.2, now + 0.012);
            setParamAt(brassLp.frequency, 420, now + 0.012);
            expRampAt(brassLp.frequency, 2450, now + 0.22);
            expRampAt(brassLp.frequency, 920, endAt);

            sawOsc.connect(brassLp);
            triOsc.connect(brassLp);
            brassLp.connect(hEnv);
            const panNode = connectWithOptionalPan(activeCtx, hEnv, destination, pan, now + 0.012);
            bindAutoCleanup(sawOsc, [sawOsc, brassLp, hEnv, panNode]);
            bindAutoCleanup(triOsc, [triOsc]);
          } else {
            sawOsc.connect(hEnv);
            triOsc.connect(hEnv);
            const panNode = connectWithOptionalPan(activeCtx, hEnv, destination, pan, now + 0.012);
            bindAutoCleanup(sawOsc, [sawOsc, hEnv, panNode]);
            bindAutoCleanup(triOsc, [triOsc]);
          }

          sawOsc.start(now + 0.012);
          triOsc.start(now + 0.012);
          sawOsc.stop(endAt + 0.022);
          triOsc.stop(endAt + 0.022);
        });

        // Layer C: High-voltage capacitor octave glide + jade-gold seal lock chime
        const glideOsc = activeCtx.createOscillator();
        glideOsc.type = "triangle";
        setParamAt(glideOsc.frequency, p.glideStartHz, now + 0.04);
        expRampAt(glideOsc.frequency, p.glideEndHz, now + 0.26);

        const glideEnv = activeCtx.createGain();
        setParamAt(glideEnv.gain, MIN_EXP_GAIN, now + 0.04);
        linRampAt(glideEnv.gain, 0.068, now + 0.24);
        expRampAt(glideEnv.gain, MIN_EXP_GAIN, now + 0.34);
        linRampAt(glideEnv.gain, 0, now + 0.35);

        glideOsc.connect(glideEnv);
        glideEnv.connect(destination);
        bindAutoCleanup(glideOsc, [glideOsc, glideEnv]);
        glideOsc.start(now + 0.04);
        glideOsc.stop(now + 0.365);

        p.sealChimeHz.forEach((chimeHz, idx) => {
          const cAt = now + 0.24 + idx * 0.036;
          const chimeOsc = activeCtx.createOscillator();
          chimeOsc.type = "sine";
          setParamAt(chimeOsc.frequency, chimeHz, cAt);

          const chimeEnv = activeCtx.createGain();
          setParamAt(chimeEnv.gain, MIN_EXP_GAIN, cAt);
          linRampAt(chimeEnv.gain, 0.064 - idx * 0.01, cAt + 0.004);
          expRampAt(chimeEnv.gain, MIN_EXP_GAIN, endAt);
          linRampAt(chimeEnv.gain, 0, endAt + 0.008);

          chimeOsc.connect(chimeEnv);
          const panNode = connectWithOptionalPan(
            activeCtx,
            chimeEnv,
            destination,
            idx === 0 ? -0.22 : 0.22,
            cAt
          );
          bindAutoCleanup(chimeOsc, [chimeOsc, chimeEnv, panNode]);
          chimeOsc.start(cAt);
          chimeOsc.stop(endAt + 0.02);
        });
      } catch {}
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      if (activeDefaultEngine === engine) {
        activeDefaultEngine = null;
      }
      if (lazyFallbackEngine === engine) {
        lazyFallbackEngine = null;
      }

      if (visibilityDoc) {
        try {
          visibilityDoc.removeEventListener("visibilitychange", onVisibilityChange);
        } catch {}
      }

      const closingCtx = ctx;
      const closingGain = masterGain;
      const closingComp = masterCompressor;
      ctx = null;
      masterGain = null;
      masterCompressor = null;
      crispNoiseBuffer = null;
      paperNoiseBuffer = null;

      if (closingCtx) {
        try {
          if (typeof closingCtx.removeEventListener === "function") {
            closingCtx.removeEventListener("statechange", handleStateChange);
          }
        } catch {}
        safeDisconnect(closingGain);
        safeDisconnect(closingComp);
        if (closingCtx.state !== "closed" && typeof closingCtx.close === "function") {
          try {
            const p = closingCtx.close();
            if (p && typeof p.catch === "function") {
              void p.catch(() => {});
            }
          } catch {}
        }
      }
    },
  };

  if (options.createContext === undefined && options.visibilityDoc === undefined) {
    activeDefaultEngine = engine;
  }

  return engine;
}

function getDefaultAudioEngine(): TactileAudioEngine {
  if (activeDefaultEngine) {
    return activeDefaultEngine;
  }
  if (!lazyFallbackEngine) {
    lazyFallbackEngine = createAudioEngine();
  }
  return lazyFallbackEngine;
}

/**
 * Standalone helper: Crisp metallic sword-unsheathe / jade chime + warm sub-swell (~380ms)
 * when a real-human opponent enters the duel room or matchmaking connects.
 */
export function playMatchFound(): void {
  getDefaultAudioEngine().playMatchFound();
}

/**
 * Standalone helper: Subtle wooden/mechanical table clock tick on countdown
 * (`urgent = true` for final <= 5s adds a tight higher-pitched double-pulse + low heartbeat thump).
 */
export function playCountdownTick(urgent = false): void {
  getDefaultAudioEngine().playCountdownTick(urgent);
}

/**
 * Standalone helper: Tactical reactor lock snap + brief resonant ping (~160ms)
 * when the live rival banks and locks their thunder pool (`对手已收功锁池`).
 */
export function playOpponentLocked(): void {
  getDefaultAudioEngine().playOpponentLocked();
}

/**
 * Standalone helper: Playful crisp two-tone bubble pop (~140ms)
 * when a live `传音` emote arrives.
 */
export function playEmotePop(): void {
  getDefaultAudioEngine().playEmotePop();
}

/**
 * Standalone helper: 【留念对线】劈砍音效 (`boosted = true` adds 808 crit sub-punch + fiery ring).
 */
export function playStrikeSlash(boosted = false): void {
  getDefaultAudioEngine().playStrikeSlash(boosted);
}

/**
 * Standalone helper: 【小而美免责】格挡剑鸣 (`autoShield = true` adds cyber-radar ping).
 */
export function playDodgeParry(autoShield = false): void {
  getDefaultAudioEngine().playDodgeParry(autoShield);
}

/**
 * Standalone helper: 【枸杞保温杯】泡茶回血音 (`D4 -> F#4 -> A4 -> D5`).
 */
export function playPeachHeal(): void {
  getDefaultAudioEngine().playPeachHeal();
}

/**
 * Standalone helper: 【凌晨冰美式】蓄力暴击音.
 */
export function playEspressoBoost(): void {
  getDefaultAudioEngine().playEspressoBoost();
}

/**
 * Standalone helper: 【始皇护体符（始皇稳压）】金光碎盾免疫音.
 */
export function playWardShatter(): void {
  getDefaultAudioEngine().playWardShatter();
}

/**
 * Standalone helper: 助战道友主动技释放音 (`berserk` | `drama` | `hoarder` | `guardian`).
 */
export function playAssistSkill(pillar?: AssistPillar): void {
  getDefaultAudioEngine().playAssistSkill(pillar);
}

/**
 * Standalone helper: v2.0 Simultaneous Holo-Unit Clash pre-collision tension charge (`roundNumber` 1..8).
 */
export function playClashCharge(roundNumber = 1): void {
  getDefaultAudioEngine().playClashCharge(roundNumber);
}

/**
 * Standalone helper: v2.0 Holo-Unit center-stage heavy collision across tiers `1..4` and verdicts.
 */
export function playClashImpact(
  tier: ClashImpactTier = 2,
  verdict: ClashVerdict = "star"
): void {
  getDefaultAudioEngine().playClashImpact(tier, verdict);
}

/**
 * Standalone helper: 【始皇滤波】 sovereign circuit war-horn (~540ms).
 */
export function playAllInHorn(): void {
  getDefaultAudioEngine().playAllInHorn();
}
