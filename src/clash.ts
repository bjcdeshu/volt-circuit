import {
  ARCHETYPE_DEFS,
  isValidArchetypeId,
  resolveWheelArchetypeId,
} from "./data/archetypes.ts";
import { BASE_WHEELS } from "./data/wheels.ts";
import type {
  AiDifficulty,
  ArchetypeId,
  BuildPillarId,
  CircuitBoltColor,
  CircuitCardTrace,
  CircuitPullOutcome,
  CircuitRoundBaseline,
  CircuitRoundStatus,
  CircuitVolleyOutcome,
  ClashCommit,
  ClashFighterState,
  ClashRoundOutcome,
  ClashStampChar,
  ClashStar3CutIn,
  ClashUnitSlot,
  ClashVerdict,
  CloudCountsView,
  DuelMatchState,
  DuelSeat,
  PillarResonanceState,
  PublicFighterCombatView,
  PvpFighter,
  StageAnomalyDef,
  StageAnomalyId,
  WheelDef,
} from "./types.ts";

export const MAX_CLASH_ROUNDS = 4;
export const CLOUD_EXHAUST_BONUS = 2;
export const MAX_FINAL_THUNDER = 99;

export interface CloudRoundRecipe {
  round: number;
  white: number;
  red: number;
  bankBonus: number;
}

export const BASE_CLOUD_RECIPES: readonly CloudRoundRecipe[] = [
  { round: 1, white: 7, red: 3, bankBonus: 0 },
  { round: 2, white: 8, red: 4, bankBonus: 1 },
  { round: 3, white: 9, red: 5, bankBonus: 2 },
  { round: 4, white: 10, red: 6, bankBonus: 3 },
] as const;

// Legacy schedule alias kept for downstream read compatibility
export const THUNDER_SCHEDULE: readonly [number, number, number, number] = [
  0, 1, 2, 3,
];

// Counter ring abolished in v3.0 Circuit Engine; kept empty-neutral for import safety
export const PILLAR_COUNTER_RING: Record<BuildPillarId, BuildPillarId> = {
  berserk: "berserk",
  hoarder: "hoarder",
  guardian: "guardian",
  drama: "drama",
};

export const STAGE_ANOMALIES: Record<StageAnomalyId, StageAnomalyDef> = {
  clear_rack: {
    id: "clear_rack",
    title: "标准机房",
    shortLabel: "标准雷云",
    desc: "标准渡劫雷云配比（首幕7白3红，逐幕递增），凭电路排布与收功博弈定胜负。",
    iconGlyph: "稳",
    isPvpSymmetric: true,
  },
  night_3am: {
    id: "night_3am",
    title: "凌晨三点机房",
    shortLabel: "白雷+1·收功+1",
    desc: "深夜超频时段：双方每幕劫云额外混入1道纯白雷，主动收功额外+1雷。",
    iconGlyph: "狂",
    isPvpSymmetric: true,
  },
  storm_roll: {
    id: "storm_roll",
    title: "高压雷云带",
    shortLabel: "黑白各+1·收功+1",
    desc: "高压对流席卷机房：双方每幕劫云额外混入1白1红，主动收功额外+1雷。",
    iconGlyph: "滚",
    isPvpSymmetric: true,
  },
  surge_open: {
    id: "surge_open",
    title: "始皇护航局",
    shortLabel: "每幕开幕+1护盾",
    desc: "始皇金光笼罩机柜：双方每幕开场自动额外凝结1点护盾。",
    iconGlyph: "镇",
    isPvpSymmetric: true,
  },
  boss_repeater: {
    id: "boss_repeater",
    title: "新手沙盒",
    shortLabel: "清朗劫云（红雷-1）",
    desc: "萌新友好沙盒：每幕劫云减少1道红雷，放心引雷体验串联电路裂变。",
    iconGlyph: "复",
    isPvpSymmetric: false,
  },
  boss_counter: {
    id: "boss_counter",
    title: "雷达窥探",
    shortLabel: "逆风追雷",
    desc: "守关者紧盯双方雷池水位，落后时会果断深抽追分。",
    iconGlyph: "窥",
    isPvpSymmetric: false,
  },
  boss_429_allin: {
    id: "boss_429_allin",
    title: "429 高峰限流",
    shortLabel: "第3幕起劫云扩容",
    desc: "高峰期并发拥堵：第3幕起双方劫云额外+1白+1红，主动收功奖励+1雷。",
    iconGlyph: "限",
    isPvpSymmetric: false,
  },
  boss_judge: {
    id: "boss_judge",
    title: "终审天劫阵",
    shortLabel: "满压劫云·收功+1",
    desc: "T4 终审大阵：每幕劫云额外+1白+1红，主动收功额外+1雷。",
    iconGlyph: "审",
    isPvpSymmetric: false,
  },
};

export const PVP_SYMMETRIC_ANOMALY_IDS: readonly StageAnomalyId[] = [
  "clear_rack",
  "night_3am",
  "storm_roll",
  "surge_open",
] as const;

function hashSeed32(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 0x9e3779b9;
}

function stepXorShift32(state: number): number {
  let x = state >>> 0 || 0x6d2b79f5;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return (x >>> 0) || 1;
}

function nextMatchRandom(duel: DuelMatchState): number {
  duel.rngState = stepXorShift32(duel.rngState);
  duel.rngCalls += 1;
  return (duel.rngState >>> 0) / 4294967296;
}

export function pickPvpAnomaly(seed: string): StageAnomalyDef {
  const h = hashSeed32(`pvp-anomaly:${seed}`);
  const id = PVP_SYMMETRIC_ANOMALY_IDS[h % PVP_SYMMETRIC_ANOMALY_IDS.length]!;
  return { ...STAGE_ANOMALIES[id] };
}

export function doesPillarCounter(
  _attacker: BuildPillarId,
  _defender: BuildPillarId
): boolean {
  return false;
}

export function getCounteredPillar(pillar: BuildPillarId): BuildPillarId {
  return pillar;
}

export function getCounteringPillar(target: BuildPillarId): BuildPillarId {
  return target;
}

export function getCloudRecipeForRound(
  roundNumber: number,
  anomalyId: StageAnomalyId = "clear_rack"
): CloudRoundRecipe {
  const idx = Math.max(
    0,
    Math.min(BASE_CLOUD_RECIPES.length - 1, Math.trunc(roundNumber) - 1)
  );
  const base = BASE_CLOUD_RECIPES[idx]!;
  let white = base.white;
  let red = base.red;
  let bankBonus = base.bankBonus;

  if (anomalyId === "night_3am") {
    white += 1;
    bankBonus += 1;
  } else if (anomalyId === "storm_roll" || anomalyId === "boss_judge") {
    white += 1;
    red += 1;
    bankBonus += 1;
  } else if (anomalyId === "boss_repeater") {
    red = Math.max(2, red - 1);
  } else if (anomalyId === "boss_429_allin" && roundNumber >= 3) {
    white += 1;
    red += 1;
    bankBonus += 1;
  }

  return {
    round: Math.max(1, Math.trunc(roundNumber)),
    white,
    red,
    bankBonus,
  };
}

export function getRoundBaseThunder(roundNumber: number): number {
  const idx = Math.max(
    0,
    Math.min(BASE_CLOUD_RECIPES.length - 1, Math.trunc(roundNumber) - 1)
  );
  return BASE_CLOUD_RECIPES[idx]!.bankBonus;
}

export function getAnomalyRoundBonus(
  anomalyId: StageAnomalyId,
  roundNumber: number
): number {
  const recipe = getCloudRecipeForRound(roundNumber, anomalyId);
  return Math.max(0, recipe.bankBonus - getRoundBaseThunder(roundNumber));
}

function buildShuffledCloudDeck(
  seed: string,
  roundNumber: number,
  seat: DuelSeat,
  anomalyId: StageAnomalyId
): CircuitBoltColor[] {
  const recipe = getCloudRecipeForRound(roundNumber, anomalyId);
  const deck: CircuitBoltColor[] = [];
  for (let i = 0; i < recipe.white; i++) deck.push("white");
  for (let i = 0; i < recipe.red; i++) deck.push("red");

  let s = hashSeed32(`${seed}:cloud:r${roundNumber}:${seat}`);
  for (let i = deck.length - 1; i > 0; i--) {
    s = stepXorShift32(s);
    const j = s % (i + 1);
    const tmp = deck[i]!;
    deck[i] = deck[j]!;
    deck[j] = tmp;
  }
  return deck;
}

export function getCloudCounts(
  fighter: Pick<ClashFighterState, "cloudDeck">
): CloudCountsView {
  let whiteLeft = 0;
  let redLeft = 0;
  for (const b of fighter.cloudDeck) {
    if (b === "white") whiteLeft += 1;
    else redLeft += 1;
  }
  return {
    whiteLeft,
    redLeft,
    totalLeft: whiteLeft + redLeft,
  };
}

export function computePillarResonance(
  wheels: readonly WheelDef[]
): PillarResonanceState {
  const counts: Record<BuildPillarId, number> = {
    berserk: 0,
    hoarder: 0,
    guardian: 0,
    drama: 0,
  };

  for (const w of wheels) {
    const archId = resolveWheelArchetypeId(w);
    const pillar = w.pillar ?? w.fellow?.pillar ?? ARCHETYPE_DEFS[archId].pillar;
    counts[pillar] += 1;
  }

  let bestPillar: BuildPillarId | null = null;
  let bestCount = 0;
  for (const p of ["berserk", "hoarder", "guardian", "drama"] as const) {
    if (counts[p] > bestCount) {
      bestCount = counts[p];
      bestPillar = p;
    }
  }

  if (bestCount < 2 || !bestPillar) {
    return {
      pillar: null,
      count: bestCount,
      bonusMaxHp: 0,
      roundStartShield: 0,
      chainThunderReady: false,
      chainThunderUsed: false,
    };
  }

  return {
    pillar: bestPillar,
    count: bestCount,
    bonusMaxHp: 2,
    roundStartShield: bestCount >= 3 ? 1 : 0,
    chainThunderReady: bestCount >= 3,
    chainThunderUsed: false,
  };
}

export function buildClashUnitSlots(
  wheels: readonly WheelDef[]
): ClashUnitSlot[] {
  const fallback: WheelDef[] = BASE_WHEELS.slice(0, 3).map((w) => ({
    ...w,
    tags: [...w.tags],
  }));
  const source: readonly WheelDef[] =
    wheels.length > 0 ? wheels.slice(0, 4) : fallback;

  return source.map((w, idx) => {
    const archId: ArchetypeId = isValidArchetypeId(
      w.archetypeId ?? w.fellow?.archetypeId
    )
      ? ((w.archetypeId ?? w.fellow?.archetypeId) as ArchetypeId)
      : resolveWheelArchetypeId(w);
    const arch = ARCHETYPE_DEFS[archId];
    const starLevel: 1 | 2 | 3 =
      w.starLevel === 3 ? 3 : w.starLevel === 2 ? 2 : 1;
    const handle =
      w.fellow?.username || w.author?.username || `fellow_${idx + 1}`;
    const shortSkill =
      starLevel === 3
        ? arch.star3Short
        : starLevel >= 2
          ? arch.star2Short
          : arch.shortSkill;

    return {
      slotIndex: idx,
      isHero: idx === 0,
      wheelId: w.id,
      code: w.code || `#0${idx + 1}`,
      name: w.name || arch.title,
      handle,
      trustLevel: w.fellow?.trustLevel ?? w.author?.trustLevel ?? 2,
      rarity: w.rarity || arch.defaultRarity,
      archetypeId: arch.id,
      archetypeTitle: arch.title,
      pillar: w.pillar ?? w.fellow?.pillar ?? arch.pillar,
      starLevel,
      skillName: arch.heroSkillName,
      shortSkill,
      star2Short: arch.star2Short,
      star3Short: arch.star3Short,
      desc: arch.desc,
      quote: w.quote || w.fellow?.quote || "引雷入阵，万钧齐发！",
      signatureCardKind: arch.signatureCardKind,
      accessoryId:
        w.accessoryId ?? w.fellow?.accessoryId ?? arch.defaultAccessory,
      ...(w.foilTint ?? w.fellow?.foilTint
        ? { foilTint: w.foilTint ?? w.fellow?.foilTint }
        : {}),
      avatarSeed: w.fellow?.avatarSeed || `slot:${handle}:${arch.id}`,
      avatarUrl: w.fellow?.avatarUrl ?? null,
      ...(w.swornPartners ?? w.fellow?.swornPartners
        ? {
            swornPartners: [
              ...(w.swornPartners ?? w.fellow?.swornPartners ?? []),
            ],
          }
        : {}),
      assistCount: w.assistCount ?? w.fellow?.assistCount ?? 0,
      restRemaining: 0,
      deployments: 0,
      wins: 0,
      capacitorCharge: 0,
      boltsPassedThisRound: 0,
      whitePullsThisRound: 0,
      redPurifiedThisRound: 0,
      qinLampSavedThisRound: false,
      triggersThisMatch: 0,
    };
  });
}

export function slotToWheelDef(slot: ClashUnitSlot): WheelDef {
  const arch = ARCHETYPE_DEFS[slot.archetypeId];
  return {
    id: slot.wheelId,
    name: slot.name,
    code: slot.code,
    rarity: slot.rarity,
    starLevel: slot.starLevel,
    tags: [...arch.tags],
    desc: slot.desc,
    shortSkill: slot.shortSkill,
    quote: slot.quote,
    archetypeId: slot.archetypeId,
    pillar: slot.pillar,
    accessoryId: slot.accessoryId,
    ...(slot.foilTint ? { foilTint: slot.foilTint } : {}),
    ...(slot.swornPartners ? { swornPartners: [...slot.swornPartners] } : {}),
    assistCount: slot.assistCount ?? 0,
    fellow: {
      username: slot.handle,
      displayName: slot.name,
      trustLevel: slot.trustLevel,
      serialNo: slot.code,
      avatarSeed: slot.avatarSeed,
      avatarUrl: slot.avatarUrl ?? null,
      shortSkill: slot.shortSkill,
      quote: slot.quote,
      archetypeId: slot.archetypeId,
      pillar: slot.pillar,
      accessoryId: slot.accessoryId,
      ...(slot.foilTint ? { foilTint: slot.foilTint } : {}),
      ...(slot.swornPartners ? { swornPartners: [...slot.swornPartners] } : {}),
      assistCount: slot.assistCount ?? 0,
    },
    author: {
      username: slot.handle,
      trustLevel: slot.trustLevel,
      initials: slot.name.slice(0, 2).toUpperCase() || "佬",
      notifyOptIn: false,
    },
    evaluate: arch.evaluate,
  };
}

function makeStar3CutIn(
  seat: DuelSeat,
  slot: ClashUnitSlot
): ClashStar3CutIn | null {
  if (slot.starLevel < 3) return null;
  return {
    seat,
    handle: slot.handle,
    name: slot.name,
    archetypeTitle: slot.archetypeTitle,
    quote: slot.quote,
    pillar: slot.pillar,
    signatureCardKind: slot.signatureCardKind,
  };
}

interface PulseRunResult {
  finalColor: CircuitBoltColor;
  finalPulses: number;
  poolBonusTotal: number;
  rivalPoolShavedTotal: number;
  shieldGainedTotal: number;
  healedTotal: number;
  traces: CircuitCardTrace[];
  star3CutIn: ClashStar3CutIn | null;
}

function recordCrossSeatPoolShave(
  opp: ClashFighterState,
  actualShave: number
): void {
  if (actualShave <= 0 || opp.pullsThisRound > 0 || !opp.roundBaseline) {
    return;
  }
  const fromExt = Math.min(opp.roundBaseline.externalPoolGained, actualShave);
  opp.roundBaseline.externalPoolGained -= fromExt;
  opp.roundBaseline.openingPoolShaved += actualShave - fromExt;
}

function runBoltThroughSlots(
  self: ClashFighterState,
  opp: ClashFighterState | null,
  startIndex: number,
  initialColor: CircuitBoltColor,
  initialPulses: number
): PulseRunResult {
  let color: CircuitBoltColor = initialColor;
  let pulses = initialPulses;
  let poolBonusTotal = 0;
  let rivalPoolShavedTotal = 0;
  let shieldGainedTotal = 0;
  let healedTotal = 0;
  let star3CutIn: ClashStar3CutIn | null = null;
  const traces: CircuitCardTrace[] = [];

  for (let i = startIndex; i < self.slots.length; i++) {
    const slot = self.slots[i]!;
    const star = slot.starLevel;
    const archId = slot.archetypeId;

    const boltColorIn = color;
    const boltsIn = pulses;
    let triggered = false;
    let summary = "电流顺畅通过";
    let shieldDelta = 0;
    let poolBonusDelta = 0;
    let rivalPoolDelta = 0;
    let healDelta = 0;

    if (color === "red") {
      switch (archId) {
        case "arch_429_router": {
          const maxPurify = star === 3 ? 2 : 1;
          if (slot.redPurifiedThisRound < maxPurify) {
            slot.redPurifiedThisRound += 1;
            color = "white";
            pulses = star === 3 ? Math.max(2, pulses + 1) : Math.max(1, pulses);
            const shaveTarget = star >= 2 ? 2 : 1;
            const actualShave = opp
              ? Math.min(opp.thunderPool, shaveTarget)
              : 0;
            if (opp && actualShave > 0) {
              opp.thunderPool -= actualShave;
              recordCrossSeatPoolShave(opp, actualShave);
              rivalPoolDelta = -actualShave;
              rivalPoolShavedTotal += actualShave;
            } else {
              poolBonusDelta += 1;
            }
            triggered = true;
            summary =
              rivalPoolDelta < 0
                ? `红雷净白（${pulses}脉冲），削敌雷池${-rivalPoolDelta}雷`
                : `红雷净白（${pulses}脉冲），截流+1雷`;
          }
          break;
        }
        case "arch_relay_bodhisattva": {
          if (star === 3 && slot.redPurifiedThisRound < 1) {
            slot.redPurifiedThisRound += 1;
            color = "white";
            pulses = Math.max(2, pulses + 1);
            shieldDelta += 1;
            triggered = true;
            summary = `首道红雷净白（${pulses}脉冲）并凝1护盾`;
          } else {
            const bonus = star === 1 ? 2 : 3;
            const sh = 1;
            poolBonusDelta += bonus;
            shieldDelta += sh;
            triggered = true;
            summary = `反代容灾：红雷注+${bonus}雷并凝+${sh}护盾`;
          }
          break;
        }
        case "arch_wheel_forger": {
          if (star === 3 && slot.deployments < 3) {
            slot.deployments += 1;
            poolBonusDelta += 2;
            triggered = true;
            summary = "千锤锻雷：红雷亦迸发+2雷入池";
          }
          break;
        }
        case "arch_300floor_king": {
          const bonus = star === 1 ? 3 : star === 2 ? 4 : 5;
          poolBonusDelta += bonus;
          triggered = true;
          summary = `挂人引战：红雷狂注+${bonus}雷`;
          break;
        }
        default:
          break;
      }
    } else if (color === "white" && pulses > 0) {
      switch (archId) {
        case "arch_3am_warlord": {
          slot.whitePullsThisRound += 1;
          const quota = star === 1 ? 3 : star === 2 ? 4 : 99;
          if (slot.whitePullsThisRound <= quota) {
            const extra =
              star === 3
                ? slot.whitePullsThisRound === 1
                  ? 3
                  : 2
                : star === 2 && slot.whitePullsThisRound <= 2
                  ? 2
                  : 1;
            pulses += extra;
            triggered = true;
            summary = `超频裂雷：脉冲${boltsIn}▸${pulses}`;
          }
          break;
        }
        case "arch_vibe_allin": {
          if (self.lamps >= 1) {
            const add =
              star === 1
                ? self.lamps >= 2
                  ? 2
                  : 1
                : star === 2
                  ? self.lamps >= 2
                    ? 4
                    : 2
                  : self.lamps * 2 + 1;
            pulses += add;
            if (star >= 2 && slot.deployments === 0) {
              slot.deployments = 1;
              shieldDelta += star === 3 ? 2 : 1;
            }
            triggered = true;
            summary = `带病并发（${self.lamps}红灯）：脉冲+${add}${shieldDelta > 0 ? `·凝${shieldDelta}盾` : ""}`;
          }
          break;
        }
        case "arch_wheel_forger": {
          slot.whitePullsThisRound += 1;
          slot.deployments += 1;
          if (star === 1 && slot.whitePullsThisRound <= 2) {
            const add = slot.whitePullsThisRound === 1 ? 2 : 1;
            pulses += add;
            triggered = true;
            summary = `零依手搓：爆发+${add}脉冲（${boltsIn}▸${pulses}）`;
          } else if (star === 2 && slot.whitePullsThisRound <= 2) {
            const add = slot.whitePullsThisRound === 1 ? 3 : 2;
            pulses += add;
            if (slot.whitePullsThisRound === 1) {
              shieldDelta += 2;
            }
            triggered = true;
            summary = `零依手搓：爆发+${add}脉冲${shieldDelta > 0 ? `·锻盾+${shieldDelta}` : ""}`;
          } else if (star === 3 && slot.deployments <= 3) {
            const add = slot.deployments === 1 ? 3 : 2;
            pulses += add;
            if (slot.deployments === 1) {
              shieldDelta += 3;
            }
            triggered = true;
            summary = `零依手搓：爆发+${add}脉冲${shieldDelta > 0 ? `·锻盾+${shieldDelta}` : ""}`;
          }
          break;
        }
        case "arch_iced_americano": {
          const prevPassed = slot.boltsPassedThisRound;
          const nextPassed = prevPassed + pulses;
          const procs =
            Math.floor(nextPassed / 2) - Math.floor(prevPassed / 2);
          slot.boltsPassedThisRound = nextPassed;
          if (procs > 0) {
            const added =
              star === 1
                ? Math.min(3, procs)
                : star === 2
                  ? Math.min(4, procs * 2)
                  : Math.min(6, procs * 3);
            pulses += added;
            if (star === 3 && slot.wins === 0) {
              slot.wins = 1;
              if (self.hp < self.maxHp) {
                self.hp += 1;
                healDelta = 1;
                healedTotal += 1;
              }
            }
            triggered = true;
            summary = `浓缩提频：连喷+${added}脉冲${healDelta > 0 ? "·回1道心" : ""}`;
          } else {
            summary = `浓缩蓄频（${nextPassed % 2}/2）`;
          }
          break;
        }
        case "arch_heirloom_vps": {
          const totalCharge = slot.capacitorCharge + pulses;
          const bursts = Math.floor(totalCharge / 3);
          slot.capacitorCharge = totalCharge % 3;
          if (bursts > 0) {
            const burstSize = star === 1 ? 5 : star === 2 ? 6 : 8;
            pulses = bursts * burstSize;
            triggered = true;
            summary = `小鸡电容满电喷发：${pulses}道白雷冲刷下游！`;
          } else {
            pulses = 0;
            triggered = true;
            summary = `小鸡电容蓄电中（${slot.capacitorCharge}/3）`;
          }
          break;
        }
        case "arch_wool_radar": {
          slot.whitePullsThisRound += 1;
          const quota = star === 1 ? 3 : star === 2 ? 4 : 6;
          if (slot.whitePullsThisRound <= quota) {
            const isBehind = opp
              ? self.hp < opp.hp ||
                self.lamps > opp.lamps ||
                self.thunderPool < opp.thunderPool
              : false;
            const add =
              star === 1
                ? isBehind
                  ? 2
                  : 1
                : star === 2
                  ? isBehind
                    ? 3
                    : slot.whitePullsThisRound <= 2
                      ? 2
                      : 1
                  : isBehind
                    ? 4
                    : 2;
            pulses += add;
            if (
              star >= 3 &&
              isBehind &&
              opp &&
              opp.thunderPool > 0 &&
              slot.whitePullsThisRound <= 2
            ) {
              opp.thunderPool -= 1;
              recordCrossSeatPoolShave(opp, 1);
              rivalPoolDelta = -1;
              rivalPoolShavedTotal += 1;
            }
            triggered = true;
            summary = isBehind
              ? `逆风雷达翻倍：脉冲+${add}${rivalPoolDelta < 0 ? "·削敌1雷" : ""}`
              : `顺手薅雷：脉冲+${add}`;
          }
          break;
        }
        case "arch_pantry_immortal": {
          const roundCap = star === 1 ? 2 : star === 2 ? 4 : 5;
          const alreadyCond = slot.deployments;
          const room = Math.max(0, roundCap - alreadyCond);
          if (star === 3) {
            slot.boltsPassedThisRound += pulses;
            const gained = Math.min(room, pulses);
            if (gained > 0) {
              slot.deployments += gained;
              shieldDelta += gained;
              triggered = true;
              summary = `紫砂满转：过流凝+${shieldDelta}护盾`;
            }
          } else {
            const prevPassed = slot.boltsPassedThisRound;
            const nextPassed = prevPassed + pulses;
            const procs =
              Math.floor(nextPassed / 2) - Math.floor(prevPassed / 2);
            slot.boltsPassedThisRound = nextPassed;
            if (procs > 0 && room > 0) {
              const rawGain = star === 2 ? procs * 2 : procs;
              const gained = Math.min(room, rawGain);
              slot.deployments += gained;
              shieldDelta += gained;
              triggered = true;
              summary = `紫砂凝盾：过流凝结+${shieldDelta}点护盾`;
            } else {
              summary = `紫砂温养（${nextPassed % 2}/2）`;
            }
          }
          break;
        }
        case "arch_spoonfeed_guru": {
          const guruQuota = star === 3 ? 2 : 1;
          if (slot.whitePullsThisRound < guruQuota) {
            slot.whitePullsThisRound += 1;
            pulses += 1;
            triggered = true;
            summary = `图文喂饭：白雷稳压+1脉冲`;
          }
          break;
        }
        case "arch_redlog_alchemist": {
          if (self.lamps > 0) {
            const perLamp = star === 1 ? 1 : star === 2 ? 2 : 3;
            const add = self.lamps * perLamp;
            pulses += add;
            triggered = true;
            summary = `红温炼丹（${self.lamps}红灯）：白雷+${add}脉冲`;
          }
          break;
        }
        case "arch_edge_walker": {
          if (self.lamps >= 2) {
            pulses += 1;
            triggered = true;
            summary = "刀尖踏浪：双红灯下白雷+1脉冲";
          }
          break;
        }
        default:
          break;
      }
    }

    if (shieldDelta > 0) {
      self.shield += shieldDelta;
      shieldGainedTotal += shieldDelta;
    }
    if (poolBonusDelta > 0) {
      poolBonusTotal += poolBonusDelta;
    }
    if (triggered) {
      slot.triggersThisMatch += 1;
      if (!star3CutIn && star === 3) {
        star3CutIn = makeStar3CutIn(self.seat, slot);
      }
    }

    traces.push({
      slotIndex: slot.slotIndex,
      wheelId: slot.wheelId,
      archetypeId: slot.archetypeId,
      pillar: slot.pillar,
      name: slot.name,
      star,
      triggered,
      summary,
      boltColorIn,
      boltColorOut: color,
      boltsIn,
      boltsOut: color === "white" ? pulses : 0,
      shieldDelta,
      lampsDelta: 0,
      poolBonusDelta,
      rivalPoolDelta,
      healDelta,
    });
  }

  return {
    finalColor: color,
    finalPulses: color === "white" ? pulses : 0,
    poolBonusTotal,
    rivalPoolShavedTotal,
    shieldGainedTotal,
    healedTotal,
    traces,
    star3CutIn,
  };
}

function captureRoundBaseline(
  fighter: ClashFighterState,
  carryShield: number
): CircuitRoundBaseline {
  const capacitorByWheel: Record<string, number> = {};
  const triggersByWheel: Record<string, number> = {};
  for (const s of fighter.slots) {
    capacitorByWheel[s.wheelId] = s.capacitorCharge;
    triggersByWheel[s.wheelId] = s.triggersThisMatch;
  }
  return {
    startHp: fighter.hp,
    carryShield,
    qinLampSaveUsed: fighter.qinLampSaveUsed,
    capacitorByWheel,
    triggersByWheel,
    openingPoolShaved: 0,
    externalPoolGained: 0,
    externalShieldGained: 0,
    melonDeploymentsByWheel: {},
  };
}

function applyRoundOpeningCircuit(
  self: ClashFighterState,
  _opp: ClashFighterState | null,
  anomalyId: StageAnomalyId
): void {
  const baseline =
    self.roundBaseline ?? captureRoundBaseline(self, 0);
  self.roundBaseline = baseline;

  self.hp = baseline.startHp ?? self.hp;
  const anomalyShield = anomalyId === "surge_open" ? 1 : 0;
  self.shield =
    baseline.carryShield + self.resonance.roundStartShield + anomalyShield;
  self.thunderPool = 0;
  self.lamps = 0;
  self.pullsThisRound = 0;
  self.roundStatus = "pulling";
  self.filterArmed = false;
  self.qinLampSaveUsed = baseline.qinLampSaveUsed;
  self.lastPull = null;
  self.openingTraces = [];
  self.pendingCommit = null;

  for (const s of self.slots) {
    s.restRemaining = 0;
    s.capacitorCharge = baseline.capacitorByWheel[s.wheelId] ?? 0;
    s.boltsPassedThisRound = 0;
    s.whitePullsThisRound = 0;
    s.redPurifiedThisRound = 0;
    s.qinLampSavedThisRound = false;
    s.deployments = 0;
    s.wins = 0;
    s.triggersThisMatch = baseline.triggersByWheel[s.wheelId] ?? 0;
  }

  // 1) Opening shields from arch_sandbox_pass
  for (const s of self.slots) {
    if (s.archetypeId === "arch_sandbox_pass") {
      const sh = s.starLevel === 1 ? 2 : s.starLevel === 2 ? 2 : 4;
      self.shield += sh;
      s.triggersThisMatch += 1;
      self.openingTraces.push({
        slotIndex: s.slotIndex,
        wheelId: s.wheelId,
        archetypeId: s.archetypeId,
        pillar: s.pillar,
        name: s.name,
        star: s.starLevel,
        triggered: true,
        summary: `绿盾护航：开幕凝结+${sh}点护盾`,
        boltColorIn: "white",
        boltColorOut: "white",
        boltsIn: 0,
        boltsOut: 0,
        shieldDelta: sh,
        lampsDelta: 0,
        poolBonusDelta: 0,
        rivalPoolDelta: 0,
        healDelta: 0,
      });
    }
  }

  // 2) Opening free white bolts from arch_spoonfeed_guru flowing into slots[i+1 .. N-1] (strictly zero side effects on opponent!)
  for (let i = 0; i < self.slots.length; i++) {
    const s = self.slots[i]!;
    if (s.archetypeId !== "arch_spoonfeed_guru") continue;
    const freeBolts = s.starLevel === 1 ? 1 : s.starLevel === 2 ? 2 : 3;
    s.triggersThisMatch += 1;
    self.openingTraces.push({
      slotIndex: s.slotIndex,
      wheelId: s.wheelId,
      archetypeId: s.archetypeId,
      pillar: s.pillar,
      name: s.name,
      star: s.starLevel,
      triggered: true,
      summary: `开幕喂饭：自动向右侧注入${freeBolts}道免费纯白雷`,
      boltColorIn: "white",
      boltColorOut: "white",
      boltsIn: 0,
      boltsOut: freeBolts,
      shieldDelta: 0,
      lampsDelta: 0,
      poolBonusDelta: 0,
      rivalPoolDelta: 0,
      healDelta: 0,
    });

    for (let b = 0; b < freeBolts; b++) {
      if (i + 1 < self.slots.length) {
        const res = runBoltThroughSlots(self, null, i + 1, "white", 1);
        self.thunderPool += res.finalPulses + res.poolBonusTotal;
        self.openingTraces.push(...res.traces);
      } else {
        // Even in rightmost slot, the free white bolt enters thunderPool directly
        self.thunderPool += 1;
      }
    }
  }

  const openingPool = self.thunderPool;
  self.nextWinThunderBonus = openingPool;
  self.thunderPool =
    Math.max(0, openingPool - baseline.openingPoolShaved) +
    baseline.externalPoolGained;
  self.shield += baseline.externalShieldGained;
  for (const s of self.slots) {
    if (s.archetypeId === "arch_melon_rep") {
      s.deployments = baseline.melonDeploymentsByWheel[s.wheelId] ?? 0;
    }
  }
}

function buildFighterState(
  seat: DuelSeat,
  fighter: PvpFighter,
  seed: string,
  anomalyId: StageAnomalyId,
  hpOverride?: number
): ClashFighterState {
  const slots = buildClashUnitSlots(fighter.wheels);
  const resonance = computePillarResonance(fighter.wheels);
  const heroArchId = slots[0]?.archetypeId ?? "arch_3am_warlord";
  const baseArchHp = ARCHETYPE_DEFS[heroArchId].maxHp;
  const computedMaxHp = baseArchHp + resonance.bonusMaxHp;
  const maxHp =
    typeof hpOverride === "number" &&
    Number.isFinite(hpOverride) &&
    hpOverride > 0
      ? Math.max(1, Math.round(hpOverride))
      : computedMaxHp;

  const cloudDeck = buildShuffledCloudDeck(seed, 1, seat, anomalyId);

  const state: ClashFighterState = {
    seat,
    fighter: {
      ...fighter,
      wheels: fighter.wheels.map((w) => ({ ...w, tags: [...w.tags] })),
    },
    hp: maxHp,
    maxHp,
    shield: 0,
    thunderPool: 0,
    lamps: 0,
    pullsThisRound: 0,
    roundStatus: "pulling",
    filterArmed: false,
    allInUsed: false,
    reviveUsed: false,
    qinLampSaveUsed: false,
    sandboxShieldUsed: false,
    totalDamageDealt: 0,
    cloudDeck,
    lastPull: null,
    openingTraces: [],
    nextWinThunderBonus: 0,
    lastDeployedSlot: null,
    lastDeployedPillar: null,
    resonance,
    slots,
    pendingCommit: null,
  };
  state.roundBaseline = captureRoundBaseline(state, 0);
  return state;
}

export interface CreateClashMatchOptions {
  seed: string;
  seatAFighter: PvpFighter;
  seatBFighter: PvpFighter;
  anomalyId?: StageAnomalyId;
  seatAHpOverride?: number;
  seatBHpOverride?: number;
  maxRounds?: number;
}

export function createClashMatch(opts: CreateClashMatchOptions): DuelMatchState {
  const seed = String(opts.seed || "lv4-circuit-match");
  const anomalyId: StageAnomalyId = opts.anomalyId ?? "clear_rack";
  const anomaly = STAGE_ANOMALIES[anomalyId] ?? STAGE_ANOMALIES.clear_rack;
  const maxRounds =
    typeof opts.maxRounds === "number" && opts.maxRounds >= 1
      ? Math.trunc(opts.maxRounds)
      : MAX_CLASH_ROUNDS;

  const seatA = buildFighterState(
    "a",
    opts.seatAFighter,
    seed,
    anomaly.id,
    opts.seatAHpOverride
  );
  const seatB = buildFighterState(
    "b",
    opts.seatBFighter,
    seed,
    anomaly.id,
    opts.seatBHpOverride
  );

  applyRoundOpeningCircuit(seatA, seatB, anomaly.id);
  applyRoundOpeningCircuit(seatB, seatA, anomaly.id);

  const recipe = getCloudRecipeForRound(1, anomaly.id);

  return {
    seed,
    rngState: hashSeed32(`circuit-rng:${seed}`),
    rngCalls: 0,
    phase: "playing",
    roundNumber: 1,
    maxRounds,
    bankBonusThunder: recipe.bankBonus,
    baseThunder: recipe.bankBonus,
    carryoverThunder: 0,
    currentStake: recipe.bankBonus,
    anomaly: { ...anomaly },
    seatA,
    seatB,
    lastPull: null,
    lastOutcome: null,
    pullHistory: [],
    history: [],
    battleLog: [
      `第 1 幕开启 ·【${anomaly.title}】劫云就绪（${recipe.white}白 / ${recipe.red}红）`,
    ],
    winner: null,
  };
}

export const createCircuitMatch = createClashMatch;

function cloneFighterState(f: ClashFighterState): ClashFighterState {
  return {
    ...f,
    fighter: {
      ...f.fighter,
      wheels: f.fighter.wheels.map((w) => ({ ...w, tags: [...w.tags] })),
    },
    cloudDeck: [...f.cloudDeck],
    lastPull: f.lastPull
      ? {
          ...f.lastPull,
          traces: f.lastPull.traces.map((t) => ({ ...t })),
          star3CutIn: f.lastPull.star3CutIn
            ? { ...f.lastPull.star3CutIn }
            : null,
        }
      : null,
    openingTraces: f.openingTraces.map((t) => ({ ...t })),
    ...(f.roundBaseline
      ? {
          roundBaseline: {
            startHp: f.roundBaseline.startHp,
            carryShield: f.roundBaseline.carryShield,
            qinLampSaveUsed: f.roundBaseline.qinLampSaveUsed,
            capacitorByWheel: { ...f.roundBaseline.capacitorByWheel },
            triggersByWheel: { ...f.roundBaseline.triggersByWheel },
            openingPoolShaved: f.roundBaseline.openingPoolShaved,
            externalPoolGained: f.roundBaseline.externalPoolGained,
            externalShieldGained: f.roundBaseline.externalShieldGained,
            melonDeploymentsByWheel: {
              ...f.roundBaseline.melonDeploymentsByWheel,
            },
          },
        }
      : {}),
    resonance: { ...f.resonance },
    slots: f.slots.map((s) => ({
      ...s,
      ...(s.swornPartners ? { swornPartners: [...s.swornPartners] } : {}),
    })),
    pendingCommit: f.pendingCommit ? { ...f.pendingCommit } : null,
  };
}

export function cloneClashMatch(duel: DuelMatchState): DuelMatchState {
  return {
    ...duel,
    anomaly: { ...duel.anomaly },
    seatA: cloneFighterState(duel.seatA),
    seatB: cloneFighterState(duel.seatB),
    lastPull: duel.lastPull
      ? {
          ...duel.lastPull,
          traces: duel.lastPull.traces.map((t) => ({ ...t })),
          star3CutIn: duel.lastPull.star3CutIn
            ? { ...duel.lastPull.star3CutIn }
            : null,
        }
      : null,
    lastOutcome: duel.lastOutcome ? { ...duel.lastOutcome } : null,
    pullHistory: duel.pullHistory.map((p) => ({
      ...p,
      traces: p.traces.map((t) => ({ ...t })),
      star3CutIn: p.star3CutIn ? { ...p.star3CutIn } : null,
    })),
    history: duel.history.map((h) => ({ ...h })),
    battleLog: [...duel.battleLog],
  };
}

// ZERO-LEAK PUBLIC VIEW: NEVER exposes cloudDeck regardless of isSelf!
export function toPublicClashFighterView(
  fighter: ClashFighterState,
  _isSelf = false
): PublicFighterCombatView {
  const hero = fighter.slots[0]!;
  return {
    seat: fighter.seat,
    username: fighter.fighter.username,
    displayName: fighter.fighter.displayName,
    heroArchetype: hero.archetypeId,
    heroTitle: hero.archetypeTitle,
    heroPillar: hero.pillar,
    heroSkillName: hero.skillName,
    heroShortSkill: hero.shortSkill,
    hp: fighter.hp,
    maxHp: fighter.maxHp,
    shield: fighter.shield,
    thunderPool: fighter.thunderPool,
    lamps: fighter.lamps,
    pullsThisRound: fighter.pullsThisRound,
    roundStatus: fighter.roundStatus,
    filterArmed: fighter.filterArmed,
    allInUsed: fighter.allInUsed,
    reviveUsed: fighter.reviveUsed,
    qinLampSaveUsed: fighter.qinLampSaveUsed,
    totalDamageDealt: fighter.totalDamageDealt,
    cloudCounts: getCloudCounts(fighter),
    lastPull: fighter.lastPull
      ? {
          ...fighter.lastPull,
          traces: fighter.lastPull.traces.map((t) => ({ ...t })),
          star3CutIn: fighter.lastPull.star3CutIn
            ? { ...fighter.lastPull.star3CutIn }
            : null,
        }
      : null,
    openingTraces: fighter.openingTraces.map((t) => ({ ...t })),
    nextWinThunderBonus: fighter.nextWinThunderBonus,
    lastDeployedSlot: fighter.lastDeployedSlot,
    lastDeployedPillar: fighter.lastDeployedPillar,
    hasLockedCommit: fighter.roundStatus !== "pulling",
    resonance: { ...fighter.resonance },
    slots: fighter.slots.map((s) => ({
      ...s,
      ...(s.swornPartners ? { swornPartners: [...s.swornPartners] } : {}),
    })),
  };
}

export const toPublicFighterView = toPublicClashFighterView;

function getSeatPair(
  duel: DuelMatchState,
  seat: DuelSeat
): { self: ClashFighterState; opp: ClashFighterState } {
  return seat === "a"
    ? { self: duel.seatA, opp: duel.seatB }
    : { self: duel.seatB, opp: duel.seatA };
}

export function canPullCircuitBolt(
  duel: DuelMatchState,
  seat: DuelSeat
): boolean {
  if (duel.phase !== "playing") return false;
  const { self } = getSeatPair(duel, seat);
  return self.roundStatus === "pulling" && self.cloudDeck.length > 0;
}

export function canBankCircuitVolley(
  duel: DuelMatchState,
  seat: DuelSeat
): boolean {
  if (duel.phase !== "playing") return false;
  const { self } = getSeatPair(duel, seat);
  return self.roundStatus === "pulling";
}

export function canArmCircuitFilter(
  duel: DuelMatchState,
  seat: DuelSeat
): boolean {
  if (duel.phase !== "playing") return false;
  const { self } = getSeatPair(duel, seat);
  return (
    self.roundStatus === "pulling" &&
    !self.allInUsed &&
    !self.filterArmed &&
    self.cloudDeck.length > 0
  );
}

export function canReorderMatchSlots(
  duel: DuelMatchState,
  seat: DuelSeat
): boolean {
  if (duel.phase !== "playing") return false;
  const { self } = getSeatPair(duel, seat);
  return (
    self.roundStatus === "pulling" &&
    self.pullsThisRound === 0 &&
    self.slots.length > 1
  );
}

function isValidSlotPermutation(order: readonly number[], len: number): boolean {
  if (order.length !== len) return false;
  const seen = new Set<number>();
  for (const idx of order) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= len || seen.has(idx)) {
      return false;
    }
    seen.add(idx);
  }
  return true;
}

export function reorderMatchSlots(
  duel: DuelMatchState,
  seat: DuelSeat,
  orderOrFromIndex: readonly number[] | number,
  toIndex?: number
): { ok: boolean; duel: DuelMatchState; error?: string } {
  if (!canReorderMatchSlots(duel, seat)) {
    return {
      ok: false,
      duel,
      error: "只能在每幕引雷前（本幕0抽）自由调整电路顺序",
    };
  }

  const next = cloneClashMatch(duel);
  const { self, opp } = getSeatPair(next, seat);
  const len = self.slots.length;

  let order: number[];
  if (typeof orderOrFromIndex === "number") {
    const fromIdx = orderOrFromIndex;
    if (
      typeof toIndex !== "number" ||
      !Number.isInteger(fromIdx) ||
      !Number.isInteger(toIndex) ||
      fromIdx < 0 ||
      toIndex < 0 ||
      fromIdx >= len ||
      toIndex >= len
    ) {
      return { ok: false, duel, error: "槽位索引越界" };
    }
    if (fromIdx === toIndex) {
      return { ok: true, duel: next };
    }
    order = Array.from({ length: len }, (_, idx) => idx);
    const [moved] = order.splice(fromIdx, 1);
    order.splice(toIndex, 0, moved!);
  } else {
    order = [...orderOrFromIndex];
    if (!isValidSlotPermutation(order, len)) {
      return { ok: false, duel, error: "非法的槽位排列" };
    }
  }

  const oldSlots = self.slots;
  const oldWheels = self.fighter.wheels;
  self.slots = order.map((oldIdx, newIdx) => ({
    ...oldSlots[oldIdx]!,
    slotIndex: newIdx,
    isHero: newIdx === 0,
  }));
  if (oldWheels.length === len) {
    self.fighter.wheels = order.map((oldIdx) => ({
      ...oldWheels[oldIdx]!,
      tags: [...oldWheels[oldIdx]!.tags],
    }));
  }

  const wasFilterArmed = self.filterArmed;

  // Re-evaluate round opening effects + external roundBaseline ledger cleanly without losing shaves, melon shields, or filterArmed!
  applyRoundOpeningCircuit(self, opp, next.anomaly.id);
  self.filterArmed = wasFilterArmed;

  return { ok: true, duel: next };
}

export function armCircuitFilter(
  duel: DuelMatchState,
  seat: DuelSeat
): { ok: boolean; duel: DuelMatchState; error?: string } {
  if (!canArmCircuitFilter(duel, seat)) {
    return { ok: false, duel, error: "始皇滤波不可用或本局已耗尽" };
  }
  const next = cloneClashMatch(duel);
  const { self } = getSeatPair(next, seat);
  self.filterArmed = true;
  self.allInUsed = true;
  next.battleLog.push(
    `【${self.fighter.displayName}】开启「始皇滤波」：下道劫雷必化纯白双脉冲！`
  );
  return { ok: true, duel: next };
}

function applyActiveBankBonusesInPlace(
  duel: DuelMatchState,
  self: ClashFighterState,
  isCloudExhausted: boolean
): { bonusAdded: number; notes: string[] } {
  let bonusAdded = 0;
  const notes: string[] = [];

  if (self.pullsThisRound > 0 && duel.bankBonusThunder > 0) {
    bonusAdded += duel.bankBonusThunder;
    notes.push(`收功奖励+${duel.bankBonusThunder}`);
  }

  if (isCloudExhausted) {
    bonusAdded += CLOUD_EXHAUST_BONUS;
    notes.push(`劫云抽空+${CLOUD_EXHAUST_BONUS}`);
  }

  for (const s of self.slots) {
    if (s.archetypeId === "arch_edge_walker" && self.lamps >= 1) {
      const add =
        self.lamps >= 2
          ? s.starLevel === 1
            ? 3
            : s.starLevel === 2
              ? 5
              : 7
          : s.starLevel === 1
            ? 1
            : s.starLevel === 2
              ? 2
              : 3;
      bonusAdded += add;
      s.triggersThisMatch += 1;
      if (self.lamps >= 2 && s.starLevel === 3) {
        self.shield += 2;
        notes.push(`${s.name}双红收功+${add}雷·+2盾`);
      } else {
        notes.push(`${s.name}${self.lamps}红收功+${add}雷`);
      }
    } else if (s.archetypeId === "arch_sandbox_pass" && self.shield > 0) {
      const cap = s.starLevel === 1 ? 3 : s.starLevel === 2 ? 4 : 6;
      const converted = Math.min(cap, self.shield);
      if (converted > 0) {
        self.shield = Math.max(0, self.shield - converted);
        bonusAdded += converted;
        s.triggersThisMatch += 1;
        notes.push(`${s.name}绿盾化雷+${converted}`);
      }
    } else if (
      s.archetypeId === "arch_heirloom_vps" &&
      s.starLevel === 1 &&
      s.capacitorCharge > 0
    ) {
      const discharge = s.capacitorCharge;
      s.capacitorCharge = 0;
      bonusAdded += discharge;
      notes.push(`${s.name}余电释出+${discharge}`);
    }
  }

  self.thunderPool += bonusAdded;
  self.roundStatus = "banked";
  self.pendingCommit = {
    round: duel.roundNumber,
    slotIndex: 0,
    allIn: self.allInUsed,
  };
  return { bonusAdded, notes };
}

export function drawCircuitBolt(
  duel: DuelMatchState,
  seat: DuelSeat
): {
  ok: boolean;
  duel: DuelMatchState;
  pull?: CircuitPullOutcome;
  error?: string;
} {
  if (!canPullCircuitBolt(duel, seat)) {
    return { ok: false, duel, error: "当前无法继续引雷" };
  }

  const next = cloneClashMatch(duel);
  const { self, opp } = getSeatPair(next, seat);

  const poolBefore = self.thunderPool;
  const rivalPoolBefore = opp.thunderPool;
  const shieldBefore = self.shield;
  const lampsBefore = self.lamps;

  const rawColor = self.cloudDeck.shift()!;
  self.pullsThisRound += 1;

  const filterUsed = self.filterArmed;
  self.filterArmed = false;

  const effectiveStartColor: CircuitBoltColor = filterUsed ? "white" : rawColor;
  const initialPulses = filterUsed ? 2 : 1;

  const run = runBoltThroughSlots(
    self,
    opp,
    0,
    effectiveStartColor,
    initialPulses
  );

  let boltsIntoPool = 0;
  let overloaded = false;
  let qinSavedOverload = false;
  let cloudExhausted = false;
  let headline = "";
  let detail = "";

  if (run.finalColor === "white") {
    boltsIntoPool = run.finalPulses + run.poolBonusTotal;
    self.thunderPool += boltsIntoPool;
    // When a passive circuit router (e.g. 429切流 / 反代★3) purified a raw red bolt, defer the red warning back into cloudDeck (429 Retry-After) so cloud red pressure stays intact!
    if (!filterUsed && rawColor === "red" && self.cloudDeck.length > 0) {
      const insertPos =
        hashSeed32(`${next.seed}:retry:${next.roundNumber}:${seat}:${self.pullsThisRound}`) %
        (self.cloudDeck.length + 1);
      self.cloudDeck.splice(insertPos, 0, "red");
    }
    headline = filterUsed
      ? rawColor === "red"
        ? `始皇滤波净红为白 · 入池 +${boltsIntoPool} 雷`
        : `始皇滤波双倍白雷 · 入池 +${boltsIntoPool} 雷`
      : rawColor === "red"
        ? `红雷净白过阵 · 入池 +${boltsIntoPool} 雷`
        : `引落纯白劫雷 · 入池 +${boltsIntoPool} 雷`;
  } else {
    // Unpurified red bolt lights a warning red lamp!
    boltsIntoPool = run.poolBonusTotal;
    self.thunderPool += boltsIntoPool;

    const nextLamps = self.lamps + 1;

    // Rival arch_melon_rep reacts whenever opponent lights a red lamp!
    let melonLampGain = 0;
    for (const oppSlot of opp.slots) {
      if (oppSlot.archetypeId === "arch_melon_rep") {
        const gain =
          oppSlot.starLevel === 1 ? 1 : oppSlot.starLevel === 2 ? 2 : 3;
        opp.thunderPool += gain;
        melonLampGain += gain;
        let shieldGain = 0;
        if (
          oppSlot.starLevel === 3 ||
          (oppSlot.starLevel === 2 && oppSlot.deployments < 2)
        ) {
          oppSlot.deployments += 1;
          opp.shield += 1;
          shieldGain = 1;
        }
        oppSlot.triggersThisMatch += 1;
        if (opp.pullsThisRound === 0 && opp.roundBaseline) {
          opp.roundBaseline.externalPoolGained += gain;
          opp.roundBaseline.triggersByWheel[oppSlot.wheelId] =
            (opp.roundBaseline.triggersByWheel[oppSlot.wheelId] ?? 0) + 1;
          if (shieldGain > 0) {
            opp.roundBaseline.externalShieldGained += shieldGain;
            opp.roundBaseline.melonDeploymentsByWheel[oppSlot.wheelId] =
              oppSlot.deployments;
          }
        }
      }
    }

    if (nextLamps >= 3) {
      // Check arch_qin_warden overload save first
      const qinSlot = self.slots.find(
        (s) =>
          s.archetypeId === "arch_qin_warden" &&
          (s.starLevel === 3
            ? !s.qinLampSavedThisRound
            : !self.qinLampSaveUsed)
      );

      if (qinSlot) {
        qinSavedOverload = true;
        qinSlot.qinLampSavedThisRound = true;
        if (qinSlot.starLevel < 3) {
          self.qinLampSaveUsed = true;
        }
        const extinguish = qinSlot.starLevel >= 2 ? 2 : 1;
        const shock =
          qinSlot.starLevel === 1 ? 2 : qinSlot.starLevel === 2 ? 3 : 4;
        self.lamps = Math.max(0, 3 - extinguish);
        self.thunderPool += shock;
        boltsIntoPool += shock;
        qinSlot.triggersThisMatch += 1;
        if (self.cloudDeck.length > 0) {
          for (let d = 0; d < extinguish; d++) {
            const insertPos =
              hashSeed32(
                `${next.seed}:qin-defer:${next.roundNumber}:${seat}:${self.pullsThisRound}:${d}`
              ) %
              (self.cloudDeck.length + 1);
            self.cloudDeck.splice(insertPos, 0, "red");
          }
        }
        headline = `【${qinSlot.name}】镇灭三红过载 · 反注 +${shock} 雷！`;
      } else {
        // 429 Overload Depressurization: halves pool (unless 300floor_king ★2+), ZERO self-damage!
        overloaded = true;
        self.lamps = 3;
        self.roundStatus = "overloaded";
        self.pendingCommit = {
          round: next.roundNumber,
          slotIndex: 0,
          allIn: self.allInUsed,
        };

        let kingStar = 0;
        for (const s of self.slots) {
          if (
            s.archetypeId === "arch_300floor_king" &&
            s.starLevel > kingStar
          ) {
            kingStar = s.starLevel;
          }
        }

        if (kingStar >= 3) {
          self.thunderPool += 3;
          headline = `429 过载不折反涨 ·【三百楼对线王】全保雷池再 +3 雷！`;
        } else if (kingStar === 2) {
          headline = `429 过载免折半 ·【三百楼对线王】全额锁住 ${self.thunderPool} 雷！`;
        } else {
          const halved = Math.floor(self.thunderPool / 2);
          headline = `429 过载泄压 · 雷池折半保留 ${halved} 雷（不伤道心）`;
          self.thunderPool = halved;
        }

        // Rival arch_melon_rep overload celebration bonus!
        for (const oppSlot of opp.slots) {
          if (oppSlot.archetypeId === "arch_melon_rep") {
            const ovGain =
              oppSlot.starLevel === 1 ? 2 : oppSlot.starLevel === 2 ? 3 : 4;
            opp.thunderPool += ovGain;
            melonLampGain += ovGain;
            oppSlot.triggersThisMatch += 1;
            if (opp.pullsThisRound === 0 && opp.roundBaseline) {
              opp.roundBaseline.externalPoolGained += ovGain;
              opp.roundBaseline.triggersByWheel[oppSlot.wheelId] =
                (opp.roundBaseline.triggersByWheel[oppSlot.wheelId] ?? 0) + 1;
            }
          }
        }
      }
    } else {
      self.lamps = nextLamps;
      headline =
        boltsIntoPool > 0
          ? `警报红雷亮灯（${self.lamps}/3）· 炼化 +${boltsIntoPool} 雷`
          : `警报红雷亮灯（${self.lamps}/3）`;
    }

    if (melonLampGain > 0) {
      detail = `对手前排吃瓜顺势涨雷 +${melonLampGain}。`;
    }
  }

  // Auto-bank with +2 bonus if cloudDeck is completely drawn empty without overloading!
  if (self.cloudDeck.length === 0 && self.roundStatus === "pulling") {
    cloudExhausted = true;
    const bankRes = applyActiveBankBonusesInPlace(next, self, true);
    headline = `${headline} · 劫云抽空自动收功（+${bankRes.bonusAdded}雷）`;
  }

  const triggeredNames = run.traces
    .filter((t) => t.triggered)
    .map((t) => `${t.name}(${t.summary})`)
    .join(" ▸ ");
  detail = [triggeredNames || "直通入池", detail].filter(Boolean).join(" | ");

  const outcome: CircuitPullOutcome = {
    seat,
    round: next.roundNumber,
    pullIndex: self.pullsThisRound,
    rawColor,
    effectiveColor: run.finalColor,
    filterUsed,
    traces: run.traces,
    boltsIntoPool,
    poolBefore,
    poolAfter: self.thunderPool,
    rivalPoolBefore,
    rivalPoolAfter: opp.thunderPool,
    shieldBefore,
    shieldAfter: self.shield,
    lampsBefore,
    lampsAfter: self.lamps,
    overloaded,
    cloudExhausted,
    qinSavedOverload,
    star3CutIn: run.star3CutIn,
    headline,
    detail,
  };

  self.lastPull = outcome;
  next.lastPull = outcome;
  next.pullHistory.push(outcome);
  next.battleLog.push(
    `[第${next.roundNumber}幕·第${self.pullsThisRound}抽] ${self.fighter.displayName}：${headline}`
  );

  return { ok: true, duel: next, pull: outcome };
}

export function bankCircuitVolley(
  duel: DuelMatchState,
  seat: DuelSeat
): { ok: boolean; duel: DuelMatchState; error?: string } {
  if (!canBankCircuitVolley(duel, seat)) {
    return { ok: false, duel, error: "当前状态无法收功" };
  }

  const next = cloneClashMatch(duel);
  const { self } = getSeatPair(next, seat);
  const { bonusAdded, notes } = applyActiveBankBonusesInPlace(
    next,
    self,
    false
  );

  const noteStr = notes.length > 0 ? `（${notes.join("，")}）` : "";
  next.battleLog.push(
    `[第${next.roundNumber}幕·收功] ${self.fighter.displayName} 锁定雷池 ${self.thunderPool} 雷${bonusAdded > 0 ? noteStr : ""}`
  );

  return { ok: true, duel: next };
}

function hasArchetype(
  fighter: ClashFighterState,
  archId: ArchetypeId
): ClashUnitSlot | undefined {
  return fighter.slots.find((s) => s.archetypeId === archId);
}

export function resolveCircuitVolley(duel: DuelMatchState): {
  ok: boolean;
  duel: DuelMatchState;
  outcome?: CircuitVolleyOutcome;
  error?: string;
} {
  if (duel.phase !== "playing") {
    return { ok: false, duel, error: "对局已结束" };
  }
  if (
    duel.seatA.roundStatus === "pulling" ||
    duel.seatB.roundStatus === "pulling"
  ) {
    return { ok: false, duel, error: "尚有道友未完成本幕收功或泄压" };
  }

  const next = cloneClashMatch(duel);
  const { seatA, seatB } = next;
  const round = next.roundNumber;

  const seatAPool = seatA.thunderPool;
  const seatBPool = seatB.thunderPool;
  const seatAShieldBefore = seatA.shield;
  const seatBShieldBefore = seatB.shield;
  const seatAHpBefore = seatA.hp;
  const seatBHpBefore = seatB.hp;
  const seatAStatus = seatA.roundStatus;
  const seatBStatus = seatB.roundStatus;

  // Simultaneous non-cancelling thunder volley: each pool hits rival shield first, then HP
  const seatBShieldAbsorbed = Math.min(seatB.shield, seatAPool);
  seatB.shield -= seatBShieldAbsorbed;
  const rawDamageToB = Math.max(0, seatAPool - seatBShieldAbsorbed);

  const seatAShieldAbsorbed = Math.min(seatA.shield, seatBPool);
  seatA.shield -= seatAShieldAbsorbed;
  const rawDamageToA = Math.max(0, seatBPool - seatAShieldAbsorbed);

  seatA.totalDamageDealt += rawDamageToB;
  seatB.totalDamageDealt += rawDamageToA;

  let nextHpA = seatAHpBefore - rawDamageToA;
  let nextHpB = seatBHpBefore - rawDamageToB;

  let qinLockedA = false;
  let qinLockedB = false;
  let qinLockShieldA = 0;
  let qinLockShieldB = 0;

  const qinA = hasArchetype(seatA, "arch_qin_warden");
  if (nextHpA <= 0 && !seatA.reviveUsed && qinA) {
    seatA.reviveUsed = true;
    qinLockedA = true;
    nextHpA = 1;
    if (qinA.starLevel >= 2) {
      seatA.shield += 2;
      qinLockShieldA = 2;
    }
  }

  const qinB = hasArchetype(seatB, "arch_qin_warden");
  if (nextHpB <= 0 && !seatB.reviveUsed && qinB) {
    seatB.reviveUsed = true;
    qinLockedB = true;
    nextHpB = 1;
    if (qinB.starLevel >= 2) {
      seatB.shield += 2;
      qinLockShieldB = 2;
    }
  }

  let matchWinner: DuelSeat | null = null;
  let roundWinner: DuelSeat | null =
    seatAPool > seatBPool ? "a" : seatBPool > seatAPool ? "b" : null;
  let verdict: ClashVerdict =
    seatAPool === seatBPool ? "standoff" : "star";

  if (nextHpA <= 0 && nextHpB <= 0) {
    // ZERO-DRAW RULE: higher volley thunder (then net unblocked damage, then HP ratio, then seeded fair coin flip) locks 1 HP and wins!
    verdict = "sudden_death";
    if (seatAPool !== seatBPool) {
      matchWinner = seatAPool > seatBPool ? "a" : "b";
    } else if (rawDamageToB !== rawDamageToA) {
      matchWinner = rawDamageToB > rawDamageToA ? "a" : "b";
    } else if (seatAHpBefore / seatA.maxHp !== seatBHpBefore / seatB.maxHp) {
      matchWinner =
        seatAHpBefore / seatA.maxHp > seatBHpBefore / seatB.maxHp ? "a" : "b";
    } else {
      matchWinner = nextMatchRandom(next) < 0.5 ? "a" : "b";
    }
    if (matchWinner === "a") {
      nextHpA = 1;
      nextHpB = 0;
    } else {
      nextHpB = 1;
      nextHpA = 0;
    }
    roundWinner = matchWinner;
  } else if (nextHpA <= 0 || nextHpB <= 0) {
    nextHpA = Math.max(0, nextHpA);
    nextHpB = Math.max(0, nextHpB);
    matchWinner = nextHpA > 0 ? "a" : "b";
    roundWinner = matchWinner;
  } else if (round >= next.maxRounds) {
    // Round 4 final adjudication — ZERO draws, strictly fair symmetric tiebreaker!
    verdict = "sudden_death";
    if (nextHpA !== nextHpB) {
      matchWinner = nextHpA > nextHpB ? "a" : "b";
    } else if (nextHpA / seatA.maxHp !== nextHpB / seatB.maxHp) {
      matchWinner =
        nextHpA / seatA.maxHp > nextHpB / seatB.maxHp ? "a" : "b";
    } else if (seatA.totalDamageDealt !== seatB.totalDamageDealt) {
      matchWinner =
        seatA.totalDamageDealt > seatB.totalDamageDealt ? "a" : "b";
    } else {
      matchWinner = nextMatchRandom(next) < 0.5 ? "a" : "b";
    }
    roundWinner = matchWinner;
  }

  seatA.hp = Math.max(0, nextHpA);
  seatB.hp = Math.max(0, nextHpB);

  const damageToA = Math.max(0, seatAHpBefore - seatA.hp);
  const damageToB = Math.max(0, seatBHpBefore - seatB.hp);
  const maxVolley = Math.max(seatAPool, seatBPool);
  const impactTier: 1 | 2 | 3 | 4 =
    matchWinner !== null || maxVolley >= 12
      ? 4
      : maxVolley >= 8
        ? 3
        : maxVolley >= 4
          ? 2
          : 1;
  const stampChar: ClashStampChar =
    matchWinner !== null
      ? "斩"
      : qinLockedA || qinLockedB
        ? "稳"
        : maxVolley >= 8
          ? "轰"
          : seatAPool === seatBPool
            ? "僵"
            : "破";

  const headline =
    matchWinner !== null
      ? `第 ${round} 幕双雷齐射（${seatAPool} 对 ${seatBPool}）·【${
          matchWinner === "a"
            ? seatA.fighter.displayName
            : seatB.fighter.displayName
        }】轰破道心获胜！`
      : `第 ${round} 幕双雷齐射：${seatA.fighter.displayName} ${seatAPool} 雷 vs ${seatB.fighter.displayName} ${seatBPool} 雷`;

  const detailParts: string[] = [
    `${seatA.fighter.displayName}受创-${damageToA}道心（护盾抵${seatAShieldAbsorbed}${qinLockedA ? "·始皇锁1道心" : ""}）`,
    `${seatB.fighter.displayName}受创-${damageToB}道心（护盾抵${seatBShieldAbsorbed}${qinLockedB ? "·始皇锁1道心" : ""}）`,
  ];
  const detail = detailParts.join("；");

  const heroSlotA = seatA.slots[0]!;
  const heroSlotB = seatB.slots[0]!;
  const star3CutIn =
    makeStar3CutIn("a", heroSlotA) ?? makeStar3CutIn("b", heroSlotB);

  const outcome: CircuitVolleyOutcome = {
    round,
    seatAPool,
    seatBPool,
    seatAShieldBefore,
    seatBShieldBefore,
    seatAShieldAbsorbed,
    seatBShieldAbsorbed,
    seatAStatus,
    seatBStatus,
    qinLockedA,
    qinLockedB,
    seatACommit: seatA.pendingCommit ?? {
      round,
      slotIndex: 0,
      allIn: seatA.allInUsed,
    },
    seatBCommit: seatB.pendingCommit ?? {
      round,
      slotIndex: 0,
      allIn: seatB.allInUsed,
    },
    seatASlot: { ...heroSlotA },
    seatBSlot: { ...heroSlotB },
    seatAEffectiveStar: heroSlotA.starLevel,
    seatBEffectiveStar: heroSlotB.starLevel,
    seatAChainActive: seatA.resonance.count >= 3,
    seatBChainActive: seatB.resonance.count >= 3,
    verdict,
    winnerSeat: roundWinner,
    stampChar,
    impactTier,
    isFinisher: matchWinner !== null,
    baseThunder: next.bankBonusThunder,
    carryoverBefore: 0,
    anomalyBonus: getAnomalyRoundBonus(next.anomaly.id, round),
    stakeBeforeMultiplier: maxVolley,
    allInMultiplier: 1,
    finalThunder: maxVolley,
    damageToA,
    damageToB,
    healedA: 0,
    healedB: 0,
    carryoverAfter: 0,
    seatAHpBefore,
    seatAHpAfter: seatA.hp,
    seatBHpBefore,
    seatBHpAfter: seatB.hp,
    skillTriggeredA: qinLockedA ? "始皇锁元" : null,
    skillTriggeredB: qinLockedB ? "始皇锁元" : null,
    star3CutIn,
    headline,
    detail,
  };

  next.lastOutcome = outcome;
  next.history.push(outcome);
  next.battleLog.push(`${headline}（${detail}）`);

  if (matchWinner !== null) {
    next.phase = "finished";
    next.winner = matchWinner;
    return { ok: true, duel: next, outcome };
  }

  // Advance to next round (round + 1)
  const nextRound = round + 1;
  next.roundNumber = nextRound;
  const nextRecipe = getCloudRecipeForRound(nextRound, next.anomaly.id);
  next.bankBonusThunder = nextRecipe.bankBonus;
  next.baseThunder = nextRecipe.bankBonus;
  next.currentStake = nextRecipe.bankBonus;

  const carryShieldA = seatA.slots.some(
    (s) => s.archetypeId === "arch_pantry_immortal" && s.starLevel >= 3
  )
    ? seatA.shield
    : qinLockShieldA;
  const carryShieldB = seatB.slots.some(
    (s) => s.archetypeId === "arch_pantry_immortal" && s.starLevel >= 3
  )
    ? seatB.shield
    : qinLockShieldB;

  for (const s of seatA.slots) {
    if (!(s.archetypeId === "arch_heirloom_vps" && s.starLevel >= 2)) {
      s.capacitorCharge = 0;
    }
  }
  for (const s of seatB.slots) {
    if (!(s.archetypeId === "arch_heirloom_vps" && s.starLevel >= 2)) {
      s.capacitorCharge = 0;
    }
  }

  seatA.thunderPool = 0;
  seatB.thunderPool = 0;
  seatA.roundStatus = "pulling";
  seatB.roundStatus = "pulling";

  seatA.cloudDeck = buildShuffledCloudDeck(
    next.seed,
    nextRound,
    "a",
    next.anomaly.id
  );
  seatB.cloudDeck = buildShuffledCloudDeck(
    next.seed,
    nextRound,
    "b",
    next.anomaly.id
  );

  seatA.roundBaseline = captureRoundBaseline(seatA, carryShieldA);
  seatB.roundBaseline = captureRoundBaseline(seatB, carryShieldB);

  applyRoundOpeningCircuit(seatA, seatB, next.anomaly.id);
  applyRoundOpeningCircuit(seatB, seatA, next.anomaly.id);

  next.battleLog.push(
    `第 ${nextRound} 幕开启 · 劫云刷新（${nextRecipe.white}白 / ${nextRecipe.red}红 · 收功奖励+${nextRecipe.bankBonus}）`
  );

  return { ok: true, duel: next, outcome };
}

export const resolveClashRound = resolveCircuitVolley;

// ============================================================================
// Zero-Peek Circuit AI (Uses ONLY Public Cloud Counts & Board State)
// ============================================================================

function getCircuitPositionScore(slot: ClashUnitSlot): number {
  switch (slot.archetypeId) {
    case "arch_spoonfeed_guru":
      return 10;
    case "arch_429_router":
      return 12;
    case "arch_relay_bodhisattva":
      return slot.starLevel === 3 ? 15 : 58;
    case "arch_wheel_forger":
      return 22;
    case "arch_3am_warlord":
      return 25;
    case "arch_vibe_allin":
      return 28;
    case "arch_redlog_alchemist":
      return 32;
    case "arch_heirloom_vps":
      return 42;
    case "arch_wool_radar":
      return 48;
    case "arch_iced_americano":
      return 52;
    case "arch_pantry_immortal":
      return 68;
    case "arch_sandbox_pass":
      return 74;
    case "arch_300floor_king":
      return 78;
    case "arch_edge_walker":
      return 82;
    case "arch_melon_rep":
      return 86;
    case "arch_qin_warden":
      return 90;
  }
}

export function getIdealCircuitSlotOrder(
  slots: readonly ClashUnitSlot[]
): number[] {
  return slots
    .map((s, idx) => ({ idx, score: getCircuitPositionScore(s) }))
    .sort((a, b) => a.score - b.score || a.idx - b.idx)
    .map((x) => x.idx);
}

export interface AiClashPublicContext {
  seed: string;
  roundNumber: number;
  bankBonusThunder: number;
  anomalyId: StageAnomalyId;
  self: PublicFighterCombatView;
  opponent: PublicFighterCombatView;
}

export function buildAiClashContext(
  duel: DuelMatchState,
  seat: DuelSeat
): AiClashPublicContext {
  const { self, opp } = getSeatPair(duel, seat);
  return {
    seed: duel.seed,
    roundNumber: duel.roundNumber,
    bankBonusThunder: duel.bankBonusThunder,
    anomalyId: duel.anomaly.id,
    self: toPublicClashFighterView(self, false),
    opponent: toPublicClashFighterView(opp, false),
  };
}

export type AiCircuitDecision =
  | { action: "reorder"; order: number[] }
  | { action: "filter" }
  | { action: "draw" }
  | { action: "bank" };

function estimateBankedPool(
  view: PublicFighterCombatView,
  bankBonusThunder: number
): number {
  let total = view.thunderPool;
  if (view.pullsThisRound > 0) {
    total += bankBonusThunder;
  }
  for (const s of view.slots) {
    if (s.archetypeId === "arch_edge_walker" && view.lamps >= 1) {
      total +=
        view.lamps >= 2
          ? s.starLevel === 1
            ? 3
            : s.starLevel === 2
              ? 5
              : 7
          : s.starLevel === 1
            ? 1
            : s.starLevel === 2
              ? 2
              : 3;
    } else if (s.archetypeId === "arch_sandbox_pass" && view.shield > 0) {
      const cap = s.starLevel === 1 ? 3 : s.starLevel === 2 ? 4 : 6;
      total += Math.min(cap, view.shield);
    } else if (
      s.archetypeId === "arch_heirloom_vps" &&
      s.starLevel === 1 &&
      s.capacitorCharge > 0
    ) {
      total += s.capacitorCharge;
    }
  }
  return total;
}

export function chooseAiCircuitAction(
  duel: DuelMatchState,
  seat: DuelSeat,
  difficulty: AiDifficulty = "normal"
): AiCircuitDecision {
  // Strictly reads ONLY buildAiClashContext -> ZERO access to cloudDeck!
  const ctx = buildAiClashContext(duel, seat);
  const { self, opponent } = ctx;

  if (self.roundStatus !== "pulling") {
    return { action: "bank" };
  }

  // 1) Pre-pull optimal slot arrangement on normal+ difficulties
  if (
    self.pullsThisRound === 0 &&
    self.slots.length > 1 &&
    difficulty !== "afk" &&
    difficulty !== "rookie"
  ) {
    const ideal = getIdealCircuitSlotOrder(self.slots);
    const changed = ideal.some((origIdx, pos) => origIdx !== pos);
    if (changed) {
      return { action: "reorder", order: ideal };
    }
  }

  if (self.cloudCounts.totalLeft <= 0) {
    return { action: "bank" };
  }

  if (difficulty === "afk") {
    return self.pullsThisRound < 1 ? { action: "draw" } : { action: "bank" };
  }

  const bankedNow = estimateBankedPool(self, ctx.bankBonusThunder);
  const oppEffectiveHp = opponent.hp + opponent.shield;
  const selfEffectiveHp = self.hp + self.shield;

  // Safe lethal check: in non-cancelling Double-KO volleys, only bank early for lethal when we either survive rival's pool OR beat rival's locked pool!
  const oppHasUnusedQin =
    !opponent.reviveUsed &&
    opponent.slots.some((s) => s.archetypeId === "arch_qin_warden");
  if (
    self.pullsThisRound >= 1 &&
    !oppHasUnusedQin &&
    bankedNow >= oppEffectiveHp &&
    difficulty !== "rookie"
  ) {
    if (opponent.roundStatus !== "pulling") {
      if (selfEffectiveHp > opponent.thunderPool || bankedNow > opponent.thunderPool) {
        return { action: "bank" };
      }
    } else if (selfEffectiveHp >= 17 && bankedNow >= oppEffectiveHp + 6) {
      return { action: "bank" };
    }
  }

  // Rookie Boss (Stage 0): gentle, readable push-your-luck (banks around 3-4 pulls or at 2 lamps)
  if (difficulty === "rookie") {
    if (self.lamps >= 2 && self.pullsThisRound >= 2) {
      return { action: "bank" };
    }
    if (self.pullsThisRound >= 4 && bankedNow >= 5) {
      return { action: "bank" };
    }
    return { action: "draw" };
  }

  // Check if next red bolt is 100% safe from 429 overload!
  const routerPurifyReady = self.slots.some((s) => {
    if (s.archetypeId === "arch_429_router") {
      return s.redPurifiedThisRound < (s.starLevel === 3 ? 2 : 1);
    }
    if (s.archetypeId === "arch_relay_bodhisattva" && s.starLevel === 3) {
      return s.redPurifiedThisRound < 1;
    }
    return false;
  });

  const qinSaveReady = self.slots.some(
    (s) =>
      s.archetypeId === "arch_qin_warden" &&
      (s.starLevel === 3 ? !s.qinLampSavedThisRound : !self.qinLampSaveUsed)
  );

  const kingExemptOverload = self.slots.some(
    (s) => s.archetypeId === "arch_300floor_king" && s.starLevel >= 2
  );

  const hasEdgeWalker = self.slots.some(
    (s) => s.archetypeId === "arch_edge_walker"
  );
  const pRedNow = self.cloudCounts.redLeft / self.cloudCounts.totalLeft;

  // Cash in Edge Walker 2-lamp bank surge even when King★2+ exempts halving only once payout is already huge and red risk is high
  if (self.lamps === 2 && hasEdgeWalker && bankedNow >= 17 && pRedNow >= 0.42) {
    return { action: "bank" };
  }

  // Zero overload risk when lamps < 2, or filter already armed, or purifier/qin-save/king★2+ protects us!
  if (
    self.lamps < 2 ||
    self.filterArmed ||
    routerPurifyReady ||
    qinSaveReady ||
    kingExemptOverload
  ) {
    // Only stop at < 2 lamps if cloud has 0 white bolts left AND red bolts give us nothing
    const hasRedValue = self.slots.some(
      (s) =>
        s.archetypeId === "arch_300floor_king" ||
        s.archetypeId === "arch_relay_bodhisattva" ||
        s.archetypeId === "arch_redlog_alchemist" ||
        s.archetypeId === "arch_edge_walker"
    );
    if (self.cloudCounts.whiteLeft === 0 && !hasRedValue && self.pullsThisRound >= 1) {
      return { action: "bank" };
    }
    return { action: "draw" };
  }

  // At 2 Red Lamps with genuine 429 overload risk on next red bolt:
  const pRed = pRedNow;

  // Use 始皇滤波 at 2 lamps first when available so Redlog/EdgeWalker get a free 2-pulse white burst while staying at 2 lamps!
  if (
    !self.allInUsed &&
    !self.filterArmed &&
    (ctx.roundNumber >= 2 || hasEdgeWalker || bankedNow < opponent.thunderPool + 2)
  ) {
    return { action: "filter" };
  }

  if (hasEdgeWalker && bankedNow >= 10 && pRed >= 0.28) {
    return { action: "bank" };
  }

  // Estimate EV of one more draw at 2 lamps vs banking right now
  const capacitorNearFull = self.slots.some(
    (s) => s.archetypeId === "arch_heirloom_vps" && s.capacitorCharge === 2
  );
  const expectedWhiteGain = capacitorNearFull ? 5.5 : 2.6;
  const halvedPool = Math.floor(self.thunderPool / 2);
  const overloadLoss = Math.max(1, bankedNow - halvedPool);

  const desperationPush =
    ctx.roundNumber >= MAX_CLASH_ROUNDS &&
    self.hp - Math.max(0, opponent.thunderPool - self.shield) <= 0;

  if (desperationPush && pRed < 0.75) {
    return { action: "draw" };
  }

  const evDelta =
    (1 - pRed) * expectedWhiteGain - pRed * overloadLoss;
  if (evDelta > 0.25 && (difficulty === "veteran" || difficulty === "master" || pRed <= 0.25)) {
    return { action: "draw" };
  }

  return { action: "bank" };
}

export function stepAiCircuitTurn(
  duel: DuelMatchState,
  seat: DuelSeat,
  difficulty: AiDifficulty = "normal"
): DuelMatchState {
  if (duel.phase !== "playing") return duel;
  let cur = duel;
  // Allow reorder + filter before consuming a pull/bank step so 1 call advances 1 real action
  for (let guard = 0; guard < 3; guard++) {
    const { self } = getSeatPair(cur, seat);
    if (self.roundStatus !== "pulling") return cur;
    const dec = chooseAiCircuitAction(cur, seat, difficulty);
    if (dec.action === "reorder") {
      const r = reorderMatchSlots(cur, seat, dec.order);
      if (!r.ok) break;
      cur = r.duel;
      continue;
    }
    if (dec.action === "filter") {
      const f = armCircuitFilter(cur, seat);
      if (!f.ok) break;
      cur = f.duel;
      continue;
    }
    if (dec.action === "draw") {
      const d = drawCircuitBolt(cur, seat);
      return d.ok ? d.duel : cur;
    }
    const b = bankCircuitVolley(cur, seat);
    return b.ok ? b.duel : cur;
  }
  const fallbackBank = bankCircuitVolley(cur, seat);
  return fallbackBank.ok ? fallbackBank.duel : cur;
}

export function finishAiCircuitVolley(
  duel: DuelMatchState,
  seat: DuelSeat,
  difficulty: AiDifficulty = "normal"
): DuelMatchState {
  let cur = duel;
  for (let step = 0; step < 32; step++) {
    const { self } = getSeatPair(cur, seat);
    if (cur.phase !== "playing" || self.roundStatus !== "pulling") break;
    cur = stepAiCircuitTurn(cur, seat, difficulty);
  }
  return cur;
}

// ============================================================================
// Legacy Compatibility Shims (Kept so untouched Wave 2 files typecheck cleanly)
// ============================================================================

export function canCommitSlot(
  duel: DuelMatchState,
  seat: DuelSeat,
  slotIndex: number
): boolean {
  if (duel.phase !== "playing") return false;
  const { self } = getSeatPair(duel, seat);
  return slotIndex >= 0 && slotIndex < self.slots.length;
}

export function getAvailableSlotIndices(
  duel: DuelMatchState,
  seat: DuelSeat
): number[] {
  const { self } = getSeatPair(duel, seat);
  return self.slots.map((_, idx) => idx);
}

export function chooseAiClashCommit(
  _duelOrCtx: DuelMatchState | AiClashPublicContext,
  _seat: DuelSeat,
  _difficulty: AiDifficulty = "normal"
): { slotIndex: number; allIn: boolean } {
  return { slotIndex: 0, allIn: false };
}

export function commitClashMove(
  duel: DuelMatchState,
  seat: DuelSeat,
  slotIndex: number,
  allIn = false
): {
  ok: boolean;
  duel: DuelMatchState;
  readyToResolve: boolean;
  resolved?: boolean;
  error?: string;
} {
  let cur = duel;
  if (allIn && canArmCircuitFilter(cur, seat)) {
    const f = armCircuitFilter(cur, seat);
    if (f.ok) cur = f.duel;
  }
  if (slotIndex > 0 && canPullCircuitBolt(cur, seat)) {
    const d = drawCircuitBolt(cur, seat);
    if (d.ok) cur = d.duel;
  } else if (canBankCircuitVolley(cur, seat)) {
    const b = bankCircuitVolley(cur, seat);
    if (b.ok) cur = b.duel;
  }
  const readyToResolve =
    cur.seatA.roundStatus !== "pulling" &&
    cur.seatB.roundStatus !== "pulling";
  return { ok: true, duel: cur, readyToResolve, resolved: false };
}

export function applySimultaneousClash(
  duel: DuelMatchState,
  seatAMove: { slotIndex: number; allIn?: boolean },
  _seatBMove: { slotIndex: number; allIn?: boolean }
): { ok: boolean; duel: DuelMatchState; outcome?: ClashRoundOutcome; error?: string } {
  let cur = duel;
  if (seatAMove.allIn && canArmCircuitFilter(cur, "a")) {
    const f = armCircuitFilter(cur, "a");
    if (f.ok) cur = f.duel;
  }
  cur = finishAiCircuitVolley(cur, "a", "normal");
  cur = finishAiCircuitVolley(cur, "b", "normal");
  return resolveCircuitVolley(cur);
}
