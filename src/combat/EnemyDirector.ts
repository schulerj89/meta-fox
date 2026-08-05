import * as THREE from 'three';
import { AssetFactory } from '../render/AssetFactory';
import { MISSIONS, MissionDef } from '../data/missions';

export class EnemyDirector {
  scene: THREE.Scene;
  factory: AssetFactory;
  enemies: THREE.Group[] = [];
  boss: THREE.Group | null = null;
  bossHp = 0; bossMax = 0;
  private nextId=0;
  private firedEncounters = new Set<number>();
  private time=0;

  constructor(scene: THREE.Scene, factory: AssetFactory){ this.scene=scene; this.factory=factory; }

  reset(){ this.clearAll(); this.firedEncounters.clear(); this.time=0; this.boss=null; }

  private spawn(type:'interceptor'|'heavy'|'mine', pos: THREE.Vector3, hp=26): THREE.Group {
    let g: THREE.Group;
    if (type==='heavy') g=this.factory.createHeavy();
    else if (type==='mine') { const m=this.factory.createMine() as any; const gg=new THREE.Group(); gg.add(m); g=gg; }
    else g=this.factory.createInterceptor();
    g.position.copy(pos);
    g.userData={ hp, maxHp:hp, id:this.nextId++, type, isBoss:false };
    this.scene.add(g); this.enemies.push(g); return g;
  }

  spawnBoss(pattern:string, playerPos: THREE.Vector3): THREE.Group {
    let g: THREE.Group;
    if (pattern==='warden'){ g=this.factory.bossWarden(); g.position.set(0,0, playerPos.z - 68); this.bossHp=this.bossMax=4*28 + 80; }
    else if (pattern==='carver'){ g=this.factory.bossCarver(); g.position.set(0,-1, playerPos.z - 72); this.bossHp=this.bossMax=180; }
    else { g=this.factory.bossChoir(); g.position.set(0,0, playerPos.z - 74); this.bossHp=this.bossMax=320; }
    g.userData={ hp:this.bossHp, maxHp:this.bossMax, isBoss:true, pattern, phase:0, timer:0 };
    this.scene.add(g); this.enemies.push(g); this.boss=g; return g;
  }

  // called each frame with rail progress 0..1
  tick(progress:number, playerPos: THREE.Vector3, dt:number, onScore:(n:number)=>void, audio?: (name:string)=>void){
    // encounters
    const mission = (this as any)._mission as MissionDef | undefined;
    if (mission){
      mission.encounter.forEach((enc, idx)=>{
        if (this.firedEncounters.has(idx)) return;
        if (progress >= enc.at){
          this.firedEncounters.add(idx);
          this.execute(enc, playerPos, audio);
        }
      });
    }

    // move enemies: drift toward player, bob, shoot
    for(let i=this.enemies.length-1;i>=0;i--){
      const e=this.enemies[i];
      const d=e.userData as any;
      if (d.isBoss){
        this.updateBoss(e, playerPos, dt, audio);
        if (d.hp<=0){
          this.scene.remove(e); this.enemies.splice(i,1);
          if (this.boss===e) this.boss=null;
          onScore(500);
        }
        continue;
      }
      // simple AI: move slowly forward with player, sway
      e.position.z += 8*dt; // enemies drift forward slower than player? Actually world moves: keep relative
      // For arcade, enemies approach: they move toward player z
      if (e.position.z > playerPos.z + 12) e.position.z = playerPos.z - 70 - Math.random()*16;
      e.position.x += Math.sin(this.time*0.9 + d.id)*0.8*dt*6;
      e.rotation.y += dt*0.7;
      if (d.type==='mine'){ e.rotation.x+=dt*1.2; e.rotation.z+=dt*0.9; }
      // cull if behind far
      if (e.position.z > playerPos.z + 18){ this.scene.remove(e); this.enemies.splice(i,1); continue; }
      if (d.hp<=0){
        this.scene.remove(e); this.enemies.splice(i,1); onScore(d.type==='heavy'? 80 : 40);
      }
    }
    this.time+=dt;
  }

  private execute(enc:any, playerPos: THREE.Vector3, audio?:(n:string)=>void){
    const count=enc.count??4;
    if (enc.type==='boss'){ this.spawnBoss(enc.pattern, playerPos); audio?.('sfx_boss'); return; }
    if (enc.type==='rescue'){ return; } // handled by GameApp
    if (enc.type==='hazard' || enc.type==='gate') return; // visual only
    // wave / formation
    const pattern=enc.pattern??'line';
    const baseZ = playerPos.z - 58 - Math.random()*8;
    const mkPos=(x:number,y:number)=> new THREE.Vector3(x,y, baseZ + (Math.random()-0.5)*6);
    if (pattern==='line'){ for(let i=0;i<count;i++) this.spawn('interceptor', mkPos((i - (count-1)/2)*3.2, 1.5)); }
    else if (pattern==='v'){ for(let i=0;i<count;i++){ const side=i%2===0?1:-1; const row=Math.floor(i/2); this.spawn('interceptor', mkPos(side*(1.2+row*1.6), 0.8 - row*0.6)); } }
    else if (pattern==='claw'){ for(let i=0;i<count;i++){ const a=(i/count)*Math.PI*0.9 - Math.PI*0.45; this.spawn('interceptor', mkPos(Math.sin(a)*6.5, Math.cos(a)*2.2)); } }
    else if (pattern==='wall'){ for(let i=0;i<count;i++) this.spawn('interceptor', mkPos((i - (count-1)/2)*2.8, (i%2===0?1.2:-1.0))); }
    else if (pattern==='arrow'){ for(let i=0;i<count;i++) this.spawn('interceptor', mkPos((i - Math.floor(count/2))*2.0, -i*0.35)); }
    else if (pattern==='swarm'){ for(let i=0;i<count;i++) this.spawn('interceptor', mkPos((Math.random()-0.5)*16,(Math.random()-0.5)*6)); }
    else if (pattern==='heavy'){ for(let i=0;i<count;i++) this.spawn('heavy', mkPos((i - (count-1)/2)*5.0, 0), 62); }
    else if (pattern==='darter'){ for(let i=0;i<count;i++) this.spawn('interceptor', mkPos((Math.random()-0.5)*14,(Math.random()-0.5)*5)); }
    else if (pattern==='mine'){ for(let i=0;i<count;i++) this.spawn('mine', mkPos((Math.random()-0.5)*12,(Math.random()-0.5)*6), 18); }
    else { for(let i=0;i<count;i++) this.spawn('interceptor', mkPos((Math.random()-0.5)*12,(Math.random()-0.5)*5)); }
  }

  private updateBoss(g:THREE.Group, playerPos: THREE.Vector3, dt:number, audio?:(n:string)=>void){
    const d=g.userData as any;
    d.timer=(d.timer??0)+dt;
    // keep boss in front
    const targetZ = playerPos.z - 62;
    g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, dt*0.9);
    g.position.x = THREE.MathUtils.lerp(g.position.x, Math.sin(d.timer*0.55)*3.2, dt*1.2);
    g.position.y = THREE.MathUtils.lerp(g.position.y, Math.cos(d.timer*0.42)*1.4, dt*1.2);

    if (d.pattern==='warden'){
      g.rotation.y += dt*0.35;
      const pylons=[0,1,2,3].map(i=> g.getObjectByName(`pylon_${i}`) as THREE.Mesh | undefined).filter(Boolean) as THREE.Mesh[];
      // damage pylons from boss hp
      const perPylon=28;
      pylons.forEach((p,i)=>{
        const alive = d.hp > (4 - i)*perPylon;
        p.visible = alive;
        p.rotation.y += dt*1.1;
      });
      if (d.hp <= 80) g.getObjectByName('core')?.scale.setScalar(1 + Math.sin(d.timer*6)*0.06);
    } else if (d.pattern==='carver'){
      g.position.y = -1 + Math.sin(d.timer*1.1)*2.6;
      g.rotation.z = Math.sin(d.timer*0.9)*0.55;
      g.rotation.y = Math.sin(d.timer*0.7)*0.4;
    } else if (d.pattern==='choir'){
      const shards=[0,1,2,3,4,5].map(i=> g.getObjectByName(`shard_${i}`)).filter(Boolean) as THREE.Object3D[];
      const phase = d.hp < d.maxHp*0.66 ? (d.hp < d.maxHp*0.33 ? 2 : 1) : 0;
      d.phase=phase;
      shards.forEach((s,i)=>{ s.visible = i >= phase*2; s.rotation.y+=dt*1.2; });
      g.rotation.y+=dt*0.22; g.rotation.x=Math.sin(d.timer*0.5)*0.12;
      if (phase===2) g.scale.setScalar(1 + Math.sin(d.timer*8)*0.025);
    }
  }

  setMission(m: MissionDef){ (this as any)._mission=m; }

  clearAll(){
    for(const e of this.enemies) this.scene.remove(e);
    this.enemies.length=0; this.boss=null;
  }

  // enemy shooting — call from GameApp with pool
  tryShoot(pool:any, playerPos: THREE.Vector3){
    for(const e of this.enemies){
      if ((e.userData as any).isBoss) continue;
      if (!e.visible) continue;
      if (Math.random() < 0.004){
        const dir=new THREE.Vector3().subVectors(playerPos, e.position).normalize();
        dir.x += (Math.random()-0.5)*0.22; dir.y+=(Math.random()-0.5)*0.22;
        pool.fire(e.position.clone(), dir, true, 44 + Math.random()*12);
      }
    }
    if (this.boss && Math.random()<0.035){
      const dir=new THREE.Vector3().subVectors(playerPos, this.boss.position).normalize();
      pool.fire(this.boss.position.clone(), dir, true, 50);
      if ((this.boss.userData as any).phase===2 && Math.random()<0.5){
        const dir2=dir.clone(); dir2.x+=0.18; pool.fire(this.boss.position.clone(), dir2, true, 50);
        const dir3=dir.clone(); dir3.x-=0.18; pool.fire(this.boss.position.clone(), dir3, true, 50);
      }
    }
  }

  get bossAlive(){ return !!this.boss && (this.boss.userData as any).hp>0; }
}
