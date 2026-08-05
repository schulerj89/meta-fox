import * as THREE from 'three';
import { AssetFactory } from '../render/AssetFactory';

export class InputManager {
  keys = new Set<string>();
  gamepadIndex: number | null = null;
  axes = [0,0];
  btn = { fire:false, lock:false, roll:false, surge:false, boost:false, brake:false, pause:false };
  invertY = false;

  constructor() {
    window.addEventListener('keydown', e=>{ this.keys.add(e.code); if (['Space','ArrowUp','ArrowDown'].includes(e.code)) e.preventDefault(); });
    window.addEventListener('keyup', e=> this.keys.delete(e.code));
    window.addEventListener('gamepadconnected', e=> { this.gamepadIndex = (e as GamepadEvent).gamepad.index; });
  }

  update() {
    const k = this.keys;
    let ax=0, ay=0;
    if (k.has('KeyA')||k.has('ArrowLeft')) ax -= 1;
    if (k.has('KeyD')||k.has('ArrowRight')) ax += 1;
    if (k.has('KeyW')||k.has('ArrowUp')) ay += 1;
    if (k.has('KeyS')||k.has('ArrowDown')) ay -= 1;
    // gamepad overrides if present
    const gp = this.gamepad();
    if (gp) {
      const lx = gp.axes[0] ?? 0, ly = gp.axes[1] ?? 0;
      if (Math.abs(lx)>0.18) ax = lx;
      if (Math.abs(ly)>0.18) ay = -ly;
      this.btn.fire = !!(gp.buttons[0]?.pressed || gp.buttons[7]?.pressed);
      this.btn.lock = !!(gp.buttons[6]?.pressed || gp.buttons[2]?.pressed);
      this.btn.roll = !!gp.buttons[1]?.pressed;
      this.btn.surge = !!gp.buttons[3]?.pressed;
      this.btn.boost = !!gp.buttons[5]?.pressed;
      this.btn.brake = !!gp.buttons[4]?.pressed;
      this.btn.pause = !!gp.buttons[9]?.pressed;
    } else {
      this.btn.fire = k.has('KeyJ')||k.has('Space');
      this.btn.lock = k.has('KeyK');
      this.btn.roll = k.has('KeyL');
      this.btn.surge = k.has('KeyQ')||k.has('KeyE');
      this.btn.boost = k.has('ShiftLeft')||k.has('ShiftRight');
      this.btn.brake = k.has('ControlLeft')||k.has('ControlRight');
      this.btn.pause = k.has('KeyP')||k.has('Escape');
    }
    if (this.invertY) ay *= -1;
    this.axes[0]=THREE.MathUtils.clamp(ax,-1,1);
    this.axes[1]=THREE.MathUtils.clamp(ay,-1,1);
  }

  private gamepad(): Gamepad | null {
    if (this.gamepadIndex===null) {
      const pads = navigator.getGamepads?.() ?? [];
      for (const g of pads) if (g) return g;
      return null;
    }
    const pads = navigator.getGamepads?.() ?? [];
    return pads[this.gamepadIndex] ?? null;
  }

  consumePause(): boolean {
    if (!this.btn.pause) return false;
    // simple edge: require release cycle — we just check and clear keys
    return true;
  }
}
