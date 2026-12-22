// The Roman parts Caesars Palace is made of: the white towers with their pediments and red roofs, colonnades, cypresses, palms,
// statues and fountain rings. Everything goes through `b.res` and every random number is b.rand.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, Skin, footprintColliders, frame, roof, solid, type FacadeStyle, type Pt, type RGB } from './heroNynyKit.ts';

export const WHITE_WALL: FacadeStyle = { wall: '#ded8ca', glass: '#2f3943', trim: '#c4bcaa', pattern: 'piers', bayW: 4.2, floorH: 3.9, lit: 0.13, light: '#ffd9a0', rough: 0.7 };
export const BALCONY: FacadeStyle = { wall: '#d8d0bf', glass: '#333c44', trim: '#efe9da', pattern: 'ribbon', bayW: 3.6, floorH: 3.4, lit: 0.16, light: '#ffd9a0' };
export const ARCHES: FacadeStyle = { wall: '#ddd6c6', glass: '#333b44', trim: '#f0eadb', pattern: 'arch', bayW: 4.2, floorH: 6.5, lit: 0.3, light: '#ffd292' };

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

  /** A round column with a base and a gilded capital. */
  column(x: number, y: number, z: number, h: number, r: number, gilt = false): void {
    this.stone.add(new THREE.CylinderGeometry(r * 0.85, r, h, 10, 1, true), x, y + h / 2, z);
    this.stone.add(new THREE.BoxGeometry(r * 2.6, r * 0.8, r * 2.6), x, y + r * 0.4, z);
    (gilt ? this.gold : this.stone).add(new THREE.CylinderGeometry(r * 1.45, r * 0.85, r * 1.7, 10), x, y + h - r * 0.85, z);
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
    this.stone.mesh(b, solid(b, 0xd9d2c1, 0.75), true);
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

/** Tall thin cypresses, one merged pile. */
export function cypresses(b: DistrictBuilder, at: ReadonlyArray<Pt>, y0: number): void {
  const green = new Pile();
  for (const [x, z] of at) {
    const h = 5 + b.rand() * 3;
    const r = 0.65 + b.rand() * 0.25;
    green.add(new THREE.ConeGeometry(r, h * 0.62, 8), x, y0 + h * 0.67, z);
    green.add(new THREE.CylinderGeometry(r, r * 0.7, h * 0.36, 8), x, y0 + h * 0.18, z);
  }
  green.mesh(b, solid(b, 0x3d6237, 0.95), true);
}

/** Tall Washington palms, the kind that line the front. */
export function palms(b: DistrictBuilder, at: ReadonlyArray<Pt>, y0: number): void {
  const trunk = new Pile();
  const crown = new Pile();
  for (const [x, z] of at) {
    const h = 13 + b.rand() * 6;
    trunk.add(new THREE.CylinderGeometry(0.2, 0.34, h, 7), x, y0 + h / 2, z);
    trunk.add(new THREE.SphereGeometry(0.75, 8, 6), x, y0 + h - 0.5, z);
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 + b.rand() * 0.3;
      const droop = (i % 3) * 0.32 - 0.25;
      const leaf = new THREE.ConeGeometry(0.62, 3.4, 4);
      leaf.scale(1, 1, 0.14);
      leaf.rotateZ(-Math.PI / 2 - droop); // lie it out along x, tip away from the trunk
      crown.add(leaf, x + Math.cos(a) * 1.55, y0 + h - droop * 1.6, z - Math.sin(a) * 1.55, 0, a);
    }
  }
  trunk.mesh(b, solid(b, 0x8d7150, 0.95), true);
  crown.mesh(b, solid(b, 0x4c6b2c, 0.9), true);
}

/** A white figure on a plinth, one arm raised. */
export function statue(pile: Pile, x: number, y: number, z: number, h: number): void {
  pile.add(new THREE.BoxGeometry(h * 0.5, h * 0.5, h * 0.5), x, y + h * 0.25, z);
  const Y = y + h * 0.5;
  pile.add(new THREE.CylinderGeometry(h * 0.1, h * 0.19, h * 0.62, 9), x, Y + h * 0.31, z);
  pile.add(new THREE.CylinderGeometry(h * 0.14, h * 0.1, h * 0.24, 9), x, Y + h * 0.72, z);
  pile.add(new THREE.SphereGeometry(h * 0.085, 10, 8), x, Y + h * 0.93, z);
  pile.bar(new THREE.Vector3(x + h * 0.12, Y + h * 0.8, z), new THREE.Vector3(x + h * 0.32, Y + h * 1.08, z + h * 0.1), h * 0.035, 6);
  pile.bar(new THREE.Vector3(x - h * 0.12, Y + h * 0.8, z), new THREE.Vector3(x - h * 0.2, Y + h * 0.5, z + h * 0.08), h * 0.035, 6);
}

/** A ring of jets standing in a basin. */
export function jetRing(spray: Pile, x: number, y: number, z: number, r: number, h: number): void {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    spray.add(new THREE.ConeGeometry(0.09, h * 0.3, 5), x + Math.cos(a) * r, y + h * 0.15, z + Math.sin(a) * r);
  }
  for (const [off, top] of [[0, 1], [r * 0.3, 0.72], [-r * 0.3, 0.64]] as const) {
    spray.add(new THREE.CylinderGeometry(0.34, 0.1, h * top, 8, 1, true), x + off, y + (h * top) / 2, z);
    const head = new THREE.SphereGeometry(0.5, 8, 6);
    head.scale(1, 1.9, 1);
    spray.add(head, x + off, y + h * top, z);
  }
}
