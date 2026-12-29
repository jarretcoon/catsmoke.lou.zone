// Lucky the Clown, standing: the Circus Circus roadside sign at its published 123 ft, double-faced, as cabinets with depth, raised letters, real
// neon tubes in their own colours, chasing lamps, turning LED boards and two steel legs. The drawing is in heroLuckyArt.ts.
// Local frame: x across (the viewer's right when facing the front), y up from the pavement, z out of the front face. Both faces read the right
// way round, as the real one's do.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder.ts';
import { LAMPS, LETTERS, M_PER_PX, NOSE, PAGES, PIECES, SCREEN, SCREEN_H, SCREEN_W, TUBES, toSign, type Neon, type Piece, type Pt } from './heroLuckyArt.ts';
import { throughHaze } from './heroNynyKit.ts';

const ATLAS_W = 2048;
/** Atlas texels for each picture pixel: the head and shoes are seen close and far, the big boards behind the screens need less. */
const DENSITY: Readonly<Record<string, number>> = { cabinet: 0.9, panel: 1.3 };

interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
  k: number;
  /** The piece's least corner, picture pixels. */
  u0: number;
  v0: number;
}

/** Shelf packing, tallest first. */
function layOut(): { slots: Map<string, Slot>; height: number } {
  const boxes = PIECES.map((p) => {
    const k = DENSITY[p.key] ?? 1.9;
    const xs = p.ring.map((q) => q[0]);
    const ys = p.ring.map((q) => q[1]);
    const u0 = Math.floor(Math.min(...xs)) - 4;
    const v0 = Math.floor(Math.min(...ys)) - 4;
    return { key: p.key, k, u0, v0, w: Math.ceil((Math.max(...xs) - u0 + 4) * k), h: Math.ceil((Math.max(...ys) - v0 + 4) * k) };
  }).sort((a, b) => b.h - a.h);
  const slots = new Map<string, Slot>();
  let x = 0;
  let y = 0;
  let row = 0;
  for (const b of boxes) {
    if (x + b.w > ATLAS_W) {
      x = 0;
      y += row + 2;
      row = 0;
    }
    slots.set(b.key, { x, y, w: b.w, h: b.h, k: b.k, u0: b.u0, v0: b.v0 });
    x += b.w + 2;
    row = Math.max(row, b.h);
  }
  return { slots, height: y + row };
}

function atlas(b: DistrictBuilder, slots: Map<string, Slot>, height: number, night: boolean): THREE.CanvasTexture {
  const cv = b.res.canvas(ATLAS_W, height);
  const c = cv.getContext('2d')!;
  for (const p of PIECES) {
    const s = slots.get(p.key)!;
    c.save();
    c.beginPath();
    c.rect(s.x, s.y, s.w, s.h);
    c.clip();
    c.translate(s.x, s.y);
    c.scale(s.k, s.k);
    c.translate(-s.u0, -s.v0);
    p.paint(c, night);
    c.restore();
  }
  const t = b.res.texture(new THREE.CanvasTexture(cv));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Triangles gathered by hand, so every face has the normal and picture it should. */
class Mesher {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  /** Set when corners are shared (the tubes); otherwise every three make a triangle. */
  index: number[] = [];
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ta: Pt, tb: Pt, tc: Pt, n?: THREE.Vector3, color?: THREE.Color): void {
    const face = n ?? new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (const [p, t] of [[a, ta], [b, tb], [c, tc]] as Array<[THREE.Vector3, Pt]>) {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(face.x, face.y, face.z);
      this.uv.push(t[0], t[1]);
      if (color) this.col.push(color.r, color.g, color.b);
    }
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.index.length) g.setIndex(this.index);
    g.computeBoundingSphere();
    return g;
  }
}

const NO_UV: Pt = [0, 0];

/** A polygon standing from z0 to z1: its caps carry `uvAt` pictures, its sides one paint. Outline and holes are in sign metres. */
function prism(face: Mesher, side: Mesher, outline: Pt[], holes: Pt[][], z0: number, z1: number, uvAt: (p: Pt) => Pt, paint: THREE.Color, caps: 'front' | 'back' | 'both'): void {
  const v = (p: Pt) => new THREE.Vector2(p[0], p[1]);
  const clean = (r: Pt[]) => r.filter((p, i) => Math.hypot(p[0] - r[(i + r.length - 1) % r.length][0], p[1] - r[(i + r.length - 1) % r.length][1]) > 0.004);
  const turn = (r: Pt[], clockwise: boolean) => (THREE.ShapeUtils.isClockWise(r.map(v)) === clockwise ? r : [...r].reverse());
  const out = turn(clean(outline), false);
  const inner = holes.map((h) => turn(clean(h), true));
  const all = [...out, ...inner.flat()];
  const at = (i: number, z: number) => new THREE.Vector3(all[i][0], all[i][1], z);
  const front = new THREE.Vector3(0, 0, 1);
  const back = new THREE.Vector3(0, 0, -1);
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(out.map(v), inner.map((h) => h.map(v)))) {
    const ccw = (all[j][0] - all[i][0]) * (all[k][1] - all[i][1]) - (all[j][1] - all[i][1]) * (all[k][0] - all[i][0]) > 0;
    const [p, q] = ccw ? [j, k] : [k, j];
    if (caps !== 'back') face.tri(at(i, z1), at(p, z1), at(q, z1), uvAt(all[i]), uvAt(all[p]), uvAt(all[q]), front);
    if (caps !== 'front') face.tri(at(i, z0), at(q, z0), at(p, z0), uvAt(all[i]), uvAt(all[q]), uvAt(all[p]), back);
  }
  let first = 0;
  for (const ring of [out, ...inner]) {
    for (let i = 0; i < ring.length; i++) {
      const a = first + i;
      const c = first + ((i + 1) % ring.length);
      side.tri(at(a, z0), at(c, z0), at(c, z1), NO_UV, NO_UV, NO_UV, undefined, paint);
      side.tri(at(a, z0), at(c, z1), at(a, z1), NO_UV, NO_UV, NO_UV, undefined, paint);
    }
    first += ring.length;
  }
}

/** A glass tube along a path: four sides, no ends, each corner shared by the triangles that meet there. */
function tube(out: Mesher, pts: THREE.Vector3[], r: number): void {
  const path = pts.filter((p, i) => i === 0 || p.distanceToSquared(pts[i - 1]) > 0.0016);
  if (path.length < 2) return;
  const SIDES = 4;
  const up = new THREE.Vector3(0, 0, 1);
  const first = out.pos.length / 3;
  path.forEach((p, i) => {
    const t = new THREE.Vector3().subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize();
    const a = new THREE.Vector3().crossVectors(up, t).normalize();
    const c = new THREE.Vector3().crossVectors(t, a).normalize();
    for (let s = 0; s < SIDES; s++) {
      const k = (s / SIDES) * Math.PI * 2;
      const n = a.clone().multiplyScalar(Math.cos(k)).addScaledVector(c, Math.sin(k));
      out.pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r);
      out.nor.push(n.x, n.y, n.z);
      out.uv.push(0, 0);
    }
  });
  for (let i = 0; i + 1 < path.length; i++) {
    for (let s = 0; s < SIDES; s++) {
      const [p, q] = [first + i * SIDES + s, first + i * SIDES + ((s + 1) % SIDES)];
      out.index.push(p, p + SIDES, q + SIDES, p, q + SIDES, q);
    }
  }
}

/** Drop the points a straight run does not need. */
function thin(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3) return pts;
  const [a, z] = [pts[0], pts[pts.length - 1]];
  let worst = 0;
  let at = 0;
  const len = Math.hypot(z[0] - a[0], z[1] - a[1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len < 1e-6 ? Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]) : Math.abs((z[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (z[1] - a[1])) / len;
    if (d > worst) [worst, at] = [d, i];
  }
  if (worst <= tol) return [a, z];
  return [...thin(pts.slice(0, at + 1), tol).slice(0, -1), ...thin(pts.slice(at), tol)];
}
/** `thin` for a path that may end where it began. */
const simplify = (pts: Pt[], tol = 0.6): Pt[] => {
  const half = Math.floor(pts.length / 2);
  return [...thin(pts.slice(0, half + 1), tol).slice(0, -1), ...thin(pts.slice(half), tol)];
};

/** Day glass and night light for each tube colour. */
const GAS: Readonly<Record<Neon, [number, number]>> = {
  white: [0xe9e6da, 0xfff1d6],
  // round the name: white glass that burns blue-white
  azure: [0x8a2436, 0x3f8dff],
  cyan: [0xe2e4dc, 0x2fc4ff],
  blue: [0xdcd6d4, 0x3560ff],
  red: [0xc25a5c, 0xff1626],
  pink: [0xdc9bb4, 0xff3da4],
  orange: [0xdca376, 0xff7a10],
  yellow: [0xdfc47a, 0xffc21c],
  // the hair and the collar's scrolls are cream and gold glass by day, whatever they light up as
  curl: [0xead79c, 0xff7a10],
  swirl: [0xe0b866, 0x2fc4ff],
  lolly0: [0xdc9bb4, 0xff3da4],
  lolly1: [0xc25a5c, 0xff1626],
  lolly2: [0xe9e6da, 0xfff1d6],
};

/** The little lamps that fill each letter: a dot grid, half a metre to the tile. */
function studs(b: DistrictBuilder, night: boolean): THREE.CanvasTexture {
  const cv = b.res.canvas(64, 64);
  const c = cv.getContext('2d')!;
  c.fillStyle = night ? '#1f46c8' : '#ded6c0';
  c.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const [cx, cy] = [x * 16 + 8 + (y % 2) * 4, y * 16 + 8];
      c.fillStyle = night ? '#a9d4ff' : '#8f8468';
      c.beginPath();
      c.arc(cx, cy, 4.6, 0, Math.PI * 2);
      c.fill();
      if (!night) {
        c.fillStyle = '#fffaf0';
        c.beginPath();
        c.arc(cx - 1.4, cy - 1.4, 2, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  const t = b.res.texture(new THREE.CanvasTexture(cv));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.anisotropy = 8;
  return t;
}

export interface LuckySite {
  x: number;
  z: number;
  y0: number;
  /** Which way the front face looks (0 south, +1.57 east). */
  ry: number;
}

export function* lucky(b: DistrictBuilder, site: LuckySite): Generator<string, void, void> {
  const at = new THREE.Vector3(site.x, site.y0, site.z);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, cast = false): void => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = cast;
    mesh.receiveShadow = false;
    mesh.position.copy(at);
    mesh.rotation.y = site.ry;
    b.add(mesh);
  };
  const mat = <M extends THREE.Material>(m: M): M => b.res.material(throughHaze(m));

  // ---- the painted cabinets ----------------------------------------------------------------------------------------------------------
  const { slots, height } = layOut();
  const day = atlas(b, slots, height, false);
  yield 'lucky paint';
  const dark = atlas(b, slots, height, true);
  yield 'lucky night paint';
  const painted = mat(new THREE.MeshStandardMaterial({ map: day, emissive: 0xffffff, emissiveMap: dark, emissiveIntensity: 0.04, roughness: 0.62, metalness: 0.05 }));
  // the paint stays well under the bloom threshold, so only the tubes and lamps flare and their edges stay sharp
  b.nightGlow(painted, 0.04, 0.5);
  const metal = mat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide }));
  const faces = new Mesher();
  const sides = new Mesher();
  const piece = new Map<string, Piece>(PIECES.map((p) => [p.key, p]));
  for (const p of PIECES) {
    const s = slots.get(p.key)!;
    // each corner keeps the picture point it came from, for the paint
    const metres = p.ring.map(toSign);
    const uv = new Map(metres.map((m, i) => [m, p.ring[i]]));
    const uvAt = (m: Pt): Pt => {
      const [u, v] = uv.get(m)!;
      return [(s.x + (u - s.u0) * s.k) / ATLAS_W, 1 - (s.y + (v - s.v0) * s.k) / height];
    };
    prism(faces, sides, metres, [], -p.depth, p.depth, uvAt, new THREE.Color(p.side), 'both');
  }
  add(faces.geometry(), painted, true);
  add(sides.geometry(), metal, true);
  yield 'lucky cabinets';

  // ---- the raised letters, mirrored in place on the back so they read from there too ----------------------------------------------------
  const lit = studs(b, false);
  const face = mat(new THREE.MeshStandardMaterial({ map: lit, emissive: 0xffffff, emissiveMap: studs(b, true), emissiveIntensity: 0.1, roughness: 0.4 }));
  b.nightGlow(face, 0.1, 0.85);
  const panel = piece.get('panel')!;
  const names = panel.ring.map(toSign);
  const mid = (Math.min(...names.map((p) => p[0])) + Math.max(...names.map((p) => p[0]))) / 2;
  const mirror = (p: Pt): Pt => [2 * mid - p[0], p[1]];
  const letterFaces = new Mesher();
  const letterSides = new Mesher();
  const rim = new THREE.Color(0x9a1c30);
  const Z = panel.depth;
  const raised = 0.34;
  for (const l of LETTERS) {
    const outline = l.outline.map(toSign);
    const holes = l.holes.map((h) => h.map(toSign));
    const world = (p: Pt): Pt => p;
    prism(letterFaces, letterSides, outline, holes, Z, Z + raised, world, rim, 'front');
    prism(letterFaces, letterSides, outline.map(mirror), holes.map((h) => h.map(mirror)), -Z - raised, -Z, world, rim, 'back');
  }
  add(letterFaces.geometry(), face);
  add(letterSides.geometry(), metal);
  yield 'lucky letters';

  // ---- neon --------------------------------------------------------------------------------------------------------------------------
  const gas = new Map<Neon, Mesher>();
  const bend = (on: Neon) => {
    let m = gas.get(on);
    if (!m) gas.set(on, (m = new Mesher()));
    return m;
  };
  // tubes keep clear of whatever stands prouder in front of their own piece (the back face is the same the other way round)
  for (const t of TUBES) {
    const z = piece.get(t.piece)!.depth + t.r + 0.03;
    const path = simplify(t.pts).map(toSign);
    for (const dir of [1, -1]) tube(bend(t.on), path.map((p) => new THREE.Vector3(p[0], p[1], dir * z)), t.r);
  }
  for (const l of LETTERS) {
    for (const ring of [l.outline, ...l.holes]) {
      const path = [...ring, ring[0]].map(toSign);
      tube(bend('azure'), path.map((p) => new THREE.Vector3(p[0], p[1], Z + raised + 0.05)), 0.04);
      tube(bend('azure'), path.map(mirror).map((p) => new THREE.Vector3(p[0], p[1], -Z - raised - 0.05)), 0.04);
    }
  }
  yield 'lucky tubes';
  const glass = new Map<Neon, THREE.MeshStandardMaterial>();
  for (const [on, m] of gas) {
    const [off, light] = GAS[on];
    const tubeMat = mat(new THREE.MeshStandardMaterial({ color: off, emissive: light, emissiveIntensity: 0, roughness: 0.25 }));
    glass.set(on, tubeMat);
    add(m.geometry(), tubeMat);
  }

  // ---- the nose, one each way ----------------------------------------------------------------------------------------------------------
  const red = mat(new THREE.MeshStandardMaterial({ color: 0xc9161f, emissive: 0xff1a22, emissiveIntensity: 0.05, roughness: 0.25 }));
  b.nightGlow(red, 0.05, 0.6);
  const [nx, ny] = toSign(NOSE.at);
  const nr = NOSE.r * M_PER_PX;
  for (const dir of [1, -1]) {
    const ball = new THREE.SphereGeometry(nr, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    ball.rotateX((dir * Math.PI) / 2);
    ball.translate(nx, ny, dir * piece.get('face')!.depth);
    add(ball, red);
  }

  // ---- the LED boards ----------------------------------------------------------------------------------------------------------------
  const cv = b.res.canvas(SCREEN_W, SCREEN_H);
  const c2 = cv.getContext('2d')!;
  PAGES[0](c2);
  const screenTex = b.res.texture(new THREE.CanvasTexture(cv));
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 8;
  const led = mat(new THREE.MeshStandardMaterial({ map: screenTex, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.42, roughness: 0.92 }));
  b.nightGlow(led, 0.42, 0.62);
  const [tl, tr, br, bl] = SCREEN.map(toSign);
  const zs = piece.get('cabinet')!.depth + 0.06;
  const boards = new Mesher();
  for (const dir of [1, -1]) {
    const x = (p: Pt) => (dir > 0 ? p[0] : tl[0] + tr[0] - p[0]);
    const v = (p: Pt) => new THREE.Vector3(x(p), p[1], dir * zs);
    const n = new THREE.Vector3(0, 0, dir);
    // seen from behind, the picture's left corner stands at the sign's +x
    const [a, d, e, f] = dir > 0 ? [bl, br, tr, tl] : [br, bl, tl, tr];
    const at = (p: Pt) => (dir > 0 ? v(p) : new THREE.Vector3(p[0], p[1], -zs));
    boards.tri(at(a), at(d), at(e), [0, 0], [1, 0], [1, 1], n);
    boards.tri(at(a), at(e), at(f), [0, 0], [1, 1], [0, 1], n);
  }
  add(boards.geometry(), led);
  yield 'lucky boards';

  // ---- the steel: two legs from the pavement up into the boards, braced, on the spotted domes they stand on -----------------------------
  const cream = new THREE.Color(0xd9a9b4);
  const steel = new THREE.Color(0x7a1a26);
  const dome = new THREE.Color(0xd8521e);
  const spot = new THREE.Color(0xf4c22c);
  const frame = new Mesher();
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: THREE.Color) =>
    prism(frame, frame, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [], z0, z1, () => NO_UV, color, 'both');
  const [fl, fr] = [toSign([338, 1200])[0], toSign([650, 1200])[0]];
  const under = toSign([500, 1070])[1];
  for (const x of [fl, fr]) {
    box(x - 0.62, x + 0.62, 0, under + 1.2, -0.55, 0.55, cream);
    // the dome: rings of a squashed half ball, spotted
    const R0 = 1.7;
    const H0 = 1.35;
    const SEG = 24;
    const ringAt = (i: number, j: number): THREE.Vector3 => {
      const lat = (i / 6) * (Math.PI / 2);
      const lon = (j / SEG) * Math.PI * 2;
      return new THREE.Vector3(x + Math.cos(lat) * Math.cos(lon) * R0, Math.sin(lat) * H0, Math.cos(lat) * Math.sin(lon) * R0);
    };
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < SEG; j++) {
        const paint = i % 2 === 1 && (j + i) % 3 === 0 ? spot : dome;
        frame.tri(ringAt(i, j), ringAt(i + 1, j), ringAt(i + 1, j + 1), NO_UV, NO_UV, NO_UV, undefined, paint);
        frame.tri(ringAt(i, j), ringAt(i + 1, j + 1), ringAt(i, j + 1), NO_UV, NO_UV, NO_UV, undefined, paint);
      }
    }
  }
  box(fl, fr, under - 0.5, under + 0.1, -0.4, 0.4, steel);
  // the spine up to the head, and the arms that hold the lollipop and gloves out
  for (const [u, v] of [[400, 470], [600, 470]] as Pt[]) {
    const [x, y] = toSign([u, v]);
    box(x - 0.25, x + 0.25, toSign([500, 700])[1], y, -0.3, 0.3, steel);
  }
  add(frame.geometry(), metal, true);
  yield 'lucky steel';

  // ---- the lamps ---------------------------------------------------------------------------------------------------------------------
  const spots: Array<{ x: number; y: number; z: number; i: number; ring: number }> = [];
  for (const run of LAMPS) {
    const path = run.pts.map(toSign);
    const step = run.step * M_PER_PX;
    const z = piece.get(run.piece)!.depth + 0.06;
    let carry = 0;
    let n = 0;
    for (let i = 0; i + 1 < path.length; i++) {
      const [a, d] = [path[i], path[i + 1]];
      const len = Math.hypot(d[0] - a[0], d[1] - a[1]);
      for (; carry < len; carry += step, n++) {
        const x = a[0] + ((d[0] - a[0]) * carry) / len;
        const y = a[1] + ((d[1] - a[1]) * carry) / len;
        for (const dir of [1, -1]) spots.push({ x, y, z: dir * z, i: n, ring: run.ring });
      }
      carry -= len;
    }
  }
  // the lamp strips down both narrow sides of the screens' cabinet
  const cab = piece.get('cabinet')!;
  for (const [a, d] of [[cab.ring[0], cab.ring[3]], [cab.ring[1], cab.ring[2]]] as Array<[Pt, Pt]>) {
    const [p, q] = [toSign(a), toSign(d)];
    const out = a[0] < 500 ? -0.06 : 0.06;
    const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.42);
    for (let i = 1; i < n; i++) for (const z of [-0.6, -0.2, 0.2, 0.6]) spots.push({ x: p[0] + ((q[0] - p[0]) * i) / n + out, y: p[1] + ((q[1] - p[1]) * i) / n, z, i, ring: 0 });
  }
  const bulb = b.res.geometry(new THREE.OctahedronGeometry(0.075, 0));
  const bulbMat = b.res.material(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const lamps = new THREE.InstancedMesh(bulb, bulbMat, spots.length);
  const m4 = new THREE.Matrix4();
  const off = new THREE.Color(0xd9cfae);
  spots.forEach((s, i) => {
    lamps.setMatrixAt(i, m4.makeTranslation(s.x, s.y, s.z));
    lamps.setColorAt(i, off);
  });
  lamps.position.copy(at);
  lamps.rotation.y = site.ry;
  lamps.computeBoundingSphere();
  lamps.matrixAutoUpdate = true;
  b.add(lamps);
  yield 'lucky lamps';

  // ---- what moves: the tubes warm up at dusk, the lollipop turns, the lamps chase and the boards change pages ---------------------------
  const hot = new THREE.Color(0xffd27a).multiplyScalar(1.3);
  const low = new THREE.Color(0xffa030).multiplyScalar(0.3);
  const here = new THREE.Vector3(site.x, site.y0 + 18, site.z);
  const world = b.toWorld(here.x, here.y, here.z);
  let step = -1;
  let page = 0;
  let wipe = 1;
  let held = 0;
  b.every((dt, t, night) => {
    const on = THREE.MathUtils.smoothstep(night, 0.25, 0.75);
    const near = viewer.cam.distanceTo(world) < 900;
    for (const [name, m] of glass) {
      const turn = name.startsWith('lolly') ? (Math.floor(t * 7) % 3 === Number(name.slice(-1)) ? 1 : 0.16) : 1;
      m.emissiveIntensity = on * 0.95 * turn;
      m.color.set(GAS[name][0]).multiplyScalar(1 - 0.75 * on);
    }
    if (!near) return;
    const now = Math.floor(t * 9) * (on > 0.5 ? 1 : 0) + (on > 0.5 ? 1 : 0);
    if (now !== step) {
      step = now;
      spots.forEach((s, i) => lamps.setColorAt(i, on <= 0.5 ? off : (s.i + (s.ring === 1 ? -now : now) + 3000000) % 3 === 0 ? low : hot));
      lamps.instanceColor!.needsUpdate = true;
    }
    held += dt;
    if (held > 6 && wipe >= 1) {
      held = 0;
      wipe = 0;
      page = (page + 1) % PAGES.length;
    }
    if (wipe < 1) {
      wipe = Math.min(1, wipe + dt / 0.6);
      c2.save();
      c2.beginPath();
      c2.rect(0, 0, SCREEN_W * wipe, SCREEN_H);
      c2.clip();
      PAGES[page](c2);
      c2.restore();
      screenTex.needsUpdate = true;
    }
  });

  // ---- what you can walk into: the legs on their domes, and the shoes where they come down to street height -----------------------------
  const solidAt = (x: number, z: number, hw: number, top: number) => {
    const p = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), site.ry).add(at);
    b.collider(p.x - hw, p.x + hw, p.z - hw, p.z + hw, site.y0, site.y0 + top, true);
  };
  for (const x of [fl, fr]) solidAt(x, 0, 1.25, 8);
}
