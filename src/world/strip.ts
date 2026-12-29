import * as THREE from 'three';
import type { Rideable } from '../rides';
import { bakeGroup } from '../meshBake';
import { repairCar } from '../carDamage';
import type { TrailerRig } from './rig';
import type { WorldBuilder } from './builder';
import { LedBoard, makeBoulevardMaps, makeCrossStreetTexture, makeGlowTexture, makeGravelTexture, makePaverTexture, makeRoadPaintTexture, rng } from './textures';
import { viewer } from './builder';
import { specOf, type HornVoice } from '../driveModel';
import type { FarCar } from './carPool';
import { signs } from './backOfHouse';
import { buildBoxTruck } from './trucks';
import { posterGeometry, POSTER_COUNT } from './streetTextures';
import { zFromS, xFromO } from './realScale';
import { bridgeFascia, deuceStopSign, streetBlade } from './stripSigns';
import { lifeSpots } from './lifeSpots';
import { placed } from './signKit';
import { StreetGlow } from './streetGlow';
import { addGroundDetail, updateGroundDetail } from './groundDetail';
import { buildSpanBridges } from './stripBridges';
import { createFarTraffic } from './stripFarTraffic';
import { looksUsable } from './usable';
import { skybridgeLift } from './skybridgeLift';
import {
  ashUrn,
  bakedProp,
  basic,
  bench,
  bollard,
  car,
  CarKind,
  desertPlantKit,
  deuceBus,
  fireHydrant,
  mat,
  mesh,
  neonSign,
  newsRack,
  palmTree,
  signalLamps,
  streetLampGlass,
  stripLightPole,
  trafficSignal,
  trashCan,
} from './props';

/**
 * Coordinates: x = east, z = SOUTH, y = up, Flamingo Rd / Las Vegas Blvd center at the origin.
 * Distances along the Strip are the real OpenStreetMap distances compressed 1:3.2.
 * Street cross-section, cars and people stay life-size.
 */
export const STRIP = {
  /** The walkable north end: past Sahara Ave to Bob Stupak Ave at the foot of the STRAT (the STRAT stays backdrop). */
  north: -996,
  south: 960,
  /** Tropicana Ave (real s −1542) — the second big intersection, also a skybridge ring. */
  tropicanaZ: 442.7,
  /** Sahara Ave (real s 3551; ~16 m north of zFromS because the Circus Circus block is stretched): at-grade, signalised. */
  saharaZ: -936,
  /** Sahara Ave curb half-width: three lanes out, dual lefts + three through + a right in, a raised median (~30 m). */
  saharaHalf: 15,
  medianHalf: 1.4,
  laneCenters: [3.1, 6.5, 9.9],
  curb: 11.6,
  sidewalkOuter: 19,
  flamingoHalf: 10,
  flamingoWalk: 16,
  flamingoWest: -175,
  flamingoEast: 205,
  bridgeY: 6.6,
  bridgeX: 22,
  bridgeZ: 17,
};

/** Real signalised mid-block crossings of the Strip (real meters north of Flamingo / -3.2). */
/** `bridged`: the Boulevard has no at-grade crossing here; people use the pedestrian bridges (signals stay for the cross street). */
/** `eastStub`: the east stub ends at this x; the district draws the road on from there (Sands Ave curves to the Sphere: sphereDistrict.ts). */
/**
 * `mouth` (crossRoads.ts draws the road): the cross street meets the Boulevard over z mouth[0]..mouth[1] on
 * `mouthSide`, so the curb, the median and the curb furniture stop there; `stop` = the stop lines for the
 * southbound and northbound lanes (before the whole intersection); `poles` = z of the west and east signal
 * poles (clear of the mouths).
 */
export interface StripCrossing {
  z: number;
  name: string;
  offset: number;
  road?: 'west' | 'east' | 'both';
  bridged?: boolean;
  eastStub?: number;
  /** the stub road's own z when the crosswalk sits on a leg of the intersection (z is the crosswalk) */
  roadZ?: number;
  mouth?: [number, number];
  mouthSide?: 'west' | 'east' | 'both';
  /** a different mouth on the east side (offset intersections, e.g. Mandalay Bay Rd / Hacienda Ave) */
  mouthEast?: [number, number];
  stop?: [number, number];
  poles?: [number, number];
}
/** Whether z on side s (−1 west, 1 east) is inside a cross street's mouth (± pad). */
export function inMouth(z: number, s: -1 | 1, pad = 0): boolean {
  return CROSSWALKS.some((c) => {
    if (!c.mouth) return false;
    const side = c.mouthSide ?? 'both';
    if (side !== 'both' && (side === 'west') !== s < 0) return false;
    const m = s > 0 && c.mouthEast ? c.mouthEast : c.mouth;
    return z > m[0] - pad && z < m[1] + pad;
  });
}
/**
 * Elvis Presley Blvd (elvisPresley.ts), the street east of the Strip opposite Circus Circus. OSM puts it at s 2627 (z -714.7) and the Circus Circus drive at s 2690
 * (z -728.7), so the real legs are offset too. -725.3 is as close to OSM as it can sit: its north kerb (-731.7) and sidewalk (-733.8) clear the Fontainebleau walk-in's south wall (-738.6).
 */
export const ELVIS_PRESLEY_Z = -725.3;
export const CROSSWALKS: StripCrossing[] = [
  // Where a cross street meets the crosswalk head-on (no mouth), its 14 m road covers cw.z ± 7 right up to the pole line (x ±12.5): the default poles (cw.z ∓ 3.4) stood in its first metre, so these rows put the pole on the far side, 1.2 m past the road edge (cw.z ± 8.2)
  { z: -797, name: 'Circus Circus Dr', offset: 6, road: 'west', poles: [-788.8, -800.4] },
  // Circus Circus's main entrance drive (west stub, z -735.3) and Elvis Presley Blvd (east, ELVIS_PRESLEY_Z, elvisPresley.ts) are an offset four-way (legs 10 m apart, like Mandalay Bay Rd / Hacienda); the crosswalk is on the east road's south leg
  { z: -715.2, name: 'Circus Circus main entrance', offset: 3, road: 'west', roadZ: -735.3, mouth: [-731.7, -718.9], mouthSide: 'east', stop: [-744.6, -712.6], poles: [-712.4, -745] },
  // Resorts World Ave and Fashion Show Dr (west only): roads by northCrossRoads.ts
  { z: -666.4, name: 'Resorts World Ave', offset: 12, mouth: [-682.9, -670.1], mouthSide: 'west', stop: [-685.2, -663.8], poles: [-663.2, -686.2] },
  { z: -615.3, name: 'Convention Center Dr', offset: 2, road: 'east', poles: [-611.9, -623.5] },
  { z: -573.1, name: 'Genting Blvd', offset: 8 },
  { z: -494.4, name: 'Fashion Show Dr', offset: 4, mouth: [-490.4, -477.6], mouthSide: 'west', stop: [-496.8, -475.2], poles: [-474.6, -497.2] },
  { z: -407, name: 'Spring Mountain Rd / Sands Ave', offset: 10, road: 'both', bridged: true, eastStub: 40, poles: [-398.8, -415.2] },
  // Harmon: the crosswalk is on the south leg (the 2012 bridge carries the north one); the road is crossRoads.ts's
  { z: 226, name: 'Harmon Ave', offset: 3, mouth: [207.8, 221.8], stop: [205.6, 230.4], poles: [229.6, 223.3] },
  // Reno and Mandalay Bay Rd / Hacienda: roads by southCrossRoads.ts, crosswalks on the south legs; both are offset crossings
  { z: 545.4, name: 'Reno Ave', offset: 7, mouth: [526.6, 541.4], mouthEast: [525.5, 538.5], stop: [523.4, 549.8], poles: [549.2, 542.6] },
  { z: 635.4, name: 'Mandalay Bay Rd / Hacienda', offset: 13, mouth: [605.1, 619.9], mouthEast: [618.5, 631.5], stop: [602.9, 639.8], poles: [639.2, 632.8] },
  { z: 716.2, name: 'Four Seasons Dr', offset: 5 },
  { z: 806.7, name: 'Russell Rd', offset: 9, road: 'both', poles: [814.9, 798.5] },
  { z: 100, name: 'Bellagio Dr / Paris', offset: 9 },
  { z: -94, name: 'Caesars / LINQ', offset: 14 },
  { z: -181, name: "Harrah's / Hard Rock", offset: 5 },
  { z: -244, name: 'Venetian', offset: 11 },
  { z: -316, name: 'TI / Palazzo', offset: 1 },
];

/** Lit mast-arm blades at the real cross streets: [west pole, east pole]. Mid-block casino crossings get none. */
const STREET_BLADES: Record<string, [string, string]> = {
  'Circus Circus Dr': ['Circus Circus Dr', 'Circus Circus Dr'],
  'Circus Circus main entrance': ['Circus Circus', 'Elvis Presley Blvd'],
  'Resorts World Ave': ['Resorts World Ave', 'Resorts World Ave'],
  'Convention Center Dr': ['Convention Center Dr', 'Convention Center Dr'],
  'Genting Blvd': ['Genting Blvd', 'Genting Blvd'],
  'Fashion Show Dr': ['Fashion Show Dr', 'Fashion Show Dr'],
  'Spring Mountain Rd / Sands Ave': ['Spring Mountain Rd', 'Sands Ave'],
  'Harmon Ave': ['Harmon Ave', 'Harmon Ave'],
  'Reno Ave': ['Reno Ave', 'Reno Ave'],
  'Mandalay Bay Rd / Hacienda': ['Mandalay Bay Rd', 'Hacienda Ave'],
  'Four Seasons Dr': ['Four Seasons Dr', 'Four Seasons Dr'],
  'Russell Rd': ['Russell Rd', 'Russell Rd'],
};

export interface DeuceState {
  mesh: THREE.Group;
  laneX: number;
  dir: 1 | -1;
  speed: number;
  stopTimer: number;
  lastStop: number;
  wheels: THREE.Mesh[];
  deckOffset: THREE.Vector3;
  halfLen: number;
  /** 0 in its curb lane … 1 out in the next lane, passing a car stopped at the curb. */
  swing: number;
  /** Lou has taken the wheel (or left it parked): the route code leaves it alone until it goes back on its route (deuceDrive.ts). */
  driven?: boolean;
  /** The true-size map's own (src/realMap/deuce.ts): the open door, shown at a stop; which stop it stands at (-1 none); Lou is on board; it has come to the
   * end of the line with him; and what puts it back in the traffic after he has driven it. `swing` counts the lanes between it and the curb there. */
  door?: THREE.Object3D;
  atStop?: number;
  ridden?: boolean;
  ended?: boolean;
  rejoin?: () => void;
}

export interface TrafficCar {
  mesh: THREE.Group;
  laneX: number;
  dir: 1 | -1;
  speed: number;
  cruise: number;
  halfLen: number;
  axis: 'z' | 'x';
  /** Being driven by the cat. */
  hijacked?: boolean;
  /** Abandoned by the cat; waits to respawn into traffic. */
  parked?: boolean;
  /** Stopped at the curb in the Deuce's lane (a rideshare pickup or drop-off): the bus pulls out around it. */
  curbside?: boolean;
  homeLane?: number;
  /** Sideways speed (m/s along x for a z-lane, z for an x-lane) from being hit; it fades, and the car drifts back to its lane. */
  latV?: number;
  /** Knocked off its lane by a crash and drifting back (set by the hit, cleared once it is home). */
  bumped?: boolean;
  /** Seconds it has been stuck behind a stopped car (it changes lane after a moment). */
  blockedT?: number;
  /** Seconds left that it coasts (no braking or cruising) after being shoved. */
  shoveT?: number;
  /** Seconds left that it brakes hard for a crash near it (`panic` below). */
  panicT?: number;
  /** Seconds until it leans on its horn (set by a crash near it, or by being stuck behind a stopped car); 0 = not planning to. */
  honkIn?: number;
  /** Seconds before it may honk again. */
  honkCool?: number;
  /** How wrecked it is, 0..1: it smokes from under the hood while Lou drives it (driveFx.ts). */
  dmg?: number;
  /** Burnt out (src/crashes.ts): a shell nobody drives any more. */
  burnt?: boolean;
  /** Its paint (for building the open-cabin body when Lou steals it). */
  color?: number;
  /** Its cabin has been opened up so Lou shows at the wheel. */
  opened?: boolean;
  /** What it is, for the steal prompt ("steal this taxi"). */
  kind?: CarKind;
  /** Set on a car promoted from a far (instanced or parked) car: the record its district gets back when it is dropped. */
  far?: FarCar;
  /** Drive spec by name (see driveModel.ts) for the ones that have no car kind: a semi, a bus, a cart. */
  spec?: string;
  /** Half the body's width in metres (a car is CAR_HALF_WIDTH). */
  halfWidth?: number;
  /** What it is called in the steal prompt ("semi truck"). */
  label?: string;
  /** Nobody is in it: no driver to yank out. */
  empty?: boolean;
  /** Lou's own (garage.ts), by its id: taking it is no theft. */
  owned?: string;
  /** Still part of the baked street (nothing of it moves yet): a wall for other cars until Lou takes it (see rig.ts spawnVehicle). */
  baked?: boolean;
  /** Where Lou sits, in the mesh's own frame, for a body that is not opened up. */
  seatAt?: THREE.Vector3;
  /** A trailer on a hitch behind the mesh (the mesh is the tractor). */
  rig?: TrailerRig;
  /** Ditched and far from the cat: hand the vehicle back to whatever ran it (it takes the traffic list so it can drop itself out), instead of respawning in a lane. */
  restore?: (traffic: TrafficCar[]) => void;
  /** With `restore`: true once the cat is far enough from where the vehicle belongs for it to go back unseen (the airport crew's rounds); it replaces the Strip-lane test. */
  restoreWhen?: (cat: THREE.Vector3) => boolean;
  /** A script has it out of sight: nobody can take it and nothing hits it. */
  away?: boolean;
  /** A script moves it (the wanted level's cruisers and trucks): the traffic loop leaves it alone, and the other cars treat it as a moving car in its lane. */
  scripted?: boolean;
  /** Swaps in the see-through cabin when Lou takes it (for a body that has no car `kind` to open by). */
  openUp?: () => void;
}

/** Where the other drivers' horns go: main.ts plays them from the car, panned and quieter with the distance. */
export const trafficHonk: { fn: ((x: number, z: number, voice: HornVoice) => void) | null } = { fn: null };

export interface StripResult {
  buses: DeuceState[];
  cars: TrafficCar[];
  /** The car nearest (x, z) within `range` metres leans on its horn right away (a crash, a close call); false if none was near. */
  honkNear: (x: number, z: number, range?: number) => boolean;
  /** A crash at (x, z): the cars near it brake hard for a moment. */
  panic: (x: number, z: number) => void;
  /** How many instanced far cars the Boulevard's stream drives (0 = none; the graphics level and the device decide). */
  setFarTraffic: (n: number) => void;
}

/** Current RTC Deuce: metallic-gold Enviro500 double-decker. */
export const DEUCE_LIVERY = { body: 0xc8a34a, band: 0x15161a, accent: 0x7a1414 };

type Phase = 'go' | 'yellow' | 'stop';
const FLAMINGO_CYCLE = 34;
const CROSSWALK_CYCLE = 30;

/** Las Vegas Blvd phase at the Flamingo intersection (Flamingo Rd gets the opposite). */
export function flamingoPhase(t: number): { ns: Phase; ew: Phase } {
  const c = t % FLAMINGO_CYCLE;
  if (c < 17) return { ns: 'go', ew: 'stop' };
  if (c < 20) return { ns: 'yellow', ew: 'stop' };
  if (c < 31) return { ns: 'stop', ew: 'go' };
  return { ns: 'stop', ew: 'yellow' };
}
/** Tropicana runs the same plan, half a cycle out of step with Flamingo. */
export function tropicanaPhase(t: number): { ns: Phase; ew: Phase } {
  return flamingoPhase(t + FLAMINGO_CYCLE / 2);
}
/** Sahara Ave & Las Vegas Blvd: the same 34 s plan, a third of a cycle after Flamingo. */
export function saharaPhase(t: number): { ns: Phase; ew: Phase } {
  return flamingoPhase(t + 11);
}
function crossPhase(z: number, t: number): { ns: Phase; ew: Phase } {
  if (Math.abs(z - STRIP.saharaZ) < 40) return saharaPhase(t);
  return Math.abs(z - STRIP.tropicanaZ) < 40 ? tropicanaPhase(t) : flamingoPhase(t);
}
/** Cross-street traffic's stop line (|x|) and west end for the lane at z. */
function crossStopX(z: number): number {
  return Math.abs(z - STRIP.saharaZ) < 40 ? 19.8 : STRIP.curb + 2.2;
}
function crossWestLim(z: number): number {
  return Math.abs(z - STRIP.saharaZ) < 40 ? -172 : z > 200 ? -114 : -148;
}
export function crosswalkPhase(t: number, offset: number): Phase {
  const c = (t + offset) % CROSSWALK_CYCLE;
  if (c < 19) return 'go';
  if (c < 22) return 'yellow';
  return 'stop';
}

export function buildStrip(b: WorldBuilder, deuceStops: Array<{ z: number; side: 1 | -1; name: string }>): StripResult {
  const len = STRIP.south - STRIP.north;
  const midZ = (STRIP.south + STRIP.north) / 2;
  const half = STRIP.curb;
  const clock = () => performance.now() / 1000;

  // --- Ground: plaza pavers across the resort corridor ---
  const paver = new THREE.MeshStandardMaterial({ map: makePaverTexture('#9a9085', '#776e64', 8, 512), roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  const groundW = STRIP.flamingoEast - STRIP.flamingoWest;
  paver.map!.repeat.set(groundW / 6, len / 6);
  b.floor((STRIP.flamingoEast + STRIP.flamingoWest) / 2, midZ, groundW, len, paver, 0.0);

  // Curbside band: darker running-bond pavers along both Strip sidewalks (sits under district plazas)
  const bandTex = makePaverTexture('#6f625a', '#4a403a', 8, 256, 'running');
  const band = new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  for (const s of [-1, 1]) b.add(mesh(worldUvPlane(1.6, len, s * (half + 1.1), 0.006, midZ, 2), band));

  // --- Las Vegas Blvd ---
  const roadMaps = makeBoulevardMaps(len, half, [4.8, 8.2, 11.6], STRIP.medianHalf);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadMaps.map, roughnessMap: roadMaps.roughnessMap, roughness: 1 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, len), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.03, midZ);
  road.receiveShadow = true;
  b.add(road);
  b.feature({ kind: 'road', x: 0, z: midZ, w: half * 2, d: len, color: '#3b3a40' });
  // Night light on the street surfaces themselves: frontage spill, lamp pools, reflected neon (streetGlow.ts)
  const glow = new StreetGlow(STRIP.north - 60, STRIP.south + 60, half + 1.0);
  glow.apply(roadMat, { fill: 0.46, pools: 0.7, sheen: 0.22, lift: 0.015 }); // night asphalt stays dark between the pools; the neon reads in the sheen
  glow.apply(paver, { fill: 0.07, pools: 0.1, sheen: 0.03 });
  glow.apply(band, { fill: 0.12, pools: 0.2, sheen: 0.05, lift: 0.01 });
  // Worn asphalt, pavers that are not all the same, and the weather's wet streets (groundDetail.ts): same draw calls, the
  // detail is in the materials' own shaders. The paver slabs are 0.75 m, laid from the plane's south-west corner.
  addGroundDetail(roadMat, { kind: 'asphalt', wear: 0.8, lanes: [-9.9, -6.5, -3.1, 3.1, 6.5, 9.9] }); // the three lanes each way (lane lines at 4.8, 8.2 and 11.6 from the centre)
  addGroundDetail(paver, { kind: 'paver', slab: 0.75, origin: [STRIP.flamingoWest, STRIP.south, -1], wear: 0.8 });
  addGroundDetail(band, { kind: 'paver', wear: 0.6 });
  b.every((_dt, t, night) => {
    glow.update(night);
    updateGroundDetail(t);
  });

  // Curb: concrete face with a pale weathered top edge (the gutter pan is painted into the road)
  const curbMat = mat(0xb4ada1, 0.8);
  const curbTop = mat(0xd4cec2, 0.75);
  for (const s of [-1, 1] as const) {
    // the curb runs, cut at Sahara Ave and where a cross street's mouth meets this side (crossRoads.ts curbs the corners)
    const runs: Array<[number, number]> = [];
    for (const [a, c] of [
      [STRIP.north, STRIP.saharaZ - STRIP.saharaHalf],
      [STRIP.saharaZ + STRIP.saharaHalf, -STRIP.flamingoHalf],
      [STRIP.flamingoHalf, STRIP.tropicanaZ - STRIP.flamingoHalf],
      [STRIP.tropicanaZ + STRIP.flamingoHalf, STRIP.south],
    ]) {
      let cur = a;
      const ms = CROSSWALKS.filter((cw) => cw.mouth && (cw.mouthSide ?? 'both') !== (s < 0 ? 'east' : 'west'))
        .map((cw) => (s > 0 && cw.mouthEast ? cw.mouthEast : cw.mouth!))
        .filter((m) => m[1] > a && m[0] < c)
        .sort((m, n) => m[0] - n[0]);
      for (const m of ms) {
        if (m[0] > cur) runs.push([cur, m[0]]);
        cur = Math.max(cur, m[1]);
      }
      if (cur < c) runs.push([cur, c]);
    }
    for (const [z0, z1] of runs) {
      b.add(mesh(new THREE.BoxGeometry(0.3, 0.16, z1 - z0), curbMat, s * (half + 0.15), 0.08, (z0 + z1) / 2));
      b.add(mesh(new THREE.BoxGeometry(0.36, 0.025, z1 - z0), curbTop, s * (half + 0.17), 0.165, (z0 + z1) / 2));
    }
  }

  // --- Raised median with palms, cut for the intersection and every crosswalk ---
  const cuts = [
    { z0: -28, z1: 28 },
    { z0: STRIP.tropicanaZ - 28, z1: STRIP.tropicanaZ + 28 },
    { z0: 890, z1: 952 }, // Welcome sign island (built by the south district)
    { z0: STRIP.saharaZ - STRIP.saharaHalf - 9, z1: STRIP.saharaZ + STRIP.saharaHalf + 9 }, // Sahara Ave + the left-turn bays (saharaDistrict.ts)
    ...CROSSWALKS.map((c) => ({ z0: c.z - 5, z1: c.z + 5 })),
    // left-turn openings across the whole intersection at the cross streets crossRoads.ts builds
    ...CROSSWALKS.filter((c) => c.stop).map((c) => ({ z0: c.stop![0] - 1, z1: c.stop![1] + 1 })),
  ].sort((a, c) => a.z0 - c.z0);
  const medianRuns: Array<[number, number]> = [];
  let cursor = STRIP.north + 4;
  for (const cut of cuts) {
    if (cut.z0 > cursor) medianRuns.push([cursor, cut.z0]);
    cursor = Math.max(cursor, cut.z1);
  }
  if (cursor < STRIP.south - 4) medianRuns.push([cursor, STRIP.south - 4]);
  // Desert-landscaped median: concrete curb, decomposed-granite gravel, palms, agave, sage and boulders.
  const medianMat = mat(0xb8ad9c, 0.85);
  const gravel = new THREE.MeshStandardMaterial({ map: makeGravelTexture(), roughness: 0.97 });
  const kit = desertPlantKit();
  const rockMats = [mat(0x8a6e58, 0.95), mat(0xa38b72, 0.95), mat(0x6e5a4c, 0.95)];
  const agaveMat = mat(0x6f8f7a, 0.75);
  const shrubMats = [mat(0x56693e, 0.92), mat(0x7f8460, 0.92)];
  const R = rng(2024);
  const inner = STRIP.medianHalf - 0.35;
  const plant = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, z: number, sc: number, cast = false) => {
    const me = mesh(geo, m, x, 0.26, z, cast);
    me.rotation.y = R() * Math.PI * 2;
    me.scale.setScalar(sc);
    b.add(me);
  };
  let palmI = 0;
  for (const [z0, z1] of medianRuns) {
    const zc = (z0 + z1) / 2;
    b.box(0, 0, zc, STRIP.medianHalf * 2, 0.22, z1 - z0, medianMat, false, false);
    b.add(mesh(worldUvPlane(STRIP.medianHalf * 2 - 0.3, z1 - z0 - 0.3, 0, 0.255, zc, 2.5), gravel));
    for (let z = z0 + 6; z < z1 - 4; z += 15) {
      b.add(palmTree(8 + (palmI % 3) * 0.8, false, palmI++), 0, 0.22, z);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + R();
        plant(kit.rocks[k % 3], rockMats[k % 3], Math.cos(a) * 0.6, z + Math.sin(a) * 0.6, 0.7 + R() * 0.5);
      }
      for (const dz of [-4.2, 4.2]) if (z + dz > z0 + 1 && z + dz < z1 - 1) plant(kit.agave[palmI % 2], agaveMat, (R() - 0.5) * 0.5, z + dz, 0.75 + R() * 0.2);
      for (const dz of [-7.5, 7.5]) {
        if (z + dz <= z0 + 1 || z + dz >= z1 - 1) continue;
        plant(kit.shrub[0], shrubMats[0], -inner * 0.45, z + dz + (R() - 0.5), 0.8 + R() * 0.3);
        plant(kit.shrub[1], shrubMats[1], inner * 0.45, z + dz + (R() - 0.5), 0.8 + R() * 0.3);
      }
      for (let k = 0; k < 2; k++) plant(kit.rocks[(k + palmI) % 3], rockMats[(k + 1) % 3], (R() - 0.5) * inner * 1.4, z + 9 + R() * 4, 0.35 + R() * 0.3);
    }
  }

  // --- Flamingo Rd (west surface stops at -148, where interstate.ts carries it flat over the I-15 trench) ---
  const flamWest = -148;
  const crossLen = STRIP.flamingoEast - flamWest;
  const crossMid = (STRIP.flamingoEast + flamWest) / 2;
  // The cross streets catch the frontage glow too (the resorts on the corners light them)
  const crossGlow = { fill: 0.42, pools: 0, sheen: 0.14, lift: 0.02, floor: 0.6 };
  const crossMat = new THREE.MeshStandardMaterial({ map: makeCrossStreetTexture(crossLen), roughness: 0.82 });
  glow.apply(crossMat, crossGlow);
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(crossLen, STRIP.flamingoHalf * 2), crossMat);
  cross.rotation.x = -Math.PI / 2;
  cross.position.set(crossMid, 0.035, 0);
  cross.receiveShadow = true;
  b.add(cross);
  b.feature({ kind: 'road', x: crossMid, z: 0, w: crossLen, d: STRIP.flamingoHalf * 2, color: '#3b3a40' });
  b.zone('Flamingo Rd & Las Vegas Blvd', -STRIP.sidewalkOuter, STRIP.sidewalkOuter, -STRIP.flamingoWalk, STRIP.flamingoWalk);
  // --- Tropicana Ave (west surface stops at -114, where interstate.ts carries it flat over the I-15 trench) ---
  const tropWest = -114;
  const tropLen = STRIP.flamingoEast - tropWest;
  const tropMid = (STRIP.flamingoEast + tropWest) / 2;
  const tropMat = new THREE.MeshStandardMaterial({ map: makeCrossStreetTexture(tropLen), roughness: 0.82 });
  glow.apply(tropMat, crossGlow);
  const trop = new THREE.Mesh(new THREE.PlaneGeometry(tropLen, STRIP.flamingoHalf * 2), tropMat);
  trop.rotation.x = -Math.PI / 2;
  trop.position.set(tropMid, 0.035, STRIP.tropicanaZ);
  trop.receiveShadow = true;
  b.add(trop);
  b.feature({ kind: 'road', x: tropMid, z: STRIP.tropicanaZ, w: tropLen, d: STRIP.flamingoHalf * 2, color: '#3b3a40', label: 'Tropicana Ave' });
  b.zone('Tropicana Ave & Las Vegas Blvd', -STRIP.sidewalkOuter, STRIP.sidewalkOuter, STRIP.tropicanaZ - STRIP.flamingoWalk, STRIP.tropicanaZ + STRIP.flamingoWalk);
  // Side-street stubs (two lanes each way) at the real cross streets
  const sideMat = new THREE.MeshStandardMaterial({ map: makeCrossStreetTexture(160), roughness: 0.82 });
  glow.apply(sideMat, crossGlow);
  for (const cw of CROSSWALKS) {
    if (!cw.road) continue;
    let spans: Array<[number, number]> = cw.road === 'both' ? [[STRIP.flamingoWest, -half], [half, STRIP.flamingoEast]] : cw.road === 'west' ? [[STRIP.flamingoWest, -half]] : [[half, STRIP.flamingoEast]];
    if (cw.eastStub !== undefined) spans = spans.map(([a, c]) => (a > 0 ? [a, cw.eastStub!] : [a, c]));
    for (const [a, c] of spans) {
      const w = c - a;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 14), sideMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set((a + c) / 2, 0.034, cw.roadZ ?? cw.z);
      m.receiveShadow = true;
      b.add(m);
      b.feature({ kind: 'road', x: (a + c) / 2, z: cw.roadZ ?? cw.z, w, d: 14, color: '#3b3a40' });
    }
  }

  // Lit, worn thermoplastic paint (an unlit white MeshBasic blew out to glare under night bloom)
  const white = new THREE.MeshStandardMaterial({ map: makeRoadPaintTexture(), color: 0xd8d6cf, roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  glow.apply(white, { fill: 0.06, pools: 0.07, sheen: 0.2 }); // the paint catches the same night light as the asphalt
  for (const s of [-1, 1]) {
    const bar = mesh(new THREE.PlaneGeometry(half - STRIP.medianHalf, 0.5), white, s * ((half + STRIP.medianHalf) / 2), 0.055, -s * (STRIP.flamingoHalf + 1.2));
    bar.rotation.x = -Math.PI / 2;
    b.add(bar);
  }

  // --- Flamingo intersection signals (no at-grade crosswalks here — use the bridges) ---
  const signals: Array<{ sig: ReturnType<typeof trafficSignal>; read: () => Phase }> = [];
  const flamingoDefs: Array<[number, number, number, 'ns' | 'ew']> = [
    [-half - 1, -STRIP.flamingoHalf - 1.5, 0, 'ns'],
    [half + 1, STRIP.flamingoHalf + 1.5, Math.PI, 'ns'],
    [half + 1, -STRIP.flamingoHalf - 1.5, -Math.PI / 2, 'ew'],
    [-half - 1, STRIP.flamingoHalf + 1.5, Math.PI / 2, 'ew'],
  ];
  // Signals that always show the same phase share one set of lamp materials (fewer draw calls).
  const lampSets = { fns: signalLamps(), few: signalLamps(), tns: signalLamps(), tew: signalLamps() };
  for (const [x, z, rot, axis] of flamingoDefs) {
    const sig = trafficSignal(axis === 'ns' ? half : STRIP.flamingoHalf + 1, axis === 'ns' ? lampSets.fns : lampSets.few);
    // Lit street-name blades on the mast arms: the cross street over the Strip, the Boulevard over the cross street
    sig.group.add(placed(streetBlade(b, axis === 'ns' ? 'Flamingo Rd' : 'Las Vegas Blvd S'), 2.1, 7.35, 0));
    b.add(sig.group, x, 0, z, rot);
    b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 7, true);
    signals.push({ sig, read: () => flamingoPhase(clock())[axis] });
    const tz = z + STRIP.tropicanaZ;
    const sig2 = trafficSignal(axis === 'ns' ? half : STRIP.flamingoHalf + 1, axis === 'ns' ? lampSets.tns : lampSets.tew);
    sig2.group.add(placed(streetBlade(b, axis === 'ns' ? 'Tropicana Ave' : 'Las Vegas Blvd S'), 2.1, 7.35, 0));
    b.add(sig2.group, x, 0, tz, rot);
    b.collider(x - 0.25, x + 0.25, tz - 0.25, tz + 0.25, 0, 7, true);
    signals.push({ sig: sig2, read: () => tropicanaPhase(clock())[axis] });
  }
  for (const s2 of [-1, 1]) {
    const bar = mesh(new THREE.PlaneGeometry(half - STRIP.medianHalf, 0.5), white, s2 * ((half + STRIP.medianHalf) / 2), 0.055, STRIP.tropicanaZ - s2 * (STRIP.flamingoHalf + 1.2));
    bar.rotation.x = -Math.PI / 2;
    b.add(bar);
  }
  // --- Sahara Ave: four corner mast arms (the crosswalks, stop bars and ped heads are in saharaDistrict.ts) ---
  const sh = STRIP.saharaHalf;
  const sahLamps = { ns: signalLamps(), ew: signalLamps() };
  for (const [x, z, rot, axis] of [
    [-half - 1.2, STRIP.saharaZ - sh - 1.2, 0, 'ns'],
    [half + 1.2, STRIP.saharaZ + sh + 1.2, Math.PI, 'ns'],
    [half + 1.2, STRIP.saharaZ - sh - 1.2, -Math.PI / 2, 'ew'],
    [-half - 1.2, STRIP.saharaZ + sh + 1.2, Math.PI / 2, 'ew'],
  ] as Array<[number, number, number, 'ns' | 'ew']>) {
    const sig = trafficSignal(axis === 'ns' ? half : sh + 1, sahLamps[axis]);
    sig.group.add(placed(streetBlade(b, axis === 'ns' ? 'Sahara Ave' : 'Las Vegas Blvd S'), 2.1, 7.35, 0));
    b.add(sig.group, x, 0, z, rot);
    b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 7, true);
    signals.push({ sig, read: () => saharaPhase(clock())[axis] });
  }

  // --- Mid-block signalised crosswalks ---
  const stripeGeo = new THREE.PlaneGeometry(0.6, 4.0);
  for (const cw of CROSSWALKS) {
    // Continental bars, symmetric about the centreline, clear of the gutter pans (none where a bridge replaced them)
    const nBars = cw.bridged ? -1 : Math.floor((half - 0.9) / 1.2);
    for (let i = -nBars; i <= nBars; i++) {
      const stripe = mesh(stripeGeo, white, i * 1.2, 0.055, cw.z);
      stripe.rotation.x = -Math.PI / 2;
      b.add(stripe);
    }
    const lamps = signalLamps();
    const ped = cw.bridged ? null : pedCountdown(b, cw.z, cw.offset, clock);
    for (const s of [-1, 1]) {
      // stop bars ahead of the whole intersection where a cross street comes in (southbound x < 0, northbound x > 0)
      const barZ = cw.stop ? (s < 0 ? cw.stop[0] + 0.3 : cw.stop[1] - 0.3) : cw.z - s * 4.2;
      const bar = mesh(new THREE.PlaneGeometry(half - STRIP.medianHalf, 0.45), white, s * ((half + STRIP.medianHalf) / 2), 0.055, barZ);
      bar.rotation.x = -Math.PI / 2;
      b.add(bar);
      const sig = trafficSignal(5.5, lamps);
      const blade = STREET_BLADES[cw.name];
      if (blade) sig.group.add(placed(streetBlade(b, s < 0 ? blade[0] : blade[1]), 2.0, 7.35, 0));
      const sx = s * (half + 0.9);
      const sz = cw.poles ? (s < 0 ? cw.poles[0] : cw.poles[1]) : cw.z - s * 3.4;
      b.add(sig.group, sx, 0, sz, s < 0 ? 0 : Math.PI);
      b.collider(sx - 0.25, sx + 0.25, sz - 0.25, sz + 0.25, 0, 7, true);
      signals.push({ sig, read: () => crosswalkPhase(clock(), cw.offset) });
      if (!ped) continue;
      // Pedestrian head: walking person + countdown while cars are stopped, flashing hand as time runs out
      b.add(mesh(new THREE.BoxGeometry(0.12, 0.38, 0.66), mat(0x1b1d22, 0.6), sx, 3.1, cw.z + s * 1.6));
      const face = mesh(new THREE.PlaneGeometry(0.58, 0.29), ped, sx - s * 0.07, 3.1, cw.z + s * 1.6);
      face.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      b.add(face);
      b.add(mesh(new THREE.BoxGeometry(0.14, 0.03, 0.66), mat(0x1b1d22, 0.6), sx - s * 0.12, 3.3, cw.z + s * 1.6));
    }
    b.zone(cw.bridged ? `${cw.name} & Las Vegas Blvd` : `${cw.name} Crosswalk`, -half, half, cw.z - 3, cw.z + 3);
  }
  b.every(() => {
    for (const s of signals) {
      const p = s.read();
      s.sig.setState(p === 'go' ? 'green' : p === 'yellow' ? 'yellow' : 'red');
    }
  });

  // --- Four-corner pedestrian skybridge ring ---
  buildSkybridges(b, 0, ['CAESARS PALACE  •  THE VANDERPUMP', 'BELLAGIO  •  HORSESHOE', 'FLAMINGO RD  •  BELLAGIO ↔ CAESARS', 'FLAMINGO RD  •  HORSESHOE ↔ VANDERPUMP'], 'FLAMINGO RD', 'Flamingo Skybridge');
  buildSkybridges(b, STRIP.tropicanaZ, ['NEW YORK-NEW YORK  •  MGM GRAND', 'EXCALIBUR  •  BALLPARK SITE', 'TROPICANA AVE  •  NYNY ↔ EXCALIBUR', 'TROPICANA AVE  •  MGM ↔ BALLPARK'], 'TROPICANA AVE', 'Tropicana Skybridge');
  // Single spans at Harmon Ave and both sides of Spring Mountain Rd / Sands Ave (stripBridges.ts)
  buildSpanBridges(b);

  // --- Street furniture along both sidewalks ---
  const glowMat = new THREE.MeshBasicMaterial({ map: makeGlowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  let poleIdx = 0;
  const nearCrossing = (z: number, r: number) =>
    Math.abs(z) < 30 || Math.abs(z - STRIP.tropicanaZ) < 30 || Math.abs(z - STRIP.saharaZ) < STRIP.saharaHalf + 8 || (z > 885 && z < 955) || CROSSWALKS.some((c) => Math.abs(c.z - z) < r + (c.road ? 6 : 0) || (c.mouth && z > Math.min(c.mouth[0], c.mouthEast?.[0] ?? Infinity) - 2.5 && z < Math.max(c.mouth[1], c.mouthEast?.[1] ?? -Infinity) + 2.5));
  const poleZs: number[] = [];
  for (let z = STRIP.north + 10; z < STRIP.south - 5; z += 24) if (!nearCrossing(z, 7)) poleZs.push(z);
  glow.setPoles(STRIP.north + 10, 24, poleZs);
  glow.finish();
  for (const s of [-1, 1]) {
    for (let z = STRIP.north + 10; z < STRIP.south - 5; z += 24) {
      if (nearCrossing(z, 7)) continue;
      const pole = stripLightPole([0xd4a640, 0xb3261e, 0x2b5fb8, 0x7d2b8c][poleIdx++ % 4]);
      const x = s * (half + 1.0);
      b.add(pole.group, x, 0, z, s > 0 ? Math.PI / 2 : -Math.PI / 2);
      b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 9, true);
      const pool = mesh(new THREE.PlaneGeometry(9, 9), glowMat, x, 0.065, z);
      pool.rotation.x = -Math.PI / 2;
      pool.renderOrder = 1;
      b.add(pool);
    }
    for (let z = STRIP.north + 16; z < STRIP.south - 5; z += 11) {
      if (nearCrossing(z, 6)) continue;
      const k = Math.abs(Math.round(z)) % 7;
      const x = s * (half + 0.7);
      if (k === 0) b.prop(bakedProp(trashCan()), x, z, 0.34, 1.0, 'trash');
      else if (k === 1 || k === 5) b.prop(bakedProp(ashUrn()), x, z, 0.24, 0.85, 'urn');
      // a bank of three coin boxes, their fronts to the sidewalk
      else if (k === 2) b.prop(bakedProp(newsRack([0xd8352b, 0x2c6bd1, 0xf2c230])), s * (half + 0.9), z, 0.8, 1.15, 'newsrack', s > 0 ? Math.PI / 2 : -Math.PI / 2);
      // the hydrant's pumper outlet faces the street
      else if (k === 3) b.add(fireHydrant(), x, 0, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      else if (k === 4) {
        b.add(bench(), s * (half + 0.8), 0, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
        lifeSpots.benches.push({ x: s * (half + 0.8), y: 0, z, yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
      }
      else b.add(bollard(), x, 0.475, z);
    }
  }
  b.every((_dt, _t, night) => {
    glowMat.opacity = night * 0.32; // the surfaces' own shader pools (streetGlow.ts) carry most of the light now
    glowMat.visible = night > 0.03; // no additive overdraw by day
  });
  b.nightGlow(streetLampGlass, 0.2, 2.6);

  // --- Deuce stop shelters ---
  const shelterGlass = new THREE.MeshStandardMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.35, roughness: 0.1 });
  const shelterFrame = mat(0x2d2f36, 0.4, 0.6);
  // The ad box behind the posters: lit, but far below the lamp heads (lampGlow) so it never blooms up close
  const adLight = b.nightGlow(new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffe4c0, emissiveIntensity: 0.1, roughness: 0.4 }), 0.08, 0.85);
  let adIdx = 0;
  for (const stop of deuceStops) {
    const x = stop.side * (half + 3.2);
    b.box(x + stop.side * 1.25, 0, stop.z, 0.1, 2.4, 4.6, shelterGlass, true, false);
    b.add(mesh(new THREE.BoxGeometry(2.6, 0.12, 5.0), shelterFrame, x, 2.5, stop.z));
    b.collider(x - 1.3, x + 1.3, stop.z - 2.5, stop.z + 2.5, 2.44, 2.56);
    b.add(bench(), x + stop.side * 0.6, 0, stop.z, stop.side > 0 ? -Math.PI / 2 : Math.PI / 2);
    lifeSpots.benches.push({ x: x + stop.side * 0.6, y: 0, z: stop.z, yaw: stop.side > 0 ? -Math.PI / 2 : Math.PI / 2 });
    // Lit ad panel at the downstream end of the shelter (posters both faces)
    const adZ = stop.z + 2.45;
    b.add(mesh(new THREE.BoxGeometry(1.5, 2.2, 0.16), shelterFrame), x, 1.25, adZ);
    b.add(mesh(new THREE.BoxGeometry(1.32, 2.0, 0.17), adLight, x, 1.25, adZ));
    const pi = (adIdx++ * 3) % POSTER_COUNT;
    for (const f of [-1, 1]) {
      const pm = mesh(posterGeometry((pi + (f > 0 ? 0 : 1)) % POSTER_COUNT, 1.25, 1.8), signs(b), x, 1.25, adZ + f * 0.09);
      pm.rotation.y = f > 0 ? 0 : Math.PI;
      b.add(pm);
    }
    // RTC Deuce stop flag (black and gold DEUCE, blue RTC band, the stop), facing the oncoming bus
    b.add(deuceStopSign(b, stop.name, stop.side), x - stop.side * 1.0, 0, stop.z - 3.1); // clear of the shelter roof
    b.staticMarkers.push({ x, z: stop.z, color: '#ffcc33', glyph: 'D', size: 2.6 });
  }

  // --- Buses: southbound on the west side, northbound on the east side ---
  const buses: DeuceState[] = [];
  const stopsByDir = (dir: 1 | -1) => deuceStops.filter((s) => (dir === 1 ? s.side < 0 : s.side > 0)).map((s) => s.z);
  const busDefs: Array<{ x: number; dir: 1 | -1; z: number }> = [
    { x: -STRIP.laneCenters[2], dir: 1, z: -140 },
    { x: STRIP.laneCenters[2], dir: -1, z: 70 },
    { x: -STRIP.laneCenters[2], dir: 1, z: 180 },
    { x: STRIP.laneCenters[2], dir: -1, z: -260 },
    { x: -STRIP.laneCenters[2], dir: 1, z: 600 },
    { x: STRIP.laneCenters[2], dir: -1, z: 820 },
    { x: -STRIP.laneCenters[2], dir: 1, z: -560 },
    { x: STRIP.laneCenters[2], dir: -1, z: -700 },
  ];
  for (const def of busDefs) {
    const built = deuceBus(DEUCE_LIVERY);
    bakeGroup(built.group, (m) => !!m.userData.keep);
    b.scene.add(built.group);
    built.group.position.set(def.x, 0, def.z);
    built.group.rotation.y = def.dir === 1 ? 0 : Math.PI;
    buses.push({ mesh: built.group, laneX: def.x, dir: def.dir, speed: 9, stopTimer: 0, lastStop: NaN, wheels: built.wheels, deckOffset: built.deckOffset, halfLen: 6.3, swing: 0 });
  }

  // --- Cars ---
  const cars: TrafficCar[] = [];
  const ODD_WIDTH: Partial<Record<CarKind, number>> = { bus: 1.35, truck: 1.25, moto: 0.45 }; // wider or narrower than a car's 1.03 half width
  // The Boulevard's mix, 28 cars: counts from two real Strip night photos (about 18% taxis, 20% SUVs, over half sedans, one sports car in forty) and the
  // Nevada Taxicab Authority's fleet blocks (Yellow, Checker and Star 1,500 cab numbers; Western, Desert and Whittlesea Blue 1,600, and those three run
  // white cars): three yellow-orange cabs and three white ones. The photographed fleets are yellow-orange or white; none paints a cab black.
  const palette: Array<[CarKind, number]> = [
    ['taxi', 0xf4c430], ['limo', 0x11131c], ['suv', 0x1d1f24], ['sedan', 0xe8e8ea],
    ['sport', 0xc4161c], ['pickup', 0xf2f2f0], ['taxi', 0xf2f2f0], ['suv', 0x23262c],
    ['bus', 0xe9edf0], ['limo', 0xf4f4f4], ['sedan', 0xd9d9d9], ['taxi', 0xf4c430],
    ['suv', 0x1d1f24], ['pickup', 0x3a3d44], ['sedan', 0x23262c], ['suv', 0xf2f2f0],
    ['taxi', 0xf2f2f0], ['truck', 0xf2f2f0], ['sedan', 0xf2f2f0], ['suv', 0xd9d9d9],
    ['sedan', 0x1d1f24], ['moto', 0xb3141c], ['taxi', 0xf2f2f0], ['suv', 0x1d1f24],
    ['sedan', 0xf2f2f0], ['taxi', 0xf4c430], ['suv', 0x23262c], ['sedan', 0x8a1c1c],
  ];
  palette.forEach(([kind, color], i) => {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const lane = STRIP.laneCenters[(i >> 1) % 2]; // inner two lanes; buses own the curb lane
    const x = dir === 1 ? -lane : lane;
    const c = car(kind, color);
    bakeGroup(c.group);
    b.scene.add(c.group);
    c.group.position.set(x, 0, STRIP.north + 20 + ((i * 89) % (len - 40)));
    c.group.rotation.y = dir === 1 ? 0 : Math.PI;
    const cruise = 11 + (i % 4) * 1.6;
    cars.push({ mesh: c.group, laneX: x, dir, speed: cruise, cruise, halfLen: c.length / 2 + 0.3, axis: 'z', kind, color, ...(ODD_WIDTH[kind] ? { halfWidth: ODD_WIDTH[kind] } : {}) });
  });
  const crossPalette: Array<[CarKind, number]> = [['sedan', 0x8a1c1c], ['taxi', 0xf4c430], ['suv', 0x23262c], ['sedan', 0xd9d9d9]];
  [...crossPalette, ...crossPalette].forEach(([kind, color], i) => {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1; // +1 = eastbound (drives on the south half)
    const lane = i % 4 < 2 ? 3.1 : 6.5;
    const z = (i >= 4 ? STRIP.tropicanaZ : 0) + (dir === 1 ? lane : -lane);
    const westLim = i >= 4 ? -114 : -148;
    const c = car(kind, color);
    bakeGroup(c.group);
    b.scene.add(c.group);
    c.group.position.set(westLim + 16 + i * 38, 0, z);
    c.group.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    cars.push({ mesh: c.group, laneX: z, dir, speed: 10, cruise: 10 + i, halfLen: c.length / 2 + 0.3, axis: 'x', kind, color });
  });
  // Sahara Ave: three through lanes each way (eastbound on the south half)
  const sahPalette: Array<[CarKind, number]> = [['suv', 0xd9d9d9], ['truck', 0xf2f2f0], ['taxi', 0xf4c430], ['pickup', 0x6b6f76], ['moto', 0xe9e4d6], ['bus', 0xe9edf0], ['sedan', 0xd9d9d9], ['taxi', 0xf2f2f0]];
  sahPalette.forEach(([kind, color], i) => {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const lane = [3.3, 6.6, 10.0][(i >> 1) % 3]; // saharaDistrict.ts paints the lanes

    const z = STRIP.saharaZ + (dir === 1 ? lane : -lane);
    const c = car(kind, color);
    bakeGroup(c.group);
    b.scene.add(c.group);
    c.group.position.set(-150 + i * 41, 0, z);
    c.group.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    cars.push({ mesh: c.group, laneX: z, dir, speed: 11, cruise: 11 + (i % 3), halfLen: c.length / 2 + 0.3, axis: 'x', kind, color, ...(ODD_WIDTH[kind] ? { halfWidth: ODD_WIDTH[kind] } : {}) });
  });

  // LED billboard trucks circling the Boulevard (middle lane, one each way)
  const adLed = new LedBoard('LAS VEGAS', ['WELCOME TO THE STRIP', 'LOU THE CAT • WANTED'], ['#ff2c8a', '#2de2ff', '#ffd24d', '#7aff47', '#ff7a1a'], 512, 256);
  const adMat = new THREE.MeshBasicMaterial({ map: adLed.tex, color: 0xd8d8d8 });
  const adTrucks: THREE.Group[] = [];
  for (const [dir, z0] of [
    [1, -300],
    [-1, 380],
  ] as Array<[1 | -1, number]>) {
    const t = buildBoxTruck({ box: 0x111114, band: 0x111114, cab: 0xd8d6d0, open: true }); // a glazed cab: a driver shows at its wheel
    for (const sx of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 2.5), adMat);
      panel.position.set(sx * 1.28, 2.6, -0.9);
      panel.rotation.y = sx * Math.PI / 2;
      t.add(panel);
    }
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), adMat);
    back.position.set(0, 2.55, -4.08);
    back.rotation.y = Math.PI;
    t.add(back);
    bakeGroup(t, (m) => m.material === adMat);
    const x = dir === 1 ? -STRIP.laneCenters[1] : STRIP.laneCenters[1];
    t.position.set(x, 0, z0);
    t.rotation.y = dir === 1 ? 0 : Math.PI;
    b.scene.add(t);
    adTrucks.push(t);
    // the box truck's cab seat (rig.ts): without one a driver is put at a car's place, which on this body is inside the box
    cars.push({ mesh: t, laneX: x, dir, speed: 8, cruise: 8.5, halfLen: 4.9, axis: 'z', seatAt: new THREE.Vector3(0.5, 1.3, 3.5) });
  }
  b.every((_dt, t) => {
    if (adTrucks.some((tr) => tr.visible && tr.position.distanceToSquared(viewer.cam) < 160 * 160)) adLed.draw(t);
  });

  /** Distance to the next red/yellow stop line ahead of a z-axis vehicle, or Infinity. */
  const nextStop = (pos: number, dir: 1 | -1): number => {
    const t = clock();
    let best = Infinity;
    const consider = (lineZ: number, phase: Phase) => {
      if (phase === 'go') return;
      const d = (lineZ - pos) * dir;
      if (d > 0 && d < best) best = d;
    };
    consider(-dir * (STRIP.flamingoHalf + 2.2), flamingoPhase(t).ns);
    consider(STRIP.tropicanaZ - dir * (STRIP.flamingoHalf + 2.2), tropicanaPhase(t).ns);
    consider(STRIP.saharaZ - dir * (STRIP.saharaHalf + 5.6), saharaPhase(t).ns); // behind the crosswalk
    for (const cw of CROSSWALKS) consider(cw.stop ? (dir === 1 ? cw.stop[0] : cw.stop[1]) : cw.z - dir * 4.6, crosswalkPhase(t, cw.offset));
    return best;
  };

  /** The Boulevard's far-car stream (stripFarTraffic.ts): nothing is built until a graphics level asks for it (`setFarTraffic`). */
  const farTraffic = createFarTraffic(b, { cars, buses, nextStop, north: STRIP.north, south: STRIP.south });

  /** A car stuck behind a stopped one pulls into the nearest free lane of its own direction (never into a lane with a car or a bus alongside). */
  const changeLane = (c: TrafficCar, pos: number): void => {
    const sign = c.dir === 1 ? -1 : 1;
    const lanes = STRIP.laneCenters
      .map((l) => sign * l)
      .filter((x) => Math.abs(x - c.laneX) > 0.5)
      .sort((p, q) => Math.abs(p - c.laneX) - Math.abs(q - c.laneX));
    for (const x of lanes) {
      let clear = true;
      for (const o of cars) {
        if (o === c || o.axis !== 'z') continue;
        const stopped = o.hijacked || o.parked;
        if (Math.abs((stopped ? o.mesh.position.x : o.laneX) - x) > 1.9) continue;
        const along = (o.mesh.position.z - pos) * c.dir;
        if (along > -(c.halfLen + o.halfLen + 2) && along < c.halfLen + o.halfLen + (stopped ? 26 : 9)) {
          clear = false;
          break;
        }
      }
      // a ditched or towed semi's trailer (it can lie across lanes) is in the way too
      for (const o of clear ? cars : []) {
        const rig = o.rig;
        if (!rig || !rig.live || !(o.parked || o.hijacked)) continue;
        const sn = Math.sin(rig.psi);
        const cs = Math.cos(rig.psi);
        const across = Math.abs(sn) * rig.hl + Math.abs(cs) * rig.hw;
        if (Math.abs(rig.kx + sn * rig.mid - x) - across > 1.9) continue;
        const along = (rig.kz + cs * rig.mid - pos) * c.dir;
        const half = Math.abs(cs) * rig.hl + Math.abs(sn) * rig.hw;
        if (along > -(c.halfLen + half + 2) && along < c.halfLen + half + 26) clear = false;
      }
      for (const bus of clear ? buses : []) {
        if (Math.abs(bus.mesh.position.x - x) > 2.4) continue;
        const along = (bus.mesh.position.z - pos) * c.dir;
        if (along > -(c.halfLen + bus.halfLen + 2) && along < c.halfLen + bus.halfLen + 12) clear = false;
      }
      if (clear && farTraffic.busy(x, pos, c.dir, c.halfLen + 2, c.halfLen + 9)) clear = false; // a stream car alongside
      if (clear) {
        c.laneX = x;
        c.bumped = true;
        c.latV = 0;
        return;
      }
    }
  };

  const yieldAt = new WeakMap<TrafficCar, number>();
  const honk = (c: TrafficCar): boolean => {
    if (!trafficHonk.fn || (c.honkCool ?? 0) > 0) return false;
    c.honkCool = 5;
    c.honkIn = 0;
    trafficHonk.fn(c.mesh.position.x, c.mesh.position.z, specOf(c).horn);
    return true;
  };
  b.every((dt) => {
    const t = clock();
    const hot = cars.find((o) => o.hijacked); // the car the cat is driving
    for (const c of cars) {
      if (c.hijacked || c.parked || c.scripted) continue;
      const pos = c.axis === 'z' ? c.mesh.position.z : c.mesh.position.x;
      let target = c.cruise;
      if (c.axis === 'z') {
        const d = nextStop(pos, c.dir);
        if (d < 28) target = Math.min(target, Math.max(0, (d - c.halfLen) * 0.9));
      } else if (crossPhase(c.laneX, t).ew !== 'go') {
        const line = -c.dir * crossStopX(c.laneX);
        const d = (line - pos) * c.dir;
        if (d > 0 && d < 26) target = Math.min(target, Math.max(0, (d - c.halfLen) * 0.9));
      }
      let lead: TrafficCar | null = null;
      let leadGap = Infinity;
      for (const o of cars) {
        if (o === c || o.axis !== c.axis) continue;
        // the car the cat is driving (or has ditched) is judged by where it actually is, the rest by their lane
        if (o.hijacked || o.parked) {
          if (Math.abs((c.axis === 'z' ? o.mesh.position.x : o.mesh.position.z) - c.laneX) > 1.9) continue;
        } else if (o.laneX !== c.laneX) continue;
        const op = c.axis === 'z' ? o.mesh.position.z : o.mesh.position.x;
        const gap = (op - pos) * c.dir - o.halfLen - c.halfLen;
        if (gap < leadGap && gap > -1.2 && (op - pos) * c.dir > 0) {
          lead = o;
          leadGap = gap;
        }
        if (gap > 0 && gap < 14) target = Math.min(target, Math.max(0, (gap - 2.5) * 1.2));
      }
      // the stream's cars (the instanced far cars on the through lanes) are cars ahead too
      let farGap = Infinity;
      let farSpeed = 0;
      if (c.axis === 'z') {
        const fl = farTraffic.leadOf(c.laneX, c.dir, pos);
        if (fl) {
          farGap = fl.gap - c.halfLen;
          farSpeed = fl.speed;
          if (farGap > 0 && farGap < 14) target = Math.min(target, Math.max(0, (farGap - 2.5) * 1.2));
        }
      }
      // the trailer of a semi that is parked (or that Lou is towing) hangs behind its tractor and is no car of this list: it is just as solid, so stop behind it and then go round
      for (const o of cars) {
        const rig = o.rig;
        if (!rig || !rig.live || !(o.parked || o.hijacked)) continue;
        const sn = Math.sin(rig.psi);
        const cs = Math.cos(rig.psi);
        const cx = rig.kx + sn * rig.mid;
        const cz = rig.kz + cs * rig.mid;
        const along = c.axis === 'z' ? Math.abs(cs) * rig.hl + Math.abs(sn) * rig.hw : Math.abs(sn) * rig.hl + Math.abs(cs) * rig.hw;
        const across = c.axis === 'z' ? Math.abs(sn) * rig.hl + Math.abs(cs) * rig.hw : Math.abs(cs) * rig.hl + Math.abs(sn) * rig.hw;
        if (Math.abs((c.axis === 'z' ? cx : cz) - c.laneX) - across > 1.9) continue;
        const op = c.axis === 'z' ? cz : cx;
        const gap = (op - pos) * c.dir - along - c.halfLen;
        if (gap < leadGap && gap > -1.2 && (op - pos) * c.dir > 0) {
          lead = o; // the tractor stands in for it: parked, or the car the cat is driving
          leadGap = gap;
        }
        if (gap > 0 && gap < 14) target = Math.min(target, Math.max(0, (gap - 2.5) * 1.2));
      }
      // a Deuce swinging out into this lane round a car at the curb: hang back behind it
      if (c.axis === 'z') {
        for (const bus of buses) {
          if (bus.swing < 0.15 || bus.dir !== c.dir || Math.abs(Math.sign(bus.laneX) * STRIP.laneCenters[1] - c.laneX) > 0.5) continue;
          const gap = (bus.mesh.position.z - pos) * c.dir - bus.halfLen - c.halfLen;
          if (gap > -bus.halfLen && gap < 14) target = Math.min(target, Math.max(0, (gap - 2.5) * 1.2));
        }
      }
      // the cat's car coming up fast behind in this lane: pull into a free lane, and speed up a little either way
      if (hot && c.axis === 'z') {
        const behind = (c.mesh.position.z - hot.mesh.position.z) * c.dir; // metres the hot car is behind this one
        if (behind > 2 && behind < 60 && Math.abs(c.mesh.position.x - hot.mesh.position.x) < 2.6) {
          const closing = Math.cos(hot.mesh.rotation.y) * hot.speed * c.dir - c.speed;
          if (closing > 6 && behind / closing < 2.8) {
            if (t - (yieldAt.get(c) ?? -9) > 1.2) {
              yieldAt.set(c, t);
              const was = c.laneX;
              changeLane(c, c.axis === 'z' ? c.mesh.position.z : c.mesh.position.x);
              if (c.laneX !== was) c.latV = Math.sign(c.laneX - c.mesh.position.x) * 3.5;
            }
            target = Math.max(target, c.cruise * 1.25);
          }
        }
      }
      // the cat's car on a collision course with this one (head-on in its lane, or across it at a crossing): it stands on the brakes
      // and honks, and the oncoming one pulls into a free lane. The cars he comes up behind in their own direction are the block above.
      if (hot && c.speed > 1 && Math.abs(hot.speed) > 6) {
        const hp = hot.mesh.position;
        const cp = c.mesh.position;
        const hy = hot.mesh.rotation.y;
        const hvx = Math.sin(hy) * hot.speed;
        const hvz = Math.cos(hy) * hot.speed;
        const cvx = c.axis === 'x' ? c.dir * c.speed : 0;
        const cvz = c.axis === 'z' ? c.dir * c.speed : 0;
        if (cvx * hvx + cvz * hvz < 0.35 * c.speed * Math.abs(hot.speed)) {
          const rx = cp.x - hp.x;
          const rz = cp.z - hp.z;
          const vx = cvx - hvx;
          const vz = cvz - hvz;
          const vv = vx * vx + vz * vz;
          const tca = vv > 4 ? -(rx * vx + rz * vz) / vv : -1; // seconds until the two are closest
          if (tca > 0.1 && tca < 2.8 && Math.hypot(rx + vx * tca, rz + vz * tca) < 2.4 + (c.halfLen + hot.halfLen) * 0.35) {
            c.panicT = Math.max(c.panicT ?? 0, 0.8);
            if (!c.honkIn && !(c.honkCool! > 0)) c.honkIn = 0.05 + Math.random() * 0.3;
            if (c.axis === 'z' && Math.abs(cp.x - hp.x) < 2.6 && t - (yieldAt.get(c) ?? -9) > 1.2) {
              yieldAt.set(c, t);
              const was = c.laneX;
              changeLane(c, cp.z);
              if (c.laneX !== was) c.latV = Math.sign(c.laneX - cp.x) * 3.5;
            }
          }
        }
      }
      // stuck behind a stopped car (an abandoned one, or the one the cat is sitting in): wait a moment, then go round it
      if (c.axis === 'z' && lead && (lead.parked || lead.hijacked) && leadGap < 9 && c.speed < 2.5) c.blockedT = (c.blockedT ?? 0) + dt;
      else c.blockedT = 0;
      if (c.blockedT! > 1.2 && c.blockedT! - dt <= 1.2 && lead?.hijacked) c.honkIn = 0.1 + Math.random() * 0.5; // stuck behind the cat's stopped car: a toot
      if (c.blockedT! > 2.5) {
        c.blockedT = 1.5; // look again in a second if no lane was free
        changeLane(c, pos);
      }
      if (c.honkCool) c.honkCool = Math.max(0, c.honkCool - dt);
      if (c.honkIn) {
        c.honkIn -= dt;
        if (c.honkIn <= 0) honk(c);
      }
      if (c.panicT) c.panicT = Math.max(0, c.panicT - dt);
      if (c.shoveT) {
        c.shoveT = Math.max(0, c.shoveT - dt);
        c.speed *= Math.max(0, 1 - dt * 0.6);
      } else if (c.panicT) {
        c.speed = Math.max(0, c.speed - 13 * dt); // a crash ahead or beside: it stands on the brakes
      } else {
        c.speed = THREE.MathUtils.lerp(c.speed, target, Math.min(1, dt * 2.2));
      }
      let next = pos + c.dir * c.speed * dt;
      // cars are solid to each other: it can't drive into the car ahead; what it closes in on is traded as speed (a shoved car shoves the next)
      if (lead && c.speed > 0 && c.speed * dt > Math.max(0, leadGap - 0.05)) {
        next = pos + c.dir * Math.max(0, leadGap - 0.05);
        if (!lead.hijacked && lead.dir === c.dir) {
          const closing = c.speed - (lead.parked ? 0 : lead.speed);
          if (closing > 0) {
            if (lead.parked) c.speed = 0;
            else {
              lead.speed += closing * 0.5;
              lead.shoveT = Math.max(lead.shoveT ?? 0, 0.3);
              c.speed -= closing * 0.5;
            }
          }
        } else c.speed = 0;
      }
      if (farGap < Infinity && c.speed > 0 && c.speed * dt > Math.max(0, farGap - 0.05)) {
        const limit = pos + c.dir * Math.max(0, farGap - 0.05);
        next = c.dir === 1 ? Math.min(next, limit) : Math.max(next, limit);
        c.speed = Math.min(c.speed, Math.max(0, farSpeed));
      }
      // knocked sideways by a crash: slide, then drift back into the lane (never further than a lane out)
      const lat = c.axis === 'z' ? c.mesh.position.x : c.mesh.position.z;
      if (c.bumped) {
        const lv = c.latV ?? 0;
        const back = lat + lv * dt + (c.laneX - lat) * Math.min(1, dt * 1.3);
        const clamped = THREE.MathUtils.clamp(back, c.laneX - 3.8, c.laneX + 3.8);
        if (c.axis === 'z') c.mesh.position.x = clamped;
        else c.mesh.position.z = clamped;
        c.latV = Math.abs(lv) < 0.05 ? 0 : lv * Math.max(0, 1 - dt * 3);
        // it turns the way it slides, and squares up again once it is home
        const home = c.axis === 'z' ? (c.dir === 1 ? 0 : Math.PI) : c.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        if (!c.latV && Math.abs(clamped - c.laneX) < 0.04) {
          c.bumped = false;
          c.mesh.rotation.y = home;
        } else {
          const dev = THREE.MathUtils.clamp(Math.atan2((clamped - lat) / dt, Math.max(c.speed, 3)), -0.55, 0.55);
          c.mesh.rotation.y = home + (c.axis === 'z' ? c.dir : -c.dir) * dev;
        }
      }
      if (c.axis === 'z') {
        c.mesh.position.z = next;
        if (c.dir === 1 && next > STRIP.south) c.mesh.position.z = STRIP.north;
        if (c.dir === -1 && next < STRIP.north) c.mesh.position.z = STRIP.south;
      } else {
        const westLim = crossWestLim(c.laneX);
        c.mesh.position.x = next;
        if (c.dir === 1 && next > STRIP.flamingoEast) c.mesh.position.x = westLim;
        if (c.dir === -1 && next < westLim) c.mesh.position.x = STRIP.flamingoEast;
      }
    }

    lifeSpots.busDwell.length = 0;
    for (const bus of buses) {
      if (bus.driven) continue;
      if (bus.stopTimer > 0) {
        lifeSpots.busDwell.push({ z: bus.mesh.position.z, side: Math.sign(bus.laneX) });
        bus.stopTimer -= dt;
        continue;
      }
      const z = bus.mesh.position.z;
      let target = bus.speed;
      const d = nextStop(z, bus.dir);
      if (d < 32) target = Math.min(target, Math.max(0, (d - bus.halfLen) * 0.8));
      // A rideshare waiting at the curb doesn't hold the Deuce up: the bus swings out into the next lane, round
      // it and back in (yielding to that lane's traffic while it's out there).
      const passX = Math.sign(bus.laneX) * STRIP.laneCenters[1];
      let pass = false;
      for (const c of cars) {
        if (c.axis !== 'z' || !(Math.abs(c.laneX - bus.laneX) <= 0.5)) continue;
        const gap = (c.mesh.position.z - z) * bus.dir - c.halfLen - bus.halfLen;
        if (c.curbside && gap < 20 && gap > -2 * (c.halfLen + bus.halfLen) - 3) {
          pass = true;
          if (bus.swing < 0.9 && gap > 0) target = Math.min(target, Math.max(1.5, gap * 0.6)); // ease out before it
          continue;
        }
        if (gap > 0 && gap < 14) target = Math.min(target, Math.max(0, (gap - 2.5) * 1.2));
      }
      if (pass || bus.swing > 0) {
        for (const c of cars) {
          if (c.axis !== 'z' || c.dir !== bus.dir || !(Math.abs(c.laneX - passX) <= 0.5)) continue;
          const gap = (c.mesh.position.z - z) * bus.dir - c.halfLen - bus.halfLen;
          if (gap > 0 && gap < 14) target = Math.min(target, Math.max(0, (gap - 2.5) * 1.2));
        }
      }
      const x0 = bus.mesh.position.x;
      bus.swing = THREE.MathUtils.clamp(bus.swing + (pass ? 0.6 : -0.6) * dt, 0, 1);
      bus.mesh.position.x = THREE.MathUtils.lerp(bus.laneX, passX, THREE.MathUtils.smoothstep(bus.swing, 0, 1));
      // nose into the lane change instead of crabbing sideways
      bus.mesh.rotation.y = Math.atan2((bus.mesh.position.x - x0) / Math.max(dt, 1e-4), bus.dir * Math.max(target, 2));
      const nz = z + bus.dir * target * dt;
      for (const sz of stopsByDir(bus.dir)) {
        if (sz === bus.lastStop) continue;
        if ((bus.dir === 1 && z < sz && nz >= sz) || (bus.dir === -1 && z > sz && nz <= sz)) {
          bus.mesh.position.z = sz;
          bus.stopTimer = 5;
          bus.lastStop = sz;
          break;
        }
      }
      if (bus.stopTimer <= 0) bus.mesh.position.z = nz;
      for (const w of bus.wheels) w.rotation.x += bus.dir * target * dt * 2;
      if (bus.dir === 1 && bus.mesh.position.z > STRIP.south) {
        bus.mesh.position.z = STRIP.north;
        bus.lastStop = NaN;
      } else if (bus.dir === -1 && bus.mesh.position.z < STRIP.north) {
        bus.mesh.position.z = STRIP.south;
        bus.lastStop = NaN;
      }
    }
  });

  buses.forEach((bus, i) => {
    b.rideables.push({
      id: `deuce-${i}`,
      kind: 'deuce',
      label: 'The Deuce',
      boardRadius: 7.5,
      boardPoint: (out) => out.copy(bus.mesh.position),
      seat: (out) => out.copy(bus.deckOffset).applyEuler(bus.mesh.rotation).add(bus.mesh.position),
      yaw: () => (bus.dir === 1 ? 0 : Math.PI),
      exitPoint: (out) => out.set(Math.sign(bus.laneX) * (STRIP.curb + 2.0), 0.2, bus.mesh.position.z),
      canBoard: () => (bus.driven ? { ok: false, reason: 'That Deuce is off its route. Lou parked it.' } : { ok: true }),
      boardPrompt: 'Press [G] to hop on THE DEUCE (metallic-gold double-decker, runs 24/7)',
      ridingPrompt: 'Riding THE DEUCE upper deck — [E] smoke • [F] take the wheel • [G] hop off',
      status: () => {
        const z = bus.mesh.position.z;
        const ahead = deuceStops
          .filter((s) => (bus.dir === 1 ? s.side < 0 && s.z > z + 1 : s.side > 0 && s.z < z - 1))
          .sort((a, c) => (bus.dir === 1 ? a.z - c.z : c.z - a.z))[0];
        if (bus.stopTimer > 0) return 'Doors open — [G] to hop off here';
        return ahead ? `Next stop: ${ahead.name}` : 'Next stop: end of the line (loops around)';
      },
    } satisfies Rideable);
  });

  // The PR check puts the traffic back where it was built before every view (`__game.resetSim`).
  b.onReset(() => {
    // taken once the game is up, so it also holds the cars main.ts and rideshare.ts add to this array
    const carHome = cars.map((c) => ({ c, x: c.mesh.position.x, y: c.mesh.position.y, z: c.mesh.position.z, ry: c.mesh.rotation.y, laneX: c.laneX, speed: c.speed, axis: c.axis, dir: c.dir }));
    const busHome = buses.map((bus) => ({ bus, x: bus.mesh.position.x, y: bus.mesh.position.y, z: bus.mesh.position.z, ry: bus.mesh.rotation.y, speed: bus.speed, wheels: bus.wheels.map((w) => w.rotation.x) }));
    return () => {
      for (const h of carHome) {
        const c = h.c;
        c.mesh.position.set(h.x, h.y, h.z);
        c.mesh.rotation.set(0, h.ry, 0);
        c.laneX = h.laneX;
        c.speed = h.speed;
        c.axis = h.axis;
        c.dir = h.dir;
        c.hijacked = false;
        c.parked = false;
        c.curbside = false;
        c.bumped = false;
        c.latV = 0;
        c.blockedT = 0;
        c.shoveT = 0;
        c.panicT = 0;
        c.honkIn = 0;
        c.honkCool = 0;
        if (c.dmg) repairCar(c.mesh);
        c.dmg = 0;
      }
      for (const h of busHome) {
        const bus = h.bus;
        bus.mesh.position.set(h.x, h.y, h.z);
        bus.mesh.rotation.set(0, h.ry, 0);
        bus.speed = h.speed;
        bus.stopTimer = 0;
        bus.lastStop = NaN;
        bus.swing = 0;
        bus.wheels.forEach((w, k) => (w.rotation.x = h.wheels[k]));
      }
    };
  });

  /** A crash at (x, z): the cars within about 40 m stand on the brakes for a moment (the nearer, the longer), then go on. */
  const panic = (x: number, z: number): void => {
    for (const c of cars) {
      if (c.hijacked || c.parked || c.scripted || c.away) continue;
      const d = Math.hypot(c.mesh.position.x - x, c.mesh.position.z - z);
      if (d < 40) c.panicT = Math.max(c.panicT ?? 0, 1.2 + (1 - d / 40) * 1.8);
      if (d < 26 && Math.random() < 0.55) c.honkIn = 0.3 + Math.random() * 1.1; // and some lean on the horn a moment later
    }
  };

  const honkNear = (x: number, z: number, range = 14): boolean => {
    let best: TrafficCar | null = null;
    let bd = range;
    for (const c of cars) {
      if (c.hijacked || c.parked || c.scripted || c.away || c.halfLen > 7) continue;
      const d = Math.hypot(c.mesh.position.x - x, c.mesh.position.z - z);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return !!best && honk(best);
  };

  return { buses, cars, panic, honkNear, setFarTraffic: farTraffic.setCount };
}

/**
 * Pedestrian countdown head for a mid-block crosswalk: a walking person while cars hold (first 3 s), then a
 * flashing orange hand with the seconds left, then a steady hand. Redrawn only when the shown state changes
 * and the crossing is within 150 m of the camera.
 */
function pedCountdown(b: WorldBuilder, z: number, offset: number, clock: () => number): THREE.MeshBasicMaterial {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xdddddd });
  let last = '';
  const hand = (col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(18, 22, 26, 30);
    for (let i = 0; i < 4; i++) ctx.fillRect(18 + i * 6.8, 8 + (i === 0 || i === 3 ? 6 : 0), 5, 18);
    ctx.fillRect(40, 30, 10, 6);
  };
  const walker = () => {
    ctx.fillStyle = '#f4f4f0';
    ctx.beginPath();
    ctx.arc(32, 12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(28, 19, 8, 20);
    ctx.save();
    ctx.translate(32, 38);
    for (const a of [-0.45, 0.45]) {
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-3, 0, 6, 20);
      ctx.restore();
    }
    ctx.restore();
    ctx.fillRect(22, 22, 4, 14);
    ctx.fillRect(38, 22, 4, 14);
  };
  b.every(() => {
    if (Math.abs(viewer.cam.z - z) > 150 || Math.abs(viewer.cam.x) > 150) return;
    const cyc = (clock() + offset) % CROSSWALK_CYCLE;
    let state: string;
    let secs = 0;
    if (cyc >= 22 && cyc < 25) {
      state = 'walk';
      secs = Math.ceil(CROSSWALK_CYCLE - cyc);
    } else if (cyc >= 25) {
      secs = Math.ceil(CROSSWALK_CYCLE - cyc);
      state = (cyc * 2) % 2 < 1.1 ? 'flash-on' : 'flash-off';
    } else state = 'hand';
    const key = `${state}|${secs}`;
    if (key === last) return;
    last = key;
    ctx.fillStyle = '#0b0b0d';
    ctx.fillRect(0, 0, 128, 64);
    if (state === 'walk') walker();
    else if (state === 'flash-on' || state === 'hand') hand('#ff7a1a');
    if (secs > 0) {
      ctx.fillStyle = '#ff8a2a';
      ctx.font = 'bold 44px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(secs).padStart(2, '0'), 94, 34);
    }
    tex.needsUpdate = true;
  });
  return m;
}

/** Flat ground patch whose UVs are world metres / `scale`, so one shared material tiles seamlessly. */
function worldUvPlane(w: number, d: number, x: number, y: number, z: number, scale: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, d, 1, Math.max(1, Math.round(d / 40)));
  g.rotateX(-Math.PI / 2);
  g.translate(x, y, z);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / scale, p.getZ(i) / scale);
  return g;
}

function buildSkybridges(b: WorldBuilder, zc: number, labels: [string, string, string, string] | string[], sideName: string, zoneName: string): void {
  const y = STRIP.bridgeY;
  const deck = mat(0xb8b2a8, 0.7, 0.15);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.32, roughness: 0.08 });
  const steel = mat(0x5b6068, 0.35, 0.7);
  const escRail = mat(0x111114, 0.4, 0.2);
  const X = STRIP.bridgeX;
  const Z = STRIP.bridgeZ;
  const wDeck = 4;

  for (const [sz, label] of [
    [-Z, labels[0]],
    [Z, labels[1]],
  ] as const) {
    b.box(0, y, zc + sz, X * 2 - wDeck, 0.4, wDeck, deck);
    for (const e of [-1, 1]) b.box(0, y + 0.4, zc + sz + e * (wDeck / 2 - 0.1), X * 2 - wDeck * 2, 1.15, 0.12, glass, true, false);
    b.add(mesh(new THREE.BoxGeometry(X * 2, 0.2, wDeck + 0.6), steel, 0, y + 3.6, zc + sz));
    // Spans the Boulevard: Strip traffic reads the cross street and the resorts it links
    b.add(bridgeFascia(b, sideName, label, '#ff8ad8', 10, 1.2), 0, y - 0.7, zc + sz + (sz < 0 ? -1 : 1) * (wDeck / 2 + 0.08), sz < 0 ? Math.PI : 0);
  }
  for (const [sx, label] of [
    [-X, labels[2]],
    [X, labels[3]],
  ] as const) {
    b.box(sx, y, zc, wDeck, 0.4, Z * 2 - wDeck, deck);
    for (const e of [-1, 1]) b.box(sx + e * (wDeck / 2 - 0.1), y + 0.4, zc, 0.12, 1.15, Z * 2 - wDeck * 2, glass, true, false);
    b.add(mesh(new THREE.BoxGeometry(wDeck + 0.6, 0.2, Z * 2), steel, sx, y + 3.6, zc));
    // Spans the cross street: its traffic reads the Boulevard
    b.add(bridgeFascia(b, 'LAS VEGAS BLVD', label, '#7dffb0', 8, 1.1), sx + (sx < 0 ? -1 : 1) * (wDeck / 2 + 0.08), y - 0.6, zc, sx < 0 ? -Math.PI / 2 : Math.PI / 2);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * X;
      const cz = zc + sz * Z;
      b.box(cx, y, cz, wDeck, 0.4, wDeck, deck);
      for (const [px, pz] of [
        [-1.8, -1.8],
        [1.8, -1.8],
        [-1.8, 1.8],
        [1.8, 1.8],
      ]) {
        b.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, y + 3.6, 8), steel, cx + px, (y + 3.6) / 2, cz + pz, true));
        b.collider(cx + px - 0.2, cx + px + 0.2, cz + pz - 0.2, cz + pz + 0.2, 0, y, true);
      }
      // Stairs (stand-in for the escalators) run away from the intersection along the frontage.
      const steps = 15;
      const rise = (y + 0.4) / steps;
      for (let i = 0; i < steps; i++) {
        const top = y + 0.4 - (i + 1) * rise;
        if (top <= 0.05) break;
        const z = cz + sz * (wDeck / 2 + 0.35 + i * 0.7);
        b.box(cx + sx * 0.4, 0, z, 2.6, top, 0.72, deck, false, false);
      }
      looksUsable('escalator', cx + sx * 0.4, cz + sz * (wDeck / 2 + 0.35 + (steps - 2) * 0.7), { to: [cx + sx * 0.4, cz], y: 0, toY: y + 0.4 }); // a flight of stairs on real colliders: Lou walks up it
      // Escalator dressing over the stair run: glass balustrades, black handrails, steel skirts
      const runLen = steps * 0.7;
      const zMid = cz + sz * (wDeck / 2 + 0.35 + runLen / 2 - 0.35);
      const slope = Math.atan2(y + 0.4, runLen) * sz;
      const L = Math.hypot(runLen, y + 0.4);
      for (const e of [-1, 1]) {
        const ex = cx + sx * 0.4 + e * 1.36;
        const gl = mesh(new THREE.BoxGeometry(0.06, 0.95, L), glass, ex, (y + 0.4) / 2 + 0.75, zMid);
        gl.rotation.x = slope;
        b.add(gl);
        const rail = mesh(new THREE.BoxGeometry(0.1, 0.08, L + 0.4), escRail, ex, (y + 0.4) / 2 + 1.25, zMid);
        rail.rotation.x = slope;
        b.add(rail);
        const skirt = mesh(new THREE.BoxGeometry(0.08, 0.7, L), steel, ex, (y + 0.4) / 2 - 0.1, zMid);
        skirt.rotation.x = slope;
        b.add(skirt);
      }
      // Glass elevator tower on the street side of each corner landing: a real lift (skybridgeLift.ts)
      const exX = sx * 18.9;
      skybridgeLift(b, {
        id: `${zoneName.toLowerCase().replace(/ /g, '-')}-${sx < 0 ? 'w' : 'e'}${sz < 0 ? 'n' : 's'}`,
        name: `${zoneName} Glass Lift`,
        x: exX,
        z: cz,
        deckY: y + 0.4,
        groundAt: [exX - sx * 1.9, cz],
        deckAt: [sx * 21.6, cz],
      });
      b.box(exX, 0, cz, 2.4, y + 3.9, 2.4, glass, true, false);
      for (const [px, pz] of [
        [-1.15, -1.15],
        [1.15, -1.15],
        [-1.15, 1.15],
        [1.15, 1.15],
      ]) b.add(mesh(new THREE.BoxGeometry(0.14, y + 4.0, 0.14), steel, exX + px, (y + 4.0) / 2, cz + pz));
      b.add(mesh(new THREE.BoxGeometry(2.6, 0.3, 2.6), steel, exX, y + 4.05, cz));
    }
  }
  b.zone(zoneName, -X - 2, X + 2, zc - Z - 2, zc - Z + 2);
  b.zone(zoneName, -X - 2, X + 2, zc + Z - 2, zc + Z + 2);
  b.zone(zoneName, -X - 2, -X + 2, zc - Z, zc + Z);
  b.zone(zoneName, X - 2, X + 2, zc - Z, zc + Z);
  b.feature({ kind: 'plaza', x: 0, z: zc - Z, w: X * 2, d: wDeck, color: '#d8d0c0' });
  b.feature({ kind: 'plaza', x: 0, z: zc + Z, w: X * 2, d: wDeck, color: '#d8d0c0' });
  b.feature({ kind: 'plaza', x: -X, z: zc, w: wDeck, d: Z * 2, color: '#d8d0c0' });
  b.feature({ kind: 'plaza', x: X, z: zc, w: wDeck, d: Z * 2, color: '#d8d0c0' });
}

// zFromS (real meters north of Flamingo → game z) and xFromO (real lateral offset → game x) live in realScale.ts now, with the rest of the world
// frame; they are exported from here too so no call site changes.
export { zFromS, xFromO };
