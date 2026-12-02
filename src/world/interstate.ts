import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { basic, mat } from './props';
import { L0, L1, Merger, v3 } from './southKit';
import { buildInstancedTraffic, flatRoad, freewayGantrySign, lightPoolMat, roadStripMat, type TrafficLane } from './westKit';
import { deckTop, easedProfile, pathFrom, sweepBox, sweptMat, type PathPt } from './bridgeKit';
import { CUT, cutPath, cutY } from './i15Cut';

/**
 * Interstate 15 (I-15) and its Las Vegas Resort Corridor interchanges:
 * - I-15 NB & SB mainlines (x = -213 .. -173, z = -860 .. +920), center Jersey barrier,
 *   high-mast sodium freeway lighting, ribbed desert-concrete sound walls, overhead gantries.
 * - Tropicana Ave / I-15 Interchange: I-15 runs in a 5.6 m trench (i15Cut.ts) and Tropicana crosses it flat,
 *   at street level, on a short deck with parapets; Frank Sinatra Dr and Joey Bishop Dr meet it at grade.
 * - Harmon Ave & Flamingo Rd walkable overpass bridges crossing I-15 to Dean Martin Dr.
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
 * Bridge spans: [eBase, eSpan, wSpan, wBase, deck height]. The deck is flat from eSpan to wSpan and eases
 * down to grade at the two abutments. (Harmon and Flamingo; Tropicana is flat over the I-15 trench.)
 */
const HARMON_SPAN = [-148, -171, -236, -260, 6.8] as const;
const FLAMINGO_SPAN = [-148, -171, -217, -239, 6.8] as const;
const spanY = (s: readonly [number, number, number, number, number]) => (x: number) => easedProfile(x, s[0], s[1], s[2], s[3], s[4]);

export const harmonY = spanY(HARMON_SPAN);
export const flamingoY = spanY(FLAMINGO_SPAN);

export function buildInterstate(b: WorldBuilder): void {
  const mg = new Merger();
  buildMainline(b, mg);
  buildSoundWalls(b, mg);
  buildCutWalls(b, mg);
  buildOverpassesAndRamps(b, mg);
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
  // The two flat runs of the mainline, north and south of the Tropicana trench.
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
  const steel = mat(0x60666e, 0.45, 0.72);
  const sodiumBulb = basic(0xffc97a);
  const poolMat = lightPoolMat(true);
  const pools = new Merger();
  for (let z = -600; z <= 700; z += 42) {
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

  // East wall south of the Tropicana trench (the trench has its own retaining walls)
  wallRun(I15.eastWallX, CUT.zD + 4, 880);

  // West wall separating I-15 from Dean Martin / Joey Bishop (gapped cleanly at Flamingo, Harmon, Tropicana interchanges)
  wallRun(I15.westWallX, -620, -18);
  wallRun(I15.westWallX, 72, 210);
  wallRun(I15.westWallX, 232, CUT.zA - 4);
  wallRun(I15.westWallX, CUT.zD + 4, 880);
}

// ================================================================ Bridges & Tropicana Ramps

/** Below this deck height an approach sits on a solid retained fill; above it, it's an open slab on piers. */
const FILL_H = 3.0;
/** Pier lines that stay clear of every travel lane: Frank Sinatra's west curb, the I-15 median, Joey Bishop's east curb. */
const PIER_XS = [-157.2, -172.6, -193.5, -214.6];

function buildBridge(b: WorldBuilder, mg: Merger, zCenter: number, wTotal: number, lanes: number, span: readonly [number, number, number, number, number], name: string): void {
  const [eBase, eSpan, wSpan, wBase, deckH] = span;
  const prof = spanY(span);
  const halfW = wTotal / 2;
  const roadHalf = halfW - 2.2;
  const concrete = sweptMat(0xb3ada2, 0.88);
  const fascia = sweptMat(0xc9c3b6, 0.82);
  const walkMat = sweptMat(0xbdb6a8, 0.86);
  const fillMat = sweptMat(0xc2b296, 0.92);
  const railMat = sweptMat(0x59606a, 0.45, 0.7);

  // Centreline every metre from the east abutment to the west one.
  const pts: THREE.Vector3[] = [];
  for (let x = eBase; x > wBase; x -= 1) pts.push(new THREE.Vector3(x, prof(x), zCenter));
  pts.push(new THREE.Vector3(wBase, 0, zCenter));
  const path: PathPt[] = pathFrom(pts);

  // Road surface: one continuous strip with the lane texture, no seams between ramp and span.
  const road = new THREE.Mesh(deckTop(path, roadHalf, 0.035), roadStripMat(lanes, eBase - wBase, true));
  road.receiveShadow = true;
  b.add(road);
  // Deck slab (1.2 m), sidewalks with a curb, a concrete parapet with a steel rail on top.
  for (const g of sweepBox(path, -halfW, halfW, -1.2, 0, { top: false, bottom: true })) mg.add(g, concrete, true);
  for (const s of [-1, 1]) {
    const l0 = s * roadHalf;
    const l1 = s * (halfW - 0.32);
    for (const g of sweepBox(path, Math.min(l0, l1), Math.max(l0, l1), 0, 0.17)) mg.add(g, walkMat);
    const p0 = s * (halfW - 0.32);
    const p1 = s * halfW;
    for (const g of sweepBox(path, Math.min(p0, p1), Math.max(p0, p1), -1.2, 0.82)) mg.add(g, fascia, true);
    for (const g of sweepBox(path, Math.min(p0, p1) + 0.08, Math.max(p0, p1) - 0.08, 1.02, 1.12)) mg.add(g, railMat);
    for (let x = eSpan; x >= wSpan; x -= 3) mg.box(railMat, x, deckH + 0.92, zCenter + s * (halfW - 0.16), 0.08, 0.22, 0.08);
  }
  // Retained fill under the low ends of both approaches (MSE panel walls), open underneath elsewhere.
  for (const [a, c] of [
    [eBase, eSpan],
    [wSpan, wBase],
  ]) {
    const seg = path.filter((q) => q.p.x <= Math.max(a, c) && q.p.x >= Math.min(a, c) && q.p.y <= FILL_H + 0.5 && q.p.y > 0.05);
    if (seg.length < 2) continue;
    for (const g of sweepBox(seg, -halfW + 0.05, halfW - 0.05, (q) => -q.p.y, -1.2, { top: false })) mg.add(g, fillMat, true);
    for (let i = 0; i < seg.length; i += 3) {
      const q = seg[i];
      for (const s of [-1, 1]) mg.box(sweptMat(0xb4a487, 0.92), q.p.x, q.p.y / 2 - 0.6, zCenter + s * (halfW - 0.02), 0.06, Math.max(0.1, q.p.y - 1.2), 0.06);
    }
  }
  // Hammerhead piers on lane-free lines only.
  for (const px of PIER_XS) {
    const y = prof(px);
    if (y < FILL_H) continue;
    for (const pz of [zCenter - halfW * 0.5, zCenter + halfW * 0.5]) {
      mg.beam(concrete, v3(px, 0, pz), v3(px, y - 2.0, pz), 0.62, 12, 0.62, true);
      b.collider(px - 0.65, px + 0.65, pz - 0.65, pz + 0.65, 0, y - 1.3, true);
    }
    mg.box(concrete, px, y - 1.65, zCenter, 1.5, 0.9, wTotal - 1.4, 0, true);
  }

  // Colliders, one per metre: the deck is a walkable slab (solid down to the ground only over the fills,
  // so cars and the cat can pass underneath), with parapet walls on both edges.
  for (let i = 0; i < path.length - 1; i++) {
    const x1 = path[i].p.x;
    const x0 = path[i + 1].p.x;
    const top = Math.max(path[i].p.y, path[i + 1].p.y);
    if (top < 0.05) continue;
    b.collider(x0, x1, zCenter - halfW, zCenter + halfW, top < FILL_H ? 0 : top - 1.2, top, false).ramp = true;
    b.collider(x0, x1, zCenter - halfW - 0.05, zCenter - halfW + 0.32, top, top + 1.15, true);
    b.collider(x0, x1, zCenter + halfW - 0.32, zCenter + halfW + 0.05, top, top + 1.15, true);
  }

  // Bridge light poles on the north parapet.
  const brPole = mat(0x565a62, 0.45, 0.72);
  const brBulb = basic(0xffe09c);
  for (let x = wSpan + 6; x <= eSpan - 6; x += 22) {
    const pz = zCenter - halfW + 0.16;
    mg.beam(brPole, v3(x, deckH + 0.82, pz), v3(x, deckH + 7.4, pz), 0.09, 6, 0.06);
    mg.beam(brPole, v3(x, deckH + 7.2, pz), v3(x, deckH + 7.6, pz + 2.0), 0.05, 5, 0.035);
    mg.box(brPole, x, deckH + 7.62, pz + 2.0, 0.5, 0.12, 0.28);
    mg.box(brBulb, x, deckH + 7.52, pz + 2.0, 0.36, 0.05, 0.18);
  }

  b.zone(name, wBase, eBase, zCenter - halfW, zCenter + halfW);
  b.feature({ kind: 'road', x: (eBase + wBase) / 2, z: zCenter, w: eBase - wBase, d: wTotal, color: '#45444c', label: name });
}

/** Tropicana Ave crosses the trench on a short flat deck; the rest of its length is ordinary street. */
const TROP = { eEnd: -114, wEnd: -238, deckE: -171.8, deckW: -215.0, halfW: 10.5 };
/** Frank Sinatra Dr and Joey Bishop Dr cross Tropicana at street level: no sidewalk across them. */
const CROSS_GAPS: Array<[number, number]> = [
  [-159.8, -171.2],
  [-216.1, -222.9],
];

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
  const zc = I15.tropZ;
  const deckN = zc - TROP.halfW - 0.4;
  const deckS = zc + TROP.halfW + 0.4;
  for (const side of [1, -1]) {
    // side +1 = the east wall (body east of the face), -1 = the west wall
    const faceX = side > 0 ? CUT.eastX : CUT.westX;
    const path = cutPath(faceX, 2);
    const [l0, l1] = side > 0 ? [-1.0, 0] : [0, 1.0];
    for (const g of sweepBox(path, l0, l1, -0.6, (q) => -q.p.y)) mg.add(g, wall, true);
    for (const g of sweepBox(path, l0 - (side > 0 ? 0.15 : 0), l1 + (side > 0 ? 0 : 0.15), (q) => -q.p.y, (q) => -q.p.y + 0.35)) mg.add(g, coping, true);
    // Pilasters on the trench face, and the fence on top (broken for the Tropicana deck).
    for (let z = CUT.zA + 6; z < CUT.zD - 4; z += 8) {
      const h = 0.35 - cutY(z);
      if (h < 0.9 || Math.abs(z - zc) < TROP.halfW + 1) continue;
      mg.box(rib, faceX + (side > 0 ? -0.17 : 0.17), cutY(z) + h / 2, z, 0.34, h, 0.55, 0, true);
    }
    for (const [z0, z1] of [
      [CUT.zA + 4, deckN],
      [deckS, CUT.zD - 4],
    ]) {
      mg.box(fenceMat, faceX + (side > 0 ? -0.1 : 0.1), 1.28, (z0 + z1) / 2, 0.06, 0.07, z1 - z0);
      mg.box(fenceMat, faceX + (side > 0 ? -0.1 : 0.1), 0.78, (z0 + z1) / 2, 0.04, 0.04, z1 - z0);
      for (let z = z0; z <= z1; z += 3) mg.box(fenceMat, faceX + (side > 0 ? -0.1 : 0.1), 0.82, z, 0.07, 1.0, 0.07);
      // Nothing walks or drives into the trench: a solid collider along the rim.
      const [c0, c1] = side > 0 ? [CUT.eastX - 0.6, CUT.eastX + 1.0] : [CUT.westX - 1.0, CUT.westX + 0.6];
      b.collider(c0, c1, z0 - 4, z1 + 4, -CUT.depth, 3.0, true);
    }
  }
}

/** Tropicana Ave: one flat street from the Strip to Dean Martin; over the trench it is a plain deck with parapets. */
function buildTropicana(b: WorldBuilder, mg: Merger): void {
  const zc = I15.tropZ;
  const { halfW, eEnd, wEnd, deckE, deckW } = TROP;
  const roadHalf = halfW - 2.2;
  const concrete = sweptMat(0xb3ada2, 0.88);
  const fascia = sweptMat(0xc9c3b6, 0.82);
  const walkMat = sweptMat(0xbdb6a8, 0.86);
  const railMat = sweptMat(0x59606a, 0.45, 0.7);

  // One continuous road surface, a hair above Frank Sinatra's and Joey Bishop's so the crossings are clean.
  const road = new THREE.Mesh(deckTop(streetPath(eEnd, wEnd, zc), roadHalf, 0.062), roadStripMat(6, eEnd - wEnd, true));
  road.receiveShadow = true;
  b.add(road);

  // Sidewalks with a curb, cut where the two side streets cross.
  const walkRuns: Array<[number, number]> = [
    [eEnd, CROSS_GAPS[0][0]],
    [CROSS_GAPS[0][1], CROSS_GAPS[1][0]],
    [CROSS_GAPS[1][1], wEnd],
  ];
  for (const [x0, x1] of walkRuns) {
    const p = streetPath(x0, x1, zc);
    for (const s of [-1, 1]) {
      const a = s * roadHalf;
      const c = s * halfW;
      for (const g of sweepBox(p, Math.min(a, c), Math.max(a, c), 0, 0.17)) mg.add(g, walkMat);
    }
  }

  // The deck over the trench: a slab with its underside showing, parapets with a steel rail, one pier line in the median.
  const dp = streetPath(deckE, deckW, zc);
  for (const g of sweepBox(dp, -halfW, halfW, -1.2, 0, { top: false, bottom: true })) mg.add(g, concrete, true);
  for (const s of [-1, 1]) {
    const p0 = s * (halfW - 0.32);
    const p1 = s * halfW;
    for (const g of sweepBox(dp, Math.min(p0, p1), Math.max(p0, p1), -1.2, 1.0)) mg.add(g, fascia, true);
    for (const g of sweepBox(dp, Math.min(p0, p1) + 0.08, Math.max(p0, p1) - 0.08, 1.0, 1.1)) mg.add(g, railMat);
    b.collider(deckW, deckE, zc + s * halfW - 0.2, zc + s * halfW + 0.2, 0, 1.15, true);
  }
  for (const pz of [zc - 5.2, zc + 5.2]) mg.beam(concrete, v3(I15.medianX, -CUT.depth, pz), v3(I15.medianX, -1.1, pz), 0.62, 12, 0.62, true);
  mg.box(concrete, I15.medianX, -1.65, zc, 1.8, 0.9, 2 * halfW - 1.4, 0, true);

  // Lamp posts along the deck and the approaches.
  const pole = mat(0x565a62, 0.45, 0.72);
  const bulb = basic(0xffe09c);
  for (const x of [-124, -146, -178, -208, -228]) {
    if (CROSS_GAPS.some(([a, c]) => x < a + 1.5 && x > c - 1.5)) continue;
    const pz = zc - halfW + 0.16;
    mg.beam(pole, v3(x, 0.17, pz), v3(x, 7.6, pz), 0.09, 6, 0.06);
    mg.beam(pole, v3(x, 7.4, pz), v3(x, 7.8, pz + 2.0), 0.05, 5, 0.035);
    mg.box(pole, x, 7.82, pz + 2.0, 0.5, 0.12, 0.28);
    mg.box(bulb, x, 7.72, pz + 2.0, 0.36, 0.05, 0.18);
  }

  b.zone('Tropicana Ave (I-15)', wEnd, eEnd, zc - halfW, zc + halfW);
  b.feature({ kind: 'road', x: (eEnd + wEnd) / 2, z: zc, w: eEnd - wEnd, d: 2 * halfW, color: '#45444c', label: 'Tropicana Ave' });
}

function buildOverpassesAndRamps(b: WorldBuilder, mg: Merger): void {
  // 1. Tropicana Ave: flat, at street level, over the I-15 trench.
  buildTropicana(b, mg);

  // 3. Flamingo Rd loop on/off ramps on the west side of I-15 (z = 12..72)
  const emitRampSlab = (ax: number, az: number, bx: number, bz: number, w: number) => {
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(bx - ax, bz - az);
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, len), roadStripMat(2, len, false));
    me.rotation.order = 'YXZ';
    me.rotation.y = yaw;
    me.rotation.x = -Math.PI / 2;
    me.position.set((ax + bx) / 2, L1 + 0.008, (az + bz) / 2);
    me.receiveShadow = true;
    b.add(me);
  };
  emitRampSlab(-212, 65, -228, 12, 6.4);
  emitRampSlab(-226, 22, -211, -18, 5.8);

  // 4. Harmon Ave bridge (z = 221) over Frank Sinatra Dr, I-15 and Dean Martin Dr.
  buildBridge(b, mg, I15.harmonZ, 13.5, 4, HARMON_SPAN, 'Harmon Ave Bridge (I-15)');
  // 5. Flamingo Rd bridge (z = 0) over Frank Sinatra Dr and I-15 to Dean Martin Dr.
  buildBridge(b, mg, I15.flamingoZ, 19.5, 6, FLAMINGO_SPAN, 'Flamingo Rd Bridge (I-15)');
}

// ================================================================ Overhead Green Freeway Gantries

function buildOverheadSigns(b: WorldBuilder, mg: Merger): void {
  // NB approaching Tropicana (facing south commuters heading north)
  freewayGantrySign(b, mg, I15.medianX, I15.eastWallX, CUT.zD + 16, true, [
    { x: I15.nbX - 3.6, w: 7.4, lines: ['NORTH  LAS VEGAS BLVD', 'FLAMINGO • HARMON'], shield: 'I-15', arrow: 'down' },
    { x: I15.nbX + 4.4, w: 6.4, lines: ['EXIT 37', 'TROPICANA AVE', 'T-MOBILE ARENA'], arrow: 'right' },
  ]);
  // SB approaching Tropicana (facing north commuters heading south toward Stadium / LA)
  freewayGantrySign(b, mg, I15.westWallX, I15.medianX, CUT.zA - 14, false, [
    { x: I15.sbX + 3.4, w: 7.2, lines: ['SOUTH  LOS ANGELES', 'RUSSELL RD • AIRPORT'], shield: 'I-15', arrow: 'down' },
    { x: I15.sbX - 4.2, w: 6.6, lines: ['EXIT 37  TROPICANA AVE', 'LAS VEGAS STRIP • DEAN MARTIN DR'], arrow: 'left' },
  ]);
  // Harmon gantry facing north (SB) & south (NB)
  freewayGantrySign(b, mg, I15.medianX, I15.eastWallX, 268, true, [
    { x: I15.nbX, w: 9.0, lines: ['EXIT 38  FLAMINGO RD', 'CAESARS PALACE • BELLAGIO • RIO'], arrow: 'down' },
  ]);
  // Flamingo gantry SB approaching Flamingo
  freewayGantrySign(b, mg, I15.westWallX, I15.medianX, -58, false, [
    { x: I15.sbX, w: 9.2, lines: ['EXIT 38  FLAMINGO RD', 'THE STRIP • RIO • PALMS'], arrow: 'down' },
  ]);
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
    // Tropicana Bridge East/West flow (-290 .. -112)
    { axis: 'x', lanePos: I15.tropZ + 4.4, min: -290, max: -112, dir: 1, count: 6, speed: 13.5 },
    { axis: 'x', lanePos: I15.tropZ - 4.4, min: -290, max: -112, dir: -1, count: 6, speed: 13.5 },
    // Harmon Bridge flow (-290 .. -146)
    { axis: 'x', lanePos: I15.harmonZ + 2.5, min: -288, max: -146, dir: 1, count: 4, speed: 11.5, yAt: harmonY },
    { axis: 'x', lanePos: I15.harmonZ - 2.5, min: -288, max: -146, dir: -1, count: 4, speed: 11.5, yAt: harmonY },
    // Flamingo Bridge flow (-290 .. -146)
    { axis: 'x', lanePos: I15.flamingoZ + 4.0, min: -290, max: -146, dir: 1, count: 5, speed: 13, yAt: flamingoY },
    { axis: 'x', lanePos: I15.flamingoZ - 4.0, min: -290, max: -146, dir: -1, count: 5, speed: 13, yAt: flamingoY },
  ];

  // Tight cull radius around I-15 core (Flamingo -> Tropicana -> Allegiant corridor)
  buildInstancedTraffic(b, lanes, [-195, 220], 360);
}
