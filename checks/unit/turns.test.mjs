// A turn over two or three nodes of a junction is drawn in one go. Until 12-27 that was one smooth curve from the lane before the junction to the lane behind
// it, and where the approach was long it went over the lot at the corner: 358 turns of the map left the road. They follow the street now.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawnLines, netOf } from '../../src/world/roadgen/build.ts';
import { primOf } from '../../src/world/roadgen/network.ts';
import { specsOf } from '../../src/world/roadgen/section.ts';
import { airportTiles, graphOf, trafficTiles } from './lib/traffic-tiles.mjs';

const CELL = 24;
/** Turns between the private drives of car parks, where the map leaves a stretch out: 4 on the hand-built map (23 until 12-28, when drives up in the air were left out of the
 *  roads below), and 10 in the valley's streets beside it (six by the private drive under West Hacienda Avenue's bridge, two at the Palms' lot, two at a lot off Pecos Road). */
const ALLOWED = 14;
/** How far a spot is from the nearest road, up to 26 m: car park aisles and bridges are roads too. */
function offRoad(t) {
  const sets = [{ id: 'south', chunks: t.chunks }];
  const cut = [t.box[0] - 60, t.box[1] - 60, t.box[2] + 60, t.box[3] + 60];
  const cells = new Map();
  const net = netOf(sets);
  const lines = drawnLines(net);
  // (every road there is, also a drive on its way up to a bridge)
  const all = net.ways.filter((w) => w.k === 'road' && w.pts.length > 1 && w.tags.tunnel !== 'yes').flatMap((w) => {
    const half = Math.max(...specsOf(w, primOf(w, net), net).map((s) => s.width)) / 2;
    return lines(w, cut).flatMap((p) => p.pts.slice(1).map((q, i) => [...p.pts[i], ...q, half + (p.wide[i] + p.wide[i + 1]) / 2]));
  });
  for (const l of all)
    for (let i = Math.floor((Math.min(l[0], l[2]) - 26) / CELL); i <= Math.floor((Math.max(l[0], l[2]) + 26) / CELL); i++)
      for (let j = Math.floor((Math.min(l[1], l[3]) - 26) / CELL); j <= Math.floor((Math.max(l[1], l[3]) + 26) / CELL); j++) cells.set(i * 9999 + j, [...(cells.get(i * 9999 + j) ?? []), l]);
  return (x, z) => (cells.get(Math.floor(x / CELL) * 9999 + Math.floor(z / CELL)) ?? []).reduce((m, [ax, az, bx, bz, half]) => {
    const [dx, dz] = [bx - ax, bz - az];
    const q = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.min(m, Math.hypot(x - ax - dx * q, z - az - dz * q) - half);
  }, 26);
}

test('a car that turns stays on the road: it follows the street up to the corner and does not cut over the lot there', () => {
  const astray = [];
  let turns = 0;
  for (const t of [...trafficTiles(), ...airportTiles()]) {
    const off = offRoad(t);
    for (const s of graphOf(t).segs) {
      if (!s.link || !s.turn) continue;
      turns++;
      let worst = 0;
      for (let i = 0; i + 3 < s.pts.length; i += 2) {
        const n = Math.max(1, Math.ceil(Math.hypot(s.pts[i + 2] - s.pts[i], s.pts[i + 3] - s.pts[i + 1]) / 2));
        for (let k = 0; k < n; k++) worst = Math.max(worst, off(s.pts[i] + ((s.pts[i + 2] - s.pts[i]) * k) / n, s.pts[i + 1] + ((s.pts[i + 3] - s.pts[i + 1]) * k) / n));
      }
      // (a curb's round corner lies up to 4 m outside the two streets' own edges)
      if (worst > 4.5) astray.push(`${worst.toFixed(1)} m at ${Math.round(s.pts[0])}, ${Math.round(s.pts[1])} (${s.id})`);
    }
  }
  assert.ok(turns > 15000, `${turns} turns`);
  assert.ok(astray.length <= ALLOWED, `${astray.length} of ${turns}: ${astray.slice(0, 12).join('; ')}`);
});
