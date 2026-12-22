// The front Harrah's is known by, at true size: a ribbed white shell rising over the doors with rows of bulbs between the ribs, the arch with its
// show screen, a crest of scrolls and gold balls, two gold jesters with trumpets, and the globe with the name across it under five stars.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, canvasTexture, glowing, solid, throughHaze } from './heroNynyKit.ts';
import { show, type } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { Ctx } from './ledBoards.ts';
import { hang, letterFace, placed, solidShape, solidWords } from './signLetters.ts';

/** World: the front's plane and its middle; it looks west, over the canopy. */
export const FRONT = { x: 23.6, z: -497, wide: 52 } as const;
const WEST = -Math.PI / 2;
export const HARRAHS_FONT = "italic 800 #px 'Trebuchet MS', 'Segoe UI', sans-serif";

function star(g: Ctx, w: number, h: number): void {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = Math.min(w, h) * (i % 2 ? 0.21 : 0.48);
    g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
  }
  g.fill();
}

/** The crest's outline: waves of scrolls climbing to the middle. */
function crest(g: Ctx, w: number, h: number): void {
  g.beginPath();
  g.moveTo(0, h);
  for (const s of [0, 1]) {
    const m = (u: number) => (s ? w - u * w : u * w);
    const pts: [number, number, number, number][] = s
      ? [[0.4, 0.02, 0.36, 0.2], [0.36, 0.36, 0.28, 0.34], [0.27, 0.58, 0.17, 0.58], [0.16, 0.8, 0.06, 0.78], [0.02, 0.84, 0, 1]]
      : [[0.02, 0.84, 0.06, 0.78], [0.16, 0.8, 0.17, 0.58], [0.27, 0.58, 0.28, 0.34], [0.36, 0.36, 0.36, 0.2], [0.4, 0.02, 0.5, 0.02]];
    for (const [cx, cy, x, y] of pts) g.quadraticCurveTo(m(cx), cy * h, m(x), y * h);
  }
  g.closePath();
  g.fill();
}

export function harrahsFront(b: DistrictBuilder, y0: number): void {
  // out from the front by `o`, `u` along it (south is +), `y` up
  const at = (u: number, y: number, o: number): [number, number, number] => [FRONT.x - o, y0 + y, FRONT.z + u];
  const put = (p: Pile, g: THREE.BufferGeometry, u: number, y: number, o: number, tilt = 0): void => p.add(g, ...at(u, y, o), 0, WEST, tilt);

  // the shell, in two halves, the ribs running up to the middle
  const S = 128;
  const M = 2.6;
  const ribs = canvasTexture(b, S, S, (g) => {
    g.fillStyle = '#d9d4c8';
    g.fillRect(0, 0, S, S);
    for (let k = -2; k < 3; k++)
      for (const [o, c, t] of [[0, '#f6f3ea', 26], [17, '#b3ad9f', 7], [-15, '#c6c0b2', 5]] as const) {
        g.strokeStyle = c;
        g.lineWidth = t;
        g.beginPath();
        g.moveTo(k * 64 + o - 32, S + 32);
        g.lineTo(k * 64 + o + S + 32, -32);
        g.stroke();
      }
  });
  const bulbs = canvasTexture(b, S, S, (g) => {
    g.fillStyle = '#4a3a22';
    g.fillRect(0, 0, S, S);
    for (let k = -2; k < 4; k++)
      for (let i = 0; i < 6; i++) {
        const x = ((k * 64 + i * 21.33 + 32) % 128 + 128) % 128;
        const y = S - i * 21.33 - 4;
        for (const wx of [x, x - 128, x + 128]) {
          const r = g.createRadialGradient(wx, y, 0.5, wx, y, 8);
          r.addColorStop(0, '#ffffff');
          r.addColorStop(0.35, '#ffe2a0');
          r.addColorStop(1, 'rgba(74,58,34,0)');
          g.fillStyle = r;
          g.fillRect(wx - 9, y - 9, 18, 18);
        }
      }
  });
  for (const t of [ribs, bulbs]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / M, 1 / M);
    t.anisotropy = 8;
  }
  const shell = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: ribs, emissive: 0xffd9a8, emissiveMap: bulbs, emissiveIntensity: 0.04, roughness: 0.6 })));
  b.nightGlow(shell, 0.04, 0.72);
  const H = FRONT.wide / 2;
  for (const s of [-1, 1]) {
    const half = new THREE.Shape();
    half.moveTo(0, 17.5).absellipse(0, 9.2, 13.2, 8.3, Math.PI / 2, 0, true);
    half.lineTo(H, 9.2).lineTo(H, 15.2).lineTo(9, 21.6).lineTo(0, 21.6).closePath();
    const g = new THREE.ExtrudeGeometry(half, { depth: 1.6, bevelEnabled: false, curveSegments: 18 }).toNonIndexed();
    if (s < 0) {
      // the other half is its mirror: turn the triangles round again
      g.scale(-1, 1, 1);
      for (const name of ['position', 'uv'] as const) {
        const a = g.getAttribute(name) as THREE.BufferAttribute;
        const n = a.itemSize;
        const v = a.array;
        for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) [v[(i + 1) * n + k], v[(i + 2) * n + k]] = [v[(i + 2) * n + k], v[(i + 1) * n + k]];
      }
      g.computeVertexNormals();
    }
    g.rotateY(WEST);
    g.translate(...at(0, 0, 0));
    const m = new THREE.Mesh(b.res.geometry(g), shell);
    m.castShadow = m.receiveShadow = true;
    b.add(m);
  }
  const cream = new Pile();
  const gold = new Pile();
  const lamp = new Pile();
  // struts from the roof hold it up behind
  const strut = new Pile();
  for (const u of [-22, -13, -4, 4, 13, 22]) {
    const top = Math.abs(u) > 9 ? 15 + ((26 - Math.abs(u)) / 17) * 6 : 21;
    strut.bar(new THREE.Vector3(...at(u, top - 1, -0.2)), new THREE.Vector3(...at(u, 13.1, -7)), 0.14);
    strut.bar(new THREE.Vector3(...at(u, 13.1, -0.2)), new THREE.Vector3(...at(u, top - 1, -0.2)), 0.12);
  }
  strut.mesh(b, solid(b, 0x8c8a84, 0.6, 0.4));
  // the mouldings: round the arch, along the top, along the foot; bulbs round the arch
  const N = 26;
  const arc = (r: number, i: number): [number, number] => [Math.cos((i / N) * Math.PI) * (13.2 + r), 9.2 + Math.sin((i / N) * Math.PI) * (8.3 + r)];
  for (let i = 0; i < N; i++) {
    for (const [r, t, o] of [[0.5, 0.85, 1.9], [1.6, 0.5, 1.75]] as const) {
      const [u, y] = arc(r, i);
      const [u2, y2] = arc(r, i + 1);
      put(cream, new THREE.BoxGeometry(Math.hypot(u2 - u, y2 - y) + 0.15, t, 0.7), (u + u2) / 2, (y + y2) / 2, o, Math.atan2(y2 - y, u2 - u));
    }
    for (const k of [0, 0.5]) {
      const [u, y] = arc(1.05, i + k);
      put(lamp, new THREE.SphereGeometry(0.2, 6, 5), u, y, 1.95);
    }
  }
  for (const s of [-1, 1]) {
    const dx = 26 - 9;
    const dy = 21.6 - 15.2;
    put(cream, new THREE.BoxGeometry(Math.hypot(dx, dy) + 0.4, 0.8, 2.4), s * 17.5, 18.55, 0.8, -s * Math.atan2(dy, dx));
    put(cream, new THREE.BoxGeometry(0.9, 6.6, 2.4), s * 25.9, 12.3, 0.8);
    put(cream, new THREE.BoxGeometry(12.6, 0.7, 2.2), s * 19.7, 9.2, 0.9);
  }
  // the crest
  hang(b, placed(solidShape('harrahs-crest', 23, 6.4, 2, crest), ...at(0, 23.2, -0.4), WEST), glowing(b, 0xf1ece0, 0xffdcb0, 0.3), solid(b, 0xcfc8b8, 0.7));
  const ball = (u: number, y: number, r: number): void => {
    put(gold, new THREE.SphereGeometry(r, 12, 8), u, y, 1.75);
    put(cream, new THREE.TorusGeometry(r * 1.35, r * 0.3, 6, 18), u, y, 1.7);
  };
  for (const s of [-1, 1]) {
    ball(s * 3, 22.6, 0.95);
    ball(s * 6.2, 21.9, 0.75);
    ball(s * 9, 20.9, 0.6);
    put(gold, new THREE.SphereGeometry(0.42, 8, 6), s * 11.6, 21.2, 1);
  }
  for (const [u, y] of [[-0.45, 25], [0.45, 25], [0, 24.2], [0, 25.8], [-0.8, 25.7], [0.8, 25.7]]) put(gold, new THREE.SphereGeometry(0.42, 8, 6), u, y, 1.9);

  // the globe on its stem, and what turns round it
  const gy = 30;
  const R = 3.9;
  put(cream, new THREE.CylinderGeometry(1, 1.7, 2.2, 16), 0, 26.2, 0.6);
  const sea = canvasTexture(b, 512, 256, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 256);
    f.addColorStop(0, '#8592ae');
    f.addColorStop(0.55, '#5d6d92');
    f.addColorStop(0.62, '#1f7a72');
    f.addColorStop(1, '#0f4f4c');
    g.fillStyle = f;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(20,28,48,0.75)';
    g.lineWidth = 2;
    for (let i = 0; i <= 16; i++) g.strokeRect(i * 32, -4, 0.1, 264);
    for (let i = 1; i < 8; i++) g.strokeRect(-4, i * 32, 520, 0.1);
  });
  const seams = canvasTexture(b, 512, 256, (g) => {
    g.fillStyle = '#0a1a3c';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#dcecff';
    for (let i = 0; i < 16; i++) for (let k = 0; k < 256; k += 11) g.fillRect(i * 32 - 2, k, 4, 5);
    for (let i = 1; i < 8; i++) for (let k = 0; k < 512; k += 11) g.fillRect(k, i * 32 - 2, 5, 4);
  });
  const world = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: sea, emissive: 0xffffff, emissiveMap: seams, emissiveIntensity: 0, roughness: 0.4, metalness: 0.15 })));
  b.nightGlow(world, 0, 0.75);
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), world);
  ballMesh.position.set(...at(0, gy, 0.6));
  ballMesh.castShadow = true;
  b.add(ballMesh);
  const silver = letterFace(b, { color: 0xd4d8de, glow: 0xfff0fa, night: 0.88, day: 0.05 });
  const steel = solid(b, 0x4a4e58, 0.45, 0.5);
  hang(b, placed(solidWords("Harrah's", HARRAHS_FONT, 11, 4, 0.9), ...at(0, gy + 0.3, 4.3), WEST), silver, steel);
  put(gold, new THREE.CylinderGeometry(0.09, 0.09, 4.4, 6), -3.2, gy, 2.6);
  for (const u of [-3, 0, 3]) strutTo(gold, at(u, gy, 4.4), at(u * 0.7, gy, 3));
  const colors: [number, number][] = [[0x3f9fd8, 0x4ab8ff], [0xc24a9a, 0xff5ac0], [0xd8b03a, 0xffc83a], [0xc8402e, 0xff5a3a], [0xe0c04a, 0xffe07a]];
  colors.forEach(([color, glow], i) => {
    const a = Math.PI / 2 + (2 - i) * 0.36;
    const face = letterFace(b, { color, glow, night: 0.9, day: 0.1 });
    const l = placed(solidShape('star', 2, 2, 0.4, star, 96), ...at(-Math.cos(a) * 5.4, gy + Math.sin(a) * 5.1, 1.4), WEST);
    hang(b, l, face, steel);
    strutTo(gold, at(-Math.cos(a) * 5.2, gy + Math.sin(a) * 4.9, 1.2), at(-Math.cos(a) * 3.6, gy + Math.sin(a) * 3.6, 0.8));
  });

  // the jesters, sitting back to back against the crest, trumpets up
  for (const s of [-1, 1]) jester(gold, at, s);

  cream.mesh(b, glowing(b, 0xf1ece0, 0xffdcb0, 0.3), true);
  gold.mesh(b, glowing(b, 0xd6a23a, 0xffb545, 0.5, 0.04), true);
  lamp.mesh(b, glowing(b, 0xfff0cc, 0xffdc8a, 0.95, 0.2));

  // the screen in the arch
  const stage = led(b, {
    w: 26.4, h: 8.3, px: 26, hold: 8,
    pages: [
      show({ bg: ['#0d1a5c', '#1a0a3a'], art: 'singer', ink: '#8ad0ff', head: ['DONNY'], sub: 'OSMOND, LIVE ON STAGE', font: "300 #px 'Century Gothic', 'Segoe UI Light', 'Segoe UI', sans-serif", move: 'rays', change: 'rise' }),
      { move: 'sparkle', change: 'wipe', paint: (g, w, h) => {
        const f = g.createLinearGradient(0, 0, w, h);
        f.addColorStop(0, '#8a1a6a');
        f.addColorStop(1, '#d8541c');
        g.fillStyle = f;
        g.fillRect(0, 0, w, h);
        type(g, 'CARNAVAL COURT', w / 2, h * 0.52, w * 0.62, h * 0.2, "900 #px 'Arial Black', 'Segoe UI', sans-serif", '#ffe27a');
        type(g, 'BARS AND BANDS OUTSIDE', w / 2, h * 0.76, w * 0.62, h * 0.1, "700 #px 'Segoe UI', sans-serif", '#ffffff');
      } },
      show({ bg: ['#7a0f14', '#1c0406'], art: 'cards', ink: '#ffffff', head: ['CASINO'], sub: 'OPEN ALL NIGHT', move: 'flow', change: 'blinds' }),
    ],
  });
  const arch = new THREE.Shape();
  arch.moveTo(13.2, 0).absellipse(0, 0, 13.2, 8.3, 0, Math.PI, false).closePath();
  const pane = new THREE.ShapeGeometry(arch, 24);
  const p = pane.getAttribute('position');
  const uv = pane.getAttribute('uv');
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 26.4 + 0.5, p.getY(i) / 8.3);
  pane.rotateY(WEST);
  pane.translate(...at(0, 9.2, 0.7));
  stage.on(pane);
}

function strutTo(p: Pile, a: readonly [number, number, number], c: readonly [number, number, number]): void {
  p.bar(new THREE.Vector3(...a), new THREE.Vector3(...c), 0.09);
}

/** A jester half lying on the crest: cap with bells, body, knee up, a long trumpet. */
function jester(p: Pile, at: (u: number, y: number, o: number) => [number, number, number], s: number): void {
  const v = (u: number, y: number, o = 1): THREE.Vector3 => new THREE.Vector3(...at(s * u, y, o));
  const ball = (u: number, y: number, r: number, o = 1): void => p.add(new THREE.SphereGeometry(r, 9, 7), ...at(s * u, y, o));
  const limb = (a: [number, number], c: [number, number], r: number, o = 1): void => p.bar(v(...a, o), v(...c, o), r, 7);
  ball(6.5, 25.2, 0.85);
  limb([6.5, 25.2], [6, 27], 0.62);
  ball(5.9, 27.1, 0.6);
  ball(5.8, 28.2, 0.5);
  // cap: two horns with a bell each
  limb([5.8, 28.5], [5, 29.3], 0.24);
  limb([5.8, 28.5], [6.5, 29.4], 0.24);
  ball(5, 29.4, 0.16);
  ball(6.6, 29.5, 0.16);
  // legs
  limb([6.7, 25.2], [8.3, 26], 0.36);
  limb([8.3, 26], [8.9, 24.2], 0.28);
  limb([6.7, 25], [8.7, 24.1], 0.36, 1.5);
  limb([8.7, 24.1], [10.1, 23.4], 0.27, 1.5);
  // arms to the trumpet, which points out and up
  limb([6.2, 27], [7.2, 27.6], 0.22, 1.5);
  limb([6, 27], [6.9, 28], 0.22);
  limb([6.1, 28], [9.3, 29], 0.12, 1.4);
  p.add(new THREE.ConeGeometry(0.62, 1.2, 12, 1, true), ...at(s * 9.7, 29.12, 1.4), 0, WEST, s * (Math.PI / 2 + 0.3));
}
