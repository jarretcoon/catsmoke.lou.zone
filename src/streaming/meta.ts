// District meta (streaming PR 4; plan section 5 "What must stay always on", section 0.3e).
//
// Meta is the small data a district has even when it is not built: where it is, its zone names, the shapes the map draws, the stops a ride
// can pick up at, the markers a mission puts down. A hero district's meta is always on (about 0.5 MB for thirty); a generated tile's
// meta is range-loaded (metaStore.ts) because all of it at once is 163 MB of JSON. Everything that is only a place on a map reads meta,
// never a built district, so the phone map, the zone name and the rideshare list work anywhere, loaded or not.
//
// The shapes below are the ones the game already uses (`MapFeature` and `MapMarker` in src/minimap.ts, the builder's zones), written out
// here because a pure streaming module imports nothing but its siblings (plan section 0.2).
//
// Rules for everything under src/streaming/* (plan section 0.2): plain data and pure functions, no Math.random, no clock, no import except
// sibling modules, erasable TypeScript only.

import type { Bounds } from './tiles.ts';
import { checkLanes, checkWalkways } from './paths.ts';
import type { MetaLane, MetaLaneInput, MetaWalkway, MetaWalkwayInput } from './paths.ts';

export type MetaFeatureKind = 'road' | 'building' | 'water' | 'plaza' | 'park';

/** A rectangle on the map (world metres, centred on x, z; w wide in x, d deep in z), as `MapFeature` in src/minimap.ts. */
export interface MetaFeature {
  readonly kind: MetaFeatureKind;
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly color: string;
  readonly label?: string;
}

/** A named rectangle; where several overlap, the smallest wins (as `WorldBuilder.zoneAt`). */
export interface MetaZone {
  readonly name: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** A place a ride, a bus or a mission can start or end. */
export interface MetaStop {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly x: number;
  readonly z: number;
}

/** A dot on the map (as `MapMarker` in src/minimap.ts). */
export interface MetaMarker {
  readonly x: number;
  readonly z: number;
  readonly color: string;
  readonly size?: number;
  readonly shape?: 'dot' | 'square' | 'diamond';
  readonly glyph?: string;
}

/** The meta of one district (a hero district under its name, a tile under its id). */
export interface DistrictMeta {
  readonly id: string;
  readonly bounds: Bounds;
  readonly features: ReadonlyArray<MetaFeature>;
  readonly zones: ReadonlyArray<MetaZone>;
  readonly stops: ReadonlyArray<MetaStop>;
  readonly markers: ReadonlyArray<MetaMarker>;
  /** Where people walk (paths.ts): sidewalks, crossings, bridges, plaza routes. Empty for a district nobody walks in. */
  readonly walkways: ReadonlyArray<MetaWalkway>;
  /** Where cars drive (paths.ts), one way along each lane's points. */
  readonly lanes: ReadonlyArray<MetaLane>;
}

/** What `checkMeta` takes: every list is optional. */
export interface MetaInput {
  id: string;
  bounds: Bounds;
  features?: ReadonlyArray<MetaFeature>;
  zones?: ReadonlyArray<MetaZone>;
  stops?: ReadonlyArray<MetaStop>;
  markers?: ReadonlyArray<MetaMarker>;
  walkways?: ReadonlyArray<MetaWalkwayInput>;
  lanes?: ReadonlyArray<MetaLaneInput>;
}

const KINDS: ReadonlyArray<string> = ['road', 'building', 'water', 'plaza', 'park'];
const SHAPES: ReadonlyArray<string> = ['dot', 'square', 'diamond'];

function fin(where: string, what: string, v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`meta: ${where}: ${what} must be a finite number (${String(v)})`);
  return v;
}
function str(where: string, what: string, v: unknown): string {
  if (typeof v !== 'string' || v === '') throw new Error(`meta: ${where}: ${what} must be a non-empty string (${JSON.stringify(v)})`);
  return v;
}

/**
 * The meta `input` describes, checked and frozen (a copy: the caller keeps nothing that can change it afterwards). Throws on anything
 * that would draw a hole in the map later: a shape with no size, a zone turned inside out, a name that is not text. If `expectId` is
 * given the id has to match it (a tile's meta must be the tile that was asked for).
 */
export function checkMeta(input: MetaInput, expectId?: string): DistrictMeta {
  const id = str('meta', 'id', input?.id);
  if (expectId !== undefined && id !== expectId) throw new Error(`meta: asked for ${expectId} and got ${id}`);
  const bb = input.bounds;
  const bounds: Bounds = Object.freeze({ minX: fin(id, 'minX', bb?.minX), maxX: fin(id, 'maxX', bb?.maxX), minZ: fin(id, 'minZ', bb?.minZ), maxZ: fin(id, 'maxZ', bb?.maxZ) });
  if (!(bounds.maxX > bounds.minX && bounds.maxZ > bounds.minZ)) throw new Error(`meta: ${id}: empty bounds`);
  const features = (input.features ?? []).map((f, i) => {
    const w = `${id} feature ${i}`;
    if (!KINDS.includes(f?.kind)) throw new Error(`meta: ${w}: kind ${JSON.stringify(f?.kind)} is not one of ${KINDS.join(', ')}`);
    const out: MetaFeature = { kind: f.kind, x: fin(w, 'x', f.x), z: fin(w, 'z', f.z), w: fin(w, 'w', f.w), d: fin(w, 'd', f.d), color: str(w, 'color', f.color), ...(f.label === undefined ? {} : { label: str(w, 'label', f.label) }) };
    if (out.w < 0 || out.d < 0) throw new Error(`meta: ${w}: a negative size`);
    return Object.freeze(out);
  });
  const zones = (input.zones ?? []).map((z, i) => {
    const w = `${id} zone ${i}`;
    const out: MetaZone = { name: str(w, 'name', z?.name), minX: fin(w, 'minX', z.minX), maxX: fin(w, 'maxX', z.maxX), minZ: fin(w, 'minZ', z.minZ), maxZ: fin(w, 'maxZ', z.maxZ) };
    if (!(out.maxX > out.minX && out.maxZ > out.minZ)) throw new Error(`meta: ${w}: empty rectangle`);
    return Object.freeze(out);
  });
  const stops = (input.stops ?? []).map((s, i) => {
    const w = `${id} stop ${i}`;
    return Object.freeze({ id: str(w, 'id', s?.id), name: str(w, 'name', s.name), kind: str(w, 'kind', s.kind), x: fin(w, 'x', s.x), z: fin(w, 'z', s.z) } as MetaStop);
  });
  const markers = (input.markers ?? []).map((m, i) => {
    const w = `${id} marker ${i}`;
    if (m?.shape !== undefined && !SHAPES.includes(m.shape)) throw new Error(`meta: ${w}: shape ${JSON.stringify(m.shape)}`);
    const out: MetaMarker = {
      x: fin(w, 'x', m?.x),
      z: fin(w, 'z', m.z),
      color: str(w, 'color', m.color),
      ...(m.size === undefined ? {} : { size: fin(w, 'size', m.size) }),
      ...(m.shape === undefined ? {} : { shape: m.shape }),
      ...(m.glyph === undefined ? {} : { glyph: str(w, 'glyph', m.glyph) }),
    };
    return Object.freeze(out);
  });
  const ids = new Set<string>();
  for (const s of stops) {
    if (ids.has(s.id)) throw new Error(`meta: ${id}: two stops are called ${s.id}`);
    ids.add(s.id);
  }
  const walkways = checkWalkways(id, input.walkways);
  const lanes = checkLanes(id, input.lanes);
  return Object.freeze({ id, bounds, features: Object.freeze(features), zones: Object.freeze(zones), stops: Object.freeze(stops), markers: Object.freeze(markers), walkways, lanes });
}

/** The smallest zone of `meta` that holds world (x, z) (edges inclusive, as the builder), or null. */
export function zoneIn(meta: DistrictMeta, x: number, z: number): MetaZone | null {
  let best: MetaZone | null = null;
  let bestArea = Infinity;
  for (const zn of meta.zones) {
    if (x < zn.minX || x > zn.maxX || z < zn.minZ || z > zn.maxZ) continue;
    const area = (zn.maxX - zn.minX) * (zn.maxZ - zn.minZ);
    if (area < bestArea) {
      best = zn;
      bestArea = area;
    }
  }
  return best;
}

/** How many things a meta holds, for the stats and for the tests that say what was loaded. */
export function metaCount(meta: DistrictMeta): number {
  return meta.features.length + meta.zones.length + meta.stops.length + meta.markers.length + meta.walkways.length + meta.lanes.length;
}
