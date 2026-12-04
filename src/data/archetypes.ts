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
    icon: "FURY",
    label: "FURY",
    shortLabel: "FURY",
    color: "#d8863e",
    guide: "Mount on the left to split White Bolts, amplify pulses, and push the whole circuit past spec.",
  },
  {
    id: "drama",
    icon: "BREAKER",
    label: "BREAKER",
    shortLabel: "BREAKER",
    color: "#d84b3e",
    guide: "Turn Alert Lamps into firepower. Feed Red Bolts into the pool, ride out 429 Overload, and Bank hard at two lamps.",
  },
  {
    id: "hoarder",
    icon: "SURGE",
    label: "SURGE",
    shortLabel: "SURGE",
    color: "#7fb2d8",
    guide: "Store and release pulses, reroute Red Bolts, and boost your output when you fall behind.",
  },
  {
    id: "guardian",
    icon: "AEGIS",
    label: "AEGIS",
    shortLabel: "AEGIS",
    color: "#7fd1c1",
    guide: "Prime the circuit with White Bolts, build shields from pulses, and turn that protection into firepower.",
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
    title: "3AM Warlord",
    slotRole: "mult",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["vibe", "hardcore"],
    shortSkill: "First 3 White: +1",
    star2Short: "First 4 White: +1–2",
    star3Short: "White +2 · First +3",
    desc: "Bolt Splitter. Best on the left. The first 3 White Bolts each round gain +1 pulse. ★2 affects the first 4, with +2 on the first 2. ★3 gives all White Bolts +2, with +3 on the first.",
    heroSkillName: "Bolt Splitter",
    heroPassiveName: "Bolt Splitter",
    heroPassiveDesc: "The first 3 White Bolts each round split into 2 pulses and power every slot downstream.",
    assistSkillName: "Hot Fission",
    assistSkillDesc: "★2 boosts the first 4 White Bolts, with +2 on the first 2. ★3 gives every White Bolt +2 pulses, with +3 on the first.",
    assistShort: "First 4 White: +1–2",
    assistCooldown: 0,
    signatureCardKind: "espresso",
    defaultAccessory: "cyber_visor",
    evaluate: NOOP_EVALUATE,
  },
  arch_vibe_allin: {
    id: "arch_vibe_allin",
    pillar: "berserk",
    title: "Thread Berserker",
    slotRole: "mult",
    defaultRarity: "legendary",
    maxHp: 12,
    tags: ["vibe"],
    shortSkill: "White +1–2 at lamps",
    star2Short: "White +2–4 · Shield",
    star3Short: "White +3–5 · 2 Shield",
    desc: "Hot Threads. White Bolts gain +1/+2 pulses at 1/2 Alert Lamps. ★2 raises that to +2/+4 and grants 1 shield on the first trigger. ★3 gives +3/+5 and grants 2 shield.",
    heroSkillName: "Hot Threads",
    heroPassiveName: "Hot Threads",
    heroPassiveDesc: "White Bolts gain +1/+2 pulses at 1/2 Alert Lamps.",
    assistSkillName: "Redline Rush",
    assistSkillDesc: "★2 gives White Bolts +2/+4 pulses at 1/2 lamps and grants 1 shield. ★3 gives +3/+5 and grants 2 shield.",
    assistShort: "White +2–4 · Shield",
    assistCooldown: 0,
    signatureCardKind: "strike",
    defaultAccessory: "overload_halo",
    evaluate: NOOP_EVALUATE,
  },
  arch_wheel_forger: {
    id: "arch_wheel_forger",
    pillar: "berserk",
    title: "Bare Metal Forger",
    slotRole: "base",
    defaultRarity: "common",
    maxHp: 12,
    tags: ["opensource", "hardcore"],
    shortSkill: "First 2 White: +2/+1",
    star2Short: "White +3/+2 · 2 Shield",
    star3Short: "3 Bolt Burst · 3 Shield",
    desc: "Bare Metal Burst. The first 2 White Bolts each round gain +2/+1 pulses. ★2 raises that to +3/+2 and grants 2 shield on the first trigger. ★3 boosts the first 3 bolts and grants 3 shield on the first trigger.",
    heroSkillName: "Bare Metal Burst",
    heroPassiveName: "Bare Metal Burst",
    heroPassiveDesc: "The first 2 White Bolts each round gain +2/+1 pulses. A quick way to fill downstream capacitors.",
    assistSkillName: "Pulse Forge",
    assistSkillDesc: "★2 gives the first 2 White Bolts +3/+2 pulses and grants 2 shield. ★3 boosts the first 3 bolts and grants 3 shield.",
    assistShort: "White +3/+2 · 2 Shield",
    assistCooldown: 0,
    signatureCardKind: "repeater",
    defaultAccessory: "cyber_visor",
    evaluate: NOOP_EVALUATE,
  },
  arch_iced_americano: {
    id: "arch_iced_americano",
    pillar: "berserk",
    title: "Cold Brew Boost",
    slotRole: "base",
    defaultRarity: "common",
    maxHp: 12,
    tags: ["vibe", "moyu"],
    shortSkill: "+1 White per 2 Pulses",
    star2Short: "+2 White per 2 Pulses",
    star3Short: "+3 per 2 Pulses · Heal",
    desc: "Espresso Clock. Every 2 incoming pulses add 1 white pulse. ★2 adds 2. ★3 adds 3 and restores 1 Core on the first trigger each round.",
    heroSkillName: "Espresso Clock",
    heroPassiveName: "Espresso Clock",
    heroPassiveDesc: "Every 2 incoming pulses send 1 extra white pulse downstream.",
    assistSkillName: "Double Shot",
    assistSkillDesc: "★2 adds 2 white pulses per 2 incoming pulses. ★3 adds 3 and restores 1 Core on the first trigger each round.",
    assistShort: "+2 White per 2 Pulses",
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
    title: "Thread King",
    slotRole: "mult",
    defaultRarity: "legendary",
    maxHp: 12,
    tags: ["hardcore", "vibe"],
    shortSkill: "Red Bolt: +3 Pool",
    star2Short: "Red +4 · Keep Pool",
    star3Short: "Red +5 · Overload +3",
    desc: "Flame Thread. Each Red Bolt adds 3 to your pool. ★2 adds 4 and keeps 429 Overload from halving your pool. ★3 adds 5 and gives you 3 more on Overload with the pool intact.",
    heroSkillName: "Flame Thread",
    heroPassiveName: "Flame Thread",
    heroPassiveDesc: "Each Red Bolt adds 3 to your pool.",
    assistSkillName: "Pinned Execution",
    assistSkillDesc: "★2 adds 4 per Red Bolt and keeps your pool intact on 429 Overload. ★3 adds 5 per Red Bolt and 3 more on Overload.",
    assistShort: "Red +4 · Keep Pool",
    assistCooldown: 0,
    signatureCardKind: "duel",
    defaultAccessory: "melon_shades",
    evaluate: NOOP_EVALUATE,
  },
  arch_melon_rep: {
    id: "arch_melon_rep",
    pillar: "drama",
    title: "Feed Watcher",
    slotRole: "base",
    defaultRarity: "common",
    maxHp: 12,
    tags: ["moyu", "opensource"],
    shortSkill: "Rival Lamps Feed Pool",
    star2Short: "Rival Lamp +2 · Shield",
    star3Short: "Rival Lamp +3 · Shield",
    desc: "Feed Frenzy. A rival lamp adds 1 to your pool and rival 429 Overload adds 2. ★2 adds 2 per lamp and 1 shield on the first 2 lamps, plus 3 on Overload. ★3 adds 3 and 1 shield per lamp, plus 4 on Overload.",
    heroSkillName: "Feed Frenzy",
    heroPassiveName: "Feed Frenzy",
    heroPassiveDesc: "Gain 1 in your pool per rival lamp and 2 on rival 429 Overload.",
    assistSkillName: "Boiling Feed",
    assistSkillDesc: "★2 adds 2 per rival lamp, 1 shield on the first 2 lamps, and 3 on rival Overload. ★3 adds 3 and 1 shield per lamp, and 4 on rival Overload.",
    assistShort: "Rival Lamp +2 · Shield",
    assistCooldown: 0,
    signatureCardKind: "melon",
    defaultAccessory: "melon_shades",
    evaluate: NOOP_EVALUATE,
  },
  arch_redlog_alchemist: {
    id: "arch_redlog_alchemist",
    pillar: "drama",
    title: "Redline Alchemist",
    slotRole: "mult",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["hardcore", "opensource"],
    shortSkill: "White +1 per Lamp",
    star2Short: "White +2 per Lamp",
    star3Short: "White +3 per Lamp",
    desc: "Redline Forge. Each lit Alert Lamp gives passing White Bolts +1 pulse. ★2 gives +2 per lamp. ★3 gives +3 per lamp.",
    heroSkillName: "Redline Forge",
    heroPassiveName: "Redline Forge",
    heroPassiveDesc: "White Bolts gain +1 pulse per lit Alert Lamp.",
    assistSkillName: "Furnace Reboot",
    assistSkillDesc: "★2 gives White Bolts +2 pulses per lamp. ★3 gives +3 per lamp.",
    assistShort: "White +2 per Lamp",
    assistCooldown: 0,
    signatureCardKind: "storm429",
    defaultAccessory: "overload_halo",
    evaluate: NOOP_EVALUATE,
  },
  arch_edge_walker: {
    id: "arch_edge_walker",
    pillar: "drama",
    title: "Edge Rider",
    slotRole: "base",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["vibe", "baipiao"],
    shortSkill: "Bank at 2 Lamps: +3",
    star2Short: "Bank at 2 Lamps: +5",
    star3Short: "2 Lamps: +7 · 2 Shield",
    desc: "Razor Bank. Bank at 2 lamps for +3 to the pool, or 1 lamp for +1. ★2 gives +5/+2 at 2/1 lamps. ★3 gives +7 and 2 shield at 2 lamps.",
    heroSkillName: "Razor Bank",
    heroPassiveName: "Razor Bank",
    heroPassiveDesc: "Bank at 2 lamps to add 3 to your pool, or at 1 lamp to add 1.",
    assistSkillName: "Redline Ride",
    assistSkillDesc: "Bank at 2 lamps for +5 at ★2 or +7 and 2 shield at ★3.",
    assistShort: "Bank at 2 Lamps: +5",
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
    title: "Scrap Radar",
    slotRole: "base",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["baipiao", "vibe"],
    shortSkill: "White +1/+2 Behind",
    star2Short: "White +1–2/+3 Behind",
    star3Short: "White +2/+4 · Drain",
    desc: "Pulse Scavenge. The first 3 White Bolts each round gain +1 pulse. Gain +2 instead if you have less Core, more lamps, or a smaller pool. ★2 affects 4 bolts, with +2 on the first 2 or +3 when behind. ★3 affects 6, with +2 or +4 when behind, and drains 1 from the rival pool on the first 2 boosted triggers.",
    heroSkillName: "Pulse Scavenge",
    heroPassiveName: "Pulse Scavenge",
    heroPassiveDesc: "White Bolts gain +1 pulse, or +2 when behind on Core, lamps, or pool.",
    assistSkillName: "Full Scavenge",
    assistSkillDesc: "★2 gives +2 on the first 2 White Bolts or +3 when behind. ★3 gives +2 or +4 when behind and drains 1 from the rival pool on the first 2 boosted triggers.",
    assistShort: "White +1–2/+3 Behind",
    assistCooldown: 0,
    signatureCardKind: "steal",
    defaultAccessory: "cyber_visor",
    evaluate: NOOP_EVALUATE,
  },
  arch_relay_bodhisattva: {
    id: "arch_relay_bodhisattva",
    pillar: "hoarder",
    title: "Relay Saint",
    slotRole: "base",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["baipiao", "opensource"],
    shortSkill: "Red +2 Pool · 1 Shield",
    star2Short: "Red +3 Pool · 1 Shield",
    star3Short: "First Red → 2 White",
    desc: "Relay Failover. Red Bolts add 2 to your pool and grant 1 shield. ★2 adds 3 and 1 shield. ★3 turns the first Red Bolt each round into 2 white pulses and gives 3 pool and 1 shield on later Red Bolts.",
    heroSkillName: "Relay Failover",
    heroPassiveName: "Relay Failover",
    heroPassiveDesc: "Red Bolts add 2 to your pool and grant 1 shield.",
    assistSkillName: "Mesh Failover",
    assistSkillDesc: "★2 adds 3 and 1 shield per Red Bolt. ★3 turns the first Red Bolt each round into 2 white pulses.",
    assistShort: "Red +3 Pool · 1 Shield",
    assistCooldown: 0,
    signatureCardKind: "melon",
    defaultAccessory: "overload_halo",
    evaluate: NOOP_EVALUATE,
  },
  arch_heirloom_vps: {
    id: "arch_heirloom_vps",
    pillar: "hoarder",
    title: "Heirloom Node",
    slotRole: "mult",
    defaultRarity: "common",
    maxHp: 12,
    tags: ["baipiao", "moyu"],
    shortSkill: "3 Pulses → 5 White",
    star2Short: "3 → 6 White · Carry",
    star3Short: "3 → 8 White · Carry",
    desc: "Node Capacitor. Absorb 2 white pulses, then fire 5 downstream on the third. ★2 fires 6 and ★3 fires 8. Both upgrades retain leftover charge between rounds.",
    heroSkillName: "Node Capacitor",
    heroPassiveName: "Node Capacitor",
    heroPassiveDesc: "Absorb 2 white pulses, then fire 5 downstream on the third.",
    assistSkillName: "Armored Capacitor",
    assistSkillDesc: "★2 fires 6 at full charge, ★3 fires 8. Both retain leftover charge between rounds.",
    assistShort: "3 → 6 White · Carry",
    assistCooldown: 0,
    signatureCardKind: "vps_shield",
    defaultAccessory: "anc_headphones",
    evaluate: NOOP_EVALUATE,
  },
  arch_429_router: {
    id: "arch_429_router",
    pillar: "hoarder",
    title: "429 Router",
    slotRole: "mult",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["baipiao", "hardcore"],
    shortSkill: "First Red → White · -1",
    star2Short: "First Red → White · -2",
    star3Short: "2 Reds → 2 White · -2",
    desc: "Clean Switch. Best on the far left. Each round, turn the first Red Bolt white with no lamp, defer the Red Bolt, and drain 1 from the rival pool. ★2 drains 2. ★3 applies to the first 2 Red Bolts, producing 2 white pulses and draining 2 each time.",
    heroSkillName: "Clean Switch",
    heroPassiveName: "Clean Switch",
    heroPassiveDesc: "Turn the first Red Bolt each round into a White Bolt with no lamp and drain 1 from the rival pool.",
    assistSkillName: "Trunk Switch",
    assistSkillDesc: "★2 converts the first Red Bolt and drains 2. ★3 converts the first 2 Red Bolts each round into 2 white pulses apiece and drains 2 each time.",
    assistShort: "First Red → White · -2",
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
    title: "Sovereign Warden",
    slotRole: "mult",
    defaultRarity: "legendary",
    maxHp: 12,
    tags: ["moyu", "opensource"],
    shortSkill: "Block 429 · Core Lock",
    star2Short: "Block 429 · +3 · Shield",
    star3Short: "Block 429 Each Round",
    desc: "Sovereign Regulator. Once per match, block 429 Overload, clear 1 lamp, and add 2 to your pool. Once per match, survive lethal fire at 1 Core. ★2 clears 2 lamps for +3 and carries 2 shield into the next round on Core Lock. ★3 can block once each round for +4.",
    heroSkillName: "Sovereign Regulator",
    heroPassiveName: "Sovereign Regulator",
    heroPassiveDesc: "Block the third-lamp Overload and add 2 to your pool. Survive a lethal volley at 1 Core.",
    assistSkillName: "Gilded Bastion",
    assistSkillDesc: "★2 clears 2 lamps on Overload for +3 and carries 2 shield into the next round on Core Lock. ★3 blocks once per round for +4 and still grants 2 shield on Core Lock.",
    assistShort: "Block 429 · +3 · Shield",
    assistCooldown: 0,
    signatureCardKind: "qin_ward",
    defaultAccessory: "qin_crown",
    evaluate: NOOP_EVALUATE,
  },
  arch_pantry_immortal: {
    id: "arch_pantry_immortal",
    pillar: "guardian",
    title: "Teahouse Sentinel",
    slotRole: "base",
    defaultRarity: "common",
    maxHp: 14,
    tags: ["moyu"],
    shortSkill: "14 Core · 2 Pulses → 1",
    star2Short: "14 Core · 2 Pulses → 2",
    star3Short: "Shield per Pulse · Carry",
    desc: "Clay Shield. Your Signature Core has 14 max Core. Mount downstream from pulse boosters. Gain 1 shield per 2 pulses, up to 2 per round. ★2 gives 2 per 2 pulses, up to 4. ★3 gives 1 per pulse, up to 5, and retains shield between rounds.",
    heroSkillName: "Clay Shield",
    heroPassiveName: "Clay Shield",
    heroPassiveDesc: "Start with 14 max Core as your Signature Core. Gain 1 shield per 2 pulses, up to 2 per round.",
    assistSkillName: "Aged Reserve",
    assistSkillDesc: "★2 grants 2 shield per 2 pulses, up to 4. ★3 grants 1 per pulse, up to 5, and retains shield between rounds.",
    assistShort: "14 Core · 2 Pulses → 2",
    assistCooldown: 0,
    signatureCardKind: "peach",
    defaultAccessory: "yixing_teapot",
    evaluate: NOOP_EVALUATE,
  },
  arch_spoonfeed_guru: {
    id: "arch_spoonfeed_guru",
    pillar: "guardian",
    title: "Boot Mentor",
    slotRole: "base",
    defaultRarity: "rare",
    maxHp: 12,
    tags: ["opensource", "moyu"],
    shortSkill: "Open: 1 White Bolt",
    star2Short: "Open: 2 White Bolts",
    star3Short: "Open: 3 White Bolts",
    desc: "Boot Feed. Best on the far left. Open each round with a free White Bolt through all downstream slots. The first drawn White Bolt gains +1 pulse. ★2 starts with 2 free White Bolts. ★3 starts with 3.",
    heroSkillName: "Boot Feed",
    heroPassiveName: "Boot Feed",
    heroPassiveDesc: "Open each round with a free White Bolt through all downstream slots. The first drawn White Bolt gains +1 pulse.",
    assistSkillName: "Quickstart",
    assistSkillDesc: "Open each round with 2 free White Bolts at ★2 or 3 at ★3.",
    assistShort: "Open: 2 White Bolts",
    assistCooldown: 0,
    signatureCardKind: "peach",
    defaultAccessory: "anc_headphones",
    evaluate: NOOP_EVALUATE,
  },
  arch_sandbox_pass: {
    id: "arch_sandbox_pass",
    pillar: "guardian",
    title: "Sandbox Pass",
    slotRole: "mult",
    defaultRarity: "legendary",
    maxHp: 12,
    tags: ["hardcore", "opensource"],
    shortSkill: "Open +2 Shield · Bank",
    star2Short: "Open +2 Shield · Cap +4",
    star3Short: "Open +4 Shield · Cap +6",
    desc: "Green Discharge. Open each round with 2 shield. When you Bank, add your shield count to the pool, capped at +3 at ★1 and +4 at ★2. ★3 opens with 4 shield and raises the cap to +6.",
    heroSkillName: "Green Discharge",
    heroPassiveName: "Green Discharge",
    heroPassiveDesc: "Open each round with 2 shield. Bank to add your shield count to the pool, up to +3.",
    assistSkillName: "Green Clearance",
    assistSkillDesc: "★2 raises the Bank bonus cap to +4. ★3 opens with 4 shield and raises the cap to +6.",
    assistShort: "Open +2 Shield · Cap +4",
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
  "Thank the Warden, then rip the pack.",
  "The error log can wait.",
  "Cold brew at three in the morning.",
  "I said I would patch it next time.",
  "Seven credits a year. Three generations of uptime.",
  "Front-row seats to the flame war.",
  "The code runs. Hands off.",
  "I threw one prompt at the stack.",
  "Tea break on company time.",
  "The relay mesh just went live.",
  "I made it halfway through the quickstart.",
  "Five terminals just lit up.",
  "Radar sweep complete.",
  "The thread just hit a hundred replies.",
  "Zero dependencies. Bare metal all the way.",
  "The release notes say small and simple.",
  "I found the build on my break.",
  "The node capacitor is full.",
  "All quiet in the server room.",
  "I just slapped my holo on the table.",
] as const;

export const MEME_CLOSERS: readonly string[] = [
  "Keep your hands off prod!",
  "Ship the PR!",
  "Brace for the compute storm!",
  "Back to the break room. Let them wonder.",
  "Nobody switches lanes faster.",
  "I have the edge this round.",
  "The node will outlive us all.",
  "Settle it in the thread!",
  "Phase Filter eats the next spike.",
  "Wake me when the lamps go green.",
  "Sweep every last pulse.",
  "Tomorrow can have the refactor.",
  "Two lamps lit. Bank & Fire!",
  "Even the riggers are impressed.",
  "Next stop, T4 Overclock!",
  "At least my hairline held.",
  "One regex just locked the grid.",
  "One volley cracks the Core.",
  "Four slots wired. Send the storm.",
  "Anyone care to challenge?",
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
  return `${MEME_OPENERS[safeOpener]} ${MEME_CLOSERS[safeCloser]}`;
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
  { id: "qin_crown", icon: "Q", label: "Sovereign Crown" },
  { id: "cyber_visor", icon: "V", label: "Holo Visor" },
  { id: "anc_headphones", icon: "H", label: "Noise-Canceling Cans" },
  { id: "yixing_teapot", icon: "T", label: "Clay Teapot" },
  { id: "melon_shades", icon: "M", label: "Feed Shades" },
  { id: "overload_halo", icon: "4", label: "429 Alert Halo" },
] as const;

export interface PersonaFoilDef {
  id: PersonaFoilTint;
  label: string;
  hex: string;
}

export const PERSONA_FOILS: readonly PersonaFoilDef[] = [
  { id: "gold", label: "Sovereign Gold", hex: "#c9a45c" },
  { id: "cyan", label: "Ice Cyan", hex: "#7fb2d8" },
  { id: "violet", label: "Molten Gold", hex: "#d8863e" },
  { id: "emerald", label: "Jade Etch", hex: "#7fd1c1" },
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
  const name =
    card.displayName === arch.title
      ? arch.title
      : shortCardName(card.displayName || username, arch.title);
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
      initials: name.slice(0, 2).toUpperCase() || "P",
      notifyOptIn: false,
    },
    evaluate: arch.evaluate,
  };
}
