// The Neon Museum, 770 Las Vegas Boulevard North: the La Concha's shell on the corner, and behind it the Boneyard, where the old signs of the Strip stand on
// gravel with a path between them. Numbers: neonMuseumPlan.ts; the signs: heroBoneyard.ts; the shell and the house: heroLaConcha.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import '../world/downtownEastCatalogs.ts';
import { BLOCK_FONT, ROMAN_FONT, SANS_FONT, SLAB_FONT, Stand, Yard, words } from './boneyardKit.ts';
import { FLOODS, boneyard, placard } from './heroBoneyard.ts';
import { Garden, LANTANA } from './heroChapelGarden.ts';
import { FLOOR_Y, Frame, Kit, box, fence, hangCell, paced, solid } from './heroChapelKit.ts';
import { deskFrame, lobby, shell } from './heroLaConcha.ts';
import { at as put, spread } from './heroLinqKit.ts';
import { mesh, picture, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import * as N from './neonMuseumPlan.ts';
import type { P } from './neonMuseumPlan.ts';
import { SANS, SERIF, fill, type } from './placeKit.ts';
import { CYPRESS, SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const ME = N.MUSEUM;
const QUARTER = Math.PI / 2;
const frame = (): Frame => new Frame(ME.frame.x - ME.origin.x, ME.frame.z - ME.origin.z, ME.frame.yaw);

let seed = 1;
const roll = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;

const gravel = (g: Ctx): void => {
  const n = 512;
  seed = 31;
  fill(g, '#94816a', 0, 0, n, n);
  for (let i = 0; i < 90; i++) {
    const [x, y, r] = [roll() * n, roll() * n, 20 + roll() * 60];
    const c = roll() < 0.5 ? '112,96,78' : '176,158,132';
    for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
      const s = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      s.addColorStop(0, `rgba(${c},0.3)`);
      s.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = s;
      g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  for (let i = 0; i < 9000; i++) {
    const s = 1 + roll() * 2.6;
    g.fillStyle = ['#6e6050', '#b3a288', '#86745c', '#c9b99e', '#5d5044', '#9d8268'][Math.floor(roll() * 6)];
    g.fillRect(roll() * n, roll() * n, s, s * (0.6 + roll() * 0.6));
  }
};
const slabs = (g: Ctx): void => {
  fill(g, '#a39c90', 0, 0, 256, 256);
  seed = 5;
  for (let i = 0; i < 900; i++) fill(g, `rgba(${roll() < 0.5 ? '90,86,80' : '230,226,218'},0.12)`, roll() * 256, roll() * 256, 1 + roll() * 5, 1 + roll() * 3);
  fill(g, 'rgba(96,90,82,0.7)', 0, 0, 256, 2.5);
  fill(g, 'rgba(96,90,82,0.7)', 0, 0, 2.5, 256);
};

/** Ground of the museum's own over an outline of its frame, `m` metres to a picture. */
function floor(b: DistrictBuilder, F: Frame, ring: readonly P[], draw: (g: Ctx) => void, size: number, m: number, y: number): void {
  const map = picture(b, size, size, draw);
  const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([u, v]) => new THREE.Vector2(u, -v)))).rotateX(-Math.PI / 2);
  const [at, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / m, -at.getZ(i) / m);
  g.rotateY(F.yaw).translate(F.x, y, F.z);
  const o = mesh(b, g, std(b, { map, roughness: 0.95, ...SITE_PAVING }));
  o.castShadow = false;
}

const GARDEN: readonly P[] = [[-19.5, -20.6], [47.5, -20.6], [51.2, -17], [52.2, 12], [52.2, 81], [17, 81], [17, 10.2], [-20.5, 10.2]];
const TERRACE: readonly P[] = [[6.4, -11.5], [20.6, -11.5], [35.4, -8.4], [35.4, 10.2], [6.4, 10.2]];
const WALKS: readonly (readonly P[])[] = [
  [[-1.8, -20.4], [0.8, -20.4], [0.8, -8.2], [-1.8, -8.2]],
  [[-18.2, -12.6], [-16.9, -14.9], [-7.1, -5.2], [-8.2, -2.9]],
  [[14, -20.4], [20.6, -20.4], [20.6, -11.4], [14, -11.4]],
];

function* ground(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const F = frame();
  floor(b, F, GARDEN, gravel, 512, 4.2, FLOOR_Y - 0.006);
  yield 'neon museum gravel';
  floor(b, F, TERRACE, slabs, 256, 2.4, FLOOR_Y + 0.002);
  for (const w of WALKS) floor(b, F, w, slabs, 256, 2.6, FLOOR_Y + 0.002);
  yield 'neon museum terrace floor';

  // ---- the white wall round the yard, the iron gate slid open behind it
  const k = Kit.of(b, 'block');
  const { y: h, t } = N.WALL;
  for (const line of N.WALLS) for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const W = F.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(p[1] - q[1], q[0] - p[0]));
    box(k.stone, W, -l / 2 - t / 2, l / 2 + t / 2, 0, h, -t / 2, t / 2, 0xe6e6e2, false);
    box(k.plain, W, -l / 2 - t, l / 2 + t, h, h + 0.09, -t / 2 - 0.05, t / 2 + 0.05, 0xf0f0ec);
    solid(b, W, -l / 2, l / 2, -t / 2, t / 2, 0, h + 0.05);
  }
  yield 'neon museum wall';
  const { u0, u1, v } = N.GATE;
  fence(b, k.plain, [F.g(u1 + 0.2, v + 0.42), F.g(u1 + 6.2, v + 0.42)], { h: 1.95, gap: 0.16, bar: 0.026, c: 0x1d1e20, span: 3 });
  box(k.plain, F, u0, u1 + 6.2, 0.012, 0.03, v + 0.36, v + 0.48, 0x3a3a3a);
  for (const u of [u0, u1]) box(k.plain, F, u - 0.24, u + 0.24, 0, h + 0.3, v - 0.24, v + 0.24, 0xeeeeea);
  const hours = k.art.cell(150, 190, (g, w, hh, dark) => {
    fill(g, dark ? '#4a2036' : '#7c2348', 0, 0, w, hh);
    type(g, 'THE BONEYARD', w / 2, hh * 0.17, w * 0.88, hh * 0.14, { font: SANS, color: '#ffd9e6' });
    fill(g, '#ffd9e6', w * 0.12, hh * 0.27, w * 0.76, 2);
    type(g, 'open every day', w / 2, hh * 0.4, w * 0.8, hh * 0.12, { font: SERIF, color: '#ffffff' });
    type(g, 'tickets at the desk', w / 2, hh * 0.56, w * 0.84, hh * 0.12, { font: SERIF, color: '#ffffff' });
    type(g, 'under the white shell', w / 2, hh * 0.69, w * 0.84, hh * 0.12, { font: SERIF, color: '#ffffff' });
    type(g, 'cats go in free', w / 2, hh * 0.87, w * 0.7, hh * 0.11, { font: SERIF, color: '#ffd76a' });
  });
  const G = F.turn(u0 - 1.3, v - t / 2 - 0.02, 2);
  hangCell(k.art, hours, G, 0, 0.55, 1.05, 1.33, 0.03);
  // the name on the wall
  const Q = F.turn(33.5, v - t / 2, 2);
  const name = k.art.cell(620, 69, (g, w, hh, dark) => type(g, 'THE NEON MUSEUM  •  LAS VEGAS', w / 2, hh / 2, w * 0.98, hh * 0.92, { font: SANS, color: dark ? '#ff6fb0' : '#a02458' }));
  hangCell(k.art, name, Q, 0, 0.72, 9.4, 1.04, 0.02);
  yield 'neon museum gate';

  // ---- bushes in the gravel, thin cypresses at the shell's valleys
  const g = new Garden();
  for (const [u, v2, r] of [[-6.4, -10.4, 0.8], [-7.6, -9.8, 0.6], [-4.6, -11.2, 0.55], [2.6, -12, 0.7], [3.8, -11.2, 0.55], [-12.4, -1.9, 0.75], [-13, 0.4, 0.6], [-12.2, 1.9, 0.5], [22.6, -13.6, 0.6], [25.4, -14.4, 0.7], [29.2, -13.7, 0.6], [32.6, -14.6, 0.75], [38.2, -13.8, 0.7], [41, -14.4, 0.6], [44.6, -14.2, 0.7], [9.4, -14.2, 0.65]]) g.heap(...F.g(u, v2), r, Math.round(u * 13 + 900), u % 3 > 1 ? 14 : 0, LANTANA, 0, 0.75);
  for (const [u, v2] of [[-8.4, -13.2], [-14.6, 5.2], [11.6, -14.4], [35.4, -14.2]]) g.sago(...F.g(u, v2), 1, Math.round(u * 5 + 77));
  g.plant(b);
  yield 'neon museum bushes';
  const tree = (kind: number, u: number, v2: number, s: number): number[] => [kind, ...N.world(u, v2), s];
  yield* plant(b, [...tree(CYPRESS, -5.9, -9.5, 5), ...tree(CYPRESS, -11.6, 0, 4.4), ...tree(CYPRESS, 5.4, -10.2, 5.4), ...tree(SHRUB, 10.6, -8.6, 1), ...tree(CYPRESS, 49.8, 6, 5.6), ...tree(CYPRESS, 49.8, 34, 5.2), ...tree(CYPRESS, 49.8, 62, 5.4)], ME.origin, blocked);

  // ---- rocks along the beds
  const rock = new THREE.IcosahedronGeometry(0.5, 0);
  const p = rock.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const s = 1 + 0.28 * Math.sin(x * 9 + z * 5) * Math.cos(y * 7 - x * 3);
    p.setXYZ(i, x * s, y * s * 0.72, z * s * 0.86);
  }
  rock.computeVertexNormals();
  // (a colour of its own at each corner: it breaks up the faces, and a shape with colours is left alone by the baker, which would weld all its copies into one)
  rock.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: p.count * 3 }, (_, i) => 0.82 + 0.18 * Math.sin(Math.floor(i / 9) * 2.4)), 3));
  const [places, tints]: [THREE.Matrix4[], number[]] = [[], []];
  seed = 99;
  for (const line of [[...N.ISLAND, N.ISLAND[0]], ...N.BEDS]) for (const [u, v2] of paced(line, 0.52)) {
    if (roll() < 0.14) continue;
    const s = 0.3 + roll() * 0.42;
    const [x, z] = F.g(u + (roll() - 0.5) * 0.3, v2 + (roll() - 0.5) * 0.3);
    const m = put(x, s * 0.16, z, roll() * 6.28, s);
    places.push(m);
    tints.push([0xa9745a, 0x8f6048, 0xb98a70, 0x9a8674, 0x7f5a48][Math.floor(roll() * 5)]);
  }
  spread(b, [{ g: rock, m: std(b, { vertexColors: true, roughness: 0.95, flatShading: true }), cast: false }], places, 170, tints);
  yield 'neon museum rocks';
}

/** The sign of old letters on the corner of McWilliams: an N of the Golden Nugget, an E of Caesars, an O of Binion's, an N of the Desert Inn. */
function neon(y: Yard, F: Frame): void {
  const S = new Stand(F.at(...N.NEON.at, N.NEON.look * QUARTER), 0, 0);
  y.lit({ c: 0xffc070, power: 0.6, reach: 8 });
  y.box(S, -N.NEON.w / 2, N.NEON.w / 2, 0, 0.55, -0.45, 0.45, 0xb9b1a4);
  for (const [i, [ch, font, face, edge, lamp, glow]] of ([['N', SLAB_FONT, 0xffd02e, 0x8a2430, 1, 0xffb52e], ['E', ROMAN_FONT, 0xf6f0e2, 0xb08a34, 0.7, 0xffe9b8], ['O', SLAB_FONT, 0xd8262c, 0xf0d890, 0.8, 0xff3030], ['N', SANS_FONT, 0x6fb6e6, 0xf2f2ee, 0.6, 0x4fc0ff]] as const).entries()) {
    const u = -3.3 + i * 2.2;
    const shape = words(ch, font, 2, 2.3, 0, 150);
    y.box(S, u - 0.08, u + 0.08, 0.5, 1.15, -0.12, 0.04, 0x3b3431);
    y.cut(S, shape, { face, edge, d: 0.36, pan: 0.09, bulbs: 0.17, lamp, back: 0x5d5148 }, u, 2.15, -0.18);
    y.outline(S, shape, 0.2, 0.032, glow, -0.02, u, 2.15, 1.1);
  }
  y.cut(S, words('MUSEUM PARK', BLOCK_FONT, 4.4, 0.3, 0.12), { face: 0x7c2348, d: 0.04 }, 0, 0.29, 0.45);
  solid(y.b, S.F, -N.NEON.w / 2, N.NEON.w / 2, -0.45, 0.45, 0, 3.2);
}

const SAYS: Readonly<Record<string, readonly string[]>> = {
  stardust: ['Stardust', '1958 to 2006. Its first front was 216 feet long, with 7,100 feet of tube and more than 11,000 bulbs. These splintered letters came after.'],
  moulin: ['Moulin Rouge', 'It opened in May 1955, the first hotel and casino in town where everybody could stay and play together. Betty Willis drew this hand, and then the Welcome sign.'],
  guitar: ['Hard Rock Cafe guitar', '82 feet of Les Paul. It stood at Paradise and Harmon from 1990. The town paid to have it lit again here in 2019.'],
  skull: ['Treasure Island', 'From 1993 this skull grinned over the pirate ships. In 2003 the hotel grew up, and he came here to look at the sky.'],
  sahara: ['Sahara', 'Opened 1952, closed 2011, and open again under the same name since 2019. The letters did not go back.'],
  horseshoe: ['Binion’s Horseshoe', 'Benny Binion took over the old Apache in 1951: good food cheap, good whiskey cheap, and a good gamble.'],
  nugget: ['Golden Nugget', 'In 1946 it wore more bulbs than any front on Fremont Street. When the hotel went white and gold in the 1980s, the yellow came here.'],
  yucca: ['Yucca Motel', 'A small motel on the Boulevard with some of the finest glass bending in the yard. Look at the leaves after dark.'],
  slipper: ['Silver Slipper', 'It turned on a pole across from the Desert Inn. They say Howard Hughes bought the place because the slipper lit his bedroom.'],
  lamp: ['Aladdin', 'The lamp from 1966. A year later Elvis got married a few floors away from it.'],
  rose: ['Desert Rose Motel', 'Small motels bought big signs: a driver had three seconds to make up his mind.'],
  concha: ['La Concha Motel', 'Paul Revere Williams drew the motel in 1961. The lobby you came in by was cut in eight and driven four miles to stand here.'],
};
const TOUR = [
  'Guide: “Every sign here has been thrown away once. Please do not climb on them. Not you, sir. You may.”',
  'Guide: “The bulbs are clear glass, eleven watts each. Somebody changed them all by hand, from a ladder.”',
  'Guide: “Neon is orange. If it is blue or green or pink, that is argon and a painted tube.”',
  'Guide: “They call it the Boneyard. Nothing in it is dead, it is only waiting for a new transformer.”',
  'Guide: “Stay on the path, folks. The rocks are for the lizards.” She looks at Lou. “And do not eat the lizards.”',
];

function* yard(b: DistrictBuilder): Generator<string> {
  const F = frame();
  const k = Kit.of(b, 'block');
  yield* shell(b, k, F);
  const y = new Yard(b);
  yield* lobby(b, k, y, F);
  neon(y, F);
  yield 'neon corner';
  yield* boneyard(y, k.art, F);

  // ---- a lamp on the ground before each sign, and the pool of its light
  const pools: { at: P; r: number; c: number }[] = [];
  for (const [name, s] of Object.entries(N.SIGNS)) {
    const S = F.at(...s.at, s.look * QUARTER);
    const n = Math.max(1, Math.round(s.w / 3.4));
    for (let i = 0; i < n; i++) {
      const [x, z] = S.g(-s.w / 2 + (s.w * (i + 0.5)) / n, s.front + 0.55);
      const c = FLOODS[name as N.SignName] ?? 0xffb060;
      y.lit({ c: 0, power: 0 });
      y.barAt([x, 0, z], [x, 0.34, z], 0.05, 0x3a3a3c);
      const [bx, bz] = [Math.sin(S.yaw), Math.cos(S.yaw)];
      y.barAt([x + bx * 0.1, 0.3, z + bz * 0.1], [x - bx * 0.16, 0.44, z - bz * 0.16], 0.2, 0xd9d9d4);
      pools.push({ at: [x - bx * 0.7, z - bz * 0.7], r: 2.3, c });
    }
  }
  const pg = new THREE.BufferGeometry();
  const [pos, uv, col]: [number[], number[], number[]] = [[], [], []];
  const tint = new THREE.Color();
  for (const { at: [x, z], r, c } of pools) {
    tint.setHex(c);
    for (const [a, d] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) {
      pos.push(x + a * r, FLOOR_Y + 0.03, z + d * r);
      uv.push(a * 0.5 + 0.5, d * 0.5 + 0.5);
      col.push(tint.r, tint.g, tint.b);
    }
  }
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  pg.computeVertexNormals();
  const soft = picture(b, 64, 64, (g) => {
    const s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    s.addColorStop(0, '#ffffff');
    s.addColorStop(0.4, '#7a7a7a');
    s.addColorStop(1, '#000000');
    g.fillStyle = s;
    g.fillRect(0, 0, 64, 64);
  }, false);
  const pm = b.res.material(new THREE.MeshBasicMaterial({ map: soft, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, ...SITE_PAVING }));
  const glow = mesh(b, pg, pm);
  glow.castShadow = glow.receiveShadow = false;
  b.every((_dt, _t, night) => {
    pm.opacity = 0.55 * night;
    glow.visible = night > 0.02;
  });
  yield 'boneyard lamps';

  // ---- what there is to read beside the path, and who tells it
  const spot = (label: string, hint: string, u: number, v: number, radius: number, say: () => string): void => {
    const [x, z] = F.g(u, v);
    b.shopSpots.push({ kind: 'talk', position: b.toWorld(x, 0, z), radius, label, hint, say });
  };
  for (const [name, [u, v], look] of N.PLACARDS) {
    const [title, text] = SAYS[name];
    const S = F.at(u, v, look * QUARTER);
    box(k.plain, S, -0.04, 0.04, 0, 0.62, -0.04, 0.04, 0x2a2a2c, false);
    const [lo, hi, w] = [0.55, 0.86, 0.33];
    k.plain.quad(S.p(-w, lo, 0.16), S.p(w, lo, 0.16), S.p(w, hi, -0.12), S.p(-w, hi, -0.12), 0x2a2a2c);
    k.plain.quad(S.p(w, lo - 0.02, 0.16), S.p(-w, lo - 0.02, 0.16), S.p(-w, hi - 0.02, -0.12), S.p(w, hi - 0.02, -0.12), 0x2a2a2c);
    k.art.quad(k.art.cell(132, 84, placard(title)), S.p(-w + 0.01, hi, -0.115), S.p(w - 0.01, hi, -0.115), S.p(w - 0.01, lo + 0.01, 0.165), S.p(-w + 0.01, lo + 0.01, 0.165));
    solid(b, S, -0.1, 0.1, -0.1, 0.1, 0, 0.8);
    spot(title, 'read the board', u, v, 1.5, () => `${title}. ${text}`);
  }
  let told = 0;
  spot('The guide', 'listen to the tour', ...N.GUIDE, 2.2, () => TOUR[told++ % TOUR.length]);
  const who = ([u, v]: P, yaw: number, pose: Stander['pose'], look?: Stander['look']): Stander => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose, look });
  const people = [who(N.GUIDE, 2.6, 'talk', { top: 0xd8387c })];
  for (const [i, [du, dv]] of [[-1.5, -1.9], [-0.4, -2.5], [0.9, -2.3], [1.9, -1.5]].entries()) people.push(who([N.GUIDE[0] + du, N.GUIDE[1] + dv], Math.atan2(-du, -dv), (['photo', 'free', 'pockets', 'phone'] as const)[i]));
  people.push(who([26.8, 30.4], QUARTER, 'photo'), who([26.6, 36.4], QUARTER + 0.3, 'gawk'), who([26.2, 37.4], QUARTER, 'free'), who([41.4, 26.4], QUARTER, 'photo'), who([41, 28.8], QUARTER, 'film'), who([38.2, 47], -QUARTER, 'gawk'), who([39.6, -3.2], 2.5, 'photo'), who([31.4, 72.2], 0.2, 'pockets'), who([24, 50.4], -QUARTER, 'phone'));
  standers(b, 'boneyard', people);
  const D = deskFrame(F);
  const behind = (u: number): Stander => ({ x: D.g(u, 1)[0], y: 0, z: D.g(u, 1)[1], yaw: D.yaw, pose: 'free', look: { top: 0x2a2a2e } });
  standers(b, 'desk', [behind(-1.4), behind(1.5)]);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(...((p) => [p[0], 0, p[1]] as const)(D.g(-1.9, 2.4))), end: b.toWorld(...((p) => [p[0], 0, p[1]] as const)(D.g(1.9, 2.4))), radius: 2, label: 'The Neon Museum', hint: 'tickets and gifts', catalog: 'neon-museum' });
  yield 'boneyard people';

  // ---- benches of planks on iron
  for (const [[u, v], turn] of N.BENCHES) {
    const S = F.at(u, v, turn);
    for (const s of [-1, 0, 1]) box(k.plain, S, -0.95, 0.95, 0.4, 0.46, s * 0.15 - 0.065, s * 0.15 + 0.065, 0x9a6a44);
    for (const s of [-0.75, 0.75]) box(k.metal, S, s - 0.03, s + 0.03, 0, 0.4, -0.2, 0.2, 0x2c2c2e);
    const [x, z] = S.g(0, 0);
    b.seat({ kind: 'bench', x, y: 0, z, h: 0.46, yaw: S.yaw });
    solid(b, S, -0.95, 0.95, -0.22, 0.22, 0, 0.45);
  }
  yield* y.finish();
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 420, near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 100000, geometryMB: 7, canvasMB: 14 },
    pieces: [(b) => ground(b, (x, z, r) => clear.blocks(x, z, r)), yard],
  });
}
