// Caesars Forum (`?district=heroForum`), the convention center behind the High Roller, after photographs: long white walls with banded silver pylons, the two
// entrances of dark louvred glass over a row of doors, the laurel wreath with the name, and the plaza with its date palms and tall lit signs. Where: forumPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import './heroForumMenu.ts';
import { words } from './boneyardKit.ts';
import { clad, raised, shade } from './civicKit.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, sheetOf, solid, solidRing, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { clearing, lanes } from './laneClear.ts';
import { collector, deck, roof } from './mandalayHeroKit.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { fill, type } from './placeKit.ts';
import type { Cell, Ctx, Paint } from './placeKit.ts';
import { DATE, SHRUB, plant } from './plantingKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import * as S from './forumPlan.ts';

const ME = S.FORUM;
const O = ME.origin;
const WHITE = 0xe9e6df;
const SILVER = 0xb9bec5;
const SLATE = 0x5d646d;
const STONE = 0xcfc8bb;
const LETTER = '100px Georgia, "Times New Roman", serif';
/** The same for letters that are cut out: the size is put in where the # is. */
const CUT = '#px Georgia, "Times New Roman", serif';

const made = new WeakMap<DistrictBuilder, Faces>();
const panels = (b: DistrictBuilder): Faces => {
  let f = made.get(b);
  if (!f) made.set(b, (f = new Faces()));
  return f;
};
/** The south front's frames: u is metres east of the origin, v how far a piece stands out from z. */
const south = (z: number): Frame => new Frame(0, z - O.z, 0);
const E = (x: number): number => x - O.x;

/** Wall i's frame, left end to right as somebody outside sees it, and its length. */
function side(i: number): [Frame, number] {
  const [a, c] = [S.RING[(i + 1) % S.RING.length], S.RING[i]];
  const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
  return [new Frame(a[0] - O.x, a[1] - O.z, Math.atan2(-dz, dx)), Math.hypot(dx, dz)];
}

// ---- the pictures

/** Bands of metal, no two neighbours the same grey; by night the wash of coloured light that climbs them. */
const bands = (metres: number): Paint => (g, w, h, dark) => {
  const n = Math.round(metres / 1.25);
  const tone = ['#cfd4da', '#9aa2ac', '#b7bdc5', '#737c87', '#c3c9d0', '#8b939d'];
  for (let i = 0; i < n; i++) {
    const y = (h * i) / n;
    fill(g, tone[(i * 5 + (i % 3)) % tone.length], 0, y, w, h / n + 1);
    fill(g, 'rgba(30,34,40,0.55)', 0, y, w, 1.5);
  }
  fill(g, 'rgba(30,34,40,0.35)', w / 2 - 0.7, 0, 1.4, h);
  if (!dark) return;
  g.globalCompositeOperation = 'multiply';
  const wash = g.createLinearGradient(0, h, 0, 0);
  for (const [t, c] of [[0, '#c9a4ff'], [0.45, '#8b5cf0'], [1, '#3b2a86']] as const) wash.addColorStop(t, c);
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
};

/** The dark glass over the doors with its white blades; by night the hall behind it is lit. */
const louvres = (metres: number, tall: number, lit: boolean): Paint => (g, w, h, dark) => {
  const m = w / metres;
  const deep = g.createLinearGradient(0, 0, w * 0.4, h);
  const stops = dark ? (lit ? [[0, '#ffe3ad'], [0.6, '#dca85e'], [1, '#8a5f2f']] : [[0, '#34405a'], [0.5, '#5c5570'], [1, '#c98d5a']]) : [[0, '#4d5a68'], [0.35, '#262c34'], [1, '#15191e']];
  for (const [t, c] of stops as [number, string][]) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  // the ceiling's lamps deep inside
  if (dark) for (let x = 0.8, i = 0; x < metres; x += 1.7, i++) fill(g, 'rgba(255,248,224,0.85)', x * m, (0.9 + (i % 3) * 0.55) * m, 0.6 * m, 0.09 * m);
  for (let x = 0; x <= metres + 0.01; x += 1.65) fill(g, dark ? '#3a3026' : '#0d1013', Math.min(w - 3, x * m), 0, 3, h);
  for (let y = 0.35; y < tall; y += 0.72) {
    fill(g, dark ? (lit ? '#77654d' : '#59607a') : '#d9dde1', 0, y * m, w, 0.15 * m);
    fill(g, dark ? '#4b3f30' : '#8e969e', 0, (y + 0.15) * m, w, 0.05 * m);
  }
};

/** A high window: three panes across, five down, white bars, amber light behind them after dark. */
const grid: Paint = (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, w * 0.5, h);
  deep.addColorStop(0, dark ? '#ffd98c' : '#64798a');
  deep.addColorStop(1, dark ? '#e59b3c' : '#2a343d');
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  const bar = dark ? '#7a5f3e' : '#e6e4de';
  for (let i = 0; i <= 3; i++) fill(g, bar, Math.min(w - 6, (w * i) / 3 - (i ? 3 : 0)), 0, 6, h);
  for (let i = 0; i <= 5; i++) fill(g, bar, 0, Math.min(h - 5, (h * i) / 5 - (i ? 2.5 : 0)), w, 5);
};

/** The doors under the band: glass from the floor up, a door every other pane, the bright lobby behind them. */
const doors = (metres: number, tall: number): Paint => (g, w, h, dark) => {
  const m = w / metres;
  const deep = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of dark ? [[0, '#fff1d0'], [0.62, '#efc27e'], [1, '#9b6f3e']] as const : [[0, '#8fa3b1'], [0.45, '#4b565f'], [1, '#262b30']] as const) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  // inside: a long desk, screens over it, people in line
  fill(g, dark ? '#6e4d2b' : '#39424a', w * 0.12, h - 1.15 * m, w * 0.76, 1.15 * m);
  for (let x = 0.16; x < 0.84; x += 0.115) fill(g, dark ? '#bfe4ff' : '#7f97a8', w * x, h - 2.9 * m, w * 0.085, 0.9 * m);
  g.fillStyle = dark ? 'rgba(60,38,20,0.85)' : 'rgba(18,22,26,0.8)';
  for (let i = 0; i < 13; i++) {
    const x = w * (0.05 + i * 0.073);
    g.beginPath();
    g.arc(x, h - (1.62 + (i % 3) * 0.06) * m, 0.12 * m, 0, 7);
    g.fill();
    g.fillRect(x - 0.21 * m, h - 1.5 * m, 0.42 * m, 1.5 * m);
  }
  const n = Math.round(metres / 1.05);
  const bar = dark ? '#2f261c' : '#1b1e22';
  for (let i = 0; i <= n; i++) fill(g, bar, Math.min(w - 4, (w * i) / n - (i ? 2 : 0)), 0, 4, h);
  fill(g, bar, 0, h - 2.5 * m, w, 0.12 * m);
  fill(g, bar, 0, 0, w, 5);
  fill(g, bar, 0, h - 0.2 * m, w, 0.2 * m);
  for (let i = 0; i < n; i++) if (Math.floor(i / 2) % 3 !== 2) fill(g, dark ? '#fff3d8' : '#d7dce0', (w * (i + (i % 2 ? 0.12 : 0.82))) / n, h - 1.45 * m, 0.06 * m, 0.75 * m);
};

/** The laurel wreath, its foot at the bottom: two branches of leaves in pairs. */
function wreath(g: Ctx, cx: number, cy: number, r: number, color: string, edge?: string): void {
  g.lineWidth = r * 0.045;
  for (const s of [-1, 1]) {
    g.strokeStyle = color;
    g.beginPath();
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI / 2 - s * (0.12 + (i / 20) * 2.45);
      const p = [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
      if (i) g.lineTo(...p);
      else g.moveTo(...p);
    }
    g.stroke();
    for (let i = 0; i < 9; i++) for (const o of [-1, 1]) {
      const a = Math.PI / 2 - s * (0.3 + i * 0.27);
      const [x, y] = [cx + Math.cos(a) * r * (1 + o * 0.15), cy + Math.sin(a) * r * (1 + o * 0.15)];
      g.save();
      g.translate(x, y);
      g.rotate(a - s * (Math.PI / 2 - o * 0.55));
      g.beginPath();
      const [l, t] = [r * (0.25 - i * 0.008), r * 0.075];
      g.moveTo(-l * 0.75, 0);
      g.quadraticCurveTo(0, -t * 1.9, l * 0.85, 0);
      g.quadraticCurveTo(0, t * 1.9, -l * 0.75, 0);
      g.fillStyle = color;
      g.fill();
      if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = r * 0.014;
        g.stroke();
      }
      g.restore();
    }
  }
}
/** The white panel with the wreath, washed blue and pink after dark; the letters under it are real ones. */
const crest: Paint = (g, w, h, dark) => {
  if (dark) {
    const sky = g.createLinearGradient(0, h, w, 0);
    for (const [t, c] of [[0, '#1f93b0'], [0.45, '#3f63bd'], [0.8, '#7f48ad'], [1, '#a84c92']] as const) sky.addColorStop(t, c);
    g.fillStyle = sky;
  } else g.fillStyle = '#eceae4';
  g.fillRect(0, 0, w, h);
  for (const y of [0.33, 0.66]) fill(g, 'rgba(60,60,64,0.22)', 0, h * y, w, 2);
  fill(g, 'rgba(60,60,64,0.22)', w / 2, 0, 2, h);
  wreath(g, w / 2, h * 0.34, w * 0.255, dark ? '#10263a' : '#8d949c', dark ? '#d8f6ff' : '#6e757d');
};
/** A bare white panel that takes the colour of the lamps at its foot. */
const washed = (low: string, high: string): Paint => (g, w, h, dark) => {
  if (dark) {
    const up = g.createLinearGradient(0, h, 0, 0);
    up.addColorStop(0, low);
    up.addColorStop(1, high);
    g.fillStyle = up;
  } else g.fillStyle = '#e7e4dd';
  g.fillRect(0, 0, w, h);
  for (let i = 1; i < 4; i++) fill(g, 'rgba(60,60,64,0.2)', 0, (h * i) / 4, w, 2);
  for (let i = 1; i < 3; i++) fill(g, 'rgba(60,60,64,0.2)', (w * i) / 3, 0, 2, h);
};
/** A lit sign of the plaza: the name turned on its side, the wreath over it. */
const lantern: Paint = (g, w, h, dark) => {
  const back = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of dark ? [[0, '#ffc45e'], [0.5, '#ffdd96'], [1, '#f7a63a']] as const : [[0, '#efe6d2'], [0.5, '#f6f0e2'], [1, '#e8dcc2']] as const) back.addColorStop(t, c);
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  const ink = dark ? '#5a3208' : '#7b6a4c';
  g.strokeStyle = ink;
  g.lineWidth = w * 0.025;
  g.strokeRect(w * 0.07, w * 0.07, w * 0.86, h - w * 0.14);
  wreath(g, w / 2, w * 0.42, w * 0.21, ink);
  g.save();
  g.translate(w / 2, h * 0.6);
  g.rotate(-Math.PI / 2);
  type(g, 'CAESARS', 0, -w * 0.19, h * 0.62, w * 0.3, { font: LETTER, color: ink });
  type(g, 'FORUM', 0, w * 0.19, h * 0.62, w * 0.3, { font: LETTER, color: ink });
  g.restore();
};
const dock: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#3a3c40' : '#a9aeb3', 0, 0, w, h);
  for (let i = 0; i < 14; i++) fill(g, 'rgba(30,32,36,0.4)', 0, (h * i) / 14, w, 2);
  fill(g, '#1b1c1e', 0, h * 0.9, w, h * 0.1);
  for (const x of [0, 0.93]) fill(g, '#e5b52a', w * x, h * 0.55, w * 0.07, h * 0.45);
};
const menu: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#2a1c12' : '#3a281a', 0, 0, w, h);
  type(g, 'COFFEE', w / 2, h * 0.3, w * 0.86, h * 0.36, { font: LETTER, color: '#ffe2ae' });
  type(g, 'BADGE NOT REQUIRED', w / 2, h * 0.72, w * 0.86, h * 0.16, { font: 'bold 100px Arial, sans-serif', color: '#e9c98f' });
};

// ---- the building

/** An upright block faced on three sides with the banded metal, standing out from the wall. */
function pylon(b: DistrictBuilder, k: Kit, F: Frame, c: Cell, u0: number, u1: number, v0: number, v1: number, top: number): void {
  const put = (a: readonly [number, number], d: readonly [number, number]): void => k.art.quad(c, F.p(a[0], top, a[1]), F.p(d[0], top, d[1]), F.p(d[0], 0, d[1]), F.p(a[0], 0, a[1]));
  put([u0, v1], [u1, v1]);
  put([u1, v1], [u1, v0]);
  put([u0, v0], [u0, v1]);
  put([u1, v0], [u0, v0]);
  box(k.plain, F, u0 - 0.12, u1 + 0.12, top, top + 0.28, v0 - 0.12, v1 + 0.12, SILVER);
  solid(b, F, u0, u1, v0, v1, 0, top);
}
/** The dark band over the doors, with lamps in its underside. */
function band(k: Kit, F: Frame, u0: number, u1: number, out: number): void {
  const { y0, y1 } = S.BAND;
  box(k.metal, F, u0, u1, y0, y1, 0, out, SLATE);
  for (let u = u0 + 1; u < u1 - 0.5; u += 1.65) sheetOf(k.lamp, F, [u - 0.28, y0 - 0.01, out * 0.36], [u + 0.28, y0 - 0.01, out * 0.36], [u + 0.28, y0 - 0.01, out * 0.72], [u - 0.28, y0 - 0.01, out * 0.72], 0xfff0cc);
}

function* walls(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const q = panels(b);
  const H = S.TOP.wall;
  const tall = k.art.cell(100, 460, bands(H + 1.6));
  for (let i = 0; i < S.RING.length; i++) {
    const [F, len] = side(i);
    wall(q, F, 0, 0, len, 0, 0, H - 0.9, WHITE);
    // the foot, a line of shadow, and the cap
    box(k.plain, F, 0, len, 0, 0.7, 0, 0.1, SLATE);
    box(k.metal, F, -0.05, len + 0.05, H - 0.9, H, -0.4, 0.16, SILVER);
    box(k.plain, F, 0, len, H - 1.45, H - 1.3, 0, 0.06, shade(WHITE, 0.7));
    yield 'forum wall';
  }
  // Koval Lane's side and LINQ Lane's side have the same pylons, with high windows between them, and the name for whoever drives by
  const name = (F: Frame, u: number, y: number, wide: number): void => {
    raised(k, F, words('CAESARS FORUM', CUT, wide, wide * 0.1), u, y, 0.04, 0.14, 0xffe9c4, shade(SLATE, 0.8));
  };
  const pane = k.art.cell(112, 168, grid);
  const [EAST_WALL, WEST_WALL] = [side(7), side(19)];
  for (const [[F, len], step] of [[EAST_WALL, 33], [WEST_WALL, 24]] as const) {
    const n = Math.max(1, Math.round(len / step));
    for (let j = 0; j <= n; j++) {
      const u = Math.min(len - 2, Math.max(2, (len * j) / n));
      pylon(b, k, F, tall, u - 1.7, u + 1.7, 0, 0.9, H + 1.6);
      if (j === n) continue;
      // (the last stretch of the west wall is the corner's glass: `front`)
      for (let t = u + 7; t < Math.min(F === WEST_WALL[0] ? len - 24 : len - 2, (len * (j + 1)) / n) - 5; t += 7.2) hangCell(k.art, pane, F, t, 2.2, 4.4, 6.6, 0.03);
    }
    yield 'forum side';
  }
  name(EAST_WALL[0], EAST_WALL[1] * 0.92, 10.4, 11);
  name(side(8)[0], side(8)[1] * 0.52, 9.6, 30);
  // the back: the doors where the trucks unload
  const door = k.art.cell(150, 170, dock);
  for (const i of [0, 26]) {
    const [F, len] = side(i);
    for (let u = 6; u < len - 5; u += 8.4) {
      hangCell(k.art, door, F, u, 1.1, 3.4, 3.9, 0.05);
      box(k.plain, F, u - 2, u + 2, 0.6, 1.1, 0, 0.3, 0x2a2b2d);
    }
    box(k.metal, F, 3, len - 3, 5.4, 5.7, 0, 2.6, SLATE);
  }
  yield 'forum docks';
}

function* front(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { y0, y1 } = S.BAND;
  const { west, east } = S.TOP;
  // ---- the west doors: the glass that wraps the corner, the wreath, two towers
  const W = south(-362.5); // (clear of the wall, which is a hand off straight)
  const w = S.WEST;
  const high = k.art.cell(120, 560, bands(20.6));
  pylon(b, k, W, high, E(w.corner[0]), E(w.corner[1]), 0, 1.6, west + 1);
  pylon(b, k, W, high, E(w.tower[0]), E(w.tower[1]), 0, 2.6, west + 2.4);
  pylon(b, k, W, high, E(w.second[0]), E(w.second[1]), 0, 1.6, west - 1.6);
  const glassTall = west - 0.8 - y1;
  const [gu0, gu1] = [E(w.glass[0]), E(w.glass[1])];
  hangCell(k.art, k.art.cell(520, 330, louvres(gu1 - gu0, glassTall, true)), W, (gu0 + gu1) / 2, y1, gu1 - gu0, glassTall, 0.9);
  sheetOf(k.metal, W, [gu0, west - 0.8, 0.9], [gu1, west - 0.8, 0.9], [gu1, west - 0.8, 0], [gu0, west - 0.8, 0], SLATE);
  box(k.metal, W, gu0, gu1, west - 0.8, west, 0, 1.1, SILVER);
  const [cu0, cu1] = [E(w.wreath[0]), E(w.wreath[1])];
  const mid = (cu0 + cu1) / 2;
  box(k.plain, W, cu0, cu1, y1, west + 0.5, 0, 1.3, WHITE);
  hangCell(k.art, k.art.cell(500, 430, crest), W, mid, y1 + 0.05, cu1 - cu0 - 0.1, west + 0.4 - y1, 1.33);
  raised(k, W, words('CAESARS', CUT, cu1 - cu0 - 3.4, 1.9), mid, y1 + 3.6, 1.34, 0.14, 0x59616a, shade(SLATE, 0.7), k.plain);
  raised(k, W, words('FORUM', CUT, cu1 - cu0 - 4.6, 1.9), mid, y1 + 1.4, 1.34, 0.14, 0x59616a, shade(SLATE, 0.7), k.plain);
  band(k, W, gu0 - 0.2, cu1, 3);
  const way = k.art.cell(500, 170, doors(16, y0));
  for (const u of [E(441.4), E(457.6)]) hangCell(k.art, way, W, u, 0, 16.1, y0, 0.05);
  yield 'forum west doors';
  const [pu0, pu1] = [E(w.panel[0]), E(w.panel[1])];
  box(k.plain, W, pu0, pu1, 0, west - 2.6, 0, 0.7, WHITE);
  hangCell(k.art, k.art.cell(300, 300, washed('#ff6fd0', '#7a3fd0')), W, (pu0 + pu1) / 2, 0.7, pu1 - pu0 - 0.1, west - 3.4, 0.73);
  // the glass goes round the corner, over LINQ Lane
  const [L, long] = side(19);
  const lv = long - 24.4;
  hangCell(k.art, k.art.cell(400, 330, louvres(20, glassTall, true)), L, lv + 13.4, y1, 20, glassTall, 0.4);
  box(k.metal, L, lv + 3.2, lv + 23.6, west - 0.8, west, 0, 0.6, SILVER);
  box(k.metal, L, lv + 3.2, lv + 23.6, y0, y1, 0, 0.8, SLATE);
  yield 'forum corner';

  // ---- the long wall: pylons and high windows
  const pane = k.art.cell(112, 168, grid);
  const tall = k.art.cell(100, 460, bands(S.TOP.wall + 1.6));
  const M = south(-356.7);
  for (const x of S.PYLONS) pylon(b, k, M, tall, E(x) - 1.8, E(x) + 1.8, 0, 1.2, S.TOP.wall + 1.6);
  for (const x of S.WINDOWS) hangCell(k.art, pane, x < 512 ? south(-362.7) : M, E(x), 1.5, 4.6, 6.9, 0.05);
  // ---- the east doors: a box of black glass over the drive, between two towers
  const e = S.EAST;
  pylon(b, k, M, high, E(e.corner[0]), E(e.corner[1]), 0, 3.4, east + 1);
  pylon(b, k, south(-359.8), high, E(e.tower[0]), E(e.tower[1]), 0, 13.6, east + 3.4);
  const [eu0, eu1] = [E(e.glass[0]), E(e.glass[1])];
  const et = east - 0.8 - y1;
  hangCell(k.art, k.art.cell(600, 210, louvres(eu1 - eu0, et, false)), M, (eu0 + eu1) / 2, y1, eu1 - eu0, et, 3);
  box(k.metal, M, eu0, eu1, east - 0.8, east, 0, 3.2, SILVER);
  box(k.plain, M, eu1 - 0.3, eu1, y1, east - 0.8, 0, 3, 0x22262b);
  band(k, M, eu0, eu1, 3.2);
  for (const u of [E(653), E(669)]) hangCell(k.art, way, M, u, 0, 15.8, y0, 0.05);
  yield 'forum east doors';
  // the desks inside the doors, reached from the mat before them
  const desk = (F: Frame, u: number, v: number): void => {
    sheetOf(k.plain, F, [u - 6, FLOOR_Y + 0.012, v + 1.5], [u + 6, FLOOR_Y + 0.012, v + 1.5], [u + 6, FLOOR_Y + 0.012, 0.2], [u - 6, FLOOR_Y + 0.012, 0.2], 0x3a3d42);
    const [x, z] = F.g(u, v);
    b.shopSpots.push({ kind: 'store', position: b.toWorld(x, 0, z), radius: 3, label: 'Caesars Forum', hint: 'the registration desk', catalog: 'forum-desk' });
    b.light(0xffe2b0, 26, 20, ...F.p(u, 4.2, 3.4), 0.05);
  };
  desk(W, E(449.6), 1.7);
  desk(M, E(661), 1.7);
  yield 'forum desks';
}

function* above(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const q = panels(b);
  const H = S.TOP.wall;
  const ring = S.RING.map(([x, z]): Pt => [x - O.x, z - O.z]);
  const c = collector();
  const white = deck(b, 0xd9d6ce);
  c.put(roof(ring, H - 0.5), white);
  solidRing(b, ring, 0, H);
  for (const { x0, x1, z0, z1, top } of S.BLOCKS) {
    const o: P2[] = [[x0 - O.x, z0 - O.z], [x1 - O.x, z0 - O.z], [x1 - O.x, z1 - O.z], [x0 - O.x, z1 - O.z]];
    c.put(roof(o as unknown as Pt[], top - 0.4), white);
    solidRing(b, o, H - 0.6, top);
    for (let i = 0; i < 4; i++) {
      const [a, d] = [o[(i + 1) % 4], o[i]];
      const l = Math.hypot(d[0] - a[0], d[1] - a[1]);
      const F = new Frame(a[0], a[1], Math.atan2(-(d[1] - a[1]), d[0] - a[0]));
      wall(q, F, 0, 0, l, 0, H - 0.6, top - 0.7, WHITE);
      box(k.metal, F, -0.05, l + 0.05, top - 0.7, top, -0.35, 0.12, SILVER);
    }
    yield 'forum block';
  }
  c.done(b);
  // the machines that cool ten thousand people
  for (const [x, z] of [[452, -404], [452, -424], [452, -444], [596, -404], [597, -436], [597, -466], [735, -404], [735, -440], [735, -476], [690, -506], [716, -506], [690, -528], [716, -528], [560, -378], [532, -378], [700, -372], [724, -372]]) {
    const F = new Frame(x - O.x, z - O.z, 0);
    box(k.plain, F, -3, 3, H - 0.5, H + 1.7, -1.6, 1.6, 0xb6b9ba);
    for (const u of [-1.5, 1.5]) k.metal.post(x - O.x + u, z - O.z, 0.9, H + 1.7, H + 2, 0x5c6166, 14);
  }
  yield 'forum roof';
}

// ---- the plaza

function* plaza(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  plazaFloors(b, [S.PLAZA], { base: '#b3a897', joint: '#8d8273', along: [1, 0], slabs: 4, metres: 6, pattern: 'band' }, FLOOR_Y);
  yield 'forum paving';
  const sign = k.art.cell(230, 460, lantern);
  for (const [x, z] of S.LANTERNS) {
    const F = new Frame(x - O.x, z - O.z, 0);
    box(k.plain, F, -1.7, 1.7, 0, 0.35, -1.1, 1.1, STONE);
    for (const u of [-1.4, 1.4]) for (const v of [-0.55, 0.55]) {
      box(k.metal, F, u - 0.09, u + 0.09, 0.35, 8.2, v - 0.09, v + 0.09, 0x4a4138);
    }
    for (const y of [2.5, 7.8]) for (const v of [-0.55, 0.55]) box(k.metal, F, -1.9, 1.9, y, y + 0.16, v - 0.06, v + 0.06, 0x4a4138);
    for (const u of [-1.4, 1.4]) for (const y of [2.5, 7.8]) box(k.metal, F, u - 0.06, u + 0.06, y, y + 0.16, -0.75, 0.75, 0x4a4138);
    box(k.plain, F, -1.2, 1.2, 2.8, 7.6, -0.4, 0.4, 0x6a5b45);
    hangCell(k.art, sign, F, 0, 2.85, 2.3, 4.7, 0.42);
    hangCell(k.art, sign, F.at(0, 0, Math.PI), 0, 2.85, 2.3, 4.7, 0.42);
    solid(b, F, -1.7, 1.7, -1.1, 1.1, 0, 7.8, false);
    if (z === S.LANTERNS[0][1]) b.light(0xffc27a, 18, 17, ...F.p(0, 3.4, 2.6), 0);
    yield 'forum lantern';
  }
  const green: number[] = [];
  const h = S.BED;
  for (const [i, [x, z]] of S.PALMS.entries()) {
    const F = new Frame(x - O.x, z - O.z, 0);
    for (const [u0, u1, v0, v1] of [[-h, h, h - 0.18, h], [-h, h, -h, -h + 0.18], [-h, -h + 0.18, -h + 0.18, h - 0.18], [h - 0.18, h, -h + 0.18, h - 0.18]]) box(k.plain, F, u0, u1, 0, 0.44, v0, v1, STONE);
    sheetOf(k.plain, F, [-h, 0.36, h], [h, 0.36, h], [h, 0.36, -h], [-h, 0.36, -h], 0x7c5a40);
    solid(b, F, -h, h, -h, h, 0, 0.44, false);
    green.push(DATE, x, z, 8.2 + ((i * 5) % 6) * 0.3);
    for (const [j, [u, v]] of [[-0.85, -0.8], [0.8, -0.85], [0.85, 0.8], [-0.8, 0.85]].entries()) green.push(SHRUB, x + u, z + v, 0.46 + ((i + j) % 3) * 0.06);
  }
  yield 'forum beds';
  yield* plant(b, green, O);
  const WOOD = 0x8a6240;
  for (const [x, z] of S.BENCHES) {
    const F = new Frame(x - O.x, z - O.z, 0);
    for (const v of [0.02, 0.17, 0.32]) box(k.plain, F, -1.1, 1.1, 0.43, 0.47, v - 0.2, v - 0.08, WOOD);
    for (const u of [-0.9, 0.9]) box(k.metal, F, u - 0.05, u + 0.05, 0, 0.43, -0.18, 0.22, SLATE);
    for (const u of [-0.55, 0.55]) b.seat({ kind: 'bench', x: x - O.x + u, y: 0, z: z - O.z, h: 0.47, yaw: 0 });
    solid(b, F, -1.1, 1.1, -0.2, 0.24, 0, 0.46, false);
  }
  for (const [x, z] of S.LAMPS) {
    k.metal.post(x - O.x, z - O.z, 0.09, 0, 0.92, SLATE, 10);
    k.lamp.post(x - O.x, z - O.z, 0.1, 0.92, 1.08, 0xffedc8, 10);
    b.collider(x - O.x - 0.1, x - O.x + 0.1, z - O.z - 0.1, z - O.z + 0.1, 0, 1.08, true);
  }
  yield 'forum benches';
  // the coffee cart with its umbrella
  const C = new Frame(S.CART[0] - O.x, S.CART[1] - O.z, -Math.PI / 2);
  box(k.plain, C, -1.3, 1.3, 0.25, 1.05, -0.5, 0.4, 0x6b4630);
  box(k.plain, C, -1.45, 1.45, 1.05, 1.12, -0.6, 0.55, 0xd9cfc0);
  hangCell(k.art, k.art.cell(260, 90, menu), C, 0, 0.34, 2.3, 0.66, 0.42);
  for (const u of [-0.8, 0.8]) k.metal.post(...C.g(u, -0.05), 0.3, 0.02, 0.3, 0x2a2a2c, 14);
  box(k.metal, C, -1, -0.35, 1.12, 1.62, -0.45, 0.1, 0xbfc4c8);
  for (const u of [0.1, 0.35, 0.6, 0.85]) k.plain.post(...C.g(u, 0.2), 0.05, 1.12, 1.27, 0xf2efe8, 10);
  k.metal.post(...C.g(0, -0.62), 0.035, 0, 2.65, 0x9da3a8, 8);
  const rim = Array.from({ length: 8 }, (_, i): P2 => [Math.cos((i * Math.PI) / 4) * 1.75, Math.sin((i * Math.PI) / 4) * 1.75 - 0.62]);
  for (let i = 0; i < 8; i++) {
    const [p, r] = [rim[i], rim[(i + 1) % 8]];
    const tone = i % 2 ? 0xf0ebe0 : 0x7d2f3a;
    k.plain.tri(C.p(0, 2.95, -0.62), C.p(p[0], 2.35, p[1]), C.p(r[0], 2.35, r[1]), tone);
    k.plain.tri(C.p(0, 2.95, -0.62), C.p(r[0], 2.35, r[1]), C.p(p[0], 2.35, p[1]), shade(tone, 0.75));
  }
  solid(b, C, -1.45, 1.45, -0.6, 0.55, 0, 1.12, false);
  const [cx, cz] = C.g(0, 1.5);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(cx, 0, cz), radius: 2.2, label: 'Plaza Coffee Cart', hint: 'a coffee before the next session', catalog: 'forum-cart' });
  const [sx, sz] = C.g(0.2, -1.15);
  const seller = b.toWorld(sx, 0, sz);
  b.crowd.tourists.push({ pts: [[seller.x, seller.z], [seller.x - 0.05, seller.z]], prop: 'none', y: FLOOR_Y });
  // people with badges, between the doors, the beds and the crossing
  const ways: readonly (readonly P2[])[] = [
    [[444, -352], [470, -350], [508, -350], [530, -344.5]], [[530, -328], [508, -329], [480, -327], [447, -326]], [[452, -356], [455, -341], [469, -340], [469, -324], [452, -323]],
    [[492, -298], [519, -300], [540.5, -316], [541, -337]], [[549, -346], [580, -345.4], [607, -345.4], [640, -346], [660, -350]], [[664, -351], [634, -345], [594, -345], [566, -345]], [[505, -300], [507, -318], [496, -341], [476, -352]],
  ];
  const carry = ['bag', 'none', 'camera', 'bag', 'none', 'yard-drink', 'bag'] as const;
  for (const [i, pts] of ways.entries()) b.crowd.tourists.push({ pts: pts.map(([x, z]): [number, number] => [x, z]), prop: carry[i], y: FLOOR_Y });
  yield 'forum people';
  clad(b, panels(b), 'panels', 0xffe0b8, 0.2);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 700,
    paving: null,
    estimate: { vertices: 40000, geometryMB: 3, canvasMB: 16 },
    pieces: [walls, front, above, plaza],
  });
}
