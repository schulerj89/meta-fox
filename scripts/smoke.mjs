#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
const dist = path.resolve('dist/index.html');
if (!fs.existsSync(dist)){ console.error('[smoke] dist missing — run build first'); process.exit(1); }
const jsFiles=fs.readdirSync('dist/assets').filter(f=>f.endsWith('.js'));
let bundle='';
for(const f of jsFiles) bundle+=fs.readFileSync(path.join('dist/assets',f),'utf-8');
const checks=[
  ['HELIOS title', bundle.includes('HELIOS')],
  ['mission data', bundle.includes('Hollow Reach') || bundle.includes('HOLLOW') || bundle.includes('choir')],
  ['Three.js', bundle.includes('THREE') || bundle.includes('three')],
  ['bundle non-empty', bundle.length > 100000],
];
console.log('[smoke] checks:');
for(const [name, ok] of checks) console.log(`  ${ok?'PASS':'FAIL'} ${name}`);
if (checks.some(([,ok])=>!ok)){ console.error('[smoke] FAILED'); process.exit(1); }
console.log('[smoke] PASS');
