// The Luxor's attractions level on the true-size map, over the casino and under the galleries, from the hotel's own tour and property map of 2026: the flowered
// carpet, the obelisk with the rams at its foot, the stepped temple of the Blue Man Group's theater with the box office before it, King Tut, Titanic and Bodies
// along the north side, Diablo's bar under its folded metal wings, the Atrium Showroom's marquee in the old town, and the food court with its striped tent.
// Metres from the middle of the pyramid's floor (src/gameplay/luxorAtrium.ts), up from the deck.
import * as THREE from 'three';
import { LUXOR_ATRIUM } from '../gameplay/luxorAtrium.ts';
import { CATALOGS } from '../shopCatalogs';
import type { WorldBuilder } from '../world/builder';
import { stairs } from '../world/buildings';
import { GUEST_SHIRTS, Kit, glowMat, kitSeat, vcMat } from '../world/interiorKit';
import type { PeopleLists } from '../world/interiorKit';
import { mat } from '../world/props';
import { decor, looksUsable } from '../world/usable';
import { boxOfficeCatalog } from '../world/walkinFixtures';
import { SignSheet, pottedPalm } from '../world/walkinKit';
import { canvasTex, fitText } from '../world/themedKit';
import { block, counter, ramSolid } from './insideLuxorLevels.ts';
import { STATUES, stand } from './insideLuxorStatues.ts';

const { x: OX, z: OZ, deck: D, half: HALF } = LUXOR_ATRIUM;
const EDGE = 50;
const STONE = 0xd9c49c;
const STONE_DARK = 0xb39a72;
const GILT = 0xd4a640;
const BLUE = 0x3a6aff;
/** The middle of the food court, and of Diablo's round bar. */
const FOOD = [14, 42] as const;
const DIABLO = [30, -63] as const;

const EGYPT = '"Papyrus", "Trajan Pro", Georgia, serif';
const SANS = 'Arial, sans-serif';
const sheet = new SignSheet([1024, 1280]);
type Ctx = CanvasRenderingContext2D;
const fill = (c: Ctx, w: number, h: number, stops: readonly string[]): void => {
  const g = c.createLinearGradient(0, 0, 0, h);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
};
const poly = (c: Ctx, color: string, pts: readonly number[]): void => {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.fill();
};
/** An upright lit poster: a coloured ground, a name and a line. */
const poster = (stops: readonly string[], name: string, line: string, art: (c: Ctx, w: number, h: number) => void): [number, number, number, number] =>
  sheet.add(150, 220, (c, w, h) => {
    fill(c, w, h, stops);
    art(c, w, h);
    c.fillStyle = '#ffffff';
    fitText(c, name, w / 2, h * 0.78, 30, w * 0.88, SANS, 'bold');
    fitText(c, line, w / 2, h * 0.9, 13, w * 0.88, SANS, 'normal');
  });
const PIC = {
  // the ship's bow over the sea at sunset
  titanic: sheet.add(512, 380, (c, w, h) => {
    fill(c, w, h, ['#0d2a4a', '#2f5f8a', '#e9a052', '#f4d08a', '#1d3a52', '#0a1826']);
    c.fillStyle = 'rgba(255,238,190,.8)';
    c.beginPath();
    c.arc(w * 0.14, h * 0.55, 26, 0, 7);
    c.fill();
    poly(c, '#e8e2d2', [250, 118, 500, 96, 512, 190, 250, 190]);
    for (const x of [300, 372, 444]) {
      poly(c, '#c98a3a', [x, 26, x + 44, 20, x + 50, 112, x + 4, 116]);
      poly(c, '#14110e', [x, 26, x + 44, 20, x + 45, 38, x + 1, 44]);
    }
    c.fillStyle = '#ffd98a';
    for (let i = 0; i < 26; i++) for (const y of [128, 150, 170]) c.fillRect(262 + i * 9.6, y - i * 0.5, 4, 5);
    poly(c, '#15181d', [150, 150, 512, 176, 512, 340, 236, 340, 196, 260]);
    poly(c, '#0a0c10', [150, 150, 236, 340, 214, 340, 172, 240]);
    poly(c, '#7a1c18', [222, 306, 512, 306, 512, 340, 236, 340]);
    poly(c, '#d8d2c2', [150, 150, 512, 176, 512, 182, 152, 157]);
    c.fillStyle = '#ffe2a0';
    for (let i = 0; i < 20; i++) c.fillRect(232 + i * 14, 214 + i * 0.6, 4, 4);
    c.strokeStyle = 'rgba(230,240,250,.55)';
    c.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(i * 14, 344 + i * 4);
      c.quadraticCurveTo(150 + i * 14, 326 + i * 5, w, 346 + i * 4);
      c.stroke();
    }
    c.fillStyle = '#f2f6fb';
    fitText(c, 'TITANIC', 128, 60, 54, 230, 'Georgia, serif', 'bold');
    fitText(c, 'THE ARTIFACT EXHIBITION', 128, 96, 16, 230, 'Georgia, serif', 'normal');
  }),
  bodies: sheet.add(252, 380, (c, w, h) => {
    fill(c, w, h, ['#02060e', '#0a2a4a', '#02060e']);
    c.strokeStyle = '#5ac8ff';
    c.lineCap = 'round';
    const line = (lw: number, pts: readonly number[]): void => {
      c.lineWidth = lw;
      c.beginPath();
      for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.stroke();
    };
    c.lineWidth = 5;
    c.beginPath();
    c.arc(126, 58, 24, 0, 7);
    c.stroke();
    line(9, [126, 84, 126, 190]);
    for (let i = 0; i < 6; i++) line(4, [126 - 34 + i * 2, 118 + i * 11, 126, 112 + i * 11, 126 + 34 - i * 2, 118 + i * 11]);
    line(7, [126, 104, 84, 116, 66, 172, 48, 220]);
    line(7, [126, 104, 168, 116, 190, 164, 214, 200]);
    line(9, [126, 190, 100, 200, 94, 262, 88, 330]);
    line(9, [126, 190, 152, 200, 162, 262, 172, 330]);
    for (const [x, y] of [[84, 116], [168, 116], [66, 172], [190, 164], [94, 262], [162, 262]]) {
      c.fillStyle = '#e8fbff';
      c.beginPath();
      c.arc(x, y, 6, 0, 7);
      c.fill();
    }
  }),
  tut: sheet.add(252, 380, (c, w, h) => {
    fill(c, w, h, ['#2a0c08', '#6a1c10', '#2a0c08']);
    for (let i = 0; i < 18; i++) poly(c, i % 2 ? '#1f3f86' : '#e0b040', [126 - 50 - i * 3.4, 74 + i * 12, 126 + 50 + i * 3.4, 74 + i * 12, 126 + 53 + i * 3.4, 86 + i * 12, 126 - 53 - i * 3.4, 86 + i * 12]);
    c.fillStyle = '#e0b040';
    c.beginPath();
    c.ellipse(126, 86, 52, 36, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = '#f0c860';
    c.beginPath();
    c.ellipse(126, 140, 42, 58, 0, 0, 7);
    c.fill();
    c.fillStyle = '#141a3a';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(126 + s * 18, 130, 10, 5, 0, 0, 7);
      c.fill();
      c.fillRect(126 + s * 18 - 12, 116, 24, 3);
    }
    c.fillRect(123, 140, 6, 16);
    c.fillRect(114, 170, 24, 4);
    poly(c, '#1f3f86', [118, 196, 134, 196, 131, 256, 121, 256]);
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = i % 2 ? '#1f3f86' : '#e0b040';
      c.lineWidth = 10;
      c.beginPath();
      c.arc(126, 236, 70 + i * 11, 0.5, Math.PI - 0.5);
      c.stroke();
    }
  }),
  // the marquee's lit band, all the way round
  marquee: sheet.add(1020, 118, (c, w, h) => {
    c.fillStyle = '#08080c';
    c.fillRect(0, 0, w, h);
    const parts: [number, string, string, string, string][] = [[0, '#3a0a3a', '#f0c8f8', 'FANTASY', 'TONIGHT IN THE ATRIUM SHOWROOM'], [340, '#0c1a4a', '#dfe8ff', 'ENTERTAINMENT, AMPLIFIED', 'TICKETS AT THE BOX OFFICE'], [680, '#5a1a08', '#ffd9a0', 'CARROT TOP', 'COMEDY, PROPS INCLUDED']];
    for (const [x, bg, fg, a, z] of parts) {
      c.fillStyle = bg;
      c.fillRect(x + 6, 8, 328, h - 16);
      c.fillStyle = fg;
      fitText(c, a, x + 170, h * 0.42, 44, 300, SANS, 'bold');
      fitText(c, z, x + 170, h * 0.76, 15, 300, SANS, 'normal');
    }
  }),
};
const POSTERS = [
  poster(['#04101e', '#1d4a6e', '#04101e'], 'TITANIC', 'THE ARTIFACT EXHIBITION', (c, w) => poly(c, '#0a0c10', [20, 60, w - 10, 70, w - 10, 150, 60, 150])),
  poster(['#02060e', '#0a3a5a', '#02060e'], 'BODIES', 'THE EXHIBITION', (c, w) => {
    c.strokeStyle = '#5ac8ff';
    c.lineWidth = 6;
    for (const r of [18, 34, 50]) {
      c.beginPath();
      c.arc(w / 2, 84, r, 0, 7);
      c.stroke();
    }
  }),
  poster(['#0a1240', '#1f4ad0', '#0a1240'], 'BLUE MAN GROUP', 'IN THE THEATER', (c) => {
    c.fillStyle = '#2f7af0';
    for (const x of [38, 75, 112]) {
      c.beginPath();
      c.ellipse(x, 84, 17, 24, 0, 0, 7);
      c.fill();
    }
  }),
  poster(['#5a1a08', '#e0641a', '#5a1a08'], 'CARROT TOP', 'ATRIUM SHOWROOM', (c, w) => poly(c, '#ffb03a', [w / 2, 140, 48, 56, 70, 66, 75, 36, 84, 64, 104, 54])),
  poster(['#2a0c08', '#7a2410', '#2a0c08'], 'KING TUT', 'DISCOVERING THE TOMB', (c, w) => poly(c, '#e0b040', [w / 2 - 30, 40, w / 2 + 30, 40, w / 2 + 48, 140, w / 2 - 48, 140])),
];
const SIGN = {
  box: sheet.text(508, 78, 'BOX OFFICE', '#ffffff', '#5a2410', SANS),
  showroom: sheet.text(508, 78, 'ATRIUM SHOWROOM', '#dff6f4', '#0a1012', '"Copperplate", Georgia, serif'),
  titanic: sheet.text(508, 88, 'TITANIC', '#e8f2ff', '#04060c', 'Georgia, serif', 'THE ARTIFACT EXHIBITION'),
  bodies: sheet.text(508, 88, 'BODIES', '#bfeaff', '#02060e', SANS, 'THE EXHIBITION'),
  tut: sheet.text(508, 88, 'DISCOVERING KING TUT’S TOMB', '#ffd98a', '#2a0c08', EGYPT),
  food: sheet.text(508, 88, 'FOOD COURT', '#ffffff', '#12202a', SANS),
  shut: sheet.text(336, 84, 'DOORS CLOSED', '#ffd98a', '#241608', EGYPT, 'TICKETS AT THE BOX OFFICE'),
  diablo: sheet.text(336, 84, 'DIABLO’S CANTINA', '#ff7a4a', '#1a0606', 'Georgia, serif'),
  blue: sheet.text(336, 84, 'BLUE MAN GROUP', '#ffffff', '#1a3ac0', SANS, 'THEATER'),
  cafe: sheet.text(336, 64, 'THE PYRAMID CAFÉ', '#ffffff', '#7a3a14', EGYPT),
  cantina: sheet.text(336, 64, 'HUSSONG’S CANTINA', '#ffffff', '#14603a', 'Georgia, serif'),
  johnny: sheet.text(336, 64, 'JOHNNY ROCKETS', '#ffffff', '#c8141e', SANS, 'THE ORIGINAL HAMBURGER'),
  nathans: sheet.text(336, 64, 'NATHAN’S FAMOUS', '#1a6a2a', '#ffe14a', 'Georgia, serif', 'FRANKFURTERS SINCE 1916'),
  bonanno: sheet.text(336, 64, 'BONANNO’S', '#ffffff', '#14502a', 'Georgia, serif', 'NEW YORK PIZZERIA'),
  subs: sheet.text(336, 64, 'L.A. SUBS', '#ffffff', '#1a4aa8', SANS),
};

CATALOGS['lux-diablos'] ??= {
  title: 'Diablo’s Cantina',
  sub: 'Margaritas and tacos under the metal wings',
  greeting: 'Salt on the rim or salt on the paw?',
  bye: 'Go with the devil, he tips well',
  items: [
    { id: 'lux-di-marg', cat: 'Drinks', name: 'Diablo Margarita', desc: 'Red salt. 🍹 for 2 min.', price: 15, fx: { buzz: 120 } },
    { id: 'lux-di-cerveza', cat: 'Drinks', name: 'Cold Cerveza', desc: 'A lime in the neck. 🍹 for 90 s.', price: 9, fx: { buzz: 90 } },
    { id: 'lux-di-taco', cat: 'Food', name: 'Fish Taco', desc: 'Mostly fish, once he is done with it. Tips ×1.3 for 2 min.', price: 12, fx: { tip: 1.3, secs: 120, icon: '🌮' } },
  ],
};

/** The carpet: great flowers of circles in orange, gold, blue and teal on dark red, as in the hotel's own pictures. */
function carpet(): THREE.MeshStandardMaterial {
  const map = canvasTex(512, 512, (c) => {
    c.fillStyle = '#2e0b11';
    c.fillRect(0, 0, 512, 512);
    const flower = (x: number, y: number, r: number, n: number, line: string, ground: string | null, lw: number): void => {
      for (const ax of [-512, 0, 512]) for (const ay of [-512, 0, 512]) {
        const [u, v] = [x + ax, y + ay];
        if (u < -r || u > 512 + r || v < -r || v > 512 + r) continue;
        if (ground) {
          c.fillStyle = ground;
          c.beginPath();
          c.arc(u, v, r, 0, 7);
          c.fill();
        }
        c.strokeStyle = line;
        c.lineWidth = lw;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          c.beginPath();
          c.arc(u + (Math.cos(a) * r) / 2, v + (Math.sin(a) * r) / 2, r / 2, 0, 7);
          c.stroke();
        }
      }
    };
    flower(128, 120, 122, 16, '#a8621f', '#5a1420', 2.4);
    flower(384, 376, 122, 16, '#a8621f', '#4a1028', 2.4);
    flower(384, 118, 104, 12, '#37767e', '#28264a', 2.6);
    flower(126, 380, 104, 12, '#456a9e', '#4a1222', 2.6);
    flower(256, 248, 78, 14, '#d8a23a', '#5e1416', 2.2);
    flower(0, 250, 70, 10, '#b84c20', '#1c3a5a', 2.4);
    flower(256, 500, 74, 10, '#d8a23a', '#681618', 2.2);
    flower(500, 500, 52, 8, '#2f7e8a', '#3a1030', 2.4);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
}

/** A lit face of the sheet bent round a half drum of radius `r` that faces +x. */
function drum(k: Kit, px: readonly [number, number, number, number], x: number, y: number, z: number, r: number, h: number): void {
  const g = new THREE.CylinderGeometry(r, r, h, 28, 1, true, 0, Math.PI);
  const uv = g.getAttribute('uv');
  const [w, t] = sheet.size;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (px[0] + uv.getX(i) * px[2]) / w, 1 - (px[1] + (1 - uv.getY(i)) * px[3]) / t);
  k.add(g, sheet.glow(), 0xffffff, x, y, z);
}

/** Closed doors that say so: a frame, two leaves with their bars across and a notice, facing `rot`. */
function shutDoors(k: Kit, x: number, y: number, z: number, rot: number, leaf = 0x8a5a2a): void {
  k.at(x, y, z, rot, () => {
    k.box(vcMat(0.8), STONE_DARK, 0, 1.42, 0.06, 2.7, 2.84, 0.12);
    for (const u of [-1, 1]) {
      k.box(vcMat(0.45, 0.6), leaf, u * 0.59, 1.3, 0.14, 1.14, 2.6, 0.1);
      for (const h of [0.62, 1.95]) k.box(vcMat(0.55, 0.5), new THREE.Color(leaf).multiplyScalar(0.7).getHex(), u * 0.59, h, 0.2, 0.84, 0.95, 0.03);
      k.cyl(vcMat(0.25, 0.9), GILT, u * 0.16, 1.25, 0.26, 0.025, 0.025, 0.7, 8);
    }
    k.box(vcMat(0.25, 0.9), GILT, 0, 1.25, 0.3, 1.1, 0.09, 0.05);
    sheet.quad(k, SIGN.shut, 0, 1.78, 0.32, 1.9, 0.475);
  });
}

/** A rope's post, and two metres of rope from one to the next along +x. */
const post = (k: Kit): void => {
  k.cyl(vcMat(0.3, 0.85), 0xc4c8d0, 0, 0.02, 0, 0.17, 0.19, 0.04, 16);
  k.cyl(vcMat(0.3, 0.85), 0xc4c8d0, 0, 0.5, 0, 0.03, 0.03, 0.94, 8);
  k.add(new THREE.SphereGeometry(0.055, 8, 6), vcMat(0.3, 0.85), 0xc4c8d0, 0, 0.99, 0);
};
const rope = (k: Kit): void => {
  const pts = Array.from({ length: 9 }, (_v, i) => new THREE.Vector3(i / 4, 0.88 - Math.sin((i / 8) * Math.PI) * 0.22, 0));
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.028, 6), vcMat(0.8), 0x5a4a5e);
};
/** One of the black screens that stand about the carpet, a poster on either side. */
const screen = (front: number, back: number) => (k: Kit): void => {
  k.box(vcMat(0.4), 0x0a0a0e, 0, 1.28, 0, 1.1, 2.4, 0.55);
  k.box(vcMat(0.3, 0.7), 0x3a3a44, 0, 0.05, 0, 1.3, 0.1, 0.8);
  k.box(glowMat(), 0x6a7aff, 0, 0.12, 0, 1.12, 0.03, 0.6);
  sheet.quad(k, POSTERS[front], 0, 1.42, 0.285, 0.98, 1.437);
  sheet.quad(k, POSTERS[back], 0, 1.42, -0.285, 0.98, 1.437, Math.PI);
};

/** The attractions level, drawn into `k`; what stands about in number goes to `g` as copies of one model. */
export function drawDeck(b: WorldBuilder, k: Kit, ppl: PeopleLists, g: THREE.Group): void {
  const plane = new THREE.PlaneGeometry(EDGE + HALF, HALF * 2).rotateX(-Math.PI / 2);
  const uv = plane.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (EDGE + HALF)) / 5.4, (uv.getY(i) * HALF * 2) / 5.4);
  k.add(plane, carpet(), 0xffffff, OX + (EDGE - HALF) / 2, D + 0.02, OZ);
  // the walls under the lowest gallery
  for (const [x, z, r, w] of [[-HALF, 0, Math.PI / 2, HALF * 2], [(EDGE - HALF) / 2, -HALF, 0, EDGE + HALF], [(EDGE - HALF) / 2, HALF, Math.PI, EDGE + HALF]]) k.quad(vcMat(0.9), 0x6a5638, OX + x, D + 1.3, OZ + z, w, 2.6, r);

  /** Lines of rope: from (x, z), `n` lengths of two metres along `rot`. */
  const posts: [number, number, number, number][] = [];
  const ropes: [number, number, number, number][] = [];
  const line = (x: number, z: number, n: number, rot: number, y = 0): void => {
    const [dx, dz] = [Math.round(Math.cos(rot)) * 2, -Math.round(Math.sin(rot)) * 2];
    for (let i = 0; i <= n; i++) {
      posts.push([OX + x + dx * i, D + y, OZ + z + dz * i, 0]);
      if (i < n) ropes.push([OX + x + dx * i, D + y, OZ + z + dz * i, rot]);
    }
    const [ex, ez] = [x + dx * n, z + dz * n];
    block(b, Math.min(x, ex) - 0.06, Math.max(x, ex) + 0.06, Math.min(z, ez) - 0.06, Math.max(z, ez) + 0.06, D + y, D + y + 1);
  };

  k.at(OX, D, OZ, 0, () => {
    obelisk(k);
    templeFront(k);
    exhibitions(b, k);
    oldTown(b, k);
    foodCourt(k);
  });
  // the obelisk: a step he can stand on, its base, and the stone itself
  block(b, 4.3, 11.7, -3.7, 3.7, D, D + 0.4, false);
  block(b, 5, 11, -3, 3, D, D + 1.24, false);
  block(b, 6.1, 9.9, -1.9, 1.9, D, D + 20);
  diablos(b, k, ppl);
  for (const x of [-46, -27, -7]) line(x - 4, -55, 4, 0);
  line(-57.1, -6, 6, -Math.PI / 2, 9.6);
  // the queue before each box office
  for (const s of [-1, 1]) for (const u of [-3, -1, 1, 3]) line(-33, s * 14 + u, 2, 0);

  // ---- palms in round beds, benches between them, and the rams at the obelisk's foot
  for (const [x, z] of [[4, -34], [18, -34], [-10, -34], [-22, 36], [40, 15], [40, -15], [40, -36], [36, 58]] as const) {
    k.at(OX + x, D, OZ + z, 0, () => {
      k.cyl(vcMat(0.85), STONE_DARK, 0, 0.3, 0, 2, 2.1, 0.6, 20);
      k.cyl(vcMat(0.85), STONE, 0, 0.58, 0, 2.12, 2.12, 0.08, 20);
      k.cyl(vcMat(0.95), 0x2c4a24, 0, 0.63, 0, 1.8, 1.9, 0.08, 18);
      for (let i = 0; i < 7; i++) k.add(new THREE.SphereGeometry(0.42, 7, 5), vcMat(0.95), i % 2 ? 0x3a6a30 : 0x2f5a2a, Math.cos(i * 0.9) * 1.25, 0.8, Math.sin(i * 0.9) * 1.25);
      pottedPalm(k, 0, 0, 5 + ((x + 40) % 3) * 0.6, STONE_DARK);
    });
    block(b, x - 1.9, x + 1.9, z - 1.9, z + 1.9, D, D + 0.85);
  }
  for (const [x, z, rot] of [[-3, -34, 0], [11, -34, 0], [-50.6, 31.5, Math.PI / 2], [-50.6, 53, Math.PI / 2]] as const) {
    k.at(OX + x, D, OZ + z, rot, () => {
      k.box(vcMat(0.8), STONE, 0, 0.42, 0, 3, 0.12, 0.84);
      for (const u of [-1.2, 1.2]) k.box(vcMat(0.8), STONE_DARK, u, 0.18, 0, 0.36, 0.36, 0.7);
    });
    const [w, d] = rot ? [0.42, 1.5] : [1.5, 0.42];
    block(b, x - w, x + w, z - d, z + d, D, D + 0.48, false);
    for (const u of [-0.8, 0.8]) b.seat({ kind: 'bench', x: OX + x + (rot ? 0 : u), y: D, z: OZ + z + (rot ? u : 0), h: 0.48, yaw: rot, furniture: true, reach: 1.7 });
  }
  const rams: [number, number, number, number][] = [];
  for (const s of [-1, 1]) {
    rams.push([OX + 62.5, 0, OZ + s * 6.5, Math.PI / 2]);
    for (const x of [17, 24]) {
      rams.push([OX + x, D, OZ + s * 5.5, s > 0 ? Math.PI : 0]);
      ramSolid(b, x, s * 5.5, 0, D);
    }
  }
  stand(g, STATUES.ram, rams);
  stand(g, STATUES.pharaoh, [-1, 1].map((s) => [OX + 55.4, 0, OZ + s * 10.6, Math.PI / 2, 8.6 / 9] as const));
  stand(g, post, posts);
  stand(g, rope, ropes);
  const screens = [[36, 24, 1.9], [36, -24, 1.2], [-6, 20, 0.3], [-14, -14, 2.7], [-16.6, -46, 0.2], [9, -44, -0.3], [-40, 32, 1.2], [45, 6, -1.8]] as const;
  for (const [n, [f, r]] of [[0, [0, 2]], [1, [3, 1]]] as const) stand(g, screen(f, r), screens.filter((_s, i) => i % 2 === n).map(([x, z, rot]) => [OX + x, D, OZ + z, rot] as const));
  for (const [x, z] of screens) block(b, x - 0.55, x + 0.55, z - 0.55, z + 0.55, D, D + 2.5);

  tables(b, k, ppl);
  stalls(b, k, ppl);
  sheet.quad(k, SIGN.food, OX + EDGE - 0.3, D + 0.55, OZ + 30, 4, 0.7, -Math.PI / 2);
  crowd(ppl);
}

function obelisk(k: Kit): void {
  const stone = vcMat(0.85);
  k.box(stone, STONE_DARK, 8, 0.2, 0, 7.4, 0.4, 7.4);
  k.box(stone, STONE_DARK, 8, 0.75, 0, 6, 0.9, 6);
  k.box(glowMat(), 0xffe2b0, 8, 1.24, 0, 6.1, 0.06, 6.1);
  k.box(stone, STONE, 8, 1.34, 0, 5.2, 0.16, 5.2);
  k.add(new THREE.CylinderGeometry(1.35 * Math.SQRT2, 1.9 * Math.SQRT2, 19, 4, 1).rotateY(Math.PI / 4), stone, STONE, 8, 10.7, 0);
  k.add(new THREE.ConeGeometry(1.35 * Math.SQRT2, 2.6, 4).rotateY(Math.PI / 4), vcMat(0.35, 0.7), GILT, 8, 21.5, 0);
  for (const r of [0, 1, 2, 3]) for (let i = 0; i < 9; i++) {
    k.at(8, 3 + i * 1.8, 0, (r * Math.PI) / 2, () => {
      const out = 1.9 - (1.8 + i * 1.8) * 0.029 + 0.02;
      k.box(vcMat(0.8), STONE_DARK, 0, 0, out, 1.9 - i * 0.05, 0.08, 0.05, 0, -0.03);
      // three signs to a row: a bird, water, an eye, a reed
      for (const u of [-1, 0, 1]) {
        const x = u * 0.55;
        const what = (i * 3 + u + r + 4) % 4;
        const bit = (dx: number, dy: number, w: number, h: number): void => k.box(vcMat(0.8), 0x8a7048, x + dx, 0.85 + dy, out - 0.03, w, h, 0.05, 0, -0.03);
        if (what === 0) { bit(0, 0.1, 0.3, 0.16); bit(0.13, 0.28, 0.1, 0.24); bit(-0.02, -0.14, 0.05, 0.3); bit(-0.2, 0, 0.16, 0.07); }
        else if (what === 1) for (const dy of [-0.2, 0, 0.2]) { bit(-0.1, dy, 0.18, 0.05); bit(0.1, dy + 0.05, 0.18, 0.05); }
        else if (what === 2) { bit(0, 0.12, 0.4, 0.05); bit(0, -0.06, 0.4, 0.05); bit(0, 0.03, 0.12, 0.14); bit(0.08, -0.2, 0.05, 0.24); }
        else { bit(-0.1, 0, 0.07, 0.62); bit(0.06, 0.1, 0.12, 0.42); bit(0.06, -0.24, 0.06, 0.16); }
      }
    });
  }
}

/** The stepped temple over the theater: four stages, blue light under every edge, a stair up the middle, and the closed shrine on top. */
function templeFront(k: Kit): void {
  for (let i = 0; i < 4; i++) {
    const [x0, x1, hz, y] = [-69 + i * 1.5, -40 - i * 5, 25 - i * 4.5, i * 2.4];
    k.box(vcMat(0.88), i % 2 ? 0x9a8a72 : 0x8a7a64, (x0 + x1) / 2, y + 1.2, 0, x1 - x0, 2.4, hz * 2);
    k.box(vcMat(0.85), 0xb8a888, (x0 + x1) / 2, y + 2.28, 0, x1 - x0 + 0.5, 0.26, hz * 2 + 0.5);
    k.box(glowMat(), BLUE, (x0 + x1) / 2, y + 2.1, 0, x1 - x0 + 0.34, 0.07, hz * 2 + 0.34);
    for (let z = -hz + 2; z < hz - 1; z += 4.2) if (Math.abs(z) > 4.4) k.box(glowMat(), 0x8fb0ff, x1 + 0.05, y + 0.7, z, 0.06, 0.8, 0.5);
  }
  k.box(vcMat(0.88), 0xa89878, -61.5, 9.6 + 1.9, 0, 7, 3.8, 13);
  k.box(vcMat(0.85), 0xc8b898, -61.5, 9.6 + 3.9, 0, 7.8, 0.4, 13.8);
  k.box(glowMat(), BLUE, -61.5, 9.6 + 3.62, 0, 7.5, 0.08, 13.5);
  for (const z of [-4.2, 0, 4.2]) shutDoors(k, -58, 9.6, z, Math.PI / 2);
  decor('door', OX - 56.4, OZ, 'the closed doors on top of the theater: a notice on each and a rope before them; the shows sell their tickets at the box office');
  // the theater's name in a burst of paint, south of the stair, and its posters north of it
  k.at(-39.86, 1.32, 21.9, Math.PI / 2, () => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      k.box(glowMat(), [0xe03a2a, 0xf0a01a, 0x2f7af0, 0x3ac8a0][i % 4], Math.cos(a) * 1.55, 0.1 + Math.sin(a) * 0.55, 0.02, 1.2, 0.14, 0.03, 0, 0, a);
    }
    sheet.quad(k, SIGN.blue, 0, 0.1, 0.06, 3.4, 0.85);
  });
  [2, 0, 3].forEach((p, i) => sheet.quad(k, POSTERS[p], -39.8, 1.16, -20.4 - i * 1.7, 1.3, 1.9, Math.PI / 2));
}

/** King Tut, Titanic and Bodies, side by side along the north wall: their fronts are lit, their doors shut and roped. */
function exhibitions(b: WorldBuilder, k: Kit): void {
  const [z, h] = [-58, 7.4];
  const front = (x: number, w: number, color: number, light: number, sign: [number, number, number, number]): void => {
    k.box(vcMat(0.6), color, x, h / 2, z - 7.5, w, h, 15);
    k.box(glowMat(), light, x, h - 0.5, z + 0.04, w - 0.6, 0.07, 0.06);
    k.box(glowMat(), light, x, 0.12, z + 0.04, w - 0.6, 0.05, 0.06);
    sheet.quad(k, sign, x, 4.6, z + 0.1, 9, 1.56);
    shutDoors(k, x, 0, z, 0, 0x26262e);
    block(b, x - w / 2, x + w / 2, -73, z, D, D + h);
    decor('door', OX + x, OZ + z + 1.6, 'the closed doors of an exhibition: a notice on the leaves and a rope before them; tickets are sold at the box office');
  };
  front(-46, 17, 0x3a120c, 0xffb04a, SIGN.tut);
  front(-27, 19, 0x08090c, 0x9fc4ff, SIGN.titanic);
  front(-7, 17, 0x060a12, 0x4ab8ff, SIGN.bodies);
  // the tomb's gate: two leaning pylons with bands of gold
  for (const s of [-1, 1]) {
    k.add(new THREE.CylinderGeometry(1.5, 1.95, h + 1, 4, 1).rotateY(Math.PI / 4), vcMat(0.85), STONE, -46 + s * 6.6, (h + 1) / 2, z - 0.4);
    for (let i = 0; i < 5; i++) k.box(vcMat(0.4, 0.6), i % 2 ? 0x2a4a9a : GILT, -46 + s * 6.6, 1.2 + i * 1.4, z + 0.86 - i * 0.075, 2.3 - i * 0.12, 0.16, 0.08);
    sheet.quad(k, PIC.tut, -46 + s * 3.6, 2.05, z + 0.08, 2.3, 3.47);
  }
  // the ship's bow, leaning out over the way in
  k.at(-27, 11.1, z + 0.6, 0, () => {
    k.box(vcMat(0.6), 0x08090c, 0, -0.03, -0.16, 14.6, 10.9, 0.24, 0, 0.22, 0.05);
    const pic = new THREE.PlaneGeometry(14.2, 10.54);
    const [r, uv, [w, t]] = [PIC.titanic, pic.getAttribute('uv'), sheet.size];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * r[2]) / w, 1 - (r[1] + (1 - uv.getY(i)) * r[3]) / t);
    k.add(pic, sheet.glow(), 0xd8d8d8, 0, 0, 0, 0, 0.22, 0.05);
    for (const s of [-1, 1]) k.box(vcMat(0.4, 0.6), 0x3a3a44, s * 5, -2.5, -1.7, 0.18, 6, 0.18, 0, -0.35);
  });
  for (const s of [-1, 1]) sheet.quad(k, PIC.bodies, -7 + s * 5.2, 2.05, z + 0.08, 2.6, 3.92);
  for (const s of [-1, 1]) sheet.quad(k, POSTERS[0], -27 + s * 5.4, 1.9, z + 0.08, 2, 2.93);
}

/** The old town in the south-west corner, with the showroom's round marquee between two pillars. */
function oldTown(b: WorldBuilder, k: Kit): void {
  const wall = vcMat(0.9);
  /** Lit and dark windows in a face looking to +x. */
  const windows = (x: number, z0: number, z1: number, y0: number, y1: number, lit: number): void => {
    for (let y = y0; y < y1; y += 2.4) for (let z = z0; z < z1 + 0.01; z += 1.9) {
      const dark = (Math.round(z * 3 + y * 2) & 3) === 0;
      k.box(vcMat(0.8), STONE, x + 0.05, y + 0.6, z, 0.14, 1.6, 1.05);
      k.box(dark ? vcMat(0.5) : glowMat(), dark ? 0x201a18 : lit, x + 0.12, y + 0.6, z, 0.06, 1.3, 0.76);
    }
  };
  // the mission house, its tiled roof and its little balcony
  k.box(wall, 0xb8966a, -56.5, 4.6, 31.5, 9, 9.2, 7);
  k.box(vcMat(0.85), 0x8a3a20, -56.3, 9.45, 31.5, 9.8, 0.5, 7.6, 0, 0, -0.08);
  windows(-52, 29.6, 33.6, 4, 8, 0xffd28a);
  k.box(vcMat(0.85), 0x5a3a22, -51.5, 3.6, 31.5, 1, 0.14, 4.4);
  for (let z = 29.5; z < 33.6; z += 0.4) k.box(vcMat(0.6), 0x2a1c12, -51.06, 4, z, 0.04, 0.72, 0.04);
  k.box(vcMat(0.6), 0x2a1c12, -51.06, 4.38, 31.5, 0.07, 0.07, 4.3);
  // the showroom
  k.box(wall, 0xc2a878, -56.2, 6.7, 42, 8.6, 13.4, 14);
  k.box(vcMat(0.85), STONE, -56.2, 13.6, 42, 9.2, 0.5, 14.6);
  for (let z = 35.6; z < 49; z += 1.42) k.box(vcMat(0.85), STONE, -52, 14.2, z, 0.7, 0.8, 0.8);
  windows(-51.9, 36.3, 47.9, 9.8, 12, 0xffe2a8);
  k.box(vcMat(0.5), 0x141218, -51.86, 2, 42, 0.1, 4, 9.6);
  drum(k, PIC.marquee, -52, 5.35, 42, 6, 2.15);
  for (const y of [4.2, 6.5]) k.add(new THREE.CylinderGeometry(6.14, 6.14, 0.18, 28, 1, false, 0, Math.PI), vcMat(0.4, 0.5), 0x2a2018, -52, y, 42);
  for (let i = 0; i <= 30; i++) for (const y of [4.18, 6.52]) {
    const a = (i / 30) * Math.PI;
    k.box(glowMat(), 0xffe6a8, -52 + Math.sin(a) * 6.17, y, 42 + Math.cos(a) * 6.17, 0.11, 0.11, 0.11);
  }
  for (const [u, v] of [[1.6, -3], [1.6, 0], [1.6, 3], [4, -1.8], [4, 1.8]]) k.cyl(glowMat(), 0xffdca0, -52 + u, 4.09, 42 + v, 0.22, 0.22, 0.03, 12);
  // its name stands on the marquee's front edge, between two lit crystals
  k.box(vcMat(0.5), 0x0a1012, -46.9, 7.5, 42, 0.2, 1.5, 7.6);
  sheet.quad(k, SIGN.showroom, -46.78, 7.5, 42, 7.4, 1.136, Math.PI / 2);
  for (const u of [-3, 0, 3]) k.box(vcMat(0.4, 0.6), 0x3a3a44, -48.4, 7.2, 42 + u, 3, 0.08, 0.08, 0, 0, -0.25);
  for (const s of [-1, 1]) k.add(new THREE.OctahedronGeometry(1).scale(0.18, 1.5, 0.85), glowMat(), 0x7ae0d8, -47.3, 7.9, 42 + s * 4.7);
  for (const s of [-1, 1]) {
    k.cyl(vcMat(0.85), 0xa88a5a, -47.9, 2, 42 + s * 3.1, 0.52, 0.6, 4, 16);
    for (const y of [0.3, 3.8]) k.cyl(vcMat(0.85), STONE, -47.9, y, 42 + s * 3.1, 0.7, 0.7, 0.4, 16);
    k.box(vcMat(0.4), 0x101014, -47.32, 1.95, 42 + s * 3.1, 0.12, 1.72, 1.2);
    sheet.quad(k, POSTERS[s > 0 ? 3 : 2], -47.25, 1.95, 42 + s * 3.1, 1.08, 1.58, Math.PI / 2);
    shutDoors(k, -51.82, 0, 42 + s * 1.6, Math.PI / 2, 0x3a2418);
    block(b, -48.5, -47.2, 42 + s * 3.1 - 0.62, 42 + s * 3.1 + 0.62, D, D + 4);
  }
  decor('door', OX - 50.2, OZ + 42, 'the showroom between shows: its doors are shut and say so; tickets are sold at the box office');
  // the stepped tower, a lamp on every ledge
  for (const [i, [w, h]] of ([[8.4, 8], [6.4, 11], [4.4, 14], [2.6, 16.4]] as const).entries()) {
    k.box(wall, i % 2 ? 0xc8a468 : 0xb08c54, -56 - i * 0.1, h / 2, 53.2, 8 - i * 1.4, h, w);
    k.box(vcMat(0.85), STONE, -56 - i * 0.1, h, 53.2, 8.4 - i * 1.4, 0.3, w + 0.4);
    for (const s of [-1, 1]) k.box(glowMat(), 0xffd070, -52 - i * 0.8 + 0.1, h - 0.9, 53.2 + s * (w / 2 - 0.5), 0.2, 0.5, 0.3);
  }
  windows(-51.95, 50.4, 56.2, 3.2, 7, 0xffc070);
  block(b, -61, -52, 28, 57.4, D, D + 9);
}

function foodCourt(k: Kit): void {
  const [cx, cz] = FOOD;
  k.add(new THREE.CircleGeometry(15.5, 40).rotateX(-Math.PI / 2), vcMat(0.6), 0xb8a68c, cx, 0.035, cz);
  k.add(new THREE.RingGeometry(14.6, 15.5, 40).rotateX(-Math.PI / 2), vcMat(0.6), 0x5a4a3a, cx, 0.045, cz);
  k.add(new THREE.RingGeometry(8.6, 9, 40).rotateX(-Math.PI / 2), vcMat(0.6), 0x8a7a64, cx, 0.045, cz);
  // the tent: cream and brown, stripe by stripe, hung from the pole and drawn out to eight arms
  k.cyl(vcMat(0.4, 0.6), GILT, cx, 2.8, cz, 0.1, 0.14, 5.6, 10);
  const cloth = (tentMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x4a3216 }));
  const rings: [number, number][] = [[0.12, 5.5], [1.1, 4.5], [2.4, 3.75], [4.3, 3.2]];
  for (let i = 0; i < 16; i++) {
    const [a, c] = [(i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2];
    const pos: number[] = [];
    const idx: number[] = [];
    rings.forEach(([r, y], j) => {
      const out = (w: number, arm: boolean): number[] => [Math.sin(w) * (j === 3 && !arm ? r * 0.93 : r), j === 3 && arm ? y + 0.25 : y, Math.cos(w) * (j === 3 && !arm ? r * 0.93 : r)];
      pos.push(...out(a, i % 2 === 0), ...out(c, i % 2 === 1));
      if (j) idx.push(j * 2 - 2, j * 2, j * 2 - 1, j * 2 - 1, j * 2, j * 2 + 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    k.add(g, cloth, i % 2 ? 0xe8d8b0 : 0x8a6a34, cx, 0, cz);
    if (i % 2 === 0) k.add(new THREE.CylinderGeometry(0.03, 0.03, 4.5, 6).rotateX(Math.PI / 2), vcMat(0.4, 0.6), 0xc8a050, cx + Math.sin(a) * 2.2, 3.75, cz + Math.cos(a) * 2.2, a, 0.16);
  }
  // a round bed of green under it
  k.cyl(vcMat(0.5), 0xe4dccb, cx, 0.45, cz, 1.7, 1.7, 0.9, 24);
  k.cyl(vcMat(0.4), 0x5a4030, cx, 0.92, cz, 1.8, 1.8, 0.07, 24);
  for (let i = 0; i < 9; i++) k.add(new THREE.SphereGeometry(0.42, 7, 5), vcMat(0.95), i % 2 ? 0x3a6a30 : 0x2f5a2a, cx + Math.cos(i * 0.7) * 1.15, 1.05, cz + Math.sin(i * 0.7) * 1.15);
  // the arch at its edge, with what there is to eat
  for (let i = 0; i < 12; i++) {
    const [u0, u1] = [-1 + i / 6, -1 + (i + 1) / 6];
    const y = (u: number): number => 5.1 + (1 - u * u) * 0.9;
    const slope = Math.atan2(y(u1) - y(u0), 7.4 / 6);
    for (const [dy, t] of [[0, 0.12], [0.95, 0.12]]) k.box(vcMat(0.3, 0.8), 0xb8bcc4, cx + ((u0 + u1) / 2) * 7.4, (y(u0) + y(u1)) / 2 + dy, cz - 16.4, 1.29, t, 0.35, 0, 0, slope);
    k.box(vcMat(0.3, 0.8), 0x7a7e88, cx + u0 * 7.4, y(u0) + 0.48, cz - 16.4, 0.07, 0.95, 0.2);
  }
  for (const s of [-1, 1]) k.cyl(vcMat(0.3, 0.8), 0x8a8e96, cx + s * 7.4, 3, cz - 16.4, 0.12, 0.16, 6, 12);
  for (const r of [0, Math.PI]) k.at(cx, 0, cz - 16.4, r, () => {
    sheet.quad(k, SIGN.food, 0, 6.35, 0.22, 7.2, 1.247);
    [SIGN.johnny, SIGN.nathans, SIGN.bonanno, SIGN.subs].forEach((q, i) => sheet.quad(k, q, (i - 1.5) * 2.3, 5.35 - Math.abs(i - 1.5) * 0.08, 0.24, 2.1, 0.4));
  });
}
let tentMat: THREE.MeshStandardMaterial | null = null;

/** The tables of the food court, some of them taken. */
function tables(b: WorldBuilder, k: Kit, ppl: PeopleLists): void {
  const [cx, cz] = FOOD;
  block(b, cx - 1.6, cx + 1.6, cz - 1.6, cz + 1.6, D, D + 1);
  for (const s of [-1, 1]) block(b, cx + s * 7.4 - 0.2, cx + s * 7.4 + 0.2, cz - 16.6, cz - 16.2, D, D + 6);
  for (let i = 0; i < 14; i++) {
    const inner = i < 5;
    const a = inner ? (i / 5) * Math.PI * 2 + 0.3 : ((i - 5) / 9) * Math.PI * 2;
    const [x, z] = [cx + Math.cos(a) * (inner ? 6.6 : 11.6), cz + Math.sin(a) * (inner ? 6.6 : 11.6)];
    k.at(OX + x, D, OZ + z, a, () => {
      k.cyl(vcMat(0.4), 0xefe6d4, 0, 0.74, 0, 0.55, 0.55, 0.05, 18);
      k.cyl(vcMat(0.4, 0.6), 0x6a6a70, 0, 0.36, 0, 0.05, 0.22, 0.72, 10);
      if (!inner) {
        // a lamp on a tall stem, like the ones over the real tables
        k.cyl(vcMat(0.4, 0.6), 0xd8d8dc, 0, 1.9, 0, 0.03, 0.03, 2.3, 6);
        k.cyl(vcMat(0.7), 0xf2c21e, 0, 3.02, 0, 0.12, 0.62, 0.34, 12);
        k.cyl(glowMat(), 0xfff0c0, 0, 2.84, 0, 0.5, 0.5, 0.04, 12);
      }
      for (let c = 0; c < 4; c++) {
        const ca = (c * Math.PI) / 2 + Math.PI / 4;
        const [ux, uz] = [Math.sin(ca) * 0.98, Math.cos(ca) * 0.98];
        k.at(ux, 0, uz, ca + Math.PI, () => {
          k.box(vcMat(0.5), 0xd0561e, 0, 0.45, 0, 0.42, 0.05, 0.42);
          k.box(vcMat(0.5), 0xd0561e, 0, 0.74, -0.2, 0.42, 0.5, 0.05);
          for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) k.cyl(vcMat(0.4, 0.6), 0x6a6a70, lx, 0.22, lz, 0.015, 0.015, 0.44, 5);
          if ((i * 5 + c * 3) % 4 === 1) {
            const p = k.world(0, 0, 0.02);
            ppl.seated.push({ x: p.x, y: D - 0.02, z: p.z, rot: k.worldRot(0), shirt: GUEST_SHIRTS[(i + c * 4) % GUEST_SHIRTS.length] });
          } else kitSeat(k, 'chair', 0, 0, 0.48, 0);
        });
      }
    });
    block(b, x - 0.4, x + 0.4, z - 0.4, z + 0.4, D, D + 0.76, true);
  }
}

/** Six stalls along the south wall, and the two box offices at the temple's foot. */
function stalls(b: WorldBuilder, k: Kit, ppl: PeopleLists): void {
  const stall = (x: number, z: number, rot: number, w: number, sign: [number, number, number, number], back: number, spot: Parameters<typeof counter>[10], shirt: number): void => counter(b, k, ppl, x, D, z, rot, w, sign, back, spot, shirt, sheet);
  stall(-26, 71.5, Math.PI, 7, SIGN.cafe, 0x6a3214, { catalog: 'lux-cafe', label: 'The Pyramid Café', hint: 'eggs, coffee, triangular pie' }, 0xf4f4f0);
  stall(-15, 71.5, Math.PI, 7, SIGN.cantina, 0x14402a, { catalog: 'mp-hussongs', label: 'Hussong’s Cantina', hint: 'margaritas, street tacos' }, 0xffffff);
  stall(-1, 71.5, Math.PI, 7, SIGN.johnny, 0x8a1018, { catalog: 'lux-johnny', label: 'Johnny Rockets', hint: 'burgers, fries, a vanilla shake' }, 0xffffff);
  stall(9, 71.5, Math.PI, 7, SIGN.nathans, 0x1a5a26, { catalog: 'lux-nathans', label: 'Nathan’s Famous', hint: 'hot dogs, crinkle-cut fries, lemonade' }, 0xffe14a);
  stall(19, 71.5, Math.PI, 7, SIGN.bonanno, 0x7a1a14, { catalog: 'lux-bonanno', label: 'Bonanno’s Pizzeria', hint: 'a slice, garlic knots' }, 0xffffff);
  stall(29, 71.5, Math.PI, 7, SIGN.subs, 0x143a7a, { catalog: 'lux-subs', label: 'L.A. Subs', hint: 'tuna, turkey, iced tea' }, 0x1a4aa8);
  const box = boxOfficeCatalog('luxor-box-office', 'Luxor Box Office', 'Shows and exhibitions under the pyramid', ['Carrot Top Ticket', 'Front row, prop trunk side. Collectible.', 65], [
    { id: 'luxor-box-titanic', cat: 'Tickets', name: 'Titanic Exhibition Ticket', desc: 'Boarding pass included. Collectible.', price: 36, fx: { collect: true, degen: [5, 'Third Class, First Cat'] } },
  ]);
  for (const s of [-1, 1]) stall(-37.4, s * 14, Math.PI / 2, 9, SIGN.box, 0x5a2a18, { catalog: box, label: `Luxor Box Office ${s > 0 ? 'South' : 'North'}`, hint: 'Carrot Top, the Titanic exhibition' }, 0x101a3a);
}

/** Diablo's Cantina by the head of the north stairs: a round bar, its front lit orange, under folded wings of pierced metal. */
function diablos(b: WorldBuilder, k: Kit, ppl: PeopleLists): void {
  const [cx, cz] = DIABLO;
  const R = 9;
  k.at(OX + cx, D, OZ + cz, 0, () => {
    k.add(new THREE.RingGeometry(0.2, R + 2.2, 40, 1, Math.PI, Math.PI).rotateX(-Math.PI / 2), vcMat(0.6), 0x4a2a1c, 0, 0.035, 0);
    for (let i = 0; i < 9; i++) {
      const a = ((i - 4) / 9) * 2;
      k.at(Math.sin(a) * R, 0, Math.cos(a) * R, a, () => {
        const w = 2.1;
        k.box(vcMat(0.5), 0x2a1a12, 0, 0.52, -0.1, w, 1.04, 0.5);
        k.box(glowMat(), 0xe8501a, 0, 0.6, 0.17, w - 0.05, 0.72, 0.03);
        k.box(glowMat(), 0xffc060, 0, 0.16, 0.19, w, 0.07, 0.04);
        k.box(vcMat(0.2, 0.3), 0x3a2418, 0, 1.08, -0.05, w + 0.05, 0.07, 0.85);
        const [p, q] = [k.world(-w / 2, 0, -0.35), k.world(w / 2, 0, 0.35)];
        b.collider(Math.min(p.x, q.x), Math.max(p.x, q.x), Math.min(p.z, q.z), Math.max(p.z, q.z), D, D + 1.12, true);
        if (i === 4) return; // (room to walk up to the bar)
        k.cyl(vcMat(0.3, 0.8), 0x8a8e96, 0, 0.4, 0.95, 0.035, 0.05, 0.8, 8);
        k.cyl(vcMat(0.6), i % 2 ? 0xb8d83a : 0xd8481a, 0, 0.82, 0.95, 0.22, 0.2, 0.1, 12);
        if (i % 3 === 1) {
          const s = k.world(0, 0.15, 0.9);
          ppl.seated.push({ x: s.x, y: D + 0.15, z: s.z, rot: k.worldRot(Math.PI), shirt: GUEST_SHIRTS[(i * 5) % GUEST_SHIRTS.length] });
        } else kitSeat(k, 'stool', 0, 0.95, 0.87, [0, 0]);
      });
    }
    // the bottles behind, on three lit shelves
    k.box(vcMat(0.6), 0x1a1210, 0, 1.6, -2.4, 11, 3.2, 0.8);
    for (let j = 0; j < 3; j++) {
      k.box(glowMat(), 0xffb060, 0, 1.18 + j * 0.62, -1.9, 10.6, 0.03, 0.34);
      for (let u = -5; u <= 5; u += 0.4) k.cyl(glowMat(), [0x3aa85a, 0xc8783a, 0xe8d8a8, 0x6ab8e8, 0xc8203a][Math.abs(Math.round(u * 7 + j * 3)) % 5], u, 1.34 + j * 0.62, -1.88, 0.03, 0.05, 0.28, 6);
    }
    for (const u of [-2.6, 2.4]) ppl.standing.push({ x: OX + cx + u, y: D, z: OZ + cz + 4.6, rot: 0, shirt: 0x101010, vest: 0x8a1a10 });
    // the wings
    const wings: [number, number, number, number, number, number, number][] = [[-7.4, 4.7, 5, 5.4, 4.4, 0.32, -0.2], [-2.6, 5.5, 6.4, 5, 4.2, -0.24, 0.12], [2.4, 5, 6.6, 5, 4.4, 0.2, -0.12], [7.2, 5.5, 5, 5.2, 4.4, -0.3, 0.24], [0, 6.3, 2.6, 7, 3.6, 0.16, 0.05]];
    wings.forEach(([x, y, z, w, d, rz, rx], i) => {
      const color = i % 2 ? 0xb8561a : 0x2a7a74;
      k.at(x, y, z, 0, () => {
        k.box(vcMat(0.35, 0.6), color, 0, 0, 0, w, 0.09, d, 0, rx, rz);
        const turn = new THREE.Euler(rx, 0, rz, 'YXZ');
        for (let n = 0; n < 26; n++) {
          const p = new THREE.Vector3(((n * 0.7549 + i * 0.3) % 1 - 0.5) * (w - 0.5), 0, ((n * 0.5698 + 0.2) % 1 - 0.5) * (d - 0.5)).applyEuler(turn);
          const s = 0.1 + (n % 3) * 0.05;
          k.box(glowMat(), i % 2 ? 0xffd08a : 0xa8f0e4, p.x, p.y, p.z, s, 0.11, s * 1.5, 0, rx, rz);
        }
      });
    });
    for (const x of [-7.6, -2.6, 2.6, 7.6]) k.box(vcMat(0.4, 0.6), 0x2a2a30, x, 2.7, 1.2 - Math.abs(x) * 0.12, 0.2, 5.4, 0.2);
    k.box(vcMat(0.5), 0x1a0606, 0, 3.9, R + 0.02, 5.2, 1.4, 0.14);
    for (const s of [-1, 1]) k.box(vcMat(0.4, 0.6), 0x2a2a30, s * 2.4, 4.9, R - 0.4, 0.07, 1.1, 0.07);
    sheet.quad(k, SIGN.diablo, 0, 3.9, R + 0.11, 5, 1.25);
  });
  block(b, cx - 5.5, cx + 5.5, cz - 2.8, cz - 1.9, D, D + 3.2);
  for (const x of [-7.6, -2.6, 2.6, 7.6]) block(b, cx + x - 0.15, cx + x + 0.15, cz + 1.05 - Math.abs(x) * 0.12, cz + 1.35 - Math.abs(x) * 0.12, D, D + 5.4);
  b.shopSpots.push({ kind: 'bar', catalog: 'lux-diablos', position: new THREE.Vector3(OX + cx - 2.4, D, OZ + cz + R + 1.5), end: new THREE.Vector3(OX + cx + 2.4, D, OZ + cz + R + 1.5), radius: 2, label: 'Diablo’s Cantina', hint: 'a red-salt margarita, a fish taco' });
}

/** The visitors: at the ropes, before the pictures, at the stalls, with their phones up under the obelisk. */
function crowd(ppl: PeopleLists): void {
  const spots: readonly [x: number, z: number, rot: number][] = [
    // round the obelisk and the rams
    [14, -9.5, -0.7], [13, -8.7, 2.4], [2, 7, 1.2], [20.4, 11, 3], [21.4, 10.6, -2.8], [28, 0.4, -1.57], [29, -0.9, -1.4], [3, -8, 0.5],
    // in the box office lines
    [-32, -14, -1.57], [-30.8, -14.1, -1.57], [-29.6, -13.8, -1.57], [-32, -12, -1.57], [-31.4, 14, -1.57], [-30.2, 14.2, -1.57], [-31.8, 16, -1.57],
    // at the exhibitions
    [-46.6, -53, Math.PI], [-44.8, -52.6, 2.8], [-29, -52.4, Math.PI], [-27.6, -52.8, -3], [-26, -51, 2.9], [-8.4, -53.2, Math.PI], [-6.8, -52.9, -2.9], [-15.6, -50, 0.4], [-14.8, -49, -2.7],
    // under the marquee and in the old town
    [-44.6, 40.6, -1.57], [-44.2, 43.4, -1.7], [-42.8, 42, -1.4], [-46, 53.4, 1.2],
    // the food court, the stalls, the rail over the lobby
    [0, 67.2, 0], [1.2, 67, 0.1], [9, 67.3, 0], [20, 67.2, 0], [-14.4, 67.2, 0], [30, 67, 0.1], [12, 23, 0.1], [15.6, 22.4, -0.2], [47.8, -20, 1.57], [47.8, -21.2, 1.5], [47.9, 12, 1.57], [47.8, 33, 1.6],
    // on their way
    [38, 4, -1.5], [36.6, 5, -1.5], [-10, 60, 0.3], [30, -47, Math.PI], [40, -44, 2.6], [27, 14, -2.2], [-20, -28, 2.8], [-18.8, -27.4, 2.9], [-4, 28, 1.9],
  ];
  for (const [i, [x, z, r]] of spots.entries()) ppl.standing.push({ x: OX + x, y: D, z: OZ + z, rot: r, shirt: GUEST_SHIRTS[(i * 7 + 3) % GUEST_SHIRTS.length] });
}

/** The stepped temple is a climb: its stages are solid and the stair goes all the way to the shrine. */
export function temple(b: WorldBuilder): void {
  for (let i = 0; i < 4; i++) block(b, -69 + i * 1.5, -40 - i * 5, -(25 - i * 4.5), 25 - i * 4.5, D + i * 2.4, D + (i + 1) * 2.4, false);
  block(b, -65, -58, -6.5, 6.5, D + 9.6, D + 13.5);
  const stone = mat(0xa8987c, 0.88);
  for (let i = 0; i < 4; i++) stairs(b, OX - 35.8 - i * 5, OZ, '-x', 7, 2.4, 4.2, stone, D + i * 2.4);
  looksUsable('escalator', OX - 35, OZ, { to: [OX - 56.6, OZ], y: D, toY: D + 9.6 });
  b.pickup(OX - 56.6, D + 10.1, OZ + 4, 6, 'Top of the Temple Pack', true);
  b.pickup(OX + 11.35, D + 0.85, OZ - 2, 3, 'Obelisk Offering Pack', true);
}
