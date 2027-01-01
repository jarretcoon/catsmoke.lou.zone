// Who comes when it goes wrong (src/realMap/stations.ts), what a blast does to the walkers (src/world/walkerReact.ts), and a burnt car made new again (src/carDamage.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { charCar, repairCar } from '../../src/carDamage.ts';
import { LEAVES_IN, nearestStation, SAME_M, STATIONS, takeCall, UNITS, WHO } from '../../src/realMap/stations.ts';
import { CALLED, HIRES, REPO, RESCUE, RESCUE_HALF, SHUTTLE } from '../../src/world/trafficCalls.ts';
import { WalkerReact } from '../../src/world/walkerReact.ts';

test('the engine comes from the station that is nearest in real life', () => {
  assert.equal(nearestStation(-60, 400).unit, 'Engine 32'); // the Bellagio: CityCenter's
  assert.equal(nearestStation(0, 3650).unit, 'Engine 11'); // the Welcome sign
  assert.equal(nearestStation(2800, -6078).unit, 'Engine 1'); // Fremont Street: the city's
  assert.equal(nearestStation(2800, -6078).county, false);
  assert.equal(nearestStation(2115, 3353).unit, 'Engine 13'); // the airport
  assert.equal(new Set(STATIONS.map((s) => `${s.x} ${s.z}`)).size, STATIONS.length);
});

test('everybody who can be sent has a slot in the traffic of their own', () => {
  assert.equal(RESCUE, SHUTTLE + 1);
  assert.ok(SHUTTLE >= HIRES);
  assert.equal(RESCUE_HALF.length, UNITS.length);
  assert.equal(REPO, RESCUE + UNITS.length);
  assert.equal(CALLED, REPO + 1);
  for (const who of Object.values(WHO)) for (const u of who) assert.ok(UNITS.includes(u) && LEAVES_IN[u] > 0);
});

test('two calls about the same wreck are one job, and it grows', () => {
  const jobs = [];
  const a = takeCall(jobs, 0, 0, 'crash');
  assert.deepEqual(a.wants, ['metro', 'ambulance']);
  a.wants.shift();
  a.on.push('metro'); // on its way
  assert.equal(takeCall(jobs, SAME_M - 5, 0, 'fire'), null);
  assert.equal(jobs.length, 1);
  assert.deepEqual(a.wants, ['ambulance', 'engine']); // the engine as well, Metro not twice
  assert.equal(a.what, 'fire');
  assert.ok(takeCall(jobs, 300, 0, 'fire') && takeCall(jobs, 600, 0, 'fire'));
  assert.equal(takeCall(jobs, 900, 0, 'fire'), null);
  assert.equal(jobs.length, 3);
});

test('a blast throws over who stands close, and the others run from it', () => {
  const r = new WalkerReact();
  const a = { cat: { x: 500, y: 0, z: 500 }, catVel: { x: 0, z: 0 }, pounce: false, car: { on: false, x: 0, y: 0, z: 0, yaw: 0, speed: 0, hl: 2, hw: 1 }, noises: [{ x: 0, z: 0, kind: 'blast', r: 8 }], solid: () => false };
  const at = [3, 7.5, 12, 40, 70];
  const first = at.map((x, i) => ({ ...(r.step(i, x, 0, 0, 0, 1 / 60, a) ?? {}) }));
  assert.ok(first[0].down >= 0 && first[1].down >= 0, 'those next to it stay on their feet');
  assert.equal(first[2].down, -1);
  assert.equal(first[4].x, undefined); // too far to notice
  a.noises = [];
  let last = first;
  for (let t = 0; t < 1.5; t += 1 / 60) last = at.map((x, i) => ({ ...(r.step(i, x, 0, 0, 0, 1 / 60, a) ?? {}) }));
  assert.ok(last[2].x > 15 && last[2].run, `somebody 12 m away is at ${last[2].x}`);
  assert.ok(last[3].x > 43);
  assert.ok(last[0].x > 4, 'nobody is thrown away from it');
  for (let t = 0; t < 40; t += 1 / 60) last = at.map((x, i) => r.step(i, x, 0, 0, 0, 1 / 60, a));
  assert.ok(last.every((q) => q === null), 'they never go back to their walk');
});

test('a burnt car is black all over, and comes back as it was', () => {
  const car = new THREE.Group(), paint = new THREE.MeshStandardMaterial({ color: 0xff0000 }), glass = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.4 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(), paint), window = new THREE.Mesh(new THREE.BoxGeometry(), glass), two = new THREE.Mesh(new THREE.BoxGeometry(), [paint, glass]);
  car.add(body, window, two);
  charCar(car);
  charCar(car); // twice does no harm
  assert.notEqual(body.material, paint);
  assert.equal(window.visible, false);
  assert.ok(two.material.every((m) => m === body.material));
  repairCar(car);
  assert.equal(body.material, paint);
  assert.equal(window.visible, true);
  assert.equal(window.material, glass);
  assert.deepEqual(two.material, [paint, glass]);
});
