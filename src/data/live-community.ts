import type {
  ArchetypeId,
  BuildPillarId,
  DailyPulse,
  EventCard,
  HoloRarity,
  LeaderboardEntry,
  LiveFeedItem,
  PersonaAccessoryId,
  PersonaFoilTint,
  PlayerTrueCard,
  PvpFighter,
  RunState,
  StatKey,
  SynergyTag,
  TradeOffer,
  UserProfile,
  WheelDef,
  WheelEffectResult,
  WorkshopSubmission,
} from "../types.ts";
import {
  ARCHETYPE_DEFS,
  ARCHETYPE_LIST,
  MEME_CLOSERS,
  MEME_OPENERS,
  PERSONA_FOILS,
  buildDefaultPlayerTrueCard,
  buildWheelFromTrueCard,
  composeMemeQuote,
  isValidAccessoryId,
  isValidArchetypeId,
  isValidFoilTint,
} from "./archetypes.ts";
import { BASE_WHEELS, CANONICAL_ARCHETYPE_SKILLS, TAG_META } from "./wheels.ts";

const STAGE_LABELS = [
  "Lv.0 Boot Sandbox",
  "Lv.1 Relay Gate",
  "Lv.2 Redline Rack",
  "Lv.3 Final Audit",
  "T4 Overclock",
] as const;

function formatStageLabel(stage: number, enteredEndless = true): string {
  if (stage >= 4) {
    if (stage === 4 && !enteredEndless) {
      return STAGE_LABELS[4];
    }
    const tier = stage - 3;
    return `T4 · Endless Overclock ${tier}`;
  }
  return STAGE_LABELS[clamp(stage, 0, 4)] ?? "Lv.0 Boot Sandbox";
}

const ALL_TAGS: readonly SynergyTag[] = [
  "vibe",
  "opensource",
  "baipiao",
  "moyu",
  "hardcore",
];

const NOOP_EVALUATE = (): WheelEffectResult => ({ triggered: false });

// ---------------------------------------------------------------------------
// Deterministic Hash & PRNG Helpers
// ---------------------------------------------------------------------------
function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeSeededRand(seed: string): () => number {
  let a = hashString(seed) || 0x9e3779b9;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function shortDisplayName(raw: string, fallback = "Unknown Pilot"): string {
  const clean = (raw || "")
    .trim()
    .replace(/^@+/, "")
    .replace(/^(?:TLv|Lv)\.?\s*\d+\s*[·\-_:\s]*/i, "")
    .trim();
  if (!clean) return fallback;
  return clean.slice(0, 24);
}

// ---------------------------------------------------------------------------
// 1. Daily Pulses (3 Switchable L-Station Server-Rack Clash Table Weathers)
// ---------------------------------------------------------------------------
const DAILY_PULSES: readonly DailyPulse[] = [
  {
    seed: "pulse-2026-11-11",
    weather: {
      id: "weather-1111-stage",
      date: "2026-11-11",
      title: "11.11 · Circuit Launch",
      subtitle: "Pack drops · Linked circuits · Double volleys",
      desc: "The 11.11 circuit is live. Build an Overdrive Signature Core, link matching Units, and push the opening volley.",
      statModifiers: { energy: 5 },
      tagBoost: { tag: "vibe", mult: 1.25 },
      targetScale: 1,
    },
    dailyCards: [
      {
        id: "daily-1111-beta",
        title: "Launch Night Rush",
        category: "Trending",
        body: "Seats are filling fast. What do you reveal in the opening round?",
        minStage: 0,
        maxStage: 0,
        isDaily: true,
        left: {
          label: "Lead with FURY",
          hint: "Rush the opening · Hit the rival Core [Overdrive / Open Source]",
          impact: {
            energy: -11,
            quota: -9,
            baseRep: 34,
            multBonus: 0.18,
            tags: ["vibe", "opensource"],
            flavorOutcome: "One cold brew later, your FURY Unit opens with a counter for 2 Core damage.",
          },
        },
        right: {
          label: "Open with AEGIS",
          hint: "Read the opener · Watch rival cooldowns [Bare Metal / Scavenger]",
          impact: {
            sanity: 10,
            quota: 10,
            baseRep: 24,
            tags: ["hardcore", "baipiao"],
            flavorOutcome: "The Warden and the shield rack absorb the opening attack.",
          },
        },
      },
      {
        id: "daily-1111-diff",
        title: "Break the Grid",
        category: "Trending",
        body: "The launch drew the best pilots on the grid. How do you make a name in five rounds?",
        minStage: 1,
        maxStage: 2,
        isDaily: true,
        left: {
          label: "Wire Three FURY",
          hint: "Link three Units · Boost the volley [Overdrive / Open Source]",
          impact: {
            energy: -16,
            quota: -10,
            baseRep: 42,
            multBonus: 0.28,
            tags: ["vibe", "opensource"],
            flavorOutcome: "Three FURY holos fall into sync and pour gold bolts into the grid.",
          },
        },
        right: {
          label: "Watch and Charge",
          hint: "Build the pool · Save Core for the double volley [Off Grid]",
          impact: {
            energy: 12,
            sanity: 12,
            baseRep: 13,
            tags: ["moyu"],
            flavorOutcome: "You bait a stalemate to build the pool. By the next round the whole squad is ready.",
          },
        },
      },
      {
        id: "daily-1111-blog",
        title: "Featured Run Call",
        category: "Trending",
        body: "The editors want the best four-Unit replay. The center pool already holds four bolts.",
        minStage: 2,
        isDaily: true,
        left: {
          label: "Double the Volley",
          hint: "Read the counter · Hit the Core hard [Open Source / Overdrive]",
          impact: {
            energy: -15,
            quota: -10,
            baseRep: 45,
            multBonus: 0.34,
            tags: ["opensource", "vibe"],
            flavorOutcome: "You catch the Gatekeeper’s cooldown and land a decisive double volley. The editors pin it.",
          },
        },
        right: {
          label: "Brew for Core",
          hint: "Restore Core · Save the double for later [Off Grid / Bare Metal]",
          impact: {
            energy: 14,
            sanity: 12,
            baseRep: 14,
            tags: ["moyu", "hardcore"],
            flavorOutcome: "A sip restores your Core. The rival wastes their double and you close out the run.",
          },
        },
      },
    ],
  },
  {
    seed: "pulse-2026-11-10",
    weather: {
      id: "weather-midnight-drop",
      date: "2026-11-10",
      title: "Midnight Drop · New Weights",
      subtitle: "3AM weights · Upgrades under pressure",
      desc: "New reasoning weights hit at 3 AM. Bare Metal pilots benchmark with 3AM Warlord and Thread King.",
      statModifiers: { quota: 10, energy: -5 },
      tagBoost: { tag: "hardcore", mult: 1.25 },
      targetScale: 1.05,
    },
    dailyCards: [
      {
        id: "daily-drop-weights",
        title: "Mystery Weight Drop",
        category: "Midnight Drop",
        body: "The release is a single hash. Run a live benchmark or wait for the morning digest?",
        minStage: 0,
        maxStage: 0,
        isDaily: true,
        left: {
          label: "Run It Tonight",
          hint: "Move first · Post a benchmark [Bare Metal]",
          impact: {
            energy: -12,
            quota: -8,
            baseRep: 35,
            multBonus: 0.18,
            tags: ["hardcore"],
            flavorOutcome: "Your benchmark cuts through the hype. The thread hits a hundred replies in half an hour.",
          },
        },
        right: {
          label: "Read Tomorrow",
          hint: "Rest up · Read the anomaly before you open [Off Grid / Scavenger]",
          impact: {
            energy: 14,
            sanity: 10,
            baseRep: 23,
            tags: ["moyu", "baipiao"],
            flavorOutcome: "The morning digest takes three minutes. You reach the table with Core intact.",
          },
        },
      },
      {
        id: "daily-drop-arena",
        title: "Ghost Arena Sweep",
        category: "Midnight Drop",
        body: "A ghost called Night Owl is sweeping the blind bracket with an AEGIS lock and a damage cap.",
        minStage: 1,
        maxStage: 2,
        isDaily: true,
        left: {
          label: "Route Through AEGIS",
          hint: "Reroute bolts · Strike the Core [Bare Metal / Overdrive]",
          impact: {
            energy: -14,
            quota: -12,
            baseRep: 42,
            multBonus: 0.28,
            tags: ["hardcore", "vibe"],
            flavorOutcome: "429 Router puts SURGE into AEGIS and punches straight through the shield.",
          },
        },
        right: {
          label: "Lock with Radar",
          hint: "Extend rival cooldown [Scavenger]",
          impact: {
            sanity: 10,
            quota: 14,
            baseRep: 13,
            tags: ["baipiao"],
            flavorOutcome: "Scrap Radar benches their ace for two rounds. The last round is yours.",
          },
        },
      },
      {
        id: "daily-drop-adapter",
        title: "API Shockwave",
        category: "Midnight Drop",
        body: "The new weights ship a breaking API change. Compute spikes across the grid and clients start failing.",
        minStage: 2,
        isDaily: true,
        left: {
          label: "Double in R3",
          hint: "Ride the R3 cloud boost · Fire a double [Bare Metal / Open Source]",
          impact: {
            energy: -16,
            sanity: -8,
            baseRep: 45,
            multBonus: 0.34,
            tags: ["hardcore", "opensource"],
            flavorOutcome: "You take the round-three boost and double down. The gold volley clears the rack.",
          },
        },
        right: {
          label: "Cap the Hit",
          hint: "Cap the rival hit at 2 Core [Off Grid]",
          impact: {
            energy: 10,
            sanity: 14,
            baseRep: 14,
            tags: ["moyu"],
            flavorOutcome: "The Heirloom Node holds green. Their double barely scratches your Core.",
          },
        },
      },
    ],
  },
  {
    seed: "pulse-2026-11-09",
    weather: {
      id: "weather-edge-outage",
      date: "2026-11-09",
      title: "Edge Grid Brownout",
      subtitle: "Bigger pools · SURGE controls the grid",
      desc: "Backbone nodes keep dropping. Stalemates grow the pool. Scrap Radar and Heirloom Node thrive here.",
      statModifiers: { sanity: 8, quota: -8 },
      tagBoost: { tag: "baipiao", mult: 1.3 },
      targetScale: 0.95,
    },
    dailyCards: [
      {
        id: "daily-outage-502",
        title: "Red Grid",
        category: "Grid Brownout",
        body: "Cloud latency passes ten seconds. Your rival’s best Unit is on cooldown. Make your move.",
        minStage: 0,
        maxStage: 0,
        isDaily: true,
        left: {
          label: "Counter Now",
          hint: "Read cooldowns · Take the first volley [Scavenger / Bare Metal]",
          impact: {
            energy: -10,
            quota: 10,
            baseRep: 34,
            multBonus: 0.16,
            tags: ["baipiao", "hardcore"],
            flavorOutcome: "You catch the rival’s ace on the bench and win the opening volley.",
          },
        },
        right: {
          label: "Brew for Core",
          hint: "Recover 1 Core if you hold [Off Grid]",
          impact: {
            energy: 12,
            sanity: 12,
            baseRep: 22,
            tags: ["moyu"],
            flavorOutcome: "The grid is failing. You sip goji tea and top off your Core.",
          },
        },
      },
      {
        id: "daily-outage-mirror",
        title: "Mirror Timeout",
        category: "Grid Brownout",
        body: "Their build is stuck fetching dependencies. Every Unit on your circuit is ready.",
        minStage: 1,
        maxStage: 2,
        isDaily: true,
        left: {
          label: "Rotate the Relay",
          hint: "Wake your Units · Keep counters ready [Scavenger / Open Source]",
          impact: {
            energy: -15,
            sanity: -8,
            baseRep: 41,
            multBonus: 0.26,
            tags: ["baipiao", "opensource"],
            flavorOutcome: "Local mirrors and Relay Saint get every Unit off cooldown.",
          },
        },
        right: {
          label: "Keep Node Back",
          hint: "Cap the damage · Bait their double [Scavenger / Off Grid]",
          impact: {
            energy: 10,
            quota: 12,
            baseRep: 13,
            tags: ["baipiao", "moyu"],
            flavorOutcome: "The Heirloom Node absorbs their only double. Next round you hit back.",
          },
        },
      },
      {
        id: "daily-outage-party",
        title: "Recovery Surge",
        category: "Grid Brownout",
        body: "The line comes back at dusk. Five bolts are waiting in the pool. Fire now or hold at one Core?",
        minStage: 2,
        isDaily: true,
        left: {
          label: "Reroute and Fire",
          hint: "Press the edge · Take the full pool [Open Source / Scavenger]",
          impact: {
            energy: -16,
            quota: -10,
            baseRep: 45,
            multBonus: 0.34,
            tags: ["opensource", "baipiao"],
            flavorOutcome: "Your 429 Router finds the counter and dumps rounds of stored power into the rival circuit.",
          },
        },
        right: {
          label: "Trigger Core Lock",
          hint: "Hold at 1 Core through lethal fire [Off Grid / Scavenger]",
          impact: {
            energy: 12,
            sanity: 10,
            quota: 8,
            baseRep: 14,
            tags: ["moyu", "baipiao"],
            flavorOutcome: "Sovereign Guard keeps your Core at one through the worst of the storm.",
          },
        },
      },
    ],
  },
];

export function getDailyPulses(): readonly DailyPulse[] {
  return DAILY_PULSES;
}

export function getTodayPulse(index = 0): DailyPulse {
  const len = DAILY_PULSES.length;
  const safeIdx = ((Math.trunc(index) % len) + len) % len;
  return DAILY_PULSES[safeIdx]!;
}

// ---------------------------------------------------------------------------
// 2. Default Player-Signed SSR Fellow Holo Cards (#0001 .. #0008)
//    1:1 Canonical v2.0 Simultaneous Holo-Unit Clash Archetype Debut Skills
// ---------------------------------------------------------------------------
function makeSeededPhantom(spec: {
  id: string;
  code: string;
  name: string;
  username: string;
  initials: string;
  trustLevel: number;
  tags: SynergyTag[];
  pillar: BuildPillarId;
  archetypeId: ArchetypeId;
  accessoryId: PersonaAccessoryId;
  assistCount: number;
  quote: string;
}): WheelDef {
  const canonical = CANONICAL_ARCHETYPE_SKILLS[spec.archetypeId];
  return {
    id: spec.id,
    name: spec.name,
    code: spec.code,
    rarity: "phantom",
    tags: spec.tags,
    desc: canonical.desc,
    shortSkill: canonical.shortSkill,
    quote: spec.quote,
    archetypeId: spec.archetypeId,
    pillar: spec.pillar,
    accessoryId: spec.accessoryId,
    assistCount: spec.assistCount,
    fellow: {
      username: spec.username,
      displayName: spec.name,
      trustLevel: spec.trustLevel,
      serialNo: spec.code,
      avatarSeed: `phantom:${spec.username}:${spec.code}`,
      shortSkill: canonical.shortSkill,
      quote: spec.quote,
      isPlayerCast: true,
      notifyOptIn: true,
      archetypeId: spec.archetypeId,
      pillar: spec.pillar,
      accessoryId: spec.accessoryId,
      assistCount: spec.assistCount,
    },
    author: {
      username: spec.username,
      trustLevel: spec.trustLevel,
      initials: spec.initials,
      notifyOptIn: true,
    },
    evaluate: NOOP_EVALUATE,
  };
}

export const DEFAULT_PHANTOM_WHEELS: readonly WheelDef[] = [
  makeSeededPhantom({
    id: "phantom-neo-bot",
    code: "#0001",
    name: "Sandbox Guard",
    username: "neo_bot",
    initials: "NB",
    trustLevel: 4,
    tags: ["opensource", "hardcore"],
    pillar: "guardian",
    archetypeId: "arch_sandbox_pass",
    accessoryId: "qin_crown",
    assistCount: 42,
    quote: "Open with green shields. Save the double volley for one more bolt!",
  }),
  makeSeededPhantom({
    id: "phantom-moyu-xianren",
    code: "#0002",
    name: "Clay Hermit",
    username: "TeaHermit",
    initials: "TH",
    trustLevel: 3,
    tags: ["moyu", "baipiao"],
    pillar: "guardian",
    archetypeId: "arch_pantry_immortal",
    accessoryId: "yixing_teapot",
    assistCount: 36,
    quote: "Seven Core and a pot of goji tea. I can wait out anything.",
  }),
  makeSeededPhantom({
    id: "phantom-rust-rewrite",
    code: "#0003",
    name: "Borrow Checker",
    username: "RewriteRust",
    initials: "RS",
    trustLevel: 3,
    tags: ["hardcore"],
    pillar: "drama",
    archetypeId: "arch_edge_walker",
    accessoryId: "cyber_visor",
    assistCount: 34,
    quote: "If it compiles, I can turn a Core deficit into an upgrade.",
  }),
  makeSeededPhantom({
    id: "phantom-midnight-bug",
    code: "#0004",
    name: "4AM Breakpoint Hunter",
    username: "NightDebugger",
    initials: "ND",
    trustLevel: 3,
    tags: ["vibe", "hardcore"],
    pillar: "berserk",
    archetypeId: "arch_vibe_allin",
    accessoryId: "anc_headphones",
    assistCount: 29,
    quote: "At four in the morning, my threads never rest. Give me an opening and I will double.",
  }),
  makeSeededPhantom({
    id: "phantom-wild-idea",
    code: "#0005",
    name: "Wild Idea Engine",
    username: "WildIdea",
    initials: "WI",
    trustLevel: 2,
    tags: ["vibe", "opensource"],
    pillar: "berserk",
    archetypeId: "arch_wheel_forger",
    accessoryId: "cyber_visor",
    assistCount: 18,
    quote: "Break the stalemate and I hit hard. Even a draw costs you one Core.",
  }),
  makeSeededPhantom({
    id: "phantom-token-pincher",
    code: "#0006",
    name: "Patch Digest",
    username: "PatchDigest",
    initials: "PD",
    trustLevel: 3,
    tags: ["baipiao", "hardcore"],
    pillar: "hoarder",
    archetypeId: "arch_relay_bodhisattva",
    accessoryId: "anc_headphones",
    assistCount: 31,
    quote: "Relay Saint wakes the whole squad. The next rotation runs clean.",
  }),
  makeSeededPhantom({
    id: "phantom-readme-master",
    code: "#0007",
    name: "Pixel Purist",
    username: "DocPurist",
    initials: "DP",
    trustLevel: 3,
    tags: ["opensource", "moyu"],
    pillar: "drama",
    archetypeId: "arch_melon_rep",
    accessoryId: "melon_shades",
    assistCount: 16,
    quote: "Every lamp feeds my pool. I like my lineup as clean as my grid.",
  }),
  makeSeededPhantom({
    id: "phantom-vps-hoarder",
    code: "#0008",
    name: "Heirloom Host",
    username: "NodeBaron",
    initials: "NB",
    trustLevel: 2,
    tags: ["baipiao", "vibe"],
    pillar: "hoarder",
    archetypeId: "arch_heirloom_vps",
    accessoryId: "overload_halo",
    assistCount: 23,
    quote: "Eighteen little nodes cap the damage. Double all you want.",
  }),
];

// ---------------------------------------------------------------------------
// 3. Default Fallen Player Tombstone Cards (6 Crisp Clash Encounters)
// ---------------------------------------------------------------------------
export const DEFAULT_TOMBSTONE_CARDS: readonly EventCard[] = [
  {
    id: "tomb-default-01",
    title: "Blind Double",
    category: "Pilot Tombstone",
    body: "@NightTuner spent their only double blind at Lv.2. The Gatekeeper countered with AEGIS and breached their Core.",
    minStage: 0,
    maxStage: 3,
    isTombstone: true,
    author: { username: "NightTuner", trustLevel: 2, initials: "NT" },
    left: {
      label: "Read the Cooldown",
      hint: "Wait for a rival opening [Open Source / Bare Metal]",
      impact: {
        energy: -10,
        sanity: 6,
        baseRep: 36,
        multBonus: 0.22,
        tags: ["opensource", "hardcore"],
        flavorOutcome: "You wait for the Gatekeeper’s cooldown and land the double NightTuner needed.",
      },
    },
    right: {
      label: "Lead with Core",
      hint: "Test the opener · Save your Units [Off Grid]",
      impact: {
        energy: 14,
        sanity: 8,
        baseRep: 20,
        tags: ["moyu"],
        flavorOutcome: "You lead with your Signature Core to read the rival and come out intact.",
      },
    },
  },
  {
    id: "tomb-default-02",
    title: "Round Three Trap",
    category: "Pilot Tombstone",
    body: "@ProdRunner missed the anomaly warning and took the 429 Breaker’s round-three double head-on.",
    minStage: 1,
    maxStage: 3,
    isTombstone: true,
    author: { username: "ProdRunner", trustLevel: 2, initials: "PR" },
    left: {
      label: "Deploy Heirloom Node",
      hint: "Cap the doubled volley at 2 Core [Scavenger / Bare Metal]",
      impact: {
        energy: -8,
        quota: 14,
        baseRep: 35,
        multBonus: 0.2,
        tags: ["baipiao", "hardcore"],
        flavorOutcome: "The Heirloom Node caps the hit. You ride out the peak volley.",
      },
    },
    right: {
      label: "Save a BREAKER",
      hint: "Turn the lamps into a counter [Scavenger / Off Grid]",
      impact: {
        sanity: 8,
        quota: 12,
        baseRep: 22,
        tags: ["baipiao", "moyu"],
        flavorOutcome: "You save a BREAKER for round three and turn the storm on the Gatekeeper.",
      },
    },
  },
  {
    id: "tomb-default-03",
    title: "Bench Lockout",
    category: "Pilot Tombstone",
    body: "Scrap Radar benched @RefactorAsh’s Units. Their lone Signature Core took the deciding counter.",
    minStage: 1,
    maxStage: 3,
    isTombstone: true,
    author: { username: "RefactorAsh", trustLevel: 3, initials: "RA" },
    left: {
      label: "Stagger Your Units",
      hint: "Manage cooldowns · Keep a backup ready [Off Grid]",
      impact: {
        energy: 6,
        sanity: 15,
        baseRep: 20,
        tags: ["moyu"],
        flavorOutcome: "You alternate your Core and Units. The rival never knows which pillar is next.",
      },
    },
    right: {
      label: "Deploy Relay Saint",
      hint: "Wake every Unit at once [Bare Metal / Open Source]",
      impact: {
        energy: -12,
        sanity: -6,
        baseRep: 38,
        multBonus: 0.22,
        tags: ["hardcore", "opensource"],
        flavorOutcome: "Relay Saint hits the circuit and all three benched Units snap to ready.",
      },
    },
  },
  {
    id: "tomb-default-04",
    title: "Star Gap",
    category: "Pilot Tombstone",
    body: "@RegexBrawler sent a ★1 Unit against a ★3 Gatekeeper at full pool and lost the clash.",
    minStage: 0,
    maxStage: 2,
    isTombstone: true,
    author: { username: "RegexBrawler", trustLevel: 1, initials: "RB" },
    left: {
      label: "Wire a Counter",
      hint: "Beat higher stars with circuit order [Bare Metal]",
      impact: {
        energy: -8,
        sanity: 8,
        baseRep: 33,
        multBonus: 0.18,
        tags: ["hardcore"],
        flavorOutcome: "Your ★1 counter drops the ★3 Gatekeeper. RegexBrawler leaves a like.",
      },
    },
    right: {
      label: "Fuse to ★2",
      hint: "Match archetypes · Unlock a stronger skill [Off Grid / Overdrive]",
      impact: {
        energy: 6,
        sanity: 12,
        baseRep: 23,
        tags: ["moyu", "vibe"],
        flavorOutcome: "Two matching archetypes bring you to ★2 and power up the opening skill.",
      },
    },
  },
  {
    id: "tomb-default-05",
    title: "Runaway Pool",
    category: "Pilot Tombstone",
    body: "@NodeHoarder built a seven-bolt pool through three stalemates and lost it all to a round-four counter.",
    minStage: 0,
    maxStage: 3,
    isTombstone: true,
    author: { username: "NodeHoarder", trustLevel: 2, initials: "NH" },
    left: {
      label: "Trigger Core Lock",
      hint: "Survive lethal fire at 1 Core [Off Grid]",
      impact: {
        energy: 12,
        sanity: 10,
        baseRep: 19,
        tags: ["moyu"],
        flavorOutcome: "A seven-bolt volley hits and the Warden still holds you at one Core.",
      },
    },
    right: {
      label: "Link Before Stalemate",
      hint: "Linked Units win at equal stars [Scavenger / Open Source]",
      impact: {
        energy: -12,
        quota: 10,
        baseRep: 35,
        multBonus: 0.2,
        tags: ["baipiao", "opensource"],
        flavorOutcome: "You play matching pillars in sequence and send the whole pool into the rival.",
      },
    },
  },
  {
    id: "tomb-default-06",
    title: "Single Pillar Trap",
    category: "Pilot Tombstone",
    body: "@StackGambler wired four FURY Units for resonance. A BREAKER Gatekeeper countered them all.",
    minStage: 1,
    maxStage: 3,
    isTombstone: true,
    author: { username: "StackGambler", trustLevel: 2, initials: "SG" },
    left: {
      label: "Wire a Counter",
      hint: "Keep resonance and cover your weak side [Overdrive / Open Source]",
      impact: {
        energy: -12,
        quota: -6,
        baseRep: 40,
        multBonus: 0.26,
        tags: ["vibe", "opensource"],
        flavorOutcome: "Three FURY Units keep the resonance, while a hidden AEGIS counters BREAKER.",
      },
    },
    right: {
      label: "Swap the Core",
      hint: "Rewire before the opening round [Bare Metal / Scavenger]",
      impact: {
        energy: 10,
        quota: 10,
        baseRep: 24,
        tags: ["hardcore", "baipiao"],
        flavorOutcome: "You adjust to the Gatekeeper. Your Signature Core stays ready all match.",
      },
    },
  },
];

// ---------------------------------------------------------------------------
// 4. Phantom Fellow Card Serialization, Hydration & Artifact Minting
// ---------------------------------------------------------------------------
export interface SerializedPhantomWheel {
  id: string;
  name: string;
  code: string;
  starLevel?: 1 | 2 | 3;
  tags: SynergyTag[];
  desc: string;
  shortSkill?: string;
  quote?: string;
  avatarSeed?: string;
  avatarUrl?: string | null;
  archetypeId?: ArchetypeId;
  pillar?: BuildPillarId;
  accessoryId?: PersonaAccessoryId;
  foilTint?: PersonaFoilTint;
  swornPartners?: string[];
  assistCount?: number;
  dominantTag: SynergyTag;
  baseBonus: number;
  multBonus: number;
  statHealKey: StatKey;
  statHealAmount: number;
  author: {
    username: string;
    trustLevel: number;
    initials: string;
    notifyOptIn?: boolean;
  };
}

const RELIC_BLUEPRINTS: Record<
  SynergyTag,
  {
    titles: readonly string[];
    quotes: readonly string[];
    baseBonus: number;
    multBonus: number;
    statHealKey: StatKey;
    statHealAmount: number;
    defaultArchetypeId: ArchetypeId;
  }
> = {
  vibe: {
    titles: ["Overclock Runner", "Thread Keeper", "Volt Reaper"],
    quotes: ["Cold brew plus FURY links gets me through all four gates.", "Above half Core? Overclock and boost the next volley."],
    baseBonus: 24,
    multBonus: 1.24,
    statHealKey: "energy",
    statHealAmount: 4,
    defaultArchetypeId: "arch_3am_warlord",
  },
  opensource: {
    titles: ["Quickstart Smith", "Open Shieldsmith", "Grid Contributor"],
    quotes: ["Avoid the counter. Edge them by a star and patch your Core on the way to T4.", "A whole squad of holos beats running the grid alone."],
    baseBonus: 25,
    multBonus: 1.23,
    statHealKey: "sanity",
    statHealAmount: 5,
    defaultArchetypeId: "arch_spoonfeed_guru",
  },
  baipiao: {
    titles: ["Radar Lock", "Shield Rack Keeper", "Relay Rotator"],
    quotes: ["Scrap Radar benches the Gatekeeper. T4 on a free-tier rig.", "Relay Saint clears cooldowns. My whole squad keeps rotating."],
    baseBonus: 23,
    multBonus: 1.23,
    statHealKey: "quota",
    statHealAmount: 6,
    defaultArchetypeId: "arch_wool_radar",
  },
  moyu: {
    titles: ["Clay Hermit", "Tea Deck Pilot", "Quiet Overclocker"],
    quotes: ["Seven Core, one pot of goji tea, and a T4 clear.", "Tea on the rack. Core stays high. I can play the long game."],
    baseBonus: 22,
    multBonus: 1.2,
    statHealKey: "energy",
    statHealAmount: 6,
    defaultArchetypeId: "arch_pantry_immortal",
  },
  hardcore: {
    titles: ["Green Gatekeeper", "Hard Shieldsmith", "Source Breaker"],
    quotes: ["Green shields and Phase Filter carry me through four gates.", "Switch from shield to fire without a gap. That is my T4 circuit."],
    baseBonus: 26,
    multBonus: 1.26,
    statHealKey: "quota",
    statHealAmount: 4,
    defaultArchetypeId: "arch_sandbox_pass",
  },
};

const LEGACY_COPY_RE = new RegExp(
  [
    "[×x]\\s*1\\.\\d|\\u5e95\\u5206|\\u500d\\u7387|\\u4e09\\u56f4|\\u7cbe\\u529b|\\u5fc3\\u6001|\\u7b97\\u529b(?!\\u98ce\\u66b4|\\u8fc7\\u8f7d|\\u5cf0\\u503c)|\\u5de6\\u7f6e|\\u53f3\\u7f6e|\\u5de6\\u5e95\\u5206|\\u53f3\\u500d\\u7387|\\u4e3b\\u5c06|\\u52a9\\u6218|\\u6478\\d|\\u6478\\u724c|\\u624b\\u724c",
    "\\u521a\\u70c8|\\u9057\\u8ba1|\\u9f99\\u80c6|\\u514b\\u5df1|\\u82f1\\u59ff|\\u4ec1\\u5fb7|\\u516b\\u9635|\\u7a81\\u88ad|\\u96c6\\u667a",
    "\\u4e09\\u56fd\\u6740|\\u53cc\\u6740|\\u88ab\\u95ea|\\u4e94\\u8840|\\u22642\\u8840|\\u7075\\u7389|\\u6c14\\u8840",
  ].join("|")
);

export function serializePhantomWheel(wheel: WheelDef): SerializedPhantomWheel {
  const dominantTag: SynergyTag = wheel.tags[0] ?? "vibe";
  const bp = RELIC_BLUEPRINTS[dominantTag];
  const author = wheel.author ?? {
    username: wheel.fellow?.username ?? "Anonymous Veteran",
    trustLevel: wheel.fellow?.trustLevel ?? 2,
    initials: "AV",
    notifyOptIn: wheel.fellow?.notifyOptIn ?? true,
  };
  const archetypeId = wheel.archetypeId ?? wheel.fellow?.archetypeId ?? bp.defaultArchetypeId;
  const arch = ARCHETYPE_DEFS[archetypeId];
  const canonical = CANONICAL_ARCHETYPE_SKILLS[archetypeId];
  const pillar = wheel.pillar ?? wheel.fellow?.pillar ?? arch.pillar;
  const accessoryId =
    wheel.accessoryId ?? wheel.fellow?.accessoryId ?? arch.defaultAccessory;
  const foilTint = wheel.foilTint ?? wheel.fellow?.foilTint;
  const swornPartners = wheel.swornPartners ?? wheel.fellow?.swornPartners;
  const assistCount = wheel.assistCount ?? wheel.fellow?.assistCount ?? 1;

  const rawShort = wheel.shortSkill ?? wheel.fellow?.shortSkill ?? "";
  const cleanShort =
    rawShort && !LEGACY_COPY_RE.test(rawShort) ? rawShort : canonical.shortSkill;
  const rawDesc = wheel.desc ?? "";
  const cleanDesc =
    rawDesc && !LEGACY_COPY_RE.test(rawDesc) ? rawDesc : canonical.desc;

  return {
    id: wheel.id,
    name: wheel.name,
    code: wheel.code,
    ...(wheel.starLevel ? { starLevel: wheel.starLevel } : {}),
    tags: [...wheel.tags],
    desc: cleanDesc,
    shortSkill: cleanShort,
    quote: wheel.quote ?? wheel.fellow?.quote ?? bp.quotes[0]!,
    avatarSeed: wheel.fellow?.avatarSeed ?? `minted:${author.username}:${wheel.code}`,
    avatarUrl: wheel.fellow?.avatarUrl ?? null,
    archetypeId,
    pillar,
    accessoryId,
    ...(foilTint ? { foilTint } : {}),
    ...(swornPartners && swornPartners.length > 0
      ? { swornPartners: [...swornPartners] }
      : {}),
    assistCount,
    dominantTag,
    baseBonus: bp.baseBonus,
    multBonus: bp.multBonus,
    statHealKey: bp.statHealKey,
    statHealAmount: bp.statHealAmount,
    author: {
      username: author.username,
      trustLevel: author.trustLevel,
      initials: author.initials,
      notifyOptIn: author.notifyOptIn,
    },
  };
}

export function hydratePhantomWheel(raw: SerializedPhantomWheel): WheelDef {
  const starLevel: 1 | 2 | 3 | undefined =
    raw.starLevel === 3
      ? 3
      : raw.starLevel === 2
        ? 2
        : raw.starLevel === 1
          ? 1
          : undefined;
  const swornPartners = Array.isArray(raw.swornPartners)
    ? raw.swornPartners.map((s) => String(s)).slice(0, 2)
    : undefined;

  const builtin = DEFAULT_PHANTOM_WHEELS.find((w) => w.id === raw.id);
  if (builtin) {
    return {
      ...builtin,
      ...(starLevel ? { starLevel } : {}),
      ...(swornPartners && swornPartners.length > 0 ? { swornPartners } : {}),
      author: raw.author ? { ...raw.author } : builtin.author,
      fellow: builtin.fellow
        ? {
            ...builtin.fellow,
            ...(swornPartners && swornPartners.length > 0 ? { swornPartners } : {}),
            notifyOptIn: Boolean(raw.author?.notifyOptIn ?? builtin.fellow.notifyOptIn),
          }
        : undefined,
    };
  }
  const dominantTag: SynergyTag = ALL_TAGS.includes(raw.dominantTag)
    ? raw.dominantTag
    : "vibe";
  const bp = RELIC_BLUEPRINTS[dominantTag];
  const archetypeId: ArchetypeId = isValidArchetypeId(raw.archetypeId)
    ? raw.archetypeId
    : bp.defaultArchetypeId;
  const arch = ARCHETYPE_DEFS[archetypeId];
  const canonical = CANONICAL_ARCHETYPE_SKILLS[archetypeId];
  const pillar: BuildPillarId = arch.pillar;
  const accessoryId: PersonaAccessoryId = isValidAccessoryId(raw.accessoryId)
    ? raw.accessoryId
    : arch.defaultAccessory;
  const foilTint: PersonaFoilTint | undefined = isValidFoilTint(raw.foilTint)
    ? raw.foilTint
    : undefined;
  const assistCount =
    typeof raw.assistCount === "number" && Number.isFinite(raw.assistCount)
      ? clamp(Math.trunc(raw.assistCount), 0, 9999)
      : 1;

  const tags: SynergyTag[] =
    Array.isArray(raw.tags) && raw.tags.length > 0
      ? raw.tags.filter((t): t is SynergyTag => ALL_TAGS.includes(t)).slice(0, 2)
      : [dominantTag];

  const username = String(raw.author?.username || "Anonymous Pilot");
  const trustLevel = clamp(Math.round(raw.author?.trustLevel ?? 3), 0, 4);
  const name = shortDisplayName(String(raw.name || "Grid Defender"), "Grid Defender");
  const code = String(raw.code || "#0901").slice(0, 8);
  const rawSkill = String(raw.shortSkill || "");
  const shortSkill = (
    !rawSkill || LEGACY_COPY_RE.test(rawSkill) ? canonical.shortSkill : rawSkill
  ).slice(0, 24);
  const rawQuote = String(raw.quote || "");
  const quote = (
    !rawQuote || LEGACY_COPY_RE.test(rawQuote) ? bp.quotes[0]! : rawQuote
  ).slice(0, 96);
  const notifyOptIn = Boolean(raw.author?.notifyOptIn ?? true);
  const desc =
    raw.desc && !LEGACY_COPY_RE.test(raw.desc) ? String(raw.desc) : canonical.desc;

  return {
    id: String(raw.id || `phantom-minted-${hashString(name)}`),
    name,
    code,
    rarity: "phantom",
    ...(starLevel ? { starLevel } : {}),
    tags: tags.length > 0 ? tags : [dominantTag],
    desc,
    shortSkill,
    quote,
    archetypeId,
    pillar,
    accessoryId,
    ...(foilTint ? { foilTint } : {}),
    ...(swornPartners && swornPartners.length > 0 ? { swornPartners } : {}),
    assistCount,
    fellow: {
      username,
      displayName: name,
      trustLevel,
      serialNo: code,
      avatarSeed: String(raw.avatarSeed || `minted:${username}:${code}`),
      avatarUrl: raw.avatarUrl ?? null,
      shortSkill,
      quote,
      isPlayerCast: true,
      notifyOptIn,
      archetypeId,
      pillar,
      accessoryId,
      ...(foilTint ? { foilTint } : {}),
      ...(swornPartners && swornPartners.length > 0 ? { swornPartners } : {}),
      assistCount,
    },
    author: {
      username,
      trustLevel,
      initials: String(raw.author?.initials || "P").slice(0, 3),
      notifyOptIn,
    },
    evaluate: NOOP_EVALUATE,
  };
}

function getDominantTags(wheels: readonly WheelDef[]): {
  primary: SynergyTag;
  secondary?: SynergyTag;
} {
  const counts: Record<SynergyTag, number> = {
    vibe: 0,
    opensource: 0,
    baipiao: 0,
    moyu: 0,
    hardcore: 0,
  };
  for (const w of wheels) {
    for (const t of w.tags) {
      counts[t] = (counts[t] ?? 0) + 1;
    }
  }
  const sorted = [...ALL_TAGS].sort((a, b) => counts[b] - counts[a]);
  const primary = sorted[0] ?? "vibe";
  const secondary = sorted[1] && counts[sorted[1]] > 0 ? sorted[1] : undefined;
  return { primary, secondary };
}

export function mintRunArtifact(
  state: RunState,
  notifyOptIn = true,
): { wheel?: WheelDef; tombstone?: EventCard; pmSimulation?: string } {
  const username = state.user.username || "guest_lao";
  const initials = state.user.initials || username.slice(0, 2).toUpperCase();
  const serialNum = String((hashString(`${state.seed}:${username}`) % 99) + 1).padStart(
    2,
    "0",
  );
  const code = `#09${serialNum}`;
  const isVictoryOrEndlessHero =
    state.phase === "victory" || Boolean(state.ascendedEver);

  if (state.phase === "victory") {
    const { primary, secondary } = getDominantTags(state.wheels);
    const bp = RELIC_BLUEPRINTS[primary];
    const h = hashString(`${state.seed}:${username}`);
    const dominantArchetypeId =
      state.wheels.find((w) => w.archetypeId)?.archetypeId ?? bp.defaultArchetypeId;
    const arch = ARCHETYPE_DEFS[dominantArchetypeId];
    const canonical = CANONICAL_ARCHETYPE_SKILLS[arch.id];
    const foilTint = PERSONA_FOILS[h % PERSONA_FOILS.length]!.id;
    const personaTitle = bp.titles[h % bp.titles.length]!;
    const userPrefix = username.replace(/^@+/, "").slice(0, 3);
    const candidateName =
      /[\u4e00-\u9fa5]/.test(userPrefix) && userPrefix.length <= 3
        ? `${userPrefix}·${personaTitle.slice(0, 4)}`
        : personaTitle;
    const wheelName = shortDisplayName(candidateName, personaTitle);
    const quote = bp.quotes[h % bp.quotes.length]!;
    const tags: SynergyTag[] =
      secondary && secondary !== primary ? [primary, secondary] : [primary];

    const wheel: WheelDef = {
      id: `phantom-${h.toString(16)}`,
      name: wheelName,
      code,
      rarity: "phantom",
      tags,
      shortSkill: canonical.shortSkill,
      quote,
      archetypeId: arch.id,
      pillar: arch.pillar,
      accessoryId: arch.defaultAccessory,
      foilTint,
      assistCount: 1,
      desc: canonical.desc,
      fellow: {
        username,
        displayName: wheelName,
        trustLevel: Math.max(2, state.user.trustLevel),
        serialNo: code,
        avatarSeed: `victory:${username}:${state.seed}`,
        avatarUrl: state.user.avatarUrl,
        shortSkill: canonical.shortSkill,
        quote,
        isPlayerCast: true,
        notifyOptIn,
        archetypeId: arch.id,
        pillar: arch.pillar,
        accessoryId: arch.defaultAccessory,
        foilTint,
        assistCount: 1,
      },
      author: {
        username,
        trustLevel: Math.max(1, state.user.trustLevel),
        initials,
        notifyOptIn,
      },
      evaluate: NOOP_EVALUATE,
    };

    const peerRelics = state.wheels.filter((w) => {
      const opted = Boolean(w.fellow?.notifyOptIn ?? w.author?.notifyOptIn);
      const owner = w.fellow?.username ?? w.author?.username;
      return opted && Boolean(owner) && owner !== username;
    });
    const fallbackRelics =
      peerRelics.length > 0
        ? peerRelics
        : state.wheels.filter(
            (w) => w.rarity === "phantom" && Boolean(w.author?.notifyOptIn),
          );

    let pmSimulation: string | undefined;
    if (fallbackRelics.length > 0) {
      pmSimulation = fallbackRelics
        .map((w) => {
          const recipient = w.fellow?.username ?? w.author!.username;
          return `→ To @${recipient}: VOLT CIRCUIT pilot @${username} took your [${w.name}] Holo Unit through all four gates and cleared T4 Overclock!`;
        })
        .join("\n");
    }

    return { wheel, pmSimulation };
  }

  if (state.phase === "gameover") {
    const stageShort =
      state.stage >= 4
        ? `Endless Overclock ${state.stage - 3}`
        : `Lv.${clamp(state.stage, 0, 3)}`;
    const fallenStat: StatKey = state.death?.stat ?? "energy";
    const duelFallReason =
      fallenStat === "energy"
        ? "a breached Core"
        : fallenStat === "sanity"
          ? "a failed double volley"
          : "a peak 429 Overload";
    const bossName = state.boss?.name;
    const fallClause = bossName
      ? ` lost to Gatekeeper [${bossName}], leaving a circuit behind.`
      : ` fell to ${duelFallReason}, leaving a circuit behind.`;
    const cleanUser = username.slice(0, 10);

    const tombstone: EventCard = {
      id: `tomb-${hashString(`${username}-${state.seed}-${state.totalTurn}`).toString(16)}`,
      title: isVictoryOrEndlessHero
        ? `@${cleanUser}’s T4 Memorial`
        : `@${cleanUser}’s Fallen Circuit`,
      category: "Pilot Tombstone",
      body: `Pilot @${cleanUser} at ${stageShort}${fallClause} The rack is still warm.`,
      minStage: 1,
      isTombstone: true,
      author: {
        username,
        trustLevel: state.user.trustLevel,
        initials,
      },
      left: {
        label: "Carry the Signal",
        hint: "Keep their attack alive · Boost linked units [Open Source / Bare Metal]",
        impact: {
          energy: -14,
          sanity: -6,
          baseRep: 38,
          multBonus: 0.22,
          tags: ["opensource", "hardcore"],
          flavorOutcome: `You wired in @${cleanUser}’s circuit and broke the gate.`,
        },
      },
      right: {
        label: "Hold the Line",
        hint: "Preserve Core · Time your cooldowns [Off Grid / Scavenger]",
        impact: {
          [fallenStat]: 14,
          sanity: fallenStat === "sanity" ? 14 : 10,
          baseRep: 13,
          tags: ["moyu", "baipiao"],
          flavorOutcome: `You remembered @${cleanUser}’s run and kept your Core intact.`,
        },
      },
    };

    return { tombstone };
  }

  return {};
}

// ---------------------------------------------------------------------------
// 5. v1.0.0 Community Archetype Player True Card, Booster Pack & Live Plaza
// ---------------------------------------------------------------------------
export function buildDefaultTrueCard(
  user: UserProfile,
  variantIndex = 0,
): PlayerTrueCard {
  const safeVariant = Math.max(0, Math.trunc(variantIndex));
  const baseCard = buildDefaultPlayerTrueCard(user);
  if (safeVariant === 0) {
    const canonical = baseCard.archetypeId
      ? CANONICAL_ARCHETYPE_SKILLS[baseCard.archetypeId]
      : undefined;
    if (canonical && LEGACY_COPY_RE.test(baseCard.shortSkill)) {
      return { ...baseCard, shortSkill: canonical.shortSkill };
    }
    return baseCard;
  }

  const username = (user.username || "guest_lao").trim();
  const baseHash = hashString(`truecard:${user.id}:${username}`);
  const arch = ARCHETYPE_LIST[(baseHash + safeVariant) % ARCHETYPE_LIST.length]!;
  const canonical = CANONICAL_ARCHETYPE_SKILLS[arch.id];
  const foil = PERSONA_FOILS[(baseHash + safeVariant * 3) % PERSONA_FOILS.length]!;
  const openerIdx = (baseHash + safeVariant * 5) % MEME_OPENERS.length;
  const closerIdx = (baseHash + safeVariant * 7) % MEME_CLOSERS.length;
  const serialTwoDigits = String(((baseHash + safeVariant * 17) % 99) + 1).padStart(
    2,
    "0",
  );
  const serialNo = `#08${serialTwoDigits}`;

  return {
    ...baseCard,
    id: `${username}-${arch.id}-${serialTwoDigits}`,
    displayName: shortDisplayName(arch.title, user.name || username),
    avatarSeed: `true:${username}:${safeVariant}:${arch.id}`,
    tag: arch.tags[0] ?? "vibe",
    shortSkill: canonical.shortSkill,
    quote: composeMemeQuote(openerIdx, closerIdx),
    serialNo,
    archetypeId: arch.id,
    pillar: arch.pillar,
    accessoryId: arch.defaultAccessory,
    foilTint: foil.id,
    openerIdx,
    closerIdx,
  };
}

export function trueCardToWheel(card: PlayerTrueCard): WheelDef {
  const built = buildWheelFromTrueCard(card);
  const archId = built.archetypeId ?? card.archetypeId;
  const canonical = archId ? CANONICAL_ARCHETYPE_SKILLS[archId] : undefined;
  if (canonical && (LEGACY_COPY_RE.test(built.desc) || LEGACY_COPY_RE.test(built.shortSkill ?? ""))) {
    return {
      ...built,
      shortSkill: canonical.shortSkill,
      desc: canonical.desc,
      fellow: built.fellow
        ? { ...built.fellow, shortSkill: canonical.shortSkill }
        : undefined,
      evaluate: NOOP_EVALUATE,
    };
  }
  return built;
}

export function rollBoosterPack(
  seed: string,
  tier: "starter" | "lv1" | "lv2" | "lv3" | "daily",
  pool: readonly WheelDef[],
): WheelDef[] {
  const source =
    pool.length > 0 ? pool : [...BASE_WHEELS, ...DEFAULT_PHANTOM_WHEELS];
  const unique: WheelDef[] = [];
  const seen = new Set<string>();
  for (const w of source) {
    if (!seen.has(w.id)) {
      seen.add(w.id);
      unique.push(w);
    }
  }
  if (unique.length <= 3) return [...unique];

  const rand = makeSeededRand(`pack:${tier}:${seed}`);
  const shuffle = <T>(arr: readonly T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = copy[i]!;
      copy[i] = copy[j]!;
      copy[j] = tmp;
    }
    return copy;
  };

  const byRarity: Record<HoloRarity, WheelDef[]> = {
    common: shuffle(unique.filter((w) => w.rarity === "common")),
    rare: shuffle(unique.filter((w) => w.rarity === "rare")),
    phantom: shuffle(unique.filter((w) => w.rarity === "phantom")),
    legendary: shuffle(unique.filter((w) => w.rarity === "legendary")),
  };

  const desiredSlots: HoloRarity[][] =
    tier === "starter"
      ? [
          ["common", "rare"],
          ["common", "rare"],
          ["rare", "phantom", "common"],
        ]
      : tier === "lv1"
        ? [
            ["rare", "common"],
            ["rare", "phantom"],
            ["phantom", "rare", "common"],
          ]
        : tier === "lv2"
          ? [
              ["rare", "phantom"],
              ["phantom", "rare"],
              ["legendary", "phantom", "rare"],
            ]
          : tier === "lv3"
            ? [
                ["phantom", "legendary", "rare"],
                ["phantom", "legendary", "rare"],
                ["legendary", "phantom", "rare"],
              ]
            : [
                // daily bonus showcase pack
                ["rare", "phantom"],
                ["phantom", "legendary", "rare"],
                ["legendary", "phantom", "rare"],
              ];

  const picked: WheelDef[] = [];
  const pickedIds = new Set<string>();

  for (const slotPrefs of desiredSlots) {
    let chosen: WheelDef | undefined;
    const roll = rand();
    const prefs =
      tier === "starter" && roll > 0.82
        ? (["rare", ...slotPrefs] as HoloRarity[])
        : tier === "lv2" && roll > 0.65
          ? (["legendary", "phantom", ...slotPrefs] as HoloRarity[])
          : slotPrefs;

    for (const r of prefs) {
      chosen = byRarity[r].find((w) => !pickedIds.has(w.id));
      if (chosen) break;
    }
    if (!chosen) {
      chosen = shuffle(unique).find((w) => !pickedIds.has(w.id));
    }
    if (chosen) {
      picked.push(chosen);
      pickedIds.add(chosen.id);
    }
  }

  return shuffle(picked);
}

const TRADER_ROSTER = [
  {
    username: "card_broker_lin",
    displayName: "Market Lin",
    trustLevel: 3,
    msgTpl: "Just ripped a duplicate. Trading for a {tag} Unit to finish my circuit.",
  },
  {
    username: "holo_collector",
    displayName: "Vault Completionist",
    trustLevel: 4,
    msgTpl: "One {tag} Unit away from ★2. Offering a holo from the vault.",
  },
  {
    username: "late_night_coder",
    displayName: "Night Trader",
    trustLevel: 2,
    msgTpl: "Building a {tag} link. Have a Unit that fits? I can trade now.",
  },
  {
    username: "plaza_host_bot",
    displayName: "Plaza Attendant",
    trustLevel: 4,
    msgTpl: "Daily trade is open. Any {tag} card takes this holo home.",
  },
] as const;

export function getTradeOffers(
  pulse: DailyPulse,
  extraPool?: readonly WheelDef[],
): TradeOffer[] {
  const combined = [
    ...DEFAULT_PHANTOM_WHEELS,
    ...BASE_WHEELS.filter((w) => w.rarity !== "common"),
    ...(extraPool ?? []).filter((w) => w.rarity !== "common"),
  ];
  const unique: WheelDef[] = [];
  const seen = new Set<string>();
  for (const w of combined) {
    if (!seen.has(w.id)) {
      seen.add(w.id);
      unique.push(w);
    }
  }

  const rand = makeSeededRand(`trade:${pulse.seed}:${pulse.weather.id}`);
  const shuffled = [...unique];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = shuffled[i]!;
    shuffled[i] = shuffled[j]!;
    shuffled[j] = tmp;
  }

  const offers: TradeOffer[] = [];
  for (let i = 0; i < 4 && i < shuffled.length; i++) {
    const offeredWheel = shuffled[i]!;
    const trader = TRADER_ROSTER[i % TRADER_ROSTER.length]!;
    const otherTags = ALL_TAGS.filter((t) => !offeredWheel.tags.includes(t));
    const wantedTag =
      otherTags[Math.floor(rand() * otherTags.length)] ?? ALL_TAGS[i % ALL_TAGS.length]!;
    offers.push({
      id: `trade-${pulse.weather.id}-${i + 1}-${offeredWheel.id}`,
      traderUsername: trader.username,
      traderDisplayName: trader.displayName,
      traderTrustLevel: trader.trustLevel,
      traderAvatarSeed: `trader:${trader.username}:${i}`,
      offeredWheel,
      wantedTag,
      message: trader.msgTpl.replace("{tag}", TAG_META[wantedTag].label),
    });
  }

  return offers;
}

export function getLivePlazaFeed(
  pulse: DailyPulse,
  playerCard?: PlayerTrueCard | null,
): LiveFeedItem[] {
  const rand = makeSeededRand(`feed:${pulse.seed}`);
  const packName = pulse.weather.title.includes("11.11")
    ? "11.11 Foil Pack"
    : pulse.weather.title.includes("Midnight Drop")
      ? "Midnight Drop Pack"
      : "Emergency Supply Pack";

  const presetItems: LiveFeedItem[] = [
    {
      id: `feed-${pulse.weather.id}-1`,
      username: "neo_bot",
      trustLevel: 4,
      avatarSeed: "feed:neo_bot",
      actionText: `Ripped UR #0120 Sovereign Guard from the ${packName}. Core Lock is in my lead slot.`,
      rarity: "legendary",
    },
    {
      id: `feed-${pulse.weather.id}-2`,
      username: "TeaHermit",
      trustLevel: 3,
      avatarSeed: "feed:moyu",
      actionText: "Core Lock held at 1 through the double. Then I countered and cleared T4.",
      rarity: "phantom",
    },
    {
      id: `feed-${pulse.weather.id}-3`,
      username: "vibe_crafter",
      trustLevel: 2,
      avatarSeed: "feed:vibe_crafter",
      actionText: "Fused 3AM Warlord to ★2, then fired six bolts in one round at half Core.",
      rarity: "rare",
    },
    {
      id: `feed-${pulse.weather.id}-4`,
      username: "RewriteRust",
      trustLevel: 3,
      avatarSeed: "feed:rust",
      actionText: "Linked three FURY Units, won four rounds, and took zero Core damage.",
      rarity: "legendary",
    },
    {
      id: `feed-${pulse.weather.id}-5`,
      username: "PatchDigest",
      trustLevel: 3,
      avatarSeed: "feed:pincher",
      actionText: "Scrap Radar benched the Gatekeeper’s ace for two rounds. One clean hit cleared the gate.",
      rarity: "phantom",
    },
    {
      id: `feed-${pulse.weather.id}-6`,
      username: "WildIdea",
      trustLevel: 2,
      avatarSeed: "feed:wild",
      actionText: "Assist report: My Signature Core holo has helped 18 pilots clear the gates!",
      rarity: "phantom",
    },
    {
      id: `feed-${pulse.weather.id}-7`,
      username: "vanilla_artisan",
      trustLevel: 2,
      avatarSeed: "feed:vanilla",
      actionText: `Daily drop: black-gold UR #0121 Load Balancer. The star advantage held.`,
      rarity: "legendary",
    },
    {
      id: `feed-${pulse.weather.id}-8`,
      username: "melon_watcher",
      trustLevel: 1,
      avatarSeed: "feed:melon",
      actionText: `At [${
        pulse.weather.title.includes("·")
          ? `${pulse.weather.title.split("·")[0]!.trim()} Rack`
          : pulse.weather.title
      }] · Round ${3 + Math.floor(rand() * 5)} against the Gatekeeper`,
      rarity: "common",
    },
  ];

  if (playerCard) {
    const playerItem: LiveFeedItem = {
      id: `feed-player-${playerCard.id}`,
      username: playerCard.username,
      trustLevel: playerCard.trustLevel,
      avatarSeed: playerCard.avatarSeed,
      actionText: `Minted Signature Core holo ${playerCard.serialNo} [${playerCard.displayName}] into the live pool.`,
      rarity: playerCard.rarity,
    };
    return [playerItem, ...presetItems.slice(0, 7)];
  }

  return presetItems;
}

// ---------------------------------------------------------------------------
// 6. Deterministic Seeded Daily Leaderboard (1 Hero + 3 Assists Builds)
// ---------------------------------------------------------------------------
interface RivalTemplate {
  username: string;
  initials: string;
  trustLevel: number;
  baseScore: number;
  ascended: boolean;
  wheels: string[];
  epitaphOrBuild: string;
}

const RIVAL_POOL: readonly RivalTemplate[] = [
  {
    username: "neo_bot",
    initials: "NB",
    trustLevel: 4,
    baseScore: 6420,
    ascended: true,
    wheels: ["Sovereign Guard", "Sandbox Guard", "Quickstart Mentor", "Sandbox Auditor"],
    epitaphOrBuild: "Sovereign Guard · Four AEGIS Units cleared Endless Overclock 1.",
  },
  {
    username: "RewriteRust",
    initials: "RS",
    trustLevel: 3,
    baseScore: 5180,
    ascended: true,
    wheels: ["Borrow Checker", "Thread King", "Bare Metal Smith", "Load Balancer"],
    epitaphOrBuild: "Borrow Checker · Upgraded while behind and broke a stalemate to shut out T4.",
  },
  {
    username: "TeaHermit",
    initials: "TH",
    trustLevel: 3,
    baseScore: 4560,
    ascended: true,
    wheels: ["Clay Hermit", "Teahouse Keeper", "Core Medic", "Relay Saint"],
    epitaphOrBuild: "Clay Hermit · Cleared T4 by keeping an eight-point Core healthy.",
  },
  {
    username: "PatchDigest",
    initials: "PD",
    trustLevel: 3,
    baseScore: 4210,
    ascended: true,
    wheels: ["Zero Cost Guru", "429 Router", "Patch Digest", "Heirloom Host"],
    epitaphOrBuild: "Zero Cost Guru · Four SURGE Units kept the Gatekeeper on cooldown.",
  },
  {
    username: "NightDebugger",
    initials: "ND",
    trustLevel: 3,
    baseScore: 3480,
    ascended: false,
    wheels: ["4AM Breakpoint Hunter", "Full Stack Burner", "Cold Brew Runner", "3AM Warlord"],
    epitaphOrBuild: "Fell at Lv.3 · The T4 Auditor countered an all-FURY double with BREAKER.",
  },
  {
    username: "WildIdea",
    initials: "WI",
    trustLevel: 2,
    baseScore: 2640,
    ascended: false,
    wheels: ["Wild Idea Engine", "Midnight Threader", "Swarm Commander"],
    epitaphOrBuild: "Fell at Lv.3 · Two stalemates filled the pool. One counter breached the Core.",
  },
  {
    username: "DocPurist",
    initials: "DP",
    trustLevel: 3,
    baseScore: 1410,
    ascended: false,
    wheels: ["Pixel Purist", "Feed Spectator", "Quickstart Mentor"],
    epitaphOrBuild: "Fell at Lv.2 · Took the 429 Breaker’s round-three double volley head-on.",
  },
  {
    username: "NodeBaron",
    initials: "NB",
    trustLevel: 2,
    baseScore: 980,
    ascended: false,
    wheels: ["Heirloom Host", "Scrap Radar", "Relay Saint"],
    epitaphOrBuild: "Fell at Lv.2 · The ace was on cooldown. FURY caught the lone Signature Core.",
  },
  {
    username: "StackGambler",
    initials: "SG",
    trustLevel: 2,
    baseScore: 460,
    ascended: false,
    wheels: ["Combo Tightrope", "Cold Brew Runner"],
    epitaphOrBuild: "Fell at Lv.1 · Doubled blind in round one and hit a stalemate.",
  },
  {
    username: "GhostLurker",
    initials: "GL",
    trustLevel: 1,
    baseScore: 260,
    ascended: false,
    wheels: ["Teahouse Keeper", "Feed Spectator"],
    epitaphOrBuild: "Fell at Lv.1 · The Gatekeeper read the Signature Core after it opened every round.",
  },
];

export function buildLeaderboard(
  pulseSeed: string,
  playerEntry: Omit<LeaderboardEntry, "rank"> | null,
  savedEntries: LeaderboardEntry[],
): LeaderboardEntry[] {
  const rand = makeSeededRand(`lb:${pulseSeed}`);
  const byUser = new Map<string, Omit<LeaderboardEntry, "rank">>();

  for (const rival of RIVAL_POOL) {
    const jitter = Math.round((rand() - 0.45) * 240);
    const score = Math.max(100, rival.baseScore + jitter);
    const ascended = rival.ascended && score >= 2500;
    byUser.set(`rival:${rival.username}`, {
      username: rival.username,
      initials: rival.initials,
      trustLevel: rival.trustLevel,
      score,
      ascended,
      wheels: [...rival.wheels],
      epitaphOrBuild: rival.epitaphOrBuild,
      isPlayer: false,
    });
  }

  for (const saved of savedEntries) {
    const key = `saved:${saved.username}`;
    const existing = byUser.get(key);
    if (
      !existing ||
      (saved.ascended && !existing.ascended) ||
      (saved.ascended === existing.ascended && saved.score >= existing.score)
    ) {
      byUser.set(key, {
        username: saved.username,
        initials: saved.initials,
        trustLevel: saved.trustLevel,
        score: saved.score,
        ascended: saved.ascended,
        wheels: [...saved.wheels],
        epitaphOrBuild: saved.epitaphOrBuild,
        isPlayer: Boolean(saved.isPlayer),
      });
    }
  }

  if (playerEntry) {
    for (const v of byUser.values()) {
      if (v.username === playerEntry.username) {
        v.isPlayer = false;
      }
    }
    const key = `saved:${playerEntry.username}`;
    const prev = byUser.get(key);
    if (
      !prev ||
      (playerEntry.ascended && !prev.ascended) ||
      (playerEntry.ascended === prev.ascended && playerEntry.score >= prev.score)
    ) {
      byUser.set(key, { ...playerEntry, isPlayer: true });
    } else {
      byUser.set(key, { ...prev, isPlayer: true });
      byUser.set(`current:${playerEntry.username}:${playerEntry.score}`, {
        ...playerEntry,
        isPlayer: true,
      });
    }
  }

  const merged = Array.from(byUser.values()).sort((a, b) => {
    if (a.ascended !== b.ascended) return a.ascended ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    return a.username.localeCompare(b.username);
  });

  return merged.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

// ---------------------------------------------------------------------------
// 7. T4 UGC Meme Workshop Gatekeeper & Balanced Card Minting
// ---------------------------------------------------------------------------
const BLOCKED_KEYWORDS = [
  "<script",
  "</script",
  "javascript:",
  "onerror=",
  "onload=",
  "\u52a0\u5fae\u4fe1",
  "\u52a0v",
  "\u5f15\u6d41",
  "\u4ee3\u5237",
  "\u535a\u5f69",
  "\u8d4c\u535a",
  "\u8272\u60c5",
  "\u5916\u6302",
  "\u7070\u4ea7",
  "\u50bb\u903c",
  "\u4ed6\u5988",
  "fuck",
  "shit",
] as const;

function inferTagsFromText(text: string, fallback: SynergyTag): SynergyTag[] {
  const t = text.toLowerCase();
  const matched: SynergyTag[] = [];
  if (/agent|vibe|\u5e76\u53d1|\u72c2\u98d9|ai|\u6a21\u578b|\u51b2\u523a|\u5bf9\u7ebf|\u51b0\u7f8e\u5f0f|threads|cold brew|sprint/.test(t)) matched.push("vibe");
  if (/\u5f00\u6e90|pr|issue|star|\u4ed3\u5e93|\u6587\u6863|\u5206\u4eab|mit|\u5582\u996d|open source|repo|docs|quickstart/.test(t)) matched.push("opensource");
  if (/\u767d\u5ad6|\u514d\u8d39|\u7701\u6d41|\u7f13\u5b58|\u53cd\u4ee3|\u989d\u5ea6|\u5c0f\u9e21|token|\u501f\u9274|free tier|cache|relay|quota|scrap radar/.test(t)) matched.push("baipiao");
  if (/\u6478\u9c7c|\u5496\u5561|\u7761|\u8336|\u5403\u74dc|\u4f11\u606f|\u706b\u9505|\u4e0b\u73ed|\u67b8\u675e|off grid|coffee|tea|rest|hotpot/.test(t)) matched.push("moyu");
  if (/\u624b\u6413|\u6e90\u7801|\u96f6\u4f9d\u8d56|rust|\u6b63\u5219|\u72b6\u6001\u673a|\u6027\u80fd|\u5e95\u5c42|\u6c99\u76d2|bare metal|source|zero dep|regex|state machine|performance|sandbox/.test(t)) matched.push("hardcore");
  if (matched.length === 0) return [fallback];
  return matched.slice(0, 2);
}

export function createWorkshopCard(input: {
  author: UserProfile;
  title: string;
  body: string;
  leftLabel: string;
  rightLabel: string;
}): { ok: true; submission: WorkshopSubmission } | { ok: false; error: string } {
  return buildWorkshopCard(input);
}

function buildWorkshopCard(
  input: Parameters<typeof createWorkshopCard>[0],
  presetHash?: number,
): ReturnType<typeof createWorkshopCard> {
  const title = (input.title ?? "").trim();
  const body = (input.body ?? "").trim();
  const leftLabel = (input.leftLabel ?? "").trim();
  const rightLabel = (input.rightLabel ?? "").trim();

  if (title.length < 4 || title.length > 24) {
    return { ok: false, error: "Title must be 4–24 characters." };
  }
  if (body.length < 10 || body.length > 90) {
    return { ok: false, error: "Description must be 10–90 characters." };
  }
  if (leftLabel.length < 2 || leftLabel.length > 14) {
    return { ok: false, error: "Left option must be 2–14 characters." };
  }
  if (rightLabel.length < 2 || rightLabel.length > 14) {
    return { ok: false, error: "Right option must be 2–14 characters." };
  }
  if (leftLabel === rightLabel) {
    return { ok: false, error: "Give the options different labels." };
  }

  const combined = `${title} ${body} ${leftLabel} ${rightLabel}`.toLowerCase();
  if (/(.)\1{5,}/.test(combined)) {
    return { ok: false, error: "Foundry check: remove repeated characters." };
  }
  for (const kw of BLOCKED_KEYWORDS) {
    if (combined.includes(kw)) {
      return {
        ok: false,
        error: "Foundry check: remove ads, script tags, or abusive language.",
      };
    }
  }

  const h = presetHash ?? hashString(`${input.author.username}:${title}:${body}`);
  const leftRep = clamp(25 + (h % 4), 22, 28);
  const rightRep = clamp(22 + ((h >>> 3) % 4), 22, 28);

  const leftEnergy = clamp(-(8 + (h % 5)), -12, 10);
  const leftQuota = clamp(-(5 + ((h >>> 5) % 6)), -12, 10);
  const rightEnergy = clamp(6 + ((h >>> 7) % 5), -12, 10);
  const rightSanity = clamp(6 + ((h >>> 11) % 5), -12, 10);

  const leftTags: SynergyTag[] =
    presetHash === undefined ? inferTagsFromText(`${title} ${leftLabel}`, "vibe") : ["vibe"];
  const rightTags: SynergyTag[] =
    presetHash === undefined ? inferTagsFromText(`${rightLabel} ${body}`, "moyu") : ["moyu"];

  const leftTagNames = leftTags.map((t) => TAG_META[t].label).join(" / ");
  const rightTagNames = rightTags.map((t) => TAG_META[t].label).join(" / ");

  const id = `ugc-${h.toString(16)}`;
  const username = input.author.username || "guest_lao";
  const initials = input.author.initials || username.slice(0, 2).toUpperCase();

  const card: EventCard = {
    id,
    title,
    category: "Card Foundry",
    body,
    minStage: 0,
    maxStage: 3,
    author: {
      username,
      trustLevel: input.author.trustLevel,
      initials,
    },
    left: {
      label: leftLabel,
      hint: `Strike first · Take the opening [${leftTagNames}]`,
      impact: {
        energy: leftEnergy,
        quota: leftQuota,
        baseRep: leftRep,
        multBonus: 0.1,
        tags: leftTags,
        flavorOutcome: `You followed @${username}’s play and scored on the opening.`,
      },
    },
    right: {
      label: rightLabel,
      hint: `Hold shield · Set up a counter [${rightTagNames}]`,
      impact: {
        energy: rightEnergy,
        sanity: rightSanity,
        baseRep: rightRep,
        tags: rightTags,
        flavorOutcome: `You followed @${username}’s circuit plan and gained shield and Score.`,
      },
    },
  };

  const submission: WorkshopSubmission = {
    id,
    author: username,
    trustLevel: input.author.trustLevel,
    title,
    body,
    leftLabel,
    rightLabel,
    votes: 1,
    createdAt: "2026-11-11",
    card,
  };

  return { ok: true, submission };
}

export const DEFAULT_WORKSHOP_SUBMISSIONS: readonly WorkshopSubmission[] = (() => {
  const seeds: Array<{
    author: UserProfile;
    title: string;
    body: string;
    leftLabel: string;
    rightLabel: string;
    votes: number;
    presetHash: number;
  }> = [
    {
      author: {
        id: "u-seed-1",
        username: "neo_bot",
        name: "Neo Bot",
        initials: "NB",
        trustLevel: 4,
        avatarUrl: null,
        isGuest: false,
      },
      title: "One Core Comeback",
      body: "The Gatekeeper doubled in round 5. My Signature Core held at 1 and hit back.",
      leftLabel: "Hit Back",
      rightLabel: "Brew and Heal",
      votes: 42,
      presetHash: 0xa2482f35,
    },
    {
      author: {
        id: "u-seed-2",
        username: "TeaHermit",
        name: "Tea Hermit",
        initials: "TH",
        trustLevel: 3,
        avatarUrl: null,
        isGuest: false,
      },
      title: "Projector Pop-Up",
      body: "I was sharing my screen when the holo alert popped: my Core helped a pilot clear T4.",
      leftLabel: "Start a Run",
      rightLabel: "Hide the Tab",
      votes: 31,
      presetHash: 0x17ff8844,
    },
    {
      author: {
        id: "u-seed-3",
        username: "PatchDigest",
        name: "Patch Digest",
        initials: "PD",
        trustLevel: 3,
        avatarUrl: null,
        isGuest: false,
      },
      title: "Double Radar Lock",
      body: "Two perfect counters. Scrap Radar put both of the Gatekeeper’s aces on cooldown.",
      leftLabel: "Double Down",
      rightLabel: "Hold with Core",
      votes: 27,
      presetHash: 0x487b157a,
    },
  ];

  const out: WorkshopSubmission[] = [];
  for (const item of seeds) {
    // Keep the shipped IDs, stats, and tags stable when display copy changes.
    const res = buildWorkshopCard(item, item.presetHash);
    if (res.ok) {
      out.push({ ...res.submission, votes: item.votes });
    }
  }
  return out;
})();

// ---------------------------------------------------------------------------
// 8. Copy-Paste Forum Battle Report Formatter (1 Hero + 3 Fellows Clash!)
// ---------------------------------------------------------------------------
const RARITY_TAG: Record<HoloRarity, string> = {
  common: "R",
  rare: "SR",
  phantom: "SSR",
  legendary: "UR",
};

export function formatBattleReport(state: RunState, rank?: number): string {
  const modeLabel = state.mode === "daily" ? "Daily Pulse Trial" : "Free Overclock";
  const enteredEndless =
    Boolean(state.endlessMode) ||
    state.history.some((a) => (a as { type: string }).type === "enter_endless");
  const stageName = formatStageLabel(state.stage, enteredEndless);
  const isVictory = state.phase === "victory";
  const statusLine = isVictory
    ? enteredEndless && state.stage >= 4
      ? `CLEARED · ${stageName} · Four slots in sync`
      : "CLEARED · T4 Overclock"
    : state.ascendedEver
      ? `T4 CLEARED · Run ended at ${stageName} (round ${state.totalTurn})`
      : `RUN ENDED · ${stageName} (round ${state.totalTurn})`;

  const rankBadge = typeof rank === "number" && rank > 0 ? ` · Daily Rank #${rank}` : "";
  const actionTrace = state.history
    .map((raw) => {
      const a = raw as {
        type: string;
        slotIndex?: number;
        allIn?: boolean;
        side?: "left" | "right";
        pickIndex?: number;
        fromIndex?: number;
        toIndex?: number;
        action?: { type: string; slotIndex?: number; cardUid?: string | null };
      };
      switch (a.type) {
        case "clash_commit":
          return `C${a.slotIndex ?? 0}${a.allIn ? "!" : ""}`;
        case "choice":
          return a.side === "left" ? "L" : "R";
        case "combat":
          if (!a.action) return "C";
          switch (a.action.type) {
            case "play_card":
              return "P";
            case "use_assist":
              return `A${a.action.slotIndex ?? 1}`;
            case "end_turn":
              return "T";
            case "respond":
              return a.action.cardUid ? "R" : "X";
            default:
              return "C";
          }
        case "draft":
          return `D${a.pickIndex ?? 0}`;
        case "reorder":
          return `S${a.fromIndex ?? 0}${a.toIndex ?? 0}`;
        case "enter_endless":
          return "E";
        default:
          return a.type.slice(0, 1).toUpperCase();
      }
    })
    .join("");
  const replayHash = hashString(`${state.seed}|${state.reputation}|${actionTrace}`)
    .toString(16)
    .toUpperCase()
    .padStart(8, "0");

  const squadLines =
    state.wheels.length > 0
      ? state.wheels
          .map((w, idx) => {
            const roleTag = idx === 0 ? "Signature Core" : `Unit ${idx}`;
            const badge = RARITY_TAG[w.rarity] ?? "SR";
            const starStr = (w.starLevel ?? 1) > 1 ? ` ★${w.starLevel}` : "";
            const handle = w.fellow?.username ?? w.author?.username;
            const partners = w.swornPartners ?? w.fellow?.swornPartners ?? [];
            const partnerStr =
              partners.length > 0
                ? ` (Bonds: ${partners.map((p) => `@${p}`).join("/")})`
                : "";
            const skill = w.shortSkill ?? w.fellow?.shortSkill ?? "";
            const handleStr = handle ? ` @${handle}` : "";
            const skillStr = skill ? ` · ${skill}` : "";
            return ` [${roleTag}] [${badge} ${w.code}${starStr}] ${w.name}${handleStr}${partnerStr}${skillStr}`;
          })
          .join("\n")
      : " [Solo Core]";

  const lines: string[] = [
    "```text",
    "╔══════════════════════════════════════════════════════╗",
    "║   VOLT CIRCUIT · RUN REPORT                          ║",
    "╚══════════════════════════════════════════════════════╝",
    `Pilot · @${state.user.username} (Lv.${state.user.trustLevel})`,
    `Mode · ${modeLabel} · ${state.weather.title} (${state.weather.date})`,
    statusLine,
  ];

  if (!isVictory && state.death) {
    const deathTitle = state.death.title || "Core breached · Lost the volley";
    const deathEpitaph =
      state.death.epitaph || "One final volley breached the Core.";
    lines.push(`Loss · [${deathTitle}] · ${deathEpitaph}`);
  } else if (!isVictory && state.boss) {
    lines.push(
      `Loss · Fell to [${state.boss.name} · ${state.boss.title}]`,
    );
  }

  const hpSuffix = state.duel?.seatA
    ? ` · Final ${state.duel.seatA.hp}/${state.duel.seatA.maxHp} Core`
    : "";

  lines.push(
    `Score · ${state.reputation.toLocaleString()}${rankBadge}${hpSuffix}`,
    `Circuit · 1 Signature Core + ${Math.max(0, state.wheels.length - 1)} Units`,
    squadLines,
    `Replay · ${state.seed} · #${replayHash}`,
    "```",
  );

  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// 9. v2.0 Simultaneous Holo-Unit Clash Challengers & Room Rival Builder
// ---------------------------------------------------------------------------
function cloneWheelWithStar(wheel: WheelDef, starLevel?: 1 | 2 | 3): WheelDef {
  return {
    ...wheel,
    tags: [...wheel.tags],
    ...(starLevel && starLevel > 1 ? { starLevel } : {}),
    ...(wheel.swornPartners ? { swornPartners: [...wheel.swornPartners] } : {}),
    fellow: wheel.fellow ? { ...wheel.fellow } : undefined,
    author: wheel.author ? { ...wheel.author } : undefined,
  };
}

function pickWheelById(
  poolMap: Map<string, WheelDef>,
  id: string,
  fallbackIdx: number,
  starLevel?: 1 | 2 | 3,
): WheelDef {
  const found =
    poolMap.get(id) ??
    BASE_WHEELS[fallbackIdx % BASE_WHEELS.length]!;
  return cloneWheelWithStar(found, starLevel);
}

const RARITY_WEIGHT: Record<HoloRarity, number> = {
  legendary: 4,
  phantom: 3,
  rare: 2,
  common: 1,
};

export function getPvpRivals(
  pulse: DailyPulse,
  extraPool?: readonly WheelDef[],
): PvpFighter[] {
  const poolMap = new Map<string, WheelDef>();
  for (const w of BASE_WHEELS) poolMap.set(w.id, w);
  for (const w of DEFAULT_PHANTOM_WHEELS) poolMap.set(w.id, w);
  for (const w of extraPool ?? []) {
    if (!poolMap.has(w.id)) poolMap.set(w.id, w);
  }

  const boostedTag: SynergyTag = pulse.weather.tagBoost?.tag ?? "vibe";
  const championFlexAssistId =
    boostedTag === "baipiao"
      ? "phantom-token-pincher"
      : boostedTag === "hardcore"
        ? "wheel-os04"
        : boostedTag === "moyu"
          ? "phantom-moyu-xianren"
          : "phantom-wild-idea";

  const customExtra = (extraPool ?? []).find(
    (w) => w.tags.includes(boostedTag) && !w.id.startsWith("wheel-"),
  );

  return [
    {
      id: "rival-pantry_immortal",
      username: "pantry_immortal",
      displayName: "Clay Sentinel",
      trustLevel: 1,
      avatarSeed: `pvp:pantry_immortal:${pulse.seed}`,
      avatarUrl: null,
      taunt: "Seven Core and a pot of tea. As long as my Core holds, it keeps coming back.",
      wheels: [
        pickWheelById(poolMap, "phantom-moyu-xianren", 6),
        pickWheelById(poolMap, "wheel-os01", 2),
        pickWheelById(poolMap, "wheel-os04", 17),
        pickWheelById(poolMap, "wheel-my03", 13),
      ],
    },
    {
      id: "rival-wool_master",
      username: "wool_master",
      displayName: "Rack Scavenger",
      trustLevel: 2,
      avatarSeed: `pvp:wool_master:${pulse.seed}`,
      avatarUrl: null,
      taunt: "My Heirloom Node is locked in. Scrap Radar might bench your ace for two rounds.",
      wheels: [
        pickWheelById(poolMap, "wheel-bp04", 15, 2),
        pickWheelById(poolMap, "wheel-bp01", 4),
        pickWheelById(poolMap, "wheel-bp02", 5),
        pickWheelById(poolMap, "wheel-bp03", 10),
      ],
    },
    {
      id: "rival-melon_lord",
      username: "melon_lord",
      displayName: "Flame Feed King",
      trustLevel: 3,
      avatarSeed: `pvp:melon_lord:${pulse.seed}`,
      avatarUrl: null,
      taunt: "Your lamps fill my pool. Take this round and I will hit back for two Core.",
      wheels: [
        pickWheelById(poolMap, "wheel-os03", 12, 2),
        pickWheelById(poolMap, "wheel-my02", 7),
        pickWheelById(poolMap, "wheel-hc03", 14),
        pickWheelById(poolMap, "wheel-vb03", 11),
      ],
    },
    {
      id: "rival-vibe_king",
      username: "vibe_king",
      displayName: "Midnight Warlord",
      trustLevel: 3,
      avatarSeed: `pvp:vibe_king:${pulse.seed}`,
      avatarUrl: null,
      taunt: "Four FURY links and a cold brew. I only need half a Core to blow your circuit.",
      wheels: [
        pickWheelById(poolMap, "wheel-vb04", 16, 2),
        pickWheelById(poolMap, "wheel-vb01", 0),
        pickWheelById(poolMap, "wheel-hc01", 8),
        pickWheelById(poolMap, "wheel-vb02", 1),
      ],
    },
    {
      id: "rival-neo_bot",
      username: "neo_bot",
      displayName: "Sandbox Marshal",
      trustLevel: 4,
      avatarSeed: `pvp:neo_bot:${pulse.seed}`,
      avatarUrl: null,
      taunt: "Green shields and upgraded Units. Think your rig can pass my audit?",
      wheels: [
        pickWheelById(poolMap, "phantom-neo-bot", 17, 2),
        pickWheelById(poolMap, "wheel-hc05", 19),
        pickWheelById(poolMap, "phantom-rust-rewrite", 8),
        pickWheelById(poolMap, "wheel-my05", 20),
      ],
    },
    {
      id: "rival-linuxdo_champion",
      username: "linuxdo_champion",
      displayName: "Sovereign Host",
      trustLevel: 4,
      avatarSeed: `pvp:linuxdo_champion:${pulse.seed}`,
      avatarUrl: null,
      taunt: "My Core Lock is ready and the swarm is overclocked. Can you take a double volley?",
      wheels: [
        pickWheelById(poolMap, "wheel-hc05", 19, 2),
        pickWheelById(poolMap, "wheel-vb05", 21, 2),
        pickWheelById(poolMap, "wheel-bp05", 22),
        customExtra
          ? cloneWheelWithStar(customExtra, 1)
          : pickWheelById(poolMap, championFlexAssistId, 12),
      ],
    },
  ];
}

const ROOM_CHALLENGER_PERSONAS: ReadonlyArray<{
  username: string;
  displayName: string;
  trustLevel: number;
  tauntTpl: string;
}> = [
  {
    username: "summit_coder",
    displayName: "Summit Warden",
    trustLevel: 4,
    tauntTpl: "Room #{code} checks out. Up here the storm hits fast. Watch me route through your pillar.",
  },
  {
    username: "packet_sniffer",
    displayName: "Packet Slicer",
    trustLevel: 3,
    tauntTpl: "Welcome to room #{code}. I already know which of your Units is on cooldown.",
  },
  {
    username: "kernel_hacker",
    displayName: "Kernel Ferryman",
    trustLevel: 4,
    tauntTpl: "Room #{code} rules are simple. Wire four slots. Draw, Bank & Fire.",
  },
  {
    username: "midnight_merger",
    displayName: "Midnight Merger",
    trustLevel: 3,
    tauntTpl: "Room #{code} is primed on cold brew. Your next volley is coming in double.",
  },
  {
    username: "cache_wizard",
    displayName: "Cache Alchemist",
    trustLevel: 3,
    tauntTpl: "Room #{code} locked. Scrap Radar might bench your Unit for one extra round.",
  },
  {
    username: "edge_keeper",
    displayName: "Edge Watch",
    trustLevel: 2,
    tauntTpl: "Room #{code} invite received. The Sovereign Guard is ready. Send it.",
  },
  {
    username: "regex_monk",
    displayName: "Regex Monk",
    trustLevel: 3,
    tauntTpl: "Thread King holds room #{code}. Let’s see whose Core outlasts the storm.",
  },
  {
    username: "zero_dep_hero",
    displayName: "Foil Runner",
    trustLevel: 4,
    tauntTpl: "Room #{code} verified. My breaker is live. Reveal your Signature Core.",
  },
];

export function buildRoomRival(
  roomCode: string,
  pulse: DailyPulse,
  extraPool?: readonly WheelDef[],
): PvpFighter {
  const cleanCode =
    (roomCode || "8848")
      .trim()
      .replace(/^#+/, "")
      .replace(/[^0-9A-Za-z_-]/g, "")
      .slice(0, 8)
      .toUpperCase() || "8848";

  const seedKey = `room:${cleanCode}:${pulse.seed}`;
  const rand = makeSeededRand(seedKey);
  const codeHash = hashString(cleanCode);

  const personaIdx =
    cleanCode === "8848"
      ? 0
      : codeHash % ROOM_CHALLENGER_PERSONAS.length;
  const persona = ROOM_CHALLENGER_PERSONAS[personaIdx]!;

  const combined = [
    ...BASE_WHEELS,
    ...DEFAULT_PHANTOM_WHEELS,
    ...(extraPool ?? []),
  ];
  const unique: WheelDef[] = [];
  const seen = new Set<string>();
  for (const w of combined) {
    if (!seen.has(w.id)) {
      seen.add(w.id);
      unique.push(w);
    }
  }

  const focusTag = ALL_TAGS[Math.floor(rand() * ALL_TAGS.length)] ?? "vibe";
  const shuffle = <T>(arr: readonly T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = copy[i]!;
      copy[i] = copy[j]!;
      copy[j] = tmp;
    }
    return copy;
  };

  const shuffledAll = shuffle(unique);
  const heroCandidates = [...shuffledAll].sort(
    (a, b) => RARITY_WEIGHT[b.rarity] - RARITY_WEIGHT[a.rarity],
  );
  const tagHeroCandidates = heroCandidates.filter((w) => w.tags.includes(focusTag));
  const tagAssistCandidates = shuffledAll.filter((w) => w.tags.includes(focusTag));
  const guardianOrControlCandidates = shuffledAll.filter(
    (w) => w.pillar === "guardian" || w.pillar === "drama",
  );

  const picked: WheelDef[] = [];
  const pickedIds = new Set<string>();
  const pickedArchetypes = new Set<string>();

  const tryTake = (
    candidates: readonly WheelDef[],
    star?: 1 | 2 | 3,
    preferDistinctArchetype = true,
  ): boolean => {
    const found =
      (preferDistinctArchetype
        ? candidates.find(
            (w) =>
              !pickedIds.has(w.id) &&
              (!w.archetypeId || !pickedArchetypes.has(w.archetypeId)),
          )
        : undefined) ?? candidates.find((w) => !pickedIds.has(w.id));
    if (!found) return false;
    pickedIds.add(found.id);
    if (found.archetypeId) pickedArchetypes.add(found.archetypeId);
    picked.push(cloneWheelWithStar(found, star));
    return true;
  };

  // Slot 0: ★2 Signature Hero (本命卡)
  if (!tryTake(tagHeroCandidates, 2)) {
    tryTake(heroCandidates, 2);
  }
  // Slots 1..2: 2 Synergistic Fellows (同道统道友)
  if (!tryTake(tagAssistCandidates)) tryTake(shuffledAll);
  if (!tryTake(tagAssistCandidates)) tryTake(shuffledAll);
  // Slot 3: 1 Defensive / Tactical Fellow (护体/反制道友)
  if (!tryTake(guardianOrControlCandidates)) tryTake(shuffledAll);

  while (picked.length < 4 && picked.length < shuffledAll.length) {
    if (!tryTake(shuffledAll, undefined, false)) break;
  }

  const handleSuffix = cleanCode.slice(0, 4).toLowerCase();
  const username =
    cleanCode === "8848"
      ? "summit_8848"
      : `${persona.username}_${handleSuffix}`;

  return {
    id: `room-rival-${cleanCode}`,
    username,
    displayName: shortDisplayName(persona.displayName, "Arena Pilot"),
    trustLevel: persona.trustLevel,
    avatarSeed: `room:${cleanCode}:${persona.username}`,
    avatarUrl: null,
    taunt: persona.tauntTpl.replace("{code}", cleanCode),
    wheels: picked,
  };
}
