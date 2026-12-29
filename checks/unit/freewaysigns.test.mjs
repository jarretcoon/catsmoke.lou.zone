// The green signs over the freeways (scripts/freeway-signs.mjs, src/districts/exitSignPlan.ts, exitSigns.ts): what they say, and that nobody drives into one.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const { game } = await solidsOf([], '?map=real', ['districts/exitSignPlan.ts', 'districts/laneClear.ts', 'districts/stripTiles.ts', 'districts/roadPlan.ts', 'metro/cells.ts', 'world/roadgen/build.ts']);
const KINDS = ['board', 'at', 'gore', 'shield', 'speed'];
const read = (area, pick = /^e.*\.json$/) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const finish = (steps) => {
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
};

test('GS1 the exits a driver on Interstate 15 passes along the Strip, by name and number', () => {
  const says = (x0, x1, no) => game.ROWS.filter((r) => r[0] > x0 && r[0] < x1 && r[1] < 2300 && r[1] > -3000 && r[3] < 2 && r[4] === no).map((r) => r[5].join());
  assert.ok(says(-725, -690, '38').length >= 2 && says(-725, -690, '38').every((s) => s === 'Flamingo Rd'));
  assert.ok(says(-725, -690, '39').every((s) => s === 'Spring Mountain Rd') && says(-760, -725, '37').every((s) => s === 'Tropicana Ave'));
  for (const [x, z, way, kind, no, lines, refs, tail] of game.ROWS) {
    const at = `${KINDS[kind]} at (${x}, ${z}) on way ${way}`;
    if (kind < 2) assert.ok(lines.length + refs.length > 0 && lines.length <= 3 && refs.length <= 2, `says nothing: ${at}`);
    if (kind === 0) assert.match(tail, /^1(\/2)? MILE$/, at);
    if (kind === 3) assert.ok(/^(I|US|CC|SR) \d+$/.test(refs[0]) && /^(NORTH|SOUTH|EAST|WEST)$/.test(lines[0]), at);
    if (kind === 4) assert.ok(+lines[0] >= 25 && +lines[0] <= 65 && +lines[0] % 5 === 0, `${lines[0]}: ${at}`);
    assert.ok(!/\b(Road|Boulevard|Avenue|Parkway)$/.test(lines.join('|')) && no.length < 9, `not as signs say it: ${lines} ${at}`);
  }
});

/** Every sign of a tile: out of the lanes, over them with room for a truck, and facing who comes. */
function check(tile, sets, shared, got) {
  const [cx, cz] = [(tile.x0 + tile.x1) / 2, (tile.z0 + tile.z1) / 2];
  for (const s of got) {
    const at = `${s.kind} ${s.no} ${s.lines} at (${(s.x + cx).toFixed(0)}, ${(s.z + cz).toFixed(0)})`;
    assert.ok(!shared.blocks(s.x + cx, s.z + cz, 0.1) && !shared.paved(s.x + cx, s.z + cz, 0.3), `its post is on the road: ${at}`);
    assert.ok(Math.abs(Math.hypot(...s.d) - 1) < 1e-6 && Math.abs(s.out) < 20, at);
    if (s.kind === 'board' || s.kind === 'at') assert.ok(s.at - game.BOARD.h / 2 - s.y >= game.BOARD.clear - 0.01, `too low: ${at}`);
    else assert.ok(s.out === 0 && s.at > s.y + 2, at);
  }
}

test('GS2 the freeway by the Strip: boards over it, posts beside it', () => {
  const sets = game.oneOwner(game.oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip')), read('strat'));
  const shared = game.lanesOf(sets);
  const tile = game.stripTiles(2300).find((t) => t.x0 <= -702 && t.x1 > -702 && t.z0 <= 567 && t.z1 > 567);
  const plan = finish(game.planRoads(tile, sets, shared));
  assert.ok(plan.guides.filter((g) => g.kind === 'at' || g.kind === 'board').length >= 3, `${plan.guides.map((g) => g.kind)}`);
  assert.ok(plan.guides.some((g) => g.no === '38' && g.d[1] < -0.9), 'the one for Flamingo faces who drives north');
  check(tile, sets, shared, plan.guides);
  assert.ok(!plan.entities.some((e) => e.kind === 'gantry' || e.kind === 'exit-sign'), 'and none of the blank ones');
});

test('GS3 all over the valley: nearly every board finds a place to stand', () => {
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  let [want, have] = [0, 0];
  for (const f of ['c2_3.json', 'c-4_1.json', 'c3_-6.json', 'c-2_-3.json']) {
    const file = JSON.parse(fs.readFileSync(`data/metro/${f}`, 'utf8'));
    const all = [game.streetsOf(file)];
    const shared = game.lanesOf(all);
    for (const t of game.roadTiles(index, file.cell)) {
      const rows = game.ROWS.filter(([x, z, , k]) => k < 2 && x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1);
      if (!rows.length) continue;
      const got = game.guideSigns(game.netOf([{ id: 'south', chunks: game.localChunks(t, t.freeways ? [game.freewaysOnly(all[0])] : all) }]), t, (x, z, r) => !shared.blocks(x, z, 0.1) && !shared.paved(x, z, r));
      check(t, all, shared, got);
      want += rows.length;
      have += got.filter((g) => g.kind === 'board' || g.kind === 'at').length;
    }
  }
  assert.ok(want > 40 && have >= want * 0.95, `${have} of ${want}`);
});
