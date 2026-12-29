// The Wynn's way to the pools on the true-size map: a hall with a butterfly carpet from the walk to the lake through the hotel's foot to the pool garden, with
// a counter for whoever forgot his towel (where it lies: realMap/cabanaFacts.ts; the porch outside: heroCabana.district.ts). Loaded only near it.
import * as THREE from 'three';
import { WYNN_POOLS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { POOL_DOOR, POOL_WAY as R } from '../realMap/cabanaFacts.ts';
import type { WorldBuilder } from '../world/builder';
import { glowMat, vcMat, type Kit } from '../world/interiorKit';
import { Fitout } from '../world/newFloorKit';
import { lining } from '../world/roadsideInterior';
import { gateOf } from '../world/walkinKit';
import { parasolCarpet } from '../world/wynnLake';
import '../world/smallCasinoCatalogs';
import { hall, kickTo } from './insideNorthKit.ts';

const NAME = 'Wynn Casino • The way to the pools';
const CREAM = 0xf3e6cc;
const GILT = 0xc9a24a;
const BROWN = 0x5a3520;

/** A round bush on a stem in a square gilt-edged box. */
function topiary(f: Fitout, x: number, z: number): void {
  f.solid(x - 0.32, x + 0.32, z - 0.32, z + 0.32, 1.9, (k) => {
    k.box(vcMat(0.5), CREAM, x, 0.3, z, 0.62, 0.6, 0.62);
    k.box(vcMat(0.35, 0.6), GILT, x, 0.6, z, 0.68, 0.05, 0.68);
    k.cyl(vcMat(0.8), 0x6a4a2a, x, 0.95, z, 0.035, 0.045, 0.7, 6);
    k.add(new THREE.IcosahedronGeometry(0.4, 2), vcMat(0.9), 0x356a30, x, 1.55, z);
    k.add(new THREE.IcosahedronGeometry(0.24, 1), vcMat(0.9), 0x3f7a38, x, 2.05, z);
  });
}

/** A butterfly of mosaic on the wall, its wings `r` wide; `out` is the way the wall looks. */
function butterfly(k: Kit, x: number, y: number, z: number, r: number, out: number, a: number, c: number): void {
  k.at(x, y, z, out > 0 ? 0 : Math.PI, () => {
    k.box(vcMat(0.4, 0.5), GILT, 0, 0, 0.02, r * 2.7, r * 2.1, 0.05);
    k.box(vcMat(0.85), 0xfaf2e0, 0, 0, 0.05, r * 2.56, r * 1.96, 0.03);
    for (const s of [-1, 1]) {
      const wing = (w: number, h: number, u: number, v: number, turn: number, color: number, n: number): void => {
        const g = new THREE.CircleGeometry(1, 22);
        g.scale(w, h, 1);
        g.rotateZ(turn * s);
        k.add(g, vcMat(0.5), color, u * s, v, 0.07 + n * 0.006);
      };
      wing(r * 0.62, r * 0.42, r * 0.56, r * 0.26, 0.55, a, 0);
      wing(r * 0.42, r * 0.26, r * 0.62, r * 0.3, 0.55, c, 1);
      wing(r * 0.4, r * 0.3, r * 0.42, -r * 0.4, -0.7, a, 0);
      wing(r * 0.24, r * 0.17, r * 0.45, -r * 0.42, -0.7, 0xf6e4b8, 1);
      k.box(vcMat(0.6), BROWN, s * r * 0.08, r * 0.62, 0.08, 0.02, r * 0.36, 0.02, 0, 0, -s * 0.4);
    }
    k.box(vcMat(0.6), BROWN, 0, 0, 0.085, r * 0.09, r * 1.0, 0.03);
  });
}

function dressing(b: WorldBuilder): void {
  const f = new Fitout(b, 'Wynn', [1024, 512]);
  const [n, s] = [R.z0 + 0.4, R.z1 - 0.4];
  const colors: readonly [number, number][] = [[0xc8402e, 0xf0a83a], [0x2f6fa8, 0x9ad0e0], [0xd8742c, 0xf6d46a], [0x8a3a7a, 0xe8a0c0]];
  // butterflies on both walls, a lamp between two, a pair of trees and a bench under every other one
  f.draw((k) => {
    let i = 0;
    for (let x = R.x0 + 7; x < R.x1 - 4; x += 8, i++) for (const [z, out] of [[n, 1], [s, -1]] as const) {
      if (out > 0 && x > 640 && x < 652) continue; // (the shop stands there)
      butterfly(k, x, 2.6, z, 0.85, out, ...colors[(i + (out > 0 ? 0 : 2)) % 4]);
    }
    for (let x = R.x0 + 3; x < R.x1 - 2; x += 8) for (const [z, out] of [[n, 1], [s, -1]] as const) {
      if (out > 0 && x > 641 && x < 651) continue;
      k.box(vcMat(0.35, 0.6), GILT, x, 2.5, z + out * 0.06, 0.12, 0.5, 0.12);
      k.cyl(glowMat(), 0xffe6b8, x, 2.78, z + out * 0.2, 0.1, 0.15, 0.3, 10);
      for (const y of [0.42, 3.9]) k.box(vcMat(0.35, 0.6), GILT, x, y, z + out * 0.03, 6, 0.05, 0.05);
    }
    // awning stripes over the last stretch: the garden begins here
    for (let u = 0; u < 7; u++) k.box(vcMat(0.9), u % 2 ? 0xf6efe0 : 0xd8803a, R.x1 - 7 + u * 0.92 + 0.46, R.h - 0.22, -1278.1, 0.92, 0.05, R.z1 - R.z0 - 0.9);
  });
  for (const x of [R.x0 + 11, R.x0 + 27, R.x0 + 59]) {
    f.sofa(x, s - 0.6, Math.PI, 2.2, 0xb8442e, GILT, x > 660 ? [0.5] : []);
    for (const u of [-1.9, 1.9]) topiary(f, x + u, s - 0.55);
  }
  for (const x of [R.x0 + 19, R.x0 + 51, R.x1 - 3]) topiary(f, x, n + 0.55);
  topiary(f, R.x1 - 3, s - 0.55);
  // the counter for whoever forgot his towel
  f.food(646, n + 0.1, 0, 7, 3.4, BROWN, { text: 'POOL SHOP', fg: '#f6e4bc', bg: '#5a2f1a', family: 'Georgia, serif', sub: 'TOWELS  •  HATS  •  SUNSCREEN' }, 'wp-shop', 'The Pool Shop • Wynn', 'Towels, a straw hat, sunscreen', 0xffdca8, [0xd8803a, 0x4a9ac8], { shirt: 0xf6f0e2, vest: 0x5a2f1a });
  const sign = f.sheet.text(512, 80, 'TO THE POOLS  >', '#ffe6b0', '#4a2414', 'Georgia, serif', 'CABANA BAR & CASINO');
  f.draw((k, _p, sheet) => {
    sheet.quad(k, sign, R.x1 - 0.42, 3.9, POOL_DOOR.z, 4.2, 0.66, -Math.PI / 2);
    k.box(vcMat(0.4, 0.5), GILT, R.x1 - 0.38, 3.9, POOL_DOOR.z, 0.04, 0.78, 4.34);
  });
  f.finish('wynn-pools', gateOf(R.x0, R.x1, R.z0, R.z1, R.h, [{ side: 'west', at: POOL_DOOR.z, width: 4.4 }, { side: 'east', at: POOL_DOOR.z, width: 3.4 }]));
  b.crowd.tourists.push(
    { pts: [[R.x0 + 4, -1277.2], [R.x1 - 5, -1277.6]], prop: 'bag' },
    { pts: [[R.x1 - 8, -1279.2], [R.x0 + 8, -1279]], prop: 'yard-drink' },
  );
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, WYNN_POOLS, [
    (b) => hall(b, { name: NAME, ...R, open: ['west'], gap: { side: 'east', at: POOL_DOOR.z, width: POOL_DOOR.half * 2, h: POOL_DOOR.h }, floor: parasolCarpet(), wall: 0xead8b4, ceiling: 0xf6ead0, lamp: 0xffd8a8 }),
    (b) => lining(b, POOL_DOOR, POOL_DOOR.x - R.x1 + 0.42, CREAM, 0xb89468),
    dressing,
    kickTo(POOL_DOOR.x + 1.8, POOL_DOOR.z),
  ], { vertices: 52000, geometryMB: 4, canvasMB: 14 });
}
