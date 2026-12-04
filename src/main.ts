import "./style.css";
import "./holo.css";
import {
  buildClashSlotHoloCardElement,
  buildHoloCardElement as buildArtHoloCardElement,
  createHoloCardBackElement,
  createTarotIllustration,
  type HoloCardBuildOptions,
} from "./art";
import { createAudioEngine } from "./audio";
import {
  PILLAR_LITH_COLORS,
  PILLAR_SEAL_CHARS,
  createBaguaArenaSvg,
  createCinnabarSealSvg,
  createDaoHeartBarElement,
  createUiIconSvg,
  paintXianxiaTableBackdrop,
  type SealVariant,
} from "./talisman-art";
import {
  ARCHETYPE_DEFS,
  ARCHETYPE_LIST,
  BUILD_PILLARS,
  BUILD_PILLAR_MAP,
  MEME_CLOSERS,
  MEME_OPENERS,
  PERSONA_ACCESSORIES,
  PERSONA_FOILS,
  buildDefaultPlayerTrueCard,
  composeMemeQuote,
  isValidAccessoryId,
  isValidArchetypeId,
  isValidFoilTint,
} from "./data/archetypes";
import { BASE_CARDS } from "./data/cards";
import {
  DEFAULT_PHANTOM_WHEELS,
  DEFAULT_TOMBSTONE_CARDS,
  DEFAULT_WORKSHOP_SUBMISSIONS,
  buildDefaultTrueCard,
  buildLeaderboard,
  buildRoomRival,
  createWorkshopCard,
  formatBattleReport,
  getDailyPulses,
  getLivePlazaFeed,
  getPvpRivals,
  getTodayPulse,
  getTradeOffers,
  hydratePhantomWheel,
  mintRunArtifact,
  rollBoosterPack,
  serializePhantomWheel,
  trueCardToWheel,
  type SerializedPhantomWheel,
} from "./data/live-community";
import { BASE_WHEELS, TAG_META } from "./data/wheels";
import {
  CLOUD_EXHAUST_BONUS,
  MAX_CLASH_ROUNDS,
  MAX_WHEELS,
  MIN_STARTER_SQUAD_SIZE,
  applyDraft,
  applyPvECircuitBank,
  applyPvECircuitDraw,
  applyPvECircuitFilter,
  applyPvECircuitReorder,
  canArmCircuitFilter,
  canBankCircuitVolley,
  canPullCircuitBolt,
  canReorderMatchSlots,
  createRun,
  drawCircuitBolt,
  enterEndlessTribulation,
  ensureMinimumStarterSquad,
  findMergeSlotIndex,
  getCloudRecipeForRound,
  getStageName,
  slotToWheelDef,
  toPublicFighterView,
  upgradeWheelStar,
} from "./engine";
import { getTabSessionId, initHost } from "./host";
import {
  LIVE_EMOTES,
  deserializeFighter,
  getEmoteDef,
  serializeFighter,
  type DuelRoomViewState,
  type PublicFighterCombatView,
  type PvpLeaderboardEntry,
  type SerializedFighterSnapshot,
  type ServerDuelMessage,
} from "./multiplayer-protocol";
import {
  buildOfflinePvpLeaderboard,
  createNetClient,
  type LiveConnectionPhase,
  type LiveDuelConnection,
  type NetClient,
} from "./net";
import {
  mountPack3DStage,
  type HoloTiltHandle,
  type Pack3DController,
  type PackVisualTier,
} from "./pack3d";
import {
  applyOfflinePvpBank,
  applyOfflinePvpDraw,
  applyOfflinePvpFilter,
  canReorderPvpMatch,
  createPvpMatch,
  formatPvpReport,
  reorderPvpPlayerWheels,
} from "./pvp";
import type {
  ArchetypeId,
  BuildPillarId,
  CircuitPullOutcome,
  ClashRoundOutcome,
  ClashStampChar,
  ClashUnitSlot,
  DailyPulse,
  DuelSeat,
  EventCard,
  GameMode,
  HoloRarity,
  HostBridge,
  LeaderboardEntry,
  LiveFeedItem,
  PersonaAccessoryId,
  PersonaFoilTint,
  PillarResonanceState,
  PlayerTrueCard,
  PvpFighter,
  PvpMatchState,
  RunState,
  StageAnomalyDef,
  UserProfile,
  WheelDef,
  WorkshopSubmission,
} from "./types";
import {
  clearMotionFrame,
  createStageVfx,
  isReducedMotion,
  playSpringPop,
  setMotionFrame,
  type StageVfxController,
} from "./vfx";

type ActiveScene = "onboarding" | "pack" | "table" | "endgame" | "pvp";
type PackContextMode = "starter" | "breakthrough" | "daily";
type SimViewportMode = "full" | "embed" | "mobile";
type PvpLobbyMode = "room" | "quick" | "ai";
type LeaderboardTab = "pve" | "pvp";
type StudioSubTab = "arch" | "meme" | "cosmetic";
type SquadInspectContext = "pve" | "pvp";

interface CareerStats {
  runs: number;
  victories: number;
  bestScore: number;
  unlockedUgc: boolean;
  pvpWins?: number;
  pvpLosses?: number;
}

interface ClashTableDomRefs {
  prefix: "pve" | "pvp";
  tabletop: HTMLElement;
  rivalName: HTMLElement;
  rivalRoleTag: HTMLElement;
  rivalHearts: HTMLElement;
  rivalResonancePill: HTMLElement;
  rivalLockBadge: HTMLElement;
  rivalRail: HTMLElement;
  baguaMount: HTMLElement;
  roundBadge: HTMLElement;
  anomalyPill: HTMLElement;
  stakePill: HTMLElement;
  clashStage: HTMLElement;
  dropZone: HTMLElement;
  arenaSlotPlayer: HTMLElement;
  playerStatusTag: HTMLElement;
  playerPoolVal: HTMLElement;
  playerPoolDelta: HTMLElement;
  playerShieldPill: HTMLElement;
  playerShieldVal: HTMLElement;
  playerFilterTag: HTMLElement;
  playerLamps: HTMLElement;
  playerLampNodes: HTMLElement[];
  playerLampLabel: HTMLElement;
  arenaVsCore: HTMLElement;
  cloudSafePct: HTMLElement;
  arenaVsMult: HTMLElement;
  arenaVsStamp: HTMLElement;
  cloudWhite: HTMLElement;
  cloudRed: HTMLElement;
  cloudMatrix: HTMLElement;
  cloudBonusHint: HTMLElement;
  arenaSlotRival: HTMLElement;
  rivalStatusTag: HTMLElement;
  rivalPoolVal: HTMLElement;
  rivalPoolDelta: HTMLElement;
  rivalShieldPill: HTMLElement;
  rivalShieldVal: HTMLElement;
  rivalFilterTag: HTMLElement;
  rivalLamps: HTMLElement;
  rivalLampNodes: HTMLElement[];
  rivalLampLabel: HTMLElement;
  stepBanner: HTMLElement;
  stepDetail: HTMLElement;
  battleLog: HTMLElement;
  cutinBanner: HTMLElement;
  cutinTitle: HTMLElement;
  cutinQuote: HTMLElement;
  playerHearts: HTMLElement;
  playerResonancePill: HTMLElement;
  squadBtn: HTMLButtonElement;
  playerRail: HTMLElement;
  drawBtn: HTMLButtonElement;
  drawMain: HTMLElement;
  drawSub: HTMLElement;
  bankBtn: HTMLButtonElement;
  bankMain: HTMLElement;
  bankSub: HTMLElement;
  allinBtn: HTMLButtonElement;
  allinMain: HTMLElement;
  allinSub: HTMLElement;
}

interface ClashTableViewModel {
  mode: "pve" | "pvp";
  phase: "playing" | "finished";
  mySeat: DuelSeat;
  roundNumber: number;
  maxRounds: number;
  bankBonusThunder: number;
  anomaly: StageAnomalyDef;
  isBusy: boolean;
  canReorder: boolean;
  rivalDisplayName: string;
  rivalRoleBadge: string;
  rivalView: PublicFighterCombatView;
  playerView: PublicFighterCombatView;
  bannerTitle: string;
  bannerDetail: string;
  recentLogs: string[];
  onReorder: (fromIndex: number, toIndex: number) => void;
  onOpenSquad: () => void;
}

const RARITY_BADGE_TEXT: Record<HoloRarity, string> = {
  common: "R",
  rare: "SR",
  phantom: "SSR",
  legendary: "UR",
};

const RARITY_RANK: Record<HoloRarity, number> = {
  common: 1,
  rare: 2,
  phantom: 3,
  legendary: 4,
};

const EMOTE_SEAL_MAP: Record<string, { seal: string; variant: SealVariant }> = {
  unplug_taunt: { seal: "拔", variant: "cinnabar" },
  qin_shield: { seal: "护", variant: "gold" },
  question_mark: { seal: "疑", variant: "jade" },
  mercy_boss: { seal: "揖", variant: "ink" },
};

const EMOJI_PURGE_RE =
  /[\p{Extended_Pictographic}\u2600-\u2604\u2607-\u27BF]|\uFE0F/gu;

function cleanNoEmoji(raw: string): string {
  return raw
    .replace(/\u2764\uFE0F?/g, "道心")
    .replace(EMOJI_PURGE_RE, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function cleanMultilineNoEmoji(raw: string): string {
  return raw
    .replace(/\u2764\uFE0F?/g, "道心")
    .replace(EMOJI_PURGE_RE, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

const STORAGE_KEYS = {
  trueCardsByUser: "v2_true_cards_by_user",
  collectedIds: "v2_collected_wheel_ids",
  dailyPackClaimed: "v2_daily_pack_claimed",
  completedTrades: "v2_completed_trades",
  mintedPhantoms: "v2_minted_phantoms",
  tombstones: "v2_tombstones",
  leaderboards: "v2_leaderboards",
  workshop: "v2_workshop_submissions",
  votedWorkshopIds: "v2_voted_workshop_ids",
  career: "v2_career_stats",
  muted: "v2_audio_muted",
  gameMode: "v2_game_mode",
  pulseIdx: "v2_pulse_idx",
} as const;

function mustEl<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) {
    throw new Error(`Missing required DOM node: ${selector}`);
  }
  return found;
}

function bindClashTableRefs(prefix: "pve" | "pvp"): ClashTableDomRefs {
  const playerLamps = mustEl<HTMLElement>(`#${prefix}-player-lamps`);
  const rivalLamps = mustEl<HTMLElement>(`#${prefix}-rival-lamps`);
  return {
    prefix,
    tabletop: mustEl<HTMLElement>(`#${prefix}-tabletop`),
    rivalName: mustEl<HTMLElement>(`#${prefix}-rival-name`),
    rivalRoleTag: mustEl<HTMLElement>(`#${prefix}-rival-role-tag`),
    rivalHearts: mustEl<HTMLElement>(`#${prefix}-rival-hearts`),
    rivalResonancePill: mustEl<HTMLElement>(`#${prefix}-rival-resonance-pill`),
    rivalLockBadge: mustEl<HTMLElement>(`#${prefix}-rival-lock-badge`),
    rivalRail: mustEl<HTMLElement>(`#${prefix}-rival-rail`),
    baguaMount: mustEl<HTMLElement>(`#${prefix}-bagua-mount`),
    roundBadge: mustEl<HTMLElement>(`#${prefix}-round-badge`),
    anomalyPill: mustEl<HTMLElement>(`#${prefix}-anomaly-pill`),
    stakePill: mustEl<HTMLElement>(`#${prefix}-stake-pill`),
    clashStage: mustEl<HTMLElement>(`#${prefix}-clash-stage`),
    dropZone: mustEl<HTMLElement>(`#${prefix}-drop-zone`),
    arenaSlotPlayer: mustEl<HTMLElement>(`#${prefix}-arena-slot-player`),
    playerStatusTag: mustEl<HTMLElement>(`#${prefix}-player-status-tag`),
    playerPoolVal: mustEl<HTMLElement>(`#${prefix}-player-pool-val`),
    playerPoolDelta: mustEl<HTMLElement>(`#${prefix}-player-pool-delta`),
    playerShieldPill: mustEl<HTMLElement>(`#${prefix}-player-shield-pill`),
    playerShieldVal: mustEl<HTMLElement>(`#${prefix}-player-shield-val`),
    playerFilterTag: mustEl<HTMLElement>(`#${prefix}-player-filter-tag`),
    playerLamps,
    playerLampNodes: Array.from(
      playerLamps.querySelectorAll<HTMLElement>(".wafer-lamp")
    ),
    playerLampLabel: mustEl<HTMLElement>(`#${prefix}-player-lamp-label`),
    arenaVsCore: mustEl<HTMLElement>(`#${prefix}-arena-vs-core`),
    cloudSafePct: mustEl<HTMLElement>(`#${prefix}-cloud-safe-pct`),
    arenaVsMult: mustEl<HTMLElement>(`#${prefix}-cloud-total`),
    arenaVsStamp: mustEl<HTMLElement>(`#${prefix}-cloud-stamp`),
    cloudWhite: mustEl<HTMLElement>(`#${prefix}-cloud-white`),
    cloudRed: mustEl<HTMLElement>(`#${prefix}-cloud-red`),
    cloudMatrix: mustEl<HTMLElement>(`#${prefix}-cloud-matrix`),
    cloudBonusHint: mustEl<HTMLElement>(`#${prefix}-cloud-bonus-hint`),
    arenaSlotRival: mustEl<HTMLElement>(`#${prefix}-arena-slot-rival`),
    rivalStatusTag: mustEl<HTMLElement>(`#${prefix}-rival-status-tag`),
    rivalPoolVal: mustEl<HTMLElement>(`#${prefix}-rival-pool-val`),
    rivalPoolDelta: mustEl<HTMLElement>(`#${prefix}-rival-pool-delta`),
    rivalShieldPill: mustEl<HTMLElement>(`#${prefix}-rival-shield-pill`),
    rivalShieldVal: mustEl<HTMLElement>(`#${prefix}-rival-shield-val`),
    rivalFilterTag: mustEl<HTMLElement>(`#${prefix}-rival-filter-tag`),
    rivalLamps,
    rivalLampNodes: Array.from(
      rivalLamps.querySelectorAll<HTMLElement>(".wafer-lamp")
    ),
    rivalLampLabel: mustEl<HTMLElement>(`#${prefix}-rival-lamp-label`),
    stepBanner: mustEl<HTMLElement>(`#${prefix}-step-banner`),
    stepDetail: mustEl<HTMLElement>(`#${prefix}-step-detail`),
    battleLog: mustEl<HTMLElement>(`#${prefix}-battle-log`),
    cutinBanner: mustEl<HTMLElement>(`#${prefix}-cutin-banner`),
    cutinTitle: mustEl<HTMLElement>(`#${prefix}-cutin-title`),
    cutinQuote: mustEl<HTMLElement>(`#${prefix}-cutin-quote`),
    playerHearts: mustEl<HTMLElement>(`#${prefix}-player-hearts`),
    playerResonancePill: mustEl<HTMLElement>(`#${prefix}-player-resonance-pill`),
    squadBtn: mustEl<HTMLButtonElement>(`#${prefix}-squad-btn`),
    playerRail: mustEl<HTMLElement>(`#${prefix}-player-rail`),
    drawBtn: mustEl<HTMLButtonElement>(`#${prefix}-draw-btn`),
    drawMain: mustEl<HTMLElement>(`#${prefix}-draw-main`),
    drawSub: mustEl<HTMLElement>(`#${prefix}-draw-sub`),
    bankBtn: mustEl<HTMLButtonElement>(`#${prefix}-bank-btn`),
    bankMain: mustEl<HTMLElement>(`#${prefix}-bank-main`),
    bankSub: mustEl<HTMLElement>(`#${prefix}-bank-sub`),
    allinBtn: mustEl<HTMLButtonElement>(`#${prefix}-allin-btn`),
    allinMain: mustEl<HTMLElement>(`#${prefix}-allin-btn .allin-decree-btn__main`),
    allinSub: mustEl<HTMLElement>(`#${prefix}-allin-btn .allin-decree-btn__sub`),
  };
}

function sleepMs(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function cancelElementAnimations(el: Element): void {
  try {
    if (typeof el.getAnimations === "function") {
      for (const anim of el.getAnimations()) {
        anim.cancel();
      }
    }
  } catch {
    // Safe fallback in headless test environments
  }
}

function safeAnimate(
  el: Element,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions
): Animation | null {
  try {
    if (typeof el.animate === "function") {
      return el.animate(keyframes, options);
    }
  } catch {
    // Ignore unsupported animation calls
  }
  return null;
}

function pickHighestRarity(cards: readonly WheelDef[]): HoloRarity {
  let best: HoloRarity = "common";
  for (const c of cards) {
    if (RARITY_RANK[c.rarity] > RARITY_RANK[best]) {
      best = c.rarity;
    }
  }
  return best;
}

function makeFreeSeed(pulseSeed: string): string {
  const nonce = Math.floor(Math.random() * 900000 + 100000).toString(36);
  return `${pulseSeed}-free-${nonce}`;
}

function formatHpHearts(hp: number, maxHp: number): string {
  const safeMax = Math.max(1, Math.min(24, Math.round(maxHp)));
  const safeHp = Math.max(0, Math.min(safeMax, Math.round(hp)));
  return `${safeHp}/${safeMax} 道心`;
}

function mountDaoHearts(
  container: HTMLElement,
  hp: number,
  maxHp: number,
  opts?: { compact?: boolean; showNumeric?: boolean }
): void {
  const bar = createDaoHeartBarElement(hp, maxHp, { compact: opts?.compact });
  if (opts?.showNumeric) {
    const num = document.createElement("span");
    num.className = "jade-hp-numeric";
    num.textContent = `${Math.max(0, Math.round(hp))}/${Math.max(1, Math.round(maxHp))}`;
    container.replaceChildren(bar, num);
  } else {
    container.replaceChildren(bar);
  }
}

function sanitizeRoomInput(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, "").toUpperCase();
  if (/^[A-Z0-9]{4,8}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

function readUrlRoomFallback(): string | null {
  try {
    const searchVal = new URLSearchParams(window.location.search).get("room");
    if (searchVal) {
      const ok = sanitizeRoomInput(searchVal);
      if (ok) return ok;
    }
    const rawHash = window.location.hash.replace(/^#/, "");
    if (rawHash) {
      const qIdx = rawHash.indexOf("?");
      const hashQuery = qIdx >= 0 ? rawHash.slice(qIdx + 1) : rawHash;
      const hashVal = new URLSearchParams(hashQuery).get("room");
      if (hashVal) {
        const ok = sanitizeRoomInput(hashVal);
        if (ok) return ok;
      }
      if (/^room=/i.test(rawHash)) {
        const ok = sanitizeRoomInput(rawHash.slice(5));
        if (ok) return ok;
      }
    }
  } catch {
    // Ignore restricted location access in sandboxed contexts
  }
  return null;
}

function formatResonancePill(
  el: HTMLElement,
  res: PillarResonanceState,
  storedThunderBonus = 0
): void {
  if (res.pillar && res.count >= 2) {
    el.dataset.pillar = res.pillar;
    el.dataset.chain = res.chainThunderReady ? "ready" : "idle";
    const seal = PILLAR_SEAL_CHARS[res.pillar];
    const parts = [`${seal}同宗×${res.count}`, `道心+${res.bonusMaxHp}`];
    if (res.roundStartShield > 0) {
      parts.push(`开幕+${res.roundStartShield}盾`);
    }
    if (res.chainThunderReady) {
      parts.push("连携待发");
    }
    if (storedThunderBonus > 0) {
      parts.push(`余电+${storedThunderBonus}`);
    }
    el.textContent = parts.join(" · ");
    el.title = `${BUILD_PILLAR_MAP[res.pillar].label}共鸣（${res.count}位同宗）：上限 +${res.bonusMaxHp} 道心${res.roundStartShield > 0 ? ` · 每幕开局 +${res.roundStartShield} 护盾` : ""}${res.chainThunderReady ? " · 本局首次连携额外 +1 雷" : ""}`;
  } else {
    delete el.dataset.pillar;
    el.dataset.chain = "idle";
    el.textContent =
      storedThunderBonus > 0 ? `混编电路 · 余电+${storedThunderBonus}` : "混编电路";
    el.title = "集齐 2 位或以上同道统命格即可激活同宗共鸣（道心上限提升、开幕护盾或连携增幅）";
  }
}

function toVfxStampChar(ch: ClashStampChar): "克" | "压" | "僵" | "斩" {
  if (ch === "斩") return "斩";
  if (ch === "僵") return "僵";
  if (ch === "稳" || ch === "克") return "克";
  return "压";
}

function previewBankVolleyThunder(
  view: PublicFighterCombatView,
  bankBonusThunder: number
): number {
  let total = view.thunderPool;
  if (view.pullsThisRound > 0 && bankBonusThunder > 0) {
    total += bankBonusThunder;
  }
  if (view.cloudCounts.totalLeft === 0 && view.pullsThisRound > 0) {
    total += CLOUD_EXHAUST_BONUS;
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

function formatCircuitPullNarration(
  pull: CircuitPullOutcome,
  actorLabel?: string
): { headline: string; detail: string } {
  const actorPrefix = actorLabel ? `${actorLabel} · ` : "";
  const boltTag = pull.filterUsed
    ? "始皇净雷"
    : pull.effectiveColor === "white"
      ? "白雷"
      : pull.rawColor === "red"
        ? "红雷"
        : "引雷";
  const triggeredSteps = pull.traces
    .filter((t) => t.triggered)
    .map((t) => `${cleanNoEmoji(t.name)}(${cleanNoEmoji(t.summary || "触发")})`);

  if (pull.overloaded) {
    return {
      headline: `${actorPrefix}第 ${pull.pullIndex} 引 [${boltTag}·过载] ▸ 满 3 灯触发 429 限流泄压！`,
      detail:
        triggeredSteps.length > 0
          ? `${triggeredSteps.join(" ▸ ")} ▸ 蓄能雷池清零归 0`
          : cleanNoEmoji(pull.detail) || "满 3 盏告警灯触发 429 泄压，本幕蓄能雷池归零并结算",
    };
  }

  const head = `${actorPrefix}第 ${pull.pullIndex} 引 [${boltTag}] ▸ 入池 +${pull.boltsIntoPool} 雷（雷池 ${pull.poolAfter}）`;
  const det =
    triggeredSteps.length > 0
      ? triggeredSteps.join(" ▸ ")
      : cleanNoEmoji(pull.detail);
  return {
    headline: head,
    detail: det,
  };
}

function buildLivePvpReport(view: DuelRoomViewState): string {
  const won = view.winner === "player";
  const outcomeTitle = won
    ? "【引雷大捷 · 齐射破阵】"
    : "【惜败半招 · 改日再战】";
  const roomBadge = view.roomCode ? `仙台暗号 #${view.roomCode}` : "全站速配";
  const rivalHandle = view.rivalFighter?.username ?? "rival_lao";
  const circuitLabels = view.youFighter.wheels
    .slice(0, 4)
    .map((w, idx) => `${idx + 1}▸【${cleanNoEmoji(w.name)} ★${w.starLevel ?? 1}】`)
    .join(" ");
  const shareCode = view.roomCode || "8848";
  const recentLogs = view.battleLog.slice(-3).map((l) => cleanNoEmoji(l));

  return [
    `**VOLT CIRCUIT · 1v1 机房引雷过阵战报**（${roomBadge}）`,
    `${outcomeTitle}`,
    `- 对阵：**@${view.youFighter.username}** (${formatHpHearts(view.youState.hp, view.youState.maxHp)}) vs **@${rivalHandle}** (${formatHpHearts(view.rivalState.hp, view.rivalState.maxHp)})`,
    `- 天象：【${cleanNoEmoji(view.anomaly.title)}】｜ 第 ${view.roundNumber} 幕决出胜负`,
    `- 我方串联电路：${circuitLabels || "单卡入阵"}`,
    ...(recentLogs.length > 0 ? [`- 终幕战况：${recentLogs.join(" → ")}`] : []),
    `> 不服来战？打开独立版输入仙台暗号 **#${shareCode}**（或带 \`?room=${shareCode}\`）同步引雷过阵见真章！`,
  ].join("\n");
}

async function boot(): Promise<void> {
  // -------------------------------------------------------------------------
  // 1. Grab Verified Static Template Elements
  // -------------------------------------------------------------------------
  const simForumShell = mustEl<HTMLElement>("#sim-forum-shell");
  const simForumBezel = mustEl<HTMLElement>("#sim-forum-bezel");
  const simForumBezelText = mustEl<HTMLElement>("#sim-forum-bezel-text");
  const simBezelCycleBtn = mustEl<HTMLButtonElement>("#sim-bezel-cycle-btn");
  const simBezelFullBtn = mustEl<HTMLButtonElement>("#sim-bezel-full-btn");

  const appStage = mustEl<HTMLElement>("#app-stage");
  const xianxiaBackdropCanvas = mustEl<HTMLCanvasElement>("#xianxia-backdrop-canvas");
  const vfxCanvas = mustEl<HTMLCanvasElement>("#vfx-canvas");

  const brandSealMount = mustEl<HTMLElement>("#brand-seal-mount");
  const plazaTickerBtn = mustEl<HTMLButtonElement>("#plaza-ticker-btn");
  const plazaTickerText = mustEl<HTMLElement>("#plaza-ticker-text");

  const topStageBadge = mustEl<HTMLElement>("#top-stage-badge");
  const topHeroHearts = mustEl<HTMLElement>("#top-hero-hearts");
  const topSquadPill = mustEl<HTMLButtonElement>("#top-squad-pill");
  const topRepPill = mustEl<HTMLElement>("#top-rep-pill");

  const openPvpBtn = mustEl<HTMLButtonElement>("#open-pvp-btn");
  const navIconPvp = mustEl<HTMLElement>("#nav-icon-pvp");
  const openAlbumBtn = mustEl<HTMLButtonElement>("#open-album-btn");
  const navIconAlbum = mustEl<HTMLElement>("#nav-icon-album");
  const dailyPackDot = mustEl<HTMLElement>("#daily-pack-dot");
  const openRankBtn = mustEl<HTMLButtonElement>("#open-rank-btn");
  const navIconRank = mustEl<HTMLElement>("#nav-icon-rank");
  const rankPillLabel = mustEl<HTMLElement>("#rank-pill-label");
  const topMoreBtn = mustEl<HTMLButtonElement>("#top-more-btn");
  const navIconMore = mustEl<HTMLElement>("#nav-icon-more");
  const topMorePopover = mustEl<HTMLElement>("#top-more-popover");
  const openWorkshopBtn = mustEl<HTMLButtonElement>("#open-workshop-btn");
  const navIconWorkshop = mustEl<HTMLElement>("#nav-icon-workshop");
  const viewportSimBtn = mustEl<HTMLButtonElement>("#viewport-sim-btn");
  const viewportSimIcon = mustEl<HTMLElement>("#viewport-sim-icon");
  const viewportSimLabel = mustEl<HTMLElement>("#viewport-sim-label");
  const fullscreenBtn = mustEl<HTMLButtonElement>("#fullscreen-btn");
  const fullscreenIcon = mustEl<HTMLElement>("#fullscreen-icon");
  const muteBtn = mustEl<HTMLButtonElement>("#mute-btn");
  const muteIcon = mustEl<HTMLElement>("#mute-icon");
  const muteLabel = mustEl<HTMLElement>("#mute-label");
  const openSettingsBtn = mustEl<HTMLButtonElement>("#open-settings-btn");
  const navIconSettings = mustEl<HTMLElement>("#nav-icon-settings");

  // Scene 1: Onboarding & Zero-Typing Persona Studio
  const sceneOnboarding = mustEl<HTMLElement>("#scene-onboarding");
  const onboardingKicker = mustEl<HTMLElement>("#onboarding-kicker");
  const onboardingCardMount = mustEl<HTMLElement>("#onboarding-card-mount");
  const confirmTrueCardBtn = mustEl<HTMLButtonElement>("#confirm-true-card-btn");
  const rerollTrueCardBtn = mustEl<HTMLButtonElement>("#reroll-true-card-btn");
  const togglePersonaStudioBtn = mustEl<HTMLButtonElement>("#toggle-persona-studio-btn");
  const personaStudioPanel = mustEl<HTMLElement>("#persona-studio-panel");
  const studioTabArchBtn = mustEl<HTMLButtonElement>("#studio-tab-arch-btn");
  const studioTabMemeBtn = mustEl<HTMLButtonElement>("#studio-tab-meme-btn");
  const studioTabCosmeticBtn = mustEl<HTMLButtonElement>("#studio-tab-cosmetic-btn");
  const studioNameToggleBtn = mustEl<HTMLButtonElement>("#studio-name-toggle-btn");
  const studioPaneArch = mustEl<HTMLElement>("#studio-pane-arch");
  const studioPillarRow = mustEl<HTMLElement>("#studio-pillar-row");
  const studioPillarGuide = mustEl<HTMLElement>("#studio-pillar-guide");
  const studioArchGrid = mustEl<HTMLElement>("#studio-arch-grid");
  const studioArchHeroLine = mustEl<HTMLElement>("#studio-arch-hero-line");
  const studioArchAssistLine = mustEl<HTMLElement>("#studio-arch-assist-line");
  const studioArchCardLine = mustEl<HTMLElement>("#studio-arch-card-line");
  const studioPaneMeme = mustEl<HTMLElement>("#studio-pane-meme");
  const memeOpenerPrevBtn = mustEl<HTMLButtonElement>("#meme-opener-prev-btn");
  const memeOpenerText = mustEl<HTMLElement>("#meme-opener-text");
  const memeOpenerNextBtn = mustEl<HTMLButtonElement>("#meme-opener-next-btn");
  const memeCloserPrevBtn = mustEl<HTMLButtonElement>("#meme-closer-prev-btn");
  const memeCloserText = mustEl<HTMLElement>("#meme-closer-text");
  const memeCloserNextBtn = mustEl<HTMLButtonElement>("#meme-closer-next-btn");
  const memeComposedPreview = mustEl<HTMLElement>("#meme-composed-preview");
  const memeRandomBtn = mustEl<HTMLButtonElement>("#meme-random-btn");
  const studioPaneCosmetic = mustEl<HTMLElement>("#studio-pane-cosmetic");
  const studioAccessoryGrid = mustEl<HTMLElement>("#studio-accessory-grid");
  const studioFoilRow = mustEl<HTMLElement>("#studio-foil-row");

  // Scene 2: WebGL2 3D Booster Pack + Stack Slow-Peel + 3-Card Holo Fan
  const scenePack = mustEl<HTMLElement>("#scene-pack");
  const packSealedStage = mustEl<HTMLElement>("#pack-sealed-stage");
  const packStageKicker = mustEl<HTMLElement>("#pack-stage-kicker");
  const pack3dMount = mustEl<HTMLElement>("#pack-3d-mount");
  const packPrevBtn = mustEl<HTMLButtonElement>("#pack-prev-btn");
  const packVariantLabel = mustEl<HTMLElement>("#pack-variant-label");
  const packNextBtn = mustEl<HTMLButtonElement>("#pack-next-btn");
  const quickRipPackBtn = mustEl<HTMLButtonElement>("#quick-rip-pack-btn");

  const packPeelStage = mustEl<HTMLElement>("#pack-peel-stage");
  const packPeelKicker = mustEl<HTMLElement>("#pack-peel-kicker");
  const heroPullBanner = mustEl<HTMLElement>("#hero-pull-banner");
  const heroPullBadge = mustEl<HTMLElement>("#hero-pull-badge");
  const heroPullName = mustEl<HTMLElement>("#hero-pull-name");
  const packPeelStack = mustEl<HTMLElement>("#pack-peel-stack");
  const peelNextCardBtn = mustEl<HTMLButtonElement>("#peel-next-card-btn");
  const peelSkipAllBtn = mustEl<HTMLButtonElement>("#peel-skip-all-btn");

  const packRevealStage = mustEl<HTMLElement>("#pack-reveal-stage");
  const packPickPrompt = mustEl<HTMLElement>("#pack-pick-prompt");
  const packReplaceBar = mustEl<HTMLElement>("#pack-replace-bar");
  const packReplaceSlots = mustEl<HTMLElement>("#pack-replace-slots");
  const packFanGrid = mustEl<HTMLElement>("#pack-fan-grid");
  const flipAllPackBtn = mustEl<HTMLButtonElement>("#flip-all-pack-btn");
  const skipDraftTeaBtn = mustEl<HTMLButtonElement>("#skip-draft-tea-btn");
  const finishDailyPackBtn = mustEl<HTMLButtonElement>("#finish-daily-pack-btn");

  // Scene 3: Simultaneous Holo-Unit Clash Tabletop (PvE Boss Gauntlet)
  const sceneTable = mustEl<HTMLElement>("#scene-table");
  const tableToast = mustEl<HTMLElement>("#table-toast");
  const pveRefs = bindClashTableRefs("pve");

  // Scene 4: Endgame
  const sceneEndgame = mustEl<HTMLElement>("#scene-endgame");
  const endgameKicker = mustEl<HTMLElement>("#endgame-kicker");
  const endgameHeading = mustEl<HTMLElement>("#endgame-heading");
  const endgameMetaPill = mustEl<HTMLElement>("#endgame-meta-pill");
  const endgamePmBanner = mustEl<HTMLElement>("#endgame-pm-banner");
  const endgameShowcase = mustEl<HTMLElement>("#endgame-showcase");
  const enterEndlessBtn = mustEl<HTMLButtonElement>("#enter-endless-btn");
  const playAgainBtn = mustEl<HTMLButtonElement>("#play-again-btn");
  const goPvpFromEndgameBtn = mustEl<HTMLButtonElement>("#go-pvp-from-endgame-btn");
  const sendJoyPmBtn = mustEl<HTMLButtonElement>("#send-joy-pm-btn");
  const copyReportBtn = mustEl<HTMLButtonElement>("#copy-report-btn");
  const openVictoryUgcBtn = mustEl<HTMLButtonElement>("#open-victory-ugc-btn");
  const endgameFeedback = mustEl<HTMLElement>("#endgame-feedback");

  // Scene 5: Simultaneous Clash PvP Arena (3-Mode Live WS + Offline AI)
  const scenePvp = mustEl<HTMLElement>("#scene-pvp");
  const pvpLobbyStage = mustEl<HTMLElement>("#pvp-lobby-stage");
  const pvpBackBtn = mustEl<HTMLButtonElement>("#pvp-back-btn");
  const pvpNetBadge = mustEl<HTMLElement>("#pvp-net-badge");
  const pvpLineupDock = mustEl<HTMLElement>("#pvp-lineup-dock");

  const pvpModeRoomBtn = mustEl<HTMLButtonElement>("#pvp-mode-room-btn");
  const pvpModeQuickBtn = mustEl<HTMLButtonElement>("#pvp-mode-quick-btn");
  const pvpModeAiBtn = mustEl<HTMLButtonElement>("#pvp-mode-ai-btn");
  const pvpPanelRoom = mustEl<HTMLElement>("#pvp-panel-room");
  const pvpPanelQuick = mustEl<HTMLElement>("#pvp-panel-quick");
  const pvpPanelAi = mustEl<HTMLElement>("#pvp-panel-ai");
  const pvpWaitPanel = mustEl<HTMLElement>("#pvp-wait-panel");

  const pvpRivalList = mustEl<HTMLElement>("#pvp-rival-list");
  const pvpQuickMatchBtn = mustEl<HTMLButtonElement>("#pvp-quick-match-btn");
  const pvpLiveQuickBtn = mustEl<HTMLButtonElement>("#pvp-live-quick-btn");
  const pvpRoomInput = mustEl<HTMLInputElement>("#pvp-room-input");
  const pvpRoomJoinBtn = mustEl<HTMLButtonElement>("#pvp-room-join-btn");
  const pvpCopyInviteBtn = mustEl<HTMLButtonElement>("#pvp-copy-invite-btn");
  const pvpRoomShareHint = mustEl<HTMLElement>("#pvp-room-share-hint");

  const pvpWaitTitle = mustEl<HTMLElement>("#pvp-wait-title");
  const pvpWaitSub = mustEl<HTMLElement>("#pvp-wait-sub");
  const pvpWaitCopyBtn = mustEl<HTMLButtonElement>("#pvp-wait-copy-btn");
  const pvpWaitAiFallbackBtn = mustEl<HTMLButtonElement>("#pvp-wait-ai-fallback-btn");
  const pvpWaitCancelBtn = mustEl<HTMLButtonElement>("#pvp-wait-cancel-btn");

  const pvpDuelStage = mustEl<HTMLElement>("#pvp-duel-stage");
  const pvpRefs = bindClashTableRefs("pvp");
  const pvpRivalStatusPill = mustEl<HTMLElement>("#pvp-rival-status-pill");
  const pvpDuelQuitBtn = mustEl<HTMLButtonElement>("#pvp-duel-quit-btn");
  const pvpRivalEmoteBubble = mustEl<HTMLElement>("#pvp-rival-emote-bubble");
  const pvpTimerPill = mustEl<HTMLElement>("#pvp-timer-pill");
  const pvpEmoteBar = mustEl<HTMLElement>("#pvp-emote-bar");
  const pvpPlayerEmoteBubble = mustEl<HTMLElement>("#pvp-player-emote-bubble");

  const pvpResultPanel = mustEl<HTMLElement>("#pvp-result-panel");
  const pvpResultTitle = mustEl<HTMLElement>("#pvp-result-title");
  const pvpRatingPill = mustEl<HTMLElement>("#pvp-rating-pill");
  const pvpResultSummary = mustEl<HTMLElement>("#pvp-result-summary");
  const pvpRematchStatus = mustEl<HTMLElement>("#pvp-rematch-status");
  const pvpCopyReportBtn = mustEl<HTMLButtonElement>("#pvp-copy-report-btn");
  const pvpRematchBtn = mustEl<HTMLButtonElement>("#pvp-rematch-btn");
  const pvpToLobbyBtn = mustEl<HTMLButtonElement>("#pvp-to-lobby-btn");
  const pvpExitTableBtn = mustEl<HTMLButtonElement>("#pvp-exit-table-btn");

  // Drawers & Modals
  const drawerSquad = mustEl<HTMLElement>("#drawer-squad");
  const squadSwapHint = mustEl<HTMLElement>("#squad-swap-hint");
  const squadModalGrid = mustEl<HTMLElement>("#squad-modal-grid");
  const closeSquadBtn = mustEl<HTMLButtonElement>("#close-squad-btn");

  const drawerAlbum = mustEl<HTMLElement>("#drawer-album");
  const tabCollectionBtn = mustEl<HTMLButtonElement>("#tab-collection-btn");
  const tabTradeBtn = mustEl<HTMLButtonElement>("#tab-trade-btn");
  const albumCountNum = mustEl<HTMLElement>("#album-count-num");
  const closeAlbumBtn = mustEl<HTMLButtonElement>("#close-album-btn");
  const albumTabCollection = mustEl<HTMLElement>("#album-tab-collection");
  const albumTabTrade = mustEl<HTMLElement>("#album-tab-trade");
  const albumMyCardTitle = mustEl<HTMLElement>("#album-my-card-title");
  const claimDailyPackBtn = mustEl<HTMLButtonElement>("#claim-daily-pack-btn");
  const recastTrueCardBtn = mustEl<HTMLButtonElement>("#recast-true-card-btn");
  const albumGrid = mustEl<HTMLElement>("#album-grid");
  const tradeWallGrid = mustEl<HTMLElement>("#trade-wall-grid");

  const drawerLeaderboard = mustEl<HTMLElement>("#drawer-leaderboard");
  const lbWeatherCaption = mustEl<HTMLElement>("#lb-weather-caption");
  const lbTabPveBtn = mustEl<HTMLButtonElement>("#lb-tab-pve-btn");
  const lbTabPvpBtn = mustEl<HTMLButtonElement>("#lb-tab-pvp-btn");
  const closeRankBtn = mustEl<HTMLButtonElement>("#close-rank-btn");
  const leaderboardList = mustEl<HTMLElement>("#leaderboard-list");

  const drawerWorkshop = mustEl<HTMLElement>("#drawer-workshop");
  const closeWorkshopBtn = mustEl<HTMLButtonElement>("#close-workshop-btn");
  const ugcGateBanner = mustEl<HTMLElement>("#ugc-gate-banner");
  const devUnlockUgcBtn = mustEl<HTMLButtonElement>("#dev-unlock-ugc-btn");
  const ugcFormBox = mustEl<HTMLElement>("#ugc-form-box");
  const ugcTitleInput = mustEl<HTMLInputElement>("#ugc-title-input");
  const ugcBodyInput = mustEl<HTMLTextAreaElement>("#ugc-body-input");
  const ugcLeftInput = mustEl<HTMLInputElement>("#ugc-left-input");
  const ugcRightInput = mustEl<HTMLInputElement>("#ugc-right-input");
  const ugcSubmitBtn = mustEl<HTMLButtonElement>("#ugc-submit-btn");
  const ugcFeedback = mustEl<HTMLElement>("#ugc-feedback");
  const workshopList = mustEl<HTMLElement>("#workshop-list");

  const drawerSettings = mustEl<HTMLElement>("#drawer-settings");
  const settingsEnvCaption = mustEl<HTMLElement>("#settings-env-caption");
  const closeSettingsBtn = mustEl<HTMLButtonElement>("#close-settings-btn");
  const setModeDailyBtn = mustEl<HTMLButtonElement>("#set-mode-daily");
  const setModeFreeBtn = mustEl<HTMLButtonElement>("#set-mode-free");
  const settingsPulseList = mustEl<HTMLElement>("#settings-pulse-list");
  const settingsProfileGroup = mustEl<HTMLElement>("#settings-profile-group");
  const settingsProfileList = mustEl<HTMLElement>("#settings-profile-list");
  const settingsRecastBtn = mustEl<HTMLButtonElement>("#settings-recast-btn");
  const settingsRestartBtn = mustEl<HTMLButtonElement>("#settings-restart-btn");

  const jumboCardModal = mustEl<HTMLElement>("#jumbo-card-modal");
  const jumboCardMount = mustEl<HTMLElement>("#jumbo-card-mount");
  const jumboCardDetail = mustEl<HTMLElement>("#jumbo-card-detail");
  const closeJumboBtn = mustEl<HTMLButtonElement>("#close-jumbo-btn");

  const globalToastEl = mustEl<HTMLElement>("#global-toast");

  // Mount bespoke silicon-lithography & cinnabar seal SVGs
  brandSealMount.replaceChildren(createCinnabarSealSvg("仙", "cinnabar"));
  navIconPvp.replaceChildren(createUiIconSvg("sword", 14));
  navIconAlbum.replaceChildren(createUiIconSvg("scroll", 14));
  navIconRank.replaceChildren(createUiIconSvg("crown", 14));
  navIconMore.replaceChildren(createUiIconSvg("more", 14));
  navIconWorkshop.replaceChildren(createUiIconSvg("spark", 14));
  viewportSimIcon.replaceChildren(createUiIconSvg("viewport", 14));
  fullscreenIcon.replaceChildren(createUiIconSvg("fullscreen", 14));
  muteIcon.replaceChildren(createUiIconSvg("volume_on", 14));
  navIconSettings.replaceChildren(createUiIconSvg("refresh", 14));

  closeSquadBtn.replaceChildren(createUiIconSvg("close", 15));
  closeAlbumBtn.replaceChildren(createUiIconSvg("close", 15));
  closeRankBtn.replaceChildren(createUiIconSvg("close", 15));
  closeWorkshopBtn.replaceChildren(createUiIconSvg("close", 15));
  closeSettingsBtn.replaceChildren(createUiIconSvg("close", 15));

  pveRefs.baguaMount.replaceChildren(createBaguaArenaSvg());
  pvpRefs.baguaMount.replaceChildren(createBaguaArenaSvg());

  let backdropRaf = 0;
  function syncXianxiaBackdrop(): void {
    const rect = appStage.getBoundingClientRect();
    const cssW = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
    const cssH = Math.max(480, Math.round(rect.height || window.innerHeight || 800));
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (
      xianxiaBackdropCanvas.width !== targetW ||
      xianxiaBackdropCanvas.height !== targetH
    ) {
      xianxiaBackdropCanvas.width = targetW;
      xianxiaBackdropCanvas.height = targetH;
    }
    paintXianxiaTableBackdrop(xianxiaBackdropCanvas);
  }

  function scheduleXianxiaBackdrop(): void {
    if (backdropRaf) return;
    backdropRaf = window.requestAnimationFrame(() => {
      backdropRaf = 0;
      syncXianxiaBackdrop();
    });
  }

  syncXianxiaBackdrop();
  window.addEventListener("resize", scheduleXianxiaBackdrop);

  function setMorePopoverOpen(open: boolean): void {
    topMorePopover.hidden = !open;
    topMoreBtn.setAttribute("aria-expanded", String(open));
  }

  function syncMuteUi(muted: boolean): void {
    muteBtn.setAttribute("aria-pressed", String(muted));
    muteIcon.replaceChildren(
      createUiIconSvg(muted ? "volume_off" : "volume_on", 14)
    );
    muteLabel.textContent = muted ? "音律静音" : "音律开启";
  }

  // -------------------------------------------------------------------------
  // 2. Initialize VFX Canvas + Audio Engine Immediately (Zero Blocking)
  // -------------------------------------------------------------------------
  const audio = createAudioEngine();
  const vfx: StageVfxController = createStageVfx(vfxCanvas);

  // Scoped optical tilt cleanup registries per dynamic mount
  const cardHandlesMap = new WeakMap<HTMLElement, HoloTiltHandle>();
  const onboardingTiltCleanups: Array<() => void> = [];
  const peelTiltCleanups: Array<() => void> = [];
  const packTiltCleanups: Array<() => void> = [];
  const pveRailTiltCleanups: Array<() => void> = [];
  const pveStageTiltCleanups: Array<() => void> = [];
  const pvpRailTiltCleanups: Array<() => void> = [];
  const pvpStageTiltCleanups: Array<() => void> = [];
  const squadModalTiltCleanups: Array<() => void> = [];
  const endgameTiltCleanups: Array<() => void> = [];
  const pvpTiltCleanups: Array<() => void> = [];
  const albumTiltCleanups: Array<() => void> = [];
  const jumboTiltCleanups: Array<() => void> = [];

  function flushCleanups(list: Array<() => void>): void {
    while (list.length > 0) {
      const fn = list.pop();
      fn?.();
    }
  }

  // -------------------------------------------------------------------------
  // 3. Application State
  // -------------------------------------------------------------------------
  const allPulses = getDailyPulses();
  let pulseIndex = 0;
  let currentPulse: DailyPulse = getTodayPulse(0);
  let gameMode: GameMode = "daily";

  let currentUser: UserProfile = {
    id: "boot-guest",
    username: "vibe_crafter",
    name: "Lv.2 活跃水友",
    initials: "水",
    trustLevel: 2,
    avatarUrl: null,
    isGuest: false,
  };

  let trueCardsByUser: Record<string, PlayerTrueCard> = {};
  let myTrueCard: PlayerTrueCard | null = null;
  let onboardingVariantIdx = 0;
  let studioOpen = false;
  let studioTab: StudioSubTab = "arch";
  let studioPillar: BuildPillarId = "berserk";
  let studioUseArchTitle = false;
  let draftTrueCardPreview: PlayerTrueCard = buildDefaultPlayerTrueCard(currentUser);

  let collectedWheelIds = new Set<string>();
  let dailyPackClaimedMap: Record<string, boolean> = {};
  let completedTradeIds = new Set<string>();
  const tradedExtraWheels: WheelDef[] = [];

  let mintedSerializedPhantoms: SerializedPhantomWheel[] = [];
  let savedTombstones: EventCard[] = [];
  let leaderboardsBySeed: Record<string, LeaderboardEntry[]> = {};
  let customWorkshopItems: WorkshopSubmission[] = [];
  let votedWorkshopIds = new Set<string>();
  let careerStats: CareerStats = {
    runs: 0,
    victories: 0,
    bestScore: 0,
    unlockedUgc: false,
  };
  let devUgcUnlocked = false;

  let activeScene: ActiveScene = "onboarding";
  let sceneBeforeDailyPack: ActiveScene = "onboarding";
  let sceneBeforePvp: ActiveScene = "onboarding";
  let squadInspectContext: SquadInspectContext = "pve";
  let runState: RunState | null = null;
  let currentEndgameRank: number | undefined = undefined;
  let currentJoyTargetWheelName = "本命真身灵牌";

  // Scene 2: 3D Pack & Slow-Peel runtime state
  let pack3dCtrl: Pack3DController | null = null;
  let packContext: PackContextMode = "starter";
  let packVariantIdx = 0;
  let packBaseTitle = "结缘新手玄匣包";
  let currentPackCards: WheelDef[] = [];
  let currentPackHighestRarity: HoloRarity = "rare";
  let packBurstDone = false;
  let peelStepIdx = 0;
  let selectedReplaceSlot = 1;
  const packFlipTimers: number[] = [];
  let starterPackNonce = 0;
  let dailyPackNonce = 0;

  // Scene 3 & 5 Circuit Console Sweep Timers & Volley Choreography State
  let pveAnimToken = 0;
  let isAnimatingPvE = false;
  const pveSweepTimers: number[] = [];
  let pvpAnimToken = 0;
  let isAnimatingPvP = false;
  const pvpSweepTimers: number[] = [];
  let dockDragSourceIdx: number | null = null;
  let tableToastTimer = 0;
  let globalToastTimer = 0;
  let sceneNavSeq = 0;
  const settledEndgameRuns = new WeakSet<RunState>();

  // Scene 5: PvP Duel runtime state (3-Mode Live WebSocket + Offline AI)
  let pvpLobbyMode: PvpLobbyMode = "room";
  let pvpLineupWheels: WheelDef[] = [];
  let pvpRivalsPool: PvpFighter[] = [];
  let selectedRivalIdx = -1;
  let pvpState: PvpMatchState | null = null;
  let lastPvpRival: PvpFighter | null = null;
  let lastPvpRoomCode: string | null = null;
  let pvpMatchNonce = 0;

  // Live Multiplayer WebSocket & Global D1 Pool state
  const tabSessionId = getTabSessionId();
  let bridgeRef: HostBridge | null = null;
  const net: NetClient = createNetClient(() => ({
    isSandbox: Boolean(bridgeRef?.isSandbox),
    user: currentUser,
    tabId: tabSessionId,
  }));

  let liveConn: LiveDuelConnection | null = null;
  let liveView: DuelRoomViewState | null = null;
  let liveConnPhase: LiveConnectionPhase = "closed";
  let liveWaitCountdownSec = 8;
  let liveWaitIntervalId = 0;
  let liveTurnTimerIntervalId = 0;
  let lastTickedSecond = -1;
  let liveRematchState: { youReady: boolean; rivalReady: boolean } | null = null;
  const liveClashQueue: Array<{
    state: DuelRoomViewState;
    outcome: ClashRoundOutcome;
  }> = [];
  let isDrainingLiveClash = false;
  let playerEmoteHideTimer = 0;
  let rivalEmoteHideTimer = 0;

  let remoteCommunityCards: PlayerTrueCard[] = [];
  let remoteCommunitySquads: SerializedFighterSnapshot[] = [];
  let remoteCommunityTotal = 0;
  const remoteSyncedWheelIds = new Set<string>();
  let remotePveLeaderboard: LeaderboardEntry[] = [];
  let remotePvpLeaderboard: PvpLeaderboardEntry[] = [];
  let remoteWorkshopItems: WorkshopSubmission[] = [];
  let activeLeaderboardTab: LeaderboardTab = "pve";

  // Live ticker & viewport simulator state
  let liveFeedItems: LiveFeedItem[] = getLivePlazaFeed(currentPulse, null);
  let liveFeedCursor = 0;
  let simViewport: SimViewportMode = "full";

  function stageCenterCoords(yRatio = 0.44): [number, number] {
    const r = vfxCanvas.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return [r.left + r.width * 0.5, r.top + r.height * yRatio];
    }
    return [window.innerWidth * 0.5, window.innerHeight * yRatio];
  }

  function applySimViewport(mode: SimViewportMode): void {
    simViewport = mode;
    simForumShell.dataset.simViewport = mode;
    document.documentElement.dataset.simViewport = mode;
    if (document.body) {
      document.body.dataset.simViewport = mode;
    }

    viewportSimBtn.dataset.simActive = String(mode !== "full");
    viewportSimIcon.replaceChildren(createUiIconSvg("viewport", 14));
    if (mode === "embed") {
      viewportSimLabel.textContent = "帖内嵌视口";
      simForumBezelText.textContent =
        "VOLT CIRCUIT · Compact Viewport Preview 880×720 · 右上角玄匣可一键全屏";
      simForumBezel.hidden = Boolean(bridgeRef?.isSandbox);
    } else if (mode === "mobile") {
      viewportSimLabel.textContent = "窄屏视口";
      simForumBezelText.textContent =
        "VOLT CIRCUIT · Mobile Viewport Preview 390×740 · 右上角玄匣可一键全屏";
      simForumBezel.hidden = Boolean(bridgeRef?.isSandbox);
    } else {
      viewportSimLabel.textContent = "满屏视口";
      simForumBezel.hidden = true;
    }

    window.requestAnimationFrame(() => {
      syncXianxiaBackdrop();
      window.dispatchEvent(new Event("resize"));
    });
  }

  function cycleSimViewport(): void {
    void audio.unlock();
    audio.playMicroSwitch();
    const next: SimViewportMode =
      simViewport === "full"
        ? "embed"
        : simViewport === "embed"
          ? "mobile"
          : "full";
    applySimViewport(next);
  }

  function syncFullscreenUi(): void {
    const active =
      Boolean(bridgeRef?.isFullscreen()) || Boolean(document.fullscreenElement);
    fullscreenBtn.setAttribute("aria-pressed", String(active));
    fullscreenIcon.replaceChildren(createUiIconSvg("fullscreen", 14));
    fullscreenBtn.title = active
      ? "退出全屏模式 (Shift+F)"
      : "一键全屏沉浸模式 (Shift+F)";
  }

  async function handleToggleFullscreen(): Promise<void> {
    void audio.unlock();
    audio.playMicroSwitch();
    setMorePopoverOpen(false);
    if (!bridgeRef) return;
    const wasActive =
      bridgeRef.isFullscreen() || Boolean(document.fullscreenElement);
    if (!wasActive && simViewport !== "full") {
      applySimViewport("full");
    }
    const res = await bridgeRef.toggleFullscreen();
    syncFullscreenUi();
    window.requestAnimationFrame(() => {
      syncXianxiaBackdrop();
      window.dispatchEvent(new Event("resize"));
    });
    if (res.message) {
      showGlobalToast(res.message);
    }
  }

  // -------------------------------------------------------------------------
  // 4. Pure UI Helpers & Unified v2.0 Silicon-Wafer Holo-Card Delegation
  // -------------------------------------------------------------------------
  function showGlobalToast(message: string, durationMs = 2600): void {
    if (globalToastTimer) {
      window.clearTimeout(globalToastTimer);
    }
    globalToastEl.textContent = cleanNoEmoji(message);
    globalToastEl.hidden = false;
    playSpringPop(
      globalToastEl,
      [
        { transform: "translateX(-50%) translateY(-8px) scale(0.95)", opacity: 0 },
        { transform: "translateX(-50%) translateY(0) scale(1)", opacity: 1 },
      ],
      220
    );
    globalToastTimer = window.setTimeout(() => {
      globalToastEl.hidden = true;
    }, durationMs);
  }

  function showTableToast(message: string, isShield = false, durationMs = 2000): void {
    if (tableToastTimer) {
      window.clearTimeout(tableToastTimer);
    }
    tableToast.textContent = cleanNoEmoji(message);
    tableToast.classList.toggle("is-shield", isShield);
    tableToast.hidden = false;
    playSpringPop(
      tableToast,
      [
        { transform: "translateX(-50%) translateY(-6px) scale(0.94)", opacity: 0 },
        { transform: "translateX(-50%) translateY(0) scale(1)", opacity: 1 },
      ],
      200
    );
    tableToastTimer = window.setTimeout(() => {
      tableToast.hidden = true;
    }, durationMs);
  }

  function isWheelRemoteSynced(wheelId: string, fellowUsername?: string, isPlayerCast?: boolean): boolean {
    return (
      remoteSyncedWheelIds.has(wheelId) ||
      Boolean(isPlayerCast && fellowUsername && fellowUsername !== currentUser.username)
    );
  }

  function buildHoloCardElement(
    wheel: WheelDef,
    cleanupBucket: Array<() => void>,
    opts?: HoloCardBuildOptions
  ): HTMLElement {
    let capturedHandle: HoloTiltHandle | null = null;
    const isRemote =
      opts?.isRemote ??
      isWheelRemoteSynced(
        wheel.id,
        wheel.fellow?.username,
        wheel.fellow?.isPlayerCast
      );
    const cardEl = buildArtHoloCardElement(wheel, cleanupBucket, {
      ...opts,
      isRemote,
      reducedMotion: opts?.reducedMotion ?? isReducedMotion(),
      onHandle: (handle) => {
        capturedHandle = handle;
        opts?.onHandle?.(handle);
      },
    });
    if (capturedHandle) {
      cardHandlesMap.set(cardEl, capturedHandle);
    }
    return cardEl;
  }

  function renderClashSlotCard(
    slot: ClashUnitSlot,
    cleanupBucket: Array<() => void>,
    opts?: HoloCardBuildOptions
  ): HTMLElement {
    let capturedHandle: HoloTiltHandle | null = null;
    const isRemote =
      opts?.isRemote ?? remoteSyncedWheelIds.has(slot.wheelId);
    const cardEl = buildClashSlotHoloCardElement(slot, cleanupBucket, {
      ...opts,
      isRemote,
      reducedMotion: opts?.reducedMotion ?? isReducedMotion(),
      onHandle: (handle) => {
        capturedHandle = handle;
        opts?.onHandle?.(handle);
      },
    });
    if (capturedHandle) {
      cardHandlesMap.set(cardEl, capturedHandle);
    }
    return cardEl;
  }

  function getHydratedMintedPhantoms(): WheelDef[] {
    return mintedSerializedPhantoms.map((raw) => hydratePhantomWheel(raw));
  }

  function getHydratedRemoteWheels(): WheelDef[] {
    const out: WheelDef[] = [];
    for (const card of remoteCommunityCards) {
      if (card.username === currentUser.username || card.id === `true-${currentUser.id}`) {
        continue;
      }
      const wheel = trueCardToWheel(card);
      remoteSyncedWheelIds.add(wheel.id);
      out.push(wheel);
    }
    return out;
  }

  function getActiveWheelPool(): WheelDef[] {
    const merged: WheelDef[] = [
      ...getHydratedRemoteWheels(),
      ...BASE_WHEELS,
      ...DEFAULT_PHANTOM_WHEELS,
      ...getHydratedMintedPhantoms(),
      ...tradedExtraWheels,
    ];
    const seen = new Set<string>();
    const out: WheelDef[] = [];
    for (const w of merged) {
      if (!seen.has(w.id)) {
        seen.add(w.id);
        out.push(w);
      }
    }
    return out;
  }

  function getActiveCardPool(): EventCard[] {
    const ugcCards = [
      ...customWorkshopItems.map((s) => s.card),
      ...remoteWorkshopItems.map((s) => s.card),
      ...DEFAULT_WORKSHOP_SUBMISSIONS.map((s) => s.card),
    ];
    const merged: EventCard[] = [
      ...BASE_CARDS,
      ...savedTombstones,
      ...DEFAULT_TOMBSTONE_CARDS,
      ...ugcCards,
    ];
    const seen = new Set<string>();
    const out: EventCard[] = [];
    for (const c of merged) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        out.push(c);
      }
    }
    return out;
  }

  function getFullAlbumCatalog(): WheelDef[] {
    const list: WheelDef[] = [];
    if (myTrueCard) {
      list.push(trueCardToWheel(myTrueCard));
    }
    list.push(
      ...getHydratedRemoteWheels(),
      ...getHydratedMintedPhantoms(),
      ...tradedExtraWheels,
      ...DEFAULT_PHANTOM_WHEELS,
      ...BASE_WHEELS
    );
    const seen = new Set<string>();
    const unique: WheelDef[] = [];
    for (const w of list) {
      if (!seen.has(w.id)) {
        seen.add(w.id);
        unique.push(w);
      }
    }
    return unique;
  }

  function markWheelsCollected(wheels: readonly WheelDef[]): void {
    let changed = false;
    for (const w of wheels) {
      if (!collectedWheelIds.has(w.id)) {
        collectedWheelIds.add(w.id);
        changed = true;
      }
    }
    if (changed && bridgeRef) {
      void bridgeRef.saveJson(
        STORAGE_KEYS.collectedIds,
        Array.from(collectedWheelIds)
      );
    }
  }

  function dailyBonusClaimKey(): string {
    return `${currentPulse.weather.date}:${currentUser.id}`;
  }

  function syncDailyBonusBadge(): void {
    const claimed = Boolean(dailyPackClaimedMap[dailyBonusClaimKey()]);
    dailyPackDot.hidden = claimed;
    claimDailyPackBtn.textContent = claimed
      ? "再启一匣赐福灵牌"
      : "开启今日赐福灵匣";
  }

  // -------------------------------------------------------------------------
  // 5. Top Bar 道心 HUD & Live Community Ticker
  // -------------------------------------------------------------------------
  function syncNetStatusUi(): void {
    const online = net.isBackendOnline();
    pvpNetBadge.dataset.netLive = String(online);
    pvpNetBadge.textContent = online
      ? remoteCommunityTotal > 0
        ? `全站联机 · ${remoteCommunityTotal} 尊真身在池`
        : "实时联机在线"
      : "本地守擂模式";
  }

  net.onStatusChange(() => {
    syncNetStatusUi();
    refreshLiveFeedPool();
  });

  function refreshLiveFeedPool(): void {
    const baseFeed = getLivePlazaFeed(currentPulse, myTrueCard);
    const remoteItems: LiveFeedItem[] = remoteCommunityCards
      .slice(0, 6)
      .map((card, idx) => ({
        id: `remote-feed-${card.id}-${idx}`,
        username: card.username,
        trustLevel: card.trustLevel,
        avatarSeed: card.avatarSeed,
        actionText: `的真身灵牌【${cleanNoEmoji(card.displayName)}】已入驻全站卡池`,
        rarity: card.rarity,
      }));
    liveFeedItems = [...remoteItems, ...baseFeed];
    liveFeedCursor = 0;
    renderCurrentTickerItem();
  }

  function renderCurrentTickerItem(): void {
    if (liveFeedItems.length === 0) {
      plazaTickerText.textContent = "仙友名录广场在线";
      return;
    }
    const item = liveFeedItems[liveFeedCursor % liveFeedItems.length]!;
    plazaTickerText.textContent = cleanNoEmoji(`@${item.username} ${item.actionText}`);
  }

  function syncRankBadge(): void {
    const saved = leaderboardsBySeed[currentPulse.seed] ?? [];
    const lb =
      remotePveLeaderboard.length > 0
        ? remotePveLeaderboard
        : buildLeaderboard(currentPulse.seed, null, saved);
    const mine = lb.find(
      (entry) => entry.isPlayer || entry.username === currentUser.username
    );
    rankPillLabel.textContent = mine ? `#${mine.rank}` : "金榜";
  }

  function syncTopBar(overrideRep?: number): void {
    if (activeScene === "pvp" && !pvpDuelStage.hidden) {
      if (liveConn && liveView) {
        topStageBadge.textContent = liveView.roomCode
          ? `对撞 #${liveView.roomCode}`
          : "全站速配对撞";
        mountDaoHearts(topHeroHearts, liveView.youState.hp, liveView.youState.maxHp, {
          compact: true,
        });
        const fellowCnt = Math.max(0, liveView.youState.slots.length - 1);
        topSquadPill.textContent = `1本命 · ${fellowCnt}道友`;
        topRepPill.textContent = `第 ${liveView.roundNumber} / ${liveView.maxRounds} 幕`;
        return;
      }
      if (pvpState) {
        topStageBadge.textContent = pvpState.roomCode
          ? `对撞 #${pvpState.roomCode}`
          : "演武对撞";
        mountDaoHearts(
          topHeroHearts,
          pvpState.duel.seatA.hp,
          pvpState.duel.seatA.maxHp,
          { compact: true }
        );
        const fellowCnt = Math.max(0, pvpState.duel.seatA.slots.length - 1);
        topSquadPill.textContent = `1本命 · ${fellowCnt}道友`;
        topRepPill.textContent = `第 ${pvpState.duel.roundNumber} / ${pvpState.duel.maxRounds} 幕`;
        return;
      }
    }

    if (!runState) {
      const previewCard = myTrueCard ?? draftTrueCardPreview;
      const archId = isValidArchetypeId(previewCard.archetypeId)
        ? previewCard.archetypeId
        : "arch_3am_warlord";
      const maxHp = ARCHETYPE_DEFS[archId].maxHp;
      topStageBadge.textContent = "Lv.0 → Lv.1 · 初试锋芒";
      mountDaoHearts(topHeroHearts, maxHp, maxHp, { compact: true });
      topSquadPill.textContent = "1本命 · 0道友";
      topRepPill.textContent = "声望 0";
      return;
    }

    if (runState.phase === "victory") {
      topStageBadge.textContent = "T4 终阶超频";
    } else if (runState.stage >= 4) {
      topStageBadge.textContent = cleanNoEmoji(`无尽 · ${getStageName(runState.stage)}`);
    } else {
      topStageBadge.textContent = cleanNoEmoji(getStageName(runState.stage));
    }

    const heroState = runState.duel?.seatA;
    if (heroState) {
      mountDaoHearts(topHeroHearts, heroState.hp, heroState.maxHp, {
        compact: true,
      });
    } else {
      const leadArch = isValidArchetypeId(runState.wheels[0]?.archetypeId)
        ? runState.wheels[0]!.archetypeId!
        : "arch_3am_warlord";
      const maxHp = ARCHETYPE_DEFS[leadArch].maxHp;
      mountDaoHearts(topHeroHearts, maxHp, maxHp, { compact: true });
    }

    const totalSquad = runState.wheels.length;
    topSquadPill.textContent =
      totalSquad > 0
        ? `1本命 · ${Math.max(0, totalSquad - 1)}道友`
        : "待结缘";

    const shownRep = overrideRep ?? runState.reputation;
    topRepPill.textContent = `声望 ${shownRep.toLocaleString()}`;
  }

  async function syncMyCardAndSquad(opts?: {
    toastOnFirstOnline?: boolean;
  }): Promise<void> {
    const activeTrue =
      myTrueCard ?? trueCardsByUser[currentUser.id] ?? null;
    const squadFighter = buildPlayerFighter();
    const res = await net.syncTrueCardAndSquad({
      trueCard: activeTrue,
      squad: serializeFighter(squadFighter),
    });
    if (!res?.ok) return;

    remoteCommunityTotal = res.totalRegistered;
    syncNetStatusUi();
    if (opts?.toastOnFirstOnline) {
      showGlobalToast("真身灵牌已同步全站卡池 · 其他道友拆匣可抽到你");
    }
  }

  async function refreshRemoteCommunityData(): Promise<void> {
    const [poolRes, lbRes, wsRes] = await Promise.all([
      net.fetchCommunityPool(32),
      net.fetchLeaderboards({ tab: "all", seed: currentPulse.seed }),
      net.fetchWorkshop(),
    ]);

    if (poolRes) {
      remoteCommunityCards = Array.isArray(poolRes.cards) ? poolRes.cards : [];
      remoteCommunitySquads = Array.isArray(poolRes.squads)
        ? poolRes.squads
        : [];
      remoteCommunityTotal =
        typeof poolRes.totalRegistered === "number"
          ? poolRes.totalRegistered
          : remoteCommunityCards.length;
      getHydratedRemoteWheels();
    }

    if (lbRes) {
      if (Array.isArray(lbRes.pve)) {
        remotePveLeaderboard = lbRes.pve;
      }
      if (Array.isArray(lbRes.pvp)) {
        remotePvpLeaderboard = lbRes.pvp;
      }
    }

    if (wsRes) {
      if (Array.isArray(wsRes.submissions)) {
        remoteWorkshopItems = wsRes.submissions;
      }
      if (Array.isArray(wsRes.votedIds)) {
        for (const vid of wsRes.votedIds) {
          votedWorkshopIds.add(vid);
        }
      }
    }

    syncNetStatusUi();
    refreshLiveFeedPool();
    syncRankBadge();

    if (activeScene === "pvp" && !pvpLobbyStage.hidden && pvpWaitPanel.hidden) {
      renderPvpLobby();
    }
    if (!drawerLeaderboard.hidden) {
      renderLeaderboardContent();
    }
    if (!drawerWorkshop.hidden) {
      renderWorkshopDrawerContent();
    }
  }

  function disposePack3dController(): void {
    if (pack3dCtrl) {
      pack3dCtrl.dispose();
      pack3dCtrl = null;
    }
  }

  function clearSweepTimers(refs: ClashTableDomRefs, timers: number[]): void {
    while (timers.length > 0) {
      const id = timers.pop();
      if (id !== undefined) {
        window.clearTimeout(id);
      }
    }
    for (const railEl of [refs.playerRail, refs.rivalRail]) {
      railEl
        .querySelectorAll<HTMLElement>(".clash-rail-slot.is-circuit-firing")
        .forEach((el) => {
          el.classList.remove("is-circuit-firing");
          delete el.dataset.bolt;
        });
    }
    refs.playerPoolDelta.hidden = true;
    refs.rivalPoolDelta.hidden = true;
  }

  function resetClashStageVisuals(
    refs: ClashTableDomRefs,
    stageTiltBucket: Array<() => void>
  ): void {
    flushCleanups(stageTiltBucket);
    clearSweepTimers(
      refs,
      refs.prefix === "pve" ? pveSweepTimers : pvpSweepTimers
    );
    cancelElementAnimations(refs.arenaSlotPlayer);
    cancelElementAnimations(refs.arenaSlotRival);
    cancelElementAnimations(refs.arenaVsCore);
    refs.clashStage.dataset.phase = "pulling";
    refs.clashStage.dataset.winner = "none";
    refs.clashStage.dataset.hitstop = "false";
    delete refs.dropZone.dataset.dragActive;
    refs.dropZone.classList.remove("is-drag-over");
    refs.arenaVsStamp.textContent = "引雷";
    refs.cutinBanner.hidden = true;
  }

  function showScene(target: ActiveScene): void {
    sceneNavSeq += 1;
    const prevScene = activeScene;
    activeScene = target;
    appStage.dataset.scene = target;

    sceneOnboarding.hidden = target !== "onboarding";
    scenePack.hidden = target !== "pack";
    sceneTable.hidden = target !== "table";
    sceneEndgame.hidden = target !== "endgame";
    scenePvp.hidden = target !== "pvp";
    openPvpBtn.classList.toggle("is-active", target === "pvp");

    if (target !== "pack") {
      vfx.clearPackSeam();
      heroPullBanner.hidden = true;
      disposePack3dController();
      flushCleanups(peelTiltCleanups);
    }
    if (target !== "table") {
      pveAnimToken += 1;
      isAnimatingPvE = false;
      flushCleanups(pveRailTiltCleanups);
      resetClashStageVisuals(pveRefs, pveStageTiltCleanups);
    }
    if (target !== "pvp") {
      pvpAnimToken += 1;
      isAnimatingPvP = false;
      flushCleanups(pvpRailTiltCleanups);
      resetClashStageVisuals(pvpRefs, pvpStageTiltCleanups);
      teardownLiveDuel();
    }

    if (prevScene !== target) {
      const targetEl =
        target === "onboarding"
          ? sceneOnboarding
          : target === "pack"
            ? scenePack
            : target === "table"
              ? sceneTable
              : target === "endgame"
                ? sceneEndgame
                : scenePvp;
      playSpringPop(
        targetEl,
        [
          { opacity: 0.72, transform: "translateY(8px) scale(0.992)" },
          { opacity: 1, transform: "translateY(0) scale(1)" },
        ],
        220
      );
    }

    syncTopBar();
  }

  // -------------------------------------------------------------------------
  // 6. Scene 1 — Zero-Friction 16-Archetype & Meme True-Card Studio
  // -------------------------------------------------------------------------
  function cleanUserCardNickname(fallbackTitle: string): string {
    const raw = (currentUser.name || currentUser.username || "")
      .trim()
      .replace(/^@+/, "")
      .replace(/^(?:TLv|Lv)\.?\s*\d+\s*[·\-_:\s]*/i, "")
      .trim();
    return (raw || fallbackTitle).slice(0, 10);
  }

  function normalizeTrueCardForStudio(raw: PlayerTrueCard): PlayerTrueCard {
    const baseDefault = buildDefaultPlayerTrueCard(currentUser);
    const archetypeId: ArchetypeId = isValidArchetypeId(raw.archetypeId)
      ? raw.archetypeId
      : baseDefault.archetypeId!;
    const arch = ARCHETYPE_DEFS[archetypeId];
    const accessoryId: PersonaAccessoryId = isValidAccessoryId(raw.accessoryId)
      ? raw.accessoryId
      : arch.defaultAccessory;
    const foilTint: PersonaFoilTint = isValidFoilTint(raw.foilTint)
      ? raw.foilTint
      : (baseDefault.foilTint ?? "gold");
    const openerIdx =
      typeof raw.openerIdx === "number" && Number.isFinite(raw.openerIdx)
        ? ((Math.trunc(raw.openerIdx) % MEME_OPENERS.length) + MEME_OPENERS.length) %
          MEME_OPENERS.length
        : (baseDefault.openerIdx ?? 0);
    const closerIdx =
      typeof raw.closerIdx === "number" && Number.isFinite(raw.closerIdx)
        ? ((Math.trunc(raw.closerIdx) % MEME_CLOSERS.length) + MEME_CLOSERS.length) %
          MEME_CLOSERS.length
        : (baseDefault.closerIdx ?? 0);
    const displayName = studioUseArchTitle
      ? arch.title.slice(0, 10)
      : cleanUserCardNickname(arch.title);

    return {
      ...baseDefault,
      ...raw,
      username: currentUser.username,
      displayName,
      trustLevel: Math.max(0, Math.min(4, Math.trunc(currentUser.trustLevel))),
      avatarUrl: currentUser.avatarUrl,
      avatarSeed: `true:${currentUser.username}:${arch.id}`,
      rarity: baseDefault.rarity,
      tag: arch.tags[0] ?? "vibe",
      shortSkill: arch.shortSkill,
      quote: composeMemeQuote(openerIdx, closerIdx),
      archetypeId: arch.id,
      pillar: arch.pillar,
      accessoryId,
      foilTint,
      openerIdx,
      closerIdx,
    };
  }

  function syncOnboardingCardMount(animatePop = false): void {
    draftTrueCardPreview = normalizeTrueCardForStudio(draftTrueCardPreview);
    const arch =
      ARCHETYPE_DEFS[draftTrueCardPreview.archetypeId ?? "arch_3am_warlord"];
    const pillarInfo = BUILD_PILLAR_MAP[arch.pillar];

    onboardingKicker.textContent = currentUser.isGuest
      ? `访客本命真身【${arch.title}】（${arch.maxHp}道心 · ${PILLAR_SEAL_CHARS[arch.pillar]}系${cleanNoEmoji(pillarInfo.shortLabel)}）`
      : `@${currentUser.username} · 命格【${arch.title}】（${arch.maxHp}道心 · ${PILLAR_SEAL_CHARS[arch.pillar]}系${cleanNoEmoji(pillarInfo.shortLabel)}）`;

    flushCleanups(onboardingTiltCleanups);
    const previewWheel = trueCardToWheel(draftTrueCardPreview);
    const cardEl = buildHoloCardElement(previewWheel, onboardingTiltCleanups, {
      showQuote: true,
      isHero: true,
    });
    onboardingCardMount.replaceChildren(cardEl);

    if (!runState) {
      syncTopBar();
    }

    if (animatePop) {
      playSpringPop(
        cardEl,
        [
          { transform: "translateY(16px) scale(0.88) rotateY(-10deg)", opacity: 0.5 },
          { transform: "translateY(-3px) scale(1.035) rotateY(2deg)", opacity: 1 },
          { transform: "translateY(0) scale(1) rotateY(0deg)", opacity: 1 },
        ],
        300
      );
    }
  }

  function renderStudioPanel(): void {
    draftTrueCardPreview = normalizeTrueCardForStudio(draftTrueCardPreview);
    const curArchId = draftTrueCardPreview.archetypeId ?? "arch_3am_warlord";
    const curAccId = draftTrueCardPreview.accessoryId ?? "qin_crown";
    const curFoilId = draftTrueCardPreview.foilTint ?? "gold";
    const openerIdx = draftTrueCardPreview.openerIdx ?? 0;
    const closerIdx = draftTrueCardPreview.closerIdx ?? 0;

    studioNameToggleBtn.textContent = studioUseArchTitle
      ? "冠名：命格"
      : "冠名：昵称";
    studioNameToggleBtn.classList.toggle("is-arch-title", studioUseArchTitle);

    studioTabArchBtn.classList.toggle("is-active", studioTab === "arch");
    studioTabArchBtn.setAttribute("aria-selected", String(studioTab === "arch"));
    studioTabMemeBtn.classList.toggle("is-active", studioTab === "meme");
    studioTabMemeBtn.setAttribute("aria-selected", String(studioTab === "meme"));
    studioTabCosmeticBtn.classList.toggle("is-active", studioTab === "cosmetic");
    studioTabCosmeticBtn.setAttribute(
      "aria-selected",
      String(studioTab === "cosmetic")
    );

    studioPaneArch.hidden = studioTab !== "arch";
    studioPaneMeme.hidden = studioTab !== "meme";
    studioPaneCosmetic.hidden = studioTab !== "cosmetic";

    studioPillarRow.replaceChildren();
    for (const p of BUILD_PILLARS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `studio-pillar-pill${p.id === studioPillar ? " is-active" : ""}`;
      btn.dataset.pillar = p.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(p.id === studioPillar));
      btn.textContent = `${PILLAR_SEAL_CHARS[p.id]} · ${cleanNoEmoji(p.shortLabel)}`;
      btn.addEventListener("click", () => {
        audio.playMicroSwitch();
        studioPillar = p.id;
        renderStudioPanel();
      });
      studioPillarRow.appendChild(btn);
    }

    studioPillarGuide.textContent = cleanNoEmoji(BUILD_PILLAR_MAP[studioPillar].guide);

    studioArchGrid.replaceChildren();
    const pillarArchs = ARCHETYPE_LIST.filter((a) => a.pillar === studioPillar);
    for (const arch of pillarArchs) {
      const isSel = arch.id === curArchId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `studio-arch-btn${isSel ? " is-selected" : ""}`;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(isSel));
      btn.title = `${arch.title} (${arch.maxHp}道心) — 电路特性【${arch.heroSkillName}】：${cleanNoEmoji(arch.shortSkill)} ｜ ★2 蜕变：${cleanNoEmoji(arch.star2Short)}`;

      const head = document.createElement("div");
      head.className = "studio-arch-btn__top";

      const titleSpan = document.createElement("span");
      titleSpan.className = "studio-arch-btn__title";
      titleSpan.textContent = cleanNoEmoji(arch.title);

      const roleSpan = document.createElement("span");
      roleSpan.className = "studio-arch-btn__role";
      roleSpan.dataset.role = arch.maxHp >= 5 ? "mult" : "base";
      roleSpan.appendChild(
        createDaoHeartBarElement(arch.maxHp, arch.maxHp, { compact: true })
      );

      head.append(titleSpan, roleSpan);

      const skillSpan = document.createElement("span");
      skillSpan.className = "studio-arch-btn__skill";
      skillSpan.textContent = cleanNoEmoji(arch.shortSkill);

      btn.append(head, skillSpan);
      btn.addEventListener("click", () => {
        void audio.unlock();
        audio.playHoloFlip(draftTrueCardPreview.rarity);
        draftTrueCardPreview = normalizeTrueCardForStudio({
          ...draftTrueCardPreview,
          archetypeId: arch.id,
          pillar: arch.pillar,
          accessoryId: arch.defaultAccessory,
        });
        renderStudioPanel();
        syncOnboardingCardMount(true);
      });
      studioArchGrid.appendChild(btn);
    }

    const selectedArch = ARCHETYPE_DEFS[curArchId];
    const pillarLabel = BUILD_PILLAR_MAP[selectedArch.pillar].label;
    studioArchHeroLine.textContent = `本命命格 (${selectedArch.maxHp}道心 · ${PILLAR_SEAL_CHARS[selectedArch.pillar]}系${cleanNoEmoji(pillarLabel)})：★3 满星晋升额外 +2 道心`;
    studioArchAssistLine.textContent = `电路特性【${cleanNoEmoji(selectedArch.heroSkillName)}】：${cleanNoEmoji(selectedArch.shortSkill)}`;
    studioArchCardLine.textContent = `★2 蜕变强化：${cleanNoEmoji(selectedArch.star2Short)} ｜ ★3 质变：${cleanNoEmoji(selectedArch.star3Short)}`;

    memeOpenerText.textContent = `上半句 (${openerIdx + 1}/${MEME_OPENERS.length})：${cleanNoEmoji(MEME_OPENERS[openerIdx] ?? "")}`;
    memeCloserText.textContent = `下半句 (${closerIdx + 1}/${MEME_CLOSERS.length})：${cleanNoEmoji(MEME_CLOSERS[closerIdx] ?? "")}`;
    memeComposedPreview.textContent = `「${cleanNoEmoji(draftTrueCardPreview.quote)}」`;

    studioAccessoryGrid.replaceChildren();
    for (const acc of PERSONA_ACCESSORIES) {
      const isSel = acc.id === curAccId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `studio-cosmetic-btn${isSel ? " is-selected" : ""}`;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(isSel));
      btn.textContent = cleanNoEmoji(acc.label);
      btn.addEventListener("click", () => {
        audio.playMicroSwitch();
        draftTrueCardPreview = normalizeTrueCardForStudio({
          ...draftTrueCardPreview,
          accessoryId: acc.id,
        });
        renderStudioPanel();
        syncOnboardingCardMount(false);
      });
      studioAccessoryGrid.appendChild(btn);
    }

    studioFoilRow.replaceChildren();
    for (const foil of PERSONA_FOILS) {
      const isSel = foil.id === curFoilId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `studio-foil-btn${isSel ? " is-selected" : ""}`;
      btn.dataset.foil = foil.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(isSel));

      const dot = document.createElement("span");
      dot.className = "foil-dot";
      dot.dataset.foil = foil.id;

      const label = document.createElement("span");
      label.textContent = cleanNoEmoji(foil.label);

      btn.append(dot, label);
      btn.addEventListener("click", () => {
        audio.playMicroSwitch();
        draftTrueCardPreview = normalizeTrueCardForStudio({
          ...draftTrueCardPreview,
          foilTint: foil.id,
        });
        renderStudioPanel();
        syncOnboardingCardMount(false);
      });
      studioFoilRow.appendChild(btn);
    }
  }

  function setStudioOpen(open: boolean): void {
    studioOpen = open;
    personaStudioPanel.hidden = !open;
    sceneOnboarding.classList.toggle("is-studio-open", open);
    togglePersonaStudioBtn.setAttribute("aria-expanded", String(open));
    togglePersonaStudioBtn.textContent = open
      ? "收起定制仙坊"
      : "定制十六命格与法相";
    if (open) {
      renderStudioPanel();
    }
  }

  function setStudioTab(tab: StudioSubTab): void {
    studioTab = tab;
    renderStudioPanel();
  }

  function cycleMemePart(part: "opener" | "closer", delta: -1 | 1): void {
    const curOpener = draftTrueCardPreview.openerIdx ?? 0;
    const curCloser = draftTrueCardPreview.closerIdx ?? 0;
    const nextOpener =
      part === "opener"
        ? (curOpener + delta + MEME_OPENERS.length) % MEME_OPENERS.length
        : curOpener;
    const nextCloser =
      part === "closer"
        ? (curCloser + delta + MEME_CLOSERS.length) % MEME_CLOSERS.length
        : curCloser;

    draftTrueCardPreview = normalizeTrueCardForStudio({
      ...draftTrueCardPreview,
      openerIdx: nextOpener,
      closerIdx: nextCloser,
    });
    if (studioOpen) {
      renderStudioPanel();
    }
    syncOnboardingCardMount(false);
  }

  function randomizeMemeOnly(): void {
    const nextOpener = Math.floor(Math.random() * MEME_OPENERS.length);
    const nextCloser = Math.floor(Math.random() * MEME_CLOSERS.length);
    draftTrueCardPreview = normalizeTrueCardForStudio({
      ...draftTrueCardPreview,
      openerIdx: nextOpener,
      closerIdx: nextCloser,
    });
    if (studioOpen) {
      renderStudioPanel();
    }
    syncOnboardingCardMount(true);
  }

  function randomizeDraftTrueCard(): void {
    onboardingVariantIdx += 1;
    const curArchId = draftTrueCardPreview.archetypeId;
    const candidates = ARCHETYPE_LIST.filter((a) => a.id !== curArchId);
    const pickedArch =
      candidates[Math.floor(Math.random() * candidates.length)] ??
      ARCHETYPE_LIST[onboardingVariantIdx % ARCHETYPE_LIST.length]!;
    const pickedAcc =
      Math.random() < 0.55
        ? pickedArch.defaultAccessory
        : PERSONA_ACCESSORIES[
            Math.floor(Math.random() * PERSONA_ACCESSORIES.length)
          ]!.id;
    const pickedFoil =
      PERSONA_FOILS[Math.floor(Math.random() * PERSONA_FOILS.length)]!.id;
    const nextOpener = Math.floor(Math.random() * MEME_OPENERS.length);
    const nextCloser = Math.floor(Math.random() * MEME_CLOSERS.length);

    studioPillar = pickedArch.pillar;
    draftTrueCardPreview = normalizeTrueCardForStudio({
      ...draftTrueCardPreview,
      archetypeId: pickedArch.id,
      pillar: pickedArch.pillar,
      accessoryId: pickedAcc,
      foilTint: pickedFoil,
      openerIdx: nextOpener,
      closerIdx: nextCloser,
    });

    if (studioOpen) {
      renderStudioPanel();
    }
    syncOnboardingCardMount(true);
  }

  function rebuildOnboardingPreview(): void {
    draftTrueCardPreview = normalizeTrueCardForStudio(
      buildDefaultPlayerTrueCard(currentUser)
    );
    studioPillar = draftTrueCardPreview.pillar ?? "berserk";
    if (studioOpen) {
      renderStudioPanel();
    }
    syncOnboardingCardMount(true);
  }

  function openOnboardingScene(autoExpandStudio = false): void {
    const existing = trueCardsByUser[currentUser.id];
    if (existing) {
      const existingArch = isValidArchetypeId(existing.archetypeId)
        ? ARCHETYPE_DEFS[existing.archetypeId]
        : null;
      studioUseArchTitle = Boolean(
        existingArch && existing.displayName === existingArch.title.slice(0, 10)
      );
      draftTrueCardPreview = normalizeTrueCardForStudio(existing);
      studioPillar = draftTrueCardPreview.pillar ?? "berserk";
      setStudioOpen(autoExpandStudio);
      syncOnboardingCardMount(true);
    } else {
      studioUseArchTitle = false;
      draftTrueCardPreview = normalizeTrueCardForStudio(
        buildDefaultPlayerTrueCard(currentUser)
      );
      studioPillar = draftTrueCardPreview.pillar ?? "berserk";
      setStudioOpen(autoExpandStudio);
      syncOnboardingCardMount(true);
    }
    showScene("onboarding");
  }

  async function confirmMyTrueCard(): Promise<void> {
    void audio.unlock();
    const finalized = normalizeTrueCardForStudio(draftTrueCardPreview);

    myTrueCard = finalized;
    trueCardsByUser[currentUser.id] = finalized;

    const myWheel = trueCardToWheel(finalized);
    markWheelsCollected([myWheel]);
    pvpLineupWheels = buildDefaultPvpSquad();
    audio.playHoloFlip(finalized.rarity);

    if (!isReducedMotion()) {
      playSpringPop(
        onboardingCardMount,
        [
          { transform: "translateY(0) scale(1)" },
          { transform: "translateY(-14px) scale(1.06)" },
        ],
        140
      );
    }

    if (bridgeRef) {
      await bridgeRef.saveJson(STORAGE_KEYS.trueCardsByUser, trueCardsByUser);
    }

    void syncMyCardAndSquad({ toastOnFirstOnline: true });
    refreshLiveFeedPool();
    openPackStage("starter");
  }

  // -------------------------------------------------------------------------
  // 7. Scene 2 — WebGL2 3D Pillow-Foil Pack + Stack Slow-Peel + Holo Fan
  // -------------------------------------------------------------------------
  function clearPackFlipTimers(): void {
    while (packFlipTimers.length > 0) {
      const id = packFlipTimers.pop();
      if (id !== undefined) {
        window.clearTimeout(id);
      }
    }
  }

  function syncPackVariantLabel(): void {
    packVariantLabel.textContent = `择匣 ${packVariantIdx + 1} / 3`;
  }

  function ensureCommunityCardInPack(
    rolled: WheelDef[],
    packSeed: string
  ): WheelDef[] {
    if (rolled.length === 0) return rolled;
    const remoteWheels = getHydratedRemoteWheels();
    if (remoteWheels.length === 0) return rolled;

    const alreadyHasCommunity = rolled.some(
      (w) => remoteSyncedWheelIds.has(w.id) || Boolean(w.fellow?.isPlayerCast)
    );
    if (alreadyHasCommunity) return rolled;

    let h = 2166136261 >>> 0;
    for (let i = 0; i < packSeed.length; i++) {
      h ^= packSeed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const communityPick = remoteWheels[(h >>> 0) % remoteWheels.length]!;
    if (rolled.some((w) => w.id === communityPick.id)) return rolled;

    const out = [...rolled];
    let replaceIdx = out.findIndex((w) => w.rarity !== "legendary");
    if (replaceIdx < 0) {
      replaceIdx = out.length - 1;
    }
    out[replaceIdx] = communityPick;
    return out;
  }

  function rollCardsForCurrentVariant(
    mode: PackContextMode,
    variantIdx: number
  ): WheelDef[] {
    const pool = getActiveWheelPool();
    if (mode === "breakthrough" && runState) {
      return runState.draftOptions.length > 0
        ? [...runState.draftOptions]
        : ensureCommunityCardInPack(
            rollBoosterPack(`${runState.seed}:stage:${runState.stage}`, "lv2", pool),
            `${runState.seed}:stage:${runState.stage}`
          );
    }
    if (mode === "starter") {
      const packSeed =
        gameMode === "daily"
          ? `${currentPulse.seed}:starter:${currentUser.id}`
          : `${currentPulse.seed}:free-starter:${starterPackNonce}:v${variantIdx}`;
      return ensureCommunityCardInPack(
        rollBoosterPack(packSeed, "starter", pool),
        packSeed
      );
    }
    const dailySeed = `${currentPulse.seed}:daily:${currentUser.id}:${dailyPackNonce}:v${variantIdx}`;
    return ensureCommunityCardInPack(
      rollBoosterPack(dailySeed, "daily", pool),
      dailySeed
    );
  }

  function openPackStage(mode: PackContextMode): void {
    clearPackFlipTimers();
    disposePack3dController();
    flushCleanups(peelTiltCleanups);
    flushCleanups(packTiltCleanups);
    vfx.clearPackSeam();

    packContext = mode;
    packVariantIdx = 0;
    packBurstDone = false;
    peelStepIdx = 0;
    syncPackVariantLabel();

    packSealedStage.hidden = false;
    packPeelStage.hidden = true;
    packRevealStage.hidden = true;

    const rawWeatherTitle = cleanNoEmoji(currentPulse.weather.title.trim());
    const weatherShort = rawWeatherTitle.includes("·")
      ? rawWeatherTitle.split("·")[1]!.trim()
      : rawWeatherTitle;

    let visualTier: PackVisualTier = "starter";
    let packSubtitle = "内含 3 尊 星海牌手全息灵牌";

    if (mode === "starter") {
      starterPackNonce += 1;
      visualTier = "starter";
      packBaseTitle = "结缘初入玄匣包";
      packStageKicker.textContent = "新局启程 · 360° 把玩选匣并右划金线启封";
    } else if (mode === "breakthrough" && runState) {
      visualTier =
        runState.stage >= 3 ? "lv3" : runState.stage === 2 ? "lv2" : "lv1";
      const nextStageLabel = cleanNoEmoji(getStageName(runState.stage + 1));
      packStageKicker.textContent = `破阵过关【${cleanNoEmoji(getStageName(runState.stage))}】→ 备战【${nextStageLabel}】`;
      packBaseTitle =
        runState.stage >= 4
          ? "无尽天劫黑金包"
          : visualTier === "lv3"
            ? "Lv.3 镇宗黑金包"
            : visualTier === "lv2"
              ? "Lv.2 紫霄星芒包"
              : "Lv.1 玄铁补给包";
      packSubtitle = "同命格结义晋升 ★2 / ★3 · 齐聚同宗激发道心共鸣";
    } else {
      dailyPackNonce += 1;
      visualTier = "daily";
      packBaseTitle = "今日墨金加赠包";
      packStageKicker.textContent = "今日仙缘福利 · 免费全息珍藏加赠包";
      packSubtitle = "3 尊高罕全息灵牌拆封即入你的全站名录";
    }

    currentPackCards = rollCardsForCurrentVariant(mode, packVariantIdx);
    currentPackHighestRarity = pickHighestRarity(currentPackCards);

    showScene("pack");
    pack3dMount.replaceChildren();

    pack3dCtrl = mountPack3DStage({
      container: pack3dMount,
      tier: visualTier,
      title: packBaseTitle,
      subtitle: packSubtitle,
      weatherChip: weatherShort,
      highestRarity: currentPackHighestRarity,
      packVariantIndex: packVariantIdx,
      reducedMotion: isReducedMotion(),
      onSpin: (velocity) => {
        void audio.unlock();
        audio.playPackSpin(velocity);
      },
      onTearProgress: (progress01) => {
        void audio.unlock();
        audio.playPackTear(progress01);
      },
      onTearComplete: () => {
        completePackBurst();
      },
    });

    playSpringPop(
      pack3dMount,
      [
        { transform: "translateY(14px) scale(0.95)", opacity: 0.65 },
        { transform: "translateY(0) scale(1)", opacity: 1 },
      ],
      260
    );
  }

  function cyclePackVariant(delta: -1 | 1): void {
    if (packBurstDone || packSealedStage.hidden) return;
    void audio.unlock();
    packVariantIdx = (packVariantIdx + delta + 3) % 3;
    syncPackVariantLabel();

    if (
      (packContext === "starter" && gameMode === "free") ||
      packContext === "daily"
    ) {
      currentPackCards = rollCardsForCurrentVariant(packContext, packVariantIdx);
      currentPackHighestRarity = pickHighestRarity(currentPackCards);
    }

    const suffix = ["甲号封口", "乙号封口", "丙号封口"][packVariantIdx] ?? "";
    pack3dCtrl?.setPackVariant(packVariantIdx, `${packBaseTitle} · ${suffix}`);
    audio.playPackSpin(0.62);
  }

  function completePackBurst(): void {
    if (packBurstDone) return;
    packBurstDone = true;
    vfx.clearPackSeam();

    const [fallbackX, fallbackY] = stageCenterCoords(0.42);
    const rect = pack3dMount.getBoundingClientRect();
    const cx = rect.width > 0 ? rect.left + rect.width * 0.5 : fallbackX;
    const cy = rect.height > 0 ? rect.top + rect.height * 0.34 : fallbackY;

    audio.playPackBurst(currentPackHighestRarity);
    vfx.flashStage(
      currentPackHighestRarity,
      currentPackHighestRarity === "legendary"
        ? 0.78
        : currentPackHighestRarity === "phantom"
          ? 0.64
          : 0.48
    );
    vfx.shakeStage(
      currentPackHighestRarity === "legendary" || currentPackHighestRarity === "phantom"
        ? "heavy"
        : "medium"
    );
    vfx.burstAt(
      cx,
      cy,
      currentPackHighestRarity,
      currentPackHighestRarity === "legendary" ? 96 : 72
    );

    disposePack3dController();

    if (isReducedMotion() || currentPackCards.length <= 1) {
      revealFannedPackCards(true);
    } else {
      openPackPeelStage();
    }
  }

  function triggerHeroSpotlightForCard(
    card: WheelDef,
    holoEl: HTMLElement | null,
    layerEl?: HTMLElement | null
  ): void {
    const mergeInfo = checkCandidateMergeInfo(card);
    const isSpotlight = mergeInfo !== null || card.rarity !== "common";
    if (!isSpotlight) {
      heroPullBanner.hidden = true;
      return;
    }

    let spotlightKind: "rare" | "phantom" | "legendary" | "merge" = "rare";
    let badgeText = "稀有道友现世";
    if (mergeInfo) {
      spotlightKind = "merge";
      badgeText = mergeInfo.isSwornMerge
        ? `同命格结义 → 晋升 ★${mergeInfo.nextStar}`
        : `同名共鸣 → 晋升 ★${mergeInfo.nextStar}`;
    } else if (card.rarity === "legendary") {
      spotlightKind = "legendary";
      badgeText = "镇站传说出世";
    } else if (card.rarity === "phantom") {
      spotlightKind = "phantom";
      badgeText = "道友真身降临";
    }

    heroPullBanner.dataset.spotlight = spotlightKind;
    heroPullBanner.dataset.rarity = card.rarity;
    heroPullBadge.textContent = badgeText;
    heroPullName.textContent = `【${cleanNoEmoji(card.name)}】`;
    heroPullBanner.hidden = false;

    playSpringPop(
      heroPullBanner,
      [
        { transform: "translateX(-50%) translateY(-10px) scale(0.84)", opacity: 0 },
        { transform: "translateX(-50%) translateY(2px) scale(1.07)", opacity: 1 },
        { transform: "translateX(-50%) translateY(0) scale(1)", opacity: 1 },
      ],
      320
    );

    layerEl?.classList.add("is-hero-spotlight");
    if (holoEl) {
      holoEl.classList.add("is-hero-zoom", "is-spotlight");
      playSpringPop(
        holoEl,
        [
          { transform: "scale(0.9) rotateY(-9deg)" },
          { transform: "scale(1.12) rotateY(2deg)" },
          { transform: "scale(1) rotateY(0deg)" },
        ],
        400
      );
    }

    audio.playHeroSpotlight(card.rarity);
    vfx.flashStage(
      card.rarity,
      card.rarity === "legendary" ? 0.68 : card.rarity === "phantom" ? 0.52 : 0.36
    );
    vfx.shakeStage(
      card.rarity === "legendary" || card.rarity === "phantom" ? "medium" : "light"
    );
  }

  function openPackPeelStage(): void {
    packSealedStage.hidden = true;
    packPeelStage.hidden = false;
    packRevealStage.hidden = true;
    heroPullBanner.hidden = true;
    peelStepIdx = 0;
    renderPeelStackCurrent();
  }

  function renderPeelStackCurrent(): void {
    flushCleanups(peelTiltCleanups);
    packPeelStack.replaceChildren();

    const remaining = currentPackCards.slice(peelStepIdx);
    if (remaining.length === 0) {
      heroPullBanner.hidden = true;
      revealFannedPackCards(true);
      return;
    }

    packPeelKicker.textContent =
      remaining.length > 1
        ? `慢搓顶牌窥探下张罕贵灵光 · 或轻点揭开 (${peelStepIdx + 1} / ${currentPackCards.length})`
        : `压轴灵牌已现世 · 轻点展开三卡扇面 (${currentPackCards.length} / ${currentPackCards.length})`;

    peelNextCardBtn.textContent =
      remaining.length > 1 ? "揭开此牌" : "展开选牌扇面";

    let topLayerEl: HTMLElement | null = null;
    let topHoloEl: HTMLElement | null = null;

    for (let i = remaining.length - 1; i >= 0; i--) {
      const card = remaining[i]!;
      const layer = document.createElement("div");
      layer.className = "peel-card-layer";
      layer.dataset.depth = String(Math.min(2, i));
      layer.dataset.peekRarity = card.rarity;

      const holoEl = buildHoloCardElement(card, peelTiltCleanups, {
        showQuote: true,
        interactive: i === 0 && remaining.length === 1,
      });
      layer.appendChild(holoEl);
      packPeelStack.appendChild(layer);

      if (i === 0) {
        topLayerEl = layer;
        topHoloEl = holoEl;
      }
    }

    const activeTopCard = remaining[0];
    if (activeTopCard) {
      triggerHeroSpotlightForCard(activeTopCard, topHoloEl, topLayerEl);
    }
  }

  function advancePeelCard(): void {
    if (packPeelStage.hidden) return;
    const topCard = currentPackCards[peelStepIdx];
    if (topCard) {
      audio.playHoloFlip(topCard.rarity);
      const r = packPeelStack.getBoundingClientRect();
      if (r.width > 0) {
        vfx.burstAt(r.left + r.width * 0.5, r.top + r.height * 0.42, topCard.rarity, 26);
      }
    }

    peelStepIdx += 1;
    if (peelStepIdx >= currentPackCards.length) {
      flushCleanups(peelTiltCleanups);
      revealFannedPackCards(true);
      return;
    }

    renderPeelStackCurrent();
  }

  function isSwornArchPair(existing: WheelDef, candidate: WheelDef): boolean {
    const baseA = existing.id.replace(/-star\d+$/, "");
    const baseB = candidate.id.replace(/-star\d+$/, "");
    if (baseA === baseB) return false;
    if (
      Boolean(existing.fellow?.username) &&
      existing.fellow?.username === candidate.fellow?.username
    ) {
      return false;
    }
    return true;
  }

  function checkCandidateMergeInfo(candidate: WheelDef): {
    mergeSlot: number;
    nextStar: 2 | 3;
    isSwornMerge: boolean;
  } | null {
    if (packContext === "breakthrough" && runState) {
      const idx = findMergeSlotIndex(runState.wheels, candidate);
      if (idx >= 0) {
        const target = runState.wheels[idx]!;
        const curStar = target.starLevel ?? 1;
        return {
          mergeSlot: idx,
          nextStar: Math.min(3, curStar + 1) as 2 | 3,
          isSwornMerge: isSwornArchPair(target, candidate),
        };
      }
    } else if (packContext === "starter") {
      const activeTrue =
        myTrueCard ??
        trueCardsByUser[currentUser.id] ??
        buildDefaultPlayerTrueCard(currentUser);
      const myWheel = trueCardToWheel(activeTrue);
      if (findMergeSlotIndex([myWheel], candidate) >= 0) {
        return {
          mergeSlot: 0,
          nextStar: 2,
          isSwornMerge: isSwornArchPair(myWheel, candidate),
        };
      }
    }
    return null;
  }

  function renderReplaceSlotPills(): void {
    const allOptionsMerge =
      packContext === "breakthrough" &&
      runState !== null &&
      currentPackCards.length > 0 &&
      currentPackCards.every((c) => findMergeSlotIndex(runState!.wheels, c) >= 0);

    if (
      packContext !== "breakthrough" ||
      !runState ||
      runState.wheels.length < MAX_WHEELS ||
      allOptionsMerge
    ) {
      packReplaceBar.hidden = true;
      packReplaceSlots.replaceChildren();
      return;
    }

    if (selectedReplaceSlot < 0 || selectedReplaceSlot >= runState.wheels.length) {
      selectedReplaceSlot = runState.wheels.length > 1 ? 1 : 0;
    }

    packReplaceBar.hidden = false;
    packReplaceSlots.replaceChildren();

    runState.wheels.forEach((w, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `replace-pill-btn${idx === selectedReplaceSlot ? " is-selected" : ""}`;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(idx === selectedReplaceSlot));
      const starMark = (w.starLevel ?? 1) > 1 ? `★${w.starLevel}` : "";
      const rolePrefix = idx === 0 ? "本命" : `道友${idx}`;
      btn.textContent = `${rolePrefix} · ${cleanNoEmoji(w.name)}${starMark}`;
      btn.addEventListener("click", () => {
        audio.playMicroSwitch();
        selectedReplaceSlot = idx;
        renderReplaceSlotPills();
      });
      packReplaceSlots.appendChild(btn);
    });
  }

  function revealFannedPackCards(alreadyRevealed = false): void {
    clearPackFlipTimers();
    flushCleanups(peelTiltCleanups);
    heroPullBanner.hidden = true;
    packSealedStage.hidden = true;
    packPeelStage.hidden = true;
    packRevealStage.hidden = false;
    flushCleanups(packTiltCleanups);
    packFanGrid.replaceChildren();

    markWheelsCollected(currentPackCards);

    if (packContext === "daily") {
      for (const c of currentPackCards) {
        if (!tradedExtraWheels.some((x) => x.id === c.id)) {
          tradedExtraWheels.push(c);
        }
      }
      packPickPrompt.textContent =
        "三尊全息灵牌已收入名录（点选牌面可开启 3D 巨幅鉴赏）";
      packReplaceBar.hidden = true;
      skipDraftTeaBtn.hidden = true;
      finishDailyPackBtn.hidden = false;
    } else if (packContext === "breakthrough") {
      packPickPrompt.textContent =
        "择 1 尊道友编入串联电路 · 同命格结义晋升 ★2/★3（数字键 1 / 2 / 3 速选）";
      selectedReplaceSlot = runState && runState.wheels.length > 1 ? 1 : 0;
      renderReplaceSlotPills();
      skipDraftTeaBtn.hidden = false;
      finishDailyPackBtn.hidden = true;
    } else {
      packPickPrompt.textContent =
        "择 1 尊道友领衔结缘 · 自动补齐 1▸2▸3 三槽串联电路（数字键 1 / 2 / 3 速选）";
      packReplaceBar.hidden = true;
      skipDraftTeaBtn.hidden = true;
      finishDailyPackBtn.hidden = true;
    }

    const slotEls: HTMLElement[] = [];

    currentPackCards.forEach((card, idx) => {
      const slot = document.createElement("div");
      slot.className = alreadyRevealed
        ? "pack-card-slot"
        : "pack-card-slot is-facedown";
      slot.setAttribute("role", "listitem");
      slot.tabIndex = 0;

      const mergeInfo = checkCandidateMergeInfo(card);
      if (mergeInfo) {
        const mergeBadge = document.createElement("span");
        mergeBadge.className = mergeInfo.isSwornMerge
          ? "merge-star-badge is-sworn-merge"
          : "merge-star-badge";
        mergeBadge.textContent = mergeInfo.isSwornMerge
          ? `同命格结义 → ★${mergeInfo.nextStar}`
          : `共鸣升星 ★${mergeInfo.nextStar}`;
        slot.appendChild(mergeBadge);
      }

      slot.setAttribute(
        "aria-label",
        `第 ${idx + 1} 张全息灵牌：${RARITY_BADGE_TEXT[card.rarity]} ${cleanNoEmoji(card.name)}${mergeInfo ? ` 可升星至${mergeInfo.nextStar}星` : ""}`
      );

      const flipper = document.createElement("div");
      flipper.className = "pack-card-flipper";

      const front = document.createElement("div");
      front.className = "pack-card-front";
      const fanHoloEl = buildHoloCardElement(card, packTiltCleanups, {
        showQuote: true,
      });
      if (mergeInfo || card.rarity === "legendary" || card.rarity === "phantom") {
        fanHoloEl.classList.add("is-spotlight");
      }
      front.appendChild(fanHoloEl);

      const back = document.createElement("div");
      back.className = "pack-card-back";
      back.setAttribute("aria-hidden", "true");
      back.textContent = "VOLT CIRCUIT";

      flipper.append(front, back);
      slot.appendChild(flipper);

      const handleCardActivate = () => {
        if (slot.classList.contains("is-facedown")) {
          slot.classList.remove("is-facedown");
          audio.playHoloFlip(card.rarity);
          checkAllPackCardsFlipped();
          return;
        }
        handlePackCardPick(idx);
      };

      slot.addEventListener("click", handleCardActivate);
      slot.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          handleCardActivate();
        }
      });

      slotEls.push(slot);
      packFanGrid.appendChild(slot);

      if (alreadyRevealed) {
        playSpringPop(
          slot,
          [
            { transform: "translateY(14px) scale(0.93)", opacity: 0.5 },
            { transform: "translateY(0) scale(1)", opacity: 1 },
          ],
          240 + idx * 55
        );
      }
    });

    if (alreadyRevealed) {
      flipAllPackBtn.hidden = true;
      return;
    }

    flipAllPackBtn.hidden = false;
    const baseDelay = isReducedMotion() ? 20 : 120;
    const stepDelay = isReducedMotion() ? 30 : 155;

    slotEls.forEach((slotEl, idx) => {
      const timerId = window.setTimeout(() => {
        if (slotEl.classList.contains("is-facedown")) {
          slotEl.classList.remove("is-facedown");
          const card = currentPackCards[idx];
          if (card) {
            audio.playHoloFlip(card.rarity);
          }
          checkAllPackCardsFlipped();
        }
      }, baseDelay + idx * stepDelay);
      packFlipTimers.push(timerId);
    });
  }

  function checkAllPackCardsFlipped(): void {
    const remaining = packFanGrid.querySelectorAll(".pack-card-slot.is-facedown").length;
    if (remaining === 0) {
      flipAllPackBtn.hidden = true;
    }
  }

  function flipAllPackCardsImmediate(): void {
    clearPackFlipTimers();
    const slots = packFanGrid.querySelectorAll<HTMLElement>(".pack-card-slot.is-facedown");
    slots.forEach((slotEl) => {
      slotEl.classList.remove("is-facedown");
    });
    audio.playHoloFlip(currentPackHighestRarity);
    flipAllPackBtn.hidden = true;
  }

  function handlePackCardPick(index: number): void {
    const picked = currentPackCards[index];
    if (!picked) return;

    if (packContext === "daily") {
      openJumboCard(picked);
      return;
    }

    void audio.unlock();
    const mergeInfo = checkCandidateMergeInfo(picked);

    const slotNodes = packFanGrid.querySelectorAll<HTMLElement>(".pack-card-slot");
    const chosenNode = slotNodes[index];
    if (chosenNode) {
      const r = chosenNode.getBoundingClientRect();
      vfx.burstAt(r.left + r.width * 0.5, r.top + r.height * 0.4, picked.rarity, 36);
    }

    if (packContext === "starter") {
      const activeTrueCard =
        myTrueCard ??
        trueCardsByUser[currentUser.id] ??
        buildDefaultPlayerTrueCard(currentUser);
      myTrueCard = activeTrueCard;
      const myWheel = trueCardToWheel(activeTrueCard);
      const isStarterMerge = findMergeSlotIndex([myWheel], picked) >= 0;
      const baseSquad: WheelDef[] = isStarterMerge
        ? [upgradeWheelStar(myWheel, picked)]
        : [myWheel, picked];

      currentPackCards.forEach((cand, i) => {
        if (i === index || baseSquad.length >= MIN_STARTER_SQUAD_SIZE) return;
        if (findMergeSlotIndex(baseSquad, cand) >= 0) return;
        if (baseSquad.some((w) => w.id === cand.id)) return;
        baseSquad.push(cand);
      });

      const seed =
        gameMode === "daily"
          ? currentPulse.seed
          : makeFreeSeed(currentPulse.seed);
      const activePool = getActiveWheelPool();
      const starterSquad = ensureMinimumStarterSquad(
        baseSquad,
        seed,
        activePool,
        MIN_STARTER_SQUAD_SIZE
      );
      markWheelsCollected(starterSquad);

      if (isStarterMerge) {
        audio.playStarUpgrade(2);
      } else {
        audio.playMicroSwitch();
      }

      runState = createRun({
        seed,
        mode: gameMode,
        user: currentUser,
        pulse: currentPulse,
        cardPool: getActiveCardPool(),
        wheelPool: activePool,
        starterWheels: starterSquad,
      });
      pvpLineupWheels = buildDefaultPvpSquad();
      void syncMyCardAndSquad();

      enterPlayTableScene(
        isStarterMerge
          ? mergeInfo?.isSwornMerge
            ? `同命格结义 · 本命直升 ★2 · 1▸2▸3 三槽电路成阵`
            : `本命共鸣 ·【${cleanNoEmoji(myWheel.name)}】直升 ★2 · 三槽电路成阵`
          : `道友 @${picked.fellow?.username ?? cleanNoEmoji(picked.name)} 入列 · 1▸2▸3 三槽串联电路启程`,
        true
      );
      return;
    }

    if (packContext === "breakthrough" && runState && runState.phase === "drafting") {
      const replaceIdx =
        runState.wheels.length >= MAX_WHEELS ? selectedReplaceSlot : undefined;
      const targetBeforeMerge =
        mergeInfo !== null ? runState.wheels[mergeInfo.mergeSlot] : undefined;
      runState = applyDraft(
        runState,
        index,
        replaceIdx,
        getActiveCardPool(),
        getActiveWheelPool()
      );
      markWheelsCollected(runState.wheels);
      pvpLineupWheels = buildDefaultPvpSquad();
      void syncMyCardAndSquad();

      if (mergeInfo) {
        audio.playStarUpgrade(mergeInfo.nextStar);
        enterPlayTableScene(
          mergeInfo.isSwornMerge
            ? `同命格结义 ·【${cleanNoEmoji(targetBeforeMerge?.name ?? picked.name)}】携 @${picked.fellow?.username ?? cleanNoEmoji(picked.name)} 晋升 ★${mergeInfo.nextStar}`
            : `同名融合 ·【${cleanNoEmoji(picked.name)}】晋升 ★${mergeInfo.nextStar} 金边命格`,
          true
        );
      } else {
        audio.playMicroSwitch();
        enterPlayTableScene(`新道友【${cleanNoEmoji(picked.name)}】入阵同行`, true);
      }
    }
  }

  function handleSkipDraftTea(): void {
    if (packContext !== "breakthrough" || !runState || runState.phase !== "drafting") {
      return;
    }
    void audio.unlock();
    audio.playResonance(2);
    runState = applyDraft(
      runState,
      -1,
      undefined,
      getActiveCardPool(),
      getActiveWheelPool()
    );
    enterPlayTableScene("静心调谐 · 道心圆满回满，额外获赠 +180 声望", true);
  }

  // -------------------------------------------------------------------------
  // 8. v3.0「引雷过阵」3-Bay Circuit Reactor Console, Non-Blocking Pull Sweep & Volley
  // -------------------------------------------------------------------------
  function renderClashBattleLog(container: HTMLElement, logs: readonly string[]): void {
    container.replaceChildren();
    const recent = logs.slice(-2).map((entry) => cleanNoEmoji(entry)).filter(Boolean);
    if (recent.length === 0) {
      container.hidden = true;
      return;
    }
    container.hidden = false;
    for (const item of recent) {
      const span = document.createElement("span");
      span.className = "clash-log-pill";
      span.textContent = item;
      container.appendChild(span);
    }
  }

  function renderReactorPod(params: {
    podEl: HTMLElement;
    statusTagEl: HTMLElement;
    poolValEl: HTMLElement;
    shieldPillEl: HTMLElement;
    shieldValEl: HTMLElement;
    filterTagEl: HTMLElement;
    lampsEl: HTMLElement;
    lampNodes: readonly HTMLElement[];
    lampLabelEl: HTMLElement;
    view: PublicFighterCombatView;
  }): void {
    const {
      podEl,
      statusTagEl,
      poolValEl,
      shieldPillEl,
      shieldValEl,
      filterTagEl,
      lampsEl,
      lampNodes,
      lampLabelEl,
      view,
    } = params;

    podEl.dataset.status = view.roundStatus;
    statusTagEl.dataset.status = view.roundStatus;
    if (view.roundStatus === "banked") {
      statusTagEl.textContent = "已收功锁池";
    } else if (view.roundStatus === "overloaded") {
      statusTagEl.textContent = "429 泄压";
    } else if (view.filterArmed) {
      statusTagEl.textContent = "滤波待发";
    } else if (view.lamps >= 2) {
      statusTagEl.textContent = "2灯高危";
    } else {
      statusTagEl.textContent = "引雷蓄势";
    }

    poolValEl.textContent = String(view.thunderPool);
    shieldPillEl.dataset.active = String(view.shield > 0);
    shieldValEl.textContent = String(view.shield);
    filterTagEl.hidden = !view.filterArmed;

    const clampedLamps = Math.max(0, Math.min(3, view.lamps));
    const isDanger =
      clampedLamps >= 2 && view.roundStatus === "pulling" && !view.filterArmed;
    lampsEl.dataset.lamps = String(clampedLamps);
    lampsEl.dataset.danger = String(isDanger);
    lampNodes.forEach((lampEl, idx) => {
      lampEl.dataset.lit = String(idx < clampedLamps);
    });
    lampLabelEl.textContent =
      view.roundStatus === "overloaded"
        ? "429 泄压!"
        : isDanger
          ? "告警 2/3!"
          : `告警 ${clampedLamps}/3`;
  }

  function appendSlotCircuitBadges(
    wrapEl: HTMLElement,
    slot: ClashUnitSlot,
    slotIdx: number,
    totalSlots: number
  ): void {
    const idxBadge = document.createElement("span");
    idxBadge.className = "circuit-index-badge";
    idxBadge.setAttribute("aria-hidden", "true");
    idxBadge.textContent =
      slotIdx < totalSlots - 1 ? `${slotIdx + 1}▸` : `${slotIdx + 1}`;
    wrapEl.appendChild(idxBadge);

    if (slot.archetypeId === "arch_heirloom_vps") {
      const capBadge = document.createElement("span");
      capBadge.className = "capacitor-badge";
      capBadge.dataset.charged = String(slot.capacitorCharge > 0);
      capBadge.setAttribute("aria-hidden", "true");
      capBadge.textContent = `电容 ${slot.capacitorCharge}/3`;
      wrapEl.appendChild(capBadge);
    }
  }

  function findHoveredRailSlotIndex(
    railEl: HTMLElement,
    clientX: number,
    sourceIdx: number
  ): number | null {
    const nodes = railEl.querySelectorAll<HTMLElement>(
      ".clash-rail-slot:not(.clash-rail-slot--empty)"
    );
    let bestIdx: number | null = null;
    let bestDist = Infinity;
    nodes.forEach((node) => {
      const idx = Number(node.dataset.slotIndex ?? "-1");
      if (!Number.isInteger(idx) || idx < 0 || idx === sourceIdx) return;
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0) return;
      const cx = rect.left + rect.width * 0.5;
      const dx = Math.abs(clientX - cx);
      if (dx <= rect.width * 0.9 && dx < bestDist) {
        bestDist = dx;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  function clearRailSwapTargets(railEl: HTMLElement): void {
    railEl
      .querySelectorAll<HTMLElement>(".clash-rail-slot.is-swap-target")
      .forEach((el) => {
        el.classList.remove("is-swap-target");
      });
  }

  function renderClashTabletop(
    refs: ClashTableDomRefs,
    railTiltBucket: Array<() => void>,
    vm: ClashTableViewModel
  ): void {
    flushCleanups(railTiltBucket);

    const { whiteLeft, redLeft, totalLeft } = vm.playerView.cloudCounts;
    const rawSafePct =
      totalLeft > 0 ? Math.round((whiteLeft / totalLeft) * 100) : 0;
    const effectiveSafePct =
      vm.playerView.filterArmed && totalLeft > 0 ? 100 : rawSafePct;

    const canDraw =
      vm.phase === "playing" &&
      !vm.isBusy &&
      vm.playerView.roundStatus === "pulling" &&
      totalLeft > 0;
    const canBank =
      vm.phase === "playing" &&
      !vm.isBusy &&
      vm.playerView.roundStatus === "pulling";
    const canFilter =
      canDraw && !vm.playerView.allInUsed && !vm.playerView.filterArmed;

    // 1. Band 1 — Rival Info + Dao Hearts + Resonance + Status Badge + 4-Slot Enemy Circuit
    refs.rivalName.textContent = cleanNoEmoji(vm.rivalDisplayName);
    refs.rivalRoleTag.textContent = cleanNoEmoji(vm.rivalRoleBadge);
    mountDaoHearts(refs.rivalHearts, vm.rivalView.hp, vm.rivalView.maxHp, {
      showNumeric: true,
    });
    formatResonancePill(
      refs.rivalResonancePill,
      vm.rivalView.resonance,
      vm.rivalView.nextWinThunderBonus
    );
    const rivalStopped = vm.rivalView.roundStatus !== "pulling";
    refs.rivalLockBadge.dataset.locked = String(rivalStopped);
    refs.rivalLockBadge.textContent =
      vm.rivalView.roundStatus === "banked"
        ? "已收功锁池"
        : vm.rivalView.roundStatus === "overloaded"
          ? "429 泄压"
          : vm.rivalView.lamps >= 2
            ? "2灯高危蓄势"
            : "引雷蓄势";

    refs.rivalRail.replaceChildren();
    const rivalSlotCount = vm.rivalView.slots.length;
    for (let i = 0; i < MAX_WHEELS; i++) {
      const slot = vm.rivalView.slots[i];
      if (!slot) {
        const empty = document.createElement("div");
        empty.className = "clash-rail-slot clash-rail-slot--empty";
        empty.setAttribute("role", "listitem");
        empty.title = `敌方电路槽位 ${i + 1} · 空置`;
        refs.rivalRail.appendChild(empty);
        continue;
      }

      const wrap = document.createElement("div");
      wrap.className = "clash-rail-slot";
      wrap.setAttribute("role", "listitem");
      wrap.dataset.slotIndex = String(i);
      wrap.dataset.hero = String(slot.isHero);
      wrap.dataset.resting = "false";
      wrap.dataset.committed = "false";
      wrap.title = `敌方第 ${i + 1} 槽 @${slot.handle} ·【${cleanNoEmoji(slot.name)} ★${slot.starLevel}】(${PILLAR_SEAL_CHARS[slot.pillar]}系 · ${cleanNoEmoji(slot.skillName)})：${cleanNoEmoji(slot.shortSkill)}（点击开启 3D 鉴赏）`;

      const cardEl = renderClashSlotCard(slot, railTiltBucket, {
        size: "enemy",
        isHero: slot.isHero,
        restRemaining: 0,
        interactive: false,
        showQuote: false,
      });
      wrap.appendChild(cardEl);
      appendSlotCircuitBadges(wrap, slot, i, rivalSlotCount);

      const inspectRival = () => openJumboCard(slotToWheelDef(slot));
      wrap.addEventListener("click", inspectRival);
      wrap.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        inspectRival();
      });

      refs.rivalRail.appendChild(wrap);
    }

    // 2. Band 2 — 3-Bay Reactor Pods & Interactive Thunder Cloud Core
    refs.roundBadge.textContent =
      vm.phase === "finished"
        ? `第 ${vm.roundNumber} 幕 · 胜负已分`
        : `第 ${vm.roundNumber} / ${vm.maxRounds} 幕`;

    refs.anomalyPill.dataset.anomaly =
      vm.anomaly.id === "clear_rack" ? "normal" : vm.anomaly.id;
    refs.anomalyPill.textContent = `天象 · ${cleanNoEmoji(vm.anomaly.title)}`;
    refs.anomalyPill.title = `${cleanNoEmoji(vm.anomaly.title)}（${cleanNoEmoji(vm.anomaly.shortLabel)}）：${cleanNoEmoji(vm.anomaly.desc)}`;

    refs.stakePill.dataset.allin = vm.playerView.filterArmed ? "2" : "1";
    refs.stakePill.dataset.hot = String(
      vm.bankBonusThunder >= 2 || vm.playerView.thunderPool >= 6
    );
    refs.stakePill.textContent =
      vm.bankBonusThunder > 0
        ? `收功加成 · +${vm.bankBonusThunder} 雷`
        : `抽空劫云 · +${CLOUD_EXHAUST_BONUS} 雷`;
    refs.stakePill.title = `本幕主动收功额外 +${vm.bankBonusThunder} 雷 · 抽空全部劫云额外 +${CLOUD_EXHAUST_BONUS} 雷`;

    if (!vm.isBusy) {
      renderReactorPod({
        podEl: refs.arenaSlotPlayer,
        statusTagEl: refs.playerStatusTag,
        poolValEl: refs.playerPoolVal,
        shieldPillEl: refs.playerShieldPill,
        shieldValEl: refs.playerShieldVal,
        filterTagEl: refs.playerFilterTag,
        lampsEl: refs.playerLamps,
        lampNodes: refs.playerLampNodes,
        lampLabelEl: refs.playerLampLabel,
        view: vm.playerView,
      });

      renderReactorPod({
        podEl: refs.arenaSlotRival,
        statusTagEl: refs.rivalStatusTag,
        poolValEl: refs.rivalPoolVal,
        shieldPillEl: refs.rivalShieldPill,
        shieldValEl: refs.rivalShieldVal,
        filterTagEl: refs.rivalFilterTag,
        lampsEl: refs.rivalLamps,
        lampNodes: refs.rivalLampNodes,
        lampLabelEl: refs.rivalLampLabel,
        view: vm.rivalView,
      });

      refs.clashStage.dataset.phase =
        vm.playerView.roundStatus === "pulling" ? "pulling" : "locked";
      refs.clashStage.dataset.winner = "none";
      refs.clashStage.dataset.hitstop = "false";

      const riskLevel: "low" | "mid" | "high" =
        effectiveSafePct >= 65
          ? "low"
          : effectiveSafePct >= 45
            ? "mid"
            : "high";
      refs.cloudSafePct.dataset.risk = riskLevel;
      refs.cloudSafePct.textContent =
        vm.playerView.filterArmed && totalLeft > 0
          ? "滤波净雷 100%"
          : totalLeft > 0
            ? `安全率 ${effectiveSafePct}%`
            : "劫云已空";

      refs.arenaVsMult.textContent = `余${totalLeft}道`;
      refs.arenaVsStamp.textContent =
        vm.playerView.roundStatus === "banked"
          ? "锁池"
          : vm.playerView.roundStatus === "overloaded"
            ? "泄压"
            : vm.playerView.filterArmed
              ? "净雷"
              : "引雷";

      refs.cloudWhite.textContent = `×${whiteLeft}`;
      refs.cloudRed.textContent = `×${redLeft}`;

      refs.cloudMatrix.replaceChildren();
      const maxPips = Math.min(18, totalLeft);
      const shownWhite =
        totalLeft > 0 ? Math.round((whiteLeft / totalLeft) * maxPips) : 0;
      const shownRed = Math.max(0, maxPips - shownWhite);
      for (let w = 0; w < shownWhite; w++) {
        const pip = document.createElement("span");
        pip.className = "cloud-pip cloud-pip--white";
        refs.cloudMatrix.appendChild(pip);
      }
      for (let r = 0; r < shownRed; r++) {
        const pip = document.createElement("span");
        pip.className = "cloud-pip cloud-pip--red";
        refs.cloudMatrix.appendChild(pip);
      }

      refs.arenaVsCore.setAttribute("aria-disabled", String(!canDraw));
      refs.cloudBonusHint.textContent = canDraw
        ? vm.playerView.lamps >= 2 && !vm.playerView.filterArmed
          ? "2灯高危 · 慎引 [Space]"
          : "点此引雷 [Space]"
        : vm.playerView.roundStatus === "banked"
          ? "已锁池候齐射"
          : vm.playerView.roundStatus === "overloaded"
            ? "429 限流泄压"
            : "请收功结算 [S]";
    }

    const cleanBanner = cleanNoEmoji(vm.bannerTitle);
    const cleanDetail = cleanNoEmoji(vm.bannerDetail);
    refs.stepBanner.textContent = cleanBanner;
    refs.stepDetail.textContent = cleanDetail === cleanBanner ? "" : cleanDetail;
    refs.stepDetail.hidden = cleanDetail.length === 0 || cleanDetail === cleanBanner;

    renderClashBattleLog(refs.battleLog, vm.recentLogs);

    // 3. Band 3 — Player Dao Hearts + Resonance + 1▸2▸3▸4 Series Circuit + 3 Command Buttons
    mountDaoHearts(refs.playerHearts, vm.playerView.hp, vm.playerView.maxHp, {
      showNumeric: true,
    });
    formatResonancePill(
      refs.playerResonancePill,
      vm.playerView.resonance,
      vm.playerView.nextWinThunderBonus
    );
    refs.squadBtn.textContent = vm.canReorder ? "调序" : "电路";

    // Button 1: Draw Bolt
    refs.drawBtn.disabled = !canDraw;
    refs.drawBtn.dataset.danger = String(
      canDraw && vm.playerView.lamps >= 2 && !vm.playerView.filterArmed
    );
    refs.drawMain.textContent = vm.playerView.filterArmed
      ? "引净白雷"
      : vm.playerView.lamps >= 2 && canDraw
        ? "搏命引雷!"
        : "引雷过阵";
    refs.drawSub.textContent = !canDraw
      ? totalLeft === 0
        ? "劫云已空"
        : "本幕已停手"
      : vm.playerView.filterArmed
        ? "必化白雷×2 [Space]"
        : `安全 ${effectiveSafePct}% [Space]`;
    refs.drawBtn.title = "从机房劫雷云引 1 道雷顺次穿过 1▸2▸3▸4 串联电路 [快捷键 Space]";

    // Button 2: Bank & Fire Volley
    const previewBank = previewBankVolleyThunder(
      vm.playerView,
      vm.bankBonusThunder
    );
    refs.bankBtn.disabled = !canBank;
    refs.bankBtn.dataset.hot = String(
      canBank &&
        (previewBank >= 4 || (vm.playerView.lamps >= 2 && previewBank > 0))
    );
    refs.bankMain.textContent = `收功轰击 · ${previewBank}雷`;
    refs.bankSub.textContent = !canBank
      ? "候齐射揭晓"
      : vm.playerView.pullsThisRound > 0 && vm.bankBonusThunder > 0
        ? `含收功+${vm.bankBonusThunder} [S]`
        : vm.playerView.pullsThisRound > 0
          ? "稳锁雷池 [S]"
          : "0引稳守 [S]";
    refs.bankBtn.title = `稳妥锁定当前反应釜蓄能并发起本幕双釜对轰（预计输出 ${previewBank} 道劫雷）[快捷键 S / Enter]`;

    // Button 3: Qin Filter (once per match)
    if (vm.playerView.allInUsed && !vm.playerView.filterArmed) {
      refs.allinBtn.disabled = true;
      refs.allinBtn.dataset.used = "true";
      refs.allinBtn.setAttribute("aria-pressed", "false");
      refs.allinMain.textContent = "滤波已耗";
      refs.allinSub.textContent = "本局已用";
      refs.allinBtn.title = "本局一次性始皇滤波已使用";
    } else if (vm.playerView.filterArmed) {
      refs.allinBtn.disabled = true;
      delete refs.allinBtn.dataset.used;
      refs.allinBtn.setAttribute("aria-pressed", "true");
      refs.allinMain.textContent = "滤波护航";
      refs.allinSub.textContent = "下引净雷×2";
      refs.allinBtn.title = "始皇滤波已护航：下一道劫雷必净化为纯白双脉冲";
    } else {
      refs.allinBtn.disabled = !canFilter;
      delete refs.allinBtn.dataset.used;
      refs.allinBtn.setAttribute("aria-pressed", "false");
      refs.allinMain.textContent = "始皇滤波";
      refs.allinSub.textContent = "净雷×2 [F]";
      refs.allinBtn.title =
        "开启始皇滤波（整局一次）：下一引无论黑白均净化为纯白双脉冲过阵 [快捷键 F]";
    }

    const notifyRailToast = (msg: string) => {
      if (vm.mode === "pve") {
        showTableToast(msg, false, 1500);
      } else {
        showGlobalToast(msg, 1500);
      }
    };

    refs.playerRail.replaceChildren();
    const playerSlotCount = vm.playerView.slots.length;
    const allowDragSwap = vm.canReorder && playerSlotCount > 1;

    for (let i = 0; i < MAX_WHEELS; i++) {
      const slot = vm.playerView.slots[i];
      if (!slot) {
        const empty = document.createElement("div");
        empty.className = "clash-rail-slot clash-rail-slot--empty";
        empty.setAttribute("role", "listitem");
        empty.title = `串联槽位 ${i + 1} · 破关拆匣后可编入新道友`;
        refs.playerRail.appendChild(empty);
        continue;
      }

      const slotEl = document.createElement("div");
      slotEl.className = "clash-rail-slot";
      slotEl.setAttribute("role", "listitem");
      slotEl.tabIndex = 0;
      slotEl.dataset.slotIndex = String(i);
      slotEl.dataset.hero = String(slot.isHero);
      slotEl.dataset.resting = "false";
      slotEl.dataset.committed = "false";
      slotEl.dataset.reorderable = String(allowDragSwap);

      const reorderHint = allowDragSwap
        ? "左右拖拽可调换串联槽位 · 轻点开启 3D 鉴赏"
        : "轻点开启 3D 鉴赏（下幕未引雷前可自由调序）";
      slotEl.title = `串联第 ${i + 1} 槽 ·【${cleanNoEmoji(slot.name)} ★${slot.starLevel}】(${PILLAR_SEAL_CHARS[slot.pillar]}系 · ${cleanNoEmoji(slot.skillName)})：${cleanNoEmoji(slot.shortSkill)} [${reorderHint}]`;

      const cardEl = renderClashSlotCard(slot, railTiltBucket, {
        size: "rail",
        isHero: slot.isHero,
        restRemaining: 0,
        interactive: !vm.isBusy,
        showQuote: false,
      });
      slotEl.appendChild(cardEl);
      appendSlotCircuitBadges(slotEl, slot, i, playerSlotCount);

      slotEl.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        openJumboCard(slotToWheelDef(slot));
      });

      let dragPointerId = -1;
      let startX = 0;
      let startY = 0;
      let isDragging = false;
      let notifiedLockedDrag = false;
      let suppressNextClick = false;

      const abortRailDrag = () => {
        if (dragPointerId === -1 && !isDragging) return;
        const activePid = dragPointerId;
        dragPointerId = -1;
        isDragging = false;
        if (activePid !== -1) {
          try {
            slotEl.releasePointerCapture(activePid);
          } catch {
            // Ignore release errors when detached from DOM
          }
        }
        delete slotEl.dataset.dragging;
        slotEl.classList.remove("is-dragging");
        clearRailSwapTargets(refs.playerRail);
        clearMotionFrame(slotEl);
      };
      railTiltBucket.push(abortRailDrag);

      slotEl.addEventListener("pointerdown", (ev) => {
        if (ev.button !== 0 && ev.pointerType === "mouse") return;
        void audio.unlock();
        dragPointerId = ev.pointerId;
        startX = ev.clientX;
        startY = ev.clientY;
        isDragging = false;
        notifiedLockedDrag = false;
        try {
          slotEl.setPointerCapture(ev.pointerId);
        } catch {
          // Ignore pointer capture errors in synthetic test events
        }
      });

      slotEl.addEventListener("pointermove", (ev) => {
        if (ev.pointerId !== dragPointerId) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const dist = Math.hypot(dx, dy);

        if (!allowDragSwap) {
          if (dist > 14 && !notifiedLockedDrag && vm.phase === "playing" && !vm.isBusy) {
            notifiedLockedDrag = true;
            suppressNextClick = true;
            window.setTimeout(() => {
              suppressNextClick = false;
            }, 120);
            notifyRailToast("本幕电路已通电，下幕未引雷前可自由调序");
          }
          return;
        }

        if (!isDragging && dist > 8) {
          isDragging = true;
          slotEl.dataset.dragging = "true";
          slotEl.classList.add("is-dragging");
          audio.playCardSlide("right");
        }

        if (isDragging) {
          const hoverIdx = findHoveredRailSlotIndex(refs.playerRail, ev.clientX, i);
          clearRailSwapTargets(refs.playerRail);
          if (hoverIdx !== null) {
            const targetNode = refs.playerRail.querySelector<HTMLElement>(
              `.clash-rail-slot[data-slot-index="${hoverIdx}"]`
            );
            targetNode?.classList.add("is-swap-target");
          }
          const rotDeg = Math.max(-7, Math.min(7, dx * 0.04)).toFixed(2);
          setMotionFrame(slotEl, {
            transform: `translate3d(${dx.toFixed(1)}px, ${(dy * 0.35).toFixed(1)}px, 28px) rotate(${rotDeg}deg) scale(1.04)`,
          });
        }
      });

      const finishRailDrag = (ev: PointerEvent, cancelled: boolean) => {
        if (ev.pointerId !== dragPointerId) return;
        const wasDragging = isDragging;
        const hoverIdx =
          wasDragging && !cancelled && allowDragSwap
            ? findHoveredRailSlotIndex(refs.playerRail, ev.clientX, i)
            : null;
        abortRailDrag();

        if (wasDragging) {
          suppressNextClick = true;
          window.setTimeout(() => {
            suppressNextClick = false;
          }, 80);
          if (hoverIdx !== null && hoverIdx !== i) {
            audio.playCardSlide(hoverIdx > i ? "right" : "left");
            vm.onReorder(i, hoverIdx);
          }
        }
      };

      slotEl.addEventListener("pointerup", (ev) => finishRailDrag(ev, false));
      slotEl.addEventListener("pointercancel", (ev) => finishRailDrag(ev, true));
      slotEl.addEventListener("lostpointercapture", abortRailDrag);

      slotEl.addEventListener("click", (ev) => {
        if (suppressNextClick) {
          ev.preventDefault();
          return;
        }
        void audio.unlock();
        openJumboCard(slotToWheelDef(slot));
      });

      slotEl.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          void audio.unlock();
          openJumboCard(slotToWheelDef(slot));
        } else if (
          allowDragSwap &&
          (ev.key === "ArrowLeft" || ev.key === "ArrowRight")
        ) {
          const targetIdx = ev.key === "ArrowLeft" ? i - 1 : i + 1;
          if (targetIdx >= 0 && targetIdx < playerSlotCount) {
            ev.preventDefault();
            audio.playMicroSwitch();
            vm.onReorder(i, targetIdx);
          }
        }
      });

      refs.playerRail.appendChild(slotEl);
    }
  }

  function playCircuitPullSweep(
    refs: ClashTableDomRefs,
    pull: CircuitPullOutcome,
    side: "player" | "rival"
  ): void {
    const timers = refs.prefix === "pve" ? pveSweepTimers : pvpSweepTimers;
    const railEl = side === "player" ? refs.playerRail : refs.rivalRail;
    const podEl = side === "player" ? refs.arenaSlotPlayer : refs.arenaSlotRival;
    const deltaEl = side === "player" ? refs.playerPoolDelta : refs.rivalPoolDelta;

    railEl
      .querySelectorAll<HTMLElement>(".clash-rail-slot.is-circuit-firing")
      .forEach((el) => {
        el.classList.remove("is-circuit-firing");
        delete el.dataset.bolt;
      });

    if (side === "player") {
      const narr = formatCircuitPullNarration(pull);
      refs.stepBanner.textContent = cleanNoEmoji(narr.headline);
      refs.stepDetail.textContent = cleanNoEmoji(narr.detail);
      refs.stepDetail.hidden = narr.detail.length === 0;
    }

    const poolDiff = pull.poolAfter - pull.poolBefore;
    if (pull.overloaded) {
      deltaEl.dataset.sign = "neg";
      deltaEl.textContent = "清零!";
      deltaEl.hidden = false;
      audio.playCrash();
      vfx.shakeStage("medium");
    } else {
      deltaEl.dataset.sign = poolDiff >= 0 ? "pos" : "neg";
      deltaEl.textContent =
        poolDiff > 0 ? `+${poolDiff}` : poolDiff < 0 ? `${poolDiff}` : "+0";
      deltaEl.hidden = false;
      if (pull.qinSavedOverload || pull.shieldAfter > pull.shieldBefore) {
        audio.playPeachHeal();
      }
    }

    playSpringPop(
      podEl,
      [
        { transform: "scale(1.045)" },
        { transform: "scale(1)" },
      ],
      190
    );

    const vsRect = refs.arenaVsCore.getBoundingClientRect();
    if (vsRect.width > 0 && side === "player") {
      vfx.burstAt(
        vsRect.left + vsRect.width * 0.5,
        vsRect.top + vsRect.height * 0.5,
        pull.overloaded
          ? "common"
          : pull.filterUsed
            ? "legendary"
            : pull.effectiveColor === "white"
              ? "phantom"
              : "rare",
        pull.overloaded ? 28 : 18
      );
    }

    const slotNodes = railEl.querySelectorAll<HTMLElement>(
      ".clash-rail-slot:not(.clash-rail-slot--empty)"
    );
    const stepMs = isReducedMotion() ? 15 : 52;
    slotNodes.forEach((node, idx) => {
      const trace = pull.traces[idx];
      const boltKind =
        pull.overloaded || (pull.effectiveColor === "red" && trace?.boltColorOut === "red")
          ? "red"
          : trace?.boltColorOut ?? pull.effectiveColor;
      const tOn = window.setTimeout(() => {
        node.dataset.bolt = boltKind;
        node.classList.add("is-circuit-firing");
        if (side === "player" && (idx === 0 || trace?.triggered)) {
          audio.playSlotTrigger(Math.min(4, idx), 1 + idx * 0.14);
        }
      }, idx * stepMs);
      const tOff = window.setTimeout(() => {
        node.classList.remove("is-circuit-firing");
        delete node.dataset.bolt;
      }, idx * stepMs + 200);
      timers.push(tOn, tOff);
    });

    const hideDeltaTimer = window.setTimeout(() => {
      deltaEl.hidden = true;
    }, 520);
    timers.push(hideDeltaTimer);

    if (pull.star3CutIn && side === "player") {
      const cut = pull.star3CutIn;
      refs.cutinBanner.dataset.pillar = cut.pillar;
      refs.cutinTitle.textContent = cleanNoEmoji(
        `★3 满星显圣 · @${cut.handle}【${cut.name} · ${cut.archetypeTitle}】`
      );
      refs.cutinQuote.textContent = `「${cleanNoEmoji(cut.quote || "电路全开，万雷归宗！")}」`;
      refs.cutinBanner.hidden = false;
      audio.playAssistSkill(cut.pillar);
      const hideCutTimer = window.setTimeout(() => {
        refs.cutinBanner.hidden = true;
      }, isReducedMotion() ? 120 : 540);
      timers.push(hideCutTimer);
    }
  }

  async function playCircuitVolleySequence(params: {
    refs: ClashTableDomRefs;
    stageTiltBucket: Array<() => void>;
    outcome: ClashRoundOutcome;
    mySeat: DuelSeat;
    playerMaxHp: number;
    rivalMaxHp: number;
    battleLog: readonly string[];
    expectedToken: number;
    getToken: () => number;
    preDelayMs?: number;
    onTopHeartsSync?: (hp: number, maxHp: number) => void;
  }): Promise<void> {
    const {
      refs,
      stageTiltBucket,
      outcome,
      mySeat,
      playerMaxHp,
      rivalMaxHp,
      battleLog,
      expectedToken,
      getToken,
      preDelayMs = 0,
      onTopHeartsSync,
    } = params;

    const isValid = () => expectedToken === getToken();
    if (!isValid()) return;

    const reduced = isReducedMotion();
    if (preDelayMs > 0) {
      await sleepMs(reduced ? 20 : preDelayMs);
      if (!isValid()) return;
    }

    flushCleanups(stageTiltBucket);
    clearSweepTimers(
      refs,
      refs.prefix === "pve" ? pveSweepTimers : pvpSweepTimers
    );

    const mySlot = mySeat === "a" ? outcome.seatASlot : outcome.seatBSlot;
    const rivalSlot = mySeat === "a" ? outcome.seatBSlot : outcome.seatASlot;
    const myPool = mySeat === "a" ? outcome.seatAPool : outcome.seatBPool;
    const rivalPool = mySeat === "a" ? outcome.seatBPool : outcome.seatAPool;
    const myShieldBefore =
      mySeat === "a" ? outcome.seatAShieldBefore : outcome.seatBShieldBefore;
    const rivalShieldBefore =
      mySeat === "a" ? outcome.seatBShieldBefore : outcome.seatAShieldBefore;
    const myShieldAbsorbed =
      mySeat === "a" ? outcome.seatAShieldAbsorbed : outcome.seatBShieldAbsorbed;
    const rivalShieldAbsorbed =
      mySeat === "a" ? outcome.seatBShieldAbsorbed : outcome.seatAShieldAbsorbed;
    const myStatus = mySeat === "a" ? outcome.seatAStatus : outcome.seatBStatus;
    const rivalStatus = mySeat === "a" ? outcome.seatBStatus : outcome.seatAStatus;
    const dmgToMe = mySeat === "a" ? outcome.damageToA : outcome.damageToB;
    const dmgToRival = mySeat === "a" ? outcome.damageToB : outcome.damageToA;
    const healMe = mySeat === "a" ? outcome.healedA : outcome.healedB;
    const healRival = mySeat === "a" ? outcome.healedB : outcome.healedA;
    const myHpBefore = mySeat === "a" ? outcome.seatAHpBefore : outcome.seatBHpBefore;
    const myHpAfter = mySeat === "a" ? outcome.seatAHpAfter : outcome.seatBHpAfter;
    const rivalHpBefore = mySeat === "a" ? outcome.seatBHpBefore : outcome.seatAHpBefore;
    const rivalHpAfter = mySeat === "a" ? outcome.seatBHpAfter : outcome.seatAHpAfter;

    const winnerPerspective: "player" | "rival" | "none" =
      outcome.winnerSeat === null
        ? "none"
        : outcome.winnerSeat === mySeat
          ? "player"
          : "rival";

    // Beat 0: Anchor pre-volley Dao-Hearts & final Reactor Pool readouts
    mountDaoHearts(refs.playerHearts, myHpBefore, playerMaxHp, { showNumeric: true });
    mountDaoHearts(refs.rivalHearts, rivalHpBefore, rivalMaxHp, { showNumeric: true });
    onTopHeartsSync?.(myHpBefore, playerMaxHp);

    refs.arenaSlotPlayer.dataset.status = myStatus;
    refs.playerStatusTag.dataset.status = myStatus;
    refs.playerStatusTag.textContent =
      myStatus === "overloaded" ? "429 泄压" : "齐射释放";
    refs.playerPoolVal.textContent = String(myPool);
    refs.playerShieldPill.dataset.active = String(myShieldBefore > 0);
    refs.playerShieldVal.textContent = String(myShieldBefore);

    refs.arenaSlotRival.dataset.status = rivalStatus;
    refs.rivalStatusTag.dataset.status = rivalStatus;
    refs.rivalStatusTag.textContent =
      rivalStatus === "overloaded" ? "429 泄压" : "齐射释放";
    refs.rivalPoolVal.textContent = String(rivalPool);
    refs.rivalShieldPill.dataset.active = String(rivalShieldBefore > 0);
    refs.rivalShieldVal.textContent = String(rivalShieldBefore);

    refs.rivalLockBadge.dataset.locked = "true";
    refs.rivalLockBadge.textContent =
      rivalStatus === "overloaded" ? "429 泄压" : "齐射对轰";
    refs.cutinBanner.hidden = true;

    // Beat 1: Reactor Windup (~180ms)
    refs.clashStage.dataset.phase = "windup";
    refs.clashStage.dataset.winner = "none";
    refs.clashStage.dataset.hitstop = "false";
    refs.arenaVsMult.textContent = `${myPool} : ${rivalPool}`;
    refs.arenaVsStamp.textContent = "齐射";
    refs.stepBanner.textContent = `第 ${outcome.round} 幕 · 双釜齐射（我方 ${myPool} 雷 vs 敌方 ${rivalPool} 雷）`;
    refs.stepDetail.textContent =
      myShieldAbsorbed > 0 || rivalShieldAbsorbed > 0
        ? `护盾拦截就绪（我方抵消 ${myShieldAbsorbed} · 敌方抵消 ${rivalShieldAbsorbed}）`
        : "反应釜全功率开闸对轰";
    refs.stepDetail.hidden = false;
    audio.playClashCharge(outcome.round);

    if (!reduced) {
      safeAnimate(
        refs.arenaSlotPlayer,
        [
          { transform: "translate3d(0, 0, 0) scale(1)" },
          { transform: "translate3d(-10px, 2px, 0) scale(0.97)" },
        ],
        {
          duration: 170,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );
      safeAnimate(
        refs.arenaSlotRival,
        [
          { transform: "translate3d(0, 0, 0) scale(1)" },
          { transform: "translate3d(10px, -2px, 0) scale(0.97)" },
        ],
        {
          duration: 170,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );
    }

    await sleepMs(reduced ? 20 : 180);
    if (!isValid()) return;

    // Beat 2: Midline Slam + Hitstop (80 / 120 / 180ms, 320ms finisher)
    const vsRect = refs.arenaVsCore.getBoundingClientRect();
    const [fbX, fbY] = stageCenterCoords(0.45);
    const impactX = vsRect.width > 0 ? vsRect.left + vsRect.width * 0.5 : fbX;
    const impactY = vsRect.height > 0 ? vsRect.top + vsRect.height * 0.5 : fbY;

    if (!reduced) {
      safeAnimate(
        refs.arenaSlotPlayer,
        [
          { transform: "translate3d(-10px, 2px, 0) scale(0.97)" },
          { transform: "translate3d(18px, -2px, 14px) scale(1.04)" },
        ],
        {
          duration: 120,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "forwards",
        }
      );
      safeAnimate(
        refs.arenaSlotRival,
        [
          { transform: "translate3d(10px, -2px, 0) scale(0.97)" },
          { transform: "translate3d(-18px, 2px, 14px) scale(1.04)" },
        ],
        {
          duration: 120,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "forwards",
        }
      );
      await sleepMs(115);
      if (!isValid()) return;
    }

    const winnerPillar: BuildPillarId | null =
      winnerPerspective === "player"
        ? mySlot.pillar
        : winnerPerspective === "rival"
          ? rivalSlot.pillar
          : null;
    const impactColor = winnerPillar ? PILLAR_LITH_COLORS[winnerPillar] : undefined;

    refs.clashStage.dataset.phase = "impact";
    refs.clashStage.dataset.winner = winnerPerspective;
    refs.clashStage.dataset.hitstop = "true";
    refs.arenaVsMult.textContent = `${myPool} : ${rivalPool}`;
    refs.arenaVsStamp.textContent = outcome.stampChar;

    vfx.impact({
      x: impactX,
      y: impactY,
      tier: outcome.impactTier,
      color: impactColor,
      stampChar: toVfxStampChar(outcome.stampChar),
      isFinisher: outcome.isFinisher,
    });
    audio.playClashImpact(outcome.impactTier, outcome.verdict);

    const hitstopMs = reduced
      ? 18
      : outcome.isFinisher
        ? 300
        : outcome.impactTier >= 3
          ? 165
          : outcome.impactTier === 2
            ? 110
            : 75;
    await sleepMs(hitstopMs);
    if (!isValid()) return;

    refs.clashStage.dataset.hitstop = "false";
    vfx.shakeStage(outcome.impactTier);

    // Beat 3: Bidirectional Shield Shatter & Comet Barrage
    refs.clashStage.dataset.phase = "resolve";
    if (!reduced) {
      safeAnimate(
        refs.arenaSlotPlayer,
        [
          { transform: "translate3d(18px, -2px, 14px) scale(1.04)" },
          { transform: "translate3d(0, 0, 0) scale(1)" },
        ],
        { duration: 210, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
      );
      safeAnimate(
        refs.arenaSlotRival,
        [
          { transform: "translate3d(-18px, 2px, 14px) scale(1.04)" },
          { transform: "translate3d(0, 0, 0) scale(1)" },
        ],
        { duration: 210, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
      );
    }

    if (myShieldAbsorbed > 0) {
      const remShield = Math.max(0, myShieldBefore - myShieldAbsorbed);
      refs.playerShieldVal.textContent = String(remShield);
      refs.playerShieldPill.dataset.active = String(remShield > 0);
      playSpringPop(
        refs.playerShieldPill,
        [{ transform: "scale(1.18)" }, { transform: "scale(1)" }],
        180
      );
    }
    if (rivalShieldAbsorbed > 0) {
      const remShield = Math.max(0, rivalShieldBefore - rivalShieldAbsorbed);
      refs.rivalShieldVal.textContent = String(remShield);
      refs.rivalShieldPill.dataset.active = String(remShield > 0);
      playSpringPop(
        refs.rivalShieldPill,
        [{ transform: "scale(1.18)" }, { transform: "scale(1)" }],
        180
      );
    }

    let shownMyHp = myHpBefore;
    let shownRivalHp = rivalHpBefore;

    if (healMe > 0) {
      shownMyHp = Math.min(playerMaxHp, shownMyHp + healMe);
      mountDaoHearts(refs.playerHearts, shownMyHp, playerMaxHp, { showNumeric: true });
      onTopHeartsSync?.(shownMyHp, playerMaxHp);
      audio.playPeachHeal();
    }
    if (healRival > 0) {
      shownRivalHp = Math.min(rivalMaxHp, shownRivalHp + healRival);
      mountDaoHearts(refs.rivalHearts, shownRivalHp, rivalMaxHp, { showNumeric: true });
      audio.playPeachHeal();
    }

    const orbSpacingMs = reduced ? 10 : 75;
    for (let i = 0; i < dmgToRival; i++) {
      const idx = i;
      window.setTimeout(() => {
        if (!isValid()) return;
        vfx.launchComboOrb(
          refs.arenaSlotPlayer,
          refs.rivalHearts,
          mySlot.rarity,
          () => {
            if (!isValid()) return;
            shownRivalHp = Math.max(rivalHpAfter, shownRivalHp - 1);
            mountDaoHearts(refs.rivalHearts, shownRivalHp, rivalMaxHp, {
              showNumeric: true,
            });
            audio.playSlotTrigger(Math.min(4, idx), 1 + idx * 0.15);
            playSpringPop(
              refs.rivalHearts,
              [{ transform: "scale(1.16)" }, { transform: "scale(1)" }],
              170
            );
          },
          PILLAR_LITH_COLORS[mySlot.pillar]
        );
      }, idx * orbSpacingMs);
    }

    for (let i = 0; i < dmgToMe; i++) {
      const idx = i;
      window.setTimeout(() => {
        if (!isValid()) return;
        vfx.launchComboOrb(
          refs.arenaSlotRival,
          refs.playerHearts,
          rivalSlot.rarity,
          () => {
            if (!isValid()) return;
            shownMyHp = Math.max(myHpAfter, shownMyHp - 1);
            mountDaoHearts(refs.playerHearts, shownMyHp, playerMaxHp, {
              showNumeric: true,
            });
            onTopHeartsSync?.(shownMyHp, playerMaxHp);
            audio.playSlotTrigger(Math.min(4, idx), 1 + idx * 0.15);
            playSpringPop(
              refs.playerHearts,
              [{ transform: "scale(1.16)" }, { transform: "scale(1)" }],
              170
            );
          },
          PILLAR_LITH_COLORS[rivalSlot.pillar]
        );
      }, idx * orbSpacingMs);
    }

    const maxOrbs = Math.max(dmgToRival, dmgToMe);
    const cometWaitMs = reduced
      ? 25
      : maxOrbs > 0
        ? 300 + maxOrbs * orbSpacingMs
        : 180;
    await sleepMs(cometWaitMs);
    if (!isValid()) return;

    mountDaoHearts(refs.playerHearts, myHpAfter, playerMaxHp, { showNumeric: true });
    mountDaoHearts(refs.rivalHearts, rivalHpAfter, rivalMaxHp, { showNumeric: true });
    onTopHeartsSync?.(myHpAfter, playerMaxHp);

    // Beat 4: Volley Narration + ★3 Cut-In Banner
    const cleanHead = cleanNoEmoji(outcome.headline);
    const cleanDet = cleanNoEmoji(outcome.detail);
    refs.stepBanner.textContent = cleanHead;
    refs.stepDetail.textContent = cleanDet === cleanHead ? "" : cleanDet;
    refs.stepDetail.hidden = cleanDet.length === 0 || cleanDet === cleanHead;
    renderClashBattleLog(refs.battleLog, battleLog);

    if (outcome.star3CutIn) {
      const cut = outcome.star3CutIn;
      refs.cutinBanner.dataset.pillar = cut.pillar;
      refs.cutinTitle.textContent = cleanNoEmoji(
        `★3 真身降临 · @${cut.handle}【${cut.name} · ${cut.archetypeTitle}】`
      );
      refs.cutinQuote.textContent = `「${cleanNoEmoji(cut.quote || "此道通神，天劫退散！")}」`;
      refs.cutinBanner.hidden = false;
      audio.playAssistSkill(cut.pillar);
      playSpringPop(
        refs.cutinBanner,
        [
          { transform: "translateY(-50%) skewY(-4deg) scale(0.86)", opacity: 0 },
          { transform: "translateY(-50%) skewY(-4deg) scale(1.03)", opacity: 1 },
          { transform: "translateY(-50%) skewY(-4deg) scale(1)", opacity: 1 },
        ],
        280
      );
      await sleepMs(reduced ? 35 : 580);
      if (!isValid()) return;
      refs.cutinBanner.hidden = true;
    } else {
      if (outcome.skillTriggeredA || outcome.skillTriggeredB) {
        audio.playAssistSkill(winnerPillar ?? mySlot.pillar);
      }
      await sleepMs(reduced ? 20 : 240);
      if (!isValid()) return;
    }

    cancelElementAnimations(refs.arenaSlotPlayer);
    cancelElementAnimations(refs.arenaSlotRival);
  }

  function renderPvETable(): void {
    if (!runState || !runState.duel) return;
    const duel = runState.duel;
    const boss = runState.boss;
    const bossName = boss ? `镇守 · 【${cleanNoEmoji(boss.name)}】` : "守关真君";
    const bossBadge = boss
      ? `${cleanNoEmoji(getStageName(runState.stage))} · +${boss.rewardRep}声望`
      : cleanNoEmoji(getStageName(runState.stage));

    const playerView = toPublicFighterView(duel.seatA);
    const rivalView = toPublicFighterView(duel.seatB);
    const lastPull = playerView.lastPull;
    const lastOut = duel.lastOutcome;

    let bannerTitle: string;
    let bannerDetail: string;
    if (lastPull && playerView.pullsThisRound > 0) {
      const pullNarr = formatCircuitPullNarration(lastPull);
      bannerTitle = pullNarr.headline;
      bannerDetail = pullNarr.detail;
    } else if (lastOut && duel.roundNumber > 1) {
      bannerTitle = lastOut.headline;
      bannerDetail =
        "新幕劫雷云已重置 · 未引雷前可左右拖拽下方卡牌调换 1▸2▸3▸4 串联顺序";
    } else {
      bannerTitle = boss
        ? `${cleanNoEmoji(boss.name)}：「${cleanNoEmoji(boss.taunt)}」`
        : `第 ${duel.roundNumber} 幕 · 点击雷云或【引雷过阵】通电蓄能`;
      bannerDetail =
        "白雷顺 1▸2▸3▸4 串联放大入池，红雷亮告警灯（满 3 灯触发 429 泄压）；未引雷前可拖拽调序";
    }

    const canReorder =
      runState.phase === "playing" &&
      !isAnimatingPvE &&
      canReorderMatchSlots(duel, "a");

    const vm: ClashTableViewModel = {
      mode: "pve",
      phase: duel.phase,
      mySeat: "a",
      roundNumber: duel.roundNumber,
      maxRounds: duel.maxRounds,
      bankBonusThunder: duel.bankBonusThunder,
      anomaly: duel.anomaly,
      isBusy: isAnimatingPvE,
      canReorder,
      rivalDisplayName: bossName,
      rivalRoleBadge: bossBadge,
      rivalView,
      playerView,
      bannerTitle,
      bannerDetail,
      recentLogs: duel.battleLog,
      onReorder: (fromIndex, toIndex) => {
        reorderPvESlots(fromIndex, toIndex);
      },
      onOpenSquad: () => openSquadDrawer("pve"),
    };

    renderClashTabletop(pveRefs, pveRailTiltCleanups, vm);
    syncTopBar();
  }

  function reorderPvESlots(fromIdx: number, toIdx: number): void {
    if (
      !runState ||
      runState.phase !== "playing" ||
      !runState.duel ||
      isAnimatingPvE ||
      !canReorderMatchSlots(runState.duel, "a")
    ) {
      return;
    }
    const len = runState.duel.seatA.slots.length;
    if (
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= len ||
      toIdx >= len ||
      fromIdx === toIdx
    ) {
      return;
    }
    const order = Array.from({ length: len }, (_, idx) => idx);
    const [moved] = order.splice(fromIdx, 1);
    order.splice(toIdx, 0, moved!);

    runState = applyPvECircuitReorder(runState, order);
    pvpLineupWheels = buildDefaultPvpSquad();
    void syncMyCardAndSquad();
    renderPvETable();
  }

  function dispatchPvECircuitFilter(): void {
    if (
      !runState ||
      runState.phase !== "playing" ||
      !runState.duel ||
      runState.duel.phase !== "playing" ||
      isAnimatingPvE
    ) {
      return;
    }
    if (!canArmCircuitFilter(runState.duel, "a")) {
      if (runState.duel.seatA.allInUsed) {
        showTableToast("本局一次性始皇滤波已耗尽", false, 1500);
      }
      return;
    }
    void audio.unlock();
    runState = applyPvECircuitFilter(runState);
    audio.playAllInHorn();
    showTableToast("始皇滤波已启 · 下一引必化净白双脉冲过阵", true, 1800);
    renderPvETable();
  }

  async function runPvEVolleyTransition(
    outcome: ClashRoundOutcome,
    preDelayMs = 0
  ): Promise<void> {
    if (!runState || !runState.duel) return;
    const token = ++pveAnimToken;
    isAnimatingPvE = true;

    try {
      await playCircuitVolleySequence({
        refs: pveRefs,
        stageTiltBucket: pveStageTiltCleanups,
        outcome,
        mySeat: "a",
        playerMaxHp: runState.duel.seatA.maxHp,
        rivalMaxHp: runState.duel.seatB.maxHp,
        battleLog: runState.duel.battleLog,
        expectedToken: token,
        getToken: () => pveAnimToken,
        preDelayMs,
        onTopHeartsSync: (hp, maxHp) => {
          mountDaoHearts(topHeroHearts, hp, maxHp, { compact: true });
        },
      });

      if (token !== pveAnimToken || !runState) return;

      if (runState.phase !== "playing") {
        await sleepMs(isReducedMotion() ? 40 : 280);
        if (token !== pveAnimToken || !runState) return;
        isAnimatingPvE = false;
        resetClashStageVisuals(pveRefs, pveStageTiltCleanups);

        if (runState.phase === "drafting") {
          audio.playStageClear(runState.stage);
          vfx.flashStage("phantom", 0.48);
          vfx.shakeStage("medium");
          openPackStage("breakthrough");
          return;
        }

        if (runState.phase === "victory") {
          audio.playAscension();
          const [vx, vy] = stageCenterCoords(0.36);
          vfx.burstAt(vx, vy, "legendary", 96);
          vfx.flashStage("legendary", 0.8);
          vfx.shakeStage("heavy");
        } else {
          audio.playCrash();
          vfx.shakeStage("heavy");
        }
        await enterEndgameScene();
        return;
      }

      isAnimatingPvE = false;
      resetClashStageVisuals(pveRefs, pveStageTiltCleanups);
      renderPvETable();
    } finally {
      if (token === pveAnimToken) {
        isAnimatingPvE = false;
      }
    }
  }

  function dispatchPvECircuitDraw(): void {
    if (
      !runState ||
      runState.phase !== "playing" ||
      !runState.duel ||
      runState.duel.phase !== "playing" ||
      isAnimatingPvE
    ) {
      return;
    }
    if (!canPullCircuitBolt(runState.duel, "a")) {
      audio.playMicroSwitch();
      return;
    }
    void audio.unlock();

    const prePulled = drawCircuitBolt(runState.duel, "a");
    const playerPull = prePulled.pull ?? null;
    const prevHistoryLen = runState.duel.history.length;
    const prevBossPulls = runState.duel.seatB.pullsThisRound;

    const afterDraw = applyPvECircuitDraw(runState, {
      wheelPool: getActiveWheelPool(),
    });
    if (afterDraw === runState || !afterDraw.duel) return;

    runState = afterDraw;
    const volleyResolved =
      afterDraw.duel.history.length > prevHistoryLen ||
      afterDraw.phase !== "playing";

    if (!volleyResolved) {
      renderPvETable();
      if (playerPull) {
        playCircuitPullSweep(pveRefs, playerPull, "player");
      }
      if (
        afterDraw.duel.seatB.lastPull &&
        afterDraw.duel.seatB.pullsThisRound > prevBossPulls
      ) {
        playCircuitPullSweep(pveRefs, afterDraw.duel.seatB.lastPull, "rival");
      }
      return;
    }

    if (playerPull) {
      playCircuitPullSweep(pveRefs, playerPull, "player");
    }
    if (afterDraw.duel.lastOutcome) {
      void runPvEVolleyTransition(
        afterDraw.duel.lastOutcome,
        playerPull?.overloaded ? 240 : 120
      );
    } else {
      renderPvETable();
    }
  }

  function dispatchPvECircuitBank(): void {
    if (
      !runState ||
      runState.phase !== "playing" ||
      !runState.duel ||
      runState.duel.phase !== "playing" ||
      isAnimatingPvE
    ) {
      return;
    }
    if (!canBankCircuitVolley(runState.duel, "a")) {
      return;
    }
    void audio.unlock();
    audio.playMicroSwitch();

    const prevHistoryLen = runState.duel.history.length;
    const afterBank = applyPvECircuitBank(runState, {
      wheelPool: getActiveWheelPool(),
    });
    if (afterBank === runState || !afterBank.duel) return;

    runState = afterBank;
    const volleyResolved =
      afterBank.duel.history.length > prevHistoryLen ||
      afterBank.phase !== "playing";

    if (volleyResolved && afterBank.duel.lastOutcome) {
      void runPvEVolleyTransition(afterBank.duel.lastOutcome, 0);
    } else {
      renderPvETable();
    }
  }

  function enterPlayTableScene(welcomeToast?: string, bossEntrance = false): void {
    pveAnimToken += 1;
    isAnimatingPvE = false;
    flushCleanups(pveRailTiltCleanups);
    resetClashStageVisuals(pveRefs, pveStageTiltCleanups);

    if (!runState) {
      if (myTrueCard) {
        openPackStage("starter");
      } else {
        openOnboardingScene();
      }
      return;
    }
    if (runState.phase === "drafting") {
      openPackStage("breakthrough");
      return;
    }
    if (runState.phase === "victory" || runState.phase === "gameover") {
      void enterEndgameScene();
      return;
    }

    showScene("table");
    renderPvETable();

    if (bossEntrance) {
      audio.playBossEntry();
      vfx.flashStage("legendary", 0.38);
      if (!isReducedMotion()) {
        const slots = pveRefs.playerRail.querySelectorAll<HTMLElement>(
          ".clash-rail-slot:not(.clash-rail-slot--empty)"
        );
        slots.forEach((slotNode, idx) => {
          playSpringPop(
            slotNode,
            [
              { transform: "translateY(22px) scale(0.9)", opacity: 0.45 },
              { transform: "translateY(0) scale(1)", opacity: 1 },
            ],
            220 + idx * 50
          );
        });
      }
    }

    if (welcomeToast) {
      showTableToast(cleanNoEmoji(welcomeToast), false, 2300);
    } else if (runState?.boss) {
      showTableToast(
        `迎战【${cleanNoEmoji(runState.boss.name)}】— 引雷蓄池轰碎其道心即可破关拆匣`,
        false,
        2300
      );
    }
  }

  // -------------------------------------------------------------------------
  // 8B. Squad Inspect & Pre-Pull Series Circuit Reorder Modal (#drawer-squad)
  // -------------------------------------------------------------------------
  function canSwapSquadNow(ctx: SquadInspectContext): boolean {
    if (ctx === "pve") {
      return Boolean(
        runState &&
          runState.phase === "playing" &&
          !isAnimatingPvE &&
          runState.duel &&
          canReorderMatchSlots(runState.duel, "a")
      );
    }
    if (liveConn && liveView) {
      return Boolean(
        liveView.status === "playing" &&
          !isDrainingLiveClash &&
          liveView.youState.roundStatus === "pulling" &&
          liveView.youState.pullsThisRound === 0
      );
    }
    return Boolean(
      pvpState && !isAnimatingPvP && canReorderPvpMatch(pvpState)
    );
  }

  function createSwapBar(
    idx: number,
    totalCount: number,
    onSwap: (from: number, to: number) => void
  ): HTMLElement {
    const bar = document.createElement("div");
    bar.className = "dock-swap-bar";

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = `dock-swap-btn${idx === 0 ? " is-hidden" : ""}`;
    prevBtn.textContent = "‹";
    prevBtn.title = "前移串联槽位";
    prevBtn.setAttribute("aria-label", `将第 ${idx + 1} 槽卡牌左移`);
    prevBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onSwap(idx, idx - 1);
    });

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = `dock-swap-btn${idx >= totalCount - 1 ? " is-hidden" : ""}`;
    nextBtn.textContent = "›";
    nextBtn.title = "后移串联槽位";
    nextBtn.setAttribute("aria-label", `将第 ${idx + 1} 槽卡牌右移`);
    nextBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onSwap(idx, idx + 1);
    });

    bar.append(prevBtn, nextBtn);
    return bar;
  }

  function renderSquadModalContent(): void {
    flushCleanups(squadModalTiltCleanups);
    squadModalGrid.replaceChildren();

    const wheels: WheelDef[] =
      squadInspectContext === "pve"
        ? (runState?.wheels ?? [])
        : liveConn && liveView
          ? deserializeFighter(liveView.youFighter).wheels
          : (pvpState?.player.wheels ?? pvpLineupWheels);

    const swapAllowed = canSwapSquadNow(squadInspectContext);
    squadSwapHint.textContent = swapAllowed
      ? "本幕尚未引雷（0引）：可点 ‹ › 自由调整 1▸2▸3▸4 串联电路顺序（调序不改变道心上限）；轻触牌面开启 3D 鉴赏"
      : "白雷自左向右顺次流经 1▸2▸3▸4 槽放大入池；下幕开局未引雷前可再次自由调序（轻触牌面开启 3D 鉴赏）";

    for (let i = 0; i < MAX_WHEELS; i++) {
      const wheel = wheels[i];
      if (!wheel) {
        const emptySlot = document.createElement("div");
        emptySlot.className = "dock-slot dock-slot--empty";
        emptySlot.setAttribute("role", "listitem");
        emptySlot.textContent = `串联槽 ${i + 1} · 待结缘`;
        squadModalGrid.appendChild(emptySlot);
        continue;
      }

      const slotEl = document.createElement("div");
      slotEl.className = "dock-slot dock-slot--filled";
      slotEl.setAttribute("role", "listitem");
      slotEl.tabIndex = 0;

      const crown = document.createElement("span");
      crown.className = `dock-role-crown${i === 0 ? " dock-role-crown--hero" : ""}`;
      crown.textContent =
        i < wheels.length - 1 ? `${i + 1}▸ 串联槽` : `${i + 1} 尾槽`;

      const holo = buildHoloCardElement(wheel, squadModalTiltCleanups, {
        showQuote: false,
        isHero: i === 0,
      });

      slotEl.append(crown, holo);

      if (swapAllowed && wheels.length > 1) {
        slotEl.appendChild(
          createSwapBar(i, wheels.length, (fromIdx, toIdx) => {
            audio.playMicroSwitch();
            if (squadInspectContext === "pve" && runState) {
              reorderPvESlots(fromIdx, toIdx);
            } else if (liveConn && liveView) {
              liveConn.sendReorder(fromIdx, toIdx);
            } else if (pvpState) {
              pvpState = reorderPvpPlayerWheels(pvpState, fromIdx, toIdx);
              pvpLineupWheels = [...pvpState.player.wheels];
              renderPvpDuelStage();
            }
            renderSquadModalContent();
          })
        );
      }

      slotEl.addEventListener("click", () => openJumboCard(wheel));
      squadModalGrid.appendChild(slotEl);
    }
  }

  function openSquadDrawer(ctx: SquadInspectContext): void {
    closeAllDrawers();
    squadInspectContext = ctx;
    renderSquadModalContent();
    drawerSquad.hidden = false;
  }

  // -------------------------------------------------------------------------
  // 9. Scene 4 — Ascension Pantheon, Endless Tribulation & Persistence
  // -------------------------------------------------------------------------
  async function enterEndgameScene(): Promise<void> {
    const targetRun = runState;
    if (!targetRun) return;
    const startNavSeq = sceneNavSeq;

    const isVictory = targetRun.phase === "victory";
    const isEndlessAfterAscend =
      !isVictory && (Boolean(targetRun.ascendedEver) || targetRun.stage >= 4);
    const didAscend = isVictory || isEndlessAfterAscend;
    const artifact = mintRunArtifact(targetRun, true);
    const alreadySettled = settledEndgameRuns.has(targetRun);

    if (!alreadySettled) {
      settledEndgameRuns.add(targetRun);

      if (artifact.wheel) {
        const serialized = serializePhantomWheel(artifact.wheel);
        mintedSerializedPhantoms = [
          serialized,
          ...mintedSerializedPhantoms.filter((w) => w.id !== serialized.id),
        ].slice(0, 18);
        markWheelsCollected([artifact.wheel]);
        if (bridgeRef) {
          await bridgeRef.saveJson(
            STORAGE_KEYS.mintedPhantoms,
            mintedSerializedPhantoms
          );
        }
      }

      if (artifact.tombstone) {
        savedTombstones = [
          artifact.tombstone,
          ...savedTombstones.filter((t) => t.id !== artifact.tombstone!.id),
        ].slice(0, 16);
        if (bridgeRef) {
          await bridgeRef.saveJson(STORAGE_KEYS.tombstones, savedTombstones);
        }
      }

      careerStats = {
        ...careerStats,
        runs: careerStats.runs + (isEndlessAfterAscend ? 0 : 1),
        victories: careerStats.victories + (isVictory ? 1 : 0),
        bestScore: Math.max(careerStats.bestScore, targetRun.reputation),
        unlockedUgc: careerStats.unlockedUgc || didAscend,
      };
      if (bridgeRef) {
        await bridgeRef.saveJson(STORAGE_KEYS.career, careerStats);
      }

      const epitaphSummary = isVictory
        ? `${targetRun.wheels.length} 将同心阵 · 轰破 T4 终审超频`
        : isEndlessAfterAscend
          ? `渡劫圆满 · 闯至【${cleanNoEmoji(getStageName(targetRun.stage))}】`
          : cleanNoEmoji(targetRun.death?.title ?? "半途陨落");

      const playerEntry: Omit<LeaderboardEntry, "rank"> = {
        username: targetRun.user.username,
        initials: targetRun.user.initials,
        trustLevel: targetRun.user.trustLevel,
        score: targetRun.reputation,
        ascended: didAscend,
        wheels: targetRun.wheels.map((w) => cleanNoEmoji(w.name)),
        epitaphOrBuild: epitaphSummary,
        isPlayer: true,
      };

      const prevSavedLb = leaderboardsBySeed[currentPulse.seed] ?? [];
      const updatedLb = buildLeaderboard(currentPulse.seed, playerEntry, prevSavedLb);
      leaderboardsBySeed[currentPulse.seed] = updatedLb.filter((e) => e.isPlayer);
      if (bridgeRef) {
        await bridgeRef.saveJson(STORAGE_KEYS.leaderboards, leaderboardsBySeed);
      }

      const myRanked =
        updatedLb.find((e) => e.isPlayer && e.score === targetRun.reputation) ??
        updatedLb.find((e) => e.isPlayer);
      currentEndgameRank = myRanked?.rank;
      syncRankBadge();

      pvpLineupWheels = buildDefaultPvpSquad();
      void syncMyCardAndSquad();

      const submittedRep = targetRun.reputation;
      void net
        .submitAscensionRun({
          pulseSeed: currentPulse.seed,
          mode: targetRun.mode,
          score: targetRun.reputation,
          ascended: didAscend,
          stageReached: targetRun.stage,
          wheels: targetRun.wheels.map((w) => cleanNoEmoji(w.name)),
          epitaphOrBuild: playerEntry.epitaphOrBuild,
          displayName: targetRun.user.name,
          initials: targetRun.user.initials,
          trustLevel: targetRun.user.trustLevel,
          history: targetRun.history,
        })
        .then((res) => {
          if (!res?.ok) return;
          remotePveLeaderboard = res.pve;
          if (runState === targetRun) {
            currentEndgameRank = res.rank;
          }
          syncRankBadge();
          if (activeScene === "endgame" && runState === targetRun) {
            endgameMetaPill.textContent = `${didAscend ? "峰值声望" : "定格声望"} ${submittedRep.toLocaleString()} · 全站金榜 #${res.rank}`;
          }
        });
    }

    if (sceneNavSeq !== startNavSeq || runState !== targetRun) return;

    flushCleanups(endgameTiltCleanups);
    endgameShowcase.replaceChildren();
    endgameFeedback.hidden = true;

    const rankText = currentEndgameRank ? `今日金榜 #${currentEndgameRank}` : "自由渡劫";

    enterEndlessBtn.hidden = !isVictory;
    playAgainBtn.className = isVictory ? "ghost-pill" : "gold-cta-btn";

    if (isVictory) {
      endgameKicker.textContent = "T4 OVERCLOCK · CIRCUIT ASCENDED";
      endgameHeading.textContent = "四将同心 · 轰破 T4 终审超频";
      endgameMetaPill.textContent = `峰值声望 ${targetRun.reputation.toLocaleString()} · ${rankText}`;

      const peerWheel = targetRun.wheels.find(
        (w) => (w.fellow?.username ?? w.author?.username) !== targetRun.user.username
      );
      currentJoyTargetWheelName = cleanNoEmoji(
        peerWheel?.name ?? artifact.wheel?.name ?? targetRun.wheels[0]?.name ?? "飞升真身灵牌"
      );

      if (artifact.pmSimulation) {
        const firstLine = cleanNoEmoji(artifact.pmSimulation.split("\n")[0] ?? "");
        endgamePmBanner.textContent = `助阵回响已就绪 · ${firstLine}`;
        endgamePmBanner.hidden = false;
      } else {
        endgamePmBanner.textContent = `已将飞升真身灵牌【${cleanNoEmoji(artifact.wheel?.name ?? currentJoyTargetWheelName)}】铸入全站卡池`;
        endgamePmBanner.hidden = false;
      }

      sendJoyPmBtn.hidden = false;
      openVictoryUgcBtn.hidden = false;

      const squadGrid = document.createElement("div");
      squadGrid.className = "pantheon-squad-grid";
      targetRun.wheels.forEach((w, idx) => {
        const wrap = document.createElement("div");
        wrap.className = "album-item";
        wrap.title = `点击 3D 鉴赏【${cleanNoEmoji(w.name)}】`;
        wrap.appendChild(
          buildHoloCardElement(w, endgameTiltCleanups, {
            showQuote: true,
            isHero: idx === 0,
          })
        );
        wrap.addEventListener("click", () => openJumboCard(w));
        squadGrid.appendChild(wrap);
      });
      endgameShowcase.appendChild(squadGrid);
    } else {
      endgameKicker.textContent = isEndlessAfterAscend
        ? "无尽天劫 · 仙台留名"
        : "道心受挫 · 残碑铭文";
      endgameHeading.textContent = isEndlessAfterAscend
        ? `渡劫圆满 · 止步 ${cleanNoEmoji(getStageName(targetRun.stage))}`
        : cleanNoEmoji(targetRun.death?.title ?? "渡劫半途抱憾陨落");
      endgameMetaPill.textContent = `${isEndlessAfterAscend ? "天劫峰值" : "定格声望"} ${targetRun.reputation.toLocaleString()} · ${rankText}`;
      endgamePmBanner.hidden = true;
      sendJoyPmBtn.hidden = true;
      openVictoryUgcBtn.hidden = !isEndlessAfterAscend;

      const tombCard: EventCard = artifact.tombstone ?? {
        id: "tomb-fallback",
        title: `@${targetRun.user.username} 的遗落仙台`,
        category: "牌手墓碑",
        body: targetRun.death?.epitaph ?? "已化作社区残碑传说，静待后辈道友再战。",
        isTombstone: true,
        left: {
          label: "薪火相传",
          hint: "",
          impact: { baseRep: 20, flavorOutcome: "" },
        },
        right: {
          label: "稳健护道",
          hint: "",
          impact: { baseRep: 20, flavorOutcome: "" },
        },
      };

      const tombWrap = document.createElement("div");
      tombWrap.className = "tombstone-card-wrap";

      const tarotArticle = document.createElement("article");
      tarotArticle.className = "tarot-card";

      const head = document.createElement("header");
      head.className = "tarot-card__head";
      const chipLeft = document.createElement("span");
      chipLeft.className = "tarot-chip";
      chipLeft.textContent = `共引雷 ${targetRun.totalTurn} 幕`;
      const chipRight = document.createElement("span");
      chipRight.className = "tarot-chip tarot-chip--special";
      chipRight.textContent = "残碑铭文";
      head.append(chipLeft, chipRight);

      const artDiv = document.createElement("div");
      artDiv.className = "tarot-card__art";
      artDiv.appendChild(createTarotIllustration(tombCard));

      const contentDiv = document.createElement("div");
      contentDiv.className = "tarot-card__content";
      const titleH3 = document.createElement("h3");
      titleH3.className = "tarot-card__title";
      titleH3.textContent = cleanNoEmoji(tombCard.title);
      const epitaphP = document.createElement("p");
      epitaphP.className = "tarot-card__body";
      epitaphP.textContent = cleanNoEmoji(targetRun.death?.epitaph ?? tombCard.body);
      contentDiv.append(titleH3, epitaphP);

      const foot = document.createElement("footer");
      foot.className = "tarot-card__choices-hint";
      const fSpan = document.createElement("span");
      fSpan.textContent = "重整四槽串联电路 · 再登机房渡劫台";
      foot.appendChild(fSpan);

      tarotArticle.append(head, artDiv, contentDiv, foot);
      tombWrap.appendChild(tarotArticle);
      endgameShowcase.appendChild(tombWrap);
    }

    showScene("endgame");
  }

  // -------------------------------------------------------------------------
  // 10. Scene 5 — Series-Circuit PvP Arena (Live WebSocket + Offline AI)
  // -------------------------------------------------------------------------
  function buildDefaultPvpSquad(): WheelDef[] {
    const out: WheelDef[] = [];
    const seen = new Set<string>();

    const pushUnique = (w: WheelDef | undefined) => {
      if (!w || out.length >= MAX_WHEELS) return;
      if (seen.has(w.id)) return;
      seen.add(w.id);
      out.push({ ...w, starLevel: w.starLevel ?? 1 });
    };

    if (runState && runState.wheels.length > 0) {
      for (const w of runState.wheels) {
        pushUnique(w);
      }
    }

    const activeTrue =
      myTrueCard ?? trueCardsByUser[currentUser.id] ?? buildDefaultTrueCard(currentUser, 0);
    pushUnique(trueCardToWheel(activeTrue));

    const catalog = getFullAlbumCatalog();
    const ownedSorted = catalog
      .filter((w) => collectedWheelIds.has(w.id))
      .sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]);
    for (const w of ownedSorted) {
      pushUnique(w);
    }

    for (const w of [...DEFAULT_PHANTOM_WHEELS, ...BASE_WHEELS]) {
      pushUnique(w);
    }

    return ensureMinimumStarterSquad(
      out,
      currentPulse.seed,
      getActiveWheelPool(),
      MIN_STARTER_SQUAD_SIZE
    ).slice(0, MAX_WHEELS);
  }

  function buildPlayerFighter(): PvpFighter {
    if (pvpLineupWheels.length === 0) {
      pvpLineupWheels = buildDefaultPvpSquad();
    }
    return {
      id: currentUser.id,
      username: currentUser.username,
      displayName: myTrueCard?.displayName ?? currentUser.name,
      trustLevel: currentUser.trustLevel,
      avatarSeed: myTrueCard?.avatarSeed ?? currentUser.username,
      avatarUrl: currentUser.avatarUrl,
      taunt: myTrueCard?.quote ?? "串联四槽已就位，引雷过阵见真章！",
      wheels: pvpLineupWheels,
    };
  }

  function attachSlotDragReorder(
    slotEl: HTMLElement,
    idx: number,
    canDrag: () => boolean,
    onSwap: (fromIdx: number, toIdx: number) => void
  ): void {
    slotEl.draggable = true;
    slotEl.addEventListener("dragstart", (ev) => {
      if (!canDrag()) {
        ev.preventDefault();
        return;
      }
      dockDragSourceIdx = idx;
      slotEl.classList.add("is-drag-source");
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = "move";
        ev.dataTransfer.setData("text/plain", String(idx));
      }
    });
    slotEl.addEventListener("dragover", (ev) => {
      if (dockDragSourceIdx === null || dockDragSourceIdx === idx) return;
      ev.preventDefault();
      slotEl.classList.add("is-drop-target");
    });
    slotEl.addEventListener("dragleave", () => {
      slotEl.classList.remove("is-drop-target");
    });
    slotEl.addEventListener("drop", (ev) => {
      ev.preventDefault();
      slotEl.classList.remove("is-drop-target");
      const fromIdx = dockDragSourceIdx;
      dockDragSourceIdx = null;
      if (fromIdx !== null && fromIdx !== idx && canDrag()) {
        onSwap(fromIdx, idx);
      }
    });
    slotEl.addEventListener("dragend", () => {
      dockDragSourceIdx = null;
      slotEl.classList.remove("is-drag-source", "is-drop-target");
    });
  }

  function getMergedPvpRivals(): PvpFighter[] {
    const out: PvpFighter[] = [];
    const seen = new Set<string>();
    for (const snap of remoteCommunitySquads) {
      if (snap.username === currentUser.username || snap.id === currentUser.id) {
        continue;
      }
      const hydrated = deserializeFighter(snap);
      for (const w of hydrated.wheels) {
        remoteSyncedWheelIds.add(w.id);
      }
      if (!seen.has(hydrated.username)) {
        seen.add(hydrated.username);
        out.push(hydrated);
      }
    }
    for (const localRiv of getPvpRivals(currentPulse, getHydratedMintedPhantoms())) {
      if (!seen.has(localRiv.username)) {
        seen.add(localRiv.username);
        out.push(localRiv);
      }
    }
    return out;
  }

  function clearLiveWaitTimer(): void {
    if (liveWaitIntervalId) {
      window.clearInterval(liveWaitIntervalId);
      liveWaitIntervalId = 0;
    }
  }

  function clearLiveTurnTimer(): void {
    if (liveTurnTimerIntervalId) {
      window.clearInterval(liveTurnTimerIntervalId);
      liveTurnTimerIntervalId = 0;
    }
    lastTickedSecond = -1;
    pvpTimerPill.hidden = true;
    pvpTimerPill.classList.remove("is-urgent");
  }

  function teardownLiveDuel(): void {
    pvpAnimToken += 1;
    isAnimatingPvP = false;
    clearLiveWaitTimer();
    clearLiveTurnTimer();
    liveClashQueue.length = 0;
    isDrainingLiveClash = false;
    flushCleanups(pvpRailTiltCleanups);
    resetClashStageVisuals(pvpRefs, pvpStageTiltCleanups);

    if (playerEmoteHideTimer) {
      window.clearTimeout(playerEmoteHideTimer);
      playerEmoteHideTimer = 0;
    }
    if (rivalEmoteHideTimer) {
      window.clearTimeout(rivalEmoteHideTimer);
      rivalEmoteHideTimer = 0;
    }
    if (liveConn) {
      const ref = liveConn;
      liveConn = null;
      ref.close();
    }
    liveView = null;
    liveConnPhase = "closed";
    liveRematchState = null;

    pvpWaitPanel.hidden = true;
    pvpWaitAiFallbackBtn.hidden = true;
    pvpTimerPill.hidden = true;
    pvpTimerPill.classList.remove("is-urgent");
    pvpRivalStatusPill.hidden = true;
    pvpRivalStatusPill.classList.remove("is-rival-locked", "is-ghost", "is-reconnecting");
    pvpRatingPill.hidden = true;
    pvpRematchStatus.hidden = true;
    pvpPlayerEmoteBubble.hidden = true;
    pvpRivalEmoteBubble.hidden = true;
    pvpRematchBtn.disabled = false;
    pvpRematchBtn.textContent = "再战一局";
  }

  function syncPvpLobbyModeUi(): void {
    pvpModeRoomBtn.classList.toggle("is-active", pvpLobbyMode === "room");
    pvpModeRoomBtn.setAttribute("aria-selected", String(pvpLobbyMode === "room"));

    pvpModeQuickBtn.classList.toggle("is-active", pvpLobbyMode === "quick");
    pvpModeQuickBtn.setAttribute("aria-selected", String(pvpLobbyMode === "quick"));

    pvpModeAiBtn.classList.toggle("is-active", pvpLobbyMode === "ai");
    pvpModeAiBtn.setAttribute("aria-selected", String(pvpLobbyMode === "ai"));

    const waiting = !pvpWaitPanel.hidden;
    pvpPanelRoom.hidden = waiting || pvpLobbyMode !== "room";
    pvpPanelQuick.hidden = waiting || pvpLobbyMode !== "quick";
    pvpPanelAi.hidden = waiting || pvpLobbyMode !== "ai";
  }

  function setPvpLobbyMode(mode: PvpLobbyMode): void {
    pvpLobbyMode = mode;
    if (!pvpWaitPanel.hidden) {
      teardownLiveDuel();
    }
    syncPvpLobbyModeUi();
  }

  async function copyRoomInviteText(rawCode?: string): Promise<void> {
    if (!bridgeRef) return;
    const code = sanitizeRoomInput(rawCode || pvpRoomInput.value || "8848") ?? "8848";
    pvpRoomInput.value = code;
    let inviteUrl = `?room=${code}`;
    try {
      if (typeof window !== "undefined" && window.location) {
        inviteUrl = `${window.location.origin}${window.location.pathname}?room=${code}`;
      }
    } catch {
      // Keep relative query fallback.
    }
    const shareText = `《VOLT CIRCUIT》真人仙台暗号 #${code} 已设擂，打开同链接同步引雷过阵：${inviteUrl}`;
    const ok = await bridgeRef.copyText(shareText);
    showGlobalToast(
      ok
        ? `已复制仙台 #${code} 邀战口令 · 发给道友或双开标签页即刻引雷过阵`
        : "当前环境剪贴板受限，请重试复制"
    );
  }

  function formatEmoteBubbleText(
    icon: string | undefined,
    bubbleText: string
  ): string {
    const cleanIcon = icon ? cleanNoEmoji(icon) : "";
    const trimmed = cleanNoEmoji(bubbleText);
    if (!cleanIcon || trimmed.startsWith(cleanIcon)) {
      return trimmed;
    }
    return `【${cleanIcon}】${trimmed}`;
  }

  function showPvpEmoteBubble(target: "you" | "rival", bubbleText: string): void {
    const el = target === "you" ? pvpPlayerEmoteBubble : pvpRivalEmoteBubble;
    el.textContent = cleanNoEmoji(bubbleText);
    el.hidden = false;
    playSpringPop(
      el,
      [
        { transform: "scale(0.65) translateY(6px)", opacity: 0 },
        { transform: "scale(1.1) translateY(-2px)", opacity: 1 },
        { transform: "scale(1) translateY(0)", opacity: 1 },
      ],
      230
    );

    if (target === "you") {
      if (playerEmoteHideTimer) window.clearTimeout(playerEmoteHideTimer);
      playerEmoteHideTimer = window.setTimeout(() => {
        pvpPlayerEmoteBubble.hidden = true;
      }, 2500);
    } else {
      if (rivalEmoteHideTimer) window.clearTimeout(rivalEmoteHideTimer);
      rivalEmoteHideTimer = window.setTimeout(() => {
        pvpRivalEmoteBubble.hidden = true;
      }, 2500);
    }
  }

  function renderPvpEmoteBar(): void {
    pvpEmoteBar.replaceChildren();
    for (const emote of LIVE_EMOTES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "emote-chip-btn";
      const sealSpec = EMOTE_SEAL_MAP[emote.id] ?? { seal: "传", variant: "cinnabar" };
      btn.appendChild(createCinnabarSealSvg(sealSpec.seal, sealSpec.variant));
      const cleanLabel = cleanNoEmoji(emote.label);
      const cleanBubble = cleanNoEmoji(emote.bubbleText);
      btn.title = `传音【${cleanLabel}】：「${cleanBubble}」`;
      btn.setAttribute("aria-label", `传音：${cleanLabel}`);
      btn.addEventListener("click", () => {
        void audio.unlock();
        if (liveConn && liveView && liveView.status !== "waiting_for_rival") {
          liveConn.sendEmote(emote.id);
          return;
        }
        audio.playEmotePop();
        showPvpEmoteBubble("you", formatEmoteBubbleText(sealSpec.seal, cleanBubble));
        if (pvpState && pvpState.phase !== "finished") {
          const replyEmote =
            emote.id === "unplug_taunt"
              ? getEmoteDef("qin_shield")
              : emote.id === "mercy_boss"
                ? getEmoteDef("question_mark")
                : getEmoteDef("unplug_taunt");
          const replySeal = EMOTE_SEAL_MAP[replyEmote.id]?.seal ?? "应";
          window.setTimeout(() => {
            if (activeScene === "pvp" && !pvpDuelStage.hidden && !liveConn) {
              audio.playEmotePop();
              showPvpEmoteBubble(
                "rival",
                formatEmoteBubbleText(replySeal, replyEmote.bubbleText)
              );
            }
          }, 520);
        }
      });
      pvpEmoteBar.appendChild(btn);
    }
  }

  function syncLiveDuelHud(): void {
    if (!liveConn || !liveView) {
      pvpRivalStatusPill.hidden = false;
      pvpRivalStatusPill.classList.remove("is-rival-locked", "is-ghost", "is-reconnecting");
      pvpRivalStatusPill.textContent = "道友守擂";
      pvpTimerPill.hidden = true;
      pvpRatingPill.hidden = true;
      pvpRematchStatus.hidden = true;
      pvpRematchBtn.disabled = false;
      pvpRematchBtn.textContent = "再战一局";
      return;
    }

    pvpRivalStatusPill.hidden = false;
    pvpRivalStatusPill.classList.remove(
      "is-rival-locked",
      "is-ghost",
      "is-reconnecting"
    );
    if (liveView.rivalState.roundStatus !== "pulling" && liveView.status === "playing") {
      pvpRivalStatusPill.classList.add("is-rival-locked");
      pvpRivalStatusPill.textContent =
        liveView.rivalState.roundStatus === "overloaded"
          ? "对手429泄压"
          : "对手已收功";
    } else if (liveView.isGhostRival) {
      pvpRivalStatusPill.classList.add("is-ghost");
      pvpRivalStatusPill.textContent = "道友残影";
    } else if (!liveView.rivalConnected && liveView.status !== "finished") {
      pvpRivalStatusPill.classList.add("is-reconnecting");
      pvpRivalStatusPill.textContent =
        liveConnPhase === "reconnecting" ? "重连同步中" : "对手重连中";
    } else {
      pvpRivalStatusPill.textContent = "真人在线";
    }

    if (liveView.status === "finished") {
      if (typeof liveView.ratingDelta === "number") {
        const delta = liveView.ratingDelta;
        pvpRatingPill.hidden = false;
        pvpRatingPill.dataset.sign = delta < 0 ? "neg" : "pos";
        pvpRatingPill.textContent = `论剑天梯 ${delta >= 0 ? `+${delta}` : delta}`;
      } else {
        pvpRatingPill.hidden = true;
      }

      if (liveRematchState) {
        pvpRematchStatus.hidden = false;
        if (liveRematchState.youReady && !liveRematchState.rivalReady) {
          pvpRematchStatus.textContent = "已发起再战邀约 · 静候道友应战";
          pvpRematchBtn.disabled = true;
          pvpRematchBtn.textContent = "静候对手";
        } else if (liveRematchState.rivalReady && !liveRematchState.youReady) {
          pvpRematchStatus.textContent = "对手邀你再战一局 · 点击下方应战";
          pvpRematchBtn.disabled = false;
          pvpRematchBtn.textContent = "应战重开";
        } else {
          pvpRematchStatus.textContent = "双方已应战 · 即将重启引雷对决";
          pvpRematchBtn.disabled = true;
          pvpRematchBtn.textContent = "即将开局";
        }
      } else {
        pvpRematchStatus.hidden = true;
        pvpRematchBtn.disabled = false;
        pvpRematchBtn.textContent = "再战一局";
      }
    } else {
      pvpRatingPill.hidden = true;
      pvpRematchStatus.hidden = true;
    }
  }

  function startLiveTurnTimer(): void {
    clearLiveTurnTimer();
    if (!liveConn || !liveView) return;
    if (liveView.status !== "playing" || liveView.turnDeadlineMs === null) {
      return;
    }

    const tick = () => {
      if (
        !liveConn ||
        !liveView ||
        liveView.status !== "playing" ||
        liveView.turnDeadlineMs === null ||
        isDrainingLiveClash
      ) {
        pvpTimerPill.hidden = true;
        return;
      }
      const nowServer = Date.now() + liveConn.getClockOffsetMs();
      const remSec = Math.max(
        0,
        Math.ceil((liveView.turnDeadlineMs - nowServer) / 1000)
      );
      pvpTimerPill.hidden = false;
      pvpTimerPill.textContent = `余 ${remSec}s`;
      const needMyAction = liveView.youState.roundStatus === "pulling";
      const urgent = remSec <= 4;
      pvpTimerPill.classList.toggle("is-urgent", urgent && needMyAction);

      if (remSec !== lastTickedSecond && remSec > 0 && remSec <= 6 && needMyAction) {
        lastTickedSecond = remSec;
        audio.playCountdownTick(urgent);
      }
    };

    tick();
    liveTurnTimerIntervalId = window.setInterval(tick, 250);
  }

  function renderPvpLobby(): void {
    flushCleanups(pvpTiltCleanups);
    pvpLobbyStage.hidden = false;
    pvpDuelStage.hidden = true;
    syncNetStatusUi();
    syncPvpLobbyModeUi();

    if (pvpLineupWheels.length === 0) {
      pvpLineupWheels = buildDefaultPvpSquad();
    }

    pvpLineupDock.replaceChildren();
    pvpLineupWheels.forEach((wheel, idx) => {
      const slotEl = document.createElement("div");
      slotEl.className = "dock-slot dock-slot--filled";
      slotEl.setAttribute("role", "listitem");
      slotEl.title = `串联槽 ${idx + 1}【${cleanNoEmoji(wheel.name)}】· 点击 3D 鉴赏 · 点 ‹ › 或拖拽调整 1▸2▸3▸4 顺序`;

      const crown = document.createElement("span");
      crown.className = `dock-role-crown${idx === 0 ? " dock-role-crown--hero" : ""}`;
      crown.textContent =
        idx < pvpLineupWheels.length - 1 ? `${idx + 1}▸ 槽` : `${idx + 1} 尾槽`;

      const holo = buildHoloCardElement(wheel, pvpTiltCleanups, {
        showQuote: false,
        isHero: idx === 0,
      });
      slotEl.append(crown, holo);

      if (pvpLineupWheels.length > 1) {
        const doLobbySwap = (fromIdx: number, toIdx: number) => {
          audio.playMicroSwitch();
          pvpLineupWheels = reorderPvpPlayerWheels(pvpLineupWheels, fromIdx, toIdx);
          void syncMyCardAndSquad();
          renderPvpLobby();
        };
        slotEl.appendChild(createSwapBar(idx, pvpLineupWheels.length, doLobbySwap));
        attachSlotDragReorder(
          slotEl,
          idx,
          () => pvpWaitPanel.hidden,
          doLobbySwap
        );
      }

      slotEl.addEventListener("click", () => openJumboCard(wheel));
      pvpLineupDock.appendChild(slotEl);
    });

    pvpRivalsPool = getMergedPvpRivals();
    pvpRivalList.replaceChildren();

    const makeRivalChip = (label: string, idx: number, tip?: string) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `rival-chip-btn${selectedRivalIdx === idx ? " is-selected" : ""}`;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(selectedRivalIdx === idx));
      btn.textContent = cleanNoEmoji(label);
      if (tip) btn.title = cleanNoEmoji(tip);
      btn.addEventListener("click", () => {
        audio.playMicroSwitch();
        selectedRivalIdx = idx;
        renderPvpLobby();
      });
      return btn;
    };

    pvpRivalList.appendChild(
      makeRivalChip("随机守擂", -1, "随机迎战一位 竞技场守擂道友")
    );
    pvpRivalsPool.forEach((riv, idx) => {
      pvpRivalList.appendChild(
        makeRivalChip(
          `${riv.displayName} Lv.${riv.trustLevel}`,
          idx,
          `@${riv.username}：「${riv.taunt}」`
        )
      );
    });
  }

  function reorderActivePvpSlots(fromIdx: number, toIdx: number): void {
    if (liveConn && liveView) {
      if (
        liveView.status !== "playing" ||
        isDrainingLiveClash ||
        liveView.youState.roundStatus !== "pulling" ||
        liveView.youState.pullsThisRound > 0
      ) {
        return;
      }
      const len = liveView.youState.slots.length;
      if (
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= len ||
        toIdx >= len ||
        fromIdx === toIdx
      ) {
        return;
      }
      liveConn.sendReorder(fromIdx, toIdx);
      return;
    }

    if (
      !pvpState ||
      pvpState.phase === "finished" ||
      isAnimatingPvP ||
      !canReorderPvpMatch(pvpState)
    ) {
      return;
    }
    const nextState = reorderPvpPlayerWheels(pvpState, fromIdx, toIdx);
    if (nextState === pvpState) return;
    pvpState = nextState;
    pvpLineupWheels = [...pvpState.player.wheels];
    void syncMyCardAndSquad();
    renderPvpDuelStage();
  }

  function dispatchPvpCircuitFilter(): void {
    if (liveConn && liveView) {
      if (
        liveView.status !== "playing" ||
        isDrainingLiveClash ||
        liveView.youState.roundStatus !== "pulling" ||
        liveView.youState.cloudCounts.totalLeft <= 0
      ) {
        return;
      }
      if (liveView.youState.allInUsed) {
        showGlobalToast("本局一次性始皇滤波已耗尽", 1500);
        return;
      }
      if (liveView.youState.filterArmed) {
        showGlobalToast("始皇滤波已就绪，请点击引雷过阵", 1500);
        return;
      }
      void audio.unlock();
      liveConn.sendCircuitFilter(liveView.roundNumber);
      return;
    }

    if (
      !pvpState ||
      pvpState.phase === "finished" ||
      pvpState.duel.phase !== "playing" ||
      isAnimatingPvP
    ) {
      return;
    }
    if (!canArmCircuitFilter(pvpState.duel, "a")) {
      if (pvpState.duel.seatA.allInUsed) {
        showGlobalToast("本局一次性始皇滤波已耗尽", 1500);
      }
      return;
    }
    void audio.unlock();
    const res = applyOfflinePvpFilter(pvpState);
    if (!res.ok) {
      if (res.error) {
        showGlobalToast(cleanNoEmoji(res.error), 1500);
      }
      return;
    }
    pvpState = res.state;
    audio.playAllInHorn();
    showGlobalToast("始皇滤波已启 · 下一引必化净白双脉冲过阵", 1800);
    renderPvpDuelStage();
  }

  function renderPvpDuelStage(): void {
    // Branch A: Live WebSocket Series-Circuit Duel (DuelRoomViewState)
    if (liveConn && liveView && liveView.status !== "waiting_for_rival") {
      const rivSnap = liveView.rivalFighter
        ? deserializeFighter(liveView.rivalFighter)
        : null;
      const phaseMapped: "playing" | "finished" =
        liveView.status === "finished" ? "finished" : "playing";

      const youPulling = liveView.youState.roundStatus === "pulling";
      const rivalPulling = liveView.rivalState.roundStatus === "pulling";
      const lastPull = liveView.youState.lastPull;

      let bannerTitle: string;
      let bannerDetail: string;
      if (lastPull && liveView.youState.pullsThisRound > 0 && youPulling) {
        const pullNarr = formatCircuitPullNarration(lastPull);
        bannerTitle = pullNarr.headline;
        bannerDetail = pullNarr.detail;
      } else if (!youPulling && rivalPulling) {
        bannerTitle =
          liveView.youState.roundStatus === "overloaded"
            ? "我方已触发 429 过载泄压 · 等待对手 6s 收尾齐射"
            : "我方已收功锁池 · 对手 6 秒紧迫倒计时中";
        bannerDetail = "双方均停手或倒计时归零后，立即开启双釜齐射对轰";
      } else if (!rivalPulling && youPulling) {
        bannerTitle =
          liveView.rivalState.roundStatus === "overloaded"
            ? "对手已 429 过载泄压！紧迫倒计时内稳妥收功或乘胜追击"
            : "对手已收功锁池 · 紧迫倒计时内可继续引雷反超或收功";
        bannerDetail =
          "白雷顺 1▸2▸3▸4 串联放大入池，红雷亮告警灯（满 3 灯触发 429 泄压）";
      } else if (liveView.lastOutcome && liveView.roundNumber > 1) {
        bannerTitle = liveView.lastOutcome.headline;
        bannerDetail =
          "新幕劫雷云已重置 · 未引雷前可左右拖拽下方卡牌调换 1▸2▸3▸4 串联顺序";
      } else {
        bannerTitle = `第 ${liveView.roundNumber} 幕 · 18 秒同云引雷过阵`;
        bannerDetail =
          "点击雷云或【引雷过阵】通电蓄能；未引雷前可拖拽调换 1▸2▸3▸4 串联顺序";
      }

      const canReorder =
        liveView.status === "playing" &&
        !isDrainingLiveClash &&
        youPulling &&
        liveView.youState.pullsThisRound === 0;

      const vm: ClashTableViewModel = {
        mode: "pvp",
        phase: phaseMapped,
        mySeat: liveView.mySeat,
        roundNumber: liveView.roundNumber,
        maxRounds: liveView.maxRounds,
        bankBonusThunder: getCloudRecipeForRound(
          liveView.roundNumber,
          liveView.anomaly.id
        ).bankBonus,
        anomaly: liveView.anomaly,
        isBusy: isDrainingLiveClash,
        canReorder,
        rivalDisplayName: rivSnap
          ? `@${rivSnap.username} · ${cleanNoEmoji(rivSnap.displayName)}`
          : "在线道友",
        rivalRoleBadge: liveView.roomCode
          ? `仙台 #${liveView.roomCode}`
          : "全站速配",
        rivalView: liveView.rivalState,
        playerView: liveView.youState,
        bannerTitle,
        bannerDetail,
        recentLogs: liveView.battleLog,
        onReorder: (fromIdx, toIdx) => {
          reorderActivePvpSlots(fromIdx, toIdx);
        },
        onOpenSquad: () => openSquadDrawer("pvp"),
      };

      renderClashTabletop(pvpRefs, pvpRailTiltCleanups, vm);
      syncLiveDuelHud();
      syncTopBar();

      if (liveView.status === "finished" && !isDrainingLiveClash) {
        const won = liveView.winner === "player";
        pvpResultPanel.hidden = false;
        pvpResultTitle.textContent = won
          ? "齐射大捷 · 劫雷破阵"
          : "惜败半招 · 改日再战";
        const rName = rivSnap ? `@${rivSnap.username}` : "对手";
        pvpResultSummary.textContent = won
          ? `第 ${liveView.roundNumber} 幕轰碎 ${rName} 道心 · 己方剩余 ${formatHpHearts(liveView.youState.hp, liveView.youState.maxHp)}`
          : `第 ${liveView.roundNumber} 幕惜败于 ${rName}（对手剩余 ${formatHpHearts(liveView.rivalState.hp, liveView.rivalState.maxHp)}）`;
      } else {
        pvpResultPanel.hidden = true;
      }
      return;
    }

    // Branch B: Offline AI / Room Seed Series-Circuit Duel
    if (!pvpState) return;
    const duel = pvpState.duel;
    const playerView = toPublicFighterView(duel.seatA);
    const rivalView = toPublicFighterView(duel.seatB);
    const lastPull = playerView.lastPull;
    const lastOut = duel.lastOutcome;

    let bannerTitle: string;
    let bannerDetail: string;
    if (lastPull && playerView.pullsThisRound > 0) {
      const pullNarr = formatCircuitPullNarration(lastPull);
      bannerTitle = pullNarr.headline;
      bannerDetail = pullNarr.detail;
    } else if (lastOut && duel.roundNumber > 1) {
      bannerTitle = lastOut.headline;
      bannerDetail =
        "新幕劫雷云已重置 · 未引雷前可左右拖拽下方卡牌调换 1▸2▸3▸4 串联顺序";
    } else {
      bannerTitle = `@${pvpState.rival.username}：「${cleanNoEmoji(pvpState.rival.taunt)}」`;
      bannerDetail =
        "点击雷云或【引雷过阵】通电蓄能；未引雷前可拖拽下方四槽调整串联顺序";
    }

    const canReorder =
      pvpState.phase !== "finished" &&
      !isAnimatingPvP &&
      canReorderPvpMatch(pvpState);

    const vm: ClashTableViewModel = {
      mode: "pvp",
      phase: duel.phase,
      mySeat: "a",
      roundNumber: duel.roundNumber,
      maxRounds: duel.maxRounds,
      bankBonusThunder: duel.bankBonusThunder,
      anomaly: duel.anomaly,
      isBusy: isAnimatingPvP,
      canReorder,
      rivalDisplayName: `@${pvpState.rival.username} · ${cleanNoEmoji(pvpState.rival.displayName)}`,
      rivalRoleBadge: pvpState.roomCode
        ? `同种仙台 #${pvpState.roomCode}`
        : `Lv.${pvpState.rival.trustLevel} 守擂演武`,
      rivalView,
      playerView,
      bannerTitle,
      bannerDetail,
      recentLogs: duel.battleLog,
      onReorder: (fromIdx, toIdx) => {
        reorderActivePvpSlots(fromIdx, toIdx);
      },
      onOpenSquad: () => openSquadDrawer("pvp"),
    };

    renderClashTabletop(pvpRefs, pvpRailTiltCleanups, vm);
    syncLiveDuelHud();
    syncTopBar();

    if (pvpState.phase === "finished" && !isAnimatingPvP) {
      const won = pvpState.winner === "player";
      pvpResultPanel.hidden = false;
      pvpResultTitle.textContent = won
        ? "齐射大捷 · 劫雷破阵"
        : "惜败半招 · 改日再战";
      pvpResultSummary.textContent = won
        ? `第 ${pvpState.duel.roundNumber} 幕轰碎 @${pvpState.rival.username} 道心 · 己方剩余 ${formatHpHearts(pvpState.duel.seatA.hp, pvpState.duel.seatA.maxHp)}`
        : `第 ${pvpState.duel.roundNumber} 幕惜败于 @${pvpState.rival.username}（对手剩余 ${formatHpHearts(pvpState.duel.seatB.hp, pvpState.duel.seatB.maxHp)}）`;
    } else {
      pvpResultPanel.hidden = true;
    }
  }

  async function runOfflinePvpVolleyTransition(
    outcome: ClashRoundOutcome,
    preDelayMs = 0
  ): Promise<void> {
    if (!pvpState) return;
    const token = ++pvpAnimToken;
    isAnimatingPvP = true;

    try {
      await playCircuitVolleySequence({
        refs: pvpRefs,
        stageTiltBucket: pvpStageTiltCleanups,
        outcome,
        mySeat: "a",
        playerMaxHp: pvpState.duel.seatA.maxHp,
        rivalMaxHp: pvpState.duel.seatB.maxHp,
        battleLog: pvpState.duel.battleLog,
        expectedToken: token,
        getToken: () => pvpAnimToken,
        preDelayMs,
        onTopHeartsSync: (hp, maxHp) => {
          mountDaoHearts(topHeroHearts, hp, maxHp, { compact: true });
        },
      });

      if (token !== pvpAnimToken || !pvpState) return;

      if (pvpState.phase === "finished") {
        const won = pvpState.winner === "player";
        careerStats = {
          ...careerStats,
          pvpWins: (careerStats.pvpWins ?? 0) + (won ? 1 : 0),
          pvpLosses: (careerStats.pvpLosses ?? 0) + (won ? 0 : 1),
        };
        if (bridgeRef) {
          void bridgeRef.saveJson(STORAGE_KEYS.career, careerStats);
        }

        if (won) {
          audio.playAscension();
          const [px, py] = stageCenterCoords(0.42);
          vfx.burstAt(px, py, "legendary", 88);
          vfx.flashStage("legendary", 0.72);
          vfx.shakeStage("heavy");
        } else {
          audio.playCrash();
          vfx.shakeStage("heavy");
        }

        await sleepMs(isReducedMotion() ? 40 : 320);
        if (token !== pvpAnimToken) return;
      }

      isAnimatingPvP = false;
      resetClashStageVisuals(pvpRefs, pvpStageTiltCleanups);
      renderPvpDuelStage();
    } finally {
      if (token === pvpAnimToken) {
        isAnimatingPvP = false;
      }
    }
  }

  function dispatchPvpCircuitDraw(): void {
    if (liveConn && liveView) {
      if (
        liveView.status !== "playing" ||
        isDrainingLiveClash ||
        liveView.youState.roundStatus !== "pulling" ||
        liveView.youState.cloudCounts.totalLeft <= 0
      ) {
        return;
      }
      void audio.unlock();
      liveConn.sendCircuitDraw(liveView.roundNumber);
      return;
    }

    if (
      !pvpState ||
      pvpState.phase === "finished" ||
      pvpState.duel.phase !== "playing" ||
      isAnimatingPvP
    ) {
      return;
    }
    if (!canPullCircuitBolt(pvpState.duel, "a")) {
      audio.playMicroSwitch();
      return;
    }
    void audio.unlock();

    const res = applyOfflinePvpDraw(pvpState, "veteran");
    if (!res.ok) {
      if (res.error) {
        showGlobalToast(cleanNoEmoji(res.error), 1500);
      }
      return;
    }

    pvpState = res.state;
    if (!res.volleyOutcome) {
      renderPvpDuelStage();
      if (res.playerPull) {
        playCircuitPullSweep(pvpRefs, res.playerPull, "player");
      }
      if (res.rivalPull) {
        playCircuitPullSweep(pvpRefs, res.rivalPull, "rival");
      }
      return;
    }

    if (res.playerPull) {
      playCircuitPullSweep(pvpRefs, res.playerPull, "player");
    }
    void runOfflinePvpVolleyTransition(
      res.volleyOutcome,
      res.playerPull?.overloaded ? 240 : 120
    );
  }

  function dispatchPvpCircuitBank(): void {
    if (liveConn && liveView) {
      if (
        liveView.status !== "playing" ||
        isDrainingLiveClash ||
        liveView.youState.roundStatus !== "pulling"
      ) {
        return;
      }
      void audio.unlock();
      audio.playMicroSwitch();
      liveConn.sendCircuitBank(liveView.roundNumber);
      return;
    }

    if (
      !pvpState ||
      pvpState.phase === "finished" ||
      pvpState.duel.phase !== "playing" ||
      isAnimatingPvP
    ) {
      return;
    }
    if (!canBankCircuitVolley(pvpState.duel, "a")) {
      return;
    }
    void audio.unlock();
    audio.playMicroSwitch();

    const res = applyOfflinePvpBank(pvpState, "veteran");
    if (!res.ok) {
      if (res.error) {
        showGlobalToast(cleanNoEmoji(res.error), 1500);
      }
      return;
    }
    pvpState = res.state;
    if (res.volleyOutcome) {
      void runOfflinePvpVolleyTransition(res.volleyOutcome, 0);
    } else {
      renderPvpDuelStage();
    }
  }

  function openPvpScene(preferLobby = true): void {
    closeAllDrawers();
    if (activeScene !== "pvp") {
      sceneBeforePvp = activeScene;
    }
    if (pvpLineupWheels.length === 0) {
      pvpLineupWheels = buildDefaultPvpSquad();
    }
    showScene("pvp");
    if (preferLobby || (!pvpState && !liveView)) {
      teardownLiveDuel();
      renderPvpLobby();
    } else {
      renderPvpDuelStage();
    }
  }

  function startPvpDuel(rival: PvpFighter, roomCode: string | null): void {
    teardownLiveDuel();
    pvpAnimToken += 1;
    isAnimatingPvP = false;
    resetClashStageVisuals(pvpRefs, pvpStageTiltCleanups);
    void audio.unlock();
    audio.playStageClear(2);

    lastPvpRival = rival;
    lastPvpRoomCode = roomCode;
    pvpMatchNonce += 1;

    const playerFighter = buildPlayerFighter();
    const matchSeed = roomCode
      ? `pvp-room-${roomCode}-${currentPulse.seed}`
      : `pvp-match-${currentPulse.seed}-${currentUser.username}-${rival.username}-${pvpMatchNonce}`;

    pvpState = createPvpMatch({
      player: playerFighter,
      rival,
      cardPool: getActiveCardPool(),
      seed: matchSeed,
      roomCode,
      pulse: currentPulse,
      maxRounds: MAX_CLASH_ROUNDS,
    });

    showScene("pvp");
    pvpLobbyStage.hidden = true;
    pvpDuelStage.hidden = false;
    pvpResultPanel.hidden = true;

    renderPvpEmoteBar();
    renderPvpDuelStage();
  }

  function connectAndEnterLiveDuel(
    mode: "room" | "quick",
    rawRoomCode: string,
    opts?: { silentOfflineFallback?: boolean }
  ): void {
    teardownLiveDuel();
    void audio.unlock();
    audio.playMicroSwitch();

    const cleanCode =
      mode === "quick"
        ? "AUTO"
        : (sanitizeRoomInput(rawRoomCode || "8848") ?? "8848");
    if (mode === "room") {
      pvpRoomInput.value = cleanCode;
      lastPvpRoomCode = cleanCode;
    } else {
      lastPvpRoomCode = null;
    }

    pvpLobbyMode = mode === "quick" ? "quick" : "room";
    showScene("pvp");
    pvpLobbyStage.hidden = false;
    pvpDuelStage.hidden = true;
    pvpWaitPanel.hidden = false;
    pvpWaitAiFallbackBtn.hidden = true;

    if (mode === "room") {
      pvpWaitTitle.textContent = `仙台暗号 #${cleanCode} 已设擂 · 静候道友入席`;
      pvpWaitSub.textContent =
        "新开浏览器标签页打开同链接，或复制邀战口令发给道友即可实时引雷对决";
      pvpWaitCopyBtn.hidden = false;
    } else {
      liveWaitCountdownSec = 8;
      pvpWaitTitle.textContent = `正在全站寻觅真人道友 (${liveWaitCountdownSec}s)`;
      pvpWaitSub.textContent =
        "优先配对在线真人；若 8 秒内无空闲对手，自动唤醒真实道友阵容残影迎战";
      pvpWaitCopyBtn.hidden = true;
      liveWaitIntervalId = window.setInterval(() => {
        if (liveWaitCountdownSec > 1) {
          liveWaitCountdownSec -= 1;
          pvpWaitTitle.textContent = `正在全站寻觅真人道友 (${liveWaitCountdownSec}s)`;
        } else {
          pvpWaitTitle.textContent = "正在唤醒全站道友阵容残影";
        }
      }, 1000);
    }

    syncPvpLobbyModeUi();
    renderPvpLobby();

    liveConn = net.connectLiveDuel({
      mode,
      roomCode: cleanCode,
      getFighter: () => buildPlayerFighter(),
      onPhaseChange: (phase) => {
        liveConnPhase = phase;
        syncLiveDuelHud();
      },
      onUnavailable: (reason) => {
        clearLiveWaitTimer();
        if (opts?.silentOfflineFallback && mode === "room") {
          const fallbackRival = buildRoomRival(
            cleanCode,
            currentPulse,
            getHydratedMintedPhantoms()
          );
          startPvpDuel(fallbackRival, cleanCode);
          return;
        }
        pvpWaitTitle.textContent = "暂未连上实时论剑服 · 可一键切换道友守擂";
        pvpWaitSub.textContent = cleanNoEmoji(
          `${reason}（或终端运行 bun run dev:worker 开启 8787 实时联机）`
        );
        pvpWaitAiFallbackBtn.hidden = false;
      },
      onServerMessage: (msg: ServerDuelMessage) => {
        handleServerDuelMessage(msg, mode);
      },
    });
  }

  async function drainLiveClashQueue(): Promise<void> {
    if (isDrainingLiveClash) return;
    isDrainingLiveClash = true;
    clearLiveTurnTimer();

    const token = ++pvpAnimToken;

    try {
      while (liveClashQueue.length > 0 && liveConn && token === pvpAnimToken) {
        const item = liveClashQueue.shift();
        if (!item || !liveConn) break;

        liveView = item.state;

        const youHydrated = deserializeFighter(item.state.youFighter);
        if (youHydrated.wheels.length > 0) {
          pvpLineupWheels = [...youHydrated.wheels];
        }

        await playCircuitVolleySequence({
          refs: pvpRefs,
          stageTiltBucket: pvpStageTiltCleanups,
          outcome: item.outcome,
          mySeat: item.state.mySeat,
          playerMaxHp: item.state.youState.maxHp,
          rivalMaxHp: item.state.rivalState.maxHp,
          battleLog: item.state.battleLog,
          expectedToken: token,
          getToken: () => pvpAnimToken,
          onTopHeartsSync: (hp, maxHp) => {
            mountDaoHearts(topHeroHearts, hp, maxHp, { compact: true });
          },
        });

        if (token !== pvpAnimToken || !liveConn) break;

        if (item.state.status === "finished") {
          clearLiveTurnTimer();
          const won = item.state.winner === "player";
          careerStats = {
            ...careerStats,
            pvpWins: (careerStats.pvpWins ?? 0) + (won ? 1 : 0),
            pvpLosses: (careerStats.pvpLosses ?? 0) + (won ? 0 : 1),
          };
          if (bridgeRef) {
            void bridgeRef.saveJson(STORAGE_KEYS.career, careerStats);
          }
          if (won) {
            audio.playAscension();
            const [px, py] = stageCenterCoords(0.42);
            vfx.burstAt(px, py, "legendary", 88);
            vfx.flashStage("legendary", 0.72);
            vfx.shakeStage("heavy");
          } else {
            audio.playCrash();
            vfx.shakeStage("heavy");
          }
          void net
            .fetchLeaderboards({ tab: "all", seed: currentPulse.seed })
            .then((lbRes) => {
              if (!lbRes) return;
              if (Array.isArray(lbRes.pve)) remotePveLeaderboard = lbRes.pve;
              if (Array.isArray(lbRes.pvp)) remotePvpLeaderboard = lbRes.pvp;
            });
        }
      }
    } finally {
      if (token === pvpAnimToken) {
        isDrainingLiveClash = false;
        if (liveConn && liveView) {
          resetClashStageVisuals(pvpRefs, pvpStageTiltCleanups);
          renderPvpDuelStage();
          if (liveView.status === "playing") {
            startLiveTurnTimer();
          }
          if (!drawerSquad.hidden && squadInspectContext === "pvp") {
            renderSquadModalContent();
          }
        }
      }
    }
  }

  function handleServerDuelMessage(
    msg: ServerDuelMessage,
    mode: "room" | "quick"
  ): void {
    switch (msg.type) {
      case "room_state": {
        liveView = msg.state;
        const youHydrated = deserializeFighter(msg.state.youFighter);
        if (youHydrated.wheels.length > 0) {
          pvpLineupWheels = [...youHydrated.wheels];
        }

        if (msg.state.status === "waiting_for_rival") {
          pvpLobbyStage.hidden = false;
          pvpDuelStage.hidden = true;
          pvpWaitPanel.hidden = false;
          if (mode === "room") {
            pvpWaitTitle.textContent = `仙台暗号 #${msg.state.roomCode} 已设擂 · 静候道友入席`;
          }
          syncPvpLobbyModeUi();
          return;
        }

        clearLiveWaitTimer();
        pvpWaitPanel.hidden = true;
        if (msg.state.rivalFighter) {
          lastPvpRival = deserializeFighter(msg.state.rivalFighter);
        }
        lastPvpRoomCode = msg.state.roomCode || null;

        pvpLobbyStage.hidden = true;
        pvpDuelStage.hidden = false;
        renderPvpEmoteBar();
        if (!isDrainingLiveClash) {
          renderPvpDuelStage();
        }
        if (!drawerSquad.hidden && squadInspectContext === "pvp") {
          renderSquadModalContent();
        }
        if (msg.state.status === "playing" && !isDrainingLiveClash) {
          startLiveTurnTimer();
        }
        break;
      }

      case "match_found": {
        pvpAnimToken += 1;
        isAnimatingPvP = false;
        clearLiveWaitTimer();
        pvpWaitPanel.hidden = true;
        liveClashQueue.length = 0;
        isDrainingLiveClash = false;
        flushCleanups(pvpRailTiltCleanups);
        resetClashStageVisuals(pvpRefs, pvpStageTiltCleanups);
        liveView = msg.state;
        liveRematchState = null;

        if (msg.state.rivalFighter) {
          lastPvpRival = deserializeFighter(msg.state.rivalFighter);
        }
        lastPvpRoomCode = msg.state.roomCode || null;

        void audio.unlock();
        audio.playMatchFound();
        vfx.flashStage(msg.isGhostRival ? "phantom" : "legendary", 0.44);

        pvpLobbyStage.hidden = true;
        pvpDuelStage.hidden = false;
        pvpResultPanel.hidden = true;

        renderPvpEmoteBar();
        renderPvpDuelStage();
        startLiveTurnTimer();
        break;
      }

      case "round_open": {
        liveView = msg.state;
        const youHydrated = deserializeFighter(msg.state.youFighter);
        if (youHydrated.wheels.length > 0) {
          pvpLineupWheels = [...youHydrated.wheels];
        }
        if (!isDrainingLiveClash) {
          resetClashStageVisuals(pvpRefs, pvpStageTiltCleanups);
          renderPvpDuelStage();
          startLiveTurnTimer();
        }
        break;
      }

      case "circuit_pull": {
        liveView = msg.state;
        void audio.unlock();
        if (!isDrainingLiveClash) {
          renderPvpDuelStage();
          playCircuitPullSweep(
            pvpRefs,
            msg.pull,
            msg.actor === "you" ? "player" : "rival"
          );
          startLiveTurnTimer();
        }
        break;
      }

      case "circuit_filter": {
        liveView = msg.state;
        void audio.unlock();
        audio.playAllInHorn();
        if (msg.actor === "you") {
          showGlobalToast("始皇滤波已启 · 下一引必化净白双脉冲过阵", 1800);
        } else {
          showGlobalToast("对手已开启【始皇滤波】！", 1600);
        }
        if (!isDrainingLiveClash) {
          renderPvpDuelStage();
        }
        break;
      }

      case "rival_stopped": {
        liveView = msg.state;
        void audio.unlock();
        if (msg.reason === "overloaded") {
          audio.playCrash();
          showGlobalToast("对手触发 429 过载泄压！紧迫倒计时开启", 1800);
        } else {
          audio.playOpponentLocked();
          showGlobalToast("对手已收功锁池 · 紧迫倒计时开启", 1600);
        }
        if (!isDrainingLiveClash) {
          renderPvpDuelStage();
          startLiveTurnTimer();
        }
        break;
      }

      case "rival_locked": {
        liveView = msg.state;
        void audio.unlock();
        audio.playOpponentLocked();
        if (!isDrainingLiveClash) {
          renderPvpDuelStage();
          startLiveTurnTimer();
        }
        break;
      }

      case "clash_result": {
        liveClashQueue.push({ state: msg.state, outcome: msg.outcome });
        void drainLiveClashQueue();
        break;
      }

      case "emote": {
        void audio.unlock();
        audio.playEmotePop();
        showPvpEmoteBubble(
          msg.from,
          formatEmoteBubbleText(msg.icon, msg.bubbleText)
        );
        break;
      }

      case "rematch_status": {
        liveRematchState = {
          youReady: msg.youReady,
          rivalReady: msg.rivalReady,
        };
        syncLiveDuelHud();
        break;
      }

      case "error": {
        showGlobalToast(cleanNoEmoji(msg.message));
        if (msg.code === "ROOM_FULL") {
          teardownLiveDuel();
          renderPvpLobby();
        }
        break;
      }

      case "pong":
        break;
    }
  }

  // -------------------------------------------------------------------------
  // 11. Drawers & Giant 3D Interactive Holo Card Showcase
  // -------------------------------------------------------------------------
  function closeAllDrawers(): void {
    setMorePopoverOpen(false);
    drawerSquad.hidden = true;
    drawerAlbum.hidden = true;
    drawerLeaderboard.hidden = true;
    drawerWorkshop.hidden = true;
    drawerSettings.hidden = true;
    jumboCardModal.hidden = true;
    flushCleanups(squadModalTiltCleanups);
    flushCleanups(albumTiltCleanups);
    flushCleanups(jumboTiltCleanups);
  }

  function openJumboCard(wheel: WheelDef): void {
    void audio.unlock();
    audio.playHoloFlip(wheel.rarity);
    flushCleanups(jumboTiltCleanups);

    const jumboCard = buildHoloCardElement(wheel, jumboTiltCleanups, {
      showQuote: true,
    });
    jumboCardMount.replaceChildren(jumboCard);

    const metaBits: string[] = [];
    const archKey = wheel.archetypeId ?? wheel.fellow?.archetypeId;
    if (archKey && isValidArchetypeId(archKey)) {
      const arch = ARCHETYPE_DEFS[archKey];
      const pillar = BUILD_PILLAR_MAP[arch.pillar];
      metaBits.push(
        `【${PILLAR_SEAL_CHARS[arch.pillar]}系${cleanNoEmoji(pillar.label)} · ${cleanNoEmoji(arch.title)} · ${arch.maxHp}道心】`
      );
      metaBits.push(
        `电路特性【${cleanNoEmoji(arch.heroSkillName)}】：${cleanNoEmoji(arch.shortSkill)}`
      );
      metaBits.push(`★2 蜕变强化：${cleanNoEmoji(arch.star2Short)}`);
      metaBits.push(`★3 质变：${cleanNoEmoji(arch.star3Short)}`);
    } else {
      metaBits.push(cleanNoEmoji(wheel.desc));
    }
    if (wheel.swornPartners && wheel.swornPartners.length > 0) {
      metaBits.push(
        `结义羁绊：${wheel.swornPartners.map((u) => `@${u}`).join("、")}`
      );
    }
    if (wheel.assistCount && wheel.assistCount > 0) {
      metaBits.push(`全站助阵渡劫 / 引雷大捷：${wheel.assistCount} 次`);
    }
    jumboCardDetail.textContent = metaBits.join(" ｜ ");
    jumboCardModal.hidden = false;

    playSpringPop(jumboCard, [
      { transform: "scale(0.88) rotateY(-12deg)", opacity: 0.4 },
      { transform: "scale(1) rotateY(0deg)", opacity: 1 },
    ]);
  }

  function setAlbumTab(tab: "collection" | "trade"): void {
    const isCol = tab === "collection";
    tabCollectionBtn.classList.toggle("is-active", isCol);
    tabCollectionBtn.setAttribute("aria-selected", String(isCol));
    tabTradeBtn.classList.toggle("is-active", !isCol);
    tabTradeBtn.setAttribute("aria-selected", String(!isCol));
    albumTabCollection.hidden = !isCol;
    albumTabTrade.hidden = isCol;

    if (isCol) {
      renderAlbumCollectionGrid();
    } else {
      renderTradeWallGrid();
    }
  }

  function renderAlbumCollectionGrid(): void {
    flushCleanups(albumTiltCleanups);
    albumGrid.replaceChildren();
    syncDailyBonusBadge();

    const catalog = getFullAlbumCatalog();
    let ownedCount = 0;
    for (const w of catalog) {
      if (collectedWheelIds.has(w.id)) {
        ownedCount += 1;
      }
    }
    albumCountNum.textContent = `${ownedCount}/${catalog.length}`;

    if (myTrueCard) {
      albumMyCardTitle.textContent = `我的真身灵牌：${RARITY_BADGE_TEXT[myTrueCard.rarity]} ${myTrueCard.serialNo}【${cleanNoEmoji(myTrueCard.displayName)}】`;
    } else {
      albumMyCardTitle.textContent = "尚未铸造本命真身灵牌 · 点击右侧一键铸造";
    }

    for (const wheel of catalog) {
      const isOwned = collectedWheelIds.has(wheel.id);
      const itemWrap = document.createElement("div");
      itemWrap.className = `album-item${isOwned ? "" : " is-unowned"}`;
      itemWrap.setAttribute("role", "listitem");
      itemWrap.tabIndex = 0;
      itemWrap.title = `${isOwned ? "已收录" : "待结缘"} · 点击 3D 鉴赏【${cleanNoEmoji(wheel.name)}】`;

      itemWrap.appendChild(
        buildHoloCardElement(wheel, albumTiltCleanups, {
          showQuote: false,
        })
      );

      itemWrap.addEventListener("click", () => openJumboCard(wheel));
      itemWrap.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          openJumboCard(wheel);
        }
      });

      albumGrid.appendChild(itemWrap);
    }
  }

  function renderTradeWallGrid(): void {
    flushCleanups(albumTiltCleanups);
    tradeWallGrid.replaceChildren();

    const offers = getTradeOffers(currentPulse, [
      ...getHydratedRemoteWheels(),
      ...getHydratedMintedPhantoms(),
    ]);
    for (const offer of offers) {
      const cardRow = document.createElement("div");
      cardRow.className = "trade-card";
      cardRow.setAttribute("role", "listitem");

      const previewWrap = document.createElement("div");
      previewWrap.className = "album-item";
      previewWrap.title = `点击 3D 鉴赏【${cleanNoEmoji(offer.offeredWheel.name)}】`;
      previewWrap.appendChild(
        buildHoloCardElement(offer.offeredWheel, albumTiltCleanups, {
          showQuote: false,
        })
      );
      previewWrap.addEventListener("click", () => openJumboCard(offer.offeredWheel));

      const infoCol = document.createElement("div");
      infoCol.className = "trade-card__info";

      const traderSpan = document.createElement("span");
      traderSpan.className = "trade-card__trader";
      traderSpan.textContent = `@${offer.traderUsername} (Lv.${offer.traderTrustLevel}) · ${cleanNoEmoji(offer.traderDisplayName)}`;

      const msgP = document.createElement("p");
      msgP.className = "trade-card__msg";
      msgP.textContent = cleanNoEmoji(offer.message);

      const swapped = completedTradeIds.has(offer.id);
      const swapBtn = document.createElement("button");
      swapBtn.type = "button";
      swapBtn.className = swapped ? "ghost-pill" : "gold-cta-btn gold-cta-btn--sm";
      swapBtn.disabled = swapped;
      const wantedClean = cleanNoEmoji(TAG_META[offer.wantedTag].label).slice(0, 4);
      swapBtn.textContent = swapped
        ? "已结缘互换入册"
        : `以【${wantedClean}】灵牌结缘换入`;

      swapBtn.addEventListener("click", () => {
        void audio.unlock();
        completedTradeIds.add(offer.id);
        if (!tradedExtraWheels.some((w) => w.id === offer.offeredWheel.id)) {
          tradedExtraWheels.push(offer.offeredWheel);
        }
        markWheelsCollected([offer.offeredWheel]);

        if (bridgeRef) {
          void bridgeRef.saveJson(
            STORAGE_KEYS.completedTrades,
            Array.from(completedTradeIds)
          );
        }

        const btnRect = swapBtn.getBoundingClientRect();
        audio.playResonance(3);
        vfx.burstAt(
          btnRect.left + btnRect.width * 0.5,
          btnRect.top,
          offer.offeredWheel.rarity,
          44
        );

        const catalog = getFullAlbumCatalog();
        let owned = 0;
        for (const w of catalog) {
          if (collectedWheelIds.has(w.id)) owned += 1;
        }
        albumCountNum.textContent = `${owned}/${catalog.length}`;

        renderTradeWallGrid();
        showGlobalToast(
          `结缘成功 · ${RARITY_BADGE_TEXT[offer.offeredWheel.rarity]}【${cleanNoEmoji(offer.offeredWheel.name)}】已收入名录与卡池`
        );
      });

      infoCol.append(traderSpan, msgP, swapBtn);
      cardRow.append(previewWrap, infoCol);
      tradeWallGrid.appendChild(cardRow);
    }
  }

  function openAlbumDrawer(initialTab: "collection" | "trade" = "collection"): void {
    closeAllDrawers();
    drawerAlbum.hidden = false;
    setAlbumTab(initialTab);
  }

  function renderLeaderboardContent(): void {
    lbTabPveBtn.classList.toggle("is-active", activeLeaderboardTab === "pve");
    lbTabPveBtn.setAttribute(
      "aria-selected",
      String(activeLeaderboardTab === "pve")
    );
    lbTabPvpBtn.classList.toggle("is-active", activeLeaderboardTab === "pvp");
    lbTabPvpBtn.setAttribute(
      "aria-selected",
      String(activeLeaderboardTab === "pvp")
    );

    leaderboardList.replaceChildren();

    if (activeLeaderboardTab === "pvp") {
      lbWeatherCaption.textContent = net.isBackendOnline()
        ? "全站实时引雷论剑榜（大捷 +24 / 惜败 -12）"
        : "宗门引雷论剑积分榜";

      const pvpEntries: PvpLeaderboardEntry[] =
        remotePvpLeaderboard.length > 0
          ? remotePvpLeaderboard
          : buildOfflinePvpLeaderboard(
              currentUser,
              careerStats.pvpWins ?? 0,
              careerStats.pvpLosses ?? 0
            );

      let highlightedPvpMe = false;
      for (const entry of pvpEntries) {
        const row = document.createElement("div");
        const isMe =
          !highlightedPvpMe &&
          (Boolean(entry.isPlayer) || entry.username === currentUser.username);
        if (isMe) highlightedPvpMe = true;
        row.className = `rank-row${isMe ? " is-me" : ""}`;
        row.setAttribute("role", "listitem");

        const numSpan = document.createElement("span");
        numSpan.className = "rank-num";
        numSpan.textContent = `#${entry.rank}`;

        const centerDiv = document.createElement("div");
        const userStrong = document.createElement("div");
        userStrong.className = "rank-user";
        const streakTag = entry.streak >= 2 ? ` · ${entry.streak}连捷` : "";
        userStrong.textContent = `@${entry.username} · Lv.${entry.trustLevel} (${entry.wins}胜 ${entry.losses}负${streakTag})`;

        const subDiv = document.createElement("div");
        subDiv.className = "rank-sub";
        subDiv.textContent =
          entry.signatureWheels.length > 0
            ? `主力阵容：${entry.signatureWheels.map((w) => cleanNoEmoji(w)).join(" ▸ ")}`
            : `${cleanNoEmoji(entry.displayName)} 的四槽串联电路`;
        centerDiv.append(userStrong, subDiv);

        const scoreSpan = document.createElement("span");
        scoreSpan.className = "rank-score";
        scoreSpan.textContent = `${entry.rating}`;

        row.append(numSpan, centerDiv, scoreSpan);
        leaderboardList.appendChild(row);
      }
      return;
    }

    lbWeatherCaption.textContent = `${cleanNoEmoji(currentPulse.weather.title)} (${currentPulse.weather.date})${net.isBackendOnline() ? " · 全站同步" : ""}`;
    const saved = leaderboardsBySeed[currentPulse.seed] ?? [];
    const entries =
      remotePveLeaderboard.length > 0
        ? remotePveLeaderboard
        : buildLeaderboard(currentPulse.seed, null, saved);

    let highlightedPveMe = false;
    for (const entry of entries) {
      const row = document.createElement("div");
      const isMe =
        !highlightedPveMe &&
        (Boolean(entry.isPlayer) || entry.username === currentUser.username);
      if (isMe) highlightedPveMe = true;
      row.className = `rank-row${isMe ? " is-me" : ""}`;
      row.setAttribute("role", "listitem");

      const numSpan = document.createElement("span");
      numSpan.className = "rank-num";
      numSpan.textContent = `#${entry.rank}`;

      const centerDiv = document.createElement("div");
      const userStrong = document.createElement("div");
      userStrong.className = "rank-user";
      userStrong.textContent = `@${entry.username} · Lv.${entry.trustLevel}${entry.ascended ? " · 飞升" : ""}`;

      const subDiv = document.createElement("div");
      subDiv.className = "rank-sub";
      subDiv.textContent = cleanNoEmoji(entry.epitaphOrBuild);
      centerDiv.append(userStrong, subDiv);

      const scoreSpan = document.createElement("span");
      scoreSpan.className = "rank-score";
      scoreSpan.textContent = entry.score.toLocaleString();

      row.append(numSpan, centerDiv, scoreSpan);
      leaderboardList.appendChild(row);
    }
  }

  function setLeaderboardTab(tab: LeaderboardTab): void {
    activeLeaderboardTab = tab;
    renderLeaderboardContent();
  }

  function openLeaderboardDrawer(initialTab?: LeaderboardTab): void {
    closeAllDrawers();
    if (initialTab) {
      activeLeaderboardTab = initialTab;
    } else if (activeScene === "pvp") {
      activeLeaderboardTab = "pvp";
    }
    renderLeaderboardContent();
    drawerLeaderboard.hidden = false;

    void net
      .fetchLeaderboards({ tab: "all", seed: currentPulse.seed })
      .then((res) => {
        if (!res) return;
        if (Array.isArray(res.pve)) remotePveLeaderboard = res.pve;
        if (Array.isArray(res.pvp)) remotePvpLeaderboard = res.pvp;
        syncRankBadge();
        if (!drawerLeaderboard.hidden) {
          renderLeaderboardContent();
        }
      });
  }

  function renderWorkshopDrawerContent(): void {
    const canSubmit =
      currentUser.trustLevel >= 4 || careerStats.unlockedUgc || devUgcUnlocked;
    ugcGateBanner.hidden = canSubmit;
    ugcFormBox.hidden = !canSubmit;
    devUnlockUgcBtn.hidden = Boolean(bridgeRef?.isSandbox) || canSubmit;

    workshopList.replaceChildren();
    const remoteIds = new Set(remoteWorkshopItems.map((r) => r.id));
    const merged = [
      ...remoteWorkshopItems,
      ...customWorkshopItems,
      ...DEFAULT_WORKSHOP_SUBMISSIONS,
    ];
    const seen = new Set<string>();

    for (const item of merged) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);

      const row = document.createElement("div");
      row.className = "ws-item";
      row.setAttribute("role", "listitem");

      const textCol = document.createElement("div");
      const titleH4 = document.createElement("h4");
      titleH4.className = "ws-item__title";
      titleH4.textContent = `${cleanNoEmoji(item.title)} · @${item.author}${remoteIds.has(item.id) ? " · 云帖" : ""}`;

      const bodyP = document.createElement("p");
      bodyP.className = "ws-item__body";
      const choicesSpan = document.createElement("span");
      choicesSpan.className = "ws-item__choices";
      choicesSpan.textContent = `（‹ ${cleanNoEmoji(item.leftLabel)} ｜ ${cleanNoEmoji(item.rightLabel)} ›）`;
      bodyP.append(document.createTextNode(`${cleanNoEmoji(item.body)} `), choicesSpan);
      textCol.append(titleH4, bodyP);

      const voted = votedWorkshopIds.has(item.id);
      const shownVotes = remoteIds.has(item.id)
        ? item.votes
        : item.votes + (voted ? 1 : 0);
      const voteBtn = document.createElement("button");
      voteBtn.type = "button";
      voteBtn.className = voted ? "ghost-pill ghost-pill--gold" : "ghost-pill";
      voteBtn.append(
        createUiIconSvg("spark", 12),
        document.createTextNode(` 赞 ${shownVotes}`)
      );
      voteBtn.addEventListener("click", () => {
        audio.playMicroSwitch();
        if (remoteIds.has(item.id) && net.isBackendOnline()) {
          votedWorkshopIds.add(item.id);
          void net.voteWorkshopCard(item.id).then((vRes) => {
            if (!vRes?.ok) return;
            remoteWorkshopItems = remoteWorkshopItems.map((w) =>
              w.id === item.id ? { ...w, votes: vRes.votes } : w
            );
            if (!drawerWorkshop.hidden) {
              renderWorkshopDrawerContent();
            }
          });
        } else if (votedWorkshopIds.has(item.id)) {
          votedWorkshopIds.delete(item.id);
        } else {
          votedWorkshopIds.add(item.id);
        }
        if (bridgeRef) {
          void bridgeRef.saveJson(
            STORAGE_KEYS.votedWorkshopIds,
            Array.from(votedWorkshopIds)
          );
        }
        renderWorkshopDrawerContent();
      });

      row.append(textCol, voteBtn);
      workshopList.appendChild(row);
    }
  }

  function openWorkshopDrawer(): void {
    closeAllDrawers();
    ugcFeedback.textContent = "";
    ugcFeedback.className = "ugc-feedback";
    renderWorkshopDrawerContent();
    drawerWorkshop.hidden = false;

    void net.fetchWorkshop().then((wsRes) => {
      if (!wsRes) return;
      if (Array.isArray(wsRes.submissions)) {
        remoteWorkshopItems = wsRes.submissions;
      }
      if (Array.isArray(wsRes.votedIds)) {
        for (const vid of wsRes.votedIds) {
          votedWorkshopIds.add(vid);
        }
      }
      if (!drawerWorkshop.hidden) {
        renderWorkshopDrawerContent();
      }
    });
  }

  function renderSettingsDrawerContent(): void {
    const isSandbox = Boolean(bridgeRef?.isSandbox);
    settingsEnvCaption.textContent = isSandbox
      ? `Standalone WebGL2 Runtime · 当前身份 @${currentUser.username} (Lv.${currentUser.trustLevel})`
      : `本地推演模式 · 当前身份 @${currentUser.username} (Lv.${currentUser.trustLevel}) · Tab ${tabSessionId.slice(-4)}`;

    setModeDailyBtn.classList.toggle("is-active", gameMode === "daily");
    setModeFreeBtn.classList.toggle("is-active", gameMode === "free");

    settingsPulseList.replaceChildren();
    allPulses.forEach((pulse, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `choice-row-btn${idx === pulseIndex ? " is-active" : ""}`;
      btn.textContent = `${pulse.weather.date} · ${cleanNoEmoji(pulse.weather.title)} — ${cleanNoEmoji(pulse.weather.subtitle)}`;
      btn.addEventListener("click", () => {
        audio.playMicroSwitch();
        pulseIndex = idx;
        currentPulse = getTodayPulse(idx);
        if (bridgeRef) {
          void bridgeRef.saveJson(STORAGE_KEYS.pulseIdx, idx);
        }
        void refreshRemoteCommunityData();
        refreshLiveFeedPool();
        syncRankBadge();
        syncDailyBonusBadge();
        closeAllDrawers();
        openPackStage("starter");
        showGlobalToast(`已切换天时「${cleanNoEmoji(currentPulse.weather.title)}」，请拆开新玄匣`);
      });
      settingsPulseList.appendChild(btn);
    });

    if (!isSandbox && bridgeRef) {
      settingsProfileGroup.hidden = false;
      settingsProfileList.replaceChildren();
      const profiles = bridgeRef.getMockProfiles();
      for (const prof of profiles) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `choice-row-btn${prof.id === currentUser.id ? " is-active" : ""}`;
        btn.textContent = `@${prof.username} · ${cleanNoEmoji(prof.name)} (TLv.${prof.trustLevel})`;
        btn.addEventListener("click", async () => {
          audio.playMicroSwitch();
          teardownLiveDuel();
          bridgeRef!.setMockUser(prof);
          currentUser = await bridgeRef!.getUser();
          myTrueCard = trueCardsByUser[currentUser.id] ?? null;
          onboardingVariantIdx = 0;
          pvpState = null;
          pvpLineupWheels = [];
          void refreshRemoteCommunityData();
          if (myTrueCard) {
            pvpLineupWheels = buildDefaultPvpSquad();
            void syncMyCardAndSquad();
          }
          refreshLiveFeedPool();
          syncRankBadge();
          syncDailyBonusBadge();
          closeAllDrawers();

          if (!myTrueCard) {
            openOnboardingScene();
            showGlobalToast(`已切换身份为 @${currentUser.username}，请铸造本命真身灵牌`);
          } else {
            openPackStage("starter");
            showGlobalToast(`已切换身份为 @${currentUser.username}，开启新玄匣`);
          }
        });
        settingsProfileList.appendChild(btn);
      }
    } else {
      settingsProfileGroup.hidden = true;
    }
  }

  function openSettingsDrawer(): void {
    closeAllDrawers();
    renderSettingsDrawerContent();
    drawerSettings.hidden = false;
  }

  // -------------------------------------------------------------------------
  // 12. Event Listeners (Top Bar, Popover, Pack, Clash Tabletop, PvP, Keys)
  // -------------------------------------------------------------------------
  topMoreBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    audio.playMicroSwitch();
    setMorePopoverOpen(topMorePopover.hidden);
  });

  document.addEventListener("click", (ev) => {
    if (topMorePopover.hidden) return;
    const target = ev.target as Node | null;
    if (
      target &&
      !topMorePopover.contains(target) &&
      !topMoreBtn.contains(target)
    ) {
      setMorePopoverOpen(false);
    }
  });

  plazaTickerBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openAlbumDrawer("trade");
  });

  topSquadPill.addEventListener("click", () => {
    audio.playMicroSwitch();
    if (activeScene === "pvp") {
      openSquadDrawer("pvp");
    } else if (runState) {
      openSquadDrawer("pve");
    } else {
      openAlbumDrawer("collection");
    }
  });

  function resumeMainSceneFromSubflow(preferredScene: ActiveScene): void {
    const backTarget = preferredScene === "pvp" ? "onboarding" : preferredScene;
    if (backTarget === "onboarding") {
      openOnboardingScene();
      return;
    }
    if (backTarget === "pack") {
      if (runState && runState.phase === "drafting") {
        openPackStage("breakthrough");
      } else if (myTrueCard) {
        openPackStage("starter");
      } else {
        openOnboardingScene();
      }
      return;
    }
    if (runState) {
      if (runState.phase === "drafting") {
        openPackStage("breakthrough");
        return;
      }
      if (runState.phase === "victory" || runState.phase === "gameover") {
        void enterEndgameScene();
        return;
      }
      if (backTarget === "table") {
        enterPlayTableScene();
        return;
      }
    }
    if (myTrueCard) {
      openPackStage("starter");
    } else {
      openOnboardingScene();
    }
  }

  openPvpBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setMorePopoverOpen(false);
    if (activeScene === "pvp") {
      teardownLiveDuel();
      resumeMainSceneFromSubflow(sceneBeforePvp);
      return;
    }
    openPvpScene(true);
  });

  openAlbumBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openAlbumDrawer("collection");
  });

  openRankBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openLeaderboardDrawer();
  });

  openWorkshopBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openWorkshopDrawer();
  });

  viewportSimBtn.addEventListener("click", () => {
    setMorePopoverOpen(false);
    cycleSimViewport();
  });

  simBezelCycleBtn.addEventListener("click", () => {
    cycleSimViewport();
  });

  simBezelFullBtn.addEventListener("click", () => {
    void audio.unlock();
    audio.playMicroSwitch();
    applySimViewport("full");
  });

  fullscreenBtn.addEventListener("click", () => {
    setMorePopoverOpen(false);
    void handleToggleFullscreen();
  });

  document.addEventListener("fullscreenchange", () => {
    syncFullscreenUi();
  });

  muteBtn.addEventListener("click", () => {
    const nextMuted = !audio.isMuted();
    audio.setMuted(nextMuted);
    syncMuteUi(nextMuted);
    if (!nextMuted) {
      void audio.unlock();
      audio.playMicroSwitch();
    }
    if (bridgeRef) {
      void bridgeRef.saveJson(STORAGE_KEYS.muted, nextMuted);
    }
  });

  openSettingsBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openSettingsDrawer();
  });

  // Scene 1 Listeners
  rerollTrueCardBtn.addEventListener("click", () => {
    void audio.unlock();
    randomizeDraftTrueCard();
    audio.playHoloFlip(draftTrueCardPreview.rarity);
  });

  togglePersonaStudioBtn.addEventListener("click", () => {
    void audio.unlock();
    audio.playMicroSwitch();
    setStudioOpen(!studioOpen);
  });

  studioTabArchBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setStudioTab("arch");
  });

  studioTabMemeBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setStudioTab("meme");
  });

  studioTabCosmeticBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setStudioTab("cosmetic");
  });

  studioNameToggleBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    studioUseArchTitle = !studioUseArchTitle;
    draftTrueCardPreview = normalizeTrueCardForStudio(draftTrueCardPreview);
    renderStudioPanel();
    syncOnboardingCardMount(false);
  });

  memeOpenerPrevBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    cycleMemePart("opener", -1);
  });

  memeOpenerNextBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    cycleMemePart("opener", 1);
  });

  memeCloserPrevBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    cycleMemePart("closer", -1);
  });

  memeCloserNextBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    cycleMemePart("closer", 1);
  });

  memeRandomBtn.addEventListener("click", () => {
    void audio.unlock();
    randomizeMemeOnly();
    audio.playHoloFlip(draftTrueCardPreview.rarity);
  });

  confirmTrueCardBtn.addEventListener("click", () => {
    void confirmMyTrueCard();
  });

  // Scene 2: 3D Pack Picker, Quick-Rip & Stack Slow-Peel Listeners
  packPrevBtn.addEventListener("click", () => {
    cyclePackVariant(-1);
  });

  packNextBtn.addEventListener("click", () => {
    cyclePackVariant(1);
  });

  quickRipPackBtn.addEventListener("click", () => {
    if (packBurstDone) return;
    void audio.unlock();
    if (pack3dCtrl) {
      pack3dCtrl.triggerQuickRip();
    } else {
      completePackBurst();
    }
  });

  pack3dMount.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      quickRipPackBtn.click();
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      cyclePackVariant(-1);
    } else if (ev.key === "ArrowRight") {
      ev.preventDefault();
      cyclePackVariant(1);
    }
  });

  let peelDragActive = false;
  let peelPointerId = -1;
  let peelStartX = 0;
  let peelStartY = 0;
  let peelMaxDist = 0;

  packPeelStack.addEventListener("pointerdown", (ev) => {
    if (packPeelStage.hidden) return;
    if (ev.button !== 0 && ev.pointerType === "mouse") return;
    void audio.unlock();
    peelDragActive = true;
    peelPointerId = ev.pointerId;
    peelStartX = ev.clientX;
    peelStartY = ev.clientY;
    peelMaxDist = 0;
  });

  window.addEventListener("pointermove", (ev) => {
    if (!peelDragActive || ev.pointerId !== peelPointerId) return;
    if (packPeelStage.hidden) return;

    const dx = ev.clientX - peelStartX;
    const dy = ev.clientY - peelStartY;
    const dist = Math.hypot(dx, dy);
    if (dist > peelMaxDist) {
      peelMaxDist = dist;
    }

    const topLayer = packPeelStack.querySelector<HTMLElement>(
      '.peel-card-layer[data-depth="0"]'
    );
    const underLayer = packPeelStack.querySelector<HTMLElement>(
      '.peel-card-layer[data-depth="1"]'
    );

    if (topLayer) {
      const clampedX = Math.max(-150, Math.min(150, dx));
      const clampedY = Math.max(-95, Math.min(95, dy));
      const rot = (clampedX * 0.08).toFixed(2);
      setMotionFrame(topLayer, {
        transform: `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 14px) rotate(${rot}deg)`,
      });
    }

    if (dist >= 10) {
      const peekTarget =
        currentPackCards[peelStepIdx + 1] ?? currentPackCards[peelStepIdx];
      if (underLayer) {
        underLayer.classList.add("is-under-peek");
      } else if (topLayer) {
        topLayer.classList.add("is-under-peek");
      }
      if (peekTarget) {
        audio.playEdgePeek(peekTarget.rarity);
      }
    }
  });

  const finishPeelPointer = (ev: PointerEvent) => {
    if (!peelDragActive || ev.pointerId !== peelPointerId) return;
    peelDragActive = false;
    peelPointerId = -1;
    if (packPeelStage.hidden) return;

    const dx = ev.clientX - peelStartX;
    const dy = ev.clientY - peelStartY;
    const releaseDist = Math.hypot(dx, dy);

    if (peelMaxDist < 10 || releaseDist >= 46) {
      advancePeelCard();
      return;
    }

    const topLayer = packPeelStack.querySelector<HTMLElement>(
      '.peel-card-layer[data-depth="0"]'
    );
    const underLayer = packPeelStack.querySelector<HTMLElement>(
      '.peel-card-layer[data-depth="1"]'
    );
    if (topLayer) {
      clearMotionFrame(topLayer);
      topLayer.classList.remove("is-under-peek");
    }
    underLayer?.classList.remove("is-under-peek");
  };

  window.addEventListener("pointerup", finishPeelPointer);
  window.addEventListener("pointercancel", finishPeelPointer);

  packPeelStack.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      advancePeelCard();
    }
  });

  peelNextCardBtn.addEventListener("click", () => {
    void audio.unlock();
    advancePeelCard();
  });

  peelSkipAllBtn.addEventListener("click", () => {
    void audio.unlock();
    audio.playHoloFlip(currentPackHighestRarity);
    revealFannedPackCards(true);
  });

  flipAllPackBtn.addEventListener("click", () => {
    flipAllPackCardsImmediate();
  });

  skipDraftTeaBtn.addEventListener("click", () => {
    handleSkipDraftTea();
  });

  finishDailyPackBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    resumeMainSceneFromSubflow(sceneBeforeDailyPack);
    openAlbumDrawer("collection");
  });

  // Scene 3 PvE Circuit Console Static Button Listeners
  pveRefs.squadBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openSquadDrawer("pve");
  });

  pveRefs.drawBtn.addEventListener("click", () => {
    dispatchPvECircuitDraw();
  });

  pveRefs.bankBtn.addEventListener("click", () => {
    dispatchPvECircuitBank();
  });

  pveRefs.allinBtn.addEventListener("click", () => {
    dispatchPvECircuitFilter();
  });

  pveRefs.arenaVsCore.addEventListener("click", () => {
    dispatchPvECircuitDraw();
  });

  pveRefs.arenaVsCore.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      ev.stopPropagation();
      dispatchPvECircuitDraw();
    }
  });

  // Scene 4 Endgame Actions
  enterEndlessBtn.addEventListener("click", () => {
    if (!runState) return;
    void audio.unlock();
    runState = enterEndlessTribulation(
      runState,
      getActiveCardPool(),
      getActiveWheelPool()
    );
    audio.playStageClear(4);
    vfx.flashStage("legendary", 0.55);
    vfx.shakeStage("medium");
    enterPlayTableScene("已踏入无尽天劫第 1 重 · 迎战传说守关真君", true);
  });

  playAgainBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openPackStage("starter");
  });

  goPvpFromEndgameBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openPvpScene(true);
  });

  sendJoyPmBtn.addEventListener("click", async () => {
    if (!bridgeRef) return;
    void audio.unlock();
    const result = await bridgeRef.requestRelicNotification(currentJoyTargetWheelName);
    const cleanMsg = cleanNoEmoji(result.message);
    audio.playResonance(3);
    endgameFeedback.textContent = cleanMsg;
    endgameFeedback.hidden = false;
    showGlobalToast(cleanMsg, 3000);
  });

  copyReportBtn.addEventListener("click", async () => {
    if (!runState || !bridgeRef) return;
    audio.playMicroSwitch();
    const report = cleanMultilineNoEmoji(formatBattleReport(runState, currentEndgameRank));
    const copied = await bridgeRef.copyText(report);
    const msg = copied
      ? "已复制渡劫战报 · 可直接前往讨论帖粘贴留念"
      : "当前环境剪贴板受限，请重试复制";
    endgameFeedback.hidden = true;
    endgameFeedback.textContent = "";
    showGlobalToast(msg);
  });

  openVictoryUgcBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openWorkshopDrawer();
  });

  // Scene 5 PvP Listeners (Lobby + Clash Tabletop)
  pvpBackBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    teardownLiveDuel();
    resumeMainSceneFromSubflow(sceneBeforePvp);
  });

  pvpModeRoomBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setPvpLobbyMode("room");
  });

  pvpModeQuickBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setPvpLobbyMode("quick");
  });

  pvpModeAiBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setPvpLobbyMode("ai");
  });

  pvpCopyInviteBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    void copyRoomInviteText();
  });

  pvpWaitCopyBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    void copyRoomInviteText(lastPvpRoomCode ?? pvpRoomInput.value);
  });

  pvpWaitCancelBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    teardownLiveDuel();
    renderPvpLobby();
  });

  pvpWaitAiFallbackBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    if (pvpLobbyMode === "room") {
      const code = sanitizeRoomInput(pvpRoomInput.value || "8848") ?? "8848";
      const roomRival = buildRoomRival(
        code,
        currentPulse,
        getHydratedMintedPhantoms()
      );
      startPvpDuel(roomRival, code);
      return;
    }
    pvpQuickMatchBtn.click();
  });

  pvpLiveQuickBtn.addEventListener("click", () => {
    connectAndEnterLiveDuel("quick", "AUTO");
  });

  pvpQuickMatchBtn.addEventListener("click", () => {
    if (pvpRivalsPool.length === 0) {
      pvpRivalsPool = getMergedPvpRivals();
    }
    const chosen =
      selectedRivalIdx >= 0 && pvpRivalsPool[selectedRivalIdx]
        ? pvpRivalsPool[selectedRivalIdx]!
        : pvpRivalsPool[Math.floor(Math.random() * pvpRivalsPool.length)] ??
          buildRoomRival("8848", currentPulse, getHydratedMintedPhantoms());
    startPvpDuel(chosen, null);
  });

  pvpRoomInput.addEventListener("input", () => {
    const cleaned = sanitizeRoomInput(pvpRoomInput.value) ?? "8848";
    pvpRoomShareHint.textContent = `双开标签页或发给牌手同输 #${cleaned}（?room=${cleaned}）即可实时引雷过阵`;
  });

  pvpRoomInput.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      pvpRoomJoinBtn.click();
    }
  });

  pvpRoomJoinBtn.addEventListener("click", () => {
    const raw = pvpRoomInput.value.trim();
    const code = sanitizeRoomInput(raw || "8848");
    if (!code) {
      showGlobalToast("房间暗号需为 4–8 位字母或数字（例如 8848）");
      return;
    }
    pvpRoomInput.value = code;
    connectAndEnterLiveDuel("room", code);
  });

  pvpDuelQuitBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    pvpAnimToken += 1;
    isAnimatingPvP = false;
    pvpState = null;
    pvpResultPanel.hidden = true;
    flushCleanups(pvpRailTiltCleanups);
    resetClashStageVisuals(pvpRefs, pvpStageTiltCleanups);
    teardownLiveDuel();
    renderPvpLobby();
  });

  pvpRefs.squadBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    openSquadDrawer("pvp");
  });

  pvpRefs.drawBtn.addEventListener("click", () => {
    dispatchPvpCircuitDraw();
  });

  pvpRefs.bankBtn.addEventListener("click", () => {
    dispatchPvpCircuitBank();
  });

  pvpRefs.allinBtn.addEventListener("click", () => {
    dispatchPvpCircuitFilter();
  });

  pvpRefs.arenaVsCore.addEventListener("click", () => {
    dispatchPvpCircuitDraw();
  });

  pvpRefs.arenaVsCore.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      ev.stopPropagation();
      dispatchPvpCircuitDraw();
    }
  });

  pvpCopyReportBtn.addEventListener("click", async () => {
    if (!bridgeRef) return;
    audio.playMicroSwitch();
    const rawReport =
      liveConn && liveView
        ? buildLivePvpReport(liveView)
        : pvpState
          ? formatPvpReport(pvpState)
          : "";
    const report = cleanMultilineNoEmoji(rawReport);
    if (!report) return;
    const ok = await bridgeRef.copyText(report);
    showGlobalToast(
      ok
        ? "已复制引雷论剑战报与仙台暗号，快去分享约战"
        : "当前环境剪贴板受限，请重试复制"
    );
  });

  pvpRematchBtn.addEventListener("click", () => {
    if (liveConn && liveView) {
      void audio.unlock();
      audio.playMicroSwitch();
      liveConn.sendRematch(buildPlayerFighter());
      liveRematchState = {
        youReady: true,
        rivalReady: Boolean(liveRematchState?.rivalReady),
      };
      syncLiveDuelHud();
      return;
    }
    const rival =
      lastPvpRival ??
      buildRoomRival(lastPvpRoomCode ?? "8848", currentPulse, getHydratedMintedPhantoms());
    startPvpDuel(rival, lastPvpRoomCode);
  });

  pvpToLobbyBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    pvpAnimToken += 1;
    isAnimatingPvP = false;
    pvpState = null;
    pvpResultPanel.hidden = true;
    flushCleanups(pvpRailTiltCleanups);
    resetClashStageVisuals(pvpRefs, pvpStageTiltCleanups);
    teardownLiveDuel();
    renderPvpLobby();
  });

  pvpExitTableBtn.addEventListener("click", () => {
    pvpBackBtn.click();
  });

  // Drawer Close & Tab Listeners
  closeSquadBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    closeAllDrawers();
  });

  closeAlbumBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    closeAllDrawers();
  });

  tabCollectionBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setAlbumTab("collection");
  });

  tabTradeBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setAlbumTab("trade");
  });

  claimDailyPackBtn.addEventListener("click", () => {
    void audio.unlock();
    audio.playMicroSwitch();
    dailyPackClaimedMap[dailyBonusClaimKey()] = true;
    if (bridgeRef) {
      void bridgeRef.saveJson(STORAGE_KEYS.dailyPackClaimed, dailyPackClaimedMap);
    }
    syncDailyBonusBadge();
    sceneBeforeDailyPack = activeScene === "pack" ? "onboarding" : activeScene;
    closeAllDrawers();
    openPackStage("daily");
  });

  recastTrueCardBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    closeAllDrawers();
    openOnboardingScene(true);
  });

  lbTabPveBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setLeaderboardTab("pve");
  });

  lbTabPvpBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    setLeaderboardTab("pvp");
  });

  closeRankBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    closeAllDrawers();
  });

  closeWorkshopBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    closeAllDrawers();
  });

  devUnlockUgcBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    devUgcUnlocked = true;
    renderWorkshopDrawerContent();
  });

  ugcSubmitBtn.addEventListener("click", async () => {
    void audio.unlock();
    const rawTitle = ugcTitleInput.value;
    const rawBody = ugcBodyInput.value;
    const rawLeft = ugcLeftInput.value;
    const rawRight = ugcRightInput.value;

    const res = createWorkshopCard({
      author: currentUser,
      title: rawTitle,
      body: rawBody,
      leftLabel: rawLeft,
      rightLabel: rawRight,
    });

    if (!res.ok) {
      ugcFeedback.textContent = cleanNoEmoji(res.error);
      ugcFeedback.className = "ugc-feedback is-err";
      return;
    }

    customWorkshopItems = [res.submission, ...customWorkshopItems].slice(0, 20);
    if (bridgeRef) {
      await bridgeRef.saveJson(STORAGE_KEYS.workshop, customWorkshopItems);
    }

    void net
      .submitWorkshopCard({
        title: rawTitle,
        body: rawBody,
        leftLabel: rawLeft,
        rightLabel: rawRight,
        displayName: currentUser.name,
        initials: currentUser.initials,
        trustLevel: currentUser.trustLevel,
      })
      .then((remoteRes) => {
        if (!remoteRes?.ok || !remoteRes.submission) return;
        remoteWorkshopItems = [
          remoteRes.submission,
          ...remoteWorkshopItems.filter((w) => w.id !== remoteRes.submission!.id),
        ];
        votedWorkshopIds.add(remoteRes.submission.id);
        if (!drawerWorkshop.hidden) {
          renderWorkshopDrawerContent();
        }
      });

    ugcTitleInput.value = "";
    ugcBodyInput.value = "";
    ugcLeftInput.value = "";
    ugcRightInput.value = "";

    audio.playResonance(3);
    ugcFeedback.textContent = net.isBackendOnline()
      ? "投稿成功 · 新名场面已同步至全站仙坊"
      : "投稿成功 · 新名场面已保存至本地仙坊";
    ugcFeedback.className = "ugc-feedback is-ok";
    renderWorkshopDrawerContent();
    showGlobalToast("造梗投稿已题榜上墙");
  });

  closeSettingsBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    closeAllDrawers();
  });

  setModeDailyBtn.addEventListener("click", () => {
    if (gameMode === "daily") return;
    audio.playMicroSwitch();
    gameMode = "daily";
    if (bridgeRef) {
      void bridgeRef.saveJson(STORAGE_KEYS.gameMode, gameMode);
    }
    closeAllDrawers();
    openPackStage("starter");
    showGlobalToast("已切换至「今日天时同种挑战」，重新拆匣启程");
  });

  setModeFreeBtn.addEventListener("click", () => {
    if (gameMode === "free") return;
    audio.playMicroSwitch();
    gameMode = "free";
    if (bridgeRef) {
      void bridgeRef.saveJson(STORAGE_KEYS.gameMode, gameMode);
    }
    closeAllDrawers();
    openPackStage("starter");
    showGlobalToast("已切换至「自由随机渡劫」，每局全新天象与守关配置");
  });

  settingsRecastBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    closeAllDrawers();
    openOnboardingScene(true);
  });

  settingsRestartBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    closeAllDrawers();
    openPackStage("starter");
  });

  closeJumboBtn.addEventListener("click", () => {
    audio.playMicroSwitch();
    jumboCardModal.hidden = true;
    flushCleanups(jumboTiltCleanups);
  });

  const backdropOverlays = [
    drawerSquad,
    drawerAlbum,
    drawerLeaderboard,
    drawerWorkshop,
    drawerSettings,
  ];
  for (const overlay of backdropOverlays) {
    overlay.addEventListener("click", (ev) => {
      if (ev.target === overlay) {
        audio.playMicroSwitch();
        closeAllDrawers();
      }
    });
  }

  jumboCardModal.addEventListener("click", (ev) => {
    if (ev.target === jumboCardModal) {
      audio.playMicroSwitch();
      jumboCardModal.hidden = true;
      flushCleanups(jumboTiltCleanups);
    }
  });

  // Global Keyboard Shortcuts (Space Draw, S/Enter Bank, F Filter, Shift+F Fullscreen, 1..4 Inspect)
  window.addEventListener("keydown", (ev) => {
    const target = ev.target as HTMLElement | null;
    const isTyping =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target?.isContentEditable;

    if (ev.key === "Escape") {
      if (!topMorePopover.hidden) {
        ev.preventDefault();
        setMorePopoverOpen(false);
        return;
      }
      if (!jumboCardModal.hidden) {
        ev.preventDefault();
        jumboCardModal.hidden = true;
        flushCleanups(jumboTiltCleanups);
        return;
      }
      if (
        !drawerSquad.hidden ||
        !drawerAlbum.hidden ||
        !drawerLeaderboard.hidden ||
        !drawerWorkshop.hidden ||
        !drawerSettings.hidden
      ) {
        ev.preventDefault();
        closeAllDrawers();
        return;
      }
    }

    if (isTyping) return;
    if (
      !jumboCardModal.hidden ||
      !drawerSquad.hidden ||
      !drawerAlbum.hidden ||
      !drawerLeaderboard.hidden ||
      !drawerWorkshop.hidden ||
      !drawerSettings.hidden
    ) {
      return;
    }

    const activeClashRefs: ClashTableDomRefs | null =
      activeScene === "table"
        ? pveRefs
        : activeScene === "pvp" && !pvpDuelStage.hidden && pvpResultPanel.hidden
          ? pvpRefs
          : null;

    if (
      ev.key.toLowerCase() === "f" &&
      !ev.ctrlKey &&
      !ev.metaKey &&
      !ev.altKey &&
      (ev.shiftKey || !activeClashRefs)
    ) {
      ev.preventDefault();
      void handleToggleFullscreen();
      return;
    }

    if (activeScene === "onboarding") {
      if (ev.key === "Enter") {
        ev.preventDefault();
        void confirmMyTrueCard();
      } else if (ev.key.toLowerCase() === "r") {
        ev.preventDefault();
        rerollTrueCardBtn.click();
      }
      return;
    }

    if (activeScene === "pack") {
      if (!packSealedStage.hidden) {
        if (ev.key === " " || ev.key === "Enter") {
          ev.preventDefault();
          quickRipPackBtn.click();
        } else if (ev.key === "ArrowLeft") {
          ev.preventDefault();
          cyclePackVariant(-1);
        } else if (ev.key === "ArrowRight") {
          ev.preventDefault();
          cyclePackVariant(1);
        }
      } else if (!packPeelStage.hidden) {
        if (ev.key === " " || ev.key === "Enter") {
          ev.preventDefault();
          advancePeelCard();
        } else if (ev.key === "1" || ev.key === "2" || ev.key === "3") {
          ev.preventDefault();
          revealFannedPackCards(true);
          handlePackCardPick(Number(ev.key) - 1);
        }
      } else if (!packRevealStage.hidden) {
        if (ev.key === "1" || ev.key === "2" || ev.key === "3") {
          ev.preventDefault();
          flipAllPackCardsImmediate();
          handlePackCardPick(Number(ev.key) - 1);
        } else if (ev.key === "0") {
          ev.preventDefault();
          if (packContext === "breakthrough") {
            handleSkipDraftTea();
          } else if (packContext === "daily") {
            finishDailyPackBtn.click();
          }
        }
      }
      return;
    }

    if (activeClashRefs) {
      const isInteractiveTarget =
        target instanceof HTMLButtonElement ||
        target?.getAttribute("role") === "button";

      const num = Number(ev.key);
      if (num >= 1 && num <= 4) {
        const slotEl = activeClashRefs.playerRail.querySelector<HTMLElement>(
          `.clash-rail-slot[data-slot-index="${num - 1}"]`
        );
        if (slotEl) {
          ev.preventDefault();
          slotEl.click();
        }
        return;
      }

      if ((ev.key === " " || ev.code === "Space") && !isInteractiveTarget) {
        if (!activeClashRefs.drawBtn.disabled) {
          ev.preventDefault();
          activeClashRefs.drawBtn.click();
        }
        return;
      }

      if (
        (ev.key.toLowerCase() === "s" ||
          (ev.key === "Enter" && !isInteractiveTarget)) &&
        !ev.ctrlKey &&
        !ev.metaKey &&
        !ev.altKey
      ) {
        if (!activeClashRefs.bankBtn.disabled) {
          ev.preventDefault();
          activeClashRefs.bankBtn.click();
        }
        return;
      }

      if (
        ev.key.toLowerCase() === "f" &&
        !ev.shiftKey &&
        !ev.ctrlKey &&
        !ev.metaKey &&
        !ev.altKey
      ) {
        if (!activeClashRefs.allinBtn.disabled) {
          ev.preventDefault();
          activeClashRefs.allinBtn.click();
        }
      }
    }
  });

  // Cycle Live Community Plaza Ticker every 4.4s
  window.setInterval(() => {
    if (document.hidden || liveFeedItems.length <= 1) return;
    liveFeedCursor = (liveFeedCursor + 1) % liveFeedItems.length;
    renderCurrentTickerItem();
  }, 4400);

  // -------------------------------------------------------------------------
  // 13. Render Instant Initial Shell + Hydrate Host Bridge & Always markReady!
  // -------------------------------------------------------------------------
  appStage.dataset.scene = activeScene;
  rebuildOnboardingPreview();
  syncTopBar();
  syncNetStatusUi();
  renderCurrentTickerItem();

  let bridge: HostBridge | null = null;
  try {
    bridge = await initHost();
    bridgeRef = bridge;
    viewportSimBtn.hidden = bridge.isSandbox;
    applySimViewport("full");
    syncFullscreenUi();

    const [
      loadedUser,
      savedTrueCards,
      savedCollected,
      savedDailyClaims,
      savedTrades,
      savedPhantoms,
      savedTombs,
      savedLeaderboards,
      savedWorkshop,
      savedVotedWs,
      savedCareer,
      savedMuted,
      savedMode,
      savedPulseIdx,
    ] = await Promise.all([
      bridge.getUser(),
      bridge.loadJson<Record<string, PlayerTrueCard>>(
        STORAGE_KEYS.trueCardsByUser,
        {}
      ),
      bridge.loadJson<string[]>(STORAGE_KEYS.collectedIds, []),
      bridge.loadJson<Record<string, boolean>>(STORAGE_KEYS.dailyPackClaimed, {}),
      bridge.loadJson<string[]>(STORAGE_KEYS.completedTrades, []),
      bridge.loadJson<SerializedPhantomWheel[]>(STORAGE_KEYS.mintedPhantoms, []),
      bridge.loadJson<EventCard[]>(STORAGE_KEYS.tombstones, []),
      bridge.loadJson<Record<string, LeaderboardEntry[]>>(
        STORAGE_KEYS.leaderboards,
        {}
      ),
      bridge.loadJson<WorkshopSubmission[]>(STORAGE_KEYS.workshop, []),
      bridge.loadJson<string[]>(STORAGE_KEYS.votedWorkshopIds, []),
      bridge.loadJson<CareerStats>(STORAGE_KEYS.career, {
        runs: 0,
        victories: 0,
        bestScore: 0,
        unlockedUgc: false,
      }),
      bridge.loadJson<boolean>(STORAGE_KEYS.muted, false),
      bridge.loadJson<GameMode>(STORAGE_KEYS.gameMode, "daily"),
      bridge.loadJson<number>(STORAGE_KEYS.pulseIdx, 0),
    ]);

    currentUser = loadedUser;
    trueCardsByUser = savedTrueCards && typeof savedTrueCards === "object" ? savedTrueCards : {};
    collectedWheelIds = new Set(Array.isArray(savedCollected) ? savedCollected : []);
    dailyPackClaimedMap =
      savedDailyClaims && typeof savedDailyClaims === "object" ? savedDailyClaims : {};
    completedTradeIds = new Set(Array.isArray(savedTrades) ? savedTrades : []);
    mintedSerializedPhantoms = Array.isArray(savedPhantoms) ? savedPhantoms : [];
    savedTombstones = Array.isArray(savedTombs) ? savedTombs : [];
    leaderboardsBySeed =
      savedLeaderboards && typeof savedLeaderboards === "object"
        ? savedLeaderboards
        : {};
    customWorkshopItems = Array.isArray(savedWorkshop) ? savedWorkshop : [];
    votedWorkshopIds = new Set(Array.isArray(savedVotedWs) ? savedVotedWs : []);
    careerStats = savedCareer ?? careerStats;

    if (savedMode === "daily" || savedMode === "free") {
      gameMode = savedMode;
    }
    if (typeof savedPulseIdx === "number" && Number.isFinite(savedPulseIdx)) {
      pulseIndex = ((Math.trunc(savedPulseIdx) % allPulses.length) + allPulses.length) % allPulses.length;
      currentPulse = getTodayPulse(pulseIndex);
    }

    if (savedMuted) {
      audio.setMuted(true);
      syncMuteUi(true);
    }

    if (completedTradeIds.size > 0) {
      for (const p of allPulses) {
        const offers = getTradeOffers(p, getHydratedMintedPhantoms());
        for (const off of offers) {
          if (
            completedTradeIds.has(off.id) &&
            !tradedExtraWheels.some((w) => w.id === off.offeredWheel.id)
          ) {
            tradedExtraWheels.push(off.offeredWheel);
          }
        }
      }
    }

    myTrueCard = trueCardsByUser[currentUser.id] ?? null;
    if (myTrueCard) {
      collectedWheelIds.add(trueCardToWheel(myTrueCard).id);
    }

    refreshLiveFeedPool();
    syncRankBadge();
    syncDailyBonusBadge();
    syncTopBar();

    // Non-blocking background sync with Cloudflare Worker + D1 (never blocks markReady)
    void refreshRemoteCommunityData().then(() => {
      if (myTrueCard) {
        void syncMyCardAndSquad();
      }
    });

    // Auto-launch Live PvP Room Duel if ?room=XXXX or SDK launch room code is present!
    const launchRoom = bridge.getLaunchRoom?.() ?? readUrlRoomFallback();
    if (launchRoom) {
      if (!myTrueCard) {
        myTrueCard = buildDefaultTrueCard(currentUser, 0);
        trueCardsByUser[currentUser.id] = myTrueCard;
        collectedWheelIds.add(trueCardToWheel(myTrueCard).id);
        void bridge.saveJson(STORAGE_KEYS.trueCardsByUser, trueCardsByUser);
      }
      pvpRoomInput.value = launchRoom;
      pvpLineupWheels = buildDefaultPvpSquad();
      connectAndEnterLiveDuel("room", launchRoom, { silentOfflineFallback: true });
      showGlobalToast(`已按仙台暗号 #${launchRoom} 连入引雷仙台`);
    } else if (myTrueCard) {
      openPackStage("starter");
    } else {
      onboardingVariantIdx = 0;
      openOnboardingScene();
    }

    window.addEventListener("hashchange", () => {
      const hashRoom = readUrlRoomFallback();
      if (hashRoom) {
        pvpRoomInput.value = hashRoom;
        pvpLineupWheels = buildDefaultPvpSquad();
        connectAndEnterLiveDuel("room", hashRoom, { silentOfflineFallback: true });
        showGlobalToast(`已按仙台暗号 #${hashRoom} 连入引雷仙台`);
      }
    });
  } finally {
    await bridge?.markReady();
  }
}

void boot();
