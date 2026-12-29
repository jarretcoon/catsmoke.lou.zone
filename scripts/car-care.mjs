// node --max-old-space-size=6000 scripts/car-care.mjs: writes data/street/car-care.json, the car washes and repair shops of the valley (data/metro) that can be driven into
// (src/metro/carCarePlan.ts says which: a front with room before it, and for a wash the same at the other end).
import fs from 'node:fs';
import { areasOf, streetsOf } from '../src/metro/cells.ts';
import { careOf } from '../src/metro/carCarePlan.ts';
import { ringsAt } from '../src/world/buildingGen.ts';
import { solidsOf } from '../checks/unit/lib/districts-headless.mjs';

const { game } = await solidsOf(['insidePetHospital'], '?district=strip&map=real', ['districts/laneClear.ts']);
const out = [];
const seen = { wash: 0, shop: 0 };
for (const f of fs.readdirSync('data/metro').filter((q) => /^c-?\d/.test(q)).sort()) {
  const file = JSON.parse(fs.readFileSync(`data/metro/${f}`, 'utf8'));
  const areas = areasOf(file);
  const mine = areas.filter((a) => a.k === 'building' && (a.tags.amenity === 'car_wash' || a.tags.shop === 'car_repair'));
  if (!mine.length) continue;
  const rings = (want) => areas.filter((a) => want(a.k)).flatMap((a) => a.polys.map((p) => p.o));
  const [walls, wet] = [ringsAt(rings((k) => k === 'building' || k === 'part')), ringsAt(rings((k) => k === 'water'))];
  const road = game.lanesOf([streetsOf(file)]);
  for (const a of mine) {
    seen[a.tags.amenity === 'car_wash' ? 'wash' : 'shop']++;
    const p = careOf(a, (x, z) => !walls(x, z) && !wet(x, z), (x, z, r) => road.paved(x, z, r));
    if (p) out.push([p.kind === 'wash' ? 0 : 1, a.id, p.name.slice(0, 40), ...[p.x, p.z].map((v) => Math.round(v * 100) / 100), Math.round(p.yaw * 10000) / 10000, ...[p.wide, p.deep].map((v) => Math.round(v * 100) / 100), p.before, p.behind, p.open ? 1 : 0]);
  }
}
const once = [...new Map(out.map((q) => [q[1], q])).values()].sort((a, b) => a[0] - b[0] || a[3] - b[3] || a[4] - b[4]);
fs.writeFileSync('data/street/car-care.json', `${JSON.stringify({ _license: '© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright', spots: once }).replaceAll('],[', '],\n[')}\n`);
console.log(`${seen.wash} washes and ${seen.shop} shops on the map; to drive into: ${once.filter((q) => !q[0]).length} washes, ${once.filter((q) => q[0]).length} shops`);
process.exit(0);
