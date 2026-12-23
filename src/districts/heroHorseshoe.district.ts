// The Horseshoe at true size, by hand, where the map puts it: the H of the two main slabs over the casino, the slab that reaches for the
// Strip with its tan end wall and the name running down it under the chip, the flat porte-cochere, the tall sign with its screen, and the
// Grand Bazaar's little coloured roofs on the sidewalk. Walls stand open where the drives run under them. Numbers: heroHorseshoePlan.ts.
// Lab entry: `?district=heroHorseshoe`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { inset, lid, lit, mesh, picture, slab, std, walls } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { BAZAAR, CANOPY, CASINO_BACK, CASINO_MAIN, GARAGE, GIORDANOS, OLE_RED, ORIGIN, ROADS, SITE, TOWER_EAST, TOWER_WEST } from './heroHorseshoePlan.ts';
import { clearSolid, lettering, local, near, openWalls, panel, post, raiseDistrict, rim, shopfront, soffit, windows } from './rowKit.ts';
import type { Ring } from './rowKit.ts';
import { clearing } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { SERIF, show } from './ledArt.ts';

const BASE_H = 22;
/** The back wing, under the monorail. */
const BACK_H = 8.2;
const TOWER_H = 80;
/** Where the tall sign stands on the sidewalk. */
export const PYLON = { x: 13, z: 122, w: 9, d: 2.6, h: 46 } as const;

const x = (wx: number) => wx - ORIGIN.x;
const z = (wz: number) => wz - ORIGIN.z;
const WEST = -Math.PI / 2;
const NORTH = Math.PI;

/** The chip and the horseshoe on it, the way the logo reads from the street. */
function chip(g: Ctx): void {
  g.fillStyle = '#f4f1ea';
  g.beginPath();
  g.arc(128, 128, 124, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#17171a';
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    g.arc(128, 128, 124, (i * Math.PI) / 4, (i * Math.PI) / 4 + 0.32);
    g.arc(128, 128, 96, (i * Math.PI) / 4 + 0.32, (i * Math.PI) / 4, true);
    g.fill();
  }
  g.strokeStyle = '#17171a';
  g.lineWidth = 24;
  g.beginPath();
  g.arc(128, 120, 46, Math.PI * 0.75, Math.PI * 2.25);
  g.stroke();
}

function* slabs(b: DistrictBuilder, glow: Glow): Generator<string> {
  const face = windows(b, { wall: '#bdb6a6', night: '#3f3d46', glass: '#222a3a', room: '#ffdca0', cols: 4, rows: 6, w: 0.82, h: 0.6, band: '#f1eee4' }, 0.85, 0.3);
  const tan = lit(b, { color: 0xd9c5a0, emissive: 0x9c7a46, roughness: 0.85 }, 0, 0.55);
  const blue = windows(b, { wall: '#8fb4d8', night: '#24508c', glass: '#4d86c4', room: '#bfe0ff', cols: 4, rows: 2, w: 0.92, h: 0.84 }, 1.05, 0.5, 0.35);
  const roof = std(b, { color: 0x77736a, roughness: 0.95 });
  const white = new THREE.Color(0xbfd8ff);
  for (const [ring, from] of [[TOWER_EAST, BASE_H], [TOWER_WEST, 0]] as [Ring, number][]) {
    openWalls(b, ring, ORIGIN, from, TOWER_H - 8, face, 11, 3.1, ROADS);
    openWalls(b, ring, ORIGIN, TOWER_H - 8, TOWER_H, blue, 9, 8);
    lid(b, local(ring, ORIGIN), TOWER_H, roof);
    const lip = inset(local(ring, ORIGIN), -0.6);
    walls(b, lip, TOWER_H - 8.6, TOWER_H - 8, tan, 4, 1);
    walls(b, lip, TOWER_H, TOWER_H + 0.8, tan, 4, 1);
    rim(glow, lip, TOWER_H + 1, white);
  }
  clearSolid(b, TOWER_WEST, ORIGIN, 0, TOWER_H, ROADS, 3);
  yield 'horseshoe towers';

  // the west slab's end wall, proud of the tower, with the name running down it and the chip above
  slab(b, x(55), x(58), 14, TOWER_H + 6, z(154), z(172), tan);
  const down = lettering(b, 'HORSESHOE', 7, 42, { color: '#2a2018', back: '#d9c5a0', down: true, font: 'bold 100px Georgia, serif', day: 0, night: 0.75 });
  panel(b, down, x(54.9), 49, z(163), 7, 42, WEST);
  const art = picture(b, 256, 256, chip, false);
  const badge = lit(b, { map: art, emissiveMap: art, alphaTest: 0.45, roughness: 0.4 }, 0.1, 1);
  panel(b, badge, x(54.9), 76, z(163), 10, 10, WEST);
  // the name again high on the main slabs, to the north and over the casino to the west
  const gold = lettering(b, 'HORSESHOE', 46, 6, { color: '#fff3d0', font: 'bold 100px Georgia, serif', night: 0.88, day: 0.55 });
  panel(b, gold, x(333), TOWER_H + 4.2, z(60.2), 46, 6, NORTH);
  panel(b, gold, x(224.6), TOWER_H + 4.2, z(74), 24, 6, WEST);
  yield 'horseshoe signs';
}

function* casino(b: DistrictBuilder, glow: Glow): Generator<string> {
  const base = windows(b, { wall: '#c9b897', night: '#8a6a3a', glass: '#2e3444', room: '#ffd9a0', cols: 4, rows: 4, w: 0.55, h: 0.6, band: 'rgba(80,60,35,0.4)' }, 0.8, 0.4);
  const dark = std(b, { color: 0x4a4640, roughness: 0.9 });
  const tan = lit(b, { color: 0xcdb892, emissive: 0x8f6c3c, roughness: 0.85 }, 0, 0.5);
  const roof = std(b, { color: 0x8a8478, roughness: 0.95 });
  const street = shopfront(b, { pier: '#c9b897', night: '#4a3824', fascia: ['#6b1d24', '#1f2430', '#6b1d24'] });
  for (const [ring, high, rim] of [[CASINO_MAIN, BASE_H, 1.2], [CASINO_BACK, BACK_H, 0.5]] as [Ring, number, number][]) {
    openWalls(b, ring, ORIGIN, 0, 5, street, 12, 5, ROADS);
    openWalls(b, ring, ORIGIN, 5, high, base, 14, 4.25, ROADS);
    openWalls(b, ring, ORIGIN, high, high + rim, tan, 6, 1.2);
    lid(b, local(ring, ORIGIN), high, roof);
    clearSolid(b, ring, ORIGIN, 0, high, ROADS);
  }
  yield 'horseshoe casino';

  // the porte-cochere: a deep flat roof with a lit underside on its columns, the name on the edge that faces the Strip
  openWalls(b, CANOPY, ORIGIN, 7.5, 11.5, dark, 4, 4);
  openWalls(b, CANOPY, ORIGIN, 9, 10, tan, 4, 1);
  lid(b, local(CANOPY, ORIGIN), 11.5, roof);
  const under = new THREE.ShapeGeometry(new THREE.Shape(local(CANOPY, ORIGIN)));
  under.rotateX(Math.PI / 2);
  mesh(b, under, lit(b, { color: 0xd8c8a4, emissive: 0xffd488, roughness: 0.7, side: THREE.DoubleSide }, 0, 0.7), 0, 7.5, 0);
  for (const wx of [148, 158, 184]) {
    for (const wz of [58, 76, 96, 112]) {
      if (post(b, ORIGIN, wx, wz, 0.8, 7.5, ROADS)) mesh(b, new THREE.BoxGeometry(1.6, 7.5, 1.6), tan, x(wx), 3.75, z(wz));
    }
  }
  panel(b, lettering(b, 'HORSESHOE', 28, 3, { color: '#ffffff', back: '#2a2622', font: 'bold 100px Georgia, serif', night: 0.88, day: 0.35 }), x(140.6), 9.6, z(98), 28, 3, WEST);
  rim(glow, local(CANOPY, ORIGIN), 11.7, new THREE.Color(0xffd48a));
  b.light(0xffd090, 90, 70, x(165), 6.5, z(85), 0);
  yield 'horseshoe porte-cochere';

  const decks = windows(b, { wall: '#bdb4a3', night: '#4a4436', glass: '#262624', room: '#8f8a70', cols: 1, rows: 1, w: 1, h: 0.45 }, 0.8, 1);
  openWalls(b, GARAGE, ORIGIN, 0, 14, decks, 8, 3, ROADS);
  lid(b, local(GARAGE, ORIGIN), 14, roof);
  clearSolid(b, GARAGE, ORIGIN, 0, 14, ROADS, 3);
  yield 'horseshoe parking';
}

function* front(b: DistrictBuilder, glow: Glow): Generator<string> {
  const art = picture(b, 256, 256, chip, false);
  const badge = lit(b, { map: art, emissiveMap: art, alphaTest: 0.45, roughness: 0.4 }, 0.1, 1);
  // the Grand Bazaar: shop fronts under coloured roofs that glow at night
  const shop = shopfront(b, { pier: '#a8927a', night: '#3a2a1a', fascia: ['#8e1f5c', '#1d5f70', '#a8641a'] });
  const roofs = [0xc0392b, 0x2e74b8, 0xd99a1e, 0x7b3fa0, 0x1d8f70].map((c) => lit(b, { color: c, emissive: c, roughness: 0.5, metalness: 0.25 }, 0.02, 0.8));
  const under = std(b, { color: 0x6b5a48, roughness: 0.9 });
  BAZAAR.forEach((ring, i) => {
    openWalls(b, ring, ORIGIN, 0, 4, shop, 12, 4, ROADS);
    const pts = local(ring, ORIGIN);
    const eave = inset(pts, -0.7);
    const top = inset(pts, 1.4);
    walls(b, eave, 4, 5.8, roofs[i % roofs.length], 4, 2, top);
    soffit(b, eave, 4, under);
    lid(b, top, 5.8, roofs[(i + 2) % roofs.length]);
    clearSolid(b, ring, ORIGIN, 0, 4, ROADS, 3);
  });
  for (const wz of [98, 110]) slab(b, x(10.1), x(10.4), 5.8, 6.3, z(wz) - 0.15, z(wz) + 0.15, under);
  panel(b, lettering(b, 'GRAND BAZAAR SHOPS', 13, 1.5, { color: '#ffffff', back: '#8e1f5c', night: 0.55, day: 0.2 }), x(10), 7, z(104), 13, 1.5, WEST);
  yield 'grand bazaar';

  // Ole Red on the corner and Giordano's behind it
  const brick = windows(b, { wall: '#9a3f2c', night: '#5a2418', glass: '#2c3240', room: '#ffcf8a', cols: 3, rows: 2, w: 0.66, h: 0.62 }, 0.55, 0.6);
  const flat = std(b, { color: 0x5c554e, roughness: 0.95 });
  for (const [ring, h, name, at] of [[OLE_RED, 9, 'OLE RED', [6.2, 71]], [GIORDANOS, 7, "GIORDANO'S", [101.4, 61]]] as [Ring, number, string, [number, number]][]) {
    openWalls(b, ring, ORIGIN, 0, h, brick, 8, h / 2, ROADS);
    lid(b, local(ring, ORIGIN), h, flat);
    clearSolid(b, ring, ORIGIN, 0, h, ROADS, 3);
    panel(b, lettering(b, name, 11, 2.4, { color: '#fff1dc', back: '#3a120c', night: 0.9, day: 0.3 }), x(at[0]), h + 1.3, z(at[1]), 11, 2.4, WEST);
  }
  yield 'corner bars';

  // the tall sign: a screen between two posts and the name with its shoe on top, read from up and down the Strip
  const post2 = std(b, { color: 0x2b2b30, roughness: 0.5, metalness: 0.5 });
  const px = x(PYLON.x);
  const pz = z(PYLON.z);
  slab(b, px - PYLON.w / 2, px + PYLON.w / 2, 9, PYLON.h, pz - PYLON.d / 2, pz + PYLON.d / 2, post2);
  for (const s of [-1, 1]) slab(b, px + s * (PYLON.w / 2 - 1.2) - 0.5, px + s * (PYLON.w / 2 - 1.2) + 0.5, 0, 9, pz - 0.6, pz + 0.6, post2);
  const upper = led(b, {
    w: PYLON.w - 0.8, h: 15, px: 24, hold: 7,
    pages: [
      show({ bg: ['#7a1420', '#1c0508'], art: 'cards', head: ['WORLD SERIES', 'OF POKER'], sub: 'PLAYED HERE EVERY SUMMER', color: '#ffd66a', font: SERIF, move: 'sparkle', change: 'doors' }),
      show({ bg: ['#123a7a', '#060f24'], art: 'curtain', ink: '#c8304e', head: ['LAUGH', 'FACTORY'], sub: 'COMEDY CLUB', move: 'rays', change: 'rise' }),
      show({ bg: ['#3a2408', '#120a02'], art: 'plate', head: ['STEAK AND', 'SEAFOOD'], sub: "JACK BINION'S", color: '#ffe0a0', font: SERIF, move: 'drift', change: 'push' }),
    ],
  });
  const lower = led(b, {
    w: PYLON.w - 0.8, h: 13, px: 24, hold: 6,
    pages: [
      show({ bg: ['#0f5a34', '#04180e'], art: 'cards', head: ['HORSESHOE'], sub: 'CASINO', font: SERIF, move: 'flow', change: 'blinds' }),
      show({ bg: ['#8e1f5c', '#26061a'], art: 'fashion', ink: '#ffd23c', head: ['GRAND BAZAAR', 'SHOPS'], sub: 'RIGHT OUTSIDE', move: 'drift', change: 'wipe' }),
    ],
  });
  const name = lettering(b, 'HORSESHOE', PYLON.w, 4, { color: '#ffffff', back: '#141418', font: 'bold 100px Georgia, serif', night: 0.8, day: 0.35 });
  for (const [side, face] of [[-1, NORTH], [1, 0]]) {
    const fz = pz + side * (PYLON.d / 2 + 0.12);
    panel(b, name, px, PYLON.h - 2.4, fz, PYLON.w - 0.4, 4, face);
    panel(b, badge, px, PYLON.h + 2.9, fz, 5.8, 5.8, face);
    upper.face(px, PYLON.h - 12.5, fz, face);
    lower.face(px, PYLON.h - 27.5, fz, face);
  }
  if (!near(PYLON.x, PYLON.z, ROADS, 3.6 + PYLON.w / 2)) b.collider(px - PYLON.w / 2, px + PYLON.w / 2, pz - 1, pz + 1, 0, PYLON.h, true);
  glow.line(new THREE.Vector3(px - PYLON.w / 2, PYLON.h + 0.2, pz), new THREE.Vector3(px + PYLON.w / 2, PYLON.h + 0.2, pz), new THREE.Color(0xffd48a));
  b.light(0xffb070, 60, 45, x(2), 8, z(100), 0);
  yield 'horseshoe sign';
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one Horseshoe district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  return raiseDistrict(registry, {
    id: 'hero-horseshoe',
    zone: 'Horseshoe',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 400,
    paving: 0xa59b8a,
    estimate: { vertices: 90000, geometryMB: 4, canvasMB: 26.5 },
    pieces: [slabs, casino, front],
  });
}
