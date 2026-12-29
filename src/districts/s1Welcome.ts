// The sign park around the Welcome to Fabulous Las Vegas sign at its real place in the Boulevard's median: the red decomposed-granite bed the sign stands in,
// the artificial-turf mound in front of it, the boulders at the corners and the two stout date palms that flank it (references\S1\welcome-to-fabulous-las-vegas-sign,
// photos 01 and 08), the wavy strip of turf up the median north of it, and the signalled crossing south of the lot (both as on the aerial photo
// and the map's crossing nodes). The sign itself, its island, solar trees, plaque and gate pillars are src/world/welcomeSign.ts, shifted here (districts/shifted.ts).
//
// District-local metres; (sx, sz) is where the sign stands, `y` the height of the median top. Everything is a floor quad, a merged mesh or a collider.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { mat, palmPieces } from '../world/props.ts';
import type { Rect } from './s1Median.ts';

/** Metres either side of the sign and north and south of it that median palms keep out of: the park, the walk and the lot are the sign file's own. */
export const SIGN_PARK_HALF_X = 11;
export const SIGN_PARK_NORTH = 22; // the island runs 16.7 m north of the sign (look check 12-09: a palm and a pole stood on the paved walk 8-17 m north of it)
export const SIGN_PARK_SOUTH = 46; // and 44.1 m south

/** The generator's lamp poles that stand on the sign's walk and lot (the median's own row runs straight through it): a narrow strip, not the whole park. */
export function signWalkKeepOut(sx: number, sz: number): Rect {
  return { x0: sx - 3.5, x1: sx + 3.5, z0: sz - 22, z1: sz + 45 };
}

export function signParkKeepOut(sx: number, sz: number): Rect {
  return { x0: sx - SIGN_PARK_HALF_X, x1: sx + SIGN_PARK_HALF_X, z0: sz - SIGN_PARK_NORTH, z1: sz + SIGN_PARK_SOUTH };
}

/** Merged meshes a Merger made: the district owns their geometry (unload frees it); their materials are the shared palm and stone ones unless the scope made them. */
export function adopt(b: DistrictBuilder, meshes: readonly THREE.Mesh[]): void {
  for (const m of meshes) {
    b.res.geometry(m.geometry);
    for (const mm of Array.isArray(m.material) ? m.material : [m.material]) if (!b.res.owns(mm)) b.res.shared(mm);
  }
}

/** How far the median stands over the road. */
const CURB_H = 0.15;

/** The crossing, south of the sign, and the two carriageways it crosses there (metres east of the sign, measured on the generator's asphalt). */
export const CROSSING_AT = 46;
export const CROSSING_LANES = [[-20, -9.25], [10.25, 22]] as const;
/** The turf wave: how far north of the sign it runs from and to, its half width, and how far it swings either way. */
const WAVE = { from: 24, to: 110, half: 1.1, swing: 2.4 };

/** A flat winding ribbon up the median's middle (which leans 2.2 cm west for every metre north here). */
function wave(sx: number, sz: number, y: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const steps = (WAVE.to - WAVE.from) / 2;
  for (let i = 0; i <= steps; i++) {
    const north = WAVE.from + i * 2;
    const x = sx - 1 - (north - 44) * 0.022 + Math.sin(i * 0.45) * WAVE.swing;
    const half = i === 0 || i === steps ? 0.2 : WAVE.half;
    pos.push(x - half, y, sz - north, x + half, y, sz - north);
    uv.push(0, i * 0.3, 0.4, i * 0.3);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A painted, repeating texture owned by the district's resource scope. */
function painted(b: DistrictBuilder, w: number, h: number, repeat: [number, number], paint: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = b.res.canvas(w, h);
  paint(c.getContext('2d')!);
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  return t;
}

export function* buildSignPark(b: DistrictBuilder, sx: number, sz: number, y: number): Generator<string> {
  const mg = new Merger();
  // Red decomposed granite: the bed fills the median around the sign (the reference's ground is terracotta gravel, not paving or soil)
  const gravel = painted(b, 128, 128, [10, 12], (ctx) => {
    // the generator's median around it is #a3745a: the bed only adds its grain, so no edge shows across the median
    ctx.fillStyle = '#a3745a';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = ['#b4735a', '#9a5a42', '#ad6b50', '#bb7d5e', '#94553e'][i % 5];
      ctx.fillRect((i * 53 + (i >> 4) * 17) % 128, (i * 29 + (i >> 3) * 7) % 128, 2, 2);
    }
  });
  const bed = b.res.material(new THREE.MeshStandardMaterial({ map: gravel, roughness: 1 }));
  b.floor(sx, sz + 3, SIGN_PARK_HALF_X * 2 - 3, 22, bed, y + 0.012);

  // The turf mound in front of the sign (2007), edged with a low concrete band
  const turf = painted(b, 128, 128, [5, 3], (ctx) => {
    ctx.fillStyle = '#3d6f2c';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 3 ? 'rgba(120,190,80,0.35)' : 'rgba(30,90,30,0.35)';
      ctx.fillRect((i * 37) % 128, (i * 71 + (i >> 3)) % 128, 1, 3);
    }
  });
  const turfMat = b.res.material(new THREE.MeshStandardMaterial({ map: turf, roughness: 0.95 }));
  const band = b.res.material(new THREE.MeshStandardMaterial({ color: 0xd9d2c2, roughness: 0.85 }));
  for (const [rx, rz, m, dy] of [
    [7.6, 3.9, band, 0.02],
    [7.3, 3.6, turfMat, 0.034],
  ] as const) {
    const g = b.res.geometry(new THREE.CircleGeometry(1, 48));
    g.rotateX(-Math.PI / 2);
    g.scale(rx, 1, rz);
    const me = new THREE.Mesh(g, m);
    me.position.set(sx, y + dy, sz + 3.6);
    me.receiveShadow = true;
    b.root.add(me);
  }
  yield 'sign park ground';

  // Sandstone boulders at the corners of the bed
  const stone = b.res.material(new THREE.MeshStandardMaterial({ color: 0xb98a63, roughness: 0.95, flatShading: true }));
  for (const [dx, dz, r] of [
    [-8.2, 5.6, 0.72],
    [8.0, 4.6, 0.66],
    [-6.6, -2.6, 0.58],
    [6.9, -3.0, 0.62],
    [-9.4, 9.8, 0.5],
  ] as const) {
    const g = new THREE.DodecahedronGeometry(r, 0);
    g.scale(1.35, 0.78, 1);
    g.rotateY(dx * 1.7);
    g.translate(sx + dx, y + r * 0.45, sz + dz);
    mg.add(g, stone, true);
    b.collider(sx + dx - r * 1.2, sx + dx + r * 1.2, sz + dz - r, sz + dz + r, y, y + r * 1.1);
  }

  // The two date palms that flank the sign, one either side of the walk, their crowns level with its star (photographs of the south face); solid trunks
  // Floods at their feet light them gold after dark: a warm glow of their own on copies of the palms' materials.
  const lit = new Map<THREE.Material, THREE.Material>();
  const gold = (m: THREE.Material, i: number): THREE.Material => {
    const had = lit.get(m);
    if (had) return had;
    const c = b.res.material((m as THREE.MeshStandardMaterial).clone());
    c.onBeforeCompile = m.onBeforeCompile;
    c.customProgramCacheKey = m.customProgramCacheKey;
    c.emissive.setHex([0x8a5a26, 0x5c4a16, 0xa05a14][i]);
    b.nightGlow(c, 0, 0.16);
    lit.set(m, c);
    return c;
  };
  const lamp = b.res.shared(mat(0x2a2a30, 0.5, 0.6));
  for (const [dx, dz, h, seed] of [
    [-4.35, 0.5, 10.5, 42],
    [4.45, 0.3, 11, 45],
  ] as const) {
    // thick-trunked: a Canary Island date palm's trunk is nearly a metre across, under a crown as wide as it is tall and twice as full as a street palm's
    palmPieces(h, false, seed, 'date').forEach((p, i) => {
      for (const more of i === 1 ? [0, 1] : [0]) {
        const g = p.geo.clone();
        if (more) g.rotateY(0.36).scale(0.9, 1.25, 0.9);
        g.applyMatrix4(p.matrix);
        if (i === 0) g.scale(1.7, 1, 1.7);
        else g.translate(0, -h, 0).scale(1.2, 1.25, 1.2).translate(0, h - 0.1, 0);
        g.translate(sx + dx, y, sz + dz);
        mg.add(g, gold(p.mat, i), p.cast);
      }
    });
    b.collider(sx + dx - 0.42, sx + dx + 0.42, sz + dz - 0.42, sz + dz + 0.42, y, y + h, true);
    for (const s of [-1, 1]) mg.box(lamp, sx + dx + s * 0.85, y + 0.12, sz + dz + 0.7, 0.24, 0.24, 0.2);
  }
  // the turf winding up the middle of the median, north of the sign
  mg.add(wave(sx, sz, y + 0.03), turfMat, false);

  // the crossing south of the lot: bars over both carriageways and the walk through the median between them
  const paint = b.res.material(new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.8 }));
  for (const [from, to] of CROSSING_LANES) {
    for (let dx = from + 0.6; dx <= to - 0.6; dx += 1.2) mg.box(paint, sx + dx, y - CURB_H + 0.008, sz + CROSSING_AT, 0.6, 0.012, 3);
  }
  const [west, east] = [CROSSING_LANES[0][1], CROSSING_LANES[1][0]];
  mg.box(band, sx + (west + east) / 2, y + 0.014, sz + CROSSING_AT, east - west, 0.012, 3);
  adopt(b, mg.flush(b));
  yield 'sign park palms';
}
