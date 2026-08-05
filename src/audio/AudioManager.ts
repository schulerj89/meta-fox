export class AudioManager {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  musicGain: GainNode | null = null;
  sfxGain: GainNode | null = null;
  buffers = new Map<string, AudioBuffer>();
  musicSrc: AudioBufferSourceNode | null = null;
  private volumes = { master:0.85, music:0.7, sfx:0.85 };
  private baseMusicGain = 0.7;

  async init() {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC() as AudioContext;
    this.master = (this.ctx as AudioContext).createGain(); this.master.gain.value=this.volumes.master;
    this.musicGain = (this.ctx as AudioContext).createGain(); this.musicGain.gain.value=this.volumes.music*0.6;
    this.sfxGain = (this.ctx as AudioContext).createGain(); this.sfxGain.gain.value=this.volumes.sfx;
    this.musicGain.connect(this.master); this.sfxGain.connect(this.master); this.master.connect((this.ctx as AudioContext).destination);
    this.baseMusicGain = this.volumes.music;
    await this.loadManifest();
  }

  setVolumes(v:{master:number; music:number; sfx:number}) {
    this.volumes=v; this.baseMusicGain=v.music;
    if (this.master) this.master.gain.value=v.master;
    if (this.musicGain) this.musicGain.gain.value=v.music*0.6;
    if (this.sfxGain) this.sfxGain.gain.value=v.sfx;
  }
  setMusicVolume(v:number){ this.baseMusicGain=v; if(this.musicGain) this.musicGain.gain.value=v*0.6; }

  private async loadManifest(){
    if (!this.ctx) return;
    // try load known files, otherwise synthesize
    const files: Record<string,string> = {
      title: '/audio/title.ogg', m1:'/audio/m1.ogg', m2:'/audio/m2.ogg', m3:'/audio/m3.ogg',
      sfx_fire:'/audio/sfx_fire.ogg', sfx_hit:'/audio/sfx_hit.ogg', sfx_lock:'/audio/sfx_lock.ogg',
      sfx_boost:'/audio/sfx_boost.ogg', sfx_roll:'/audio/sfx_roll.ogg', sfx_damage:'/audio/sfx_damage.ogg',
      sfx_pickup:'/audio/sfx_pickup.ogg', sfx_surge:'/audio/sfx_surge.ogg', sfx_boss:'/audio/sfx_boss.ogg',
    };
    for(const [name, url] of Object.entries(files)){
      try{
        const r = await fetch(url, {cache:'no-store'});
        if (!r.ok) throw new Error(String(r.status));
        const ab = await r.arrayBuffer();
        const buf = await this.ctx!.decodeAudioData(ab.slice(0));
        this.buffers.set(name, buf);
      } catch {}
    }
    // synthesize fallback for any missing
    this.ensureSynth();
  }

  private ensureSynth(){
    if(!this.ctx) return;
    const synth = (name:string, fn:(ctx:AudioContext)=>AudioBuffer)=>{
      if (!this.buffers.has(name)) this.buffers.set(name, fn(this.ctx!));
    };
    synth('title', synthTitle); synth('m1', ()=>synthLoop(this.ctx!, 128, 0.18));
    synth('m2', ()=>synthLoop(this.ctx!, 110, 0.16)); synth('m3', ()=>synthLoop(this.ctx!, 135, 0.2));
    synth('sfx_fire', synthFire); synth('sfx_hit', synthHit); synth('sfx_lock', synthLock);
    synth('sfx_boost', synthBoost); synth('sfx_roll', synthRoll); synth('sfx_damage', synthDamage);
    synth('sfx_pickup', synthPickup); synth('sfx_surge', synthSurge); synth('sfx_boss', synthBoss);
  }

  playSfx(name:string, vol=1, rate=1){
    if(!this.ctx || !this.sfxGain) return;
    if(this.ctx.state==='suspended') this.ctx.resume();
    const buf=this.buffers.get(name) ?? this.buffers.get('sfx_hit'); if(!buf) return;
    const src=this.ctx.createBufferSource(); src.buffer=buf; src.playbackRate.value=rate;
    const g=this.ctx.createGain(); g.gain.value=vol;
    src.connect(g); g.connect(this.sfxGain!); src.start();
  }

  playMusic(name:string, loop=true, vol=0.7){
    if(!this.ctx || !this.musicGain) return;
    if(this.ctx.state==='suspended') this.ctx.resume();
    this.stopMusic();
    const buf=this.buffers.get(name); if(!buf) return;
    const src=this.ctx.createBufferSource(); src.buffer=buf; src.loop=loop;
    src.connect(this.musicGain); src.start(); this.musicSrc=src;
    this.musicGain.gain.value=vol*0.6;
  }
  stopMusic(){ try{ this.musicSrc?.stop(); }catch{} this.musicSrc=null; }
  duckMusic(amt:number, ms:number){
    if(!this.musicGain||!this.ctx) return;
    const g=this.musicGain.gain;
    const now=this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(Math.max(0.06, g.value*amt), now+0.08);
    g.linearRampToValueAtTime(this.baseMusicGain*0.6, now+ms/1000);
  }

  dispose(){ this.stopMusic(); try{ this.ctx?.close(); }catch{} }
}

// ——— synth helpers (deterministic, no external assets needed) ———

function synthLoop(ctx:AudioContext, bpm:number, intensity:number): AudioBuffer {
  const secPerBeat=60/bpm, bars=8, beats=4, totalBeats=bars*beats, len=Math.floor(ctx.sampleRate*totalBeats*secPerBeat);
  const buf=ctx.createBuffer(2, len, ctx.sampleRate);
  for(let ch=0;ch<2;ch++){ const d=buf.getChannelData(ch); for(let i=0;i<len;i++){ const t=i/ctx.sampleRate; const beat=t/secPerBeat; const bar=Math.floor(beat/beats); const inBar=beat%beats; let s=0; s+=Math.sin(2*Math.PI*110*t)*0.08*Math.max(0, Math.sin(Math.PI*inBar)); s+=Math.sin(2*Math.PI*220*t* (1+0.02*Math.sin(t*0.7)))*0.05; s+= (Math.random()-0.5)*0.015*intensity; const side= ch===0? 0.03*Math.sin(2*Math.PI*0.5*t): -0.03*Math.sin(2*Math.PI*0.5*t); d[i]=(s+side)*0.55; }
    // simple fade in/out to loop cleanly
    const fade=Math.floor(ctx.sampleRate*0.02); for(let i=0;i<fade;i++){ const k=i/fade; d[i]*=k; d[len-1-i]*=k; }
  }
  return buf;
}
function synthTone(ctx:AudioContext, freq:number, dur:number, type:OscillatorType='sine', gain=0.4): AudioBuffer {
  const len=Math.floor(ctx.sampleRate*dur); const buf=ctx.createBuffer(1,len,ctx.sampleRate); const d=buf.getChannelData(0);
  for(let i=0;i<len;i++){ const t=i/ctx.sampleRate; const env=Math.exp(-t*6)*(1 - t/dur*0.3); d[i]=Math.sin(2*Math.PI*freq*t)*env*gain + (Math.random()-0.5)*0.02*env; }
  return buf;
}
function synthTitle(ctx:AudioContext){ return synthLoop(ctx, 96, 0.14); }
function synthFire(ctx:AudioContext){ return synthTone(ctx, 820, 0.09, 'square', 0.35); }
function synthHit(ctx:AudioContext){ return synthTone(ctx, 180, 0.18, 'sine', 0.5); }
function synthLock(ctx:AudioContext){ return synthTone(ctx, 1200, 0.12, 'sine', 0.35); }
function synthBoost(ctx:AudioContext){ return synthTone(ctx, 220, 0.35, 'sawtooth', 0.28); }
function synthRoll(ctx:AudioContext){ return synthTone(ctx, 440, 0.22, 'triangle', 0.32); }
function synthDamage(ctx:AudioContext){ return synthTone(ctx, 90, 0.4, 'sawtooth', 0.45); }
function synthPickup(ctx:AudioContext){ return synthTone(ctx, 880, 0.28, 'sine', 0.4); }
function synthSurge(ctx:AudioContext){ return synthTone(ctx, 60, 0.6, 'sine', 0.6); }
function synthBoss(ctx:AudioContext){ return synthTone(ctx, 55, 0.8, 'sawtooth', 0.5); }
