import * as THREE from 'three';
import { AssetFactory } from '../render/AssetFactory';

export type WingState = 'alive'|'downed';

export interface Wingmate {
  id: string; callsign: 'SPARK'|'HALO'|'DRIFT';
  mesh: THREE.Group;
  hp: number; state: WingState;
  pos: THREE.Vector3; // formation offset relative to player
  cooldown: number;
}

export class WingmateSystem {
  wingmates: Wingmate[] = [];
  private scene: THREE.Scene;
  private factory: AssetFactory;

  constructor(scene: THREE.Scene, factory: AssetFactory){
    this.scene=scene; this.factory=factory;
  }

  spawnDefaults(){
    this.clear();
    const defs: Array<{id:string; callsign:Wingmate['callsign']; off:THREE.Vector3}> = [
      { id:'spark', callsign:'SPARK', off: new THREE.Vector3(-3.8, 0.9, -4.2) },
      { id:'halo', callsign:'HALO', off: new THREE.Vector3(3.8, 0.6, -5.0) },
      { id:'drift', callsign:'DRIFT', off: new THREE.Vector3(2.6, -1.1, -3.6) },
    ];
    defs.forEach((d,i)=>{
      const mesh=this.factory.createWingmate(i);
      this.scene.add(mesh);
      this.wingmates.push({ id:d.id, callsign:d.callsign, mesh, hp:60, state:'alive', pos:d.off.clone(), cooldown:0 });
    });
  }

  update(dt:number, playerPos: THREE.Vector3, playerRoll:number){
    for(const w of this.wingmates){
      if (w.state==='downed'){
        // drift behind
        w.mesh.position.lerp(new THREE.Vector3(playerPos.x + w.pos.x*0.3, playerPos.y -2.5, playerPos.z + 10), dt*1.2);
        w.mesh.rotation.z += dt*1.5; w.mesh.rotation.x += dt*0.8;
        w.mesh.visible = true; // still visible but tumbling
        continue;
      }
      w.cooldown = Math.max(0, w.cooldown - dt);
      const target = new THREE.Vector3(playerPos.x + w.pos.x, playerPos.y + w.pos.y, playerPos.z + w.pos.z);
      // bob
      target.y += Math.sin(performance.now()*0.0015 + w.pos.x)*0.12;
      w.mesh.position.lerp(target, dt*3.0);
      w.mesh.rotation.set(0, 0, playerRoll*0.45);
      // wiggle
      w.mesh.rotation.y = Math.sin(performance.now()*0.001 + w.pos.x)*0.08;
    }
  }

  damage(id:string, amt:number){
    const w=this.wingmates.find(x=>x.id===id); if(!w||w.state==='downed') return false;
    w.hp -= amt; if (w.hp<=0){ w.state='downed'; w.hp=0; return true; } return false;
  }

  tryRescue(playerPos: THREE.Vector3): string | null {
    for(const w of this.wingmates){
      if (w.state!=='downed') continue;
      if (w.mesh.position.distanceTo(playerPos) < 3.2){
        w.state='alive'; w.hp=30; w.cooldown=5;
        return w.callsign;
      }
    }
    return null;
  }

  aliveCount(){ return this.wingmates.filter(w=>w.state==='alive').length; }

  assistFire(origin: THREE.Vector3, target: THREE.Vector3, onShot:(o:THREE.Vector3, dir:THREE.Vector3)=>void){
    for(const w of this.wingmates){
      if (w.state!=='alive' || w.cooldown>0) continue;
      if (Math.random()<0.18){
        w.cooldown = 0.9 + Math.random()*0.8;
        const dir = new THREE.Vector3().subVectors(target, w.mesh.position).normalize();
        onShot(w.mesh.position.clone(), dir);
      }
    }
  }

  clear(){
    for(const w of this.wingmates) this.scene.remove(w.mesh);
    this.wingmates.length=0;
  }

  dispose(){ this.clear(); }
}
