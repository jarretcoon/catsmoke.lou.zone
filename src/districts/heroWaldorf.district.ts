// The Waldorf Astoria's podium on the Boulevard (`?district=heroWaldorf`): Whataburger's glass corner, the pale stone wall with the hotel's name, the dark
// roof that sails out over both, and the screen that goes round the corner on top of it. The tower behind is the city's own block (realBuildings.ts).
// The outline is OpenStreetMap's (© OpenStreetMap contributors, ODbL: way 52134170); lanes run in under its south end, and the walls are open there.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/realShopCatalogs';
import { lid, mesh, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { DECK, ORIGIN, PODIUM, ROADS, STARBUCKS, WHATABURGER } from './heroWaldorfPlan.ts';
import { clearing } from './laneClear.ts';
import { HEAVY, SANS, Sheet, boards, fill, glass, panels, shop, type } from './placeKit.ts';
import type { V3 } from './placeKit.ts';
import { clearSolid, local, openWalls, raiseDistrict } from './rowKit.ts';

const X = (x: number) => x - ORIGIN.x;
const Z = (z: number) => z - ORIGIN.z;
/** The corner, and the ends of the two walls that meet there. */
const CORNER = [-71.09, 944.49] as const;
const WEST = [-104.66, 932.44] as const;
const along = (d: number): [number, number] => {
  const l = Math.hypot(WEST[0] - CORNER[0], WEST[1] - CORNER[1]);
  return [CORNER[0] + ((WEST[0] - CORNER[0]) * d) / l, CORNER[1] + ((WEST[1] - CORNER[1]) * d) / l];
};
/** Out from the north wall. */
const NX = 0.338;
const NZ = -0.941;

function mark(g: Ctx, cx: number, cy: number, w: number, h: number, color: string): void {
  // the W and the A that share a stroke
  g.strokeStyle = color;
  g.lineWidth = w * 0.075;
  g.beginPath();
  for (const [i, [x, y]] of ([[-0.5, -0.5], [-0.28, 0.5], [-0.02, -0.5], [0.2, 0.5], [0.2, 0.5]] as const).entries()) g[i ? 'lineTo' : 'moveTo'](cx + x * w, cy + y * h);
  g.moveTo(cx - 0.12 * w, cy + 0.5 * h);
  g.lineTo(cx + 0.14 * w, cy - 0.5 * h);
  g.lineTo(cx + 0.5 * w, cy + 0.5 * h);
  g.moveTo(cx + 0.02 * w, cy + 0.14 * h);
  g.lineTo(cx + 0.36 * w, cy + 0.14 * h);
  g.stroke();
}

function* podium(b: DistrictBuilder, glow: Glow): Generator<string> {
  const stone = std(b, { map: picture(b, 256, 256, (g) => {
    fill(g, '#b9b3a7', 0, 0, 256, 256);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 5; i++) fill(g, ['#c2bcb0', '#b2aca0', '#bdb7ab'][(i * 5 + j * 3) % 3], i * 64 - (j % 2) * 32 + 1, j * 16 + 1, 62, 14);
  }), roughness: 0.9 });
  const grey = panels(b, { base: '#8f8f8c', joint: '#6d6d6a', night: '#141518', cols: 4, rows: 3, lamp: 0.2 });
  const north = (mz: number, mx: number) => mz < 945 && mx > -106;
  const strip = (mx: number) => mx > -72;
  openWalls(b, PODIUM, ORIGIN, 0, DECK, (mx, mz) => (strip(mx) && mz < 992 ? null : north(mz, mx) ? stone : grey), 6, 4.7, ROADS);
  lid(b, local(PODIUM, ORIGIN), DECK, std(b, { color: 0x77756f, roughness: 0.95 }));
  clearSolid(b, PODIUM, ORIGIN, 0, DECK, ROADS);
  yield 'waldorf walls';

  // the Boulevard side: Starbucks and Whataburger at the walk, Whataburger's room upstairs behind a tall glass wall, white panels past it
  const street = new Sheet(b, 2048, true);
  const signs = new Sheet(b, 1024, false);
  const x = X(-71.0);
  const face = (s: Sheet, c: ReturnType<Sheet['cell']>, z0: number, z1: number, y0: number, y1: number, out = 0) => s.quad(c, [x + out, y1, Z(z1)], [x + out, y1, Z(z0)], [x + out, y0, Z(z0)], [x + out, y0, Z(z1)]);
  const white = std(b, { color: 0xe4e3df, roughness: 0.7 });
  const [z0, z1] = [CORNER[1], 988.8];
  mesh(b, new THREE.BoxGeometry(0.3, DECK, z1 - z0), white, x - 0.2, DECK / 2, Z((z0 + z1) / 2));
  face(street, street.cell(13 * 40, 4.4 * 40, glass({ goods: 'counter', metres: 13, tall: 4.4, door: 0.44, room: '#ffe2b8', paint: ['#00623b', '#f4f2ee', '#6a4a30'] })), 945, 958, 0.05, 4.45, 0.02);
  face(street, street.cell(20 * 40, 4.4 * 40, glass({ goods: 'counter', metres: 20, tall: 4.4, door: 0.62, room: '#ffd9a0', paint: ['#f26a1b', '#ffffff', '#3a3a40'] })), 959.5, 979.5, 0.05, 4.45, 0.02);
  face(street, street.cell(36 * 26, 7.4 * 26, glass({ goods: 'tables', metres: 36, tall: 7.4, room: '#ffe0b0', paint: ['#f26a1b', '#d8d4c8', '#7aa0b0'] })), 944.9, 981, 5.7, 13.1, 0.04);
  const dark = std(b, { color: 0x3b3c40, roughness: 0.6, metalness: 0.3 });
  mesh(b, new THREE.BoxGeometry(1.7, 0.5, 36.4), dark, x + 0.8, 5.1, Z(963));
  const plate = (text: string, back: string, color: string, font: string) => (g: Ctx, w: number, h: number) => {
    fill(g, back, 0, 0, w, h);
    type(g, text, w / 2, h * 0.53, w * 0.9, h * 0.72, { font, color });
  };
  face(signs, signs.cell(330, 46, plate('STARBUCKS COFFEE', '#00623b', '#ffffff', HEAVY)), 946, 957, 4.5, 5.6, 1.72);
  face(signs, signs.cell(480, 60, plate('WHATABURGER', '#f26a1b', '#ffffff', HEAVY)), 961, 977, 5.4, 7.2, 1.74);
  // the terrace rail in front of the upper glass
  const rail = b.res.material(new THREE.MeshStandardMaterial({ color: 0xc4dadc, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide }));
  mesh(b, new THREE.BoxGeometry(0.05, 1, 15), rail, x + 1.62, 5.85, Z(953.2));
  yield 'waldorf street front';

  // the hotel's name in black on the stone
  const l3 = (d: number, y: number, out: number): V3 => {
    const [wx, wz] = along(d);
    return [X(wx + NX * out), y, Z(wz + NZ * out)];
  };
  const name = signs.cell(620, 330, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    mark(g, w / 2, h * 0.24, h * 0.42, h * 0.38, '#17181a');
    type(g, 'WALDORF ASTORIA', w / 2, h * 0.66, w * 0.97, h * 0.2, { font: SANS, color: '#17181a' });
    type(g, 'LAS VEGAS', w / 2, h * 0.88, w * 0.36, h * 0.12, { font: SANS, color: '#17181a' });
  });
  // read from the north, the corner is on the left
  signs.quad(name, l3(11, 11.2, 0.08), l3(22.5, 11.2, 0.08), l3(22.5, 5, 0.08), l3(11, 5, 0.08));
  for (const d of [12, 16.7, 21.5]) glow.point(...l3(d, 12.6, 0.8), new THREE.Color(0xffe8c0));

  // the dark roof that sails out over the corner, and the screen on it
  const [ex, ez] = along(30);
  const plan = new THREE.Shape([[CORNER[0] - 6, 991], [CORNER[0] + 2.4, 991], [CORNER[0] + 2.4, CORNER[1] - 2.2], [ex + NX * 2, ez + NZ * 2], [ex - NX * 6, ez - NZ * 6]].map(([wx, wz]) => new THREE.Vector2(X(wx), Z(wz))));
  mesh(b, new THREE.ExtrudeGeometry(plan, { depth: 1.1, bevelEnabled: false }).rotateX(Math.PI / 2), dark, 0, DECK + 0.6, 0);
  const paint = (side: boolean) => (g: Ctx, w: number, h: number) => {
    const wash = g.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, '#1a1210');
    wash.addColorStop(0.5, '#5a3414');
    wash.addColorStop(1, '#120d0c');
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) fill(g, `rgba(255,190,90,${0.1 + (i % 3) * 0.08})`, w * (0.38 + i * 0.028), h * (0.72 - ((i * 5) % 7) * 0.07), w * 0.016, h);
    const at = side ? 0.5 : 0.2;
    mark(g, w * at, h * 0.36, h * 0.24, h * 0.22, '#f2d9a8');
    type(g, 'WALDORF ASTORIA', w * at, h * 0.62, w * (side ? 0.8 : 0.32), h * 0.12, { font: SANS, color: '#f2d9a8' });
    if (!side) type(g, 'SKY BAR • 23RD FLOOR', w * 0.76, h * 0.5, w * 0.38, h * 0.13, { font: SANS, color: '#ffffff' });
  };
  const [s0, s1] = [DECK + 1.3, DECK + 10.6];
  const out = 1.5;
  const c3 = (y: number): V3 => [X(CORNER[0] + out), y, Z(CORNER[1] - 1.2)];
  const far = (y: number): V3 => [X(CORNER[0] + out), y, Z(971)];
  const back = (y: number): V3 => l3(17, y, 1.4);
  boards(signs, [
    { id: 'waldorf-strip', art: signs.cell(26 * 26, 9.3 * 26, paint(false)), tl: far(s1), tr: c3(s1), br: c3(s0), bl: far(s0) },
    { id: 'waldorf-north', art: signs.cell(17 * 26, 9.3 * 26, paint(true)), tl: c3(s1), tr: back(s1), br: back(s0), bl: c3(s0) },
  ]);
  const box = new THREE.Shape([[X(CORNER[0] + out - 0.1), Z(971)], [X(CORNER[0] + out - 0.1), Z(CORNER[1] - 1.05)], [back(0)[0] - NX * 0.12, back(0)[2] - NZ * 0.12], [back(0)[0] - NX * 1.6, back(0)[2] - NZ * 1.6], [X(CORNER[0] - 0.6), Z(CORNER[1] + 1)], [X(CORNER[0] - 0.6), Z(971)]].map(([px, pz]) => new THREE.Vector2(px, pz)));
  mesh(b, new THREE.ExtrudeGeometry(box, { depth: s1 - s0 + 0.6, bevelEnabled: false }).rotateX(Math.PI / 2), dark, 0, s1 + 0.3, 0);
  yield* street.build(0.04, 0.85, { roughness: 0.3, metalness: 0.08 });
  yield* signs.build(0.3, 0.8, { alphaTest: 0.5, roughness: 0.5 });
  shop(b, ORIGIN, ...STARBUCKS, 'Starbucks', 'a tall one for a small cat', 'tv-starbucks');
  shop(b, ORIGIN, ...WHATABURGER, 'Whataburger', 'upstairs, all night: the big orange burger', 'street-whataburger');
  b.building(X(-90), Z(966), 38, 60, '#a9a59c', 'Waldorf Astoria');
  yield 'waldorf screen';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-waldorf',
    zone: 'Waldorf Astoria',
    origin: ORIGIN,
    site: { x0: -112, x1: -66, z0: 936, z1: 1003 },
    seenFrom: 330,
    paving: 0xb6b0a5,
    estimate: { vertices: 5000, geometryMB: 0.3, canvasMB: 14 },
    pieces: [podium],
  });
}
