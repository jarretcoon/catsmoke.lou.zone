// Caesars Palace's corner by the Colosseum drive: the round temple with its dome, the tall sign on its columned porch, Caesar with his arm raised, the white
// horses and urns, and the lawns with their clipped hedges and flowers. After photos of the place; the lawns' outlines come off the map (heroCaesarsLawns.ts).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import { Roman, cypressShape, floodlit } from './heroCaesarsKit.ts';
import { CYPRESSES, LAWNS } from './heroCaesarsLawns.ts';
import type { Fountain, Stand } from './heroCaesarsPorch.ts';
import { Pile, glowing, solid, type Pt } from './heroNynyKit.ts';
import { SERIF, show } from './ledArt.ts';
import { led } from './ledBoards.ts';
import { bent, hang, letterFace, placed, solidWords } from './signLetters.ts';

const ROMAN = "700 #px 'Times New Roman', Georgia, serif";
const TAU = Math.PI * 2;

/** The round temple: way/180831020's middle and its wall. */
const TEMPLE = { x: -59.5, z: -300.5, r: 8.5, wall: 5.6, top: 8.1 } as const;
/** The sign: between the temple and the Boulevard's walk. */
const SIGN = { x: -44.3, z: -304.4, top: 35.4 } as const;

export const CORNER_PEOPLE: readonly Stand[] = [
  { kind: 'augustus', x: -47.2, z: -290.6, h: 6.4, yaw: 0.75, on: 2.7 },
  { kind: 'horse', x: -86.4, z: -291.2, h: 2.9, yaw: 0.5, on: 1.7, w: 2.1 },
  { kind: 'horse', x: -100.4, z: -314.6, h: 2.9, yaw: 0.9, on: 1.7, w: 2.1 },
  { kind: 'victory', x: -144.5, z: -380.8, h: 4.2, yaw: 2.4, on: 2.2 },
  { kind: 'goddess', x: -76.4, z: -372.6, h: 3, yaw: Math.PI / 2, on: 1.6 },
  { kind: 'senator', x: -52, z: -372.6, h: 3, yaw: Math.PI / 2, on: 1.6 },
  { kind: 'goddess', x: -62.8, z: -346.5, h: 3, yaw: Math.PI / 2, on: 1.6 },
];
/** The big urns on their blocks. */
const URNS: readonly Pt[] = [[-81.2, -289.3], [-104.3, -319.6], [-55.6, -286.9]];
export const CORNER_FOUNTAIN: Fountain = { x: -48, z: -299.2, rx: 1.15, rz: 1.15, h: 2.4 };

// ---- outlines -----------------------------------------------------------------------------------------------------------------------

const areaOf = (r: readonly Pt[]): number => r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) / 2;

/** The outline with its corners cut round, then a point every `step` metres. */
function even(ring: readonly Pt[], step: number): Pt[] {
  let r: Pt[] = areaOf(ring) > 0 ? [...ring] : [...ring].reverse();
  for (let k = 0; k < 2; k++) {
    r = r.flatMap((p, i): Pt[] => {
      const q = r[(i + 1) % r.length];
      return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]];
    });
  }
  const len = r.reduce((s, p, i) => s + Math.hypot(r[(i + 1) % r.length][0] - p[0], r[(i + 1) % r.length][1] - p[1]), 0);
  const n = Math.max(8, Math.round(len / step));
  const out: Pt[] = [];
  let i = 0;
  let gone = 0;
  for (let k = 0; k < n; k++) {
    const want = (len * k) / n;
    for (;;) {
      const [p, q] = [r[i], r[(i + 1) % r.length]];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (gone + d >= want || i === r.length - 1) {
        const t = d ? (want - gone) / d : 0;
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        break;
      }
      gone += d;
      i++;
    }
  }
  return out;
}

/** The way in from the edge at each point of an outline. */
const inward = (r: readonly Pt[]): Pt[] =>
  r.map((_, i) => {
    const [a, c] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]];
    const d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [-(c[1] - a[1]) / d, (c[0] - a[0]) / d];
  });

/** A strip with the same cut all along: `cut` is its section, metres in from the line and up. Its picture runs in metres over `tile`. */
function strip(line: readonly Pt[], ways: readonly Pt[], cut: readonly Pt[], y: number, tile: number, rough: () => number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let along = 0;
  line.forEach(([x, z], i) => {
    if (i) along += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    let across = 0;
    cut.forEach(([o, up], k) => {
      if (k) across += Math.hypot(o - cut[k - 1][0], up - cut[k - 1][1]);
      const j = k && k < cut.length - 1 ? rough() : 0;
      pos.push(x + ways[i][0] * (o + j), y + up + j, z + ways[i][1] * (o + j));
      uv.push(along / tile, across / tile);
    });
  });
  const n = cut.length;
  for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k + 1 < n; k++) idx.push(i * n + k, i * n + k + 1, (i + 1) * n + k, (i + 1) * n + k, i * n + k + 1, (i + 1) * n + k + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---- pictures -----------------------------------------------------------------------------------------------------------------------

function picture(b: DistrictBuilder, base: string, draw: (dot: (x: number, y: number, rx: number, ry: number, turn: number, color: string) => void) => void): THREE.CanvasTexture {
  const S = 256;
  const c = b.res.canvas(S, S);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  draw((x, y, rx, ry, turn, color) => {
    g.fillStyle = color;
    const r = Math.max(rx, ry);
    // (again over the edges it crosses, so that the picture repeats without a seam)
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      if (x + dx + r < 0 || x + dx - r > S || y + dy + r < 0 || y + dy - r > S) continue;
      g.beginPath();
      g.ellipse(x + dx, y + dy, rx, ry, turn, 0, TAU);
      g.fill();
    }
  });
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const plants = (b: DistrictBuilder, map: THREE.Texture, both = false): THREE.MeshStandardMaterial =>
  b.nightGlow(b.res.material(lampLit(new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: both ? THREE.DoubleSide : THREE.FrontSide }))), 0, GROUND_NIGHT);

// ---- the gardens --------------------------------------------------------------------------------------------------------------------

const HEDGE: readonly Pt[] = [[0.72, 0], [0.68, 0.34], [0.74, 0.58], [0.98, 0.7], [1.26, 0.7], [1.5, 0.58], [1.56, 0.34], [1.52, 0]];
const CURB: readonly Pt[] = [[0, -0.02], [0, 0.13], [0.22, 0.13], [0.22, 0.02]];
const FLOWERS: readonly Pt[] = [[2.2, 0.02], [2.35, 0.24], [2.75, 0.36], [3.2, 0.36], [3.55, 0.24], [3.75, 0.02]];
/** Yards of hedge between two ways in, and how wide those are, in metres. */
const RUN = 19;
const GAP = 2.4;

function* gardens(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const R = b.rand;
  const S = 256;
  const grass = plants(b, picture(b, '#64843f', (dot) => {
    for (let i = 0; i < 36; i++) dot(R() * S, R() * S, 14 + R() * 34, 10 + R() * 22, R() * 3, R() < 0.5 ? 'rgba(58,96,38,0.2)' : 'rgba(136,172,84,0.16)');
    for (let i = 0; i < 2600; i++) dot(R() * S, R() * S, 0.7, 2 + R() * 2.4, (R() - 0.5) * 1.2, ['rgba(44,78,30,0.5)', 'rgba(128,168,78,0.42)', 'rgba(88,128,52,0.5)'][i % 3]);
  }));
  yield 'grass';
  const box = plants(b, picture(b, '#27431f', (dot) => {
    for (let i = 0; i < 1500; i++) dot(R() * S, R() * S, 2.2 + R() * 2.6, 1.6 + R() * 1.6, R() * 3, ['#35592a', '#42703a', '#5a8a41', '#2c4a24', '#6f9c4c'][Math.min(4, Math.floor((i / 1500) * 4 + R()))]);
  }), true);
  yield 'box leaves';
  const bloom = plants(b, picture(b, '#2f5226', (dot) => {
    for (let i = 0; i < 420; i++) dot(R() * S, R() * S, 4 + R() * 4, 2 + R() * 2, R() * 3, ['#3d6a30', '#558240', '#2a4a22'][i % 3]);
    for (let i = 0; i < 210; i++) {
      const [x, y] = [R() * S, R() * S];
      const c = ['#d8262c', '#f4f0ea', '#e8437a', '#f0b429'][Math.floor(R() * 4)];
      for (let k = 0; k < 5; k++) dot(x + Math.cos(k * 1.257) * 3.6, y + Math.sin(k * 1.257) * 3.6, 3.4, 3, k, c);
      dot(x, y, 1.7, 1.7, 0, '#f6d35a');
    }
  }), true);
  yield 'flowers';
  const curbs: THREE.BufferGeometry[] = [];
  const hedges: THREE.BufferGeometry[] = [];
  const beds: THREE.BufferGeometry[] = [];
  const lawns = new Pile();
  for (const raw of LAWNS) {
    const ring = even(raw, 1.1);
    const ways = inward(ring);
    const flat = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))));
    flat.rotateX(-Math.PI / 2);
    const p = flat.getAttribute('position');
    const uv = flat.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2);
    lawns.add(flat, 0, y0 + 0.05, 0);
    const loop = <T,>(a: readonly T[], from: number, to: number): T[] => Array.from({ length: to - from + 1 }, (_, i) => a[(from + i) % a.length]);
    curbs.push(strip(loop(ring, 0, ring.length), loop(ways, 0, ring.length), CURB, y0, 1, () => 0));
    if (Math.abs(areaOf(raw)) < 100) continue;
    // the hedge, with a way in every so often; a clipped ball at each end of a run
    const runs = Math.max(1, Math.round((ring.length * 1.1) / (RUN + GAP)));
    for (let k = 0; k < runs; k++) {
      const from = Math.round((ring.length * k) / runs);
      const to = Math.round((ring.length * (k + 1)) / runs) - Math.round(GAP / 1.1);
      if (to - from < 3) continue;
      hedges.push(strip(loop(ring, from, to), loop(ways, from, to), HEDGE, y0, 1.6, () => (R() - 0.5) * 0.09));
      for (const i of [from, to]) {
        const [x, z] = ring[i % ring.length];
        const [wx, wz] = ways[i % ring.length];
        const ball = new THREE.SphereGeometry(0.62, 10, 6);
        const uv = ball.getAttribute('uv');
        for (let v = 0; v < uv.count; v++) uv.setXY(v, uv.getX(v) * 2, uv.getY(v)); // (its leaves as big as the hedge's)
        hedges.push(ball.rotateY(R() * 6).translate(x + wx * 1.12, y0 + 0.72, z + wz * 1.12));
        b.collider(x + wx * 1.12 - 0.5, x + wx * 1.12 + 0.5, z + wz * 1.12 - 0.5, z + wz * 1.12 + 0.5, y0, y0 + 1.2);
      }
      for (let i = from; i < to; i += 2) {
        const pts = [i, Math.min(to, i + 2)].map((j) => [ring[j % ring.length][0] + ways[j % ring.length][0] * 1.12, ring[j % ring.length][1] + ways[j % ring.length][1] * 1.12]);
        b.collider(Math.min(pts[0][0], pts[1][0]) - 0.28, Math.max(pts[0][0], pts[1][0]) + 0.28, Math.min(pts[0][1], pts[1][1]) - 0.28, Math.max(pts[0][1], pts[1][1]) + 0.28, y0, y0 + 0.68);
      }
      // flowers behind it where the Boulevard and the drive can see them
      const shown = loop(ring, from, to).every(([x, z]) => z > -291 || x > -52 || (x < -88 && x > -142 && z < -300 && z > -370));
      if (shown) beds.push(strip(loop(ring, from + 1, to - 1), loop(ways, from + 1, to - 1), FLOWERS, y0, 1.5, () => (R() - 0.5) * 0.14));
    }
    yield 'hedges';
  }
  lawns.mesh(b, grass);
  const stone = solid(b, 0xcfc8b8, 0.85);
  stone.side = THREE.DoubleSide;
  for (const [all, m, cast] of [[curbs, stone, false], [hedges, box, true], [beds, bloom, false]] as const) {
    const mesh = new THREE.Mesh(b.res.geometry(mergeGeometries([...all], false)), m);
    for (const g of all) g.dispose();
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    b.add(mesh);
  }
  yield 'gardens';
  // three cypresses, each many times over
  const leaf = b.nightGlow(b.res.material(lampLit(new THREE.MeshStandardMaterial({ color: 0x3b5a35, roughness: 0.95, side: THREE.DoubleSide }))), 0, GROUND_NIGHT / 2);
  for (let k = 0; k < 3; k++) {
    const mine = CYPRESSES.filter((_, i) => i % 3 === k);
    const trees = new THREE.InstancedMesh(b.res.geometry(cypressShape(b, 6, 0.72 + k * 0.05).translate(0, 3.2, 0)), leaf, mine.length);
    mine.forEach(([x, z, h], i) => {
      trees.setMatrixAt(i, new THREE.Matrix4().makeRotationY(R() * 6).scale(new THREE.Vector3(0.9 + R() * 0.25, h / 6, 0.9 + R() * 0.25)).setPosition(x, y0, z));
      b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, y0, y0 + h, true);
    });
    trees.castShadow = trees.receiveShadow = true;
    trees.computeBoundingSphere();
    b.add(trees);
  }
  yield 'cypresses';
}

// ---- stone --------------------------------------------------------------------------------------------------------------------------

/** A tube of stone standing on `y`: from radius `r` to `up`. */
const ringOf = (r: number, up: number, h: number, n = 64): THREE.BufferGeometry => new THREE.CylinderGeometry(up, r, h, n, 1, true);

function* temple(b: DistrictBuilder, y0: number, t: Roman): Generator<string, void, void> {
  const { x, z, r, wall, top } = TEMPLE;
  const tan = new Pile();
  const white = new Pile();
  const bulbs = new Pile();
  const N = 18;
  const bay = (TAU * r) / N;
  t.stone.add(ringOf(r + 0.75, r + 0.75, 0.35), x, y0 + 0.17, z);
  t.stone.add(new THREE.RingGeometry(r - 0.6, r + 0.75, 64).rotateX(-Math.PI / 2), x, y0 + 0.35, z);
  tan.add(ringOf(r - 0.38, r - 0.38, wall), x, y0 + 0.3 + wall / 2, z);
  // round-headed bays, a flat pilaster between each two
  const panel = (): THREE.BufferGeometry => {
    const s = new THREE.Shape([[-bay / 2, 0], [bay / 2, 0], [bay / 2, wall], [-bay / 2, wall]].map(([u, v]) => new THREE.Vector2(u, v)));
    const half = bay / 2 - 0.62;
    const spring = wall - half - 0.75;
    const hole = new THREE.Path();
    hole.moveTo(-half, 0.55);
    hole.lineTo(-half, spring);
    hole.absarc(0, spring, half, Math.PI, 0, true);
    hole.lineTo(half, 0.55);
    hole.closePath();
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false, curveSegments: 7 });
  };
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const flat = r * Math.cos(Math.PI / N) - 0.42;
    t.stone.add(panel(), x + Math.sin(a) * flat, y0 + 0.35, z + Math.cos(a) * flat, 0, a);
    const e = a + Math.PI / N;
    const at = (d: number): [number, number] => [x + Math.sin(e) * (r + d), z + Math.cos(e) * (r + d)];
    const [px, pz] = at(0.02);
    t.stone.add(new THREE.BoxGeometry(0.62, wall - 0.55, 0.36), px, y0 + 0.35 + (wall - 0.5) / 2, pz, 0, e);
    t.stone.add(new THREE.BoxGeometry(0.84, 0.42, 0.56), px, y0 + 0.56, pz, 0, e);
    t.stone.add(new THREE.BoxGeometry(0.86, 0.2, 0.54), px, y0 + 0.25 + wall, pz, 0, e);
    t.stone.add(new THREE.BoxGeometry(0.74, 0.26, 0.46), px, y0 + 0.02 + wall, pz, 0, e);
  }
  yield 'temple wall';
  // the band with the name, the teeth under the cornice, the cornice
  const band = y0 + 0.35 + wall;
  t.stone.add(ringOf(r + 0.18, r + 0.18, 1.15), x, band + 0.57, z);
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * TAU;
    t.stone.add(new THREE.BoxGeometry(0.3, 0.26, 0.4), x + Math.sin(a) * (r + 0.3), band + 1.28, z + Math.cos(a) * (r + 0.3), 0, a);
  }
  t.stone.add(ringOf(r + 0.2, r + 0.62, 0.22), x, band + 1.5, z);
  t.stone.add(ringOf(r + 0.72, r + 0.78, 0.26), x, band + 1.72, z);
  t.stone.add(new THREE.RingGeometry(r - 1.2, r + 0.78, 64).rotateX(-Math.PI / 2), x, band + 1.85, z);
  t.stone.add(new THREE.RingGeometry(r + 0.15, r + 0.72, 64).rotateX(Math.PI / 2), x, band + 1.6, z);
  const ink = solid(b, 0x7d6a48, 0.55, 0.25);
  for (let i = 0; i < 3; i++) hang(b, placed(bent(solidWords('CAESARS PALACE', ROMAN, 13.4, 0.72, 0.08, 0.01), r + 0.19), x, band + 0.57, z, 0.5 + (i / 3) * TAU), ink, ink);
  // a low white dome on its step, with a ring of globes round its foot
  white.add(ringOf(r - 0.55, r - 0.55, 0.5), x, band + 2.08, z);
  const dome = new THREE.SphereGeometry(r - 0.6, 48, 12, 0, TAU, 0, Math.PI / 2);
  dome.scale(1, 0.4, 1);
  white.add(dome, x, band + 2.3, z);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    bulbs.add(new THREE.OctahedronGeometry(0.16, 1), x + Math.sin(a) * (r + 0.4), band + 2.02, z + Math.cos(a) * (r + 0.4));
  }
  tan.mesh(b, floodlit(b, solid(b, 0xc9b184, 0.85), 0.8));
  white.mesh(b, floodlit(b, solid(b, 0xf1ede3, 0.6), 0.55), true);
  bulbs.mesh(b, glowing(b, 0xfff6e0, 0xffe2b0, 1, 0.05));
  // round enough for a cat: strips across it, each as wide as it is there
  for (let i = 0; i < 12; i++) {
    const [z0, z1] = [-1 + i / 6, -1 + (i + 1) / 6].map((v) => v * (r + 0.4));
    const half = Math.sqrt((r + 0.4) ** 2 - Math.min(Math.abs(z0), Math.abs(z1), i === 5 || i === 6 ? 0 : 99) ** 2) * 0.985;
    b.collider(x - half, x + half, z + z0, z + z1, y0, y0 + top, true);
  }
  yield 'temple';
}

function* sign(b: DistrictBuilder, y0: number, t: Roman): Generator<string, void, void> {
  const { x, z, top } = SIGN;
  const st = t.stone;
  // the porch: two steps, ten columns, a heavy beam
  st.add(new THREE.BoxGeometry(13.6, 0.18, 5.6), x, y0 + 0.09, z);
  st.add(new THREE.BoxGeometry(13, 0.18, 5), x, y0 + 0.27, z);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const [cx, cz] = [x - 5.6 + i * 2.8, z + s * 1.95];
    t.column(cx, y0 + 0.36, cz, 5, 0.36);
    b.collider(cx - 0.4, cx + 0.4, cz - 0.4, cz + 0.4, y0, y0 + 5.4, true);
  }
  st.add(new THREE.BoxGeometry(10.4, 5, 1.5), x, y0 + 2.86, z);
  b.collider(x - 5.2, x + 5.2, z - 0.75, z + 0.75, y0, y0 + top, true);
  b.collider(x - 6.3, x + 6.3, z - 2.4, z + 2.4, y0 + 5.36, y0 + 7.4, true);
  st.add(new THREE.BoxGeometry(12.4, 1.15, 4.8), x, y0 + 5.93, z);
  st.add(new THREE.BoxGeometry(12.9, 0.26, 5.3), x, y0 + 6.62, z);
  st.add(new THREE.BoxGeometry(12.5, 0.5, 4.5), x, y0 + 7, z);
  yield 'sign porch';
  // the shaft: a slab between two fluted posts, a moulding between its three boards
  const foot = y0 + 7.2;
  const high = top - 9.4;
  st.add(new THREE.BoxGeometry(11.2, high, 1.7), x, foot + high / 2, z);
  for (const s of [-1, 1]) {
    st.add(new THREE.BoxGeometry(1.5, high, 2.5), x + s * 5.6, foot + high / 2, z);
    for (const f of [-1, 1]) {
      for (let i = 0; i < 4; i++) st.add(new THREE.BoxGeometry(0.17, high - 2.6, 0.12), x + s * 5.6 - 0.48 + i * 0.32, foot + high / 2 - 0.5, z + f * 1.28);
      // gilded leaves at its head
      for (let i = 0; i < 5; i++) t.gold.add(new THREE.ConeGeometry(0.24, 1.25, 5).rotateX(Math.PI), x + s * 5.6 - 0.56 + i * 0.28, foot + high - 0.75, z + f * 1.36);
      t.gold.add(new THREE.BoxGeometry(1.7, 0.2, 0.3), x + s * 5.6, foot + high - 0.06, z + f * 1.32);
    }
  }
  for (const y of [8.3, 14.6, 26.3]) {
    st.add(new THREE.BoxGeometry(10, 0.34, 2.5), x, y0 + y, z);
    st.add(new THREE.BoxGeometry(10, 0.2, 2.2), x, y0 + y + 0.27, z);
  }
  const cap = foot + high;
  st.add(new THREE.BoxGeometry(13.6, 0.4, 3.3), x, cap + 0.2, z);
  st.add(new THREE.BoxGeometry(12.6, 0.9, 2.6), x, cap + 0.85, z);
  for (let i = 0; i < 30; i++) for (const f of [-1, 1]) st.add(new THREE.BoxGeometry(0.22, 0.24, 0.26), x - 6 + i * 0.4138, cap + 1.18, z + f * 1.42);
  st.add(new THREE.BoxGeometry(14, 0.36, 3.6), x, cap + 1.48, z);
  t.gold.add(new THREE.TorusGeometry(0.62, 0.17, 8, 24), x, cap + 0.86, z + 1.36);
  t.gold.add(new THREE.TorusGeometry(0.62, 0.17, 8, 24), x, cap + 0.86, z - 1.36);
  yield 'sign shaft';
  const bills = led(b, {
    w: 9.4, h: 10.8, px: 26, hold: 6,
    pages: [
      show({ bg: ['#4b0f5e', '#0b0620'], art: 'singer', ink: '#f6d98a', head: ['THE', 'COLOSSEUM'], font: SERIF, sub: 'LIVE ON STAGE', move: 'rays', change: 'rise' }),
      show({ bg: ['#8a1a1a', '#2a0508'], art: 'plate', ink: '#ffe0b0', head: ["HELL'S", 'KITCHEN'], sub: 'GORDON RAMSAY', move: 'flow', change: 'wipe' }),
      show({ bg: ['#0f6a7a', '#04222e'], art: 'fashion', ink: '#ffe2b0', head: ['THE FORUM', 'SHOPS'], font: SERIF, sub: 'OPEN DAILY', move: 'water', change: 'blinds' }),
    ],
  });
  const low = led(b, {
    w: 9.4, h: 5.2, px: 26, hold: 7,
    pages: [
      show({ bg: ['#1436c8', '#05082a'], art: 'ball', ink: '#a8d8ff', head: ['OMNIA'], sub: 'NIGHTCLUB', move: 'sparkle', change: 'blocks' }),
      show({ bg: ['#0f7a3c', '#04200f'], art: 'acrobat', ink: '#d8ff9a', head: ['ABSINTHE'], sub: 'TONIGHT', font: SERIF, move: 'flow', change: 'iris' }),
    ],
  });
  const face = letterFace(b, { color: 0xb8191c, glow: 0xff2a18, night: 0.92, day: 0.15 });
  const edge = solid(b, 0x7a0e12, 0.5);
  for (const [f, ry] of [[1, 0], [-1, Math.PI]] as const) {
    hang(b, placed(solidWords('CAESARS\nPALACE', ROMAN, 9.3, 5, 0.3, 0.05), x, y0 + 29.5, z + f * 0.85, ry), face, edge);
    bills.face(x, y0 + 20.4, z + f * 0.93, ry);
    low.face(x, y0 + 11.5, z + f * 0.93, ry);
  }
  yield 'sign';
}

/** The little round fountain between the two, and the urns on their blocks with a bench beside each. */
function stones(b: DistrictBuilder, y0: number, t: Roman): void {
  const f = CORNER_FOUNTAIN;
  const lathe = (pts: readonly Pt[], n = 28): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
  t.stone.add(lathe([[1.72, 0], [1.72, 0.12], [1.6, 0.16], [1.6, 0.44], [1.74, 0.5], [1.74, 0.6], [1.42, 0.6], [1.42, 0.3]]), f.x, y0, f.z);
  const pool = b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ color: 0x39b6c4, emissive: 0x1f8fa0, emissiveIntensity: 0.06, roughness: 0.12, metalness: 0.25 })), 0.06, 0.75);
  const water = new Pile();
  water.add(new THREE.CircleGeometry(1.44, 28).rotateX(-Math.PI / 2), f.x, y0 + 0.45, f.z);
  water.mesh(b, pool);
  b.collider(f.x - 1.5, f.x + 1.5, f.z - 1.5, f.z + 1.5, y0, y0 + 0.6);
  for (const [x, z] of URNS) {
    t.stone.add(new THREE.BoxGeometry(2.3, 0.3, 2.3), x, y0 + 0.15, z);
    t.stone.add(new THREE.BoxGeometry(2, 1.2, 2), x, y0 + 0.9, z);
    t.stone.add(new THREE.BoxGeometry(2.24, 0.2, 2.24), x, y0 + 1.6, z);
    t.stone.add(lathe([[0.02, 0], [0.52, 0], [0.52, 0.1], [0.34, 0.2], [0.34, 0.32], [0.62, 0.52], [0.86, 0.86], [0.93, 1.2], [0.84, 1.5], [0.66, 1.68], [0.64, 1.82], [0.9, 1.94], [0.9, 2.04], [0.72, 2.04], [0.6, 1.8]], 24), x, y0 + 1.7, z);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU; // a garland round its shoulder
      t.stone.add(new THREE.IcosahedronGeometry(0.16, 0), x + Math.sin(a) * 0.9, y0 + 2.98 - 0.12 * Math.abs(Math.sin(a * 2)), z + Math.cos(a) * 0.9);
    }
    b.collider(x - 1.12, x + 1.12, z - 1.12, z + 1.12, y0, y0 + 1.7, true);
    b.collider(x - 0.7, x + 0.7, z - 0.7, z + 0.7, y0 + 1.7, y0 + 3.7, true);
  }
}

export function* corner(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  yield* gardens(b, y0);
  const t = new Roman(b);
  yield* temple(b, y0, t);
  yield* sign(b, y0, t);
  stones(b, y0, t);
  t.mesh();
  yield 'corner stone';
}
