// The Strip's trains on the true-size map (src/realMap/rail.ts, railLines.ts, src/districts/rail.district.ts): the timetable, the way clear of everything
// else, and platforms Lou can walk up to and board from.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Train } from '../../src/realMap/rail.ts';
import { CAR, FLOOR_UP, PLATFORM, PLATFORM_HALF, RAIL_LINES, RAIL_OPENINGS, SCREEN, lift, underRail } from '../../src/realMap/railLines.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { eachDrawnPoint } from './lib/drawn.mjs';

test('a train calls at every stop in turn, without a jump and without racing past', () => {
  for (const line of RAIL_LINES) for (const t of line.tracks) {
    const stops = t.calls.map((c) => c.s);
    const train = new Train(stops, t.round, [0, t.track.length], 0, undefined, line.pace);
    const fast = line.pace.cruise ?? 11;
    const seen = [];
    let [s, v] = [train.s, 0];
    for (let i = 0; i < 60 * 900; i++) {
      const eta = train.eta(1);
      train.step(1 / 60);
      assert.ok(Math.abs(train.s - s) < fast / 60 + 0.05, `a jump of ${train.s - s} m`);
      assert.ok(Math.abs(train.v - v) < 0.5, `from ${v} to ${train.v} m/s in a frame`);
      if (train.open >= 0 && seen.at(-1) !== train.open) {
        seen.push(train.open);
        assert.equal(train.s, stops[train.open]);
      }
      assert.ok(eta >= 0 && eta < 60 + (3 * t.track.length) / fast + 30 * stops.length);
      [s, v] = [train.s, train.v];
    }
    const want = Array.from({ length: seen.length }, (_, i) => t.round[i % t.round.length]);
    assert.deepEqual(seen, want);
    assert.ok(seen.length >= 6, `${t.name} calls ${seen.length} times in a quarter of an hour`);
  }
});

test('eta says about when the doors open', () => {
  const { tracks: [t] } = RAIL_LINES[0];
  const train = new Train(t.calls.map((c) => c.s), t.round, [0, t.track.length]);
  for (const stop of [1, 2]) {
    const eta = train.eta(stop);
    let took = 0;
    while (train.open !== stop) {
      train.step(1 / 30);
      took += 1 / 30;
    }
    assert.ok(Math.abs(took - eta) < 6, `said ${eta} s, took ${took.toFixed(0)} s`);
  }
});

test('whoever waits on a platform has a train within about 45 seconds, and it waits for him', () => {
  for (const line of RAIL_LINES) for (const t of line.tracks) {
    const stops = t.calls.map((c) => c.s);
    let worst = 0;
    for (let start = 0; start < 420; start += 7) for (let stop = 0; stop < stops.length; stop++) {
      const train = new Train(stops, t.round, [0, t.track.length], 0, undefined, line.pace);
      for (let i = 0; i < start * 30; i++) train.step(1 / 30);
      const from = train.s;
      train.come(stop, true);
      if (train.s !== from) assert.ok(Math.abs(train.s - stops[stop]) >= line.pace.unseen - 1, 'a train jumped where he could see it');
      let [took, s, v] = [0, train.s, train.v];
      while (train.open !== stop && took < 200) {
        train.step(1 / 30);
        took += 1 / 30;
        assert.ok(Math.abs(train.v - v) < 0.6 && Math.abs(train.s - s) < 1, `a jerk from ${v} to ${train.v} m/s`);
        [s, v] = [train.s, train.v];
      }
      worst = Math.max(worst, took);
      for (let i = 0; i < 30 * 60; i++) train.step(1 / 30);
      assert.equal(train.open, stop);
      train.come(-1); // he has boarded: on it goes
      for (let i = 0; i < 30 * 15; i++) train.step(1 / 30);
      assert.ok(Math.abs(train.v) > 1);
    }
    assert.ok(worst <= 50, `${t.name}: up to ${worst.toFixed(0)} s`);
    console.log(`${t.name}: ${t.track.length.toFixed(0)} m, a train within ${worst.toFixed(0)} s`);
  }
});

test('the nearest place on a track is the nearest', () => {
  for (const line of RAIL_LINES) for (const { track } of line.tracks) for (let i = 0; i < 40; i++) {
    const at = track.at((track.length * (i * 0.618)) % track.length);
    const [x, z] = [at.x + 90 * Math.sin(i * 7), at.z + 90 * Math.cos(i * 3)];
    let best = Infinity;
    for (let s = 0; s <= track.length; s += 0.5) best = Math.min(best, Math.hypot(track.at(s).x - x, track.at(s).z - z));
    const { d } = track.nearest(x, z); // `best` is measured to points half a metre apart
    assert.ok(d < best + 0.01 && d > best - 0.5, `${d}, not ${best}`);
  }
});

test('Lou drives: it stays on its track, stops at a station, and goes back to work when he lets go', () => {
  const { tracks: [t] } = RAIL_LINES[0];
  const ends = [19, t.track.length - 19];
  const train = new Train(t.calls.map((c) => c.s), t.round, ends);
  train.take();
  for (let i = 0; i < 60 * 200; i++) train.drive(1, 1 / 60);
  assert.equal(train.s, ends[1]);
  for (let i = 0; i < 60 * 20; i++) train.drive(-1, 1 / 60);
  assert.equal(train.open, -1);
  const { stop, there } = train.release();
  assert.ok(!there);
  for (let i = 0; i < 60 * 120 && train.open < 0; i++) train.step(1 / 60);
  assert.equal(train.open, stop);
});

/** The top of a platform's stairs, and the way they run down. */
const head = (t, call) => {
  if (call.stairs.down) {
    const { landing, down: [ux, uz] } = call.stairs;
    return { hx: landing[0] + ux * 1.55, hz: landing[1] + uz * 1.55, ux, uz };
  }
  const end = call.s + call.stairs * PLATFORM_HALF;
  const e = t.track.at(end);
  const [hx, hz] = t.track.beside(end, call.side * 3.2);
  return { hx, hz, ux: e.ux * call.stairs, uz: e.uz * call.stairs };
};

/** What the buildings open for the stations inside them. */
const HALLS = RAIL_OPENINGS.flatMap((o) => o.rooms);

/** Everything drawn (not only what is solid) that a train would run through or that stands on a platform, one line for each mesh. */
function drawnInTheWay(out, line, ours) {
  const cells = new Set();
  const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y0: line.height - 0.4, y1: line.height + 3.4 + (line.hill?.up ?? 0) };
  const wide = new Set(); // the same places in 16 m squares, for the quick no
  for (const { track } of line.tracks) for (let s = 0; s <= track.length; s += 0.5) {
    const p = track.at(s);
    for (let a = -5; a <= 5; a++) for (let c = -5; c <= 5; c++) cells.add(Math.floor(p.x + a) * 100000 + Math.floor(p.z + c));
    for (const a of [-5, 5]) for (const c of [-5, 5]) wide.add(Math.floor((p.x + a) / 16) * 100000 + Math.floor((p.z + c) / 16));
    box.x0 = Math.min(box.x0, p.x - 5); box.x1 = Math.max(box.x1, p.x + 5); box.z0 = Math.min(box.z0, p.z - 5); box.z1 = Math.max(box.z1, p.z + 5);
  }
  const found = new Map();
  const skip = (x0, x1, z0, z1) => {
    if (x1 - x0 > 400 || z1 - z0 > 400) return false;
    for (let i = Math.floor(x0 / 16); i <= Math.floor(x1 / 16); i++) for (let j = Math.floor(z0 / 16); j <= Math.floor(z1 / 16); j++) if (wide.has(i * 100000 + j)) return false;
    return true;
  };
  eachDrawnPoint(out, box, ({ id, x, y, z, what }) => {
    const own = ours(id);
    if (id === `${line.id}-trains` || y < line.height + (own ? 0.02 : -0.35) || !cells.has(Math.floor(x) * 100000 + Math.floor(z))) return;
    const height = line.height + lift(line, x, z);
    if (y < height + (own ? 0.05 : -0.35) || y > height + 3.4 || !cells.has(Math.floor(x) * 100000 + Math.floor(z))) return;
    if (!own && HALLS.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && y >= r.y0 && y <= r.y1)) return;
    for (const t of line.tracks) {
      const { s, d } = t.track.nearest(x, z);
      if (s <= 0.05 || s >= t.track.length - 0.05) continue;
      const p = t.track.at(s);
      const side = p.ux * (z - p.z) - p.uz * (x - p.x) > 0 ? 1 : -1;
      const onIt = !own && d >= CAR.half && d < PLATFORM.to - 0.1 && y > line.height + FLOOR_UP + 0.1 && y < line.height + FLOOR_UP + 2.6 && t.calls.some((c) => c.side === side && Math.abs(c.s - s) < PLATFORM_HALF);
      if ((d < CAR.half || onIt) && !found.has(`${id} ${what}`)) found.set(`${id} ${what}`, `${id}, ${what}, ${onIt ? 'on a platform of' : 'in the way of'} the ${t.name} at ${[x, y, z].map((q) => q.toFixed(1))}, ${s.toFixed(0)} m along`);
    }
  }, 0.3, skip);
  return [...found.values()];
}

test('the way is clear, the columns stand free, and every platform can be walked up to and boarded from', async () => {
  const out = await solidsOf(['rail', 'strip', 'stripRoads', 'heroExcalibur', 'heroLuxor', 'planting', 's1Boulevard', 'streetBridges', 'streetLife', 'heroMgm', 'heroHorseshoe', 'heroParis', 'heroFlamingo', 'heroLinq', 'heroSphere', 'heroVenetian', 'heroShopfronts', 'insideMandalay', 'insideExcalibur', 'insideLuxor']);
  const ours = (id) => RAIL_LINES.some((l) => id.startsWith(`${l.id}-`));
  const rest = [...out].filter(([id]) => !ours(id)).flatMap(([id, cs]) => cs.flatMap((c) => splitSolid(c, HALLS)?.out ?? [c]).map((c) => ({ ...c, id })));
  const mine = [...out].filter(([id]) => ours(id)).flatMap(([id, cs]) => cs.map((c) => ({ ...c, id })));
  /** The solids by the 8 m squares they reach into: a line is miles long, and there are tens of thousands of them. */
  const squares = new Map();
  const square = (x, z) => Math.floor(x / 8) * 100000 + Math.floor(z / 8);
  for (const c of [...rest, ...mine]) for (let i = Math.floor((c.minX - 0.5) / 8); i <= Math.floor((c.maxX + 0.5) / 8); i++) for (let j = Math.floor((c.minZ - 0.5) / 8); j <= Math.floor((c.maxZ + 0.5) / 8); j++) {
    const k = i * 100000 + j;
    if (!squares.has(k)) squares.set(k, []);
    squares.get(k).push(c);
  }
  const by = (x, z) => squares.get(square(x, z)) ?? [];
  const at = (x, z, r, y0, y1) => by(x, z).find((c) => c.minX < x + r && c.maxX > x - r && c.minZ < z + r && c.maxZ > z - r && c.topY > y0 && c.minY < y1);
  const bad = [];
  const ok = (is, what) => void (is || bad.push(what));
  for (const line of RAIL_LINES) {
    const floor = line.height + FLOOR_UP;
    bad.push(...drawnInTheWay(out, line, ours));
    for (const t of line.tracks) {
      const hit = new Set();
      for (let s = 0; s <= t.track.length; s++) {
        const p = t.track.at(s);
        for (let a = -CAR.half; a <= CAR.half; a += 0.25) {
          const c = at(...t.track.beside(s, a), 0.03, line.height + lift(line, p.x, p.z) - 0.5, line.height + lift(line, p.x, p.z) + 3.6);
          if (c && !hit.has(c)) bad.push(`${line.id} ${t.name} runs into ${JSON.stringify(c)} at ${s} m`);
          hit.add(c);
        }
        for (const o of line.tracks) if (o !== t) ok(o.track.nearest(p.x, p.z).d > CAR.half * 2, `the two tracks are too close at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
      }
      for (const call of t.calls) {
        const id = `${line.stations[call.station].name} ${t.name}`;
        /** The highest thing he could stand on at (x, z), at most one step over `y`; null when something stands in his way there. */
        const step = (x, z, y) => {
          let top = 0;
          for (const c of by(x, z)) {
            if (x < c.minX - 0.15 || x > c.maxX + 0.15 || z < c.minZ - 0.15 || z > c.maxZ + 0.15) continue;
            if (c.topY <= y + 0.45) top = x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ ? Math.max(top, c.topY) : top;
            else if (c.minY < y + 0.9) return null;
          }
          return top;
        };
        const { hx, hz, ux, uz } = head(t, call);
        let y = 0;
        for (let m = (call.stairs.long ?? line.stairs) + 1.7; m > (call.stairs.down ? -1.5 : 0); m -= 0.1) {
          const next = step(hx + ux * m, hz + uz * m, y);
          ok(next !== null, `${id}: something in the way ${m.toFixed(1)} m down the stairs, at ${(hx + ux * m).toFixed(1)}, ${(hz + uz * m).toFixed(1)}`);
          ok(next === null || next > y - 0.5, `${id}: a hole ${m.toFixed(1)} m down the stairs`);
          if (next === null) break;
          y = next;
        }
        ok(Math.abs(y - floor) < 0.05, `${id}: the stairs come up at ${y} m, the platform is at ${floor} m`);
        if (call.stairs.landing) {
          // from the landing onto the platform
          const [lx, lz] = call.stairs.landing;
          const [ex, ez] = t.track.beside(Math.max(call.s - PLATFORM_HALF + 1.5, Math.min(call.s + PLATFORM_HALF - 1.5, t.track.nearest(lx, lz).s)), call.side * 3);
          for (let f = 0; f <= 1; f += 0.05) assert.equal(step(lx + (ex - lx) * f, lz + (ez - lz) * f, floor), floor, `${id}: from the landing to the platform`);
        }
        for (let s = -PLATFORM_HALF + 0.8; s < PLATFORM_HALF - 0.8; s += 0.4) for (const a of [2.25, 3, 4]) {
          const [x, z] = t.track.beside(call.s + s, call.side * a);
          ok(step(x, z, floor) === floor, `${id}: no floor or something in the way at ${x.toFixed(1)}, ${z.toFixed(1)}`);
        }
        const [px, pz] = t.track.beside(call.s, call.side * SCREEN);
        assert.equal(step(px, pz, floor), null, `${id}: he could walk through the screens onto the track`);
        assert.ok(PLATFORM.to > 4);
      }
    }
    // a column near by under both, never in something of somebody else's
    const posts = mine.filter((c) => c.id.startsWith(`${line.id}-way-`));
    assert.ok(posts.length >= line.tracks[0].track.length / 40, `only ${posts.length} columns`);
    for (const c of posts) {
      const o = rest.find((r) => r.minX < c.maxX && r.maxX > c.minX && r.minZ < c.maxZ && r.maxZ > c.minZ && r.topY > 0.9);
      // (one of the monorail's may stand in a low building and come up through its roof, as they do)
      // a building's solids are slices a metre deep: it is one when the next slice of the same height touches this one, and a wall or a fence when none does
      const next = (r) => r !== o && r.id === o.id && r.topY === o.topY && r.minX < o.maxX && r.maxX > o.minX && (Math.abs(r.minZ - o.maxZ) < 0.01 || Math.abs(r.maxZ - o.minZ) < 0.01);
      const through = o && line.way === 'beam' && o.topY < line.height - 2 && o.maxX - o.minX > 4 && (o.maxZ - o.minZ > 2 || rest.some(next));
      ok(!o || through, `${c.id}: a column at ${((c.minX + c.maxX) / 2).toFixed(1)}, ${((c.minZ + c.maxZ) / 2).toFixed(1)} stands in ${JSON.stringify(o)}`);
    }
    // the rides end up in the world's list, one for each platform, and each can be seen from the platform's floor
    const b = out.builders.get(`${line.id}-trains`);
    assert.equal(b.rideables.length, line.tracks.reduce((n, t) => n + t.calls.length, 0));
    const v = new out.THREE.Vector3();
    for (const r of b.rideables) {
      assert.ok(Math.abs(r.boardPoint(v).y - floor) < 0.01);
      assert.ok(Math.abs(r.exitPoint(v).y - floor) < 0.1);
      assert.doesNotMatch(`${r.boardPrompt}${r.ridingPrompt}${r.status()}`, /—/);
    }
  }
  assert.deepEqual(bad, []);
});

test('asking whether the doors are open does not run the train ahead; reading why not does, once', async () => {
  const out = await solidsOf(['rail']);
  const rails = [...out.builders].filter(([id]) => id.endsWith('-trains')).flatMap(([, b]) => b.rideables);
  assert.ok(rails.length > 4);
  const { eta } = Train.prototype;
  let asked = 0;
  Train.prototype.eta = function (stop) {
    asked++;
    return eta.call(this, stop);
  };
  try {
    const shut = rails.map((r) => r.canBoard()).filter((c) => !c.ok);
    assert.ok(shut.length);
    assert.equal(asked, 0);
    for (const c of [...shut, ...shut]) assert.match(c.reason, /is here in \d+ seconds/);
    assert.ok(asked <= shut.length, `${asked} times for ${shut.length} platforms`);
  } finally {
    Train.prototype.eta = eta;
  }
});

test('what is under a track is found by measuring to the track itself, wherever it is asked, and far from one it is quickly no', () => {
  const under = (x, z, tall, r) => RAIL_LINES.some((line) => tall >= line.height - 1.2 && line.tracks.some(({ track, calls }) => {
    const { s, d } = track.nearest(x, z);
    if (d < CAR.half + 0.3 + r) return true;
    const p = track.at(s);
    const side = p.ux * (z - p.z) - p.uz * (x - p.x) > 0 ? 1 : -1;
    return d <= PLATFORM.to + 0.5 + r && calls.some((c) => c.side === side && Math.abs(c.s - s) < PLATFORM_HALF + 0.5 + r);
  }));
  let yes = 0;
  for (const line of RAIL_LINES) for (const { track } of line.tracks) for (let s = 0, i = 0; s < track.length; s += 7.3, i++) {
    const p = track.at(s);
    const [x, z, r] = [p.x + ((i * 37) % 61) - 30, p.z + ((i * 53) % 59) - 29, [0.4, 1, 2.8, 5][i % 4]];
    const want = under(x, z, 11, r);
    assert.equal(underRail(x, z, 11, r), want, `${line.id} at ${x.toFixed(1)}, ${z.toFixed(1)}, ${r} m`);
    yes += +want;
  }
  assert.ok(yes > 200);
  const { track } = RAIL_LINES[1].tracks[0];
  assert.equal(underRail(track.at(900).x, track.at(900).z, 5), false); // the train is over it
});
