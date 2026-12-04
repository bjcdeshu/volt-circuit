import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  BOSS_HORN_NOTES_HZ,
  EDGE_PEEK_THROTTLE_MS,
  MASTER_GAIN_LEVEL,
  PACK_SPIN_THROTTLE_MS,
  PACK_TEAR_THROTTLE_MS,
  SLOT_BOOST_THRESHOLD,
  SLOT_SCALE_HZ,
  computeAllInHornParams,
  computeAscensionNotes,
  computeAssistSkillParams,
  computeBossEntryParams,
  computeCardSlideParams,
  computeClashChargeParams,
  computeClashImpactParams,
  computeCountdownTickParams,
  computeDodgeParryParams,
  computeEdgePeekParams,
  computeEmotePopParams,
  computeEspressoBoostParams,
  computeHeroSpotlightParams,
  computeHoloFlipParams,
  computeMatchFoundParams,
  computeOpponentLockedParams,
  computePackBurstParams,
  computePackSpinParams,
  computePackTearParams,
  computePeachHealParams,
  computeResonanceParams,
  computeScoreSlamParams,
  computeSlotTriggerParams,
  computeStageClearNotes,
  computeStarUpgradeParams,
  computeStrikeSlashParams,
  computeTrickClashParams,
  computeWardShatterParams,
  createAudioEngine,
  fillNoiseSamples,
  playAllInHorn,
  playAssistSkill,
  playClashCharge,
  playClashImpact,
  playCountdownTick,
  playDodgeParry,
  playEmotePop,
  playEspressoBoost,
  playMatchFound,
  playOpponentLocked,
  playPeachHeal,
  playStrikeSlash,
  playWardShatter,
  type AssistPillar,
  type AudioRarity,
  type ClashImpactTier,
  type ClashVerdict,
  type TrickClashKind,
  type VisibilityDocLike,
} from "../src/audio.ts";

interface MockParamRecord {
  value: number;
  events: Array<{ op: string; value: number; time: number }>;
  setValueAtTime(v: number, t: number): void;
  linearRampToValueAtTime(v: number, t: number): void;
  exponentialRampToValueAtTime(v: number, t: number): void;
  setTargetAtTime(v: number, t: number, tc: number): void;
  cancelScheduledValues(t: number): void;
}

function createMockParam(initial = 0, expRampErrors?: string[]): MockParamRecord {
  const events: Array<{ op: string; value: number; time: number }> = [];
  const param: MockParamRecord = {
    value: initial,
    events,
    setValueAtTime(v: number, t: number) {
      param.value = v;
      events.push({ op: "set", value: v, time: t });
    },
    linearRampToValueAtTime(v: number, t: number) {
      param.value = v;
      events.push({ op: "lin", value: v, time: t });
    },
    exponentialRampToValueAtTime(v: number, t: number) {
      if (!Number.isFinite(v) || v <= 0 || !Number.isFinite(t) || t < 0) {
        expRampErrors?.push(`invalid expRamp(value=${v}, time=${t})`);
        throw new RangeError("exponentialRampToValueAtTime requires positive value");
      }
      param.value = v;
      events.push({ op: "exp", value: v, time: t });
    },
    setTargetAtTime(v: number, t: number) {
      param.value = v;
      events.push({ op: "target", value: v, time: t });
    },
    cancelScheduledValues(t: number) {
      events.push({ op: "cancel", value: param.value, time: t });
    },
  };
  return param;
}

function createMockAudioEnvironment(options?: {
  initialState?: AudioContextState;
  rejectResume?: boolean;
}) {
  const calls: string[] = [];
  const expRampErrors: string[] = [];
  const connections: Array<{ from: unknown; to: unknown }> = [];
  const oscillators: Array<{
    type: OscillatorType;
    frequency: MockParamRecord;
    startedAt: number | undefined;
    stoppedAt: number | undefined;
    disconnected: boolean;
    onended: (() => void) | null;
  }> = [];
  const bufferSources: Array<{
    loop: boolean;
    playbackRate: MockParamRecord;
    startedAt: number | undefined;
    stoppedAt: number | undefined;
    disconnected: boolean;
    onended: (() => void) | null;
  }> = [];
  const gains: Array<{ gain: MockParamRecord; disconnected: boolean }> = [];
  const panners: Array<{ pan: MockParamRecord }> = [];
  const compressors: Array<{
    threshold: MockParamRecord;
    knee: MockParamRecord;
    ratio: MockParamRecord;
    attack: MockParamRecord;
    release: MockParamRecord;
  }> = [];

  const target = new EventTarget();
  let state: AudioContextState = options?.initialState ?? "running";

  const mockContext = {
    get state() {
      return state;
    },
    set state(next: AudioContextState) {
      state = next;
    },
    currentTime: 5,
    sampleRate: 44100,
    destination: { kind: "destination", connect() {}, disconnect() {} },
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    createGain() {
      const g = {
        gain: createMockParam(1, expRampErrors),
        disconnected: false,
        connect(dest?: unknown) {
          connections.push({ from: g, to: dest });
        },
        disconnect() {
          g.disconnected = true;
        },
      };
      gains.push(g);
      return g;
    },
    createDynamicsCompressor() {
      const comp = {
        threshold: createMockParam(-24, expRampErrors),
        knee: createMockParam(30, expRampErrors),
        ratio: createMockParam(12, expRampErrors),
        attack: createMockParam(0.003, expRampErrors),
        release: createMockParam(0.25, expRampErrors),
        connect(dest?: unknown) {
          connections.push({ from: comp, to: dest });
        },
        disconnect() {},
      };
      compressors.push(comp);
      return comp;
    },
    createBiquadFilter() {
      const f = {
        type: "lowpass",
        frequency: createMockParam(1000, expRampErrors),
        Q: createMockParam(1, expRampErrors),
        connect(dest?: unknown) {
          connections.push({ from: f, to: dest });
        },
        disconnect() {},
      };
      return f;
    },
    createStereoPanner() {
      const p = {
        pan: createMockParam(0, expRampErrors),
        connect(dest?: unknown) {
          connections.push({ from: p, to: dest });
        },
        disconnect() {},
      };
      panners.push(p);
      return p;
    },
    createOscillator() {
      const osc = {
        type: "sine" as OscillatorType,
        frequency: createMockParam(440, expRampErrors),
        startedAt: undefined as number | undefined,
        stoppedAt: undefined as number | undefined,
        disconnected: false,
        onended: null as (() => void) | null,
        connect(dest?: unknown) {
          connections.push({ from: osc, to: dest });
        },
        disconnect() {
          osc.disconnected = true;
        },
        start(when?: number) {
          osc.startedAt = when ?? 0;
        },
        stop(when?: number) {
          osc.stoppedAt = when ?? 0;
        },
      };
      oscillators.push(osc);
      return osc;
    },
    createBuffer(_channels: number, length: number, sampleRate: number) {
      const data = new Float32Array(length);
      return {
        length,
        sampleRate,
        duration: length / sampleRate,
        numberOfChannels: 1,
        getChannelData: () => data,
      };
    },
    createBufferSource() {
      const src = {
        buffer: null as unknown,
        loop: false,
        playbackRate: createMockParam(1, expRampErrors),
        startedAt: undefined as number | undefined,
        stoppedAt: undefined as number | undefined,
        disconnected: false,
        onended: null as (() => void) | null,
        connect(dest?: unknown) {
          connections.push({ from: src, to: dest });
        },
        disconnect() {
          src.disconnected = true;
        },
        start(when?: number) {
          src.startedAt = when ?? 0;
        },
        stop(when?: number) {
          src.stoppedAt = when ?? 0;
        },
      };
      bufferSources.push(src);
      return src;
    },
    async resume() {
      calls.push("resume");
      if (options?.rejectResume) {
        throw new Error("NotAllowedError: user gesture required");
      }
      state = "running";
      target.dispatchEvent(new Event("statechange"));
    },
    async suspend() {
      calls.push("suspend");
      state = "suspended";
      target.dispatchEvent(new Event("statechange"));
    },
    async close() {
      calls.push("close");
      state = "closed";
      target.dispatchEvent(new Event("statechange"));
    },
  };

  let visibilityState: DocumentVisibilityState = "visible";
  const docListeners = new Set<() => void>();
  const visibilityDoc: VisibilityDocLike & {
    setVisibility(next: DocumentVisibilityState): void;
    listenerCount(): number;
  } = {
    get visibilityState() {
      return visibilityState;
    },
    addEventListener(_type: "visibilitychange", fn: () => void) {
      docListeners.add(fn);
    },
    removeEventListener(_type: "visibilitychange", fn: () => void) {
      docListeners.delete(fn);
    },
    setVisibility(next: DocumentVisibilityState) {
      visibilityState = next;
      for (const fn of docListeners) {
        fn();
      }
    },
    listenerCount() {
      return docListeners.size;
    },
  };

  let createCount = 0;
  const createContext = () => {
    createCount++;
    return mockContext as unknown as AudioContext;
  };

  return {
    createContext,
    getCreateCount: () => createCount,
    mockContext,
    visibilityDoc,
    calls,
    expRampErrors,
    connections,
    oscillators,
    bufferSources,
    gains,
    panners,
    compressors,
  };
}

describe("pure audio pitch & parameter calculation helpers", () => {
  test("steps up D Major9 / Lydian scale across slots 0..4 and boosts when multFactor >= 1.14", () => {
    assert.deepEqual(SLOT_SCALE_HZ, [293.66, 329.63, 369.99, 440.0, 554.37, 587.33]);
    assert.equal(SLOT_BOOST_THRESHOLD, 1.14);

    const normalChain = [0, 1, 2, 3, 4].map((slot) =>
      computeSlotTriggerParams(slot, 1.0)
    );
    for (let i = 1; i < normalChain.length; i++) {
      assert.ok(normalChain[i]!.frequency > normalChain[i - 1]!.frequency);
      assert.ok(normalChain[i]!.pan > normalChain[i - 1]!.pan);
      assert.ok(normalChain[i]!.coinPrimaryHz > normalChain[i - 1]!.coinPrimaryHz);
      assert.ok(normalChain[i]!.coinHarmonicHz > normalChain[i - 1]!.coinHarmonicHz);
    }
    assert.equal(normalChain[0]!.frequency, 293.66);
    assert.equal(normalChain[0]!.subStartHz, 62);
    assert.equal(normalChain[0]!.subEndHz, 36);
    assert.equal(normalChain[0]!.coinPrimaryHz, 2400);
    assert.equal(normalChain[0]!.coinHarmonicHz, 3600);
    assert.equal(normalChain[4]!.frequency, 554.37);
    assert.equal(normalChain[0]!.pan, -0.36);
    assert.equal(normalChain[2]!.pan, 0);
    assert.equal(normalChain[4]!.pan, 0.36);

    // Competitive 1-star Amplifier triggers (multFactor >= 1.14) lift pitch +1 scale degree up to 587.33 Hz
    const unboostedSlot4 = computeSlotTriggerParams(4, 1.13);
    const thresholdBoostedSlot4 = computeSlotTriggerParams(4, 1.14);
    const boostedSlot4 = computeSlotTriggerParams(4, 1.5);
    assert.equal(unboostedSlot4.isBoosted, false);
    assert.equal(thresholdBoostedSlot4.isBoosted, true);
    assert.equal(thresholdBoostedSlot4.frequency, 587.33);
    assert.equal(boostedSlot4.isBoosted, true);
    assert.equal(boostedSlot4.frequency, 587.33);
    assert.ok(boostedSlot4.frequency > unboostedSlot4.frequency);
    assert.ok(boostedSlot4.peakGain > unboostedSlot4.peakGain);
    assert.ok(boostedSlot4.shimmerGain > unboostedSlot4.shimmerGain);
    assert.ok(boostedSlot4.subGain > unboostedSlot4.subGain);
    assert.ok(boostedSlot4.coinGain > unboostedSlot4.coinGain);
    assert.ok(boostedSlot4.filterCutoffHz > unboostedSlot4.filterCutoffHz);

    // Non-finite / negative edge inputs clamp safely
    const fallback = computeSlotTriggerParams(-5, Number.NaN);
    assert.equal(fallback.clampedSlot, 0);
    assert.equal(fallback.frequency, 293.66);
  });

  test("computes distinct tactile left vs right meaty table-slap + air whoosh parameters", () => {
    const left = computeCardSlideParams("left");
    const right = computeCardSlideParams("right");

    assert.ok(left.pan < 0);
    assert.ok(right.pan > 0);
    assert.ok(right.peakCutoffHz > left.peakCutoffHz);
    assert.ok(left.bodyStartHz > left.bodyEndHz);
    assert.ok(right.bodyStartHz > right.bodyEndHz);
    assert.ok(left.slapGain > 0.14);
    assert.ok(right.slapGain > 0.14);
    assert.ok(Math.abs(left.durationSec - 0.112) < 0.001);
    assert.ok(Math.abs(right.durationSec - 0.112) < 0.001);
  });

  test("computes analog resonance voicings, ascending stage chimes, and T4 overclock notes", () => {
    const duo = computeResonanceParams(2);
    const triad = computeResonanceParams(3);
    const maj9 = computeResonanceParams(4);

    assert.equal(duo.frequencies.length, 2);
    assert.equal(triad.frequencies.length, 3);
    assert.equal(maj9.frequencies.length, 4);
    assert.ok(maj9.peakFilterHz > duo.peakFilterHz);

    for (const stage of [1, 2, 3]) {
      const [n1, n2, n3] = computeStageClearNotes(stage);
      assert.ok(n2 > n1);
      assert.ok(n3 > n2);
    }
    assert.ok(computeStageClearNotes(3)[0] > computeStageClearNotes(1)[0]);

    const ascension = computeAscensionNotes();
    assert.ok(ascension.length >= 5);
    for (let i = 1; i < ascension.length; i++) {
      assert.ok(ascension[i]! > ascension[i - 1]!);
    }
  });

  test("synthesizes deterministic bounded PCM noise buffers without NaN or clipping", () => {
    const crisp = new Float32Array(1024);
    const paper = new Float32Array(1024);
    fillNoiseSamples(crisp, "crisp");
    fillNoiseSamples(paper, "paper");

    for (const buf of [crisp, paper]) {
      let nonZero = 0;
      for (const sample of buf) {
        assert.equal(Number.isFinite(sample), true);
        assert.ok(Math.abs(sample) <= 1);
        if (Math.abs(sample) > 0.001) nonZero++;
      }
      assert.ok(nonZero > 900);
    }
  });
});

describe("TactileAudioEngine lifecycle, mute, headless fallback & visibility compliance", () => {
  test("safely no-ops when AudioContext is unavailable or constructor throws", async () => {
    const headlessEngine = createAudioEngine({ createContext: null, visibilityDoc: null });
    assert.equal(headlessEngine.isMuted(), false);

    await headlessEngine.unlock();
    assert.doesNotThrow(() => {
      headlessEngine.playMicroSwitch();
      headlessEngine.playCardSlide("left");
      headlessEngine.playCardSlide("right");
      headlessEngine.playSlotTrigger(0, 1.0);
      headlessEngine.playSlotTrigger(4, 1.6);
      headlessEngine.playResonance(3);
      headlessEngine.playStageClear(2);
      headlessEngine.playAscension();
      headlessEngine.playCrash();
      headlessEngine.setMuted(true);
      assert.equal(headlessEngine.isMuted(), true);
      headlessEngine.dispose();
    });

    const throwingEngine = createAudioEngine({
      createContext: () => {
        throw new Error("AudioContext disabled");
      },
      visibilityDoc: null,
    });
    await throwingEngine.unlock();
    assert.doesNotThrow(() => throwingEngine.playSlotTrigger(2, 1.5));
    throwingEngine.dispose();
  });

  test("does not instantiate AudioContext on boot, respects mute state, and synthesizes all 7 cues", async () => {
    const env = createMockAudioEnvironment();
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
    });

    // Must not block or touch AudioContext during initial boot before user gesture
    assert.equal(env.getCreateCount(), 0);

    await engine.unlock();
    assert.equal(env.getCreateCount(), 1);

    const oscBeforeMute = env.oscillators.length;
    engine.setMuted(true);
    assert.equal(engine.isMuted(), true);
    assert.equal(env.gains[0]!.gain.value, 0);

    engine.playMicroSwitch();
    engine.playCardSlide("left");
    engine.playSlotTrigger(1, 1.5);
    engine.playResonance(3);
    engine.playStageClear(1);
    engine.playAscension();
    engine.playCrash();

    // Zero synthesis nodes spawned while muted
    assert.equal(env.oscillators.length, oscBeforeMute);

    // Unmute and trigger every cue
    engine.setMuted(false);
    assert.equal(engine.isMuted(), false);
    assert.ok(env.gains[0]!.gain.value > 0);

    engine.playMicroSwitch();
    engine.playCardSlide("left");
    engine.playCardSlide("right");
    engine.playSlotTrigger(0, 1.0);
    engine.playSlotTrigger(4, 1.6);
    engine.playResonance(3);
    engine.playStageClear(2);
    engine.playAscension();
    engine.playCrash();

    assert.ok(env.oscillators.length > 18);
    assert.ok(env.bufferSources.length > 4);
    assert.equal(
      env.panners.some((p) => p.pan.value < 0),
      true
    );
    assert.equal(
      env.panners.some((p) => p.pan.value > 0),
      true
    );

    // Verify auto-disconnect cleanup callback works cleanly
    const sampleOsc = env.oscillators[0]!;
    assert.notEqual(sampleOsc.onended, null);
    sampleOsc.onended?.();
    assert.equal(sampleOsc.disconnected, true);

    engine.dispose();
    assert.ok(env.calls.includes("close"));
    assert.equal(env.visibilityDoc.listenerCount(), 0);
  });

  test("suspends/mutes output when document is hidden and restores only if not user-muted", async () => {
    const env = createMockAudioEnvironment();
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
    });

    await engine.unlock();
    const master = env.gains[0]!;
    assert.ok(master.gain.value > 0);

    // Hide tab -> suspends context & zeroes master gain
    env.visibilityDoc.setVisibility("hidden");
    assert.equal(master.gain.value, 0);
    assert.ok(env.calls.includes("suspend"));
    assert.equal(env.mockContext.state, "suspended");

    const oscWhileHidden = env.oscillators.length;
    engine.playSlotTrigger(2, 1.4);
    assert.equal(env.oscillators.length, oscWhileHidden);

    // Visible again while unmuted -> resumes context & restores master gain
    env.visibilityDoc.setVisibility("visible");
    assert.ok(env.calls.includes("resume"));
    assert.ok(master.gain.value > 0);

    // Now user explicitly mutes, hides, and returns visible -> must stay muted!
    engine.setMuted(true);
    env.visibilityDoc.setVisibility("hidden");
    const resumeCallsBefore = env.calls.filter((c) => c === "resume").length;

    env.visibilityDoc.setVisibility("visible");
    assert.equal(master.gain.value, 0);
    assert.equal(engine.isMuted(), true);
    assert.equal(env.calls.filter((c) => c === "resume").length, resumeCallsBefore);

    engine.dispose();
  });

  test("handles suspended context with rejected resume without unhandled errors or node pile-up", async () => {
    const env = createMockAudioEnvironment({
      initialState: "suspended",
      rejectResume: true,
    });
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
    });

    await engine.unlock();

    // Spamming play calls while permanently suspended must cap queued nodes
    for (let i = 0; i < 12; i++) {
      engine.playMicroSwitch();
    }
    assert.ok(env.oscillators.length <= 4);

    engine.dispose();
  });
});

describe("v0.2.0 3D Metallic Booster Pack Ripping & Holo-Foil Card synthesis", () => {
  const ALL_RARITIES: readonly AudioRarity[] = [
    "common",
    "rare",
    "phantom",
    "legendary",
  ];

  test("computes upward zipper-foil tear sweep (1.2kHz -> 4.8kHz) and rarity-scaled burst & holo-flip curves", () => {
    const tearStart = computePackTearParams(0);
    const tearDefault = computePackTearParams();
    const tearEnd = computePackTearParams(1);

    assert.equal(tearDefault.progress, 0.5);
    assert.ok(tearStart.zipperStartHz >= 1100 && tearStart.zipperStartHz <= 1300);
    assert.ok(tearEnd.zipperEndHz >= 4800);
    assert.ok(tearEnd.zipperStartHz > tearStart.zipperStartHz);
    assert.ok(tearEnd.crinkleHighpassHz > tearStart.crinkleHighpassHz);
    assert.ok(tearStart.pan < 0);
    assert.equal(tearDefault.pan, 0);
    assert.ok(tearEnd.pan > 0);
    assert.equal(computePackTearParams(-5).progress, 0);
    assert.equal(computePackTearParams(99).progress, 1);
    assert.equal(computePackTearParams(Number.NaN).progress, 0.5);

    // Pack burst scales richness monotonically across all 4 rarities
    const burstParams = ALL_RARITIES.map((r) => computePackBurstParams(r));
    assert.equal(burstParams[0]!.arpeggioNotes.length, 3); // common 3-note chime
    assert.equal(burstParams[1]!.arpeggioNotes.length, 4); // rare 4-note shimmer
    assert.deepEqual(
      burstParams[2]!.arpeggioNotes,
      [587.33, 739.99, 880.0, 1108.73, 1174.66] // phantom D5-F#5-A5-C#6-D6 golden cascade
    );
    assert.ok(burstParams[3]!.arpeggioNotes.length >= 7); // legendary glissando
    assert.ok(burstParams[3]!.prismChordNotes.length >= 4); // legendary Lydian prism chord

    for (let i = 1; i < burstParams.length; i++) {
      assert.ok(burstParams[i]!.sealGain > burstParams[i - 1]!.sealGain);
      assert.ok(burstParams[i]!.totalDurationSec > burstParams[i - 1]!.totalDurationSec);
    }

    // Holo flip brightens sheen & harmonic overtone across all 4 rarities
    const flipParams = ALL_RARITIES.map((r) => computeHoloFlipParams(r));
    for (let i = 1; i < flipParams.length; i++) {
      assert.ok(flipParams[i]!.sheenFreqHz > flipParams[i - 1]!.sheenFreqHz);
      assert.ok(flipParams[i]!.overtoneGain > flipParams[i - 1]!.overtoneGain);
      assert.ok(flipParams[i]!.filterCutoffHz > flipParams[i - 1]!.filterCutoffHz);
      assert.ok(flipParams[i]!.durationSec > flipParams[i - 1]!.durationSec);
    }
  });

  test("throttles rapid 60fps playPackTear pointer-drag calls (~42ms) and resets cleanly on playPackBurst", async () => {
    let fakeClockMs = 1000;
    const env = createMockAudioEnvironment();
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
      nowMs: () => fakeClockMs,
    });

    await engine.unlock();
    const baseOscCount = env.oscillators.length;
    const baseBufCount = env.bufferSources.length;

    // Simulate 60fps pointermove frames every 16ms: t = 1000, 1016, 1032, 1048, 1064, 1080, 1096
    // With PACK_TEAR_THROTTLE_MS = 42ms, triggers fire at 1000, 1048, and 1096 (3 grains out of 7 frames)
    assert.equal(PACK_TEAR_THROTTLE_MS, 42);
    for (let frame = 0; frame < 7; frame++) {
      engine.playPackTear(frame / 6);
      fakeClockMs += 16;
    }

    const tearOscPerGrain = 1;
    const tearBufPerGrain = 2;
    assert.equal(env.oscillators.length - baseOscCount, 3 * tearOscPerGrain);
    assert.equal(env.bufferSources.length - baseBufCount, 3 * tearBufPerGrain);

    // Calling again just 5ms after 1096 (at 1101) is throttled
    fakeClockMs = 1101;
    engine.playPackTear(0.95);
    assert.equal(env.oscillators.length - baseOscCount, 3 * tearOscPerGrain);

    // Bursting the pack resets tear throttle so the very next pack tear at 1105 plays immediately
    engine.playPackBurst("common");
    const afterBurstOsc = env.oscillators.length;
    fakeClockMs = 1105;
    engine.playPackTear(0.05);
    assert.equal(env.oscillators.length - afterBurstOsc, tearOscPerGrain);

    engine.dispose();
  });

  test("synthesizes playPackTear, playPackBurst, and playHoloFlip across all 4 rarities and respects mute/headless", async () => {
    // Headless null-context safety across all 3 methods & all 4 rarities
    const headless = createAudioEngine({ createContext: null, visibilityDoc: null });
    assert.doesNotThrow(() => {
      headless.playPackTear();
      headless.playPackTear(0.85);
      for (const rarity of ALL_RARITIES) {
        headless.playPackBurst(rarity);
        headless.playHoloFlip(rarity);
      }
      headless.dispose();
    });

    // Full mock AudioContext synthesis & mute enforcement
    let fakeClockMs = 5000;
    const env = createMockAudioEnvironment();
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
      nowMs: () => fakeClockMs,
    });
    await engine.unlock();

    // Mute blocks all 3 new cues completely
    engine.setMuted(true);
    const mutedOscCount = env.oscillators.length;
    const mutedBufCount = env.bufferSources.length;
    engine.playPackTear(0.4);
    for (const rarity of ALL_RARITIES) {
      engine.playPackBurst(rarity);
      engine.playHoloFlip(rarity);
    }
    assert.equal(env.oscillators.length, mutedOscCount);
    assert.equal(env.bufferSources.length, mutedBufCount);

    // Unmute and verify progressive richness across rarities
    engine.setMuted(false);
    const burstOscCounts: Record<AudioRarity, number> = {
      common: 0,
      rare: 0,
      phantom: 0,
      legendary: 0,
    };

    for (const rarity of ALL_RARITIES) {
      const before = env.oscillators.length;
      engine.playPackBurst(rarity);
      burstOscCounts[rarity] = env.oscillators.length - before;

      const beforeFlip = env.oscillators.length;
      engine.playHoloFlip(rarity);
      assert.equal(env.oscillators.length - beforeFlip, 3);
    }

    assert.ok(burstOscCounts.rare > burstOscCounts.common);
    assert.ok(burstOscCounts.phantom > burstOscCounts.rare);
    assert.ok(burstOscCounts.legendary > burstOscCounts.phantom);

    engine.dispose();
  });
});

describe("v0.3.0 WebGL Pack Spin, Edge-Peek Ritual, Star Fusion & PvP Trick Clash SFX", () => {
  const ALL_RARITIES: readonly AudioRarity[] = [
    "common",
    "rare",
    "phantom",
    "legendary",
  ];
  const ALL_TRICKS: readonly TrickClashKind[] = ["unplug", "borrow", "shield"];

  test("computes pure curves for pack spin, edge-peek rarity ladder, 2-star/3-star fusion, and PvP tricks", () => {
    const slowSpin = computePackSpinParams(0.15);
    const defaultSpin = computePackSpinParams();
    const fastSpin = computePackSpinParams(0.95);
    assert.equal(defaultSpin.velocity, 0.5);
    assert.ok(fastSpin.whooshPeakHz > slowSpin.whooshPeakHz);
    assert.ok(fastSpin.peakGain > slowSpin.peakGain);
    assert.equal(computePackSpinParams(99).velocity, 1);

    const peekCurves = ALL_RARITIES.map((r) => computeEdgePeekParams(r));
    assert.equal(peekCurves[0]!.subOctaveHz, null);
    assert.ok(peekCurves[3]!.subOctaveHz !== null && peekCurves[3]!.subOctaveHz < 100);
    for (let i = 1; i < peekCurves.length; i++) {
      assert.ok(peekCurves[i]!.harmonicNotes.length > peekCurves[i - 1]!.harmonicNotes.length);
      assert.ok(peekCurves[i]!.peakGain > peekCurves[i - 1]!.peakGain);
      assert.ok(peekCurves[i]!.durationSec > peekCurves[i - 1]!.durationSec);
    }

    const star2 = computeStarUpgradeParams(2);
    const star3 = computeStarUpgradeParams(3);
    assert.equal(star2.star, 2);
    assert.equal(star3.star, 3);
    assert.ok(star3.bloomNotes.length > star2.bloomNotes.length);
    assert.ok(star3.totalDurationSec > star2.totalDurationSec);

    const unplug = computeTrickClashParams("unplug");
    const borrow = computeTrickClashParams("borrow");
    const shield = computeTrickClashParams("shield");
    assert.ok(unplug.primaryNotesHz[0]! > unplug.primaryNotesHz[1]!); // descending zap
    assert.deepEqual(borrow.primaryNotesHz, [369.99, 554.37, 739.99]); // F#4 -> C#5 -> F#5
    assert.ok(shield.primaryNotesHz.length >= 4);
  });

  test("throttles playPackSpin (55ms) and playEdgePeek (80ms) during continuous pointer drags", async () => {
    let fakeClockMs = 2000;
    const env = createMockAudioEnvironment();
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
      nowMs: () => fakeClockMs,
    });
    await engine.unlock();

    assert.equal(PACK_SPIN_THROTTLE_MS, 55);
    assert.equal(EDGE_PEEK_THROTTLE_MS, 80);

    // Near-zero resting inertia (< 0.015) should be ignored silently
    const beforeZeroSpin = env.oscillators.length;
    engine.playPackSpin(0.005);
    assert.equal(env.oscillators.length, beforeZeroSpin);

    // Rapid 20ms pointer frames: 2000, 2020, 2040, 2060, 2080, 2100, 2120 -> fires at 2000, 2060, 2120 (3 times)
    const spinStartOsc = env.oscillators.length;
    for (let i = 0; i < 7; i++) {
      engine.playPackSpin(0.65);
      fakeClockMs += 20;
    }
    assert.equal(env.oscillators.length - spinStartOsc, 3);

    // Edge-peek 80ms throttle: 3000, 3030, 3060, 3090, 3120, 3150, 3180 -> fires at 3000, 3090, 3180 (3 times)
    fakeClockMs = 3000;
    const peekStartOsc = env.oscillators.length;
    for (let i = 0; i < 7; i++) {
      engine.playEdgePeek("common");
      fakeClockMs += 30;
    }
    assert.equal(env.oscillators.length - peekStartOsc, 3);

    engine.dispose();
  });

  test("synthesizes all 4 v0.3.0 cues cleanly and enforces mute, visibility, and headless safety", async () => {
    const headless = createAudioEngine({ createContext: null, visibilityDoc: null });
    assert.doesNotThrow(() => {
      headless.playPackSpin();
      headless.playPackSpin(0.8);
      for (const r of ALL_RARITIES) headless.playEdgePeek(r);
      headless.playStarUpgrade(2);
      headless.playStarUpgrade(3);
      for (const k of ALL_TRICKS) headless.playTrickClash(k);
      headless.dispose();
    });

    let fakeClockMs = 8000;
    const env = createMockAudioEnvironment();
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
      nowMs: () => fakeClockMs,
    });
    await engine.unlock();

    // Mute blocks all 4 v0.3.0 cues
    engine.setMuted(true);
    const mutedOsc = env.oscillators.length;
    engine.playPackSpin(0.7);
    for (const r of ALL_RARITIES) engine.playEdgePeek(r);
    engine.playStarUpgrade(2);
    engine.playStarUpgrade(3);
    for (const k of ALL_TRICKS) engine.playTrickClash(k);
    assert.equal(env.oscillators.length, mutedOsc);

    // Unmute & verify synthesis across every rarity, star tier, and PvP trick
    engine.setMuted(false);
    const peekCounts: Record<AudioRarity, number> = {
      common: 0,
      rare: 0,
      phantom: 0,
      legendary: 0,
    };

    for (const r of ALL_RARITIES) {
      fakeClockMs += 100;
      const before = env.oscillators.length;
      engine.playEdgePeek(r);
      peekCounts[r] = env.oscillators.length - before;
    }
    assert.ok(peekCounts.rare > peekCounts.common);
    assert.ok(peekCounts.phantom > peekCounts.rare);
    assert.ok(peekCounts.legendary > peekCounts.phantom);

    const beforeStar2 = env.oscillators.length;
    engine.playStarUpgrade(2);
    const star2Osc = env.oscillators.length - beforeStar2;

    const beforeStar3 = env.oscillators.length;
    engine.playStarUpgrade(3);
    const star3Osc = env.oscillators.length - beforeStar3;
    assert.ok(star3Osc > star2Osc);

    for (const k of ALL_TRICKS) {
      const beforeTrick = env.oscillators.length;
      engine.playTrickClash(k);
      assert.ok(env.oscillators.length > beforeTrick);
    }

    engine.dispose();
  });
});

describe("v0.4.0 Heavy Sub-Bass & Dopamine Ceremony Audio Overhaul", () => {
  const ALL_RARITIES: readonly AudioRarity[] = [
    "common",
    "rare",
    "phantom",
    "legendary",
  ];

  test("computes v0.4.0 master punch, plasma pack-tear, 95Hz->30Hz burst sub-drop, score slam tiers, hero spotlight, and boss horn", () => {
    assert.equal(MASTER_GAIN_LEVEL, 0.88);
    assert.equal(SLOT_BOOST_THRESHOLD, 1.14);
    assert.deepEqual(BOSS_HORN_NOTES_HZ, [73.42, 110.0, 174.61]);

    // Pack tear plasma sizzle escalates smoothly as progress01 -> 1
    const tearLow = computePackTearParams(0.05);
    const tearHigh = computePackTearParams(0.95);
    assert.ok(tearHigh.plasmaSizzleHz > tearLow.plasmaSizzleHz);
    assert.ok(tearHigh.plasmaGain > tearLow.plasmaGain);

    // Pack burst sub-drop slams from 95Hz down to 30..34Hz across all rarities
    for (const r of ALL_RARITIES) {
      const b = computePackBurstParams(r);
      assert.equal(b.sealStartHz, 95);
      assert.ok(b.sealEndHz >= 30 && b.sealEndHz <= 34);
    }

    // Score slam scales across 3 intensity tiers (<65, 65..124, >=125 or comboCount >= 3)
    const tier1 = computeScoreSlamParams(42, 1);
    const tier2 = computeScoreSlamParams(88, 2);
    const tier3ByGain = computeScoreSlamParams(136, 1);
    const tier3ByCombo = computeScoreSlamParams(48, 3);

    assert.equal(tier1.tier, 1);
    assert.equal(tier2.tier, 2);
    assert.equal(tier3ByGain.tier, 3);
    assert.equal(tier3ByCombo.tier, 3);
    assert.ok(tier2.subGain > tier1.subGain);
    assert.ok(tier3ByGain.subGain > tier2.subGain);
    assert.ok(tier2.chordNotesHz.length > tier1.chordNotesHz.length);
    assert.ok(tier3ByGain.chordNotesHz.length > tier2.chordNotesHz.length);
    assert.ok(tier3ByGain.durationSec > tier2.durationSec);

    // Hero spotlight scales rising shimmer swell & celestial chord across rarities
    const spotCurves = ALL_RARITIES.map((r) => computeHeroSpotlightParams(r));
    assert.equal(spotCurves[0]!.hasRisingSwell, false);
    assert.equal(spotCurves[0]!.swellSec, 0);
    for (let i = 1; i < spotCurves.length; i++) {
      assert.equal(spotCurves[i]!.hasRisingSwell, true);
      assert.ok(spotCurves[i]!.swellSec > spotCurves[i - 1]!.swellSec);
      assert.ok(spotCurves[i]!.chordNotesHz.length > spotCurves[i - 1]!.chordNotesHz.length);
      assert.ok(spotCurves[i]!.subImpactGain > spotCurves[i - 1]!.subImpactGain);
      assert.ok(spotCurves[i]!.durationSec > spotCurves[i - 1]!.durationSec);
    }

    // Turn-5 Stage Boss entry war-drum + D2/A2/F3 horn
    const boss = computeBossEntryParams();
    assert.deepEqual(boss.hornNotesHz, [73.42, 110.0, 174.61]);
    assert.ok(boss.warDrumStartHz > boss.warDrumEndHz);
    assert.ok(boss.warDrumGain > 0.2);
  });

  test("synthesizes playScoreSlam, playHeroSpotlight, and playBossEntry with compressor fallback, mute, and headless safety", async () => {
    const headless = createAudioEngine({ createContext: null, visibilityDoc: null });
    assert.doesNotThrow(() => {
      headless.playScoreSlam(32);
      headless.playScoreSlam(95, 2);
      headless.playScoreSlam(160, 4);
      for (const r of ALL_RARITIES) {
        headless.playHeroSpotlight(r);
      }
      headless.playBossEntry();
      headless.dispose();
    });

    const env = createMockAudioEnvironment();
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
    });
    await engine.unlock();
    assert.equal(env.gains[0]!.gain.value, MASTER_GAIN_LEVEL);

    // Mute blocks all 3 v0.4.0 cues
    engine.setMuted(true);
    const mutedOsc = env.oscillators.length;
    engine.playScoreSlam(150, 4);
    for (const r of ALL_RARITIES) {
      engine.playHeroSpotlight(r);
    }
    engine.playBossEntry();
    assert.equal(env.oscillators.length, mutedOsc);

    // Unmute & verify synthesis richness across tiers & rarities
    engine.setMuted(false);
    const beforeT1 = env.oscillators.length;
    engine.playScoreSlam(40, 1);
    const t1Osc = env.oscillators.length - beforeT1;

    const beforeT2 = env.oscillators.length;
    engine.playScoreSlam(90, 2);
    const t2Osc = env.oscillators.length - beforeT2;

    const beforeT3 = env.oscillators.length;
    engine.playScoreSlam(140, 3);
    const t3Osc = env.oscillators.length - beforeT3;

    assert.ok(t1Osc >= 5);
    assert.ok(t2Osc > t1Osc);
    assert.ok(t3Osc > t2Osc);

    const spotOsc: Record<AudioRarity, number> = {
      common: 0,
      rare: 0,
      phantom: 0,
      legendary: 0,
    };
    for (const r of ALL_RARITIES) {
      const before = env.oscillators.length;
      engine.playHeroSpotlight(r);
      spotOsc[r] = env.oscillators.length - before;
    }
    assert.ok(spotOsc.rare > spotOsc.common);
    assert.ok(spotOsc.phantom > spotOsc.rare);
    assert.ok(spotOsc.legendary > spotOsc.phantom);

    const beforeBoss = env.oscillators.length;
    const beforeBossBuf = env.bufferSources.length;
    engine.playBossEntry();
    assert.equal(env.oscillators.length - beforeBoss, 8); // 2 seismic war-drums + 3×(saw+tri) D2/A2/F3 brass horns
    assert.equal(env.bufferSources.length - beforeBossBuf, 1);

    engine.dispose();

    // Also verify safe fallback when createDynamicsCompressor is absent on a minimal AudioContext mock
    const minimalEnv = createMockAudioEnvironment();
    (minimalEnv.mockContext as Record<string, unknown>).createDynamicsCompressor = undefined;
    const fallbackEngine = createAudioEngine({
      createContext: minimalEnv.createContext,
      visibilityDoc: minimalEnv.visibilityDoc,
    });
    await fallbackEngine.unlock();
    assert.doesNotThrow(() => {
      fallbackEngine.playScoreSlam(128, 3);
      fallbackEngine.playHeroSpotlight("legendary");
      fallbackEngine.playBossEntry();
      fallbackEngine.dispose();
    });
  });
});

describe("v1.0.0 1v1 Circuit Duel & Arena Audio Suite", () => {
  const ALL_PILLARS: readonly AssistPillar[] = [
    "berserk",
    "drama",
    "hoarder",
    "guardian",
  ];

  test("computes pure parameter curves for all 6 v1.0.0 duel cues and 4 v0.5.0 live arena cues", () => {
    // 1. 盖楼对线: normal vs boosted (2 HP crit)
    const normalSlash = computeStrikeSlashParams();
    const critSlash = computeStrikeSlashParams(true);
    assert.equal(normalSlash.boosted, false);
    assert.equal(critSlash.boosted, true);
    assert.equal(normalSlash.fieryRingNotesHz.length, 0);
    assert.deepEqual(critSlash.fieryRingNotesHz, [587.33, 880.0, 1479.98]);
    assert.ok(critSlash.subGain > normalSlash.subGain);
    assert.ok(critSlash.peakGain > normalSlash.peakGain);
    assert.ok(critSlash.durationSec > normalSlash.durationSec);
    assert.ok(critSlash.whooshStartHz > critSlash.whooshEndHz);
    assert.ok(critSlash.bladeStartHz > critSlash.bladeEndHz);

    // 2. 小而美免责: E5/B5/F#6 steel parry ring + optional autoShield cyber-radar ping
    const manualDodge = computeDodgeParryParams();
    const autoDodge = computeDodgeParryParams(true);
    assert.equal(manualDodge.autoShield, false);
    assert.equal(autoDodge.autoShield, true);
    assert.deepEqual(manualDodge.parryRingNotesHz, [659.25, 987.77, 1479.98]);
    assert.equal(manualDodge.radarPingNotesHz.length, 0);
    assert.deepEqual(autoDodge.radarPingNotesHz, [880.0, 1318.51]);
    assert.ok(autoDodge.durationSec > manualDodge.durationSec);

    // 3. 枸杞保温杯: ascending D-major healing chime (D4 -> F#4 -> A4 -> D5)
    const peach = computePeachHealParams();
    assert.deepEqual(peach.chimeNotesHz, [293.66, 369.99, 440.0, 587.33]);
    assert.equal(peach.bubbleFreqsHz.length, 3);
    assert.ok(peach.durationSec > 0.4);

    // 4. 凌晨冰美式: ice-glass clinks + rising high-voltage synth charge swell
    const espresso = computeEspressoBoostParams();
    assert.equal(espresso.iceClinkNotesHz.length, 3);
    assert.ok(espresso.chargeEndHz > espresso.chargeStartHz);
    assert.ok(espresso.filterPeakHz > espresso.filterStartHz);

    // 5. 始皇护体符（无懈奥秘）: sovereign bronze gong + golden shield shatter arpeggio
    const ward = computeWardShatterParams();
    assert.deepEqual(ward.gongNotesHz, [146.83, 220.0, 293.66]);
    assert.ok(ward.shatterArpeggioHz.length >= 6);
    for (let i = 1; i < ward.shatterArpeggioHz.length; i++) {
      assert.ok(ward.shatterArpeggioHz[i]! > ward.shatterArpeggioHz[i - 1]!);
    }
    assert.ok(ward.subStartHz > ward.subEndHz);

    // 6. 助战佬友主动技释放音: distinct 4-pillar seal chords
    const defaultAssist = computeAssistSkillParams();
    assert.equal(defaultAssist.pillar, "guardian");
    const pillarMap = new Map<AssistPillar, ReturnType<typeof computeAssistSkillParams>>();
    for (const pillar of ALL_PILLARS) {
      const params = computeAssistSkillParams(pillar);
      assert.equal(params.pillar, pillar);
      assert.equal(params.chordNotesHz.length, params.noteOffsetsSec.length);
      pillarMap.set(pillar, params);
    }
    assert.equal(pillarMap.get("berserk")!.waveform, "sawtooth");
    assert.notDeepEqual(
      pillarMap.get("berserk")!.chordNotesHz,
      pillarMap.get("drama")!.chordNotesHz
    );
    assert.notDeepEqual(
      pillarMap.get("hoarder")!.chordNotesHz,
      pillarMap.get("guardian")!.chordNotesHz
    );

    // v0.5.0 live multiplayer pure helpers
    assert.equal(computeMatchFoundParams().durationSec, 0.38);
    assert.equal(computeCountdownTickParams(false).urgent, false);
    assert.equal(computeCountdownTickParams(true).urgent, true);
    assert.ok(computeCountdownTickParams(true).secondaryTickHz !== null);
    assert.equal(computeOpponentLockedParams().durationSec, 0.16);
    assert.equal(computeEmotePopParams().durationSec, 0.14);
  });

  test("schedules all 6 v1.0.0 cues cleanly through DynamicsCompressorNode with zero ramp errors and full mute/headless compliance", async () => {
    // Headless null-context + standalone function safety
    const headless = createAudioEngine({ createContext: null, visibilityDoc: null });
    assert.doesNotThrow(() => {
      headless.playStrikeSlash();
      headless.playStrikeSlash(true);
      headless.playDodgeParry();
      headless.playDodgeParry(true);
      headless.playPeachHeal();
      headless.playEspressoBoost();
      headless.playWardShatter();
      headless.playAssistSkill();
      for (const p of ALL_PILLARS) headless.playAssistSkill(p);
      headless.playMatchFound();
      headless.playCountdownTick();
      headless.playCountdownTick(true);
      headless.playOpponentLocked();
      headless.playEmotePop();
      headless.dispose();

      // Standalone exports also safely no-op in headless Node/Bun without AudioContext
      playStrikeSlash();
      playStrikeSlash(true);
      playDodgeParry();
      playDodgeParry(true);
      playPeachHeal();
      playEspressoBoost();
      playWardShatter();
      playAssistSkill("berserk");
      playMatchFound();
      playCountdownTick(true);
      playOpponentLocked();
      playEmotePop();
    });

    const env = createMockAudioEnvironment();
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
    });
    await engine.unlock();

    // Verify voices -> masterGain -> DynamicsCompressorNode -> ctx.destination bus routing
    assert.equal(env.compressors.length, 1);
    const masterComp = env.compressors[0]!;
    const masterGain = env.gains[0]!;
    assert.equal(masterComp.threshold.value, -6);
    assert.equal(masterComp.ratio.value, 8);
    assert.ok(env.connections.some((c) => c.from === masterGain && c.to === masterComp));
    assert.ok(
      env.connections.some(
        (c) => c.from === masterComp && c.to === env.mockContext.destination
      )
    );

    // Mute blocks all 6 v1.0.0 cues + v0.5.0 cues completely
    engine.setMuted(true);
    const mutedOsc = env.oscillators.length;
    const mutedBuf = env.bufferSources.length;
    engine.playStrikeSlash(false);
    engine.playStrikeSlash(true);
    engine.playDodgeParry(false);
    engine.playDodgeParry(true);
    engine.playPeachHeal();
    engine.playEspressoBoost();
    engine.playWardShatter();
    for (const p of ALL_PILLARS) engine.playAssistSkill(p);
    engine.playMatchFound();
    engine.playCountdownTick(true);
    engine.playOpponentLocked();
    engine.playEmotePop();
    assert.equal(env.oscillators.length, mutedOsc);
    assert.equal(env.bufferSources.length, mutedBuf);

    // Unmute & verify synthesis richness and compressor bus routing
    engine.setMuted(false);

    const beforeNormalSlash = env.oscillators.length;
    engine.playStrikeSlash(false);
    const normalSlashOsc = env.oscillators.length - beforeNormalSlash;

    const beforeCritSlash = env.oscillators.length;
    engine.playStrikeSlash(true);
    const critSlashOsc = env.oscillators.length - beforeCritSlash;
    assert.ok(normalSlashOsc >= 2);
    assert.ok(critSlashOsc > normalSlashOsc); // +3 fiery harmonic ring voices

    const beforeManualDodge = env.oscillators.length;
    engine.playDodgeParry(false);
    const manualDodgeOsc = env.oscillators.length - beforeManualDodge;

    const beforeAutoDodge = env.oscillators.length;
    engine.playDodgeParry(true);
    const autoDodgeOsc = env.oscillators.length - beforeAutoDodge;
    assert.equal(manualDodgeOsc, 3); // E5, B5, F#6
    assert.equal(autoDodgeOsc, 5); // +2 cyber-radar pings

    const beforePeach = env.oscillators.length;
    engine.playPeachHeal();
    assert.ok(env.oscillators.length - beforePeach >= 10); // bubbles + warm pad + 4×2 healing chime

    const beforeEspresso = env.oscillators.length;
    engine.playEspressoBoost();
    assert.ok(env.oscillators.length - beforeEspresso >= 6); // 3 ice clinks + dual charge + lock ping

    const beforeWard = env.oscillators.length;
    engine.playWardShatter();
    assert.equal(env.oscillators.length - beforeWard, 10); // sub + 3 bronze gong + 6 shatter shards

    engine.playAssistSkill(); // default guardian
    for (const p of ALL_PILLARS) {
      const beforeAssist = env.oscillators.length;
      engine.playAssistSkill(p);
      assert.ok(env.oscillators.length - beforeAssist >= 8);
    }

    // Also run v0.5.0 live arena cues under strict param validator
    engine.playMatchFound();
    engine.playCountdownTick(false);
    engine.playCountdownTick(true);
    engine.playOpponentLocked();
    engine.playEmotePop();

    // Confirm voice nodes connect into masterGain -> DynamicsCompressorNode and ZERO negative/zero expRamp errors occurred
    assert.ok(
      env.connections.filter((c) => c.to === masterGain).length >= 20
    );
    assert.deepEqual(env.expRampErrors, []);
    for (const g of env.gains) {
      for (const ev of g.gain.events) {
        if (ev.op === "exp") {
          assert.ok(ev.value > 0);
        }
      }
    }

    engine.dispose();
  });
});


describe("v2.0 Holo-Unit Clash Charge, 4-Tier Verdict Impact, All-In Horn & Dao-Heart Pip Shatter", () => {
  const ALL_TIERS: readonly ClashImpactTier[] = [1, 2, 3, 4];
  const ALL_VERDICTS: readonly ClashVerdict[] = [
    "counter",
    "star",
    "standoff",
    "sudden_death",
  ];

  test("computes pure parameter curves for clash charge (rounds 1..8), 4-tier verdict impacts, All-In horn, and 9-pip Dao-Heart shatter scale", () => {
    // 1. Clash charge escalates monotonically across Rounds 1..8
    const chargeRounds = [1, 2, 3, 4, 5, 6, 7, 8].map((r) =>
      computeClashChargeParams(r)
    );
    for (let i = 0; i < chargeRounds.length; i++) {
      const cur = chargeRounds[i]!;
      assert.equal(cur.roundNumber, i + 1);
      assert.ok(cur.chargeEndHz > cur.chargeStartHz);
      assert.ok(cur.fifthEndHz > cur.fifthStartHz);
      assert.ok(cur.filterPeakHz > cur.filterStartHz);
      if (i > 0) {
        const prev = chargeRounds[i - 1]!;
        assert.ok(cur.chargeStartHz > prev.chargeStartHz);
        assert.ok(cur.arcBandpassHz > prev.arcBandpassHz);
        assert.ok(cur.filterPeakHz > prev.filterPeakHz);
        assert.ok(cur.peakGain > prev.peakGain);
        assert.ok(cur.durationSec > prev.durationSec);
      }
    }
    assert.equal(computeClashChargeParams(-2).roundNumber, 1);
    assert.equal(computeClashChargeParams(99).roundNumber, 8);
    assert.equal(computeClashChargeParams(Number.NaN).roundNumber, 1);

    // 2. Clash impact scales sub-drop & chord richness across tiers 1..4 for every verdict
    for (const verdict of ALL_VERDICTS) {
      const byTier = ALL_TIERS.map((t) => computeClashImpactParams(t, verdict));
      for (let i = 1; i < byTier.length; i++) {
        assert.ok(byTier[i]!.subStartHz > byTier[i - 1]!.subStartHz);
        assert.ok(byTier[i]!.subGain > byTier[i - 1]!.subGain);
        assert.ok(byTier[i]!.crackCutoffHz > byTier[i - 1]!.crackCutoffHz);
        assert.ok(byTier[i]!.peakGain > byTier[i - 1]!.peakGain);
        assert.ok(byTier[i]!.durationSec > byTier[i - 1]!.durationSec);
        assert.ok(
          byTier[i]!.chordNotesHz.length >= byTier[i - 1]!.chordNotesHz.length
        );
      }
    }

    // Distinct sonic signatures per verdict
    const counterT3 = computeClashImpactParams(3, "counter");
    const starT3 = computeClashImpactParams(3, "star");
    const standoffT3 = computeClashImpactParams(3, "standoff");
    const sdT3 = computeClashImpactParams(3, "sudden_death");

    assert.ok(counterT3.bladeSweepStartHz !== null);
    assert.equal(starT3.bladeSweepStartHz, null);
    assert.equal(standoffT3.bladeSweepStartHz, null);
    assert.ok(sdT3.bladeSweepStartHz !== null);
    assert.notDeepEqual(counterT3.chordNotesHz, starT3.chordNotesHz);
    assert.notDeepEqual(starT3.chordNotesHz, standoffT3.chordNotesHz);
    assert.notDeepEqual(standoffT3.chordNotesHz, sdT3.chordNotesHz);

    // 3. All-In war-horn parameters
    const horn = computeAllInHornParams();
    assert.deepEqual(horn.hornNotesHz, [73.42, 110.0, 146.83, 185.0]);
    assert.equal(horn.glideStartHz, 293.66);
    assert.equal(horn.glideEndHz, 587.33);
    assert.deepEqual(horn.sealChimeHz, [880.0, 1174.66]);
    assert.ok(horn.subStartHz > horn.subEndHz);
    assert.ok(horn.durationSec >= 0.5);

    // 4. Sequential Dao-Heart pip shatters (0..8, up to max 9 thunder stake) climb strictly upward
    const pipChain = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) =>
      computeSlotTriggerParams(idx, 1.0)
    );
    for (let i = 1; i < pipChain.length; i++) {
      assert.ok(
        pipChain[i]!.frequency > pipChain[i - 1]!.frequency,
        `expected pip ${i} (${pipChain[i]!.frequency}Hz) > pip ${i - 1} (${pipChain[i - 1]!.frequency}Hz)`
      );
    }
  });

  test("synthesizes playClashCharge, playClashImpact (4x4 matrix), playAllInHorn, and 9-pip playSlotTrigger chain with zero ramp errors", async () => {
    const headless = createAudioEngine({ createContext: null, visibilityDoc: null });
    assert.doesNotThrow(() => {
      for (let r = 1; r <= 8; r++) headless.playClashCharge(r);
      for (const t of ALL_TIERS) {
        for (const v of ALL_VERDICTS) {
          headless.playClashImpact(t, v);
        }
      }
      headless.playAllInHorn();
      for (let pip = 0; pip < 9; pip++) {
        headless.playSlotTrigger(pip, 1.0);
        headless.playSlotTrigger(pip, 1.25);
      }
      headless.dispose();

      // Standalone exports safely no-op in headless Node/Bun without AudioContext
      playClashCharge(3);
      playClashImpact(4, "counter");
      playClashImpact(4, "sudden_death");
      playAllInHorn();
    });

    const env = createMockAudioEnvironment();
    const engine = createAudioEngine({
      createContext: env.createContext,
      visibilityDoc: env.visibilityDoc,
    });
    await engine.unlock();

    // Mute blocks all v2.0 clash cues completely
    engine.setMuted(true);
    const mutedOsc = env.oscillators.length;
    const mutedBuf = env.bufferSources.length;
    engine.playClashCharge(4);
    for (const t of ALL_TIERS) {
      for (const v of ALL_VERDICTS) {
        engine.playClashImpact(t, v);
      }
    }
    engine.playAllInHorn();
    assert.equal(env.oscillators.length, mutedOsc);
    assert.equal(env.bufferSources.length, mutedBuf);

    // Unmute & verify synthesis across all rounds, tiers, verdicts, and All-In horn
    engine.setMuted(false);

    const beforeCharge = env.oscillators.length;
    const beforeChargeBuf = env.bufferSources.length;
    engine.playClashCharge(1);
    engine.playClashCharge(8);
    assert.equal(env.oscillators.length - beforeCharge, 6); // 3 oscillators per charge (sub + lead + fifth)
    assert.equal(env.bufferSources.length - beforeChargeBuf, 2);

    for (const v of ALL_VERDICTS) {
      const beforeT1 = env.oscillators.length;
      engine.playClashImpact(1, v);
      const t1Osc = env.oscillators.length - beforeT1;

      const beforeT4 = env.oscillators.length;
      engine.playClashImpact(4, v);
      const t4Osc = env.oscillators.length - beforeT4;

      assert.ok(t1Osc >= 4);
      assert.ok(t4Osc > t1Osc);
    }

    const beforeHorn = env.oscillators.length;
    const beforeHornBuf = env.bufferSources.length;
    engine.playAllInHorn();
    assert.equal(env.oscillators.length - beforeHorn, 12); // sub + 4*(saw+tri) + glide + 2 seal chimes
    assert.equal(env.bufferSources.length - beforeHornBuf, 1);

    for (let pip = 0; pip < 9; pip++) {
      engine.playSlotTrigger(pip, pip >= 6 ? 1.25 : 1.0);
    }

    // Hidden tab suspends and prevents any node scheduling
    env.visibilityDoc.setVisibility("hidden");
    const hiddenOsc = env.oscillators.length;
    engine.playClashCharge(5);
    engine.playClashImpact(4, "counter");
    engine.playAllInHorn();
    assert.equal(env.oscillators.length, hiddenOsc);

    assert.deepEqual(env.expRampErrors, []);
    for (const g of env.gains) {
      for (const ev of g.gain.events) {
        if (ev.op === "exp") {
          assert.ok(ev.value > 0);
        }
      }
    }

    engine.dispose();
  });
});
