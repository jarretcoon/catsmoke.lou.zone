// Cross-sections: from a way's tags (and its dual-carriageway or couplet partner) to the Band lists the ribbon sweeps.
// The per-segment values (lanes, median, width) are arrays aligned to the way's original segments, so a straight span is the
// two-node case and a bend with three nodes just has two values (the test list C1 and C3).
import { BALLAST_BASE_W, BALLAST_H, BALLAST_TOP_W, BARRIER_H, BARRIER_W, CURB_H, CURB_TOP_M, DEFAULT_LANES, DECK_THICK_M, GAUGE_M, LANE_M, LOCAL_LANE_M, MEDIAN_DEFAULT_M, MEDIAN_LAP_M, MEDIAN_MAX_M, MEDIAN_MIN_M, PARAPET_H, PARAPET_W, PARKING_M, RAIL_H, RAIL_HEAD_W, RESIDENTIAL_W, SERVICE_W, SHOULDER_IN_M, SHOULDER_OUT_M, SIDEWALK_M, TUBE_CLEAR_M } from './consts.ts';
import { SUNK_SHOULDER_M, SUNK_TAG } from './sunk.ts';
import type { Band } from './mesh.ts';
import type { Net } from './network.ts';
import { isDeck, isUnderground } from './network.ts';
import type { ChunkWay, Prim } from './types.ts';

/**
 * How far under its true height a road's surface lies, by millimetres. Where two roads overlap at a junction the one with more lanes is on top
 * and a turn lane underneath, so two surfaces never fight for the same pixels and a side road's edge lines never cross the through lanes.
 */
const LINK_SUNK_M = 0.004;
const stackOf = (w: ChunkWay, lanes: number, turnLane: boolean): number => (isUnderground(w) ? 0 : Math.max(0, 8 - lanes) * 0.001 + (w.id % 3) * 0.0004 + (turnLane ? LINK_SUNK_M : 0));
/** A freeway's shoulder lies under every lane (and over a corner's asphalt, corners.ts): at each on and off ramp the ramp's lay across the freeway's lanes as a grey band, and the freeway's across the ramp's (12-28). */
const SHOULDER_SUNK_M = 0.014;

export interface SegSpec {
  lanes: number;
  /** Asphalt width in metres (all lanes, parking and turn lane included). */
  width: number;
  /** Space between this carriageway's left curb and the partner's, 0 when there is none. */
  median: number;
  oneway: boolean;
  /** A lane down the middle for the left turns of both ways. */
  centreTurn: boolean;
  /** How many of the lanes run with the way; the rest (but for the one in the middle) run against it. */
  forward: number;
  sidewalkL: boolean;
  sidewalkR: boolean;
}

const num = (v: string | undefined): number | undefined => {
  if (v === undefined) return undefined;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : undefined;
};

export function lanesOf(w: ChunkWay): number {
  const t = num(w.tags.lanes);
  if (t !== undefined && t >= 1) return Math.round(t);
  const f = num(w.tags['lanes:forward']);
  const b = num(w.tags['lanes:backward']);
  if (f !== undefined || b !== undefined) return (f ?? 0) + (b ?? 0) + (num(w.tags['lanes:both_ways']) ?? 0) || 2;
  const base = w.cls.replace('_link', '');
  const d = DEFAULT_LANES[base] ?? 2;
  return w.tags.oneway === 'yes' ? Math.max(1, Math.ceil(d / (w.cls === 'residential' ? 2 : 1))) : d;
}

/**
 * Which of a two-way road's lanes run with the way, which against it, and whether one down the middle is for left turns. A street that widens for a turn
 * pocket has more lanes one way than the other; by halves, the yellow line ran down the middle of a lane and cars came toward each other in it (12-28).
 * An odd number of lanes the map says no more about is a street with a turn lane.
 */
export function lanesEachWay(w: ChunkWay, lanes: number): { forward: number; back: number; turn: boolean } {
  const [f, b] = [num(w.tags['lanes:forward']), num(w.tags['lanes:backward'])];
  const middle = w.tags['lanes:both_ways'] === '1' ? 1 : 0;
  const forward = f ?? (b === undefined ? undefined : lanes - middle - b);
  if (forward !== undefined && forward >= 1 && lanes - middle - forward >= 1 && (b === undefined || forward + middle + b === lanes)) return { forward, back: lanes - middle - forward, turn: middle === 1 };
  const turn = lanes >= 3 && (middle === 1 || lanes % 2 === 1);
  const each = lanes - (turn ? 1 : 0);
  const half = Math.max(1, Math.floor(each / 2));
  return { forward: half, back: each - half, turn };
}

function widthOf(w: ChunkWay, prim: Prim, lanes: number): number {
  const tagged = num(w.tags.width);
  if (tagged !== undefined && tagged > 2) return tagged;
  switch (prim) {
    case 'P1':
    case 'P2':
    case 'P4':
    case 'P5':
    case 'P6':
    case 'P7':
    case 'P8':
      return Math.max(lanes * LANE_M, 4.9);
    case 'P9':
    case 'P10':
    case 'P12':
    case 'P14':
    case 'P3':
      return lanes * LANE_M;
    case 'P13':
      return lanes * LANE_M;
    default:
      // (from three lanes on there are lines on it, at LANE_M: narrower lanes had the cars of a wide drive on its lines)
      if (w.cls === 'service') return lanes >= 3 ? lanes * LANE_M : w.tags.lanes ? lanes * LOCAL_LANE_M : SERVICE_W;
      if (w.cls === 'residential' || w.cls === 'living_street') return w.tags.lanes ? lanes * LOCAL_LANE_M + 2 * PARKING_M : RESIDENTIAL_W;
      return Math.max(lanes * LANE_M, 2 * LOCAL_LANE_M) + (lanes <= 2 ? 2 * PARKING_M : 0);
  }
}

/** How wide a street's asphalt is before its network is known: a one-way one is taken for half of a divided road. */
export const asphaltOf = (w: ChunkWay): number => widthOf(w, w.tags.oneway === 'yes' ? 'P9' : w.cls === 'primary' || w.cls === 'secondary' ? 'P10' : 'P11', lanesOf(w));

/**
 * Which sides have a sidewalk. `separate` on the map: there is one, drawn as a way of its own, which the chunks do not carry, so it is built beside the road
 * like the others (Flamingo Road, Tropicana and Sahara Avenue had none until 12-27). Only the Boulevard's own are made elsewhere, wider: resortFronts.ts.
 */
function sidewalks(w: ChunkWay, prim: Prim): [boolean, boolean] {
  if (prim !== 'P3' && prim !== 'P9' && prim !== 'P10' && prim !== 'P11' && prim !== 'P12' && prim !== 'P14') return [false, false];
  const s = w.tags.sidewalk;
  const apart = w.tags.name !== 'South Las Vegas Boulevard';
  if (s === 'no' || s === 'none') return [false, false];
  if (s === 'separate') return [apart, apart];
  if (s === 'left') return [true, false];
  if (s === 'right') return [false, true];
  if (s === 'both' || s === 'yes') return [true, true];
  if (w.tags['sidewalk:left'] || w.tags['sidewalk:right']) {
    const has = (v: string | undefined): boolean => v === 'yes' || (v === 'separate' && apart);
    return [has(w.tags['sidewalk:left']), has(w.tags['sidewalk:right'])];
  }
  if (w.cls === 'service') return [false, false];
  return [true, true];
}

/** One SegSpec per original segment of the way. */
export function specsOf(w: ChunkWay, prim: Prim, net: Net): SegSpec[] {
  const lanes = lanesOf(w);
  const width = widthOf(w, prim, lanes);
  const [sl, sr] = sidewalks(w, prim);
  const oneway = w.tags.oneway === 'yes' || prim === 'P1' || prim === 'P2' || w.cls.endsWith('_link');
  const pair = prim === 'P9' ? net.pair.get(w.id) : undefined;
  const across = (i: number): number => {
    const partner = pair && net.byId.get(pair.by[i]);
    return partner ? widthOf(partner, 'P9', lanesOf(partner)) : width;
  };
  const ways = oneway ? { forward: lanes, turn: false } : lanesEachWay(w, lanes);
  const out: SegSpec[] = [];
  for (let i = 0; i < w.pts.length - 1; i++) {
    let median = 0;
    if (pair) median = Math.max(MEDIAN_MIN_M, pair.gap[i] - (width + across(i)) / 2);
    else if (prim === 'P9') median = MEDIAN_DEFAULT_M;
    if (median > MEDIAN_MAX_M) median = 0;
    out.push({ lanes, width, median, oneway, centreTurn: ways.turn, forward: ways.forward, sidewalkL: sl, sidewalkR: sr });
  }
  return out;
}

/**
 * How far left of its own middle line this half's median must reach at a point of it, to come up to the other half's. A segment has one
 * width for all of it, and where the two halves drift apart or together ground showed in the middle of the brick, up to 3 m of it (12-28).
 */
export function medianReach(w: ChunkWay, prim: Prim, net: Net): ((x: number, z: number) => number) | undefined {
  const pair = prim === 'P9' ? net.pair.get(w.id) : undefined;
  if (!pair) return undefined;
  const half = widthOf(w, prim, lanesOf(w)) / 2;
  const others = [...new Set([...pair.by, ...pair.facing])].flatMap((id) => net.byId.get(id) ?? []).map((by) => ({ pts: by.pts, half: widthOf(by, 'P9', lanesOf(by)) / 2 }));
  return (x, z) => {
    let gap = Infinity;
    for (const by of others) for (let k = 0; k + 1 < by.pts.length; k++) {
      const [ax, az] = by.pts[k];
      const [dx, dz] = [by.pts[k + 1][0] - ax, by.pts[k + 1][1] - az];
      const f = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
      // beside it, not past its end: there the width its segment has is all that is known
      if (f < (k ? -0.5 : 0) || f > (k + 2 < by.pts.length ? 1.5 : 1)) continue;
      const g = Math.max(0, Math.min(1, f));
      gap = Math.min(gap, Math.hypot(x - ax - dx * g, z - az - dz * g) - half - by.half);
    }
    return gap <= 1.5 * MEDIAN_MAX_M ? half + gap / 2 + MEDIAN_LAP_M : 0; // (its mean over the segment is within the limit)
  };
}

// ---------------------------------------------------------------- bands

const top = (o0: number, o1: number, y: number, mat: string): Band => ({ o0, y0: y, o1, y1: y, mat });
/** (the map says which freeways are concrete: US 95, and the bridges of Interstate 15) */
const roadMat = (s: SegSpec, prim: Prim, w: ChunkWay): string => {
  const uneven = !s.oneway && s.lanes > 2 && s.forward * 2 !== s.lanes - (s.centreTurn ? 1 : 0);
  return `road/${prim}/${s.oneway ? 'one' : s.centreTurn ? 'two-turn' : 'two'}/${s.lanes}${uneven ? `/f${s.forward}` : ''}${/^(motorway|trunk)/.test(w.cls) && w.tags.surface?.startsWith('concrete') ? '/concrete' : ''}`;
};

/** The cross-section of one segment, left to right is increasing o, in the order the windings need (see mesh.ts sweep). */
export function bandsOf(prim: Prim, s: SegSpec, w: ChunkWay): Band[] {
  const a = s.width / 2;
  const bands: Band[] = [];
  // a turn lane in town is a ramp to the generator, but it has curbs, not a freeway's shoulders
  const inTown = w.cls.endsWith('_link') && w.cls !== 'motorway_link' && w.cls !== 'trunk_link' && !isDeck(w);
  const freeway = !inTown && (prim === 'P1' || prim === 'P2' || prim === 'P4' || prim === 'P5' || prim === 'P6' || prim === 'P7' || prim === 'P8');
  if (prim === 'P20') return railBands(w);
  if (prim === 'P13') return tubeBands(s, a, isUnderground(w) && w.tags.cutting === 'yes' && w.tags.tunnel !== 'yes');
  // between a tunnel's own walls there is room for no more than a strip of shoulder
  if (w.tags[SUNK_TAG]) return [top(-a - SUNK_SHOULDER_M, -a, 0, 'shoulder'), top(-a, a, -stackOf(w, s.lanes, inTown), roadMat(s, prim, w)), top(a, a + SUNK_SHOULDER_M, 0, 'shoulder')];
  // right side (negative offsets)
  if (freeway) {
    const so = prim === 'P5' || prim === 'P6' || prim === 'P8' ? SHOULDER_IN_M + 0.6 : SHOULDER_OUT_M;
    bands.push(top(-a - so, -a, -SHOULDER_SUNK_M, 'shoulder'));
  } else if (s.sidewalkR) {
    const sw = prim === 'P14' ? SIDEWALK_M * 2 : SIDEWALK_M;
    bands.push(top(-a - sw, -a, CURB_H, 'sidewalk'));
    bands.push({ o0: -a, y0: CURB_H, o1: -a, y1: 0, mat: 'curb', wall: true });
  } else {
    bands.push({ o0: -a, y0: CURB_H, o1: -a, y1: 0, mat: 'curb', wall: true });
  }
  bands.push(top(-a, a, -stackOf(w, s.lanes, inTown), roadMat(s, prim, w)));
  // left side (positive offsets)
  if (freeway) bands.push(top(a, a + SHOULDER_IN_M, -SHOULDER_SUNK_M, 'shoulder'));
  else {
    bands.push({ o0: a, y0: 0, o1: a, y1: CURB_H, mat: 'curb', wall: true });
    // a planted median has its concrete curb along the lanes: its top shows from above, where the face alone does not
    if (prim === 'P9' && s.median > 0) bands.push(top(a, a + CURB_TOP_M, CURB_H, 'curb'), top(a + CURB_TOP_M, a + s.median / 2 + MEDIAN_LAP_M, CURB_H, 'median'));
    else if (s.sidewalkL) bands.push(top(a, a + SIDEWALK_M, CURB_H, 'sidewalk'));
  }
  return bands;
}

export function extent(bands: Band[]): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const b of bands) {
    lo = Math.min(lo, b.o0, b.o1);
    hi = Math.max(hi, b.o0, b.o1);
  }
  return [lo, hi];
}

/** How far a deck's slab reaches out past the girder under it, at the slab and at the girder's foot, for a deck `wide` metres across. */
export const overhang = (wide: number): readonly [number, number] => {
  const out = Math.min(1.1, wide * 0.1);
  return [out, out + Math.min(0.5, wide * 0.03)];
};
const SLAB_T = 0.32;
/**
 * What turns a surface into a deck: the edge of a thin slab, its underside out to the girder, the girder's leaning side, and the girder's bottom facing
 * down; then the same up the other side. (The bridges of Interstate 15 at the Strip are concrete box girders like that.)
 */
export function deckBands(bands: Band[]): Band[] {
  const [lo, hi] = extent(bands);
  const [slab, foot] = overhang(hi - lo);
  const [top, low] = [-SLAB_T, -DECK_THICK_M];
  const mat = 'deck';
  return [
    { o0: hi, y0: 0, o1: hi, y1: top, mat, wall: true },
    { o0: hi, y0: top, o1: hi - slab, y1: top, mat },
    { o0: hi - slab, y0: top, o1: hi - foot, y1: low, mat, wall: true },
    { o0: hi - foot, y0: low, o1: lo + foot, y1: low, mat },
    { o0: lo + foot, y0: low, o1: lo + slab, y1: top, mat, wall: true },
    { o0: lo + slab, y0: top, o1: lo, y1: top, mat },
    { o0: lo, y0: top, o1: lo, y1: 0, mat, wall: true },
  ];
}

/** A tunnel tube (road, two inner walls, ceiling) or an open trench (road and retaining walls that reach the ground). */
function tubeBands(s: SegSpec, a: number, trench: boolean): Band[] {
  const mat = `road/P13/${s.oneway ? 'one' : 'two'}/${s.lanes}`;
  const out: Band[] = [top(-a, a, 0, mat)];
  if (trench) {
    out.push({ o0: a, y0: 0, o1: a, y1: 0, mat: 'wall', toGround: true, wall: true }, { o0: -a, y0: 0, o1: -a, y1: 0, mat: 'wall', toGround: true, wall: true });
    return out;
  }
  out.push({ o0: a, y0: 0, o1: a, y1: TUBE_CLEAR_M, mat: 'wall', wall: true }, { o0: -a, y0: TUBE_CLEAR_M, o1: -a, y1: 0, mat: 'wall', wall: true }, { o0: a, y0: TUBE_CLEAR_M, o1: -a, y1: TUBE_CLEAR_M, mat: 'ceiling' });
  return out;
}

function railBands(_w: ChunkWay): Band[] {
  const b = BALLAST_BASE_W / 2;
  const t = BALLAST_TOP_W / 2;
  const bands: Band[] = [
    { o0: -b, y0: 0, o1: -t, y1: BALLAST_H, mat: 'ballast' },
    top(-t, t, BALLAST_H, 'ballast'),
    { o0: t, y0: BALLAST_H, o1: b, y1: 0, mat: 'ballast' },
  ];
  for (const side of [-1, 1]) {
    const c = side * (GAUGE_M / 2 + RAIL_HEAD_W / 2);
    const y0 = BALLAST_H + 0.02;
    bands.push({ o0: c - RAIL_HEAD_W / 2, y0, o1: c - RAIL_HEAD_W / 2, y1: y0 + RAIL_H, mat: 'rail', wall: true }, top(c - RAIL_HEAD_W / 2, c + RAIL_HEAD_W / 2, y0 + RAIL_H, 'rail'), { o0: c + RAIL_HEAD_W / 2, y0: y0 + RAIL_H, o1: c + RAIL_HEAD_W / 2, y1: y0, mat: 'rail', wall: true });
  }
  return bands;
}

/** Cross-section of a free-standing wall: barrier (P17) or bridge parapet, centred on offset c. */
export function wallBands(c: number, kind: 'barrier' | 'parapet'): Band[] {
  const hw = (kind === 'barrier' ? BARRIER_W : PARAPET_W) / 2;
  const h = kind === 'barrier' ? BARRIER_H : PARAPET_H;
  const mat = kind === 'barrier' ? 'barrier' : 'parapet';
  return [
    { o0: c - hw, y0: 0, o1: c - hw, y1: h, mat, wall: true },
    { o0: c - hw, y0: h, o1: c + hw, y1: h, mat },
    { o0: c + hw, y0: h, o1: c + hw, y1: 0, mat, wall: true },
  ];
}
