// The traffic of the true-size map, drawn: one simulation (src/streaming/trafficSim.ts) for all the road tiles that are loaded, on their joined lane
// graph (laneGraph.ts), so a car drives on from one tile into the next. districtLife.ts plants a tile here; the last one to go takes it all down.
//
// Every car drawn is a real car: each slot of the simulation has a far car (carPool.ts) that stands exactly where its instance is drawn, so G takes it
// where it stands, and a driven car shoves it. A taken one leaves the simulation, and its slot comes back later as another car, out of sight.
//
// The instances are in world metres, straight in the scene (a car does not belong to the tile it happens to drive on).
import * as THREE from 'three';
import { hornOf } from '../driveModel';
import { createLaneNet, tileGraphSteps } from '../streaming/laneGraph.ts';
import type { LaneNet, TileGraph, TileInput } from '../streaming/laneGraph.ts';
import { createTrafficSim, STEP } from '../streaming/trafficSim.ts';
import type { CarPose, SimOptions, TrafficSim } from '../streaming/trafficSim.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { curbsNear, laneOff } from '../streaming/laneRoute.ts';
import { BUS_AWAY, CALLED, HIRES, REPO, REPO_HALF, RESCUE, RESCUE_HALF, SHUTTLE, SHUTTLE_HALF } from './trafficCalls';
import { hashString, makeRng } from '../streaming/rng.ts';
import { farKindShared, makeFarCar, registerDistrictFarCars, roadBlockers } from './carPool';
import type { FarCar, FarSource } from './carPool';
import type { CarKit, LifeStats } from './districtLife';
import { viewer } from './builder';
import { lampMeshOf, lampSpots as bakedLamps } from './vehicles';
import { busyOf, lampStretch, lifeMode, placeLamp, poseMatrix, stretchZ, TRAFFIC_R, TRAFFIC_R_NEAR, type LampSpot } from './lifeMath.ts';
import { lampSpots } from './carShape.ts';
import { carGlow, type CarLamps } from './carGlow.ts';
import { closeReach, hasBody } from './nearBodies.ts';
import { signalState } from './signalTime.ts';
import { trafficHonk } from './strip';
import { trafficCalls } from './trafficCalls';
import { ABOVE_POOLS } from './drawOrder.ts';

const CAR_YELLOW = 0xf2c230;
/** The most cars at a time: well over what the Strip's middle holds within TRAFFIC_R. The stress view drives every road there is. */
const CAP = 420;
const CAP_STRESS = 1400;
/** A car that drives in grows for this long, far off, instead of popping up. */
const GROW_S = 0.5;
/** How far from the camera a car left standing counts as something to drive round. */
const BLOCK_R = 170;
const clock = (): number => Performance.prototype.now.call(performance);

interface Tile {
  graph: TileGraph;
  stats: LifeStats;
  shown: boolean;
}

interface Batch {
  paint: THREE.InstancedMesh;
  trim: THREE.InstancedMesh;
  tris: number;
}

interface Traffic {
  add(t: Tile): void;
  remove(id: string): void;
  tick(t: number, night: number, id: string): void;
  sim: TrafficSim;
  net: LaneNet;
}

let live: Traffic | null = null;

/** The simulation, while there is one (a crossing's `until` is in its seconds). */
export const trafficSim = (): TrafficSim | null => live?.sim ?? null;
/** The lanes that are loaded, for somebody who drives them his own way (src/realMap/pursuit.ts). */
export const laneNet = (): LaneNet | null => live?.net ?? null;

trafficCalls.panic = (x, z) => live?.sim.panic(x, z);
trafficCalls.honkNear = (x, z, r) => live?.sim.honkNear(x, z, r) ?? false;

/** Works a tile's lane graph out, a slice at a time (nothing with `?life=off`). */
export function* trafficSteps(input: TileInput): Generator<string, TileGraph | undefined, void> {
  if (lifeMode(location.search) === 'off') return undefined;
  const steps = tileGraphSteps(input);
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
    yield 'traffic';
  }
}

/** Puts a tile's lanes in the traffic for as long as district `b` is loaded. */
export function plantTraffic(b: DistrictBuilder, graph: TileGraph, kit: CarKit, mode: 'on' | 'stress', stats: LifeStats): void {
  let slots = 0;
  for (const s of graph.segs) if (!s.link) slots += (s.density * s.len) / 100;
  stats.carSlots = Math.round(slots);
  live ??= createTraffic(b, kit, mode);
  const mine = live;
  const id = graph.id;
  mine.add({ graph, stats, shown: false });
  b.every((_dt, t, night) => mine.tick(t, night, id));
  b.res.onDispose(() => mine.remove(id));
}

function createTraffic(first: DistrictBuilder, kit: CarKit, mode: 'on' | 'stress'): Traffic {
  const scene = first.hostScene;
  const cars = mode === 'stress' ? CAP_STRESS : CAP;
  // the Deuce's buses are the simulation's last slots: meshes of their own (src/realMap/deuce.ts), no far cars
  const buses = trafficCalls.buses;
  const cap = cars + CALLED + buses.length; // the phone's cars for hire, the airport shuttle, the buses
  const hired = new Array<THREE.Object3D | null>(CALLED).fill(null); // what each car for hire is drawn as (src/realMap/realRides.ts, shuttle.ts)
  const kinds = kit.paint.length;
  const tiles = new Map<string, Tile>();
  const net = createLaneNet();

  // ---- the cars: what each slot looks like
  const kindOf = new Uint8Array(cars);
  const rgb = new Float32Array(cars * 3);
  const perKind = new Array<number>(kinds).fill(0);
  const far: FarCar[] = [];
  const src: FarSource = {
    get live(): boolean {
      return tiles.size > 0;
    },
  };
  {
    const total = kit.share.reduce((a, v) => a + v, 0);
    const col = new THREE.Color();
    for (let c = 0; c < cars; c++) {
      const R = makeRng(hashString(`traffic|car|${c}`));
      let pick = R() * total;
      let k = 0;
      while (k < kinds - 1 && pick >= kit.share[k]) pick -= kit.share[k++];
      kindOf[c] = k;
      perKind[k]++;
      const hex = R() < 0.12 ? CAR_YELLOW : kit.colors[Math.floor(R() * kit.colors.length) % kit.colors.length];
      col.setHex(hex);
      rgb.set([col.r, col.g, col.b], c * 3);
      const f = makeFarCar(farKindShared(k, hex), hex, src);
      f.look = k; // the close-up body it gets near Lou (nearCarDetail.ts)
      f.hidden = true;
      far.push(f);
    }
  }
  let unlist = (): void => {}; // takes them out of the game's list of cars again
  registerDistrictFarCars({ hostScene: scene, res: { onDispose: (fn) => (unlist = fn) } }, far);
  const lat = new Float64Array(cars); // each car's `lat` as this file last wrote it: a difference is a shove

  // ---- the meshes. They start in the first tile's own group, so its warm-up compiles their shaders, and move to the scene at the first tick.
  const group = new THREE.Group();
  group.name = 'real-traffic';
  const own: Array<THREE.Material | THREE.BufferGeometry> = [];
  const keep = <T extends THREE.Material | THREE.BufferGeometry>(x: T): T => {
    own.push(x);
    first.res.shared(x);
    return x;
  };
  const meshes: THREE.InstancedMesh[] = [];
  const make = (g: THREE.BufferGeometry, m: THREE.Material, n: number, colour: boolean): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(g, m, Math.max(1, n));
    if (colour) {
      mesh.setColorAt(0, new THREE.Color(1, 1, 1)); // makes the colour attribute; every frame writes the colours in place
      (mesh.instanceColor as THREE.InstancedBufferAttribute).setUsage(THREE.DynamicDrawUsage);
    }
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.renderOrder = ABOVE_POOLS;
    group.add(mesh);
    meshes.push(mesh);
    return mesh;
  };
  const tri = (g: THREE.BufferGeometry): number => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
  const paintMat = keep(kit.paintMaterial());
  const trimMat = keep(kit.trimMaterial());
  const batches: Batch[] = [];
  for (let k = 0; k < kinds; k++) {
    first.res.shared(kit.paint[k]);
    first.res.shared(kit.trim[k]);
    batches.push({ paint: make(kit.paint[k], paintMat, perKind[k], true), trim: make(kit.trim[k], trimMat, perKind[k], false), tris: tri(kit.paint[k]) + tri(kit.trim[k]) });
  }
  first.res.shared(kit.lights);
  const head = make(kit.lights, keep(new THREE.MeshBasicMaterial({ color: 0xfff2cc })), cap, false);
  const tail = make(kit.lights, keep(new THREE.MeshBasicMaterial({ color: 0xff2c22 })), cap, true);
  // one turn signal; a car that blinks shows two, at its front and rear corners on one side
  const amber = make(keep(new THREE.BoxGeometry(0.2, 0.15, 0.1)), keep(new THREE.MeshBasicMaterial({ color: 0xffa01e })), cap * 2, false);
  const lampTris = tri(kit.lights);
  const nose = (g: THREE.BufferGeometry): number => (g.computeBoundingBox(), g.boundingBox!.max.z);
  const stretch = kit.paint.map((p, k) => lampStretch(Math.max(nose(p), nose(kit.trim[k])))); // the lamps reach the ends of a longer car
  // where the lamps go on a close body, and the two signal corners of each far shape
  const onBody = stretch.map((_, k) => (hasBody(k) ? lampSpots(k) : undefined));
  // the halo round every lamp and the light on the road ahead (carGlow.ts)
  const glow = carGlow(cap);
  const halo = make(keep(glow.geometry), keep(glow.material), cap, false);
  halo.renderOrder = ABOVE_POOLS + 1;
  halo.onBeforeRender = (renderer, _scene, camera) => glow.sized(renderer as THREE.WebGLRenderer, camera);
  const lampsOf = stretch.map((by, k): CarLamps => {
    const on = onBody[k];
    return on ? { half: 0.62 * on.head.scale[0], y: on.head.to[1], front: on.head.to[2] } : { half: 0.6, y: 0.62, front: 2.26 * by };
  });
  const onFar = stretch.map((by): LampSpot[] => [2.24, -2.24].map((z) => ({ from: [0, 0, 0], to: [0.84, 0.62, z * by], scale: [1, 1, by] })));

  first.mount.add(group);

  // ---- the simulation
  const ball = new THREE.Sphere(new THREE.Vector3(), 4);
  const rules: SimOptions = {
    cap,
    radius: mode === 'stress' ? 1e5 : TRAFFIC_R,
    seed: 11,
    buses: buses.length,
    hire: CALLED,
    hireHalf: Array.from({ length: CALLED }, (_, i) => (i === SHUTTLE ? SHUTTLE_HALF : i === REPO ? REPO_HALF : (RESCUE_HALF[i - RESCUE] ?? 2.5))),
    stops: trafficCalls.stops,
    signal: signalState,
    halfOf: (c) => far[c].halfLen - 0.3, // the cars; the simulation knows the others
    seen(x, z) {
      ball.center.set(x, 1, z);
      return viewer.frustum.intersectsSphere(ball);
    },
    onHonk: (c, x, z) => trafficHonk.fn?.(x, z, hornOf(far[c], c >= sim.bus0)),
  };
  const sim = createTrafficSim(net, rules);

  group.userData.sim = sim; // for the lab and the probes

  trafficCalls.hire = {
    send(x, z, mesh, slot, hx, hz) {
      // a phone ride takes the first free one; the shuttle asks for its own
      for (let i = slot ?? 0; i < (slot === undefined ? HIRES : slot + 1); i++) {
        if (sim.state[sim.hire0 + i]) continue;
        const at = sim.send(sim.hire0 + i, x, z, hx, hz);
        if (at) hired[i] = mesh;
        return at && { slot: i, ...at };
      }
      return null;
    },
    guide: (i, x, z, hx, hz) => sim.guide(sim.hire0 + i, x, z, hx, hz),
    toGo: (i) => sim.toGo(sim.hire0 + i),
    eta: (i) => sim.eta(sim.hire0 + i),
    speed: (i) => sim.v[sim.hire0 + i],
    rush: (i, times) => sim.rush(sim.hire0 + i, times),
    on: (i) => sim.state[sim.hire0 + i] === 1,
    there: (i) => sim.atStop[sim.hire0 + i] >= 0,
    letGo: (i) => sim.letGo(sim.hire0 + i),
    curb(x, z) {
      const p = curbsNear(net, x, z, 110)[0];
      if (!p) return null;
      const { pts, cum } = p.seg;
      let k = 0;
      while (k * 2 + 5 < pts.length && cum[k + 1] < p.s) k++;
      const dx = pts[k * 2 + 2] - pts[k * 2];
      const dz = pts[k * 2 + 3] - pts[k * 2 + 1];
      const f = (p.s - cum[k]) / (Math.hypot(dx, dz) || 1);
      return { x: pts[k * 2] + dx * f, z: pts[k * 2 + 1] + dz * f, yaw: Math.atan2(dx, dz) };
    },
    laneOff: (x, z) => laneOff(net, x, z),
    join(i, x, z, hx, hz, mesh) {
      if (!sim.join(sim.hire0 + i, x, z, hx, hz)) return false;
      hired[i] = mesh;
      return true;
    },
    taken(i) {
      hired[i] = null;
      sim.take(sim.hire0 + i);
      sim.release(sim.hire0 + i);
    },
  };
  /** The lamps of a bus or a hired car are part of its own body; it only gets the glow. */
  const bodyLamps = new WeakMap<THREE.Object3D, CarLamps | null>();
  const lampsIn = (mesh: THREE.Object3D): CarLamps | null => {
    let l = bodyLamps.get(mesh);
    if (l !== undefined) return l;
    const at = lampMeshOf(mesh);
    const { head: front, tail: rear } = at ? bakedLamps(at) : { head: [], tail: [] };
    const mean = (of: number[]): number => of.reduce((a, b) => a + b, 0) / of.length;
    l = front.length && rear.length ? { half: mean([...front, ...rear].map((s) => Math.abs(s.x))), y: mean([...front, ...rear].map((s) => s.y)), front: Math.max(mean(front.map((s) => s.z)), -mean(rear.map((s) => s.z))) } : null;
    bodyLamps.set(mesh, l);
    return l;
  };
  let halos = 0;
  const addHalo = (l: CarLamps, stop: boolean, grow: number): void => {
    const lamp = glow.lamp.array as Float32Array;
    lamp[halos * 4] = l.half;
    lamp[halos * 4 + 1] = l.y;
    lamp[halos * 4 + 2] = l.front;
    lamp[halos * 4 + 3] = stop ? 1.3 : 0.5;
    poseMatrix(halo.instanceMatrix.array as Float32Array, halos++, pose.x, pose.y, pose.z, pose.yaw, pose.pitch, grow);
  };
  const addBodyHalo = (c: number, mesh: THREE.Object3D, night: number): void => {
    const l = night > 0.25 ? lampsIn(mesh) : null;
    if (l) addHalo(l, sim.brake[c] > 0, 1);
  };
  const drawHired = (t: number, night: number): void => {
    for (let i = 0; i < CALLED; i++) {
      const c = sim.hire0 + i;
      const mesh = hired[i];
      if (!mesh) continue;
      if (sim.state[c] !== 1) {
        hired[i] = null;
        continue;
      }
      sim.pose(c, sim.v[c] * Math.max(0, t - sim.now), pose);
      if (sim.now - sim.born[c] < 0.1) mesh.visible = true;
      mesh.position.set(pose.x, pose.y, pose.z);
      mesh.rotation.set(-pose.pitch, pose.yaw, 0);
      addBodyHalo(c, mesh, night);
    }
  };

  /** Lou, the car he drives and the cars left standing: what the traffic has to mind. */
  const setObstacles = (): void => {
    const list = sim.obstacles;
    const car = viewer.car;
    // a passenger is not in the road: the car he sits in would brake for him and never move again
    let n = car.on || !viewer.riding ? 1 : 0;
    const o = list[0];
    o.foot = !car.on;
    if (car.on) {
      o.x = car.x;
      o.y = car.y;
      o.z = car.z;
      o.yaw = car.yaw;
      o.vx = Math.sin(car.yaw) * car.speed;
      o.vz = Math.cos(car.yaw) * car.speed;
      o.hl = car.hl;
      o.hw = car.hw;
    } else {
      o.x = viewer.cat.x;
      o.y = viewer.cat.y;
      o.z = viewer.cat.z;
      o.yaw = 0;
      o.vx = viewer.catVel.x;
      o.vz = viewer.catVel.z;
      o.hl = o.hw = 0.35;
    }
    for (const c of roadBlockers()) {
      if (n >= list.length) break;
      const p = c.mesh.position;
      if (c.hijacked || (p.x - viewer.cam.x) ** 2 + (p.z - viewer.cam.z) ** 2 > BLOCK_R * BLOCK_R) continue;
      const q = list[n++];
      q.foot = false;
      q.x = p.x;
      q.y = p.y;
      q.z = p.z;
      q.yaw = c.mesh.rotation.y;
      q.vx = q.vz = 0;
      q.hl = c.halfLen - 0.3;
      q.hw = 1;
    }
    // Metro, after him with the siren on
    sim.sirens = trafficCalls.sirens;
    for (const c of trafficCalls.sirens) {
      if (n >= list.length) break;
      const q = list[n++];
      q.foot = false;
      q.x = c.x;
      q.y = c.y;
      q.z = c.z;
      q.yaw = c.yaw;
      q.vx = Math.sin(c.yaw) * c.v;
      q.vz = Math.cos(c.yaw) * c.v;
      q.hl = 2.45;
      q.hw = 0.95;
    }
    sim.obstacleCount = n;
  };

  /** What the game did to the far cars since the last frame: taken, given back, hit. */
  const readHits = (): void => {
    for (let c = 0; c < cars; c++) {
      const f = far[c];
      if (f.taken) {
        if (sim.state[c] === 1) sim.take(c);
        if (f.freed) {
          // the full car is gone: the slot is free for a new car, which drives in out of sight
          f.taken = f.freed = false;
          f.hidden = true;
          sim.release(c);
        }
        continue;
      }
      if (sim.state[c] !== 1) continue;
      if (f.lat !== lat[c]) sim.shove[c] -= f.lat - lat[c]; // `lat` is measured to the left
      if (f.hold > 0) sim.bump(c, f.slow * f.base, f.hold);
      f.hold = 0;
    }
  };

  let lastT = NaN;
  let camX = NaN;
  let camZ = NaN;
  const pose: CarPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const drawn = { calls: 0, tris: 0 };
  const nk = new Array<number>(kinds).fill(0);
  const ranges = new Map<THREE.BufferAttribute, { start: number; count: number }>();
  const range = (a: THREE.BufferAttribute, n: number, stride: number): void => {
    // the renderer empties the list after each upload; the same range goes in again
    let r = ranges.get(a);
    if (!r) ranges.set(a, (r = { start: 0, count: 0 }));
    r.count = n * stride;
    a.updateRanges.length = 0;
    a.updateRanges.push(r);
    a.needsUpdate = true;
  };
  const colourOf = (m: THREE.InstancedMesh): THREE.InstancedBufferAttribute => m.instanceColor as THREE.InstancedBufferAttribute;
  const show = (m: THREE.InstancedMesh, n: number, each: number): void => {
    m.count = n;
    m.visible = n > 0;
    if (!n) return;
    range(m.instanceMatrix, n, 16);
    if (m.instanceColor) range(m.instanceColor, n, 3);
    drawn.calls++;
    drawn.tris += n * each;
  };

  /** The buses Lou has taken the wheel of are the game's; the others stand where their slot is. */
  const readBuses = (): void => {
    for (let i = 0; i < buses.length; i++) {
      const bus = buses[i];
      const c = sim.bus0 + i;
      if (bus.driven) {
        if (sim.state[c] === 1) sim.take(c);
      } else if (sim.state[c] === 2) sim.release(c); // he left it, and it is gone: one drives in again, out of sight
      if (!bus.ridden) sim.ridden[c] = 0;
      else if (!sim.ridden[c]) sim.ridden[c] = 1;
    }
    sim.wanted = trafficCalls.waiting;
  };

  let busT = NaN;
  const drawBuses = (t: number, night = 0): void => {
    const dt = t > busT ? Math.min(0.1, t - busT) : 0;
    busT = t;
    for (let i = 0; i < buses.length; i++) {
      const bus = buses[i];
      const c = sim.bus0 + i;
      if (bus.driven) {
        if (bus.door) bus.door.visible = false;
        continue;
      }
      if (sim.state[c] !== 1) {
        if (bus.mesh.position.x === BUS_AWAY) continue;
        bus.mesh.position.set(BUS_AWAY, 0, BUS_AWAY + i * 100);
        bus.mesh.visible = false;
        bus.speed = bus.stopTimer = 0;
        bus.atStop = -1;
        continue;
      }
      if (bus.mesh.position.x === BUS_AWAY) bus.mesh.visible = true;
      sim.pose(c, sim.v[c] * Math.max(0, t - sim.now), pose);
      bus.mesh.position.set(pose.x, pose.y, pose.z);
      bus.mesh.rotation.set(-pose.pitch, pose.yaw, 0);
      addBodyHalo(c, bus.mesh, night);
      bus.laneX = pose.x;
      bus.dir = Math.cos(pose.yaw) >= 0 ? 1 : -1;
      bus.speed = sim.v[c];
      bus.atStop = sim.atStop[c];
      bus.stopTimer = bus.atStop >= 0 ? 1 : 0;
      bus.ended = sim.ridden[c] === 2;
      bus.swing = sim.segOf(c)?.lane?.k ?? 0;
      if (bus.door) bus.door.visible = bus.atStop >= 0;
      for (const w of bus.wheels) w.rotation.x += bus.speed * dt * 2;
    }
  };

  const draw = (t: number, night: number): void => {
    const on = Math.max(0, t - sim.now);
    const lampOn = night > 0.25;
    const flash = t % 0.7 < 0.38;
    let lamps = 0;
    let tails = 0;
    let turns = 0;
    halos = 0;
    nk.fill(0);
    for (const o of tiles.values()) o.stats.cars = 0;
    const headArr = head.instanceMatrix.array as Float32Array;
    const tailArr = tail.instanceMatrix.array as Float32Array;
    const tailRgb = colourOf(tail).array as Float32Array;
    const turnArr = amber.instanceMatrix.array as Float32Array;
    for (let c = 0; c < cars; c++) {
      const f = far[c];
      if (sim.state[c] !== 1) {
        if (!f.taken) f.hidden = true;
        continue;
      }
      sim.pose(c, sim.v[c] * on, pose);
      const grow = Math.max(0.02, Math.min(1, (sim.now - sim.born[c]) / GROW_S));
      f.x = pose.x;
      f.y = pose.y;
      f.z = pose.z;
      f.yaw = pose.yaw;
      f.speed = sim.v[c];
      f.lat = lat[c] = -sim.shove[c];
      f.latAx = Math.cos(pose.yaw);
      f.latAz = -Math.sin(pose.yaw);
      f.slow = f.speed / f.base;
      f.hidden = grow < 0.6;
      const k = kindOf[c];
      const bt = batches[k];
      const slot = nk[k]++;
      poseMatrix(bt.paint.instanceMatrix.array as Float32Array, slot, pose.x, pose.y, pose.z, pose.yaw, pose.pitch, grow);
      poseMatrix(bt.trim.instanceMatrix.array as Float32Array, slot, pose.x, pose.y, pose.z, pose.yaw, pose.pitch, grow);
      const ca = colourOf(bt.paint).array as Float32Array;
      ca[slot * 3] = rgb[c * 3];
      ca[slot * 3 + 1] = rgb[c * 3 + 1];
      ca[slot * 3 + 2] = rgb[c * 3 + 2];
      const back = pose.yaw + Math.PI;
      // close to the camera the car is its close body (nearBodies.ts), whose lamps are elsewhere
      const close = Math.hypot(pose.x - viewer.cam.x, pose.z - viewer.cam.z) < closeReach(k) ? onBody[k] : undefined;
      if (lampOn) {
        poseMatrix(headArr, lamps, pose.x, pose.y, pose.z, pose.yaw, pose.pitch, grow);
        if (close) placeLamp(headArr, lamps++, close.head);
        else stretchZ(headArr, lamps++, stretch[k]);
      }
      const stop = sim.brake[c] > 0;
      if (lampOn) addHalo(lampsOf[k], stop, grow);
      if (lampOn || stop) {
        // the brake lamps are the tail lamps lit up; by day they only show when it brakes
        tailRgb[tails * 3] = tailRgb[tails * 3 + 1] = tailRgb[tails * 3 + 2] = stop ? 1.5 : 0.45;
        poseMatrix(tailArr, tails, pose.x, pose.y, pose.z, back, -pose.pitch, grow);
        if (close) placeLamp(tailArr, tails++, close.tail);
        else stretchZ(tailArr, tails++, stretch[k]);
      }
      if (flash && sim.blink[c]) {
        const side = sim.blink[c] < 0 ? 1 : -1;
        poseMatrix(turnArr, turns, pose.x, pose.y, pose.z, pose.yaw, pose.pitch, grow);
        placeLamp(turnArr, turns++, close ? close.turnFront : onFar[k][0], side);
        poseMatrix(turnArr, turns, pose.x, pose.y, pose.z, pose.yaw, pose.pitch, grow);
        placeLamp(turnArr, turns++, close ? close.turnRear : onFar[k][1], side);
      }
      const tile = tiles.get(sim.segOf(c)!.tile);
      if (tile) tile.stats.cars++;
    }
    drawn.calls = drawn.tris = 0;
    for (let k = 0; k < kinds; k++) {
      show(batches[k].paint, nk[k], batches[k].tris);
      show(batches[k].trim, nk[k], 0);
    }
    show(head, lamps, lampTris);
    show(tail, tails, lampTris);
    show(amber, turns, 12);
  };
  /** Once the buses and the hired cars have their place too. */
  const drawHalos = (night: number): void => {
    show(halo, halos, 10);
    if (!halos) return;
    range(glow.lamp, halos, 4);
    glow.material.uniforms.uNight.value = Math.min(1, (night - 0.25) * 2.5);
  };

  return {
    sim,
    net,
    add(t) {
      tiles.set(t.graph.id, t);
    },
    remove(id) {
      if (!tiles.has(id)) return;
      sim.dropTile(id);
      if (tiles.size === 1) drawBuses(busT); // the last road is going, and the buses on it with it
      net.remove(id);
      tiles.delete(id);
      sim.tilesChanged();
      if (tiles.size) {
        if (group.parent !== scene) scene.add(group); // the tile it started in is going
        return;
      }
      group.removeFromParent();
      for (const m of meshes) m.dispose();
      for (const x of own) x.dispose();
      unlist();
      if (live?.sim === sim) live = null;
      trafficCalls.hire = null;
    },
    tick(t, night, id) {
      const mine = tiles.get(id)!;
      mine.stats.carCalls = mine.stats.carTris = mine.stats.carMs = 0;
      const cx = viewer.cam.x;
      const cz = viewer.cam.z;
      const t0 = clock();
      if (mode === 'on') rules.radius = trafficCalls.far ? TRAFFIC_R : TRAFFIC_R_NEAR;
      if (!mine.shown) {
        mine.shown = true;
        if (group.parent !== scene) scene.add(group);
        net.add(mine.graph);
        sim.tilesChanged(id);
        // its road comes into sight now, and its cars with it
        if (t >= lastT) sim.fillTile(id, cx, cz);
      }
      if (t === lastT) return; // another tile drove this frame
      sim.busy = busyOf(viewer.crowdScale, mode);
      if (!(t > lastT) || !((cx - camX) ** 2 + (cz - camZ) ** 2 < 200 * 200)) {
        // the start, the check's reset, or a jump across the map: the roads are full where he lands
        for (let c = 0; c < cars; c++) if (!far[c].taken) far[c].hold = far[c].lat = lat[c] = 0;
        readBuses();
        setObstacles();
        busT = NaN;
        for (const bus of buses) for (const w of bus.wheels) w.rotation.x = 0;
        sim.fill(cx, cz, t);
      } else {
        readHits();
        readBuses();
        setObstacles();
        if (t - sim.now > 0.4) sim.now = t - STEP * 2; // a long hitch is not caught up with
        for (let n = 0; n < 6 && sim.now + STEP <= t + 1e-9; n++) sim.step(cx, cz);
      }
      lastT = t;
      camX = cx;
      camZ = cz;
      draw(t, night);
      drawBuses(t, night);
      drawHired(t, night);
      drawHalos(night);
      mine.stats.carCalls = drawn.calls;
      mine.stats.carTris = drawn.tris;
      mine.stats.carMs = clock() - t0;
    },
  };
}
