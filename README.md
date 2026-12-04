# VOLT CIRCUIT

> Black-gold silicon wafer holographic deckbuilder featuring interactive **WebGL2 3D booster pack ripping**, a **4-slot series circuit press-your-luck combat engine**, and **procedural WebAudio synthesis**.

## Features

- **WebGL2 3D Booster Caskets (`src/pack3d.ts`)**: Rotate 360° in real time to inspect metallic wafer foil shaders, swipe across the gold seal to rip open packs, and slow-peel holographic unit cards.
- **4-Slot Series Circuit Combat (`src/engine.ts`, `src/clash.ts`)**: Wire 4 archetype units in series (`1 ▸ 2 ▸ 3 ▸ 4`). Draw white surge bolts to cascade multipliers left-to-right into your reactor pool while managing red overload alerts (3 alerts = 429 pressure bust). Bank at any time or deploy Phase Filter to push your luck.
- **16 Archetypes Across 4 Circuit Pillars (`src/data/archetypes.ts`)**: Combine Fury, Surge, Shield, and Breaker units; matching archetypes fuse into ★2 and ★3 overclock tiers.
- **Zero-Asset Procedural Audio (`src/audio.ts`)**: Synthesized metallic pack tear sweeps, harmonic slot-cascade arpeggios, sub-bass impacts, and dynamics compression built purely on WebAudio.
- **Standalone HTML5 / WebGL2 Build**: Zero external runtime dependencies, runs smoothly in any modern desktop or mobile browser.

## Development

```bash
npm install
npm run dev        # Start local Vite dev server
npm test           # Run Vitest unit & Monte Carlo balance tests
npm run build      # Typecheck + production bundle into dist/
```

## Roadmap

- GPU-accelerated WebGL2 shader profiling & particle pass optimization
- Large-scale Monte Carlo balance telemetry & automated browser playtesting
- Mobile touch ergonomics & full multi-language localization
- Real-time multiplayer arena relay & desktop packaging
