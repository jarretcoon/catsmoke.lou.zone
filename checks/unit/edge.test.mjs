// The edge of the city on the true-size map (scripts/edge-of-town.mjs, src/districts/edgeCityPlan.ts, src/districts/edgePlan.ts): the walls, the houses behind
// them and the closures, tried against the map's own roads, buildings and lanes rather than against the picture the script worked them out from.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { AREAS, CHUNKS, ROAD_TILES, roadsOf } from '../../scripts/edge-map.mjs';
import { assemble } from '../../scripts/edge-roads.mjs';
import { BIG, DRIVE, FENCE, FREEWAY, NONE, SMALL, SOLID_TOP, WALL_HALF, edgeCity, stopParts, stopSolid, wallPieces } from '../../src/districts/edgeCityPlan.ts';
import { drivenPart, edgeChunks, goneAt, innerWays, onClosed, portalsOf } from '../../src/districts/edgePlan.ts';
import { EDGE_TILES } from '../../src/districts/edgeTiles.ts';
import { localChunks } from '../../src/districts/stripTiles.ts';
import { createLaneNet, tileGraph } from '../../src/streaming/laneGraph.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { inRing } from '../../src/world/buildingGen.ts';
import { pavedLines, streetLines } from '../../src/world/roadgen/build.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { laneMap } from '../../src/world/laneMap.ts';

const FILE = JSON.parse(fs.readFileSync('data/street/edge.json', 'utf8'));
const ROADS = JSON.parse(fs.readFileSync('data/street/edge-roads.json', 'utf8'));
const CITY = edgeCity(FILE);
const PIECES = wallPieces(FILE);
const PORTALS = portalsOf(ROADS);
const CLOSED = new Set(ROADS.closed);
const boxOf = (t) => [t.x0, t.z0, t.x1, t.z1];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Things with a box, by squares of 60 m. */
class Near {
  cells = new Map();
  add(o, x0, z0, x1, z1) {
    for (let i = Math.floor(x0 / 60); i <= Math.floor(x1 / 60); i++) for (let j = Math.floor(z0 / 60); j <= Math.floor(z1 / 60); j++) {
      const k = i * 65536 + j;
      const l = this.cells.get(k);
      if (l) l.push(o);
      else this.cells.set(k, [o]);
    }
  }
  at(x, z) { return this.cells.get(Math.floor(x / 60) * 65536 + Math.floor(z / 60)) ?? []; }
}
const off = ([ax, az, bx, bz], x, z) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
/** Every piece of asphalt: the map's and what is laid past it, [ax, az, bx, bz, half width]. */
const asphalt = new Near();
const paved = [];
const pave = (l) => { paved.push(l); asphalt.add(l, Math.min(l[0], l[2]) - 40, Math.min(l[1], l[3]) - 40, Math.max(l[0], l[2]) + 40, Math.max(l[1], l[3]) + 40); };
for (const t of ROAD_TILES) {
  for (const l of roadsOf(t).paved) pave(l);
  for (const l of pavedLines([{ id: 'edge', chunks: localChunks(t, innerWays(ROADS)) }], boxOf(t))) pave(l);
}
for (const t of EDGE_TILES) for (const l of pavedLines([{ id: 'edge', chunks: edgeChunks(t, CHUNKS, ROADS) }], boxOf(t))) pave(l);
/** How far a point is from the nearest asphalt's edge (less than nothing on it). */
const clear = (x, z) => asphalt.at(x, z).reduce((m, l) => Math.min(m, off(l, x, z) - l[4]), Infinity);

const buildings = new Near();
for (const a of AREAS) if (a.k === 'building') for (const p of a.polys) {
  const [xs, zs] = [p.o.map((q) => q[0]), p.o.map((q) => q[1])];
  buildings.add({ id: a.id, o: p.o }, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
}
const building = (x, z) => buildings.at(x, z).find((b) => inRing([x, z], b.o))?.id;
/** The map's lots, lawns and pools: what somebody lays on the ground there. */
const lots = new Near();
for (const a of AREAS) if (a.k !== 'building') for (const p of a.polys) {
  const [xs, zs] = [p.o.map((q) => q[0]), p.o.map((q) => q[1])];
  lots.add({ id: a.id, o: p.o }, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
}
const lot = (x, z) => lots.at(x, z).find((b) => inRing([x, z], b.o))?.id;
const spot = (x, z) => `${x.toFixed(1)}, ${z.toFixed(1)}`;

test('the roads past the border are what the script makes of the map', () => {
  const made = assemble();
  assert.deepEqual(made.ways.map((w) => [w.id, w.pts, w.nodes]), ROADS.ways.map((w) => [w.id, w.pts, w.nodes]));
  assert.deepEqual([made.whole, made.inner, made.closed], [ROADS.whole, ROADS.inner, ROADS.closed]);
});

test('the wall goes all the way round: every stretch begins where another ends, and only freeways and railroads go through', () => {
  const ends = new Map();
  const at = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  for (const w of FILE.walls) {
    const [a, b] = [[w[1], w[2]], w.slice(-2)];
    ends.set(at(a), (ends.get(at(a)) ?? 0) + 1);
    ends.set(at(b), (ends.get(at(b)) ?? 0) - 1);
  }
  assert.deepEqual([...ends].filter(([, n]) => n), [], 'a wall stops with nothing after it');
  const rails = CHUNKS.flatMap((c) => c.ways).filter((w) => w.k === 'rail').flatMap((w) => w.pts.slice(1).map((p, i) => [...w.pts[i], ...p]));
  const open = PIECES.filter((p) => p.kind === NONE);
  assert.ok(open.length > 5);
  const bad = open.filter((p) => {
    const m = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2];
    return !PORTALS.some((q) => dist(m, [q.x, q.z]) < q.half + 90) && !rails.some((r) => off(r, ...m) < 26);
  });
  assert.deepEqual(bad.map((p) => spot(...p.a)), [], 'a gap in the wall that no freeway or railroad goes through');
});

test('no wall, plant, palm or pilaster stands on asphalt or in a building', () => {
  const bad = [];
  for (const p of PIECES) if (p.kind !== NONE) for (let k = 0; k <= Math.ceil(p.len / 2); k++) {
    const t = k / Math.ceil(p.len / 2);
    const [x, z] = [p.a[0] + (p.b[0] - p.a[0]) * t, p.a[1] + (p.b[1] - p.a[1]) * t];
    // (the screened fence behind a closed street stands across the end of it)
    if (p.kind !== FENCE && clear(x, z) < WALL_HALF + 0.3) bad.push(`wall on a road at ${spot(x, z)}: ${clear(x, z).toFixed(2)}`);
    if (building(x, z)) bad.push(`wall in ${building(x, z)} at ${spot(x, z)}`);
    if (lot(x, z)) bad.push(`wall on ${lot(x, z)} at ${spot(x, z)}`);
  }
  for (const [what, list, room] of [['plant', CITY.plants, 0.3], ['palm', CITY.palms, 0.4], ['pilaster', CITY.piers, 0.25]]) for (const p of list) {
    if (clear(p.x, p.z) < room) bad.push(`${what} on a road at ${spot(p.x, p.z)}: ${clear(p.x, p.z).toFixed(2)}`);
    if (building(p.x, p.z)) bad.push(`${what} in ${building(p.x, p.z)} at ${spot(p.x, p.z)}`);
  }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} in all`);
});

test('every house stands with its yard behind the wall, off the roads, the buildings and its neighbours', () => {
  assert.ok(CITY.houses.length > 15000, `${CITY.houses.length}`);
  const walls = new Near();
  for (const p of PIECES) if (p.kind !== NONE) walls.add(p, Math.min(p.a[0], p.b[0]) - 2, Math.min(p.a[1], p.b[1]) - 2, Math.max(p.a[0], p.b[0]) + 2, Math.max(p.a[1], p.b[1]) + 2);
  const bad = [];
  const seen = new Near();
  for (const h of CITY.houses) {
    const a = (h.deg * Math.PI) / 180;
    const [u, r] = [[Math.sin(a), -Math.cos(a)], [Math.cos(a), Math.sin(a)]];
    // the house itself: 14 yards wide, from the garage door to the back wall
    for (const [s, f] of [[-6.4, 9], [6.4, 9], [-6.4, -5.4], [6.4, -5.4], [0, 0], [0, 9], [0, -5.4]]) {
      const [x, z] = [h.x + r[0] * s + u[0] * f, h.z + r[1] * s + u[1] * f];
      if (clear(x, z) < 1.5) bad.push(`house on a road at ${spot(x, z)}: ${clear(x, z).toFixed(1)}`);
      if (building(x, z)) bad.push(`house in ${building(x, z)} at ${spot(x, z)}`);
      if (lot(x, z)) bad.push(`house on ${lot(x, z)} at ${spot(x, z)}`);
      if (walls.at(x, z).some((p) => off([...p.a, ...p.b], x, z) < 0.4)) bad.push(`house through a wall at ${spot(x, z)}`);
    }
    if (seen.at(h.x, h.z).some((o) => dist([o.x, o.z], [h.x, h.z]) < 12.4)) bad.push(`two houses in one at ${spot(h.x, h.z)}: ${dist([h.x, h.z], [seen.at(h.x, h.z).find((o) => dist([o.x, o.z], [h.x, h.z]) < 12.4)].map((o) => [o.x, o.z])[0]).toFixed(1)}`);
    seen.add(h, h.x - 13, h.z - 13, h.x + 13, h.z + 13);
  }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} in all`);
});

test('every street that leaves the map has an end: a closure, a last bridge, or another road', () => {
  const { ends } = assemble();
  assert.ok(ends.length > 200, `${ends.length}`);
  const bad = [];
  for (const e of ends) {
    const kinds = { big: [BIG], small: [SMALL, BIG], dead: [SMALL, BIG, DRIVE], drive: [DRIVE, SMALL, BIG] }[e.kind];
    if (!kinds) { if (e.kind === 'joins' && clear(...e.last) > 0.5) bad.push(`${e.name || 'a drive'} joins nothing at ${spot(...e.last)}`); continue; }
    if (e.kind !== 'big' && building(e.last[0] - e.dir[0], e.last[1] - e.dir[1])) continue; // it goes into a building and does not come out (the Convention Center's)
    if (!CITY.stops.some((s) => kinds.includes(s.kind) && dist([s.x, s.z], e.last) < Math.max(s.left, s.right) + 16)) bad.push(`${e.kind} ${e.name} is open at ${spot(...e.last)}`);
  }
  // and the other way: every last point of a way laid past the border is another road's too, or has one of them across it
  const laid = [...ROADS.ways, ...CHUNKS.flatMap((c) => c.ways).filter((w) => ROADS.whole.includes(w.id))].filter((w) => w.k === 'road');
  const uses = new Map();
  for (const w of new Map([...CHUNKS.flatMap((c) => c.ways), ...laid].map((w) => [w.id, w])).values()) if (w.k === 'road') for (const n of w.nodes) uses.set(n, (uses.get(n) ?? 0) + 1);
  for (const w of laid) for (const [n, p] of [[w.nodes[0], w.pts[0]], [w.nodes.at(-1), w.pts.at(-1)]]) {
    if (uses.get(n) > 1 || building(...p) || !EDGE_TILES.some((t) => p[0] > t.x0 && p[0] < t.x1 && p[1] > t.z0 && p[1] < t.z1)) continue;
    if (CITY.stops.some((q) => dist([q.x, q.z], p) < Math.max(q.left, q.right) + 16) || PORTALS.some((q) => dist([q.x, q.z], p) < q.half + 90)) continue;
    if (paved.some((l) => l !== null && Math.min(dist([l[0], l[1]], p), dist([l[2], l[3]], p)) > 0.5 && off(l, ...p) < l[4])) continue; // it comes out on a road's side
    bad.push(`${w.tags.name ?? w.cls} (${w.id}) stops at ${spot(...p)}`);
  }
  // a piece of road on an edge square's far side comes to one as well
  for (const t of EDGE_TILES) for (const s of streetLines([{ id: 'edge', chunks: edgeChunks(t, CHUNKS, ROADS) }], boxOf(t))) for (const [px, pz, x, z] of [s, [s[2], s[3], s[0], s[1]]]) {
    const l = Math.hypot(x - px, z - pz) || 1;
    if (Math.min(Math.abs(x - t.x0), Math.abs(x - t.x1), Math.abs(z - t.z0), Math.abs(z - t.z1)) > 0.05) continue;
    const [nx, nz] = [x + (x - px) / l, z + (z - pz) / l];
    if ([...EDGE_TILES, ...ROAD_TILES].some((o) => nx >= o.x0 && nx <= o.x1 && nz >= o.z0 && nz <= o.z1)) continue;
    if (!CITY.stops.some((q) => dist([q.x, q.z], [x, z]) < Math.max(q.left, q.right) + 40) && !PORTALS.some((q) => dist([q.x, q.z], [x, z]) < q.half + 90)) bad.push(`a road runs into the sand at ${spot(x, z)}`);
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('a closure shuts its street from curb to curb, and nothing gets over a wall', () => {
  assert.ok(SOLID_TOP > 2.1, 'Lou jumps higher than that');
  for (const s of CITY.stops) {
    const [ax, az, bx, bz] = stopSolid(s);
    assert.ok(Math.abs(Math.hypot(bx - ax, bz - az) - s.left - s.right) < 0.01);
    for (let k = 0; k <= 8; k++) assert.equal(building(ax + ((bx - ax) * k) / 8, az + ((bz - az) * k) / 8), undefined, `a closure in a building at ${spot(s.x, s.z)}`);
    const parts = stopParts(s, 1);
    assert.ok(parts.length > 0);
    // what is seen is as wide as what is solid: no invisible wall beside the last barricade, no room for Lou between two
    const across = parts.map((p) => (p.x - s.x) * s.r[0] + (p.z - s.z) * s.r[1]);
    assert.ok(Math.min(...across) < -s.left + 2.6 && Math.max(...across) > s.right - 2.6, `closure at ${spot(s.x, s.z)}`);
  }
});

test('nobody drives into a closure or a wall: the lanes traffic uses keep clear of them, and those under the last bridges lead out', () => {
  const inner = innerWays(ROADS);
  const net = createLaneNet();
  const graph = (t, chunks, past, shut = CLOSED) => {
    const paths = pathsOf({ sets: [{ id: 'south', chunks }], cut: boxOf(t), ground: { y: () => 0 } });
    const lanes = [...paths.lanes, ...paths.gaps].filter((l) => !onClosed(l.id, shut));
    net.add(tileGraph({ id: t.id, lanes: past ? drivenPart(lanes, PORTALS) : lanes, ...laneMap(chunks, paths), box: boxOf(t), ...(past ? { exit: (x, z) => goneAt(PORTALS, x, z) } : {}) }));
  };
  // the map's tiles that a closure or a square past the border touches
  const beside = (t) => EDGE_TILES.some((e) => e.x0 <= t.x1 && e.x1 >= t.x0 && e.z0 <= t.z1 && e.z1 >= t.z0) || CITY.stops.some((s) => s.x > t.x0 - 30 && s.x < t.x1 + 30 && s.z > t.z0 - 30 && s.z < t.z1 + 30);
  // (S1's and Town Square's own districts know nothing of the streets past the border: s1Boulevard.district.ts, s2TownSquare.district.ts)
  for (const t of ROAD_TILES) if (beside(t)) /^s\d/.test(t.id) ? graph(t, localChunks(t, t.sets), false, new Set()) : graph(t, localChunks(t, [...t.sets, ...inner]), false);
  for (const t of EDGE_TILES) graph(t, edgeChunks(t, CHUNKS, ROADS), true);
  const things = [
    ...CITY.stops.map((s) => { const q = stopSolid(s); return { what: `closure ${s.kind}`, line: q.slice(0, 4), room: q[4] + 1.1 }; }),
    ...PIECES.filter((p) => p.kind !== NONE).map((p) => ({ what: 'wall', line: [...p.a, ...p.b], room: WALL_HALF + 1.1 })),
    ...CITY.palms.map((p) => ({ what: 'palm', line: [p.x, p.z, p.x, p.z], room: 1.4 })),
  ];
  const bad = [];
  const out = [];
  for (const o of things) {
    const [ax, az, bx, bz] = o.line;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      const count = net.near(x, z, o.room, out);
      // (a lane that comes from where the street is closed begins at the closure: a car enters it 7 m on at the soonest, trafficSim.ts)
      // (nor does it matter to a car on a ramp 15 ft over its head)
      for (let i = 0; i < count; i++) if (out[i].alive && segOff(out[i], x, z, out[i].prev.length ? 0 : 4) < o.room) { bad.push(`${o.what} at ${spot(x, z)} in ${out[i].id ?? 'a lane'}`); break; }
    }
  }
  assert.deepEqual([...new Set(bad)].slice(0, 20), [], `${bad.length} in all`);
  // every freeway is still driven: at each last bridge lanes come in and go out
  for (const p of PORTALS) {
    const count = net.near(p.x, p.z, p.half, out);
    const alive = out.slice(0, count).filter((s) => s.alive);
    assert.ok(alive.length >= 2, `nobody drives under the bridge at ${spot(p.x, p.z)}`);
  }
});
/** The cells of the road data a file reads: those its import.meta.glob names ({a,b} and *). */
function cellsOf(file) {
  const out = [];
  for (const [, set, pattern] of fs.readFileSync(file, 'utf8').matchAll(/data\/osm\/chunks\/(\w+)\/([^']+)\.json/g)) {
    const re = new RegExp(`^${pattern.replace(/[+]/g, '\\+').replace(/\{([^}]*)\}/g, (_, l) => `(${l.replaceAll(',', '|')})`).replaceAll('*', '.*')}\\.json$`);
    for (const f of fs.readdirSync(`data/osm/chunks/${set}`)) if (re.test(f) && f !== 'index.json') out.push(JSON.parse(fs.readFileSync(`data/osm/chunks/${set}/${f}`, 'utf8')));
  }
  return out;
}
test('a road tile reads every street on it: Eastern Avenue begins in a cell of the data beside the tiles, and once was not there', () => {
  const bad = [];
  for (const [file, mine] of [['stripRoads', /^strip-roads/], ['airportRoads', /^(town|airport|east)-roads/], ['downtownRoads', /^downtown/]]) {
    const tiles = ROAD_TILES.filter((t) => mine.test(t.id));
    assert.ok(tiles.length > 5, `${file}: ${tiles.length} tiles`);
    const read = new Set(cellsOf(`src/districts/${file}.district.ts`).flatMap((c) => c.ways).map((w) => w.id));
    for (const t of tiles) for (const c of localChunks(t, t.sets)) for (const w of c.ways) {
      if (w.k !== 'road' || read.has(w.id) || /service|footway|path|cycleway|steps/.test(w.cls)) continue;
      if (pavedLines([{ id: 'one', chunks: [{ ways: [w], nodes: [] }] }], boxOf(t)).some((l) => dist([l[0], l[1]], [l[2], l[3]]) > 0.5)) bad.push(`${t.id}: ${w.tags.name ?? w.cls} (${w.id})`);
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});
test('no house or palm of a square goes missing: each stands in the sphere its mesh is looked for by, near and from afar', async () => {
  const made = await solidsOf(['cityEdge'], '?district=strip&map=real', ["world/builder.ts"]);
  const { THREE, game: { viewer } } = made;
  const at = new THREE.Matrix4();
  const lost = [];
  let looked = 0;
  for (const [id, b] of made.builders) {
    if (!/^edge-city/.test(id)) continue;
    const meshes = [];
    b.mount.traverse((o) => { if (o.isInstancedMesh) meshes.push(o); });
    for (const [where, x] of [['near', b.frame.x], ['afar', b.frame.x + 3000]]) {
      viewer.cam.set(x, 2, b.frame.z);
      for (const f of b.updaters) f(0, 0, 0);
      // the loader looks at them all as a square comes in (partCull.ts), and what is put on later is what is drawn by
      if (where === 'near') for (const m of meshes) m.computeBoundingSphere();
      for (const m of meshes) for (let i = 0; m.visible && i < m.count; i++) {
        m.getMatrixAt(i, at);
        looked++;
        const [px, pz] = [at.elements[12] - m.boundingSphere.center.x, at.elements[14] - m.boundingSphere.center.z];
        if (Math.hypot(px, pz) > m.boundingSphere.radius) lost.push(`${id} ${m.name} ${where}`);
      }
    }
  }
  assert.ok(looked > 40000, `${looked} looked at`);
  assert.deepEqual([...new Set(lost)], []);
});

/** How far a point is from the middle of a lane's segment, its first `from` metres aside, and what of it is up on a bridge. */
function segOff(s, x, z, from) {
  let best = Infinity;
  for (let i = 0; 2 * i + 3 < s.pts.length; i++) {
    if (s.cum[i + 1] <= from || Math.max(s.ys[i], s.ys[i + 1]) > 4.4) continue;
    const t = Math.max(0, (from - s.cum[i]) / (s.cum[i + 1] - s.cum[i]));
    const [ax, az, bx, bz] = s.pts.slice(2 * i, 2 * i + 4);
    best = Math.min(best, off([ax + (bx - ax) * t, az + (bz - az) * t, bx, bz], x, z));
  }
  return best;
}

test('no house of ours stands in a building of the town as it is really built (the script once left out all of it north of Tropicana Avenue)', { timeout: 200_000 }, async () => {
  const built = await solidsOf(['airport'], '?map=real', []);
  const walls = new Map();
  let most = 0;
  for (const id of built.builders.keys()) {
    if (!id.startsWith('airport-town')) continue;
    for (const c of built.get(id) ?? []) {
      if (!c.isWall || c.minY > 1 || c.topY < 2.2) continue;
      most++;
      for (let i = Math.floor(c.minX / 60); i <= Math.floor(c.maxX / 60); i++) for (let j = Math.floor(c.minZ / 60); j <= Math.floor(c.maxZ / 60); j++) { const k = `${i} ${j}`; if (!walls.has(k)) walls.set(k, []); walls.get(k).push(c); }
    }
  }
  assert.ok(most > 5000, `${most} walls`);
  const houses = CITY.houses;
  assert.ok(houses.length > 15000, `${houses.length} houses`);
  const hit = houses.filter((h) => (walls.get(`${Math.floor(h.x / 60)} ${Math.floor(h.z / 60)}`) ?? []).some((c) => h.x > c.minX && h.x < c.maxX && h.z > c.minZ && h.z < c.maxZ));
  assert.equal(hit.length, 0, `${hit.length} houses in buildings, e.g. ${hit.slice(0, 5).map((h) => `${h.x.toFixed(0)}, ${h.z.toFixed(0)}`).join('; ')}`);
});
