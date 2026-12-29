// Trees with leaves, for the true-size Strip: a pine and a canopy tree made of flat cards that carry a painted, cut-out bough, on a bent trunk. One small
// picture and one material a district, and everything planted together is one draw call. A card has four corners, so a whole tree is lighter than the solid
// cones and balls it replaces (a pine about 120 corners, a canopy tree about 150, against 114 and 1,200).
import * as THREE from 'three';
import { soft } from './leafBlob.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { keptCanvas, sharedPicture } from '../world/sharedPicture.ts';

const W = 512;
const H = 256;
/** The picture's two parts, as texture coordinates: a pine bough (its stem at the left) and a clump of leaves. The bark takes its white from the middle of the
 *  clump's last leaf: a patch of its own would have to lie in a part, and was a solid square in the corner of every clump. */
const BOUGH = [0.004, 0.496] as const;
const CLUMP = [0.504, 0.996] as const;
const DOT = [0.75, 0.5] as const;

/** A fixed little random run, so a picture or a tree is the same on every visit and takes nothing from the district's own numbers. */
function run(seed: number): () => number {
  let s = (Math.imul(Math.round(seed * 97) + 1, 2654435761) ^ 0x5bd1e995) >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
}

function paint(): THREE.CanvasTexture {
  const canvas = keptCanvas(W, H);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.clearRect(0, 0, W, H);
  // a breath of green everywhere, so the cut edges do not go black when the picture is shrunk
  g.fillStyle = 'rgba(150,165,130,0.06)';
  g.fillRect(0, 0, W, H);
  const r = run(7);
  const tones = ['#ffffff', '#e2ead2', '#c3ceb2', '#99a78a', '#75836a'];
  g.lineCap = 'round';
  // the bough: a stem with side twigs, short needles on all of them
  g.strokeStyle = '#8a7a62';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(2, 128);
  g.lineTo(244, 128);
  g.stroke();
  for (let i = 0; i < 34; i++) {
    const t = i / 34;
    const x = 6 + t * 226;
    const side = i % 2 ? 1 : -1;
    const len = (1 - t * 0.82) * 112 * (0.75 + r() * 0.25) * Math.min(1, 0.45 + t * 4);
    const lean = 0.62 + r() * 0.35;
    for (let k = 0; k < 24; k++) {
      const d = (k / 24) * len;
      const px = x + Math.sin(lean) * d * 0.75;
      const py = 128 + side * Math.cos(lean) * d * 1.12;
      for (const s of [-1, 1]) {
        const a = side * (1.25 - lean) + s * (0.55 + r() * 0.35);
        const n = 11 + r() * 8;
        g.strokeStyle = tones[Math.floor(r() * tones.length)];
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + Math.cos(a) * n, py + Math.sin(a) * n);
        g.stroke();
      }
    }
  }
  // the clump: leaves thick in the middle and loose at the rim
  for (let i = 0; i < 620; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.pow(r(), 0.62) * (92 + 20 * Math.sin(a * 5 + 1));
    g.fillStyle = tones[Math.min(4, Math.floor(r() * 3.2 + (i < 260 ? 2 : 0)))];
    g.beginPath();
    g.ellipse(384 + Math.cos(a) * d, 128 + Math.sin(a) * d, 9.5, 4.6, r() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(DOT[0] * W, DOT[1] * H, 9.5, 5, 0.6, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const PINES = [0x49683a, 0x3d5c36, 0x587544].map((c) => new THREE.Color(c));
const LEAVES = [0x7c9c4c, 0x8dab58, 0x6b8d46].map((c) => new THREE.Color(c));
const BARK = new THREE.Color(0x6b5238);
const PINE_BARK = new THREE.Color(0x5a4632);
const PALMS = [0x5f7d3f, 0x6b8a48, 0x557239].map((c) => new THREE.Color(c));
const PALM_BARK = new THREE.Color(0x7d6547);

type V = readonly [number, number, number];

/** Collects trees at local positions, then makes one mesh of them. */
export class Foliage {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];

  get corners(): number {
    return this.pos.length / 3;
  }

  private vertex(p: V, n: V, u: number, v: number, c: THREE.Color, shade = 1): number {
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0] / len, n[1] / len, n[2] / len);
    this.uv.push(u, v);
    this.col.push(c.r * shade, c.g * shade, c.b * shade);
    return this.pos.length / 3 - 1;
  }

  /** A card seen from both sides. The back has its own triangles on the same corners: a two-sided material would turn the light round and blacken it. */
  private card(at: readonly [V, V, V, V], heart: V, part: readonly [number, number], c: THREE.Color, shades: readonly [number, number]): void {
    const uv = [[part[0], 0.004], [part[1], 0.004], [part[1], 0.996], [part[0], 0.996]];
    const k = at.map((p, i) => this.vertex(p, [p[0] - heart[0], (p[1] - heart[1]) * 0.8 + 0.5, p[2] - heart[2]], uv[i][0], uv[i][1], c, shades[i === 1 || i === 2 ? 1 : 0]));
    this.idx.push(k[0], k[1], k[2], k[0], k[2], k[3], k[2], k[1], k[0], k[3], k[2], k[0]);
  }

  /** An open tapering limb with four sides. */
  private limb(a: V, z: V, r0: number, r1: number, c: THREE.Color): void {
    const d = new THREE.Vector3(z[0] - a[0], z[1] - a[1], z[2] - a[2]).normalize();
    const s = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize();
    const t = d.clone().cross(s);
    const first = this.corners;
    for (const [p, r] of [[a, r0], [z, r1]] as const) {
      for (let i = 0; i < 4; i++) {
        const cos = Math.cos((i * Math.PI) / 2);
        const sin = Math.sin((i * Math.PI) / 2);
        const n: V = [s.x * cos + t.x * sin, s.y * cos + t.y * sin, s.z * cos + t.z * sin];
        this.vertex([p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n, DOT[0], DOT[1], c);
      }
    }
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.idx.push(first + i, first + j, first + 4 + j, first + i, first + 4 + j, first + 4 + i);
    }
  }

  /** A pine `h` metres tall: a bent trunk, seven rings of boughs that hang a little, none of them quite level, and a loose top. */
  pine(x: number, y: number, z: number, h: number, seed: number): void {
    const r = run(seed);
    const c = PINES[Math.floor(r() * 3)];
    const [lx, lz] = [(r() - 0.5) * h * 0.09, (r() - 0.5) * h * 0.09];
    const stem = (t: number): V => [x + lx * t * t, y + h * t, z + lz * t * t];
    this.limb([x, y - 0.4, z], stem(0.93), 0.05 + h * 0.018, 0.04, PINE_BARK);
    const clear = 0.12 + r() * 0.1;
    let turn = r() * 6.28;
    for (let ring = 0; ring < 7; ring++) {
      const t = clear + (0.93 - clear) * (ring / 6.4);
      const heart = stem(t);
      const reach = h * (0.29 * Math.pow(1 - t, 0.72) + 0.045);
      const n = ring === 6 ? 3 : 4;
      turn += 0.8 + r() * 0.5;
      for (let i = 0; i < n; i++) {
        const a = turn + (i * Math.PI * 2) / n + (r() - 0.5) * 0.5;
        const len = reach * (0.8 + r() * 0.42);
        const wide = len * 0.52;
        const drop = ring === 6 ? 0.75 : 0.16 - t * 0.1 - r() * 0.34;
        const roll = (i % 2 ? 1 : -1) * (0.35 + r() * 0.55);
        const out: V = [Math.cos(a) * Math.cos(drop), Math.sin(drop), Math.sin(a) * Math.cos(drop)];
        const side: V = [-Math.sin(a) * Math.cos(roll), Math.sin(roll), Math.cos(a) * Math.cos(roll)];
        const p = (along: number, across: number): V => [heart[0] + out[0] * along + side[0] * across, heart[1] + out[1] * along + side[1] * across, heart[2] + out[2] * along + side[2] * across];
        this.card([p(0, -wide), p(len, -wide), p(len, wide), p(0, wide)], heart, BOUGH, c, [0.62, 1.05]);
      }
    }
  }

  /** A canopy tree `h` metres tall, in the Strip's mesquite-and-acacia manner: a leaning trunk that forks in three, a loose clump of leaves on each fork and on top. */
  broadleaf(x: number, y: number, z: number, h: number, seed: number): void {
    const r = run(seed + 0.5);
    const c = LEAVES[Math.floor(r() * 3)];
    const up = h * 0.36;
    const fork: V = [x + (r() - 0.5) * 0.5, y + up, z + (r() - 0.5) * 0.5];
    this.limb([x, y - 0.2, z], fork, 0.12 + h * 0.018, 0.12, BARK);
    const a0 = r() * 6.28;
    const heads: Array<[V, number]> = [[[fork[0], y + h * 0.82, fork[2]], h * 0.25]];
    for (let k = 0; k < 3; k++) {
      const a = a0 + k * 2.094 + (r() - 0.5) * 0.4;
      const head: V = [fork[0] + Math.cos(a) * h * 0.27, y + h * (0.6 + r() * 0.1), fork[2] + Math.sin(a) * h * 0.27];
      this.limb([fork[0], fork[1] - 0.15, fork[2]], head, 0.1, 0.05, BARK);
      heads.push([head, h * (0.23 + r() * 0.04)]);
    }
    for (const [head, size] of heads) {
      for (let i = 0; i < 6; i++) {
        // four stand round the clump, two lie across it
        const a = i * 0.785 + r() * 0.5;
        const tip = i < 4 ? 0.25 + (r() - 0.5) * 0.5 : 1.25 + r() * 0.3;
        const s = size * (1.05 + r() * 0.3);
        const u: V = [Math.cos(a) * s, 0, Math.sin(a) * s];
        const v: V = [-Math.sin(a) * Math.sin(tip) * s, Math.cos(tip) * s * 0.82, Math.cos(a) * Math.sin(tip) * s];
        const m: V = [head[0] + (r() - 0.5) * size * 0.5, head[1] + (r() - 0.5) * size * 0.3, head[2] + (r() - 0.5) * size * 0.5];
        const p = (q: number, w: number): V => [m[0] + u[0] * q + v[0] * w, m[1] + u[1] * q + v[1] * w, m[2] + u[2] * q + v[2] * w];
        this.card([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], [head[0], head[1] - size * 0.4, head[2]], CLUMP, c, [0.92, 0.92]);
      }
    }
  }

  /** A date palm, `h` metres to the foot of its crown: a stout trunk and long fronds, the young ones standing and the old ones hanging. About 120 corners. */
  palm(x: number, y: number, z: number, h: number, seed: number): void {
    const r = run(seed + 0.25);
    const c = PALMS[Math.floor(r() * 3)];
    const top: V = [x + (r() - 0.5) * h * 0.06, y + h, z + (r() - 0.5) * h * 0.06];
    this.limb([x, y - 0.3, z], top, 0.34, 0.24, PALM_BARK);
    const turn = r() * 6.28;
    const n = 18;
    for (let i = 0; i < n; i++) {
      const a = turn + i * 2.39996;
      const rise = 1.25 - (i / n) * 1.75 + (r() - 0.5) * 0.2;
      const len = 3.1 + r() * 0.7;
      const wide = len * 0.17;
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      const first = this.corners;
      let [out, up] = [0.12, 0.1];
      for (let k = 0; k < 3; k++) {
        if (k) {
          const bend = rise - k * 0.62;
          out += Math.cos(bend) * len * 0.5;
          up += Math.sin(bend) * len * 0.5;
        }
        const u = BOUGH[0] + (BOUGH[1] - BOUGH[0]) * (k / 2);
        for (const e of [-1, 1]) this.vertex([top[0] + ca * out - sa * e * wide, top[1] + up, top[2] + sa * out + ca * e * wide], [ca * 0.5, 1, sa * 0.5], u, e < 0 ? 0.004 : 0.996, c, 0.7 + k * 0.2);
      }
      for (const k of [first, first + 2]) this.idx.push(k, k + 2, k + 3, k, k + 3, k + 1, k + 3, k + 2, k, k + 1, k + 3, k);
    }
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }

  /** One mesh of everything collected; nothing if nothing was. */
  mesh(material: THREE.Material): THREE.Mesh | null {
    if (!this.idx.length) return null;
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

const made = new WeakMap<object, THREE.Material>();
/** The one leaf material of a district. */
export function foliageMaterial(b: DistrictBuilder): THREE.Material {
  let m = made.get(b);
  if (!m) {
    m = b.res.material(soft(new THREE.MeshStandardMaterial({ map: sharedPicture(b.res, 'leaves', paint), vertexColors: true, alphaTest: 0.38, roughness: 1 })));
    made.set(b, m);
  }
  return m;
}
