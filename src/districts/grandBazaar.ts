// The Grand Bazaar Shops in front of the Horseshoe: long low rows of small shops under vaults of patchwork glass that glow after dark, the block with the
// slanted front on the Strip, the two-storey corners at the back with the patchwork all over them, the beer garden's big oval, the crystal ball on its mast,
// and the court between: palms, planters, benches, strings of bulbs, people. Outlines from the map (heroHorseshoePlan.ts); counters: insideBazaar.district.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { bench, trashCan } from '../world/props';
import { SITE_PAVING_Y } from '../world/buildingKit.ts';
import { drawBay, KINDS } from './grandBazaarArt.ts';
import { BAZAAR, GIORDANOS, ORIGIN, ROADS } from './heroHorseshoePlan.ts';
import { Pile } from './heroNynyKit.ts';
import { inset, lid, lit, mesh, picture, std, walls } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { BED, DATE, plant, SHRUB } from './plantingKit.ts';
import { clearSolid, LANE, lettering, local, near, panel, soffit } from './rowKit.ts';
import type { Ring } from './rowKit.ts';
import { sitters } from './sitters.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

const x = (wx: number) => wx - ORIGIN.x;
const z = (wz: number) => wz - ORIGIN.z;
const WEST = -Math.PI / 2;

/** The shops' own height, and the white band over them. */
const SHOP_H = 4;
const BAND_H = 4.7;
/** One picture of the patchwork covers this many metres each way. */
const PATCH = 16;
/** A shop front is about this wide. */
const BAY = 4.2;

/** The rows' vaults: from one end of the middle line to the other, and half the width. */
const VAULTS: readonly (readonly [x0: number, z0: number, x1: number, z1: number, half: number])[] = [
  [45.2, 91.7, 95.3, 90.5, 4.5],
  [45.3, 103, 95.5, 101.9, 4.6],
  [45.9, 114.1, 96.2, 113.4, 4.7],
  [61.2, 78.7, 93.9, 77.7, 3.2],
  [33, 53.8, 96.6, 51.9, 2.9],
  [28.4, 126.5, 54.8, 126.1, 2.7],
  [55.6, 124.2, 99.2, 123.3, 2.4],
];

/** The patchwork: six-sided panes in patches of blue, teal, magenta, orange and yellow. It repeats without a seam. */
function patchwork(g: Ctx): void {
  const [n, m, size] = [15, 18, 1024];
  const [w, h] = [size / n, size / m];
  const tones = ['#17348f', '#1d5fc4', '#2f92dc', '#22b3bd', '#5a2f9c', '#c42a86', '#ee3f8e', '#f4702a', '#fbb325', '#ffd84a'];
  const R = makeRng(hashString('patchwork'));
  g.fillStyle = '#e9e4da';
  g.fillRect(0, 0, size, size);
  const tone = Array.from({ length: n * m }, (_, k) => {
    const [a, c] = [((k % n) / n) * Math.PI * 2, (Math.floor(k / n) / m) * Math.PI * 2];
    const v = 0.5 + 0.27 * Math.sin(a * 2 + 1.3 * Math.sin(c)) + 0.23 * Math.sin(c * 3 + 1.1 * Math.cos(a) + 2) + (R() - 0.5) * 0.34;
    return tones[Math.max(0, Math.min(tones.length - 1, Math.floor(v * tones.length)))];
  });
  for (let j = -1; j <= m; j++) {
    for (let i = -1; i <= n; i++) {
      g.fillStyle = tone[((j + m) % m) * n + ((i + n) % n)];
      const [cx, cy] = [(i + (((j % 2) + 2) % 2) / 2) * w, (j + 0.5) * h];
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const [px, py] = [cx + Math.cos(a) * w * 0.555, cy + Math.sin(a) * h * 0.64];
        if (k) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      g.fill();
    }
  }
}

/** Corners and pictures of loose faces, gathered into one mesh. */
class Faces {
  private pos: number[] = [];
  private uv: number[] = [];
  /** Four corners, seen counterclockwise, each with its place in the picture. */
  quad(...c: readonly (readonly [x: number, y: number, z: number, u: number, v: number])[]): void {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(c[k][0], c[k][1], c[k][2]);
      this.uv.push(c[k][3], c[k][4]);
    }
  }
  tri(...c: readonly (readonly [x: number, y: number, z: number, u: number, v: number])[]): void {
    for (const p of c) {
      this.pos.push(p[0], p[1], p[2]);
      this.uv.push(p[3], p[4]);
    }
  }
  mesh(b: DistrictBuilder, m: THREE.Material): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return mesh(b, g, m);
  }
}

interface Mats {
  patch: THREE.Material;
  shops: THREE.Material;
  white: THREE.Material;
  under: THREE.Material;
  roof: THREE.Material;
}

/** The shop fronts round an outline, a different window next to every one, with a white post between them. */
function shopRow(shops: Faces, plain: Faces, posts: Pile, ring: Ring, name: string): void {
  const pts = local(ring, ORIGIN);
  const R = makeRng(hashString(`bazaar|${name}`));
  let last = -1;
  let boards = 0;
  pts.forEach((a, i) => {
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    if (len < 0.05) return;
    const at = (t: number): THREE.Vector2 => a.clone().lerp(c, t);
    if (len < 1.8) {
      plain.quad([a.x, 0, a.y, 0, 0], [c.x, 0, c.y, 1, 0], [c.x, SHOP_H, c.y, 1, 1], [a.x, SHOP_H, a.y, 0, 1]);
      return;
    }
    const n = Math.max(1, Math.round(len / BAY));
    for (let k = 0; k < n; k++) {
      const [p, q] = [at(k / n), at((k + 1) / n)];
      if (near((p.x + q.x) / 2 + ORIGIN.x, (p.y + q.y) / 2 + ORIGIN.z, ROADS, LANE)) continue;
      let kind = Math.floor(R() * KINDS);
      if (kind === last) kind = (kind + 1 + Math.floor(R() * (KINDS - 1))) % KINDS;
      if (kind === 7 && boards++) kind = last === 4 ? 0 : 4; // one board with the bazaar's name a row is enough
      last = kind;
      const [u0, v0] = [(kind % 6) / 6, kind < 6 ? 0.5 : 0];
      const [u1, v1] = [u0 + 1 / 6, v0 + 0.5];
      shops.quad([p.x, 0, p.y, u0, v0], [q.x, 0, q.y, u1, v0], [q.x, SHOP_H, q.y, u1, v1], [p.x, SHOP_H, p.y, u0, v1]);
      const turn = Math.atan2(-(q.y - p.y), q.x - p.x);
      posts.add(new THREE.BoxGeometry(0.2, SHOP_H, 0.16), p.x, SHOP_H / 2, p.y, 0, turn);
    }
  });
}

/** The band over the shops, its lit underside, and a flat roof. */
function band(b: DistrictBuilder, m: Mats, glow: Glow, ring: Ring, out = 0.6): THREE.Vector2[] {
  const eave = inset(local(ring, ORIGIN), -out);
  walls(b, eave, SHOP_H, BAND_H, m.white, 4, 1);
  soffit(b, eave, SHOP_H, m.under);
  lid(b, eave, BAND_H, m.roof);
  const warm = new THREE.Color(0xffd9a0);
  eave.forEach((p, i) => {
    const q = eave[(i + 1) % eave.length];
    glow.line(new THREE.Vector3(p.x, SHOP_H - 0.03, p.y), new THREE.Vector3(q.x, SHOP_H - 0.03, q.y), warm);
  });
  return eave;
}

/** A vault of panes along a line, in stretches with a white hoop at each end; every other stretch rides a little higher. */
function vault(panes: Faces, hoops: Faces, [ax, az, cx, cz, half]: (typeof VAULTS)[number], rise: number): void {
  const a = new THREE.Vector2(x(ax), z(az));
  const c = new THREE.Vector2(x(cx), z(cz));
  const len = a.distanceTo(c);
  const along = c.clone().sub(a).normalize();
  const across = new THREE.Vector2(-along.y, along.x);
  const n = Math.max(1, Math.round(len / 6.6));
  const ARC = 10;
  const arc = (k: number, lift: number, fat: number): { o: number; y: number } => {
    const t = (k / ARC) * Math.PI;
    return { o: -Math.cos(t) * (half + fat), y: BAND_H + lift + Math.sin(t) * (rise + fat) };
  };
  const put = (s: number, o: number, y: number, v: number): [number, number, number, number, number] => {
    const p = a.clone().addScaledVector(along, s).addScaledVector(across, o);
    return [p.x, y, p.y, s / PATCH, v];
  };
  const reach = Math.PI * Math.sqrt((half * half + rise * rise) / 2); // the arc's length
  for (let i = 0; i < n; i++) {
    const [s0, s1] = [(i * len) / n + 0.2, ((i + 1) * len) / n - 0.2];
    const lift = i % 2 ? 0.38 : 0;
    const shift = (hashString(`${ax}|${i}`) % 7) / 7;
    for (let k = 0; k < ARC; k++) {
      const [p, q] = [arc(k, lift, 0), arc(k + 1, lift, 0)];
      const [v0, v1] = [((k / ARC) * reach) / PATCH + shift, (((k + 1) / ARC) * reach) / PATCH + shift];
      panes.quad(put(s0, p.o, p.y, v0), put(s0, q.o, q.y, v1), put(s1, q.o, q.y, v1), put(s1, p.o, p.y, v0));
      for (const s of [s0, s1 - 0.16]) {
        const [f, g] = [arc(k, lift, 0.07), arc(k + 1, lift, 0.07)];
        hoops.quad(put(s, f.o, f.y, 0), put(s, g.o, g.y, 0), put(s + 0.16, g.o, g.y, 0), put(s + 0.16, f.o, f.y, 0));
      }
    }
  }
}

/** A roof of panes that slopes up from an eave to a smaller outline, with panes across the top. */
function tent(panes: Faces, eave: readonly THREE.Vector2[], top: readonly THREE.Vector2[], y0: number, y1: number): void {
  const flat = (p: THREE.Vector2, y: number): [number, number, number, number, number] => [p.x, y, p.y, p.x / PATCH, -p.y / PATCH];
  eave.forEach((p, i) => {
    const j = (i + 1) % eave.length;
    panes.quad(flat(p, y0), flat(eave[j], y0), flat(top[j], y1), flat(top[i], y1));
  });
  for (const t of THREE.ShapeUtils.triangulateShape([...top], [])) {
    const [p, q, r] = t.map((i) => top[i]);
    const up = (q.y - p.y) * (r.x - p.x) - (q.x - p.x) * (r.y - p.y) > 0;
    const [c, d] = up ? [q, r] : [r, q];
    panes.tri(flat(p, y1), flat(c, y1), flat(d, y1));
  }
}

/** A corner of two storeys: shops below, the patchwork above with a row of windows let into it, a white edge. */
function corner(b: DistrictBuilder, m: Mats, panes: Faces, glass: Faces, white: Pile, ring: Ring): void {
  const TOP = 8.8;
  const pts = local(ring, ORIGIN);
  let run = 0;
  pts.forEach((a, i) => {
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    panes.quad([a.x, BAND_H, a.y, run / PATCH, 0], [c.x, BAND_H, c.y, (run + len) / PATCH, 0], [c.x, TOP, c.y, (run + len) / PATCH, (TOP - BAND_H) / PATCH], [a.x, TOP, a.y, run / PATCH, (TOP - BAND_H) / PATCH]);
    run += len;
    const out = new THREE.Vector2(a.y - c.y, c.x - a.x).normalize();
    const turn = Math.atan2(-(c.y - a.y), c.x - a.x);
    const n = Math.floor((len - 1.5) / 4.4);
    for (let k = 0; k < n; k++) {
      const mid = a.clone().lerp(c, (k + 0.5) / n);
      const [w, y0, y1] = [2.9, 5.5, 7.5];
      const d = new THREE.Vector2(c.x - a.x, c.y - a.y).normalize().multiplyScalar(w / 2);
      const o = mid.clone().addScaledVector(out, 0.06);
      glass.quad([o.x - d.x, y0, o.y - d.y, 0, 0], [o.x + d.x, y0, o.y + d.y, 1, 0], [o.x + d.x, y1, o.y + d.y, 1, 1], [o.x - d.x, y1, o.y - d.y, 0, 1]);
      for (const y of [y0, y1]) white.add(new THREE.BoxGeometry(w + 0.2, 0.12, 0.2), mid.x, y, mid.y, 0, turn);
      for (const s of [-1, 0, 1]) white.add(new THREE.BoxGeometry(0.1, y1 - y0, 0.18), mid.x + d.x * s, (y0 + y1) / 2, mid.y + d.y * s, 0, turn);
    }
  });
  walls(b, inset(pts, -0.35), TOP, TOP + 0.75, m.white, 4, 1);
  lid(b, pts, TOP + 0.4, m.roof);
  soffit(b, inset(pts, -0.35), TOP, m.white);
  clearSolid(b, ring, ORIGIN, 0, TOP, ROADS, 3);
}

/** Palms in the court and along the lane, world metres. */
const PALMS: readonly (readonly [number, number, number])[] = [
  [41.5, 78.5, 9.5], [50.5, 81.6, 10.5], [57, 78.4, 9], [16, 92, 10], [25.6, 87.2, 9], [16.4, 122.2, 9.5], [30, 116.2, 10], [38, 112.6, 9], [98.8, 84, 9.5], [98.6, 107.9, 10], [98.4, 67, 9],
];
/** Low planters heaped with flowers: x, z and which way the long side runs. */
const BEDS: readonly (readonly [number, number, number])[] = [
  [38.4, 82.3, 0.45], [47, 77.4, Math.PI / 2], [53.8, 83.6, Math.PI / 2], [20.6, 88.4, -0.45 + Math.PI / 2], [30.6, 82.4, 0.3 + Math.PI / 2], [22.4, 119.8, -0.45 + Math.PI / 2], [98.9, 75.5, 0], [98.6, 96, 0],
];
/** Benches: x, z and the way whoever sits there looks. */
const BENCHES: readonly (readonly [number, number, number])[] = [
  [47, 78.6, 0], [53.8, 82.3, Math.PI], [49.6, 79.4, 0], [51.4, 82.6, Math.PI], [21.4, 90, -0.45], [30.2, 83.9, 0.3], [97.7, 75.5, WEST], [97.5, 96, WEST], [26, 117.6, Math.PI - 0.45], [57.4, 82.4, Math.PI],
];
/** Lit white columns along the walks. */
const COLUMNS: readonly (readonly [number, number])[] = [[43.9, 97.3], [44, 108.6], [44.1, 85.6], [59, 74.4], [59.2, 85.4], [34.8, 74.2], [97.4, 57.4], [97.4, 119.6], [11.4, 97.2], [13.4, 123.6]];
/** Strings of bulbs from one point to another. */
const STRINGS: readonly (readonly [number, number, number, number])[] = [
  [44.6, 74, 59, 86.6], [59, 74, 44.6, 87], [38, 74, 44.4, 87.4], [39.9, 91.5, 44.8, 95.6], [39.9, 98, 44.8, 99.2], [39.9, 106.9, 44.9, 107], [32.4, 76, 37.5, 86.2], [46, 97.1, 58, 97], [58, 97, 70, 96.7], [70, 96.7, 82, 96.4], [82, 96.4, 95, 96.1],
  [97.2, 74, 101.4, 84], [101.4, 84, 97.2, 94], [97.2, 94, 101.6, 104], [101.6, 104, 97.4, 114],
  [47, 120.4, 59, 119.9], [59, 119.9, 71, 119.7], [71, 119.7, 83, 119.5], [83, 119.5, 96, 119.3],
  [46, 108.4, 58, 108.3], [58, 108.3, 70, 108.1], [70, 108.1, 82, 107.9], [82, 107.9, 95, 107.7],
];
const PEOPLE: readonly (readonly [number, number, number, Stander['pose']])[] = [
  [44.8, 80.4, 0.6, 'photo'], [45.6, 81.6, -2.6, 'pockets'], [55.4, 75.6, 2.9, 'phone'], [56.2, 75.2, -1.9, 'talk'], [18.6, 94.8, 1.9, 'talk'], [19.5, 94.4, -1.3, 'sip'], [35.4, 84.6, 0.4, 'film'],
  [43.2, 119.6, -2.5, 'gawk'], [98.2, 89.8, WEST, 'phone'], [98.4, 113.6, WEST, 'sip'], [97.8, 62.2, -1.2, 'free'], [98.4, 61.2, -2.4, 'talk'], [28.6, 121, 0.4, 'phone'], [10.2, 124.8, 2.6, 'photo'],
];

export function* grandBazaar(b: DistrictBuilder, glow: Glow): Generator<string> {
  const art = picture(b, 1024, 1024, patchwork);
  const paint = (dark: boolean) => (g: Ctx) => {
    if (dark) g.scale(0.5, 0.5);
    for (let k = 0; k < KINDS; k++) {
      g.save();
      g.translate((k % 6) * 512, Math.floor(k / 6) * 512);
      drawBay(g, k, dark);
      g.restore();
    }
  };
  const m: Mats = {
    patch: lit(b, { map: art, emissiveMap: art, emissive: 0xffdca0, roughness: 0.45, side: THREE.DoubleSide }, 0.05, 0.5),
    shops: lit(b, { map: picture(b, 3072, 1024, paint(false), false), emissiveMap: picture(b, 1536, 512, paint(true), false), roughness: 0.55 }, 0.06, 0.5),
    white: lit(b, { color: 0xeeebe4, emissive: 0xffe2bc, roughness: 0.6, side: THREE.DoubleSide }, 0, 0.1),
    under: lit(b, { color: 0xe6dccb, emissive: 0xffd9a4, roughness: 0.8 }, 0.12, 0.3),
    roof: std(b, { color: 0xcfcbc2, roughness: 0.95 }),
  };
  yield 'bazaar pictures';

  const [shops, plain, panes, hoops, glass] = [new Faces(), new Faces(), new Faces(), new Faces(), new Faces()];
  const [posts, white] = [new Pile(), new Pile()];
  [...BAZAAR, GIORDANOS].forEach((ring, i) => {
    shopRow(shops, plain, posts, ring, `row ${i}`);
    const eave = band(b, m, glow, ring, i === 6 || i === 10 ? 0.45 : 0.6);
    if (i === 7) tent(panes, eave, inset(eave, 5), BAND_H, 8);
    else if (i === 9) tent(panes, eave, inset(eave, 1.1), BAND_H, 6.2);
    if (i === 6 || i === 10) corner(b, m, panes, glass, white, ring);
    else clearSolid(b, ring, ORIGIN, 0, BAND_H, ROADS, 3);
  });
  yield 'bazaar shops';
  for (const v of VAULTS) vault(panes, hoops, v, v[4] > 4 ? 2.3 : 1.7);
  shops.mesh(b, m.shops);
  plain.mesh(b, m.white);
  panes.mesh(b, m.patch);
  hoops.mesh(b, m.white);
  glass.mesh(b, lit(b, { color: 0x2a3646, emissive: 0xffd39a, roughness: 0.15, metalness: 0.2 }, 0, 0.6));
  posts.mesh(b, m.white);
  yield 'bazaar vaults';

  // the beer garden: a flat white roof with a wide oval over it on posts, open all round
  const oval = new THREE.CylinderGeometry(1, 1, 0.5, 44);
  oval.scale(17, 1, 6.6);
  mesh(b, oval, m.white, x(56), 7, z(65.6));
  const belly = new THREE.CircleGeometry(1, 44);
  belly.scale(16.4, 6.2, 1);
  belly.rotateX(Math.PI / 2);
  mesh(b, belly, m.under, x(56), 6.74, z(65.6)).castShadow = false;
  for (const dx of [-13, -6.5, 0, 6.5, 13]) for (const s of [-1, 1]) white.add(new THREE.CylinderGeometry(0.13, 0.13, 6.8 - BAND_H, 8), x(56 + dx), (6.8 + BAND_H) / 2, z(65.6) + s * 5.4 * Math.sqrt(1 - (dx / 17) ** 2));
  white.mesh(b, m.white, true);
  const script = "italic bold 100px Georgia, 'Times New Roman', serif";
  const blonde = lettering(b, 'Bottled Blonde', 11, 1.7, { color: '#ffffff', back: '#17171a', font: script, night: 0.95, day: 0.3 });
  panel(b, blonde, x(54), 5.65, z(73.45), 11, 1.7, 0);
  panel(b, blonde, x(36.1), 5.65, z(65.2), 7.6, 1.2, WEST);
  // the names on the two-storey corners, and the bazaar's own over the front on the Strip
  panel(b, lettering(b, "GIORDANO'S", 11, 1.7, { color: '#ffffff', back: '#a8141a', font: 'bold 100px Georgia, serif', night: 0.95, day: 0.3 }), x(101.55), 8.5, z(67), 11, 1.7, WEST);
  panel(b, lettering(b, 'SMELLY CAT', 9, 1.7, { color: '#ffe14a', back: '#141414', night: 0.95, day: 0.3 }), x(101.45), 8.5, z(54.6), 9, 1.7, WEST);
  panel(b, lettering(b, 'WAHLBURGERS', 11, 1.7, { color: '#ffffff', back: '#16613a', night: 0.95, day: 0.3 }), x(101.6), 8.5, z(101.5), 11, 1.7, WEST);
  const name = lettering(b, 'GRAND BAZAAR SHOPS', 12.4, 1.35, { color: '#ffffff', back: '#8e1f5c', night: 0.85, day: 0.25 });
  panel(b, name, x(6.1), 5.4, z(107.2), 11, 1.35, WEST);
  const tilt = Math.atan2(-(86.66 - 101.27), 37.55 - 7.23); // the front's own slant
  panel(b, name, x(21.7), 5.45, z(92.9), 12.4, 1.35, Math.PI + tilt);
  yield 'bazaar names';

  yield* starburst(b);
  yield* court(b, glow);
}

/** The crystal ball over the south row: rods with a crystal at the end of each, all colours after dark. */
function* starburst(b: DistrictBuilder): Generator<string> {
  const [cx, cy, cz, r] = [x(22.4), 15.6, z(126.8), 2.5];
  const steel = std(b, { color: 0x3a3d44, roughness: 0.4, metalness: 0.7 });
  const crystal = lit(b, { color: 0xe8f4ff, emissive: 0xffc890, roughness: 0.12, metalness: 0.3 }, 0.12, 1.25);
  const [rods, tips] = [new Pile(), new Pile()];
  rods.add(new THREE.CylinderGeometry(0.26, 0.42, cy - BAND_H, 12), cx, (cy + BAND_H) / 2, cz);
  rods.add(new THREE.SphereGeometry(0.55, 14, 10), cx, cy, cz);
  const COUNT = 190;
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - ((i + 0.5) / COUNT) * 2;
    const q = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    const d = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
    const len = r * (0.86 + (i % 3) * 0.07);
    rods.bar(new THREE.Vector3(cx, cy, cz).addScaledVector(d, 0.5), new THREE.Vector3(cx, cy, cz).addScaledVector(d, len), 0.018, 3);
    tips.add(new THREE.OctahedronGeometry(0.13), cx + d.x * len, cy + d.y * len, cz + d.z * len, a, y * 3, 0);
  }
  rods.mesh(b, steel, true);
  tips.mesh(b, crystal);
  b.every((_dt, t, night) => {
    if (night > 0.05) crystal.emissive.setHSL((t * (t % 180 < 30 ? 0.22 : 0.035)) % 1, 0.8, 0.62); // a faster show every three minutes
    else crystal.emissive.setHex(0xffffff);
  });
  yield 'bazaar starburst';
}

/** What stands in the open: the red paving, palms and planters, benches, lit columns, bulbs on strings, people. */
function* court(b: DistrictBuilder, glow: Glow): Generator<string> {
  const paving = picture(b, 512, 512, (g) => {
    g.fillStyle = '#93604f';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = ['rgba(255,226,205,0.1)', 'rgba(60,28,20,0.12)', 'rgba(150,96,78,0.4)'][i % 3];
      g.fillRect(b.rand() * 512, b.rand() * 512, 1 + b.rand() * 3, 1 + b.rand() * 3);
    }
    // every other slab a shade darker, joints between them
    g.fillStyle = 'rgba(70,34,26,0.16)';
    g.fillRect(0, 0, 256, 256);
    g.fillRect(256, 256, 256, 256);
    g.strokeStyle = 'rgba(54,28,22,0.75)';
    g.lineWidth = 3;
    for (const k of [1.5, 256]) {
      g.strokeRect(-8, k, 528, 0.01);
      g.strokeRect(k, -8, 0.01, 528);
    }
  });
  const ground = new THREE.PlaneGeometry(116.5, 82.6);
  ground.rotateX(-Math.PI / 2);
  const uv = ground.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 116.5) / 5, (uv.getY(i) * 82.6) / 5);
  const floor = mesh(b, ground, std(b, { map: paving, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 1.2 }), x(65.75), SITE_PAVING_Y + 0.016, z(88.1));
  floor.castShadow = false;

  const plan: number[] = [];
  for (const [px, pz, h] of PALMS) {
    plan.push(DATE, px, pz, h);
    for (const k of [0.6, 2.7, 4.8]) plan.push(SHRUB, px + Math.cos(k) * 0.75, pz + Math.sin(k) * 0.75, 0.42);
  }
  for (const [px, pz, turn] of BEDS) plan.push(BED, px, pz, turn);
  yield* plant(b, plan, ORIGIN, (wx, wz, r) => near(wx, wz, ROADS, LANE + r));

  for (const [bx, bz, yaw] of BENCHES) {
    b.add(bench(), x(bx), 0, z(bz), yaw);
    b.seat({ kind: 'bench', x: x(bx), y: 0, z: z(bz), h: 0.49, yaw });
  }
  for (const [tx, tz] of [[45.6, 78.9], [59.2, 79.6], [18.4, 92.6], [33.8, 86.4], [98.8, 93.6], [98.6, 72.6], [23.8, 121]] as const) {
    b.add(trashCan(), x(tx), 0, z(tz));
    b.collider(x(tx) - 0.32, x(tx) + 0.32, z(tz) - 0.32, z(tz) + 0.32, 0, 1);
  }
  const lamps = new Pile();
  const caps = new Pile();
  for (const [cx, cz] of COLUMNS) {
    lamps.add(new THREE.CylinderGeometry(0.17, 0.17, 3.5, 14), x(cx), 2, z(cz));
    caps.add(new THREE.CylinderGeometry(0.21, 0.21, 0.26, 14), x(cx), 0.13, z(cz));
    caps.add(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14), x(cx), 3.79, z(cz));
    b.collider(x(cx) - 0.2, x(cx) + 0.2, z(cz) - 0.2, z(cz) + 0.2, 0, 3.8, true);
  }
  lamps.mesh(b, lit(b, { color: 0xf6f4ee, emissive: 0xffe6c0, roughness: 0.4 }, 0.1, 0.55));
  const dark = std(b, { color: 0x24252a, roughness: 0.6, metalness: 0.4 });
  const bulbs = new Pile();
  const bulb = new THREE.Color(0xffd08a);
  for (const [ax, az, cx, cz] of STRINGS) {
    const at = (t: number) => new THREE.Vector3(x(ax + (cx - ax) * t), 4.55 - Math.sin(t * Math.PI) * 0.5, z(az + (cz - az) * t));
    const n = Math.max(6, Math.round(Math.hypot(cx - ax, cz - az) / 0.85));
    for (let i = 0; i < n; i++) {
      caps.bar(at(i / n), at((i + 1) / n), 0.012, 3);
      if (!i) continue;
      const p = at(i / n);
      bulbs.add(new THREE.OctahedronGeometry(0.055, 1), p.x, p.y - 0.1, p.z);
      if (i % 2) glow.point(p.x, p.y - 0.1, p.z, bulb);
    }
  }
  caps.mesh(b, dark);
  bulbs.mesh(b, lit(b, { color: 0xfff2d6, emissive: 0xffcf8a, roughness: 0.3 }, 0.15, 1.2));
  b.light(0xffd9a0, 9, 24, x(50), 5.4, z(80), 0);
  b.light(0xffc890, 7, 20, x(17), 5.2, z(90), 0);
  yield 'bazaar court';
  sitters(b, (s) => s.kind === 'bench' && s.x > x(5) && s.x < x(124) && s.z > z(48) && s.z < z(130), (i) => i % 3 === 1); // most are free
  standers(b, 'bazaar', PEOPLE.map(([px, pz, yaw, pose]) => ({ x: x(px), y: 0, z: z(pz), yaw, pose })));
  yield 'bazaar people';
}
