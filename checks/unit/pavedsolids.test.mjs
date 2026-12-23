// No street furniture stands on the pavement of the true-size map. lanesolids.test.mjs holds solids to the lanes' middles and leaves out what
// the road tiles draw; this holds every palm, lamp, signal, bollard and rail, the road tiles' own included, to the road's polygons with a
// curb's width to spare (checks/unit/lib/paved.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';
import { drawnOnPavement, kindOf, pavement, solidsOnPavement } from './lib/paved.mjs';

const DISTRICTS = ['strip', 'stripRoads', 's1Boulevard', 's2TownSquare', 'planting', 'streetLife', ...fs.readdirSync('src/districts').filter((f) => /^hero[A-Za-z]+\.district\.ts$/.test(f)).map((f) => f.replace('.district.ts', ''))];
/** North of the Encore to Oakey Boulevard, where Jarret drove into them. */
const PAST_ENCORE = (p) => p.z < -1600 && p.z > -4100;
const FURNITURE = ['palm', 'lamp post', 'car park lamp', 'signal', 'bollard', 'rail', 'crossing gate'];
/** What is still on the pavement elsewhere (12-22: Town Square's and a few landmarks' palms, 6 in from a curb or closer; two of them by a road corner
 *  showed up when S1's walks stopped lying over its asphalt). It may only go down. */
const STILL = { palm: 16, rail: 3 };

const tally = (list) => list.reduce((n, p) => ((n[p.kind] = (n[p.kind] ?? 0) + 1), n), {});
const count = (list) => Object.entries(tally(list)).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`).join(', ') || 'none';
const places = (list) => list.slice(0, 8).map((p) => `${p.id} ${p.kind} at ${p.x.toFixed(0)},${p.z.toFixed(0)}`).join('; ');

test('P1 no palm, lamp, signal, bollard or rail on the pavement past the Encore, and no more of them elsewhere', { timeout: 900_000 }, async (t) => {
  const districts = await solidsOf(DISTRICTS);
  const at = pavement();
  const found = solidsOnPavement(districts, at);
  const near = found.filter(PAST_ENCORE);
  t.diagnostic(`Encore to Oakey: ${count(near)}`);
  t.diagnostic(`whole map: ${count(found)}`);
  // and how many stand at all, so that a fix that only takes them away shows
  t.diagnostic(`standing on the whole map: ${count([...districts.values()].flat().map((c) => ({ kind: kindOf(c) })).filter((p) => FURNITURE.includes(p.kind)))}`);
  // walls, other posts and what has no solid (shrubs, sign posts) are listed, not failed: much of it is buildings, which reach over car park aisles
  // (the drawn things take most of the time, so only when asked for)
  if (process.env.PAVED_OUT) {
    const drawn = drawnOnPavement(districts, at);
    t.diagnostic(`drawn over the pavement: ${drawn.length} patches, ${drawn.filter(PAST_ENCORE).length} of them Encore to Oakey`);
    fs.writeFileSync(`${process.env.PAVED_OUT}-solids.json`, JSON.stringify(found));
    fs.writeFileSync(`${process.env.PAVED_OUT}-drawn.json`, JSON.stringify(drawn));
  }
  assert.ok([...districts.values()].reduce((n, l) => n + l.length, 0) > 30_000, 'the districts were built');
  const furniture = near.filter((p) => FURNITURE.includes(p.kind));
  assert.equal(furniture.length, 0, `${count(furniture)} on the pavement past the Encore: ${places(furniture)}`);
  for (const kind of FURNITURE) {
    const all = found.filter((p) => p.kind === kind);
    assert.ok(all.length <= (STILL[kind] ?? 0), `${all.length} ${kind} on the pavement, at most ${STILL[kind] ?? 0}: ${places(all)}`);
  }
});
