// Inside the Bonanza Gift Shop: the long hall behind the doors and the one round the corner, shelf after shelf. T-shirts on hangers up to the ceiling, western
// hats, four thousand shot glasses, jewellery under glass, dice and cards. World metres in realMap/bonanzaFacts.ts; raised with the shop (heroBonanza.district.ts).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { BACK, DOOR, HALL, OUTLINE, PASSAGE, TO_BACK, WALLS } from '../realMap/bonanzaFacts.ts';
import { SLAB_FONT } from './boneyardKit.ts';
import { Frame, box, hangCell, local, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { paint } from './heroLinqKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { picture } from './heroParisKit.ts';
import { HEAVY, Sheet, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { clip } from './sixtyThreePlan.ts';
import type { P } from './sixtyThreePlan.ts';
import { standers } from './standers.ts';

const O = { x: 1350, z: -3255 } as const;
const Y = 0.05;
const TONES = ['#d8202a', '#f2c230', '#2a66cc', '#1e8c5a', '#ff7ab8', '#f4f0e6', '#1a1a1a', '#e87a1a', '#7a2cff', '#24a8b8'];

/** What is solid of the building with its two halls taken out: `ring` between y0 and y1. */
function hollow(b: DistrictBuilder, ring: readonly P[], y0: number, y1: number, open: boolean): void {
  const [A, B] = [HALL, BACK];
  const band = (z0: number, z1: number): P[] => clip(clip(ring, 1, 1, z0), 1, -1, z1);
  const parts: P[][] = [clip(ring, 1, -1, B.z0), clip(band(B.z0, B.z1), 0, -1, B.x0), clip(band(B.z0, B.z1), 0, 1, B.x1), clip(band(B.z1, A.z0), 0, -1, TO_BACK.x0), clip(band(B.z1, A.z0), 0, 1, TO_BACK.x1), clip(band(A.z0, A.z1), 0, -1, A.x0), clip(ring, 1, 1, A.z1)];
  const east = clip(band(A.z0, A.z1), 0, 1, A.x1);
  if (open) parts.push(clip(east, 1, -1, PASSAGE.z0), clip(east, 1, 1, PASSAGE.z1));
  else parts.push(east);
  for (const p of parts) if (p.length > 2) footprintColliders(b, local(p, O) as P2[], y0, y1);
}
/** The walls Lou meets outside and inside, floor by floor. */
export function bonanzaSolids(b: DistrictBuilder, under: number, roof: number): void {
  hollow(b, WALLS, 0, PASSAGE.h, true);
  hollow(b, WALLS, PASSAGE.h, under, false);
  hollow(b, OUTLINE, under, HALL.h, false);
  footprintColliders(b, local(OUTLINE, O) as P2[], HALL.h, roof);
}

export function* bonanzaInside(b: DistrictBuilder, k: Kit): Generator<string> {
  const [A, B] = [HALL, BACK];
  const f = new Faces();
  const art = new Sheet(b, 1024, false);
  const top = A.h - 0.04;
  // the floor: speckled tile, two tones; the ceiling: white boards with long lamps
  const tile = new Faces();
  const at = (x: number, z: number): P2 => [x - O.x, z - O.z];
  const rect = (r: { x0: number; x1: number; z0: number; z1: number }): P2[] => [at(r.x0, r.z0), at(r.x1, r.z0), at(r.x1, r.z1), at(r.x0, r.z1)];
  const way = { x0: TO_BACK.x0, x1: TO_BACK.x1, z0: B.z1, z1: A.z0 };
  const slant = (z: number): number => DOOR.x - ((z - DOOR.z) * DOOR.out[1]) / DOOR.out[0];
  const porch: P2[] = [at(A.x1, PASSAGE.z0), at(slant(PASSAGE.z0) + 0.02, PASSAGE.z0), at(slant(PASSAGE.z1) + 0.02, PASSAGE.z1), at(A.x1, PASSAGE.z1)];
  for (const r of [rect(A), rect(B), rect(way), porch]) tile.flat(r, Y, true, 0xffffff, 2.4);
  tile.mesh(b, paint(b, { roughness: 0.4, map: picture(b, 256, 256, (g) => {
    for (const [x, y, c] of [[0, 0, '#e8e2d6'], [128, 128, '#e8e2d6'], [128, 0, '#d2cabb'], [0, 128, '#d2cabb']] as const) fill(g, c, x, y, 128, 128);
    for (let i = 0; i < 900; i++) fill(g, ['rgba(120,100,80,0.18)', 'rgba(255,255,255,0.35)'][i % 2], (i * 97) % 256, (i * 57) % 256, 2, 2);
    for (const q of [0, 128]) { fill(g, '#b3aa9a', q, 0, 1.5, 256); fill(g, '#b3aa9a', 0, q, 256, 1.5); }
  }) }, 0.32, 0.4, 1), false);
  for (const r of [rect(A), rect(B), rect(way)]) f.flat(r, top, false, 0xf0ece2);
  f.flat(porch, PASSAGE.h, false, 0xe4dccb);
  const lamps = (r: { x0: number; x1: number; z0: number; z1: number }): void => {
    for (let x = r.x0 + 1.9; x < r.x1 - 1; x += 3.4) for (let z = r.z0 + 1.6; z < r.z1 - 1; z += 3) k.glow.box(x - O.x, top - 0.09, z - O.z, 0.34, 0.06, 1.9, 0, 0xfdf8ea);
  };
  lamps(A);
  lamps(B);
  yield 'bonanza floor';

  // walls, each seen from inside: from where it begins on the reader's right to its end on the left
  const wall = (x0: number, z0: number, x1: number, z1: number, y0 = Y, y1 = top, c = 0xefe6d2): Frame => {
    const [p, q] = [at(x0, z0), at(x1, z1)];
    f.wall([p, q], y0, y1, { c });
    return new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0])));
  };
  const west = wall(A.x0, A.z0, A.x0, A.z1);
  const south = wall(A.x0, A.z1, A.x1, A.z1);
  const east1 = wall(A.x1, A.z1, A.x1, PASSAGE.z1);
  const east2 = wall(A.x1, PASSAGE.z0, A.x1, A.z0);
  wall(A.x1, PASSAGE.z1, A.x1, PASSAGE.z0, PASSAGE.h, top);
  wall(slant(PASSAGE.z0), PASSAGE.z0, A.x1, PASSAGE.z0, Y, PASSAGE.h, 0xc8141e);
  wall(A.x1, PASSAGE.z1, slant(PASSAGE.z1), PASSAGE.z1, Y, PASSAGE.h, 0xc8141e);
  wall(A.x1, A.z0, TO_BACK.x1, A.z0);
  wall(TO_BACK.x0, A.z0, A.x0, A.z0);
  wall(TO_BACK.x1, A.z0, TO_BACK.x1, B.z1);
  wall(TO_BACK.x0, B.z1, TO_BACK.x0, A.z0);
  const jewels = wall(TO_BACK.x1, B.z1, B.x1, B.z1);
  wall(B.x0, B.z1, TO_BACK.x0, B.z1);
  const backWest = wall(B.x0, B.z0, B.x0, B.z1);
  const north = wall(B.x1, B.z0, B.x0, B.z0);
  const games = wall(B.x1, B.z1, B.x1, B.z0);

  // what hangs on them
  const shirts: Paint = (g, w, h) => {
    fill(g, '#efe9dc', 0, 0, w, h);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) {
      const [x, y, c] = [(i + 0.08) * (w / 8), (r + 0.06) * (h / 3), TONES[(i * 3 + r * 5) % 10]];
      const [sw, sh] = [w / 9.6, h / 3.5];
      g.fillStyle = c;
      g.beginPath();
      for (const [u, v] of [[0.28, 0], [0.42, 0.07], [0.58, 0.07], [0.72, 0], [1, 0.2], [0.88, 0.42], [0.77, 0.35], [0.77, 1], [0.23, 1], [0.23, 0.35], [0.12, 0.42], [0, 0.2]] as const) g.lineTo(x + u * sw, y + v * sh);
      g.fill();
      const ink = c === '#f4f0e6' || c === '#f2c230' ? '#1a1a1a' : '#ffffff';
      const n = (i * 5 + r) % 5;
      if (n === 0) disc(g, '#f2c230', x + sw * 0.5, y + sh * 0.46, sw * 0.17);
      if (n === 1) { fill(g, ink, x + sw * 0.32, y + sh * 0.4, sw * 0.36, sh * 0.1); fill(g, ink, x + sw * 0.38, y + sh * 0.56, sw * 0.24, sh * 0.05); }
      else type(g, ['LAS', '', 'LUCKY 7', 'I ♥ LV', 'VEGAS'][n], x + sw * 0.5, y + sh * 0.44, sw * 0.46, sh * 0.13, { font: HEAVY, color: ink });
      if (n === 0 || n === 4) type(g, n ? 'BABY' : 'VEGAS', x + sw * 0.5, y + sh * 0.62, sw * 0.44, sh * 0.12, { font: HEAVY, color: ink });
      fill(g, '#8a8a8a', x + sw * 0.46, y - 4, sw * 0.08, 5);
    }
  };
  const hats: Paint = (g, w, h) => {
    fill(g, '#6a4426', 0, 0, w, h);
    for (let i = 0; i < 9; i++) fill(g, 'rgba(0,0,0,0.18)', 0, (i * h) / 9, w, 2);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) {
      const [x, y, c] = [(i + 0.5) * (w / 7), (r + 0.62) * (h / 3), ['#d8b880', '#1c1a18', '#f2ead8', '#8a5a34', '#a8201c', '#ffc2de'][(i * 2 + r) % 6]];
      const u = w / 17;
      g.fillStyle = c;
      g.beginPath(); g.ellipse(x, y, u, u * 0.27, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(x - u * 0.55, y); g.quadraticCurveTo(x - u * 0.5, y - u * 0.95, x - u * 0.2, y - u * 0.9); g.quadraticCurveTo(x, y - u * 0.7, x + u * 0.2, y - u * 0.9); g.quadraticCurveTo(x + u * 0.5, y - u * 0.95, x + u * 0.55, y); g.fill();
      fill(g, c === '#1c1a18' ? '#c8a040' : '#3a2414', x - u * 0.55, y - u * 0.2, u * 1.1, u * 0.12);
      fill(g, '#c9a06a', x - w / 15, y + u * 0.32, w / 7.5, 5);
    }
  };
  const shelves = (n: number): Paint => (g, w, h) => {
    fill(g, '#c9b99c', 0, 0, w, h);
    for (let r = 0; r < 4; r++) {
      const y = ((r + 1) * h) / 4 - 7;
      const c = (i: number): string => TONES[(i * (3 + r) + n * 2 + r) % 10];
      for (let i = 0; i < 26; i++) {
        const [x, u] = [(i + 0.12) * (w / 26), w / 34];
        const tall = (h / 4) * (0.45 + ((i * 5 + r * 3 + n) % 4) * 0.09);
        const what = (r + n + Math.floor(i / 7)) % 4;
        if (what === 0) { fill(g, c(i), x, y - tall, u, tall); fill(g, 'rgba(255,255,255,0.55)', x + 2, y - tall * 0.7, u - 4, tall * 0.26); } // mugs
        if (what === 1) { fill(g, 'rgba(255,255,255,0.75)', x + u * 0.1, y - tall * 0.6, u * 0.8, tall * 0.6); fill(g, c(i), x + u * 0.1, y - tall * 0.42, u * 0.8, tall * 0.14); } // shot glasses
        if (what === 2) { disc(g, 'rgba(200,232,248,0.9)', x + u * 0.5, y - tall * 0.56, u * 0.5); fill(g, c(i), x, y - tall * 0.2, u, tall * 0.2); disc(g, c(i + 1), x + u * 0.5, y - tall * 0.42, u * 0.2); } // snow globes
        if (what === 3) { fill(g, c(i), x, y - tall * 0.9, u, tall * 0.9); disc(g, c(i + 4), x + u * 0.5, y - tall * 0.98, u * 0.42); } // plush things
      }
      fill(g, '#8a7450', 0, y, w, 7);
      fill(g, '#ffe34a', ((r * 3 + n) % 5) * w * 0.17 + 14, y, 52, 7);
    }
  };
  const [tees, hat, goods0, goods1] = [art.cell(700, 380, shirts), art.cell(560, 320, hats), art.cell(620, 210, shelves(0)), art.cell(620, 210, shelves(3))];
  const magnets = art.cell(480, 320, (g, w, h) => {
    fill(g, '#d8dade', 0, 0, w, h);
    for (let r = 0; r < 12; r++) for (let i = 0; i < 20; i++) { const [x, y, c] = [(i + 0.12) * (w / 20), (r + 0.14) * (h / 12), TONES[(i * 7 + r * 3) % 10]]; if ((i + r) % 3) fill(g, c, x, y, w / 27, h / 17); else disc(g, c, x + w / 54, y + h / 34, w / 56); fill(g, 'rgba(255,255,255,0.7)', x + 4, y + 7, w / 45, 3); }
  });
  const silver = art.cell(560, 130, (g, w, h) => {
    fill(g, '#2a2433', 0, 0, w, h);
    for (let i = 0; i < 60; i++) { const [x, y] = [((i * 37) % 97) * 0.0101 * w + 6, h * (0.16 + ((i * 53) % 70) / 100)]; if (i % 3) { disc(g, '#dfe4ea', x, y, 7); disc(g, i % 2 ? '#2ab8b0' : '#2a2433', x, y, 4.4); } else { g.strokeStyle = '#cfd6dc'; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 6, 12, 0.2, Math.PI - 0.2); g.stroke(); disc(g, '#28a8a4', x, y + 7, 4); } }
  });
  const dice = art.cell(480, 300, (g, w, h) => {
    fill(g, '#1c5a34', 0, 0, w, h);
    for (let i = 0; i < 18; i++) { const [x, y] = [(i % 6) * (w / 6) + 14, Math.floor(i / 6) * (h / 3) + 14]; const c = ['#c8141e', '#1a3ac8', '#1a1a1a', '#e8e2d2'][i % 4]; if (i % 3 === 0) { fill(g, c, x, y, 46, 46); for (const [u, v] of [[12, 12], [34, 34], [23, 23], [34, 12], [12, 34]] as const) disc(g, c === '#e8e2d2' ? '#1a1a1a' : '#ffffff', x + u, y + v, 4.4); } else if (i % 3 === 1) { for (let q = 0; q < 5; q++) { disc(g, c, x + 24 + q * 5, y + 46 - q * 7, 19); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.setLineDash([7, 6]); g.beginPath(); g.arc(x + 24 + q * 5, y + 46 - q * 7, 15, 0, 7); g.stroke(); g.setLineDash([]); } } else for (let q = 0; q < 3; q++) { fill(g, '#ffffff', x + q * 13, y + q * 4, 34, 48); type(g, ['A♠', 'K♥', '7♦'][q], x + q * 13 + 17, y + q * 4 + 22, 30, 24, { font: HEAVY, color: q ? '#c8141e' : '#1a1a1a' }); } }
  });
  const word = (text: string, bg: string, fg: string) => art.cell(400, 74, (g, w, h) => { fill(g, bg, 0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); type(g, text, w / 2, h * 0.53, w * 0.86, h * 0.62, { font: SLAB_FONT, color: fg }); });
  const along = (F: Frame, len: number, c: ReturnType<typeof word>, w: number, y: number, h: number, v = 0.03): void => { const n = Math.max(1, Math.round(len / w)); for (let i = 0; i < n; i++) hangCell(art, c, F, (i + 0.5) * (len / n) - len / 2, y, len / n, h, v); };
  /** Shelves along the foot of a wall, a yard deep, and solid. */
  const low = (F: Frame, len: number, c: ReturnType<typeof word>): void => { box(f, F, -len / 2, len / 2, Y, 1.5, 0, 0.5, 0xb09a72); along(F, len, c, 4.6, 0.12, 1.36, 0.52); solid(b, F, -len / 2, len / 2, 0, 0.55, 0, 1.5); };
  low(west, A.z1 - A.z0 - 0.1, goods0);
  along(west, A.z1 - A.z0, tees, 4.6, 1.6, 2.5);
  low(south, A.x1 - A.x0 - 1.2, goods1);
  along(south, A.x1 - A.x0, hat, 4.4, 1.6, 2.4);
  along(east1, PASSAGE.z1 - A.z1 > 0 ? 0 : A.z1 - PASSAGE.z1, magnets, 4, 0.9, 2.7);
  along(east2, PASSAGE.z0 - A.z0, tees, 4.6, 1.2, 2.5);
  low(north, B.x1 - B.x0 - 0.1, goods1);
  along(north, B.x1 - B.x0, tees, 4.6, 1.6, 2.5);
  along(games, B.z1 - B.z0, dice, 4, 1, 2.5);
  low(backWest, B.z1 - B.z0 - 1.2, goods0);
  along(backWest, B.z1 - B.z0, hat, 4.4, 1.6, 2.4);
  for (const [F, u, text, bg, fg] of [[west, 9, '3 T-SHIRTS FOR $10', '#c8141e', '#ffffff'], [west, -9, 'WORLD’S LARGEST GIFT SHOP', '#5a2a14', '#ffe08a'], [south, 0, 'WESTERN HATS', '#5a2a14', '#ffe08a'], [east1, 0, '99¢ MAGNETS', '#ffe34a', '#c8141e'], [games, 0, 'CASINO GAMES & SUPPLIES', '#14502c', '#ffe08a'], [jewels, 0, 'INDIAN JEWELRY 50% OFF', '#1c5a6a', '#ffffff'], [north, 5, 'MOCCASINS & SWEATSHIRTS', '#5a2a14', '#ffe08a'], [backWest, 0, 'BELTS • BUCKLES • HATS', '#5a2a14', '#ffe08a']] as const) hangCell(art, word(text, bg, fg), F, u, 3.66, 3.6, 0.6, 0.08);
  yield 'bonanza walls inside';

  /** What stands on top of the shelves: a cowboy hat, or a plush bear sitting up. */
  const toy = (x: number, z: number, c: number, hat: boolean, yaw: number): void => {
    if (hat) { k.plain.post(x, z, 0.19, 1.68, 1.705, c, 8, 0.2); k.plain.post(x, z, 0.1, 1.7, 1.83, c, 8, 0.075); k.plain.post(x, z, 0.103, 1.71, 1.74, 0x2a1c12, 8, 0.101); return; }
    const [s, q] = [Math.sin(yaw), Math.cos(yaw)];
    k.plain.post(x, z, 0.1, 1.68, 1.86, c, 6, 0.075);
    k.plain.post(x, z, 0.075, 1.85, 1.99, c, 6, 0.06);
    for (const e of [-1, 1]) {
      k.plain.post(x + q * 0.06 * e, z - s * 0.06 * e, 0.028, 1.97, 2.02, c, 5, 0.02);
      k.plain.post(x + q * 0.07 * e + s * 0.1, z - s * 0.07 * e + q * 0.1, 0.04, 1.68, 1.74, c, 5, 0.03);
    }
    k.plain.post(x + s * 0.07, z + q * 0.07, 0.03, 1.88, 1.92, 0xf4ead8, 5, 0.02);
  };
  // rows of shelves back to back, a paper sign on each end
  const row = (x: number, z: number, len: number, alongZ: boolean, n: number): void => {
    const F = new Frame(x - O.x, z - O.z, alongZ ? Math.PI / 2 : 0);
    box(f, F, -len / 2, len / 2, Y, 1.62, -0.5, 0.5, 0xd8ccb2);
    box(f, F, -len / 2 - 0.04, len / 2 + 0.04, 1.62, 1.68, -0.54, 0.54, 0x9a3a22);
    solid(b, F, -len / 2, len / 2, -0.54, 0.54, 0, 1.68);
    for (const [s, c] of [[0, n % 2 ? goods0 : goods1], [Math.PI, n % 2 ? goods1 : goods0]] as const) {
      const G = new Frame(F.x, F.z, F.yaw + s);
      const m = Math.max(1, Math.round(len / 4.2));
      for (let i = 0; i < m; i++) hangCell(art, c, G, (i + 0.5) * (len / m) - len / 2, 0.14, len / m, 1.42, 0.51);
    }
    for (const s of [-1, 1]) { const E = F.turn((len / 2) * s, 0, s); hangCell(art, magnets, E, 0, 0.3, 0.94, 1.2, 0.05); }
    // plush animals and hats on top
    for (let i = 0; i < len * 1.6; i++) { const [px, pz] = F.g(-len / 2 + 0.3 + i / 1.7, ((i * 7) % 3) * 0.22 - 0.22); const c = [0xf4b0c8, 0x8a5a34, 0xf2e8d0, 0x2a66cc, 0xf2c230, 0x4a9a5a][(i * 5 + n) % 6]; toy(px, pz, c, (i + n) % 3 === 0, F.yaw); }
  };
  for (const [i, [x, z, l]] of ([[1298.4, -3249.9, 7.2], [1301.9, -3249.9, 7.2], [1305.3, -3249.9, 7.2], [1298.4, -3241.4, 6.4], [1301.9, -3241.4, 6.4], [1298.4, -3227.4, 8.4], [1301.9, -3227.4, 8.4]] as const).entries()) row(x, z, l, true, i);
  for (const [i, [x, z, l]] of ([[1304.6, -3286.4, 8.4], [1315.6, -3286.4, 9], [1304.6, -3282.6, 8.4], [1315.6, -3282.6, 9], [1304.6, -3278.8, 8.4], [1315.6, -3278.8, 9], [1304.6, -3275, 8.4], [1315.6, -3275, 9]] as const).entries()) row(x, z, l, false, i);
  yield 'bonanza shelves';

  const spot = (F: Frame, u: number, v: number, catalog: string, hint: string, label: string): void => {
    const [x, z] = F.g(u, v);
    b.shopSpots.push({ kind: 'store', catalog, hint, position: b.toWorld(x, 0, z), radius: 2.2, label });
  };
  // the tills, right of the doors as he comes in: he stands on the west side of them
  const C = new Frame(1306.3 - O.x, -3228.2 - O.z, -Math.PI / 2);
  box(f, C, -2.6, 2.6, Y, 1.02, -0.4, 0.4, 0x7a3a22);
  box(f, C, -2.7, 2.7, 1.02, 1.08, -0.5, 0.5, 0xe8dcc0);
  solid(b, C, -2.7, 2.7, -0.5, 0.5, 0, 1.1);
  for (const u of [-1.5, 1.5]) { box(f, C, u - 0.22, u + 0.22, 1.08, 1.36, -0.2, 0.12, 0x2a2c30); box(k.glow, C, u - 0.18, u + 0.18, 1.14, 1.32, 0.12, 0.13, 0xa8d8f0, false); }
  for (let i = 0; i < 9; i++) { const [x, z] = C.g(-0.8 + i * 0.2, 0.2); k.plain.post(x, z, 0.05, 1.08, 1.24, [0xd8202a, 0xf2c230, 0x2a66cc][i % 3], 6); }
  spot(C, 0, 1.5, 'bonanza', 'magnets, three shirts for $10, a jackalope', 'Bonanza Gift Shop');
  // jewellery under glass in the back hall, and somebody who knows about turquoise
  const J = new Frame(1316 - O.x, -3264.6 - O.z, Math.PI);
  box(f, J, -4.6, 4.6, Y, 0.62, -0.42, 0.42, 0x4a2a18);
  box(f, J, -4.6, 4.6, 0.62, 0.98, -0.42, 0.42, 0x2a2433);
  for (let i = 0; i < 3; i++) hangCell(art, silver, J, -3.06 + i * 3.06, 0.62, 3, 0.36, 0.43);
  { // the top of the case, seen from above
    const [p, q, r, s] = [J.p(-4.6, 0.985, 0.42), J.p(4.6, 0.985, 0.42), J.p(4.6, 0.985, -0.42), J.p(-4.6, 0.985, -0.42)];
    art.quad(silver, s, r, q, p);
  }
  solid(b, J, -4.7, 4.7, -0.5, 0.5, 0, 1);
  spot(J, 0, 1.5, 'bonanza', 'silver, turquoise, a buckle as big as a plate', 'Bonanza Jewelry Counter');
  // cactus in pots by the way through
  for (const [x, z] of [[1306.9, -3255.2], [1295.8, -3260.4]] as const) for (let i = 0; i < 4; i++) { const [px, pz] = [x - O.x + (i % 2) * 0.36 - 0.18, z - O.z + Math.floor(i / 2) * 0.36 - 0.18]; k.plain.post(px, pz, 0.12, Y, 0.28, 0xa8542c, 8, 0.15); k.plain.post(px, pz, 0.09, 0.28, 0.6 + i * 0.1, 0x3f7a3c, 7, 0.07); }
  b.collider(1306.5 - O.x, 1307.3 - O.x, -3255.6 - O.z, -3254.8 - O.z, 0, 0.9, true);
  standers(b, 'bonanza-inside', [
    { ...pt(C, -1.2, -1), yaw: C.yaw, pose: 'talk' }, { ...pt(C, 1.3, -1), yaw: C.yaw, pose: 'talk' }, { ...pt(J, 1, -1.1), yaw: J.yaw, pose: 'talk' },
    { x: 1300.1 - O.x, y: Y, z: -3246.4 - O.z, yaw: -1.5, pose: 'talk' }, { x: 1303.7 - O.x, y: Y, z: -3239 - O.z, yaw: 1.4, pose: 'talk' }, { x: 1296.4 - O.x, y: Y, z: -3228 - O.z, yaw: -1.5, pose: 'talk' }, { x: 1310 - O.x, y: Y, z: -3280.7 - O.z, yaw: 0.2, pose: 'talk' }, { x: 1317.4 - O.x, y: Y, z: -3267 - O.z, yaw: 0.1, pose: 'talk' },
  ]);
  b.light(0xfff2dc, 12, 18, 1303 - O.x, 3.8, -3235 - O.z, 0.9);
  b.light(0xfff2dc, 12, 18, 1311 - O.x, 3.8, -3276 - O.z, 0.9);
  f.mesh(b, paint(b, { roughness: 0.8 }, 0.3, 0.38, 1), false);
  yield* art.build(0.42, 0.5, { roughness: 0.6 });
}
const pt = (F: Frame, u: number, v: number): { x: number; y: number; z: number } => ({ x: F.g(u, v)[0], y: Y, z: F.g(u, v)[1] });
