// The Showcase block at true size, by hand, as it stands in 2026: Target with the bull terrier, Olive Garden, BrewDog, T.J. Maxx and Burlington; Ross over
// the garage's way in and FlyOver; the Hard Rock Cafe with its guitar, over ABC Stores and Denny's; then across MGM Road the 100 ft Coca-Cola bottle, the
// arched glass hall with Marshalls, M&M'S World with its tilted bag, Skechers, the food court, Five Guys, Aerie, Raising Cane's, T-Mobile and Lids.
// Numbers: heroShowcasePlan.ts; the signs: heroShowcaseArt.ts. Lab entry: `?district=heroShowcase`.
//
// Every lit door sells something (press F). The one shutter is a real one: that shop is shut. The garage's drive can be walked and driven into; its gate is
// down at the back. The big screens are one list (`placeKit.ts` boards), each its own art and a page or two more (MORE).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/showcaseStores';
import { Beams, lid, lit, mesh, slab, std, walls } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import * as art from './heroShowcaseArt.ts';
import { BOTTLE, DRIVE, FRONTS, NORTH, NORTH_H, ORIGIN, ROCK, ROCK_H, SHOWCASE, SITE, rockX } from './heroShowcasePlan.ts';
import { clearing } from './laneClear.ts';
import { SERIF, show } from './ledArt.ts';
import type { LedPage } from './ledBoards.ts';
import { SCRIPT, SANS, Sheet, boards, glass, panels, shop } from './placeKit.ts';
import type { Board, Cell, Glass, Paint, V3 } from './placeKit.ts';
import { clearSolid, local, raiseDistrict, rect, rim, soffit } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import type { Ring } from './rowKit.ts';

const X = (wx: number) => wx - ORIGIN.x;
const Z = (wz: number) => wz - ORIGIN.z;
/** Metres to sign-sheet and window-sheet pixels. */
const PX = 30;
const GLASS_PX = 36;

/** What each screen shows after its own art. */
const MORE: Record<string, readonly LedPage[]> = {
  'olive-garden': [show({ bg: ['#5a7a2a', '#1c2c0e'], art: 'plate', ink: '#ffe9b8', head: ['BREADSTICKS', 'COME WITH IT'], font: SERIF, color: '#fff4d8', move: 'drift', change: 'wipe' })],
  'tj-maxx': [show({ bg: ['#c8102e', '#4a0612'], art: 'fashion', ink: '#ffd0d6', head: ['NEW', 'EVERY', 'DAY'], sub: 'UPSTAIRS', move: 'flow', change: 'push' })],
  burlington: [show({ bg: ['#a80f2c', '#2a0410'], art: 'fashion', ink: '#ffffff', head: ['COATS', 'AND ALL', 'THE REST'], move: 'drift', change: 'rise' })],
  ross: [show({ bg: ['#0a4a9a', '#041a3c'], art: 'fashion', ink: '#9fd0ff', head: ['DRESS', 'FOR LESS'], sub: 'OPEN LATE', move: 'rays', change: 'blocks' })],
  'hard-rock': [
    show({ bg: ['#3a1206', '#0a0402'], art: 'guitar', ink: '#ffb23c', head: ['LIVE', 'TONIGHT'], sub: 'HARD ROCK CAFE', color: '#ffe0a0', move: 'rays', change: 'blinds' }),
    show({ bg: ['#5a1a10', '#120503'], art: 'plate', ink: '#ffd9a0', head: ['LEGENDARY', 'BURGERS'], move: 'sparkle', change: 'fade' }),
  ],
  stage: [show({ bg: ['#7a1fb0', '#12062a'], art: 'dancers', ink: '#ff9ae8', head: ['FOOD', 'COURT'], sub: 'THIS WAY IN', move: 'bars', change: 'iris' })],
  aerie: [show({ bg: ['#f0b8b0', '#8a5a7a'], art: 'bloom', ink: '#fff2ee', head: ['SOFT', 'THINGS'], font: SERIF, move: 'drift', change: 'fade' })],
  canes: [show({ bg: ['#c8102e', '#3a0410'], art: 'plate', ink: '#ffd23c', head: ['CHICKEN', 'FINGERS', 'AND SAUCE'], color: '#ffe680', move: 'rays', change: 'rise' })],
  't-mobile': [show({ bg: ['#e20074', '#4a0028'], art: 'ball', ink: '#ffc0e2', head: ['MAGENTA', 'ALL OVER'], move: 'bars', change: 'wipe' })],
  lids: [show({ bg: ['#0f3a44', '#04141a'], art: 'hockey', ink: '#8fe0f0', head: ['YOUR TEAM', 'YOUR HAT'], move: 'flow', change: 'blocks' })],
};

interface Kit {
  signs: Sheet;
  street: Sheet;
  screens: Board[];
  silver: THREE.MeshStandardMaterial;
  white: THREE.MeshStandardMaterial;
  teal: THREE.MeshStandardMaterial;
  hall: THREE.MeshStandardMaterial;
  black: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  /** Every candy colour in one picture: `dyed` picks a shape's. */
  candy: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
}
const SWEETS = { red: '#d61f26', orange: '#f07a1c', yellow: '#f5c71c', green: '#2b9a45', blue: '#1f63c4', brown: '#5b3420', white: '#e6e4e0' } as const;
type Sweet = keyof typeof SWEETS;
const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'brown'] as const;

/** One shiny shell for all the candy, its colours side by side in a small picture. */
function candyShell(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const all = Object.values(SWEETS);
  const c = b.res.canvas(all.length * 8, 8);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  for (const [i, color] of all.entries()) {
    g.fillStyle = color;
    g.fillRect(i * 8, 0, 8, 8);
  }
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return lit(b, { map: t, emissiveMap: t, roughness: 0.22 }, 0.06, 0.4);
}
/** The whole of a shape in one of the candy's colours. */
function dyed(g: THREE.BufferGeometry, color: Sweet): THREE.BufferGeometry {
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const names = Object.keys(SWEETS);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (names.indexOf(color) + 0.5) / names.length, 0.5);
  return g;
}

const kits = new WeakMap<DistrictBuilder, Kit>();
function kitOf(b: DistrictBuilder): Kit {
  let k = kits.get(b);
  if (!k) {
    k = {
      signs: new Sheet(b, 2048, false),
      street: new Sheet(b, 2048, true),
      screens: [],
      silver: panels(b, { base: '#aebac3', joint: 'rgba(60,72,84,0.55)', night: '#3f5570', cols: 6, rows: 4, vary: 0.16, metalness: 0.45, roughness: 0.38, lamp: 0.5 }),
      white: panels(b, { base: '#dcdad6', joint: 'rgba(90,92,98,0.5)', night: '#6a7388', cols: 4, rows: 4, vary: 0.1, lamp: 0.5 }),
      teal: panels(b, { base: '#5f9aa0', joint: 'rgba(16,40,46,0.8)', night: '#1f5a78', cols: 6, rows: 5, vary: 0.14, metalness: 0.6, roughness: 0.16, lamp: 0.6 }),
      hall: panels(b, { base: '#4d6b6e', joint: 'rgba(14,28,32,0.55)', night: '#16242c', cols: 4, rows: 4, vary: 0.04, metalness: 0.75, roughness: 0.1, lamp: 0.5 }),
      black: panels(b, { base: '#24272c', joint: 'rgba(140,150,160,0.25)', night: '#0c1118', cols: 5, rows: 6, vary: 0.2, metalness: 0.6, roughness: 0.2, lamp: 0.5 }),
      stone: panels(b, { base: '#a89c8c', joint: 'rgba(70,60,50,0.3)', night: '#4a4038', cols: 3, rows: 3, vary: 0.08, lamp: 0.5 }),
      dark: std(b, { color: 0x2a2a2d, roughness: 0.6, metalness: 0.3 }),
      metal: std(b, { color: 0xc3c8cc, roughness: 0.35, metalness: 0.7 }),
      roof: std(b, { color: 0x8d8a84, roughness: 0.95 }),
      candy: candyShell(b),
      lamp: lit(b, { color: 0xfff1d0, emissive: 0xffdc9a }, 0.25, 1.5),
      red: lit(b, { color: 0xc4152a, emissive: 0xff1c30, roughness: 0.5 }, 0.05, 0.9),
    };
    kits.set(b, k);
  }
  return k;
}

// ---- flat pieces ------------------------------------------------------------------------------------------------------------------------------

/** The corners of a piece on the Boulevard side, seen from the west (north at the left): z0..z1 by y0..y1, its x at each end, turned `tilt` in its plane. */
function west(z0: number, z1: number, y0: number, y1: number, x0: number, x1 = x0, tilt = 0): [V3, V3, V3, V3] {
  const cz = (z0 + z1) / 2;
  const cy = (y0 + y1) / 2;
  const at = (z: number, y: number): V3 => {
    const dz = z - cz;
    const dy = y - cy;
    const tz = dz * Math.cos(tilt) + dy * Math.sin(tilt);
    return [X(x0 + ((x1 - x0) * (z - z0)) / (z1 - z0)), cy - dz * Math.sin(tilt) + dy * Math.cos(tilt), Z(cz + tz)];
  };
  return [at(z0, y1), at(z1, y1), at(z1, y0), at(z0, y0)];
}
const south = (x0: number, x1: number, y0: number, y1: number, z: number): [V3, V3, V3, V3] => [[X(x0), y1, Z(z)], [X(x1), y1, Z(z)], [X(x1), y0, Z(z)], [X(x0), y0, Z(z)]];
const north = (x0: number, x1: number, y0: number, y1: number, z: number): [V3, V3, V3, V3] => [[X(x1), y1, Z(z)], [X(x0), y1, Z(z)], [X(x0), y0, Z(z)], [X(x1), y0, Z(z)]];

const box = (b: DistrictBuilder, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material) => slab(b, X(x0), X(x1), y0, y1, Z(z0), Z(z1), m);

/** Walls and a roof on an outline. */
function block(b: DistrictBuilder, ring: Ring, y0: number, y1: number, m: THREE.Material, bay: number, floor: number, top: THREE.Material): void {
  const pts = local(ring, ORIGIN);
  walls(b, pts, y0, y1, m, bay, floor);
  lid(b, pts, y1, top);
}

/** A sign's cabinet with its face on the Boulevard side. */
function cabinet(b: DistrictBuilder, k: Kit, c: Cell, z0: number, z1: number, y0: number, y1: number, x: number, deep = 0.35, screen = ''): void {
  box(b, x, x + deep, y0, y1, z0, z1, k.dark);
  const q = west(z0, z1, y0, y1, x - 0.03);
  if (screen) k.screens.push({ id: screen, art: c, tl: q[0], tr: q[1], br: q[2], bl: q[3] });
  else k.signs.quad(c, ...q);
}
const sign = (k: Kit, w: number, h: number, p: Paint, px = PX): Cell => k.signs.cell(w * px, h * px, p);

/** A shop's street window (and its doors), from the ground to `tall`. */
function window_(k: Kit, z0: number, z1: number, tall: number, x0: number, x1: number, g: Omit<Glass, 'metres' | 'tall'>, y0 = 0.05): void {
  const w = z1 - z0;
  k.street.quad(k.street.cell(w * GLASS_PX, tall * GLASS_PX, glass({ ...g, metres: w, tall })), ...west(z0, z1, y0, y0 + tall, x0, x1));
}

// ---- Target, Olive Garden, BrewDog, T.J. Maxx, Burlington ----------------------------------------------------------------------------------------

function* target(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  block(b, NORTH, 0, NORTH_H, k.stone, 8, 5.4, k.roof);
  clearSolid(b, NORTH, ORIGIN, 0, NORTH_H, [], 2);
  box(b, 30, 44, NORTH_H, NORTH_H + 3, 1124, 1136, k.stone);
  rim(glow, local(NORTH, ORIGIN), NORTH_H + 0.1, new THREE.Color(0x8a7a66));
  const x = 8.55;
  // upstairs hangs out over the sidewalk, on a dark ledge
  box(b, 7.1, 8.8, 7.7, 22.4, 1115.8, 1133.2, k.dark);
  box(b, 7.4, 8.8, 7.3, 21.4, 1133.2, 1147.8, k.teal);
  box(b, 6.8, 8.9, 7.3, 7.9, 1115.6, 1147.9, k.dark);
  yield 'target walls';
  const s = k.signs;
  s.quad(sign(k, 17.4, 2.1, art.oliveBand), ...west(1115.7, 1133.1, 20.6, 22.7, 7));
  s.quad(sign(k, 6, 2.1, art.oliveBand), ...north(7, 13, 20.6, 22.7, 1115.7));
  box(b, 7.05, 13, 20.55, 22.75, 1115.75, 1116.2, k.dark);
  cabinet(b, k, sign(k, 14, 4.2, art.oliveFood), 1116, 1130, 16, 20.2, 6.95, 0.2, 'olive-garden');
  cabinet(b, k, sign(k, 14, 7, art.bullseye), 1116, 1130, 8.4, 15.4, 6.95, 0.2);
  cabinet(b, k, sign(k, 3, 14, art.oliveBlade), 1130.2, 1133.2, 7, 21, 6.7, 0.4);
  cabinet(b, k, sign(k, 2.9, 14, art.brewdog), 1133.2, 1136.1, 7.6, 21.6, 6.9);
  cabinet(b, k, sign(k, 5, 14, art.tjBoard, 26), 1136.1, 1141.1, 7.6, 21.6, 6.9, 0.35, 'tj-maxx');
  cabinet(b, k, sign(k, 5.2, 14.8, art.burlingtonBoard, 26), 1141.1, 1146.3, 6.8, 21.6, 6.8, 0.35, 'burlington');
  cabinet(b, k, sign(k, 5.2, 1.4, art.plate('Burlington', '#a80f2c', { font: SANS })), 1141.1, 1146.3, 5.3, 6.7, 6.8);
  // the blade stands out from the wall, with a face to each side
  box(b, 5.6, 7.2, 5.4, 23.4, 1146.4, 1147.2, k.dark);
  const tall = sign(k, 1.6, 18, art.burlingtonBlade);
  s.quad(tall, ...south(5.6, 7.2, 5.4, 23.4, 1147.23));
  s.quad(tall, ...north(5.6, 7.2, 5.4, 23.4, 1146.37));
  s.quad(sign(k, 0.8, 18, art.plate('', '#a80f2c')), ...west(1146.4, 1147.2, 5.4, 23.4, 5.57));
  yield 'target signs';
  // the street: Target's corner, the way up to Olive Garden and BrewDog, T.J. Maxx, Burlington
  window_(k, 1116.4, 1130, 5, x, x, { goods: 'shelves', room: '#fff3d6', door: 0.2, paint: ['#c8102e', '#e8e2d6', '#c8102e', '#3a6a8a', '#e0a030'] });
  window_(k, 1130.6, 1134.6, 4.2, x, x, { goods: 'tables', door: 0.5, frame: '#4a2a18' });
  window_(k, 1135.6, 1140.6, 4.2, x, x, { goods: 'racks', door: 0.5, paint: ['#c8102e', '#2f4a6a', '#e0d8c8', '#7a5a3a'] });
  window_(k, 1141.4, 1146.2, 4.2, x, x, { goods: 'racks', door: 0.5, paint: ['#a80f2c', '#d88a3a', '#2f5a6a', '#e8e2d6'] });
  s.quad(sign(k, 5, 1.3, (g, w, h) => art.plate('target', null, { color: '#e4002b' })(g, w, h, false)), ...west(1117, 1122, 5.4, 6.7, x - 0.06));
  cabinet(b, k, sign(k, 3.6, 1.5, art.plate('T.J.maxx', '#c8102e', { font: "italic 900 100px Arial, sans-serif" })), 1136.3, 1139.9, 4.5, 6, 7.6);
  s.quad(sign(k, 3.4, 0.8, art.plate('Olive Garden', '#5a3018', { font: SCRIPT })), ...west(1130.9, 1134.3, 4.4, 5.2, x - 0.06));
  s.quad(sign(k, 3.4, 0.7, art.plate('BREWDOG', '#0c62ad', {})), ...west(1130.9, 1134.3, 5.3, 6, x - 0.06));
  // the round red sign that hangs over the sidewalk
  const ring = sign(k, 2.2, 2.2, art.rings(null), 44);
  s.quad(ring, ...south(6.2, 8.4, 3, 5.2, 1121.26));
  s.quad(ring, ...north(6.2, 8.4, 3, 5.2, 1121.14));
  for (let z = 1117.5; z < 1146; z += 2.6) box(b, 7.3, 7.6, 7.24, 7.3, z, z + 0.3, k.lamp);
  shop(b, ORIGIN, 7.4, 1119.1, 'Target (Showcase)', 'water, sunscreen, cat treats', 'showcase-target');
  shop(b, ORIGIN, 7.4, 1131.6, 'Olive Garden (Showcase)', 'breadsticks, soup and alfredo', 'showcase-olive-garden');
  shop(b, ORIGIN, 7.4, 1134.2, 'BrewDog (Showcase)', 'Punk IPA and a smash burger', 'showcase-brewdog', 'bar');
  shop(b, ORIGIN, 7.4, 1138.1, 'T.J. Maxx (Showcase)', 'a designer rack and a candle wall', 'showcase-tj-maxx');
  shop(b, ORIGIN, 7.4, 1143.8, 'Burlington (Showcase)', 'brand names for less', 'showcase-burlington');
  yield 'target street';
}

// ---- Ross, FlyOver, the garage's drive -----------------------------------------------------------------------------------------------------------

/** A stretch of the Hard Rock building from the street back: its front follows the outline. */
const stretch = (z0: number, z1: number, back = 72, x0 = rockX(z0), x1 = rockX(z1)): Ring => [[x0, z0], [back, z0], [back, z1], [x1, z1]];

function* ross(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const s = k.signs;
  const cafe = 1195.4;
  // the block over the drive, the block behind its gate, and the rest up to the cafe's corner
  block(b, stretch(1148.4, DRIVE.z1), DRIVE.h, ROCK_H, k.silver, 9, 6, k.roof);
  soffit(b, local(stretch(1148.4, DRIVE.z1), ORIGIN), DRIVE.h, k.dark);
  block(b, rect(DRIVE.x1, 72, 1149.3, DRIVE.z1), 0, DRIVE.h, k.stone, 8, 5, k.roof);
  block(b, stretch(DRIVE.z1, cafe), 0, ROCK_H, k.silver, 9, 6, k.roof);
  box(b, 8, DRIVE.x1, 0, DRIVE.h, 1149, DRIVE.z0, k.stone);
  for (const [z0, z1, y0] of [[1148.4, DRIVE.z0, 0], [DRIVE.z0, DRIVE.z1, DRIVE.h], [DRIVE.z1, cafe, 0]] as const) clearSolid(b, stretch(z0, z1), ORIGIN, y0, ROCK_H, [], 1.4);
  b.collider(X(DRIVE.x1), X(72), Z(DRIVE.z0), Z(DRIVE.z1), 0, DRIVE.h, true);
  // the gate that is down at the end of the drive, and its lamps
  box(b, DRIVE.x1 - 0.12, DRIVE.x1, 0, DRIVE.h, DRIVE.z0, DRIVE.z1, k.metal);
  for (let y = 0.3; y < 4.8; y += 0.3) box(b, DRIVE.x1 - 0.2, DRIVE.x1 - 0.1, y, y + 0.06, DRIVE.z0, DRIVE.z1, k.dark);
  s.quad(sign(k, 5, 1.2, art.plate('GARAGE FULL', '#b3121f', {})), ...west(1153, 1158, 3, 4.2, DRIVE.x1 - 0.25));
  for (let x = 13; x < DRIVE.x1; x += 5) box(b, x, x + 1.6, 4.86, 4.95, 1155.2, 1155.5, k.lamp);
  yield 'ross walls';
  // the marquee over the drive
  const mx = rockX(1150) - 1.6;
  box(b, mx, mx + 2, 5, 7, 1149.4, 1160.4, k.dark);
  s.quad(sign(k, 11, 2, art.garage), ...west(1149.4, 1160.4, 5, 7, mx - 0.03));
  s.quad(sign(k, 1.6, 2, art.flyover(false)), ...north(mx, mx + 1.6, 5, 7, 1149.37));
  s.quad(sign(k, 0.8, 3.2, art.plate('3771', '#8d8274', {})), ...west(1149.4, 1150.4, 1, 4.2, 7.9));
  // the tilted board
  const tx = rockX(1167) - 1.1;
  const face = west(1153.4, 1166.6, 9, 17.4, tx, tx, -0.13);
  k.screens.push({ id: 'ross', art: sign(k, 13.2, 8.4, art.rossBoard), tl: face[0], tr: face[1], br: face[2], bl: face[3] });
  const back = mesh(b, new THREE.BoxGeometry(0.4, 8.7, 13.5), k.dark, X(tx + 0.25), 13.2, Z(1160));
  back.rotation.x = -0.13;
  const arms = new Beams();
  for (const z of [1155, 1160, 1165]) for (const y of [11, 15]) arms.add(new THREE.Vector3(X(tx + 0.4), y, Z(z)), new THREE.Vector3(X(rockX(z) + 0.1), y + 0.4, Z(z)), 0.14);
  // the vertical blue blade with its round foot
  box(b, 5.8, 7.8, 9, 20.4, 1148.5, 1149.2, k.dark);
  const down = sign(k, 2, 11.4, (g, w, h) => {
    art.plate('', '#0d4f8c')(g, w, h, false);
    art.blade('ROSS', '#0d4f8c', { font: SANS }, '#e8b23a')(g, w, h, false);
  });
  s.quad(down, ...north(5.8, 7.8, 9, 20.4, 1148.47));
  s.quad(down, ...south(5.8, 7.8, 9, 20.4, 1149.23));
  const foot = sign(k, 3, 3, art.rossDisc);
  const disc = mesh(b, new THREE.CylinderGeometry(1.5, 1.5, 0.7, 24), k.dark, X(6.6), 8.2, Z(1148.85));
  disc.rotation.x = Math.PI / 2;
  s.quad(foot, ...north(5.1, 8.1, 6.7, 9.7, 1148.45));
  s.quad(foot, ...south(5.1, 8.1, 6.7, 9.7, 1149.25));
  // Ross and FlyOver's lit way in, and the pier with the canyon flight on it
  const at = (z: number) => rockX(z) - 0.08;
  window_(k, 1160.8, 1165.4, 4.6, at(1160.8), at(1165.4), { goods: 'racks', room: '#ffd18a', door: 0.5, paint: ['#0d4f8c', '#d88a3a', '#e8e2d6', '#7a2f3a'] });
  s.quad(sign(k, 2.4, 0.9, art.plate('ROSS', '#0d4f8c', {})), ...west(1161, 1163, 4.8, 5.7, at(1161)));
  s.quad(sign(k, 2.4, 0.9, art.plate('FlyOver', '#d8202a', { font: SCRIPT })), ...west(1163.2, 1165.2, 4.8, 5.7, at(1163)));
  box(b, rockX(1167) - 1.7, rockX(1167) + 0.4, 0, 14.5, 1165.6, 1168.8, k.dark);
  b.collider(X(rockX(1167) - 1.7), X(rockX(1167) + 0.4), Z(1165.6), Z(1168.8), 0, 14.5, true);
  const flight = sign(k, 3.2, 12, art.flyover(true));
  s.quad(flight, ...west(1165.6, 1168.8, 2.2, 14.2, rockX(1167) - 1.73));
  const round = sign(k, 2.4, 2.4, (g, w, h) => {
    art.plate('', '#d8202a')(g, w, h, false);
    art.plate('FlyOver', '#d8202a', { font: SCRIPT }, 'LAS VEGAS')(g, w, h, false);
  });
  box(b, rockX(1167) - 1.7, rockX(1167) + 0.7, 15, 17.4, 1167, 1167.4, k.dark);
  s.quad(round, ...north(rockX(1167) - 1.7, rockX(1167) + 0.7, 15, 17.4, 1166.97));
  s.quad(round, ...south(rockX(1167) - 1.7, rockX(1167) + 0.7, 15, 17.4, 1167.43));
  arms.build(b, k.dark);
  shop(b, ORIGIN, 7.4, 1162, 'Ross Dress for Less (Showcase)', 'four racks deep, dig for it', 'showcase-ross');
  shop(b, ORIGIN, 7.4, 1164.6, 'FlyOver Gift Shop', 'gliders, aviators and your flight photo', 'showcase-flyover');
  // under the footbridge: the pier the walkway ends at, faced in brown, with the guitar standing on it
  const px0 = 5.4;
  block(b, [[px0, 1179.8], [rockX(1179.8), 1179.8], [rockX(1190.4), 1190.4], [px0, 1190.4]], 0, 7.4, k.stone, 6, 4, k.roof);
  b.collider(X(px0), X(rockX(1190.4)), Z(1179.8), Z(1190.4), 0, 7.4, true);
  const shape = new THREE.Shape(art.GUITAR.map(([u, v]) => new THREE.Vector2(u * 7.2, v * 20.5)));
  const body = mesh(b, new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false }), std(b, { color: 0x7a1c1c, roughness: 0.4 }), X(7.6), 7.4, Z(1181.4));
  body.rotation.y = -Math.PI / 2;
  s.quad(s.cell(210, 610, art.guitar), ...west(1181.4, 1188.6, 7.4, 27.9, 6.66));
  const brace = new Beams();
  for (const y of [12, 17, 18.6]) brace.add(new THREE.Vector3(X(7.4), y, Z(1185)), new THREE.Vector3(X(rockX(1185) + 0.2), y, Z(1185)), 0.3);
  brace.build(b, k.dark);
  yield 'ross signs';
  // thin red lines of neon up the silver wall
  const red = new THREE.Color(0xff2038);
  for (let z = 1170; z < cafe; z += 2.25) {
    box(b, rockX(z) - 0.1, rockX(z) + 0.05, 0.5, ROCK_H - 0.6, z, z + 0.09, k.red);
    glow.line(new THREE.Vector3(X(rockX(z) - 0.12), 7.6, Z(z)), new THREE.Vector3(X(rockX(z) - 0.12), ROCK_H - 0.6, Z(z)), red);
  }
  rim(glow, local(ROCK, ORIGIN), ROCK_H + 0.1, new THREE.Color(0xd8a840));
}

// ---- Hard Rock Cafe, ABC Stores, Denny's ------------------------------------------------------------------------------------------------------------

function* rock(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const s = k.signs;
  const z0 = 1195.4;
  const z1 = 1209;
  const x = rockX(1202);
  const deep = x + 7; // the balconies' back wall
  // the ground floor and what is behind the balconies; the two floors in front of it are open to the street and to MGM Road
  block(b, [[x, z0], [72, z0], [71.86, 1210], [x, z1]], 0, 5.4, k.black, 8, 5.4, k.dark);
  block(b, [[deep, z0], [72, z0], [71.86, 1210], [deep, z1 - 0.4]], 5.4, ROCK_H, k.silver, 9, 6, k.roof);
  clearSolid(b, [[x, z0], [72, z0], [72, 1209.4], [x, z1]], ORIGIN, 0, ROCK_H, [], 1.4);
  const cx = x - 0.5;
  box(b, cx, deep, 5.2, 5.8, z0, z1 + 0.5, k.metal);
  box(b, cx, deep, 10.2, 12, z0, z1 + 0.5, k.dark);
  box(b, cx, deep, 15.9, ROCK_H, z0, z1 + 0.5, k.metal);
  for (const [px, pz] of [[cx + 0.5, z0 + 0.5], [cx + 0.5, 1202], [cx + 0.5, z1], [deep - 2, z1]] as const) box(b, px - 0.4, px + 0.4, 5.8, 15.9, pz - 0.4, pz + 0.4, k.metal);
  const bronze = lit(b, { color: 0x5a3a28, emissive: 0xffa860, roughness: 0.7 }, 0.02, 0.28);
  box(b, deep - 0.3, deep, 5.8, 15.9, z0, z1, bronze);
  const rail = new Beams();
  for (const y of [6.85, 13.05]) {
    rail.add(new THREE.Vector3(X(cx + 0.1), y, Z(z0)), new THREE.Vector3(X(cx + 0.1), y, Z(z1 + 0.4)), 0.09);
    rail.add(new THREE.Vector3(X(cx + 0.1), y, Z(z1 + 0.4)), new THREE.Vector3(X(deep), y, Z(z1 + 0.4)), 0.09);
    for (let z = z0; z <= z1 + 0.4; z += 1.1) rail.add(new THREE.Vector3(X(cx + 0.1), y - 1.05, Z(z)), new THREE.Vector3(X(cx + 0.1), y, Z(z)), 0.05);
  }
  rail.build(b, k.metal);
  // tables on the balconies, lamps in their ceilings, a curtain gathered at each side upstairs
  for (const y of [5.8, 12]) for (let z = z0 + 2; z < z1 - 1; z += 2.7) {
    box(b, cx + 1.4, cx + 2.4, y + 0.72, y + 0.8, z, z + 0.9, k.dark);
    box(b, cx + 1.85, cx + 1.95, y, y + 0.72, z + 0.4, z + 0.5, k.dark);
  }
  for (const y of [10.12, 15.82]) for (let z = z0 + 1; z < z1; z += 1.6) for (let dx = 1.5; dx < 6.5; dx += 2.2) box(b, cx + dx, cx + dx + 0.18, y, y + 0.08, z, z + 0.18, k.lamp);
  for (const z of [z0 + 1, 1203, z1 - 1]) box(b, cx + 0.9, cx + 1.1, 12, 15.9, z - 0.35, z + 0.35, std(b, { color: 0x6e4c34, roughness: 0.9 }));
  yield 'hard rock balconies';
  const word = sign(k, 13.4, 2.9, art.hardRock);
  s.quad(word, ...west(z0 - 0.4, z1 - 0.2, 18, 20.9, cx - 0.15));
  // held up from behind, a dark copy for its thickness
  const holds = new Beams();
  for (let z = z0 + 1; z < z1; z += 2.4) holds.add(new THREE.Vector3(X(cx - 0.05), 18, Z(z)), new THREE.Vector3(X(cx - 0.05), 20.4, Z(z)), 0.12);
  holds.build(b, k.dark);
  const news = sign(k, z1 - z0, 1.7, art.ticker('LIVE MUSIC TONIGHT  •  ROCK SHOP OPEN LATE'));
  const q = west(z0, z1 + 0.5, 10.25, 11.95, cx - 0.04);
  k.screens.push({ id: 'hard-rock', art: news, tl: q[0], tr: q[1], br: q[2], bl: q[3] });
  s.quad(sign(k, 6, 1.7, art.ticker('HARD ROCK CAFE')), ...south(cx, cx + 7.4, 10.25, 11.95, z1 + 0.54));
  // the round badge on the corner
  const badge = sign(k, 2.6, 2.6, (g, w, h) => {
    art.rossDisc(g, w, h, false);
    g.fillStyle = '#b8142a';
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.47, 0, Math.PI * 2);
    g.fill();
    art.plate('Hard Rock', null, { font: SCRIPT }, 'CAFE')(g, w, h, false);
  });
  s.quad(badge, ...south(cx + 1.6, cx + 4.2, 16.2, 18.8, z1 + 0.56));
  // street: the cafe's own door, ABC Stores, Denny's
  const fx = (z: number) => Math.min(x, rockX(z)) - 0.06;
  window_(k, 1190.8, 1194.6, 4.2, rockX(1190.8) - 0.1, rockX(1194.6) - 0.1, { goods: 'clothes', door: 0.5, room: '#ffc890', paint: ['#1a1a1c', '#b8142a', '#e8e2d6'] });
  s.quad(sign(k, 3.8, 1, art.plate('Hard Rock Cafe', '#1b1512', { font: SCRIPT, color: '#ff4a4a' })), ...west(1190.8, 1194.6, 4.4, 5.4, rockX(1192) - 0.14));
  window_(k, 1195.6, 1201.6, 3.6, fx(1195.6), fx(1201.6), { goods: 'shelves', door: 0.5, room: '#fff4da', paint: ['#e0a030', '#c8302e', '#2f7a4a', '#2458b8', '#e8e2d6'] });
  cabinet(b, k, sign(k, 6.4, 2.6, art.abc), 1195.4, 1201.8, 3.7, 6.3, cx - 1.1, 1.2);
  for (const z of [1195.5, 1201.3]) box(b, cx - 1, cx - 0.4, 0, 3.7, z, z + 0.4, k.white);
  window_(k, 1202.2, 1208.7, 4.2, fx(1202.2), fx(1208), { goods: 'tables', door: 0.42, room: '#ffdf9e', paint: ['#a8202a', '#c84a2a'] });
  const redPaint = std(b, { color: 0xc01624, roughness: 0.5 });
  for (const z of [1202.2, 1204.2, 1206.3, 1208.4]) box(b, cx - 0.9, cx, 0, 4.7, z - 0.18, z + 0.18, redPaint);
  box(b, cx - 0.9, cx, 3.5, 4.1, 1202, 1208.6, redPaint);
  const diner = sign(k, 3, 1.9, art.dennys, 44);
  s.quad(diner, ...west(1203.7, 1206.7, 3.3, 5.2, cx - 0.95));
  for (const z of [1202.35, 1206.75]) s.quad(diner, ...west(z, z + 1.7, 3.35, 4.45, cx - 0.94));
  shop(b, ORIGIN, cx - 0.9, 1192.7, 'Hard Rock Cafe (Showcase)', 'a Legendary burger and the rock shop', 'showcase-hard-rock');
  shop(b, ORIGIN, cx - 1.6, 1205, "Denny's (Showcase)", 'pancakes and coffee, all night', 'showcase-dennys');
  // MGM Road's side: the long silver wall, its neon lines, the pink wall and the red FlyOver band
  const wide = sign(k, 26, 9, art.heart, 20);
  s.quad(wide, ...south(30, 56, 8, 17, 1210.2));
  s.quad(sign(k, 30, 3, art.flyover(false), 20), ...south(30, 60, 3.6, 6.6, 1210.24));
  box(b, 29.8, 60.2, 3.4, 17.2, 1209.7, 1210.16, k.dark);
  const red = new THREE.Color(0xff2038);
  for (let wx = x + 9; wx < 30; wx += 2.4) {
    box(b, wx, wx + 0.09, 5.6, ROCK_H - 0.4, 1209.6, 1210, k.red);
    glow.line(new THREE.Vector3(X(wx), 5.6, Z(1210.02)), new THREE.Vector3(X(wx), ROCK_H - 0.4, Z(1210.02)), red);
  }
  rim(glow, local([[cx, z0], [deep, z0], [deep, z1 + 0.5], [cx, z1 + 0.5]], ORIGIN), 5.15, new THREE.Color(0xffc070));
  // the glass bridge over MGM Road into the white block
  box(b, 41, 45, 7.6, 8, 1209.5, 1228.6, k.metal);
  box(b, 41, 45, 11.2, 11.6, 1209.5, 1228.6, k.metal);
  box(b, 41.1, 44.9, 8, 11.2, 1209.6, 1228.5, k.teal);
  yield 'hard rock signs';
}

// ---- the white block, the bottle, the glass hall --------------------------------------------------------------------------------------------------------

function* bottle(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const s = k.signs;
  clearSolid(b, SHOWCASE, ORIGIN, 0, 15.5, [], 0.9);
  block(b, [[16.2, 1228.34], [49.89, 1228.37], [49.86, 1256.85], [16.5, 1256.85]], 0, 21, k.white, 8, 8, k.roof);
  // Outback, the red letters along the top, the bear, and the store's glass corner behind the columns
  s.quad(sign(k, 7.4, 2.6, art.outback), ...west(1229.2, 1236.6, 13.4, 16, 16.05));
  const small = sign(k, 1.3, 0.5, art.plate('Coca-Cola', null, { font: SCRIPT, color: '#d8121f' }), 40);
  for (let i = 0; i < 7; i++) s.quad(small, ...west(1229 + i * 2.1, 1230.4 + i * 2.1, 19.6, 20.2, 16.08));
  cabinet(b, k, sign(k, 4.4, 6.4, art.bear), 1229.4, 1233.8, 1.4, 7.8, 15.8);
  box(b, 14.2, 16.4, 8.8, 9.4, 1234.6, 1244.2, k.metal);
  for (const z of [1235, 1239.4, 1243.6]) {
    mesh(b, new THREE.CylinderGeometry(0.42, 0.42, 8.8, 16), k.metal, X(14.8), 4.4, Z(z));
    b.collider(X(14.4), X(15.2), Z(z - 0.42), Z(z + 0.42), 0, 8.8, true);
  }
  window_(k, 1234.8, 1244, 5, 16.1, 16.1, { goods: 'shelves', door: 0.42, room: '#ffe9d8', paint: ['#d8121f', '#f2efe8', '#d8121f', '#8a0a12'] });
  k.street.quad(k.street.cell(9.2 * 22, 3.6 * 22, glass({ goods: 'clothes', metres: 9.2, tall: 3.6, paint: ['#d8121f', '#f2efe8', '#1a1a1c'] })), ...west(1234.8, 1244, 5.1, 8.7, 16.1));
  cabinet(b, k, sign(k, 3, 2.6, art.coke), 1235.4, 1238.4, 5.4, 8, 15.2, 0.3);
  s.quad(sign(k, 3.4, 0.9, art.plate('shop. meet. taste.', '#7c1018', {})), ...west(1235.2, 1238.6, 4.3, 5.2, 15.15));
  shop(b, ORIGIN, 14.9, 1238.7, 'Coca-Cola Store', 'sodas of the world, floats and the polar bear', 'showcase-coca-cola');
  shop(b, ORIGIN, 14.9, 1231.4, 'Outback Steakhouse (Showcase)', 'a Bloomin’ Onion and a sirloin', 'showcase-outback');
  yield 'coke corner';

  // the bottle: green glass in a net of steel, the red band round its shoulder, 100 ft to the lip
  const { x, z, r, h } = BOTTLE;
  const p = (u: number, v: number) => new THREE.Vector2(u * r, v * h);
  const shape: THREE.Vector2[] = [p(0.9, 0), p(1, 0.02), p(1, 0.05), p(0.94, 0.09), p(0.86, 0.17), p(0.8, 0.26), p(0.78, 0.33), p(0.8, 0.4), p(0.835, 0.435)];
  const neck: THREE.Vector2[] = [p(0.79, 0.675), p(0.72, 0.72), p(0.6, 0.78), p(0.49, 0.84), p(0.42, 0.89), p(0.385, 0.93), p(0.375, 0.955)];
  for (const [prof, tint, clear, night, lamp] of [
    [shape, '#0c5c44', 0.86, '#0a4a36', 0.7],
    [neck, '#4fc4b4', 0.5, '#3fe0cc', 0.85],
  ] as const) {
    const g = new THREE.LatheGeometry([...prof], 44);
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 11, pos.getY(i) / 3.8);
    const m = mesh(b, g, net(b, tint, clear, night, lamp), X(x), 0, Z(z));
    m.castShadow = clear > 0.7;
  }
  const band = new THREE.LatheGeometry([p(0.835, 0.435), p(0.885, 0.445), p(0.93, 0.5), p(0.925, 0.58), p(0.87, 0.65), p(0.8, 0.67), p(0.79, 0.675)], 44);
  const wrap = b.res.canvas(1536, 256);
  art.label(wrap.getContext('2d') as CanvasRenderingContext2D, 1536, 256, false);
  const tex = b.res.texture(new THREE.CanvasTexture(wrap));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  const pos = band.getAttribute('position') as THREE.BufferAttribute;
  const uv = band.getAttribute('uv') as THREE.BufferAttribute;
  // the middle of one script faces the Boulevard
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) - 0.75 + 1 / 6 + 1, (pos.getY(i) / h - 0.435) / 0.24);
  mesh(b, band, lit(b, { map: tex, emissiveMap: tex, roughness: 0.4 }, 0.12, 0.95), X(x), 0, Z(z));
  const steel = std(b, { color: 0x1f5a4c, roughness: 0.4, metalness: 0.5 });
  mesh(b, new THREE.CylinderGeometry(0.42 * r, 0.42 * r, 0.7, 32), steel, X(x), h * 0.962, Z(z));
  mesh(b, new THREE.CylinderGeometry(0.34 * r, 0.34 * r, 0.8, 32), steel, X(x), h * 0.985, Z(z));
  mesh(b, new THREE.CylinderGeometry(1.03 * r, 1.06 * r, 0.8, 32), std(b, { color: 0x3a3a3c, roughness: 0.8 }), X(x), 0.4, Z(z));
  b.collider(X(x - r * 0.72), X(x), Z(z - r * 0.72), Z(z + r * 0.72), 0, h, true);
  const gl = new THREE.Color(0x58ffc0);
  for (const v of [0.43, 0.68, 0.955]) for (let i = 0; i < 20; i++) {
    const rr = r * (v < 0.5 ? 0.84 : v < 0.7 ? 0.8 : 0.4);
    const a = (i * Math.PI) / 10;
    const c = ((i + 1) * Math.PI) / 10;
    glow.line(new THREE.Vector3(X(x) + Math.cos(a) * rr, h * v, Z(z) + Math.sin(a) * rr), new THREE.Vector3(X(x) + Math.cos(c) * rr, h * v, Z(z) + Math.sin(c) * rr), gl);
  }
  yield 'bottle';

  // the glass hall under its low arched roof: glass steps down on its north side, SHOWCASE in it, Marshalls under it
  block(b, [[16.5, 1256.85], [49.86, 1256.85], [49.8, 1264], [12.9, 1264.9]], 0, 16, k.hall, 7, 6, k.roof);
  block(b, [[12.85, 1264.9], [49.8, 1264.9], [49.8, 1279.4], [11.4, 1279.4], [11.4, 1268.09], [12.85, 1268.09]], 0, 21.6, k.hall, 7, 6, k.roof);
  // above the lower step the glass is set back a little and goes on up to the arch, as everywhere under it
  block(b, [[17.2, 1257.2], [49.8, 1257.2], [49.8, 1264.9], [13.5, 1264.9]], 16, 21.4, k.hall, 7, 6, k.roof);
  const mid = 1273.4;
  const half = 16.8;
  /** The arch's front edge keeps to the glass below it, half a metre out. */
  const lip = (zz: number) => X(zz < 1264.9 ? 12.4 + ((1264.9 - zz) / 8.1) * 3.9 : zz < 1284 ? 10.8 : 10.8 + ((zz - 1284) / 7) * 2.4);
  const rise = (zz: number) => 21.9 + 3.6 * Math.sqrt(Math.max(0, 1 - ((zz - mid) / half) ** 2)) - 0.4;
  const n = 14;
  const vault = b.res.geometry(new THREE.BufferGeometry());
  const vp: number[] = [];
  const quad = (a: V3, c: V3, d: V3, e: V3) => vp.push(...a, ...c, ...d, ...a, ...d, ...e);
  const vx1 = X(36);
  for (let i = 0; i < n; i++) {
    const za = mid - half + (2 * half * i) / n;
    const zb = mid - half + (2 * half * (i + 1)) / n;
    const [ya, yb] = [rise(za), rise(zb)];
    const [xa, xb] = [lip(za), lip(zb)];
    quad([xa, 21.3, Z(za)], [xb, 21.3, Z(zb)], [xb, yb, Z(zb)], [xa, ya, Z(za)]);
    quad([vx1, ya, Z(za)], [vx1, yb, Z(zb)], [vx1, 21.3, Z(zb)], [vx1, 21.3, Z(za)]);
    quad([xa, ya, Z(za)], [xb, yb, Z(zb)], [vx1, yb, Z(zb)], [vx1, ya, Z(za)]);
    quad([xb, 21.3, Z(zb)], [xa, 21.3, Z(za)], [vx1, 21.3, Z(za)], [vx1, 21.3, Z(zb)]);
  }
  for (const [zz, flip] of [[mid - half, false], [mid + half, true]] as const) {
    const c: V3[] = [[vx1, 21.3, Z(zz)], [lip(zz), 21.3, Z(zz)], [lip(zz), rise(zz), Z(zz)], [vx1, rise(zz), Z(zz)]];
    if (flip) c.reverse();
    quad(c[0], c[1], c[2], c[3]);
  }
  vault.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
  vault.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((vp.length / 3) * 2), 2));
  vault.computeVertexNormals();
  mesh(b, vault, std(b, { color: 0x5b5f66, roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide }));
  s.quad(sign(k, 9, 2, art.plate('SHOWCASE', null, { font: SANS, color: '#bfe6ea' })), ...west(1266.6, 1277.6, 15.6, 18, 11.28));
  cabinet(b, k, sign(k, 13.2, 2.8, art.marshalls), 1266, 1279.2, 3.8, 6.6, 10.6, 1);
  window_(k, 1265.2, 1279.2, 3.7, 11.32, 11.32, { goods: 'racks', door: 0.55, paint: ['#14336e', '#c8506a', '#e8e2d6', '#5a7a4a'] });
  k.street.quad(k.street.cell(8 * 24, 4.4 * 24, glass({ goods: 'clothes', metres: 8, tall: 4.4 })), ...west(1257.4, 1264.6, 0.1, 4.5, 16.2, 12.94));
  cabinet(b, k, sign(k, 1.8, 2.3, art.coke, 44), 1258.6, 1260.4, 4.8, 7.1, 14.6, 0.3);
  shop(b, ORIGIN, 10.2, 1272.8, 'Marshalls (Showcase)', 'down the escalator, a treasure hunt', 'showcase-marshalls');
  yield 'glass hall';
}

/** The bottle's glass: one colour, seen through, in a net of thin steel, four panes by four. Both sides are drawn, so the far net shows through the near glass. */
function net(b: DistrictBuilder, tint: string, clear: number, night: string, lamp: number): THREE.MeshStandardMaterial {
  const size = 256;
  const tex = (glassy: string, steel: string, alpha: number) => {
    const c = b.res.canvas(size, size);
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.globalAlpha = alpha;
    g.fillStyle = glassy;
    g.fillRect(0, 0, size, size);
    g.globalAlpha = 1;
    g.fillStyle = steel;
    for (let i = 0; i < 4; i++) {
      g.fillRect(i * 64, 0, 3, size);
      g.fillRect(0, i * 64, size, 3);
    }
    const t = b.res.texture(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  return lit(b, { map: tex(tint, '#0b3a30', clear), emissiveMap: tex(night, '#052019', 1), transparent: true, side: THREE.DoubleSide, roughness: 0.08, metalness: 0.3 }, 0, lamp);
}

// ---- M&M'S World -------------------------------------------------------------------------------------------------------------------------------------------

/** A candy with arms, legs, white gloves and shoes: `s` metres from sole to crown, looking west. */
function candy(b: DistrictBuilder, k: Kit, color: Sweet, wx: number, y: number, wz: number, s: number, arms: readonly [V3, V3], boots = 0xf4f2ee, lean = 0): void {
  const skin = std(b, { color: 0xe8c49a, roughness: 0.6 });
  const boot = std(b, { color: boots, roughness: 0.4 });
  const at = (dx: number, dy: number, dz: number) => new THREE.Vector3(X(wx) + dx * s, y + dy * s, Z(wz) + dz * s + lean * dy * s);
  const put = (g: THREE.BufferGeometry, m: THREE.Material, v: THREE.Vector3) => mesh(b, g, m, v.x, v.y, v.z);
  const limb = (a: THREE.Vector3, c: THREE.Vector3, r: number, m: THREE.Material) => {
    const g = new THREE.CylinderGeometry(r, r, a.distanceTo(c), 8, 1, true);
    const o = put(g, m, a.clone().add(c).multiplyScalar(0.5));
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize());
  };
  const body = put(dyed(new THREE.SphereGeometry(1, 24, 16), color), k.candy, at(0, 0.62, 0));
  body.scale.set(0.24 * s, 0.38 * s, 0.33 * s);
  for (const e of [-1, 1]) {
    const eye = put(dyed(new THREE.SphereGeometry(0.085 * s, 12, 10), 'white'), k.candy, at(-0.185, 0.78, e * 0.085));
    eye.scale.set(0.7, 1.25, 1);
    put(new THREE.SphereGeometry(0.04 * s, 10, 8), k.dark, at(-0.235, 0.77, e * 0.07));
    limb(at(0, 0.3, e * 0.13), at(-0.02, 0.06, e * 0.15), 0.028 * s, skin);
    const shoe = put(new THREE.SphereGeometry(0.1 * s, 12, 8), boot, at(-0.06, 0.05, e * 0.16));
    shoe.scale.set(1.5, 0.55, 0.9);
    const hand = arms[e < 0 ? 0 : 1];
    limb(at(0, 0.6, e * 0.3), at(hand[0], hand[1], hand[2]), 0.026 * s, skin);
    put(dyed(new THREE.SphereGeometry(0.062 * s, 10, 8), 'white'), k.candy, at(hand[0], hand[1], hand[2]));
  }
  const smile = put(new THREE.TorusGeometry(0.11 * s, 0.013 * s, 6, 14, Math.PI), k.dark, at(-0.222, 0.62, 0));
  smile.rotation.set(0, Math.PI / 2, Math.PI);
  // the m on the belly, tipped to lie on the shell
  const shell = (dy: number, dz: number): number => -0.24 * Math.sqrt(1 - ((dy - 0.62) / 0.38) ** 2 - (dz / 0.33) ** 2);
  for (const dz of [-0.075, 0, 0.075]) put(dyed(new THREE.BoxGeometry(0.014 * s, 0.085 * s, 0.027 * s), 'white'), k.candy, at(shell(0.4, dz) - 0.005, 0.4, dz)).rotation.z = 0.42;
  for (const dz of [-0.0375, 0.0375]) {
    const arch = put(dyed(new THREE.TorusGeometry(0.0375 * s, 0.0135 * s, 5, 8, Math.PI), 'white'), k.candy, at(shell(0.44, dz) - 0.005, 0.44, dz));
    arch.rotation.set(0, Math.PI / 2, 0.3, 'ZYX');
  }
}

function* mms(b: DistrictBuilder): Generator<string> {
  const k = kitOf(b);
  const s = k.signs;
  // the bowed front, as the outline draws it, from the hall's edge to the flat fronts
  const bow = SHOWCASE.slice(5, 23);
  block(b, [...bow, [11.4, 1279.4], [49.8, 1279.4], [49.8, 1297]], 0, 21.4, k.black, 8, 7, k.roof);
  box(b, 12.3, 15, 0, 20.4, 1295.6, 1297.2, k.white);
  // the white shelf with the candy buttons, bowed like the wall under it, and the windows
  const edge = bow.filter(([, z]) => z <= 1295.4).concat([[11.05, 1279.5]]).sort((p, q) => p[1] - q[1]);
  const cloth = lit(b, { color: 0xf0ede8, emissive: 0xffe6f4, roughness: 0.6 }, 0, 0.3);
  const out = 1.7;
  const [e0, e1] = [edge[0][1], edge[edge.length - 1][1]];
  const strip = sign(k, 16, 1.7, art.buttons);
  const cut = (c: Cell, u0: number, u1: number): Cell => ({ ...c, u0: c.u0 + (c.u1 - c.u0) * u0, u1: c.u0 + (c.u1 - c.u0) * u1 });
  const win = k.street.cell(16 * GLASS_PX, 3.1 * GLASS_PX, glass({ goods: 'shelves', metres: 16, tall: 3.1, door: 0.42, room: '#ffc0e6', panes: 9, paint: ['#d61f26', '#f07a1c', '#f5c71c', '#2b9a45', '#1f63c4', '#5b3420'] }));
  for (let i = 0; i + 1 < edge.length; i++) {
    const [ax, az] = edge[i];
    const [cx, cz] = edge[i + 1];
    if (cz - az < 0.02) continue;
    const u = [(az - e0) / (e1 - e0), (cz - e0) / (e1 - e0)] as const;
    k.street.quad(cut(win, u[0], u[1]), ...west(az, cz, 0.05, 3.15, ax - 0.07, cx - 0.07));
    s.quad(cut(strip, u[0], u[1]), ...west(az, cz, 3.2, 4.9, ax - out, cx - out));
    const top: Ring = [[ax - out + 0.02, az], [ax + 0.2, az], [cx + 0.2, cz], [cx - out + 0.02, cz]];
    lid(b, local(top, ORIGIN), 4.9, cloth);
    soffit(b, local(top, ORIGIN), 3.2, cloth);
  }
  for (const [px, z] of [[edge[0][0], e0], [edge[edge.length - 1][0], e1]] as const) box(b, px - out, px + 0.2, 3.2, 4.9, z - 0.1, z + 0.1, cloth);
  yield 'candy shelf';
  // the bag: a tilted pillow, with candies falling out of its low end
  const tilt = -0.36;
  const [bz, by, bw, bh] = [1288.4, 13.6, 6.2, 12.6];
  const bagX = 9.6;
  const bagG = new THREE.BoxGeometry(1.5, bh * 0.94, bw, 1, 8, 4);
  const bp = bagG.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const v = Math.abs(bp.getY(i)) / (bh * 0.47);
    bp.setX(i, bp.getX(i) * (1 - 0.8 * v ** 3));
  }
  bagG.computeVertexNormals();
  const pill = mesh(b, dyed(bagG, 'yellow'), k.candy, X(bagX), by, Z(bz));
  pill.rotation.x = tilt;
  const face = sign(k, bw, bh, art.bag, 40);
  const strips = 8; // the picture bends with the pillow
  for (let i = 0; i < strips; i++) {
    const v0 = i / strips;
    const v1 = (i + 1) / strips;
    const bulge = (v: number) => bagX - 0.75 * (1 - 0.8 * Math.abs(v * 2 - 1) ** 3) - 0.05;
    const at = (u: number, v: number): V3 => {
      const dz = (u - 0.5) * bw;
      const dy = (0.5 - v) * bh;
      return [X(bulge(v)), by + dy * Math.cos(tilt) - dz * Math.sin(tilt), Z(bz + dz * Math.cos(tilt) + dy * Math.sin(tilt))];
    };
    s.quad({ ...face, v1: face.v1 - (face.v1 - face.v0) * v0, v0: face.v1 - (face.v1 - face.v0) * v1 }, at(0, v0), at(1, v0), at(1, v1), at(0, v1));
  }
  const hold = new Beams();
  for (const [dy, dz] of [[3, 0], [-3, 0], [0, 1.5]] as const) hold.add(new THREE.Vector3(X(bagX + 0.3), by + dy, Z(bz + dz)), new THREE.Vector3(X(15), by + dy, Z(bz + dz)), 0.3);
  hold.build(b, k.dark);
  for (let i = 0; i < 13; i++) {
    const g = mesh(b, dyed(new THREE.SphereGeometry(0.5, 14, 10), COLORS[i % 6]), k.candy, X(bagX - 0.4 + b.rand() * 0.8), 5.6 + (i % 5) * 0.52 + b.rand() * 0.2, Z(1289.8 + ((i * 5) % 7) * 0.52));
    g.scale.set(0.6, 1, 1);
    g.rotation.x = b.rand() * 3;
  }
  yield 'candy bag';
  candy(b, k, 'yellow', 9.7, 4.9, 1283.4, 6.8, [[-0.1, 0.42, -0.46], [-0.12, 0.8, 0.5]]);
  candy(b, k, 'red', 10.6, 4.9, 1295.6, 5.6, [[-0.1, 0.86, -0.42], [-0.1, 0.5, 0.48]]);
  // Green sits on the bag's high corner
  candy(b, k, 'green', 9.8, 16.4, 1282.3, 6.2, [[-0.05, 0.42, -0.45], [-0.1, 0.52, 0.5]], 0xf6f4f0);
  yield 'candy people';
}

// ---- Skechers to Lids ----------------------------------------------------------------------------------------------------------------------------------------

function* fronts(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const s = k.signs;
  const F = FRONTS;
  const x = 12.2;
  const flat = (f: readonly [number, number, number], m: THREE.Material, y0 = 0, front = x) => block(b, rect(front, 49.75, f[0], f[1]), y0, f[2], m, 7, 6, k.roof);
  // Skechers, the food court and the stage: two floors of shops under a glass box that leans out over them
  flat([F.skechers[0], F.stage[1], 8.2], k.black);
  const over = 10.9;
  block(b, rect(over, 49.75, F.skechers[0], F.stage[1]), 8.2, 21, k.teal, 7, 6, k.roof);
  soffit(b, local(rect(over, x, F.skechers[0], F.stage[1]), ORIGIN), 8.2, k.dark);
  for (let z = F.skechers[0] + 1; z < F.stage[1]; z += 1.8) box(b, over + 0.5, over + 0.7, 8.12, 8.19, z, z + 0.8, k.lamp);
  const upstairs = k.street.cell(25 * 20, 3 * 20, glass({ goods: 'tables', metres: 25, tall: 3, room: '#eef7d0' }));
  s.quad(sign(k, 3, 0.9, art.plate('Popeyes', null, { color: '#ffffff' })), ...west(1300.4, 1303.6, 6.9, 7.8, x - 0.12));
  s.quad(sign(k, 3, 0.9, art.plate('SUBWAY', null, { color: '#ffd23a' })), ...west(1322, 1325, 6.9, 7.8, x - 0.12));
  k.street.quad(upstairs, ...west(1300, 1326, 4.95, 7.95, x - 0.07));
  // the blade
  box(b, 8.9, 10.9, 8, 21.8, 1299, 1299.8, k.dark);
  const run = sign(k, 2, 13.8, (g, w, h) => {
    g.fillStyle = '#1d3a86';
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI / 2);
    g.translate(-h / 2, -w / 2);
    art.plate('SKECHERS', null, { font: "italic 900 100px 'Arial Black', Arial, sans-serif" })(g, h, w, false);
    g.restore();
  });
  s.quad(run, ...north(8.9, 10.9, 8, 21.8, 1298.97));
  s.quad(run, ...south(8.9, 10.9, 8, 21.8, 1299.83));
  cabinet(b, k, sign(k, 14.4, 7.2, art.court, 34), 1304.4, 1318.8, 14, 21.2, over - 0.5, 0.5);
  cabinet(b, k, sign(k, 10.6, 7.2, art.stage), 1319, 1329.6, 14, 21.2, over - 0.5, 0.5, 'stage');
  s.quad(sign(k, 24.6, 2.8, art.westgate, 24), ...west(1304.6, 1329.2, 10.7, 13.5, over - 0.1));
  cabinet(b, k, sign(k, 8.6, 1.9, art.plate('FOOD COURT', '#33271f', { font: "900 100px 'Arial Black', Arial, sans-serif", color: '#ffb95e' })), 1304.4, 1313, 8.3, 10.2, over - 0.4, 0.4);
  cabinet(b, k, sign(k, 5.8, 1.9, art.breeze), 1313.1, 1318.9, 8.3, 10.2, over - 0.4, 0.4);
  cabinet(b, k, sign(k, 10.6, 1.9, art.strange), 1319, 1329.6, 8.3, 10.2, over - 0.4, 0.4);
  yield 'food court boards';
  // their street: Skechers' portal, the food court's marquee and escalators, Breeze's bar, the shut store
  window_(k, 1297.6, 1303.9, 3.4, x - 0.06, x - 0.06, { goods: 'shoes', door: 0.5, room: '#f2f4ff', paint: ['#e8e8ee', '#d8323a', '#2458b8', '#1a1a1c', '#7fc8a0'] });
  box(b, x - 1.3, x, 3.4, 4.7, 1297.3, 1304.2, k.dark);
  s.quad(sign(k, 6.9, 1.3, art.plate('SKECHERS', '#141a3a', { font: "italic 900 100px 'Arial Black', Arial, sans-serif" })), ...west(1297.3, 1304.2, 3.4, 4.7, x - 1.33));
  window_(k, 1304.8, 1312.8, 3.4, x - 0.06, x - 0.06, { goods: 'counter', door: 0.5, room: '#ffcf90', paint: ['#5a2a1a', '#c8302e', '#e08a2a', '#2f7a4a'] });
  box(b, x - 2.4, x, 3.4, 5.9, 1305, 1312.4, k.dark);
  const menu = sign(k, 7.4, 2.5, (g, w, h) => {
    art.plate('', '#efe9dc')(g, w, h, false);
    art.plate('', '#1c1512')(g, w, h * 0.42, false);
    art.plate('FOOD COURT', null, { font: "900 100px 'Arial Black', Arial, sans-serif", color: '#ffc23a' })(g, w, h * 0.42, false);
    ['SBARRO', 'POPEYES', 'DEL TACO', 'PANDA', 'SUBWAY', 'INDIA EXPRESS'].forEach((t, i) => {
      g.save();
      g.translate((w * (i % 3)) / 3 + 4, h * (0.45 + Math.floor(i / 3) * 0.27));
      art.plate(t, ['#c4121f', '#e2681c', '#17813b', '#8a1a1a', '#0a8a43', '#d08a1c'][i], {})(g, w / 3 - 8, h * 0.23, false);
      g.restore();
    });
  });
  s.quad(menu, ...west(1305, 1312.4, 3.4, 5.9, x - 2.43));
  for (const z of [1305.1, 1312.1]) box(b, x - 2.3, x - 2, 0, 3.4, z, z + 0.3, k.metal);
  for (let z = 1305.4; z < 1312.2; z += 0.7) box(b, x - 2.3, x - 2.15, 3.33, 3.4, z, z + 0.15, k.lamp);
  window_(k, 1313.4, 1318.6, 3, x - 0.06, x - 0.06, { goods: 'counter', room: '#ffe4c0', paint: ['#e8e4de', '#f07a1c', '#e23b5a', '#f5c71c', '#4ab8d8'], panes: 1 });
  s.quad(sign(k, 5, 1.2, art.breeze), ...west(1313.4, 1318.6, 3.3, 4.6, x - 0.1));
  // the shutter
  box(b, x - 0.5, x, 0, 4.6, 1319.4, 1329.4, k.dark);
  for (let y = 0.1; y < 3.2; y += 0.14) box(b, x - 0.56, x - 0.5, y, y + 0.09, 1320.4, 1326.4, k.metal);
  shop(b, ORIGIN, x - 1.2, 1300.8, 'Skechers (Showcase)', 'memory foam and slip-ins', 'showcase-skechers');
  shop(b, ORIGIN, x - 1.3, 1308.8, 'Showcase Food Court', 'Popeyes, Del Taco, Sbarro, Panda and more', 'showcase-food-court');
  shop(b, ORIGIN, x - 1.2, 1316, 'Breeze Daiquiri Bar', 'a wall of frozen daiquiris', 'showcase-breeze', 'bar');
  yield 'food court street';

  // Five Guys in the black glass, Aerie, Raising Cane's
  flat(F.recess, k.black, 0, x + 1.5);
  flat(F.black, k.black);
  flat(F.aerie, k.stone);
  flat(F.canes, k.stone);
  s.quad(sign(k, 5.6, 3.6, art.fiveGuys, 36), ...west(1335.8, 1341.6, 12.8, 16.5, x - 0.1));
  window_(k, 1334.9, 1342.5, 3.4, x - 0.06, x - 0.06, { goods: 'tables', door: 0.6, room: '#ffe6d0', paint: ['#d8121f', '#efe9e0'] });
  k.street.quad(k.street.cell(7.6 * 22, 3.2 * 22, glass({ goods: 'tables', metres: 7.6, tall: 3.2, room: '#ffe6d0', paint: ['#d8121f', '#efe9e0'] })), ...west(1334.9, 1342.5, 4.4, 7.6, x - 0.06));
  s.quad(sign(k, 7.6, 0.85, art.plate('FIVE GUYS  BURGERS and FRIES', '#d8121f', {})), ...west(1334.9, 1342.5, 3.5, 4.35, x - 0.08));
  cabinet(b, k, sign(k, 9, 2.2, art.plate('aerie', '#50603c', { font: SCRIPT, color: '#ffe9a8' })), 1343.2, 1352.2, 13.4, 15.6, x - 0.8, 0.8);
  cabinet(b, k, sign(k, 9, 9.6, art.aerieBoard, 26), 1343.2, 1352.2, 3.8, 13.4, x - 0.7, 0.7, 'aerie');
  window_(k, 1343.4, 1352, 3.4, x - 0.06, x - 0.06, { goods: 'clothes', door: 0.5, paint: ['#f5a8c0', '#e8e2d6', '#a8c0a0', '#f0c8a0'] });
  cabinet(b, k, sign(k, 7.6, 11.8, art.canes, 26), 1353, 1360.6, 3.8, 15.6, x - 0.7, 0.7, 'canes');
  window_(k, 1353, 1360.6, 3.4, x - 0.06, x - 0.06, { goods: 'counter', door: 0.5, room: '#ffd8a0', paint: ['#c41222', '#f5b01c', '#e8e2d6'] });
  box(b, x - 2.6, x, 4.4, 16.4, 1360.9, 1361.5, k.dark);
  const chicken = sign(k, 1.9, 12, (g, w, h) => {
    g.fillStyle = '#d4141f';
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-Math.PI / 2);
    g.translate(-h / 2, -w / 2);
    art.plate("RAISING CANE'S", null, { font: SANS })(g, h, w, false);
    g.restore();
  });
  s.quad(chicken, ...north(x - 2.6, x - 0.7, 4.4, 16.4, 1360.87));
  s.quad(chicken, ...south(x - 2.6, x - 0.7, 4.4, 16.4, 1361.53));
  shop(b, ORIGIN, x - 1.2, 1339.4, 'Five Guys (Showcase)', 'burgers, fries and free peanuts', 'showcase-five-guys');
  shop(b, ORIGIN, x - 1.2, 1347.7, 'Aerie (Showcase)', 'loungewear and leggings', 'showcase-aerie');
  shop(b, ORIGIN, x - 1.2, 1356.8, 'Raising Cane’s (Showcase)', 'chicken fingers and one sauce', 'showcase-canes');
  yield 'chicken';

  // T-Mobile: the quilted magenta wall, its tall dark way in, the screen over it
  const [m0, m1] = F.mobile;
  flat(F.mobile, k.black);
  box(b, x - 0.9, x, 12.6, 21.4, m0, m1, k.dark);
  const t = west(m0 + 0.5, m1 - 0.5, 13, 21, x - 0.94);
  k.screens.push({ id: 't-mobile', art: sign(k, 13.4, 8, art.tScreen, 26), tl: t[0], tr: t[1], br: t[2], bl: t[3] });
  s.quad(sign(k, 14, 8.6, art.quilt, 26), ...west(m0 + 0.2, m1 - 0.2, 3.9, 12.6, x - 0.12));
  box(b, x - 0.7, x, 0, 9.6, m0 + 1.2, m0 + 1.7, k.dark);
  box(b, x - 0.7, x, 0, 9.6, m0 + 6.3, m0 + 6.8, k.dark);
  box(b, x - 0.7, x, 9.2, 9.8, m0 + 1.2, m0 + 6.8, k.dark);
  k.street.quad(k.street.cell(4.6 * GLASS_PX, 9.1 * 22, glass({ goods: 'counter', metres: 4.6, tall: 9.1, door: 0.5, room: '#ff9ad8', paint: ['#d6006e', '#f2efe8', '#5a0a4a'] })), ...west(m0 + 1.7, m0 + 6.3, 0.05, 9.2, x - 0.2));
  window_(k, m0 + 7, m1 - 0.3, 3.7, x - 0.06, x - 0.06, { goods: 'counter', room: '#ffc0e4', paint: ['#d6006e', '#f2efe8', '#f2efe8'] });
  s.quad(sign(k, 7.6, 1.9, art.plate('T-Mobile', null, { font: "bold 100px Arial, sans-serif" })), ...west(m0 + 5.2, m0 + 13, 5, 6.9, x - 0.75));
  shop(b, ORIGIN, x - 1.3, m0 + 4, 'T-Mobile Signature Store', 'chargers, cases and a lot of magenta', 'showcase-t-mobile');
  // Lids on the corner: the great screen, round onto the south side, over a glass box
  const [l0, l1] = F.lids;
  flat([l0, l1, 9.2], k.teal, 0, x + 1);
  block(b, rect(x - 0.6, 49.75, l0, l1), 9.2, 21, k.black, 7, 6, k.roof);
  soffit(b, local(rect(x - 0.6, x + 1.2, l0, l1), ORIGIN), 9.2, k.dark);
  b.collider(X(x - 0.6), X(x + 1), Z(l0), Z(l1), 9.2, 21, true);
  const hats = sign(k, 13.6, 11.6, art.lids, 28);
  const l = west(l0 + 0.05, l1, 9.4, 21, x - 0.66);
  k.screens.push({ id: 'lids', art: hats, tl: l[0], tr: l[1], br: l[2], bl: l[3] });
  const side = south(x - 0.6, x + 9, 9.4, 21, l1 + 0.06);
  k.screens.push({ id: 'lids-south', art: { ...hats, u1: hats.u0 + (hats.u1 - hats.u0) * 0.8 }, tl: side[0], tr: side[1], br: side[2], bl: side[3] });
  box(b, x - 0.5, x + 1, 0, 9.2, l0, l0 + 2.2, k.dark);
  s.quad(sign(k, 2.2, 9.2, art.camo, 20), ...west(l0, l0 + 2.2, 0, 9.2, x - 0.53));
  b.collider(X(x - 0.5), X(x + 1), Z(l0), Z(l0 + 2.2), 0, 9.2, true);
  window_(k, l0 + 2.6, l1 - 0.2, 3.6, x + 0.94, x + 0.94, { goods: 'hats', door: 0.4, room: '#d8f0ff', paint: ['#d41f2b', '#1f5fd0', '#1a1a1c', '#e8e2d6', '#7f8a5a', '#f0a030'] });
  s.quad(sign(k, 3.4, 1.2, art.plate('Lids', '#0f3a44', { font: "italic 900 100px 'Arial Black', Arial, sans-serif" })), ...west(l0 + 3.4, l0 + 6.8, 3.9, 5.1, x + 0.9));
  shop(b, ORIGIN, x - 0.2, l0 + 7, 'Lids (Showcase)', 'caps stitched while you wait', 'showcase-lids');
  rim(glow, local(rect(over, 49.75, F.skechers[0], F.stage[1]), ORIGIN), 21.1, new THREE.Color(0x4aa0c0));
  // plant on the roofs
  for (const [rx, rz, w, d, y] of [[30, 1236, 7, 5, 21], [36, 1308, 9, 6, 21], [28, 1322, 5, 5, 21], [34, 1346, 8, 6, 15.6], [32, 1368, 6, 5, 21], [40, 1290, 6, 6, 21.4]] as const) box(b, rx, rx + w, y, y + 2.2, rz, rz + d, k.metal);
  yield 'corner';

  boards(b, k.screens, MORE);
  for (const [z0, z1, name] of [[1115, 1186, 'Showcase Mall'], [1186, 1224, 'Hard Rock Cafe'], [1224, 1262, 'Coca-Cola Store'], [1262, 1296, "M&M'S World"], [1296, 1384, undefined]] as const) b.building(38 - ORIGIN.x, (z0 + z1) / 2 - ORIGIN.z, 56, z1 - z0, '#c9c2b4', name);
  // two draws for every sign and window on the block
  yield* s.build(0.32, 0.85, { alphaTest: 0.5, roughness: 0.5 });
  yield* k.street.build(0.04, 0.85, { roughness: 0.25, metalness: 0.1 });
  kits.delete(b);
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  return raiseDistrict(registry, {
    id: 'hero-showcase',
    zone: 'Showcase Mall',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 330, near: LOW_NEAR,
    paving: 0xb9b0a2,
    estimate: { vertices: 40000, geometryMB: 2, canvasMB: 38 },
    pieces: [target, ross, rock, bottle, mms, fronts],
  });
}
