// Writes public/realmap.json, the drawing behind the radar and the phone's Map in `?map=real`: roads, water, lots and building outlines from the
// committed OpenStreetMap files, cut down to what a map needs. Run it again when data/osm gains ground:  node scripts/real-map-draw.mjs
// Map data © OpenStreetMap contributors, ODbL (public/credits.html).

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { centroid } from '../src/world/buildingGen.ts';
import { ADDED_LAWNS, ADDED_LOTS } from '../src/districts/addedLots.ts';
import { PLANTED } from '../src/districts/planted.ts';
// what the game lays where (a building or a road drawn that is not laid would be a map of something that is not there)
import { WAYS, onGround, onRoadTile } from './edge-map.mjs';

/** What the whole-Strip view shows, metres in the frame of src/realScale.ts: downtown in the north down to the outlets past the Beltway. The drawing itself, and the maps that follow Lou, go as far as the game does. */
const BOX = { minX: -1700, maxX: 3840, minZ: -7000, maxZ: 7200 };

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

const flat = (pts) => pts.flatMap(([x, z]) => [Math.round(x), Math.round(z)]);
const size = (ring) => Math.abs(ring.reduce((sum, [x, z], i) => sum + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * z, 0)) / 2;

const WIDTH = { motorway: 14, trunk: 14, primary: 11, secondary: 9, tertiary: 8, residential: 7, unclassified: 7 };
// the roads past the border (edgePlan.ts) are drawn as they are laid, the map's own where a tile lays them
const edge = JSON.parse(readFileSync('data/street/edge-roads.json', 'utf8'));
const laid = new Map([...WAYS.filter((w) => w.pts.some(([x, z]) => onRoadTile(x, z))), ...edge.ways].map((w) => [w.id, w]));
/** What people call it: a street without its side of town ("South Las Vegas Boulevard"), a freeway by its number. */
const called = ({ cls, tags }) => {
  if (/^motorway/.test(cls)) return tags.ref ? tags.ref.split(';')[0].trim().replace(' ', '-') : tags.name;
  return tags.name?.replace(/^(North|South|East|West) (?=.+ )/, '');
};
const streets = [];
const nameAt = (w) => {
  const name = called(w);
  if (!name) return [];
  if (!streets.includes(name)) streets.push(name);
  return [streets.indexOf(name)];
};
const roads = [...laid.values()]
  .filter((w) => w.k === 'road')
  .map((w) => [w.cls.replace(/_link$/, ''), w])
  .filter(([cls]) => cls in WIDTH)
  .map(([cls, w]) => [Number(w.tags.lanes) ? Math.min(28, Math.round(3.6 * Number(w.tags.lanes))) : WIDTH[cls], flat(thin(w.pts, 2)), ...nameAt(w)]);

// (the harbour round New York-New York's statue is a lawn since 2013; the map still has it as water)
const areas = read('areas', 'areas').filter((a) => a.id !== 'way/115544403');
function rings(kinds, least) {
  return [...areas, ...ADDED_LOTS, ...ADDED_LAWNS, ...PLANTED]
    .filter((a) => kinds.includes(a.k))
    .flatMap((a) => a.polys.map((p) => p.o))
    .filter((r) => size(r) >= least && onGround(...centroid(r)))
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
// (over them the taxiways' and the runways' own lines, so that whoever taxis or lands there sees where he is)
const taxi = airport.taxiways.map((t) => [t.w, flat(thin(t.pts, 2))]);
const runways = airport.runways.map((r) => [r.width, flat([r.a, r.b])]);
const airfield = [...airport.runways.map(strip), ...airport.aprons.map((a) => a.ring ?? a)].map(flat);

const drawn = { roads, water: rings(['water'], 150), green: rings(['grass', 'golf'], 2500), lots: [...airfield, ...rings(['parking'], 2500)], buildings: rings(['building'], 400), taxi, runways, airfield: flat(thin(airport.boundary, 4)), streets };
/** How far the drawing goes: [minX, minZ, maxX, maxZ], to the next hundred metres. */
const reach = [Infinity, Infinity, -Infinity, -Infinity];
for (const pts of [...roads.map(([, p]) => p), ...drawn.buildings]) pts.forEach((v, i) => {
  reach[i % 2] = Math.min(reach[i % 2], Math.floor(v / 100) * 100);
  reach[2 + (i % 2)] = Math.max(reach[2 + (i % 2)], Math.ceil(v / 100) * 100);
});
const data = { box: [BOX.minX, BOX.minZ, BOX.maxX, BOX.maxZ], reach, ...drawn };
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
  // the footbridge between Town Square Park's two ponds (src/districts/townSquareParkPlan.ts)
  [-373.3, 5187, -365.5, 5175.4, 1.6, 0.1],
  // the stone bridge before the Wynn's waterfalls (wynnFalls.district.ts)
  [394.6, -1244, 394.6, -1229.4, 1.9, 0.1],
  // the Cosmopolitan's casino, under the Boulevard Pool and a hot tub on its roof (insideCosmo.district.ts), and Planet Hollywood's, under the hotel's pool (insidePlanet.district.ts)
  [-73.6, 546, -73.6, 558, 13, -0.5],
  [-112.2, 579.9, -112.1, 579.9, 5, -0.5],
  [47.4, 574, 47.4, 582, 17.5, -0.5],
  // the Venetian's second hall, under the pools on its roof (insideVenetian.district.ts)
  [270, -841, 270, -801, 12.5, -0.5],
);
const water = JSON.stringify({ bodies, cross });
writeFileSync('public/realwater.json', water);
console.log(`water bodies ${bodies.length}, crossings ${cross.length} | ${Math.round(water.length / 1024)} KB`);
