// The Strip's trains on the true-size map: the way they run on, the stations, and the trains, for every line in src/realMap/railLines.ts. A district for each
// stretch of the way and each platform, loaded near it; and one for a line's trains, wherever Lou is along it. He rides on the roof, as he does on the
// Deuce's upper deck, gets off at any station with its doors open, and can take the controls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Train } from '../realMap/rail.ts';
import { CAR, FLOOR_UP, HALL, PLATFORM, PLATFORM_HALF, RAIL_LINES, SCREEN, columns, lift, onward, stationId } from '../realMap/railLines.ts';
import type { Call, Column, RailLine, RailTrack } from '../realMap/railLines.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { viewer } from '../world/builder';
import { Merger } from '../world/southKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { along, boxOf, truss } from './railKit.ts';
import { adopt } from './s1Welcome.ts';

/** How near a stretch of the way, a platform and the trains are there, and how far off they go again (metres). */
const WAY = { loadM: 380, keepM: 440 };
const STATION = { loadM: 200, keepM: 250 };
const TRAINS = { loadM: 420, keepM: 480 };
const WAY_M = 210;

const DOOR = 0.85; // half a doorway
const DOOR_H = 2.15;
const ROOF_UP = 3.05; // a train's roof, over the running surface
const CANOPY = 3.7; // a station's roof, over its floor
/** The way down from a platform, metres over the ground. */
const stepM = (line: RailLine, c: Call): number => (typeof c.stairs === 'object' ? c.stairs.long : undefined) ?? line.stairs;
/** The middles of the cars, metres from the train's middle. */
const carsOf = ({ cars: { count, long, gap } }: RailLine): number[] => Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * (long + gap));
/** A monorail's beam: half its width, and its depth. */
const BEAM = { half: 0.33, deep: 1.3 } as const;

const std = (b: DistrictBuilder, o: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial(o));

// ---------------------------------------------------------------- the way

function* way(b: DistrictBuilder, line: RailLine, stretch: number, posts: readonly Column[]): Generator<string, void, void> {
  const steel = std(b, { color: 0xd9dcdd, roughness: 0.55, metalness: 0.25 });
  const concrete = std(b, { color: 0xc9c5bb, roughness: 0.85 });
  const { x: ox, z: oz } = b.frame;
  const mg = new Merger();
  for (const { track } of line.tracks) {
    const n = stretches(line);
    const [from, to] = [(track.length * stretch) / n, (track.length * (stretch + 1)) / n];
    if (line.way === 'truss') mg.add(truss(track, from, to, line.height, ox, oz), steel, true);
    else mg.add(along(track, from, to, boxOf(-BEAM.half, BEAM.half, line.height - BEAM.deep, line.height), ox, oz, 4, (x, z) => lift(line, x, z)), concrete, true);
  }
  yield 'the way';
  for (const c of posts) {
    const under = line.height - (line.way === 'truss' ? 1 : BEAM.deep) + lift(line, c.x, c.z);
    const yaw = Math.atan2(c.ux, c.uz);
    mg.at(concrete, new THREE.CylinderGeometry(0.52, 0.52, under - 0.6, 12), c.x - ox, (under - 0.6) / 2, c.z - oz, 0, true);
    // the head: a beam across, thinner toward its ends
    const head = new THREE.BoxGeometry(1.1, 0.7, c.reach * 2, 1, 1, 2);
    const p = head.getAttribute('position');
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0 && Math.abs(p.getZ(i)) > 0.1) p.setY(i, -0.05);
    head.computeVertexNormals();
    mg.at(concrete, head, c.x - ox, under - 0.35, c.z - oz, yaw, true);
    b.collider(c.x - ox - 0.52, c.x - ox + 0.52, c.z - oz - 0.52, c.z - oz + 0.52, 0, under, true);
  }
  adopt(b, mg.flush(b));
  yield 'the columns';
}

const stretches = (line: RailLine): number => Math.max(1, Math.round(line.tracks[0].track.length / WAY_M));

/** What a train is called: 'Local', or 'Red Train' on the monorail. */
const calledOf = (line: RailLine, t: RailTrack): string => (line.ride === 'monorail' ? `${t.name} Train` : t.name);

// ---------------------------------------------------------------- a platform

function boardTexture(b: DistrictBuilder, big: string, small: string): THREE.Texture {
  const canvas = b.res.canvas(1024, 160);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#0c2233';
  g.fillRect(0, 0, 1024, 160);
  g.fillStyle = '#5fd4f2';
  g.fillRect(0, 148, 1024, 12);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  g.font = 'bold 76px Arial, sans-serif';
  g.fillText(big, 512, 54, 980);
  g.fillStyle = '#bfeaf7';
  g.font = '600 38px Arial, sans-serif';
  g.fillText(small, 512, 116, 980);
  const t = b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Where a platform's stairs start, at its floor, and which way they run down. */
export function stairsOf(t: RailTrack, i: number): { x: number; z: number; ux: number; uz: number } {
  const c = t.calls[i];
  if (typeof c.stairs === 'object') {
    const { landing: [lx, lz], down: [ux, uz] } = c.stairs;
    return { x: lx + ux * LANDING, z: lz + uz * LANDING, ux, uz };
  }
  const end = c.s + c.stairs * PLATFORM_HALF;
  const [x, z] = t.track.beside(end, c.side * STAIR_AT);
  const p = t.track.at(end);
  return { x, z, ux: p.ux * c.stairs, uz: p.uz * c.stairs };
}
const STAIR_AT = 3.2;
const STAIR_W = 2.6;
/** Half a landing. */
const LANDING = 1.55;

function* platform(b: DistrictBuilder, line: RailLine, t: RailTrack, i: number): Generator<string, void, void> {
  const { track } = t;
  const call = t.calls[i];
  const { side } = call;
  const floor = line.height + FLOOR_UP;
  const { x: ox, z: oz } = b.frame;
  const [s0, s1] = [call.s - PLATFORM_HALF, call.s + PLATFORM_HALF];
  const concrete = std(b, { color: 0xc9c5bb, roughness: 0.85 });
  const paving = std(b, { color: 0x8f8a80, roughness: 0.9 });
  const yellow = std(b, { color: 0xe6b422, roughness: 0.7 });
  const dark = std(b, { color: 0x2c3238, roughness: 0.5, metalness: 0.4 });
  const roof = std(b, { color: 0xdfe2e4, roughness: 0.5, metalness: 0.2 });
  const glass = std(b, { color: 0xa9cbd8, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.28 });
  const lamp = b.nightGlow(std(b, { color: 0xffffff, emissive: 0xfff1d6, emissiveIntensity: 0.3 }), 0.3, 1.4);
  const { look, wall } = line.stations[call.station];
  const stucco = std(b, { color: { castle: 0xe8e1cf, stone: 0xb9a888, stucco: 0xdccfac }[look], roughness: 0.9 });
  /** The part of it that stands in the open. */
  const [o0, o1] = !call.inside ? [s0, s1] : call.inside[0] < s0 ? [Math.max(s0, call.inside[1]), s1] : [s0, Math.min(s1, call.inside[0])];
  const outside = (s: number): boolean => s > o0 - 0.5 && s < o1 + 0.5;
  const mg = new Merger();
  const run = (m: THREE.Material, from: number, to: number, a: number, c: number, y0: number, y1: number, cast = false): void =>
    mg.add(along(track, from, to, boxOf(side * a, side * c, y0, y1), ox, oz), m, cast);
  const solid = (x: number, z: number, r: number, y0: number, y1: number, wall: boolean): void => void b.collider(x - ox - r, x - ox + r, z - oz - r, z - oz + r, y0, y1, wall);

  // the slab and what Lou stands on
  run(concrete, s0, s1, PLATFORM.from, PLATFORM.to, floor - 0.42, floor - 0.02, true);
  run(paving, s0 + 0.02, s1 - 0.02, PLATFORM.from + 0.45, PLATFORM.to - 0.02, floor - 0.03, floor);
  run(yellow, s0 + 0.02, s1 - 0.02, PLATFORM.from + 0.02, PLATFORM.from + 0.45, floor - 0.03, floor);
  for (let s = s0 + 0.4; s < s1; s += 0.8) for (const a of [2.24, 3, 3.75, 4.3]) {
    const [x, z] = track.beside(s, side * a);
    solid(x, z, 0.6, floor - 0.42, floor, false);
  }
  // on columns at the back, and their footings
  for (const d of [-12, 0, 12]) {
    if (!outside(call.s + d)) continue;
    const [x, z] = track.beside(call.s + d, side * (PLATFORM.to - 0.7));
    mg.at(concrete, new THREE.CylinderGeometry(0.42, 0.42, floor - 0.42, 12), x - ox, (floor - 0.42) / 2, z - oz, 0, true);
    solid(x, z, 0.42, 0, floor - 0.42, true);
  }
  yield 'the platform';

  // the screens along the track, with a doorway at each car's door (the leaves move with the trains)
  const doors = carsOf(line).map((c) => call.s + c);
  const edges = [s0, ...doors.flatMap((d) => [d - DOOR, d + DOOR]), s1];
  for (let k = 0; k < edges.length; k += 2) {
    run(wall ? stucco : glass, edges[k], edges[k + 1], SCREEN - (wall ? 0.08 : 0.03), SCREEN + (wall ? 0.08 : 0.03), floor, floor + DOOR_H);
    for (const s of [edges[k], edges[k + 1]]) run(dark, s - 0.05, s + 0.05, SCREEN - 0.06, SCREEN + 0.06, floor, floor + DOOR_H);
  }
  run(dark, s0, s1, SCREEN - 0.09, SCREEN + 0.09, floor + DOOR_H, floor + DOOR_H + 0.3);
  if (wall) {
    // the wall the trains stop along, from the ground up over the doors
    run(stucco, s0, s1, SCREEN - 0.08, SCREEN + 0.08, floor + DOOR_H + 0.3, floor + CANOPY + 0.5);
    run(stucco, s0 - 0.15, s1 + 0.15, SCREEN - 0.2, SCREEN + 0.2, floor + CANOPY + 0.5, floor + CANOPY + 0.72, true);
    run(stucco, s0, s1, PLATFORM.from + 0.1, PLATFORM.from + 0.5, 0, floor - 0.42, true);
    run(stucco, s0, s1, PLATFORM.from, PLATFORM.from + 0.6, floor - 0.8, floor - 0.42);
    for (let s = s0 + 0.4; s < s1; s += 0.8) solid(...track.beside(s, side * (PLATFORM.from + 0.35)), 0.4, 0, floor - 0.42, true);
    if (look === 'castle') for (let s = s0 + 0.4; s < s1 - 0.4; s += 1.6) run(stucco, s, s + 0.8, SCREEN - 0.15, SCREEN + 0.15, floor + CANOPY + 0.72, floor + CANOPY + 1.4);
  }
  // the back and both ends: glass over a kick plate, a rail along the top, open where the stairs come up
  const back = PLATFORM.to - 0.08;
  const st = stairsOf(t, i);
  const land = typeof call.stairs === 'object' ? call.stairs : null;
  /** Whether a place is on the landing, `by` metres in from its edge. */
  const onLanding = (x: number, z: number, by = 0): boolean => {
    if (!land) return false;
    const [dx, dz] = [x - land.landing[0], z - land.landing[1]];
    return Math.max(Math.abs(dx * st.ux + dz * st.uz), Math.abs(dz * st.ux - dx * st.uz)) < LANDING - by;
  };
  const onStairs = (x: number, z: number): boolean => {
    const [dx, dz] = [x - st.x, z - st.z];
    const m = dx * st.ux + dz * st.uz;
    return m > -0.4 && m < 1 && Math.abs(dz * st.ux - dx * st.uz) < STAIR_W / 2;
  };
  const onPlatform = (x: number, z: number): boolean => {
    const n = track.nearest(x, z);
    const p = track.at(n.s);
    const a = ((p.ux * (z - p.z) - p.uz * (x - p.x)) > 0 ? 1 : -1) * side * n.d;
    return a > SCREEN && a < back && Math.abs(n.s - call.s) < PLATFORM_HALF - 0.1;
  };
  /** A glass wall from (ax, az) to (cx, cz), left open where `gap` says so. */
  const guard = (ax: number, az: number, cx: number, cz: number, gap: (x: number, z: number) => boolean): void => {
    const len = Math.hypot(cx - ax, cz - az);
    const n = Math.max(1, Math.round(len / 0.3));
    const yawTo = Math.atan2(cx - ax, cz - az);
    let from = -1;
    for (let k = 0; k <= n; k++) {
      const [f0, f1] = [k / n, (k + 1) / n];
      const shut = k < n && !gap(ax + (cx - ax) * (f0 + f1) * 0.5, az + (cz - az) * (f0 + f1) * 0.5);
      if (shut) {
        if (from < 0) from = f0;
        solid(ax + (cx - ax) * (f0 + f1) * 0.5, az + (cz - az) * (f0 + f1) * 0.5, 0.17, floor, floor + 2.2, true);
      } else if (from >= 0) {
        const mid = (from + f0) / 2;
        const [x, z, l] = [ax + (cx - ax) * mid - ox, az + (cz - az) * mid - oz, len * (f0 - from)];
        mg.box(concrete, x, floor + 0.12, z, 0.12, 0.24, l, yawTo);
        mg.box(glass, x, floor + 1.02, z, 0.04, 1.56, l, yawTo);
        mg.box(dark, x, floor + 1.84, z, 0.1, 0.08, l, yawTo);
        from = -1;
      }
    }
  };
  const gap = (x: number, z: number): boolean => onLanding(x, z, 0.1) || (!land && onStairs(x, z));
  for (let k = 0; k < 12; k++) {
    const [a, c] = [s0 + ((s1 - s0) * k) / 12, s0 + ((s1 - s0) * (k + 1)) / 12];
    guard(...track.beside(a, side * back), ...track.beside(c, side * back), gap);
  }
  for (const s of [s0 + 0.08, s1 - 0.08]) guard(...track.beside(s, side * SCREEN), ...track.beside(s, side * back), gap);
  // solid up to the roof, not only over the doors: the camera stays on the platform with him, or it looks at the train's far side
  for (let s = s0; s <= s1 + 0.01; s += 0.36) solid(...track.beside(s, side * SCREEN), 0.2, floor, floor + CANOPY, true);
  if (land) {
    const [lx, lz] = land.landing;
    const turn = Math.atan2(st.ux, st.uz);
    mg.box(concrete, lx - ox, floor - 0.225, lz - oz, LANDING * 2, 0.41, LANDING * 2, turn, true);
    mg.box(paving, lx - ox, floor - 0.018, lz - oz, LANDING * 2 - 0.1, 0.03, LANDING * 2 - 0.1, turn);
    const corner = (p: number, q: number): [number, number] => [lx + st.ux * p * LANDING - st.uz * q * LANDING, lz + st.uz * p * LANDING + st.ux * q * LANDING];
    for (const p of [-0.66, 0, 0.66]) for (const q of [-0.66, 0, 0.66]) solid(...corner(p, q), 0.56, floor - 0.42, floor, false);
    for (const [a, c] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]] as const) guard(...corner(a[0] * 0.97, a[1] * 0.97), ...corner(c[0] * 0.97, c[1] * 0.97), (x, z) => onPlatform(x, z) || onStairs(x, z));
  }
  yield 'its screens';

  // the roof on posts along the back, a line of light under it
  if (call.inside) lining(mg, stucco, dark, line, t, i, ox, oz, onLanding, look === 'castle');
  run(roof, o0 - 0.6, o1 + 0.6, wall ? SCREEN : 1.15, PLATFORM.to + 0.5, floor + CANOPY, floor + CANOPY + 0.16, true);
  run(dark, o0 - 0.6, o1 + 0.6, PLATFORM.to + 0.42, PLATFORM.to + 0.5, floor + CANOPY - 0.24, floor + CANOPY);
  run(lamp, s0 + 1, s1 - 1, 2.9, 3.1, floor + CANOPY - 0.06, floor + CANOPY - 0.01);
  for (let k = 0; k <= 4; k++) {
    const s = o0 + 0.4 + ((o1 - o0 - 0.8) * k) / 4;
    run(dark, s - 0.09, s + 0.09, back - 0.24, back - 0.08, floor, floor + CANOPY);
    run(dark, s - 0.07, s + 0.07, wall ? SCREEN : 1.2, back, floor + CANOPY - 0.18, floor + CANOPY);
  }
  const at = track.beside(call.s, side * 3);
  b.light(0xfff1d6, 14, 22, at[0] - ox, floor + 3.2, at[1] - oz, 0);

  // its name along the roof's edge toward the street and over the platform, and where the trains go at the foot of the stairs
  const here = line.stations[call.station].name;
  const [first, last] = [t.calls[0], t.calls[t.calls.length - 1]].map((c) => line.stations[c.station].name);
  const others = t.calls.filter((c) => c !== call).map((c) => line.stations[c.station].name).join(' and ');
  const board = std(b, { map: boardTexture(b, `${here.toUpperCase()} STATION`, line.tag), roughness: 0.6 });
  board.emissiveMap = board.map;
  board.emissive.set(0xffffff);
  b.nightGlow(board, 0.05, 0.6);
  const way1 = std(b, { map: boardTexture(b, (t.calls.length > 3 ? `${calledOf(line, t)}: ${first} to ${last}` : `${calledOf(line, t)} to ${others}`).toUpperCase(), `${line.tag} • STAIRS UP`), roughness: 0.6 });
  way1.emissiveMap = way1.map;
  way1.emissive.set(0xffffff);
  b.nightGlow(way1, 0.05, 0.6);
  const plate = (m: THREE.Material, x: number, y: number, z: number, nx: number, nz: number, w: number, h: number): void => {
    const g = new THREE.PlaneGeometry(w, h).rotateY(Math.atan2(nx, nz));
    mg.at(m, g, x - ox, y, z - oz);
  };
  {
    const mid = (o0 + o1) / 2;
    const p = track.at(mid);
    const [nx, nz] = [-p.uz * side, p.ux * side]; // away from the track
    const [x, z] = track.beside(mid, side * (PLATFORM.to + 0.95));
    mg.box(dark, x - nx * 0.06 - ox, floor + CANOPY - 0.12, z - nz * 0.06 - oz, 8.2, 1.4, 0.1, Math.atan2(nx, nz));
    plate(board, x, floor + CANOPY - 0.12, z, nx, nz, 8, 1.25);
    // the same, small, over the platform, read from both ways along it
    for (const d of [-9, 9]) for (const f of [-1, 1]) {
      const q = track.at(call.s + d);
      const [qx, qz] = track.beside(call.s + d, side * 3.1);
      plate(board, qx + q.ux * f * 0.03, floor + 2.95, qz + q.uz * f * 0.03, q.ux * f, q.uz * f, 2.6, 0.41);
    }
  }
  yield 'its roof and signs';

  // the stairs down to the street
  const STEP_M = stepM(line, call);
  const steps = Math.max(36, Math.round(floor / 0.2));
  const yaw = Math.atan2(st.ux, st.uz);
  const rise = floor / steps;
  for (let k = 0; k < steps; k++) {
    const m = (STEP_M * (k + 0.5)) / steps;
    const top = floor - rise * k - rise;
    const [x, z] = [st.x + st.ux * m, st.z + st.uz * m];
    if (top < 0.02) continue;
    mg.box(concrete, x - ox, top - 0.09, z - oz, STAIR_W, 0.18, STEP_M / steps + 0.04, yaw);
    for (const q of [-0.8, 0, 0.8]) solid(x - st.uz * q, z + st.ux * q, 0.46, Math.max(0, top - 0.3), top, false);
  }
  const slope = Math.hypot(STEP_M, floor);
  const slanted = (m: THREE.Material, q: number, up: number, w: number, h: number): void => {
    const g = new THREE.BoxGeometry(w, h, slope).rotateX(Math.atan2(floor, STEP_M)).rotateY(yaw);
    mg.at(m, g, st.x + (st.ux * STEP_M) / 2 - st.uz * q - ox, floor / 2 + up, st.z + (st.uz * STEP_M) / 2 + st.ux * q - oz);
  };
  slanted(concrete, 0, -0.36, STAIR_W, 0.3);
  for (const q of [-STAIR_W / 2, STAIR_W / 2]) {
    slanted(glass, q, 0.55, 0.04, 0.8);
    slanted(dark, q, 1.0, 0.09, 0.07);
    const rails = Math.round(STEP_M / 0.39);
    for (let k = 1; k < rails; k++) {
      const m = (STEP_M * k) / rails;
      const y = floor * (1 - k / rails);
      solid(st.x + st.ux * m - st.uz * q, st.z + st.uz * m + st.ux * q, 0.1, Math.max(0, y - 0.3), y + 0.95, true);
    }
  }
  // the board at the foot, beside the way up
  const foot = STEP_M + 0.5;
  if (!land?.long) { // (no room for it beside the short ones)
    // clear of the columns; between a monorail's two stairs, where both are at this end, the second train's board goes over the first one's
    const beside = (line.way === 'beam' ? 3.2 : STAIR_W / 2 + 1.5) * (land ? -1 : side * (call.stairs as number));
    const other = line.tracks.find((o) => o !== t);
    const up = other === line.tracks[0] && line.way === 'beam' && other.calls.some((c) => c.station === call.station && c.stairs === call.stairs) ? 0.7 : 0;
    const [fx, fz] = [st.x + st.ux * foot - st.uz * beside, st.z + st.uz * foot + st.ux * beside];
    for (const q of [-1.2, 1.2]) mg.box(dark, fx - st.uz * q - ox, 1.25 + up / 2, fz + st.ux * q - oz, 0.09, 2.5 + up, 0.09, yaw);
    mg.box(dark, fx - ox, 2.1 + up, fz - oz, 2.6, 0.62, 0.08, yaw);
    for (const f of [-1, 1]) plate(way1, fx + st.ux * f * 0.05, 2.1 + up, fz + st.uz * f * 0.05, st.ux * f, st.uz * f, 2.5, 0.39);
    solid(fx, fz, 0.16, 0, 2.4, true);
  }

  adopt(b, mg.flush(b));
  const [px, pz] = track.beside(call.s + 15 * (call.stairs === 1 ? -1 : 1), side * 4);
  if (i === t.calls.length - 1) b.pickup(px - ox, floor + 0.45, pz - oz, 2, line.pack, false);
  const [cx, cz] = track.beside(call.s, side * 3);
  b.zone(line.stations[call.station].zone, cx - ox - 15, cx - ox + 15, cz - oz - 19, cz - oz + 19);
  b.staticMarkers.push({ x: cx, z: cz, color: '#9fe8ff', glyph: line.glyph, size: 2.4 });
  yield 'the way up';
}

/** A station inside somebody's building: its walls, its ceiling, what is under the track, and a frame round the mouth the trains come in by. */
function lining(mg: Merger, wall: THREE.Material, dark: THREE.Material, line: RailLine, t: RailTrack, i: number, ox: number, oz: number, open: (x: number, z: number) => boolean, castle: boolean): void {
  const { track } = t;
  const { side, inside } = t.calls[i];
  const [from, to] = inside!;
  const mouth = from < 0 ? to : from;
  const [y0, y1] = [line.height - HALL.down, line.height + HALL.up];
  /** A box from `a` to `c` across, with the middle of its length at `s`. */
  const piece = (m: THREE.Material, s: number, long: number, a: number, c: number, lo: number, hi: number): void => {
    const [p, q] = [onward(track, s - 0.1, 0), onward(track, s + 0.1, 0)];
    const [x, z] = onward(track, s, (side * (a + c)) / 2);
    mg.box(m, x - ox, (lo + hi) / 2, z - oz, c - a, hi - lo, long, Math.atan2(q[0] - p[0], q[1] - p[1]));
  };
  const n = Math.ceil((to - from) / 1.5);
  const step = (to - from) / n;
  for (let k = 0; k < n; k++) {
    const s = from + step * (k + 0.5);
    const long = step + 0.12;
    piece(wall, s, long, -HALL.off, -HALL.off + 0.25, y0, y1);
    if (!open(...onward(track, s, side * HALL.over))) piece(wall, s, long, HALL.over - 0.2, HALL.over, y0, y1);
    piece(wall, s, long, -HALL.off, HALL.over, y1 - 0.12, y1);
    piece(dark, s, long, -HALL.off + 0.2, PLATFORM.from + 0.2, y0, y0 + 0.08);
    if (castle && k % 2 === 0) for (const a of [-HALL.off, HALL.over - 0.3]) piece(wall, s, 0.8, a, a + 0.3, y1, y1 + 0.75);
  }
  const deadEnd = from < 0 ? from : to;
  piece(wall, deadEnd + (from < 0 ? 0.12 : -0.12), 0.25, -HALL.off, HALL.over, y0, y1);
  const m = mouth + (from < 0 ? 0.1 : -0.1);
  piece(wall, m, 1.1, -HALL.off - 0.65, -HALL.off + 0.3, y0 - 0.4, y1 + 0.5);
  piece(wall, m, 1.1, HALL.over - 0.15, HALL.over + 0.7, y0 - 0.4, y1 + 0.5);
  piece(wall, m, 1.1, -HALL.off - 0.65, HALL.over + 0.7, y1 - 0.15, y1 + 0.75);
  piece(wall, m, 1.1, -HALL.off - 0.65, HALL.over + 0.7, y0 - 0.5, y0 + 0.02);
}

// ---------------------------------------------------------------- the trains

type Profile = readonly (readonly [number, number])[];
/** A car's cross-section from the skirt up, right half: metres out, metres over the running surface. A monorail's reaches down past the sides of its beam. */
const SHELL: Record<RailLine['way'], Profile> = {
  truss: [[1.05, 0.12], [CAR.half, 0.42], [CAR.half, 2.35], [1.12, 2.82], [0.8, ROOF_UP]],
  beam: [[1.02, -0.95], [1.18, -0.7], [CAR.half, 0.1], [CAR.half, 2.3], [1.16, 2.68], [0.94, 2.93], [0.6, ROOF_UP]],
};
const ring = (shell: Profile, scale = 1, drop = 0): [number, number][] => {
  const half = shell.map(([x, y]) => [x * scale, y > 1 ? 1 + (y - 1) * (1 - drop) : y] as [number, number]);
  return [...half, ...half.map(([x, y]) => [-x, y] as [number, number]).reverse()];
};

/** The shell between two rings, one at each z, closed at the far end when `cap` says so. */
function hull(sections: { z: number; ring: [number, number][] }[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const tri = (...p: [number, number, number][]): void => void pos.push(...p.flat());
  for (let i = 0; i + 1 < sections.length; i++) {
    const [a, b] = [sections[i], sections[i + 1]];
    for (let j = 0; j < a.ring.length; j++) {
      const k = (j + 1) % a.ring.length;
      const q = (s: typeof a, n: number): [number, number, number] => [s.ring[n][0], s.ring[n][1], s.z];
      tri(q(a, j), q(a, k), q(b, k));
      tri(q(a, j), q(b, k), q(b, j));
    }
  }
  for (const [s, flip] of [[sections[0], true], [sections[sections.length - 1], false]] as const) {
    for (let j = 1; j + 1 < s.ring.length; j++) {
      const p = [0, j, j + 1].map((n) => [s.ring[n][0], s.ring[n][1], s.z] as [number, number, number]);
      if (flip) p.reverse();
      tri(...p);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const painted = (g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry => {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute('uv');
  const c = new THREE.Color(hex);
  const n = flat.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return flat;
};
const slab = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** A car: its shell (white, tinted car by car), its windows and its lit doorways, and the bellows behind it. */
function carParts({ way, cars, stripe }: RailLine): { shell: THREE.BufferGeometry; glow: THREE.BufferGeometry; trim: THREE.BufferGeometry } {
  const L = cars.long / 2;
  const side0 = ring(SHELL[way]);
  const shell = painted(hull([{ z: -L, ring: side0 }, { z: L, ring: side0 }]), 0xffffff);
  const glow: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [slab(way === 'truss' ? 1.9 : 1.1, 0.12, cars.long - 1.6, 0, ROOF_UP - 0.02, 0), slab(1.7, 2.3, cars.gap + 0.1, 0, 1.5, L + cars.gap / 2)];
  const lines: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    for (const s of [-1, 1]) glow.push(slab(0.02, 0.95, L - DOOR - 0.55, side * (CAR.half + 0.005), 1.72, s * (DOOR + 0.2 + (L - DOOR - 0.55) / 2)));
    glow.push(slab(0.02, DOOR_H - 0.12, DOOR * 2 - 0.06, side * (CAR.half + 0.005), FLOOR_UP + (DOOR_H - 0.12) / 2, 0)); // the lit car behind its doors
    lines.push(slab(0.03, way === 'truss' ? 0.1 : 0.22, cars.long, side * (CAR.half + 0.002), way === 'truss' ? 0.46 : 0.3, 0));
  }
  const all = (g: THREE.BufferGeometry[], hex: number): THREE.BufferGeometry => mergeGeometries(g.map((x) => painted(x, hex)), false)!;
  return { shell, glow: all(glow, 0xffffff), trim: mergeGeometries([all(trim, 0x23282d), all(lines, stripe)], false)! };
}

/** The nose at each end: the shell drawn in and down over 1.6 m, dark glass in front, two lamps. */
function nose({ way }: RailLine): THREE.BufferGeometry {
  const at = (z: number, scale: number, drop: number): { z: number; ring: [number, number][] } => ({ z, ring: ring(SHELL[way], scale, drop) });
  if (way === 'beam') {
    // a bullet: the white shell round it, the dark windscreen in the upper front, two lamps low down
    const front = [at(0, 1, 0), at(0.5, 0.985, 0.02), at(1.0, 0.93, 0.12), at(1.45, 0.83, 0.3), at(1.8, 0.68, 0.52), at(2.0, 0.5, 0.74)];
    const skin = painted(hull(front), 0xffffff);
    const p = skin.getAttribute('position');
    const c = skin.getAttribute('color');
    const glass = new THREE.Color(0x141c24);
    for (let i = 0; i < p.count; i += 3) {
      const [y, z] = [0, 1].map((k) => (k ? p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2) : p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3);
      if (y > 1.15 && z > 0.55) for (let k = 0; k < 3; k++) c.setXYZ(i + k, glass.r, glass.g, glass.b);
    }
    return mergeGeometries([skin, ...[-0.55, 0.55].map((x) => painted(slab(0.34, 0.12, 0.08, x, 0.62, 1.86), 0xfff4d6))], false)!;
  }
  const g = painted(hull([at(0, 1, 0), at(0.8, 0.95, 0.12), at(1.35, 0.82, 0.42), at(1.6, 0.7, 0.72)]), 0x18212a);
  const lamps = [-0.62, 0.62].map((x) => painted(slab(0.3, 0.14, 0.06, x, 0.75, 1.5), 0xfff4d6));
  return mergeGeometries([g, ...lamps], false)!;
}

function* trains(b: DistrictBuilder, line: RailLine): Generator<string, void, void> {
  const { x: ox, z: oz } = b.frame;
  const floor = line.height + FLOOR_UP;
  const roofY = line.height + ROOF_UP + 0.06;
  const run = line.tracks.map((t, i) => ({
    t,
    train: new Train(t.calls.map((c) => c.s), t.round, [PLATFORM_HALF + 1.2, t.track.length - PLATFORM_HALF - 1.2], i, 6 + i * 3, line.pace),
    open: 0,
    /** Where along the track it was drawn last: Lou at the controls moves it between two frames of this district. */
    drawn: NaN,
    ridden: false,
    /** Seconds more that the camera is turned to look along the train, from behind him: from the side, a station's roof hides him. */
    look: 0,
  }));
  const { paint: PAINT, cars: { count: COUNT, long: LONG } } = line;
  const CARS = carsOf(line);
  const many = run.length * COUNT;
  const parts = carParts(line);
  const paint = std(b, { vertexColors: true, roughness: 0.35, metalness: 0.25 });
  const inside = b.nightGlow(std(b, { color: 0x31424d, roughness: 0.15, metalness: 0.4, emissive: 0xffe6b8, emissiveIntensity: 0.12 }), 0.12, 0.9);
  const leafMat = std(b, { color: 0xaeb6bc, roughness: 0.3, metalness: 0.5 });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, n: number, cast = false): THREE.InstancedMesh => {
    const out = new THREE.InstancedMesh(b.res.geometry(g), m, n);
    out.userData.dynamic = true;
    out.frustumCulled = false;
    out.castShadow = cast;
    b.root.add(out);
    return out;
  };
  const shells = mesh(parts.shell, paint, many, true);
  const glows = mesh(parts.glow, inside, many);
  const trims = mesh(parts.trim, paint, many);
  const noses = mesh(nose(line), paint, run.length * 2);
  const c = new THREE.Color();
  for (let i = 0; i < many; i++) shells.setColorAt(i, c.setHex(PAINT[(line.way === 'beam' ? Math.floor(i / COUNT) : i + (i >= COUNT ? 2 : 0)) % PAINT.length]));
  if (line.way === 'beam') for (let i = 0; i < run.length * 2; i++) noses.setColorAt(i, c.setHex(PAINT[Math.floor(i / 2) % PAINT.length]));
  yield 'the trains';

  // the doors: two leaves to a doorway, on both sides of every car and in every platform's screens
  const leaf = mesh(new THREE.BoxGeometry(0.05, DOOR_H - 0.06, DOOR), leafMat, many * 4 + run.reduce((n, r) => n + r.t.calls.length * COUNT * 2, 0));
  yield 'their doors';

  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const turn = new THREE.Euler(0, 0, 0, 'YXZ');
  const put = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, yaw: number, pitch = 0): void => void m.setMatrixAt(i, m4.compose(pos.set(x - ox, y, z - oz), q4.setFromEuler(turn.set(pitch, yaw, 0)), one));
  /** The running surface at a place on a track, and how a car there leans back going up. */
  const surface = (p: { x: number; z: number; ux: number; uz: number }): [y: number, pitch: number] => {
    if (!line.hill) return [line.height, 0];
    const h = (d: number): number => lift(line, p.x + p.ux * d, p.z + p.uz * d);
    return [line.height + h(0), -Math.atan2(h(3) - h(-3), 6)];
  };
  /** A pair of leaves in the doorway at `s`, `side` metres off the track, slid `open` (0 to 1) apart. */
  const leaves = (n: number, r: (typeof run)[number], s: number, side: number, open: number): void => {
    const p = r.t.track.at(s);
    const yaw = Math.atan2(p.ux, p.uz);
    for (const d of [-1, 1]) {
      const by = d * (DOOR / 2 + open * DOOR * 0.94);
      put(leaf, n + (d > 0 ? 1 : 0), p.x - p.uz * side + p.ux * by, floor + lift(line, p.x, p.z) + DOOR_H / 2 - 0.02, p.z + p.ux * side + p.uz * by, yaw);
    }
  };
  const place = (k: number): void => {
    const r = run[k];
    r.drawn = r.train.s;
    const { track } = r.t;
    const at = r.train.open;
    const side = at >= 0 ? r.t.calls[at].side : 0;
    CARS.forEach((d, i) => {
      const s = r.train.s + d;
      const p = track.at(s);
      const yaw = Math.atan2(p.ux, p.uz);
      const [y, pitch] = surface(p);
      const n = k * COUNT + i;
      for (const m of i === COUNT - 1 ? [shells, glows] : [shells, glows, trims]) put(m, n, p.x, y, p.z, yaw, pitch);
      if (i === COUNT - 1) put(trims, n, p.x, y, p.z, yaw + Math.PI, -pitch); // the last car's bellows point back into the train
      for (const [j, w] of [-1, 1].entries()) leaves((n * 2 + j) * 2, r, s, w * (CAR.half + 0.04), w === side ? r.open : 0);
    });
    const end = CARS[COUNT - 1] + LONG / 2;
    for (const [j, w] of [-1, 1].entries()) {
      const p = track.at(r.train.s + w * end);
      const [y, pitch] = surface(p);
      put(noses, k * 2 + j, p.x, y, p.z, Math.atan2(p.ux * w, p.uz * w), pitch * w);
    }
    let n = many * 4 + run.slice(0, k).reduce((a, o) => a + o.t.calls.length * COUNT * 2, 0);
    r.t.calls.forEach((call, ci) => {
      for (const d of CARS) {
        leaves(n, r, call.s + d, call.side * SCREEN, ci === at ? r.open : 0);
        n += 2;
      }
    });
    for (const m of [shells, glows, trims, noses, leaf]) m.instanceMatrix.needsUpdate = true;
  };
  run.forEach((_, k) => place(k));

  // the boards over the platforms: when the next train is here
  const clocks = run.flatMap((r) => r.t.calls.map((call, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const map = b.res.texture(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    const m = b.res.material(new THREE.MeshBasicMaterial({ map }));
    const g = b.res.geometry(new THREE.PlaneGeometry(2.6, 0.49));
    const p = r.t.track.at(call.s);
    const [x, z] = r.t.track.beside(call.s, call.side * 3.1);
    for (const f of [-1, 1]) {
      const face = new THREE.Mesh(g, m);
      face.position.set(x + p.ux * f * 0.04 - ox, floor + 2.9, z + p.uz * f * 0.04 - oz);
      face.rotation.y = Math.atan2(p.ux * f, p.uz * f);
      b.root.add(face);
    }
    let shown = '';
    const show = (text: string, now: boolean): void => {
      if (text === shown) return;
      shown = text;
      const c2 = canvas.getContext('2d')!;
      c2.fillStyle = '#10161c';
      c2.fillRect(0, 0, 512, 96);
      c2.fillStyle = now ? '#7dffa0' : '#ffc24a';
      c2.font = 'bold 50px sans-serif';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.fillText(text, 256, 50, 490);
      map.needsUpdate = true;
    };
    show(`NEXT ${r.t.name.toUpperCase()} TRAIN`, false);
    return { r, i, show };
  }));
  /** How far from a platform the train is sent for, and how near to its boards Lou can read them. */
  const NEAR = 32;
  /** Which platform of a track he is at or walking up to, if any, and whether he stands on it. */
  const waiting = (r: (typeof run)[number]): [number, boolean] => {
    const { x, y, z } = viewer.cat;
    if (r.ridden || run.some((o) => o.ridden)) return [-1, false];
    const near = r.t.track.nearest(x, z);
    if (near.d > NEAR) return [-1, false];
    const i = r.t.calls.findIndex((call) => Math.abs(call.s - near.s) < PLATFORM_HALF + NEAR);
    return [i, i >= 0 && Math.abs(y - floor) < 1.2 && Math.abs(r.t.calls[i].s - near.s) < PLATFORM_HALF + 1 && near.d < PLATFORM.to + 1];
  };
  const FAR = 1300;
  const seen = (r: (typeof run)[number]): boolean => {
    const p = r.t.track.at(r.train.s);
    return Math.hypot(viewer.cat.x - p.x, viewer.cat.z - p.z) < FAR;
  };
  let tick = 0;
  /** Counts half seconds: how old a promised time may get. */
  let beat = 0;
  b.every((dt) => {
    tick -= dt;
    if (tick <= 0) {
      tick = 0.5;
      beat++;
      for (const r of run) r.train.come(...waiting(r));
      for (const { r, i, show } of clocks) {
        const [x, z] = r.t.track.beside(r.t.calls[i].s, 0);
        if (Math.hypot(viewer.cat.x - x, viewer.cat.z - z) > 60) continue;
        const t = r.train.eta(i);
        show(t < 1 ? `${r.t.name.toUpperCase()}: BOARDING NOW` : `NEXT ${r.t.name.toUpperCase()}: ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, t < 1);
      }
    }
    run.forEach((r, k) => {
      const o = r.open;
      r.train.step(dt);
      r.look = Math.max(0, r.look - dt);
      const want = r.train.open >= 0 && (r.train.driven || r.train.dwell > 1.6) ? 1 : 0;
      r.open += Math.max(-dt / 0.9, Math.min(dt / 0.9, want - r.open));
      // miles off on a long line, nobody sees it: it is drawn again once it is near him
      if ((r.drawn !== r.train.s || o !== r.open) && (r.ridden || seen(r))) place(k);
    });
  });

  // riding: from every platform's doorways, whichever is nearest to Lou
  const far = 24;
  for (const r of run) {
    const { track, calls } = r.t;
    const name = calledOf(line, r.t);
    const whole = line.ride === 'monorail' ? `${line.name}'s ${name}` : `${name} ${line.name}`;
    const stationName = (i: number): string => line.stations[calls[i].station].name;
    /** The platform he gets off on: where the doors are open, else the nearest. */
    const outAt = (out: THREE.Vector3): THREE.Vector3 => {
      let i = r.train.open;
      if (i < 0) i = calls.reduce((best, c, n) => (Math.abs(c.s - r.train.s) < Math.abs(calls[best].s - r.train.s) ? n : best), 0);
      const [x, z] = track.beside(calls[i].s, calls[i].side * 2.7);
      return out.set(x, floor + 0.05, z);
    };
    calls.forEach((call, i) => {
      const mid = track.beside(call.s, call.side * 2.4);
      // finding it out runs the train up to a quarter of an hour ahead: once every half second, and only for somebody who reads it
      let known = { beat: -1, s: 0 };
      const seconds = (): number => {
        if (known.beat !== beat) known = { beat, s: Math.max(1, r.train.eta(i)) };
        return known.s;
      };
      b.rideables.push({
        id: `${line.id}-${r.t.name.toLowerCase()}-${stationName(i).toLowerCase().replace(/[^a-z]+/g, '-')}`,
        kind: line.ride,
        label: `${line.name} (${name})`,
        boardRadius: 2,
        boardPoint: (out) => {
          const { x, y, z } = viewer.cat;
          if (Math.abs(y - floor) > 3 || Math.abs(x - mid[0]) > far || Math.abs(z - mid[1]) > far) return out.set(mid[0], floor, mid[1]);
          const s = Math.max(call.s - PLATFORM_HALF + 1, Math.min(call.s + PLATFORM_HALF - 1, track.nearest(x, z).s));
          const [bx, bz] = track.beside(s, call.side * 2.4);
          return out.set(bx, floor, bz);
        },
        seat: (out) => {
          const p = track.at(r.train.s + 1.5 * r.train.way);
          return out.set(p.x, roofY + lift(line, p.x, p.z), p.z);
        },
        yaw: () => {
          const p = track.at(r.train.s);
          return Math.atan2(p.ux * r.train.way, p.uz * r.train.way);
        },
        view: () => {
          if (!r.ridden || r.look <= 0) return null;
          const p = track.at(r.train.s);
          return { yaw: Math.atan2(-p.ux * r.train.way, -p.uz * r.train.way), pitch: 0.2, dist: 7 };
        },
        exitPoint: outAt,
        canBoard: () => {
          if (r.train.open === i && r.open > 0.5) return { ok: true };
          return {
            ok: false,
            // (the platform's sound asks every frame whether the doors are open, never why not)
            get reason() {
              return `The next ${name} is here in ${seconds()} seconds.`;
            },
          };
        },
        canExit: () => {
          if (r.train.open >= 0) return { ok: true };
          return { ok: false, reason: r.train.driven ? 'Stop at a station to hop off. It is a long way down.' : `Next stop: ${stationName(r.train.next)}. Hop off when the doors open.` };
        },
        onBoard: () => {
          r.ridden = true;
          r.look = 2.5;
        },
        onExit: () => {
          r.ridden = false;
          if (r.train.driven) r.train.release();
        },
        get boardPrompt() {
          if (r.train.open === i) return `Press [G] to surf the ${whole} (free)`;
          return `${line.name}, free: the next ${name} is here in ${seconds()} seconds`;
        },
        ridingPrompt: `Riding the ${line.name} on the roof. [E] smoke • [F] take the controls • [G] hop off at a station`,
        status: () => {
          if (r.train.driven) return `At the controls: W/S speed up and brake, F lets go • ${Math.abs(r.train.v * 2.237).toFixed(0)} mph`;
          return r.train.open >= 0 ? `Doors open: ${stationName(r.train.open)}` : `Next station: ${stationName(r.train.next)}`;
        },
        controls: {
          taken: () => r.train.driven,
          take: () => {
            r.train.take();
            return `Lou has the ${name}'s controls. W speeds it up, S brakes and backs it, F lets go. Stop at a station to hop off.`;
          },
          release: () => {
            const { stop, there } = r.train.release();
            return there ? `The ${name} is back on its rounds. Doors open: ${stationName(stop)}.` : `The ${name} goes on to ${stationName(stop)}.`;
          },
          step: (throttle, dt) => r.train.drive(throttle, dt),
        },
      });
    });
  }
  yield 'the ride';
}

// ----------------------------------------------------------------

const boxRound = (points: readonly (readonly [number, number])[], by: number) => ({
  minX: Math.min(...points.map((p) => p[0])) - by,
  maxX: Math.max(...points.map((p) => p[0])) + by,
  minZ: Math.min(...points.map((p) => p[1])) - by,
  maxZ: Math.max(...points.map((p) => p[1])) + by,
});
const middle = (b: { minX: number; maxX: number; minZ: number; maxZ: number }) => ({ x: Math.round((b.minX + b.maxX) / 2), z: Math.round((b.minZ + b.maxZ) / 2) });

/** Metres round a stretch its columns' places are looked at in: one may move 12 m along the track to stand free, and the second track may be a few metres off. */
const COLUMN_NEAR = 30;

/** The hero loader's entry: every line's way, platforms and trains. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const road = await lanes();
  const open = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  const ids: string[] = [];
  const add = (into: typeof registry, id: string, bounds: ReturnType<typeof boxRound>, near: typeof WAY, vertices: number, build: (b: DistrictBuilder) => Generator<string, void, void>): void => {
    ids.push(id);
    if (!registry.has(id)) into.add({ id, bounds, origin: middle(bounds), near, estimate: { vertices, geometryMB: 1, canvasMB: 0.6 }, build });
  };
  for (const line of RAIL_LINES) {
    const every = (t: RailTrack, a: number, c: number): [number, number][] => Array.from({ length: 13 }, (_, i) => t.track.beside(a + ((c - a) * i) / 12, 0));
    const n = stretches(line);
    for (let i = 0; i < n; i++) {
      const points = line.tracks.flatMap((t) => every(t, (t.track.length * i) / n, (t.track.length * (i + 1)) / n));
      const box = boxRound(points, 4);
      add(open, `${line.id}-way-${i + 1}`, box, WAY, 18000, function* (b) {
        // (only now: the lanes round the whole of every line took half a second of every game's start)
        const [x0, x1, z0, z1] = [box.minX - COLUMN_NEAR, box.maxX + COLUMN_NEAR, box.minZ - COLUMN_NEAR, box.maxZ + COLUMN_NEAR];
        yield* road.ready(x0, x1, z0, z1);
        const posts = columns(line, (x, z, r) => road.blocks(x, z, r), (x, z) => x > x0 && x < x1 && z > z0 && z < z1);
        yield 'places for the columns';
        // a column belongs to the stretch its place on the first track is in
        yield* way(b, line, i, posts.filter((c) => Math.min(n - 1, Math.floor((line.tracks[0].track.nearest(c.x, c.z).s / line.tracks[0].track.length) * n)) === i));
      });
    }
    for (const t of line.tracks) t.calls.forEach((call, i) => {
      const s = stairsOf(t, i);
      const points = [...every(t, call.s - PLATFORM_HALF, call.s + PLATFORM_HALF), [s.x + s.ux * (stepM(line, call) + 2), s.z + s.uz * (stepM(line, call) + 2)] as [number, number]];
      add(open, stationId(line, t, call), boxRound(points, 6), STATION, 9000, (b) => platform(b, line, t, i));
    });
    add(registry, `${line.id}-trains`, boxRound(line.tracks.flatMap((t) => every(t, 0, t.track.length)), 4), TRAINS, 9000, (b) => trains(b, line));
  }
  return ids;
}
