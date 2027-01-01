// The whole valley as it lies, from straight above: public/valley.png, thirty miles by thirty in 4096 by 4096 points (38 feet each), painted from the same map the
// streets and houses are built from (data/metro, data/osm). The desert floor wears it where nothing is built yet, for whoever is high up (src/realMap/valley.ts).
// A point's colour is what lies there; its alpha is how much light stands there at night.
//   node --max-old-space-size=8000 scripts/metro-picture.mjs [out.png]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { areasOf, homesOf, streetsOf } from '../src/metro/cells.ts';
import { LOST_GROUND } from '../src/districts/lostGround.ts';
import { ringArea } from '../src/world/buildingGen.ts';
import { CHUNKS } from './edge-map.mjs';
import { PICTURE } from '../src/realMap/valleyPicture.ts';

const { minX, minZ, size, points: N } = PICTURE;
const OUT = process.argv[2] ?? 'public/valley.png';
const M = size / N;
/** What can lie there: colour, and light at night (0 to 255). */
const LOOKS = {
  sand: [0xb09e7c, 0], yard: [0xa8987e, 26], scrub: [0x9c8a68, 12], grass: [0x64803f, 12], golf: [0x6f9443, 12], water: [0x35606e, 12], lot: [0x6e6c69, 150], works: [0x77736c, 90],
  flat: [0xc4bdb0, 60], flat2: [0xaca498, 60], tileA: [0x96694c, 46], tileB: [0x7e6450, 46], tileC: [0xa57a5c, 46], tileD: [0x6e6257, 46],
  street: [0x5e5d5c, 120], avenue: [0x565656, 215], freeway: [0x646362, 255], rail: [0x7a6a58, 0],
};
const names = Object.keys(LOOKS);
const at = Object.fromEntries(names.map((n, i) => [n, i]));
const img = new Uint8Array(N * N);
const px = (x) => (x - minX) / M;
const pz = (z) => (z - minZ) / M;

/** Fills a ring (world metres): every point whose middle is inside. */
function fill(ring, look, least = false) {
  const p = ring.map(([x, z]) => [px(x), pz(z)]);
  let [z0, z1] = [Infinity, -Infinity];
  for (const q of p) { z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
  let any = false;
  for (let j = Math.max(0, Math.ceil(z0 - 0.5)); j <= Math.min(N - 1, Math.floor(z1 - 0.5)); j++) {
    const y = j + 0.5;
    const xs = [];
    for (let i = 0, k = p.length - 1; i < p.length; k = i++) if (p[i][1] > y !== p[k][1] > y) xs.push(p[i][0] + ((y - p[i][1]) / (p[k][1] - p[i][1])) * (p[k][0] - p[i][0]));
    xs.sort((a, b) => a - b);
    for (let s = 0; s + 1 < xs.length; s += 2) for (let i = Math.max(0, Math.ceil(xs[s] - 0.5)); i <= Math.min(N - 1, Math.floor(xs[s + 1] - 0.5)); i++) { img[j * N + i] = look; any = true; }
  }
  if (!any && least) dot(ring[0][0], ring[0][1], look); // (a roof smaller than a point is a point)
}
const dot = (x, z, look) => { const [i, j] = [Math.floor(px(x)), Math.floor(pz(z))]; if (i >= 0 && j >= 0 && i < N && j < N) img[j * N + i] = look; };
/** A line as wide as given, a point at the least. */
function stroke(pts, wide, look) {
  const h = wide / 2;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!l) continue;
    for (let s = 0; s <= l; s += M / 2) dot(a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l, look);
    if (h * 2 < M * 1.2) continue;
    const [ux, uz] = [((b[0] - a[0]) / l) * h, ((b[1] - a[1]) / l) * h];
    fill([[a[0] - ux - uz, a[1] - uz + ux], [b[0] + ux - uz, b[1] + uz + ux], [b[0] + ux + uz, b[1] + uz - ux], [a[0] - ux + uz, a[1] - uz - ux]], look);
  }
}

const files = fs.readdirSync('data/metro').filter((f) => /^c-?\d/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join('data/metro', f), 'utf8')));
const hand = new Map();
for (const d of fs.readdirSync('data/osm/areas')) for (const f of fs.readdirSync(path.join('data/osm/areas', d))) for (const a of JSON.parse(fs.readFileSync(path.join('data/osm/areas', d, f), 'utf8')).areas ?? []) hand.set(a.id, a);
for (const a of LOST_GROUND) hand.set(a.id, a);
const areas = [...hand.values(), ...files.flatMap(areasOf)];
const ways = [...new Map([...files.flatMap((f) => streetsOf(f).ways), ...CHUNKS.flatMap((c) => c.ways)].map((w) => [w.id, w])).values()];
const homes = files.flatMap(homesOf);
const GROUND = { scrub: 'scrub', sand: 'sand', dirt: 'sand', yard: 'works', grass: 'grass', golf: 'golf', parking: 'lot', pitch: 'grass', water: 'water' };
const sized = (a) => a.polys.reduce((s, p) => s + Math.abs(ringArea(p.o)), 0);
// yards first: the ground of a street of houses is stones, walls and drives, not desert
for (const h of homes) { const r = Math.max(h.wide, h.deep) / 2 + 6; fill([[h.x - r, h.z - r], [h.x + r, h.z - r], [h.x + r, h.z + r], [h.x - r, h.z + r]], at.yard); }
for (const { a } of areas.filter((q) => GROUND[q.k]).map((a) => ({ a, s: sized(a) })).sort((p, q) => q.s - p.s)) {
  if (a.k === 'golf' && a.cls === 'bunker') continue;
  if (a.k === 'golf' && a.cls === 'golf_course') { for (const p of a.polys) fill(p.o, at.scrub); continue; }
  const look = at[a.k === 'golf' && /water/.test(a.cls) ? 'water' : GROUND[a.k]];
  for (const p of a.polys) fill(p.o, look);
}
const WIDE = { motorway: 20, trunk: 18, primary: 30, secondary: 25, tertiary: 16, motorway_link: 9, trunk_link: 9, primary_link: 8, secondary_link: 8 };
const oneWay = (w) => w.tags.oneway === 'yes';
const kind = (w) => (w.k === 'rail' ? 'rail' : /^(motorway|trunk)/.test(w.cls) ? 'freeway' : /^(primary|secondary|tertiary)/.test(w.cls) ? 'avenue' : 'street');
const RANK = { rail: 0, street: 1, avenue: 2, freeway: 3 };
const tunnel = (w) => w.tags.tunnel && w.tags.tunnel !== 'no';
for (const w of ways.filter((q) => q.cls !== 'service' && (q.k === 'road' || q.k === 'rail') && !tunnel(q)).sort((p, q) => RANK[kind(p)] - RANK[kind(q)])) stroke(w.pts, (WIDE[w.cls] ?? 9) * (oneWay(w) && /^(primary|secondary|tertiary)$/.test(w.cls) ? 0.5 : 1), at[kind(w)]);
const TILES = ['tileA', 'tileB', 'tileC', 'tileD'];
for (const h of homes) { const c = Math.cos((h.deg * Math.PI) / 180); const s = Math.sin((h.deg * Math.PI) / 180); const [w, d] = [h.wide / 2, h.deep / 2]; fill([[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [h.x + u * c - v * s, h.z + u * s + v * c]), at[TILES[(h.seed >>> 3) % 4]], true); }
for (const a of areas) if (a.k === 'building') { const n = Number(String(a.id).replace(/\D/g, '')); const look = a.cls === 'flats' || (hand.has(a.id) && sized(a) < 420) ? at[TILES[n % 4]] : at[n % 2 ? 'flat' : 'flat2']; for (const p of a.polys) fill(p.o, look, true); }

// ---------------------------------------------------------------- a PNG with a palette (colour and light together)

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
const head = Buffer.alloc(13);
head.writeUInt32BE(N, 0);
head.writeUInt32BE(N, 4);
head.set([8, 3, 0, 0, 0], 8);
const plte = Buffer.from(names.flatMap((n) => { const c = LOOKS[n][0]; return [c >> 16, (c >> 8) & 255, c & 255]; }));
const trns = Buffer.from(names.map((n) => LOOKS[n][1]));
const raw = Buffer.alloc((N + 1) * N);
for (let j = 0; j < N; j++) raw.set(img.subarray(j * N, (j + 1) * N), j * (N + 1) + 1);
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', plte), chunk('tRNS', trns), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
fs.writeFileSync(OUT, png);
const n = new Array(names.length).fill(0);
for (const v of img) n[v]++;
console.log(`${OUT}: ${(png.length / 1e6).toFixed(2)} MB;`, names.map((k, i) => `${k} ${((n[i] / img.length) * 100).toFixed(1)}%`).join(', '));
