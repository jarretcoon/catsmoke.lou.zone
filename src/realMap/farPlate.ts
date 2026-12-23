// `?map=real`: the world beyond 300 m is a third of what a frame costs, and from one frame to the next hardly anything of it changes but the way the
// camera looks. So it is drawn onto a plate, a picture somewhat wider than the screen: half of it in one frame, half in the next. Every frame lays the
// last finished plate behind the near world, turned to where the camera looks now.
//
// A plate is one or two frames old. Whatever would show that draws a whole new one at once: a turn past the plate's edge, a jump, a change of view or
// size, and any picture that is not part of the running game (deltaTime 0: photos, the checks).

import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { districtParts } from '../streaming/partCull.ts';
import type { SeenPart } from '../streaming/partCull.ts';
import { covers, firstHalf, MOVED_M, plateSize } from './plateMath.ts';

const LAY = {
  vertexShader: 'varying vec2 vAt;\nvoid main() {\n  vAt = position.xy;\n  gl_Position = vec4(position.xy, 1.0, 1.0);\n}',
  fragmentShader:
    'uniform sampler2D plate;\nuniform mat3 turn;\nuniform vec2 screenTan;\nuniform vec2 plateTan;\nvarying vec2 vAt;\nvoid main() {\n  vec3 d = turn * vec3(vAt * screenTan, -1.0);\n  gl_FragColor = vec4(texture2D(plate, d.xy / (-d.z * plateTan) * 0.5 + 0.5).rgb, 1.0);\n}',
};
const COPY = {
  vertexShader: 'varying vec2 vAt;\nvoid main() {\n  vAt = uv;\n  gl_Position = vec4(position.xy, 1.0, 1.0);\n}',
  fragmentShader: 'uniform sampler2D plate;\nvarying vec2 vAt;\nvoid main() {\n  gl_FragColor = texture2D(plate, vAt);\n}',
};
const flat = (shader: typeof LAY, uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ ...shader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });

/** From where, and how wide, a plate was drawn. */
interface Shot {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  fov: number;
  aspect: number;
  tan: THREE.Vector2;
}
const newShot = (): Shot => ({ position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), fov: 0, aspect: 0, tan: new THREE.Vector2() });

export interface PlateScenes {
  sky: THREE.Scene;
  skyCamera: THREE.PerspectiveCamera;
  world: THREE.Scene;
  worldCamera: THREE.PerspectiveCamera;
  /** Draws the world's far pass (farView.ts's drawFar); `leaveOut` is called when its own hiding and showing is done, and returns what puts things back. */
  drawWorld: (renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, leaveOut: () => () => void) => void;
}

const quat = new THREE.Quaternion();
const turning = new THREE.Matrix4();
const rows = new Float64Array(9);

export class FarPlate {
  /** What it did, for the timing scripts: whole plates and halves drawn, and the draws of the last two halves. */
  readonly stats = { whole: 0, halves: 0, calls: [0, 0], share: 0.5 };
  private readonly s: PlateScenes;
  private back: THREE.WebGLRenderTarget | null = null;
  private front: THREE.WebGLRenderTarget | null = null;
  private shown = newShot();
  private coming = newShot();
  private ready = false;
  private halfDone = false;
  /** The districts whose solid things the first half draws. What is see-through needs all that is behind it: the second half draws that. */
  private readonly chosen = new Map<THREE.Object3D, SeenPart>();
  /** What the first half leaves out besides districts: all but the lights, for a light left out would change every shader. */
  private rest: THREE.Object3D[] = [];
  private restAge = Infinity;
  private restOf = '';
  private share = 0.5;
  private readonly lay = flat(LAY, { plate: { value: null }, turn: { value: new THREE.Matrix3() }, screenTan: { value: new THREE.Vector2() }, plateTan: { value: new THREE.Vector2() } });
  private readonly copy = flat(COPY, { plate: { value: null } });
  private readonly quad = new FullScreenQuad();

  constructor(scenes: PlateScenes) {
    this.s = scenes;
  }

  /** Puts the far world, as `camera` sees it now, into `target`. `live`: part of the running game, so a plate a frame or two old will do. */
  render(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, camera: THREE.PerspectiveCamera, live: boolean): void {
    this.fit(target);
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const tanX = tanY * camera.aspect;
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    try {
      if (!live || !this.ready || !this.fits(this.shown, camera, tanX, tanY)) {
        this.aim(camera, tanX, tanY, target);
        this.sky(renderer);
        this.world(renderer, null);
        this.finish(renderer);
        this.stats.whole++;
      } else if (!this.halfDone) {
        this.aim(camera, tanX, tanY, target);
        this.sky(renderer);
        this.choose();
        this.stats.calls[0] = this.world(renderer, true);
        this.halfDone = true;
        this.stats.halves++;
      } else {
        this.stats.calls[1] = this.world(renderer, false);
        const [a, b] = this.stats.calls;
        if (a + b > 0) this.share = THREE.MathUtils.clamp(this.share + (0.25 * (b - a)) / (a + b), 0.05, 0.95);
        this.stats.share = this.share;
        this.finish(renderer);
        this.stats.halves++;
      }
      this.turnTo(camera);
      const u = this.lay.uniforms;
      u.plate.value = this.front!.texture;
      (u.turn.value as THREE.Matrix3).set(rows[0], rows[1], rows[2], rows[3], rows[4], rows[5], rows[6], rows[7], rows[8]);
      (u.screenTan.value as THREE.Vector2).set(tanX, tanY);
      (u.plateTan.value as THREE.Vector2).copy(this.shown.tan);
      this.quad.material = this.lay;
      renderer.setRenderTarget(target);
      this.quad.render(renderer);
    } finally {
      renderer.autoClear = auto;
    }
  }

  dispose(): void {
    this.back?.dispose();
    this.front?.dispose();
    this.back = this.front = null;
    this.ready = this.halfDone = false;
    this.lay.dispose();
    this.copy.dispose();
    this.quad.dispose();
  }

  private fit(target: THREE.WebGLRenderTarget): void {
    const { width, height } = plateSize(target.width, target.height);
    if (this.back && this.back.width === width && this.back.height === height && this.back.samples === target.samples) return;
    this.back?.dispose();
    this.front?.dispose();
    this.back = new THREE.WebGLRenderTarget(width, height, { type: target.texture.type, samples: target.samples });
    this.front = new THREE.WebGLRenderTarget(width, height, { type: target.texture.type, depthBuffer: false });
    this.ready = this.halfDone = false;
  }

  /** The rotation from the camera's view into the shown plate's, into `rows`. */
  private turnTo(camera: THREE.Camera, shot = this.shown): void {
    const e = turning.makeRotationFromQuaternion(quat.copy(shot.quaternion).invert().multiply(camera.quaternion)).elements;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) rows[r * 3 + c] = e[c * 4 + r];
  }

  private fits(shot: Shot, camera: THREE.PerspectiveCamera, tanX: number, tanY: number): boolean {
    // (a view that is easing wider or narrower still lies on the plate: the turn below allows for it)
    if (shot.aspect !== camera.aspect || Math.abs(shot.fov - camera.fov) > 3 || shot.position.distanceToSquared(camera.position) > MOVED_M * MOVED_M) return false;
    this.turnTo(camera, shot);
    return covers(rows, tanX, tanY, shot.tan.x, shot.tan.y);
  }

  /** The next plate is drawn from here. */
  private aim(camera: THREE.PerspectiveCamera, tanX: number, tanY: number, target: THREE.WebGLRenderTarget): void {
    const { width, height } = this.back!;
    const layers = camera.layers.mask;
    const c = this.coming;
    c.position.copy(camera.position);
    c.quaternion.copy(camera.quaternion);
    c.fov = camera.fov;
    c.aspect = camera.aspect;
    c.tan.set((tanX * width) / target.width, (tanY * height) / target.height);
    for (const to of [this.s.skyCamera, this.s.worldCamera]) {
      to.position.copy(c.position);
      to.quaternion.copy(c.quaternion);
      to.layers.mask = layers;
      to.fov = THREE.MathUtils.radToDeg(2 * Math.atan(c.tan.y));
      to.aspect = c.tan.x / c.tan.y;
      to.updateProjectionMatrix();
      to.updateMatrixWorld(true);
    }
    this.halfDone = false;
  }

  private sky(renderer: THREE.WebGLRenderer): void {
    renderer.setRenderTarget(this.back);
    renderer.clear(true, true, true);
    renderer.render(this.s.sky, this.s.skyCamera);
    renderer.clearDepth();
  }

  /** Which districts the first half takes: up to its share. All that is in no district comes last. */
  private choose(): void {
    this.chosen.clear();
    const parts = districtParts.seenBy(this.s.worldCamera);
    const n = firstHalf(parts.map((p) => p.weight), this.share);
    for (let i = 0; i < n; i++) this.chosen.set(parts[i].mount, parts[i]);
    const of = `${districtParts.version} ${this.s.world.children.length}`;
    if (++this.restAge > 60 || of !== this.restOf) {
      this.restOf = of;
      this.rest = [];
      for (const o of this.s.world.children) unlit(o, this.rest);
      this.restAge = 0;
    }
  }

  /** The far world onto the plate: all of it (null), the first half or the second. Returns the draws it took. */
  private world(renderer: THREE.WebGLRenderer, first: boolean | null): number {
    const away: THREE.Object3D[] = [];
    const hide = (list: readonly THREE.Object3D[]): void => {
      for (const o of list) {
        if (!o.visible || (first && this.chosen.has(o))) continue;
        away.push(o);
        o.visible = false;
      }
    };
    // (after the far batches are in place: they go by what is visible)
    const leaveOut = (): (() => void) => {
      if (first) hide(this.rest);
      if (first !== null) for (const p of this.chosen.values()) hide(first ? p.clear : p.solid);
      return () => {
        for (const o of away) o.visible = true;
      };
    };
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false; // the near pass draws the shadow map
    renderer.setRenderTarget(this.back);
    try {
      this.s.drawWorld(renderer, this.s.worldCamera, leaveOut);
    } finally {
      renderer.shadowMap.autoUpdate = shadows;
    }
    return renderer.info.render.calls;
  }

  private finish(renderer: THREE.WebGLRenderer): void {
    this.copy.uniforms.plate.value = this.back!.texture;
    this.quad.material = this.copy;
    renderer.setRenderTarget(this.front);
    this.quad.render(renderer);
    [this.shown, this.coming] = [this.coming, this.shown];
    this.ready = true;
    this.halfDone = false;
  }
}

/** Adds to `out` the largest pieces of `o` that hold no light and no district (each of those is a piece of its own); false when `o` is not one of them. */
function unlit(o: THREE.Object3D, out: THREE.Object3D[]): boolean {
  if ((o as THREE.Light).isLight) return false;
  const mine: THREE.Object3D[] = [];
  let dark = true;
  for (const c of o.children) if (!unlit(c, mine)) dark = false;
  if (dark) out.push(o);
  else for (const c of mine) out.push(c);
  return dark && !districtParts.has(o);
}
