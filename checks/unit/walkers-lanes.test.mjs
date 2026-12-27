// No walker is in a traffic lane, anywhere on the true-size Strip, except on a painted crossing (12-21). The walks are made the way the road
// districts make them, and every person's place across a walk is looked at, not just the walk's line.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { buildDistrict } from '../../src/world/roadGen.ts';
import * as R from '../../src/world/realScale.ts';
import { atResortFronts, offLanes, plantSolids, steerClear } from '../../src/world/resortFronts.ts';
import { crossingWalks, crosswalks, junctionPaint } from '../../src/districts/stripCrossings.ts';
import { localChunks, oneOwner, stripTiles } from '../../src/districts/stripTiles.ts';
import { PLANTING } from '../../src/districts/plantingPlan.ts';
import { LANDMARK_SOLIDS } from '../../src/districts/landmarkSolids.ts';

const SOUTH_EDGE = 2300; // where the generated road tiles hand over to the south districts (s1Boulevard's S1_Z[0])

const read = (area, pick) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const south = read('south', /^e(-01|\+00)_n(-0[12]|\+0[012])\.json$/);
const sets = oneOwner(oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));
const solids = [
  ...PLANTING.flatMap(([, plan]) => plantSolids(plan)),
  ...Array.from({ length: LANDMARK_SOLIDS.length / 2 }, (_, i) => ({ x: LANDMARK_SOLIDS[2 * i], z: LANDMARK_SOLIDS[2 * i + 1], r: 0.55 })),
];

/** Places where somebody on `walks` would stand in one of `lanes` and off every crossing, and the metres of walk looked at. */
function strays(walks, lanes, crossings) {
  const cells = new Map();
  for (const l of lanes)
    for (let i = 0; i + 3 < l.points.length; i += 2) {
      const [ax, az, bx, bz] = l.points.slice(i, i + 4);
      for (let a = Math.floor((Math.min(ax, bx) - 8) / 16); a <= Math.floor((Math.max(ax, bx) + 8) / 16); a++)
        for (let b = Math.floor((Math.min(az, bz) - 8) / 16); b <= Math.floor((Math.max(az, bz) + 8) / 16); b++) {
          const key = `${a},${b}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push({ ax, az, bx, bz, half: l.width / 2, y: l.y, id: l.id });
        }
    }
  const painted = new Map();
  for (const c of crossings)
    for (let a = Math.floor((c.x - 4) / 16); a <= Math.floor((c.x + 4) / 16); a++)
      for (let b = Math.floor((c.z - 4) / 16); b <= Math.floor((c.z + 4) / 16); b++) {
        const key = `${a},${b}`;
        if (!painted.has(key)) painted.set(key, []);
        painted.get(key).push(c);
      }
  const bad = [];
  let metres = 0;
  for (const w of walks) {
    if (w.kind === 'bridge') continue;
    const half = Math.max(0, w.width - 0.8) / 2; // world walkers spread across width - 0.8 (streaming/agents.ts)
    for (let i = 0; i + 3 < w.points.length; i += 2) {
      const [x0, z0, x1, z1] = w.points.slice(i, i + 4);
      const len = Math.hypot(x1 - x0, z1 - z0);
      metres += len;
      if (len < 1e-6) continue;
      for (let s = 0; s <= len; s += 0.25)
        for (const off of [-half, 0, half]) {
          const x = x0 + ((x1 - x0) * s) / len - ((z1 - z0) * off) / len;
          const z = z0 + ((z1 - z0) * s) / len + ((x1 - x0) * off) / len;
          const key = `${Math.floor(x / 16)},${Math.floor(z / 16)}`;
          const lane = (cells.get(key) ?? []).find((l) => {
            if (Math.abs(l.y - w.y) > 2) return false;
            const dx = l.bx - l.ax;
            const dz = l.bz - l.az;
            const t = Math.max(0, Math.min(1, ((x - l.ax) * dx + (z - l.az) * dz) / (dx * dx + dz * dz || 1)));
            return Math.hypot(x - l.ax - dx * t, z - l.az - dz * t) < l.half - 0.02;
          });
          if (lane && !(painted.get(key) ?? []).some((c) => Math.hypot(x - c.x, z - c.z) < c.w / 2 + 0.6)) bad.push(`${w.id} in ${lane.id} at ${x.toFixed(1)},${z.toFixed(1)}`);
        }
    }
  }
  return { bad, metres };
}

test('no walker is in a traffic lane off a painted crossing, on any road tile', () => {
  const bad = [];
  let metres = 0;
  for (const tile of stripTiles(SOUTH_EDGE)) {
    const cx = (tile.x0 + tile.x1) / 2;
    const cz = (tile.z0 + tile.z1) / 2;
    const near = localChunks(tile, sets);
    const args = { sets: [{ id: 'south', chunks: near }], cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y } };
    const paths = pathsOf(args);
    const walks = atResortFronts(paths);
    const roads = buildDistrict({ id: tile.id, ...args, origin: { x: cx, z: cz } });
    const marked = junctionPaint(roads, near, args.cut, cx, cz);
    const mouths = crosswalks(roads, walks, paths.lanes, cx, cz).filter((s) => !marked.some((m) => Math.hypot(m.x - s.x, m.z - s.z) < 6));
    const crossings = [...marked, ...mouths].filter((s) => !s.len).map((s) => ({ x: s.x + cx, z: s.z + cz, w: s.w }));
    const over = crossingWalks(roads, near, args.cut, cx, cz, () => R.y(cx, cz));
    const got = strays(offLanes(steerClear([...walks, ...over], solids, paths.lanes), paths.lanes, crossings), paths.lanes, crossings);
    bad.push(...got.bad);
    metres += got.metres;
  }
  assert.ok(metres > 60_000, `only ${Math.round(metres)} m of walk looked at`);
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} places in a lane`);
});

/** Half of what Lou needs to walk through (m). */
const LOU = 0.35;

test('the ends of the crossings at the lights are open: no plant on the way over and on along the sidewalk', () => {
  const plants = PLANTING.flatMap(([name, plan]) => plantSolids(plan).map((s) => ({ ...s, name })));
  const shut = new Set();
  let walks = 0;
  for (const tile of stripTiles(SOUTH_EDGE)) {
    const cx = (tile.x0 + tile.x1) / 2;
    const cz = (tile.z0 + tile.z1) / 2;
    const near = localChunks(tile, sets);
    const cut = [tile.x0, tile.z0, tile.x1, tile.z1];
    const roads = buildDistrict({ id: tile.id, sets: [{ id: 'south', chunks: near }], cut, ground: { y: R.y }, origin: { x: cx, z: cz } });
    for (const w of crossingWalks(roads, near, cut, cx, cz, () => 0)) {
      walks++;
      for (let i = 0; i + 3 < w.points.length; i += 2) {
        const [ax, az, bx, bz] = w.points.slice(i, i + 4);
        const l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
        for (const p of plants) {
          const t = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / l2));
          const d = Math.hypot(p.x - ax - t * (bx - ax), p.z - az - t * (bz - az));
          if (d < p.r + LOU) shut.add(`${w.id}: ${p.name} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
        }
      }
    }
  }
  assert.ok(walks > 200, `${walks} crossings`);
  assert.deepEqual([...shut], [], 'src/districts/plantingPlan.ts');
});

test('nor on the Boulevard south of Mandalay Bay, where people walk over at the lights', () => {
  const S1_Z = [2300, 3165, 4030, 4895, 5700]; // s1Boulevard.district.ts
  const sets1 = south.map((c) => ({ ...c, ways: c.ways.map((w) => (w.tags.name === 'South Las Vegas Boulevard' && w.tags['sidewalk:right'] === 'separate' ? { ...w, tags: { ...w.tags, 'sidewalk:right': 'yes' } } : w)) }));
  const paint = [];
  const bad = [];
  let metres = 0;
  let over = 0;
  for (let i = 0; i < 4; i++) {
    const cut = [-460, S1_Z[i], 440, S1_Z[i + 1]];
    const [cx, cz] = [(cut[0] + cut[2]) / 2, (cut[1] + cut[3]) / 2];
    const args = { sets: [{ id: 'south', chunks: sets1 }], cut, ground: { y: R.y } };
    const paths = pathsOf(args);
    const roads = buildDistrict({ id: `s1-${i}`, ...args, origin: { x: cx, z: cz } });
    const marked = junctionPaint(roads, sets1, cut, cx, cz);
    const mouths = crosswalks(roads, paths.walkways, paths.lanes, cx, cz).filter((s) => !marked.some((m) => Math.hypot(m.x - s.x, m.z - s.z) < 6));
    const stripes = [...marked, ...mouths].map((s) => ({ ...s, x: s.x + cx, z: s.z + cz }));
    paint.push(...stripes);
    const crossings = stripes.filter((s) => !s.len);
    const walks = crossingWalks(roads, sets1, cut, cx, cz, () => R.y(cx, cz));
    over += walks.length;
    const got = strays(offLanes([...paths.walkways, ...walks], paths.lanes, crossings), paths.lanes, crossings);
    bad.push(...got.bad);
    metres += got.metres;
  }
  assert.ok(metres > 5_000, `only ${Math.round(metres)} m of walk looked at`);
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} places in a lane`);
  assert.ok(over >= 10, `${over} crossings to walk over`);
  // Mandalay Bay Road, Four Seasons Drive, Russell Road and Sunset Road: until 12-27 these four had lights and no paint at all
  for (const [name, x, z] of [['Mandalay Bay Road', -20, 2362], ['Four Seasons Drive', -20, 2787], ['Russell Road', -35, 3200], ['Sunset Road', 25, 4858]]) {
    const here = paint.filter((s) => Math.hypot(s.x - x, s.z - z) < 70);
    assert.ok(here.filter((s) => !s.len).length > 20, `${name}: ${here.filter((s) => !s.len).length} bars`);
    assert.ok(here.filter((s) => s.len).length >= 3, `${name}: ${here.filter((s) => s.len).length} stop lines`);
  }
});

test('the lights have their stop lines where everybody walks over on a footbridge', () => {
  // the four sides of Flamingo Road, Harmon Avenue and Spring Mountain Road at the Boulevard: the light on each, as the map has it
  const lights = [[-27, -1], [8, 16], [-46, 33], [-8, 49], [-41, 638], [7, 700], [-11, 723], [331, -1177], [301, -1150]];
  const lines = [];
  for (const tile of stripTiles(SOUTH_EDGE)) {
    if (!lights.some(([x, z]) => x > tile.x0 && x < tile.x1 && z > tile.z0 && z < tile.z1)) continue;
    const [cx, cz] = [(tile.x0 + tile.x1) / 2, (tile.z0 + tile.z1) / 2];
    const near = localChunks(tile, sets);
    const cut = [tile.x0, tile.z0, tile.x1, tile.z1];
    const roads = buildDistrict({ id: tile.id, sets: [{ id: 'south', chunks: near }], cut, ground: { y: R.y }, origin: { x: cx, z: cz } });
    for (const s of junctionPaint(roads, near, cut, cx, cz)) if (s.len) lines.push({ ...s, x: s.x + cx, z: s.z + cz });
  }
  for (const [x, z] of lights) {
    const here = lines.filter((s) => Math.abs((x - s.x) * Math.sin(s.yaw) + (z - s.z) * Math.cos(s.yaw)) < 3 && Math.abs((x - s.x) * Math.cos(s.yaw) - (z - s.z) * Math.sin(s.yaw)) < s.w / 2);
    assert.equal(here.length, 1, `the light at ${x}, ${z}`);
    assert.ok(here[0].w > 6, `the line at ${x}, ${z} is only ${here[0].w} m wide`);
  }
});

test('the road districts put their walkers through this rule', () => {
  for (const [file, call] of [['stripRoads', /const steered = yield\* steerSteps\([\s\S]{0,120}offLanes\(steered, /], ['s1Boulevard', /offLanes\(\[\.\.\.beside, \.\.\.over\], life\.lanes, crossings\)/], ['s2TownSquare', /offLanes\(paths\.walkways, paths\.lanes\)/]])
    assert.match(fs.readFileSync(`src/districts/${file}.district.ts`, 'utf8'), call);
});
