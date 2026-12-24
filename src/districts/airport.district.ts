// Harry Reid International Airport on the true-size map (MAP-FIRST). First slice: the airfield's ground (runways, taxiways, aprons, helipads and
// their lamps), the fence round it, the parking lots and grass between the roads, the Airport Connector's two shut tunnel mouths, and the west side
// behind the Welcome sign: Signature Aviation, its ramp of business jets, the hangars and Maverick Helicopters. The roads are
// airportRoads.district.ts. Positions are OpenStreetMap's (data/osm/airport.json, data/osm/areas); everything is built only when Lou is near.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { centroid } from '../world/buildingGen.ts';
import type { Area } from '../world/buildingGen.ts';
import type { Chunk } from '../world/roadGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { clearing, lanes } from './laneClear.ts';
import { GROUND_TILES, HANGAR_IDS, MAVERICK_ID, SIGNATURE_ID, clipRing, fenceRuns, inBox, midOf, ownedByOthers, pieces } from './airportPlan.ts';
import type { AirportData, Box, Pt, Seg } from './airportPlan.ts';
import { buildCover, buildFence, buildField, buildPortal, isCover } from './airportField.ts';
import { buildSignature } from './airportSignature.ts';

const DATA = import.meta.glob('../../data/osm/airport.json', { import: 'default' }) as Record<string, () => Promise<AirportData>>;
const AREAS = import.meta.glob('../../data/osm/areas/south/e{+00,+01,+02}_n{-02,-01,+00,+01}.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;
const ROADS = import.meta.glob('../../data/osm/chunks/south/e{+00,+01,+02}_n{-02,-01,+00,+01}.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;

/** The flat airfield shows from a long way off; a fence and a ramp only matter close up. */
const FIELD_NEAR = { loadM: 1600, keepM: 1900 } as const;
const WEST_NEAR = { loadM: 900, keepM: 1200 } as const;
const FENCE_NEAR = { loadM: 700, keepM: 900 } as const;
const COVER_NEAR = { loadM: 1100, keepM: 1400 } as const;
const PORTAL_NEAR = { loadM: 700, keepM: 900 } as const;
const WEST_BOX: Box = { x0: 60, x1: 520, z0: 3100, z1: 4150 };
const FENCE_SQUARE = 600;
const COVER_SQUARE = 800;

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
  const areas: Area[] = unique(chunks.flatMap((c) => c.areas)).sort((a, b) => (a.id < b.id ? -1 : 1));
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

  const walls = areas.filter((a) => a.id === SIGNATURE_ID || a.id === MAVERICK_ID || (HANGAR_IDS as readonly string[]).includes(a.id)).map((a) => a.polys[0].o as Pt[]);
  const ways = unique(roads.flatMap((c) => c.ways));
  let fence: Seg[] | null = null;
  const runs = (): Seg[] => (fence ??= fenceRuns(data.boundary, ways, walls));
  // (which squares the line passes is known without working the fence out)
  for (const [key, , box] of squares(pieces([...data.boundary, data.boundary[0]], 40), FENCE_SQUARE, midOf)) {
    add(kept, `airport-fence-${key}`, box, FENCE_NEAR, 20000, (b, origin) => buildFence(b, runs().filter((s) => inBox(box, ...midOf(s))), origin));
  }

  const cover = areas.filter((a) => {
    if (!isCover(a)) return false;
    const [x, z] = centroid(a.polys[0].o);
    return x >= 440 && !ownedByOthers(x, z);
  });
  for (const [key, list, box] of squares(cover, COVER_SQUARE, (a) => centroid(a.polys[0].o))) {
    add(kept, `airport-cover-${key}`, box, COVER_NEAR, 6000, (b, origin) => buildCover(b, list, origin));
  }

  for (const [key, list, box] of squares(data.portals, 400, (p) => p.at)) {
    add(registry, `airport-portal-${key}`, box, PORTAL_NEAR, 2000, function* (b, origin) {
      for (const p of list) buildPortal(b, p, origin);
      yield 'tunnel mouth';
    });
  }
  return ids;
}
