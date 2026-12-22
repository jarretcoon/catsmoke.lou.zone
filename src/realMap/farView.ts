// `?map=real`: seeing miles. The game camera stops at 1,600 m (1 mile) and one depth buffer from 0.25 m to 6 miles would flicker, so the frame is drawn
// in three passes, the way the far ring (src/farRing.ts) does it: the sky and the mountains, then the world beyond 300 m (1,000 ft) with a camera
// that reaches VIEW_FAR_M, then everything nearer over it with a fresh depth buffer. No stand-in buildings: what you see is what is built.
// It has the far ring's face (passes, drawDirect, update, prime, pending, buildSome), so src/main.ts treats the two alike.

import * as THREE from 'three';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';

/** Where the two world passes meet, with a little overlap so there is no seam (m). */
const SPLIT_M = 300;
const OVERLAP_M = 5;
/** As far as anything is drawn: 7.5 miles. */
export const VIEW_FAR_M = 12000;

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
  }

  /** The composer's three passes. */
  passes(scene: THREE.Scene, _camera: THREE.Camera): RenderPass[] {
    const sync = () => this.syncCamera();
    const sky = new (class extends RenderPass {
      override render(...args: Parameters<RenderPass['render']>): void {
        sync();
        super.render(...args);
      }
    })(this.farScene, this.camera);
    const mid = new (class extends RenderPass {
      override render(...args: Parameters<RenderPass['render']>): void {
        const shadows = args[0].shadowMap.autoUpdate;
        args[0].shadowMap.autoUpdate = false; // the near pass draws the shadow map
        super.render(...args);
        args[0].shadowMap.autoUpdate = shadows;
      }
    })(scene, this.midCamera);
    const near = new RenderPass(scene, this.nearCamera);
    for (const p of [mid, near]) {
      p.clear = false;
      p.clearDepth = true;
    }
    return [sky, mid, near];
  }

  /** Without a composer (Low graphics): the same three draws straight to the canvas. */
  drawDirect(renderer: THREE.WebGLRenderer, scene: THREE.Scene, _camera: THREE.Camera): void {
    this.syncCamera();
    const auto = renderer.autoClear;
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.autoClear = true;
    renderer.render(this.farScene, this.camera);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.shadowMap.autoUpdate = false;
    renderer.render(scene, this.midCamera);
    renderer.shadowMap.autoUpdate = shadows;
    renderer.clearDepth();
    renderer.render(scene, this.nearCamera);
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
