// node scripts/metro-fetch.mjs <cache dir> : the whole Las Vegas valley from OpenStreetMap, for scripts/metro-map.mjs. Run by hand, never from CI: 25 boxes, four questions each
// (roads, signals and stops, what the land is used for, building outlines), one request at a time with a pause between them, to a public Overpass server. What is there already is kept.
// The answers are © OpenStreetMap contributors, ODbL 1.0 (data/osm/NOTICE.md).
import fs from 'node:fs';
import path from 'node:path';
import { VALLEY } from './metro-box.mjs';

const [ROWS, COLS] = [5, 5];
// (private.coffee's server is open to any project; the main one, overpass-api.de, is for small one-off questions only: do not ask it for a valley)
const URL_ = 'https://overpass.private.coffee/api/interpreter';
const ROADS = 'way[highway~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street)(_link)?$"]';
const ASK = {
  roads: `${ROADS}; out body geom qt;`,
  // (every one in the box; metro-map.mjs keeps those on a street it has)
  nodes: `node[highway~"^(traffic_signals|stop|crossing|give_way|turning_circle|turning_loop|motorway_junction)$"]; out body qt;`,
  land: '(way[landuse]; way[leisure]; way[natural~"^(water|wetland|scrub|sand|wood)$"]; way[amenity~"^(school|college|university|hospital|parking)$"]; way[aeroway~"^(aerodrome|runway|taxiway|apron)$"]; way[railway=rail]; relation[landuse]; relation[leisure]; relation[natural=water]; relation[amenity~"^(school|hospital)$"];); out body geom qt;',
  buildings: '(way[building]; relation[building];); out body geom qt;',
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const dir = process.argv[2];
if (!dir) throw new Error('usage: node scripts/metro-fetch.mjs <cache dir>');
fs.mkdirSync(dir, { recursive: true });
const [s0, w0, n0, e0] = VALLEY;
let bytes = 0;
for (const [kind, ask] of Object.entries(ASK)) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const file = path.join(dir, `${kind}_r${r}_c${c}.json`);
  if (fs.existsSync(file)) continue;
  const box = [s0 + ((n0 - s0) * r) / ROWS, w0 + ((e0 - w0) * c) / COLS, s0 + ((n0 - s0) * (r + 1)) / ROWS, w0 + ((e0 - w0) * (c + 1)) / COLS].map((v) => v.toFixed(5)).join(',');
  for (let go = 1; ; go++) {
    try {
      const res = await fetch(URL_, { method: 'POST', headers: { 'User-Agent': 'map-reference/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: `data=${encodeURIComponent(`[out:json][timeout:120][maxsize:536870912][bbox:${box}];${ask}`)}` });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = JSON.parse(text);
      if (j.remark) throw new Error(j.remark.slice(0, 120));
      fs.writeFileSync(`${file}.part`, text);
      fs.renameSync(`${file}.part`, file);
      bytes += text.length;
      console.log(kind, r, c, j.elements.length, `${(text.length / 1e6).toFixed(1)} MB`);
      break;
    } catch (e) {
      if (go === 12) throw e;
      const down = String(e.message) === 'fetch failed'; // no answer at all: leave it alone for a while
      console.log(kind, r, c, 'again:', String(e.message).slice(0, 120));
      await wait(down ? 300000 : 20000 * go);
    }
  }
  await wait(5000);
}
console.log('done', `${(bytes / 1e6).toFixed(0)} MB new`);
