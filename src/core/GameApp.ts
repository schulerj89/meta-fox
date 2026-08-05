import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { MusicDirector } from '../audio/MusicDirector';
import { GameState } from '../core/GameState';
import { RailPath } from '../core/RailPath';
import { getMission } from '../data/missions';
import { AssetFactory } from '../render/AssetFactory';
import { Effects } from '../render/Effects';
import { FlightController } from '../flight/FlightController';
import { CameraRig } from '../flight/CameraRig';
import { InputManager } from '../flight/InputManager';
import { EnemyDirector } from '../combat/EnemyDirector';
import { ProjectilePool, WeaponSystem } from '../combat/WeaponSystem';
import { WingmateSystem } from '../squad/WingmateSystem';
import { RadioDirector } from '../squad/RadioDirector';

export class GameApp {
  container: HTMLElement;
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  factory: AssetFactory;
  cameraRig: CameraRig;
  input: InputManager;
  flight!: FlightController;
  enemies: EnemyDirector;
  pool: ProjectilePool;
  weapons: WeaponSystem;
  wingmates: WingmateSystem;
  radio: RadioDirector;
  audio: AudioManager;
  music: MusicDirector;
  effects: Effects;
  state: GameState;
  rail!: RailPath;
  starfield!: THREE.InstancedMesh;
  corridor!: THREE.Group;
  gateMeshes: THREE.Mesh[] = [];
  pickups: THREE.Mesh[] = [];
  hazards: THREE.Mesh[] = [];

  // runtime
  progress = 0; // 0..1
  missionSpeed = 0.038; // progress per second
  elapsed = 0;
  score = 0;
  raf = 0;
  lastT = 0;
  pausedForMenu = false;
  subtitleEl!: HTMLElement;
  hudEl!: HTMLElement;
  perfEl!: HTMLElement;
  frameCount=0; lastFpsT=0; fps=60; drawCalls=0; tris=0;

  // for test API
  get debugApi() {
    return {
      getState: () => ({ phase: this.state.phase, mission: this.state.mission, progress: this.progress, score: this.score, fps: this.fps }),
      getMetrics: () => ({ fps: this.fps, drawCalls: this.drawCalls, tris: this.tris, geometries: (this.renderer.info.memory as any).geometries ?? 0, textures: (this.renderer.info.memory as any).textures ?? 0, activeBullets: this.pool.activeCount, enemies: this.enemies.enemies.length }),
      setProgress: (v:number)=>{ this.progress = THREE.MathUtils.clamp(v,0,1); },
      killBoss: ()=>{ if(this.enemies.boss) (this.enemies.boss.userData as any).hp=0; },
    };
  }

  constructor(container: HTMLElement, state: GameState){
    this.container=container; this.state=state;
    this.scene=new THREE.Scene();
    this.factory=new AssetFactory();
    this.renderer=new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio||1));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.05;
    container.appendChild(this.renderer.domElement);

    // lights
    this.scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x0a1020, 1.15));
    const dir=new THREE.DirectionalLight(0xfff1d0, 1.4); dir.position.set(18,28,12); this.scene.add(dir);
    const rim=new THREE.DirectionalLight(0x5ad2dc, 0.9); rim.position.set(-16,10,-20); this.scene.add(rim);

    this.cameraRig=new CameraRig(window.innerWidth/window.innerHeight);
    this.input=new InputManager(); this.input.invertY = state.save.invertY;
    this.audio=new AudioManager(); this.music=new MusicDirector(this.audio);
    this.effects=new Effects(this.scene);
    this.enemies=new EnemyDirector(this.scene, this.factory);
    this.pool=new ProjectilePool(this.scene);
    this.weapons=new WeaponSystem(this.pool);
    this.wingmates=new WingmateSystem(this.scene, this.factory);
    this.radio=new RadioDirector((line)=> this.showSubtitle(line));

    this.setupDOM();
    this.flight=new FlightController(this.factory, this.scene);
    this.wingmates.spawnDefaults();

    window.addEventListener('resize', ()=> this.onResize());
    // expose for tests/perf
    (window as any).__HELIOS__ = this.debugApi;
    (window as any).__HELIOS_APP__ = this;
  }

  private setupDOM(){
    this.container.innerHTML = '';
    const wrap=document.createElement('div'); wrap.id='canvas-wrap'; wrap.appendChild(this.renderer.domElement); this.container.appendChild(wrap);

    this.hudEl=document.createElement('div'); this.hudEl.className='hud-layer'; this.container.appendChild(this.hudEl);
    this.subtitleEl=document.createElement('div'); this.subtitleEl.className='subtitle'; this.subtitleEl.style.display='none'; this.container.appendChild(this.subtitleEl);
    this.perfEl=document.createElement('div'); this.perfEl.className='perf'; this.perfEl.style.display='none'; this.container.appendChild(this.perfEl);
  }

  async init(){
    await this.audio.init();
    this.audio.setVolumes(this.state.save.volumes as any);
    this.showTitle();
  }

  onResize(){
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.cameraRig.onResize(window.innerWidth/window.innerHeight);
  }

  // ——— screens ———
  showTitle(){
    this.state.setPhase('title');
    this.music.play('title');
    this.renderTitle();
    this.startLoop();
  }

  private renderTitle(){
    this.hudEl.innerHTML='';
    this.hudEl.classList.add('interactive');
    const el=document.createElement('div'); el.className='title-screen';
    el.innerHTML=`
      <div style="position:absolute;inset:0;pointer-events:none;opacity:0.18;background: radial-gradient(600px 400px at 30% 20%, #5ad2dc 0%, transparent 70%), radial-gradient(500px 380px at 80% 80%, #7b6cff 0%, transparent 70%)"></div>
      <div class="title-logo">HELIOS<span>VEIL</span></div>
      <div class="title-sub">Vanguard Flight — Hold the Veil</div>
      <div style="height:10px"></div>
      <div class="menu" id="main-menu"></div>
      <div style="font-size:11px;color:var(--muted);font-family:'JetBrains Mono',monospace;max-width:520px;text-align:center;line-height:1.5;margin-top:8px">
        Original on-rails arcade flight. No franchise material. Built with Three.js.<br>
        <span class="kbd">WASD</span> move &nbsp; <span class="kbd">J</span>/<span class="kbd">Space</span> fire &nbsp; <span class="kbd">K</span> lock &nbsp; <span class="kbd">L</span> roll &nbsp; <span class="kbd">Shift</span> boost &nbsp; <span class="kbd">Q</span> surge
      </div>
      <div style="font-size:10px;color:rgba(142,160,192,0.7);font-family:'JetBrains Mono',monospace;margin-top:6px">Gamepad supported — Left stick move, RT fire, LT lock, A roll, Y surge</div>
    `;
    this.hudEl.appendChild(el);
    const menu=el.querySelector('#main-menu') as HTMLElement;
    const addBtn=(label:string, cls:string, fn:()=>void)=>{ const b=document.createElement('button'); b.className='btn '+cls; b.textContent=label; b.onclick=fn; menu.appendChild(b); };
    addBtn('New Game — First Light', 'primary', ()=> this.startMission(1));
    const c2=document.createElement('button'); c2.className='btn'; c2.textContent='Continue — Hollow Reach' + (this.state.canPlay(2)?'':' (locked)'); c2.disabled=!this.state.canPlay(2); c2.onclick=()=> this.startMission(2); menu.appendChild(c2);
    const c3=document.createElement('button'); c3.className='btn'; c3.textContent='Finale — Heart of Veil' + (this.state.canPlay(3)?'':' (locked)'); c3.disabled=!this.state.canPlay(3); c3.onclick=()=> this.startMission(3); menu.appendChild(c3);
    addBtn('Options', '', ()=> this.showOptions());
    addBtn('Credits', '', ()=> this.showCredits());
    // quick start hint
    const hint=document.createElement('div'); hint.style.cssText='font-size:11px;color:var(--muted);font-family:JetBrains Mono,monospace;margin-top:4px;text-align:center'; hint.textContent='Press Space / A to start — First Light'; menu.appendChild(hint);
    const onKey=(e:KeyboardEvent)=>{ if(e.code==='Space'||e.code==='Enter'){ window.removeEventListener('keydown', onKey); this.startMission(1);} };
    window.addEventListener('keydown', onKey, { once:true });
  }

  private showOptions(){
    this.hudEl.innerHTML=''; this.hudEl.classList.add('interactive');
    const el=document.createElement('div'); el.className='overlay'; el.innerHTML=`
      <div class="overlay-card">
        <h2>Options</h2>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px"><input type="checkbox" id="opt-invert"> Invert Y</label>
        <label style="font-size:13px">Master <input type="range" id="opt-master" min="0" max="1" step="0.05" style="width:180px"></label>
        <label style="font-size:13px">Music <input type="range" id="opt-music" min="0" max="1" step="0.05" style="width:180px"></label>
        <label style="font-size:13px">SFX <input type="range" id="opt-sfx" min="0" max="1" step="0.05" style="width:180px"></label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px"><input type="checkbox" id="opt-sub"> Subtitles</label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px"><input type="checkbox" id="opt-perf"> Performance HUD</label>
        <div class="row"><button class="btn primary" id="opt-back">Back</button></div>
        <div style="font-size:11px;color:var(--muted);font-family:JetBrains Mono,monospace;line-height:1.5">
          Invert Y, volumes, subtitles, and perf HUD are local-only and persist.<br>
          Controls: WASD/Arrows, J/Space fire, K lock, L roll, Shift boost, Ctrl brake, Q/E surge, P pause.
        </div>
      </div>`; this.hudEl.appendChild(el);
    const s=this.state.save;
    (el.querySelector('#opt-invert') as HTMLInputElement).checked=s.invertY;
    (el.querySelector('#opt-master') as HTMLInputElement).value=String(s.volumes.master);
    (el.querySelector('#opt-music') as HTMLInputElement).value=String(s.volumes.music);
    (el.querySelector('#opt-sfx') as HTMLInputElement).value=String(s.volumes.sfx);
    (el.querySelector('#opt-sub') as HTMLInputElement).checked=s.subtitles;
    (el.querySelector('#opt-perf') as HTMLInputElement).checked=this.perfEl.style.display!=='none';
    el.querySelector('#opt-invert')!.addEventListener('change', e=>{ s.invertY=(e.target as HTMLInputElement).checked; this.input.invertY=s.invertY; this.persist(); });
    el.querySelector('#opt-master')!.addEventListener('input', e=>{ s.volumes.master=parseFloat((e.target as HTMLInputElement).value); this.audio.setVolumes(s.volumes as any); this.persist(); });
    el.querySelector('#opt-music')!.addEventListener('input', e=>{ s.volumes.music=parseFloat((e.target as HTMLInputElement).value); this.audio.setVolumes(s.volumes as any); this.persist(); });
    el.querySelector('#opt-sfx')!.addEventListener('input', e=>{ s.volumes.sfx=parseFloat((e.target as HTMLInputElement).value); this.audio.setVolumes(s.volumes as any); this.persist(); });
    el.querySelector('#opt-sub')!.addEventListener('change', e=>{ s.subtitles=(e.target as HTMLInputElement).checked; this.persist(); });
    el.querySelector('#opt-perf')!.addEventListener('change', e=>{ this.perfEl.style.display=(e.target as HTMLInputElement).checked?'block':'none'; });
    el.querySelector('#opt-back')!.addEventListener('click', ()=> this.renderTitle());
  }

  private showCredits(){
    this.hudEl.innerHTML=''; this.hudEl.classList.add('interactive');
    const el=document.createElement('div'); el.className='overlay'; el.innerHTML=`
      <div class="overlay-card" style="max-width:560px">
        <h2>HELIOS VEIL — Credits</h2>
        <div style="font-size:13px;line-height:1.7;color:var(--muted)">
          A wholly original arcade flight game. No franchise material.<br><br>
          <b style="color:var(--text)">Design & Code</b> — Vanguard Team<br>
          <b style="color:var(--text)">Art</b> — Procedural Three.js geometry, shared materials, instancing<br>
          <b style="color:var(--text)">Audio</b> — WebAudio synthesis + ElevenLabs-generated loops (see docs/audio-licenses.md)<br>
          <b style="color:var(--text)">World</b> — Helios Veil setting, Solar Concord, Veil Collective, SV airframes — all original<br><br>
          Built with Three.js, TypeScript, Vite. Runs locally at 60 FPS target.
        </div>
        <div class="row"><button class="btn primary" id="cr-back">Back to Title</button></div>
      </div>`; this.hudEl.appendChild(el);
    el.querySelector('#cr-back')!.addEventListener('click', ()=> this.renderTitle());
  }

  private persist(){ const { save } = this.state; try{ localStorage.setItem('helios-veil-save-v1', JSON.stringify(save)); }catch{} }

  startMission(id: 1|2|3){
    if (id>1 && !this.state.canPlay(id)){ this.showTitle(); return; }
    this.state.mission=id; this.state.setPhase('briefing');
    this.progress=0; this.elapsed=0; this.score=0; this.state.shield=100; this.state.hull=100; this.state.surge=3;
    this.flight.shield=100; this.flight.hull=100; this.flight.surgeCharges=3;
    this.flight.pos.set(0,0,0); this.flight.target.set(0,0,0);
    this.enemies.reset(); this.pool.clearAll(); this.effects.dispose(); this.radio.clear();
    this.gateMeshes.forEach(m=> this.scene.remove(m)); this.gateMeshes.length=0;
    this.pickups.forEach(m=> this.scene.remove(m)); this.pickups.length=0;
    this.hazards.forEach(m=> this.scene.remove(m)); this.hazards.length=0;

    const mission=getMission(id);
    this.rail=new RailPath(id*1337, 520);
    this.enemies.setMission(mission);
    // fog
    this.scene.fog = new THREE.Fog(mission.fog, 38, 210);
    (this.scene.background as any)=new THREE.Color(mission.fog);
    // starfield
    if (this.starfield) this.scene.remove(this.starfield);
    this.starfield=this.factory.makeStarfield(id===2? 650: 900); this.scene.add(this.starfield);
    if (this.corridor) this.scene.remove(this.corridor);
    this.corridor=this.factory.makeCorridorRibbons(560); this.scene.add(this.corridor);
    this.flight.mesh.visible=true;
    this.wingmates.spawnDefaults();
    this.music.play(mission.music as any);

    // briefing overlay
    this.hudEl.innerHTML=''; this.hudEl.classList.add('interactive');
    const el=document.createElement('div'); el.className='overlay';
    el.innerHTML=`<div class="overlay-card" style="max-width:560px">
      <div style="font-size:11px;letter-spacing:0.28em;color:var(--cyan);font-family:JetBrains Mono,monospace">MISSION 0${id} — ${mission.title}</div>
      <div style="font-size:13px;color:var(--muted)">${mission.subtitle}</div>
      <div style="height:1px;background:var(--line);margin:6px 0"></div>
      <div style="font-size:13px;line-height:1.6">${mission.briefing.map(l=>`<div>▸ ${l}</div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn primary" id="go">Launch — Space / A</button><button class="btn" id="back">Back</button></div>
    </div>`;
    this.hudEl.appendChild(el);
    const go=()=>{ this.state.setPhase('playing'); this.hudEl.innerHTML=''; this.hudEl.classList.remove('interactive'); this.radio.say('COMMAND', id===1?'Vanguard, you are go for launch.':'Vanguard, push through — we are with you.', 1, this.elapsed); };
    el.querySelector('#go')!.addEventListener('click', go);
    el.querySelector('#back')!.addEventListener('click', ()=> this.showTitle());
    const onKey=(e:KeyboardEvent)=>{ if(e.code==='Space'||e.code==='Enter'){ window.removeEventListener('keydown', onKey); go(); } if(e.code==='Escape'){ window.removeEventListener('keydown', onKey); this.showTitle(); } };
    window.addEventListener('keydown', onKey);
  }

  private showSubtitle(line: import('../squad/RadioDirector').RadioLine | null){
    if (!this.state.save.subtitles){ this.subtitleEl.style.display='none'; return; }
    if (!line){ this.subtitleEl.style.display='none'; return; }
    this.subtitleEl.innerHTML=`<div class="speaker">${line.speaker}</div><div>${line.text}</div>`;
    this.subtitleEl.style.display='block';
  }

  private startLoop(){
    cancelAnimationFrame(this.raf);
    this.lastT=performance.now(); this.lastFpsT=this.lastT;
    const loop=(now:number)=>{
      this.raf=requestAnimationFrame(loop);
      const dt=Math.min(0.033, (now - this.lastT)/1000); this.lastT=now;
      this.update(dt, now/1000);
      this.render();
      // fps
      this.frameCount++; if (now - this.lastFpsT > 500){ this.fps=Math.round(this.frameCount*1000/(now - this.lastFpsT)); this.frameCount=0; this.lastFpsT=now; }
    };
    this.raf=requestAnimationFrame(loop);
  }

  private update(dt:number, now:number){
    // global pause key
    if (this.input) this.input.update();
    if (this.state.phase==='title' || this.state.phase==='briefing' || this.state.phase==='credits') {
      // drift camera for attract
      this.cameraRig.update(dt, new THREE.Vector3(0,0, -this.elapsed*6), new THREE.Vector3());
      this.elapsed+=dt;
      // slight flight bob
      if (this.flight?.mesh) { this.flight.mesh.position.y = Math.sin(now*0.6)*0.35; this.flight.mesh.rotation.y = Math.sin(now*0.35)*0.14; }
      return;
    }
    if (this.input.btn.pause && this.state.phase==='playing'){
      // debounce
      this.state.setPhase('paused'); this.showPause(); return;
    }
    if (this.state.phase==='paused') return;
    if (this.state.phase!=='playing') return;

    this.elapsed+=dt;

    // flight
    const doRoll = this.input.btn.roll;
    const boosting=this.input.btn.boost, braking=this.input.btn.brake;
    this.flight.update(dt, this.input.axes[0], this.input.axes[1], boosting, braking, doRoll);
    if (doRoll && this.flight.rolling>0.88) this.audio.playSfx('sfx_roll', 0.6);
    if (boosting && Math.random()<0.06) this.audio.playSfx('sfx_boost', 0.22);

    // progress
    const spd = this.missionSpeed * (boosting?1.55: braking?0.52:1);
    this.progress = Math.min(0.995, this.progress + spd*dt);
    this.state.missionTime=this.elapsed;

    // camera
    this.cameraRig.update(dt, this.flight.pos, this.flight.vel);

    // weapons
    this.weapons.update(dt, { fire: this.input.btn.fire, lock: this.input.btn.lock }, this.flight.pos, this.enemies.enemies, ()=> this.audio.playSfx('sfx_lock',0.45));
    if (this.input.btn.fire && (this as any)._lastFire !== this.elapsed) {
      // fire sfx throttled by weapon cd — play when actually firing
    }
    // surge
    if (this.input.btn.surge && this.flight.surgeCharges>0){
      this.input.btn.surge=false; // consume once
      this.flight.surgeCharges--; this.state.surge=this.flight.surgeCharges;
      this.doSurge();
    }

    // enemies
    this.enemies.tick(this.progress, this.flight.pos, dt, (n)=>{ this.score+=n; }, (n)=> this.audio.playSfx(n as any,0.7));
    this.enemies.tryShoot(this.pool, this.flight.pos);

    // wingmates
    this.wingmates.update(dt, this.flight.pos, this.flight.roll);
    // rescue check — if SPARK downed in mission 2 around 0.54 progress, allow rescue
    if (this.progress>0.54 && this.progress<0.70){
      const rescued=this.wingmates.tryRescue(this.flight.pos);
      if (rescued){ this.score+=120; this.audio.playSfx('sfx_pickup',0.8); this.radio.say(rescued as any, 'Back in formation — thanks, Jay!', 1, this.elapsed); }
    }
    // wing assist fire
    const bossPos=this.enemies.boss?.position;
    if (bossPos) this.wingmates.assistFire(this.flight.pos, bossPos, (o,d)=> this.pool.fire(o,d,false,66));

    // projectiles
    this.pool.update(dt, this.enemies.enemies as any, this.flight.pos, (pos, hostile)=>{
      if (hostile){
        const hit=this.flight.takeDamage(14);
        if (hit){ this.effects.burst(pos, 0xff6b3a, 8); this.audio.playSfx('sfx_damage',0.65); this.music.duck(0.5, 420);
          this.state.shield=this.flight.shield; this.state.hull=this.flight.hull;
          if (Math.random()<0.35) this.radio.say('HALO','Jay, you are taking hits — evade!',1,this.elapsed);
          if (!this.flight.alive) this.onDefeat();
        }
      } else {
        this.effects.hitMark(pos); this.audio.playSfx('sfx_hit',0.55);
      }
      return true;
    });

    // player bullets sfx — simple edge
    if (this.weapons.isLocking) { /* lock tone handled */ }

    // pickups (spawn occasionally)
    if (Math.random()<0.004 && this.pickups.length<3){
      const m=new THREE.Mesh(new THREE.SphereGeometry(0.42,8,8), new THREE.MeshStandardMaterial({ color:0x5ad2dc, emissive:0x5ad2dc, emissiveIntensity:0.9 }));
      m.position.set((Math.random()-0.5)*10, (Math.random()-0.5)*5, this.flight.pos.z - 62 - Math.random()*14);
      (m as any).type = Math.random()<0.5?'shield':'score';
      this.scene.add(m); this.pickups.push(m);
    }
    for(let i=this.pickups.length-1;i>=0;i--){
      const p=this.pickups[i]; p.rotation.y+=dt*2.2; p.position.z+= 4*dt;
      if (p.position.distanceTo(this.flight.pos) < 1.35){
        if ((p as any).type==='shield'){ this.flight.heal(22); this.state.shield=this.flight.shield; }
        this.score+= (p as any).type==='score'? 60: 25; this.audio.playSfx('sfx_pickup',0.7);
        this.effects.burst(p.position, 0x5ad2dc, 6);
        this.scene.remove(p); this.pickups.splice(i,1); continue;
      }
      if (p.position.z > this.flight.pos.z + 14){ this.scene.remove(p); this.pickups.splice(i,1); }
    }

    // random radio flavor
    if (Math.random()<0.002) {
      const lines=[
        {s:'SPARK' as const, t:'I have tally — three bandits, high!'},
        {s:'DRIFT' as const, t:'Corridor is tightening — stay center.'},
        {s:'HALO' as const, t:'Keep your Surge for the big one.'},
      ]; const ln=lines[Math.floor(Math.random()*lines.length)]!;
      this.radio.say(ln.s, ln.t, 4, this.elapsed);
    }

    // effects
    this.effects.update(dt);
    this.radio.update(dt, this.elapsed);

    // win condition: boss dead and progress high, or progress 0.985 and no boss alive
    const mission=getMission(this.state.mission);
    if (this.progress>0.80 && !this.enemies.bossAlive){
      const bossWasAt=mission.bossAt;
      if (this.progress > bossWasAt + 0.06 || this.progress>0.965){
        this.onMissionComplete();
      }
    }
    // failsafe end
    if (this.progress>=0.985 && !this.enemies.bossAlive) this.onMissionComplete();

    this.updateHUD();
    this.updatePerf();
  }

  private doSurge(){
    this.audio.playSfx('sfx_surge',0.85);
    this.effects.burst(this.flight.pos.clone(), 0x7b6cff, 18);
    this.music.duck(0.45, 520);
    // clear hostile bullets, damage nearby enemies
    this.pool.clearHostile();
    for(const e of this.enemies.enemies){
      if (e.position.distanceTo(this.flight.pos) < 22){
        (e.userData as any).hp -= 38;
        this.effects.burst(e.position.clone(), 0xffbf3a, 6);
      }
    }
    this.score+=20;
  }

  private onDefeat(){
    this.state.setPhase('defeat');
    this.hudEl.innerHTML=''; this.hudEl.classList.add('interactive');
    const el=document.createElement('div'); el.className='overlay';
    el.innerHTML=`<div class="overlay-card">
      <h2 style="color:#ff6b7a">Vanguard Down</h2>
      <div style="font-size:13px;color:var(--muted)">Your Kestrel is down. The veil holds — for now.</div>
      <div style="font-family:JetBrains Mono,monospace;font-size:12px">Score ${this.score}</div>
      <div class="row"><button class="btn primary" id="retry">Retry Mission</button><button class="btn" id="toTitle">Title</button></div>
    </div>`; this.hudEl.appendChild(el);
    el.querySelector('#retry')!.addEventListener('click', ()=> this.startMission(this.state.mission));
    el.querySelector('#toTitle')!.addEventListener('click', ()=> this.showTitle());
  }

  private onMissionComplete(){
    if (this.state.phase!=='playing') return;
    // award
    this.state.completeMission(this.state.mission, this.score);
    if (this.state.mission===3){
      this.state.setPhase('gameComplete'); this.showEnding();
      return;
    }
    this.state.setPhase('missionComplete');
    this.hudEl.innerHTML=''; this.hudEl.classList.add('interactive');
    const mission=getMission(this.state.mission);
    const nextId=(this.state.mission+1) as 1|2|3;
    const next=getMission(nextId);
    const el=document.createElement('div'); el.className='overlay';
    el.innerHTML=`<div class="overlay-card" style="min-width:420px">
      <div style="font-size:11px;letter-spacing:0.2em;color:var(--cyan);font-family:JetBrains Mono,monospace">MISSION COMPLETE</div>
      <h2 style="color:var(--cyan)">${mission.title}</h2>
      <div style="font-family:JetBrains Mono,monospace;font-size:13px;line-height:1.7">
        Score <b style="color:var(--amber)">${this.score}</b><br>
        Time ${(this.elapsed).toFixed(1)}s<br>
        Hull ${Math.round(this.flight.hull)}% &nbsp; Shield ${Math.round(this.flight.shield)}%
      </div>
      <div class="row"><button class="btn primary" id="next">Next — ${next.title}</button><button class="btn" id="again">Replay</button><button class="btn" id="toTitle2">Title</button></div>
    </div>`; this.hudEl.appendChild(el);
    el.querySelector('#next')!.addEventListener('click', ()=> this.startMission(nextId));
    el.querySelector('#again')!.addEventListener('click', ()=> this.startMission(this.state.mission));
    el.querySelector('#toTitle2')!.addEventListener('click', ()=> this.showTitle());
  }

  private showEnding(){
    this.hudEl.innerHTML=''; this.hudEl.classList.add('interactive');
    const el=document.createElement('div'); el.className='overlay';
    el.innerHTML=`<div class="overlay-card" style="max-width:560px;text-align:center">
      <div style="font-size:28px;letter-spacing:0.14em;font-weight:700">VEIL SECURED</div>
      <div style="font-size:13px;color:var(--muted);line-height:1.7;margin-top:8px">
        The Heartforge goes dark. The veil reignites — amber, then cyan — and holds.<br>
        Vanguard reforms on the bright side. For now, the light stays on.
      </div>
      <div style="font-family:JetBrains Mono,monospace;font-size:12px;margin-top:10px">Final Score <b style="color:var(--amber)">${this.score}</b></div>
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn primary" id="toCredits">Credits</button><button class="btn" id="toTitle3">Title</button></div>
    </div>`; this.hudEl.appendChild(el);
    el.querySelector('#toCredits')!.addEventListener('click', ()=>{ this.state.setPhase('credits'); this.showCredits(); });
    el.querySelector('#toTitle3')!.addEventListener('click', ()=> this.showTitle());
  }

  private showPause(){
    this.hudEl.innerHTML=''; this.hudEl.classList.add('interactive');
    const el=document.createElement('div'); el.className='overlay';
    el.innerHTML=`<div class="overlay-card">
      <h2>Paused</h2>
      <div class="row"><button class="btn primary" id="resume">Resume — P</button><button class="btn" id="restart">Restart Mission</button><button class="btn" id="opt">Options</button><button class="btn" id="quit">Title</button></div>
      <div style="font-size:11px;color:var(--muted);font-family:JetBrains Mono,monospace">Progress ${(this.progress*100).toFixed(0)}% &nbsp; Score ${this.score}</div>
    </div>`; this.hudEl.appendChild(el);
    const resume=()=>{
      this.state.setPhase('playing'); this.hudEl.innerHTML=''; this.hudEl.classList.remove('interactive');
      // clear pause latch
      setTimeout(()=> { this.input.keys.delete('KeyP'); this.input.keys.delete('Escape'); }, 120);
    };
    el.querySelector('#resume')!.addEventListener('click', resume);
    el.querySelector('#restart')!.addEventListener('click', ()=> this.startMission(this.state.mission));
    el.querySelector('#opt')!.addEventListener('click', ()=> this.showOptions());
    el.querySelector('#quit')!.addEventListener('click', ()=> this.showTitle());
    const onKey=(e:KeyboardEvent)=>{ if(e.code==='KeyP'||e.code==='Escape'){ window.removeEventListener('keydown', onKey); resume(); } };
    window.addEventListener('keydown', onKey);
  }

  private updateHUD(){
    if (this.state.phase!=='playing') return;
    const pct=Math.round(this.progress*100);
    const boss=this.enemies.boss;
    const bossPct=boss? Math.max(0, Math.round(((boss.userData as any).hp / (boss.userData as any).maxHp)*100)) : null;
    this.hudEl.classList.remove('interactive');
    // build minimal HUD via innerHTML only when needed — keep cheap
    if (!this.hudEl.querySelector('.hud-top')){
      this.hudEl.innerHTML = `
        <div class="hud-top">
          <div class="hud-card" id="hud-left"></div>
          <div class="hud-card" id="hud-right"></div>
        </div>
        <div class="crosshair"></div>
        <div class="hud-bottom">
          <div class="hud-card" id="hud-bottom-left" style="min-width:220px"></div>
          <div class="hud-card" id="hud-bottom-right" style="min-width:200px;text-align:right"></div>
        </div>
        <div id="lock-markers"></div>
      `;
    }
    const left=this.hudEl.querySelector('#hud-left') as HTMLElement;
    const right=this.hudEl.querySelector('#hud-right') as HTMLElement;
    const bl=this.hudEl.querySelector('#hud-bottom-left') as HTMLElement;
    const br=this.hudEl.querySelector('#hud-bottom-right') as HTMLElement;
    if (left) left.innerHTML=`<div style="font-size:11px;color:var(--muted)">MISSION 0${this.state.mission} — ${getMission(this.state.mission).title}</div><div style="font-size:12px">${pct}% &nbsp; <span style="color:var(--amber)">● ${this.score}</span></div>${bossPct!==null?`<div style="margin-top:6px"><div style="font-size:10px;letter-spacing:0.12em;color:#ff6b7a">BOSS ${bossPct}%</div><div class="bar" style="width:160px"><div class="bar-fill hull" style="width:${bossPct}%"></div></div></div>`:''}`;
    if (right) right.innerHTML=`<div style="font-size:11px;color:var(--muted)">VANGUARD</div><div style="font-size:11px">${this.wingmates.wingmates.map(w=> `<span style="color:${w.state==='alive'?'var(--cyan)':'#ff6b7a'}">${w.callsign}${w.state==='alive'?'●':'✕'}</span>`).join(' &nbsp; ')}</div><div style="font-size:11px;margin-top:4px" class="${this.flight.surgeCharges>0?'surge-ready':''}">SURGE ${'◆'.repeat(this.flight.surgeCharges)}${'◇'.repeat(3-this.flight.surgeCharges)}</div>`;
    if (bl) bl.innerHTML=`<div style="font-size:10px;letter-spacing:0.1em;color:var(--muted)">SHIELD</div><div class="bar"><div class="bar-fill shield" style="width:${Math.round(this.flight.shield)}%"></div></div><div style="font-size:10px;letter-spacing:0.1em;color:var(--muted);margin-top:6px">HULL</div><div class="bar"><div class="bar-fill hull" style="width:${Math.round(this.flight.hull)}%"></div></div>`;
    if (br) br.innerHTML=`<div style="font-size:11px;color:var(--muted)">${this.input.btn.lock? 'LOCKING…':'NEEDLE READY'}</div><div style="font-size:10px;color:var(--muted)"><span class="kbd">K</span> hold lock &nbsp; <span class="kbd">J</span> fire &nbsp; <span class="kbd">L</span> roll</div>`;

    // lock markers
    const lm=this.hudEl.querySelector('#lock-markers') as HTMLElement;
    if (lm){
      lm.innerHTML='';
      for(const t of this.weapons.locks){
        const v=t.position.clone(); v.project(this.cameraRig.camera);
        const x=(v.x*0.5+0.5)*window.innerWidth, y=(-v.y*0.5+0.5)*window.innerHeight;
        if (v.z<1){
          const d=document.createElement('div'); d.className='reticle-lock'; d.style.left=x+'px'; d.style.top=y+'px'; lm.appendChild(d);
        }
      }
    }
  }

  private updatePerf(){
    const info=this.renderer.info;
    this.drawCalls=(info.render as any).calls ?? 0;
    this.tris=(info.render as any).triangles ?? 0;
    if (this.perfEl.style.display!=='none'){
      this.perfEl.innerHTML=`<div><b>FPS</b> ${this.fps}</div><div><b>Draw</b> ${this.drawCalls} &nbsp; <b>Tris</b> ${this.tris}</div><div><b>Geos</b> ${(info.memory as any).geometries} &nbsp; <b>Tex</b> ${(info.memory as any).textures}</div><div><b>Bullets</b> ${this.pool.activeCount}/${this.pool.pooled} &nbsp; <b>Enemies</b> ${this.enemies.enemies.length}</div><div><b>Progress</b> ${(this.progress*100).toFixed(1)}%</div>`;
    }
  }

  private render(){
    this.renderer.render(this.scene, this.cameraRig.camera);
  }

  dispose(){
    cancelAnimationFrame(this.raf);
    this.pool.dispose(); this.effects.dispose(); this.wingmates.dispose(); this.audio.dispose(); this.factory.dispose();
    this.renderer.dispose();
  }
}
