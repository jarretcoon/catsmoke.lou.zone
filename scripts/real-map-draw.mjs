// Writes public/realmap.json, the drawing behind the radar and the phone's Map in `?map=real`: roads, water, lots and building outlines from the
// committed OpenStreetMap files, cut down to what a map needs. Run it again when data/osm gains ground:  node scripts/real-map-draw.mjs
// Map data © OpenStreetMap contributors, ODbL (public/credits.html).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

/** The ground the map shows, metres in the frame of src/realScale.ts: downtown in the north down past Town Square. */
const BOX = { minX: -1700, maxX: 3840, minZ: -7000, maxZ: 6200 };
/** East of that lies the airport: drawn too, and the maps follow Lou out there; the whole-Strip view keeps to BOX. */
const EAST = 4900;

/** Added after the first drawing: read last, so that what was drawn before keeps its place (a pool deck is named after its water's place). */
const LATER = ['downtown'];
function read(kind, key) {
  const seen = new Map();
  for (const area of readdirSync(`data/osm/${kind}`).sort((a, b) => LATER.indexOf(a) - LATER.indexOf(b))) {
    for (const file of readdirSync(`data/osm/${kind}/${area}`).filter((f) => /^e[+-]/.test(f))) {
      for (const row of JSON.parse(readFileSync(`data/osm/${kind}/${area}/${file}`, 'utf8'))[key]) seen.set(row.id, row);
    }
  }
  return [...seen.values()];
}

/** Douglas-Peucker: the points that matter to within `tol` metres. */
function thin(pts, tol) {
  if (pts.length < 3) return pts;
  const [ax, az] = pts[0];
  const [bx, bz] = pts[pts.length - 1];
  const len = Math.hypot(bx - ax, bz - az);
  let far = 0;
  let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len ? Math.abs((bx - ax) * (az - pts[i][1]) - (ax - pts[i][0]) * (bz - az)) / len : Math.hypot(pts[i][0] - ax, pts[i][1] - az);
    if (d > far) [far, at] = [d, i];
  }
  return far <= tol ? [pts[0], pts[pts.length - 1]] : [...thin(pts.slice(0, at + 1), tol).slice(0, -1), ...thin(pts.slice(at), tol)];
}

const inBox = (pts) => pts.some(([x, z]) => x > BOX.minX && x < EAST && z > BOX.minZ && z < BOX.maxZ);
const flat = (pts) => pts.flatMap(([x, z]) => [Math.round(x), Math.round(z)]);
const size = (ring) => Math.abs(ring.reduce((sum, [x, z], i) => sum + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * z, 0)) / 2;

/**
 * The ground the game builds things on (the boxes of the downtown, strip, s1Boulevard and s2TownSquare districts): a building or lot drawn outside it would
 * be a map of something that is not there.
 */
function built(ring) {
  let a = 0;
  let cx = 0;
  let cz = 0;
  ring.forEach(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    const c = x * v - u * z;
    a += c;
    cx += (x + u) * c;
    cz += (z + v) * c;
  });
  const [x, z] = [cx / (3 * a), cz / (3 * a)];
  const within = (x0, x1, z0, z1) => x >= x0 && x < x1 && z >= z0 && z < z1;
  return within(1000, 3840, -7000, -4500) || within(1300, 2200, -900, 1450) || within(2200, 3150, 660, 1450) || within(1950, 3840, -4500, -3700) || within(-1700, 1950, -4500, -900) || within(z < 660 ? -1700 : -1650, 1300, -900, 3150) || within(-1650, -460, 3150, 4860) || within(-1650, -690, 4860, 5700) || within(-460, 440, 3150, 4860) || within(-690, 100, 4860, 5760);
}

/** The ground the airport districts cover east of those (airport.district.ts): water, grass and lots there, no buildings yet. */
const onAirport = (ring) => ring.every(([x, z]) => x >= 440 && x < 4820 && z >= 425 && z < 6200);

const WIDTH = { motorway: 14, trunk: 14, primary: 11, secondary: 9, tertiary: 8, residential: 7, unclassified: 7 };
const roads = read('chunks', 'ways')
  .filter((w) => w.k === 'road' && inBox(w.pts))
  .map((w) => [w.cls.replace(/_link$/, ''), w])
  .filter(([cls]) => cls in WIDTH)
  .map(([cls, w]) => [Number(w.tags.lanes) ? Math.min(28, Math.round(3.6 * Number(w.tags.lanes))) : WIDTH[cls], flat(thin(w.pts, 2))]);

// (the harbour round New York-New York's statue is a lawn since 2013; the map still has it as water)
const areas = read('areas', 'areas').filter((a) => a.id !== 'way/115544403');
function rings(kinds, least, on = built) {
  return areas
    .filter((a) => kinds.includes(a.k))
    .flatMap((a) => a.polys.map((p) => p.o))
    .filter((r) => size(r) >= least && on(r))
    .map((r) => flat(thin([...r, r[0]], 2).slice(0, -1)))
    .filter((r) => r.length >= 6);
}

// the airfield's runways and aprons, drawn as lots (data/osm/airport.json)
const airport = JSON.parse(readFileSync('data/osm/airport.json', 'utf8'));
const strip = ({ a, b, width }) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [px, pz] = [((a[1] - b[1]) / len) * (width / 2), ((b[0] - a[0]) / len) * (width / 2)];
  return [[a[0] + px, a[1] + pz], [b[0] + px, b[1] + pz], [b[0] - px, b[1] - pz], [a[0] - px, a[1] - pz]];
};
const airfield = [...airport.runways.map(strip), ...airport.aprons.map((a) => a.ring ?? a)].map(flat);
const either = (ring) => built(ring) || onAirport(ring);

const data = { box: [BOX.minX, BOX.minZ, BOX.maxX, BOX.maxZ], east: EAST, roads, water: rings(['water'], 150, either), green: rings(['grass', 'golf'], 2500, either), lots: [...airfield, ...rings(['parking'], 2500, either)], buildings: rings(['building'], 400) };
writeFileSync('public/realmap.json', JSON.stringify(data));
console.log(Object.entries(data).slice(2).map(([k, v]) => `${k} ${v.length}`).join(', '), `| ${Math.round(JSON.stringify(data).length / 1024)} KB`);

// public/realwater.json, what keeps Lou and the cars out of the water (src/realMap/water.ts): every mapped water area, of any size, the hand-made
// water the map does not have, and the ways over it.
const tenth = (pts) => pts.flatMap(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
const NAMES = { swimming_pool: 'pool', hot_tub: 'hot tub', water: 'pond' };
// what the map leaves without a name and everybody has one for
const CALLED = { 'way/115776193': 'Grand Canal', 'way/180831029': 'Grand Canal' };
const bodies = areas
  .filter((a) => a.k === 'water')
  .flatMap((a) => a.polys.map((p) => ({ id: a.id, n: a.tags.name ?? CALLED[a.id] ?? NAMES[a.cls] ?? 'water', r: tenth(p.o), ...(p.h.length ? { h: p.h.map(tenth) } : {}) })));
bodies.push(
  // the Trevi fountain's basin in front of the Forum Shops (src/districts/heroCaesarsForum.ts)
  { id: 'hand/forum-fountain', n: 'Trevi Fountain', r: [-28.4, -485, -22.4, -485, -22.4, -455, -28.4, -455] },
);
const inRing = (x, z, r) => {
  let hit = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit;
  return hit;
};
const overWater = ([ax, az], [bx, bz]) => {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
  for (let i = 0; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n;
    const z = az + ((bz - az) * i) / n;
    if (bodies.some((b) => inRing(x, z, b.r) && !b.h?.some((h) => inRing(x, z, h)))) return true;
  }
  return false;
};
// a road drawn across water (a bridge, or a tunnel or covered way under a pool) is road: [x0, z0, x1, z1, half width, lowest y]
const cross = read('chunks', 'ways')
  .filter((w) => w.k === 'road')
  .flatMap((w) => w.pts.slice(1).map((b, i) => [w, w.pts[i], b]))
  .filter(([, a, b]) => overWater(a, b))
  .map(([w, a, b]) => [...tenth([a, b]), (WIDTH[w.cls.replace(/_link$/, '')] ?? 7) / 2 + 0.5, -2]);
cross.push(
  // Excalibur's drawbridge over the moat (heroExcaliburCastle.ts) and the causeway to it (insideExcalibur.district.ts): their planks, and the Venetian's Rialto (heroVenetianFront.ts): its deck. Only on them.
  [-150.4, 1673.4, -125.2, 1648.2, 4.6, 0.25],
  [138, -762, 192, -762, 5.5, 0.35],
  // the footbridge over the Venetian's south canal, and its lobby, whose floor lies over the end of that canal (insideVenetian.district.ts)
  [186.9, -768, 186.9, -782, 2.8, 0.2],
  [204.2, -766, 204.2, -782, 10.8, -2],
  // the landing the gondolas leave from (heroVenetianGondolas.ts)
  [153.2, -818, 156.95, -818, 2.6, 0.5],
  // the wooden bridge over Treasure Island's cove (insideTi.district.ts)
  [177.3, -1067.5, 223.8, -1067.5, 2.1, 0.2],
  // the Palazzo's casino, under the pools on its roof (insidePalazzo.district.ts)
  [343.5, -995, 343.5, -975, 14, -2],
  // the Vanderpump's casino, under the pool on its roof (insideVanderpump.district.ts)
  [14.5, -21, 53, -21, 15, -2],
  // the two wooden bridges in the Flamingo's garden (src/world/flamingoGarden.ts)
  [108.2, -213.4, 108.2, -203.6, 1.5, 0.05],
  [120, -186.8, 120, -180.6, 1.5, 0.05],
  // the terrace over the Wynn's lake and the walk along its shore (src/world/wynnLake.ts)
  [521.1, -1276.5, 531, -1276.5, 7.2, 0.1],
  [521.1, -1269.4, 531, -1269.4, 7.2, 0.1],
  [516.9, -1263.4, 511.1, -1244.4, 1.6, 0.1],
  // the stone bridge before the Wynn's waterfalls (wynnFalls.district.ts)
  [394.6, -1244, 394.6, -1229.4, 1.9, 0.1],
  // the Cosmopolitan's casino, under the Boulevard Pool and a hot tub on its roof (insideCosmo.district.ts), and Planet Hollywood's, under the hotel's pool (insidePlanet.district.ts)
  [-73.6, 546, -73.6, 558, 13, -0.5],
  [-112.2, 579.9, -112.1, 579.9, 5, -0.5],
  [47.4, 574, 47.4, 582, 17.5, -0.5],
);
const water = JSON.stringify({ bodies, cross });
writeFileSync('public/realwater.json', water);
console.log(`water bodies ${bodies.length}, crossings ${cross.length} | ${Math.round(water.length / 1024)} KB`);
