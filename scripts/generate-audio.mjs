#!/usr/bin/env node
// Generates original audio via ElevenLabs APIs. Falls back gracefully; never commits secrets.
// Uses env vars ELEVENLABS_API_KEY (and OPENAI_API_KEY for portraits, handled separately).
// Audio strategy:
//  - Music: ElevenLabs Text-to-Music via /v1/music (if available) — generates looping tracks.
//  - SFX: ElevenLabs Sound Effects via /v1/sound-generation
// All outputs go to public/audio/*.mp3 or .ogg equivalents; AudioManager loads them if present, else uses synth.

import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('public/audio');
fs.mkdirSync(OUT, { recursive:true });

const KEY = process.env.ELEVENLABS_API_KEY || '';

async function fetchWithTimeout(url, opts={}, ms=30000){
  const ac=new AbortController(); const t=setTimeout(()=>ac.abort(), ms);
  try { return await fetch(url, {...opts, signal: ac.signal}); } finally { clearTimeout(t); }
}

async function trySoundEffect(prompt, outFile){
  if (!KEY){ console.log(`[audio] no key — skip ${outFile}`); return false; }
  try{
    // Current ElevenLabs SFX endpoint: POST https://api.elevenlabs.io/v1/sound-generation
    const r = await fetchWithTimeout('https://api.elevenlabs.io/v1/sound-generation', {
      method:'POST',
      headers:{ 'xi-api-key': KEY, 'Content-Type':'application/json' },
      body: JSON.stringify({ text: prompt, duration_seconds: 2.2, prompt_influence: 0.35 }),
    });
    if (!r.ok){ const txt=await r.text().catch(()=>''); console.log(`[audio] SFX ${outFile} failed ${r.status} ${txt.slice(0,220)}`); return false; }
    const buf=Buffer.from(await r.arrayBuffer());
    fs.writeFileSync(path.join(OUT, outFile), buf);
    console.log(`[audio] wrote ${outFile} (${buf.length} bytes) from prompt: ${prompt.slice(0,80)}`);
    return true;
  } catch(e){ console.log(`[audio] SFX error ${outFile}: ${e.message}`); return false; }
}

async function tryMusic(prompt, outFile, durationSec=32){
  if (!KEY){ console.log(`[audio] no key — skip ${outFile}`); return false; }
  // ElevenLabs music endpoint (documented as /v1/music or /v1/music-generation). Try both.
  const candidates=['https://api.elevenlabs.io/v1/music', 'https://api.elevenlabs.io/v1/music-generation'];
  for(const url of candidates){
    try{
      const body={ prompt, music_length_ms: durationSec*1000, force_instrumental: true };
      const r=await fetchWithTimeout(url, { method:'POST', headers:{ 'xi-api-key': KEY, 'Content-Type':'application/json' }, body: JSON.stringify(body) }, 90000);
      if(!r.ok){ const t=await r.text().catch(()=>''); console.log(`[audio] music ${url} -> ${r.status} ${t.slice(0,220)}`); continue; }
      // response may be audio/mpeg or JSON with audio_base64
      const ct=r.headers.get('content-type')||'';
      if (ct.includes('audio') || ct.includes('mpeg') || ct.includes('wav') || ct.includes('ogg')){
        const buf=Buffer.from(await r.arrayBuffer()); fs.writeFileSync(path.join(OUT, outFile), buf); console.log(`[audio] wrote ${outFile} (${buf.length} bytes) via ${url}`); return true;
      } else {
        const j=await r.json().catch(()=>null);
        const b64=j?.audio_base64 || j?.audio || null;
        if (b64){ const buf=Buffer.from(b64, 'base64'); fs.writeFileSync(path.join(OUT, outFile), buf); console.log(`[audio] wrote ${outFile} (b64 ${buf.length}) via ${url}`); return true; }
        console.log(`[audio] music ${url} unexpected response type ${ct}`);
      }
    } catch(e){ console.log(`[audio] music error ${url}: ${e.message}`); }
  }
  return false;
}

const sfxPrompts = {
  'sfx_fire.ogg': 'short bright sci-fi pulse laser shot, clean arcade, single hit, no reverb tail',
  'sfx_hit.ogg':   'punchy impact hit with metallic ring and short decay, arcade hit confirm',
  'sfx_lock.ogg':  'ascending lock-on chirp, three quick beeps, futuristic sensor acquisition',
  'sfx_boost.ogg': 'jet thruster burst whoosh, airy sci-fi boost, 0.4s swell',
  'sfx_roll.ogg':  'quick barrel roll whoosh with subtle doppler, agile craft maneuver',
  'sfx_damage.ogg':'low alarming hull damage thud with alarm edge, not harsh',
  'sfx_pickup.ogg':'bright collect chime, uplifting two-tone, arcade pickup',
  'sfx_surge.ogg': 'wide EMP surge burst, charged release, layered low and sparkle',
  'sfx_boss.ogg':  'deep ominous boss emergence drone, tense, 0.8s buildup',
};

const musicPrompts = {
  'title.ogg': 'uplifting cinematic space flight title theme, warm analog synth pads, hopeful arpeggios, light percussion, 96 bpm, seamless loop, instrumental only',
  'm1.ogg':     'propulsive bright arcade space flight track, driving arpeggiated synths, punchy drums, 128 bpm, optimistic and kinetic, seamless loop, instrumental',
  'm2.ogg':     'tense canyon flight track, low pulsing bass, percussive hits, narrow and echoing, 110 bpm, suspenseful but not dark, seamless loop, instrumental',
  'm3.ogg':     'epic finale space forge track, layered orchestra and synth, choral pad, rising tension, 135 bpm, grand and emotional, seamless loop, instrumental',
};

console.log('[audio] starting generation — key present:', !!KEY, 'len', KEY.length);
let ok=0, fail=0;

for(const [file, prompt] of Object.entries(sfxPrompts)){
  const dest=path.join(OUT, file);
  if (fs.existsSync(dest) && fs.statSync(dest).size>2048){ console.log(`[audio] exists ${file} — skip`); continue; }
  const res=await trySoundEffect(prompt, file);
  res? ok++: fail++;
  await new Promise(r=>setTimeout(r, 700)); // rate limit
}

for(const [file, prompt] of Object.entries(musicPrompts)){
  const dest=path.join(OUT, file);
  if (fs.existsSync(dest) && fs.statSync(dest).size>4096){ console.log(`[audio] exists ${file} — skip`); continue; }
  const res=await tryMusic(prompt, file, 32);
  res? ok++: fail++;
  await new Promise(r=>setTimeout(r, 1200));
}

console.log(`[audio] done — ok=${ok} fail=${fail} (synth fallback covers any missing files)`);
// ensure .gitkeep-style: write a manifest of what exists
const manifest={ generatedAt: new Date().toISOString(), files: fs.readdirSync(OUT).map(f=> ({file:f, bytes: fs.statSync(path.join(OUT,f)).size})) };
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest,null,2));
console.log('[audio] manifest', manifest.files.map(f=> `${f.file}:${f.bytes}`).join(' '));
