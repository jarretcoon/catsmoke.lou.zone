// How much of the game the true-size map has so far (check builds only: `__game.realMapCounts()`).
//
// Every district that loads only close by (`near`: the insides of buildings, the people of a block) is built once by itself, never shown, and what it brings
// is counted: what Lou can use there, and what looks usable and is not. checks/real-map.json holds the numbers; the check fails when one of them goes down.
import { moveCat } from '../catPhysics';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictHostApi } from '../streaming/districtHost.ts';
import { createRegistry } from '../streaming/registry.ts';
import type { DistrictDef } from '../streaming/registry.ts';
import { allStools, stoolAt } from '../world/seats';
import { usableReport } from '../world/usable';

const MODULES = import.meta.glob<{ register(r: ReturnType<typeof createRegistry<DistrictBuilder>>): string[] }>('../districts/{inside,street}*.district.ts');

/** What one district brings. `dead`: things that look usable there and do not work. `vertices` is its cost. */
export type PlaceCounts = Record<'shops' | 'games' | 'seats' | 'stools' | 'rides' | 'restaurants' | 'cigarettes' | 'water' | 'people' | 'performers' | 'guards' | 'props' | 'usable' | 'dead' | 'vertices', number>;

export interface RealMapCounts {
  places: Record<string, PlaceCounts>;
  /** The first few things that look usable and are not, to go and look at. */
  dead: Array<{ place: string; kind: string; at: [number, number] }>;
}

function count(b: DistrictBuilder, stools: number, id: string, dead: RealMapCounts['dead']): PlaceCounts {
  const seats = new Set(b.seats.map((s) => s.id));
  const usable = usableReport({ gamblingSpots: b.gamblingSpots, shopSpots: b.shopSpots, colliders: b.colliders, rideables: b.rideables, vehicles: [], stoolAt }, moveCat, true);
  for (const [kind, k] of Object.entries(usable.kinds)) for (const at of k.examples) dead.push({ place: id, kind, at });
  return {
    shops: b.shopSpots.length,
    games: b.gamblingSpots.length,
    seats: seats.size,
    stools: allStools().length - stools,
    rides: b.rideables.filter((r) => !seats.has(r.id)).length,
    restaurants: b.restaurants.length,
    cigarettes: b.cigPickups.length,
    water: b.waterZones.length,
    people: b.crowd.tourists.length,
    performers: b.crowd.performers.length,
    guards: b.crowd.guards.length,
    props: b.props.length,
    usable: usable.works,
    dead: usable.dead,
    vertices: b.measure().vertices,
  };
}

export async function realMapCounts(host: Pick<DistrictHostApi, 'buildDetached' | 'abort'>): Promise<RealMapCounts> {
  const registry = createRegistry<DistrictBuilder>();
  for (const key of Object.keys(MODULES).sort()) (await MODULES[key]()).register(registry);
  const out: RealMapCounts = { places: {}, dead: [] };
  const near: DistrictDef<DistrictBuilder>[] = registry.all().filter((d) => d.near);
  for (const def of near.sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const stools = allStools().length;
    const b = host.buildDetached(def);
    try {
      out.places[def.id] = count(b, stools, def.id, out.dead);
    } finally {
      host.abort(def, b);
    }
  }
  return out;
}
