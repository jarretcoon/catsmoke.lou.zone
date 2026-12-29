// How much of the game the true-size map has so far (check builds only: `__game.realMapCounts()`).
//
// Every district that brings something to do (the insides of buildings, the people and stores of a block, the hand-built landmarks) is built once by itself,
// never shown, and what it brings is counted: what Lou can use there, and what looks usable and is not. checks/real-map.json holds the numbers; the check
// fails when one of them goes down. `vertices` is only told for what loads close by; what the landmarks cost is in the check's own numbers. The pools, ponds
// and canals of the map are in no district (realMap/water.ts): they are counted from their data, as the place 'map-water'.
import { moveCat } from '../catPhysics';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictHostApi } from '../streaming/districtHost.ts';
import { loadWaterData } from '../realMap/water.ts';
import { createRegistry } from '../streaming/registry.ts';
import type { DistrictDef } from '../streaming/registry.ts';
import { allStools, setStoolsAside, stoolAt } from '../world/seats';
import { usableReport } from '../world/usable';

const MODULES = import.meta.glob<{ register(r: ReturnType<typeof createRegistry<DistrictBuilder>>): string[] | Promise<string[]> }>('../districts/{inside*,street*,hero*,rail,chains,gasStations,motelRow,airport,rentalCenter}.district.ts');

/** What one district brings. `dead`: things that look usable there and do not work. `vertices` is its cost. */
export type PlaceCounts = Record<'shops' | 'games' | 'seats' | 'stools' | 'rides' | 'restaurants' | 'cigarettes' | 'water' | 'people' | 'performers' | 'guards' | 'props' | 'usable' | 'dead' | 'vertices', number>;

export interface RealMapCounts {
  places: Record<string, PlaceCounts>;
  /** The first few things that look usable and are not, to go and look at. */
  dead: Array<{ place: string; kind: string; at: [number, number] }>;
  /** What the shops and rides are called, to hold against the old map's (scripts/real-map-counts.mjs --names). */
  names: { shops: string[]; rides: string[] };
}

function count(b: DistrictBuilder, id: string, dead: RealMapCounts['dead']): PlaceCounts {
  const seats = new Set(b.seats.map((s) => s.id));
  const usable = usableReport({ gamblingSpots: b.gamblingSpots, shopSpots: b.shopSpots, colliders: b.colliders, rideables: b.rideables, vehicles: [], stoolAt }, moveCat, true);
  for (const [kind, k] of Object.entries(usable.kinds)) for (const at of k.examples) dead.push({ place: id, kind, at });
  return {
    shops: b.shopSpots.length,
    games: b.gamblingSpots.length,
    seats: seats.size,
    stools: allStools().length,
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
  for (const key of Object.keys(MODULES).sort()) await (await MODULES[key]()).register(registry);
  const out: RealMapCounts = { places: {}, dead: [], names: { shops: [], rides: [] } };
  const all: DistrictDef<DistrictBuilder>[] = [...registry.all()];
  for (const def of all.sort((a, b) => (a.id < b.id ? -1 : 1))) {
    // by itself: a stool of the old map's on the same spot, or one that goes round with its bar, made the count differ by one from run to run
    const putBack = setStoolsAside();
    const b = host.buildDetached(def);
    try {
      const c = count(b, def.id, out.dead);
      out.names.shops.push(...b.shopSpots.map((s) => s.label));
      out.names.rides.push(...b.rideables.filter((r) => r.kind !== 'seat').map((r) => `${r.kind}|${r.label}`));
      if (!def.near) c.vertices = 0;
      if (def.near || Object.values(c).some((n) => n > 0)) out.places[def.id] = c;
    } finally {
      host.abort(def, b);
      putBack();
    }
  }
  const none = { shops: 0, games: 0, seats: 0, stools: 0, rides: 0, restaurants: 0, cigarettes: 0, people: 0, performers: 0, guards: 0, props: 0, usable: 0, dead: 0, vertices: 0 };
  out.places['map-water'] = { ...none, water: (await loadWaterData()).bodies.length };
  return out;
}
