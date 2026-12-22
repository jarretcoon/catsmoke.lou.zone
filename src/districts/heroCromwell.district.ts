// The Vanderpump Hotel (the Cromwell until 2026) at true size, by hand, where the map puts it: the low cream block on the corner of Flamingo,
// floodlit gold at night, the gold wall with the crest and name on the two faces that meet the corner, the round drum at the top, the pool deck
// with its palms and cabanas on the roof, and the parking deck behind on its legs. Numbers: heroCromwellPlan.ts. Lab entry:
// `?district=heroCromwell`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { inset, lid, lit, mesh, picture, slab, std, walls } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { GARAGE, GROUND, HOTEL, ORIGIN, ROADS, SITE } from './heroCromwellPlan.ts';
import { clearSolid, lettering, local, openWalls, panel, post, raiseDistrict, rim, roofFloor, shopfront, soffit, windows, within } from './rowKit.ts';
import { adopt } from './s1Welcome.ts';
import { clearing } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { SERIF, show } from './ledArt.ts';

const BASE_H = 10;
const ROOF = 44;

const x = (wx: number) => wx - ORIGIN.x;
const z = (wz: number) => wz - ORIGIN.z;
const WEST = -Math.PI / 2;
const SOUTH = 0;

/** How far west the block reaches between two z's, and how far south between two x's: where a sign can hang just proud of it. */
export function westmost(z0: number, z1: number): number {
  let best = Infinity;
  for (let wz = z0; wz <= z1; wz += 1) {
    for (let i = 0, j = HOTEL.length - 1; i < HOTEL.length; j = i++) {
      const [ax, az] = HOTEL[j];
      const [cx, cz] = HOTEL[i];
      if (az > wz !== cz > wz) best = Math.min(best, ax + ((wz - az) / (cz - az)) * (cx - ax));
    }
  }
  return best;
}
export function southmost(x0: number, x1: number): number {
  let best = -Infinity;
  for (let wx = x0; wx <= x1; wx += 1) {
    for (let i = 0, j = HOTEL.length - 1; i < HOTEL.length; j = i++) {
      const [ax, az] = HOTEL[j];
      const [cx, cz] = HOTEL[i];
      if (ax > wx !== cx > wx) best = Math.max(best, az + ((wx - ax) / (cx - ax)) * (cz - az));
    }
  }
  return best;
}

/** The gold wall's picture: a rose crest in a ring over the name, inside a thin frame. */
function crest(g: Ctx, night = false): void {
  g.fillStyle = night ? '#3f2a08' : '#a87c1e';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#fff0c8';
  g.lineWidth = 8;
  g.strokeRect(18, 18, 476, 476);
  g.beginPath();
  g.arc(256, 150, 82, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#8a1f4a';
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.arc(256 + Math.cos((i * Math.PI) / 3) * 30, 150 + Math.sin((i * Math.PI) / 3) * 30, 24, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#f3d27a';
  g.beginPath();
  g.arc(256, 150, 20, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff8e2';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = "bold 40px Georgia, serif";
  g.fillText('THE', 256, 282);
  g.font = "bold 66px Georgia, serif";
  g.fillText('VANDERPUMP', 256, 352, 450);
  g.font = "bold 40px Georgia, serif";
  g.fillText('HOTEL', 256, 424);
}

function* block(b: DistrictBuilder, glow: Glow): Generator<string> {
  const shops = windows(b, { wall: '#d8c7a2', night: '#8a6a38', glass: '#34425a', room: '#d9ae72', cols: 3, rows: 1, w: 0.74, h: 0.74, arch: true }, 0.9, 0.6);
  const street = shopfront(b, { pier: '#d8c7a2', night: '#6a5030', fascia: ['#7a1f46', '#2a2430', '#7a1f46'] });
  const face = windows(b, { wall: '#e2cc98', night: '#c59432', glass: '#3a4150', room: '#fff0c4', cols: 4, rows: 5, w: 0.44, h: 0.62 }, 0.95, 0.3);
  const stone = lit(b, { color: 0xecdcb4, emissive: 0xc8992f, roughness: 0.8 }, 0, 0.7);
  const roof = std(b, { color: 0xb3a58a, roughness: 0.95 });
  const gold = new THREE.Color(0xffcf6a);
  openWalls(b, GROUND, ORIGIN, 0, 5, street, 12, 5, ROADS);
  openWalls(b, GROUND, ORIGIN, 5, BASE_H, shops, 9, 5, ROADS);
  openWalls(b, HOTEL, ORIGIN, BASE_H + 1.4, ROOF - 3, face, 11, 3.7);
  openWalls(b, HOTEL, ORIGIN, ROOF - 3, ROOF, stone, 4, 3);
  for (const [y, out, h] of [[BASE_H, 1.2, 1.4], [ROOF, 1, 1.2]]) {
    const pts = inset(local(HOTEL, ORIGIN), -out);
    walls(b, pts, y, y + h, stone, 4, h);
    lid(b, pts, y + h, y === ROOF ? roof : stone);
    soffit(b, pts, y, stone);
    rim(glow, pts, y + h + 0.15, gold);
  }
  clearSolid(b, GROUND, ORIGIN, 0, BASE_H, ROADS, 1);
  clearSolid(b, HOTEL, ORIGIN, BASE_H, ROOF, ROADS, 4);
  yield 'vanderpump block';

  // the gold wall on both faces of the Strip corner
  const art = picture(b, 512, 512, crest, false);
  // the wall is lit by its lamps, softly: the name on it is what shines
  const lamps = picture(b, 512, 512, (g) => crest(g, true), false);
  const badge = lit(b, { map: art, emissiveMap: lamps, roughness: 0.4, metalness: 0.3 }, 0.12, 0.85);
  panel(b, badge, x(westmost(-34, -8) - 0.6), 26, z(-21), 27, 27, WEST);
  panel(b, badge, x(35), 26, z(southmost(22, 48) + 0.6), 26, 27, SOUTH);
  // the show screen along the top of the Strip face
  led(b, {
    w: 34, h: 5.4, px: 26, hold: 7,
    pages: [
      show({ bg: ['#8a2450', '#5a1238'], art: 'bloom', ink: '#ff8fb8', head: ['THE VANDERPUMP HOTEL'], sub: 'ON THE CORNER OF FLAMINGO', color: '#ffe6c0', font: SERIF, move: 'sparkle', change: 'wipe' }),
      show({ bg: ['#0c6aa0', '#0a4a6e'], art: 'pool', ink: '#0d3a2c', head: ['SOLEIA'], sub: 'ROOFTOP POOL', font: SERIF, move: 'water', change: 'push' }),
      show({ bg: ['#6a3a14', '#3a200c'], art: 'cocktail', ink: '#ffe6c0', head: ['THE LOUNGE'], sub: 'COCKTAILS', color: '#ffd98a', font: SERIF, move: 'drift', change: 'iris' }),
    ],
  }).face(x(westmost(-38, -4) - 1.5), ROOF - 3.2, z(-21), WEST);
  // the round drum that turns the north-west corner at the top
  const drum = windows(b, { wall: '#e6d2a0', night: '#b9892c', glass: '#3a4150', room: '#fff0c4', cols: 16, rows: 4, w: 0.55, h: 0.66 }, 0.95);
  const c = { x: westmost(-44, -40) + 6.5, z: -42 };
  const g = new THREE.CylinderGeometry(8.5, 8.5, 16, 28, 1, true);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 4);
  mesh(b, g, drum, x(c.x), ROOF - 4, z(c.z));
  mesh(b, new THREE.CylinderGeometry(9.3, 9.3, 1.2, 28), stone, x(c.x), ROOF + 4.6, z(c.z));
  mesh(b, new THREE.CylinderGeometry(9.3, 9.3, 1.2, 28), stone, x(c.x), ROOF - 12.4, z(c.z));
  yield 'vanderpump front';

  // Giada's round dining room over the sidewalk at the south-west corner
  const glass = windows(b, { wall: '#f0e9da', night: '#8a7448', glass: '#4a6072', room: '#ffdfa6', cols: 14, rows: 1, w: 0.82, h: 0.66 }, 1.1, 0.85);
  const porch = new THREE.CylinderGeometry(7.5, 7.5, 6, 28, 1, true);
  const bay = { x: 20, z: southmost(16, 24) - 3 };
  mesh(b, porch, glass, x(bay.x), BASE_H - 1, z(bay.z));
  mesh(b, new THREE.CylinderGeometry(8.1, 8.1, 0.8, 28), stone, x(bay.x), BASE_H + 2.4, z(bay.z));
  mesh(b, new THREE.CylinderGeometry(8.1, 8.1, 0.8, 28), stone, x(bay.x), BASE_H - 4.4, z(bay.z));
  panel(b, lettering(b, 'GIADA', 5, 1.3, { color: '#ffffff', back: '#3a2418', font: "italic bold 100px 'Brush Script MT', Georgia, serif", night: 0.88, day: 0.4 }), x(bay.x), BASE_H - 3.3, z(bay.z + 7.7), 5, 1.3, SOUTH);
  yield 'vanderpump corner';
}

function* deck(b: DistrictBuilder, glow: Glow): Generator<string> {
  const top = ROOF + 1.2;
  roofFloor(b, HOTEL, ORIGIN, top);
  const water = lit(b, { color: 0x2ea6c9, emissive: 0x1d7fb8, roughness: 0.12, metalness: 0.2 }, 0.05, 0.9);
  const cloth = lit(b, { color: 0xf4efe4, emissive: 0x9a5a9a, roughness: 0.9 }, 0, 0.5);
  const dark = std(b, { color: 0x3a342c, roughness: 0.8 });
  for (const [x0, x1, z0, z1] of [[30, 56, -31, -17], [66, 84, -34, -22]]) {
    if (within(HOTEL, x0, z0) && within(HOTEL, x1, z1)) {
      slab(b, x(x0), x(x1), top, top + 0.35, z(z0), z(z1), water);
      b.waterZones.push({ name: 'Vanderpump rooftop pool', minX: x0, maxX: x1, minZ: z0, maxZ: z1, y: top + 0.35 });
    }
  }
  const mg = new Merger();
  for (let wx = 22; wx <= 170; wx += 14) {
    for (const wz of [-40, -6]) {
      if (!within(HOTEL, wx, wz)) continue;
      slab(b, x(wx + 3), x(wx + 8), top + 2.6, top + 2.9, z(wz - 2), z(wz + 2), cloth);
      for (const [dx, dz] of [[3.2, -1.8], [7.8, -1.8], [3.2, 1.8], [7.8, 1.8]]) slab(b, x(wx + dx - 0.1), x(wx + dx + 0.1), top, top + 2.6, z(wz + dz - 0.1), z(wz + dz + 0.1), dark);
      palmInto(mg, x(wx), z(wz), 5, Math.round(wx), top);
    }
  }
  adopt(b, mg.flush(b));
  // the name standing on the roof edge to the south and the west
  const name = lettering(b, 'THE VANDERPUMP HOTEL', 46, 4.4, { color: '#ffd98a', font: 'bold 100px Georgia, serif', night: 0.9, day: 0.45 });
  panel(b, name, x(75), top + 2.2, z(southmost(52, 98) - 0.5), 46, 4.4, SOUTH);
  panel(b, name, x(westmost(-30, -12) + 1), top + 1.7, z(-21), 30, 3.4, WEST);
  b.light(0xffc060, 90, 70, x(-6), 8, z(-6), 0);
  b.light(0xc060ff, 60, 40, x(60), top + 6, z(-21), 0);
  glow.point(x(43), top + 1, z(-24), new THREE.Color(0x60d8ff));
  yield 'vanderpump roof';

  const stone = std(b, { color: 0xc9bb9c, roughness: 0.9 });
  const decks = windows(b, { wall: '#bdb4a3', night: '#4a4436', glass: '#262624', room: '#8f8a70', cols: 1, rows: 1, w: 1, h: 0.45 }, 0.8, 1);
  openWalls(b, GARAGE, ORIGIN, 6, 14, decks, 8, 4);
  lid(b, local(GARAGE, ORIGIN), 14, stone);
  const soffit = new THREE.ShapeGeometry(new THREE.Shape(local(GARAGE, ORIGIN)));
  soffit.rotateX(Math.PI / 2);
  mesh(b, soffit, std(b, { color: 0x8d8272, roughness: 0.9, side: THREE.DoubleSide }), 0, 6, 0);
  for (let wx = 220; wx <= 344; wx += 15.5) {
    for (const wz of [-28, -16, -2]) {
      if (within(GARAGE, wx, wz) && post(b, ORIGIN, wx, wz, 0.6, 6, ROADS)) mesh(b, new THREE.BoxGeometry(1.2, 6, 1.2), stone, x(wx), 3, z(wz));
    }
  }
  yield 'vanderpump parking';
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one Vanderpump district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  return raiseDistrict(registry, {
    id: 'hero-cromwell',
    zone: 'The Vanderpump Hotel',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 350,
    paving: 0xb0a48e,
    estimate: { vertices: 60000, geometryMB: 3, canvasMB: 19 },
    pieces: [block, deck],
  });
}
