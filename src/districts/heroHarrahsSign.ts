// The front Harrah's is known by, at true size: a ribbed white shell rising over the doors with rows of bulbs between the ribs, the arch with its
// show screen, a crest of scrolls and gold balls, and the great globe on its post with the name bent round it under seven stars. The gold jesters
// that once lay on the crest are gone from the photographs of 2022 and 2025, so they are not here either.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, canvasTexture, glowing, solid, throughHaze } from './heroNynyKit.ts';
import { show, type } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { Ctx } from './ledBoards.ts';
import { bent, hang, letterFace, placed, solidShape, solidWords } from './signLetters.ts';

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
  const gy = 32.6;
  const R = 5.3;
  put(cream, new THREE.CylinderGeometry(0.55, 0.55, 3, 12), 0, 26.6, 0.6);
  put(cream, new THREE.CylinderGeometry(1.1, 1.8, 0.9, 16), 0, 25.9, 0.6);
  const sea = canvasTexture(b, 512, 256, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 256);
    f.addColorStop(0, '#a3a8cf');
    f.addColorStop(0.5, '#6f72a8');
    f.addColorStop(0.62, '#4c4f8c');
    f.addColorStop(0.7, '#1f8a7c');
    f.addColorStop(1, '#0d5a50');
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
  // the name goes round the front of the globe on a ring of its own, climbing to the south, and the stars follow it over the top
  // (a wider bend than the globe's own: the whole name is read from either end of the front)
  const ring = R + 1.3;
  const BEND = 13;
  const mid = new THREE.Vector3(...at(0, gy, 0.6));
  hang(b, placed(bent(solidWords("Harrah's", HARRAHS_FONT, 14, 4.6, 0.9), BEND, 0.16), mid.x + BEND - ring, mid.y - 0.3, mid.z, WEST), silver, steel);
  /** A point `a` round from the front (south is +), `y` up from the globe's middle, `r` out from its post. */
  const about = (a: number, y: number, r: number): THREE.Vector3 => new THREE.Vector3(mid.x - Math.cos(a) * r, mid.y + y, mid.z + Math.sin(a) * r);
  for (const u of [-5.6, -2.8, 0.4, 3.2, 5.8]) {
    const a = u / BEND;
    gold.bar(new THREE.Vector3(mid.x + BEND - ring - Math.cos(a) * BEND, mid.y + u * 0.16 - 0.3, mid.z + Math.sin(a) * BEND), about(u / ring, u * 0.16 - 0.3, R - 0.6), 0.1);
  }
  const paints: [number, number][] = [[0x37a5a0, 0x3ad8cc], [0xc87ab0, 0xff6ac4], [0xe0b820, 0xffc83a], [0xccd2da, 0xf2f4ff]];
  const faces = paints.map(([color, glow]) => letterFace(b, { color, glow, night: 0.86, day: 0.1, bulbs: 0.34 }));
  // [round, up, out, paint]
  const stars: [number, number, number, number][] = [[-1.05, 1.9, 6.3, 0], [-0.95, 4, 5.4, 0], [-0.8, 5.9, 4.2, 1], [-0.35, 7.1, 3, 1], [0.6, 7.3, 2.6, 2], [1.15, 6.1, 4.2, 2], [0.35, 4.3, 5.3, 3]];
  for (const [a, y, r, k] of stars) {
    const p = about(a, y, r);
    hang(b, placed(solidShape('star', 2.9, 2.9, 0.55, star, 96), p.x, p.y, p.z, WEST - a * 0.55), faces[k], steel);
    gold.bar(p, mid.clone().lerp(p, 0.55), 0.1);
  }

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
