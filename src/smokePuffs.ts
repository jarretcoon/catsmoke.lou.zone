// Every puff of Lou's smoke in one draw. Each was a sprite with a material of its own: with his cigarette lit that was fifty draws a frame, one in eight of all
// there were. The picture is the same: a square turned to the camera, spun and sized like three's sprite, farthest first.

import * as THREE from 'three';

/** One puff, as it is now. Nothing is drawn of it until `shown`. */
export interface Puff {
  readonly position: THREE.Vector3;
  readonly color: THREE.Color;
  size: number;
  /** Radians. */
  turn: number;
  opacity: number;
  shown: boolean;
}

/** More than Lou can blow at once; past that the oldest are left out. */
export const MOST_PUFFS = 512;

export class PuffCloud {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicMaterial>;
  private readonly at = new THREE.InstancedBufferAttribute(new Float32Array(MOST_PUFFS * 4), 4).setUsage(THREE.DynamicDrawUsage);
  private readonly look = new THREE.InstancedBufferAttribute(new Float32Array(MOST_PUFFS * 4), 4).setUsage(THREE.DynamicDrawUsage);
  private readonly turn = new THREE.InstancedBufferAttribute(new Float32Array(MOST_PUFFS), 1).setUsage(THREE.DynamicDrawUsage);
  /** Which way the camera looked when the cloud was last drawn: what the order goes by. */
  private readonly ahead = new THREE.Vector3(0, 0, -1);
  private readonly order: { puff: Puff; depth: number }[] = [];
  private readonly box = new THREE.Box3();

  constructor(map: THREE.Texture) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('puffAt', this.at);
    g.setAttribute('puffLook', this.look);
    g.setAttribute('puffTurn', this.turn);
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere();
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 puffAt;\nattribute vec4 puffLook;\nattribute float puffTurn;\nvarying vec4 vPuffLook;')
        .replace(
          '#include <project_vertex>',
          // a puff that drifts into the camera thins out as it fills the picture (a few of them were a white wall in front of him)
          'vPuffLook = puffLook;\nvec4 mvPosition = viewMatrix * vec4(puffAt.xyz, 1.0);\nvPuffLook.a *= 1.0 - smoothstep(0.22, 0.6, puffAt.w / max(0.05, -mvPosition.z));\nvec2 corner = position.xy * puffAt.w;\nmvPosition.xy += vec2(cos(puffTurn) * corner.x - sin(puffTurn) * corner.y, sin(puffTurn) * corner.x + cos(puffTurn) * corner.y);\ngl_Position = projectionMatrix * mvPosition;',
        );
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPuffLook;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor *= vPuffLook;');
    };
    m.customProgramCacheKey = () => 'smokePuffs';
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.name = 'smoke puffs';
    this.mesh.matrixAutoUpdate = false;
    this.mesh.raycast = () => {};
    this.mesh.onBeforeRender = (_r, _s, camera) => void camera.getWorldDirection(this.ahead);
  }

  /** The puffs as they are now. `puffs`: the oldest first. */
  write(puffs: Iterable<Puff>): void {
    const list = this.order;
    list.length = 0;
    for (const puff of puffs) if (puff.shown) list.push({ puff, depth: puff.position.dot(this.ahead) });
    if (list.length > MOST_PUFFS) list.splice(0, list.length - MOST_PUFFS);
    list.sort((a, b) => b.depth - a.depth);
    this.box.makeEmpty();
    let reach = 0;
    list.forEach(({ puff }, i) => {
      this.at.setXYZW(i, puff.position.x, puff.position.y, puff.position.z, puff.size);
      this.look.setXYZW(i, puff.color.r, puff.color.g, puff.color.b, puff.opacity);
      this.turn.setX(i, puff.turn);
      this.box.expandByPoint(puff.position);
      reach = Math.max(reach, puff.size);
    });
    const g = this.mesh.geometry;
    g.instanceCount = list.length;
    this.mesh.visible = list.length > 0;
    if (!list.length) return;
    for (const a of [this.at, this.look, this.turn]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, list.length * a.itemSize);
      a.needsUpdate = true;
    }
    this.box.getBoundingSphere(g.boundingSphere!);
    g.boundingSphere!.radius += reach * Math.SQRT1_2; // a square turned any way about its middle
  }
}
