// The Miracle Mile Shops on the true-size map: the mall behind its Strip door, with the old map's shops along both sides of a white walk under a strip of
// painted sky, and the court with its lake where the rain storm plays (insideMiracleCourt.ts; src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { MIRACLE_SHOPS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { gated } from '../world/grandInteriors';
import type { Person } from '../world/interiorKit';
import { glowMat, Kit, peopleInGroups, vcMat } from '../world/interiorKit';
import { FRONTS } from '../world/midStripPH';
import { mat } from '../world/props';
import { Merger, palmInto } from '../world/southKit';
import { wayIn } from './insideKit.ts';
import type { MallShop } from './insideMiracleCourt.ts';
import { COURT, court, COURT_SHOPS, leaves, openShop, planter, sheetOf, slatBench } from './insideMiracleCourt.ts';
import { dice, once, plateSheet, SIGN_LIGHT, tiled } from './mallSigns.ts';
import { fallsLook, mallSky, skyPhase } from './mallStone.ts';
import { ShopWindows } from './mallWindows.ts';

/** The mall walk: its two rows of fronts, how high, where it opens into the court. */
const NORTH = 509.6;
const SOUTH = 518.4;
const WEST = 16;
const TOP = 6.6;
const MIDDLE = (NORTH + SOUTH) / 2;
/** How deep a shop's lit room is behind its front: up to the mall's own wall. */
const DEEP = 1.04;

/** A shop of the old map's front on Harmon or the Strip, as it looks in here; `front` is its row in FRONTS, which says what it sells. */
type Row = Omit<MallShop, 'id' | 'label' | 'hint'> & { front: string; x0: number; x1: number };
const NORTH_ROW: readonly Row[] = [
  { front: 'earl', x0: 17, x1: 24.6, text: 'Earl of Sandwich', bg: '#5a1622', fg: '#f4e4bc', sub: 'THE ORIGINAL 1762', show: 'counter', wall: 0xc8a070, floor: 0x5a3a2a, metal: 0xb08a40, shelf: 0x4a2418, tints: [0x7a1f2b, 0xd8a45a, 0xe8c88a, 0xa8602c] },
  { front: 'brighton', x0: 24.6, x1: 33.1, text: 'BRIGHTON', bg: '#17171b', fg: '#efe6d4', face: 'sans', spaced: 0.24, sub: 'COLLECTIBLES', show: 'jewels', wall: 0xcfb8a0, floor: 0x7a6656, metal: 0xa9adb2, shelf: 0x2a2a2e, tints: [0x2a2a30, 0xe8d8c4] },
  { front: 'chipotle', x0: 33.1, x1: 42.1, text: 'CHIPOTLE', bg: '#2a120a', fg: '#f4e6c8', face: 'sans', spaced: 0.12, sub: 'MEXICAN GRILL', show: 'counter', wall: 0xa8784c, floor: 0x5a4436, metal: 0x8a8f94, shelf: 0x5c3a24, tints: [0x8a9094, 0x6aa040, 0xc8502a, 0xe8d8a8] },
  { front: 'lululemon', x0: 42.1, x1: 50.1, text: 'lululemon', bg: '#c4182f', fg: '#ffffff', face: 'sans', spaced: 0.04, show: 'clothes', wall: 0xd6d2ca, floor: 0x9a8468, metal: 0x8c9196, tints: [0x23262e, 0x4a5a78, 0xa8485a, 0xe4ded4, 0x3f6a60] },
  { front: 'diva', x0: 50.1, x1: 57.1, text: 'Original Diva', bg: '#330a33', fg: '#ffb8ec', face: 'script', show: 'jewels', wall: 0xc88ab4, floor: 0x5a3a58, metal: 0xd48ac0, shelf: 0x4a1848, tints: [0x4a1848, 0xf0d0e4] },
  { front: 'vbox', x0: 57.1, x1: 65.4, text: 'V THEATER', bg: '#170d2a', fg: '#ffd56a', spaced: 0.16, sub: 'BOX OFFICE', show: 'tickets', wall: 0x4a3468, floor: 0x3a2a48, metal: 0xc8a048, shelf: 0x2c1c44, tints: [0xb0384a, 0x3a6ab0, 0xc88a30, 0x6a3a9a] },
];
const SOUTH_ROW: readonly Row[] = [
  { front: 'pinks', x0: 17, x1: 26, text: "Pink's", bg: '#fbeede', fg: '#d81e4a', face: 'script', sub: 'HOT DOGS SINCE 1939', show: 'counter', wall: 0xe8b0b8, floor: 0x9a6a68, metal: 0xd8405a, shelf: 0xd8405a, tints: [0xf2d8dc, 0xb85a28, 0xe8b040, 0xc83a2a] },
  { front: 'lasalsa', x0: 26, x1: 34.6, text: 'LA SALSA', bg: '#9c1a1a', fg: '#ffe28a', face: 'heavy', sub: 'FRESH MEXICAN GRILL', show: 'counter', wall: 0xd89a4a, floor: 0x7a4a34, metal: 0x3a7a5a, shelf: 0x2f6a52, tints: [0xe8a030, 0xc83a2a, 0x5a9a3a, 0xf0dcb0] },
  { front: 'oceanone', x0: 34.6, x1: 44.6, text: 'OCEAN ONE', bg: '#0b2b44', fg: '#a8ecff', face: 'sans', spaced: 0.16, sub: 'BAR & GRILLE', show: 'dining', wall: 0x5a8ca0, floor: 0x3a4a54, metal: 0x8aa8b4, shelf: 0x1c4258, tints: [0xf08a6a, 0xf4ead0, 0x6aa860] },
  { front: 'chickfila', x0: 44.6, x1: 55, text: 'Chick-fil-A', bg: '#d5142f', fg: '#ffffff', face: 'script', show: 'counter', wall: 0xe4ddd2, floor: 0x8a7a6c, metal: 0xb0b4b8, shelf: 0xc81a30, tints: [0xf6f2ea, 0xd89a44, 0xc87a30, 0xd5142f] },
  { front: 'rockit', x0: 55, x1: 65.4, text: 'ROCK IT', bg: '#a81420', fg: '#fff4e0', face: 'heavy', spaced: 0.1, sub: 'MEXICAN BAR', show: 'dining', wall: 0xb0603a, floor: 0x5a3426, metal: 0xc88a2a, shelf: 0x5a2416, tints: [0xe89a2a, 0x5a9a3a, 0xc83a2a] },
];
const ROWS = [...NORTH_ROW, ...SOUTH_ROW];
const NAME = ROWS.length + COURT_SHOPS.length;

const sheet = once(() => plateSheet([...ROWS, ...COURT_SHOPS, { text: 'MIRACLE MILE SHOPS', bg: '#f7f4ec', fg: '#c01028', face: 'sans', spaced: 0.06 }]));
const signLook = once(() => new THREE.MeshBasicMaterial({ map: sheet().map, color: SIGN_LIGHT }));

/** The walk's floor: big pale polished tiles, one in seven a shade darker; 4.8 m to a repeat. */
const tileLook = once(() => {
  const map = tiled(1024, 1024, (g) => {
    const r = dice(53);
    g.fillStyle = '#aba398';
    g.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        const [x, y] = [i * 256 + (j % 2) * 128, j * 128];
        const dark = (i * 5 + j * 3) % 7 === 0;
        g.fillStyle = `hsl(${34 + r() * 8}, ${10 + r() * 6}%, ${(dark ? 72 : 83) + r() * 4}%)`;
        for (const dx of [0, -1024]) g.fillRect(x + dx + 1.5, y + 1.5, 253, 125);
        for (let n = 0; n < 3; n++) {
          let [vx, vy] = [x + 10 + r() * 230, y + 8 + r() * 100];
          g.strokeStyle = `rgba(${r() < 0.6 ? '148,134,116' : '255,253,248'},${(0.1 + r() * 0.16).toFixed(2)})`;
          g.lineWidth = 0.7 + r() * 1.8;
          g.beginPath();
          g.moveTo(vx, vy);
          for (let q = 0; q < 5; q++) g.lineTo((vx = Math.min(x + 252, vx + r() * 26)), (vy = Math.max(y + 3, Math.min(y + 125, vy + (r() - 0.5) * 24))));
          g.stroke();
        }
      }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.17, metalness: 0.02 });
});
let skyLook: THREE.ShaderMaterial | null = null;

/** The ceiling over the walk at z: a flat band over the fronts, a step up with lamps in it, then a low vault. */
const EDGE = 3.55;
const ceiling = (z: number): number => {
  const d = Math.abs(z - MIDDLE);
  return d >= EDGE ? 5.5 : 5.86 + 0.66 * Math.cos((d / EDGE) * (Math.PI / 2));
};

function mall(b: WorldBuilder): void {
  const g = new THREE.Group();
  const k = new Kit();
  const win = new ShopWindows(k);
  const plaster = mat(0xf1ece2, 0.85);
  const white = vcMat(0.8);
  const solid = (x0: number, x1: number, z0: number, z1: number, y1: number, y0 = 0): void => void b.collider(x0, x1, z0, z1, y0, y1, true);
  const wall = (x0: number, x1: number, z0: number, z1: number, h: number, y0 = 0): void => {
    b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, h - y0, z1 - z0, plaster, true);
  };

  // ---- the walk's shell
  const long = COURT.x0 - WEST;
  const mid = (COURT.x0 + WEST) / 2;
  k.add(sheetOf(long + 0.36, SOUTH - NORTH + 0.1, 4.8), tileLook(), 0xffffff, mid + 0.18, 0.03, MIDDLE, 0, -Math.PI / 2);
  solid(WEST, COURT.x0 + 0.1, 508.5, 508.9, 7.1);
  solid(WEST, COURT.x0 + 0.1, 519.1, 519.5, 7.1);
  for (const [x0, x1] of [[WEST, 17.05], [65.35, COURT.x0 + 0.1]]) {
    wall(x0, x1, 508.9, 509.7, TOP);
    wall(x0, x1, 518.3, 519.1, TOP);
  }
  wall(WEST - 0.05, WEST + 0.35, 508.9, 510, TOP);
  wall(WEST - 0.05, WEST + 0.35, 518, 519.1, TOP);
  wall(WEST - 0.05, WEST + 0.35, 510, 518, TOP, 4.7);
  b.collider(WEST - 0.1, COURT.x0 + 0.1, 508.5, 519.5, TOP, TOP + 0.4, true);

  // ---- its ceiling: white, with a strip of painted sky down the middle between ribs
  const SKY = 1.35;
  const sky = (skyLook ??= mallSky(0.33));
  const strip = (z0: number, z1: number, m: THREE.Material, c: number, seg: number) => {
    const s = new THREE.PlaneGeometry(long, z1 - z0, 1, seg).rotateX(Math.PI / 2);
    const p = s.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setY(i, ceiling(p.getZ(i) + (z0 + z1) / 2 + (Math.abs(p.getZ(i)) > (z1 - z0) / 2 - 1e-4 ? -Math.sign(p.getZ(i)) * 1e-3 : 0)));
    s.computeVertexNormals();
    k.add(s, m, c, mid, 0, (z0 + z1) / 2);
  };
  const lit = (ceilingLook ??= new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, emissive: 0xf4ead8, emissiveIntensity: 0.2 }));
  strip(MIDDLE - SKY, MIDDLE + SKY, sky, 0xffffff, 6);
  for (const s of [-1, 1]) {
    const [a, e] = [MIDDLE + s * SKY, MIDDLE + s * EDGE];
    strip(Math.min(a, e), Math.max(a, e), lit, 0xf3efe6, 8);
    const [q, r] = [MIDDLE + s * EDGE, s < 0 ? NORTH - 0.2 : SOUTH + 0.2];
    k.quad(lit, 0xf3efe6, mid, 5.5, (q + r) / 2, long, Math.abs(r - q), 0, undefined, Math.PI / 2);
    // the step with the lamps in it, and a white frame along the sky
    k.box(lit, 0xf3efe6, mid, 5.68, q + s * 0.02, long, 0.36, 0.04);
    k.box(glowMat(), 0xffe2b4, mid, 5.82, q - s * 0.03, long, 0.045, 0.05);
    k.box(lit, 0xffffff, mid, ceiling(a) - 0.05, a, long, 0.14, 0.14);
    for (let x = WEST + 1.5; x < COURT.x0; x += 2.4) k.add(new THREE.CircleGeometry(0.1, 12).rotateX(Math.PI / 2), glowMat(), 0xfff0d4, x, 5.49, MIDDLE + s * 4);
    // over the fronts: a plain band up to the ceiling
    k.box(white, 0xf0eade, mid, 4.92, s < 0 ? NORTH - 0.12 : SOUTH + 0.12, long, 1.24, 0.24);
    k.box(white, 0xffffff, mid, 5.42, s < 0 ? NORTH + 0.06 : SOUTH - 0.06, long, 0.16, 0.2);
  }
  for (let x = WEST + 5.3; x < COURT.x0 - 1; x += 5.55) {
    for (let i = 0; i < 6; i++) {
      const [z0, z1] = [MIDDLE - EDGE + (i * EDGE) / 3, MIDDLE - EDGE + ((i + 1) * EDGE) / 3];
      const [y0, y1] = [ceiling(z0 + (i ? 0 : 1e-3)), ceiling(z1 - (i === 5 ? 1e-3 : 0))];
      k.box(lit, 0xffffff, x, (y0 + y1) / 2 - 0.05, (z0 + z1) / 2, 0.26, 0.14, Math.hypot(z1 - z0, y1 - y0) + 0.02, 0, Math.atan2(y0 - y1, z1 - z0));
    }
  }
  // its end over the court
  const end = new THREE.Shape().moveTo(NORTH - 0.3, 7).lineTo(NORTH - 0.3, 5.5);
  for (let i = 0; i <= 24; i++) {
    const z = MIDDLE - EDGE + (i / 24) * EDGE * 2;
    if (!i) end.lineTo(z, 5.5);
    end.lineTo(z, ceiling(z + (i ? (i === 24 ? -1e-3 : 0) : 1e-3)));
    if (i === 24) end.lineTo(z, 5.5);
  }
  end.lineTo(SOUTH + 0.3, 5.5).lineTo(SOUTH + 0.3, 7).lineTo(NORTH - 0.3, 7);
  const cap = new THREE.ShapeGeometry(end);
  const [cp, cn] = [cap.getAttribute('position'), cap.getAttribute('normal')];
  for (let i = 0; i < cp.count; i++) {
    cp.setXYZ(i, 0, cp.getY(i), cp.getX(i));
    cn.setXYZ(i, 1, 0, 0);
  }
  cap.index!.array.reverse(); // (turned over with the axes: seen from the court)
  k.add(cap, lit, 0xe6d3b4, COURT.x0 + 0.01, 0, 0);

  // ---- the shops: the same doors, the same goods, in the same places as ever
  for (const [i, s] of ROWS.entries()) {
    const f = FRONTS.find((q) => q.id === s.front);
    if (!f?.shop?.catalog) throw new Error(`Miracle Mile: no shop ${s.front}`);
    const north = i < NORTH_ROW.length;
    const z = north ? NORTH : SOUTH;
    b.collider(s.x0, s.x1, Math.min(z, z - (north ? 0.7 : -0.7)), Math.max(z, z - (north ? 0.7 : -0.7)), 0, 5.4, true);
    k.at((s.x0 + s.x1) / 2, 0, z, north ? 0 : Math.PI, () => {
      const w = s.x1 - s.x0;
      openShop(b, win, sheet(), i, { ...s, id: f.shop!.catalog!, label: f.shop!.label, hint: f.shop!.hint ?? '' }, w - 0.32, DEEP, signLook());
      for (const e of [-1, 1]) {
        k.box(white, 0xf4f0e6, e * (w / 2 - 0.08), 2.15, -0.02, 0.2, 4.3, 0.36);
        k.box(white, 0xd6cfc2, e * (w / 2 - 0.08), 0.1, 0, 0.24, 0.2, 0.42);
      }
      if (s.show === 'counter' || s.show === 'tickets') for (const e of w > 9 ? [-1, 1] : [0.3]) win.person(e * w * 0.22, -0.82, 0, new THREE.Color(s.bg).getHex(), s.show === 'tickets' ? 0x17171b : undefined);
    });
  }

  // ---- down the middle: palms and leafy trees in stone boxes, benches between them
  const trees = new Merger();
  for (const [i, x] of [22, 34, 46, 58].entries()) {
    planter(b, k, x, 514, 1.3, 0xd9d2c4);
    if (i % 2) {
      k.cyl(vcMat(0.9), 0x6a5038, x, 1.7, 514, 0.05, 0.075, 2.1, 8);
      for (let q = 0; q < 7; q++) leaves(k, x + Math.cos(q * 2.4) * (q ? 0.46 : 0), 3 + (q % 3) * 0.38 + (q ? 0 : 0.6), 514 + Math.sin(q * 2.4) * (q ? 0.46 : 0), 0.52, q + i * 9, q % 2 ? 0x4f8a3c : 0x3f7a38, 150);
    } else palmInto(trees, x, 514, 3.5, i * 4 + 6, 0.62);
    for (let q = 0; q < 6; q++) leaves(k, x + Math.cos(q * 1.047 + i) * 0.42, 0.78, 514 + Math.sin(q * 1.047 + i) * 0.42, 0.25, q + i * 11, [0x4a7a38, 0x3f6d34, 0x557f3a][q % 3], 60, [0xf2ece0, 0xd8486e, 0xf0b040][(q + i) % 3]);
    slatBench(b, k, x + 2.2, 514, 0);
  }
  trees.flush(b);

  // ---- people at the windows and in the queues; the staff behind the counters
  const standing: Person[] = [];
  const at = (x: number, z: number, tx: number, tz: number, shirt: number): void => void standing.push({ x, z, rot: Math.atan2(tx - x, tz - z), shirt });
  at(20.1, 511.6, 20.2, 509.6, 0x2a5ad8);
  at(19.1, 511.9, 20.2, 509.6, 0xe8a02a);
  at(38.9, 511.3, 38.4, 509.6, 0xd83a3a);
  at(39.6, 512, 38.4, 509.6, 0xf2f2f2);
  at(23.6, 516.7, 23.2, 518.4, 0xd86aa8);
  at(51.4, 516.6, 51.6, 518.4, 0x2a9a5a);
  at(52.4, 516.2, 51.6, 518.4, 0x1a1a1a);
  at(44.6, 511.2, 44.4, 509.6, 0x3ab8c8);
  at(27.5, 511.1, 27.3, 509.6, 0xc8c0a8);
  at(61.6, 511.6, 61.2, 509.6, 0x8a3ad8);
  at(60.2, 516.4, 58.2, 515.6, 0x5a6a3a);

  const show = court(b, g, win, sheet(), ROWS.length, NAME, signLook(), standing);
  win.flush(g);
  k.flush(g);
  const near = peopleInGroups(g, { seated: [], standing: [...standing, ...win.staff] }, 16, 16);
  gated(b, g, WEST - 5, COURT.x1, COURT.z0, COURT.z1, 5);
  const water = fallsLook();
  b.every((dt, t) => {
    if (!g.visible) return;
    near();
    show(dt, t);
    sky.uniforms.uPhase.value = skyPhase(t + 90);
    sky.uniforms.uTime.value = t;
    if (water.map) water.map.offset.y = (water.map.offset.y + dt * 0.95) % 1;
  });

  for (const x of [23, 36, 49, 61]) b.light(0xffeac8, 16, 18, x, 5.2, 514, 0.9);
  b.light(0xffd9a0, 18, 20, 73.8, 6.8, 512.2, 0.9);
  b.light(0x9fd4ff, 16, 18, 80, 6.4, 515.8, 0.9);

  b.zone('Miracle Mile Shops', WEST - 5, COURT.x1, 508.5, 519.5);
  b.zone('Miracle Mile Shops Fountain Court', COURT.x0, COURT.x1, COURT.z0, COURT.z1);
  b.crowd.tourists.push(
    { pts: [[19, 512], [64, 512], [68.5, 509.9], [74, 508.6], [80.5, 508.6], [83.6, 511], [83.6, 517], [80.5, 519.4], [74, 519.4], [68.5, 518], [64, 516.2], [19, 516.2]], prop: 'camera' },
    { pts: [[60, 511.6], [28, 511.6], [28, 516.4], [60, 516.4]], prop: 'cig' },
    { pts: [[71, 507.6], [82, 507.9], [83.7, 512], [83.7, 516], [82, 520], [71, 520]], prop: 'camera' },
    { pts: [[42, 511.2], [18.6, 511.2], [18.6, 512.6], [42, 512.6]], prop: 'bag' },
    { pts: [[62, 516.9], [30, 516.9], [30, 515.9], [62, 515.9]], prop: 'bag' },
    { pts: [[55, 512.4], [67.5, 512.4], [70.2, 510], [70.2, 518], [67.5, 515.6], [55, 515.6]], prop: 'yard-drink' }
  );
}
let ceilingLook: THREE.MeshStandardMaterial | null = null;

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'west', outer: 11.15, inner: WEST, at: 514, width: 7, mouth: 8, height: 4.7, wall: 0xf4f1ea, ceiling: 0xf7f3ea, trim: 0xc8102e, carpet: ['#cfc6b6', '#c8102e', '#e9e2d4'], name: { text: 'MIRACLE MILE SHOPS', bg: '#f7f5ef', fg: '#c8102e' } });
  b.light(0xfff0d8, 12, 14, 13.5, 4, 514, 0.9);
  // the walk's own tiles out to the door, slats of oak along both walls with a line of light behind them, and a plant either side
  const k = new Kit();
  k.add(sheetOf(4.95, 7, 4.8), tileLook(), 0xffffff, 13.6, 0.035, 514, 0, -Math.PI / 2);
  for (const s of [-1, 1]) {
    const z = 514 + s * 3.47;
    for (let i = 0; i < 22; i++) k.box(vcMat(0.6), i % 3 ? 0xa87a4a : 0x9a6e42, 13.15 + i * 0.125, 2.3, z, 0.06, 3.9, 0.07);
    for (const y of [0.32, 4.28]) k.box(glowMat(), 0xffdca8, 14.45, y, z + s * 0.01, 2.8, 0.05, 0.05);
  }
  k.flush(b.root);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, MIRACLE_SHOPS, [mall, door], { vertices: 238000, geometryMB: 12, canvasMB: 16 });
}
