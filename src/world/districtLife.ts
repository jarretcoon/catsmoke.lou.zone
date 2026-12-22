// People on the sidewalks and cars in the lanes of a rebuilt district (streaming PR 6b): the CONSUMER of the closed-form agents of
// src/streaming/agents.ts. Where somebody is, and which way they face, is a pure function of (district, path, index, time, seed); this file
// only draws it, with the kits the game already has: the crowd's instanced bodies (humanKit.ts CrowdBatch, three levels of detail and a
// soft shadow blob each) and the Strip's traffic batches (westKit.ts getCarGeos: paint, trim and lamps per body kind).
//
// Flag-only for now: it is planted by the S1 and S2 districts (`?district=s1`, `?district=s2`), which no normal visit loads, so the street crowd
// (streetCrowd.ts) and the compressed Strip (strip.ts) are untouched. `?life=off` draws nothing (to measure what the life costs), `?life=stress`
// fills every slot and draws out to the district's edge (the peak the numbers are quoted at).
//
// Every car drawn is a real car: each slot has a far car (carPool.ts) that moves with its instance, so G takes it where it stands (the full car replaces
// the instance), and a driven car shoves it aside. A taken one comes back to its lane once the full car is gone and nobody is near.
//
// What it does not do yet (each is its own PR): parties, children, props and strollers; people stepping round Lou or each other; cars slowing for
// Lou, for a crossing car or for a signal, and turning through a junction (a lane ends where its way ends, and the car fades out there and comes
// in again at the start); the walkways of pedestrian streets and plazas (only the sidewalks the road generator builds are here).
//
// The car kit is a hook: `plantLife(b, paths, { carKit })` takes any object of the `CarKit` shape, so the cars lane's detail pass plugs in by
// changing `getCarGeos()` or by passing its own kit; nothing here knows how many body kinds there are or what they look like.
import * as THREE from 'three';
import { adultScale, bit, CrowdBatch, crowdLook, crowdMaterial, OPT, POSE } from '../humanKit';
import { carPose, carSlots, carStart, fillOrder, spread, strollPose, walkerGroup, walkerHabit, walkerParams, walkerSlots, walkerStops } from '../streaming/agents.ts';
import type { WalkerGroup, WalkerHabit } from '../streaming/agents.ts';
import type { WalkerParams } from '../streaming/agents.ts';
import { checkLanes, checkWalkways, pathNear } from '../streaming/paths.ts';
import type { MetaLane, MetaLaneInput, MetaWalkway, MetaWalkwayInput } from '../streaming/paths.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { carPaintMaterial } from './carPaint';
import { easeFarCar, farKindShared, makeFarCar, registerDistrictFarCars } from './carPool';
import type { FarCar, FarSource } from './carPool';
import { viewer } from './builder';
import { MIN_FADE, NEAR_MAX, CLOSE_MAX, LOD_CLOSE, PEOPLE_R, CARS_R, STRIDE, bodyLod, busyOf, fadeLevel, lifeMode, walkStrength, yawMatrix } from './lifeMath.ts';
import { walkersOf } from './walkerLife';
import { getCarGeos } from './westKit';

/** What the car consumer reads from a body kit. Everything else (how many kinds, what they look like) is the kit's business. */
export interface CarKit {
  /** The painted panels of each body kind, in car space: the origin on the ground under the middle, the front toward +z. Shared: never disposed here. */
  paint: THREE.BufferGeometry[];
  /** The unpainted parts (glass, bumpers, wheels) of each kind, the same shape and order as `paint`. */
  trim: THREE.BufferGeometry[];
  /** The two head lamps as one geometry; the tail lamps are the same geometry turned round. */
  lights: THREE.BufferGeometry;
  /** How often each kind turns up (any scale, one number per kind). */
  share: number[];
  /** Body colours (0xrrggbb) a car is painted one of. */
  colors: number[];
  /** Made once per district, white (each car's colour is an instance colour). */
  paintMaterial(): THREE.Material;
  trimMaterial(): THREE.Material;
}

/** The Strip's own cars (westKit.ts getCarGeos): sedan, SUV and cargo van, as `buildInstancedTraffic` mixes them. */
export function westCarKit(): CarKit {
  const g = getCarGeos();
  return {
    paint: g.paint,
    trim: g.trim,
    lights: g.lights,
    share: [0.473, 0.387, 0.14],
    colors: [0xe8eaed, 0x48505c, 0x7b828c, 0xa8242c, 0x244e86, 0xc9b48a, 0xd8a828, 0x3b6e52],
    paintMaterial: () => carPaintMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.5 }),
    trimMaterial: () => new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.72, metalness: 0.1 }),
  };
}

export interface LifeOptions {
  carKit?: CarKit;
  /** Overrides `?life=`. */
  mode?: 'on' | 'off' | 'stress';
}

/** What one district's life drew on the last frame (also in the mount's `userData.life`, for the lab and the check). */
export interface LifeStats {
  mode: 'on' | 'off' | 'stress';
  /** Slots at the busiest hour: the most people and cars the district can show. */
  walkerSlots: number;
  carSlots: number;
  /** Drawn on the last frame. */
  walkers: number;
  cars: number;
  /** Instanced meshes with something to draw, and the triangles in them (blob shadows and lamps included). */
  calls: number;
  tris: number;
  /** Milliseconds the update took on the last frame (the page's real clock). */
  ms: number;
  /** Milliseconds the build took: working the paths out of the road data, and everything else (the bodies, the cars, the per-person looks). */
  pathsMs: number;
  buildMs: number;
}

/** What a district hands over: its walkways and lanes, in world metres (the road generator's pathsOf makes them; a tile's meta carries the same shapes). */
export interface LifePaths {
  walkways: MetaWalkwayInput[];
  lanes: MetaLaneInput[];
}

const CAR_YELLOW = 0xf2c230;
/** A taken car's slot drives again only this far from the camera. */
const BACK_M = 120;
/** From heading `a` a share `k` of the way round to `b`, the short way. */
const turnTo = (a: number, b: number, k: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const clock = (): number => Performance.prototype.now.call(performance);

/**
 * Plants the people and cars of `paths` (world metres, from roadgen/paths.ts) in district `b`. Returns what it drew, updated every frame.
 * The paths go through the meta validators first, so a bad one is refused by name.
 */
export function plantLife(b: DistrictBuilder, source: LifePaths | (() => LifePaths), opts: LifeOptions = {}): LifeStats {
  const mode = opts.mode ?? lifeMode(location.search);
  const stats: LifeStats = { mode, walkerSlots: 0, carSlots: 0, walkers: 0, cars: 0, calls: 0, tris: 0, ms: 0, pathsMs: 0, buildMs: 0 };
  const built0 = clock();
  b.mount.userData.life = stats;
  if (mode === 'off') return stats;
  const paths = typeof source === 'function' ? source() : source;
  stats.pathsMs = clock() - built0;
  const id = b.def.id;
  const seed = b.def.seed ?? 0;
  const walkways = checkWalkways(id, paths.walkways) as MetaWalkway[];
  const lanes = checkLanes(id, paths.lanes) as MetaLane[];
  const fx = b.frame.x;
  const fy = b.frame.y;
  const fz = b.frame.z;
  const peopleR = mode === 'stress' ? Infinity : PEOPLE_R;
  const carsR = mode === 'stress' ? Infinity : CARS_R;

  // ------------------------------------------------------------ people
  let nPeople = 0;
  for (const w of walkways) nPeople += walkerSlots(w);
  stats.walkerSlots = nPeople;
  const walkFirst = new Int32Array(walkways.length);
  const params: WalkerParams[] = []; // a pair's two share the first one's numbers and habits
  const habits: WalkerHabit[] = [];
  const stops: number[][] = []; // where each stops on the way: never in a traffic lane
  // each lane's box, a car's half width and a body out, so most are passed over at once
  const laneBoxes = lanes.map((l) => {
    const reach = l.width / 2 + 1;
    const xs = l.points.filter((_, i) => i % 2 === 0);
    const zs = l.points.filter((_, i) => i % 2 === 1);
    return { l, reach, x0: Math.min(...xs) - reach, x1: Math.max(...xs) + reach, z0: Math.min(...zs) - reach, z1: Math.max(...zs) + reach };
  });
  const offLane = (y: number) => (x: number, z: number): boolean =>
    laneBoxes.every(({ l, reach, x0, x1, z0, z1 }) => {
      if (x < x0 || x > x1 || z < z0 || z > z1 || Math.abs(l.y - y) > 2) return true;
      const p = l.points;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i];
        const dz = p[i + 3] - p[i + 1];
        const u = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - p[i] - dx * u, z - p[i + 1] - dz * u) < reach) return false;
      }
      return true;
    });
  const groups: WalkerGroup[] = [];
  const looks: Float32Array[] = []; // one view of 12 floats per person, made once
  const scales = new Float32Array(nPeople);
  const seeds = new Float32Array(nPeople);
  const phone = new Uint8Array(nPeople);
  const order = new Float32Array(nPeople); // where in the filling order each slot comes (agents.ts spread)
  {
    let g = 0;
    walkways.forEach((w, wi) => {
      walkFirst[wi] = g;
      const n = walkerSlots(w);
      for (let j = 0; j < n; j++, g++) {
        const group = walkerGroup(id, w, j, seed);
        groups.push(group);
        const k = walkerParams(id, w, group.lead, seed);
        const habit = walkerHabit(id, w, group.lead, seed);
        params.push(k);
        habits.push(habit);
        stops.push(walkerStops(w, k, habit, offLane(w.y)));
        const R = makeRng(hashString(`${id}|look|${w.id}|${j}|${seed}`));
        const look = crowdLook(R);
        scales[g] = adultScale(look[8], R());
        seeds[g] = R();
        if (R() < 0.14) {
          look[8] += bit(OPT.phone);
          phone[g] = 1;
        }
        looks.push(Float32Array.from(look));
        order[g] = fillOrder(j, group);
      }
    });
  }
  // Lou can stop them, beg and pose (walkerLife.ts)
  const people = nPeople > 0 ? walkersOf(b, nPeople, phone, scales, (i) => i + groups[i].mate) : null;
  let bodies: CrowdBatch[] = [];
  let blobs: THREE.InstancedMesh | null = null;
  const bodyTris = [0, 0, 0, 0];
  const addBody = (lod: number, cap: number): CrowdBatch => {
    const c = new CrowdBatch(lod, cap);
    b.res.geometry(c.mesh.geometry);
    bodyTris[lod] = (c.mesh.geometry.index ? c.mesh.geometry.index.count : c.mesh.geometry.getAttribute('position').count) / 3;
    c.mesh.frustumCulled = false;
    c.mesh.castShadow = false;
    c.mesh.receiveShadow = true;
    c.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    c.mesh.count = 0;
    b.add(c.mesh);
    return c;
  };
  if (nPeople > 0) {
    b.res.shared(crowdMaterial().mat);
    bodies = [addBody(0, Math.min(nPeople, NEAR_MAX)), addBody(1, nPeople), addBody(2, nPeople)];
    // a soft shadow blob under each (the crowd's own)
    const canvas = b.res.canvas(64, 64);
    const g2 = canvas.getContext('2d') as CanvasRenderingContext2D;
    const grad = g2.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.5)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = grad;
    g2.fillRect(0, 0, 64, 64);
    const tex = b.res.texture(new THREE.CanvasTexture(canvas));
    const blobMat = b.res.material(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    blobs = new THREE.InstancedMesh(b.res.geometry(new THREE.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2)), blobMat, nPeople);
    blobs.frustumCulled = false;
    blobs.castShadow = false;
    blobs.receiveShadow = false;
    blobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    blobs.count = 0;
    b.add(blobs);
  }

  // ------------------------------------------------------------ cars
  const kit = opts.carKit ?? westCarKit();
  const kinds = kit.paint.length;
  let nCars = 0;
  for (const l of lanes) nCars += carSlots(l);
  stats.carSlots = nCars;
  const carFirst = new Int32Array(lanes.length);
  const carS0 = new Float64Array(nCars);
  const carKind = new Uint8Array(nCars);
  const carRgb = new Float32Array(nCars * 3);
  const carOrder = new Float32Array(nCars);
  const perKind = new Array<number>(kinds).fill(0);
  {
    const total = kit.share.reduce((a, v) => a + v, 0);
    const col = new THREE.Color();
    let g = 0;
    lanes.forEach((l, li) => {
      carFirst[li] = g;
      const n = carSlots(l);
      for (let j = 0; j < n; j++, g++) {
        carS0[g] = carStart(id, l, j, seed);
        const R = makeRng(hashString(`${id}|carlook|${l.id}|${j}|${seed}`));
        let pick = R() * total;
        let k = 0;
        while (k < kinds - 1 && pick >= kit.share[k]) pick -= kit.share[k++];
        carKind[g] = k;
        perKind[k]++;
        col.setHex(R() < 0.12 ? CAR_YELLOW : kit.colors[Math.floor(R() * kit.colors.length) % kit.colors.length]);
        carRgb.set([col.r, col.g, col.b], g * 3);
        carOrder[g] = spread(j);
      }
    });
  }
  // one far car per slot, at its instance's place while it is drawn (`hidden` otherwise, so G never takes a car nobody can see)
  const src: FarSource = {
    get live(): boolean {
      return b.mount.parent !== null;
    },
  };
  const far: FarCar[] = [];
  {
    let g = 0;
    for (const l of lanes) {
      const n = carSlots(l);
      for (let j = 0; j < n; j++, g++) {
        const c = new THREE.Color(carRgb[g * 3], carRgb[g * 3 + 1], carRgb[g * 3 + 2]).getHex();
        const f = makeFarCar(farKindShared(carKind[g], c), c, src);
        f.look = carKind[g];
        f.base = f.speed = l.speed;
        f.hidden = true;
        far.push(f);
      }
    }
  }
  if (far.length) registerDistrictFarCars(b, far);
  interface Batch {
    paint: THREE.InstancedMesh;
    trim: THREE.InstancedMesh;
    tris: number;
  }
  const batches: Batch[] = [];
  let head: THREE.InstancedMesh | null = null;
  let tail: THREE.InstancedMesh | null = null;
  let lampTris = 0;
  if (nCars > 0) {
    const paintMat = b.res.material(kit.paintMaterial());
    const trimMat = b.res.material(kit.trimMaterial());
    const headMat = b.res.material(new THREE.MeshBasicMaterial({ color: 0xfff2cc }));
    const tailMat = b.res.material(new THREE.MeshBasicMaterial({ color: 0xff2c22 }));
    const tri = (g: THREE.BufferGeometry): number => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    for (let k = 0; k < kinds; k++) {
      const cap = Math.max(1, perKind[k]);
      b.res.shared(kit.paint[k]);
      b.res.shared(kit.trim[k]);
      const pm = new THREE.InstancedMesh(kit.paint[k], paintMat, cap);
      const tm = new THREE.InstancedMesh(kit.trim[k], trimMat, cap);
      pm.setColorAt(0, new THREE.Color(1, 1, 1)); // makes the colour attribute; every frame writes the colours in place
      for (const m of [pm, tm]) {
        m.frustumCulled = false;
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.count = 0;
        b.add(m);
      }
      (pm.instanceColor as THREE.InstancedBufferAttribute).setUsage(THREE.DynamicDrawUsage);
      batches.push({ paint: pm, trim: tm, tris: tri(kit.paint[k]) + tri(kit.trim[k]) });
    }
    b.res.shared(kit.lights);
    head = new THREE.InstancedMesh(kit.lights, headMat, nCars);
    tail = new THREE.InstancedMesh(kit.lights, tailMat, nCars);
    for (const m of [head, tail]) {
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0;
      b.add(m);
    }
    lampTris = tri(kit.lights);
  }

  stats.buildMs = clock() - built0 - stats.pathsMs;

  // ------------------------------------------------------------ every frame
  const nb = [0, 0, 0, 0];
  const nk = new Array<number>(kinds).fill(0);
  const range = (a: THREE.BufferAttribute, n: number, stride: number): void => {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * stride);
    a.needsUpdate = true;
  };
  b.every((dt, t, night) => {
    const t0 = clock();
    for (const f of far) f.hidden = true;
    const busy = busyOf(viewer.crowdScale, mode === 'stress' ? 'stress' : 'on');
    const cx = viewer.cam.x;
    const cy = viewer.cam.y;
    const cz = viewer.cam.z;
    // ---- people
    let drawnPeople = 0;
    if (people && blobs) {
      people.begin(dt);
      nb.fill(0);
      let nBlob = 0;
      const blobArr = blobs.instanceMatrix.array as Float32Array;
      const r2 = peopleR * peopleR;
      for (let wi = 0; wi < walkways.length; wi++) {
        const w = walkways[wi];
        if (!pathNear(w, cx, cz, peopleR)) continue;
        const first = walkFirst[wi];
        const n = walkerSlots(w);
        for (let j = 0; j < n; j++) {
          const g = first + j;
          if (order[g] >= busy) continue;
          const k = params[g];
          const h = habits[g];
          const group = groups[g];
          const p = strollPose(w, k, h, stops[g], group, t - people.late(g));
          if (p.fade <= MIN_FADE) continue;
          const stopped = people.note(g, p.x, p.y, p.z, p.fade);
          const dx = p.x - cx;
          const dy = p.y - cy;
          const dz = p.z - cz;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > r2) continue;
          const lod = bodyLod(d2, nb[0], nb[LOD_CLOSE]);
          // the close-up body is made the first time somebody stands that near: most districts never need their copy
          const c = (bodies[lod] ??= addBody(lod, Math.min(nPeople, CLOSE_MAX)));
          const slot = nb[lod]++;
          yawMatrix(c.mesh.instanceMatrix.array as Float32Array, slot, p.x - fx, p.y - fy, p.z - fz, stopped ? turnTo(p.heading, Math.atan2(viewer.cat.x - p.x, viewer.cat.z - p.z), stopped) : p.heading, scales[g]);
          c.setLook(slot, looks[g]);
          // on the phone; stopped by Lou, for him; with their other half; or, stopped on their own, looking up at the sights
          const pose = phone[g] ? POSE.phone : stopped > 0.5 ? POSE.free : group.mate !== 0 ? (group.hands && p.moving > 0.5 ? POSE.hold : POSE.talk) : p.moving < 0.5 && h.gawks ? POSE.gawk : POSE.free;
          c.setAnim(slot, p.dir * p.s * STRIDE, walkStrength(k.pace * h.paceK) * p.moving * (1 - stopped), pose, seeds[g] * 0.999 + fadeLevel(p.fade));
          c.setPartner(slot, p.partner);
          yawMatrix(blobArr, nBlob++, p.x - fx, p.y - fy + 0.075, p.z - fz, 0, p.fade);
          drawnPeople++;
        }
      }
      for (let lod = 0; lod < bodies.length; lod++) {
        const c = bodies[lod];
        if (!c) continue;
        c.mesh.count = nb[lod];
        c.mesh.visible = nb[lod] > 0;
        if (nb[lod] > 0) c.touch(nb[lod]);
      }
      people.end(dt);
      blobs.count = nBlob;
      blobs.visible = nBlob > 0;
      if (nBlob > 0) range(blobs.instanceMatrix, nBlob, 16);
    }
    // ---- cars
    let drawnCars = 0;
    let lamps = 0;
    if (nCars > 0 && head && tail) {
      nk.fill(0);
      const lampOn = night > 0.25;
      const headArr = head.instanceMatrix.array as Float32Array;
      const tailArr = tail.instanceMatrix.array as Float32Array;
      const r2 = carsR * carsR;
      for (let li = 0; li < lanes.length; li++) {
        const l = lanes[li];
        if (!pathNear(l, cx, cz, carsR)) continue;
        const first = carFirst[li];
        const n = carSlots(l);
        for (let j = 0; j < n; j++) {
          const g = first + j;
          if (carOrder[g] >= busy) continue;
          const p = carPose(l, carS0[g], t);
          if (p.fade <= MIN_FADE) continue;
          const dx = p.x - cx;
          const dz = p.z - cz;
          const f = far[g];
          if (f.taken) {
            // its full car is gone (ditched and left): the instance drives again once that happens out of sight
            if (!f.freed || dx * dx + dz * dz < BACK_M * BACK_M) continue;
            f.taken = f.freed = false;
            f.lat = 0;
          }
          if (dx * dx + dz * dz > r2) continue;
          // sideways: round a car stopped in the lane, or where a driven car shoved it
          easeFarCar(f, dt);
          f.latAx = Math.cos(p.heading);
          f.latAz = -Math.sin(p.heading);
          const x = p.x + f.latAx * f.lat;
          const z = p.z + f.latAz * f.lat;
          f.x = x;
          f.y = p.y;
          f.z = z;
          f.yaw = p.heading;
          f.hidden = p.fade < 0.6;
          const kind = carKind[g];
          const bt = batches[kind];
          const slot = nk[kind]++;
          const grow = p.fade; // a car comes up out of the road over its first 3 m, instead of appearing
          yawMatrix(bt.paint.instanceMatrix.array as Float32Array, slot, x - fx, p.y - fy, z - fz, p.heading, grow);
          yawMatrix(bt.trim.instanceMatrix.array as Float32Array, slot, x - fx, p.y - fy, z - fz, p.heading, grow);
          const ca = (bt.paint.instanceColor as THREE.InstancedBufferAttribute).array as Float32Array;
          ca[slot * 3] = carRgb[g * 3];
          ca[slot * 3 + 1] = carRgb[g * 3 + 1];
          ca[slot * 3 + 2] = carRgb[g * 3 + 2];
          if (lampOn) {
            yawMatrix(headArr, lamps, x - fx, p.y - fy, z - fz, p.heading, grow);
            yawMatrix(tailArr, lamps, x - fx, p.y - fy, z - fz, p.heading + Math.PI, grow);
            lamps++;
          }
          drawnCars++;
        }
      }
      for (let k = 0; k < kinds; k++) {
        const bt = batches[k];
        bt.paint.count = bt.trim.count = nk[k];
        bt.paint.visible = bt.trim.visible = nk[k] > 0;
        if (nk[k] > 0) {
          range(bt.paint.instanceMatrix, nk[k], 16);
          range(bt.trim.instanceMatrix, nk[k], 16);
          range(bt.paint.instanceColor as THREE.InstancedBufferAttribute, nk[k], 3);
        }
      }
      head.count = tail.count = lamps;
      head.visible = tail.visible = lamps > 0;
      if (lamps > 0) {
        range(head.instanceMatrix, lamps, 16);
        range(tail.instanceMatrix, lamps, 16);
      }
    }
    // ---- what was drawn
    let calls = 0;
    let tris = 0;
    for (let lod = 0; lod < bodies.length; lod++) {
      if (nb[lod] > 0) {
        calls++;
        tris += nb[lod] * bodyTris[lod];
      }
    }
    if (drawnPeople > 0) {
      calls++;
      tris += drawnPeople * 2;
    }
    for (let k = 0; k < kinds && nCars > 0; k++) {
      if (nk[k] > 0) {
        calls += 2;
        tris += nk[k] * batches[k].tris;
      }
    }
    if (lamps > 0) {
      calls += 2;
      tris += lamps * 2 * lampTris;
    }
    stats.walkers = drawnPeople;
    stats.cars = drawnCars;
    stats.calls = calls;
    stats.tris = tris;
    stats.ms = clock() - t0;
  });
  return stats;
}
