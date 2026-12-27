// The streets that fell between two downloads: the Strip's northern one (data/osm/chunks/strat) ends 80 yards short of where the Strip's road tiles do and
// downtown's begin, and Las Vegas Boulevard, Wyoming Avenue and ninety others were not drawn in the gap. This copies the ways of downtown's cells that reach
// into the Strip's tiles, with the lights and crossings on them, to data/osm/chunks/strat/e_seam.json, which everything that reads the strat cells reads with them.
//   node scripts/osm-seam.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { stripTiles } from '../src/districts/stripTiles.ts';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const DIR = `${ROOT}data/osm/chunks`;
export const SEAM = 'e_seam.json';
const cells = (d) => fs.readdirSync(`${DIR}/${d}`).filter((f) => /^e.*\.json$/.test(f) && f !== SEAM).sort().map((f) => ({ f, c: JSON.parse(fs.readFileSync(`${DIR}/${d}/${f}`, 'utf8')) }));

/** The cell file's text: what the committed one has to be (checks/unit/seam.test.mjs). */
export function seam() {
  const tiles = stripTiles(5700);
  const inTile = (x, z) => tiles.some((t) => x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1);
  const reaches = (w) => w.pts.some(([bx, bz], i) => {
    if (!i) return false;
    const [ax, az] = w.pts[i - 1];
    for (let k = 0; k <= 10; k++) if (inTile(ax + ((bx - ax) * k) / 10, az + ((bz - az) * k) / 10)) return true;
    return false;
  });
  const had = ['south', 'strip', 'strat'].flatMap(cells);
  const ways = new Set(had.flatMap(({ c }) => c.ways.map((w) => w.id)));
  const nodes = new Set(had.flatMap(({ c }) => c.nodes.map((n) => n.id)));
  // (the freeway's link to downtown is with the roads that leave the map: scripts/edge-roads.mjs)
  for (const id of JSON.parse(fs.readFileSync(`${ROOT}data/street/edge-roads.json`, 'utf8')).inner) ways.add(id);
  const from = cells('downtown');
  const mine = from.flatMap(({ c }) => c.ways).filter((w) => !ways.has(w.id) && reaches(w)).sort((p, q) => p.id - q.id);
  const on = new Set(mine.flatMap((w) => w.nodes));
  const marks = [...new Map(from.flatMap(({ c }) => c.nodes).filter((n) => on.has(n.id) && !nodes.has(n.id)).map((n) => [n.id, n])).values()].sort((p, q) => p.id - q.id);
  const sha = crypto.createHash('sha256').update(JSON.stringify([mine, marks])).digest('hex');
  return [
    '{',
    `  "_license": ${JSON.stringify(from[0].c._license)},`,
    `  "_source": {"script":"scripts/osm-seam.mjs","cells":"data/osm/chunks/downtown","digest":"${sha}"},`,
    '  "format": 1,',
    '  "ways": [',
    mine.map((w) => `    ${JSON.stringify(w)}`).join(',\n'),
    '  ],',
    '  "nodes": [',
    marks.map((n) => `    ${JSON.stringify(n)}`).join(',\n'),
    '  ]',
    '}',
    '',
  ].join('\n');
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const text = seam();
  fs.writeFileSync(`${DIR}/strat/${SEAM}`, text);
  const { ways, nodes } = JSON.parse(text);
  console.log(`${ways.length} ways and ${nodes.length} lights and crossings, ${(text.length / 1024).toFixed(0)} KB`);
}
