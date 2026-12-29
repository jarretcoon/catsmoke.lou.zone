// The walkways and lanes of a generated district (streaming PR 6b): where people can walk and where cars can drive, as meta paths
// (src/streaming/paths.ts), worked out from the same chunks, the same network and the same cross-sections the road generator draws
// (section.ts), so a person on a sidewalk is on the sidewalk the ribbon built and a car in a lane is in a lane of the asphalt. Pure
// function of (chunks, cut), doubles in world metres, no clock and no random stream (rebuild rules 2 and 3). Erasable TypeScript only.
//
// What becomes a path:
// - every road way (not rail, not underground) clipped to the district rectangle, cut again wherever its cross-section changes;
// - LANES: a one-way road has `lanes` lanes all along the way; a two-way road has them each way as the map says (section.ts lanesEachWay), the forward
//   ones on the right of the way's direction (the right-hand rule: `left` is the positive offset, section.ts), the others against it; every lane is one
//   path of its own at the middle of its lane, so a car never straddles two;
// - WALKWAYS: the sidewalk band of each side that has one (section.ts `bandsOf`), at the middle of the band.
// What does not: a stretch whose surface rises or falls more than half a metre (a ramp: a path has one height), a stretch shorter than
// MIN_PATH_M, and anything with no lanes or no sidewalk flag. Crossings and plazas are not here yet (they come with the districts that draw them).
//
// Ids come from the OSM way (`way/123`, or `way/123#4` for the piece that starts at node 4 of a clipped way), the cut of the cross-section
// and the lane: stable, never creation order (plan section 0.2 rule 3).

import { CURB_H, SIDEWALK_M } from './consts.ts';
import { atT, normalsOf, type Cuts } from './geom.ts';
import { drawnLines, goesOnTo, netOf } from './build.ts';
import { heightsOf, isUnderground, primOf } from './network.ts';
import { specsOf } from './section.ts';
import type { SegSpec } from './section.ts';
import type { BuildInput, ChunkWay, Rect, XZ } from './types.ts';

/** A path shorter than this is dropped: nobody walks or drives a stub. */
export const MIN_PATH_M = 6;
/** A stretch whose surface differs more than this in height is a ramp, and has no path. */
export const MAX_RISE_M = 0.5;

/** Cruising speed in m/s by OSM class (estimate: the posted limit in town, 35 mph on an arterial); a `maxspeed` tag in mph or km/h wins. */
const SPEED: Record<string, number> = { motorway: 29, trunk: 22, primary: 15.6, secondary: 13.4, tertiary: 12.5, unclassified: 11.2, residential: 11.2, living_street: 4.5, service: 4.5 };
/**
 * Vehicles an hour in one lane at the busiest hour (estimate: an urban arterial lane carries 800 to 1,000 an hour at its busiest, a freeway lane up to 1,800,
 * a side street a few hundred). The density of a lane, in cars per 100 m, follows from it and the lane's speed: flow / speed.
 */
const PEAK_FLOW: Record<string, number> = { motorway: 1800, trunk: 1500, primary: 900, secondary: 600, tertiary: 400, unclassified: 250, residential: 150, living_street: 40, service: 80 };
const carsPer100m = (cls: string, speed: number): number => Math.max(0.1, Math.round(((PEAK_FLOW[cls] ?? 150) / 3600 / speed) * 10000) / 100);
/** People per 100 m of sidewalk at the busiest hour (estimate: a tourist boulevard is a person every 12 m on each side, a side street one in 40; the look lane tunes these against photographs). */
const PEOPLE: Record<string, number> = { primary: 8, secondary: 6, tertiary: 4, unclassified: 3, residential: 2.5, living_street: 2, service: 0.5 };

function speedOf(w: ChunkWay): number {
  const tag = w.tags.maxspeed;
  if (tag) {
    const n = parseFloat(tag);
    if (Number.isFinite(n) && n > 0) return /mph/i.test(tag) ? n * 0.44704 : n / 3.6;
  }
  return SPEED[w.cls.replace('_link', '')] ?? 11.2;
}

const baseClass = (w: ChunkWay): string => w.cls.replace('_link', '');

const sameSpec = (a: SegSpec, b: SegSpec): boolean =>
  a.lanes === b.lanes && a.width === b.width && a.median === b.median && a.oneway === b.oneway && a.centreTurn === b.centreTurn && a.sidewalkL === b.sidewalkL && a.sidewalkR === b.sidewalkR;

// The generator imports only its own folder (checks/unit/roadgen-determinism.test.mjs B5), so these are the shapes of streaming/paths.ts
// (MetaWalkwayInput, MetaLaneInput) written out again; TypeScript checks the two against each other where a district hands one to the other.
export interface LifeWalkway {
  id: string;
  kind: 'sidewalk' | 'crosswalk' | 'bridge' | 'plaza' | 'path';
  points: number[];
  width: number;
  y: number;
  density: number;
  flow?: 0 | 1 | -1;
}
export interface LifeLane {
  id: string;
  kind: 'drive' | 'bus' | 'turn' | 'bike' | 'rail';
  points: number[];
  width: number;
  speed: number;
  y: number;
  density: number;
  /** The road's height at each point, when it is not `y` all along (a ramp, a hump). */
  ys?: number[];
}
export interface LifePaths {
  walkways: LifeWalkway[];
  lanes: LifeLane[];
  /** The stretches of lane between those that are no path of their own (a ramp, or under MIN_PATH_M long): traffic drives over them (streaming/laneGraph.ts). */
  gaps: LifeLane[];
  /** For the roads whose own two ends are not simply square to them on their node: the way they run where they are cut (geom.ts Cuts), and for half of a street that splits the line it is drawn on (splits.ts). */
  ends: Map<number, Cuts & { line?: XZ[] }>;
}

/** The offset polyline `o` metres to the left of `pts` (negative = right), flat [x0, z0, x1, z1, ...], from the miter vectors `ms`. `wide`: how far more at each point, where the road's edge spreads. */
function offsetFlat(pts: XZ[], ms: XZ[], from: number, to: number, o: number, reverse: boolean, wide?: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = from; i <= to; i++) {
    const at = o + Math.sign(o) * (wide?.[i] ?? 0);
    out.push(pts[i][0] + ms[i][0] * at, pts[i][1] + ms[i][1] * at);
  }
  if (!reverse) return out;
  const rev: number[] = [];
  for (let i = out.length - 2; i >= 0; i -= 2) rev.push(out[i], out[i + 1]);
  return rev;
}

/** Drops points that sit on top of their neighbour (a tight miter can fold two together); keeps at least the two ends. */
function dedupe(flat: number[]): number[] {
  const out: number[] = [flat[0], flat[1]];
  for (let i = 2; i < flat.length; i += 2) {
    if (Math.hypot(flat[i] - out[out.length - 2], flat[i + 1] - out[out.length - 1]) > 0.01) out.push(flat[i], flat[i + 1]);
  }
  return out;
}

const round3 = (v: number): number => Math.round(v * 1000) / 1000;
const lengthOf = (flat: number[]): number => {
  let l = 0;
  for (let i = 2; i < flat.length; i += 2) l += Math.hypot(flat[i] - flat[i - 2], flat[i + 1] - flat[i - 1]);
  return l;
};

/** The paths of the district `input` describes (the same `sets` and `cut` as `buildDistrict`; the ground is only asked for its height). */
export function pathsOf(input: Pick<BuildInput, 'sets' | 'ground'> & { cut?: Rect }): LifePaths {
  const net = netOf(input.sets);
  const walkways: LifeWalkway[] = [];
  const lanes: LifeLane[] = [];
  const lines = drawnLines(net);
  const gaps: LifeLane[] = [];
  for (const w of net.ways) {
    if (w.k !== 'road' || w.pts.length < 2 || isUnderground(w)) continue;
    const pieces = lines(w, input.cut); // the rounded line the road is drawn on
    if (!pieces.length) continue;
    const prim = primOf(w, net);
    const specs = specsOf(w, prim, net);
    const hsAll = heightsOf(net, w);
    for (const piece of pieces) {
      const base = piece.whole ? `way/${w.id}` : `way/${w.id}#${piece.first}`;
      const pts = piece.pts;
      const ms = normalsOf(pts, piece); // (a lane goes on into the next road's from the very point it ends at)
      const segSpec = (j: number): SegSpec => specs[Math.min(specs.length - 1, Math.floor(Math.min(piece.t[j], piece.t[j + 1]) + 1e-9))];
      // runs of segments with one cross-section
      let j0 = 0;
      for (let j = 1; j <= pts.length - 1; j++) {
        if (j < pts.length - 1 && sameSpec(segSpec(j), segSpec(j0))) continue;
        const s = segSpec(j0);
        const nodeFrom = j0;
        const nodeTo = j; // the run covers nodes j0..j
        j0 = j;
        // one height for the run; a ramp has none
        let lo = Infinity;
        let hi = -Infinity;
        for (let i = nodeFrom; i <= nodeTo; i++) {
          const hn = hsAll[Math.min(hsAll.length - 1, Math.round(piece.t[i]))] ?? 0;
          if (hn < lo) lo = hn;
          if (hn > hi) hi = hn;
        }
        const ramp = hi - lo > MAX_RISE_M;
        const mid = pts[Math.floor((nodeFrom + nodeTo) / 2)];
        const y = round3(input.ground.y(mid[0], mid[1]) + (lo + hi) / 2);
        // counted in the way's own nodes, so a lane keeps its name however finely a bend is drawn
        const id = nodeFrom === 0 && nodeTo === pts.length - 1 ? base : `${base}@${nodeFrom === 0 ? 0 : Math.round(piece.t[nodeFrom]) - piece.from}`;
        const cls = baseClass(w);
        // lanes: `lanes` lanes of `width / lanes` each, side by side across the carriageway, which is centred on the way; lane i (0 = the
        // rightmost) is at -a + (i + 0.5) laneW. A one-way road drives them all forward; a two-way road drives the rightmost `forward` of them forward
        // and the leftmost back, and keeps a centre turn lane (centreTurn) out of both.
        const n = s.lanes;
        const laneW = s.width / n;
        const a = s.width / 2;
        const forward = s.forward;
        const back = s.oneway ? 0 : n - (s.centreTurn ? 1 : 0) - forward;
        const speed = speedOf(w);
        const cars = carsPer100m(cls, speed);
        const laneAt = (i: number): number => -a + (i + 0.5) * laneW;
        // the road's height at each node of the run (the ribbon's own rule: the ground there plus the way's height)
        const heights: number[] = [];
        for (let i = nodeFrom; i <= nodeTo; i++) heights.push(round3(input.ground.y(pts[i][0], pts[i][1]) + atT(hsAll, piece.t[i])));
        const back2front = [...heights].reverse();
        const addLane = (name: string, o: number, reverse: boolean): void => {
          const whole = offsetFlat(pts, ms, nodeFrom, nodeTo, o, reverse);
          const flat = dedupe(whole);
          const len = lengthOf(flat);
          if (flat.length < 4 || len < 0.05) return;
          const lane: LifeLane = { id: `${id}/${name}`, kind: 'drive', points: flat.map(round3), width: round3(laneW), speed: round3(speed), y, density: cars };
          const ys = reverse ? back2front : heights;
          if (flat.length === whole.length && ys.some((v) => Math.abs(v - y) > 0.02)) lane.ys = [...ys];
          (ramp || len < MIN_PATH_M ? gaps : lanes).push(lane);
        };
        for (let k = 0; k < forward; k++) addLane(`lane+${k}`, laneAt(k), false);
        for (let k = 0; k < back; k++) addLane(`lane-${k}`, laneAt(n - 1 - k), true);
        if (ramp) continue; // no sidewalk climbs
        // sidewalks: the bands of bandsOf, curb side of each carriageway, out with the road's edge where it spreads toward a wider road: people walked in
        // the outer lane there, and the bars over a side road's mouth lay in it (Paradise at the convention center, 12-28)
        const sw = prim === 'P14' ? SIDEWALK_M * 2 : SIDEWALK_M;
        const people = PEOPLE[cls] ?? 1.5;
        if (s.sidewalkR) {
          const flat = dedupe(offsetFlat(pts, ms, nodeFrom, nodeTo, -a - sw / 2, false, piece.wide));
          if (flat.length >= 4 && lengthOf(flat) >= MIN_PATH_M) walkways.push({ id: `${id}/walk-right`, kind: 'sidewalk', points: flat.map(round3), width: round3(sw), y: round3(y + CURB_H), density: people, flow: 0 });
        }
        if (s.sidewalkL && !(prim === 'P9' && s.median > 0)) {
          const flat = dedupe(offsetFlat(pts, ms, nodeFrom, nodeTo, a + SIDEWALK_M / 2, false, piece.wide));
          if (flat.length >= 4 && lengthOf(flat) >= MIN_PATH_M) walkways.push({ id: `${id}/walk-left`, kind: 'sidewalk', points: flat.map(round3), width: round3(SIDEWALK_M), y: round3(y + CURB_H), density: people, flow: 0 });
        }
      }
    }
  }
  lanes.sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  gaps.sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  walkways.sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  const ends: LifePaths['ends'] = new Map([...goesOnTo(net)].flatMap(([id, e]) => (e.into || e.outOf ? [[id, { into: e.into, outOf: e.outOf }] as const] : [])));
  for (const s of net.splits ?? []) for (const h of s.halves) ends.set(h.way, { ...ends.get(h.way), line: net.byId.get(h.way)!.pts });
  return { walkways, lanes, gaps, ends };
}
