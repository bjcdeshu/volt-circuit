import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ARCHETYPE_DEFS,
  ARCHETYPE_LIST,
  BUILD_PILLARS,
  resolveWheelArchetypeId,
} from "../src/data/archetypes.ts";
import { BASE_WHEELS, TAG_META } from "../src/data/wheels.ts";
import {
  BASE_CLOUD_RECIPES,
  CLOUD_EXHAUST_BONUS,
  MAX_CLASH_ROUNDS,
  MIN_STARTER_SQUAD_SIZE,
  PVP_SYMMETRIC_ANOMALY_IDS,
  applyDraft,
  applyPvECircuitBank,
  applyPvECircuitDraw,
  applyPvECircuitFilter,
  applyPvECircuitReorder,
  armCircuitFilter,
  bankCircuitVolley,
  buildAiClashContext,
  canArmCircuitFilter,
  canBankCircuitVolley,
  canPullCircuitBolt,
  canReorderMatchSlots,
  chooseAiCircuitAction,
  computePillarResonance,
  createCircuitMatch,
  createClashMatch,
  createRun,
  doesPillarCounter,
  drawCircuitBolt,
  ensureMinimumStarterSquad,
  enterEndlessTribulation,
  finishAiCircuitVolley,
  getCloudCounts,
  getCloudRecipeForRound,
  reorderMatchSlots,
  reorderWheels,
  replayRun,
  resolveCircuitVolley,
  stepAiCircuitTurn,
  toPublicClashFighterView,
  upgradeWheelStar,
} from "../src/engine.ts";
import type {
  ArchetypeId,
  BuildPillarId,
  CircuitBoltColor,
  DuelMatchState,
  PvpFighter,
  WheelDef,
} from "../src/types.ts";

const ROOT = resolve(import.meta.dirname, "..");

function makeWheelForArch(
  archId: ArchetypeId,
  starLevel: 1 | 2 | 3 = 1,
  suffix = "t"
): WheelDef {
  const arch = ARCHETYPE_DEFS[archId];
  const shortSkill =
    starLevel === 3
      ? arch.star3Short
      : starLevel === 2
        ? arch.star2Short
        : arch.shortSkill;
  return {
    id: `wheel_${archId}_${suffix}_s${starLevel}`,
    name: arch.title,
    code: arch.id.toUpperCase(),
    rarity: arch.defaultRarity,
    starLevel,
    tags: [...arch.tags],
    desc: arch.desc,
    shortSkill,
    quote: arch.heroPassiveDesc,
    archetypeId: archId,
    pillar: arch.pillar,
    fellow: {
      username: `${archId}_${suffix}`,
      displayName: arch.title,
      trustLevel: starLevel + 1,
      serialNo: `LD-TEST-${suffix.toUpperCase()}`,
      avatarSeed: `${archId}_${suffix}`,
      shortSkill,
      quote: arch.heroPassiveDesc,
      archetypeId: archId,
      pillar: arch.pillar,
    },
    evaluate: () => ({ triggered: false }),
  };
}

function makeFighter(
  id: string,
  archIds: readonly ArchetypeId[],
  starLevel: 1 | 2 | 3 = 1
): PvpFighter {
  const wheels = archIds.map((archId, idx) =>
    makeWheelForArch(archId, starLevel, `${id}_${idx}`)
  );
  return {
    id,
    username: id,
    displayName: `道友_${id}`,
    trustLevel: 3,
    avatarUrl: null,
    avatarSeed: id,
    taunt: "引雷过阵，万流归宗。",
    wheels,
  };
}

function playSimulatedCircuitMatch(
  seed: string,
  fighterA: PvpFighter,
  fighterB: PvpFighter,
  anomalyId: (typeof PVP_SYMMETRIC_ANOMALY_IDS)[number] = "clear_rack"
): DuelMatchState {
  let duel = createCircuitMatch({
    seed,
    seatAFighter: fighterA,
    seatBFighter: fighterB,
    anomalyId,
  });

  for (let roundGuard = 0; roundGuard < 8 && duel.phase === "playing"; roundGuard++) {
    for (let step = 0; step < 36; step++) {
      const aPulling = duel.seatA.roundStatus === "pulling";
      const bPulling = duel.seatB.roundStatus === "pulling";
      if (!aPulling && !bPulling) break;

      // Alternate pull steps fairly by round parity
      if ((duel.roundNumber + step) % 2 === 1) {
        if (aPulling) duel = stepAiCircuitTurn(duel, "a", "veteran");
        if (duel.seatB.roundStatus === "pulling") {
          duel = stepAiCircuitTurn(duel, "b", "veteran");
        }
      } else {
        if (bPulling) duel = stepAiCircuitTurn(duel, "b", "veteran");
        if (duel.seatA.roundStatus === "pulling") {
          duel = stepAiCircuitTurn(duel, "a", "veteran");
        }
      }
    }

    if (duel.seatA.roundStatus === "pulling") {
      duel = finishAiCircuitVolley(duel, "a", "veteran");
    }
    if (duel.seatB.roundStatus === "pulling") {
      duel = finishAiCircuitVolley(duel, "b", "veteran");
    }

    const res = resolveCircuitVolley(duel);
    expect(res.ok).toBe(true);
    duel = res.duel;
  }

  return duel;
}

describe("Static Compliance, Zero Emoji & Unified Terminology Gates", () => {
  const OWNED_FILES = [
    "src/types.ts",
    "src/data/archetypes.ts",
    "src/data/wheels.ts",
    "src/data/live-community.ts",
    "src/clash.ts",
    "src/engine.ts",
    "test/engine.test.ts",
  ] as const;

  const STRICT_EMOJI_RE =
    /\p{Extended_Pictographic}|[\u2600-\u2604\u2607-\u27BF]|\uFE0F/u;

  // Escaped legacy card/HP vocabulary prohibited in v3.0
  const FORBIDDEN_LEGACY_RE = new RegExp(
    [
      "\\u4e09\\u56fd\\u6740",
      "\\u6740",
      "\\u95ea",
      "\\u6843",
      "\\u9152",
      "\\u521a\\u70c8",
      "\\u9057\\u8ba1",
      "\\u9f99\\u80c6",
      "\\u7075\\u7389",
      "\\u6c14\\u8840",
      "\\u9526\\u56ca",
      "\\u624b\\u724c",
      "\\u6478\\u724c",
      "\\u65e0\\u61c8",
    ].join("|"),
    "u"
  );

  test("all 6 Wave 1 owned files contain zero raw OS emojis and zero forbidden legacy terms", () => {
    for (const relPath of OWNED_FILES) {
      const content = readFileSync(resolve(ROOT, relPath), "utf8");
      expect(STRICT_EMOJI_RE.test(content)).toBe(false);
      expect(FORBIDDEN_LEGACY_RE.test(content)).toBe(false);
    }
  });

  test("16 archetypes and 24 base wheels have complete WYSIWYG ★1/★2/★3 circuit descriptions and zero counter-ring text", () => {
    expect(ARCHETYPE_LIST.length).toBe(16);
    expect(BASE_WHEELS.length).toBe(24);

    for (const pillarMeta of BUILD_PILLARS) {
      expect(pillarMeta.guide.includes("克制")).toBe(false);
      expect(STRICT_EMOJI_RE.test(pillarMeta.guide)).toBe(false);
      expect(STRICT_EMOJI_RE.test(pillarMeta.label)).toBe(false);
    }

    for (const tagMeta of Object.values(TAG_META)) {
      expect(STRICT_EMOJI_RE.test(tagMeta.desc)).toBe(false);
    }

    for (const arch of ARCHETYPE_LIST) {
      expect(arch.maxHp).toBe(
        arch.id === "arch_pantry_immortal" ? 14 : 12
      );
      expect(arch.shortSkill.length).toBeGreaterThan(4);
      expect(arch.star2Short.length).toBeGreaterThan(4);
      expect(arch.star3Short.length).toBeGreaterThan(4);
      expect(arch.desc.length).toBeGreaterThan(10);
      expect(arch.desc.includes("克制")).toBe(false);
    }
  });
});

describe("v3.0 Circuit Engine Core Mechanics & Anti-Cheat", () => {
  test("cloud recipes, 4-round structure, resonance bonuses, and abolished counter-ring / rest cooldowns", () => {
    expect(MAX_CLASH_ROUNDS).toBe(4);
    expect(CLOUD_EXHAUST_BONUS).toBe(2);
    expect(BASE_CLOUD_RECIPES).toEqual([
      { round: 1, white: 7, red: 3, bankBonus: 0 },
      { round: 2, white: 8, red: 4, bankBonus: 1 },
      { round: 3, white: 9, red: 5, bankBonus: 2 },
      { round: 4, white: 10, red: 6, bankBonus: 3 },
    ]);

    const pillars: BuildPillarId[] = ["berserk", "hoarder", "guardian", "drama"];
    for (const a of pillars) {
      for (const b of pillars) {
        expect(doesPillarCounter(a, b)).toBe(false);
      }
    }

    const twoSame = computePillarResonance([
      makeWheelForArch("arch_3am_warlord"),
      makeWheelForArch("arch_iced_americano"),
    ]);
    expect(twoSame.bonusMaxHp).toBe(2);
    expect(twoSame.roundStartShield).toBe(0);

    const threeSame = computePillarResonance([
      makeWheelForArch("arch_3am_warlord"),
      makeWheelForArch("arch_iced_americano"),
      makeWheelForArch("arch_wheel_forger"),
    ]);
    expect(threeSame.bonusMaxHp).toBe(2);
    expect(threeSame.roundStartShield).toBe(1);

    const duel = createClashMatch({
      seed: "core-init",
      seatAFighter: makeFighter("a", [
        "arch_3am_warlord",
        "arch_iced_americano",
        "arch_wheel_forger",
      ]),
      seatBFighter: makeFighter("b", [
        "arch_pantry_immortal",
        "arch_wool_radar",
      ]),
    });

    expect(duel.seatA.maxHp).toBe(14); // 12 + 2 resonance
    expect(duel.seatA.shield).toBe(1); // 3-same-pillar roundStartShield
    expect(duel.seatB.maxHp).toBe(14); // Pantry Immortal 14 base HP, no resonance
    expect(getCloudCounts(duel.seatA)).toEqual({
      whiteLeft: 7,
      redLeft: 3,
      totalLeft: 10,
    });
    for (const s of [...duel.seatA.slots, ...duel.seatB.slots]) {
      expect(s.restRemaining).toBe(0);
    }
  });

  test("toPublicClashFighterView and buildAiClashContext NEVER expose cloudDeck order", () => {
    const duel = createClashMatch({
      seed: "anti-cheat-seed",
      seatAFighter: makeFighter("alice", [
        "arch_3am_warlord",
        "arch_heirloom_vps",
        "arch_pantry_immortal",
      ]),
      seatBFighter: makeFighter("bob", [
        "arch_429_router",
        "arch_300floor_king",
        "arch_qin_warden",
      ]),
    });

    const selfView = toPublicClashFighterView(duel.seatA, true);
    const oppView = toPublicClashFighterView(duel.seatA, false);
    const aiCtx = buildAiClashContext(duel, "b");

    expect("cloudDeck" in selfView).toBe(false);
    expect("cloudDeck" in oppView).toBe(false);
    expect(
      ((selfView as unknown) as Record<string, unknown>).cloudDeck
    ).toBeUndefined();
    expect(JSON.stringify(selfView).includes("cloudDeck")).toBe(false);
    expect(JSON.stringify(aiCtx).includes("cloudDeck")).toBe(false);
    expect(selfView.cloudCounts).toEqual({
      whiteLeft: 7,
      redLeft: 3,
      totalLeft: 10,
    });
  });

  test("left-to-right ordered circuit pipeline makes slot order genuinely decisive", () => {
    // Case 1: [战神, 紫砂仙] vs [紫砂仙, 战神] on 1 pure white bolt
    const duelForward = createClashMatch({
      seed: "pos-1",
      seatAFighter: makeFighter("f", [
        "arch_3am_warlord",
        "arch_pantry_immortal",
      ]),
      seatBFighter: makeFighter("r", [
        "arch_pantry_immortal",
        "arch_3am_warlord",
      ]),
    });
    duelForward.seatA.cloudDeck = ["white"];
    duelForward.seatB.cloudDeck = ["white"];

    const resA = drawCircuitBolt(duelForward, "a");
    const resB = drawCircuitBolt(resA.duel, "b");
    expect(resA.pull?.shieldAfter).toBe(1); // 1 -> 2 pulses into 紫砂仙 -> +1 shield
    expect(resB.pull?.shieldAfter).toBe(0); // 1 pulse into 紫砂仙 (1/2) -> 0 shield

    // Case 2: [战神, 冰美式] vs [冰美式, 战神] on 1 pure white bolt
    const duelCoffee = createClashMatch({
      seed: "pos-2",
      seatAFighter: makeFighter("a", [
        "arch_3am_warlord",
        "arch_iced_americano",
      ]),
      seatBFighter: makeFighter("b", [
        "arch_iced_americano",
        "arch_3am_warlord",
      ]),
    });
    duelCoffee.seatA.cloudDeck = ["white", "red"];
    duelCoffee.seatB.cloudDeck = ["white", "red"];

    const cA = drawCircuitBolt(duelCoffee, "a");
    const cB = drawCircuitBolt(cA.duel, "b");
    expect(cA.pull?.boltsIntoPool).toBe(3); // 1 -> 2 -> 3
    expect(cB.pull?.boltsIntoPool).toBe(2); // 1 -> 1 -> 2

    // Case 3: [手搓轮子哥, 传家宝小鸡主] vs [传家宝小鸡主, 手搓轮子哥] on 1 pure white bolt
    const duelCap = createClashMatch({
      seed: "pos-3",
      seatAFighter: makeFighter("a", [
        "arch_wheel_forger",
        "arch_heirloom_vps",
      ]),
      seatBFighter: makeFighter("b", [
        "arch_heirloom_vps",
        "arch_wheel_forger",
      ]),
    });
    duelCap.seatA.cloudDeck = ["white", "white"];
    duelCap.seatB.cloudDeck = ["white", "white"];

    const pA = drawCircuitBolt(duelCap, "a");
    const pB = drawCircuitBolt(pA.duel, "b");
    expect(pA.pull?.boltsIntoPool).toBe(5); // 轮子哥 1->3 pulses fills 小鸡主 (3/3) -> erupts 5!
    expect(pB.pull?.boltsIntoPool).toBe(0); // 小鸡主 absorbs 1 pulse (1/3) -> 0 reaches 轮子哥!
  });

  test("429 overload halves thunderPool with ZERO self-damage,始皇滤波 purifies/doubles once per match, and empty cloud auto-banks +2", () => {
    // 1) Standard 429 Overload: 3 red bolts -> pool halved, 0 self-damage
    let duel = createClashMatch({
      seed: "overload-check",
      seatAFighter: makeFighter("a", ["arch_wheel_forger"]),
      seatBFighter: makeFighter("b", ["arch_pantry_immortal"]),
    });
    duel.seatA.cloudDeck = ["white", "white", "red", "red", "red"];
    const hpBefore = duel.seatA.hp;

    duel = drawCircuitBolt(duel, "a").duel; // +3
    duel = drawCircuitBolt(duel, "a").duel; // +2 => pool = 5
    expect(duel.seatA.thunderPool).toBe(5);
    duel = drawCircuitBolt(duel, "a").duel; // lamp 1
    duel = drawCircuitBolt(duel, "a").duel; // lamp 2
    const ov = drawCircuitBolt(duel, "a"); // lamp 3 -> 429 overload!
    expect(ov.ok).toBe(true);
    expect(ov.pull?.overloaded).toBe(true);
    expect(ov.duel.seatA.roundStatus).toBe("overloaded");
    expect(ov.duel.seatA.thunderPool).toBe(2); // floor(5 / 2) = 2
    expect(ov.duel.seatA.hp).toBe(hpBefore); // ZERO self-damage!
    expect(canPullCircuitBolt(ov.duel, "a")).toBe(false);

    // 2) 始皇滤波 (armCircuitFilter): purifies red -> white with 2 initial pulses, once per match
    let filterDuel = createClashMatch({
      seed: "filter-check",
      seatAFighter: makeFighter("a", ["arch_3am_warlord"]),
      seatBFighter: makeFighter("b", ["arch_pantry_immortal"]),
    });
    filterDuel.seatA.cloudDeck = ["red", "white"];
    expect(canArmCircuitFilter(filterDuel, "a")).toBe(true);
    const armed = armCircuitFilter(filterDuel, "a");
    expect(armed.ok).toBe(true);
    expect(canArmCircuitFilter(armed.duel, "a")).toBe(false); // once per match!

    const filteredPull = drawCircuitBolt(armed.duel, "a");
    expect(filteredPull.pull?.rawColor).toBe("red");
    expect(filteredPull.pull?.effectiveColor).toBe("white");
    expect(filteredPull.pull?.filterUsed).toBe(true);
    expect(filteredPull.duel.seatA.lamps).toBe(0);
    expect(filteredPull.pull?.boltsIntoPool).toBe(3); // 2 initial pulses + 1 from 战神 = 3

    // 3) Empty-cloud auto-bank grants CLOUD_EXHAUST_BONUS (+2)
    const lastPull = drawCircuitBolt(filteredPull.duel, "a");
    expect(lastPull.pull?.cloudExhausted).toBe(true);
    expect(lastPull.duel.seatA.roundStatus).toBe("banked");
    expect(lastPull.duel.seatA.thunderPool).toBe(3 + 2 + CLOUD_EXHAUST_BONUS);
  });

  test("free pre-pull reorderMatchSlots works on every round before pulling, locks after pull 1, and preserves HP & cross-seat pool deltas", () => {
    let duel = createClashMatch({
      seed: "reorder-test",
      seatAFighter: makeFighter("a", [
        "arch_429_router",
        "arch_3am_warlord",
      ]),
      seatBFighter: makeFighter("b", [
        "arch_pantry_immortal",
        "arch_spoonfeed_guru",
      ]),
    });

    // Initially Seat B has 紫砂仙 at slots[0] + 大善人 at slots[1] (14 + 2 guardian resonance = 16 maxHp, 1 free white bolt into pool)
    expect(duel.seatB.maxHp).toBe(16);
    expect(duel.seatB.thunderPool).toBe(1);

    // Seat A pulls a red bolt with 429切流快手 -> shaves Seat B's 1 opening thunder!
    duel.seatA.cloudDeck = ["red", "white"];
    duel = drawCircuitBolt(duel, "a").duel;
    expect(duel.seatB.thunderPool).toBe(0);

    // Seat A has pulled (pullsThisRound === 1) -> cannot reorder until next round!
    expect(canReorderMatchSlots(duel, "a")).toBe(false);
    expect(reorderMatchSlots(duel, "a", [1, 0]).ok).toBe(false);

    // Seat B still has pullsThisRound === 0 -> CAN reorder freely without maxHp jump (stays 16, NOT 14!), and external -1 shave is preserved!
    expect(canReorderMatchSlots(duel, "b")).toBe(true);
    const reorderedB = reorderMatchSlots(duel, "b", [1, 0]);
    expect(reorderedB.ok).toBe(true);
    duel = reorderedB.duel;
    expect(duel.seatB.maxHp).toBe(16); // No maxHp/HP jump!
    expect(duel.seatB.hp).toBe(16);
    expect(duel.seatB.slots[0]?.archetypeId).toBe("arch_spoonfeed_guru");
    expect(duel.seatB.thunderPool).toBe(0); // Opening 1 free bolt - 1 external shave preserved!

    // Finish Round 1 and verify Round 2 allows pre-pull reorder again
    duel = bankCircuitVolley(duel, "a").duel;
    duel = bankCircuitVolley(duel, "b").duel;
    duel = resolveCircuitVolley(duel).duel;
    expect(duel.roundNumber).toBe(2);
    expect(canReorderMatchSlots(duel, "a")).toBe(true);
    expect(reorderMatchSlots(duel, "a", [1, 0]).ok).toBe(true);
  });
});

describe("All 16 Circuit Component Archetypes (★1 / ★2 / ★3)", () => {
  test("429 router, relay bodhisattva ★3, wool radar, and heirloom VPS ★2 cross-round capacitor carry", () => {
    let duel = createClashMatch({
      seed: "hoarder-components",
      seatAFighter: {
        ...makeFighter("a", ["arch_429_router", "arch_heirloom_vps"]),
        wheels: [
          makeWheelForArch("arch_429_router", 1, "r1"),
          makeWheelForArch("arch_heirloom_vps", 2, "vps2"),
        ],
      },
      seatBFighter: {
        ...makeFighter("b", ["arch_relay_bodhisattva", "arch_wool_radar"]),
        wheels: [
          makeWheelForArch("arch_relay_bodhisattva", 3, "rb3"),
          makeWheelForArch("arch_wool_radar", 2, "wr2"),
        ],
      },
    });

    // Seat A pulls red -> 429 purifies to 1 white pulse -> charges VPS★2 capacitor to 1/3, and retry-red stays in cloudDeck!
    duel.seatA.cloudDeck = ["red", "white", "white", "white"];
    const p1 = drawCircuitBolt(duel, "a");
    expect(p1.pull?.effectiveColor).toBe("white");
    expect(p1.duel.seatA.lamps).toBe(0);
    expect(p1.duel.seatA.slots[1]?.capacitorCharge).toBe(1);
    expect(getCloudCounts(p1.duel.seatA).redLeft).toBe(1); // Retry-After preserved!
    duel = p1.duel;

    // Seat B has Relay★3 + Wool Radar★2 (seatB.thunderPool=0 < seatA.thunderPool=1 -> behind!); pull red -> Relay★3 purifies to 2 white pulses + 1 shield -> Radar★2 behind adds +3 -> 5 bolts
    duel.seatB.cloudDeck = ["red", "white"];
    const b1 = drawCircuitBolt(duel, "b");
    expect(b1.pull?.effectiveColor).toBe("white");
    expect(b1.duel.seatB.shield).toBe(1);
    expect(b1.pull?.boltsIntoPool).toBe(5);
    duel = b1.duel;

    // Bank both and advance to Round 2: VPS★2 keeps its 1/3 capacitor charge across rounds!
    duel = bankCircuitVolley(duel, "a").duel;
    duel = bankCircuitVolley(duel, "b").duel;
    duel = resolveCircuitVolley(duel).duel;
    expect(duel.roundNumber).toBe(2);
    expect(duel.seatA.slots[1]?.capacitorCharge).toBe(1);
  });

  test("drama components: 300-floor king ★2/★3 overload immunity, melon rep rival reactions, redlog alchemist & edge walker", () => {
    let duel = createClashMatch({
      seed: "drama-components",
      seatAFighter: {
        ...makeFighter("a", [
          "arch_redlog_alchemist",
          "arch_edge_walker",
          "arch_300floor_king",
        ]),
        wheels: [
          makeWheelForArch("arch_redlog_alchemist", 2, "alch"),
          makeWheelForArch("arch_edge_walker", 2, "edge"),
          makeWheelForArch("arch_300floor_king", 3, "king3"),
        ],
      },
      seatBFighter: {
        ...makeFighter("b", ["arch_melon_rep"]),
        wheels: [makeWheelForArch("arch_melon_rep", 2, "melon2")],
      },
    });

    duel.seatA.cloudDeck = ["red", "red", "white", "red", "white"];
    // Pull 1 (red): King★3 gives +5, Seat B Melon★2 gains +2 on rival red lamp!
    duel = drawCircuitBolt(duel, "a").duel;
    expect(duel.seatA.lamps).toBe(1);
    expect(duel.seatA.thunderPool).toBe(5);
    expect(duel.seatB.thunderPool).toBe(2);

    // Pull 2 (red): lamp 2, King★3 +5 -> 10, Seat B Melon★2 +2 -> 4
    duel = drawCircuitBolt(duel, "a").duel;
    expect(duel.seatA.lamps).toBe(2);
    expect(duel.seatA.thunderPool).toBe(10);
    expect(duel.seatB.thunderPool).toBe(4);

    // Pull 3 (white at 2 lamps): Alchemist★2 adds 2*2=4 pulses (1->5), EdgeWalker adds +1 (5->6) => +6 into pool (16)
    duel = drawCircuitBolt(duel, "a").duel;
    expect(duel.seatA.thunderPool).toBe(16);

    // Check EdgeWalker★2 bank bonus on a clone (+5 at 2 lamps)
    const bankedBranch = bankCircuitVolley(duel, "a").duel;
    expect(bankedBranch.seatA.thunderPool).toBe(16 + 5);

    // Pull 4 (red -> 3rd lamp overload with King★3): King★3 gives +5 AND overload +3 without halving! Melon★2 gets +2 lamp + 3 overload = +5!
    duel = drawCircuitBolt(duel, "a").duel;
    expect(duel.seatA.roundStatus).toBe("overloaded");
    expect(duel.seatA.thunderPool).toBe(16 + 5 + 3);
    expect(duel.seatB.thunderPool).toBe(4 + 2 + 3);
  });

  test("guardian components: qin warden 3rd-lamp cancel & 1-HP volley lock, sandbox pass conversion, pantry ★3 shield carry", () => {
    let duel = createClashMatch({
      seed: "guardian-components",
      seatAFighter: {
        ...makeFighter("a", ["arch_qin_warden", "arch_sandbox_pass"]),
        wheels: [
          makeWheelForArch("arch_qin_warden", 1, "qin1"),
          makeWheelForArch("arch_sandbox_pass", 1, "sb1"),
        ],
      },
      seatBFighter: {
        ...makeFighter("b", ["arch_pantry_immortal"]),
        wheels: [makeWheelForArch("arch_pantry_immortal", 3, "pan3")],
      },
    });

    // Sandbox Pass ★1 grants +2 opening shield; 2-guardian resonance adds 0 shield (needs 3)
    expect(duel.seatA.shield).toBe(2);
    duel.seatA.cloudDeck = ["red", "red", "red", "white"];
    duel = drawCircuitBolt(duel, "a").duel; // lamp 1
    duel = drawCircuitBolt(duel, "a").duel; // lamp 2
    const saved = drawCircuitBolt(duel, "a"); // 3rd red -> Qin Warden cancels overload, lamps=2, +2 shock thunder!
    expect(saved.pull?.qinSavedOverload).toBe(true);
    expect(saved.pull?.overloaded).toBe(false);
    expect(saved.duel.seatA.roundStatus).toBe("pulling");
    expect(saved.duel.seatA.lamps).toBe(2);
    expect(saved.duel.seatA.thunderPool).toBe(2);
    duel = saved.duel;

    // Bank Seat A: Sandbox Pass converts min(3, shield=2) -> +2 thunder, consuming the 2 converted shield
    duel = bankCircuitVolley(duel, "a").duel;
    expect(duel.seatA.thunderPool).toBe(4);
    expect(duel.seatA.shield).toBe(0);

    // Seat B builds Pantry★3 shield and deals massive lethal damage to test Qin Warden 1-HP lock
    duel.seatB.cloudDeck = ["white", "white", "white"];
    duel = drawCircuitBolt(duel, "b").duel;
    duel = drawCircuitBolt(duel, "b").duel;
    duel.seatB.shield = 10;
    duel.seatB.thunderPool = 30; // Lethal vs Seat A!
    duel = bankCircuitVolley(duel, "b").duel;

    const resolved = resolveCircuitVolley(duel);
    expect(resolved.ok).toBe(true);
    expect(resolved.outcome?.qinLockedA).toBe(true);
    expect(resolved.duel.phase).toBe("playing"); // Match continues because Qin locked Seat A at 1 HP!
    expect(resolved.duel.seatA.hp).toBe(1);
    // Pantry ★3 carries remaining unconsumed shield (10 - 4 = 6) into Round 2!
    expect(resolved.duel.seatB.shield).toBe(6);
  });

  test("berserk components & simultaneous Double-KO tiebreaker: vibe allin ★2 lamp surge, iced americano ★3 heal, and higher-volley 1-HP win", () => {
    let duel = createClashMatch({
      seed: "berserk-double-ko",
      seatAFighter: {
        ...makeFighter("a", ["arch_vibe_allin", "arch_iced_americano"]),
        wheels: [
          makeWheelForArch("arch_vibe_allin", 2, "va2"),
          makeWheelForArch("arch_iced_americano", 3, "ia3"),
        ],
      },
      seatBFighter: makeFighter("b", ["arch_3am_warlord"]),
    });

    duel.seatA.hp = 10;
    duel.seatA.cloudDeck = ["red", "white"];
    duel = drawCircuitBolt(duel, "a").duel; // 1 red lamp lit
    const burst = drawCircuitBolt(duel, "a"); // Vibe★2 at 1 lamp: +2 pulses (1->3) + 1 shield; Coffee★3 at 3 pulses: +3 pulses (3->6) + heals 1 HP!
    expect(burst.pull?.boltsIntoPool).toBe(6);
    expect(burst.duel.seatA.shield).toBe(1);
    expect(burst.duel.seatA.hp).toBe(11);
    expect(burst.pull?.star3CutIn?.archetypeTitle).toBe("Cold Brew Boost");
    duel = burst.duel;

    // Force mutual lethal volley where Seat A has higher pool (20 vs 16): higher volley locks 1 HP and wins!
    duel.seatA.thunderPool = 20;
    duel.seatB.thunderPool = 16;
    duel = bankCircuitVolley(duel, "a").duel;
    duel = bankCircuitVolley(duel, "b").duel;
    const ko = resolveCircuitVolley(duel);
    expect(ko.ok).toBe(true);
    expect(ko.duel.phase).toBe("finished");
    expect(ko.duel.winner).toBe("a");
    expect(ko.duel.seatA.hp).toBe(1);
    expect(ko.duel.seatB.hp).toBe(0);
  });

  test("GPT-6.1 #222 regressions: 0-pull reorder never farms HP, never shaves rival pool, and never swallows 始皇滤波", () => {
    // 1) Injured fighter in Round 2 with [喂饭流大善人★2, 续命冰美式★3] + [羊毛雷达★3]: 0-pull repeated swaps cannot farm HP or shave rival pool!
    let duel = createClashMatch({
      seed: "gpt61-reorder-safety",
      seatAFighter: {
        ...makeFighter("a", [
          "arch_spoonfeed_guru",
          "arch_iced_americano",
          "arch_wool_radar",
        ]),
        wheels: [
          makeWheelForArch("arch_spoonfeed_guru", 2, "sg2"),
          makeWheelForArch("arch_iced_americano", 3, "ia3"),
          makeWheelForArch("arch_wool_radar", 3, "wr3"),
        ],
      },
      seatBFighter: makeFighter("b", ["arch_3am_warlord", "arch_wheel_forger"]),
    });

    // Deal 6 damage to Seat A in Round 1 so Seat A enters Round 2 injured (hp = 6 < 12)
    duel.seatA.thunderPool = 0;
    duel.seatB.thunderPool = 6;
    duel = bankCircuitVolley(duel, "a").duel;
    duel = bankCircuitVolley(duel, "b").duel;
    duel = resolveCircuitVolley(duel).duel;
    expect(duel.roundNumber).toBe(2);
    expect(duel.seatA.roundBaseline?.startHp).toBe(6);
    // Opening free 2 bolts triggered Coffee★3 once (+1 HP => 7), and did NOT touch Seat B's reset pool (0)
    expect(duel.seatA.hp).toBe(7);
    expect(duel.seatB.thunderPool).toBe(0);

    // Seat B pulls white bolts to build thunderPool while Seat A is still at 0 pulls
    duel.seatB.cloudDeck = ["white", "white"];
    duel = drawCircuitBolt(duel, "b").duel;
    const rivalPoolBeforeSwaps = duel.seatB.thunderPool;
    expect(rivalPoolBeforeSwaps).toBeGreaterThan(0);

    // Seat A arms 始皇滤波 at 0 pulls, then swaps slots back and forth 8 times!
    const armed = armCircuitFilter(duel, "a");
    expect(armed.ok).toBe(true);
    duel = armed.duel;
    expect(duel.seatA.filterArmed).toBe(true);

    for (let i = 0; i < 8; i++) {
      const order = i % 2 === 0 ? [1, 0, 2] : [1, 2, 0];
      const r = reorderMatchSlots(duel, "a", order);
      expect(r.ok).toBe(true);
      duel = r.duel;
      // Rival pool NEVER shaved by 0-pull reorders!
      expect(duel.seatB.thunderPool).toBe(rivalPoolBeforeSwaps);
      // HP NEVER exceeds startHp + 1 across repeated 0-pull reorders!
      expect(duel.seatA.hp).toBeLessThanOrEqual(7);
      // 始皇滤波 NEVER swallowed by 0-pull reorders!
      expect(duel.seatA.filterArmed).toBe(true);
      expect(duel.seatA.allInUsed).toBe(true);
    }

    // Putting Guru★2 left of Coffee★3 sets hp = startHp(6) + 1 = 7, NEVER 8+!
    const guruIdx = duel.seatA.slots.findIndex(
      (s) => s.archetypeId === "arch_spoonfeed_guru"
    );
    const coffeeIdx = duel.seatA.slots.findIndex(
      (s) => s.archetypeId === "arch_iced_americano"
    );
    const radarIdx = duel.seatA.slots.findIndex(
      (s) => s.archetypeId === "arch_wool_radar"
    );
    duel = reorderMatchSlots(duel, "a", [guruIdx, coffeeIdx, radarIdx]).duel;
    expect(duel.seatA.hp).toBe(7);

    // Putting Coffee★3 to the left of Guru★2 restores exact startHp = 6!
    duel = reorderMatchSlots(duel, "a", [1, 0, 2]).duel;
    expect(duel.seatA.hp).toBe(6);

    // Next pull consumes preserved 始皇滤波 on a red bolt cleanly!
    duel.seatA.cloudDeck = ["red", "white"];
    const p = drawCircuitBolt(duel, "a");
    expect(p.pull?.filterUsed).toBe(true);
    expect(p.pull?.effectiveColor).toBe("white");
    expect(p.duel.seatA.lamps).toBe(0);
  });

  test("GPT-6.1 #222 ★2/★3 WYSIWYG sync: 始皇★2灭2灯+跨幕2盾, 紫砂★2每2脉冲凝2盾, 羊毛雷达★2/★3顺逆风精确脉冲", () => {
    let duel = createClashMatch({
      seed: "gpt61-star-sync",
      seatAFighter: {
        ...makeFighter("a", ["arch_qin_warden", "arch_pantry_immortal"]),
        wheels: [
          makeWheelForArch("arch_qin_warden", 2, "qin2"),
          makeWheelForArch("arch_pantry_immortal", 2, "pan2"),
        ],
      },
      seatBFighter: {
        ...makeFighter("b", ["arch_wool_radar"]),
        wheels: [makeWheelForArch("arch_wool_radar", 2, "radar2")],
      },
    });

    // 1) Qin★2 extinguishes 2 lamps (3 -> 1) and injects +3 thunder
    duel.seatA.cloudDeck = ["red", "red", "red", "white"];
    duel = drawCircuitBolt(duel, "a").duel;
    duel = drawCircuitBolt(duel, "a").duel;
    const saved = drawCircuitBolt(duel, "a");
    expect(saved.pull?.qinSavedOverload).toBe(true);
    expect(saved.duel.seatA.lamps).toBe(1); // 3 - 2 = 1 lamp!
    expect(saved.duel.seatA.thunderPool).toBe(3); // +3 shock thunder!
    duel = saved.duel;

    // 2) Pantry★2 condenses 2 shield per 2 pulses (arm filter -> 2 white pulses -> +2 shield!)
    duel = armCircuitFilter(duel, "a").duel;
    duel = drawCircuitBolt(duel, "a").duel;
    expect(duel.seatA.shield).toBe(2);

    // 3) Wool Radar★2 behind while Seat A is STILL "pulling" (seatB.thunderPool=0 < seatA.thunderPool=5) -> +3 pulses (1+3=4)!
    duel.seatB.cloudDeck = ["white", "white"];
    const rBehind = drawCircuitBolt(duel, "b");
    expect(rBehind.pull?.boltsIntoPool).toBe(4);
    duel = rBehind.duel;

    // 4) Qin★2 lethal volley lock condenses +2 shield AND carries that +2 shield into Round 2!
    duel.seatB.thunderPool = 30;
    duel = bankCircuitVolley(duel, "a").duel;
    duel = bankCircuitVolley(duel, "b").duel;
    const res = resolveCircuitVolley(duel);
    expect(res.outcome?.qinLockedA).toBe(true);
    expect(res.duel.roundNumber).toBe(2);
    expect(res.duel.seatA.hp).toBe(1);
    expect(res.duel.seatA.shield).toBe(2); // Preserved across round transition!
  });

  test("GPT-6.1 #228 P2 ledger regressions: 0-pull swap through 0-pool layout never resurrects shaved thunder, and preserves 脱水课代★2 shield & quota", () => {
    // 1) [小鸡★1, 喂饭★1] -> shaved 1 -> swap [喂饭, 小鸡] -> swap back [小鸡, 喂饭] MUST stay 0!
    let shaveDuel = createClashMatch({
      seed: "gpt61-228-shave-ledger",
      seatAFighter: makeFighter("a", ["arch_429_router"]),
      seatBFighter: makeFighter("b", [
        "arch_heirloom_vps",
        "arch_spoonfeed_guru",
      ]),
    });
    expect(shaveDuel.seatB.thunderPool).toBe(1); // Rightmost Guru★1 puts 1 into pool

    shaveDuel.seatA.cloudDeck = ["red", "white"];
    shaveDuel = drawCircuitBolt(shaveDuel, "a").duel;
    expect(shaveDuel.seatB.thunderPool).toBe(0);
    expect(shaveDuel.seatB.roundBaseline?.openingPoolShaved).toBe(1);

    // Swap to [喂饭★1, 小鸡★1] where openingPool = 0 (absorbed into capacitor 1/3)
    shaveDuel = reorderMatchSlots(shaveDuel, "b", [1, 0]).duel;
    expect(shaveDuel.seatB.thunderPool).toBe(0);
    expect(shaveDuel.seatB.slots[1]?.capacitorCharge).toBe(1);

    // Swap back to [小鸡★1, 喂饭★1]: shaved 1 thunder MUST NOT resurrect!
    shaveDuel = reorderMatchSlots(shaveDuel, "b", [1, 0]).duel;
    expect(shaveDuel.seatB.slots[1]?.archetypeId).toBe("arch_spoonfeed_guru");
    expect(shaveDuel.seatB.thunderPool).toBe(0);

    // 2) Rival lights red lamp before Seat B's first pull -> 脱水课代★2 gains +2 thunder & +1 shield (1/2 quota) -> 0-pull swap preserves shield, triggersThisMatch, and 2-shield cap!
    let melonDuel = createClashMatch({
      seed: "gpt61-228-melon-ledger",
      seatAFighter: makeFighter("a", ["arch_300floor_king"]),
      seatBFighter: {
        ...makeFighter("b", ["arch_spoonfeed_guru", "arch_melon_rep"]),
        wheels: [
          makeWheelForArch("arch_spoonfeed_guru", 1, "g1"),
          makeWheelForArch("arch_melon_rep", 2, "m2"),
        ],
      },
    });
    expect(melonDuel.seatB.thunderPool).toBe(1);
    expect(melonDuel.seatB.shield).toBe(0);

    melonDuel.seatA.cloudDeck = ["red", "red", "red"];
    melonDuel = drawCircuitBolt(melonDuel, "a").duel; // Lamp 1 -> Melon★2 +2 thunder, +1 shield (deployments=1, triggers=1)
    expect(melonDuel.seatB.thunderPool).toBe(3);
    expect(melonDuel.seatB.shield).toBe(1);

    // Seat B reorders at 0 pulls -> must preserve shield=1, triggersThisMatch=1, and deployments=1!
    melonDuel = reorderMatchSlots(melonDuel, "b", [1, 0]).duel;
    expect(melonDuel.seatB.shield).toBe(1);
    expect(melonDuel.seatB.thunderPool).toBe(3);
    const melonSlotAfterSwap = melonDuel.seatB.slots.find(
      (s) => s.archetypeId === "arch_melon_rep"
    )!;
    expect(melonSlotAfterSwap.deployments).toBe(1);
    expect(melonSlotAfterSwap.triggersThisMatch).toBe(1);

    // Seat A lights Lamp 2 (+1 shield => 2/2 cap) and Lamp 3 (overload: +2 lamp + 3 overload thunder, 0 extra shield!)
    melonDuel = drawCircuitBolt(melonDuel, "a").duel; // Lamp 2 -> shield=2, pool=5
    expect(melonDuel.seatB.shield).toBe(2);
    expect(melonDuel.seatB.thunderPool).toBe(5);

    melonDuel = drawCircuitBolt(melonDuel, "a").duel; // Lamp 3 overload -> shield stays 2 (cap respected!), pool=5+2+3=10
    expect(melonDuel.seatB.shield).toBe(2);
    expect(melonDuel.seatB.thunderPool).toBe(10);

    // Even reordering again after rival overload preserves all 10 thunder & 2 shield!
    melonDuel = reorderMatchSlots(melonDuel, "b", [1, 0]).duel;
    expect(melonDuel.seatB.shield).toBe(2);
    expect(melonDuel.seatB.thunderPool).toBe(10);
  });
});

describe("Onboarding 3-Card Squad, Interactive PvE Loop & Deterministic Replay", () => {
  test("createRun guarantees >= 3 independent Holo cards on Stage 0 even when starterWheels is empty or 1-2 cards", () => {
    const runEmpty = createRun({ seed: "onboard-empty" });
    expect(runEmpty.wheels.length).toBe(MIN_STARTER_SQUAD_SIZE);
    expect(runEmpty.duel?.seatA.slots.length).toBe(3);

    const runOne = createRun({
      seed: "onboard-one",
      starterWheels: [makeWheelForArch("arch_3am_warlord", 2, "solo")],
    });
    expect(runOne.wheels.length).toBe(3);
    const uniqueArchs = new Set(
      runOne.wheels.map((w) => resolveWheelArchetypeId(w))
    );
    expect(uniqueArchs.size).toBe(3);

    const runTwo = createRun({
      seed: "onboard-two",
      starterWheels: [
        makeWheelForArch("arch_429_router", 1, "a"),
        makeWheelForArch("arch_heirloom_vps", 1, "b"),
      ],
    });
    expect(runTwo.wheels.length).toBe(3);
  });

  test("upgradeWheelStar promotes ★1 -> ★2 -> ★3 with WYSIWYG shortSkill updates", () => {
    const w1 = makeWheelForArch("arch_3am_warlord", 1, "up");
    const w2 = upgradeWheelStar(w1, makeWheelForArch("arch_3am_warlord", 1, "p1"));
    const w3 = upgradeWheelStar(w2, makeWheelForArch("arch_3am_warlord", 1, "p2"));
    expect(w2.starLevel).toBe(2);
    expect(w2.shortSkill).toBe(ARCHETYPE_DEFS.arch_3am_warlord.star2Short);
    expect(w3.starLevel).toBe(3);
    expect(w3.shortSkill).toBe(ARCHETYPE_DEFS.arch_3am_warlord.star3Short);
  });

  test("interactive PvE circuit actions (reorder, filter, draw, bank, draft, endless) replay 100% deterministically", () => {
    const starter = [
      makeWheelForArch("arch_pantry_immortal", 1, "s0"),
      makeWheelForArch("arch_3am_warlord", 1, "s1"),
      makeWheelForArch("arch_iced_americano", 1, "s2"),
    ];
    let run = createRun({
      seed: "replay-determinism-v3",
      starterWheels: starter,
    });

    // Reorder before first pull so 战神 -> 冰美式 -> 紫砂仙
    run = applyPvECircuitReorder(run, [1, 2, 0]);
    expect(run.wheels[0]?.archetypeId).toBe("arch_3am_warlord");

    // Also test reorderWheels disallowing mid-round after pull 1
    run = applyPvECircuitDraw(run);
    const midRoundAttempt = reorderWheels(run, 0, 2);
    expect(midRoundAttempt.wheels[0]?.archetypeId).toBe("arch_3am_warlord");

    // Drive through Stage 0 victory, draft, and Stage 1 turns
    for (let guard = 0; guard < 120 && run.phase !== "gameover" && run.phase !== "victory"; guard++) {
      if (run.phase === "drafting") {
        run = applyDraft(run, 0, 0);
        continue;
      }
      if (!run.duel) break;
      const dec = chooseAiCircuitAction(run.duel, "a", "veteran");
      if (dec.action === "reorder") {
        run = applyPvECircuitReorder(run, dec.order);
      } else if (dec.action === "filter") {
        run = applyPvECircuitFilter(run);
      } else if (dec.action === "draw") {
        run = applyPvECircuitDraw(run);
      } else {
        run = applyPvECircuitBank(run);
      }
    }

    if (run.phase === "victory") {
      run = enterEndlessTribulation(run);
      run = applyPvECircuitDraw(run);
    }

    const replayed = replayRun({
      seed: "replay-determinism-v3",
      starterWheels: starter,
      actions: run.history,
    });

    expect(replayed.stage).toBe(run.stage);
    expect(replayed.phase).toBe(run.phase);
    expect(replayed.reputation).toBe(run.reputation);
    expect(replayed.stats).toEqual(run.stats);
    expect(replayed.duel?.seatA.hp).toBe(run.duel?.seatA.hp);
    expect(replayed.duel?.seatB.hp).toBe(run.duel?.seatB.hp);
    expect(replayed.duel?.seatA.thunderPool).toBe(run.duel?.seatA.thunderPool);
  });
});

describe("Monte Carlo Balance Gates (Mono-Pillar Viability, Mirror PvP & PvE Curve)", () => {
  const MONO_SQUADS: Record<BuildPillarId, readonly ArchetypeId[]> = {
    berserk: [
      "arch_wheel_forger",
      "arch_3am_warlord",
      "arch_vibe_allin",
      "arch_iced_americano",
    ],
    hoarder: [
      "arch_429_router",
      "arch_heirloom_vps",
      "arch_wool_radar",
      "arch_relay_bodhisattva",
    ],
    guardian: [
      "arch_spoonfeed_guru",
      "arch_pantry_immortal",
      "arch_sandbox_pass",
      "arch_qin_warden",
    ],
    drama: [
      "arch_redlog_alchemist",
      "arch_300floor_king",
      "arch_edge_walker",
      "arch_melon_rep",
    ],
  };

  test("12-pair Mono-Pillar viability matrix passes >= 22% win rate across ALL ordered pairs at both ★1 and ★2 with ZERO draws", () => {
    const pillars: BuildPillarId[] = ["berserk", "hoarder", "guardian", "drama"];
    const matchesPerPair = 100;

    for (const star of [1, 2] as const) {
      for (const pA of pillars) {
        for (const pB of pillars) {
          if (pA === pB) continue;
          const fA = makeFighter(`${pA}_s${star}_a`, MONO_SQUADS[pA], star);
          const fB = makeFighter(`${pB}_s${star}_b`, MONO_SQUADS[pB], star);

          let winsA = 0;
          for (let i = 0; i < matchesPerPair; i++) {
            const anomaly =
              PVP_SYMMETRIC_ANOMALY_IDS[i % PVP_SYMMETRIC_ANOMALY_IDS.length]!;
            const res = playSimulatedCircuitMatch(
              `mc-mono-s${star}-${pA}-vs-${pB}-${i}`,
              fA,
              fB,
              anomaly
            );
            expect(res.phase).toBe("finished");
            expect(res.winner === "a" || res.winner === "b").toBe(true);
            if (res.winner === "a") winsA += 1;
          }

          const winRate = winsA / matchesPerPair;
          expect(winRate).toBeGreaterThanOrEqual(0.22);
          expect(winRate).toBeLessThanOrEqual(0.82);
        }
      }
    }
  });

  test("Mirror PvP Seat A vs Seat B symmetry stays strictly inside 45% .. 55% with ZERO draws", () => {
    const mirrorRosters: readonly (readonly ArchetypeId[])[] = [
      MONO_SQUADS.berserk,
      MONO_SQUADS.hoarder,
      MONO_SQUADS.guardian,
      MONO_SQUADS.drama,
      [
        "arch_429_router",
        "arch_3am_warlord",
        "arch_heirloom_vps",
        "arch_pantry_immortal",
      ],
      [
        "arch_spoonfeed_guru",
        "arch_redlog_alchemist",
        "arch_edge_walker",
        "arch_qin_warden",
      ],
    ];

    const totalMatches = 360;
    let winsA = 0;

    for (let i = 0; i < totalMatches; i++) {
      const roster = mirrorRosters[i % mirrorRosters.length]!;
      const anomaly =
        PVP_SYMMETRIC_ANOMALY_IDS[i % PVP_SYMMETRIC_ANOMALY_IDS.length]!;
      const fA = makeFighter("mirror_a", roster, 1);
      const fB = makeFighter("mirror_b", roster, 1);
      const res = playSimulatedCircuitMatch(`mc-mirror-${i}`, fA, fB, anomaly);

      expect(res.phase).toBe("finished");
      expect(res.winner === "a" || res.winner === "b").toBe(true);
      if (res.winner === "a") winsA += 1;
    }

    const seatAWinRate = winsA / totalMatches;
    expect(seatAWinRate).toBeGreaterThanOrEqual(0.45);
    expect(seatAWinRate).toBeLessThanOrEqual(0.55);
  });

  test("PvE 4-stage overclock gauntlet has smooth onboarding (>= 88% Stage 0 clear) and healthy Tier-4 clear rate", () => {
    const totalRuns = 120;
    let clearedStage0 = 0;
    let ascendedLv4 = 0;

    for (let i = 0; i < totalRuns; i++) {
      let run = createRun({ seed: `mc-pve-gauntlet-${i}` });
      for (
        let step = 0;
        step < 220 && run.phase !== "victory" && run.phase !== "gameover";
        step++
      ) {
        if (run.phase === "drafting") {
          run = applyDraft(run, 0, 0);
          continue;
        }
        if (!run.duel) break;
        const dec = chooseAiCircuitAction(run.duel, "a", "veteran");
        if (dec.action === "reorder") {
          run = applyPvECircuitReorder(run, dec.order);
        } else if (dec.action === "filter") {
          run = applyPvECircuitFilter(run);
        } else if (dec.action === "draw") {
          run = applyPvECircuitDraw(run);
        } else {
          run = applyPvECircuitBank(run);
        }
        if (run.stage >= 1 || run.phase === "drafting" || run.phase === "victory") {
          if (step > 0 && run.stage === 0 && run.phase === "drafting") {
            // Will advance to stage 1 on next draft step
          }
        }
      }
      if (run.stage >= 1 || run.phase === "victory") {
        clearedStage0 += 1;
      }
      if (run.phase === "victory") {
        ascendedLv4 += 1;
      }
    }

    const stage0Rate = clearedStage0 / totalRuns;
    const ascensionRate = ascendedLv4 / totalRuns;
    expect(stage0Rate).toBeGreaterThanOrEqual(0.88);
    expect(ascensionRate).toBeGreaterThanOrEqual(0.35);
    expect(ascensionRate).toBeLessThanOrEqual(0.75);
  });
});
