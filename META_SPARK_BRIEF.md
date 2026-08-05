# Autonomous build brief

You own this repository and must build, test, and ship a polished, locally runnable browser game.  Do not stop after planning, a prototype, isolated systems, placeholder art, or a status report.  Work autonomously until the complete experience is playable and all quality gates below are met.

## Product intent

Create an original, premium-feeling, on-rails 3D arcade space-flight game in Three.js.  It should capture the *genre-level* appeal of classic cinematic rail shooters: forward momentum, satisfying aerial combat, a small squad communicating in brief radio calls, escalating set pieces, and memorable boss encounters.  You—not the human—must invent the game's title, setting, faction names, player craft, flight team, enemies, levels, visual language, story, and soundtrack identity.  Establish those decisions in `docs/creative-bible.md` before implementation.

This is not a clone.  Research the genre and document sources/lessons in `docs/research-notes.md`, but do not use any franchise material as an asset or template.  Do not use the words/names/characters/planets/ships/dialogue/story, vehicle silhouettes, level routes or geometry, enemy formations, boss moves, visual language, music motifs, UI layouts, sound effects, voice performances, screenshots, or code from *Star Fox* or any other copyrighted game.  Do not prompt an image/audio model to imitate it.  Brief reactive in-flight radio dialogue is a genre convention, but every line, personality, portrait, sound, and term must be wholly original.

## Required playable scope

Implement a complete vertical game, not three disconnected tech demos:

1. A title/opening flow with original title treatment, attract-style opening, instructions, accessible options, and a true New Game path.
2. Exactly three authored missions, each with a distinct setting, own original music, unique mechanical emphasis, coherent beginning/middle/end, checkpoint/retry behavior, and a boss or climax.  Choose the names and creative details yourself.
   - Mission 1 teaches flight, firing, target awareness, dodging/rolling, and its first readable boss.
   - Mission 2 raises pressure through formations, environmental navigation, meaningful squad-rescue/assistance events, and mixed enemy behaviors.
   - Mission 3 is a full finale with set pieces and a multi-phase boss that tests all learned mechanics.
3. A satisfying ending, post-mission summary/score, credits, return to title, pause/resume, defeat/retry, and a persistent local progression/save system suitable for a small game.
4. Keyboard and gamepad control, clear in-game control hints, pause/remap or at least documented configurable bindings, invert-Y, accessibility-conscious subtitles, and an option to mute/adjust music and SFX.

The core flight must feel responsive: bounded lateral/vertical freedom inside a readable corridor, authored forward travel with graceful return-to-course behavior, smooth camera response, primary fire, lock-on or target prioritization, evasive roll, boost, brake, damage/shield states, pickups or recoveries, score, and a distinct limited high-impact ability.  Make the handling and terminology your own.  Combat must include varied enemy roles, telegraphed attacks, projectiles, collision feedback, hit effects, damage feedback, a readable HUD, and bosses with understandable phases.

Squadmates must matter mechanically, not just decorate the screen: stateful health/availability, assist or rescue events, reactive dialogue, and mission-to-mission consequences.  Build a priority-based radio system so critical gameplay alerts interrupt flavor lines, lines never overlap, events have cooldowns, and subtitles are always legible.  Write concise original calls appropriate to the events; never parody or mimic existing characters.

## Architecture and maintainability

Use a modern local TypeScript + Vite + Three.js stack.  Keep gameplay data-driven and split into focused, composable classes/modules—not a monolith and not scattered one-off level conditionals.  A strong baseline includes equivalents of:

- `GameState` / `GameApp`, `MissionDirector`, `MissionDefinition`, `RailPath`, `EncounterScript`, and level transition/resource-scope management;
- `FlightController`, player craft, input, camera, targeting, weapon/projectile, damage, pickup, and HUD systems;
- `EnemyDirector`, reusable enemy/boss behavior components, projectile/entity pooling, and collision proxies;
- `WingmateSystem`, `RadioDirector`, dialogue triggers, subtitle UI, `MusicDirector`, and `AudioManager`;
- `AssetFactory`/registry for procedural meshes, materials, particles, and asset ownership; and
- a user-visible `PerformanceHUD` plus an automated test/debug API.

Put mission layouts, encounter waves, dialogue triggers, and tunable mechanics in readable configuration/data files.  Use clear ownership and explicit disposal at mission changes.  Include an architecture overview and extension notes in the README.

## Original assets, art, and audio

Create a cohesive original art direction, not a primitive-only demo.  Build the player craft, squad craft, enemies, bosses, environments, hazards, effects, and title presentation as original Three.js procedural geometry/material/texture systems.  Favor reusable factories, shared materials, instancing, custom shader/CanvasTexture details, and clever composition.  No downloaded models, stock art, marketplace assets, copied files, or external gameplay art services.

You have `ELEVENLABS_API_KEY` and `OPENAI_API_KEY` injected into the session environment by the local Windows secret broker.  Never read key files, print credentials, write credentials to source/config, commit secrets, or make browser-runtime requests using any secret.

- Research the currently documented ElevenLabs APIs rather than guessing endpoints.  Use them to generate and save wholly original delivery-ready audio files: an original looping title track, one distinct looping music track for each mission, and a polished SFX set (weapon fire, impacts, lock/alert, boost, roll, damage, pickup, UI, radio chirps, boss cues, and ambience).  Design the `MusicDirector` to transition/duck/loop cleanly and make all audio work locally after generation.
- Decide whether generated character portraits materially improve the game.  If they do, research the supported OpenAI image generation API and use the user's requested GPT Image 2 model through `OPENAI_API_KEY` to create a small, consistent, original portrait set.  Save only generated outputs and metadata needed for reproducibility; do not call it at game runtime.  If Three.js-rendered portraits achieve the desired result better, do not fabricate a need for image generation.
- Document the generation commands, model/version choices, prompts at a non-infringing high level, output licenses/attribution notes as applicable, and how to regenerate assets without exposing credentials.

## Performance and production quality

The game must run locally in a standard desktop browser at a sustained 60 FPS target.  Deliver a rich visual and audio experience rather than a tiny low-memory proof of concept, but never intentionally waste RAM or allow memory leaks.  Asset richness must be justified and measured: preload/stream per mission, use shared geometry/materials and `InstancedMesh` for repeated stars, debris, asteroids, bullets, and effects; pool high-churn entities; cap device pixel ratio sensibly; use LOD/culling; avoid per-frame allocations; and explicitly dispose mission-owned geometry, materials, textures, render targets, and audio resources.

Expose live metrics through the debug/performance overlay and a stable test API: FPS/frame time, draw calls, triangles, geometries, textures, active/pool counts, loaded asset IDs, asset errors, and mission/game state.  Add a soak test that cycles missions/restarts and proves resource counters stabilize instead of monotonically growing.  Treat 60 FPS as a player-visible target; do not claim it solely from a headless timing number.

Avoid visual shortcuts: no blank menus, static screenshots pretending to be gameplay, placeholder boxes as final enemy/boss art, unimplemented buttons, unplayable scripted "missions," fake telemetry, invisible collision hazards, or cosmetic effects that hide broken combat.  Build all three missions to complete in a normal playthrough.

## Verification, repository, and handoff

1. Install dependencies reproducibly and add complete npm scripts for development, typecheck, lint, unit/functional tests, build, browser smoke/e2e testing, performance/soak checks, and any asset-generation tasks.
2. Run every applicable script.  Use real browser captures from deterministic debug/test poses to inspect title, HUD, all three mission gameplay spaces, squad/radio UI, bosses, pause/options, defeat/retry, and ending.  Fix visible readability, clipping, HUD overlap, missing assets, and interaction defects you find.
3. Include a concise README: original game title, screenshots/GIFs if practical, requirements, local install/run instructions, controls, mission overview, architecture, debug tools, testing commands, performance methodology, and asset regeneration instructions that preserve secret safety.
4. Keep the repository clean.  Add a robust `.gitignore` that excludes dependencies, build output as appropriate, API logs, generated debug artifacts, and all secret files.  Commit the finished implementation to the existing `main` branch with an intentional commit message and push it to `origin` (`https://github.com/schulerj89/meta-fox.git`).
5. End only after reporting the invented game title, the actual files/assets generated, verification commands and results, measured performance evidence/caveats, the final commit hash, and push status.

You may use subagents for independent research, asset work, review, or QA if that increases quality, but integrate and verify their results yourself.  Make concrete decisions proactively; do not ask the user to choose the title or substitute a plan for implementation.
