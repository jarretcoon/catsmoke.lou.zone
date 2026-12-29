// The old motels of the Boulevard before Charleston and of Fremont Street (src/districts/motelRowPlan.ts, motelTownPlan.ts, motelRow.district.ts): each stands where the map has it, its desk sells, and
// the stairs to its galleries can be climbed. (That none stands in a lane and that the way to every desk is open: lanesolids.test.mjs.)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HERO_IDS, ownsGround } from '../../src/districts/heroIds.ts';
import { ALL_MOTELS } from '../../src/districts/motelRowIds.ts';
import { STAIR, districtId } from '../../src/districts/motelRowPlan.ts';
import { wordsPen } from '../../src/districts/signLetters.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const got = solidsOf(['motelRow'], '?map=real', ['shopCatalogs.ts']);
/** What he stands on at a place, coming from a height: the highest top he can step up to. */
const floorAt = (solids, x, z, from) => Math.max(0, ...solids.filter((s) => x > s.minX && x < s.maxX && z > s.minZ && z < s.maxZ && !s.isWall && s.topY <= from + 0.56).map((s) => s.topY));
/** What a round body of his size (catPhysics.ts) on that floor runs into. */
const hits = (solids, x, z, y, r = 0.27) => solids.filter((s) => Math.hypot(x - Math.max(s.minX, Math.min(s.maxX, x)), z - Math.max(s.minZ, Math.min(s.maxZ, z))) < r && (s.isWall || s.topY > y + 0.56) && y < s.topY - 0.05 && s.minY < y + 0.9);

test('MR1 every outline has a letter for each side and its outside on the right; the map no longer draws them', () => {
  const rows = fs.readFileSync('src/world/realShops.ts', 'utf8');
  for (const m of ALL_MOTELS) {
    for (const [n, q] of m.blocks.entries()) {
      assert.equal(q.sides.length, q.ring.length, `${m.key} block ${n}`);
      const area = q.ring.reduce((s, [x, z], i) => { const [a, c] = q.ring[(i + 1) % q.ring.length]; return s + x * c - a * z; }, 0);
      assert.ok(area < 0, `${m.key} block ${n} is inside out`);
      for (const [side, from] of q.stairs ?? []) {
        const [a, c] = [q.ring[side], q.ring[(side + 1) % q.ring.length]];
        const run = (Math.round(q.floors[1] / STAIR.rise) - 1) * STAIR.run + STAIR.landing;
        assert.ok(q.sides[side] === 'g' && from + run < Math.hypot(c[0] - a[0], c[1] - a[1]) - 0.5, `${m.key}: a stair longer than its side`);
      }
    }
    for (const id of m.ids) assert.ok(HERO_IDS.has(id) && !ownsGround(id) && !rows.includes(`'${id}'`), id);
  }
});

test('MR2 every desk sells, before its wall and not inside it; every sign has its foot on the ground', { timeout: 120_000 }, async () => {
  const built = await got;
  for (const m of ALL_MOTELS) {
    const id = districtId(m);
    const [solids, b] = [built.get(id), built.builders.get(id)];
    assert.ok(solids?.length > 5, `${id} is not built`);
    const [spot] = b.shopSpots;
    assert.equal(spot.catalog, id);
    assert.ok(built.game.CATALOGS[id]?.items.length >= 4, `${id} has no menu`);
    assert.deepEqual(hits(solids, spot.position.x, spot.position.z, 0), [], `${id}: something stands at its desk`);
    if (m.key !== 'oasis') assert.ok(solids.some((s) => s.topY > 0.5 && m.sign[0] > s.minX - 1.8 && m.sign[0] < s.maxX + 1.8 && m.sign[1] > s.minZ - 1.8 && m.sign[1] < s.maxZ + 1.8), `${id}: no post under its sign`);
  }
});

test('MR3 he walks up every stair and along the gallery it leads to', { timeout: 120_000 }, async () => {
  const built = await got;
  let climbed = 0;
  for (const m of ALL_MOTELS) for (const q of m.blocks) for (const [side, from] of q.stairs ?? []) {
    const solids = built.get(districtId(m));
    const [a, c] = [q.ring[side], q.ring[(side + 1) % q.ring.length]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
    const at = (s, out) => [a[0] + ux * s - uz * out, a[1] + uz * s + ux * out];
    const top = q.floors[1];
    const n = Math.round(top / STAIR.rise);
    const s1 = from + (n - 1) * STAIR.run;
    const mid = 0.1 + STAIR.wide * 0.4; // (a rail that runs askew is a row of small boxes, a little wider than the rail)
    // up the stair, in to the gallery at its landing, then five metres back along it
    const way = [];
    for (let s = from - 0.8; s <= s1 + STAIR.landing / 2; s += 0.12) way.push(at(s, mid));
    for (let out = mid; out >= -0.75; out -= 0.12) way.push(at(s1 + STAIR.landing / 2, out));
    for (let s = s1; s > s1 - 5; s -= 0.12) way.push(at(s, -0.75));
    let y = 0;
    for (const [x, z] of way) {
      y = floorAt(solids, x, z, y);
      const wall = hits(solids, x, z, y);
      assert.deepEqual(wall, [], `${m.key}: stuck at ${x.toFixed(2)}, ${z.toFixed(2)}, ${y.toFixed(2)} m up`);
    }
    assert.ok(Math.abs(y - top) < 0.05, `${m.key}: he ends ${y.toFixed(2)} m up, not ${top}`);
    climbed++;
  }
  assert.ok(climbed >= 5, `${climbed} stairs`);
});

test('MR4 a name fills its sign and is not cut off, whichever way its font gives the size', () => {
  // (a canvas that measures: every letter as wide as half its size, as high as seven tenths of it)
  const drawn = (font) => {
    const size = (g) => Number(/([\d.]+)px/.exec(g.font)[1]);
    const g = { font: '', measureText(t) { const s = size(g); return { actualBoundingBoxLeft: (t.length * s) / 4, actualBoundingBoxRight: (t.length * s) / 4, actualBoundingBoxAscent: s * 0.7, actualBoundingBoxDescent: 0 }; }, fillText(t) { g.wide = (t.length * size(g)) / 2; } };
    wordsPen('Laughing', font)(g, 260, 60);
    return g.wide;
  };
  for (const font of ['bold #px Arial', 'bold 100px Arial', "900 100px 'Arial Black', Arial", '900 #px Georgia']) assert.ok(drawn(font) > 200 && drawn(font) <= 260, `${font}: ${drawn(font)} of 260`);
});
