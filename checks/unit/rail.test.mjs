// The Strip's trains on the true-size map (src/realMap/rail.ts, railLines.ts, src/districts/rail.district.ts): the timetable, the way clear of everything
// else, and platforms Lou can walk up to and board from.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Train } from '../../src/realMap/rail.ts';
import { CAR, FLOOR_UP, PLATFORM, PLATFORM_HALF, RAIL_LINES, RAIL_OPENINGS, SCREEN } from '../../src/realMap/railLines.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { solidsOf } from './lib/districts-headless.mjs';

test('a train calls at every stop in turn, without a jump and without racing past', () => {
  for (const line of RAIL_LINES) for (const t of line.tracks) {
    const stops = t.calls.map((c) => c.s);
    const train = new Train(stops, t.round, [0, t.track.length]);
    const seen = [];
    let [s, v] = [train.s, 0];
    for (let i = 0; i < 60 * 900; i++) {
      const eta = train.eta(1);
      train.step(1 / 60);
      assert.ok(Math.abs(train.s - s) < 0.25, `a jump of ${train.s - s} m`);
      assert.ok(Math.abs(train.v - v) < 0.5, `from ${v} to ${train.v} m/s in a frame`);
      if (train.open >= 0 && seen.at(-1) !== train.open) {
        seen.push(train.open);
        assert.equal(train.s, stops[train.open]);
      }
      assert.ok(eta >= 0 && eta < 400);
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
  const { THREE } = out;
  const cells = new Set();
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { track } of line.tracks) for (let s = 0; s <= track.length; s += 0.5) {
    const p = track.at(s);
    for (let a = -5; a <= 5; a++) for (let c = -5; c <= 5; c++) cells.add(Math.floor(p.x + a) * 100000 + Math.floor(p.z + c));
    box[0] = Math.min(box[0], p.x - 5); box[1] = Math.max(box[1], p.x + 5); box[2] = Math.min(box[2], p.z - 5); box[3] = Math.max(box[3], p.z + 5);
  }
  const found = new Map();
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  const m = new THREE.Matrix4();
  const at = new THREE.Matrix4();
  const point = (id, own, x, y, z, what) => {
    if (y < line.height + (own ? 0.02 : -0.35) || y > line.height + 3.4 || !cells.has(Math.floor(x) * 100000 + Math.floor(z))) return;
    if (!own && HALLS.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && y >= r.y0 && y <= r.y1)) return;
    for (const t of line.tracks) {
      const { s, d } = t.track.nearest(x, z);
      if (s <= 0.05 || s >= t.track.length - 0.05) continue;
      const p = t.track.at(s);
      const side = p.ux * (z - p.z) - p.uz * (x - p.x) > 0 ? 1 : -1;
      const onIt = !own && d >= CAR.half && d < PLATFORM.to && y > line.height + FLOOR_UP + 0.1 && y < line.height + FLOOR_UP + 2.6 && t.calls.some((c) => c.side === side && Math.abs(c.s - s) < PLATFORM_HALF);
      if ((d < CAR.half || onIt) && !found.has(`${id} ${what}`)) found.set(`${id} ${what}`, `${id}, ${what}, ${onIt ? 'on a platform of' : 'in the way of'} the ${t.name} at ${[x, y, z].map((q) => q.toFixed(1))}, ${s.toFixed(0)} m along`);
    }
  };
  for (const [id, b] of out.builders) {
    if (id === `${line.id}-trains`) continue;
    b.root.updateMatrixWorld(true);
    b.root.traverse((o) => {
      const pos = o.isMesh && o.geometry.getAttribute('position');
      if (!pos) return;
      const index = o.geometry.index;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
        m.copy(o.matrixWorld);
        if (o.isInstancedMesh) { o.getMatrixAt(i, at); m.multiply(at); }
        const { center: c, radius: r } = o.geometry.boundingSphere.clone().applyMatrix4(m);
        if (c.x + r < box[0] || c.x - r > box[1] || c.z + r < box[2] || c.z - r > box[3] || c.y + r < line.height - 0.4) continue;
        for (let t = 0; t < (index ? index.count : pos.count); t += 3) {
          for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, index ? index.getX(t + k) : t + k).applyMatrix4(m);
          const [a, e, f] = v;
          if (Math.max(a.y, e.y, f.y) < line.height - 0.4 || Math.min(a.y, e.y, f.y) > line.height + 3.4 || Math.max(a.x, e.x, f.x) < box[0] || Math.min(a.x, e.x, f.x) > box[1] || Math.max(a.z, e.z, f.z) < box[2] || Math.min(a.z, e.z, f.z) > box[3]) continue;
          const n = Math.max(1, Math.min(300, Math.ceil(Math.max(a.distanceTo(e), e.distanceTo(f), f.distanceTo(a)) / 0.3)));
          for (let g = 0; g <= n; g++) for (let h = 0; h <= n - g; h++) {
            const [w1, w2] = [g / n, h / n];
            const w0 = 1 - w1 - w2;
            point(id, ours(id), a.x * w0 + e.x * w1 + f.x * w2, a.y * w0 + e.y * w1 + f.y * w2, a.z * w0 + e.z * w1 + f.z * w2, o.name || o.material?.name || o.material?.color?.getHexString() || 'a mesh');
          }
        }
      }
    });
  }
  return [...found.values()];
}

test('the way is clear, the columns stand free, and every platform can be walked up to and boarded from', async () => {
  const out = await solidsOf(['rail', 'strip', 'stripRoads', 'heroExcalibur', 'heroLuxor', 'planting', 's1Boulevard', 'streetBridges', 'streetLife', 'insideMandalay', 'insideExcalibur', 'insideLuxor']);
  const ours = (id) => RAIL_LINES.some((l) => id.startsWith(`${l.id}-`));
  const rest = [...out].filter(([id]) => !ours(id)).flatMap(([id, cs]) => cs.flatMap((c) => splitSolid(c, HALLS)?.out ?? [c]).map((c) => ({ ...c, id })));
  const mine = [...out].filter(([id]) => ours(id)).flatMap(([id, cs]) => cs.map((c) => ({ ...c, id })));
  const at = (list, x, z, r, y0, y1) => list.find((c) => c.minX < x + r && c.maxX > x - r && c.minZ < z + r && c.maxZ > z - r && c.topY > y0 && c.minY < y1);
  for (const line of RAIL_LINES) {
    const floor = line.height + FLOOR_UP;
    assert.deepEqual(drawnInTheWay(out, line, ours), []);
    for (const t of line.tracks) {
      for (let s = 0; s <= t.track.length; s++) {
        const p = t.track.at(s);
        for (let a = -CAR.half; a <= CAR.half; a += 0.25) {
          const c = at([...rest, ...mine], ...t.track.beside(s, a), 0.03, line.height - 0.5, line.height + 3.6);
          assert.ok(!c, `${t.name} runs into ${JSON.stringify(c)} at ${s} m`);
        }
        for (const o of line.tracks) if (o !== t) assert.ok(o.track.nearest(p.x, p.z).d > CAR.half * 2, `the two tracks are too close at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
      }
      for (const call of t.calls) {
        const id = `${line.stations[call.station].name} ${t.name}`;
        /** The highest thing he could stand on at (x, z), at most one step over `y`; null when something stands in his way there. */
        const step = (x, z, y) => {
          let top = 0;
          for (const c of [...rest, ...mine]) {
            if (x < c.minX - 0.15 || x > c.maxX + 0.15 || z < c.minZ - 0.15 || z > c.maxZ + 0.15) continue;
            if (c.topY <= y + 0.45) top = x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ ? Math.max(top, c.topY) : top;
            else if (c.minY < y + 0.9) return null;
          }
          return top;
        };
        const { hx, hz, ux, uz } = head(t, call);
        let y = 0;
        for (let m = (call.stairs.long ?? 11.8) + 1.7; m > (call.stairs.down ? -1.5 : 0); m -= 0.1) {
          const next = step(hx + ux * m, hz + uz * m, y);
          assert.ok(next !== null, `${id}: something in the way ${m.toFixed(1)} m down the stairs, at ${(hx + ux * m).toFixed(1)}, ${(hz + uz * m).toFixed(1)}`);
          assert.ok(next > y - 0.5, `${id}: a hole ${m.toFixed(1)} m down the stairs`);
          y = next;
        }
        assert.ok(Math.abs(y - floor) < 0.05, `${id}: the stairs come up at ${y} m, the platform is at ${floor} m`);
        if (call.stairs.landing) {
          // from the landing onto the platform
          const [lx, lz] = call.stairs.landing;
          const [ex, ez] = t.track.beside(Math.max(call.s - PLATFORM_HALF + 1.5, Math.min(call.s + PLATFORM_HALF - 1.5, t.track.nearest(lx, lz).s)), call.side * 3);
          for (let f = 0; f <= 1; f += 0.05) assert.equal(step(lx + (ex - lx) * f, lz + (ez - lz) * f, floor), floor, `${id}: from the landing to the platform`);
        }
        for (let s = -PLATFORM_HALF + 0.8; s < PLATFORM_HALF - 0.8; s += 0.4) for (const a of [2.25, 3, 4]) {
          const [x, z] = t.track.beside(call.s + s, call.side * a);
          assert.equal(step(x, z, floor), floor, `${id}: no floor or something in the way at ${x.toFixed(1)}, ${z.toFixed(1)}`);
        }
        const [px, pz] = t.track.beside(call.s, call.side * SCREEN);
        assert.equal(step(px, pz, floor), null, `${id}: he could walk through the screens onto the track`);
        assert.ok(PLATFORM.to > 4);
      }
    }
    // a column near by under both, never in something of somebody else's
    const posts = mine.filter((c) => c.id.includes('-way-'));
    assert.ok(posts.length >= line.tracks[0].track.length / 40, `only ${posts.length} columns`);
    for (const c of posts) {
      const o = rest.find((r) => r.minX < c.maxX && r.maxX > c.minX && r.minZ < c.maxZ && r.maxZ > c.minZ && r.topY > 0.9);
      assert.ok(!o, `a column stands in ${JSON.stringify(o)}`);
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
});
