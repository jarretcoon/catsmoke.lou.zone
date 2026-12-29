// The Big Apple Coaster's line: the map's track (heroNynyMap.ts) with heights set from the published ride (203 ft, 62 m, at the top of the lift hill), and how
// a train runs along it. Pure numbers: the track (heroNynyCoaster.ts) and the trains (heroNynyTrain.ts) both read it, so a wheel is always on its rail.
import * as THREE from 'three';
import { NYNY_TRACK } from './heroNynyMap.ts';

// heights in metres at each point of the circuit, in the order it is ridden
// prettier-ignore
const H = [
  10, 10, 10, 11, 12, 42, 54, 58, 62, 18, 20, 25, 30, 33, 34, 30, 28, 26, 28, 30,
  33, 36, 38, 36, 34, 34, 30, 24, 28.5, 35.5, 41, 41, 37, 28, 24, 26, 28, 27, 26, 25,
  24, 23, 20, 22, 28, 32, 34.5, 36.5, 34.5, 29, 25, 24, 24, 24.5, 24.5, 24, 23.5, 23, 22.5, 22,
  21.5, 21, 20.5, 20, 19.5, 19, 18.6, 18.2, 17.9, 17.6, 17.4, 17.2, 17, 17, 17, 17, 16.4, 15.6, 11, 10,
  10, 10, 10,
];
// The map lists the helix's lines 55 to 70 there and back again; a train goes round it one and a half times, down and out.
// prettier-ignore
const HELIX = [55, 56, 57, 58, 69, 68, 67, 66, 65, 64, 63, 62, 61, 60, 59, 70];
const ORDER = NYNY_TRACK.map((_, i) => (i >= 55 && i <= 70 ? HELIX[i - 55] : i));

/**
 * The map has the track in the open until here and in a tunnel from here on (way/646113825): it goes down through the casino's roof, and the last stretch to
 * the station runs indoors, under the ceiling (in photos of the casino's Greenwich Village one sees it overhead).
 */
export const TUNNEL_Z = 1379.5;

const G = 9.81;
/** Between two samples of the line, about. */
const STEP = 0.75;
const LIFT = 6; // m/s on the chain
/** The vertical loop stands on the long south straight, its middle here. */
const LOOP = { x: -225.7, z: 1513, r: 9.5 };
/** The front of a train stands here in the station (world x, z). */
const STOP = { x: -143.9, z: 1311 };

export interface RideLine {
  n: number;
  /** Metres between two samples, and all the way round. */
  ds: number;
  length: number;
  pos: THREE.Vector3[];
  fwd: THREE.Vector3[];
  up: THREE.Vector3[];
  /** To the left of the way it runs. */
  left: THREE.Vector3[];
  /** The sample at which a train stops, and seconds from there to each sample passed (n + 1 numbers; the last is the whole lap). */
  stop: number;
  time: Float64Array;
  /** Samples from the stop to the top of the lift. */
  top: number;
  /** Samples from the stop to the tunnel's mouth. */
  tunnel: number;
}

function controlPoints(y0: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  ORDER.forEach((k, i) => {
    const [x, z, way] = NYNY_TRACK[k];
    const p = new THREE.Vector3(x, y0 + H[i], z);
    if (i && pts[pts.length - 1].distanceTo(p) < 0.6) return;
    pts.push(p);
    // the vertical loop on the long south straight, between its two map points
    const next = NYNY_TRACK[ORDER[i + 1]];
    if (way === 'w1035252211' && next && next[2] === way && Math.abs(next[0] - x) > 90) {
      const base = y0 + H[i];
      const dir = Math.sign(next[0] - x);
      const { x: cx, r: R } = LOOP;
      pts.push(new THREE.Vector3(cx - dir * 24, base, z - 1));
      for (let j = 0; j <= 8; j++) {
        const a = (j / 8) * Math.PI * 2;
        pts.push(new THREE.Vector3(cx + dir * (Math.sin(a) * R + (j - 4) * 0.6), base + R - Math.cos(a) * R, z - 1 + j * 0.4));
      }
      pts.push(new THREE.Vector3(cx + dir * 24, base, z + 1));
    }
  });
  if (pts[pts.length - 1].distanceTo(pts[0]) < 0.6) pts.pop();
  return pts;
}

/** The tunnel's inside, from the rail: half its width, and how far its floor and its ceiling are below and above. */
export const BORE = { half: 2.4, down: 1.35, up: 3.9 } as const;
/** The station's end wall, where the tunnel ends (world z; insideNynyStation.ts). */
const STATION_Z = 1331.2;

/** The tunnel's walls: for each sample of it, the rail and the points level with it on the left and on the right wall. */
export function tunnelWalls(line: RideLine): { at: THREE.Vector3; l: THREE.Vector3; r: THREE.Vector3 }[] {
  const out: { at: THREE.Vector3; l: THREE.Vector3; r: THREE.Vector3 }[] = [];
  for (let k = line.tunnel; k < line.n; k++) {
    const i = (line.stop + k) % line.n;
    const at = line.pos[i];
    if (at.z < STATION_Z) break;
    const f = line.fwd[i];
    const d = Math.hypot(f.x, f.z);
    const across = (s: number) => new THREE.Vector3(at.x + (f.z / d) * s * BORE.half, at.y, at.z - (f.x / d) * s * BORE.half);
    out.push({ at, l: across(1), r: across(-1) });
  }
  return out;
}

/** The hole in a roof at height `y` that the tunnel goes down through: as long as its ceiling is over the roof. */
export function tunnelHole(line: RideLine, y: number): [number, number][] {
  const over = tunnelWalls(line).filter((w) => w.at.y + BORE.up > y);
  return [...over.map((w): [number, number] => [w.l.x, w.l.z]), ...over.reverse().map((w): [number, number] => [w.r.x, w.r.z])];
}

/** The whole line, `y0` the level of the block. */
export function rideLine(y0: number): RideLine {
  // the map's corners are points; steel is bent round them: the line is averaged over 4 m each way, twice
  const rough = new THREE.CatmullRomCurve3(controlPoints(y0), true, 'centripetal', 0.5);
  rough.arcLengthDivisions = 2400;
  const m = Math.round(rough.getLength() / STEP);
  let line = Array.from({ length: m }, (_, i) => rough.getPointAt(i / m));
  for (let pass = 0; pass < 2; pass++) {
    line = line.map((_, i) => {
      const p = new THREE.Vector3();
      for (let k = -5; k <= 5; k++) p.add(line[(i + k + m) % m]);
      return p.divideScalar(11);
    });
  }
  const curve = new THREE.CatmullRomCurve3(line.filter((_, i) => i % 3 === 0), true, 'centripetal', 0.5);
  curve.arcLengthDivisions = 2400;
  const length = curve.getLength();
  const n = Math.round(length / STEP);
  const ds = length / n;
  const pos: THREE.Vector3[] = [];
  const fwd: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    pos.push(curve.getPointAt(i / n));
    fwd.push(curve.getTangentAt(i / n).normalize());
  }
  let stop = 0;
  for (let i = 1; i < n; i++) if (pos[i].y < y0 + 12 && Math.hypot(pos[i].x - STOP.x, pos[i].z - STOP.z) < Math.hypot(pos[stop].x - STOP.x, pos[stop].z - STOP.z)) stop = i;
  const at = (k: number): number => (((stop + k) % n) + n) % n;
  let top = 0;
  for (let k = 0; k < n; k++) if (pos[at(k)].y > pos[at(top)].y) top = k;
  let tunnel = n - 1;
  while (tunnel > 0 && pos[at(tunnel)].z < TUNNEL_Z) tunnel--;

  // how fast: a push out of the station, the chain up the hill, then only the height it has lost, less the drag, and the brakes at the end
  const time = new Float64Array(n + 1);
  const speed = new Float64Array(n + 1);
  const yTop = pos[at(top)].y;
  let v = 0;
  for (let k = 0; k < n; k++) {
    const s = k * ds;
    let want: number;
    if (k <= top) want = Math.min(LIFT, 1.2 + s * 0.35);
    else {
      const fall = yTop - pos[at(k)].y;
      want = Math.sqrt(Math.max(30, LIFT * LIFT + 2 * G * fall * 0.92 - 0.22 * (k - top) * ds));
      want = Math.min(want, 0.9 + Math.sqrt(2 * 3.6 * Math.max(0, length - s - 1))); // (the brakes)
    }
    v = want;
    speed[k] = v;
    time[k + 1] = time[k] + ds / Math.max(0.5, v);
  }

  // Which way is up on the train: against what the riders feel, gravity and the push of the curve together. So it leans into its turns, and is
  // on its head at the top of the loop.
  const raw: THREE.Vector3[] = [];
  const W = 4;
  for (let i = 0; i < n; i++) {
    const k = (((i - stop) % n) + n) % n;
    const bend = new THREE.Vector3().subVectors(fwd[(i + W) % n], fwd[(i - W + n) % n]).divideScalar(2 * W * ds);
    const felt = bend.multiplyScalar(0.8 * speed[k] * speed[k]).add(new THREE.Vector3(0, G, 0));
    if (Math.abs(pos[i].x - LOOP.x) > 18 || pos[i].z < LOOP.z - 5) {
      // everywhere but in the loop: over a crest the bar holds them down, and no turn leans past 63 degrees
      felt.y = Math.max(0.45 * G, felt.y);
      const side = Math.hypot(felt.x, felt.z);
      if (side > 2 * felt.y) (felt.x *= (2 * felt.y) / side), (felt.z *= (2 * felt.y) / side);
    }
    raw.push(felt);
  }
  const up: THREE.Vector3[] = [];
  const left: THREE.Vector3[] = [];
  const S = 9;
  for (let i = 0; i < n; i++) {
    const u = new THREE.Vector3();
    for (let k = -S; k <= S; k++) u.add(raw[(i + k + n) % n]);
    u.addScaledVector(fwd[i], -u.dot(fwd[i])).normalize();
    up.push(u);
    left.push(new THREE.Vector3().crossVectors(u, fwd[i]).normalize());
  }
  return { n, ds, length, pos, fwd, up, left, stop, time, top, tunnel };
}
