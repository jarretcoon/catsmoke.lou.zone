// The bottles behind every bar: eight shapes a bar really has (a wine, a tall vodka, a square bourbon, a round cognac, a champagne with its foil…), each with a
// neck, a cap and a paper label. They stand on lit shelves, so they are unlit colour: bright at the foot where the shelf shines through the glass, darker at the
// shoulder, with a streak of light down two sides. Drawn in one with the other glowing parts of a room, 90 triangles a bottle.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

interface Shape {
  /** Outline from the foot up: how far out, how high, both as parts of the bottle's height. */
  readonly line: readonly (readonly [out: number, up: number])[];
  readonly label: readonly [from: number, to: number];
  readonly cap: number;
  readonly paper: number;
  readonly sides: 4 | 8;
}

const SHAPES: readonly Shape[] = [
  { line: [[0.125, 0], [0.125, 0.58], [0.05, 0.74], [0.045, 0.94]], label: [0.18, 0.46], cap: 0x5a1420, paper: 0xf0e8d2, sides: 8 }, // wine
  { line: [[0.12, 0], [0.12, 0.7], [0.055, 0.8], [0.05, 0.93]], label: [0.2, 0.55], cap: 0xd8dce4, paper: 0xe8f0fa, sides: 8 }, // vodka
  { line: [[0.17, 0], [0.17, 0.6], [0.06, 0.72], [0.06, 0.9]], label: [0.12, 0.48], cap: 0x14100e, paper: 0x1c1814, sides: 4 }, // bourbon, square, a black label
  { line: [[0.1, 0], [0.21, 0.12], [0.22, 0.34], [0.06, 0.58], [0.05, 0.9]], label: [0.18, 0.32], cap: 0xc8a048, paper: 0xe8d090, sides: 8 }, // cognac
  { line: [[0.15, 0], [0.15, 0.52], [0.07, 0.66], [0.055, 0.92]], label: [0.14, 0.42], cap: 0xb02a2a, paper: 0xf4f0e4, sides: 8 }, // rum
  { line: [[0.13, 0], [0.13, 0.46], [0.045, 0.76], [0.045, 0.8]], label: [0.14, 0.36], cap: 0xd8b04a, paper: 0xf0dca0, sides: 8 }, // champagne, foil down its neck
  { line: [[0.16, 0], [0.14, 0.5], [0.07, 0.62], [0.065, 0.88]], label: [0.16, 0.4], cap: 0x8a6a44, paper: 0xf4ecd8, sides: 4 }, // tequila, a cork
  { line: [[0.09, 0], [0.09, 0.74], [0.05, 0.84], [0.045, 0.95]], label: [0.24, 0.5], cap: 0x2a2a30, paper: 0xc8203a, sides: 8 }, // a liqueur, slim
];

const cache = new Map<string, THREE.BufferGeometry>();
const paint = new THREE.Color();
const white = new THREE.Color(1, 1, 1);

/** A ring of `n` sides from `lower` to `upper`; `shade(side, 0 | 1)` gives each corner its colour. */
function rings(line: readonly (readonly [number, number])[], n: number, h: number, shade: (side: number, up: number) => THREE.Color): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  const turn = n === 4 ? Math.PI / 4 : 0;
  for (const [out, up] of line) for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 + turn;
    const c = shade(i % n, up);
    pos.push(Math.sin(a) * out * h, up * h, Math.cos(a) * out * h);
    nor.push(Math.sin(a), 0, Math.cos(a));
    col.push(c.r, c.g, c.b);
  }
  for (let r = 0; r < line.length - 1; r++) for (let i = 0; i < n; i++) {
    const a = r * (n + 1) + i, b = a + n + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function build(kind: number, glass: number): THREE.BufferGeometry {
  const s = SHAPES[kind];
  const n = s.sides;
  const body = rings(s.line, n, 1, (side, up) => {
    paint.setHex(glass).multiplyScalar(1.05 - 0.75 * up);
    return side === 1 || side === n / 2 + 1 ? paint.lerp(white, 0.38) : paint;
  });
  const wide = Math.max(...s.line.filter(([, up]) => up <= s.label[1]).map(([out]) => out));
  const label = rings([[wide * 1.03, s.label[0]], [wide * 1.03, s.label[1]]], n, 1, (side) => paint.setHex(s.paper).multiplyScalar(side === 1 || side === n / 2 + 1 ? 0.85 : 0.6));
  const neck = s.line[s.line.length - 1];
  const from = kind === 5 ? 0.62 : neck[1] - 0.01; // the foil goes well down a champagne's neck
  const cap = rings([[neck[0] * (kind === 5 ? 2 : 1.25), from], [neck[0] * 1.25, 1], [0, 1]], n, 1, (side) => paint.setHex(s.cap).multiplyScalar(side === 1 ? 1.1 : 0.7));
  const g = mergeGeometries([body, label, cap], false)!;
  for (const p of [body, label, cap]) p.dispose();
  return g;
}

/** The bottle that stands at (x, y, z), foot at its own origin, `h` high at most: its shape is taken from where it stands. Its colours are its own. */
export function bottleGeometry(glass: number, x: number, y: number, z: number, h: number): { shape: THREE.BufferGeometry; turn: number } {
  const at = Math.abs(Math.round(x * 53 + y * 97 + z * 71));
  const kind = (at * 7 + (glass % 13)) % SHAPES.length;
  const key = `${kind}|${glass}`;
  let g = cache.get(key);
  if (!g) cache.set(key, (g = build(kind, glass)));
  // no two the same height, and none above its shelf
  const tall = h * (0.86 + ((at * 3) % 5) * 0.035);
  return { shape: g.clone().scale(tall, tall, tall), turn: (at % 12) * 0.52 };
}
