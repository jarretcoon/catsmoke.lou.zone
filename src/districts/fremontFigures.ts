// Vegas Vic on the mall (fremontFronts.ts) and Vegas Vickie in Circa's lobby (insideFremontMore.district.ts), drawn from photographs as the sheet-metal and neon signs they are: a cabinet half a
// metre deep cut to their outline, the features standing proud of it on both faces, and neon tubing along every edge that lights at night.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import type { WorldBuilder } from '../world/builder.ts';
import type { MallFrame } from './fremontCanopy.ts';
import { adopt } from './s1Welcome.ts';

/** A piece of a figure: how far proud it stands, its paint, the neon along its edge (or none), and its outline as x, y shares (y from the top). */
type Piece = readonly [layer: 0 | 1 | 2 | 3, paint: number, neon: number | null, outline: readonly number[]];

/** A round piece, as an outline. */
const oval = (x: number, y: number, rx: number, ry: number, n = 16): number[] => Array.from({ length: n }, (_, i) => [x + rx * Math.cos((2 * Math.PI * i) / n), y + ry * Math.sin((2 * Math.PI * i) / n)]).flat();
const bar = (x0: number, y0: number, x1: number, y1: number): number[] => [x0, y0, x1, y0, x1, y1, x0, y1];

const SKIN = 0xeeb088;
const SHIRT = 0xe8741c;
const JEANS = 0x24489c;
const RED = 0xd41c1c;
const HAT = 0xeee6cc;
const LEATHER = 0x70381a;
const INK = 0x1a1414;
const WHITE = 0xf4f2ec;
const GOLD = 0xe8b830;

/** Vic: the tall cowboy, hat pushed back, cigarette in his mouth, thumb over his shoulder. */
const VIC: readonly Piece[] = [
  [0, JEANS, 0x48a8ff, [0.3, 0.58, 0.7, 0.58, 0.72, 0.74, 0.7, 0.91, 0.55, 0.91, 0.53, 0.72, 0.5, 0.66, 0.47, 0.72, 0.45, 0.91, 0.3, 0.91, 0.28, 0.74]],
  [0, LEATHER, 0xffa030, [0.3, 0.9, 0.45, 0.9, 0.45, 0.975, 0.16, 0.975, 0.22, 0.945, 0.3, 0.935]],
  [0, LEATHER, 0xffa030, [0.55, 0.9, 0.7, 0.9, 0.7, 0.935, 0.78, 0.945, 0.84, 0.975, 0.55, 0.975]],
  [0, SHIRT, 0xffd030, [0.31, 0.3, 0.44, 0.285, 0.56, 0.285, 0.7, 0.3, 0.74, 0.4, 0.69, 0.57, 0.31, 0.57, 0.27, 0.42]],
  [0, SHIRT, 0xffd030, [0.31, 0.3, 0.16, 0.41, 0.11, 0.52, 0.16, 0.565, 0.31, 0.555, 0.31, 0.525, 0.22, 0.51, 0.29, 0.41]],
  [0, SHIRT, 0xffd030, [0.7, 0.3, 0.93, 0.39, 0.99, 0.37, 0.96, 0.25, 0.86, 0.245, 0.87, 0.335, 0.73, 0.36]],
  [0, SKIN, 0xff8a70, oval(0.905, 0.228, 0.075, 0.028)],
  [0, SKIN, 0xff8a70, [0.89, 0.215, 0.79, 0.163, 0.815, 0.145, 0.95, 0.21]],
  [0, SKIN, 0xff8a70, oval(0.5, 0.215, 0.155, 0.072, 20)],
  [1, RED, 0xff4040, [0.36, 0.272, 0.5, 0.292, 0.64, 0.272, 0.57, 0.315, 0.61, 0.375, 0.5, 0.335, 0.44, 0.318]],
  [1, HAT, 0xffffff, [0.3, 0.16, 0.29, 0.075, 0.37, 0.03, 0.5, 0.055, 0.63, 0.03, 0.71, 0.075, 0.7, 0.16]],
  [2, HAT, 0xffffff, [0.12, 0.135, 0.3, 0.145, 0.5, 0.138, 0.7, 0.145, 0.88, 0.13, 0.8, 0.17, 0.5, 0.184, 0.2, 0.17]],
  [2, RED, null, bar(0.295, 0.11, 0.705, 0.133)],
  [1, INK, null, oval(0.44, 0.207, 0.022, 0.008, 8)],
  [1, INK, null, oval(0.57, 0.207, 0.022, 0.008, 8)],
  [1, INK, null, [0.39, 0.192, 0.48, 0.188, 0.48, 0.195, 0.39, 0.199]],
  [1, INK, null, [0.53, 0.188, 0.62, 0.192, 0.62, 0.199, 0.53, 0.195]],
  [1, RED, 0xff4040, [0.41, 0.248, 0.5, 0.254, 0.59, 0.246, 0.55, 0.266, 0.46, 0.267]],
  [3, WHITE, 0xffffff, [0.56, 0.253, 0.86, 0.272, 0.858, 0.283, 0.56, 0.264]],
  [3, 0xff6a20, 0xff6a20, bar(0.855, 0.27, 0.89, 0.285)],
  [1, INK, null, bar(0.31, 0.56, 0.69, 0.593)],
  [2, GOLD, 0xffe080, bar(0.44, 0.555, 0.56, 0.598)],
  // the checks of his shirt
  ...[0.34, 0.4, 0.46, 0.52].map((y): Piece => [1, 0xffc83a, null, bar(0.32, y, 0.69, y + 0.007)]),
  ...[0.38, 0.48, 0.6].map((x): Piece => [2, 0xb8380e, null, bar(x, 0.375, x + 0.018, 0.55)]),
];

/** Vickie: seated, hand to her hat, one knee up and the other leg kicked out straight. */
export const VICKIE: readonly Piece[] = [
  [0, 0xf2c838, 0xffd040, [0.11, 0.2, 0.37, 0.18, 0.42, 0.29, 0.39, 0.4, 0.33, 0.36, 0.31, 0.28, 0.17, 0.3, 0.15, 0.38, 0.09, 0.31]],
  [1, SKIN, 0xff9a80, oval(0.245, 0.265, 0.08, 0.095, 18)],
  [1, WHITE, 0xffffff, [0.14, 0.17, 0.13, 0.05, 0.19, 0.02, 0.24, 0.06, 0.3, 0.015, 0.35, 0.05, 0.35, 0.16]],
  [2, WHITE, 0xffffff, [0.04, 0.14, 0.15, 0.165, 0.35, 0.14, 0.45, 0.11, 0.4, 0.185, 0.24, 0.205, 0.08, 0.19]],
  [2, INK, null, oval(0.21, 0.245, 0.013, 0.012, 8)],
  [2, INK, null, oval(0.28, 0.24, 0.013, 0.012, 8)],
  [2, RED, 0xff3050, [0.2, 0.31, 0.245, 0.298, 0.29, 0.305, 0.245, 0.34]],
  [1, SKIN, 0xff9a80, [0.19, 0.4, 0.06, 0.32, 0.07, 0.19, 0.11, 0.18, 0.11, 0.29, 0.22, 0.355]],
  [0, WHITE, 0x70b0ff, [0.18, 0.36, 0.33, 0.36, 0.4, 0.5, 0.37, 0.61, 0.22, 0.61, 0.16, 0.48]],
  ...[0.42, 0.49, 0.56].map((y): Piece => [1, 0x2868c8, null, bar(0.19, y, 0.365, y + 0.028)]),
  [2, SKIN, 0xff9a80, [0.33, 0.38, 0.45, 0.52, 0.43, 0.68, 0.395, 0.67, 0.405, 0.54, 0.3, 0.45]],
  [1, SKIN, 0xff9a80, [0.33, 0.62, 0.55, 0.4, 0.61, 0.45, 0.45, 0.7]],
  [1, SKIN, 0xff9a80, [0.55, 0.4, 0.61, 0.45, 0.54, 0.74, 0.48, 0.73]],
  [2, WHITE, 0xff3040, [0.475, 0.69, 0.55, 0.71, 0.535, 0.85, 0.59, 0.93, 0.45, 0.93, 0.455, 0.81]],
  [1, SKIN, 0xff9a80, [0.39, 0.64, 0.74, 0.53, 0.75, 0.62, 0.43, 0.75]],
  [2, WHITE, 0xff3040, [0.72, 0.52, 0.85, 0.5, 0.96, 0.43, 0.995, 0.5, 0.91, 0.6, 0.735, 0.635]],
  [3, RED, null, [0.76, 0.515, 0.8, 0.508, 0.815, 0.615, 0.775, 0.625]],
  [2, RED, 0xff3040, [0.19, 0.58, 0.39, 0.58, 0.53, 0.71, 0.48, 0.77, 0.44, 0.72, 0.4, 0.8, 0.355, 0.73, 0.3, 0.8, 0.25, 0.73, 0.17, 0.76]],
  [3, 0x2868c8, null, [0.2, 0.64, 0.45, 0.65, 0.47, 0.68, 0.2, 0.67]],
  [3, GOLD, null, bar(0.19, 0.59, 0.4, 0.615)],
];

/** One sign: its pieces cut out half a metre deep, the neon along both faces of each edge. It stands in the x-y plane of `stand`, its foot at the middle. */
export function putFigure(merger: Merger, pieces: readonly Piece[], stand: THREE.Matrix4, wide: number, high: number, paint: (color: number) => THREE.Material, neon: (color: number) => THREE.Material): void {
  const put = (g: THREE.BufferGeometry, m: THREE.Material): void => {
    g.applyMatrix4(stand);
    merger.add(g, m);
  };
  for (const [layer, color, tube, outline] of pieces) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < outline.length; i += 2) pts.push(new THREE.Vector2((outline[i] - 0.5) * wide, (1 - outline[i + 1]) * high));
    const depth = 0.4 + layer * 0.09;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    put(g, paint(color));
    if (tube === null) continue;
    for (const z of [-depth / 2 - 0.03, depth / 2 + 0.03]) {
      for (let i = 0; i < pts.length; i++) {
        const [a, c] = [pts[i], pts[(i + 1) % pts.length]];
        const len = a.distanceTo(c);
        if (len < 0.02) continue;
        const rod = new THREE.CylinderGeometry(0.035, 0.035, len + 0.05, 4, 1, true);
        rod.rotateZ(Math.atan2(c.y - a.y, c.x - a.x) - Math.PI / 2).translate((a.x + c.x) / 2, (a.y + c.y) / 2, z);
        put(rod, neon(tube));
      }
    }
  }
}

export function buildFigures(b: DistrictBuilder, f: MallFrame, places: { readonly vic: readonly [s: number, t: number] }): void {
  const merger = new Merger();
  const paints = new Map<number, THREE.MeshStandardMaterial>();
  const tubes = new Map<number, THREE.MeshStandardMaterial>();
  const paint = (color: number): THREE.MeshStandardMaterial => {
    let m = paints.get(color);
    if (!m) {
      m = b.res.material(new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2, emissive: color, emissiveIntensity: 0 }));
      b.nightGlow(m, 0, color === INK ? 0 : 0.3);
      paints.set(color, m);
    }
    return m;
  };
  const neon = (color: number): THREE.MeshStandardMaterial => {
    let m = tubes.get(color);
    if (!m) {
      m = b.res.material(new THREE.MeshStandardMaterial({ color: 0xdde4ea, roughness: 0.2, metalness: 0.4, emissive: color, emissiveIntensity: 0.12 }));
      b.nightGlow(m, 0.12, 1.05);
      tubes.set(color, m);
    }
    return m;
  };
  const figure = (pieces: readonly Piece[], s: number, t: number, wide: number, y0: number, high: number): void => {
    // the figure stands across the mall, so that it is seen coming along it from either end
    const stand = f.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(s, y0, t)).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
    putFigure(merger, pieces, stand, wide, high, paint, neon);
  };
  figure(VIC, places.vic[0], places.vic[1], 4.8, 5.4, 12);
  adopt(b, merger.flush(b as WorldBuilder));
}
