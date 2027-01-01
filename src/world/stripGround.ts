// The ground and roofs of the true-size Strip, between the buildings: the yard paving where the map names nothing, concrete aprons round every
// building, gravel on the vacant lots, planted beds round the parking lots, and membrane roofs with their rooftop plant. Every picture and every
// placing comes from a hash of its own position, never from Math.random.
import * as THREE from 'three';
import type { ResourceScope } from '../streaming/resources.ts';
import { hashOn } from './hash.ts';
import { GRAVEL_REPEAT_M, addFlat, centroid, elongation, hash32, inRing, isHome, lin, part, polyArea, ringArea, ringsAt } from './buildingGen.ts';
import type { Area, Parts, Ring } from './buildingGen.ts';
import { courseOf } from './golfCourses.ts';
import { addDesertPlant, type DesertPlant } from './desertPlants.ts';
import { addGroundDetail } from './groundDetail.ts';
import { lampLit } from './groundGlow.ts';
import { keptCanvas, sharedPicture } from './sharedPicture.ts';
import type { Verge } from '../districts/verges.ts';

/** Metres one repeat of each picture covers. */
export const YARD_TILE_M = 64;
export const APRON_TILE_M = 12;
export const GRAVEL_TILE_M = GRAVEL_REPEAT_M;
export const DECK_TILE_M = 24;
export const GRASS_TILE_M = GRAVEL_REPEAT_M;

/** 0 to 1 from a name. hash32 barely moves its high bits when only the last character changes, so it is stirred before use. */
const rand = (s: string): number => stirred(hash32(s));
const stirred = (seed: number): number => {
  let h = Math.imul(seed ^ (seed >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

type Pixel = (x: number, y: number, n: number) => [number, number, number];

/**
 * The pictures painted so far (`rows` of them whole): a picture depends on nothing but its name and size, and every tile of the Strip asks for the
 * same ones. Painting one takes up to half a second, so a build paints them a band at a time (paintGroundPictures).
 */
const painted = new Map<string, { data: Uint8ClampedArray; rows: number }>();
/** Pixels painted in one build step: about 15 ms of the dearest picture. */
const BAND_PX = 8192;

interface Picture {
  name: string;
  size: number;
  pixel: Pixel;
}

/** Paint the next `rows` rows of a picture, and give what there is of it. */
function paint({ name, size, pixel }: Picture, rows: number): { data: Uint8ClampedArray; rows: number } {
  let have = painted.get(name);
  if (!have) painted.set(name, (have = { data: new Uint8ClampedArray(size * size * 4), rows: 0 }));
  // (each pixel's own number is rand(name + x + ',' + y): the hash runs on from the first part, which is the same in every row)
  const starts = Array.from({ length: size }, (_, x) => hash32(`${name}${x},`));
  for (const end = Math.min(size, have.rows + rows); have.rows < end; have.rows++) {
    const y = have.rows;
    const tail = String(y);
    for (let x = 0; x < size; x++) {
      const [r, gr, b] = pixel(x, y, stirred(hashOn(starts[x], tail)) - 0.5);
      const i = (y * size + x) * 4;
      have.data[i] = r;
      have.data[i + 1] = gr;
      have.data[i + 2] = b;
      have.data[i + 3] = 255;
    }
  }
  return have;
}

/** The ground pictures, painted ahead of their first use, a short step each. Does nothing once they are painted. */
export function* paintGroundPictures(which: readonly Picture[] = [YARD, APRON, GRAVEL_STONES, DECK, GRASS]): Generator<string, void, void> {
  for (const p of which) {
    while ((painted.get(p.name)?.rows ?? 0) < p.size) {
      paint(p, Math.ceil(BAND_PX / p.size));
      yield 'ground pictures';
    }
  }
}

function picture(res: ResourceScope, p: Picture): THREE.CanvasTexture {
  return sharedPicture(res, p, () => {
    const canvas = keptCanvas(p.size, p.size);
    const g = canvas.getContext('2d') as CanvasRenderingContext2D;
    const img = g.createImageData(p.size, p.size);
    img.data.set(paint(p, p.size).data);
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  });
}

/** rand(`${seed} ${x},${y}`) for what several pixels share, each worked out once (x under 512, y under 128). */
const shared = new Map<string, Float64Array>();
function oneOf(seed: string, x: number, y: number): number {
  let row = shared.get(seed);
  if (!row) shared.set(seed, (row = new Float64Array(512 * 128).fill(-1)));
  const k = y * 512 + x;
  if (row[k] < 0) row[k] = rand(`${seed} ${x},${y}`);
  return row[k];
}

/** The noise's corner values, by size and name: a picture asks for them a million times. */
const lattices: Map<string, Float64Array>[] = [];
function latticeOf(seed: string, cells: number): Float64Array {
  const made = new Float64Array(cells * cells);
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) made[y * cells + x] = rand(`${seed} ${x},${y}`);
  (lattices[cells] ??= new Map()).set(seed, made);
  return made;
}

/** Smooth noise, 0 to 1, that repeats every `cells` cells (x and y from 0). */
function noise(seed: string, x: number, y: number, cells: number): number {
  const corner = lattices[cells]?.get(seed) ?? latticeOf(seed, cells);
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let fx = x - ix;
  let fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const x0 = ix % cells;
  const x1 = (ix + 1) % cells;
  const y0 = (iy % cells) * cells;
  const y1 = ((iy + 1) % cells) * cells;
  return (corner[y0 + x0] * (1 - fx) + corner[y0 + x1] * fx) * (1 - fy) + (corner[y1 + x0] * (1 - fx) + corner[y1 + x1] * fx) * fy;
}

/** Service yards and drives: worn, dusty asphalt, a little paler here and a little browner there (64 m repeat). The patches break up at their edges: smooth
 *  and strong, they lay on every open lot as blurry light spots, the same ones every 64 metres (12-28). */
const YARD: Picture = {
  name: 'yard',
  size: 512,
  pixel: (x, y, n) => {
    const S = 512;
    const px = S / YARD_TILE_M;
    const at = (cell: number, seed: string): number => noise(seed, x / cell, y / cell, S / cell);
    const v = at(128, 'yard-a') * 0.45 + at(32, 'yard-b') * 0.3 + at(8, 'yard-c') * 0.15 + at(4, 'yard-d') * 0.1;
    const mix = (from: number[], to: number[], lo: number, hi: number): number[] => {
      const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
      return from.map((c, k) => c + (to[k] - c) * t);
    };
    let c = mix([93, 90, 85], [103, 99, 92], 0.5, 0.78);
    if (v < 0.5) c = mix([99, 93, 83], c, 0.24, 0.5);
    const joint = x % (8 * px) === 0 || y % (16 * px) === 0 ? -7 : 0;
    const stain = at(16, 'yard-stain') * 7 - 3.5;
    return [c[0] + joint + stain + n * 22, c[1] + joint + stain + n * 22, c[2] + joint + stain + n * 22];
  },
};
export const yardTexture = (res: ResourceScope): THREE.CanvasTexture => picture(res, YARD);

/** Pale concrete with a joint every 3 m (12 m repeat). */
const APRON: Picture = {
  name: 'apron',
  size: 256,
  pixel: (x, y, n) => {
    const joint = x % 64 === 0 || y % 64 === 0;
    const v = (joint ? -30 : oneOf('apron-slab', x >> 6, y >> 6) * 14) + n * 14;
    return [150 + v, 141 + v, 126 + v];
  },
};

/** Loose stone, white so the vertex colour gives it its own (8 m repeat). */
const GRAVEL_STONES: Picture = {
  name: 'gravel',
  size: 256,
  pixel: (x, y, n) => {
    const at = (cell: number): number => noise(`stones ${cell}`, x / cell, y / cell, 256 / cell) - 0.5; // (round: squares of one shade read as tiles)
    const v = 222 + at(4) * 52 + at(16) * 26 + n * 30;
    return [v, v, v];
  },
};

/** Mown grass, thicker and thinner in soft patches (8 m repeat). */
const GRASS: Picture = {
  name: 'grass',
  size: 256,
  pixel: (x, y, n) => {
    const at = (cell: number, tall = 1): number => noise(`grass ${cell} ${tall}`, x / cell, y / cell, 256 / cell) - 0.5;
    const blade = (oneOf('blade', x, y >> 2) - 0.5) * 44; // (blades stand a few pixels long)
    const v = at(64) * 26 + at(16) * 22 + at(4) * 16 + blade + n * 16;
    return [100 + v * 0.85, 132 + v, 62 + v * 0.6];
  },
};

/** A mown fairway, white so the vertex colour gives it its green: the mower's stripes, up and down, six metres each (12 m repeat), over fine short grass. */
const MOWN: Picture = {
  name: 'mown',
  size: 512,
  pixel: (x, y, n) => {
    const at = (cell: number): number => noise(`mown ${cell}`, x / cell, y / cell, 512 / cell) - 0.5;
    const edge = Math.min(1, Math.min(x % 256, 256 - (x % 256)) / 5);
    const v = 206 + (x < 256 ? 13 : -13) * edge + at(64) * 20 + at(8) * 16 + (oneOf('mown blade', x, y >> 2) - 0.5) * 38 + n * 14;
    return [v, v, v];
  },
};

/** Raked sand, white: fine grains and the rake's lines, a hand apart and never quite straight (4 m repeat). */
const SAND: Picture = {
  name: 'sand',
  size: 256,
  pixel: (x, y, n) => {
    const at = (cell: number): number => noise(`sand ${cell}`, x / cell, y / cell, 256 / cell) - 0.5;
    const v = 212 + Math.sin(((y + at(64) * 26) * Math.PI * 2 * 32) / 256) * 7 + at(32) * 16 + at(8) * 8 + n * 18;
    return [v, v, v];
  },
};

/** The golf courses' ground (golf.district.ts): their materials, and how many metres one repeat of each picture covers. */
export interface GolfCovers {
  turf: THREE.MeshStandardMaterial;
  mown: THREE.MeshStandardMaterial;
  sand: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  path: THREE.MeshStandardMaterial;
}
export const MOWN_TILE_M = 12;
export const SAND_TILE_M = 4;
export function* golfCovers(res: ResourceScope): Generator<string, GolfCovers, void> {
  yield* paintGroundPictures([GRASS, MOWN, SAND, GRAVEL_STONES, APRON]);
  // (white pictures under a vertex colour: the lamps' light on them needs the colour said again)
  const of = (p: Picture, night?: number): THREE.MeshStandardMaterial => lampLit(cover(res, picture(res, p)), night);
  const out = {} as GolfCovers;
  for (const [k, p, night] of [['turf', GRASS, 0xb0c690], ['mown', MOWN, 0x6f9a3e], ['sand', SAND, 0xd8cdb8], ['stone', GRAVEL_STONES, 0xc9bfae], ['path', APRON, 0xa58f80]] as const) {
    out[k] = of(p, night);
    yield 'ground pictures';
  }
  return out;
}

/** A flat roof: speckled membrane with a seam every 4 m and a few patches, white so the vertex colour tints it (24 m repeat). */
const DECK: Picture = {
  name: 'deck',
  size: 256,
  pixel: (x, y, n) => {
    const seam = y % 43 === 0 || (x % 128 === 0 && y % 86 < 43);
    const patch = oneOf('deck-patch', x >> 5, y >> 5);
    const v = 226 + (patch < 0.08 ? -30 : patch * 14) + (seam ? -38 : 0) + n * 34;
    return [v, v, v];
  },
};

const aprons: WeakMap<ResourceScope, THREE.CanvasTexture> = new WeakMap();
/** The slabs' picture, one to a district. */
export function apronTexture(res: ResourceScope): THREE.CanvasTexture {
  let t = aprons.get(res);
  if (!t) aprons.set(res, (t = picture(res, APRON)));
  return t;
}

let decks: WeakMap<ResourceScope, THREE.CanvasTexture> = new WeakMap();
/** The roof picture, one to a district. */
export function deckTexture(res: ResourceScope): THREE.CanvasTexture {
  let t = decks.get(res);
  if (!t) decks.set(res, (t = picture(res, DECK)));
  return t;
}

/** Mown grass, and the pictures of grass and stones painted a short step at a time ahead of their first use. */
export const grassTexture = (res: ResourceScope): THREE.CanvasTexture => picture(res, GRASS);
/** Mown grass on a box or a plane whose corners run from 0 to 1, `w` by `d` metres: one stripe of the mower, `tint` for its shade. */
export function mownStripe(res: ResourceScope, w: number, d: number, tint: number): THREE.MeshStandardMaterial {
  const map = grassTexture(res);
  map.repeat.set(w / GRASS_TILE_M, d / GRASS_TILE_M);
  return res.material(new THREE.MeshStandardMaterial({ map, color: tint, roughness: 1 }));
}
export const paintLawns = (): Generator<string, void, void> => paintGroundPictures([GRASS, GRAVEL_STONES]);

/** A ground-cover material: painter's order (it writes no depth), one unit nearer than the floor under it. */
/** Stones on bare ground, nearly white (a colour goes over it): `over` is the size in metres of the plane it covers, when its corners run from 0 to 1. */
export function gravelTexture(res: ResourceScope, over?: readonly [number, number]): THREE.CanvasTexture {
  const t = picture(res, GRAVEL_STONES);
  if (over) t.repeat.set(over[0] / GRAVEL_TILE_M, over[1] / GRAVEL_TILE_M);
  return t;
}

function cover(res: ResourceScope, map: THREE.Texture): THREE.MeshStandardMaterial {
  return res.material(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
}

/** One flat mesh of a part, its picture laid in world metres so it runs on from tile to tile. Null where there is nothing. */
function flatMesh(parts: Parts, key: string, res: ResourceScope, material: THREE.Material, tileM: number, origin: [number, number], order: number): THREE.Mesh | null {
  const p = parts.get(key);
  if (!p || !p.idx.length) return null;
  const uv = new Float32Array((p.pos.length / 3) * 2);
  for (let i = 0; i < p.pos.length / 3; i++) {
    uv[i * 2] = (p.pos[i * 3] + origin[0]) / tileM;
    uv[i * 2 + 1] = (p.pos[i * 3 + 2] + origin[1]) / tileM;
  }
  const g = res.geometry(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.nrm), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.col), 3));
  g.setIndex(new THREE.BufferAttribute(p.pos.length / 3 > 65535 ? new Uint32Array(p.idx) : new Uint16Array(p.idx), 1));
  const mesh = new THREE.Mesh(g, material);
  mesh.name = `strip/${key}`;
  mesh.renderOrder = order;
  mesh.receiveShadow = true;
  return mesh;
}

const local = (r: Ring, origin: [number, number]): Ring => r.map((p): [number, number] => [p[0] - origin[0], p[1] - origin[1]]);

/**
 * A band `width` m wide outside a ring, flat at y: a quad per edge and a fan at each convex corner. Returns the middle of the band, a point every
 * `step` m, for whatever stands on it.
 */
export function addBorder(parts: Parts, key: string, ring: Ring, width: number, y: number, color: number, step = 0): [number, number][] {
  const p = part(parts, key);
  const col = lin(color);
  const sign = ringArea(ring) > 0 ? 1 : -1;
  const spots: [number, number][] = [];
  const push = (pts: Ring): void => {
    // it must face up whichever way the outline runs and the corner bends: seen from behind it would be lit from below, a dark wedge in the concrete
    const facing = pts.reduce((s, q, i) => s + q[1] * pts[(i + 1) % pts.length][0] - q[0] * pts[(i + 1) % pts.length][1], 0);
    if (facing < 0) pts = [...pts].reverse();
    const base = p.pos.length / 3;
    for (const q of pts) {
      p.pos.push(q[0], y, q[1]);
      p.nrm.push(0, 1, 0);
      p.uv.push(0, 0);
      p.col.push(col[0], col[1], col[2]);
    }
    for (let k = 1; k + 1 < pts.length; k++) p.idx.push(base, base + k, base + k + 1);
  };
  const normal = (a: readonly [number, number], b: readonly [number, number]): [number, number] | null => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return len < 0.05 ? null : [(sign * (b[1] - a[1])) / len, (-sign * (b[0] - a[0])) / len];
  };
  let run = step / 2;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const n = normal(a, b);
    if (!n) continue;
    const out = (q: readonly [number, number], m: readonly [number, number]): [number, number] => [q[0] + m[0] * width, q[1] + m[1] * width];
    push([a, b, out(b, n), out(a, n)]);
    const next = normal(b, ring[(i + 2) % ring.length]);
    if (next) push([b, out(b, n), out(b, next)]);
    if (step > 0) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (; run < len; run += step) spots.push([a[0] + ((b[0] - a[0]) * run) / len + (n[0] * width) / 2, a[1] + ((b[1] - a[1]) * run) / len + (n[1] * width) / 2]);
      run -= len;
    }
  }
  return spots;
}

const GRAVEL = { apron: 0xffffff, bed: 0xa5855f, yard: 0xb09474, deck: 0xfff0d6, coping: 0xfffaf0 };
/** The asphalt round shops, works and schools. */
const TAR = 0x6a6864;
/** How far a house's yard reaches from its walls. */
const YARD_M = 6;
/** Metres of paved deck round a swimming pool and round a hot tub. */
const POOL_DECK = { swimming_pool: 8, hot_tub: 3 } as const;

export interface GroundCover {
  meshes: THREE.Mesh[];
  /** Those of them the street's lamps show at night by their own colours (groundGlow.ts): for `b.nightGlow(m, 0, GROUND_NIGHT)`. */
  lit: THREE.MeshStandardMaterial[];
  /** What grows round the lots and in the yards, from the tile's origin. */
  plants: DesertPlant[];
}

/** Sports played on a hard floor: every other pitch is grass. */
const HARD_COURTS = new Set(['tennis', 'pickleball', 'basketball', 'four_square', 'chess', 'volleyball', 'boules', 'equestrian']);
/** A lawn. (The festival grounds are mapped as one, but nothing has ever grown there.) */
const isLawn = (a: Area): boolean => (a.k === 'grass' && a.tags.amenity !== 'festival_grounds') || (a.k === 'golf' && (a.cls === 'driving_range' || a.cls === 'green') && courseOf(a) === null) || (a.k === 'pitch' && !HARD_COURTS.has(a.tags.sport ?? ''));
/** A planted island in a parking lot or beside a walk: in Las Vegas that is stones and desert shrubs, not grass. */
const isPlanter = (a: Area): boolean => a.k === 'grass' && a.cls === 'garden' && (a.tags.surface === 'dirt' || (a.tags.surface === undefined && a.polys.reduce((s, p) => s + polyArea(p), 0) < 400));
/** The grass of a golf course nobody has drawn by hand (golfCourses.ts has those), as it is mown: how it tints the picture of grass, and which lies on which. */
const TURF: Readonly<Record<string, readonly [part: 'grass' | 'fairway' | 'tees', tint: [number, number, number]]>> = {
  golf_course: ['grass', [0.8, 0.84, 0.66]], rough: ['grass', [0.72, 0.8, 0.58]], fairway: ['fairway', [1.02, 1.1, 0.86]], tee: ['tees', [1.08, 1.2, 0.9]], green: ['tees', [1.2, 1.38, 1.02]],
};
const turfOf = (a: Area): (typeof TURF)[string] | null => (a.k === 'golf' && courseOf(a) === null && !/golf center/i.test(a.tags.name ?? '') ? TURF[(a.cls ?? '').split(';')[0]] ?? null : null);
/** Whether somebody lays this cover with a picture: `stripGround` itself (bare ground and lawns), or a golf course its own. */
export const laidWithPicture = (a: Area): boolean => courseOf(a) !== null || a.k === 'dirt' || a.k === 'sand' || a.k === 'scrub' || a.k === 'yard' || turfOf(a) !== null || isLawn(a);

/**
 * What a tile lays besides the mapped cover: a concrete apron round each of its buildings, a paved deck round each of its pools, gravel (textured) on its bare ground, and a gravel bed with
 * desert plants round each of its parking lots. The plants go into `parts` under 'paint' (the tile's vertex-coloured material), and none where `open` says
 * no: a bed runs right across the lot's own driveways and along the street. `inTile` asks by centroid; so does `lawnsElsewhere`: another district lays those.
 */
export function* stripGroundSteps(parts: Parts, res: ResourceScope, areas: readonly Area[], inTile: (x: number, z: number) => boolean, origin: [number, number], y: number, open: (x: number, z: number, r: number) => boolean = () => true, lawnsElsewhere?: (x: number, z: number) => boolean): Generator<string, GroundCover, void> {
  const flat: Parts = new Map();
  const blocked: Ring[] = [];
  for (const a of areas) if (a.k === 'building' || a.k === 'part' || a.k === 'water' || a.k === 'parking' || a.k === 'pitch') for (const p of a.polys) blocked.push(p.o);
  const taken = ringsAt(blocked);
  let planted = 0;
  const plants: DesertPlant[] = [];
  const plant = (x: number, z: number, r: number, seed: number): void => {
    addDesertPlant(parts, 'paint', x, y, z, r, seed);
    plants.push({ x, y, z, r, seed });
  };
  for (const a of areas) {
    const [cx, cz] = centroid(a.polys[0].o);
    if (!inTile(cx, cz)) continue;
    if (a.k === 'building') {
      for (const poly of a.polys) {
        const size = polyArea(poly);
        if (size < 60) continue;
        const home = isHome(a, size, elongation(poly.o));
        addBorder(flat, 'apron', local(poly.o, origin), size > 3000 ? 8 : home ? 1.1 : 4.5, y, GRAVEL.apron);
        // a house has a path round it and then a yard of stones, with a few plants
        if (home) for (const [x, z] of addBorder(flat, 'bed', local(poly.o, origin), YARD_M, y, GRAVEL.yard, 10)) {
          if (++planted % 24 === 0) yield 'plants round the lots';
          const wx = x + origin[0], wz = z + origin[1], seed = hash32(`yard@${Math.round(wx)},${Math.round(wz)}`), r = 0.36 + ((seed >>> 4) % 40) / 100;
          if (seed % 3 === 0 && !taken(wx, wz) && open(wx, wz, r)) plant(x, z, r, seed);
        }
      }
    } else if (a.k === 'water') {
      const deck = POOL_DECK[a.tags?.leisure as keyof typeof POOL_DECK];
      if (deck) for (const poly of a.polys) {
        // round a good-sized pool a strip of lawn, where its palms stand (poolPalms.district.ts)
        if (polyArea(poly) > 40 && deck > 5) addBorder(flat, 'lawn', local(poly.o, origin), deck + 3.4, y, 0xffffff);
        addBorder(flat, 'apron', local(poly.o, origin), deck, y, GRAVEL.deck);
        addBorder(flat, 'apron', local(poly.o, origin), 0.4, y, GRAVEL.coping); // the pale stone round the edge
      }
    } else if (a.k === 'verge') { // (between a sidewalk and what is behind it: verges.ts; and the vacant lots: bareGround.ts)
      const [layer, tint] = ({ walk: ['vergewalk', lin(GRAVEL.apron)], lawn: ['lawn', [1, 1, 1]], desert: ['verge', lin(OPEN_DESERT)] } as Record<string, [string, [number, number, number]]>)[a.cls] ?? ['verge', lin(GRAVEL.bed)];
      for (const poly of a.polys) addFlat(part(flat, layer), local(poly.o, origin), poly.h.map((h) => local(h, origin)), y, tint, () => [0, 0]);
      for (const [wx, wz] of (a as Verge).spots) {
        if (++planted % 24 === 0) yield 'plants round the lots';
        const seed = hash32(`verge@${Math.round(wx)},${Math.round(wz)}`), r = 0.34 + ((seed >>> 4) % 34) / 100;
        if (seed % 3 && !taken(wx, wz) && open(wx, wz, r)) plant(wx - origin[0], wz - origin[1], r, seed);
      }
    } else if (courseOf(a)) {
      continue; // golf.district.ts lays it
    } else if (turfOf(a)) {
      const [name, tint] = turfOf(a)!;
      for (const poly of a.polys) addFlat(part(flat, name), local(poly.o, origin), poly.h.map((h) => local(h, origin)), y, tint, () => [0, 0]);
    } else if (isLawn(a)) {
      if (lawnsElsewhere?.(cx, cz)) continue;
      if (isPlanter(a)) {
        for (const poly of a.polys) {
          addFlat(part(flat, 'bed'), local(poly.o, origin), poly.h.map((h) => local(h, origin)), y, lin(GRAVEL.bed), () => [0, 0]);
          const [xs, zs] = [poly.o.map((q) => q[0]), poly.o.map((q) => q[1])], [x0, z0] = [Math.min(...xs), Math.min(...zs)];
          for (let i = 0; x0 + i * 2.6 < Math.max(...xs); i++) for (let j = 0; z0 + j * 2.6 < Math.max(...zs); j++) {
            const seed = hash32(`island@${Math.round(x0)},${Math.round(z0)},${i},${j}`);
            const wx = x0 + (i + 0.2 + (seed % 61) / 100) * 2.6, wz = z0 + (j + 0.2 + ((seed >>> 7) % 61) / 100) * 2.6, r = 0.36 + ((seed >>> 13) % 30) / 100;
            if (++planted % 24 === 0) yield 'plants round the lots';
            if (seed % 3 && inRing([wx, wz], poly.o) && !poly.h.some((h) => inRing([wx, wz], h)) && open(wx, wz, r)) plant(wx - origin[0], wz - origin[1], r, seed);
          }
        }
        continue;
      }
      for (const poly of a.polys) addFlat(part(flat, 'grass'), local(poly.o, origin), poly.h.map((h) => local(h, origin)), y, [1, 1, 1], () => [0, 0]);
    } else if (a.k === 'yard') { // (the asphalt round shops, works and schools: fine dark stones)
      for (const poly of a.polys) addFlat(part(flat, 'yard'), local(poly.o, origin), poly.h.map((h) => local(h, origin)), y, lin(TAR), () => [0, 0]);
    } else if (a.k === 'dirt' || a.k === 'sand' || a.k === 'scrub') {
      for (const poly of a.polys) addFlat(part(flat, 'gravel'), local(poly.o, origin), poly.h.map((h) => local(h, origin)), y, lin(a.k === 'sand' ? 0xd2bc92 : a.k === 'scrub' ? 0x968560 : 0xad916c), () => [0, 0]);
      // (a lot between warehouses that nobody has built on grows a few shrubs, thickest where no truck turns)
      if (a.cls === 'vacant') for (const { o } of a.polys) {
        const [xs, zs] = [o.map((q) => q[0]), o.map((q) => q[1])];
        for (let i = Math.floor(Math.min(...xs) / 9); i <= Math.max(...xs) / 9; i++) for (let j = Math.floor(Math.min(...zs) / 9); j <= Math.max(...zs) / 9; j++) {
          const seed = hash32(`vacant@${i},${j}`);
          const [wx, wz] = [(i + (seed % 89) / 89) * 9, (j + ((seed >>> 7) % 89) / 89) * 9];
          if (seed % 5 > 2 || !inRing([wx, wz], o)) continue;
          if (++planted % 24 === 0) yield 'plants round the lots';
          const r = 0.4 + ((seed >>> 14) % 60) / 100;
          if (!taken(wx, wz) && open(wx, wz, r)) plant(wx - origin[0], wz - origin[1], r, seed);
        }
      }
    } else if (a.k === 'parking') {
      for (const poly of a.polys) {
        if (polyArea(poly) < 400 || a.id.startsWith('lost/back.')) continue; // (the yards behind shops and works are asphalt from wall to wall)
        // (the thousands of lots of scripts/metro-aprons.mjs have a plant every other place: they were a third of all the valley's corners)
        const spots = addBorder(flat, 'bed', local(poly.o, origin), 2.2, y, GRAVEL.bed, a.id.startsWith('lot/') ? 9.5 : 4.5);
        for (const [x, z] of spots) {
          if (++planted % 24 === 0) yield 'plants round the lots';
          const wx = x + origin[0];
          const wz = z + origin[1];
          if (taken(wx, wz)) continue;
          const seed = hash32(`bush@${Math.round(wx)},${Math.round(wz)}`);
          if (seed % 4 === 0) continue;
          const r = 0.42 + ((seed >>> 4) % 36) / 100;
          if (open(wx, wz, r)) plant(x, z, r, seed);
        }
      }
    }
  }
  yield 'plants round the lots';
  const gravel = addGroundDetail(cover(res, picture(res, GRAVEL_STONES)), { kind: 'dirt' });
  const slabs = lampLit(cover(res, apronTexture(res)));
  // the asphalt round shops and casinos: the same stones, but worn like a lot and lit by its lamps (the gravel is tinted corner by corner, which the lamps' light cannot follow)
  const tar = flat.has('yard') ? lampLit(addGroundDetail(cover(res, picture(res, GRAVEL_STONES)), { kind: 'asphalt', wear: 1 }), TAR) : null;
  const grass = flat.has('grass') || flat.has('lawn') || flat.has('fairway') || flat.has('tees') ? lampLit(cover(res, picture(res, GRASS))) : null;
  const meshes = [
    flatMesh(flat, 'verge', res, gravel, GRAVEL_TILE_M, origin, 1.3), // (under all the rest: lots, slabs and lawns cover what is theirs)
    flatMesh(flat, 'vergewalk', res, slabs, APRON_TILE_M, origin, 1.35),
    grass && flatMesh(flat, 'lawn', res, grass, GRASS_TILE_M, origin, 1.4), // (under the pool's paving, which lies on it)
    flatMesh(flat, 'apron', res, slabs, APRON_TILE_M, origin, 1.5),
    tar && flatMesh(flat, 'yard', res, tar, GRAVEL_TILE_M, origin, 1.9), // (under the lawns and ball fields that lie on it: with the bare ground at 2.2 it hid every one of them)
    grass && flatMesh(flat, 'grass', res, grass, GRASS_TILE_M, origin, 2.1),
    grass && flatMesh(flat, 'fairway', res, grass, GRASS_TILE_M, origin, 2.3),
    grass && flatMesh(flat, 'tees', res, grass, GRASS_TILE_M, origin, 2.5),
    flatMesh(flat, 'gravel', res, gravel, GRAVEL_TILE_M, origin, 2.2),
    flatMesh(flat, 'bed', res, gravel, GRAVEL_TILE_M, origin, 2.8),
  ].filter((m): m is THREE.Mesh => m !== null);
  return { meshes, lit: [slabs, grass, tar].filter((m) => m !== null), plants };
}

const OPEN_DESERT = 0xb09a78;
/** Open desert under everything a tile lays (the land beside the freeways): pieces as an outline and its holes, world metres. */
export function* stoneLand(res: ResourceScope, pieces: readonly (readonly [Ring, ...Ring[]])[], origin: [number, number], y: number): Generator<string, THREE.Mesh | null, void> {
  yield* paintGroundPictures([GRAVEL_STONES]);
  const flat: Parts = new Map();
  for (const [o, ...h] of pieces) addFlat(part(flat, 'stones'), local(o, origin), h.map((r) => local(r, origin)), y, lin(OPEN_DESERT), () => [0, 0]);
  return flatMesh(flat, 'stones', res, addGroundDetail(cover(res, picture(res, GRAVEL_STONES)), { kind: 'dirt' }), GRAVEL_TILE_M, origin, 1.3);
}

/** An airfield's concrete: slabs of 25 ft with tarred joints, each its own grey, with oil drips where jets stand and tyre rubber (30 m repeat). */
const RAMP: Picture = {
  name: 'ramp',
  size: 512,
  pixel: (x, y, n) => {
    const at = (cell: number, seed: string): number => noise(seed, x / cell, y / cell, 512 / cell);
    const joint = x % 128 < 2 || y % 128 < 2;
    const seal = !joint && (x % 128 < 4 || y % 128 < 4);
    const slab = (oneOf('ramp-slab', x >> 7, y >> 7) - 0.5) * 26;
    const drift = (at(64, 'ramp-a') - 0.5) * 22 + (at(16, 'ramp-b') - 0.5) * 12;
    const oil = Math.max(0, at(32, 'ramp-oil') - 0.8) * 130;
    const v = joint ? -62 : seal ? -20 + drift : slab + drift - oil + n * 13;
    return [158 + v, 155 + v, 147 + v * 0.98];
  },
};
const RAMP_TILE_M = 30;
export type PavingKind = 'field' | 'apron' | 'walk' | 'gravel';
/** The ground of an airport: the open field's desert, and on it the jets' concrete, the walks' slabs and the beds' stones, all under the roads. `lit` is for `b.nightGlow`. */
export function* airfieldPaving(res: ResourceScope, pieces: readonly { kind: PavingKind; ring: Ring }[], origin: [number, number], y: Readonly<Record<PavingKind, number>>): Generator<string, { meshes: THREE.Mesh[]; lit: THREE.MeshStandardMaterial[] }, void> {
  const of = { field: [GRAVEL_STONES, GRAVEL_TILE_M, 0xb09a78, 'dirt'], apron: [RAMP, RAMP_TILE_M, 0xffffff, 'concrete'], walk: [APRON, APRON_TILE_M, 0xfff6ea, 'concrete'], gravel: [GRAVEL_STONES, GRAVEL_TILE_M, 0xa8895f, 'dirt'] } as const;
  const meshes: THREE.Mesh[] = [];
  const lit: THREE.MeshStandardMaterial[] = [];
  const flat: Parts = new Map();
  for (const { kind, ring } of pieces) addFlat(part(flat, kind), local(ring, origin), [], y[kind], lin(of[kind][2]), () => [0, 0]);
  for (const kind of ['field', 'apron', 'walk', 'gravel'] as const) {
    if (!flat.has(kind)) continue;
    const [pic, tile, , detail] = of[kind];
    yield* paintGroundPictures([pic]);
    const material = cover(res, picture(res, pic));
    yield 'ground pictures';
    // (below the roads, and offset so that they stay on top from far off: buildingKit's SITE_PAVING)
    const m = addGroundDetail(Object.assign(material, { depthWrite: true, polygonOffsetFactor: kind === 'field' ? 1.8 : 1.5, polygonOffsetUnits: kind === 'field' ? 10 : 5 }), { kind: detail, wear: 0.7 });
    if (kind === 'apron' || kind === 'walk') lit.push(lampLit(m));
    // (after the floors: where the near picture ends all depths are one, and the last one drawn wins)
    const mesh = flatMesh(flat, kind, res, m, tile, origin, kind === 'field' ? 0.2 : 0.3);
    if (mesh) meshes.push(mesh);
    yield 'ground pictures';
  }
  return { meshes, lit };
}

/** The same in one go. */
export function stripGround(...args: Parameters<typeof stripGroundSteps>): GroundCover {
  const steps = stripGroundSteps(...args);
  for (;;) {
    const at = steps.next();
    if (at.done) return at.value;
  }
}

// ---------------------------------------------------------------- roofs

/** Gravel tan, weathered and mid grey, a few white membranes, a few dark. */
const DECKS = [0xa08f74, 0x9c978c, 0x8b8b87, 0x8f7f68, 0xa9a49a, 0x6f6d69, 0xbdbbb4];

/** A roof's colour: a coloured roof (terracotta, slate) keeps its own; a pale one gets a membrane picked by its building. */
export function deckColor(wanted: number | undefined, id: string): number {
  if (wanted !== undefined) {
    const [r, g, b] = [(wanted >> 16) & 255, (wanted >> 8) & 255, wanted & 255];
    if (Math.max(r, g, b) - Math.min(r, g, b) > 45 || (r + g + b) / 3 < 130) return wanted;
  }
  return DECKS[hash32(`deck:${id}`) % DECKS.length];
}

/** The parts' roof pictures, laid in world metres. */
export function layDeck(parts: Parts, key: string, origin: [number, number]): void {
  const p = parts.get(key);
  if (!p) return;
  for (let i = 0; i < p.pos.length / 3; i++) {
    p.uv[i * 2] = (p.pos[i * 3] + origin[0]) / DECK_TILE_M;
    p.uv[i * 2 + 1] = (p.pos[i * 3 + 2] + origin[1]) / DECK_TILE_M;
  }
}

export interface Plant {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: number;
  kind: 'bulkhead' | 'duct' | 'tower' | 'unit' | 'cap';
}

/**
 * What stands on a flat roof: air units with their fan caps, duct runs, bigger cooling plant and a stair bulkhead on the large ones. A box only where
 * all four corners are on the roof; none on top of another.
 */
export function rooftopPlant(ring: Ring, holes: readonly Ring[], seed: string): Plant[] {
  const size = Math.abs(ringArea(ring));
  if (size < 150) return [];
  const xs = ring.map((p) => p[0]);
  const zs = ring.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const want = Math.min(36, Math.ceil(size / 220));
  const out: Plant[] = [];
  const spans: [number, number, number, number][] = [];
  const onRoof = (x: number, z: number): boolean => inRing([x, z], ring) && !holes.some((h) => inRing([x, z], h));
  for (let t = 0; t < want * 8 && spans.length < want; t++) {
    const r = (k: string): number => rand(`plant|${seed}|${t}|${k}`);
    const x = x0 + r('x') * (x1 - x0);
    const z = z0 + r('z') * (z1 - z0);
    const kind = spans.length === 0 && size > 900 ? 'bulkhead' : r('kind') < 0.62 ? 'unit' : r('kind') < 0.86 ? 'duct' : 'tower';
    const along = r('turn') < 0.5;
    const [long, short] = kind === 'bulkhead' ? [6, 4.5] : kind === 'duct' ? [6 + r('l') * 8, 0.8] : kind === 'tower' ? [3.4, 3.4] : [2 + r('l') * 2.4, 1.6 + r('s')];
    const [w, d] = along ? [long, short] : [short, long];
    // a metre of walkway round everything
    const [hw, hd] = [w / 2 + 1, d / 2 + 1];
    if (![[x - hw, z - hd], [x + hw, z - hd], [x + hw, z + hd], [x - hw, z + hd]].every(([px, pz]) => onRoof(px, pz))) continue;
    if (spans.some(([ax0, ax1, az0, az1]) => x + hw > ax0 && x - hw < ax1 && z + hd > az0 && z - hd < az1)) continue;
    spans.push([x - hw, x + hw, z - hd, z + hd]);
    if (kind === 'bulkhead') out.push({ x, z, w, h: 3, d, color: 0x9d9486, kind });
    else if (kind === 'duct') out.push({ x, z, w, h: 0.7, d, color: 0x8f9499, kind });
    else if (kind === 'tower') out.push({ x, z, w, h: 2.6, d, color: 0x6b6f73, kind });
    else {
      const h = 0.9 + r('h') * 0.8;
      out.push({ x, z, w, h, d, color: r('c') < 0.5 ? 0xb4b2ab : 0x9a9c9e, kind }, { x, z, w: Math.min(w, d) * 0.6, h: h + 0.3, d: Math.min(w, d) * 0.6, color: 0x43474b, kind: 'cap' });
    }
  }
  return out;
}
