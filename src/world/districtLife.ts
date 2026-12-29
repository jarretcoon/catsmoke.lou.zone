// People on the sidewalks and cars in the lanes of a rebuilt district (streaming PR 6b). The people are the CONSUMER of the closed-form agents of
// src/streaming/agents.ts: where somebody is, and which way they face, is a pure function of (district, path, index, time, seed); this file
// only draws them, with the crowd's instanced bodies (humanKit.ts CrowdBatch, three levels of detail and a soft shadow blob each). The cars are one
// simulation for the whole map (realTraffic.ts): this file hands it the district's lanes and tells it when somebody walks across one.
//
// It is planted by the road tiles of `?map=real` and by the S1 and S2 districts, so the compressed map's street crowd (streetCrowd.ts) and Strip
// (strip.ts) are untouched. `?life=off` draws nothing (to measure what the life costs), `?life=stress` fills every slot and drives every loaded road.
//
// What it does not do yet (each is its own PR): parties, children, props and strollers; people stepping round each other;
// the walkways of pedestrian streets and plazas (only the sidewalks the road generator builds are here).
//
// The car kit is a hook: `plantLife(b, paths, { carKit })` takes any object of the `CarKit` shape, so the cars lane's detail pass plugs in by
// changing `getCarGeos()` or by passing its own kit; nothing here knows how many body kinds there are or what they look like.
import * as THREE from 'three';
import { adultScale, bit, CrowdBatch, crowdLook, crowdMaterial, OPT, POSE } from '../humanKit';
import { fillOrder, strollPose, walkerGroup, walkerHabit, walkerParams, walkerSlots, walkerStops } from '../streaming/agents.ts';
import type { WalkerGroup, WalkerHabit } from '../streaming/agents.ts';
import type { WalkerParams } from '../streaming/agents.ts';
import type { TileGraph } from '../streaming/laneGraph.ts';
import { checkWalkways, pathNear } from '../streaming/paths.ts';
import type { MetaWalkway, MetaWalkwayInput } from '../streaming/paths.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { WAIT_M, WAIT_SPREAD_M, clearEnds, inTheWay, offCurb, walkCrossings, walkRate, walkRoads } from '../streaming/walkCross.ts';
import type { WalkCrossing } from '../streaming/walkCross.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { carPaintMaterial } from './carPaint';
import { plantTraffic, trafficSim } from './realTraffic';
import { signalState } from './signalTime.ts';
import { viewer } from './builder';
import { MIN_FADE, NEAR_MAX, CLOSE_MAX, LOD_CLOSE, PEOPLE_R, STRIDE, NEAR_ONLY_LAYER, bodyLod, busyOf, personInView, fadeLevel, lifeMode, walkStrength, yawMatrix } from './lifeMath.ts';
import { walkersOf } from './walkerLife';
import { getCarGeos } from './westKit';
import { givesWay } from './nearBodies.ts';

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

/** The Strip's own cars (westKit.ts getCarGeos): sedan, SUV, cargo van and pickup. */
export function westCarKit(): CarKit {
  const g = getCarGeos();
  return {
    paint: g.paint,
    trim: g.trim,
    lights: g.lights,
    share: [0.4, 0.36, 0.1, 0.14], // sedan, SUV, cargo van, pickup
    colors: [0xe8eaed, 0x48505c, 0x7b828c, 0xa8242c, 0x244e86, 0xc9b48a, 0xd8a828, 0x3b6e52],
    paintMaterial: () => givesWay(carPaintMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.5 })),
    trimMaterial: () => givesWay(new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.72, metalness: 0.1 })),
  };
}

export interface LifeOptions {
  carKit?: CarKit;
  /** Overrides `?life=`. */
  mode?: 'on' | 'off' | 'stress';
  /** How far over its walkway's one height somebody is, `s` metres along it (a stair, a deck that slopes). */
  height?: (walkway: string, s: number) => number;
}

/** What one district's life drew on the last frame (also in the mount's `userData.life`, for the lab and the check). */
export interface LifeStats {
  mode: 'on' | 'off' | 'stress';
  /** Slots at the busiest hour: the most people and cars the district can show. */
  walkerSlots: number;
  carSlots: number;
  /** Drawn on the last frame (the cars that are on this district's lanes). */
  walkers: number;
  cars: number;
  /** Instanced meshes with something to draw, and the triangles in them (blob shadows and lamps included). */
  calls: number;
  tris: number;
  /** Milliseconds the update took on the last frame (the page's real clock), cars included. */
  ms: number;
  /** What the traffic of the whole map cost, on the one district that drove it that frame (0 on the others): it is part of the three numbers above. */
  carMs: number;
  carCalls: number;
  carTris: number;
  /** Milliseconds the build took: working the paths out of the road data, and everything else (the bodies, the cars, the per-person looks). */
  pathsMs: number;
  buildMs: number;
}

/** What a district hands over: its walkways and its lanes, in world metres (the road generator's pathsOf makes them; a tile's meta carries the same shapes). */
export interface LifePaths {
  walkways: MetaWalkwayInput[];
  /** The district's lanes, joined (realTraffic.ts trafficSteps); without it no cars drive. */
  traffic?: TileGraph;
}

/** A sidewalk's height over the road (world/roadgen/consts.ts, which only the districts load). */
const CURB_H = 0.15;
/** From heading `a` a share `k` of the way round to `b`, the short way. */
const turnTo = (a: number, b: number, k: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** The crowd shader's fall starts at this pose number; the seconds since the hit are added to it (humanKit.ts). */
const POSE_DOWN = 20;
/** The stride of somebody running out of a car's way. */
const RUN_STRENGTH = 1.7;
const clock = (): number => Performance.prototype.now.call(performance);

/**
 * Plants the people and cars of `paths` (world metres, from roadgen/paths.ts) in district `b`. Returns what it drew, updated every frame.
 * The paths go through the meta validators first, so a bad one is refused by name.
 */
export function plantLife(b: DistrictBuilder, source: LifePaths | (() => LifePaths), opts: LifeOptions = {}): LifeStats {
  const mode = opts.mode ?? lifeMode(location.search);
  const stats: LifeStats = { mode, walkerSlots: 0, carSlots: 0, walkers: 0, cars: 0, calls: 0, tris: 0, ms: 0, carMs: 0, carCalls: 0, carTris: 0, pathsMs: 0, buildMs: 0 };
  const built0 = clock();
  b.mount.userData.life = stats;
  if (mode === 'off') return stats;
  const paths = typeof source === 'function' ? source() : source;
  stats.pathsMs = clock() - built0;
  const id = b.def.id;
  const seed = b.def.seed ?? 0;
  const walkways = checkWalkways(id, paths.traffic ? clearEnds(paths.walkways ?? [], paths.traffic) : paths.walkways) as MetaWalkway[];
  b.mount.userData.walkways = walkways; // for scripts/osm-landmark-solids.mjs and its test
  const fx = b.frame.x;
  const fy = b.frame.y;
  const fz = b.frame.z;
  const peopleR = mode === 'stress' ? Infinity : PEOPLE_R;

  // ------------------------------------------------------------ people
  let nPeople = 0;
  for (const w of walkways) nPeople += walkerSlots(w);
  stats.walkerSlots = nPeople;
  const walkFirst = new Int32Array(walkways.length);
  const params: WalkerParams[] = []; // a pair's two share the first one's numbers and habits
  const habits: WalkerHabit[] = [];
  const stops: number[][] = []; // where each stops on the way: never in a traffic lane
  // each lane's box, a car's half width and a body out, so most are passed over at once
  const laneBoxes = (paths.traffic?.segs ?? []).filter((l) => !l.closed).map((l) => {
    const reach = l.width / 2 + 1;
    return { l, reach, x0: l.minX - reach, x1: l.maxX + reach, z0: l.minZ - reach, z1: l.maxZ + reach };
  });
  const offLane = (y: number) => (x: number, z: number): boolean =>
    laneBoxes.every(({ l, reach, x0, x1, z0, z1 }) => {
      if (x < x0 || x > x1 || z < z0 || z > z1 || Math.abs(l.ys[0] - y) > 2) return true;
      const p = l.pts;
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
    if (mode !== 'stress') c.mesh.layers.set(NEAR_ONLY_LAYER);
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
    if (mode !== 'stress') blobs.layers.set(NEAR_ONLY_LAYER);
    blobs.castShadow = false;
    blobs.receiveShadow = false;
    blobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    blobs.count = 0;
    b.add(blobs);
  }

  // ------------------------------------------------------------ cars
  const crossings: WalkCrossing[][] = paths.traffic ? walkCrossings(walkways, paths.traffic) : [];
  const roads = crossings.map((over) => walkRoads(over));
  // what the lights add to a walk that is a function of the clock: the seconds somebody (or a pair, by its first one) has stood at them, and how fast they
  // go now (0 stands, 1 their own pace)
  const waited = new Float64Array(nPeople);
  const rate = new Float32Array(nPeople).fill(1);
  if (paths.traffic) plantTraffic(b, paths.traffic, opts.carKit ?? westCarKit(), mode, stats);

  stats.buildMs = clock() - built0 - stats.pathsMs;

  // ------------------------------------------------------------ every frame
  const nb = [0, 0, 0, 0];
  const range = (a: THREE.BufferAttribute, n: number, stride: number): void => {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * stride);
    a.needsUpdate = true;
  };
  let lastT = Infinity;
  b.every((dt, t) => {
    const t0 = clock();
    const now = trafficSim()?.now ?? 0;
    const busy = busyOf(viewer.crowdScale, mode === 'stress' ? 'stress' : 'on');
    if (t < lastT) {
      waited.fill(0); // the start, or the check's reset
      rate.fill(1);
      people?.reset();
    }
    lastT = t;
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
        const over = crossings[wi];
        for (let j = 0; j < n; j++) {
          const g = first + j;
          if (order[g] >= busy) continue;
          const k = params[g];
          const h = habits[g];
          const group = groups[g];
          const lead = first + group.lead;
          const on = strollPose(w, k, h, stops[g], group, t - waited[lead] - people.late(g));
          const p = opts.height ? { ...on, y: on.y + opts.height(w.id, on.s) } : on;
          if (over && g === lead) {
            const want = walkRate(roads[wi], p.s, k.dir, k.pace * h.paceK, WAIT_M + seeds[g] * WAIT_SPREAD_M, w.length, now, signalState);
            rate[g] += Math.max(-dt * 3, Math.min(dt * 3, want - rate[g]));
            if (!people.held(g)) waited[g] += dt * (1 - rate[g]); // Lou has them: that time is counted there
          }
          const moving = p.moving * Math.min(1, rate[lead]);
          if (p.fade <= MIN_FADE) continue;
          const stopped = people.note(g, p.x, p.y, p.z, p.fade);
          const y = over ? p.y - offCurb(roads[wi], p.s) * CURB_H : p.y; // a walk's one height is the sidewalk's
          // (nobody stops in the road for a picture)
          if (viewer.spectacle.r > 0 && p.fade >= 0.8 && !over?.some((q) => Math.abs(q.at - p.s) < q.reach + 1.5)) people.marvel(g, p.x, p.z);
          const films = people.films(g);
          const aim = films ? viewer.spectacle : viewer.cat;
          const facing = stopped ? turnTo(p.heading, Math.atan2(aim.x - p.x, aim.z - p.z), stopped) : p.heading;
          const hurt = p.fade >= 0.5 ? people.react(g, p.x, y, p.z, facing, dt) : null;
          const px = hurt ? hurt.x : p.x;
          const pz = hurt ? hurt.z : p.z;
          const dx = px - cx;
          const dy = y - cy;
          const dz = pz - cz;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > r2) continue;
          if (over && rate[lead] > 0.2) {
            // the traffic stops for whoever is in the lane or about to step into it; somebody Lou holds at the curb is not
            for (let i = 0; i < over.length; i++) {
              const to = (over[i].at - p.s) * p.dir;
              if (inTheWay(to, over[i].reach, stopped > 0.5)) over[i].foot.until = now + 0.3;
            }
          }
          // behind the camera or far off to the side: they walk on, and nothing is sent to be drawn
          if (!personInView(viewer.frustum, px, y, pz, Math.sqrt(d2))) continue;
          const lod = bodyLod(d2, nb[0], nb[LOD_CLOSE]);
          // the close-up body is made the first time somebody stands that near: most districts never need their copy
          const c = (bodies[lod] ??= addBody(lod, Math.min(nPeople, CLOSE_MAX)));
          const slot = nb[lod]++;
          yawMatrix(c.mesh.instanceMatrix.array as Float32Array, slot, px - fx, y - fy, pz - fz, hurt ? hurt.yaw : facing, scales[g]);
          c.setLook(slot, looks[g]);
          const down = hurt !== null && hurt.down >= 0;
          // (a phone falls out of the hand of whoever is knocked down, and comes out of a pocket for a picture)
          const inHand = films === 2 && !hurt?.run;
          if (hurt || inHand) c.setReact(slot, hurt?.look ?? 0, down ? (hurt.forward ? 1 : 0) : (hurt?.startle ?? 0), down && phone[g] ? bit(OPT.phone) : inHand && !phone[g] ? -bit(OPT.phone) : 0);
          // on the phone; stopped by Lou, for him; with their other half; or, stopped on their own, looking up at the sights
          const pose = down ? POSE_DOWN + hurt.down : hurt?.run ? POSE.free : inHand ? POSE.film : phone[g] ? POSE.phone : stopped > 0.5 ? POSE.free : group.mate !== 0 ? (group.hands && moving > 0.5 ? POSE.hold : POSE.talk) : moving < 0.5 && h.gawks ? POSE.gawk : POSE.free;
          c.setAnim(slot, p.dir * p.s * STRIDE, down ? 0 : hurt?.run ? RUN_STRENGTH : walkStrength(k.pace * h.paceK * Math.max(1, rate[lead])) * moving * (1 - stopped), pose, seeds[g] * 0.999 + fadeLevel(p.fade));
          c.setPartner(slot, p.partner);
          yawMatrix(blobArr, nBlob++, px - fx, y - fy + 0.075, pz - fz, 0, p.fade);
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
    // ---- what was drawn
    let calls = stats.carCalls;
    let tris = stats.carTris;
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
    stats.walkers = drawnPeople;
    stats.calls = calls;
    stats.tris = tris;
    stats.ms = clock() - t0 + stats.carMs;
  });
  return stats;
}
