// The road network of a district: topology from OSM node ids, heights above ground at every node (bridges, approaches, ramps,
// trenches), carriageway pairing (median and couplet widths) and which primitive each way is. All of it is computed on whole
// ways, before any cutting, so a way has the same heights and the same width however a district is cut (test B6).
import { CROSSING_MAX_GRADE, CROSSING_REACH_M, CROSSING_RUN_M, CROSSING_SINK_M, DECK_PER_LAYER_M, LANE_M, LOW_BRIDGE_MAX_M, WASH_BRIDGES, MAX_APPROACH_GRADE, MAX_RAMP_GRADE, MEDIAN_MAX_M, RAIL_APPROACH_GRADE, TRENCH_DEPTH_M } from './consts.ts';
import { depthAt, SUNK_TAG } from './sunk.ts';
import { arcLengths, atT, dir, dist } from './geom.ts';
import { levelSteps, type Knot } from './levels.ts';
import type { Split } from './splits.ts';
import type { ChunkNode, ChunkWay, Prim, XZ } from './types.ts';

export interface Net {
  ways: ChunkWay[];
  byId: Map<number, ChunkWay>;
  nodeWays: Map<number, number[]>;
  feats: Map<number, ChunkNode>;
  /** Height above ground at each original node (negative below), by node id, for road ways. */
  h: Map<number, number>;
  /** The same for rail ways: a road and a rail way that meet at a node (a level crossing) never lift each other. */
  hr: Map<number, number>;
  /** Dual carriageway partner (same name, opposite direction): way id, and for each segment the piece of the other side beside it and the centre-to-centre
   *  distance to that. (The map cuts the two sides at different places: measured to one piece all along, the gap grew past that piece's end.)
   *  `facing`: every piece of the other side that comes near it. */
  pair: Map<number, { id: number; gap: number[]; by: number[]; facing: readonly number[] }>;
  /** Couplet partner (a one-way arterial of another name running the other way alongside). */
  couplet: Map<number, { id: number; gap: number[] }>;
  /** Where a road and a rail way meet on one level: the node, its place, and how far from it the track still lies in the road. */
  level: Level[];
  /** Ways left on the ground because they are ramps that end in mid-air against a through road (see `unlanded`). */
  flat: Set<number>;
  /** Covered service ways that pass under one of those (at grade they cross it): drawn a hair lower, so the road above is the one seen. */
  under: Set<number>;
  /** Bridge ways that clear nothing (see `bridgesOverNothing`): the net holds them as plain roads, without the bridge and layer tags. */
  atGrade: Set<number>;
  /** Where a two-way road becomes a pair of one-way ones (splits.ts). */
  splits?: Split[];
  /** Places between a road's own nodes where its height is known as well, in their order along it (levels.ts). Their heights are in `h`. */
  knots: Map<number, Knot[]>;
  /** What the roads that were brought level with their neighbours had for heights by themselves, at their nodes: how far a bridge or a bank goes is told by these. */
  alone: Map<number, number[]>;
  /** The ways as the map has them, before the halves of a split street were moved: the lights go by these. */
  mapped?: ChunkWay[];
}

export const layerOf = (w: ChunkWay): number => {
  const l = Number(w.tags.layer);
  return Number.isFinite(l) ? l : 0;
};
const yes = (v: string | undefined): boolean => v !== undefined && v !== 'no';
export const isBridge = (w: ChunkWay): boolean => yes(w.tags.bridge) && (layerOf(w) >= 1 || w.tags.bridge !== undefined);
export const isUnderground = (w: ChunkWay): boolean => w.tags.tunnel === 'yes' || w.tags.tunnel === 'culvert' || w.tags.cutting === 'yes';
export const isPassage = (w: ChunkWay): boolean => w.tags.tunnel === 'building_passage';
export const isLink = (w: ChunkWay): boolean => w.cls.endsWith('_link');
/** Height of a deck above ground, per OSM layer step. */
export const deckHeight = (w: ChunkWay): number => Math.max(1, layerOf(w)) * DECK_PER_LAYER_M;
export const trenchDepth = (w: ChunkWay): number => Math.max(1, Math.abs(layerOf(w))) * TRENCH_DEPTH_M;
/** An elevated deck: a bridge, or a terminal roadway on an upper level passing through a building. */
export const isDeck = (w: ChunkWay): boolean => isBridge(w) || (isPassage(w) && layerOf(w) >= 1);

const chord = (w: ChunkWay): XZ => dir(w.pts[0], w.pts[w.pts.length - 1]);

function minDistToPolyline(p: XZ, pts: XZ[]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l2 = dx * dx + dz * dz;
    const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
    best = Math.min(best, Math.hypot(p[0] - (a[0] + dx * t), p[1] - (a[1] + dz * t)));
  }
  return best;
}

const mid = (a: XZ, b: XZ): XZ => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

function pairGaps(a: ChunkWay, b: ChunkWay, maxGap: number): number[] | null {
  if (a.pts.length < 2 || b.pts.length < 2) return null;
  const gaps: number[] = [];
  for (let i = 0; i < a.pts.length - 1; i++) {
    const g = minDistToPolyline(mid(a.pts[i], a.pts[i + 1]), b.pts);
    if (!(g <= maxGap)) return null; // one stretch too far apart settles it
    gaps.push(g);
  }
  return gaps;
}

/** What a bridge level means for the way beneath: a bridge is at least layer 1, anything else is its own layer tag. */
const levelOf = (w: ChunkWay): number => (isBridge(w) ? Math.max(1, layerOf(w)) : layerOf(w));
const touchesBox = (a: number[], b: number[]): boolean => !(a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1]);
const side = (p: XZ, q: XZ, r: XZ): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
const segmentsCross = (a: XZ, b: XZ, c: XZ, d: XZ): boolean => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
const crossesInPlan = (a: ChunkWay, b: ChunkWay): boolean => {
  for (let i = 1; i < a.pts.length; i++) for (let j = 1; j < b.pts.length; j++) if (segmentsCross(a.pts[i - 1], a.pts[i], b.pts[j - 1], b.pts[j])) return true;
  return false;
};
const boxOf = (w: ChunkWay): number[] => {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of w.pts) {
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], z);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], z);
  }
  return box;
};

/**
 * Bridges that clear nothing, which are drawn as plain roads at grade. OpenStreetMap tags every crossing of a wash, a drainage channel or a culvert
 * as `bridge=yes layer=1`, and in the Las Vegas valley those are low slabs over a concrete channel set into the ground (the 15 m service bridge east
 * of East Dewey Drive spans the Dewey drain at the height of the lot beside it); lifting them to an overpass of 6.53 m lifted the whole road that
 * leads to them (the length of the bridge is no guide: the 15 m West Russell Road bridges over the I-215 ramps are overpasses). A bridge is a
 * deck only if some road or rail way passes beneath it in plan view (crosses it without sharing a node, and is at a lower level: not a bridge of
 * the same or a higher layer). A viaduct is cut into several ways at the piers, so the test is made on a whole structure: bridge ways that share
 * a node stand or fall together. Only a short structure is judged this way (`LOW_BRIDGE_MAX_M`): of the 200 bridge structures in the south data,
 * 61 of the 62 that clear nothing are 60 m or shorter, and a longer one with nothing under it is more likely a viaduct whose cross street is
 * outside the chunks it was built from than a channel crossing, so it keeps its deck. A covered service way does not count as something beneath:
 * it is a resort's way into its own basement (Bellagio Drive's 16 m over one lifted the drive 6.5 m, across the hotel's front door).
 */
export function bridgesOverNothing(ways: ChunkWay[]): Set<number> {
  const bridges = ways.filter(isBridge);
  const out = new Set<number>();
  if (!bridges.length) return out;
  const parent = new Map<number, number>(bridges.map((w) => [w.id, w.id]));
  const find = (id: number): number => {
    let r = id;
    while (parent.get(r) !== r) r = parent.get(r)!;
    for (let c = id; c !== r; ) {
      const nx = parent.get(c)!;
      parent.set(c, r);
      c = nx;
    }
    return r;
  };
  const owner = new Map<number, number>(); // node id -> a bridge way that has it
  for (const w of bridges) {
    for (const n of w.nodes) {
      const o = owner.get(n);
      if (o === undefined) owner.set(n, w.id);
      else {
        const [a, b] = [find(o), find(w.id)];
        if (a !== b) parent.set(Math.max(a, b), Math.min(a, b));
      }
    }
  }
  const boxes = ways.map(boxOf);
  const spans = new Set<number>(); // structures (by root way id) with something beneath them
  for (const w of bridges) {
    const root = find(w.id);
    if (spans.has(root)) continue;
    const mine = new Set(w.nodes);
    const level = levelOf(w);
    const box = boxOf(w);
    for (let i = 0; i < ways.length; i++) {
      if (!touchesBox(box, boxes[i])) continue; // (first: it is nearly all of them)
      const o = ways[i];
      if (o.id === w.id || isCoveredService(o) || levelOf(o) >= level || o.nodes.some((n) => mine.has(n))) continue;
      if (crossesInPlan(w, o)) {
        spans.add(root);
        break;
      }
    }
  }
  const length = new Map<number, number>(); // structure (root way id) -> total length
  for (const w of bridges) length.set(find(w.id), (length.get(find(w.id)) ?? 0) + arcLengths(w.pts)[w.pts.length - 1]);
  for (const w of bridges) if (!spans.has(find(w.id)) && (length.get(find(w.id))! <= LOW_BRIDGE_MAX_M || WASH_BRIDGES.has(w.id))) out.add(w.id);
  return out;
}

const isCoveredService = (w: ChunkWay): boolean => w.cls === 'service' && w.tags.covered === 'yes';
/** How far under the road it crosses such a way lies, metres. */
const UNDER_M = 0.006;

const STRUCTURE_TAGS = ['bridge', 'bridge:structure', 'layer'];
const withoutStructure = (w: ChunkWay): ChunkWay => ({ ...w, tags: Object.fromEntries(Object.entries(w.tags).filter(([k]) => !STRUCTURE_TAGS.includes(k))) });

export interface Level {
  node: number;
  at: XZ;
  half: number;
}

/** The level crossings: a road way and a rail way share the node, and the map says so. */
function levelCrossings(ways: readonly ChunkWay[], feats: readonly ChunkNode[]): Level[] {
  const out: Level[] = [];
  for (const f of feats) {
    if (f.tags.railway !== 'level_crossing') continue;
    const here = ways.filter((w) => w.pts.length > 1 && w.nodes.includes(f.id));
    const [rail, road] = [here.find((w) => w.k === 'rail'), here.find((w) => w.k === 'road')];
    if (!rail || !road) continue;
    const along = (w: ChunkWay): XZ => {
      const i = Math.min(w.nodes.indexOf(f.id), w.pts.length - 2);
      return dir(w.pts[i], w.pts[i + 1]);
    };
    const [a, b] = [along(rail), along(road)];
    const lanes = Number(road.tags.lanes) || 2;
    out.push({ node: f.id, at: [f.x, f.z], half: (lanes * LANE_M * 0.5 + 2.5) / Math.max(0.5, Math.abs(a[0] * b[1] - a[1] * b[0])) });
  }
  return out;
}

/** How much lower the track lies at a point than on open ground. A question of place, not of way, so two ways that share a node agree. */
const sunkInRoad = (level: readonly Level[], p: XZ): number => CROSSING_SINK_M * level.reduce((most, c) => Math.max(most, Math.min(1, 1 - (dist(p, c.at) - c.half) / CROSSING_RUN_M)), 0);

/** The same rail way with a node where the track starts down to a crossing and one where it is down: the map has a node every 50 yards or so. */
function withCrossingNodes(w: ChunkWay, level: readonly Level[]): ChunkWay {
  const nodes: number[] = [];
  const pts: XZ[] = [];
  for (let i = 0; i < w.pts.length; i++) {
    nodes.push(w.nodes[i]);
    pts.push(w.pts[i]);
    if (i === w.pts.length - 1) break;
    const [a, b] = [w.pts[i], w.pts[i + 1]];
    const len = dist(a, b);
    const [ux, uz] = [(b[0] - a[0]) / (len || 1), (b[1] - a[1]) / (len || 1)];
    const cuts: number[] = [];
    for (const c of level) {
      const mid = (c.at[0] - a[0]) * ux + (c.at[1] - a[1]) * uz;
      const off = Math.abs((c.at[0] - a[0]) * uz - (c.at[1] - a[1]) * ux);
      for (const r of [c.half, c.half + CROSSING_RUN_M]) {
        if (off >= r) continue;
        const reach = Math.sqrt(r * r - off * off);
        for (const s of [mid - reach, mid + reach]) if (s > 0.5 && s < len - 0.5) cuts.push(s);
      }
    }
    cuts.sort((p, q) => p - q);
    let last = -1;
    for (const s of cuts) {
      if (s - last < 0.5) continue;
      last = s;
      nodes.push(-(w.id * 1000 + nodes.length)); // no node of the map has a number below zero
      pts.push([a[0] + ux * s, a[1] + uz * s]);
    }
  }
  return nodes.length === w.nodes.length ? w : { ...w, nodes, pts };
}

/** All the steps of something at once. */
export function whole<T>(steps: Generator<string, T, void>): T {
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}
export const buildNet = (rawWays: ChunkWay[], feats: ChunkNode[]): Net => whole(netSteps(rawWays, feats));
/** The same a piece at a time. Nobody else may have the net before it is done. */
export function* netSteps(rawWays: ChunkWay[], feats: ChunkNode[]): Generator<string, Net, void> {
  const atGrade = bridgesOverNothing(rawWays);
  const level = levelCrossings([...rawWays].sort((a, b) => a.id - b.id), [...feats].sort((a, b) => a.id - b.id));
  const ways = rawWays.map((w) => (atGrade.has(w.id) ? withoutStructure(w) : w)).map((w) => (level.length && w.k === 'rail' && !isDeck(w) ? withCrossingNodes(w, level) : w));
  const sorted = [...ways].sort((a, b) => a.id - b.id);
  const byId = new Map(sorted.map((w) => [w.id, w]));
  const nodeWays = new Map<number, number[]>();
  for (const w of sorted) for (const n of new Set(w.nodes)) (nodeWays.get(n) ?? nodeWays.set(n, []).get(n)!).push(w.id);
  const under = new Set(rawWays.filter((o) => isCoveredService(o) && rawWays.some((b) => atGrade.has(b.id) && crossesInPlan(b, o))).map((o) => o.id));
  const net: Net = { under, ways: sorted, byId, nodeWays, feats: new Map(feats.map((f) => [f.id, f])), h: new Map(), hr: new Map(), pair: new Map(), couplet: new Map(), level, flat: new Set(), atGrade, knots: new Map(), alone: new Map() };
  yield 'net';
  solveHeights(net);
  yield 'climbs';
  findPairs(net);
  yield 'pairs';
  yield* levelSteps(net);
  return net;
}

// ---------------------------------------------------------------- heights

/** Steepest allowed grade of a way: ramps 6 percent, other roads 5, rail 1.2. */
export const gradeOf = (w: ChunkWay): number => (w.k === 'rail' ? RAIL_APPROACH_GRADE : isLink(w) ? MAX_RAMP_GRADE : MAX_APPROACH_GRADE);

/** A bridge's own way up to the next level, so that it does not hand the climb on to the street it crosses with. */
export const DECK_GRADE = 0.08;

const RESORT_DRIVES = new Set(['service', 'unclassified']);

interface Edge {
  to: number;
  len: number;
  grade: number;
  /** A resort's own way: it comes down from an upper level as steeply as a garage's ramp, or it lifted the street it ends at (Frank Sinatra Drive hung 24 ft up beside CityCenter, 12-28). */
  own: boolean;
}
const OWN_GRADE = 0.12;
/** What is left of `reach` at the far end of an edge. */
const reached = (reach: number, e: Edge): number => {
  const steep = e.own && reach > DECK_PER_LAYER_M ? Math.min(e.len, (reach - DECK_PER_LAYER_M) / OWN_GRADE) : 0;
  return reach - steep * OWN_GRADE - (e.len - steep) * e.grade;
};

/**
 * How far a deck (sign +1) or a trench (sign -1) reaches into the ways that join it. Every node of a deck way is a source at the
 * deck height; the height falls by the grade times the distance along any way that is neither a deck nor underground, and not
 * below ground. Each node takes the highest value any source gives (a max-plus Dijkstra), so every such way is at most as steep
 * as its grade whatever the layout, and a short connection never has a step in it. Roads and rail never lift each other.
 * A resort's own tunnel (a service or unclassified way) lowers only itself: spread from their mouths, the slopes ran out to
 * Las Vegas Boulevard and put it up to 29 ft under the ground, where the true-size map's floor hid it.
 */
function spread(net: Net, k: ChunkWay['k'], sign: 1 | -1, blocked: ReadonlySet<number>, stop: ReadonlySet<number> = new Set(), more: ReadonlyMap<number, number> = new Map()): Map<number, number> {
  const adj = new Map<number, Edge[]>();
  const link = (a: number, b: number, len: number, grade: number, own: boolean): void => {
    (adj.get(a) ?? adj.set(a, []).get(a)!).push({ to: b, len, grade, own });
  };
  for (const w of net.ways) {
    // a bridge that goes on as one of the level above climbs to it (the ramps at Harmon Avenue and in the Spaghetti Bowl had a step of 21 ft there, 12-28)
    const climbs = isDeck(w) && k === 'road' && sign > 0;
    if (w.k !== k || (isDeck(w) && !climbs) || isUnderground(w) || blocked.has(w.id)) continue;
    const g = climbs ? DECK_GRADE : gradeOf(w);
    for (let i = 0; i < w.nodes.length - 1; i++) {
      const len = dist(w.pts[i], w.pts[i + 1]);
      const own = sign > 0 && w.cls === 'service' && !climbs;
      link(w.nodes[i], w.nodes[i + 1], len, g, own);
      link(w.nodes[i + 1], w.nodes[i], len, g, own);
    }
  }
  const best = new Map<number, number>();
  const heap: Array<[number, number]> = []; // [reach, node], largest reach first, ties by the smaller node id
  const before = (x: [number, number], y: [number, number]): boolean => x[0] > y[0] || (x[0] === y[0] && x[1] < y[1]);
  const push = (item: [number, number]): void => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!before(heap[i], heap[p])) break;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && before(heap[l], heap[m])) m = l;
        if (r < heap.length && before(heap[r], heap[m])) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    return top;
  };
  for (const w of net.ways) {
    if (w.k !== k || !(sign > 0 ? isDeck(w) : isUnderground(w) && !RESORT_DRIVES.has(w.cls))) continue;
    const reach = sign > 0 ? deckHeight(w) : trenchDepth(w);
    for (const n of w.nodes) {
      if (reach > (best.get(n) ?? 0)) {
        best.set(n, reach);
        push([reach, n]);
      }
    }
  }
  for (const [n, reach] of more) {
    if (reach <= (best.get(n) ?? 0)) continue;
    best.set(n, reach);
    push([reach, n]);
  }
  while (heap.length) {
    const [reach, n] = pop();
    if (reach < (best.get(n) ?? 0)) continue;
    for (const e of adj.get(n) ?? []) {
      if (stop.has(e.to)) continue;
      const r = reached(reach, e);
      if (r > (best.get(e.to) ?? 0)) {
        best.set(e.to, r);
        push([r, e.to]);
      }
    }
  }
  return best;
}

/** A road that meets a through road still higher than this (metres) has not landed there. */
export const LANDING_TOLERANCE_M = 0.5;
/** Only a stub counts: a connector whose end is still this share of its highest point (it covers a fifth or less of the climb), not a ramp that is a little short. */
export const SHORT_RAMP_SHARE = 0.8;

/**
 * Roads that carry a deck's lift into the side of a through road without having come near the ground: a connector far too short for the deck at
 * its grade, ending mid-air at a road that passes by (a 9 m service connector between East Dewey Drive and a 6.5 m deck lifted the drive by 6 m and
 * let it down over the next 120 m). The deck stays; the connector is left on the ground, unconnected, and the through road does not move. All of
 * these must hold, so a real overpass is untouched: the road ends in the middle of a through road that is not a ramp, and nothing else ends there (a
 * road that continues it, or a side street at the foot of an abutment, keeps the lift going); it reaches that node still above `LANDING_TOLERANCE_M`
 * and at least `SHORT_RAMP_SHARE` as high as its highest node; the lift reaches the node through this road. Roads only: rail (a 1.2 percent grade)
 * and trenches keep what they had.
 */
function unlanded(net: Net, k: ChunkWay['k'], reach: Map<number, number>, blocked: ReadonlySet<number>): number[] {
  const through = new Map<number, number[]>(); // node -> ways that pass through it (not as an end), not ramps, not decks
  for (const w of net.ways) {
    if (w.k !== k || isDeck(w) || isUnderground(w) || isLink(w) || blocked.has(w.id)) continue;
    for (let i = 1; i < w.nodes.length - 1; i++) (through.get(w.nodes[i]) ?? through.set(w.nodes[i], []).get(w.nodes[i])!).push(w.id);
  }
  const out: number[] = [];
  for (const w of net.ways) {
    if (w.k !== k || isDeck(w) || isUnderground(w) || blocked.has(w.id) || w.nodes.length < 2) continue;
    const g = gradeOf(w);
    for (const end of [0, w.nodes.length - 1]) {
      const j = w.nodes[end];
      const r = reach.get(j) ?? 0;
      if (r <= LANDING_TOLERANCE_M || r < SHORT_RAMP_SHARE * Math.max(...w.nodes.map((n) => reach.get(n) ?? 0))) continue;
      const nb = end === 0 ? 1 : w.nodes.length - 2;
      const seg = dist(w.pts[end], w.pts[nb]);
      if (Math.abs((reach.get(w.nodes[nb]) ?? 0) - g * seg - r) > 1e-6) continue; // the lift reaches this node by another way
      const here = through.get(j) ?? [];
      if (here.length > 0 && (net.nodeWays.get(j) ?? []).every((id) => id === w.id || here.includes(id))) {
        out.push(w.id);
        break;
      }
    }
  }
  return out;
}

/**
 * The track on its way down from a bridge comes to a level crossing: it is on the road's level there. A railroad's own grade is so gentle that the
 * lift of the bridge over Interstate 15 still held it 10 ft over Las Vegas Boulevard, half a mile on. It comes down as steeply as it takes between the
 * two and no steeper, and the lift ends there. Where the bridge is too near for that (the freeway lies in a cut in reality, and on the ground here) the
 * track stays up, and the crossing is none.
 */
function landRail(net: Net): Map<number, number> {
  const adj = new Map<number, Array<[number, number]>>();
  const deckEnds = new Map<number, number>();
  for (const w of net.ways) {
    if (w.k !== 'rail') continue;
    if (isDeck(w)) for (const n of w.nodes) deckEnds.set(n, Math.max(deckEnds.get(n) ?? 0, deckHeight(w)));
    else if (!isUnderground(w)) {
      for (let i = 0; i + 1 < w.nodes.length; i++) {
        const len = dist(w.pts[i], w.pts[i + 1]);
        for (const [a, b] of [[w.nodes[i], w.nodes[i + 1]], [w.nodes[i + 1], w.nodes[i]]]) (adj.get(a) ?? adj.set(a, []).get(a)!).push([b, len]);
      }
    }
  }
  const slopes: Array<[Map<number, number>, number]> = [];
  net.level = net.level.filter((c) => {
    const far = new Map<number, number>([[c.node, 0]]);
    const open = [c.node];
    while (open.length) {
      const n = open.shift()!;
      for (const [to, len] of adj.get(n) ?? []) {
        const d = far.get(n)! + len;
        if (d > CROSSING_REACH_M || d >= (far.get(to) ?? Infinity)) continue;
        far.set(to, d);
        if (!deckEnds.has(to)) open.push(to);
      }
    }
    let grade = RAIL_APPROACH_GRADE;
    for (const [n, d] of far) if (deckEnds.has(n)) grade = Math.max(grade, deckEnds.get(n)! / Math.max(d, 1e-6));
    if (grade > CROSSING_MAX_GRADE) return false;
    slopes.push([far, grade]);
    return true;
  });
  const up = spread(net, 'rail', 1, new Set(), new Set(net.level.map((c) => c.node)));
  for (const [far, grade] of slopes) for (const [n, d] of far) if (!deckEnds.has(n) && (up.get(n) ?? 0) > d * grade) up.set(n, d * grade);
  return up;
}

/** Where a bridge goes over a road that is itself on its way up to a bridge, it goes over it and not through it: it is lifted there (the ramp from Interstate 15
 *  to Sahara Avenue ran through the freeway's lanes, and a loop of the Spaghetti Bowl through US 95; 12-28). */
interface Over {
  /** The bridge's nodes at either end of the piece that crosses, how far along it, and how high the bridge is on its own. */
  a: number;
  b: number;
  f: number;
  deck: number;
  /** The same of the road beneath. */
  c: number;
  d: number;
  g: number;
  low: number;
  /** How high the road beneath was when the bridge was lifted; and that it cannot be, for the road beneath hangs on that very bridge and goes up with it. */
  was?: number;
  tied?: boolean;
}
/** Less room than this from road to road and the bridge is lifted, to a whole level over what it crosses, in as many goes as this at the most. */
const TOO_LOW_M = 3.5;
const RAISES = 12;

function crossedOver(net: Net): Over[] {
  const out: Over[] = [];
  const roads = net.ways.filter((w) => w.k === 'road' && w.pts.length > 1 && !isUnderground(w) && !w.tags[SUNK_TAG]);
  const boxes = roads.map(boxOf);
  roads.forEach((b, n) => {
    if (!isDeck(b) || RESORT_DRIVES.has(b.cls)) return;
    const mine = new Set(b.nodes);
    roads.forEach((o, m) => {
      if (m === n || o.cls === 'service' || !touchesBox(boxes[n], boxes[m]) || (isDeck(o) && levelOf(o) >= levelOf(b)) || o.nodes.some((q) => mine.has(q))) return;
      for (let i = 1; i < b.pts.length; i++) {
        for (let j = 1; j < o.pts.length; j++) {
          const [p, q, r, s] = [b.pts[i - 1], b.pts[i], o.pts[j - 1], o.pts[j]];
          if (!segmentsCross(p, q, r, s)) continue;
          const f = side(r, s, p) / (side(r, s, p) - side(r, s, q));
          const g = side(p, q, r) / (side(p, q, r) - side(p, q, s));
          out.push({ a: b.nodes[i - 1], b: b.nodes[i], f, deck: deckHeight(b), c: o.nodes[j - 1], d: o.nodes[j], g, low: isDeck(o) ? deckHeight(o) : 0 });
        }
      }
    });
  });
  return out;
}

/** Lifts what is too low (`higher`, by node); whether anything was. */
function clearing(over: readonly Over[], up: ReadonlyMap<number, number>, down: ReadonlyMap<number, number>, higher: Map<number, number>): boolean {
  let any = false;
  const at = (n: number, least: number): number => Math.max(least, (up.get(n) ?? 0) - (down.get(n) ?? 0));
  const under = (o: Over): number => at(o.c, o.low) * (1 - o.g) + at(o.d, o.low) * o.g;
  const tied = over.filter((o) => !o.tied && o.was !== undefined && under(o) > o.was + 0.5);
  if (tied.length) {
    // one at a time: the others may have gone up only because of it
    tied.sort((p, q) => under(q) - q.was! - (under(p) - p.was!) || p.a - q.a || p.c - q.c)[0].tied = true;
    for (const o of over) o.was = undefined;
    higher.clear();
    return true;
  }
  for (const o of over) {
    if (o.tied) continue;
    const [ha, hb] = [at(o.a, o.deck), at(o.b, o.deck)];
    const beneath = under(o);
    if (ha * (1 - o.f) + hb * o.f - beneath >= TOO_LOW_M) continue;
    o.was ??= beneath;
    const need = beneath + DECK_PER_LAYER_M;
    for (const n of [o.a, o.b]) if (need > (higher.get(n) ?? 0) + 0.01) {
      higher.set(n, need);
      any = true;
    }
  }
  return any;
}

function solveHeights(net: Net): void {
  for (const k of ['road', 'rail'] as const) {
    const blocked = new Set<number>();
    let up: Map<number, number>;
    let down: Map<number, number>;
    const higher = new Map<number, number>();
    const over = k === 'road' ? crossedOver(net) : [];
    for (let tries = 0; ; tries++) {
      up = spread(net, k, 1, blocked, undefined, higher);
      down = spread(net, k, -1, blocked);
      const more = k === 'road' ? unlanded(net, k, up, blocked) : [];
      for (const id of more) blocked.add(id);
      const raised = tries < RAISES && clearing(over, up, down, higher);
      if (!more.length && !raised) break;
    }
    for (const id of [...blocked].sort((a, b) => a - b)) net.flat.add(id);
    if (k === 'rail' && net.level.length) up = landRail(net);
    const into = k === 'road' ? net.h : net.hr;
    // The net of the two reaches: where a deck and a trench both reach a node (they are within about 130 m of each other) the
    // heights still change smoothly, at most twice the grade; everywhere else the grade limit holds exactly.
    for (const n of [...new Set([...up.keys(), ...down.keys()])].sort((a, b) => a - b)) into.set(n, (up.get(n) ?? 0) - (down.get(n) ?? 0));
  }
  if (!net.level.length) return;
  for (const w of net.ways) {
    if (w.k !== 'rail' || isDeck(w) || isUnderground(w)) continue;
    w.nodes.forEach((n, i) => {
      const s = sunkInRoad(net.level, w.pts[i]);
      if (s > 0) net.hr.set(n, Math.max(0, (net.hr.get(n) ?? 0)) - s);
    });
  }
}

/** Heights of a way's own nodes. */
export const heightsOf = (net: Net, w: ChunkWay): number[] => {
  if (net.under.has(w.id)) return w.nodes.map(() => -UNDER_M);
  if (w.tags[SUNK_TAG]) return w.pts.map((p) => -depthAt(w.tags[SUNK_TAG], p[1]));
  if (net.flat.has(w.id)) return w.nodes.map(() => 0);
  if (isDeck(w)) return w.nodes.map((n) => (w.k === 'road' ? Math.max(deckHeight(w), net.h.get(n) ?? 0) : deckHeight(w)));
  if (isUnderground(w)) return w.nodes.map(() => -trenchDepth(w));
  const m = w.k === 'rail' ? net.hr : net.h;
  return w.nodes.map((n) => m.get(n) ?? 0);
};

/** Every place of a way whose height is known, in order: its nodes, and its knots. */
export function stationsOf(net: Net, w: ChunkWay): { n: number; t: number; p: XZ; h: number }[] {
  const hs = heightsOf(net, w);
  const out = w.nodes.map((n, i) => ({ n, t: i, p: w.pts[i], h: hs[i] }));
  const knots = net.knots.get(w.id);
  if (!knots?.length) return out;
  return [...out, ...knots.map((k) => ({ ...k, h: net.h.get(k.n) ?? 0 }))].sort((a, b) => a.t - b.t);
}
/** How high a way is at a place along it, counted in its nodes. */
export function heightAt(net: Net, w: ChunkWay): (t: number) => number {
  if (!net.knots.get(w.id)?.length) {
    const hs = heightsOf(net, w);
    return (t) => atT(hs, t);
  }
  const at = stationsOf(net, w);
  return (t) => {
    let i = 0;
    while (i < at.length - 2 && at[i + 1].t <= t) i++;
    const [a, b] = [at[i], at[i + 1]];
    return a.h + (b.h - a.h) * ((t - a.t) / (b.t - a.t));
  };
}
/** Whether a way is off the ground anywhere, up or down. */
export const offGround = (net: Net, w: ChunkWay): boolean => stationsOf(net, w).some((s) => Math.abs(s.h) > 0.05);

// ---------------------------------------------------------------- pairs

/** For each segment of `a` the nearest of the other side's pieces, and how far it is. */
function besideEach(a: ChunkWay, best: { id: number; gap: number[] }, facing: readonly ChunkWay[]): { gap: number[]; by: number[] } {
  const gap = [...best.gap];
  const by = gap.map(() => best.id);
  for (const b of facing) {
    if (b.id === best.id) continue;
    for (let i = 0; i < gap.length; i++) {
      const g = minDistToPolyline(mid(a.pts[i], a.pts[i + 1]), b.pts);
      if (g < gap[i] - 1e-6) [gap[i], by[i]] = [g, b.id];
    }
  }
  return { gap, by };
}

const ARTERIAL = new Set(['primary', 'secondary', 'tertiary', 'trunk']);
export const MAX_MEDIAN_PAIR_M = 120;
export const MAX_COUPLET_PAIR_M = 260;

function findPairs(net: Net): void {
  const oneWay = net.ways.filter((w) => w.k === 'road' && w.tags.oneway === 'yes' && !isLink(w) && !isUnderground(w) && w.pts.length >= 2 && (ARTERIAL.has(w.cls) || w.cls === 'motorway'));
  const chords = new Map(oneWay.map((w) => [w, chord(w)]));
  const boxes = new Map(oneWay.map((w) => [w, boxOf(w)]));
  for (const a of oneWay) {
    const ca = chords.get(a)!;
    const ends = [mid(a.pts[0], a.pts[1]), mid(a.pts[a.pts.length - 2], a.pts[a.pts.length - 1])];
    let bestSame: { id: number; gap: number[]; mean: number } | undefined;
    const facing: ChunkWay[] = [];
    const mine = boxes.get(a)!;
    let bestOther: { id: number; gap: number[]; mean: number } | undefined;
    for (const b of oneWay) {
      if (b.id === a.id) continue;
      const cb = chords.get(b)!;
      if (ca[0] * cb[0] + ca[1] * cb[1] > -0.5) continue;
      const sameName = !!a.tags.name && a.tags.name === b.tags.name;
      const maxGap = sameName ? MAX_MEDIAN_PAIR_M : MAX_COUPLET_PAIR_M;
      if (!sameName && (!a.tags.name || !b.tags.name || a.cls === 'motorway')) continue;
      const box = boxes.get(b)!;
      // (a piece that lies beside a part of it only is no partner for the whole, but it is what that part goes by)
      if (sameName && box[0] < mine[2] + maxGap && box[2] > mine[0] - maxGap && box[1] < mine[3] + maxGap && box[3] > mine[1] - maxGap) facing.push(b);
      if (ends.some(([x, z]) => x < box[0] - maxGap || x > box[2] + maxGap || z < box[1] - maxGap || z > box[3] + maxGap)) continue; // (an end of it is too far off already)
      const g = pairGaps(a, b, maxGap);
      if (!g) continue;
      const mean = g.reduce((u, v) => u + v, 0) / g.length;
      const slot = sameName ? bestSame : bestOther;
      if (!slot || mean < slot.mean || (mean === slot.mean && b.id < slot.id)) {
        if (sameName) bestSame = { id: b.id, gap: g, mean };
        else bestOther = { id: b.id, gap: g, mean };
      }
    }
    // A long half beside many short pieces has no one partner for its whole length, but its pieces have: without them the median was brick on the far
    // half of the gap and bare ground on this one (7 km of it: Valley View, Sands, Frank Sinatra, Desert Inn; 12-28).
    if (!bestSame && facing.length) {
      const beside = besideEach(a, { id: facing[0].id, gap: pairGaps(a, facing[0], Infinity)! }, facing);
      if (beside.gap.some((g) => g <= 2 * MEDIAN_MAX_M)) bestSame = { id: beside.by[beside.by.length >> 1], gap: beside.gap, mean: 0 };
    }
    if (bestSame) net.pair.set(a.id, { id: bestSame.id, ...besideEach(a, bestSame, facing), facing: facing.map((b) => b.id) });
    else if (bestOther && ARTERIAL.has(a.cls)) net.couplet.set(a.id, { id: bestOther.id, gap: bestOther.gap });
  }
}

// ---------------------------------------------------------------- which primitive

const TERMINAL_RE = /(departures|arrivals|terminal\b|curb)/i;

/** Total turning of a way in degrees. */
export function totalTurnDeg(w: ChunkWay): number {
  let total = 0;
  for (let i = 1; i < w.pts.length - 1; i++) {
    const a = dir(w.pts[i - 1], w.pts[i]);
    const b = dir(w.pts[i], w.pts[i + 1]);
    total += Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1])));
  }
  return (total * 180) / Math.PI;
}

export const LOOP_MIN_TURN_DEG = 150;
export const LOOP_MAX_LEN_M = 900;
export const BRAIDED_MIN_LEN_M = 600;

/** P7 flyover (a ramp on a deck), P6 loop (turns 150 degrees or more inside 900 m), P4 diamond ramp (signalised terminal), P8 braided (600 m or more between two mainline nodes), else P5. */
function linkPrim(w: ChunkWay, net: Net, deck: boolean): Prim {
  if (deck) return 'P7';
  const len = arcLengths(w.pts)[w.pts.length - 1];
  if (totalTurnDeg(w) >= LOOP_MIN_TURN_DEG && len <= LOOP_MAX_LEN_M) return 'P6';
  const ends = [w.nodes[0], w.nodes[w.nodes.length - 1]];
  if (ends.some((n) => net.feats.get(n)?.tags.highway === 'traffic_signals')) return 'P4';
  const onMain = (n: number): boolean => (net.nodeWays.get(n) ?? []).some((id) => {
    const o = net.byId.get(id)!;
    return o.id !== w.id && (o.cls === 'motorway' || o.cls === 'trunk');
  });
  if (len >= BRAIDED_MIN_LEN_M && ends.every(onMain)) return 'P8';
  return 'P5';
}

export function primOf(w: ChunkWay, net: Net): Prim {
  if (w.k === 'rail') return 'P20';
  const deck = isDeck(w);
  if (isUnderground(w)) return 'P13';
  if (isLink(w)) return linkPrim(w, net, deck);
  if (w.cls === 'motorway' || w.cls === 'trunk') return deck ? 'P2' : 'P1';
  if (w.tags.name && TERMINAL_RE.test(w.tags.name) && (isPassage(w) || deck || w.cls !== 'residential')) return 'P14';
  if (deck && (w.cls === 'primary' || w.cls === 'secondary' || w.cls === 'tertiary' || w.cls === 'unclassified' || w.cls === 'residential')) return 'P3';
  if (net.pair.has(w.id)) return 'P9';
  if (net.couplet.has(w.id)) return 'P12';
  if ((w.cls === 'primary' || w.cls === 'secondary') && w.tags.oneway !== 'yes') return 'P10';
  return 'P11';
}
