// bun run build:check && node scripts/osm-landmark-solids.mjs
// Where the hand-built landmarks stand in the Strip's walking paths. Each hero district is built in the check build and every surface
// at body height inside a path is noted on a 0.8 m grid; the result is src/districts/landmarkSolids.ts, which stripRoads hands to
// steerClear so that walkers go round. Run it again when a landmark's ground floor or the walking paths change.
import fs from 'node:fs';
import path from 'node:path';
import { pathsOf } from '../src/world/roadgen/paths.ts';
import * as R from '../src/world/realScale.ts';
import { atResortFronts } from '../src/world/resortFronts.ts';
import { openRebuildLab } from './rebuild-lab.mjs';

const CELL = 0.8;
const read = (dir, re) => fs.readdirSync(dir).filter((n) => re.test(n)).sort().map((n) => JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')));
const south = read('data/osm/chunks/south', /^e[-+](00|01)_n\+(00|01|02)\.json$/);
const north = read('data/osm/chunks/strip', /^e.*\.json$/);
const ways = new Set(south.flatMap((c) => c.ways.map((w) => w.id)));
const nodes = new Set(south.flatMap((c) => c.nodes.map((n) => n.id)));
const chunks = [...south, ...north.map((c) => ({ ...c, ways: c.ways.filter((w) => !ways.has(w.id)), nodes: c.nodes.filter((n) => !nodes.has(n.id)) }))];
const walks = atResortFronts(pathsOf({ sets: [{ id: 'south', chunks }], ground: { y: R.y } }))
  .filter((w) => w.kind !== 'bridge')
  .map((w) => ({ p: w.points, h: Math.max(0, w.width - 0.8) / 2 + 0.35 }));

const flags = fs.readdirSync('checks/rebuild-lab').filter((n) => /^hero\w+\.json$/.test(n)).map((n) => n.slice(0, -5)).sort();
const cells = new Set();
/** One landmark's cells. A browser tab now and then dies loading a district: that one is tried again. */
async function cellsOf(flag, tries = 3) {
  let lab;
  try {
    lab = await openRebuildLab({ flag, gpu: true, extra: 'life=off' });
    const view = JSON.parse(fs.readFileSync(`checks/rebuild-lab/${flag}.json`, 'utf8')).views[0];
    await lab.view(view);
    const out = await lab.page.evaluate(
      ({ walks, CELL }) => {
        const grid = new Map();
        for (const w of walks)
          for (let i = 0; i + 3 < w.p.length; i += 2) {
            const [ax, az, bx, bz] = w.p.slice(i, i + 4);
            for (let cx = Math.floor((Math.min(ax, bx) - w.h) / 16); cx <= Math.floor((Math.max(ax, bx) + w.h) / 16); cx++)
              for (let cz = Math.floor((Math.min(az, bz) - w.h) / 16); cz <= Math.floor((Math.max(az, bz) + w.h) / 16); cz++) {
                const k = cx + ',' + cz;
                if (!grid.has(k)) grid.set(k, []);
                grid.get(k).push([ax, az, bx, bz, w.h]);
              }
          }
        const walked = (x, z) =>
          (grid.get(Math.floor(x / 16) + ',' + Math.floor(z / 16)) ?? []).some(([ax, az, bx, bz, h]) => {
            const dx = bx - ax;
            const dz = bz - az;
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
            return Math.hypot(x - ax - t * dx, z - az - t * dz) < h;
          });
        const g = window.__game;
        const out = new Set();
        g.scene.updateMatrixWorld(true);
        g.scene.traverse((o) => {
          if (!o.isMesh || !o.geometry?.attributes.position) return;
          let district = false;
          for (let p = o; p; p = p.parent) if ((p.name || '').startsWith('district:')) district = true;
          if (!district) return;
          const pos = o.geometry.attributes.position;
          const idx = o.geometry.index;
          const n = idx ? idx.count : pos.count;
          const m = o.matrixWorld.clone();
          const im = o.matrixWorld.clone();
          const a = o.position.clone();
          const b = o.position.clone();
          const c = o.position.clone();
          for (let j = 0; j < (o.isInstancedMesh ? o.count : 1); j++) {
            if (o.isInstancedMesh) {
              o.getMatrixAt(j, im);
              m.multiplyMatrices(o.matrixWorld, im);
            }
            for (let i = 0; i + 2 < n; i += 3) {
              for (const [k, v] of [[0, a], [1, b], [2, c]]) v.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(m);
              if (Math.max(a.y, b.y, c.y) < 0.4 || Math.min(a.y, b.y, c.y) > 1.7) continue;
              // nothing to sample unless its bounding box reaches a path
              let near = false;
              for (let cx = Math.floor(Math.min(a.x, b.x, c.x) / 16); !near && cx <= Math.floor(Math.max(a.x, b.x, c.x) / 16); cx++)
                for (let cz = Math.floor(Math.min(a.z, b.z, c.z) / 16); !near && cz <= Math.floor(Math.max(a.z, b.z, c.z) / 16); cz++) near = grid.has(cx + ',' + cz);
              if (!near) continue;
              const steps = Math.min(300, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELL / 2))));
              for (let s = 0; s <= steps; s++)
                for (let t = 0; t <= steps - s; t++) {
                  const u = s / steps;
                  const v = t / steps;
                  const w = 1 - u - v;
                  const y = a.y * w + b.y * u + c.y * v;
                  if (y < 0.4 || y > 1.7) continue;
                  const x = a.x * w + b.x * u + c.x * v;
                  const z = a.z * w + b.z * u + c.z * v;
                  if (walked(x, z)) out.add(Math.round(x / CELL) + ',' + Math.round(z / CELL));
                }
            }
          }
        });
        return [...out];
      },
      { walks, CELL },
    );
    return out;
  } catch (e) {
    if (tries > 1 && /crashed/.test(String(e))) return cellsOf(flag, tries - 1);
    throw e;
  } finally {
    await lab?.close().catch(() => {});
  }
}
for (const flag of flags) {
  const found = await cellsOf(flag);
  console.log(flag, found.length);
  for (const k of found) cells.add(k);
}

const at = [...cells].map((k) => k.split(',').map((v) => +(v * CELL).toFixed(1))).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
const rows = [];
for (let i = 0; i < at.length; i += 8) rows.push('  ' + at.slice(i, i + 8).map(([x, z]) => `${x}, ${z},`).join(' '));
fs.writeFileSync(
  'src/districts/landmarkSolids.ts',
  `// Written by scripts/osm-landmark-solids.mjs: do not edit by hand. x, z pairs (world metres) where a hand-built landmark stands in a walking path.
export const LANDMARK_SOLIDS: readonly number[] = [
${rows.join('\n')}
];
`,
);
console.log('cells', at.length);
