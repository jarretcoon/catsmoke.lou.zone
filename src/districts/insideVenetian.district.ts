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
import { mat } from '../world/props';
import { doorway, kickTo, raisedRoof } from './insideNorthKit.ts';

/**
 * The palace's doors stand on an island: the canal runs round it on three sides. A stone footbridge like the ones on the Piazzetta crosses the south arm,
 * beside the Rialto's foot, in steps a cat walks up. (Old map numbers: the canal's arm is z -257.5 to -249.7 here, from x 30 to the palace.)
 */
function bridge(b: WorldBuilder): void {
  const stone = mat(0xe9e2d6, 0.7);
  const tread = mat(0xcfc6b6, 0.85);
  const k = new Kit();
  const X0 = 34;
  const X1 = 39.4;
  const cx = (X0 + X1) / 2;
  const Z0 = -260.1; // the island's side
  const Z1 = -247.4;
  const STEPS = 6;
  const RUN = 0.42;
  const TOP = 1.5;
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

/** The painted arcade's two arches that open: the lobby's and the casino's. */
function doors(b: WorldBuilder): void {
  doorway(b, { side: 'west', at: 43.3, mid: -276, width: 6, h: 5, sign: { text: 'THE VENETIAN', sub: 'CASINO • GRAND CANAL SHOPPES', w: 6.2, bg: '#efe2c4', fg: '#7a1420', y: 7.1, out: 1.55 } });
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, VENETIAN, [
    (b) => buildVenetianInteriors(b, true),
    doors,
    bridge,
    // the canal's street and the square are 5 m taller than the podium behind the palace
    (b) => raisedRoof(b, 57.2, 89, -319, -245, 12.9, 18.15, 0xd7b7a4, 0xa99a84),
    kickTo(37, -290),
  ], { vertices: 160000, geometryMB: 11, canvasMB: 60 });
}
