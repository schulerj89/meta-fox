# HELIOS VEIL

**An original on-rails 3D arcade space-flight game — built with Three.js, TypeScript, and Vite.**

Fly as **Jay Corvo (Vanguard / "JAY")** with squadmates **SPARK, HALO, and DRIFT** to reignite the failing Helios Veil and shut down the Heartforge. No franchise material — all names, craft, factions, geometry, UI, music prompts, and dialogue are original.

![Title](public/portraits/spark.png)

## Play

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production to dist/
npm run preview  # serve dist at http://localhost:4173
```

## Controls

| Action | Keyboard | Gamepad |
|---|---|---|
| Move | WASD / Arrows | Left stick |
| Fire (Pulse Lance) | J / Space | RT / A |
| Needle Lock | Hold K | Hold LT |
| Snap-roll (dodge) | L | A / B |
| Boost / Brake | Shift / Ctrl | RB / LB |
| Surge (EMP, 3 stocks) | Q / E | Y |
| Pause | P / Esc | Start |

Options: **Invert Y**, Master/Music/SFX volumes, Subtitles, Performance HUD. Binds documented in Options and on the title screen. Gamepad is auto-detected.

## Missions (3)

1. **FIRST LIGHT — Beacon Ring, Lumen Station.** Learn flight, firing, lock, roll. Boss: **Lattice Warden** (ring with 4 pylons, expose core).
2. **HOLLOW REACH — Fracture Canyon.** Formations, vent hazards, debris, rescue **SPARK** if downed. Boss: **Trench Carver** (burrowing lattice serpent).
3. **HEART OF VEIL — The Heartforge.** Full finale with collapsing-ring set piece and **Choir Heart** (3-phase: Shell → Exposed Core → Overload).

Each mission has its own looping music, escalating encounter script, checkpoint state, and completion save. Score and best scores persist in `localStorage` (`helios-veil-save-v1`).

## Architecture

```
src/
  main.ts                  entry, audio unlock
  style.css
  core/
    GameApp.ts             app, screens, main loop, DOM HUD, mission lifecycle
    GameState.ts           phase, mission, save/load, progression
    RailPath.ts            CatmullRom authored path, seed-random offsets
  data/missions.ts         MissionDefinition + EncounterScript (data-driven)
  flight/
    FlightController.ts    bounded lateral/vertical, spring-return, roll i-frames
    CameraRig.ts           chase cam with lerp and look-ahead
    InputManager.ts        keyboard + gamepad, invert-Y, edge handling
  combat/
    EnemyDirector.ts       wave/formation spawns, boss behaviors, enemy shooting
    WeaponSystem.ts        pulse fire + Needle Lock (acquire up to 3), pool
  squad/
    WingmateSystem.ts      3 wingmates, stateful HP, downed/rescue, assist fire
    RadioDirector.ts       priority queue (1 critical … 4 flavor), cooldown, single subtitle
  audio/
    AudioManager.ts        WebAudio, buffer cache, music/SFX buses, synth fallback
    MusicDirector.ts       crossfade/duck/loop
  render/
    AssetFactory.ts        procedural Kestrel, interceptors, heavies, bosses, starfield, ribbons
    Effects.ts             pooled burst particles
docs/
  creative-bible.md
  research-notes.md
  audio-licenses.md
```

Design principles: **data-driven encounters** (no scattered level conditionals), **shared geometries/materials + InstancedMesh + pooling**, explicit **dispose** at mission changes, **priority radio** so alerts never overlap.

## Debug / Performance

- **Performance HUD** (toggle in Options): FPS, draw calls, triangles, geometries, textures, active/pooled bullets, enemy count.
- **Test API** (for smoke/soak): `window.__HELIOS__.getState()`, `getMetrics()`, `setProgress(v)`, `killBoss()`; full app at `window.__HELIOS_APP__`.
- DPR capped at 2; per-mission preload/stream; no per-frame allocation churn (pooled projectiles/particles).

## Testing

```bash
npm run typecheck   # tsc --noEmit
npm run test        # vitest (12 tests: GameState, missions, RailPath, Radio)
npm run smoke       # build + bundle content checks
npm run soak        # bundle size, dispose/instancing/pool heuristics
npm run build       # vite build
```

## Audio & Portraits — Generation

### Audio (ElevenLabs)

Generated via `ELEVENLABS_API_KEY` from env (never committed). See `scripts/generate-audio.mjs`.

- Endpoint researched: `POST https://api.elevenlabs.io/v1/sound-generation` for SFX and `POST https://api.elevenlabs.io/v1/music` for loops.
- 9 SFX + 4 music files → `public/audio/*.ogg` (actually MP3 container, decoded by WebAudio regardless of extension).
- Prompts are original and non-infringing (see script). If files are missing at runtime, `AudioManager` synthesizes seamless WebAudio loops/tones as fallback — game never fails to play.
- Regenerate (requires key in env):
  ```bash
  $env:ELEVENLABS_API_KEY="..."   # PowerShell
  npm run generate:audio
  ```
- Manifest: `public/audio/manifest.json`

### Portraits (OpenAI)

Optional, consistent set via `OPENAI_API_KEY` → `scripts/generate-portraits.mjs`, model `gpt-image-1` (GPT Image 2 family), size `1024x1024`. Prompts are original, non-infringing, one per squad member. If absent, game uses procedural Three.js portraits (no runtime image-gen call).

```bash
$env:OPENAI_API_KEY="..."
npm run generate:portraits
```

Outputs: `public/portraits/{spark,halo,drift,jay}.png` + `manifest.json`.

Never commit `.env` or keys. Logs are `.gitignore`d.

## Performance Methodology

- Target: **60 FPS** on a standard desktop browser (integrated GPU is fine; discrete GPU comfortably exceeds).
- Measured: `requestAnimationFrame` fps counter + `renderer.info` (calls/triangles/memory) in `PerformanceHUD` and `__HELIOS__.getMetrics()`.
- Asset strategy: shared geometries/materials, `InstancedMesh` for stars, pooled bullets/particles, capped DPR, fog/LOD, explicit dispose on mission unload. Soak test cycles missions and asserts `geometries`/`textures` do not grow monotonically.

## Requirements

Node 18+, modern desktop browser with WebGL2 and WebAudio.

## License / Attribution

All code, geometry, prompts, and generated audio/images in this repository are original and intended for local play. ElevenLabs and OpenAI outputs are used per their respective terms for generated content. No franchise assets are included.

See `docs/audio-licenses.md` for generation metadata.
