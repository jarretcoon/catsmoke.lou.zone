// The Strip front of the Miracle Mile Shops and Harmon Corner, as they stand since the 2023 rebuild: Cabo Wabo with its terrace, the pierced gold screens
// over the doors, Sephora's drum, the walls of bubbles that change colour at night, the big screens, Chick-fil-A; then Harmon Corner's shops, the open
// terrace upstairs and the curved screen over it, 93 m long and 18 m high (the operator's sheet, 2026). Used by heroPlanet.district.ts.
import * as THREE from 'three';
import { show } from './ledArt.ts';
import type { LedPage } from './ledBoards.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import '../world/midStripCatalogs';
import '../world/frontageCatalogs';
import '../world/realShopCatalogs';
import { inset, lid, lit, mesh, picture, std, walls } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { BEND, DOORS, FRONT, HARMON, Path } from './heroPlanetBend.ts';
import { CORNER, ORIGIN, ROADS } from './heroPlanetPlan.ts';
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, SLAB, Sheet, boards, disc, fill, glass, shop, type } from './placeKit.ts';
import type { Board, Cell, Glass, Paint, V3 } from './placeKit.ts';
import { clearSolid, local, openWalls, soffit } from './rowKit.ts';
import { adopt } from './s1Welcome.ts';
import { Merger } from '../world/southKit.ts';

const HOLE = 40;
const SIGN = 26;
const LED = 15;

const X = (x: number) => x - ORIGIN.x;
const Z = (z: number) => z - ORIGIN.z;

/** A picture along the front from s0 to s1, bent with it. */
function band(s: Sheet, path: Path, c: Cell, s0: number, s1: number, y0: number, y1: number, out: number): void {
  const cuts = path.cuts(s0, s1);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [ax, az] = path.p(cuts[i], out);
    const [cx, cz] = path.p(cuts[i + 1], out);
    const u = (v: number) => c.u0 + ((c.u1 - c.u0) * (v - s0)) / (s1 - s0);
    s.quad({ ...c, u0: u(cuts[i]), u1: u(cuts[i + 1]) }, [X(ax), y1, Z(az)], [X(cx), y1, Z(cz)], [X(cx), y0, Z(cz)], [X(ax), y0, Z(az)]);
  }
}

/** A box along the front, bent with it: its street face, top, underside and ends. */
function ledge(b: DistrictBuilder, path: Path, s0: number, s1: number, y0: number, y1: number, in_: number, out: number, m: THREE.Material): void {
  const pos: number[] = [];
  const quad = (a: V3, c: V3, d: V3, e: V3) => pos.push(...a, ...c, ...d, ...a, ...d, ...e);
  const cuts = path.cuts(s0, s1);
  const v = (s: number, o: number, y: number): V3 => {
    const [x, z] = path.p(s, o);
    return [X(x), y, Z(z)];
  };
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [p, q] = [cuts[i], cuts[i + 1]];
    quad(v(p, out, y0), v(q, out, y0), v(q, out, y1), v(p, out, y1));
    quad(v(p, out, y1), v(q, out, y1), v(q, in_, y1), v(p, in_, y1));
    quad(v(q, out, y0), v(p, out, y0), v(p, in_, y0), v(q, in_, y0));
  }
  quad(v(s0, in_, y0), v(s0, out, y0), v(s0, out, y1), v(s0, in_, y1));
  quad(v(s1, out, y0), v(s1, in_, y0), v(s1, in_, y1), v(s1, out, y1));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  mesh(b, g, m);
}

// ---- pictures ----------------------------------------------------------------------------------------------------------------------------------------------

/** MIRACLE, with MILE over SHOPS beside it, as on every sign of the mall. */
function mile(g: Ctx, cx: number, cy: number, w: number, h: number): void {
  type(g, 'MIRACLE', cx - w * 0.17, cy, w * 0.62, h, { font: NARROW, color: '#ffffff' });
  type(g, 'MILE', cx + w * 0.3, cy - h * 0.23, w * 0.27, h * 0.44, { font: NARROW, color: '#ffffff' });
  type(g, 'SHOPS', cx + w * 0.3, cy + h * 0.23, w * 0.27, h * 0.44, { font: NARROW, color: '#3ee034' });
}

function arrow(g: Ctx, x: number, y: number, r: number): void {
  g.fillStyle = '#3ee034';
  g.beginPath();
  for (const [i, [dx, dy]] of ([[-0.5, -1], [0, -0.7], [0.5, -1], [0.5, 0.1], [1, 0.1], [0, 1], [-1, 0.1], [-0.5, 0.1]] as const).entries()) g[i ? 'lineTo' : 'moveTo'](x + dx * r, y + dy * r);
  g.fill();
}

/** What each screen shows after its own art. */
const MORE: Record<string, readonly LedPage[]> = {
  'mile-north': [show({ bg: ['#5a0d78', '#14062c'], art: 'fashion', ink: '#ffc0f0', head: ['MIRACLE MILE'], sub: 'SHOPS ALL THE WAY ROUND', move: 'flow', change: 'wipe' })],
  live: [
    show({ bg: ['#8a0f3c', '#16040c'], art: 'curtain', ink: '#ff5a7a', head: ['V THEATER'], sub: 'SHOWS EVERY NIGHT', color: '#ffd66a', move: 'sparkle', change: 'doors' }),
    show({ bg: ['#0a5a8a', '#04142c'], art: 'singer', ink: '#9fe4ff', head: ['PH LIVE'], sub: 'THROUGH THE CASINO', move: 'rays', change: 'blinds' }),
  ],
  ph: [show({ bg: ['#1a0a4a', '#05020f'], art: 'ball', ink: '#ff9ae0', head: ['PLAY', 'ALL', 'NIGHT'], sub: 'PLANET HOLLYWOOD', move: 'bars', change: 'iris' })],
  'mile-south': [show({ bg: ['#b0208a', '#1a0630'], art: 'bloom', ink: '#ffd0f0', head: ['FIND IT', 'INSIDE'], sub: 'MIRACLE MILE SHOPS', move: 'drift', change: 'push' })],
  harmon: [show({ bg: ['#0b7a5e', '#8c1c4a', '#24063c'], head: ['EAT WITH A VIEW'], over: 'HARMON CORNER', sub: 'LEVELS 2 AND 3', move: 'flow', change: 'wipe' })],
};

/** Blue light out of focus: the mall's own screens. */
function haze(g: Ctx, w: number, h: number, a: string, c: string, spots: readonly string[]): void {
  const wash = g.createLinearGradient(0, 0, w, h);
  wash.addColorStop(0, a);
  wash.addColorStop(1, c);
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [((i * 137) % 100) / 100 * w, ((i * 61) % 100) / 100 * h, h * (0.05 + ((i * 7) % 5) * 0.03)];
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, spots[i % spots.length]);
    s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
const BLUE = ['rgba(80,170,255,0.4)', 'rgba(190,80,255,0.3)', 'rgba(60,220,255,0.3)'];

const ledMile: Paint = (g, w, h) => {
  haze(g, w, h, '#0a2fd0', '#06186e', BLUE);
  arrow(g, w * 0.09, h * 0.36, h * 0.13);
  mile(g, w * 0.55, h * 0.52, w * 0.78, h * 0.5);
};
const ledLive: Paint = (g, w, h) => {
  haze(g, w, h, '#0b2aa8', '#050f3c', BLUE);
  type(g, 'LIVE', w * 0.7, h * 0.27, w * 0.46, h * 0.3, { font: "100px Arial, sans-serif" });
  type(g, 'ENTERTAINMENT', w * 0.7, h * 0.5, w * 0.48, h * 0.1, { font: HEAVY, color: '#3ee034' });
  type(g, 'V THEATER', w * 0.25, h * 0.33, w * 0.38, h * 0.09);
  type(g, 'SAXE THEATER', w * 0.25, h * 0.45, w * 0.4, h * 0.09);
  type(g, 'EVERY NIGHT OF THE WEEK', w * 0.25, h * 0.63, w * 0.4, h * 0.06, { color: '#bcd4ff' });
  mile(g, w * 0.7, h * 0.76, w * 0.44, h * 0.16);
};
const ledTall: Paint = (g, w, h) => {
  haze(g, w, h, '#ff8a1f', '#5a0d78', ['rgba(255,220,120,0.5)', 'rgba(255,70,170,0.4)']);
  g.strokeStyle = '#ffffff';
  g.lineWidth = w * 0.03;
  g.beginPath();
  g.arc(w / 2, h * 0.3, w * 0.33, 0, Math.PI * 2);
  g.stroke();
  type(g, 'ph', w / 2, h * 0.295, w * 0.42, w * 0.5, { font: "bold 100px 'Arial Rounded MT Bold', Arial, sans-serif" });
  type(g, 'planet', w / 2, h * 0.56, w * 0.7, h * 0.08, { font: "bold 100px 'Arial Rounded MT Bold', Arial, sans-serif" });
  type(g, 'hollywood', w / 2, h * 0.64, w * 0.8, h * 0.08, { font: "bold 100px 'Arial Rounded MT Bold', Arial, sans-serif" });
  type(g, 'LAS VEGAS', w / 2, h * 0.86, w * 0.7, h * 0.05);
};
const ledArrows: Paint = (g, w, h) => {
  fill(g, '#0b0c0f', 0, 0, w, h);
  for (const x of [0.25, 0.55, 0.82]) arrow(g, w * x, h * 0.5, h * 0.34);
};
const ledHarmon: Paint = (g, w, h) => {
  haze(g, w, h, '#1233d8', '#071a86', ['rgba(80,170,255,0.35)', 'rgba(110,120,255,0.3)']);
  type(g, 'HARMON CORNER', w * 0.5, h * 0.38, w * 0.62, h * 0.4, { font: HEAVY });
  type(g, 'THREE FLOORS TO EAT, SHOP AND LOOK', w * 0.5, h * 0.74, w * 0.56, h * 0.13, { font: SANS, color: '#9fe0ff' });
  // the left end bends round the corner: its picture stands on its own
  type(g, 'EAT', w * 0.075, h * 0.36, w * 0.1, h * 0.26, { font: HEAVY, color: '#ffd24d' });
  type(g, 'SHOP', w * 0.075, h * 0.66, w * 0.1, h * 0.26, { font: HEAVY, color: '#ffd24d' });
  arrow(g, w * 0.92, h * 0.5, h * 0.2);
};
/** The pierced screens over the doors: a star pattern in gold metal, light behind. */
function lattice(g: Ctx, w: number, h: number, dark: boolean): void {
  fill(g, dark ? '#ffd68a' : '#6d6350', 0, 0, w, h);
  g.strokeStyle = dark ? '#8a6a34' : '#d8cdb6';
  const r = h * 0.17;
  g.lineWidth = r * 0.26;
  for (let y = 0, j = 0; y < h + r; y += r, j++) for (let x = (j % 2) * r; x < w + r; x += r * 2) {
    g.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = (k * Math.PI) / 4;
      const q = k % 2 ? r * 0.5 : r;
      g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    g.stroke();
  }
}
const latticeMile: Paint = (g, w, h, dark) => {
  lattice(g, w, h, dark);
  arrow(g, w * 0.09, h * 0.42, h * 0.16);
  mile(g, w * 0.55, h * 0.5, w * 0.78, h * 0.5);
};
const latticeBoth: Paint = (g, w, h, dark) => {
  lattice(g, w, h, dark);
  const round = "bold 100px 'Arial Rounded MT Bold', Arial, sans-serif";
  type(g, 'planet', w * 0.2, h * 0.3, w * 0.24, h * 0.32, { font: round, color: '#e01a24' });
  type(g, 'hollywood', w * 0.2, h * 0.56, w * 0.32, h * 0.32, { font: round, color: '#e01a24' });
  type(g, 'CASINO', w * 0.26, h * 0.82, w * 0.2, h * 0.16, { color: '#a81018' });
  mile(g, w * 0.72, h * 0.52, w * 0.48, h * 0.42);
};
const plate = (text: string, back: string | null, s: Parameters<typeof type>[6] = {}, sub = ''): Paint => (g, w, h) => {
  if (back) fill(g, back, 0, 0, w, h);
  else g.clearRect(0, 0, w, h);
  type(g, text, w / 2, h * (sub ? 0.4 : 0.52), w * 0.92, h * (sub ? 0.6 : 0.8), s);
  if (sub) type(g, sub, w / 2, h * 0.82, w * 0.7, h * 0.26, { font: SANS, color: s.color });
};
/** Sephora's black and white stripes, with its glass. */
const stripes: Paint = (g, w, h, dark) => {
  for (let i = 0; i < 40; i++) fill(g, i % 2 ? (dark ? '#e8ecff' : '#f2f2f0') : '#101012', (i * w) / 40, 0, w / 40 + 1, h);
  for (let i = 0; i < 5; i++) {
    g.save();
    g.translate(w * (0.03 + i * 0.2), h * 0.12);
    glass({ goods: 'shelves', metres: 3.2, tall: 4.6, door: i === 2 ? 0.5 : undefined, room: '#ffffff', paint: ['#e8486a', '#f0b8c0', '#c89a4a', '#5a3aa0', '#f2f2f0'] })(g, w * 0.14, h * 0.88, dark);
    g.restore();
  }
};
/** Cabo Wabo's three floors of dark windows, warm inside. */
const cabo: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a4038' : '#a49a8c', 0, 0, w, h);
  for (const [x, y, ww, hh] of [[0.03, 0.05, 0.3, 0.36], [0.36, 0.05, 0.3, 0.36], [0.03, 0.5, 0.3, 0.46], [0.36, 0.5, 0.3, 0.46]] as const) {
    g.save();
    g.translate(w * x, h * y);
    glass({ goods: 'tables', metres: ww * 24.4, tall: hh * 11, room: '#ffb868', paint: ['#b01a24', '#e0a030', '#2f7a5a'] })(g, w * ww, h * hh, dark);
    g.restore();
  }
  // the dark glass tower at its south end
  fill(g, dark ? '#2a2f3c' : '#20262e', w * 0.69, 0, w * 0.31, h);
  for (let i = 0; i <= 5; i++) fill(g, '#0d0f12', w * (0.69 + i * 0.062), 0, w * 0.006, h);
  for (let i = 0; i < 8; i++) {
    fill(g, '#0d0f12', w * 0.69, (h * i) / 8, w * 0.31, h * 0.012);
    if (dark) for (let k = 0; k < 5; k++) if ((i * 3 + k * 5) % 4 === 0) fill(g, 'rgba(255,190,110,0.55)', w * (0.697 + k * 0.062), (h * i) / 8 + h * 0.02, w * 0.05, h * 0.1);
  }
};
const pinkGlass: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#ff2fb0' : '#d81a94', 0, 0, w, h);
  for (let i = 0; i <= 12; i++) fill(g, 'rgba(90,0,60,0.6)', (i * w) / 12, 0, w * 0.006, h);
  for (let i = 0; i <= 4; i++) fill(g, 'rgba(90,0,60,0.6)', 0, (i * h) / 4, w, h * 0.02);
  disc(g, '#2a0a1e', w * 0.8, h * 0.45, h * 0.27);
  disc(g, '#ff62c8', w * 0.8, h * 0.45, h * 0.23);
  type(g, 'Rosa', w * 0.8, h * 0.37, h * 0.32, h * 0.17, { font: SCRIPT });
  type(g, 'Mexicano', w * 0.8, h * 0.52, h * 0.38, h * 0.15, { font: SCRIPT });
};
/** Harmon Corner's grey panels with the marks of who is inside. */
const marks: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#565a62' : '#9a9da3', 0, 0, w, h);
  for (let i = 1; i < 6; i++) fill(g, 'rgba(40,42,48,0.35)', (i * w) / 6, 0, 2, h);
  type(g, 'W', w * 0.14, h * 0.4, w * 0.16, h * 0.62, { font: SCRIPT, color: '#e01a33' });
  type(g, 'pharmacy', w * 0.14, h * 0.82, w * 0.2, h * 0.16, { color: '#c21a2c' });
  disc(g, '#ffffff', w * 0.4, h * 0.3, h * 0.2);
  g.strokeStyle = '#d4202c';
  g.lineWidth = h * 0.05;
  g.beginPath();
  g.arc(w * 0.4, h * 0.3, h * 0.19, 0, Math.PI * 2);
  g.stroke();
  type(g, 'PANDA', w * 0.4, h * 0.3, h * 0.3, h * 0.12, { font: HEAVY, color: '#17181a' });
  type(g, 'Breeze', w * 0.6, h * 0.3, w * 0.17, h * 0.3, { font: SCRIPT, color: '#20c0c8' });
  for (const [i, c] of ['#6a2a9a', '#ffffff', '#6a2a9a'].entries()) {
    disc(g, c, w * (0.42 + i * 0.1), h * 0.74, h * 0.17);
    type(g, 'TACO', w * (0.42 + i * 0.1), h * 0.7, h * 0.27, h * 0.1, { font: HEAVY, color: i === 1 ? '#6a2a9a' : '#ffffff' });
    type(g, 'BELL', w * (0.42 + i * 0.1), h * 0.8, h * 0.27, h * 0.1, { font: HEAVY, color: i === 1 ? '#6a2a9a' : '#ffffff' });
  }
  fill(g, '#d8101c', w * 0.77, h * 0.06, w * 0.17, h * 0.88);
  g.strokeStyle = '#ffc72c';
  g.lineWidth = h * 0.09;
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(w * 0.855, h * 0.62);
    g.bezierCurveTo(w * 0.855 + s * w * 0.004, h * 0.16, w * 0.855 + s * w * 0.055, h * 0.16, w * 0.855 + s * w * 0.055, h * 0.66);
  }
  g.stroke();
  type(g, 'McDonald’s', w * 0.855, h * 0.82, w * 0.15, h * 0.13);
};

// ---- the mall's front --------------------------------------------------------------------------------------------------------------------------------------

const MALL_H = 20;

type Stall = readonly [s0: number, s1: number, name: string, back: string, color: string, font: string, goods: Omit<Glass, 'metres' | 'tall'>, spot?: readonly [label: string, hint: string, catalog: string, kind?: 'store' | 'bar']];

/** Shop fronts side by side at the walk: glass, a door where a shop is open, the name over it. */
function stalls(b: DistrictBuilder, path: Path, street: Sheet, signs: Sheet, list: readonly Stall[], tall: number): void {
  for (const [s0, s1, name, back, color, font, goods, spot] of list) {
    const w = s1 - s0;
    band(street, path, street.cell(w * HOLE, tall * HOLE, glass({ ...goods, door: spot ? 0.5 : undefined, metres: w, tall })), s0 + 0.15, s1 - 0.15, 0.05, tall, 0.12);
    band(signs, path, signs.cell(w * SIGN, 1.15 * SIGN, name ? plate(name, back, { color, font }) : (g, ww, h) => fill(g, back, 0, 0, ww, h)), s0, s1, tall, tall + 1.15, 0.3);
    if (spot) {
      const [x, z] = path.p((s0 + s1) / 2, 1.5);
      shop(b, ORIGIN, x, z, spot[0], spot[1], spot[2], spot[3]);
    }
  }
}

export function* stripFront(b: DistrictBuilder, glow: Glow): Generator<string> {
  const path = new Path(FRONT);
  const at = path.at;
  const street = new Sheet(b, 2048, true);
  const signs = new Sheet(b, 2048, false);
  const screens: Board[] = [];
  const dark = std(b, { color: 0x15171b, roughness: 0.45, metalness: 0.4 });
  const grey = lit(b, { color: 0xb9b4aa, emissive: 0x8a8276, roughness: 0.7 }, 0, 0.35);

  // the bubbles: a grey skin with rows of domes that catch the sky by day and change colour by night
  const bubbles = (night: boolean) => picture(b, 512, 512, (g) => {
    fill(g, night ? '#15161f' : '#8d8f95', 0, 0, 512, 512);
    const hue = ['#5fffa8', '#4fb0ff', '#a070ff', '#58e6ff', '#ff70c8'];
    for (let i = 0; i < 4; i++) for (let j = -1; j < 5; j++) {
      const [x, y] = [64 + i * 128, 64 + j * 128 + (i % 2) * 64];
      disc(g, night ? '#0a0b12' : '#6b6d73', x + 5, y + 8, 48);
      const d = g.createRadialGradient(x - 16, y - 20, 4, x, y, 46);
      d.addColorStop(0, night ? '#ffffff' : '#eef3ef');
      d.addColorStop(0.35, night ? hue[(i * 2 + ((j + 4) % 4)) % 5] : '#a8bdb0');
      d.addColorStop(1, night ? '#1c1c40' : '#56645c');
      g.fillStyle = d;
      g.beginPath();
      g.arc(x, y, 45, 0, Math.PI * 2);
      g.fill();
    }
  });
  const skin = lit(b, { map: bubbles(false), emissiveMap: bubbles(true), roughness: 0.35, metalness: 0.35 }, 0.03, 0.75);
  const wall = (s0: number, s1: number, y0: number, y1: number, m: THREE.Material, tile: number) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const cuts = path.cuts(s0, s1);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [ax, az] = path.p(cuts[i]);
      const [cx, cz] = path.p(cuts[i + 1]);
      pos.push(X(ax), y0, Z(az), X(cx), y0, Z(cz), X(cx), y1, Z(cz), X(ax), y0, Z(az), X(cx), y1, Z(cz), X(ax), y1, Z(az));
      const [u0, u1, v1] = [(cuts[i] - s0) / tile, (cuts[i + 1] - s0) / tile, (y1 - y0) / tile];
      uv.push(u0, 0, u1, 0, u1, v1, u0, 0, u1, v1, u0, v1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    mesh(b, g, m);
  };
  const led = (id: string, s0: number, s1: number, y0: number, y1: number, out: number, paint: Paint) => {
    ledge(b, path, s0, s1, y0 - 0.25, y1 + 0.25, 0, out - 0.08, dark);
    const art = signs.cell((s1 - s0) * LED, (y1 - y0) * LED, paint);
    // one flat piece a bend: together they are one sign (`boards`)
    const cuts = path.cuts(s0, s1);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [ax, az] = path.p(cuts[i], out);
      const [cx, cz] = path.p(cuts[i + 1], out);
      const u = (v: number) => (v - s0) / (s1 - s0);
      screens.push({ id: `${id}-${i}`, art: { ...art, u0: u(cuts[i]), u1: u(cuts[i + 1]) }, tl: [X(ax), y1, Z(az)], tr: [X(cx), y1, Z(cz)], br: [X(cx), y0, Z(cz)], bl: [X(ax), y0, Z(az)] });
    }
  };
  wall(0, at[6], 0, MALL_H, dark, 8);
  wall(at[6], at[26], 5.4, MALL_H, skin, 4.9);
  wall(at[6], at[26], 0, 5.4, dark, 8);
  wall(at[26], path.len, 0, MALL_H, dark, 8);
  yield 'bubble wall';

  // Cabo Wabo on the north corner, its terrace, its name, the mall's screen over it
  band(street, path, street.cell(24.4 * 30, 11 * 30, cabo), 0, at[1], 0.05, 11, 0.1);
  ledge(b, path, 0, at[1], 11, 12.4, 0, 0.35, grey);
  band(signs, path, signs.cell(10 * SIGN, 1.5 * SIGN, plate('CABO WABO', '#2a1c18', { font: SLAB, color: '#ff5a3a', edge: '#ffe2b0', edgeW: 0.06 }, 'CANTINA')), 1, 11, 10.9, 12.5, 0.5);
  led('mile-north', 0, at[1], 12.8, 22, 0.9, ledMile);
  const [tx, tz] = path.p(12, 1.5);
  shop(b, ORIGIN, tx, tz, 'Cabo Wabo Cantina', 'waboritas on the terrace', 'street-cabo', 'bar');
  // the doors into the mall, under the pierced screen; the live screen over them runs on round Sephora
  band(street, path, street.cell((at[3] - at[2]) * HOLE, 5 * HOLE, glass({ goods: 'clothes', metres: at[3] - at[2], tall: 5, room: '#fff0cf' })), at[2], at[3], 0.05, 5, 0.1);
  band(street, path, street.cell((at[3] - at[2]) * 30, 3.4 * 30, latticeMile), at[2], at[3], 5, 8.4, 0.35);
  led('live', at[2], at[6] - 1.5, 9.6, 22.4, 0.9, ledLive);
  band(street, path, street.cell((at[6] - at[3]) * 30, 6.8 * 30, stripes), at[3], at[6], 0.05, 6.8, 0.12);
  ledge(b, path, at[3], at[6] - 0.5, 6.8, 8.6, 0, 1.1, dark);
  band(signs, path, signs.cell(9 * SIGN, 1.2 * SIGN, plate('S E P H O R A', null, { font: SANS })), at[4], at[4] + 9, 7.1, 8.3, 1.16);
  const [sx, sz] = path.p((at[3] + at[6]) / 2, 1.6);
  shop(b, ORIGIN, sx, sz, 'Sephora', 'samples, mostly', 'street-sephora');
  yield 'cabo wabo and sephora';

  // the tall curved screen by the casino's drive, then shops under the bubbles
  led('ph', at[8] + 1, at[11] + 1.5, 5.8, 23, 0.8, ledTall);
  const show = { goods: 'clothes', room: '#ffdfb0', paint: ['#2a2a30', '#c8324a', '#e8dcc8', '#3a6ab0'] } as const;
  const mid = (z: number) => {
    for (let s = at[14]; s < at[26]; s += 0.1) if (path.p(s)[1] >= z) return s;
    throw new Error(`the mall's front does not reach z ${z}`);
  };
  const door = mid(DOORS.mall);
  const cas = mid(DOORS.casino);
  stalls(b, path, street, signs, [
    [at[7] + 0.4, at[8] + 5, 'Gordon Ramsay Burger', '#17181a', '#ffffff', SERIF, { goods: 'tables', room: '#ff9a4a', paint: ['#b01a24', '#3a3a40'] }, ['Gordon Ramsay Burger', 'the wall of fire, the Hell’s Kitchen Burger', 'street-ramsay']],
    [at[11] + 0.5, at[14] - 0.5, '', '#17181a', '#ffffff', SANS, show],
    [mid(520), mid(538), '', '#17181a', '#ffffff', SANS, { ...show, goods: 'shoes' }],
    [mid(541), mid(566), '', '#17181a', '#ffffff', SANS, show],
    [mid(587), mid(599), 'EARL OF SANDWICH', '#7a1420', '#f6e6c4', SERIF, { goods: 'counter', room: '#ffd9a0', paint: ['#7a1420', '#f6e6c4', '#c89a4a'] }, ['Earl of Sandwich', 'the Original 1762, hot, at any hour', 'earl-of-sandwich']],
  ], 4.2);
  for (const [s, half, paint] of [[door, 5, latticeMile], [cas, 5, (g: Ctx, w: number, h: number) => plate('planet hollywood', '#8c0f18', { font: "bold 100px 'Arial Rounded MT Bold', Arial, sans-serif" }, 'CASINO')(g, w, h, false)]] as const) {
    band(street, path, street.cell(half * 2 * HOLE, 4.6 * HOLE, glass({ goods: 'tables', metres: half * 2, tall: 4.6, room: '#ffcf8a' })), s - half, s + half, 0.05, 4.6, 0.1);
    ledge(b, path, s - half - 0.4, s + half + 0.4, 4.7, 8, 0, 0.95, dark);
    band(s === door ? street : signs, path, (s === door ? street : signs).cell(half * 2 * SIGN, 3 * SIGN, paint), s - half, s + half, 4.85, 7.85, 1.02);
  }
  yield 'shops under the bubbles';

  // the south end: Chick-fil-A, the screens, the casino's and the mall's names, Rosa Mexicano's pink glass (ABC Stores stands at the walk under it)
  const e = at[26];
  stalls(b, path, street, signs, [[e, e + 13.5, 'Chick-fil-A', '#f4f2ee', '#e0142c', SCRIPT, { goods: 'counter', room: '#fff2dc', paint: ['#e0142c', '#ffffff'] }, ['Chick-fil-A', 'the sandwich, two pickles, my pleasure', 'chick-fil-a']]], 4.2);
  band(street, path, street.cell(21 * 28, 3 * 28, latticeBoth), e, e + 21, 5.7, 8.7, 0.3);
  led('arrows', e, e + 21, 9, 11.6, 0.4, ledArrows);
  band(street, path, street.cell(19 * 24, 5.6 * 24, pinkGlass), e + 21.6, e + 41, 5.7, 11.4, 0.5);
  led('mile-south', e, path.len - 0.4, 12.2, 24, 0.9, ledMile);
  stalls(b, path, street, signs, [[path.len - 4.9, path.len - 0.3, 'Rosa Mexicano', '#e02a9a', '#ffffff', SCRIPT, { goods: 'tables', room: '#ff7ac8', paint: ['#e02a9a', '#ffd24d'] }, ['Rosa Mexicano', 'guacamole made at the table', 'rosa-mexicano']]], 3.4);
  yield 'south end';

  boards(b, screens, MORE);
  yield* street.build(0.04, 0.85, { roughness: 0.3, metalness: 0.08 });
  yield* signs.build(0.35, 0.85, { alphaTest: 0.5, roughness: 0.5 });
  const cold = new THREE.Color(0x9ab8ff);
  for (let s = at[11]; s < at[26] - 4; s += 4) glow.line(new THREE.Vector3(X(path.p(s, 0.2)[0]), MALL_H + 1.2, Z(path.p(s, 0.2)[1])), new THREE.Vector3(X(path.p(s + 4, 0.2)[0]), MALL_H + 1.2, Z(path.p(s + 4, 0.2)[1])), cold);
}

// ---- Harmon Corner -----------------------------------------------------------------------------------------------------------------------------------------

export function* harmon(b: DistrictBuilder, glow: Glow): Generator<string> {
  const path = new Path(BEND);
  const at = path.at;
  const street = new Sheet(b, 2048, true);
  const signs = new Sheet(b, 2048, false);
  const panels = lit(b, { color: 0xb4b6ba, emissive: 0x7c7e86, roughness: 0.5, metalness: 0.3 }, 0, 0.35);
  const dark = std(b, { color: 0x1b1d21, roughness: 0.5, metalness: 0.4 });
  const roof = std(b, { color: 0x8c877d, roughness: 0.95 });
  const pts = local(CORNER, ORIGIN);
  const back = inset(pts, 3.4);
  // ground and shops' floor to the terrace; the open terrace with the restaurants' glass behind it; the band with their names
  openWalls(b, CORNER, ORIGIN, 0, HARMON.terrace, panels, 6, 5, ROADS); // a service drive runs in under its south end
  lid(b, pts, HARMON.terrace, roof);
  walls(b, back, HARMON.terrace, HARMON.roof, lit(b, { color: 0x2a2320, emissive: 0xff9a4a, roughness: 0.4 }, 0.02, 0.4), 6, 4);
  walls(b, pts, HARMON.roof, HARMON.led0 - 0.4, panels, 6, 5);
  lid(b, pts, HARMON.led0 - 0.4, roof);
  // the terrace's ceiling, seen from the walk
  soffit(b, pts, HARMON.roof, lit(b, { color: 0x6a5a48, emissive: 0xffb060, roughness: 0.8 }, 0.02, 0.35));
  clearSolid(b, CORNER, ORIGIN, 0, HARMON.led0, ROADS);
  yield 'harmon floors';

  // the terrace: a rail, umbrellas and posts
  const glassy = b.res.material(new THREE.MeshStandardMaterial({ color: 0xbfd6d8, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide }));
  ledge(b, path, at[1], path.len, HARMON.terrace, HARMON.terrace + 1.05, -0.12, -0.06, glassy);
  const cloth = [0xc8202c, 0x2458b8, 0xc8202c, 0xe8a020].map((color) => std(b, { color, roughness: 0.9 }));
  for (let s = at[1] + 3, i = 0; s < path.len - 2; s += 4.4, i++) {
    const [x, z] = path.p(s, -1.6);
    mesh(b, new THREE.ConeGeometry(1.25, 0.55, 8, 1, true), cloth[i % 4], X(x), HARMON.terrace + 2.5, Z(z));
    mesh(b, new THREE.CylinderGeometry(0.04, 0.04, 2.5, 5), dark, X(x), HARMON.terrace + 1.25, Z(z));
    mesh(b, new THREE.CylinderGeometry(0.5, 0.5, 0.06, 10), dark, X(x), HARMON.terrace + 0.78, Z(z));
    const [px, pz] = path.p(s + 2.2, -0.7);
    mesh(b, new THREE.CylinderGeometry(0.28, 0.28, HARMON.roof - HARMON.terrace, 10), panels, X(px), (HARMON.roof + HARMON.terrace) / 2, Z(pz));
    glow.point(X(x), HARMON.roof - 0.25, Z(z), new THREE.Color(0xffc070));
  }
  yield 'harmon terrace';

  // the shops: at the walk, then the glass floor and the grey panel with the marks over them
  const c = at[4];
  stalls(b, path, street, signs, [
    [at[2] + 0.6, at[2] + 12, 'Walgreens', '#f2f0ec', '#e01a33', SCRIPT, { goods: 'shelves', room: '#ffffff' }, ['Walgreens (Harmon Corner)', 'two floors, open all night', 'walgreens-harmon']],
    [at[2] + 12, at[3] - 0.4, 'VEGAS INK', '#17181a', '#ff3a4a', HEAVY, { goods: 'counter', room: '#ffb0b0', paint: ['#17181a', '#c8202c'] }, ['Vegas Ink', 'a small tattoo. He is a cat.', 'vegas-ink']],
    [c + 0.4, c + 9, 'TACO BELL CANTINA', '#3a1a5a', '#ffffff', HEAVY, { goods: 'counter', room: '#c890ff', paint: ['#6a2a9a', '#ff5ab0'] }, ['Taco Bell Cantina', 'a twisted freeze at noon', 'taco-bell-cantina', 'bar']],
    [c + 9, c + 16, 'SUBWAY', '#0b5a34', '#ffc72c', HEAVY, { goods: 'counter', room: '#fff0c0', paint: ['#0b8a4a', '#ffc72c'] }, ['Subway (Harmon Corner)', 'a foot long, for a cat', 'street-subway']],
    [c + 16, c + 24, 'McDonald’s', '#b81018', '#ffffff', SANS, { goods: 'counter', room: '#fff0c0', paint: ['#d8101c', '#ffc72c'] }, ['McDonald’s (Harmon Corner)', 'fries, always hot', 'mcdonalds-trop']],
    [c + 24, c + 32, 'Rainforest Cafe', '#1c3a22', '#ff8a3a', SERIF, { goods: 'tables', room: '#8aff9a', paint: ['#2f7a3a', '#c89a4a'] }, ['Rainforest Cafe', 'up the stairs, under the elephants', 'street-rainforest']],
    [c + 32, c + 40, 'SUGAR FACTORY', '#17181a', '#f2cf63', SERIF, { goods: 'tables', room: '#ffb0d8', paint: ['#e8486a', '#f2cf63'] }, ['Sugar Factory', 'a goblet that smokes', 'street-sugar', 'bar']],
    [c + 40, at[5] - 0.4, 'BUBBA GUMP', '#16407a', '#ff5a4a', SLAB, { goods: 'tables', room: '#ffd9a0', paint: ['#c8202c', '#2458b8'] }, ['Bubba Gump Shrimp Co.', 'shrimp, every way there is', 'street-bubba']],
  ], 3.9);
  ledge(b, path, at[2] + 0.4, at[5] + 4, 5.5, 6.1, 0, 1.3, panels);
  band(street, path, street.cell(16 * 28, 4.2 * 28, glass({ goods: 'tables', metres: 16, tall: 4.2, room: '#ffd9a0' })), at[1], at[1] + 14.4, 6.2, 10.4, 0.14);
  band(signs, path, signs.cell(17 * SIGN, 4.4 * SIGN, (g, w, h) => marks(g, w, h, false)), at[1] + 15, at[1] + 32, 6.2, 10.6, 0.5);
  band(street, path, street.cell(38 * 20, 3.6 * 20, glass({ goods: 'tables', metres: 38, tall: 3.6, room: '#ffe6c0' })), c + 6, c + 44, 6.6, 10.2, 0.14);
  band(signs, path, signs.cell(6 * SIGN, 1.1 * SIGN, plate('Bojangles', '#c4c6ca', { font: SCRIPT, color: '#c8202c' })), c + 22, c + 28, 9.6, 10.7, 0.4);
  for (const [s0, w, text, sty] of [[at[1] + 6, 13, 'BUBBA GUMP SHRIMP CO.', { font: SLAB, color: '#d4202c', edge: '#ffe8d0', edgeW: 0.05 }], [c + 4, 12, 'Rainforest Cafe', { font: SERIF, color: '#ff7a2a', edge: '#1c5a2a', edgeW: 0.14 }], [c + 26, 15, 'SUGAR FACTORY', { font: SERIF, color: '#f2cf63', edge: '#3a2c0a', edgeW: 0.06 }]] as const)
    band(signs, path, signs.cell(w * SIGN, 2 * SIGN, plate(text, null, sty)), s0, s0 + w, 15.8, 17.8, 0.25);
  yield 'harmon shops';

  // the screen: one long curve from the Boulevard round to Harmon Avenue, on a wall of its own
  const [f0, f1] = [at[2], path.len];
  ledge(b, path, f0, f1, HARMON.led0 - 0.3, HARMON.led1 + 0.3, -1.4, 0.5, dark);
  // its back, seen from the hotel
  const cuts = path.cuts(f0, f1);
  const rear: number[] = [];
  const rearUv: number[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [ax, az] = path.p(cuts[i], -1.4);
    const [cx, cz] = path.p(cuts[i + 1], -1.4);
    const [y0, y1] = [HARMON.led0 - 0.3, HARMON.led1 + 0.3];
    rear.push(X(cx), y0, Z(cz), X(ax), y0, Z(az), X(ax), y1, Z(az), X(cx), y0, Z(cz), X(ax), y1, Z(az), X(cx), y1, Z(cz));
    const [u0, u1, v1] = [cuts[i] / 4, cuts[i + 1] / 4, (y1 - y0) / 4];
    rearUv.push(u1, 0, u0, 0, u0, v1, u1, 0, u0, v1, u1, v1);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rear, 3));
  rg.setAttribute('uv', new THREE.Float32BufferAttribute(rearUv, 2));
  rg.computeVertexNormals();
  // ribbed sheet with a rail for every row of cabinets, and the steel that holds it up: posts, raking struts to the roof and two walkways
  const sheet = std(b, { map: picture(b, 128, 128, (g) => {
    g.fillStyle = '#8b9096';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? 'rgba(30,34,40,0.3)' : 'rgba(255,255,255,0.12)';
      g.fillRect(i * 8, 0, 3, 128);
    }
    g.fillStyle = 'rgba(30,34,40,0.55)';
    for (const at of [0, 64]) g.fillRect(0, at, 128, 5);
    g.fillStyle = 'rgba(240,244,248,0.4)';
    for (const [px, py] of [[20, 20], [84, 20], [52, 84], [116, 84]]) g.fillRect(px, py, 9, 14);
  }), roughness: 0.75, metalness: 0.15 });
  mesh(b, rg, sheet);
  const steel = std(b, { color: 0x6d747c, roughness: 0.6, metalness: 0.3 });
  const frame = new Merger();
  const spot = (s: number, o: number, y: number) => {
    const [px, pz] = path.p(s, o);
    return new THREE.Vector3(X(px), y, Z(pz));
  };
  const foot = HARMON.led0 - 0.4;
  for (let s = f0 + 2.5; s < f1 - 1; s += 6) {
    frame.beam(steel, spot(s, -1.75, foot), spot(s, -1.75, HARMON.led1), 0.14, 5);
    frame.beam(steel, spot(s, -5.4, foot), spot(s, -1.8, HARMON.led0 + 11.5), 0.11, 5);
    frame.beam(steel, spot(s, -3.6, foot), spot(s, -1.8, HARMON.led0 + 5.6), 0.09, 5);
  }
  for (let i = 0; i + 1 < cuts.length; i++) {
    for (const h of [5.6, 11.5, 17.4]) frame.beam(steel, spot(cuts[i], -1.75, HARMON.led0 + h), spot(cuts[i + 1], -1.75, HARMON.led0 + h), 0.1, 4);
    for (const h of [5.8, 11.7]) for (const o of [-2.1, -2.7]) frame.beam(steel, spot(cuts[i], o, HARMON.led0 + h), spot(cuts[i + 1], o, HARMON.led0 + h), 0.05, 4);
  }
  adopt(b, frame.flush(b));
  const art = signs.cell((f1 - f0) * LED, (HARMON.led1 - HARMON.led0) * LED, ledHarmon);
  const list: Board[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [ax, az] = path.p(cuts[i], 0.6);
    const [cx, cz] = path.p(cuts[i + 1], 0.6);
    list.push({ id: `harmon-${i}`, art: { ...art, u0: (cuts[i] - f0) / (f1 - f0), u1: (cuts[i + 1] - f0) / (f1 - f0) }, tl: [X(ax), HARMON.led1, Z(az)], tr: [X(cx), HARMON.led1, Z(cz)], br: [X(cx), HARMON.led0, Z(cz)], bl: [X(ax), HARMON.led0, Z(az)] });
  }
  boards(b, list, MORE);
  yield* street.build(0.04, 0.85, { roughness: 0.3, metalness: 0.08 });
  yield* signs.build(0.4, 0.8, { alphaTest: 0.5, roughness: 0.5 });
  b.light(0x6a8aff, 90, 70, X(2), 12, Z(690), 0);
}
