import * as THREE from 'three';

export class Effects {
  scene: THREE.Scene;
  private particles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; max: number }[] = [];
  private pool: THREE.Mesh[] = [];
  private matAdd: THREE.MeshBasicMaterial;
  private matHit: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.matAdd = new THREE.MeshBasicMaterial({ color: 0x5ad2dc, transparent:true, opacity:0.9 });
    this.matHit = new THREE.MeshBasicMaterial({ color: 0xffbf3a, transparent:true, opacity:0.95 });
  }

  burst(pos: THREE.Vector3, color: number, count=10) {
    for(let i=0;i<count;i++){
      const m = this.alloc(color);
      m.position.copy(pos);
      const vel = new THREE.Vector3((Math.random()-0.5)*18,(Math.random()-0.5)*18,(Math.random()-0.5)*18);
      const life = 0.35 + Math.random()*0.35;
      this.particles.push({ mesh:m, vel, life, max:life });
      this.scene.add(m);
    }
  }

  hitMark(pos: THREE.Vector3) { this.burst(pos, 0xffbf3a, 7); }

  private alloc(color: number): THREE.Mesh {
    let m = this.pool.pop();
    if (!m) {
      const g = new THREE.SphereGeometry(0.09,5,5);
      m = new THREE.Mesh(g, this.matAdd.clone());
    }
    (m.material as THREE.MeshBasicMaterial).color.setHex(color);
    (m.material as THREE.MeshBasicMaterial).opacity = 0.95;
    m.scale.set(1,1,1); m.visible=true;
    return m;
  }

  update(dt:number) {
    for(let i=this.particles.length-1;i>=0;i--){
      const p=this.particles[i];
      p.life-=dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.y -= 6*dt;
      const k = Math.max(0, p.life/p.max);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = k;
      p.mesh.scale.setScalar(0.5 + k*0.8);
      if (p.life<=0){ this.scene.remove(p.mesh); this.pool.push(p.mesh); this.particles.splice(i,1); }
    }
  }

  dispose() {
    for(const p of this.particles) this.scene.remove(p.mesh);
    this.particles.length=0;
  }
}
