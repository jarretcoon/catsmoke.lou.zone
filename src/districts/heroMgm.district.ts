// MGM Grand, built by hand at true size on the map's footprints (`?district=heroMgm`): the green glass cross of the hotel, the gold
// lion on the Tropicana corner, the tall sign on the Boulevard, the stone front with its screens, the Garden Arena and the three
// Signature towers behind. Level Up, on the street, is open (heroMgmStreet.ts); the casino's own doors are not yet, so none is painted as open.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { MGM_OSM } from './heroMgmMap.ts';
import { buildLion } from './heroMgmLion.ts';
import { mgmStreet } from './heroMgmStreet.ts';
import { Pile, Skin, board, box, canvasTexture, footprintColliders, glowing, merge, roof, solid, throughHaze, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { finishLeds, led } from './ledBoards.ts';
import { SERIF, show } from './ledArt.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';

const ID = 'hero-mgm';
const BOUNDS = { minX: -5, maxX: 600, minZ: 785, maxZ: 1532 };

const TOWER_H = 89; // 292 ft, as the map has it
const SIGNATURE_H = 145;

const EMERALD: FacadeStyle = { wall: '#178582', glass: '#0f4450', trim: '#246a6c', pattern: 'ribbon', bayW: 3.6, floorH: 3.1, lit: 0.05, rough: 0.35, metal: 0.25 };
const CREAM: FacadeStyle = { wall: '#ddd2ba', glass: '#cbc0a6', trim: '#c4b89e', pattern: 'stone', bayW: 5, floorH: 5, lit: 0 };
const PALE: FacadeStyle = { wall: '#d6d2c8', glass: '#41566a', trim: '#8f8c84', pattern: 'ribbon', bayW: 3.4, floorH: 3.3, lit: 0.14 };
const TUSCAN: FacadeStyle = { wall: '#c9a77c', glass: '#38404a', trim: '#e3d3b0', pattern: 'punched', bayW: 4, floorH: 3.5, lit: 0.18 };

/** The stone front faces the intersection along this line: in front of it is the lion's plaza. */
const FRONT_A: Pt = [23, 1472.7];
const FRONT_B: Pt = [67, 1512.3];
const FRONT_N: Pt = [-0.669, 0.743];

/** Cut a footprint back to the near side of the front line. */
function behindFront(p: ReadonlyArray<Pt>): Pt[] {
  const side = (q: Pt) => (q[0] - FRONT_A[0]) * FRONT_N[0] + (q[1] - FRONT_A[1]) * FRONT_N[1];
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const c = p[(i + 1) % p.length];
    const sa = side(a);
    const sc = side(c);
    if (sa <= 0) out.push(a);
    if ((sa < 0 && sc > 0) || (sa > 0 && sc < 0)) {
      const t = sa / (sa - sc);
      out.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]);
    }
  }
  return out;
}

const green = (lift: number) => (): [number, number, number] => [0.09 * lift, 1.15 * lift, 0.2 * lift];
const warm = (s: number, top: number, y0: number) => (y: number): [number, number, number] => {
  const k = Math.max(0, 1 - (y - y0) / top) * s + s * 0.18;
  return [k, k * 0.72, k * 0.42];
};

const GOLD = '#f2cf63';

/** The lion's head in its square, as the hotel badges its roof and sign. */
function badge(c: CanvasRenderingContext2D, w: number, h: number): void {
  const s = Math.min(w, h);
  c.fillStyle = '#0c4a48';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = GOLD;
  c.lineWidth = s * 0.05;
  c.strokeRect(s * 0.06, s * 0.06, w - s * 0.12, h - s * 0.12);
  c.lineCap = 'round';
  c.lineWidth = s * 0.035;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    c.beginPath();
    c.arc(w / 2 + Math.cos(a) * s * 0.21, h / 2 + Math.sin(a) * s * 0.23, s * 0.11, a - 1.2, a + 1.0);
    c.stroke();
  }
  c.beginPath();
  c.ellipse(w * 0.5, h * 0.52, s * 0.14, s * 0.18, 0, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = GOLD;
  for (const d of [-1, 1]) c.fillRect(w * 0.5 + d * s * 0.07 - s * 0.03, h * 0.47, s * 0.06, s * 0.025);
  c.beginPath();
  c.moveTo(w * 0.5 - s * 0.05, h * 0.56);
  c.lineTo(w * 0.5 + s * 0.05, h * 0.56);
  c.lineTo(w * 0.5, h * 0.63);
  c.fill();
}

/** Gold capitals with nothing behind them, for the roof and the sign. */
const lettering = (text: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.clearRect(0, 0, w, h);
  c.save();
  c.lineJoin = 'round';
  words(c, text, w / 2, h / 2, w * 0.96, h * 1.08, "900 #px 'Arial Black', Arial, sans-serif", GOLD);
  c.restore();
};

/** A lit picture board: a wash of colour with a title, never a face of anyone. */
const poster = (top: string, bottom: string, title: string, sub: string, ink = '#ffffff') => (c: CanvasRenderingContext2D, w: number, h: number) => {
  const g = c.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    c.fillStyle = `rgba(255,255,255,${0.04 + ((i * 7) % 5) * 0.025})`;
    c.beginPath();
    c.arc(((i * 61) % 97) / 97 * w, ((i * 37) % 89) / 89 * h, Math.min(w, h) * (0.04 + ((i * 13) % 7) * 0.016), 0, Math.PI * 2);
    c.fill();
  }
  words(c, title, w / 2, h * (sub ? 0.42 : 0.5), w * 0.92, h * (w > h * 2 ? 0.5 : 0.17), "900 #px Arial, sans-serif", ink);
  if (sub) words(c, sub, w / 2, h * 0.76, w * 0.86, h * (w > h * 2 ? 0.2 : 0.08), "600 #px Arial, sans-serif", ink);
};

function* hotel(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const cross = MGM_OSM['way/115093734'];
  const skin = new Skin(EMERALD);
  skin.prism(cross, y0, y0 + TOWER_H, green(1), y0);
  // the stepped terraces that climb the west side to the tower
  for (let k = 0; k < 12; k++) {
    const x0 = 110 + k * 11;
    const top = 27 + k * 3.5;
    const ring: Pt[] = [[x0, 1377.4], [x0 + 11, 1377.4], [x0 + 11, 1395], [x0, 1395]];
    skin.prism(ring, y0, y0 + top, green(0.85), y0, (nx) => nx < 0.5 || k === 11);
    roof(b, ring, y0 + top, solid(b, 0x123f40, 0.6, 0.2));
  }
  skin.prism([[65, 1377.4], [110, 1377.4], [110, 1394.5], [65, 1394.5]], y0, y0 + 24, green(0.85), y0);
  roof(b, [[65, 1377.4], [110, 1377.4], [110, 1394.5], [65, 1394.5]], y0 + 24, solid(b, 0x123f40, 0.6, 0.2));
  yield 'emerald';
  skin.mesh(b);
  roof(b, cross, y0 + TOWER_H, solid(b, 0x1d3436, 0.8));
  footprintColliders(b, cross, y0, y0 + TOWER_H, 3);
  footprintColliders(b, [[65, 1377.4], [242, 1377.4], [242, 1395], [65, 1395]], y0, y0 + 24, 4);

  // MGM, the badge at the inner corner, GRAND: facing the intersection
  const top = y0 + 82.6;
  board(b, 22, 8, 273, top, 1397.6, 0, 9, lettering('MGM'), 0.88, true);
  board(b, 7.4, 7.4, 287.2 - 0.4, top, 1400 + 0.4, -Math.PI / 4, 12, badge, 0.88);
  board(b, 36, 8.6, 289.4, top, 1423, -Math.PI / 2, 9, lettering('GRAND'), 0.88, true);
  // the great banners on the walls
  board(b, 78, 14, 289.3, y0 + 68, 1447, -Math.PI / 2, 6, poster('#0f5c52', '#063a3c', 'LIVE AT MGM GRAND', 'SHOWS NIGHTLY'), 0.7);
  board(b, 56, 13, 289.3, y0 + 62, 1322, -Math.PI / 2, 6, poster('#10574c', '#072f33', 'KÀ', 'CIRQUE DU SOLEIL'), 0.7);
  for (const [x, z, ry] of [[421.6, 1383.5, Math.PI / 2], [302.5, 1504.6, 0], [241.4, 1385.5, -Math.PI / 2]] as const)
    board(b, 6, 6, x, top, z, ry, 10, badge, 0.88);
  yield 'roof signs';
}

/** The pale stone fronts, the lion's corner and everything low. */
function* podium(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const low = behindFront(MGM_OSM['way/116770006']);
  const front: Pt[] = [[23, 1400], FRONT_A, FRONT_B, [150, 1512.3], [150, 1400]];
  const stone = new Skin(CREAM);
  stone.prism(low, y0, y0 + 11, warm(0.28, 11, y0), y0);
  stone.prism(front, y0, y0 + 23, warm(0.4, 23, y0), y0);
  stone.piers(front, y0, y0 + 23, 9, 0.7, 1.5, warm(0.7, 25, y0));
  stone.mesh(b);
  roof(b, low, y0 + 11, solid(b, 0x9a9488, 0.9));
  roof(b, front, y0 + 23, solid(b, 0xaaa393, 0.9));
  footprintColliders(b, low, y0, y0 + 11, 3);
  footprintColliders(b, front, y0, y0 + 23, 2);
  yield 'stone';

  // the fret screen behind the lion: pale stone by day, lit blue at night
  const fret = (ground: string, line: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = line;
    c.lineWidth = w / 26;
    const cell = w / 5;
    for (let row = 0; row * cell < h; row++)
      for (let col = 0; col < 5; col++) {
        const x = col * cell;
        const y = row * cell;
        const turn = (col * 3 + row * 5) % 4;
        c.save();
        c.translate(x + cell / 2, y + cell / 2);
        c.rotate((turn * Math.PI) / 2);
        c.beginPath();
        c.moveTo(-cell / 2, -cell * 0.3);
        c.lineTo(cell * 0.3, -cell * 0.3);
        c.lineTo(cell * 0.3, cell * 0.3);
        c.lineTo(-cell * 0.1, cell * 0.3);
        c.lineTo(-cell * 0.1, 0);
        c.moveTo(-cell / 2, cell * 0.45);
        c.lineTo(cell / 2, cell * 0.45);
        c.stroke();
        c.restore();
      }
  };
  const mid: Pt = [(FRONT_A[0] + FRONT_B[0]) / 2, (FRONT_A[1] + FRONT_B[1]) / 2];
  const ry = Math.atan2(FRONT_N[0], FRONT_N[1]);
  const along: Pt = [FRONT_N[1], -FRONT_N[0]]; // to the right as you face the front
  const at = (u: number, out: number): [number, number] => [mid[0] + along[0] * u + FRONT_N[0] * out, mid[1] + along[1] * u + FRONT_N[1] * out];
  for (const [u, w, h] of [[-7.2, 6.4, 25], [0, 8, 31], [7.2, 6.4, 25]] as const) {
    const day = canvasTexture(b, Math.round(w * 14), Math.round(h * 14), (c) => fret('#8d8270', '#f0e8d4')(c, Math.round(w * 14), Math.round(h * 14)));
    const night = canvasTexture(b, Math.round(w * 14), Math.round(h * 14), (c) => fret('#0a1668', '#4f7dff')(c, Math.round(w * 14), Math.round(h * 14)));
    const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: day, emissive: 0xffffff, emissiveMap: night, emissiveIntensity: 0, roughness: 0.6 })));
    b.nightGlow(m, 0, 0.85);
    const [px, pz] = at(u, 0.9);
    for (const [g, mat, out] of [[new THREE.BoxGeometry(w, h, 1.4), solid(b, 0xcfc4ab), 0], [new THREE.PlaneGeometry(w - 0.4, h - 0.4), m, 0.72]] as const) {
      const panel = new THREE.Mesh(g, mat);
      panel.position.set(px + FRONT_N[0] * out, y0 + h / 2, pz + FRONT_N[1] * out);
      panel.rotation.y = ry;
      b.add(panel);
    }
    footprintColliders(b, [at(u - w / 2, 0), at(u + w / 2, 0), at(u + w / 2, 1.6), at(u - w / 2, 1.6)], y0, y0 + h);
    yield 'fret';
  }
  // the tall screens either side of it
  const corner = led(b, {
    w: 8.4, h: 13.6, px: 26, hold: 6,
    pages: [
      show({ bg: ['#0f6f9a', '#0a1b52'], art: 'ball', ink: '#8fe6ff', head: ['NIGHTCLUB'], move: 'bars', change: 'blinds' }),
      show({ bg: ['#7a2410', '#1a0508'], art: 'acrobat', ink: '#ffc27a', head: ['K\u00c0'], sub: 'CIRQUE DU SOLEIL', color: '#ffdf9a', font: SERIF, move: 'sparkle', change: 'rise' }),
      show({ bg: ['#0b4a86', '#0a1030'], art: 'dancers', head: ['JABBAWOCKEEZ'], sub: 'SHOWS NIGHTLY', move: 'flow', change: 'fade' }),
    ],
  });
  for (const s of [-1, 1]) {
    const [px, pz] = at(s * 15.4, 1.3);
    board(b, 8.4, 5.4, px, y0 + 21.8, pz, ry, 16, (c, w, h) => {
      c.fillStyle = '#4a423c';
      c.fillRect(0, 0, w, h);
      words(c, '✱', w / 2, h * 0.3, w, h * 0.5, '700 #px Arial, sans-serif', '#ffffff');
      words(c, 'Hakkasan', w / 2, h * 0.75, w * 0.9, h * 0.3, "700 #px Georgia, serif", '#ffffff');
    }, 0.88);
    corner.face(px, y0 + 12.2, pz, ry);
  }
  // show boards along the front and down the Tropicana side
  const [lx, lz] = at(-24.5, 0.9);
  board(b, 10, 13, lx, y0 + 12, lz, ry, 10, poster('#0d3b33', '#04110f', 'MGM GRAND', 'BOX OFFICE CLOSED', GOLD), 1);
  const [rx, rz] = at(24, 0.9);
  led(b, {
    w: 7, h: 15, px: 24, hold: 8,
    pages: [
      show({ bg: ['#7a1f16', '#160506'], art: 'singer', ink: '#ffb27a', head: ['GRAND', 'GARDEN', 'ARENA'], move: 'rays', change: 'rise' }),
      show({ bg: ['#0c4a48', '#041a1c'], art: 'plate', head: ['DINE', 'TONIGHT'], sub: 'MGM GRAND', color: '#ffd66a', move: 'drift', change: 'wipe' }),
    ],
  }).face(rx, y0 + 11.5, rz, ry);
  // three on the Tropicana side, over the 11 m annex that stands in front: the same pages, one behind the other
  const side = [
    show({ bg: ['#a3501c', '#1a0a2a'], art: 'acrobat', ink: '#ffd9a0', head: ['K\u00c0'], sub: 'CIRQUE DU SOLEIL', font: SERIF, move: 'sparkle', change: 'push' }),
    show({ bg: ['#123a6b', '#050b18'], art: 'dancers', head: ['JABBAWOCKEEZ'], move: 'flow', change: 'push' }),
    show({ bg: ['#5a1530', '#14040c'], art: 'cocktail', head: ['DINING'], sub: 'AND COCKTAILS', move: 'drift', change: 'push' }),
  ];
  for (const [i, x] of [86, 106, 126].entries()) led(b, { w: 11, h: 9, px: 20, hold: 7, pages: [side[i], side[(i + 1) % 3]] }).face(x, y0 + 18.2, 1513.1, 0);
  yield 'boards';

  // the plaza in front: a pool wall, the lion, and doors that are plainly shut
  const [fx, fz] = at(0, 10.5);
  buildLion(b, fx, y0, fz, 0.12, -0.62);
  yield 'lion';
  const kerb = new Pile();
  const water = new Pile();
  for (let i = 0; i <= 12; i++) {
    const t = (i / 12) * Math.PI * 0.9 - Math.PI * 0.45;
    const px = fx + Math.sin(t - 0.6) * 15;
    const pz = fz + Math.cos(t - 0.6) * 15;
    kerb.add(new THREE.BoxGeometry(4.4, 1.1, 0.9), px, y0 + 0.55, pz, 0, t - 0.6);
    water.add(new THREE.BoxGeometry(0.16, 2.6 + (i % 3) * 0.5, 0.16), px - Math.sin(t - 0.6) * 1.6, y0 + 1.4, pz - Math.cos(t - 0.6) * 1.6);
    // along the whole of its length: one square in the middle left a way through between it and the next
    for (const s of [-1.5, 0, 1.5]) {
      const [sx, sz] = [px + Math.cos(t - 0.6) * s, pz - Math.sin(t - 0.6) * s];
      b.collider(sx - 0.7, sx + 0.7, sz - 0.7, sz + 0.7, y0, y0 + 1.1, true);
    }
  }
  kerb.mesh(b, solid(b, 0xd2c6ac, 0.85), true);
  const spray = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color: 0xcfe6f2, emissive: 0x9fd4ff, emissiveIntensity: 0.05, roughness: 0.2, transparent: true, opacity: 0.55 })));
  b.nightGlow(spray, 0.05, 0.6);
  water.mesh(b, spray);
}

/** The pylon sign beside the Boulevard: two green legs, the badge and MGM on top, two screens below, read from north and south. */
function* pylon(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const x = 10;
  const z = 1444;
  const skin = new Skin({ ...EMERALD, bayW: 2.6, floorH: 4.2, lit: 0 });
  for (const s of [-1, 1]) {
    const leg: Pt[] = [[x + s * 7.6 - 2.6, z - 2.2], [x + s * 7.6 + 2.6, z - 2.2], [x + s * 7.6 + 2.6, z + 2.2], [x + s * 7.6 - 2.6, z + 2.2]];
    skin.prism(leg, y0, y0 + 74, green(0.22), y0);
    roof(b, leg, y0 + 74, solid(b, 0x0f4f4d, 0.5, 0.2));
    footprintColliders(b, leg, y0, y0 + 74, 2.2);
  }
  const head: Pt[] = [[x - 11, z - 2.6], [x + 11, z - 2.6], [x + 11, z + 2.6], [x - 11, z + 2.6]];
  skin.prism(head, y0 + 50, y0 + 76, green(0.22), y0);
  roof(b, head, y0 + 76, solid(b, 0x0f4f4d, 0.5, 0.2));
  skin.mesh(b);
  const truss = new Pile();
  for (let y = 10; y < 46; y += 6) {
    truss.bar(new THREE.Vector3(x - 5, y0 + y, z), new THREE.Vector3(x + 5, y0 + y + 6, z), 0.18);
    truss.bar(new THREE.Vector3(x + 5, y0 + y, z), new THREE.Vector3(x - 5, y0 + y + 6, z), 0.18);
    truss.bar(new THREE.Vector3(x - 5, y0 + y, z), new THREE.Vector3(x + 5, y0 + y, z), 0.18);
  }
  truss.bar(new THREE.Vector3(x, y0 + 76, z), new THREE.Vector3(x, y0 + 82, z), 0.14);
  truss.mesh(b, solid(b, 0x2c3a3c, 0.5, 0.5));
  yield 'pylon';
  const gold = letterFace(b, { color: 0xe2b23c, glow: 0xffb52e, night: 0.86, day: 0.18, bulbs: 0.55 });
  const bronze = glowing(b, 0x8a6420, 0x6b4310, 0.5);
  const big = led(b, {
    w: 19.6, h: 14, px: 22, hold: 7,
    pages: [
      show({ bg: ['#0a2c5e', '#04101f'], head: ['MGM GRAND'], sub: 'LAS VEGAS', color: '#ffd66a', font: SERIF, move: 'rays', change: 'wipe' }),
      show({ bg: ['#7a2410', '#1a0508'], art: 'acrobat', ink: '#ffc27a', head: ['K\u00c0'], sub: 'CIRQUE DU SOLEIL', color: '#ffdf9a', font: SERIF, move: 'sparkle', change: 'blocks' }),
      show({ bg: ['#0b4a86', '#0a1030'], art: 'dancers', ink: '#ffffff', head: ['JABBAWOCKEEZ'], sub: 'LIVE AT MGM GRAND', move: 'flow', change: 'push' }),
      show({ bg: ['#5a0d18', '#120308'], art: 'singer', ink: '#ff9a6a', head: ['GRAND', 'GARDEN', 'ARENA'], sub: 'FIGHTS AND CONCERTS', move: 'rays', change: 'doors' }),
    ],
  });
  for (const [off, ry] of [[2.75, 0], [-2.75, Math.PI]] as const) {
    board(b, 7.6, 7.6, x, y0 + 71, z + off, ry, 12, badge, 0.88);
    // the three gold letters are as thick as a man is tall, and stand past the slab on both sides
    hang(b, placed(solidWords('MGM', "900 #px 'Arial Black', Arial, sans-serif", 25, 10.6, 1.8, 0.02), x, y0 + 60.4, z + off * 0.96, ry), gold, bronze);
    big.face(x, y0 + 38, z + off, ry);
    board(b, 19.6, 4.2, x, y0 + 27.6, z + off, ry, 12, (c, w, h) => {
      c.fillStyle = '#082c2b';
      c.fillRect(0, 0, w, h);
      words(c, 'THE CITY OF ENTERTAINMENT', w / 2, h / 2, w * 0.94, h * 0.6, '900 #px Arial, sans-serif', GOLD);
    }, 0.88);
    yield 'pylon signs';
  }
}

/** The arena behind, the Signature towers beyond it, and the Mansion's low villas. */
function* behind(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const arena = MGM_OSM['way/27897908'];
  const cream = new Skin({ ...CREAM, lit: 0.05, pattern: 'piers' });
  cream.prism(arena, y0, y0 + 24, warm(0.6, 24, y0), y0);
  cream.piers(arena, y0, y0 + 24, 12, 0.8, 2, warm(0.8, 27, y0));
  cream.mesh(b);
  roof(b, arena, y0 + 24, solid(b, 0x8f8a80, 0.9));
  footprintColliders(b, arena, y0, y0 + 24, 3);
  const a = box(arena);
  for (const [px, pz, ry] of [[a.cx, a.z1 + 1, 0], [a.x0 - 1, a.cz, -Math.PI / 2]] as const)
    board(b, 56, 6, px, y0 + 19, pz, ry, 8, (c, w, h) => {
      c.fillStyle = '#0c4a48';
      c.fillRect(0, 0, w, h);
      words(c, 'MGM GRAND GARDEN ARENA', w / 2, h / 2, w * 0.95, h * 0.62, '900 #px Arial, sans-serif', GOLD);
    }, 0.88);
  yield 'arena';
  const pale = new Skin(PALE);
  const crown = solid(b, 0xbdb8ac, 0.6, 0.2);
  for (const id of ['way/95223224', 'way/95223232', 'way/95223231']) {
    const p = MGM_OSM[id];
    pale.prism(p, y0, y0 + SIGNATURE_H - 6, warm(0.22, 60, y0), y0);
    pale.piers(p, y0, y0 + SIGNATURE_H - 6, 9, 0.6, 1.1, warm(0.3, 80, y0));
    pale.prism(p, y0 + SIGNATURE_H - 6, y0 + SIGNATURE_H, () => [1.3, 1.0, 0.6], y0);
    roof(b, p, y0 + SIGNATURE_H, crown);
    footprintColliders(b, p, y0, y0 + SIGNATURE_H, 3);
    yield 'signature';
  }
  pale.mesh(b);
  const villas = new Skin(TUSCAN);
  const mansion = MGM_OSM['relation/6022477'];
  if (mansion) {
    villas.prism(mansion, y0, y0 + 10, warm(0.35, 10, y0), y0);
    villas.mesh(b);
    roof(b, mansion, y0 + 10, solid(b, 0x9c5a3c, 0.85));
    footprintColliders(b, mansion, y0, y0 + 10, 4);
  }
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(60, 1470); // the block stands level, like the real one
  b.zone('MGM Grand', 0, 500, 1180, 1530);
  b.zone('The Signature at MGM Grand', 495, 590, 785, 1020);
  b.building(250, 1360, 470, 330, '#1d7a70', 'MGM Grand');
  b.building(372, 1122, 97, 125, '#d9cfb8', 'MGM Grand Garden Arena');
  for (const z of [980, 898, 822]) b.building(545, z, 60, 60, '#d6d2c8', 'The Signature');
  yield* hotel(b, y0);
  yield* podium(b, y0);
  yield* mgmStreet(b, y0);
  yield* pylon(b, y0);
  yield* behind(b, y0);
  yield* merge(b);
  yield* finishLeds(b);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID]; // already there: the true-size map registers every district file
  await ensureTerrain(BOUNDS); // `?terrain=` only: the ground under the block, before it exists
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: 0, z: 0 },
    version: 1,
    estimate: { vertices: 110000, geometryMB: 4, canvasMB: 12 }, // measured: 34,472 vertices, 1.5 MB, 11.5 MB of painted canvas
    build,
  });
  return [ID];
}
