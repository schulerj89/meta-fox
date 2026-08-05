import * as THREE from 'three';
import { AssetFactory } from '../render/AssetFactory';

export class FlightController {
  pos = new THREE.Vector3(0,0,0);
  vel = new THREE.Vector3();
  target = new THREE.Vector3(0,0,0); // desired lateral offset
  roll = 0;
  pitch = 0;
  yaw = 0;
  speed = 42; // forward speed
  mesh: THREE.Group;
  shield = 100; hull = 100;
  rolling = 0; // 0..1 roll anim
  surgeCharges = 3;
  invuln = 0;

  private bounds = { x: 14, y: 8 };

  constructor(private factory: AssetFactory, private scene: THREE.Scene) {
    this.mesh = factory.createKestrel();
    this.scene.add(this.mesh);
  }

  update(dt: number, ax: number, ay: number, boost: boolean, brake: boolean, doRoll: boolean) {
    const dtc = Math.min(dt, 1/30);
    const accel = 48;
    this.target.x += ax * accel * dtc;
    this.target.y += ay * accel * dtc;
    this.target.x = THREE.MathUtils.clamp(this.target.x, -this.bounds.x, this.bounds.x);
    this.target.y = THREE.MathUtils.clamp(this.target.y, -this.bounds.y, this.bounds.y);

    // spring return when no input
    if (Math.abs(ax) < 0.05) this.target.x = THREE.MathUtils.lerp(this.target.x, 0, 1.2*dtc);
    if (Math.abs(ay) < 0.05) this.target.y = THREE.MathUtils.lerp(this.target.y, 0, 1.2*dtc);

    // smooth follow
    this.pos.x = THREE.MathUtils.lerp(this.pos.x, this.target.x, 6*dtc);
    this.pos.y = THREE.MathUtils.lerp(this.pos.y, this.target.y, 6*dtc);
    this.pos.z -= this.speed * (boost ? 1.6 : brake ? 0.45 : 1) * dtc;

    if (doRoll && this.rolling <= 0) this.rolling = 1;
    if (this.rolling > 0) {
      this.rolling -= dtc * 1.9;
      if (this.rolling < 0) this.rolling = 0;
      this.invuln = Math.max(this.invuln, 0.35);
    }
    if (this.invuln > 0) this.invuln -= dtc;

    // tilt
    const bank = (this.pos.x - this.target.x)*0.02 + ax*0.55 + (this.rolling>0 ? Math.sin(this.rolling*Math.PI*2)*1.2 : 0);
    this.roll = THREE.MathUtils.lerp(this.roll, -bank*0.9, 8*dtc);
    this.pitch = THREE.MathUtils.lerp(this.pitch, ay*0.45, 8*dtc);
    this.yaw = THREE.MathUtils.lerp(this.yaw, -ax*0.35, 6*dtc);

    this.mesh.position.copy(this.pos);
    this.mesh.rotation.set(this.pitch, this.yaw, this.roll);
  }

  takeDamage(amt: number) {
    if (this.invuln > 0) return false;
    if (this.shield > 0) { this.shield = Math.max(0, this.shield - amt*0.75); if (this.shield>0) { this.invuln=0.45; return true; } }
    this.hull = Math.max(0, this.hull - amt);
    this.invuln = 0.7;
    return true;
  }
  heal(amt: number) { this.shield = Math.min(100, this.shield + amt); }
  addHull(amt: number) { this.hull = Math.min(100, this.hull + amt); }

  get alive() { return this.hull > 0; }

  dispose() { this.scene.remove(this.mesh); this.factory.disposeGroup(this.mesh); }
}
