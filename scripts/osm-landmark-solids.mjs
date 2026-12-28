// node --max-old-space-size=14000 scripts/osm-landmark-solids.mjs
// Where what is built stands in the walking paths of the real-size map. Every district is built the way the game builds it (checks/unit/lib/
// districts-headless.mjs), and whatever is drawn at body height where the road districts have people walking is noted on a 0.8 m grid:
// data/street/walk-solids.json (src/districts/landmarkSolids.ts), which they hand to steerSteps so that walkers go round. Run it again when a place's
// ground floor or the walking paths change (about eight minutes), and scripts/forecourts.mjs and scripts/street-spots.mjs after it;
// checks/unit/walk-solids.test.mjs says when somebody walks through something. (Until 12-27 it asked a browser, about 30 of the landmarks.)
import fs from 'node:fs';
import { solidsOf } from '../checks/unit/lib/districts-headless.mjs';
import { drawnInLanes } from '../checks/unit/lib/drawn-in-lanes.mjs';

const CELL = 0.8;
const FILE = 'data/street/walk-solids.json';
/** The districts that lay the streets and send people along them. */
const ROADS = ['s1Boulevard', 's2TownSquare', 'stripRoads', 'airportRoads', 'downtownRoads', 'cityEdgeRoads'];
/** The districts somebody laid out, not a rule: what is placed by rule (scripts/forecourts.mjs) keeps clear of these. */
const BY_HAND = /^(hero|chain-|motel-|planting|street-bridge|downtown-3-fremont|s2)/;

/** Everything that is built on the ground: all but the insides, the road tiles (their posts are gone round in the game: buildRoads) and the street's
 * furniture, which is stood out of the walkers' way after this list (scripts/street-spots.mjs). */
export const builtDistricts = () =>
  solidsOf(fs.readdirSync('src/districts').filter((f) => /\.district\.ts$/.test(f) && !/^(inside|stripRoads|airportRoads|downtownRoads|cityEdge|streetLife)/.test(f)).sort().map((f) => f.replace('.district.ts', '')));

/** Every path the game has people walk along the streets, as the crowd gets it (world/districtLife.ts), the footbridges aside. */
export async function streetWalks() {
  const roads = await solidsOf(ROADS);
  return [...roads.builders.values()].flatMap((b) => b.mount.userData.walkways ?? []).filter((w) => w.kind !== 'bridge');
}

/** The cells of the grid something stands in, inside the walks. */
function cellsIn(built, walks, hand) {
  const cells = new Set();
  const each = (part, id) => {
    const mark = (x, z) => {
      const c = `${Math.round(x / CELL)},${Math.round(z / CELL)}`;
      cells.add(c);
      if (BY_HAND.test(id)) hand.add(c);
    };
    // (a wall is an upright polygon: from above it is a line, so its edges are walked)
    for (let i = 0; i < part.length; i++) {
      const a = part[i];
      const b = part[(i + 1) % part.length];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / (CELL / 2)));
      for (let k = 0; k < n; k++) mark(a[0] + ((b[0] - a[0]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n);
    }
  };
  drawnInLanes(built, walks.map((w) => ({ id: w.id, y: w.y, points: w.points, half: Math.max(0, w.width - 0.8) / 2 + 0.35 })), 1, { low: 0.45, each });
  return cells;
}

/** A row of the grid: how far from the row before, then its cells, each as the step from the one before. */
function pack(list) {
  const rows = new Map();
  for (const [x, z] of list.map((c) => c.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0])) rows.set(z, [...(rows.get(z) ?? []), x]);
  let z0 = 0;
  return [...rows].map(([z, xs]) => {
    let x0 = 0;
    const steps = [z - z0, ...xs.map((x) => { const d = x - x0; x0 = x; return d; })];
    z0 = z;
    return steps.map((v) => v.toString(36)).join(' ');
  });
}
function unpack(rows) {
  let z = 0;
  return rows.flatMap((row) => {
    const [dz, ...xs] = row.split(' ').map((v) => Number.parseInt(v, 36));
    z += dz;
    let x = 0;
    return xs.map((d) => `${(x += d)},${z}`);
  });
}
function write(cells, hand) {
  const all = [...cells];
  const text = `${JSON.stringify({ _source: 'scripts/osm-landmark-solids.mjs: do not edit by hand', cell: CELL, hand: pack(all.filter((c) => hand.has(c))), rows: pack(all.filter((c) => !hand.has(c))) }).replaceAll('","', '",\n"')}\n`;
  fs.writeFileSync(FILE, text);
  return text.length;
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('scripts/osm-landmark-solids.mjs')) {
  // (`--more` keeps what is there and adds to it: quicker, after a small change)
  const kept = process.argv.includes('--more') ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { hand: [], rows: [] };
  const hand = new Set(unpack(kept.hand));
  const cells = new Set([...hand, ...unpack(kept.rows)]);
  write(cells, hand);
  const built = await builtDistricts();
  // whoever goes round one thing must not walk into the next: what stands in the walks as they are moved is added, until nothing does
  for (let round = 1; round <= 12; round++) {
    const more = [...cellsIn(built, await streetWalks(), hand)].filter((c) => !cells.has(c));
    for (const c of more) cells.add(c);
    console.log(`round ${round}: ${more.length} more, ${cells.size} cells, ${(write(cells, hand) / 1024).toFixed(0)} KB`);
    if (!more.length) break;
  }
  process.exit(0); // (the districts leave timers behind)
}
