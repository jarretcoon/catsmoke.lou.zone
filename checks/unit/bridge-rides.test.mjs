// The Strip's footbridges (src/districts/stripBridges.ts, streetBridges.district.ts): every escalator and every lift carries Lou, both ends are places he can
// stand and walk on from, and every flight can be walked as well.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { moveCat } from '../../src/catPhysics.ts';
import { walks } from '../../src/world/usable.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const solids = await solidsOf(['stripRoads', 'streetBridges']);
const corners = [...solids.builders].filter(([id]) => id.startsWith('street-bridge-'));
const all = [...solids.values()].flat();
const near = (x, z, r = 40) => all.filter((c) => c.maxX > x - r && c.minX < x + r && c.maxZ > z - r && c.minZ < z + r);
const wrong = [];
const ok = (v, what) => void (v || wrong.push(what));
const point = (fn) => fn(new solids.THREE.Vector3());

/** Drops him where a ride leaves him: he stays there, on the right floor. */
function stands(p, what) {
  const pos = { x: p.x, y: p.y + 0.05, z: p.z };
  const vel = { x: 0, y: 0, z: 0 };
  const cols = near(p.x, p.z);
  for (let i = 0; i < 60; i++) {
    vel.y -= 18.5 / 60;
    const floor = moveCat(pos, vel, 1 / 60, cols);
    if (pos.y <= floor) {
      pos.y = floor;
      vel.y = 0;
    }
  }
  ok(Math.hypot(pos.x - p.x, pos.z - p.z) < 0.05, `${what}: pushed ${Math.hypot(pos.x - p.x, pos.z - p.z).toFixed(2)} m aside`);
  ok(Math.abs(pos.y - (p.y > 3 ? 6.3 : 0)) < 0.25, `${what}: ended at ${pos.y.toFixed(2)} m`);
}

test('every corner is there, and every ride goes to its other end and leaves him standing', () => {
  assert.equal(corners.length, 6); // Treasure Island has stairs only
  let rides = 0;
  for (const [id, b] of corners) {
    let t = 0;
    const run = (secs, done) => {
      for (let i = 0; i < secs * 30 && !done?.(); i++) for (const u of b.updaters) u(1 / 30, (t += 1 / 30), 0);
    };
    for (const r of b.rideables) {
      const from = point(r.boardPoint).clone();
      stands(from, `${r.id} boarding`);
      if (!r.canBoard().ok) run(5); // a lift that is at the other end comes when called
      assert.ok(r.canBoard().ok, `${r.id} can be boarded`);
      r.onBoard();
      run(40, r.wantsExit);
      assert.ok(r.wantsExit(), `${r.id} arrives`);
      const to = point(r.exitPoint).clone();
      r.onExit();
      assert.ok(Math.abs(to.y - from.y) > 5.5, `${r.id} changes floor`);
      stands(to, `${r.id} leaving`);
      rides++;
    }
    assert.ok(b.rideables.length > 0, id);
  }
  assert.deepEqual(wrong.splice(0), []);
  assert.equal(rides, 23 + 2 * 20);
});

test('he can walk every escalator, both ways', () => {
  for (const [, b] of corners) {
    for (const r of b.rideables) {
      const a = point(r.boardPoint).clone();
      if (/escalator/.test(r.id)) {
        r.onBoard();
        const on = point(r.seat).clone();
        for (let i = 0; i < 1200 && !r.wantsExit(); i++) for (const u of b.updaters) u(1 / 30, i / 30, 0);
        const off = point(r.seat).clone();
        const e = point(r.exitPoint).clone();
        r.onExit();
        const way = [a, on, off, e];
        const cols = near(a.x, a.z);
        const go = (w) => w.slice(1).every((q, i) => walks(cols, moveCat, w[i].x, w[i].y, w[i].z, q.x, q.z, i === w.length - 2 ? q.y : undefined));
        ok(go(way), `${r.id}: walks there`);
        ok(go(way.toReversed()), `${r.id}: walks back`);
      }
    }
  }
  assert.deepEqual(wrong.splice(0), []);
});

test('nothing on the bridges says it is closed or out of service', () => {
  for (const f of ['stripBridges.ts', 'streetBridges.district.ts']) {
    const src = fs.readFileSync(new URL(`../../src/districts/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /'[^']*(CLOSED|OUT OF SERVICE)[^']*'/);
  }
});
