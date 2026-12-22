// What Planet Hollywood, the Horseshoe, the Vanderpump and Fontainebleau share: walls that open where a road runs under them, window walls,
// signs, screens and the district's own start and finish. The shapes' geometry is rowGeo.ts; all pictures are painted here.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { GROUND_FLOOR_OFFSET } from '../world/buildingKit.ts';
import { bakeStatic } from '../world/staticBatch.ts';
import { Glow, lit, mesh, picture, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { HEADROOM, LANE, local, near } from './rowGeo.ts';
import type { Place, Ring } from './rowGeo.ts';
import { adopt } from './s1Welcome.ts';

export { clearSolid, facing, HEADROOM, LANE, local, near, post, rect, within } from './rowGeo.ts';
export type { Place, Ring } from './rowGeo.ts';

/**
 * Upright faces from y0 to y1 on a mapped outline, the picture repeating every `bay` by `floor` metres. A stretch with a road under it starts
 * at HEADROOM, so cars pass under the wall. `pick` chooses the material for each edge from its middle and the way it faces.
 */
export function openWalls(b: DistrictBuilder, ring: Ring, o: Place, y0: number, y1: number, m: THREE.Material | ((mx: number, mz: number, out: THREE.Vector2) => THREE.Material), bay: number, floor: number, roads: readonly Ring[] = []): void {
  const pts = local(ring, o);
  const batches = new Map<THREE.Material, { pos: number[]; uv: number[] }>();
  let run = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    const len = a.distanceTo(c);
    if (len < 0.05) continue;
    const bays = Math.max(1, Math.round(len / bay));
    const out = new THREE.Vector2(a.y - c.y, c.x - a.x).normalize();
    const mat = typeof m === 'function' ? m((a.x + c.x) / 2 + o.x, (a.y + c.y) / 2 + o.z, out) : m;
    let batch = batches.get(mat);
    if (!batch) batches.set(mat, (batch = { pos: [], uv: [] }));
    const cuts = y0 < HEADROOM && roads.length ? Math.max(1, Math.ceil(len / 3)) : 1;
    for (let k = 0; k < cuts; k++) {
      const p = a.clone().lerp(c, k / cuts);
      const q = a.clone().lerp(c, (k + 1) / cuts);
      const open = cuts > 1 && near((p.x + q.x) / 2 + o.x, (p.y + q.y) / 2 + o.z, roads, LANE);
      const low = open ? Math.min(HEADROOM, y1) : y0;
      if (low >= y1) continue;
      const u0 = run + (bays * k) / cuts;
      const u1 = run + (bays * (k + 1)) / cuts;
      const v0 = (low - y0) / floor;
      const v1 = (y1 - y0) / floor;
      batch.pos.push(p.x, low, p.y, q.x, low, q.y, q.x, y1, q.y, p.x, low, p.y, q.x, y1, q.y, p.x, y1, p.y);
      batch.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    }
    run += bays;
  }
  for (const [mat, batch] of batches) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(batch.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2));
    g.computeVertexNormals();
    mesh(b, g, mat);
  }
}

export interface Windows {
  /** The wall's colour by day and floodlit by night. */
  wall: string;
  night: string;
  glass: string;
  /** Lit windows at night. */
  room: string;
  /** Windows across and down one picture, and the window's share of its cell. */
  cols: number;
  rows: number;
  w: number;
  h: number;
  arch?: boolean;
  /** A line under each floor. */
  band?: string;
}

/** A window wall: `cols` by `rows` windows a picture, the same floodlit with some rooms lit at night. Use with a bay of `cols` windows. */
export function windows(b: DistrictBuilder, f: Windows, lamp: number, litShare = 0.22, metalness = 0): THREE.MeshStandardMaterial {
  const size = 512;
  const rooms = Array.from({ length: f.cols * f.rows }, () => b.rand() < litShare);
  const paint = (g: Ctx, dark: boolean) => {
    g.fillStyle = dark ? f.night : f.wall;
    g.fillRect(0, 0, size, size);
    const cw = size / f.cols;
    const ch = size / f.rows;
    for (let j = 0; j < f.rows; j++) {
      if (f.band) {
        g.fillStyle = dark ? 'rgba(0,0,0,0.3)' : f.band;
        g.fillRect(0, (j + 1) * ch - 6, size, 6);
      }
      for (let i = 0; i < f.cols; i++) {
        const w = cw * f.w;
        const h = ch * f.h;
        const x = i * cw + (cw - w) / 2;
        const y = j * ch + (ch - h) / 2;
        g.fillStyle = dark ? (rooms[j * f.cols + i] ? f.room : '#141417') : f.glass;
        if (f.arch) {
          g.fillRect(x, y + w / 2, w, h - w / 2);
          g.beginPath();
          g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
          g.fill();
        } else g.fillRect(x, y, w, h);
      }
    }
  };
  const map = picture(b, size, size, (g) => paint(g, false));
  const glow = picture(b, size, size, (g) => paint(g, true));
  map.repeat.set(1, 1 / f.rows);
  glow.repeat.set(1, 1 / f.rows);
  return lit(b, { map, emissiveMap: glow, roughness: metalness ? 0.2 : 0.85, metalness }, 0, lamp);
}

/** A flat picture standing in the world: its middle, size and the way it faces (radians about y, 0 = south). */
export function panel(b: DistrictBuilder, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, face: number): THREE.Mesh {
  const o = mesh(b, new THREE.PlaneGeometry(w, h), m, x, y, z);
  o.rotation.y = face;
  o.castShadow = false;
  return o;
}

export interface Lettering {
  color: string;
  /** Behind the letters; none leaves them free-standing. */
  back?: string;
  font?: string;
  spacing?: number;
  /** One letter under the other. */
  down?: boolean;
  day?: number;
  night?: number;
}

/** Sign letters as a material for a panel of `w` by `h` metres. */
export function lettering(b: DistrictBuilder, text: string, w: number, h: number, s: Lettering): THREE.MeshStandardMaterial {
  const down = !!s.down;
  const cw = down ? 128 : 1024;
  const ch = down ? 1024 : Math.max(64, Math.min(512, Math.round((1024 * h) / w)));
  const art = picture(
    b,
    cw,
    ch,
    (g) => {
      if (s.back) {
        g.fillStyle = s.back;
        g.fillRect(0, 0, cw, ch);
      }
      g.fillStyle = s.color;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const font = s.font ?? "bold 100px 'Arial Rounded MT Bold', Arial, sans-serif";
      if (down) {
        const step = ch / text.length;
        g.font = font.replace(/\d+px/, `${Math.floor(step * 0.92)}px`);
        for (let i = 0; i < text.length; i++) g.fillText(text[i], cw / 2, step * (i + 0.5), cw * 0.9);
      } else {
        let px = Math.floor(ch * 0.78);
        g.font = font.replace(/\d+px/, `${px}px`);
        if (s.spacing) (g as Ctx & { letterSpacing?: string }).letterSpacing = `${s.spacing}px`;
        const need = g.measureText(text).width;
        if (need > cw * 0.96) px = Math.floor((px * cw * 0.96) / need);
        g.font = font.replace(/\d+px/, `${px}px`);
        g.fillText(text, cw / 2, ch / 2, cw * 0.98);
      }
    },
    false,
  );
  const m = lit(b, { map: art, emissiveMap: art, roughness: 0.5, ...(s.back ? {} : { transparent: false, alphaTest: 0.45 }) }, s.day ?? 0.15, s.night ?? 1.1);
  return m;
}

/** A lit screen: colour washes with one or two lines of type, the way the Strip's show screens look from the street. */
export function screen(b: DistrictBuilder, from: string, to: string, title: string, sub = ''): THREE.MeshStandardMaterial {
  const art = picture(
    b,
    512,
    288,
    (g) => {
      const wash = g.createLinearGradient(0, 0, 512, 288);
      wash.addColorStop(0, from);
      wash.addColorStop(1, to);
      g.fillStyle = wash;
      g.fillRect(0, 0, 512, 288);
      g.fillStyle = 'rgba(255,255,255,0.14)';
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.arc(b.rand() * 512, b.rand() * 288, 20 + b.rand() * 70, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold 68px Arial, sans-serif';
      g.fillText(title, 256, sub ? 122 : 144, 480);
      if (sub) {
        g.font = 'bold 34px Arial, sans-serif';
        g.fillText(sub, 256, 196, 460);
      }
      g.strokeStyle = '#101014';
      g.lineWidth = 14;
      g.strokeRect(0, 0, 512, 288);
    },
    false,
  );
  return lit(b, { map: art, emissiveMap: art, roughness: 0.3 }, 0.45, 1.15);
}

/** A glow line round an outline at height y, so a roof's shape still reads from half a mile. */
export function rim(glow: Glow, pts: readonly THREE.Vector2[], y: number, color: THREE.Color): void {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    glow.line(new THREE.Vector3(a.x, y, a.y), new THREE.Vector3(c.x, y, c.y), color);
  }
}

export interface Site {
  id: string;
  zone: string;
  origin: Place;
  site: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number };
  /** How far beyond the property it must stay loaded, so a tower shows from far off. */
  seenFrom: number;
  paving: number;
  estimate: { vertices: number; geometryMB: number; canvasMB: number };
  /** The landmark's pieces in order; each is baked on its own so that no bake is a long step. */
  pieces: ReadonlyArray<(b: DistrictBuilder, glow: Glow) => Generator<string>>;
}

function* raise(b: DistrictBuilder, s: Site): Generator<string> {
  const { x0, x1, z0, z1 } = s.site;
  b.zone(s.zone, x0 - s.origin.x, x1 - s.origin.x, z0 - s.origin.z, z1 - s.origin.z);
  const paving = std(b, { color: s.paving, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: GROUND_FLOOR_OFFSET, polygonOffsetUnits: GROUND_FLOOR_OFFSET });
  b.floor((x0 + x1) / 2 - s.origin.x, (z0 + z1) / 2 - s.origin.z, x1 - x0, z1 - z0, paving);
  yield 'ground';
  const glow = new Glow();
  const parts: THREE.Group[] = [];
  for (const [i, piece] of s.pieces.entries()) {
    yield* piece(b, glow);
    const g = new THREE.Group();
    g.add(...b.root.children);
    bakeStatic(g, 256, new Set(b.nightMaterials.map((n) => n.mat as THREE.Material)));
    parts.push(g);
    yield `piece ${i} baked`;
  }
  b.root.add(...parts);
  // the merged meshes and the batcher's own materials go on the district's books, so unloading gives back what is its own
  const baked: THREE.Mesh[] = [];
  b.root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) baked.push(o as THREE.Mesh);
  });
  adopt(b, baked);
  b.root.add(...glow.build(b));
}

/** Registers one landmark's district. */
export async function raiseDistrict(registry: DistrictRegistry<DistrictBuilder>, s: Site): Promise<string[]> {
  if (registry.has(s.id)) return [s.id];
  const { x0, x1, z0, z1 } = s.site;
  await ensureTerrain({ minX: x0, minZ: z0, maxX: x1, maxZ: z1 });
  registry.add({
    id: s.id,
    bounds: { minX: x0 - s.seenFrom, maxX: x1 + s.seenFrom, minZ: z0 - s.seenFrom, maxZ: z1 + s.seenFrom },
    origin: { x: s.origin.x, z: s.origin.z },
    version: 1,
    estimate: s.estimate,
    build: (b) => raise(b, s),
  });
  return [s.id];
}
