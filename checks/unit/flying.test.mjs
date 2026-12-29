// The helicopter, the private jet and the airliner Lou can take (src/realMap/flyModel.ts): they take off, turn the way the key says, land, and do not go through things.
import * as THREE from 'three';
import assert from 'node:assert/strict';
import test from 'node:test';
import { CAR_FLY, HELI_FLY, PLANE_FLY, SKY, clearOf, newCraft, stepCraft } from '../../src/realMap/flyModel.ts';
import { DrawnMass } from '../../src/realMap/drawnMass.ts';
import { TOUR_S, newTourPose, tourAt } from '../../src/realMap/heliTourPath.ts';

const flat = () => 0;
const DT = 1 / 60;
const NONE = { ahead: 0, turn: 0, lift: 0 };
/** Flies for `s` seconds with these keys; what the hardest knock and landing were. */
function fly(c, keys, s, solids = [], flown = true) {
  const all = { impact: 0, landed: 0, crashed: false, edge: false };
  for (let t = 0; t < s && !all.crashed; t += DT) {
    const r = stepCraft(c, { ...NONE, ...keys }, DT, solids, flat, flown);
    all.impact = Math.max(all.impact, r.impact);
    all.landed = Math.max(all.landed, r.landed);
    all.crashed ||= r.crashed;
    all.edge ||= r.edge;
    assert.ok([c.x, c.y, c.z, c.yaw, c.pitch, c.roll, c.speed].every(Number.isFinite), 'finite');
  }
  return all;
}
const tower = { minX: -30, maxX: 30, minZ: 200, maxZ: 260, minY: 0, topY: 150 };

test('the helicopter winds up, rises, holds its height, goes ahead, and lands softly', () => {
  const c = newCraft('heli', 0, 0, 0, 0);
  fly(c, { lift: 1 }, 1);
  assert.equal(c.y, 0, 'not before its rotor turns');
  fly(c, { lift: 1 }, 10);
  assert.ok(c.y > 60 && !c.ground, `up (${c.y})`);
  fly(c, {}, 3);
  const y = c.y;
  fly(c, { ahead: 1 }, 12);
  assert.ok(Math.abs(c.y - y) < 0.5, 'holds its height');
  assert.ok(c.speed > HELI_FLY.top * 0.95 && c.z > 300 && Math.abs(c.x) < 1, 'straight ahead');
  assert.ok(c.pitch > 0.1, 'nose down on the way');
  fly(c, {}, 9);
  const down = fly(c, { lift: -1 }, 40);
  assert.ok(c.ground && c.y === 0 && down.landed < 3 && c.hurt === 0, `down softly (${down.landed})`);
});

test('left is left: A turns the nose to +x when it looks along +z, and the left side goes down', () => {
  for (const kind of ['heli', 'car', 'jet', 'liner']) {
    const c = newCraft(kind, 0, 200, 0, 0);
    Object.assign(c, { ground: false, power: 1, speed: 80, vz: 60 });
    fly(c, { ahead: 1, turn: 1 }, 1.5);
    assert.ok(c.yaw > 0.1 && c.x > 0 && c.roll < -0.05, `${kind}: yaw ${c.yaw}, roll ${c.roll}`);
  }
});

test('a helicopter stops at a tower: slowly it is a bump, flat out it is the end of it, and it can stand on the roof', () => {
  const slow = newCraft('heli', 0, 50, 185, 0);
  Object.assign(slow, { ground: false, power: 1 });
  const bump = fly(slow, { ahead: 0.2 }, 6, [tower]);
  assert.ok(!bump.crashed && slow.z <= 200 - HELI_FLY.reach + 0.01 && bump.impact > 0, `stopped at ${slow.z}`);
  const fast = newCraft('heli', 0, 50, -200, 0);
  Object.assign(fast, { ground: false, power: 1 });
  assert.ok(fly(fast, { ahead: 1 }, 20, [tower]).crashed);
  assert.ok(fast.z < 200);
  const roof = newCraft('heli', 0, 170, 230, 0);
  Object.assign(roof, { ground: false, power: 1 });
  const r = fly(roof, { lift: -1 }, 20, [tower]);
  assert.ok(roof.ground && roof.y === 150 && !r.crashed, `on the roof (${roof.y})`);
});

test('the Roadster springs off the ground, is quicker than a helicopter, holds its height and sets down on a roof without a scratch', () => {
  const c = newCraft('car', 0, 0, 0, 0);
  c.power = 1;
  fly(c, { lift: 1 }, 1.5);
  assert.ok(c.y > 8 && !c.ground, `up at once (${c.y})`);
  fly(c, {}, 2);
  const y = c.y;
  fly(c, { ahead: 1 }, 3);
  assert.ok(c.speed > 40, `90 mph in three seconds (${c.speed})`);
  fly(c, { ahead: 1 }, 7);
  assert.ok(Math.abs(c.y - y) < 0.5 && c.speed > CAR_FLY.top * 0.95, 'holds its height at full speed');
  assert.ok(Math.abs(c.pitch) < 0.15, 'nearly level: he sees the road ahead');
  const stop = c.z;
  fly(c, {}, 8);
  assert.ok(Math.abs(c.speed) < 1 && c.z - stop < 330, `hangs still when he lets go (${c.z - stop} m on)`);
  const roof = newCraft('car', 0, 175, 230, 0);
  Object.assign(roof, { ground: false, power: 1 });
  const r = fly(roof, { lift: -1 }, 15, [tower]);
  assert.ok(roof.ground && roof.y === 150 && r.landed < 3 && roof.hurt === 0, `on the roof (${roof.y}, ${r.landed})`);
});

test('the Roadster takes a knock at town speed, ends at the wall flat out, fits where a helicopter does not, and lands itself when he is gone', () => {
  const at = (z) => Object.assign(newCraft('car', 0, 40, z, 0), { ground: false, power: 1 });
  const slow = at(180);
  const bump = fly(slow, { ahead: 0.25 }, 8, [tower]);
  assert.ok(!bump.crashed && slow.z <= 200 - CAR_FLY.reach + 0.01 && bump.impact > 0, `stopped at ${slow.z}`);
  assert.ok(fly(at(-300), { ahead: 1 }, 20, [tower]).crashed, 'flat out');
  // a gap of ten feet between two walls
  const gap = [{ ...tower, maxX: -1.6 }, { ...tower, minX: 1.6 }];
  const through = at(150);
  const g = fly(through, { ahead: 0.5 }, 9, gap);
  assert.ok(through.z > 262 && g.impact === 0, `through (${through.z})`);
  // under a footbridge, and not up through it
  const deck = { minX: -20, maxX: 20, minZ: 40, maxZ: 48, minY: 5.4, topY: 7 };
  const low = Object.assign(at(44), { y: 1 });
  fly(low, { lift: 1 }, 3, [deck]);
  assert.ok(low.y <= 5.4 - CAR_FLY.tall + 0.01, `held under the deck (${low.y})`);
  const left = at(0);
  left.vz = 40;
  const down = fly(left, {}, 25, [], false);
  assert.ok(left.ground && left.y === 0 && down.landed < 4 && !down.crashed, `down by itself (${left.y}, ${down.landed})`);
});

for (const kind of ['jet', 'liner']) {
  test(`the ${kind} rolls, lifts off within the runway, climbs, comes round and lands on its wheels`, () => {
    const c = newCraft(kind, 0, 0, 0, 0);
    fly(c, { ahead: 1 }, 2);
    fly(c, { ahead: 1, lift: 1 }, 3);
    assert.ok(c.ground, 'no flying at a run');
    let s = 5;
    while (c.ground && s < 40) {
      fly(c, { ahead: 1, lift: 1 }, 1);
      s++;
    }
    assert.ok(!c.ground && c.z < 1500, `off after ${s} s and ${Math.round(c.z)} m`);
    fly(c, { lift: 1 }, 20);
    assert.ok(c.y > 250, `up at ${c.y}`);
    const yaw = c.yaw;
    fly(c, { turn: 1 }, 6);
    assert.ok(c.yaw - yaw > 0.8, `comes round (${c.yaw - yaw})`);
    fly(c, {}, 3);
    assert.ok(Math.abs(c.roll) < 0.02 && Math.abs(c.climb) < 0.02, 'levels out by itself');
    // down again: power off until it is slow, a little power, and Shift held all the way
    while (c.speed > PLANE_FLY[kind].stall * 1.45) fly(c, { ahead: -1 }, 0.2);
    fly(c, { ahead: 1 }, 0.5);
    const land = fly(c, { lift: -1 }, 60);
    assert.ok(c.ground && !land.crashed && land.landed < 7, `down at ${land.landed} m/s`);
    fly(c, { ahead: -1 }, 25);
    assert.ok(c.speed < 1 && c.speed >= -4.2, `stops, then backs off slowly (${c.speed})`);
  });

  test(`the ${kind} backs off its stand past the bridge at its door, and does not drive through a wall`, () => {
    const c = newCraft(kind, 0, 0, 0, 0);
    const nose = kind === 'jet' ? 10.2 : 19.6; // from its main wheels
    const bridge = { minX: 0.5, maxX: 12, minZ: nose - 8, maxZ: nose + 2, minY: 2, topY: 6 };
    const wall = { minX: -60, maxX: 60, minZ: nose + 5, maxZ: nose + 11, minY: 0, topY: 15 };
    clearOf(c, [bridge, wall]);
    assert.ok(c.pass.has(bridge) && !c.pass.has(wall));
    const back = fly(c, { ahead: -1 }, 12, [bridge, wall]);
    assert.ok(c.z < -30 && back.impact === 0 && c.pass.size === 0, `back to ${c.z}`);
    const on = fly(c, { ahead: 1 }, 14, [bridge, wall]);
    assert.ok(on.impact === 0 && c.z < 5.1 && c.z > -14, `held at ${c.z}`);
  });

  test(`a dive ends the ${kind}, and so does leaving it in the air`, () => {
    for (const flown of [true, false]) {
      const c = newCraft(kind, 0, 400, 0, 0);
      Object.assign(c, { ground: false, power: 1, speed: 110 });
      assert.ok(fly(c, { lift: -1, ahead: 1 }, 60, [], flown).crashed, `crashed (${flown})`);
    }
    const c = newCraft(kind, 0, 60, 0, 0);
    Object.assign(c, { ground: false, power: 1, speed: 110 });
    assert.ok(fly(c, { ahead: 1 }, 9, [{ ...tower, minX: 7, maxX: 40, minZ: 500, maxZ: 560 }]).crashed, 'a wing in a tower');
    assert.ok(PLANE_FLY[kind].stall < PLANE_FLY[kind].rotate);
  });
}

test('a helicopter he left in the air comes down whole, and nothing leaves the map', () => {
  const c = newCraft('heli', 0, 120, 0, 0);
  Object.assign(c, { ground: false, power: 1, vz: 40 });
  const r = fly(c, {}, 60, [], false);
  assert.ok(c.ground && !r.crashed && c.power < 0.9);
  for (const kind of ['heli', 'jet', 'liner']) {
    const f = newCraft(kind, SKY.maxX - 300, 300, 0, Math.PI / 2);
    Object.assign(f, { ground: false, power: 1, speed: 100 });
    const e = fly(f, { ahead: 1 }, 30);
    assert.ok(e.edge && f.x < SKY.maxX + 100, `${kind} turned back (${Math.round(f.x)})`);
  }
});

// ---- what is only drawn, up in the air (drawnMass.ts)
const drawn = (userData = {}, material = new THREE.MeshStandardMaterial()) => {
  const mount = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(40, 100, 24), material);
  m.position.set(0, 50, 100);
  m.userData = userData;
  mount.add(m);
  mount.updateMatrixWorld(true);
  return { mount, box: new THREE.Box3().setFromObject(mount) };
};
const readAll = (mounts) => {
  const mass = new DrawnMass();
  for (let i = 0; i < 1000; i++) mass.step(mounts, 0, 0, 5);
  return mass;
};

test('a tower that is only drawn stops a helicopter, and its flat roof can be landed on', () => {
  const mass = readAll([drawn()]);
  const c = newCraft('heli', 0, 60, 0, 0);
  Object.assign(c, { ground: false, power: 1 });
  let impact = 0;
  for (let i = 0; i < 600; i++) impact = Math.max(impact, stepCraft(c, { ahead: 1, turn: 0, lift: 0 }, 1 / 60, mass.near(c.x, c.z, 60, c.y - 40, c.y + 45, []), flat).impact);
  assert.ok(c.z < 88 - 2.4, `it stays before the wall: z ${c.z}`);
  assert.ok(impact > 20, `and feels it: ${impact}`);
  const roof = newCraft('heli', 0, 112, 100, 0);
  Object.assign(roof, { ground: false, power: 1 });
  for (let i = 0; i < 900 && !roof.ground; i++) stepCraft(roof, { ahead: 0, turn: 0, lift: -1 }, 1 / 60, mass.near(roof.x, roof.z, 60, roof.y - 40, roof.y + 45, []), flat);
  assert.ok(roof.ground && Math.abs(roof.y - 100) < 0.05, `it stands on the roof: ${roof.y}`);
  assert.equal(roof.hurt, 0);
});

test('light, plants, what moves and the far picture stop nobody', () => {
  const beam = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
  for (const t of [drawn({ soft: true }), drawn({ dynamic: true }), drawn({ farBatch: true }), drawn({}, beam)]) assert.equal(readAll([t]).near(0, 100, 60, 0, 200, []).length, 0);
});

test('a district that is put away takes its boxes along', () => {
  const [one, two] = [drawn(), drawn()];
  const mass = readAll([one]);
  assert.ok(mass.near(0, 100, 60, 0, 200, []).length > 50);
  for (let i = 0; i < 1000; i++) mass.step([two], 0, 0, 5);
  const boxes = mass.near(0, 100, 60, 0, 200, []);
  assert.equal(new Set(boxes.map((s) => `${s.minX},${s.minY},${s.minZ}`)).size, boxes.length, 'one tower, not two');
});

// ---- the tour with a pilot (heliTourPath.ts)
test('the helicopter tour starts and ends on its pad, never jumps, leans no harder than its guests like, and stays over the tall towers it passes', () => {
  const p = newTourPose();
  const pad = { ...tourAt(-1, p) };
  const last = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
  let [low, far] = [Infinity, 0];
  const said = new Set();
  for (let s = 0; s <= TOUR_S; s += 0.1) {
    tourAt(s, p);
    const step = Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z);
    assert.ok(step < 6.2, `${s.toFixed(1)} s: ${step.toFixed(1)} m in a tenth of a second`);
    const turn = Math.abs(Math.atan2(Math.sin(p.yaw - last.yaw), Math.cos(p.yaw - last.yaw)));
    assert.ok(turn < 0.09, `${s.toFixed(1)} s: turned ${turn.toFixed(2)}`);
    assert.ok(Math.abs(p.roll) < 0.62 && Math.abs(p.pitch) < 0.3, `${s.toFixed(1)} s: roll ${p.roll.toFixed(2)}, pitch ${p.pitch.toFixed(2)}`);
    Object.assign(last, { x: p.x, y: p.y, z: p.z, yaw: p.yaw });
    if (p.phase === 'tour' && p.z < 3000 && p.z > -7000) low = Math.min(low, p.y);
    far = Math.max(far, Math.hypot(p.x - pad.x, p.z - pad.z));
    if (p.says) said.add(p.says);
    // the Strat, 350 m of it, at its foot (1612, -3634)
    assert.ok(Math.hypot(p.x - 1612, p.z + 3634) > 120, 'round the Strat, not through it');
  }
  tourAt(TOUR_S, p);
  assert.ok(Math.hypot(p.x - pad.x, p.y - pad.y, p.z - pad.z) < 0.05 && p.phase === 'over', 'home again');
  assert.ok(low > 90 && far > 9000, `lowest ${low}, farthest ${far}`);
  assert.ok(said.size > 15, `the pilot talks: ${said.size}`);
});

test('on the ground a plane does not run into what stands before it: it stops short, swings round, and is off', () => {
  const wall = { minX: -60, maxX: 60, minZ: 45, maxZ: 60, minY: 0, topY: 15 };
  for (const [kind, nose] of [['jet', 9.9], ['liner', 19.1]]) {
    const c = newCraft(kind, 0, 0, 0, 0);
    const on = fly(c, { ahead: 1 }, 9, [wall]);
    assert.equal(c.hurt + on.impact, 0, `the ${kind} touched it`);
    const gap = 45 - c.z - nose;
    assert.ok(gap > 1.5 && gap < 6 && Math.abs(c.speed) < 0.3, `the ${kind} stands ${gap.toFixed(1)} m short`);
    const told = (more) => {
      const d = { ...c, way: null, pass: new Set() };
      stepCraft(d, { ...NONE, ahead: 1 }, DT, [wall, ...more], flat);
      return d.way;
    };
    assert.ok(['A', 'D'].includes(told([])), 'and he is told what to do');
    const box = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ, minY: 0, topY: 15 });
    const [left, right] = [box(23, 30, -60, 45), box(-30, -23, -60, 45)];
    assert.deepEqual([told([left]), told([right]), told([left, right])], ['D', 'A', 'S'], 'the side that is free');
    // he does what he is told: round on the spot, and away
    for (let t = 0; t < 40 && c.speed < 31; t += DT) stepCraft(c, { ahead: c.way === 'S' ? -1 : 1, turn: c.way === 'A' ? 1 : c.way === 'D' ? -1 : 0, lift: 0 }, DT, [wall], flat);
    assert.ok(c.hurt === 0 && c.speed > 30, `the ${kind} is away (${c.speed.toFixed(0)} m/s)`);
  }
  // backwards the same
  const b = newCraft('jet', 0, 0, 80, 0);
  fly(b, { ahead: -1 }, 9, [wall]);
  assert.ok(b.hurt === 0 && b.z < 80 && b.z - 8.5 > 60, 'nor behind it');
  // but whoever comes at a wall at speed means it
  const r = newCraft('jet', 0, 0, -300, 0);
  assert.ok(fly(r, { ahead: 1 }, 20, [wall]).crashed, 'at speed it is his own doing');
});
