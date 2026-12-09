// S1 Washingtonia fan palms (the look check's finding: the Boulevard's median is mostly California fan palms, not the Strip's pinnate ones; references\S1\welcome-to-fabulous-las-vegas-sign
// photo 01 shows the Canary palms at the sign and the fans down the median). A tall thin grey-tan trunk, a shaggy skirt of dead straw-coloured fronds hanging under the crown,
// and a round crown of 34 fronds, each a thin stalk with a wide half-fan on its end: spears rising in the middle, the rest spreading, the lowest hanging. One merged mesh per
// district through the district's own materials, about 300 triangles for the crown and 32 for the skirt.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';

export interface FanPalmMats {
  trunk: THREE.Material;
  skirt: THREE.Material;
  frond: THREE.Material[];
}

/** Metres of trunk one picture covers (the picture holds about eleven leaf-base rings). */
const TRUNK_TILE_M = 1.6;

/** A Washingtonia trunk: grey-tan, with the closely spaced ring scars where old fronds fell and long vertical cracks (the plain prism the look check found read as a toy). */
function trunkTexture(b: DistrictBuilder): THREE.CanvasTexture {
  const c = b.res.canvas(64, 128);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#9a8d75';
  g.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 12) {
    g.fillStyle = 'rgba(70,58,42,0.55)';
    g.fillRect(0, y, 64, 2);
    g.fillStyle = 'rgba(196,184,158,0.35)';
    g.fillRect(0, y + 3, 64, 2);
  }
  for (let i = 0; i < 70; i++) {
    g.fillStyle = i % 2 ? 'rgba(80,68,50,0.35)' : 'rgba(176,164,136,0.3)';
    g.fillRect((i * 29) % 64, (i * 53) % 128, 1, 10 + (i % 5) * 4);
  }
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** The materials of a fan palm, owned by the district's resource scope. */
export function fanPalmMats(b: DistrictBuilder): FanPalmMats {
  return {
    trunk: b.res.material(new THREE.MeshStandardMaterial({ map: trunkTexture(b), roughness: 1 })),
    skirt: b.res.material(new THREE.MeshStandardMaterial({ color: 0xa8925f, roughness: 1, flatShading: true, side: THREE.DoubleSide })),
    frond: [0x6f9a48, 0x628c3f, 0x7ba350].map((c) => b.res.material(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true, side: THREE.DoubleSide }))),
  };
}

const ARC = 7;

/**
 * One frond pointing along +z from the origin: a thin stalk `stalk` long, then a half-fan of radius `r` and half-angle `half` on its end. The fan's edges fold down by
 * `fold` of their reach and its far side sags by `sag` of its length, so a frond is a shallow roof that droops at the tip.
 */
export function fanFrond(stalk: number, r: number, half: number, fold: number, sag: number): THREE.BufferGeometry {
  const w = 0.05;
  const pos: number[] = [-w, 0, 0, w, 0, 0, w, 0, stalk, -w, 0, stalk, 0, 0, stalk];
  const idx: number[] = [0, 1, 2, 0, 2, 3];
  for (let i = 0; i <= ARC; i++) {
    const phi = -half + (2 * half * i) / ARC;
    const rr = r * (1 - 0.15 * (Math.abs(phi) / half));
    const reach = rr * Math.cos(phi);
    pos.push(rr * Math.sin(phi), -fold * rr * Math.abs(Math.sin(phi)) - sag * reach, stalk + reach);
  }
  for (let i = 0; i < ARC; i++) idx.push(4, 5 + i, 6 + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** One dead frond hanging: a pointed strip `w` wide at the top, `len` long, its tip `out` further from the trunk. */
function hangingFrond(len: number, w: number, out: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, -len, out], 3));
  g.setIndex([0, 1, 2]);
  g.computeVertexNormals();
  return g;
}

/** The crown, tier by tier: how many fronds, how high they point above the horizontal (radians), stalk length, fan radius, edge fold, tip sag. */
const TIERS = [
  { n: 5, elev: 1.25, stalk: 0.7, r: 0.7, fold: 0.3, sag: 0 },
  { n: 9, elev: 0.66, stalk: 1.1, r: 0.95, fold: 0.35, sag: 0.25 },
  { n: 11, elev: 0.12, stalk: 1.25, r: 1.0, fold: 0.4, sag: 0.45 },
  { n: 9, elev: -0.55, stalk: 1.15, r: 0.95, fold: 0.35, sag: 0.3 },
];

/** One fan palm of height `h` at (x, z), its base at y0, spun by `seed` (deterministic). */
export function fanPalmInto(mg: Merger, m: FanPalmMats, x: number, z: number, h: number, seed: number, y0 = 0): void {
  const s = Math.abs(seed | 0);
  const trunkH = h * 0.86;
  // a slender trunk, a little fatter at the foot
  const trunk = new THREE.CylinderGeometry(0.17, 0.27, trunkH, 12, 1, true);
  const uv = trunk.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * (trunkH / TRUNK_TILE_M));
  mg.add(trunk.translate(x, y0 + trunkH / 2, z), m.trunk, true);
  const top = y0 + trunkH;
  // the skirt: two rings of dead fronds hanging from the crown, the second ring longer and offset half a step
  const skirtLen = Math.min(3.2, h * 0.28);
  for (let ring = 0; ring < 2; ring++) {
    const n = 14;
    for (let k = 0; k < n; k++) {
      const yaw = ((k + ring * 0.5) / n) * Math.PI * 2 + (s % 89) * 0.11;
      const len = skirtLen * (ring ? 1 : 0.78) * (0.9 + (((s >> (k % 7)) & 1) * 0.15));
      const g = hangingFrond(len, 0.62, 0.34 + ring * 0.12);
      g.translate(0, 0, 0.3);
      g.rotateY(yaw);
      g.translate(x, top + 0.25, z);
      mg.add(g, m.skirt, false);
    }
  }
  // the crown
  let i = 0;
  for (const t of TIERS) {
    for (let k = 0; k < t.n; k++, i++) {
      const yaw = (k / t.n) * Math.PI * 2 + (s % 97) * 0.13 + i * 0.5;
      const g = fanFrond(t.stalk, t.r + (((s >> (i % 8)) & 1) * 0.15), 1.2, t.fold, t.sag);
      g.rotateX(-(t.elev + (((s >> ((i + 3) % 8)) & 1) - 0.5) * 0.18));
      g.rotateY(yaw);
      g.translate(x, top + 0.1, z);
      mg.add(g, m.frond[(s + i) % m.frond.length], false);
    }
  }
}
