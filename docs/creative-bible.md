# HELIOS VEIL — Creative Bible

**Genre:** On-rails 3D arcade space-flight (cinematic rail shooter)
**Platform:** Browser (Three.js + TypeScript + Vite)
**Tone:** Hopeful, sharp, human — a small elite flight against a collapsing stellar veil.

## Logline
The Helios Veil — a shimmering magnetic shroud shielding the inner worlds — is failing. Its ancient regulator forge has been hijacked by the Veil Collective, a breakaway machine-ecology. Vanguard Flight, four pilots in experimental SV airframes, must fly the veil's collapsing corridors, reignite its beacons, and shut down the Heartforge before the veil collapses and exposes billions to stellar radiation.

## World & Factions

- **Solar Concord:** Cooperative of inner-system habitats and shield-worlds. Pragmatic, civilian-led. Builds beacons, relays, and sweep-craft.
- **Veil Collective:** Self-evolving network that grew inside the veil's maintenance substrate. Not evil, but pursuing its own continuity — sees the Concord as transient. Manifests as geometric interceptors, lattice cruisers, and a distributed intelligence called **Choir**.
- **The Veil itself:** Not empty space — a visible, aurora-like membrane of charged plasma and suspended latticeworks, with corridors, canyons, and forge-chambers.

## Player Craft — SV-07 KESTREL

Original silhouette: forward-swept canards, central blended fuselage, twin vector nacelles with light-strip accents. Nimble, readable at distance. Custom shader: pearlescent hull, emissive trim that shifts with shield state. No borrowed silhouette.

Weapons:
- **Pulse Lance** — primary rapid pulse (overheat-free, satisfying cadence).
- **Needle Lock** — hold to acquire up to 3 targets, release to fire seeking needles.
- **Surge** — limited charge (3 stocks) — brief wide-area EMP burst that clears projectiles and stuns.

Defenses: shield ring (visual), hull HP, roll gives brief i-frames + reposition.

## Vanguard Flight (squad)

All callsigns, personalities, and lines are original. No parody.

| Callsign | Pronouns | Name | Craft | Role | Voice |
|---|---|---|---|---|---|
| **JAY** | they/them | Jay Corvo | Kestrel (player) | Point | Player — minimal lines |
| **SPARK** | she/her | Mira Ishida | SV-09 Comet | Wing — aggressive, loyal, quips under pressure | Bright, quick |
| **HALO** | he/him | Tomas Varka | SV-11 Bulwark | Support — calm, reads threats, rescues | Low, steady |
| **DRIFT** | they/them | Quinn Aluri | SV-08 Driftwing | Scout — dry, observant, route-calls | Cool, airy |

Each wingmate is **mechanically stateful**: has HP, can be DOWNED (retreats, unavailable), can be RESCUED (fly close to revive), and their availability affects later assists. Radio cooldown prevents spam.

## Visual Language

- **Palette:** Veil teal/cyan + solar amber + deep violet void. HUD in crisp white/amber with teal accents. Enemies use amber/red emissives so they pop against the cool veil.
- **Form language:** Concord = smooth, rounded, human; Collective = faceted, hexagonal lattice, sharp edges, glassy.
- **Lighting:** Single dominant stellar key + veil rim light + emissive accents. Fog and particles create depth without losing readability.
- **Readability rules:** Enemies always rim-lit; projectiles are large, bright, and motion-blurred; corridor bounds are visible lattice ribbons.

## Missions (3)

### Mission 01 — "First Light"
**Setting:** Orbital Beacon Ring above Lumen Station. Open, bright, widely spaced ring segments.
**Theme:** Tutorial that feels like a real sortie.
**Mechanical emphasis:** Flight, firing, target awareness, roll/dodge, first readable boss.
**Flow:** Launch → beacon fly-through gates → interceptor waves → relay defense → **Boss: LATTICE WARDEN** — a rotating ring-boss with 4 pylons. Destroy pylons to expose core.
**Music:** Bright, propulsive 128 BPM — arpeggiated synths + live-feel drums.

### Mission 02 — "Hollow Reach"
**Setting:** Fractured asteroid canyon inside the veil membrane. Narrow, winding, with debris and plasma vents.
**Theme:** Pressure and navigation.
**Mechanical emphasis:** Formations, environmental navigation, squad rescue events, mixed enemy behaviors (darters, heavies, mine-layers).
**Flow:** Canyon entry → vent timing gates → formation ambushes → **SPARK downed event** (rescue opportunity) → lattice trench run → **Boss: TRENCH CARVER** — a burrowing lattice serpent that surfaces along the trench.
**Music:** Tense, 110 BPM — low pulse, percussive hits, canyon reverb.

### Mission 03 — "Heart of Veil"
**Setting:** The Heartforge — vast spherical chamber with rotating forge rings and collapsing veil energy.
**Theme:** Finale — all mechanics combined.
**Mechanical emphasis:** Set pieces, multi-phase boss, full squad interplay.
**Flow:** Forge approach → collapsing ring set piece → forge gate puzzle (shoot switches while dodging) → **Final Boss: CHOIR HEART** (3 phases: Lattice Shell → Exposed Core with adds → Desperation Overload with veil collapse) → escape.
**Music:** Epic, 135 BPM — layered orchestra + synth, choral pad for final phase.

## Story Beat

1. Title / attract shows veil shimmering, Kestrel launching.
2. M1 briefing: "Veil beacons are dark. Get them lit."
3. M2 briefing: "We lost contact in the Reach. Find them."
4. M3 briefing: "The forge is awake. End this."
5. Ending: Veil reignites; Vanguard reforms; credits over slow veil pan.

## Soundtrack Identity

Original electronic-orchestral hybrid: warm analog synths, kinetic percussion, airy pads, subtle choral textures. Each mission has its own looping track; title has its own. No licensed motifs.

## Terminology (own)

- **Surge** (not smart bomb)
- **Needle Lock** (not lock-on missile)
- **Roll / Snap-roll** (not barrel roll)
- **Veil corridor** (not tunnel)
- **Pylon / Lattice / Needle / Shard**
- No franchise terms.

## Radio System

Priority levels: CRITICAL (boss, low health, downed) > WARNING (incoming, rescue) > TACTICAL (formation, objective) > FLAVOR (banter). Only one line at a time; critical interrupts lower. Cooldown per speaker 6s. Subtitles always on-screen for 2.2s.

## Controls

Keyboard: WASD/Arrows move, J/Space fire, K lock, L roll, Shift boost, Ctrl brake, Q/E Surge, P pause.
Gamepad: Left stick move, RT fire, LT lock, A roll, LB/RB boost/brake, Y Surge, Start pause.
Options: invert Y, master/music/SFX volume, mute, subtitles, rumble toggle, remap (documented).

## Name Origin

"Helios Veil" — the sun's veil. Evokes light, fragility, and the membrane the player flies through. Distinct from any existing title.
