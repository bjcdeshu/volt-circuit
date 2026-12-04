import type {
  ArchetypeId,
  BuildPillarId,
  CombatCardKind,
  HoloRarity,
  PersonaAccessoryId,
  PersonaFoilTint,
  PlayerTrueCard,
  SynergyTag,
  UserProfile,
  WheelDef,
  WheelEffectResult,
  WheelTriggerContext,
} from "../types.ts";

export interface BuildPillarDef {
  id: BuildPillarId;
  icon: string;
  label: string;
  shortLabel: string;
  color: string;
  guide: string;
}

export const BUILD_PILLARS: readonly BuildPillarDef[] = [
  {
    id: "berserk",
    icon: "狂",
    label: "倍增超频",
    shortLabel: "倍增超频",
    color: "#d8863e",
    guide: "左置倍增·裂变放大：白雷裂变翻倍、红灯并发加码与高频脉冲喷发，摆在左端放大整条法阵！",
  },
  {
    id: "drama",
    icon: "破",
    label: "红温过载",
    shortLabel: "红温过载",
    color: "#d84b3e",
    guide: "踏火逆袭·红灯炼雷：红雷直注雷池、免疫429泄压折半与双红收功暴击，越是红温越能一击斩神！",
  },
  {
    id: "hoarder",
    icon: "奇",
    label: "电容路由",
    shortLabel: "电容路由",
    color: "#7fb2d8",
    guide: "蓄电净流·截雷破阵：小鸡电容吞二喷五、429红雷净白削敌雷池与逆风倍增，调度全场电流！",
  },
  {
    id: "guardian",
    icon: "镇",
    label: "稳压护体",
    shortLabel: "稳压护体",
    color: "#7fd1c1",
    guide: "稳压凝盾·锁元不灭：喂饭开幕白嫖白雷、紫砂过流凝盾与始皇镇灭三红过载，护盾化雷稳渡天劫！",
  },
] as const;

export const BUILD_PILLAR_MAP: Record<BuildPillarId, BuildPillarDef> = {
  berserk: BUILD_PILLARS[0]!,
  drama: BUILD_PILLARS[1]!,
  hoarder: BUILD_PILLARS[2]!,
  guardian: BUILD_PILLARS[3]!,
};

export interface ArchetypeDef {
  id: ArchetypeId;
  pillar: BuildPillarId;
  title: string;
  slotRole: "base" | "mult";
  defaultRarity: HoloRarity;
  maxHp: number;
  tags: SynergyTag[];
  shortSkill: string;
  star2Short: string;
  star3Short: string;
  desc: string;
  heroSkillName: string;
  heroPassiveName: string;
  heroPassiveDesc: string;
  assistSkillName: string;
  assistSkillDesc: string;
  assistShort: string;
  assistCooldown: number;
  signatureCardKind: CombatCardKind;
  defaultAccessory: PersonaAccessoryId;
  evaluate: (ctx: WheelTriggerContext) => WheelEffectResult;
}

const NOOP_EVALUATE = (_ctx: WheelTriggerContext): WheelEffectResult => ({
  triggered: false,
});

export const ARCHETYPE_DEFS: Record<ArchetypeId, ArchetypeDef> = {
  // =========================================================================
  // 1. Berserk Pillar (狂 · 倍增超频 · 宜置左侧放大下游)
  // =========================================================================
  arch_3am_warlord: {
    id: "arch_3am_warlord",
    pillar: "berserk",
    title: "凌晨三点战神",
    slotRole: "mult",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["vibe", "hardcore"],
    shortSkill: "前3白雷裂变+1脉冲",
    star2Short: "前4白雷裂变+1~2",
    star3Short: "全白雷+2·首雷+3",
    desc: "电路元件【超频裂雷】：宜置左槽！每幕前3道经过的白雷裂变+1脉冲（★2前4道白雷生效且前2道+2脉冲；★3整幕白雷+2脉冲且首雷+3）。",
    heroSkillName: "超频裂雷",
    heroPassiveName: "超频裂雷",
    heroPassiveDesc: "每幕前3道白雷经过时1裂2（+1白雷脉冲），放大右侧所有元件。",
    assistSkillName: "燃命裂变",
    assistSkillDesc: "★2前4道白雷裂变（前2道+2）；★3整幕所有白雷+2脉冲且首雷+3。",
    assistShort: "前4白雷裂变+1~2",
    assistCooldown: 0,
    signatureCardKind: "espresso",
    defaultAccessory: "cyber_visor",
    evaluate: NOOP_EVALUATE,
  },
  arch_vibe_allin: {
    id: "arch_vibe_allin",
    pillar: "berserk",
    title: "梭哈并发狂人",
    slotRole: "mult",
    defaultRarity: "legendary",
    maxHp: 12,
    tags: ["vibe"],
    shortSkill: "亮红灯时白雷+1~2",
    star2Short: "亮灯白雷+2~4且凝盾",
    star3Short: "亮灯白雷+3~5凝2盾",
    desc: "电路元件【带病并发】：场上亮起红灯时，经过的白雷获得+1脉冲、双红灯时+2脉冲（★2提升至+2/+4且首触发凝1盾；★3提升至+3/+5且凝2盾）。",
    heroSkillName: "带病并发",
    heroPassiveName: "带病并发",
    heroPassiveDesc: "亮有1/2盏红灯时，白雷流经额外+1/+2脉冲。",
    assistSkillName: "高压飙车",
    assistSkillDesc: "★2亮灯白雷+2/+4脉冲并凝1盾；★3亮灯白雷+3/+5脉冲并凝2盾。",
    assistShort: "亮灯白雷+2~4且凝盾",
    assistCooldown: 0,
    signatureCardKind: "strike",
    defaultAccessory: "overload_halo",
    evaluate: NOOP_EVALUATE,
  },
  arch_wheel_forger: {
    id: "arch_wheel_forger",
    pillar: "berserk",
    title: "手搓轮子哥",
    slotRole: "base",
    defaultRarity: "common",
    maxHp: 12,
    tags: ["opensource", "hardcore"],
    shortSkill: "前2白雷爆发+2/+1",
    star2Short: "前2白+3/+2·首锻2盾",
    star3Short: "前3雷爆发·首锻3盾",
    desc: "电路元件【零依手搓】：每幕前2道经过的白雷爆发+2/+1脉冲（★2前2道白雷+3/+2脉冲且首触发锻2盾；★3前3道劫雷迸发脉冲且首触发锻3盾）。",
    heroSkillName: "零依手搓",
    heroPassiveName: "零依手搓",
    heroPassiveDesc: "每幕前2道经过的白雷爆发+2/+1脉冲，瞬时喂饱下游电容。",
    assistSkillName: "千锤锻雷",
    assistSkillDesc: "★2前2道白雷+3/+2脉冲并锻2护盾；★3前3道劫雷爆发脉冲并锻3护盾。",
    assistShort: "前2白+3/+2·首锻2盾",
    assistCooldown: 0,
    signatureCardKind: "repeater",
    defaultAccessory: "cyber_visor",
    evaluate: NOOP_EVALUATE,
  },
  arch_iced_americano: {
    id: "arch_iced_americano",
    pillar: "berserk",
    title: "续命冰美式",
    slotRole: "base",
    defaultRarity: "common",
    maxHp: 12,
    tags: ["vibe", "moyu"],
    shortSkill: "每过2脉冲喷+1白雷",
    star2Short: "每过2脉冲喷+2白雷",
    star3Short: "每2脉冲喷+3且回1道心",
    desc: "电路元件【浓缩提频】：本幕累计每流经2道脉冲，立即额外喷发+1白雷脉冲（★2每次喷+2；★3每次喷+3且每幕首次触发恢复1点道心）。",
    heroSkillName: "浓缩提频",
    heroPassiveName: "浓缩提频",
    heroPassiveDesc: "本幕累计每流经2道脉冲，额外向右侧喷发+1白雷脉冲。",
    assistSkillName: "双倍浓缩",
    assistSkillDesc: "★2每2脉冲喷+2白雷；★3每2脉冲喷+3白雷且每幕首喷恢复1点道心。",
    assistShort: "每过2脉冲喷+2白雷",
    assistCooldown: 0,
    signatureCardKind: "espresso",
    defaultAccessory: "anc_headphones",
    evaluate: NOOP_EVALUATE,
  },

  // =========================================================================
  // 2. Drama Pillar (破 · 红温过载 · 红灯炼雷与过载冲浪)
  // =========================================================================
  arch_300floor_king: {
    id: "arch_300floor_king",
    pillar: "drama",
    title: "三百楼对线王",
    slotRole: "mult",
    defaultRarity: "legendary",
    maxHp: 12,
    tags: ["hardcore", "vibe"],
    shortSkill: "红雷过阵雷池狂注+3",
    star2Short: "红雷+4雷·过载免折半",
    star3Short: "红雷+5·过载全留再+3",
    desc: "电路元件【挂人引战】：红雷流经时向雷池狂注+3雷（★2红雷+4雷且429过载泄压免于折半；★3红雷+5雷，429过载全额保池并再追加+3雷）。",
    heroSkillName: "挂人引战",
    heroPassiveName: "挂人引战",
    heroPassiveDesc: "红雷流经时直接向雷池狂注+3劫雷。",
    assistSkillName: "置顶处刑",
    assistSkillDesc: "★2红雷+4雷且免疫429过载折半；★3红雷+5雷且过载时额外再+3雷。",
    assistShort: "红雷+4雷·过载免折半",
    assistCooldown: 0,
    signatureCardKind: "duel",
    defaultAccessory: "melon_shades",
    evaluate: NOOP_EVALUATE,
  },
  arch_melon_rep: {
    id: "arch_melon_rep",
    pillar: "drama",
    title: "前排脱水课代",
    slotRole: "base",
    defaultRarity: "common",
    maxHp: 12,
    tags: ["moyu", "opensource"],
    shortSkill: "敌亮红灯或过载我涨雷",
    star2Short: "敌亮灯+2雷凝盾·过载+3",
    star3Short: "敌亮灯+3雷凝盾·过载+4",
    desc: "电路元件【拱火吃瓜】：每当对手点亮1盏红灯我方雷池自动+1、对手429过载再+2（★2敌亮灯+2雷且前2次凝1盾、敌过载+3雷；★3敌亮灯+3雷并凝1盾、敌过载+4雷）。",
    heroSkillName: "拱火吃瓜",
    heroPassiveName: "拱火吃瓜",
    heroPassiveDesc: "每当对手点亮红灯时我方雷池+1，对手触发429过载时我方雷池再+2。",
    assistSkillName: "脱水沸腾",
    assistSkillDesc: "★2敌亮灯+2雷（前2次凝1护盾）、敌过载+3雷；★3敌亮灯+3雷并凝1盾、敌过载+4雷。",
    assistShort: "敌亮灯+2雷凝盾·过载+3",
    assistCooldown: 0,
    signatureCardKind: "melon",
    defaultAccessory: "melon_shades",
    evaluate: NOOP_EVALUATE,
  },
  arch_redlog_alchemist: {
    id: "arch_redlog_alchemist",
    pillar: "drama",
    title: "红温报错炼丹师",
    slotRole: "mult",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["hardcore", "opensource"],
    shortSkill: "每盏红灯令白雷+1脉冲",
    star2Short: "每盏红灯令白雷+2脉冲",
    star3Short: "每盏红灯令白雷+3脉冲",
    desc: "电路元件【红温炼丹】：场上每有1盏已点亮的红灯，使经过的白雷额外迸发+1脉冲（★2每盏红灯令白雷+2脉冲；★3每盏红灯令白雷+3脉冲）。",
    heroSkillName: "红温炼丹",
    heroPassiveName: "红温炼丹",
    heroPassiveDesc: "场上每有1盏已亮红灯，白雷流经时额外+1脉冲。",
    assistSkillName: "熔炉转生",
    assistSkillDesc: "★2每盏红灯令白雷+2脉冲；★3每盏红灯令白雷+3脉冲。",
    assistShort: "每盏红灯令白雷+2脉冲",
    assistCooldown: 0,
    signatureCardKind: "storm429",
    defaultAccessory: "overload_halo",
    evaluate: NOOP_EVALUATE,
  },
  arch_edge_walker: {
    id: "arch_edge_walker",
    pillar: "drama",
    title: "封号边缘试探者",
    slotRole: "base",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["vibe", "baipiao"],
    shortSkill: "双红灯收功雷池暴涨+3",
    star2Short: "双红灯收功雷池暴涨+5",
    star3Short: "双红收功+7雷并凝2盾",
    desc: "电路元件【刀尖收功】：顶着2盏红灯主动收功时雷池暴涨+3雷，1盏红灯收功亦+1雷（★2双红+5/单红+2；★3双红+7雷并凝2点护盾）。",
    heroSkillName: "刀尖收功",
    heroPassiveName: "刀尖收功",
    heroPassiveDesc: "顶着2盏红灯主动收功时雷池暴涨+3雷（1盏红灯收功+1雷）。",
    assistSkillName: "绝境踏浪",
    assistSkillDesc: "★2双红灯收功+5雷；★3双红灯收功+7雷并凝结2点护盾。",
    assistShort: "双红灯收功雷池暴涨+5",
    assistCooldown: 0,
    signatureCardKind: "duel",
    defaultAccessory: "cyber_visor",
    evaluate: NOOP_EVALUATE,
  },

  // =========================================================================
  // 3. Hoarder Pillar (奇 · 电容路由 · 蓄电放大与红雷净流)
  // =========================================================================
  arch_wool_radar: {
    id: "arch_wool_radar",
    pillar: "hoarder",
    title: "羊毛雷达站长",
    slotRole: "base",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["baipiao", "vibe"],
    shortSkill: "白雷+1·逆风翻倍+2",
    star2Short: "白雷+1~2·逆风+3",
    star3Short: "白雷+2·逆风+4削敌1",
    desc: "电路元件【顺手薅雷】：每幕前3次白雷流经+1脉冲，道心低于对手、红灯更多或雷池低于对手时翻倍至+2脉冲（★2前4次生效，顺风首2次+2、逆风+3；★3前6次常驻+2、逆风+4且首2次削敌1雷）。",
    heroSkillName: "顺手薅雷",
    heroPassiveName: "顺手薅雷",
    heroPassiveDesc: "白雷经过+1脉冲；道心、红灯或雷池处于逆风时翻倍为+2脉冲。",
    assistSkillName: "满载搜刮",
    assistSkillDesc: "★2顺风首2次+2、逆风+3脉冲；★3常驻白雷+2脉冲，逆风+4脉冲且首2次削敌雷池1雷。",
    assistShort: "白雷+1~2·逆风+3",
    assistCooldown: 0,
    signatureCardKind: "steal",
    defaultAccessory: "cyber_visor",
    evaluate: NOOP_EVALUATE,
  },
  arch_relay_bodhisattva: {
    id: "arch_relay_bodhisattva",
    pillar: "hoarder",
    title: "公益反代菩萨",
    slotRole: "base",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["baipiao", "opensource"],
    shortSkill: "红雷仍产2雷并凝1盾",
    star2Short: "红雷产3雷并凝1护盾",
    star3Short: "首红化2白·余红3雷1盾",
    desc: "电路元件【反代容灾】：红雷流经时仍向雷池注入2雷并凝1护盾（★2红雷注3雷并凝1护盾；★3每幕首道红雷净化为2白脉冲，其余红雷注3雷凝1盾）。",
    heroSkillName: "反代容灾",
    heroPassiveName: "反代容灾",
    heroPassiveDesc: "红雷经过时照常产出2点雷池输出，并凝结1点护盾。",
    assistSkillName: "多路容灾",
    assistSkillDesc: "★2红雷产3雷凝1盾；★3每幕首道红雷直接净化为2道白雷脉冲。",
    assistShort: "红雷产3雷并凝1护盾",
    assistCooldown: 0,
    signatureCardKind: "melon",
    defaultAccessory: "overload_halo",
    evaluate: NOOP_EVALUATE,
  },
  arch_heirloom_vps: {
    id: "arch_heirloom_vps",
    pillar: "hoarder",
    title: "传家宝小鸡主",
    slotRole: "mult",
    defaultRarity: "common",
    maxHp: 12,
    tags: ["baipiao", "moyu"],
    shortSkill: "吞2蓄电·第3雷喷5白",
    star2Short: "第3雷喷6白·余电跨幕",
    star3Short: "第3雷喷8白·余电跨幕",
    desc: "电路元件【小鸡电容】：吞下前2道流经白雷脉冲蓄电，第3道脉冲抵达时一次性喷发5道白雷冲刷右侧槽位！（★2喷6道且余电跨幕保留；★3喷8道且余电跨幕保留）。",
    heroSkillName: "小鸡电容",
    heroPassiveName: "小鸡电容",
    heroPassiveDesc: "吞下2道白雷脉冲蓄电，第3道脉冲抵达时爆发喷出5道白雷冲刷右侧。",
    assistSkillName: "铁桶电容",
    assistSkillDesc: "★2满电喷发6道白雷且余电跨幕保留；★3满电喷发8道白雷且余电跨幕保留。",
    assistShort: "第3雷喷6白·余电跨幕",
    assistCooldown: 0,
    signatureCardKind: "vps_shield",
    defaultAccessory: "anc_headphones",
    evaluate: NOOP_EVALUATE,
  },
  arch_429_router: {
    id: "arch_429_router",
    pillar: "hoarder",
    title: "429 切流快手",
    slotRole: "mult",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["baipiao", "hardcore"],
    shortSkill: "首红净白并削敌1雷",
    star2Short: "首红净白并削敌2雷",
    star3Short: "前2红化2白各削敌2雷",
    desc: "电路元件【秒切净流】：宜置最左！每幕首道红雷净化为纯白雷（0红灯，红雷退避回云）并削减对手雷池1雷（★2削敌提升至2雷；★3前2道红雷化2白脉冲各削敌2雷）。",
    heroSkillName: "秒切净流",
    heroPassiveName: "秒切净流",
    heroPassiveDesc: "每幕首道红雷净化为纯白雷（不亮红灯），并削减对手雷池1雷。",
    assistSkillName: "秒切主干",
    assistSkillDesc: "★2首红净白并削敌2雷；★3每幕前2道红雷化2道白脉冲并各削敌2雷。",
    assistShort: "首红净白并削敌2雷",
    assistCooldown: 0,
    signatureCardKind: "unplug",
    defaultAccessory: "overload_halo",
    evaluate: NOOP_EVALUATE,
  },

  // =========================================================================
  // 4. Guardian Pillar (镇 · 稳压护体 · 开幕供能与护盾化雷)
  // =========================================================================
  arch_qin_warden: {
    id: "arch_qin_warden",
    pillar: "guardian",
    title: "始皇镇楼真君",
    slotRole: "mult",
    defaultRarity: "legendary",
    maxHp: 12,
    tags: ["moyu", "opensource"],
    shortSkill: "抵消过载反2雷·锁1道心",
    star2Short: "灭2灯反3雷·锁元凝2盾",
    star3Short: "每幕挡过载反4雷·锁元",
    desc: "电路元件【始皇稳压】：整局1次抵消第3红灯过载（灭1灯并反注+2雷），且每局1次承受致命齐射锁住1点道心（★2灭2灯反+3雷、锁元跨幕凝2盾；★3每幕可挡1次过载灭2灯反+4雷、锁元跨幕凝2盾）。",
    heroSkillName: "始皇稳压",
    heroPassiveName: "始皇稳压",
    heroPassiveDesc: "抵消第3盏红灯过载并反注+2雷；致命齐射时锁住1点道心不灭。",
    assistSkillName: "金人镇世",
    assistSkillDesc: "★2挡过载灭2灯反+3雷且锁元跨幕凝2盾；★3每幕均可挡1次过载灭2灯反+4雷且锁元凝2盾。",
    assistShort: "灭2灯反3雷·锁元凝2盾",
    assistCooldown: 0,
    signatureCardKind: "qin_ward",
    defaultAccessory: "qin_crown",
    evaluate: NOOP_EVALUATE,
  },
  arch_pantry_immortal: {
    id: "arch_pantry_immortal",
    pillar: "guardian",
    title: "茶水间紫砂仙",
    slotRole: "base",
    defaultRarity: "common",
    maxHp: 14,
    tags: ["moyu"],
    shortSkill: "14道心·每2脉冲凝1盾",
    star2Short: "14道心·每2脉冲凝2盾",
    star3Short: "每1脉冲凝1盾·盾跨幕",
    desc: "电路元件【紫砂凝盾】：本命享14点道心上限；宜置倍增器右侧，累计每流经2道脉冲凝结1点护盾，单幕至多2盾（★2每2脉冲凝2盾、至多4盾；★3每1脉冲凝1盾、至多5盾且未破护盾跨幕保留）。",
    heroSkillName: "紫砂凝盾",
    heroPassiveName: "紫砂凝盾",
    heroPassiveDesc: "坐镇享14点道心上限；累计每流经2道脉冲凝结1点护盾（单幕至多2盾）。",
    assistSkillName: "陈壶甘露",
    assistSkillDesc: "★2每2道脉冲凝2护盾（至多4盾）；★3每1道脉冲即凝1护盾（至多5盾）且护盾跨幕保留。",
    assistShort: "14道心·每2脉冲凝2盾",
    assistCooldown: 0,
    signatureCardKind: "peach",
    defaultAccessory: "yixing_teapot",
    evaluate: NOOP_EVALUATE,
  },
  arch_spoonfeed_guru: {
    id: "arch_spoonfeed_guru",
    pillar: "guardian",
    title: "喂饭流大善人",
    slotRole: "base",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["opensource", "moyu"],
    shortSkill: "开幕注1白雷冲刷右侧",
    star2Short: "开幕注2白雷冲刷右侧",
    star3Short: "开幕注3白雷冲刷右侧",
    desc: "电路元件【开幕喂饭】：宜置最左！每幕开场自动发出1道免费纯白雷冲刷右侧全部槽位，且首抽白雷+1脉冲（★2开场连发2道免费白雷；★3开场连发3道免费白雷）。",
    heroSkillName: "开幕喂饭",
    heroPassiveName: "开幕喂饭",
    heroPassiveDesc: "每幕开场自动注入1道免费白雷冲刷右侧全部槽位，首抽白雷+1脉冲。",
    assistSkillName: "图文包会",
    assistSkillDesc: "★2每幕开场自动连发2道免费白雷；★3每幕开场自动连发3道免费白雷。",
    assistShort: "开幕注2白雷冲刷右侧",
    assistCooldown: 0,
    signatureCardKind: "peach",
    defaultAccessory: "anc_headphones",
    evaluate: NOOP_EVALUATE,
  },
  arch_sandbox_pass: {
    id: "arch_sandbox_pass",
    pillar: "guardian",
    title: "沙盒通关文牒",
    slotRole: "mult",
    defaultRarity: "legendary",
    maxHp: 12,
    tags: ["hardcore", "opensource"],
    shortSkill: "开幕+2盾·收功盾转雷",
    star2Short: "开幕+2盾·化雷上限+4",
    star3Short: "开幕+4盾·化雷上限+6",
    desc: "电路元件【绿盾化雷】：每幕开场获得2点护盾，主动收功时折算护盾层数追加雷池输出（★1上限+3，★2上限+4，★3开场+4护盾且化雷上限+6）。",
    heroSkillName: "绿盾化雷",
    heroPassiveName: "绿盾化雷",
    heroPassiveDesc: "每幕开场+2护盾；主动收功时将护盾层数转化为雷池输出（上限+3）。",
    assistSkillName: "零红放行",
    assistSkillDesc: "★2收功化雷上限提升至+4；★3开场+4护盾且收功化雷上限+6。",
    assistShort: "开幕+2盾·化雷上限+4",
    assistCooldown: 0,
    signatureCardKind: "qin_ward",
    defaultAccessory: "qin_crown",
    evaluate: NOOP_EVALUATE,
  },
};

export const ARCHETYPE_LIST: readonly ArchetypeDef[] = Object.values(ARCHETYPE_DEFS);

export function isValidArchetypeId(value: unknown): value is ArchetypeId {
  return typeof value === "string" && value in ARCHETYPE_DEFS;
}

// ============================================================================
// Elden-Ring Style Two-Part Volt Circuit Meme Phrase Builder
// ============================================================================

export const MEME_OPENERS: readonly string[] = [
  "先谢始皇再拆包，",
  "只要我不看报错，",
  "凌晨三点冰美式，",
  "嘴上说着下次一定，",
  "年付七刀传三代，",
  "前排兜售热瓜子，",
  "代码能跑就别动，",
  "提示词往里一甩，",
  "带薪泡满枸杞茶，",
  "反代池子刚搭好，",
  "喂饭教程抄一半，",
  "五路终端齐开火，",
  "羊毛雷达刚扫过，",
  "评论区刚盖百楼，",
  "零依赖手搓到底，",
  "小而美声明一挂，",
  "摸鱼滑到神仙帖，",
  "小鸡电容刚蓄满，",
  "趁着机房风平浪静，",
  "全息真卡往桌上一拍，",
] as const;

export const MEME_CLOSERS: readonly string[] = [
  "线上千万别乱碰！",
  "反手就是一个PR！",
  "算力风暴糊你脸！",
  "在茶水间深藏功与名。",
  "切流比谁都利索！",
  "这波优势在我！",
  "人走小鸡都还在！",
  "直接约架三百楼！",
  "始皇滤波挡万劫！",
  "一觉睡醒全绿收功！",
  "羊毛薅秃绝不空手！",
  "重构留给明天的自己！",
  "双红收功拉满劫雷！",
  "同行看了直呼内行！",
  "当场渡劫直冲T4超频！",
  "发际线依然稳如泰山。",
  "一行正则镇住全场！",
  "一记齐射轰碎道心！",
  "四槽串联引落万钧雷！",
  "谁赞成，谁反对？",
] as const;

export function composeMemeQuote(openerIdx: number, closerIdx: number): string {
  const safeOpener =
    ((Math.trunc(Number.isFinite(openerIdx) ? openerIdx : 0) %
      MEME_OPENERS.length) +
      MEME_OPENERS.length) %
    MEME_OPENERS.length;
  const safeCloser =
    ((Math.trunc(Number.isFinite(closerIdx) ? closerIdx : 0) %
      MEME_CLOSERS.length) +
      MEME_CLOSERS.length) %
    MEME_CLOSERS.length;
  return `${MEME_OPENERS[safeOpener]}${MEME_CLOSERS[safeCloser]}`.slice(0, 36);
}

// ============================================================================
// Persona Cosmetics (2.5D Meme Accessories & Holo Foil Tints)
// ============================================================================

export interface PersonaAccessoryDef {
  id: PersonaAccessoryId;
  icon: string;
  label: string;
}

export const PERSONA_ACCESSORIES: readonly PersonaAccessoryDef[] = [
  { id: "qin_crown", icon: "冕", label: "始皇冕旒冠" },
  { id: "cyber_visor", icon: "镜", label: "全息赛博镜" },
  { id: "anc_headphones", icon: "聆", label: "降噪大耳罩" },
  { id: "yixing_teapot", icon: "壶", label: "茶水紫砂壶" },
  { id: "melon_shades", icon: "瓜", label: "前排吃瓜镜" },
  { id: "overload_halo", icon: "雷", label: "429警报环" },
] as const;

export interface PersonaFoilDef {
  id: PersonaFoilTint;
  label: string;
  hex: string;
}

export const PERSONA_FOILS: readonly PersonaFoilDef[] = [
  { id: "gold", label: "始皇黑金", hex: "#c9a45c" },
  { id: "cyan", label: "极客冰青", hex: "#7fb2d8" },
  { id: "violet", label: "赤炎熔金", hex: "#d8863e" },
  { id: "emerald", label: "青玉光刻", hex: "#7fd1c1" },
] as const;

export function isValidAccessoryId(value: unknown): value is PersonaAccessoryId {
  return (
    typeof value === "string" &&
    PERSONA_ACCESSORIES.some((acc) => acc.id === value)
  );
}

export function isValidFoilTint(value: unknown): value is PersonaFoilTint {
  return (
    typeof value === "string" &&
    PERSONA_FOILS.some((foil) => foil.id === value)
  );
}

// ============================================================================
// Canonical Player True-Card Builder & Archetype-Bound Wheel Rehydrator
// ============================================================================

function hashString32(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shortCardName(raw: string, fallback: string): string {
  const clean = (raw || "")
    .trim()
    .replace(/^@+/, "")
    .replace(/^(?:TLv|Lv)\.?\s*\d+\s*[·\-_:\s]*/i, "")
    .trim();
  if (!clean) return fallback;
  return clean.slice(0, 10);
}

export function inferFallbackArchetypeByTag(tag: SynergyTag): ArchetypeId {
  switch (tag) {
    case "vibe":
      return "arch_3am_warlord";
    case "opensource":
      return "arch_spoonfeed_guru";
    case "baipiao":
      return "arch_wool_radar";
    case "moyu":
      return "arch_pantry_immortal";
    case "hardcore":
      return "arch_sandbox_pass";
  }
}

export function resolveWheelArchetypeId(wheel?: WheelDef | null): ArchetypeId {
  if (!wheel) return "arch_3am_warlord";
  const raw = wheel.archetypeId ?? wheel.fellow?.archetypeId;
  if (isValidArchetypeId(raw)) return raw;
  return inferFallbackArchetypeByTag(wheel.tags[0] ?? "vibe");
}

export function buildDefaultPlayerTrueCard(user: UserProfile): PlayerTrueCard {
  const username = (user.username || "guest_lao").trim();
  const h = hashString32(`v6-true:${user.id}:${username}`);
  const arch = ARCHETYPE_LIST[h % ARCHETYPE_LIST.length]!;
  const foil = PERSONA_FOILS[(h >>> 4) % PERSONA_FOILS.length]!;
  const openerIdx = (h >>> 7) % MEME_OPENERS.length;
  const closerIdx = (h >>> 12) % MEME_CLOSERS.length;

  const rarity: HoloRarity =
    user.trustLevel >= 4
      ? "legendary"
      : user.trustLevel === 3
        ? "phantom"
        : "rare";

  const serialTwo = String((h % 99) + 1).padStart(2, "0");
  const serialNo = `#08${serialTwo}`;
  const displayName = shortCardName(user.name || username, arch.title);
  const quote = composeMemeQuote(openerIdx, closerIdx);
  const assistCount = Math.max(1, (user.trustLevel + 1) * 3 + (h % 9));

  return {
    id: `${username}-${arch.id}-${serialTwo}`,
    username,
    displayName,
    trustLevel: Math.max(0, Math.min(4, Math.trunc(user.trustLevel))),
    avatarUrl: user.avatarUrl,
    avatarSeed: `true:${username}:${arch.id}`,
    rarity,
    tag: arch.tags[0] ?? "vibe",
    shortSkill: arch.shortSkill,
    quote,
    serialNo,
    castAt: "2026-11-15",
    archetypeId: arch.id,
    pillar: arch.pillar,
    accessoryId: arch.defaultAccessory,
    foilTint: foil.id,
    openerIdx,
    closerIdx,
    swornPartners: [],
    assistCount,
  };
}

export function buildWheelFromTrueCard(card: PlayerTrueCard): WheelDef {
  const archetypeId: ArchetypeId = isValidArchetypeId(card.archetypeId)
    ? card.archetypeId
    : inferFallbackArchetypeByTag(card.tag || "vibe");
  const arch = ARCHETYPE_DEFS[archetypeId];
  const accessoryId: PersonaAccessoryId = isValidAccessoryId(card.accessoryId)
    ? card.accessoryId
    : arch.defaultAccessory;
  const foilTint: PersonaFoilTint | undefined = isValidFoilTint(card.foilTint)
    ? card.foilTint
    : undefined;

  const username = (card.username || "community_lao").trim().slice(0, 32);
  const name = shortCardName(card.displayName || username, arch.title);
  const code = (card.serialNo || "#0801").slice(0, 10);
  const quote =
    card.openerIdx !== undefined && card.closerIdx !== undefined
      ? composeMemeQuote(card.openerIdx, card.closerIdx)
      : (card.quote || composeMemeQuote(0, 5)).slice(0, 36);
  const swornPartners = Array.isArray(card.swornPartners)
    ? card.swornPartners.slice(0, 2)
    : [];
  const assistCount =
    typeof card.assistCount === "number" && Number.isFinite(card.assistCount)
      ? Math.max(0, Math.trunc(card.assistCount))
      : 0;
  const wheelId = card.id.startsWith("true") ? card.id : `true-card-${card.id}`;

  return {
    id: wheelId,
    name,
    code,
    rarity: card.rarity || "rare",
    starLevel: 1,
    tags: [...arch.tags],
    desc: `@${username} ·【${arch.title}】真身法牌：${arch.desc}`,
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
      trustLevel: Math.max(0, Math.min(4, Math.trunc(card.trustLevel ?? 2))),
      serialNo: code,
      avatarSeed: card.avatarSeed || `true:${username}:${arch.id}`,
      avatarUrl: card.avatarUrl ?? null,
      shortSkill: arch.shortSkill,
      quote,
      isPlayerCast: true,
      notifyOptIn: false,
      archetypeId: arch.id,
      pillar: arch.pillar,
      accessoryId,
      ...(foilTint ? { foilTint } : {}),
      ...(swornPartners.length > 0 ? { swornPartners } : {}),
      assistCount,
    },
    author: {
      username,
      trustLevel: Math.max(0, Math.min(4, Math.trunc(card.trustLevel ?? 2))),
      initials: name.slice(0, 2).toUpperCase() || "佬",
      notifyOptIn: false,
    },
    evaluate: arch.evaluate,
  };
}
