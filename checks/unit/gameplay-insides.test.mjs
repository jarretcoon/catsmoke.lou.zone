// The insides of the true-size map (src/gameplay): moving a piece of the old map by quarter turns, cutting its rooms out of the building around it, and the
// table of insides itself. Node only: three.js for its geometry classes, no browser.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { cutGeometry, cutWalls, splitSolid } from '../../src/gameplay/carve.ts';
import { BELLAGIO, INSIDES } from '../../src/gameplay/insides.ts';
import { BASE } from '../../src/districts/heroBellagioPlan.ts';
import { makeTurn } from '../../src/gameplay/turn.ts';
import { movedFrame, withMovedFrame } from '../../src/world/movedFrame.ts';
import { realMapProblems } from '../../scripts/check-report.mjs';

const near = (a, b, m) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${m ?? ''} ${a} is not ${b}`));

test('a turn puts the old door on the new one, comes back, and agrees with three.js about which way it turns', () => {
  for (const quarter of [0, 1, 2, 3]) {
    const t = makeTurn({ from: [-122, 100.5], to: [-258, 324], quarter, y: 2 });
    near(t.at(-122, 100.5), [-258, 324]);
    near(t.back(...t.at(7, -9)), [7, -9]);
    const v = new THREE.Vector3(3, 0, 5).applyAxisAngle(new THREE.Vector3(0, 1, 0), t.yaw);
    near(t.dir(3, 5), [v.x, v.z], `quarter ${quarter}`);
    const r = t.rect({ minX: 0, maxX: 4, minZ: 10, maxZ: 11, tag: 'kept' });
    assert.equal(r.tag, 'kept');
    assert.ok(Math.abs((r.maxX - r.minX) * (r.maxZ - r.minZ) - 4) < 1e-9 && r.minX < r.maxX && r.minZ < r.maxZ);
  }
  assert.deepEqual(makeTurn({ from: [0, 0], to: [0, 0], quarter: 1 }).dir(0, 1), [1, 0], 'south faces east after one quarter');
  assert.throws(() => makeTurn({ from: [0, 0], to: [0, 0], quarter: 4 }), /quarter/);
});

const ROOM = { x0: 2, x1: 6, y0: -1, y1: 3, z0: 2, z1: 6 };

test('a solid is split round a room: nothing solid is left in it, and no volume is lost', () => {
  const c = { minX: 0, maxX: 10, minZ: 0, maxZ: 10, minY: 0, topY: 8, isWall: true };
  const { out, inside } = splitSolid(c, [ROOM]);
  const vol = (b) => (b.maxX - b.minX) * (b.maxZ - b.minZ) * (b.topY - b.minY);
  assert.equal([...out, ...inside].reduce((a, b) => a + vol(b), 0), 800);
  assert.deepEqual(inside, [{ minX: 2, maxX: 6, minZ: 2, maxZ: 6, minY: 0, topY: 3, isWall: true }]);
  for (const b of out) assert.ok(b.isWall && (b.maxX <= 2 || b.minX >= 6 || b.maxZ <= 2 || b.minZ >= 6 || b.minY >= 3), JSON.stringify(b));
  assert.equal(splitSolid({ ...c, minX: 6 }, [ROOM]), null, 'one that only touches it stays whole');
});

test('a wall is cut at the edges of a room, and the two parts together are the wall', () => {
  const g = new THREE.PlaneGeometry(10, 10); // in the plane z = 4, from -5 to 5 before it is placed
  const world = new THREE.Matrix4().makeTranslation(5, 5, 4);
  const { keep, cut } = cutGeometry(g, world, [ROOM]);
  const area = (m) => {
    const p = m.getAttribute('position');
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    let s = 0;
    for (let i = 0; i < m.index.count; i += 3) {
      a.fromBufferAttribute(p, m.index.getX(i));
      b.fromBufferAttribute(p, m.index.getX(i + 1)).sub(a);
      c.fromBufferAttribute(p, m.index.getX(i + 2)).sub(a);
      s += b.cross(c).length() / 2;
    }
    return s;
  };
  assert.ok(Math.abs(area(cut) - 12) < 1e-4, `4 m wide and 3 m high: ${area(cut)}`);
  assert.ok(Math.abs(area(keep) - 88) < 1e-4, `the rest: ${area(keep)}`);
  const uv = cut.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) assert.ok(uv.getX(i) >= 0.2 - 1e-6 && uv.getX(i) <= 0.6 + 1e-6, 'the picture on it stays where it was');
  assert.equal(cutGeometry(g, new THREE.Matrix4().makeTranslation(5, 5, 6), [ROOM]), null, 'a wall in the room’s own face stays whole');
});

test('every inside in the table is a district of its own name, loads near its door only, and its rooms are real', () => {
  const dir = new URL('../../src/districts/', import.meta.url);
  const text = readdirSync(dir).filter((f) => /^inside.*\.district\.ts$/.test(f)).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  const names = [...readFileSync(new URL('../../src/gameplay/insides.ts', import.meta.url), 'utf8').matchAll(/export const ([A-Z_]+) = row\('([^']+)'/g)];
  assert.deepEqual(names.map((n) => n[2]).sort(), INSIDES.map((i) => i.id).sort(), 'INSIDES lists every row');
  for (const [, constant] of names) assert.ok(text.includes(`insideDistrict(registry, ${constant},`), `no district file builds ${constant}`);
  assert.equal(new Set(INSIDES.map((i) => i.id)).size, INSIDES.length);
  for (const i of INSIDES) for (const r of i.rooms) assert.ok(r.x0 < r.x1 && r.y0 < r.y1 && r.z0 < r.z1, i.id);
  // two insides never share ground
  for (const a of INSIDES) for (const b of INSIDES) if (a.id < b.id) assert.ok(a.bounds.maxX <= b.bounds.minX || b.bounds.maxX <= a.bounds.minX || a.bounds.maxZ <= b.bounds.minZ || b.bounds.maxZ <= a.bounds.minZ, `${a.id} and ${b.id} overlap`);
});

test('Bellagio: the old lobby door is in the real east wall, eight metres wide, facing the drive', () => {
  const door = BELLAGIO.rooms.find((r) => !r.solids && r.y1 === 4.8);
  assert.ok(door.x0 < -258 && door.x1 > -258, `the doorway goes through the wall at x -258 (${door.x0} to ${door.x1})`);
  assert.equal(door.z1 - door.z0, 8);
  near(BELLAGIO.turn.dir(0, 1), [1, 0]);
});

test('Bellagio: no room reaches outside the real walls, only the doorway does', () => {
  const within = (x, z) => BASE.reduce((c, [ax, az], i) => {
    const [bx, bz] = BASE[(i + BASE.length - 1) % BASE.length];
    return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !c : c;
  }, false);
  for (const r of BELLAGIO.rooms.filter((q) => !q.solids && q.y1 !== 4.8)) {
    for (let x = r.x0; x <= r.x1; x += 0.25) for (let z = r.z0; z <= r.z1; z += 0.25) assert.ok(within(x, z), `(${x.toFixed(1)}, ${z.toFixed(1)}) is out of the building`);
  }
});

test('what an old function registers lands in the new numbers, and the frame is gone afterwards', () => {
  const t = makeTurn({ from: [0, 0], to: [100, 200], quarter: 1 });
  const f = { owner: {}, at: t.at, y: 0, yaw: t.yaw };
  withMovedFrame(f, () => near(movedFrame().at(1, 0), [100, 199]));
  assert.throws(() => withMovedFrame(f, () => { throw new Error('built badly'); }), /built badly/);
  assert.ok(!movedFrame());
});

test('the count of the true-size map may only go up, and things that look usable and are not only down', () => {
  const was = { places: { a: { shops: 2, people: 5, dead: 1, vertices: 900 } } };
  const now = (o, dead = []) => realMapProblems({ places: { a: { ...was.places.a, ...o } }, dead }, was);
  assert.deepEqual(now({}), { failures: [], warnings: [] });
  assert.match(now({ shops: 1 }).failures.join(), /shops went down to 1 from 2/);
  assert.match(now({ people: 6 }).warnings.join(), /people went up to 6 from 5/);
  assert.match(now({ dead: 2 }, [{ place: 'a', kind: 'door', at: [1, 2] }]).failures.join(), /look usable and do not work.*door in a at \(1, 2\)/);
  assert.deepEqual(now({ vertices: 9999, dead: 0 }).failures, []);
  assert.match(realMapProblems({ places: {} }, was).failures.join(), /shops went down to 0/, 'a place that is gone counts as nothing');
});

test('an inside is not started for a car going past: its district has a top speed of about 15 mph', () => {
  const text = readFileSync(new URL('../../src/gameplay/insideDistrict.ts', import.meta.url), 'utf8');
  assert.match(text, /const NEAR = \{ loadM: 110, keepM: 160, maxSpeed: 15 \* 0\.44704 \};/);
});

test('a tunnel wall that crosses a hall is cut where the hall is, and only there', () => {
  const hall = { x0: 10, x1: 14, y0: -0.3, y1: 7, z0: -5, z1: 5 };
  // straight through, rising from 0 to 4 at its foot
  const wall = [0, 0, 20, 0, 0.05, 0, 5, 4, 9];
  const left = cutWalls(wall, [hall]);
  assert.equal(left.length, 18);
  const near = (list, want) => want.forEach((v, i) => assert.ok(Math.abs(list[i] - v) < 1e-9, `${i}: ${list[i]} is not ${v}`));
  near(left.slice(0, 9), [0, 0, 9.95, 0, 0.05, 0, 5, 1.99, 6.99]);
  near(left.slice(9), [14.05, 0, 20, 0, 0.05, 2.81, 7.81, 4, 9]);
  // beside it, over it, and with no hall at all it is the same list
  for (const w of [[0, 6, 20, 6, 0.05, 0, 5, 0, 5], [0, 0, 20, 0, 0.05, 7, 9, 7, 9]]) assert.equal(cutWalls(w, [hall]), w);
  assert.equal(cutWalls(wall, []), wall);
  // on a slant, and one that ends inside
  near(cutWalls([4, -8, 12, 0, 0, 0, 5, 0, 5], [hall]), [4, -8, 10, -2, 0, 0, 5, 0, 5]);
});
