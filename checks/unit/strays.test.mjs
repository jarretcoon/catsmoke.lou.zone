// The other cats in town (src/gameplay/straysPlan.ts): who they are, how they move, how a chase with Duke ends, and what a coat does to Lou's fur. Where each
// lives is checked against the solids of its own corner of the map.
import assert from 'node:assert/strict';
import test from 'node:test';
import { coatTable } from '../../src/gameplay/strayCoat.ts';
import { live, newMind, newThief, steal } from '../../src/gameplay/strayMind.ts';
import { DUKE, STRAYS } from '../../src/gameplay/straysPlan.ts';
import { meetStray, STRAY_CATS } from '../../src/strayTrail.ts';

/** The same "chance" every run. */
const chance = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const field = (over = {}) => ({ lou: null, free: () => true, rnd: chance(7), ...over });
const run = (secs, tick) => { for (let t = 0; t < secs; t += 1 / 30) if (tick(1 / 30, t) === false) return t; return secs; };

test('there are as many cats as the goal asks for, each its own', () => {
  assert.equal(STRAYS.length, STRAY_CATS);
  for (const k of ['id', 'name', 'where', 'hello']) assert.equal(new Set(STRAYS.map((s) => s[k])).size, STRAYS.length, k);
  assert.equal(new Set(STRAYS.map((s) => JSON.stringify(s.coat))).size, STRAYS.length, 'two cats in one coat');
  for (const s of STRAYS) {
    assert.ok(s.again.length >= 2, s.id);
    for (const line of [s.hello, ...s.again, s.gift[2]]) assert.ok(line.length > 8 && line.length < 170 && !line.includes('—'), `${s.id}: ${line}`);
    assert.ok(s.size >= 1 && s.size < 1.35, `${s.id} is not smaller than Lou`);
  }
  for (let i = 0; i < STRAYS.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(STRAYS[i].home[0] - STRAYS[j].home[0], STRAYS[i].home[1] - STRAYS[j].home[1]) > 150, `${STRAYS[i].id} and ${STRAYS[j].id} share a corner`);
});

test('a cat is met once', () => {
  const stats = { straysMet: [] };
  assert.deepEqual(meetStray(stats, 'gus'), { fresh: true, n: 1 });
  assert.deepEqual(meetStray(stats, 'gus'), { fresh: false, n: 1 });
  assert.deepEqual(meetStray(stats, 'ace'), { fresh: true, n: 2 });
});

test('left alone it strolls about its home, and never far from it', () => {
  const m = newMind(10, 20, 0), a = field(), seen = new Set();
  let far = 0, walked = 0;
  run(600, (dt) => { live(m, [10, 20], 7, a, dt); far = Math.max(far, Math.hypot(m.x - 10, m.z - 20)); if (m.mode === 'stroll') walked += dt; seen.add(m.mode); });
  assert.ok(far > 2 && far < 7.6, `it got ${far.toFixed(1)} m from home`);
  assert.ok(walked > 40 && walked < 400, `it walked ${walked.toFixed(0)} s of ten minutes`);
  assert.deepEqual([...seen].sort(), ['rest', 'stroll']);
});

test('it does not walk into what is solid', () => {
  const wall = (x) => x < 12, m = newMind(10, 20, 0), a = field({ free: wall });
  run(600, (dt) => { live(m, [10, 20], 7, a, dt); assert.ok(wall(m.x)); });
});

test('it comes to a cat who stands still, sits down by him and looks at him', () => {
  const m = newMind(0, 0, 0), a = field({ lou: { x: 4, z: 2, vx: 0, vz: 0, car: false } });
  const t = run(20, (dt) => { live(m, [0, 0], 6, a, dt); return !(m.mode === 'rest' && Math.hypot(m.x - 4, m.z - 2) < 1.2); });
  assert.ok(t < 8, `it took ${t.toFixed(1)} s`);
  run(3, (dt) => live(m, [0, 0], 6, a, dt));
  assert.ok(Math.hypot(m.x - 4, m.z - 2) > 0.6, 'it stands in him');
  assert.ok(Math.cos(m.yaw - Math.atan2(4 - m.x, 2 - m.z)) > 0.95, 'it looks past him');
});

test('it sits where the player sees it, not behind Lou\'s back', () => {
  const lou = { x: 0, z: 0, vx: 0, vz: 0, car: false }, round = (m, eye) => Math.abs(Math.atan2(Math.sin(Math.atan2(m.x, m.z) - Math.atan2(-eye.x, -eye.z)), Math.cos(Math.atan2(m.x, m.z) - Math.atan2(-eye.x, -eye.z))));
  for (const [x, z] of [[0, 1.1], [0.2, 1.4], [-0.1, 5], [0.05, 2]]) {
    const m = newMind(x, z, 0), eye = { x: 0, z: -4 }, a = field({ lou, eye });
    run(8, (dt) => live(m, [0, 2], 6, a, dt));
    assert.ok(round(m, eye) > 0.6, `from ${x},${z} it sits ${round(m, eye).toFixed(2)} rad off the line`);
    assert.ok(Math.hypot(m.x, m.z) < 1.5 && Math.hypot(m.x, m.z) > 0.6);
    assert.ok(Math.cos(m.yaw - Math.atan2(-m.x, -m.z)) > 0.95, 'and looks at him');
    const at = [m.x, m.z];
    run(6, (dt) => live(m, [0, 2], 6, a, dt));
    assert.ok(Math.hypot(m.x - at[0], m.z - at[1]) < 0.05, 'and stays there');
    // the player looks from elsewhere: it is hidden again, and moves over
    a.eye = { x: -m.x * 4, z: -m.z * 4 };
    run(12, (dt) => live(m, [0, 2], 6, a, dt));
    assert.ok(round(m, a.eye) > 0.6, 'it moves over when he is looked at from the other side');
  }
  const m = newMind(0, 1.1, 0);
  run(8, (dt) => live(m, [0, 2], 6, field({ lou, eye: { x: 0, z: -4 }, free: (x) => Math.abs(x) < 0.5 }), dt));
  assert.ok(Math.abs(m.x) < 0.5 && m.mode === 'rest', 'no room beside him: it stays');
});

test('it gets out of the way of a car', () => {
  for (const speed of [8, 16, 26]) for (const off of [-0.8, 0, 0.8]) {
    const m = newMind(0, 0, 0), lou = { x: off, z: -60, vx: 0, vz: speed, car: true }, a = field({ lou });
    let near = 99;
    run(12, (dt) => { lou.z += speed * dt; live(m, [0, 0], 7, a, dt); if (Math.abs(m.z - lou.z) < 2.4) near = Math.min(near, Math.abs(m.x - lou.x)); });
    assert.ok(near > 1.15, `a car at ${speed} m/s passed ${near.toFixed(2)} m from it`);
  }
});

const chase = (louSpeed, over = {}) => {
  const lou = { x: 0, z: 0, vx: 0, vz: 0, car: false }, a = field({ lou, ...over }), t = newThief(-14, 0, Math.PI / 2), log = [];
  let took = 0;
  run(90, (dt) => {
    const r = steal(t, a, DUKE, dt);
    if (r) log.push(r);
    if (log.length === 1) took += dt;
    if (log.includes('grab')) {
      const d = Math.hypot(t.x - lou.x, t.z - lou.z) || 1, x = lou.x + ((t.x - lou.x) / d) * louSpeed * dt, z = lou.z + ((t.z - lou.z) / d) * louSpeed * dt;
      lou.vx = (x - lou.x) / dt; lou.vz = (z - lou.z) / dt; lou.x = x; lou.z = z;
    }
    return r !== 'gone';
  });
  return { log, t, lou, took };
};

test('Duke is caught by a cat who sprints, and not by one who walks', () => {
  const run = chase(9);
  assert.deepEqual(run.log, ['grab', 'caught', 'gone']);
  assert.ok(run.took > 3 && run.took < 20, `the chase took ${run.took.toFixed(1)} s`);
  assert.deepEqual(chase(5.2).log, ['grab', 'away', 'gone']);
  assert.deepEqual(chase(0).log, ['grab', 'away', 'gone']);
});

test('Duke never runs through a wall, and a corner is the end of him', () => {
  const free = (x, z) => x > -20 && x < 6 && Math.abs(z) < 5;
  const { log, t } = chase(5.2, { free });
  assert.ok(free(t.x, t.z));
  assert.ok(log.includes('caught'), log.join());
});

test('Duke lets it be when Lou drives off before he gets to him', () => {
  const lou = { x: 0, z: 0, vx: 0, vz: 0, car: true }, t = newThief(-14, 0, 0);
  assert.equal(steal(t, field({ lou }), DUKE, 0.03), 'gone');
});

test('a coat keeps the stripes darker than the fur, and white where Lou is white only on those who have it', () => {
  const at = (t, v) => t[v * 3] * 0.3 + t[v * 3 + 1] * 0.59 + t[v * 3 + 2] * 0.11;
  for (const { id, coat } of [...STRAYS, DUKE]) {
    const t = coatTable(coat.dark, coat.light, !!coat.white);
    assert.ok(at(t, 55) + 8 < at(t, 125), `${id} has no stripes`);
    assert.ok(coat.white ? at(t, 230) > 225 : at(t, 230) <= Math.max(at(t, 125) + 60, 0), `${id}'s bib`);
  }
});
