// The rest of Fremont Street's casinos to walk into (their rows are in src/gameplay/insides.ts), each built from photographs of the real floor and known
// by its own thing: Circa's wall of screens over stadium booths, with Vegas Vickie in the lobby. Each loads only near its own door.
import * as THREE from 'three';
import { CIRCA, FOUR_QUEENS, THE_D, FREMONT_CASINO, GOLDEN_GATE, PLAZA } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildCasinoFloor } from '../world/casinos';
import type { CasinoSpec } from '../world/casinos';
import { basic, mat, mesh, neonSign } from '../world/props';
import { Merger } from '../world/southKit.ts';
import type { CasinoTable } from '../world/casinos';
import { VICKIE, putFigure } from './fremontFigures.ts';
import { wayIn } from './insideKit.ts';
import { moreFloor } from './moreFloor.ts';
import { CIRCA_HALL, D_HALL, FREMONT_HALL, GATE_HALL, PLAZA_HALL, QUEENS_HALL } from './moreFloorPlan.ts';
import type { HallPlan } from './moreFloorPlan.ts';
import { dice, picture } from './peppermillKit.ts';

/** Walkers go round 3.5 m off the walls, so that the machine rows along them keep their room. */
export const round = (hw: number, hd: number): Array<[number, number]> => [[3.5 - hw, 3.5 - hd], [hw - 3.5, 3.5 - hd], [hw - 3.5, hd - 3.5], [3.5 - hw, hd - 3.5]];

export interface Plan {
  readonly id: string;
  readonly name: string;
  readonly hw: number;
  readonly hd: number;
  readonly H: number;
  /** The wall the door is in, where along it, and the outer end of the way in from the mall (metres from the room's middle). */
  readonly side: 'north' | 'south' | 'east' | 'west';
  readonly at: number;
  readonly outer: number;
  /** The rest of the floor, through an opening in another wall: where, its pit of tables, and the sign over the opening. */
  readonly more?: { readonly hall: HallPlan; readonly along: 'x' | 'z'; readonly games: ReadonlyArray<CasinoTable['game']>; readonly text: string; readonly sub: string };
}
type Look = Omit<CasinoSpec, 'id' | 'casinoName' | 'minX' | 'maxX' | 'minZ' | 'maxZ' | 'height' | 'entrance' | 'indoors' | 'bare' | 'pickups' | 'slotLabel'>;

/** The floor inside its walls. */
const rectArea = ([x0, x1, z0, z1]: readonly number[]): number => (x1 - x0 - 1.2) * (z1 - z0 - 1.2);

/** The room, the way in from the mall and the lamp over it. */
export function casino(b: WorldBuilder, p: Plan, look: Look, door: { wall: number; ceiling: number; carpet: [string, string, string]; bg: string; fg: string; sub: string }): void {
  buildCasinoFloor(b, {
    id: p.id, casinoName: p.name, minX: -p.hw, maxX: p.hw, minZ: -p.hd, maxZ: p.hd, height: p.H,
    entrance: { side: p.side, at: p.at, width: 6 },
    indoors: true, bare: ['north', 'south', 'west', 'east'], pickups: [], slotLabel: `${p.name} slots`,
    ...(p.more ? { extraEntrances: [{ ...p.more.hall.way, inner: true }] } : {}),
    ...look,
    // (a big hall behind this one has the cage; where there is none, this one does)
    interior: { cashier: !p.more || rectArea(p.more.hall.rect) <= 900 || undefined, ...look.interior },
  });
  if (p.more) {
    const { hall, along, games, text, sub } = p.more;
    const [x0, x1, z0, z1] = hall.rect;
    const io = look.interior ?? {};
    moreFloor(b, {
      ...hall, id: `${p.id}-floor`, casinoName: p.name, slotLabel: `${p.name} slots`,
      carpet: look.carpet, carpetMap: look.carpetMap, wall: look.wall, ceiling: look.ceiling, ceilingGlow: look.ceilingGlow, light: look.light, felt: look.felt,
      slots: { accent: look.slots.accent, topper: look.slots.topper, rows: [] },
      pit: { x: (x0 + x1) / 2, z: (z0 + z1) / 2, along, games },
      interior: { ceilingY: Math.min(hall.height - 0.6, Math.max(io.ceilingY ?? 0, hall.height - 2)), ceil: io.ceil, trim: io.trim, cove: io.cove, wainscot: io.wainscot, upperWall: io.upperWall, columnWrap: io.columnWrap, seat: io.seat },
      sign: { text, sub, bg: door.bg, fg: door.fg }, signY: Math.min(4.85, (io.ceilingY ?? 6) - 0.55),
    });
  }
  const inner = { north: -p.hd, south: p.hd, east: p.hw, west: -p.hw }[p.side];
  const across = p.side === 'east' || p.side === 'west';
  wayIn(b, { side: p.side, outer: p.outer, inner, at: p.at, width: 5.5, mouth: 6, height: 4.4, wall: door.wall, ceiling: door.ceiling, carpet: door.carpet, name: { text: p.name.toUpperCase(), sub: door.sub, bg: door.bg, fg: door.fg } });
  const mid = (p.outer + inner) / 2;
  b.light(look.light, 12, 16, across ? mid : p.at, 4, across ? p.at : mid, 0.9);
}

/** A painted panel standing on a wall, lit by itself: w by h metres, its middle at (x, y, z), turned by `ry` (0 looks south). */
export function panel(b: WorldBuilder, x: number, y: number, z: number, w: number, h: number, ry: number, px: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void): void {
  const map = picture(Math.round(w * px), Math.round(h * px), draw, false);
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, color: 0xd8d8d8 }), x, y, z);
  m.rotation.y = ry;
  b.add(m);
}
export const write = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, wide: number, font = `900 ${size}px system-ui, sans-serif`): void => {
  g.font = font;
  g.fillStyle = fill;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x, y, wide);
};

// ---------------------------------------------------------------- Circa: the sportsbook's wall of screens over rows of stadium booths, Vickie in the lobby
const CIRCA_PLAN: Plan = { id: 'circa', name: 'Circa', hw: 17, hd: 14, H: 10, side: 'south', at: -12.5, outer: 19.6, more: { hall: CIRCA_HALL, along: 'z', games: ['blackjack', 'roulette', 'craps', 'blackjack', 'blackjack', 'craps', 'roulette', 'blackjack'], text: 'MAIN FLOOR', sub: 'tables  •  slots  •  race and sports' } };

/** A wall of television: games, studios and the odds board, as at Circa Sports. */
function screens(g: CanvasRenderingContext2D, W: number, H: number, seed: number): void {
  const R = dice(seed);
  g.fillStyle = '#05070c';
  g.fillRect(0, 0, W, H);
  const [cols, rows] = [Math.max(2, Math.round(W / 190)), 4];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const [x, y, w, h] = [(c * W) / cols + 4, (r * H) / rows + 4, W / cols - 8, H / rows - 8];
      const kind = Math.floor(R() * 4);
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.fillStyle = ['#1f7a2e', '#b8782e', '#06130a', '#1a3a7a'][kind];
      g.fillRect(x, y, w, h);
      if (kind === 0) {
        g.fillStyle = '#e8f4e8';
        for (let k = 1; k < 8; k++) g.fillRect(x + (k * w) / 8, y, 2, h);
      } else if (kind === 1) {
        g.strokeStyle = '#fff4e0';
        g.lineWidth = 3;
        g.strokeRect(x + 6, y + 6, w - 12, h - 12);
        g.beginPath();
        g.arc(x + w / 2, y + h / 2, h * 0.18, 0, 7);
        g.stroke();
      } else if (kind === 2) {
        for (let k = 0; k < 6; k++) for (let j = 0; j < 4; j++) write(g, `${R() < 0.5 ? '+' : '-'}${100 + Math.floor(R() * 300)}`, x + (w * (j + 0.5)) / 4, y + (h * (k + 0.5)) / 6, h / 9, j ? '#62f08a' : '#f4f0d0', w / 4.4);
      }
      if (kind !== 2) for (let k = 0; k < 11; k++) {
        g.fillStyle = ['#ffffff', '#d81e2a', '#ffc62a', '#10131a'][Math.floor(R() * 4)];
        g.fillRect(x + R() * w, y + R() * h * 0.8, 6, 11);
      }
      g.fillStyle = 'rgba(0,0,0,0.7)';
      g.fillRect(x, y + h - h * 0.16, w, h * 0.16);
      write(g, ['KICKOFF', 'TIP OFF', 'LIVE ODDS', 'HALFTIME'][kind], x + w / 2, y + h * 0.92, h * 0.12, '#ffd870', w * 0.9);
      g.restore();
    }
  }
}

function circaCarpet(): THREE.CanvasTexture {
  return picture(256, 256, (g) => {
    g.fillStyle = '#0c1438';
    g.fillRect(0, 0, 256, 256);
    for (const [a, wide, color] of [[8, 14, '#8a1c24'], [40, 4, '#c8502a'], [136, 14, '#1c3a8a'], [170, 4, '#c8502a'], [200, 8, '#5a1430']] as const) {
      g.fillStyle = color;
      g.fillRect(a, 0, wide, 256);
      g.fillRect(0, a, 256, wide);
    }
  });
}

function circa(b: WorldBuilder): void {
  const p = CIRCA_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#0c1438', '#8a1c24', '#1c3a8a'], carpetMap: { map: circaCarpet(), metres: 3.2 }, wall: 0x141c34, ceiling: 0x0c1020, ceilingGlow: 0x2a2030, light: 0xffc870, felt: 0x14406a,
    slots: { accent: '#ffc860', topper: 0xffb040, rows: [{ x: 6, z: 4.5, count: 7, along: 'x', facing: 0 }, { x: 6, z: 3.78, count: 7, along: 'x', facing: Math.PI }] },
    tables: [
      { game: 'blackjack', x: -11.5, z: 6.5, label: 'Circa Blackjack' },
      { game: 'blackjack', x: -3, z: 1, label: 'Circa Blackjack, under the screens' },
      { game: 'roulette', x: 9, z: -1, label: 'Circa Roulette' },
      { game: 'craps', x: 8, z: 9, label: 'Circa Craps' },
    ],
    tourists: [{ pts: round(hw, hd), prop: 'yard-drink' }, { pts: [[-13.5, -3.6], [13.5, -3.6]], prop: 'camera' }],
    interior: {
      ceilingY: 8.4, ceil: 0x0c1020, trim: 0xd8a848, cove: 0xffc860, wainscot: 0x1a2448, upperWall: 0x101830, columnWrap: 0xc89a48, seat: 0x1c3a8a, columns: false, chandeliers: false,
      sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'sportsbook', side: 'north', u: 0, w: 18 }, { kind: 'bar', side: 'west', u: -1, w: 11 }],
      fill: 0.4, keepOut: [[-15, 15, -14, -1.5], [-5, 7, 9, 14], [-16, -9, 9, 14]],
    },
  }, { wall: 0x141c34, ceiling: 0x10162a, carpet: ['#0c1438', '#8a1c24', '#1c3a8a'], bg: '#0c1020', fg: '#ffc860', sub: 'resort and casino' });
  // the screens go on beyond the book's own, to the corners
  panel(b, -13, 4.6, -hd + 0.68, 7.2, 6.6, 0, 60, (g, W, H) => screens(g, W, H, 11));
  panel(b, 13, 4.6, -hd + 0.68, 7.2, 6.6, 0, 60, (g, W, H) => screens(g, W, H, 23));

  // the stadium: two curved rows of booths facing the screens, the back row a step up, an aisle down the middle
  const steel = mat(0xc89a48, 0.3, 0.85);
  for (const [row, z, up] of [[0, -9, 0], [1, -6.4, 0.28]] as const) {
    for (const [i, x] of [-11.6, -8.8, -6, -3.2, 3.2, 6, 8.8, 11.6].entries()) {
      const hide = mat((i + row) % 2 ? 0x1c3a8a : 0x9a1c24, 0.55, 0.05);
      const zz = z - Math.abs(x) * 0.06;
      if (up) b.box(x, 0, zz + 0.1, 2.7, up, 1.7, mat(0x101830, 0.8), true);
      b.box(x, up, zz + 0.3, 2.4, 0.46, 0.8, hide, true);
      b.box(x, up + 0.46, zz + 0.66, 2.4, 0.66, 0.2, hide, false);
      b.box(x, up + 1.12, zz + 0.66, 2.44, 0.05, 0.24, steel, false);
      b.box(x, up + 0.7, zz - 0.45, 2.2, 0.06, 0.36, mat(0x2a1a10, 0.4, 0.1), false);
    }
  }
  // the gold columns with their rings of light
  for (const x of [-15.4, 15.4]) {
    for (const z of [-7, 3]) {
      b.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 8.4, 16), steel, x, 4.2, z));
      for (const y of [2.4, 4.6, 6.8]) b.add(mesh(new THREE.TorusGeometry(0.6, 0.07, 6, 24).rotateX(Math.PI / 2), basic(0xffdc9a), x, y, z));
      b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, 8.4, true);
    }
  }
  // Vegas Vickie, kicking over the lobby
  const merger = new Merger();
  const paints = new Map<number, THREE.Material>();
  const tubes = new Map<number, THREE.Material>();
  const paint = (c: number): THREE.Material => paints.get(c) ?? paints.set(c, mat(c, 0.55, 0.2, { emissive: c, emissiveIntensity: 0.3 })).get(c)!;
  const neon = (c: number): THREE.Material => tubes.get(c) ?? tubes.set(c, mat(0xdde4ea, 0.2, 0.4, { emissive: c, emissiveIntensity: 0.95 })).get(c)!;
  const stand = new THREE.Matrix4().makeTranslation(1, 2.3, hd - 1).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  putFigure(merger, VICKIE, stand, 5.6, 5, paint, neon);
  merger.flush(b);
  b.box(1, 2.1, hd - 1, 4.4, 0.2, 1.1, steel, false);
  b.box(1, 0, hd - 0.9, 0.5, 2.1, 0.5, mat(0x101830, 0.5, 0.3), true);
  panel(b, 1, 1.55, hd - 1.2, 3.2, 0.9, Math.PI, 90, (g, W, H) => {
    g.fillStyle = '#171018';
    g.fillRect(0, 0, W, H);
    write(g, 'VEGAS VICKIE', W / 2, H * 0.34, H * 0.42, '#ffd870', W - 20, `700 ${H * 0.42}px Georgia, serif`);
    write(g, 'She came in off the street.', W / 2, H * 0.75, H * 0.24, '#ffffff', W - 20);
  });
}

// ---------------------------------------------------------------- Four Queens: the flowered carpet, mirrors with rows of bulbs overhead, globe chandeliers, the four queens
const QUEENS_PLAN: Plan = { id: 'four-queens', name: 'Four Queens', hw: 15, hd: 12, H: 6.2, side: 'north', at: 10.5, outer: -17.4, more: { hall: QUEENS_HALL, along: 'z', games: ['blackjack', 'roulette', 'craps', 'blackjack', 'blackjack', 'craps', 'roulette', 'blackjack'], text: 'MORE GAMES', sub: 'tables  •  slots  •  race and sports' } };

/** The floor's great flowers, gold, red and blue on plum. */
function flowers(): THREE.CanvasTexture {
  return picture(512, 512, (g) => {
    const R = dice(44);
    g.fillStyle = '#4a1240';
    g.fillRect(0, 0, 512, 512);
    const bloom = (x: number, y: number, r: number, petals: number, color: string, heart: string): void => {
      for (let k = 0; k < petals; k++) {
        const a = (k / petals) * Math.PI * 2 + x;
        g.fillStyle = color;
        g.beginPath();
        g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, r * 0.24, a, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = heart;
      g.beginPath();
      g.arc(x, y, r * 0.28, 0, Math.PI * 2);
      g.fill();
    };
    // every flower is drawn at its place and across the edges, so that the tiles join
    const all = (x: number, y: number, draw: (x: number, y: number) => void): void => {
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) draw(x + dx, y + dy);
    };
    for (let i = 0; i < 90; i++) {
      const [x, y, a] = [R() * 512, R() * 512, R() * 7];
      all(x, y, (px, py) => {
        g.strokeStyle = i % 2 ? '#1a6a5a' : '#b8862c';
        g.lineWidth = 5;
        g.beginPath();
        g.arc(px, py, 26, a, a + 3.6);
        g.stroke();
      });
    }
    for (const [n, r, petals, color, heart] of [[5, 74, 9, '#d8a028', '#a81828'], [7, 46, 7, '#b81c34', '#f0c858'], [10, 26, 6, '#2a7a8a', '#f4e4b0']] as const) {
      for (let i = 0; i < n; i++) all(R() * 512, R() * 512, (px, py) => bloom(px, py, r, petals, color, heart));
    }
  });
}

/** A queen as on a playing card. */
function queen(g: CanvasRenderingContext2D, W: number, H: number, suit: string, ink: string): void {
  g.fillStyle = '#c89a34';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#f8f2e0';
  g.fillRect(W * 0.06, H * 0.04, W * 0.88, H * 0.92);
  write(g, 'Q', W * 0.19, H * 0.13, H * 0.13, ink, W * 0.2, `700 ${H * 0.13}px Georgia, serif`);
  write(g, suit, W * 0.19, H * 0.24, H * 0.1, ink, W * 0.2);
  write(g, 'Q', W * 0.81, H * 0.87, H * 0.13, ink, W * 0.2, `700 ${H * 0.13}px Georgia, serif`);
  const at = (x: number, y: number, color: string, pts: number[]): void => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo((x + pts[0]) * W, (y + pts[1]) * H);
    for (let i = 2; i < pts.length; i += 2) g.lineTo((x + pts[i]) * W, (y + pts[i + 1]) * H);
    g.fill();
  };
  at(0.5, 0.56, ink, [-0.26, 0.32, -0.16, 0, 0.16, 0, 0.26, 0.32]); // the gown
  at(0.5, 0.56, '#e8b830', [-0.05, 0.32, -0.03, 0, 0.03, 0, 0.05, 0.32]);
  at(0.5, 0.42, '#6a3416', [-0.2, 0.16, -0.14, -0.08, 0.14, -0.08, 0.2, 0.16]); // hair
  g.fillStyle = '#f0b890';
  g.beginPath();
  g.ellipse(W * 0.5, H * 0.45, W * 0.11, H * 0.1, 0, 0, Math.PI * 2);
  g.fill();
  at(0.5, 0.33, '#e8b830', [-0.15, 0.04, -0.17, -0.1, -0.08, -0.03, 0, -0.12, 0.08, -0.03, 0.17, -0.1, 0.15, 0.04]); // crown
  write(g, suit, W * 0.5, H * 0.7, H * 0.09, '#f8f2e0', W * 0.2);
}

function fourQueens(b: WorldBuilder): void {
  const p = QUEENS_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#4a1240', '#d8a028', '#b81c34'], carpetMap: { map: flowers(), metres: 4.2 }, wall: 0xcbb68a, ceiling: 0xd8c8a0, ceilingGlow: 0x5a4a2a, light: 0xffdc96, felt: 0x1f6a3c,
    slots: { accent: '#ffd870', topper: 0xffc83a, rows: [-1, 1].map((s) => ({ x: s * 0.36, z: 1, count: 7, along: 'z' as const, facing: (s * Math.PI) / 2 })) },
    tables: [
      { game: 'blackjack', x: 9.5, z: -5, label: 'Four Queens Blackjack' },
      { game: 'blackjack', x: -9, z: -5, label: 'Four Queens Blackjack, the far pit' },
      { game: 'roulette', x: -8, z: 4, label: 'Four Queens Roulette' },
      { game: 'craps', x: 8, z: 4, label: 'Four Queens Craps' },
    ],
    tourists: [{ pts: round(hw, hd), prop: 'cig' }, { pts: [[-11.5, -1], [-4, -1]], prop: 'yard-drink' }],
    interior: { ceilingY: 4.8, ceil: 0x8a744a, trim: 0xd8ab3c, cove: 0xffe0a0, wainscot: 0x6a4a28, upperWall: 0xd8c8a0, columnWrap: 0xd8c8a0, seat: 0x6a1030, columns: false, chandeliers: false, sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'bar', side: 'south', u: -9, w: 8 }], keepOut: [[-3, 12, 9, 12], [7, 14, -12, -8]] },
  }, { wall: 0xd8c8a0, ceiling: 0xf0e4c0, carpet: ['#4a1240', '#d8a028', '#b81c34'], bg: '#3a0a2a', fg: '#ffd870', sub: 'hotel and casino' });
  // mirrors in long strips overhead, a row of bulbs down both sides of each
  const mirror = mat(0xe4ecf4, 0.06, 0.95, { emissive: 0x3a3428, emissiveIntensity: 0.6 });
  const bulb = basic(0xffefb8);
  const gold = mat(0xd8ab3c, 0.3, 0.85);
  const bulbs = new Merger();
  for (const x of [-9, 0, 9]) {
    b.box(x, 4.68, 0, 3, 0.06, hd * 2 - 3, mirror, false);
    for (const s of [-1.65, 1.65]) {
      b.box(x + s, 4.6, 0, 0.3, 0.14, hd * 2 - 3, gold, false);
      for (let z = 2 - hd; z < hd - 1.6; z += 0.55) bulbs.add(new THREE.SphereGeometry(0.075, 6, 4).translate(x + s, 4.55, z), bulb);
    }
  }
  // the chandeliers of white globes, in two tiers
  const globe = basic(0xfff4d8);
  for (const [x, z] of [[-4.5, -7], [-4.5, 0], [-4.5, 7], [4.5, -7], [4.5, 0], [4.5, 7]]) {
    bulbs.add(new THREE.CylinderGeometry(0.05, 0.05, 1, 6).translate(x, 4.4, z), gold);
    for (const [r, y, n] of [[0.75, 3.85, 10], [0.42, 4.25, 6]] as const) {
      bulbs.add(new THREE.TorusGeometry(r, 0.03, 5, 20).rotateX(Math.PI / 2).translate(x, y, z), gold);
      for (let k = 0; k < n; k++) bulbs.add(new THREE.SphereGeometry(0.13, 8, 6).translate(x + Math.cos((k / n) * Math.PI * 2) * r, y + 0.1, z + Math.sin((k / n) * Math.PI * 2) * r), globe);
    }
    bulbs.add(new THREE.SphereGeometry(0.2, 8, 6).translate(x, 3.8, z), globe);
  }
  bulbs.flush(b);
  // the four queens along the back wall
  for (const [x, suit, ink] of [[-1.5, '♠', '#14141c'], [2, '♥', '#b81c34'], [5.5, '♣', '#14141c'], [9, '♦', '#b81c34']] as const) {
    panel(b, x, 2.9, hd - 0.68, 2, 2.9, Math.PI, 110, (g, W, H) => queen(g, W, H, suit, ink));
  }
}

// ---------------------------------------------------------------- The D: the Long Bar with its white letters and row of screens, and the Vintage Vegas slots
const D_PLAN: Plan = { id: 'the-d', name: 'The D', hw: 15, hd: 11, H: 6.4, side: 'north', at: 10.5, outer: -16.5, more: { hall: D_HALL, along: 'z', games: ['blackjack', 'craps', 'roulette', 'blackjack', 'blackjack', 'roulette'], text: 'MORE GAMES', sub: 'tables  •  slots  •  race and sports' } };

function dCarpet(): THREE.CanvasTexture {
  return picture(256, 256, (g) => {
    g.fillStyle = '#7a1016';
    g.fillRect(0, 0, 256, 256);
    const R = dice(12);
    for (let i = 0; i < 140; i++) {
      g.strokeStyle = ['#b82430', '#4a080c', '#c8702a', '#2a1014'][Math.floor(R() * 4)];
      g.lineWidth = 3 + R() * 5;
      g.beginPath();
      g.arc(24 + R() * 208, 24 + R() * 208, 6 + R() * 16, R() * 7, R() * 7 + 2.6);
      g.stroke();
    }
  });
}

function theD(b: WorldBuilder): void {
  const p = D_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#7a1016', '#c8702a', '#2a1014'], carpetMap: { map: dCarpet(), metres: 3.4 }, wall: 0x2a2a30, ceiling: 0x1c1c22, ceilingGlow: 0x2a1c1c, light: 0xfff0e0, felt: 0x8a1420,
    slots: { accent: '#ff4a3a', topper: 0xff3a2a, rows: [-1, 1].map((s) => ({ x: s * 0.36 - 2, z: -1, count: 6, along: 'z' as const, facing: (s * Math.PI) / 2 })) },
    tables: [
      { game: 'blackjack', x: 9.5, z: -4, label: 'The D Blackjack' },
      { game: 'roulette', x: -9, z: -4, label: 'The D Roulette' },
      { game: 'craps', x: 7, z: 2.5, label: 'The D Craps' },
    ],
    tourists: [{ pts: round(hw, hd), prop: 'yard-drink' }],
    interior: { ceilingY: 5.2, ceil: 0x18181e, trim: 0xc81820, cove: 0xffffff, wainscot: 0x26262e, upperWall: 0x8a1418, columnWrap: 0x26262e, seat: 0xa01218, columns: false, chandeliers: false, sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'bar', side: 'south', u: 0, w: 20 }], keepOut: [[-15, -12, -9, 6], [7, 14, -11, -7]] },
  }, { wall: 0x8a1418, ceiling: 0x1c1c22, carpet: ['#7a1016', '#c8702a', '#2a1014'], bg: '#14141a', fg: '#ff3a2a', sub: 'Las Vegas' });
  // the Long Bar's name over a row of screens
  panel(b, 0, 4.55, hd - 0.72, 11, 1, Math.PI, 70, (g, W, H) => {
    g.fillStyle = '#101014';
    g.fillRect(0, 0, W, H);
    g.shadowColor = '#cfe8ff';
    g.shadowBlur = 14;
    write(g, 'L O N G   B A R   at the  D', W / 2, H * 0.52, H * 0.66, '#f4fbff', W - 30, `300 ${H * 0.66}px system-ui, sans-serif`);
  });
  for (let i = -5; i <= 5; i++) {
    panel(b, i * 1.75, 3.55, hd - 0.7, 1.6, 0.92, Math.PI, 80, (g, W, H) => {
      const k = (i + 5) % 3;
      g.fillStyle = ['#1f7a2e', '#1a3a8a', '#a86a24'][k];
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#e8f4e8';
      g.lineWidth = 2;
      g.strokeRect(6, 6, W - 12, H * 0.66);
      for (let n = 0; n < 9; n++) {
        g.fillStyle = n % 2 ? '#ffffff' : '#d81e2a';
        g.fillRect(12 + ((n * 37 + i * 11 + 120) % (W - 28)), 12 + ((n * 23) % (H * 0.5)), 4, 9);
      }
      g.fillStyle = '#05070c';
      g.fillRect(0, H * 0.76, W, H * 0.24);
      write(g, ['KICKOFF', 'LIVE', 'FINAL'][k], W / 2, H * 0.88, H * 0.18, '#ffd870', W - 10);
    });
  }
  // Vintage Vegas: the welcome diamond, the script and a frame of bulbs over the old machines' wall
  panel(b, -hw + 0.92, 3.5, -1.5, 9, 2, Math.PI / 2, 70, (g, W, H) => {
    g.fillStyle = '#141014';
    g.fillRect(0, H * 0.12, W, H * 0.76);
    g.fillStyle = '#ffe9a0';
    for (let x = 10; x < W; x += 24) for (const y of [H * 0.15, H * 0.85]) {
      g.beginPath();
      g.arc(x, y, 6, 0, 7);
      g.fill();
    }
    g.fillStyle = '#fff6e0';
    g.strokeStyle = '#d8a020';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(W * 0.17, H * 0.04);
    g.lineTo(W * 0.31, H * 0.5);
    g.lineTo(W * 0.17, H * 0.96);
    g.lineTo(W * 0.03, H * 0.5);
    g.closePath();
    g.fill();
    g.stroke();
    write(g, 'WELCOME', W * 0.17, H * 0.4, H * 0.15, '#1a2a9a', W * 0.2);
    write(g, 'TO', W * 0.17, H * 0.6, H * 0.12, '#c81e1e', W * 0.1);
    write(g, 'Vintage Vegas', W * 0.64, H * 0.42, H * 0.34, '#ffd83a', W * 0.62, `italic 700 ${H * 0.34}px Georgia, serif`);
    write(g, 'S L O T S', W * 0.66, H * 0.7, H * 0.18, '#ffffff', W * 0.4);
  });
}

// ---------------------------------------------------------------- Fremont: the carpet of broken shards, the wooden race and sports book, and the food hall
const FREMONT_PLAN: Plan = { id: 'fremont-casino', name: 'Fremont', hw: 15, hd: 12, H: 6, side: 'south', at: -10.5, outer: 17.6, more: { hall: FREMONT_HALL, along: 'x', games: ['blackjack', 'roulette', 'craps', 'blackjack', 'blackjack', 'blackjack', 'craps', 'roulette', 'blackjack', 'blackjack'], text: 'MORE GAMES', sub: 'tables  •  slots  •  race and sports' } };

function shards(): THREE.CanvasTexture {
  return picture(512, 512, (g) => {
    const R = dice(77);
    g.fillStyle = '#3a2440';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const [x, y, a, long] = [R() * 512, R() * 512, (Math.floor(R() * 4) * Math.PI) / 4 + 0.3, 26 + R() * 60];
      g.fillStyle = ['#d8402a', '#e8862c', '#8a8694', '#6a2a6a', '#b0283c', '#c8c0c8'][Math.floor(R() * 6)];
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        g.beginPath();
        g.moveTo(x + dx, y + dy);
        g.lineTo(x + dx + Math.cos(a) * long, y + dy + Math.sin(a) * long);
        g.lineTo(x + dx + Math.cos(a + 0.35) * long * 0.7, y + dy + Math.sin(a + 0.35) * long * 0.7);
        g.fill();
      }
    }
  });
}

function fremontCasino(b: WorldBuilder): void {
  const p = FREMONT_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#3a2440', '#d8402a', '#e8862c'], carpetMap: { map: shards(), metres: 4 }, wall: 0x8a6a4a, ceiling: 0xf0ece4, ceilingGlow: 0x4a3a6a, light: 0xe8d8ff, felt: 0x1a4a8a,
    slots: { accent: '#b080ff', topper: 0x9a60ff, rows: [-1, 1].map((s) => ({ x: s * 0.36 - 1, z: 1, count: 6, along: 'z' as const, facing: (s * Math.PI) / 2 })) },
    tables: [
      { game: 'blackjack', x: -9.5, z: 5, label: 'Fremont Blackjack' },
      { game: 'roulette', x: 7, z: 5.5, label: 'Fremont Roulette' },
      { game: 'craps', x: 8, z: 0, label: 'Fremont Craps' },
    ],
    tourists: [{ pts: [[-11.5, -5.5], [11.5, -5.5], [11.5, 8.5], [-11.5, 8.5]], prop: 'bag' }],
    interior: { ceilingY: 4.6, ceil: 0xe8e2da, trim: 0xb8b0c0, cove: 0x9a6aff, wainscot: 0x4a2c18, upperWall: 0x8a6a4a, columnWrap: 0x4a2c18, seat: 0x5a3418, columns: false, chandeliers: false, sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'sportsbook', side: 'west', u: -3, w: 9 }, { kind: 'bar', side: 'east', u: -1, w: 10 }], keepOut: [[-4, 14, -12, -6.5], [-14, -7, 8, 12]] },
  }, { wall: 0x8a6a4a, ceiling: 0xf0ece4, carpet: ['#3a2440', '#d8402a', '#e8862c'], bg: '#1a0c2a', fg: '#ff8a5a', sub: 'hotel and casino' });
  // the food hall at the back: a checked floor, a long counter under white globe lamps, its red name on the wall
  const check = picture(128, 128, (g) => {
    g.fillStyle = '#e8e4da';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#4a4648';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(64, 64);
    g.lineTo(0, 128);
    g.moveTo(128, 0);
    g.lineTo(64, 64);
    g.lineTo(128, 128);
    g.fill();
  });
  check.repeat.set(12, 4);
  const tiles = mesh(new THREE.PlaneGeometry(18, 5.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: check, roughness: 0.4 }), 5, 0.045, -hd + 2.9);
  b.add(tiles);
  b.box(5, 0, -hd + 2.6, 11, 1.05, 0.9, mat(0x6a4224, 0.55, 0.05), true);
  b.box(5, 1.05, -hd + 2.6, 11.3, 0.08, 1.1, mat(0xe8e4dc, 0.25, 0.2), false);
  for (const x of [-0.6, 1.4, 8.6, 10.6]) {
    b.box(x, 3.25, -hd + 3.1, 0.03, 1.35, 0.03, mat(0x14141a, 0.5, 0.5), false);
    b.add(mesh(new THREE.SphereGeometry(0.24, 14, 10), basic(0xfff8ea), x, 3.04, -hd + 3.1));
  }
  panel(b, 5, 3.9, -hd + 0.68, 6, 1.3, 0, 90, (g, W, H) => {
    g.fillStyle = '#14100e';
    g.fillRect(0, 0, W, H);
    g.shadowColor = '#ff3a2a';
    g.shadowBlur = 16;
    write(g, 'Food Hall', W / 2, H * 0.54, H * 0.74, '#ff4a34', W - 30, `italic 700 ${H * 0.74}px Georgia, serif`);
  });
  for (const [x, items] of [[1, ['HOT DOGS', 'FOOTLONG  $9', 'CHILI DOG  $8']], [5, ['CHICKEN', 'TENDERS  $11', 'WINGS  $12']], [9, ['SHAKES', 'VANILLA  $7', 'CHOCOLATE  $7']]] as const) {
    panel(b, x, 2.35, -hd + 0.68, 3.2, 1.4, 0, 90, (g, W, H) => {
      g.fillStyle = '#1c1c20';
      g.fillRect(0, 0, W, H);
      items.forEach((t, i) => write(g, t, W / 2, H * (0.22 + i * 0.3), H * (i ? 0.17 : 0.22), i ? '#f4f0e4' : '#ffc84a', W - 20));
    });
  }
  b.shopSpots.push({ kind: 'store', catalog: 'fse-grill', position: new THREE.Vector3(5, 0, -hd + 3.9), radius: 2.6, label: 'Fremont Food Hall', hint: 'hot dogs at any hour' });
}

// ---------------------------------------------------------------- Golden Gate: 1906, the sepia photographs, the first telephone, the dancing dealers and the last Sigma Derby
const GATE_PLAN: Plan = { id: 'golden-gate', name: 'Golden Gate', hw: 10, hd: 9, H: 5.4, side: 'north', at: 5.5, outer: -14.7, more: { hall: GATE_HALL, along: 'z', games: ['craps', 'blackjack', 'blackjack', 'roulette'], text: 'MORE GAMES', sub: 'since 1906' } };

function scrolls(): THREE.CanvasTexture {
  return picture(256, 256, (g) => {
    g.fillStyle = '#4a0a10';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#b8862c';
    g.lineWidth = 6;
    for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) {
      for (const [r, a] of [[52, 0], [34, 2.2], [18, 4.4]]) {
        g.beginPath();
        g.arc(x, y, r, a, a + 4.6);
        g.stroke();
      }
    }
    g.fillStyle = '#d8a840';
    for (const [x, y] of [[128, 0], [0, 128], [256, 128], [128, 256]]) {
      g.beginPath();
      g.arc(x, y, 14, 0, 7);
      g.fill();
    }
  });
}

/** An old photograph in a dark frame: the two-story hotel as it stood, or its street. */
function sepia(g: CanvasRenderingContext2D, W: number, H: number, line: string, kind: number): void {
  g.fillStyle = '#2a160a';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#d8c49a';
  g.fillRect(W * 0.05, H * 0.07, W * 0.9, H * 0.86);
  g.fillStyle = '#b89a6a';
  g.fillRect(W * 0.08, H * 0.1, W * 0.84, H * 0.62);
  g.fillStyle = '#8a6a44';
  g.fillRect(W * 0.08, H * 0.6, W * 0.84, H * 0.12);
  g.fillStyle = '#e4d4ac';
  g.fillRect(W * (kind ? 0.14 : 0.24), H * 0.26, W * (kind ? 0.34 : 0.56), H * 0.36);
  if (kind) g.fillRect(W * 0.56, H * 0.34, W * 0.3, H * 0.28);
  g.fillStyle = '#4a3420';
  for (let x = 0.3; x < 0.76; x += 0.09) for (const y of [0.31, 0.46]) g.fillRect(W * x, H * y, W * 0.04, H * 0.09);
  for (const x of [0.16, 0.2, 0.72, 0.83]) g.fillRect(W * x, H * 0.54, W * 0.025, H * 0.14);
  write(g, line, W / 2, H * 0.83, H * 0.11, '#3a2410', W * 0.84, `italic 700 ${H * 0.11}px Georgia, serif`);
}

function goldenGate(b: WorldBuilder): void {
  const p = GATE_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#4a0a10', '#b8862c', '#d8a840'], carpetMap: { map: scrolls(), metres: 2.6 }, wall: 0x6a2a1a, ceiling: 0xd8cca8, ceilingGlow: 0x4a3a20, light: 0xffc870, felt: 0x176034,
    slots: { accent: '#ffc860', topper: 0xe8a030, rows: [{ x: -5, z: 1.5, count: 4, along: 'z', facing: Math.PI / 2 }] },
    tables: [
      { game: 'blackjack', x: 4.5, z: -2.5, label: 'Golden Gate Blackjack, dancing dealers' },
      { game: 'blackjack', x: -3.5, z: -3.5, label: 'Golden Gate Blackjack' },
    ],
    tourists: [{ pts: [[-6.5, -0.5], [6.5, -0.5], [6.5, 1], [-6.5, 1]], prop: 'cig' }],
    interior: { ceilingY: 4.3, ceil: 0xc8b890, trim: 0x8a6a2a, cove: 0xffc870, wainscot: 0x3a1e10, upperWall: 0x6a2a1a, columnWrap: 0x3a1e10, seat: 0x5a1010, fill: 0.35, columns: false, chandeliers: false, cashier: true, atm: false, sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'bar', side: 'east', u: 2, w: 7 }], keepOut: [[-4, 4, 1.8, 8], [2, 7, -9, -5], [-9.5, -6.5, -8.5, 8.5], [0, 9, -1, 1.5]] },
  }, { wall: 0x6a2a1a, ceiling: 0xd8cca8, carpet: ['#4a0a10', '#b8862c', '#d8a840'], bg: '#2a0e08', fg: '#ffd870', sub: 'since 1906' });
  const wood = mat(0x4a2610, 0.5, 0.1);
  const brass = mat(0xc89a34, 0.3, 0.85);
  // the Sigma Derby: an eight sided table with five horses on their rails under glass, and the red marquee overhead
  const [dx, dz] = [0, 4.6];
  b.add(mesh(new THREE.CylinderGeometry(1.95, 1.7, 0.75, 8), wood, dx, 0.375, dz));
  b.add(mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.12, 8), brass, dx, 0.8, dz));
  b.add(mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.06, 8), mat(0x1f7a3a, 0.8), dx, 0.89, dz));
  b.collider(dx - 1.8, dx + 1.8, dz - 1.8, dz + 1.8, 0, 1, true);
  for (let i = 0; i < 5; i++) {
    const r = 0.45 + i * 0.27;
    b.add(mesh(new THREE.TorusGeometry(r, 0.018, 4, 40).rotateX(Math.PI / 2), mat(0xf0e8d0, 0.6), dx, 0.93, dz));
    const a = i * 1.9 + 0.6;
    const horse = mat([0xd81e2a, 0xf4f4f0, 0x2a5ac8, 0xe8b830, 0x14141a][i], 0.5, 0.1);
    const [hx, hz] = [dx + Math.cos(a) * r, dz + Math.sin(a) * r];
    const body = mesh(new THREE.BoxGeometry(0.26, 0.11, 0.1), horse, hx, 1.08, hz);
    const neck = mesh(new THREE.BoxGeometry(0.07, 0.15, 0.08), horse, hx - Math.sin(a) * 0.14, 1.17, hz + Math.cos(a) * 0.14);
    body.rotation.y = neck.rotation.y = -a - Math.PI / 2;
    b.add(body);
    b.add(neck);
  }
  b.add(mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.55, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe8f0, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }), dx, 1.2, dz));
  b.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.8, 8), brass, dx, 1.8, dz));
  b.add(mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.62, 4).rotateY(Math.PI / 4), mat(0xb8141c, 0.4, 0.2, { emissive: 0x6a080c, emissiveIntensity: 0.6 }), dx, 2.98, dz));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    panel(b, dx + Math.sin(a) * 1.11, 2.98, dz + Math.cos(a) * 1.11, 1.9, 0.5, a, 130, (g, W, H) => {
      g.fillStyle = '#fff2c0';
      g.fillRect(0, 0, W, H);
      write(g, 'SIGMA DERBY', W / 2, H * 0.55, H * 0.58, '#b8141c', W - 16, `italic 900 ${H * 0.58}px Georgia, serif`);
    });
  }
  b.gamblingSpots.push({ id: `${p.id}-derby`, casinoName: p.name, gameType: 'slots', position: new THREE.Vector3(dx, 0, dz - 2.4), label: 'Golden Gate Sigma Derby' });
  // the stage behind the pit where the dealers dance
  for (const [x, z] of [[7.2, -3.6]]) {
    b.add(mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.4, 16), mat(0x14141a, 0.4, 0.4), x, 0.2, z));
    b.add(mesh(new THREE.TorusGeometry(0.76, 0.035, 6, 32).rotateX(Math.PI / 2), basic(0x6ab8ff), x, 0.4, z));
    b.crowd.performers.push({ kind: 'showgirl', x, z, y: 0.4, facing: -Math.PI / 2 });
  }
  // the old photographs and the first telephone
  for (const [x, line, kind] of [[-6, 'Hotel Nevada, 1906', 0], [-2.2, 'Fremont Street, 1920s', 1], [2.2, 'Sal Sagev, 1955', 0], [6, 'Golden Gate', 1]] as const) {
    panel(b, x, 3, hd - 0.92, 2.6, 1.8, Math.PI, 110, (g, W, H) => sepia(g, W, H, line, kind));
  }
  b.box(-8.6, 0, 6.6, 0.9, 1.05, 0.9, wood, true);
  b.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 12), mat(0x14141a, 0.3, 0.6), -8.6, 1.09, 6.6));
  b.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), mat(0x14141a, 0.3, 0.6), -8.6, 1.32, 6.6));
  b.add(mesh(new THREE.ConeGeometry(0.12, 0.14, 12, 1, true).rotateZ(-Math.PI / 2), brass, -8.46, 1.52, 6.6));
  b.add(mesh(new THREE.BoxGeometry(0.8, 0.85, 0.8), new THREE.MeshStandardMaterial({ color: 0xcfe8f0, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false }), -8.6, 1.48, 6.6));
  panel(b, -hw + 0.92, 2.4, 6.6, 1.8, 0.8, Math.PI / 2, 110, (g, W, H) => {
    g.fillStyle = '#2a160a';
    g.fillRect(0, 0, W, H);
    write(g, 'TELEPHONE No. 1', W / 2, H * 0.36, H * 0.26, '#ffd870', W - 16, `700 ${H * 0.26}px Georgia, serif`);
    write(g, 'The first in Las Vegas rang here.', W / 2, H * 0.72, H * 0.17, '#f4ecd8', W - 16);
  });
  // the shrimp cocktail counter the house is known for
  b.box(-8.7, 0, -5, 0.9, 1.05, 3.6, wood, true);
  b.box(-8.7, 1.05, -5, 1.05, 0.07, 3.8, mat(0xe8e4dc, 0.25, 0.2), false);
  for (let z = -6.4; z <= -3.6; z += 0.55) {
    b.add(mesh(new THREE.CylinderGeometry(0.13, 0.06, 0.26, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8f4f8, roughness: 0.04, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), -8.55, 1.26, z));
    b.add(mesh(new THREE.TorusGeometry(0.11, 0.04, 6, 10, 4.2).rotateX(Math.PI / 2), mat(0xf07a50, 0.5, 0, { emissive: 0x5a2010, emissiveIntensity: 0.4 }), -8.55, 1.38, z));
  }
  panel(b, -hw + 0.92, 2.6, -5, 3.6, 1.1, Math.PI / 2, 100, (g, W, H) => {
    g.fillStyle = '#7a0c10';
    g.fillRect(0, 0, W, H);
    write(g, 'SHRIMP COCKTAIL', W / 2, H * 0.38, H * 0.34, '#ffe0a0', W - 20, `900 ${H * 0.34}px Georgia, serif`);
    write(g, 'on the house menu since 1959', W / 2, H * 0.74, H * 0.18, '#ffffff', W - 20);
  });
  b.shopSpots.push({ kind: 'store', catalog: 'fse-shrimp', position: new THREE.Vector3(-7.4, 0, -5), radius: 2.2, label: 'Golden Gate Deli', hint: 'the shrimp cocktail' });
}

// ---------------------------------------------------------------- Plaza: the bingo room behind its big lit letters, the red quilted chairs and the pink coves
const PLAZA_PLAN: Plan = { id: 'plaza', name: 'Plaza', hw: 15, hd: 12, H: 7, side: 'east', at: 7, outer: 23.2, more: { hall: PLAZA_HALL, along: 'x', games: ['blackjack', 'roulette', 'craps', 'blackjack', 'blackjack', 'craps', 'roulette', 'blackjack'], text: 'MAIN FLOOR', sub: 'tables  •  slots  •  race and sports' } };

function medallions(): THREE.CanvasTexture {
  return picture(256, 256, (g) => {
    g.fillStyle = '#7a1420';
    g.fillRect(0, 0, 256, 256);
    for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) {
      for (const [r, color] of [[62, '#c8742a'], [48, '#2a1a3a'], [34, '#d8a030'], [20, '#a81c2a'], [8, '#f0d080']] as const) {
        g.fillStyle = color;
        g.beginPath();
        for (let k = 0; k <= 16; k++) {
          const rr = k % 2 ? r * 0.82 : r;
          g.lineTo(x + Math.cos((k * Math.PI) / 8) * rr, y + Math.sin((k * Math.PI) / 8) * rr);
        }
        g.fill();
      }
    }
  });
}

function plaza(b: WorldBuilder): void {
  const p = PLAZA_PLAN;
  const { hw, hd } = p;
  casino(b, p, {
    carpet: ['#7a1420', '#c8742a', '#d8a030'], carpetMap: { map: medallions(), metres: 3 }, wall: 0x5a1830, ceiling: 0x3a1020, ceilingGlow: 0x3a1430, light: 0xffc0b0, felt: 0x176034,
    slots: { accent: '#ff5ac0', topper: 0xff4ab0, rows: [-1, 1].map((s) => ({ x: 2, z: s * 0.36 - 1, count: 7, along: 'x' as const, facing: s > 0 ? 0 : Math.PI })) },
    tables: [
      { game: 'blackjack', x: 8, z: 7, label: 'Plaza Blackjack' },
      { game: 'roulette', x: 0, z: 6, label: 'Plaza Roulette' },
      { game: 'craps', x: 9, z: -6.5, label: 'Plaza Craps' },
    ],
    tourists: [{ pts: [[-2.5, -4.5], [11.5, -4.5], [11.5, 3], [-2.5, 3]], prop: 'cig' }],
    interior: { ceilingY: 5.4, ceil: 0x3a1020, trim: 0xd8a030, cove: 0xff50a0, wainscot: 0x3a1418, upperWall: 0x5a1830, columnWrap: 0x3a1418, seat: 0x9a1418, columns: false, chandeliers: false, sportsbook: false, highLimit: false, bar: false, wallFixtures: [{ kind: 'bar', side: 'north', u: 6, w: 8 }], keepOut: [[-15, -3.6, -12, 6], [11, 15, 4, 10]] },
  }, { wall: 0x5a1830, ceiling: 0x3a1020, carpet: ['#7a1420', '#c8742a', '#d8a030'], bg: '#3a0820', fg: '#ff6a8a', sub: 'hotel and casino' });
  // the bingo room: a pale floor, rows of tables with their screens, the board of called numbers and the counter
  b.add(mesh(new THREE.PlaneGeometry(10.6, 16).rotateX(-Math.PI / 2), mat(0xc8c0b0, 0.9), -hw + 5.6, 0.05, -3.4));
  const desk = mat(0x2a2024, 0.5, 0.1);
  const screen = picture(64, 48, (g) => {
    g.fillStyle = '#10205a';
    g.fillRect(0, 0, 64, 48);
    for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) {
      g.fillStyle = (c * 3 + r * 5) % 7 < 2 ? '#ffd83a' : '#e8ecf8';
      g.fillRect(5 + c * 11, 5 + r * 10, 9, 8);
    }
  }, false);
  const lit = new THREE.MeshBasicMaterial({ map: screen });
  for (const z of [-8, -4.8, -1.6, 1.6]) {
    for (const x of [-11.8, -7.2]) {
      b.box(x, 0.68, z, 3.6, 0.07, 0.75, desk, false);
      b.box(x, 0, z, 3.4, 0.68, 0.1, desk, false);
      b.collider(x - 1.8, x + 1.8, z - 0.38, z + 0.38, 0, 0.76, true);
      for (const dx of [-1.2, 0, 1.2]) {
        const o = mesh(new THREE.PlaneGeometry(0.55, 0.4), lit, x + dx, 1.02, z - 0.12);
        o.rotation.x = -0.18;
        b.add(o);
        b.box(x + dx, 0.45, z + 0.72, 0.55, 0.1, 0.5, mat(0x9a1418, 0.6), false);
        b.box(x + dx, 0.55, z + 0.95, 0.55, 0.6, 0.08, mat(0x9a1418, 0.6), false);
      }
    }
  }
  panel(b, -hw + 0.68, 3.2, -3.4, 9, 3.2, Math.PI / 2, 60, (g, W, H) => {
    g.fillStyle = '#0a0a14';
    g.fillRect(0, 0, W, H);
    for (let r = 0; r < 5; r++) {
      write(g, 'BINGO'[r], W * 0.035, H * (0.1 + r * 0.2), H * 0.14, '#ffd83a', W * 0.05);
      for (let c = 0; c < 15; c++) {
        const n = r * 15 + c + 1;
        write(g, String(n), W * (0.1 + c * 0.062), H * (0.1 + r * 0.2), H * 0.11, (n * 17) % 23 < 7 ? '#ffffff' : '#3a3a5a', W * 0.055);
      }
    }
  });
  const gold = mat(0xd8a030, 0.3, 0.85);
  for (const z of [-11, 4.6]) b.box(-4.2, 0, z, 0.5, 4.2, 0.5, gold, true);
  b.box(-4.2, 4.2, -3.2, 0.5, 1.2, 16.1, mat(0xf0ece4, 0.7), false);
  panel(b, -3.9, 4.8, -3.2, 7, 1.15, Math.PI / 2, 90, (g, W, H) => {
    g.fillStyle = '#f0ece4';
    g.fillRect(0, 0, W, H);
    g.shadowColor = '#ffd870';
    g.shadowBlur = 18;
    write(g, 'B I N G O', W / 2, H * 0.54, H * 0.86, '#5a5664', W - 20);
  });
  b.box(-12.4, 0, 4.6, 4, 1.1, 0.8, mat(0x4a1a28, 0.5, 0.1), true);
  b.box(-12.4, 1.1, 4.6, 4.2, 0.07, 1, gold, false);
  panel(b, -12.4, 2.2, 5.05, 3.4, 0.7, Math.PI, 90, (g, W, H) => {
    g.fillStyle = '#3a0820';
    g.fillRect(0, 0, W, H);
    write(g, 'BINGO CARDS AND DAUBERS', W / 2, H * 0.54, H * 0.5, '#ffd870', W - 16);
  });
  b.shopSpots.push({ kind: 'store', catalog: 'fse-bingo', position: new THREE.Vector3(-12.4, 0, 3.4), radius: 2.2, label: 'Plaza Bingo Counter', hint: 'cards, daubers, nachos' });
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const budget = (thousands: number, geometryMB: number) => ({ vertices: thousands * 1000, geometryMB, canvasMB: 60 });
  return [
    ...insideDistrict(registry, CIRCA, [circa], budget(180, 11)),
    ...insideDistrict(registry, FOUR_QUEENS, [fourQueens], budget(175, 10)),
    ...insideDistrict(registry, THE_D, [theD], budget(186, 11)),
    ...insideDistrict(registry, FREMONT_CASINO, [fremontCasino], budget(194, 12)),
    ...insideDistrict(registry, GOLDEN_GATE, [goldenGate], budget(100, 6)),
    ...insideDistrict(registry, PLAZA, [plaza], budget(192, 12)),
  ];
}
