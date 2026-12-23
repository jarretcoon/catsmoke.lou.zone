// The insides of the casinos north of Flamingo Road (src/gameplay/insides.ts): every room stands within the real building's own outline from the map, under
// its roof or with a raised piece of roof over it, and no floor Lou walks on is water to the game.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { INSIDES } from '../../src/gameplay/insides.ts';
import { localChunks, oneOwner } from '../../src/districts/stripTiles.ts';
import { createWater } from '../../src/realMap/water.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import * as R from '../../src/world/realScale.ts';

/**
 * inside: the outlines it stands in (OpenStreetMap ids; or a box [x0, x1, z0, z1] for a part of the building that is not on the map), the building's height,
 * (to within a metre: some fronts are slanted), the rooms (by their place in the row) that are doorways or stand in front of the building on purpose, the rooms
 * with their own raised roof, and the rooms a traffic lane runs through on purpose.
 */
const STANDS_IN = {
  'inside-caesars': { of: ['way/115672893'], roof: 13, front: [1], drive: [1] }, // (the porte-cochère)
  'inside-forum-shops': { of: ['way/34068416'], roof: 17, front: [2] },
  // (the Doge's Palace, 26 m, stands in front of the outline; the last bit is the end of the canal's arm, which the lobby closes over)
  'inside-venetian': { of: ['relation/7770314', [193.5, 206.9, -842, -753], [206.8, 214.4, -778.5, -769.8]], roof: 13, front: [1, 2, 3], raised: [0] },
  'inside-wynn': { of: ['way/111322055', 'way/135291730', 'way/27910891'], roof: 17, front: [4] },
  // (the bar; then its terrace over the lake, with rounded corners, and the lake itself: these two are open air over water. The small box is a notch by the bar's corner)
  'inside-wynn-lake': { of: ['way/111322055', [531.4, 532.4, -1262.8, -1262]], roof: 17, front: [1, 2, 3, 4], lake: [1, 2, 3, 4] },
  'inside-palazzo': { of: ['way/180584269'], roof: 18, front: [2] },
  'inside-encore': { of: ['way/135291730', 'way/27910891'], roof: 17, front: [4] },
  'inside-harrahs': { of: ['way/128622185'], roof: 16, front: [1, 2, 3] },
  'inside-flamingo': { of: ['way/115766962', 'way/115766957', 'way/115766969', 'way/116761035', 'way/116761428', 'way/310585854'], roof: 12, front: [3, 4], raised: [0] },
  // (the hall to the garden runs on under the towers; the garden's passage starts at the towers' north wall)
  'inside-flamingo-garden': { of: ['way/115766957', 'way/310585854', 'way/115766962'], roof: 8, front: [1] },
  'inside-fontainebleau': { of: ['way/134068317', 'way/134068318', 'way/543641007'], roof: 28, front: [1, 2, 5] },
  'inside-resorts': { of: ['way/972129019'], roof: 22, front: [1, 2], raised: [0] },
  'inside-slots': { of: ['way/180250495'], roof: 8, front: [1] },
  'inside-fashion': { of: ['way/180584255', 'way/1421449927'], roof: 18, front: [1] },
  'inside-ti': { of: ['way/33959894'], roof: 15, front: [1] },
  'inside-vanderpump': { of: ['way/61239326'], roof: 10, front: [1] },
  'inside-casino-royale': { of: ['way/181282568'], roof: 10.8, front: [1] },
  // (the lift stands in the tower's foot; the last two are up in the pod and on its mast, over 260 m)
  'inside-strat': { of: ['way/135456188'], roof: 14, front: [1, 2, 3, 4, 5] },
  // (the second room is the peak of the old tent, under the peak of the real one)
  'inside-circus': { of: ['way/135332959', [838.3, 890.1, -2461.7, -2424.3]], roof: 16, front: [], raised: [1] }, // (the round tent, 37 m about (856.9, -2425.7), is not on the map at this size)
  // (its third room is under the real dome, 26 m and more there)
  'inside-adventuredome': { of: ['way/135332959', 'way/135448016'], roof: 11, front: [4], raised: [2], drive: [1, 2] }, // (the link's two crossings; the dome is round, only its room's corners reach the drives)
  'inside-sahara': { of: ['way/135453935'], roof: 11, front: [] },
};

const areas = new Map();
for (const area of readdirSync('data/osm/areas')) {
  for (const file of readdirSync(`data/osm/areas/${area}`).filter((f) => /^e[+-]/.test(f))) {
    for (const a of JSON.parse(readFileSync(`data/osm/areas/${area}/${file}`, 'utf8')).areas) areas.set(a.id, a.polys.map((p) => p.o));
  }
}
const inRing = (x, z, r) => r.reduce((c, [ax, az], i) => {
  const [bx, bz] = r[(i + r.length - 1) % r.length];
  return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !c : c;
}, false);
const within = (of, x, z) => of.some((o) => (typeof o === 'string' ? areas.get(o).some((r) => inRing(x, z, r)) : x >= o[0] && x <= o[1] && z >= o[2] && z <= o[3]));

for (const [id, s] of Object.entries(STANDS_IN)) {
  test(`${id}: its rooms are within the real building, and under its roof`, () => {
    const row = INSIDES.find((i) => i.id === id);
    const out = [];
    row.rooms.forEach((r, n) => {
      if (r.solids || s.front.includes(n)) return;
      if (!s.raised?.includes(n)) assert.ok(r.y1 <= s.roof + 0.05, `room ${n} is ${r.y1} m high, the building ${s.roof}`);
      for (let x = r.x0 + 0.3; x < r.x1; x += 0.5) for (let z = r.z0 + 0.3; z < r.z1; z += 0.5) if (![[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].some(([a, c]) => within(s.of, x + a, z + c))) out.push(`room ${n} (${x.toFixed(1)}, ${z.toFixed(1)})`);
    });
    assert.equal(out.length, 0, `${out.length} spots are out of the building: ${out.slice(0, 5).join(', ')} ... ${out.at(-1)}`);
  });
}

test('no floor of these insides is water: Lou is never pushed about in a room that stands over a mapped pool', () => {
  const water = createWater(JSON.parse(readFileSync('public/realwater.json', 'utf8')));
  const wet = [];
  for (const id of Object.keys(STANDS_IN)) {
    for (const [n, r] of INSIDES.find((i) => i.id === id).rooms.entries()) {
      if (r.solids || r.y0 > 100 || STANDS_IN[id].lake?.includes(n)) continue;
      for (let x = r.x0 + 0.5; x < r.x1; x += 0.5) for (let z = r.z0 + 0.5; z < r.z1; z += 0.5) if (water.push(x, 0.05, z, 0.3)) wet.push(`${id} (${x.toFixed(1)}, ${z.toFixed(1)})`);
    }
  }
  assert.deepEqual(wet.slice(0, 8), []);
  // the terrace over the Wynn's lake and the walk along its shore
  for (let x = 515; x < 531; x += 0.5) for (let z = -1282.6; z < -1263.2; z += 0.5) {
    const [dx, dz] = [Math.max(0, 521.1 - x), Math.max(0, Math.abs(z + 1272.95) - 3.55)];
    if (Math.hypot(dx, dz) < 6.1) assert.ok(!water.push(x, 0.35, z, 0.3), `the terrace is dry at (${x}, ${z})`);
  }
  for (let t = 0; t <= 1; t += 0.05) assert.ok(!water.push(516.9 - 5.8 * t, 0.3, -1263.4 + 19 * t, 0.3), `the walk along the lake is dry at ${t.toFixed(2)}`);
  assert.ok(water.push(505, 0.05, -1273, 0.3), 'and the lake is water');
});

test('no car drives through a room of these insides, but for the few that stand over a drive on purpose', () => {
  const read = (area) => readdirSync(`data/osm/chunks/${area}`).filter((f) => /^e[+-]/.test(f)).sort().map((f) => JSON.parse(readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
  const sets = oneOwner(oneOwner(read('south'), read('strip')), read('strat'));
  for (const [id, s] of Object.entries(STANDS_IN)) {
    const { bounds: b, rooms } = INSIDES.find((i) => i.id === id);
    const area = { id, x0: b.minX - 60, x1: b.maxX + 60, z0: b.minZ - 60, z1: b.maxZ + 60 };
    const { lanes } = pathsOf({ sets: [{ id: 'south', chunks: localChunks(area, sets) }], cut: [area.x0, area.z0, area.x1, area.z1], ground: { y: R.y } });
    assert.ok(id === 'inside-encore' || id === 'inside-flamingo-garden' || id === 'inside-wynn-lake' || lanes.length > 5, `${id}: the lanes round it were found (${lanes.length})`);
    for (const l of lanes) {
      const half = Math.min(l.width / 2, 1.75);
      for (let k = 0; k + 3 < l.points.length; k += 2) {
        const [ax, az, bx, bz] = l.points.slice(k, k + 4);
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2) || 1;
        for (let q = 0; q <= n; q++) {
          const x = ax + ((bx - ax) * q) / n;
          const z = az + ((bz - az) * q) / n;
          const hit = rooms.findIndex((r, i) => !r.solids && r.y0 < 100 && !s.drive?.includes(i) && Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1)) < half);
          assert.equal(hit, -1, `${id}: lane ${l.id} runs through room ${hit} at (${x.toFixed(1)}, ${z.toFixed(1)})`);
        }
      }
    }
  }
});
