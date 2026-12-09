// scripts/roadgen-plan.mjs: the road generator's lab, with no GPU and no browser. Builds a district from the committed OSM chunks and
// writes a top-down PNG (height-shaded, one colour per material) so a reviewer can see what the generator made.
//
//   node scripts/roadgen-plan.mjs --cx -716 --cz 3226 --half 450 --out plan.png [--px 1000] [--chunks data/osm/chunks/south] [--side]
//
// (cx, cz) is the district centre in world metres, `half` its half-size. With --side it draws a side view (x against height)
// of the same district instead, so clearances under decks can be read off. Dev tool only: nothing in the game imports it.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { buildDistrict } from '../src/world/roadGen.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function args(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i];
  return o;
}

const COLOURS = {
  road: [58, 58, 62], shoulder: [96, 96, 98], sidewalk: [182, 176, 164], curb: [150, 150, 150], median: [96, 128, 78], deck: [128, 128, 132],
  barrier: [236, 236, 236], parapet: [214, 214, 214], pier: [110, 100, 96], abutment: [110, 100, 96], ballast: [138, 127, 114], tie: [74, 59, 46],
  rail: [210, 210, 214], pole: [255, 210, 74], signal: [255, 120, 60], gate: [255, 255, 255], steel: [120, 130, 140], sign: [20, 140, 80],
  wall: [150, 140, 130], ceiling: [90, 90, 96], canopy: [190, 190, 200],
};
const colourOf = (mat) => COLOURS[mat.split('/')[0]] ?? [255, 0, 255];

export function renderPlan(d, { cx, cz, half, px }) {
  const W = px;
  const scale = W / (half * 2);
  const img = new Uint8Array(W * W * 3);
  for (let i = 0; i < W * W; i++) {
    img[i * 3] = 214;
    img[i * 3 + 1] = 196;
    img[i * 3 + 2] = 160;
  }
  const zbuf = new Float32Array(W * W).fill(-1e9);
  for (const p of d.parts) {
    const c = colourOf(p.material);
    const pos = p.positions;
    for (let t = 0; t < p.indices.length; t += 3) {
      const ia = p.indices[t] * 3;
      const ib = p.indices[t + 1] * 3;
      const ic = p.indices[t + 2] * 3;
      const ax = pos[ia] + d.origin.x, az = pos[ia + 2] + d.origin.z, ay = pos[ia + 1];
      const bx = pos[ib] + d.origin.x, bz = pos[ib + 2] + d.origin.z, by = pos[ib + 1];
      const cx2 = pos[ic] + d.origin.x, cz2 = pos[ic + 2] + d.origin.z, cy = pos[ic + 1];
      const ux = bx - ax, uz = bz - az, vx = cx2 - ax, vz = cz2 - az;
      const area = ux * vz - uz * vx;
      if (Math.abs(area) < 1e-6) continue;
      const sx = (x) => (x - (cx - half)) * scale;
      const sz = (z) => (z - (cz - half)) * scale;
      const x0 = Math.max(0, Math.floor(Math.min(sx(ax), sx(bx), sx(cx2))));
      const x1 = Math.min(W - 1, Math.ceil(Math.max(sx(ax), sx(bx), sx(cx2))));
      const z0 = Math.max(0, Math.floor(Math.min(sz(az), sz(bz), sz(cz2))));
      const z1 = Math.min(W - 1, Math.ceil(Math.max(sz(az), sz(bz), sz(cz2))));
      for (let j = z0; j <= z1; j++) {
        for (let i = x0; i <= x1; i++) {
          const wx = cx - half + (i + 0.5) / scale;
          const wz = cz - half + (j + 0.5) / scale;
          const w1 = ((wx - ax) * vz - (wz - az) * vx) / area;
          const w2 = (ux * (wz - az) - uz * (wx - ax)) / area;
          if (w1 < -0.001 || w2 < -0.001 || w1 + w2 > 1.001) continue;
          const y = ay + (by - ay) * w1 + (cy - ay) * w2;
          const k = j * W + i;
          if (y < zbuf[k]) continue;
          zbuf[k] = y;
          const shade = Math.max(0.55, Math.min(1.35, 1 + y / 40));
          img[k * 3] = Math.min(255, c[0] * shade);
          img[k * 3 + 1] = Math.min(255, c[1] * shade);
          img[k * 3 + 2] = Math.min(255, c[2] * shade);
        }
      }
    }
  }
  return { w: W, h: W, rgb: img };
}

export function renderSide(d, { cx, half, px, zc }) {
  const W = px;
  const H = Math.round(px / 3);
  const scale = W / (half * 2);
  const img = new Uint8Array(W * H * 3).fill(240);
  const ground = H - 20;
  for (const p of d.parts) {
    const c = colourOf(p.material);
    const pos = p.positions;
    for (let v = 0; v < pos.length; v += 3) {
      const wz = pos[v + 2] + d.origin.z;
      if (Math.abs(wz - zc) > half) continue;
      const i = Math.round((pos[v] + d.origin.x - (cx - half)) * scale);
      const j = Math.round(ground - pos[v + 1] * scale * 3);
      if (i < 0 || i >= W || j < 0 || j >= H) continue;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const k = (j + dj) * W + (i + di);
        if (k < 0 || k >= W * H) continue;
        img[k * 3] = c[0];
        img[k * 3 + 1] = c[1];
        img[k * 3 + 2] = c[2];
      }
    }
  }
  return { w: W, h: H, rgb: img };
}

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

export function pngOf({ w, h, rgb }) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

export function loadChunks(dir, cut) {
  const idx = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  return idx.cells
    .filter((c) => c.bounds[0] <= cut[2] && c.bounds[2] >= cut[0] && c.bounds[1] <= cut[3] && c.bounds[3] >= cut[1])
    .map((c) => JSON.parse(fs.readFileSync(path.join(dir, c.file), 'utf8')));
}

async function main() {
  const o = args(process.argv.slice(2));
  const cx = Number(o.cx);
  const cz = Number(o.cz);
  const half = Number(o.half ?? 400);
  const px = Number(o.px ?? 1000);
  if (![cx, cz].every(Number.isFinite) || !o.out) {
    console.error('usage: roadgen-plan.mjs --cx X --cz Z [--half 400] [--px 1000] [--chunks DIR] [--side] --out FILE.png');
    process.exit(2);
  }
  const cut = [cx - half, cz - half, cx + half, cz + half];
  const dir = path.resolve(ROOT, o.chunks ?? 'data/osm/chunks/south');
  const d = buildDistrict({ id: 'plan', sets: [{ id: 'chunks', chunks: loadChunks(dir, cut) }], cut, ground: { y: () => 0 } });
  const img = o.side ? renderSide(d, { cx, half, px, zc: cz }) : renderPlan(d, { cx, cz, half, px });
  fs.writeFileSync(path.resolve(o.out), pngOf(img));
  console.log(`${o.out}: ${d.stats.ways} ways, ${d.stats.vertices} vertices, ${d.stats.triangles} triangles`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
