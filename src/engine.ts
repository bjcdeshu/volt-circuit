import {
  BASE_CLOUD_RECIPES,
  CLOUD_EXHAUST_BONUS,
  MAX_CLASH_ROUNDS,
  MAX_FINAL_THUNDER,
  PILLAR_COUNTER_RING,
  PVP_SYMMETRIC_ANOMALY_IDS,
  STAGE_ANOMALIES,
  THUNDER_SCHEDULE,
  applySimultaneousClash,
  armCircuitFilter,
  bankCircuitVolley,
  buildAiClashContext,
  buildClashUnitSlots,
  canArmCircuitFilter,
  canBankCircuitVolley,
  canCommitSlot,
  canPullCircuitBolt,
  canReorderMatchSlots,
  chooseAiCircuitAction,
  chooseAiClashCommit,
  cloneClashMatch,
  commitClashMove,
  computePillarResonance,
  createCircuitMatch,
  createClashMatch,
  doesPillarCounter,
  drawCircuitBolt,
  finishAiCircuitVolley,
  getAnomalyRoundBonus,
  getAvailableSlotIndices,
  getCloudCounts,
  getCloudRecipeForRound,
  getCounteredPillar,
  getCounteringPillar,
  getIdealCircuitSlotOrder,
  getRoundBaseThunder,
  pickPvpAnomaly,
  reorderMatchSlots,
  resolveCircuitVolley,
  resolveClashRound,
  slotToWheelDef,
  stepAiCircuitTurn,
  toPublicClashFighterView,
  toPublicFighterView,
} from "./clash.ts";
import {
  ARCHETYPE_DEFS,
  ARCHETYPE_LIST,
  isValidArchetypeId,
  resolveWheelArchetypeId,
} from "./data/archetypes.ts";
import { BASE_WHEELS } from "./data/wheels.ts";
import { createRng } from "./rng.ts";
import type {
  ActionRecord,
  ArchetypeId,
  BuildPillarId,
  ChoicePreview,
  ClashRoundOutcome,
  CombatAction,
  DailyPulse,
  DailyWeather,
  DeathInfo,
  DuelMatchState,
  EventCard,
  GameMode,
  PveBossProfile,
  PvpFighter,
  RunState,
  Stats,
  SynergyTag,
  TurnResolution,
  UserProfile,
  WheelDef,
} from "./types.ts";

export {
  BASE_CLOUD_RECIPES,
  CLOUD_EXHAUST_BONUS,
  MAX_CLASH_ROUNDS,
  MAX_FINAL_THUNDER,
  PILLAR_COUNTER_RING,
  PVP_SYMMETRIC_ANOMALY_IDS,
  STAGE_ANOMALIES,
  THUNDER_SCHEDULE,
  applySimultaneousClash,
  armCircuitFilter,
  bankCircuitVolley,
  buildAiClashContext,
  buildClashUnitSlots,
  canArmCircuitFilter,
  canBankCircuitVolley,
  canCommitSlot,
  canPullCircuitBolt,
  canReorderMatchSlots,
  chooseAiCircuitAction,
  chooseAiClashCommit,
  cloneClashMatch,
  commitClashMove,
  computePillarResonance,
  createCircuitMatch,
  createClashMatch,
  doesPillarCounter,
  drawCircuitBolt,
  finishAiCircuitVolley,
  getAnomalyRoundBonus,
  getAvailableSlotIndices,
  getCloudCounts,
  getCloudRecipeForRound,
  getCounteredPillar,
  getCounteringPillar,
  getIdealCircuitSlotOrder,
  getRoundBaseThunder,
  pickPvpAnomaly,
  reorderMatchSlots,
  resolveCircuitVolley,
  resolveClashRound,
  slotToWheelDef,
  stepAiCircuitTurn,
  toPublicClashFighterView,
  toPublicFighterView,
};

export const STAGE_TARGETS = [300, 900, 2100, 4500] as const;

export const STAGE_NAMES = [
  "Lv.0 萌新入站",
  "Lv.1 初窥门径",
  "Lv.2 造轮熟手",
  "Lv.3 社区中坚",
  "T4 超频传说",
] as const;

export const TURNS_PER_STAGE = 4;
export const MAX_WHEELS = 4;
export const MIN_STARTER_SQUAD_SIZE = 3;

export const PVE_MAX_FINAL_MULT = 3.2;
export const PVP_MAX_FINAL_MULT = 2.6;
export const SHIELD_REVIVE_VALUE = 22;

const CN_TIERS = [
  "一",
  "二",
  "三",
  "四",
  "五",
  "六",
  "七",
  "八",
  "九",
  "十",
] as const;

export function getTurnsForStage(stage: number): number {
  if (stage <= 0) return 4;
  if (stage === 1) return 4;
  if (stage === 2) return 4;
  return 4;
}

export function getStageStatDrainScale(stage: number): number {
  if (stage <= 0) return 0.8;
  if (stage === 1) return 1.0;
  if (stage === 2) return 1.26;
  if (stage === 3) return 1.44;
  return Math.round((1.56 + (stage - 4) * 0.14) * 100) / 100;
}

export function getStageName(stage: number): string {
  if (stage <= 0) return STAGE_NAMES[0];
  if (stage <= 3) return STAGE_NAMES[stage]!;
  const tier = stage - 3;
  const label = CN_TIERS[tier - 1] ?? `${tier}`;
  return `T4 · 无尽超频${label}重`;
}

export function getStageTarget(stage: number, weather?: DailyWeather): number {
  const scale = weather?.targetScale ?? 1;
  if (stage < 4) {
    const idx = Math.max(0, Math.min(STAGE_TARGETS.length - 1, stage));
    return Math.max(1, Math.round(STAGE_TARGETS[idx]! * scale));
  }
  const endlessBase = 4500 + (stage - 3) * 1500;
  return Math.max(1, Math.round(endlessBase * scale));
}

export function clampStat(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getStarBonuses(starLevel?: 1 | 2 | 3): {
  star: 1 | 2 | 3;
  starDeltaBase: number;
  starMultAdd: number;
} {
  const star: 1 | 2 | 3 = starLevel === 3 ? 3 : starLevel === 2 ? 2 : 1;
  if (star === 2) return { star: 2, starDeltaBase: 8, starMultAdd: 0.06 };
  if (star === 3) return { star: 3, starDeltaBase: 16, starMultAdd: 0.12 };
  return { star: 1, starDeltaBase: 0, starMultAdd: 0 };
}

export function normalizeWheelBaseId(id: string): string {
  return id.replace(/[-_:]star\d+$/i, "").trim();
}

function getWheelArch(wheel: WheelDef): ArchetypeId | undefined {
  const raw = wheel.archetypeId ?? wheel.fellow?.archetypeId;
  return isValidArchetypeId(raw) ? raw : undefined;
}

function getWheelPillar(wheel: WheelDef): BuildPillarId {
  const archId = resolveWheelArchetypeId(wheel);
  return wheel.pillar ?? wheel.fellow?.pillar ?? ARCHETYPE_DEFS[archId].pillar;
}

export function findMergeSlotIndex(
  equipped: readonly WheelDef[],
  candidate: WheelDef
): number {
  const candBaseId = normalizeWheelBaseId(candidate.id);
  const candUsername = candidate.fellow?.username?.trim().toLowerCase() ?? "";
  const candArch = getWheelArch(candidate);

  for (let i = 0; i < equipped.length; i++) {
    const existing = equipped[i]!;
    if ((existing.starLevel ?? 1) >= 3) continue;
    if (normalizeWheelBaseId(existing.id) === candBaseId) {
      return i;
    }
    const existingUsername =
      existing.fellow?.username?.trim().toLowerCase() ?? "";
    if (candUsername && existingUsername && candUsername === existingUsername) {
      return i;
    }
    const existingArch = getWheelArch(existing);
    if (candArch && existingArch && candArch === existingArch) {
      return i;
    }
  }
  return -1;
}

export function upgradeWheelStar(
  wheel: WheelDef,
  mergedPartner?: WheelDef
): WheelDef {
  const currentStar: 1 | 2 | 3 =
    wheel.starLevel === 3 ? 3 : wheel.starLevel === 2 ? 2 : 1;
  if (currentStar >= 3) {
    return { ...wheel, starLevel: 3 };
  }
  const nextStar: 2 | 3 = currentStar === 1 ? 2 : 3;

  const existingPartners = [
    ...(wheel.swornPartners ?? wheel.fellow?.swornPartners ?? []),
  ];
  const partnerHandle = (
    mergedPartner?.fellow?.username ??
    mergedPartner?.author?.username ??
    ""
  )
    .trim()
    .replace(/^@+/, "");
  const ownerHandle = (wheel.fellow?.username ?? wheel.author?.username ?? "")
    .trim()
    .replace(/^@+/, "");

  if (
    partnerHandle &&
    partnerHandle.toLowerCase() !== ownerHandle.toLowerCase() &&
    !existingPartners.some(
      (p) => p.toLowerCase() === partnerHandle.toLowerCase()
    ) &&
    existingPartners.length < 2
  ) {
    existingPartners.push(partnerHandle);
  }

  const archId = resolveWheelArchetypeId(wheel);
  const arch = ARCHETYPE_DEFS[archId];
  const baseSkill =
    nextStar === 3 ? arch.star3Short : arch.star2Short || arch.shortSkill;

  return {
    ...wheel,
    starLevel: nextStar,
    tags: [...wheel.tags],
    shortSkill: baseSkill,
    desc: arch.desc,
    ...(existingPartners.length > 0 ? { swornPartners: existingPartners } : {}),
    ...(wheel.fellow
      ? {
          fellow: {
            ...wheel.fellow,
            shortSkill: baseSkill,
            ...(existingPartners.length > 0
              ? { swornPartners: existingPartners }
              : {}),
          },
        }
      : {}),
  };
}

// ============================================================================
// Guaranteed 3-Card Starter Circuit Builder
// ============================================================================

export function ensureMinimumStarterSquad(
  currentWheels: readonly WheelDef[],
  seed: string,
  wheelPool: readonly WheelDef[] = BASE_WHEELS,
  minCount = MIN_STARTER_SQUAD_SIZE
): WheelDef[] {
  const effectivePool =
    wheelPool.length >= minCount ? wheelPool : BASE_WHEELS;
  const rng = createRng(`${seed}:starter-circuit-topup`);
  const result: WheelDef[] = currentWheels
    .slice(0, MAX_WHEELS)
    .map((w) => ({ ...w, tags: [...w.tags] }));

  if (result.length >= minCount) {
    return result;
  }

  const isEligibleTopUp = (cand: WheelDef): boolean => {
    if (findMergeSlotIndex(result, cand) >= 0) return false;
    const candArch = resolveWheelArchetypeId(cand);
    const candBase = normalizeWheelBaseId(cand.id);
    return !result.some(
      (eq) =>
        normalizeWheelBaseId(eq.id) === candBase ||
        resolveWheelArchetypeId(eq) === candArch
    );
  };

  // Curate balanced 3-slot circuit roles: Left Multiplier/Feeder -> Mid Capacitor/Router -> Right Shield/Drama
  const rolePredicates: Array<(w: WheelDef) => boolean> = [
    (w) => {
      const a = resolveWheelArchetypeId(w);
      return (
        a === "arch_3am_warlord" ||
        a === "arch_wheel_forger" ||
        a === "arch_spoonfeed_guru" ||
        getWheelPillar(w) === "berserk"
      );
    },
    (w) => getWheelPillar(w) === "hoarder",
    (w) =>
      getWheelPillar(w) === "guardian" || getWheelPillar(w) === "drama",
  ];

  const commonsFirst = [
    ...rng.shuffle(effectivePool.filter((w) => w.rarity === "common")),
    ...rng.shuffle(effectivePool.filter((w) => w.rarity !== "common")),
  ];

  for (const pred of rolePredicates) {
    if (result.length >= minCount) break;
    if (result.some(pred)) continue;
    const match = commonsFirst.find((c) => isEligibleTopUp(c) && pred(c));
    if (match) {
      result.push({ ...match, tags: [...match.tags] });
    }
  }

  for (const cand of commonsFirst) {
    if (result.length >= minCount) break;
    if (isEligibleTopUp(cand)) {
      result.push({ ...cand, tags: [...cand.tags] });
    }
  }

  // Final safety fallback if custom tiny pool had duplicate archetypes
  for (const cand of BASE_WHEELS) {
    if (result.length >= minCount) break;
    if (isEligibleTopUp(cand)) {
      result.push({ ...cand, tags: [...cand.tags] });
    }
  }

  return result.slice(0, MAX_WHEELS);
}

// ============================================================================
// PvE 4-Boss Server-Rack Circuit Gauntlet + Endless Tribulation Bosses
// ============================================================================

function makeBossWheel(
  id: string,
  archId: ArchetypeId,
  name: string,
  handle: string,
  starLevel: 1 | 2 | 3 = 1,
  quote = "过得了我这关，再谈飞升！"
): WheelDef {
  const arch = ARCHETYPE_DEFS[archId];
  const shortSkill =
    starLevel === 3
      ? arch.star3Short
      : starLevel === 2
        ? arch.star2Short
        : arch.shortSkill;
  return {
    id,
    name,
    code: "#B055",
    rarity: starLevel >= 2 ? "legendary" : arch.defaultRarity,
    starLevel,
    tags: [...arch.tags],
    desc: arch.desc,
    shortSkill,
    quote,
    archetypeId: arch.id,
    pillar: arch.pillar,
    accessoryId: arch.defaultAccessory,
    fellow: {
      username: handle,
      displayName: name,
      trustLevel: 4,
      serialNo: "#B055",
      avatarSeed: `boss:${handle}:${archId}`,
      shortSkill,
      quote,
      archetypeId: arch.id,
      pillar: arch.pillar,
      accessoryId: arch.defaultAccessory,
    },
    evaluate: arch.evaluate,
  };
}

export function buildPveBossProfile(
  seed: string,
  stage: number,
  wheelPool: readonly WheelDef[] = BASE_WHEELS
): PveBossProfile {
  if (stage <= 0) {
    const hero = makeBossWheel(
      "boss-s0-hero",
      "arch_iced_americano",
      "复读水帖怪",
      "spam_repeater",
      1,
      "沙发！顶帖！抽两道劫雷就收工打卡！"
    );
    const fellow1 = makeBossWheel(
      "boss-s0-a1",
      "arch_melon_rep",
      "潜水围观号",
      "lurk_melon",
      1,
      "前排搬板凳看大佬引雷！"
    );
    const fighter: PvpFighter = {
      id: "boss-stage-0",
      username: "spam_repeater",
      displayName: "复读水帖怪",
      trustLevel: 1,
      avatarSeed: "boss:spam_repeater",
      taunt: "沙发！顶帖！这片沙盒劫云红雷稀少，有本事把我轰下线！",
      wheels: [hero, fellow1],
    };
    return {
      stage: 0,
      id: "boss-stage-0",
      name: "复读水帖怪",
      title: "新手沙盒 · 复读水帖怪",
      subtitle: "8 道心 · 2 槽电路 · 清朗劫云",
      taunt: fighter.taunt,
      difficulty: "rookie",
      anomalyId: "boss_repeater",
      hpOverride: 8,
      rewardRep: 300,
      fighter,
    };
  }

  if (stage === 1) {
    const hero = makeBossWheel(
      "boss-s1-hero",
      "arch_429_router",
      "白嫖伸手党",
      "freebie_seeker",
      1,
      "求源码！求喂饭！顺手切走你的雷池！"
    );
    const fellow1 = makeBossWheel(
      "boss-s1-a1",
      "arch_iced_americano",
      "催更夜猫子",
      "night_urger",
      1,
      "怎么还不更新？急用！"
    );
    const fellow2 = makeBossWheel(
      "boss-s1-a2",
      "arch_pantry_immortal",
      "潜水白嫖仙",
      "lurk_leech",
      1,
      "默默凝好护盾转身就收功！"
    );
    const fighter: PvpFighter = {
      id: "boss-stage-1",
      username: "freebie_seeker",
      displayName: "白嫖伸手党",
      trustLevel: 2,
      avatarSeed: "boss:freebie_seeker",
      taunt: "求源码！求喂饭！红雷净白再凝盾，看谁攒雷更快！",
      wheels: [hero, fellow1, fellow2],
    };
    return {
      stage: 1,
      id: "boss-stage-1",
      name: "白嫖伸手党",
      title: "Lv.1 守关者 · 白嫖伸手党",
      subtitle: "11 道心 · 3 槽电路 · 净流稳守",
      taunt: fighter.taunt,
      difficulty: "normal",
      anomalyId: "boss_counter",
      hpOverride: 11,
      rewardRep: 600,
      fighter,
    };
  }

  if (stage === 2) {
    const hero = makeBossWheel(
      "boss-s2-hero",
      "arch_3am_warlord",
      "429 熔断狂魔",
      "rate_limit_fiend",
      1,
      "红灯越亮并发越猛，小心你的雷池429泄压！"
    );
    const fellow1 = makeBossWheel(
      "boss-s2-a1",
      "arch_redlog_alchemist",
      "红温显卡精",
      "gpu_burner",
      1,
      "满屏红灯正好炼丹倍增！"
    );
    const fellow2 = makeBossWheel(
      "boss-s2-a2",
      "arch_edge_walker",
      "压线收功客",
      "edge_runner",
      1,
      "两盏红灯精准收功，一炮定乾坤！"
    );
    const fighter: PvpFighter = {
      id: "boss-stage-2",
      username: "rate_limit_fiend",
      displayName: "429 熔断狂魔",
      trustLevel: 3,
      avatarSeed: "boss:rate_limit_fiend",
      taunt: "429 高峰限流已拉响——敢不敢顶着两盏红灯跟我赌下一抽？",
      wheels: [hero, fellow1, fellow2],
    };
    return {
      stage: 2,
      id: "boss-stage-2",
      name: "429 熔断狂魔",
      title: "Lv.2 守关者 · 429 熔断狂魔",
      subtitle: "13 道心 · 3 槽电路 · 红温炼雷",
      taunt: fighter.taunt,
      difficulty: "veteran",
      anomalyId: "boss_429_allin",
      hpOverride: 13,
      rewardRep: 1200,
      fighter,
    };
  }

  if (stage === 3) {
    const hero = makeBossWheel(
      "boss-s3-hero",
      "arch_spoonfeed_guru",
      "T4 终审主控",
      "sandbox_inquisitor",
      1,
      "终审机房零容忍，开幕白雷验你成色！"
    );
    const fellow1 = makeBossWheel(
      "boss-s3-a1",
      "arch_429_router",
      "铁面切流卫",
      "gate_router",
      1,
      "首红净白，顺手削平你的雷池！"
    );
    const fellow2 = makeBossWheel(
      "boss-s3-a2",
      "arch_vibe_allin",
      "压测并发机",
      "stress_cannon",
      1,
      "全负荷压测，带灯并发倍增！"
    );
    const fellow3 = makeBossWheel(
      "boss-s3-a3",
      "arch_sandbox_pass",
      "终审绿盾官",
      "audit_hammer",
      1,
      "绿盾护体，收功化雷轰穿全场！"
    );
    const fighter: PvpFighter = {
      id: "boss-stage-3",
      username: "sandbox_inquisitor",
      displayName: "T4 终审主控",
      trustLevel: 4,
      avatarSeed: "boss:sandbox_inquisitor",
      taunt: "终审天劫大阵已开——拼过本座四槽电路，便准你突破 T4 超频！",
      wheels: [hero, fellow1, fellow2, fellow3],
    };
    return {
      stage: 3,
      id: "boss-stage-3",
      name: "T4 终审主控",
      title: "渡劫终审真君 · T4 终审主控",
      subtitle: "15 道心 · 4 槽电路 · 满压劫云",
      taunt: fighter.taunt,
      difficulty: "master",
      anomalyId: "boss_judge",
      hpOverride: 15,
      rewardRep: 2400,
      fighter,
    };
  }

  // Endless Mode (stage >= 4): Escalating Community Legend Tribulation Bosses!
  const tier = stage - 3;
  const rng = createRng(`${seed}:endless-boss:${stage}`);
  const star: 1 | 2 | 3 = tier >= 3 ? 3 : 2;
  const bossHp = Math.min(32, 18 + tier * 3);
  const shuffledArchs = rng.shuffle(ARCHETYPE_LIST);
  const heroArch = shuffledArchs[0]!.id;

  const poolCandidates = wheelPool.length >= 4 ? rng.shuffle(wheelPool) : [];
  const bossWheels: WheelDef[] = [
    makeBossWheel(
      `boss-endless-${stage}-hero`,
      heroArch,
      `天劫${CN_TIERS[tier - 1] ?? tier}重剑仙`,
      `tribulation_lord_${tier}`,
      star,
      `踏入天劫${CN_TIERS[tier - 1] ?? tier}重，且接满编串联重雷！`
    ),
  ];

  for (let i = 1; i <= 3; i++) {
    const pickedFromPool = poolCandidates[i];
    if (pickedFromPool) {
      let upgraded: WheelDef = { ...pickedFromPool, starLevel: 1 };
      upgraded = upgradeWheelStar(upgraded);
      if (star === 3) upgraded = upgradeWheelStar(upgraded);
      bossWheels.push(upgraded);
    } else {
      const aId = shuffledArchs[i % shuffledArchs.length]!.id;
      bossWheels.push(
        makeBossWheel(
          `boss-endless-${stage}-a${i}`,
          aId,
          ARCHETYPE_DEFS[aId].title,
          `legend_guard_${i}`,
          star
        )
      );
    }
  }

  const stageLabel = getStageName(stage);
  const fighter: PvpFighter = {
    id: `boss-endless-${stage}`,
    username: `tribulation_lord_${tier}`,
    displayName: `${stageLabel}镇守仙`,
    trustLevel: 4,
    avatarSeed: `boss:endless:${seed}:${stage}`,
    taunt: `欢迎踏入${stageLabel}！满编 ★${star} 四槽大阵在此恭候！`,
    wheels: bossWheels,
  };

  return {
    stage,
    id: fighter.id,
    name: fighter.displayName,
    title: `${stageLabel} · 镇界真仙`,
    subtitle: `${bossHp} 道心 · 4 槽 ★${star} · 天劫雷池`,
    taunt: fighter.taunt,
    difficulty: "master",
    anomalyId: "surge_open",
    hpOverride: bossHp,
    rewardRep: 1500 + (tier - 1) * 300,
    fighter,
  };
}

function makePlayerCombatFighter(
  user: UserProfile,
  wheels: readonly WheelDef[]
): PvpFighter {
  return {
    id: user.id || `pve-${user.username}`,
    username: user.username || "daoist",
    displayName: user.name || user.username || "本命道友",
    trustLevel: user.trustLevel,
    avatarSeed: `player:${user.username}`,
    avatarUrl: user.avatarUrl,
    taunt: "四槽引雷，何惜一战！",
    wheels: wheels
      .slice(0, MAX_WHEELS)
      .map((w) => ({ ...w, tags: [...w.tags] })),
  };
}

// Permutation-invariant maxHp calculation so reordering slots NEVER alters 道心!
function computePlayerStageMaxHp(
  mode: GameMode,
  user: UserProfile,
  wheels: readonly WheelDef[]
): number {
  const hasPantry = wheels.some(
    (w) => resolveWheelArchetypeId(w) === "arch_pantry_immortal"
  );
  const baseHp = hasPantry
    ? ARCHETYPE_DEFS.arch_pantry_immortal.maxHp
    : ARCHETYPE_DEFS.arch_3am_warlord.maxHp;
  const starHpBonus = wheels.some((w) => (w.starLevel ?? 1) >= 3) ? 2 : 0;
  const resonance = computePillarResonance(wheels);
  const freeHpBonus = mode === "free" && user.trustLevel >= 3 ? 1 : 0;
  return baseHp + starHpBonus + resonance.bonusMaxHp + freeHpBonus;
}

function startStageDuel(
  seed: string,
  stage: number,
  mode: GameMode,
  user: UserProfile,
  wheels: readonly WheelDef[],
  wheelPool: readonly WheelDef[]
): { boss: PveBossProfile; duel: DuelMatchState } {
  const boss = buildPveBossProfile(seed, stage, wheelPool);
  const playerFighter = makePlayerCombatFighter(user, wheels);
  const playerMaxHp = computePlayerStageMaxHp(mode, user, wheels);

  let duel = createClashMatch({
    seed: `${seed}:pve-circuit:s${stage}`,
    seatAFighter: playerFighter,
    seatBFighter: boss.fighter,
    anomalyId: boss.anomalyId ?? "clear_rack",
    seatAHpOverride: playerMaxHp,
    seatBHpOverride: boss.hpOverride,
  });

  // Boss optimizes its initial circuit layout on stage start (normal+ difficulties)
  if (boss.difficulty !== "afk" && boss.difficulty !== "rookie") {
    const idealOrder = getIdealCircuitSlotOrder(duel.seatB.slots);
    const reordered = reorderMatchSlots(duel, "b", idealOrder);
    if (reordered.ok) {
      duel = reordered.duel;
    }
  }

  return { boss, duel };
}

function syncStatsFromDuel(duel: DuelMatchState): Stats {
  const ratio =
    duel.seatA.maxHp > 0
      ? Math.max(0, Math.min(1, duel.seatA.hp / duel.seatA.maxHp))
      : 0;
  const hpPct = clampStat(Math.round(ratio * 100));
  const lampSafetyPct = clampStat(
    Math.round(((3 - Math.min(3, duel.seatA.lamps)) / 3) * 100)
  );
  return {
    energy: hpPct,
    sanity: lampSafetyPct,
    quota: duel.seatA.allInUsed ? hpPct : 100,
  };
}

function drawDraftOptions(
  seed: string,
  stage: number,
  equippedWheels: readonly WheelDef[],
  wheelPool: readonly WheelDef[]
): WheelDef[] {
  const sourcePool = wheelPool.length > 0 ? wheelPool : BASE_WHEELS;
  const rng = createRng(`${seed}:draft:s${stage}:${equippedWheels.length}`);

  const eligible = sourcePool.filter((cand) => {
    const mergeIdx = findMergeSlotIndex(equippedWheels, cand);
    if (mergeIdx >= 0) return true;
    const baseId = normalizeWheelBaseId(cand.id);
    return !equippedWheels.some((eq) => normalizeWheelBaseId(eq.id) === baseId);
  });

  const pool = eligible.length >= 3 ? eligible : [...sourcePool];
  const shuffled = rng.shuffle(pool);
  const picked: WheelDef[] = [];
  const usedBaseIds = new Set<string>();

  const tryPush = (w: WheelDef | undefined) => {
    if (!w || picked.length >= 3) return;
    const bid = normalizeWheelBaseId(w.id);
    if (usedBaseIds.has(bid)) return;
    usedBaseIds.add(bid);
    picked.push({ ...w, tags: [...w.tags] });
  };

  // 1) Guarantee >= 1 community / phantom Fellow when available
  const phantoms = shuffled.filter(
    (w) => w.rarity === "phantom" || Boolean(w.fellow?.isPlayerCast)
  );
  if (phantoms.length > 0) {
    tryPush(phantoms[0]);
  }

  // 2) Favor a Sworn-Brother merge candidate ~65% of the time!
  const mergeable = shuffled.filter(
    (w) => findMergeSlotIndex(equippedWheels, w) >= 0
  );
  if (mergeable.length > 0 && rng.next() < 0.65) {
    tryPush(mergeable[0]);
  }

  // 3) Fill remaining up to 3 distinct cards
  for (const w of shuffled) {
    if (picked.length >= 3) break;
    tryPush(w);
  }

  return rng.shuffle(picked);
}

const runWheelPoolRegistry = new Map<string, readonly WheelDef[]>();

export interface CreateRunOptions {
  seed: string;
  mode?: GameMode;
  user?: UserProfile;
  pulse?: DailyPulse;
  cardPool?: readonly EventCard[];
  wheelPool?: readonly WheelDef[];
  starterWheels?: readonly WheelDef[];
}

export interface ReplayRunOptions extends CreateRunOptions {
  actions?: readonly ActionRecord[];
  history?: readonly ActionRecord[];
}

const DEFAULT_USER_PROFILE: UserProfile = {
  id: "guest-ascender",
  username: "ascender",
  name: "渡劫道友",
  initials: "渡",
  trustLevel: 1,
  avatarUrl: null,
  isGuest: true,
};

const DEFAULT_DAILY_PULSE: DailyPulse = {
  seed: "lv4-default-pulse",
  dailyCards: [],
  weather: {
    id: "clear_rack",
    date: "2026-11-15",
    title: "标准机房",
    subtitle: "全绿在线 · 标准雷云",
    desc: "标准机房渡劫环境，凭四槽串联电路与收功博弈定胜负。",
  },
};

export function createRun(optsOrSeed: CreateRunOptions | string): RunState {
  const opts: CreateRunOptions =
    typeof optsOrSeed === "string" ? { seed: optsOrSeed } : optsOrSeed;
  const seed = String(opts.seed || "lv4-run-v3");
  const mode: GameMode = opts.mode ?? "free";
  const user: UserProfile = opts.user ?? DEFAULT_USER_PROFILE;
  const pulse: DailyPulse = opts.pulse ?? DEFAULT_DAILY_PULSE;
  const wheelPool = opts.wheelPool;
  const effectivePool =
    wheelPool && wheelPool.length > 0 ? wheelPool : BASE_WHEELS;
  runWheelPoolRegistry.set(seed, effectivePool);

  // Guaranteed >= 3 independent Holo cards on Stage 0 even if starterWheels was empty or merged to 1-2 cards!
  const rawStarter =
    opts.starterWheels && opts.starterWheels.length > 0
      ? opts.starterWheels.slice(0, MAX_WHEELS)
      : [];
  let initialWheels = ensureMinimumStarterSquad(
    rawStarter,
    seed,
    effectivePool,
    MIN_STARTER_SQUAD_SIZE
  );

  // When auto-generating a fresh squad (no explicit >=3 starterWheels order), place left->right naturally
  if (rawStarter.length === 0 && initialWheels.length > 1) {
    const tempSlots = buildClashUnitSlots(initialWheels);
    const ideal = getIdealCircuitSlotOrder(tempSlots);
    initialWheels = ideal.map((idx) => initialWheels[idx]!);
  }

  const { boss, duel } = startStageDuel(
    seed,
    0,
    mode,
    user,
    initialWheels,
    effectivePool
  );

  return {
    seed,
    mode,
    user,
    weather: pulse.weather,
    stage: 0,
    turnInStage: 1,
    stageMaxTurns: MAX_CLASH_ROUNDS,
    turnsInStage: 1,
    totalTurn: 1,
    stats: syncStatsFromDuel(duel),
    reputation: 0,
    stageTarget: getStageTarget(0, pulse.weather),
    wheels: initialWheels,
    usedShieldWheelIds: [],
    ascendedEver: false,
    endlessMode: false,
    endlessStagesCleared: 0,
    duel,
    boss,
    currentCard: null,
    usedCardIds: [],
    phase: "playing",
    draftOptions: [],
    death: null,
    history: [],
    streakSide: { side: null, count: 0 },
    lastResolution: null,
  };
}

function finalizeDuelOutcomeIfFinished(
  state: RunState,
  duel: DuelMatchState,
  wheelPool: readonly WheelDef[]
): RunState {
  const nextStats = syncStatsFromDuel(duel);
  const turnInStage = Math.max(1, duel.roundNumber);
  const totalTurn = Math.max(state.totalTurn, turnInStage);

  if (duel.phase !== "finished") {
    return {
      ...state,
      duel,
      stats: nextStats,
      turnInStage: duel.roundNumber,
      turnsInStage: duel.roundNumber,
      totalTurn,
    };
  }

  const boss =
    state.boss ?? buildPveBossProfile(state.seed, state.stage, wheelPool);

  if (duel.winner === "a") {
    const hpBonus = duel.seatA.hp * 45;
    const speedBonus = Math.max(
      0,
      (MAX_CLASH_ROUNDS + 1 - duel.roundNumber) * 60
    );
    const gainedRep = boss.rewardRep + hpBonus + speedBonus;
    const nextRep = state.reputation + gainedRep;

    const syncedWheels = state.wheels.map((w, idx) => {
      const combatWheel = duel.seatA.fighter.wheels[idx];
      return combatWheel
        ? { ...w, assistCount: combatWheel.assistCount ?? w.assistCount }
        : w;
    });

    const isLv4Ascension = state.stage === 3 && !state.endlessMode;
    const lastRes: TurnResolution = {
      cardId: boss.id,
      side: "left",
      outcomeText: `成功引雷轰破【${boss.name}】，斩获 +${gainedRep} 渡劫声望！`,
      statsBefore: state.stats,
      statsAfter: nextStats,
      baseAdded: boss.rewardRep,
      finalMult: 1,
      repGained: gainedRep,
      resonanceBonus: null,
      steps: [],
      died: null,
      stageCleared: true,
      ascendedLv4: isLv4Ascension,
    };

    if (isLv4Ascension) {
      return {
        ...state,
        duel,
        wheels: syncedWheels,
        stats: { energy: 100, sanity: 100, quota: 100 },
        reputation: nextRep,
        ascendedEver: true,
        phase: "victory",
        draftOptions: [],
        turnInStage,
        turnsInStage: turnInStage,
        totalTurn,
        lastResolution: lastRes,
      };
    }

    const options = drawDraftOptions(
      state.seed,
      state.stage,
      syncedWheels,
      wheelPool
    );

    return {
      ...state,
      duel,
      wheels: syncedWheels,
      stats: nextStats,
      reputation: nextRep,
      endlessStagesCleared: state.endlessMode
        ? (state.endlessStagesCleared ?? 0) + 1
        : state.endlessStagesCleared,
      phase: "drafting",
      draftOptions: options,
      turnInStage,
      turnsInStage: turnInStage,
      totalTurn,
      lastResolution: lastRes,
    };
  }

  const deathInfo: DeathInfo = {
    stat: "energy",
    turn: turnInStage,
    stage: state.stage,
    title: `道心破碎 · 惜败于【${boss.name}】`,
    epitaph: `在第 ${duel.roundNumber} 幕齐射被 @${boss.fighter.username} 劫雷击碎道心，止步 ${getStageName(state.stage)}。`,
  };

  return {
    ...state,
    duel,
    stats: { energy: 0, sanity: 0, quota: 0 },
    phase: "gameover",
    death: deathInfo,
    turnInStage,
    turnsInStage: turnInStage,
    totalTurn,
    lastResolution: {
      cardId: boss.id,
      side: "right",
      outcomeText: deathInfo.epitaph,
      statsBefore: state.stats,
      statsAfter: { energy: 0, sanity: 0, quota: 0 },
      baseAdded: 0,
      finalMult: 1,
      repGained: 0,
      resonanceBonus: null,
      steps: [],
      died: deathInfo,
      stageCleared: false,
      ascendedLv4: false,
    },
  };
}

// ============================================================================
// Interactive v3.0 PvE Circuit Actions
// ============================================================================

export function applyPvECircuitFilter(
  state: RunState,
  opts?: { recordHistory?: boolean }
): RunState {
  if (
    state.phase !== "playing" ||
    !state.duel ||
    state.duel.phase !== "playing"
  ) {
    return state;
  }
  const armed = armCircuitFilter(state.duel, "a");
  if (!armed.ok) return state;

  const nextHistory: ActionRecord[] =
    opts?.recordHistory === false
      ? [...state.history]
      : [...state.history, { type: "circuit_filter" }];

  return {
    ...state,
    duel: armed.duel,
    stats: syncStatsFromDuel(armed.duel),
    history: nextHistory,
  };
}

export function applyPvECircuitDraw(
  state: RunState,
  opts?: {
    wheelPool?: readonly WheelDef[];
    recordHistory?: boolean;
  }
): RunState {
  if (
    state.phase !== "playing" ||
    !state.duel ||
    state.duel.phase !== "playing"
  ) {
    return state;
  }
  const pulled = drawCircuitBolt(state.duel, "a");
  if (!pulled.ok) return state;

  const wheelPool =
    opts?.wheelPool ?? runWheelPoolRegistry.get(state.seed) ?? BASE_WHEELS;
  const difficulty = state.boss?.difficulty ?? "normal";

  let nextDuel = pulled.duel;

  // Step Boss by 1 pull/bank alongside player; if player finished round (overloaded or cloud exhausted), finish Boss & resolve volley!
  if (nextDuel.seatA.roundStatus !== "pulling") {
    nextDuel = finishAiCircuitVolley(nextDuel, "b", difficulty);
    const resolved = resolveCircuitVolley(nextDuel);
    if (resolved.ok) {
      nextDuel = resolved.duel;
    }
  } else if (nextDuel.seatB.roundStatus === "pulling") {
    nextDuel = stepAiCircuitTurn(nextDuel, "b", difficulty);
  }

  const nextHistory: ActionRecord[] =
    opts?.recordHistory === false
      ? [...state.history]
      : [...state.history, { type: "circuit_draw" }];

  return finalizeDuelOutcomeIfFinished(
    {
      ...state,
      history: nextHistory,
      totalTurn: state.totalTurn + 1,
    },
    nextDuel,
    wheelPool
  );
}

export function applyPvECircuitBank(
  state: RunState,
  opts?: {
    wheelPool?: readonly WheelDef[];
    recordHistory?: boolean;
  }
): RunState {
  if (
    state.phase !== "playing" ||
    !state.duel ||
    state.duel.phase !== "playing"
  ) {
    return state;
  }
  const banked = bankCircuitVolley(state.duel, "a");
  if (!banked.ok) return state;

  const wheelPool =
    opts?.wheelPool ?? runWheelPoolRegistry.get(state.seed) ?? BASE_WHEELS;
  const difficulty = state.boss?.difficulty ?? "normal";

  let nextDuel = finishAiCircuitVolley(banked.duel, "b", difficulty);
  const resolved = resolveCircuitVolley(nextDuel);
  if (resolved.ok) {
    nextDuel = resolved.duel;
  }

  const nextHistory: ActionRecord[] =
    opts?.recordHistory === false
      ? [...state.history]
      : [...state.history, { type: "circuit_bank" }];

  return finalizeDuelOutcomeIfFinished(
    {
      ...state,
      history: nextHistory,
      totalTurn: state.totalTurn + 1,
    },
    nextDuel,
    wheelPool
  );
}

export function applyPvECircuitReorder(
  state: RunState,
  order: readonly number[],
  opts?: { recordHistory?: boolean }
): RunState {
  if (
    state.phase !== "playing" ||
    !state.duel ||
    !canReorderMatchSlots(state.duel, "a")
  ) {
    return state;
  }
  const reordered = reorderMatchSlots(state.duel, "a", order);
  if (!reordered.ok) return state;

  const nextWheels =
    order.length === state.wheels.length
      ? order.map((idx) => ({
          ...state.wheels[idx]!,
          tags: [...state.wheels[idx]!.tags],
        }))
      : state.wheels;

  const nextHistory: ActionRecord[] =
    opts?.recordHistory === false
      ? [...state.history]
      : [...state.history, { type: "circuit_reorder", order: [...order] }];

  return {
    ...state,
    wheels: nextWheels,
    duel: reordered.duel,
    stats: syncStatsFromDuel(reordered.duel),
    history: nextHistory,
  };
}

// Legacy compatibility wrapper for callers migrating from v2.x
export function applyPvEClashCommit(
  state: RunState,
  slotIndex: number,
  allIn = false,
  opts?: {
    wheelPool?: readonly WheelDef[];
    recordHistory?: boolean;
  }
): RunState {
  if (state.phase !== "playing" || !state.duel) return state;
  let cur = state;
  if (allIn && canArmCircuitFilter(cur.duel, "a")) {
    cur = applyPvECircuitFilter(cur, { recordHistory: opts?.recordHistory });
  }
  if (slotIndex > 0 && canPullCircuitBolt(cur.duel, "a")) {
    return applyPvECircuitDraw(cur, opts);
  }
  return applyPvECircuitBank(cur, opts);
}

export function applyPvECombatAction(
  state: RunState,
  action: CombatAction,
  opts?: {
    wheelPool?: readonly WheelDef[];
    recordHistory?: boolean;
  }
): RunState {
  if (action.type === "end_turn") {
    return applyPvECircuitBank(state, opts);
  }
  return applyPvECircuitDraw(state, opts);
}

export function applyDraft(
  state: RunState,
  pickIndex: number,
  replaceSlot?: number,
  _cardPool?: readonly EventCard[],
  wheelPool?: readonly WheelDef[]
): RunState {
  if (state.phase !== "drafting") {
    return state;
  }

  const resolvedWheelPool =
    wheelPool ?? runWheelPoolRegistry.get(state.seed) ?? BASE_WHEELS;
  let nextWheels = state.wheels.map((w) => ({ ...w, tags: [...w.tags] }));
  let skipRepBonus = 0;

  if (pickIndex === -1) {
    skipRepBonus = 180;
  } else {
    const chosen = state.draftOptions[pickIndex];
    if (chosen) {
      const mergeIdx = findMergeSlotIndex(nextWheels, chosen);
      if (mergeIdx >= 0) {
        nextWheels[mergeIdx] = upgradeWheelStar(nextWheels[mergeIdx]!, chosen);
      } else if (nextWheels.length < MAX_WHEELS) {
        const added: WheelDef = { ...chosen, tags: [...chosen.tags] };
        nextWheels.push(added);
        // Full 4/4 Squad Sworn-Brother Resonance: completing a 4-man circuit tempers your lead card to ★2!
        if (
          nextWheels.length === MAX_WHEELS &&
          nextWheels.every((w) => (w.starLevel ?? 1) < 2)
        ) {
          nextWheels[0] = upgradeWheelStar(nextWheels[0]!, added);
        }
      } else {
        const slot =
          typeof replaceSlot === "number" &&
          replaceSlot >= 0 &&
          replaceSlot < MAX_WHEELS
            ? replaceSlot
            : nextWheels.length - 1;
        nextWheels[slot] = { ...chosen, tags: [...chosen.tags] };
      }
    }
  }

  const nextStage = state.stage + 1;
  const { boss, duel } = startStageDuel(
    state.seed,
    nextStage,
    state.mode,
    state.user,
    nextWheels,
    resolvedWheelPool
  );

  const nextHistory: ActionRecord[] = [
    ...state.history,
    {
      type: "draft",
      pickIndex,
      ...(typeof replaceSlot === "number" ? { replaceSlot } : {}),
    },
  ];

  return {
    ...state,
    stage: nextStage,
    turnInStage: 1,
    turnsInStage: 1,
    reputation: state.reputation + skipRepBonus,
    stageTarget: getStageTarget(nextStage, state.weather),
    wheels: nextWheels,
    boss,
    duel,
    stats: syncStatsFromDuel(duel),
    phase: "playing",
    draftOptions: [],
    history: nextHistory,
  };
}

export function reorderWheels(
  state: RunState,
  fromIndex: number,
  toIndex: number,
  recordAction = true
): RunState {
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= state.wheels.length ||
    toIndex >= state.wheels.length ||
    fromIndex === toIndex
  ) {
    return state;
  }

  // During active combat, slot reordering is ONLY legal before pulling in the current round (0 pulls)!
  if (
    state.phase === "playing" &&
    state.duel &&
    !canReorderMatchSlots(state.duel, "a")
  ) {
    return state;
  }

  const nextWheels = [...state.wheels];
  const [moved] = nextWheels.splice(fromIndex, 1);
  nextWheels.splice(toIndex, 0, moved!);

  const nextHistory: ActionRecord[] = recordAction
    ? [...state.history, { type: "reorder", fromIndex, toIndex }]
    : [...state.history];

  let nextDuel = state.duel;
  if (
    state.phase === "playing" &&
    state.duel &&
    canReorderMatchSlots(state.duel, "a")
  ) {
    const reordered = reorderMatchSlots(state.duel, "a", fromIndex, toIndex);
    if (reordered.ok) {
      nextDuel = reordered.duel;
    }
  }

  return {
    ...state,
    wheels: nextWheels,
    duel: nextDuel,
    stats: nextDuel ? syncStatsFromDuel(nextDuel) : state.stats,
    history: nextHistory,
  };
}

export function enterEndlessTribulation(
  state: RunState,
  _cardPool?: readonly EventCard[],
  wheelPool?: readonly WheelDef[]
): RunState {
  if (state.phase !== "victory") {
    return state;
  }
  const resolvedWheelPool =
    wheelPool ?? runWheelPoolRegistry.get(state.seed) ?? BASE_WHEELS;
  const nextStage = Math.max(4, state.stage + 1);
  const { boss, duel } = startStageDuel(
    state.seed,
    nextStage,
    state.mode,
    state.user,
    state.wheels,
    resolvedWheelPool
  );

  return {
    ...state,
    stage: nextStage,
    turnInStage: 1,
    turnsInStage: 1,
    stageTarget: getStageTarget(nextStage, state.weather),
    ascendedEver: true,
    endlessMode: true,
    boss,
    duel,
    stats: syncStatsFromDuel(duel),
    phase: "playing",
    draftOptions: [],
    history: [...state.history, { type: "enter_endless" }],
  };
}

export function applyChoice(
  state: RunState,
  side: "left" | "right",
  _cardPool?: readonly EventCard[],
  wheelPool?: readonly WheelDef[]
): RunState {
  if (state.phase !== "playing" || !state.duel) return state;
  if (side === "left") {
    const dec = chooseAiCircuitAction(state.duel, "a", "master");
    if (dec.action === "reorder") {
      const r = applyPvECircuitReorder(state, dec.order);
      return applyPvECircuitDraw(r, { wheelPool });
    }
    if (dec.action === "filter") {
      const f = applyPvECircuitFilter(state);
      return applyPvECircuitDraw(f, { wheelPool });
    }
    if (dec.action === "draw") {
      return applyPvECircuitDraw(state, { wheelPool });
    }
    return applyPvECircuitBank(state, { wheelPool });
  }
  return applyPvECircuitBank(state, { wheelPool });
}

export function previewChoice(
  state: RunState,
  side: "left" | "right"
): ChoicePreview {
  return {
    side,
    label: side === "left" ? "继续引雷" : "主动收功",
    impactDots: { energy: 0, sanity: 0, quota: 0 },
    triggeredSlotIndices: [],
    slotPreviews: state.wheels.map((w, slotIndex) => ({
      slotIndex,
      wheelName: w.name,
      badge: `${slotIndex + 1}号槽`,
    })),
  };
}

export function computeResonance(
  wheels: readonly WheelDef[],
  extraTags: readonly SynergyTag[] = []
): { tag: SynergyTag; count: number; mult: number } | null {
  const counts = new Map<SynergyTag, number>();
  for (const w of wheels) {
    for (const t of new Set(w.tags)) {
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  for (const t of new Set(extraTags)) {
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  let bestTag: SynergyTag | null = null;
  let bestCount = 0;
  for (const [tag, count] of counts.entries()) {
    if (count >= 2 && count > bestCount) {
      bestTag = tag;
      bestCount = count;
    }
  }
  if (!bestTag) return null;
  const mult = bestCount >= 4 ? 1.38 : bestCount === 3 ? 1.24 : 1.12;
  return { tag: bestTag, count: bestCount, mult };
}

export function getLatestClashOutcome(
  state: RunState
): ClashRoundOutcome | null {
  return state.duel?.lastOutcome ?? null;
}

export function replayRun(opts: ReplayRunOptions): RunState {
  let state = createRun(opts);
  const actions = opts.actions ?? opts.history ?? [];
  for (const act of actions) {
    if (act.type === "circuit_draw") {
      state = applyPvECircuitDraw(state, { wheelPool: opts.wheelPool });
    } else if (act.type === "circuit_bank") {
      state = applyPvECircuitBank(state, { wheelPool: opts.wheelPool });
    } else if (act.type === "circuit_filter") {
      state = applyPvECircuitFilter(state);
    } else if (act.type === "circuit_reorder") {
      state = applyPvECircuitReorder(state, act.order);
    } else if (act.type === "clash_commit") {
      state = applyPvEClashCommit(state, act.slotIndex, Boolean(act.allIn), {
        wheelPool: opts.wheelPool,
      });
    } else if (act.type === "draft") {
      state = applyDraft(
        state,
        act.pickIndex,
        act.replaceSlot,
        opts.cardPool,
        opts.wheelPool
      );
    } else if (act.type === "reorder") {
      state = reorderWheels(state, act.fromIndex, act.toIndex, true);
    } else if (act.type === "enter_endless") {
      state = enterEndlessTribulation(state, opts.cardPool, opts.wheelPool);
    } else if (act.type === "choice") {
      state = applyChoice(state, act.side, opts.cardPool, opts.wheelPool);
    } else if (act.type === "combat") {
      state = applyPvECombatAction(state, act.action, {
        wheelPool: opts.wheelPool,
      });
    }
  }
  return state;
}
