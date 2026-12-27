// The inside of the Venetian on the true-size map: the old map's lobby, casino, Grand Canal Shoppes (with the gondolas) and St. Mark's Square, behind the
// Doge's Palace's arcade, and the bridge over the canal that leads to its doors (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { VENETIAN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { gold, Kit, lampPost } from '../world/grandInteriors';
import { buildVenetianInteriors } from '../world/grandVenetian';
import { basic, mat, neonSign } from '../world/props';
import { doorway, kickTo, raisedRoof } from './insideNorthKit.ts';
import { moreFloor } from './moreFloor.ts';
import { VENETIAN_HALL } from './moreFloorPlan.ts';

/**
 * The palace's doors stand on an island: the canal runs round it on three sides. A stone footbridge like the ones on the Piazzetta crosses the south arm,
 * beside the Rialto's foot, in steps a cat walks up, and just clears the canal's kerb (1 m): a higher hump hides the door from the player who comes to it.
 * (Old map numbers: the canal's arm is z -257.5 to -249.7 here, from x 30 to the palace.)
 */
function bridge(b: WorldBuilder): void {
  const stone = mat(0xe9e2d6, 0.7);
  const tread = mat(0xcfc6b6, 0.85);
  const k = new Kit();
  const X0 = 34;
  const X1 = 39.4;
  const cx = (X0 + X1) / 2;
  const Z0 = -260.25; // the island's side
  const Z1 = -247.4;
  const STEPS = 5;
  const RUN = 0.42;
  const TOP = 1.12;
  const step = (z: number, h: number, d: number): void => {
    b.box(cx, 0, z, X1 - X0, h, d, stone); // (a floor, not a wall: he walks up)
    k.box(tread, cx, h + 0.012, z, X1 - X0 - 0.5, 0.024, d - 0.04);
  };
  for (let i = 0; i < STEPS; i++) {
    const h = (TOP * (i + 1)) / (STEPS + 1);
    step(Z0 + RUN * (i + 0.5), h, RUN);
    step(Z1 - RUN * (i + 0.5), h, RUN);
  }
  const d0 = Z0 + RUN * STEPS;
  const d1 = Z1 - RUN * STEPS;
  // the deck, on two piers with the water between them
  k.box(stone, cx, TOP - 0.25, (d0 + d1) / 2, X1 - X0, 0.5, d1 - d0);
  k.box(tread, cx, TOP + 0.012, (d0 + d1) / 2, X1 - X0 - 0.5, 0.024, d1 - d0);
  b.collider(X0, X1, d0, d1, TOP - 0.5, TOP);
  for (const x of [X0 + 0.14, X1 - 0.14]) {
    // the parapet: a rail on balusters, following the steps
    k.box(stone, x, TOP + 0.78, (d0 + d1) / 2, 0.3, 0.16, d1 - d0 + 0.5);
    for (let z = d0 + 0.2; z <= d1; z += 0.62) k.cyl(stone, x, TOP, z, 0.07, 0.1, 0.72, 8);
    b.collider(x - 0.15, x + 0.15, d0, d1, TOP, TOP + 0.86, true);
    for (const [z, h] of [[Z0 + 0.25, 0], [Z1 - 0.25, 0], [d0 + 0.1, TOP], [d1 - 0.1, TOP]] as const) {
      k.box(stone, x, h + 0.55, z, 0.46, 1.1, 0.46);
      k.at(stone, new THREE.SphereGeometry(0.22, 10, 8), x, h + 1.28, z);
      b.collider(x - 0.23, x + 0.23, z - 0.23, z + 0.23, h, h + 1.1, true);
    }
  }
  lampPost(k, X0 - 0.6, Z0 - 0.8, 3.4);
  lampPost(k, X1 + 0.6, Z1 + 0.7, 3.4);
  k.flush(b.root, true);
}

/** The painted arcade's arch that opens, and before it a crimson canopy with the name in lights: from the Boulevard one arch of the arcade looks like the next. */
function doors(b: WorldBuilder): void {
  const mid = -276;
  doorway(b, { side: 'west', at: 43.3, mid, width: 6, h: 5 });
  const [x0, x1] = [36.9, 41.7]; // (from the kerb of the island to the columns)
  const cx = (x0 + x1) / 2;
  const w = 11;
  const y = 5.1;
  const k = new Kit();
  const red = mat(0x9a1428, 0.75);
  const gilt = gold();
  k.box(red, cx, y + 0.35, mid, x1 - x0, 0.7, w);
  for (const h of [0.03, 0.67]) {
    k.box(gilt, x0 - 0.03, y + h, mid, 0.08, 0.1, w + 0.12);
    for (const s of [-1, 1]) k.box(gilt, cx, y + h, mid + s * (w / 2 + 0.03), x1 - x0, 0.1, 0.08);
  }
  // a scalloped edge under it
  for (let i = 0; i < 14; i++) k.at(red, new THREE.CylinderGeometry(w / 28, w / 28, 0.06, 12, 1, false, 0, Math.PI), x0 + 0.04, y, mid - w / 2 + ((i + 0.5) * w) / 14, 0, 0, Math.PI / 2);
  k.box(basic(0xffe6b8), cx, y - 0.02, mid, x1 - x0 - 0.5, 0.04, w - 0.6);
  for (const s of [-1, 1]) {
    const z = mid + s * (w / 2 - 0.35);
    k.cyl(gilt, x0 + 0.3, 0, z, 0.1, 0.1, y, 12);
    k.cyl(gilt, x0 + 0.3, 0, z, 0.2, 0.26, 0.3, 12);
    b.collider(x0 + 0.1, x0 + 0.5, z - 0.2, z + 0.2, 0, y, true);
  }
  k.flush(b.root, true);
  const put = (s: THREE.Mesh, x: number, h: number, z: number, ry: number): void => void b.add(s, x, h, z, ry);
  put(neonSign('THE VENETIAN', '#5a0a18', '#ffe2a0', w, 2.3, 'CASINO  •  GRAND CANAL SHOPPES', 0.2), x0 + 0.5, y + 1.95, mid, -Math.PI / 2);
  // the same on the end that faces the bridge, where he comes from
  put(neonSign('CASINO', '#5a0a18', '#ffe2a0', 4.2, 1.2, 'THIS WAY IN', 0.2), cx, y + 1.4, mid + w / 2 - 0.3, 0);
  b.light(0xffdfae, 14, 15, cx, y - 0.6, mid, 0.2);
}

/**
 * A gate of two striped mooring poles across the pavement beside the lagoon, on the way from the crosswalk to the bridge: what he sees from the Boulevard is
 * the arcade's far side, and one has to know that the way in goes round over the canal. (It stands between the lagoon's slanted kerb and the drive.)
 */
function gate(b: WorldBuilder): void {
  const [cx, cz] = [9.3, -265.55];
  const [nx, nz] = [-0.694, 0.72]; // from the lagoon toward the drive
  const half = 4.2;
  const k = new Kit();
  const white = mat(0xf4eee2, 0.6);
  const red = mat(0xb0202c, 0.6);
  const gilt = gold();
  for (const s of [-1, 1]) {
    const [x, z] = [cx + nx * half * s, cz + nz * half * s];
    k.cyl(white, x, 0, z, 0.17, 0.2, 6.4, 12);
    for (let i = 0; i < 8; i++) k.cyl(red, x, 0.5 + i * 0.72, z, 0.2, 0.215, 0.34, 12);
    k.at(gilt, new THREE.SphereGeometry(0.3, 12, 9), x, 6.62, z);
    b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 6.4, true);
  }
  for (const y of [4.02, 6.06]) k.box(gilt, cx, y, cz, 0.12, 0.12, half * 2, Math.atan2(nx, nz));
  k.flush(b.root, true);
  b.add(neonSign('THE VENETIAN', '#5a0a18', '#ffe2a0', 7.6, 1.8, 'CASINO  •  OVER THE BRIDGE', 0.2), cx, 5.04, cz, Math.atan2(-nz, nx));
  b.light(0xffdfae, 8, 12, cx - nz, 3.6, cz + nx, 0);
}

/** The big floor behind the arch across the square: cream and gold, wine-red carpet. */
function gamingFloor(b: WorldBuilder): void {
  moreFloor(b, {
    ...VENETIAN_HALL, id: 'venetian-floor', casinoName: 'The Venetian', slotLabel: 'Venetian Carnevale Slots',
    carpet: ['#3a1420', '#d8b25a', '#2a4a7a'], wall: 0xd9b98a, ceiling: 0xe8d6b0, ceilingGlow: 0x6a4a20, light: 0xffd9a0, felt: 0x1f3f6a,
    slots: { accent: '#ffd27a', topper: 0xffc34d, rows: [] },
    pit: { x: 110, z: -299.4, along: 'x', games: ['blackjack', 'roulette', 'blackjack', 'craps', 'blackjack', 'craps', 'blackjack', 'roulette'] },
    interior: { ceiling: 'coffer', ceilingY: 7.8, trim: 0xd0a040, cove: 0xffdfae, wainscot: 0x6a3a22, upperWall: 0xead6b0, seat: 0x7a1424, columnWrap: 0xe8dcc4, slotThemes: [1, 0, 6, 2, 4, 7] },
    sign: { text: 'CASINO', sub: 'tables  •  slots  •  race and sports', bg: '#5a0a18', fg: '#ffe2a0' },
  });
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, VENETIAN, [
    (b) => buildVenetianInteriors(b, true, VENETIAN_HALL.way),
    gamingFloor,
    doors,
    bridge,
    gate,
    // the canal's street and the square are 5 m taller than the podium behind the palace
    (b) => raisedRoof(b, 57.2, 89, -319, -245, 12.9, 18.15, 0xd7b7a4, 0xa99a84),
    kickTo(37, -290),
  ], { vertices: 260000, geometryMB: 13, canvasMB: 60 });
}
