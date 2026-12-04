// Unit tests for the pure modules (no three.js, no DOM): node scripts/unit.mjs
// Node strips the types as it imports the .ts files, so a module under test must use plain syntax (no enums, no parameter properties)
// and import nothing that needs the browser. The Game check runs this in shard 1 (scripts/check.mjs), `bun run unit` runs it by hand.
import assert from 'node:assert/strict';
import * as T from '../src/travel.ts';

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

if (failed.length) {
  console.error(`unit: ${failed.length} failed, ${passed} passed`);
  for (const f of failed) console.error(`  FAIL ${f}`);
  process.exit(1);
}
console.log(`unit: ${passed} passed`);
