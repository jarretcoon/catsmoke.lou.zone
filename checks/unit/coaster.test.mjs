// The Big Apple Coaster's line: over the casino's roof until its tunnel, then through a hole in the roof, and never through its own track.
import assert from 'node:assert/strict';
import test from 'node:test';
import { NYNY_OSM } from '../../src/districts/heroNynyMap.ts';
import { BORE, rideLine, tunnelHole, tunnelWalls } from '../../src/districts/heroNynyRide.ts';

const ROOF = 15.05;
/** A cab and a cat in it, over the rail; the spine under it. */
const HEAD = 2.2;
const SPINE = 1.05;
const line = rideLine(0);
const at = (k) => line.pos[(line.stop + k) % line.n];
const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
};

test('the track stays over the roof until the tunnel, and goes under it only through the hole', () => {
  const block = NYNY_OSM['way/115661793'];
  const hole = tunnelHole(line, ROOF);
  for (let k = line.top; k < line.tunnel; k++) if (inside(block, at(k).x, at(k).z)) assert.ok(at(k).y - SPINE > ROOF, `at ${at(k).toArray().map((v) => v.toFixed(1))}`);
  const crossing = tunnelWalls(line).filter((w) => w.at.y - SPINE < ROOF && w.at.y + HEAD > ROOF);
  assert.ok(crossing.length > 5);
  for (const w of crossing) assert.ok(inside(hole, w.at.x, w.at.z), `the roof is shut at ${w.at.toArray().map((v) => v.toFixed(1))}`);
  assert.ok(BORE.up > HEAD + 1 && BORE.down > SPINE);
});

test('where the track crosses itself a train has room under the other one', () => {
  for (let a = 0; a < line.n; a += 2) {
    for (let b = a + 30; b < line.n - 20; b += 2) {
      const [p, q] = [at(a), at(b)];
      if (Math.hypot(p.x - q.x, p.z - q.z) < 1.9) assert.ok(Math.abs(p.y - q.y) > HEAD + SPINE, `${p.toArray().map((v) => v.toFixed(1))} and ${q.toArray().map((v) => v.toFixed(1))}`);
    }
  }
});

test('no tower stands in the track', () => {
  const towers = Object.entries(NYNY_OSM).filter(([id]) => id !== 'way/115661793');
  for (let k = line.tunnel; k < line.n; k++) for (const [id, ring] of towers) assert.ok(!inside(ring, at(k).x, at(k).z), `${id} at ${at(k).toArray().map((v) => v.toFixed(1))}`);
});
