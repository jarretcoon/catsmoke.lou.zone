// The canyon under the Adventuredome's glass, from pictures of the real one (2019 to 2023): towers of layered sandstone, boulders and dry brush, a pueblo with
// small square windows, white steel columns, and the Canyon Blaster's hot-pink track on its brackets. The rocks are carved back wherever the train comes through.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { WorldBuilder } from './builder';
import { glowMat, tileUV, vcMat, Kit } from './interiorKit';
import { canvasTex, mapLit, prng } from './themedKit';

/** Room the train wants to each side of the track, under it and over it (metres). */
const CLEAR = { side: 1.75, under: 1.1, over: 2.5 } as const;
/** The strata from the foot of a tower up. */
const STRATA = [0xb98662, 0xc89a70, 0xd6ac7c, 0xbf8a62, 0xdcb688, 0xc99068, 0xad7656, 0xd3a675] as const;
const TRACK = 0xd8327c;

/** A tower or a boulder of rock: upright columns two to four facets wide, each with its own girth and broken off at its own height, in layers that step in and out; `top` is how much of the foot is left at the top. */
function butte(r: number, h: number, top: number, seed: number, at: THREE.Vector3, track: readonly THREE.Vector3[]): THREE.BufferGeometry {
  const rnd = prng(seed * 7919);
  const around = Math.max(12, Math.round(r * 9));
  const levels = Math.max(4, Math.round(h / 0.55));
  // per facet: its column's girth and height, and whether a crack runs down beside it
  const facet: Array<{ girth: number; tall: number; crack: boolean }> = [];
  while (facet.length < around) {
    const wide = 2 + Math.floor(rnd() * 3);
    const [girth, tall] = [0.8 + rnd() * 0.34, rnd() < 0.3 ? 1 : 0.55 + rnd() * 0.42];
    for (let i = 0; i < wide && facet.length < around; i++) facet.push({ girth: girth * (i && i < wide - 1 ? 1.05 : 1), tall, crack: i === 0 });
  }
  const near = track.filter((p) => Math.hypot(p.x - at.x, p.z - at.z) < r * 1.4 + CLEAR.side);
  const ring: THREE.Vector3[][] = [];
  const colors: THREE.Color[] = [];
  let ledge = 1;
  let layer = 0;
  for (let j = 0; j <= levels; j++) {
    const t = j / levels;
    if (rnd() < 0.4) {
      ledge = 0.9 + rnd() * 0.18;
      layer++;
    }
    const wide = r * (1 + (top - 1) * t ** 0.75) * ledge;
    ring.push(facet.map((c, i) => {
      const a = (i / around) * Math.PI * 2 + (c.crack ? 0.05 : 0);
      // over its own top a column falls back to the core behind it
      const over = h > 2 && t > c.tall;
      let out = wide * (over ? 0.62 : c.girth) * (j === levels ? 0.7 : 1) + (rnd() - 0.5) * 0.16;
      const y = h * Math.min(1, t + (j && j < levels ? (rnd() - 0.5) * 0.3 : 0) / levels);
      const p = new THREE.Vector3();
      for (let step = 0; step < 24; step++) {
        p.set(at.x + Math.cos(a) * out, at.y + y, at.z + Math.sin(a) * out);
        if (!near.some((q) => p.y > q.y - CLEAR.under && p.y < q.y + CLEAR.over && Math.hypot(p.x - q.x, p.z - q.z) < CLEAR.side)) break;
        out *= 0.86;
      }
      return p.clone();
    }));
    colors.push(new THREE.Color(STRATA[(layer + seed) % STRATA.length]).multiplyScalar(0.94 + rnd() * 0.12));
  }
  const pos: number[] = [];
  const col: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, k: THREE.Color): void => {
    for (const p of [a, b, c]) {
      pos.push(p.x, p.y, p.z);
      col.push(k.r, k.g, k.b);
    }
  };
  const tone = new THREE.Color();
  for (let j = 0; j < levels; j++) for (let i = 0; i < around; i++) {
    const n = (i + 1) % around;
    tone.copy(colors[j]).multiplyScalar((0.9 + rnd() * 0.2) * (facet[n].crack && h > 2 ? 0.62 : 1));
    tri(ring[j][i], ring[j + 1][i], ring[j][n], tone);
    tri(ring[j][n], ring[j + 1][i], ring[j + 1][n], tone);
  }
  const cap = ring[levels].reduce((m, p) => m.add(p), new THREE.Vector3()).divideScalar(around);
  cap.y += 0.12 * r;
  for (let i = 0; i < around; i++) tri(ring[levels][i], cap, ring[levels][(i + 1) % around], colors[levels]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Paving the colour of the canyon: slabs with sand in the joints. Six metres to a picture. */
const paving = (): THREE.Material => mapLit(canvasTex(512, 512, (c, w, h) => {
  const rnd = prng(41);
  c.fillStyle = '#8d5f45';
  c.fillRect(0, 0, w, h);
  const tones = ['#b98a68', '#c39674', '#ad7d5c', '#be8c62', '#b58264'];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    c.fillStyle = tones[Math.floor(rnd() * tones.length)];
    c.fillRect((i * w) / 4 + 2, (j * h) / 4 + 2, w / 4 - 4, h / 4 - 4);
  }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = `rgba(${rnd() < 0.5 ? '70,38,24' : '236,204,170'},${0.05 + rnd() * 0.12})`;
    c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  c.strokeStyle = 'rgba(74,42,28,0.5)';
  c.lineWidth = 1.3;
  for (let i = 0; i < 9; i++) {
    let [x, y] = [rnd() * w, rnd() * h];
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 6; k++) c.lineTo((x += (rnd() - 0.4) * 46), (y += (rnd() - 0.5) * 46));
    c.stroke();
  }
}, true), 0.85);

/** Rocks: from the dome's middle, foot radius, height, how much is left at the top, seed. The big ones first. */
const ROCKS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [-3.6, -1.6, 3.7, 13.2, 0.4, 3], // the three towers in the loop of the track
  [1.8, -2.6, 3.3, 10.6, 0.45, 7],
  [5.8, 0.2, 2.7, 7.4, 0.5, 12],
  [0.4, 2.2, 3.4, 3.2, 0.6, 21],
  [-17.2, -1.4, 2.6, 9.6, 0.5, 33], // along the glass
  [-15.4, -6.2, 2.4, 6.6, 0.55, 38],
  [-17, 4.4, 1.7, 3.6, 0.6, 44],
  [12.6, -9.2, 1.9, 6.2, 0.5, 52],
  [17.6, 3.6, 1.5, 4.4, 0.6, 57],
  [-9.4, -10.4, 1.9, 5.2, 0.55, 63],
];
/** Boulders at their feet: place, size. */
const BOULDERS: ReadonlyArray<readonly [number, number, number]> = [[-7.6, 1.6, 1.1], [-6.9, -4.6, 0.9], [4.4, 3.6, 0.9], [8.6, -1.6, 0.8], [-14.6, 1.6, 0.8], [-13.2, -4.2, 0.9], [10.6, -10, 0.7], [15.9, 4.9, 0.6], [-15.2, 5.6, 0.7], [-2.2, 4.8, 0.8], [-7.6, -9.6, 0.7]];

/** The canyon in the dome round (cx, cz), `rx` by `rz`, with the coaster's track through it. */
export function canyon(b: WorldBuilder, cx: number, cz: number, rx: number, rz: number, track: THREE.CatmullRomCurve3): void {
  const k = new Kit();
  const floor = new THREE.CircleGeometry(1, 48);
  tileUV(floor, (rx * 2) / 6, (rz * 2) / 6);
  floor.rotateX(-Math.PI / 2).scale(rx, 1, rz);
  k.add(floor, paving(), 0xffffff, cx, 0.02, cz);

  const line = track.getSpacedPoints(150);
  const rocks: THREE.BufferGeometry[] = [];
  const stone = (x: number, z: number, r: number, h: number, top: number, seed: number): void => {
    rocks.push(butte(r, h, top, seed, new THREE.Vector3(cx + x, -0.05, cz + z), line));
  };
  for (const [x, z, r, h, top, seed] of ROCKS) {
    stone(x, z, r, h, top, seed);
    b.collider(cx + x - r * 0.72, cx + x + r * 0.72, cz + z - r * 0.72, cz + z + r * 0.72, 0, h * 0.8, true);
  }
  BOULDERS.forEach(([x, z, r], i) => {
    stone(x, z, r, r * 0.95, 0.62, 70 + i);
    b.collider(cx + x - r * 0.7, cx + x + r * 0.7, cz + z - r * 0.7, cz + z + r * 0.7, 0, r * 0.95);
  });
  const all = new THREE.Mesh(mergeGeometries(rocks)!, vcMat(0.95));
  all.castShadow = all.receiveShadow = true;
  b.add(all);

  // agaves and dry brush among the boulders
  const rnd = prng(9);
  const leaf = vcMat(0.8);
  for (const [x, z] of [[-6.2, 3], [6.8, 3], [-13.4, 0.2], [-14.4, -2], [11, -7.6], [14.6, 5.9], [-0.6, 5.4], [-6.6, -7.6], [9.4, 0.8]]) {
    const green = rnd() < 0.6;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd() * 0.4;
      const [len, lean] = green ? [0.75 + rnd() * 0.25, 0.75] : [0.9 + rnd() * 0.6, 0.45];
      const g = new THREE.ConeGeometry(green ? 0.075 : 0.022, len, 4).translate(0, len / 2, 0).rotateZ(-lean * (0.7 + rnd() * 0.5)).rotateY(a);
      k.add(g, leaf, green ? [0x6f8a62, 0x7f9a6c, 0x5f7a58][i % 3] : 0x7a5a3e, cx + x, 0, cz + z);
    }
  }

  // the pueblo along the north side, stepping up, its windows small and square
  const wall = vcMat(0.9);
  for (const [x, w, h, d] of [[-3.4, 4.4, 4.4, 2.2], [0.8, 4, 6.4, 2.4], [4.9, 4.2, 5.2, 2.1]]) {
    const face = -13.2 + d;
    b.collider(cx + x - w / 2, cx + x + w / 2, cz - 13.4, cz + face, 0, h, true);
    k.box(wall, 0xd9a988, cx + x, h / 2, cz - 13.2 + d / 2, w, h, d);
    k.box(wall, 0xc4916f, cx + x, h + 0.09, cz - 13.2 + d / 2, w + 0.16, 0.18, d + 0.16);
    for (let u = -w / 2 + 0.3; u < w / 2; u += 0.9) k.box(wall, 0xd9a988, cx + x + u, h + 0.36, cz + face - 0.14, 0.44, 0.4, 0.28);
    for (let y = h - 0.9; y > 2.2; y -= 1.6) for (let u = -w / 2 + 0.7; u < w / 2 - 0.3; u += 0.95) {
      k.box(wall, 0x2a1620, cx + x + u, y, cz + face + 0.01, 0.4, 0.44, 0.04);
      if (rnd() < 0.35) k.box(glowMat(), 0xffc27a, cx + x + u, y, cz + face + 0.02, 0.3, 0.34, 0.04);
    }
    for (let u = -w / 2 + 0.5; u < w / 2; u += 1.05) k.cyl(wall, 0x6e4630, cx + x + u, h - 0.42, cz + face + 0.16, 0.07, 0.07, 0.4, 6, Math.PI / 2);
  }

  // white steel columns to the dome, blue-lit at the neck
  for (const [x, z] of [[-12.6, 9], [12.4, 9.2], [-11.8, -9.8], [15.6, -8.2]] as const) {
    k.cyl(vcMat(0.4, 0.2), 0xf0e6ea, cx + x, 8.4, cz + z, 0.34, 0.42, 16.8, 14);
    k.cyl(vcMat(0.4, 0.4), 0x4a6a86, cx + x, 0.35, cz + z, 0.62, 0.7, 0.7, 14);
    k.cyl(glowMat(), 0x9fd8ff, cx + x, 11.2, cz + z, 0.46, 0.46, 0.14, 14);
    b.collider(cx + x - 0.6, cx + x + 0.6, cz + z - 0.6, cz + z + 0.6, 0, 16, true);
  }

  // the track's brackets, two arms from the spine to the rails
  const steel = vcMat(0.4, 0.35);
  const n = Math.round(track.getLength() / 1.15);
  const [tan, side, up, m] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Matrix4()];
  for (let i = 0; i < n; i++) {
    const p = track.getPointAt(i / n);
    track.getTangentAt(i / n, tan);
    side.crossVectors(tan, up).normalize();
    for (const s of [-1, 1]) {
      const [from, to] = [p.clone().addScaledVector(up, -0.32), p.clone().addScaledVector(side, 0.5 * s).addScaledVector(up, -0.03)];
      const arm = new THREE.BoxGeometry(0.16, from.distanceTo(to), 0.09).translate(0, from.distanceTo(to) / 2, 0);
      const y = to.clone().sub(from).normalize();
      const z = tan.clone().addScaledVector(y, -tan.dot(y)).normalize();
      arm.applyMatrix4(m.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z).setPosition(from));
      k.add(arm, steel, TRACK, 0, 0, 0);
    }
  }
  const g = new THREE.Group();
  k.flush(g);
  b.add(g);
}

/** What the coaster's rails, spine and posts are painted. */
export const COASTER = { rail: TRACK, spine: 0xc42468, post: 0xeadfe2 } as const;

/** A car of the train, nose to +z: a white shell with a green flash, two rows of two seats with their black shoulder bars; the first one has the snub nose and lamps. */
export function coasterCar(lead: boolean): THREE.Group {
  const k = new Kit();
  const shell = vcMat(0.3, 0.15);
  const pad = vcMat(0.75);
  const steel = vcMat(0.35, 0.7);
  // the shell's side, z along and y up: a low sill between the rows, a hood in front, a hump behind
  const side = new THREE.Shape();
  side.moveTo(-0.98, 0.2);
  side.lineTo(0.92, 0.2);
  if (lead) {
    side.quadraticCurveTo(1.5, 0.24, 1.46, 0.5);
    side.quadraticCurveTo(1.34, 0.86, 0.86, 0.95);
  } else {
    side.quadraticCurveTo(1.04, 0.24, 1.04, 0.5);
    side.quadraticCurveTo(1.02, 0.82, 0.84, 0.88);
  }
  side.quadraticCurveTo(0.6, 0.62, 0.3, 0.6);
  side.quadraticCurveTo(0, 0.6, -0.14, 0.78);
  side.quadraticCurveTo(-0.3, 0.6, -0.6, 0.62);
  side.quadraticCurveTo(-0.86, 0.66, -0.94, 0.92);
  side.quadraticCurveTo(-1.08, 0.6, -0.98, 0.2);
  const slab = (w: number, color: number, grow: number, m = shell): void => {
    const g = new THREE.ExtrudeGeometry(side, { depth: w, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 6, steps: 1 });
    k.add(g.translate(0, 0, -w / 2).scale(1 + grow, 1 + grow, 1).rotateY(-Math.PI / 2), m, color, 0, 0, 0);
  };
  for (const s of [-1, 1]) k.at(s * 0.62, 0, 0, 0, () => slab(0.08, 0xf3f1ec, 0));
  slab(1.1, 0x1b1c20, -0.06, pad);
  // the hood across the front, with a green band on the first car's
  const hood = new THREE.Shape();
  hood.moveTo(0.74, 0.22);
  hood.lineTo(0.92, 0.2);
  if (lead) hood.quadraticCurveTo(1.5, 0.24, 1.46, 0.5).quadraticCurveTo(1.34, 0.86, 0.86, 0.95);
  else hood.quadraticCurveTo(1.04, 0.24, 1.04, 0.5).quadraticCurveTo(1.02, 0.82, 0.84, 0.88);
  hood.lineTo(0.74, 0.8);
  k.add(new THREE.ExtrudeGeometry(hood, { depth: 1.2, bevelEnabled: false, curveSegments: 8, steps: 1 }).translate(0, 0.012, -0.6).rotateY(-Math.PI / 2), shell, 0xf3f1ec, 0, 0, 0);
  if (lead) k.box(shell, 0x5fae3a, 0, 0.66, 1.36, 1.18, 0.1, 0.12, 0, -0.45);
  for (const s of [-1, 1]) {
    k.box(shell, 0x5fae3a, s * 0.72, 0.38, 0, 0.012, 0.13, 1.7);
    k.box(shell, 0xd8327c, s * 0.722, 0.49, 0, 0.012, 0.035, 1.7);
  }
  for (const z of [-0.62, 0.22]) for (const x of [-0.3, 0.3]) {
    k.box(pad, 0x23242a, x, 0.6, z + 0.2, 0.46, 0.12, 0.4);
    k.box(pad, 0x23242a, x, 0.98, z - 0.06, 0.46, 0.78, 0.13, 0, -0.14);
    k.box(pad, 0x17181c, x, 1.42, z - 0.13, 0.28, 0.24, 0.12, 0, -0.14);
    // the bar over the shoulders, standing up while nobody sits there
    for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.27, 0.045, 6, 10, Math.PI * 0.62).rotateY(-Math.PI / 2), pad, 0x101114, x + s * 0.15, 1.36, z + 0.1);
    k.box(steel, 0xb9bec6, x, 1.24, z + 0.36, 0.4, 0.04, 0.04);
  }
  for (const s of [-1, 1]) for (const z of [-0.66, 0.62]) {
    k.cyl(steel, 0x2b2d33, s * 0.5, 0.16, z, 0.15, 0.15, 0.1, 14, 0, 0, Math.PI / 2);
    k.cyl(steel, 0x9aa0aa, s * 0.56, 0.16, z, 0.06, 0.06, 0.03, 10, 0, 0, Math.PI / 2);
    k.box(steel, 0x4a4d55, s * 0.5, 0.2, z, 0.14, 0.12, 0.42);
  }
  if (lead) for (const s of [-1, 1]) k.cyl(glowMat(), 0xfff2cc, s * 0.42, 0.56, 1.42, 0.09, 0.09, 0.05, 12, 0, Math.PI / 2);
  else k.cyl(steel, 0x4a4d55, 0, 0.3, 1.1, 0.045, 0.045, 0.5, 8, 0, Math.PI / 2);
  const g = new THREE.Group();
  k.flush(g);
  return g;
}
