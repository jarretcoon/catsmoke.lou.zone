// The walkers of the true-size map take what happens to them (src/world/walkerReact.ts): cars run them down, they jump clear, they get up and walk on.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DOWN_S, WalkerReact } from '../../src/world/walkerReact.ts';

const DT = 1 / 60;
const around = (o = {}) => ({
  cat: { x: 500, y: 0, z: 500 },
  catVel: { x: 0, z: 0 },
  pounce: false,
  car: { on: false, x: 0, y: 0, z: 0, yaw: 0, speed: 0, hl: 2.4, hw: 1 },
  noises: [],
  solid: () => false,
  ...o,
});
/** Drives a car north through `n` people standing in its way, 12 m ahead and more. */
const drive = (speed, n = 60, o = {}) => {
  const r = new WalkerReact();
  const a = around({ car: { on: true, x: 0, y: 0, z: 0, yaw: 0, speed, hl: 2.4, hw: 1 }, ...o });
  const hits = new Set();
  for (let t = 0; t < (15 + n * 4) / speed; t += DT) {
    a.car.z += speed * DT;
    for (let i = 0; i < n; i++) if (r.step(i, ((i % 5) - 2) * 0.35, 0, 12 + i * 4, 0, DT, a)?.hit === 'car') hits.add(i);
  }
  return { r, a, hits };
};

test('nothing is the matter: nobody is asked twice', () => {
  const r = new WalkerReact();
  assert.equal(r.step(1, 0, 0, 0, 0, DT, around()), null);
});

test('a car at street speed runs people down, and not every one of them', () => {
  const { hits } = drive(14);
  assert.ok(hits.size >= 15, `only ${hits.size} of 60 were hit`);
  assert.ok(hits.size < 60, 'nobody got out of the way');
});

test('a creeping car pushes nobody over', () => assert.equal(drive(3).hits.size, 0));

test('a car on a bridge overhead touches nobody', () => assert.equal(drive(14, 20, { car: { on: true, x: 0, y: 6, z: 0, yaw: 0, speed: 14, hl: 2.4, hw: 1 } }).hits.size, 0));

test('whoever is knocked down lies there, gets up and is back on their way', () => {
  const r = new WalkerReact();
  const a = around({ cat: { x: 0, y: 0, z: -1 }, pounce: true });
  let s = r.step(3, 0, 0, 0, 0, DT, a);
  assert.equal(s.hit, 'cat');
  assert.ok(r.isDown(3));
  a.pounce = false;
  a.cat.z = 500;
  let far = 0;
  for (let t = 0; t < DOWN_S - 0.1; t += DT) {
    s = r.step(3, 0, 0, 0, 0, DT, a);
    far = Math.max(far, Math.hypot(s.x, s.z));
    assert.equal(s.hit, null);
  }
  assert.ok(r.isDown(3));
  assert.ok(far > 0.8 && far < 3, `slid ${far} m`);
  for (let t = 0; t < 8 && s; t += DT) s = r.step(3, 0, 0, 0, 0, DT, a);
  assert.equal(s, null, 'they never got back to walking');
  assert.ok(!r.isDown(3));
});

test('nobody is thrown into a wall', () => {
  const r = new WalkerReact();
  const a = around({ car: { on: true, x: 0, y: 0, z: -2, yaw: 0, speed: 20, hl: 2.4, hw: 1 }, solid: (_x, _y, z) => z > 0.5 });
  let s = r.step(0, 0, 0, 0, 0, DT, a);
  assert.equal(s.hit, 'car');
  a.car.on = false;
  for (let t = 0; t < 2; t += DT) {
    s = r.step(0, 0, 0, 0, 0, DT, a);
    assert.ok(s.z <= 0.5);
  }
});

test('a crash makes those around it flinch and look, and leaves the rest alone', () => {
  const r = new WalkerReact();
  const a = around({ noises: [{ x: 0, z: 0, kind: 'crash' }] });
  assert.ok(r.step(0, 5, 0, 0, 0, DT, a).startle > 0.7);
  assert.equal(r.step(1, 40, 0, 0, 0, DT, a), null);
});
