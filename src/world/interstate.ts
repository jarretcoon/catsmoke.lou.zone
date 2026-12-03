import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { basic, mat } from './props';
import { L0, L1, Merger, v3 } from './southKit';
import { buildInstancedTraffic, flatRoad, freewayGantrySign, lightPoolMat, roadStripMat, type TrafficLane } from './westKit';
import { deckTop, pathFrom, sweepBox, sweptMat, type PathPt } from './bridgeKit';
import { CUT, cutPath, cutY } from './i15Cut';

/**
 * Interstate 15 (I-15) and its Las Vegas Resort Corridor crossings:
 * - I-15 NB & SB mainlines (x = -213 .. -173, z = -860 .. +920), center Jersey barrier,
 *   high-mast sodium freeway lighting, ribbed desert-concrete sound walls, overhead gantries.
 * - From just north of Flamingo Rd down past Harmon Ave to Tropicana Ave the freeway runs in a 5.6 m trench
 *   (i15Cut.ts) with retaining walls, and all three cross streets pass over it flat, at street level, on short
 *   decks with parapets; Frank Sinatra Dr and Dean Martin / Joey Bishop Dr meet them at grade.
 */

export const I15 = {
  eastWallX: -172.6,
  nbX: -182.5, // NB carriageway centerline (16m wide: -190.5 .. -174.5)
  medianX: -193.5,
  sbX: -204.5, // SB carriageway centerline (16m wide: -212.5 .. -196.5)
  westWallX: -213.8,
  tropZ: 442.7,
  harmonZ: 221.0,
  flamingoZ: 0.0,
};

/**
 * A cross street over the trench: the street itself carries on at street level either side, and over the trench
 * it is a plain flat deck. Listed north to south.
 */
interface Crossing {
  name: string;
  zc: number;
  /** Half the width of the street, kerb to kerb including the sidewalks. */
  halfW: number;
  lanes: number;
  /** The road surface this file lays runs from x = eEnd (where the Strip's own surface stops) to x = wEnd (where the west bay's begins). */
  eEnd: number;
  wEnd: number;
  /** x ranges (east first) where a side street crosses at street level: no sidewalk across them. */
  gaps: Array<[number, number]>;
  /** Lamp posts along the north kerb. */
  lamps: number[];
}

/** The deck itself: from just east of the trench's east retaining wall to just west of its west one. */
const DECK = { e: -171.8, w: -215.0 };
/** Frank Sinatra Dr (x -165.5, 11 m wide) and the Dean Martin Dr / Joey Bishop Dr crossings. */
const FS_GAP: [number, number] = [-159.8, -171.2];
const JOEY_GAP: [number, number] = [-216.1, -222.9];
const DM_HARMON_GAP: [number, number] = [-216.5, -233.5];

const CROSSINGS: Crossing[] = [
  { name: 'Flamingo Rd', zc: I15.flamingoZ, halfW: 9.75, lanes: 6, eEnd: -148, wEnd: -238, gaps: [FS_GAP], lamps: [-156, -180, -208, -228] },
  { name: 'Harmon Ave', zc: I15.harmonZ, halfW: 6.75, lanes: 4, eEnd: -148, wEnd: -260, gaps: [FS_GAP, DM_HARMON_GAP], lamps: [-156, -180, -208, -242] },
  { name: 'Tropicana Ave', zc: I15.tropZ, halfW: 10.5, lanes: 6, eEnd: -114, wEnd: -238, gaps: [FS_GAP, JOEY_GAP], lamps: [-124, -146, -178, -208, -228] },
];

/** z ranges the retaining walls are broken for: each deck plus its parapets. */
const DECK_ZS: Array<[number, number]> = CROSSINGS.map((c) => [c.zc - c.halfW - 0.4, c.zc + c.halfW + 0.4]);

export function buildInterstate(b: WorldBuilder): void {
  const mg = new Merger();
  buildMainline(b, mg);
  buildSoundWalls(b, mg);
  buildCutWalls(b, mg);
  for (const c of CROSSINGS) buildCrossing(b, mg, c);
  buildOverheadSigns(b, mg);
  mg.flush(b);
  buildFreewayTraffic(b);
}

// ================================================================ I-15 Mainline

function buildMainline(b: WorldBuilder, mg: Merger): void {
  const zMin = -860;
  const zMax = 920;
  const len = zMax - zMin;
  const zMid = (zMin + zMax) / 2;
  const { zA, zD } = CUT;
  // The two flat runs of the mainline, north and south of the trench.
  const flats: Array<[number, number]> = [
    [zMin, zA],
    [zD, zMax],
  ];

  // Compacted desert highway bed under entire I-15 ROW (swept down through the trench)
  const bedMat = mat(0x6e685c, 0.94);
  for (const [z0, z1] of flats) {
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(46, z1 - z0), bedMat);
    bed.rotation.x = -Math.PI / 2;
    bed.position.set(I15.medianX, L0 - 0.004, (z0 + z1) / 2);
    bed.receiveShadow = true;
    b.add(bed);
  }
  const bedCut = new THREE.Mesh(deckTop(cutPath(I15.medianX), 23, L0 - 0.004), bedMat);
  bedCut.receiveShadow = true;
  b.add(bedCut);

  // 5-lane NB & 5-lane SB freeway carriageways (yellow median line -> false on 2-way so dashed white)
  for (const [lx, label] of [
    [I15.nbX, 'I-15 NB'],
    [I15.sbX, 'I-15 SB'],
  ] as const) {
    for (const [z0, z1] of flats) flatRoad(b, lx, (z0 + z1) / 2, 16, z1 - z0, 'z', 5, false, L1, label);
    const trench = new THREE.Mesh(deckTop(cutPath(lx), 8, L1), roadStripMat(5, zD - zA, false));
    trench.receiveShadow = true;
    b.add(trench);
  }
  b.feature({ kind: 'road', x: I15.medianX, z: zMid, w: 41, d: len, color: '#3b3a40', label: 'I-15' });
  b.zone('I-15 Freeway', I15.westWallX + 0.5, I15.eastWallX - 0.5, -25, 545);

  // Center concrete Jersey median barrier + yellow edge stripes
  const concrete = mat(0xb2aba0, 0.88);
  const yellow = mat(0xd8a632, 0.7);
  for (const [z0, z1] of flats) {
    const zc = (z0 + z1) / 2;
    mg.box(concrete, I15.medianX, 0.55, zc, 1.4, 1.1, z1 - z0, 0, false);
    mg.box(yellow, I15.medianX - 2.4, L1 + 0.008, zc, 0.25, 0.01, z1 - z0);
    mg.box(yellow, I15.medianX + 2.4, L1 + 0.008, zc, 0.25, 0.01, z1 - z0);
    b.collider(I15.medianX - 0.8, I15.medianX + 0.8, z0, z1, 0, 1.1, true);
  }
  const medianSw = sweptMat(0xb2aba0, 0.88);
  for (const g of sweepBox(cutPath(I15.medianX), -0.7, 0.7, 0, 1.1)) mg.add(g, medianSw);
  const yellowSw = sweptMat(0xd8a632, 0.7);
  for (const dx of [-2.4, 2.4]) for (const g of sweepBox(cutPath(I15.medianX + dx), -0.125, 0.125, L1 + 0.004, L1 + 0.012)) mg.add(g, yellowSw);

  // Median high-mast sodium freeway light poles + road glow pools (-600 .. +700); they stand on the trench floor in the cut
  // (and skip the stretch under a deck, where the pole would come up through the street)
  const steel = mat(0x60666e, 0.45, 0.72);
  const sodiumBulb = basic(0xffc97a);
  const poolMat = lightPoolMat(true);
  const pools = new Merger();
  for (let z = -600; z <= 700; z += 42) {
    if (CROSSINGS.some((c) => Math.abs(z - c.zc) < c.halfW + 2.5)) continue;
    const dy = cutY(z);
    mg.beam(steel, v3(I15.medianX, 1.0 + dy, z), v3(I15.medianX, 14.5 + dy, z), 0.16, 6, 0.1);
    for (const dir of [-1, 1]) {
      mg.beam(steel, v3(I15.medianX, 14.2 + dy, z), v3(I15.medianX + dir * 4.2, 15.0 + dy, z), 0.08, 5, 0.06);
      mg.box(sodiumBulb, I15.medianX + dir * 4.2, 14.9 + dy, z, 0.7, 0.16, 0.4);
    }
    if (z >= -80 && z <= 600) {
      for (const lx of [I15.nbX, I15.sbX]) {
        const p = new THREE.PlaneGeometry(15, 16);
        p.rotateX(-Math.PI / 2);
        p.translate(lx, L1 + 0.015 + dy, z);
        pools.add(p, poolMat);
      }
    }
  }
  pools.flush(b);
}

// ================================================================ Ribbed Concrete Sound Walls

function buildSoundWalls(b: WorldBuilder, mg: Merger): void {
  const wallMat = mat(0xb5a68e, 0.9);
  const capMat = mat(0x9b8b72, 0.9);

  const wallRun = (x: number, z0: number, z1: number) => {
    const len = z1 - z0;
    if (len < 1) return;
    const zc = (z0 + z1) / 2;
    mg.box(wallMat, x, 2.1, zc, 0.5, 4.2, len, 0, true);
    for (let z = z0 + 3; z < z1 - 1; z += 9) mg.box(capMat, x, 2.2, z, 0.72, 4.4, 0.55);
    b.collider(x - 0.35, x + 0.35, z0, z1, 0, 4.4, true);
  };

  // East wall south of the trench (the trench has its own retaining walls)
  wallRun(I15.eastWallX, CUT.zD + 4, 880);

  // West wall separating I-15 from Dean Martin / Joey Bishop: north of the trench and south of it
  wallRun(I15.westWallX, -620, CUT.zA - 4);
  wallRun(I15.westWallX, CUT.zD + 4, 880);
}

// ================================================================ The trench and the cross streets over it

/** Frank Sinatra Dr and the cross streets: the sidewalk runs of a crossing, with the gaps cut out, east to west. */
function walkRuns(c: Crossing): Array<[number, number]> {
  const runs: Array<[number, number]> = [];
  let x = c.eEnd;
  for (const [a, d] of c.gaps) {
    runs.push([x, a]);
    x = d;
  }
  runs.push([x, c.wEnd]);
  return runs;
}

/** A straight centreline along x from x0 down to x1 at street level (westbound), a point every 2 m. */
function streetPath(x0: number, x1: number, z: number): PathPt[] {
  const pts: THREE.Vector3[] = [];
  for (let x = x0; x > x1; x -= 2) pts.push(new THREE.Vector3(x, 0, z));
  pts.push(new THREE.Vector3(x1, 0, z));
  return pathFrom(pts);
}

/** Retaining walls of the trench: concrete faces with pilasters and coping, a fence on top, solid colliders. */
function buildCutWalls(b: WorldBuilder, mg: Merger): void {
  const wall = sweptMat(0xb3ada2, 0.88);
  const coping = sweptMat(0xcfc9bc, 0.8);
  const rib = mat(0xa39b8c, 0.9);
  const fenceMat = mat(0x59606a, 0.45, 0.7);
  // The fence and the rim colliders run between the decks.
  const runs: Array<[number, number]> = [];
  let z = CUT.zA + 4;
  for (const [n, s] of DECK_ZS) {
    runs.push([z, n]);
    z = s;
  }
  runs.push([z, CUT.zD - 4]);

  // Cars and Lou ride at street level, so nobody can follow the freeway down into the trench: it is closed off across
  // both ends where it has dipped about 1.5 m (an invisible wall, like the rim along each side).
  const dipAt = 0.346; // ease(0.346) * depth = 1.5 m
  for (const zz of [CUT.zA + dipAt * (CUT.zB - CUT.zA), CUT.zD - dipAt * (CUT.zD - CUT.zC)]) {
    b.collider(CUT.westX - 1.0, CUT.eastX + 1.0, zz - 0.5, zz + 0.5, -CUT.depth, 3.0, true);
  }

  for (const side of [1, -1]) {
    // side +1 = the east wall (body east of the face), -1 = the west wall
    const faceX = side > 0 ? CUT.eastX : CUT.westX;
    const path = cutPath(faceX, 2);
    const [l0, l1] = side > 0 ? [-1.0, 0] : [0, 1.0];
    for (const g of sweepBox(path, l0, l1, -0.6, (q) => -q.p.y)) mg.add(g, wall, true);
    for (const g of sweepBox(path, l0 - (side > 0 ? 0.15 : 0), l1 + (side > 0 ? 0 : 0.15), (q) => -q.p.y, (q) => -q.p.y + 0.35)) mg.add(g, coping, true);
    // Pilasters on the trench face (not under a deck), and the fence on top (broken for each deck).
    for (let pz = CUT.zA + 6; pz < CUT.zD - 4; pz += 8) {
      const h = 0.35 - cutY(pz);
      if (h < 0.9 || DECK_ZS.some(([n, s]) => pz > n - 1 && pz < s + 1)) continue;
      mg.box(rib, faceX + (side > 0 ? -0.17 : 0.17), cutY(pz) + h / 2, pz, 0.34, h, 0.55, 0, true);
    }
    for (const [z0, z1] of runs) {
      mg.box(fenceMat, faceX + (side > 0 ? -0.1 : 0.1), 1.28, (z0 + z1) / 2, 0.06, 0.07, z1 - z0);
      mg.box(fenceMat, faceX + (side > 0 ? -0.1 : 0.1), 0.78, (z0 + z1) / 2, 0.04, 0.04, z1 - z0);
      for (let fz = z0; fz <= z1; fz += 3) mg.box(fenceMat, faceX + (side > 0 ? -0.1 : 0.1), 0.82, fz, 0.07, 1.0, 0.07);
      // Nothing walks or drives into the trench: a solid collider along the rim.
      const [c0, c1] = side > 0 ? [CUT.eastX - 0.6, CUT.eastX + 1.0] : [CUT.westX - 1.0, CUT.westX + 0.6];
      b.collider(c0, c1, z0, z1, -CUT.depth, 3.0, true);
    }
  }
}

/** A cross street over the trench: one flat street from the Strip (or Frank Sinatra) to the west bay; over the trench a plain deck with parapets. */
function buildCrossing(b: WorldBuilder, mg: Merger, c: Crossing): void {
  const { zc, halfW, eEnd, wEnd } = c;
  const roadHalf = halfW - 2.2;
  const concrete = sweptMat(0xb3ada2, 0.88);
  const fascia = sweptMat(0xc9c3b6, 0.82);
  const walkMat = sweptMat(0xbdb6a8, 0.86);
  const railMat = sweptMat(0x59606a, 0.45, 0.7);

  // One continuous road surface, a hair above Frank Sinatra's, Dean Martin's and Joey Bishop's so the crossings are clean.
  const road = new THREE.Mesh(deckTop(streetPath(eEnd, wEnd, zc), roadHalf, 0.062), roadStripMat(c.lanes, eEnd - wEnd, true));
  road.receiveShadow = true;
  b.add(road);

  // Sidewalks with a curb, cut where the side streets cross.
  for (const [x0, x1] of walkRuns(c)) {
    const p = streetPath(x0, x1, zc);
    for (const s of [-1, 1]) {
      const a = s * roadHalf;
      const d = s * halfW;
      for (const g of sweepBox(p, Math.min(a, d), Math.max(a, d), 0, 0.17)) mg.add(g, walkMat);
    }
  }

  // The deck over the trench: a slab with its underside showing, parapets with a steel rail, one pier line in the median.
  const dp = streetPath(DECK.e, DECK.w, zc);
  for (const g of sweepBox(dp, -halfW, halfW, -1.2, 0, { top: false, bottom: true })) mg.add(g, concrete, true);
  for (const s of [-1, 1]) {
    const p0 = s * (halfW - 0.32);
    const p1 = s * halfW;
    for (const g of sweepBox(dp, Math.min(p0, p1), Math.max(p0, p1), -1.2, 1.0)) mg.add(g, fascia, true);
    for (const g of sweepBox(dp, Math.min(p0, p1) + 0.08, Math.max(p0, p1) - 0.08, 1.0, 1.1)) mg.add(g, railMat);
    b.collider(DECK.w, DECK.e, zc + s * halfW - 0.2, zc + s * halfW + 0.2, 0, 1.15, true);
  }
  for (const pz of [zc - halfW * 0.5, zc + halfW * 0.5]) mg.beam(concrete, v3(I15.medianX, -CUT.depth, pz), v3(I15.medianX, -1.1, pz), 0.62, 12, 0.62, true);
  mg.box(concrete, I15.medianX, -1.65, zc, 1.8, 0.9, 2 * halfW - 1.4, 0, true);

  // Lamp posts along the deck and the approaches.
  const pole = mat(0x565a62, 0.45, 0.72);
  const bulb = basic(0xffe09c);
  for (const x of c.lamps) {
    if (c.gaps.some(([a, d]) => x < a + 1.5 && x > d - 1.5)) continue;
    const pz = zc - halfW + 0.16;
    mg.beam(pole, v3(x, 0.17, pz), v3(x, 7.6, pz), 0.09, 6, 0.06);
    mg.beam(pole, v3(x, 7.4, pz), v3(x, 7.8, pz + 2.0), 0.05, 5, 0.035);
    mg.box(pole, x, 7.82, pz + 2.0, 0.5, 0.12, 0.28);
    mg.box(bulb, x, 7.72, pz + 2.0, 0.36, 0.05, 0.18);
  }

  b.zone(`${c.name} (I-15)`, wEnd, eEnd, zc - halfW, zc + halfW);
  b.feature({ kind: 'road', x: (eEnd + wEnd) / 2, z: zc, w: eEnd - wEnd, d: 2 * halfW, color: '#45444c', label: c.name });
}

// ================================================================ Overhead Green Freeway Gantries

function buildOverheadSigns(b: WorldBuilder, mg: Merger): void {
  const inE = CUT.eastX - 0.4;
  const inW = CUT.westX + 0.4;
  // NB approaching Tropicana (facing south commuters heading north)
  freewayGantrySign(b, mg, I15.medianX, I15.eastWallX, CUT.zD + 16, true, [
    { x: I15.nbX - 3.6, w: 7.4, lines: ['NORTH  LAS VEGAS BLVD', 'FLAMINGO • HARMON'], shield: 'I-15', arrow: 'down' },
    { x: I15.nbX + 4.4, w: 6.4, lines: ['EXIT 37', 'TROPICANA AVE', 'T-MOBILE ARENA'], arrow: 'right' },
  ]);
  // SB approaching Flamingo and Tropicana, on the street-level run north of the trench (facing north commuters heading south toward Stadium / LA)
  freewayGantrySign(b, mg, I15.westWallX, I15.medianX, CUT.zA - 14, false, [
    { x: I15.sbX + 3.4, w: 7.2, lines: ['SOUTH  LOS ANGELES', 'RUSSELL RD • AIRPORT'], shield: 'I-15', arrow: 'down' },
    { x: I15.sbX - 4.2, w: 6.6, lines: ['EXIT 37  TROPICANA AVE', 'LAS VEGAS STRIP • DEAN MARTIN DR'], arrow: 'left' },
  ]);
  // Harmon gantry facing south (NB), standing on the trench floor between Harmon and Tropicana
  freewayGantrySign(
    b,
    mg,
    I15.medianX,
    inE,
    268,
    true,
    [{ x: I15.nbX, w: 9.0, lines: ['EXIT 38  FLAMINGO RD', 'CAESARS PALACE • BELLAGIO • RIO'], arrow: 'down' }],
    cutY(268)
  );
  // Flamingo gantry SB approaching Flamingo, down in the dip north of the Flamingo deck
  freewayGantrySign(
    b,
    mg,
    inW,
    I15.medianX,
    -58,
    false,
    [{ x: I15.sbX, w: 9.2, lines: ['EXIT 38  FLAMINGO RD', 'THE STRIP • RIO • PALMS'], arrow: 'down' }],
    cutY(-58)
  );
}

// ================================================================ Culled Instanced Freeway & Bridge Traffic

function buildFreewayTraffic(b: WorldBuilder): void {
  const lanes: TrafficLane[] = [
    // I-15 Northbound (3 active flow lanes moving North: dir = -1)
    { axis: 'z', lanePos: -187.5, min: -740, max: 780, dir: -1, count: 14, speed: 24, yAt: cutY },
    { axis: 'z', lanePos: -183.0, min: -740, max: 780, dir: -1, count: 14, speed: 21, yAt: cutY },
    { axis: 'z', lanePos: -178.5, min: -740, max: 780, dir: -1, count: 12, speed: 18, yAt: cutY },
    // I-15 Southbound (3 active flow lanes moving South: dir = +1)
    { axis: 'z', lanePos: -199.5, min: -740, max: 780, dir: 1, count: 14, speed: 24, yAt: cutY },
    { axis: 'z', lanePos: -204.0, min: -740, max: 780, dir: 1, count: 14, speed: 21, yAt: cutY },
    { axis: 'z', lanePos: -208.5, min: -740, max: 780, dir: 1, count: 12, speed: 18, yAt: cutY },
    // Tropicana East/West flow (-290 .. -112), flat over the trench
    { axis: 'x', lanePos: I15.tropZ + 4.4, min: -290, max: -112, dir: 1, count: 6, speed: 13.5 },
    { axis: 'x', lanePos: I15.tropZ - 4.4, min: -290, max: -112, dir: -1, count: 6, speed: 13.5 },
    // Harmon flow (-290 .. -146)
    { axis: 'x', lanePos: I15.harmonZ + 2.5, min: -288, max: -146, dir: 1, count: 4, speed: 11.5 },
    { axis: 'x', lanePos: I15.harmonZ - 2.5, min: -288, max: -146, dir: -1, count: 4, speed: 11.5 },
    // Flamingo flow (-290 .. -146)
    { axis: 'x', lanePos: I15.flamingoZ + 4.0, min: -290, max: -146, dir: 1, count: 5, speed: 13 },
    { axis: 'x', lanePos: I15.flamingoZ - 4.0, min: -290, max: -146, dir: -1, count: 5, speed: 13 },
  ];

  // Tight cull radius around I-15 core (Flamingo -> Tropicana -> Allegiant corridor)
  buildInstancedTraffic(b, lanes, [-195, 220], 360);
}
