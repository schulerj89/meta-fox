import * as THREE from 'three';

export class ProjectilePool {
  private pool: THREE.Mesh[] = [];
  private active: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; hostile: boolean }[] = [];
  private scene: THREE.Scene;
  private geo: THREE.SphereGeometry;
  private matP: THREE.MeshBasicMaterial;
  private matE: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene){
    this.scene=scene;
    this.geo=new THREE.SphereGeometry(0.11,6,6);
    this.matP=new THREE.MeshBasicMaterial({ color:0x5ad2dc });
    this.matE=new THREE.MeshBasicMaterial({ color:0xff6b3a });
  }

  fire(pos: THREE.Vector3, dir: THREE.Vector3, hostile=false, speed=62){
    let m=this.pool.pop();
    if(!m){ m=new THREE.Mesh(this.geo, hostile?this.matE.clone():this.matP.clone()); }
    else (m.material as THREE.MeshBasicMaterial).color.setHex(hostile?0xff6b3a:0x5ad2dc);
    m.position.copy(pos); m.visible=true; this.scene.add(m);
    this.active.push({ mesh:m, vel: dir.clone().multiplyScalar(speed), life: 2.2, hostile });
  }

  // seeking needle
  fireHoming(pos: THREE.Vector3, target: THREE.Vector3){
    let m=this.pool.pop(); if(!m) m=new THREE.Mesh(this.geo, this.matP.clone());
    (m.material as THREE.MeshBasicMaterial).color.setHex(0xffbf3a);
    m.position.copy(pos); m.visible=true; this.scene.add(m);
    const dir=new THREE.Vector3().subVectors(target, pos).normalize();
    this.active.push({ mesh:m, vel: dir.multiplyScalar(58), life: 2.6, hostile:false });
    // store homing
    (m as any)._homing = target.clone(); (m as any)._isHoming=true;
  }

  update(dt:number, enemies: THREE.Object3D[], playerPos: THREE.Vector3, onHit:(pos:THREE.Vector3, hostile:boolean)=>boolean){
    for(let i=this.active.length-1;i>=0;i--){
      const p=this.active[i];
      // homing steer
      if ((p.mesh as any)._isHoming){
        const tgt=(p.mesh as any)._homing as THREE.Vector3;
        const desired=new THREE.Vector3().subVectors(tgt, p.mesh.position).normalize().multiplyScalar(58);
        p.vel.lerp(desired, dt*4.2);
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      p.life-=dt;
      // stretch
      p.mesh.scale.set(1,1, 1 + p.vel.length()*0.006);
      p.mesh.lookAt(p.mesh.position.clone().add(p.vel));

      let hit=false;
      if (p.hostile){
        if (p.mesh.position.distanceTo(playerPos) < 1.05) hit=true;
      } else {
        for(const e of enemies){
          if (!e.visible) continue;
          if (p.mesh.position.distanceTo(e.position) < 1.15){ hit=true; // tag enemy
            const d=e.userData as any; if (d && typeof d.hp==='number'){ d.hp -= e.userData.isBoss? 14: 26; }
            break;
          }
        }
      }
      if (hit){
        const pos=p.mesh.position.clone();
        this.scene.remove(p.mesh); this.pool.push(p.mesh); this.active.splice(i,1);
        onHit(pos, p.hostile);
        continue;
      }
      if (p.life<=0){ this.scene.remove(p.mesh); this.pool.push(p.mesh); this.active.splice(i,1); }
    }
  }

  clearHostile(){
    for(let i=this.active.length-1;i>=0;i--) if(this.active[i].hostile){
      this.scene.remove(this.active[i].mesh); this.pool.push(this.active[i].mesh); this.active.splice(i,1);
    }
  }

  clearAll(){
    for(const p of this.active) this.scene.remove(p.mesh);
    this.pool.push(...this.active.map(p=>p.mesh)); this.active.length=0;
  }

  get activeCount(){ return this.active.length; }
  get pooled(){ return this.pool.length; }

  dispose(){
    this.clearAll();
    this.geo.dispose();
    this.matP.dispose(); this.matE.dispose();
  }
}

export class WeaponSystem {
  private fireCd=0; private lockTargets: THREE.Object3D[] = []; private locking=false; private lockTime=0;
  constructor(private pool: ProjectilePool){}

  update(dt:number, input:{fire:boolean; lock:boolean}, playerPos:THREE.Vector3, enemies: THREE.Object3D[], onLockPing?:()=>void){
    this.fireCd=Math.max(0,this.fireCd-dt);
    // primary fire
    if (input.fire && this.fireCd<=0){
      const fwd=new THREE.Vector3(0,0,-1);
      this.pool.fire(new THREE.Vector3(playerPos.x, playerPos.y, playerPos.z -1.0), fwd, false, 72);
      this.fireCd=0.095;
    }
    // lock
    if (input.lock){
      if (!this.locking){ this.locking=true; this.lockTime=0; this.lockTargets=[]; }
      this.lockTime+=dt;
      // acquire up to 3 closest in front
      const cands = enemies.filter(e=> e.visible && e.position.z < playerPos.z - 6 && Math.abs(e.position.x - playerPos.x)<14 && Math.abs(e.position.y - playerPos.y)<9)
        .sort((a,b)=> a.position.distanceTo(playerPos) - b.position.distanceTo(playerPos)).slice(0,3);
      if (cands.length && this.lockTime>0.35 && this.lockTargets.length < cands.length){
        this.lockTargets = cands.slice(0, Math.min(3, Math.floor(this.lockTime/0.35)+1));
        onLockPing?.();
      }
    } else if (this.locking){
      // release
      for(const t of this.lockTargets) this.pool.fireHoming(new THREE.Vector3(playerPos.x, playerPos.y, playerPos.z -0.6), t.position.clone());
      this.locking=false; this.lockTime=0; this.lockTargets=[];
    }
  }

  get locks(): THREE.Object3D[] { return this.lockTargets; }
  get isLocking(){ return this.locking; }
}
