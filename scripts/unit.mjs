// Unit tests for the pure modules (no three.js, no DOM): node scripts/unit.mjs
// Node strips the types as it imports the .ts files, so a module under test must use plain syntax (no enums, no parameter properties)
// and import nothing that needs the browser. The Game check runs this in shard 1 (scripts/check.mjs), `bun run unit` runs it by hand.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as G from '../src/driveGovernor.ts';
import * as M from '../src/driveModel.ts';
import * as CD from '../src/carDent.ts';
import * as TS from '../src/turnSignal.ts';
import * as S from '../src/saveMigrate.ts';
import * as T from '../src/travel.ts';
import * as LL from '../src/layoutLabel.ts';
import * as P from '../src/padRead.ts';
import * as D from '../src/missionDefs.ts';
import { moveCat } from '../src/catPhysics.ts';
import * as U from '../src/world/usable.ts';
import * as SL from '../src/world/sphereSiteLayout.ts';
import * as SE from '../src/world/seats.ts';
import * as FLOW from '../src/world/stripFlow.ts';
import * as KIT from '../src/world/carKit.ts';
import * as KSPEC from '../src/world/carKitSpecs.ts';
import * as CG from '../src/world/carveGrid.ts';
import { plainColour } from '../src/world/foldable.ts';

let passed = 0;
const failed = [];
function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    failed.push(`${name}: ${e.message.split('\n')[0]}`);
  }
}
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what ?? ''} ${a} is not within ${tol} of ${b}`);

const STRIP = 4.4 * T.METERS_PER_MILE; // Welcome sign to the STRAT: 7,081 m

// ---------------------------------------------------------------- crash dents
test('a hit from the front crumples the nose inward and leaves the tail alone', () => {
  // a grid of body points, 4.5 m long and 1.9 wide, 0.2 to 1.3 m high
  const pts = [];
  for (let z = -2.2; z <= 2.2; z += 0.25) for (let x = -0.95; x <= 0.95; x += 0.3) for (let y = 0.3; y <= 1.3; y += 0.2) pts.push(x, y, z);
  const pos = new Float32Array(pts);
  const before = Float32Array.from(pos);
  const hit = CD.hitFromImpulse(0, -20, 0, 2.2, 0.95, 28); // heading +z, slammed backward: the front took it
  near(hit.z, 2.2, 1e-6, 'contact z');
  near(hit.dz, -1, 1e-6, 'push z');
  assert.equal(hit.s, 1);
  const moved = new Uint8Array(pos.length / 3);
  const n = CD.crumple(pos, null, hit, moved);
  assert.ok(n > 20, `${n} moved`);
  let tail = 0;
  for (let i = 0; i < moved.length; i++) {
    if (pos[i * 3 + 2] < 0 && moved[i]) tail++;
    if (moved[i] && before[i * 3 + 2] > 1.5) assert.ok(pos[i * 3 + 2] < before[i * 3 + 2] + 1e-6, 'nose vertices move back, not forward');
  }
  assert.equal(tail, 0, 'the tail did not move');
});
test('a rear-end shove dents the back, a side hit dents the side', () => {
  const back = CD.hitFromImpulse(0, 15, 0, 2.2, 0.95, 20); // pushed forward: struck from behind
  near(back.z, -2.2, 1e-6, 'rear contact');
  // heading +x (sin h = 1): the car's left is world -z, so a push toward +z shoves it to its right and the other thing was on its left flank (+x)
  const side = CD.hitFromImpulse(0, 12, Math.PI / 2, 2.2, 0.95, 15);
  near(side.x, 0.95, 1e-6, 'contact on the left flank');
  near(side.dx, -1, 1e-6, 'pushed to the right');
});
test('the same hit twice dents deeper, the same position moves the same way', () => {
  const mk = () => new Float32Array([0, 0.7, 2, 0.4, 0.7, 2.1, -0.4, 0.8, 1.9]);
  const hit = CD.hitFromImpulse(0, -20, 0, 2.2, 0.95, 28);
  const one = mk();
  CD.crumple(one, null, hit);
  const two = mk();
  CD.crumple(two, null, hit);
  CD.crumple(two, null, hit);
  for (let i = 0; i < 3; i++) assert.ok(two[i * 3 + 2] < one[i * 3 + 2] - 0.01, 'second hit pushes further');
  const again = mk();
  CD.crumple(again, null, hit);
  assert.deepEqual(Array.from(again), Array.from(one));
});
test('paint scuffs dark, glass goes milky, and nothing outside the dent is recoloured', () => {
  const pos = new Float32Array([0, 0.8, 2.1, 0, 0.8, 2.15, 0, 0.8, -2, 0.1, 0.8, 2.1, 0.12, 0.8, 2.12]);
  const col = new Float32Array([0.8, 0.1, 0.1, 0.0103, 0.0168, 0.0296, 0.8, 0.1, 0.1, 0.012, 0.02, 0.04, 0.012, 0.02, 0.04]);
  const hit = CD.hitFromImpulse(0, -20, 0, 2.2, 0.95, 28);
  CD.crumple(pos, col, hit);
  assert.ok(col[0] < 0.8 || col[1] < 0.1, 'paint changed');
  assert.ok(col[3] > 0.05 && col[5] > 0.05, 'glass whitened');
  assert.deepEqual(Array.from(col.slice(6, 9)), [0.8, 0.1, 0.1].map((v) => Math.fround(v)));
  assert.ok(col[10] < 0.1 && col[13] < 0.1, 'a dark navy paint is not whitened like glass');
});
test('a dead-on tie (no push) falls back to a frontal hit', () => {
  const h = CD.hitFromImpulse(0, 0, 0.7, 2.2, 0.95, 10);
  assert.ok(Math.abs(Math.hypot(h.dx, h.dz) - 1) < 1e-6);
});

// ---------------------------------------------------------------- on foot
test('walking and sprinting the Strip end to end', () => {
  near(T.walkSeconds(STRIP) / 60, 22.7, 0.05, 'walk minutes');
  near(T.sprintSeconds(STRIP) / 60, 13.1, 0.05, 'sprint minutes');
});

// ---------------------------------------------------------------- rideshare acts
test('a short ride is real time all the way', () => {
  const a = T.rideActs(0.3 * T.METERS_PER_MILE);
  assert.equal(a.mode, 'real');
  assert.equal(a.lapseSec, 0);
  near(a.totalSec, 31, 0.5);
  assert.equal(T.rideActs(0).totalSec, 0);
  assert.equal(T.rideActs(-5).totalSec, 0);
});
test('the card starts at 0.44 mi (712 m)', () => {
  assert.equal(T.rideActs(711).mode, 'real');
  const a = T.rideActs(712);
  assert.equal(a.mode, 'lapse');
  near(a.lapseSec, 5.77, 0.02);
  near(a.lapseMeters, 400, 0.01);
});
test('the whole Strip is 12 s + 20 s card + 8 s', () => {
  const a = T.rideActs(STRIP);
  assert.equal(a.mode, 'lapse');
  assert.equal(a.pullOutSec, 12);
  assert.equal(a.lapseSec, 20);
  assert.equal(a.arrivalSec, 8);
  assert.equal(a.totalSec, 40);
});
test('one mile and the first mission leg', () => {
  near(T.rideActs(T.METERS_PER_MILE).lapseSec, 8, 0.001);
  near(T.rideActs(T.METERS_PER_MILE).totalSec, 28, 0.001);
  near(T.rideActs(2.15 * T.METERS_PER_MILE).lapseSec, 12.6, 0.001);
});
test('the card grows with the trip and never leaves 5 to 20 s', () => {
  let last = 0;
  for (let m = 712; m < 40000; m += 250) {
    const s = T.rideActs(m).lapseSec;
    assert.ok(s >= 5 && s <= 20, `${m} m gave ${s}`);
    assert.ok(s >= last, 'not monotone');
    last = s;
  }
});

// ---------------------------------------------------------------- money and time limits
test('an Uber costs what the same trip cost on the compressed map', () => {
  assert.equal(T.uberFare(STRIP), 23.25);
  assert.equal(T.uberFare(T.METERS_PER_MILE), 7.75);
  assert.equal(T.uberFare(0.5 * T.METERS_PER_MILE), 5.5);
  assert.equal(T.uberFare(0), 3.25);
  assert.equal(T.uberFare(-10), 3.25);
});
test('fares are whole quarters', () => {
  for (let m = 0; m < 9000; m += 137) assert.equal((T.uberFare(m) * 4) % 1, 0);
});
test('Grand Theft Uber gets 118 s for its 1,480 m drive', () => {
  assert.equal(T.driveTimeLimit(1480), 118);
  assert.equal(T.driveTimeLimit(0), 25);
});

// ---------------------------------------------------------------- the Deuce
const deuce = new T.LoopTimetable(T.evenStops(12, STRIP), T.DEUCE_LOOP);
test('the Deuce takes 11.1 min end to end and a bus comes every 2.9 min', () => {
  near(deuce.oneWaySec / 60, 11.1, 0.05);
  near(deuce.periodSec / 60, 23.2, 0.05);
  near(deuce.headwaySec / 60, 2.9, 0.05);
});
test('no Deuce stop waits longer than the headway, and every stop is served both ways', () => {
  for (let i = 0; i < 12; i++) {
    for (const dir of [1, -1]) {
      let max = 0;
      let sum = 0;
      let n = 0;
      for (let t = 0; t < deuce.periodSec; t += 1.7) {
        const w = deuce.nextArrival(i, dir, t);
        assert.ok(Number.isFinite(w), `stop ${i} dir ${dir} is never served`);
        max = Math.max(max, w);
        sum += w;
        n++;
      }
      assert.ok(max <= deuce.headwaySec + 0.001, `stop ${i} dir ${dir} waits ${max} s`);
      if (i > 0 && i < 11) near(sum / n, (deuce.headwaySec - 10) ** 2 / (2 * deuce.headwaySec), 4, `mean wait at stop ${i}`);
    }
  }
});
test('a vehicle is boardable (wait 0) while it dwells at a stop', () => {
  let seen = 0;
  for (let v = 0; v < 8; v++) {
    for (let t = 0; t < deuce.periodSec; t += 3) {
      const s = deuce.stateAt(v, t);
      if (s.dwelling) {
        assert.equal(deuce.nextArrival(s.stopIndex, s.dir, t), 0);
        seen++;
      }
    }
  }
  assert.ok(seen > 100, `only ${seen} dwell samples`);
});
test('buses never jump: position moves at most cruise speed, and covers the whole line', () => {
  for (let v = 0; v < 8; v++) {
    let prev = deuce.stateAt(v, 0).s;
    let lo = Infinity;
    let hi = -Infinity;
    for (let t = 0.5; t < deuce.periodSec * 1.5; t += 0.5) {
      const s = deuce.stateAt(v, t).s;
      assert.ok(Math.abs(s - prev) <= T.DEUCE_LOOP.cruise * 0.5 + 1e-6, `bus ${v} jumped ${Math.abs(s - prev)} m at ${t}`);
      prev = s;
      lo = Math.min(lo, s);
      hi = Math.max(hi, s);
    }
    near(lo, 0, 1);
    near(hi, STRIP, 1);
  }
});
test('buses are spread evenly round the loop', () => {
  const phases = [];
  for (let v = 0; v < 8; v++) {
    const s = deuce.stateAt(v, 0);
    phases.push(s.dir === 1 ? s.s : 2 * STRIP - s.s);
  }
  assert.equal(new Set(phases.map((p) => Math.round(p))).size, 8);
});
test('time may start anywhere, even before zero', () => {
  const a = deuce.stateAt(3, 1000);
  const b = deuce.stateAt(3, 1000 + deuce.periodSec * 7);
  near(a.s, b.s, 1e-6);
  const c = deuce.stateAt(3, -50);
  assert.ok(c.s >= 0 && c.s <= STRIP);
});

// ---------------------------------------------------------------- the monorail
const mono = new T.LoopTimetable(T.evenStops(7, 3.9 * T.METERS_PER_MILE), T.MONORAIL_LOOP);
test('the monorail takes 5.6 min end to end and a train comes every 3.9 min', () => {
  near(mono.oneWaySec / 60, 5.6, 0.05);
  near(mono.headwaySec / 60, 3.9, 0.05);
});
test('both ends of the monorail serve both directions', () => {
  for (const [i, dir] of [[0, 1], [0, -1], [6, 1], [6, -1], [3, 1], [3, -1]]) {
    let max = 0;
    for (let t = 0; t < mono.periodSec; t += 1.3) max = Math.max(max, mono.nextArrival(i, dir, t));
    assert.ok(Number.isFinite(max) && max <= mono.headwaySec + 0.001, `stop ${i} dir ${dir} waits ${max}`);
  }
});

// ---------------------------------------------------------------- bad input
test('a line needs ascending stops', () => {
  assert.throws(() => new T.LoopTimetable([0], T.DEUCE_LOOP));
  assert.throws(() => new T.LoopTimetable([0, 500, 400], T.DEUCE_LOOP));
  assert.throws(() => new T.LoopTimetable([0, 0], T.DEUCE_LOOP));
});
test('a stop that does not exist is never served', () => {
  assert.equal(deuce.nextArrival(99, 1, 0), Infinity);
});

// ================================================================ save migration (src/saveMigrate.ts)
// The table here is a fixture (round numbers, three Strip anchors, two zones, two doors), not the real one: the real one is baked at the flip.
const TABLE = {
  welcome: { x: 0, y: 0.3, z: 4010, yaw: Math.PI },
  across: { keep: 19, factor: 4.5 },
  corridor: { halfWidth: 700, pad: 60 },
  spine: [
    { name: 'the Welcome sign', cz: 900, x: 0, z: 4000, tx: 0, tz: -1 },
    { name: 'Flamingo Rd', cz: 0, x: 0, z: 2000, tx: 0, tz: -1 },
    { name: 'Sahara Ave', cz: -900, x: 600, z: -2000, tx: Math.sin(0.5), tz: -Math.cos(0.5) },
  ],
  zones: [
    { name: 'the Bellagio Fountains', from: [-100, 0, 100, 200], to: [1000, 1000, 1400, 1800], dyaw: 0.4 },
    { name: 'the fountain basin', from: [-20, 60, 20, 100], to: [1190, 1300, 1210, 1380], dyaw: 0.4 },
  ],
  doors: [
    { name: 'the Bellagio casino', from: [-50, -300, 50, -200], y: [-1, 12], out: [2000, 0.3, 2050], yaw: 1 },
    { name: 'the Sphere', from: [140, -400, 260, -300], y: [-6, 60], out: [-500, 0.3, -900], yaw: -2 },
  ],
};
const at = (x, y, z, yaw = 0) => S.mapPosition(TABLE, [x, y, z], yaw);

test('a save says which map it is on, and the position bound follows', () => {
  assert.equal(S.readWorld(undefined), 1);
  assert.equal(S.readWorld(1), 1);
  assert.equal(S.readWorld(2), 2);
  assert.equal(S.readWorld(3), 2);
  assert.equal(S.readWorld('2'), 1);
  assert.equal(S.readWorld(NaN), 1);
  assert.equal(S.positionLimit(1), 1500);
  assert.equal(S.positionLimit(2), 120000);
});
test('migratedFrom is read back only when it is whole', () => {
  const ok = { position: [10, 0.3, -20], yaw: 1, at: 5 };
  assert.deepEqual(S.readMigratedFrom(ok), ok);
  assert.equal(S.readMigratedFrom(null), undefined);
  assert.equal(S.readMigratedFrom({ ...ok, position: [10, 0.3] }), undefined);
  assert.equal(S.readMigratedFrom({ ...ok, position: [1e6, 0.3, 0] }), undefined);
  assert.equal(S.readMigratedFrom({ ...ok, yaw: NaN }), undefined);
  assert.equal(S.readMigratedFrom({ ...ok, at: -1 }), undefined);
});
test('the fixture table is sound, and a bad one is named', () => {
  assert.deepEqual(S.checkAnchors(TABLE), []);
  const bad = (edit) => {
    const t = structuredClone(TABLE);
    edit(t);
    return S.checkAnchors(t);
  };
  assert.ok(bad((t) => (t.spine.length = 1)).some((m) => /two anchors/.test(m)));
  assert.ok(bad((t) => (t.spine[1].cz = 1000)).some((m) => /does not fall/.test(m)));
  assert.ok(bad((t) => (t.spine[0].tx = 2)).some((m) => /unit vector/.test(m)));
  assert.ok(bad((t) => (t.zones[0].from = [5, 0, 1, 10])).some((m) => /bad rectangle/.test(m)));
  assert.ok(bad((t) => (t.doors[0].out = [1, 2])).some((m) => /bad volume/.test(m)));
  assert.ok(bad((t) => (t.across.factor = 0)).some((m) => /across/.test(m)));
  assert.ok(bad((t) => (t.welcome.x = NaN)).some((m) => /welcome/.test(m)));
});

test('inside a walk-in he stands outside its door, whatever else is there', () => {
  const p = at(10, 0.3, -250, 2);
  assert.deepEqual([p.how, p.name, p.x, p.y, p.z], ['door', 'the Bellagio casino', 2000, 0.3, 2050]);
  near(p.yaw, 1, 1e-9);
  assert.equal(at(200, 20, -350).name, 'the Sphere');
  near(at(200, 20, -350).yaw, -2, 1e-9);
});
test('on a roof above a walk-in he is on the street instead (roofs are re-laid)', () => {
  const p = at(10, 20, -250);
  assert.equal(p.how, 'spine');
  assert.equal(p.y, 0.3);
});
test('in a zone he keeps his place in it, and the smallest zone wins', () => {
  const a = at(0, 0.3, 150, 0);
  assert.deepEqual([a.how, a.name, a.x, a.z], ['zone', 'the Bellagio Fountains', 1200, 1600]);
  near(a.yaw, 0.4, 1e-9);
  const b = at(0, 0.3, 80);
  assert.deepEqual([b.how, b.name, b.x, b.z], ['zone', 'the fountain basin', 1200, 1340]);
  const edge = at(100, 0.3, 200);
  assert.deepEqual([edge.x, edge.z], [1400, 1800]);
  assert.equal(at(0, 9, 150).y, 0.3);
  assert.equal(at(0, 0.8, 150).y, 0.8);
});
test('the heading turns with the zone and stays in (-pi, pi]', () => {
  near(at(0, 0.3, 150, 3).yaw, 3.4 - 2 * Math.PI, 1e-9);
  near(at(0, 0.3, 150, -3).yaw, -2.6, 1e-9);
  near(at(0, 0.3, 150, Math.PI).yaw, Math.PI + 0.4 - 2 * Math.PI, 1e-9);
});
test('on the Strip he is placed between the two anchors that hold his z', () => {
  const m = at(0, 0.3, 450, 1);
  assert.deepEqual([m.how, m.x, m.z], ['spine', 0, 3000]);
  near(m.yaw, 1, 1e-9);
  assert.equal(at(0, 0.3, 500).name, 'the Welcome sign');
  assert.equal(at(0, 0.3, 400).name, 'Flamingo Rd');
  const s = at(0, 0.3, -450, 0);
  near(s.x, 300, 1e-9);
  near(s.z, 0, 1e-9);
  near(s.yaw, -0.25, 1e-9);
  assert.equal(at(0, 0.3, -400).name, 'Flamingo Rd');
  assert.equal(at(0, 0.3, -500).name, 'Sahara Ave');
});
test('across the Boulevard the old squeeze is undone (the first 19 m kept, the rest 4.5 times)', () => {
  assert.equal(at(10, 0.3, 450).x, 10);
  assert.equal(at(-19, 0.3, 450).x, -19);
  assert.equal(at(119, 0.3, 450).x, 469);
  assert.equal(at(-119, 0.3, 450).x, -469);
  assert.equal(at(119, 0.3, 450).z, 3000);
  const t = at(19, 0.3, -450);
  near(t.x, 300 + Math.cos(0.25) * 19, 1e-9);
  near(t.z, Math.sin(0.25) * 19, 1e-9);
});
test('the default spawn lands at the real Welcome sign', () => {
  const p = at(1.5, 0.3, 919.6, Math.PI);
  assert.deepEqual([p.how, p.x, p.z, p.name], ['spine', 1.5, 4000, 'the Welcome sign']);
  near(p.yaw, Math.PI, 1e-9);
});
test('the Strip corridor has edges, and outside them he is at the Welcome sign', () => {
  assert.equal(at(0, 0.3, 960).how, 'spine');
  assert.equal(at(0, 0.3, 961).how, 'welcome');
  assert.equal(at(0, 0.3, -960).how, 'spine');
  assert.equal(at(0, 0.3, -961).how, 'welcome');
  assert.equal(at(700, 0.3, 0).how, 'spine');
  assert.equal(at(701, 0.3, 0).how, 'welcome');
  const w = at(701, 0.3, 0, 1);
  assert.deepEqual([w.x, w.y, w.z, w.name], [0, 0.3, 4010, 'the Welcome sign']);
  near(w.yaw, Math.PI, 1e-9);
});
test('nonsense puts him at the Welcome sign instead of throwing', () => {
  for (const pos of [[], [NaN, 0, 0], [0, 0, Infinity], [1e9, 0, 0], [0, 0, -1500], [0, 'a', 0], undefined, null]) {
    const p = S.mapPosition(TABLE, pos ?? [], 0);
    assert.equal(p.how, 'welcome', JSON.stringify(pos));
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.yaw));
  }
  assert.equal(S.mapPosition(TABLE, [0, 0.3, 450], NaN).how, 'spine');
  near(S.mapPosition(TABLE, [0, 0.3, 450], NaN).yaw, Math.PI, 1e-9);
});

// ---- the golden saves: eleven kinds of save the old map could hold
const fullSave = (over = {}) => ({
  version: 1,
  cash: 12345,
  cigStash: 7,
  cigBurn: 80,
  isLit: false,
  deviceMode: 'vape',
  hasVapeMod: true,
  vapeJuice: 33,
  vapeFlavor: 'Blue Razz',
  vip: true,
  cosmetics: { owned: ['aviators', 'fedora'], equipped: ['aviators'] },
  goalsDone: ['first-cig', 'first-dollar'],
  upgrades: ['lighter'],
  collectibles: ['ace'],
  timePreset: 'sunset',
  position: [1.5, 0.3, 919.6],
  yaw: 3.14,
  perks: ['steady-hands'],
  legend: { smoke: 3 },
  legendBase: { smoke: 100 },
  legacy: 2,
  mission: null,
  savedAt: 1700000000000,
  stats: { cigsSmoked: 400, zonesVisited: ['Bellagio', 'The Sphere'], missionsDone: ['welcome'], seatsTaken: 5, seatsVisited: ['10,20', '11,21', '12,22'], degenSpent: 2 },
  ...over,
});
const GOLDEN = {
  'a new game': fullSave({ cash: 0, goalsDone: [], position: [1.5, 0.3, 919.6], stats: { cigsSmoked: 0, zonesVisited: [], missionsDone: [], seatsTaken: 0, seatsVisited: [], degenSpent: 0 } }),
  'at the Welcome sign': fullSave(),
  'on a mid-Strip sidewalk': fullSave({ position: [15.3, 0.3, -150], yaw: -1.2 }),
  'at the Bellagio Fountains': fullSave({ position: [-15, 0.3, 40], yaw: 0.7 }),
  'inside a casino': fullSave({ position: [0, 0.3, -250], yaw: 2 }),
  'inside the Sphere': fullSave({ position: [200, 20, -350] }),
  'on a rooftop': fullSave({ position: [10, 20, -250] }),
  'in a mission': fullSave({ position: [300, 0.3, 700], mission: { id: 'first-hustle', step: 1, progress: 0.4 } }),
  'a maxed-out Legend': fullSave({
    cash: 1e12,
    legend: { smoke: 999, cash: 999, seats: 999 },
    legendBase: { smoke: 1e12 },
    legacy: 99,
    goalsDone: Array.from({ length: 400 }, (_, i) => `goal-${i}`),
    stats: { cigsSmoked: 1e12, zonesVisited: Array.from({ length: 60 }, (_, i) => `zone-${i}`), missionsDone: ['welcome', 'first-hustle'], seatsTaken: 4000, seatsVisited: Array.from({ length: 400 }, (_, i) => `${i},${i}`), degenSpent: 1e6 },
  }),
  'with an out-of-range position': fullSave({ position: [1e9, 0, -1e9], yaw: 1e6 }),
  'with nothing in it': {},
};
const deepFreeze = (o) => {
  if (o && typeof o === 'object') for (const v of Object.values(o)) deepFreeze(v);
  return Object.freeze(o);
};
const NOT_COPIED = new Set(['position', 'yaw', 'stats', 'mission', 'world', 'migratedFrom']);
for (const [name, save] of Object.entries(GOLDEN)) {
  test(`golden save, ${name}: everything but the place carries over, the place is real and walkable-ish, and it is idempotent`, () => {
    const input = deepFreeze(structuredClone(save));
    const { save: out, placed } = S.migrateToReal(input, TABLE, { now: 99 });
    assert.ok(out && placed, 'a legacy save never comes back empty');
    assert.equal(out.world, 2);
    assert.ok(out.position.length === 3 && out.position.every(Number.isFinite), 'position finite');
    assert.ok(Math.abs(out.position[0]) < 120000 && Math.abs(out.position[2]) < 120000, 'inside the real bound');
    assert.ok(Number.isFinite(out.yaw) && out.yaw > -Math.PI - 1e-12 && out.yaw <= Math.PI + 1e-12, 'heading in range');
    for (const k of Object.keys(save)) if (!NOT_COPIED.has(k)) assert.equal(JSON.stringify(out[k]), JSON.stringify(save[k]), `${k} carried over`);
    for (const k of Object.keys(save.stats ?? {})) if (k !== 'seatsVisited') assert.equal(JSON.stringify(out.stats[k]), JSON.stringify(save.stats[k]), `stats.${k} carried over`);
    assert.equal(out.stats.seatsVisited.length, Math.min(399, save.stats?.seatsVisited?.length ?? 0), 'seat count carried over');
    assert.ok(out.stats.seatsVisited.every((s, i) => s === `legacy:${i + 1}`));
    if (Array.isArray(save.position) && Math.abs(save.position[0]) < 1500 && Math.abs(save.position[2]) < 1500) {
      assert.deepEqual(out.migratedFrom, { position: save.position, yaw: save.yaw, at: 99 }, 'where he was is kept');
      assert.deepEqual(S.readMigratedFrom(JSON.parse(JSON.stringify(out.migratedFrom))), out.migratedFrom, 'and read back whole');
    }
    const twice = S.migrateToReal(out, TABLE, { now: 100 });
    assert.equal(twice.save, out);
    assert.equal(twice.placed, null);
    assert.equal(JSON.stringify(JSON.parse(JSON.stringify(out))), JSON.stringify(out), 'plain JSON');
  });
}
test('the golden saves land where their place is', () => {
  const where = (name) => S.migrateToReal(GOLDEN[name], TABLE).placed;
  assert.equal(where('a new game').how, 'spine');
  assert.equal(where('inside a casino').how, 'door');
  assert.equal(where('inside the Sphere').name, 'the Sphere');
  assert.equal(where('on a rooftop').how, 'spine');
  assert.equal(where('at the Bellagio Fountains').name, 'the Bellagio Fountains');
  assert.equal(where('with an out-of-range position').how, 'welcome');
  assert.equal(where('with nothing in it').how, 'welcome');
});
test('a mission survives only if it is still there and its step is still in it', () => {
  const m = (id, step) => fullSave({ mission: { id, step, progress: 0.4 } });
  const steps = { 'first-hustle': 3 };
  const out = (save, opts) => S.migrateToReal(save, TABLE, opts).save.mission;
  assert.deepEqual(out(m('first-hustle', 1), { missionSteps: steps }), { id: 'first-hustle', step: 1, progress: 0.4 });
  assert.deepEqual(out(m('first-hustle', 2), { missionSteps: steps }), { id: 'first-hustle', step: 2, progress: 0.4 });
  assert.equal(out(m('first-hustle', 3), { missionSteps: steps }), null);
  assert.equal(out(m('retired-mission', 0), { missionSteps: steps }), null);
  assert.equal(out(m('constructor', 0), { missionSteps: steps }), null);
  assert.equal(out(m('toString', 0), { missionSteps: steps }), null);
  assert.deepEqual(out(m('retired-mission', 0), {}), { id: 'retired-mission', step: 0, progress: 0.4 });
  assert.equal(out(fullSave(), { missionSteps: steps }), null);
});
test('old seats become tokens that still count', () => {
  assert.deepEqual(S.legacySeatTokens(0), []);
  assert.deepEqual(S.legacySeatTokens(3), ['legacy:1', 'legacy:2', 'legacy:3']);
  assert.equal(S.legacySeatTokens(400).length, 399);
  assert.equal(S.legacySeatTokens(1e9).length, 399);
  assert.deepEqual(S.legacySeatTokens(NaN), []);
  assert.deepEqual(S.legacySeatTokens(-5), []);
  assert.equal(new Set(S.legacySeatTokens(399)).size, 399);
});
test('a save already on the real map is left exactly as it is', () => {
  const real = fullSave({ world: 2, position: [123456, 0.3, -98765] });
  const r = S.migrateToReal(real, TABLE);
  assert.equal(r.save, real);
  assert.equal(r.placed, null);
  assert.equal(S.migrateToReal({ ...real, world: 5 }, TABLE).placed, null);
});
test('2,000 random places on the old map all land on the real one', () => {
  let s = 12345;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const seen = { door: 0, zone: 0, spine: 0, welcome: 0 };
  for (let i = 0; i < 2000; i++) {
    const p = [(rnd() * 2 - 1) * 1499, -3 + rnd() * 43, (rnd() * 2 - 1) * 1499];
    const placed = S.mapPosition(TABLE, p, (rnd() - 0.5) * 20);
    seen[placed.how]++;
    assert.ok(Number.isFinite(placed.x) && Number.isFinite(placed.y) && Number.isFinite(placed.z) && Number.isFinite(placed.yaw), JSON.stringify(p));
    assert.ok(Math.abs(placed.x) < 5000 && Math.abs(placed.z) < 5000, `${JSON.stringify(p)} went to ${placed.x}, ${placed.z}`);
    assert.ok(placed.yaw > -Math.PI - 1e-12 && placed.yaw <= Math.PI + 1e-12);
    if (placed.how === 'zone') {
      const z = TABLE.zones.find((q) => q.name === placed.name);
      assert.ok(placed.x >= z.to[0] && placed.x <= z.to[2] && placed.z >= z.to[1] && placed.z <= z.to[3], 'inside its real zone');
    }
  }
  assert.ok(seen.zone > 0 && seen.spine > 100 && seen.welcome > 100, JSON.stringify(seen));
});

// ---------------------------------------------------------------- reading a controller (src/padRead.ts)
// A pad that does not report the standard layout puts its D-pad on a hat (axis 9) or on axes 6 and 7; the sticks and triggers are analog.
const fakePad = (over = {}) => ({ mapping: 'standard', buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0], ...over });
const buttons = (n, on = []) => Array.from({ length: n }, (_, i) => ({ pressed: on.includes(i), value: on.includes(i) ? 1 : 0 }));
const HAT = (n) => -1 + (2 * n) / 7; // the eight positions of a hat on one axis: 0 up, then clockwise
const dirString = (d) => ['up', 'down', 'left', 'right'].filter((k) => d[k]).join('+') || 'none';
test('a hat switch on one axis reads all eight positions, and rests at none', () => {
  const want = ['up', 'up+right', 'right', 'down+right', 'down', 'down+left', 'left', 'up+left'];
  const names = [['up'], ['up', 'right'], ['right'], ['down', 'right'], ['down'], ['down', 'left'], ['left'], ['up', 'left']];
  want.forEach((w, n) => {
    const d = P.hatDirs(HAT(n));
    assert.deepEqual(['up', 'down', 'left', 'right'].filter((k) => d[k]).sort(), [...names[n]].sort(), `position ${n} (${w}) read as ${dirString(d)}`);
  });
  for (const rest of [1.2857, 3.2857, 1.1, NaN, -1.5, 0.5 * 0 + 0]) assert.equal(dirString(P.hatDirs(rest)), 'none', `${rest} is a hat at rest`);
});
test('two axes (6 and 7) read as a D-pad, with a dead zone', () => {
  assert.equal(dirString(P.axisDirs(-1, 0)), 'left');
  assert.equal(dirString(P.axisDirs(1, -1)), 'up+right');
  assert.equal(dirString(P.axisDirs(0.3, -0.3)), 'none');
});
test('a standard pad is read as it is: the buttons it says, nothing from the axes', () => {
  const p = fakePad({ buttons: buttons(17, [0, 12]), axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, HAT(4)] });
  const pr = P.padPressed(p);
  assert.equal(pr.length, 17);
  assert.deepEqual([pr[0], pr[12], pr[13], pr[15]], [true, true, false, false], 'the hat axis of a standard pad is not a D-pad');
});
test('a pad with no D-pad buttons gets one from its hat or its axes', () => {
  const hat = P.padPressed(fakePad({ mapping: '', buttons: buttons(12, [1]), axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, HAT(2)] }));
  assert.equal(hat.length, 16);
  assert.deepEqual([hat[1], hat[P.PAD_RIGHT], hat[P.PAD_UP], hat[P.PAD_LEFT]], [true, true, false, false], 'hat at right');
  const rest = P.padPressed(fakePad({ mapping: '', buttons: buttons(12), axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 3.2857] }));
  assert.ok(rest.every((b) => !b), 'a hat at rest presses nothing');
  const ax = P.padPressed(fakePad({ mapping: '', buttons: buttons(12), axes: [0, 0, 0, 0, 0, 0, 0, 1] }));
  assert.equal(ax[P.PAD_DOWN], true, 'axis 7 pushed down');
  assert.equal(P.padPressed(fakePad({ mapping: '', buttons: buttons(12), axes: [0, 0, 0, 0, 0, 0, 0, 1] }), false)[P.PAD_DOWN], false, 'a pad whose axes 6 and 7 rest at -1 (a trigger or throttle) is not read as a D-pad');
  const real = P.padPressed(fakePad({ mapping: '', buttons: buttons(17, [P.PAD_UP]), axes: [0, 0, 0, 0, 0, 0, 1, 1] }));
  assert.deepEqual([real[P.PAD_UP], real[P.PAD_DOWN], real[P.PAD_RIGHT]], [true, false, false], 'with D-pad buttons of its own it keeps them');
});
test('axes 6 and 7 can be a D-pad only if they rest at zero', () => {
  assert.equal(P.axesRestAtZero(fakePad({ axes: [0, 0, 0, 0, 0, 0, 0, 0] })), true);
  assert.equal(P.axesRestAtZero(fakePad({ axes: [0, 0, 0, 0, 0, 0, -1, -1] })), false);
  assert.equal(P.axesRestAtZero(fakePad({ axes: [0, 0, 0, 0] })), true, 'a pad with fewer axes has nothing to look at');
});
test('the stick for steering: a dead zone, full at the stop, half a push is a gentle turn', () => {
  assert.equal(P.shapeStick(0.08), 0);
  assert.equal(P.shapeStick(-0.08), 0);
  near(P.shapeStick(1), 1, 1e-9, 'full right');
  near(P.shapeStick(-1), -1, 1e-9, 'full left');
  const half = P.shapeStick(0.55);
  assert.ok(half > 0.3 && half < 0.5, `a half push is ${half.toFixed(2)} of the lock`);
  let prev = -1;
  for (let v = 0; v <= 1.0001; v += 0.05) {
    const s = P.shapeStick(v);
    assert.ok(s >= prev - 1e-12, `it never goes back at ${v.toFixed(2)}`);
    prev = s;
  }
  assert.ok(P.shapeStick(0.5, 0.35) < P.shapeStick(0.5), 'a bigger dead zone asks for a bigger push');
});
test('a trigger is its own analog value, or all on when the pad only says pressed', () => {
  assert.equal(P.triggerValue(undefined), 0);
  assert.equal(P.triggerValue({ pressed: false, value: 0.03 }), 0, 'a resting trigger that reads a little');
  assert.equal(P.triggerValue({ pressed: true, value: 1 }), 1);
  assert.equal(P.triggerValue({ pressed: true, value: 0 }), 1, 'a trigger that is only a button');
  near(P.triggerValue({ pressed: false, value: 0.5 }), 0.468, 0.001, 'half a pull');
});
test('gas and brake together: the one against the car wins, and a stopped car goes nowhere', () => {
  assert.equal(P.padPedals(1, 0, 0), 1);
  near(P.padPedals(0, 0.5, 0), -0.5, 1e-9, 'half brake');
  near(P.padPedals(0.7, 0.4, 10), -0.4, 1e-9, 'rolling forward: the brake wins');
  near(P.padPedals(0.7, 0.4, -10), 0.7, 1e-9, 'rolling back: the gas wins');
  assert.equal(P.padPedals(0.7, 0.4, 0), 0, 'stopped: they cancel');
  assert.equal(P.padPedals(0.02, 0, 0), 0.02);
});
test('the car answers half a push with half the wheel: every class turns wider at half, and the wheel goes where it is told', () => {
  for (const name of M.CLASSES) {
    const spec = M.specOf({ spec: name, halfLen: 2.5 });
    const turn = (steer) => {
      const d = new M.Drivetrain();
      d.reset(0, 8);
      let h = d.heading;
      let w = 0;
      for (let i = 0; i < 180; i++) {
        d.step(spec, { throttle: Math.max(-1, Math.min(1, (8 - Math.hypot(d.vx, d.vz)) * 1.5)), steer, handbrake: false }, 1 / 60);
        if (i >= 90) w += Math.abs(Math.atan2(Math.sin(d.heading - h), Math.cos(d.heading - h)));
        h = d.heading;
      }
      return { w, pos: d.steerPos };
    };
    const full = turn(1);
    const half = turn(0.5);
    near(half.pos, 0.5, 1e-6, `${name} wheel at half`);
    assert.ok(half.w > 0.2 * full.w && half.w < 0.8 * full.w, `${name}: half a push turns ${((half.w / full.w) * 100).toFixed(0)} % as fast as full lock`);
  }
});

// ---------------------------------------------------------------- missions as data, and the goal line (6b-4)
test('the missions: ids, order and step counts are pinned (a saved mission is only valid while they hold)', () => {
  assert.deepEqual(
    D.MISSIONS.map((m) => [m.id, m.steps.length]),
    [['welcome', 2], ['first-hustle', 3], ['double-double', 2], ['whataburger-pity', 1], ['table-wars', 1], ['slots-a-fun', 1], ['card-sharp', 1], ['smoke-screen', 2], ['grand-theft-uber', 2], ['high-roller-smoke', 1], ['vape-god', 2], ['the-whale', 2]]
  );
  assert.deepEqual(D.MISSION_STEPS, Object.fromEntries(D.MISSIONS.map((m) => [m.id, m.steps.length])));
});
test('the missions are well formed', () => {
  const ids = new Set(D.MISSIONS.map((m) => m.id));
  assert.equal(ids.size, D.MISSIONS.length, 'unique ids');
  for (const m of D.MISSIONS) {
    assert.ok(m.at.length === 2 && m.at.every(Number.isFinite), `${m.id} offer position`);
    assert.ok(m.reward.cash > 0 && m.reward.points > 0 && m.steps.length > 0, m.id);
    if (m.after) assert.ok(ids.has(m.after) && m.after !== m.id, `${m.id} comes after a real mission`);
    for (const s of m.steps) {
      if (s.target) assert.ok(s.target.length === 3 && s.target.every(Number.isFinite), `${m.id} target`);
      if (s.timeLimit) assert.ok(s.target && s.timeLimit > 0, `${m.id}: a timed step needs somewhere to go`);
      if (s.requireDriving) assert.ok(s.target && s.timeLimit, `${m.id}: a driving step needs a target and a time limit`);
    }
    let a = m;
    for (let hops = 0; a.after; hops++) {
      a = D.MISSIONS.find((x) => x.id === a.after);
      assert.ok(hops < D.MISSIONS.length, `${m.id}: the chain of "after" loops`);
    }
  }
});
test('every mission in the table survives the move at its own last step and is dropped one past the end', () => {
  for (const m of D.MISSIONS) {
    const at = (step) => S.migrateToReal(fullSave({ mission: { id: m.id, step, progress: 0 } }), TABLE, { missionSteps: D.MISSION_STEPS }).save.mission;
    assert.deepEqual(at(m.steps.length - 1), { id: m.id, step: m.steps.length - 1, progress: 0 }, m.id);
    assert.equal(at(m.steps.length), null, m.id);
  }
});
test('legs on the compressed map: one is over half a mile, and it is the first (Welcome sign to the Bellagio fountains)', () => {
  const long = [];
  for (const m of D.MISSIONS) {
    let prev = m.at;
    m.steps.forEach((s, i) => {
      if (!s.target) return;
      const d = Math.hypot(s.target[0] - prev[0], s.target[2] - prev[1]);
      if (d > T.LONG_LEG_METERS) long.push(`${m.id}:${i}`);
      assert.ok(d < 900, `${m.id} step ${i} is ${Math.round(d)} m: a re-lay moved the story`);
      prev = [s.target[0], s.target[2]];
    });
  }
  assert.deepEqual(long, ['welcome:1']);
});
test('the goal line says what it always said on the compressed map', () => {
  const old = (d) => ` • ${Math.round(d)} m`;
  for (let i = 0; i < 1000; i++) {
    const d = (i * 7.31) % 1500;
    assert.equal(T.legLine(d), old(d));
    assert.equal(T.legLine(d, T.LEG_STYLE_COMPRESSED), old(d));
  }
  assert.equal(T.formatDistance(275.4), '275 m');
});
test('distances at real size: feet under 1,000, miles after', () => {
  const f = (m) => T.formatDistance(m, 'imperial');
  assert.equal(f(0), '0 ft');
  assert.equal(f(137), '450 ft');
  assert.equal(f(300), '980 ft');
  assert.equal(f(305), '0.2 mi');
  assert.equal(f(1448), '0.9 mi');
  assert.equal(f(3460), '2.1 mi');
  assert.equal(f(7081), '4.4 mi');
  assert.equal(f(-5), '0 ft');
});
test('durations on the goal line', () => {
  assert.equal(T.formatDuration(0), '0 s');
  assert.equal(T.formatDuration(32.6), '33 s');
  assert.equal(T.formatDuration(89), '89 s');
  assert.equal(T.formatDuration(90), '2 min');
  assert.equal(T.formatDuration(665), '11 min');
});
test('a long leg gets its times, a short one does not', () => {
  const real = { units: 'imperial', etas: true };
  assert.equal(T.legLine(3460, real), ' • 2.1 mi · walk 11 min · sprint 6 min · ride 33 s', 'Welcome sign to Bellagio at real size');
  assert.equal(T.legLine(800, real), ' • 0.5 mi', 'just under half a mile');
  assert.equal(T.legLine(810, real).includes('walk'), true, 'just over');
  assert.equal(T.legLine(137, real), ' • 450 ft');
  const e = T.legEtas(7081);
  near(e.walkSec / 60, 22.7, 0.05);
  near(e.sprintSec / 60, 13.1, 0.05);
  near(e.rideSec, 40, 0.001, 'the whole Strip');
  assert.equal(e.rideFare, 23.25);
  assert.equal(e.long, true);
  assert.equal(T.legEtas(0).long, false);
});

// ---------------------------------------------------------------- what a key is called on this keyboard (src/layoutLabel.ts)
// The game binds keys by position (KeyW), so on AZERTY the key it calls W is printed Z, and on Dvorak it is a comma.
const makeLayout = (o) => new Map(Object.entries(o));
const QWERTY_MAP = makeLayout(Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c) => [`Key${c.toUpperCase()}`, c])));
const AZERTY_MAP = makeLayout({ ...Object.fromEntries(QWERTY_MAP), KeyA: 'q', KeyQ: 'a', KeyW: 'z', KeyZ: 'w', KeyM: ',', Semicolon: 'm', Comma: ';' });
const DVORAK_MAP = makeLayout({ ...Object.fromEntries(QWERTY_MAP), KeyW: ',', KeyE: '.', KeyR: 'p', KeyS: 'o', KeyD: 'e', KeyF: 'u', KeyG: 'i', KeyA: 'a', KeyQ: "'" });
test('a US keyboard prints the letters the game was written with', () => {
  assert.equal(LL.layoutDiffers(QWERTY_MAP), false);
  assert.equal(LL.layoutLabel('KeyW', QWERTY_MAP), 'W');
  assert.equal(LL.layoutDiffers(null), false, 'no layout known: the default names stay');
});
test('AZERTY and Dvorak are told apart, key by key', () => {
  assert.equal(LL.layoutDiffers(AZERTY_MAP), true);
  assert.equal(LL.layoutDiffers(DVORAK_MAP), true);
  assert.deepEqual(['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((c) => LL.layoutLabel(c, AZERTY_MAP)), ['Z', 'Q', 'S', 'D'], 'AZERTY: Z Q S D where the game says W A S D');
  assert.deepEqual(['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((c) => LL.layoutLabel(c, DVORAK_MAP)), [',', 'A', 'O', 'E'], 'Dvorak');
  assert.equal(LL.layoutLabel('KeyM', AZERTY_MAP), ',', 'a mark is shown as it is printed');
});
test('only letters and marks follow the layout: Space, Shift, arrows, digits and dead keys do not', () => {
  for (const c of ['Space', 'ShiftLeft', 'ArrowUp', 'Digit1', 'Enter', 'Tab']) assert.equal(LL.layoutLabel(c, AZERTY_MAP), null, c);
  assert.equal(LL.layoutLabel('KeyA', makeLayout({ KeyA: '' })), null, 'no answer');
  assert.equal(LL.layoutLabel('KeyA', makeLayout({ KeyA: 'ab' })), null, 'a dead key or a string is not one printed character');
  assert.equal(LL.layoutLabel('KeyW', makeLayout({ KeyW: 'ц' })), 'Ц', 'Cyrillic is shown as printed');
});
test('a key press teaches a label: a letter or a mark only', () => {
  assert.equal(LL.learnKey('KeyW', 'z'), 'Z');
  assert.equal(LL.learnKey('KeyW', 'Z'), 'Z', 'shifted or caps lock');
  assert.equal(LL.learnKey('KeyQ', 'a'), 'A');
  assert.equal(LL.learnKey('Comma', ';'), ';');
  for (const [c, k] of [['KeyW', 'Dead'], ['KeyW', 'Process'], ['KeyW', '1'], ['KeyW', ' '], ['KeyW', ''], ['Space', ' '], ['Digit1', '&'], ['ArrowUp', 'ArrowUp'], ['Enter', 'Enter']]) assert.equal(LL.learnKey(c, k), null, `${c} ${JSON.stringify(k)}`);
});
test('learned letters lay over the keyboard API, and the API fills what has not been pressed', () => {
  const learnt = new Map([['KeyW', 'Z']]);
  const m = LL.mergedLayout(DVORAK_MAP, learnt);
  assert.equal(m.get('KeyW'), 'Z', 'a pressed key is what it said');
  assert.equal(m.get('KeyS'), 'o', 'an unpressed key comes from the API');
  assert.equal(LL.mergedLayout(null, new Map()).get('KeyW'), undefined);
  assert.equal(LL.layoutDiffers(LL.mergedLayout(null, new Map([['KeyW', 'W'], ['KeyA', 'A']]))), false, 'pressing keys on a US keyboard changes nothing');
  assert.equal(LL.layoutDiffers(LL.mergedLayout(null, new Map([['KeyW', 'Z']]))), true, 'one AZERTY key is enough to know');
});

// ---------------------------------------------------------------- a curved couch (src/world/seats.ts arcSlots)
test('seats along a curved couch: evenly spaced, in from the ends, on the arc, facing the middle', () => {
  const R = 3.5;
  const s = SE.arcSlots(10, -20, R, -0.85 * Math.PI, 0.85 * Math.PI, 1.9);
  assert.equal(s.length, 10, 'the Peppermill ring seats ten');
  for (const p of s) {
    near(Math.hypot(p.x - 10, p.z + 20), R, 1e-9, 'on the ring');
    const toMiddle = [(10 - p.x) / R, (-20 - p.z) / R];
    near(Math.sin(p.yaw) * toMiddle[0] + Math.cos(p.yaw) * toMiddle[1], 1, 1e-9, 'facing the middle');
  }
  for (let i = 1; i < s.length; i++) assert.ok(Math.hypot(s[i].x - s[i - 1].x, s[i].z - s[i - 1].z) >= 1.7, `seats ${i - 1} and ${i} are a cat's length and more apart`);
  const ends = [s[0], s[s.length - 1]].map((p) => Math.atan2(p.z + 20, p.x - 10));
  assert.ok(ends[0] > -0.85 * Math.PI + 0.1 && ends[1] < 0.85 * Math.PI - 0.1, 'in from the ends of the couch');
});
test('a short arc gets one seat in the middle, a too-short one none, and the order of the angles does not matter', () => {
  assert.equal(SE.arcSlots(0, 0, 3, 0, 1.0, 5).length, 1);
  assert.equal(SE.arcSlots(0, 0, 3, 0, 0.2, 5).length, 0, 'shorter than the margins');
  assert.equal(SE.arcSlots(0, 0, 3, 1, 0, 1).length, SE.arcSlots(0, 0, 3, 0, 1, 1).length);
});

// ---------------------------------------------------------------- stools and chairs (src/world/seats.ts addStool)
test('a stool is found by the nearest, across cell borders and negative coordinates, and only within its own reach', () => {
  SE.resetStools();
  U.resetUsable();
  const a = SE.addStool({ x: 3.9, y: 0, z: 3.9, h: 0.7, yaw: 0 });
  const b = SE.addStool({ x: 4.6, y: 0, z: 3.9, h: 0.7, yaw: 0 }); // the next cell over
  const c = SE.addStool({ x: -40.3, y: 0, z: -12.1, h: 0.87, yaw: 1, kind: 'chair' });
  assert.equal(SE.allStools().length, 3);
  assert.equal(SE.nearestStool(4.0, 0, 3.9).seat, a, 'a 0.1 m step from the first');
  assert.equal(SE.nearestStool(4.4, 0, 3.9).seat, b, 'across the cell border, the closer one wins');
  near(SE.nearestStool(4.4, 0, 3.9).d, 0.2, 1e-9);
  assert.equal(SE.nearestStool(-40.0, 0, -12.0).seat, c, 'negative coordinates');
  assert.equal(SE.nearestStool(10, 0, 10), null, 'nothing within reach');
  assert.equal(SE.nearestStool(4.0, 3, 3.9), null, 'a floor up is out of reach');
  assert.equal(c.kind, 'chair');
  assert.ok(a.id.startsWith('seat-stool-') && c.id.startsWith('seat-chair-'), 'their own id prefixes: never the first bench the postcard walks to');
  assert.ok(a.furniture && a.exitBack, 'no wall test, and he gets up behind the seat');
});
test('the same stool drawn twice is one seat; a drawn guest on it takes the seat and makes it scenery for the usable check', () => {
  SE.resetStools();
  U.resetUsable();
  SE.watchStools({ added: (x, z) => U.looksUsable('stool', x, z), taken: (x, z) => U.decorNear('stool', x, z, 'a drawn guest is sitting on it') });
  const a = SE.addStool({ x: 20, y: 0, z: 20, h: 0.7, yaw: 0 });
  assert.equal(SE.addStool({ x: 20.01, y: 0, z: 20.02, h: 0.7, yaw: 0 }), a);
  SE.addStool({ x: 22, y: 0, z: 20, h: 0.7, yaw: 0 });
  assert.equal(SE.stoolAt(20, 20), true);
  assert.equal(SE.occupyStools([{ x: 20.1, z: 20.1 }, { x: 90, z: 90 }]), 1, 'one guest on one stool; the other guest is not on any');
  assert.equal(SE.stoolAt(20, 20), false);
  assert.equal(SE.nearestStool(20, 0, 20), null, 'a taken stool is not offered');
  assert.equal(SE.allStools().length, 1);
  const rep = U.usableReport({ gamblingSpots: [], shopSpots: [], colliders: [], rideables: [], vehicles: [], stoolAt: (x, z, r) => SE.stoolAt(x, z, r) }, moveCat);
  assert.deepEqual([rep.kinds.stool.total, rep.kinds.stool.works, rep.kinds.stool.dead, rep.kinds.stool.decor], [2, 1, 0, 1]);
  SE.watchStools(null);
  SE.resetStools();
});
test('a stool that is drawn but not registered shows up as one that looks usable and is not', () => {
  U.resetUsable();
  U.looksUsable('stool', 5, 5);
  const rep = U.usableReport({ gamblingSpots: [], shopSpots: [], colliders: [], rideables: [], vehicles: [], stoolAt: () => false }, moveCat);
  assert.equal(rep.kinds.stool.dead, 1);
});
test('a stool is a rideable that sits Lou at the seat height, facing the way it was drawn, and its exits come out the back', () => {
  SE.resetStools();
  U.resetUsable();
  const s = SE.addStool({ x: 10, y: 0.2, z: 5, h: 0.72, yaw: Math.PI });
  const r = SE.stoolRideable(s, { colliders: [], waterZones: [] });
  assert.equal(SE.stoolRideable(s, { colliders: [], waterZones: [] }), r, 'made once');
  assert.equal(r.casual, true);
  assert.equal(r.kind, 'seat');
  const v = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  r.seat(v);
  assert.deepEqual([v.x, +v.y.toFixed(2), v.z], [10, 0.92, 5]);
  near(r.yaw(), Math.PI, 1e-9);
  r.exitPoint(v);
  near(v.z, 5 + 1.05, 1e-9, 'facing -z (yaw pi): behind him is +z');
  assert.ok(/stool/.test(r.boardPrompt) && /sit/.test(r.boardPrompt), 'the touch button says Sit');
  SE.resetStools();
});
test('a seat on a moving bar is read live: its place and its way round change with the bar', () => {
  let turn = 0;
  const s = { kind: 'stool', y: 0, h: 0.89, furniture: true, exitBack: true, get x() { return 50 + 3.25 * Math.cos(turn); }, get z() { return 20 - 3.25 * Math.sin(turn); }, get yaw() { return Math.atan2(50 - this.x, 20 - this.z); } };
  const r = SE.seatRideable(s, 'seat-carousel-0', { colliders: [], waterZones: [] });
  const v = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  r.seat(v);
  near(v.x, 53.25, 1e-9);
  turn = Math.PI / 2;
  r.seat(v);
  near(v.x, 50, 1e-9);
  near(v.z, 16.75, 1e-9);
  near(r.yaw(), 0, 1e-9, 'a quarter turn on, he looks south at the middle of the bar');
});

// ---------------------------------------------------------------- the speed governor (6b-3)
test('the cap at the plan\'s worked examples', () => {
  const c = (L, Tb, vmax = 62) => G.speedCap(L, Tb, vmax);
  near(c(482, 8), 43.4, 0.3, 'desktop, street stage only');
  assert.equal(G.toMph(c(482, 8)), 97);
  near(c(800, 8), 62, 1e-9, 'route kept 0.5 mi: the sport car is not limited');
  near(c(400, 20), 18.8, 0.3, 'phone');
  assert.equal(G.toMph(c(400, 20)), 42);
  near(c(150, 8), 16.4, 0.3, 'loader behind');
  assert.equal(c(60, 8), G.GOV_FLOOR, 'the floor');
  assert.equal(c(0, 8), G.GOV_FLOOR);
});
test('the cap is exactly the speed that builds, then stops in time', () => {
  for (const Tb of [4, 8, 20]) {
    let last = 0;
    for (let L = 100; L <= 2000; L += 50) {
      const v = G.speedCap(L, Tb, 1e9);
      if (v > G.GOV_FLOOR) near(v * Tb + (v * v) / (2 * G.GOV_BRAKE), L, 1e-6, `Tb ${Tb} L ${L}`);
      assert.ok(v >= last, 'more road never means slower');
      last = v;
    }
  }
  for (let L = 200; L <= 2000; L += 200) assert.ok(G.speedCap(L, 20, 1e9) <= G.speedCap(L, 8, 1e9) && G.speedCap(L, 8, 1e9) <= G.speedCap(L, 4, 1e9), 'a slower loader never means faster');
});
test('lookAhead is the road that makes a vehicle free', () => {
  near(G.lookAhead(62, 8), 771, 1, 'sport car on a desktop');
  for (const [v, Tb] of [[62, 8], [49, 8], [47, 20], [46, 12]]) {
    const L = G.lookAhead(v, Tb);
    near(G.speedCap(L, Tb, v), v, 1e-9);
    assert.ok(G.speedCap(L - 1, Tb, v) < v, 'one metre less and it binds');
  }
});
test('no loader, a broken loader and slow vehicles', () => {
  for (const none of [undefined, null, Infinity]) assert.equal(G.speedCap(none, 8, 62), 62);
  for (const bad of [NaN, -5, -Infinity]) assert.equal(G.speedCap(bad, 8, 62), G.GOV_FLOOR, String(bad));
  assert.equal(G.speedCap(500, NaN, 62), G.GOV_FLOOR);
  assert.equal(G.speedCap(500, -1, 62), G.GOV_FLOOR);
  assert.equal(G.speedCap(0, 8, 7), 7, 'a golf cart is never limited');
  assert.equal(G.speedCap(0, 8, 8), 8);
});
test('throttle fades over the last 15 % and nothing else is touched', () => {
  assert.equal(G.governThrottle(1, 0, 40), 1);
  assert.equal(G.governThrottle(1, 34, 40), 1, 'at 85 % nothing yet');
  near(G.governThrottle(1, 37, 40), 0.5, 1e-9, 'half way through the fade');
  assert.equal(G.governThrottle(1, 40, 40), 0);
  assert.equal(G.governThrottle(1, 55, 40), 0);
  near(G.governThrottle(0.6, 37, 40), 0.3, 1e-9, 'scaled, not replaced');
  let last = 1;
  for (let v = 30; v <= 45; v += 0.5) {
    const t = G.governThrottle(1, v, 40);
    assert.ok(t <= last + 1e-12 && t >= 0 && t <= 1, `v ${v}`);
    last = t;
  }
  assert.equal(G.governThrottle(-1, 50, 40), -1, 'brakes are the player\'s');
  assert.equal(G.governThrottle(0, 50, 40), 0);
  assert.equal(G.governThrottle(1, -6, 40), 1, 'going backwards is not what the limit is about');
  assert.equal(G.governThrottle(1, 50, Infinity), 1);
});
test('the drag only works above the cap and stops at it', () => {
  assert.equal(G.dragged(30, 40, G.GOV_DRAG, 1 / 60), 30);
  assert.equal(G.dragged(50, 40, 0, 1 / 60), 50);
  near(G.dragged(50, 40, G.GOV_DRAG, 0.5), 49, 1e-12);
  assert.equal(G.dragged(40.01, 40, G.GOV_DRAG, 1), 40);
});
test('the chip: off with no loader, once per episode, held so it does not flicker', () => {
  const none = new G.DriveGovernor();
  for (let i = 0; i < 600; i++) {
    const r = none.update(1 / 60, { throttle: 1, speed: 55, vmax: 62, roadAhead: undefined, buildSeconds: 8 });
    assert.ok(!r.binding && !r.show && !r.announce && r.throttle === 1 && r.drag === 0 && r.cap === 62);
  }
  const g = new G.DriveGovernor();
  const run = (secs, speed, road = 150) => {
    let announces = 0;
    let last;
    for (let i = 0; i < secs * 60; i++) {
      last = g.update(1 / 60, { throttle: 1, speed, vmax: 62, roadAhead: road, buildSeconds: 8 });
      if (last.announce) announces++;
    }
    return { announces, last };
  };
  let r = run(2, 10); // cap 16.4: 10 m/s is well under 85 % of it
  assert.ok(!r.last.binding && !r.last.show && r.announces === 0);
  r = run(1, 20); // over the cap
  assert.ok(r.last.binding && r.last.show && r.announces === 1 && r.last.drag === G.GOV_DRAG);
  r = run(1, 10);
  assert.ok(!r.last.binding && r.last.show && r.announces === 0, 'the chip lingers 1.5 s');
  r = run(1, 10);
  assert.ok(!r.last.show, 'and goes');
  r = run(1, 20); // bound again 2 s after the last time: the same episode, no second announcement
  assert.equal(r.announces, 0);
  run(7, 10); // quiet for longer than an episode
  r = run(1, 20);
  assert.equal(r.announces, 1, 'a new episode announces again');
  g.reset();
  assert.ok(!g.update(1 / 60, { throttle: 0, speed: 0, vmax: 62, roadAhead: 150, buildSeconds: 8 }).show, 'a new car starts clean');
});
test('closed loop: a flat-out sport car on a straight road never reaches the unbuilt edge', () => {
  // The loader builds `R` metres ahead of wherever the car was `Tb` seconds ago, so a car faster than R/Tb runs off the built road.
  const spec = M.specOf({ halfLen: 2.2 });
  assert.equal(spec.name, 'sports car');
  const drive = (governed, R, Tb) => {
    const d = new M.Drivetrain();
    d.reset(0, 0);
    const gov = new G.DriveGovernor();
    const dt = 1 / 60;
    const xs = [0];
    let x = 0;
    let t = 0;
    let minRoad = Infinity;
    let top = 0;
    for (let i = 0; i < 180 * 60; i++) {
      t += dt;
      const lag = xs[Math.max(0, xs.length - 1 - Math.round(Tb / dt))];
      const road = lag + R - x;
      let th = 1;
      let drag = 0;
      let cap = Infinity;
      if (governed) {
        const r = gov.update(dt, { throttle: 1, speed: d.forward, vmax: spec.vmax, roadAhead: road, buildSeconds: Tb });
        th = r.throttle;
        drag = r.drag;
        cap = r.cap;
      }
      d.step(spec, { throttle: th, steer: 0, handbrake: false }, dt);
      const nf = G.dragged(d.forward, cap, drag, dt);
      if (nf !== d.forward) {
        const k = nf / d.forward;
        d.vx *= k;
        d.vz *= k;
        d.forward = nf;
      }
      x += d.vz * dt;
      xs.push(x);
      if (t > 20) minRoad = Math.min(minRoad, road);
      top = Math.max(top, d.forward);
      if (governed) assert.ok((d.forward * d.forward) / (2 * G.GOV_BRAKE) <= Math.max(road, 0) + 1, `can stop: t ${t.toFixed(1)} v ${d.forward.toFixed(1)} road ${road.toFixed(1)}`);
    }
    return { minRoad, top };
  };
  // a phone: street stage 400 m, 20 s to build (the sport car really tops out near 56 m/s, 126 mph: 1,100 m of road in 20 s)
  const free = drive(false, 400, 20);
  assert.ok(free.minRoad < 0, `without the governor the sport car outruns the road (${free.minRoad.toFixed(0)} m)`);
  const phone = drive(true, 400, 20);
  assert.ok(phone.minRoad > 0 && phone.top > 12 && phone.top < 30, `phone, governed: ${phone.minRoad.toFixed(0)} m to spare, top ${phone.top.toFixed(1)} m/s`);
  // a desktop: street stage 482 m (0.3 mi), 8 s to build. Here the road ahead shrinks as the car speeds up (a loader with a fixed radius),
  // which is the pessimistic case: a loader that looks further ahead at speed gives the car more road and so a higher cap.
  const desk = drive(true, 482, 8);
  assert.ok(desk.minRoad > 0 && desk.top > 25, `desktop, governed: ${desk.minRoad.toFixed(0)} m to spare, top ${desk.top.toFixed(1)} m/s`);
});

// ---------------------------------------------------------------- sofas as seats (src/world/seats.ts)
test('sofaSlots: a free sofa gets up to three seats clear of the arms, spread out', () => {
  assert.deepEqual(SE.sofaSlots(5.2), [-2.15, 0, 2.15]);
  assert.deepEqual(SE.sofaSlots(2.8), [-0.95, 0.95]);
  assert.deepEqual(SE.sofaSlots(0.8), [], 'too short for a cat between two arms');
  for (const len of [2.8, 3.2, 4.4, 5.2, 5.4]) for (const u of SE.sofaSlots(len)) assert.ok(Math.abs(u) <= len / 2 - 0.45 + 1e-9, `${len}: ${u} is on an arm`);
});
test('sofaSlots: nobody sits on somebody (0.8 m from every guest already there)', () => {
  assert.deepEqual(SE.sofaSlots(2.8, [0]), [-0.88, 0.88], 'one guest in the middle: a seat each side');
  assert.deepEqual(SE.sofaSlots(2.8, [-0.7]), [0.53], 'one guest at the left end: the free stretch is 0.1 to 0.95, a seat in the middle of it');
  for (const [len, taken] of [[5.4, [-0.9, 0, 0.9]], [5.2, [-0.45, 0.45]], [4.4, [1.0]], [2.8, [-0.7]], [2.8, [0]], [5.2, []]]) {
    for (const u of SE.sofaSlots(len, taken)) for (const t of taken) assert.ok(Math.abs(u - t) >= 0.8 - 1e-9, `${len}: seat ${u} is on the guest at ${t}`);
  }
  assert.equal(SE.sofaSlots(5.4, [-0.9, 0, 0.9]).length, 2, 'three guests on a 5.4 m sofa leave a seat at each end');
});
test('sofaSeats registers one bench seat per free slot, yawed like the sofa and marked as furniture', () => {
  const got = [];
  const n = SE.sofaSeats({ seat: (s) => got.push(s) }, 10, 20, Math.PI / 2, 5.2, 0.49);
  assert.equal(n, 3);
  assert.deepEqual(got.map((s) => s.kind), ['bench', 'bench', 'bench']);
  assert.ok(got.every((s) => s.furniture && s.h === 0.49 && s.yaw === Math.PI / 2 && s.y === 0));
  // a sofa turned a quarter lies along z: the seats keep x and spread over z, centred on the sofa
  near(got[0].x, 10, 1e-9, 'x');
  near(got.reduce((a, s) => a + s.z, 0) / 3, 20, 1e-9, 'centred');
  near(Math.abs(got[2].z - got[0].z), 4.3, 1e-9, 'spread');
});

// ---------------------------------------------------------------- how a stolen car feels (src/driveModel.ts)
// Every class goes through the same drills, in feet and mph. The windows are wide on purpose (arcade is firmer than a real car) but a mushy
// brake, a float, a slow wheel or a slide that never grips again falls out of them. Real cars for scale: a sedan stops from 60 mph in
// 120 to 135 ft and turns on an 18 to 20 ft radius; here it stops in about 85 and turns on 20.
const FT = 3.28084;
const MPH = 2.23694;
const FRAME = 1 / 60;
const holdGas = (target, d) => Math.max(-1, Math.min(1, (target - Math.hypot(d.vx, d.vz)) * 1.5)); // the gas a player balances to hold a speed
const driveSpec = (name) => M.specOf({ spec: name, halfLen: 2.5 });
/** Full brake from `mph` (or 90 % of the top speed where that is less): feet to a standstill. */
const stopFeet = (spec, mph, dt = FRAME, brake = -1) => {
  const d = new M.Drivetrain();
  const v0 = Math.min(mph / MPH, spec.vmax * 0.9);
  d.reset(0, v0);
  let x = 0;
  for (let i = 0; i < 60 / dt && d.forward > 0.05; i++) {
    d.step(spec, { throttle: brake, steer: 0, handbrake: false }, dt);
    x += d.forward * dt;
  }
  return x * FT;
};
/** Hold `mph` with the gas, full lock left for `secs`: the radius of the path in feet (from the turning of the velocity), the slip in degrees and the speed at the end in mph. */
const circle = (spec, mph, secs = 5, dt = FRAME) => {
  const d = new M.Drivetrain();
  const v = mph / MPH;
  d.reset(0, v);
  let acc = 0;
  let prev = 0;
  let slip = 0;
  let sp = 0;
  const n = Math.round(secs / dt);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  for (let i = 0; i < n; i++) {
    d.step(spec, { throttle: holdGas(v, d), steer: 1, handbrake: false }, dt);
    const c = Math.atan2(d.vx, d.vz);
    if (i > n - 2 / dt) {
      acc += wrap(c - prev);
      slip = Math.max(slip, Math.abs(d.slip));
      sp = Math.hypot(d.vx, d.vz);
    }
    prev = c;
  }
  const rate = Math.abs(acc) / 2;
  return { ft: (sp / rate) * FT, slipDeg: (slip * 180) / Math.PI, mph: sp * MPH };
};
const FEEL_CLASSES = M.CLASSES;
const CARS = ['sedan', 'taxi', 'suv', 'van', 'pickup', 'moto', 'sport', 'limo', 'cruiser', 'animal'];
// [stop from 60 mph (feet), circle at 5 mph (feet), circle at 30 mph (feet) or null where the vehicle is too slow for it]
const FEEL_WINDOW = {
  sedan: [[60, 140], [15, 26], [30, 75]],
  taxi: [[60, 140], [15, 26], [30, 75]],
  suv: [[65, 150], [17, 28], [32, 80]],
  van: [[70, 165], [19, 30], [34, 85]],
  pickup: [[68, 160], [19, 30], [34, 85]],
  moto: [[80, 150], [8, 16], [30, 80]],
  sport: [[55, 130], [15, 26], [28, 70]],
  limo: [[75, 170], [22, 34], [40, 90]],
  // the chase vehicles: the Metro cruiser is a quick sedan, the Animal Control van an SUV
  cruiser: [[55, 135], [15, 26], [28, 72]],
  animal: [[65, 150], [17, 28], [32, 80]],
  truck: [[90, 220], [27, 40], [50, 110]],
  semi: [[100, 260], [37, 52], [60, 130]],
  bus: [[70, 200], [37, 52], [60, 130]],
  cart: [[2, 40], [6, 13], null],
  tug: [[4, 40], [6, 13], null],
  tracked: [[1, 20], [4, 10], null],
};
test('every vehicle class has a window in the feel test (a new class has to be added here)', () => {
  assert.deepEqual([...FEEL_CLASSES].sort(), Object.keys(FEEL_WINDOW).sort());
});
test('every class stops from 60 mph (or 90 % of its top speed) in a sane distance: firm brakes, no mush', () => {
  for (const name of FEEL_CLASSES) {
    const [lo, hi] = FEEL_WINDOW[name][0];
    const ft = stopFeet(driveSpec(name), 60);
    assert.ok(ft >= lo && ft <= hi, `${name} stops in ${ft.toFixed(0)} ft, window ${lo}-${hi}`);
  }
});
test('every class turns inside a sane circle at walking pace and at 30 mph', () => {
  for (const name of FEEL_CLASSES) {
    const spec = driveSpec(name);
    const [lo, hi] = FEEL_WINDOW[name][1];
    const slow = circle(spec, 5);
    assert.ok(slow.ft >= lo && slow.ft <= hi, `${name} circles at 5 mph on ${slow.ft.toFixed(0)} ft, window ${lo}-${hi}`);
    const w = FEEL_WINDOW[name][2];
    if (!w) continue;
    const fast = circle(spec, 30);
    assert.ok(fast.ft >= w[0] && fast.ft <= w[1], `${name} circles at 30 mph on ${fast.ft.toFixed(0)} ft, window ${w[0]}-${w[1]}`);
  }
});
test('a held key never floats: at 30 mph full lock draws a clean arc (slip under 4 degrees, speed held)', () => {
  for (const name of FEEL_CLASSES) {
    const spec = driveSpec(name);
    if (!FEEL_WINDOW[name][2]) continue;
    const c = circle(spec, 30, 6);
    assert.ok(c.slipDeg < 4, `${name} slides ${c.slipDeg.toFixed(1)} degrees in a held corner`);
    assert.ok(c.mph > 28.5, `${name} bleeds to ${c.mph.toFixed(1)} mph in a held corner`);
  }
});
test('the wheel answers fast: full lock inside 12 frames and the nose at 90 % of its turn inside 0.3 s, and it lets go as fast', () => {
  for (const name of FEEL_CLASSES) {
    const spec = driveSpec(name);
    const v = Math.min(30 / MPH, spec.vmax * 0.6);
    const probe = new M.Drivetrain();
    probe.reset(0, v);
    for (let i = 0; i < 300; i++) probe.step(spec, { throttle: holdGas(v, probe), steer: 1, handbrake: false }, FRAME);
    const final = probe.yawRate;
    const d = new M.Drivetrain();
    d.reset(0, v);
    let lock = 0;
    let y90 = 0;
    for (let i = 0; i < 90; i++) {
      d.step(spec, { throttle: holdGas(v, d), steer: 1, handbrake: false }, FRAME);
      if (!lock && d.steerPos >= 0.999) lock = i + 1;
      if (!y90 && d.yawRate >= 0.9 * final) y90 = (i + 1) * FRAME;
    }
    assert.ok(lock > 0 && lock <= 12, `${name} takes ${lock} frames to full lock`);
    assert.ok(y90 > 0 && y90 <= 0.3, `${name} takes ${(y90 * 1000).toFixed(0)} ms to 90 % of its turn`);
    let back = 0;
    for (let i = 0; i < 60; i++) {
      d.step(spec, { throttle: holdGas(v, d), steer: 0, handbrake: false }, FRAME);
      if (!back && Math.abs(d.yawRate) <= 0.1 * Math.abs(final)) back = (i + 1) * FRAME;
    }
    assert.ok(back > 0 && back <= 0.3, `${name} takes ${(back * 1000).toFixed(0)} ms to stop turning`);
  }
});
test('steering fades with speed: the same key turns a car slower at 60 mph than at 30', () => {
  for (const name of CARS) {
    const spec = driveSpec(name);
    assert.ok(circle(spec, 60, 5).ft > 1.6 * circle(spec, 30, 5).ft, `${name} does not fade`);
  }
});
test('the handbrake slides a car, and the tyres straighten it inside a second of letting go', () => {
  for (const name of CARS) {
    const spec = driveSpec(name);
    const v = 45 / MPH;
    const d = new M.Drivetrain();
    d.reset(0, v);
    let peak = 0;
    let regrip = -1;
    for (let i = 0; i < 6 * 60; i++) {
      const on = i >= 30 && i < 90;
      d.step(spec, { throttle: on ? 1 : holdGas(v, d), steer: i >= 30 ? 1 : 0, handbrake: on }, FRAME); // gas held through the slide, the way a handbrake turn is driven
      peak = Math.max(peak, Math.abs(d.slip));
      if (i >= 90 && regrip < 0 && Math.abs(d.slip) < 0.087) regrip = (i - 90) * FRAME;
    }
    assert.ok(peak > 0.45 && peak < 1.25, `${name} slides to ${((peak * 180) / Math.PI).toFixed(0)} degrees`);
    assert.ok(regrip >= 0 && regrip < 1, `${name} takes ${regrip.toFixed(1)} s to grip again`);
  }
});
test('lifting off the gas slows a car at once: 60 to 30 mph coasting takes 2 to 6 seconds', () => {
  for (const name of CARS) {
    const spec = driveSpec(name);
    const d = new M.Drivetrain();
    d.reset(0, 60 / MPH);
    let t = 0;
    while (d.forward > 30 / MPH && t < 30) {
      d.step(spec, { throttle: 0, steer: 0, handbrake: false }, FRAME);
      t += FRAME;
    }
    assert.ok(t >= 2 && t <= 6, `${name} coasts 60 to 30 in ${t.toFixed(1)} s`);
  }
});
test('the feel does not depend on the frame rate: stops and circles agree between 60 and 30 frames a second', () => {
  for (const name of FEEL_CLASSES) {
    const spec = driveSpec(name);
    const a = stopFeet(spec, 60, 1 / 60);
    const b = stopFeet(spec, 60, 1 / 30);
    assert.ok(Math.abs(a - b) <= 0.08 * a + 1, `${name} stops in ${a.toFixed(0)} ft at 60 fps and ${b.toFixed(0)} ft at 30`);
    if (!FEEL_WINDOW[name][2]) continue;
    const ca = circle(spec, 30, 5, 1 / 60).ft;
    const cb = circle(spec, 30, 5, 1 / 30).ft;
    assert.ok(Math.abs(ca - cb) <= 0.1 * ca, `${name} circles on ${ca.toFixed(0)} ft at 60 fps and ${cb.toFixed(0)} ft at 30`);
  }
});
test('the brake beats the gas, and the key pressed last steers', () => {
  assert.equal(M.pedals(true, false, 10), 1);
  assert.equal(M.pedals(false, true, 10), -1);
  assert.equal(M.pedals(true, true, 10), -1, 'rolling forward, S brakes whatever W says');
  assert.equal(M.pedals(true, true, -10), 1, 'rolling backward, W brakes');
  assert.equal(M.pedals(true, true, 0), 0);
  assert.equal(M.pedals(false, false, 10), 0);
  const L = ['KeyA', 'ArrowLeft'];
  const R = ['KeyD', 'ArrowRight'];
  assert.equal(M.steerKeys(new Set(['KeyA']), L, R), 1);
  assert.equal(M.steerKeys(new Set(['KeyD']), L, R), -1);
  assert.equal(M.steerKeys(new Set(['KeyA', 'KeyD']), L, R), -1, 'D went down last');
  assert.equal(M.steerKeys(new Set(['KeyD', 'KeyA']), L, R), 1, 'A went down last');
  assert.equal(M.steerKeys(new Set(['KeyW', 'KeyD', 'ArrowLeft']), L, R), 1);
  assert.equal(M.steerKeys(new Set(['KeyW']), L, R), 0);
});

// ---------------------------------------------------------------- the usable check (src/world/usable.ts)
const box =(minX, maxX, minZ, maxZ, topY, isWall = false) => ({ minX, maxX, minZ, maxZ, minY: 0, topY, isWall });
const wall = (minX, maxX, minZ, maxZ) => box(minX, maxX, minZ, maxZ, 3, true);
test('a door Lou can walk through works; a painted one does not', () => {
  // a wall along z = 10 with a 1.2 m gap at x -0.6..0.6
  const cols = [wall(-10, -0.6, 10, 10.4), wall(0.6, 10, 10, 10.4)];
  assert.equal(U.walks(cols, moveCat, 0, 0, 7, 0, 13), true, 'through the gap');
  assert.equal(U.walks(cols, moveCat, 5, 0, 7, 5, 13), false, 'into the wall');
  assert.equal(U.walks(cols, moveCat, 0, 0, 7, 0, 13, 0), true, 'and he is on the ground when he gets there');
});
test('a flight of stairs works when every riser is a step; a ledge does not', () => {
  const stairs = [];
  for (let i = 0; i < 10; i++) stairs.push(box(-1, 1, 10 + i * 0.4, 10.4 + i * 0.4, 0.4 * (i + 1)));
  assert.equal(U.walks(stairs, moveCat, 0, 0, 8, 0, 14, 4), true, 'ten 0.4 m risers up to 4 m');
  const ledge = [box(-1, 1, 10, 14, 1.2)];
  assert.equal(U.walks(ledge, moveCat, 0, 0, 8, 0, 12, 1.2), false, 'a 1.2 m ledge is a jump, not a walk');
});
test('the report pairs each kind with something real and counts scenery apart', () => {
  U.resetUsable();
  const v3 = (x, y, z) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
  const world = {
    gamblingSpots: [],
    shopSpots: [
      { kind: 'store', position: v3(0, 0, 0), radius: 2, label: 'Mystere Box Office', hint: 'Tickets', catalog: 'x' },
      { kind: 'store', position: v3(30, 0, 0), end: v3(36, 0, 0), radius: 1.5, label: 'Front Desk', catalog: 'y' },
    ],
    colliders: [wall(-10, -0.6, 110, 110.4), wall(0.6, 10, 110, 110.4)],
    rideables: [{ kind: 'elevator', boardPoint: (o) => o.set(200, 0, 200) }],
    vehicles: [{ x: 50, z: 50 }],
  };
  U.looksUsable('boxoffice', 1, 0); // reached by a spot
  U.looksUsable('boxoffice', 8, 0); // nothing near
  U.looksUsable('desk', 33, 1); // along the counter segment
  U.looksUsable('door', 3, 3); // no spot, no opts: dead
  U.looksUsable('door', 0, 107, { to: [0, 113] }); // walks through the gap
  U.looksUsable('door', 5, 107, { to: [5, 113] }); // a painted door in a solid wall
  U.looksUsable('escalator', 201, 200, { to: [201, 205], toY: 4 }); // a lift beside it
  U.looksUsable('escalator', 0, 300, { to: [0, 305], y: 0, toY: 4 }); // nothing leads up
  U.looksUsable('vehicle', 51, 50); // a car stands there
  U.looksUsable('vehicle', 90, 90); // a prop car
  U.decor('vehicle', 120, 120, 'fenced airside jet'); // scenery on purpose
  U.looksUsable('led', 2, 2, { names: ['Mystère'] });
  U.looksUsable('led', 2, 2, { names: ['Absinthe'] });
  const r = U.usableReport(world, moveCat);
  const k = r.kinds;
  assert.deepEqual([k.boxoffice.works, k.boxoffice.dead], [1, 1]);
  assert.deepEqual([k.desk.works, k.desk.dead], [1, 0]);
  assert.deepEqual([k.door.works, k.door.dead], [1, 2]);
  assert.deepEqual([k.escalator.works, k.escalator.dead], [1, 1]);
  assert.deepEqual([k.vehicle.works, k.vehicle.dead, k.vehicle.decor], [1, 1, 1]);
  assert.deepEqual([k.led.works, k.led.dead], [1, 1]);
  assert.equal(r.decor, 1);
  assert.deepEqual(k.boxoffice.examples, [[8, 0]]);
  U.resetUsable();
});

// ---------------------------------------------------------------- the Sphere's signs (Clark County UC-23-0501; src/world/sphereSiteLayout.ts)
test('the Sphere has the county\'s three freestanding signs, one in each portion it names', () => {
  assert.deepEqual(SL.TOTEMS.map((t) => t.area).sort(), ['east-central', 'north', 'northwest']);
});
test('a totem is the county\'s size and its parts stack inside it: 18.5 x 3.8 ft, board 8.5 x 3.5, map 2.5, logo 0.5', () => {
  const ft = (m) => m / SL.FT;
  near(ft(SL.TOTEM.h), 18.5, 0.01, 'height ft');
  near(ft(SL.TOTEM.w), 3.8, 0.01, 'width ft');
  near(ft(SL.TOTEM.boardH), 8.5, 0.01, 'board height ft');
  near(ft(SL.TOTEM.boardW), 3.5, 0.01, 'board width ft');
  near(ft(SL.TOTEM.mapH), 2.5, 0.01, 'map height ft');
  near(ft(SL.TOTEM.logoH), 0.5, 0.01, 'logo height ft');
  assert.ok(SL.TOTEM_Y.mapY0 + SL.TOTEM.mapH <= SL.TOTEM_Y.boardY0, 'the map is under the board');
  assert.ok(SL.TOTEM_Y.boardY0 + SL.TOTEM.boardH <= SL.TOTEM_Y.logoY0, 'the logo is over the board');
  assert.ok(SL.TOTEM_Y.logoY0 + SL.TOTEM.logoH <= SL.TOTEM.h, 'the logo is inside the cabinet');
  assert.ok(SL.TOTEM.mapW <= SL.TOTEM.w && SL.TOTEM.boardW <= SL.TOTEM.w, 'the panels fit the cabinet');
});
test('every totem stands more than 60 ft (18.3 m) back from the Sands Ave curb', () => {
  for (const t of SL.TOTEMS) {
    const back = t.z - (SL.SANDS_Z + SL.SANDS_HALF);
    assert.ok(back >= SL.TOTEM.minFromSands, `${t.id} is ${back.toFixed(1)} m from the curb`);
  }
});
test('no totem is within 3 m of a road lane, a lot\'s drive, the garage, the Plaza Entry, the tents or the Sphere (1 m is the hard line)', () => {
  for (const t of SL.TOTEMS) {
    const c = SL.totemClearance(t);
    assert.ok(c.gap >= 3, `${t.id} is ${c.gap.toFixed(2)} m from ${c.what}`);
  }
});
test('the check sees what it is for: the old LED pylon stood inside Koval Ln\'s jog', () => {
  const koval = SL.LANES.find((l) => l.name === 'Koval Ln');
  assert.ok(SL.laneGap(koval, SL.CX - 39.62, SL.CZ + 36) < -1, 'the old pylon spot is inside Koval\'s lane');
  assert.ok(SL.laneGap(koval, SL.CX - 39, SL.CZ + 13) > 0, 'the old monument was beside it');
});
test('the totems are spread out, not bunched: at least 40 m apart', () => {
  for (let i = 0; i < SL.TOTEMS.length; i++) {
    for (let j = i + 1; j < SL.TOTEMS.length; j++) {
      const a = SL.TOTEMS[i];
      const b = SL.TOTEMS[j];
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      assert.ok(d >= 40, `${a.id} and ${b.id} are ${d.toFixed(1)} m apart`);
    }
  }
});
test('the Expo\'s corner wall sign is 36 ft and 32 ft long, 18.5 ft tall, bottom 12.3 ft up (top 30.8 ft), under the hall\'s roof', () => {
  const ft = (m) => m / SL.FT;
  near(ft(SL.EXPO_SIGN.northLen), 36, 0.01, 'north wall ft');
  near(ft(SL.EXPO_SIGN.westLen), 32, 0.01, 'west wall ft');
  near(ft(SL.EXPO_SIGN.h), 18.5, 0.01, 'height ft');
  near(ft(SL.EXPO_SIGN.bottom), 12.3, 0.01, 'bottom ft');
  near(ft(SL.EXPO_SIGN.bottom + SL.EXPO_SIGN.h), 30.8, 0.01, 'top ft');
  assert.ok(SL.EXPO_SIGN.bottom + SL.EXPO_SIGN.h < SL.EXPO.h, 'it is below the roof');
  assert.deepEqual(SL.EXPO_SIGN.corner, [SL.EXPO.x0, SL.EXPO.z0], 'it wraps the hall\'s north-west corner');
  assert.ok(SL.EXPO_SIGN.northLen < SL.EXPO.x1 - SL.EXPO.x0 && SL.EXPO_SIGN.westLen < SL.EXPO.z1 - SL.EXPO.z0, 'both walls are long enough for it');
});
// street lamps: 12-05 Jarret's phone photo showed a lamp pole standing in Westchester Dr just past the Koval crosswalk (back-of-house's Koval Ln lamps ran
// from z -282, inside Westchester's lane), and a second stood in the road at Koval's jog (182, -289); neither is allowed again
test('the district has its street lamps listed (Sands, Manhattan, Koval, Westchester, back-of-house\'s Koval run, the Expo apron)', () => {
  const lamps = SL.streetLamps();
  assert.ok(lamps.length >= 30, `${lamps.length} lamps`);
  for (const on of ['Sands Ave', 'Manhattan St', 'Koval Ln', 'Koval Ln (jog)', 'Westchester Dr', 'Koval Ln (back-of-house run)', 'Expo apron']) {
    assert.ok(lamps.some((l) => l.on === on), `no lamp on ${on}`);
  }
});
test('no street lamp\'s pole stands on a road lane or a crosswalk', () => {
  const bad = SL.streetLamps().map((l) => ({ l, why: SL.lampConflict(l) })).filter((e) => e.why);
  assert.deepEqual(bad.map((e) => `${e.l.on} (${e.l.x.toFixed(1)}, ${e.l.z.toFixed(1)}) on ${e.why}`), []);
});
test('the old lamps that stood in the road would fail that test (the lamp past the Koval crosswalk, the jog lamp)', () => {
  assert.ok(SL.lampConflict({ on: 'old', x: SL.KOVAL_X + 5.4, z: -282, rot: Math.PI }), 'the lamp at (191.4, -282) stood in the road');
  assert.ok(SL.lampConflict({ on: 'old', x: SL.KOVAL_X - 4, z: SL.KOVAL_JOIN_Z + 6, rot: Math.PI }), 'the jog lamp at (182, -289) stood in the road');
  assert.match(SL.lampConflict({ on: 'on the zebra', x: SL.KOVAL_X + 7.4, z: SL.WEST_Z + 4, rot: 0 }) ?? '', /Westchester Dr|the crossing Westchester at Koval/);
});
test('the crossings are where the paint is: Westchester at Koval covers x 191.8..195 and z -285.7..-274.3; back-of-house\'s Koval lamp at its corner is clear of it', () => {
  const c = SL.CROSSWALKS.find((e) => e.name === 'Westchester at Koval');
  const r = SL.crosswalkRect(c);
  near(r.x0, SL.KOVAL_X + 7.4 - 1.6, 0.01, 'x0');
  near(r.x1, SL.KOVAL_X + 7.4 + 1.6, 0.01, 'x1');
  near(r.z0, SL.WEST_Z - 5.7, 0.01, 'z0');
  near(r.z1, SL.WEST_Z + 5.7, 0.01, 'z1');
  const corner = SL.kovalEastLamps().find((l) => l.z > SL.WEST_Z && l.z < SL.WEST_Z + 9);
  assert.ok(corner, 'the junction keeps a lamp at its south-east corner');
  assert.ok(SL.rectGap({ name: 'foot', x0: corner.x - SL.LAMP_FOOT, x1: corner.x + SL.LAMP_FOOT, z0: corner.z - SL.LAMP_FOOT, z1: corner.z + SL.LAMP_FOOT }, r) > 0.5, 'half a metre off the crossing');
});

// ---------------------------------------------------------------- brake lamps (src/driveLights.ts reads brakeAmt and handOn)
test('the brake lamps have something to follow: the pedal while rolling, the handbrake, and nothing on the gas', () => {
  const spec = driveSpec('sedan');
  const d = new M.Drivetrain();
  d.reset(0, 20);
  for (let i = 0; i < 6; i++) d.step(spec, { throttle: 0.5, steer: 0, handbrake: false }, FRAME);
  assert.ok(d.brakeAmt < 0.05 && !d.handOn, 'no lamps on the gas');
  for (let i = 0; i < 12; i++) d.step(spec, { throttle: -1, steer: 0, handbrake: false }, FRAME);
  assert.ok(d.brakeAmt > 0.1, `the pedal lights the lamps within 12 frames (${d.brakeAmt.toFixed(2)})`);
  d.reset(0, 20);
  d.step(spec, { throttle: 0, steer: 0, handbrake: true }, FRAME);
  assert.ok(d.handOn, 'the handbrake lights them');
  d.step(spec, { throttle: 0, steer: 0, handbrake: false }, FRAME);
  assert.ok(!d.handOn, 'and letting it go puts them out');
  const r = new M.Drivetrain();
  r.reset(0, -3);
  for (let i = 0; i < 6; i++) r.step(spec, { throttle: -1, steer: 0, handbrake: false }, FRAME);
  assert.ok(r.forward < -0.6 && r.brakeAmt < 0.05, 'reversing on the gas (the S key) is not braking: the white lamps, not the red');
});

// ---------------------------------------------------------------- the wheels (src/driveWheels.ts steers the front ones by wheelAngle)
test('the front wheels follow the steering: left is positive, right negative, and the angle shrinks as the speed grows', () => {
  const spec = driveSpec('sedan');
  const run = (mph, steer) => {
    const d = new M.Drivetrain();
    d.reset(0, mph / MPH);
    for (let i = 0; i < 30; i++) d.step(spec, { throttle: holdGas(mph / MPH, d), steer, handbrake: false }, FRAME);
    return d.wheelAngle;
  };
  const slow = run(8, 1);
  const fast = run(60, 1);
  assert.ok(slow > 0.35 && slow <= spec.steer + 1e-6, `full lock at walking pace is nearly the car's lock (${slow.toFixed(2)} rad of ${spec.steer})`);
  assert.ok(fast > 0 && fast < slow * 0.4, `at 60 mph the wheels turn far less (${fast.toFixed(2)} rad)`);
  near(run(8, -1), -slow, 0.02, 'right is the mirror of left');
  assert.equal(run(8, 0), 0, 'a straight wheel is a straight angle');
});

// ---- traffic turn signals (src/turnSignal.ts)
test('a car steering into the lane on its left flashes left, and the other way right', () => {
  // heading +z (yaw 0): car-space +x (left) is world +x
  const s = TS.newSignal(-1.75, 0, 0);
  TS.stepSignal(s, 0.016, 1.75, -1.75, 0, 1, 0, true);
  assert.equal(s.side, 1, 'toward +x while heading +z is left');
  const t = TS.newSignal(1.75, 0, 0);
  TS.stepSignal(t, 0.016, -1.75, 1.75, 0, 1, 0, true);
  assert.equal(t.side, -1, 'toward -x while heading +z is right');
  // heading -z (yaw pi): the same world move is the other hand
  const u = TS.newSignal(-1.75, 0, 0);
  TS.stepSignal(u, 0.016, 1.75, -1.75, 0, -1, Math.PI, true);
  assert.equal(u.side, -1, 'toward +x while heading -z is right');
  // a lane of the cross street (x-axis lane, lat = world z), heading +x (yaw pi/2): world +z is the car's right
  const v = TS.newSignal(-1.75, 0, 0);
  TS.stepSignal(v, 0.016, 1.75, -1.75, 1, 0, Math.PI / 2, false);
  assert.equal(v.side, -1, 'toward +z while heading +x is right');
});
test('it flashes at 1.5 Hz from its first lit moment, and goes out a moment after it reaches the lane', () => {
  const s = TS.newSignal(-1.75, 0, 0);
  let lat = -1.75;
  const step = (dt) => {
    lat = Math.min(1.75, lat + dt * 3.5);
    TS.stepSignal(s, dt, 1.75, lat, 0, 0.2, 0, true);
  };
  step(0.016); // the lane changed this step
  assert.ok(TS.signalLit(s), 'lit as it starts');
  let lit = 0;
  let steps = 0;
  while (s.side !== 0 && steps < 2000) {
    step(0.016);
    if (TS.signalLit(s)) lit++;
    steps++;
  }
  assert.ok(s.side === 0, 'the signal ends');
  const seconds = steps * 0.016;
  assert.ok(seconds > 1.5 && seconds < 2.2, `across in 0.9 s and a moment more (0.8 s): ${seconds.toFixed(2)} s`);
  assert.ok(Math.abs(lit / steps - 0.5) < 0.12, `lit about half the time (${(lit / steps).toFixed(2)})`);
});
test('a crash that knocks a car sideways does not signal, and neither does a jump back to the start of its lane', () => {
  const s = TS.newSignal(-1.75, 0, 0);
  for (let i = 0; i < 60; i++) TS.stepSignal(s, 0.016, -1.75, -1.75 + 3 * Math.sin(i / 10), 0, i * 0.2, 0, true); // lane unchanged, body slides across
  assert.equal(s.side, 0);
  const j = TS.newSignal(-1.75, 0, 300);
  TS.stepSignal(j, 0.016, 1.75, -1.75, 0, -300, 0, true); // put back 600 m away in another lane
  assert.equal(j.side, 0, 'a respawn is not a lane change');
  const small = TS.newSignal(-1.75, 0, 0);
  TS.stepSignal(small, 0.016, -1.4, -1.75, 0, 0, 0, true); // a lane shift of 0.35 m is not a change
  assert.equal(small.side, 0);
});


// ---------------------------------------------------------------- the Boulevard's far-car stream (src/world/stripFlow.ts)
test('the stream mix: per twenty cars 10 sedans, 5 SUVs, 4 taxis (two orange, two white) and 1 van, and no lane is all cabs', () => {
  const count = (f) => FLOW.MIX.filter(f).length;
  assert.equal(FLOW.MIX.length, 20);
  assert.equal(count((m) => m.kind === 'sedan'), 10);
  assert.equal(count((m) => m.kind === 'suv'), 5);
  assert.equal(count((m) => m.kind === 'van'), 1);
  assert.equal(count((m) => m.kind === 'taxi' && m.color === FLOW.CAB_ORANGE), 2);
  assert.equal(count((m) => m.kind === 'taxi' && m.color === 0xf2f2f0), 2);
  const cabLanes = new Set(FLOW.MIX.map((m, i) => (m.kind === 'taxi' ? FLOW.laneOf(i) : -1)).filter((l) => l >= 0));
  assert.equal(cabLanes.size, 4, 'the four cabs sit in four different lanes');
  assert.ok(FLOW.MIX.every((m) => m.kind === 'taxi' || m.kind === 'van' || (m.kind === 'sedan' ? m.model === 0 : m.model === 1)), 'taxis and sedans use the sedan model, SUVs the SUV');
  assert.equal(FLOW.takeColor({ model: 0, kind: 'taxi', color: FLOW.CAB_ORANGE }), 0xf4c430, 'a stolen orange cab is built from the cab yellow of the full taxi');
});

test('the stream lanes are the through lanes of the Boulevard, the way the full cars drive them (south on the west side)', () => {
  assert.deepEqual(FLOW.FAR_LANES.map((l) => [l.x, l.dir]), [[-3.1, 1], [-6.5, 1], [3.1, -1], [6.5, -1]]);
});

test('each car drives in its own window of 120 to 300 m around the camera, spread evenly, cut at the ends of the street', () => {
  const w = Array.from({ length: 160 }, (_, i) => FLOW.windowHalf(i));
  assert.ok(w.every((h) => h >= 120 && h <= 300), 'always between 120 and 300 m');
  near(w.reduce((a, b) => a + b, 0) / w.length, 210, 6, 'the average window');
  assert.ok(w.filter((h) => h < 180).length > 30 && w.filter((h) => h > 240).length > 30, 'short and long windows both');
  assert.deepEqual(FLOW.windowBounds(0, -996, 960, 200), [-200, 200]);
  assert.deepEqual(FLOW.windowBounds(-900, -996, 960, 200), [-992, -700]);
  assert.deepEqual(FLOW.windowBounds(950, -996, 960, 200), [750, 956]);
});


test('night fills the stream and day thins it, never below 55 %', () => {
  assert.equal(FLOW.activeCount(100, 1), 100);
  assert.equal(FLOW.activeCount(100, 0), 55);
  assert.ok(FLOW.activeCount(160, 0.5) > FLOW.activeCount(160, 0.2));
  assert.equal(FLOW.activeCount(0, 1), 0);
});

test('a fresh start puts the cars in the same places every time, each in its own window, at least 9 m apart', () => {
  const wins = Array.from({ length: 25 }, (_, k) => { const h = FLOW.windowHalf(k * 4); return [-h, h]; });
  const a = FLOW.seedWindows(wins, 77);
  assert.deepEqual(a, FLOW.seedWindows(wins, 77));
  assert.notDeepEqual(a, FLOW.seedWindows(wins, 78));
  assert.equal(a.length, 25);
  const sorted = [...a].sort((x, y) => x - y);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] >= 9 - 1e-9, 'a car length of room');
  a.forEach((p, k) => assert.ok(p >= wins[k][0] && p <= wins[k][1] + 9 * 25, 'in its window (a pushed car may sit a little past the end)'));
  assert.deepEqual(FLOW.seedWindows([], 1), []);
  // thickest near the camera: more cars within 100 m of it than between 200 and 300 m
  const near100 = a.filter((p) => Math.abs(p) < 100).length, far = a.filter((p) => Math.abs(p) > 200).length;
  assert.ok(near100 >= far, 'denser near the camera (' + near100 + ' within 100 m, ' + far + ' beyond 200 m)');
});


test('the stream drives by the rules of the full cars: it stops 2.5 m behind a stopped car and ahead of a red light, and runs free otherwise', () => {
  assert.equal(FLOW.targetSpeed(12, Infinity, 2.5, Infinity), 12);
  assert.equal(FLOW.targetSpeed(12, Infinity, 2.5, 2.5), 0, 'bumper to bumper at 2.5 m: stopped');
  assert.ok(FLOW.targetSpeed(12, Infinity, 2.5, 8) > 0 && FLOW.targetSpeed(12, Infinity, 2.5, 8) < 12, 'easing off for a car ahead');
  assert.equal(FLOW.targetSpeed(12, 2.5, 2.5, Infinity), 0, 'nose at a red light: stopped');
  assert.equal(FLOW.targetSpeed(12, 60, 2.5, Infinity), 12, 'a light far ahead changes nothing');
});

test('night is stop-and-go: the slow stretches dip to a fifth of the free speed and travel up the street, the day barely moves', () => {
  let lowest = 1;
  for (let z = -300; z < 300; z += 5) lowest = Math.min(lowest, FLOW.jamFactor(z, 0, 1, 0, 1));
  assert.ok(lowest < 0.3 && lowest > 0.15, 'the slowest stretch at night: ' + lowest.toFixed(2));
  assert.equal(FLOW.jamFactor(10, 0, 1, 0, 0), 1, 'no waves by day');
  // a southbound wave moves north (up the street, against the flow): the slow spot at t is where the car will be at ... earlier z later
  const slowAt = (t) => { let bz = 0, bv = 2; for (let z = -95; z < 95; z += 1) { const v = FLOW.jamFactor(z, t, 1, 0, 1); if (v < bv) { bv = v; bz = z; } } return bz; };
  assert.ok(slowAt(20) < slowAt(0), 'the southbound slow stretch drifts north');
});

test('a car on the brakes lights its brake lamps and lets them go again', () => {
  let level = 0;
  for (let i = 0; i < 10; i++) level = FLOW.brakeLevel(level, 8 - i * 0.5, 8 - (i + 1) * 0.5, 2, 1 / 60 * 6);
  assert.ok(level > 0.9, 'slowing down: lit');
  for (let i = 0; i < 60; i++) level = FLOW.brakeLevel(level, 11, 11, 11, 1 / 60);
  assert.ok(level < 0.05, 'back at speed: dark');
  assert.ok(FLOW.brakeLevel(0, 0.3, 0.3, 0, 0.5) > 0.5, 'stopped at the lights: still lit');
});

// ---------------------------------------------------------------- the lofted body kit (src/world/carKit.ts)
const LIMO = { L: 7.6, W: 2.04, clear: 0.36, nose: 1.2, belt: 1.4, deck: 1.4, roof: 1.95, ws0: 2.45, ws1: 1.8, rw1: -3.55, rw0: -3.62, wr: 0.42, wf: 2.55, wb: -2.7, tumble: 0.05, posts: [-2.35, -1.15, 0.05, 1.25], taper: 0.06 };
const kitBounds = (list) => {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity, tris: 0, finite: true };
  for (const g of list) {
    const p = g.attributes.position;
    b.tris += (g.index ? g.index.count : p.count) / 3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (![x, y, z].every(Number.isFinite)) b.finite = false;
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z);
    }
  }
  return b;
};

test('the lofted Escalade body: finite, the size of its spec, paint and glass and dark underside, no inner skin unless the cabin is open', () => {
  const closed = KIT.buildKitBody(KSPEC.limoKit(LIMO), false);
  const all = [...closed.paint, ...closed.glass, ...closed.trim, ...closed.bright];
  const b = kitBounds(all);
  assert.ok(b.finite, 'every vertex is a number');
  near(b.x1 - b.x0, LIMO.W, 0.08, 'the width');
  near(b.z1 - b.z0, LIMO.L, 0.05, 'the length');
  near(b.y1, LIMO.roof + 0.03, 0.03, 'the roof');
  assert.ok(b.y0 >= LIMO.clear - 0.02 && b.y0 < LIMO.clear + 0.08, 'the floor');
  assert.ok(closed.paint.length && closed.glass.length && closed.trim.length, 'paint, glass and dark parts');
  assert.equal(closed.dark.length, 0, 'a closed body has no inner skin');
  const open = KIT.buildKitBody(KSPEC.limoKit(LIMO), true);
  assert.ok(open.dark.length > 0, 'the open cabin has its floor and inner skin');
  assert.ok(kitBounds(open.paint).tris <= kitBounds(closed.paint).tris, 'open, the cabin floor is dark instead of paint, the outside is the same');
});

test('every kit body (Escalade, Tahoe, Camry class, I-PACE, Ojai): finite, the size of its spec, with paint, glass and dark parts', () => {
  const SUV = { L: 5.0, W: 2.0, clear: 0.4, nose: 1.06, belt: 1.18, deck: 1.18, roof: 1.88, ws0: 1.4, ws1: 0.62, rw1: -2.3, rw0: -2.38, wr: 0.4, wf: 1.62, wb: -1.58, tumble: 0.06, posts: [-0.25, -1.2], taper: 0.08 };
  const SEDAN = { L: 4.7, W: 1.85, clear: 0.3, nose: 0.76, belt: 0.95, deck: 1.02, roof: 1.42, ws0: 0.85, ws1: 0.12, rw1: -0.46, rw0: -1.4, wr: 0.34, wf: 1.42, wb: -1.32, tumble: 0.045, posts: [-0.2], taper: 0.1 };
  const TRUCK = { L: 6.9, W: 2.1, clear: 0.38, nose: 1.25, belt: 1.3, deck: 0.95, bed: 3.15, roof: 2.25, ws0: 3.3, ws1: 3.05, rw1: 1.55, rw0: 1.5, wr: 0.42, wf: 2.5, wb: -2.3, tumble: 0.05, posts: [], taper: 0.04 };
  const PICKUP = { L: 5.85, W: 2.03, clear: 0.3, nose: 1.2, belt: 1.38, deck: 1.0, bed: 1.45, roof: 1.95, ws0: 1.4, ws1: 0.62, rw1: -1.28, rw0: -1.34, wr: 0.43, wf: 1.95, wb: -1.74, tumble: 0.07, posts: [0.3], taper: 0.1 };
  const TAXI = { L: 4.75, W: 1.85, clear: 0.28, nose: 0.78, belt: 0.97, deck: 1.1, roof: 1.56, ws0: 1.12, ws1: 0.2, rw1: -1.4, rw0: -2.28, wr: 0.34, wf: 1.42, wb: -1.4, tumble: 0.07, posts: [-0.12, -1.0], taper: 0.16 };
  const IPACE = { L: 4.68, W: 1.9, clear: 0.32, nose: 0.88, belt: 1.03, deck: 1.12, roof: 1.58, ws0: 1.12, ws1: 0.1, rw1: -0.25, rw0: -2.06, wr: 0.37, wf: 1.5, wb: -1.49, tumble: 0.08, posts: [-0.3], taper: 0.14 };
  const OJAI = { L: 4.75, W: 1.95, clear: 0.3, nose: 0.98, belt: 1.02, deck: 1.06, roof: 1.98, ws0: 1.62, ws1: 0.98, rw1: -2.2, rw0: -2.3, wr: 0.36, wf: 1.62, wb: -1.55, tumble: 0.05, posts: [0.32, -1.32], taper: 0.05 };
  for (const [name, num, spec] of [['suv', SUV, KSPEC.suvKit], ['sedan', SEDAN, KSPEC.sedanKit], ['pickup', PICKUP, KSPEC.pickupKit], ['truck', TRUCK, KSPEC.truckKit], ['taxi', TAXI, KSPEC.taxiKit], ['ipace', IPACE, KSPEC.ipaceKit], ['ojai', OJAI, KSPEC.ojaiKit]]) {
    for (const open of [false, true]) {
      const k = KIT.buildKitBody(spec(num), open);
      const b = kitBounds([...k.paint, ...k.glass, ...k.trim, ...k.bright, ...k.dark]);
      assert.ok(b.finite, `${name}: every vertex is a number`);
      near(b.x1 - b.x0, num.W, 0.12, `${name} width`);
      near(b.z1 - b.z0, num.L, 0.08, `${name} length`);
      near(b.y1, num.roof, 0.06, `${name} roof`);
      assert.ok(k.paint.length && k.glass.length && k.trim.length, `${name}: paint, glass, dark parts`);
      assert.ok(kitBounds(k.paint).tris > 1500 && kitBounds(k.paint).tris < 9000, `${name} paint tris ${kitBounds(k.paint).tris}`);
    }
  }
});

test('a sedan on the kit: the rear glass follows its drawn rake, the pillars are dark, a ridge is a closed prism', () => {
  const SEDAN = { L: 4.7, W: 1.85, clear: 0.3, nose: 0.76, belt: 0.95, deck: 1.02, roof: 1.42, ws0: 0.85, ws1: 0.12, rw1: -0.46, rw0: -1.4, wr: 0.34, wf: 1.42, wb: -1.32, tumble: 0.045, posts: [-0.2], taper: 0.1 };
  const spec = KSPEC.sedanKit(SEDAN);
  assert.ok(spec.green.rearTable && spec.green.frontTable, 'the sedan draws its screen and rear glass');
  const zs = spec.green.rearTable.map((p) => p[1]);
  for (let i = 1; i < zs.length; i++) assert.ok(zs[i] > zs[i - 1], 'the rear glass line runs forward as it rises');
  const k = KIT.buildKitBody(spec, false);
  assert.ok(k.dark.length > 0, 'blacked-out pillars make a dark part');
  const r = KIT.ridge(2, 0.07, 0.03);
  const b = kitBounds([r]);
  assert.ok(b.finite && b.tris === 6, `a ridge is 6 triangles (${b.tris})`);
  near(b.z1 - b.z0, 2, 0.001, 'ridge length');
});

test('the I-PACE draws its fastback: the rear glass line runs forward as it rises, from the hatch base to the roof', () => {
  const IPACE = { L: 4.68, W: 1.9, clear: 0.32, nose: 0.88, belt: 1.03, deck: 1.12, roof: 1.58, ws0: 1.12, ws1: 0.1, rw1: -0.25, rw0: -2.06, wr: 0.37, wf: 1.5, wb: -1.49, tumble: 0.08, posts: [-0.3], taper: 0.14 };
  const spec = KSPEC.ipaceKit(IPACE);
  const zs = spec.green.rearTable.map((p) => p[1]);
  for (let i = 1; i < zs.length; i++) assert.ok(zs[i] > zs[i - 1], 'the rear glass line runs forward as it rises');
  near(zs[0], IPACE.rw0, 1e-9, 'it starts at the hatch base');
  near(zs[zs.length - 1], IPACE.rw1, 1e-9, 'and ends at the roof');
});

test('the lofted body faces outward: the paint skin points away from the car, and the glass sits behind the paint line', () => {
  const k = KIT.buildKitBody(KSPEC.limoKit(LIMO), false);
  let out = 0, total = 0;
  for (const g of k.paint) {
    const p = g.attributes.position;
    for (let t = 0; t + 2 < p.count; t += 3) {
      const ax = p.getX(t), ay = p.getY(t), az = p.getZ(t);
      const ux = p.getX(t + 1) - ax, uy = p.getY(t + 1) - ay, uz = p.getZ(t + 1) - az;
      const vx = p.getX(t + 2) - ax, vy = p.getY(t + 2) - ay, vz = p.getZ(t + 2) - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9) continue;
      const cx = (ax + p.getX(t + 1) + p.getX(t + 2)) / 3, cy = (ay + p.getY(t + 1) + p.getY(t + 2)) / 3 - 1.2, cz = (az + p.getZ(t + 1) + p.getZ(t + 2)) / 3;
      total++;
      if (nx * cx + ny * cy + nz * cz > 0) out++;
    }
  }
  assert.ok(total > 1000 && out / total > 0.97, `${out} of ${total} paint triangles face outward`);
});

test('the kit wheel: a tyre of the given radius with a chrome rim, spokes and hub, one side the mirror of the other', () => {
  const w = KIT.wheelParts(0.42, 0.27, 1);
  const bt = kitBounds(w.trim);
  near(bt.y1, 0.42, 0.005, 'the tyre radius');
  near(bt.x1 - bt.x0, 0.27, 0.03, 'the tyre width');
  assert.ok(w.bright.length >= 10 + 2, 'spokes, hub and rim lip');
  const tris = kitBounds([...w.trim, ...w.bright]).tris;
  assert.ok(tris > 400 && tris < 1100, `${tris} triangles a wheel`);
  const l = KIT.wheelParts(0.42, 0.27, -1);
  const rim = kitBounds(w.bright);
  const rimL = kitBounds(l.bright);
  near(rim.x1, -rimL.x0, 1e-6, 'the outer face of the left wheel is the mirror of the right');
});

test('the kit curves: monotone through their nodes, flat outside them', () => {
  const f = KIT.pchip([[0, 1], [1, 1.2], [2, 1.2], [4, 0.9]]);
  near(f(0), 1, 1e-9); near(f(1), 1.2, 1e-9); near(f(4), 0.9, 1e-9); near(f(-3), 1, 1e-9); near(f(9), 0.9, 1e-9);
  for (let x = 1; x <= 2; x += 0.1) assert.ok(f(x) <= 1.2 + 1e-9 && f(x) >= 1 - 1e-9, 'no overshoot between the 1.2 nodes');
});

// ---------------------------------------------------------------- the carve of a parked car
function triSoup(seed, tris, indexed) {
  let r = seed;
  const rnd = () => (r = (r * 1664525 + 1013904223) >>> 0) / 4294967296;
  const pos = new Float32Array(tris * 9);
  for (let t = 0; t < tris; t++) {
    const cx = rnd() * 220 - 60, cz = rnd() * 180 - 40, cy = rnd() * 4;
    for (let v = 0; v < 3; v++) pos.set([cx + rnd() - 0.5, cy + rnd() * 0.6, cz + rnd() - 0.5], t * 9 + v * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (indexed) {
    const idx = new Uint32Array(tris * 3);
    for (let i = 0; i < idx.length; i++) idx[i] = i;
    g.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  return g;
}
for (const indexed of [true, false]) {
  test(`a carve through the grid cuts exactly the triangles a full scan cuts (${indexed ? 'indexed' : 'plain'} mesh)`, () => {
    const a = triSoup(7, 30000, indexed);
    const b = triSoup(7, 30000, indexed);
    for (const _ of CG.gridSteps(a, 5000)) { /* built in slices */ }
    assert.ok(CG.hasGrid(a) && !CG.hasGrid(b), 'only the first has a grid');
    const I = new THREE.Matrix4();
    let total = 0;
    for (const [x, z, yaw] of [[10, 20, 0.3], [-30, 60, 1.9], [120, 80, -2.2], [60, 10, 3.0], [61, 12, 0.1], [200, 140, 0.7], [-55, -35, 0]]) {
      const box = { x, y: 0, z, yaw, halfL: 2.3, halfW: 1.08, h: 2.3 };
      const na = CG.carveGeometry(a, I, box);
      const nb = CG.carveGeometry(b, I, box, false);
      assert.equal(na, nb, `cut at ${x}, ${z}`);
      total += na;
    }
    assert.ok(total > 10, `${total} triangles cut in all: the boxes touch something`);
    const pa = indexed ? a.index.array : a.attributes.position.array;
    const pb = indexed ? b.index.array : b.attributes.position.array;
    assert.deepEqual(Array.from(pa), Array.from(pb));
  });
}
test('a moved mesh is scanned with its matrix, and a small one never gets a grid', () => {
  const small = triSoup(3, 500, true);
  assert.equal(CG.gridSteps(small).next().done, true, 'under GRID_MIN_TRIS: no grid, nothing to do');
  const g = triSoup(5, 4000, true);
  for (const _ of CG.gridSteps(g)) { /* built */ }
  const M = new THREE.Matrix4().makeTranslation(100, 0, 100);
  const hits = CG.carveGeometry(g, M, { x: 100 + 20, y: 0, z: 100 + 30, yaw: 0, halfL: 40, halfW: 40, h: 5 });
  assert.ok(hits > 0, 'the translated mesh is cut where its world position is, grid ignored');
});

// ---------------------------------------------------------------- baked colours
test('paving laid to lie under the roads keeps its depth offset when a landmark is baked', () => {
  const paint = (o) => new THREE.MeshStandardMaterial({ color: 0xaaa296, roughness: 0.95, ...o });
  assert.equal(plainColour(paint({})), true, 'a plain colour folds');
  assert.equal(plainColour(paint({ polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 })), false, 'a sheet under the road does not');
  assert.equal(plainColour(paint({ transparent: true })), false);
  assert.equal(plainColour(paint({ side: THREE.DoubleSide })), false);
});

if (failed.length) {
  console.error(`unit: ${failed.length} failed, ${passed} passed`);
  for (const f of failed) console.error(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`unit: ${passed} passed`);
