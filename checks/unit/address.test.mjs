// The address type (src/streaming/address.ts): a position is a district id plus an offset from the district's origin, in doubles.
// Plain node --test, no browser: node scripts/check.mjs runs it in shard 1, `bun run unit` runs it by hand.
// What it proves: addresses and world positions convert both ways to well under a millimetre at 0, 6, 20 and 40 miles from the
// origin; a float32 holds the local offsets about 30 times finer than it holds the same places as world positions (the reason for
// the type); a district's address cannot be read in the wrong district; and the module keeps streaming rule 0.2 (no random, no
// clock, no import, no player singleton, erasable TypeScript only).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as A from '../../src/streaming/address.ts';

const MILE = 1609.34;
/** A small deterministic generator (no Math.random in a test of a module that forbids it): numbers in [0, 1). */
const lcg = (seed) => {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
};
/** The district origins used below: the Welcome sign (-8, 3644) and places 6, 20 and 40 miles from it, some negative. */
const ORIGINS = [
  ['welcome', -8, 0, 3644],
  ['six', -8 + 6 * MILE, 4.2, 3644 - 6 * MILE],
  ['twenty', -8 - 20 * MILE, 31.5, 3644 - 14 * MILE],
  ['forty', -8 + 40 * MILE, 120.25, 3644 - 28 * MILE],
  ['forty-south-west', -8 - 28 * MILE, -3.5, 3644 + 28 * MILE],
];
const frames = ORIGINS.map(([id, x, y, z]) => A.makeFrame(id, x, y, z));
const wobble = (rnd, r) => (rnd() * 2 - 1) * r;

test('makeFrame: needs an id and finite numbers, and a frame cannot be changed afterwards', () => {
  assert.throws(() => A.makeFrame('', 0, 0, 0), /needs an id/);
  assert.throws(() => A.makeFrame(7, 0, 0, 0), /needs an id/);
  assert.throws(() => A.makeFrame(undefined, 0, 0, 0), /needs an id/);
  assert.throws(() => A.makeFrame('a', NaN, 0, 0), /x is not a finite number/);
  assert.throws(() => A.makeFrame('a', 0, Infinity, 0), /y is not a finite number/);
  assert.throws(() => A.makeFrame('a', 0, 0, -Infinity), /z is not a finite number/);
  const f = A.makeFrame('mandalay-bay', -8, 2.5, 3000);
  assert.deepEqual({ ...f }, { id: 'mandalay-bay', x: -8, y: 2.5, z: 3000 });
  assert.throws(() => {
    f.x = 1;
  }, TypeError);
});

test('world -> address -> world comes back to within a nanometre at every distance, both ways round', () => {
  const rnd = lcg(1);
  let worst = 0;
  for (const f of frames) {
    for (let i = 0; i < 400; i++) {
      const wx = f.x + wobble(rnd, 600), wy = f.y + wobble(rnd, 150), wz = f.z + wobble(rnd, 600);
      const a = A.addressOf(f, wx, wy, wz);
      assert.equal(a.district, f.id);
      assert.ok(A.isLocal(a), `${f.id}: ${JSON.stringify(a)} is not local`);
      const w = A.worldOf(f, a);
      worst = Math.max(worst, Math.abs(w.x - wx), Math.abs(w.y - wy), Math.abs(w.z - wz));
      // and the other way: an offset -> world -> offset
      const lx = wobble(rnd, 900), ly = wobble(rnd, 90), lz = wobble(rnd, 900);
      const back = A.toLocal(f, ...Object.values(A.toWorld(f, lx, ly, lz)));
      worst = Math.max(worst, Math.abs(back.x - lx), Math.abs(back.y - ly), Math.abs(back.z - lz));
    }
  }
  assert.ok(worst < 1e-9, `the worst round trip was ${worst} m`);
});

test('the out argument is filled and returned (a per-frame caller allocates nothing); no out makes a fresh object', () => {
  const f = frames[3];
  const out = { x: 9, y: 9, z: 9 };
  assert.equal(A.toLocal(f, f.x + 1, f.y + 2, f.z + 3, out), out);
  assert.deepEqual(out, { x: 1, y: 2, z: 3 });
  assert.equal(A.toWorld(f, 4, 5, 6, out), out);
  assert.deepEqual(out, { x: f.x + 4, y: f.y + 5, z: f.z + 6 });
  assert.equal(A.worldOf(f, { district: f.id, x: 0, y: 0, z: 0 }, out), out);
  assert.deepEqual(out, { x: f.x, y: f.y, z: f.z });
  const a = A.toLocal(f, f.x, f.y, f.z);
  const b = A.toLocal(f, f.x, f.y, f.z);
  assert.notEqual(a, b);
  assert.deepEqual(a, { x: 0, y: 0, z: 0 });
});

test('a float32 holds the local offsets at least 30 times finer than the same places as world positions at 40 miles', () => {
  const f = frames[3]; // 40 miles from the Welcome sign: |x| about 64,000 m
  const rnd = lcg(2);
  let worstLocal = 0, worstWorld = 0;
  for (let i = 0; i < 2000; i++) {
    const lx = wobble(rnd, 2047), lz = wobble(rnd, 2047);
    worstLocal = Math.max(worstLocal, Math.abs(Math.fround(lx) - lx), Math.abs(Math.fround(lz) - lz));
    const w = A.toWorld(f, lx, 0, lz);
    worstWorld = Math.max(worstWorld, Math.abs(Math.fround(w.x) - w.x), Math.abs(Math.fround(w.z) - w.z));
  }
  // The error of a float32 is at most half its step. Local numbers are under 2,048 m: step 2^-13 m at most, so 2^-14 m (0.06 mm).
  // World x is 64,366 m +- 2 km, which straddles 2^16 = 65,536 m: step 2^-8 m (3.9 mm) below it and 2^-7 m above, so up to 2^-8 m.
  assert.ok(worstLocal <= 2 ** -14, `local worst ${worstLocal}`);
  assert.ok(worstWorld <= 2 ** -8 && worstWorld > 1e-3, `world worst ${worstWorld}`);
  assert.ok(worstWorld / worstLocal > 30, `only ${worstWorld / worstLocal} times finer`);
});

test('float32Step is the real gap between neighbouring float32 numbers, from tiny to huge, at the edges of every power of two', () => {
  const f32 = new Float32Array(1);
  const u32 = new Uint32Array(f32.buffer);
  const gapAbove = (v) => {
    f32[0] = v;
    const a = f32[0];
    u32[0] += 1;
    return f32[0] - a;
  };
  const rnd = lcg(3);
  for (let i = 0; i < 400; i++) {
    const v = Math.fround(10 ** (rnd() * 12 - 3)); // 0.001 .. 1e9
    assert.equal(A.float32Step(v), gapAbove(v), `at ${v}`);
    assert.equal(A.float32Step(-v), gapAbove(v), `at ${-v}`);
  }
  for (let e = -20; e <= 30; e++) {
    const p = 2 ** e;
    assert.equal(A.float32Step(p), gapAbove(p), `at 2^${e}`);
    const below = p * (1 - 2 ** -53); // the largest double under the power of two, where Math.log2 rounds up to exactly e
    assert.ok(below < p);
    assert.equal(A.float32Step(below), 2 ** (e - 1 - 23), `just under 2^${e}`);
  }
  assert.equal(A.float32Step(0), 2 ** -149);
  assert.equal(A.float32Step(1), 2 ** -23);
  assert.equal(A.float32Step(2047.9999), 2 ** -13);
  assert.equal(A.float32Step(2048), 2 ** -12);
  assert.equal(A.float32Step(40 * MILE), 2 ** -8); // 64,374 m: 3.9 mm
});

test('an address cannot be read in the wrong district (worldOf, rebase, distanceBetween all refuse)', () => {
  const [a, b] = frames;
  const inA = A.addressOf(a, a.x + 5, a.y, a.z - 5);
  assert.throws(() => A.worldOf(b, inA), /is not in district six/);
  assert.throws(() => A.rebase(inA, b, a), /is not in district six/);
  assert.throws(() => A.distanceBetween(b, inA, b, inA), /is not in district six/);
  assert.throws(() => A.distanceBetween(a, inA, b, inA), /is not in district six/);
  assert.doesNotThrow(() => A.worldOf(a, inA));
});

test('rebase: the same place from another district, exact across 40 miles, A -> B -> A returns the start', () => {
  const rnd = lcg(4);
  let worst = 0;
  for (const f of frames) {
    for (const g of frames) {
      for (let i = 0; i < 40; i++) {
        const a = A.addressOf(f, f.x + wobble(rnd, 500), f.y + wobble(rnd, 100), f.z + wobble(rnd, 500));
        const there = A.rebase(a, f, g);
        assert.equal(there.district, g.id);
        const w1 = A.worldOf(f, a), w2 = A.worldOf(g, there);
        worst = Math.max(worst, Math.abs(w1.x - w2.x), Math.abs(w1.y - w2.y), Math.abs(w1.z - w2.z));
        const home = A.rebase(there, g, f);
        worst = Math.max(worst, Math.abs(home.x - a.x), Math.abs(home.y - a.y), Math.abs(home.z - a.z));
        assert.equal(home.district, f.id);
      }
    }
  }
  assert.ok(worst < 1e-9, `the worst rebase was ${worst} m`);
  const same = A.rebase({ district: 'forty', x: 1.5, y: -2, z: 3 }, frames[3], frames[3]);
  assert.deepEqual(same, { district: 'forty', x: 1.5, y: -2, z: 3 });
});

test('distanceBetween: a millimetre apart is a millimetre apart even for two districts 88 miles from each other', () => {
  const [, , , forty, southWest] = frames;
  const here = A.addressOf(forty, forty.x + 12.25, forty.y + 1, forty.z - 30);
  const w = A.worldOf(forty, here);
  const there = A.addressOf(southWest, w.x + 0.001, w.y, w.z); // one millimetre east of `here`, addressed from the other district
  assert.ok(A.isLocal(here));
  assert.ok(Math.abs(A.distanceBetween(forty, here, southWest, there) - 0.001) < 1e-9);
  assert.ok(Math.abs(A.distanceBetween(southWest, there, forty, here) - 0.001) < 1e-9, 'symmetric');
  // a 3-4-5 triangle in one district, then the long way round
  const o = frames[0];
  const p = A.addressOf(o, o.x, o.y, o.z), q = A.addressOf(o, o.x + 3, o.y + 4, o.z);
  assert.equal(A.distanceBetween(o, p, o, q), 5);
  const far = A.rebase(q, o, southWest);
  assert.ok(Math.abs(A.distanceBetween(o, p, southWest, far) - 5) < 1e-9);
  // two districts 88 miles apart (68 east-west, 56 north-south): Pythagoras on the origins
  const gap = Math.hypot(forty.x - southWest.x, forty.y - southWest.y, forty.z - southWest.z);
  const zero = (f) => A.addressOf(f, f.x, f.y, f.z);
  assert.ok(Math.abs(A.distanceBetween(forty, zero(forty), southWest, zero(southWest)) - gap) < 1e-6);
  assert.ok(Math.abs(gap / MILE - 88.09) < 0.01, `the two districts are ${gap / MILE} miles apart`);
});

test('isLocal: strictly under 2,048 m on every axis, or under the limit given', () => {
  const at = (x, y, z) => ({ x, y, z });
  assert.equal(A.LOCAL_LIMIT_M, 2048);
  assert.ok(A.isLocal(at(0, 0, 0)));
  assert.ok(A.isLocal(at(2047.999, -2047.999, 2047.999)));
  assert.ok(!A.isLocal(at(2048, 0, 0)));
  assert.ok(!A.isLocal(at(0, -2048, 0)));
  assert.ok(!A.isLocal(at(0, 0, 5000)));
  assert.ok(!A.isLocal(at(NaN, 0, 0)));
  assert.ok(A.isLocal(at(300, 300, 300), 301) && !A.isLocal(at(300, 300, 300), 300));
});

test('the ground: flat everywhere until the terrain lands, and a frame can stand on any ground function', () => {
  assert.equal(A.flatGround(0, 0), 0);
  assert.equal(A.flatGround(-8, 3644), 0);
  assert.equal(A.flatGround(1e6, -1e6), 0);
  assert.deepEqual({ ...A.frameOnGround('t', 100, -250) }, { id: 't', x: 100, y: 0, z: -250 });
  const slope = (x, z) => 600 + 0.001 * x - 0.002 * z; // metres, an invented hill
  const f = A.frameOnGround('hill', 5000, 3000, slope);
  assert.equal(f.y, 600 + 5 - 6);
  assert.equal(f.id, 'hill');
  assert.throws(() => A.frameOnGround('bad', 0, 0, () => NaN), /y is not a finite number/);
});

test('deterministic: the same calls give the same answers and never touch their inputs', () => {
  const run = () => {
    const f = A.makeFrame('d', 12345.678, 3.25, -98765.4321);
    const a = A.addressOf(f, 12400.5, 10, -98700.25);
    const g = A.makeFrame('e', -500.5, 0, 700.75);
    return [f, a, A.rebase(a, f, g), A.worldOf(f, a), A.distanceBetween(f, a, g, A.rebase(a, f, g)), A.isLocal(a)];
  };
  assert.deepEqual(run(), run());
  const f = frames[2], a = A.addressOf(f, f.x + 1, f.y, f.z);
  const before = JSON.stringify([f, a]);
  A.rebase(a, f, frames[0]);
  A.worldOf(f, a);
  A.distanceBetween(f, a, f, a);
  assert.equal(JSON.stringify([f, a]), before);
});

test('rule 0.2: the module has no import, no Math.random, no clock, no class or player singleton, and only erasable TypeScript', () => {
  const raw = fs.readFileSync(new URL('../../src/streaming/address.ts', import.meta.url), 'utf8');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/\bimport\b|\brequire\s*\(|\bawait\b/.test(code), 'it imports nothing');
  assert.ok(!/Math\.random|Date\.now|new Date|performance\.|\bsetTimeout\b|requestAnimationFrame/.test(code), 'no random, no clock');
  assert.ok(!/\bcatHolder\b|\bwindow\b|\bdocument\b|\blocation\b|\bglobalThis\b/.test(code), 'no player singleton or browser global');
  assert.ok(!/\benum\b|\bnamespace\b|\bclass\b|\bdeclare\b/.test(code), 'no enum, namespace, class or ambient declaration');
  assert.ok(!/\bFloat32Array\b|\bMath\.fround\b/.test(code), 'nothing here narrows to float32');
});
