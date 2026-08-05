import * as THREE from 'three';

export class AssetFactory {
  private geos: THREE.BufferGeometry[] = [];
  private mats: THREE.Material[] = [];
  private texs: THREE.Texture[] = [];

  private hullTex: THREE.CanvasTexture;
  constructor() {
    this.hullTex = this.makeHullTexture();
  }

  private track<T extends THREE.BufferGeometry|THREE.Material|THREE.Texture>(o: T): T {
    if ((o as any).isBufferGeometry) this.geos.push(o as any);
    else if ((o as any).isMaterial) this.mats.push(o as any);
    else this.texs.push(o as any);
    return o;
  }

  private makeHullTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas'); c.width=256; c.height=256;
    const g = c.getContext('2d')!;
    g.fillStyle='#a8c0d8'; g.fillRect(0,0,256,256);
    g.strokeStyle='rgba(90,210,220,0.35)'; g.lineWidth=1;
    for(let i=0;i<256;i+=16){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,256); g.stroke(); g.beginPath(); g.moveTo(0,i); g.lineTo(256,i); g.stroke(); }
    g.fillStyle='rgba(255,191,58,0.14)'; g.fillRect(40,40,176,24); g.fillRect(40,190,176,10);
    const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; this.texs.push(t); return t;
  }

  private mat(opts: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    return this.track(new THREE.MeshStandardMaterial(opts));
  }

  createKestrel(): THREE.Group {
    const g = new THREE.Group();
    const hull = this.mat({ color: 0xcfe6ff, map: this.hullTex, metalness: 0.45, roughness: 0.35, emissive: 0x0a1a2a, emissiveIntensity: 0.12 });
    const trim = this.mat({ color: 0x5ad2dc, emissive: 0x5ad2dc, emissiveIntensity: 0.9 });
    const glow = this.mat({ color: 0x7b6cff, emissive: 0x7b6cff, emissiveIntensity: 1.2 });

    const body = new THREE.Mesh(this.track(new THREE.CapsuleGeometry(0.55, 2.2, 4, 12)), hull); body.rotation.x = Math.PI/2; body.position.z=0.2; g.add(body);
    const nose = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.45, 1.1, 12)), hull); nose.rotation.x=-Math.PI/2; nose.position.z=-1.6; g.add(nose);
    const mkWing = (side:number)=>{
      const w = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.35,0.12,0.9)), hull); w.position.set(side*1.05,0,0.35); w.rotation.y= side*0.38; w.rotation.z= side*0.08; g.add(w);
      const canard = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.7,0.06,0.5)), hull); canard.position.set(side*0.62,0.08,-0.85); canard.rotation.y=side*0.55; g.add(canard);
      const nac = new THREE.Mesh(this.track(new THREE.CapsuleGeometry(0.22,0.9,4,10)), trim); nac.rotation.x=Math.PI/2; nac.position.set(side*1.25, -0.05, 0.7); g.add(nac);
      const thr = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.18,0.45,10)), glow); thr.rotation.x=Math.PI/2; thr.position.set(side*1.25, -0.05, 1.05); g.add(thr);
    };
    mkWing(-1); mkWing(1);
    const cockpit = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.38,12,10)), this.mat({ color:0x88e0ff, metalness:0.1, roughness:0.08, transparent:true, opacity:0.92, emissive:0x1a3a5a, emissiveIntensity:0.35 })); cockpit.scale.set(1,0.6,1.15); cockpit.position.set(0,0.28,-0.25); g.add(cockpit);
    // shield ring
    const ring = new THREE.Mesh(this.track(new THREE.TorusGeometry(1.02,0.02,8,28)), trim); ring.rotation.x=Math.PI/2; ring.position.z=-0.05; ring.name='shieldRing'; g.add(ring);
    g.scale.set(0.92,0.92,0.92);
    return g;
  }

  createWingmate(variant: number): THREE.Group {
    const g = this.createKestrel();
    const hue = [0x8af0d0, 0xffbf3a, 0x9ab0ff][variant%3] ?? 0x8af0d0;
    g.traverse((o: THREE.Object3D)=>{
      if ((o as THREE.Mesh).isMesh) {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (m.emissive && m.emissive.getHex()===0x5ad2dc) { m.color.setHex(hue); m.emissive.setHex(hue); }
      }
    });
    g.scale.set(0.78,0.78,0.78);
    return g;
  }

  createInterceptor(): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = this.mat({ color:0x2a3040, metalness:0.55, roughness:0.38, emissive:0x331410, emissiveIntensity:0.22 });
    const edge = this.mat({ color:0xff6b3a, emissive:0xff6b3a, emissiveIntensity:0.95 });
    const core = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.62,0)), bodyMat); core.rotation.z=Math.PI/6; g.add(core);
    for(let i=0;i<3;i++){
      const fin = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.08,0.55,0.65)), edge); const a=i*2.094; fin.position.set(Math.cos(a)*0.52, Math.sin(a)*0.52, 0.1); fin.lookAt(0,0,0); g.add(fin);
    }
    const eye = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.14,8,8)), edge); eye.position.z=-0.45; g.add(eye);
    return g;
  }

  createHeavy(): THREE.Group {
    const g = new THREE.Group();
    const m = this.mat({ color:0x323848, metalness:0.5, roughness:0.42 });
    const e = this.mat({ color:0xff3a3a, emissive:0xff3a3a, emissiveIntensity:1.0 });
    const body = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.1,0.6,1.25)), m); g.add(body);
    const wing = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.9,0.08,0.7)), m); wing.position.z=0.15; g.add(wing);
    const turret = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.18,0.18,0.35,10)), e); turret.rotation.x=Math.PI/2; turret.position.z=-0.55; g.add(turret);
    return g;
  }

  createMine(): THREE.Mesh {
    const m = this.mat({ color:0xffbf3a, emissive:0xff6b3a, emissiveIntensity:0.8 });
    return new THREE.Mesh(this.track(new THREE.IcosahedronGeometry(0.42,0)), m);
  }

  bossWarden(): THREE.Group {
    const g = new THREE.Group();
    const ringMat = this.mat({ color:0x3a445a, metalness:0.6, roughness:0.32, emissive:0x162233, emissiveIntensity:0.35 });
    const pylonMat = this.mat({ color:0xffbf3a, emissive:0xffbf3a, emissiveIntensity:1.1 });
    const coreMat = this.mat({ color:0x7b6cff, emissive:0x7b6cff, emissiveIntensity:1.4 });
    const ring = new THREE.Mesh(this.track(new THREE.TorusGeometry(2.8,0.24,12,42)), ringMat); g.add(ring);
    for(let i=0;i<4;i++){ const p=new THREE.Mesh(this.track(new THREE.BoxGeometry(0.42,0.42,0.9)), pylonMat); const a=i*Math.PI/2; p.position.set(Math.cos(a)*2.8, Math.sin(a)*2.8, 0); p.lookAt(0,0,0); p.name=`pylon_${i}`; g.add(p); }
    const core = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.9,16,16)), coreMat); core.name='core'; g.add(core);
    // damage ring
    const hit = new THREE.Mesh(this.track(new THREE.RingGeometry(0.95,1.15,24)), this.mat({ color:0xffbf3a, transparent:true, opacity:0.0, side:THREE.DoubleSide })); hit.name='hitRing'; g.add(hit);
    g.userData = { radius: 3.0 };
    return g;
  }

  bossCarver(): THREE.Group {
    const g = new THREE.Group();
    const segMat = this.mat({ color:0x3a3a48, metalness:0.55, roughness:0.4, emissive:0x1a1208, emissiveIntensity:0.25 });
    const mawMat = this.mat({ color:0xff3a3a, emissive:0xff3a3a, emissiveIntensity:1.2 });
    for(let i=0;i<7;i++){ const s=new THREE.Mesh(this.track(new THREE.CapsuleGeometry(0.55 - i*0.05, 0.85,4,10)), segMat); s.rotation.x=Math.PI/2; s.position.z=i*0.85; g.add(s); }
    const maw = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.62,0.9,10)), mawMat); maw.rotation.x=-Math.PI/2; maw.position.z=-0.75; g.add(maw);
    g.userData={ radius: 1.2, length: 6 };
    return g;
  }

  bossChoir(): THREE.Group {
    const g = new THREE.Group();
    const shellMat = this.mat({ color:0x454060, metalness:0.6, roughness:0.35, transparent:true, opacity:0.92, emissive:0x221a44, emissiveIntensity:0.45 });
    const coreMat = this.mat({ color:0x7b6cff, emissive:0x7b6cff, emissiveIntensity:1.5 });
    const shardMat = this.mat({ color:0x5ad2dc, emissive:0x5ad2dc, emissiveIntensity:1.0, transparent:true, opacity:0.95 });
    const shell = new THREE.Mesh(this.track(new THREE.IcosahedronGeometry(2.25,1)), shellMat); shell.name='shell'; g.add(shell);
    const core = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.95,16,16)), coreMat); core.name='core'; g.add(core);
    for(let i=0;i<6;i++){ const sh=new THREE.Mesh(this.track(new THREE.BoxGeometry(0.28,0.28,0.9)), shardMat); const a=i*Math.PI/3; sh.position.set(Math.cos(a)*1.55, Math.sin(a)*1.55, 0); sh.lookAt(0,0,0); sh.name=`shard_${i}`; g.add(sh); }
    g.userData={ radius: 2.5 };
    return g;
  }

  makeStarfield(count=900): THREE.InstancedMesh {
    const geo = this.track(new THREE.SphereGeometry(0.04,4,4));
    const mat = this.mat({ color:0xffffff, emissive:0xffffff, emissiveIntensity:0.7 });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy=new THREE.Object3D();
    for(let i=0;i<count;i++){ dummy.position.set((Math.random()-0.5)*180,(Math.random()-0.5)*80, -Math.random()*600); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
    mesh.instanceMatrix.needsUpdate=true;
    return mesh;
  }

  makeCorridorRibbons(zLen=520): THREE.Group {
    const g=new THREE.Group();
    const mk = (x:number,color:number)=>{
      const geo=this.track(new THREE.BoxGeometry(0.18,0.18,zLen));
      const mat=this.mat({ color, emissive:color, emissiveIntensity:0.9, transparent:true, opacity:0.42 });
      const m=new THREE.Mesh(geo, mat); m.position.set(x,0,-zLen/2); g.add(m);
    };
    mk(-16, 0x5ad2dc); mk(16, 0x5ad2dc);
    mk(-15.6, 0x5ad2dc); mk(15.6, 0x5ad2dc);
    return g;
  }

  disposeGroup(root: THREE.Object3D) {
    root.traverse((o: THREE.Object3D)=>{
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        // don't dispose shared hullTex; group dispose only removes from scene graph
      }
    });
  }

  dispose() {
    for(const g of this.geos) g.dispose();
    for(const m of this.mats) m.dispose();
    for(const t of this.texs) t.dispose();
    this.geos=[]; this.mats=[]; this.texs=[];
  }
}
