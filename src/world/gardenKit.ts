import * as THREE from 'three';
import { viewer, type WorldBuilder } from './builder';
import { Kit, vcMat } from './interiorKit';
import { palmPieces } from './props';
import { Merger } from './southKit';
import { canvasTex } from './themedKit';
import { rng } from './textures';
import { addWater } from './waterSurface';

/*
 * What a hotel garden is made of: ponds with their real outline, boulders, paths, lawns, bushes, palms, falling water (the Flamingo's garden, Wynn's Lake of
 * Dreams). Everything is placed in world numbers; the ground of the true-size map lies at y -0.02 and is drawn without depth, so a few centimetres cover it.
 */

export type Pt = readonly [number, number];

/** An outline laid flat (its holes left open), its picture's metres counted from the world's own zero, `tile` metres to a picture. */
export function flat(ring: readonly Pt[], y: number, tile = 1, holes: readonly (readonly Pt[])[] = []): THREE.BufferGeometry {
  const s = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  worldUv(g, tile);
  return g;
}

function worldUv(g: THREE.BufferGeometry, tile: number): void {
  const p = g.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([p.getX(i) / tile, -p.getZ(i) / tile], i * 2);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** A path `width` wide through the points, rounded at its bends. */
export function ribbon(points: readonly Pt[], width: number, y: number, tile = 1): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const n = Math.max(6, Math.round(curve.getLength() / 1.2));
  const at = curve.getSpacedPoints(n);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = at[Math.max(0, i - 1)];
    const c = at[Math.min(n, i + 1)];
    const l = Math.hypot(c.x - a.x, c.z - a.z) || 1;
    const [nx, nz] = [(-(c.z - a.z) / l) * (width / 2), ((c.x - a.x) / l) * (width / 2)];
    pos.push(at[i].x + nx, y, at[i].z + nz, at[i].x - nx, y, at[i].z - nz);
    if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the normals must be up whichever way the points run
  if (g.getAttribute('normal').getY(0) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  worldUv(g, tile);
  return g;
}

export function inRing(x: number, z: number, r: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
}

/** How far (x, z) is from the outline. */
export function toRing(x: number, z: number, r: readonly Pt[]): number {
  let best = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j];
    const [dx, dz] = [r[i][0] - ax, r[i][1] - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
}

// ---------------------------------------------------------------- pictures

const kept = new Map<string, THREE.MeshStandardMaterial>();
function painted(key: string, size: number, rough: number, draw: (c: CanvasRenderingContext2D, s: number, r: () => number) => void): THREE.MeshStandardMaterial {
  let m = kept.get(key);
  if (!m) {
    const map = canvasTex(size, size, (c, s) => draw(c, s, rng(key.length * 97 + size)), true);
    m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: rough });
    kept.set(key, m);
  }
  return m;
}
/** A blot drawn again over the edges it crosses, so the picture repeats without a seam. */
function blot(c: CanvasRenderingContext2D, s: number, x: number, y: number, rx: number, ry: number, turn: number): void {
  for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
    if (x + dx + rx + ry < 0 || x + dx - rx - ry > s || y + dy + rx + ry < 0 || y + dy - rx - ry > s) continue;
    c.beginPath();
    c.ellipse(x + dx, y + dy, rx, ry, turn, 0, Math.PI * 2);
    c.fill();
  }
}

/** Sandstone: soft bands, stains and pits. Tinted by the stone's own colour. */
export const stoneMat = (): THREE.MeshStandardMaterial =>
  painted('garden-stone', 256, 0.92, (c, s, r) => {
    c.fillStyle = '#e4dcd6';
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 60; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(120,84,70,0.10)' : 'rgba(255,250,244,0.16)';
      blot(c, s, r() * s, r() * s, 20 + r() * 60, 3 + r() * 9, (r() - 0.5) * 0.5);
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = r() < 0.6 ? 'rgba(84,58,48,0.22)' : 'rgba(255,255,255,0.3)';
      blot(c, s, r() * s, r() * s, 0.6 + r() * 1.8, 0.6 + r(), r() * 3);
    }
    c.strokeStyle = 'rgba(70,46,40,0.35)';
    c.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) {
      let [x, y] = [r() * s, r() * s];
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 5; k++) c.lineTo((x += (r() - 0.3) * 26), (y += (r() - 0.5) * 20));
      c.stroke();
    }
  });

/** Mown grass: short strokes of a few greens. */
export const lawnMat = (): THREE.MeshStandardMaterial =>
  painted('garden-lawn', 256, 0.95, (c, s, r) => {
    c.fillStyle = '#6f9a45';
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(70,110,44,0.22)' : 'rgba(150,186,92,0.18)';
      blot(c, s, r() * s, r() * s, 14 + r() * 34, 10 + r() * 22, r() * 3);
    }
    for (let i = 0; i < 3600; i++) {
      c.fillStyle = ['rgba(52,88,34,0.5)', 'rgba(140,180,84,0.45)', 'rgba(98,140,58,0.5)'][Math.floor(r() * 3)];
      blot(c, s, r() * s, r() * s, 0.6, 2 + r() * 2.4, (r() - 0.5) * 1.2);
    }
  });

/** The garden's paths: pale concrete stamped as big flagstones. */
export const flagMat = (): THREE.MeshStandardMaterial =>
  painted('garden-flags', 256, 0.85, (c, s, r) => {
    c.fillStyle = '#d8c4b0';
    c.fillRect(0, 0, s, s);
    const n = 4;
    const w = s / n;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const v = 200 + Math.floor(r() * 34);
        c.fillStyle = `rgb(${v + 12},${v - 8},${v - 26})`;
        const o = j % 2 ? w / 2 : 0;
        for (const dx of [0, -s]) c.fillRect(i * w + o + dx + 1.5, j * w + 1.5, w - 3, w - 3);
      }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(90,66,52,0.14)' : 'rgba(255,250,240,0.2)';
      blot(c, s, r() * s, r() * s, 0.8 + r() * 1.4, 0.8 + r(), 0);
    }
  });

// ---------------------------------------------------------------- stones

/** One boulder standing on y 0: `w` along x, `h` high, `d` along z, squared off and chipped by its seed. `fine` for the big ones. */
export function boulder(seed: number, w: number, h: number, d: number, fine = false): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, fine ? 2 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const r = rng(seed * 7 + 3);
  // a few flat faces: every corner is brought in to the nearest of these planes
  const cuts = Array.from({ length: 7 }, () => ({ n: new THREE.Vector3(r() - 0.5, (r() - 0.35) * 0.9, r() - 0.5).normalize(), at: 0.55 + r() * 0.3 }));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const c of cuts) {
      const over = v.dot(c.n) - c.at;
      if (over > 0) v.addScaledVector(c.n, -over);
    }
    const n = Math.sin(v.x * 9.1 + v.y * 13.7 + v.z * 7.3 + seed) * 0.035;
    v.multiplyScalar(1 + n);
    p.setXYZ(i, v.x * w * 0.62, Math.max(-0.05, (v.y * 0.75 + 0.42) * h * 0.92), v.z * d * 0.62);
  }
  g.computeVertexNormals();
  g.rotateY(r() * 0.6 - 0.3);
  // its picture is laid on from the side each face looks to
  const q = g.getAttribute('position');
  const m = g.getAttribute('normal');
  const uv = new Float32Array(q.count * 2);
  for (let i = 0; i < q.count; i++) {
    const [ax, ay, az] = [Math.abs(m.getX(i)), Math.abs(m.getY(i)), Math.abs(m.getZ(i))];
    const a = ay > ax && ay > az ? [q.getX(i), q.getZ(i)] : ax > az ? [q.getZ(i), q.getY(i)] : [q.getX(i), q.getY(i)];
    uv.set([a[0] / 2.2 + seed * 0.37, a[1] / 2.2], i * 2);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** The pink-red rock both the Flamingo's pond and its waterfalls are set with. */
export const RED_ROCK = [0xc98a78, 0xd49c88, 0xb97765, 0xc9927c, 0xdbac98] as const;

/** Stones along an outline, touching each other, as a pond is edged. `skip` leaves a gap (a bridge, a place to stand). Solid enough to step on. */
export function edging(b: WorldBuilder, k: Kit, ring: readonly Pt[], colors: readonly number[], seed: number, size: [number, number], skip: (x: number, z: number) => boolean = () => false): void {
  const r = rng(seed);
  const curve = new THREE.CatmullRomCurve3(ring.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const len = curve.getLength();
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  for (let at = 0, i = 0; at < len - 0.4; i++) {
    const w = size[0] + r() * (size[1] - size[0]);
    curve.getPointAt(Math.min(1, (at + w / 2) / len), p);
    curve.getTangentAt(Math.min(1, (at + w / 2) / len), t);
    at += w * 0.92;
    const h = 0.2 + r() * 0.2 + (r() < 0.1 ? 0.2 : 0);
    const [turn, c] = [Math.atan2(-t.z, t.x) + (r() - 0.5) * 0.35, colors[Math.floor(r() * colors.length)]];
    const d = 0.55 + r() * 0.3;
    if (skip(p.x, p.z)) continue;
    k.add(boulder(seed * 31 + i, w * 1.08, h, d), stoneMat(), c, p.x, 0, p.z, turn);
    const half = 0.3;
    b.collider(p.x - half, p.x + half, p.z - half, p.z + half, 0, h * 0.8);
  }
}

// ---------------------------------------------------------------- green

const LEAVES = [0x3f6b34, 0x4d7c3a, 0x5b8a40, 0x35602f, 0x6b9445];
/** A round bush `r` wide, a few clumps of leaves; with `bloom` it flowers. */
export function bush(k: Kit, x: number, z: number, r: number, seed: number, bloom?: number, y0 = 0): void {
  const q = rng(seed + 11);
  const n = r > 1.1 ? 4 : 3;
  const green = LEAVES[seed % LEAVES.length];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + q() * 1.2;
    const s = r * (0.55 + q() * 0.25);
    const o = r * 0.42;
    const high = s * (0.8 + q() * 0.3);
    const tone = i % 2 ? green : LEAVES[(seed + i) % LEAVES.length];
    // a dark ball, and the leaves that stand out of it all round
    k.add(leaves(seed + i).scale(s * 0.86, high * 0.86, s * 0.86), vcMat(0.95), new THREE.Color(tone).multiplyScalar(0.55).getHex(), x + Math.cos(a) * o, y0 + s * 0.62, z + Math.sin(a) * o);
    k.add(sprigs(seed + i, Math.round(34 + r * 26), 0.32 / Math.max(0.5, s)).scale(s, high, s), vcMat(0.95), tone, x + Math.cos(a) * o, y0 + s * 0.62, z + Math.sin(a) * o);
  }
  if (bloom === undefined) return;
  for (let i = 0; i < 9; i++) {
    const a = q() * Math.PI * 2;
    const e = q() * 1.2;
    k.add(new THREE.IcosahedronGeometry(0.07 + q() * 0.05, 0), vcMat(0.7), bloom, x + Math.cos(a) * Math.cos(e) * r * 0.86, y0 + 0.3 + Math.sin(e) * r * 0.95, z + Math.sin(a) * Math.cos(e) * r * 0.86);
  }
}
/** The leaves of a clump of radius 1: `count` pointed ones all over it, `size` long, one triangle each and lit as the clump is. */
function sprigs(seed: number, count: number, size: number): THREE.BufferGeometry {
  const q = rng(seed * 53 + 5);
  const pos: number[] = [];
  const nor: number[] = [];
  const [out, side, up, at] = Array.from({ length: 4 }, () => new THREE.Vector3());
  for (let i = 0; i < count; i++) {
    const y = 1 - (1.66 * (i + 0.5)) / count;
    const a = i * 2.399963 + q() * 0.6;
    const flat = Math.sqrt(Math.max(0, 1 - y * y));
    out.set(Math.cos(a) * flat, y, Math.sin(a) * flat);
    side.set(q() - 0.5, q() - 0.5, q() - 0.5).cross(out).normalize();
    up.crossVectors(out, side).normalize();
    at.copy(out).multiplyScalar(0.8 + q() * 0.16);
    const len = size * (0.8 + q() * 0.6);
    const wide = len * 0.3;
    const lift = 0.35 + q() * 0.7;
    const p = (along: number, across: number): number[] => [0, 1, 2].map((e) => at.getComponent(e) + up.getComponent(e) * along * len + side.getComponent(e) * across * wide + out.getComponent(e) * along * len * lift);
    for (const c of [p(0, -1), p(0, 1), p(1, 0)]) {
      pos.push(...c);
      nor.push(out.x, out.y * 0.8 + 0.2, out.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

/** A clump of leaves: a round solid with every corner pushed in or out, lit as a ball. */
function leaves(seed: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    n.setXYZ(i, v.x, v.y * 0.9 + 0.1, v.z);
    const h = Math.sin(v.x * 12.9898 + v.y * 78.233 + v.z * 37.719 + seed * 4.137) * 43758.5453;
    v.multiplyScalar(0.74 + (h - Math.floor(h)) * 0.46);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Palms, sagos (a crown on the ground) and their trunks' solids: [x, z, height, 'fan' | 'date' | 'sago']. */
export function palms(b: WorldBuilder, list: readonly (readonly [number, number, number, 'fan' | 'date' | 'sago'])[], seed: number): void {
  const mg = new Merger();
  list.forEach(([x, z, h, kind], i) => {
    const sago = kind === 'sago';
    for (const p of palmPieces(sago ? 1.5 : h, false, seed + i, sago ? 'date' : kind)) {
      const g = p.geo.clone().applyMatrix4(p.matrix);
      if (sago) g.translate(0, -1.35, 0).scale(h, h, h);
      g.translate(x, 0, z);
      mg.add(g, p.mat, p.cast);
    }
    if (!sago) b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, h, true);
  });
  mg.flush(b);
}

// ---------------------------------------------------------------- water

/** Ponds: one sheet of moving water for each outline. `into`: the group of the room it is in, for water indoors. */
export function ponds(b: WorldBuilder, list: readonly { ring: readonly Pt[]; holes?: readonly (readonly Pt[])[]; y?: number }[], color: number, calm = 0.4, into: THREE.Object3D = b.scene): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.14, metalness: 0.25 });
  const all = list.flatMap((q) => q.ring);
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
  const [z0, z1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  // the shader paints its foam along a rectangle; a pond's edge is its stones, so that rectangle lies well outside
  addWater(b, m, { rect: [x0 - 20, x1 + 20, z0 - 20, z1 + 20], calm });
  for (const q of list) {
    const me = new THREE.Mesh(flat(q.ring, q.y ?? 0.03, 1, q.holes), m);
    me.receiveShadow = true;
    into.add(me);
  }
  return m;
}

let fallMap: THREE.CanvasTexture | null = null;
/** Falling water: threads and clots of white, clear between, going round without a seam. */
export function fallTexture(): THREE.CanvasTexture {
  return (fallMap ??= canvasTex(
    128,
    512,
    (c, w, h) => {
      const r = rng(71);
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < 210; i++) {
        const [x, y] = [r() * w, r() * h];
        const [t, l] = [1 + r() * (i < 40 ? 7 : 2.4), 40 + r() * 190];
        const a = i < 40 ? 0.12 + r() * 0.14 : 0.3 + r() * 0.5;
        for (const dx of [-w, 0, w])
          for (const dy of [-h, 0, h]) {
            if (x + dx > w + 9 || x + dx < -9 || y + dy > h || y + dy + l < 0) continue;
            const g = c.createLinearGradient(0, y + dy, 0, y + dy + l);
            g.addColorStop(0, 'rgba(255,255,255,0)');
            g.addColorStop(0.35, `rgba(255,255,255,${a.toFixed(2)})`);
            g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g;
            c.fillRect(x + dx, y + dy, t, l);
          }
      }
    },
    true,
  ));
}

/**
 * Sheets of falling water, all moving together: each from its lip (x, y1, z), `w` wide, looking along `yaw`, down to y0 and `out` metres forward as it
 * falls, with white water where it lands. One mesh for the water, one for the foam. `into`: the group of the room it falls in, for water indoors.
 */
export function falls(b: WorldBuilder, list: readonly { x: number; z: number; y0: number; y1: number; w: number; yaw: number; out?: number }[], tint = 0xffffff, into: THREE.Object3D = b.scene): THREE.MeshBasicMaterial {
  const map = fallTexture();
  const sheet = new THREE.MeshBasicMaterial({ map, color: tint, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const STEPS = 6;
  for (const f of list) {
    const [sx, sz] = [Math.sin(f.yaw), Math.cos(f.yaw)];
    const h = f.y1 - f.y0;
    for (const [off, w] of [[0, f.w], [0.07, f.w * 0.82]] as const) {
      const base = pos.length / 3;
      for (let i = 0; i <= STEPS; i++) {
        const t = i / STEPS;
        const n = (f.out ?? 0.25) * Math.sqrt(t) + off;
        const y = f.y1 - h * t * t * 0.55 - h * t * 0.45;
        for (const s of [-0.5, 0.5]) {
          pos.push(f.x + sx * n + sz * s * w, y, f.z + sz * n - sx * s * w);
          uv.push((s * w) / 2.6 + off * 5, 1 - (h * t) / 5);
        }
        if (i < STEPS) idx.push(base + i * 2, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 3);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const me = new THREE.Mesh(g, sheet);
  me.renderOrder = 3;
  into.add(me);
  // the foam: a few soft rounds a sheet that swell and turn
  const n = list.reduce((s, f) => s + Math.max(2, Math.round(f.w * 1.6)), 0);
  const foam = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: froth(), color: tint, transparent: true, depthWrite: false }), n);
  foam.frustumCulled = false;
  foam.renderOrder = 2;
  into.add(foam);
  const spots = list.flatMap((f) => {
    const c = Math.max(2, Math.round(f.w * 1.6));
    return Array.from({ length: c }, (_, i): [number, number, number, number] => {
      const s = ((i + 0.5) / c - 0.5) * f.w;
      const o = (f.out ?? 0.25) + 0.2;
      return [f.x + Math.sin(f.yaw) * o + Math.cos(f.yaw) * s, f.y0 + 0.02 + i * 0.001, f.z + Math.cos(f.yaw) * o - Math.sin(f.yaw) * s, 0.8 + (f.y1 - f.y0) * 0.14];
    });
  });
  const m = new THREE.Matrix4();
  const size = new THREE.Vector3();
  const day = new THREE.Color(tint);
  const dark = new THREE.Color(tint).multiplyScalar(0.5);
  b.every((_dt, t, night) => {
    map.offset.y = (t * 0.55) % 1;
    spots.forEach(([x, y, z, r], i) => {
      const s = r * (1 + 0.16 * Math.sin(t * 6 + i * 2.1));
      m.makeRotationY(i * 1.3 + Math.floor(t * 7 + i) * 2.4).scale(size.set(s, 1, s)).setPosition(x, y, z);
      foam.setMatrixAt(i, m);
    });
    foam.instanceMatrix.needsUpdate = true;
    sheet.color.copy(day).lerp(dark, night);
    (foam.material as THREE.MeshBasicMaterial).color.copy(sheet.color);
  });
  return sheet;
}

let frothMap: THREE.CanvasTexture | null = null;
function froth(): THREE.CanvasTexture {
  return (frothMap ??= canvasTex(64, 64, (c) => {
    const r = rng(19);
    for (let i = 0; i < 170; i++) {
      const a = r() * Math.PI * 2;
      const d = 29 * Math.sqrt(r());
      c.fillStyle = `rgba(255,255,255,${(0.15 + 0.6 * r() * (1 - d / 32)).toFixed(2)})`;
      c.beginPath();
      c.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 0.8 + r() * 2.6, 0, Math.PI * 2);
      c.fill();
    }
  }));
}

/** Draws this district's part of the world only while the camera is within the box: a place that nothing outside it can see costs nothing out there. */
export function seenFrom(b: WorldBuilder, x0: number, x1: number, z0: number, z1: number, top: number): void {
  const scene = b.scene;
  b.every(() => {
    const c = viewer.cam;
    const v = c.x > x0 && c.x < x1 && c.z > z0 && c.z < z1 && c.y < top;
    b.root.visible = v;
    scene.visible = v;
  });
}
