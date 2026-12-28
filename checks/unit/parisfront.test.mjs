// The front of Paris on the Boulevard (heroParisFront.ts, heroParisTerrace.district.ts, heroCvsParis.district.ts): the patios leave the pavement free, every
// desk can be reached and sells, the stair to the roof bar can be climbed, the Arc can be walked through both ways.
import assert from 'node:assert/strict';
import test from 'node:test';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { ARC, OPERA } from '../../src/districts/heroParisPlan.ts';
import { PATIO, ROOF, SPOTS, STAIR } from '../../src/districts/parisTerracePlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const got = solidsOf(['heroParis', 'heroParisTerrace', 'heroCvsParis', 'planting'], '?map=real', ['shopCatalogs.ts']);
const all = async () => [...(await got).values()].filter(Array.isArray).flat().filter((s) => s.maxX > -12 && s.minX < 120 && s.maxZ > 140 && s.minZ < 400);

/** What he stands on at a place, coming from a height: the highest top he can step up to. */
const floorAt = (solids, x, z, from) => Math.max(0, ...solids.filter((s) => x > s.minX && x < s.maxX && z > s.minZ && z < s.maxZ && !s.isWall && s.topY <= from + 0.56).map((s) => s.topY));
/** What a round body of his size (catPhysics.ts) on that floor runs into. */
const hits = (solids, x, z, y, r = 0.27) => solids.filter((s) => Math.hypot(x - Math.max(s.minX, Math.min(s.maxX, x)), z - Math.max(s.minZ, Math.min(s.maxZ, z))) < r && (s.isWall || s.topY > y + 0.56) && s.topY > y + 0.02 && s.minY < y + 0.9);
/** Walks from place to place; gives back how high he ends. */
function walk(solids, name, points, r) {
  let y = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, c] = [points[i - 1], points[i]];
    const n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.12);
    for (let k = 0; k <= n; k++) {
      const [x, z] = [a[0] + ((c[0] - a[0]) * k) / n, a[1] + ((c[1] - a[1]) * k) / n];
      y = floorAt(solids, x, z, y);
      const wall = hits(solids, x, z, y, r);
      assert.deepEqual(wall, [], `${name}: stuck at ${x.toFixed(2)}, ${z.toFixed(2)}, ${y.toFixed(2)} m up`);
    }
  }
  return y;
}

test('PF1 the pavement before the patios and the CVS stays free, seven feet of it', { timeout: 120_000 }, async () => {
  const solids = await all();
  walk(solids, 'by the CVS', [[3.2, 157], [3.2, 180]], 1.05);
  walk(solids, 'by Mon Ami Gabi', [[3, 208], [3, 249]], 1.05);
  walk(solids, "by Alexxa's", [[1.4, 291], [1.4, 334]], 1.05);
});

test('PF2 every desk sells and can be reached from the pavement; the map no longer draws the old boxes', { timeout: 120_000 }, async () => {
  const built = await got;
  const solids = await all();
  const b = built.builders.get('hero-paris-terrace');
  assert.deepEqual(b.shopSpots.map((s) => s.label).sort(), Object.values(SPOTS).map((s) => s.label).sort());
  for (const s of Object.values(SPOTS)) {
    assert.ok(built.game.CATALOGS[s.catalog]?.items.length >= 4, `${s.catalog} has no menu`);
    if (!s.y) walk(solids, s.label, [[s.x > PATIO.gabi.x1 ? 3 : 2, s.z], [s.x, s.z]]);
  }
  for (const s of built.builders.get('hero-cvs-paris').shopSpots) {
    assert.ok(built.game.CATALOGS[s.catalog]?.items.length >= 4, `${s.catalog} has no menu`);
    assert.deepEqual(hits(solids, s.position.x, s.position.z, 0), [], 'something stands at the CVS door');
  }
  for (const id of ['way/1424222077', 'way/1424222078', 'way/1424222079', 'way/543422869']) assert.ok(HERO_IDS.has(id), id);
});

test('PF3 he climbs the stair to the roof and walks to the bar', { timeout: 120_000 }, async () => {
  const solids = await all();
  const mid = (STAIR.z0 + STAIR.z1) / 2;
  const y = walk(solids, 'roof', [[STAIR.x0 - 1.4, mid], [20.4, mid], [20.4, STAIR.z0 - 1], [19.4, 327], [19, 316], [SPOTS.deck.x, SPOTS.deck.z]]);
  assert.ok(Math.abs(y - ROOF.y) < 0.05, `he ends ${y.toFixed(2)} m up`);
});

test('PF4 the way to the casino door and round the Opera is open, and through the Arc both ways', { timeout: 120_000 }, async () => {
  const solids = await all();
  walk(solids, 'casino door', [[2.5, 285], [28, 285]]);
  walk(solids, 'round the Opera', [[2, 336], [OPERA.x + 2, OPERA.z1 + 5], [57, OPERA.z1 + 5]]);
  const [x, z] = [(ARC.x0 + ARC.x1) / 2, (ARC.z0 + ARC.z1) / 2];
  walk(solids, 'under the Arc', [[ARC.x0 - 4.5, z], [ARC.x1 + 4.5, z]], 0.8);
  walk(solids, 'through its piers', [[x, ARC.z0 - 4], [x, ARC.z1 + 4]], 0.8);
});
