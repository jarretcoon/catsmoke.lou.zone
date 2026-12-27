// The airliner of the true-size map: a 737-800 at its real size (39.5 m long, 35.8 m from tip to tip), in the colours of the airlines whose counters stand in
// the two terminals. One draw call each: the paint is in the vertices, and the name on its side and the picture on its tail come out of one atlas for all of
// them (everything else looks at the atlas's white corner). Parked at the gates and passing over the field (airportPlanes.ts), and flown by Lou (flying.ts).
import * as THREE from 'three';
import { canvasTex, fitText } from '../world/themedKit';
import { Hull, box, join, tint, turned, wheel, wing } from './aircraftKit.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
interface Livery {
  readonly name: string;
  readonly font: string;
  readonly ink: string;
  readonly body: number;
  readonly belly: number;
  readonly engine: number;
  readonly tip: number;
  /** Bands that climb over the back of it, from the belly up. */
  readonly sweep?: readonly number[];
  /** A thin line along the side. */
  readonly line?: number;
  /** The fin, front edge at the left, 1 by 1. */
  readonly tail: Draw;
  /** The same for the right side of the fin, where something is written on it (one airline has that). */
  readonly tailRight?: Draw;
}
const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const fill = (g: CanvasRenderingContext2D, c: string, pts: ReadonlyArray<readonly [number, number]>): void => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};
const flat = (g: CanvasRenderingContext2D, c: string): void => {
  g.fillStyle = c;
  g.fillRect(0, 0, 1, 1);
};
const bands = (g: CanvasRenderingContext2D, from: number, list: ReadonlyArray<readonly [string, number]>, slope = 0.35): void => {
  let y = from;
  for (const [c, h] of list) {
    fill(g, c, [[0, y + slope], [1, y], [1, y + h], [0, y + h + slope]]);
    y += h;
  }
};

const spirit = (way: 1 | -1): Draw => (g) => {
  flat(g, '#f5dc12');
  g.save();
  g.translate(0.62, 0.62);
  g.scale(way * 0.0021, 0.0021);
  g.fillStyle = '#111111';
  fitText(g, 'spirit', 0, 0, 150, 320, "'Arial Black', Arial, sans-serif", 'italic 900');
  g.restore();
};
export const LIVERIES: readonly Livery[] = [
  { name: 'Southwest', font: "800 100px 'Trebuchet MS', Arial, sans-serif", ink: '#ffffff', body: 0x2c4aa6, belly: 0xc9202e, engine: 0x2c4aa6, tip: 0xc9202e, sweep: [0xffb71b, 0xe2561e], tail: (g) => (flat(g, '#2c4aa6'), bands(g, 0.42, [['#ffb71b', 0.12], ['#e2561e', 0.1], ['#c9202e', 0.6]], 0.3)) },
  { name: 'DELTA', font: "700 100px 'Arial Narrow', Arial, sans-serif", ink: '#0b1f45', body: 0xf3f4f5, belly: 0x0b1f45, engine: 0xf3f4f5, tip: 0x0b1f45, tail: (g) => (flat(g, '#0b1f45'), fill(g, '#c01933', [[0.62, 0.1], [0.9, 0.72], [0.62, 0.5], [0.34, 0.72]]), fill(g, '#8a1226', [[0.62, 0.56], [0.92, 0.8], [0.32, 0.8]])) },
  { name: 'American', font: '600 100px Arial, sans-serif', ink: '#2c3a4c', body: 0xd3d7dc, belly: 0xb9bec5, engine: 0xc6cbd1, tip: 0xc6cbd1, tail: (g) => (flat(g, '#d3d7dc'), bands(g, -0.28, [['#1d4f91', 0.13], ['#e9ecef', 0.05], ['#2f6db3', 0.12], ['#e9ecef', 0.05], ['#c3202f', 0.12], ['#e9ecef', 0.05], ['#a51a28', 0.13], ['#e9ecef', 0.05], ['#1d4f91', 0.13], ['#e9ecef', 0.05], ['#c3202f', 0.13]], 0.28)) },
  { name: 'UNITED', font: '700 100px Arial, sans-serif', ink: '#123a86', body: 0xf3f4f5, belly: 0x8fa3b8, engine: 0x123a86, tip: 0x123a86, line: 0x123a86, tail: (g) => {
    flat(g, '#123a86');
    g.strokeStyle = '#7fb2ea';
    g.lineWidth = 0.022;
    for (const r of [0.2, 0.36, 0.52, 0.7]) {
      g.beginPath();
      g.ellipse(0.72, 0.66, r, 0.46, 0, 0, Math.PI * 2);
      g.stroke();
    }
    for (const y of [0.4, 0.66, 0.9]) {
      g.beginPath();
      g.ellipse(0.72, y - 0.5, 0.9, 0.5, 0, 0.2, Math.PI - 0.2);
      g.stroke();
    }
  } },
  { name: 'spirit', font: "italic 900 100px 'Arial Black', Arial, sans-serif", ink: '#111111', body: 0xf5dc12, belly: 0xf5dc12, engine: 0xf5dc12, tip: 0xf5dc12, tail: spirit(1), tailRight: spirit(-1) },
  { name: 'allegiant', font: "700 100px 'Trebuchet MS', Arial, sans-serif", ink: '#123a6e', body: 0xf5f5f3, belly: 0xf5f5f3, engine: 0x123a6e, tip: 0xf28a1e, line: 0xf28a1e, tail: (g) => {
    flat(g, '#123a6e');
    for (const [r, c] of [[0.36, '#f28a1e'], [0.27, '#ffb52e'], [0.17, '#ffe08a']] as const) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(0.66, 0.6, r, 0, Math.PI * 2);
      g.fill();
    }
    fill(g, '#123a6e', [[0, 0.72], [1, 0.62], [1, 0.7], [0, 0.8]]);
  } },
  { name: 'FRONTIER', font: '800 100px Arial, sans-serif', ink: '#0b6236', body: 0xf3f4f3, belly: 0xf3f4f3, engine: 0x0b6236, tip: 0x0b6236, tail: (g) => (flat(g, '#0b6236'), fill(g, '#0a4c2b', [[0, 1], [0.3, 0.62], [0.46, 0.8], [0.7, 0.42], [1, 0.78], [1, 1]]), fill(g, '#e6efe9', [[0.7, 0.42], [0.82, 0.57], [0.73, 0.55], [0.68, 0.62], [0.61, 0.56]]), fill(g, '#e6efe9', [[0.3, 0.62], [0.37, 0.7], [0.29, 0.69], [0.25, 0.7]])) },
  { name: 'Alaska', font: "italic 800 100px 'Brush Script MT', 'Segoe Script', cursive", ink: '#0c2f50', body: 0xf2f4f5, belly: 0xf2f4f5, engine: 0x0c2f50, tip: 0x2f8f8a, sweep: [0x9bd04a, 0x2f8f8a, 0x0c2f50], tail: (g) => (flat(g, '#0c2f50'), bands(g, 0.62, [['#2f8f8a', 0.1], ['#9bd04a', 0.07], ['#2f8f8a', 0.05]], 0.24), fill(g, '#e8eef2', [[0.52, 0.2], [0.74, 0.16], [0.82, 0.4], [0.72, 0.56], [0.56, 0.5], [0.5, 0.34]])) },
  { name: 'jetBlue', font: "700 100px 'Trebuchet MS', Arial, sans-serif", ink: '#0b2f8a', body: 0xf3f4f6, belly: 0x0b2f8a, engine: 0x0b2f8a, tip: 0x5ab4ff, tail: (g) => {
    flat(g, '#0b2f8a');
    const c = ['#3f7fe0', '#5ab4ff', '#1f55b8', '#8fd0ff'];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i * 5 + j * 3) % 7 < 5) {
      g.fillStyle = c[(i * 3 + j * 5) % 4];
      g.fillRect(i / 7 + 0.015, j / 7 + 0.015, 0.112, 0.112);
    }
  } },
  { name: 'HAWAIIAN', font: "600 100px Georgia, 'Times New Roman', serif", ink: '#46217a', body: 0xf5f4f6, belly: 0xf5f4f6, engine: 0xf5f4f6, tip: 0xe23f8c, sweep: [0xe23f8c, 0x46217a], tail: (g) => {
    flat(g, '#46217a');
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      g.fillStyle = i % 2 ? '#f06aa8' : '#e23f8c';
      g.beginPath();
      g.ellipse(0.66 + Math.cos(a) * 0.16, 0.5 + Math.sin(a) * 0.16, 0.17, 0.11, a, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#ffd86a';
    g.beginPath();
    g.arc(0.66, 0.5, 0.055, 0, Math.PI * 2);
    g.fill();
  } },
];

/** The atlas: a row for each name, then the tails, and one white corner. */
const PIC = { w: 2048, h: 1024, row: 100, long: 1372, tail: 196 } as const;
const tailAt = (i: number): [number, number] => [1400 + (i % 3) * 204, Math.floor(i / 3) * 204 + 2];
let picture: THREE.CanvasTexture | null = null;
function atlas(): THREE.CanvasTexture {
  return (picture ??= canvasTex(PIC.w, PIC.h, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, PIC.w, PIC.h);
    LIVERIES.forEach((l, i) => {
      g.fillStyle = hex(l.body);
      g.fillRect(0, i * PIC.row, PIC.long, PIC.row);
      g.fillStyle = l.ink;
      g.font = l.font.replace('100px', '84px');
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(l.name, 24, (i + 0.52) * PIC.row, PIC.long * 0.62);
      for (const [slot, draw] of [[i, l.tail], [LIVERIES.length, l.tailRight]] as const) {
        if (!draw) continue;
        const [x, y] = tailAt(slot);
        g.save();
        g.beginPath();
        g.rect(x, y, PIC.tail, PIC.tail);
        g.clip();
        g.translate(x, y);
        g.scale(PIC.tail, PIC.tail);
        draw(g, 1, 1);
        g.restore();
      }
    });
  }));
}
export function airlinerMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas(), roughness: 0.38, metalness: 0.2 });
}

/** Lou flies one of these: where he sits, how far it reaches, and where its main wheels are, in its own numbers (the nose wheel at the origin). */
export const LINER = { seat: [0.5, 3.75, 1.7] as const, half: 1.95, nose: 4, tail: -36.6, span: 17.9, gear: -15.6 };
const HULL = new Hull([
  { z: 4.0, y: 2.86, rx: 0.02, ry: 0.02 }, { z: 3.93, y: 2.86, rx: 0.27, ry: 0.24 }, { z: 3.65, y: 2.9, rx: 0.57, ry: 0.53 }, { z: 3.1, y: 2.99, rx: 0.93, ry: 0.9 }, { z: 2.3, y: 3.14, rx: 1.29, ry: 1.31 },
  { z: 1.3, y: 3.31, rx: 1.6, ry: 1.66 }, { z: 0, y: 3.44, rx: 1.81, ry: 1.9 }, { z: -1.6, y: 3.5, rx: 1.88, ry: 2.0 }, { z: -22, y: 3.5, rx: 1.88, ry: 2.0 }, { z: -25, y: 3.58, rx: 1.8, ry: 1.9 },
  { z: -28, y: 3.84, rx: 1.5, ry: 1.58 }, { z: -31, y: 4.18, rx: 1.06, ry: 1.14 }, { z: -34, y: 4.55, rx: 0.58, ry: 0.68 }, { z: -36.6, y: 4.84, rx: 0.1, ry: 0.2 },
]);

/** The nose wheel at the origin, the nose towards +z, wheels on y = 0. */
export function airlinerGeometry(paint: number): THREE.BufferGeometry {
  const l = LIVERIES[paint];
  const h = HULL;
  const parts: THREE.BufferGeometry[] = [];
  const EDGE = 121;
  const climb = (z: number): number => (l.sweep ? Math.max(0, EDGE - Math.max(0, -17 - z) ** 1.25 * 3.6) : EDGE);
  const NZ = [[-36.6, -22, 9], [-22, -1.6, 4], [-1.6, 4.0, 9]] as const;
  for (const [z0, z1, n] of NZ) {
    parts.push(...h.both(z0, z1, 0, climb, n, 7, l.body), ...h.both(z0, z1, climb, 180, n, 5, l.belly));
  }
  l.sweep?.forEach((c, i) => parts.push(...h.both(-35, -8, (z) => Math.max(0, climb(z) - 8 * (i + 1) * Math.min(1, (-8 - z) / 9)), (z) => Math.max(0, climb(z) - 8 * i * Math.min(1, (-8 - z) / 9)), 16, 1, c, 0.012 + i * 0.002)));
  if (l.line !== undefined) parts.push(...h.both(-34, 2.6, 104, 107, 16, 1, l.line, 0.012));
  // the windscreen in six panes, a window to every row, the doors
  for (const [z0, z1, a0, a1] of [[2.32, 3.06, 2, 34], [1.72, 2.6, 37, 62], [1.12, 1.62, 47, 64]] as const) parts.push(...h.both(z0, z1, (z) => a0 + (z1 - z) * 3, a1, 2, 3, 0x10161e, 0.015));
  for (let i = 0; i < 39; i++) {
    const z = -2.4 - i * 0.62;
    if (i !== 1) parts.push(...h.both(z - 0.13, z + 0.13, 66.5, 77.5, 1, 1, 0x1b2430, 0.014));
  }
  for (const [z, w, a0, a1] of [[-0.95, 0.86, 62, 112], [-26.6, 0.8, 58, 112], [-12.8, 0.52, 58, 84], [-13.7, 0.52, 58, 84]] as const) {
    const dark = 0x6f7880;
    for (const e of [-1, 1]) parts.push(...h.both(z + (e * w) / 2 - 0.02, z + (e * w) / 2 + 0.02, a0, a1, 1, 4, dark, 0.018));
    for (const a of [a0, a1]) parts.push(...h.both(z - w / 2, z + w / 2, a - 0.6, a + 0.6, 1, 1, dark, 0.018));
  }
  // the bulge under the wings' roots
  const keel = new Hull([{ z: -6.6, y: 1.9, rx: 0.3, ry: 0.2 }, { z: -8.6, y: 1.98, rx: 1.5, ry: 0.66, n: 2.6 }, { z: -14, y: 1.98, rx: 1.95, ry: 0.78, n: 2.8 }, { z: -17.6, y: 2.0, rx: 1.6, ry: 0.7, n: 2.6 }, { z: -20.4, y: 1.95, rx: 0.4, ry: 0.3 }]);
  parts.push(...keel.both(-20.4, -6.6, 60, 180, 8, 5, l.belly));
  const metal = 0xbfc4ca;
  for (const s of [1, -1] as const) {
    parts.push(wing([{ x: 1.2, y: 2.22, z: -8.9, chord: 8.6, thick: 0.95 }, { x: 5.6, y: 2.62, z: -11.7, chord: 5.2, thick: 0.56 }, { x: 16.6, y: 3.62, z: -18.7, chord: 1.75, thick: 0.17 }], s, metal));
    parts.push(wing([{ x: 16.6, y: 3.62, z: -18.7, chord: 1.75, thick: 0.17 }, { x: 17.25, y: 3.8, z: -19.15, chord: 1.6, thick: 0.14, lean: 35 }, { x: 17.6, y: 4.4, z: -19.6, chord: 1.35, thick: 0.11, lean: 70 }, { x: 17.9, y: 6.1, z: -20.8, chord: 0.65, thick: 0.05, lean: 80 }], s, l.tip));
    for (const [x, z] of [[4.2, -16.4], [8.4, -17.6], [12.2, -19]] as const) parts.push(new THREE.SphereGeometry(1, 8, 5).scale(0.13, 0.2, 1.35).translate(s * x, 2.2 + (x - 1.2) * 0.09, z)); // the flaps' tracks
    parts.push(wing([{ x: 0.3, y: 4.72, z: -31.0, chord: 4.1, thick: 0.4 }, { x: 7.0, y: 5.4, z: -35.0, chord: 1.4, thick: 0.13 }], s, metal));
    // the engine, slung ahead of the wing
    const [ex, ey] = [s * 4.9, 1.72];
    parts.push(turned([[0.98, -7.62], [1.06, -7.9], [1.1, -8.7], [1.08, -9.9], [0.98, -11.1], [0.86, -11.6]], ex, ey, 18, l.engine));
    parts.push(turned([[0.84, -7.66], [0.9, -7.55], [0.97, -7.58], [1.03, -7.78]], ex, ey, 18, 0xd3d7db));
    parts.push(turned([[0.001, -7.75], [0.16, -7.98], [0.24, -8.25], [0.84, -8.25], [0.84, -7.66]], ex, ey, 18, 0x23262b));
    parts.push(turned([[0.85, -11.55], [0.62, -11.5], [0.56, -12.3], [0.42, -12.8], [0.2, -12.8], [0.001, -13.5]], ex, ey, 12, 0x6c665e));
    parts.push(wing([{ x: 4.9, y: 2.3, z: -8.6, chord: 6.2, thick: 0.3, lean: 90 }, { x: 4.9, y: 2.95, z: -10.4, chord: 4.6, thick: 0.26, lean: 90 }], s, l.engine));
    // the main leg and its two wheels
    parts.push(box(0.2, 1.8, 0.22, s * 2.86, 1.2, -15.6, 0xaab0b6), box(0.06, 1.1, 1.3, s * 3.2, 1.55, -15.6, l.belly), ...wheel(0.56, 0.36, s * 2.56, -15.6), ...wheel(0.56, 0.36, s * 3.16, -15.6), ...wheel(0.36, 0.2, s * 0.2, 0));
    parts.push(box(0.03, 0.9, 1.2, s * 0.48, 1.35, 0.5, l.belly));
    parts.push(new THREE.SphereGeometry(0.09, 8, 5).translate(s * 17.0, 3.72, -18.9));
  }
  parts.push(box(0.15, 1.7, 0.17, 0, 1.0, 0, 0xaab0b6), box(0.08, 0.5, 0.5, 0, 5.75, -8, l.body), box(0.05, 0.42, 0.42, 0, 1.3, -21, l.belly));
  const plain = join(parts.map((g) => (g.getAttribute('color') ? g : tint(g, metal))));
  const white = [(PIC.w - 6) / PIC.w, 6 / PIC.h];
  const n = plain.getAttribute('position').count;
  plain.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2).map((_, i) => white[i % 2]), 2));
  // the name over the windows, and the fin
  const v = (row: number): [number, number] => [1 - ((row + 1) * PIC.row - 2) / PIC.h, 1 - (row * PIC.row + 2) / PIC.h];
  const [v0, v1] = v(paint);
  const names = ([1, -1] as const).map((side) => h.patch(-15.9, -2.2, 31, 60, 6, 4, 0, { off: 0.01, side, uv: side > 0 ? [0, v0, PIC.long / PIC.w, v1] : [0, v0, PIC.long / PIC.w, v1] }));
  const FIN: ReadonlyArray<readonly [number, number]> = [[-25.4, 5.2], [-28.4, 6.1], [-29.6, 6.7], [-34.5, 12.5], [-37.1, 12.5], [-36.0, 5.0], [-34.5, 4.9]];
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape(FIN.map(([z, y]) => new THREE.Vector2(z, y))), { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 1 }).rotateY(-Math.PI / 2).translate(0.11, 0, 0);
  const [left, right] = [tailAt(paint), tailAt(l.tailRight ? LIVERIES.length : paint)];
  const [fp, fu] = [fin.getAttribute('position'), fin.getAttribute('uv') as THREE.BufferAttribute];
  for (let i = 0; i < fp.count; i++) {
    const [a, b] = [Math.min(1, Math.max(0, (-27.4 - fp.getZ(i)) / 9.8)), Math.min(1, Math.max(0, (fp.getY(i) - 4.9) / 7.7))];
    const [tx, ty] = fp.getX(i) < 0 ? right : left;
    fu.setXY(i, (tx + 2 + a * (PIC.tail - 4)) / PIC.w, 1 - (ty + 2 + (1 - b) * (PIC.tail - 4)) / PIC.h);
  }
  const drawn = [...names, fin.index ? fin.toNonIndexed() : fin].map((g) => {
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3));
    return g;
  });
  const out = mergeGeometries([plain, ...drawn], false)!;
  for (const g of [plain, ...drawn]) g.dispose();
  return out;
}
