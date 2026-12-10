// S2-U: the big boxes of Town Square (src/world/medBigBoxes.ts): the parking garages, the Guitar Center tower and the Element hotel entrance. Pure geometry on the parts buildingKit already has.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GARAGE_PREFIX, TOWER_W_M, addGarage, addHotelPortal, addStoneTower } from '../../src/world/medBigBoxes.ts';

const garage = [[0, 0], [76, 0], [76, 110], [0, 110]];
const block = [[0, 0], [75, 0], [75, 160], [0, 160]];
const hotel = [[0, 0], [19, 0], [19, 35], [55, 35], [55, 49], [0, 49]];

const finite = (m) => [...m.values()].every((p) => p.pos.every(Number.isFinite));
const bounds = (m) => {
  const b = { y0: Infinity, y1: -Infinity };
  for (const p of m.values()) for (let i = 1; i < p.pos.length; i += 3) { b.y0 = Math.min(b.y0, p.pos[i]); b.y1 = Math.max(b.y1, p.pos[i]); }
  return b;
};
const count = (m) => [...m.values()].reduce((s, p) => s + p.pos.length / 3, 0);

test('S2-U1 a garage gets an arcade, open decks, a tile cap and roof light wells, deterministically, whichever way its ring winds', () => {
  const run = (ring) => { const m = new Map(); const s = addGarage(m, ring, 12.5); return { m, s }; };
  const a = run(garage);
  const b = run(garage);
  assert.deepEqual(a.m.get('shopglass').pos, b.m.get('shopglass').pos, 'the same every time');
  assert.ok(a.s.arches >= 20, `${a.s.arches} arches round the foot`);
  assert.ok(a.s.wells >= 10 && a.s.wells <= 80, `${a.s.wells} light wells on the deck`);
  assert.ok(a.m.has('paint') && a.m.has('shopglass') && a.m.has('roof'), 'paint, glass (the dark bays) and roof parts');
  assert.ok([...a.m.keys()].every((k) => ['paint', 'shopglass', 'roof'].includes(k)), `only the three parts: ${[...a.m.keys()]}`);
  const rev = run([...garage].reverse());
  assert.equal(rev.s.arches, a.s.arches, 'winding does not matter');
  assert.equal(rev.s.wells, a.s.wells);
  assert.ok(finite(a.m), 'finite');
  const { y0, y1 } = bounds(a.m);
  assert.ok(y0 >= 0 && y1 <= 12.5 + 2.6, `between the ground and the tile cap: ${y0.toFixed(1)}..${y1.toFixed(1)}`);
  assert.ok(count(a.m) < 40000, `bounded: ${count(a.m)} vertices`);
});

test('S2-U2 a small or odd garage ring does not break it', () => {
  const m = new Map();
  assert.doesNotThrow(() => addGarage(m, [[0, 0], [4, 0], [4, 4], [0, 4]], 12.5));
  const l = new Map();
  const s = addGarage(l, [[0, 0], [60, 0], [60, 30], [30, 30], [30, 70], [0, 70]], 12.5);
  assert.ok(s.arches > 0 && finite(l), 'an L-shaped deck still gets its arcade');
});

test('S2-U3 the Guitar Center gets pilasters and one entrance tower above its roofline, the same every time', () => {
  const run = (north) => { const m = new Map(); const s = addStoneTower(m, block, 13, north, 0xe6d3a6); return { m, s }; };
  const a = run(55);
  const b = run(55);
  assert.deepEqual(a.m.get('paint').pos, b.m.get('paint').pos, 'the same every time');
  assert.ok(a.s.pilasters >= 6, `${a.s.pilasters} pilasters`);
  assert.equal(a.s.tower, true, 'a tower on the north wall');
  const { y1 } = bounds(a.m);
  assert.ok(y1 > 13.8 + 3 && y1 < 13.8 + 5, `the tower stands about 3.8 m over the parapet: top ${y1.toFixed(2)}`);
  const none = run(-5);
  assert.equal(none.s.pilasters, 0, 'no zone, no pilasters');
  assert.ok(finite(a.m));
  assert.ok(TOWER_W_M > 6 && TOWER_W_M < 14, 'a tower as wide as its photo');
});

test('S2-U4 the Element gets a graphite entrance frame and canopy on its long south wall', () => {
  const m = new Map();
  assert.equal(addHotelPortal(m, hotel, 17.6), true);
  const p = m.get('paint').pos;
  let zMax = -Infinity;
  for (let i = 2; i < p.length; i += 3) zMax = Math.max(zMax, p[i]);
  assert.ok(zMax > 49 + 2.5, `the canopy reaches out past the south wall (z 49): ${zMax.toFixed(1)}`);
  assert.ok(finite(m));
  assert.equal(addHotelPortal(new Map(), [[0, 0], [10, 0], [10, 10], [0, 10]], 17.6), false, 'a wall too short for it gets none');
});

test('S2-U5 the garage look is told by its prefix and the styling reaches the dressing', () => {
  const src = readFileSync(new URL('../../src/districts/s2Frontage.ts', import.meta.url), 'utf8');
  assert.ok(src.includes(`facade === 'garage'`) && src.includes('GARAGE_PREFIX'), 'garages are restyled in look()');
  assert.ok(/look\.name\.startsWith\(GARAGE_PREFIX\)\)\s*\{\s*addGarage/.test(src), 'dress() dresses them');
  assert.ok(src.includes('addStoneTower(') && src.includes('addHotelPortal('), 'the tower and the portal are wired');
  assert.equal(GARAGE_PREFIX, 's2-garage');
  const kit = readFileSync(new URL('../../src/world/medBigBoxes.ts', import.meta.url), 'utf8');
  const code = kit.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/Math\.random|document\.|canvas/i.test(code), 'pure geometry: no random, no DOM, no canvas');
});
