import {
  MAX_CLASH_ROUNDS,
  armCircuitFilter,
  bankCircuitVolley,
  buildAiClashContext,
  buildClashUnitSlots,
  canReorderMatchSlots,
  chooseAiClashCommit,
  commitClashMove,
  computePillarResonance,
  createClashMatch,
  drawCircuitBolt,
  finishAiCircuitVolley,
  getAnomalyRoundBonus,
  getCloudRecipeForRound,
  getRoundBaseThunder,
  pickPvpAnomaly,
  reorderMatchSlots,
  resolveCircuitVolley,
  resolveClashRound,
  stepAiCircuitTurn,
  toPublicFighterView,
} from "./clash.ts";
import {
  ARCHETYPE_DEFS,
  resolveWheelArchetypeId,
} from "./data/archetypes.ts";
import { MAX_WHEELS } from "./engine.ts";
import {
  PROTOCOL_VERSION,
  type DuelRoomStatus,
  type DuelRoomViewState,
  type SerializedFighterSnapshot,
  deserializeFighter,
  serializeFighter,
} from "./multiplayer-protocol.ts";
import type {
  AiDifficulty,
  ArchetypeId,
  CircuitPullOutcome,
  ClashCommit,
  ClashRoundOutcome,
  DailyPulse,
  DuelMatchState,
  DuelMode,
  DuelSeat,
  EventCard,
  PublicFighterCombatView,
  PvpFighter,
  PvpMatchState,
  StageAnomalyId,
  Stats,
  WheelDef,
} from "./types.ts";

export const ROUND_TIMEOUT_MS = 18_000;
export const TURN_TIMEOUT_MS = ROUND_TIMEOUT_MS;

export const PVP_INITIAL_STATS: Stats = {
  energy: 100,
  sanity: 100,
  quota: 100,
};

export interface CreatePvpMatchOptions {
  player: PvpFighter;
  rival: PvpFighter;
  seed?: string;
  secretSeed?: string;
  roomCode?: string | null;
  anomalyId?: StageAnomalyId;
  cardPool?: readonly EventCard[];
  pulse?: DailyPulse;
  maxRounds?: number;
}

export interface PvpClashCommitResult {
  state: PvpMatchState;
  ok: boolean;
  resolved: boolean;
  outcome: ClashRoundOutcome | null;
  error?: string;
}

export interface OfflinePvpDrawResult {
  state: PvpMatchState;
  ok: boolean;
  playerPull: CircuitPullOutcome | null;
  rivalPull: CircuitPullOutcome | null;
  volleyOutcome: ClashRoundOutcome | null;
  error?: string;
}

export interface OfflinePvpBankResult {
  state: PvpMatchState;
  ok: boolean;
  volleyOutcome: ClashRoundOutcome | null;
  error?: string;
}

export interface OfflinePvpFilterResult {
  state: PvpMatchState;
  ok: boolean;
  error?: string;
}

function sanitizeRoomCode(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^#/, "");
  if (/^[A-Za-z0-9_-]{4,16}$/.test(cleaned)) {
    return cleaned.toUpperCase();
  }
  return null;
}

function deriveStatsFromClash(hp: number, maxHp: number): Stats {
  const hpPct =
    maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;
  return {
    energy: hpPct,
    sanity: hpPct,
    quota: 100,
  };
}

function clonePullOutcomeSafe(
  pull: CircuitPullOutcome | null
): CircuitPullOutcome | null {
  if (!pull) return null;
  return {
    ...pull,
    traces: pull.traces.map((t) => ({ ...t })),
    star3CutIn: pull.star3CutIn ? { ...pull.star3CutIn } : null,
  };
}

function cloneOutcomeSafe(
  outcome: ClashRoundOutcome | null
): ClashRoundOutcome | null {
  if (!outcome) return null;
  return {
    ...outcome,
    seatACommit: { ...outcome.seatACommit },
    seatBCommit: { ...outcome.seatBCommit },
    seatASlot: {
      ...outcome.seatASlot,
      ...(outcome.seatASlot.swornPartners
        ? { swornPartners: [...outcome.seatASlot.swornPartners] }
        : {}),
    },
    seatBSlot: {
      ...outcome.seatBSlot,
      ...(outcome.seatBSlot.swornPartners
        ? { swornPartners: [...outcome.seatBSlot.swornPartners] }
        : {}),
    },
    star3CutIn: outcome.star3CutIn ? { ...outcome.star3CutIn } : null,
  };
}

export function syncPvpMatchFromDuel(
  prev: Omit<
    PvpMatchState,
    | "duel"
    | "lastOutcome"
    | "clashHistory"
    | "phase"
    | "activeSeat"
    | "respondingSeat"
    | "lastStep"
    | "round"
    | "maxRounds"
    | "playerHearts"
    | "rivalHearts"
    | "playerMaxHearts"
    | "rivalMaxHearts"
    | "playerStats"
    | "rivalStats"
    | "playerTotalScore"
    | "rivalTotalScore"
    | "winner"
  >,
  duel: DuelMatchState
): PvpMatchState {
  const winner: "player" | "rival" | null =
    duel.winner === "a" ? "player" : duel.winner === "b" ? "rival" : null;

  const damageToB = Math.max(
    duel.seatA.totalDamageDealt,
    Math.max(0, duel.seatB.maxHp - duel.seatB.hp)
  );
  const damageToA = Math.max(
    duel.seatB.totalDamageDealt,
    Math.max(0, duel.seatA.maxHp - duel.seatA.hp)
  );
  const playerTotalScore =
    damageToB * 250 +
    duel.seatA.hp * 120 +
    (winner === "player" ? 600 : 0);
  const rivalTotalScore =
    damageToA * 250 +
    duel.seatB.hp * 120 +
    (winner === "rival" ? 600 : 0);

  return {
    ...prev,
    duel,
    round: duel.roundNumber,
    maxRounds: duel.maxRounds,
    lastOutcome: cloneOutcomeSafe(duel.lastOutcome),
    clashHistory: duel.history
      .map((item) => cloneOutcomeSafe(item))
      .filter((item): item is ClashRoundOutcome => item !== null),
    activeSeat: "a",
    respondingSeat: null,
    lastStep: null,
    playerHearts: duel.seatA.hp,
    rivalHearts: duel.seatB.hp,
    playerMaxHearts: duel.seatA.maxHp,
    rivalMaxHearts: duel.seatB.maxHp,
    playerStats: deriveStatsFromClash(duel.seatA.hp, duel.seatA.maxHp),
    rivalStats: deriveStatsFromClash(duel.seatB.hp, duel.seatB.maxHp),
    playerTotalScore,
    rivalTotalScore,
    phase: duel.phase,
    winner,
  };
}

export function createPvpMatch(opts: CreatePvpMatchOptions): PvpMatchState;
export function createPvpMatch(
  player: PvpFighter,
  rival: PvpFighter,
  cardPool?: readonly EventCard[],
  options?: {
    seed?: string;
    secretSeed?: string;
    roomCode?: string | null;
    anomalyId?: StageAnomalyId;
    pulse?: DailyPulse;
    maxRounds?: number;
  }
): PvpMatchState;
export function createPvpMatch(
  optsOrPlayer: CreatePvpMatchOptions | PvpFighter,
  maybeRival?: PvpFighter,
  maybeCardPool?: readonly EventCard[],
  maybeOptions?: {
    seed?: string;
    secretSeed?: string;
    roomCode?: string | null;
    anomalyId?: StageAnomalyId;
    pulse?: DailyPulse;
    maxRounds?: number;
  }
): PvpMatchState {
  const opts: CreatePvpMatchOptions =
    "player" in optsOrPlayer && "rival" in optsOrPlayer
      ? optsOrPlayer
      : {
          player: optsOrPlayer as PvpFighter,
          rival: maybeRival!,
          cardPool: maybeCardPool,
          ...maybeOptions,
        };

  const roomCode = sanitizeRoomCode(opts.roomCode);
  const baseSeed =
    opts.seed ||
    (roomCode
      ? `pvp-room-${roomCode}-${opts.pulse?.seed ?? "arena"}`
      : `pvp-${opts.player.username}-vs-${opts.rival.username}-${opts.pulse?.seed ?? "arena"}`);

  const resolvedAnomalyId: StageAnomalyId =
    opts.anomalyId ?? pickPvpAnomaly(baseSeed).id;
  const duelSeed =
    typeof opts.secretSeed === "string" && opts.secretSeed.length > 0
      ? `${baseSeed}:${opts.secretSeed}`
      : baseSeed;

  const maxRounds =
    typeof opts.maxRounds === "number" && opts.maxRounds >= 1
      ? Math.trunc(opts.maxRounds)
      : MAX_CLASH_ROUNDS;

  const playerFighter: PvpFighter = {
    ...opts.player,
    wheels: opts.player.wheels
      .slice(0, MAX_WHEELS)
      .map((w) => ({ ...w, starLevel: w.starLevel ?? 1 })),
  };

  const rivalFighter: PvpFighter = {
    ...opts.rival,
    wheels: opts.rival.wheels
      .slice(0, MAX_WHEELS)
      .map((w) => ({ ...w, starLevel: w.starLevel ?? 1 })),
  };

  const duel = createClashMatch({
    seed: duelSeed,
    seatAFighter: playerFighter,
    seatBFighter: rivalFighter,
    anomalyId: resolvedAnomalyId,
    maxRounds,
  });

  return syncPvpMatchFromDuel(
    {
      seed: baseSeed,
      roomCode,
      player: playerFighter,
      rival: rivalFighter,
      playerUsedShieldIds: [],
      rivalUsedShieldIds: [],
      playerTricksLeft: [],
      rivalTricksLeft: [],
      currentCard: null,
      usedCardIds: [],
      lastRound: null,
      rounds: [],
    },
    duel
  );
}

/**
 * Offline / Ghost 0ms Circuit Draw (v3.0「引雷过阵」):
 * - Seat A pulls 1 bolt from their cloud deck through their 4-card circuit.
 * - If Seat A remains in `"pulling"`, AI Seat B steps 1 circuit turn in 0ms.
 * - If Seat A stopped (`"overloaded"` or `"banked"` via cloud exhaustion), AI Seat B
 *   immediately finishes its remaining pulls/bank in 0ms so the round never soft-locks!
 * - If both seats are done pulling, `resolveCircuitVolley` settles the volley immediately.
 */
export function applyOfflinePvpDraw(
  state: PvpMatchState,
  difficulty: AiDifficulty = "veteran"
): OfflinePvpDrawResult {
  if (state.phase === "finished" || state.duel.phase === "finished") {
    return {
      state,
      ok: false,
      playerPull: null,
      rivalPull: null,
      volleyOutcome: null,
      error: "This match has ended.",
    };
  }

  const playerRes = drawCircuitBolt(state.duel, "a");
  if (!playerRes.ok || !playerRes.pull) {
    return {
      state,
      ok: false,
      playerPull: null,
      rivalPull: null,
      volleyOutcome: null,
      error: playerRes.error ?? "Draw unavailable.",
    };
  }

  let curDuel = playerRes.duel;
  const playerPull = clonePullOutcomeSafe(playerRes.pull);
  let rivalPull: CircuitPullOutcome | null = null;

  if (curDuel.seatB.roundStatus === "pulling") {
    const prevPullsB = curDuel.seatB.pullsThisRound;
    if (curDuel.seatA.roundStatus === "pulling") {
      curDuel = stepAiCircuitTurn(curDuel, "b", difficulty);
    } else {
      curDuel = finishAiCircuitVolley(curDuel, "b", difficulty);
      if (curDuel.seatB.roundStatus === "pulling") {
        const bankB = bankCircuitVolley(curDuel, "b");
        if (bankB.ok) {
          curDuel = bankB.duel;
        }
      }
    }
    if (curDuel.seatB.pullsThisRound > prevPullsB && curDuel.seatB.lastPull) {
      rivalPull = clonePullOutcomeSafe(curDuel.seatB.lastPull);
    }
  }

  if (
    curDuel.seatA.roundStatus !== "pulling" &&
    curDuel.seatB.roundStatus !== "pulling"
  ) {
    const volleyRes = resolveCircuitVolley(curDuel);
    if (volleyRes.ok && volleyRes.outcome) {
      return {
        state: syncPvpMatchFromDuel(state, volleyRes.duel),
        ok: true,
        playerPull,
        rivalPull,
        volleyOutcome: cloneOutcomeSafe(volleyRes.outcome),
      };
    }
  }

  return {
    state: syncPvpMatchFromDuel(state, curDuel),
    ok: true,
    playerPull,
    rivalPull,
    volleyOutcome: null,
  };
}

/**
 * Offline / Ghost 0ms Circuit Bank (v3.0「稳妥收功」):
 * - Seat A banks their thunder pool (+bankBonus if pullsThisRound > 0).
 * - AI Seat B finishes its remaining pulls/bank in 0ms.
 * - `resolveCircuitVolley` immediately settles the simultaneous thunder clash!
 */
export function applyOfflinePvpBank(
  state: PvpMatchState,
  difficulty: AiDifficulty = "veteran"
): OfflinePvpBankResult {
  if (state.phase === "finished" || state.duel.phase === "finished") {
    return {
      state,
      ok: false,
      volleyOutcome: null,
      error: "This match has ended.",
    };
  }

  if (state.duel.seatA.roundStatus !== "pulling") {
    return {
      state,
      ok: false,
      volleyOutcome: null,
      error: "You already stopped this round.",
    };
  }

  const bankRes = bankCircuitVolley(state.duel, "a");
  if (!bankRes.ok) {
    return {
      state,
      ok: false,
      volleyOutcome: null,
      error: bankRes.error ?? "Bank unavailable.",
    };
  }

  let curDuel = bankRes.duel;
  if (curDuel.seatB.roundStatus === "pulling") {
    curDuel = finishAiCircuitVolley(curDuel, "b", difficulty);
    if (curDuel.seatB.roundStatus === "pulling") {
      const bankB = bankCircuitVolley(curDuel, "b");
      if (bankB.ok) {
        curDuel = bankB.duel;
      }
    }
  }

  const volleyRes = resolveCircuitVolley(curDuel);
  if (!volleyRes.ok || !volleyRes.outcome) {
    return {
      state: syncPvpMatchFromDuel(state, curDuel),
      ok: false,
      volleyOutcome: null,
      error: volleyRes.error ?? "Volley resolution failed.",
    };
  }

  return {
    state: syncPvpMatchFromDuel(state, volleyRes.duel),
    ok: true,
    volleyOutcome: cloneOutcomeSafe(volleyRes.outcome),
  };
}

/**
 * Offline / Ghost 0ms Circuit Filter (v3.0「始皇滤波」— once per match):
 * - Arms the filter for Seat A so their next bolt pull converts into pure white x2 pulse!
 */
export function applyOfflinePvpFilter(
  state: PvpMatchState
): OfflinePvpFilterResult {
  if (state.phase === "finished" || state.duel.phase === "finished") {
    return {
      state,
      ok: false,
      error: "This match has ended.",
    };
  }

  const filterRes = armCircuitFilter(state.duel, "a");
  if (!filterRes.ok) {
    return {
      state,
      ok: false,
      error: filterRes.error ?? "Phase Filter unavailable this match.",
    };
  }

  return {
    state: syncPvpMatchFromDuel(state, filterRes.duel),
    ok: true,
  };
}

export function applyPvpClashCommit(
  state: PvpMatchState,
  seat: DuelSeat,
  commit: { round?: number; slotIndex: number; allIn?: boolean }
): PvpClashCommitResult {
  if (state.phase === "finished" || state.duel.phase === "finished") {
    return {
      state,
      ok: false,
      resolved: false,
      outcome: null,
      error: "This match has ended.",
    };
  }

  if (
    commit.round !== undefined &&
    commit.round !== state.duel.roundNumber
  ) {
    return {
      state,
      ok: false,
      resolved: false,
      outcome: null,
      error: "The round advanced. Check the latest board before acting.",
    };
  }

  const commitRes = commitClashMove(
    state.duel,
    seat,
    commit.slotIndex,
    Boolean(commit.allIn)
  );
  if (!commitRes.ok) {
    return {
      state,
      ok: false,
      resolved: false,
      outcome: null,
      error: commitRes.error,
    };
  }

  if (!commitRes.readyToResolve) {
    return {
      state: syncPvpMatchFromDuel(state, commitRes.duel),
      ok: true,
      resolved: false,
      outcome: null,
    };
  }

  const resolvedRes = resolveClashRound(commitRes.duel);
  if (!resolvedRes.ok || !resolvedRes.outcome) {
    return {
      state: syncPvpMatchFromDuel(state, commitRes.duel),
      ok: false,
      resolved: false,
      outcome: null,
      error: resolvedRes.error,
    };
  }

  return {
    state: syncPvpMatchFromDuel(state, resolvedRes.duel),
    ok: true,
    resolved: true,
    outcome: cloneOutcomeSafe(resolvedRes.outcome),
  };
}

export function choosePvpBotCommit(
  state: PvpMatchState,
  botSeat: DuelSeat = "b",
  difficulty: AiDifficulty = "veteran",
  secretSeed?: string
): ClashCommit {
  const baseCtx = buildAiClashContext(state.duel, botSeat);
  const effectiveCtx =
    typeof secretSeed === "string" && secretSeed.length > 0
      ? { ...baseCtx, seed: `${baseCtx.seed}:${secretSeed}` }
      : baseCtx;
  const picked = chooseAiClashCommit(effectiveCtx, botSeat, difficulty);
  return {
    round: state.duel.roundNumber,
    slotIndex: picked.slotIndex,
    allIn: picked.allIn,
  };
}

export function resolvePvpVsBotRound(
  state: PvpMatchState,
  playerCommit: { slotIndex: number; allIn?: boolean },
  difficulty: AiDifficulty = "veteran",
  secretSeed?: string
): PvpClashCommitResult {
  const botCommit = choosePvpBotCommit(state, "b", difficulty, secretSeed);
  const stepA = applyPvpClashCommit(state, "a", {
    round: state.duel.roundNumber,
    slotIndex: playerCommit.slotIndex,
    allIn: Boolean(playerCommit.allIn),
  });
  if (!stepA.ok) {
    return stepA;
  }
  const stepB = applyPvpClashCommit(stepA.state, "b", botCommit);
  if (stepB.ok && stepB.resolved) {
    return stepB;
  }
  return applyPvpClashCommit(stepA.state, "b", {
    round: stepA.state.duel.roundNumber,
    slotIndex: 0,
    allIn: false,
  });
}

function reorderWheelArray(
  wheels: readonly WheelDef[],
  fromIndex: number,
  toIndex: number
): WheelDef[] | null {
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= wheels.length ||
    toIndex >= wheels.length ||
    fromIndex === toIndex
  ) {
    return null;
  }
  const copy = [...wheels];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved!);
  return copy;
}

export function canReorderPvpMatch(
  state: PvpMatchState,
  seat: DuelSeat = "a"
): boolean {
  return canReorderMatchSlots(state.duel, seat);
}

/**
 * Reorders a seat's 4-card Left-to-Right Circuit before pulling in ANY round (Rounds 1..4)
 * while `pullsThisRound === 0 && roundStatus === "pulling"`.
 * Returns the exact `state` reference on no-op, out-of-bounds, or locked state!
 */
export function reorderPvpSeatWheels(
  state: PvpMatchState,
  seat: DuelSeat,
  fromIndex: number,
  toIndex: number
): PvpMatchState {
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex === toIndex ||
    !canReorderMatchSlots(state.duel, seat)
  ) {
    return state;
  }

  const res = reorderMatchSlots(state.duel, seat, fromIndex, toIndex);
  if (!res.ok) {
    return state;
  }

  const nextPlayer: PvpFighter =
    seat === "a"
      ? {
          ...state.player,
          wheels: res.duel.seatA.fighter.wheels.map((w) => ({
            ...w,
            tags: [...w.tags],
          })),
        }
      : state.player;

  const nextRival: PvpFighter =
    seat === "b"
      ? {
          ...state.rival,
          wheels: res.duel.seatB.fighter.wheels.map((w) => ({
            ...w,
            tags: [...w.tags],
          })),
        }
      : state.rival;

  return syncPvpMatchFromDuel(
    {
      ...state,
      player: nextPlayer,
      rival: nextRival,
    },
    res.duel
  );
}

export function reorderPvpPlayerWheels(
  state: PvpMatchState,
  fromIndex: number,
  toIndex: number
): PvpMatchState;
export function reorderPvpPlayerWheels(
  wheels: readonly WheelDef[],
  fromIndex: number,
  toIndex: number
): WheelDef[];
export function reorderPvpPlayerWheels(
  stateOrWheels: PvpMatchState | readonly WheelDef[],
  fromIndex: number,
  toIndex: number
): PvpMatchState | WheelDef[] {
  if (Array.isArray(stateOrWheels)) {
    const wheels = stateOrWheels as readonly WheelDef[];
    return reorderWheelArray(wheels, fromIndex, toIndex) ?? [...wheels];
  }
  return reorderPvpSeatWheels(
    stateOrWheels as PvpMatchState,
    "a",
    fromIndex,
    toIndex
  );
}

function toFighterSnapshot(
  fighter: PvpFighter | SerializedFighterSnapshot
): SerializedFighterSnapshot {
  const firstWheel = fighter.wheels[0];
  if (
    firstWheel &&
    "evaluate" in firstWheel &&
    typeof firstWheel.evaluate === "function"
  ) {
    return serializeFighter(fighter as PvpFighter);
  }
  const snap = fighter as SerializedFighterSnapshot;
  return {
    id: snap.id,
    username: snap.username,
    displayName: snap.displayName,
    trustLevel: snap.trustLevel,
    avatarSeed: snap.avatarSeed,
    avatarUrl: snap.avatarUrl ?? null,
    taunt: snap.taunt,
    wheels: snap.wheels.slice(0, MAX_WHEELS).map((w) => ({
      ...w,
      starLevel: w.starLevel ?? 1,
      tags: [...w.tags],
      ...(w.swornPartners ? { swornPartners: [...w.swornPartners] } : {}),
      ...(w.fellow
        ? {
            fellow: {
              ...w.fellow,
              ...(w.fellow.swornPartners
                ? { swornPartners: [...w.fellow.swornPartners] }
                : {}),
            },
          }
        : {}),
    })),
  };
}

function buildLobbyFighterView(
  seat: DuelSeat,
  snap: SerializedFighterSnapshot | null,
  anomalyId: StageAnomalyId
): PublicFighterCombatView {
  const recipe = getCloudRecipeForRound(1, anomalyId);
  const defaultCloudCounts = {
    whiteLeft: recipe.white,
    redLeft: recipe.red,
    totalLeft: recipe.white + recipe.red,
  };

  if (!snap) {
    const defArch = ARCHETYPE_DEFS.arch_3am_warlord;
    return {
      seat,
      username: "waiting_lao",
      displayName: "Pending Pilot",
      heroArchetype: defArch.id,
      heroTitle: defArch.title,
      heroPillar: defArch.pillar,
      heroSkillName: defArch.heroSkillName,
      heroShortSkill: defArch.shortSkill,
      hp: defArch.maxHp,
      maxHp: defArch.maxHp,
      shield: 0,
      thunderPool: 0,
      lamps: 0,
      pullsThisRound: 0,
      roundStatus: "pulling",
      filterArmed: false,
      allInUsed: false,
      reviveUsed: false,
      qinLampSaveUsed: false,
      totalDamageDealt: 0,
      cloudCounts: defaultCloudCounts,
      lastPull: null,
      openingTraces: [],
      nextWinThunderBonus: 0,
      lastDeployedSlot: null,
      lastDeployedPillar: null,
      hasLockedCommit: false,
      resonance: {
        pillar: null,
        count: 0,
        bonusMaxHp: 0,
        roundStartShield: 0,
        chainThunderReady: false,
        chainThunderUsed: false,
      },
      slots: [],
    };
  }

  const rehydrated = deserializeFighter(snap);
  const slots = buildClashUnitSlots(rehydrated.wheels);
  const resonance = computePillarResonance(rehydrated.wheels);
  const heroSlot = slots[0];
  const heroArchId: ArchetypeId = heroSlot
    ? heroSlot.archetypeId
    : rehydrated.wheels[0]
      ? resolveWheelArchetypeId(rehydrated.wheels[0])
      : "arch_3am_warlord";
  const heroArch = ARCHETYPE_DEFS[heroArchId];
  const heroStar = heroSlot?.starLevel ?? 1;
  const maxHp =
    heroArch.maxHp + (heroStar >= 3 ? 1 : 0) + resonance.bonusMaxHp;

  return {
    seat,
    username: rehydrated.username,
    displayName: rehydrated.displayName,
    heroArchetype: heroArchId,
    heroTitle: heroArch.title,
    heroPillar: heroSlot?.pillar ?? heroArch.pillar,
    heroSkillName: heroArch.heroSkillName,
    heroShortSkill: heroArch.shortSkill,
    hp: maxHp,
    maxHp,
    shield: resonance.roundStartShield,
    thunderPool: 0,
    lamps: 0,
    pullsThisRound: 0,
    roundStatus: "pulling",
    filterArmed: false,
    allInUsed: false,
    reviveUsed: false,
    qinLampSaveUsed: false,
    totalDamageDealt: 0,
    cloudCounts: defaultCloudCounts,
    lastPull: null,
    openingTraces: [],
    nextWinThunderBonus: 0,
    lastDeployedSlot: null,
    lastDeployedPillar: null,
    hasLockedCommit: false,
    resonance,
    slots,
  };
}

export interface ProjectDuelRoomViewParams {
  seat: DuelSeat;
  roomCode: string;
  mode: DuelMode;
  isGhostRival?: boolean;
  status?: DuelRoomStatus;
  match?: PvpMatchState | null;
  seatAFighter: PvpFighter | SerializedFighterSnapshot;
  seatBFighter?: PvpFighter | SerializedFighterSnapshot | null;
  seatAConnected?: boolean;
  seatBConnected?: boolean;
  turnDeadlineMs?: number | null;
  serverNowMs?: number;
  seatARatingDelta?: number | null;
  seatBRatingDelta?: number | null;
  ratingDelta?: number | null;
  seed?: string;
}

/**
 * Projects a strictly seat-scoped DuelRoomViewState (Protocol v4).
 *
 * ANTI-CHEAT INVARIANTS:
 * - `cloudDeck` bolt order is NEVER exposed in `youState` or `rivalState` (only `cloudCounts`).
 * - Public `seed` NEVER exposes the server-private `secretSeed` (`duel.seed` is never read).
 */
export function projectDuelRoomView(
  params: ProjectDuelRoomViewParams
): DuelRoomViewState {
  const {
    seat,
    roomCode,
    mode,
    isGhostRival = false,
    match = null,
    turnDeadlineMs = null,
    serverNowMs = Date.now(),
  } = params;

  const snapA = toFighterSnapshot(match ? match.player : params.seatAFighter);
  const rawSeatB = match ? match.rival : (params.seatBFighter ?? null);
  const snapB = rawSeatB ? toFighterSnapshot(rawSeatB) : null;

  const duel = match?.duel ?? null;

  const derivedStatus: DuelRoomStatus =
    params.status ??
    (!duel || !snapB ? "waiting_for_rival" : duel.phase);

  // CRITICAL: Never expose `duel.seed` (which contains private server `secretSeed`)!
  const seed = params.seed ?? match?.seed ?? `duel-${roomCode}`;
  const roundNumber = duel?.roundNumber ?? 1;
  const maxRounds = duel?.maxRounds ?? MAX_CLASH_ROUNDS;
  const anomaly = duel ? { ...duel.anomaly } : pickPvpAnomaly(seed);
  const baseThunder = duel?.baseThunder ?? getRoundBaseThunder(roundNumber);
  const carryoverThunder = duel?.carryoverThunder ?? 0;
  const currentStake =
    duel?.currentStake ??
    baseThunder + carryoverThunder + getAnomalyRoundBonus(anomaly.id, roundNumber);
  const lastOutcome = cloneOutcomeSafe(duel?.lastOutcome ?? null);
  const battleLog = duel ? [...duel.battleLog] : [];

  if (seat === "a") {
    const ratingDelta =
      params.ratingDelta !== undefined
        ? params.ratingDelta
        : (params.seatARatingDelta ?? null);

    const youState = duel
      ? toPublicFighterView(duel.seatA)
      : buildLobbyFighterView("a", snapA, anomaly.id);
    const rivalState = duel
      ? toPublicFighterView(duel.seatB)
      : buildLobbyFighterView("b", snapB, anomaly.id);

    const myPending = duel?.seatA.pendingCommit ?? null;
    const rivalLocked = duel ? duel.seatB.roundStatus !== "pulling" : false;
    const winner: "player" | "rival" | null = duel
      ? duel.winner === "a"
        ? "player"
        : duel.winner === "b"
          ? "rival"
          : null
      : null;

    return {
      protocolVersion: PROTOCOL_VERSION,
      roomCode,
      mode,
      isGhostRival,
      status: derivedStatus,
      seed,
      turnDeadlineMs,
      serverNowMs,
      rivalConnected: isGhostRival
        ? Boolean(snapB)
        : Boolean(params.seatBConnected),
      mySeat: "a",
      seat: "a",
      roundNumber,
      maxRounds,
      baseThunder,
      carryoverThunder,
      currentStake,
      anomaly,
      youFighter: snapA,
      rivalFighter: snapB,
      youState,
      rivalState,
      myCommittedSlot: myPending ? myPending.slotIndex : null,
      myCommittedAllIn: myPending ? myPending.allIn : Boolean(duel?.seatA.filterArmed),
      rivalLocked,
      lastOutcome,
      battleLog,
      winner,
      ratingDelta,
    };
  }

  // Seat "b": flip perspective cleanly
  const ratingDelta =
    params.ratingDelta !== undefined
      ? params.ratingDelta
      : (params.seatBRatingDelta ?? null);

  const youState = duel
    ? toPublicFighterView(duel.seatB)
    : buildLobbyFighterView("b", snapB ?? snapA, anomaly.id);
  const rivalState = duel
    ? toPublicFighterView(duel.seatA)
    : buildLobbyFighterView("a", snapA, anomaly.id);

  const myPending = duel?.seatB.pendingCommit ?? null;
  const rivalLocked = duel ? duel.seatA.roundStatus !== "pulling" : false;
  const winner: "player" | "rival" | null = duel
    ? duel.winner === "b"
      ? "player"
      : duel.winner === "a"
        ? "rival"
        : null
    : null;

  return {
    protocolVersion: PROTOCOL_VERSION,
    roomCode,
    mode,
    isGhostRival,
    status: derivedStatus,
    seed,
    turnDeadlineMs,
    serverNowMs,
    rivalConnected: Boolean(params.seatAConnected),
    mySeat: "b",
    seat: "b",
    roundNumber,
    maxRounds,
    baseThunder,
    carryoverThunder,
    currentStake,
    anomaly,
    youFighter: snapB ?? snapA,
    rivalFighter: snapA,
    youState,
    rivalState,
    myCommittedSlot: myPending ? myPending.slotIndex : null,
    myCommittedAllIn: myPending ? myPending.allIn : Boolean(duel?.seatB.filterArmed),
    rivalLocked,
    lastOutcome,
    battleLog,
    winner,
    ratingDelta,
  };
}

export function formatPvpReport(state: PvpMatchState): string {
  const outcomeTitle =
    state.winner === "player"
      ? "WIN · Your Core held. The rival circuit is down."
      : "LOSS · Core breached. Rewire and try again.";
  const roomBadge = state.roomCode
    ? `Room #${state.roomCode}`
    : "Ghost Scrimmage";
  const daoHeartDisplay = (hp: number, maxHp: number) =>
    `${Math.max(0, hp)}/${Math.max(1, maxHp)} Core`;

  const hero = state.player.wheels[0];
  const fellows = state.player.wheels.slice(1, 4);
  const heroLabel = hero
    ? `Core [${hero.name} ★${hero.starLevel ?? 1}]`
    : "Solo Core";
  const fellowLabel =
    fellows.length > 0
      ? fellows.map((w) => ` [${w.name} ★${w.starLevel ?? 1}]`).join(" → ")
      : "No linked units";

  const roundsPlayed = Math.max(1, state.duel.history.length);
  const maxThunderPool = state.duel.history.reduce(
    (acc, h) => Math.max(acc, h.seatAPool, h.seatBPool, h.finalThunder),
    0
  );
  const filterBadge =
    state.duel.seatA.allInUsed || state.duel.seatB.allInUsed
      ? "Phase Filter used"
      : "Phase Filter unused";
  const recentLogs = state.duel.battleLog.slice(-3);
  const shareCode = state.roomCode ?? "8848";

  return [
    `**VOLT CIRCUIT · 1v1 RUN REPORT** (${roomBadge})`,
    `${outcomeTitle}`,
    `- Matchup: **@${state.player.username}** (${daoHeartDisplay(state.playerHearts, state.playerMaxHearts)}) vs **@${state.rival.username}** (${daoHeartDisplay(state.rivalHearts, state.rivalMaxHearts)})`,
    `- Anomaly: [${state.duel.anomaly.title}] · **${roundsPlayed} rounds** (peak pool ${maxThunderPool} · ${filterBadge})`,
    `- Four-slot circuit:${heroLabel} → ${fellowLabel}`,
    ...(recentLogs.length > 0
      ? [`- Final highlight:${recentLogs.join(" → ")}`]
      : []),
    `> Rematch? Open Circuit Arena and enter room code **#${shareCode}** (or use \`?room=${shareCode}\`) to join!`,
  ].join("\n");
}
