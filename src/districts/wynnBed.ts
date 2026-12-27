// The bed on the Wynn's corner, where the footbridges come down: the crescent the map has there (way/111348710), a stone kerb round bands of flowers.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paintFlower } from '../world/walkinKit.ts';
import { Garden } from './heroChapelGarden.ts';
import { Pile, footprintColliders, solid, type Pt } from './heroNynyKit.ts';
import { picture } from './mandalayHeroKit.ts';

export const BED: readonly Pt[] = [[404.33, -1286.86], [413.03, -1286.63], [413.03, -1283.5], [408.68, -1282.77], [407.23, -1279.41], [409.65, -1275.33], [406.03, -1274.12], [401.19, -1281.1], [395.16, -1285.43], [397.57, -1288.79]];
const RIM = 0.5;
const HOT = ['#e2383a', '#f58a1f', '#ffd23c', '#fff4e6', '#e2508c'];

export function wynnBed(b: DistrictBuilder, y0: number): void {
  const kerb = new Pile();
  BED.forEach(([x, z], i) => {
    const [u, w] = BED[(i + 1) % BED.length];
    const long = Math.hypot(u - x, w - z);
    const turn = -Math.atan2(w - z, u - x);
    kerb.add(new THREE.BoxGeometry(long + 0.35, RIM, 0.35), (x + u) / 2, y0 + RIM / 2, (z + w) / 2, 0, turn);
    kerb.add(new THREE.BoxGeometry(long + 0.5, 0.07, 0.5), (x + u) / 2, y0 + RIM + 0.03, (z + w) / 2, 0, turn);
  });
  kerb.mesh(b, solid(b, 0xd8c6a4, 0.8), true);
  // the carpet: 3 m of it in a picture, close-set flowers in one colour after another
  const map = picture(b, 512, 512, (g) => {
    g.fillStyle = '#2c5526';
    g.fillRect(0, 0, 512, 512);
    const roll = (n: number): number => (((Math.sin(n) * 43758.5453) % 1) + 1) % 1;
    for (let i = 0; i < 1100; i++) {
      const [x, y] = [roll(i * 12.99) * 512, roll(i * 78.23) * 512];
      const band = Math.floor(((x + Math.sin(y / 40) * 14 + 512) % 512) / 512 * 5) % 5;
      for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) paintFlower(g, x + ox, y + oy, 8 + (i % 6), HOT[(i % 11 ? band : i) % 5], '#7a3a10', i, 5);
    }
  }, 2);
  const leaf = b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
  const top = b.res.geometry(new THREE.ShapeGeometry(new THREE.Shape(BED.map(([x, z]) => new THREE.Vector2(x, -z)))));
  top.rotateX(-Math.PI / 2).translate(0, y0 + RIM - 0.04, 0);
  const [p, uv] = [top.getAttribute('position'), top.getAttribute('uv') as THREE.BufferAttribute];
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3);
  const carpet = new THREE.Mesh(top, leaf);
  carpet.receiveShadow = true;
  b.add(carpet);
  // heaps of them along the middle, so that it is no flat rug
  const heaps = new Garden();
  [[399.2, -1286.4], [402, -1284.4], [404.2, -1281.6], [405.6, -1278.6], [406.9, -1276.1], [405.4, -1285.1], [408.6, -1285], [411.4, -1285]].forEach(([x, z], i) => {
    heaps.heap(x, z, 0.75 + (i % 3) * 0.12, i * 5 + 2, 45, [HOT[i % 5]].map((h) => parseInt(h.slice(1), 16)), y0 + RIM - 0.06, 0.45, 2);
  });
  heaps.plant(b);
  footprintColliders(b, BED, y0, y0 + RIM + 0.06, 1);
}
