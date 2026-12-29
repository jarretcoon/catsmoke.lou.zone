import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { facadeMaterial } from './buildings';
import './walkinCatalogsMM';
import { GUEST_SHIRTS, Kit, buildPeople, glassMat, glowMat, usableGate, vcMat, type PeopleLists } from './interiorKit';
import { mat } from './props';
import { Merger } from './southKit';
import { canvasTex, lazyInterior, mapGlow, mapLit, prng } from './themedKit';
import { SignSheet, ceilRect, floorRect, gateOf } from './walkinKit';
import { looksUsable } from './usable';

/*
 * M&M'S WORLD, the walk-in (Showcase Mall, east side of the Strip, next to the MGM Grand). The old solid block is now a
 * hollow shell with a 6 m door in the Strip-side wall (buildMMsWorldShell, called from the Showcase Mall in
 * southStrip.ts); this is the store behind it: one tall atrium (the real one is four floors of candy), a curved
 * Wall of Chocolate of glowing candy tubes on the east wall with the cup counter in front of it, three levels of
 * balconies with their shelves and the escalators between them (seen from the ground floor), a mobile of giant candies,
 * the six spokescandies, an apparel and gift corner with the cash counter, and the MY M&M'S printing station.
 * The dressing is lazy and door-gated (nothing is drawn from the street).
 */

// the outer shell (the old block): x 30…68, z 375.2…405, 16 m tall, 0.8 m walls
const WX0 = 30;
const WX1 = 68;
const WZ0 = 375.2;
const WZ1 = 405;
const T = 0.8;
const H = 16;
// the room inside
const IX0 = WX0 + T; // 30.8
const IX1 = WX1 - T; // 67.2
const IZ0 = WZ0 + T; // 376
const IZ1 = WZ1 - T; // 404.2
const CEIL = 15.4;
// the door, in the Strip-side (west) wall
const DZ = 394;
const DW = 6;
const DH = 3.8;
// the Wall of Chocolate: an arc on the east side
const CX = 53;
const CZ = 390.1;
const RW = 12; // radius of the tube wall
const RC = 9.6; // radius of the cup counter
// balcony floors
const LV = [4.4, 8.2, 12.0];
const PLATE = 0.45;
const PX1 = 60; // the balconies end here (the wall of tubes rises behind)
const PD = 5.5; // depth of the north and south balconies
const PW = 4.7; // width of the west balcony
const SZ0 = IZ1 - PD; // 398.7
const NZ1 = IZ0 + PD; // 381.5

// the three escalator flights: from (xa, ya) up to (xb, yb) along z; ground -> level 2 -> 3 -> 4
const FLIGHTS: Array<[number, number, number, number, number]> = [
  [34.4, 0.1, 45, LV[0], 382.4],
  [45, LV[0], 35.2, LV[1], 384.0],
  [35.2, LV[1], 45, LV[2], 385.6],
];
/** An edge from a0 to a1 with the gaps (where an escalator lands) cut out. */
function railSegs(a0: number, a1: number, gaps: Array<[number, number]>): Array<[number, number]> {
  let cur = a0;
  const segs: Array<[number, number]> = [];
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (g0 > cur) segs.push([cur, Math.min(g0, a1)]);
    cur = Math.max(cur, g1);
  }
  if (cur < a1) segs.push([cur, a1]);
  return segs;
}
const RAIL_GAPS: Array<Array<[number, number]>> = [[[44, 47.4]], [], [[44, 47.4]]];
type Rail = ['x' | 'z', number, number, number, Array<[number, number]>];
/** Every glass rail on level `li`: the balcony edges and the open sides of the escalator landings. */
function railsFor(li: number): Rail[] {
  const r: Rail[] = [
    ['x', NZ1, IX0 + PW, PX1, RAIL_GAPS[li]],
    ['x', SZ0, IX0 + PW, PX1, []],
    ['z', PX1, IZ0, NZ1, []],
    ['z', PX1, SZ0, IZ1, []],
    ['z', IX0 + PW, NZ1, SZ0, li === 1 ? [[NZ1, 387.2]] : []],
  ];
  if (li === 1) r.push(['z', 36.4, NZ1, 383.3, []], ['z', 36.4, 386.3, 387.2, []], ['x', 387.2, IX0 + PW, 36.4, []]);
  else {
    const zEnd = li === 0 ? 385 : 386.4;
    r.push(['z', 47.4, NZ1, zEnd, []], ['x', zEnd, 44, 47.4, []]);
  }
  return r;
}

const CANDY = [0xd8202e, 0xf2781e, 0xf4c21b, 0x2a9a4a, 0x2a6ad8, 0x6a3a1e];
const face = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);

// ---------------------------------------------------------------- the shell
/** The hollow block: walls (with the door and its lintel), roof, colliders. Replaces the solid box in buildShowcase. */
export function buildMMsWorldShell(b: WorldBuilder): void {
  const fac = facadeMaterial(b, { wall: '#6f7c86', mullion: '#9aa6b0', glass: '#2a3640', lit: '#e8f2ff', cols: 6, rows: 4, style: 2, seed: 421 }, 30, 16, { metal: 0.6, rough: 0.25 });
  const inner = mat(0x2c2634, 0.8);
  const roof = mat(0x3a3d44, 0.7);
  const mg = new Merger();
  // the outside of a wall: a plane with the window grid at the density the old block had
  const outer = (cx: number, y0: number, cz: number, w: number, h: number, ry: number) => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 30, (uv.getY(i) * h) / 16);
    g.rotateY(ry);
    g.translate(cx, y0 + h / 2, cz);
    mg.add(g, fac);
  };
  const dz0 = DZ - DW / 2;
  const dz1 = DZ + DW / 2;
  outer(WX0 - 0.005, 0, (WZ0 + dz0) / 2, dz0 - WZ0, H, -Math.PI / 2);
  outer(WX0 - 0.005, 0, (dz1 + WZ1) / 2, WZ1 - dz1, H, -Math.PI / 2);
  outer(WX0 - 0.005, DH, DZ, DW, H - DH, -Math.PI / 2);
  outer((WX0 + 46) / 2, 0, WZ0 - 0.005, 46 - WX0, H, Math.PI);
  outer((WX0 + WX1) / 2, 0, WZ1 + 0.005, WX1 - WX0, H, 0);
  // the wall bodies (the thickness, the door reveal and the inside face until the room is built)
  mg.box(inner, WX0 + T / 2, H / 2, (WZ0 + dz0) / 2, T, H, dz0 - WZ0, 0, true);
  mg.box(inner, WX0 + T / 2, H / 2, (dz1 + WZ1) / 2, T, H, WZ1 - dz1, 0, true);
  mg.box(inner, WX0 + T / 2, (DH + H) / 2, DZ, T, H - DH, DW, 0, true);
  mg.box(inner, (WX0 + WX1) / 2, H / 2, WZ0 + T / 2, WX1 - WX0, H, T, 0, true);
  mg.box(inner, (WX0 + WX1) / 2, H / 2, WZ1 - T / 2, WX1 - WX0, H, T, 0, true);
  mg.box(inner, WX1 - T / 2, H / 2, (WZ0 + WZ1) / 2, T, H, WZ1 - WZ0, 0, true);
  mg.box(roof, (WX0 + WX1) / 2, H - 0.3, (WZ0 + WZ1) / 2, WX1 - WX0, 0.6, WZ1 - WZ0, 0, true);
  mg.flush(b);
  b.collider(WX0, WX0 + T, WZ0, dz0, 0, H, true);
  b.collider(WX0, WX0 + T, dz1, WZ1, 0, H, true);
  b.collider(WX0, WX0 + T, dz0, dz1, DH, H, true);
  b.collider(WX0, WX1, WZ0, WZ0 + T, 0, H, true);
  b.collider(WX0, WX1, WZ1 - T, WZ1, 0, H, true);
  b.collider(WX1 - T, WX1, WZ0, WZ1, 0, H, true);
}

// ---------------------------------------------------------------- textures
/** Terrazzo with candy chips, 5 m tiles. */
function terrazzo(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    const rnd = prng(311);
    ctx.fillStyle = '#efe8dc';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const c = CANDY[Math.floor(rnd() * CANDY.length)];
      ctx.fillStyle = `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${0.5 + rnd() * 0.4})`;
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 0.7 + rnd() * 1.7, 0, 6.3);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(120,100,80,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, w, h);
  }, true);
}

/** A dark plum ceiling with rings of candy-coloured light, 6 m tiles. */
function ceilingTex(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3a2442';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#ff5a5a', '#ffb040', '#ffe45a', '#6adf8a', '#6a9aff', '#c88a5a'];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const cx = 32 + i * 64;
        const cy = 32 + j * 64;
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
        g.addColorStop(0, cols[(i + j * 2) % cols.length]);
        g.addColorStop(0.5, cols[(i + j * 2) % cols.length] + 'aa');
        g.addColorStop(1, 'rgba(58,36,66,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - 28, cy - 28, 56, 56);
      }
    }
  }, true);
}

/** Shelves of candy bags, mugs, plush and folded tees (a strip of wall). */
function merchTex(seed: number, apparel: boolean): THREE.CanvasTexture {
  return canvasTex(2048, 192, (ctx, w, h) => {
    const rnd = prng(seed);
    ctx.fillStyle = '#2a1a30';
    ctx.fillRect(0, 0, w, h);
    const rows = 3;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y1 = (r + 1) * rh;
      let x = 6;
      while (x < w - 30) {
        const c = CANDY[Math.floor(rnd() * CANDY.length)];
        const hex = `#${c.toString(16).padStart(6, '0')}`;
        const kind = apparel ? Math.floor(rnd() * 3) : Math.floor(rnd() * 4);
        if (kind === 0) {
          // a bag of candy: coloured, a white band and an M
          const bw = 24 + rnd() * 16;
          const bh = rh * (0.55 + rnd() * 0.3);
          ctx.fillStyle = hex;
          ctx.fillRect(x, y1 - bh - 5, bw, bh);
          ctx.fillStyle = '#fff';
          ctx.fillRect(x + 2, y1 - bh * 0.62 - 5, bw - 4, bh * 0.22);
          ctx.fillStyle = hex;
          ctx.font = `bold ${Math.round(bh * 0.2)}px Arial`;
          ctx.fillText('m', x + bw * 0.4, y1 - bh * 0.46 - 5);
          x += bw + 4;
        } else if (kind === 1) {
          // a folded tee: a stack of two
          const bw = 38 + rnd() * 10;
          ctx.fillStyle = hex;
          ctx.fillRect(x, y1 - 12 - 5, bw, 12);
          ctx.fillStyle = CANDY[Math.floor(rnd() * CANDY.length)] === c ? '#fff' : `#${CANDY[Math.floor(rnd() * CANDY.length)].toString(16).padStart(6, '0')}`;
          ctx.fillRect(x + 3, y1 - 24 - 5, bw - 6, 12);
          x += bw + 6;
        } else if (kind === 2) {
          // a mug or a plush
          const bw = 22 + rnd() * 8;
          ctx.fillStyle = hex;
          ctx.beginPath();
          ctx.ellipse(x + bw / 2, y1 - bw * 0.7 - 5, bw / 2, bw * 0.7, 0, 0, 6.3);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.fillRect(x + bw * 0.28, y1 - bw * 0.9 - 5, 3, 3);
          ctx.fillRect(x + bw * 0.6, y1 - bw * 0.9 - 5, 3, 3);
          x += bw + 5;
        } else {
          // a tall tin
          const bw = 18 + rnd() * 8;
          const bh = rh * (0.6 + rnd() * 0.25);
          ctx.fillStyle = hex;
          ctx.fillRect(x, y1 - bh - 5, bw, bh);
          ctx.fillStyle = '#ffd400';
          ctx.fillRect(x, y1 - bh - 5, bw, 5);
          x += bw + 5;
        }
      }
      ctx.fillStyle = '#c8b090';
      ctx.fillRect(0, y1 - 5, w, 5);
    }
  });
}

// ---------------------------------------------------------------- the spokescandies
/** A giant M&M'S character on the floor, facing local +z: oval body, big eyes, smile, white gloves and shoes. */
function candyFigure(k: Kit, x: number, z: number, ry: number, color: number, s: number, kind: 'plain' | 'peanut' | 'lady' = 'plain'): void {
  const shell = vcMat(0.3, 0.1);
  const white = vcMat(0.55);
  const black = vcMat(0.45);
  const bw = kind === 'peanut' ? 1.2 : 1.43;
  const bh = kind === 'peanut' ? 1.75 : 1.55;
  const cy = (0.75 + bh) * s;
  k.at(x, 0, z, ry, () => {
    const body = new THREE.SphereGeometry(1, 22, 16);
    body.scale(bw * s, bh * s, 0.85 * s);
    k.add(body, shell, color, 0, cy, 0);
    for (const sx of [-1, 1]) {
      k.add(new THREE.SphereGeometry(0.32 * s, 12, 10), white, 0xffffff, sx * 0.44 * s, cy + 0.55 * s, 0.78 * s);
      k.add(new THREE.SphereGeometry(0.14 * s, 10, 8), black, 0x111111, sx * 0.4 * s, cy + 0.52 * s, 1.02 * s);
      if (kind !== 'peanut') k.box(black, 0x111111, sx * 0.5 * s, cy + 0.98 * s, 0.9 * s, 0.34 * s, 0.05 * s, 0.05 * s, 0, 0, sx * -0.35);
      // arms and gloves
      k.cyl(white, 0xffffff, sx * (bw + 0.35) * s, cy - 0.15 * s, 0.1 * s, 0.09 * s, 0.09 * s, 1.1 * s, 6, 0, 0, sx * 0.55);
      k.add(new THREE.SphereGeometry(0.26 * s, 10, 8), white, 0xffffff, sx * (bw + 0.75) * s, cy - 0.58 * s, 0.1 * s);
      // legs and shoes
      k.cyl(black, 0x111111, sx * 0.5 * s, 0.45 * s, 0, 0.07 * s, 0.07 * s, 0.75 * s, 6);
      k.box(kind === 'lady' ? white : white, 0xffffff, sx * 0.5 * s, 0.14 * s, 0.14 * s, 0.7 * s, 0.28 * s, 0.55 * s);
    }
    const smile = new THREE.TorusGeometry(0.42 * s, 0.06 * s, 6, 16, Math.PI);
    k.add(smile, black, 0x111111, 0, cy - 0.05 * s, 0.8 * s, 0, 0, Math.PI);
    // the white m on the belly: three legs and two arches, tipped to lie on the shell
    const bz = (x: number, y: number) => 0.85 * s * Math.sqrt(1 - (y / bh) ** 2 - (x / bw) ** 2);
    const tip = Math.atan(((0.8 / bh ** 2) * 0.85 ** 2 * s) / bz(0, 0.8));
    k.at(0, cy, 0, 0, () => {
      for (const x of [-0.32, 0, 0.32]) k.box(white, 0xffffff, x * s, -0.88 * s, bz(x, 0.88) + 0.01 * s, 0.11 * s, 0.36 * s, 0.06 * s, 0, tip);
      for (const x of [-0.16, 0.16]) k.add(new THREE.TorusGeometry(0.16 * s, 0.055 * s, 6, 8, Math.PI), white, 0xffffff, x * s, -0.7 * s, bz(x, 0.68) + 0.01 * s, 0, tip);
    });
  });
}

// ---------------------------------------------------------------- the room
export function buildMMsWorldWalkIn(b: WorldBuilder): void {
  const gate = gateOf(IX0, IX1, IZ0, IZ1, CEIL + 0.5, [{ side: 'west', at: DZ, width: DW }]);
  usableGate(gate);
  const sans = '"Arial Black", Impact, sans-serif';
  const sheet = new SignSheet([2048, 1024]);
  const sTitle = sheet.text(1400, 210, "M&M'S WORLD", '#ffd400', '#3a1a0a', sans, 'LAS VEGAS • FOUR FLOORS OF CHOCOLATE', '#d8202e');
  const sWall = sheet.text(1300, 200, 'WALL OF CHOCOLATE', '#ffffff', '#2a1030', sans, 'pick your colours • fill your cup', '#f2781e');
  const sL1 = sheet.text(900, 120, "LEVEL 1 • EVERYTHING M&M'S", '#ffffff', '#c8202e', sans, undefined, '#ffd400');
  const sL2 = sheet.text(900, 120, 'LEVEL 2 • FUN & GAMES', '#ffffff', '#1f5fc4', sans, undefined, '#ffd400');
  const sL3 = sheet.text(900, 120, 'LEVEL 3 • ETHEL M CHOCOLATES', '#ffe9c0', '#5a2a14', sans, undefined, '#ffd400');
  const sL4 = sheet.text(900, 120, "LEVEL 4 • EVERYTHING LAS VEGAS • 3D MOVIE", '#ffffff', '#2a9a4a', sans, undefined, '#ffd400');
  const sPrint = sheet.text(900, 190, "MY M&M'S", '#ffffff', '#d8202e', sans, 'your face or your message on a candy', '#ffd400');
  const sEsc = sheet.text(700, 110, 'ESCALATORS ↑ LEVELS 2 • 3 • 4', '#ffffff', '#3a1a0a', sans, undefined, '#ffd400');
  const sShop = sheet.text(760, 130, "M&M'S APPAREL & GIFTS", '#ffffff', '#6a2a8a', sans, 'tees • caps • mugs • plush', '#ffd400');

  // zones: the whole atrium is one, the rooms in it are smaller and win (names use the INDOOR_ZONE words)
  b.zone("M&M'S World • Atrium", IX0, IX1, IZ0, IZ1);
  b.zone("M&M'S World • Lobby", IX0, 39.5, DZ - 5.5, DZ + 5.5);
  b.zone('Wall of Chocolate • Atrium', 57.5, IX1, 380.5, 399.7);
  b.zone("M&M'S World • Shoppes", 31, 55, 396.4, IZ1);

  // ---- solid things
  const statue = (x: number, z: number, r: number, h: number) => b.collider(x - r, x + r, z - r, z + r, 0, h, true);
  statue(45, 386.6, 1.7, 6.5); // giant Red
  statue(45, 397.8, 1.7, 5.5); // giant Yellow
  statue(33.9, 389.2, 0.9, 3.2); // Ms. Green
  statue(33.9, 398.8, 0.9, 3.2); // Blue
  statue(57.8, 378.6, 0.9, 3.2); // Orange
  statue(57.8, 401.4, 0.9, 3.2); // Brown
  // the balconies, their glass rails and the three escalator flights are real: Lou rides up (stairs, both ways) to levels 2, 3 and 4
  LV.forEach((L, li) => {
    b.collider(IX0, PX1, IZ0, NZ1, L - PLATE, L);
    b.collider(IX0, PX1, SZ0, IZ1, L - PLATE, L);
    b.collider(IX0, IX0 + PW, NZ1, SZ0, L - PLATE, L);
    if (li === 0) b.collider(44, 47.4, NZ1, 385, L - PLATE, L);
    if (li === 1) b.collider(IX0 + PW - 1.6, 36.4, NZ1, 387.2, L - PLATE, L);
    if (li === 2) b.collider(44, 47.4, NZ1, 386.4, L - PLATE, L);
    for (const [axis, fixed, a0, a1, gaps] of railsFor(li)) {
      for (const [s0, s1] of railSegs(a0, a1, gaps)) {
        if (axis === 'x') b.collider(s0, s1, fixed - 0.05, fixed + 0.05, L, L + 1.1, true);
        else b.collider(fixed - 0.05, fixed + 0.05, s0, s1, L, L + 1.1, true);
      }
    }
  });
  FLIGHTS.forEach(([xa, ya, xb, yb, z], fi) => {
    const n = Math.ceil((yb - ya) / 0.38);
    const dx = (xb - xa) / n;
    looksUsable('escalator', xa, z, { to: [xb, z], y: ya, toY: yb }); // a flight of stepped colliders: Lou walks up it
    const topOf = (i: number) => ya + ((yb - ya) * (i + 1)) / n;
    for (let i = 0; i < n; i++) {
      const x0 = xa + dx * i;
      const x1 = x0 + dx;
      // the first flight is solid from the floor; the other two hang in the air so Lou can walk under them
      b.collider(Math.min(x0, x1), Math.max(x0, x1), z - 0.62, z + 0.62, fi === 0 ? 0 : topOf(i) - 0.45, topOf(i));
    }
    // the glass sides: stepped walls so Lou stays on the flight
    for (let i = 0; i < n; i += 3) {
      const j = Math.min(n - 1, i + 2);
      const xa2 = xa + dx * i;
      const xb2 = xa + dx * (j + 1);
      for (const sz of [-0.68, 0.68]) b.collider(Math.min(xa2, xb2), Math.max(xa2, xb2), z + sz - 0.03, z + sz + 0.03, topOf(i) - 0.3, topOf(j) + 0.9, true);
    }
  });
  b.collider(47.4, 52.6, 378, 379.8, 0, 2.2, true); // the MY M&M'S station
  b.collider(35.5, 38.5, 399.9, 401.1, 0, 0.9, true); // the tee table
  b.collider(40.7, 42.3, 399.6, 401.2, 0, 1.6, true); // the round racks
  b.collider(44.7, 46.3, 399.6, 401.2, 0, 1.6, true);
  b.collider(47.7, 52.3, 402.2, 403.4, 0, 1.2, true); // the cash counter
  // the Wall of Chocolate and its counter: stepped boxes along the arc
  const arcX = (r: number, dz: number) => CX + Math.sqrt(Math.max(0, r * r - dz * dz));
  for (const [lo, hi] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6.2], [6.2, 7.5], [7.5, 8.8]] as Array<[number, number]>) {
    const xf = hi <= 6.2 ? arcX(RC + 0.1, hi) - 0.5 : arcX(RW - 0.9, hi);
    b.collider(xf, IX1, CZ + lo, CZ + hi, 0, 13, true);
    b.collider(xf, IX1, CZ - hi, CZ - lo, 0, 13, true);
  }

  b.crowd.tourists.push({ pts: [[34.5, 394], [39, 387], [48, 383.5], [55, 387], [55, 397], [50, 399.5], [41, 397.5]], prop: 'camera' });
  b.pickup(56.4, 0.45, 392.4, 3, "Wall of Chocolate Peanut Pack", true);
  b.staticMarkers.push({ x: 48, z: 392.2, color: '#ffb020', glyph: '🍫', size: 2.2 });
  b.shopSpots.push({ kind: 'store', catalog: 'mgm-mms-world', position: new THREE.Vector3(50, 0, 400.7), radius: 2.7, label: "M&M'S World", hint: 'cups from the Wall of Chocolate, tees, plush, mugs' });

  lazyInterior(b, 'interior:mms-world', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(5521);
    const anim: Array<(t: number, dt: number) => void> = [];
    const wallM = glowMat(); // bright and even, the way a candy store is lit
    const body = vcMat(0.6, 0.1);
    const metal = vcMat(0.35, 0.6);
    const glow = glowMat();
    const glass = glassMat();
    const CREAM = 0xd8ccb2;

    // ---- floor, ceiling
    floorRect(k, mapLit(terrazzo(), 0.45, 0.1), IX0, IX1, IZ0, IZ1, 0.065, 5);
    ceilRect(k, mapGlow(ceilingTex()), IX0, IX1, IZ0, IZ1, CEIL - 0.02, 6, 0xd0c0d8);
    // a colour wheel in the floor under the middle of the atrium
    for (let i = 0; i < 6; i++) {
      const g = new THREE.CircleGeometry(3.4, 18, (i * Math.PI) / 3, Math.PI / 3).rotateX(-Math.PI / 2);
      k.add(g, vcMat(0.4, 0.1), CANDY[i], 48, 0.075, 392.2);
    }
    k.cyl(vcMat(0.4), 0xf0e4c8, 48, 0.08, 392.2, 0.8, 0.8, 0.02, 20);

    // ---- walls: cream, with the door gap in the west wall
    const wall = (w: number, hh: number, x: number, y: number, z: number, ry: number, c = CREAM) => k.add(new THREE.PlaneGeometry(w, hh), wallM, c, x, y, z, ry);
    const dz0 = DZ - DW / 2;
    const dz1 = DZ + DW / 2;
    wall(IX1 - IX0, CEIL, (IX0 + IX1) / 2, CEIL / 2, IZ0 + 0.03, 0);
    wall(IX1 - IX0, CEIL, (IX0 + IX1) / 2, CEIL / 2, IZ1 - 0.03, Math.PI);
    wall(IZ1 - IZ0, CEIL, IX1 - 0.03, CEIL / 2, (IZ0 + IZ1) / 2, -Math.PI / 2, 0x4a2250);
    wall(dz0 - IZ0, CEIL, IX0 + 0.03, CEIL / 2, (IZ0 + dz0) / 2, Math.PI / 2);
    wall(IZ1 - dz1, CEIL, IX0 + 0.03, CEIL / 2, (dz1 + IZ1) / 2, Math.PI / 2);
    wall(DW, CEIL - DH, IX0 + 0.03, (DH + CEIL) / 2, DZ, Math.PI / 2);
    // the door: a candy-striped frame, bright glass
    for (let i = 0; i < 6; i++) k.box(glow, CANDY[i], IX0 + 0.12, DH + 0.1 + 0.0, dz0 + 0.5 + i, 1, 0.16, 0.16);
    k.box(glow, 0xffe9a0, IX0 + 0.1, DH / 2, dz0 + 0.05, 0.06, DH, 0.1);
    k.box(glow, 0xffe9a0, IX0 + 0.1, DH / 2, dz1 - 0.05, 0.06, DH, 0.1);
    // merchandise on the north and south walls, a strip per level (ground floor, then three balconies)
    const strips = [0.3, LV[0] + 0.2, LV[1] + 0.2, LV[2] + 0.2];
    strips.forEach((y, i) => {
      const m = mapGlow(merchTex(900 + i * 17, i === 0 || i === 2));
      const geo = (w: number) => new THREE.PlaneGeometry(w, 2.3);
      k.add(geo(PX1 - 33), m, 0xe0d8e0, (33 + PX1) / 2, y + 1.15, IZ0 + 0.05, 0);
      k.add(geo(PX1 - 33), mapGlow(merchTex(940 + i * 13, i === 1 || i === 3)), 0xe0d8e0, (33 + PX1) / 2, y + 1.15, IZ1 - 0.05, Math.PI);
    });
    // the west wall above the door: the title, and merchandise on the balconies' back wall
    sheet.quad(k, sTitle, IX0 + 0.06, 10.4, DZ, 9.2, 1.38, Math.PI / 2);
    // level signs on the back walls (north and south), above each strip
    sheet.quad(k, sL1, 43.6, 3.35, IZ0 + 0.06, 6.0, 0.8, 0);
    for (const [px, y] of [[sL2, LV[0] + 2.85], [sL3, LV[1] + 2.85], [sL4, LV[2] + 2.85]] as Array<[typeof sL2, number]>) {
      sheet.quad(k, px, 47, y, IZ0 + 0.06, 6.4, 0.85, 0);
      sheet.quad(k, px, 47, y, IZ1 - 0.06, 6.4, 0.85, Math.PI);
    }
    sheet.quad(k, sEsc, 36.6, 3.45, IZ0 + 0.06, 3.6, 0.57, 0);

    // ---- the Wall of Chocolate: tubes of candy on an arc, a dark back panel, a shelf under each row
    const NCOL = 34;
    const ROWS = 9;
    const col = new THREE.Color();
    for (let i = 0; i < NCOL; i++) {
      const a = ((-46 + (92 * i) / (NCOL - 1)) * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const ry = Math.PI / 2 - a;
      k.box(body, 0x2a1028, CX + (RW + 0.3) * ca, 6.9, CZ + (RW + 0.3) * sa, 0.62, 13.4, 0.1, ry);
      for (let r = 0; r < ROWS; r++) {
        const y = 1.7 + r * 1.3;
        col.setHSL((i / (NCOL - 1)) * 0.8, 1, 0.34 + rnd() * 0.14);
        k.cyl(glow, col.getHex(), CX + RW * ca, y, CZ + RW * sa, 0.2, 0.2, 1.0, 8);
        k.box(metal, 0xc8ccd8, CX + (RW - 0.05) * ca, y - 0.55, CZ + (RW - 0.05) * sa, 0.58, 0.05, 0.55, ry);
        k.cyl(glow, 0xffffff, CX + RW * ca, y + 0.52, CZ + RW * sa, 0.12, 0.12, 0.05, 6);
      }
    }
    sheet.quad(k, sWall, IX1 - 0.07, 14.3, CZ, 9.4, 1.45, -Math.PI / 2);
    // the cup counter along the arc, with stacks of cups
    for (let i = 0; i < 11; i++) {
      const a = ((-40 + i * 8) * Math.PI) / 180;
      const x = CX + RC * Math.cos(a);
      const z = CZ + RC * Math.sin(a);
      const ry = Math.PI / 2 - a;
      k.box(body, CANDY[i % 6], x, 0.5, z, 1.5, 1.0, 1.1, ry);
      k.box(metal, 0xf4f4f8, x, 1.03, z, 1.56, 0.07, 1.16, ry);
      k.box(glow, CANDY[(i + 3) % 6], x - 0.58 * Math.cos(a), 0.78, z - 0.58 * Math.sin(a), 1.4, 0.05, 0.05, ry);
      for (let c = 0; c < 2; c++) {
        const cx = x + (c - 0.5) * 0.5 * -Math.sin(a);
        const cz = z + (c - 0.5) * 0.5 * Math.cos(a);
        k.cyl(body, c ? 0xffd400 : 0xd8202e, cx, 1.35, cz, 0.1, 0.07, 0.55, 8);
        k.cyl(body, 0xffffff, cx, 1.66, cz, 0.105, 0.1, 0.06, 8);
      }
    }
    for (const [aDeg, sh] of [[-27, 0x7a3aa8], [-9, 0x7a3aa8], [9, 0x7a3aa8], [27, 0x7a3aa8]] as Array<[number, number]>) {
      const a = (aDeg * Math.PI) / 180;
      const x = CX + (RC + 1.3) * Math.cos(a);
      const z = CZ + (RC + 1.3) * Math.sin(a);
      ppl.standing.push({ x, z, rot: face(x, z, CX, CZ), shirt: sh, vest: 0xffd400 });
    }

    // ---- balconies: three levels in a U round the atrium, glass rails, a coloured edge light
    const railCols = [0xd8202e, 0xf4c21b, 0x2a6ad8];
    LV.forEach((L, li) => {
      const slab = (x0: number, x1: number, z0: number, z1: number) => {
        k.box(body, 0xd8d0e0, (x0 + x1) / 2, L - PLATE / 2, (z0 + z1) / 2, x1 - x0, PLATE, z1 - z0);
        k.box(glow, 0xa89cb8, (x0 + x1) / 2, L - PLATE - 0.01, (z0 + z1) / 2, x1 - x0 - 0.04, 0.01, z1 - z0 - 0.04); // a lit underside
      };
      slab(IX0, PX1, IZ0, NZ1);
      slab(IX0, PX1, SZ0, IZ1);
      slab(IX0, IX0 + PW, NZ1, SZ0);
      // the landings where the escalators come out
      if (li === 0) slab(44, 47.4, NZ1, 385);
      if (li === 2) slab(44, 47.4, NZ1, 386.4);
      if (li === 1) slab(IX0 + PW - 1.6, 36.4, NZ1, 387.2);
      const edge = railCols[li];
      const rail = (axis: 'x' | 'z', fixed: number, a0: number, a1: number, gaps: Array<[number, number]> = []) => {
        for (const [s0, s1] of railSegs(a0, a1, gaps)) {
          const len = s1 - s0;
          if (len < 0.1) continue;
          const mid = (s0 + s1) / 2;
          if (axis === 'x') {
            k.box(glass, 0xffffff, mid, L + 0.55, fixed, len, 1.1, 0.04);
            k.box(glow, edge, mid, L + 1.12, fixed, len, 0.07, 0.1);
            k.box(glow, edge, mid, L - 0.2, fixed, len, 0.08, 0.06);
          } else {
            k.box(glass, 0xffffff, fixed, L + 0.55, mid, 0.04, 1.1, len);
            k.box(glow, edge, fixed, L + 1.12, mid, 0.1, 0.07, len);
            k.box(glow, edge, fixed, L - 0.2, mid, 0.06, 0.08, len);
          }
        }
      };
      for (const [axis, fixed, a0, a1, gaps] of railsFor(li)) rail(axis, fixed, a0, a1, gaps);
    });
    // escalators: three flights, ground → 2 → 3 → 4
    const escalator = (xa: number, ya: number, xb: number, yb: number, z: number) => {
      const dx = xb - xa;
      const dy = yb - ya;
      const len = Math.hypot(dx, dy);
      const rz = Math.sign(dx) * Math.atan2(dy, Math.abs(dx));
      const cx = (xa + xb) / 2;
      const cy = (ya + yb) / 2;
      k.box(metal, 0x5a5a64, cx, cy - 0.22, z, len, 0.4, 1.35, 0, 0, rz);
      const n = Math.round(len / 0.42);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        k.box(glow, i % 2 ? 0xc4c8d4 : 0xe4e8f0, xa + dx * t, ya + dy * t + 0.0, z, 0.3, 0.03, 1.2, 0, 0, rz);
      }
      for (const sz of [-0.7, 0.7]) {
        k.box(glass, 0xffffff, cx, cy + 0.5, z + sz, len, 0.9, 0.03, 0, 0, rz);
        k.box(glow, 0x2a2a30, cx, cy + 0.98, z + sz, len, 0.08, 0.1, 0, 0, rz);
      }
    };
    for (const [xa, ya, xb, yb, z] of FLIGHTS) escalator(xa, ya, xb, yb, z);

    // ---- the hanging mobile of giant candies (turns slowly)
    const mobile = new THREE.Group();
    mobile.position.set(47.5, 0, 393);
    group.add(mobile);
    const km = new Kit();
    for (let i = 0; i < 46; i++) {
      const x = (rnd() - 0.5) * 18;
      const z = (rnd() - 0.5) * 11;
      const y = 7.3 + rnd() * 7;
      const r = 0.26 + rnd() * 0.3;
      const c = CANDY[Math.floor(rnd() * CANDY.length)];
      const g = new THREE.SphereGeometry(r, 12, 10);
      g.scale(1.1, 0.62, 1.1); // a lentil, like the real thing
      km.add(g, glow, c, x, y, z);
      km.box(glow, 0xe8e0f0, x, y + r * 0.5 + (CEIL - y) / 2, z, 0.014, CEIL - y - r * 0.5, 0.014);
    }
    km.flush(mobile);
    anim.push((t) => {
      mobile.rotation.y = t * 0.04;
    });

    // ---- the spokescandies: giant Red and Yellow on daises in the middle, looking at who comes in; two either side of the way in, two in the far corners
    for (const [x, z, c, s, kind, ry] of [
      [45, 386.6, CANDY[0], 1.45, 'plain', -1.2],
      [45, 397.8, CANDY[2], 1.2, 'peanut', -1.9],
      [33.9, 389.2, CANDY[3], 0.62, 'lady', -0.5],
      [33.9, 398.8, CANDY[4], 0.62, 'plain', -2.6],
      [57.8, 378.6, CANDY[1], 0.62, 'plain', -0.8],
      [57.8, 401.4, CANDY[5], 0.62, 'plain', -2.3],
    ] as Array<[number, number, number, number, 'plain' | 'peanut' | 'lady', number]>) {
      const r = s > 1 ? 1.75 : 0.95;
      k.cyl(body, 0xf0e4c8, x, 0.25, z, r, r + 0.1, 0.5, 20);
      k.cyl(glow, c, x, 0.52, z, r - 0.05, r - 0.05, 0.04, 20);
      candyFigure(k, x, z, ry, c, s, kind);
    }

    // ---- the MY M&M'S station
    k.box(body, 0x5a2a8a, 50, 0.6, 379, 5, 1.2, 1.2);
    k.box(metal, 0xf4f4f8, 50, 1.23, 379, 5.1, 0.07, 1.3);
    k.box(body, 0x3a3a44, 50, 1.7, 378.6, 2.4, 0.9, 0.5);
    k.box(glow, 0x7ad8ff, 50, 1.75, 379.01, 2.0, 0.6, 0.02);
    sheet.quad(k, sPrint, 50, 3.0, IZ0 + 0.07, 4.6, 0.97, 0);
    ppl.standing.push({ x: 50.4, z: 377.5, rot: 0, shirt: 0x7a3aa8, vest: 0xffd400 });

    // ---- the apparel and gift corner: a table of tees, round racks, the cash counter
    k.box(body, 0x7a4a2a, 37, 0.4, 400.5, 3.0, 0.8, 1.2);
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 2; j++) k.box(body, CANDY[(i + j) % 6], 35.9 + i * 0.44, 0.9 + j * 0.1, 400.5 + (j - 0.5) * 0.5, 0.38, 0.18, 0.4);
    }
    for (const x of [41.5, 45.5]) {
      k.cyl(metal, 0xc8ccd8, x, 0.8, 400.4, 0.03, 0.03, 1.6, 6);
      k.cyl(metal, 0xc8ccd8, x, 1.5, 400.4, 0.8, 0.8, 0.03, 18);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        k.box(body, CANDY[i % 6], x + Math.cos(a) * 0.62, 1.1, 400.4 + Math.sin(a) * 0.62, 0.12, 0.8, 0.38, -a);
      }
      k.cyl(body, 0x3a2a40, x, 0.04, 400.4, 0.55, 0.6, 0.08, 14);
    }
    k.box(body, 0x6a2a8a, 50, 0.6, 402.8, 4.6, 1.2, 1.2);
    k.box(metal, 0xf4f4f8, 50, 1.23, 402.8, 4.7, 0.07, 1.3);
    k.box(body, 0x2a2a30, 48.8, 1.45, 402.8, 0.5, 0.35, 0.4);
    k.box(glow, 0x9ad8ff, 48.8, 1.5, 402.58, 0.4, 0.2, 0.02);
    sheet.quad(k, sShop, 50, 3.35, IZ1 - 0.07, 5.6, 0.96, Math.PI);
    ppl.standing.push({ x: 50, z: 404, rot: Math.PI, shirt: 0x7a3aa8, vest: 0xffd400 });

    // ---- shoppers
    const guests: Array<[number, number]> = [[39, 388], [41.5, 392], [52.5, 387], [55, 394], [53, 397], [38.5, 397.6], [43.4, 402.5], [56, 383.5], [36.5, 393.4], [49, 396.5]];
    for (const [x, z] of guests) ppl.standing.push({ x, z, rot: rnd() * 6.28, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });

    k.flush(group);
    buildPeople(group, 'stand', ppl.standing);
    return anim;
  });
}
