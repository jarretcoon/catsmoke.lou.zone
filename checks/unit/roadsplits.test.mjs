// Where a two-way street becomes two one-way halves, the map draws the first yards of each half as a slant from the one shared node. Each half starts beside
// the middle instead, its outer curb in line; and wherever one road carries another on, no slit opens between the two (Main Street, Paradise Road, 12-27).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { carriageway, clipAcross, roadGrid } from '../../src/districts/stripClip.ts';
import { localChunks, oneOwner, stripTiles } from '../../src/districts/stripTiles.ts';
import * as R from '../../src/world/realScale.ts';
import { buildDistrict } from '../../src/world/roadGen.ts';
import { carriedOn } from '../../src/world/roadgen/curve.ts';
import { netOf } from '../../src/world/roadgen/build.ts';
import { splitsApart } from '../../src/world/roadgen/splits.ts';

const LANE = 3.66;
const way = (id, pts, nodes, lanes, oneway, cls = 'secondary') => ({ id, k: 'road', cls, tags: { lanes: String(lanes), name: 'Main Street', ...(oneway ? { oneway: 'yes' } : {}) }, nodes, pts });
/** A road coming up from the south (north is -z), and its halves going on north: the traffic that goes on keeps right, to the east. */
const street = (lanes, up, down) => [
  way(1, [[0, 100], [0, 0]], [10, 11], lanes, false),
  way(2, [[0, 0], [6, -12], [6, -80]], [11, 12, 13], up, true),
  way(3, [[-6, -80], [-6, -12], [0, 0]], [14, 15, 11], down, true),
];
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) < by, `${what}: ${a.toFixed(2)} is not ${b.toFixed(2)}`);

test('each half of a street that splits starts where its lanes are, its outer curb in line with the road before', () => {
  const { ways, splits } = splitsApart(street(5, 3, 2));
  const wide = 5 * LANE;
  assert.equal(splits.length, 1);
  near(splits[0].out, wide / 2, 0.6, 'the outer curbs');
  near(ways[1].pts[0][0] + 1.5 * LANE, wide / 2, 0.6, "the right-hand half's outer curb");
  near(ways[2].pts[2][0] - LANE, -wide / 2, 0.6, "the left-hand half's outer curb");
  assert.deepEqual(ways[1].pts.slice(1), [[6, -12], [6, -80]], 'the rest of a half stays where the map has it');
  // eight lanes out of seven: the halves lie side by side, neither over the other
  const more = splitsApart(street(7, 5, 3)).ways;
  assert.ok(more[1].pts[0][0] - 2.5 * LANE > more[2].pts[2][0] + 1.5 * LANE - 0.05, 'one half lies over the other');
  // a slant of several points goes out all along, with no way back toward the middle (MGM Road, 12-27)
  const curved = street(1, 1, 1).map((w) => (w.id === 2 ? { ...w, nodes: [11, 20, 21, 12, 13], pts: [[0, 0], [1, -3], [3, -8], [9, -20], [9, -80]] } : w));
  const xs = splitsApart(curved.map((w) => (w.id === 1 ? { ...w, tags: { ...w.tags, lanes: '4' } } : w))).ways[1].pts.map((p) => p[0]);
  assert.ok(xs[0] > 4 && xs.every((x, i) => !i || x >= xs[i - 1] - 0.01), `it goes ${xs.map((x) => x.toFixed(1))}`);
});

test('round the nose of a narrow island the halves stay beside each other, and both stretches of a half meet: no step in the curb (Paradise Road at the Virgin Hotels, 12-28)', () => {
  // the map jumps 8 m out within 4 m, at 65 degrees and more, for an island 30 m long
  const island = (out) => [
    way(1, [[0, 100], [0, 0]], [10, 11], 5, false),
    way(2, [[0, 0], [5, -3]], [11, 12], 2, true),
    way(4, [[5, -3], [5, -34]], [12, 13], 2, true),
    way(3, [[-out, -4], [0, 0]], [15, 11], 3, true),
    way(5, [[-out, -34], [-out, -4]], [14, 15], 3, true),
  ];
  const { ways, splits } = splitsApart(island(8));
  assert.equal(splits.length, 1);
  const [far, on] = [ways[3].pts[1], ways[3].pts[0]];
  assert.ok(far[0] - on[0] <= 0.25 * 4 + 0.01, `${(far[0] - on[0]).toFixed(1)} m out within 4 m`);
  assert.deepEqual(ways[4].pts[1], on, 'the next stretch begins somewhere else');
  // round a wide island the halves are streets of their own
  const loop = island(14);
  assert.equal(splitsApart(loop).ways, loop);
});

test('a street that only meets a divided one keeps its place, and the order of the map makes no difference', () => {
  const cross = [way(1, [[-60, 0], [0, 0]], [10, 11], 2, false), way(2, [[0, 0], [0, -50]], [11, 12], 2, true), way(3, [[0, 50], [0, 0]], [13, 11], 2, true)];
  const same = splitsApart(cross);
  assert.equal(same.splits.length, 0);
  assert.equal(same.ways, cross);
  // two one-way roads that cross over (traffic on the left) are no split either
  const left = street(5, 3, 2).map((w) => ({ ...w, pts: w.pts.map(([x, z]) => [-x, z]) }));
  assert.equal(splitsApart(left).splits.length, 0);
  const by = (list) => [...splitsApart(list).ways].sort((a, b) => a.id - b.id);
  assert.deepEqual(by(street(5, 3, 2)), by([...street(5, 3, 2)].reverse()));
});

const read = (area, pick) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const sets = oneOwner(oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));

test('no slit opens where a street goes on as another', () => {
  const slits = [];
  let joints = 0;
  let splits = 0;
  for (const tile of stripTiles(2300)) {
    const chunks = [{ id: 'south', chunks: localChunks(tile, sets) }];
    const [cx, cz] = [(tile.x0 + tile.x1) / 2, (tile.z0 + tile.z1) / 2];
    const d = clipAcross(buildDistrict({ id: tile.id, sets: chunks, cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y }, origin: { x: cx, z: cz } }));
    const net = netOf(chunks);
    const on = roadGrid(d, (m) => carriageway(m) || m === 'median');
    const widths = new Map(d.entities.filter((e) => e.kind === 'road').map((e) => [e.way, e.width / 2]));
    const ends = carriedOn(net.ways, (w) => widths.get(w.id) ?? 0, net.splits);
    splits += net.splits.filter((s) => s.halves.length === 2).length;
    for (const w of net.ways) {
      const half = widths.get(w.id);
      const e = ends.get(w.id);
      if (!half || !e || w.cls === 'service' || w.cls.endsWith('_link')) continue;
      for (const [dir, p] of [[e.into, w.pts[0]], [e.outOf, w.pts[w.pts.length - 1]]]) {
        if (!dir || p[0] < tile.x0 + 20 || p[0] > tile.x1 - 20 || p[1] < tile.z0 + 20 || p[1] > tile.z1 - 20) continue;
        joints++;
        for (let o = -half + 0.5; o <= half - 0.5; o += 0.4)
          for (const s of [-0.3, -0.1, 0.1, 0.3]) {
            const [x, z] = [p[0] - dir[1] * o + dir[0] * s, p[1] + dir[0] * o + dir[1] * s];
            // (a road that is wider than the next one has bare ground beyond its end there, not a slit)
            const by = (f) => on(x - cx + dir[0] * f, z - cz + dir[1] * f);
            if (!by(0) && by(-1.2) && by(1.2)) slits.push(`${w.id} at ${x.toFixed(1)},${z.toFixed(1)}`);
          }
      }
    }
    const car = roadGrid(d, carriageway);
  }
  assert.ok(joints > 900 && splits > 60, `only ${joints} joints and ${splits} splits were looked at`);
  // (seven are left on 12-27: car park lanes that meet three at a time)
  const at = [...new Set(slits.map((s) => s.split(' ')[0]))].map((id) => slits.find((s) => s.startsWith(id)));
  assert.ok(at.length <= 10, `${at.length} of ${joints} joints have bare ground in them: ${at.slice(0, 12).join('; ')}`);
});

test('a scrap of sidewalk left in the middle of a junction is paved over; an island, and a piece at the road\'s edge, stay', () => {
  const quad = (id, material, x0, x1, z0, z1, y) => ({ id, entity: id, material, positions: Float32Array.from([x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1]), uvs: new Float32Array(8), indices: Uint32Array.from([0, 2, 1, 1, 2, 3]) });
  const walks = { scrap: [0, 2.4, 0, 2.4], island: [-20, -17, -6, 3], edge: [30.1, 32.5, 0, 2.4] };
  // asphalt from -30 to 30 with nothing under the three: a clipped walk has no road below it
  const road = [];
  for (let x = -30; x < 30; x += 0.6) for (let z = -30; z < 30; z += 0.6) if (!Object.values(walks).some(([x0, x1, z0, z1]) => x + 0.3 > x0 && x + 0.3 < x1 && z + 0.3 > z0 && z + 0.3 < z1)) road.push([x, z]);
  const parts = [
    { ...quad('r', 'road/P11/two/2', 0, 1, 0, 1, 0), positions: Float32Array.from(road.flatMap(([x, z]) => [x, 0, z, x + 0.6, 0, z, x, 0, z + 0.6, x + 0.6, 0, z + 0.6])), uvs: new Float32Array(road.length * 8), indices: Uint32Array.from(road.flatMap((_, i) => [0, 2, 1, 1, 2, 3].map((k) => i * 4 + k))) },
    ...Object.entries(walks).map(([id, at]) => quad(id, 'sidewalk', ...at, 0.15)),
  ];
  const d = clipAcross({ id: 't', seed: 0, origin: { x: 0, z: 0 }, parts, entities: [], colliders: [], raised: { walls: [] }, dressing: {}, stats: {} });
  const has = (id, m) => d.parts.some((p) => p.id.startsWith(id) && p.material === m && p.indices.length);
  assert.ok(!has('scrap', 'sidewalk'), 'the scrap is still there');
  assert.ok(roadGrid(d, carriageway)(1.2, 1.2), 'there is bare ground where the scrap was');
  assert.ok(Math.max(...d.parts.filter((p) => p.material === 'corner').flatMap((p) => [...p.positions].filter((_, i) => i % 3 === 1))) < 0, 'its asphalt stands up out of the road');
  assert.ok(has('island', 'sidewalk') && has('edge', 'sidewalk'), 'an island or a piece at the edge went too');
});
