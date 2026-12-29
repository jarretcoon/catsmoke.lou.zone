import * as THREE from 'three';
import { bottleGeometry } from './bottleShape';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakeGroup } from '../meshBake';
import { makeChaseBulbTexture, makeFanFrondTexture, makeFanTrunkTexture, makePalmFrondTexture, makePalmTrunkTexture, makeSignTexture, rng } from './textures';
import { buildCar, buildDeuceBus } from './vehicles';

// ---------- shared material cache (identical looks share one material) ----------
const matCache = new Map<string, THREE.Material>();
export function mat(color: number, roughness = 0.7, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const key = `s|${color}|${roughness}|${metalness}|${JSON.stringify(extra)}`;
  let m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    matCache.set(key, m);
  }
  return m;
}
export function basic(color: number, extra: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial {
  const key = `b|${color}|${JSON.stringify(extra)}`;
  let m = matCache.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, ...extra });
    matCache.set(key, m);
  }
  return m;
}

export function mesh(geo: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, cast = false): THREE.Mesh {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

let chaseMat: THREE.MeshBasicMaterial | null = null;
/**
 * One shared chasing-bulb material; its texture offset steps every 0.12 s so every marquee chases.
 * signKit.ts tints it every frame: dim glass bulbs by day, a hot chase at night.
 */
export function chaseBulbMaterial(): THREE.MeshBasicMaterial {
  return marqueeMaterial();
}
function marqueeMaterial(): THREE.MeshBasicMaterial {
  if (chaseMat) return chaseMat;
  const tex = makeChaseBulbTexture();
  const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xfff2d8 });
  m.onBeforeRender = () => {
    tex.offset.x = (Math.floor(performance.now() / 120) % 3) / 3;
  };
  chaseMat = m;
  return m;
}

const marqueeGeos = new Map<string, THREE.BufferGeometry>();
/** Bulb quads round the edge of both faces of a w×h sign (each bulb samples one of 3 chase cells). */
function marqueeGeometry(w: number, h: number, depth: number): THREE.BufferGeometry {
  const key = `${w}|${h}|${depth}`;
  let g = marqueeGeos.get(key);
  if (g) return g;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const spacing = 0.34;
  const bs = Math.min(0.24, h * 0.08);
  const inset = bs * 0.75;
  const pts: Array<[number, number]> = [];
  const hw = w / 2 - inset;
  const hh = h / 2 - inset;
  const per = 4 * (hw + hh);
  const n = Math.max(8, Math.round(per / spacing));
  for (let i = 0; i < n; i++) {
    let d = (i / n) * per;
    if (d < 2 * hw) pts.push([-hw + d, hh]);
    else if ((d -= 2 * hw) < 2 * hh) pts.push([hw, hh - d]);
    else if ((d -= 2 * hh) < 2 * hw) pts.push([hw - d, -hh]);
    else pts.push([-hw, -hh + (d - 2 * hw)]);
  }
  for (const face of [1, -1]) {
    const z = face * (depth / 2 + 0.012);
    pts.forEach(([px, py], i) => {
      const k = i % 3;
      const u0 = k / 3 + 0.01;
      const u1 = (k + 1) / 3 - 0.01;
      const base = pos.length / 3;
      const s = bs / 2;
      // Front face winds CCW toward +z, back face mirrored in x so it winds toward -z
      const xs = face > 0 ? [px - s, px + s] : [px + s, px - s];
      pos.push(xs[0], py - s, z, xs[1], py - s, z, xs[1], py + s, z, xs[0], py + s, z);
      for (let q = 0; q < 4; q++) nor.push(0, 0, face);
      uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
  }
  g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  marqueeGeos.set(key, g);
  return g;
}

/** Neon-tube sign board; big ones (≥ 6 m × 1.5 m) also get a chasing-bulb marquee border on both faces. */
export function neonSign(text: string, bg: string, fg: string, width = 8, height = 1.9, subtext?: string, depth = 0.28): THREE.Mesh {
  const sign = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), new THREE.MeshBasicMaterial({ map: makeSignTexture(text, bg, fg, subtext) }));
  if (width >= 6 && height >= 1.5) sign.add(new THREE.Mesh(marqueeGeometry(width, height, depth), marqueeMaterial()));
  return sign;
}

// ---------- vegetation ----------
interface PalmKit {
  trunk: THREE.MeshStandardMaterial;
  frond: THREE.MeshStandardMaterial;
  frondPink: THREE.MeshStandardMaterial;
  dates: THREE.MeshStandardMaterial;
  trunks: Map<string, THREE.BufferGeometry>;
  crowns: THREE.BufferGeometry[];
  clusters: THREE.BufferGeometry[];
  /** The Washingtonia fan palm the Strip is lined with: ringed grey trunk, alpha-tested fan fronds, a skirt of dead straw fronds. */
  fanTrunk: THREE.MeshStandardMaterial;
  fanFrond: THREE.MeshStandardMaterial;
  skirt: THREE.MeshStandardMaterial;
  fanCrowns: THREE.BufferGeometry[];
  skirts: THREE.BufferGeometry[];
}
let palmKitCache: PalmKit | null = null;

/** A drooping pinnate frond along +x: rachis arcs up then down, the two leaflet rows fold up into a V. */
function frondGeometry(len: number, droop: number, width: number, fold: number): THREE.BufferGeometry {
  const N = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = t * len;
    const y = len * (0.32 * t - droop * t * t);
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + t * 1.02)), 0.65);
    pos.push(x, y + fold * w, -w, x, y, 0, x, y + fold * w, w);
    uv.push(0, t, 0.5, t, 1, t);
  }
  for (let i = 0; i < N; i++) {
    const a = i * 3;
    const b2 = (i + 1) * 3;
    idx.push(a, a + 1, b2 + 1, a, b2 + 1, b2, a + 1, a + 2, b2 + 2, a + 1, b2 + 2, b2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function crownGeometry(variant: number): THREE.BufferGeometry {
  const R = rng(variant * 7 + 3);
  const parts: THREE.BufferGeometry[] = [];
  const n = 15;
  for (let i = 0; i < n; i++) {
    const tier = i % 3; // 0 = upright young fronds, 1 = spreading, 2 = drooping old fronds
    const az = (i / n) * Math.PI * 2 + (R() - 0.5) * 0.35;
    const len = (tier === 0 ? 2.7 : tier === 1 ? 3.4 : 3.1) + R() * 0.7;
    const droop = (tier === 0 ? 0.25 : tier === 1 ? 0.6 : 1.0) + R() * 0.3;
    const g = frondGeometry(len, droop, 0.62, 0.32);
    g.rotateZ((tier === 0 ? 0.75 : tier === 1 ? 0.22 : -0.25) + (R() - 0.5) * 0.25);
    g.rotateX((R() - 0.5) * 0.3);
    g.rotateY(az);
    g.translate(0, tier === 2 ? -0.25 : 0, 0);
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return merged;
}

function dateClusterGeometry(variant: number): THREE.BufferGeometry {
  const R = rng(variant * 13 + 5);
  const parts: THREE.BufferGeometry[] = [];
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2 + R();
    const cx = Math.cos(a) * 0.32;
    const cz = Math.sin(a) * 0.32;
    for (let k = 0; k < 6; k++) {
      const s = new THREE.IcosahedronGeometry(0.07 + R() * 0.03, 0);
      s.translate(cx + (R() - 0.5) * 0.22, -0.35 - R() * 0.45, cz + (R() - 0.5) * 0.22);
      parts.push(s);
    }
  }
  const merged = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return merged;
}

/** Curved, tapering trunk with a flared foot and a boot of old frond bases under the crown. */
function trunkGeometry(h: number, lean: number, fan = false): THREE.BufferGeometry {
  const radial = 8;
  const rings = 10;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    const y = t * h;
    const ox = lean * h * Math.pow(t, 1.7);
    let r = 0.2 + 0.1 * Math.pow(1 - t, 5) + 0.05 * (1 - t);
    if (t > 0.88) r += 0.14 * ((t - 0.88) / 0.12);
    if (fan) r = 0.17 + 0.1 * Math.pow(1 - t, 4) + (t > 0.93 ? 0.05 * ((t - 0.93) / 0.07) : 0); // slim, a little fatter at the foot and under the crown
    for (let k = 0; k <= radial; k++) {
      const a = (k / radial) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      pos.push(ox + c * r, y, s * r);
      const n = new THREE.Vector3(c, 0.08, s).normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(fan ? (k / radial) * 3 : k / radial, fan ? y / 1.6 : y / 0.5);
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let k = 0; k < radial; k++) {
      const a = j * (radial + 1) + k;
      const b2 = a + radial + 1;
      idx.push(a, b2, a + 1, a + 1, b2, b2 + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/**
 * One fan frond pointing along +z from the origin: a thin stalk, then a half-fan of radius r on its end, textured with the fan-frond picture (u = 0.5 + x / (2 r), v = reach / r). Its edges fold down by
 * `fold` of their reach and its far side sags by `sag` of its length, so a frond is a shallow roof that droops at the tip.
 */
function fanFrondGeometry(stalk: number, r: number, half: number, fold: number, sag: number): THREE.BufferGeometry {
  const ARC = 9;
  const w = 0.06;
  const pos: number[] = [-w, 0, 0, w, 0, 0, w, 0, stalk, -w, 0, stalk, 0, 0, stalk];
  const uv: number[] = [0.485, 0.02, 0.515, 0.02, 0.515, 0.09, 0.485, 0.09, 0.5, 0.0];
  const idx: number[] = [0, 1, 2, 0, 2, 3];
  for (let i = 0; i <= ARC; i++) {
    const phi = -half + (2 * half * i) / ARC;
    const reach = r * Math.cos(phi);
    const x = r * Math.sin(phi);
    pos.push(x, -fold * r * Math.abs(Math.sin(phi)) - sag * reach, stalk + reach);
    uv.push(0.5 + x / (2 * r), reach / r);
  }
  for (let i = 0; i < ARC; i++) idx.push(4, 5 + i, 6 + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The fan crown's tiers: how many fronds, how high they point above the horizontal (radians), stalk length, fan radius, edge fold, tip sag. */
const FAN_TIERS = [
  { n: 6, elev: 1.3, stalk: 0.7, r: 0.8, fold: 0.3, sag: 0 },
  { n: 10, elev: 0.7, stalk: 1.1, r: 1.1, fold: 0.35, sag: 0.25 },
  { n: 12, elev: 0.14, stalk: 1.25, r: 1.15, fold: 0.4, sag: 0.45 },
  { n: 10, elev: -0.5, stalk: 1.15, r: 1.05, fold: 0.35, sag: 0.3 },
];

function fanCrownGeometry(variant: number): THREE.BufferGeometry {
  const R = rng(variant * 11 + 7);
  const parts: THREE.BufferGeometry[] = [];
  let i = 0;
  for (const t of FAN_TIERS) {
    for (let k = 0; k < t.n; k++, i++) {
      const g = fanFrondGeometry(t.stalk, t.r * (0.92 + R() * 0.16), 1.4, t.fold, t.sag);
      g.rotateX(-(t.elev + (R() - 0.5) * 0.2));
      g.rotateY((k / t.n) * Math.PI * 2 + R() * 0.4 + i * 0.5);
      g.translate(0, 0.1, 0);
      parts.push(g);
    }
  }
  const merged = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return merged;
}

/** The skirt of dead fronds under the crown: three rings of hanging straw strips, each ring longer than the one above and offset half a step. */
function skirtGeometry(variant: number): THREE.BufferGeometry {
  const R = rng(variant * 17 + 3);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let ring = 0; ring < 3; ring++) {
    const n = 15;
    for (let k = 0; k < n; k++) {
      const yaw = ((k + ring * 0.5) / n) * Math.PI * 2 + R() * 0.2;
      const len = (1.0 + ring * 0.45) * (0.85 + R() * 0.3);
      const w = 0.62;
      const out = 0.35 + ring * 0.13;
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      // a pointed strip hanging from 0.3 out from the trunk: the top edge across, the tip down and out
      const ax = -w / 2;
      const bx = w / 2;
      const base = pos.length / 3;
      const tri = [c * ax + s * 0.3, 0.25, -s * ax + c * 0.3, c * bx + s * 0.3, 0.25, -s * bx + c * 0.3, s * (0.3 + out), 0.25 - len, c * (0.3 + out)];
      // the strip twice, the second turned round on its own vertices (own normals): the skirt is plain one-sided paint so the batcher folds it into the cell's shared mesh instead of drawing it apart
      pos.push(...tri, ...tri);
      idx.push(base, base + 1, base + 2, base + 3, base + 5, base + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // The static batcher only folds meshes with position + normal + uv: without a uv every palm's skirt stayed its own draw call.
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function palmKit(): PalmKit {
  if (palmKitCache) return palmKitCache;
  const frondTex = makePalmFrondTexture();
  palmKitCache = {
    trunk: new THREE.MeshStandardMaterial({ map: makePalmTrunkTexture(), roughness: 0.95 }),
    frond: new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, color: 0xcfc2a2 }),
    frondPink: new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.55, color: 0xff9ad6, emissive: 0xff2b9e, emissiveIntensity: 0.8 }),
    dates: mat(0xc8782a, 0.7),
    trunks: new Map(),
    crowns: [0, 1, 2, 3].map(crownGeometry),
    clusters: [0, 1].map(dateClusterGeometry),
    fanTrunk: new THREE.MeshStandardMaterial({ map: makeFanTrunkTexture(), roughness: 1 }),
    fanFrond: new THREE.MeshStandardMaterial({ map: makeFanFrondTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, flatShading: true, color: 0xcfc2a2 }),
    skirt: mat(0xa8925f, 1),
    fanCrowns: [0, 1, 2, 3].map(fanCrownGeometry),
    skirts: [0, 1, 2, 3].map(skirtGeometry),
  };
  // they never change, so copies may wear a material of their own (src/streaming/cheapDraws.ts)
  for (const m of [palmKitCache.trunk, palmKitCache.frond, palmKitCache.dates, palmKitCache.fanTrunk, palmKitCache.fanFrond, palmKitCache.skirt]) m.userData.still = true;
  return palmKitCache;
}

export interface PalmPiece {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  matrix: THREE.Matrix4;
  cast: boolean;
}

/**
 * The pieces of one palm (shared geometry + a transform each). By default a Washingtonia fan palm as the Strip
 * is lined with (the photos: a slim ringed grey trunk, a shaggy skirt of dead fronds, a round crown of fan fronds):
 * trunk, crown, skirt. `kind: 'date'` is the Canary-style date palm (ringed brown trunk, drooping pinnate crown,
 * a date cluster), and a pink neon palm is always one. Either way 3 materials, so the static batcher folds each
 * map cell's palms into a few draw calls.
 */
export function palmPieces(height = 7.5, pinkNeon = false, seed = 0, kind: 'fan' | 'date' = 'fan'): PalmPiece[] {
  const kit = palmKit();
  if (kind === 'fan' && !pinkNeon) return fanPalmPieces(kit, height, seed);
  const R = rng(Math.round(seed * 1000) + 17);
  const hb = Math.max(1.5, Math.round(height * 2) / 2);
  const li = Math.abs(Math.round(seed)) % 3;
  const lean = [0.025, 0.05, 0.085][li];
  const key = `${hb}|${li}`;
  let trunk = kit.trunks.get(key);
  if (!trunk) {
    trunk = trunkGeometry(hb, lean);
    kit.trunks.set(key, trunk);
  }
  const yaw = R() * Math.PI * 2;
  const base = new THREE.Matrix4().makeRotationY(yaw);
  const s = Math.min(1.1, Math.max(0.55, Math.sqrt(hb / 8)));
  const crown = base
    .clone()
    .multiply(new THREE.Matrix4().makeTranslation(lean * hb, hb, 0))
    .multiply(new THREE.Matrix4().makeRotationY(R() * Math.PI * 2))
    .multiply(new THREE.Matrix4().makeScale(s, s, s));
  return [
    { geo: trunk, mat: kit.trunk, matrix: base, cast: true },
    { geo: kit.crowns[Math.floor(R() * kit.crowns.length)], mat: pinkNeon ? kit.frondPink : kit.frond, matrix: crown, cast: true },
    { geo: kit.clusters[Math.floor(R() * kit.clusters.length)], mat: kit.dates, matrix: crown, cast: false },
  ];
}

function fanPalmPieces(kit: PalmKit, height: number, seed: number): PalmPiece[] {
  const R = rng(Math.round(seed * 1000) + 17);
  const hb = Math.max(1.5, Math.round(height * 2) / 2);
  const li = Math.abs(Math.round(seed)) % 3;
  const lean = [0.02, 0.04, 0.07][li];
  const key = `${hb}|${li}|fan`;
  let trunk = kit.trunks.get(key);
  if (!trunk) {
    trunk = trunkGeometry(hb, lean, true);
    kit.trunks.set(key, trunk);
  }
  const base = new THREE.Matrix4().makeRotationY(R() * Math.PI * 2);
  const s = Math.min(1.1, Math.max(0.6, Math.sqrt(hb / 8)));
  const crown = base
    .clone()
    .multiply(new THREE.Matrix4().makeTranslation(lean * hb, hb, 0))
    .multiply(new THREE.Matrix4().makeRotationY(R() * Math.PI * 2))
    .multiply(new THREE.Matrix4().makeScale(s, s, s));
  const v = Math.floor(R() * kit.fanCrowns.length);
  return [
    { geo: trunk, mat: kit.fanTrunk, matrix: base, cast: true },
    { geo: kit.fanCrowns[v], mat: kit.fanFrond, matrix: crown, cast: true },
    { geo: kit.skirts[v], mat: kit.skirt, matrix: crown, cast: false },
  ];
}

export function palmTree(height = 7.5, pinkNeon = false, seed = 0, kind: 'fan' | 'date' = 'fan'): THREE.Group {
  const g = new THREE.Group();
  for (const p of palmPieces(height, pinkNeon, seed, kind)) {
    const m = new THREE.Mesh(p.geo, p.mat);
    m.applyMatrix4(p.matrix);
    m.castShadow = p.cast;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

const cypressGeos = new Map<string, THREE.BufferGeometry[]>();
/** Italian cypress: a lumpy flame-shaped column with a few outer tufts, not a cone. */
export function cypressTree(h = 5.4): THREE.Group {
  const hb = Math.max(1.5, Math.round(h * 2) / 2);
  const variant = Math.round(hb * 2) % 3;
  const key = `${hb}|${variant}`;
  let geos = cypressGeos.get(key);
  if (!geos) {
    const R = rng(Math.round(hb * 100) + variant);
    const r0 = 0.5 + hb * 0.045;
    const pts: THREE.Vector2[] = [];
    const rows = 12;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const r = i === rows ? 0 : r0 * Math.pow(Math.sin(Math.PI * (0.08 + 0.92 * Math.pow(t, 0.85))), 0.7) * (1 - 0.3 * t) + 0.02;
      pts.push(new THREE.Vector2(r, 0.7 + t * hb));
    }
    const body = new THREE.LatheGeometry(pts, 10);
    const p = body.attributes.position as THREE.BufferAttribute;
    const ph = R() * 6;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const a = Math.atan2(z, x);
      const n = 1 + 0.14 * Math.sin(a * 3 + y * 2.3 + ph) + 0.08 * Math.sin(a * 5 - y * 3.7 + ph * 2);
      p.setXYZ(i, x * n, y, z * n);
    }
    body.computeVertexNormals();
    const tufts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 7; k++) {
      const t = 0.15 + (k / 7) * 0.7;
      const a = k * 2.4 + R();
      const rr = r0 * Math.pow(Math.sin(Math.PI * (0.08 + 0.92 * Math.pow(t, 0.85))), 0.7) * (1 - 0.3 * t);
      const tuft = new THREE.IcosahedronGeometry(0.3 + R() * 0.14, 1);
      tuft.scale(1, 1.7, 1);
      tuft.translate(Math.cos(a) * rr * 0.85, 0.7 + t * hb, Math.sin(a) * rr * 0.85);
      tufts.push(tuft);
    }
    const tuftGeo = mergeGeometries(tufts, false)!;
    for (const t of tufts) t.dispose();
    geos = [new THREE.CylinderGeometry(0.1, 0.16, 1.0, 6).translate(0, 0.5, 0), body, tuftGeo];
    cypressGeos.set(key, geos);
  }
  const g = new THREE.Group();
  g.add(mesh(geos[0], mat(0x453020, 0.9)));
  g.add(mesh(geos[1], mat(0x214a2c, 0.9), 0, 0, 0, true));
  g.add(mesh(geos[2], mat(0x2f5e36, 0.88), 0, 0, 0, true));
  return g;
}

let planterGeos: { mound: THREE.BufferGeometry; bloom: THREE.BufferGeometry; ball: THREE.BufferGeometry } | null = null;

/**
 * A raised bed the way the Strip's resorts plant them (the photos: a kerbed bed packed with foliage under massed blooms, clipped round shrubs set among them),
 * not a soil slab with a line of beads. Overlapping leaf mounds cover the soil, flower clusters sit on top of them, round shrubs break the line in the longer beds.
 */
export function planter(w: number, d: number, flowers = 0xff5e8e): THREE.Group {
  const g = new THREE.Group();
  planterGeos ??= { mound: new THREE.IcosahedronGeometry(1, 0), bloom: new THREE.IcosahedronGeometry(0.075, 0), ball: new THREE.IcosahedronGeometry(0.34, 1) };
  const { mound, bloom, ball } = planterGeos;
  g.add(mesh(new THREE.BoxGeometry(w, 0.6, d), mat(0xcbbca6, 0.8), 0, 0.3, 0));
  g.add(mesh(new THREE.BoxGeometry(w + 0.12, 0.08, d + 0.12), mat(0xd8cbb6, 0.7), 0, 0.62, 0));
  g.add(mesh(new THREE.BoxGeometry(w - 0.2, 0.25, d - 0.2), mat(0x4a3a2a, 0.95), 0, 0.6, 0));
  const R = rng(Math.round(w * 10) * 131 + Math.round(d * 10) * 17 + (flowers & 0xffff));
  const greens = [mat(0x2f6b34, 0.85), mat(0x3f8040, 0.85), mat(0x24592d, 0.9)];
  const light = new THREE.Color(flowers).lerp(new THREE.Color(0xffffff), 0.45).getHex();
  const blooms = [mat(flowers, 0.7), mat(light, 0.7), mat(0xffe066, 0.7)];
  const area = w * d;
  // R2 low-discrepancy points fill the bed evenly (the golden-ratio steps this used before laid everything on a diagonal)
  const pt = (i: number): [number, number] => [(0.5 + i * 0.7548776662466927) % 1, (0.5 + i * 0.5698402909980532) % 1];
  const nMound = Math.max(7, Math.round(area * 5));
  for (let i = 0; i < nMound; i++) {
    const [u, v] = pt(i);
    const r = 0.26 + R() * 0.13;
    const m = mesh(mound, greens[i % 3], (u - 0.5) * (w - 0.62), 0.71, (v - 0.5) * (d - 0.62));
    m.scale.set(r, r * 0.62, r);
    g.add(m);
  }
  const nCluster = Math.max(4, Math.round(area * 2.2));
  for (let i = 0; i < nCluster; i++) {
    const [u, v] = pt(i + 7);
    const cx = (u - 0.5) * (w - 0.8);
    const cz = (v - 0.5) * (d - 0.8);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + i;
      const pick = (i * 7 + k) % 6;
      g.add(mesh(bloom, blooms[pick < 3 ? 0 : pick < 5 ? 1 : 2], cx + Math.cos(a) * 0.1, 0.9 + (k % 2) * 0.05 + R() * 0.05, cz + Math.sin(a) * 0.1));
    }
  }
  // clipped round shrubs along the middle of the longer beds
  if (area >= 5) {
    const n = Math.floor(area / 5);
    const alongX = w >= d;
    const span = (alongX ? w : d) - 0.9;
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.5) / n - 0.5) * span;
      const sh = mesh(ball, greens[2], alongX ? t : 0, 0.9, alongX ? 0 : t);
      sh.scale.set(1, 0.85, 1);
      g.add(sh);
    }
  }
  return g;
}

/** Desert landscaping bits for the median and plazas: shared rock / agave / shrub geometries. */
let desertKit: { rocks: THREE.BufferGeometry[]; agave: THREE.BufferGeometry[]; shrub: THREE.BufferGeometry[] } | null = null;
export function desertPlantKit(): { rocks: THREE.BufferGeometry[]; agave: THREE.BufferGeometry[]; shrub: THREE.BufferGeometry[] } {
  if (desertKit) return desertKit;
  const rocks = [0, 1, 2].map((v) => {
    // A boulder: a rounded, lumpy block with a flat foot, wider than tall, the way the decomposed-granite beds are set with them
    const R = rng(v * 19 + 2);
    const g = new THREE.IcosahedronGeometry(0.4, 1);
    const p = g.attributes.position as THREE.BufferAttribute;
    const sx = 0.9 + R() * 0.4;
    const sy = 0.55 + R() * 0.25;
    const sz = 0.85 + R() * 0.4;
    const ph = R() * 6;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const n = 1 + 0.16 * Math.sin(x * 9 + ph) * Math.cos(z * 8 + ph * 1.7) + 0.1 * Math.sin(y * 11 + ph * 0.6);
      p.setXYZ(i, x * n * sx, Math.max(-0.06, y * n) * sy, z * n * sz);
    }
    g.computeVertexNormals();
    return g;
  });
  const agave = [0, 1].map((v) => {
    // Three rings of flat, pointed blades round a spear: the heart stands up, the middle ring leans out, the outer ring arches over
    const R = rng(v * 23 + 9);
    const leaves: THREE.BufferGeometry[] = [];
    const rings = [
      { n: 6, len: 0.7, lean: 0.22, w: 0.075 },
      { n: 8, len: 0.95, lean: 0.75, w: 0.1 },
      { n: 9, len: 1.05, lean: 1.15, w: 0.11 },
    ];
    rings.forEach((rg, ri) => {
      for (let k = 0; k < rg.n; k++) {
        const a = (k / rg.n) * Math.PI * 2 + ri * 0.4 + R() * 0.25;
        const len = rg.len * (0.88 + R() * 0.24);
        const leaf = new THREE.ConeGeometry(rg.w, len, 4, 1);
        leaf.scale(1, 1, 0.3);
        leaf.translate(0, len / 2, 0);
        leaf.rotateZ(-(rg.lean + R() * 0.16));
        leaf.rotateY(a);
        leaf.translate(0, 0.02 + ri * 0.02, 0);
        leaves.push(leaf);
      }
    });
    const g = mergeGeometries(leaves, false)!;
    for (const l of leaves) l.dispose();
    return g;
  });
  const shrub = [0, 1].map((v) => {
    // Round desert sage: five lumpy domes heaped into one bush
    const R = rng(v * 29 + 4);
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 5; k++) {
      const s = new THREE.IcosahedronGeometry(0.2 + R() * 0.1, 1);
      const p = s.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const n = 1 + Math.sin(p.getX(i) * 23 + v) * Math.sin(p.getZ(i) * 19 + k) * 0.12;
        p.setXYZ(i, p.getX(i) * n, Math.max(-0.05, p.getY(i)) * n, p.getZ(i) * n);
      }
      s.computeVertexNormals();
      s.scale(1, 0.8, 1);
      const a = (k / 5) * Math.PI * 2 + R();
      const rad = k === 0 ? 0 : 0.2 + R() * 0.1;
      s.translate(Math.cos(a) * rad, 0.04 + (k === 0 ? 0.12 : R() * 0.08), Math.sin(a) * rad);
      parts.push(s);
    }
    const g = mergeGeometries(parts, false)!;
    for (const p of parts) p.dispose();
    return g;
  });
  desertKit = { rocks, agave, shrub };
  return desertKit;
}

// ---------- street furniture ----------
/** Lantern glass for the Strip light poles; strip.ts drives its night glow. */
export const streetLampGlass = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffd596, emissiveIntensity: 0.25, roughness: 0.25 });

/**
 * Strip-style decorative light pole: fluted bronze shaft on a stepped base, scroll brackets carrying
 * twin lantern housings with glowing glass, a ball finial, and vertical event banners.
 */
export function stripLightPole(bannerColor = 0xd4a640): { group: THREE.Group; bulbs: THREE.Mesh[] } {
  const g = new THREE.Group();
  const pole = mat(0x2a2622, 0.4, 0.7);
  const gold = mat(0x9a7a3a, 0.35, 0.8);
  g.add(mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.35, 12), pole, 0, 0.175, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.9, 12), pole, 0, 0.8, 0, true));
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), gold, 0, 1.28, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.4, 12), pole, 0, 5.0, 0, true));
  for (const y of [3.4, 7.4]) g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), gold, 0, y, 0));
  const bulbs: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const arm = mesh(new THREE.BoxGeometry(1.5, 0.08, 0.08), pole, s * 0.8, 8.45, 0);
    g.add(arm);
    // Scroll bracket under the arm
    const scroll = mesh(new THREE.TorusGeometry(0.38, 0.035, 5, 10, Math.PI), pole, s * 0.55, 8.07, 0);
    scroll.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(scroll);
    // Lantern: cap, glowing hex glass, bottom bowl
    g.add(mesh(new THREE.ConeGeometry(0.3, 0.3, 6), pole, s * 1.55, 8.42, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 6), gold, s * 1.55, 8.62, 0));
    const glass = mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.5, 6), streetLampGlass, s * 1.55, 8.02, 0);
    g.add(glass);
    bulbs.push(glass);
    g.add(mesh(new THREE.CylinderGeometry(0.17, 0.08, 0.14, 6), pole, s * 1.55, 7.71, 0));
  }
  // Vertical street banners (the Strip hangs event banners on its poles)
  const banner = mat(bannerColor, 0.75, 0, { side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.BoxGeometry(0.03, 1.6, 0.7), banner, s * 0.16, 6.2, s * 0.35));
    g.add(mesh(new THREE.BoxGeometry(0.04, 0.04, 0.8), gold, s * 0.16, 7.02, s * 0.35));
  }
  g.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), gold, 0, 9.0, 0));
  g.add(mesh(new THREE.ConeGeometry(0.06, 0.3, 6), gold, 0, 9.28, 0));
  return { group: g, bulbs };
}

/**
 * The Strip's crash-rated steel post (Clark County has set thousands along the curbs): a tapered shaft on a flared base collar,
 * a lip under a domed cap. The pale reflective band round it is a second geometry so it can take its own colour.
 * The origin is the foot of the post; `mid` shifts it so the origin is mid-height (what bollard() has always been).
 */
const bollardGeos = new Map<boolean, { post: THREE.BufferGeometry; band: THREE.BufferGeometry }>();
export function bollardGeometry(mid = false): { post: THREE.BufferGeometry; band: THREE.BufferGeometry } {
  let r = bollardGeos.get(mid);
  if (!r) {
    const dy = mid ? -0.475 : 0;
    const shaft = new THREE.CylinderGeometry(0.1, 0.11, 1.05, 10, 1, true).translate(0, 0.525 + dy, 0);
    const foot = new THREE.CylinderGeometry(0.126, 0.138, 0.07, 10).translate(0, 0.035 + dy, 0);
    const lip = new THREE.CylinderGeometry(0.113, 0.113, 0.028, 10, 1, true).translate(0, 1.052 + dy, 0);
    const dome = new THREE.SphereGeometry(0.105, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.066 + dy, 0);
    const band = new THREE.CylinderGeometry(0.1062, 0.1072, 0.07, 10, 1, true).translate(0, 0.8 + dy, 0);
    r = { post: mergeGeometries([shaft, foot, lip, dome], false)!, band };
    bollardGeos.set(mid, r);
  }
  return r;
}

/** Pale reflective band material for the bollards (same roughness and metal bucket as the steel, so it bakes into the same draw). */
export const bollardBandMat = (): THREE.MeshStandardMaterial => mat(0xcdd0d4, 0.45, 0.6); // the post's own roughness/metal bucket, so the street batch needs no extra draw call per cell for the band

export function bollard(): THREE.Mesh {
  const g = bollardGeometry(true);
  const post = mesh(g.post, mat(0x2a2622, 0.45, 0.6), 0, 0.475, 0);
  post.add(mesh(g.band, bollardBandMat()));
  return post;
}

/**
 * A knockable street prop (b.prop) lives outside the static batch, so fold its plain meshes into a couple of vertex-coloured ones first.
 * Anything placed with b.add / pushed into a district's list is folded by the batch itself: leave those as built.
 */
export function bakedProp<T extends THREE.Group>(g: T): T {
  bakeGroup(g);
  return g;
}

/** A steel litter bin with a black liner folded over its rim and bulging above it. */
export function trashCan(): THREE.Group {
  const g = new THREE.Group();
  const steel = mat(0x2b3a2f, 0.6, 0.3);
  const trim = mat(0x1c241e, 0.5, 0.4);
  const liner = mat(0x101114, 0.5); // roughness 0.5 and up: the street batch keeps its bucket count (a glossier liner would add one per cell with a bin)
  g.add(mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.95, 14), steel, 0, 0.475, 0, true));
  g.add(mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.04, 14), trim, 0, 0.02, 0)); // foot ring
  for (const y of [0.18, 0.78]) g.add(mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.05, 14), trim, 0, y, 0));
  g.add(mesh(new THREE.TorusGeometry(0.325, 0.022, 6, 18).rotateX(Math.PI / 2), trim, 0, 0.955, 0)); // rim
  // the liner: a bag skirt hanging over the outside of the rim and the contents bulging out of the top
  g.add(mesh(new THREE.CylinderGeometry(0.338, 0.33, 0.11, 14, 1, true), liner, 0, 0.9, 0));
  g.add(mesh(new THREE.SphereGeometry(0.3, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), liner, 0, 0.955, 0));
  return g;
}

/** Sand-topped ash urn — Strip smokers' meeting point. */
export function ashUrn(): THREE.Group {
  const g = new THREE.Group();
  const steel = mat(0x8a8f99, 0.3, 0.85);
  const dark = mat(0x5d626b, 0.35, 0.85);
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.8, 12), steel, 0, 0.4, 0, true));
  g.add(mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.05, 12), dark, 0, 0.025, 0)); // plinth ring
  g.add(mesh(new THREE.CylinderGeometry(0.212, 0.212, 0.03, 12), dark, 0, 0.55, 0)); // mid band
  g.add(mesh(new THREE.TorusGeometry(0.205, 0.016, 6, 16).rotateX(Math.PI / 2), steel, 0, 0.8, 0)); // rolled rim
  g.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 12), mat(0xe2d3b2, 0.95), 0, 0.81, 0));
  for (let i = 0; i < 4; i++) {
    const butt = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 5), mat(0xd59a52, 0.8), Math.cos(i * 1.7) * 0.1, 0.84, Math.sin(i * 1.7) * 0.1);
    butt.rotation.z = 1.3;
    butt.rotation.y = i;
    g.add(butt);
  }
  return g;
}

/**
 * A bank of coin-operated newspaper boxes (the free-paper and city-paper racks that stand on every Strip corner): each is a coloured
 * lower body with a masthead plate, a window door with the paper showing behind glass, a handle, and a coin head on top; they stand on
 * one steel plinth. The front faces +Z; the bank is centred on x = 0 with the boxes 0.5 m apart.
 */
export function newsRack(colors: number[] = [0xd8352b, 0x2c6bd1, 0xf2c230, 0x2f9e57]): THREE.Group {
  const g = new THREE.Group();
  const n = colors.length;
  const plinth = mat(0x2a2d33, 0.6, 0.4);
  const cream = mat(0xefe6cc, 0.8);
  const ink = mat(0x23262b, 0.85);
  const recess = mat(0x1b1e23, 0.9);
  const paper = mat(0xe9e4d2, 0.9);
  const photo = mat(0x6d7681, 0.9);
  const chrome = mat(0xb9bdc4, 0.35, 0.85);
  const glassMat = mat(0xaec2d0, 0.08, 0.2, { transparent: true, opacity: 0.3, depthWrite: false });
  const glass: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cast = false) => g.add(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, cast));
  box(n * 0.5 + 0.04, 0.1, 0.44, plinth, 0, 0.05, 0, true);
  colors.forEach((c, i) => {
    const x = (i - (n - 1) / 2) * 0.5;
    const col = new THREE.Color(c);
    const body = mat(c, 0.45, 0.25);
    const dark = mat(col.clone().multiplyScalar(0.55).getHex(), 0.5, 0.25);
    const light = mat(col.clone().lerp(new THREE.Color(0xffffff), 0.18).getHex(), 0.45, 0.25);
    box(0.46, 0.42, 0.4, body, x, 0.31, 0, true); // lower body
    box(0.38, 0.15, 0.008, cream, x, 0.36, 0.204); // masthead plate
    box(0.38, 0.035, 0.01, dark, x, 0.4, 0.2055); // its coloured header
    box(0.3, 0.016, 0.006, ink, x, 0.375, 0.2085); // title and two lines of small print
    box(0.24, 0.01, 0.006, ink, x, 0.335, 0.2085);
    box(0.3, 0.01, 0.006, ink, x, 0.315, 0.2085);
    box(0.46, 0.46, 0.4, light, x, 0.75, 0, true); // window door
    box(0.36, 0.32, 0.004, recess, x, 0.76, 0.2015);
    box(0.3, 0.24, 0.004, paper, x, 0.77, 0.2045); // the paper behind the glass
    box(0.12, 0.09, 0.002, photo, x - 0.07, 0.8, 0.2065);
    box(0.24, 0.026, 0.002, ink, x, 0.855, 0.2065);
    for (const dy of [0.805, 0.78, 0.755]) box(0.1, 0.01, 0.002, ink, x + 0.07, dy, 0.2065);
    for (const dy of [0.73, 0.71]) box(0.26, 0.01, 0.002, ink, x, dy, 0.2065);
    glass.push(new THREE.BoxGeometry(0.36, 0.32, 0.004).translate(x, 0.76, 0.2105));
    box(0.1, 0.03, 0.03, chrome, x, 0.565, 0.215); // handle
    box(0.34, 0.13, 0.34, dark, x, 1.045, 0.0, true); // coin head
    box(0.36, 0.014, 0.36, light, x, 1.116, 0); // its top edge
    box(0.2, 0.085, 0.006, recess, x - 0.03, 1.045, 0.173); // coin panel
    box(0.012, 0.05, 0.004, chrome, x + 0.07, 1.045, 0.1745); // coin slot
  });
  g.add(mesh(mergeGeometries(glass, false)!, glassMat));
  return g;
}

/**
 * A fire hydrant: flared barrel on a bolted flange, a seam ring and a domed bonnet with the pentagonal operating nut, two side outlets
 * with iron caps and chains, and the bigger pumper outlet on the front (+Z; the hydrant faces the street).
 */
export function fireHydrant(): THREE.Group {
  const g = new THREE.Group();
  const body = mat(0xd9b21e, 0.5, 0.2);
  const iron = mat(0x9ea4ab, 0.5, 0.3); // the body paint's own roughness/metal bucket: a hydrant adds no extra draw call per street cell once the batch folds it
  const side = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0) => {
    const o = mesh(geo, m, x, y, z);
    o.rotation.set(rx, 0, rz);
    g.add(o);
  };
  g.add(mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.06, 12), body, 0, 0.03, 0)); // base flange
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 5), iron, Math.cos(a) * 0.185, 0.07, Math.sin(a) * 0.185));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.115, 0.15, 0.5, 12), body, 0, 0.31, 0)); // barrel, flared at the foot
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.045, 12), body, 0, 0.56, 0)); // seam ring
  g.add(mesh(new THREE.SphereGeometry(0.125, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), body, 0, 0.58, 0)); // bonnet
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.04, 8), body, 0, 0.71, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.045, 5), iron, 0, 0.75, 0)); // operating nut
  for (const s of [-1, 1]) {
    side(new THREE.CylinderGeometry(0.055, 0.06, 0.14, 10), body, s * 0.17, 0.43, 0, 0, Math.PI / 2);
    side(new THREE.CylinderGeometry(0.068, 0.068, 0.045, 10), iron, s * 0.255, 0.43, 0, 0, Math.PI / 2); // cap
    side(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 5), iron, s * 0.29, 0.43, 0, 0, Math.PI / 2); // cap nut
    side(new THREE.TorusGeometry(0.035, 0.005, 3, 8, Math.PI), iron, s * 0.19, 0.4, 0, 0, Math.PI); // chain
  }
  side(new THREE.CylinderGeometry(0.085, 0.09, 0.1, 12), body, 0, 0.4, 0.17, Math.PI / 2, 0); // pumper outlet
  side(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), iron, 0, 0.4, 0.245, Math.PI / 2, 0);
  side(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 5), iron, 0, 0.4, 0.28, Math.PI / 2, 0);
  return g;
}

export function bench(): THREE.Group {
  const g = new THREE.Group();
  g.userData.seat = { kind: 'bench', h: 0.49 }; // Lou can sit here (seats.ts finds the tag)
  const metal = mat(0x23262c, 0.4, 0.7);
  const slat = mat(0x6a4a30, 0.7);
  for (let k = 0; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(1.8, 0.05, 0.1), slat, 0, 0.46, -0.18 + k * 0.12));
  for (let k = 0; k < 3; k++) g.add(mesh(new THREE.BoxGeometry(1.8, 0.1, 0.04), slat, 0, 0.58 + k * 0.14, -0.23));
  g.add(mesh(new THREE.BoxGeometry(1.7, 0.04, 0.04), metal, 0, 0.42, 0));
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.BoxGeometry(0.06, 0.45, 0.5), metal, s * 0.8, 0.22, 0));
    g.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.45), metal, s * 0.86, 0.66, 0));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), metal, s * 0.8, 0.7, -0.24));
  }
  return g;
}

export interface TrafficSignal {
  group: THREE.Group;
  setState: (state: 'green' | 'yellow' | 'red') => void;
}

/** Red / yellow / green lamp materials; signals that always show the same phase can share one set. */
export function signalLamps(): Record<'red' | 'yellow' | 'green', THREE.MeshBasicMaterial> {
  return {
    red: new THREE.MeshBasicMaterial({ color: 0x3a0d0a }),
    yellow: new THREE.MeshBasicMaterial({ color: 0x3a2c0a }),
    green: new THREE.MeshBasicMaterial({ color: 0x0a3a1e }),
  };
}

/** Mast-arm traffic signal; arm points along local +x over `armLength` meters. */
export function trafficSignal(armLength: number, shared?: Record<'red' | 'yellow' | 'green', THREE.MeshBasicMaterial>): TrafficSignal {
  const g = new THREE.Group();
  const pole = mat(0x8c8f94, 0.45, 0.6);
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.4, 10), pole, 0, 0.2, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 7.2, 10), pole, 0, 3.6, 0, true));
  g.add(mesh(new THREE.BoxGeometry(armLength, 0.18, 0.18), pole, armLength / 2, 6.9, 0));
  // Diagonal brace (no push-button box: the signals run on their own phases, so nothing here looks pressable)
  const brace = mesh(new THREE.BoxGeometry(Math.min(2.4, armLength * 0.4), 0.08, 0.08), pole, Math.min(1.1, armLength * 0.18), 6.45, 0);
  brace.rotation.z = 0.38;
  g.add(brace);
  const housingMat = mat(0x1b1d22, 0.6);
  const plateMat = mat(0x111214, 0.7);
  const borderMat = mat(0xf2d21a, 0.4);
  const lampsMat = shared ?? signalLamps();
  const defs: Array<['red' | 'yellow' | 'green', number]> = [
    ['red', 0.38],
    ['yellow', 0],
    ['green', -0.38],
  ];
  const heads: number[] = [armLength * 0.45, armLength * 0.75, armLength * 0.98];
  const visor = new THREE.CylinderGeometry(0.18, 0.18, 0.13, 8, 1, true, -Math.PI / 2, Math.PI);
  visor.rotateX(-Math.PI / 2);
  for (const hx of heads) {
    g.add(mesh(new THREE.BoxGeometry(0.42, 1.2, 0.38), housingMat, hx, 6.25, 0));
    // Back plates with the reflective yellow border, both faces
    g.add(mesh(new THREE.BoxGeometry(0.78, 1.5, 0.03), borderMat, hx, 6.25, 0));
    g.add(mesh(new THREE.BoxGeometry(0.72, 1.44, 0.05), plateMat, hx, 6.25, 0));
    for (const [key, dy] of defs) {
      const m = lampsMat[key];
      g.add(mesh(new THREE.CircleGeometry(0.14, 12), m, hx, 6.25 + dy, 0.2));
      const back = mesh(new THREE.CircleGeometry(0.14, 12), m, hx, 6.25 + dy, -0.2);
      back.rotation.y = Math.PI;
      g.add(back);
      for (const f of [1, -1]) {
        const v = mesh(visor, housingMat, hx, 6.25 + dy + 0.01, f * 0.265);
        if (f < 0) v.rotation.y = Math.PI;
        g.add(v);
      }
    }
  }
  const on: Record<'red' | 'yellow' | 'green', number> = { red: 0xff2a1a, yellow: 0xffc21a, green: 0x2bff7a };
  const off: Record<'red' | 'yellow' | 'green', number> = { red: 0x3a0d0a, yellow: 0x3a2c0a, green: 0x0a3a1e };
  return {
    group: g,
    setState: (state) => {
      for (const k of ['red', 'yellow', 'green'] as const) lampsMat[k].color.setHex(k === state ? on[k] : off[k]);
    },
  };
}

// ---------- casino furniture ----------
const slotScreens = new Map<string, THREE.CanvasTexture>();
function slotScreenTexture(accent: string): THREE.CanvasTexture {
  let t = slotScreens.get(accent);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c1020';
  ctx.fillRect(0, 0, 128, 96);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 122, 90);
  ctx.fillStyle = '#ffffff';
  for (const x of [14, 50, 86]) ctx.fillRect(x, 24, 28, 48);
  ctx.fillStyle = accent;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  for (const x of [28, 64, 100]) ctx.fillText('7', x, 57);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  slotScreens.set(accent, t);
  return t;
}

export function slotMachine(accentHex: string, topperHex: number): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.0, 1.75, 0.85), mat(0x222638, 0.32, 0.6), 0, 0.875, 0, true));
  g.add(mesh(new THREE.BoxGeometry(1.04, 0.08, 0.9), mat(0xf0be4d, 0.25, 0.85), 0, 0.82, 0));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.62), new THREE.MeshBasicMaterial({ map: slotScreenTexture(accentHex) }));
  screen.position.set(0, 1.25, 0.43);
  g.add(screen);
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.28, 16), basic(topperHex), 0, 1.9, 0));
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.22, 0.35), mat(0x30344a, 0.4, 0.5), 0, 0.85, 0.55));
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 10), mat(0x8c1c28, 0.6), 0, 0.3, 1.05)); // stool
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 12), mat(0x5a0f18, 0.55), 0, 0.64, 1.05));
  return g;
}

export function rouletteTable(feltHex: number): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(3.6, 0.85, 1.7), mat(0x3b2116, 0.5), 0, 0.42, 0, true));
  g.add(mesh(new THREE.BoxGeometry(3.8, 0.12, 1.9), mat(0x4b1c12, 0.35), 0, 0.9, 0));
  g.add(mesh(new THREE.BoxGeometry(3.4, 0.05, 1.5), mat(feltHex, 0.9), 0, 0.97, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.14, 24), mat(0x1a1412, 0.3, 0.4), -1.3, 1.04, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 24), mat(0xa82020, 0.4), -1.3, 1.12, 0));
  g.add(mesh(new THREE.ConeGeometry(0.1, 0.2, 10), mat(0xf4c44e, 0.2, 0.9), -1.3, 1.22, 0));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08 + (i % 3) * 0.05, 10), mat([0xe83b4d, 0x3482f6, 0xf2c23a][i % 3], 0.4), 0.2 + i * 0.22, 1.03, (i % 2 ? 0.3 : -0.3)));
  return g;
}

export function blackjackTable(feltHex: number): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.CylinderGeometry(1.7, 1.7, 0.1, 28, 1, false, -Math.PI / 2, Math.PI);
  const rail = new THREE.CylinderGeometry(1.85, 1.85, 0.14, 28, 1, false, -Math.PI / 2, Math.PI);
  g.add(mesh(new THREE.BoxGeometry(2.6, 0.85, 1.1), mat(0x3b2116, 0.5), 0, 0.42, 0.35, true));
  g.add(mesh(rail, mat(0x3a1c10, 0.35), 0, 0.9, 0));
  g.add(mesh(top, mat(feltHex, 0.9), 0, 0.96, 0));
  g.add(mesh(new THREE.BoxGeometry(0.6, 0.2, 0.4), mat(0x15161c, 0.4), 0, 1.06, -0.15)); // shoe/rack
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 5) * Math.PI;
    g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 10), mat(0x8c1c28, 0.6), Math.sin(a) * 2.25, 0.35, Math.cos(a) * 2.25));
  }
  return g;
}

export function crapsTable(feltHex: number): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(4.6, 0.8, 2.0), mat(0x3b2116, 0.5), 0, 0.4, 0, true));
  g.add(mesh(new THREE.BoxGeometry(4.8, 0.35, 2.2), mat(0x2c140b, 0.35), 0, 0.98, 0));
  g.add(mesh(new THREE.BoxGeometry(4.3, 0.05, 1.7), mat(feltHex, 0.9), 0, 0.86, 0));
  g.add(mesh(new THREE.BoxGeometry(3.6, 0.02, 0.18), basic(0xf2efe6), 0, 0.89, 0.55));
  for (const dx of [-0.2, 0.15]) {
    const die = mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), mat(0xd8202e, 0.25), dx, 0.95, 0);
    die.rotation.set(0.3, dx * 4, 0.2);
    g.add(die);
  }
  return g;
}

let bottleGlass: THREE.MeshStandardMaterial | undefined;

export function barCounter(len: number, topHex = 0x1a1a22, frontHex = 0x6b3a1e): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(len, 1.05, 0.8), mat(frontHex, 0.5), 0, 0.525, 0, true));
  g.add(mesh(new THREE.BoxGeometry(len + 0.2, 0.08, 1.0), mat(topHex, 0.15, 0.4), 0, 1.09, 0));
  for (let x = -len / 2 + 0.6; x < len / 2; x += 1.1) {
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.75, 8), mat(0xb8bcc6, 0.3, 0.8), x, 0.375, 0.85));
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), mat(0x220d12, 0.6), x, 0.78, 0.85));
  }
  for (let x = -len / 2 + 0.4; x < len / 2; x += 0.5) {
    const { shape, turn } = bottleGeometry([0x2e8b57, 0x8b4513, 0x87ceeb, 0xd2b48c][Math.abs(Math.round(x * 2)) % 4], x, 1.13, -0.25, 0.32);
    g.add(mesh(shape.rotateY(turn), (bottleGlass ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 })), x, 1.13, -0.25));
  }
  return g;
}

export function cigPack(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.24, 0.34, 0.11), mat(0xd9362b, 0.35, 0, { emissive: 0xff6224, emissiveIntensity: 0.45 })));
  g.add(mesh(new THREE.BoxGeometry(0.25, 0.1, 0.115), mat(0xf7efe0, 0.6), 0, 0.08, 0));
  for (const ox of [-0.04, 0.04]) {
    g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), mat(0xffffff, 0.6), ox, 0.21, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.04, 8), mat(0xc97b32, 0.7), ox, 0.26, 0));
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.33, 20), basic(0xffb347, { side: THREE.DoubleSide, transparent: true, opacity: 0.85, forceSinglePass: true }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.16;
  g.add(ring);
  return g;
}

export function flamingoBird(phase: number): THREE.Group {
  const g = new THREE.Group();
  const pink = mat(0xff7aa8, 0.45);
  g.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.7, 6), mat(0xff9b85, 0.6), 0, 0.35, 0));
  const body = mesh(new THREE.SphereGeometry(0.22, 12, 10), pink, 0, 0.74, 0);
  body.scale.set(0.85, 0.8, 1.35);
  g.add(body);
  const neck = mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.52, 8), pink, 0, 1.02, 0.16);
  neck.rotation.x = 0.28;
  g.add(neck);
  g.add(mesh(new THREE.SphereGeometry(0.075, 8, 8), pink, 0, 1.27, 0.24));
  const beak = mesh(new THREE.ConeGeometry(0.03, 0.12, 6), mat(0x18181f, 0.5), 0, 1.22, 0.32);
  beak.rotation.x = Math.PI * 0.72;
  g.add(beak);
  g.rotation.y = phase;
  return g;
}

// ---------- vehicles ----------
// Shaped bodies live in ./vehicles; these wrappers keep the old entry points.
export type CarKind = 'taxi' | 'limo' | 'suv' | 'sedan' | 'sport' | 'van' | 'bus' | 'pickup' | 'truck' | 'moto' | 'cobra' | 'gt40' | 'gt500' | 'roadster';

export function car(kind: CarKind, color: number, open = false): { group: THREE.Group; length: number } {
  return buildCar(kind, color, open);
}

/**
 * RTC "The Deuce" double-decker (Alexander Dennis Enviro500-style).
 * Livery is passed in so it can match the current paint scheme.
 */
export function deuceBus(livery: { body: number; band: number; accent: number }): { group: THREE.Group; wheels: THREE.Mesh[]; deckOffset: THREE.Vector3 } {
  return buildDeuceBus(livery);
}
