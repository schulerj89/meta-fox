import * as THREE from 'three';

export class CameraRig {
  camera: THREE.PerspectiveCamera;
  // chase offset behind player
  offset = new THREE.Vector3(0, 5.5, 18);
  lookAhead = new THREE.Vector3(0, 0, -60);

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.1, 600);
    this.camera.position.set(0,5.5,18);
  }
  onResize(aspect: number) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }

  update(dt: number, playerPos: THREE.Vector3, playerVel: THREE.Vector3) {
    const target = new THREE.Vector3(playerPos.x*0.55, playerPos.y*0.55 + 3.2, playerPos.z + 18);
    this.camera.position.lerp(target, Math.min(1, dt*3.2));
    const look = new THREE.Vector3(playerPos.x*0.22, playerPos.y*0.22, playerPos.z - 48);
    this.camera.lookAt(look);
  }
}
