// The ground round the Boulevard's stand-alone shops, motels and halls south of Mandalay Bay, where the map has the building and says nothing of its lot: asphalt as far as
// a lot goes, worked out as the valley's is (metro-aprons.mjs). The land between is desert. Writes data/street/shop-yards.json, [outline, ...holes] each a list of x and z
// by turns; src/districts/addedLots.ts lays them.   node scripts/shop-yards.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADDED_LAWNS, ADDED_LOTS } from '../src/districts/addedLots.ts';
import { forecourtArea } from '../src/districts/forecourts.ts';
import { ownsGround } from '../src/districts/heroIds.ts';
import { oneOwner } from '../src/districts/stripTiles.ts';
import { elongation, isHome, polyArea } from '../src/world/buildingGen.ts';
import { streetLines } from '../src/world/roadgen/build.ts';
import { aprons } from './metro-aprons.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const YARDS = path.join(ROOT, 'data', 'street', 'shop-yards.json');
/** Where the ground between the lots is sand, world metres. */
const BOX = { x0: -420, x1: 480, z0: 2660, z1: 4940 };
const TILE = 300;
/** Mandalay Bay lays its own ground. */
const RESORT = { x1: 0, z1: 3150 };
/** How far a lot goes past the walls; a small house's not as far. */
const REACH = 19;
const SMALL_M2 = 260;
const LEAST_M2 = 110;

const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const list = (d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => /^e.*json$/.test(f)).sort().map((f) => json(`${d}/${f}`));

export function shopYards() {
  const own = ['forecourts', 'forecourts-south', 'forecourts-airport'].flatMap((f) => json(`data/street/${f}.json`)).map(forecourtArea);
  const areas = [...new Map([...['south', 'strip'].flatMap((s) => list(`data/osm/areas/${s}`)).flatMap((f) => f.areas ?? []), ...own, ...ADDED_LOTS, ...ADDED_LAWNS].map((a) => [a.id, a])).values()];
  const near = (o, past = 40) => o.some(([x, z]) => x > BOX.x0 - past && x < BOX.x1 + past && z > BOX.z0 - past && z < BOX.z1 + past);
  const closed = [];
  const bare = [];
  for (const a of areas) for (const p of a.polys) {
    if (!near(p.o) || p.o.every(([x, z]) => x < RESORT.x1 && z < RESORT.z1)) continue;
    if (a.k !== 'building' && a.k !== 'part') { closed.push(p.o); continue; }
    const size = polyArea(p);
    if (ownsGround(a.id)) { closed.push(p.o); continue; }
    if (a.k === 'part' || size < LEAST_M2 || isHome(a, size, elongation(p.o))) continue;
    // the lot: the box round it, turned the way its longest wall runs
    const [, q, r] = p.o.reduce((best, s, i) => { const t = p.o[(i + 1) % p.o.length]; const l = Math.hypot(t[0] - s[0], t[1] - s[1]); return l > best[0] ? [l, s, t] : best; }, [0, null, null]);
    const l = Math.hypot(r[0] - q[0], r[1] - q[1]);
    const [ux, uz] = [(r[0] - q[0]) / l, (r[1] - q[1]) / l];
    const us = p.o.map(([x, z]) => x * ux + z * uz);
    const vs = p.o.map(([x, z]) => z * ux - x * uz);
    const m = size < SMALL_M2 ? REACH * 0.65 : REACH;
    const [u0, u1, v0, v1] = [Math.min(...us) - m, Math.max(...us) + m, Math.min(...vs) - m, Math.max(...vs) + m];
    bare.push([p.o, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [u * ux - v * uz, u * uz + v * ux])]);
  }
  closed.push(json('data/osm/airport.json').boundary);
  const chunks = oneOwner(list('data/osm/chunks/south'), list('data/osm/chunks/strip'));
  // streets, a step under their walks' far edge (a drive through a lot is part of it)
  for (const [ax, az, bx, bz, half] of streetLines([{ id: 'south', chunks }], [BOX.x0 - 60, BOX.z0 - 60, BOX.x1 + 60, BOX.z1 + 60])) {
    const l = Math.hypot(bx - ax, bz - az) || 1;
    const h = half + 1.6;
    const [ux, uz] = [((bx - ax) / l) * h, ((bz - az) / l) * h];
    closed.push([[ax - ux - uz, az - uz + ux], [bx + ux - uz, bz + uz + ux], [bx + ux + uz, bz + uz - ux], [ax - ux + uz, az - uz - ux]]);
  }
  const out = [];
  for (let z = BOX.z0; z < BOX.z1; z += TILE) for (let x = BOX.x0; x < BOX.x1; x += TILE) {
    const box = { x0: x, x1: x + TILE, z0: z, z1: Math.min(BOX.z1, z + TILE) };
    const mine = bare.filter(([, lot]) => lot.some(([a, b]) => a > box.x0 - 34 && a < box.x1 + 34 && b > box.z0 - 34 && b < box.z1 + 34));
    for (const p of aprons(box, mine, closed)) out.push([p.o, ...p.h].map((r) => r.flatMap(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10])));
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const yards = shopYards();
  const text = `[\n${yards.map((y) => JSON.stringify(y)).join(',\n')}\n]\n`;
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(YARDS, 'utf8').replace(/\r\n/g, '\n') !== text) { console.error('shop-yards.json is out of date'); process.exit(1); }
  } else fs.writeFileSync(YARDS, text);
  console.log(`${yards.length} yards, ${Math.round(text.length / 1024)} KB`);
}
