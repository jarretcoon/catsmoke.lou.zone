// The hand-built LINQ and High Roller: true size, the map's outlines, and the generic builder stepping aside for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BRACE, CABIN_FLOOR as FLOOR_Y, CABINS, CASINO_ID, CHAYO_ID, HUB_Y, LEG, NORTH_ROW_ID, RADIUS_M, SOUTH_ROW_ID, TOP_M, TOWER_ID, WHEEL_AT } from '../../src/districts/heroLinqFacts.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { FLY, FOUNTAIN, IN_N_OUT, lineAt, PYLON, SHOPS, WALK } from '../../src/districts/heroLinqPlan.ts';
import { treeSpots } from '../../src/districts/heroLinqTrees.ts';

test('H1 the High Roller is 550 ft tall and 520 ft across, with 28 cabins, clear of the ground', () => {
  assert.ok(Math.abs(TOP_M - 550 * 0.3048) < 0.1);
  assert.ok(Math.abs(2 * RADIUS_M - 520 * 0.3048) < 0.2);
  assert.equal(CABINS, 28);
  assert.ok(HUB_Y - RADIUS_M > 7.2, 'the lowest cabin clears the boarding hall');
  const brace = Math.hypot(BRACE.x - LEG.hub, BRACE.y) / 0.3048;
  assert.ok(Math.abs(brace - 330) < 3, `the brace is ${brace.toFixed(0)} ft long, the real one 330`);
  assert.ok(LEG.z < 24, 'the four feet stand on a narrow base, out of the street south of it');
  // LINQ Lane runs past the wheel's east side: its near lane starts at x 420, and only the brace stands across it
  assert.ok(WHEEL_AT[0] + Math.max(LEG.x + 2.6, 10) < 420, 'the legs and the hall stand beside the street');
  assert.ok(WHEEL_AT[0] + BRACE.x - 2.6 > 432, 'the brace stands across it');
});

test('H1b its signs are painted one a step, not a whole sheet in one frame', async () => {
  const made = await solidsOf(['heroLinq']);
  const n = [...made.paints.values()].reduce((a, b) => a + b, 0);
  assert.ok(n > 60, `${n} pictures left for the steps after the build`);
});

test('H2 the outlines it builds on are in the map data and the generic blocks leave them alone', () => {
  const ids = new Set(JSON.parse(fs.readFileSync(new URL('../../data/osm/areas/strip/e+00_n+02.json', import.meta.url))).areas.map((a) => a.id));
  for (const id of [TOWER_ID, CASINO_ID, NORTH_ROW_ID, SOUTH_ROW_ID, CHAYO_ID]) {
    assert.ok(ids.has(id), `${id} is mapped`);
    assert.ok(HERO_IDS.has(id), `${id} is claimed in heroIds.ts`);
  }
});

/** The cabin's inside is there only while he rides, right side out, and Lou stands on its floor clear of the seats. */
function cabinStands(THREE, b, there, lou) {
  const room = b.root.getObjectByName('high-roller-room');
  assert.equal(room.visible, there, 'the cabin inside is there while he rides, and only then');
  if (!there) return;
  room.updateMatrixWorld(true);
  const p = [0, 1, 2].map(() => new THREE.Vector3());
  const n = new THREE.Vector3();
  const cross = new THREE.Vector3();
  const his = room.worldToLocal(lou.clone().sub(new THREE.Vector3(224, 0, -332.5)));
  assert.ok(Math.abs(his.y - FLOOR_Y) < 0.05, `he stands ${his.y.toFixed(2)}, the floor is at ${FLOOR_Y}`);
  let wrong = 0;
  let near = 9;
  for (const m of room.children) {
    const at = m.geometry.getAttribute('position');
    const normals = m.geometry.getAttribute('normal');
    const index = m.geometry.getIndex();
    for (let i = 0; i < (index ?? at).count; i += 3) {
      p.forEach((v, k) => v.fromBufferAttribute(at, index ? index.getX(i + k) : i + k));
      n.fromBufferAttribute(normals, index ? index.getX(i) : i);
      cross.crossVectors(p[1].clone().sub(p[0]), p[2].clone().sub(p[0]));
      if (cross.lengthSq() > 1e-10 && cross.dot(n) < 0) wrong++;
    }
    for (let i = 0; i < at.count; i++) if (at.getY(i) > FLOOR_Y + 0.1 && at.getY(i) < 0) near = Math.min(near, Math.hypot(at.getX(i) - his.x, at.getZ(i) - his.z));
  }
  assert.equal(wrong, 0, `${wrong} faces are inside out`);
  assert.ok(near > 0.5, `something stands ${near.toFixed(2)} m from him`);
}

const inWalk = (x, z) => WALK.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);

test('H3 the shops stand side by side on the walk, none over another, and what they sell is on a list', () => {
  for (const side of ['N', 'S']) {
    const row = SHOPS.filter((s) => s.side === side).sort((a, b) => a.x0 - b.x0);
    for (let i = 1; i < row.length; i++) assert.ok(row[i].x0 >= row[i - 1].x1 - 0.01, `${row[i - 1].id} runs into ${row[i].id}`);
  }
  const lists = ['shopCatalogs.ts', 'world/northBCatalogs.ts', 'world/frontageCatalogs.ts'].map((f) => fs.readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8')).join('');
  for (const s of SHOPS) {
    assert.ok(s.x1 - s.x0 >= 5.9, `${s.id} is wide enough for a door and a window`);
    // where he buys: in front of the door, past the tables
    const z = s.z + (s.side === 'N' ? 1 : -1) * (s.patio ? s.patio + 0.9 : 1.3);
    assert.ok(inWalk((s.x0 + s.x1) / 2, z), `${s.id}: its door is on the walk`);
    if (s.sells) assert.match(lists, new RegExp(`^  '?${s.sells}'?: `, 'm'), `${s.id} sells '${s.sells}', which is a list`);
    assert.ok(!/[\u2013\u2014]/.test(`${s.name} ${s.hint ?? ''}`), s.id);
  }
  assert.ok(!SHOPS.some((s) => s.side === 'S' && s.x0 < IN_N_OUT.x1 - 0.2 && s.x1 > IN_N_OUT.x0 + 0.2), "the In-N-Out's bay is left to it");
});

test('H4 the sign tower is 130 ft, the zipline drops from its tower to the wheel, and the fountain is on the walk', () => {
  assert.ok(Math.abs(PYLON.top - 130 * 0.3048) < 0.1);
  const run = Math.hypot(FLY.land.x - FLY.x1, FLY.land.y - FLY.deck);
  assert.ok(Math.abs(run - 1121 * 0.3048) < 25, `the wire is ${run.toFixed(0)} m`);
  assert.ok(FLY.deck > FLY.land.y + 15);
  for (const [x, z] of FOUNTAIN) assert.ok(inWalk(x, z), `${x}, ${z}`);
});

test('H5 both rides take him there and let him off on open ground, without a jump on the way', async () => {
  const { builders, THREE } = await solidsOf(['heroLinq']);
  const b = builders.get('hero-linq');
  const solid = (p) => b.colliders.find((c) => c.isWall && p.x > c.minX && p.x < c.maxX && p.z > c.minZ && p.z < c.maxZ && p.y + 0.3 > c.minY && p.y + 0.3 < c.topY);
  let t = 0;
  const step = (dt) => {
    t += dt;
    for (const u of b.updaters) u(dt, t, 1);
  };
  for (const [id, secs, topM] of [['fly-linq-real', 30, 38], ['high-roller-real', 240, 160]]) {
    const r = b.rideables.find((x) => x.id === id);
    const at = r.boardPoint(new THREE.Vector3());
    assert.ok(!solid(at), `${id}: he can stand where he gets on`);
    if (id === 'high-roller-real') cabinStands(THREE, b, false);
    r.onBoard();
    const p = r.seat(new THREE.Vector3());
    assert.ok(p.distanceTo(at) < 6, `${id}: it starts where he stands`);
    const last = p.clone();
    let top = 0;
    let time = 0;
    while (!r.wantsExit() && time < 400) {
      step(1 / 30);
      time += 1 / 30;
      r.seat(p);
      if (id === 'high-roller-real' && Math.abs(time - 60) < 0.02) cabinStands(THREE, b, true, p);
      assert.ok(p.distanceTo(last) < 1.4, `${id}: jumps ${p.distanceTo(last).toFixed(1)} m after ${time.toFixed(1)} s`);
      last.copy(p);
      top = Math.max(top, p.y);
    }
    assert.ok(time < secs, `${id} takes ${time.toFixed(0)} s`);
    assert.ok(top > topM - 6 && top < topM + 4, `${id} goes up to ${top.toFixed(1)} m`);
    const out = r.exitPoint(new THREE.Vector3());
    r.onExit();
    assert.ok(out.distanceTo(p) < 8 && !solid(out), `${id}: he steps off at ${out.toArray().map((v) => v.toFixed(1))}, last at ${p.toArray().map((v) => v.toFixed(1))}`);
  }
  // what the place costs to draw
  let vertices = 0;
  b.root.traverse((o) => (vertices += (o.geometry?.getAttribute('position')?.count ?? 0)));
  console.log(`hero-linq: ${vertices} vertices`);
  assert.ok(vertices < 330000, `${vertices} vertices`);
});

test('H7 the trees leave the walk, the doors, the lamps and the zipline free', () => {
  const trees = treeSpots();
  assert.ok(trees.length >= 45, `${trees.length} trees`);
  const tall = { date: 8.5, fan: 13, leafy: 6.4 };
  const bad = [];
  for (const { x, z, kind } of trees) {
    if (!inWalk(x, z)) bad.push(`${kind} at ${x}, ${z.toFixed(1)} is not on the walk`);
    for (const s of SHOPS.filter((t) => t.enter)) if (Math.abs((s.x0 + s.x1) / 2 - x) < 5 && Math.abs(s.z - z) < 7) bad.push(`${kind} at ${x} stands before ${s.name}`);
    // whoever hangs on the nearest wire passes 1.5 m over the crown or 4 m beside it
    for (let i = 0; i < FLY.lines; i++) {
      for (let t = 0; t <= 1; t += 0.002) {
        const [px, py, pz] = lineAt(i, t);
        if (Math.hypot(px - x, pz - z) < 4 && py - 2.6 < tall[kind] + 1.5) bad.push(`${kind} at ${x}, ${z.toFixed(1)}: line ${i} passes at ${(py - 2.6).toFixed(1)} m`);
      }
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('H8 its paints share their GPU programs, and nothing on them lacks the colours that program reads', async () => {
  const { builders } = await solidsOf(['heroLinq']);
  const kinds = new Set();
  const bare = [];
  builders.get('hero-linq').root.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshStandardMaterial) return;
    const m = o.material;
    if (!m.customProgramCacheKey().startsWith('linq-')) return;
    kinds.add([m.side, m.transparent, m.alphaTest > 0, !!m.emissiveMap, !!o.isInstancedMesh].join());
    if (!m.map || !o.geometry.getAttribute('color') || (o.isInstancedMesh && !o.instanceColor)) bare.push(o.name || m.type);
  });
  assert.ok(kinds.size > 0 && kinds.size <= 4, `${kinds.size} programs: ${[...kinds].join(' | ')}`);
  assert.deepEqual(bare, []);
});

test('H6 nothing solid of ours stands before the In-N-Out on the Promenade: its door is where the restaurant takes the wall out', async () => {
  const { builders } = await solidsOf(['heroLinq']);
  const front = builders.get('hero-linq').colliders.filter((c) => c.maxX > IN_N_OUT.x0 + 0.5 && c.minX < IN_N_OUT.x1 - 0.5 && c.minZ < IN_N_OUT.z - 0.05 && c.maxZ > IN_N_OUT.z - 2.4 && c.topY > 0.3);
  assert.deepEqual(front.map((c) => [c.minX, c.maxX, c.minZ, c.maxZ].map((v) => v.toFixed(2)).join(' ')), []);
});
