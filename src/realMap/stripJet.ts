// The jet of the sightseeing flight on `?map=real` (stripFlight.ts flies it): a 737-800 at its real size, 39.5 m long and 35.8 m from tip to tip, in the paint of
// an airline that does not exist. Its origin is on the ground between the main wheels, the nose towards +z, so it lifts its nose about its wheels.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, fitText } from '../world/themedKit';
import { type Pose, WHEELBASE_M } from './flightPath.ts';

type V2 = readonly [number, number];

/** The hull, from nose to tail: where along it, the middle's height, half its width and half its height. */
const HULL: ReadonlyArray<readonly [z: number, y: number, rx: number, ry: number]> = [
  [19.55, 2.72, 0.03, 0.03], [19.45, 2.73, 0.27, 0.24], [19.2, 2.76, 0.52, 0.47], [18.8, 2.82, 0.79, 0.74], [18.3, 2.9, 1.04, 1.02], [17.7, 3.01, 1.26, 1.3], [17, 3.12, 1.47, 1.55], [16.2, 3.21, 1.64, 1.76], [15.2, 3.27, 1.78, 1.91], [14, 3.3, 1.86, 1.99], [12.6, 3.3, 1.88, 2.01],
  [6, 3.3, 1.88, 2.01], [0, 3.3, 1.88, 2.01], [-7, 3.3, 1.88, 2.01], [-9, 3.34, 1.86, 1.97], [-11, 3.46, 1.75, 1.83], [-13, 3.65, 1.52, 1.6], [-15, 3.89, 1.18, 1.27], [-17, 4.14, 0.78, 0.9], [-18.7, 4.34, 0.42, 0.52], [-19.9, 4.47, 0.16, 0.22],
];
const NOSE = 19.6;
const TAIL = -20;
const LOW = 1.2;
const HIGH = 5.4;
/** The windows' middles over the ground, and how far apart. */
const WINDOW_Y = 3.78;
const WINDOW_STEP = 0.508;

/** The picture: a side of the hull each in the first two rows, the fin in the third; the corner is white, for what is only coloured. */
const TEX = { w: 2560, h: 1024, side: 256, fin: 512 } as const;
const PAINT = { white: '#f6f4ef', plum: '#3a1650', pink: '#e8357e', orange: '#ff8a2a', gold: '#ffc53c' } as const;

const px = (z: number, port: boolean): number => ((port ? NOSE - z : z - TAIL) / (NOSE - TAIL)) * TEX.w;
const py = (y: number): number => ((HIGH - y) / (HIGH - LOW)) * TEX.side;

/** A cat's head with a cigarette in his mouth, the smoke going back over his ear. */
function emblem(g: CanvasRenderingContext2D, x: number, y: number, s: number, ink: string, eye: string): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(-0.86, -0.98);
  g.quadraticCurveTo(-0.5, -0.86, -0.3, -0.6);
  g.quadraticCurveTo(0, -0.68, 0.3, -0.6);
  g.quadraticCurveTo(0.5, -0.86, 0.86, -0.98);
  g.quadraticCurveTo(0.98, -0.4, 0.86, 0.04);
  g.bezierCurveTo(0.8, 0.52, 0.36, 0.76, 0, 0.76);
  g.bezierCurveTo(-0.36, 0.76, -0.8, 0.52, -0.86, 0.04);
  g.quadraticCurveTo(-0.98, -0.4, -0.86, -0.98);
  g.fill();
  g.fillStyle = eye;
  for (const k of [-1, 1]) {
    g.beginPath();
    g.ellipse(k * 0.38, -0.08, 0.17, 0.11, k * 0.22, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.moveTo(-0.1, 0.2);
  g.lineTo(0.1, 0.2);
  g.lineTo(0, 0.31);
  g.fill();
  // the cigarette and its smoke
  g.strokeStyle = '#ffffff';
  g.lineCap = 'round';
  g.lineWidth = 0.1;
  g.beginPath();
  g.moveTo(0.1, 0.47);
  g.lineTo(0.74, 0.6);
  g.stroke();
  g.strokeStyle = PAINT.orange;
  g.beginPath();
  g.moveTo(0.78, 0.61);
  g.lineTo(0.84, 0.62);
  g.stroke();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 0.07;
  g.beginPath();
  g.moveTo(0.92, 0.5);
  g.bezierCurveTo(1.3, 0.2, 0.86, -0.1, 1.16, -0.44);
  g.bezierCurveTo(1.38, -0.7, 1.06, -0.9, 1.22, -1.2);
  g.stroke();
  g.restore();
}

function paintSide(g: CanvasRenderingContext2D, port: boolean): void {
  const X = (z: number): number => px(z, port);
  const shape = (pts: readonly V2[], c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    pts.forEach(([z, y], i) => (i ? g.lineTo(X(z), py(y)) : g.moveTo(X(z), py(y))));
    g.fill();
  };
  g.fillStyle = PAINT.white;
  g.fillRect(0, 0, TEX.w, TEX.side);
  // the belly, and the sunset that climbs over the tail
  const sweep = (z0: number, low: number, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(X(17.5), py(LOW));
    g.quadraticCurveTo(X(12), py(low), X(4), py(low));
    g.quadraticCurveTo(X(z0), py(low), X(z0 - 7), py(HIGH + 0.4));
    g.lineTo(X(TAIL), py(HIGH + 0.4));
    g.lineTo(X(TAIL), py(LOW));
    g.fill();
  };
  sweep(-3.4, 2.62, PAINT.gold);
  sweep(-4.4, 2.52, PAINT.orange);
  sweep(-5.8, 2.38, PAINT.pink);
  sweep(-7.8, 2.2, PAINT.plum);
  // the name, behind the front door
  g.fillStyle = PAINT.plum;
  fitText(g, 'LOU AIR', X(9.4), py(4.52), 74, 460, "Georgia, 'Times New Roman', serif", '900 italic');
  g.fillStyle = PAINT.gold;
  fitText(g, 'N711LV', X(-14.6), py(4.35), 24, 120, 'Arial, sans-serif', '700');
  // panel lines, doors
  g.strokeStyle = 'rgba(60,60,70,0.28)';
  g.lineWidth = 1;
  for (const z of [16.2, 12.6, 7.8, 3.4, -1.8, -7, -12]) {
    g.beginPath();
    g.moveTo(X(z), 0);
    g.lineTo(X(z), TEX.side);
    g.stroke();
  }
  const door = (z: number, y: number, w: number, h: number, c = 'rgba(50,50,62,0.75)'): void => {
    g.strokeStyle = c;
    g.lineWidth = 2.5;
    g.beginPath();
    g.roundRect(X(z) - (w / 2) * 64.6, py(y + h), w * 64.6, h * 61, 9);
    g.stroke();
  };
  door(14.7, 2.72, port ? 0.92 : 0.8, 1.83);
  door(-12.3, 2.86, 0.8, 1.75, 'rgba(255,255,255,0.7)');
  for (const z of [1.55, 0.53]) door(z, 3.4, 0.54, 0.96);
  if (!port) for (const z of [10.4, -6.4]) door(z, 1.62, 1.22, 0.9);
  // the frames of the windows (the glass is a mesh of its own, lit at night)
  g.fillStyle = 'rgba(120,120,132,0.7)';
  for (const z of windows()) {
    g.beginPath();
    g.roundRect(X(z) - 11, py(WINDOW_Y + 0.23), 22, 28, 9);
    g.fill();
  }
  // the cockpit's: the front one meets the other side's on the nose
  shape([[18.95, 3.62], [17.62, 3.62], [17.7, 4.32], [18.95, 4.4]], '#10141c');
  shape([[17.52, 3.62], [16.96, 3.66], [16.98, 4.18], [17.6, 4.3]], '#10141c');
  shape([[16.88, 3.68], [16.42, 3.78], [16.46, 4.08], [16.9, 4.16]], '#10141c');
  shape([[18.95, 3.98], [17.66, 3.98], [17.68, 4.03], [18.95, 4.03]], '#1d2430');
}

function* windows(): Generator<number> {
  for (let z = 13.4; z > -11.3; z -= WINDOW_STEP) yield z;
}

const skin = (): THREE.CanvasTexture => canvasTex(TEX.w, TEX.h, (g) => {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, TEX.w, TEX.h);
  for (const [i, port] of [true, false].entries()) {
    g.save();
    g.translate(0, i * TEX.side);
    g.beginPath();
    g.rect(0, 0, TEX.w, TEX.side);
    g.clip();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    paintSide(g, port);
    g.restore();
  }
  // the fin: 8.6 m of its height and 13 m along, to 512 x 773
  const y0 = 2 * TEX.side;
  const sky = g.createLinearGradient(0, y0 + TEX.fin, 260, y0);
  sky.addColorStop(0, PAINT.plum);
  sky.addColorStop(0.55, '#5a1c66');
  sky.addColorStop(1, PAINT.pink);
  g.fillStyle = sky;
  g.fillRect(0, y0, 774, TEX.fin);
  emblem(g, 545, y0 + 292, 84, PAINT.gold, PAINT.plum);
});
const finUv = (z: number, y: number): V2 => [((-8 - z) / 13) * 774 / TEX.w, 1 - (2 * TEX.side + ((13.2 - y) / 8.6) * TEX.fin) / TEX.h];
const WHITE_UV: V2 = [0.95, 0.1];

const tone = new THREE.Color();
/** `g` in one colour, at the white corner of the picture (or as `uv` says for each of its points). */
function tint(g: THREE.BufferGeometry, hex: number, uv?: (x: number, y: number, z: number) => V2): THREE.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(n.attributes)) if (name !== 'position' && name !== 'normal') n.deleteAttribute(name);
  tone.setHex(hex);
  const p = n.attributes.position;
  const c = new Float32Array(p.count * 3);
  const t = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    c.set([tone.r, tone.g, tone.b], i * 3);
    t.set(uv ? uv(p.getX(i), p.getY(i), p.getZ(i)) : WHITE_UV, i * 2);
  }
  n.setAttribute('color', new THREE.BufferAttribute(c, 3));
  n.setAttribute('uv', new THREE.BufferAttribute(t, 2));
  return n;
}
const merge = (l: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(l, false) as THREE.BufferGeometry;
const box = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** One side of the hull. */
function hullSide(port: boolean): THREE.BufferGeometry {
  const k = port ? 1 : -1;
  const n = 18;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  HULL.forEach(([z, y, rx, ry], i) => {
    const a = HULL[Math.max(0, i - 1)];
    const b = HULL[Math.min(HULL.length - 1, i + 1)];
    const slope = (b[3] - a[3]) / (a[0] - b[0]);
    for (let j = 0; j <= n; j++) {
      const t = (Math.PI * j) / n;
      const [s, c] = [Math.sin(t), Math.cos(t)];
      pos.push(k * s * rx, y + c * ry, z);
      const d = Math.hypot(s, c, slope);
      nor.push((k * s) / d, c / d, slope / d);
      uv.push(px(z, port) / TEX.w, 1 - ((port ? 0 : TEX.side) + Math.min(TEX.side - 1, Math.max(1, py(y + c * ry)))) / TEX.h);
      if (i && j) {
        const [p, q, r, u] = [(i - 1) * (n + 1) + j - 1, (i - 1) * (n + 1) + j, i * (n + 1) + j - 1, i * (n + 1) + j];
        if (port) idx.push(p, q, r, q, u, r);
        else idx.push(p, r, q, q, r, u);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.setAttribute('color', new THREE.BufferAttribute(new Float32Array(flat.attributes.position.count * 3).fill(1), 3));
  return flat;
}

/** A wing's cut: where its front edge is, how long and thick it is, and how far it leans (0 lies flat, a quarter turn stands up). */
interface Cut {
  x: number;
  y: number;
  z: number;
  chord: number;
  thick: number;
  lean?: number;
}
const FOIL: readonly V2[] = [[0, 0], [0.02, 0.034], [0.08, 0.06], [0.22, 0.082], [0.42, 0.08], [0.7, 0.045], [1, 0.004], [1, -0.004], [0.7, -0.018], [0.42, -0.042], [0.22, -0.046], [0.08, -0.034], [0.02, -0.02]];
/** A wing through its cuts; `k` is -1 for the right one. */
function wing(cuts: readonly Cut[], k: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const n = FOIL.length;
  cuts.forEach((c, i) => {
    const [s, q] = [Math.sin(c.lean ?? 0), Math.cos(c.lean ?? 0)];
    FOIL.forEach(([u, t], j) => {
      const up = t * c.thick * c.chord;
      pos.push(k * (c.x - up * s), c.y + up * q, c.z - u * c.chord);
      if (i) {
        const m = (j + 1) % n;
        const [a, b, d, e] = [(i - 1) * n + j, (i - 1) * n + m, i * n + j, i * n + m];
        if (k > 0) idx.push(a, d, b, b, d, e);
        else idx.push(a, b, d, b, e, d);
      }
    });
  });
  // the end
  const last = (cuts.length - 1) * n;
  for (let j = 1; j + 1 < n; j++) idx.push(...(k > 0 ? [last, last + j + 1, last + j] : [last, last + j, last + j + 1]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const lathe = (pts: readonly V2[], seg = 26): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg).rotateX(Math.PI / 2);
const ENGINE = { x: 4.83, y: 1.62, z: 4.1 } as const;
const GREY = 0xc3c7cc;
const STEEL = 0x9aa0a8;

function airframe(): THREE.BufferGeometry {
  const g: THREE.BufferGeometry[] = [];
  for (const k of [1, -1]) {
    g.push(tint(wing([{ x: 1.2, y: 2.05, z: 6.5, chord: 8.6, thick: 1.15 }, { x: 5.9, y: 2.42, z: 3.4, chord: 5.2, thick: 1.05 }, { x: 11.4, y: 2.95, z: 0.1, chord: 3.4, thick: 0.95 }, { x: 16.4, y: 3.45, z: -2.9, chord: 1.8, thick: 0.9 }], k), GREY));
    // the winglet: round the corner, up, and one blade down
    g.push(tint(wing([{ x: 16.38, y: 3.45, z: -2.9, chord: 1.8, thick: 0.9 }, { x: 16.95, y: 3.58, z: -3.3, chord: 1.62, thick: 0.85, lean: 0.35 }, { x: 17.4, y: 4, z: -3.75, chord: 1.4, thick: 0.8, lean: 1 }, { x: 17.6, y: 4.6, z: -4.2, chord: 1.2, thick: 0.75, lean: 1.3 }, { x: 17.9, y: 6.1, z: -5.2, chord: 0.55, thick: 0.7, lean: 1.38 }], k), 0xe8357e));
    g.push(tint(wing([{ x: 17, y: 3.55, z: -3.6, chord: 1.1, thick: 0.7, lean: -0.9 }, { x: 17.5, y: 2.75, z: -4.35, chord: 0.45, thick: 0.6, lean: -1 }], k), 0xe8357e));
    // the fairing under the wing's root
    g.push(tint(new THREE.SphereGeometry(1, 18, 10).scale(1.35, 0.62, 6.6).translate(k * 0.75, 1.72, 1.2), 0x3a1650));
    // the tailplane
    g.push(tint(wing([{ x: 0.2, y: 4.7, z: -14.9, chord: 4.3, thick: 0.9 }, { x: 7.1, y: 5.3, z: -19.2, chord: 1.3, thick: 0.8 }], k), GREY));
    // the engine: the bright lip, the nacelle, the core behind it, the pylon
    const e = (h: THREE.BufferGeometry): THREE.BufferGeometry => h.translate(k * ENGINE.x, ENGINE.y, ENGINE.z);
    g.push(tint(e(lathe([[0.8, 2.7], [0.8, 3.36], [0.84, 3.5], [0.91, 3.54], [0.98, 3.44], [1.02, 3.28]])), 0xe6e9ec));
    g.push(tint(e(lathe([[1.02, 3.28], [1.08, 2.8], [1.1, 2.1], [1.06, 1.3], [0.96, 0.5], [0.84, 0], [0.8, 0]])), 0x3a1650));
    g.push(tint(e(lathe([[0.8, 0], [0.62, 0.2]])), 0x25262b));
    g.push(tint(e(lathe([[0.62, 0.4], [0.58, -0.1], [0.42, -0.7], [0.4, -0.7]])), 0x8a857d));
    g.push(tint(e(lathe([[0.4, -0.66], [0.3, -0.7], [0.02, -1.35]])), 0x57534d));
    g.push(tint(e(lathe([[0.8, 2.72], [0.02, 2.62]])), 0x17181b));
    g.push(tint(e(lathe([[0.26, 2.78], [0.2, 3.02], [0.1, 3.16], [0.01, 3.2]], 14)), 0x2b2d31));
    const pylon = new THREE.ExtrudeGeometry(new THREE.Shape(([[6.6, 2.55], [4.4, 2.9], [2.4, 2.75], [2, 2.1], [4.3, 1.9]] as V2[]).map(([z, y]) => new THREE.Vector2(z, y))), { depth: 0.3, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(k * ENGINE.x + 0.15, 0, 0);
    g.push(tint(pylon, 0xe2e3e4));
    // the flap tracks' fairings
    for (const [x, y, z] of [[4.1, 2.02, -1.3], [7.4, 2.3, -1.6], [10.2, 2.6, -2.35]]) g.push(tint(new THREE.SphereGeometry(1, 8, 6).scale(0.14, 0.2, 1.2).translate(k * x, y, z), GREY));
  }
  // the fin and its fillet
  const fin = wing([{ x: 4.9, y: 0, z: -12.3, chord: 6.6, thick: 0.75 }, { x: 12.5, y: 0, z: -18.1, chord: 1.9, thick: 0.7 }], 1).applyMatrix4(new THREE.Matrix4().set(0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1));
  const ix = fin.getIndex() as THREE.BufferAttribute; // mirrored by the swap of x and y: the triangles turn over with it
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i);
    ix.setX(i, ix.getX(i + 1));
    ix.setX(i + 1, a);
  }
  fin.computeVertexNormals();
  g.push(tint(fin, 0xffffff, (_x, y, z) => finUv(z, y)));
  const fillet = new THREE.ExtrudeGeometry(new THREE.Shape(([[-8.4, 5.2], [-14, 5.05], [-14, 7.1]] as V2[]).map(([z, y]) => new THREE.Vector2(z, y))), { depth: 0.24, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.12, 0, 0);
  g.push(tint(fillet, 0xffffff, (_x, y, z) => finUv(z, y)));
  return merge(g);
}

/** A leg, down from where it is hung, and its two wheels `apart` from the middle. */
function leg(len: number, r: number, apart: number, wide: number): THREE.BufferGeometry {
  const g = [tint(new THREE.CylinderGeometry(0.09, 0.11, len, 10).translate(0, -len / 2, 0), STEEL), tint(new THREE.CylinderGeometry(0.05, 0.05, apart * 2 + wide, 8).rotateZ(Math.PI / 2).translate(0, -len, 0), STEEL)];
  g.push(tint(new THREE.CylinderGeometry(0.045, 0.045, len * 0.9, 6).rotateX(0.5).translate(0, -len * 0.42, -len * 0.2), 0x7d838b));
  for (const s of [-1, 1]) {
    g.push(tint(new THREE.CylinderGeometry(r, r, wide, 20).rotateZ(Math.PI / 2).translate(s * apart, -len, 0), 0x17181a));
    g.push(tint(new THREE.CylinderGeometry(r * 0.5, r * 0.5, wide + 0.02, 14).rotateZ(Math.PI / 2).translate(s * apart, -len, 0), 0xb9bec4));
  }
  return merge(g);
}

/** Where Lou sits: on the right, ahead of the wing, his paws on the seat's cushion. Local metres. */
export const SEAT = [-1.36, 3.06, 9.1] as const;

/** The row he sits in, seen from the aisle: the wall with its windows, the bins, the seats. Only drawn for the view from in there. */
function cabin(): THREE.BufferGeometry {
  const g: THREE.BufferGeometry[] = [];
  const [z0, z1] = [5.9, 12.4];
  const wall = new THREE.Shape(([[z0, 2.66], [z1, 2.66], [z1, 4.42], [z0, 4.42]] as V2[]).map(([z, y]) => new THREE.Vector2(z, y)));
  for (const z of windows()) {
    if (z < z0 + 0.3 || z > z1 - 0.3) continue;
    const hole = new THREE.Path();
    const [w, h, r] = [0.165, 0.245, 0.12];
    const y = WINDOW_Y;
    hole.moveTo(z - w + r, y - h).lineTo(z + w - r, y - h).quadraticCurveTo(z + w, y - h, z + w, y - h + r).lineTo(z + w, y + h - r).quadraticCurveTo(z + w, y + h, z + w - r, y + h).lineTo(z - w + r, y + h).quadraticCurveTo(z - w, y + h, z - w, y + h - r).lineTo(z - w, y - h + r).quadraticCurveTo(z - w, y - h, z - w + r, y - h);
    wall.holes.push(hole);
    // the blind, half a hand down
    g.push(tint(box(0.02, 0.07, 0.31, -1.745, y + 0.22, z), 0xd8d4cc));
  }
  g.push(tint(new THREE.ExtrudeGeometry(wall, { depth: 0.1, bevelEnabled: false, curveSegments: 5 }).rotateY(-Math.PI / 2).translate(-1.68, 0, 0), 0xece8e0));
  g.push(tint(box(0.03, 0.1, z1 - z0, -1.66, 2.9, (z0 + z1) / 2), 0xb9b3a8));
  g.push(tint(box(3.4, 0.05, z1 - z0, -0.1, 2.66, (z0 + z1) / 2), 0x35304a));
  // the bins, their latches, the panel under them with its lamps
  g.push(tint(new THREE.CylinderGeometry(0.3, 0.3, z1 - z0, 16, 1, false).rotateX(Math.PI / 2).translate(-1.36, 4.6, (z0 + z1) / 2), 0xf2efe8));
  g.push(tint(box(0.86, 0.06, z1 - z0, -1.3, 4.36, (z0 + z1) / 2), 0xdcd7cd));
  for (let z = z0 + 0.5; z < z1; z += 1.02) g.push(tint(box(0.03, 0.05, 0.16, -1.06, 4.56, z), 0x8f8a80));
  for (const z of [7.5, 8.3, 9.1, 9.9, 10.7]) {
    for (const x of [-1.3, -0.84, -0.38]) {
      const back = z - 0.32;
      g.push(tint(box(0.43, 0.13, 0.46, x, 2.98, z), 0x4b1f63));
      g.push(tint(new THREE.BoxGeometry(0.42, 0.62, 0.11).rotateX(-0.12).translate(x, 3.44, back), 0x4b1f63));
      g.push(tint(new THREE.BoxGeometry(0.36, 0.2, 0.12).rotateX(-0.12).translate(x, 3.82, back - 0.04), 0xe8357e));
      g.push(tint(box(0.3, 0.22, 0.02, x, 3.4, back - 0.075), 0x2c2436));
      for (const s of [-1, 1]) g.push(tint(box(0.045, 0.04, 0.4, x + s * 0.23, 3.32, z), 0x2a2730));
    }
    g.push(tint(box(1.2, 0.36, 0.06, -0.84, 2.86, z), 0x6d6a70));
  }
  return merge(g);
}

/** 24 blades and the swirl on the spinner. */
function fan(): THREE.BufferGeometry {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 24; i++) g.push(tint(new THREE.BoxGeometry(0.13, 0.54, 0.02).rotateY(0.6).translate(0, 0.52, 0).rotateZ((i * Math.PI) / 12), i % 2 ? 0x767b82 : 0x5c6168));
  g.push(tint(new THREE.TorusGeometry(0.13, 0.018, 5, 14, Math.PI * 1.3).translate(0, 0, 0.34), 0xffffff));
  return merge(g);
}

function glass(): THREE.BufferGeometry {
  const g: THREE.BufferGeometry[] = [];
  for (const k of [-1, 1])
    for (const z of windows()) {
      const pane = new THREE.PlaneGeometry(0.24, 0.35);
      let i = 1;
      while (i < HULL.length - 1 && HULL[i][0] > z) i++;
      const f = (HULL[i - 1][0] - z) / (HULL[i - 1][0] - HULL[i][0]);
      const [y, rx, ry] = [1, 2, 3].map((q) => HULL[i - 1][q] + (HULL[i][q] - HULL[i - 1][q]) * f);
      const c = (WINDOW_Y - y) / ry;
      const x = rx * Math.sqrt(1 - c * c) + 0.012;
      pane.rotateX(-Math.asin(c) * 0.9).rotateY((k * Math.PI) / 2).translate(k * x, WINDOW_Y, z);
      g.push(pane.toNonIndexed());
    }
  return merge(g);
}

export interface StripJet {
  readonly group: THREE.Group;
  /** Puts it where `p` says. `inside` is the view from the seat: the hull is away and the cabin is there. */
  pose(p: Pose, dt: number, t: number, night: number, inside: boolean): void;
}

export function buildStripJet(): StripJet {
  const group = new THREE.Group();
  group.name = 'strip-flight';
  group.rotation.order = 'YXZ';
  const paint = new THREE.MeshStandardMaterial({ map: skin(), vertexColors: true, roughness: 0.38, metalness: 0.12, side: THREE.DoubleSide });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material = paint, to: THREE.Object3D = group, shadow = true): THREE.Mesh => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = shadow;
    o.receiveShadow = shadow;
    to.add(o);
    return o;
  };
  const hull = mesh(merge([hullSide(true), hullSide(false)]));
  mesh(airframe());
  const inner = mesh(cabin(), paint, group, false);
  const pane = new THREE.MeshBasicMaterial({ color: 0x1a212c });
  const panes = mesh(glass(), pane, group, false);
  // what turns: the fans
  const fg = fan();
  const fans = [1, -1].map((k) => {
    const o = mesh(fg, paint, group, false);
    o.position.set(k * ENGINE.x, ENGINE.y, ENGINE.z + 2.84);
    return o;
  });
  // the wheels: the nose's forward into the hull, the others inward into the belly
  const nose = mesh(leg(1.15, 0.34, 0.2, 0.2));
  nose.position.set(0, 1.49, WHEELBASE_M);
  const ng = leg(1.38, 0.56, 0.43, 0.36);
  const mains = [1, -1].map((k) => {
    const o = mesh(ng);
    o.position.set(k * 2.86, 1.94, 0);
    return o;
  });
  // the flaps, along the wing's back edge
  const flaps: THREE.Mesh[] = [];
  for (const k of [1, -1])
    for (const [xa, ya, za, xb, yb, zb] of [[2.1, 2.12, -1.35, 5.8, 2.34, -1.15], [6.2, 2.4, -1.15, 12, 2.95, -2.75]]) {
      const len = Math.hypot(xb - xa, zb - za);
      const at = new THREE.Group();
      at.position.set((k * (xa + xb)) / 2, (ya + yb) / 2, (za + zb) / 2);
      at.rotation.set(0, k * Math.atan2(za - zb, xb - xa), k * Math.atan2(yb - ya, xb - xa));
      group.add(at);
      flaps.push(mesh(tint(new THREE.BoxGeometry(len, 0.11, 1.15).translate(0, 0, -0.5), 0xb4b9bf), paint, at));
    }
  // the lights: red left, green right, white behind; the strobes and the red beacons
  const bulb = new THREE.SphereGeometry(0.11, 8, 6);
  const lamp = (c: number, x: number, y: number, z: number, s = 1): THREE.Mesh => {
    const o = mesh(bulb, new THREE.MeshBasicMaterial({ color: c }), group, false);
    o.position.set(x, y, z);
    o.scale.setScalar(s);
    return o;
  };
  lamp(0xff2a20, 16.9, 3.62, -3.05);
  lamp(0x20ff60, -16.9, 3.62, -3.05);
  lamp(0xffffff, 0, 4.5, -20.02, 0.8);
  const strobes = [lamp(0xffffff, 17.25, 3.7, -4.9, 1.7), lamp(0xffffff, -17.25, 3.7, -4.9, 1.7)];
  const beacons = [lamp(0xff2418, 0, 5.38, 2.4, 1.5), lamp(0xff2418, 0, 1.14, 3, 1.5)];
  const landing = [1, -1].map((k) => lamp(0xfff4d8, k * 2.0, 2.15, 6.25, 1.6));

  const day = new THREE.Color(0x1a212c);
  const warm = new THREE.Color(0xffdca0);
  return {
    group,
    pose(p, dt, t, night, inside) {
      group.position.set(p.x, p.y, p.z);
      group.rotation.set(-p.pitch, p.yaw, p.bank * 0.8);
      hull.visible = panes.visible = !inside;
      inner.visible = inside;
      pane.color.lerpColors(day, warm, night * 0.9);
      for (const f of fans) f.rotation.z += dt * (4 + p.thrust * 46);
      const down = p.gear;
      nose.visible = down > 0.03;
      nose.rotation.x = -(1 - down) * 1.75;
      mains.forEach((m, i) => {
        m.visible = down > 0.03;
        m.rotation.z = (i ? 1 : -1) * (1 - down) * 1.5;
      });
      const low = p.phase === 'landing' || p.phase === 'final' ? 1 : p.phase === 'return' ? p.gear : p.phase === 'takeoff' || p.phase === 'hold' || p.phase === 'climb' ? 0.3 * p.gear : 0;
      for (const f of flaps) {
        f.rotation.x += (-0.62 * low - f.rotation.x) * Math.min(1, dt * 0.8);
        f.position.z = f.rotation.x * 1.1;
      }
      const flash = t % 1.1;
      for (const s of strobes) s.visible = p.phase !== 'doors' && p.phase !== 'pushback' && (flash < 0.05 || (flash > 0.12 && flash < 0.17));
      for (const s of beacons) s.visible = p.phase !== 'doors' && (t + 0.4) % 1 < 0.12;
      for (const s of landing) s.visible = p.gear > 0.5 && p.phase !== 'doors' && p.phase !== 'pushback';
    },
  };
}
