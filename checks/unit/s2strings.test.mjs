// S2 festoon lighting (src/districts/s2StringsPlan.ts): which lamp posts a string joins, and that the choosing half is pure.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { BULB_STEP_M, STRING_MAX_M, STRING_MIN_M, STRING_SAG_M, STRING_Y_M, CABLE_HALF_WIDTH_M, stringHeight, stringSpans } from '../../src/districts/s2StringsPlan.ts';
import { LANTERN_STEP_M, lanternsOf, tileOf, S2_IDS } from '../../src/districts/s2Frontage.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
// a street along x: posts on both sides, each arm pointing across (yaw: toward +z for the north post, toward -z for the south one)
const posts = (z0, z1, xs) => xs.flatMap((x) => [{ x, z: z0, yaw: Math.PI / 2 }, { x, z: z1, yaw: -Math.PI / 2 }]);

test('S2-S1 a string joins the two posts that face each other across a street, once each, and only across 9 to 34 m', () => {
  const lanterns = posts(0, 18, [0, 22, 44]);
  const spans = stringSpans(lanterns);
  assert.equal(spans.length, 3, 'one string a pair of posts');
  for (const s of spans) assert.ok(Math.abs(Math.hypot(s.bx - s.ax, s.bz - s.az) - 18) < 1e-9);
  assert.equal(stringSpans(posts(0, 6, [0, 22])).length, 0, 'a street under 9 m wide: no string');
  assert.equal(stringSpans(posts(0, 40, [0, 22])).length, 0, 'a gap over 34 m: no string');
  // two posts on the same side, arms pointing the same way: not a pair
  assert.equal(stringSpans([{ x: 0, z: 0, yaw: Math.PI / 2 }, { x: 12, z: 0, yaw: Math.PI / 2 }]).length, 0);
  // arms pointing away from each other: not a pair
  assert.equal(stringSpans([{ x: 0, z: 0, yaw: -Math.PI / 2 }, { x: 0, z: 18, yaw: Math.PI / 2 }]).length, 0);
});

test('S2-S2 every second span has a bell lamp, the order and the choice are the same every time', () => {
  const lanterns = posts(0, 18, [0, 22, 44, 66, 88]);
  const a = stringSpans(lanterns);
  const b = stringSpans([...lanterns].reverse());
  assert.deepEqual(a, b, 'the order the lanterns come in does not matter');
  assert.deepEqual(a.map((s) => s.bell), [true, false, true, false, true]);
});

test('S2-S3 a string hangs from the post top, sags by STRING_SAG_M in the middle and stays above a bus', () => {
  assert.equal(stringHeight(0), STRING_Y_M);
  assert.equal(stringHeight(1), STRING_Y_M);
  assert.ok(Math.abs(stringHeight(0.5) - (STRING_Y_M - STRING_SAG_M)) < 1e-9);
  assert.ok(stringHeight(0.5) - 0.9 > 3.4, 'the lowest bell lamp still clears a 3.4 m bus');
  assert.ok(BULB_STEP_M > 0.5 && STRING_MIN_M < STRING_MAX_M);
});

test('S2-S4 the real Town Square lantern posts give strings, and each one is a plausible street crossing', () => {
  const read = (dir) => ['e-01_n-01', 'e-01_n-02', 'e+00_n-01', 'e+00_n-02'].map((c) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'osm', dir, 'south', `${c}.json`), 'utf8')));
  const areas = read('areas');
  const roads = read('chunks');
  let total = 0;
  for (let i = 0; i < S2_IDS.length; i++) {
    const t = tileOf(i);
    const o = { x: (t.x0 + t.x1) / 2, z: (t.z0 + t.z1) / 2 };
    const lanterns = lanternsOf(t, o, areas, roads);
    const spans = stringSpans(lanterns);
    total += spans.length;
    for (const s of spans) {
      const d = Math.hypot(s.bx - s.ax, s.bz - s.az);
      assert.ok(d >= STRING_MIN_M && d <= STRING_MAX_M, `a span of ${d.toFixed(1)} m`);
    }
  }
  assert.ok(total >= 8, `${total} strings across the two districts`);
  assert.ok(LANTERN_STEP_M > 0);
});

test('S2-S5 the planner is pure: no canvas, no texture, no clock, no random stream', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'districts', 's2StringsPlan.ts'), 'utf8');
  for (const bad of [/document\./, /Math\.random/, /Date\.now/, /performance\./, /OffscreenCanvas/, /from 'three'/]) assert.ok(!bad.test(src), `${bad} in s2StringsPlan.ts`);
});

test('S2-S6 the cable is drawn from both sides and is wide enough to read, so the bulbs do not hang in the air', () => {
  assert.ok(CABLE_HALF_WIDTH_M >= 0.025 && CABLE_HALF_WIDTH_M <= 0.06, 'a thin line, not a rope');
  // the builder needs the browser kit (southKit): check the one line that matters in its source
  const src = fs.readFileSync(path.join(ROOT, 'src', 'districts', 's2Strings.ts'), 'utf8');
  assert.match(src, /color: 0x1c1c1c[^)]*side: THREE\.DoubleSide/, 'with one face the ribbons were culled from most angles');
  assert.match(src, /const w = CABLE_HALF_WIDTH_M/);
});
