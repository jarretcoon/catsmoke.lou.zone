// The front of Caesars Palace at ground level: the long curved roof over the drive with its lit panels, the marble people, and the fountains - rings of
// fine jets bending in over a tall white middle, as in the court between the Boulevard and the door.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { marbleFigure, plinth, type Figure } from '../world/marble.ts';
import { floodlit, type Roman } from './heroCaesarsKit.ts';
import { Pile, canvasTexture, glowing, solid, throughHaze, type Pt } from './heroNynyKit.ts';

/** The line of the roof over the drive (world metres, from north to south); it reaches from `BACK` behind that line to `OUT` before it. */
const LINE: readonly Pt[] = [[-158, -175], [-148, -160], [-145, -140], [-148, -120], [-158, -104]];
const OUT = 3.4;
const BACK = -11.6;
const HIGH = 10;

export function* porch(b: DistrictBuilder, t: Roman, y0: number): Generator<string, void, void> {
  const curve = new THREE.CatmullRomCurve3(LINE.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const long = curve.getLength();
  const N = 56;
  const at = (u: number, s: number, h: number): [number, number, number] => {
    const p = curve.getPointAt(u);
    const d = curve.getTangentAt(u);
    return [p.x + d.z * s, y0 + HIGH + h, p.z - d.x * s];
  };
  /** A strip all along the roof between two lines of its section, its outside to the right of the way from the first to the second. */
  const strip = (a: Pt, c: Pt, uv = false): THREE.BufferGeometry => {
    const pos: number[] = [];
    const nor: number[] = [];
    const tex: number[] = [];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const n = [(c[1] - a[1]) / len, -(c[0] - a[0]) / len];
    for (let i = 0; i < N; i++) {
      for (const [k, q] of [[0, a], [1, c], [1, a], [0, a], [0, c], [1, c]] as const) {
        const u = (i + k) / N;
        const d = curve.getTangentAt(u);
        pos.push(...at(u, q[0], q[1]));
        nor.push(d.z * n[0], n[1], -d.x * n[0]);
        tex.push(...(uv ? [(u * long) / 3, (q[0] - BACK) / 3] : [0, 0]));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
    return g;
  };
  // its edge: a plain band, a moulding, the frieze and the cornice; then the top and the back
  const edge: Pt[] = [[OUT - 0.5, 0], [OUT - 0.5, 0.3], [OUT - 0.2, 0.42], [OUT - 0.2, 0.8], [OUT - 0.4, 0.95], [OUT - 0.4, 1.95], [OUT, 2.15], [OUT, 2.35], [OUT + 0.45, 2.7], [OUT + 0.45, 2.95], [OUT + 0.3, 3.17], [BACK, 3.17], [BACK, 0]]; // (its top a hand over the casino's roof behind it: level with that, the two flicker)
  for (let i = 0; i + 1 < edge.length; i++) t.stone.add(strip(edge[i], edge[i + 1]));
  // the two ends
  for (const [u, turn] of [[0, 1], [1, -1]] as const) {
    const pos: number[] = [];
    for (let i = 0; i < edge.length; i++) {
      const q = edge[(i + 1) % edge.length];
      const three = [at(u, (OUT + BACK) / 2, 1.5), at(u, edge[i][0], edge[i][1]), at(u, q[0], q[1])];
      pos.push(...(turn > 0 ? three : [three[0], three[2], three[1]]).flat());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    t.stone.add(g);
  }
  yield 'porch roof';
  // small blocks under the cornice, and a line of lamps along the lower edge
  const bulbs = new Pile();
  const blocks = Math.round(long / 0.75);
  for (let i = 0; i < blocks; i++) {
    const u = (i + 0.5) / blocks;
    const d = curve.getTangentAt(u);
    const p = at(u, OUT - 0.14, 2.05);
    t.stone.add(new THREE.BoxGeometry(0.36, 0.28, 0.5), p[0], p[1], p[2], 0, Math.atan2(-d.z, d.x));
    const l = at(u, OUT - 0.42, 0.16);
    bulbs.add(new THREE.OctahedronGeometry(0.1), l[0], l[1], l[2]);
  }
  bulbs.mesh(b, glowing(b, 0xfff0d0, 0xffd08a, 1.15, 0.1));
  // the underside: gilt panels sunk between cream beams, a lamp in the middle of each
  const panel = (lit: boolean) => (c: CanvasRenderingContext2D) => {
    const S = 128;
    c.fillStyle = lit ? '#1c1408' : '#e9dfc8';
    c.fillRect(0, 0, S, S);
    const sunk = c.createLinearGradient(0, 14, 0, S - 14);
    sunk.addColorStop(0, lit ? '#4a3210' : '#9a7a3c');
    sunk.addColorStop(1, lit ? '#6e4c1c' : '#d0ab62');
    c.fillStyle = sunk;
    c.fillRect(14, 14, S - 28, S - 28);
    c.lineWidth = 3;
    c.strokeStyle = lit ? '#3a2a10' : '#fbf4e2';
    c.strokeRect(20, 20, S - 40, S - 40);
    c.strokeStyle = lit ? '#2a1c0a' : '#8a6c34';
    c.strokeRect(28, 28, S - 56, S - 56);
    c.fillStyle = lit ? '#8a6428' : '#efe2c0';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2; // a rosette
      c.beginPath();
      c.ellipse(64 + Math.cos(a) * 15, 64 + Math.sin(a) * 15, 10, 4.2, a, 0, Math.PI * 2);
      c.fill();
    }
    const lamp = c.createRadialGradient(64, 64, 1, 64, 64, lit ? 34 : 9);
    lamp.addColorStop(0, '#fff6df');
    lamp.addColorStop(lit ? 0.22 : 0.8, lit ? '#ffd48a' : '#fff0cf');
    lamp.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = lamp;
    c.fillRect(0, 0, S, S);
  };
  const maps = [false, true].map((lit) => {
    const m = canvasTexture(b, 128, 128, panel(lit));
    m.wrapS = m.wrapT = THREE.RepeatWrapping;
    return m;
  });
  const under = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: maps[0], emissiveMap: maps[1], emissive: 0xffffff, emissiveIntensity: 0.08, roughness: 0.6 })));
  b.nightGlow(under, 0.08, 1);
  const ceiling = new Pile();
  ceiling.add(strip([BACK, 0], [OUT - 0.5, 0], true));
  ceiling.mesh(b, under);
  // the columns along its outer edge, and light under it for whoever drives up
  for (let i = 0; i < 16; i += 3) {
    const p = curve.getPoint((i + 0.5) / 16);
    t.column(p.x + 1.5, y0, p.z, HIGH, 0.8, true);
    b.collider(p.x + 0.7, p.x + 2.3, p.z - 0.8, p.z + 0.8, y0, y0 + HIGH, true);
  }
  for (const u of [0.24, 0.76]) {
    const p = at(u, -3, -4.4);
    b.light(0xffc98a, 26, 32, p[0], p[1], p[2], 0.05);
  }
  yield 'porch';
}

export interface Stand {
  readonly kind: Figure;
  readonly x: number;
  readonly z: number;
  /** The height of the figure, and which way it looks (0 = south, a quarter turn = east, to the Boulevard). */
  readonly h: number;
  readonly yaw: number;
  /** The height of the stone under it. */
  readonly on: number;
  /** How wide that stone is, when not a third of the height. */
  readonly w?: number;
}

/** Marble people on their stones: one drawing for each kind, however many there are. `fine` false: high up; `solidStone` false: what they stand in is solid already. */
export function* people(b: DistrictBuilder, y0: number, stands: readonly Stand[], fine = true, solidStone = true): Generator<string, void, void> {
  const marble = floodlit(b, solid(b, 0xf0ebdf, 0.5), 0.52);
  const stone = new Pile();
  for (const s of stands) {
    const w = s.w ?? s.h * 0.3;
    stone.add(plinth(w, s.on), s.x, y0, s.z, 0, s.yaw);
    if (solidStone) b.collider(s.x - w * 0.6, s.x + w * 0.6, s.z - w * 0.6, s.z + w * 0.6, y0, y0 + s.on, true);
  }
  stone.mesh(b, floodlit(b, solid(b, 0xd9d2c1, 0.75), 0.45), true);
  for (const kind of new Set(stands.map((s) => s.kind))) {
    const mine = stands.filter((s) => s.kind === kind);
    const all = new THREE.InstancedMesh(b.res.geometry(marbleFigure(kind, 1, fine)), marble, mine.length);
    mine.forEach((s, i) => all.setMatrixAt(i, new THREE.Matrix4().makeRotationY(s.yaw).scale(new THREE.Vector3(s.h, s.h, s.h)).setPosition(s.x, y0 + s.on, s.z)));
    all.castShadow = all.receiveShadow = true;
    all.computeBoundingSphere();
    b.add(all);
    yield `marble ${kind}`;
  }
}

/** A basin's water works: a ring of fine jets bending in to the middle, and the tall white water there. */
export interface Fountain {
  readonly x: number;
  readonly z: number;
  /** The ring (its reach along x and z) and the height of the middle. */
  readonly rx: number;
  readonly rz: number;
  readonly h: number;
  /** Something stands in the middle: no tall water there. */
  readonly bare?: boolean;
}

/** Water in the air: streaks that run up the jets and fade out where the water breaks. Add it after the bake (its corners carry their own opacity). */
export function waters(b: DistrictBuilder, y: number, list: readonly Fountain[]): THREE.Mesh {
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const pipe = new Pile();
  /** One ribbon of water along a path, `w` wide at each point, turned to be seen from along (dx, dz). */
  const ribbon = (path: ReadonlyArray<readonly [number, number, number]>, w: readonly number[], a: readonly number[], dx: number, dz: number): void => {
    const s = b.rand();
    for (let i = 0; i + 1 < path.length; i++) {
      for (const [k, side] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]] as const) {
        const p = path[i + k];
        pos.push(p[0] + dx * w[i + k] * side, p[1], p[2] + dz * w[i + k] * side);
        uv.push((side + 1) / 2, s + (i + k) * 0.3);
        col.push(1, 1, 1, a[i + k]);
      }
    }
  };
  for (const f of list) {
    const n = Math.round((f.rx + f.rz) * 3.1);
    for (let i = 0; i < n; i++) {
      const q = (i / n) * Math.PI * 2;
      const c = Math.cos(q);
      const s = Math.sin(q);
      const up = 1.5 + 0.35 * b.rand();
      const path = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t): [number, number, number] => [f.x + c * (f.rx - 1.9 * t), y + 4 * up * t * (1 - t), f.z + s * (f.rz - 1.9 * t)]);
      ribbon(path, [0.03, 0.045, 0.06, 0.085, 0.12, 0.17], [0.85, 0.8, 0.7, 0.55, 0.38, 0.1], -s, c);
      ribbon(path, [0.03, 0.045, 0.06, 0.085, 0.12, 0.17], [0.85, 0.8, 0.7, 0.55, 0.38, 0.1], c, s);
    }
    const ring = new THREE.TorusGeometry(1, 0.09 / f.rx, 5, 48);
    ring.rotateX(Math.PI / 2);
    ring.scale(f.rx, f.rx, f.rz);
    pipe.add(ring, f.x, y + 0.03, f.z);
    if (f.bare) continue;
    // the middle: a crowd of jets of different heights, each falling back as white water round its foot
    for (let i = 0; i < 13; i++) {
      const q = i * 2.4;
      const r = i ? 0.28 * Math.sqrt(i) : 0;
      const [x, z] = [f.x + Math.cos(q) * r, f.z + Math.sin(q) * r];
      const top = f.h * (1 - 0.055 * i) * (0.92 + 0.12 * b.rand());
      const lean = 0.05 * r;
      const path = [0, 0.25, 0.5, 0.75, 0.92, 1].map((t): [number, number, number] => [x + Math.cos(q) * lean * t * top, y + top * t, z + Math.sin(q) * lean * t * top]);
      for (const [dx, dz] of [[Math.cos(q), Math.sin(q)], [-Math.sin(q), Math.cos(q)]]) ribbon(path, [0.09, 0.14, 0.22, 0.34, 0.42, 0.36], [0.9, 0.85, 0.72, 0.55, 0.32, 0], dx, dz);
    }
    for (let i = 0; i < 16; i++) {
      const q = (i / 16) * Math.PI * 2;
      const from = f.h * (0.35 + 0.4 * b.rand());
      const reach = 0.8 + 0.7 * b.rand();
      const path = [0, 0.25, 0.5, 0.75, 1].map((t): [number, number, number] => [f.x + Math.cos(q) * (0.3 + reach * t), y + from * (1 - t * t), f.z + Math.sin(q) * (0.3 + reach * t)]);
      ribbon(path, [0.3, 0.4, 0.5, 0.6, 0.75], [0, 0.32, 0.36, 0.3, 0.12], -Math.sin(q), Math.cos(q));
    }
  }
  pipe.mesh(b, solid(b, 0x4b5254, 0.5, 0.4));
  const streaks = canvasTexture(b, 64, 256, (c) => {
    c.clearRect(0, 0, 64, 256);
    for (let i = 0; i < 900; i++) {
      const x = 32 + (b.rand() + b.rand() + b.rand() - 1.5) * 38;
      const y0 = b.rand() * 256;
      const h = 6 + b.rand() * 30;
      c.fillStyle = `rgba(255,255,255,${(0.1 + 0.4 * b.rand()).toFixed(2)})`;
      for (const off of [0, -256]) c.fillRect(x, y0 + off, 1 + b.rand() * 2.4, h);
    }
  });
  streaks.wrapT = THREE.RepeatWrapping;
  const water = b.res.material(new THREE.MeshBasicMaterial({ map: streaks, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  const g = b.res.geometry(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const day = new THREE.Color(0xf4faff);
  const lit = new THREE.Color(0xcfe6ee);
  b.every((_dt, t, night) => {
    streaks.offset.y = -((t * 0.9) % 1); // up the jets
    water.color.copy(day).lerp(lit, night);
  });
  const mesh = new THREE.Mesh(g, water);
  mesh.name = 'fountains';
  return mesh;
}
