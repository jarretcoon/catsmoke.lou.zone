// node --max-old-space-size=14000 scripts/hydrant-walls.mjs
// What a fire hydrant would stand in. The street blocks know their own posts, the planting and the landmarks in the walks (districts/hydrantPlan.ts), but not every wall that
// comes up to the curb: this builds the whole map the way the game does, notes the boxes a hydrant stands in in data/street/hydrant-walls.json, and asks again until none does.
// Run it again when places or streets change; checks/unit/lanesolids.test.mjs L7 says when it is time. A quarter of an hour; with --more it goes on from the boxes it knows.
import fs from 'node:fs';
import { solidsOf } from '../checks/unit/lib/districts-headless.mjs';
import { hydrantsOf, inSomething } from '../checks/unit/lib/hydrants.mjs';
import { builtDistricts } from './osm-landmark-solids.mjs';

const FILE = 'data/street/hydrant-walls.json';
const ROADS = ['s1Boulevard', 's2TownSquare', 'stripRoads', 'airportRoads', 'downtownRoads'];
const walls = new Set(process.argv.includes('--more') ? JSON.parse(fs.readFileSync(FILE, 'utf8')).boxes.map((b) => b.join()) : []);
const write = () => fs.writeFileSync(FILE, `${JSON.stringify({ _source: 'scripts/hydrant-walls.mjs: do not edit by hand', unit: 0.1, boxes: [...walls].sort().map((s) => s.split(',').map(Number)) })}\n`);
write();
const built = await builtDistricts();
for (let round = 1; round <= 8; round++) {
  const all = hydrantsOf(await solidsOf(ROADS));
  const bad = inSomething(all, built);
  // (and what else is close to where it stood: it moves along the same wall)
  for (const [, c] of [...bad, ...inSomething(bad.map((q) => q[0]), built, 9)]) walls.add([Math.floor(c.minX * 10), Math.ceil(c.maxX * 10), Math.floor(c.minZ * 10), Math.ceil(c.maxZ * 10)].join());
  write();
  console.log(`round ${round}: ${all.length} hydrants, ${bad.length} in something, ${walls.size} boxes`);
  if (!bad.length) break;
  if (round > 3) for (const [h, c, id] of bad) console.log(`  ${h.map((v) => v.toFixed(1))} in ${id} ${[c.minX, c.maxX, c.minZ, c.maxZ].map((v) => v.toFixed(1))}`);
}
process.exit(0); // (the districts leave timers behind)
