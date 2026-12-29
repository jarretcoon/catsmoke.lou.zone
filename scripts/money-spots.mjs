// node scripts/money-spots.mjs <folder of the valley's raw OpenStreetMap files>: writes data/street/money-spots.json, the front doors of the real banks and car dealers.
// A door goes on the wall that faces the nearest street with a name, where nothing else stands before it.
import fs from 'node:fs';
import path from 'node:path';
import { loadFrame, toWorld } from './osm-frame.mjs';

const dir = process.argv[2];
const frame = await loadFrame();
const at = (p) => {
  const w = toWorld(frame, p.lon, p.lat);
  return [w.x ?? w[0], w.z ?? w[1]];
};
const read = (kind) => fs.readdirSync(dir).filter((f) => f.startsWith(`${kind}_`)).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).elements ?? []);
const NOT = /repair|moneytree|payday|title loan|check cash|coin cloud|carvana|cannae holdings|parts|collision|auto body/i;
const spots = [], houses = new Map(), key = (x, z) => `${Math.floor(x / 60)},${Math.floor(z / 60)}`;
for (const e of read('buildings')) {
  const g = e.geometry ?? e.members?.find((m) => m.role === 'outer')?.geometry;
  if (!g || g.length < 4) continue;
  const t = e.tags ?? {}, r = g.map(at), k = t.amenity === 'bank' ? 'bank' : t.shop === 'car' ? 'dealer' : null;
  const b = { id: `${e.type}/${e.id}`, r };
  for (const [x, z] of r) {
    const q = key(x, z);
    if (!houses.has(q)) houses.set(q, new Set());
    houses.get(q).add(b);
  }
  const name = t.name ?? t.brand;
  if (k && name && !NOT.test(name)) spots.push({ k, n: name.slice(0, 40), b });
}
const MAIN = /^(motorway|trunk|primary|secondary|tertiary|residential|unclassified)$/;
const roads = new Map();
for (const e of read('roads')) {
  if (!e.tags?.name || !MAIN.test(e.tags.highway ?? '') || !e.geometry) continue;
  const r = e.geometry.map(at);
  for (let i = 1; i < r.length; i++) {
    const [a, b] = [r[i - 1], r[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12));
    for (let j = 0; j <= n; j++) {
      const p = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n], q = key(...p);
      if (!roads.has(q)) roads.set(q, []);
      roads.get(q).push(p);
    }
  }
}
const inside = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
const near = (map, x, z, reach) => {
  const out = [];
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) out.push(...(map.get(key(x + i * 60, z + j * 60)) ?? []));
  return out;
};
const out = [];
for (const s of spots) {
  const r = s.b.r;
  let best = null;
  for (let i = 1; i < r.length; i++) {
    const [ax, az] = r[i - 1], [bx, bz] = r[i], len = Math.hypot(bx - ax, bz - az);
    if (len < 5) continue;
    const x = (ax + bx) / 2, z = (az + bz) / 2;
    let nx = (bz - az) / len, nz = -(bx - ax) / len;
    if (inside(r, x + nx * 0.4, z + nz * 0.4)) [nx, nz] = [-nx, -nz];
    if ([0.8, 1.6, 3].some((d) => near(houses, x, z, 1).some((h) => inside(h.r, x + nx * d, z + nz * d)))) continue;
    for (const [px, pz] of near(roads, x, z, 3)) {
      const d = Math.hypot(px - x, pz - z), facing = ((px - x) * nx + (pz - z) * nz) / (d || 1);
      if (facing < 0.75) continue;
      const score = d - Math.min(len, 30);
      if (!best || score < best.score) best = { score, x, z, nx, nz };
    }
  }
  if (best) out.push([s.k === 'bank' ? 0 : 1, s.n, Math.round(best.x * 100) / 100, Math.round(best.z * 100) / 100, Math.round(Math.atan2(best.nx, best.nz) * 1000) / 1000]);
}
out.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[3] - b[3]);
fs.writeFileSync('data/street/money-spots.json', JSON.stringify({ _license: '© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright', spots: out }).replaceAll('],[', '],\n[') + '\n');
console.log(`${spots.length} found, ${out.length} with a door: ${out.filter((q) => !q[0]).length} banks, ${out.filter((q) => q[0]).length} dealers`);
