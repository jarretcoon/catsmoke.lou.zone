import * as THREE from 'three';
import { viewer, type WorldBuilder } from './builder';
import { carPaintMaterial } from './carPaint';
import { easeFarCar, farCars, makeFarCar, registerFarCars, type FarCar, type FarSource } from './carPool';
import { getCarGeos } from './westKit';
import type { DeuceState, TrafficCar } from './strip';
import { EDGE_FADE, FAR_LANES, RING, WINDOW_MAX, activeCount, brakeLevel, cruiseOf, jamFactor, laneOf, mixOf, seedWindows, takeColor, targetSpeed, windowBounds, windowHalf } from './stripFlow';
import { ABOVE_POOLS } from './drawOrder.ts';
import { givesWay } from './nearBodies';

/**
 * The Boulevard's far-car stream: the standing river of cars that real Las Vegas Boulevard is, drawn as instanced far models
 * (the same three the lots and the freeway use) around the camera. Every car is a `FarCar` record (carPool.ts), so when
 * Lou walks up to one it turns into the full car, exactly where it stood, and he can take it. Desktop-class devices only,
 * and only at medium and up (graphicsTiers.ts `farCars`): nothing here is built until a level asks for it.
 *
 * The cars live on the four through lanes, each in its own stretch of the street around the camera, 120 to 300 m each way
 * (stripFlow.ts windowHalf): the street is thickest around the camera and thins out toward 300 m. They drive by the full
 * cars' own rules (stop lines and crosswalks, the car ahead, a crash), and the full cars and the stream see each other as
 * cars ahead. A car that drives out of its window comes back in at the other end, never within 40 m of the camera, growing
 * in over its first 30 m so nothing pops. At night all of them are out, in stop-and-go waves; by day 55 %.
 */

const MAX = 160;
/** Where the instanced lamps sit on the far models (westKit.getCarGeos): the nose of the sedan. Per model the lamp slides to the model's own nose. */
const NOSE = [2.22, 2.33, 2.66];
const LAMP_Z = 2.26;
const TOPPER_Y = 1.58;

interface Slot {
  i: number;
  far: FarCar;
  model: 0 | 1 | 2;
  taxi: boolean;
  color: number;
  lane: number;
  laneX: number;
  dir: 1 | -1;
  cruise: number;
  halfLen: number;
  /** How far each way from the camera it drives (stripFlow.ts windowHalf), and the stretch of street that makes this frame (lo, hi; `free` = the end is the camera's, not the street's). */
  half: number;
  lo: number;
  hi: number;
  loFree: boolean;
  hiFree: boolean;
  /** On the road (drawn, driving); false = waiting to come in at an end of the window, or switched off by the level / the hour. */
  on: boolean;
  pos: number;
  speed: number;
  brake: number;
  scale: number;
}

export interface FarTraffic {
  /** The level's car count (0 = none; the stream is only built the first time this is above 0). */
  setCount: (n: number) => void;
  /** The nearest stream car ahead of `pos` in the lane at laneX, or null: `gap` is the distance to its centre less its half length. */
  leadOf: (laneX: number, dir: 1 | -1, pos: number) => { gap: number; speed: number } | null;
  /** Is a stream car in the lane at x between `behind` m behind `pos` and `ahead` m ahead (its own length counted)? For a full car about to change lane. */
  busy: (x: number, pos: number, dir: 1 | -1, behind: number, ahead: number) => boolean;
}

interface Deps {
  cars: TrafficCar[];
  buses: DeuceState[];
  /** Distance to the next red or yellow stop line ahead of a car on the Boulevard, or Infinity (strip.ts nextStop). */
  nextStop: (pos: number, dir: 1 | -1) => number;
  north: number;
  south: number;
}

export function createFarTraffic(b: WorldBuilder, deps: Deps): FarTraffic {
  const src: FarSource = { live: false };
  const slots: Slot[] = [];
  const byLane: Slot[][] = FAR_LANES.map(() => []);
  let wanted = 0;
  let built = false;
  let wasLive = false;
  let needReseed = true;
  let lastCamZ = 0;

  // ---- drawing: three models (paint + trim each), one head-lamp, one tail-lamp and one roof-sign draw: 9 in all
  let group: THREE.Group;
  let paint: THREE.InstancedMesh[] = [];
  let trim: THREE.InstancedMesh[] = [];
  let heads: THREE.InstancedMesh;
  let tails: THREE.InstancedMesh;
  let toppers: THREE.InstancedMesh;
  let modelSlots: Slot[][] = [[], [], []];
  const sphere = new THREE.Sphere(new THREE.Vector3(), 400);
  const cull = new THREE.Sphere();
  const col = new THREE.Color();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const qBack = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const sLamp = new THREE.Vector3();
  const UP = THREE.Object3D.DEFAULT_UP;

  const build = (): void => {
    built = true;
    const geos = getCarGeos();
    const paintMat = givesWay(carPaintMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.5 }));
    const trimMat = givesWay(new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.72, metalness: 0.1 }));
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    // the roof sign of a cab: a lit box on the sedan's roof
    const topGeo = new THREE.BoxGeometry(0.62, 0.2, 0.3);
    topGeo.translate(0, TOPPER_Y, -0.12);
    group = new THREE.Group();
    const caps = [0, 0, 0];
    for (let i = 0; i < MAX; i++) caps[mixOf(i).model]++;
    for (let k = 0; k < 3; k++) {
      // capacity for every slot of the model up to the biggest level: 160 slots, 8 of each 20 are cabs on the sedan
      const pm = new THREE.InstancedMesh(geos.paint[k], paintMat, Math.max(1, caps[k]));
      const tm = new THREE.InstancedMesh(geos.trim[k], trimMat, Math.max(1, caps[k]));
      pm.count = tm.count = 0;
      pm.setColorAt(0, col.setRGB(1, 1, 1)); // the colour buffer exists from the start (a late one would change the shader)
      group.add(pm, tm);
      paint.push(pm);
      trim.push(tm);
    }
    heads = new THREE.InstancedMesh(geos.lights, glowMat, MAX);
    tails = new THREE.InstancedMesh(geos.lights, glowMat, MAX);
    toppers = new THREE.InstancedMesh(topGeo, glowMat, MAX);
    for (const m of [heads, tails, toppers]) {
      m.count = 0;
      m.setColorAt(0, col.setRGB(1, 1, 1));
      group.add(m);
    }
    for (const m of group.children as THREE.InstancedMesh[]) {
      m.boundingSphere = sphere; // the whole stretch of street: a view that has none of it in frame draws none of it
      m.castShadow = false;
      m.receiveShadow = false;
      m.renderOrder = ABOVE_POOLS;
    }
    group.visible = false;
    b.scene.add(group);

    for (let i = 0; i < MAX; i++) {
      const mix = mixOf(i);
      const lane = laneOf(i);
      const far = makeFarCar(mix.kind, takeColor(mix), src);
      far.hidden = true;
      far.look = mix.model;
      far.x = far.z = 1e6;
      far.latAx = 1;
      far.latAz = 0;
      const s: Slot = { i, far, model: mix.model, taxi: mix.kind === 'taxi', color: mix.color, lane, laneX: FAR_LANES[lane].x, dir: FAR_LANES[lane].dir, cruise: cruiseOf(i), halfLen: far.halfLen, half: windowHalf(i), lo: 0, hi: 0, loFree: false, hiFree: false, on: false, pos: 0, speed: 0, brake: 0, scale: 1 };
      slots.push(s);
      modelSlots[mix.model].push(s);
    }
    registerFarCars(b, slots.map((s) => s.far));
  };

  const park = (s: Slot): void => {
    s.on = false;
    s.far.hidden = true;
    s.far.x = s.far.z = 1e6;
  };

  const reseed = (camZ: number): void => {
    needReseed = false;
    const n = activeCount(wanted, nightNow);
    const seedBase = (Math.round(camZ / 20) * 73856093) ^ 0x5bd1e995;
    for (let l = 0; l < FAR_LANES.length; l++) {
      const mine = slots.filter((s) => s.lane === l && !s.far.taken);
      for (const s of mine) park(s);
      const pick = mine.filter((s) => s.i < n);
      const at = seedWindows(pick.map((s) => [s.lo, s.hi] as const), seedBase + l * 101);
      pick.forEach((s, k) => {
        s.on = true;
        s.pos = at[k];
        s.speed = s.cruise * 0.55;
        s.brake = 0;
        const f = s.far;
        f.lat = 0;
        f.slow = 1;
        f.hold = 0;
        f.hidden = false;
      });
    }
  };

  let nightNow = 0;

  const sortLanes = (): void => {
    for (let l = 0; l < byLane.length; l++) byLane[l].length = 0;
    for (const s of slots) if (s.on && !s.far.taken) byLane[s.lane].push(s);
    for (const list of byLane) {
      for (let a = 1; a < list.length; a++) {
        const v = list[a];
        let c = a - 1;
        while (c >= 0 && list[c].pos > v.pos) {
          list[c + 1] = list[c];
          c--;
        }
        list[c + 1] = v;
      }
    }
  };

  /** The nearest full car or bus ahead of a stream car in its lane: gap (bumper to bumper) and its speed. */
  const fullLead = (s: Slot, out: { gap: number; speed: number }): void => {
    out.gap = Infinity;
    out.speed = 0;
    for (const o of deps.cars) {
      if (o.axis !== 'z' || o.hijacked || o.parked || o.away) continue; // a stopped car is the dodge's business (easeFarCar)
      if (!(Math.abs(o.laneX - s.laneX) < 0.5)) continue;
      const ahead = (o.mesh.position.z - s.pos) * s.dir;
      if (ahead <= 0 || ahead > 60) continue;
      const gap = ahead - o.halfLen - s.halfLen;
      if (gap < out.gap) {
        out.gap = gap;
        out.speed = o.speed;
      }
    }
    for (const f of foreign) {
      if (!(Math.abs(f.x - s.laneX) < 1.9)) continue;
      const ahead = (f.z - s.pos) * s.dir;
      if (ahead <= 0 || ahead > 60) continue;
      const gap = ahead - f.halfLen - s.halfLen;
      if (gap < out.gap) {
        out.gap = gap;
        out.speed = f.speed;
      }
    }
    for (const bus of deps.buses) {
      if (Math.abs(bus.mesh.position.x - s.laneX) > 2.4) continue;
      const ahead = (bus.mesh.position.z - s.pos) * s.dir;
      if (ahead <= 0 || ahead > 60) continue;
      const gap = ahead - bus.halfLen - s.halfLen;
      if (gap < out.gap) {
        out.gap = gap;
        out.speed = bus.speed;
      }
    }
  };

  /** Far cars of other districts that are on the Boulevard now: the cross streets' cars turning in and out of its lanes (crossRoadKit). */
  const foreign: FarCar[] = [];
  const gatherForeign = (): void => {
    foreign.length = 0;
    for (const f of farCars) {
      if (f.src === src || f.hidden || f.taken || !f.src.live || !(Math.abs(f.x) < 12)) continue;
      foreign.push(f);
    }
  };

  const lead = { gap: 0, speed: 0 };

  const drive = (s: Slot, k: number, list: Slot[], dt: number, t: number): void => {
    const f = s.far;
    easeFarCar(f, dt);
    const ahead = s.dir === 1 ? list[k + 1] : list[k - 1];
    let leadGap = Infinity;
    let leadSpeed = 0;
    if (ahead) {
      leadGap = Math.abs(ahead.pos - s.pos) - ahead.halfLen - s.halfLen;
      leadSpeed = ahead.speed * ahead.far.slow;
    }
    fullLead(s, lead);
    if (lead.gap < leadGap) {
      leadGap = lead.gap;
      leadSpeed = lead.speed;
    }
    const stop = deps.nextStop(s.pos, s.dir);
    const target = targetSpeed(s.cruise * jamFactor(s.pos, t, s.dir, s.lane, nightNow), stop, s.halfLen, leadGap);
    const was = s.speed;
    s.speed += (target - s.speed) * Math.min(1, dt * 2.2);
    let step = s.speed * f.slow * dt;
    // solid to the car ahead: it cannot drive into it (what it closes in on is lost as speed)
    if (step > 0 && step > Math.max(0, leadGap - 0.2)) {
      step = Math.max(0, leadGap - 0.2);
      s.speed = Math.min(s.speed, Math.max(0, leadSpeed));
    }
    s.pos += s.dir * step;
    s.brake = brakeLevel(s.brake, was, s.speed, target, dt);
    if (!Number.isFinite(s.pos + s.speed)) park(s); // never let a bad number reach the pose (it would reach the camera and the sound)
    f.speed = s.speed * f.slow;
    f.base = Math.max(s.speed, 1.5);
  };

  const tryEnter = (l: number, cam: THREE.Vector3): void => {
    const list = byLane[l];
    const dir = FAR_LANES[l].dir;
    const n = activeCount(wanted, nightNow);
    for (const s of slots) {
      if (s.lane !== l || s.on || s.far.taken || s.i >= n) continue;
      const z = dir === 1 ? s.lo + 0.5 : s.hi - 0.5;
      const dx = cam.x - s.laneX;
      const dz = cam.z - z;
      if (dx * dx + dz * dz < RING * RING) continue;
      // room at the entry: no car of the lane within a car length or two of it
      let room = true;
      let near: Slot | null = null;
      for (const o of list) {
        const d = Math.abs(o.pos - z);
        if (d < 14) {
          room = false;
          break;
        }
        if (!near || d < Math.abs(near.pos - z)) near = o;
      }
      if (!room) continue;
      s.on = true;
      s.pos = z;
      s.speed = near && (near.pos - z) * dir > 0 ? Math.min(s.cruise, near.speed) : s.cruise * 0.7;
      s.brake = 0;
      const f = s.far;
      f.lat = 0;
      f.slow = 1;
      f.hold = 0;
      return;
    }
  };

  b.every((dtRaw, t, night) => {
    if (!built || wanted <= 0) {
      if (built && group.visible) {
        group.visible = false;
        src.live = false;
        for (const s of slots) if (s.on) park(s);
      }
      wasLive = false;
      return;
    }
    const cam = viewer.cam;
    nightNow = night;
    const near = Math.abs(cam.x) < 380 && cam.z > deps.north - 380 && cam.z < deps.south + 380;
    if (!near) {
      if (group.visible) group.visible = false;
      src.live = false;
      wasLive = false;
      return;
    }
    src.live = true;
    for (const s of slots) {
      [s.lo, s.hi] = windowBounds(cam.z, deps.north, deps.south, s.half);
      s.loFree = s.lo > deps.north + 4.001;
      s.hiFree = s.hi < deps.south - 4.001;
    }
    if (!wasLive || needReseed || Math.abs(cam.z - lastCamZ) > 120) reseed(cam.z);
    wasLive = true;
    lastCamZ = cam.z;
    const dt = Math.min(dtRaw, 0.1);

    // a stolen car that has been given back rejoins the stream out of sight
    for (const s of slots) {
      const f = s.far;
      if (f.taken) {
        if (f.freed) {
          f.taken = false;
          f.freed = false;
          park(s);
        }
        continue;
      }
      if (s.on && (s.pos < s.lo - 1 || s.pos > s.hi + 1)) park(s);
      else if (s.on && s.i >= wanted) park(s);
    }
    sortLanes();
    for (let l = 0; l < byLane.length; l++) tryEnter(l, cam);
    sortLanes();
    if (dt > 0) {
      gatherForeign();
      for (let l = 0; l < byLane.length; l++) {
        const list = byLane[l];
        if (FAR_LANES[l].dir === 1) for (let k = list.length - 1; k >= 0; k--) drive(list[k], k, list, dt, t);
        else for (let k = 0; k < list.length; k++) drive(list[k], k, list, dt, t);
      }
    }

    // ---- write the instances
    const lampOn = night > 0.2;
    const nightK = THREE.MathUtils.clamp((night - 0.15) * 2.2, 0, 1);
    let hN = 0;
    let tN = 0;
    let topN = 0;
    for (let k = 0; k < 3; k++) {
      let c = 0;
      for (const s of modelSlots[k]) {
        const f = s.far;
        if (!s.on || f.taken) {
          f.hidden = true;
          continue;
        }
        f.x = s.laneX + f.lat;
        f.y = 0;
        f.z = s.pos;
        f.yaw = s.dir === 1 ? 0 : Math.PI;
        let scale = 1;
        if (s.loFree) scale = Math.min(scale, (s.pos - s.lo) / EDGE_FADE);
        if (s.hiFree) scale = Math.min(scale, (s.hi - s.pos) / EDGE_FADE);
        s.scale = THREE.MathUtils.clamp(scale, 0, 1);
        f.hidden = s.scale < 0.6;
        if (s.scale < 0.03) continue;
        // the camera's view, car by car: one out of frame is not written and not drawn (a view that looks away from the street draws none of the stream).
        // The world updates before the camera moves, so the frustum is a frame old: the margin grows with distance to cover the turn of that frame
        const ddx = f.x - cam.x;
        const ddz = f.z - cam.z;
        cull.center.set(f.x, 1, f.z);
        cull.radius = 5 + 0.08 * Math.sqrt(ddx * ddx + ddz * ddz);
        if (!viewer.frustum.intersectsSphere(cull)) continue;
        p.set(f.x, 0, f.z);
        q.setFromAxisAngle(UP, f.yaw);
        sc.setScalar(s.scale);
        m4.compose(p, q, sc);
        paint[k].setMatrixAt(c, m4);
        trim[k].setMatrixAt(c, m4);
        paint[k].setColorAt(c, col.setHex(s.color));
        c++;
        sLamp.set(s.scale, s.scale, s.scale * (NOSE[k] / LAMP_Z));
        if (lampOn) {
          m4.compose(p, q, sLamp);
          heads.setMatrixAt(hN, m4);
          heads.setColorAt(hN, col.setRGB(2.1 * nightK, 1.9 * nightK, 1.5 * nightK));
          hN++;
        }
        qBack.setFromAxisAngle(UP, f.yaw + Math.PI);
        m4.compose(p, qBack, sLamp);
        tails.setMatrixAt(tN, m4);
        const idle = 0.12 + 0.5 * nightK;
        const b = s.brake;
        tails.setColorAt(tN, col.setRGB(idle + b * 2.6, 0.02 + b * 0.14, 0.015 + b * 0.1));
        tN++;
        if (s.taxi) {
          m4.compose(p, q, sc);
          toppers.setMatrixAt(topN, m4);
          // a cab's roof sign: a cream box by day, lit at night
          toppers.setColorAt(topN, col.setRGB(0.8 + 0.9 * nightK, 0.78 + 0.75 * nightK, 0.66 + 0.4 * nightK));
          topN++;
        }
      }
      paint[k].count = trim[k].count = c;
      paint[k].visible = trim[k].visible = c > 0;
      paint[k].instanceMatrix.needsUpdate = trim[k].instanceMatrix.needsUpdate = true;
      if (paint[k].instanceColor) paint[k].instanceColor!.needsUpdate = true;
    }
    for (const [m, c] of [[heads, hN], [tails, tN], [toppers, topN]] as Array<[THREE.InstancedMesh, number]>) {
      m.count = c;
      m.visible = c > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    sphere.center.set(0, 1.5, cam.z);
    sphere.radius = Math.hypot(WINDOW_MAX, 16) + 8;
    group.visible = true;
  });

  // the PR check puts everything back before every view: the stream starts again from the camera's place (a seeded start)
  b.onReset(() => () => {
    needReseed = true;
    for (const s of slots) {
      const f = s.far;
      f.taken = false;
      f.freed = false;
      f.lat = 0;
      f.slow = 1;
      f.hold = 0;
    }
  });

  return {
    setCount: (n) => {
      const was = wanted;
      wanted = Math.max(0, Math.min(MAX, Math.round(n)));
      if (wanted > 0 && !built) build();
      if (was === 0 && wanted > 0) needReseed = true;
      if (wanted < was) for (const s of slots) if (s.i >= wanted && s.on) park(s);
    },
    leadOf: (laneX, dir, pos) => {
      if (!built || wanted <= 0 || !src.live) return null;
      let best: { gap: number; speed: number } | null = null;
      for (let l = 0; l < FAR_LANES.length; l++) {
        if (FAR_LANES[l].dir !== dir || !(Math.abs(FAR_LANES[l].x - laneX) <= 0.5)) continue;
        for (const s of byLane[l]) {
          const ahead = (s.pos - pos) * dir;
          if (ahead <= 0) continue;
          const gap = ahead - s.halfLen;
          if (!best || gap < best.gap) best = { gap, speed: s.speed * s.far.slow };
        }
      }
      return best;
    },
    busy: (x, pos, dir, behind, ahead) => {
      if (!built || wanted <= 0 || !src.live) return false;
      for (let l = 0; l < FAR_LANES.length; l++) {
        if (FAR_LANES[l].dir !== dir || !(Math.abs(FAR_LANES[l].x - x) <= 1.9)) continue;
        for (const s of byLane[l]) {
          const along = (s.pos - pos) * dir;
          if (along > -(behind + s.halfLen) && along < ahead + s.halfLen) return true;
        }
      }
      return false;
    },
  };
}
