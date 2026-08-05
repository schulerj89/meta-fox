#!/usr/bin/env node
// Generate small consistent portrait set via OpenAI Images (gpt-image-1 / GPT Image 2).
// Only runs if OPENAI_API_KEY is present. Uses env var, never writes secrets.
// If already generated or key missing, exits cleanly — Three.js procedural portraits are fallback.

import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('public/portraits');
fs.mkdirSync(OUT, { recursive:true });

const KEY = process.env.OPENAI_API_KEY || '';
if (!KEY){ console.log('[portraits] no OPENAI_API_KEY — skipping (Three.js portraits will be used)'); process.exit(0); }

const specs = [
  { file:'spark.png', prompt: 'Portrait of a young East Asian woman pilot, bright short bob, confident smile, teal flight suit with amber trim, soft sci-fi hangar background, painterly, half-body, original character, not based on any franchise' },
  { file:'halo.png',  prompt: 'Portrait of a calm bearded man pilot in his early 30s, warm brown skin, short cropped hair, steady gaze, navy flight suit, soft sci-fi hangar background, painterly, half-body, original character' },
  { file:'drift.png', prompt: 'Portrait of a nonbinary pilot with cool undercut, light olive skin, thoughtful expression, gray-teal flight suit, soft sci-fi hangar background, painterly, half-body, original character' },
  { file:'jay.png',   prompt: 'Portrait of an androgynous young pilot with short dark hair, determined expression, pearlescent flight suit with cyan trim, soft sci-fi hangar background, painterly, half-body, original character' },
];

for(const s of specs){
  const dest=path.join(OUT, s.file);
  if (fs.existsSync(dest) && fs.statSync(dest).size>4096){ console.log(`[portraits] exists ${s.file} — skip`); continue; }
  console.log(`[portraits] generating ${s.file} ...`);
  try{
    const r=await fetch('https://api.openai.com/v1/images/generations', {
      method:'POST',
      headers:{ 'Authorization': `Bearer ${KEY}`, 'Content-Type':'application/json' },
      body: JSON.stringify({ model: 'gpt-image-1', prompt: s.prompt, n:1, size:'1024x1024' }),
    });
    if(!r.ok){ const t=await r.text().catch(()=>''); console.log(`[portraits] ${s.file} failed ${r.status} ${t.slice(0,400)}`); continue; }
    const j=await r.json();
    const b64=j.data?.[0]?.b64_json;
    if(!b64){ console.log(`[portraits] ${s.file} no b64`); continue; }
    fs.writeFileSync(dest, Buffer.from(b64,'base64'));
    console.log(`[portraits] wrote ${s.file} (${fs.statSync(dest).size} bytes)`);
  } catch(e){ console.log(`[portraits] error ${s.file}: ${e.message}`); }
  await new Promise(r=>setTimeout(r, 900));
}
const files=fs.readdirSync(OUT).filter(f=>f.endsWith('.png')).map(f=> ({file:f, bytes: fs.statSync(path.join(OUT,f)).size}));
fs.writeFileSync(path.join(OUT,'manifest.json'), JSON.stringify({ generatedAt: new Date().toISOString(), model:'gpt-image-1', files }, null,2));
console.log('[portraits] done', files);
