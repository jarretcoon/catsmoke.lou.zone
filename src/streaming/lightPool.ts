// The light pool (streaming PR 1; plan: catsmoke-notes production-12-02/streaming-plan.md sections 3, 5 and 9).
//
// Three.js runs EVERY real light in every pixel of every lit material, and compiles all the shaders again whenever the number
// of lights changes. The Strip has 49 point lights (ranges 46 to 233 ft), so the shaders are written for 49 lights, which is
// about 5 s of the opening view's shader compile (plan section 1, measured) and a real cost per pixel on a phone. At real scale
// there are hundreds of places that want a light (a street light every ~125 ft over 4.5 miles), so lights have to become DATA:
//
//   - A `LightAnchor` (src/world/builder.ts) is still made by `b.light(...)` and still has its `PointLight` object, but with the
//     pool on that object is never added to the scene. It is a plain record of colour, position, range and intensity, and the
//     code that animates it (applyAtmosphere, the show lights in northStrip.ts and westSide.ts, the Sphere's glow) keeps writing
//     to it exactly as before.
//   - The pool owns `size` REAL point lights, always in the scene, so the shaders see the same number of lights forever.
//     Every 0.1 s it ranks the anchors by how much of the view they light and lends its real lights to the best ones; a real
//     light that changes hands fades out over 0.15 s and in again over 0.15 s, so nothing pops.
//   - Every frame the lent lights copy colour, position, range and intensity from their anchor, so a flickering or colour-cycling
//     light looks the same as before.
//
// A point light reaches only as far as its `distance` (three.js cuts it to zero there), so a light whose range sphere misses the
// camera's view lights nothing the player can see: with `size` at least the number of ranges that touch any view the picture is
// the same as with every light on (the PR measured this on every postcard; see the PR body). Beyond that the pool drops the
// lights that would light the fewest pixels.
//
// Spot lights: a streamed district's spot (the Welcome sign's) is a record too, and the pool owns ONE real spot light that it lends to the best of
// them. Added to the scene and taken out with its district, it changed the number of spot lights, and unloading the sign froze the game for
// 12 s while every shader was linked again. A spot the world itself put in the scene (the old map's) is not the pool's business.
//
// Rules for everything under src/streaming/* (plan section 0.2): the pool takes a SET of views (cameras), not one; it has no
// Math.random and no clock (it is driven by `dt`); ties break by anchor index, so two runs agree; it knows nothing about Lou.
//
// Plain TypeScript syntax only (no enums, no parameter properties) and no import but three.js: node strips the types and runs
// checks/unit/lightpool.test.mjs on this file directly.
import * as THREE from 'three';

/**
 * How many real point lights the pool owns when `?lightpool=` does not name a number (and when it is absent: the pool is on by default): the smallest size at which every postcard of
 * checks/postcards*.json matches the all-lights picture to within 5 levels of 255 (scripts/probes/lightpool-compare.mjs; the table is in the PR).
 * At 16 one view loses a few pixels by up to 36 levels, at 12 a view loses a whole lit wall.
 */
export const DEFAULT_POOL_SIZE = 20;
/** The most real lights `?lightpool=N` may ask for. */
export const MAX_POOL_SIZE = 64;
/** Seconds between two re-rankings of the anchors. */
const RETARGET_EVERY = 0.1;
/** Seconds a lent light takes to fade out, and again to fade in. */
const FADE = 0.15;
/** An anchor that already has a real light needs to be this much worse than a newcomer to lose it (no flicker between two near equals). */
const HOLD = 1.3;
/** A camera that moves this far (m) between two re-rankings has been teleported (a ride, Continue, a check view): hand every light over at once. */
const JUMP_M = 30;
/** A light dimmer than this lights nothing. */
const MIN_INTENSITY = 1e-3;

/**
 * The pool is on by default: no `?lightpool=`, `?lightpool=1` (or on, true, or any word that is not a number) gives the default size, and
 * `?lightpool=N` (2 to 64) gives N lights. `?lightpool=0` (or off, false, or a negative number) turns it off: every point light is an
 * ordinary scene child again, exactly as the game was before the pool. Returns the size, 0 for off.
 */
export function poolSizeFromSearch(search: string): number {
  const v = new URLSearchParams(search).get('lightpool');
  if (v === null || v === '') return DEFAULT_POOL_SIZE;
  if (v === '0' || v === 'off' || v === 'false') return 0;
  const n = Number(v);
  if (!Number.isFinite(n)) return DEFAULT_POOL_SIZE;
  if (n <= 0) return 0;
  if (n === 1) return DEFAULT_POOL_SIZE;
  return Math.min(MAX_POOL_SIZE, Math.floor(n));
}

/**
 * Runs `make` without touching the shared random stream. Every three.js object draws four numbers from Math.random for its uuid, and the
 * check (and the seeded builds that follow rule 0.2) pin that stream: world building and the sim read it in a fixed order, so 64 extra
 * lights made before the world would move every random number after them and change the picture. A counter gives the pool's lights
 * their (unique, never used) uuids instead.
 */
let idCounter = 0;
function withoutSharedRandom<T>(make: () => T): T {
  const real = Math.random;
  Math.random = () => (idCounter = (idCounter + 0x9e3779b1) >>> 0) / 4294967296;
  try {
    return make();
  } finally {
    Math.random = real;
  }
}

export interface PoolStats {
  /** Real lights the pool owns. */
  size: number;
  /** Anchors whose range touches a view and that are bright enough to matter, at the last re-ranking. */
  relevant: number;
  /** Anchors that touch a view but got no real light (relevant minus size, never below 0): 0 means the picture is complete. */
  dropped: number;
  /** Real lights lent out right now. */
  lent: number;
  /** How many times a real light changed hands, and how many times every light was handed over at once. */
  swaps: number;
  jumps: number;
}

export interface LightPool {
  readonly size: number;
  /** Move the pool on by `dt` seconds; `views` are the cameras whose pictures must be lit (the single-player game passes one). */
  update(dt: number, views: ReadonlyArray<THREE.Camera>): void;
  /** Forget who holds what; the next update hands the lights out fresh (the PR check calls this with the rest of resetSim). */
  reset(): void;
  /**
   * The anchors array had anchors added or REMOVED (a streamed district was mounted or unloaded, src/streaming/districtHost.ts): the lights
   * are held by position in that array, so find each held anchor again (by object) and drop the lights whose anchor is gone. Adding at the
   * end needs no call (the pool reads the array live); removing from the middle does.
   */
  rebind(): void;
  stats(): PoolStats;
  /** Indices (into the anchors array) of the anchors that hold a real light right now, in slot order. */
  lent(): number[];
  /**
   * Check and dev builds only (the pixel probe, scripts/probes/lightpool-compare.mjs):  puts every point-light anchor in the scene as an ordinary
   * light and silences the pool, so the same frame can be drawn both ways from one state;  puts it back. A light count change recompiles shaders.
   */
  reference(on: boolean): void;
}

interface Slot {
  light: THREE.PointLight;
  /** Index into the anchors array, -1 when the slot is free. */
  anchor: number;
  /** 0 (dark) to 1 (the anchor's own brightness). */
  fade: number;
  /** The anchor lost its place: fade out, then free the slot. */
  leaving: boolean;
  /** The anchor object itself (the index above moves when anchors are removed from the array); null when free. */
  ref: object | null;
}

interface View {
  pos: THREE.Vector3;
  frustum: THREE.Frustum;
}

/**
 * Makes the pool: `size` real point lights added to `scene`. `anchors` is read live (a light made after this call is picked up at
 * the next re-ranking). Point anchors share the `size` real point lights; spot anchors that are not in a scene share the one real spot light.
 */
export function createLightPool(scene: THREE.Scene, anchors: ReadonlyArray<{ readonly light: THREE.Light }>, size: number): LightPool {
  const n = Math.max(1, Math.min(MAX_POOL_SIZE, Math.floor(size)));
  const slots: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const light = withoutSharedRandom(() => new THREE.PointLight(0xffffff, 0, 1, 1.3));
    light.name = `pool-light-${i}`;
    scene.add(light);
    slots.push({ light, anchor: -1, fade: 0, leaving: false, ref: null });
  }
  const spot = withoutSharedRandom(() => new THREE.SpotLight(0xffffff, 0, 1, 0.5, 0.5, 1.3));
  spot.name = 'pool-spot';
  scene.add(spot, spot.target);
  const held = new Map<number, Slot>();
  const views: View[] = [];
  const lastPos: THREE.Vector3[] = [];
  const m4 = new THREE.Matrix4();
  const one = new THREE.Vector3(1, 1, 1);
  const sphere = new THREE.Sphere();
  let started = false;
  let acc = 0;
  let relevant = 0;
  let swaps = 0;
  let jumps = 0;

  const lightOf = (i: number): THREE.PointLight | null => {
    const l = anchors[i].light as THREE.PointLight;
    return l.isPointLight ? l : null;
  };

  /**
   * How much of the picture an anchor lights: its brightness times the share of the sky its range sphere covers as seen from the camera.
   * 0 = lights nothing in any view. (An earlier version added a small constant to the coverage, so a far light ranked by its brightness alone:
   * it dropped lights that lit a visible wall and kept dim lamps. Without the constant 24 lights match the all-lights picture to 5 levels
   * of 255 in the 21 views that lose the most; with it, to 24 levels in 1,644 pixels. See the PR body.)
   */
  const score = (l: THREE.PointLight): number => {
    if (l.intensity < MIN_INTENSITY) return 0;
    const range = l.distance > 0 ? l.distance : 1e5;
    sphere.set(l.position, range);
    let best = 0;
    for (const v of views) {
      if (!v.frustum.intersectsSphere(sphere)) continue;
      const t = Math.min(1, range / Math.max(v.pos.distanceTo(l.position), 1e-3));
      // the solid angle of the range sphere seen from the camera, as a share of a hemisphere: 1 once the camera is inside it
      // (that is 1 - sqrt(1 - t²), written so that a tiny t does not round to 0)
      const cover = (t * t) / (1 + Math.sqrt(1 - t * t));
      const s = l.intensity * cover;
      if (s > best) best = s;
    }
    return best;
  };

  const readViews = (cams: ReadonlyArray<THREE.Camera>): boolean => {
    let jumped = cams.length !== views.length;
    while (views.length < cams.length) views.push({ pos: new THREE.Vector3(), frustum: new THREE.Frustum() });
    views.length = cams.length;
    while (lastPos.length < cams.length) lastPos.push(new THREE.Vector3(Infinity, 0, 0));
    for (let i = 0; i < cams.length; i++) {
      const c = cams[i];
      // from the camera's position and orientation as they are NOW (its matrices are one frame old at this point of the frame)
      m4.compose(c.position, c.quaternion, one).invert();
      views[i].frustum.setFromProjectionMatrix(m4.premultiply(c.projectionMatrix));
      views[i].pos.copy(c.position);
      if (lastPos[i].distanceTo(c.position) > JUMP_M) jumped = true;
      lastPos[i].copy(c.position);
    }
    return jumped;
  };

  const free = (s: Slot): void => {
    if (s.anchor >= 0) held.delete(s.anchor);
    s.anchor = -1;
    s.ref = null;
    s.fade = 0;
    s.leaving = false;
    s.light.intensity = 0;
  };

  const retarget = (snap: boolean): void => {
    const scores: number[] = [];
    const order: number[] = [];
    for (let i = 0; i < anchors.length; i++) {
      const l = lightOf(i);
      let s = l ? score(l) : 0;
      if (s > 0) {
        const slot = held.get(i);
        if (slot && !slot.leaving && !snap) s *= HOLD;
        order.push(i);
      }
      scores[i] = s;
    }
    order.sort((a, b) => scores[b] - scores[a] || a - b);
    relevant = order.length;
    const want = new Set(order.slice(0, n));
    if (snap) {
      for (const s of slots) free(s);
      jumps++;
    } else {
      for (const s of slots) {
        if (s.anchor < 0) continue;
        s.leaving = !want.has(s.anchor);
      }
    }
    let next = 0;
    for (const i of want) {
      if (held.has(i)) continue;
      while (next < n && slots[next].anchor >= 0) next++;
      if (next >= n) break; // every slot is busy fading out: the next re-ranking hands this one a light
      const s = slots[next];
      s.anchor = i;
      s.ref = anchors[i];
      s.fade = snap ? 1 : 0;
      s.leaving = false;
      held.set(i, s);
      swaps++;
    }
  };

  /** Copy each lent light's anchor onto its real light (every frame: an animated light keeps its own timing), and run the fades. */
  const apply = (dt: number): void => {
    for (const s of slots) {
      if (s.anchor < 0) continue;
      if (s.leaving) {
        s.fade -= dt / FADE;
        if (s.fade <= 0) {
          free(s);
          continue;
        }
      } else if (s.fade < 1) {
        s.fade = Math.min(1, s.fade + dt / FADE);
      }
      const src = lightOf(s.anchor);
      if (!src) {
        free(s);
        continue;
      }
      const l = s.light;
      l.color.copy(src.color);
      l.position.copy(src.position);
      l.distance = src.distance;
      l.decay = src.decay;
      l.intensity = src.intensity * s.fade;
    }
  };

  /** The pool's one spot takes the values of the spot anchor that lights the most of the view (no fade: there are only a few, far apart). */
  const lendSpot = (): void => {
    let best: THREE.SpotLight | null = null;
    let bestScore = 0;
    for (const a of anchors) {
      const l = a.light as THREE.SpotLight;
      if (!l.isSpotLight || l.parent) continue;
      const s = score(l as unknown as THREE.PointLight); // the same measure: brightness, range and where it stands
      if (s > bestScore) {
        best = l;
        bestScore = s;
      }
    }
    if (!best) {
      spot.intensity = 0;
      return;
    }
    spot.color.copy(best.color);
    spot.position.copy(best.position);
    spot.target.position.copy(best.target.position);
    spot.angle = best.angle;
    spot.penumbra = best.penumbra;
    spot.distance = best.distance;
    spot.decay = best.decay;
    spot.intensity = best.intensity;
  };

  return {
    size: n,
    update(dt, cams) {
      const jumped = readViews(cams);
      acc += dt;
      if (!started || jumped || acc >= RETARGET_EVERY) {
        acc = 0;
        retarget(!started || jumped);
        started = true;
      }
      apply(dt);
      lendSpot();
    },
    reset() {
      for (const s of slots) free(s);
      held.clear();
      spot.intensity = 0;
      lastPos.length = 0;
      started = false;
      acc = 0;
    },
    rebind() {
      const index = new Map<object, number>();
      for (let i = 0; i < anchors.length; i++) index.set(anchors[i], i);
      held.clear();
      for (const s of slots) {
        if (s.anchor < 0) continue;
        const j = s.ref ? index.get(s.ref) : undefined;
        if (j === undefined) {
          // its anchor was removed: the light goes dark now (the area it lit has just been unloaded) and the slot is free
          s.anchor = -1;
          s.ref = null;
          s.fade = 0;
          s.leaving = false;
          s.light.intensity = 0;
        } else {
          s.anchor = j;
          held.set(j, s);
        }
      }
    },
    stats() {
      let lent = 0;
      for (const s of slots) if (s.anchor >= 0) lent++;
      return { size: n, relevant, dropped: Math.max(0, relevant - n), lent, swaps, jumps };
    },
    lent() {
      return slots.filter((s) => s.anchor >= 0).map((s) => s.anchor);
    },
    reference(on) {
      for (let i = 0; i < anchors.length; i++) {
        const l = lightOf(i);
        if (!l) continue;
        if (on) {
          if (!l.parent) scene.add(l);
        } else if (l.parent === scene) scene.remove(l);
      }
      for (const s of slots) s.light.visible = !on;
    },
  };
}
