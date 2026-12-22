// The Strip's footbridges are free: nothing any district draws stands on a walkway, a stair, an escalator or in a lift, and he can walk every walkway.
import assert from 'node:assert/strict';
import test from 'node:test';
import { moveCat } from '../../src/catPhysics.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { REAL_PLACES } from '../../src/realMap/places.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { eachDrawnPoint } from './lib/drawn.mjs';

const HEROES = ['Mgm', 'Nyny', 'Excalibur', 'ParkMgm', 'Showcase', 'Planet', 'Blvd', 'CityCenter', 'Bellagio', 'Caesars', 'Cromwell', 'Horseshoe', 'TreasureIsland', 'Venetian', 'FashionShow', 'Wynn'];
const out = await solidsOf([...HEROES.map((h) => `hero${h}`), 'strip', 'stripRoads', 'planting', 'streetLife', 'streetBridges'], undefined, ['districts/stripBridges.ts', 'districts/bridgeOpenings.ts']);
const { BRIDGE_SETS, DECK_TOP, bridgeKeepOut, frameOf, inSpan } = out.modules[0];
const rooms = out.modules[1].BRIDGE_OPENINGS.flatMap((i) => i.rooms);
/** As tall as people are. */
const TALL = 1.9;
const DOORWAY = 2.6;

test('nothing stands on a walkway, a stair, an escalator or in a lift', () => {
  const wrong = new Map();
  for (const set of BRIDGE_SETS) {
    const [x0, x1, z0, z1] = set.zone;
    const flights = set.flights.map((f) => ({ f, ...frameOf({ a: f.from, b: f.to, w: f.width }) }));
    eachDrawnPoint(out, { x0: x0 - 10, x1: x1 + 10, z0: z0 - 10, z1: z1 + 10, y0: 0.5, y1: DECK_TOP + TALL }, ({ id, what, x, y, z }) => {
      if (what === 'footbridge' || id.startsWith('street-bridge-')) return;
      let where = '';
      // the last metres of a walkway are the doorway of the building it goes into
      const on = y > DECK_TOP + 0.1 && set.decks.some((d) => {
        const { ux, uz, len } = frameOf(d);
        const t = (x - d.a[0]) * ux + (z - d.a[1]) * uz;
        return t > DOORWAY && t < len - DOORWAY && inSpan(x, z, { ...d, w: d.w - 0.7 });
      });
      if (on) where = 'on the walkway';
      else if (set.lifts.some(([lx, lz]) => Math.abs(x - lx) < 0.95 && Math.abs(z - lz) < 0.95)) where = 'in the lift';
      else {
        for (const { f, ux, uz, nx, nz, len } of flights) {
          const t = (x - f.from[0]) * ux + (z - f.from[1]) * uz;
          if (t <= 0 || t >= len || Math.abs((x - f.from[0]) * nx + (z - f.from[1]) * nz) > f.width / 2 - 0.35) continue;
          const step = (DECK_TOP * t) / len;
          if (y > step + 0.5 && y < step + TALL) where = `on the ${f.kind}`;
        }
      }
      if (!where || rooms.some((r) => x > r.x0 - 0.01 && x < r.x1 + 0.01 && z > r.z0 - 0.01 && z < r.z1 + 0.01 && y > r.y0 - 0.1 && y < r.y1)) return;
      const key = `${set.name}: ${id}, ${what}, ${where}`;
      if (!wrong.has(key)) wrong.set(key, `${key} at ${[x, y, z].map((v) => v.toFixed(1))}`);
    });
  }
  assert.deepEqual([...wrong.values()], []);
});

const solids = [...out.values()].flat().flatMap((c) => splitSolid(c, rooms)?.out ?? [c]);

/** Walks him along `way` ([x, z] points) over the bridges; where he got stuck or fell off, or null. */
function walk(way, end = DECK_TOP, start = DECK_TOP) {
  const pos = { x: way[0][0], y: start + 0.1, z: way[0][1] };
  const vel = { x: 0, y: 0, z: 0 };
  const xs = way.map((p) => p[0]);
  const zs = way.map((p) => p[1]);
  const cols = solids.filter((c) => c.maxX > Math.min(...xs) - 3 && c.minX < Math.max(...xs) + 3 && c.maxZ > Math.min(...zs) - 3 && c.minZ < Math.max(...zs) + 3);
  for (const [x, z] of way.slice(1)) {
    const far = Math.hypot(x - pos.x, z - pos.z);
    for (let i = 0; i < (far / 5) * 120 + 60 && Math.hypot(x - pos.x, z - pos.z) > 0.2; i++) {
      const d = Math.hypot(x - pos.x, z - pos.z);
      vel.x = ((x - pos.x) / d) * 5;
      vel.z = ((z - pos.z) / d) * 5;
      vel.y -= 18.5 / 60;
      const floor = moveCat(pos, vel, 1 / 60, cols);
      if (pos.y <= floor) {
        pos.y = floor;
        vel.y = 0;
      }
    }
    if (Math.hypot(x - pos.x, z - pos.z) > 0.3 || Math.abs(pos.y - (x === way.at(-1)[0] && z === way.at(-1)[1] ? end : DECK_TOP)) > 0.3) return `on the way to ${x.toFixed(0)}, ${z.toFixed(0)} he is at ${[pos.x, pos.y, pos.z].map((v) => v.toFixed(1))}`;
  }
  return null;
}

test('he can walk every walkway from end to end, down the middle and near both sides', () => {
  const wrong = [];
  for (const set of BRIDGE_SETS) {
    set.decks.slice(0, set.walks).forEach((d, i) => {
      const { ux, uz, nx, nz, len } = frameOf(d);
      for (const side of [-0.3, 0, 0.3]) {
        const at = (t) => [d.a[0] + ux * t + nx * side * d.w, d.a[1] + uz * t + nz * side * d.w];
        const [a, b] = [at(Math.min(2.5, len / 4)), at(len - Math.min(2.5, len / 4))];
        for (const way of [[a, b], [b, a]]) {
          const stuck = walk(way);
          if (stuck) wrong.push(`${set.name}, walkway ${i}: ${stuck}`);
        }
      }
    });
  }
  assert.deepEqual(wrong, []);
});

test("Excalibur's walkway joins the bridge over Tropicana to the one over the Boulevard", () => {
  const way = [[-118.2, 1585], [-119.5, 1600], [-120, 1636], [-112, 1642], [-90, 1641.5], [-75, 1637], [-66, 1634.5], [-40, 1634.5]];
  assert.equal(walk(way), null);
  assert.equal(walk(way.toReversed()), null);
});

test('he can walk to the foot of every stair, escalator and lift, and away from it', () => {
  const wrong = [];
  const { liftDoors } = out.modules[0];
  for (const set of BRIDGE_SETS) {
    const [x0, x1, z0, z1] = [set.zone[0] - 40, set.zone[1] + 40, set.zone[2] - 40, set.zone[3] + 40];
    const near = solids.filter((c) => c.maxX > x0 && c.minX < x1 && c.maxZ > z0 && c.minZ < z1 && c.topY > 0.56 && c.minY < 0.65);
    const W = Math.ceil((x1 - x0) * 2);
    const H = Math.ceil((z1 - z0) * 2);
    const shut = new Uint8Array(W * H);
    for (const c of near) for (let i = Math.max(0, Math.ceil((c.minX - 0.28 - x0) * 2)); i <= Math.min(W - 1, (c.maxX + 0.28 - x0) * 2); i++) for (let k = Math.max(0, Math.ceil((c.minZ - 0.28 - z0) * 2)); k <= Math.min(H - 1, (c.maxZ + 0.28 - z0) * 2); k++) shut[k * W + i] = 1;
    const feet = [...set.flights.map((f, i) => {
      const { ux, uz } = frameOf({ a: f.from, b: f.to, w: 1 });
      return [`${f.kind} ${i}`, f.from[0] - ux * 1.1, f.from[1] - uz * 1.1];
    }), ...set.lifts.map((l, i) => [`lift ${i}`, ...liftDoors(set, l).street])];
    for (const [what, x, z] of feet) {
      // the half-metre squares he can get to from there: enough of them, and he is out in the street
      const start = Math.round((z - z0) * 2) * W + Math.round((x - x0) * 2);
      const seen = new Set(shut[start] ? [] : [start]);
      for (const at of seen) {
        if (seen.size > 6000) break;
        for (const to of [at - 1, at + 1, at - W, at + W]) if (to >= 0 && to < W * H && !shut[to]) seen.add(to);
      }
      if (seen.size < 6000) wrong.push(`${set.name}: the foot of ${what} at ${x.toFixed(1)}, ${z.toFixed(1)} leads to ${seen.size} squares`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('he can walk down every stair and escalator, and up it again', () => {
  const wrong = [];
  for (const set of BRIDGE_SETS) {
    set.flights.forEach((f, i) => {
      const { ux, uz } = frameOf({ a: f.from, b: f.to, w: f.width });
      const top = [f.to[0] + ux * 0.6, f.to[1] + uz * 0.6];
      const foot = [f.from[0] - ux * 0.9, f.from[1] - uz * 0.9];
      const down = walk([top, foot], 0);
      const up = walk([foot, top], DECK_TOP, 0);
      if (down) wrong.push(`${set.name}, ${f.kind} ${i} down: ${down}`);
      if (up) wrong.push(`${set.name}, ${f.kind} ${i} up: ${up}`);
    });
  }
  assert.deepEqual(wrong, []);
});

test('no car Lou can take is parked in the way of a stair, an escalator or a lift, and he does not start in one', () => {
  const wrong = [];
  for (const { id, lou, car } of REAL_PLACES) {
    for (const [what, [x, z], w, l] of [['car', car, 1.1, 2.7], ['Lou', lou, 0.3, 0.3]]) {
      for (const set of BRIDGE_SETS) {
        // the keep-out boxes have 2 m of room round what stands on the ground: enough to walk by
        for (const r of bridgeKeepOut({ ...set, decks: [] }, 0, 0)) if (x + w > r.x0 && x - w < r.x1 && z + l > r.z0 && z - l < r.z1) wrong.push(`${what} of ${id} at ${x}, ${z}: ${set.name} ${r.x0 + 2}..${r.x1 - 2}, ${r.z0 + 2}..${r.z1 - 2}`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});
