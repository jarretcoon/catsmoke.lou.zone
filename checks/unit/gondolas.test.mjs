// The gondolas before the Venetian: the loop stays on the water clear of both kerbs, the boats take turns at the landing, and Lou can stand on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWater } from '../../src/realMap/water.ts';
import { LOOP_M, boatAt, onLoop } from '../../src/districts/heroVenetianLoop.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const water = createWater(JSON.parse(fs.readFileSync('public/realwater.json', 'utf8')));

test('the landing and its steps are dry, the canal beside it is not', () => {
  for (const x of [152.6, 153.4, 154.2, 156, 158.2, 159.3]) assert.equal(water.push(x, 1, -818, 0.35), null, `x ${x}`);
  assert.equal(water.at(160.5, 0.6, -818)?.n, 'Grand Canal');
});

test('the ride goes round and comes back to the landing', async () => {
  const d = await solidsOf(['heroVenetian']);
  const b = d.builders.get('hero-venetian');
  const r = b.rideables.find((q) => q.id === 'gondola-canal');
  assert.ok(r, 'there is a ride');
  // the hull, the hat and the oar move with the boat: the hotel's last step, which makes one mesh of a material, once took them
  const uno = b.root.getObjectByName('gondola uno');
  let hull = 0;
  uno.traverse((o) => (hull += o.isMesh && !o.isInstancedMesh ? 1 : 0));
  assert.ok(hull >= 3, `${hull} meshes left on the boat`);
  for (let s = 0; s < LOOP_M; s += 1) {
    const p = onLoop(s), q = onLoop(s + 0.01);
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.011, `a jump at ${s}`);
    // bow, stern and both sides on the water
    const [f, l] = [[Math.sin(p.yaw), Math.cos(p.yaw)], [Math.cos(p.yaw), -Math.sin(p.yaw)]];
    for (const [a, c] of [[5.4, 0], [-5.4, 0], [0, 0.9], [0, -0.9]]) {
      const [x, z] = [p.x + f[0] * a + l[0] * c, p.z + f[1] * a + l[1] * c];
      assert.equal(water.at(x, 0.4, z)?.n, 'Grand Canal', `out of the canal at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
    assert.ok(Math.hypot((q.x - p.x) / 0.01 - f[0], (q.z - p.z) / 0.01 - f[1]) < 0.05, `sideways at ${s}`);
  }
  for (let t = 0; t < 160; t += 0.5) {
    const a = boatAt(t);
    const at = [0, 1].map((i) => onLoop(a.s + (i * LOOP_M) / 2));
    assert.ok(Math.hypot(at[0].x - at[1].x, at[0].z - at[1].z) > 11, 'they never touch');
    if (a.docked !== null) assert.ok(Math.abs(at[a.docked].x - 160.5) < 0.01 && Math.abs(at[a.docked].z + 818) < 0.3, `boat ${a.docked} is not at the landing at ${t}`);
  }
});

test('a bar answers where its counter stands: the BLVD roof and Terminal 1', async () => {
  const d = await solidsOf(['heroBlvd', 'insideAirport']);
  const spots = [...d.builders.values()].flatMap((b) => b.shopSpots);
  const roof = spots.find((s) => s.label === 'BLVD Rooftop Bar');
  assert.ok(roof && Math.hypot(roof.position.x - 43.9, roof.position.z - 1008.4) < 0.1, 'the roof bar');
  assert.ok(spots.some((s) => s.label === 'Terminal 1 Gate Bar'), 'the gate bar');
});
