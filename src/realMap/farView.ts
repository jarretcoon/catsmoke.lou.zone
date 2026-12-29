// `?map=real`: seeing miles. The game camera stops at 1,600 m (1 mile) and one depth buffer from 0.25 m to 6 miles would flicker, so the frame is drawn
// in three passes, the way the far ring (src/farRing.ts) does it: the sky and the mountains, then the world beyond 300 m (1,000 ft) with a camera
// that reaches VIEW_FAR_M, then everything nearer over it with a fresh depth buffer. No stand-in buildings: what you see is what is built.
// With a composer the first two are not drawn every frame: farPlate.ts.
// It has the far ring's face (passes, drawDirect, update, prime, pending, buildSome), so src/main.ts treats the two alike.

import * as THREE from 'three';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { farBatches } from '../streaming/farBatch.ts';
import { districtParts } from '../streaming/partCull.ts';
import { NEAR_ONLY_LAYER } from '../world/lifeMath.ts';
import { FarPlate } from './farPlate.ts';
import { indoorSight } from './indoorSight.ts';
import { EARLIER_M, MAX_PIXELS, MOVED_HIGH_M } from './plateMath.ts';

/** Where the two world passes meet, with a little overlap so there is no seam (m). */
const SPLIT_M = 300;
const OVERLAP_M = 5;
/** As far as anything is drawn: 7.5 miles. */
export const VIEW_FAR_M = 12000;

/**
 * One draw of the far pass: with the districts' batches in place of the meshes they copy, and solid things sorted by shader, so the
 * renderer changes programs a hundred times a frame and not five hundred. Far away nothing depends on the order within one renderOrder;
 * the near pass keeps three's own order.
 */
function drawFar(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, draw: () => void, leaveOut?: () => () => void): void {
  const program = (m: THREE.Material): number => (renderer.properties.get(m) as { currentProgram?: { id: number } }).currentProgram?.id ?? 0;
  renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || program(a.material!) - program(b.material!) || a.material!.id - b.material!.id || a.z - b.z || a.id - b.id);
  districtParts.hideUnseen(camera);
  const batches = [...farBatches].filter((b) => b.mount.visible);
  for (const b of batches) b.begin();
  const back = leaveOut?.();
  try {
    // (the near pass goes from where the camera is now, a few metres from where this picture may have been begun)
    districtParts.withRest(camera.position.x, camera.position.z, SPLIT_M + MOVED_HIGH_M * 2, draw);
  } finally {
    back?.();
    for (const b of batches) b.end();
    districtParts.show();
    districtParts.measure();
    renderer.setOpaqueSort(null as unknown as (a: unknown, b: unknown) => number); // three's own again
  }
}

/**
 * The last thing in the scene, and nothing at all. The renderer first asks everything in the scene whether it is visible, in order, and then draws the shadow
 * map: being asked, this one brings back what the walls hide from the camera. So the picture does without it and the shadow map does not.
 */
const gate = new THREE.Object3D();
let asked: (() => void) | null = null;
Object.defineProperty(gate, 'visible', {
  get(): boolean {
    asked?.();
    asked = null;
    return false;
  },
  set() {},
});
function gateLast(scene: THREE.Scene): void {
  const all = scene.children;
  if (all[all.length - 1] === gate) return;
  const i = all.indexOf(gate);
  if (i < 0) return void scene.add(gate);
  all.splice(i, 1);
  all.push(gate);
}

/**
 * The near pass's draw: the far pass has just placed every object, so the renderer need not go through them all again. Districts out of its reach
 * are left out of it, and of the shadow map it draws (that one reaches 260 m, src/vegasWorld.ts).
 */
function drawNear(scene: THREE.Scene, camera: THREE.PerspectiveCamera, draw: () => void): void {
  const auto = scene.matrixWorldAutoUpdate;
  scene.matrixWorldAutoUpdate = false;
  districtParts.hideBeyond(camera.position.x, camera.position.z, camera.far);
  gateLast(scene);
  districtParts.hideBehind(camera, true);
  districtParts.hideCovered(camera, scene);
  asked = () => districtParts.showBehind();
  try {
    draw();
  } finally {
    asked = null;
    districtParts.show();
    scene.matrixWorldAutoUpdate = auto;
  }
}

export class FarView {
  /** The sky pass. */
  readonly camera = new THREE.PerspectiveCamera(56, 1, 1, 45000);
  /** The world beyond SPLIT_M. */
  readonly midCamera = new THREE.PerspectiveCamera(56, 1, SPLIT_M - OVERLAP_M, VIEW_FAR_M);
  /** The world up to SPLIT_M (the game camera with a near far plane): what reads the frame's depth (ambient occlusion) reads this one's. */
  readonly nearCamera = new THREE.PerspectiveCamera(56, 1, 0.25, SPLIT_M + OVERLAP_M);
  readonly farScene = new THREE.Scene();
  /** The far ring's counters (main.ts prints them); no cells here. */
  readonly stats = { cells: 0, wanted: 0, vertices: 0, builtTotal: 0 };
  /** False: the far world is drawn every frame (the timing scripts switch it). */
  plateOn = true;
  plate: FarPlate | null = null;
  /** What the room the camera is in hides; main.ts tells it where the rooms are. */
  readonly sight = indoorSight;
  private readonly main: THREE.PerspectiveCamera;
  private readonly ranges: THREE.Object3D[] = [];

  constructor(scene: THREE.Scene, main: THREE.PerspectiveCamera) {
    this.main = main;
    const moved: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (o.userData.farLayer === true) moved.push(o);
    });
    for (const o of moved) {
      this.farScene.add(o);
      // the mountains stand about a kilometre out: they must not hide what is farther, so they write no depth, and the sky dome is drawn
      // before them (on the old map it is drawn last, at the far plane, and would paint over them)
      const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (mat) mat.depthWrite = false;
      o.renderOrder = o.renderOrder > 0 ? -2 : -1;
      if (o.renderOrder === -1) this.ranges.push(o);
    }
    this.farScene.background = scene.background;
    scene.background = null;
  }

  syncCamera(): void {
    const m = this.main;
    // far mountains stay on the horizon however high the camera is: the floor drawn after them would otherwise swallow their feet
    for (const r of this.ranges) r.position.y = Math.max(0, m.position.y - 3);
    for (const c of [this.camera, this.midCamera, this.nearCamera]) {
      c.position.copy(m.position);
      c.quaternion.copy(m.quaternion);
      c.layers.mask = m.layers.mask;
      if (c.fov !== m.fov || c.aspect !== m.aspect || (c === this.nearCamera && c.near !== m.near)) {
        c.fov = m.fov;
        c.aspect = m.aspect;
        if (c === this.nearCamera) c.near = m.near;
        c.updateProjectionMatrix();
      }
      c.updateMatrixWorld(true);
    }
    // the mid pass could not show what is only ever close, and would still send it all to be drawn
    this.midCamera.layers.disable(NEAR_ONLY_LAYER);
  }

  /** The composer's three passes; the plate stands for the first two. */
  passes(scene: THREE.Scene, _camera: THREE.Camera): RenderPass[] {
    const sync = () => this.syncCamera();
    const view = this.nearCamera;
    this.plate?.dispose();
    const plate = new FarPlate({
      sky: this.farScene,
      skyCamera: new THREE.PerspectiveCamera(56, 1, this.camera.near, this.camera.far),
      world: scene,
      worldCamera: new THREE.PerspectiveCamera(56, 1, this.midCamera.near - EARLIER_M, this.midCamera.far),
      drawWorld: (renderer, camera, leaveOut) => drawFar(renderer, camera, () => renderer.render(scene, camera), leaveOut),
    });
    this.plate = plate;
    const plated = (target: THREE.WebGLRenderTarget): boolean => this.plateOn && target.width * target.height <= MAX_PIXELS;
    const sky = new (class extends RenderPass {
      override render(...args: Parameters<RenderPass['render']>): void {
        sync();
        indoorSight.look(args[0], view, args[3] > 0);
        if (!plated(args[2])) super.render(...args);
      }
    })(this.farScene, this.camera);
    const mid = new (class extends RenderPass {
      override render(...args: Parameters<RenderPass['render']>): void {
        if (plated(args[2])) return plate.render(args[0], args[2], this.camera as THREE.PerspectiveCamera, args[3] > 0);
        const shadows = args[0].shadowMap.autoUpdate;
        args[0].shadowMap.autoUpdate = false; // the near pass draws the shadow map
        drawFar(args[0], this.camera as THREE.PerspectiveCamera, () => super.render(...args));
        args[0].shadowMap.autoUpdate = shadows;
      }
      override dispose(): void {
        plate.dispose();
        super.dispose();
      }
    })(scene, this.midCamera);
    const near = new (class extends RenderPass {
      override render(...args: Parameters<RenderPass['render']>): void {
        drawNear(scene, this.camera as THREE.PerspectiveCamera, () => super.render(...args));
      }
    })(scene, this.nearCamera);
    for (const p of [mid, near]) {
      p.clear = false;
      p.clearDepth = true;
    }
    return [sky, mid, near];
  }

  /** Without a composer (Low graphics): the same three draws straight to the canvas. */
  drawDirect(renderer: THREE.WebGLRenderer, scene: THREE.Scene, _camera: THREE.Camera): void {
    this.syncCamera();
    indoorSight.look(renderer, this.nearCamera, true);
    const auto = renderer.autoClear;
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.autoClear = true;
    renderer.render(this.farScene, this.camera);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.shadowMap.autoUpdate = false;
    drawFar(renderer, this.midCamera, () => renderer.render(scene, this.midCamera));
    renderer.shadowMap.autoUpdate = shadows;
    renderer.clearDepth();
    drawNear(scene, this.nearCamera, () => renderer.render(scene, this.nearCamera));
    renderer.autoClear = auto;
  }

  // the far ring's other calls: nothing here is built per frame
  update(): void {}
  prime(): void {}
  buildSome(): void {}
  pending(): number {
    return 0;
  }
}
