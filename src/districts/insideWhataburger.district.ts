// Whataburger's room at the Waldorf Astoria's corner, as bright as the real one: white tile and orange, a counter with three screens over it, tables with
// orange seats behind the glass, and still no line. Order, wait for the number, eat (src/restaurants.ts). Where it stands: src/gameplay/insides.ts.
import * as THREE from 'three';
import { WHATABURGER_WALDORF } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { usableDoor } from '../world/interiorKit';
import { basic, mat } from '../world/props';
import '../world/realShopCatalogs';
import { Merger } from '../world/southKit';

const [X0, X1, Z0, Z1, H] = [-84, -71.1, 959.6, 979.4, 4.3];
const [CX, CZ, W, D] = [(X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0];
const DOOR = 967.1;
const COUNTER = -80.4;
const TABLES: readonly (readonly [number, number])[] = [[-73.6, 961.6], [-73.6, 971.6], [-73.6, 974.8], [-73.6, 978], [-77, 971.6], [-77, 974.8], [-77, 978]];

function picture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const MENU: readonly (readonly [string, readonly (readonly [string, string])[]])[] = [
  ['BURGERS', [['Whataburger', '$8'], ['No line', 'free'], ['No waiting', 'free']]],
  ['ALL NIGHT', [['Honey Butter', ''], ['Chicken Biscuit', '$6'], ['Open 24 hours', '']]],
  ['TO GO', [['Big Orange Burger', '$11'], ['Onion Rings', '$5'], ['Table number', 'free']]],
];

function room(b: WorldBuilder): void {
  const m = new Merger();
  const white = mat(0xf1efe9, 0.6);
  const orange = mat(0xf26a1b, 0.55);
  const dark = mat(0x2c2d31, 0.5, 0.3);
  const steel = mat(0xb9bdc4, 0.3, 0.8);
  const box = (mt: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solid = true) => {
    m.box(mt, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
    if (solid) b.collider(x0, x1, z0, z1, y0, y1, true);
  };
  const tiles = picture(128, 128, (g) => {
    g.fillStyle = '#e9e5dc';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#dcd7cb';
    g.fillRect(0, 0, 63, 63);
    g.fillRect(64, 64, 63, 63);
    g.fillStyle = '#f0a36a';
    g.fillRect(58, 58, 12, 12);
  });
  tiles.repeat.set(W / 1.6, D / 1.6);
  b.floor(CX, CZ, W, D, new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.45 }), 0.03);
  b.floor(X1 + 0.55, DOOR, 1.1, 2.4, mat(0x4a4b50, 0.9), 0.03); // the mat at the door
  m.box(white, CX, H + 0.05, CZ, W, 0.1, D);
  box(white, X0, X0 + 0.25, 0, H, Z0, Z1);
  box(white, X0, X1, 0, H, Z0, Z0 + 0.25);
  box(white, X0, X1, 0, H, Z1 - 0.25, Z1);
  // the orange band round the room, and stripes on the long wall
  for (const z of [Z0 + 0.27, Z1 - 0.27]) for (let i = 0; i < 8; i++) if (i % 2 === 0) m.box(orange, X0 + 4.6 + i * 1.05, 1.6, z, 1.05, 3, 0.04);
  // the glass front: a low sill, posts, and the way in
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfd6dc, transparent: true, opacity: 0.16, roughness: 0.05, side: THREE.DoubleSide });
  for (const [z0, z1] of [[Z0, DOOR - 1.1], [DOOR + 1.1, Z1]] as const) {
    box(dark, X1 - 0.12, X1 + 0.06, 0, 0.25, z0, z1, false);
    b.collider(X1 - 0.12, X1 + 0.06, z0, z1, 0, H, true);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, H - 0.25), glass);
    pane.position.set(X1, 0.25 + (H - 0.25) / 2, (z0 + z1) / 2);
    pane.rotation.y = Math.PI / 2;
    b.add(pane);
    const n = Math.max(1, Math.round((z1 - z0) / 2.2));
    for (let i = 0; i <= n; i++) m.box(dark, X1, H / 2, z0 + ((z1 - z0) * i) / n, 0.14, H, 0.09);
  }
  m.box(dark, X1, 2.95, DOOR, 0.16, 0.12, 2.2);
  m.box(dark, X1, H - 0.05, CZ, 0.16, 0.12, D);
  b.collider(X1 - 0.1, X1 + 0.1, DOOR - 1.1, DOOR + 1.1, 2.9, H, true);
  usableDoor(X1, DOOR, 1, 0, 0, 1.2, 1.5);
  // lamps: long white bars, and round ones in orange over the tables
  for (const x of [-79.4, -75.6]) for (const z of [963.5, 970, 976.5]) m.box(basic(0xfff4e2), x, H - 0.04, z, 0.22, 0.06, 3.4);
  for (const [x, z] of TABLES) {
    m.box(dark, x, H - 0.55, z, 0.03, 1.1, 0.03);
    m.at(orange, new THREE.CylinderGeometry(0.1, 0.32, 0.26, 16), x, H - 1.2, z);
    m.at(basic(0xffe2b0), new THREE.CylinderGeometry(0.27, 0.27, 0.03, 16), x, H - 1.33, z);
  }
  b.light(0xffeed8, 9, 16, -76.5, H - 0.6, DOOR, 0.9);
  b.light(0xffe2c0, 7, 14, -76.5, H - 0.6, 975, 0.9);

  // the counter, two tills, the pick-up end, and what stands behind it
  box(orange, COUNTER - 0.45, COUNTER + 0.35, 0, 1, 962.4, 974.4);
  box(steel, COUNTER - 0.5, COUNTER + 0.42, 1, 1.07, 962.3, 974.5);
  box(white, X0 + 0.25, COUNTER + 0.35, 0, 1.07, 974.4, 974.6);
  box(white, X0 + 0.25, COUNTER + 0.35, 0, 1.07, 962.2, 962.4);
  for (const z of [966.3, 971.6]) {
    m.box(dark, COUNTER - 0.1, 1.22, z, 0.32, 0.28, 0.4);
    m.box(basic(0xffd9a8), COUNTER - 0.28, 1.3, z, 0.02, 0.18, 0.32);
  }
  for (let i = 0; i < 5; i++) {
    box(steel, X0 + 0.25, X0 + 1.15, 0, 0.95, 963 + i * 2.3, 965.1 + i * 2.3);
    m.box(i % 2 ? dark : steel, X0 + 0.65, 1.25, 964 + i * 2.3, 0.6, 0.6, 1.2);
  }
  m.box(steel, X0 + 0.75, 2.55, 968.4, 1.1, 0.5, 9.6); // the hood
  // orange number tents on the counter's end
  for (let i = 0; i < 5; i++) m.at(orange, new THREE.ConeGeometry(0.09, 0.2, 4), COUNTER, 1.17, 973 + i * 0.24);
  const menu = picture(1024, 256, (g) => {
    g.fillStyle = '#26221f';
    g.fillRect(0, 0, 1024, 256);
    MENU.forEach(([head, rows], i) => {
      const x = 14 + i * 341;
      g.fillStyle = '#f26a1b';
      g.fillRect(x, 12, 314, 54);
      g.textBaseline = 'middle';
      g.fillStyle = '#ffffff';
      g.font = 'bold 36px system-ui, sans-serif';
      g.fillText(head, x + 14, 41, 286);
      g.font = '600 31px system-ui, sans-serif';
      rows.forEach(([what, cost], k) => {
        g.fillStyle = '#fff3e4';
        g.textAlign = 'left';
        g.fillText(what, x + 12, 100 + k * 50, 230);
        g.textAlign = 'right';
        g.fillStyle = '#ffb26b';
        g.fillText(cost, x + 306, 100 + k * 50, 80);
        g.textAlign = 'left';
      });
    });
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.15), new THREE.MeshBasicMaterial({ map: menu }));
  board.position.set(COUNTER - 0.72, 3.35, 968.4);
  board.rotation.y = Math.PI / 2;
  b.add(board);
  m.box(dark, COUNTER - 0.8, 3.35, 968.4, 0.12, 1.3, 9.4);
  for (const z of [964.2, 972.6]) m.box(dark, COUNTER - 0.8, H - 0.15, z, 0.08, 0.4, 0.08);

  for (const [i, [x, z]] of TABLES.entries()) {
    m.box(white, x, 0.75, z, 1.2, 0.06, 0.8);
    m.box(steel, x, 0.37, z, 0.09, 0.74, 0.09);
    for (const s of [-1, 1]) for (const dx of [-0.3, 0.3]) {
      m.at(orange, new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14), x + dx, 0.46, z + s * 0.75);
      m.box(steel, x + dx, 0.22, z + s * 0.75, 0.05, 0.44, 0.05);
    }
    if (i % 3 === 0) m.at(orange, new THREE.ConeGeometry(0.07, 0.16, 4), x - 0.35, 0.86, z);
    b.collider(x - 0.6, x + 0.6, z - 0.4, z + 0.4, 0, 0.78, true);
  }
  m.flush(b);

  const at = (x: number, z: number) => new THREE.Vector3(x, 0, z);
  b.shopSpots.push({ kind: 'store', position: at(COUNTER + 1, 972.4), radius: 1.5, label: 'Whataburger to go', hint: 'a bag for the road', catalog: 'street-whataburger' });
  b.restaurants.push({
    kind: 'whataburger',
    name: 'Whataburger (3752 S Las Vegas Blvd)',
    counter: at(COUNTER + 1, 966.3),
    pickup: at(COUNTER + 1, 966.3),
    tables: TABLES.map(([x, z]) => ({ pos: at(x + 0.3, z + 0.75), yaw: Math.PI, taken: null })),
    queue: [at(COUNTER + 1.7, 966.3)],
    door: at(X1 + 1, DOOR),
    workers: [at(COUNTER - 1, 966.3), at(COUNTER - 1.4, 971.6)],
    bounds: { minX: X0, maxX: X1 + 1, minZ: Z0, maxZ: Z1 },
    busy: 0.1,
  });
  b.zone('Whataburger', X0, X1, Z0, Z1);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, WHATABURGER_WALDORF, [room], { vertices: 9000, geometryMB: 0.6, canvasMB: 1.1 });
}
