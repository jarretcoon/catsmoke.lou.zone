// The sign park around the Welcome to Fabulous Las Vegas sign at its real place in the Boulevard's median: the red decomposed-granite bed the sign stands in,
// the artificial-turf mound in front of it, the boulders at the corners and the two tall date palms that flank it (references\S1\welcome-to-fabulous-las-vegas-sign,
// photos 01 and 08). The sign itself, its island, solar trees, plaque and gate pillars are src/world/welcomeSign.ts, shifted here (districts/shifted.ts).
//
// District-local metres; (sx, sz) is where the sign stands, `y` the height of the median top. Everything is a floor quad, a merged mesh or a collider.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { palmPieces } from '../world/props.ts';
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
    ctx.fillStyle = '#86503a';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = ['#a05c44', '#74392a', '#935239', '#b0704f', '#683324'][i % 5];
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

  // The two tall date palms that flank the sign, one either side of the walk, level with it and a little in front (photo 01); solid trunks
  for (const [dx, dz, h, seed] of [
    [-4.9, 0.8, 12.5, 41],
    [5.0, 0.4, 13.4, 43],
  ] as const) {
    // thick-trunked: a Canary Island date palm's trunk is nearly a metre across, with a crown as wide as it is tall
    for (const p of palmPieces(h, false, seed, 'date')) {
      const g = p.geo.clone().applyMatrix4(p.matrix);
      g.scale(1.7, 1, 1.7);
      g.translate(sx + dx, y, sz + dz);
      mg.add(g, p.mat, p.cast);
    }
    b.collider(sx + dx - 0.45, sx + dx + 0.45, sz + dz - 0.45, sz + dz + 0.45, y, y + h, true);
  }
  adopt(b, mg.flush(b));
  yield 'sign park palms';
}
