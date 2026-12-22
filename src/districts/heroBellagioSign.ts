// Bellagio's sign tower at the drive south of the lake, at true size: an arched base with two screens, the great show screen under the name,
// scrolls down its street side, and the campanile with its dome and flag beside it. It stands on the island between the way in and the way out.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { ORIGIN } from './heroBellagioPlan.ts';
import { Pile, canvasTexture, glowing, solid } from './heroNynyKit.ts';
import { SERIF, show, type } from './ledArt.ts';
import { finishLeds, led } from './ledBoards.ts';
import type { Ctx } from './ledBoards.ts';
import { hang, letterFace, placed, solidShape, solidWords } from './signLetters.ts';

/** World metres: the middle of the screen block; the campanile stands west of it. */
export const SIGN = { x: -64, z: 417.2, w: 11, d: 7.4, top: 46 } as const;

/** One end scroll, rolled at the foot and at the head. */
function scroll(g: Ctx, w: number, h: number): void {
  g.lineCap = 'round';
  g.lineWidth = w * 0.2;
  const curl = (cx: number, cy: number, r: number, from: number, turns: number) => {
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = from + (i / 40) * turns * Math.PI * 2;
      const k = r * (1 - (i / 40) * 0.72);
      g.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k);
    }
    g.stroke();
  };
  curl(w * 0.58, h * 0.86, w * 0.3, Math.PI, 0.9);
  curl(w * 0.3, h * 0.14, w * 0.19, 0, -0.9);
  g.beginPath();
  g.moveTo(w * 0.28, h * 0.86);
  g.bezierCurveTo(w * 0.24, h * 0.62, w * 0.62, h * 0.44, w * 0.49, h * 0.14);
  g.stroke();
}

/** The O itself: the gold ring, the water in it, a swimmer going down. */
function bigO(g: Ctx, w: number, h: number): void {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0a1c52');
  sky.addColorStop(0.55, '#0f5a8c');
  sky.addColorStop(1, '#04122e');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffd36a';
  g.lineWidth = w * 0.09;
  g.beginPath();
  g.ellipse(w / 2, h * 0.42, w * 0.31, h * 0.3, 0, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#fff3c4';
  g.lineWidth = w * 0.018;
  g.beginPath();
  g.ellipse(w / 2 - w * 0.012, h * 0.415, w * 0.325, h * 0.315, 0, 2.4, 5.2);
  g.stroke();
  // the swimmer: arms ahead, a long back, legs together
  g.strokeStyle = g.fillStyle = '#e8f6ff';
  g.lineCap = 'round';
  const at = (x: number, y: number): [number, number] => [w / 2 + x * w, h * 0.42 + y * w];
  g.lineWidth = w * 0.035;
  g.beginPath();
  g.moveTo(...at(0.13, -0.24));
  g.quadraticCurveTo(...at(0.1, -0.02), ...at(-0.03, 0.07));
  g.stroke();
  g.lineWidth = w * 0.02;
  g.beginPath();
  g.moveTo(...at(-0.03, 0.07));
  g.lineTo(...at(-0.11, 0.25));
  g.stroke();
  g.beginPath();
  g.arc(...at(-0.055, 0.1), w * 0.026, 0, Math.PI * 2);
  g.fill();
  type(g, 'BY CIRQUE DU SOLEIL', w / 2, h * 0.86, w * 0.86, h * 0.07, "600 #px Georgia, serif", '#ffe2a0');
}

export function* bellagioSign(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const { w, d } = SIGN;
  const x = SIGN.x - ORIGIN.x;
  const z = SIGN.z - ORIGIN.z;
  const stone = new Pile();
  const trim = new Pile();
  const base = 13.2;
  const bw = w + 0.8;
  const bd = d + 0.8;
  // the base, with its arch going through from the drive to the street
  const wall = new THREE.Shape();
  const half = bd / 2;
  const r = 1.9;
  const spring = 6.2;
  wall.moveTo(-half, 0).lineTo(-r, 0).lineTo(-r, spring);
  wall.absarc(0, spring, r, Math.PI, 0, true);
  wall.lineTo(r, 0).lineTo(half, 0).lineTo(half, base).lineTo(-half, base);
  const body = new THREE.ExtrudeGeometry(wall, { depth: bw, bevelEnabled: false, curveSegments: 14 });
  body.translate(0, 0, -bw / 2);
  stone.add(body, x, y0, z, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    trim.add(new THREE.BoxGeometry(bw + 0.5, 1.1, half - r + 0.25), x, y0 + 0.55, z + (s * (half + r)) / 2);
    b.collider(x - bw / 2, x + bw / 2, z + (s > 0 ? r : -half), z + (s > 0 ? half : -r), y0, y0 + base, true);
    // the arch's rim on both mouths
    const rim = new THREE.TorusGeometry(r + 0.18, 0.2, 6, 18, Math.PI);
    trim.add(rim, x + s * (bw / 2 + 0.05), y0 + spring, z, 0, Math.PI / 2);
    trim.add(new THREE.BoxGeometry(0.5, 1.2, 0.7), x + s * (bw / 2 + 0.1), y0 + spring + r + 0.5, z);
  }
  b.collider(x - bw / 2, x + bw / 2, z - half, z + half, y0 + spring + r, y0 + SIGN.top - 12, true);
  trim.add(new THREE.BoxGeometry(bw + 1.6, 0.5, bd + 1.6), x, y0 + base + 0.25, z);
  trim.add(new THREE.BoxGeometry(bw + 0.9, 0.5, bd + 0.9), x, y0 + base - 0.25, z);
  // the block that carries the show screen and the name
  const up = base + 0.5;
  const blockH = 18.8;
  stone.add(new THREE.BoxGeometry(w - 0.6, blockH, d - 0.6), x, y0 + up + blockH / 2, z);
  for (const s of [-1, 1]) for (const e of [-1, 1]) trim.add(new THREE.BoxGeometry(1.1, blockH, 0.4), x + s * (w / 2 - 0.85), y0 + up + blockH / 2, z + e * (d / 2 - 0.2));
  const eave = up + blockH;
  trim.add(new THREE.BoxGeometry(w + 0.6, 0.6, d + 0.6), x, y0 + eave - 4.6, z);
  trim.add(new THREE.BoxGeometry(w + 0.8, 0.7, d + 0.8), x, y0 + eave + 0.35, z);
  trim.add(new THREE.BoxGeometry(w + 1.8, 0.6, d + 1.8), x, y0 + eave + 1, z);
  for (let i = 0; i < 13; i++) for (const e of [-1, 1]) trim.add(new THREE.BoxGeometry(0.35, 0.4, 0.4), x - 5.1 + i * 0.85, y0 + eave + 0.5, z + e * (d / 2 + 0.55));
  yield 'sign block';

  // the campanile
  const tx = x - w / 2 - 2.9;
  const tw = 5.4;
  stone.add(new THREE.BoxGeometry(tw, 33.5, tw), tx, y0 + 16.75, z);
  b.collider(tx - tw / 2, tx + tw / 2, z - tw / 2, z + tw / 2, y0, y0 + SIGN.top, true);
  trim.add(new THREE.BoxGeometry(tw + 0.7, 1.2, tw + 0.7), tx, y0 + 0.6, z);
  for (const y of [base + 0.1, 27, 33.6]) trim.add(new THREE.BoxGeometry(tw + 0.9, 0.55, tw + 0.9), tx, y0 + y, z);
  const dark = new Pile();
  const lamp = new Pile();
  for (const [ry, dx, dz] of [[0, 0, 1], [Math.PI, 0, -1], [Math.PI / 2, 1, 0], [-Math.PI / 2, -1, 0]] as const)
    for (const o of [-1.35, 0, 1.35]) {
      // three small arches to a side, lamplight behind them
      const ax = tx + dx * (tw / 2 + 0.04) + (dz ? o : 0);
      const az = z + dz * (tw / 2 + 0.04) + (dx ? o : 0);
      lamp.add(new THREE.PlaneGeometry(0.85, 2.6), ax, y0 + 29.6, az, 0, ry);
      lamp.add(new THREE.CircleGeometry(0.425, 10, 0, Math.PI), ax, y0 + 30.9, az, 0, ry);
    }
  // the open belfry: eight piers under a round cornice, the dome, the ball and the flag
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    stone.add(new THREE.BoxGeometry(0.62, 4.6, 0.62), tx + Math.cos(a) * 2.05, y0 + 36.2, z + Math.sin(a) * 2.05, 0, -a);
  }
  lamp.add(new THREE.CylinderGeometry(1.1, 1.1, 4.2, 10, 1, true), tx, y0 + 36, z);
  trim.add(new THREE.CylinderGeometry(2.75, 2.6, 0.7, 24), tx, y0 + 38.8, z);
  trim.add(new THREE.CylinderGeometry(2.4, 2.75, 0.4, 24), tx, y0 + 39.3, z);
  stone.add(new THREE.SphereGeometry(2.3, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), tx, y0 + 39.5, z);
  trim.add(new THREE.CylinderGeometry(0.35, 0.5, 0.9, 10), tx, y0 + 42, z);
  dark.add(new THREE.CylinderGeometry(0.06, 0.09, 6, 6), tx, y0 + 45, z);
  const flag = canvasTexture(b, 76, 40, (g) => {
    for (let i = 0; i < 13; i++) {
      g.fillStyle = i % 2 ? '#f4f1ea' : '#b22234';
      g.fillRect(0, (i * 40) / 13, 76, 4);
    }
    g.fillStyle = '#2b3a78';
    g.fillRect(0, 0, 31, 21.5);
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) g.fillRect(2.4 + k * 4.8, 2.2 + i * 4, 1.6, 1.6);
  });
  const cloth = new THREE.PlaneGeometry(2.6, 1.4, 6, 1);
  const p = cloth.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 1.3) * 2.2) * 0.14 * (p.getX(i) + 1.3));
  cloth.computeVertexNormals();
  const flies = new THREE.Mesh(cloth, b.res.material(new THREE.MeshStandardMaterial({ map: flag, side: THREE.DoubleSide, roughness: 0.8 })));
  flies.position.set(tx + 1.35, y0 + 47.1, z);
  b.add(flies);
  yield 'campanile';

  // the scrolls that lean on the street side
  const curls = glowing(b, 0xe9dcc0, 0xffd9a0, 0.2);
  for (const s of [-1, 1]) {
    const l = placed(solidShape('scroll', 3.1, 10.5, 0.9, scroll), x + w / 2 + 1.15, y0 + up + 5.3, z + s * 2.4 - 0.45, 0);
    hang(b, l, curls, curls);
  }
  stone.mesh(b, glowing(b, 0xe6d5b4, 0xffcf90, 0.2), true);
  trim.mesh(b, glowing(b, 0xd6c29c, 0xffc57e, 0.26), true);
  dark.mesh(b, solid(b, 0x4a4438, 0.6, 0.4));
  lamp.mesh(b, glowing(b, 0x4a3a26, 0xffc873, 0.85));

  // dark letters on the lit stone, by night too: lamps wash the wall, not the name
  const gold = letterFace(b, { color: 0x5a4326, glow: 0xffd68a, night: 0.02, day: 0 });
  const edge = solid(b, 0x6b5230, 0.45, 0.4);
  const great = led(b, {
    w: 7.9, h: 12.4, px: 34, hold: 8,
    pages: [
      { paint: bigO, move: 'water', change: 'iris' },
      show({ bg: ['#0c3a78', '#04102c'], art: 'fountain', ink: '#dff4ff', head: ['FOUNTAINS', 'OF BELLAGIO'], font: SERIF, sub: 'EVERY NIGHT ON THE LAKE', move: 'sparkle', change: 'fade' }),
      show({ bg: ['#8a2a4a', '#2c0a18'], art: 'bloom', ink: '#ffc8d8', head: ['CONSERVATORY'], font: SERIF, sub: 'BOTANICAL GARDENS', move: 'drift', change: 'rise' }),
    ],
  });
  const small = (i: number) =>
    led(b, {
      w: 5, h: 4.2, px: 38, hold: 6,
      pages: i
        ? [show({ bg: ['#1c1a18', '#4a1410'], head: ['SPAGO'], sub: 'BY WOLFGANG PUCK', move: 'flow', change: 'wipe' }), show({ bg: ['#1a4a3a', '#06180f'], head: ['VIA', 'BELLAGIO'], font: SERIF, sub: 'SHOPS', move: 'drift', change: 'push' })]
        : [show({ bg: ['#4a3418', '#140c04'], head: ['GALLERY', 'OF FINE ART'], font: SERIF, move: 'drift', change: 'fade' }), show({ bg: ['#102a5a', '#050c1e'], head: ['PRIME'], font: SERIF, sub: 'STEAKHOUSE', move: 'sparkle', change: 'doors' })],
    });
  const left = small(0);
  const right = small(1);
  const frames = new Pile();
  for (const s of [1, -1]) {
    const turn = s > 0 ? 0 : Math.PI;
    const front = z + s * (d / 2 - 0.3);
    frames.add(new THREE.BoxGeometry(8.5, 13, 0.3), x, y0 + up + 7.1, front + s * 0.1);
    great.face(x, y0 + up + 7.1, front + s * 0.27, turn);
    for (const [e, sign] of [[-1, left], [1, right]] as const) {
      frames.add(new THREE.BoxGeometry(5.3, 4.5, 0.3), x + s * e * 2.75, y0 + 9.7, z + s * (bd / 2 + 0.08));
      sign.face(x + s * e * 2.75, y0 + 9.7, z + s * (bd / 2 + 0.25), turn);
    }
    hang(b, placed(solidWords('BELLAGIO', "600 #px Georgia, 'Times New Roman', serif", 7.7, 1.75, 0.28, 0.04), x, y0 + eave - 2.2, front, turn), gold, edge);
  }
  // and the name to the street
  hang(b, placed(solidWords('BELLAGIO', "600 #px Georgia, 'Times New Roman', serif", 6, 1.2, 0.24, 0.08), x + (w - 0.6) / 2, y0 + eave - 2.2, z, Math.PI / 2), gold, edge);
  frames.mesh(b, solid(b, 0x3a2c1a, 0.5, 0.5));
  yield* finishLeds(b);
}
