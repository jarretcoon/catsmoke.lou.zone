// The parked cars of the real-size Strip's surface lots: Town Square's rule (s2LotCarSelect.ts), for the lots of any tile. Every one is a real car that [G] takes
// (s2LotCars.ts). The lots are filled a slice at a time, so that a tile with three thousand cars holds up no picture.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Area } from '../world/buildingGen.ts';
import { plantSolids } from '../world/resortFronts.ts';
import { STANDS } from './heroStandsPlan.ts';
import { PLANTING } from './plantingPlan.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { lotMiddle } from './s1LotSelect.ts';
import type { Lamp } from './s1LotSelect.ts';
import { FILL_FAR_M, KIND_LEN_M, KIND_WID_M, carCorners, lotCarsIn } from './s2LotCarSelect.ts';
import type { Keepout, LotCar } from './s2LotCarSelect.ts';
import { plantLotCars } from './s2LotCars.ts';

interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** How deep a slice of a tile is filled in one build step. */
const SLICE_M = 100;

/** What can matter to the lots whose middle is in `box`: the lots themselves and the buildings near enough to thin the cars out. */
function areasNear(box: Box, chunks: readonly AreaChunk[]): AreaChunk[] {
  const lots: Area[] = [];
  const reach = { ...box };
  for (const c of chunks) {
    for (const a of c.areas) {
      if (a.k !== 'parking' || a.cls !== 'surface') continue;
      if (!a.polys.some(({ o }) => { const [x, z] = lotMiddle(o); return x >= box.x0 && x < box.x1 && z >= box.z0 && z < box.z1; })) continue;
      lots.push(a);
      for (const p of a.polys) for (const [x, z] of p.o) {
        reach.x0 = Math.min(reach.x0, x);
        reach.x1 = Math.max(reach.x1, x);
        reach.z0 = Math.min(reach.z0, z);
        reach.z1 = Math.max(reach.z1, z);
      }
    }
  }
  if (!lots.length) return [];
  const by = FILL_FAR_M + 10;
  const beside = (a: Area): boolean => (a.k === 'building' || a.k === 'part') && a.polys.some(({ o }) => o.some(([x, z]) => x > reach.x0 - by && x < reach.x1 + by && z > reach.z0 - by && z < reach.z1 + by));
  return chunks.map((c) => ({ ...c, areas: c.areas.filter(beside) })).filter((c) => c.areas.length).concat({ ...chunks[0], areas: lots });
}

/** How far beyond its tile a lot can reach (m), generously. */
const LOT_REACH_M = 500;

/** What stands in or at the edge of the lots of a tile: the ticket booths and valet stands, with room to walk up to them, and the resorts' hedges, planters and trees. */
export function standsNear(box: Box, origin: { x: number; z: number }): Keepout[] {
  const near = ({ x, z }: { x: number; z: number }): boolean => x > box.x0 - LOT_REACH_M && x < box.x1 + LOT_REACH_M && z > box.z0 - LOT_REACH_M && z < box.z1 + LOT_REACH_M;
  return [
    ...STANDS.filter(near).map((s) => ({ x: s.x - origin.x, z: s.z - origin.z, radius: 5 })),
    ...PLANTING.flatMap(([, plan]) => plantSolids(plan)).filter(near).map((s) => ({ x: s.x - origin.x, z: s.z - origin.z, radius: s.r + 0.15 })),
  ];
}

/** So many cars are asked about in one step. */
const ASKED = 20;
/** The cars of the lots whose middle is in `box`, around `origin`. `open` says whether a point (local) may have a car over it: no road, aisle or stair there. */
export function* lotCarSteps(
  box: Box,
  origin: { x: number; z: number },
  chunks: readonly AreaChunk[],
  lamps: readonly Lamp[],
  keepClear: readonly Keepout[],
  keep: (a: Area, cx: number, cz: number) => boolean,
  open: (x: number, z: number) => boolean,
): Generator<string, LotCar[], void> {
  const out: LotCar[] = [];
  for (let z = box.z0; z < box.z1; z += SLICE_M) {
    const slice = { ...box, z0: z, z1: Math.min(box.z1, z + SLICE_M) };
    const near = areasNear(slice, chunks);
    if (!near.length) continue;
    const cars = lotCarsIn(slice, origin, near, [], lamps, keepClear, keep);
    if (cars.length > ASKED) yield 'lot cars laid out';
    let asked = 0;
    for (const c of cars) {
      if (++asked % ASKED === 0) yield 'lot cars placed'; // (five questions each about the roads and the drives)
      if (open(c.x, c.z) && carCorners(c.x, c.z, c.yaw, KIND_LEN_M[c.kind], KIND_WID_M[c.kind]).every(([x, q]) => open(x, q))) out.push(c);
    }
    yield 'lot cars placed';
  }
  return out;
}

/** Fills the lots of a tile (see lotCarSteps). */
export function* parkLotCars(b: DistrictBuilder, ...of: Parameters<typeof lotCarSteps>): Generator<string, void, void> {
  plantLotCars(b, yield* lotCarSteps(...of));
  yield 'lot cars';
}
