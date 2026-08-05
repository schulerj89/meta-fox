# Audio Generation — Licenses & Reproducibility

## What was generated

- **4 music loops** (title + 3 missions): `public/audio/{title,m1,m2,m3}.ogg` (MP3 data, ~500 KB each, 30–32s seamless loops) via **ElevenLabs — POST https://api.elevenlabs.io/v1/music** with `prompt`, `music_length_ms`, `force_instrumental`.
- **9 SFX**: `public/audio/sfx_{fire,hit,lock,boost,roll,damage,pickup,surge,boss}.ogg` (~36 KB each, ~2.2s) via **ElevenLabs — POST https://api.elevenlabs.io/v1/sound-generation** with `text`, `duration_seconds`, `prompt_influence`.
- **4 portraits**: `public/portraits/{spark,halo,drift,jay}.png` via **OpenAI Images — POST https://api.openai.com/v1/images/generations** with `model: gpt-image-1`, `size: 1024x1024`.

All prompts are original compositions that do not reference any franchise. See `scripts/generate-audio.mjs` and `scripts/generate-portraits.mjs` for the exact non-infringing prompts.

## Model versions

- ElevenLabs music & SFX: API as documented Feb–Aug 2026 (endpoints above). No SDK version pinned; raw `fetch`.
- OpenAI images: `gpt-image-1` (GPT Image generation family, successor to DALL·E) — 2026 API.

## Licenses / terms

- ElevenLabs generated audio is owned by the account holder per ElevenLabs terms for generated content; no third-party samples are included.
- OpenAI generated images are owned by the user per OpenAI terms; usable for this local game.
- No stock, marketplace, or franchise audio/images are included.

## How to regenerate (secret-safe)

Secrets are injected via environment variables only — never read from files, never printed, never committed.

```bash
# PowerShell (secrets injected by your broker; do not hardcode)
$env:ELEVENLABS_API_KEY="ele_..."
npm run generate:audio        # writes public/audio/*.ogg + manifest.json

$env:OPENAI_API_KEY="sk-..."
npm run generate:portraits    # writes public/portraits/*.png + manifest.json
```

If keys are absent, the game falls back to synthesized WebAudio loops/tones and procedural Three.js portraits — no failure, no network call at gameplay.

## Verification

- `public/audio/manifest.json` and `public/portraits/manifest.json` list outputs with byte sizes and timestamps.
- At runtime, `AudioManager` probes each file with `fetch` + `decodeAudioData`; on failure it synthesizes — see `src/audio/AudioManager.ts:ensureSynth()`.
