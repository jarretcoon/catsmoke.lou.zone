// The roads past the border of the true-size map (scripts/edge-of-town.mjs writes them out). The big streets go on for about 1,000 ft, the freeways for about
// 1,500 ft, by the map's own points where the data has them and straight on where it ends; a small street gets a short stub to be closed on. Three freeways are
// more than that: Interstate 15 between Oakey and Charleston, which neither download holds, is laid by hand so that the Strip's freeway and downtown's are one
// road; so are the first 1,500 ft of US 95 west of downtown, and the merges of I-15 north of it, where the data stops in the middle of the ramps.
import { PAST_M } from '../src/districts/edgePlan.ts';
import { ROAD_TILES, WAYS, onRoadTile, roadsOf } from './edge-map.mjs';

export const BIG_M = 305;
export const SMALL_M = 17;
const big = (cls) => /^(primary|secondary|tertiary)(_link)?$/.test(cls);
const freeway = (cls) => /^(motorway|trunk)(_link)?$/.test(cls);
export const kindOf = (cls) => (freeway(cls) ? 'freeway' : big(cls) ? 'big' : cls.startsWith('service') ? 'drive' : 'small');

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r2 = (p) => p.map((v) => Math.round(v * 100) / 100);
export const byId = new Map(WAYS.map((w) => [w.id, w]));
const atNode = new Map();
for (const w of WAYS) if (w.k === 'road' && !w.cls.startsWith('service')) for (const i of [0, w.nodes.length - 1]) atNode.set(w.nodes[i], [...(atNode.get(w.nodes[i]) ?? []), w]);
const through = new Map();
for (const w of WAYS) if (w.k === 'road' && !w.cls.startsWith('service')) for (const n of w.nodes.slice(1, -1)) through.set(n, [...(through.get(n) ?? []), w]);

// ---------------------------------------------------------------- the ways laid by hand

let nodeId = 9_100_000_000;
let wayId = 9_200_000_000;
/** The node of the map's own way that starts or ends here: a way laid by hand joins it. */
function own(x, z) {
  let best = null;
  for (const w of WAYS) if (w.k === 'road' && !w.cls.startsWith('service')) for (const i of [0, w.nodes.length - 1]) {
    const d = dist(w.pts[i], [x, z]);
    if (d < 3 && (!best || d < best.d)) best = { d, id: w.nodes[i], pt: w.pts[i] };
  }
  if (!best) throw new Error(`no way ends at ${x}, ${z}`);
  return best;
}
const free = (x, z) => ({ id: nodeId++, pt: [x, z] });
const lay = (cls, lanes, tags, ...nodes) => ({
  id: wayId++, k: 'road', cls,
  tags: { lanes: String(lanes), oneway: 'yes', surface: 'concrete', ...(cls === 'motorway' ? { maxspeed: '65 mph', lit: 'yes' } : { maxspeed: '45 mph' }), ...tags },
  nodes: nodes.map((n) => n.id), pts: nodes.map((n) => r2(n.pt)),
});
const I15 = { name: 'Las Vegas Freeway', ref: 'I 15' };
const US95 = { name: 'Purple Heart Highway', ref: 'US 95' };
const deck = { bridge: 'viaduct', layer: '1' };

function handLaid() {
  const F = (...p) => p.map(([x, z]) => free(x, z));
  const out = [];
  // I-15 from Oakey Boulevard to Charleston Boulevard and on: over Neon Gateway on a viaduct, down, over Charleston and over Bonneville Avenue
  const n0 = free(1022, -4440);
  const nMerge = free(971, -4343);
  const nPark = free(1101, -5250);
  const [n1, n2, n3] = F([1082, -4620], [1103, -4822], [1105, -4975]);
  out.push(lay('motorway', 7, { ...I15, ...deck }, own(836, -4151), free(905, -4243), nMerge, n0));
  out.push(lay('motorway', 5, { ...I15, ...deck }, n0, free(1050, -4512)));
  const down = { id: out.at(-1).nodes.at(-1), pt: out.at(-1).pts.at(-1) };
  out.push(lay('motorway', 5, I15, down, n1, free(1096, -4722), n2));
  out.push(lay('motorway', 5, { ...I15, ...deck }, n2, n3));
  out.push(lay('motorway', 5, I15, n3, free(1101, -5100), nPark));
  out.push(lay('motorway', 6, I15, nPark, free(1104, -5370), own(1110, -5443)));
  out.push(lay('motorway_link', 1, deck, own(818, -4142), free(895, -4249), nMerge)); // the car pool lane's ramp
  out.push(lay('motorway_link', 4, {}, n0, free(1066, -4523), free(1101, -4582), own(1123, -4630))); // to Charleston
  out.push(lay('motorway_link', 1, {}, own(1139, -4949), own(1136, -4971), free(1131, -5012), own(1125, -5062), free(1113, -5160), nPark));
  // southbound
  const s0 = free(972, -4430);
  const s1 = free(918, -4336);
  const [a, c, d, e] = F([1126, -5742], [1104, -5652], [1066, -4972], [1064, -4822]);
  const f = free(1024, -4545);
  out.push(lay('motorway', 6, I15, own(1134, -5768), a));
  out.push(lay('motorway', 6, { ...I15, ...deck }, a, c));
  out.push(lay('motorway', 6, I15, c, free(1084, -5545), free(1071, -5443), free(1064, -5350), free(1061, -5200), free(1064, -5070), d));
  out.push(lay('motorway', 6, { ...I15, ...deck }, d, e));
  out.push(lay('motorway', 6, I15, e, free(1053, -4660), f));
  out.push(lay('motorway', 6, { ...I15, ...deck }, f, s0, s1));
  out.push(lay('motorway', 4, { ...I15, ...deck }, s1, free(850, -4249), own(754, -4123)));
  out.push(lay('motorway_link', 1, deck, s1, free(853, -4230), own(783, -4129)));
  out.push(lay('motorway_link', 2, deck, s1, free(832, -4246), own(739, -4128)));
  out.push(lay('motorway_link', 2, deck, s0, free(890, -4336), free(820, -4252), own(751, -4165)));
  const [g, h] = F([1091, -5742], [1081, -5652]);
  out.push(lay('motorway_link', 2, {}, own(1108, -5788), g), lay('motorway_link', 2, deck, g, h), lay('motorway_link', 2, {}, h, free(1074, -5560), free(1071, -5443))); // joins the freeway where the two run together
  // (one node for both: the ramp's last point is the freeway's own)
  const join = out.find((w) => w.pts.some((p) => p[0] === 1071 && p[1] === -5443));
  out.at(-1).nodes[2] = join.nodes[join.pts.findIndex((p) => p[0] === 1071 && p[1] === -5443)];

  // the streets under it: Oakey Boulevard to Wyoming Avenue, and Neon Gateway to Martin Luther King Boulevard, which goes on beside the freeway
  const street = { surface: 'asphalt', maxspeed: '35 mph', sidewalk: 'both' };
  out.push(lay('secondary', 2, { ...street, name: 'West Oakey Boulevard' }, own(1028, -4181), free(930, -4156), own(833, -4122)));
  const mlk = { ...street, name: 'South Martin Luther King Junior Boulevard' };
  const m = free(893, -4428);
  out.push(lay('tertiary', 2, mlk, own(825, -4307), m), lay('tertiary', 2, mlk, m, free(803, -4316), free(751, -4236), own(707, -4165)));
  out.push(lay('tertiary', 4, { ...mlk, oneway: 'no', closed: 'yes' }, m, free(975, -4610)));
  out.push(lay('tertiary', 2, { ...street, name: 'Neon Gateway' }, own(1054, -4437), free(985, -4449), m), lay('tertiary', 2, { ...street, name: 'Neon Gateway' }, m, free(985, -4431), own(1120, -4421)));

  // US 95 west of downtown, out to where it goes under the last bridge
  const e1 = free(880, -6712);
  const e2 = free(760, -6734);
  const w1 = free(880, -6752);
  const w2 = free(760, -6778);
  out.push(lay('motorway', 5, US95, free(490, -6783), e2, e1), lay('motorway', 4, US95, e1, free(990, -6692), own(1098, -6673)));
  out.push(lay('motorway', 4, US95, own(1098, -6707), free(990, -6729), w1), lay('motorway', 5, US95, w1, w2, free(490, -6829)));
  out.push(lay('motorway_link', 1, {}, e1, free(958, -6707), own(1036, -6699)), lay('motorway_link', 1, {}, own(1036, -6708), free(958, -6724), w1));
  out.push(lay('motorway_link', 2, {}, e1, free(958, -6685), own(1037, -6668)), lay('motorway_link', 2, {}, e2, free(880, -6692), free(985, -6660), own(1077, -6639)));
  const r = free(1000, -6756);
  out.push(lay('motorway_link', 2, {}, own(1098, -6732), r, free(880, -6775), w2), lay('motorway_link', 1, {}, own(1139, -6741), free(1094, -6756), r));
  out.push(lay('motorway_link', 2, {}, own(1075, -6820), free(1067, -6858), own(1075, -6895))); // up to Bonanza Road

  // US 95 east of downtown is on a viaduct for as far as the data goes: here it comes down once it is past Maryland Parkway, to go under the last bridge
  for (const [id, past] of [[651364905, free(4420, -5839)], [651364906, free(4412, -5822)]]) {
    const w = byId.get(id);
    const east = w.pts[0][0] > w.pts.at(-1)[0];
    const pts = east ? [...w.pts].reverse() : w.pts;
    const nodes = east ? [...w.nodes].reverse() : w.nodes;
    const i = pts.findIndex((p) => p[0] > 3935);
    const [up, dn] = [pts.slice(0, i + 1).map((p, k) => ({ id: nodes[k], pt: p })), [...pts.slice(i).map((p, k) => ({ id: nodes[i + k], pt: p })), past]];
    const lanes = Number(w.tags.lanes);
    out.push({ ...lay('motorway', lanes, { ...w.tags }, ...(east ? up.reverse() : up)), of: id, id }, { ...lay('motorway', lanes, { ...w.tags, bridge: undefined, layer: undefined }, ...(east ? dn.reverse() : dn)), of: id });
  }

  // Maryland Parkway under it: the map leaves out the bit below the viaduct
  out.push(lay('secondary', 3, { surface: 'asphalt', maxspeed: '35 mph', sidewalk: 'right', name: 'North Maryland Parkway' }, own(3844, -6268), own(3843, -6155)));
  out.push(lay('secondary', 3, { surface: 'asphalt', maxspeed: '35 mph', sidewalk: 'right', name: 'North Maryland Parkway' }, own(3859, -6092), own(3858, -6230)));

  // I-15 north of downtown: the ramps the data cuts off come together
  const m1 = free(2243, -7118);
  const m2 = free(2388, -7220);
  const k1 = free(2242, -7144);
  const k2 = free(2370, -7242);
  out.push(lay('motorway', 4, I15, own(2080, -7003), m1), lay('motorway', 4, I15, m1, m2, free(2560, -7342)));
  out.push(lay('motorway', 4, I15, free(2545, -7366), k2, k1), lay('motorway', 3, I15, k1, own(2079, -7025)));
  out.push(lay('motorway_link', 1, {}, own(2119, -7011), free(2180, -7063), m1), lay('motorway_link', 1, {}, own(2226, -7063), free(2325, -7142), m2));
  out.push(lay('motorway_link', 1, {}, k1, free(2160, -7098), own(2080, -7043)), lay('motorway_link', 2, {}, k2, free(2210, -7146), own(2075, -7063)));
  // D Street: the first yards of it, and the two halves of the connector that turn round there; beyond them it would go under the freeway
  const turn = own(2317, -7089);
  out.push(lay('secondary', 2, { ...street, oneway: 'no', name: 'D Street', sidewalk: 'both' }, own(2324, -7066), turn));
  out.push(lay('secondary', 2, { ...street, oneway: 'no', name: 'D Street', sidewalk: 'both', closed: 'yes' }, turn, free(2312, -7109)));
  return out;
}
export const HAND = handLaid();

/** Where the freeways' last bridge stands: the middle of the road under it, the way out of town, and half the room between its abutments. */
export const PORTALS = [
  { name: 'i15-south', at: [-733, 6225], out: [0, 1], half: 66 },
  { name: 'i215-east', at: [2615, 6048], out: [0.79, 0.613], half: 62 },
  { name: 'i215-west', at: [-2070, 5172], out: [-0.937, -0.349], half: 44 },
  { name: 'us95-west', at: [590, -6789], out: [-0.982, -0.19], half: 46 },
  { name: 'us95-east', at: [4262, -5895], out: [0.86, 0.51], half: 32 },
  { name: 'i15-north', at: [2428, -7270], out: [0.816, -0.578], half: 34 },
];

// ---------------------------------------------------------------- where the map's roads leave it

/** Every road that ends at the border: the point, the way out, half its width, which way it is, how high it is there. */
export function borderEnds() {
  const out = [];
  const on = (v, e) => Math.abs(v - e) < 0.05;
  for (const t of ROAD_TILES) {
    const { paved, streets } = roadsOf(t);
    const ids = new Set(streets.map((s) => s.slice(0, 4).map((v) => v.toFixed(2)).join()));
    const all = [...streets.map((s) => ({ s, half: s[4], id: s[5], h: s[6] })), ...paved.filter((s) => !ids.has(s.slice(0, 4).map((v) => v.toFixed(2)).join())).map((s) => ({ s, half: s[4], id: 0, h: 0 }))];
    for (const { s: [ax, az, bx, bz], half, id, h } of all) for (const [px, pz, qx, qz] of [[ax, az, bx, bz], [bx, bz, ax, az]]) {
      if (!on(qx, t.x0) && !on(qx, t.x1) && !on(qz, t.z0) && !on(qz, t.z1)) continue;
      const l = dist([px, pz], [qx, qz]);
      if (l < 1e-6) continue;
      const u = [(qx - px) / l, (qz - pz) / l];
      if (onRoadTile(qx + u[0] * 0.6, qz + u[1] * 0.6)) continue;
      if (out.some((o) => o.id === id && dist(o.at, [qx, qz]) < 0.2)) continue;
      const w = byId.get(id);
      out.push({ at: [qx, qz], u, half, id, h, cls: w?.cls ?? 'service', name: w?.tags.name ?? '' });
    }
  }
  return out;
}

/** The big roads that stop inside the map because the data does: nothing carries them on, and they point at the border. */
export function dataEnds() {
  const out = [];
  const taken = new Set(HAND.flatMap((w) => w.nodes));
  for (const w of WAYS) {
    if (w.k !== 'road' || !big(w.cls) || w.tags.tunnel || w.cls.endsWith('_link')) continue;
    for (const i of [0, w.nodes.length - 1]) {
      const n = w.nodes[i];
      if (taken.has(n) || atNode.get(n).length > 1 || through.has(n) || !onRoadTile(...w.pts[i])) continue;
      const [p, q] = [w.pts[i], w.pts[i ? i - 1 : 1]];
      const l = dist(p, q);
      out.push({ at: p, u: [(p[0] - q[0]) / l, (p[1] - q[1]) / l], id: w.id, cls: w.cls, name: w.tags.name ?? '', node: n, end: i ? 1 : 0 });
    }
  }
  return out;
}

/** Small streets that stop in the sand within 500 ft of the border because the data does: their last point, the way they point, half their width. Not the courts. */
export function deadEnds() {
  const out = [];
  const off = (p, [ax, az, bx, bz]) => {
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    return Math.hypot(p[0] - ax - (bx - ax) * t, p[1] - az - (bz - az) * t);
  };
  const drives = new Set(WAYS.filter((w) => w.k === 'road' && w.cls.startsWith('service')).flatMap((w) => w.nodes));
  for (const w of WAYS) {
    if (w.k !== 'road' || !/^(unclassified|residential)$/.test(w.cls) || w.tags.tunnel || w.tags.bridge || /Court|Circle|Place|Plaza/.test(w.tags.name ?? '')) continue;
    for (const i of [0, w.nodes.length - 1]) {
      const [p, q] = [w.pts[i], w.pts[i ? i - 1 : 1]];
      const tile = ROAD_TILES.find((t) => p[0] >= t.x0 && p[0] <= t.x1 && p[1] >= t.z0 && p[1] <= t.z1);
      if (!tile || atNode.get(w.nodes[i]).length > 1 || through.has(w.nodes[i]) || drives.has(w.nodes[i])) continue;
      if (!Array.from({ length: 12 }, (_, k) => (k * Math.PI) / 6).some((a) => !onRoadTile(p[0] + 160 * Math.cos(a), p[1] + 160 * Math.sin(a)))) continue;
      const l = dist(p, q);
      const half = Math.max(0, ...roadsOf(tile).streets.filter((s) => s[5] === w.id).map((s) => s[4]));
      // (a stub a few yards long is only the corner of the street it hangs on)
      if (half && !roadsOf(tile).streets.some((s) => s[5] !== w.id && off(p, s) < s[4] + 7)) out.push({ kind: 'dead', at: p, last: p, u: [(p[0] - q[0]) / l, (p[1] - q[1]) / l], dir: [(p[0] - q[0]) / l, (p[1] - q[1]) / l], half, cls: w.cls, id: w.id, name: w.tags.name ?? '' });
    }
  }
  return out;
}

/** The road goes on: along the map's ways past the border for `length`, and straight on where there are none. */
export function walkOut(end, length) {
  const way = byId.get(end.id);
  const pts = [end.at];
  const ways = [way];
  // which way along it is out
  let w = way;
  let near = 0;
  let best = Infinity;
  for (let i = 0; i + 1 < w.pts.length; i++) {
    const [a, b] = [w.pts[i], w.pts[i + 1]];
    const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((end.at[0] - a[0]) * (b[0] - a[0]) + (end.at[1] - a[1]) * (b[1] - a[1])) / l2));
    const d = dist(end.at, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    if (d < best) [best, near] = [d, i];
  }
  let step = (w.pts[near + 1][0] - w.pts[near][0]) * end.u[0] + (w.pts[near + 1][1] - w.pts[near][1]) * end.u[1] > 0 ? 1 : -1;
  let i = step > 0 ? near + 1 : near;
  let left = length;
  let u = end.u;
  let back = false;
  let tail = null;
  const seen = new Set([w.id]);
  while (left > 0 && !back) {
    while (i >= 0 && i < w.pts.length && left > 0) {
      const a = pts.at(-1);
      const b = w.pts[i];
      const l = dist(a, b);
      if (l > 0.3) {
        u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        const go = Math.min(l, left);
        // into the map again?
        for (let s = Math.min(3, go); s <= go; s += 2) if (onRoadTile(a[0] + u[0] * s, a[1] + u[1] * s)) { back = [a[0] + u[0] * s, a[1] + u[1] * s]; break; }
        if (back) { pts.push(back); break; }
        pts.push([a[0] + u[0] * go, a[1] + u[1] * go]);
        left -= go;
      }
      i += step;
    }
    if (back || left <= 0) break;
    const node = w.nodes[step > 0 ? w.nodes.length - 1 : 0];
    const next = (atNode.get(node) ?? []).filter((o) => !seen.has(o.id) && kindOf(o.cls) === kindOf(way.cls)).map((o) => {
      const fwd = o.nodes[0] === node;
      const [p, q] = fwd ? [o.pts[0], o.pts[1]] : [o.pts.at(-1), o.pts.at(-2)];
      const l = dist(p, q);
      return { o, fwd, dot: ((q[0] - p[0]) * u[0] + (q[1] - p[1]) * u[1]) / l + (o.tags.name === way.tags.name ? 0.2 : 0) };
    }).filter((o) => o.dot > 0.6).sort((p, q) => q.dot - p.dot)[0];
    if (!next) {
      const a = pts.at(-1);
      tail = { node, from: a };
      pts.push([a[0] + u[0] * left, a[1] + u[1] * left]);
      left = 0;
      break;
    }
    w = next.o;
    seen.add(w.id);
    ways.push(w);
    step = next.fwd ? 1 : -1;
    i = next.fwd ? 1 : w.pts.length - 2;
  }
  return { pts, u, back, ways, tail };
}
export { PAST_M, dist };

// ---------------------------------------------------------------- all of them together

const { EDGE_TILES, onEdgeTile } = await import('../src/districts/edgeTiles.ts');
const inside = (t, [x, z]) => x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1;

/** Where the map's own ways are taken whole, because they meet one another past the border. */
const TAKEN = ['beltway-west', 'south-1', 'i15-south', 'interchange', 'south-2', 'south-4', 'beltway-east', 'south-5', 'downtown-southeast-3', 'maryland', 'downtown-east-1', 'us95-east', 'downtown-southeast-1', 'i15-north',
  ...EDGE_TILES.filter((t) => t.id.startsWith('edge-roads-east-')).map((t) => t.id.slice(11))].map((n) => `edge-roads-${n}`);
/** The freeway's exits to streets nobody lays: Warm Springs Road's, and what leads to them. */
const NOT_LAID = new Set();
const isTaken = (p) => { const t = onEdgeTile(...p); return !!t && TAKEN.includes(t.id); };
/** Ways of the map that are laid whole past the border, and the ends that need nothing more: what meets them there is laid by hand above. */
const WHOLE = [563006389, 563006392, 676714645, 676714647];
const DONE = [[750, -4200], [2325, -7000], [2145, -7000], [2123, -7000]];
/** Where the streets laid by hand are closed. */
const HAND_STOPS = [{ name: 'D Street', last: [2312, -7109], dir: [-0.24, -0.97], half: 7.3 }, { name: 'South Martin Luther King Junior Boulevard', last: [975, -4610], dir: [0.41, -0.91], half: 7.3 }];
/** The exit to Warm Springs Road off the airport connector: it would come out under the foot of the Beltway's last bridge, so it is not laid. */
const NO_EXIT = 549264016;
/** Eastern Avenue's side into town begins behind the barricades at the avenue's south end. */
const EASTERN_IN = 638814160;
/** Big streets that are closed before they get anywhere: another road is in the way, or the map has only a corner of them. */
const SHORT = [
  { near: [2100, -7000], m: 6 }, // F Street, under the freeway
  { near: [1998, -2428], m: 26 }, { near: [2274, 180], m: 30 }, { near: [1139, -4384], m: 14 }, { near: [1604, -4868], m: 0 },
];
const copyTags = ({ bridge: _b, layer: _l, tunnel: _t, cutting: _c, covered: _o, 'turn:lanes': _u, 'turn:lanes:forward': _f, 'turn:lanes:backward': _w, junction: _j, ...tags }) => tags;

/** `ways`: every way of the edge's tiles; `inner`: the ids of those that begin inside the map, whose own tiles have to know them; `closed`: nobody drives there. */
export function assemble() {
  const ways = new Map();
  const closed = new Set();
  const inner = new Set();
  const ends = [];
  for (const w of HAND) {
    ways.set(w.id, w);
    if (!w.of) inner.add(w.id); // (downtown keeps its own US 95)
    if (w.tags.closed) closed.add(w.id);
  }
  // the freeways' own ways past the border, whole
  const open = ['beltway-west', 'i15-south', 'interchange', 'south-2', 'beltway-east', 'i15-north'].map((n) => EDGE_TILES.find((t) => t.id === `edge-roads-${n}`));
  const crosses = (w, t) => w.pts.some((p) => inside(t, p)) || w.pts.some((p, i) => { const q = w.pts[i + 1]; if (!q) return false; for (let k = 1; k < 8; k++) if (inside(t, [p[0] + ((q[0] - p[0]) * k) / 8, p[1] + ((q[1] - p[1]) * k) / 8])) return true; return false; });
  for (const w of WAYS) if (w.k === 'road' && (freeway(w.cls) || w.tags.name === 'George Crockett Road' || (w.cls === 'primary_link' && w.pts.some((p) => p[1] > 5700 && p[1] < 6100 && p[0] < 2400))) && open.some((t) => crosses(w, t))) ways.set(w.id, w);
  ways.delete(NO_EXIT);
  NOT_LAID.add(NO_EXIT);
  // an exit that leads nowhere we lay is not laid either
  for (let more = true; more;) {
    more = false;
    for (const w of [...ways.values()]) {
      if (HAND.includes(w)) continue;
      for (const i of [0, w.nodes.length - 1]) {
        const p = w.pts[i];
        if (!onEdgeTile(...p) || onRoadTile(...p)) continue;
        const n = w.nodes[i];
        const others = [...ways.values()].some((o) => o !== w && o.nodes.includes(n));
        const street = [...(atNode.get(n) ?? []), ...(through.get(n) ?? [])].some((o) => /Las Vegas Boulevard|Dean Martin/.test(o.tags.name ?? ''));
        if (!others && !street) { ways.delete(w.id); NOT_LAID.add(w.id); more = true; break; }
      }
    }
  }
  const isOpen = (e) => /Crockett/.test(e.name) || (/Maryland|Rue 13/.test(e.name) && e.at[0] === 3840 && e.at[1] > -6500) || (/Eastern/.test(e.name) && !e.node && e.at[1] < 3030);
  for (const id of WHOLE) ways.set(id, byId.get(id));
  for (const h of HAND_STOPS) ends.push({ ...h, at: h.last, u: h.dir, cls: 'secondary', id: 0, h: 0, kind: 'big' });
  const all = [...borderEnds(), ...dataEnds()].filter((e) => !DONE.some((p) => dist(p, e.at) < 6));
  const lengthOf = (e) => SHORT.find((s) => dist(s.near, e.at) < 14)?.m ?? (kindOf(e.cls) === 'big' ? (/Eastern/.test(e.name) && e.at[0] > 4840 ? 2150 : isOpen(e) ? 700 : BIG_M) : SMALL_M);
  closed.add(EASTERN_IN);
  // the big ones first: a small street may come out on one
  for (const e of all.filter((o) => kindOf(o.cls) === 'big')) {
    const length = lengthOf(e);
    if (!length) continue;
    const whole = !isOpen(e) && length > 200;
    const walk = walkOut(e, whole ? length + FAR_M : length); // (its square's far side cuts it, so that both halves of a road stop on one line)
    const first = e.node ? null : onEdgeTile(e.at[0] + e.u[0], e.at[1] + e.u[1]);
    if (!e.node && (TAKEN.includes(first?.id) || /West Hacienda/.test(e.name)) && length > 200) {
      for (const w of walk.ways) { ways.set(w.id, w); if (!walk.back && !isOpen(e) && !/Eastern/.test(w.tags.name ?? '')) closed.add(w.id); }
      // straight on, where the way itself stops short of the closure
      if (whole && !walk.back && walk.tail) {
        const past = walk.ways.at(-1);
        const { node, from } = walk.tail;
        const outward = past.tags.oneway === '-1' ? past.nodes[0] === node : past.nodes.at(-1) === node;
        const line = [{ id: node, pt: from }, { id: nodeId++, pt: walk.pts.at(-1) }];
        const w = lay(past.cls, 1, {}, ...(outward ? line : line.reverse()));
        w.tags = copyTags(past.tags);
        if (w.tags.oneway === '-1') w.tags.oneway = 'yes';
        ways.set(w.id, w);
        closed.add(w.id);
      }
      ends.push({ ...e, kind: walk.back || isOpen(e) ? 'through' : 'big', ...stop(walk) });
      continue;
    }
    const way = byId.get(e.id);
    const pts = thin(walk.pts).map(r2);
    const outward = way.tags.oneway === '-1' ? !flows(way, e) : flows(way, e);
    const nodes = pts.map((_, i) => (i === 0 && e.node ? e.node : nodeId++));
    const tags = copyTags(way.tags);
    if (tags.oneway === '-1') tags.oneway = 'yes';
    const w = { id: wayId++, k: 'road', cls: way.cls, tags, nodes: outward ? nodes : nodes.reverse(), pts: outward ? pts : pts.reverse() };
    ways.set(w.id, w);
    closed.add(w.id);
    if (e.node) inner.add(w.id);
    ends.push({ ...e, kind: whole ? 'big' : 'small', ...(whole ? stop(walk) : { last: walk.pts.at(-1), dir: walk.u }) });
  }
  // the lights and crossings where the ways taken whole meet
  const lines = [...ways.values()].filter((w) => big(w.cls) || freeway(w.cls));
  for (const e of all.filter((o) => ['small', 'drive'].includes(kindOf(o.cls)))) {
    // a street or a drive that comes out on a road we lay ends there, by its own points if the map has them
    const by = ownWay(e);
    // where the border runs along a big road's own asphalt, what crosses it is on that road already: nothing of it is seen beyond
    if (onRoad(e, lines)) { ends.push({ ...e, kind: 'joins', last: e.at, dir: e.u }); continue; }
    const reach = by && runsTo(by, e, nodesOf(ways), 90);
    if (reach) {
      if (!ways.has(by.id)) ways.set(by.id, { ...by, ...reach.part });
      ends.push({ ...e, kind: 'joins', last: reach.at, dir: e.u });
      continue;
    }
    const hit = meets(e, lines, 34);
    const kind = kindOf(e.cls);
    if (hit) {
      const way = byId.get(e.id);
      if (way && hit.d > 1.5) {
        const w = { id: wayId++, k: 'road', cls: way.cls, tags: { ...copyTags(way.tags), oneway: 'no' }, nodes: [nodeId++, nodeId++], pts: [r2(e.at), r2(hit.at)] };
        ways.set(w.id, w);
        closed.add(w.id);
      }
      ends.push({ ...e, kind: 'joins', last: hit.at, dir: e.u });
      continue;
    }
    if (kind === 'drive') {
      ends.push({ ...e, kind, last: e.at, dir: e.u });
      // no square of roads lies past it, so nothing tells the traffic that a drive out of town leads nowhere
      if (by && flows(by, e) && !onEdgeTile(e.at[0] + e.u[0] * 25, e.at[1] + e.u[1] * 25)) closed.add(by.id);
      continue;
    }
    const way = byId.get(e.id);
    const last = [e.at[0] + e.u[0] * SMALL_M, e.at[1] + e.u[1] * SMALL_M];
    const w = { id: wayId++, k: 'road', cls: way.cls, tags: { ...copyTags(way.tags), oneway: way.tags.oneway === 'yes' ? 'yes' : 'no' }, nodes: [nodeId++, nodeId++], pts: [r2(e.at), r2(last)] };
    ways.set(w.id, w);
    closed.add(w.id);
    ends.push({ ...e, kind: 'small', last, dir: e.u });
  }
  // the railroads run on as far as the squares go
  for (const w of WAYS) if (w.k === 'rail' && !w.tags.tunnel && EDGE_TILES.some((t) => crosses(w, t))) ways.set(w.id, w);
  // a freeway's way has a point every thousand feet out there, and a road is only level from one point on: it would come down off its bridge all that way
  for (const w of ways.values()) if (w.k === 'road' && freeway(w.cls)) {
    const more = upToBank(closer(w) ?? w);
    if (!more) ways.delete(w.id);
    else if (more !== w) ways.set(w.id, more);
  }
  const own = [...ways.values()].filter((w) => byId.get(w.id) !== w);
  return { ways: own, whole: [...ways.keys()].filter((id) => byId.get(id) === ways.get(id)), inner: [...inner], closed: [...closed], ends: [...ends, ...deadEnds()] };
}
/** The way with a point every 60 ft or so in its stretches that lie wholly past the border (a stretch that crosses it is as the map has it), or null. */
function closer(w) {
  const [nodes, pts] = [[w.nodes[0]], [w.pts[0]]];
  for (let i = 1; i < w.pts.length; i++) {
    const [a, b] = [w.pts[i - 1], w.pts[i]];
    const n = Math.floor(dist(a, b) / 18);
    const at = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
    const all = Array.from({ length: n + 1 }, (_, k) => at(k));
    const out = n > 1 && all.some((p) => onEdgeTile(...p)) && !all.some((p) => onRoadTile(...p));
    if (out) for (let k = 1; k < n; k++) { nodes.push(nodeId++); pts.push(r2(at(k))); }
    nodes.push(w.nodes[i]);
    pts.push(b);
  }
  return pts.length > w.pts.length ? { ...w, nodes, pts } : null;
}
/** The way without what lies behind the bank of earth past a freeway's last bridge (its asphalt ends there), or null if that is all of it. */
function upToBank(w) {
  for (const { at: [x, z], out: [u, v], half } of PORTALS) {
    const l = Math.hypot(u, v);
    const on = w.pts.map(([px, pz]) => ((px - x) * u + (pz - z) * v) / l);
    const by = (i) => Math.abs((w.pts[i][1] - z) * u - (w.pts[i][0] - x) * v) / l < half + 12;
    if (!on.some((a, i) => a > PAST_M && a < 400 && by(i))) continue;
    if (on.every((a) => a > PAST_M)) return null;
    const [nodes, pts] = [[], []];
    for (let i = 0; i < on.length; i++) {
      if (i && on[i - 1] > PAST_M !== on[i] > PAST_M) {
        const t = (PAST_M - on[i - 1]) / (on[i] - on[i - 1]);
        nodes.push(nodeId++);
        pts.push(r2([w.pts[i - 1][0] + (w.pts[i][0] - w.pts[i - 1][0]) * t, w.pts[i - 1][1] + (w.pts[i][1] - w.pts[i - 1][1]) * t]));
      }
      if (on[i] <= PAST_M) { nodes.push(w.nodes[i]); pts.push(w.pts[i]); }
    }
    return { ...w, nodes, pts };
  }
  return w;
}
/** How much further than its square a big street is laid, for the square's far side to cut. */
const FAR_M = 420;
/** Where that street leaves the edge's squares for good, and which way it points there. */
function stop({ pts, u }) {
  let out = null;
  let was = false;
  for (let i = 0; i + 1 < pts.length; i++) {
    const l = dist(pts[i], pts[i + 1]);
    const v = [(pts[i + 1][0] - pts[i][0]) / l, (pts[i + 1][1] - pts[i][1]) / l];
    for (let s = 0; s < l; s += 0.5) {
      const p = [pts[i][0] + v[0] * s, pts[i][1] + v[1] * s];
      const on = !!onEdgeTile(...p) || onRoadTile(...p);
      if (was && !on) return out;
      if (on) out = { last: p, dir: v };
      was ||= on;
    }
  }
  return out ?? { last: pts.at(-1), dir: u, loose: true };
}
const nodesOf = (ways) => { const on = new Set(); for (const w of ways.values()) if (big(w.cls) || freeway(w.cls)) for (const n of w.nodes) on.add(n); return on; };
/** The map's own way under this end (a drive's end does not say which it is). */
function ownWay(e) {
  if (e.id) return byId.get(e.id);
  let best = null;
  for (const w of WAYS) if (w.k === 'road') for (let i = 0; i + 1 < w.pts.length; i++) {
    const [a, b] = [w.pts[i], w.pts[i + 1]];
    const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((e.at[0] - a[0]) * (b[0] - a[0]) + (e.at[1] - a[1]) * (b[1] - a[1])) / l2));
    const d = dist(e.at, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    if (d < 1.5 && (!best || d < best.d)) best = { d, w };
  }
  return best?.w;
}
/** The part of the way that leaves the map at `e` and comes to one of these nodes within `far`: cut off there. */
function runsTo(w, e, on, far) {
  let near = 0;
  let best = Infinity;
  for (let i = 0; i + 1 < w.pts.length; i++) {
    const l = dist(w.pts[i], w.pts[i + 1]);
    const d = dist(w.pts[i], e.at) + dist(e.at, w.pts[i + 1]) - l;
    if (d < best) [best, near] = [d, i];
  }
  const [a, b] = [w.pts[near], w.pts[near + 1]];
  const step = (b[0] - a[0]) * e.u[0] + (b[1] - a[1]) * e.u[1] > 0 ? 1 : -1;
  let run = 0;
  let last = e.at;
  for (let i = step > 0 ? near + 1 : near; i >= 0 && i < w.pts.length; i += step) {
    run += dist(last, w.pts[i]);
    last = w.pts[i];
    if (run > far) return null;
    if (on.has(w.nodes[i])) return { at: last, part: step > 0 ? { pts: w.pts.slice(0, i + 1), nodes: w.nodes.slice(0, i + 1) } : { pts: w.pts.slice(i), nodes: w.nodes.slice(i) } };
  }
  return null;
}

/** Whether this end of a small street or a drive lies on the asphalt of one of these big roads, or of one the map draws there. */
function onRoad(e, lines) {
  const p = [e.at[0] + e.u[0] * 0.3, e.at[1] + e.u[1] * 0.3];
  const off = (a, b) => {
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (dist(a, b) ** 2 || 1)));
    return dist(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  };
  if (lines.some((w) => big(w.cls) && w.pts.slice(1).some((b, i) => off(w.pts[i], b) < Math.max(3.6, (Number(w.tags.lanes ?? 2) * 3.66) / 2)))) return true;
  return ROAD_TILES.some((t) => e.at[0] >= t.x0 && e.at[0] <= t.x1 && e.at[1] >= t.z0 && e.at[1] <= t.z1
    && roadsOf(t).streets.some((s) => s[5] !== e.id && big(byId.get(s[5])?.cls ?? '') && s[6] < 1 && off([s[0], s[1]], [s[2], s[3]]) < s[4] - 0.3));
}

/** Whether traffic on the way leaves the map at this end. */
function flows(way, e) {
  let near = 0;
  let best = Infinity;
  for (let i = 0; i + 1 < way.pts.length; i++) {
    const m = [(way.pts[i][0] + way.pts[i + 1][0]) / 2, (way.pts[i][1] + way.pts[i + 1][1]) / 2];
    const l = dist(way.pts[i], way.pts[i + 1]);
    const d = Math.max(0, dist(m, e.at) - l / 2);
    if (d < best) [best, near] = [d, i];
  }
  const [a, b] = [way.pts[near], way.pts[near + 1]];
  return (b[0] - a[0]) * e.u[0] + (b[1] - a[1]) * e.u[1] > 0;
}
/** Without points that lie on the line between their neighbours (or on top of one). */
function thin(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [out.at(-1), pts[i], pts[i + 1]];
    if (dist(a, b) < 1) continue;
    const l = dist(a, c) || 1;
    if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l > 0.15) out.push(b);
  }
  out.push(pts.at(-1));
  return out;
}
/** The first of these ways a road from `e` straight on comes to within `far`. */
function meets(e, lines, far) {
  let best = null;
  for (const w of lines) for (let i = 0; i + 1 < w.pts.length; i++) {
    const [a, b] = [w.pts[i], w.pts[i + 1]];
    const d = [b[0] - a[0], b[1] - a[1]];
    const det = e.u[0] * d[1] - e.u[1] * d[0];
    if (Math.abs(det) < 1e-9) continue;
    const q = [a[0] - e.at[0], a[1] - e.at[1]];
    const s = (q[0] * d[1] - q[1] * d[0]) / det;
    const t = (q[0] * e.u[1] - q[1] * e.u[0]) / det;
    if (s < -0.5 || s > far || t < 0 || t > 1 || Math.abs(det) / dist(a, b) < 0.4) continue;
    if (!best || s < best.d) best = { d: s, at: [e.at[0] + e.u[0] * s, e.at[1] + e.u[1] * s], way: w };
  }
  return best;
}
export { EDGE_TILES, onEdgeTile };
