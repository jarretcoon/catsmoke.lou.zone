// The town's bare lots on the true-size map: vacant land and building sites, a third of the Boulevard's frontage in places, that were flat sand from edge to
// edge. Each gets its chain-link fence (green cloth on it round a building site) with two gaps to walk or drive in by, ruts, scrub, dirt piles, stores, and on
// land that is to be had the board that says so. Where everything stands: bareLotsPlan.ts. Lab entry: `?district=bareLots`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { hash32, lin } from '../world/buildingGen.ts';
import type { Parts } from '../world/buildingGen.ts';
import { addDesertPlant } from '../world/desertPlants.ts';
import { buildCover } from './airportField.ts';
import { desertLeaves } from './desertLeaves.ts';
import { Kit, vcMat } from '../world/interiorKit';
import LOTS from '../../data/street/lots.json';
import { STORE_HALF, planLot } from './bareLotsPlan.ts';
import type { Lot, LotPlan, Pt } from './bareLotsPlan.ts';
import { picture } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { SANS, fill, type } from './placeKit.ts';
import { PLANTING_NEAR } from './seenFrom.ts';

const FENCE_H = 2.3;
const STEEL = 0x8f959a;
/** Flat triangles: positions, corners of the picture, and a colour each. */
export class Soup {
  pos: number[] = [];
  uv: number[] = [];
  col: number[] = [];

  quad(c: readonly (readonly [number, number, number])[], uv: readonly (readonly [number, number])[], color = [1, 1, 1]): void {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(...c[k]);
      this.uv.push(...uv[k]);
      this.col.push(...color);
    }
  }

  mesh(b: DistrictBuilder, m: THREE.Material, name: string): void {
    if (!this.pos.length) return;
    const g = b.res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name;
    mesh.receiveShadow = true;
    b.add(mesh);
  }
}

function* fence(b: DistrictBuilder, k: Kit, runs: readonly Pt[][], cloth: boolean): Generator<string> {
  const { x: ox, z: oz } = b.frame;
  const steel = vcMat(0.45, 0.6);
  const wire = new Soup();
  let n = 0;
  for (const run of runs) for (let i = 0; i < run.length; i++) {
    const [ax, az] = [run[i][0] - ox, run[i][1] - oz];
    k.cyl(steel, STEEL, ax, FENCE_H / 2 + 0.05, az, 0.03, 0.03, FENCE_H + 0.1, 5);
    if (i + 1 === run.length) continue;
    const [cx, cz] = [run[i + 1][0] - ox, run[i + 1][1] - oz], len = Math.hypot(cx - ax, cz - az), yaw = Math.atan2(-(cz - az), cx - ax);
    k.box(steel, STEEL, (ax + cx) / 2, FENCE_H, (az + cz) / 2, len, 0.04, 0.04, yaw);
    wire.quad([[ax, 0.04, az], [cx, 0.04, cz], [cx, FENCE_H, cz], [ax, FENCE_H, az]], [[0, 0], [len / 0.6, 0], [len / 0.6, FENCE_H / 0.6], [0, FENCE_H / 0.6]]);
    // solid in short boxes, so he stops at the wire of a slanting run and not a yard short of it
    const steps = Math.max(1, Math.ceil(Math.min(Math.abs(cx - ax), Math.abs(cz - az)) / 0.5));
    for (let s = 0; s < steps; s++) {
      const [p, q, r, t] = [ax + ((cx - ax) * s) / steps, ax + ((cx - ax) * (s + 1)) / steps, az + ((cz - az) * s) / steps, az + ((cz - az) * (s + 1)) / steps];
      b.collider(Math.min(p, q) - 0.1, Math.max(p, q) + 0.1, Math.min(r, t) - 0.1, Math.max(r, t) + 0.1, 0, FENCE_H, true);
    }
    if (++n % 50 === 0) yield 'fence';
  }
  const weave = picture(b, 64, 64, (g) => {
    if (cloth) {
      fill(g, 'rgba(38,74,52,0.93)', 0, 0, 64, 64);
      for (let i = 0; i < 64; i += 4) fill(g, i % 8 ? 'rgba(20,48,32,0.95)' : 'rgba(58,98,72,0.93)', 0, i, 64, 1);
      return;
    }
    g.clearRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(188,194,198,0.95)';
    g.lineWidth = 1.7;
    for (let i = -64; i <= 128; i += 8) for (const s of [1, -1]) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + s * 64, 64);
      g.stroke();
    }
  });
  wire.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ map: weave, transparent: !cloth, depthWrite: cloth, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 })), 'lot/fence');
  yield 'fence';
}

/** Two wheel ruts, soft at the edges, along each line. */
function ruts(b: DistrictBuilder, tracks: readonly Pt[][]): void {
  const { x: ox, z: oz } = b.frame;
  const soup = new Soup();
  for (const t of tracks) for (const s of [-0.85, 0.85]) {
    const edge = t.map(([x, z], i): [Pt, Pt] => {
      const p = t[Math.max(0, i - 1)], q = t[Math.min(t.length - 1, i + 1)], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / len, nz = -(q[0] - p[0]) / len;
      return [[x - ox + nx * (s - 0.42), z - oz + nz * (s - 0.42)], [x - ox + nx * (s + 0.42), z - oz + nz * (s + 0.42)]];
    });
    for (let i = 0; i + 1 < edge.length; i++) {
      const [[a, c], [e, d]] = [edge[i], edge[i + 1]];
      soup.quad([[a[0], -0.012, a[1]], [c[0], -0.012, c[1]], [d[0], -0.012, d[1]], [e[0], -0.012, e[1]]], [[0, i], [1, i], [1, i + 1], [0, i + 1]]);
    }
  }
  const soft = picture(b, 64, 128, (g) => {
    const grad = g.createLinearGradient(0, 0, 64, 0);
    for (const [at, a] of [[0, 0], [0.25, 0.5], [0.5, 0.62], [0.75, 0.5], [1, 0]] as const) grad.addColorStop(at, `rgba(96,78,58,${a})`);
    g.clearRect(0, 0, 64, 128);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 128; i += 8) fill(g, 'rgba(66,52,38,0.28)', 14, i, 36, 3);
  });
  soup.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ map: soft, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), 'lot/ruts');
}

/** A tipped load of soil: a lumpy cone, steeper at the top, stones and shadows in its colour. */
export function pile(parts: Soup, x: number, z: number, r: number, h: number, seed: number): void {
  const SIDES = 13, RINGS = 5;
  const roll = (i: number, j: number): number => (hash32(`${seed}/${i % SIDES}/${j}`) % 1000) / 1000;
  const at = (i: number, j: number): [number, number, number] => {
    if (j === RINGS) return [x, h * 0.98, z];
    const t = j / RINGS, a = (i / SIDES) * Math.PI * 2, d = r * (1 - t) * (0.84 + roll(i, j) * 0.3);
    return [x + Math.cos(a) * d, j === 0 ? -0.05 : h * Math.pow(t, 0.92) * (0.86 + roll(i, j + 9) * 0.24), z + Math.sin(a) * d];
  };
  const base = lin([0x9a7c58, 0x8a6d4c, 0xa98c66, 0x7c6650][seed % 4]);
  for (let j = 0; j < RINGS; j++) for (let i = 0; i < SIDES; i++) {
    const c = 0.82 + roll(i, j + 20) * 0.34;
    parts.quad([at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], [[0, 0], [0, 1], [1, 1], [1, 0]], base.map((v) => v * c));
  }
}

function store(b: DistrictBuilder, k: Kit, s: LotPlan['stores'][number]): void {
  const [x, z] = [s.x - b.frame.x, s.z - b.frame.z];
  const flat = vcMat(0.85), metal = vcMat(0.6, 0.25);
  const pick = <T,>(list: readonly T[], n = 0): T => list[(s.seed >>> n) % list.length];
  const [hx, hz] = s.turned ? [STORE_HALF[s.kind][1], STORE_HALF[s.kind][0]] : STORE_HALF[s.kind];
  let top = 1;
  k.at(x, 0, z, s.turned ? Math.PI / 2 : 0, () => {
    if (s.kind === 'container') {
      // two side by side, sometimes a third on top; ribbed sides, a frame, doors at one end with their bars
      const n = s.seed % 3 === 0 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const c = pick([0x2f5d8a, 0x8a3a2a, 0x3f6b4a, 0xb8743a, 0x7d8288, 0xd8d4c8], i * 5);
        const [cy, cz] = i === 2 ? [2.6, -1.3] : [0, i ? 1.3 : -1.3];
        k.box(metal, c, 0, cy + 1.32, cz, 5.98, 2.46, 2.36);
        for (let r = 0; r < 19; r++) for (const w of [-1.2, 1.2]) k.box(metal, c, -2.75 + r * 0.305, cy + 1.32, cz + w, 0.14, 2.3, 0.06);
        for (const ex of [-3, 3]) for (const ez of [-1.17, 1.17]) k.box(metal, c, ex, cy + 1.3, cz + ez, 0.12, 2.6, 0.12);
        for (const ez of [-0.85, -0.3, 0.3, 0.85]) k.cyl(metal, 0xb8bcc0, 3.05, cy + 1.3, cz + ez, 0.025, 0.025, 2.3, 5);
        k.box(metal, 0x22262a, 3.03, cy + 1.3, cz, 0.03, 2.36, 0.03);
      }
      top = 2.6;
    } else if (s.kind === 'pipes') {
      // concrete pipe, three, two and one, chocked
      [[-1.25, 0], [0, 0], [1.25, 0], [-0.63, 1], [0.63, 1], [0, 2]].slice(0, s.seed % 2 ? 6 : 5).forEach(([px, row]) => {
        const y = 0.6 + row * 1.05;
        k.cyl(flat, 0xb4aea2, px, y, 0, 0.6, 0.6, 3.6, 14, 0, Math.PI / 2);
        for (const e of [-1, 1]) k.cyl(flat, 0x2a2622, px, y, e * 1.8, 0.47, 0.47, 0.02, 14, 0, Math.PI / 2);
      });
      for (const e of [-1.9, 1.9]) k.box(flat, 0x7a5a3a, e, 0.1, 0, 0.16, 0.2, 3.2);
      top = 1.2;
    } else if (s.kind === 'barriers') {
      for (let i = 0; i < 3; i++) {
        const bx = -2.8 + i * 2.8;
        k.box(flat, 0xb9b4a8, bx, 0.12, 0, 2.66, 0.24, 0.62);
        k.box(flat, 0xb9b4a8, bx, 0.36, 0, 2.66, 0.26, 0.4);
        k.box(flat, 0xc2bdb1, bx, 0.66, 0, 2.66, 0.36, 0.22);
        if (s.seed % 2) k.box(flat, 0xd9702a, bx, 0.72, 0, 1.1, 0.12, 0.235);
      }
      top = 0.84;
    } else if (s.kind === 'blocks') {
      for (const [bx, h] of [[-1.7, 3], [0, 4], [1.7, 2 + (s.seed % 3)]] as const) {
        k.box(flat, 0x8a6a44, bx, 0.07, 0, 1.2, 0.14, 1.1);
        for (let r = 0; r < h; r++) for (let c = 0; c < 3; c++) k.box(flat, (r + c + s.seed) % 3 ? 0xa39d92 : 0x969085, bx - 0.39 + c * 0.39, 0.25 + r * 0.21, 0, 0.375, 0.195, 1.02);
      }
      top = 0.8;
    } else if (s.kind === 'spools') {
      for (let i = 0; i < 3; i++) {
        const sx = -1.65 + i * 1.65, c = pick([0x2a2a2c, 0xc8542a, 0x2f5d8a], i * 3);
        for (const e of [0.06, 1.0]) k.cyl(flat, 0xa98a5c, sx, e, 0, 0.75, 0.75, 0.1, 14);
        k.cyl(flat, c, sx, 0.53, 0, 0.5, 0.5, 0.86, 12);
      }
      top = 1.05;
    } else {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) k.box(flat, [0xc9a878, 0xbd9a68, 0xd4b688][(r * 5 + c + s.seed) % 3], 0, 0.24 + r * 0.17, -0.96 + c * 0.48, 4.6 + ((r + c) % 3) * 0.2, 0.14, 0.44);
      for (const e of [-1.6, 0, 1.6]) k.box(flat, 0x6e5236, e, 0.08, 0, 0.14, 0.16, 2.4);
      top = 0.86;
    }
  });
  b.collider(x - hx, x + hx, z - hz, z + hz, 0, top, false);
}

/** "Available": a painted board on two posts, as they stand at every empty lot in town. */
function board(b: DistrictBuilder, k: Kit, at: NonNullable<LotPlan['board']>, { acres, off }: Lot): void {
  const [x, z] = [at.x - b.frame.x, at.z - b.frame.z];
  const wood = vcMat(0.85);
  k.at(x, 0, z, at.yaw, () => {
    for (const s of [-1.9, 1.9]) k.box(wood, 0x7a5c3c, s, 2.1, -0.08, 0.14, 4.2, 0.14);
    k.box(wood, 0xe9e6dc, 0, 2.95, -0.03, 4.6, 2.4, 0.06);
  });
  const art = picture(b, 512, 266, (g) => {
    fill(g, '#f4f1e8', 0, 0, 512, 266);
    fill(g, '#9c2424', 0, 0, 512, 96);
    type(g, 'AVAILABLE', 256, 50, 440, 70, { font: SANS, color: '#ffffff' });
    type(g, `${acres < 10 ? acres.toFixed(1) : Math.round(acres)} ACRES`, 256, 140, 400, 62, { font: SANS, color: '#22262c' });
    type(g, off ? 'WILL BUILD TO SUIT' : 'LAS VEGAS BLVD FRONTAGE', 256, 202, 430, 32, { font: SANS, color: '#22262c' });
    type(g, off ? 'ZONED COMMERCIAL' : 'ZONED FOR RESORT USE', 256, 242, 340, 22, { font: SANS, color: '#6a6e74' });
  }, false);
  const face = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(4.5, 2.3)), b.res.material(new THREE.MeshStandardMaterial({ map: art, roughness: 0.75 })));
  face.position.set(x + Math.sin(at.yaw) * 0.02, 2.95, z + Math.cos(at.yaw) * 0.02);
  face.rotation.y = at.yaw;
  face.name = 'lot/board';
  b.add(face);
  b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 4.1, true);
}

/** Everything a lot gets; its plan comes back, for a place that adds things of its own (heroBallparkYard.ts). */
export function* dressLot(b: DistrictBuilder, lot: Lot, road: Lanes): Generator<string, LotPlan> {
  const plan = yield* planLot(lot, road);
  const { x: ox, z: oz } = b.frame;
  const k = new Kit();
  yield* fence(b, k, plan.fence, lot.kind === 'works');
  ruts(b, plan.tracks);
  yield 'ruts';
  for (const s of plan.stores) store(b, k, s);
  if (plan.board) board(b, k, plan.board, lot);
  const group = new THREE.Group();
  k.flush(group);
  b.add(group);
  yield 'stores';
  const soil = new Soup();
  for (const [x, z, r, h, seed] of plan.piles) {
    pile(soil, x - ox, z - oz, r, h, seed);
    for (const [w, t] of [[0.62, 0.34], [0.34, 0.66]]) b.collider(x - ox - r * w, x - ox + r * w, z - oz - r * w, z - oz + r * w, 0, h * t, false);
  }
  soil.mesh(b, vcMat(0.95), 'lot/soil');
  yield 'piles';
  const parts: Parts = new Map();
  let n = 0;
  for (const [x, z, r, seed] of plan.plants) {
    addDesertPlant(parts, 'scrub', x - ox, 0, z - oz, r, seed);
    if (++n % 60 === 0) yield 'scrub';
  }
  desertLeaves(b, plan.plants.map(([x, z, r, seed]) => ({ x: x - ox, y: 0, z: z - oz, r, seed })));
  const p = parts.get('scrub');
  if (p) {
    const g = b.res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3));
    g.setIndex(p.idx);
    const m = new THREE.Mesh(g, b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })));
    m.name = 'lot/scrub';
    m.receiveShadow = true;
    b.add(m);
  }
  yield 'scrub';
  return plan;
}

/** The hero loader's entry (src/streaming/heroLoader.ts): a district for each lot. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const road = await lanes();
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  const ids: string[] = [];
  for (const lot of LOTS as unknown as Lot[]) {
    const id = `lot-${lot.id.slice(4)}`;
    ids.push(id);
    if (registry.has(id)) continue;
    const xs = lot.out.map((p) => p[0]), zs = lot.out.map((p) => p[1]);
    const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    registry.add({
      id,
      bounds,
      origin: { x: Math.round((bounds.minX + bounds.maxX) / 2), z: Math.round((bounds.minZ + bounds.maxZ) / 2) },
      version: 1,
      near: PLANTING_NEAR,
      estimate: { vertices: Math.min(60000, 6000 + Math.round(lot.acres * 2200)), geometryMB: 2, canvasMB: 1 },
      build: function* (b) {
        if (lot.lay) yield* buildCover(b, [{ id: lot.id, k: 'dirt', cls: 'brownfield', tags: {}, polys: [{ o: lot.out as Pt[], h: [] }] }], [b.frame.x, b.frame.z]);
        yield* dressLot(b, lot, road);
      },
    });
  }
  return ids;
}
