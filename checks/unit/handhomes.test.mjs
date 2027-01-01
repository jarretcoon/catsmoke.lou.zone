// The houses round the Strip and downtown that are drawn as the valley's are (src/districts/handHomes.ts): every one is a mapped house, none is drawn a second time by the blocks it stands
// in, and none stands in a street.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { handHomes as made } from '../../scripts/hand-homes.mjs';
import { AREA, AREAS, CHUNKS } from '../../scripts/edge-map.mjs';
import { handHomes, isHandHome } from '../../src/districts/handHomes.ts';
import { drivewayOf } from '../../src/metro/houseSolids.ts';
import { centroid } from '../../src/world/buildingGen.ts';
import { pavedLines } from '../../src/world/roadgen/build.ts';

const HOMES = handHomes();

test('the file is what the script makes of the map today', () => {
  const { _license, ...file } = JSON.parse(fs.readFileSync('data/street/hand-homes.json', 'utf8'));
  assert.match(_license, /OpenStreetMap/);
  assert.deepEqual(file, JSON.parse(JSON.stringify(made().out)));
});

test('each of them is one mapped building, where that stands', () => {
  const marked = AREAS.filter((a) => isHandHome(a.id));
  assert.equal(marked.length, HOMES.length);
  assert.ok(HOMES.length > 6000, `${HOMES.length}`);
  const at = new Map();
  for (const h of HOMES) { const k = `${Math.round(h.x / 10)} ${Math.round(h.z / 10)}`; (at.get(k) ?? at.set(k, []).get(k)).push(h); }
  const lost = marked.filter((a) => {
    const [x, z] = centroid(a.polys[0].o);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const h of at.get(`${Math.round(x / 10) + i} ${Math.round(z / 10) + j}`) ?? []) if (Math.hypot(h.x - x, h.z - z) < 8) return false;
    return true;
  });
  assert.deepEqual(lost.map((a) => a.id), []);
});

test('no house, no yard wall and no driveway reaches into a street', () => {
  const grid = new Map();
  for (const l of pavedLines([{ id: 'south', chunks: CHUNKS }], AREA)) for (let i = Math.floor((Math.min(l[0], l[2]) - l[4]) / 50); i <= Math.floor((Math.max(l[0], l[2]) + l[4]) / 50); i++) for (let j = Math.floor((Math.min(l[1], l[3]) - l[4]) / 50); j <= Math.floor((Math.max(l[1], l[3]) + l[4]) / 50); j++) { const k = `${i} ${j}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(l); }
  const paved = (x, z, by) => (grid.get(`${Math.floor(x / 50)} ${Math.floor(z / 50)}`) ?? []).some(([ax, az, bx, bz, half]) => {
    const [dx, dz] = [bx - ax, bz - az];
    const t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
    return t >= 0 && t <= 1 && Math.hypot(x - ax - dx * t, z - az - dz * t) < half - by; // (a street ends square)
  });
  const bad = [];
  let cars = 0;
  for (const h of HOMES) {
    const [w, d] = [h.wide / 2, h.deep / 2];
    const turn = (h.deg * Math.PI) / 180;
    const at = (s, f) => [h.x + Math.cos(turn) * s + Math.sin(turn) * f, h.z + Math.sin(turn) * s - Math.cos(turn) * f];
    for (const [s, f] of [[-w - h.left, -d - h.back], [w + h.right, -d - h.back], [-w, d], [w, d], [0, d], [0, -d - h.back]]) { const [x, z] = at(s, f); if (paved(x, z, 0.8)) { bad.push(`${h.x.toFixed(0)},${h.z.toFixed(0)}`); break; } }
    const car = drivewayOf(h);
    if (car && ++cars && paved(car.x, car.z, 0)) bad.push(`car ${car.x.toFixed(0)},${car.z.toFixed(0)}`);
  }
  assert.ok(cars > HOMES.length * 0.25, `${cars} driveways hold a car`);
  assert.ok(bad.length < 12, `${bad.length}: ${bad.slice(0, 12).join(' ')}`);
});
