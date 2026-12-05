import type { WorldBuilder } from './builder';
import { cobraLight, lightPool, lotLight } from './backOfHouse';
import { STRIP } from './strip';

/**
 * Street lighting for the roads the audit found nearly black at night: Tropicana Ave east of the Strip (to Koval Ln,
 * x 30…190). Cobra-head lights on the kerbs, alternating sides every 16 m (a light every 32 m per side, like Clark
 * County's arterials), each over a warm pool on the asphalt. They share the lamp and pool materials, so the whole
 * run costs two more draw calls however long it is. The south cross streets get theirs from layRoad's `lights`
 * (southCrossRoads.ts), now spaced tighter. The vacant Reno Ave and Hacienda lots get a few security poles of their own
 * (the Diamond lot has its lamps and the Nirvana site its work lights).
 */
export function buildSouthStreetLights(b: WorldBuilder): void {
  const Z = STRIP.tropicanaZ;
  const half = STRIP.flamingoHalf;
  let k = 0;
  // (the loop stops at 174: the next pole, x 190, stood on Koval Ln's mouth 2 m from midStripBack's own lamp at 192)
  for (let x = 30; x <= 174; x += 16) {
    const north = k++ % 2 === 0;
    const pz = north ? Z - half - 1.4 : Z + half + 1.4;
    const l = cobraLight(b);
    l.position.set(x, 0, pz);
    l.rotation.y = north ? -Math.PI / 2 : Math.PI / 2; // the arm reaches over the road
    b.add(l);
    b.collider(x - 0.2, x + 0.2, pz - 0.2, pz + 0.2, 0, 9, true);
    lightPool(b, x, north ? pz + 3.4 : pz - 3.4, 15);
  }
  // security poles in the empty lots (shared lamp and pool materials, so a handful of poles costs no extra draw calls)
  for (const [x, z] of [[50, 556], [88, 556], [50, 592], [88, 592], [78, 722], [96, 722]] as Array<[number, number]>) {
    const l = lotLight(b);
    l.position.set(x, 0, z);
    b.add(l);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 9, true);
    lightPool(b, x, z, 22);
  }
}
