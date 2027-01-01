// The houses of the neighbourhoods the map has streets for and nothing else (src/districts/lostGround.ts): along the real streets, on lots as wide as the photographs show them, clear of
// what is mapped. Writes data/street/lost-homes.json.   node scripts/lost-homes.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME_BOXES, LOST_WORKS } from '../src/districts/lostGround.ts';
import { oneOwner } from '../src/districts/stripTiles.ts';
import { inRing } from '../src/world/buildingGen.ts';
import { streetLines } from '../src/world/roadgen/build.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const HOMES = path.join(ROOT, 'data', 'street', 'lost-homes.json');
const LOT = 16.4;
const list = (d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => /^e.*json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, d, f), 'utf8')));
const chance = (x, z, n) => { const v = Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
const crosses = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
const overlap = (p, q) => inRing(p[0], q) || inRing(q[0], p) || p.some((a, i) => q.some((c, j) => crosses(a, p[(i + 1) % p.length], c, q[(j + 1) % q.length])));

export function lostHomes() {
  const chunks = oneOwner(list('data/osm/chunks/south'), list('data/osm/chunks/strip'));
  const kinds = new Map(chunks.flatMap((c) => c.ways).map((w) => [w.id, w.cls]));
  const areas = [...new Map([...list('data/osm/areas/south'), ...list('data/osm/areas/strip')].flatMap((f) => f.areas ?? []).concat(LOST_WORKS).map((a) => [a.id, a])).values()];
  const out = [];
  for (const [x0, z0, x1, z1] of HOME_BOXES) {
    const inside = (p) => p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1;
    const taken = areas.flatMap((a) => a.polys.map((p) => p.o)).filter((o) => o.some(([x, z]) => x > x0 - 40 && x < x1 + 40 && z > z0 - 40 && z < z1 + 40));
    const lines = streetLines([{ id: 'south', chunks }], [x0 - 60, z0 - 60, x1 + 60, z1 + 60]);
    const onStreet = (x, z, keep) => lines.some(([ax, az, bx, bz, half]) => { const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < half + keep; });
    // the streets' pieces end to end, so that the lots keep their step round a bend
    const runs = new Map();
    for (const [ax, az, bx, bz, half, way] of lines) if (/^(residential|living_street|tertiary)$/.test(kinds.get(way) ?? '')) (runs.get(way) ?? runs.set(way, []).get(way)).push([ax, az, bx, bz, half]);
    for (const way of [...runs.keys()].sort((a, b) => a - b)) for (const side of [-1, 1]) {
      let left = LOT / 2;
      for (const [ax, az, bx, bz, half] of runs.get(way)) {
        const l = Math.hypot(bx - ax, bz - az);
        if (!l) continue;
        const d = [(bx - ax) / l, (bz - az) / l];
        let s = left;
        for (; s < l; s += LOT) {
          const [ex, ez] = [ax + d[0] * s, az + d[1] * s];
          const wide = LOT - 3 - chance(ex, ez, side) * 1.6;
          const deep = 12.5 + chance(ex, ez, 4 + side) * 4;
          const n = [-d[1] * side, d[0] * side];
          const off = half + 6 + chance(ex, ez, 8 + side) * 1.5 + deep / 2;
          const [x, z] = [ex + n[0] * off, ez + n[1] * off];
          const ring = (w, e) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (d[0] * u * w) / 2 + (n[0] * v * e) / 2, z + (d[1] * u * w) / 2 + (n[1] * v * e) / 2]);
          const room = ring(wide + 2, deep + 3);
          if (!room.every(inside) || taken.some((o) => overlap(room, o))) continue;
          if ([...room, [x, z], ...room.map((p, i) => [(p[0] + room[(i + 1) % 4][0]) / 2, (p[1] + room[(i + 1) % 4][1]) / 2])].some(([a, b]) => onStreet(a, b, 3.2))) continue;
          taken.push(ring(wide + 1, deep + 1));
          out.push([x, z, (Math.atan2(d[1], d[0]) * 180) / Math.PI, wide, deep].map((v) => Math.round(v * 10) / 10));
        }
        left = s - l;
      }
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const homes = lostHomes();
  const text = `[\n${homes.map((h) => JSON.stringify(h)).join(',\n')}\n]\n`;
  if (process.argv.includes('--check')) { if (fs.readFileSync(HOMES, 'utf8').replace(/\r\n/g, '\n') !== text) { console.error('lost-homes.json is out of date'); process.exit(1); } } else fs.writeFileSync(HOMES, text);
  console.log(`${homes.length} houses`);
}
