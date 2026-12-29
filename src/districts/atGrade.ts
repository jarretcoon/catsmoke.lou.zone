import type { Chunk } from '../world/roadGen.ts';
import { ROAD_TILES } from './airportPlan.ts';

type Way = Chunk['ways'][number];
/** The airport's tiles lay every bridge at grade (airportPlan.ts, flatRoads), so a bridge that begins there is at grade beside them too. */
export function atGrade(w: Way): Way {
  if (!w.tags.bridge || !w.pts.some(([x, z]) => ROAD_TILES.some((t) => x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1))) return w;
  const { bridge: _b, layer: _l, ...tags } = w.tags;
  return { ...w, tags };
}
