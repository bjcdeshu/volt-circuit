import {
  ARCHETYPE_DEFS,
  inferFallbackArchetypeByTag,
  isValidAccessoryId,
  isValidArchetypeId,
  isValidFoilTint,
  resolveWheelArchetypeId,
} from "./data/archetypes.ts";
import { BASE_CARDS } from "./data/cards.ts";
import { DEFAULT_PHANTOM_WHEELS } from "./data/live-community.ts";
import { BASE_WHEELS } from "./data/wheels.ts";
import { MAX_WHEELS, normalizeWheelBaseId, upgradeWheelStar } from "./engine.ts";
import type {
  ActionRecord,
  ArchetypeId,
  BuildPillarId,
  CircuitBoltColor,
  CircuitCardTrace,
  CircuitPullOutcome,
  CircuitRoundStatus,
  CircuitVolleyOutcome,
  ClashCommit,
  ClashRoundOutcome,
  ClashStampChar,
  ClashStar3CutIn,
  ClashUnitSlot,
  ClashVerdict,
  CloudCountsView,
  DuelMode,
  DuelSeat,
  EventCard,
  GameMode,
  HoloRarity,
  LeaderboardEntry,
  LiveEmoteId,
  PersonaAccessoryId,
  PersonaFoilTint,
  PlayerTrueCard,
  PublicFighterCombatView,
  PvpFighter,
  PvpLeaderboardEntry,
  StageAnomalyDef,
  StageAnomalyId,
  SynergyTag,
  WheelDef,
  WorkshopSubmission,
} from "./types.ts";

export type {
  CircuitBoltColor,
  CircuitCardTrace,
  CircuitPullOutcome,
  CircuitRoundStatus,
  CircuitVolleyOutcome,
  ClashCommit,
  ClashRoundOutcome,
  ClashStampChar,
  ClashStar3CutIn,
  ClashUnitSlot,
  ClashVerdict,
  CloudCountsView,
  DuelMode,
  DuelSeat,
  LiveEmoteId,
  PublicFighterCombatView,
  PvpLeaderboardEntry,
  StageAnomalyDef,
  StageAnomalyId,
} from "./types.ts";

export type DuelRoomStatus = "waiting_for_rival" | "playing" | "finished";

export const PROTOCOL_VERSION = 4 as const;

export interface LiveEmoteDef {
  id: LiveEmoteId;
  icon: string;
  label: string;
  bubbleText: string;
}

export const LIVE_EMOTES: ReadonlyArray<LiveEmoteDef> = [
  {
    id: "unplug_taunt",
    icon: "U",
    label: "Unplugged!",
    bubbleText: "Unplugged!",
  },
  {
    id: "qin_shield",
    icon: "S",
    label: "Shields Up!",
    bubbleText: "Shields Up!",
  },
  {
    id: "question_mark",
    icon: "?",
    label: "That all you got?",
    bubbleText: "That all you got?",
  },
  {
    id: "mercy_boss",
    icon: "G",
    label: "Go easy, pilot.",
    bubbleText: "Go easy, pilot.",
  },
] as const;

export const ALL_CANONICAL_WHEELS: readonly WheelDef[] = [
  ...BASE_WHEELS,
  ...DEFAULT_PHANTOM_WHEELS,
];

export const ALL_CANONICAL_CARDS: readonly EventCard[] = BASE_CARDS;

const VALID_TAGS: readonly SynergyTag[] = [
  "vibe",
  "opensource",
  "baipiao",
  "moyu",
  "hardcore",
];

const VALID_RARITIES: readonly HoloRarity[] = [
  "common",
  "rare",
  "phantom",
  "legendary",
];

const VALID_PILLARS: readonly BuildPillarId[] = [
  "berserk",
  "drama",
  "hoarder",
  "guardian",
];

const CANONICAL_WHEEL_MAP: ReadonlyMap<string, WheelDef> = (() => {
  const map = new Map<string, WheelDef>();
  for (const w of ALL_CANONICAL_WHEELS) {
    map.set(w.id, w);
    const normalized = normalizeWheelBaseId(w.id);
    if (normalized && !map.has(normalized)) {
      map.set(normalized, w);
    }
  }
  return map;
})();

const MAX_COSMETIC_LEN = 48;
const RAW_PICTO_RE =
  /[\p{Extended_Pictographic}\u2600-\u2604\u2607-\u27BF]|\uFE0F|\u200D/gu;

function sanitizeCosmeticText(
  value: unknown,
  maxLen = MAX_COSMETIC_LEN,
  fallback = ""
): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .replace(/\u2764\uFE0F?/gu, "Core")
    .replace(RAW_PICTO_RE, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeAvatarUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 8192) return null;
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:image/svg+xml;") ||
    trimmed.startsWith("data:image/png;") ||
    trimmed.startsWith("data:image/jpeg;") ||
    trimmed.startsWith("data:image/webp;")
  ) {
    return trimmed;
  }
  return null;
}

function clampStarLevel(value: unknown): 1 | 2 | 3 {
  if (typeof value !== "number" || !Number.isFinite(value)) return 1;
  const n = Math.trunc(value);
  if (n >= 3) return 3;
  if (n === 2) return 2;
  return 1;
}

function clampTrustLevel(value: unknown, fallback = 1): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(4, Math.trunc(value)));
}

function sanitizeSwornPartners(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const cleaned = sanitizeCosmeticText(item, 32, "").replace(/^@+/, "");
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= 2) break;
  }
  return out;
}

function sanitizeAssistCount(value: unknown, fallback = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(999_999, Math.trunc(value)));
}

function applyStarUpgrades(baseWheel: WheelDef, targetStar: 1 | 2 | 3): WheelDef {
  const archId = resolveWheelArchetypeId(baseWheel);
  const arch = ARCHETYPE_DEFS[archId];
  let upgraded: WheelDef = {
    ...baseWheel,
    starLevel: 1,
    archetypeId: arch.id,
    pillar: arch.pillar,
    shortSkill: arch.shortSkill,
    desc: baseWheel.desc || arch.desc,
    evaluate: arch.evaluate,
    ...(baseWheel.fellow
      ? {
          fellow: {
            ...baseWheel.fellow,
            archetypeId: arch.id,
            pillar: arch.pillar,
            shortSkill: arch.shortSkill,
          },
        }
      : {}),
  };
  if (targetStar >= 2) {
    upgraded = upgradeWheelStar(upgraded);
  }
  if (targetStar >= 3) {
    upgraded = upgradeWheelStar(upgraded);
  }
  return upgraded;
}

export interface SerializedFellowCosmetics {
  username: string;
  displayName: string;
  trustLevel: number;
  serialNo: string;
  avatarSeed: string;
  avatarUrl?: string | null;
  shortSkill: string;
  quote: string;
  isPlayerCast?: boolean;
  notifyOptIn?: boolean;
  archetypeId?: ArchetypeId;
  pillar?: BuildPillarId;
  accessoryId?: PersonaAccessoryId;
  foilTint?: PersonaFoilTint;
  swornPartners?: string[];
  assistCount?: number;
}

export interface SerializedWheelSnapshot {
  id: string;
  name: string;
  code: string;
  rarity: HoloRarity;
  starLevel: 1 | 2 | 3;
  tags: SynergyTag[];
  desc?: string;
  shortSkill?: string;
  quote?: string;
  archetypeId?: ArchetypeId;
  pillar?: BuildPillarId;
  accessoryId?: PersonaAccessoryId;
  foilTint?: PersonaFoilTint;
  swornPartners?: string[];
  assistCount?: number;
  fellow?: SerializedFellowCosmetics;
}

export interface SerializedFighterSnapshot {
  id: string;
  username: string;
  displayName: string;
  trustLevel: number;
  avatarSeed: string;
  avatarUrl?: string | null;
  taunt: string;
  wheels: SerializedWheelSnapshot[];
}

export function serializeWheel(w: WheelDef): SerializedWheelSnapshot {
  const starLevel = clampStarLevel(w.starLevel ?? 1);
  const tags = w.tags
    .filter((t): t is SynergyTag => VALID_TAGS.includes(t))
    .slice(0, 2);
  const safeTags: SynergyTag[] = tags.length > 0 ? tags : ["vibe"];
  const rarity: HoloRarity = VALID_RARITIES.includes(w.rarity) ? w.rarity : "rare";

  const rawArch = w.archetypeId ?? w.fellow?.archetypeId;
  const archetypeId = isValidArchetypeId(rawArch)
    ? rawArch
    : resolveWheelArchetypeId(w);
  const arch = ARCHETYPE_DEFS[archetypeId];
  const rawPillar = w.pillar ?? w.fellow?.pillar;
  const pillar: BuildPillarId =
    rawPillar && VALID_PILLARS.includes(rawPillar) ? rawPillar : arch.pillar;

  const rawAcc = w.accessoryId ?? w.fellow?.accessoryId;
  const accessoryId = isValidAccessoryId(rawAcc) ? rawAcc : undefined;

  const rawFoil = w.foilTint ?? w.fellow?.foilTint;
  const foilTint = isValidFoilTint(rawFoil) ? rawFoil : undefined;

  const swornPartners = sanitizeSwornPartners(
    w.swornPartners ?? w.fellow?.swornPartners
  );
  const hasAssist =
    w.assistCount !== undefined || w.fellow?.assistCount !== undefined;
  const assistCount = hasAssist
    ? sanitizeAssistCount(w.assistCount ?? w.fellow?.assistCount, 0)
    : undefined;

  const canonicalSkill = sanitizeCosmeticText(
    w.shortSkill ?? arch.shortSkill,
    MAX_COSMETIC_LEN,
    arch.shortSkill
  );

  return {
    id: sanitizeCosmeticText(w.id, 64, "wheel-vb01"),
    name: sanitizeCosmeticText(w.name, MAX_COSMETIC_LEN, "Unknown Unit"),
    code: sanitizeCosmeticText(w.code, 16, "#0801"),
    rarity,
    starLevel,
    tags: safeTags,
    desc: sanitizeCosmeticText(w.desc, 140, arch.desc),
    shortSkill: canonicalSkill,
    ...(w.quote ? { quote: sanitizeCosmeticText(w.quote, MAX_COSMETIC_LEN) } : {}),
    archetypeId,
    pillar,
    ...(accessoryId ? { accessoryId } : {}),
    ...(foilTint ? { foilTint } : {}),
    ...(swornPartners.length > 0 ? { swornPartners } : {}),
    ...(assistCount !== undefined ? { assistCount } : {}),
    ...(w.fellow
      ? {
          fellow: {
            username: sanitizeCosmeticText(
              w.fellow.username,
              MAX_COSMETIC_LEN,
              "fellow_lao"
            ),
            displayName: sanitizeCosmeticText(
              w.fellow.displayName,
              MAX_COSMETIC_LEN,
              w.name
            ),
            trustLevel: clampTrustLevel(w.fellow.trustLevel, 2),
            serialNo: sanitizeCosmeticText(
              w.fellow.serialNo,
              16,
              w.code || "#0801"
            ),
            avatarSeed: sanitizeCosmeticText(
              w.fellow.avatarSeed,
              MAX_COSMETIC_LEN,
              `fellow:${w.id}`
            ),
            avatarUrl: sanitizeAvatarUrl(w.fellow.avatarUrl),
            shortSkill: sanitizeCosmeticText(
              w.fellow.shortSkill,
              MAX_COSMETIC_LEN,
              canonicalSkill
            ),
            quote: sanitizeCosmeticText(
              w.fellow.quote,
              MAX_COSMETIC_LEN,
              w.quote ?? ""
            ),
            ...(w.fellow.isPlayerCast !== undefined
              ? { isPlayerCast: Boolean(w.fellow.isPlayerCast) }
              : {}),
            ...(w.fellow.notifyOptIn !== undefined
              ? { notifyOptIn: Boolean(w.fellow.notifyOptIn) }
              : {}),
            archetypeId,
            pillar,
            ...(accessoryId ? { accessoryId } : {}),
            ...(foilTint ? { foilTint } : {}),
            ...(swornPartners.length > 0 ? { swornPartners } : {}),
            ...(assistCount !== undefined ? { assistCount } : {}),
          },
        }
      : {}),
  };
}

function buildArchetypeBoundTrueCardWheel(
  snap: Partial<SerializedWheelSnapshot>,
  archetypeId: ArchetypeId,
  targetStar: 1 | 2 | 3
): WheelDef {
  const arch = ARCHETYPE_DEFS[archetypeId];
  const rarity: HoloRarity =
    typeof snap.rarity === "string" &&
    (VALID_RARITIES as readonly string[]).includes(snap.rarity)
      ? (snap.rarity as HoloRarity)
      : arch.defaultRarity;

  const rawId = sanitizeCosmeticText(snap.id, MAX_COSMETIC_LEN, "true_guest_card");
  const safeId = rawId.startsWith("true") ? rawId : `true_${rawId}`;
  const username = sanitizeCosmeticText(
    snap.fellow?.username,
    MAX_COSMETIC_LEN,
    "community_lao"
  );
  const name = sanitizeCosmeticText(
    snap.name ?? snap.fellow?.displayName,
    MAX_COSMETIC_LEN,
    arch.title
  ).slice(0, 16);
  const code = sanitizeCosmeticText(
    snap.code ?? snap.fellow?.serialNo,
    12,
    "#0801"
  );
  const trustLevel = clampTrustLevel(snap.fellow?.trustLevel, 2);
  const quote = sanitizeCosmeticText(
    snap.quote ?? snap.fellow?.quote,
    MAX_COSMETIC_LEN,
    "Reveal together. Let the circuits decide."
  );
  const avatarSeed = sanitizeCosmeticText(
    snap.fellow?.avatarSeed,
    MAX_COSMETIC_LEN,
    `true:${username}:${arch.id}`
  );
  const avatarUrl = sanitizeAvatarUrl(snap.fellow?.avatarUrl);

  const rawAcc = snap.accessoryId ?? snap.fellow?.accessoryId;
  const accessoryId: PersonaAccessoryId = isValidAccessoryId(rawAcc)
    ? rawAcc
    : arch.defaultAccessory;
  const rawFoil = snap.foilTint ?? snap.fellow?.foilTint;
  const foilTint = isValidFoilTint(rawFoil) ? rawFoil : undefined;
  const swornPartners = sanitizeSwornPartners(
    snap.swornPartners ?? snap.fellow?.swornPartners
  );
  const assistCount = sanitizeAssistCount(
    snap.assistCount ?? snap.fellow?.assistCount,
    0
  );

  // Server-authoritative: 100% of clash mechanics, tags, pillar, and skill badge come from ARCHETYPE_DEFS!
  const star1Wheel: WheelDef = {
    id: safeId,
    name,
    code,
    rarity,
    starLevel: 1,
    tags: [...arch.tags],
    desc: `@${username} · [${arch.title}] Signature Core: ${arch.desc}`,
    shortSkill: arch.shortSkill,
    quote,
    archetypeId: arch.id,
    pillar: arch.pillar,
    accessoryId,
    ...(foilTint ? { foilTint } : {}),
    ...(swornPartners.length > 0 ? { swornPartners } : {}),
    assistCount,
    fellow: {
      username,
      displayName: name,
      trustLevel,
      serialNo: code,
      avatarSeed,
      avatarUrl,
      shortSkill: arch.shortSkill,
      quote,
      isPlayerCast: true,
      notifyOptIn: Boolean(snap.fellow?.notifyOptIn ?? false),
      archetypeId: arch.id,
      pillar: arch.pillar,
      accessoryId,
      ...(foilTint ? { foilTint } : {}),
      ...(swornPartners.length > 0 ? { swornPartners } : {}),
      assistCount,
    },
    author: {
      username,
      trustLevel,
      initials: name.slice(0, 2).toUpperCase() || "P",
      notifyOptIn: Boolean(snap.fellow?.notifyOptIn ?? false),
    },
    evaluate: arch.evaluate,
  };

  return applyStarUpgrades(star1Wheel, targetStar);
}

export function deserializeWheel(snap: SerializedWheelSnapshot): WheelDef {
  const safeSnap: Partial<SerializedWheelSnapshot> =
    typeof snap === "object" && snap !== null ? snap : {};
  const targetStar = clampStarLevel(safeSnap.starLevel);
  const rawId = typeof safeSnap.id === "string" ? safeSnap.id.trim() : "";
  const baseId = normalizeWheelBaseId(rawId);

  const canonical =
    CANONICAL_WHEEL_MAP.get(rawId) ??
    (baseId ? CANONICAL_WHEEL_MAP.get(baseId) : undefined);

  if (canonical) {
    const upgraded = applyStarUpgrades(canonical, targetStar);
    const swornPartners = sanitizeSwornPartners(
      safeSnap.swornPartners ?? safeSnap.fellow?.swornPartners
    );
    const rawAcc = safeSnap.accessoryId ?? safeSnap.fellow?.accessoryId;
    const accessoryId = isValidAccessoryId(rawAcc)
      ? rawAcc
      : upgraded.accessoryId ?? canonical.fellow?.accessoryId;
    const rawFoil = safeSnap.foilTint ?? safeSnap.fellow?.foilTint;
    const foilTint = isValidFoilTint(rawFoil)
      ? rawFoil
      : upgraded.foilTint ?? canonical.fellow?.foilTint;
    const hasAssist =
      safeSnap.assistCount !== undefined ||
      safeSnap.fellow?.assistCount !== undefined;
    const assistCount = hasAssist
      ? sanitizeAssistCount(
          safeSnap.assistCount ?? safeSnap.fellow?.assistCount,
          upgraded.assistCount ?? 0
        )
      : upgraded.assistCount;

    const withCosmetics: WheelDef = {
      ...upgraded,
      ...(accessoryId ? { accessoryId } : {}),
      ...(foilTint ? { foilTint } : {}),
      ...(swornPartners.length > 0 ? { swornPartners } : {}),
      ...(assistCount !== undefined ? { assistCount } : {}),
    };

    if (!safeSnap.fellow || !canonical.fellow) {
      return withCosmetics;
    }

    // Preserve 100% of canonical archetype, rarity, tags, pillar, and skill badge; only allow bounded <=48 char cosmetics
    const safeQuote = sanitizeCosmeticText(
      safeSnap.fellow.quote,
      MAX_COSMETIC_LEN,
      canonical.fellow.quote
    );
    const safeAvatarSeed = sanitizeCosmeticText(
      safeSnap.fellow.avatarSeed,
      MAX_COSMETIC_LEN,
      canonical.fellow.avatarSeed
    );
    const safeUsername = sanitizeCosmeticText(
      safeSnap.fellow.username,
      MAX_COSMETIC_LEN,
      canonical.fellow.username
    );
    const safeDisplayName = sanitizeCosmeticText(
      safeSnap.fellow.displayName,
      MAX_COSMETIC_LEN,
      canonical.fellow.displayName
    );

    return {
      ...withCosmetics,
      fellow: {
        ...canonical.fellow,
        ...(upgraded.fellow ?? {}),
        username: safeUsername,
        displayName: safeDisplayName,
        avatarSeed: safeAvatarSeed,
        avatarUrl:
          sanitizeAvatarUrl(safeSnap.fellow.avatarUrl) ??
          canonical.fellow.avatarUrl ??
          null,
        quote: safeQuote,
        notifyOptIn: Boolean(
          safeSnap.fellow.notifyOptIn ?? canonical.fellow.notifyOptIn
        ),
        ...(accessoryId ? { accessoryId } : {}),
        ...(foilTint ? { foilTint } : {}),
        ...(swornPartners.length > 0 ? { swornPartners } : {}),
        ...(assistCount !== undefined ? { assistCount } : {}),
      },
    };
  }

  const rawArch = safeSnap.archetypeId ?? safeSnap.fellow?.archetypeId;
  if (isValidArchetypeId(rawArch)) {
    return buildArchetypeBoundTrueCardWheel(safeSnap, rawArch, targetStar);
  }

  const rawTags = Array.isArray(safeSnap.tags)
    ? safeSnap.tags.filter(
        (t): t is SynergyTag =>
          typeof t === "string" && (VALID_TAGS as readonly string[]).includes(t)
      )
    : [];
  const primaryTag: SynergyTag = rawTags[0] ?? "vibe";
  const fallbackArch = inferFallbackArchetypeByTag(primaryTag);
  return buildArchetypeBoundTrueCardWheel(safeSnap, fallbackArch, targetStar);
}

export function serializeFighter(f: PvpFighter): SerializedFighterSnapshot {
  const rawWheels = Array.isArray(f.wheels) ? f.wheels.slice(0, MAX_WHEELS) : [];
  return {
    id: sanitizeCosmeticText(f.id, MAX_COSMETIC_LEN, "fighter-anon"),
    username: sanitizeCosmeticText(f.username, MAX_COSMETIC_LEN, "fellow_lao"),
    displayName: sanitizeCosmeticText(
      f.displayName,
      MAX_COSMETIC_LEN,
      f.username || "Arena Pilot"
    ),
    trustLevel: clampTrustLevel(f.trustLevel, 1),
    avatarSeed: sanitizeCosmeticText(
      f.avatarSeed,
      MAX_COSMETIC_LEN,
      `fighter:${f.username || "anon"}`
    ),
    avatarUrl: sanitizeAvatarUrl(f.avatarUrl),
    taunt: sanitizeCosmeticText(
      f.taunt,
      MAX_COSMETIC_LEN,
      "Signature Core and three Units wired. Send the storm."
    ),
    wheels: rawWheels.map(serializeWheel),
  };
}

export function deserializeFighter(s: SerializedFighterSnapshot): PvpFighter {
  const raw =
    typeof s === "object" && s !== null
      ? s
      : ({} as Partial<SerializedFighterSnapshot>);
  const rawWheels = Array.isArray(raw.wheels)
    ? raw.wheels.slice(0, MAX_WHEELS)
    : [];
  const username = sanitizeCosmeticText(raw.username, MAX_COSMETIC_LEN, "fellow_lao");
  return {
    id: sanitizeCosmeticText(raw.id, MAX_COSMETIC_LEN, `fighter-${username}`),
    username,
    displayName: sanitizeCosmeticText(raw.displayName, MAX_COSMETIC_LEN, username),
    trustLevel: clampTrustLevel(raw.trustLevel, 1),
    avatarSeed: sanitizeCosmeticText(
      raw.avatarSeed,
      MAX_COSMETIC_LEN,
      `fighter:${username}`
    ),
    avatarUrl: sanitizeAvatarUrl(raw.avatarUrl),
    taunt: sanitizeCosmeticText(
      raw.taunt,
      MAX_COSMETIC_LEN,
      "Signature Core and three Units wired. Send the storm."
    ),
    wheels: rawWheels.map(deserializeWheel),
  };
}

export function isValidEmoteId(value: unknown): value is LiveEmoteId {
  return (
    typeof value === "string" &&
    LIVE_EMOTES.some((emote) => emote.id === value)
  );
}

export function getEmoteDef(id: LiveEmoteId): LiveEmoteDef {
  return LIVE_EMOTES.find((e) => e.id === id) ?? LIVE_EMOTES[0]!;
}

// ---------------------------------------------------------------------------
// Real-Time WebSocket 1v1 Simultaneous Clash Protocol v3 (Client <-> DuelRoomDO)
// ---------------------------------------------------------------------------

export interface DuelRoomViewState {
  protocolVersion: number;
  roomCode: string;
  mode: DuelMode;
  isGhostRival: boolean;
  status: DuelRoomStatus;
  seed: string;
  turnDeadlineMs: number | null;
  serverNowMs: number;
  rivalConnected: boolean;
  mySeat: DuelSeat;
  seat: DuelSeat;
  roundNumber: number;
  maxRounds: number;
  baseThunder: number;
  carryoverThunder: number;
  currentStake: number;
  anomaly: StageAnomalyDef;
  youFighter: SerializedFighterSnapshot;
  rivalFighter: SerializedFighterSnapshot | null;
  youState: PublicFighterCombatView;
  rivalState: PublicFighterCombatView;
  myCommittedSlot: number | null;
  myCommittedAllIn: boolean;
  rivalLocked: boolean;
  lastOutcome: ClashRoundOutcome | null;
  battleLog: string[];
  winner: "player" | "rival" | null;
  ratingDelta: number | null;
}

export type ClientDuelMessage =
  | {
      type: "join";
      protocolVersion?: number;
      fighter: SerializedFighterSnapshot;
      sessionToken?: string;
    }
  | {
      type: "draw";
      round: number;
    }
  | {
      type: "bank";
      round: number;
    }
  | {
      type: "filter";
      round: number;
    }
  | {
      type: "commit";
      round: number;
      slotIndex: number;
      allIn?: boolean;
    }
  | {
      type: "reorder";
      fromIndex: number;
      toIndex: number;
    }
  | {
      type: "emote";
      emoteId: LiveEmoteId;
    }
  | {
      type: "rematch";
      fighter?: SerializedFighterSnapshot;
    }
  | {
      type: "ping";
      clientTimeMs?: number;
    }
  | {
      type: "sync";
    };

export type ServerDuelMessage =
  | {
      type: "room_state";
      state: DuelRoomViewState;
      sessionToken?: string;
    }
  | {
      type: "match_found";
      state: DuelRoomViewState;
      isGhostRival: boolean;
    }
  | {
      type: "round_open";
      round: number;
      state: DuelRoomViewState;
    }
  | {
      type: "circuit_pull";
      actor: "you" | "rival";
      pull: CircuitPullOutcome;
      state: DuelRoomViewState;
    }
  | {
      type: "circuit_filter";
      actor: "you" | "rival";
      state: DuelRoomViewState;
    }
  | {
      type: "rival_stopped";
      round: number;
      reason: "banked" | "overloaded";
      state: DuelRoomViewState;
    }
  | {
      type: "rival_locked";
      round: number;
      state: DuelRoomViewState;
    }
  | {
      type: "clash_result";
      state: DuelRoomViewState;
      outcome: ClashRoundOutcome;
    }
  | {
      type: "emote";
      from: "you" | "rival";
      emoteId: LiveEmoteId;
      bubbleText: string;
      icon?: string;
      timestampMs?: number;
    }
  | {
      type: "rematch_status";
      youReady: boolean;
      rivalReady: boolean;
    }
  | {
      type: "pong";
      clientTimeMs?: number;
      serverNowMs: number;
    }
  | {
      type: "error";
      code: string;
      message: string;
    };

export function parseClashCommit(raw: unknown): ClashCommit | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (obj.type !== undefined && obj.type !== "commit") {
    return null;
  }
  if (
    typeof obj.round !== "number" ||
    !Number.isInteger(obj.round) ||
    obj.round < 1 ||
    obj.round > 64
  ) {
    return null;
  }
  if (
    typeof obj.slotIndex !== "number" ||
    !Number.isInteger(obj.slotIndex) ||
    obj.slotIndex < 0 ||
    obj.slotIndex >= MAX_WHEELS
  ) {
    return null;
  }
  if (obj.allIn !== undefined && typeof obj.allIn !== "boolean") {
    return null;
  }
  return {
    round: obj.round,
    slotIndex: obj.slotIndex,
    allIn: Boolean(obj.allIn),
  };
}

export function parseClientDuelMessage(raw: unknown): ClientDuelMessage | null {
  let obj: unknown = raw;
  if (typeof raw === "string") {
    if (raw.length > 32_768) return null;
    try {
      obj = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof obj !== "object" || obj === null || !("type" in obj)) {
    return null;
  }

  const msg = obj as Record<string, unknown>;
  switch (msg.type) {
    case "join": {
      if (typeof msg.fighter !== "object" || msg.fighter === null) return null;
      return {
        type: "join",
        ...(typeof msg.protocolVersion === "number"
          ? { protocolVersion: msg.protocolVersion }
          : {}),
        fighter: msg.fighter as SerializedFighterSnapshot,
        ...(typeof msg.sessionToken === "string"
          ? { sessionToken: msg.sessionToken.slice(0, 128) }
          : {}),
      };
    }
    case "draw":
    case "bank":
    case "filter": {
      if (
        typeof msg.round !== "number" ||
        !Number.isInteger(msg.round) ||
        msg.round < 1 ||
        msg.round > 64
      ) {
        return null;
      }
      return {
        type: msg.type,
        round: msg.round,
      };
    }
    case "commit": {
      const parsed = parseClashCommit(msg);
      if (!parsed) return null;
      return {
        type: "commit",
        round: parsed.round,
        slotIndex: parsed.slotIndex,
        allIn: parsed.allIn,
      };
    }
    case "reorder": {
      if (
        typeof msg.fromIndex !== "number" ||
        typeof msg.toIndex !== "number" ||
        !Number.isInteger(msg.fromIndex) ||
        !Number.isInteger(msg.toIndex)
      ) {
        return null;
      }
      return {
        type: "reorder",
        fromIndex: msg.fromIndex,
        toIndex: msg.toIndex,
      };
    }
    case "emote": {
      if (!isValidEmoteId(msg.emoteId)) return null;
      return {
        type: "emote",
        emoteId: msg.emoteId,
      };
    }
    case "rematch": {
      return {
        type: "rematch",
        ...(typeof msg.fighter === "object" && msg.fighter !== null
          ? { fighter: msg.fighter as SerializedFighterSnapshot }
          : {}),
      };
    }
    case "ping": {
      return {
        type: "ping",
        ...(typeof msg.clientTimeMs === "number"
          ? { clientTimeMs: msg.clientTimeMs }
          : {}),
      };
    }
    case "sync": {
      return { type: "sync" };
    }
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// HTTP REST DTOs (Cloudflare Worker + D1 Endpoints)
// ---------------------------------------------------------------------------

export interface HealthCheckResponse {
  ok: boolean;
  service: string;
  version: string;
  channel?: string;
  timestamp: string;
}

export interface SyncCardRequest {
  trueCard?: PlayerTrueCard | null;
  squad?: SerializedFighterSnapshot | null;
}

export interface SyncCardResponse {
  ok: boolean;
  trueCard?: PlayerTrueCard | null;
  squad?: SerializedFighterSnapshot | null;
  totalRegistered: number;
}

export interface CommunityPoolResponse {
  cards: PlayerTrueCard[];
  squads: SerializedFighterSnapshot[];
  totalRegistered: number;
}

export interface SubmitRunRequest {
  pulseSeed: string;
  mode: GameMode;
  score: number;
  ascended: boolean;
  stageReached?: number;
  wheels: string[];
  epitaphOrBuild: string;
  displayName?: string;
  initials?: string;
  trustLevel?: number;
  history?: ActionRecord[];
}

export interface SubmitRunResponse {
  ok: boolean;
  rank: number;
  pve: LeaderboardEntry[];
}

export interface LeaderboardResponse {
  pve: LeaderboardEntry[];
  pvp: PvpLeaderboardEntry[];
}

export interface WorkshopListResponse {
  submissions: WorkshopSubmission[];
  votedIds?: string[];
}

export interface WorkshopSubmitRequest {
  title: string;
  body: string;
  leftLabel: string;
  rightLabel: string;
  displayName?: string;
  initials?: string;
  trustLevel?: number;
}

export interface WorkshopSubmitResponse {
  ok: boolean;
  submission?: WorkshopSubmission;
  error?: string;
}

export interface WorkshopVoteRequest {
  submissionId: string;
}

export interface WorkshopVoteResponse {
  ok: boolean;
  submissionId: string;
  votes: number;
  alreadyVoted?: boolean;
}
