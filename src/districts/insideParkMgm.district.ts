// The inside of Park MGM on the true-size map: the old map's covered walk from the Strip and its casino behind the front wall, and a restaurant row for the
// four restaurants that stood outside the old casino (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { PARK_MGM } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { usableDoor } from '../world/interiorKit';
import { canopy } from './insideKit.ts';
import { moreFloor } from './moreFloor.ts';
import { PARK_MGM_HALL } from './moreFloorPlan.ts';
import { buildParkMgmWalkIn, parkCarpet } from '../world/parkMgmInterior';
import { basic, mat, mesh, neonSign } from '../world/props';
import { makeCarpetTexture } from '../world/textures';

function casino(b: WorldBuilder): void {
  buildParkMgmWalkIn(b, true, { indoors: true }, PARK_MGM_HALL.way);
}

/** The big floor behind it: green and brass, as calm as the rest. The one casino on the Strip where nobody is allowed to smoke: a cat might not have read that. */
function gamingFloor(b: WorldBuilder): void {
  moreFloor(b, {
    ...PARK_MGM_HALL, id: 'park-mgm-floor', casinoName: 'Park MGM', slotLabel: 'Park MGM Slots',
    carpet: ['#16241f', '#2f6a5a', '#d8b878'], carpetMap: { map: parkCarpet(), metres: 3.2 }, wall: 0x2a3a34, ceiling: 0x141c18, ceilingGlow: 0x2a6a5a, light: 0xffe0b0, felt: 0x1a4a3a,
    slots: { accent: '#40e0c0', topper: 0x40e0c0, rows: [] },
    pit: { x: -62, z: 304.6, along: 'x', games: ['blackjack', 'roulette', 'craps', 'blackjack', 'blackjack', 'blackjack', 'roulette', 'blackjack'] },
    interior: { ceiling: 'coffer', ceilingY: 6.5, trim: 0xb08a5a, cove: 0xffd8a0, wainscot: 0x3a2a1c, upperWall: 0x2a3a34, seat: 0x2a6a5a, columnWrap: 0x3a2a1c, slotThemes: [2, 0, 5, 3, 7] },
    sign: { text: 'CASINO', sub: 'smoke-free, they say', bg: '#10181a', fg: '#f6e8c8' },
  });
}

const ART = 6;
/** Six abstract paintings side by side on one canvas. */
function paintings(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256 * ART;
  c.height = 184;
  const g = c.getContext('2d')!;
  const sets = [['#16323a', '#d98e4a', '#f0e4cc'], ['#efe6d6', '#b5452f', '#1d2a44'], ['#2b1f3a', '#e0b04a', '#7fb7a8'], ['#dfe7e2', '#2f6a5a', '#e58a8a'], ['#40211c', '#f0c27a', '#3f6f8f'], ['#f2ede2', '#22262b', '#c9a24a']];
  for (let i = 0; i < ART; i++) {
    g.save();
    g.beginPath();
    g.rect(i * 256, 0, 256, 184);
    g.clip();
    g.translate(i * 256, 0);
    g.fillStyle = sets[i][0];
    g.fillRect(0, 0, 256, 184);
    for (let k = 0; k < 7; k++) {
      g.fillStyle = sets[i][1 + (k % 2)];
      g.globalAlpha = 0.85 - k * 0.06;
      const x = (k * 97 + i * 61) % 256;
      const y = (k * 53 + i * 37) % 184;
      g.beginPath();
      if ((i + k) % 3 === 0) g.arc(x, y, 14 + ((k * 23) % 46), 0, Math.PI * (k % 2 ? 1 : 2));
      else if ((i + k) % 3 === 1) g.rect(x - 60, y, 130, 8 + ((k * 11) % 22));
      else g.ellipse(x, y, 70, 18 + k * 3, (k * 0.6 + i) % 3, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
}

function walls(b: WorldBuilder): void {
  const wood = mat(0x3a2c20, 0.75);
  const plaster = mat(0xd9cdb8, 0.85);
  const brass = mat(0xb08a5a, 0.3, 0.85);
  const ceiling = mat(0xe6dac4, 0.9, 0, { emissive: 0xe6dac4, emissiveIntensity: 0.16 });
  const lamp = basic(0xfff1d6);
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfdcea, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  /** A wall from corner to corner, from `y` up to `top`. */
  const wall = (x0: number, x1: number, z0: number, z1: number, m: THREE.Material, y = 0, top = 4.8): void => {
    b.box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, top - y, z1 - z0, m, true);
  };
  // the covered walk's own walls, up to its roof: the Strip front with the door in it, the north side, the south side with the mouth of the restaurant row
  wall(-27.7, -20.4, 326.3, 326.6, wood, 0, 6.4);
  wall(-20.7, -20.35, 326.3, 328.3, wood, 0, 6.4);
  wall(-20.7, -20.35, 330.9, 332.9, wood, 0, 6.4);
  wall(-20.7, -20.35, 328.3, 330.9, wood, 3.35, 6.4);
  wall(-27.7, -21.4, 332.6, 332.85, wood, 3.4, 6.4);
  wall(-21.4, -20.4, 332.6, 332.9, wood, 0, 6.4);
  for (const z of [328.36, 330.84]) {
    b.add(mesh(new THREE.BoxGeometry(0.5, 3.35, 0.12), brass, -20.4, 1.675, z));
    b.add(mesh(new THREE.BoxGeometry(1.2, 2.9, 0.04), glass, -21.35, 1.5, z));
    b.add(mesh(new THREE.BoxGeometry(1.2, 0.07, 0.07), brass, -21.35, 1.05, z));
  }
  b.add(mesh(new THREE.BoxGeometry(0.5, 0.12, 2.6), brass, -20.4, 3.29, 329.6));
  usableDoor(-20.2, 329.6, 1, 0, 0, 1.2, 3);
  canopy(b, { side: 'east', outer: -20.2, at: 329.6, reach: 3.6, width: 4.6, bottom: 3.5, name: 'PARK MGM', sub: 'CASINO', bg: '#0f2a22', fg: '#f3e6c8', body: 0x12302a, trim: 0xb08a5a });

  // the restaurant row
  const floor = (x0: number, x1: number, z0: number, z1: number): void => {
    const m = new THREE.MeshStandardMaterial({ map: makeCarpetTexture('#1a2622', '#b08a5a', '#2f6a5a'), roughness: 0.9 });
    m.map!.repeat.set((x1 - x0) / 3.2, (z1 - z0) / 3.2);
    b.floor((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, m, 0.03);
    b.add(mesh(new THREE.BoxGeometry(x1 - x0, 0.2, z1 - z0), ceiling, (x0 + x1) / 2, 4.9, (z0 + z1) / 2));
  };
  floor(-27.7, -21.4, 332.85, 347);
  floor(-47, -27.7, 343.4, 347);
  floor(-62, -47, 336.2, 347);
  wall(-21.4, -21.15, 332.9, 347.3, plaster);
  wall(-62.3, -21.4, 347, 347.3, plaster);
  wall(-62.3, -62, 336.2, 347, plaster);
  wall(-28, -27.7, 332.85, 343.4, plaster);
  wall(-47, -27.7, 343.1, 343.4, plaster);
  wall(-47, -46.7, 336.2, 343.1, plaster); // the wall the two Eataly restaurants' windows are in
  for (const [x0, x1, z0, z1] of [[-27.7, -21.4, 346.9, 347], [-62, -47, 346.9, 347], [-47, -27.7, 343.4, 343.5], [-47, -27.7, 346.9, 347], [-21.5, -21.4, 332.9, 347], [-27.7, -27.6, 332.85, 343.4]] as const) b.add(mesh(new THREE.BoxGeometry(x1 - x0, 1.0, z1 - z0), wood, (x0 + x1) / 2, 0.5, (z0 + z1) / 2));
  for (const [x, z] of [[-24.5, 336], [-24.5, 340.5], [-24.5, 345.2], [-31, 345.2], [-36.5, 345.2], [-42, 345.2], [-50.5, 340], [-56.3, 340], [-50.5, 344.6], [-56.3, 344.6]] as const) b.add(mesh(new THREE.BoxGeometry(1.4, 0.05, 1.4), lamp, x, 4.78, z));
  b.add(neonSign('RESTAURANTS', '#10181a', '#f0e4cc', 4.4, 0.7, 'BEST FRIEND  •  LA LA NOODLE  •  TOSCANA  •  LA PIZZA E LA PASTA', 0.08), -24.55, 3.9, 332.52, Math.PI);
  b.add(neonSign('THE RESTAURANTS', '#10181a', '#f0e4cc', 4.4, 0.7, 'AROUND THE CORNER', 0.08), -24.55, 3.6, 346.86, Math.PI);
  // art on the long walls: the hotel hangs paintings everywhere
  const art = paintings();
  const hang = (n: number, x: number, z: number, turn: number): void => {
    const w = 2.1;
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(w + 0.16, 1.66, 0.06), brass, 0, 0, 0.03));
    const face = new THREE.PlaneGeometry(w, 1.5);
    const uv = face.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, (n + uv.getX(i)) / ART);
    g.add(mesh(face, art, 0, 0, 0.065));
    g.rotation.y = turn;
    b.add(g, x, 2.35, z);
  };
  hang(0, -21.4, 336.2, -Math.PI / 2);
  hang(1, -21.4, 340.6, -Math.PI / 2);
  hang(2, -27.7, 335.6, Math.PI / 2);
  hang(3, -27.7, 339.6, Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    hang((i + 2) % ART, -30.4 - i * 4.6, 343.4, 0);
    hang((i + 4) % ART, -32.4 - i * 4.6, 347, Math.PI);
  }
  b.light(0xffe6c0, 10, 16, -24.5, 4, 341, 0.9);
  b.light(0xffe6c0, 14, 20, -54.5, 4, 342, 0.9);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PARK_MGM, [casino, gamingFloor, walls], { vertices: 177000, geometryMB: 10, canvasMB: 60 });
}
