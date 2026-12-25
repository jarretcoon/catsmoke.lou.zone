// The Cosmopolitan's Boulevard front at true size: leaning glass behind a fan of white light fins, the ribbon of screens round both corners, the pool deck
// with its palms and cabanas, the tall double-faced screen, and the white Marquee building on the roof. The towers are heroCityCenter's, the casino behind
// the door insideCosmo's, three of the shopfronts shopfrontsMore's. Numbers: heroCosmoPlan.ts. Lab entry: `?district=heroCosmo`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/realShopCatalogs';
import '../world/tiVillageCatalogs';
import { Merger, palmInto, v3 } from '../world/southKit.ts';
import { BACK, DECK, FIN_TOP, GROUND, HARMON, LEAN, MARQUEE, MARQUEE_Z, NORTH, ORIGIN, PODIUM, POOL, PYLON, RIBBON_NORTH, RIBBON_SOUTH, RIBBON_TOP, SHOP_H, SITE, SOLIDS, STRIP } from './heroCosmoPlan.ts';
import { inset, lid, lit, mesh, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { show } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { LedPage } from './ledBoards.ts';
import { Sheet, disc, fill, glass, panels, shop, type } from './placeKit.ts';
import type { V3 } from './placeKit.ts';
import { skin } from './rowGeo.ts';
import { lettering, local, panel, raiseDistrict } from './rowKit.ts';
import { adopt } from './s1Welcome.ts';

type V = THREE.Vector3;
type Pt = readonly [number, number];
const X = (wx: number): number => wx - ORIGIN.x;
const Z = (wz: number): number => wz - ORIGIN.z;

/** A straight stretch of wall seen from outside, left to right: points along it, up it and off it. */
class Face {
  readonly len: number;
  readonly along: V;
  readonly out: V;
  readonly turn: number;
  private readonly p: Pt;
  constructor([p, q]: readonly [Pt, Pt]) {
    this.p = p;
    this.along = v3(q[0] - p[0], 0, q[1] - p[1]);
    this.len = this.along.length();
    this.along.divideScalar(this.len);
    this.out = v3(-this.along.z, 0, this.along.x);
    this.turn = Math.atan2(this.out.x, this.out.z);
  }
  at(s: number, y: number, off = 0): V {
    return v3(X(this.p[0]), y, Z(this.p[1])).addScaledVector(this.along, s).addScaledVector(this.out, off);
  }
}

/** A flat piece by its corners seen from the front, with the part of its picture it shows. */
function quad(tl: V, tr: V, br: V, bl: V, u0 = 0, u1 = 1, v0 = 0, v1 = 1): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([bl, br, tr, bl, tr, tl].flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  g.computeVertexNormals();
  return g;
}

/** A flat-sided fin from `a` to `c`: `side` is half its width along the wall, `deep` half its depth. */
function fin(mg: Merger, m: THREE.Material, a: V, c: V, side: V, deep: V): void {
  const ring = (p: V): V[] => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => p.clone().addScaledVector(side, i).addScaledVector(deep, j));
  const [low, top] = [ring(a), ring(c)];
  for (let i = 0; i < 4; i++) mg.add(quad(top[i], top[(i + 1) % 4], low[(i + 1) % 4], low[i]), m, true);
}

const VIOLET = ['#b06cff', '#ff6cd6', '#7a8cff', '#f0d0ff'];

/** 16 m of the glass front, two storeys: sky and mullions by day; by night the Chandelier's strings of beads and the people under them. */
function curtain(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const [w, h] = [1024, 600];
  const seeds = Array.from({ length: 900 }, () => b.rand());
  const paint = (dark: boolean) => (g: Ctx) => {
    let k = 0;
    const r = () => seeds[k++ % seeds.length];
    const back = g.createLinearGradient(0, 0, 0, h);
    for (const [s, c] of dark ? [[0, '#2a1746'], [0.5, '#4a2470'], [0.55, '#1c1230'], [1, '#6a3a5c']] as const : [[0, '#7f9db4'], [0.45, '#40586e'], [0.55, '#2c3e50'], [1, '#22303e']] as const) back.addColorStop(s, c);
    g.fillStyle = back;
    g.fillRect(0, 0, w, h);
    if (dark) {
      for (let i = 0; i < 74; i++) { // strings of beads, hung in swags
        const x = r() * w;
        const long = h * (0.2 + r() * 0.62);
        g.fillStyle = VIOLET[Math.floor(r() * 4)];
        for (let y = 4; y < long; y += 9) g.fillRect(x + Math.sin(y / 70 + i) * 7, y, 3, 4);
      }
      for (let i = 0; i < 26; i++) { // guests along both floors
        const [x, y] = [r() * w, i % 2 ? h * 0.5 : h - 8];
        g.fillStyle = 'rgba(14,8,22,0.86)';
        g.fillRect(x, y - 58, 19, 58);
        disc(g, 'rgba(14,8,22,0.86)', x + 9, y - 66, 9);
      }
    } else {
      for (let i = 0; i < 16; i++) { // the other side of the street and the clouds in the glass
        g.fillStyle = `rgba(${r() < 0.5 ? '226,236,244' : '18,28,40'},${0.05 + r() * 0.12})`;
        const x = r() * w;
        const wide = 30 + r() * 130;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + wide, 0);
        g.lineTo(x + wide - 60, h);
        g.lineTo(x - 60, h);
        g.fill();
      }
    }
    const steel = dark ? '#0d0a14' : '#aab4be';
    for (let i = 0; i < 16; i++) fill(g, steel, i * 64, 0, i % 4 ? 3 : 6, h);
    for (const y of [0, h * 0.25, h * 0.5, h * 0.75]) fill(g, steel, 0, y, w, y === h * 0.5 ? 12 : 4);
  };
  return lit(b, { map: picture(b, w, h, paint(false)), emissiveMap: picture(b, w, h, paint(true)), roughness: 0.16, metalness: 0.35 }, 0, 1.05);
}

/** The Harmon Avenue wall west of the glass: tall panels in two greys and slits of light. */
function cladding(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const paint = (dark: boolean) => (g: Ctx) => {
    const shades = dark ? ['#14161b', '#1b1e25', '#101216'] : ['#8d939b', '#6d737c', '#a3a8ae'];
    for (let i = 0; i < 12; i++) {
      fill(g, shades[(i * 5) % 3], i * 43, 0, 43, 512);
      fill(g, dark ? '#0b0c0f' : '#565b63', i * 43, 0, 2, 512);
    }
    for (const y of [128, 256, 384]) fill(g, dark ? '#0b0c0f' : '#5f656d', 0, y, 512, 2);
    for (const [x, y] of [[62, 230], [234, 90], [406, 300]]) fill(g, dark ? '#d6ecff' : '#3a4048', x, y, 9, 150);
  };
  return lit(b, { map: picture(b, 512, 512, paint(false), true, 2), emissiveMap: picture(b, 512, 512, paint(true)), roughness: 0.6, metalness: 0.15 }, 0, 0.9);
}

function* podium(b: DistrictBuilder, glow: Glow): Generator<string> {
  const mg = new Merger();
  const glazing = curtain(b);
  const steel = std(b, { color: 0xc9ced4, roughness: 0.35, metalness: 0.5 });
  const light = lit(b, { color: 0xf2f6fa, emissive: 0xe4eeff }, 0.05, 1.25);
  const white = lit(b, { color: 0xe9e8e4, emissive: 0x6a7080, roughness: 0.7 }, 0, 0.35);
  const charcoal = std(b, { color: 0x24262b, roughness: 0.6 });
  yield 'cosmo pictures';

  const strip = new Face(STRIP);
  const harmon = new Face(HARMON);
  const north = new Face(NORTH);
  const middle = [RIBBON_SOUTH, strip.len - RIBBON_NORTH] as const;
  const pale = new THREE.Color(0xdfeaff);

  for (const [f, base, seed] of [[strip, SHOP_H, 0], [harmon, 0, 2.1], [north, SHOP_H, 4.4]] as const) {
    // the glass: upright to the kink, then leaning back under the ribbon
    const kink = 9.2;
    const step = 16;
    for (let s = 0; s < f.len; s += step) {
      const e = Math.min(f.len, s + step);
      const [u0, u1] = [s / 16, e / 16];
      mg.add(quad(f.at(s, kink), f.at(e, kink), f.at(e, base), f.at(s, base), u0, u1, base / 9.4, kink / 9.4), glazing);
      mg.add(quad(f.at(s, FIN_TOP, -LEAN), f.at(e, FIN_TOP, -LEAN), f.at(e, kink), f.at(s, kink), u0, u1, kink / 9.4, FIN_TOP / 9.4), glazing);
      mg.add(quad(f.at(s, FIN_TOP, 0.3), f.at(e, FIN_TOP, 0.3), f.at(e, FIN_TOP, -LEAN), f.at(s, FIN_TOP, -LEAN)), charcoal); // the ribbon's underside
    }
    // the fins, about 2.3 m apart: no two neighbours lean quite alike
    const n = Math.round(f.len / 2.3);
    for (let i = 0; i <= n; i++) {
      const s = 0.5 + ((f.len - 1) * i) / n;
      const sway = 2.1 * Math.sin(i * 0.21 + seed) + 0.7 * Math.sin(i * 0.83 + seed * 2);
      const [a, k, c] = [f.at(s, base, 0.45), f.at(s, kink, 0.45), f.at(Math.min(f.len - 0.3, Math.max(0.3, s + sway)), FIN_TOP, 0.2 - LEAN * 0.55)];
      const side = f.along.clone().multiplyScalar(0.09);
      const deep = f.out.clone().multiplyScalar(0.42);
      const face = f.along.clone().multiplyScalar(0.075);
      const lip = f.out.clone().multiplyScalar(0.44);
      for (const [p, q] of [[a, k], [k, c]] as const) {
        fin(mg, steel, p, q, side, deep);
        const [p1, q1] = [p.clone().add(lip), q.clone().add(lip)];
        mg.add(quad(q1.clone().sub(face), q1.clone().add(face), p1.clone().add(face), p1.clone().sub(face)), light);
      }
    }
    yield 'cosmo glass';
  }

  // the canopy line over the shops
  for (const f of [strip, north]) {
    const m = f.at(f.len / 2, SHOP_H - 0.12, 0.35);
    mg.box(charcoal, m.x, m.y, m.z, f.len, 0.36, 1.1, f.turn, true);
    mg.add(quad(f.at(0, SHOP_H - 0.2, 0.92), f.at(f.len, SHOP_H - 0.2, 0.92), f.at(f.len, SHOP_H - 0.32, 0.92), f.at(0, SHOP_H - 0.32, 0.92)), light);
    glow.line(f.at(0, SHOP_H - 0.26, 0.95), f.at(f.len, SHOP_H - 0.26, 0.95), pale);
  }
  mg.add(quad(north.at(0, SHOP_H), north.at(north.len, SHOP_H), north.at(north.len, 0), north.at(0, 0)), charcoal);

  // between the two ribbons: an open terrace, blue at night
  const blue = lit(b, { color: 0x6f8ca6, emissive: 0x2a7cff, roughness: 0.25, metalness: 0.3 }, 0, 0.55);
  const [s0, s1] = middle;
  mg.add(quad(strip.at(s0, RIBBON_TOP, -3), strip.at(s1, RIBBON_TOP, -3), strip.at(s1, FIN_TOP, -3), strip.at(s0, FIN_TOP, -3)), blue);
  for (const s of [s0, s1]) mg.add(quad(strip.at(s, RIBBON_TOP, s === s0 ? 0 : -3), strip.at(s, RIBBON_TOP, s === s0 ? -3 : 0), strip.at(s, FIN_TOP, s === s0 ? -3 : 0), strip.at(s, FIN_TOP, s === s0 ? 0 : -3)), white);
  mg.add(quad(strip.at(s0, FIN_TOP + 0.02, -3), strip.at(s1, FIN_TOP + 0.02, -3), strip.at(s1, FIN_TOP + 0.02, 0.3), strip.at(s0, FIN_TOP + 0.02, 0.3)), white);
  mg.add(quad(strip.at(s0, FIN_TOP + 0.02, 0.3), strip.at(s1, FIN_TOP + 0.02, 0.3), strip.at(s1, FIN_TOP - 0.5, 0.3), strip.at(s0, FIN_TOP - 0.5, 0.3)), white);
  for (let s = s0 + 0.2; s <= s1; s += (s1 - s0 - 0.4) / 10) {
    const p = strip.at(s, (FIN_TOP + RIBBON_TOP) / 2, -0.1);
    mg.box(white, p.x, p.y, p.z, 0.3, RIBBON_TOP - FIN_TOP, 0.3, strip.turn);
  }
  rail(mg, steel, light, strip, s0, s1, FIN_TOP, 0.2);
  adopt(b, mg.flush(b));
  yield 'cosmo terrace';

  // the other sides
  const clad = cladding(b);
  const wall = new Merger();
  const ring = PODIUM.map((p) => [p[0], p[1]] as Pt);
  let run = 0;
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    if (i === 1 || i === 2 || i === 3) continue; // north-east corner, the Boulevard, the glass on Harmon Avenue
    const f = new Face([q, p]);
    wall.add(quad(f.at(0, DECK), f.at(f.len, DECK), f.at(f.len, 0), f.at(0, 0), run, run + f.len / 24, 0, 1), clad);
    run += f.len / 24;
  }
  adopt(b, wall.flush(b));
  yield 'cosmo walls';

  for (const [x0, x1, z0, z1] of SOLIDS) {
    b.collider(X(x0), X(x1), Z(z0), Z(z1), 0, DECK - 0.4, true);
    b.collider(X(x0), X(x1), Z(z0), Z(z1), DECK - 0.4, DECK);
  }
  // and right behind the walls drawn above, which run at a slant to those boxes
  const glass = [1, 2, 3].map((i) => [(ring[i][0] + ring[i + 1][0]) / 2, (ring[i][1] + ring[i + 1][1]) / 2]);
  skin(b, ring, ORIGIN, 0, DECK - 0.4, [], (mx, mz) => glass.some(([x, z]) => Math.hypot(x - mx, z - mz) < 0.1));
  b.light(0xe6ecff, 16, 26, X(-55), 4, Z(588), 0);
  b.light(0xe6ecff, 16, 26, X(-55), 4, Z(520), 0);
}

/** A glass balustrade: posts, a top rail and a line of light along its foot. */
function rail(mg: Merger, steel: THREE.Material, light: THREE.Material, f: Face, s0: number, s1: number, y: number, off: number): void {
  mg.beam(steel, f.at(s0, y + 1.1, off), f.at(s1, y + 1.1, off), 0.045, 5);
  mg.beam(light, f.at(s0, y + 0.08, off + 0.05), f.at(s1, y + 0.08, off + 0.05), 0.03, 4);
  for (let s = s0; s <= s1; s += 2) mg.beam(steel, f.at(s, y, off), f.at(s, y + 1.1, off), 0.03, 4);
}

/** The ribbon's own pages: a colour with a pattern and the name of a room upstairs, written often enough to read on both sides of a corner. */
const ribbon = (name: string, sub: string, bg: string, dot: string, ink: string, look: Partial<LedPage>): LedPage => ({
  move: 'drift',
  change: 'wipe',
  ...look,
  paint: (g, w, h) => {
    fill(g, bg, 0, 0, w, h);
    g.globalAlpha = 0.75;
    for (let i = 0; i * h * 0.42 < w; i++) disc(g, i % 3 ? dot : ink, i * h * 0.42, i % 2 ? h * 0.08 : h * 0.94, h * (0.1 + 0.05 * (i % 3)));
    g.globalAlpha = 1;
    const n = 2 * Math.max(1, Math.round(w / (h * 12.8))); // an even number, so no name is folded round the corner in the middle
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      type(g, name, x, h * 0.42, h * 4.3, h * 0.52, { font: "900 100px 'Arial Black', Arial, sans-serif", color: ink });
      type(g, sub, x, h * 0.78, h * 4, h * 0.2, { color: ink });
    }
  },
});

function* screens(b: DistrictBuilder): Generator<string> {
  const strip = new Face(STRIP);
  const harmon = new Face(HARMON);
  const north = new Face(NORTH);
  const pages: LedPage[] = [
    ribbon('BOULEVARD POOL', 'SUN UP TO SUNDOWN OVER THE STRIP', '#0a93a8', '#6fe6ee', '#ffffff', { move: 'water' }),
    ribbon('SKI LODGE', 'PIZZA  •  COCKTAILS', '#15707e', '#e8f6fa', '#ffe9ec', { change: 'push' }),
    ribbon('THE CHANDELIER', 'THREE FLOORS, TWO MILLION BEADS', '#3a1266', '#c07aff', '#ffd9f6', { move: 'sparkle', change: 'iris' }),
    ribbon('MARQUEE', 'NIGHTCLUB & DAYCLUB', '#8a0f22', '#ff6a5a', '#fff2e6', { move: 'bars', change: 'blocks' }),
  ];
  const H = RIBBON_TOP - FIN_TOP;
  // each ribbon is one sign over two faces and the corner between them
  for (const [left, right, a, c] of [[harmon, strip, RIBBON_SOUTH, RIBBON_SOUTH], [strip, north, RIBBON_NORTH, RIBBON_NORTH]] as const) {
    const total = a + c;
    const sign = led(b, { w: total, h: H, px: 21, hold: 7, ahead: 0, pages });
    const l0 = left.len - a;
    const off = 0.34;
    sign.on(quad(left.at(l0, RIBBON_TOP, off), left.at(left.len, RIBBON_TOP, off), left.at(left.len, FIN_TOP, off), left.at(l0, FIN_TOP, off), 0, a / total));
    sign.on(quad(right.at(0, RIBBON_TOP, off), right.at(c, RIBBON_TOP, off), right.at(c, FIN_TOP, off), right.at(0, FIN_TOP, off), a / total, 1));
  }
  const art: LedPage[] = [
    show({ bg: ['#8a1212', '#c8281e', '#5a0a0a'], art: 'cocktail', ink: '#ffd27a', over: 'CLIQUE BAR & LOUNGE', head: ['LUXURY', 'ON THE', 'ROCKS'], sub: 'NOW POURING', font: "700 #px Georgia, serif", move: 'flow', change: 'rise' }),
    show({ bg: ['#0a6a8a', '#0a1f4a'], art: 'singer', ink: '#a8f0ff', head: ['THE', 'CHELSEA'], sub: 'LIVE ON STAGE', move: 'rays', change: 'push' }),
    show({ bg: ['#ff8a3a', '#e8467a', '#5a1a7a'], art: 'plate', ink: '#fff0d0', head: ['WICKED', 'SPOON'], sub: 'BRUNCH EVERY DAY', move: 'drift', change: 'blinds' }),
    show({ bg: ['#1a0f5c', '#6a2bd0', '#0a5f6a'], art: 'bloom', ink: '#ff9ad8', head: ['THE', 'CHANDELIER'], font: "700 #px Georgia, serif", move: 'sparkle', change: 'iris' }),
  ];
  const P = PYLON;
  const tall = P.y1 - P.y0;
  const y = (P.y0 + P.y1) / 2;
  const [px, pz] = [X(P.x), Z(P.z)];
  led(b, { w: P.w, h: tall, px: 40, hold: 8, pages: art })
    .face(px, y, pz + P.thick / 2 + 0.03, 0)
    .face(px, y, pz - P.thick / 2 - 0.03, Math.PI);
  const mg = new Merger();
  const red = lit(b, { color: 0xb8261c, emissive: 0xc02a1c, roughness: 0.4 }, 0, 0.9);
  const dark = std(b, { color: 0x15161a, roughness: 0.6 });
  mg.box(red, px, y, pz, P.w + 0.24, tall + 0.2, P.thick, 0, true);
  mg.box(dark, px, P.y1 + 1.35, pz, P.w + 0.1, 2.5, 0.5);
  mg.beam(std(b, { color: 0xdedcd6, roughness: 0.6 }), v3(px, DECK, pz), v3(px, P.y0, pz), 1.1, 16, 1.1, true);
  adopt(b, mg.flush(b));
  const name = picture(b, 512, 150, (g) => {
    fill(g, '#15161a', 0, 0, 512, 150);
    type(g, 'THE', 256, 30, 90, 40);
    type(g, 'COSMOPOLITAN', 256, 98, 490, 84);
  }, false);
  const letters = lit(b, { map: name, emissiveMap: name, roughness: 0.6 }, 0.2, 1.1);
  for (const s of [0, 1]) panel(b, letters, px, P.y1 + 1.35, pz + (s ? -0.29 : 0.29), P.w, 2.5, s * Math.PI);
  b.collider(px - 1, px + 1, pz - 1, pz + 1, DECK, P.y0, true);
  yield 'cosmo screens';

  // the ground floor's shops and picture windows
  const sheet = new Sheet(b, 1024, true);
  const at = (s: number, up: number, off = 0.06): V3 => strip.at(s, up, off).toArray() as unknown as V3;
  const put = (s0: number, s1: number, y0: number, y1: number, paint: Parameters<Sheet['cell']>[2], px: number, off?: number): void =>
    sheet.quad(sheet.cell((s1 - s0) * px, (y1 - y0) * px, paint), at(s0, y1, off), at(s1, y1, off), at(s1, y0, off), at(s0, y0, off));
  const board = (text: string, bg: string, ink: string, font: string) => (g: Ctx, w: number, h: number) => {
    fill(g, bg, 0, 0, w, h);
    type(g, text, w / 2, h / 2, w * 0.62, h * 0.72, { color: ink, font });
  };
  for (const p of GROUND) {
    const len = p.to - p.at;
    if (p.is === 'starbucks' || p.is === 'henry') {
      const sb = p.is === 'starbucks';
      put(p.at, p.to, 0, 4.3, glass({ goods: sb ? 'counter' : 'tables', metres: len, tall: 4.3, door: 0.5, panes: 6, frame: sb ? '#1c2a22' : '#2a1c14', room: '#ffdca4', paint: sb ? ['#00623b', '#d8c4a0', '#f4f0e6', '#6a4a30'] : ['#6a2a22', '#c49a5a', '#2a3a44', '#e8dcc4'] }), 66);
      put(p.at, p.to, 4.3, 5.8, board(sb ? 'STARBUCKS' : 'The Henry', sb ? '#00623b' : '#17181c', sb ? '#ffffff' : '#f4e6c0', sb ? "bold 100px Arial, sans-serif" : "italic 700 100px Georgia, serif"), 60);
      const d = strip.at((p.at + p.to) / 2, 0, 1.2);
      if (sb) shop(b, ORIGIN, d.x + ORIGIN.x, d.z + ORIGIN.z, 'Starbucks', 'a tall one for a small cat', 'tv-starbucks');
      else shop(b, ORIGIN, d.x + ORIGIN.x, d.z + ORIGIN.z, 'The Henry', 'the short-rib grilled cheese', 'street-henry');
    } else if (p.is === 'screen') {
      const m = strip.at((p.at + p.to) / 2, 2.95, 0.14);
      led(b, { w: len, h: 5, px: 60, hold: 6, pages: [art[3], art[1], art[2]] }).face(m.x, m.y, m.z, strip.turn);
    } else if (p.is === 'casino') {
      put(p.at, p.to, 0, 5.8, (g, w, h, dark) => { // the slot floor behind the glass, under the Chandelier's beads
        const m = w / len;
        const back = g.createLinearGradient(0, 0, 0, h);
        back.addColorStop(0, dark ? '#3a1c5a' : '#5a6b7a');
        back.addColorStop(0.7, dark ? '#24103a' : '#34414e');
        back.addColorStop(1, dark ? '#4a2038' : '#2a323c');
        g.fillStyle = back;
        g.fillRect(0, 0, w, h);
        for (let x = 0.2, i = 0; x < len; x += 0.17, i++) {
          const long = (0.9 + 1.3 * Math.abs(Math.sin(i * 0.13)) + ((i * 7) % 5) * 0.09) * m;
          g.fillStyle = dark ? VIOLET[(i * 3) % 4] : ['#c9d4de', '#a8b8c6'][i % 2];
          for (let y = 0; y < long; y += 0.12 * m) g.fillRect(x * m, y, 0.05 * m, 0.07 * m);
        }
        const machine = (x: number, y: number, k: number, i: number): void => { // the middle of its foot, its size, which one
          const c = (a: number, dx: number, wide: number, up: number, tall: number, color: string): void => {
            g.globalAlpha = a;
            fill(g, color, x + (dx - wide / 2) * k, y - (up + tall) * k, wide * k, tall * k);
          };
          const lamp = ['#ffcf5a', '#5ad8ff', '#ff6ab4', '#8aff9a'][i % 4];
          c(1, 0, 0.78, 0, 1.9, dark ? '#16101e' : '#1d242c');
          c(1, 0, 0.62, 1.12, 0.62, dark ? lamp : '#75869a');
          c(dark ? 0.85 : 0.5, 0, 0.5, 1.2, 0.3, dark ? '#2a0c4a' : '#aebccb');
          for (const d of [-0.15, 0, 0.15]) c(1, d, 0.1, 1.24, 0.22, dark ? '#fff6dc' : '#d8e0e8');
          c(1, 0, 0.7, 0.92, 0.1, dark ? '#c9a24a' : '#8c97a3');
          c(1, 0, 0.7, 1.9, 0.42, dark ? lamp : '#5f7084');
          c(dark ? 0.9 : 0.4, 0, 0.5, 2, 0.2, dark ? '#fffbe8' : '#c2ccd6');
          c(1, 0.62, 0.36, 0, 0.62, dark ? '#0e0914' : '#262d36'); // its stool
          c(1, 0.62, 0.42, 0.62, 0.1, dark ? '#7a2a4a' : '#6a3a48');
          g.globalAlpha = 1;
        };
        for (let x = 0.9, i = 0; x < len; x += 1.05, i++) machine(x * m, h - 0.75 * m, 0.72 * m, i + 1);
        for (let x = 0.7, i = 0; x < len - 0.6; x += 1.55, i++) machine(x * m, h - 0.12 * m, m, i);
        for (let i = 0; i <= 5; i++) fill(g, dark ? '#0c0812' : '#9aa4ae', (i * w) / 5 - 3, 0, 6, h);
        fill(g, dark ? '#0c0812' : '#9aa4ae', 0, h * 0.42, w, 5);
      }, 66);
    }
  }
  const [w0, w1] = [GROUND[3].at, GROUND[3].to];
  put(0, strip.len, 0, SHOP_H, (g, w, h) => fill(g, '#2b2d33', 0, 0, w, h), 4, -0.02);
  put(w0, w1, 5.1, 5.9, (g, w, h) => { // the dark board over the way in and the food shops
    fill(g, '#17181c', 0, 0, w, h);
    for (const u of [0.2, 0.62]) type(g, 'THE COSMOPOLITAN  of LAS VEGAS', w * u, h / 2, w * 0.34, h * 0.62);
  }, 20);
  yield* sheet.build(0, 0.95, { roughness: 0.35 });
  // the piers between them carry the light down to the pavement
  const piers = new Merger();
  const light = lit(b, { color: 0xf2f6fa, emissive: 0xe4eeff }, 0.05, 1.25);
  for (const s of [0.2, 12, 22, 35.4, 85.5, 94, 107.6, 110.2]) {
    const p = strip.at(s, SHOP_H / 2, 0.2);
    piers.box(std(b, { color: 0x3a3d44, roughness: 0.5 }), p.x, p.y, p.z, 0.5, SHOP_H, 0.5, strip.turn);
    piers.add(quad(strip.at(s - 0.07, SHOP_H - 0.4, 0.47), strip.at(s + 0.07, SHOP_H - 0.4, 0.47), strip.at(s + 0.07, 0.15, 0.47), strip.at(s - 0.07, 0.15, 0.47)), light);
  }
  adopt(b, piers.flush(b));
  yield 'cosmo shops';
}

function* deck(b: DistrictBuilder, glow: Glow): Generator<string> {
  const steel = std(b, { color: 0xc9ced4, roughness: 0.35, metalness: 0.5 });
  const light = lit(b, { color: 0xf2f6fa, emissive: 0x9fd0ff }, 0.05, 1);
  const white = lit(b, { color: 0xe9e8e4, emissive: 0x6a7080, roughness: 0.7 }, 0, 0.3);
  const cloth = lit(b, { color: 0xf3f0e8, emissive: 0x7a6a8c, roughness: 0.9, side: THREE.DoubleSide }, 0, 0.35);
  const wood = std(b, { color: 0x8a6a4c, roughness: 0.8 });
  lid(b, local(PODIUM, ORIGIN), DECK, std(b, { map: picture(b, 128, 128, (g) => {
    fill(g, '#b7b0a4', 0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i * 3 + j * 5) % 4 < 2) fill(g, 'rgba(110,100,88,0.12)', i * 32, j * 32, 32, 32);
    for (let i = 0; i < 4; i++) {
      fill(g, '#958d80', i * 32, 0, 1, 128);
      fill(g, '#958d80', 0, i * 32, 128, 1);
    }
  }), roughness: 0.95 }));
  const pool = local(POOL, ORIGIN);
  lid(b, inset(pool, -0.9), DECK + 0.12, white);
  lid(b, pool, DECK + 0.26, lit(b, { color: 0x2fb0d4, emissive: 0x1a9ad8, roughness: 0.08, metalness: 0.1 }, 0.1, 0.9));
  yield 'cosmo pool';

  const mg = new Merger();
  for (const f of [new Face(STRIP), new Face(HARMON), new Face(NORTH)]) {
    const m = f.at(f.len / 2, DECK - 0.18, 0);
    mg.box(white, m.x, m.y, m.z, f.len + 0.6, 0.5, 0.9, f.turn);
    rail(mg, steel, light, f, 0.3, f.len - 0.3, DECK, -0.1);
  }
  // loungers and umbrellas round the water, cabanas behind them
  const seats: Pt[] = [];
  for (let z = 536; z <= 594; z += 2.1) seats.push([-84.6, z]);
  for (let z = 570; z <= 592; z += 2.1) seats.push([-69, z]);
  for (let z = 508; z <= 533; z += 2.1) seats.push([-70, z]);
  for (const [i, [wx, wz]] of seats.entries()) {
    const [x, z] = [X(wx), Z(wz)];
    mg.box(cloth, x, DECK + 0.34, z, 1.8, 0.12, 0.66);
    mg.at(cloth, new THREE.BoxGeometry(0.7, 0.1, 0.66).rotateZ(-0.7), x - 1, DECK + 0.58, z);
    mg.box(wood, x, DECK + 0.16, z, 1.7, 0.1, 0.5);
    if (i % 3 !== 1) continue;
    mg.beam(steel, v3(x - 0.4, DECK, z + 1.05), v3(x - 0.4, DECK + 2.5, z + 1.05), 0.03, 5);
    mg.at(cloth, new THREE.ConeGeometry(1.35, 0.55, 8, 1, true), x - 0.4, DECK + 2.6, z + 1.05);
  }
  for (let wz = 552; wz <= 600; wz += 5.2) {
    const [x, z] = [X(-92.5), Z(wz)];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mg.box(white, x + i * 1.7, DECK + 1.3, z + j * 1.7, 0.14, 2.6, 0.14);
    mg.box(cloth, x, DECK + 2.66, z, 3.8, 0.16, 3.8, 0, true);
    mg.box(cloth, x - 1.72, DECK + 1.3, z, 0.06, 2.5, 3.4);
    for (const s of [-1, 1]) mg.box(cloth, x + 1.4, DECK + 1.3, z + s * 1.72, 0.5, 2.5, 0.08);
    mg.box(wood, x - 1.1, DECK + 0.3, z, 0.9, 0.5, 3);
    glow.point(x, DECK + 2.4, z, new THREE.Color(0xffc890));
  }
  yield 'cosmo cabanas';
  const palms: Pt[] = [[-67.5, 505], [-68, 516], [-68, 527], [-83, 534], [-82, 545], [-83, 569], [-68.2, 571], [-68, 583], [-82, 581], [-83, 594], [-97.5, 560], [-97.5, 574], [-97.5, 588], [-104, 604], [-114, 603], [-92, 606]];
  for (const [i, [wx, wz]] of palms.entries()) {
    palmInto(mg, X(wx), Z(wz), 5.6 + (i % 4) * 0.7, 300 + i, DECK);
    glow.point(X(wx), DECK + 0.4, Z(wz), new THREE.Color(0x8ab8ff));
  }
  adopt(b, mg.flush(b));
  yield 'cosmo palms';
}

/** The white building over Harmon Avenue: a barrel of curved panels falling away to a wedge with one dark slanted window. */
function* marquee(b: DistrictBuilder): Generator<string> {
  const skin = panels(b, { base: '#ecebe8', joint: 'rgba(120,122,130,0.55)', night: '#c88ab4', cols: 4, rows: 8, vary: 0.07, lamp: 0.42 });
  const pts = MARQUEE.map(([x, y]) => new THREE.Vector2(X(x), y));
  const [z0, z1] = [Z(MARQUEE_Z[0]), Z(MARQUEE_Z[1])];
  const mg = new Merger();
  // three shells one inside the other, stepping back from the avenue
  const shell = (grow: number, back: number, front: number): void => {
    const ring = pts.map((p) => new THREE.Vector2(X(-166) + (p.x - X(-166)) * grow, DECK + (p.y - DECK) * grow));
    let run = 0;
    for (let i = 1; i < ring.length; i++) {
      const [p, q] = [ring[i - 1], ring[i]];
      const d = p.distanceTo(q);
      mg.add(quad(v3(q.x, q.y, back), v3(q.x, q.y, front), v3(p.x, p.y, front), v3(p.x, p.y, back), 0, (front - back) / 14, run / 14, (run + d) / 14), skin, true);
      run += d;
    }
    for (const [z, face] of [[front, 1], [back, -1]] as const) {
      const g = new THREE.ShapeGeometry(new THREE.Shape(ring));
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 22, uv.getY(i) / 14);
      if (face < 0) g.rotateY(Math.PI).scale(-1, 1, 1);
      g.translate(0, 0, z);
      if (face < 0) {
        const index = g.index!;
        for (let i = 0; i < index.count; i += 3) {
          const t = index.getX(i);
          index.setX(i, index.getX(i + 1));
          index.setX(i + 1, t);
        }
        g.computeVertexNormals();
      }
      mg.add(g, skin, true);
    }
  };
  shell(1, z0, z1 - 9);
  shell(0.93, z0 + 2, z1 - 4);
  shell(0.86, z0 + 4, z1);
  yield 'cosmo marquee';

  const pane = lit(b, { color: 0x141a24, emissive: 0x3a1c4c, roughness: 0.12, metalness: 0.5 }, 0, 0.5);
  const frame = std(b, { color: 0xf3f2ef, roughness: 0.6 });
  const zf = z1 + 0.08;
  const win = [[-150.5, 33.2], [-128.6, 32.4], [-131.4, 25.6], [-150.5, 27.6]].map(([x, y]) => v3(X(x), y, zf));
  mg.add(quad(win[0], win[1], win[2], win[3]), pane);
  for (let i = 0; i < 4; i++) mg.beam(frame, win[i], win[(i + 1) % 4], 0.28, 6);
  for (const s of [0.33, 0.66]) mg.beam(frame, win[0].clone().lerp(win[1], s), win[3].clone().lerp(win[2], s), 0.12, 5);
  // the plain block behind, and its solids
  const block = panels(b, { base: '#c9c8c6', joint: 'rgba(90,92,98,0.5)', night: '#3a3a44', cols: 4, rows: 4, vary: 0.08 });
  mg.box(block, X((BACK.x0 + BACK.x1) / 2), (DECK + BACK.h) / 2, Z((BACK.z0 + BACK.z1) / 2), BACK.x1 - BACK.x0, BACK.h - DECK, BACK.z1 - BACK.z0, 0, true);
  adopt(b, mg.flush(b));
  panel(b, lettering(b, 'MARQUEE', 17, 2.6, { color: '#ffffff', back: '#8f949c', spacing: 4, day: 0.1, night: 0.9 }), X(-139.5), 23.9, zf + 0.12, 17, 2.6, 0);
  panel(b, lettering(b, 'NIGHTCLUB & DAYCLUB', 17, 1, { color: '#ff4a5a', back: '#23252b', spacing: 6, day: 0.2, night: 1.1 }), X(-139.5), 22.05, zf + 0.12, 17, 1, 0);
  b.collider(X(-206), X(-126), z0 + 4, z1, DECK, 40, true);
  b.collider(X(BACK.x0), X(BACK.x1), Z(BACK.z0), Z(BACK.z1), DECK, BACK.h, true);
  yield 'cosmo marquee sign';
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-cosmo',
    zone: 'The Cosmopolitan',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 800,
    paving: 0x8f8b84,
    estimate: { vertices: 90000, geometryMB: 5, canvasMB: 37 },
    pieces: [podium, screens, deck, marquee],
  });
}
