# Research Notes — Genre Study for HELIOS VEIL

Sources consulted (genre-level lessons, no franchise material reused):

- General rail-shooter design: on-rails forward momentum with bounded lateral play; readability via corridor markers and lead indicators; camera that lags slightly for feel but stays readable.
- Cinematic squad shooters: brief radio interplay timed to gameplay events; wingmate state as mechanical consequence rather than cosmetic; priority/queue system to avoid overlap.
- Arcade flight tuning: return-to-center spring, soft bounds, roll as both dodge and reposition, boost/brake as commitment choices rather than always-on speed.
- Three.js performance: InstancedMesh for repeated stars/debris/projectiles; shared geometries/materials; pooled entities; capped DPR; explicit dispose on mission unload.
- Audio for browser games: WebAudio with loop crossfade and ducking; SFX via pooled audio nodes; generated loops that are truly seamless (zero-cross + tempo-locked length).

## Lessons applied

1. **RailPath abstraction:** Author a CatmullRom curve plus animated offset; player X/Y is bounded freedom inside corridor ribbons. Forward progress is authored, not physics.
2. **EncounterScript as data:** Waves defined by {t, pattern, count, params} — keeps missions composable and avoids scattered level conditionals.
3. **Telegraphing:** Boss phases show wind-up emissive flash + audio cue 0.6s before attack; projectiles spawn with slight lead and are larger than realistic scale.
4. **Squad rescue loop:** Downed → rescue-zone → revived at half HP → affects later assist frequency. Visible, testable, non-trivial.
5. **Radio queue:** Priority interrupt, per-speaker cooldown, single subtitle line. Prevents wall of text and overlapping audio.
6. **Procedural art:** Reuse a small set of faceted primitives with vertex jitter + shared materials; custom CanvasTexture for hull detail rather than downloaded textures.
7. **No mimicry:** All names, geometry, palettes, HUD layouts, and SFX are original compositions. Prompts for any generative audio/image avoid franchise terms entirely.

## What we are NOT doing

- No franchise ships, characters, planets, routes, formations, boss moves, UI layouts, or audio motifs.
- No image/audio prompts that reference any franchise.
- No downloaded models/textures/marketplace assets.
