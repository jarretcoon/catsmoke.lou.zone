// The shop fronts along The LINQ Promenade, each built from its row in heroLinqPlan.ts: the wall in its own stuff, panes with a room behind them, shut
// doors, the sign as it is lettered, and the canvas, balconies, flags and tables in front of it.
//
// What gives a shop its shape from far off (wall, glass, sign, awning) is one set of meshes for the whole walk. What only shows from close by (glazing
// bars, sills, rails, bulbs) is drawn for the shops near the viewer.
import * as THREE from 'three';
import { patioTable } from '../world/cafeSet.ts';
import { at, block, finish, many, pic, X, Z } from './heroLinqKit.ts';
import type { LinqKit } from './heroLinqKit.ts';
import { SECOND, shape } from './heroLinqArt.ts';
import { SHOPS } from './heroLinqPlan.ts';
import { ENDS } from './heroLinqStation.ts';
import type { Shop } from './heroLinqPlan.ts';
import type { Spot } from './signSheet.ts';
// (the price lists of the shops that only the normal map had until now)
import '../world/frontageCatalogs.ts';
import '../world/northBCatalogs.ts';

/** How far the fronts stand out from the map's outline. */
const PROUD = 0.25;
const GROUND = 4.3;
const PANE = 2.8;
const INK = 0x16161a;
const CREAM = 0xe6dcc6;
/** Behind the Flamingo's wall there is nothing of ours: those six are fronts this deep. */
const SHALLOW = 1.5;

/** The width a sign off the sheet has at height h. */
const wide = (s: Spot, h: number) => h * shape(s);

const wallOf = (q: LinqKit, t: Shop) => (t.look === 'brick' ? q.mat.brick : t.look === 'stone' ? q.mat.stone : q.mat.plain);
const patioWide = (w: number) => Math.min(w - 3.4, 16);
/** Where the panes of a front begin and how wide one is; the door takes the middle one. */
function panes(w: number): { n: number; pw: number; u0: number } {
  let n = Math.max(1, Math.round((w - 1) / PANE));
  if (n % 2 === 0) n--;
  return { n, pw: (w - 1) / n, u0: -(w - 1) / 2 };
}

function body(q: LinqKit, t: Shop, w: number): void {
  const { k, mat, art } = q;
  const wall = wallOf(q, t);
  const old = t.look === 'brick' || t.look === 'stone';
  const depth = t.side === 'S' && t.x1 < 92 ? SHALLOW : 0.5;
  block(q, wall, t.wall, -w / 2, w / 2, GROUND, t.h, -depth, PROUD, 2.4);
  for (const s of [-1, 1]) block(q, wall, t.wall, s * (w / 2) - (s > 0 ? 0.5 : 0), s * (w / 2) + (s > 0 ? 0 : 0.5), 0, GROUND, -depth, PROUD, 2.4);
  block(q, mat.plain, INK, -w / 2 + 0.5, w / 2 - 0.5, 0, 0.5, -0.1, PROUD - 0.05);
  block(q, mat.plain, INK, -w / 2 + 0.5, w / 2 - 0.5, 4, GROUND, -0.1, PROUD);
  const { n, pw, u0 } = panes(w);
  for (let i = 0; i < n; i++) {
    const x = u0 + pw * (i + 0.5);
    const door = !t.blind && i === (n - 1) / 2;
    // two evenings and both ways round: four panes before one comes again
    const other = SECOND.find((k) => k === t.win);
    const spot = other && i % 4 > 1 ? art.room[`${other}2`] : art.room[t.win];
    const [r0, v0, r1, v1] = spot;
    // every second pane shows the room the other way round, unless something is written in it
    const room: Spot = i % 2 && t.win !== 'shop' && t.win !== 'hats' ? [r1, v0, r0, v1] : spot;
    pic(q, mat.rooms, room, x, door ? 3.35 : 2.25, 0.02, pw, door ? 1.3 : 3.5);
    if (!door) continue;
    // two leaves in dark frames, shut
    k.box(mat.metal, INK, x, 1.35, 0.06, Math.min(2.1, pw - 0.1), 2.7, 0.1);
    for (const s of [-1, 1]) {
      pic(q, mat.rooms, art.room[t.win], x + s * 0.48, 1.4, 0.13, 0.78, 2.3);
      k.box(mat.metal, 0xb8a47a, x + s * 0.12, 1.15, 0.16, 0.04, 0.7, 0.05);
    }
    if (!t.sells && !t.enter) pic(q, mat.signs, art.spot.closed, x + 0.48, 1.65, 0.15, 0.62, 0.27);
  }
  // cornices, and the pilasters of the older-looking ones
  block(q, mat.plain, t.trim, -w / 2, w / 2, GROUND - 0.1, GROUND + 0.14, 0, PROUD + 0.24);
  block(q, mat.plain, old ? CREAM : t.trim, -w / 2 - 0.04, w / 2 + 0.04, t.h - 0.45, t.h, -depth, PROUD + 0.22);
  if (old) {
    const bays = Math.max(1, Math.round(w / 7));
    for (let i = 0; i <= bays; i++) k.box(wall, t.look === 'stone' ? CREAM : t.wall, -w / 2 + 0.35 + ((w - 0.7) * i) / bays, t.h / 2, PROUD + 0.05, 0.7, t.h, 0.22);
    block(q, mat.plain, CREAM, -w / 2, w / 2, t.h - 0.95, t.h - 0.75, 0, PROUD + 0.14);
  }
  // the sign over the door
  const s = art.spot[t.sign];
  const sw = Math.min(w - 1.4, wide(s, t.signH));
  const sh = Math.min(t.signH, sw / shape(s));
  const sy = GROUND + 0.4 + sh / 2;
  k.box(mat.metal, INK, 0, sy, PROUD + 0.1, sw + 0.2, sh + 0.2, 0.2);
  pic(q, mat.signs, s, 0, sy, PROUD + 0.22, sw, sh);
  // the floors over it
  const y0 = GROUND + 0.4 + sh + 0.7;
  const rows = Math.floor((t.h - 1 - y0) / 2.5);
  const cols = Math.max(1, Math.floor((w - 1.4) / (old ? 2.4 : 3.2)));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols - 0.5) * (w - 1.4);
      pic(q, mat.rooms, old || t.look === 'stucco' ? art.room.upper : art.room[t.win], x, y0 + 0.95 + r * 2.5, PROUD + 0.02, old ? 1.25 : 2.6, 1.8);
    }
  }
  if (t.roofSign) {
    const r = art.spot[t.roofSign];
    const rh = 2.7;
    pic(q, mat.cut, r, 0, t.h + rh / 2 + 0.2, PROUD - 0.1, Math.min(w - 1, wide(r, rh)), rh);
  }
  if (t.blade) {
    const r = art.spot[t.blade];
    const bh = t.blade === 'brooklyn-blade' ? 8.6 : 5.2;
    const bw = wide(r, bh);
    const x = w / 2 - 1.2;
    const y = Math.max(GROUND + 0.5, t.h - bh * 0.72) + bh / 2;
    const z = PROUD + 0.35 + bw / 2;
    k.box(mat.metal, INK, x, y, z, 0.22, bh + 0.16, bw + 0.16);
    for (const side of [-1, 1]) pic(q, mat.signs, r, x + side * 0.12, y, z, bw, bh, (side * Math.PI) / 2);
    for (const e of [-1, 1]) k.box(mat.metal, INK, x, y + e * bh * 0.36, PROUD + 0.15, 0.08, 0.08, 0.5);
  }
  if (t.balcony) {
    // a steel canopy with a glass rail on it
    k.box(mat.metal, t.trim, 0, GROUND + 0.02, 1.15, w - 0.6, 0.3, 2.1);
    k.box(mat.glass, 0xffffff, 0, GROUND + 0.75, 2.12, w - 0.7, 1.1, 0.04);
    k.box(mat.metal, 0xd8dade, 0, GROUND + 1.33, 2.12, w - 0.6, 0.06, 0.08);
    k.box(mat.glow, 0xffe2b4, 0, GROUND - 0.15, 1.9, w - 1, 0.04, 0.08);
  }
  if (t.awning) {
    // canvas over every pane but the middle one's neighbours of a balcony; a straight drop at the front
    for (let i = 0; i < n; i++) {
      if (t.balcony) break;
      const x = u0 + pw * (i + 0.5);
      const g = new THREE.BufferGeometry();
      const a = pw / 2 - 0.12;
      const [top, low, out] = [GROUND - 0.05, 3.3, 1.6];
      const p = [-a, top, 0.3, -a, low, out, a, low, out, -a, top, 0.3, a, low, out, a, top, 0.3];
      p.push(-a, low, out, -a, low - 0.32, out, a, low - 0.32, out, -a, low, out, a, low - 0.32, out, a, low, out);
      p.push(-a, top, 0.3, -a, low, 0.3, -a, low, out, a, top, 0.3, a, low, out, a, low, 0.3);
      p.push(-a, top - 0.03, 0.3, a, low - 0.03, out, -a, low - 0.03, out, -a, top - 0.03, 0.3, a, top - 0.03, 0.3, a, low - 0.03, out);
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.computeVertexNormals();
      k.add(g, mat.plain, t.awning, x, 0, 0);
      k.box(mat.plain, 0xf2ead8, x, low - 0.3, out + 0.01, a * 2, 0.05, 0.02);
    }
  }
}

/** What shows from close by. */
function detail(q: LinqKit, t: Shop, w: number): void {
  const { k, mat, art } = q;
  const { n, pw, u0 } = panes(w);
  const old = t.look === 'brick' || t.look === 'stone';
  for (let i = 0; i <= n; i++) k.box(mat.metal, INK, u0 + pw * i, 2.25, 0.1, 0.1, 3.6, 0.16);
  k.box(mat.metal, INK, 0, 2.95, 0.09, w - 1, 0.07, 0.12);
  for (let i = 0; i < n; i++) {
    if (!t.blind && i === (n - 1) / 2) continue;
    k.box(mat.plain, old ? 0x3a2f28 : t.trim, u0 + pw * (i + 0.5), 0.27, 0.16, pw - 0.14, 0.5, 0.2);
  }
  const sh = Math.min(t.signH, (w - 1.4) / shape(art.spot[t.sign]));
  const y0 = GROUND + 0.4 + sh + 0.7;
  const rows = Math.floor((t.h - 1 - y0) / 2.5);
  const cols = Math.max(1, Math.floor((w - 1.4) / (old ? 2.4 : 3.2)));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols - 0.5) * (w - 1.4);
      const y = y0 + 0.95 + r * 2.5;
      const ww = old ? 1.25 : 2.6;
      k.box(mat.plain, old ? CREAM : INK, x, y - 0.98, PROUD + 0.08, ww + 0.25, 0.14, 0.2);
      k.box(mat.plain, old ? CREAM : INK, x, y + 1, PROUD + 0.06, ww + 0.25, 0.2, 0.14);
      k.box(mat.metal, INK, x, y, PROUD + 0.05, 0.06, 1.8, 0.05);
      k.box(mat.metal, INK, x, y + 0.2, PROUD + 0.05, ww, 0.05, 0.05);
    }
  }
  // gooseneck lamps over the sign, wall lanterns by the door
  for (let i = 0, m = Math.max(2, Math.round(w / 4)); i < m; i++) {
    const x = ((i + 0.5) / m - 0.5) * (w - 2);
    k.box(mat.metal, INK, x, GROUND + 0.62 + sh + 0.1, PROUD + 0.35, 0.04, 0.04, 0.6);
    k.cyl(mat.metal, INK, x, GROUND + 0.55 + sh + 0.1, PROUD + 0.66, 0.05, 0.15, 0.16, 8);
    k.cyl(mat.glow, 0xffe6b8, x, GROUND + 0.47 + sh + 0.1, PROUD + 0.66, 0.1, 0.1, 0.02, 8);
  }
  for (const s of [-1, 1]) {
    const x = s * (pw / 2 + 0.12);
    k.cyl(mat.glow, 0xffdca0, x, 2.55, 0.34, 0.09, 0.07, 0.3, 6);
    k.cyl(mat.metal, INK, x, 2.76, 0.34, 0.03, 0.13, 0.12, 6);
  }
  if (t.flags) {
    for (let i = 0; i < 4; i++) {
      const x = ((i + 0.5) / 4 - 0.5) * (w - 1);
      k.add(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 5), mat.metal, 0xc9a24a, x, 7.1, PROUD + 0.75, 0, 0.75);
      pic(q, mat.signs, art.spot.flag, x, 7, PROUD + 1.25, 1.5, 0.85, Math.PI / 2 - 0.35);
    }
  }
  if (!t.patio) return;
  const pwide = patioWide(w);
  const d = t.patio;
  // the rail, open in the middle, with a box of green at each end
  for (const s of [-1, 1]) {
    const [a, c] = [0.95, pwide / 2];
    k.box(mat.metal, INK, (s * (a + c)) / 2, 0.96, d, c - a, 0.06, 0.06);
    k.box(mat.metal, INK, (s * (a + c)) / 2, 0.2, d, c - a, 0.04, 0.04);
    for (let x = a; x <= c + 0.01; x += (c - a) / Math.max(1, Math.round((c - a) / 1.3))) k.box(mat.metal, INK, s * x, 0.48, d, 0.06, 0.96, 0.06);
    k.box(mat.metal, INK, s * c, 0.96, (d + 0.4) / 2, 0.06, 0.06, d - 0.4);
    k.box(mat.metal, INK, s * c, 1.35, d, 0.08, 2.7, 0.08);
    k.box(mat.plain, 0x4a3e34, s * (c - 0.75), 0.3, d + 0.02, 1.3, 0.6, 0.42);
    for (let i = 0; i < 3; i++) k.add(new THREE.IcosahedronGeometry(0.3, 0), mat.plain, [0x3f6e34, 0x4f8040, 0x356030][i], s * (c - 0.33 - i * 0.42), 0.75, d + 0.02);
  }
}

/** Every front, its solids, its place on the phone's map, and what it sells at the door. */
export function* buildShops(q: LinqKit): Generator<string, void, void> {
  const { b, k } = q;
  const tables: THREE.Matrix4[] = [];
  const parasols: THREE.Matrix4[] = [];
  const tints: number[] = [];
  const facing = (t: Shop) => (t.side === 'N' ? 0 : Math.PI);
  for (const t of SHOPS) k.at(X((t.x0 + t.x1) / 2), 0, Z(t.z), facing(t), () => body(q, t, t.x1 - t.x0));
  for (const e of ENDS) k.at(X(e.x), 0, Z(e.z), e.yaw, () => body(q, e.shop, e.w));
  finish(q);
  yield 'linq fronts';

  // the small things, in stretches of about eighty metres
  const stretch = (t: Shop) => Math.floor((t.x0 + t.x1) / 2 / 80);
  for (let s = 0; s < 5; s++) {
    const mine = SHOPS.filter((t) => stretch(t) === s);
    if (!mine.length) continue;
    for (const t of mine) k.at(X((t.x0 + t.x1) / 2), 0, Z(t.z), facing(t), () => detail(q, t, t.x1 - t.x0));
    if (s === 4) for (const e of ENDS) k.at(X(e.x), 0, Z(e.z), e.yaw, () => detail(q, e.shop, e.w));
    finish(q, { x: X(s * 80 + 40), z: Z(-298), r: 170 }, false);
  }
  yield 'linq shop details';

  const white = new THREE.Color(0xfff0c8);
  for (const t of SHOPS) {
    const w = t.x1 - t.x0;
    const cx = X((t.x0 + t.x1) / 2);
    const out = t.side === 'N' ? 1 : -1;
    const zf = Z(t.z);
    if (t.side === 'S' && t.x1 < 92) b.collider(X(t.x0), X(t.x1), zf - PROUD, zf + SHALLOW, 0, t.h, true);
    else b.collider(X(t.x0), X(t.x1), Math.min(zf, zf + out * PROUD), Math.max(zf, zf + out * PROUD), 0, t.h, true);
    b.zone(t.name, X(t.x0), X(t.x1), Math.min(zf, zf + out * (t.patio ?? 2)), Math.max(zf, zf + out * (t.patio ?? 2)));
    if (t.patio) {
      const pw = patioWide(w);
      const zr = zf + out * t.patio;
      for (const s of [-1, 1]) {
        b.collider(cx + Math.min(s * 0.95, (s * pw) / 2), cx + Math.max(s * 0.95, (s * pw) / 2), zr - 0.12, zr + 0.12, 0, 1, true);
        b.collider(cx + (s * pw) / 2 - 0.08, cx + (s * pw) / 2 + 0.08, Math.min(zf + out * 0.4, zr), Math.max(zf + out * 0.4, zr), 0, 1, true);
      }
      const n = Math.max(1, Math.floor((pw / 2 - 1) / 2.5));
      for (const s of [-1, 1]) {
        for (let i = 0; i < n; i++) {
          const x = cx + s * (1.2 + ((pw / 2 - 1.2) * (i + 0.5)) / n);
          const z = zf + out * (t.patio / 2 + 0.25);
          tables.push(at(x, 0, z, t.side === 'N' ? 0 : Math.PI));
          b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 0.75, false);
          for (const e of [-1, 1]) b.seat({ kind: 'chair', x: x + e * 0.64, y: 0, z, h: 0.47, yaw: (-e * Math.PI) / 2, furniture: true, exitBack: true });
          if (!t.umbrella) continue;
          parasols.push(at(x, 0, z, i * 0.4));
          tints.push(t.umbrella);
        }
      }
      // bulbs from the front down to the posts
      const p = (x: number, y: number, z: number) => new THREE.Vector3(cx + x, y, zf + out * z);
      for (let i = 0; i <= 4; i++) {
        const x = (i / 4 - 0.5) * pw;
        for (let j = 0; j < 7; j++) {
          const [u, v] = [j / 7, (j + 1) / 7];
          const y = (e: number) => 4.1 - 1.4 * e - Math.sin(e * Math.PI) * 0.35;
          q.bulbs.line(p(x, y(u), 0.3 + u * (t.patio - 0.3)), p(x, y(v), 0.3 + v * (t.patio - 0.3)), new THREE.Color(0x2a2418));
          const at1 = p(x, y(v) - 0.05, 0.3 + v * (t.patio - 0.3));
          q.bulbs.point(at1.x, at1.y, at1.z, white);
        }
      }
    }
    if (t.sells) {
      const off = t.patio ? t.patio + 0.9 : 1.3;
      b.shopSpots.push({ kind: 'store', position: b.toWorld(cx, 0, zf + out * off), radius: 2.6, label: t.name, catalog: t.sells, hint: t.hint });
    }
  }
  patioTable(k, 0, 0, null);
  many(q, tables, 130, undefined, false);
  // the parasol: eight panels, a hanging edge, a pole
  k.add(new THREE.ConeGeometry(1.35, 0.55, 8, 1, true), q.mat.plain, 0xffffff, 0, 2.62, 0);
  const under = new THREE.ConeGeometry(1.33, 0.53, 8, 1, true);
  under.scale(-1, 1, 1); // (the same shape inside out: what a cat sees of it)
  k.add(under, q.mat.plain, 0xc8c0b4, 0, 2.6, 0);
  k.add(new THREE.CylinderGeometry(1.35, 1.35, 0.16, 8, 1, true), q.mat.plain, 0xe8e8e8, 0, 2.27, 0);
  k.cyl(q.mat.plain, 0xb08a5a, 0, 1.4, 0, 0.035, 0.035, 2.8, 6);
  many(q, parasols, 260, tints);
  yield 'linq patios';
}

