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
  "Lv.0 萌新入站",
  "Lv.1 初窥门径",
  "Lv.2 造轮熟手",
  "Lv.3 社区中坚",
  "T4 超频传说",
] as const;

const CN_ENDLESS_TIERS = [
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

function formatStageLabel(stage: number, enteredEndless = true): string {
  if (stage >= 4) {
    if (stage === 4 && !enteredEndless) {
      return STAGE_LABELS[4];
    }
    const tier = stage - 3;
    const cn = CN_ENDLESS_TIERS[tier - 1] ?? `${tier}`;
    return `T4 · 无尽超频${cn}重`;
  }
  return STAGE_LABELS[clamp(stage, 0, 4)] ?? "Lv.0 萌新入站";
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

function shortDisplayName(raw: string, fallback = "神秘牌手"): string {
  const clean = (raw || "")
    .trim()
    .replace(/^@+/, "")
    .replace(/^(?:TLv|Lv)\.?\s*\d+\s*[·\-_:\s]*/i, "")
    .trim();
  if (!clean) return fallback;
  return clean.length <= 8 ? clean : clean.slice(0, 8);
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
      title: "双十一 · 独立版大舞台开启",
      subtitle: "全站撕包点将 · 同宗连携与劫雷梭哈齐飞",
      desc: "双十一机房渡劫台火热开闸！今日全站对撞火药味拉满，【Vibe狂飙】本命携【同宗连携】与【翻倍梭哈】抢攻节奏拉满！",
      statModifiers: { energy: 5 },
      tagBoost: { tag: "vibe", mult: 1.25 },
      targetScale: 1,
    },
    dailyCards: [
      {
        id: "daily-1111-beta",
        title: "应用广场压哨亮剑",
        category: "今日热榜",
        body: "双十一深夜，独立版论剑席位进入倒计时！首幕同时揭牌你准备怎么亮出阵容？",
        minStage: 0,
        maxStage: 0,
        isDaily: true,
        left: {
          label: "狂系道友抢先压阵",
          hint: "抢攻蓄雷 · 冲击对手道心底线 [Vibe/开源]",
          impact: {
            energy: -11,
            quota: -9,
            baseRep: 34,
            multBonus: 0.18,
            tags: ["vibe", "opensource"],
            flavorOutcome: "一杯凌晨冰美式下肚，狂系护法先手克制轰碎对手两点道心！",
          },
        },
        right: {
          label: "镇系本命稳守探路",
          hint: "稳守读招 · 看清敌方冷却再反制 [硬核/白嫖]",
          impact: {
            sanity: 10,
            quota: 10,
            baseRep: 24,
            tags: ["hardcore", "baipiao"],
            flavorOutcome: "始皇金身加防抖机柜严丝合缝，对手首幕强攻无功而返。",
          },
        },
      },
      {
        id: "daily-1111-diff",
        title: "满屏作品如何破局",
        category: "今日热榜",
        body: "广场里高手云集，想在 1v1 劫雷对撞台五幕之内打出名堂，你准备走哪条路线？",
        minStage: 1,
        maxStage: 2,
        isDaily: true,
        left: {
          label: "凑齐三狂同宗连携",
          hint: "连出加雷 · 狂暴雷霆倾泻 [Vibe/开源]",
          impact: {
            energy: -16,
            quota: -10,
            baseRep: 42,
            multBonus: 0.28,
            tags: ["vibe", "opensource"],
            flavorOutcome: "三张狂系全息卡连环对撞，同宗共鸣引落漫天金雷！",
          },
        },
        right: {
          label: "前排吃瓜滚雷待机",
          hint: "蓄池唤友 · 养足道心静待梭哈 [摸鱼]",
          impact: {
            energy: 12,
            sanity: 12,
            baseRep: 13,
            tags: ["moyu"],
            flavorOutcome: "故意诱导一幕僵持把劫雷滚高，全队道友唤醒整装待发。",
          },
        },
      },
      {
        id: "daily-1111-blog",
        title: "精选专栏征集战报",
        category: "今日热榜",
        body: "编辑部发帖征集最精彩的四将对撞复盘，此时中央雷池已滚至四道劫雷！",
        minStage: 2,
        isDaily: true,
        left: {
          label: "果断拍下翻倍梭哈",
          hint: "读心克制 · 一击轰穿对手道心 [开源/Vibe]",
          impact: {
            energy: -15,
            quota: -10,
            baseRep: 45,
            multBonus: 0.34,
            tags: ["opensource", "vibe"],
            flavorOutcome: "精准抓死判官休息空档，梭哈克制一锤定音喜提置顶！",
          },
        },
        right: {
          label: "紫砂泡茶温养道心",
          hint: "静养回元 · 留住梭哈后发制人 [摸鱼/硬核]",
          impact: {
            energy: 14,
            sanity: 12,
            baseRep: 14,
            tags: ["moyu", "hardcore"],
            flavorOutcome: "慢饮一口紫砂陈茶回满道心，等对手梭哈落空再从容收官。",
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
      title: "深夜大模型空降发布夜",
      subtitle: "凌晨三点权重空降 · 逆风升星与三百楼对撞不眠",
      desc: "半夜突然空降新一代推理权重！熬夜党纷纷祭出【凌晨三点战神】与【三百楼对线王】实测交锋，【硬核手搓】流派锋芒毕露！",
      statModifiers: { quota: 10, energy: -5 },
      tagBoost: { tag: "hardcore", mult: 1.25 },
      targetScale: 1.05,
    },
    dailyCards: [
      {
        id: "daily-drop-weights",
        title: "凌晨三点神秘磁力链",
        category: "深夜空降",
        body: "官方只发了一串哈希，机房瞬间炸锅！连夜亮出主力实测，还是先泡杯枸杞茶看课代表拆招？",
        minStage: 0,
        maxStage: 0,
        isDaily: true,
        left: {
          label: "连夜亮剑跑实测",
          hint: "先手压制 · 手搓重锤抢占头筹 [硬核]",
          impact: {
            energy: -12,
            quota: -8,
            baseRep: 35,
            multBonus: 0.18,
            tags: ["hardcore"],
            flavorOutcome: "真实实测数据一锤戳破水分，帖子半小时盖起百层高楼！",
          },
        },
        right: {
          label: "睡饱早起看总结",
          hint: "养精蓄锐 · 看清天象稳步开局 [摸鱼/白嫖]",
          impact: {
            energy: 14,
            sanity: 10,
            baseRep: 23,
            tags: ["moyu", "baipiao"],
            flavorOutcome: "早起三分钟看完课代表脱水战报，道心稳固从容上桌。",
          },
        },
      },
      {
        id: "daily-drop-arena",
        title: "盲测擂台神秘屠榜",
        category: "深夜空降",
        body: "匿名擂台冒出代号夜枭的守关狠人，一手镇系金身配防抖封顶滴水不漏！",
        minStage: 1,
        maxStage: 2,
        isDaily: true,
        left: {
          label: "奇道切流正面强拆",
          hint: "路由净雷 · 精准切流直击道心 [硬核/Vibe]",
          impact: {
            energy: -14,
            quota: -12,
            baseRep: 42,
            multBonus: 0.28,
            tags: ["hardcore", "vibe"],
            flavorOutcome: "429切流快手以奇克镇，追雷重击当场轰穿金身护盾！",
          },
        },
        right: {
          label: "羊毛雷达锁他护法",
          hint: "锁休控场 · 延长敌方道友冷却 [白嫖]",
          impact: {
            sanity: 10,
            quota: 14,
            baseRep: 13,
            tags: ["baipiao"],
            flavorOutcome: "羊毛雷达令对手王牌道友连休两幕，决胜局彻底失去悬念！",
          },
        },
      },
      {
        id: "daily-drop-adapter",
        title: "接口大改引发混战",
        category: "深夜空降",
        body: "新权重接口格式突变，机房刮起算力过载天象，各路客户端道心摇摇欲坠！",
        minStage: 2,
        isDaily: true,
        left: {
          label: "顺势开启三幕梭哈",
          hint: "借势引雷 · 高峰限流劫雷加倍 [硬核/开源]",
          impact: {
            energy: -16,
            sanity: -8,
            baseRep: 45,
            multBonus: 0.34,
            tags: ["hardcore", "opensource"],
            flavorOutcome: "乘着第 3 幕天象加雷果断梭哈，一道紫金劫雷横扫全场！",
          },
        },
        right: {
          label: "传家小鸡封顶卸力",
          hint: "防抖锁伤 · 把敌方重雷压到两点 [摸鱼]",
          impact: {
            energy: 10,
            sanity: 14,
            baseRep: 14,
            tags: ["moyu"],
            flavorOutcome: "传家宝机柜绿灯常亮，硬接对手梭哈也只损毫厘道心。",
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
      title: "全球边缘节点抽风日",
      subtitle: "风暴蓄雷与锁休切流齐飞 · 奇道控场主场",
      desc: "骨干节点连环抖动，机房天象频繁进入僵持滚雷！善用【羊毛雷达】与【传家宝小鸡主】的奇道流派如鱼得水。",
      statModifiers: { sanity: 8, quota: -8 },
      tagBoost: { tag: "baipiao", mult: 1.3 },
      targetScale: 0.95,
    },
    dailyCards: [
      {
        id: "daily-outage-502",
        title: "半个互联网飘红报错",
        category: "节点抽风",
        body: "云端节点延迟飙破十秒，对手道友刚进冷却，正是你出手控场的绝佳时机！",
        minStage: 0,
        maxStage: 0,
        isDaily: true,
        left: {
          label: "趁虚派出克制护法",
          hint: "读冷却抓克制 · 稳拿先手劫雷 [白嫖/硬核]",
          impact: {
            energy: -10,
            quota: 10,
            baseRep: 34,
            multBonus: 0.16,
            tags: ["baipiao", "hardcore"],
            flavorOutcome: "对手主力正在休息干瞪眼，你一记克制对撞稳稳斩获头筹！",
          },
        },
        right: {
          label: "泡杯紫砂茶稳道心",
          hint: "温养元神 · 不败即回一点道心 [摸鱼]",
          impact: {
            energy: 12,
            sanity: 12,
            baseRep: 22,
            tags: ["moyu"],
            flavorOutcome: "全球节点都抽风了，先抿口枸杞热茶把道心养满再说！",
          },
        },
      },
      {
        id: "daily-outage-mirror",
        title: "拉包镜像连环超时",
        category: "节点抽风",
        body: "对面的自动构建卡在拉依赖动弹不得，而你全队道友已全部休息完毕。",
        minStage: 1,
        maxStage: 2,
        isDaily: true,
        left: {
          label: "反代菩萨轮转全队",
          hint: "唤醒道友 · 保持满编克制压迫 [白嫖/开源]",
          impact: {
            energy: -15,
            sanity: -8,
            baseRep: 41,
            multBonus: 0.26,
            tags: ["baipiao", "opensource"],
            flavorOutcome: "离线镜像配公益反代，全队道友零冷却随时待命出战！",
          },
        },
        right: {
          label: "防抖机柜稳坐后排",
          hint: "封顶减伤 · 骗出敌方唯一梭哈 [白嫖/摸鱼]",
          impact: {
            energy: 10,
            quota: 12,
            baseRep: 13,
            tags: ["baipiao", "moyu"],
            flavorOutcome: "用小鸡机柜骗掉对手全场唯一一次梭哈，下幕吹响反攻号角。",
          },
        },
      },
      {
        id: "daily-outage-party",
        title: "恢复通网反击洪峰",
        category: "节点抽风",
        body: "傍晚线路恢复，雷池已积蓄五道天劫重雷！趁热一击定乾坤还是稳稳锁元？",
        minStage: 2,
        isDaily: true,
        left: {
          label: "切流克制引落重雷",
          hint: "乘胜追雷 · 吃光雷池全部底注 [开源/白嫖]",
          impact: {
            energy: -16,
            quota: -10,
            baseRep: 45,
            multBonus: 0.34,
            tags: ["opensource", "baipiao"],
            flavorOutcome: "切流快手精准命中克制位，积蓄多幕的雷池当场倾泻而下！",
          },
        },
        right: {
          label: "始皇镇楼金身护元",
          hint: "致命锁元 · 留住一点道心绝地翻盘 [摸鱼/白嫖]",
          impact: {
            energy: 12,
            sanity: 10,
            quota: 8,
            baseRep: 14,
            tags: ["moyu", "baipiao"],
            flavorOutcome: "始皇金光稳稳锁住最后一点道心，任何狂雷都休想击碎元神。",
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
    name: "沙盒免检护法",
    username: "neo_bot",
    initials: "NB",
    trustLevel: 4,
    tags: ["opensource", "hardcore"],
    pillar: "guardian",
    archetypeId: "arch_sandbox_pass",
    accessoryId: "qin_crown",
    assistCount: 42,
    quote: "全绿护盾首战卸力，留住梭哈对撞必加一道天雷！",
  }),
  makeSeededPhantom({
    id: "phantom-moyu-xianren",
    code: "#0002",
    name: "摸鱼紫砂散人",
    username: "摸鱼仙人",
    initials: "摸仙",
    trustLevel: 3,
    tags: ["moyu", "baipiao"],
    pillar: "guardian",
    archetypeId: "arch_pantry_immortal",
    accessoryId: "yixing_teapot",
    assistCount: 36,
    quote: "七点道心紫砂壶慢泡枸杞茶，天塌不下来～",
  }),
  makeSeededPhantom({
    id: "phantom-rust-rewrite",
    code: "#0003",
    name: "借用检查宗师",
    username: "Rust重写一切",
    initials: "RS",
    trustLevel: 3,
    tags: ["hardcore"],
    pillar: "drama",
    archetypeId: "arch_edge_walker",
    accessoryId: "cyber_visor",
    assistCount: 34,
    quote: "只要编译能过，逆风道心落后照样升星翻盘！",
  }),
  makeSeededPhantom({
    id: "phantom-midnight-bug",
    code: "#0004",
    name: "四点断点猎人",
    username: "深夜修Bug人",
    initials: "修B",
    trustLevel: 3,
    tags: ["vibe", "hardcore"],
    pillar: "berserk",
    archetypeId: "arch_vibe_allin",
    accessoryId: "anc_headphones",
    assistCount: 29,
    quote: "凌晨四点并发免休连出，抓准破绽直接梭哈定音！",
  }),
  makeSeededPhantom({
    id: "phantom-wild-idea",
    code: "#0005",
    name: "野生脑洞大王",
    username: "野生点子王",
    initials: "点王",
    trustLevel: 2,
    tags: ["vibe", "opensource"],
    pillar: "berserk",
    archetypeId: "arch_wheel_forger",
    accessoryId: "cyber_visor",
    assistCount: 18,
    quote: "脑洞一开重锤破僵，就算打平也磨掉你一点道心！",
  }),
  makeSeededPhantom({
    id: "phantom-token-pincher",
    code: "#0006",
    name: "脱水省流课代",
    username: "省流课代表",
    initials: "省流",
    trustLevel: 3,
    tags: ["baipiao", "hardcore"],
    pillar: "hoarder",
    archetypeId: "arch_relay_bodhisattva",
    accessoryId: "anc_headphones",
    assistCount: 31,
    quote: "公益反代一登场全队道友归位，轮转丝滑零卡顿！",
  }),
  makeSeededPhantom({
    id: "phantom-readme-master",
    code: "#0007",
    name: "像素排版强迫",
    username: "文档强迫症",
    initials: "文档",
    trustLevel: 3,
    tags: ["opensource", "moyu"],
    pillar: "drama",
    archetypeId: "arch_melon_rep",
    accessoryId: "melon_shades",
    assistCount: 16,
    quote: "前排吃瓜滚雷入池，唤醒全队连排版都得整整齐齐！",
  }),
  makeSeededPhantom({
    id: "phantom-vps-hoarder",
    code: "#0008",
    name: "传家小鸡庄主",
    username: "传家宝小鸡王",
    initials: "小鸡",
    trustLevel: 2,
    tags: ["baipiao", "vibe"],
    pillar: "hoarder",
    archetypeId: "arch_heirloom_vps",
    accessoryId: "overload_halo",
    assistCount: 23,
    quote: "十八台小鸡锁死防抖上限，任你梭哈也稳坐钓鱼台！",
  }),
];

// ---------------------------------------------------------------------------
// 3. Default Fallen Player Tombstone Cards (6 Crisp Clash Encounters)
// ---------------------------------------------------------------------------
export const DEFAULT_TOMBSTONE_CARDS: readonly EventCard[] = [
  {
    id: "tomb-default-01",
    title: "折戟残局：首幕盲开梭哈撞铁板",
    category: "牌手墓碑",
    body: "@通宵调参侠 在 Lv.2 盲目交掉全场唯一一次梭哈，被判官反手镇系克制轰碎道心！",
    minStage: 0,
    maxStage: 3,
    isTombstone: true,
    author: { username: "通宵调参侠", trustLevel: 2, initials: "调参" },
    left: {
      label: "读准冷却再开梭哈",
      hint: "算准休息 · 抓死敌方空档出击 [开源/硬核]",
      impact: {
        energy: -10,
        sanity: 6,
        baseRep: 36,
        multBonus: 0.22,
        tags: ["opensource", "hardcore"],
        flavorOutcome: "算清守关者护法冷却后再亮梭哈，一举替前辈讨回公道！",
      },
    },
    right: {
      label: "本命探路稳守道心",
      hint: "稳健试探 · 留住道友后发制人 [摸鱼]",
      impact: {
        energy: 14,
        sanity: 8,
        baseRep: 20,
        tags: ["moyu"],
        flavorOutcome: "铭记前辈教训先派本命试出套路，道心稳如磐石。",
      },
    },
  },
  {
    id: "tomb-default-02",
    title: "前车之鉴：第3幕硬吃429梭哈",
    category: "牌手墓碑",
    body: "@裸奔上生产 没看顶栏天象预告，第 3 幕撞上【429 熔断狂魔】必开梭哈当场道心归零！",
    minStage: 1,
    maxStage: 3,
    isTombstone: true,
    author: { username: "裸奔上生产", trustLevel: 2, initials: "裸奔" },
    left: {
      label: "派出传家小鸡封顶",
      hint: "防抖卸力 · 把梭哈重雷压到两点 [白嫖/硬核]",
      impact: {
        energy: -8,
        quota: 14,
        baseRep: 35,
        multBonus: 0.2,
        tags: ["baipiao", "hardcore"],
        flavorOutcome: "传家宝机柜稳稳封顶伤害，硬扛峰值天劫毫发不慌。",
      },
    },
    right: {
      label: "留好破系红温反击",
      hint: "红温炼雷 · 反手截断狂暴攻势 [白嫖/摸鱼]",
      impact: {
        sanity: 8,
        quota: 12,
        baseRep: 22,
        tags: ["baipiao", "moyu"],
        flavorOutcome: "特意留住破系护法等到第 3 幕亮牌，当场逆转天劫归属！",
      },
    },
  },
  {
    id: "tomb-default-03",
    title: "憋屈墓志：三大道友全进休息",
    category: "牌手墓碑",
    body: "@重构火葬场 连派道友又中【羊毛雷达】锁休，关键幕只剩本命孤军奋战被判官抓死克制。",
    minStage: 1,
    maxStage: 3,
    isTombstone: true,
    author: { username: "重构火葬场", trustLevel: 3, initials: "重构" },
    left: {
      label: "错峰轮换保留奇兵",
      hint: "冷却管理 · 绝不裸露单一本命 [摸鱼]",
      impact: {
        energy: 6,
        sanity: 15,
        baseRep: 20,
        tags: ["moyu"],
        flavorOutcome: "本命与道友交替上阵，对手永远猜不透你下一幕的道统。",
      },
    },
    right: {
      label: "请出反代菩萨唤友",
      hint: "全队唤醒 · 一键清零道友休息 [硬核/开源]",
      impact: {
        energy: -12,
        sanity: -6,
        baseRep: 38,
        multBonus: 0.22,
        tags: ["hardcore", "opensource"],
        flavorOutcome: "反代菩萨一登场，休息席三位道友瞬间满状态归位！",
      },
    },
  },
  {
    id: "tomb-default-04",
    title: "冲动遗恨：一星硬拼三星高阶卡",
    category: "牌手墓碑",
    body: "@死磕正则君 无视星级差距拿一星同系硬撞三星判官，在雷池满载时惜败出局！",
    minStage: 0,
    maxStage: 2,
    isTombstone: true,
    author: { username: "死磕正则君", trustLevel: 1, initials: "正则" },
    left: {
      label: "一星精排电路破敌",
      hint: "以弱胜强 · 串联裂变无视星差 [硬核]",
      impact: {
        energy: -8,
        sanity: 8,
        baseRep: 33,
        multBonus: 0.18,
        tags: ["hardcore"],
        flavorOutcome: "一星克制照样斩翻三星真君，前辈在评论区欣慰点赞！",
      },
    },
    right: {
      label: "同命格结义先升星",
      hint: "合成升星 · 解锁二星强化登场技 [摸鱼/Vibe]",
      impact: {
        energy: 6,
        sanity: 12,
        baseRep: 23,
        tags: ["moyu", "vibe"],
        flavorOutcome: "凑齐同命格升至二星，拼星底气与登场技威力同步质变。",
      },
    },
  },
  {
    id: "tomb-default-05",
    title: "雷池惨案：连僵三幕被一锤清池",
    category: "牌手墓碑",
    body: "@囤鸡不吃灰 与终审判官连续三幕僵持滚起七道劫雷，第四幕被读心克制一击带走。",
    minStage: 0,
    maxStage: 3,
    isTombstone: true,
    author: { username: "囤鸡不吃灰", trustLevel: 2, initials: "囤鸡" },
    left: {
      label: "始皇镇楼锁住道心",
      hint: "金身免死 · 巨雷之下必留一点 [摸鱼]",
      impact: {
        energy: 12,
        sanity: 10,
        baseRep: 19,
        tags: ["moyu"],
        flavorOutcome: "哪怕七道天雷劈落，始皇金身依旧稳稳护住最后一点道心。",
      },
    },
    right: {
      label: "抢先同宗连携破僵",
      hint: "连出压制 · 同星对撞由连携胜出 [白嫖/开源]",
      impact: {
        energy: -12,
        quota: 10,
        baseRep: 35,
        multBonus: 0.2,
        tags: ["baipiao", "opensource"],
        flavorOutcome: "同道统连出触发连携压制，抢先把满池劫雷轰向对手！",
      },
    },
  },
  {
    id: "tomb-default-06",
    title: "偏科困局：四张同系被一路天克",
    category: "牌手墓碑",
    body: "@全栈梭哈王 贪图同宗共鸣带满四张纯狂系，结果撞上破系守关者被全程压制。",
    minStage: 1,
    maxStage: 3,
    isTombstone: true,
    author: { username: "全栈梭哈王", trustLevel: 2, initials: "梭哈" },
    left: {
      label: "三同宗配一反克位",
      hint: "攻守平衡 · 兼顾共鸣与反制盲区 [Vibe/开源]",
      impact: {
        energy: -12,
        quota: -6,
        baseRep: 40,
        multBonus: 0.26,
        tags: ["vibe", "opensource"],
        flavorOutcome: "三狂共鸣拿满加成，再藏一张镇系专门抓死对面破系！",
      },
    },
    right: {
      label: "赛前灵活调换本命",
      hint: "因敌制宜 · 首幕未出前自由布阵 [硬核/白嫖]",
      impact: {
        energy: 10,
        quota: 10,
        baseRep: 24,
        tags: ["hardcore", "baipiao"],
        flavorOutcome: "看清守关者阵容后临阵换将，本命永不休息全程稳压。",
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
    titles: ["修仙超频客", "并发掌灯人", "狂雷斩将仙"],
    quotes: ["冰美式蓄雷配狂系连携，一鼓作气轰穿四关！", "道心过半修仙超频，下一幕劫雷直接加码！"],
    baseBonus: 24,
    multBonus: 1.24,
    statHealKey: "energy",
    statHealAmount: 4,
    defaultArchetypeId: "arch_3am_warlord",
  },
  opensource: {
    titles: ["图文喂饭师", "开源铸盾者", "共建点灯人"],
    quotes: ["不被克制稳压一星，边打边养道心稳破T4超频！", "独乐乐不如众佬乐，全息道友续航拉满！"],
    baseBonus: 25,
    multBonus: 1.23,
    statHealKey: "sanity",
    statHealAmount: 5,
    defaultArchetypeId: "arch_spoonfeed_guru",
  },
  baipiao: {
    titles: ["雷达锁休仙", "防抖机柜主", "反代轮转师"],
    quotes: ["羊毛雷达锁死判官护法休息，零元通关T4超频！", "反代登场唤醒全队，轮转优势就是爽！"],
    baseBonus: 23,
    multBonus: 1.23,
    statHealKey: "quota",
    statHealAmount: 6,
    defaultArchetypeId: "arch_wool_radar",
  },
  moyu: {
    titles: ["七元紫砂仙", "淡定品茗客", "护肝飞升佬"],
    quotes: ["七点道心紫砂壶慢泡枸杞茶，顺手就飞升了。", "稳坐茶水间温养道心，持久战从没怕过谁！"],
    baseBonus: 22,
    multBonus: 1.2,
    statHealKey: "energy",
    statHealAmount: 6,
    defaultArchetypeId: "arch_pantry_immortal",
  },
  hardcore: {
    titles: ["全绿免检尊", "铁壁防抖师", "源码破阵者"],
    quotes: ["全绿护盾卸力配始皇滤波追雷，稳如磐石破四关！", "攻防转换滴水不漏，硬核排阵直通T4超频！"],
    baseBonus: 26,
    multBonus: 1.26,
    statHealKey: "quota",
    statHealAmount: 4,
    defaultArchetypeId: "arch_sandbox_pass",
  },
};

const LEGACY_COPY_RE = new RegExp(
  [
    "[×x]\\s*1\\.\\d|底分|倍率|三围|精力|心态|算力(?!风暴|过载|峰值)|左置|右置|左底分|右倍率|主将|助战|\\u6478\\d|\\u6478\\u724c|\\u624b\\u724c",
    "\\u521a\\u70c8|\\u9057\\u8ba1|\\u9f99\\u80c6|\\u514b\\u5df1|\\u82f1\\u59ff|\\u4ec1\\u5fb7|\\u516b\\u9635|\\u7a81\\u88ad|\\u96c6\\u667a",
    "\\u4e09\\u56fd\\u6740|\\u53cc\\u6740|\\u88ab\\u95ea|\\u4e94\\u8840|\\u22642\\u8840|\\u7075\\u7389|\\u6c14\\u8840",
  ].join("|")
);

export function serializePhantomWheel(wheel: WheelDef): SerializedPhantomWheel {
  const dominantTag: SynergyTag = wheel.tags[0] ?? "vibe";
  const bp = RELIC_BLUEPRINTS[dominantTag];
  const author = wheel.author ?? {
    username: wheel.fellow?.username ?? "匿名飞升者",
    trustLevel: wheel.fellow?.trustLevel ?? 2,
    initials: "飞",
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

  const username = String(raw.author?.username || "匿名牌手");
  const trustLevel = clamp(Math.round(raw.author?.trustLevel ?? 3), 0, 4);
  const name = shortDisplayName(String(raw.name || "飞升护法"), "飞升护法");
  const code = String(raw.code || "#0901").slice(0, 8);
  const rawSkill = String(raw.shortSkill || "");
  const shortSkill = (
    !rawSkill || LEGACY_COPY_RE.test(rawSkill) ? canonical.shortSkill : rawSkill
  ).slice(0, 14);
  const rawQuote = String(raw.quote || "");
  const quote = (
    !rawQuote || LEGACY_COPY_RE.test(rawQuote) ? bp.quotes[0]! : rawQuote
  ).slice(0, 36);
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
      initials: String(raw.author?.initials || "佬").slice(0, 3),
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
          return `→ 发往 @${recipient}：『VOLT CIRCUIT：牌手 @${username} 携带你的【${w.name}】全息道友卡连闯四关成功突破 T4 超频！』`;
        })
        .join("\n");
    }

    return { wheel, pmSimulation };
  }

  if (state.phase === "gameover") {
    const stageShort =
      state.stage >= 4
        ? `无尽天劫${state.stage - 3}重`
        : `Lv.${clamp(state.stage, 0, 3)}`;
    const fallenStat: StatKey = state.death?.stat ?? "energy";
    const duelFallReason =
      fallenStat === "energy"
        ? "对撞力竭道心破碎"
        : fallenStat === "sanity"
          ? "三百楼梭哈折戟"
          : "429峰值劫雷轰穿";
    const bossName = state.boss?.name;
    const fallClause = bossName
      ? `与守关判官【${bossName}】对撞不敌`
      : `因${duelFallReason}抱憾退场`;
    const cleanUser = username.slice(0, 10);

    const tombstone: EventCard = {
      id: `tomb-${hashString(`${username}-${state.seed}-${state.totalTurn}`).toString(16)}`,
      title: isVictoryOrEndlessHero
        ? `@${cleanUser} 的天劫丰碑`
        : `@${cleanUser} 的折戟残阵`,
      category: "牌手墓碑",
      body: `前辈 @${cleanUser} 闯关 ${stageShort} 时${fallClause}，机房台面还留着余温未散的道友法牌！`,
      minStage: 1,
      isTombstone: true,
      author: {
        username,
        trustLevel: state.user.trustLevel,
        initials,
      },
      left: {
        label: "拾起遗志再亮剑",
        hint: "接力破关 · 强化同宗连携攻势 [开源/硬核]",
        impact: {
          energy: -14,
          sanity: -6,
          baseRep: 38,
          multBonus: 0.22,
          tags: ["opensource", "hardcore"],
          flavorOutcome: `你接过 @${cleanUser} 留下的法阵一举破关，侠义薪火相传！`,
        },
      },
      right: {
        label: "吸取教训稳道心",
        hint: "稳守续航 · 算准冷却步步为营 [摸鱼/白嫖]",
        impact: {
          [fallenStat]: 14,
          sanity: fallenStat === "sanity" ? 14 : 10,
          baseRep: 13,
          tags: ["moyu", "baipiao"],
          flavorOutcome: `铭记 @${cleanUser} 的前车之鉴，你稳稳护住道心步步为营。`,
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
    displayName: "换卡集市老林",
    trustLevel: 3,
    msgTpl: "刚撕出重样全息卡，求换一张【{tag}】系道友凑齐一本命三道友共鸣！",
  },
  {
    username: "holo_collector",
    displayName: "全图鉴收集癖",
    trustLevel: 4,
    msgTpl: "差一张【{tag}】就能凑齐同命格结义升★2，拿珍藏全息卡诚心换！",
  },
  {
    username: "late_night_coder",
    displayName: "守夜换卡人",
    trustLevel: 2,
    msgTpl: "这局本命准备走【{tag}】同宗连携，有对口道友卡的牌手秒换～",
  },
  {
    username: "plaza_host_bot",
    displayName: "广场值班娘",
    trustLevel: 4,
    msgTpl: "今日集换福利位开放！任意【{tag}】系法牌即可结缘带走。",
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
    const tagShort = TAG_META[wantedTag].label.slice(0, 4);

    offers.push({
      id: `trade-${pulse.weather.id}-${i + 1}-${offeredWheel.id}`,
      traderUsername: trader.username,
      traderDisplayName: trader.displayName,
      traderTrustLevel: trader.trustLevel,
      traderAvatarSeed: `trader:${trader.username}:${i}`,
      offeredWheel,
      wantedTag,
      message: trader.msgTpl.replace("{tag}", tagShort),
    });
  }

  return offers;
}

export function getLivePlazaFeed(
  pulse: DailyPulse,
  playerCard?: PlayerTrueCard | null,
): LiveFeedItem[] {
  const rand = makeSeededRand(`feed:${pulse.seed}`);
  const packName = pulse.weather.title.includes("双十一")
    ? "双十一铝箔包"
    : pulse.weather.title.includes("空降")
      ? "深夜空降包"
      : "应急补给包";

  const presetItems: LiveFeedItem[] = [
    {
      id: `feed-${pulse.weather.id}-1`,
      username: "neo_bot",
      trustLevel: 4,
      avatarSeed: "feed:neo_bot",
      actionText: `刚从${packName}撕出 UR #0120 始皇镇楼护法，金身锁元直接坐镇本命！`,
      rarity: "legendary",
    },
    {
      id: `feed-${pulse.weather.id}-2`,
      username: "摸鱼仙人",
      trustLevel: 3,
      avatarSeed: "feed:moyu",
      actionText: "仅余 1 点道心触发始皇锁元扛住梭哈，反手克制轰穿 T4！",
      rarity: "phantom",
    },
    {
      id: `feed-${pulse.weather.id}-3`,
      username: "vibe_crafter",
      trustLevel: 2,
      avatarSeed: "feed:vibe_crafter",
      actionText: "同命格结义升 ★2【凌晨三点战神】，半数道心梭哈一幕轰落六道劫雷！",
      rarity: "rare",
    },
    {
      id: `feed-${pulse.weather.id}-4`,
      username: "Rust重写一切",
      trustLevel: 3,
      avatarSeed: "feed:rust",
      actionText: "凑齐三狂同宗连携，四幕连胜零损道心横扫机房对撞台！",
      rarity: "legendary",
    },
    {
      id: `feed-${pulse.weather.id}-5`,
      username: "省流课代表",
      trustLevel: 3,
      avatarSeed: "feed:pincher",
      actionText: "【羊毛雷达】锁死判官主力休息两幕，抓准空档一锤飞升！",
      rarity: "phantom",
    },
    {
      id: `feed-${pulse.weather.id}-6`,
      username: "野生点子王",
      trustLevel: 2,
      avatarSeed: "feed:wild",
      actionText: "收到 荣耀播报：真身全息卡作为出战道友已助友飞升 18 次！",
      rarity: "phantom",
    },
    {
      id: `feed-${pulse.weather.id}-7`,
      username: "vanilla_artisan",
      trustLevel: 2,
      avatarSeed: "feed:vanilla",
      actionText: `从每日加赠包拆出黑金 UR #0121 喂饭端水宗师，拼星压制稳如泰山！`,
      rarity: "legendary",
    },
    {
      id: `feed-${pulse.weather.id}-8`,
      username: "melon_watcher",
      trustLevel: 1,
      avatarSeed: "feed:melon",
      actionText: `正在「${
        pulse.weather.title.includes("·")
          ? `${pulse.weather.title.split("·")[0]!.trim()}机房`
          : pulse.weather.title
      }」与守关判官对撞第 ${3 + Math.floor(rand() * 5)} 幕！`,
      rarity: "common",
    },
  ];

  if (playerCard) {
    const playerItem: LiveFeedItem = {
      id: `feed-player-${playerCard.id}`,
      username: playerCard.username,
      trustLevel: playerCard.trustLevel,
      avatarSeed: playerCard.avatarSeed,
      actionText: `刚刚铸造了真身全息卡 ${playerCard.serialNo}【${playerCard.displayName}】入池！`,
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
    wheels: ["始皇镇楼护法", "沙盒免检护法", "喂饭教程菩萨", "沙盒审稿判官"],
    epitaphOrBuild: "本命·始皇镇楼护法 · 四镇同宗共鸣闯过无尽天劫一重",
  },
  {
    username: "Rust重写一切",
    initials: "RS",
    trustLevel: 3,
    baseScore: 5180,
    ascended: true,
    wheels: ["借用检查宗师", "三百楼对线王", "零依赖造轮匠", "喂饭端水宗师"],
    epitaphOrBuild: "本命·借用检查宗师 · 逆风升星配破僵重锤零封 T4",
  },
  {
    username: "摸鱼仙人",
    initials: "摸仙",
    trustLevel: 3,
    baseScore: 4560,
    ascended: true,
    wheels: ["摸鱼紫砂散人", "茶水间摸鱼仙", "护肝急诊大夫", "公益反代菩萨"],
    epitaphOrBuild: "本命·摸鱼紫砂散人 · 八点道心紫砂养元稳破 T4",
  },
  {
    username: "省流课代表",
    initials: "省流",
    trustLevel: 3,
    baseScore: 4210,
    ascended: true,
    wheels: ["永动白嫖教主", "429切流快手", "脱水省流课代", "七刀传家鸡王"],
    epitaphOrBuild: "本命·永动白嫖教主 · 四奇锁休控场横扫判官通关！",
  },
  {
    username: "深夜修Bug人",
    initials: "修B",
    trustLevel: 3,
    baseScore: 3480,
    ascended: false,
    wheels: ["四点断点猎人", "全栈燃命怪杰", "冰美式续命哥", "凌晨三点战神"],
    epitaphOrBuild: "惜败 Lv.3 守关战：纯狂系梭哈撞上终审判官破系反克",
  },
  {
    username: "野生点子王",
    initials: "点王",
    trustLevel: 2,
    baseScore: 2640,
    ascended: false,
    wheels: ["野生脑洞大王", "深夜并发狂魔", "蜂群修仙统帅"],
    epitaphOrBuild: "折戟 Lv.3：连僵两幕滚高雷池，被判官一记克制清零道心",
  },
  {
    username: "文档强迫症",
    initials: "文档",
    trustLevel: 3,
    baseScore: 1410,
    ascended: false,
    wheels: ["像素排版强迫", "脱水吃瓜课代", "喂饭教程菩萨"],
    epitaphOrBuild: "止步 Lv.2：第 3 幕硬吃 429 熔断狂魔双倍梭哈劫雷",
  },
  {
    username: "传家宝小鸡王",
    initials: "小鸡",
    trustLevel: 2,
    baseScore: 980,
    ascended: false,
    wheels: ["传家小鸡庄主", "羊毛雷达站长", "公益反代菩萨"],
    epitaphOrBuild: "惜败 Lv.2：主力道友进入休息，本命孤身被狂系天克",
  },
  {
    username: "全栈梭哈王",
    initials: "梭哈",
    trustLevel: 2,
    baseScore: 460,
    ascended: false,
    wheels: ["连击走钢丝侠", "冰美式续命哥"],
    epitaphOrBuild: "折戟 Lv.1：首幕盲开梭哈陷入僵持，痛失翻倍良机",
  },
  {
    username: "潜水小透明",
    initials: "潜水",
    trustLevel: 1,
    baseScore: 260,
    ascended: false,
    wheels: ["茶水间摸鱼仙", "脱水吃瓜课代"],
    epitaphOrBuild: "止步 Lv.1：只派本命从不换将，被顺风跟牌守关者看穿",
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
  "加微信",
  "加v",
  "引流",
  "代刷",
  "博彩",
  "赌博",
  "色情",
  "外挂",
  "灰产",
  "傻逼",
  "他妈",
  "fuck",
  "shit",
] as const;

function inferTagsFromText(text: string, fallback: SynergyTag): SynergyTag[] {
  const t = text.toLowerCase();
  const matched: SynergyTag[] = [];
  if (/agent|vibe|并发|狂飙|ai|模型|冲刺|对线|冰美式/.test(t)) matched.push("vibe");
  if (/开源|pr|issue|star|仓库|文档|分享|mit|喂饭/.test(t)) matched.push("opensource");
  if (/白嫖|免费|省流|缓存|反代|额度|小鸡|token|借鉴/.test(t)) matched.push("baipiao");
  if (/摸鱼|咖啡|睡|茶|吃瓜|休息|火锅|下班|枸杞/.test(t)) matched.push("moyu");
  if (/手搓|源码|零依赖|rust|正则|状态机|性能|底层|沙盒/.test(t)) matched.push("hardcore");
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
  const title = (input.title ?? "").trim();
  const body = (input.body ?? "").trim();
  const leftLabel = (input.leftLabel ?? "").trim();
  const rightLabel = (input.rightLabel ?? "").trim();

  if (title.length < 4 || title.length > 24) {
    return { ok: false, error: "标题长度需在 4～24 字之间，简明有梗最佳！" };
  }
  if (body.length < 10 || body.length > 90) {
    return { ok: false, error: "事件描述需在 10～90 字之间，把社区名场面讲清楚即可～" };
  }
  if (leftLabel.length < 2 || leftLabel.length > 14) {
    return { ok: false, error: "左侧选项文案需在 2～14 字之间！" };
  }
  if (rightLabel.length < 2 || rightLabel.length > 14) {
    return { ok: false, error: "右侧选项文案需在 2～14 字之间！" };
  }
  if (leftLabel === rightLabel) {
    return { ok: false, error: "左右两个选项不能完全重名，给牌手留点拆招空间吧！" };
  }

  const combined = `${title} ${body} ${leftLabel} ${rightLabel}`.toLowerCase();
  if (/(.)\1{5,}/.test(combined)) {
    return { ok: false, error: "AI 审稿员拦截：检测到连续重复水字数字符，请认真造梗！" };
  }
  for (const kw of BLOCKED_KEYWORDS) {
    if (combined.includes(kw)) {
      return {
        ok: false,
        error: "社区风纪守卫拦截：内容包含违规广告、脚本标签或不友善词汇，请优雅造梗。",
      };
    }
  }

  const h = hashString(`${input.author.username}:${title}:${body}`);
  const leftRep = clamp(25 + (h % 4), 22, 28);
  const rightRep = clamp(22 + ((h >>> 3) % 4), 22, 28);

  const leftEnergy = clamp(-(8 + (h % 5)), -12, 10);
  const leftQuota = clamp(-(5 + ((h >>> 5) % 6)), -12, 10);
  const rightEnergy = clamp(6 + ((h >>> 7) % 5), -12, 10);
  const rightSanity = clamp(6 + ((h >>> 11) % 5), -12, 10);

  const leftTags = inferTagsFromText(`${title} ${leftLabel}`, "vibe");
  const rightTags = inferTagsFromText(`${rightLabel} ${body}`, "moyu");

  const leftTagNames = leftTags.map((t) => TAG_META[t].label.slice(0, 4)).join("/");
  const rightTagNames = rightTags.map((t) => TAG_META[t].label.slice(0, 4)).join("/");

  const id = `ugc-${h.toString(16)}`;
  const username = input.author.username || "guest_lao";
  const initials = input.author.initials || username.slice(0, 2).toUpperCase();

  const card: EventCard = {
    id,
    title,
    category: "工坊共创",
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
      hint: `主攻亮剑 · 抢占对线先机 [${leftTagNames}]`,
      impact: {
        energy: leftEnergy,
        quota: leftQuota,
        baseRep: leftRep,
        multBonus: 0.1,
        tags: leftTags,
        flavorOutcome: `你按 @${username} 设计的奇招果断亮剑，牌桌声望稳步进账！`,
      },
    },
    right: {
      label: rightLabel,
      hint: `稳守蓄势 · 留足护盾反击 [${rightTagNames}]`,
      impact: {
        energy: rightEnergy,
        sanity: rightSanity,
        baseRep: rightRep,
        tags: rightTags,
        flavorOutcome: `顺着 @${username} 留下的稳健排阵拆招，护盾与口碑双丰收。`,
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
      title: "仅余一点道心触发始皇锁元翻盘",
      body: "守关判官第 5 幕拍下翻倍梭哈想收头，却不知我本命早有始皇锁元护体！",
      leftLabel: "金身反震逆转他",
      rightLabel: "紫砂泡茶养道心",
      votes: 42,
    },
    {
      author: {
        id: "u-seed-2",
        username: "摸鱼仙人",
        name: "摸鱼仙人",
        initials: "摸仙",
        trustLevel: 3,
        avatarUrl: null,
        isGuest: false,
      },
      title: "投屏演示弹出飞升喜报",
      body: "正给团队投屏讲架构，右上角突然跳出「你的真身全息卡助牌手通关T4超频」！",
      leftLabel: "淡定安利开一局",
      rightLabel: "光速切屏喝口茶",
      votes: 31,
    },
    {
      author: {
        id: "u-seed-3",
        username: "省流课代表",
        name: "省流课代表",
        initials: "省流",
        trustLevel: 3,
        avatarUrl: null,
        isGuest: false,
      },
      title: "羊毛雷达连锁敌方两位道友",
      body: "连续两幕预判克制成功，对面判官两位主力护法全在休息席干瞪眼！",
      leftLabel: "当场梭哈一锤定",
      rightLabel: "本命稳压零损过",
      votes: 27,
    },
  ];

  const out: WorkshopSubmission[] = [];
  for (const item of seeds) {
    const res = createWorkshopCard(item);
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
  const modeLabel = state.mode === "daily" ? "今日天象挑战" : "自由渡劫";
  const enteredEndless =
    Boolean(state.endlessMode) ||
    state.history.some((a) => (a as { type: string }).type === "enter_endless");
  const stageName = formatStageLabel(state.stage, enteredEndless);
  const isVictory = state.phase === "victory";
  const statusLine = isVictory
    ? enteredEndless && state.stage >= 4
      ? `【天道飞升】已破 ${stageName} · 四将同心逆天封神！`
      : "【天道飞升】T4 机房渡劫圆满 · 全息对撞封神！"
    : state.ascendedEver
      ? `【止步天劫】已突破 T4 超频 · 止步于 ${stageName}（第 ${state.totalTurn} 幕）`
      : `【渡劫折戟】折戟于 ${stageName}（第 ${state.totalTurn} 幕）`;

  const rankBadge = typeof rank === "number" && rank > 0 ? ` · 今日榜 #${rank}` : "";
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
            const roleTag = idx === 0 ? "本命" : `道友${idx}`;
            const badge = RARITY_TAG[w.rarity] ?? "SR";
            const starStr = (w.starLevel ?? 1) > 1 ? ` ★${w.starLevel}` : "";
            const handle = w.fellow?.username ?? w.author?.username;
            const partners = w.swornPartners ?? w.fellow?.swornPartners ?? [];
            const partnerStr =
              partners.length > 0
                ? ` (结义:${partners.map((p) => `@${p}`).join("/")})`
                : "";
            const skill = w.shortSkill ?? w.fellow?.shortSkill ?? "";
            const handleStr = handle ? ` @${handle}` : "";
            const skillStr = skill ? ` · ${skill}` : "";
            return `  [${roleTag}] [${badge} ${w.code}${starStr}] ${w.name}${handleStr}${partnerStr}${skillStr}`;
          })
          .join("\n")
      : "  [单骑独行]";

  const lines: string[] = [
    "```text",
    "╔══════════════════════════════════════════════════════╗",
    "║   VOLT CIRCUIT · 机房渡劫全息对撞战报                 ║",
    "╚══════════════════════════════════════════════════════╝",
    `【本命道友】@${state.user.username} (Lv.${state.user.trustLevel})`,
    `【今日机房】${modeLabel} · ${state.weather.title} (${state.weather.date})`,
    statusLine,
  ];

  if (!isVictory && state.death) {
    const deathTitle = state.death.title || "道心破碎 · 惜败于劫雷对撞";
    const deathEpitaph =
      state.death.epitaph || "机房天劫纵横，终究棋差一着惜败收场。";
    lines.push(`【战败批语】「${deathTitle}」— ${deathEpitaph}`);
  } else if (!isVictory && state.boss) {
    lines.push(
      `【战败批语】折戟于守关判官【${state.boss.name} · ${state.boss.title}】阵前`,
    );
  }

  const hpSuffix = state.duel?.seatA
    ? ` · 终局 ${state.duel.seatA.hp}/${state.duel.seatA.maxHp} 道心`
    : "";

  lines.push(
    `【渡劫声望】${state.reputation.toLocaleString()} 分${rankBadge}${hpSuffix}`,
    `【四将法阵】1本命 + ${Math.max(0, state.wheels.length - 1)}道友：`,
    squadLines,
    `【天机校验】${state.seed} · #${replayHash}`,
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
      displayName: "茶水紫砂仙",
      trustLevel: 1,
      avatarSeed: `pvp:pantry_immortal:${pulse.seed}`,
      avatarUrl: null,
      taunt: "七点道心紫砂壶慢泡枸杞茶，只要不败就能边打边养道心！",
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
      displayName: "白嫖屯鼠王",
      trustLevel: 2,
      avatarSeed: `pvp:wool_master:${pulse.seed}`,
      avatarUrl: null,
      taunt: "传家宝防抖机柜已锁好，当心你的主力道友被我雷达锁休两幕！",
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
      displayName: "三百楼瓜王",
      trustLevel: 3,
      avatarSeed: `pvp:melon_lord:${pulse.seed}`,
      avatarUrl: null,
      taunt: "前排吃瓜滚雷入池，敢赢我这幕就三百楼挂人反震你两点道心！",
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
      displayName: "凌晨修仙王",
      trustLevel: 3,
      avatarSeed: `pvp:vibe_king:${pulse.seed}`,
      avatarUrl: null,
      taunt: "四狂同宗连携配凌晨冰美式，半数道心超频一幕轰穿你！",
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
      displayName: "沙盒铁面卫",
      trustLevel: 4,
      avatarSeed: `pvp:neo_bot:${pulse.seed}`,
      avatarUrl: null,
      taunt: "全绿护盾卸力配喂饭升星，你的出招过得了审稿机房吗？",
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
      displayName: "始皇擂台主",
      trustLevel: 4,
      avatarSeed: `pvp:linuxdo_champion:${pulse.seed}`,
      avatarUrl: null,
      taunt: "坐镇机房总擂！始皇锁元护体配蜂群超频，接得住翻倍天劫吗？",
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
    displayName: "珠峰守擂仙",
    trustLevel: 4,
    tauntTpl: "暗号 #{code} 对上了！山顶雷急，当心道统被我一记切流克制！",
  },
  {
    username: "packet_sniffer",
    displayName: "抓包剑客",
    trustLevel: 3,
    tauntTpl: "欢迎闯入 #{code} 机房，你哪位道友正在休息已被我算得明明白白！",
  },
  {
    username: "kernel_hacker",
    displayName: "内核摆渡人",
    trustLevel: 4,
    tauntTpl: "#{code} 房规矩很简单：四槽电路排好序，引雷收功手底下见真章！",
  },
  {
    username: "midnight_merger",
    displayName: "半夜合码王",
    trustLevel: 3,
    tauntTpl: "刚在 #{code} 房蓄满冰美式劫雷，下一幕翻倍梭哈请接好！",
  },
  {
    username: "cache_wizard",
    displayName: "缓存炼金师",
    trustLevel: 3,
    tauntTpl: "#{code} 擂台已锁定，小心我的羊毛雷达让你的道友多歇一幕！",
  },
  {
    username: "edge_keeper",
    displayName: "边缘守夜人",
    trustLevel: 2,
    tauntTpl: "收到 #{code} 约战帖！始皇镇楼金身已就位，放马过来！",
  },
  {
    username: "regex_monk",
    displayName: "正则扫地僧",
    trustLevel: 3,
    tauntTpl: "三百楼对线王镇守 #{code} 房，看看谁的道心更扛造！",
  },
  {
    username: "zero_dep_hero",
    displayName: "单包游侠",
    trustLevel: 4,
    tauntTpl: "暗号 #{code} 验证通过，重锤破僵已上膛，请亮本命！",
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
    displayName: shortDisplayName(persona.displayName, "守擂道友"),
    trustLevel: persona.trustLevel,
    avatarSeed: `room:${cleanCode}:${persona.username}`,
    avatarUrl: null,
    taunt: persona.tauntTpl.replace("{code}", cleanCode),
    wheels: picked,
  };
}
