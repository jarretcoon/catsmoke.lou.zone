import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { basic, mat } from './props';
import { addStool } from './seats';
import { L1, L2, Merger, canvasTex, palmInto, v3 } from './southKit';
import { signBoard } from './westKit';
import './mandalayBeachCatalogs';

/**
 * Mandalay Bay Beach: the real 11-acre beach behind the resort (compressed like everything else): a wave pool
 * whose swells roll in from the machine wall to a foam-lapped sand beach, a lazy river looping round it with
 * footbridges, a ring of cabanas, loungers and umbrellas, palms, the Tailgate Beach Club, RM Seafood on the
 * plaza, and the resort's own beach gate. After dark the water glows turquoise from underwater lights.
 *
 * Layout (x east, z south): sand x −150…−86, z 673…724; wave pool centred (−117, 698) 32 × 22 m; the lazy
 * river is a rounded rectangle 52 × 35 m (centre line) round it, 3.6 m wide. Cats don't swim: the water has
 * water zones (the river's are cut at the three footbridges so Lou can cross to the pool deck).
 */

const CX = -117;
const CZ = 698;
const POOL_HX = 16;
const POOL_HZ = 11;
const RIV_HX = 26;
const RIV_HZ = 17.5;
const RIV_R = 8.5;
const RIV_W = 3.6;
const SAND = { x0: -150, x1: -86, z0: 673, z1: 724 };
/** Footbridges over the lazy river: [centre x, centre z, runs along 'x' or 'z']. */
const BRIDGES: Array<[number, number, 'x' | 'z']> = [
  [CX, CZ - RIV_HZ, 'z'],
  [CX, CZ + RIV_HZ, 'z'],
  [CX + RIV_HX, CZ, 'x'],
];

type Pt = [number, number];

/** Closed rounded-rectangle outline (clockwise seen from above), `n` points per corner. */
function roundRect(cx: number, cz: number, hx: number, hz: number, r: number, n = 9): Pt[] {
  const pts: Pt[] = [];
  const corner = (ccx: number, ccz: number, a0: number) => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * (Math.PI / 2);
      pts.push([ccx + Math.cos(a) * r, ccz + Math.sin(a) * r]);
    }
  };
  // top-left → top-right → bottom-right → bottom-left (z grows south)
  corner(cx - hx + r, cz - hz + r, Math.PI);
  corner(cx + hx - r, cz - hz + r, Math.PI * 1.5);
  corner(cx + hx - r, cz + hz - r, 0);
  corner(cx - hx + r, cz + hz - r, Math.PI * 0.5);
  return pts;
}

function loopLength(pts: Pt[]): number {
  let L = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    L += Math.hypot(c[0] - a[0], c[1] - a[1]);
  }
  return L;
}

/** A flat band of width `w` along a closed loop; u counts `tile`-metre repeats (whole number, so it flows seamlessly). */
function ringStrip(pts: Pt[], w: number, y: number, tile: number): THREE.BufferGeometry {
  const total = loopLength(pts);
  const reps = Math.max(1, Math.round(total / tile));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let s = 0;
  const N = pts.length;
  for (let i = 0; i <= N; i++) {
    const p = pts[i % N];
    const a = pts[(i + N - 1) % N];
    const c = pts[(i + 1) % N];
    let tx = c[0] - a[0];
    let tz = c[1] - a[1];
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    const nx = -tz;
    const nz = tx;
    pos.push(p[0] + nx * (w / 2), y, p[1] + nz * (w / 2), p[0] - nx * (w / 2), y, p[1] - nz * (w / 2));
    const u = (s / total) * reps;
    uv.push(u, 0, u, 1);
    const q = pts[(i + 1) % N];
    s += Math.hypot(q[0] - p[0], q[1] - p[1]);
  }
  for (let i = 0; i < N; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  faceUp(g);
  return g;
}

/** A convex outline filled as a fan, UVs in world metres ÷ `tile`. */
function fan(pts: Pt[], y: number, tile: number): THREE.BufferGeometry {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const pos = [cx, y, cz];
  const uv = [cx / tile, cz / tile];
  for (const p of pts) {
    pos.push(p[0], y, p[1]);
    uv.push(p[0] / tile, p[1] / tile);
  }
  const idx: number[] = [];
  for (let i = 0; i < pts.length; i++) idx.push(0, 1 + i, 1 + ((i + 1) % pts.length));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  faceUp(g);
  return g;
}

/** Flip the winding if the first triangle faces down, so the surface is lit from above. */
function faceUp(g: THREE.BufferGeometry): void {
  const n = g.attributes.normal as THREE.BufferAttribute;
  if (n.getY(0) >= 0) return;
  const ix = g.index!;
  for (let i = 0; i < ix.count; i += 3) {
    const t = ix.getY(i);
    ix.setY(i, ix.getZ(i));
    ix.setZ(i, t);
  }
  g.computeVertexNormals();
}

function poolWaterTexture(): THREE.CanvasTexture {
  const S = 256;
  const t = canvasTex(S, S, (ctx) => {
    const img = ctx.createImageData(S, S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        // swells run along x: crest lines wobble gently along z
        const k = x / S + 0.035 * Math.sin((y / S) * Math.PI * 6) + 0.02 * Math.sin((y / S) * Math.PI * 14 + 1);
        const w = 0.5 + 0.5 * Math.sin(k * Math.PI * 2);
        const sw = Math.pow(w, 1.6);
        const foam = Math.max(0, (w - 0.93) / 0.07);
        const sp = ((x * 7919 + y * 104729) % 97) / 97 > 0.985 ? 0.35 : 0;
        const r = 14 + sw * 70 + foam * 150 + sp * 120;
        const g = 150 + sw * 70 + foam * 80 + sp * 90;
        const b = 196 + sw * 40 + foam * 50 + sp * 60;
        const i = (y * S + x) * 4;
        img.data[i] = Math.min(255, r);
        img.data[i + 1] = Math.min(255, g);
        img.data[i + 2] = Math.min(255, b);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function riverWaterTexture(): THREE.CanvasTexture {
  const S = 256;
  const t = canvasTex(S, S, (ctx) => {
    const img = ctx.createImageData(S, S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const a = Math.sin((x / S) * Math.PI * 4 + (y / S) * Math.PI * 2);
        const c = Math.sin((x / S) * Math.PI * 6 - (y / S) * Math.PI * 4 + 1.3);
        const w = 0.5 + 0.25 * a + 0.25 * c;
        const glint = Math.max(0, w - 0.82) / 0.18;
        const i = (y * S + x) * 4;
        img.data[i] = Math.min(255, 24 + w * 40 + glint * 150);
        img.data[i + 1] = Math.min(255, 168 + w * 56 + glint * 80);
        img.data[i + 2] = Math.min(255, 190 + w * 46 + glint * 55);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A lit dining room seen through glass: warm back wall, pendant lamps, a bar shelf and diners at tables. */
function diningTexture(seed: number): THREE.CanvasTexture {
  const W = 640;
  const H = 200;
  const t = canvasTex(W, H, (ctx) => {
    const wall = ctx.createLinearGradient(0, 0, 0, H);
    wall.addColorStop(0, '#b8743a');
    wall.addColorStop(1, '#e9b36a');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, H);
    // back wall: a shelf of bottles and a mirror strip
    ctx.fillStyle = '#6a3f1e';
    ctx.fillRect(0, 70, W, 6);
    ctx.fillRect(0, 100, W, 5);
    for (let x = 6; x < W; x += 9) {
      const r = (x * 31 + seed * 17) % 7;
      ctx.fillStyle = r < 3 ? '#2f6f4a' : r < 5 ? '#8a2f2a' : '#e7d9a8';
      ctx.fillRect(x, 50 - (r % 3) * 4, 5, 20 + (r % 3) * 4);
      ctx.fillRect(x, 80, 5, 20);
    }
    // pendant lamps
    for (let x = 30 + seed * 9; x < W; x += 64) {
      ctx.fillStyle = '#3a2410';
      ctx.fillRect(x - 1, 0, 2, 22);
      const g = ctx.createRadialGradient(x, 28, 2, x, 28, 26);
      g.addColorStop(0, '#fff7d8');
      g.addColorStop(1, 'rgba(255,232,170,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 28, 0, 56, 60);
      ctx.fillStyle = '#fff1c0';
      ctx.beginPath();
      ctx.arc(x, 26, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // tables with diners (dark silhouettes), each with a candle
    for (let i = 0; i < 7; i++) {
      const x = 48 + i * 88 + ((i * seed * 13) % 9);
      ctx.fillStyle = '#3a2410';
      ctx.fillRect(x - 24, 150, 48, 6);
      ctx.fillRect(x - 2, 156, 4, 44);
      for (const dx of [-18, 18]) {
        ctx.fillStyle = (i + dx + seed) % 3 === 0 ? '#4a2a1a' : '#2c1a12';
        ctx.beginPath();
        ctx.arc(x + dx, 112 + (i % 2) * 4, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x + dx - 11, 122 + (i % 2) * 4, 22, 28);
      }
      ctx.fillStyle = '#fffbe0';
      ctx.fillRect(x - 2, 144, 4, 6);
    }
  });
  return t;
}

function foamTexture(): THREE.CanvasTexture {
  return canvasTex(64, 8, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0.95)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Water material: map doubles as the emissive map so the pools glow like lit pools at night. */
function waterMaterial(b: WorldBuilder, map: THREE.Texture, day: number, night: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: day,
    roughness: 0.08,
    metalness: 0.15,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  b.nightGlow(m, day, night);
  return m;
}

export function buildMandalayBeach(b: WorldBuilder): void {
  const mg = new Merger();

  // ---- sand, the stone banks and the plaza walks
  const sand = mat(0xe3c995, 0.99);
  b.floor((SAND.x0 + SAND.x1) / 2, (SAND.z0 + SAND.z1) / 2, SAND.x1 - SAND.x0, SAND.z1 - SAND.z0, sand, L1);
  const stone = mat(0xf1ece0, 0.7);
  const poolPts = roundRect(CX, CZ, POOL_HX, POOL_HZ, 6);
  const rivPts = roundRect(CX, CZ, RIV_HX, RIV_HZ, RIV_R);
  const rivLen = loopLength(rivPts);
  b.add(new THREE.Mesh(ringStrip(rivPts, RIV_W + 1.6, L2, 4), mat(0xd8cdb4, 0.8)));
  b.add(new THREE.Mesh(ringStrip(roundRect(CX, CZ, POOL_HX + 0.45, POOL_HZ + 0.45, 6.4), 0.9, 0.1, 2), stone));
  void rivLen;

  // ---- the wave pool: swells roll east from the machine wall onto the beach
  const poolTex = poolWaterTexture();
  const poolWater = waterMaterial(b, poolTex, 0.12, 0.62);
  const poolMesh = new THREE.Mesh(fan(poolPts, 0.07, 5), poolWater);
  poolMesh.receiveShadow = true;
  b.add(poolMesh);
  // river: u runs round the loop, so offsetting it flows the whole river
  const rivTex = riverWaterTexture();
  const rivWater = waterMaterial(b, rivTex, 0.1, 0.55);
  b.add(new THREE.Mesh(ringStrip(rivPts, RIV_W, 0.07, 6), rivWater));
  // foam lapping the sand end of the pool
  const foamMat = new THREE.MeshBasicMaterial({ map: foamTexture(), transparent: true, depthWrite: false, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 });
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, POOL_HZ * 2 - 5).rotateX(-Math.PI / 2), foamMat);
  foam.position.set(CX + POOL_HX - 1.6, 0.085, CZ);
  b.add(foam);
  b.every((_dt, t) => {
    poolTex.offset.x = -t * 0.075; // one swell every ~13 s per tile
    rivTex.offset.x = -t * 0.018;
    const lap = 0.5 + 0.5 * Math.sin(t * 1.15);
    foam.position.x = CX + POOL_HX - 2.0 + lap * 0.9;
    foamMat.opacity = 0.25 + 0.55 * lap;
  });
  b.waterZones.push({ name: 'Mandalay Bay Wave Pool', minX: CX - POOL_HX, maxX: CX + POOL_HX, minZ: CZ - POOL_HZ, maxZ: CZ + POOL_HZ, y: 0.07 });
  b.feature({ kind: 'water', x: CX, z: CZ, w: POOL_HX * 2, d: POOL_HZ * 2, color: '#2bb6d9' });
  // the river's zones: small boxes along the centre line, none within a bridge's width
  for (let i = 0; i < rivPts.length; i++) {
    const [px, pz] = rivPts[i];
    if (i % 2 === 1) continue;
    if (BRIDGES.some(([bx, bz]) => Math.abs(px - bx) < 2.6 && Math.abs(pz - bz) < 2.6)) continue;
    b.waterZones.push({ name: 'Mandalay Bay Lazy River', minX: px - 1.9, maxX: px + 1.9, minZ: pz - 1.9, maxZ: pz + 1.9, y: 0.07 });
  }

  // ---- the wave machine wall at the west end, pool-side steps and a splash of palms
  const conc = mat(0xb8b0a2, 0.85);
  const dark = mat(0x1d2a33, 0.6, 0.3);
  mg.box(conc, CX - POOL_HX - 1.6, 0.9, CZ, 1.8, 1.8, POOL_HZ * 2 - 3, 0, true);
  mg.box(dark, CX - POOL_HX - 0.69, 0.6, CZ, 0.06, 0.9, POOL_HZ * 2 - 6);
  b.collider(CX - POOL_HX - 2.5, CX - POOL_HX - 0.7, CZ - POOL_HZ + 1.5, CZ + POOL_HZ - 1.5, 0, 1.8, true);

  // ---- the three footbridges: timber deck with rope rails, a hair above the water
  const deck = mat(0x9a7448, 0.8);
  const rail = mat(0xe9e2d2, 0.7);
  for (const [bx, bz, run] of BRIDGES) {
    const across = RIV_W + 2.4; // spans the water and a metre of bank each side
    const bw = 3.4;
    const w = run === 'x' ? across : bw;
    const d = run === 'x' ? bw : across;
    mg.box(deck, bx, 0.12, bz, w, 0.1, d);
    for (const s of [-1, 1]) {
      const lx = run === 'x' ? bx : bx + s * (bw / 2 - 0.1);
      const lz = run === 'x' ? bz + s * (bw / 2 - 0.1) : bz;
      mg.box(rail, lx, 0.62, lz, run === 'x' ? across : 0.12, 0.1, run === 'x' ? 0.12 : across);
      for (const e of [-1, 1]) {
        const px = run === 'x' ? bx + e * (across / 2 - 0.15) : lx;
        const pz = run === 'x' ? lz : bz + e * (across / 2 - 0.15);
        mg.add(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6).translate(px, 0.45, pz), rail);
      }
    }
  }

  // ---- stucco wall round the beach (gaps: north gate, south gate, the east side is open to the plaza)
  const wall = mat(0xf3ecde, 0.8);
  const cap = mat(0xd4a640, 0.4, 0.7);
  const wallRun = (x0: number, z0: number, x1: number, z1: number) => {
    const w = Math.abs(x1 - x0) || 0.5;
    const d = Math.abs(z1 - z0) || 0.5;
    mg.box(wall, (x0 + x1) / 2, 0.55, (z0 + z1) / 2, w, 1.1, d, 0, true);
    mg.box(cap, (x0 + x1) / 2, 1.14, (z0 + z1) / 2, w + 0.1, 0.08, d + 0.1);
    b.collider(Math.min(x0, x1) - 0.1, Math.max(x0, x1) + 0.1, Math.min(z0, z1) - 0.1, Math.max(z0, z1) + 0.1, 0, 1.1, true);
  };
  wallRun(SAND.x0, SAND.z0, CX - 4, SAND.z0);
  wallRun(CX + 4, SAND.z0, SAND.x1, SAND.z0);
  wallRun(SAND.x0, SAND.z1, CX - 4, SAND.z1);
  wallRun(CX + 4, SAND.z1, SAND.x1, SAND.z1);
  wallRun(SAND.x0, SAND.z0, SAND.x0, SAND.z1);
  // gate piers with lanterns
  const lantern = b.nightGlow(new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd58a, emissiveIntensity: 0.1, roughness: 0.3 }), 0.1, 1.5);
  for (const gz of [SAND.z0, SAND.z1]) {
    for (const gx of [CX - 4, CX + 4]) {
      mg.box(wall, gx, 1.3, gz, 0.9, 2.6, 0.9, 0, true);
      mg.box(cap, gx, 2.66, gz, 1.1, 0.12, 1.1);
      mg.add(new THREE.SphereGeometry(0.28, 10, 8).translate(gx, 2.95, gz), lantern);
      b.collider(gx - 0.5, gx + 0.5, gz - 0.5, gz + 0.5, 0, 2.6, true);
    }
  }

  // ---- loungers and umbrellas on the pool deck and the south bank; cabanas along the north bank
  const lounger = mat(0xf6f3ec, 0.6);
  const cushion = mat(0x2aa8b8, 0.7);
  const umbA = mat(0xe8541a, 0.7, 0, { side: THREE.DoubleSide });
  const umbB = mat(0xf4f1ea, 0.7, 0, { side: THREE.DoubleSide });
  const pole = mat(0xdddddd, 0.4, 0.5);
  const lounge = (x: number, z: number, ry: number, k: number) => {
    mg.box(lounger, x, 0.3, z, 0.8, 0.14, 1.9, ry);
    mg.box(cushion, x, 0.4, z, 0.7, 0.06, 1.7, ry);
    b.seat({ kind: 'lounger', x, y: L1, z, h: 0.43, yaw: ry });
    const back = new THREE.BoxGeometry(0.7, 0.06, 0.7);
    back.rotateX(0.9);
    back.translate(0, 0.62, -0.78);
    back.rotateY(ry);
    back.translate(x, 0, z);
    mg.add(back, lounger);
    if (k % 2 === 0) {
      const px = x + Math.cos(ry) * 1.4;
      const pz = z - Math.sin(ry) * 1.4;
      mg.beam(pole, v3(px, 0, pz), v3(px, 2.5, pz), 0.04, 4);
      mg.add(new THREE.ConeGeometry(1.5, 0.5, 8, 1, true).translate(px, 2.62, pz), (k / 2) % 2 === 0 ? umbA : umbB);
    }
  };
  let k = 0;
  for (let z = CZ - POOL_HZ + 1.5; z <= CZ + POOL_HZ - 1.4; z += 2.5) {
    lounge(CX - POOL_HX - 6.2, z, 0, k++);
    lounge(CX + POOL_HX + 6.4, z, Math.PI, k++);
  }
  for (let x = CX - POOL_HX + 2; x <= CX + POOL_HX - 2; x += 3.2) {
    lounge(x, CZ + POOL_HZ + 3.0, Math.PI / 2, k++);
    lounge(x, CZ - POOL_HZ - 3.0, -Math.PI / 2, k++);
  }
  for (let x = SAND.x0 + 4; x < SAND.x1 - 5; x += 4.2) lounge(x, SAND.z1 - 2.6, Math.PI / 2, k++);
  // cabanas: four posts, a flat canopy, a daybed and a curtain, alternating white and teal
  for (let i = 0, x = SAND.x0 + 3.2; x < SAND.x1 - 3; x += 5.4, i++) {
    const z = SAND.z0 + 3.2;
    const tone = i % 2 === 0 ? mat(0xf6f1e6, 0.8) : mat(0x2aa8b8, 0.8);
    for (const dx of [-1.8, 1.8]) for (const dz of [-1.4, 1.4]) mg.add(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 6).translate(x + dx, 1.35, z + dz), pole);
    mg.box(tone, x, 2.78, z, 4.2, 0.12, 3.4);
    mg.box(tone, x, 2.55, z + 1.7, 4.2, 0.4, 0.06);
    mg.box(lounger, x, 0.34, z, 2.8, 0.34, 2.0);
    mg.box(cushion, x, 0.56, z, 2.6, 0.1, 1.8);
    b.seat({ kind: 'cabana', x, y: L1, z, h: 0.61, yaw: 0 });
    mg.box(tone, x - 2.0, 1.25, z + 1.4, 0.05, 2.4, 0.9); // tied-back curtain
    b.collider(x - 2.2, x + 2.2, z - 1.7, z + 1.7, 0, 0.6, false);
  }

  // ---- palms and planters
  let seed = 210;
  for (const [x, z] of [
    // (no palm at -147, 677: that is where the first cabana's daybed is)
    [-147, 697],
    [-147, 719],
    [-138.5, 677.5],
    [-96.5, 677.5],
    [-88, 677],
    [-88, 719],
    [-125, 721],
    [-109, 721],
    [-143, 708],
    [-92, 708],
    [-143, 688],
    [-91.6, 688],
  ]) palmInto(mg, x, z, 6.6 + (seed % 4) * 0.5, seed++);

  // ---- signs: the beach gate (east), the wave pool and the lazy river
  signBoard(b, 'MANDALAY BAY BEACH', '#0a2a30', '#ffd27a', 7.6, 1.2, CX, 3.4, SAND.z0 - 0.3, Math.PI, '11 ACRES • WAVE POOL • LAZY RIVER', 0.14);
  signBoard(b, 'WAVE POOL', '#0a3a4a', '#e8fbff', 3.2, 0.7, CX - POOL_HX - 1.6, 2.35, CZ - 6, -Math.PI / 2, 'SWELLS EVERY 90 SECONDS', 0.1);
  signBoard(b, 'LAZY RIVER', '#0a3a4a', '#e8fbff', 3.0, 0.7, CX + RIV_HX + 3.6, 1.9, CZ - 7, Math.PI / 2, 'COLD DRINKS AT TAILGATE', 0.1);

  buildBeachClubs(b, mg);
  mg.flush(b);
  b.zone('Mandalay Bay Beach', SAND.x0, SAND.x1, SAND.z0, SAND.z1);
  b.zone('Mandalay Bay Wave Pool', CX - POOL_HX - 2.5, CX + POOL_HX + 1.5, CZ - POOL_HZ - 1.5, CZ + POOL_HZ + 1.5);
  b.crowd.tourists.push(
    { pts: [[-146, 676], [-146, 720], [-90, 720], [-90, 676]], prop: 'yard-drink' },
    { pts: [[CX - 20, CZ - 14], [CX + 20, CZ - 14], [CX + 20, CZ + 14], [CX - 20, CZ + 14]], prop: 'yard-drink' },
  );
}

/** Tailgate Beach Club, RM Seafood's patio and the Four Seasons' two restaurants, on the plaza between the beach and the Strip. */
function buildBeachClubs(b: WorldBuilder, mg: Merger): void {
  const timber = mat(0x8a6238, 0.8);
  const turf = mat(0x2e8a3e, 0.95);
  const white = mat(0xf6f3ec, 0.6);
  const steel = mat(0x23262c, 0.45, 0.6);
  const screen = new THREE.MeshStandardMaterial({ color: 0x0a0d12, emissive: 0x7ec4ff, emissiveIntensity: 0.25, roughness: 0.2 });
  b.nightGlow(screen, 0.25, 1.1);
  const diningMat = (seed: number): THREE.MeshStandardMaterial => {
    const map = diningTexture(seed);
    const m = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, color: 0x9a8a78, roughness: 0.3 });
    b.nightGlow(m, 0.3, 0.95);
    return m;
  };
  const warmRm = diningMat(1);
  const warmFs = diningMat(2);
  const thatch = mat(0xb48a4a, 0.95, 0, { side: THREE.DoubleSide });

  // ---- Tailgate Beach Club: a football-bar deck at the beach's east gate (x −84…−62, z 702…720)
  const tx0 = -84;
  const tx1 = -62;
  const tz0 = 702;
  const tz1 = 720;
  mg.box(timber, (tx0 + tx1) / 2, 0.12, (tz0 + tz1) / 2, tx1 - tx0, 0.2, tz1 - tz0);
  mg.box(turf, -73, 0.24, 714, 14, 0.04, 8); // the astroturf "field" with its yard lines
  for (let x = -79; x <= -67; x += 3) mg.box(white, x, 0.27, 714, 0.12, 0.01, 8);
  // bar counter along the back with the thatched tiki roof
  mg.box(timber, -73, 0.6, 703.4, 12, 1.2, 1.4, 0, true);
  b.collider(-79.2, -66.8, 702.6, 704.2, 0, 1.2, true);
  mg.box(mat(0x2a2016, 0.6), -73, 1.24, 703.4, 12.4, 0.08, 1.6);
  for (const x of [-78.6, -67.4]) mg.beam(timber, v3(x, 0.2, 705), v3(x, 3.6, 705), 0.12, 6);
  const roof = new THREE.ConeGeometry(8.6, 2.0, 4, 1, true);
  roof.rotateY(Math.PI / 4);
  roof.scale(1, 1, 0.38);
  mg.at(thatch, roof, -73, 4.55, 704.4);
  // big screens along the back wall, goalposts either end of the turf
  for (const [sx, sw] of [[-80.5, 3.2], [-76.5, 3.2], [-72.5, 3.2], [-68.5, 3.2]] as Array<[number, number]>) mg.box(screen, sx, 2.6, 702.35, sw, 1.8, 0.1);
  mg.box(steel, -73, 4.1, 702.4, 13.6, 0.15, 0.3);
  for (const gx of [-79.4, -66.6]) {
    mg.beam(white, v3(gx, 0.24, 714), v3(gx, 2.7, 714), 0.07, 6);
    mg.beam(white, v3(gx, 2.7, 712.8), v3(gx, 2.7, 715.2), 0.06, 6);
    for (const dz of [-1.2, 1.2]) mg.beam(white, v3(gx, 2.7, 714 + dz), v3(gx, 4.4, 714 + dz), 0.05, 6);
  }
  // high tables with stools
  for (const [x, z] of [[-80, 709], [-76, 709], [-70, 709], [-66, 709], [-80, 718.6], [-66, 718.6]] as Array<[number, number]>) {
    mg.beam(steel, v3(x, 0.2, z), v3(x, 1.05, z), 0.06, 6);
    mg.at(white, new THREE.CylinderGeometry(0.55, 0.55, 0.07, 10), x, 1.08, z);
    for (const a of [0.4, 2.5, 4.6]) {
      mg.beam(steel, v3(x + Math.cos(a) * 0.85, 0.2, z + Math.sin(a) * 0.85), v3(x + Math.cos(a) * 0.85, 0.78, z + Math.sin(a) * 0.85), 0.05, 5);
      // Lou sits on the post-top, looking at the table; the deck is 0.22 m up
      addStool({ x: x + Math.cos(a) * 0.85, y: 0.22, z: z + Math.sin(a) * 0.85, h: 0.56, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) });
    }
  }
  signBoard(b, 'TAILGATE BEACH CLUB', '#12301a', '#ffe14a', 8.4, 1.5, -73, 5.9, 702.2, 0, 'BEER • BURGERS • EVERY GAME ON THE SAND', 0.2);
  signBoard(b, 'TAILGATE', '#12301a', '#ffe14a', 3.4, 0.9, -84.1, 2.7, 711, -Math.PI / 2, 'BEACH CLUB', 0.12);
  for (const pz of [709.2, 712.8]) mg.beam(timber, v3(-84.1, 0.2, pz), v3(-84.1, 3.3, pz), 0.1, 6);
  b.zone('Tailgate Beach Club', tx0, tx1, tz0, tz1);
  // the bar counter runs the width of the deck: one spot in front of it covers every stool
  b.shopSpots.push({ kind: 'store', catalog: 'mb-tailgate', position: new THREE.Vector3(-73, 0, 705.6), radius: 6.6, label: 'Tailgate Beach Club', hint: 'beer, burgers, wings, nachos' });

  // ---- RM Seafood (Rick Moonen): a patio and a blue awning on the casino's south face
  const rx0 = -60.5;
  const rx1 = -48.5;
  mg.box(mat(0xd9cdb6, 0.8), (rx0 + rx1) / 2, 0.1, 704, rx1 - rx0, 0.18, 10);
  mg.box(warmRm, (rx0 + rx1) / 2, 2.1, 699.1, rx1 - rx0 - 1, 3.6, 0.12);
  mg.box(mat(0x0f4a8a, 0.7), (rx0 + rx1) / 2, 4.15, 700.2, rx1 - rx0 + 0.4, 0.18, 2.6);
  // mullions and a sill so the lit glass reads as a dining room, not a lamp
  for (let x = rx0 + 0.5; x <= rx1 - 0.4; x += 2.2) mg.box(steel, x, 2.1, 699.21, 0.12, 3.7, 0.1);
  mg.box(steel, (rx0 + rx1) / 2, 0.32, 699.21, rx1 - rx0 - 1, 0.2, 0.12);
  mg.box(steel, (rx0 + rx1) / 2, 3.95, 699.21, rx1 - rx0 - 1, 0.14, 0.12);
  for (let x = rx0 + 1; x <= rx1 - 0.9; x += 2.1) {
    mg.box(white, x + 0.2, 0.5, 703.5, 0.1, 0.8, 1.0);
    mg.beam(steel, v3(x, 0.2, 705.2), v3(x, 0.75, 705.2), 0.04, 5);
    mg.at(white, new THREE.CylinderGeometry(0.55, 0.55, 0.05, 10), x, 0.78, 705.2);
    for (const a of [0.8, 3.9]) mg.beam(steel, v3(x + Math.cos(a) * 0.8, 0.2, 705.2 + Math.sin(a) * 0.8), v3(x + Math.cos(a) * 0.8, 0.55, 705.2 + Math.sin(a) * 0.8), 0.04, 5);
  }
  signBoard(b, 'RM SEAFOOD', '#0b2f5e', '#f4fbff', 6.8, 1.2, (rx0 + rx1) / 2, 5.4, 699.3, 0, 'RICK MOONEN • SUSTAINABLE SEAFOOD', 0.18);
  b.zone('RM Seafood', rx0, rx1, 699, 710);
  b.shopSpots.push({ kind: 'store', catalog: 'mb-rm-seafood', position: new THREE.Vector3((rx0 + rx1) / 2, 0, 703.6), radius: 6.0, label: 'RM Seafood', hint: 'oysters, lobster roll, chowder' });

  // ---- Four Seasons: Charlie Palmer Steak and Veranda, patios on the beach side and the lagoon side
  const fx0 = -44;
  const fz0 = 700;
  mg.box(warmFs, fx0 - 0.07, 2.4, 706.5, 0.1, 3.4, 11); // lit dining-room glass on the west face
  for (let z = 701.2; z <= 711.8; z += 2.1) mg.box(steel, fx0 - 0.14, 2.4, z, 0.1, 3.5, 0.12);
  mg.box(steel, fx0 - 0.14, 0.62, 706.5, 0.1, 0.16, 11.2);
  mg.box(mat(0x2a1a14, 0.6), fx0 - 1.5, 3.9, 706.5, 3.2, 0.14, 11.4);
  for (const z of [701.5, 711.5]) mg.beam(steel, v3(fx0 - 2.9, 0, z), v3(fx0 - 2.9, 3.9, z), 0.06, 6);
  for (const z of [702.5, 706.5, 710.5]) {
    mg.beam(steel, v3(fx0 - 1.8, 0.1, z), v3(fx0 - 1.8, 0.72, z), 0.05, 5);
    mg.at(white, new THREE.CylinderGeometry(0.5, 0.5, 0.05, 10), fx0 - 1.8, 0.74, z);
  }
  signBoard(b, 'CHARLIE PALMER STEAK', '#1a0d0d', '#e9c88a', 6.0, 0.95, fx0 - 0.2, 4.7, 703.4, -Math.PI / 2, 'FOUR SEASONS HOTEL LAS VEGAS', 0.14);
  signBoard(b, 'VERANDA', '#0e1a14', '#d8e8c8', 4.0, 0.8, fx0 - 0.2, 4.7, 709.6, -Math.PI / 2, 'BREAKFAST • LUNCH • DINNER', 0.12);
  b.zone('Charlie Palmer Steak', fx0 - 4, fx0, fz0 + 0.5, fz0 + 6.5);
  b.zone('Veranda • Four Seasons', fx0 - 4, fx0, fz0 + 6.5, fz0 + 12.5);
  b.shopSpots.push({ kind: 'store', catalog: 'mb-charlie-palmer', position: new THREE.Vector3(fx0 - 2, 0, 703.4), radius: 3.3, label: 'Charlie Palmer Steak', hint: 'filet, ribeye, wedge salad' });
  b.shopSpots.push({ kind: 'store', catalog: 'mb-veranda', position: new THREE.Vector3(fx0 - 2, 0, 709.8), radius: 3.3, label: 'Veranda', hint: 'breakfast, lunch, dinner' });
  b.shopSpots.push({ kind: 'store', catalog: 'mb-veranda', position: new THREE.Vector3(-37, 0, 696.6), radius: 4.6, label: 'Veranda terrace', hint: 'breakfast, lunch, dinner' });
  // terrace on the lagoon side with the Veranda tables under umbrellas
  for (const [x, z] of [[-40, 695.5], [-34, 695.5]] as Array<[number, number]>) {
    mg.beam(steel, v3(x, 0.1, z), v3(x, 0.74, z), 0.05, 5);
    mg.at(white, new THREE.CylinderGeometry(0.55, 0.55, 0.05, 10), x, 0.76, z);
    mg.beam(steel, v3(x, 0.1, z), v3(x, 2.4, z), 0.03, 4);
    mg.add(new THREE.ConeGeometry(1.4, 0.45, 8, 1, true).translate(x, 2.45, z), mat(0xf4f1ea, 0.7, 0, { side: THREE.DoubleSide }));
  }
  void basic;
}
