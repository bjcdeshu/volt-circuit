# VOLT CIRCUIT — Product Context & Autonomous Evolution Contract (`product.md`)

## 1. Product Overview & Live Deployment
**VOLT CIRCUIT** is a standalone HTML5 / TypeScript / WebGL2 holographic silicon-wafer deckbuilder featuring interactive **3D foil booster pack ripping**, a **4-slot series circuit press-your-luck combat engine**, and **100% procedural WebAudio sound synthesis**.

- **Repository**: `https://github.com/bjcdeshu/volt-circuit`
- **Live Continuous Deployment**: Every merge into `main` automatically runs tests, builds `./dist`, and deploys live to **GitHub Pages** via `.github/workflows/pages.yml`.
- **Core Stack**: TypeScript `5.9`, Vite `6`, Vitest `3`, raw WebGL2 shaders (`src/pack3d.ts`), SVG/Canvas visual effects (`src/art.ts`, `src/talisman-art.ts`, `src/vfx.ts`), deterministic PRNG (`src/rng.ts`), and WebAudio synthesis (`src/audio.ts`). Zero external runtime npm dependencies and zero binary image/audio assets.

---

## 2. Mandatory Sandbox Verification Gates (Every PR Must Pass)
Before opening any Pull Request, verify cleanly in a Node.js `>= 20` environment:

```bash
npm ci
npm run typecheck
npm test
npm run build
```

All existing and newly added Vitest suites (`test/engine.test.ts`, `test/audio.test.ts`, and any new test files) **must pass 100%**, including the **Monte Carlo Balance Gates**:
- All 12 ordered mono-pillar matchups (`berserk`, `drama`, `hoarder`, `guardian`) must maintain **`>= 22%` win rate** at both `★1` and `★2` with **zero draws** (no hard rock-paper-scissors deadlocks).
- Seeded runs and combat replays (`replayRun`, `src/rng.ts`) must remain deterministic.

---

## 3. Architectural & Aesthetic Invariants (Hard Guardrails)
1. **100% English Localization**: All UI labels, card names, skills, anomalies, tutorials, and combat logs across `src/strings.json` and `src/data/*` must remain clean, idiomatic English.
2. **Black-Gold Silicon Wafer Aesthetic**: Preserve the dark obsidian server-rack palette (`#05070e`–`#151d34`), gold PCB traces (`#c9a45c`), cyan telemetry highlights (`#7fd1c1`), and `429` overload red (`#b8332a`).
3. **Zero Native Unicode Emojis & Zero External Binary Assets**: Never introduce raw Unicode emojis in UI or cards (use custom crisp inline SVG / Canvas / WebGL2 visuals only), and keep audio 100% procedural via WebAudio (`src/audio.ts`).
4. **CSP-Clean DOM Hygiene**: Prefer CSS classes, stylesheets (`src/style.css`, `src/holo.css`), Canvas/WebGL2, and Web Animations API over unsafe dynamic inline `style="..."` string concatenation.

---

## 4. Autonomous Game Development Priorities (Standing Objectives)
Stitch Loop is empowered to act as **autonomous lead gameplay designer and systems engineer** for VOLT CIRCUIT—continuously evolving depth, replayability, game feel, and polish through focused, well-tested PRs:

### Priority A — Roguelite Run Depth, Boss Encounters & Daily Challenge Modes
- Expand PvE campaign / Endless Tribulation progression (`src/engine.ts`, `src/clash.ts`, `src/data/`) with distinct AI opponent tactical profiles, multi-phase boss circuit modifiers/anomalies, and meaningful mid-run draft synergies across the 16 archetypes (`★1 → ★2 → ★3` overclock fusions).
- Add a **Daily Seeded Challenge** & shareable run seed / post-run summary card so players can compete on identical RNG seeds and review turn-by-turn voltage peaks.
- Every gameplay addition must include deterministic Vitest coverage and pass Monte Carlo viability checks.

### Priority B — Combat Clarity, Causal Telemetry & First-Run Onboarding
- Make the 4-slot series circuit (`1 ▸ 2 ▸ 3 ▸ 4`) immediately intuitive to new players without walls of text: clear visual pulse breakdown when white surge bolts cascade multipliers left-to-right, unmistakable warning tension at 2/3 red overload alerts before a `429` pressure bust, and clear tactical affordances for **Bank**, **Phase Filter**, and **Pre-Pull Slot Drag-Reordering**.
- Add lightweight local persistent **Collection Codex & Run History Telemetry** (`localStorage` with schema versioning and safe fallback) tracking unlocked `★3` archetypes, win streaks, highest single-volley voltage, and bust rates.

### Priority C — WebGL2 Visual Juice, Procedural Audio & Mobile/Accessibility Polish
- Optimize `src/pack3d.ts` WebGL2 shader frame pacing, DPR scaling, and `webglcontextlost` / `webglcontextrestored` resilience across desktop and mobile GPUs.
- Enrich `src/audio.ts` procedural WebAudio feedback (distinct harmonic pitch scaling per cascade chain, crisp filter arming cues, non-fatiguing master limiter).
- Improve mobile portrait/landscape touch ergonomics (smooth touch drag-to-reorder slots, comfortable tap targets) and full keyboard navigation / ARIA live announcements (`Space` pull, `Enter`/`S` bank, `F` phase filter, arrow-key slot inspection).
