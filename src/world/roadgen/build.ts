// buildDistrict: chunks in, one pure district out (meshes, entities, colliders, dressing). No Math.random, no clock, no globals:
// the result is a function of (chunks, cut, ground, origin, seed) and nothing else (rebuild rules 2 and 3).
import { ADV_SIGN_1_M, ADV_SIGN_HALF_M, BALLAST_H, BARRIER_H, BARRIER_W, CROSSING_GATE_OFFSET_M, DECK_THICK_M, GANTRY_H_M, LANE_M, PARAPET_W, PIER_SPACING_M, PIER_W, POLE_H_M, POLE_SPACING_M, SHOULDER_IN_M, SHOULDER_OUT_M, SIGN_PANEL_H_M } from './consts.ts';
import { SUNK_TAG } from './sunk.ts';
import { buildCorners } from './corners.ts';
import { DRIVE_FLARE_M, FREEWAY_FLARE_M, carriedOn, clipCurve, knotted, rounded, type Curve, type CurvePiece, type Ends } from './curve.ts';
import { arcLengths, atT, dir, dist, left, pointAt, rowsOf, type Piece } from './geom.ts';
import { bar, box, Out, panel, post, sweep, type Band, type Mesh } from './mesh.ts';
import { heightAt, heightsOf, isDeck, isLink, isUnderground, netSteps, offGround, primOf, stationsOf, whole, type Net } from './network.ts';
import { bandsOf, deckBands, extent, medianReach, specsOf, wallBands, type SegSpec } from './section.ts';
import { SIGNAL_HEAD, SIGNAL_PLATE, signalPhases } from './signals.ts';
import { splitsApart } from './splits.ts';
import { cellUV, normRef, rowsFor } from './signs.ts';
import type { BuildInput, ChunkNode, ChunkWay, District, Entity, Prim, Rect, XZ } from './types.ts';
import { pavedNear } from './paved.ts';
import { columnOf, GUARD_M, pier, raise, slabsOf, standsInLane, support, type Course, type End, type Slabs } from './raised.ts';

export const LOOP_BANK = 0.04; // superelevation of loop ramps (estimate: 4 percent)

function hash32(s: string, seed: number): number {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}
/** A number in [0, 1) that depends only on (seed, id): the seeded dressing, never geometry. */
const dress01 = (id: string, seed: number): number => hash32(id, seed) / 4294967296;

/** Flattens the chunk sets; one way (or tagged node) may be carried by exactly one chunk of exactly one set. */
const nets: { chunks: unknown; net: Net }[] = [];
/** The road network of some chunks. What is drawn, the lanes and the paving of one tile all start from the same one, so the last few are kept. */
export const netOf = (sets: BuildInput['sets']): Net => whole(netOfSteps(sets));
/** The same a piece at a time, for a builder on the page's own thread: whoever asks for the network of these chunks after it has it ready. */
export function* netOfSteps(sets: BuildInput['sets']): Generator<string, Net, void> {
  const only = sets.length === 1 ? sets[0].chunks : null;
  const had = only && nets.find((n) => n.chunks === only);
  if (had) return had.net;
  const { ways, feats } = gather(sets);
  const apart = splitsApart(ways);
  const net = yield* netSteps(apart.ways, feats);
  net.splits = apart.splits;
  net.mapped = ways;
  if (only) nets.unshift({ chunks: only, net });
  nets.length = Math.min(nets.length, 4);
  return net;
}

export function gather(sets: BuildInput['sets']): { ways: ChunkWay[]; feats: ChunkNode[] } {
  const ways: ChunkWay[] = [];
  const feats: ChunkNode[] = [];
  const wayOwner = new Map<number, string>();
  const nodeOwner = new Map<number, string>();
  for (const set of sets) {
    set.chunks.forEach((c, ci) => {
      const who = `${set.id}#${ci}`;
      for (const w of c.ways) {
        const prev = wayOwner.get(w.id);
        if (prev !== undefined) throw new Error(`way/${w.id} is carried twice: by chunk set ${prev} and by chunk set ${who} (one way, one owner)`);
        wayOwner.set(w.id, who);
        ways.push(w);
      }
      for (const n of c.nodes) {
        const prev = nodeOwner.get(n.id);
        if (prev !== undefined) throw new Error(`node/${n.id} is carried twice: by chunk set ${prev} and by chunk set ${who} (one node, one owner)`);
        nodeOwner.set(n.id, who);
        feats.push(n);
      }
    });
  }
  return { ways, feats };
}

const cmpStr = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const halfWidth = (net: Net) => (w: ChunkWay): number => (specsOf(w, primOf(w, net), net)[0]?.width ?? 0) / 2;

const endsMade = new WeakMap<Net, Map<number, Ends>>();
/** What each road goes on to at its two ends, and the line it is cut along there. */
export function goesOnTo(net: Net): Map<number, Ends> {
  let e = endsMade.get(net);
  if (!e) endsMade.set(net, (e = carriedOn(net.ways, halfWidth(net), net.splits)));
  return e;
}

/** Whether a way comes nowhere near a rectangle. Its line is never outside the points the map has for it: a rounded bend lies inside its corner. */
function nowhereNear(pts: readonly XZ[], [x0, z0, x1, z1]: Rect): boolean {
  const past = 2;
  let [ax, az, bx, bz] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of pts) {
    if (x < ax) ax = x;
    if (x > bx) bx = x;
    if (z < az) az = z;
    if (z > bz) bz = z;
  }
  return bx < x0 - past || ax > x1 + past || bz < z0 - past || az > z1 + past;
}

/**
 * The one centre line of each way, which the road surface, its paint and the traffic lanes (paths.ts) all come from: a street's bends are rounded and it spreads to meet a wider road it carries on into. Rail
 * stays as mapped, and so do a freeway's curves, which are drawn finely already; it spreads like a street.
 */
export function drawnLines(net: Net, knots: Net['knots'] = net.knots): (w: ChunkWay, rect: Rect | undefined) => CurvePiece[] {
  const halfOf = halfWidth(net);
  const carried = goesOnTo(net);
  const drawn = (w: ChunkWay, rect: Rect | undefined): CurvePiece[] => {
    if (w.k !== 'road' || isUnderground(w)) return clipCurve({ pts: w.pts, t: w.pts.map((_, i) => i), wide: w.pts.map(() => 0) }, rect, w.pts);
    const ends: Ends = carried.get(w.id) ?? { half: halfOf(w) };
    // (with a point where its height is worked out between the map's own: levels.ts)
    const cut = (curve: Curve): CurvePiece[] => clipCurve(knotted(curve, knots.get(w.id)), rect, w.pts);
    if (/^(motorway|trunk)/.test(w.cls)) return cut(rounded(w.pts, { ...ends, over: FREEWAY_FLARE_M }, () => true));
    // a bend is rounded where this road has the node to itself, or shares it only with the one way that carries it on; a signal, stop or
    // crossing holds its node, because what stands there is placed from the map's own point
    const n = w.pts.length;
    // (one that climbs is not rounded, for its grade is worked from the mapped points, and a parking aisle's corner is not worth its triangles, but they spread like the others)
    const mapped = w.cls === 'service' || offGround(net, w);
    // (nor is its end, where the way that carries it on climbs and is not: they would meet beside each other)
    const climbsOn = (i: number): boolean => (i === 0 || i === n - 1) && net.nodeWays.get(w.nodes[i])!.some((id) => id !== w.id && net.byId.get(id)!.k === 'road' && offGround(net, net.byId.get(id)!));
    const held = (i: number): boolean => mapped || !!net.feats.get(w.nodes[i])?.tags.highway || (net.nodeWays.get(w.nodes[i])?.length ?? 0) > (i === 0 || i === n - 1 ? 2 : 1) || climbsOn(i);
    return cut(rounded(w.pts, w.cls === 'service' ? { ...ends, over: DRIVE_FLARE_M } : ends, held));
  };
  return (w, rect) => {
    // (of the streets for miles round, which every block goes through, few come into it)
    if (rect && nowhereNear(w.pts, rect)) return [];
    const pieces = drawn(w, rect);
    const ends = carried.get(w.id);
    if (!ends) return pieces;
    // the way's own two ends are cut along one line with what they meet there
    return pieces.map((p) => ({ ...p, intoMost: ends.intoMost, outOfMost: ends.outOfMost, into: p.t[0] < 1e-6 ? ends.into : undefined, outOf: p.t[p.t.length - 1] > w.pts.length - 1 - 1e-6 ? ends.outOf : undefined }));
  };
}

/**
 * The pavement as thick lines, [ax, az, bx, bz, half width] in world metres: every road on the ground, car park aisles too, from the same centre
 * lines and widths the surface is swept from, without building it. For what stands near a road this district does not draw. `deepest`: none that go lower than this.
 */
export function pavedLines(sets: BuildInput['sets'], cut: [number, number, number, number], deepest = -Infinity): number[][] {
  const net = netOf(sets);
  const half = halfWidth(net);
  const lines = drawnLines(net, new Map());
  const out: number[][] = [];
  for (const w of net.ways) {
    if (w.k !== 'road' || w.pts.length < 2 || isUnderground(w)) continue;
    // (by the heights the roads have by themselves: a street on its bank that was raised a little to the one beside it is no bridge)
    const hs = net.alone.get(w.id) ?? heightsOf(net, w);
    for (const piece of lines(w, cut)) {
      for (let i = 0; i + 1 < piece.pts.length; i++) {
        if (atT(hs, piece.t[i]) > 1 && atT(hs, piece.t[i + 1]) > 1) continue; // overhead: what stands under a bridge is not in it
        if (Math.min(atT(hs, piece.t[i]), atT(hs, piece.t[i + 1])) < deepest) continue;
        out.push([piece.pts[i][0], piece.pts[i][1], piece.pts[i + 1][0], piece.pts[i + 1][1], half(w) + (piece.wide[i] + piece.wide[i + 1]) / 2]);
      }
    }
  }
  return out;
}

/**
 * The streets a road's lane lines stop for, a straight piece at a time: [ax, az, bx, bz, half width, way, height above the ground] in world metres. A drive
 * or an alley is not one: the street's lines go on past its mouth.
 */
export function streetLines(sets: BuildInput['sets'], cut: [number, number, number, number]): Array<[number, number, number, number, number, number, number]> {
  const net = netOf(sets);
  const half = halfWidth(net);
  const lines = drawnLines(net);
  const out: Array<[number, number, number, number, number, number, number]> = [];
  for (const w of net.ways) {
    if (w.k !== 'road' || w.pts.length < 2 || isUnderground(w) || w.cls.startsWith('service')) continue;
    const high = heightAt(net, w);
    for (const p of lines(w, cut)) for (let i = 0; i + 1 < p.pts.length; i++) out.push([...p.pts[i], ...p.pts[i + 1], half(w), w.id, (high(p.t[i]) + high(p.t[i + 1])) / 2]);
  }
  return out;
}

export const buildDistrict = (input: BuildInput): District => whole(districtSteps(input));
/** The same a piece at a time, for a builder on the page's own thread. */
export function* districtSteps(input: BuildInput): Generator<string, District, void> {
  const net = yield* netOfSteps(input.sets);
  const seed = input.seed ?? 0;
  const first = net.ways[0]?.pts[0] ?? [0, 0];
  const origin = input.origin ?? (input.cut ? { x: (input.cut[0] + input.cut[2]) / 2, z: (input.cut[1] + input.cut[3]) / 2 } : { x: first[0], z: first[1] });
  const out = new Out(origin.x, origin.z, input.ground);
  let pieces = 0;
  let built = 0;
  const lines = drawnLines(net);
  const drawn: [ChunkWay, CurvePiece[]][] = [];
  for (const w of net.ways) {
    if (w.pts.length < 2) continue;
    const clipped = lines(w, input.cut);
    if (clipped.length) drawn.push([w, clipped]);
  }
  yield 'cut';
  const slabs = drawn.some(([w]) => climbs(net, w) || primOf(w, net) === 'P1') ? slabsNear(net, lines, input) : null;
  yield 'slabs';
  for (const [w, clipped] of drawn) {
    if (++built % 24 === 0) yield 'ways';
    for (const piece of clipped) {
      pieces++;
      buildPiece(out, net, w, piece, seed, slabs);
    }
  }
  const inCut = (x: number, z: number): boolean => !input.cut || (x >= input.cut[0] && x <= input.cut[2] && z >= input.cut[1] && z <= input.cut[3]);
  // the corners first: a signal mast asks where all the pavement is, the curb returns' too
  yield 'ways';
  buildCorners(out, net, halfWidth(net), lines, inCut);
  yield 'corners';
  buildSignals(out, net, seed, inCut);
  yield 'signals';
  buildCrossings(out, net, seed, inCut);
  if (input.signs !== false) buildExitSigns(out, net, seed, inCut);
  const parts = [...out.meshes.values()].filter((m) => m.idx.length > 0).sort((a, b) => cmpStr(a.id, b.id)).map((m) => m.toPart());
  const partIds = new Set(parts.map((p) => p.id));
  const colliders = out.colliders.filter((c) => partIds.has(c.part)).sort((a, b) => cmpStr(a.id, b.id));
  const entities = [...out.entities].sort((a, b) => cmpStr(a.id, b.id));
  let vertices = 0;
  let triangles = 0;
  for (const p of parts) {
    vertices += p.positions.length / 3;
    triangles += p.indices.length / 3;
  }
  return { id: input.id, seed, origin, cut: input.cut, parts, entities, colliders, raised: out.raised, dressing: out.dressing, stats: { ways: built, pieces, vertices, triangles } };
}

// ---------------------------------------------------------------- one way, one piece

function leftTurning(w: ChunkWay): boolean {
  let cross = 0;
  for (let i = 1; i < w.pts.length - 1; i++) {
    const a = dir(w.pts[i - 1], w.pts[i]);
    const b = dir(w.pts[i], w.pts[i + 1]);
    cross += a[0] * b[1] - a[1] * b[0];
  }
  return cross < 0;
}

/** Whether a road leaves the ground upwards somewhere. */
const climbs = (net: Net, w: ChunkWay): boolean => w.k === 'road' && !isUnderground(w) && !w.tags[SUNK_TAG] && stationsOf(net, w).some((s) => s.h > 0.05);

/** A way where it is drawn, for what stands under and beside it. */
function courseOf(net: Net, w: ChunkWay, piece: CurvePiece): Course {
  const prim = primOf(w, net);
  const specs = specsOf(w, prim, net);
  return {
    w,
    piece,
    hs: piece.t.map(heightAt(net, w)),
    deck: isDeck(w),
    tilt: prim === 'P6' ? (leftTurning(w) ? -LOOP_BANK : LOOP_BANK) : 0,
    edges: (j) => {
      const spec = specs[Math.min(specs.length - 1, Math.floor(Math.min(piece.t[j], piece.t[j + 1]) + 1e-9))];
      const [lo, hi] = extent(bandsOf(prim, spec, w));
      return { lo, hi, half: spec.width / 2 };
    },
  };
}

/** Every road surface in the district and a little past its edges: a ramp asks what lies beside it and under it. */
function slabsNear(net: Net, lines: ReturnType<typeof drawnLines>, input: BuildInput): Slabs {
  const past = 40;
  const wider: Rect | undefined = input.cut && [input.cut[0] - past, input.cut[1] - past, input.cut[2] + past, input.cut[3] + past];
  const courses: Course[] = [];
  for (const w of net.ways) {
    if (w.k !== 'road' || w.pts.length < 2 || isUnderground(w) || w.tags[SUNK_TAG]) continue;
    for (const piece of lines(w, wider)) courses.push(courseOf(net, w, piece));
  }
  return slabsOf(courses, (x, z) => input.ground.y(x, z));
}

/** What a deck comes to at each end of a piece: another deck shares one pier with it, which the first of the two has. */
function endsOf(net: Net, w: ChunkWay, piece: CurvePiece): [End, End] {
  const one = (t: number, last: boolean): End => {
    const i = last ? w.nodes.length - 1 : 0;
    if (Math.abs(t - i) > 1e-6) return last ? 'none' : 'pier'; // cut at the district's edge: the deck goes on
    const decks = (net.nodeWays.get(w.nodes[i]) ?? []).filter((id) => id !== w.id && net.byId.get(id)!.k === 'road' && isDeck(net.byId.get(id)!) && !net.flat.has(id));
    return !decks.length ? 'bank' : decks.every((id) => id > w.id) ? 'pier' : 'none';
  };
  return [one(piece.t[0], false), one(piece.t[piece.t.length - 1], true)];
}

function buildPiece(out: Out, net: Net, w: ChunkWay, piece: CurvePiece, seed: number, slabs: Slabs | null): void {
  const id = piece.whole ? `way/${w.id}` : `way/${w.id}#${piece.first}`;
  const prim = primOf(w, net);
  const specs = specsOf(w, prim, net);
  const hs = piece.t.map(heightAt(net, w));
  const segSpec = (j: number): SegSpec => specs[Math.min(specs.length - 1, Math.floor(Math.min(piece.t[j], piece.t[j + 1]) + 1e-9))];
  const rows = rowsOf(piece.pts, undefined, piece);
  for (const seg of rows) for (const r of seg) r.wide = atT(piece.wide, r.t);
  const deck = isDeck(w);
  const bands = (j: number): Band[] => {
    const b = bandsOf(prim, segSpec(j), w);
    return deck ? [...b, ...deckBands(b)] : b;
  };
  const tilt = prim === 'P6' ? (leftTurning(w) ? -LOOP_BANK : LOOP_BANK) : 0;
  const reach = medianReach(w, prim, net);
  sweep(out, id, rows, bands, hs, tilt, false, (j) => segSpec(j).width / 2, reach && ((r) => reach(r.x, r.z)));
  const s = arcLengths(piece.pts);
  const centre: number[][] = piece.pts.map((p, j) => [p[0], out.ground.y(p[0], p[1]) + hs[j], p[1]]);
  const spec0 = specs[0];
  const ent: Entity = {
    id,
    kind: w.k === 'rail' ? 'rail' : 'road',
    prim,
    role: w.k === 'rail' ? 'rail' : 'road',
    way: w.id,
    cls: w.cls,
    name: w.tags.name ?? '',
    ref: w.tags.ref ?? '',
    lanes: spec0.lanes,
    width: spec0.width,
    oneway: spec0.oneway,
    deck,
    underground: isUnderground(w),
    length: s[s.length - 1],
    centre,
  };
  out.entity(ent);
  const [lo, hi] = extent(bandsOf(prim, spec0, w));
  // Colliders: only what stands above the ground. Surfaces at grade are the ground's job.
  if (deck) {
    out.collide(id, 'deck', 0);
    for (const m of out.meshes.values()) if (m.entity === id && (m.material.startsWith('road/') || m.material === 'ballast')) out.collide(id, m.material, 1);
    if (slabs && w.k === 'road') support(out, id, courseOf(net, w, piece), lo, hi, endsOf(net, w, piece), slabs, out.raised);
    else {
      addSupports(out, id, piece, hs, lo, hi, s, slabs, w.id);
      addEdgeWalls(out, id, rows, segSpec, hs, prim, 'parapet', lo, hi);
    }
  } else if (prim === 'P1' && !w.tags[SUNK_TAG]) {
    // where the freeway climbs it has guard walls (raised.ts) instead
    const low = barrierRuns(out, w, rows, (j) => segSpec(j).width / 2 + SHOULDER_IN_M + BARRIER_W / 2, hs, slabs);
    if (low.length) addEdgeWalls(out, id, low, segSpec, hs, prim, 'barrier', lo, hi);
  } else if (prim === 'P13') {
    out.collide(id, 'wall', 0);
    out.collide(id, 'ceiling', 1);
  }
  if (slabs && climbs(net, w)) raise(out, id, courseOf(net, w, piece), slabs, out.raised);
  if (w.tags.lit === 'yes' && w.k === 'road' && !isUnderground(w)) addPoles(out, id, w, prim, piece, hs, s, segSpec, seed);
}

/** The stretches of a freeway that have the barrier beside them: not where it climbs, and not across the lanes of a road that joins. Each is listed as a wall. */
function barrierRuns(out: Out, w: ChunkWay, rows: ReturnType<typeof rowsOf>, at: (seg: number) => number, hs: number[], slabs: Slabs | null): ReturnType<typeof rowsOf> {
  const runs: ReturnType<typeof rowsOf> = [];
  for (const seg of rows) {
    const o = at(seg[0].seg);
    let run: (typeof seg)[number][] = [];
    for (let k = 0; k + 1 < seg.length; k++) {
      const [a, b] = [seg[k], seg[k + 1]];
      const [oa, ob] = [o + (a.wide ?? 0), o + (b.wide ?? 0)]; // (out with the road's edge where it spreads)
      const [ax, az, bx, bz] = [a.x + a.mx * oa, a.z + a.mz * oa, b.x + b.mx * ob, b.z + b.mz * ob];
      const [ha, hb] = [atT(hs, a.t), atT(hs, b.t)];
      const crossed = [0.1, 0.5, 0.9].some((f) => slabs?.at(ax + (bx - ax) * f, az + (bz - az) * f, w.id).some((s) => s.deep > 0.3 && Math.abs(s.y - out.ground.y(ax, az) - ha) < 1));
      if (Math.max(ha, hb) > GUARD_M + 0.3 || crossed) {
        if (run.length) runs.push(run);
        run = [];
        continue;
      }
      if (!run.length) run.push(a);
      run.push(b);
      const [ga, gb] = [out.ground.y(ax, az) + ha, out.ground.y(bx, bz) + hb];
      out.raised.walls.push(ax, az, bx, bz, BARRIER_W / 2, ga - 0.2, ga + BARRIER_H, gb - 0.2, gb + BARRIER_H);
    }
    if (run.length) runs.push(run);
  }
  return runs;
}

function addEdgeWalls(out: Out, id: string, rows: ReturnType<typeof rowsOf>, segSpec: (j: number) => SegSpec, hs: number[], prim: Prim, kind: 'barrier' | 'parapet', lo: number, hi: number): void {
  const wall = (j: number): Band[] => {
    if (kind === 'barrier') return wallBands(segSpec(j).width / 2 + SHOULDER_IN_M + BARRIER_W / 2, 'barrier');
    return [...wallBands(hi - PARAPET_W / 2, 'parapet'), ...wallBands(lo + PARAPET_W / 2, 'parapet')];
  };
  void prim;
  const eid = `${id}/${kind}`;
  sweep(out, eid, rows, wall, hs, 0, false, (j) => segSpec(j).width / 2);
  out.entity({ id: eid, kind, prim: 'P17', role: 'solid', way: Number(id.split('/')[1].split('#')[0]) });
  out.collide(eid, kind, 0);
}

/** What holds up a bridge for trains or for walkers. With the roads known (`slabs`), nothing of it stands in a lane, and all of it is solid. */
function addSupports(out: Out, id: string, piece: Piece, hs: number[], lo: number, hi: number, s: number[], slabs: Slabs | null, own: number): void {
  const len = s[s.length - 1];
  const interior = Math.max(0, Math.ceil(len / PIER_SPACING_M) - 1);
  const at: number[] = [0, len];
  for (let k = 1; k <= interior; k++) at.push((len * k) / (interior + 1));
  at.sort((a, b) => a - b);
  at.forEach((sa, k) => {
    const p = pointAt(piece.pts, s, sa);
    const t = p.seg + (s[p.seg + 1] > s[p.seg] ? (sa - s[p.seg]) / (s[p.seg + 1] - s[p.seg]) : 0);
    const h = atT(hs, t);
    const ground = out.ground.y(p.p[0], p.p[1]);
    const underside = h - DECK_THICK_M;
    const yaw = Math.atan2(p.d[1], p.d[0]);
    const end = k === 0 || k === at.length - 1;
    const eid = `${id}/${end ? 'abutment' : 'pier'}#${k}`;
    const mid = (lo + hi) / 2;
    const lat = left(p.d);
    const cx = p.p[0] + lat[0] * mid;
    const cz = p.p[1] + lat[1] * mid;
    const high = Math.max(0.5, underside);
    const wide = hi - lo + 0.6;
    // an abutment is one block across the whole bridge, a pier two columns: each a wall along its middle, half as thick as it is deep
    const blocks = end ? [{ x: cx, z: cz, deep: 1.6, wide, o: 0 }] : [-0.3, 0.3].map((f) => ({ x: cx + lat[0] * (hi - lo) * f, z: cz + lat[1] * (hi - lo) * f, deep: PIER_W, wide: PIER_W, o: (hi - lo) * f }));
    const clear = blocks.filter((q) => {
      const parts = Math.ceil(q.wide / 1.5);
      return !slabs || Array.from({ length: parts + 1 }, (_, i) => (i / parts - 0.5) * q.wide).every((o) => !standsInLane(slabs, own, q.x + lat[0] * o, q.z + lat[1] * o, high, q.deep / 2));
    });
    if (!clear.length) return;
    const m = out.mesh(eid, end ? 'abutment' : 'pier');
    if (!end) pier(m, { x: cx, z: cz, lat, y: ground, top: high }, hi - lo, 0, clear.map((q) => q.o), (x, z, y) => !!slabs?.at(x, z, own).some((o) => o.deep > -0.5 && o.y > y && o.y < ground + high - 1));
    for (const q of clear) {
      if (end) box(m, q.x, ground, q.z, q.deep, high, q.wide, yaw, true);
      const w = Math.max(0.1, (q.wide - q.deep) / 2);
      if (slabs) out.raised.walls.push(q.x - lat[0] * w, q.z - lat[1] * w, q.x + lat[0] * w, q.z + lat[1] * w, end ? q.deep / 2 : columnOf(hi - lo), ground, ground + high, ground, ground + high);
    }
    out.entity({ id: eid, kind: end ? 'abutment' : 'pier', prim: 'P2', role: 'solid', at: [p.p[0], ground, p.p[1]] });
    out.collide(eid, end ? 'abutment' : 'pier', 0);
  });
}

function addPoles(out: Out, id: string, w: ChunkWay, prim: Prim, piece: Piece, hs: number[], s: number[], segSpec: (j: number) => SegSpec, seed: number): void {
  const spacing = POLE_SPACING_M[w.cls] ?? POLE_SPACING_M.default;
  const height = POLE_H_M[w.cls] ?? POLE_H_M.default;
  const len = s[s.length - 1];
  const median = prim === 'P1' || prim === 'P2' || prim === 'P5' || prim === 'P6' || prim === 'P7' || prim === 'P8' || prim === 'P9';
  let k = 0;
  for (let at = spacing / 2; at < len; at += spacing, k++) {
    const p = pointAt(piece.pts, s, at);
    const t = p.seg + (s[p.seg + 1] > s[p.seg] ? (at - s[p.seg]) / (s[p.seg + 1] - s[p.seg]) : 0);
    const sp = segSpec(p.seg);
    const a = sp.width / 2;
    const side = median ? 1 : k % 2 === 0 ? -1 : 1;
    const o = side > 0 ? a + (prim === 'P9' ? Math.max(1, sp.median / 2) : SHOULDER_IN_M + BARRIER_W / 2) : -(a + (prim === 'P1' ? SHOULDER_OUT_M : 1.5) + 0.4);
    const l = left(p.d);
    const x = p.p[0] + l[0] * o;
    const z = p.p[1] + l[1] * o;
    const y = out.ground.y(x, z) + atT(hs, t);
    const eid = `${id}/pole#${k}`;
    const m = out.mesh(eid, 'pole');
    const yaw = Math.atan2(p.d[1], p.d[0]);
    post(m, x, y, z, 0.17, 0.09, height); // a round tapered steel tube (the look check: square poles are wrong)
    const arm = -side * 1.2;
    box(m, x + l[0] * arm, y + height - 0.3, z + l[1] * arm, 0.2, 0.2, 2.6, yaw);
    box(m, x + l[0] * arm * 2, y + height - 0.45, z + l[1] * arm * 2, 0.7, 0.2, 0.4, yaw);
    // the lamp head's centre and the way the pole runs: the district puts the glow and the light there (a lamp that is lit is drawn lit)
    out.entity({ id: eid, kind: 'pole', prim: 'P16', role: 'solid', lit: true, height, yaw, lamp: [x + l[0] * arm * 2, y + height - 0.45, z + l[1] * arm * 2], at: [x, y, z] });
    out.collide(eid, 'pole', 0, 'box', [x - out.ox, y, z - out.oz, 0.3, height, 0.3]);
    (out.dressing['pole.phase'] ??= []).push(dress01(eid, seed));
  }
}

// ---------------------------------------------------------------- features

/** A mast's middle stays this far from any pavement (its own half width and a curb's); how far back from the street, and how far before or past
 *  the stop line, it may stand to get there. */
const MAST_ROOM_M = 0.3;
const MAST_BACK_M = 16;
const MAST_ALONG_M = 10;
/** The second mast of a crossing's middle stands no further from it than this. */
const SECOND_ARM_M = 15;
/** Every place a mast may stand, [back, along], the least moved first. */
const MAST_PLACES = Array.from({ length: MAST_BACK_M * 2 + 1 }, (_, i) => i / 2)
  .flatMap((back) => Array.from({ length: MAST_ALONG_M * 2 + 1 }, (_, i) => [back, i - MAST_ALONG_M] as const))
  .sort((a, b) => a[0] + 1.2 * Math.abs(a[1]) - b[0] - 1.2 * Math.abs(b[1]) || a[1] - b[1]);

function buildSignals(out: Out, net: Net, seed: number, inCut: (x: number, z: number) => boolean): void {
  void seed;
  const lights = signalPhases(net.mapped ?? net.byId.values(), net.feats.values());
  const paved = pavedNear([...out.meshes.values()].map((m) => ({ material: m.material, positions: m.pos, indices: m.idx })));
  for (const f of [...net.feats.values()].sort((a, b) => a.id - b.id)) {
    if (f.tags.highway !== 'traffic_signals' || !inCut(f.x, f.z)) continue;
    const ways = (net.nodeWays.get(f.id) ?? []).map((i) => net.byId.get(i)!).filter((w) => w.k === 'road');
    if (!ways.length) continue;
    // most lights stand at the stop line of one street; where one stands in the middle of a crossing, each of the two streets has its own mast
    const streets: { w: (typeof ways)[number]; d: [number, number]; phase: 0 | 1; both: boolean }[] = [];
    for (const w of ways) {
      const i = w.nodes.indexOf(f.id);
      const d = i < w.pts.length - 1 ? dir(w.pts[i], w.pts[i + 1]) : dir(w.pts[i - 1], w.pts[i]);
      const phase = lights.phase(f.id, d[0], d[1]);
      const both = w.tags.oneway !== 'yes';
      const had = streets.find((s) => s.phase === phase);
      if (had) had.both ||= both;
      else streets.push({ w, d, phase, both });
    }
    streets.forEach((s, n) => mast(f, s.w, s.d, s.phase, s.both, n));
  }

  function mast(f: ChunkNode, w: ChunkWay, d: [number, number], phase: 0 | 1, both: boolean, n: number): void {
    const l = left(d);
    const hw = (specsOf(w, primOf(w, net), net)[0]?.width ?? 7) / 2 + 1.2;
    // beside its own street is not enough: a turn pocket, a second carriageway or a corner may lie there. The mast goes to the nearest curb, the
    // arm reaches from it to the street, the heads stay on it over the lanes
    const at = (back: number, along: number): [number, number] => [f.x - l[0] * (hw + back) + d[0] * along, f.z - l[1] * (hw + back) + d[1] * along];
    const place = MAST_PLACES.find((p) => { const [px, pz] = at(p[0], p[1]); return !paved(px - out.ox, pz - out.oz, MAST_ROOM_M); });
    const [x, z] = place ? at(place[0], place[1]) : at(0, 0); // nowhere to stand: the district leaves it out
    const arm = Math.hypot(f.x - x, f.z - z);
    if (n && (!place || arm > SECOND_ARM_M)) return; // no curb near enough for the second street's own mast
    const [ax, az] = [(f.x - x) / arm, (f.z - z) / arm];
    const y = out.ground.y(x, z) + (net.h.get(f.id) ?? 0);
    const eid = n ? `node/${f.id}/signal#${n + 1}` : `node/${f.id}/signal`;
    const m = out.mesh(eid, 'signal');
    const yaw = Math.atan2(d[1], d[0]);
    box(m, x, y, z, 0.25, 6.0, 0.25, yaw);
    // a mast arm over the lanes with a head over every third of it (40 ft arms are what a six-lane boulevard has)
    box(m, x + ax * arm * 0.5, y + 5.95, z + az * arm * 0.5, 0.18, 0.18, arm + 0.2, Math.atan2(ax, -az));
    const heads: [number, number, number][] = [];
    for (const k of [0.35, 0.65, 0.95]) {
      const reach = arm - hw * (1 - k);
      box(m, x + ax * reach, y + 5.2, z + az * reach, SIGNAL_HEAD.deep, SIGNAL_HEAD.high, SIGNAL_HEAD.wide, yaw);
      for (const flip of [false, true]) panel(m, x + ax * reach, y + 5.2 - SIGNAL_PLATE.drop + SIGNAL_PLATE.high / 2, z + az * reach, SIGNAL_PLATE.wide, SIGNAL_PLATE.high, yaw + Math.PI / 2, [0, 0, 1, 1], flip);
      heads.push([x + ax * reach, y + 5.2, z + az * reach]);
    }
    // the heads' feet, and the unit vector they face (back along the approach; `both`: a two-way street, whose drivers come from either side); `phase` says which of the two streets they serve, `stages` which part of its green each head shows: the last is over the lanes that turn left (signals.ts)
    out.entity({ id: eid, kind: 'signal', prim: 'P4', role: 'solid', yaw, heads, face: [-d[0], -d[1]], both, phase, stages: [false, false, true].map((left) => lights.stage(f.id, d[0], d[1], left)), at: [x, y, z] });
    out.collide(eid, 'signal', 0, 'box', [x - out.ox, y, z - out.oz, 0.25, 6.0, 0.25]);
  }
}

/**
 * What stands beside a road at a railroad: a mast with the white crossbuck, a pair of red lamps on black plates under it, and the striped arm, up. `face` is the way the drivers
 * who see it come from, `road` the way from the mast to the lanes.
 */
function crossingMast(gate: Mesh, red: Mesh, black: Mesh, x: number, y: number, z: number, face: XZ, road: XZ): void {
  const p = (across: number, up: number, ahead: number): [number, number, number] => [x + road[0] * across + face[0] * ahead, y + up, z + road[1] * across + face[1] * ahead];
  post(gate, x, y, z, 0.07, 0.06, 4.1);
  for (const s of [-1, 1]) bar(gate, p(-0.43 * s, 3.27, 0.1), p(0.43 * s, 4.13, 0.1), 0.23, 0.03);
  bar(black, p(-0.42, 2.6, 0.07), p(0.42, 2.6, 0.07), 0.07);
  for (const s of [-1, 1]) {
    bar(black, p(0.38 * s, 2.36, 0.12), p(0.38 * s, 2.84, 0.12), 0.48, 0.04);
    bar(red, p(0.38 * s, 2.49, 0.15), p(0.38 * s, 2.71, 0.15), 0.22, 0.05);
  }
  // the arm's machine and the arm itself, raised almost upright and leaning over the road
  bar(black, p(0, 0.85, -0.22), p(0, 1.45, -0.22), 0.36, 0.3);
  const [lean, tall, n] = [0.7, 5.4, 9];
  for (let i = 0; i < n; i++) bar(i % 2 ? red : gate, p((lean * i) / n, 1.2 + (tall * i) / n, -0.24), p((lean * (i + 1)) / n, 1.2 + (tall * (i + 1)) / n, -0.24), 0.12, 0.05);
}

/** A level crossing (P20): a gate and its lamps on each side of the road, at the node where a road and a rail way meet. */
function buildCrossings(out: Out, net: Net, seed: number, inCut: (x: number, z: number) => boolean): void {
  void seed;
  for (const f of [...net.feats.values()].sort((a, b) => a.id - b.id)) {
    if (!inCut(f.x, f.z) || !net.level.some((c) => c.node === f.id)) continue;
    const ws = (net.nodeWays.get(f.id) ?? []).map((i) => net.byId.get(i)!);
    const rail = ws.find((w) => w.k === 'rail');
    const road = ws.find((w) => w.k === 'road');
    if (!rail || !road) continue;
    const ri = rail.nodes.indexOf(f.id);
    const rd = ri < rail.pts.length - 1 ? dir(rail.pts[ri], rail.pts[ri + 1]) : dir(rail.pts[ri - 1], rail.pts[ri]);
    const oi = road.nodes.indexOf(f.id);
    const od = oi < road.pts.length - 1 ? dir(road.pts[oi], road.pts[oi + 1]) : dir(road.pts[oi - 1], road.pts[oi]);
    const half = (specsOf(road, primOf(road, net), net)[0]?.width ?? 7) / 2 + 1.0;
    const cid = `node/${f.id}`;
    out.entity({ id: cid, kind: 'level-crossing', prim: 'P20', role: 'decor', rail: rail.id, road: road.id, at: [f.x, out.ground.y(f.x, f.z), f.z] });
    const l = left(od);
    const oneWay = road.tags.oneway === 'yes';
    const turned = od[0] * rd[1] - od[1] * rd[0]; // how squarely the two meet
    for (const side of [0, 1]) {
      // drivers see a gate before the track: on a one-way road one on either side of the lanes, on a two-way road each way's on its own right
      const sgn = side === 0 ? 1 : -1;
      const before = oneWay ? -1 : sgn;
      // so far along the road that the mast is clear of the track however slanted that crosses
      const skew = (l[0] * rd[1] - l[1] * rd[0]) * half * sgn;
      const far = Math.min(20, Math.max(CROSSING_GATE_OFFSET_M, (CROSSING_GATE_OFFSET_M - before * Math.sign(turned) * skew) / Math.max(0.3, Math.abs(turned))));
      const x = f.x + od[0] * far * before + l[0] * half * sgn;
      const z = f.z + od[1] * far * before + l[1] * half * sgn;
      const y = out.ground.y(x, z);
      const gid = `node/${f.id}/gate#${side}`;
      const sid = `node/${f.id}/signal#${side}`;
      crossingMast(out.mesh(gid, 'gate'), out.mesh(gid, 'gate-red'), out.mesh(sid, 'signal'), x, y, z, [od[0] * before, od[1] * before], [-l[0] * sgn, -l[1] * sgn]);
      out.entity({ id: gid, kind: 'gate', prim: 'P20', role: 'solid', arm: 'up', at: [x, y, z] });
      out.collide(gid, 'gate', 0, 'box', [x - out.ox, y, z - out.oz, 0.35, 2.6, 0.35]);
      out.entity({ id: sid, kind: 'crossing-signal', prim: 'P20', role: 'decor', at: [x, y, z] });
    }
  }
}

/** P15: exit signs from the motorway_junction nodes whose road and exit number have a row in the sign atlas. */
function buildExitSigns(out: Out, net: Net, seed: number, inCut: (x: number, z: number) => boolean): void {
  const used = new Set<string>();
  for (const f of [...net.feats.values()].sort((a, b) => a.id - b.id)) {
    if (f.tags.highway !== 'motorway_junction' || !f.tags.ref || !inCut(f.x, f.z)) continue;
    const road = (net.nodeWays.get(f.id) ?? []).map((i) => net.byId.get(i)!).find((w) => w.cls === 'motorway');
    if (!road) continue;
    const rows = rowsFor(normRef(road.tags.ref), f.tags.ref);
    const i = road.nodes.indexOf(f.id);
    const s = arcLengths(road.pts);
    for (const row of rows) {
      if (used.has(row.id)) continue;
      const at = row.kind === 'adv1' ? s[i] - ADV_SIGN_1_M : row.kind === 'adv12' ? s[i] - ADV_SIGN_HALF_M : s[i];
      if (at < 0) continue;
      used.add(row.id);
      const p = pointAt(road.pts, s, at);
      const a = (specsOf(road, 'P1', net)[0]?.width ?? 3 * LANE_M) / 2;
      const eid = `node/${f.id}/sign/${row.kind}`;
      const gantry = row.kind === 'adv1' || row.kind === 'adv12';
      const l = left(p.d);
      const yaw = Math.atan2(p.d[1], p.d[0]);
      const m = out.mesh(eid, 'steel');
      const pm = out.mesh(eid, 'sign');
      const uv = cellUV(row.cell);
      const hRef = net.h.get(f.id) ?? 0;
      const leg = (x: number, z: number, wide: number, high: number): void => {
        const y = out.ground.y(x, z) + hRef;
        box(m, x, y, z, wide, high, wide, yaw);
        out.raised.walls.push(x - p.d[0] * 0.05, z - p.d[1] * 0.05, x + p.d[0] * 0.05, z + p.d[1] * 0.05, wide / 2, y, y + high, y, y + high);
      };
      if (gantry) {
        for (const side of [-1, 1]) {
          const o = side > 0 ? a + SHOULDER_IN_M + 0.8 : -(a + SHOULDER_OUT_M + 0.8);
          const x = p.p[0] + l[0] * o;
          const z = p.p[1] + l[1] * o;
          leg(x, z, 0.6, GANTRY_H_M + 1.0);
        }
        const oL = a + SHOULDER_IN_M + 0.8;
        const oR = -(a + SHOULDER_OUT_M + 0.8);
        const cx = p.p[0] + l[0] * ((oL + oR) / 2);
        const cz = p.p[1] + l[1] * ((oL + oR) / 2);
        const y0 = out.ground.y(cx, cz) + hRef;
        box(m, cx, y0 + GANTRY_H_M, cz, oL - oR + 0.6, 0.7, 0.5, Math.atan2(l[1], l[0]));
        panel(pm, cx - p.d[0] * 0.4, y0 + GANTRY_H_M + 1.2 + SIGN_PANEL_H_M / 2, cz - p.d[1] * 0.4, 6.4, SIGN_PANEL_H_M, Math.atan2(l[1], l[0]), uv);
      } else {
        const o = -(a + SHOULDER_OUT_M + 2.2);
        const x = p.p[0] + l[0] * o;
        const z = p.p[1] + l[1] * o;
        const y0 = out.ground.y(x, z) + hRef;
        leg(x, z, 0.3, 3.2);
        panel(pm, x - p.d[0] * 0.25, y0 + 3.2 + 0.9, z - p.d[1] * 0.25, 3.6, 1.8, Math.atan2(l[1], l[0]), uv);
      }
      out.entity({ id: eid, kind: gantry ? 'gantry' : 'exit-sign', prim: 'P15', role: 'solid', row: row.id, at: [p.p[0], out.ground.y(p.p[0], p.p[1]) + hRef, p.p[1]] });
      out.collide(eid, 'steel', 0);
      (out.dressing['sign.wear'] ??= []).push(dress01(eid, seed));
    }
  }
  void dist;
}
