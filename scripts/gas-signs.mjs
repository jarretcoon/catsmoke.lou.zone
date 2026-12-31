// node --max-old-space-size=8000 scripts/gas-signs.mjs: writes data/street/gas-signs.json, where the price board of every gas station stands: by the widest street
// near its canopy, a little back from the curb, clear of houses, lanes and water, its edge to the street so that drivers read it.
import fs from 'node:fs';
import { areasOf, streetsOf } from '../src/metro/cells.ts';
import { ringsAt } from '../src/world/buildingGen.ts';
import { isCanopy, stationOf } from '../src/world/gasPlan.ts';
import { solidsOf } from '../checks/unit/lib/districts-headless.mjs';
import { eastRoadsIn, pavement, roadsIn } from '../checks/unit/lib/paved.mjs';

const BACK = 3.6; // from the edge of the street to the middle of the board
const { game } = await solidsOf(['insidePetHospital'], '?district=strip&map=real', ['districts/laneClear.ts']);
const out = new Map();
let all = 0;

/** `road` (x, z, r): a lane within r metres. */
function boardFor(a, road, walls, wet) {
  const s = stationOf(a.polys[0].o, a.tags, () => false);
  if (!s) return null;
  const free = (x, z) => {
    for (let q = -1.6; q <= 1.61; q += 0.8) for (let w = -1.6; w <= 1.61; w += 0.8) if (walls(x + q, z + w) || wet(x + q, z + w)) return false;
    const [u, v] = [(x - s.x) * s.dx + (z - s.z) * s.dz, (z - s.z) * s.dx - (x - s.x) * s.dz];
    return !road(x, z, 1.5) && (Math.abs(u) > s.long / 2 + 3 || Math.abs(v) > s.wide / 2 + 3);
  };
  const hit = (x, z, dx, dz) => {
    for (let r = 0; r < 70; r += 0.5) if (road(x + dx * r, z + dz * r, 0)) return r;
    return Infinity;
  };
  let best = null;
  for (let k = 0; k < 32; k++) {
    let [dx, dz] = [Math.cos((k * Math.PI) / 16), Math.sin((k * Math.PI) / 16)];
    let r = hit(s.x, s.z, dx, dz);
    if (r === Infinity) continue;
    // square to the street: two looks side by side say how its edge lies
    const [r0, r1] = [-4, 4].map((o) => hit(s.x - dz * o, s.z + dx * o, dx, dz));
    const turn = Math.atan2(r1 - r0, 8);
    if (Math.abs(turn) < 0.6) {
      [dx, dz] = [dx * Math.cos(turn) + dz * Math.sin(turn), dz * Math.cos(turn) - dx * Math.sin(turn)];
      r = hit(s.x, s.z, dx, dz);
      if (r === Infinity) continue;
    }
    const [x, z] = [s.x + dx * (r - BACK), s.z + dz * (r - BACK)];
    if (!free(x, z)) continue;
    let wide = 0;
    for (let d = 0.5; d < 40; d += 0.5) if (road(s.x + dx * (r + d), s.z + dz * (r + d), 0)) wide += 0.5;
    const score = wide - r * 0.25;
    if (!best || score > best.score) best = { score, x, z, yaw: Math.atan2(-dz, dx) };
  }
  return best;
}
const keep = (a, p) => p && out.set(a.id, [a.id, Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100, Math.round(p.yaw * 1000) / 1000]);

for (const f of fs.readdirSync('data/metro').filter((q) => /^c-?\d/.test(q)).sort()) {
  const file = JSON.parse(fs.readFileSync(`data/metro/${f}`, 'utf8'));
  const areas = areasOf(file);
  const mine = areas.filter(isCanopy);
  if (!mine.length) continue;
  const rings = (want) => areas.filter((a) => want(a.k)).flatMap((a) => a.polys.map((p) => p.o));
  const [walls, wet] = [ringsAt(rings((k) => k === 'building' || k === 'part')), ringsAt(rings((k) => k === 'water'))];
  const road = game.lanesOf([streetsOf(file)]);
  for (const a of mine) {
    all++;
    keep(a, boardFor(a, (x, z, r) => road.paved(x, z, r), walls, wet));
  }
}
// the map laid by hand: the Strip, the airport's streets, the Strat, downtown
const near = ['south', 'strip', 'strat', 'downtown'].flatMap((d) => fs.readdirSync(`data/osm/areas/${d}`).filter((q) => /^e.*json$/.test(q)).flatMap((q) => JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${q}`, 'utf8')).areas ?? []));
const solid = ringsAt(near.filter((a) => a.k === 'building' || a.k === 'part').flatMap((a) => a.polys.map((p) => p.o)));
for (const a of [...new Map(near.filter(isCanopy).map((q) => [q.id, q])).values()]) {
  if (out.has(a.id)) continue;
  all++;
  const [xs, zs] = [a.polys[0].o.map((p) => p[0]), a.polys[0].o.map((p) => p[1])];
  const box = [Math.min(...xs) - 90, Math.max(...xs) + 90, Math.min(...zs) - 90, Math.max(...zs) + 90];
  const paved = pavement([...roadsIn(...box), ...eastRoadsIn(...box)]);
  const at = (x, z) => paved(x, z).some((y) => y < 1);
  keep(a, boardFor(a, (x, z, r) => at(x, z) || (r > 0 && [[r, 0], [-r, 0], [0, r], [0, -r]].some(([p, q]) => at(x + p, z + q))), solid, () => false));
}
const rows = [...out.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
fs.writeFileSync('data/street/gas-signs.json', `${JSON.stringify({ _license: '© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright', signs: rows }).replaceAll('],[', '],\n[')}\n`);
console.log(`${all} gas stations, ${rows.length} boards`);
process.exit(0);
