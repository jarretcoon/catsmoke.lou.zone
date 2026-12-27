// The road kit (S1): what a district made by the shared road generator (src/world/roadGen.ts) looks like in three.js. The generator gives
// plain data (MeshPart: positions, uvs, indices, a material NAME); this file gives the names their paint and merges the parts of one
// material into one mesh, so a district costs about twenty draw calls however many ways it has.
//
// UV convention of the generator (mesh.ts sweep): u = arc length along the way in metres, v = offset from the way's centreline in metres
// (positive to the left of travel) on every flat band, and height on walls. So a road's lane paint is a texture that repeats along u and
// is laid on v in metres: nothing here reads a world position, and a road anywhere in the world gets the same paint (rebuild rule 4).
//
// All of a district's lanes are one mesh whatever their number and paint: their pictures are layers of one texture (roadStack.ts).
//
// Paint is the US standard (MUTCD): a 10 ft dash in a 40 ft cycle; yellow for the line that separates opposing traffic or sits on the
// median side of a one-way carriageway, white between lanes going the same way; no edge line against a curb.
//
// Deterministic: the asphalt grain comes from a small hash of the pixel and the material name, never Math.random.
import * as THREE from 'three';
import type { District, MeshPart } from './roadGen.ts';
import { C } from './roadGen.ts';
import type { ResourceScope } from '../streaming/resources.ts';
import { SIGNAL_HEAD, SIGNAL_PLATE } from './roadgen/signals.ts';
import { signalState, STAGES, type Stage } from './signalTime.ts';
import { addGroundDetail } from './groundDetail.ts';
import { lampLit } from './groundGlow.ts';
import { CYCLE_M, grain, halfCover, LAYER_M, layerFor, LINE_W, roadStack } from './roadStack.ts';
import type { Line } from './roadStack.ts';

const WHITE = '#e9e7df';
const YELLOW = '#e2b523';

interface RoadKey {
  prim: string;
  /** `plain`: no lines at all, the inside of a junction (openJunctions.ts). */
  kind: 'one' | 'two' | 'two-turn' | 'plain';
  lanes: number;
}

/** `road/P9/one/3` to its parts. */
export function parseRoadKey(name: string): RoadKey | null {
  const m = /^road\/(P\d+)\/(one|two|two-turn|plain)\/(\d+)$/.exec(name);
  return m ? { prim: m[1], kind: m[2] as RoadKey['kind'], lanes: Math.max(1, Number(m[3])) } : null;
}

/** The freeways and their ramps, on the ground and in the air: Interstate 15 past the Strip is concrete. */
const FREEWAY = new Set(['P1', 'P2', 'P4', 'P5', 'P6', 'P7', 'P8']);
export const isConcrete = (k: RoadKey): boolean => FREEWAY.has(k.prim) && k.kind === 'one';

/** The paint of one road section: which lines, where. Pure, so a test can read it without a canvas. */
export function linesOf(k: RoadKey): Line[] {
  const out: Line[] = [];
  const a = (k.lanes * C.LANE_M) / 2;
  const freeway = FREEWAY.has(k.prim);
  const marked = freeway || k.prim === 'P9' || k.prim === 'P10' || k.prim === 'P3' || k.prim === 'P12' || (k.prim === 'P11' && k.lanes >= 3);
  if (k.kind === 'plain' || !marked || k.prim === 'P13' || k.prim === 'P14') return out;
  if (k.kind === 'one') {
    for (let i = 1; i < k.lanes; i++) out.push({ o: -a + i * C.LANE_M, colour: WHITE, dashed: true });
    if (freeway) {
      out.push({ o: a - LINE_W, colour: YELLOW, dashed: false }, { o: -a + LINE_W, colour: WHITE, dashed: false });
    } else if (k.prim === 'P9' || k.prim === 'P3') {
      out.push({ o: a - LINE_W, colour: YELLOW, dashed: false }); // the median side of a divided road
    }
    return out;
  }
  if (k.kind === 'two-turn') {
    // two solid yellow on the outside of the centre turn lane, a dashed one inside each
    const t = C.CENTRE_TURN_M / 2;
    out.push({ o: t, colour: YELLOW, dashed: false }, { o: -t, colour: YELLOW, dashed: false }, { o: t - 0.3, colour: YELLOW, dashed: true }, { o: -t + 0.3, colour: YELLOW, dashed: true });
    const each = Math.max(0, Math.round((k.lanes - 1) / 2));
    for (let i = 1; i < each; i++) out.push({ o: t + i * C.LANE_M, colour: WHITE, dashed: true }, { o: -t - i * C.LANE_M, colour: WHITE, dashed: true });
    return out;
  }
  // two-way: the double yellow, white dashes between lanes going the same way
  if (k.lanes >= 2 && k.lanes % 2 === 0) {
    out.push({ o: 0.11, colour: YELLOW, dashed: false }, { o: -0.11, colour: YELLOW, dashed: false });
    for (let i = 1; i < k.lanes / 2; i++) out.push({ o: i * C.LANE_M, colour: WHITE, dashed: true }, { o: -i * C.LANE_M, colour: WHITE, dashed: true });
  } else if (k.lanes >= 3) {
    out.push({ o: 0, colour: YELLOW, dashed: false });
  }
  return out;
}

const FLAT: Record<string, { color: number; rough: number; metal?: number }> = {
  shoulder: { color: 0x565550, rough: 0.95 },
  corner: { color: 0x51504a, rough: 0.95 }, // the asphalt of a curb return (roadgen/corners.ts), where no road mesh can take it (foldCorners)
  sidewalk: { color: 0xaba79e, rough: 0.92 }, // weathered concrete: 0xd0ccc3 burned out to white in the afternoon sun
  curb: { color: 0xbcb8ae, rough: 0.9 },
  median: { color: 0xa3745a, rough: 1 }, // salmon-brown crushed rock (the Boulevard's planted median, references photo 01); 0xa0583c read as flat saturated terracotta
  deck: { color: 0x8c8c8e, rough: 0.9 },
  barrier: { color: 0xcfcfcc, rough: 0.9 },
  parapet: { color: 0xd2d0ca, rough: 0.9 },
  pier: { color: 0x9b958d, rough: 0.92 },
  abutment: { color: 0x9b958d, rough: 0.92 },
  ballast: { color: 0x8a7f72, rough: 1 },
  tie: { color: 0x4a3b2e, rough: 0.95 },
  rail: { color: 0xc9c9cd, rough: 0.5, metal: 0.8 },
  pole: { color: 0xa4a8ab, rough: 0.55, metal: 0.12 },
  signal: { color: 0x26272a, rough: 0.7 },
  gate: { color: 0xf0f0f0, rough: 0.7 },
  'gate-red': { color: 0xb3171b, rough: 0.6 }, // the stripes and lamps of a railroad crossing
  steel: { color: 0x7d8791, rough: 0.55, metal: 0.6 },
  sign: { color: 0x0f7a49, rough: 0.6 },
  wall: { color: 0x968c82, rough: 0.95 },
  ceiling: { color: 0x5a5a60, rough: 0.95 },
  canopy: { color: 0xbcbcc6, rough: 0.8 },
};

/** What the mesh of all of a district's lanes is called, here and in the kit. */
const ROAD = 'road';
/** The ground the lamps shine on at night (groundGlow.ts). */
const LIT: ReadonlySet<string> = new Set([ROAD, 'shoulder', 'corner', 'sidewalk', 'curb', 'median']);

/** The generator's materials that are the ground itself: the lanes, what borders them, a deck's top. */
const GROUND = /^(road|shoulder|sidewalk|median|deck|ballast)(\/|$)/;

export interface RoadKit {
  /** The material for a generator material name, made once per kit. */
  material(name: string): THREE.Material;
}

/** The planted median's crushed rock as a picture: GRAVEL_M metres of stones round FLAT.median's colour. */
const GRAVEL_M = 2;
const STONES = ['#a3745a', '#a3745a', '#b58a6e', '#8d624b', '#c4a084', '#7c5443', '#9a8272'];

function paintGravel(canvas: HTMLCanvasElement): void {
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const [w, h] = [canvas.width, canvas.height];
  g.fillStyle = '#6d4c3d'; // the shade between the stones
  g.fillRect(0, 0, w, h);
  // broken stones of 3 to 7 cm, each a lopsided five-sided chip with its lit side up; one over the rim comes in on the other side, so it tiles
  const step = 9;
  for (let j = 0; j * step < h; j++) {
    for (let i = 0; i * step < w; i++) {
      const [x, y] = [(i + grain(3, i, j)) * step, (j + grain(5, i, j)) * step];
      const r = 5 + grain(11, i, j) * 5;
      const turn = grain(13, i, j) * 6.28;
      const color = STONES[Math.floor(grain(7, i, j) * STONES.length)];
      for (const dx of x < 12 ? [0, w] : x > w - 12 ? [0, -w] : [0]) {
        for (const dy of y < 12 ? [0, h] : y > h - 12 ? [0, -h] : [0]) {
          for (const [o, fill, s] of [[1.2, 'rgba(40,24,18,0.45)', 1.08], [0, color, 1], [-0.9, 'rgba(255,240,222,0.16)', 0.6]] as const) {
            g.fillStyle = fill;
            g.beginPath();
            for (let c = 0; c < 5; c++) {
              const a = turn + (c / 5) * 6.28;
              const q = r * s * (0.72 + 0.4 * grain(17 + c, i, j));
              g.lineTo(x + dx + o + Math.cos(a) * q, y + dy + o + Math.sin(a) * q * 0.85);
            }
            g.fill();
          }
        }
      }
    }
  }
}

/** A sidewalk's concrete as a picture: SLABS slabs of 5 ft each way, each its own shade, a tooled joint round every one. */
const SLAB_M = 1.524;
const SLABS = 4;

function paintSlabs(canvas: HTMLCanvasElement): void {
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const px = canvas.width / SLABS;
  for (let j = 0; j < SLABS; j++) {
    for (let i = 0; i < SLABS; i++) {
      const v = (grain(23, i, j) - 0.5) * 16;
      g.fillStyle = `rgb(${Math.round(173 + v)}, ${Math.round(169 + v)}, ${Math.round(160 + v)})`;
      g.fillRect(i * px, j * px, px, px);
    }
  }
  g.fillStyle = '#7d796f';
  for (let i = 0; i < SLABS; i++) {
    g.fillRect(i * px, 0, 1, canvas.height);
    g.fillRect(0, i * px, canvas.width, 1);
  }
}

/** Every road picture is the same wherever it is laid: painted once, kept for all districts. */
const pictures = new Map<string, THREE.CanvasTexture>();
function picture(res: ResourceScope, name: string, w: number, h: number, paint: (c: HTMLCanvasElement) => void): THREE.CanvasTexture {
  const hit = pictures.get(name);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas);
  const tex = res.shared(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  pictures.set(name, tex);
  return tex;
}

/** A kit that makes every material through the district's resource scope, so unload frees them. The pictures are shared by all districts. */
export function createRoadKit(res: ResourceScope, glow?: (m: THREE.MeshStandardMaterial) => void): RoadKit {
  const made = new Map<string, THREE.Material>();
  return {
    material(name) {
      const hit = made.get(name);
      if (hit) return hit;
      let m: THREE.Material;
      if (name === ROAD) {
        // the picture is one dash cycle long and spans LAYER_M across, the centreline in its middle; which layer and how many lanes is on the corners
        const look = { kind: 'asphalt', wear: 0.9, roads: { pictures: res.shared(roadStack()), lane: C.LANE_M, length: CYCLE_M, width: LAYER_M } } as const;
        m = addGroundDetail(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }), look);
      } else if (name === 'median') {
        const tex = picture(res, name, 512, 512, paintGravel);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(1 / GRAVEL_M, 1 / GRAVEL_M); // u and v are metres
        m = new THREE.MeshStandardMaterial({ map: tex, roughness: FLAT.median.rough });
      } else if (name === 'sidewalk') {
        const tex = picture(res, name, 512, 512, paintSlabs);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(1 / (SLABS * SLAB_M), 1 / (SLABS * SLAB_M)); // u and v are metres
        m = addGroundDetail(new THREE.MeshStandardMaterial({ map: tex, roughness: FLAT.sidewalk.rough }), { kind: 'concrete', wear: 0.8 });
      } else if (name === 'shoulder' || name === 'corner') {
        // (a ramp's shoulder lies across the lanes it joins, level with them: the lanes win)
        m = addGroundDetail(new THREE.MeshStandardMaterial({ color: FLAT[name].color, roughness: FLAT[name].rough, polygonOffset: true, polygonOffsetFactor: 0.5, polygonOffsetUnits: 0.5 }), { kind: 'asphalt', wear: 0.9 });
      } else {
        const f = FLAT[name.split('/')[0]] ?? { color: 0xff00ff, rough: 1 };
        m = new THREE.MeshStandardMaterial({ color: f.color, roughness: f.rough, metalness: f.metal ?? 0 });
      }
      if (glow && LIT.has(name) && m instanceof THREE.MeshStandardMaterial) glow(lampLit(m, name === ROAD ? FLAT.shoulder.color : undefined));
      res.material(m);
      made.set(name, m);
      return m;
    },
  };
}

/** Parts of one material merged into one geometry (parts are already sorted by id, so the merge is deterministic). */
function merge(parts: MeshPart[]): { positions: Float32Array; uvs: Float32Array; indices: Uint32Array } {
  let v = 0;
  let i = 0;
  for (const p of parts) {
    v += p.positions.length / 3;
    i += p.indices.length;
  }
  const positions = new Float32Array(v * 3);
  const uvs = new Float32Array(v * 2);
  const indices = new Uint32Array(i);
  let vo = 0;
  let io = 0;
  for (const p of parts) {
    positions.set(p.positions, vo * 3);
    uvs.set(p.uvs, vo * 2);
    for (let k = 0; k < p.indices.length; k++) indices[io + k] = p.indices[k] + vo;
    vo += p.positions.length / 3;
    io += p.indices.length;
  }
  return { positions, uvs, indices };
}

/**
 * A curb return is plain asphalt, so it is drawn as part of one of the district's own road meshes and costs no draw of its own: its texture
 * offsets are squeezed into the widest unpainted strip of that road's paint. Without a road to join, it keeps its own flat material.
 */
export function foldCorners(byMaterial: Map<string, MeshPart[]>): void {
  const corners = byMaterial.get('corner');
  if (!corners) return;
  let best = { name: '', mid: 0, gap: 0 };
  for (const name of [...byMaterial.keys()].sort()) {
    const k = parseRoadKey(name);
    if (!k) continue;
    const half = halfCover(k.lanes);
    const at = [-half, ...linesOf(k).map((l) => l.o).sort((a, b) => a - b), half];
    for (let i = 1; i < at.length; i++) if (at[i] - at[i - 1] > best.gap) best = { name, mid: (at[i] + at[i - 1]) / 2, gap: at[i] - at[i - 1] };
  }
  if (!best.name) return;
  const room = best.gap / 2 - 0.3;
  const reach = corners.reduce((m, p) => p.uvs.reduce((n, v, i) => (i % 2 ? Math.max(n, Math.abs(v)) : n), m), room);
  byMaterial.get(best.name)!.push(...corners.map((p) => ({ ...p, uvs: p.uvs.map((v, i) => (i % 2 ? best.mid + (v * room) / reach : v)) })));
  byMaterial.delete('corner');
}

/** How far a stretch of road runs on past its own ends, metres. */
const LAP_M = 0.3;

/**
 * A stretch of road (one way of the map) with both ends run on a little, into the stretch it meets. Ended on the same line, two stretches of
 * different width or height let the sand through in a pale thread across the lanes. What is drawn only: walks, lanes and solids keep the plan.
 */
export function lapEnds(p: MeshPart): MeshPart {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < p.uvs.length; i += 2) {
    lo = Math.min(lo, p.uvs[i]);
    hi = Math.max(hi, p.uvs[i]);
  }
  if (!(hi - lo > 1)) return p;
  // the middle of the row of points at `u`, and of the row next to it further in
  const middle = (u: number): [number, number] => {
    let x = 0;
    let z = 0;
    let n = 0;
    for (let i = 0; i < p.uvs.length; i += 2) {
      if (Math.abs(p.uvs[i] - u) > 0.001) continue;
      x += p.positions[i * 1.5];
      z += p.positions[i * 1.5 + 2];
      n++;
    }
    return [x / n, z / n];
  };
  let after = hi;
  let before = lo;
  for (let i = 0; i < p.uvs.length; i += 2) {
    const u = p.uvs[i];
    if (u > lo + 0.5 && u < after) after = u;
    if (u < hi - 0.5 && u > before) before = u;
  }
  const positions = p.positions.slice();
  const uvs = p.uvs.slice();
  for (const [end, inner] of [[lo, after], [hi, before]]) {
    const [ex, ez] = middle(end);
    const [ix, iz] = middle(inner);
    const len = Math.hypot(ex - ix, ez - iz);
    if (len < 0.1) continue;
    for (let i = 0; i < p.uvs.length; i += 2) {
      if (Math.abs(p.uvs[i] - end) > 0.001) continue;
      positions[i * 1.5] += ((ex - ix) / len) * LAP_M;
      positions[i * 1.5 + 2] += ((ez - iz) / len) * LAP_M;
      uvs[i] += Math.sign(end - inner) * LAP_M;
    }
  }
  return { ...p, positions, uvs };
}

/** One mesh per material name, and one for all the lanes: the district's road, kerb, sidewalk, poles and signals. Geometry is district-local (the group sits at the origin). */
export function roadMeshes(d: District, kit: RoadKit, res: ResourceScope): THREE.Mesh[] {
  const byMaterial = new Map<string, MeshPart[]>();
  for (const made of d.parts) {
    const p = made.material.startsWith('road/') ? lapEnds(made) : made;
    const list = byMaterial.get(p.material);
    if (list) list.push(p);
    else byMaterial.set(p.material, [p]);
  }
  foldCorners(byMaterial);
  const out: THREE.Mesh[] = [];
  // every kind of lane in one mesh, each corner with the layer of its picture and its number of lanes
  const looks: number[] = [];
  const roads: MeshPart[] = [];
  for (const name of [...byMaterial.keys()].sort()) {
    const k = parseRoadKey(name);
    if (!k) continue;
    const layer = layerFor(k.lanes, linesOf(k), isConcrete(k));
    for (const p of byMaterial.get(name) as MeshPart[]) {
      roads.push(p);
      for (let i = 0; i < p.positions.length; i += 3) looks.push(layer, k.lanes, 0, 0);
    }
    byMaterial.delete(name);
  }
  if (roads.length) byMaterial.set(ROAD, roads);
  for (const name of [...byMaterial.keys()].sort()) {
    const { positions, uvs, indices } = merge(byMaterial.get(name) as MeshPart[]);
    const g = res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    if (name === ROAD) g.setAttribute('roadLook', new THREE.BufferAttribute(new Uint8Array(looks), 4));
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, kit.material(name));
    mesh.name = `road:${name}`;
    mesh.userData.ground = GROUND.test(name); // the rest stands on it and covers the lamp glow (drawOrder.ts)
    mesh.receiveShadow = true;
    mesh.castShadow = name === 'pole' || name === 'signal' || name === 'steel' || name === 'barrier';
    out.push(mesh);
  }
  return out;
}

// ---------------------------------------------------------------- lit furniture: lamp heads and signal lenses

export interface Furniture {
  meshes: THREE.Mesh[];
  /** Lamp head positions (district-local): the district hangs a light on each. */
  lamps: [number, number, number][];
  /** The ground under each lamp head (district-local x, the pole's base height, z): where the district puts a pool of light. */
  pools: [number, number, number][];
  /** The materials that glow at night (register with `b.nightGlow`). */
  glowing: THREE.MeshStandardMaterial[];
  /** Sets every lens for time t (the district calls it from `b.every`). */
  update(t: number): void;
}

const LENS = { r: { on: 0xff3b30, off: 0x2a0b09 }, y: { on: 0xffc21a, off: 0x2b2205 }, g: { on: 0x2bff6a, off: 0x07260f } } as const;
/** Brighter than white, so that a lit lens glows (the bloom) and can be told from far off. */
const LENS_LIT = { r: new THREE.Color(LENS.r.on).multiplyScalar(2.6), y: new THREE.Color(LENS.y.on).multiplyScalar(1.5), g: new THREE.Color(LENS.g.on).multiplyScalar(1.5) };
const LENS_DARK = { r: new THREE.Color(LENS.r.off), y: new THREE.Color(LENS.y.off), g: new THREE.Color(LENS.g.off) };
/** What each phase and stage shows now (one array for every tile: it is filled and read in the same call). */
const shows = new Array<'g' | 'y' | 'r'>(2 * STAGES).fill('r');

interface Quads {
  pos: number[];
  idx: number[];
}
/** Corners of a round lens. */
const ROUND = 14;
function lensDisc(q: Quads, cx: number, cy: number, cz: number, fx: number, fz: number, r: number): void {
  const b = q.pos.length / 3;
  q.pos.push(cx, cy, cz);
  for (let i = 0; i < ROUND; i++) {
    const [a, u] = [Math.cos((i / ROUND) * Math.PI * 2) * r, Math.sin((i / ROUND) * Math.PI * 2) * r];
    q.pos.push(cx - fz * a, cy + u, cz + fx * a);
    q.idx.push(b, b + 1 + i, b + 1 + ((i + 1) % ROUND));
  }
}
const HOOD = 7; // flat pieces round the top of a lens
const TRIM = { edge: new THREE.Color(0xf2c81a), hood: new THREE.Color(0x15161a) };
/** What stands proud of one side of a head: the yellow edge of its plate, and a hood over each lens (x, z: the head's middle; y: its foot). */
function headTrim(q: Quads, col: number[], x: number, y: number, z: number, fx: number, fz: number): void {
  const quad = (p: readonly (readonly [number, number, number])[], c: THREE.Color): void => {
    const b = q.pos.length / 3;
    for (const [side, up, out] of p) {
      q.pos.push(x - fz * side + fx * out, y + up, z + fx * side + fz * out);
      col.push(c.r, c.g, c.b);
    }
    q.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const [w, lo, hi, e] = [SIGNAL_PLATE.wide / 2, -SIGNAL_PLATE.drop, SIGNAL_PLATE.high - SIGNAL_PLATE.drop, 0.06];
  for (const [a0, a1, u0, u1] of [[-w, w, hi, hi + e], [-w, w, lo - e, lo], [-w - e, -w, lo - e, hi + e], [w, w + e, lo - e, hi + e]]) quad([[a0, u0, 0.02], [a1, u0, 0.02], [a1, u1, 0.02], [a0, u1, 0.02]], TRIM.edge);
  const r = SIGNAL_HEAD.lens + 0.015;
  for (const up of [SIGNAL_HEAD.r, SIGNAL_HEAD.y, SIGNAL_HEAD.g]) {
    const at = (i: number): readonly [number, number] => { const a = ((-20 + (220 * i) / HOOD) * Math.PI) / 180; return [Math.cos(a) * r, up + Math.sin(a) * r]; };
    for (let i = 0; i < HOOD; i++) {
      const [p, n] = [at(i), at(i + 1)];
      quad([[...p, SIGNAL_HEAD.deep / 2], [...n, SIGNAL_HEAD.deep / 2], [...n, SIGNAL_HEAD.deep / 2 + 0.2], [...p, SIGNAL_HEAD.deep / 2 + 0.2]], TRIM.hood);
    }
  }
}

/**
 * The parts of a district that have to be lit: a glowing lamp head under every street-light arm, and three lenses (red over yellow over green) on every
 * signal head, facing the approach. The lamp glow is a night material; the lenses are a material for each colour, street and stage, whose brightness
 * follows `signalState` (signalTime.ts), so a red really is on while the other street has its green.
 */
export function createFurniture(d: District, res: ResourceScope): Furniture {
  const lamp: Quads = { pos: [], idx: [] };
  const lamps: [number, number, number][] = [];
  const pools: [number, number, number][] = [];
  // the lenses of all the signals are one mesh: a corner's colour says whether its lens is lit
  const lens: Quads = { pos: [], idx: [] };
  const lenses: { c: 'r' | 'y' | 'g'; phase: 0 | 1; stage: Stage }[] = [];
  const trim: Quads = { pos: [], idx: [] };
  const trimColor: number[] = [];
  for (const e of d.entities) {
    if (e.kind === 'pole' && Array.isArray(e.lamp)) {
      const [x, y, z] = e.lamp as [number, number, number];
      const yaw = (e.yaw as number) ?? 0;
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      const corner = (a: number, b: number): [number, number] => [x - d.origin.x + a * c - b * s, z - d.origin.z + a * s + b * c];
      const p = [corner(-0.3, -0.15), corner(0.3, -0.15), corner(0.3, 0.15), corner(-0.3, 0.15)];
      const base = lamp.pos.length / 3;
      for (const [px, pz] of p) lamp.pos.push(px, y - 0.04, pz);
      lamp.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      lamps.push([x - d.origin.x, y - 0.3, z - d.origin.z]);
      const at = Array.isArray(e.at) ? (e.at as [number, number, number]) : null;
      pools.push([x - d.origin.x, at ? at[1] : y - ((e.height as number) ?? 9), z - d.origin.z]);
    } else if (e.kind === 'signal' && Array.isArray(e.heads)) {
      const [fx, fz] = e.face as [number, number];
      const phase = (e.phase as 0 | 1) ?? 0;
      (e.heads as [number, number, number][]).forEach((h, n) => {
        const stage = (e.stages as Stage[] | undefined)?.[n] ?? 0;
        const [x, z] = [h[0] - d.origin.x, h[2] - d.origin.z];
        for (const way of e.both ? [1, -1] : [1]) {
          const [ox, oz] = [fx * way, fz * way];
          for (const c of ['r', 'y', 'g'] as const) {
            lensDisc(lens, x + ox * SIGNAL_HEAD.face, h[1] + SIGNAL_HEAD[c], z + oz * SIGNAL_HEAD.face, ox, oz, SIGNAL_HEAD.lens);
            lenses.push({ c, phase, stage });
          }
          headTrim(trim, trimColor, x, h[1], z, ox, oz);
        }
      });
    }
  }
  const mk = (q: Quads, m: THREE.Material, name: string): THREE.Mesh | null => {
    if (!q.idx.length) return null;
    const g = res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.pos), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(q.idx), 1));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name;
    return mesh;
  };
  const meshes: THREE.Mesh[] = [];
  const glowing: THREE.MeshStandardMaterial[] = [];
  const lampMat = res.material(new THREE.MeshStandardMaterial({ color: 0x555555, emissive: 0xfff0d0, emissiveIntensity: 0.1, roughness: 0.6 }));
  glowing.push(lampMat);
  const lm = mk(lamp, lampMat, 'road:lamp');
  if (lm) meshes.push(lm);
  const lensMesh = mk(lens, res.material(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), 'road:lens');
  const shade = lensMesh ? new THREE.BufferAttribute(new Float32Array(lens.pos.length), 3).setUsage(THREE.DynamicDrawUsage) : null;
  if (lensMesh && shade) {
    lensMesh.geometry.setAttribute('color', shade);
    meshes.push(lensMesh);
  }
  if (trim.idx.length) {
    const tm = mk(trim, res.material(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 })), 'road:signal-trim')!;
    tm.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(trimColor), 3));
    meshes.push(tm);
  }
  const each = lenses.length ? lens.pos.length / 3 / lenses.length : 0;
  const lit = new Int8Array(lenses.length).fill(-1);
  return {
    meshes,
    lamps,
    pools,
    glowing,
    update(t) {
      if (!shade) return;
      for (let phase = 0; phase < 2; phase++) for (let stage = 0; stage < STAGES; stage++) shows[phase * STAGES + stage] = signalState(phase as 0 | 1, t, stage as Stage);
      for (let i = 0; i < lenses.length; i++) {
        const l = lenses[i];
        const on = shows[l.phase * STAGES + l.stage] === l.c ? 1 : 0;
        if (on === lit[i]) continue;
        lit[i] = on;
        const c = on ? LENS_LIT[l.c] : LENS_DARK[l.c];
        for (let v = i * each; v < (i + 1) * each; v++) shade.setXYZ(v, c.r, c.g, c.b);
        shade.needsUpdate = true;
      }
    },
  };
}
