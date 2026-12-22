// No road, ramp or deck may hang in front of a door or a start spot of the true-size map: everything drawn within 30 m in front of one lies on the
// ground Lou walks on. It caught Bellagio Drive, lifted 6.5 m over a covered service road, running up across the Bellagio's own front door.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { buildDistrict } = await import('../../src/world/roadGen.ts');
const { pathsOf } = await import('../../src/world/roadgen/paths.ts');
const R = await import('../../src/world/realScale.ts');
const { buildNet, heightsOf } = await import('../../src/world/roadgen/network.ts');
const { localChunks, oneOwner, stripTiles } = await import('../../src/districts/stripTiles.ts');
const { INSIDES } = await import('../../src/gameplay/insides.ts');
const { REAL_PLACES } = await import('../../src/realMap/places.ts');
const { solidsOf } = await import('./lib/districts-headless.mjs');

/** How far in front of a door or a start spot the ground has to be clear, how far to each side, and how high still counts as the ground. */
const FRONT_M = 30;
const SIDE_M = 8;
const HIGH_M = 0.3;

/** Real bridges that stand in front of one, by way id and why. Nothing else may. */
const REAL_BRIDGES = new Map([]);

const read = (area, re) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => re.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const south = read('south', /^e(-01|\+00)_n/);
const sets = oneOwner(oneOwner(south, read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));

/** What has to be clear: [name, from x, from z, out x, out z, half width]. */
const spots = [
  ...INSIDES.map((row) => {
    const door = row.rooms.at(-1); // each row ends with its doorway or its front
    const [dx, dz] = [(door.x0 + door.x1) / 2, (door.z0 + door.z1) / 2];
    const [ox, oz] = [dx - (row.bounds.minX + row.bounds.maxX) / 2, dz - (row.bounds.minZ + row.bounds.maxZ) / 2];
    const out = Math.abs(ox) > Math.abs(oz) ? [Math.sign(ox), 0] : [0, Math.sign(oz)];
    return [`door of ${row.id}`, dx, dz, ...out, SIDE_M];
  }),
  ...REAL_PLACES.flatMap((p) => {
    const out = [Math.sin(p.face), Math.cos(p.face)];
    return [
      [`start at ${p.id}`, p.lou[0], p.lou[1], ...out, SIDE_M],
      [`car at ${p.id}`, p.car[0], p.car[1], ...out, SIDE_M],
    ];
  }),
];

/** The roads round a spot, built as a district tile builds them: the same ways (a tunnel lies under the ground here and is left out) and reach. */
function around(x, z, build) {
  const tile = { id: 'door', x0: x - FRONT_M - 10, x1: x + FRONT_M + 10, z0: z - FRONT_M - 10, z1: z + FRONT_M + 10 };
  const chunks = localChunks(tile, sets);
  return build({ id: tile.id, sets: [{ id: 'south', chunks }], cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y }, origin: { x, z } });
}

/** Road surface, and what holds it up; poles, signs and lamps are furniture. */
const SURFACE = /^(road\/|corner|shoulder|sidewalk|median|curb|deck|abutment|pier|ballast)/;

const inFront = ([, x, z, ux, uz, half], px, pz) => {
  const along = (px - x) * ux + (pz - z) * uz;
  return along >= -1 && along <= FRONT_M && Math.abs((px - x) * uz - (pz - z) * ux) <= half;
};

/** The highest road surface in front of a spot, over the ground: { high, way }. */
function highest(spot) {
  const [, x, z] = spot;
  const d = around(x, z, buildDistrict);
  let worst = { high: 0, way: 0 };
  for (const part of d.parts) {
    if (!SURFACE.test(part.material)) continue;
    const way = Number(/way\/(\d+)/.exec(part.entity ?? part.id)?.[1] ?? 0);
    if (REAL_BRIDGES.has(way)) continue;
    const p = part.positions;
    for (let t = 0; t < part.indices.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => {
        const i = part.indices[t + k] * 3;
        return [p[i] + x, p[i + 1], p[i + 2] + z];
      });
      // the corners, the middles of the edges and the middle: a long ramp triangle is high somewhere between its ends
      for (const [wa, wb, wc] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]]) {
        const [px, py, pz] = [0, 1, 2].map((k) => a[k] * wa + b[k] * wb + c[k] * wc);
        if (!inFront(spot, px, pz)) continue;
        const high = py - R.y(px, pz);
        if (high > worst.high) worst = { high, way };
      }
    }
  }
  return worst;
}

test('D1 no road, ramp or deck is more than 0.3 m up within 30 m in front of a door or a start spot', () => {
  const bad = spots.map((s) => ({ s, ...highest(s) })).filter((r) => r.high > HIGH_M);
  assert.deepEqual(bad.map((r) => `${r.s[0]}: ${r.high.toFixed(2)} m, way ${r.way}`), []);
});

test('D2 the lanes traffic drives in front of one are on the ground as well', () => {
  const bad = [];
  for (const spot of spots) {
    const [name, x, z] = spot;
    for (const lane of around(x, z, pathsOf).lanes) {
      const p = lane.points;
      let near = false;
      for (let i = 0; i + 1 < p.length && !near; i += 2) near = inFront(spot, p[i], p[i + 1]);
      if (near && lane.y - R.y(x, z) > HIGH_M && !REAL_BRIDGES.has(Number(/way\/(\d+)/.exec(lane.id)[1]))) bad.push(`${name}: ${lane.id} at ${(lane.y - R.y(x, z)).toFixed(2)} m`);
    }
  }
  assert.deepEqual(bad, []);
});

test('D3 a short bridge over a covered service way lies on the ground, the way just under it; over any other road it stays a deck', () => {
  const way = (id, pts, nodes, tags, cls) => ({ id, pts, nodes, tags: { highway: cls, ...tags }, k: 'road', cls });
  const bridge = way(1, [[0, -8], [0, 8]], [1, 2], { bridge: 'yes', layer: '1' }, 'unclassified');
  for (const [tags, high] of [[{ covered: 'yes' }, false], [{}, true]]) {
    const net = buildNet([bridge, way(2, [[-9, 0], [9, 0]], [3, 4], tags, 'service')], []);
    assert.equal(heightsOf(net, net.byId.get(1))[0] > 1, high);
    const under = heightsOf(net, net.byId.get(2))[0];
    assert.ok(high ? under === 0 : under < 0 && under > -0.02, `the way beneath is at ${under}`);
  }
});

test('D4 the Bellagio\'s paving lies under road level, so the drive across its forecourt is seen', { timeout: 300_000 }, async () => {
  const { THREE, builders } = await solidsOf(['heroBellagio']);
  const down = new THREE.Raycaster();
  for (const [x, z] of [[-240, 323], [-222, 345], [-190, 385]]) {
    down.set(new THREE.Vector3(x, 0.25, z), new THREE.Vector3(0, -1, 0)); // from just over the ground, under every roof
    let top = -Infinity;
    for (const b of builders.values()) {
      b.mount.updateMatrixWorld(true);
      for (const h of down.intersectObject(b.mount, true)) top = Math.max(top, h.point.y);
    }
    assert.ok(top > -0.03 && top < -0.008, `the paving at ${x},${z} is at ${top.toFixed(3)}, against a road at 0`);
  }
});
