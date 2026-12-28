// The big CVS between the Horseshoe and Paris (way/543422869): a glazed ground floor, a belt of perforated steel with the three letters as tall as a house, a red
// glass box with a neon heart over the door at each cut-off corner, and the long plain back of the building. From photographs of 2019 to 2024.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/frontageCatalogs';
import { fence, solidRing } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { GARAGE } from './heroHorseshoePlan.ts';
import { washed } from './heroLinqKit.ts';
import { picture } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { Frame, Stone, box, dim, hangCell, sheetOf, wall } from './parisStone.ts';
import { HEAVY, SANS, fill, glass, type } from './placeKit.ts';
import type { Ctx } from './placeKit.ts';
import { SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';

const O = { x: 60, z: 168 } as const;
const RED = '#cc0a1e';
/** The belt of steel panels, and the head of the glass under it. */
const [GLASS, FOOT, HEAD] = [4.1, 6, 13.2];
/** How far back along both sides the shop's own front runs; behind it the wall is plain. */
const SHOP_END = 50;

/** A front between two corners of the map, the viewer's left one first. */
function front(a: P2, c: P2): { F: Frame; l: number } {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  return { F: new Frame(a[0] - O.x, a[1] - O.z, Math.atan2(-(c[1] - a[1]) / l, (c[0] - a[0]) / l)), l };
}

function heart(g: Ctx, x: number, y: number, r: number): void {
  g.beginPath();
  g.moveTo(x, y + r);
  g.bezierCurveTo(x - r * 1.5, y + r * 0.05, x - r * 1.05, y - r * 0.95, x - r * 0.45, y - r * 0.85);
  g.bezierCurveTo(x - r * 0.15, y - r * 0.8, x, y - r * 0.5, x, y - r * 0.35);
  g.bezierCurveTo(x, y - r * 0.5, x + r * 0.15, y - r * 0.8, x + r * 0.45, y - r * 0.85);
  g.bezierCurveTo(x + r * 1.05, y - r * 0.95, x + r * 1.5, y + r * 0.05, x, y + r);
  g.closePath();
}

function* store(b: DistrictBuilder): Generator<string> {
  const s = new Stone(b);
  const steel = new Faces();
  const [NW, SW] = [GARAGE.find(([x, z]) => x < 7 && z < 170) as P2, GARAGE.find(([x, z]) => x < 7 && z > 170) as P2];
  const [NE, SE] = [GARAGE.find(([x, z]) => x > 15 && x < 17 && z < 170) as P2, GARAGE.find(([x, z]) => x > 15 && x < 17 && z > 170) as P2];
  const west = front(NW, SW);
  const cut = [front(NE, NW), front(SW, SE)];
  const north = front([SHOP_END, NE[1]], NE);
  const south = front(SE, [SHOP_END, SE[1]]);

  const letters = s.art.cell(620, 260, (g, w, h, dark) => {
    g.clearRect(0, 0, w, h);
    type(g, 'CVS', w / 2, h / 2, w * 0.98, h * 1.12, { font: HEAVY, color: dark ? '#ffffff' : '#f1f4f6' });
    // the panel seams run through them
    g.globalCompositeOperation = 'source-atop';
    for (let i = 1; i < 5; i++) fill(g, 'rgba(90,96,102,0.5)', 0, (i * h) / 5, w, 3);
    g.globalCompositeOperation = 'source-over';
  });
  const name = s.art.cell(250, 88, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = RED;
    heart(g, w * 0.13, h * 0.29, h * 0.21);
    g.fill();
    type(g, 'CVS', w * 0.61, h * 0.31, w * 0.68, h * 0.52, { font: HEAVY, color: RED });
    type(g, 'pharmacy', w * 0.55, h * 0.77, w * 0.8, h * 0.36, { font: SANS, color: RED });
  });
  const clinic = s.art.cell(250, 88, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = RED;
    heart(g, w * 0.12, h * 0.46, h * 0.2);
    g.fill();
    type(g, 'minute', w * 0.6, h * 0.3, w * 0.66, h * 0.44, { font: SANS, color: '#2a2e33' });
    type(g, 'clinic', w * 0.56, h * 0.74, w * 0.58, h * 0.44, { font: SANS, color: '#2a2e33' });
  });
  const lantern = s.art.cell(300, 420, (g, w, h, dark) => {
    const glow = g.createRadialGradient(w / 2, h * 0.42, w * 0.05, w / 2, h * 0.45, h * 0.62);
    glow.addColorStop(0, dark ? '#ff4a3c' : '#e8222c');
    glow.addColorStop(1, dark ? '#d8141e' : '#b80c1a');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(70,0,8,0.55)';
    for (const x of [0, 0.5, 0.985]) g.fillRect(w * x - (x ? 2 : 0), 0, 5, h);
    for (let i = 0; i <= 4; i++) g.fillRect(0, (h * i) / 4 - 2, w, 5);
    g.lineJoin = 'round';
    for (const [c, t] of [['rgba(255,190,180,0.55)', 26], ['#ffffff', 13]] as const) {
      g.strokeStyle = c;
      g.lineWidth = t;
      heart(g, w / 2, h * 0.44, w * 0.3);
      g.stroke();
    }
  });
  const room = (metres: number, door?: number) => s.art.cell(metres * 42, GLASS * 42, glass({ goods: 'shelves', metres, tall: GLASS, ...(door === undefined ? {} : { door }), frame: '#d8dcde', room: '#fff3dc', paint: ['#c8202a', '#2f6ab0', '#f0c040', '#3f9a5a', '#e8e4da'] }));

  /** The belt of panels, each a shallow fold so that the light catches it. */
  const belt = (F: Frame, u0: number, u1: number): void => {
    const rows = 5;
    for (let i = 0; i < rows; i++) {
      const [y0, y1] = [FOOT + ((HEAD - FOOT) * i) / rows, FOOT + ((HEAD - FOOT) * (i + 1)) / rows];
      sheetOf(steel, F, [u0, y0, 0.62], [u1, y0, 0.62], [u1, y1 - 0.05, 0.42], [u0, y1 - 0.05, 0.42], [0xcfcfcb, 0xc4c5c2, 0xd8d8d3][i % 3]);
      sheetOf(steel, F, [u0, y1 - 0.05, 0.42], [u1, y1 - 0.05, 0.42], [u1, y1, 0.62], [u0, y1, 0.62], 0x6a7074);
    }
    sheetOf(steel, F, [u0, FOOT, 0], [u1, FOOT, 0], [u1, FOOT, 0.62], [u0, FOOT, 0.62], 0x7a8084);
    sheetOf(steel, F, [u0, HEAD, 0.62], [u1, HEAD, 0.62], [u1, HEAD, -0.6], [u0, HEAD, -0.6], 0x9aa0a4);
    for (const [u, w] of [[u0, -1], [u1, 1]] as const) {
      const pts: [P3, P3, P3, P3] = [[u, FOOT, 0.62], [u, FOOT, -0.6], [u, HEAD, -0.6], [u, HEAD, 0.62]];
      if (w > 0) sheetOf(steel, F, ...pts, 0x9aa0a4);
      else sheetOf(steel, F, pts[1], pts[0], pts[3], pts[2], 0x9aa0a4);
    }
  };
  /** Glass from the pavement up, a white board over it. */
  const shopWindow = (F: Frame, u0: number, u1: number, door?: number): void => {
    const n = Math.max(1, Math.round((u1 - u0) / 7));
    for (let i = 0; i < n; i++) {
      const w = (u1 - u0) / n;
      hangCell(s.art, room(w, door), F, u0 + (i + 0.5) * w, 0.02, w, GLASS, 0.04);
    }
    box(s.trim, F, u0, u1, GLASS, FOOT, -0.2, 0.3, 0xf2f1ec);
  };

  // ---- the front on the Boulevard
  shopWindow(west.F, 0, west.l);
  belt(west.F, 0, west.l);
  hangCell(s.art, letters, west.F, west.l / 2, FOOT + 0.75, 13.6, 5.7, 0.66);
  hangCell(s.art, name, west.F, west.l * 0.3, GLASS + 0.2, 4.2, 1.48, 0.33);
  hangCell(s.art, clinic, west.F, west.l * 0.72, GLASS + 0.2, 4.2, 1.48, 0.33);
  yield 'cvs front';

  // ---- the two cut-off corners: doors, the name, the red box
  for (const { F, l } of cut) {
    const mid = l / 2;
    shopWindow(F, 0, l, 0.5);
    wall(s.trim, F, 0, 0, l, 0, FOOT, HEAD - 0.6, 0xd9c9c4);
    box(s.trim, F, mid - 1.7, mid + 1.7, 2.7, 2.95, 0, 1.1, 0xc9ced2);
    hangCell(s.art, name, F, mid, GLASS + 0.1, 4.4, 1.55, 0.36);
    const [w, y0, y1, d] = [5, FOOT + 0.15, HEAD - 0.4, 1.7];
    hangCell(s.art, lantern, F, mid, y0, w, y1 - y0, d);
    hangCell(s.art, lantern, F.turn(mid + w / 2, d / 2, 1), 0, y0, d, y1 - y0, 0);
    hangCell(s.art, lantern, F.turn(mid - w / 2, d / 2, 3), 0, y0, d, y1 - y0, 0);
    box(s.metal, F, mid - w / 2 - 0.1, mid + w / 2 + 0.1, y0 - 0.2, y0, 0, d + 0.1, 0x8a0c18);
    box(s.metal, F, mid - w / 2 - 0.1, mid + w / 2 + 0.1, y1, y1 + 0.2, 0, d + 0.1, 0x8a0c18);
    belt(F, 0, mid - w / 2 - 0.5);
    belt(F, mid + w / 2 + 0.5, l);
    const [sx, sz] = F.g(mid, 1.5);
    b.shopSpots.push({ kind: 'store', catalog: 'cvs-paris', hint: 'water, snacks, sunscreen, a receipt as long as the Strip', label: 'CVS Pharmacy (Paris)', position: b.toWorld(sx, 0, sz), radius: 2.6 });
    const [lx, lz] = F.g(mid, 5);
    b.light(0xff6a5a, 5, 14, lx, 5, lz, 0);
  }
  yield 'cvs corners';

  // ---- both sides: the belt goes on over a plain grey wall, with the letters again
  for (const [k, { F, l }] of [north, south].entries()) {
    wall(s.trim, F, 0, 0, l, 0, 0, FOOT, 0xb3b4b2);
    belt(F, 0, l);
    const u = k ? 12.5 : l - 12.5;
    hangCell(s.art, letters, F, u, FOOT + 0.7, 18, 5.9, 0.66);
    for (let i = 0; i < 4; i++) box(s.metal, F, (k ? 0.5 : 0) * l + 3 + i * 3.4, (k ? 0.5 : 0) * l + 5 + i * 3.4, 0.02, 2.5, 0, 0.06, i % 2 ? 0x8a8f92 : 0x7d8386);
  }
  // the long back of the building: tan panels between pilasters, a gutter, doors nobody looks at
  const tan = 0xcdbda0;
  const ring = GARAGE.map(([x, z]): P2 => [x - O.x, z - O.z]);
  const back = GARAGE.map((p, i) => [p, GARAGE[(i + 1) % GARAGE.length]] as const);
  let area = 0;
  for (const [p, q] of back) area += p[0] * q[1] - q[0] * p[1];
  for (const [p, q] of back) {
    // each side as somebody outside sees it: the building behind it
    const [a, c] = area > 0 ? [q, p] : [p, q];
    if (Math.max(a[0], c[0]) < 17) continue;
    const from: P2 = a[0] < SHOP_END ? [SHOP_END, a[1]] : a;
    const to: P2 = c[0] < SHOP_END ? [SHOP_END, c[1]] : c;
    const { F, l } = front(from, to);
    if (l < 0.5) continue;
    wall(s.trim, F, 0, 0, l, 0, 0, 12.4, tan);
    box(s.trim, F, 0, l, 12, 12.6, -0.4, 0.25, dim(tan, 1.08));
    box(s.trim, F, 0, l, 0, 0.6, -0.1, 0.1, dim(tan, 0.75), false);
    if (l < 7) continue;
    const n = Math.round(l / 7);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * l) / n;
      box(s.trim, F, (i * l) / n - 0.3, (i * l) / n + 0.3, 0.6, 12, -0.1, 0.18, dim(tan, 0.93), false);
      if (i % 3 === 1) box(s.metal, F, u - 1.3, u + 1.3, 0.02, 3, 0, 0.05, 0x8d8a82, false);
      box(s.metal, F, u - 1, u + 1, 9.4, 10.4, 0, 0.05, 0x7d776a, false);
    }
  }
  s.trim.flat(ring, 12.45, true, 0x9c948a);
  for (const [x, z] of [[24, 160], [31, 172], [40, 158], [52, 176], [74, 180], [92, 181], [112, 180], [128, 181]] as const) s.trim.box(x - O.x, 13.3, z - O.z, 3.2, 1.7, 2.2, 0, 0xb9bcbc, false);
  solidRing(b, ring, 0, 12.4);
  yield 'cvs back';

  // a planted strip behind iron hoops before the glass
  const green: number[] = [];
  for (let i = 0; i < 9; i++) green.push(SHRUB, 6, NW[1] + 2.4 + i * 1.45, 0.55 + (i % 3) * 0.12);
  const line: P2[] = [[5.3 - O.x, NW[1] + 1.6 - O.z], [5.3 - O.x, SW[1] - 1.6 - O.z]];
  fence(b, s.metal, line, { h: 0.7, gap: 0.24, bar: 0.02, c: 0x23262a, span: 1.4, wave: 0.12 });
  yield* plant(b, green, O, () => false);

  const holes = picture(b, 128, 128, (g) => {
    fill(g, '#e4e7e9', 0, 0, 128, 128);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      g.fillStyle = 'rgba(70,76,82,0.55)';
      g.beginPath();
      g.arc(i * 8 + 4 + (j % 2) * 4 - 2, j * 8 + 4, 2.1, 0, Math.PI * 2);
      g.fill();
    }
    fill(g, 'rgba(60,66,72,0.8)', 0, 0, 1.6, 128);
  });
  holes.repeat.set(1 / 2.2, 1 / 2.2);
  steel.mesh(b, washed(b, { map: holes, roughness: 0.5, metalness: 0.22, emissive: 0xc4c8d8 }, 0.2));
  yield* s.finish(0.28);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-cvs-paris',
    zone: null,
    origin: O,
    site: { x0: 4, x1: 141, z0: 150, z1: 188 },
    seenFrom: 60,
    near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 30000, geometryMB: 3, canvasMB: 16 },
    pieces: [store],
  });
}
