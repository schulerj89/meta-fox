import * as THREE from 'three';

export class RailPath {
  private curve: THREE.CatmullRomCurve3;
  constructor(seed: number, length: number) {
    const pts: THREE.Vector3[] = [];
    const rnd = mulberry32(seed);
    let z = 0;
    const nz = 24;
    for (let i=0;i<nz;i++) {
      const x = (rnd()-0.5)*18 * Math.sin(i*0.6 + rnd()*0.5);
      const y = (rnd()-0.5)*8 * Math.cos(i*0.45);
      pts.push(new THREE.Vector3(x,y, z));
      z -= length / nz * (28 + rnd()*6);
    }
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  }
  pointAt(t: number, out = new THREE.Vector3()) {
    return this.curve.getPointAt(THREE.MathUtils.clamp(t,0,1), out);
  }
  tangentAt(t: number, out = new THREE.Vector3()) {
    return this.curve.getTangentAt(THREE.MathUtils.clamp(t,0,1), out);
  }
}

function mulberry32(a: number) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
