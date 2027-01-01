// Harry Reid International Airport on the true-size map (MAP-FIRST). First slice: the airfield's ground (runways, taxiways, aprons, helipads and
// their lamps), the fence round it, the parking lots and grass between the roads, the Airport Connector's tunnel under the runways, and the west side
// behind the Welcome sign: Signature Aviation, its ramp of business jets, the hangars and Maverick Helicopters. The roads are
// airportRoads.district.ts. Positions are OpenStreetMap's (data/osm/airport.json, data/osm/areas); everything is built only when Lou is near.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { centroid } from '../world/buildingGen.ts';
import type { Area } from '../world/buildingGen.ts';
import type { Chunk } from '../world/roadGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { clearing, lanes } from './laneClear.ts';
import { FENCED_OUT, fieldLine } from './westAirPlan.ts';
import { DOUBLED, GROUND_TILES, HANGAR_IDS, LANDMARKS, MAVERICK_ID, SIGNATURE_CANOPY_ID, SIGNATURE_ID, TOWER, TOWER_ID, PAVED, bedPlants, clipRing, fenceRuns, helisOn, inBox, inRing, insideOf, midOf, ownedByOthers, parkedAirliners, passageOf, pieces } from './airportPlan.ts';
import { blockKit, buildBlock, buildBridges, buildTower, done, facades } from './airportTerminals.ts';
import { TUNNEL_BOX, TUNNEL_NEAR, buildTunnel } from './airportTunnelShell.ts';
import { flyAirliners, parkAirliners } from './airportPlanes.ts';
import { parkHelicopters } from './airportParked.ts';
import { buildBeds } from './airportBeds.ts';
import { buildTown, clearOfRoads } from './airportTown.ts';
import { GANTRIES, buildGantries } from './airportWayfinding.ts';
import { isHandHome } from './handHomes.ts';
import { HERO_IDS } from './heroIds.ts';
import { heightOf } from '../world/realBuildings.ts';
import type { AirportData, Box, Pt, Seg } from './airportPlan.ts';
import { buildCover, buildFence, buildField, isCover } from './airportField.ts';
import { buildRamp } from './airportRamp.ts';
import { buildSignature } from './airportSignature.ts';
import { plantLotLamps } from './s1LotLights.ts';
import { lotLampsIn } from './s1LotSelect.ts';
import { parkLotCars } from './stripLotCars.ts';
import { inSouth } from './southPlan.ts';
import TOWN_FORECOURTS from '../../data/street/forecourts-airport.json';
import SOUTH_FORECOURTS from '../../data/street/forecourts-south.json';
import { ADDED_LOTS } from './addedLots.ts';
import { LOST_GROUND, lostDowntown } from './lostGround.ts';
import { forecourtArea } from './forecourts.ts';
import type { Forecourt } from './forecourts.ts';

const DATA = import.meta.glob('../../data/osm/airport.json', { import: 'default' }) as Record<string, () => Promise<AirportData>>;
const AREAS = import.meta.glob('../../data/osm/areas/south/e{-01,+00,+01,+02}_n{-02,-01,+00,+01}.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;
const ROADS = import.meta.glob('../../data/osm/chunks/south/e{-01,+00,+01,+02,+03}_n{-03,-02,-01,+00,+01}.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;

/** The flat airfield shows from a long way off; a fence and a ramp only matter close up. */
const FIELD_NEAR = { loadM: 1600, keepM: 1900 } as const;
const TOWN_NEAR = { loadM: 800, keepM: 1000 } as const;
const TOWN_SQUARE = 500;
const WEST_NEAR = { loadM: 900, keepM: 1200 } as const;
const FENCE_NEAR = { loadM: 700, keepM: 900 } as const;
const COVER_NEAR = { loadM: 1100, keepM: 1400 } as const;
const SIGNS_NEAR = { loadM: 700, keepM: 900 } as const;
const WEST_BOX: Box = { x0: 60, x1: 520, z0: 3100, z1: 4150 };
const FENCE_SQUARE = 600;
const COVER_SQUARE = 800;

/** East of the Boulevard's own blocks, and on both sides of it south of the Beltway. */
const inTown = (x: number, z: number): boolean => x >= 440 || inSouth(x, z);

const read = <T>(files: Record<string, () => Promise<T>>): Promise<T[]> => Promise.all(Object.keys(files).sort().map((k) => files[k]()));
const unique = <T extends { id: string | number }>(rows: T[]): T[] => [...new Map(rows.map((r) => [r.id, r])).values()];

const squares = <T>(rows: readonly T[], size: number, at: (row: T) => Pt): [string, T[], Box][] => {
  const out = new Map<string, [string, T[], Box]>();
  for (const row of rows) {
    const [x, z] = at(row);
    const [i, j] = [Math.floor(x / size), Math.floor(z / size)];
    const key = `${i}_${j}`;
    let q = out.get(key);
    if (!q) out.set(key, (q = [key, [], { x0: i * size, x1: (i + 1) * size, z0: j * size, z1: (j + 1) * size }]));
    q[1].push(row);
  }
  return [...out.values()];
};

/** Whether a tile has anything of the airfield on it. */
const onField = (t: Box, data: AirportData): boolean =>
  data.aprons.some((r) => clipRing(r, t).length >= 3) ||
  data.helipads.some(([x, z]) => inBox(t, x, z)) ||
  [...data.taxiways.map((w) => w.pts), ...data.runways.map((r) => [r.a, r.b])].some((pts) => pieces(pts, 40).some((s) => inBox(t, ...midOf(s))));

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has('airport-west')) return [];
  const [[data], chunks, roads, road] = await Promise.all([read(DATA), read(AREAS), read(ROADS), lanes()]);
  const kept = await clearing(registry);
  const areas: Area[] = unique([...chunks.flatMap((c) => c.areas), ...LOST_GROUND.filter((a) => !lostDowntown(a)), ...([...SOUTH_FORECOURTS, ...TOWN_FORECOURTS] as unknown as Forecourt[]).map(forecourtArea), ...ADDED_LOTS.filter((a) => inSouth(...centroid(a.polys[0].o)))]).sort((a, b) => (a.id < b.id ? -1 : 1));
  const ids: string[] = [];
  const add = (to: DistrictRegistry<DistrictBuilder>, id: string, box: Box, near: { loadM: number; keepM: number }, vertices: number, build: (b: DistrictBuilder, origin: Pt) => Generator<string, void, void>): void => {
    const origin: Pt = [(box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2];
    ids.push(id);
    to.add({ id, bounds: { minX: box.x0, maxX: box.x1, minZ: box.z0, maxZ: box.z1 }, origin: { x: origin[0], z: origin[1] }, version: 1, near, estimate: { vertices, geometryMB: Math.max(1, Math.round(vertices / 15000)), canvasMB: 1 }, build: (b) => build(b, origin) });
  };

  for (const t of GROUND_TILES) {
    if (!onField(t, data)) continue;
    add(registry, t.id, t, FIELD_NEAR, 20000, function* (b, origin) {
      // the field's name over its open middle (the terminals and the west side have their own)
      const [x0, x1, z0, z1] = [Math.max(t.x0, 1300), Math.min(t.x1, 4850), Math.max(t.z0, 3450), Math.min(t.z1, 4750)];
      if (x1 > x0 && z1 > z0) b.zone('Harry Reid International Airport', x0 - origin[0], x1 - origin[0], z0 - origin[1], z1 - origin[1]);
      yield* buildField(b, t, data, origin);
    });
  }

  const open = (x: number, z: number, r: number): boolean => !road.blocks(x, z, r) && !road.paved(x, z, r + 0.15);
  add(kept, 'airport-west', WEST_BOX, WEST_NEAR, 90000, (b, origin) => buildSignature(b, data, areas, origin, open));

  // the other sightseeing fleet's pads, on Koval Lane
  const koval: Box = { x0: 420, x1: 632, z0: 2900, z1: 3032 };
  add(kept, 'airport-koval-pads', koval, WEST_NEAR, 45000, function* (b, origin) {
    // (the pads before 5 Star's hangar have its own, silver and black)
    const list = helisOn(data.helipads, koval, 0.62);
    parkHelicopters(b, origin, list.filter((h) => h.x < 530), 1);
    yield 'helicopters';
    parkHelicopters(b, origin, list.filter((h) => h.x >= 530), 3);
    yield 'helicopters';
  });

  const walls = areas.filter((a) => a.id === SIGNATURE_ID || a.id === MAVERICK_ID || (HANGAR_IDS as readonly string[]).includes(a.id)).map((a) => a.polys[0].o as Pt[]);
  const ways = unique(roads.flatMap((c) => c.ways));
  let fence: Seg[] | null = null;
  // (it runs behind the new terminals on the Boulevard, and stops at their walls)
  const round = fieldLine(data.boundary);
  const runs = (): Seg[] => (fence ??= fenceRuns(round, ways, [...walls, ...(FENCED_OUT as unknown as Pt[][])]));
  // (which squares the line passes is known without working the fence out)
  for (const [key, , box] of squares(pieces([...round, round[0]], 40), FENCE_SQUARE, midOf)) {
    add(kept, `airport-fence-${key}`, box, FENCE_NEAR, 20000, (b, origin) => buildFence(b, runs().filter((s) => inBox(box, ...midOf(s))), origin));
  }

  /** Lamps and parked cars on the lots among `list`: half full or more, for people leave their cars here and fly away. */
  const houses = areas.filter((a) => a.k === 'building');
  function* fillLots(b: DistrictBuilder, list: readonly Area[], [ox, oz]: Pt): Generator<string, void, void> {
    const lots = list.filter((a) => a.k === 'parking' && a.cls === 'surface').map((a) => ({ ...a, tags: { ...a.tags, full: '0.52' } }));
    if (!lots.length) return;
    const first = lots.flatMap((a) => a.polys.map((p) => p.o[0]));
    const box: Box = { x0: Math.min(...first.map((p) => p[0])) - 1, x1: Math.max(...first.map((p) => p[0])) + 1, z0: Math.min(...first.map((p) => p[1])) - 1, z1: Math.max(...first.map((p) => p[1])) + 1 };
    const chunks = [{ areas: [...lots, ...houses], trees: [] }];
    const at = { x: ox, z: oz };
    const lamps = lotLampsIn(box, at, chunks, () => true).filter((l) => open(l.x + ox, l.z + oz, 0.6));
    plantLotLamps(b, lamps);
    yield 'lot lamps';
    yield* parkLotCars(b, box, at, chunks, lamps, [], () => true, (x, z) => open(x + ox, z + oz, 0.3));
  }

  const cover = areas.filter((a) => {
    // (a claimed place lays its own ground: the private terminals stand where the map still has a building site)
    if (!isCover(a) || HERO_IDS.has(a.id)) return false;
    const [x, z] = centroid(a.polys[0].o);
    return inTown(x, z) && !ownedByOthers(x, z);
  });
  for (const [key, list, box] of squares(cover, COVER_SQUARE, (a) => centroid(a.polys[0].o))) {
    add(kept, `airport-cover-${key}`, box, COVER_NEAR, 40000, function* (b, origin) {
      yield* buildCover(b, list, origin);
      yield* fillLots(b, list, origin);
    });
  }

  // ---- the terminals, the sheds inside the fence and the town outside it
  const pass = passageOf(ways);
  const built = areas.filter((a) => a.k === 'building' && a.id !== DOUBLED && a.id !== TOWER_ID && a.id !== SIGNATURE_CANOPY_ID && a.id !== SIGNATURE_ID && a.id !== MAVERICK_ID && !(HANGAR_IDS as readonly string[]).includes(a.id) && !HERO_IDS.has(a.id));
  const marks = built.filter((a) => LANDMARKS[a.id]);
  const rings = marks.filter((a) => LANDMARKS[a.id].style !== 'garage').map((a) => a.polys[0].o as Pt[]);
  const airliners = parkedAirliners(data.stands, rings);
  const inField = (a: Area): boolean => inRing(...centroid(a.polys[0].o), data.boundary);
  for (const [id, name, box] of [
    ['airport-t1', 'Terminal 1', { x0: 1550, x1: 2520, z0: 2850, z1: 4000 }],
    ['airport-t3', 'Terminal 3', { x0: 2520, x1: 3700, z0: 2850, z1: 4100 }],
  ] as const) {
    add(kept, id, box, FIELD_NEAR, 120000, function* (b, origin) {
      const f = facades(b);
      const k = blockKit(b, origin);
      for (const a of marks) {
        if (!inBox(box, ...centroid(a.polys[0].o))) continue;
        const mark = LANDMARKS[a.id];
        for (const p of a.polys) buildBlock(k, f, p.o as Pt[], mark.style, mark.height, pass, mark);
        yield 'terminal buildings';
      }
      const zone = id === 'airport-t1' ? { x0: 1850, x1: 2250, z0: 3050, z1: 3550 } : { x0: 2900, x1: 3600, z0: 3000, z1: 3300 };
      b.zone(name, zone.x0 - origin[0], zone.x1 - origin[0], zone.z0 - origin[1], zone.z1 - origin[1]);
      if (inBox(box, ...TOWER)) buildTower(k, f);
      buildBridges(k, data.jetBridges.filter((p) => inBox(box, ...p[0])), rings);
      yield 'jet bridges';
      done(k);
      yield 'terminal meshes';
      const parked = airliners.filter((p) => inBox(box, p.x, p.z));
      yield* parkAirliners(b, parked, origin);
      yield 'airliners';
      yield* buildRamp(b, data.stands.filter((s) => inBox(box, ...s.pts[0])), parked, origin, id);
      if (id === 'airport-t1') flyAirliners(b, data.runways, origin);
    });
  }
  // (what stands inside the fence and is none of those: hangars, cargo sheds, the fire station; the ones along Tropicana and behind the Boulevard are the city's)
  const sheds = built.filter((a) => !LANDMARKS[a.id] && inField(a) && !ownedByOthers(...centroid(a.polys[0].o)) && clearOfRoads(a, pass));
  for (const [key, list, box] of squares(sheds, 800, (a) => centroid(a.polys[0].o))) {
    add(kept, `airport-sheds-${key}`, box, COVER_NEAR, 8000, function* (b, origin) {
      const f = facades(b);
      const k = blockKit(b, origin);
      for (const a of list) {
        for (const p of a.polys) buildBlock(k, f, p.o as Pt[], 'shed', heightOf(a.tags) ?? (a.cls === 'hangar' ? 13 : 8), pass);
        yield 'sheds';
      }
      done(k);
    });
  }
  const town = built.filter((a) => {
    const [x, z] = centroid(a.polys[0].o);
    return !LANDMARKS[a.id] && !isHandHome(a.id) && inTown(x, z) && !ownedByOthers(x, z) && !inField(a) && clearOfRoads(a, pass);
  });
  for (const [key, list, box] of squares(town, TOWN_SQUARE, (a) => centroid(a.polys[0].o))) {
    add(kept, `airport-town-${key}`, box, TOWN_NEAR, 40000, (b, origin) => buildTown(b, list, origin, built, box, road));
  }

  // the palms and shrubs of the beds inside the road loops
  // (a car park the map has inside a loop keeps its stalls clear)
  const full = areas.filter((a) => a.k === 'building' || a.k === 'parking').flatMap((a) => a.polys.map((p) => insideOf(p.o as Pt[])));
  const taken = (x: number, z: number, r: number): boolean => full.some((has) => has(x, z)) || pass(x, z, r);
  for (const [key, list, box] of squares(bedPlants(PAVED, taken), 400, (p) => [p.x, p.z])) {
    add(kept, `airport-beds-${key}`, box, COVER_NEAR, 12000, (b, origin) => buildBeds(b, list, origin));
  }

  for (const [key, list, box] of squares(GANTRIES, 400, (g) => g.at)) {
    add(kept, `airport-signs-${key}`, box, SIGNS_NEAR, 2000, function* (b, origin) {
      buildGantries(b, list, ways, pass, origin);
      yield 'direction signs';
    });
  }

  // the Airport Connector's bores under the runways (`data.portals` are their mouths)
  add(registry, 'airport-tunnel', TUNNEL_BOX, TUNNEL_NEAR, 16000, function* (b, origin) {
    buildTunnel(b, origin);
    yield 'tunnel';
  });
  return ids;
}
