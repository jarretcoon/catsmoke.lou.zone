// The Las Vegas North Premium Outlets (`?district=heroNorthOutlets`), after photographs of its walks: one-storey houses in peach, buff and terracotta over a rose
// tile foot, shop windows to the ground, red and golden cloth on white trusses, squares of magenta and teal in the walls, white tents over the court, planters
// with date palms and grasses between metal benches, lamps with two lights, and the open-topped tower by Saks. Where things are: northOutletsPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { NORTH_HINTS } from '../world/northOutletsCatalogs';
import { clad, pierced, shade } from './civicKit.ts';
import type { Hole } from './civicKit.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, sheetOf, solid, solidRing, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import { clearing, lanes } from './laneClear.ts';
import { collector, deck, flatRoof, mat, picture } from './mandalayHeroKit.ts';
import type { Pt } from './mandalayHeroKit.ts';
import * as N from './northOutletsPlan.ts';
import { glassDoors, rollUp, tent } from './outletParts.ts';
import { HEAVY, SANS, SCRIPT, SERIF, disc, fill, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { DATE, SHRUB, plant } from './plantingKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { ROW_H, ROW_M, paintDisplays } from './windowDisplays.ts';

/** The roof deck behind the parapets, and the top of the shop windows. */
const ROOF = 6.4;
const GLASS = 3.9;
const DOOR = { w: 2.2, h: 2.85 } as const;
/** A pane, and its piece of the windows' picture. */
const PITCH = ROW_M / 8;
const PANE = { w: 4.36, y0: 0.27, y1: 4.15 } as const;

const [PEACH, BUFF, APRICOT, CREAM, TERRA] = [0xe2a26c, 0xe3c083, 0xd98f56, 0xe6d6b0, 0xc4704a];
const WALLS = [PEACH, BUFF, APRICOT, CREAM, PEACH, TERRA];
const [ROSE, WHITE, STEEL, SILVER, WOOD] = [0xa4503f, 0xf2efe8, 0x8f9498, 0xcfd3d6, 0x8b7a5e];
const [MAGENTA, TEAL] = [0xb52468, 0x2f9c98];
const [RED, GOLD] = [0xc62f24, 0xe0a02c];

/** Each house's cloth and its squares of color. */
const LOOKS: Readonly<Record<N.House, readonly [cloth: number, square: number]>> = {
  nike: [GOLD, TEAL], polo: [RED, MAGENTA], tommy: [RED, TEAL], skechers: [GOLD, MAGENTA], calvin: [RED, TEAL], gap: [GOLD, MAGENTA], coach: [RED, TEAL], kate: [GOLD, MAGENTA], levis: [RED, MAGENTA], crocs: [GOLD, TEAL],
  crew: [RED, TEAL], banana: [GOLD, MAGENTA], saks: [RED, MAGENTA], cake: [GOLD, MAGENTA], armani: [RED, MAGENTA], burberry: [RED, TEAL], boss: [GOLD, TEAL], eagle: [RED, MAGENTA],
};
/** Names set in a serif or in script, and in color; the others are dark block letters. */
const SERIFS = new Set(['brooks', 'polo', 'polokids', 'cosmetics', 'whbm', 'oliver', 'kay', 'zales', 'calvin', 'anntaylor', 'vince', 'victorias', 'occitane', 'ferragamo', 'skims', 'yurman', 'weitzman', 'tumi', 'swarovski', 'lucchese', 'hour', 'abercrombie', 'kate', 'banana', 'jcrew', 'clarins', 'canali', 'choo', 'allsaints',
  'longchamp', 'aritzia', 'varvatos', 'fontaine', 'citizen', 'tory', 'zimmermann', 'versace', 'boss', 'burberry', 'pandora', 'banter', 'guess', 'carolina', 'johnston', 'kors', 'purple']);
const SCRIPTS = new Set(['bahama', 'lovisa', 'robertgraham', 'whale', 'disney', 'cheesecake', 'clarks', 'reyn']);
const INKS: Readonly<Record<string, string>> = { purple: '#4a1d7a', guess: '#b01e2a', shake: '#2f7a34', starbucks: '#0c5a3c', chipotle: '#8a1c10', lids: '#22408a', lululemon: '#c01a30', famous: '#b01422', newbalance: '#b8142c', claires: '#5a2a9a', disney: '#1c3f9a', crocs: '#3f8a2a', levis: '#b0141e', pink: '#d02a86', subway: '#1a7a34',
  wok: '#a81c14', diesel: '#c01622', puma: '#1a1a1a', columbia: '#1c5ca8', creuset: '#d2561a', annes: '#1c4f94', cheesecake: '#7a2a14', gymboree: '#c25a1c' };

interface Mall {
  k: Kit;
  half: N.Half;
  o: { readonly x: number; readonly z: number };
  plaster: Faces;
  panes: Faces;
  cloth: Faces;
  door: Cell;
  over: Cell;
  name: Cell;
  dock: Cell;
}
/** The dark pane over a door. */
const transom: Paint = (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, w * 0.4, h);
  for (const [t, c] of dark ? [[0, '#f3dca8'], [1, '#c9a870']] as const : [[0, '#8f9ca6'], [0.5, '#4d565d'], [1, '#33383c']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  for (const [x, y, fw, fh] of [[0, 0, w, 6], [0, h - 5, w, 5], [0, 0, 6, h], [w - 6, 0, 6, h], [w / 2 - 3, 0, 6, h]]) fill(g, dark ? '#a89c80' : '#cfd3d6', x, y, fw, fh);
};
/** The mall's own board: white on black in a pale frame. */
const nameBoard: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#cbbf9f' : '#c9ccc8', 0, 0, w, h);
  fill(g, dark ? '#1d1a16' : '#16171a', 5, 5, w - 10, h - 10);
  type(g, 'LAS VEGAS', w / 2, h * 0.32, w * 0.42, h * 0.24, { font: SANS, color: '#f6f2ea' });
  type(g, 'PREMIUM OUTLETS', w / 2, h * 0.66, w * 0.84, h * 0.32, { font: SANS, color: '#f6f2ea' });
};
const made = new WeakMap<DistrictBuilder, Mall>();
function mall(b: DistrictBuilder, half: N.Half): Mall {
  let q = made.get(b);
  if (q) return q;
  const k = Kit.of(b, 'block');
  q = { k, half, o: N.NORTH_OUTLETS[half].origin, plaster: new Faces(), panes: new Faces(), cloth: new Faces(), door: k.art.cell(150, 194, glassDoors(2)), over: k.art.cell(150, 60, transom), name: k.art.cell(420, 84, nameBoard), dock: k.art.cell(120, 140, rollUp) };
  made.set(b, q);
  return q;
}
/** The frame of a wall from its left end to its right, and how long it is. */
function along(q: Mall, [a, b]: readonly [N.P, N.P]): [Frame, number] {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  return [new Frame(a[0] - q.o.x, a[1] - q.o.z, Math.atan2(-dz, dx)), Math.hypot(dx, dz)];
}

/** Cloth from the parapet's foot up and out over the walk, on a white rail, with the zigzag of its truss under it. */
function canopy(q: Mall, F: Frame, u0: number, u1: number, c: number): void {
  const { k, cloth } = q;
  const [y0, y1, out] = [5.75, 6.5, 2.35];
  const at = (u: number, t: number, d = 0): [number, number, number] => [u, y0 + (y1 - y0) * t + d, out * t];
  sheetOf(cloth, F, at(u0, 1), at(u1, 1), at(u1, 0.02), at(u0, 0.02), c);
  // (the sun comes through it)
  sheetOf(cloth, F, at(u1, 1), at(u0, 1), at(u0, 0.02), at(u1, 0.02), shade(c, 1.12));
  box(k.plain, F, u0, u1, y1 - 0.08, y1 + 0.06, out - 0.05, out + 0.05, WHITE);
  const n = Math.max(2, Math.round((u1 - u0) / 1.7));
  for (let i = 0; i < n; i++) {
    const [p, r] = [u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n];
    const [s, t] = i % 2 ? [1, 0.02] : [0.02, 1];
    // (seen from below only)
    sheetOf(k.plain, F, at(r - 0.05, t, -0.05), at(p - 0.05, s, -0.05), at(p + 0.05, s, -0.05), at(r + 0.05, t, -0.05), WHITE);
  }
  for (const u of [u0 + 0.05, u1 - 0.05]) k.plain.bar(F.p(u, 4.95, 0.02), F.p(u, y1 - 0.05, out), 0.07, WHITE);
}
/** A thin white roof over a door, hung on two rods. */
function hood(q: Mall, F: Frame, u: number, w: number): void {
  const { k } = q;
  box(k.plain, F, u - w / 2, u + w / 2, 4.02, 4.16, 0, 1.75, WHITE);
  for (const m of [-1, 1]) k.metal.bar(F.p(u + m * (w / 2 - 0.25), 4.14, 1.6), F.p(u + m * (w / 2 - 0.25), 5.7, 0.02), 0.045, STEEL);
}
/** Squares of color set in a wall, in one or two rows. */
function squares(q: Mall, F: Frame, u0: number, u1: number, y: number, rows: number, c: number): void {
  const n = Math.max(1, Math.floor((u1 - u0 - 0.6) / 2));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const u = u0 + ((u1 - u0) * (i + 0.5)) / n;
    const [l, e, lo, hi] = [u - 0.55, u + 0.55, y + r * 1.4, y + r * 1.4 + 1.1];
    sheetOf(q.k.plain, F, [l, lo, 0.02], [e, lo, 0.02], [e, hi, 0.02], [l, hi, 0.02], c);
    sheetOf(q.k.plain, F, [l, hi - 0.14, 0.03], [e, hi - 0.14, 0.03], [e, hi, 0.03], [l, hi, 0.03], shade(c, 0.6));
  }
}
/** The wall over the roof's edge, with its cap. */
function parapet(q: Mall, F: Frame, u0: number, u1: number, top: number, c: number): void {
  box(q.plaster, F, u0, u1, ROOF, top - 0.3, -0.42, 0, c, false);
  box(q.k.plain, F, u0 - 0.04, u1 + 0.04, top - 0.3, top, -0.5, 0.16, shade(c, 1.16));
}

let pane = 0;
/** Glass from u0 to u1 with the display behind it, a frame between the panes and a bar across. */
function glazing(q: Mall, F: Frame, u0: number, u1: number, y0: number): void {
  const n = Math.max(1, Math.round((u1 - u0) / PANE.w));
  const w = (u1 - u0) / n;
  const P = q.k.plain;
  for (let i = 0; i < n; i++) {
    const [l, r] = [u0 + w * i, u0 + w * (i + 1)];
    // (a narrow pane shows the middle of a display, never the whole one squeezed)
    const show = Math.min(PANE.w, w);
    const x = (((pane++ * 5) % 8) * PITCH + (PITCH - show) / 2) / ROW_M;
    q.panes.quad(F.p(l, y0, -0.24), F.p(r, y0, -0.24), F.p(r, GLASS, -0.24), F.p(l, GLASS, -0.24), 0xffffff, x, x + show / ROW_M, (y0 + 0.2) / ROW_H, PANE.y1 / ROW_H);
    for (const u of i ? [l] : [l + 0.05]) sheetOf(P, F, [u - 0.05, y0, -0.2], [u + 0.05, y0, -0.2], [u + 0.05, GLASS, -0.2], [u - 0.05, GLASS, -0.2], SILVER);
  }
  sheetOf(P, F, [u1 - 0.1, y0, -0.2], [u1, y0, -0.2], [u1, GLASS, -0.2], [u1 - 0.1, GLASS, -0.2], SILVER);
  for (const [y, h] of [[y0, 0.12], [2.95, 0.07], [GLASS - 0.09, 0.09]]) sheetOf(P, F, [u0, y, -0.19], [u1, y, -0.19], [u1, y + h, -0.19], [u0, y + h, -0.19], SILVER);
}

/** One shop: its windows between piers, its door, name, blade sign, and what hangs over them. No shop (null): the windows alone. */
function shopFront(b: DistrictBuilder, q: Mall, F: Frame, u0: number, u1: number, s: N.Shop | null, c: number, look: readonly [number, number], n: number): void {
  const { k } = q;
  const w = u1 - u0;
  const bays = Math.max(1, Math.round(w / 9.5));
  const bay = w / bays;
  const at = bays >> 1;
  const mid = u0 + bay * (at + 0.5);
  const holes: Hole[] = Array.from({ length: bays }, (_, i) => ({ u: u0 + bay * (i + 0.5), w: bay - 0.9, y0: s && i === at ? 0 : 0.45, y1: GLASS }));
  pierced(q.plaster, F, u0, u1, 0, ROOF, holes, 0, c, 0.26, shade(c, 0.72));
  for (const [i, h] of holes.entries()) {
    const [l, r] = [h.u - h.w / 2, h.u + h.w / 2];
    if (!s || i !== at) glazing(q, F, l, r, 0.45);
    else {
      const [dl, dr] = [mid - DOOR.w / 2, mid + DOOR.w / 2];
      hangCell(k.art, q.door, F, mid, 0.02, DOOR.w, DOOR.h - 0.02, -0.22);
      hangCell(k.art, q.over, F, mid, DOOR.h, DOOR.w, GLASS - DOOR.h, -0.22);
      if (dl - l > 0.5) for (const [a, e] of [[l, dl], [dr, r]]) glazing(q, F, a, e, 0);
    }
  }
  // the rose tile at the foot of the piers and under the windows
  let from = u0;
  for (const h of [...holes, null]) {
    const to = h ? h.u - h.w / 2 : u1;
    box(k.plain, F, from, to, 0, 0.9, 0, 0.05, ROSE, false);
    if (h?.y0) box(k.plain, F, to, h.u + h.w / 2, 0, h.y0, 0, 0.05, ROSE, false);
    if (h) from = h.u + h.w / 2;
  }
  const kind = n % 3;
  const top = kind === 2 ? 8.9 : 7.1 + ((n * 5) % 4) * 0.35;
  parapet(q, F, u0, u1, top, c);
  if (kind === 2) squares(q, F, u0, u1, 5.95, 2, look[1]);
  else canopy(q, F, u0 + 0.25, u1 - 0.25, look[0]);
  if (!s) return;
  if (kind) hood(q, F, mid, 3.4);
  const font = SCRIPTS.has(s.key) ? SCRIPT : SERIFS.has(s.key) ? SERIF : s.name.length < 5 ? HEAVY : SANS;
  const ink = INKS[s.key] ?? '#231e1b';
  const [long, high] = [Math.min(w - 1.4, s.name.length * 0.62 + 0.7, 9), s.name.length < 6 ? 0.98 : 0.8];
  const name = k.art.cell(long * 44, high * 44, (g, gw, gh, dark) => type(g, s.name, gw / 2, gh / 2, gw * 0.97, gh * 0.9, { font, color: dark ? '#fff1d2' : ink }));
  hangCell(k.art, name, F, mid, 5.62 - high, long, high, 0.05);
  // the little board on its bracket, across the walk
  const blade = k.art.cell(104, 58, (g, gw, gh, dark) => {
    fill(g, dark ? '#2c2620' : '#16130f', 0, 0, gw, gh);
    type(g, s.name, gw / 2, gh / 2, gw * 0.86, gh * 0.5, { font, color: dark ? '#fff3dc' : '#f4efe4' });
  });
  const u = Math.min(u1 - 0.35, mid + DOOR.w / 2 + 0.9);
  k.metal.bar(F.p(u, 3.86, 0), F.p(u, 3.86, 1.35), 0.06, 0x1b1b1e);
  for (const m of [-1, 1]) hangCell(k.art, blade, F.at(u + m * 0.02, 0.8, (m * Math.PI) / 2), 0, 3.22, 1, 0.56, 0);
  const [x, z] = F.g(mid, 1.1);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(x, 0, z), radius: 2.4, label: s.name, hint: NORTH_HINTS[s.key], catalog: `north-${s.key}` });
}

/** A wall with nothing to sell: rose foot, piers, squares of color, a dock door or two. */
function back(q: Mall, F: Frame, u0: number, u1: number, c: number, square: number, docks: boolean): void {
  const w = u1 - u0;
  parapet(q, F, u0, u1, 7.4, c);
  wall(q.plaster, F, u0, 0, u1, 0, 0, ROOF, c);
  box(q.k.plain, F, u0, u1, 0, 0.9, 0, 0.05, ROSE, false);
  if (w < 5) return;
  const n = Math.max(1, Math.round(w / 9));
  for (let i = 0; i <= n; i++) {
    const u = Math.min(u1 - 0.3, Math.max(u0 + 0.3, u0 + (w * i) / n));
    box(q.plaster, F, u - 0.3, u + 0.3, 0.05, 7.1, 0, 0.16, shade(c, 0.88), false);
    if (i === n) break;
    const [l, r] = [u0 + (w * i) / n + 0.7, u0 + (w * (i + 1)) / n - 0.7];
    if (docks && i % 4 === 2) {
      hangCell(q.k.art, q.dock, F, (l + r) / 2, 0.95, 2.7, 3.2, 0.06);
      box(q.k.plain, F, (l + r) / 2 - 1.6, (l + r) / 2 + 1.6, 4.2, 4.35, 0, 0.9, STEEL);
    } else if (i % 2 === 0) squares(q, F, l, r, 3.2, 2, square);
  }
}

function* houses(b: DistrictBuilder, half: N.Half): Generator<string> {
  const q = mall(b, half);
  const c = collector();
  const flat = deck(b, 0xb8b0a2);
  let n = 0;
  for (const [i, h] of (Object.keys(N.HOUSES) as N.House[]).entries()) {
    if (N.half(h) !== half) continue;
    const ring: readonly N.P[] = N.HOUSES[h].ring;
    for (let w = 0; w < ring.length; w++) {
      const [F, len] = along(q, N.wallOf(h, w));
      const front = N.WALLS.find((f) => f.house === h && f.wall === w);
      if (!front) {
        back(q, F, 0, len, WALLS[i % 4], LOOKS[h][1], len > 60);
        continue;
      }
      const whole = front.parts.reduce<number>((s, p) => s + (typeof p === 'number' ? Math.abs(p) : p.w), 0);
      let u = 0;
      for (const p of front.parts) {
        const next = u + (len * (typeof p === 'number' ? Math.abs(p) : p.w)) / whole;
        const color = WALLS[(i + n) % WALLS.length];
        if (typeof p === 'number' && (p < 0 || next - u < 2.4)) back(q, F, u, next, color, LOOKS[h][1], false);
        else shopFront(b, q, F, u, next, typeof p === 'number' ? null : p, color, LOOKS[h], n);
        u = next;
        n++;
        yield 'outlet shop';
      }
    }
    const local = ring.map(([x, z]): Pt => [x - q.o.x, z - q.o.z]);
    flatRoof(b, c, local, ROOF, flat);
    solidRing(b, local, 0, 7.4);
    yield 'outlet house';
  }
  c.done(b);
}

/** The tower: four walls with squares of color, open at the top, and its tenants' boards on the sides the freeway sees. */
function tower(b: DistrictBuilder, q: Mall): void {
  const { k } = q;
  const T = N.TOWER;
  const [W] = along(q, N.wallOf(T.house, T.wall));
  const F = W.at((T.from + T.to) / 2, 0);
  const [hw, hd, lid] = [(T.to - T.from) / 2, T.deep, T.top - 6.2];
  const sides: [Frame, number][] = [[F.at(0, hd), hw], [F.at(hw, 0, Math.PI / 2), hd], [F.at(0, -hd, Math.PI), hw], [F.at(-hw, 0, -Math.PI / 2), hd]];
  for (const [i, [G, h]] of sides.entries()) {
    wall(q.plaster, G, -h, 0, h, 0, 0, lid, PEACH);
    box(k.plain, G, -h, h, 0, 0.9, 0, 0.06, ROSE, false);
    // the open frame: two piers and a beam, magenta inside
    for (const m of [-1, 1]) box(q.plaster, G, m * (h - 0.45) - 0.45, m * (h - 0.45) + 0.45, lid, T.top - 1.2, -0.9, 0, PEACH);
    box(q.plaster, G, -h, h, T.top - 1.2, T.top, -0.9, 0, PEACH);
    box(k.plain, G, -h - 0.08, h + 0.08, T.top, T.top + 0.18, -1, 0.1, shade(PEACH, 1.16));
    box(k.plain, G, -h + 0.9, h - 0.9, lid, lid + 1.4, -0.3, -0.1, MAGENTA);
    for (let y = 8.4; y < lid - 1.6; y += 2.6) {
      const u = i % 2 ? 0 : -h + 1.1;
      sheetOf(k.plain, G, [u - 0.5, y, 0.02], [u + 0.5, y, 0.02], [u + 0.5, y + 1, 0.02], [u - 0.5, y + 1, 0.02], MAGENTA);
    }
  }
  const says: [string, string, string, string][] = [['Saks OFF 5TH', '#14110f', '#f6f2ea', SERIF], ['Theory', '', '#231e1b', SANS], ['PANDORA', '', '#231e1b', SERIF]];
  for (const [j, [text, ground, ink, font]] of says.entries()) {
    const cell = k.art.cell(200, j ? 50 : 100, (g, w, h, dark) => {
      if (ground) fill(g, ground, 0, 0, w, h);
      type(g, text, w / 2, h / 2, w * 0.9, h * (j ? 0.8 : 0.42), { font, color: dark ? '#fff3dc' : ink });
    });
    for (const s of [0, 2]) hangCell(k.art, cell, sides[s][0], 1.1, [14.6, 12.7, 11.1][j], 4, j ? 1 : 2, 0.05);
  }
  solid(b, F, -hw, hw, -hd, hd, 0, T.top);
}

/** The coffee kiosk in the east walk: a counter all round, a green board on each long side, a flat roof on four posts. */
function kiosk(b: DistrictBuilder, q: Mall): void {
  const { k } = q;
  const way = N.WALKS[4];
  const F = new Frame(N.KIOSK.at[0] - q.o.x, N.KIOSK.at[1] - q.o.z, Math.atan2(-(way.b[1] - way.a[1]), way.b[0] - way.a[0]));
  const [hw, hd] = [2.6, 1.25];
  box(k.plain, F, -hw, hw, 0, 1.02, -hd, hd, 0x3a2c22);
  box(k.plain, F, -hw - 0.12, hw + 0.12, 1.02, 1.1, -hd - 0.12, hd + 0.12, 0xd8cdb8);
  box(k.plain, F, -1.5, 1.5, 1.1, 1.75, -0.35, 0.35, 0x26211d);
  for (const [i, u] of [-1.1, -0.35, 0.5, 1.15].entries()) box(k.metal, F, u - 0.25, u + 0.25, 1.75, 2.1 + (i % 2) * 0.15, -0.25, 0.25, [STEEL, 0x2f2a26, SILVER, 0x7a3a24][i]);
  for (const u of [-hw + 0.1, hw - 0.1]) for (const v of [-hd + 0.1, hd - 0.1]) {
    const [x, z] = F.g(u, v);
    k.metal.post(x, z, 0.05, 1.1, 3, STEEL, 8);
  }
  box(k.plain, F, -3.6, 3.6, 3.55, 3.75, -2.1, 2.1, WHITE);
  const board = k.art.cell(300, 40, (g, w, h, dark) => {
    fill(g, dark ? '#0d6b47' : '#0b5b3c', 0, 0, w, h);
    disc(g, '#f4f1e8', h * 0.62, h / 2, h * 0.34);
    disc(g, '#0b5b3c', h * 0.62, h / 2, h * 0.24);
    type(g, 'STARBUCKS COFFEE', w * 0.56, h / 2, w * 0.76, h * 0.6, { font: SANS, color: '#ffffff' });
  });
  box(k.plain, F, -hw, hw, 3, 3.55, -hd, hd, 0x0b5b3c);
  for (const G of [F.at(0, hd), F.at(0, -hd, Math.PI)]) hangCell(k.art, board, G, 0, 3.02, 5, 0.5, 0.03);
  for (const [w, h] of [[-hw, 0], [hw, Math.PI]]) sheetOf(k.lamp, F.at(w * 0.2, 0, h), [-1.6, 3.53, 1.3], [1.6, 3.53, 1.3], [1.6, 3.53, 1.9], [-1.6, 3.53, 1.9], 0xfff0cc);
  solid(b, F, -hw - 0.1, hw + 0.1, -hd - 0.1, hd + 0.1, 0, 3.6, false);
  const [x, z] = F.g(0, hd + 0.9);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(x, 0, z), radius: 2.2, label: 'Starbucks', hint: 'the kiosk, same names', catalog: 'north-starbucks' });
}

const tents: Readonly<Record<N.Half, (b: DistrictBuilder, q: Mall) => void>> = {
  // the white sail at Polo's corner
  south(b, q) {
    const p = N.SAIL.ring.map(([x, z]): [number, number, number] => [x - q.o.x, 4.7, z - q.o.z]);
    q.cloth.tri(p[0], p[1], p[2], WHITE);
    q.cloth.tri(p[2], p[1], p[0], WHITE);
    const [x, , z] = p[1];
    q.k.metal.post(x, z, 0.12, 0, 4.8, WHITE, 10);
    b.collider(x - 0.13, x + 0.13, z - 0.13, z + 0.13, 0, 4.8, true);
    // the mall's name on its back wall, for the parkway, and at the corner of the way in
    const [W, len] = along(q, N.wallOf('calvin', 2));
    box(q.k.plain, W, len / 2 - 5.6, len / 2 + 5.6, 5.7, 8, -0.3, 0.14, 0x2a2b2e);
    hangCell(q.k.art, q.name, W, len / 2, 5.75, 11, 2.2, 0.16);
    const F = new Frame(N.MONUMENT.at[0] - q.o.x, N.MONUMENT.at[1] - q.o.z, N.MONUMENT.yaw);
    box(q.plaster, F, -3.4, 3.4, 0, 2.6, -0.42, 0.42, ROSE);
    box(q.k.plain, F, -3.55, 3.55, 2.6, 2.75, -0.5, 0.5, shade(ROSE, 1.2));
    for (const s of [0, Math.PI]) hangCell(q.k.art, q.name, F.at(0, 0, s), 0, 0.85, 6, 1.2, 0.44);
    solid(b, F, -3.4, 3.4, -0.42, 0.42, 0, 2.75);
  },
  // two peaks over the court between the long blocks
  north(b, q) {
    const c = N.COURT;
    const F = new Frame((c.a[0] + c.b[0]) / 2 - q.o.x, (c.a[1] + c.b[1]) / 2 - q.o.z, Math.atan2(-(c.b[1] - c.a[1]), c.b[0] - c.a[0]) + Math.PI / 2);
    tent(b, q.k, F, 5.2, 15, 5.6, 6.4);
    // a board at each end of it, on two posts, read from both sides
    const sign = q.k.art.cell(330, 52, (g, w, h, dark) => {
      fill(g, dark ? '#8a1b50' : '#a82060', 0, 0, w, h);
      type(g, 'FOOD COURT', w / 2, h / 2, w * 0.9, h * 0.66, { font: SANS, color: '#fff4de' });
    });
    for (const s of [0, Math.PI]) {
      const G = F.at(0, 0, s).at(0, 16.4);
      box(q.k.plain, G, -3.5, 3.5, 3.9, 5.05, -0.09, 0.09, WHITE);
      for (const r of [0, Math.PI]) hangCell(q.k.art, sign, G.at(0, 0, r), 0, 3.97, 6.8, 1.01, 0.1);
      for (const u of [-3.4, 3.4]) {
        const [x, z] = G.g(u, 0);
        q.k.metal.post(x, z, 0.09, 0, 5.05, WHITE, 10);
        b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 5.05, true);
      }
    }
    tower(b, q);
    kiosk(b, q);
  },
};

/** A bench of steel with slats, its back to the planter behind it. */
function bench(b: DistrictBuilder, k: Kit, F: Frame): void {
  for (const v of [0.02, 0.17, 0.32]) box(k.plain, F, -0.85, 0.85, 0.43, 0.46, v, v + 0.12, WOOD);
  for (const y of [0.55, 0.69, 0.83]) box(k.plain, F, -0.85, 0.85, y, y + 0.1, -0.07, -0.03, WOOD);
  for (const u of [-0.92, 0.92]) {
    box(k.metal, F, u - 0.03, u + 0.03, 0, 0.62, 0.36, 0.42, SILVER);
    box(k.metal, F, u - 0.03, u + 0.03, 0, 0.95, -0.08, -0.02, SILVER);
    box(k.metal, F, u - 0.03, u + 0.03, 0.6, 0.65, -0.08, 0.44, SILVER);
  }
  solid(b, F, -0.95, 0.95, -0.08, 0.44, 0, 0.46, false);
}

function* walks(b: DistrictBuilder, half: N.Half): Generator<string> {
  const q = mall(b, half);
  const { k, o } = q;
  tents[half](b, q);
  yield 'outlet tent';
  const [w0] = N.WALKS;
  plazaFloors(b, [N.PAVED[half]], { base: '#bdb4a6', joint: '#9d9488', along: [w0.b[0] - w0.a[0], w0.b[1] - w0.a[1]], slabs: 4, metres: 6.4 }, FLOOR_Y);
  yield 'outlet paving';
  const { long, wide, high } = N.PLANTER;
  const green: number[] = [];
  for (const [i, p] of N.PLANTERS.entries()) {
    if (p.half !== half) continue;
    const F = new Frame(p.x - o.x, p.z - o.z, Math.atan2(-p.uz, p.ux));
    for (const [u0, u1, v0, v1] of [[-long / 2, long / 2, wide / 2 - 0.12, wide / 2], [-long / 2, long / 2, -wide / 2, -wide / 2 + 0.12], [-long / 2, -long / 2 + 0.12, -wide / 2, wide / 2], [long / 2 - 0.12, long / 2, -wide / 2, wide / 2]]) box(k.plain, F, u0, u1, 0, high, v0, v1, 0x7a5240);
    sheetOf(k.plain, F, [-long / 2, high - 0.08, wide / 2], [long / 2, high - 0.08, wide / 2], [long / 2, high - 0.08, -wide / 2], [-long / 2, high - 0.08, -wide / 2], 0x8a5a3c);
    solid(b, F, -long / 2, long / 2, -wide / 2, wide / 2, 0, high, false);
    green.push(DATE, p.x, p.z, 7.4 + ((i * 5) % 6) * 0.3);
    for (const [j, u] of [-1.95, -1.2, 1.15, 1.9].entries()) green.push(SHRUB, p.x + p.ux * u, p.z + p.uz * u, 0.44 + ((i + j) % 3) * 0.05);
  }
  yield 'outlet planters';
  for (const [i, s] of N.BENCHES.entries()) {
    if (s.half !== half) continue;
    // (its back to the planter: the benches come in pairs, first the one before it)
    const m = i % 2 ? 1 : -1;
    bench(b, k, new Frame(s.x - o.x, s.z - o.z, Math.atan2(s.ux * m, s.uz * m)));
  }
  for (const l of N.LAMPS) {
    if (l.half !== half) continue;
    const F = new Frame(l.x - o.x, l.z - o.z, Math.atan2(-l.uz, l.ux));
    const [x, z] = F.g(0, 0);
    k.plain.post(x, z, 0.22, 0, 0.45, 0xb8b0a2, 10);
    k.metal.post(x, z, 0.075, 0.45, 4.5, STEEL, 8);
    k.metal.bar(F.p(-0.55, 4.4, 0), F.p(0.55, 4.4, 0), 0.07, STEEL);
    for (const u of [-0.55, 0.55]) {
      const [lx, lz] = F.g(u, 0);
      k.lamp.post(lx, lz, 0.13, 4.4, 4.68, 0xfff2d0, 10, 0.27);
      k.metal.post(lx, lz, 0.42, 4.68, 4.74, STEEL, 14);
    }
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 4.5, true);
  }
  yield 'outlet lamps';
  for (const s of N.SHOPPERS) if (s.half === half) b.crowd.tourists.push({ pts: s.pts.map(([x, z]): [number, number] => [x, z]), prop: s.prop, y: FLOOR_Y });
  yield* plant(b, green, o);
  yield 'outlet palms';
  clad(b, q.plaster, 'stucco', 0xffd9ae, 0.16);
  q.cloth.mesh(b, mat(b, { vertexColors: true, emissive: 0xff9a60, roughness: 0.8 }, 0.12), true);
  yield 'outlet stucco';
  const show = (night: boolean): THREE.CanvasTexture => picture(b, 4096, 512, (g) => paintDisplays(g, 4096, 512, night, '#c9b48c', '#1b1b1e'));
  const day = show(false);
  yield 'outlet windows by day';
  const night = show(true);
  yield 'outlet windows by night';
  q.panes.mesh(b, mat(b, { map: day, emissiveMap: night, emissive: 0xffffff, roughness: 0.4 }, 0.85), false);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const ids: string[] = [];
  for (const half of ['south', 'north'] as const) {
    const { id, origin, site } = N.NORTH_OUTLETS[half];
    ids.push(...await raiseDistrict(tidy, {
      id,
      zone: N.NORTH_OUTLETS.zone,
      origin,
      site,
      seenFrom: 340,
      near: LOW_NEAR,
      paving: null,
      estimate: { vertices: half === 'south' ? 100000 : 205000, geometryMB: half === 'south' ? 7 : 14, canvasMB: 50 },
      pieces: [(b) => houses(b, half), (b) => walks(b, half)],
    }));
  }
  return ids;
}
