// The Roman parts Caesars Palace is made of: the white towers with their pediments and red roofs, colonnades, cypresses, palms,
// statues and fountain rings. Everything goes through `b.res` and every random number is b.rand.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { marbleFigure, plinth, type Figure } from '../world/marble.ts';
import { Pile, Skin, footprintColliders, frame, roof, solid, type FacadeStyle, type Pt, type RGB } from './heroNynyKit.ts';
import { palms as boulevardPalms } from './heroLinqKit.ts';

export const WHITE_WALL: FacadeStyle = { wall: '#ded8ca', glass: '#2f3943', trim: '#c4bcaa', pattern: 'piers', bayW: 4.2, floorH: 3.9, lit: 0.13, light: '#ffd9a0', rough: 0.7 };
export const BALCONY: FacadeStyle = { wall: '#d8d0bf', glass: '#333c44', trim: '#efe9da', pattern: 'ribbon', bayW: 3.6, floorH: 3.4, lit: 0.16, light: '#ffd9a0' };
export const ARCHES: FacadeStyle = { wall: '#ddd6c6', glass: '#333b44', trim: '#f0eadb', pattern: 'arch', bayW: 4.2, floorH: 6.5, lit: 0.3, light: '#ffd292', fine: true };

/** Lamps at the foot of a wall, fading as they climb. */
export const lamps = (from: number, reach: number, s: number) => (y: number): RGB => {
  const k = s * (0.18 + 0.82 * Math.max(0, 1 - Math.max(0, y - from) / reach));
  return [k, k * 0.8, k * 0.5];
};

/** A gable across a roof: a triangular prism `w` wide and `h` high whose ridge runs `len` metres along its own z. */
function gable(w: number, h: number, len: number): { slopes: THREE.BufferGeometry; faces: THREE.BufferGeometry } {
  const tri = (z: number, flip: boolean) => {
    const a = [-w / 2, 0, z];
    const c = [w / 2, 0, z];
    const t = [0, h, z];
    return flip ? [...c, ...a, ...t] : [...a, ...c, ...t];
  };
  const faces = new THREE.BufferGeometry();
  faces.setAttribute('position', new THREE.Float32BufferAttribute([...tri(len / 2, false), ...tri(-len / 2, true)], 3));
  faces.computeVertexNormals();
  faces.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
  const quad = (p: number[], q: number[], r: number[], s: number[]) => [...p, ...q, ...r, ...p, ...r, ...s];
  const L = len / 2 + 0.4;
  const e = w / 2 + 0.5;
  const top = [0, h + 0.35];
  const slopes = new THREE.BufferGeometry();
  slopes.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [...quad([e, 0, L], [e, 0, -L], [top[0], top[1], -L], [top[0], top[1], L]), ...quad([-e, 0, -L], [-e, 0, L], [top[0], top[1], L], [top[0], top[1], -L])],
      3,
    ),
  );
  slopes.computeVertexNormals();
  slopes.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2));
  return { slopes, faces };
}

/** The stone trim, red tiles and gold shared by all the Roman roofs of one district. */
export class Roman {
  readonly stone = new Pile();
  readonly tile = new Pile();
  readonly gold = new Pile();
  private readonly b: DistrictBuilder;
  constructor(b: DistrictBuilder) {
    this.b = b;
  }

  /** A pediment: cream triangle front and back, red roof, a gold boss in the middle. `yaw` turns the ridge. */
  pediment(x: number, y: number, z: number, yaw: number, w: number, h: number, len: number): void {
    const g = gable(w, h, len);
    this.stone.add(g.faces, x, y, z, 0, yaw);
    this.tile.add(g.slopes, x, y, z, 0, yaw);
    this.stone.add(new THREE.BoxGeometry(w + 1.4, 0.9, len + 1.2), x, y - 0.45, z, 0, yaw);
    for (const s of [-1, 1]) {
      const d = s * (len / 2 + 0.15);
      this.gold.add(new THREE.CylinderGeometry(h * 0.22, h * 0.22, 0.25, 10), x + Math.sin(yaw) * d, y + h * 0.34, z + Math.cos(yaw) * d, Math.PI / 2, yaw);
    }
  }

  /** A moulding round a footprint. */
  cornice(ring: ReadonlyArray<Pt>, y: number, out: number, high: number): void {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < 0.3) continue;
      this.stone.add(new THREE.BoxGeometry(len + out, high, out * 2), (a[0] + c[0]) / 2, y, (a[1] + c[1]) / 2, 0, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
    }
  }

  /** A skirt of red tiles along the top of a wall. */
  eaves(ring: ReadonlyArray<Pt>, y: number): void {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < 0.3) continue;
      this.tile.add(new THREE.BoxGeometry(len + 1.4, 1.1, 2.6), (a[0] + c[0]) / 2, y, (a[1] + c[1]) / 2, 0, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
    }
  }

  /** A fluted column on a moulded base, with a leafed capital (gilded when `gilt`). `plain` is for one high up: a round shaft and a bell. */
  column(x: number, y: number, z: number, h: number, r: number, gilt = false, plain = false): void {
    const top = gilt ? this.gold : this.stone;
    this.stone.add(new THREE.BoxGeometry(r * 2.7, r * 0.45, r * 2.7), x, y + r * 0.22, z);
    if (plain) {
      this.stone.add(new THREE.CylinderGeometry(r * 0.85, r, h, 10, 1, true), x, y + h / 2, z);
      top.add(new THREE.CylinderGeometry(r * 1.45, r * 0.85, r * 1.7, 10), x, y + h - r * 0.85, z);
      return;
    }
    for (const [wide, at] of [[1.3, 0.58], [1.14, 0.84]]) this.stone.add(new THREE.CylinderGeometry(r * wide * 0.94, r * wide, r * 0.26, 18), x, y + r * at, z);
    const shaft = h - r * 3.1;
    const flutes = new THREE.CylinderGeometry(r * 0.84, r, shaft, 40, 1, true);
    const p = flutes.getAttribute('position');
    for (let i = 0; i < p.count; i++) if (i % 2) p.setXYZ(i, p.getX(i) * 0.93, p.getY(i), p.getZ(i) * 0.93);
    flutes.computeVertexNormals();
    this.stone.add(flutes, x, y + r * 0.95 + shaft / 2, z);
    const cap = y + h - r * 2.15; // where the capital begins
    top.add(new THREE.CylinderGeometry(r * 0.98, r * 0.98, r * 0.16, 18), x, cap + r * 0.02, z);
    top.add(new THREE.CylinderGeometry(r * 1.2, r * 0.82, r * 1.8, 14, 1, true), x, cap + r * 0.95, z);
    for (const [row, high, out] of [[0, 0.95, 1.02], [1, 1.5, 1.12]]) {
      for (let i = 0; i < 8; i++) {
        const a = ((i + row / 2) / 8) * Math.PI * 2; // leaves, the upper row between the lower, their tips curling out
        const leaf = new THREE.BoxGeometry(r * 0.52, r * high, r * 0.12, 1, 3, 1);
        const q = leaf.getAttribute('position');
        for (let k = 0; k < q.count; k++) {
          const t = q.getY(k) / (r * high) + 0.5;
          q.setXYZ(k, q.getX(k) * (t > 0.9 ? 0.45 : 1), q.getY(k) - (t > 0.9 ? r * 0.1 : 0), q.getZ(k) + r * (0.1 * t + (t > 0.9 ? 0.34 : 0)));
        }
        leaf.computeVertexNormals();
        top.add(leaf, x + Math.sin(a) * r * (out - 0.14), cap + r * (0.1 + high / 2), z + Math.cos(a) * r * (out - 0.14), 0, a);
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2; // a scroll at each corner
      top.add(new THREE.CylinderGeometry(r * 0.24, r * 0.24, r * 0.3, 8), x + Math.sin(a) * r * 1.42, cap + r * 1.62, z + Math.cos(a) * r * 1.42, 0, a, Math.PI / 2);
    }
    this.stone.add(new THREE.BoxGeometry(r * 2.7, r * 0.28, r * 2.7), x, y + h - r * 0.14, z);
  }

  /** A temple front or porch: rows of columns round a rectangle, a beam, and a red gable along its long side. */
  temple(cx: number, y0: number, cz: number, w: number, d: number, h: number, gilt = false): void {
    const along = w >= d;
    const L = along ? w : d;
    const S = along ? d : w;
    const n = Math.max(2, Math.round(L / 6));
    for (let i = 0; i <= n; i++) {
      const u = -L / 2 + 1 + ((L - 2) * i) / n;
      for (const v of [-S / 2 + 1, S / 2 - 1]) {
        const px = cx + (along ? u : v);
        const pz = cz + (along ? v : u);
        this.column(px, y0, pz, h, 0.75, gilt);
        this.b.collider(px - 0.7, px + 0.7, pz - 0.7, pz + 0.7, y0, y0 + h, true);
      }
    }
    this.stone.add(new THREE.BoxGeometry(w, 2, d), cx, y0 + h + 1, cz);
    this.pediment(cx, y0 + h + 2.45, cz, along ? Math.PI / 2 : 0, S, S * 0.18 + 1, L - 1);
  }

  mesh(): void {
    const b = this.b;
    this.stone.mesh(b, floodlit(b, solid(b, 0xd9d2c1, 0.75), 0.3), true);
    this.tile.mesh(b, solid(b, 0xa13f30, 0.8), true);
    this.gold.mesh(b, solid(b, 0xc99b3c, 0.45, 0.35));
  }
}

export interface TowerSkins {
  wall: Skin;
  arches: Skin;
}

/**
 * One white tower: an arcaded foot, a shaft ribbed with giant pilasters, a floor of round-headed windows under the cornice, and
 * pediments along its long sides over red roofs. `H` is the published height, to the top of the pediments.
 */
export function romanTower(b: DistrictBuilder, t: Roman, s: TowerSkins, ring: ReadonlyArray<Pt>, y0: number, H: number, bays = 3): void {
  const f = frame(ring);
  const eave = y0 + H - 9;
  s.arches.prism(ring, y0, y0 + 13, lamps(y0, 16, 0.75), y0);
  s.wall.prism(ring, y0 + 13, eave - 14, lamps(y0 + 13, 34, 0.5), y0 + 13);
  s.wall.piers(ring, y0 + 13, eave - 14, 8.4, 0.8, 1.5, lamps(y0 + 13, 40, 0.75));
  s.arches.prism(ring, eave - 14, eave - 1, lamps(eave - 14, 14, 0.8), eave - 14);
  s.wall.piers(ring, eave - 14, eave - 1, 12.6, 1.1, 1.9, lamps(eave - 14, 16, 1.1));
  t.cornice(ring, y0 + 13, 1.0, 1.1);
  t.cornice(ring, eave - 14, 1.2, 1.2);
  t.cornice(ring, eave - 0.6, 1.6, 1.6);
  roof(b, ring, eave + 0.25, solid(b, 0xa13f30, 0.8));
  // pediments: one in the middle and one near each end of the long sides, and one on each end face
  const yaw = f.yaw; // local x along the building
  const depth = f.d * 0.96;
  for (let i = 0; i < bays; i++) {
    const u = bays === 1 ? 0 : -f.w / 2 + (f.w * (i + 0.5)) / bays;
    const mid = i === (bays - 1) / 2;
    const w = Math.min((f.w / bays) * 0.92, mid ? 26 : 19);
    const [px, pz] = f.at(u, 0);
    t.pediment(px, eave + 1.1, pz, yaw, w, mid ? 7.4 : 5.6, depth + (mid ? 2.4 : 0.6));
  }
  for (const u of [-f.w / 2 + 6, f.w / 2 - 6]) {
    const [px, pz] = f.at(u, 0);
    t.pediment(px, eave + 1.2, pz, yaw + Math.PI / 2, depth * 0.9, 5.4, 12.6);
  }
  footprintColliders(b, ring, y0, eave, 3);
}

/** A tall thin cypress `h` high about its middle: dense, a little ragged, widest low down. */
export function cypressShape(b: DistrictBuilder, h: number, r: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(1, 1, h, 13, 14, true);
  const p = g.getAttribute('position');
  const rough = Array.from({ length: 15 * 13 }, () => b.rand());
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / 14); // 0 is the tip
    const side = (i % 14) % 13;
    const t = 1 - row / 14;
    const wide = r * Math.min(1, 0.55 + t * 2.4) * Math.pow(Math.max(0.0004, 1 - t), 0.6) * 1.12;
    const k = 0.8 + 0.4 * rough[row * 13 + side];
    const q = (side / 13) * Math.PI * 2 + row * 0.24;
    p.setXYZ(i, Math.cos(q) * wide * k, p.getY(i) + (row ? (rough[row * 13 + side] - 0.5) * 0.35 : 0), -Math.sin(q) * wide * k);
  }
  g.computeVertexNormals();
  // (out from the middle: the bark side of a leaf is never seen)
  const n = g.getAttribute('normal');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(n, i);
    if (v.x * p.getX(i) + v.z * p.getZ(i) < 0) v.negate();
    n.setXYZ(i, v.x, v.y + 0.25, v.z);
  }
  return g;
}

/** Cypresses of all sizes, one merged pile. */
export function cypresses(b: DistrictBuilder, at: ReadonlyArray<Pt>, y0: number): void {
  const green = new Pile();
  const trunk = new Pile();
  for (const [x, z] of at) {
    const h = 5.5 + b.rand() * 3;
    const r = 0.62 + b.rand() * 0.2;
    const g = cypressShape(b, h, r);
    green.add(g, x, y0 + h / 2 + 0.3, z);
    trunk.add(new THREE.CylinderGeometry(0.09, 0.13, 0.7, 6, 1, true), x, y0 + 0.35, z);
  }
  const leaf = solid(b, 0x3b5a35, 0.95);
  leaf.side = THREE.DoubleSide;
  green.mesh(b, leaf, true);
  trunk.mesh(b, solid(b, 0x6b5238, 0.95));
}

/** Tall Washington palms, the kind that line the front: the same ones as on the rest of the Boulevard. */
export function palms(b: DistrictBuilder, at: ReadonlyArray<Pt>, y0: number): void {
  boulevardPalms(b, 'fan', [13, 15, 17.5], at.map(([x, z]) => new THREE.Matrix4().makeRotationY(b.rand() * 6).setPosition(x, y0, z)));
}

/** Stone under floodlights after dark: brightest on what faces down and out, as the lamps stand in the ground before it. */
export function floodlit(b: DistrictBuilder, m: THREE.MeshStandardMaterial, night: number): THREE.MeshStandardMaterial {
  m.emissive.set(0xffd2a0);
  m.emissiveIntensity = 0;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\nvec3 floodN = inverseTransformDirection(normal, viewMatrix);\ntotalEmissiveRadiance *= diffuseColor.rgb * (0.42 + 0.58 * clamp(dot(floodN, vec3(0.68, -0.55, 0.49)), 0.0, 1.0) + 0.2 * clamp(floodN.x, 0.0, 1.0));',
    );
  };
  m.customProgramCacheKey = () => 'caesars-flood';
  return b.nightGlow(m, 0, night);
}

/** A marble figure on its stone, `h` high from the ground to where the old plain ones raised their hands; far off or high up, so with few corners. */
export function statue(pile: Pile, x: number, y: number, z: number, h: number, kind: Figure = 'senator', yaw = 0): void {
  pile.add(plinth(h * 0.42, h * 0.5), x, y, z, 0, yaw);
  pile.add(marbleFigure(kind, h, false), x, y + h * 0.5, z, 0, yaw);
}
