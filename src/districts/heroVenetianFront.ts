// The Venetian's front on the Boulevard, copied from Venice: the Doge's Palace, the Campanile, the Rialto Bridge, the two
// columns of the Piazzetta and the canal. No gondolas: nothing here may look like a ride that does not work.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Roman, palms, statue } from './heroCaesarsKit.ts';
import { Pile, board, footprintColliders, glowing, roof, solid, throughHaze, words, type Pt } from './heroNynyKit.ts';
import { VENETIAN_OSM } from './heroVenetianMap.ts';

const STONE = '#e8ddc8';
const SHADE = '#3b3430';

/** A pointed (Venetian gothic) arch opening, filled. */
function ogive(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + w * 0.62);
  c.quadraticCurveTo(x, y + w * 0.2, x + w / 2, y);
  c.quadraticCurveTo(x + w, y + w * 0.2, x + w, y + w * 0.62);
  c.lineTo(x + w, y + h);
  c.closePath();
  c.fill();
}

/**
 * The Doge's Palace wall, `m` metres long and 28 high, painted: arcade, loggia with its quatrefoils, the pink diamond brickwork
 * with tall windows and a white fringe of crests. Cut out above the crests.
 */
const palaceWall = (m: number, banner: boolean) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  const s = w / m; // pixels a metre
  c.clearRect(0, 0, w, h);
  const top = 1.6 * s;
  c.fillStyle = '#d9b3a0';
  c.fillRect(0, top, w, h - top);
  c.strokeStyle = '#efe4d6';
  c.lineWidth = s * 0.28;
  c.save();
  c.beginPath();
  c.rect(0, top, w, 12 * s);
  c.clip();
  for (let x = -14 * s; x < w + 14 * s; x += 2.4 * s) {
    for (const d of [-1, 1]) {
      c.beginPath();
      c.moveTo(x, top);
      c.lineTo(x + d * 12 * s, top + 12 * s);
      c.stroke();
    }
  }
  c.restore();
  // crests along the top
  c.fillStyle = STONE;
  c.fillRect(0, top - 0.2 * s, w, 0.6 * s);
  for (let x = 0.4 * s; x < w; x += 1.8 * s) ogive(c, x, 0, 0.9 * s, top);
  // tall windows in the brickwork
  for (let u = 4; u < m - 3; u += 8.5) {
    c.fillStyle = STONE;
    ogive(c, (u - 0.35) * s, 4.2 * s, 3.3 * s, 7.6 * s);
    c.fillStyle = SHADE;
    ogive(c, u * s, 4.8 * s, 2.6 * s, 6.6 * s);
  }
  // loggia: a row of pointed arches with a round four-leaf hole over each column
  c.fillStyle = STONE;
  c.fillRect(0, 13.4 * s, w, 8.4 * s);
  for (let x = 0; x < w; x += 2.6 * s) {
    c.fillStyle = SHADE;
    ogive(c, x + 0.35 * s, 15.6 * s, 1.9 * s, 5 * s);
    for (const [dx, dy] of [[-0.3, 0], [0.3, 0], [0, -0.3], [0, 0.3]]) {
      c.beginPath();
      c.arc(x + dx * s, (15.3 + dy) * s, 0.3 * s, 0, Math.PI * 2);
      c.fill();
    }
  }
  // the rail and the ground arcade
  c.fillStyle = '#cfc2a8';
  c.fillRect(0, 20.6 * s, w, 1.4 * s);
  c.fillStyle = STONE;
  c.fillRect(0, 22 * s, w, h - 22 * s);
  c.fillStyle = SHADE;
  for (let x = 0.5 * s; x < w - 4 * s; x += 5.2 * s) ogive(c, x, 22.4 * s, 4.2 * s, h - 22.4 * s);
  if (banner) {
    c.fillStyle = '#c4244a';
    c.fillRect(w * 0.6, 3 * s, 5 * s, 16 * s);
    c.save();
    c.translate(w * 0.6 + 2.5 * s, 11 * s);
    c.rotate(Math.PI / 2);
    words(c, 'GRAND CANAL SHOPPES', 0, 0, 14.5 * s, 2.6 * s, "700 #px 'Times New Roman', serif", '#ffffff');
    c.restore();
  }
};

/** The Doge's Palace block standing on the casino's west face, from z0 (north) to z1 (south). */
function doges(b: DistrictBuilder, t: Roman, x: number, y0: number, z0: number, z1: number): void {
  const m = z1 - z0;
  const mid = (z0 + z1) / 2;
  const core = new Pile();
  core.add(new THREE.BoxGeometry(13, 26, m), x + 6.8, y0 + 13, mid);
  core.mesh(b, solid(b, 0xd7b7a4, 0.85), true);
  board(b, m, 28, x, y0 + 14, mid, -Math.PI / 2, 9, palaceWall(m, true), 0.62, true);
  board(b, 14, 28, x + 7, y0 + 14, z0 - 0.15, Math.PI, 9, palaceWall(14, false), 0.5, true);
  board(b, 14, 28, x + 7, y0 + 14, z1 + 0.15, 0, 9, palaceWall(14, false), 0.5, true);
  // real columns standing just proud of the painted arcade
  for (let z = z0 + 0.5; z <= z1 - 0.4; z += 5.2) {
    t.column(x - 1.1, y0, z, 5.4, 0.42);
    b.collider(x - 1.5, x - 0.7, z - 0.4, z + 0.4, y0, y0 + 5.4, true);
  }
  t.stone.add(new THREE.BoxGeometry(1.8, 0.7, m), x - 0.6, y0 + 5.9, mid);
  b.collider(x, x + 13.4, z0, z1, y0, y0 + 26, true);
}

/** St Mark's Campanile: a fluted brick shaft, a white belfry, the lion's attic, a green spire and a gold angel. 96 m. */
function campanile(b: DistrictBuilder, t: Roman, x: number, y0: number, z: number): void {
  const brick = new Pile();
  const green = new Pile();
  const dark = new Pile();
  const box = (p: Pile, w: number, h: number, d: number, y: number) => p.add(new THREE.BoxGeometry(w, h, d), x, y0 + y + h / 2, z);
  box(t.stone, 17, 7, 17, 0);
  box(t.stone, 12.4, 9, 12.4, 7); // the tall pale base under the brick
  box(brick, 11.4, 43, 11.4, 16);
  for (let i = -2; i <= 2; i++)
    for (const s of [-1, 1]) {
      brick.add(new THREE.BoxGeometry(0.9, 41, 0.5), x + i * 2.6, y0 + 37.5, z + s * 5.9);
      brick.add(new THREE.BoxGeometry(0.5, 41, 0.9), x + s * 5.9, y0 + 37.5, z + i * 2.6);
    }
  box(t.stone, 14, 1.6, 14, 59);
  box(t.stone, 12.4, 10.4, 12.4, 60.6); // belfry
  for (const u of [-3.9, -1.3, 1.3, 3.9])
    for (const s of [-1, 1]) {
      dark.add(new THREE.BoxGeometry(1.8, 6.4, 0.3), x + u, y0 + 65, z + s * 6.2);
      dark.add(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 10), x + u, y0 + 68.2, z + s * 6.2, Math.PI / 2);
      dark.add(new THREE.BoxGeometry(0.3, 6.4, 1.8), x + s * 6.2, y0 + 65, z + u);
      dark.add(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 10), x + s * 6.2, y0 + 68.2, z + u, 0, 0, Math.PI / 2);
    }
  box(t.stone, 14, 1.4, 14, 71);
  box(t.stone, 11, 6.2, 11, 72.4); // the attic is pale stone, not brick
  for (const s of [-1, 1]) {
    t.gold.add(new THREE.BoxGeometry(5, 2.2, 0.3), x, y0 + 75.4, z + s * 5.6);
    t.gold.add(new THREE.BoxGeometry(0.3, 2.2, 5), x + s * 5.6, y0 + 75.4, z);
  }
  box(t.stone, 12.6, 1.4, 12.6, 78.6);
  green.add(new THREE.ConeGeometry(7.4, 13.4, 4), x, y0 + 86.7, z, 0, Math.PI / 4);
  statue(t.gold, x, y0 + 92.6, z, 3.4);
  brick.mesh(b, glowing(b, 0x9c4a38, 0x9c4a38, 0.4), true); // floodlit at night
  green.mesh(b, glowing(b, 0xc3d1c2, 0xc3d1c2, 0.3), true); // the spire is a pale weathered green
  dark.mesh(b, solid(b, 0x3b3430, 0.9));
  b.collider(x - 8.5, x + 8.5, z - 8.5, z + 8.5, y0, y0 + 7, true);
  b.collider(x - 6, x + 6, z - 6, z + 6, y0 + 7, y0 + 92, true);
}

/** The Rialto: a humped white bridge with a covered walk, running east and west. Lou can hop up it. */
function rialto(b: DistrictBuilder, t: Roman, x0: number, x1: number, y0: number, z: number): void {
  const rise = (x: number) => {
    const k = (x - (x0 + x1) / 2) / ((x1 - x0) / 2);
    return 0.4 + 7.6 * Math.max(0, 1 - k * k);
  };
  const n = 26;
  const dx = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + dx * (i + 0.5);
    const h = rise(x);
    t.stone.add(new THREE.BoxGeometry(dx + 0.05, 1.1, 11), x, y0 + h - 0.55, z);
    b.collider(x - dx / 2, x + dx / 2, z - 5.5, z + 5.5, y0 + Math.max(0, h - 1.1), y0 + h, true);
    for (const s of [-1, 1]) t.stone.add(new THREE.BoxGeometry(dx + 0.05, 1.1, 0.4), x, y0 + h + 0.55, z + s * 5.3);
    if (i < 3 || i > n - 4) continue;
    // the covered walk: posts, a beam, and a little pitched roof that follows the hump
    for (const s of [-1, 1]) {
      if (i % 2) t.column(x, y0 + h, z + s * 2.9, 3.4, 0.24);
      t.stone.add(new THREE.BoxGeometry(dx + 0.1, 0.8, 0.5), x, y0 + h + 3.8, z + s * 2.9);
      t.stone.add(new THREE.BoxGeometry(dx + 0.1, 0.3, 3.8), x, y0 + h + 4.85, z + s * 1.6, s * 0.34);
    }
  }
  // the taller arch at the crown, under a low white pyramid
  const mid = (x0 + x1) / 2;
  const top = y0 + rise(mid);
  for (const u of [-3.2, 3.2]) for (const v of [-3.4, 3.4]) t.column(mid + u, top, z + v, 5.6, 0.4);
  t.stone.add(new THREE.BoxGeometry(7.6, 1.2, 8), mid, top + 6.2, z);
  t.stone.add(new THREE.ConeGeometry(5.6, 2.4, 4), mid, top + 8, z, 0, Math.PI / 4);
}

/** A canal basin: water, a stone kerb. */
function canal(b: DistrictBuilder, ring: ReadonlyArray<Pt>, y0: number, water: THREE.Material, stone: Pile): void {
  roof(b, ring, y0 + 0.5, water);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len > 0.3) stone.add(new THREE.BoxGeometry(len + 0.4, 1, 0.8), (a[0] + c[0]) / 2, y0 + 0.5, (a[1] + c[1]) / 2, 0, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
  }
  footprintColliders(b, ring, y0, y0 + 0.9, 2);
}

export function* venice(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const t = new Roman(b);
  doges(b, t, 193.5, y0, -842, -753);
  yield 'doges palace';
  campanile(b, t, 121.5, y0, -733.5);
  yield 'campanile';
  rialto(b, t, 138, 192, y0, -762);
  yield 'rialto';

  // the two columns of the Piazzetta, a lion on one and a saint on the other
  const pink = new Pile();
  for (const [z, saint] of [[-752, true], [-772, false]] as const) { // (the Boulevard is just west)
    pink.add(new THREE.CylinderGeometry(0.85, 1.05, 16, 12), 115, y0 + 9.5, z);
    t.stone.add(new THREE.BoxGeometry(3.4, 1.5, 3.4), 115, y0 + 0.75, z);
    t.stone.add(new THREE.BoxGeometry(2.8, 1.4, 2.8), 115, y0 + 18.2, z);
    if (saint) statue(t.stone, 115, y0 + 18.9, z, 3.6);
    else {
      const lion = new THREE.SphereGeometry(0.9, 10, 8);
      lion.scale(1.8, 0.9, 0.8);
      t.gold.add(lion, 115, y0 + 19.9, z);
      t.gold.add(new THREE.SphereGeometry(0.7, 10, 8), 113.6, y0 + 20.7, z);
    }
    b.collider(113.3, 116.7, z - 1.7, z + 1.7, y0, y0 + 17, true);
  }
  pink.mesh(b, solid(b, 0xc99a8a, 0.6), true);

  // the Library's white front south of the Campanile, statues along its roof
  const library = VENETIAN_OSM['way/33996627'];
  for (let x = 93; x <= 152; x += 6.6) {
    statue(t.stone, x, y0 + 17.2, -718.5, 2.6);
    t.column(x, y0, -720, 15, 0.55);
    b.collider(x - 0.6, x + 0.6, -720.6, -719.4, y0, y0 + 15, true);
  }
  t.stone.add(new THREE.BoxGeometry(62, 1.6, 2.6), 122.5, y0 + 16, -719.4);
  t.cornice(library, y0 + 16.6, 0.8, 1.2);

  // the porte-cochere roof on its posts
  const porch = VENETIAN_OSM['way/115776190'];
  roof(b, porch, y0 + 9.4, solid(b, 0xd8cdb6, 0.8));
  t.cornice(porch, y0 + 8.8, 0.8, 1.4);
  for (const x of [178, 191, 206, 220])
    for (const z of [-715, -676]) {
      t.column(x, y0, z, 8.4, 0.6);
      b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, y0, y0 + 8.4, true);
    }

  const water = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color: 0x2fb3b8, emissive: 0x17878f, emissiveIntensity: 0.06, roughness: 0.12, metalness: 0.25 })));
  b.nightGlow(water, 0.06, 0.6);
  const kerb = new Pile();
  canal(b, VENETIAN_OSM['way/115776193'], y0, water, kerb);
  canal(b, VENETIAN_OSM['way/180831029'], y0, water, kerb);
  kerb.mesh(b, solid(b, 0xd6cfbd, 0.8));
  // striped mooring poles in the canal
  const poles = new Pile();
  const bands = new Pile();
  for (let z = -860; z <= -784; z += 6.5) {
    const x = z < -845 ? 185 : 176 - (z > -800 ? 2 : 6) + b.rand() * 3;
    poles.add(new THREE.CylinderGeometry(0.17, 0.17, 3.4, 7), x, y0 + 1.7, z);
    for (const h of [1.2, 2.1, 3]) bands.add(new THREE.CylinderGeometry(0.19, 0.19, 0.32, 7), x, y0 + h, z);
  }
  poles.mesh(b, solid(b, 0xeee8da, 0.8));
  bands.mesh(b, solid(b, 0x9c2f2a, 0.8));
  t.mesh();
  const line: Pt[] = [];
  // along the Boulevard's east kerb, which runs from x 150 at z -860 to x 105 at z -760 (the map's lanes)
  for (let z = -900; z <= -786; z += 9) line.push([105.4 + (-760 - z) * 0.447 + 4 + b.rand() * 3, z + b.rand() * 3]);
  palms(b, line, y0);
  yield 'canal';
}
