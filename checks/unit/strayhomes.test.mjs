// Where the other cats live (src/gameplay/straysPlan.ts), on the hand-built part of the map: home is open ground, off the road, with room for a stroll. (Cone's
// and Gus's corners are in the valley, whose streets and houses are built from data; those two were walked in the game.)
import assert from 'node:assert/strict';
import test from 'node:test';
import { STRAYS } from '../../src/gameplay/straysPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const NEAR = {
  sequin: ['s1Boulevard', 'stripRoads'], schnitzel: ['heroHofbrau'], nickel: ['heroNeonopolis'], pepper: ['strip', 'heroPeppermill'], keno: ['planting', 'stripRoads'],
  duchess: ['planting', 'strip', 'stripRoads', 'heroParisTerrace'], carousel: ['airport'], biscuit: ['s2TownSquare', 'heroTownSquarePark'], ace: ['heroAztecInn', 'stripRoads'], velvet: ['planting', 'strip', 'heroFlamingo'],
};
const out = await solidsOf([...new Set(Object.values(NEAR).flat())], '?map=real', ['districts/laneClear.ts']);
const lanes = await out.game.lanes();
const solids = [...out.builders.values()].flatMap((b) => b.colliders);

test('every home stands free, off the road, with room to stroll', () => {
  assert.deepEqual(STRAYS.map((s) => s.id).filter((id) => !NEAR[id]).sort(), ['cone', 'gus']);
  for (const s of STRAYS) {
    if (!NEAR[s.id]) continue;
    const [hx, hz] = s.home, by = solids.filter((c) => c.maxX > hx - s.roam - 2 && c.minX < hx + s.roam + 2 && c.maxZ > hz - s.roam - 2 && c.minZ < hz + s.roam + 2);
    const floor = (x, z) => by.reduce((y, c) => (!c.isWall && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.topY < 1.2 ? Math.max(y, c.topY) : y), 0), y0 = floor(hx, hz);
    const free = (x, z) => !by.some((c) => x > c.minX - 0.25 && x < c.maxX + 0.25 && z > c.minZ - 0.25 && z < c.maxZ + 0.25 && c.topY > y0 + 0.5 && c.minY < y0 + 1.5) && Math.abs(floor(x, z) - y0) < 0.5;
    assert.ok(free(hx, hz), `${s.id} lives in something solid`);
    let room = 0, all = 0;
    for (let x = -s.roam; x <= s.roam; x += 0.5) for (let z = -s.roam; z <= s.roam; z += 0.5) {
      if (Math.hypot(x, z) > s.roam) continue;
      all++;
      if (!free(hx + x, hz + z)) continue;
      assert.ok(!lanes.paved(hx + x, hz + z, 0.3), `${s.id} strolls into a lane at ${(hx + x).toFixed(1)}, ${(hz + z).toFixed(1)}`);
      room++;
    }
    assert.ok(room / all > 0.6, `${s.id} has ${Math.round((room / all) * 100)}% of its corner to itself`);
  }
});
