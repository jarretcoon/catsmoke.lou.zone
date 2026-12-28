// Where the driveways end at the walls of the car parks nobody drew by hand: their ways in (src/districts/garageFronts.ts), worked out from the map once and kept
// in data/street/garage-doors.json: garage -> [x, z, the way out of it (nx, nz), half its width, 1 where a lane goes on inside]. World metres. `node scripts/garage-doors.mjs`
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HERO_IDS } from '../src/districts/heroIds.ts';
import { LANDMARKS } from '../src/districts/airportPlan.ts';
import { straight } from '../src/districts/garageFronts.ts';
import { cleanRing, inRing } from '../src/world/buildingGen.ts';
import { isPlainGarage, plan } from '../src/world/realBuildings.ts';

export const DOORS = 'data/street/garage-doors.json';
const FOLDERS = ['downtown', 'south', 'strip', 'strat'];
/** Half a way in: a lane and what lines it (src/districts/laneOpenings.ts). */
const HALF_M = 1.85;
const r2 = (v) => Math.round(v * 100) / 100;

function read(kind, key) {
  const all = new Map();
  for (const d of FOLDERS) for (const f of fs.readdirSync(`data/osm/${kind}/${d}`).sort()) for (const a of JSON.parse(fs.readFileSync(path.join('data/osm', kind, d, f), 'utf8'))[key] ?? []) all.set(a.id, a);
  return [...all.values()];
}

/** (the airport draws its own: airportTerminals.ts) */
export function garages() {
  return plan(read('areas', 'areas').filter((a) => !LANDMARKS[a.id]), () => true, HERO_IDS).groups.filter(isPlainGarage);
}

export function doors() {
  const ends = [];
  for (const w of read('chunks', 'ways')) if (w.k === 'road') for (const [e, from] of [[w.pts[0], w.pts[1]], [w.pts.at(-1), w.pts.at(-2)]]) ends.push({ e, from });
  const out = {};
  for (const g of garages()) {
    const found = [];
    for (const o of g.area.polys.map((p) => straight(cleanRing(p.o)))) for (let i = 0; i < o.length; i++) {
      const [a, b] = [o[i], o[(i + 1) % o.length]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 5.4) continue;
      const [ux, uz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      let [nx, nz] = [uz, -ux];
      if (inRing([(a[0] + b[0]) / 2 + nx * 0.4, (a[1] + b[1]) / 2 + nz * 0.4], o)) [nx, nz] = [-nx, -nz];
      const [at, inner] = [[], []];
      for (const { e, from } of ends) {
        const [dx, dz] = [e[0] - a[0], e[1] - a[1]];
        const u = dx * ux + dz * uz;
        if (u < 0 || u > len || Math.abs(dx * nx + dz * nz) > 0.6) continue;
        // (not along the wall; one that comes from inside goes on in there)
        const [fx, fz] = [from[0] - e[0], from[1] - e[1]];
        const out = (fx * nx + fz * nz) / (Math.hypot(fx, fz) || 1);
        if (Math.abs(out) > 0.35) at.push(u), out < 0 && inner.push(u);
      }
      at.sort((p, q) => p - q);
      // ways that end side by side share one door; between two doors there is room for a pier each
      for (let k = 0; k < at.length;) {
        let j = k;
        while (j + 1 < at.length && (at[j + 1] - at[j] < 5.4 || (at[j + 1] - at[j] < 6.5 && at[j + 1] - at[k] < 9))) j++;
        const from = Math.max(0.9, at[k] - (k ? Math.min(HALF_M, (at[k] - at[k - 1] - 1.6) / 2) : HALF_M));
        const to = Math.min(len - 0.9, at[j] + (j + 1 < at.length ? Math.min(HALF_M, (at[j + 1] - at[j] - 1.6) / 2) : HALF_M));
        const [mid, half] = [(from + to) / 2, (to - from) / 2];
        if (half > 1.7) found.push([r2(a[0] + ux * mid), r2(a[1] + uz * mid), r2(nx), r2(nz), r2(half), ...(inner.some((u) => u > from && u < to) ? [1] : [])]);
        k = j + 1;
      }
    }
    if (found.length) out[g.area.id] = found;
  }
  return out;
}
export const doorsText = (d) => `{\n${Object.keys(d).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(d[k])}`).join(',\n')}\n}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = doors();
  fs.writeFileSync(DOORS, doorsText(d));
  console.log(`${Object.keys(d).length} car parks, ${Object.values(d).flat().length} ways in`);
}
