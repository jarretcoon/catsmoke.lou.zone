import * as THREE from 'three';
import { SIGHT_GLSL, sightLou } from './sightLine.ts';
import { cameraRel } from './world/worldFrame.ts';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cloneData } from './geoClone';
import { LOD_CLOSE } from './world/lifeMath.ts';
import { ABOVE_POOLS } from './world/drawOrder.ts';

/**
 * People, shared by the Strip's NPCs (npcs.ts, skinned: one draw call per person) and the instanced sidewalk crowd
 * (streetCrowd.ts: one draw call per level of detail for everyone, posed in the vertex shader).
 *
 * One body recipe in real proportions (a 1.76 m adult, about 7.5 heads tall): a shaped head with a jaw, nose and
 * ears; hair styles and hats; torso, hips and limbs from lathe profiles (calves, forearms, a waist), hands with a
 * thumb, real shoes. Faces are painted in the fragment shader from the head's rest-pose position (eyes with irises,
 * brows in the hair colour, a mouth, sunglasses, stubble, lipstick), so they stay sharp up close and cost no
 * geometry. Shirts can carry a procedural print (Hawaiian flowers, stripes, plaid, sequins, a sash, a chest logo).
 *
 * Two levels of detail: LOD 0 (near, within ~20 m) and LOD 1 (far, about a fifth of the triangles).
 */

// ---------------------------------------------------------------- skeleton
export const BONE = { hips: 0, spine: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, legL: 7, shinL: 8, legR: 9, shinR: 10 } as const;
export const BONE_COUNT = 11;
/** Rest-pose joints (model space, facing +z, his/her left is +x). */
export const JOINT: Array<[number, number, number]> = [
  [0, 0.96, 0], // hips
  [0, 1.04, 0], // spine (waist)
  [0, 1.5, 0], // head (base of the neck)
  [0.19, 1.405, 0], // left shoulder
  [0.205, 1.115, -0.01], // left elbow
  [-0.19, 1.405, 0],
  [-0.205, 1.115, -0.01],
  [0.092, 0.9, 0], // left hip joint
  [0.095, 0.49, 0.008], // left knee
  [-0.092, 0.9, 0],
  [-0.095, 0.49, 0.008],
];
export const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
/** The head shape the face painter works in (centre and radii). */
export const HEAD_C: [number, number, number] = [0, 1.638, 0.012];
export const HEAD_R: [number, number, number] = [0.084, 0.117, 0.101];

// ---------------------------------------------------------------- colour slots, part flags, crowd options
/** 0 = fixed colour (the part's own), else the person's colour for that slot. leg/sleeve: crowd only (trousers or skin, sleeve or skin, by the shader). */
export const SLOT = { fixed: 0, skin: 1, top: 2, bottom: 3, shoe: 4, hair: 5, acc: 6, screen: 7, leg: 8, sleeve: 9 } as const;
// `lamp` + n (n = 0…7) is a lit part: it glows by its own colour and blinks in pattern n (NPC material only, see npcMaterial)
/**
 * Crowd parts shown only on the people the shader's jewellery hash picks. No person has an option bit this high, so the vertex shader
 * reads a part mask at or above 2^24 as which piece it is (a chain with a pendant, hoops, studs) instead of as option bits.
 */
export const JEWEL = { neck: 1 << 24, hoop: 1 << 25, stud: 1 << 26 } as const;
/** `bow`: a bow tie, on whoever wears the waistcoat (PRINT.vest). */
export const FLAG = { none: 0, face: 1, print: 2, sole: 3, lace: 3.5, bow: 3.8, lamp: 4 } as const;
/** Optional parts of the crowd body: each person turns a set of these on (bit = id - 1). */
export const OPT = {
  torsoM: 1,
  torsoF: 2,
  legPants: 3,
  legShorts: 4,
  legBare: 5,
  skirt: 6,
  dress: 7,
  armShort: 8,
  armLong: 9,
  armBare: 10,
  hShort: 11,
  hLong: 12,
  hPony: 13,
  hBun: 14,
  hCurly: 15,
  hBuzz: 16,
  capHat: 17,
  wideHat: 18,
  phone: 19,
  bag: 20,
  backpack: 21,
  jacket: 22,
  collar: 23,
  fanny: 24,
} as const;
export const bit = (id: number) => 1 << (id - 1);

/**
 * Things a crowd person can carry besides what the option bits dress them in: each is its own set of parts, drawn only on
 * the people whose `iExtra.y` is that id (one geometry for everybody, switched per person in the vertex shader).
 */
export const PROP = { none: 0, coffee: 1, yard: 2, bags: 3, balloon: 4, iceCream: 5, camera: 6, suitcase: 7, parasol: 8, paddle: 9 } as const;

/** Prints a shirt can carry (FLAG.print parts). */
export const PRINT = { plain: 0, floral: 1, stripes: 2, plaid: 3, sequins: 4, sash: 5, logo: 6, vest: 7, suit: 8 } as const;
/** Face style bits. */
export const FACE = { shades: 1, lipstick: 2, stubble: 4, blueEyes: 8, lashes: 16, glasses: 32, moustache: 64, beard: 128, goatee: 256, smile: 512, grin: 1024, aged: 2048, browThick: 4096 } as const;

export type HairStyle = 'short' | 'side' | 'long' | 'pony' | 'bun' | 'bald' | 'curly' | 'buzz';
export type Hat = 'none' | 'cap' | 'wide';
export type LegWear = 'pants' | 'shorts' | 'bare';
export type ArmWear = 'short' | 'long' | 'bare';

/** A person's build as a recipe (NPCs pick one; the crowd geometry carries every option). */
export interface Recipe {
  female: boolean;
  legs: LegWear;
  arms: ArmWear;
  skirt: 'none' | 'skirt' | 'dress';
  hair: HairStyle;
  /** hair length factor (a bob 0.5 … long 1.2) and fullness (0.95 … 1.07), as the crowd shader draws them; 1 = as built */
  hairLen?: number;
  hairWid?: number;
  /** each person's own tailoring, as the crowd shader draws it: trouser or shorts looseness, shirt looseness, shorts hem and sleeve hem (heights), dress length factor */
  fit?: Fit;
  hat: Hat;
  collar: boolean;
  jacket: boolean;
  bag: 'none' | 'shoulder' | 'backpack' | 'fanny';
  phone: boolean;
  /** 0.9 slim … 1.25 heavy */
  heft: number;
  shoe: Shoe;
}
export type Shoe = 'sneaker' | 'heel' | 'boot' | 'sandal';
export interface Fit {
  leg: number;
  shirt: number;
  hem: number;
  sleeve: number;
  dress: number;
}

// ---------------------------------------------------------------- primitives (indexed, position + normal only)
const primCache = new Map<string, THREE.BufferGeometry>();
function prim(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = primCache.get(key);
  if (!g) {
    g = make();
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'aW') g.deleteAttribute(n);
    if (!g.index) {
      const idx: number[] = [];
      for (let i = 0; i < g.attributes.position.count; i++) idx.push(i);
      g.setIndex(idx);
    }
    primCache.set(key, g);
  }
  return g;
}
const ell = (rx: number, ry: number, rz: number, ws = 10, hs = 7, tl = Math.PI) =>
  prim(`el${rx}|${ry}|${rz}|${ws}|${hs}|${tl}`, () => new THREE.SphereGeometry(1, ws, hs, 0, Math.PI * 2, 0, tl).scale(rx, ry, rz));
const box = (w: number, h: number, d: number) => prim(`bx${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
const cyl = (rt: number, rb: number, h: number, seg = 10, open = false) => prim(`cy${rt}|${rb}|${h}|${seg}|${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
const lathe = (key: string, pts: Array<[number, number]>, seg: number) => prim(`la${key}|${seg}`, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg));
const torus = (r: number, t: number, arc: number, rs = 5, ts = 12) => prim(`to${r}|${t}|${arc}|${rs}|${ts}`, () => new THREE.TorusGeometry(r, t, rs, ts, arc));
/** A limb hanging down from y = 0: radius r1 at the top through rm at `mid` (0..1) to r2 at length len, round ends. */
const limb = (r1: number, rm: number, r2: number, len: number, mid: number, seg: number) =>
  prim(`lb${r1}|${rm}|${r2}|${len}|${mid}|${seg}`, () => {
    const pts: THREE.Vector2[] = [new THREE.Vector2(1e-4, -len - r2 * 0.6)];
    if (seg > 4) pts.push(new THREE.Vector2(r2 * 0.75, -len - r2 * 0.35));
    pts.push(new THREE.Vector2(r2, -len));
    pts.push(new THREE.Vector2(rm, -len * mid));
    if (seg > 4) pts.push(new THREE.Vector2((rm + r1) / 2, -len * mid * 0.45));
    pts.push(new THREE.Vector2(r1, 0));
    if (seg > 4) pts.push(new THREE.Vector2(r1 * 0.7, r1 * 0.55));
    pts.push(new THREE.Vector2(1e-4, r1 * 0.75));
    return new THREE.LatheGeometry(pts, seg);
  });
/** A lock of hair: a tapered strand hanging down from y = 0 (round at the root, a point at the tip); flatten it with the part's z scale. */
const lockG = (w: number, len: number, seg: number) => limb(w, w * 1.08, w * 0.4, len, 0.35, seg);
/** Where the nine back strands of long hair end, from the middle of the head: no two side by side the same. */
const LONG_ENDS = [-0.262, -0.29, -0.268, -0.302, -0.276, -0.296, -0.258, -0.284, -0.25];
/** A strand of hair along a path from root to tip: [height, across, fore and aft, half width, half depth], the first three from HEAD_C. */
function strand(key: string, path: Array<[number, number, number, number, number]>, seg: number): THREE.BufferGeometry {
  return ringTube(key, path.map(([y, x, z, rx, rz]) => ({ y: HEAD_C[1] + y, rx, rz, cx: HEAD_C[0] + x, cz: HEAD_C[2] + z })), seg, true, true, undefined, 0.6);
}
/** Pick by level of detail: near, mid, far. */
const Q = (b: Body, near: number, mid: number, far: number) => (b.lod === 0 ? near : b.lod === 1 ? mid : far);

/**
 * The head: a sphere shaped into a skull. The jaw holds its width down to the angle and then closes in to a flat-bottomed chin that
 * comes forward (so there is an edge where the jaw meets the neck, and not an egg's point); cheekbones, sockets under the brow, a
 * hollow under the lip and a bump on the chin give the face relief for the light to find.
 */
/** A ball is widest at eye height and comes to a round point, which reads as an egg; a skull is fuller above the ears. */
const skullFull = (uy: number) => 1 + 0.055 * Math.exp(-(((uy - 0.55) / 0.3) ** 2));
/** A point of the unit sphere shaped into the skull, in metres from HEAD_C. */
function headPoint(ux: number, uy: number, uz: number): [number, number, number] {
  const bump = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
  let x = ux;
  let y = uy;
  let z = uz;
  const yo = y;
  if (yo < 0) {
    const t = -yo;
    const low = Math.min(1, Math.max(0, (t - 0.58) / 0.42));
    x *= (1 + 0.16 * t * t * t) * (1 - 0.4 * low * Math.sqrt(low)); // the jaw holds its width to a corner, then runs in to the chin
    z *= 1 - 0.1 * t * t;
    if (z > 0) z *= 1 + 0.2 * Math.min(1, Math.max(0, (t - 0.5) / 0.45)); // the chin comes forward
    if (yo < -0.78) y = -0.78 + (yo + 0.78) * 0.72; // a shallow chin, with an edge to the neck
  }
  if (yo > 0) {
    x *= skullFull(yo);
    if (z < 0) z *= skullFull(yo);
    if (y > 0.8) y = 0.8 + (y - 0.8) * 0.72; // a flatter crown
  }
  x *= 1 - 0.07 * bump(Math.abs(ux), yo, 0.82, 0.3, 0.3, 0.22) * Math.min(1, Math.max(0.3, 2 * uz + 0.3)); // the temples are hollow
  if (z < 0) z *= 1.1 - 0.12 * Math.max(0, -yo); // fuller back of the skull, a nape
  if (z > 0.55) z = 0.55 + (z - 0.55) * 0.72; // a flatter face
  if (Math.abs(x) > 0.75) x = Math.sign(x) * (0.75 + (Math.abs(x) - 0.75) * 0.8); // flatter temples
  if (z > 0.3) {
    const ax = Math.abs(x);
    // a brow ridge above the eyes, sockets under it, cheekbones, a hollow under the lower lip and a chin
    const brow = Math.max(0, 1 - Math.abs(yo - 0.3) / 0.15);
    z += 0.11 * brow * (z - 0.3) * Math.min(1, Math.max(0, (0.75 - ax) * 4));
    z -= 0.13 * bump(ax, yo, 0.39, 0.09, 0.2, 0.11) * z;
    const cheek = bump(ax, yo, 0.62, -0.15, 0.24, 0.13);
    z += 0.08 * cheek * z;
    x *= 1 + 0.055 * cheek;
    const hollow = bump(ax, yo, 0.55, -0.46, 0.2, 0.15);
    z -= 0.045 * hollow * z;
    x *= 1 - 0.03 * hollow;
    z += 0.035 * bump(x, yo, 0, -0.4, 0.3, 0.1) * z;
    z -= 0.035 * bump(x, yo, 0, -0.6, 0.3, 0.05) * z;
    z += 0.075 * bump(x, yo, 0, -0.77, 0.26, 0.12) * z;
  }
  return [x * HEAD_R[0], y * HEAD_R[1], z * HEAD_R[2]];
}
/** How far forward the face's surface is at (x, y), both in metres from HEAD_C: where lips, a nose and lids are laid on it. */
function faceZ(x: number, y: number): number {
  let ux = x / HEAD_R[0];
  let uy = y / HEAD_R[1];
  let at = headPoint(ux, uy, Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy)));
  for (let i = 0; i < 12; i++) {
    ux = Math.max(-0.95, Math.min(0.95, ux - ((at[0] - x) / HEAD_R[0]) * 0.8));
    uy = Math.max(-0.95, Math.min(0.95, uy - ((at[1] - y) / HEAD_R[1]) * 0.8));
    at = headPoint(ux, uy, Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy)));
  }
  return at[2];
}

/**
 * The head: a sphere shaped into a skull. The jaw holds its width down to the angle and then closes in to a flat-bottomed chin that
 * comes forward (so there is an edge where the jaw meets the neck, and not an egg's point); cheekbones, sockets under the brow, a
 * hollow under the lip and a bump on the chin give the face relief for the light to find.
 */
function headGeo(lod: number, tier: Tier = 'npc'): THREE.BufferGeometry {
  return prim(`head${lod}${tier}`, () => {
    const [w, h] = tier === 'close' ? [40, 32] : tier === 'near' ? [22, 17] : [[28, 22], [12, 9], [8, 6]][lod];
    const g = new THREE.SphereGeometry(1, w, h);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...headPoint(p.getX(i), p.getY(i), p.getZ(i)));
    g.computeVertexNormals();
    g.translate(HEAD_C[0], HEAD_C[1], HEAD_C[2]);
    return g;
  });
}

// ---------------------------------------------------------------- features of the close-up face
/** A surface from rows of points (all rows the same length); `probe` names a point and the way its normal must face. */
function sheet(rows: Array<Array<[number, number, number]>>, probe: [row: number, col: number, out: [number, number, number]]): THREE.BufferGeometry {
  const cols = rows[0].length;
  const idx: number[] = [];
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const c = a + cols;
      idx.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute;
  const k = probe[0] * cols + probe[1];
  if (n.getX(k) * probe[2][0] + n.getY(k) * probe[2][1] + n.getZ(k) * probe[2][2] < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}
/** One nose, from the root between the eyes over the bridge and the tip to the base, its edges sunk into the face. */
function noseGeo(): THREE.BufferGeometry {
  return prim('nose', () => {
    // [height from HEAD_C, half width, how far it stands off the face]
    const secs: Array<[number, number, number]> = [[0.022, 0.0065, 0], [0.012, 0.0058, 0.003], [0.001, 0.0062, 0.0062], [-0.01, 0.0072, 0.0098], [-0.019, 0.0095, 0.0138], [-0.025, 0.0135, 0.0152], [-0.03, 0.0172, 0.0118], [-0.034, 0.013, 0.0068], [-0.0365, 0.0075, 0.001]];
    const n = 12;
    const rows = secs.map(([y, w, out]) =>
      Array.from({ length: n + 1 }, (_, j): [number, number, number] => {
        const th = (j / n) * Math.PI;
        const x = -w * Math.cos(th);
        const edge = faceZ(x, y) - 0.0025;
        return [x, HEAD_C[1] + y, HEAD_C[2] + edge + (out + 0.0025) * Math.pow(Math.sin(th), 0.8)];
      }),
    );
    return sheet(rows, [4, n / 2, [0, 0, 1]]);
  });
}
/** A soft ridge running across the face (a lip or an eyelid): from x0 to x1 along `y(t)`, `r(t)` tall and `d(t)` deep, t = 0..1. */
function ridgeGeo(key: string, x0: number, x1: number, y: (t: number) => number, r: (t: number) => number, d: (t: number) => number, lift: number, steps = 12): THREE.BufferGeometry {
  return prim(`ridge${key}`, () => {
    const rows = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const cy = y(t);
      const z = faceZ(x, cy) + lift;
      return Array.from({ length: 9 }, (_, j): [number, number, number] => {
        const th = (j / 8) * Math.PI * 2;
        return [x, HEAD_C[1] + cy + r(t) * Math.cos(th), HEAD_C[2] + z + d(t) * Math.sin(th)];
      });
    });
    return sheet(rows, [Math.floor(steps / 2), 0, [0, 1, 0]]);
  });
}
/** An ear: the rim curving over and down the back, the darker bowl inside it, the flap in front of the canal and the lobe. */
/** An ear in one piece: an oval wider at the top, its outer side hollowed inside a rolled rim, with a soft lobe. */
function earGeo(side: number): THREE.BufferGeometry {
  return prim(`ear${side}`, () => {
    const g = new THREE.SphereGeometry(1, 16, 12);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * side; // +1 is the face of the ear away from the head
      const y = p.getY(i);
      const z = p.getZ(i);
      const dish = x > 0 ? Math.exp(-(((y + 0.06) / 0.46) ** 2) - ((z - 0.08) / 0.46) ** 2) : 0;
      const wide = 1 + 0.2 * y - 0.22 * Math.max(0, -y - 0.55); // broad above, narrowing to the lobe
      p.setXYZ(i, side * (x * 0.0064 - dish * 0.0058), y * 0.0305, (z * 0.0165 - Math.max(0, y) * 0.004) * wide);
    }
    g.computeVertexNormals();
    return g;
  });
}
function ear(b: Body, s: number): void {
  const yc = HEAD_C[1] - 0.008;
  const zc = HEAD_C[2] - 0.012;
  b.add(earGeo(s), BONE.head, SLOT.skin, 0xf3dbd2, s * 0.0838, yc, zc, -0.14, s * 0.34, 0);
  b.add(ell(0.0026, 0.0125, 0.0068, 8, 6), BONE.head, SLOT.skin, 0xc99a8c, s * 0.0842, yc - 0.003, zc + 0.001, -0.14, s * 0.34, 0); // the dark of the hollow
  b.add(ell(0.0042, 0.0058, 0.0042, 7, 5), BONE.head, SLOT.skin, 0xf0dcd4, s * 0.0845, yc - 0.007, zc + 0.012); // the flap before it
}
/** Lids round the painted eyes, one nose and two lips laid on the face's surface: what a face has from a few steps away. */
function closeFace(b: Body): void {
  const F = FLAG.face; // painted with the rest of the face, so a beard, glasses and lipstick carry across them
  b.add(noseGeo(), BONE.head, SLOT.skin, 0xfef2ee, 0, 0, 0, 0, 0, 0, 1, 1, 1, F);
  for (const s of [-1, 1]) {
    // nostrils under the tip
    b.add(ell(0.0036, 0.0016, 0.003, 7, 4), BONE.head, SLOT.skin, 0x8a5448, s * 0.0062, HEAD_C[1] - 0.0342, HEAD_C[2] + faceZ(s * 0.0062, -0.034) + 0.0052, -0.35, 0, s * 0.3);
    ear(b, s);
    // eyes (see pplFace): centred 3.2 cm out and 1 cm up, 2.9 cm wide, 1.7 cm tall
    const cx = s * 0.0319;
    const arc = (t: number) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
    const thin = (t: number) => 0.35 + 0.65 * arc(t);
    b.add(ridgeGeo(`up${s}`, cx - 0.0142, cx + 0.0142, (t) => 0.0103 + 0.0062 * arc(t), (t) => 0.0025 * thin(t), (t) => 0.0027 * thin(t), 0.0001), BONE.head, SLOT.skin, 0xead4ca, 0, 0, 0, 0, 0, 0, 1, 1, 1, F);
    b.add(ridgeGeo(`lo${s}`, cx - 0.0132, cx + 0.0132, (t) => 0.0103 - 0.0076 * arc(t), (t) => 0.0012 * thin(t), (t) => 0.0016 * thin(t), 0), BONE.head, SLOT.skin, 0xf6e8e2, 0, 0, 0, 0, 0, 0, 1, 1, 1, F);
  }
  // lips: a bow in the upper, a fuller lower, both thinning away into the corners
  const mouth = -0.46 * HEAD_R[1];
  const w = 0.0232;
  const u = (t: number) => 2 * t - 1;
  const full = (t: number) => Math.pow(Math.max(0, 1 - u(t) ** 2), 0.6);
  b.add(ridgeGeo('lipU', -w, w, (t) => mouth + 0.0043 * full(t) - 0.0016 * Math.exp(-((u(t) / 0.16) ** 2)), (t) => 0.0006 + 0.0036 * full(t), (t) => 0.0006 + 0.0022 * full(t), -0.0006, 16), BONE.head, SLOT.skin, WHITE, 0, 0, 0, 0, 0, 0, 1, 1, 1, F);
  b.add(ridgeGeo('lipL', -w * 0.93, w * 0.93, (t) => mouth - 0.0062 * full(t), (t) => 0.0006 + 0.0048 * full(t), (t) => 0.0006 + 0.0028 * full(t), -0.0008, 16), BONE.head, SLOT.skin, WHITE, 0, 0, 0, 0, 0, 0, 1, 1, 1, F);
}
/** The neck of the close body: it narrows under the jaw and spreads into the shoulders. */
function neckGeo(): THREE.BufferGeometry {
  return ringTube('neckclose', [
    { y: 1.56, rx: 0.055, rz: 0.054, cz: 0.015 },
    { y: 1.525, rx: 0.0552, rz: 0.055, cz: 0.013 },
    { y: 1.495, rx: 0.057, rz: 0.056, cz: 0.008 },
    { y: 1.47, rx: 0.063, rz: 0.058, cz: 0.001 },
    { y: 1.452, rx: 0.072, rz: 0.058, cz: -0.006 },
    { y: 1.437, rx: 0.088, rz: 0.058, cz: -0.012 },
  ], 18, false, false);
}

/** A hair cap that follows the head, cut at a hairline (front high, low at the nape). */
function hairCap(lod: number, puff: number, line: number, from = 0, phi0 = 0, phiLen = Math.PI * 2, coarse = 0, fine = false): THREE.BufferGeometry {
  return prim(`cap${lod}${fine}|${puff}|${line}|${from}|${phi0}|${phiLen}|${coarse}`, () => {
    const g = new THREE.SphereGeometry(1, fine ? [52, 40, 32][coarse] : [[24, 11, 8], [20, 11, 8], [16, 11, 8]][coarse][lod], fine ? [20, 16, 13][coarse] : [[12, 5, 3], [10, 5, 3], [8, 5, 3]][coarse][lod], phi0, phiLen, Math.PI * from, Math.PI * (line - from));
    g.rotateX(-0.42);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i);
      const y = p.getY(i);
      let z = p.getZ(i);
      if (z < 0) z *= 1.1;
      if (Math.abs(x) > 0.75) x = Math.sign(x) * (0.75 + (Math.abs(x) - 0.75) * 0.8);
      // a lumpy surface and an uneven rim: hair is never a perfect dome
      let k = 1 + 0.03 * Math.sin(x * 9.3 + 1.7) * Math.sin(z * 8.1 - y * 4.7) + 0.02 * Math.sin(y * 11 + x * 3.7);
      if (fine) k += 0.014 * Math.sin(Math.atan2(x, z) * 19 + y * 6); // locks running down from the crown
      const full = y > 0 ? skullFull(y) : 1; // the hair follows the skull out
      p.setXYZ(i, x * HEAD_R[0] * puff * k * full, y * HEAD_R[1] * (puff * 0.5 + 0.5) * k, z * HEAD_R[2] * puff * k * (z < 0 ? full : 1));
    }
    if (fine) {
      // the rim in uneven points, drawn in to the skin, so the hair does not end in one ruled line
      const g0 = g.parameters as { widthSegments: number; heightSegments: number };
      const shape = (i: number): number => {
        const fx = p.getX(i) / (HEAD_R[0] * puff);
        const front = Math.min(1, Math.max(0, p.getZ(i) / (HEAD_R[2] * puff * 0.6)));
        return front * (0.009 * Math.exp(-(((Math.abs(fx) - 0.62) / 0.2) ** 2)) - 0.006 * Math.exp(-((fx / 0.3) ** 2)) + 0.008 * fx);
      };
      for (let j = 0; j <= g0.widthSegments; j++) {
        const i = g0.heightSegments * (g0.widthSegments + 1) + j;
        const up = i - (g0.widthSegments + 1);
        const tooth = (j % 2 ? 1 : -0.35) * (0.55 + 0.45 * Math.sin(j * 2.3));
        const rise = shape(i);
        p.setY(up, p.getY(up) + 0.45 * rise);
        p.setXYZ(i, p.getX(i) * 0.965, p.getY(i) + rise - 0.0042 * tooth, p.getZ(i) * 0.965);
      }
    }
    g.computeVertexNormals();
    g.translate(HEAD_C[0], HEAD_C[1] + 0.006, HEAD_C[2] - 0.006);
    return g;
  });
}

// ---------------------------------------------------------------- the part collector
export interface Part {
  g: THREE.BufferGeometry;
  bone: number;
  slot: number;
  /** fixed colour, or a tint multiplied into the slot colour */
  col: number;
  flag: number;
  /** crowd: the option bits that switch this part on (0 = always there) */
  opt: number;
  /** crowd: the carried prop that switches this part on (a PROP id, 0 = always there) */
  prop: number;
  m: THREE.Matrix4;
  /** a second bone this part's skin blends toward (with the geometry's `aW` weights), -1 = none: a limb that bends smoothly */
  bone2: number;
}
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

/** 'npc': a person built from a recipe; 'near': the crowd's body from a few steps to ~20 m; 'close': the crowd's body right beside the camera. */
export type Tier = 'npc' | 'near' | 'close';
export class Body {
  readonly parts: Part[] = [];
  /** NPC hair length and fullness (see Recipe) */
  hairK: [number, number] | null = null;
  opt = 0;
  prop = 0;
  constructor(
    readonly lod: number,
    readonly tier: Tier = 'npc',
  ) {}
  add(g: THREE.BufferGeometry, bone: number, slot: number, col: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, flag = 0): void {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    this.parts.push({ g, bone, slot, col, flag, opt: this.opt, prop: this.prop, m: _m.clone(), bone2: -1 });
  }
  /** A part in model-space coordinates (see ringTube) whose skin blends from `bone` to `bone2` by the geometry's `aW`. */
  addBlend(g: THREE.BufferGeometry, bone: number, bone2: number, slot: number, flag = 0): void {
    this.add(g, bone, slot, WHITE, 0, 0, 0, 0, 0, 0, 1, 1, 1, flag);
    this.parts[this.parts.length - 1].bone2 = bone2;
  }
  /** Run `fn` with every part it adds shown only on the people who carry prop `id` (crowd only). */
  withProp(id: number, fn: () => void): void {
    const was = this.prop;
    this.prop = id;
    fn();
    this.prop = was;
  }
  /** Shorthand for fixed-colour parts. */
  fixed(g: THREE.BufferGeometry, bone: number, col: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1): void {
    this.add(g, bone, SLOT.fixed, col, x, y, z, rx, ry, rz, sx, sy, sz);
  }
  /** Run `fn` with every part it adds switched on by any of the crowd options in `ids`. */
  option(ids: number | number[], fn: () => void): void {
    const was = this.opt;
    this.opt = (Array.isArray(ids) ? ids : [ids]).reduce((m, id) => m | bit(id), 0);
    fn();
    this.opt = was;
  }
}

const WHITE = 0xffffff;

// ---------------------------------------------------------------- the body recipe
const TORSO_M: Array<[number, number]> = [[0.182, 0.885], [0.177, 0.92], [0.17, 0.97], [0.165, 1.03], [0.163, 1.08], [0.169, 1.16], [0.18, 1.25], [0.188, 1.31], [0.19, 1.355], [0.194, 1.386], [0.182, 1.412], [0.152, 1.436], [0.105, 1.456], [0.06, 1.476], [0, 1.49]];
const TORSO_F: Array<[number, number]> = [[0.18, 0.885], [0.176, 0.92], [0.164, 0.98], [0.152, 1.035], [0.147, 1.09], [0.15, 1.16], [0.158, 1.24], [0.162, 1.3], [0.168, 1.34], [0.176, 1.375], [0.172, 1.402], [0.15, 1.428], [0.105, 1.45], [0.058, 1.47], [0, 1.482]];
// The pelvis stops at the crotch line (0.885), where the thigh tops meet: nothing of it shows below or in front of
// the thighs in any pose, and it stays inside the shirt hem (narrower and shallower than the hem), so trousers,
// shorts and skirts keep a clean, neutral shape.
const PELVIS_M: Array<[number, number]> = [[0, 0.885], [0.06, 0.888], [0.11, 0.9], [0.138, 0.93], [0.14, 0.97], [0.128, 1.02]];
const PELVIS_F: Array<[number, number]> = [[0, 0.885], [0.065, 0.888], [0.125, 0.9], [0.15, 0.93], [0.15, 0.97], [0.122, 1.02]];
const lowRes = (pts: Array<[number, number]>) => pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);

/**
 * Torso (with print flag) and pelvis: one gender's core. `belly` (0..1, NPC men of a heavier build) fills the torso itself out
 * round the belt (up to 3.5 cm of radius, a soft curve that carries on from the shirt), instead of sticking an egg on the front.
 */
/**
 * The torso as one shaped surface: a lathe profile (as before), a third as deep as wide, with the chest worked into the front
 * itself (a soft rise on a woman, a hint of one on a man) rather than two ellipsoids stuck on, which looked like clouds.
 */
function torsoGeo(key: string, pts: Array<[number, number]>, seg: number, female: boolean, shaped: boolean): THREE.BufferGeometry {
  return prim(`${key}|${seg}|${shaped}`, () => {
    let g: THREE.BufferGeometry = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg);
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    g = mergeVertices(g, 1e-5);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      let z = p.getZ(i) * 0.64;
      if (shaped && z > 0) {
        const bump = female
          ? 0.024 * Math.exp(-(((Math.abs(x) - 0.053) / 0.055) ** 2) - ((y - 1.25) / 0.058) ** 2)
          : 0.007 * Math.exp(-(((Math.abs(x) - 0.07) / 0.075) ** 2) - ((y - 1.3) / 0.06) ** 2);
        z += bump * sstep(0, 0.05, z);
      }
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  });
}
function core(b: Body, female: boolean, belly = 0, tuck = false, shirt = 0): void {
  const seg = Q(b, 16, 8, 6);
  const far = b.lod === 2;
  let t = female ? TORSO_F : TORSO_M;
  if (belly > 0) t = t.map(([r, y]) => [r + belly * 0.035 * Math.exp(-(((y - 1.06) / 0.1) ** 2)), y] as [number, number]);
  // room in the shirt (a relaxed fit), and the hips pulled in under a skirt (the hem stuck out of it): as the crowd shader does
  if (tuck || shirt !== 0) t = t.map(([r, y]) => [r * (1 + shirt * sstep(1.34, 1.1, y) * (0.3 + 0.7 * sstep(0.9, 1.05, y))) * (tuck ? 1 - 0.18 * sstep(1.08, 0.9, y) : 1), y] as [number, number]);
  const pv = female ? PELVIS_F : PELVIS_M;
  b.add(torsoGeo(`t${female}${far}${belly.toFixed(2)}|${tuck}|${shirt.toFixed(2)}`, far ? lowRes(t) : t, seg, female, !far), BONE.spine, SLOT.top, WHITE, 0, 0, 0, 0, 0, 0, 1, 1, 1, FLAG.print);
  b.add(lathe(`p${female}${far}`, far ? lowRes(pv) : pv, seg), BONE.hips, SLOT.bottom, WHITE, 0, 0, 0, 0, 0, 0, 1, 1, 0.62);
}

function neckAndHead(b: Body): void {
  if (b.tier === 'close') b.add(neckGeo(), BONE.head, SLOT.skin, WHITE, 0, 0, 0);
  else b.add(cyl(0.059, 0.068, 0.13, Q(b, 10, 6, 5), true), BONE.head, SLOT.skin, WHITE, 0, 1.51, 0.004);
  b.add(headGeo(b.lod, b.tier), BONE.head, SLOT.skin, WHITE, 0, 0, 0, 0, 0, 0, 1, 1, 1, FLAG.face);
  if (b.tier === 'close') closeFace(b);
  else if (b.tier === 'near') {
    // past a few steps the eyes and mouth are paint: a nose and ears are all that stand out
    b.add(ell(0.0135, 0.03, 0.017, 6, 5), BONE.head, SLOT.skin, WHITE, 0, HEAD_C[1] - 0.004, HEAD_C[2] + HEAD_R[2] * 0.66, -0.32);
    b.add(ell(0.0175, 0.0125, 0.0165, 6, 4), BONE.head, SLOT.skin, 0xf2e2dc, 0, HEAD_C[1] - 0.031, HEAD_C[2] + HEAD_R[2] * 0.76);
    for (const s of [-1, 1]) b.add(ell(0.0115, 0.035, 0.022, 6, 5), BONE.head, SLOT.skin, 0xf0dcd4, s * 0.0835, HEAD_C[1] - 0.01, HEAD_C[2] - 0.012, 0, s * 0.35, s * 0.05);
  } else if (b.lod === 0) {
    // nose: bridge, tip and two wings; ears
    b.add(ell(0.0135, 0.03, 0.017, 8, 6), BONE.head, SLOT.skin, WHITE, 0, HEAD_C[1] - 0.004, HEAD_C[2] + HEAD_R[2] * 0.66, -0.32);
    b.add(ell(0.0175, 0.0125, 0.0165, 8, 5), BONE.head, SLOT.skin, 0xf2e2dc, 0, HEAD_C[1] - 0.031, HEAD_C[2] + HEAD_R[2] * 0.76);
    for (const s of [-1, 1]) {
      b.add(ell(0.0095, 0.009, 0.012, 6, 4), BONE.head, SLOT.skin, 0xf0dcd4, s * 0.0155, HEAD_C[1] - 0.029, HEAD_C[2] + HEAD_R[2] * 0.67);
      // an ear with a rim, a darker hollow in it and a lobe
      b.add(ell(0.0115, 0.037, 0.022, 8, 6), BONE.head, SLOT.skin, 0xf0dcd4, s * 0.0835, HEAD_C[1] - 0.007, HEAD_C[2] - 0.012, 0, s * 0.35, s * 0.05);
      b.add(ell(0.005, 0.021, 0.012, 6, 4), BONE.head, SLOT.skin, 0xe8c6ba, s * 0.0868, HEAD_C[1] - 0.004, HEAD_C[2] - 0.004, 0, s * 0.35, s * 0.05);
      b.add(ell(0.0075, 0.012, 0.012, 6, 4), BONE.head, SLOT.skin, 0xf0dcd4, s * 0.0825, HEAD_C[1] - 0.036, HEAD_C[2] - 0.008, 0, s * 0.35, 0);
    }
    // lips: a fuller upper and lower lip that catch the light (painted like the rest of the face)
    b.add(ell(0.0225, 0.006, 0.0036, 10, 5), BONE.head, SLOT.skin, WHITE, 0, HEAD_C[1] - 0.46 * HEAD_R[1] + 0.0045, HEAD_C[2] + HEAD_R[2] * 0.795, 0, 0, 0, 1, 1, 1, FLAG.face);
    b.add(ell(0.02, 0.0068, 0.0042, 10, 5), BONE.head, SLOT.skin, WHITE, 0, HEAD_C[1] - 0.46 * HEAD_R[1] - 0.0058, HEAD_C[2] + HEAD_R[2] * 0.8, 0, 0, 0, 1, 1, 1, FLAG.face);
  } else if (b.lod === 1) b.add(ell(0.014, 0.03, 0.02, 5, 4), BONE.head, SLOT.skin, WHITE, 0, HEAD_C[1] - 0.02, HEAD_C[2] + HEAD_R[2] * 0.68, -0.32);
}

/** A head of curls as one surface: a dome with a curl at each of `n` places spread over it, drawn in to the skin where the face and neck begin. */
function curls([w, h, n]: [number, number, number]): THREE.BufferGeometry {
  return prim(`curls${w}|${n}`, () => {
    const g = new THREE.SphereGeometry(1, w, h);
    const p = g.attributes.position as THREE.BufferAttribute;
    const at = Array.from({ length: n }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996 + 0.35 * Math.sin(i * 5.1);
      return new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a));
    });
    const reach = 2.15 / Math.sqrt(n);
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      let d = 9;
      let k = 0;
      at.forEach((c, j) => { const e = c.distanceTo(v); if (e < d) [d, k] = [e, j]; });
      const curl = Math.sqrt(Math.max(0, 1 - (d / reach) ** 2)) * (0.8 + 0.3 * Math.sin(k * 2.7));
      // where the hair ends: high over the brow, down in front of the ears, low on the nape
      const line = 0.52 - 1.05 * sstep(0.55, -0.3, v.z) + 0.05 * Math.sin(k * 3.9);
      const on = sstep(line - 0.1, line + 0.12, v.y);
      const s = (0.86 + 0.2 * curl) * on + 0.6 * (1 - on);
      p.setXYZ(i, v.x * HEAD_R[0] * 1.36 * s, 0.012 + v.y * HEAD_R[1] * 1.2 * s, -0.01 + v.z * HEAD_R[2] * 1.26 * s);
    }
    g.computeVertexNormals();
    g.translate(HEAD_C[0], HEAD_C[1], HEAD_C[2]);
    return g;
  });
}
/** A fringe of flat locks swept to one side, each its own length: [across at the root, across at the tip, how far down, in front of the brow]. */
function fringe(close: boolean): THREE.BufferGeometry {
  return prim(`fringe${close}`, () => {
    const n = close ? 11 : 6;
    const locks: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * 2 - 1;
      const x0 = t * 0.052 - 0.006;
      const x1 = x0 + 0.014 + 0.004 * Math.sin(i * 2.9);
      const end = 0.05 + 0.007 * Math.sin(i * 1.7 + 0.6) + 0.009 * t * t - 0.004 * (i % 2);
      const root = Math.min(0.1, HEAD_R[1] * Math.sqrt(Math.max(0.05, 0.84 - (x0 / HEAD_R[0]) ** 2)));
      const rows: Array<Array<[number, number, number]>> = [];
      const wide = (close ? 0.0105 : 0.017) * (1 + 0.15 * Math.sin(i * 4.3));
      for (let r = 0; r <= 5; r++) {
        const u = r / 5;
        const y = root + (end - root) * u;
        const cx = x0 + (x1 - x0) * u * u;
        const half = wide * (u < 0.7 ? 1 : 1 - 0.8 * ((u - 0.7) / 0.3));
        rows.push([-1, 0, 1].map((k): [number, number, number] => {
          const x = cx + k * half;
          const skull = headPoint(Math.max(-0.95, Math.min(0.95, x / HEAD_R[0])), y / HEAD_R[1], Math.sqrt(Math.max(0, 1 - (x / HEAD_R[0]) ** 2 - (y / HEAD_R[1]) ** 2)))[2];
          return [HEAD_C[0] + x, HEAD_C[1] + y, HEAD_C[2] + skull + 0.0065 * Math.sin(Math.PI * Math.min(1, 0.35 + u * 0.55)) + (k ? 0 : 0.0032) + 0.0018 * (i % 2)];
        }));
      }
      locks.push(sheet(rows, [2, 1, [0, 0, 1]]));
    }
    return mergeGeometries(locks)!;
  });
}
const capOf = (style: HairStyle) => (style === 'buzz' ? [1.035, 0.5] : [1.085, 0.56]);
/** The cap of hair most styles share. */
function hairBase(b: Body, style: HairStyle): void {
  if (style === 'bald') {
    // bald on top, with a band of hair round the sides and back
    if (b.lod < 2) b.add(hairCap(b.lod, 1.06, 0.64, 0.44, Math.PI / 2 + 1.15, Math.PI * 2 - 2.3, b.opt ? 1 : 0, b.tier === 'close'), BONE.head, SLOT.hair, WHITE, 0, 0, 0);
    return;
  }
  if (style === 'curly') {
    if (b.tier !== 'npc') {
      b.add(curls(b.tier === 'close' ? [52, 36, 84] : [28, 18, 44]), BONE.head, SLOT.hair, WHITE, 0, 0, 0);
      return;
    }
    // a core and a ring of curls round it (a smooth ball looked like a helmet)
    const k = b.lod === 2 ? 1 : 0.94;
    b.add(prim(`ico${b.lod}`, () => new THREE.IcosahedronGeometry(1, Q(b, b.opt ? 1 : 2, 1, 0))), BONE.head, SLOT.hair, WHITE, 0, HEAD_C[1] + 0.035, HEAD_C[2] - 0.026, 0, 0, 0, HEAD_R[0] * 1.32 * k, HEAD_R[1] * 0.98 * k, HEAD_R[2] * 1.28 * (b.lod === 2 ? 1 : 0.88));
    const n = Q(b, 24, 7, 0);
    for (let i = 0; i < n; i++) {
      const ny = 0.96 - 1.3 * ((i + 0.5) / n);
      const rh = Math.sqrt(1 - ny * ny);
      const az = i * 2.39996;
      const px = rh * Math.sin(az);
      const pz = rh * Math.cos(az);
      if (pz > 0.1 && ny < 0.74) continue; // the face stays clear
      const r = (b.lod === 0 ? 0.027 : 0.038) + 0.008 * Math.abs(Math.sin(i * 2.7));
      b.add(ell(r, r * 0.95, r, Q(b, 6, 5, 4), Q(b, 4, 4, 3)), BONE.head, SLOT.hair, WHITE, px * HEAD_R[0] * 1.27, HEAD_C[1] + 0.035 + ny * HEAD_R[1] * 1.05, HEAD_C[2] - 0.022 + pz * HEAD_R[2] * 1.3);
    }
    return;
  }
  const [puff, line] = capOf(style);
  b.add(hairCap(b.lod, puff, line, 0, 0, Math.PI * 2, b.opt ? (style === 'buzz' ? 2 : 1) : 0, b.tier === 'close'), BONE.head, SLOT.hair, WHITE, 0, 0, 0);
}
/** What a style adds on top of the cap: a fringe, locks of long hair, a ponytail, a bun. */
function hairStyle(b: Body, style: HairStyle): void {
  const near = b.lod === 0;
  const lk = b.tier === 'close' ? 9 : b.opt ? 5 : 7; // sides of a lock: the crowd's are thin and flattened
  const H = SLOT.hair;
  const [cx, cy, cz] = HEAD_C;
  if (style === 'side') {
    b.add(ell(0.078, 0.03, 0.056, Q(b, 10, 5, 4), Q(b, 6, 3, 3)), BONE.head, H, WHITE, 0.02, cy + 0.097, cz + 0.06, -0.5, 0, -0.25);
    if (near) for (const s of [-1, 1]) b.add(lockG(0.014, 0.075, 6), BONE.head, H, WHITE, s * 0.087, cy + 0.03, cz - 0.01, 0, 0, s * 0.04, 1, 1, 0.5); // sideburns
  } else if (style === 'short' && near) {
    // a fringe of five short locks and a tapered nape
    if (b.tier !== 'npc') b.add(fringe(b.tier === 'close'), BONE.head, H, WHITE, 0, 0, 0);
    else for (let i = 0; i < 5; i++) {
      const t = (i - 2) / 2;
      b.add(lockG(0.017, 0.046 - 0.006 * Math.abs(t), b.opt ? 5 : 6), BONE.head, H, WHITE, t * 0.052, cy + 0.088 - 0.006 * t * t, cz + 0.083 - 0.01 * t * t, -0.5 - 0.1 * t, 0, -t * 0.22, 1, 1, 0.55);
    }
    b.add(ell(0.07, 0.028, 0.024, 10, 5), BONE.head, H, WHITE, 0, cy - 0.07, cz - 0.075);
    for (const s of [-1, 1]) b.add(lockG(0.013, 0.06, b.opt ? 5 : 6), BONE.head, H, WHITE, s * 0.088, cy + 0.03, cz - 0.008, 0, 0, s * 0.03, 1, 1, 0.5);
  } else if (style === 'long') {
    if (near) {
      // strands that leave the skull, fall behind the shoulders and end at their own lengths, and two thinner ones each side of the face
      b.add(ell(HEAD_R[0] * 1.02, 0.1, 0.046, 10, 6), BONE.head, H, 0xcfcfcf, cx, cy - 0.022, cz - 0.068);
      LONG_ENDS.forEach((end, i) => {
        const t = (i - 4) / 4;
        const off = 0.006 * (i % 2);
        const back = (z: number, round: number) => z - off + round * t * t;
        b.add(strand(`longback${i}|${lk}`, [[0.058, t * 0.06, back(-0.079, 0.03), 0.019, 0.009], [-0.04, t * 0.082, back(-0.097, 0.04), 0.028, 0.012],
          [-0.14, t * 0.084, back(-0.092, 0.03), 0.029, 0.011], [-0.215, t * 0.096, back(-0.112, 0.022), 0.025, 0.008], [end, t * 0.102 + 0.006 * Math.sin(i * 2.1), back(-0.114, 0.02), 0.013, 0.004]], lk), BONE.head, H, i % 3 === 1 ? 0xe4e4e4 : WHITE, 0, 0, 0);
      });
      for (const s of [-1, 1]) {
        b.add(strand(`longside${s}|${lk}`, [[0.052, s * 0.078, -0.03, 0.008, 0.026], [-0.03, s * 0.091, -0.04, 0.012, 0.042], [-0.12, s * 0.086, -0.042, 0.012, 0.042], [-0.19, s * 0.098, -0.048, 0.01, 0.034], [s < 0 ? -0.255 : -0.236, s * 0.104, -0.046, 0.005, 0.018]], lk), BONE.head, H, WHITE, 0, 0, 0);
        b.add(strand(`longface${s}|${lk}`, [[0.05, s * 0.078, 0.004, 0.007, 0.016], [-0.025, s * 0.089, -0.004, 0.009, 0.022], [-0.095, s * 0.082, -0.002, 0.009, 0.021], [s < 0 ? -0.155 : -0.175, s * 0.09, 0.006, 0.005, 0.01]], lk), BONE.head, H, 0xe2e2e2, 0, 0, 0);
      }
    } else {
      b.add(ell(HEAD_R[0] * 1.12, 0.15, 0.06, Q(b, 14, 8, 5), Q(b, 8, 5, 3)), BONE.head, H, WHITE, cx, cy - 0.05, cz - 0.06);
      if (b.lod < 2) for (const s of [-1, 1]) b.add(ell(0.022, 0.1, 0.05, 6, 4), BONE.head, H, WHITE, s * 0.08, cy - 0.06, cz - 0.01, 0, 0, s * 0.08);
    }
  } else if (style === 'pony') {
    // a high tail: out from the band, then falling in a fan
    b.add(lockG(0.04, 0.085, Q(b, b.opt ? 6 : 8, 5, 4)), BONE.head, H, WHITE, 0, cy + 0.065, cz - 0.1, 1.2, 0, 0, 1, 1, 0.85);
    b.add(lockG(0.046, 0.24, Q(b, b.opt ? 6 : 8, 5, 4)), BONE.head, H, WHITE, 0, cy + 0.05, cz - 0.165, 0.12, 0, 0, 1, 1, 0.8);
    if (near) for (const s of [-1, 1]) b.add(lockG(0.03, 0.21, lk), BONE.head, H, WHITE, s * 0.026, cy + 0.052, cz - 0.165, 0.18, 0, s * 0.16, 1, 1, 0.75);
    if (near) b.fixed(torus(0.03, 0.008, Math.PI * 2, 4, 10), BONE.head, 0xe84a7a, 0, cy + 0.058, cz - 0.128, 1.2);
  } else if (style === 'bun') {
    b.add(ell(0.054, 0.047, 0.054, Q(b, 10, 6, 5), Q(b, 7, 4, 3)), BONE.head, H, WHITE, 0, cy + 0.106, cz - 0.07);
    if (near) b.fixed(torus(0.044, 0.006, Math.PI * 2, 4, 12), BONE.head, 0xe84a7a, 0, cy + 0.088, cz - 0.072, Math.PI / 2);
  }
}
function hair(b: Body, style: HairStyle): void {
  hairBase(b, style);
  hairStyle(b, style);
}

function hat(b: Body, kind: Hat, slot: number, col: number): void {
  const [, cy, cz] = HEAD_C;
  if (kind === 'cap') {
    b.add(ell(HEAD_R[0] * 1.14, HEAD_R[1] * 0.9, HEAD_R[2] * 1.14, Q(b, 16, 8, 6), Q(b, 6, 3, 2), Math.PI * 0.5), BONE.head, slot, col, 0, cy + 0.03, cz - 0.004, -0.12);
    b.add(ell(0.075, 0.008, 0.075, Q(b, 12, 6, 5), Q(b, 3, 3, 2)), BONE.head, slot, col === WHITE ? 0xd8d8d8 : col, 0, cy + 0.04, cz + 0.1, 0.16, 0, 0, 1, 1, 1);
    if (b.lod === 0) b.add(ell(0.012, 0.006, 0.012, 6, 3), BONE.head, slot, col, 0, cy + 0.133, cz - 0.01);
  } else if (kind === 'wide') {
    b.add(cyl(0.2, 0.2, 0.014, Q(b, 20, 10, 7)), BONE.head, slot, col, 0, cy + 0.075, cz, -0.06, 0, 0, 1, 1, 0.86);
    b.add(cyl(0.078, 0.095, 0.11, Q(b, 14, 7, 6)), BONE.head, slot, col, 0, cy + 0.13, cz - 0.005, -0.06, 0, 0, 1, 1, 1.15);
    if (b.lod < 2) b.fixed(cyl(0.097, 0.097, 0.022, Q(b, 14, 7, 6), true), BONE.head, 0x4a2a16, 0, cy + 0.09, cz - 0.003, -0.06, 0, 0, 1, 1, 1.15);
  }
}

// ---------------------------------------------------------------- smooth limbs
/** One ring of a tube: a circle or an ellipse (rx across, rz front to back) at (cx, y, cz), model space. */
interface Ring {
  y: number;
  rx: number;
  rz?: number;
  cx?: number;
  cz?: number;
}
const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** How far a joint's bend reaches up and down the limb (m): across this zone the two bones share the skin. */
const BLEND = 0.065;
/** The weight of the bone below the joint at height y: 0 well above it, 0.5 at the joint, 1 well below. */
const belowJoint = (yJ: number) => (y: number) => sstep(yJ + BLEND, yJ - BLEND, y);

/**
 * A smooth tube through rings, top to bottom (model-space coordinates, so it is added with no placement), round or open at
 * the ends. `w` gives each ring a weight toward a second bone (the `aW` attribute): a limb made of two such tubes that meet
 * at the joint with weights 0.5 / 0.5 and share the skin across `BLEND` bends smoothly at the elbow or knee, with no ball
 * stuck on the joint (that ball, with a seam of another colour round it, is what made them look like wooden mannequins).
 */
function ringTube(key: string, rings: Ring[], seg: number, capTop: boolean, capBot: boolean, w?: (y: number) => number, capH = 1, joint?: 'top' | 'bottom'): THREE.BufferGeometry {
  return prim(key, () => {
    const rmax = (r: Ring) => Math.max(r.rx, r.rz ?? r.rx);
    const cap = (r: Ring, dir: number, list: Array<[number, number]>): Ring[] =>
      list.map(([d, k]) => ({ y: r.y + dir * rmax(r) * capH * d, rx: Math.max(r.rx * k, 1e-4), rz: Math.max((r.rz ?? r.rx) * k, 1e-4), cx: r.cx, cz: r.cz }));
    const rs: Ring[] = [
      ...(capTop ? cap(rings[0], 1, [[0.92, 0], [0.7, 0.45], [0.35, 0.85]]) : []),
      ...rings,
      ...(capBot ? cap(rings[rings.length - 1], -1, [[0.35, 0.85], [0.7, 0.45], [0.92, 0]]) : []),
    ];
    const cols = seg + 1;
    const pos = new Float32Array(rs.length * cols * 3);
    const aw = new Float32Array(rs.length * cols);
    rs.forEach((r, i) => {
      for (let j = 0; j < cols; j++) {
        const th = (j / seg) * Math.PI * 2;
        pos.set([(r.cx ?? 0) + r.rx * Math.sin(th), r.y, (r.cz ?? 0) + (r.rz ?? r.rx) * Math.cos(th)], (i * cols + j) * 3);
        aw[i * cols + j] = w ? w(r.y) : 0;
      }
    });
    const idx: number[] = [];
    for (let i = 0; i < rs.length - 1; i++) {
      for (let j = 0; j < seg; j++) {
        const a = i * cols + j;
        const b2 = (i + 1) * cols + j;
        idx.push(a, b2, b2 + 1, a, b2 + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const nrm = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < rs.length; i++) {
      // the seam: one normal for the two vertices that share a place
      const a = i * cols;
      const z = a + seg;
      _p.set(nrm.getX(a) + nrm.getX(z), nrm.getY(a) + nrm.getY(z), nrm.getZ(a) + nrm.getZ(z)).normalize();
      nrm.setXYZ(a, _p.x, _p.y, _p.z);
      nrm.setXYZ(z, _p.x, _p.y, _p.z);
    }
    if (joint) {
      // the ring that meets the next tube: a plain outward normal (the average of the two slopes), the same on both sides
      const i = joint === 'top' ? (capTop ? 3 : 0) : rs.length - 1 - (capBot ? 3 : 0);
      for (let j = 0; j < cols; j++) {
        const th = (j / seg) * Math.PI * 2;
        _p.set(Math.sin(th) / rs[i].rx, 0, Math.cos(th) / (rs[i].rz ?? rs[i].rx)).normalize();
        nrm.setXYZ(i * cols + j, _p.x, _p.y, _p.z);
      }
    }
    g.setAttribute('aW', new THREE.BufferAttribute(aw, 1));
    return g;
  });
}
/** Rings for a limb from a list of [y, radius], the centre moving in a straight line from `from` to `to` (x, y, z) as y goes down. */
function limbRings(list: Array<[number, number]>, from: [number, number, number], to: [number, number, number], k = 1): Ring[] {
  return list.map(([y, r]) => {
    const t = from[1] === to[1] ? 0 : Math.min(1, Math.max(0, (from[1] - y) / (from[1] - to[1])));
    return { y, rx: r * k, cx: from[0] + (to[0] - from[0]) * t, cz: from[2] + (to[2] - from[2]) * t };
  });
}

/**
 * A shoe's upper (near people only), lofted from the toe (+z) back to the heel: each section [z, height, half width] is a
 * flattened half-ellipse standing on the sole, so the shoe is low and rounded at the toe, rises over the instep to the ankle
 * and drops again behind it, where the heel counter closes. Open underneath (the sole covers it).
 */
function shoeLoft(key: string, secs: Array<[number, number, number]>, seg: number): THREE.BufferGeometry {
  return prim(key, () => {
    const cols = seg + 1;
    const n = secs.length;
    const pos = new Float32Array((n * cols + 2) * 3);
    secs.forEach(([z, h, w], i) => {
      for (let j = 0; j < cols; j++) {
        const th = (j / seg) * Math.PI;
        pos.set([w * Math.cos(th), h * Math.pow(Math.max(Math.sin(th), 0), 0.78), z], (i * cols + j) * 3);
      }
    });
    // an end cap at the toe and at the heel: a point in the middle of the first and last section
    const cT = n * cols;
    const cH = cT + 1;
    pos.set([0, secs[0][1] * 0.4, secs[0][0] + 0.004], cT * 3);
    pos.set([0, secs[n - 1][1] * 0.4, secs[n - 1][0] - 0.004], cH * 3);
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
      const a = i * cols + j;
      const c = (i + 1) * cols + j;
      idx.push(a, a + 1, c, a + 1, c + 1, c);
    }
    for (let j = 0; j < seg; j++) {
      idx.push(cT, j + 1, j);
      const o = (n - 1) * cols;
      idx.push(cH, o + j, o + j + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // the winding above should face outward; if the top of the ball section points down, flip it
    const probe = Math.floor(n * 0.4) * cols + Math.floor(seg / 2);
    if ((g.attributes.normal as THREE.BufferAttribute).getY(probe) < 0) {
      for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
      g.setIndex(idx);
      g.computeVertexNormals();
    }
    return g;
  });
}
const SHOE_SECS: Array<[number, number, number]> = [
  [0.134, 0.016, 0.014], [0.128, 0.029, 0.029], [0.117, 0.037, 0.04], [0.096, 0.041, 0.046], [0.07, 0.044, 0.047], [0.04, 0.05, 0.045],
  [0.008, 0.062, 0.04], [-0.025, 0.078, 0.038], [-0.055, 0.086, 0.04], [-0.085, 0.062, 0.037], [-0.102, 0.035, 0.032], [-0.11, 0.012, 0.022],
];

/** The top of the sneaker's upper over the sole's own frame, by distance toward the toe. */
function shoeTop(z: number): number {
  const i = Math.max(1, SHOE_SECS.findIndex((s) => s[0] <= z));
  const [z0, h0] = SHOE_SECS[i - 1];
  const [z1, h1] = SHOE_SECS[i];
  return h0 + ((h1 - h0) * (z0 - z)) / (z0 - z1);
}
/** The close-up sneaker: the same shape drawn finer, a padded collar, a toe seam and four laces. */
function closeShoe(b: Body, shin: number, kx: number, kz: number, fz: number): void {
  const fine = SHOE_SECS.flatMap((s, i): Array<[number, number, number]> => {
    const n = SHOE_SECS[i + 1];
    return n ? [s, [(s[0] + n[0]) / 2, (s[1] + n[1]) / 2, (s[2] + n[2]) / 2]] : [s];
  });
  b.add(shoeLoft('shoeC', fine, 18), shin, SLOT.shoe, WHITE, kx, 0.012, fz);
  b.add(torus(0.0365, 0.0062, Math.PI * 2, 6, 20), shin, SLOT.shoe, WHITE, kx, 0.089, kz, Math.PI / 2, 0, 0, 1.06, 1.05, 1);
  b.add(torus(0.0395, 0.0022, Math.PI, 4, 16), shin, SLOT.shoe, 0xb4b4b4, kx, 0.0135, fz + 0.082, -0.22, 0, 0, 1.07, 1.14, 1);
  // laces: hidden on flip-flop wearers, whose shoe is a bare foot (FLAG.lace, see pplPose)
  for (const [k, z] of [0.058, 0.041, 0.024, 0.007].entries()) {
    const slope = Math.atan((shoeTop(z - 0.008) - shoeTop(z + 0.008)) / 0.016);
    for (const tilt of [-1, 1]) b.add(box(0.036, 0.0028, 0.0046), shin, SLOT.fixed, k % 2 ? 0xd6d6d0 : 0xc4c4be, kx, 0.0128 + shoeTop(z), fz + z, slope, tilt * 0.24, 0, 1, 1, 1, FLAG.lace);
  }
}

/**
 * One leg: a thigh and a shin of one smooth tube each, meeting at the knee (the two bend together there), then the foot.
 * `wear` 'crowd' paints it with the crowd's leg slot, which the shader turns into trousers, shorts or bare legs per person.
 */
function leg(b: Body, side: number, wear: LegWear | 'crowd', shoe: Shoe = 'sneaker', fit?: Fit): void {
  const near = b.lod === 0;
  const seg = Q(b, 10, 6, 4);
  const thigh = side > 0 ? BONE.legL : BONE.legR;
  const shin = side > 0 ? BONE.shinL : BONE.shinR;
  const [hx, hy, hz] = JOINT[thigh];
  const [kx, ky, kz] = JOINT[shin];
  const crowd = wear === 'crowd';
  const thighSlot = crowd ? SLOT.leg : wear === 'pants' ? SLOT.bottom : SLOT.skin;
  const shinSlot = crowd ? SLOT.leg : wear === 'pants' ? SLOT.bottom : SLOT.skin;
  const loose = wear === 'pants' ? 1 + (fit ? fit.leg : 0.06) : 1;
  if (b.lod === 2) {
    b.add(limb(0.084 * loose, 0.07 * loose, 0.057 * loose, hy - ky, 0.5, seg), thigh, thighSlot, WHITE, hx, hy, hz, 0, 0, side * -0.01);
    b.add(limb(0.056 * loose, 0.06 * loose, 0.037 * loose, ky - 0.1, 0.3, seg), shin, shinSlot, WHITE, kx, ky, kz, 0, 0, 0);
  } else {
    const rn = near ? 1 : 0;
    const tList: Array<[number, number]> = near
      ? [[hy - 0.01, 0.074], [0.8, 0.077], [0.695, 0.07], [0.62, 0.0635], [0.56, 0.059], [0.525, 0.0565], [ky, 0.055]]
      : [[hy - 0.01, 0.074], [0.695, 0.07], [0.56, 0.059], [ky, 0.055]];
    const sList: Array<[number, number]> = near
      ? [[ky, 0.055], [0.455, 0.0585], [0.42, 0.0595], [0.373, 0.06], [0.3, 0.054], [0.2, 0.045], [0.13, 0.039], [0.1, 0.037]]
      : [[ky, 0.055], [0.42, 0.0595], [0.3, 0.054], [0.1, 0.037]];
    const tRings = limbRings(tList, [hx, hy, hz], [kx, ky, kz], loose);
    const sRings = limbRings(sList, [kx, ky, kz], [kx, ky, kz], loose);
    const k = `${side}|${loose}|${rn}`;
    b.addBlend(ringTube(`thigh${k}`, tRings, seg + 2, true, false, belowJoint(ky), 0.5, 'bottom'), thigh, shin, thighSlot, 0);
    b.addBlend(ringTube(`shin${k}`, sRings, seg + 2, false, true, (y) => 1 - belowJoint(ky)(y), 1, 'top'), shin, thigh, shinSlot, 0);
    if (wear === 'shorts') {
      // shorts over the thigh: a hem a hand above the knee, a touch wider than the leg so no skin shows through
      const hem = fit ? fit.hem : ky + 0.1;
      const wide = 1 + (fit ? fit.leg : 0);
      const rows: Array<[number, number]> = [[hy - 0.01, 0.079], [0.8, 0.082], [0.695, 0.075], [0.62, 0.0685], [0.56, 0.0675], [0.49, 0.0665], [0.43, 0.0655]];
      const sh = limbRings([...rows.filter(([y]) => y > hem + 0.01), [hem, hem > 0.56 ? 0.0685 : 0.0675]].map(([y, r]) => [y, r * wide] as [number, number]), [hx, hy, hz], [kx, ky, kz]);
      b.add(ringTube(`shorts${k}|${hem.toFixed(2)}|${wide.toFixed(2)}`, sh, seg + 2, true, false), thigh, SLOT.bottom, WHITE, 0, 0, 0);
    }
  }
  if (wear === 'pants' && near) b.add(cyl(0.05, 0.052, 0.05, seg, true), shin, SLOT.bottom, 0xe0e0e0, kx, 0.14, kz - 0.004);
  // the foot
  const fz = kz + 0.045;
  if (b.lod === 2) {
    b.add(box(0.09, 0.07, 0.25), shin, SLOT.shoe, WHITE, kx, 0.035, fz);
    return;
  }
  if (shoe === 'heel') {
    b.add(ell(0.036, 0.03, 0.105, seg, Q(b, 6, 3, 3), Math.PI / 2), shin, SLOT.shoe, WHITE, kx, 0.06, fz, -0.25);
    b.add(box(0.022, 0.07, 0.022), shin, SLOT.shoe, WHITE, kx, 0.035, fz - 0.075);
    return;
  }
  const big = shoe === 'boot' ? 1.08 : 1;
  if (b.tier === 'close') closeShoe(b, shin, kx, kz, fz);
  else if (b.lod === 0) {
    // a shaped shoe: toe box, instep rising to the ankle, a heel counter, a padded collar and a tongue (the same shape is the
    // flip-flop wearer's bare foot, which the crowd shader paints in skin)
    b.add(shoeLoft('shoeA', SHOE_SECS, 8), shin, SLOT.shoe, WHITE, kx, 0.012, fz, 0, 0, 0, big, big, 1);
    if (b.tier !== 'near') b.add(torus(0.0365, 0.006, Math.PI * 2, 3, 10), shin, SLOT.shoe, WHITE, kx, 0.089 * big, kz, Math.PI / 2, 0, 0, 1.06, 1.05, 1);
  } else b.add(ell(0.047 * big, 0.05 * big, 0.13, seg, Q(b, 7, 4, 3), Math.PI / 2), shin, SLOT.shoe, WHITE, kx, 0.034, fz, 0, 0, 0);
  if (shoe === 'boot') b.add(cyl(0.05, 0.052, 0.16, seg), shin, SLOT.shoe, WHITE, kx, 0.1, kz - 0.005);
  if (shoe === 'sandal') b.fixed(box(0.09, 0.018, 0.26), shin, 0x3a2a1e, kx, 0.009, fz);
  else b.add(prim(`sole${b.lod}`, () => new THREE.CylinderGeometry(1, 1, 1, Q(b, 14, 7, 5))), shin, SLOT.fixed, shoe === 'boot' ? 0x2a1a10 : 0xeeeeea, kx, 0.008, b.lod === 0 ? fz + 0.011 : fz, 0, 0, 0, 0.05 * big, 0.016, b.lod === 0 ? 0.124 : 0.135, wear === 'crowd' ? FLAG.sole : 0);
}

/**
 * One arm: an upper arm and a forearm of one smooth tube each, meeting at the elbow, a shoulder that is the round top of the
 * upper arm (it was a big separate ball, which read as a puffed sleeve), and a hand. 'crowd': sleeves by shader.
 */
function arm(b: Body, side: number, wear: ArmWear | 'crowd', fit?: Fit): void {
  const near = b.lod === 0;
  const seg = Q(b, 10, 6, 4);
  const up = side > 0 ? BONE.armL : BONE.armR;
  const fore = side > 0 ? BONE.foreL : BONE.foreR;
  const [sx, sy, sz] = JOINT[up];
  const [ex, ey, ez] = JOINT[fore];
  const crowd = wear === 'crowd';
  const upSlot = crowd ? SLOT.sleeve : wear === 'bare' || wear === 'short' ? SLOT.skin : SLOT.top;
  const foreSlot = crowd ? SLOT.sleeve : wear === 'long' ? SLOT.top : SLOT.skin;
  const upFlag = upSlot === SLOT.skin ? 0 : FLAG.print;
  const foreFlag = foreSlot === SLOT.skin ? 0 : FLAG.print;
  const loose = wear === 'long' ? 1.1 : 1;
  const hx = ex + side * 0.006;
  if (b.lod === 2) {
    b.add(limb(0.05, 0.048, 0.042, sy - ey, 0.4, seg), up, upSlot, WHITE, sx, sy - 0.01, sz, 0, 0, side * 0.05, 1, 1, 1, upFlag);
    b.add(limb(0.041, 0.039, 0.029, 0.235, 0.3, seg), fore, foreSlot, WHITE, ex, ey, ez, 0, 0, 0, 1, 1, 1, foreFlag);
    b.add(box(0.035, 0.11, 0.07), fore, SLOT.skin, WHITE, hx, ey - 0.305, ez + 0.006);
    return;
  }
  const uList: Array<[number, number]> = near
    ? [[sy - 0.015, 0.05], [1.355, 0.0525], [1.29, 0.0485], [1.2, 0.0425], [1.16, 0.0405], [ey, 0.039]]
    : [[sy - 0.015, 0.05], [1.29, 0.0485], [1.16, 0.0405], [ey, 0.039]];
  const fList: Array<[number, number]> = near
    ? [[ey, 0.039], [1.075, 0.04], [1.045, 0.039], [0.98, 0.034], [0.93, 0.03], [ey - 0.235, 0.0275]]
    : [[ey, 0.039], [1.045, 0.039], [ey - 0.235, 0.0275]];
  const k = `${side}|${wear === 'long' ? 1 : 0}|${near ? 1 : 0}`;
  const uRings = limbRings(uList, [sx, sy, sz], [ex, ey, ez], wear === 'long' ? 1.08 : 1);
  const top0 = uRings[0]!;
  const tuck = wear === 'short' ? 0.012 : 0; // under a short sleeve the arm's round top sits lower, and the sleeve's with it
  uRings.unshift({ ...top0, y: sy + 0.016 - tuck, rx: top0.rx * 0.68, cx: (top0.cx ?? 0) - side * 0.016 }, { ...top0, y: sy + 0.004 - tuck, rx: top0.rx * 0.9, cx: (top0.cx ?? 0) - side * 0.007 });
  const fRings = limbRings(fList, [ex, ey, ez], [ex, ey, ez], loose);
  b.addBlend(ringTube(`uarm${k}|${tuck}`, uRings, seg + 2, true, false, belowJoint(ey), 0.45, 'bottom'), up, fore, upSlot, upFlag);
  b.addBlend(ringTube(`farm${k}`, fRings, seg + 2, false, true, (y) => 1 - belowJoint(ey)(y), 1, 'top'), fore, up, foreSlot, foreFlag);
  if (wear === 'short') {
    // a short sleeve over the upper arm: it takes the round of the shoulder, hangs to a hem a hand above the elbow
    const hemS = fit ? fit.sleeve : 1.25;
    const roomS = 1 + (fit ? Math.max(fit.shirt, 0) * 0.6 : 0);
    const rowsS: Array<[number, number]> = [[sy - 0.015, 0.057]];
    if (hemS < 1.34) rowsS.push([1.355, 0.0585]);
    if (hemS < 1.28) rowsS.push([1.29, 0.0565 * (1 + (roomS - 1) * 0.5)]);
    rowsS.push([hemS, 0.056 * roomS]);
    const sl = limbRings(rowsS, [sx, sy, sz], [ex, ey, ez]);
    // the same round top as the arm under it, a little larger: without it a dome of bare shoulder stands out above the sleeve
    const head = sl[0]!;
    sl.unshift({ ...head, y: sy + 0.022 - tuck, rx: head.rx * 0.68, cx: (head.cx ?? 0) - side * 0.016 }, { ...head, y: sy + 0.008 - tuck, rx: head.rx * 0.9, cx: (head.cx ?? 0) - side * 0.007 });
    b.add(ringTube(`sleeve${k}|${hemS.toFixed(2)}|${roomS.toFixed(2)}`, sl, seg + 2, true, false, undefined, 0.45), up, SLOT.top, WHITE, 0, 0, 0, 0, 0, 0, 1, 1, 1, FLAG.print);
  }
  if (wear === 'long' && near) b.add(cyl(0.034, 0.033, 0.035, seg, true), fore, SLOT.top, 0xdadada, ex, ey - 0.225, ez);
  // the hand: a palm that ends at the knuckles, four fingers (each its own tapered tube, a little apart, curled a little
  // forward, the middle one longest and the little finger shortest) and a thumb of two joints on the front
  if (b.tier === 'close') closeHand(b, side, fore, hx, ez);
  else if (b.tier === 'near') {
    b.add(ringTube(`mitt${side}`, [
      { y: 0.88, rx: 0.026, rz: 0.021, cx: hx, cz: ez },
      { y: 0.82, rx: 0.034, rz: 0.018, cx: hx, cz: ez + 0.004 },
      { y: 0.768, rx: 0.031, rz: 0.014, cx: hx, cz: ez + 0.012 },
      { y: 0.715, rx: 0.022, rz: 0.008, cx: hx, cz: ez + 0.022 },
    ], 8, false, true, undefined, 0.6), fore, SLOT.skin, WHITE, 0, 0, 0);
    b.add(ell(0.01, 0.032, 0.01, 5, 4), fore, SLOT.skin, WHITE, hx - side * 0.033, 0.812, ez + 0.022, -0.5, 0, 0);
  } else if (near) {
    const hand: Ring[] = [
      { y: 0.88, rx: 0.026, rz: 0.021, cx: hx, cz: ez },
      { y: 0.855, rx: 0.03, rz: 0.0205, cx: hx, cz: ez },
      { y: 0.82, rx: 0.0345, rz: 0.0195, cx: hx, cz: ez + 0.004 },
      { y: 0.79, rx: 0.0355, rz: 0.0185, cx: hx, cz: ez + 0.007 },
      { y: 0.768, rx: 0.0335, rz: 0.0165, cx: hx, cz: ez + 0.01 },
    ];
    b.add(ringTube(`hand2${side}`, hand, 8, false, true, undefined, 0.5), fore, SLOT.skin, WHITE, 0, 0, 0);
    // from the little finger (outside) to the index finger (the side nearest the body): [offset across, length, radius]
    const fingers: Array<[number, number, number]> = [[0.0255, 0.056, 0.0072], [0.0085, 0.076, 0.0082], [-0.0085, 0.079, 0.0085], [-0.0255, 0.07, 0.008]];
    fingers.forEach(([dx, len, r], i) => {
      const y0 = 0.776;
      const curl = 0.012 + 0.003 * (i === 0 ? 1 : 0);
      const rings: Ring[] = [
        { y: y0, rx: r * 1.02, rz: r * 0.92, cx: hx + side * dx, cz: ez + 0.011 },
        { y: y0 - len * 0.5, rx: r * 0.95, rz: r * 0.88, cx: hx + side * dx * 1.04, cz: ez + 0.011 + curl * 0.45 },
        { y: y0 - len, rx: r * 0.78, rz: r * 0.72, cx: hx + side * dx * 1.07, cz: ez + 0.011 + curl },
      ];
      b.add(ringTube(`finger${side}|${i}`, rings, 5, false, true, undefined, 1), fore, SLOT.skin, WHITE, 0, 0, 0);
    });
    const thumb: Ring[] = [
      { y: 0.845, rx: 0.0105, rz: 0.0098, cx: hx - side * 0.029, cz: ez + 0.012 },
      { y: 0.812, rx: 0.0098, rz: 0.0092, cx: hx - side * 0.0335, cz: ez + 0.024 },
      { y: 0.79, rx: 0.0088, rz: 0.0082, cx: hx - side * 0.034, cz: ez + 0.034 },
      { y: 0.768, rx: 0.0072, rz: 0.0068, cx: hx - side * 0.0315, cz: ez + 0.039 },
    ];
    b.add(ringTube(`thumb${side}`, thumb, 6, false, true, undefined, 1), fore, SLOT.skin, WHITE, 0, 0, 0);
  } else b.add(ell(0.022, 0.065, 0.04, 6, 4), fore, SLOT.skin, WHITE, hx, ey - 0.315, ez + 0.006);
}

/** The close-up hand: a palm with knuckles, four fingers of three joints curling a little, a thumb, and a nail on each. */
function closeHand(b: Body, side: number, fore: number, hx: number, ez: number): void {
  const skin = (g: THREE.BufferGeometry) => b.add(g, fore, SLOT.skin, WHITE, 0, 0, 0);
  const nail = (x: number, y: number, z: number, r: number) => b.add(ell(r * 0.66, 0.0068, 0.0018, 7, 4), fore, SLOT.skin, 0xf7dcd8, x, y, z);
  skin(ringTube(`palm3${side}`, [
    // the wrist covers the forearm's end (which is centred 6 mm inside the hand)
    { y: 0.899, rx: 0.0262, rz: 0.0262, cx: hx - side * 0.006, cz: ez },
    { y: 0.88, rx: 0.029, rz: 0.028, cx: hx - side * 0.005, cz: ez },
    { y: 0.854, rx: 0.0315, rz: 0.0225, cx: hx - side * 0.001, cz: ez + 0.001 },
    { y: 0.822, rx: 0.035, rz: 0.0192, cx: hx, cz: ez + 0.004 },
    { y: 0.794, rx: 0.036, rz: 0.018, cx: hx, cz: ez + 0.007 },
    { y: 0.77, rx: 0.034, rz: 0.0145, cx: hx, cz: ez + 0.01 },
  ], 14, false, true, undefined, 0.45));
  // little finger (outside) to index: [across, length, radius]
  const fingers: Array<[number, number, number, number]> = [[0.0262, 0.058, 0.0074, 0.033], [0.0088, 0.078, 0.0083, 0.028], [-0.0088, 0.082, 0.0086, 0.022], [-0.0262, 0.072, 0.0082, 0.016]];
  fingers.forEach(([dx, len, r, curl], i) => {
    const at = (t: number, k: number): Ring => ({ y: 0.779 - len * t, rx: r * k, rz: r * k * 0.93, cx: hx + side * dx * (1 - 0.04 * t), cz: ez + 0.0095 + curl * t * t });
    skin(ringTube(`fingerc${side}|${i}`, [at(0, 1.04), at(0.22, 0.94), at(0.4, 1), at(0.57, 0.88), at(0.72, 0.93), at(0.87, 0.82), at(1, 0.72)], 8, false, true, undefined, 1));
    const tip = at(0.93, 0.77);
    nail(tip.cx!, tip.y, tip.cz! - tip.rz! * 0.86, r);
    b.add(ell(r * 0.95, r * 0.9, r * 0.8, 6, 4), fore, SLOT.skin, WHITE, hx + side * dx, 0.78, ez + 0.0005); // the knuckle
  });
  const thumb: Ring[] = [
    { y: 0.852, rx: 0.0128, rz: 0.0118, cx: hx - side * 0.027, cz: ez + 0.01 },
    { y: 0.828, rx: 0.0108, rz: 0.0102, cx: hx - side * 0.0322, cz: ez + 0.019 },
    { y: 0.81, rx: 0.0102, rz: 0.0098, cx: hx - side * 0.0338, cz: ez + 0.0265 },
    { y: 0.788, rx: 0.0088, rz: 0.0084, cx: hx - side * 0.0338, cz: ez + 0.0355 },
    { y: 0.766, rx: 0.0074, rz: 0.007, cx: hx - side * 0.0312, cz: ez + 0.0405 },
  ];
  skin(ringTube(`thumbc${side}`, thumb, 9, false, true, undefined, 1));
  nail(hx - side * 0.0316, 0.774, ez + 0.0405 - 0.0068, 0.0086);
}

/**
 * Jewellery, near and mid only: a thin chain lying on the neckline (it follows the top of the shirt, so it is scaled with the torso)
 * with a small pendant, gold hoops and studs in the ears. The shader's hash decides who wears which, gold or silver.
 */
function jewellery(b: Body): void {
  if (b.lod > 1) return;
  const was = b.opt;
  const half: Array<[number, number, number]> = [[0, 1.424, 0.115], [0.035, 1.43, 0.107], [0.068, 1.447, 0.074], [0.08, 1.462, 0.034], [0.068, 1.472, -0.012], [0.045, 1.474, -0.05]];
  const loop: Array<[number, number, number]> = [...half, [0, 1.475, -0.068], ...half.slice(1).reverse().map(([x, y, z]): [number, number, number] => [-x, y, z])];
  b.opt = JEWEL.neck;
  b.fixed(prim(`chain${b.lod}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true, 'catmullrom', 0.5), Q(b, 40, 18, 0), 0.0032, Q(b, 4, 3, 3), true)), BONE.spine, 0xe2b13c, 0, 0, 0);
  if (b.lod === 0) b.fixed(cyl(0.0125, 0.0125, 0.004, 10), BONE.spine, 0xe2b13c, 0, 1.409, 0.1235, Math.PI / 2 - 0.32);
  b.opt = JEWEL.hoop;
  if (b.lod === 0) for (const sd of [-1, 1]) b.fixed(torus(0.011, 0.0022, Math.PI * 2, 4, 14), BONE.head, 0xe2b13c, sd * 0.0885, HEAD_C[1] - 0.047, HEAD_C[2] - 0.012, 0, Math.PI / 2, 0);
  b.opt = JEWEL.stud;
  if (b.lod === 0) for (const sd of [-1, 1]) b.fixed(ell(0.0052, 0.0052, 0.0052, 7, 5), BONE.head, 0xe2b13c, sd * 0.0935, HEAD_C[1] - 0.034, HEAD_C[2] - 0.01);
  b.opt = was;
}

/** How far the chest (`front`) or the back stands out at (x, y), over a man's torso and a woman's alike, with a shirt `loose` by so much. */
function torsoZ(x: number, y: number, front: boolean, loose = 0): number {
  let out = 0;
  for (const [t, female] of [[TORSO_M, false], [TORSO_F, true]] as const) {
    const i = Math.max(1, t.findIndex(([, at]) => at >= y));
    const [[r0, y0], [r1, y1]] = [t[i - 1], t[i]];
    const s = 1 + loose * sstep(1.34, 1.1, y) * (0.3 + 0.7 * sstep(0.9, 1.05, y));
    const r = (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)) * s;
    const z = 0.64 * Math.sqrt(Math.max(r * r - x * x, 0));
    const ax = Math.abs(x) / s;
    const bump = female ? 0.024 * Math.exp(-(((ax - 0.053) / 0.055) ** 2) - ((y - 1.25) / 0.058) ** 2) : 0.007 * Math.exp(-(((ax - 0.07) / 0.075) ** 2) - ((y - 1.3) / 0.06) ** 2);
    out = Math.max(out, z + (front ? bump * sstep(0, 0.05, z) : 0));
  }
  return out;
}
/** A strap: flat webbing `w` wide along a curve of [place, the way its face looks]. */
function webbing(key: string, path: () => Array<[at: [number, number, number], out: [number, number, number]]>, w: number, seg: number): THREE.BufferGeometry {
  return prim(`web${key}|${w}|${seg}`, () => {
    const pts = path();
    const line = new THREE.CatmullRomCurve3(pts.map(([p]) => new THREE.Vector3(...p)), false, 'centripetal');
    const face = new THREE.CatmullRomCurve3(pts.map(([, n]) => new THREE.Vector3(...n).normalize()), false, 'centripetal');
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const at = line.getPoint(t);
      const n = face.getPoint(t).normalize();
      const side = new THREE.Vector3().crossVectors(line.getTangent(t), n).normalize().multiplyScalar(w / 2);
      // the face and its two edges, turned down to the cloth
      for (const [k, up] of [[-1, -0.006], [-1, 0.004], [1, 0.004], [1, -0.006]]) pos.push(at.x + side.x * k + n.x * up, at.y + side.y * k + n.y * up, at.z + side.z * k + n.z * up);
      if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}
/** Where a strap lies on the front or the back of the body at (x, y), and which way it faces there. */
function onBody(x: number, y: number, front: boolean, loose: number): [[number, number, number], [number, number, number]] {
  const z = torsoZ(x, y, front, loose) + 0.004;
  return [[x, y, front ? z : -z], [x * 0.45, y > 1.4 ? 0.06 : 0, (front ? 1 : -1) * Math.max(z, 0.03)]];
}

/** One point of a shirt collar: a thin triangle, tip down, its inner edge at the middle of the neck. */
function collarPoint(side: number): THREE.BufferGeometry {
  return prim(`collar${side}`, () => {
    const sh = new THREE.Shape();
    sh.moveTo(side * 0.012, 0.004);
    sh.lineTo(side * 0.066, 0.02);
    sh.lineTo(side * 0.062, -0.012);
    sh.lineTo(side * 0.034, -0.078);
    sh.lineTo(side * 0.014, -0.024);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false });
    g.translate(0, 0, -0.002);
    return g;
  });
}

/** Everything else a passer-by might carry or wear (crowd options and NPC choices). */
function extras(b: Body, r: Pick<Recipe, 'collar' | 'jacket' | 'bag' | 'phone' | 'skirt' | 'female'> & { belly?: number; dress?: number; fit?: Fit }, accSlot: number, accCol: number): void {
  const near = b.lod === 0;
  if (r.collar && b.lod < 2) b.add(torus(0.062, 0.016, Math.PI * 2, Q(b, 4, 3, 3), Q(b, 14, 7, 6)), BONE.spine, SLOT.top, 0xe8e8e8, 0, 1.465, 0.012, Math.PI / 2 - 0.25, 0, 0, 1, 1.05, 1);
  // the two points of a shirt collar, lying flat on the chest either side of the open neck (a thin triangle each)
  if (r.collar && near) for (const sd of [-1, 1]) b.add(collarPoint(sd), BONE.spine, SLOT.top, 0xf0f0f0, 0, 1.455, 0.094, -0.4);
  if (r.jacket) {
    // the coat and the shirt under it are painted on the torso (pplSuit): here is what stands off it, the shirt's collar and a uniform's bow tie
    if (b.lod < 2) b.add(torus(0.062, 0.0165, Math.PI * 2, Q(b, 4, 3, 3), Q(b, 14, 7, 6)), BONE.spine, accSlot, accCol, 0, 1.466, 0.012, Math.PI / 2 - 0.25, 0, 0, 1, 1.05, 1);
    if (near) {
      for (const sd of [-1, 1]) {
        b.add(collarPoint(sd), BONE.spine, accSlot, accCol, 0, 1.455, 0.094, -0.4, 0, 0, 0.8, 0.62, 1);
        b.add(ell(0.0225, 0.0135, 0.008, 8, 6), BONE.spine, SLOT.fixed, 0x101012, sd * 0.024, 1.437, 0.104, -0.3, 0, sd * 0.12, 1, 1, 1, FLAG.bow);
      }
      b.add(ell(0.0075, 0.0085, 0.009, 6, 5), BONE.spine, SLOT.fixed, 0x1c1c20, 0, 1.437, 0.106, -0.3, 0, 0, 1, 1, 1, FLAG.bow);
    }
  }
  if (r.skirt !== 'none') {
    const dress = r.skirt === 'dress';
    // (its length: the top stays at the waist, the hem moves; the crowd shader stretches the same way)
    const dl = r.dress ?? 1;
    const hh = (dress ? 0.46 : 0.34) * dl;
    const yc = 1.02 - hh / 2;
    b.add(cyl(0.155, dress ? 0.235 : 0.22, hh, Q(b, 16, 8, 6), true), BONE.hips, dress ? SLOT.top : SLOT.bottom, WHITE, 0, yc, 0, 0, 0, 0, 1, 1, 0.88, dress ? FLAG.print : 0);
    if (near) b.add(prim('skirtIn', () => new THREE.CylinderGeometry(0.15, 0.215, 0.33, 16, 1, true).scale(-1, 1, 1)), BONE.hips, dress ? SLOT.top : SLOT.bottom, 0x9a9a9a, 0, yc, 0, 0, 0, 0, 1, (hh - 0.008) / 0.33, 0.86);
  }
  if (r.bag === 'shoulder') {
    // the strap: from the bag at the right hip up across the chest, over the left shoulder, and down across the back to it again
    const ls = Math.max(r.fit?.shirt ?? 0, 0);
    const across = [0, 0.2, 0.4, 0.6, 0.8, 0.95].map((t): [number, number] => [-0.158 + 0.248 * t, 1.0 + 0.44 * t]);
    b.add(webbing(`bag${ls.toFixed(2)}`, () => [...across.map(([x, y]) => onBody(x, y, true, ls)), [[0.093, 1.466, 0], [0.1, 1, 0]], ...across.slice().reverse().map(([x, y]) => onBody(x, y, false, ls))], 0.026, Q(b, 26, 14, 8)), BONE.spine, accSlot, 0x7a7a7a, 0, 0, 0);
    b.add(ell(0.08, 0.068, 0.032, Q(b, 12, 8, 5), Q(b, 8, 5, 3)), BONE.hips, accSlot, accCol, -0.185, 0.97, 0.03, 0, 0.12, 0.05);
  } else if (r.bag === 'backpack') {
    if (b.lod === 2) b.add(box(0.27, 0.36, 0.13), BONE.spine, accSlot, accCol, 0, 1.22, -0.165);
    else {
      // a rucksack: a rounded sack (flat against the back, fuller at the middle) with a lid over the top, a pocket on the
      // outside with its zip, a bottle pocket each side, a loop at the top, two shoulder straps that rise from the pack, go
      // over the shoulder and come down the chest, and a chest strap with its buckle
      const cz = -0.165;
      const rings: Ring[] = [
        { y: 1.04, rx: 0.1, rz: 0.048, cz },
        { y: 1.056, rx: 0.13, rz: 0.062, cz },
        { y: 1.09, rx: 0.14, rz: 0.069, cz },
        { y: 1.25, rx: 0.141, rz: 0.07, cz },
        { y: 1.35, rx: 0.136, rz: 0.066, cz },
        { y: 1.372, rx: 0.115, rz: 0.054, cz },
      ];
      rings.reverse(); // top first, as every ringTube is read
      b.add(ringTube(`pack${b.lod}`, rings, Q(b, 10, 8, 6), true, true, undefined, 0.3), BONE.spine, accSlot, accCol, 0, 0, 0);
      b.add(ell(0.13, 0.04, 0.076, Q(b, 12, 8, 6), Q(b, 5, 3, 3), Math.PI / 2), BONE.spine, accSlot, 0xd2d2d2, 0, 1.345, cz, 0.1);
      b.add(ell(0.088, 0.07, 0.03, Q(b, 12, 8, 6), Q(b, 6, 4, 3)), BONE.spine, accSlot, 0xdcdcdc, 0, 1.15, cz - 0.062);
      if (near) {
        b.fixed(box(0.03, 0.022, 0.01), BONE.spine, 0xb6b9c0, 0, 1.3, cz - 0.073); // the lid's clip
        b.fixed(box(0.014, 0.05, 0.007), BONE.spine, 0x2c2c31, 0, 1.322, cz - 0.07); // the lid's strap
      }
      const web = 0x2c2c31; // black webbing, whatever the colour of the pack
      const lb = Math.max(r.fit?.shirt ?? 0, 0);
      for (const sd of [-1, 1]) {
        // the strap: up from the top of the sack, over the shoulder, down the chest, and back under the arm to the foot of the sack
        const front: Array<[number, number]> = [[0.094, 1.43], [0.098, 1.38], [0.1, 1.31], [0.104, 1.24], [0.114, 1.17], [0.132, 1.11]];
        const strap = (): Array<[[number, number, number], [number, number, number]]> => [
          [[sd * 0.078, 1.345, -0.13], [0, 0.8, 0.6]], [[sd * 0.084, 1.4, -0.1], [0, 0.8, -0.6]], onBody(sd * 0.09, 1.436, false, lb), [[sd * 0.092, 1.468, 0], [0, 1, 0]],
          ...front.map(([x, y]) => onBody(sd * x, y, true, lb)),
          [[sd * (0.163 * (1 + lb) + 0.004), 1.075, 0.02], [sd, 0, 0.3]], [[sd * (0.15 * (1 + lb) + 0.004), 1.062, -0.06], [sd, 0, -0.4]], [[sd * 0.115, 1.06, -0.125], [sd, 0, -0.4]],
        ];
        b.fixed(webbing(`pack${sd}|${lb.toFixed(2)}`, strap, near ? 0.036 : 0.034, Q(b, 26, 14, 8)), BONE.spine, web, 0, 0, 0);
        // the buckle the strap is pulled tight with
        if (near) { const [[x, y, z]] = onBody(sd * 0.116, 1.165, true, lb); b.fixed(box(0.042, 0.016, 0.01), BONE.spine, 0x4a4b52, x, y, z + 0.004, 0, sd * 0.4, 0); }
      }
      if (near) {
        b.fixed(webbing(`sternum${lb.toFixed(2)}`, () => [-0.098, -0.05, 0, 0.05, 0.098].map((x) => { const [[, y, z], n] = onBody(x, 1.3, true, lb); return [[x, y, z + (Math.abs(x) > 0.09 ? 0.004 : 0.001)], n]; }), 0.012, 8), BONE.spine, web, 0, 0, 0);
        b.fixed(box(0.026, 0.02, 0.008), BONE.spine, 0xb6b9c0, 0, 1.3, torsoZ(0, 1.3, true, lb) + 0.009);
      }
    }
  } else if (r.bag === 'fanny' && b.lod < 2) {
    // A belt bag as people really wear one on the Strip: a thin dark belt all the way round the waist (the shirt shows
    // above and below it) and a small black zip pouch sitting on the belt at the front of the right hip, turned to follow
    // the body. It was one bare, bright, belt-less oval in the middle of the belly, which read as a bump. The colours are
    // fixed (belts and pouches are black or charcoal), so it never turns the shirt's accent colour into a belly.
    // The torso is 0.64 as deep as it is wide (core), and the belt ring follows that.
    // a belly (core) pushes the belt out with it: 2 cm of radius at the belt line at most
    const bl = (r.belly ?? 0) * 0.0215;
    b.fixed(cyl(0.167 + bl, 0.167 + bl, 0.03, Q(b, 18, 10, 6), true), BONE.hips, 0x1a1b1f, 0, 0.99, 0, 0, 0, 0, 1, 1, 0.655);
    b.fixed(box(0.15, 0.082, 0.046), BONE.hips, 0x24262c, -0.088 - bl * 0.5, 0.985, 0.099 + bl * 0.64, 0, -0.5, 0);
    if (near) {
      b.fixed(box(0.152, 0.005, 0.048), BONE.hips, 0x9a9da6, -0.088 - bl * 0.5, 1.006, 0.0998 + bl * 0.64, 0, -0.5, 0); // the zip
      b.fixed(box(0.03, 0.03, 0.01), BONE.hips, 0xb4b7be, 0, 0.99, 0.109 + bl * 0.64, 0, 0, 0); // the buckle
    }
  }
  if (r.phone && b.lod < 2) {
    // in the right hand, screen toward the face when the arm comes up
    const [ex, ey, ez] = JOINT[BONE.foreR];
    b.fixed(box(0.072, 0.145, 0.011), BONE.foreR, 0x15171c, ex + 0.012, ey - 0.3, ez + 0.045, 0.25);
    b.add(box(0.062, 0.128, 0.002), BONE.foreR, SLOT.screen, WHITE, ex + 0.012, ey - 0.3 + 0.0015, ez + 0.0512 + 0.0013, 0.25);
  }
}

/**
 * A hoodie with the hood down (crowd only, shown on the long-sleeved whom the shader dresses in one, see pplHood): the hood
 * bunched into a thick cowl round the neck and hanging between the shoulder blades, and a pair of drawstrings down the front.
 * (A pouch pocket was tried and dropped: the shirt's hem and looseness differ per person, so a fixed box ended up half inside the
 * shirt on some and below the hem on others.) The hood takes the shirt's colour. These parts are on the spine bone with the
 * armLong option alone, which is how the shader finds them.
 */
function hood(b: Body): void {
  if (b.lod > 1) return; // far away it is a speck of shirt colour: nothing
  const near = b.lod === 0;
  b.add(torus(0.088, 0.03, Math.PI * 2, 3, Q(b, 12, 7, 7)), BONE.spine, SLOT.top, WHITE, 0, 1.452, -0.01, Math.PI / 2 - 0.1, 0, 0, 1, 1.1, 1);
  b.add(ell(0.082, 0.075, 0.046, Q(b, 8, 5, 5), Q(b, 5, 3, 3)), BONE.spine, SLOT.top, WHITE, 0, 1.4, -0.088, -0.3, 0, 0);
  if (near) for (const s of [-1, 1]) b.add(box(0.008, 0.11, 0.008), BONE.spine, SLOT.fixed, 0xe9e6dc, s * 0.04, 1.352, 0.124, -0.1, 0, s * 0.04);
}

/**
 * What a passer-by can carry (the crowd's PROP ids; each set of parts shows only on the people who have it). Model
 * coordinates are the rest pose: the right hand hangs at (-0.211, 0.82), the left at (+0.211, 0.82). The parasol and the
 * guide's paddle are held by the right forearm raised straight up (crowd pose 17), so they are modelled hanging from the
 * hand and the raised arm turns them over: rest y maps to about 2.23 - y.
 */
function props(b: Body): void {
  const near = b.lod < 2;
  const seg = Q(b, 8, 6, 5);
  const HR = -0.211;
  const HL = 0.211;
  if (near) {
    b.withProp(PROP.coffee, () => {
      b.add(cyl(0.034, 0.026, 0.12, seg), BONE.foreR, SLOT.fixed, 0xf2efe6, HR, 0.84, 0);
      b.add(cyl(0.0355, 0.0315, 0.05, seg), BONE.foreR, SLOT.acc, WHITE, HR, 0.835, 0);
      b.add(cyl(0.038, 0.038, 0.014, seg), BONE.foreR, SLOT.fixed, 0x2a2a2e, HR, 0.908, 0);
    });
    b.withProp(PROP.yard, () => {
      // the Strip's tall neon "yard" cup: a coloured body, a glowing band (lit at night), a lid and a straw
      b.add(cyl(0.04, 0.03, 0.32, seg), BONE.foreL, SLOT.acc, WHITE, HL, 0.95, 0);
      b.add(cyl(0.0405, 0.0385, 0.06, seg), BONE.foreL, SLOT.screen, WHITE, HL, 1.05, 0);
      b.add(cyl(0.043, 0.043, 0.012, seg), BONE.foreL, SLOT.fixed, 0xeeeeee, HL, 1.116, 0);
      b.add(cyl(0.004, 0.004, 0.12, 4), BONE.foreL, SLOT.fixed, 0xffffff, HL + 0.012, 1.18, 0.008, 0, 0, -0.2);
    });
    b.withProp(PROP.camera, () => {
      b.add(box(0.14, 0.09, 0.07), BONE.spine, SLOT.fixed, 0x1b1c20, 0, 1.2, 0.125);
      b.add(cyl(0.03, 0.034, 0.05, seg), BONE.spine, SLOT.fixed, 0x0c0c10, 0, 1.2, 0.175, Math.PI / 2);
      for (const s of [-1, 1]) b.add(box(0.014, 0.28, 0.006), BONE.spine, SLOT.fixed, 0x2a2a30, s * 0.06, 1.34, 0.1, 0, 0, -s * 0.25);
    });
    b.withProp(PROP.iceCream, () => {
      b.add(prim('cone8', () => new THREE.ConeGeometry(0.028, 0.1, 8)), BONE.foreR, SLOT.fixed, 0xd9a45a, HR, 0.9, 0.02, Math.PI);
      b.add(ell(0.04, 0.04, 0.04, 8, 6), BONE.foreR, SLOT.acc, WHITE, HR, 0.97, 0.02);
    });
  }
  b.withProp(PROP.bags, () => {
    b.add(box(0.23, 0.3, 0.09), BONE.foreL, SLOT.acc, WHITE, HL + 0.004, 0.58, 0.04);
    b.add(box(0.2, 0.26, 0.08), BONE.foreL, SLOT.fixed, 0xf4efe4, HL - 0.02, 0.59, -0.05, 0, 0.2, 0);
    if (near) b.add(cyl(0.004, 0.004, 0.1, 4), BONE.foreL, SLOT.fixed, 0x444444, HL + 0.004, 0.78, 0.04);
  });
  b.withProp(PROP.balloon, () => {
    // a string up from the hand and a balloon that floats above a child's head
    b.add(cyl(0.0015, 0.0015, 1.3, 3), BONE.foreR, SLOT.fixed, 0xffffff, HR, 1.45, 0);
    b.add(ell(0.13, 0.16, 0.13, Q(b, 10, 7, 5), Q(b, 8, 5, 4)), BONE.foreR, SLOT.acc, WHITE, HR, 2.2, 0);
  });
  b.withProp(PROP.suitcase, () => {
    // a rolling case behind and beside the walker, its handle up to the hand
    b.add(box(0.3, 0.52, 0.19), BONE.hips, SLOT.acc, WHITE, -0.33, 0.3, -0.4);
    if (near) {
      for (const s of [-1, 1]) b.add(cyl(0.03, 0.03, 0.025, 6), BONE.hips, SLOT.fixed, 0x151515, -0.33 + s * 0.1, 0.03, -0.46, 0, 0, Math.PI / 2);
      b.add(cyl(0.007, 0.007, 0.47, 4), BONE.hips, SLOT.fixed, 0x9a9ca4, -0.258, 0.69, -0.205, 0.98, 0, -0.3);
    }
  });
  b.withProp(PROP.parasol, () => {
    b.add(cyl(0.008, 0.008, 0.98, 5), BONE.foreR, SLOT.fixed, 0x2a2a2e, HR, 0.54, 0);
    const cap = prim('parasolCap', () => new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2));
    b.add(cap, BONE.foreR, SLOT.acc, WHITE, HR, 0.11, 0, Math.PI, 0, 0, 0.52, 0.2, 0.52);
    const inner = prim('parasolIn', () => new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(-1, 1, 1));
    b.add(inner, BONE.foreR, SLOT.acc, 0xcccccc, HR, 0.11, 0, Math.PI, 0, 0, 0.5, 0.19, 0.5);
  });
  b.withProp(PROP.paddle, () => {
    // the tour guide's pole with a sign board on top
    b.add(cyl(0.011, 0.011, 1.22, 5), BONE.foreR, SLOT.fixed, 0x333338, HR, 0.39, 0);
    b.add(box(0.38, 0.27, 0.02), BONE.foreR, SLOT.acc, WHITE, HR, -0.1, 0);
    for (const s of [-1, 1]) b.add(box(0.32, 0.2, 0.004), BONE.foreR, SLOT.fixed, 0xf6f4ee, HR, -0.1, s * 0.011);
  });
}

/** A whole person to a recipe (NPCs). `acc` is the accessory colour (bags, the shirt under a jacket). */
export function recipeBody(lod: number, r: Recipe, hatCol: number, acc: number, close = false): Body {
  const b = new Body(lod, close ? 'close' : 'npc');
  const belly = r.female ? 0 : Math.min(1, Math.max(0, (r.heft - 1.1) / 0.16));
  core(b, r.female, belly, r.skirt !== 'none', r.fit ? r.fit.shirt : 0);
  neckAndHead(b);
  if (r.hairLen !== undefined) b.hairK = [r.hairLen, r.hairWid ?? 1];
  hair(b, r.hat !== 'none' && r.hair !== 'long' && r.hair !== 'pony' && r.hair !== 'bald' ? 'buzz' : r.hair);
  hat(b, r.hat, SLOT.fixed, hatCol);
  for (const s of [-1, 1]) {
    leg(b, s, r.skirt !== 'none' ? 'bare' : r.legs, r.shoe, r.fit);
    arm(b, s, r.arms, r.fit);
  }
  extras(b, { ...r, belly, dress: r.fit ? r.fit.dress : 1 }, SLOT.fixed, acc);
  // (A heavier man's belly is in the torso itself, see core(): it used to be one big round egg stuck on every heavy build, women
  // included, 5 to 7 cm out of a narrow waist, which read as a pregnant belly. A heavier woman is wider and deeper through the
  // torso (applyHeft) and that is all.)
  return b;
}

/** How far a bone's joint moves sideways for a heavier build (and a woman's narrower shoulders). */
export function boneShift(bone: number, heft: number, female: boolean): number {
  if (bone >= BONE.armL && bone <= BONE.foreR) return (bone <= BONE.foreL ? 1 : -1) * ((heft - 1) * 0.14 - (female ? 0.016 : 0));
  if (bone >= BONE.legL) return (bone <= BONE.shinL ? 1 : -1) * (heft - 1) * 0.05;
  return 0;
}
const _h = new THREE.Matrix4();
const _h2 = new THREE.Matrix4();
/** Bake a build into an NPC body (the crowd shader does the same per person; keep the two in step). */
export function applyHeft(b: Body, heft: number, female: boolean): void {
  if (heft === 1 && !female) return;
  for (const p of b.parts) {
    if (p.bone === BONE.head) continue;
    if (p.bone <= BONE.spine) _h.makeScale(heft, 1, 0.3 + 0.7 * heft);
    else {
      const g = 1 + (heft - 1) * 0.75;
      const [jx, , jz] = JOINT[p.bone];
      _h.makeTranslation(-jx, 0, -jz).premultiply(_h2.makeScale(g, 1, g)).premultiply(_h2.makeTranslation(jx + boneShift(p.bone, heft, female), 0, jz));
    }
    p.m.premultiply(_h);
  }
}

/**
 * The crowd body for one level of detail (0 near, 1 mid, 2 far): every option, each part tagged with the
 * option bits that switch it on, so the vertex shader can dress each person differently from one geometry.
 * Legs and sleeves are drawn once and coloured by the shader (trousers / shorts / bare, long / short / none).
 */
export function crowdBody(lod: number, close = false): Body {
  const b = new Body(lod, lod === 0 ? (close ? 'close' : 'near') : 'npc');
  b.option(OPT.torsoM, () => core(b, false));
  b.option(OPT.torsoF, () => core(b, true));
  neckAndHead(b);
  // one cap for every capped style (the buzz cut is tighter), then what each style adds
  if (b.lod === 0) {
    b.option([OPT.hShort, OPT.hLong, OPT.hPony, OPT.hBun], () => hairBase(b, 'short'));
    b.option(OPT.hBuzz, () => hairBase(b, 'buzz'));
  } else b.option([OPT.hShort, OPT.hLong, OPT.hPony, OPT.hBun, OPT.hBuzz], () => hairBase(b, 'short'));
  b.option(OPT.hCurly, () => hairBase(b, 'curly'));
  b.option(OPT.hShort, () => hairStyle(b, 'short'));
  b.option(OPT.hLong, () => hairStyle(b, 'long'));
  b.option(OPT.hPony, () => hairStyle(b, 'pony'));
  b.option(OPT.hBun, () => hairStyle(b, 'bun'));
  b.option(OPT.capHat, () => hat(b, 'cap', SLOT.acc, WHITE));
  b.option(OPT.wideHat, () => hat(b, 'wide', SLOT.acc, WHITE));
  for (const s of [-1, 1]) {
    leg(b, s, 'crowd');
    arm(b, s, 'crowd');
  }
  const none = { collar: false, jacket: false, bag: 'none' as const, phone: false, skirt: 'none' as const, female: false };
  b.option(OPT.skirt, () => extras(b, { ...none, skirt: 'skirt' }, SLOT.acc, WHITE));
  b.option(OPT.dress, () => extras(b, { ...none, skirt: 'dress' }, SLOT.acc, WHITE));
  b.option(OPT.collar, () => extras(b, { ...none, collar: true }, SLOT.acc, WHITE));
  b.option(OPT.jacket, () => extras(b, { ...none, jacket: true }, SLOT.acc, WHITE));
  b.option(OPT.bag, () => extras(b, { ...none, bag: 'shoulder' }, SLOT.acc, WHITE));
  b.option(OPT.backpack, () => extras(b, { ...none, bag: 'backpack' }, SLOT.acc, WHITE));
  b.option(OPT.fanny, () => extras(b, { ...none, bag: 'fanny' }, SLOT.acc, WHITE));
  b.option(OPT.phone, () => extras(b, { ...none, phone: true }, SLOT.acc, WHITE));
  b.option(OPT.armLong, () => hood(b));
  jewellery(b);
  props(b);
  return b;
}

// ---------------------------------------------------------------- geometry out
export interface Palette {
  skin: number;
  top: number;
  bottom: number;
  shoe: number;
  hair: number;
  acc: number;
}
const _c = new THREE.Color();
const _c2 = new THREE.Color();

/**
 * Merge a body into one indexed geometry. With a palette (NPCs): colours baked, skinIndex/skinWeight for a
 * SkinnedMesh, `aPaint` = (flag, face style or print kind, …) and `aAlt` = brow colour or print accent.
 * Without (crowd): `color` is the tint, `aPart` = (bone, slot, option, flag) for the crowd shader.
 */
export function bodyGeometry(b: Body, pal?: Palette, paint?: { face: number; print: number; brow: number; printAcc: number }): THREE.BufferGeometry {
  const list = b.parts.map((p) => {
    const g = cloneData(p.g).applyMatrix4(p.m);
    const n = g.attributes.position.count;
    if (pal && b.hairK && p.slot === SLOT.hair && p.bone === BONE.head) {
      const [len, wid] = b.hairK;
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < n; i++) {
        const dy = pos.getY(i) - HEAD_C[1];
        pos.setXYZ(i, pos.getX(i) * wid, dy < -0.03 ? HEAD_C[1] - 0.03 + (dy + 0.03) * len : pos.getY(i), HEAD_C[2] + (pos.getZ(i) - HEAD_C[2]) * (0.96 + 0.08 * (wid - 0.95) / 0.12));
      }
    }
    const aw = p.bone2 >= 0 ? (g.attributes.aW?.array as Float32Array | undefined) : undefined;
    g.deleteAttribute('aW');
    const col = new Float32Array(n * 3);
    const slotHex = pal ? [p.col, pal.skin, pal.top, pal.bottom, pal.shoe, pal.hair, pal.acc, 0x9ab8d8][p.slot] : 0xffffff;
    _c.setHex(p.col);
    if (pal) {
      if (p.slot !== SLOT.fixed) _c.multiply(_c2.setHex(slotHex));
    }
    for (let i = 0; i < n; i++) col.set([_c.r, _c.g, _c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (pal) {
      const si = new Uint16Array(n * 4);
      const sw = new Float32Array(n * 4);
      const pa = new Float32Array(n * 4);
      const alt = new Float32Array(n * 3);
      const isFace = p.flag === FLAG.face;
      const isPrint = p.flag === FLAG.print && p.slot === SLOT.top && (paint?.print ?? 0) > 0;
      const isHair = p.slot === SLOT.hair && p.bone === BONE.head;
      const isLamp = p.flag >= FLAG.lamp;
      _c2.setHex(isFace ? (paint?.brow ?? 0x2a1a10) : (paint?.printAcc ?? 0xffffff));
      for (let i = 0; i < n; i++) {
        si[i * 4] = p.bone;
        sw[i * 4] = 1;
        if (aw) {
          si[i * 4 + 1] = p.bone2;
          sw[i * 4] = 1 - aw[i];
          sw[i * 4 + 1] = aw[i];
        }
        pa[i * 4] = isFace ? 1 : isPrint ? 2 : isHair ? 3 : isLamp ? 4 : 0;
        pa[i * 4 + 1] = isFace ? (paint?.face ?? 0) : isPrint ? paint!.print : isLamp ? p.flag - FLAG.lamp : 0;
        alt.set([_c2.r, _c2.g, _c2.b], i * 3);
      }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
      g.setAttribute('aPaint', new THREE.BufferAttribute(pa, 4));
      g.setAttribute('aAlt', new THREE.BufferAttribute(alt, 3));
    } else {
      const part = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) part.set([p.bone, p.slot, p.opt, p.flag], i * 4);
      g.setAttribute('aPart', new THREE.BufferAttribute(part, 4));
      g.setAttribute('aProp', new THREE.BufferAttribute(new Float32Array(n).fill(p.prop), 1));
      const ab = new Float32Array(n * 2);
      if (aw) for (let i = 0; i < n; i++) ab.set([p.bone2, aw[i]], i * 2);
      g.setAttribute('aBlend', new THREE.BufferAttribute(ab, 2));
    }
    return g;
  });
  const out = mergeGeometries(list, false)!;
  for (const g of list) g.dispose();
  out.computeBoundingSphere();
  return out;
}

// ---------------------------------------------------------------- shading shared by both materials
/** GLSL: sRGB unpacking, the painted face and shirt prints. Expects `vRest` (rest-pose model position). */
export const PEOPLE_GLSL = /* glsl */ `
float pplHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pplAA(float d) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(-w, w, d); }
// d < 0 inside an ellipse of radii r around c
float pplEll(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; return (length(q) - 1.0) * min(r.x, r.y); }
// a soft-edged fill, w wide each side of the outline: for shading, where a crisp edge reads as a sticker
float pplSoft(float d, float w) { return 1.0 - smoothstep(-w, w, d); }
bool pplBit(float st, float n) { return mod(floor(st / n), 2.0) > 0.5; }
// a rounded box: d < 0 inside (half sizes h, corner radius r)
float pplBox(vec2 p, vec2 h, float r) { vec2 d = abs(p) - h + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
float pplClock = 0.0; // seconds, set by the shader that has a clock: faces blink and look about by it
vec3 pplFace(vec3 base, vec3 rest, vec3 brow, float style) {
  vec3 q = (rest - vec3(${HEAD_C.join(', ')})) / vec3(${HEAD_R.join(', ')});
  if (q.z < 0.2) return base;
  float sx = abs(q.x);
  vec2 p = vec2(sx, q.y);
  float st = floor(style + 0.5);
  bool shades = pplBit(st, 1.0);
  bool lipstick = pplBit(st, 2.0);
  bool stubble = pplBit(st, 4.0);
  bool blue = pplBit(st, 8.0);
  bool lashes = pplBit(st, 16.0);
  bool glasses = pplBit(st, 32.0);
  bool moustache = pplBit(st, 64.0);
  bool beard = pplBit(st, 128.0);
  bool goatee = pplBit(st, 256.0);
  bool smile = pplBit(st, 512.0);
  bool grin = pplBit(st, 1024.0);
  bool aged = pplBit(st, 2048.0);
  bool thick = pplBit(st, 4096.0);
  vec3 hairc = aged ? mix(brow, vec3(0.7, 0.7, 0.72), 0.4) : brow;
  vec3 c = base;
  // skin is never one colour: broad uneven patches, a warmer nose and chin, a paler brow
  {
    vec2 nq = vec2(q.x * 7.0 + base.r * 31.0, q.y * 7.0);
    vec2 ni = floor(nq), nf = nq - ni;
    nf = nf * nf * (3.0 - 2.0 * nf);
    float n = mix(mix(pplHash(ni), pplHash(ni + vec2(1.0, 0.0)), nf.x), mix(pplHash(ni + vec2(0.0, 1.0)), pplHash(ni + vec2(1.0)), nf.x), nf.y);
    c *= 0.95 + 0.1 * n;
    c.r *= 1.0 + 0.04 * (n - 0.5);
    c = mix(c, c * vec3(1.1, 0.8, 0.77), 0.8 * max(pplSoft(pplEll(p, vec2(0.0, -0.22), vec2(0.11, 0.08)), 0.08), pplSoft(pplEll(vec2(q.x, q.y), vec2(0.0, -0.74), vec2(0.18, 0.09)), 0.07) * 0.6));
  }
  // soft shading: sockets under the brow, cheeks, the sides of the nose, a shadow under the nose and the lower lip
  c *= 1.0 - vec3(0.19, 0.26, 0.23) * pplSoft(pplEll(p, vec2(0.37, 0.11), vec2(0.26, 0.15)) + 0.03, 0.1);
  c *= 1.0 - 0.2 * pplAA(pplEll(vec2(q.x, q.y), vec2(0.0, -0.37), vec2(0.12, 0.035)));
  c *= 1.0 - 0.4 * pplAA(pplEll(p, vec2(0.075, -0.3), vec2(0.032, 0.02)));
  c = mix(c, c * vec3(1.12, 0.77, 0.75), 0.7 * pplSoft(pplEll(p, vec2(0.52, -0.2), vec2(0.23, 0.16)), 0.18));
  c *= 1.0 - 0.1 * pplAA(max(abs(sx - (0.2 + (-0.26 - q.y) * 0.6)) - 0.012, max(abs(q.y + 0.38) - 0.1, 0.0))); // the fold from the nose to the corner of the mouth
  // freckles on some light skin, and a beauty spot on a few (from the person's own numbers, no random draws)
  {
    float pr = pplHash(vec2(st * 0.37, brow.r * 91.0 + brow.g * 17.0));
    float lum = dot(base, vec3(0.3, 0.59, 0.11));
    if (pr < 0.16 && lum > 0.42) {
      vec2 fq = floor(vec2(q.x, q.y) * 34.0);
      float dots = step(0.9, pplHash(fq + 7.0)) * pplAA(pplEll(vec2(q.x, q.y), vec2(0.0, -0.05), vec2(0.62, 0.17))) * smoothstep(0.1, 0.2, abs(q.x));
      c = mix(c, c * vec3(0.78, 0.6, 0.5), 0.7 * dots);
    }
    float pm = pplHash(vec2(st * 0.71, brow.b * 53.0 + 3.0));
    if (pm > 0.93) c = mix(c, c * 0.45, pplAA(length(vec2(q.x - sign(brow.g - 0.3) * (0.3 + 0.2 * pm), q.y + 0.3 + 0.15 * pm)) - 0.018));
  }
  float aside = smoothstep(0.2, 0.62, q.z); // face paint stops at the side of the head: hair on it thins out before that
  if (stubble) c = mix(c, brow * 0.9 + base * 0.1, 0.42 * aside * smoothstep(-0.04, -0.42, q.y) * smoothstep(0.98, 0.6, sx * 1.1) * (1.0 - pplAA(pplEll(vec2(q.x, q.y), vec2(0.0, -0.46), vec2(0.28, 0.08)))));
  // beard, moustache and goatee in the hair colour: a beard runs from the sideburn along the jaw round the mouth
  float tex = 0.93 + 0.12 * pplHash(floor(q.xy * 55.0));
  if (beard) {
    float grain = pplHash(floor(q.xy * 95.0) + 3.0);
    float edge = -0.3 + 0.62 * sx * sx + 0.08 * (pplHash(floor(q.xy * 40.0)) - 0.5);
    float m = smoothstep(edge + 0.24, edge - 0.1, q.y) * aside;
    c = mix(c, hairc * tex * (0.84 + 0.16 * grain), m * (0.66 + 0.22 * grain));
  }
  if (goatee) c = mix(c, hairc * tex * 0.92, pplAA(pplEll(vec2(q.x, q.y + 0.66), vec2(0.0), vec2(0.16, 0.12))) * 0.95);
  if (moustache || goatee) {
    float mo = min(pplEll(vec2(q.x, q.y + 0.375), vec2(0.0), vec2(0.27, 0.06)), pplEll(vec2(sx, q.y + 0.41), vec2(0.17, 0.0), vec2(0.15, 0.06)));
    c = mix(c, hairc * tex * 0.92, pplAA(mo) * 0.96);
  }
  // the mouth: lips (lipstick or a darker skin), a dark line that curves up in a smile, teeth in a grin
  vec2 mq = vec2(q.x, q.y + 0.46);
  float lipW = 0.28;
  float lips = pplAA(pplEll(mq, vec2(0.0, -0.005), vec2(lipW, lipstick ? 0.09 : 0.065)));
  float bold = step(0.68, pplHash(vec2(st * 0.29, brow.g * 37.0 + brow.r * 61.0)));
  c = mix(c, lipstick ? mix(base * vec3(0.86, 0.46, 0.47), vec3(0.42, 0.04, 0.08), 0.8 * bold) : base * vec3(0.86, 0.66, 0.63), lips * (lipstick ? 0.85 : 0.8));
  float ml = smile ? 0.05 * (mq.x / lipW) * (mq.x / lipW) - 0.014 : 0.0;
  if (grin) {
    float open = pplAA(pplEll(vec2(mq.x, mq.y - ml * 0.8), vec2(0.0, -0.012), vec2(0.2, 0.05)));
    c = mix(c, vec3(0.16, 0.04, 0.05), open);
    c = mix(c, vec3(0.93, 0.92, 0.88), open * pplAA(-(mq.y - ml * 0.8 + 0.016)) * 0.95);
  }
  c = mix(c, vec3(0.12, 0.03, 0.03), pplAA(abs(mq.y - ml + 0.003 * (1.0 - mq.x * mq.x * 12.0)) - 0.013 * (1.0 - smoothstep(0.17, lipW, abs(mq.x)))) * 0.9 * (1.0 - smoothstep(0.2, lipW, abs(mq.x))));
  // brows in the hair colour, arched, down close over the eye
  float bx = (sx - 0.38) / 0.25;
  float by = 0.248 + 0.045 * (1.0 - bx * bx) - 0.032 * smoothstep(-0.6, -1.0, bx);
  float bth = (thick ? 0.052 : 0.036) * (1.0 - 0.4 * max(bx, 0.0));
  float browD = max(abs(q.y - by) - bth, abs(bx) - 1.0);
  c = mix(c, hairc * 0.72, pplAA(browD * 0.25) * 0.96);
  if (aged) {
    // crow's feet, the folds from the nose to the mouth, forehead lines, bags under the eyes
    float cf = min(min(abs(q.y - 0.085 - 0.3 * (sx - 0.6)), abs(q.y - 0.085)), abs(q.y - 0.085 + 0.3 * (sx - 0.6)));
    c *= 1.0 - 0.2 * pplAA(max(cf - 0.006, max(0.6 - sx, sx - 0.78)));
    float nl = abs(sx - (0.2 + (-0.28 - q.y) * 0.72));
    c *= 1.0 - 0.26 * pplAA(max(nl - 0.01, max(abs(q.y + 0.4) - 0.12, 0.0)));
    c *= 1.0 - 0.18 * pplAA(max(abs(q.y - 0.56 - 0.04 * q.x * q.x) - 0.008, sx - 0.5));
    c *= 1.0 - 0.18 * pplAA(max(abs(q.y - 0.7 - 0.04 * q.x * q.x) - 0.008, sx - 0.4));
    c *= 1.0 - 0.12 * pplAA(pplEll(p, vec2(0.38, -0.02), vec2(0.16, 0.035)));
  }
  if (shades) {
    vec2 lq = (p - vec2(0.38, 0.1)) / vec2(0.28, 0.16);
    float lens = (pow(clamp(abs(lq.x), 0.0, 4.0), 3.0) + pow(clamp(abs(lq.y), 0.0, 4.0), 3.0)) - 1.0;
    float rim = pplAA(lens * 0.12 - 0.012);
    c = mix(c, vec3(0.025, 0.025, 0.03), rim);
    c = mix(c, vec3(0.06, 0.07, 0.09) + 0.25 * smoothstep(0.2, -0.6, lq.x - lq.y), pplAA(lens * 0.12));
    c = mix(c, vec3(0.025), pplAA(max(abs(q.y - 0.16) - 0.022, sx - 0.12)));
    return c;
  }
  // eyes: the white, an iris, a pupil, a lid crease above, the lid line on top
  vec2 eq = p - vec2(0.38, 0.088);
  float eye = max(pplEll(eq, vec2(0.0), vec2(0.146, 0.06)), eq.y - 0.03 + 0.9 * eq.x * eq.x);
  float inEye = pplAA(eye);
  c *= 1.0 - 0.2 * pplAA(abs(pplEll(eq, vec2(0.0, 0.004), vec2(0.158, 0.078))) - 0.007) * step(0.02, eq.y);
  c = mix(c, mix(base, vec3(0.8, 0.77, 0.74), 0.8), inEye);
  float ih = pplHash(vec2(st * 0.53 + 1.0, brow.g * 71.0 + brow.r * 13.0));
  vec3 iris = blue ? (ih < 0.3 ? vec3(0.3, 0.36, 0.4) : vec3(0.16, 0.32, 0.5))
    : ih < 0.1 ? vec3(0.17, 0.25, 0.12) : ih < 0.24 ? vec3(0.34, 0.21, 0.06) : ih < 0.55 ? vec3(0.1, 0.055, 0.03) : vec3(0.24, 0.13, 0.06);
  // where they are looking: a new spot every couple of seconds, both eyes the same way
  float tic = fract(sin(st * 0.117 + brow.r * 91.7 + brow.g * 47.3) * 43758.5453);
  float look = floor((pplClock + tic * 7.0) / (1.3 + 1.6 * tic));
  vec2 gaze = (vec2(pplHash(vec2(look, tic * 13.0)), pplHash(vec2(look + 5.0, tic * 29.0))) - 0.5) * vec2(0.046, 0.014);
  vec2 ic = eq - vec2(-0.012 + gaze.x * sign(q.x), -0.002 + gaze.y);
  float ir = length(ic * vec2(1.0, 1.39)); // round on the face, which is taller than it is wide
  c = mix(c, iris, inEye * pplAA(ir - 0.066));
  c = mix(c, iris * 0.55, inEye * pplAA(abs(ir - 0.064) - 0.007));
  c = mix(c, vec3(0.02), inEye * pplAA(ir - 0.031));
  c *= 1.0 - 0.28 * inEye * smoothstep(-0.01, 0.03, eq.y); // the upper lid's shadow on the eye
  c = mix(c, vec3(0.97), inEye * pplAA(length(eq - vec2(-0.034, 0.012)) - 0.009) * 0.75);
  float lid = abs(eye + 0.004) - (lashes ? 0.013 : 0.008);
  c = mix(c, vec3(0.05, 0.03, 0.03), pplAA(lid) * step(-0.014, eq.y) * 0.95);
  if (lashes) c = mix(c, vec3(0.04, 0.02, 0.02), pplAA(max(abs(eq.y - 0.022 - eq.x * 0.28) - 0.013, abs(eq.x - 0.146) - 0.028)) * 0.9);
  // a blink: every few seconds the lid comes down for an eighth of a second
  float wink = 3.0 + 3.5 * tic;
  if (mod(pplClock + tic * wink, wink) > wink - 0.13) {
    c = mix(c, base * 0.93, inEye);
    c = mix(c, vec3(0.07, 0.04, 0.03), inEye * pplAA(abs(eq.y + 0.016) - 0.011));
  }
  if (glasses) {
    vec2 gq = p - vec2(0.4, 0.085);
    float sd = pplBox(gq, vec2(0.22, 0.135), 0.05);
    vec3 frame = vec3(0.06, 0.05, 0.05);
    c = mix(c, c * 0.94 + vec3(0.035), pplAA(sd) * 0.7);
    c = mix(c, frame, pplAA(abs(sd) - 0.015));
    c = mix(c, frame, pplAA(max(abs(q.y - 0.12) - 0.014, sx - 0.2)));
    c = mix(c, frame, pplAA(max(abs(q.y - 0.11) - 0.013, 0.62 - sx)));
  }
  return c;
}
// hair: fine light and dark strands that fan out from the crown and hang straight down, a little darker underneath
vec3 pplHair(vec3 base, vec3 rest) {
  vec3 q = (rest - vec3(${HEAD_C.join(', ')})) / vec3(${HEAD_R.join(', ')});
  float a = atan(q.x, q.z + 0.0001);
  float s = 0.5 * sin(a * 34.0 + sin(q.y * 26.0) * 0.6) + 0.5 * sin(a * 71.0 + q.y * 14.0);
  float under = smoothstep(-1.4, 0.2, q.y);
  float sheen = smoothstep(0.55, 1.0, q.y) * 0.08;
  return base * (0.9 + 0.1 * s) * (0.8 + 0.2 * under) + sheen;
}
// What is worn over a shirt, painted on the torso so that it sits on every build: 7 the waistcoat of a dealer or a waiter (the sleeves are the shirt's,
// which the crowd's vertex shader sees to), 8 a suit jacket, with a tie on two in three. coat and shirt: the person's two colours.
vec3 pplSuit(vec3 coat, vec3 shirt, vec3 rest, float kind, float seed, bool arm) {
  float ax = abs(rest.x), y = rest.y;
  bool front = rest.z > 0.0;
  vec3 seam = coat * 0.5 + 0.012; // (lifted, so that it shows on black too)
  vec3 lit = coat * 1.25 + 0.012;
  // the shirt: its placket and buttons
  vec3 linen = shirt * (1.0 - 0.14 * pplAA(abs(ax - 0.011) - 0.0012));
  linen *= 1.0 - 0.4 * pplAA(length(vec2(rest.x, (fract(y / 0.055) - 0.5) * 0.055)) - 0.0042);
  if (kind < 7.5) {
    if (arm) return coat;
    float hole = ax - 0.148 - 0.06 * smoothstep(1.3, 1.15, y); // the armholes
    if (hole > 0.0) return shirt * (1.0 - 0.3 * pplAA(hole - 0.006));
    float hem = front ? 0.985 - 0.032 * max(0.0, 1.0 - abs(ax - 0.05) / 0.05) : 0.985;
    if (y < hem) return vec3(0.009, 0.0092, 0.0105); // the uniform's trousers
    if (!front) return coat;
    float v = (ax - (y - 1.17) * 0.36) * 0.94;
    if (v < 0.0) return linen * (1.0 - 0.25 * pplAA(-v - 0.005));
    vec3 c = mix(coat, lit, pplAA(v - 0.007));
    c = mix(c, seam, pplAA(abs(v - 0.008) - 0.0012));
    c = mix(c, seam, pplAA(ax - 0.0014) * step(y, 1.17));
    c = mix(c, vec3(0.42), pplAA(length(vec2(rest.x - 0.008, (fract((1.16 - y) / 0.044) - 0.5) * 0.044)) - 0.0052) * step(y, 1.16) * step(0.985, y));
    return mix(c, seam, pplAA(abs(y - 1.065 - (ax - 0.09) * 0.12) - 0.0035) * step(0.058, ax) * step(ax, 0.118));
  }
  if (arm) return y < 0.905 ? shirt : coat;
  if (!front) return mix(coat, seam, pplAA(ax - 0.0014) * step(y, 1.06)); // the vent
  if (y < 1.0 && ax < (1.0 - y) * 0.42) return coat * 0.35; // the fronts fall open below the last button
  float v = (ax - max(0.0, y - 1.13) * 0.27) * 0.965;
  if (v < 0.0) {
    vec3 c = linen;
    if (seed > 0.34) {
      float w = y > 1.415 ? 0.012 : min(0.0095 + (1.415 - y) * 0.09, 0.027);
      float t = floor(fract(seed * 17.3) * 5.0);
      vec3 tie = t < 1.0 ? vec3(0.22, 0.01, 0.02) : t < 2.0 ? vec3(0.015, 0.03, 0.11) : t < 3.0 ? vec3(0.42, 0.27, 0.04) : t < 4.0 ? vec3(0.02, 0.09, 0.06) : vec3(0.03);
      tie *= 1.0 + 0.5 * pplAA(abs(fract((rest.x + y) * 28.0) - 0.5) - 0.13);
      c = mix(shirt, tie, pplAA(ax - w));
    }
    return c * (1.0 - 0.35 * pplAA(-v - 0.006));
  }
  // the lapels, notched under the collar
  float lap = 0.046 * smoothstep(1.13, 1.27, y) * (y > 1.345 ? 0.72 : 1.0);
  vec3 c = coat;
  if (v < lap) c = mix(lit, seam, max(pplAA(abs(v - lap + 0.0015) - 0.0015), pplAA(abs(y - 1.345 + v * 0.35) - 0.0016) * step(0.014, v)));
  c = mix(c, seam, pplAA(ax - 0.0014) * step(y, 1.13));
  c = mix(c, seam * 0.4 + 0.02, pplAA(min(length(vec2(rest.x - 0.009, y - 1.1)), length(vec2(rest.x - 0.009, y - 1.025))) - 0.0075));
  c = mix(c, seam, pplAA(max(abs(ax - 0.108) - 0.036, abs(y - 1.03) - 0.0105) ) * (1.0 - pplAA(max(abs(ax - 0.108) - 0.0345, abs(y - 1.03) - 0.009))));
  return mix(c, shirt, pplAA(max(abs(rest.x - 0.103) - 0.02, abs(y - 1.295) - 0.006)) * step(0.5, fract(seed * 7.7)));
}
vec3 pplPrint(vec3 base, vec3 acc, vec3 rest, float kind) {
  if (kind > 6.5) return pplSuit(base, acc, rest, kind, 0.6, abs(rest.x) > 0.197);
  float k = floor(kind + 0.5);
  if (k < 0.5) return base;
  float ang = atan(rest.x, rest.z);
  vec2 uv = vec2(ang * 0.17, rest.y);
  if (k < 1.5) {
    // Hawaiian: hibiscus flowers and leaves
    vec2 g = uv * vec2(12.0, 12.0) + vec2(0.0, floor(uv.x * 12.0) * 0.5);
    vec2 id = floor(g);
    float h = pplHash(id);
    vec2 f = fract(g) - 0.5 + (vec2(h, pplHash(id + 3.1)) - 0.5) * 0.3;
    float a = atan(f.y, f.x);
    float r = length(f) / (0.65 + 0.5 * h);
    float petal = 0.27 + 0.1 * cos(5.0 * a + h * 6.0);
    float show = step(0.3, h);
    vec3 c = mix(base, mix(acc, acc * vec3(0.8, 0.65, 0.7), step(0.7, h)), pplAA(r - petal) * show);
    c = mix(c, vec3(1.0, 0.92, 0.5), pplAA(r - 0.06) * show);
    vec2 lf = fract(g + 0.5) - 0.5;
    float leaf = pplAA(pplEll(lf, vec2(0.0), vec2(0.28, 0.09)));
    return mix(c, base * vec3(0.45, 0.9, 0.55), leaf * (1.0 - pplAA(r - petal - 0.04) * show) * 0.8);
  }
  if (k < 2.5) return mix(base, acc, pplAA(abs(fract(rest.y * 13.0) - 0.5) - 0.17));
  if (k < 3.5) {
    float a = pplAA(abs(fract(uv.x * 8.0) - 0.5) - 0.14);
    float b = pplAA(abs(fract(uv.y * 8.0) - 0.5) - 0.14);
    return mix(base, acc, clamp(a * 0.55 + b * 0.55, 0.0, 0.85));
  }
  if (k < 4.5) {
    vec2 g = uv * 70.0;
    float s = pplHash(floor(g));
    return base * (0.75 + 0.7 * step(0.55, s)) + acc * 0.25 * step(0.85, s);
  }
  if (k < 5.5) {
    // a sash from the left shoulder to the right hip, across the front
    float d = abs(rest.x * 0.95 - (rest.y - 1.2) * 0.9);
    return mix(base, acc, pplAA(d - 0.035) * step(0.0, rest.z));
  }
  // a chest logo
  float box = max(abs(rest.x) - 0.075, abs(rest.y - 1.29) - 0.05);
  return mix(base, acc, pplAA(box) * step(0.05, rest.z));
}
`;

// ---------------------------------------------------------------- NPC material (skinned, colours baked)
const npcClock = { value: 0 };
/** The clock the lit parts of the street acts blink by (seconds); the crowd system sets it each frame. */
export function setNpcClock(t: number): void {
  npcClock.value = t;
}
let npcMat: THREE.MeshStandardMaterial | null = null;
/** The one material every skinned NPC shares: vertex colours, painted faces and prints. */
export function npcMaterial(): THREE.MeshStandardMaterial {
  if (npcMat) return npcMat;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNpcT = npcClock;
    sh.uniforms.uSightLou = sightLou;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aPaint;\nattribute vec3 aAlt;\nvarying vec3 vRest;\nvarying vec4 vPaint;\nvarying vec3 vAlt;\nvarying float vShown;\n' + SIGHT_GLSL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShown = pplShown(' + cameraRel('vec3(0.0)') + ');\nvRest = position;\nvPaint = aPaint;\nvAlt = aAlt;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNpcT;\nvarying float vShown;\nvarying vec3 vRest;\nvarying vec4 vPaint;\nvarying vec3 vAlt;\n' + PEOPLE_GLSL)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (vShown < 0.97 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vShown) discard;
        pplClock = uNpcT;
        if (vPaint.x > 0.5 && vPaint.x < 1.5) diffuseColor.rgb = pplFace(diffuseColor.rgb, vRest, vAlt, vPaint.y);
        else if (vPaint.x > 2.5 && vPaint.x < 3.5) diffuseColor.rgb = pplHair(diffuseColor.rgb, vRest);
        else if (vPaint.x > 1.5 && vPaint.x < 2.5) diffuseColor.rgb = pplPrint(diffuseColor.rgb, vAlt, vRest, vPaint.y);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (vPaint.x > 3.5) {
          // a lit part (the robot's lamps): it glows by its own colour and blinks in the pattern vPaint.y names
          float k = vPaint.y;
          float lit = 1.0;
          if (k < 0.5) lit = 0.75 + 0.25 * sin(uNpcT * 3.0); // a glow that breathes
          else if (k < 1.5) lit = step(fract(uNpcT * 1.1), 0.35); // one slow flash
          else if (k < 2.5) lit = step(fract(uNpcT * 1.4 - floor(vRest.x * 14.0) * 0.25), 0.3); // a row of lamps chasing
          else lit = step(0.55, fract(uNpcT * 1.9)); // on and off
          diffuseColor.rgb *= mix(0.3, 1.0, lit);
          totalEmissiveRadiance += diffuseColor.rgb * lit * 1.4;
        }`
      );
  };
  m.customProgramCacheKey = () => 'pplNpc';
  npcMat = m;
  return m;
}

// ---------------------------------------------------------------- crowd material (instanced, posed in the vertex shader)
const J = (i: number) => `vec3(${JOINT[i].map((v) => v.toFixed(4)).join(', ')})`;
/**
 * Per-instance attributes the crowd material reads:
 * - iColA (skin, top, bottom, hair) and iColB.xy (accessory, shoes): sRGB hex packed into floats (`packHex`);
 * - iColB.z = build (0.9 slim … 1.3 heavy), iColB.w = shirt print (PRINT);
 * - iStyle.x = option bits (OPT), iStyle.y = face style bits (FACE), iStyle.z = a head turn (radians from straight
 *   ahead, 0 = the idle glances), iStyle.w = a flinch 0…1 (or, while down, 0 = fell backward / 1 = fell forward);
 * - iAnim = (stride phase, walk amount 0 = standing … 1 = a stroll … 2 = a run, pose, seed + fade level).
 *   Poses: 0 arms free, 1 looking at a phone, 2 filming with the phone up, 3 hands in pockets, 4 seated,
 *   20 + t = knocked down t seconds ago (falls, lies, gets up). The seed is the fraction; the integer part is a
 *   dither fade (0 = fully there, 1…8 = that many ninths visible), so people can arrive and leave without a pop.
 *   More poses (5…19, see POSE): talk, photo, posing, gawking, a call, a sip, leaning, a wave, holding hands, pushing a
 *   stroller, towing a suitcase, holding a parasol or paddle up, jumping for joy.
 * - iExtra = (kid 0 adult … 1 toddler: the head grows to a child's proportions, the instance scale does the height;
 *   the prop they carry (PROP, 0 none); the side their partner is on for the talk and hand-hold poses: +1 left, -1 right,
 *   0 both or neither; the crowd's night 0 day … 1 night, which decides how many wear a hoodie). A geometry without the attribute reads (0, 0, 0, 1): an adult carrying nothing, at night.
 * The pose math matches `poseRig` in npcs.ts.
 */

// ---------------------------------------------------------------- print atlas
/**
 * The print atlas: one 1024 x 1024 single-channel texture (1 MB, 1.33 MB with its mip chain) holding 16 tiles of masks, 256 px apart
 * with 8 px of the pattern's own continuation around each (so mip levels up to 3 never bleed into the next tile). A tile is a
 * mask the crowd shader colours with the person's two colours: 0 hibiscus flowers, 1 leaves, 2 flower hearts, 3 and 4 the
 * horizontal and vertical bands of a plaid, 5 sequins, 6 to 12 chest graphics (star, wave, sun, palm, bolt, heart, flame), 14 the
 * weave of the cloth itself. Painted once from a canvas when the crowd material first compiles.
 */
const ATLAS = 1024;
const ATLAS_TILE = 256;
const ATLAS_PAD = 8;
const ATLAS_IN = ATLAS_TILE - 2 * ATLAS_PAD;
function paintPrintAtlas(): { tex: THREE.DataTexture; mean: number[] } | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = ATLAS;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ATLAS, ATLAS);
  let seed = 7;
  const rnd = (): number => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const grey = (v: number): string => 'rgb(' + Math.round(v * 255) + ',' + Math.round(v * 255) + ',' + Math.round(v * 255) + ')';
  const tile = (idx: number, tiled: boolean, draw: (c: CanvasRenderingContext2D, n: number) => void): void => {
    const t = document.createElement('canvas');
    t.width = t.height = ATLAS_IN;
    const c = t.getContext('2d')!;
    c.fillStyle = '#000';
    c.fillRect(0, 0, ATLAS_IN, ATLAS_IN);
    for (const dx of tiled ? [-ATLAS_IN, 0, ATLAS_IN] : [0]) {
      for (const dy of tiled ? [-ATLAS_IN, 0, ATLAS_IN] : [0]) {
        c.save();
        c.translate(dx, dy);
        draw(c, ATLAS_IN);
        c.restore();
      }
    }
    const ox = (idx % 4) * ATLAS_TILE + ATLAS_PAD;
    const oy = Math.floor(idx / 4) * ATLAS_TILE + ATLAS_PAD;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox - ATLAS_PAD, oy - ATLAS_PAD, ATLAS_IN + 2 * ATLAS_PAD, ATLAS_IN + 2 * ATLAS_PAD);
    ctx.clip();
    ctx.translate(ox, oy);
    ctx.fillStyle = ctx.createPattern(t, 'repeat')!;
    ctx.fillRect(-ATLAS_PAD, -ATLAS_PAD, ATLAS_IN + 2 * ATLAS_PAD, ATLAS_IN + 2 * ATLAS_PAD);
    ctx.restore();
  };
  // flower sites shared by the flowers, their hearts and (offset) the leaves: a 2 x 2 spread, jittered
  const sites: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 4; i++) sites.push([(i % 2) * 120 + 60 + (rnd() - 0.5) * 30, Math.floor(i / 2) * 120 + 60 + (rnd() - 0.5) * 30, 0.8 + rnd() * 0.4, rnd() * 6.28]);
  tile(0, true, (c) => {
    for (const [x, y, sc, rot] of sites) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(sc, sc);
      c.fillStyle = grey(1);
      for (let k = 0; k < 5; k++) {
        c.save();
        c.rotate((k * Math.PI * 2) / 5);
        c.beginPath();
        c.ellipse(0, -25, 21, 29, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      c.restore();
    }
  });
  tile(1, true, (c) => {
    for (let i = 0; i < 5; i++) {
      const x = rnd() * 240;
      const y = rnd() * 240;
      const rot = rnd() * 6.28;
      const len = 46 + rnd() * 30;
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.fillStyle = grey(0.6);
      c.beginPath();
      c.moveTo(0, -len);
      c.quadraticCurveTo(26, -len * 0.2, 0, len);
      c.quadraticCurveTo(-26, -len * 0.2, 0, -len);
      c.fill();
      c.strokeStyle = grey(1);
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(0, -len * 0.9);
      c.lineTo(0, len * 0.9);
      for (let v = -2; v <= 2; v++) {
        if (!v) continue;
        c.moveTo(0, v * len * 0.3);
        c.lineTo(15, v * len * 0.3 - 11);
        c.moveTo(0, v * len * 0.3);
        c.lineTo(-15, v * len * 0.3 - 11);
      }
      c.stroke();
      c.restore();
    }
  });
  tile(2, true, (c) => {
    for (const [x, y, sc, rot] of sites) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(sc, sc);
      c.fillStyle = grey(1);
      c.beginPath();
      c.arc(0, 0, 6, 0, Math.PI * 2);
      c.fill();
      for (let k = 0; k < 5; k++) {
        c.beginPath();
        c.arc(Math.cos(k * 1.256) * 12, Math.sin(k * 1.256) * 12, 2.6, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  });
  const bands = (horiz: boolean) => (c: CanvasRenderingContext2D, n: number): void => {
    const rects: Array<[number, number, number]> = [[0, 36, 0.55], [60, 8, 1], [90, 8, 1], [150, 36, 0.55], [210, 8, 1], [228, 4, 0.8]];
    for (const [p, w, v] of rects) {
      c.fillStyle = grey(v);
      if (horiz) c.fillRect(0, p, n, w);
      else c.fillRect(p, 0, w, n);
    }
  };
  tile(3, true, bands(true));
  tile(4, true, bands(false));
  tile(5, true, (c) => {
    // sequins: 12 x 12 discs in offset rows, each a dark rim, a lit face and a glint (flat fills: gradients here cost 300 ms)
    for (let r = 0; r < 12; r++) {
      for (let q = 0; q < 12; q++) {
        const x = q * 20 + (r % 2) * 10 + 10;
        const y = r * 20 + 10;
        c.fillStyle = grey(0.34);
        c.beginPath();
        c.arc(x, y, 9.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = grey(0.62 + rnd() * 0.28);
        c.beginPath();
        c.arc(x - 0.8, y - 0.8, 7.4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = grey(1);
        c.beginPath();
        c.arc(x - 2.6, y - 2.8, 2.5, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  const logo = (idx: number, shape: (c: CanvasRenderingContext2D) => void): void =>
    tile(idx, false, (c, n) => {
      c.save();
      c.translate(n / 2, n / 2);
      c.fillStyle = grey(1);
      c.strokeStyle = grey(1);
      c.lineCap = c.lineJoin = 'round';
      shape(c);
      c.restore();
    });
  logo(6, (c) => {
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 - Math.PI / 2;
      const r = k % 2 ? 36 : 88;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
  });
  logo(7, (c) => {
    c.lineWidth = 17;
    for (let k = -1; k <= 1; k++) {
      c.beginPath();
      c.moveTo(-84, k * 40);
      c.bezierCurveTo(-42, k * 40 - 38, -22, k * 40 + 38, 0, k * 40);
      c.bezierCurveTo(22, k * 40 - 38, 42, k * 40 + 38, 84, k * 40);
      c.stroke();
    }
  });
  logo(8, (c) => {
    c.beginPath();
    c.arc(0, 0, 38, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 12;
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      c.beginPath();
      c.moveTo(Math.cos(a) * 54, Math.sin(a) * 54);
      c.lineTo(Math.cos(a) * 88, Math.sin(a) * 88);
      c.stroke();
    }
  });
  logo(9, (c) => {
    c.lineWidth = 16;
    c.beginPath();
    c.moveTo(-8, 84);
    c.quadraticCurveTo(10, 10, 6, -42);
    c.stroke();
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.62;
      c.beginPath();
      c.moveTo(6, -42);
      c.quadraticCurveTo(6 + Math.cos(a) * 36, -42 + Math.sin(a) * 36 - 18, 6 + Math.cos(a) * 80, -42 + Math.sin(a) * 80 + 14);
      c.lineWidth = 15;
      c.stroke();
    }
  });
  logo(10, (c) => {
    c.beginPath();
    c.moveTo(18, -92);
    c.lineTo(-40, 8);
    c.lineTo(-4, 8);
    c.lineTo(-22, 92);
    c.lineTo(44, -22);
    c.lineTo(6, -22);
    c.closePath();
    c.fill();
  });
  logo(11, (c) => {
    c.beginPath();
    c.moveTo(0, 80);
    c.bezierCurveTo(-120, -10, -50, -60, 0, -22);
    c.bezierCurveTo(50, -60, 120, -10, 0, 80);
    c.fill();
  });
  logo(12, (c) => {
    c.beginPath();
    c.moveTo(0, 90);
    c.bezierCurveTo(-70, 70, -62, 10, -24, -22);
    c.bezierCurveTo(-30, 30, -4, 20, -6, -20);
    c.bezierCurveTo(-4, -50, 16, -66, 20, -92);
    c.bezierCurveTo(52, -50, 76, 20, 54, 56);
    c.bezierCurveTo(44, 78, 22, 88, 0, 90);
    c.fill();
  });
  tile(14, true, (c, n) => {
    // the weave: a fine diagonal twill with a little irregularity
    c.lineWidth = 2.2;
    for (let k = -n; k <= n * 2; k += 8) {
      c.strokeStyle = grey(0.62 + rnd() * 0.3);
      c.beginPath();
      c.moveTo(k, 0);
      c.lineTo(k - n, n);
      c.stroke();
    }
    for (let i = 0; i < 400; i++) {
      c.fillStyle = grey(0.25 + rnd() * 0.5);
      c.fillRect(Math.floor(rnd() * 60) * 4, Math.floor(rnd() * 60) * 4, 3, 3);
    }
  });
  const px = ctx.getImageData(0, 0, ATLAS, ATLAS).data;
  const data = new Uint8Array(ATLAS * ATLAS);
  for (let i = 0; i < data.length; i++) data[i] = px[i * 4]!;
  const mean: number[] = [];
  for (let t = 0; t < 16; t++) {
    let sum = 0;
    const ox = (t % 4) * ATLAS_TILE + ATLAS_PAD;
    const oy = Math.floor(t / 4) * ATLAS_TILE + ATLAS_PAD;
    for (let y = 0; y < ATLAS_IN; y += 3) for (let x = 0; x < ATLAS_IN; x += 3) sum += data[(oy + y) * ATLAS + ox + x]!;
    mean.push(sum / (Math.ceil(ATLAS_IN / 3) ** 2 * 255));
  }
  const tex = new THREE.DataTexture(data, ATLAS, ATLAS, THREE.RedFormat, THREE.UnsignedByteType);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.needsUpdate = true;
  return { tex, mean };
}

/** The print code the crowd fragment adds when the atlas exists: tiles sampled at a chosen mip, faded to the tile's mean past about 8 m. */
const CROWD_PRINT_GLSL = /* glsl */ `
uniform sampler2D uPrintAtlas;
uniform float uPrintMean[16];
float pplTile(int idx, vec2 p, bool tiled) {
  vec2 dx = dFdx(p);
  vec2 dy = dFdy(p);
  float lodRaw = log2(max(max(length(dx), length(dy)), 1e-5) * ${ATLAS_IN}.0);
  float lod = clamp(lodRaw, 0.0, 3.0);
  vec2 f = tiled ? fract(p) : clamp(p, 0.0, 1.0);
  vec2 cell = vec2(float(idx - (idx / 4) * 4), float(idx / 4));
  float v = textureLod(uPrintAtlas, (cell * ${ATLAS_TILE}.0 + ${ATLAS_PAD}.0 + f * ${ATLAS_IN}.0) / ${ATLAS}.0, lod).r;
  return mix(v, uPrintMean[idx], smoothstep(2.4, 4.4, lodRaw));
}
vec3 pplPrintA(vec3 base, vec3 acc, vec3 rest, float kind, float seed) {
  float k = floor(kind + 0.5);
  if (k < 0.5) return base;
  float ang = atan(rest.x, rest.z);
  vec2 uv = vec2(ang * 0.17, rest.y);
  if (k < 1.5) {
    vec2 p = uv / 0.24;
    float fl = pplTile(0, p, true);
    float lf = pplTile(1, p + vec2(0.37, 0.21), true);
    float ce = pplTile(2, p, true);
    vec3 leafC = base * vec3(0.45, 0.9, 0.55);
    vec3 c = mix(base, leafC, smoothstep(0.22, 0.34, lf) * 0.85);
    c = mix(c, leafC * 0.72, smoothstep(0.82, 0.94, lf) * 0.8);
    vec3 petal = mix(acc, acc * vec3(0.8, 0.65, 0.7), step(0.7, seed));
    c = mix(c, petal, smoothstep(0.35, 0.5, fl));
    return mix(c, vec3(1.0, 0.92, 0.5), smoothstep(0.4, 0.6, ce));
  }
  if (k < 2.5) return mix(base, acc, pplAA(abs(fract(rest.y * 13.0) - 0.5) - 0.17));
  if (k < 3.5) {
    vec2 p = uv / 0.125;
    float h = pplTile(3, p, true);
    float v = pplTile(4, p, true);
    return mix(base, acc, clamp(h * 0.62 + v * 0.62, 0.0, 0.9)) * (1.0 - 0.18 * h * v);
  }
  if (k < 4.5) {
    float s = pplTile(5, uv / 0.15, true);
    return base * (0.4 + 1.1 * s) + acc * 0.7 * smoothstep(0.55, 1.0, s);
  }
  if (k < 5.5) {
    float d = abs(rest.x * 0.95 - (rest.y - 1.2) * 0.9);
    return mix(base, acc, pplAA(d - 0.035) * step(0.0, rest.z));
  }
  vec2 lp = vec2(rest.x, rest.y - 1.27) / 0.21 + 0.5;
  float lm = pplTile(6 + int(floor(clamp(seed, 0.0, 0.999) * 7.0)), lp, false);
  return mix(base, acc, smoothstep(0.35, 0.55, lm) * step(0.05, rest.z));
}
float pplWeave(vec3 rest, float fab) {
  float ax = fab > 2.5 ? (fab < 3.5 ? sign(rest.x) * 0.093 : 0.0) : (fab > 1.5 ? sign(rest.x) * 0.2 : 0.0);
  float rad = fab > 2.5 ? (fab < 3.5 ? 0.06 : 0.17) : (fab > 1.5 ? 0.05 : 0.17);
  vec2 uv = vec2(atan(rest.x - ax, rest.z) * rad, rest.y) / 0.06;
  return pplTile(14, uv, true) - uPrintMean[14];
}
`;

/**
 * Cloth folds: a height field in metres (a few millimetres) the crowd fragment turns into a bump, so the shading follows the light
 * like real cloth does: a shirt gathers over the belt and pulls from the armpits, a sleeve creases at an elbow that is bent, a
 * trouser leg at a bent knee and at the groin when the thigh lifts, and bunches at the ankle, a skirt pleats. `fo` is vFold
 * (kind, knee/elbow bend, hip/shoulder lift, the person's seed). It fades out with distance: past about 16 m a fold is under a pixel.
 */
const CROWD_FOLD_GLSL = /* glsl */ `
varying vec4 vFold;
varying float vTat;
// Tattoos, on the skin of an arm: kind 1 bands round the forearm, 2 a patterned patch on the upper arm, 3 a dense forearm sleeve,
// 4 two rings round the upper arm. The ink is a dark blue-black laid over the skin tone (it shows less on dark skin, as it does).
vec3 pplTattoo(vec3 skin, vec3 r, float v) {
  float kind = floor(v + 0.01);
  float sd = fract(v + 0.01);
  if (sd > 0.2 && sd < 0.3 && r.x < 0.0) return skin;
  if (sd > 0.45 && sd < 0.55 && r.x > 0.0) return skin;
  float a = atan(r.z, abs(r.x) - 0.2);
  float m = 0.0;
  if (kind < 1.5) m = step(abs(fract((r.y - 0.84) * 21.0) - 0.5), 0.17) * step(0.84, r.y) * step(r.y, 1.04);
  else if (kind < 2.5) {
    // a zigzag armband between two rings
    float zz = abs(fract(a * 1.9099) - 0.5);
    m = max(step(abs(r.y - (1.265 + 0.034 * zz)), 0.0065), max(step(abs(r.y - 1.222), 0.0045), step(abs(r.y - 1.325), 0.0045)));
  }
  else if (kind < 3.5) m = step(0.7, fract(r.y * 31.0 + 0.4 * sin(a * 2.0 + r.y * 17.0))) * step(0.85, r.y) * step(r.y, 1.1);
  else m = max(step(abs(r.y - 1.2), 0.007), step(abs(r.y - 1.238), 0.011));
  return mix(skin, skin * vec3(0.3, 0.34, 0.46), 0.82 * clamp(m, 0.0, 1.0));
}
float pplFoldH(vec3 r, vec4 fo) {
  float k = fo.x;
  float sd = fo.w;
  float x = abs(r.x);
  float front = 0.55 + 0.45 * smoothstep(-0.05, 0.08, r.z);
  float h = 0.0;
  if (k < 1.5) {
    float gather = smoothstep(1.18, 0.97, r.y);
    float f1 = sin((r.y + 0.022 * sin(r.x * 19.0 + sd * 40.0)) * 52.0 + sd * 12.0);
    float drape = sin(r.x * 46.0 + sin(r.y * 7.0 + sd * 9.0) * 1.7 + sd * 20.0);
    float drm = smoothstep(1.4, 1.22, r.y) * smoothstep(0.88, 1.02, r.y);
    float ad = length(vec2(x - 0.19, r.y - 1.31));
    float f2 = sin(atan(r.y - 1.31, x - 0.19) * 3.0 + sd * 20.0 + r.x * 5.0) * smoothstep(0.24, 0.06, ad);
    h = 0.0075 * (0.55 * f1 * gather * front + 0.5 * drape * drm * front + 0.3 * f2 * front);
  } else if (k < 2.5) {
    float ed = (r.y - 1.115) / 0.075;
    float eb = exp(-ed * ed);
    float bend = clamp(fo.y * 0.85, 0.0, 1.0);
    float f = sin(r.y * 95.0 + sd * 10.0 + sin(r.z * 40.0 + r.x * 20.0) * 0.8);
    h = 0.0068 * f * eb * (0.3 + 0.7 * bend);
    h += 0.0055 * sin(r.y * 70.0 + r.z * 25.0 + sd * 8.0) * smoothstep(1.28, 1.4, r.y) * clamp(fo.z * 1.3, 0.25, 1.0);
  } else if (k < 3.5) {
    float kd = (r.y - 0.49) / 0.08;
    float kb = exp(-kd * kd);
    float kn = clamp(fo.y * 1.2, 0.0, 1.0);
    h = 0.0078 * sin(r.y * 88.0 + sd * 9.0 + sin(r.z * 30.0 + r.x * 20.0) * 0.7) * kb * (0.2 + 0.8 * kn);
    h += 0.0055 * sin(r.y * 64.0 + sd * 5.0 + sin(r.x * 34.0 + r.z * 30.0) * 1.6) * smoothstep(0.24, 0.1, r.y) * smoothstep(0.02, 0.07, r.y);
    float gd = length(vec2(x - 0.02, r.y - 0.88));
    h += 0.0068 * sin(atan(r.y - 0.88, x - 0.02) * 8.0 + sd * 20.0) * smoothstep(0.2, 0.05, gd) * clamp(fo.z, 0.2, 1.0);
    h += 0.0016 * sin(atan(r.x - sign(r.x) * 0.093, r.z) * 6.0 + sd * 30.0) * smoothstep(0.3, 0.7, r.y);
  } else {
    h = 0.0045 * sin(atan(r.x, r.z) * 20.0 + sd * 6.28) * smoothstep(1.0, 0.8, r.y);
  }
  return h;
}
vec3 pplBump(vec3 N, float h, vec3 vp) {
  vec3 dpx = dFdx(vp);
  vec3 dpy = dFdy(vp);
  vec3 R1 = cross(dpy, N);
  vec3 R2 = cross(N, dpx);
  float det = dot(dpx, R1);
  vec3 g = sign(det) * (dFdx(h) * R1 + dFdy(h) * R2);
  return normalize(abs(det) * N - g);
}
`;
const CROWD_VERT_HEAD = /* glsl */ `
attribute vec4 aPart;
attribute vec2 aBlend;
attribute float aProp;
attribute vec4 iColA;
attribute vec4 iColB;
attribute vec4 iStyle;
attribute vec4 iAnim;
attribute vec4 iExtra;
uniform float uTime;
varying vec3 vRest;
varying vec4 vPaint;
varying vec3 vAlt;
varying float vEmit;
varying float vCut;
varying vec3 vSkin;
varying vec3 vBot;
varying vec4 vHem;
varying float vFade;
varying vec4 vFold;
varying float vTat;
vec3 pplUnpack(float f) {
  float v = floor(f + 0.5);
  vec3 s = vec3(floor(v / 65536.0), mod(floor(v / 256.0), 256.0), mod(v, 256.0)) / 255.0;
  return mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s));
}
mat3 pplRX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 pplRY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 pplRZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
bool pplOn(float id) { int b = int(id + 0.5) - 1; return ((int(iStyle.x + 0.5) >> b) & 1) == 1; }
// the animation of the moment, worked out once per vertex and then applied by each bone the vertex follows
float tL, tR, kL, kR, aLx, aRx, aLz, aRz, fL, fR, twist, roll, sway, bob, lean, ctw, croll, hy, hx, fa, fdrop;
// each person's own way of walking and standing is seeded by their colours (nothing extra to upload; salt 3.7, the tailoring's is 7.1)
float pplGaitHash() {
  return fract(sin(iColA.y * 0.0000713 + iColA.z * 0.0001129 + iColA.x * 0.0000391 + 3.7) * 43758.5453);
}
// a hoodie (hood down) on some of the long-sleeved in a plain shirt or one with a logo (a print would stop at the hood), not in a jacket:
// three in ten of them in the heat of the day, more than eight in ten at night (iExtra.w is the crowd's night, 0 day … 1 night). Returns how far
// the hood is grown (0 none … 1 all of it), so it swells in over a few percent of night instead of popping on.
float pplHood() {
  if (!pplOn(${OPT.armLong}.0) || pplOn(${OPT.jacket}.0) || (iColB.w > 0.5 && iColB.w < 5.5)) return 0.0;
  float want = mix(0.3, 0.85, clamp(iExtra.w, 0.0, 1.0));
  return clamp((want - fract(pplGaitHash() * 317.9 + 0.43)) / 0.1, 0.0, 1.0);
}
// a night out: some of the bright tops are dark ones at night (dressier, the same lean as the hoodies' own): about a third of them by midnight,
// picked by the person's own hash and darkened a few percent of night at a time, so nobody changes colour in one frame. Not children, jackets and
// waistcoats (uniforms stay as issued), sequins or sashes. Rooms never set iExtra.w, so nobody indoors changes.
vec3 pplNightTop(vec3 c) {
  if (iExtra.x > 0.001 || pplOn(${OPT.jacket}.0) || (iColB.w > 3.5 && iColB.w < 5.5)) return c;
  vec3 g = pow(c, vec3(0.4545));
  float mx = max(g.r, max(g.g, g.b));
  float vivid = smoothstep(0.45, 0.6, (mx - min(g.r, min(g.g, g.b))) / max(mx, 0.001)) * smoothstep(0.45, 0.62, mx);
  float want = 0.45 * clamp(iExtra.w, 0.0, 1.0);
  return mix(c, c * 0.16, vivid * clamp((want - fract(pplGaitHash() * 173.3 + 0.61)) / 0.1, 0.0, 1.0));
}
void pplAnim() {
  float kid = iExtra.x;
  // the stride (phase, amount) and the idle weight shift
  float ph = iAnim.x;
  float w = iAnim.y;
  float pose = iAnim.z;
  if (iExtra.y > 7.5 && iExtra.y < 9.5 && pose < 19.5) pose = 17.0; // a parasol or a paddle is always held up
  float seed = fract(iAnim.w);
  float s = sin(ph);
  float c = cos(ph);
  float idle = 1.0 - clamp(w * 3.0, 0.0, 1.0);
  float ws = sin(uTime * 0.5 + seed * 17.0);
  float sk = (pplOn(${OPT.skirt}.0) || pplOn(${OPT.dress}.0)) ? 0.8 : 1.0; // a skirt shortens the stride (the legs went through it)
  // their own gait: how big the arm swing, how high the knees lift, how far the hips and shoulders turn, upright or plodding, a long or short stride
  float gh = pplGaitHash();
  float gArm = 0.45 + 0.85 * fract(gh * 13.7 + 0.21);
  float gKnee = 0.8 + 0.4 * fract(gh * 29.3 + 0.67);
  float gHip = 0.6 + 0.9 * fract(gh * 47.9 + 0.41);
  float gLean = 0.5 + 1.1 * fract(gh * 71.1 + 0.13);
  float gLen = 0.9 + 0.2 * fract(gh * 103.3 + 0.55);
  float gSt = fract(gh * 157.7 + 0.31);
  float gSt2 = fract(gh * 211.3 + 0.77);
  tL = -0.44 * w * s * sk * gLen;
  tR = 0.44 * w * s * sk * gLen;
  kL = w * (0.06 + 0.8 * gKnee * pow(max(c, 0.0), 2.0)) + idle * 0.16 * max(-ws, 0.0);
  kR = w * (0.06 + 0.8 * gKnee * pow(max(-c, 0.0), 2.0)) + idle * 0.16 * max(ws, 0.0);
  tL -= idle * 0.08 * max(-ws, 0.0);
  tR -= idle * 0.08 * max(ws, 0.0);
  {
    // nobody stands with locked knees: a soft bend in both, the thigh coming forward to keep the foot under the hip
    float soft = 0.1 * idle * (0.8 + 0.4 * fract(seed * 23.0));
    kL += soft;
    kR += soft * 0.85;
    tL -= soft * 0.5;
    tR -= soft * 0.42;
  }
  aLx = 0.36 * w * s * gArm;
  aRx = -0.36 * w * s * gArm;
  aLz = 0.07 + idle * 0.02;
  aRz = -0.07 - idle * 0.02;
  fL = -0.15 - 0.32 * w * gArm * max(-s, 0.0);
  fR = -0.15 - 0.32 * w * gArm * max(s, 0.0);
  twist = -0.1 * w * s * gHip;
  roll = -0.045 * w * c * gHip + idle * 0.05 * ws;
  sway = idle * 0.022 * ws;
  bob = w * (0.022 * abs(c) - 0.011);
  lean = (0.05 * w + 0.06 * max(w - 1.2, 0.0)) * gLean;
  ctw = 0.17 * w * s * gHip;
  croll = 0.035 * w * c * gHip - idle * 0.035 * ws;
  hy = -0.08 * w * s + idle * 0.5 * sin(uTime * 0.21 + seed * 9.0) * smoothstep(0.1, 0.7, sin(uTime * 0.13 + seed * 3.0));
  hx = 0.0;
  if (pose > 0.5 && pose < 1.5) { aRx = -0.62; aRz = -0.14; fR = -1.45; hx = 0.38; hy *= 0.2; aLx *= 0.6; }
  else if (pose > 1.5 && pose < 2.5) { aRx = -1.3; aRz = -0.18; fR = -0.5; hx = -0.06; hy *= 0.2; }
  else if (pose > 2.5 && pose < 3.5) { aLx = 0.12 + aLx * 0.3; aRx = 0.12 + aRx * 0.3; fL = -0.45; fR = -0.45; aLz = 0.05; aRz = -0.05; }
  else if (pose > 3.5 && pose < 4.5) {
    // seated at a slot or a table: thighs forward, shins down, hands out in front, a little lower and leaning in
    tL = -1.5; tR = -1.5; kL = 1.45; kR = 1.5; aLx = -0.5; aRx = -0.55; fL = -0.8; fR = -0.7; aLz = 0.1; aRz = -0.1;
    roll *= 0.3; sway = 0.0; bob = -0.15; lean = 0.12; croll *= 0.4;
  } else if (pose > 4.5 && pose < 19.5) {
    int pk = int(pose + 0.5);
    float side = iExtra.z;
    float g1 = sin(uTime * 2.4 + seed * 19.0);
    float g2 = sin(uTime * 1.9 + seed * 7.0);
    float talk = smoothstep(-0.3, 0.4, sin(uTime * 0.55 + seed * 31.0));
    if (pk == 5) {
      // talking: the right hand gestures, the head turns to the partner now and then
      aRx = mix(aRx, -0.5 + 0.3 * g1, talk);
      fR = mix(fR, -1.15 + 0.45 * g2, talk);
      aRz = mix(aRz, -0.2, talk);
      hy = mix(hy, side * (0.5 + 0.12 * g2), smoothstep(-0.2, 0.5, sin(uTime * 0.37 + seed * 13.0)));
      hx = -0.04 * talk * g1;
    } else if (pk == 6) {
      // both hands up with a phone or a camera
      aLx = -1.2; aRx = -1.2; aLz = 0.12; aRz = -0.12; fL = -1.25; fR = -1.25; hx = -0.05; hy *= 0.2; lean = 0.02;
    } else if (pk == 7) {
      // posing for the picture: one arm up in a wave or a V, the head tilted
      aRx = -0.1; aRz = -2.5; fR = -0.25 - 0.2 * max(g1, 0.0); aLx *= 0.3; fL = -0.3; croll = 0.1; hy *= 0.2;
    } else if (pk == 8) {
      // gawking up at a tower and pointing at it
      hx = -0.5; hy = 0.5 * sin(uTime * 0.4 + seed * 5.0); aRx = -2.0 + 0.08 * g1; aRz = -0.1; fR = -0.1; lean = -0.05;
    } else if (pk == 10) {
      // on a call: the phone at the ear
      aRx = -0.35; aRz = -0.28; fR = -2.35; hx = 0.03; hy = -0.12; aLx *= 0.4;
    } else if (pk == 11) {
      // a sip now and then
      float sip = smoothstep(0.5, 0.9, sin(uTime * 0.45 + seed * 11.0));
      aRx = mix(-0.1, -0.5, sip); fR = mix(-0.45, -2.1, sip); hx = -0.15 * sip; aRz = -0.08;
    } else if (pk == 12) {
      // leaning on a rail on both forearms
      lean = 0.3; aLx = -0.95; aRx = -0.95; fL = -0.35; fR = -0.35; hx = 0.1; aLz = 0.1; aRz = -0.1;
    } else if (pk == 13) {
      // holding hands: an adult's arm out to the partner, a child's up to them (side: +1 left, -1 right, 0 both)
      bool hL = side > -0.5;
      bool hR = side < 0.5;
      float up = kid > 0.05 ? 1.0 : 0.0;
      if (hL) { aLx = mix(0.12, -0.15, up); aLz = mix(0.3, 1.1, up); fL = -0.1; }
      if (hR) { aRx = mix(0.12, -0.15, up); aRz = -mix(0.3, 1.1, up); fR = -0.1; }
    } else if (pk == 14) {
      // a wave
      aRx = -0.05; aRz = -2.75; fR = -0.25 + 0.55 * sin(uTime * 10.0 + seed * 6.0); hy *= 0.3;
    } else if (pk == 15) {
      // pushing a stroller: both hands forward on the handle
      aLx = -0.85; aRx = -0.85; fL = -0.25; fR = -0.25; aLz = 0.08; aRz = -0.08; lean = 0.1; ctw = 0.0;
    } else if (pk == 16) {
      // towing a suitcase: the right hand holds the handle
      aRx = 0.0; fR = -0.05; aRz = -0.07;
    } else if (pk == 17) {
      // holding a parasol or a guide's paddle up in the right hand
      aRx = -0.5; fR = -2.6; aRz = -0.14;
    } else if (pk == 18) {
      // jumping for joy, arms up
      float jy = sin(uTime * 7.0 + seed * 4.0);
      aLx = -2.4 + 0.3 * jy; aRx = -2.4 - 0.3 * jy; aLz = 0.3; aRz = -0.3; fL = -0.2; fR = -0.2;
      bob = 0.06 * abs(jy); hx = -0.15;
    }
  }
  // free hands: about one walker in seven has them in the pockets; the idle have an easy stance of their own
  if (pose < 0.5 && iExtra.y < 0.5) {
    if (w > 0.25) {
      if (gSt < 0.14) { aLx = 0.12 + aLx * 0.3; aRx = 0.12 + aRx * 0.3; fL = -0.45; fR = -0.45; aLz = 0.05; aRz = -0.05; }
    } else {
      float sd = gSt < 0.5 ? -1.0 : 1.0; // which leg takes the weight
      float rest = idle * smoothstep(0.0, 0.4, 0.4 - w);
      roll += rest * 0.04 * sd;
      if (sd > 0.0) { kR += rest * 0.16; tR -= rest * 0.1; } else { kL += rest * 0.16; tL -= rest * 0.1; }
      if (gSt2 < 0.18) { aLx = mix(aLx, 0.12, rest); aRx = mix(aRx, 0.12, rest); fL = mix(fL, -0.45, rest); fR = mix(fR, -0.45, rest); aLz = mix(aLz, 0.05, rest); aRz = mix(aRz, -0.05, rest); }
      else if (gSt2 < 0.38) { aLx = mix(aLx, -0.3, rest); aRx = mix(aRx, -0.3, rest); aLz = mix(aLz, -0.18, rest); aRz = mix(aRz, 0.18, rest); fL = mix(fL, -2.1, rest); fR = mix(fR, -2.1, rest); }
      else if (gSt2 < 0.54) { aRx = mix(aRx, 0.45, rest); aRz = mix(aRz, -0.55, rest); fR = mix(fR, -1.45, rest); }
      else if (gSt2 < 0.7) { aLx = mix(aLx, 0.5, rest); aRx = mix(aRx, 0.5, rest); fL = mix(fL, -0.45, rest); fR = mix(fR, -0.45, rest); aLz = mix(aLz, -0.06, rest); aRz = mix(aRz, 0.06, rest); }
    }
  }
  // reactions (streetCrowd.ts): a head turn toward something, a flinch, and the fall
  fa = 0.0;
  fdrop = 0.0;
  if (pose < 20.0) {
    float st = iStyle.w;
    if (st > 0.002) {
      // flinch: hands up, a hunch, knees give a little
      aLx = mix(aLx, -1.15, st); aRx = mix(aRx, -1.25, st);
      aLz = mix(aLz, 0.42, st); aRz = mix(aRz, -0.42, st);
      fL = mix(fL, -1.5, st); fR = mix(fR, -1.6, st);
      lean = mix(lean, -0.16, st);
      hx = mix(hx, -0.12, st);
      bob -= 0.04 * st;
      kL += 0.3 * st; kR += 0.3 * st;
      tL -= 0.2 * st; tR -= 0.2 * st;
    }
    if (abs(iStyle.z) > 0.0005) hy = iStyle.z;
  } else {
    // knocked down: arms fly up, a fall about the hips (on the back, or onto hands and knees), a moment on the ground,
    // then a sit-up or a push-up and back on their feet
    float ft = pose - 20.0;
    bool fwd = iStyle.w > 0.5;
    float fall = smoothstep(0.0, 0.4, ft);
    float gu = smoothstep(2.7, 3.9, ft);
    float s1 = smoothstep(0.0, 0.5, gu);
    float s2 = smoothstep(0.45, 1.0, gu);
    float lie = fall * (1.0 - s2);
    float flail = sin(ft * 17.0 + seed * 6.0) * (1.0 - smoothstep(0.3, 0.9, ft));
    float up = smoothstep(0.0, 0.14, ft) * (1.0 - smoothstep(0.3, 0.55, ft));
    float py;
    float armX;
    float armZ;
    float legT;
    float legK;
    if (!fwd) {
      fa = mix(-1.45, -0.2, s1) * lie;
      py = mix(mix(0.96, mix(0.14, 0.2, s1), fall), 0.96, s2);
      legT = mix(-1.0, -1.9, s1); legK = mix(1.65, 2.0, s1);
      armX = mix(-0.5, 0.5, s1); armZ = mix(1.0, 0.25, s1);
      hx = mix(hx, -0.3, lie);
    } else {
      fa = mix(1.25, 0.45, s1) * lie;
      py = mix(mix(0.96, mix(0.47, 0.62, s1), fall), 0.96, s2);
      legT = -fa; legK = 1.5;
      armX = -fa; armZ = 0.14;
      hx = mix(hx, -fa * 0.85, lie);
    }
    fdrop = py - 0.96;
    tL = mix(tL, legT + 0.3 * flail * (1.0 - fall), lie); tR = mix(tR, legT - 0.3 * flail * (1.0 - fall), lie);
    kL = mix(kL, legK, lie); kR = mix(kR, legK, lie);
    aLx = mix(aLx, mix(armX, -2.0 + flail * 0.7, up), lie); aRx = mix(aRx, mix(armX, -2.0 - flail * 0.7, up), lie);
    aLz = mix(aLz, armZ + 0.25 * up, lie); aRz = mix(aRz, -armZ - 0.25 * up, lie);
    fL = mix(fL, -0.35, lie); fR = mix(fR, -0.35, lie);
    roll *= 1.0 - lie; sway *= 1.0 - lie; twist *= 1.0 - lie; ctw *= 1.0 - lie; croll *= 1.0 - lie;
    bob *= 1.0 - lie; lean = mix(lean, 0.0, lie);
  }
}
// A person's own physique (the kind of body, not only how heavy), from a hash of their colours like the tailoring (so no roll of the
// crowd's look moves): a = (shoulders, waist, hips, neck) and c = (arms, legs, jaw, gym), each 1.0 where the build alone puts them.
// Men run lean, regular, athletic (broad shoulders, narrow waist), gym (thick neck and traps, big arms, a wide jaw) and soft (a rounder
// middle); women run slim, hourglass, pear, athletic and apple. A heavy build never draws lean, a slight one never draws gym.
void pplBody(out vec4 a, out vec4 c) {
  a = vec4(1.0);
  c = vec4(1.0);
  if (iExtra.x > 0.001) return;
  float f0 = fract(sin(iColA.y * 0.0000611 + iColA.z * 0.0001303 + iColA.x * 0.0000457 + 13.7) * 43758.5453);
  float j1 = (fract(f0 * 211.3 + 0.37) - 0.5) * 0.06;
  float j2 = (fract(f0 * 397.1 + 0.61) - 0.5) * 0.06;
  float j3 = (fract(f0 * 571.9 + 0.13) - 0.5) * 0.06;
  float h = iColB.z;
  float wide = fract(f0 * 131.7 + 0.29);
  if (pplOn(${OPT.torsoF}.0)) {
    float k = f0;
    if (h > 1.22 && k < 0.24) k += 0.24;
    if (k < 0.24) { a = vec4(0.96, 0.95, 0.97, 0.93); c = vec4(0.9, 0.92, 0.97, 0.0); }
    else if (k < 0.48) { a = vec4(1.0, 0.87, 1.12, 0.98); c = vec4(1.0, 1.04, 1.0, 0.0); }
    else if (k < 0.66) { a = vec4(0.95, 0.96, 1.2, 0.98); c = vec4(1.0, 1.14, 1.0, 0.0); }
    else if (k < 0.86) { a = vec4(1.05, 1.0, 1.0, 1.04); c = vec4(1.08, 1.04, 1.0, 0.0); }
    else { a = vec4(1.0, 1.1, 1.02, 1.0); c = vec4(1.04, 1.0, 1.0, 0.0); }
  } else {
    float k = f0;
    if (h > 1.22 && k < 0.22) k += 0.22;
    if (h < 1.0 && k > 0.77 && k < 0.85) k -= 0.1;
    if (k < 0.22) { a = vec4(0.96, 0.95, 0.98, 0.92); c = vec4(0.9, 0.94, 0.97, 0.0); }
    else if (k < 0.55) { a = vec4(1.0); c = vec4(1.0, 1.0, 1.0, 0.0); }
    else if (k < 0.77) { a = vec4(1.11, 0.94, 0.98, 1.08); c = vec4(1.15, 1.05, 1.0, 0.0); }
    else if (k < 0.85) { a = vec4(1.2, 1.0, 1.0, 1.38); c = vec4(1.4, 1.14, 1.12, 1.0); }
    else { a = vec4(0.98, 1.09, 1.04, 1.04); c = vec4(1.0, 1.0, 1.0, 0.0); }
  }
  // the ends of the range: about one in thirteen is long and lanky, one in ten much bigger round the middle or the hips
  bool fw = pplOn(${OPT.torsoF}.0);
  if (h < 1.12 && f0 < (fw ? 0.24 : 0.22) && wide < 0.35) { a = vec4(0.91, 0.89, 0.93, 0.86); c = vec4(0.81, 0.85, 0.93, 0.0); }
  else if (fw && f0 >= 0.48 && f0 < 0.66 && wide < 0.4) { a = vec4(1.0, 1.2, 1.32, 1.0); c = vec4(1.18, 1.27, 1.1, 0.0); }
  else if (f0 >= (fw ? 0.86 : 0.85) && wide < 0.55) { a = fw ? vec4(1.03, 1.27, 1.18, 1.0) : vec4(1.07, 1.3, 1.14, 1.1); c = vec4(1.2, 1.17, 1.08, 0.0); }
  a.xyz += vec3(j1, j2, j3);
  c.xy += vec2(j2, j3);
}
// Who wears what, from a hash of their colours (no random draws): x = a chain and pendant, y = hoop earrings, z = studs, w = silver, not gold.
// About one man in eight and one woman in four wears a chain, one in thirty men and a quarter of women hoops, one in fourteen men and
// a quarter of women studs (never hoops and studs together). Nobody under a teenager's height (iExtra.x) wears any.
vec4 pplJewel() {
  if (iExtra.x > 0.001) return vec4(0.0);
  bool fem = pplOn(${OPT.torsoF}.0);
  float g0 = fract(sin(iColA.y * 0.0000533 + iColA.z * 0.0001021 + iColA.x * 0.0000717 + 21.1) * 43758.5453);
  float g1 = fract(g0 * 113.7 + 0.19);
  float g2 = fract(g0 * 271.3 + 0.53);
  float g3 = fract(g0 * 457.1 + 0.07);
  vec4 r = vec4(0.0);
  r.x = g1 < (fem ? 0.24 : 0.12) ? 1.0 : 0.0;
  float e = fem ? 0.5 : 0.1;
  if (g2 < e) r.y = g2 < e * (fem ? 0.5 : 0.3) ? 1.0 : 0.0;
  if (g2 < e && r.y < 0.5) r.z = 1.0;
  r.w = g3 < 0.38 ? 1.0 : 0.0;
  return r;
}
// Tattoos: x = which (0 none, 1 to 4) plus where (0 both arms, 0.25 right arm only, 0.5 left arm only). More often on the men who train.
float pplTat() {
  if (iExtra.x > 0.001) return 0.0;
  bool fem = pplOn(${OPT.torsoF}.0);
  float t0 = fract(sin(iColA.y * 0.0000467 + iColA.z * 0.0000903 + iColA.x * 0.0001181 + 31.7) * 43758.5453);
  float t1 = fract(t0 * 173.3 + 0.41);
  float t2 = fract(t0 * 331.9 + 0.83);
  vec4 pa, pc;
  pplBody(pa, pc);
  float pr = fem ? 0.07 : (pc.w > 0.5 ? 0.4 : 0.14);
  if (t0 >= pr) return 0.0;
  float kind = floor(t1 * 4.0) + 1.0;
  return kind + (t2 < 0.45 ? 0.0 : t2 < 0.72 ? 0.25 : 0.5);
}
void pplBone(int bi, inout vec3 p, inout vec3 n) {
  float heft = iColB.z;
  vec4 pa, pc;
  pplBody(pa, pc);
  bool fem = pplOn(${OPT.torsoF}.0);
  // the build: girth and how far apart the limbs hang (as applyHeft does for NPCs)
  float side = (bi == 3 || bi == 4 || bi == 7 || bi == 8) ? 1.0 : -1.0;
  float shift = 0.0;
  if (bi >= 3 && bi <= 6) shift = side * ((heft - 1.0) * 0.14 - (fem ? 0.016 : 0.0) + (pa.x - 1.0) * 0.12 + max(pa.y - 1.12, 0.0) * 0.16); // a big middle holds the arms out
  else if (bi >= 7) shift = side * ((heft - 1.0) * 0.05 + (pa.z - 1.0) * 0.08);
  if (bi <= 1) {
    p.x *= heft; p.z *= 0.3 + 0.7 * heft;
    // the physique: shoulders and the traps above them, the waist, the hips (one curve down both the torso and the pelvis, so they meet)
    // a shirt hangs from the chest over the hips: wide hips carry its waist out too, or the hem would flare like a bell
    float waist = bi == 1 && !pplOn(${OPT.skirt}.0) && !pplOn(${OPT.dress}.0) ? max(pa.y, 1.0 + (pa.z - 1.0) * 0.85) : pa.y;
    float sx = 1.0 + (pa.x - 1.0) * smoothstep(1.12, 1.36, p.y) + (waist - 1.0) * exp(-pow((p.y - 1.06) / 0.08, 2.0)) + (pa.z - 1.0) * smoothstep(1.05, 0.93, p.y) + (pa.w - 1.0) * 0.6 * smoothstep(1.36, 1.44, p.y);
    p.x *= sx;
    p.z *= 1.0 + (sx - 1.0) * 0.7;
  }
  else if (bi >= 3) {
    float g = (1.0 + (heft - 1.0) * 0.75) * (bi <= 6 ? pc.x : pc.y);
    vec3 j = bi == 3 ? ${J(3)} : bi == 4 ? ${J(4)} : bi == 5 ? ${J(5)} : bi == 6 ? ${J(6)} : bi == 7 ? ${J(7)} : bi == 8 ? ${J(8)} : bi == 9 ? ${J(9)} : ${J(10)};
    p.xz = j.xz + (p.xz - j.xz) * g;
    p.x += shift;
  }
  // the chain, leaf to root
  if (bi == 4 || bi == 6) {
    vec3 j = (bi == 4 ? ${J(4)} : ${J(6)}) + vec3(shift, 0.0, 0.0);
    mat3 R = pplRX(bi == 4 ? fL : fR);
    p = R * (p - j) + j; n = R * n;
  }
  if (bi >= 3 && bi <= 6) {
    bool L = bi <= 4;
    vec3 j = (L ? ${J(3)} : ${J(5)}) + vec3(shift, 0.0, 0.0);
    mat3 R = pplRX(L ? aLx : aRx) * pplRZ(L ? aLz : aRz);
    p = R * (p - j) + j; n = R * n;
  }
  if (bi == 2) { vec3 j = ${J(2)}; mat3 R = pplRX(hx) * pplRY(hy); p = R * (p - j) + j; n = R * n; }
  if (bi >= 1 && bi <= 6) { vec3 j = ${J(1)}; mat3 R = pplRX(lean) * pplRY(ctw) * pplRZ(croll); p = R * (p - j) + j; n = R * n; }
  if (bi == 8 || bi == 10) {
    vec3 j = (bi == 8 ? ${J(8)} : ${J(10)}) + vec3(shift, 0.0, 0.0);
    mat3 R = pplRX(bi == 8 ? kL : kR);
    p = R * (p - j) + j; n = R * n;
  }
  if (bi >= 7) {
    vec3 j = (bi <= 8 ? ${J(7)} : ${J(9)}) + vec3(shift, 0.0, 0.0);
    mat3 R = pplRX(bi <= 8 ? tL : tR);
    p = R * (p - j) + j; n = R * n;
  }
  vec3 jh = ${J(0)};
  mat3 Rh = pplRY(twist) * pplRZ(roll);
  p = Rh * (p - jh) + jh + vec3(sway, bob, 0.0); n = Rh * n;
  if (fa != 0.0 || fdrop != 0.0) { mat3 Rf = pplRX(fa); p = Rf * (p - jh) + jh + vec3(0.0, fdrop, 0.0); n = Rf * n; }
}
// A person's own cut of clothes, from a hash of their colours (so no roll of the crowd's look moves).
// x = trouser or shorts looseness, y = shirt looseness, z = shorts hem (height), w = sleeve hem (height)
vec4 pplTailor() {
  bool fem = pplOn(${OPT.torsoF}.0);
  bool sh = pplOn(${OPT.legShorts}.0);
  float f1 = fract(sin(iColA.y * 0.0000713 + iColA.z * 0.0001129 + iColA.x * 0.0000391 + 7.1) * 43758.5453);
  float f2 = fract(f1 * 17.31 + 0.37);
  float f3 = fract(f1 * 41.7 + 0.11);
  float f4 = fract(f1 * 93.3 + 0.53);
  float lk = sh ? (fem ? 0.07 * f2 : 0.06 + 0.2 * f2) : (fem ? 0.18 * f2 * f2 : 0.03 + 0.17 * f2);
  float tk = fem ? -0.04 + 0.11 * f3 : 0.26 * f3 * f3;
  if (!fem && iExtra.x < 0.001) { vec4 pa3, pc3; pplBody(pa3, pc3); if (pc3.w > 0.5) tk = -0.03; }
  float hem = fem ? 0.6 + 0.16 * f4 : 0.42 + 0.17 * f4;
  float sl = fem ? 1.27 + 0.09 * f2 : 1.19 + 0.14 * f3;
  return vec4(lk, tk, hem, sl);
}
// x = how the shirt ends (0 hangs, 1 tucked in at a belt, 2 a short top over a bare waist), y = neckline (0 crew, 1 V, 2 scoop),
// z = how deep it goes, w = how high a white sock comes (0 none)
vec4 pplTailor2() {
  bool fem = pplOn(${OPT.torsoF}.0);
  bool dressy = pplOn(${OPT.skirt}.0) || pplOn(${OPT.dress}.0);
  float f1 = fract(sin(iColA.y * 0.0000713 + iColA.z * 0.0001129 + iColA.x * 0.0000391 + 7.1) * 43758.5453);
  float f5 = fract(f1 * 131.7 + 0.77);
  float f6 = fract(f1 * 271.3 + 0.29);
  float f7 = fract(f1 * 593.9 + 0.43);
  float tuck = 0.0;
  if (!dressy && iExtra.x < 0.001) tuck = fem ? (f5 < 0.18 ? 1.0 : f5 < 0.38 ? 2.0 : 0.0) : (f5 < 0.26 ? 1.0 : 0.0);
  float nt = f6 < (fem ? 0.45 : 0.62) ? 0.0 : (f6 < (fem ? 0.72 : 0.85) ? 1.0 : 2.0);
  float sock = (!pplOn(${OPT.legPants}.0) && f7 < 0.4) ? 0.17 : 0.0;
  return vec4(tuck, nt, 0.032 + 0.045 * f7, sock);
}
// flip-flops: about three in ten of the people in shorts, skirts, dresses or bare legs
float pplSandal() {
  float f1 = fract(sin(iColA.y * 0.0000713 + iColA.z * 0.0001129 + iColA.x * 0.0000391 + 7.1) * 43758.5453);
  return (!pplOn(${OPT.legPants}.0) && fract(f1 * 733.7 + 0.19) < 0.3) ? 1.0 : 0.0;
}
// Each adult's face has its own numbers (all hashes of the person's colours, so the crowd's random draws stay as they were):
// x = jaw width, y = chin (receding to strong), z = nose size, w = ear size, each in -1 to 1.
vec4 pplFaceVar() {
  float s = iColA.x * 0.0000531 + iColA.y * 0.0000827 + iColA.z * 0.0000173 + iColA.w * 0.0000419 + 3.3;
  return vec4(fract(sin(s * 12.9898) * 43758.5453), fract(sin(s * 78.233 + 1.3) * 43758.5453), fract(sin(s * 37.719 + 2.7) * 43758.5453), fract(sin(s * 94.673 + 4.1) * 43758.5453)) * 2.0 - 1.0;
}
void pplPose(inout vec3 p, inout vec3 n) {
  int bi = int(aPart.x + 0.5);
  int pm = int(aPart.z + 0.5);
  if (pm >= 16777216) {
    // jewellery: shown on the people the hash picks (JEWEL)
    vec4 jw = pplJewel();
    if ((pm == 16777216 && jw.x < 0.5) || (pm == 33554432 && jw.y < 0.5) || (pm == 67108864 && jw.z < 0.5)) { p = vec3(0.0, -50.0, 0.0); return; }
    pm = 0;
  }
  if (pm != 0 && (pm & int(iStyle.x + 0.5)) == 0) { p = vec3(0.0, -50.0, 0.0); return; }
  if (bi == 1 && pm == ${bit(OPT.armLong)}) {
    float hg = pplHood();
    if (hg < 0.02) { p = vec3(0.0, -50.0, 0.0); return; }
    p = vec3(0.0, 1.45, -0.03) + (p - vec3(0.0, 1.45, -0.03)) * hg; // grows out of the neck
  }
  if (aProp > 0.5 && abs(aProp - iExtra.y) > 0.5) { p = vec3(0.0, -50.0, 0.0); return; }
  if (aPart.w > 3.25 && aPart.w < 3.75 && pplSandal() > 0.5) { p = vec3(0.0, -50.0, 0.0); return; } // laces (FLAG.lace)
  if (aPart.w > 3.75 && aPart.w < 3.9 && abs(iColB.w - ${PRINT.vest}.0) > 0.5) { p = vec3(0.0, -50.0, 0.0); return; } // a bow tie (FLAG.bow)
  if (bi == 2 && aPart.y > 4.5 && aPart.y < 5.5) {
    // hair has its own length (a bob to long) and fullness
    float h1 = fract(sin(iStyle.y * 78.233 + iColA.w * 0.00007 + iColA.z * 0.000011) * 43758.5453);
    float h2 = fract(h1 * 17.3);
    float lenS = pplOn(${OPT.hLong}.0) ? 0.5 + 0.7 * h1 : pplOn(${OPT.hPony}.0) ? 0.75 + 0.5 * h1 : 0.92 + 0.16 * h1;
    float dy = p.y - ${HEAD_C[1]};
    if (dy < -0.03) p.y = ${HEAD_C[1]} - 0.03 + (dy + 0.03) * lenS;
    p.x *= 0.95 + 0.12 * h2;
    p.z = ${HEAD_C[2]} + (p.z - ${HEAD_C[2]}) * (0.96 + 0.08 * h2);
  }
  float kid = iExtra.x;
  if (kid > 0.001 && bi == 2) {
    // a child's head is big for the body (the instance scale makes the height): grow it about the neck
    p = vec3(0.0, 1.5, 0.0) + (p - vec3(0.0, 1.5, 0.0)) * (1.0 + 0.42 * kid) - vec3(0.0, 0.025 * kid, 0.0);
  }
  if (bi == 2 && iExtra.x < 0.001) {
    // the whole head, hair and all: wider or narrower, longer or shorter (from the chin up, so it stays on its neck)
    vec4 hv = pplFaceVar();
    float up = smoothstep(1.5, 1.545, p.y);
    float wide = fract(hv.x * 7.31 + hv.z * 3.17) * 2.0 - 1.0;
    float long_ = fract(hv.y * 5.93 + hv.w * 2.71) * 2.0 - 1.0;
    p.x *= 1.0 + 0.045 * wide * up;
    p.z = ${HEAD_C[2]} + (p.z - ${HEAD_C[2]}) * (1.0 + 0.025 * wide * up);
    p.y = mix(p.y, 1.53 + (p.y - 1.53) * (1.0 + 0.04 * long_), up);
  }
  if (bi == 2 && iExtra.x < 0.001) {
    // a thicker or slighter neck (its lower part: the skin that is not the face or an ear), and a wider or narrower jaw
    vec4 pa2, pc2;
    pplBody(pa2, pc2);
    if (aPart.y > 0.5 && aPart.y < 1.5 && aPart.w < 0.5 && p.y < 1.5) {
      float tn = smoothstep(1.5, 1.455, p.y);
      p.xz = vec2(0.0, 0.004) + (p.xz - vec2(0.0, 0.004)) * (1.0 + (pa2.w - 1.0) * tn);
    }
    if (aPart.y > 0.5 && aPart.y < 1.5 && aPart.w > 0.5 && aPart.w < 1.5) p.x *= 1.0 + (pc2.z - 1.0) * smoothstep(${HEAD_C[1] - 0.025}, ${HEAD_C[1] - 0.09}, p.y);
  }
  if (bi == 2 && iExtra.x < 0.001 && aPart.y > 0.5 && aPart.y < 1.5 && p.y > 1.52) {
    // the face's own shape: a narrower or wider jaw, a chin that recedes or juts, a bigger or smaller nose and ears, and fuller cheeks
    // and a softer jaw on a heavier person (the same weight that rounds the belly)
    vec4 fv = pplFaceVar();
    float ff = clamp((iColB.z - 1.0) * 3.0, -0.4, 1.0);
    vec3 hq = (p - vec3(${HEAD_C.join(', ')})) / vec3(${HEAD_R.join(', ')});
    float lowJaw = 1.0 - smoothstep(-0.8, -0.15, hq.y);
    float fem = pplOn(${OPT.torsoF}.0) ? 1.0 : 0.0;
    float cheekF = exp(-pow((hq.y + 0.3) / 0.3, 2.0));
    if (abs(hq.x) < 0.95) {
      p.x *= 1.0 + (0.07 * fv.x + 0.05 * ff - 0.05 * fem) * lowJaw + 0.06 * ff * cheekF;
      if (hq.z > 0.0) {
        p.z += (0.011 * fv.y + 0.004 * ff) * (1.0 - smoothstep(-0.9, -0.55, hq.y)) * min(hq.z * 2.0, 1.0);
        float nose = exp(-pow(hq.x / 0.22, 2.0) - pow((hq.y + 0.12) / 0.3, 2.0)) * smoothstep(0.55, 0.9, hq.z);
        p.z += (0.007 * fv.z - 0.0022 * fem) * nose;
        p.x *= 1.0 + 0.1 * fv.z * nose;
      }
      p.y -= 0.014 * ff * ff * (1.0 - smoothstep(-1.0, -0.7, hq.y));
    } else {
      // an ear: bigger or smaller about its own middle, and set a little further out or flatter to the head
      vec3 ec = vec3(sign(hq.x) * 0.0835, 1.631, 0.0);
      p = ec + (p - ec) * (1.0 + 0.11 * fv.w);
      p.x += sign(hq.x) * 0.003 * fv.w;
    }
  }
  if (bi == 2) {
    float hv = fract(sin(iStyle.y * 12.9898 + iColA.w * 0.000013 + iColA.x * 0.000007) * 43758.5453);
    vec3 hs = vec3(0.94 + 0.15 * hv, 0.96 + 0.1 * fract(hv * 13.7), 0.97 + 0.06 * fract(hv * 5.3));
    p = vec3(0.0, 1.52, 0.0) + (p - vec3(0.0, 1.52, 0.0)) * hs;
  }
  if (bi >= 3 && bi <= 6) {
    // sloped shoulders: the arm hangs in from the old square shoulder line at the top (more on women), and runs out to the elbow
    p.x -= sign(p.x) * (pplOn(${OPT.torsoF}.0) ? 0.026 : 0.013) * smoothstep(1.12, 1.4, p.y);
  }
  {
    // tailoring: trousers and shorts loose or fitted, shirts and sleeves with room in them, a dress short or long
    float ps = aPart.y;
    vec4 td = pplTailor();
    if (ps > 7.5 && ps < 8.5) {
      bool sh = pplOn(${OPT.legShorts}.0);
      if (sh || pplOn(${OPT.legPants}.0)) {
        float cx = bi <= 8 ? 0.093 : -0.093;
        float s = 1.0 + td.x * (sh ? smoothstep(td.z - 0.03, td.z + 0.004, p.y) : 0.85 + 0.15 * smoothstep(0.3, 0.9, p.y));
        p.x = cx + (p.x - cx) * s;
        p.z = 0.004 + (p.z - 0.004) * s;
      }
    } else if (ps > 8.5 && ps < 9.5) {
      bool lng = pplOn(${OPT.armLong}.0);
      if (lng || pplOn(${OPT.armShort}.0)) {
        float t = clamp((1.405 - p.y) / 0.29, 0.0, 1.0);
        float cx = (bi <= 4 ? 1.0 : -1.0) * (0.19 + 0.015 * t);
        float s = 1.0 + max(td.y, 0.0) * 0.6 * smoothstep(1.38, 1.3, p.y) * (lng ? 1.0 : smoothstep(td.w - 0.03, td.w + 0.004, p.y));
        p.x = cx + (p.x - cx) * s;
        p.z = -0.01 * t + (p.z + 0.01 * t) * s;
      }
    } else if (bi == 1 && ((ps > 1.5 && ps < 2.5 && aPart.w > 1.5) || pm == ${bit(OPT.bag)} || (pm == ${bit(OPT.backpack)} && p.z > -0.1))) {
      float s = 1.0 + td.y * smoothstep(1.34, 1.1, p.y) * mix(0.3, 1.0, smoothstep(0.9, 1.05, p.y));
      if (pplTailor2().x > 0.5 || pplOn(${OPT.skirt}.0) || pplOn(${OPT.dress}.0)) s *= mix(1.0, 0.82, smoothstep(1.08, 0.9, p.y));
      p.x *= s;
      p.z *= s;
    } else if (pm == ${bit(OPT.skirt)} || pm == ${bit(OPT.dress)}) {
      p.y = 1.02 - (1.02 - p.y) * (0.82 + 0.3 * fract(td.z * 31.7 + td.w * 13.1));
    }
  }
  pplAnim();
  if (aBlend.y > 0.001) {
    // a limb's skin near a joint follows both bones (the same weights as a skinned NPC's)
    vec3 p1 = p;
    vec3 n1 = n;
    pplBone(int(aBlend.x + 0.5), p1, n1);
    pplBone(bi, p, n);
    p = mix(p, p1, aBlend.y);
    n = normalize(mix(n, n1, aBlend.y));
  } else pplBone(bi, p, n);
}
`;

export interface CrowdMaterial {
  mat: THREE.MeshStandardMaterial;
  time: { value: number };
  screen: { value: THREE.Color };
}
let crowdMat: CrowdMaterial | null = null;
/** The one material both crowd levels of detail share. */
export function crowdMaterial(): CrowdMaterial {
  if (crowdMat) return crowdMat;
  const time = { value: 0 };
  const screen = { value: new THREE.Color(0x10141a) };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.0 });
  const printAtlas = paintPrintAtlas();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.uniforms.uScreen = screen;
    sh.uniforms.uSightLou = sightLou;
    if (printAtlas) {
      sh.uniforms.uPrintAtlas = { value: printAtlas.tex };
      sh.uniforms.uPrintMean = { value: printAtlas.mean };
    }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + CROWD_VERT_HEAD + SIGHT_GLSL)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal;\nvec3 pplPos = position;\npplPose(pplPos, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = pplPos;')
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(1.0);
        float pslot = aPart.y;
        vec3 sc = vec3(1.0);
        if (pslot > 0.5 && pslot < 1.5) sc = pplUnpack(iColA.x);
        else if (pslot > 1.5 && pslot < 2.5) sc = pplNightTop(pplUnpack(iColA.y));
        else if (pslot > 2.5 && pslot < 3.5) sc = pplUnpack(iColA.z);
        else if (pslot > 3.5 && pslot < 4.5) sc = pplUnpack(iColB.y);
        else if (pslot > 4.5 && pslot < 5.5) sc = pplUnpack(iColA.w);
        else if (pslot > 5.5 && pslot < 6.5) sc = pplUnpack(iColB.x);
        else if (pslot > 6.5 && pslot < 7.5) sc = vec3(0.04);
        if (aPart.z > 16777000.0 && pplJewel().w > 0.5) sc = vec3(0.78, 1.0, 3.0);
        // legs and sleeves: cloth above the cut, skin below (trousers / shorts / bare; long / short / no sleeves)
        float cut = -10.0;
        vec4 ptd = pplTailor();
        if (pslot > 7.5 && pslot < 8.5) { sc = pplUnpack(iColA.z); cut = pplOn(${OPT.legPants}.0) ? -10.0 : pplOn(${OPT.legShorts}.0) ? ptd.z : 10.0; }
        else if (pslot > 8.5) { sc = pplNightTop(pplUnpack(iColA.y)); cut = pplOn(${OPT.armLong}.0) ? -10.0 : pplOn(${OPT.armShort}.0) ? ptd.w : 10.0; if (iColB.w > 6.5 && iColB.w < 7.5) sc = pplUnpack(iColB.x); }
        vec4 pt2 = pplTailor2();
        vHem = vec4(0.0);
        vBot = pplUnpack(iColA.z);
        if (pslot > 1.5 && pslot < 2.5 && aPart.x > 0.5 && aPart.x < 1.5 && aPart.w > 1.5 && iColB.w < 6.5) {
          // the shirt: tucked in at a belt, or a short top over a bare waist, and its neckline
          if (pt2.x > 0.5) vHem.x = 1.0;
          if (pt2.x > 1.5) cut = 1.12;
          if (!pplOn(${OPT.collar}.0)) vHem.yz = vec2(pt2.z, pt2.y < 0.5 ? 0.25 : pt2.y);
        }
        float sand = pplSandal();
        if (pslot > 7.5 && pslot < 8.5) vHem.w = sand > 0.5 ? 0.0 : pt2.w;
        // no sleeves: a tank top, with armholes and straps (the strap's half width in vHem.w, one above 1)
        if (pslot > 1.5 && pslot < 2.5 && aPart.x > 0.5 && aPart.x < 1.5 && aPart.w > 1.5 && !pplOn(${OPT.armLong}.0) && !pplOn(${OPT.armShort}.0)) vHem.w = 1.0 + (pplOn(${OPT.torsoF}.0) ? 0.1 : 0.125) + 0.03 * fract(pt2.z * 37.0);
        float pstrap = 0.0;
        if (sand > 0.5) {
          if (pslot > 3.5 && pslot < 4.5) { sc = pplUnpack(iColA.x); pstrap = 1.0; vBot = pplUnpack(iColB.y); }
          else if (pslot < 0.5 && aPart.w > 2.5) sc = pplUnpack(iColB.y);
        }
        vCut = cut;
        vFade = floor(iAnim.w) / 9.0;
        // someone between the camera and Lou: see-through while they are (sightLine.ts)
        float pshown = pplShown(${cameraRel('instanceMatrix[3].xyz')});
        if (pshown < 0.97) vFade = (vFade > 0.0 ? vFade : 1.0) * pshown;
        vSkin = pplUnpack(iColA.x);
        vColor.rgb = color.rgb * sc;
        vEmit = pslot > 6.5 && pslot < 7.5 ? 1.0 : 0.0;
        vRest = position;
        bool pface = aPart.w > 0.5 && aPart.w < 1.5;
        bool pprint = aPart.w > 1.5 && ((pslot > 1.5 && pslot < 2.5) || pslot > 8.5);
        bool phair = pslot > 4.5 && pslot < 5.5 && aPart.x > 1.5 && aPart.x < 2.5;
        vPaint = vec4(pface ? 1.0 : pprint ? 2.0 : phair ? 3.0 : 0.0, pface ? iStyle.y : iColB.w, pstrap, 0.0);
        vAlt = pface ? pplUnpack(iColA.w) : pplUnpack(iColB.x);
        // cloth folds: which cloth (1 shirt, 2 sleeve, 3 trouser or shorts leg, 4 skirt or dress), how bent the knee, elbow and hip are, and a seed
        float pfab = 0.0;
        if (pslot > 1.5 && pslot < 2.5 && aPart.w > 1.5) pfab = 1.0;
        else if (pslot > 8.5) pfab = 2.0;
        else if (pslot > 7.5 && pslot < 8.5) pfab = 3.0;
        else if (pslot > 2.5 && pslot < 3.5 && (pplOn(${OPT.skirt}.0) || pplOn(${OPT.dress}.0))) pfab = 4.0;
        bool plft = position.x > 0.0;
        float pb1 = pfab > 2.5 && pfab < 3.5 ? (plft ? kL : kR) : pfab > 1.5 && pfab < 2.5 ? -(plft ? fL : fR) : 0.0;
        float pb2 = pfab > 2.5 && pfab < 3.5 ? max(-(plft ? tL : tR), 0.0) : pfab > 1.5 && pfab < 2.5 ? abs(plft ? aLx : aRx) : 0.0;
        vFold = vec4(pfab, pb1, pb2, fract(sin(iStyle.y * 12.9898 + iColA.y * 0.000013 + iColA.z * 0.0000071) * 43758.5453));
        vTat = pslot > 8.5 ? pplTat() : 0.0;`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uScreen;\nvarying float vCut;\nvarying float vFade;\nvarying vec3 vSkin;\nvarying vec3 vBot;\nvarying vec4 vHem;\nvarying vec3 vRest;\nvarying vec4 vPaint;\nvarying vec3 vAlt;\nvarying float vEmit;\n' + PEOPLE_GLSL + CROWD_FOLD_GLSL + (printAtlas ? CROWD_PRINT_GLSL : ''))
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float pfold = 0.0;
        float pfw = 1.0;
        if (vFade > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vFade) discard;
        if (vHem.x > 0.5 && vRest.y < vHem.x) diffuseColor.rgb = vRest.y > vHem.x - 0.016 ? vBot * 0.18 : vBot;
        else if (vRest.y < vCut) {
          diffuseColor.rgb = vRest.y < vHem.w ? vec3(0.8) : vSkin;
          if (vTat > 0.5) diffuseColor.rgb = pplTattoo(diffuseColor.rgb, vRest, vTat);
        }
        else {
          bool bare = false;
          if (vHem.z > 0.2 && vRest.z > 0.0 && vRest.y > 1.37) {
            // the neckline (crew, V or scoop), with a ribbed band sewn round it so it has an edge like a shirt's and not a hole's
            float nx = abs(vRest.x), ny = vHem.y;
            float nw = vHem.z < 0.5 ? 0.063 : vHem.z < 1.5 ? 0.064 : 0.07;
            float nu = clamp(nx / nw, 0.0, 1.0);
            float edge = vHem.z < 0.5 ? 1.464 - 0.036 * sqrt(1.0 - nu * nu) : vHem.z < 1.5 ? 1.455 - ny + nx * 1.1 : 1.46 - ny * sqrt(1.0 - nu * nu);
            float over = vHem.z > 0.5 && vHem.z < 1.5 ? (vRest.y - edge) * 0.68 : nx < nw ? vRest.y - edge : -length(vec2(nx - nw, vRest.y - edge));
            if (over > 0.0) { diffuseColor.rgb = vSkin * (1.0 - 0.16 * smoothstep(0.006, 0.0, over)); bare = true; }
            else if (over > -0.012) { diffuseColor.rgb = vColor.rgb * (0.7 + 0.12 * step(-0.0095, over) * step(over, -0.0025)) + 0.028; bare = true; } // (lifted, so it shows on a black shirt too)
          }
          if (vHem.w > 0.99) {
            float ax = abs(vRest.x);
            if (ax > vHem.w - 1.0 && vRest.y > 1.255 + (0.19 - ax) * 0.9) { diffuseColor.rgb = vSkin; bare = true; }
          }
          if (vPaint.z > 0.5 && abs(vRest.z - 0.1) < 0.012) diffuseColor.rgb = vBot;
          diffuseColor.rgb *= 1.0 - 0.22 * smoothstep(0.025, 0.0, vRest.y - vCut);
          if (vFold.x > 0.5 && !bare) {
            // cloth: folds (the bump, below), a shade in the armpit where sleeve and shirt meet
            pfold = vFold.x;
            pfw = smoothstep(0.0, 0.03, vRest.y - vCut);
            if (vHem.x > 0.5) pfw *= smoothstep(vHem.x, vHem.x + 0.03, vRest.y);
            if (vFold.x < 2.5) diffuseColor.rgb *= 1.0 - 0.1 * exp(-(pow(abs(vRest.x) - 0.19, 2.0) + pow(vRest.y - 1.3, 2.0)) / 0.003);
            ${printAtlas ? 'diffuseColor.rgb *= 1.0 + 0.2 * pplWeave(vRest, vFold.x) * (1.0 - smoothstep(3.0, 8.0, length(vViewPosition)));' : ''}
          }
          pplClock = uTime;
          if (vPaint.x > 0.5 && vPaint.x < 1.5) diffuseColor.rgb = pplFace(diffuseColor.rgb, vRest, vAlt, vPaint.y);
          else if (vPaint.x > 2.5) diffuseColor.rgb = pplHair(diffuseColor.rgb, vRest);
          else if (vPaint.x > 1.5 && vPaint.y > 6.5) diffuseColor.rgb = pplSuit(diffuseColor.rgb, vAlt, vRest, vPaint.y, vFold.w, vFold.x > 1.5);
          else if (vPaint.x > 1.5 && !bare) diffuseColor.rgb = ${printAtlas ? 'pplPrintA(diffuseColor.rgb, vAlt, vRest, vPaint.y, vFold.w)' : 'pplPrint(diffuseColor.rgb, vAlt, vRest, vPaint.y)'};
        }`
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEmit * uScreen;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (pfold > 0.5) {\n  float pfh = pplFoldH(vRest, vFold) * pfw * 1.6 * (1.0 - smoothstep(8.0, 16.0, length(vViewPosition)));\n  normal = pplBump(normal, pfh, -vViewPosition);\n  diffuseColor.rgb *= clamp(1.0 + 16.0 * min(pfh, 0.0), 0.78, 1.0) * (1.0 + 4.0 * max(pfh, 0.0));\n}');
  };
  m.customProgramCacheKey = () => 'pplCrowd';
  crowdMat = { mat: m, time, screen };
  return crowdMat;
}

/** sRGB hex → a float the crowd shader unpacks (exact in a float32: 24 bits). */
export const packHex = (hex: number) => hex & 0xffffff;

// ---------------------------------------------------------------- looks
/**
 * Skin and hair are drawn with weights chosen on purpose, not one in ten each: a Strip crowd by day is mostly fair
 * to medium skin (visitors from all over, plus the sunburnt), with a good share of tan and brown and a real share of
 * dark skin. The swatches are lit flat, so the mid and dark ones run a touch lighter than a photo's. Each person then
 * gets their own small shift (see `varySkin`), so no two share a tone.
 */
const CROWD_SKIN: ReadonlyArray<readonly [number, number]> = [
  [0xf6d3b8, 12], // fair
  [0xf2c8a8, 14],
  [0xe8b894, 16], // light
  [0xd9a47c, 14], // light-medium
  [0xcc9468, 11], // medium
  [0xbd8258, 9], // tan
  [0xa06a46, 9], // brown
  [0x84543a, 6],
  [0x6e422b, 5], // dark
  [0x56331f, 4],
];
const CROWD_HAIR: ReadonlyArray<readonly [number, number]> = [
  [0x1c1512, 16], // black
  [0x111111, 6],
  [0x2a1a10, 14], // dark brown
  [0x3a2414, 10],
  [0x4a2e1b, 10], // brown
  [0x6b4426, 9],
  [0x9c6b30, 6], // light brown, dark blond
  [0xd8b158, 5], // blond
  [0xe6cf8a, 3], // pale blond
  [0x7b2c25, 2], // auburn
  [0xa0482a, 2],
  [0xc4622a, 2], // ginger
  [0x8e939e, 3], // grey
  [0xc9ccd2, 2], // silver
  [0xe9e9e6, 1], // white
  [0xe86fa3, 1], // dyed: pink, blue, purple, teal (the Strip)
  [0x2f6fd0, 0.8],
  [0x7a3fb0, 0.7],
  [0x1fb5a8, 0.5],
];
/** One draw from a weighted palette. */
function weighted(R: () => number, table: ReadonlyArray<readonly [number, number]>): number {
  let total = 0;
  for (const [, w] of table) total += w;
  let r = R() * total;
  for (const [c, w] of table) {
    r -= w;
    if (r < 0) return c;
  }
  return table[table.length - 1][0];
}
/**
 * A person's own tone: a little lighter or darker, a bit warmer or cooler, and for the fair ones a chance of sunburn
 * (pinker, redder) , since 'fair' on the Strip in August is mostly pink.
 */
function varySkin(hex: number, R: () => number): number {
  let r = (hex >> 16) & 255;
  let g = (hex >> 8) & 255;
  let b = hex & 255;
  const light = 1 + (R() - 0.5) * 0.09;
  const warm = (R() - 0.5) * 10; // + warmer (more red, less blue)
  const lum = (r + g + b) / 765;
  const burnt = lum > 0.62 && R() < 0.22 ? 0.35 + R() * 0.65 : 0;
  r = r * light + warm + burnt * 14;
  g = g * light - burnt * 22;
  b = b * light - warm * 0.8 - burnt * 24;
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (c(r) << 16) | (c(g) << 8) | c(b);
}
/**
 * What the crowd wears on top, weighted like the Strip in photos: mostly black, grey, white, navy, denim, olive and khaki
 * (about four in five), and a bright minority (about one in five, more in the June heat shots). It was a flat pick from twenty
 * colours, eleven of them saturated primaries and none of them grey, so more than a third of the street wore a toy colour.
 */
const CROWD_TOP_W: ReadonlyArray<readonly [number, number]> = [
  [0x111111, 7], [0x0f0f12, 6], // black
  [0x2f3136, 6], [0x3d3f45, 4], // charcoal
  [0x8c9096, 5], [0xa9adb3, 4], [0x6b6f76, 3], // heather and mid grey
  [0xf4f4f4, 7], [0xf2f0eb, 5], [0xe8dfc8, 2], // white, off-white, cream
  [0x26354d, 5], [0x2b3c5c, 3], // navy
  [0x4a6a8f, 4], [0x7fb8e0, 3], // denim blue, light blue
  [0x5b6140, 3], [0xc8c0a8, 3], [0x8a5a3a, 2], [0x6b2a30, 3], // olive, stone, brown, maroon
  [0x2f7a78, 2], [0x7fa89a, 2], // teal, sage
  [0xe8b4bc, 2.5], [0xc8b8e8, 1.5], // dusty pink, lavender
  [0xd8352b, 4], [0xe8486b, 2], [0xff5a7a, 2], // red, pinks
  [0x2e7bd8, 4], [0x2ec4ff, 1.5], // royal blue, cyan
  [0xff7b3b, 3], [0xffc83d, 2], [0xf4e04a, 1.5], // orange, yellows
  [0x1e8c5a, 2.5], [0x4de088, 1.5], // greens
  [0xb874ff, 1.5], [0x6a2a8a, 1.5], // violet, purple
];
const CROWD_BOTTOM = [0x2b3c5c, 0x3b4d6b, 0x5a6f8a, 0x1a1a1e, 0x2c2b30, 0xd6cbb8, 0x8a7a5a, 0x453b31, 0x111114, 0x6a6a70, 0xf2f0eb, 0x4a5f7a, 0x6f7f95, 0x5b6140, 0x8c9096];
/** What suits are made of here: black, navy, charcoal, brown, slate, grey, tan. */
const CROWD_SUIT = [0x1b1c21, 0x222b40, 0x3a3c43, 0x4b3a2e, 0x31425a, 0x6a6e76, 0xa39274];
const CROWD_SHOE = [0xe9e6de, 0xf4f4f4, 0x2a2b30, 0x111111, 0x8a5a34, 0xd23b3b, 0x3a5a9a];
const CROWD_ACC = [0x2b2b33, 0xe8486b, 0x2e7bd8, 0xc8a070, 0x1a1a1e, 0xf2efe6, 0xd9362b, 0x28995a, 0xffffff];

/** Overrides for people in uniform (casino dealers, cocktail servers) or with a given shirt. */
export interface LookOverride {
  top?: number;
  /** a waistcoat over the shirt: the vest becomes the top, the shirt shows down the front */
  vest?: number;
  skin?: number;
  hair?: number;
}
/**
 * Face features chosen from the look itself (a hash of its colours and options), so adding them leaves every other roll of a look as it was:
 * a smile or a grin, glasses, thick brows, a beard, a goatee or a moustache on some men, and for one in seven an older face (lines, and grey
 * hair for most of them).
 */
export function faceExtras(key: number, o: { female: boolean; kid?: boolean; shades: boolean }): { bits: number; grey: number } {
  let s = (Math.imul(key | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0 || 1;
  const R = () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  R();
  R();
  let bits = 0;
  let grey = 0;
  if (o.kid) {
    if (R() < 0.55) bits |= FACE.smile;
    if (R() < 0.25) bits |= FACE.smile | FACE.grin;
    if (R() < 0.06 && !o.shades) bits |= FACE.glasses;
    return { bits, grey };
  }
  const male = !o.female;
  const aged = R() < 0.14;
  if (aged) {
    bits |= FACE.aged;
    if (R() < 0.75) grey = [0xb8b8bc, 0xd8d8dc, 0x9a9aa0][Math.floor(R() * 3) % 3];
  }
  const sm = R();
  if (sm < 0.12) bits |= FACE.smile | FACE.grin;
  else if (sm < 0.42) bits |= FACE.smile;
  if (!o.shades && R() < (aged ? 0.3 : 0.16)) bits |= FACE.glasses;
  if (R() < (male ? 0.35 : 0.15)) bits |= FACE.browThick;
  if (male) {
    const b = R();
    if (b < 0.1) bits |= FACE.beard;
    else if (b < 0.17) bits |= FACE.goatee;
    else if (b < 0.25) bits |= FACE.moustache;
  }
  return { bits, grey };
}
/** The key a look's extras are drawn from. */
export const faceKey = (...v: number[]): number => v.reduce((a, x) => (Math.imul(a, 31) + Math.round(x * 1000)) | 0, 17);
/**
 * Builds as the real crowd has them: US adults' body mass index at the 5th, 10th, 15th, 25th, 50th, 75th, 85th, 90th and 95th percentile
 * (NHANES, August 2021 to August 2023, NCHS Vital and Health Statistics Series 3 No. 50, table 10, men and women 20 and over), with a
 * floor and a ceiling at the ends. One draw picks a place on the curve, as the old pick of one build did, and `heftOfBmi` turns the BMI
 * into the shader's build: 1.0 is a BMI of 22 (the middle of the normal range) and the torso's cross-section (its width times its depth,
 * as the shader scales them) grows with the BMI, so the median adult (28) is 1.16, a BMI of 35 is 1.31 and 42 is 1.45. Everyone beyond
 * is drawn at 1.45: wider and the shoulders turn into a block.
 */
const BMI_AT = [0, 5, 10, 15, 25, 50, 75, 85, 90, 95, 100];
const BMI_M = [18, 20.9, 22.3, 23.4, 24.9, 28.2, 32.6, 35.1, 37.8, 42.1, 48];
const BMI_F = [17.5, 19.7, 21.5, 22.4, 24.1, 28.3, 34.4, 38.4, 40.9, 44.9, 52];
const heftOfBmi = (bmi: number) => Math.min(1.45, Math.max(0.9, (-0.3 + Math.sqrt(0.09 + (2.8 * bmi) / 22)) / 1.4));
function crowdBuild(female: boolean, u: number): number {
  const bmi = female ? BMI_F : BMI_M;
  const p = u * 100;
  let i = 1;
  while (i < BMI_AT.length - 1 && p > BMI_AT[i]) i++;
  const t = (p - BMI_AT[i - 1]) / (BMI_AT[i] - BMI_AT[i - 1]);
  return heftOfBmi(bmi[i - 1] + (bmi[i] - bmi[i - 1]) * t);
}
/**
 * An adult's instance scale from a uniform draw `u` and the look's option bits (a 1.76 m body at scale 1): their standing height by
 * sex, from the US adults 20 and older measured in NHANES, August 2021 to August 2023 (NCHS, Vital Health Statistics 3 No. 50, table 7:
 * men 175.1 cm on average, women 161.2 cm). The 5th to 95th percentiles are the table's; the 1st, the 99th and the two ends continue
 * it as the normal curve its own spread gives (the end points are three standard deviations out).
 */
const HT_AT = [0, 1, 5, 10, 15, 25, 50, 75, 85, 90, 95, 99, 100];
const HT_M = [151.5, 156.8, 162.2, 165.2, 167.5, 170.0, 175.2, 180.1, 183.0, 184.8, 187.2, 192.2, 197.1];
const HT_F = [140.0, 144.8, 149.6, 152.0, 153.9, 156.4, 161.2, 166.1, 168.6, 170.4, 172.5, 177.2, 181.8];
export function adultScale(opts: number, u: number): number {
  const cm = opts & bit(OPT.torsoF) ? HT_F : HT_M;
  const p = u * 100;
  let i = 1;
  while (i < HT_AT.length - 1 && p > HT_AT[i]) i++;
  const t = (p - HT_AT[i - 1]) / (HT_AT[i] - HT_AT[i - 1]);
  return (cm[i - 1] + (cm[i] - cm[i - 1]) * t) / 176;
}
/** One passer-by's look: 12 floats (colours A, colours B + build + print, option bits, face bits, two spare). */
export function crowdLook(R: () => number, o: LookOverride = {}): number[] {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length) % a.length];
  const female = R() < 0.5;
  let opts = bit(female ? OPT.torsoF : OPT.torsoM);
  const baseSkin = weighted(R, CROWD_SKIN);
  let skin = varySkin(baseSkin, R);
  let hair = weighted(R, CROWD_HAIR);
  let top = weighted(R, CROWD_TOP_W);
  let bottom = pick(CROWD_BOTTOM);
  let acc = pick(CROWD_ACC);
  let print: number = PRINT.plain;
  let face = 0;
  const hu = R();
  const heft = crowdBuild(female, hu);
  // (a person's glasses, beard and grey hair are drawn from the build they had before the real-crowd builds: nobody's face changes)
  const faceHeft = [0.9, 0.95, 1, 1, 1, 1.06, 1.12, 1.2, 1.28][Math.floor(hu * 9) % 9];
  const k = R();
  // what they're wearing below the waist, and the sleeves
  let legs: number = OPT.legPants;
  let arms: number = OPT.armShort;
  if (female) {
    if (k < 0.18) {
      opts |= bit(OPT.dress);
      legs = OPT.legBare;
      arms = OPT.armBare;
      if (R() < 0.35) {
        print = PRINT.sequins;
        top = pick([0x111111, 0xc8c8d0, 0xd4af37, 0xb0103a, 0x2a1a6a]);
        acc = 0xffffff;
      } else if (R() < 0.4) print = PRINT.floral;
    } else if (k < 0.32) {
      opts |= bit(OPT.skirt);
      legs = OPT.legBare;
      arms = R() < 0.5 ? OPT.armBare : OPT.armShort;
    } else if (k < 0.62) {
      legs = OPT.legShorts;
      arms = R() < 0.45 ? OPT.armBare : OPT.armShort;
    } else arms = R() < 0.25 ? OPT.armLong : OPT.armShort;
    opts |= bit(pick([OPT.hLong, OPT.hLong, OPT.hPony, OPT.hBun, OPT.hCurly, OPT.hShort]));
    face = FACE.lashes | (R() < 0.55 ? FACE.lipstick : 0);
    if (R() < 0.1) {
      print = PRINT.sash;
      acc = pick([0xffffff, 0xff7ac8]);
    }
    if (R() < 0.25) opts |= bit(OPT.bag);
  } else {
    if (k < 0.42) legs = OPT.legShorts;
    arms = R() < 0.1 ? OPT.armBare : OPT.armShort;
    if (R() < 0.13) {
      opts |= bit(OPT.jacket);
      arms = OPT.armLong;
      legs = OPT.legPants;
      acc = pick([0xf2f0eb, 0x111111, 0x9ab8d8]);
    } else if (R() < 0.09) arms = OPT.armLong; // a long-sleeved shirt or a hoodie (whatever they have on below)
    else if (R() < 0.22) opts |= bit(OPT.collar);
    const hb = R(); // one in ten: bald
    if (hb < 0.9) opts |= bit(pick([OPT.hShort, OPT.hShort, OPT.hBuzz, OPT.hCurly, OPT.hShort]));
    if (R() < 0.4) face |= FACE.stubble;
  }
  if (!print) {
    // One draw for the print, and a second for the half of everyone who might wear one: as many draws as the old mix took (a
    // print in one person in two), so every roll after this one, and everything the crowd's stream builds after the looks, is as it
    // was. Most of that half are plain tees now: floral 5%, stripes 8%, plaid 5% (men), logo 16% (21% of women) of everyone.
    const pr = R();
    if (pr < 0.5) {
      const ar = R();
      const ap = (a: readonly number[]) => a[Math.floor(ar * a.length) % a.length];
      const u = pr * 2;
      if (u < 0.1) {
        print = PRINT.floral; // Hawaiian shirts, a Strip staple (one in twenty)
        acc = ap([0xffe066, 0xff6b9e, 0x63f5b8, 0xffffff]);
        if (arms === OPT.armBare) arms = OPT.armShort;
      } else if (u < 0.26) {
        print = PRINT.stripes;
        acc = ap([0xffffff, 0x111111, 0x26354d]);
      } else if (u < 0.36 && !female) {
        print = PRINT.plaid;
        acc = ap([0x111111, 0xd8352b, 0xf2f0eb]);
      } else if (u < 0.68) {
        print = PRINT.logo;
        acc = ap([0xffffff, 0x111111, 0xffc83d, 0xd8352b]);
      }
    }
  }
  opts |= bit(legs) | bit(arms);
  // hats: ball caps, cowboy hats (rodeo week), sun hats
  const hr = R();
  if (hr < 0.17) opts |= bit(OPT.capHat);
  else if (hr < 0.24) opts |= bit(OPT.wideHat);
  if (opts & (bit(OPT.capHat) | bit(OPT.wideHat))) {
    if (opts & (bit(OPT.hBun) | bit(OPT.hCurly) | bit(OPT.hShort))) opts = (opts & ~(bit(OPT.hBun) | bit(OPT.hCurly) | bit(OPT.hShort))) | bit(OPT.hBuzz);
    if (!(opts & bit(OPT.bag))) acc = pick(opts & bit(OPT.wideHat) ? [0xd8c49a, 0x2a2018, 0xf2efe6, 0xe6cf98] : CROWD_ACC);
  }
  if (R() < 0.22) face |= FACE.shades;
  if (R() < 0.15 && baseSkin === 0xf6d3b8) face |= FACE.blueEyes;
  const br = R();
  if (br < 0.1) opts |= bit(OPT.backpack);
  else if (br < 0.135) opts |= bit(OPT.fanny); // a belt bag: about one person in thirty (one in sixteen before)
  if (legs === OPT.legShorts && R() < 0.3) bottom = pick([0xd6cbb8, 0x5a6f8a, 0x2b3c5c, 0x8a7a5a]);
  if (top === bottom) top = 0xf2f0eb;
  if (o.top !== undefined) top = o.top;
  if (o.skin !== undefined) skin = o.skin;
  if (o.hair !== undefined) hair = o.hair;
  if (o.vest !== undefined && o.vest !== o.top) {
    // the uniform: waistcoat, the shirt showing down the front, long sleeves, dark trousers, no hat or bag
    acc = top;
    top = o.vest;
    print = PRINT.vest;
    bottom = 0x16171b;
    const off = bit(OPT.legShorts) | bit(OPT.legBare) | bit(OPT.armShort) | bit(OPT.armBare) | bit(OPT.skirt) | bit(OPT.dress) | bit(OPT.capHat) | bit(OPT.wideHat) | bit(OPT.backpack) | bit(OPT.fanny) | bit(OPT.bag) | bit(OPT.collar);
    opts = (opts | off) ^ off;
    opts |= bit(OPT.legPants) | bit(OPT.armLong) | bit(OPT.jacket);
    face = (face | FACE.shades) ^ FACE.shades;
  }
  const key = faceKey(skin, top, bottom, hair, acc, faceHeft, opts);
  if (opts & bit(OPT.jacket) && print !== PRINT.vest) {
    // a suit jacket: a suit's colour unless one is asked for, over a plain shirt
    const u = (Math.imul(key, 0x9e3779b1) >>> 0) / 4294967296;
    print = PRINT.suit;
    if (o.top === undefined) top = CROWD_SUIT[Math.floor(u * CROWD_SUIT.length)];
    acc = [0xf2f0eb, 0xf2f0eb, 0xaac4dc, 0xe6d9e0][Math.floor(u * 97) % 4];
  }
  const fx = faceExtras(key, { female, shades: (face & FACE.shades) !== 0 });
  face |= fx.bits;
  if (fx.bits & (FACE.beard | FACE.goatee | FACE.moustache)) face &= ~FACE.stubble;
  if (fx.grey && o.hair === undefined) hair = fx.grey;
  return [packHex(skin), packHex(top), packHex(bottom), packHex(hair), packHex(acc), packHex(pick(CROWD_SHOE)), heft, print, opts, face, 0, 0];
}

const KID_TOP = [0xff5a7a, 0x2ec4ff, 0xffc83d, 0x4de088, 0xb874ff, 0xff7b3b, 0xf4e04a, 0xe8486b, 0x7fe0ff, 0xff9ad0];
const KID_BOTTOM = [0x3b4d6b, 0x5a6f8a, 0xd6cbb8, 0x2b3c5c, 0x8a7a5a, 0x6a2a8a];
const KID_SHOE = [0xf4f4f4, 0xd23b3b, 0x3a5a9a, 0xffc83d, 0xff7ac8, 0x4de088];
/**
 * A child's look (12 floats, as crowdLook): bright clothes, shorts, a skirt or a dress, a pony tail or a buzz cut, a cap or
 * a backpack, no stubble, lipstick or lashes. Always the plain torso (no figure); the height and the head come from the
 * instance scale and the shader's `iExtra.x`.
 */
export function kidLook(R: () => number): number[] {
  const pick = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length) % a.length];
  const girl = R() < 0.5;
  let opts = bit(OPT.torsoM);
  const skin = varySkin(weighted(R, CROWD_SKIN), R);
  const hair = weighted(R, CROWD_HAIR);
  let top = pick(KID_TOP);
  const bottom = pick(KID_BOTTOM);
  let acc = pick(CROWD_ACC);
  let print: number = PRINT.plain;
  let legs: number = OPT.legShorts;
  let arms: number = OPT.armShort;
  let face = 0;
  if (girl) {
    const k = R();
    if (k < 0.4) {
      opts |= bit(OPT.dress);
      legs = OPT.legBare;
      arms = OPT.armBare;
      if (R() < 0.5) print = PRINT.floral;
    } else if (k < 0.6) {
      opts |= bit(OPT.skirt);
      legs = OPT.legBare;
    } else if (R() < 0.4) legs = OPT.legPants;
    opts |= bit(pick([OPT.hPony, OPT.hPony, OPT.hLong, OPT.hBun, OPT.hShort, OPT.hCurly]));
    face |= FACE.lashes;
    if (R() < 0.12) opts |= bit(OPT.wideHat);
  } else {
    if (R() < 0.3) legs = OPT.legPants;
    opts |= bit(pick([OPT.hShort, OPT.hShort, OPT.hBuzz, OPT.hCurly]));
    if (R() < 0.25) opts |= bit(OPT.capHat);
  }
  if (print === PRINT.plain && R() < 0.4) {
    print = pick([PRINT.stripes, PRINT.logo, PRINT.logo, PRINT.floral]);
    acc = pick([0xffffff, 0x111111, 0xffc83d, 0xd8352b, 0x2e7bd8]);
  }
  if (R() < 0.25) opts |= bit(OPT.backpack);
  if (R() < 0.06) face |= FACE.shades;
  if (R() < 0.15 && skin > 0xe0c0a0) face |= FACE.blueEyes;
  if (top === bottom) top = 0xf2f0eb;
  opts |= bit(legs) | bit(arms);
  face |= faceExtras(faceKey(skin, top, bottom, hair, acc, opts), { female: girl, kid: true, shades: (face & FACE.shades) !== 0 }).bits;
  return [packHex(skin), packHex(top), packHex(bottom), packHex(hair), packHex(acc), packHex(pick(KID_SHOE)), 0.88 + R() * 0.1, print, opts, face, 0, 0];
}

// ---------------------------------------------------------------- a batch of crowd people (one draw call)
const crowdGeoCache = new Map<number, THREE.BufferGeometry>();
/** The crowd's body geometry for a level of detail: 0 near, 1 mid, 2 far, or LOD_CLOSE (3) for the few right beside the camera. */
export function crowdGeometry(lod: number): THREE.BufferGeometry {
  return bodyGeometry(lod === LOD_CLOSE ? crowdBody(0, true) : crowdBody(lod));
}
/** Poses the crowd shader knows (iAnim.z). */
export const POSE = { free: 0, phone: 1, film: 2, pockets: 3, sit: 4, talk: 5, photo: 6, cheer: 7, gawk: 8, call: 10, sip: 11, lean: 12, hold: 13, wave: 14, push: 15, tow: 16, aloft: 17, jump: 18 } as const;
/** An instanced batch of crowd-material people at one level of detail: set each one's look, place and pose. */
export class CrowdBatch {
  readonly mesh: THREE.InstancedMesh;
  private readonly attrs: THREE.InstancedBufferAttribute[];
  private readonly extra: THREE.InstancedBufferAttribute;
  constructor(lod: number, cap: number) {
    let base = crowdGeoCache.get(lod);
    if (!base) crowdGeoCache.set(lod, (base = crowdGeometry(lod)));
    const g = base.clone();
    this.attrs = ['iColA', 'iColB', 'iStyle', 'iAnim'].map((n) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      g.setAttribute(n, a);
      return a;
    });
    // adults carrying nothing (zeros): the attribute the crowd shader reads for children and what people carry
    const extra = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    g.setAttribute('iExtra', extra);
    this.extra = extra;
    this.mesh = new THREE.InstancedMesh(g, crowdMaterial().mat, cap);
    this.mesh.renderOrder = ABOVE_POOLS; // people stand on the ground, over the lamp glow (drawOrder.ts)
  }
  /** A look from crowdLook (12 floats). */
  setLook(k: number, look: ArrayLike<number>): void {
    for (let a = 0; a < 3; a++) for (let j = 0; j < 4; j++) (this.attrs[a].array as Float32Array)[k * 4 + j] = look[a * 4 + j];
  }
  setAnim(k: number, phase: number, walk: number, pose: number, seed: number): void {
    (this.attrs[3].array as Float32Array).set([phase, walk, pose, seed], k * 4);
  }
  /** Person k as person i of another batch: clothes, pose, everything but where they stand. */
  setFrom(k: number, from: CrowdBatch, i: number): void {
    for (const [a, of] of [...this.attrs, this.extra].entries()) {
      const was = a < 4 ? from.attrs[a].array : from.extra.array;
      for (let j = 0; j < 4; j++) (of.array as Float32Array)[k * 4 + j] = was[i * 4 + j];
    }
  }
  /** After `setLook`: a head turn (radians) and a flinch (0 to 1); for somebody knocked down (pose 20 + seconds) `flinch` 1 = fell forward. `drop` = option bits to take away. */
  setReact(k: number, look: number, flinch: number, drop = 0): void {
    const style = this.attrs[2].array as Float32Array;
    style[k * 4] -= drop;
    style[k * 4 + 2] = look;
    style[k * 4 + 3] = flinch;
  }
  /** The side the person they are with is on, for the talking and hand-holding poses: +1 left, -1 right, 0 nobody. */
  setPartner(k: number, side: number): void {
    (this.extra.array as Float32Array)[k * 4 + 2] = side;
  }
  /** Mark the first n people as changed (just the stride and pose when looks is false). */
  touch(n: number, looks = true): void {
    for (const a of looks ? [...this.attrs, this.extra] : [this.attrs[3]]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = true;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
