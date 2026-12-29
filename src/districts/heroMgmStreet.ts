// The MGM Grand's wall along the Boulevard, at the walk: Level Up's glass front with its lit games behind it, show windows, a canopy with lamps the whole
// way, and tall show screens on the stone above. Level Up is a real door (F); the show windows are only windows.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import '../world/realShopCatalogs';
import { Beams, Glow, lit, mesh, slab, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, SANS, SERIF, Sheet, boards, fill, glass, shop, type } from './placeKit.ts';
import type { Board, V3 } from './placeKit.ts';

/** The stone wall stands at x 23; its glass stands this far west. The big sign's legs are at x 20.2, z 1441 to 1447: there is room to walk between. */
const FACE = 22;
const WALL = 23;
/** South of `from` nothing of this front: the parking drive comes out through the wall at z 1402 to 1407 (way 1248118425), and has its own frame. */
const Z = { from: 1408.4, level: 1428, to: 1471 } as const;
const DRIVE = [1400.6, 1408.4] as const;
const TALL = 4.6;

/** A flat piece that looks west over the Boulevard. */
const west = (x: number, z0: number, z1: number, y0: number, y1: number): [V3, V3, V3, V3] => [[x, y1, z0], [x, y1, z1], [x, y0, z1], [x, y0, z0]];

/** Level Up's room: rows of lit game screens, a long bar. */
function games(g: Ctx, w: number, h: number, dark: boolean): void {
  const room = g.createLinearGradient(0, 0, 0, h);
  room.addColorStop(0, dark ? '#3a1466' : '#2c3144');
  room.addColorStop(1, dark ? '#12082a' : '#171a24');
  g.fillStyle = room;
  g.fillRect(0, 0, w, h);
  const hue = ['#ff3f9a', '#37d2ff', '#ffc93a', '#6bff8a', '#a06bff'];
  const m = h / TALL;
  g.globalAlpha = dark ? 1 : 0.62;
  for (let i = 0, x = 0.5; x * m < w - m; i++, x += 1.5) {
    fill(g, '#0c0d14', x * m, h - 2.1 * m, 1.05 * m, 2 * m);
    fill(g, hue[i % 5], (x + 0.14) * m, h - 1.85 * m, 0.77 * m, 0.62 * m);
    fill(g, hue[(i + 2) % 5], x * m, h - 2.22 * m, 1.05 * m, 0.13 * m);
    fill(g, '#d8dce6', (x + 0.2) * m, h - 1.02 * m, 0.64 * m, 0.07 * m);
  }
  for (let i = 0, x = 0.9; x * m < w - m; i++, x += 3.2) fill(g, hue[(i + 3) % 5], x * m, 0.7 * m, 2.1 * m, 0.09 * m);
  g.globalAlpha = 1;
  for (let x = 0; x <= w; x += 2.25 * m) fill(g, '#15171c', x - 0.05 * m, 0, 0.1 * m, h);
  fill(g, '#15171c', 0, 0, w, 0.1 * m);
  fill(g, '#15171c', 0, h * 0.24, w, 0.07 * m);
  fill(g, '#15171c', 0, h - 0.14 * m, w, 0.14 * m);
}

const show = (top: string, bottom: string, lines: readonly [string, number, string][]) => (g: Ctx, w: number, h: number): void => {
  const wash = g.createLinearGradient(0, 0, w * 0.5, h);
  wash.addColorStop(0, top);
  wash.addColorStop(1, bottom);
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.13)';
  g.lineWidth = w * 0.02;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.arc(w * 0.5, h * 0.62, w * (0.16 + i * 0.13), Math.PI * 1.08, Math.PI * 1.92);
    g.stroke();
  }
  for (const [text, at, color] of lines) type(g, text, w / 2, h * at, w * 0.84, h * 0.13, { font: text.length < 4 ? SERIF : HEAVY, color });
};

export function* mgmStreet(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const dark = std(b, { color: 0x1d2024, roughness: 0.45, metalness: 0.5 });
  const stone = std(b, { color: 0xcabfa8, roughness: 0.85 });
  const gold = lit(b, { color: 0xb8923a, emissive: 0xffc860, roughness: 0.35, metalness: 0.5 }, 0.02, 0.5);
  const windows = new Sheet(b, 2048, true);
  const signs = new Sheet(b, 1024, false);

  // the shallow glass front, its plinth, and stone posts between the bays
  slab(b, FACE + 0.06, WALL + 0.1, y0, y0 + TALL + 0.5, Z.from, Z.to, dark);
  b.collider(FACE, WALL + 0.2, Z.from, Z.to, y0, y0 + TALL + 0.5, true);
  const level = windows.cell((Z.level - Z.from) * 34, TALL * 34, games);
  windows.quad(level, ...west(FACE, Z.from, Z.level, y0 + 0.05, y0 + TALL));
  const door = windows.cell(4.4 * 40, 3.3 * 40, glass({ goods: 'counter', metres: 4.4, tall: 3.3, door: 0.5, room: '#b06bff', paint: ['#4a1f82', '#37d2ff', '#ff3f9a'] }));
  windows.quad(door, ...west(FACE - 0.05, 1414.3, 1418.7, y0 + 0.05, y0 + 3.35));
  const cases = [
    windows.cell(8 * 34, TALL * 34, glass({ goods: 'clothes', metres: 8, tall: TALL, room: '#ffe2ae', paint: ['#1c5a4a', '#d8b04a', '#e8e2d6', '#7a1f2a'] })),
    windows.cell(8 * 34, TALL * 34, glass({ goods: 'shelves', metres: 8, tall: TALL, room: '#ffe2ae', paint: ['#d8b04a', '#1c5a4a', '#c8a26a', '#e8e2d6'] })),
  ];
  for (let i = 0; i < 5; i++) {
    const z = Z.level + 0.3 + i * 8.6;
    windows.quad(cases[i % 2], ...west(FACE, z + 0.3, z + 8.3, y0 + 0.05, y0 + TALL));
  }
  for (let i = 0; i <= 5; i++) {
    const z = Z.level + 0.3 + i * 8.6;
    slab(b, FACE - 0.22, FACE + 0.3, y0, y0 + TALL + 0.5, z - 0.3, z + 0.3, stone);
  }
  yield 'mgm street glass';

  // the canopy, its gold edge and its lamps
  slab(b, FACE - 1.7, FACE + 0.1, y0 + TALL + 0.35, y0 + TALL + 0.7, Z.from - 0.4, Z.to + 0.2, dark);
  slab(b, FACE - 1.78, FACE - 1.68, y0 + TALL + 0.3, y0 + TALL + 0.78, Z.from - 0.4, Z.to + 0.2, gold);
  const glow = new Glow();
  const warm = new THREE.Color(0xffd9a0);
  for (let z = Z.from + 1; z < Z.to; z += 2.4) glow.point(FACE - 0.9, y0 + TALL + 0.3, z, warm);
  glow.build(b);
  const stays = new Beams();
  for (let z = Z.from + 2; z < Z.to; z += 8.6) stays.add(new THREE.Vector3(FACE - 1.5, y0 + TALL + 0.7, z), new THREE.Vector3(WALL, y0 + TALL + 3.1, z), 0.07);
  stays.build(b, dark);

  // the parking drive's own frame: stone posts, a lintel with a striped bar, and concrete sides and a lit ceiling as far as the drive runs under the hotel
  const concrete = std(b, { color: 0x8f8b84, roughness: 0.95 });
  for (const z of DRIVE) slab(b, FACE - 0.3, WALL + 0.3, y0, y0 + 5.6, z - 0.4, z + 0.4, stone);
  slab(b, FACE - 0.4, WALL + 0.3, y0 + 4.5, y0 + 5.6, DRIVE[0], DRIVE[1], stone);
  const stripes = signs.cell(300, 14, (g: Ctx, w: number, h: number) => {
    fill(g, '#e8b81c', 0, 0, w, h);
    for (let i = 0; i < 20; i += 2) fill(g, '#1a1a1c', (i * w) / 20, 0, w / 20, h);
  });
  signs.quad(stripes, ...west(FACE - 0.42, DRIVE[0] + 0.4, DRIVE[1] - 0.4, y0 + 4.5, y0 + 4.8));
  const lamp = lit(b, { color: 0xf2efe4, emissive: 0xfff0cc }, 0.5, 1.1);
  const [ax, az, cx, cz] = [WALL, 1404.1, 46, 1398.6];
  const long = Math.hypot(cx - ax, cz - az);
  const turn = Math.atan2(az - cz, cx - ax);
  const [mx, mz] = [(ax + cx) / 2, (az + cz) / 2];
  mesh(b, new THREE.BoxGeometry(long, 0.2, 7.4).rotateY(turn), concrete, mx, y0 + 4.7, mz);
  for (const s of [-1, 1]) {
    const [ox, oz] = [Math.sin(turn) * 3.4 * s, Math.cos(turn) * 3.4 * s];
    mesh(b, new THREE.BoxGeometry(long, 4.6, 0.25).rotateY(turn), concrete, mx + ox, y0 + 2.3, mz + oz);
    for (let i = 0; i < 24; i++) {
      const [x, z] = [ax + ((cx - ax) * (i + 0.5)) / 24 + ox, az + ((cz - az) * (i + 0.5)) / 24 + oz];
      b.collider(x - 0.6, x + 0.6, z - 0.2, z + 0.2, y0, y0 + 4.6, true);
    }
  }
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5;
    mesh(b, new THREE.BoxGeometry(2.2, 0.08, 0.35).rotateY(turn), lamp, ax + (cx - ax) * t, y0 + 4.56, az + (cz - az) * t);
  }

  // names over the canopy, and the tall show screens on the stone
  signs.quad(signs.cell(11 * 40, 1.9 * 40, (g: Ctx, w: number, h: number) => {
    g.clearRect(0, 0, w, h);
    type(g, 'LEVEL UP', w / 2, h / 2, w * 0.96, h * 0.86, { font: HEAVY, color: '#ff5fb0', edge: '#3a0f5a', edgeW: 0.1 });
  }), ...west(FACE - 1.8, 1411, 1422, y0 + TALL + 0.9, y0 + TALL + 2.8));
  signs.quad(signs.cell(12 * 34, 1.3 * 34, (g: Ctx, w: number, h: number) => {
    g.clearRect(0, 0, w, h);
    type(g, 'MGM GRAND', w / 2, h / 2, w * 0.96, h * 0.86, { font: SANS, color: '#f2cf63', edge: '#5a4210', edgeW: 0.08 });
  }), ...west(FACE - 1.8, 1451, 1463, y0 + TALL + 0.95, y0 + TALL + 2.25));
  const screens: Board[] = [
    ['level', 1405.5, 1413.5, show('#6a1f9a', '#0c0a2a', [['LEVEL UP', 0.3, '#ff8ac8'], ['PLAY', 0.62, '#ffffff'], ['ALL NIGHT', 0.8, '#37d2ff']])],
    ['arena', 1417.5, 1425.5, show('#8a1f1a', '#1c0606', [['GARDEN', 0.3, '#ffffff'], ['ARENA', 0.46, '#ffffff'], ['THIS WAY', 0.8, '#ffc93a']])],
    ['ka', 1430.5, 1438.5, show('#b0581c', '#1f0a2a', [['KÀ', 0.4, '#ffe2a0'], ['CIRQUE', 0.7, '#ffffff'], ['DU SOLEIL', 0.84, '#ffffff']])],
    // (the round entrance stands before the lower half of this one, seen from the street)
    ['hotel', 1453, 1461, show('#0f5c52', '#042422', [['MGM', 0.17, '#f2cf63'], ['GRAND', 0.32, '#f2cf63'], ['LAS VEGAS', 0.47, '#ffffff']])],
  ].map(([id, z0, z1, paint]) => {
    const [tl, tr, br, bl] = west(WALL - 0.92, z0 as number, z1 as number, y0 + 9, y0 + 20.5);
    slab(b, WALL - 0.86, WALL + 0.1, y0 + 8.7, y0 + 20.8, (z0 as number) - 0.3, (z1 as number) + 0.3, dark);
    return { id: id as string, art: signs.cell(8 * 24, 11.5 * 24, paint as (g: Ctx, w: number, h: number) => void), tl, tr, br, bl };
  });
  boards(b, screens);
  yield* windows.build(0.04, 0.85, { roughness: 0.25, metalness: 0.1 });
  yield* signs.build(0.3, 0.9, { alphaTest: 0.5, roughness: 0.5 });
  shop(b, { x: 0, z: 0 }, FACE - 1.3, 1416.5, 'Level Up (MGM Grand)', 'games, a bar and no clock', 'street-level-up', 'bar');
}
