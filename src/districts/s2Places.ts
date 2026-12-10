// S2-B as data: the named places of Town Square (which OpenStreetMap footprint each stands in, which wall its sign hangs on, and the look of its building), the three footprints
// OpenStreetMap does not have, and the choosers that put a sign on a wall. Pure (no DOM, no three.js), so checks/unit/s2.test.mjs and the lab read it too.
//
// Every assignment below is in the S2-B risk table (notes mandalay-12-08/S2B-RISK-TABLE-12-09.md): the place's OSM node (Overpass 12-10) or Google Maps point lies inside the footprint named
// here, the footprint's size matches the building in the 2025 aerial, and where it does not (the Element hotel, the PopStroke clubhouse) the footprint is traced and says so.
import { centroid, hash32, inRing } from '../world/buildingGen.ts';
import type { Area, FacadeKind, Look } from '../world/buildingGen.ts';

export type Ring = [number, number][];

/** The look name every modern place gets: the style's `dress` skips the Mediterranean kit on it. */
export const MODERN_PREFIX = 's2-modern';
/** Lower bands on the plain modern boxes, by footprint id: the AMC's tan podium (photos S2/amc-town-square-18/08 and 09: tan below, blue-grey louvre cladding above). Estimates of colour and height. */
export const MODERN_BANDS: Record<string, { color: number; height: number }> = {
  'way/172739681': { color: 0xd2c19c, height: 4.8 },
};

/** A footprint OpenStreetMap does not have, outlined from the 12 Sep 2025 aerial (plus or minus 4 m) or taken from a different OSM area (said in `source`). */
export interface TracedArea {
  area: Area;
  source: string;
}

const traced = (id: string, name: string, tags: Record<string, string>, o: Ring): Area => ({ id, k: 'building', cls: tags.building ?? 'yes', tags: { name, ...tags }, polys: [{ o, h: [] }] });

/**
 * The Element hotel (6575 S Las Vegas Blvd, opened 2025) is in no OSM footprint: the 2025 aerial shows an L-shaped flat-roofed building with a pool court on its east side, x -538 to -483,
 * z 5031 to 5080. The PopStroke clubhouse is the outline of OSM way 1316169081 (leisure=miniature_golf, 23 by 61 m along the west edge of the venue: the roofed strip of the aerial).
 */
export const TRACED_AREAS: TracedArea[] = [
  {
    area: traced('traced/element', 'Element by Marriott Las Vegas Airport', { building: 'hotel', tourism: 'hotel', 'building:levels': '5' }, [[-538, 5031], [-519, 5031], [-519, 5066], [-483, 5066], [-483, 5080], [-538, 5080]]),
    source: 'Esri World Imagery 2025-09-12 (outline measured, plus or minus 4 m); Google Maps point -517, 5077; storeys: the photos show about 5, the manifest says 4',
  },
];

/** The ground of the PopStroke course, east of the clubhouse strip: about 58 by 48 m in the aerial (plus or minus 5 m). A flat green, nothing to play on. */
export const POPSTROKE_COURSE: Ring = [[-407, 5390], [-349, 5390], [-349, 5438], [-407, 5438]];

/** How a named place's building looks. `modern` places are plain boxes in the photos (no Spanish arcade, tile or tower). */
export interface PlaceLook {
  modern: boolean;
  facade: FacadeKind;
  wall: number;
  roof: number;
  height: number;
  lit: number;
  /** A smooth painted wall, no window picture (the big boxes: cinema, supermarket, wine store, the closed Saks). */
  plain?: boolean;
}

/** The little buildings that stand free in the plaza (the restroom, the kiosk): their tile roof runs all round, every wall shows. */
export const TILE_ALL_ROUND: ReadonlySet<string> = new Set(['way/1254246716', 'way/1254246719']);

/** Per OSM footprint (or traced id). Colours and heights from the reference photos in notes look/references/S2 (estimates, said so in the PR). */
export const PLACE_LOOKS: Record<string, PlaceLook> = {
  // AMC Town Square 18: a big cinema box, dark grey louvre and mesh wall (the photo in notes look/references/S2/amc-town-square-18; its colour-block glass corners are not built)
  'way/172739681': { modern: true, facade: 'panel', wall: 0xaeb3b9, roof: 0xc6c0ac, height: 13, lit: 0.1, plain: true },
  // Whole Foods: light warm-grey concrete panels (the photo in notes look/references/S2/whole-foods-market), a taller curved entrance, dark teal glazing
  'way/206891037': { modern: true, facade: 'panel', wall: 0xc6c1bd, roof: 0xc2bca8, height: 11, lit: 0.15, plain: true },
  // Saks Off 5th, permanently closed in 2026: smooth cream wall, black coping, dark front, nothing lit
  'way/172739683': { modern: true, facade: 'panel', wall: 0xefebe0, roof: 0xd0c9b5, height: 9, lit: 0, plain: true },
  // Element: pale panel piers and a grey recess band of teal windows on each of its 5 storeys (S2-D4 `addPanelHotel`; the wall itself is the pale panel colour, no window picture)
  'traced/element': { modern: true, facade: 'panel', wall: 0xd9d9d5, roof: 0x8c8c8e, height: 17.6, lit: 0.35, plain: true },
  // PopStroke clubhouse: white-grey stucco entrance block, dark wood-slat wings
  'traced/popstroke': { modern: true, facade: 'panel', wall: 0xe4e4e1, roof: 0x9a9a98, height: 8, lit: 0.3 },
  // Tommy Bahama's: stacked-stone front, rust brown, dark flat canopy
  'way/206891029': { modern: true, facade: 'shop', wall: 0x8a5b45, roof: 0x4a4a4c, height: 5.2, lit: 0.6 },
  // Broken Yolk: dark brown vertical boards, white fascia
  'way/1126369523': { modern: true, facade: 'panel', wall: 0x7b5a40, roof: 0xc6c0ac, height: 6, lit: 0.6, plain: true },
  // Total Wine: sand stucco box
  'way/603129565': { modern: true, facade: 'panel', wall: 0xd2b891, roof: 0xc9bd9c, height: 8, lit: 0.4, plain: true },
  // Sleep Number and Verizon: small modern retail pads on the east lot (building=hotel in OSM for the first: a shop, so a flat-roofed box with shop glass)
  'way/1390842060': { modern: true, facade: 'shop', wall: 0xd8d2c4, roof: 0xc6c0ac, height: 5.2, lit: 0.6 },
  'way/1126369524': { modern: true, facade: 'shop', wall: 0xd9d3c6, roof: 0xc6c0ac, height: 5.2, lit: 0.6 },
  // the two little buildings by the splash pad, the restroom and the kiosk (photo S2/town-square-park/09: a cream kiosk under a brown-tile hip roof): warm cream stucco, tile all round
  'way/1254246716': { modern: false, facade: 'med', wall: 0xeedcb4, roof: 0xc9b992, height: 4.6, lit: 0.3 },
  'way/1254246719': { modern: false, facade: 'med', wall: 0xe9d9b0, roof: 0xc9b992, height: 4.2, lit: 0.3 },
  // the Spanish-style places keep the arcade kit, in the colours of their photos
  'way/206891043': { modern: false, facade: 'med', wall: 0xe3b27e, roof: 0xb5532e, height: 7, lit: 0.5 }, // Brio: warm peach, red barrel tile
  'way/206891033': { modern: false, facade: 'med', wall: 0xd9a45f, roof: 0xb5532e, height: 7, lit: 0.5 }, // Raiders Preview Center: ochre-orange arcade
  'way/206891067': { modern: false, facade: 'med', wall: 0xc9a06b, roof: 0xa8613a, height: 10.4, lit: 0.45 }, // Texas de Brazil: tan, two storeys
};

/** Sleep Number is `building=hotel` in OSM (a shop mapped as a hotel): the generic chooser would make it a motel. Any hotel-tagged shop is a retail pad here. */
export const isHotelShop = (a: Area): boolean => a.tags.building === 'hotel' && a.tags.shop !== undefined;

export type Face = 'auto' | 'E' | 'W' | 'N' | 'S';

export interface S2Place {
  id: string;
  name: string;
  /** The footprint the sign hangs on (an OSM way id, or a traced id). */
  way: string;
  /** World metres: the place's own OSM node or Google Maps point, else the middle of its frontage. */
  x: number;
  z: number;
  face: Face;
  art: string;
  /** Sign width and height, metres, and the height of its bottom edge. */
  w: number;
  h: number;
  y: number;
  /** An entrance of dark glass under a flat canopy at the sign's wall position (width m, height m, glass colour), clamped to the wall. */
  door?: { w: number; h: number; color: number; /** false: a window, no canopy */ canopy?: boolean; /** bottom of the glass above the ground, m (0.15 for an entrance) */ sill?: number };
  src: string;
}

/**
 * The signs. Not here, on purpose: Saks Off 5th (closed), Wiseguys and Stoney's (no real sign photo found yet), and every other tenant of the arcades (S2-C and the interiors PR). The
 * size of each is a measured estimate from the reference photos (a wall sign 4 to 9 m wide, 1 to 1.8 m tall).
 */
export const PLACES: S2Place[] = [
  { id: 'amc', name: 'AMC Town Square 18', way: 'way/172739681', x: -533, z: 5185, face: 'E', art: 'amc', w: 13.2, h: 3.3, y: 7.9, door: { w: 16, h: 4.6, color: 0x2e3a44 }, src: 'OSM way 746814434 (cinema) inside the footprint' },
  { id: 'element', name: 'Element by Marriott Las Vegas Airport', way: 'traced/element', x: -510, z: 5079, face: 'S', art: 'element', w: 4.8, h: 1.2, y: 16.2, door: { w: 8, h: 3.6, color: 0x2e3a44 }, src: 'Google Maps point 6575' },
  { id: 'popstroke', name: 'PopStroke', way: 'traced/popstroke', x: -420, z: 5390, face: 'N', art: 'popstroke', w: 6.4, h: 1.6, y: 5.6, src: 'OSM way 1316169081; Google Maps point 6617' },
  { id: 'tommy', name: "Tommy Bahama's", way: 'way/206891029', x: -384, z: 5149, face: 'auto', art: 'tommy', w: 7.6, h: 1.9, y: 4.25, src: 'OSM way 206891029' },
  { id: 'raiders', name: 'Raiders Preview Center', way: 'way/206891033', x: -329, z: 5182, face: 'auto', art: 'raiders', w: 4.8, h: 1.2, y: 4.7, src: 'OSM way 206891033' },
  { id: 'brio', name: 'Brio Tuscan Grille', way: 'way/206891043', x: -295, z: 5190, face: 'auto', art: 'brio', w: 4.4, h: 1.1, y: 4.7, src: 'OSM way 206891043' },
  { id: 'texas', name: 'Texas de Brazil', way: 'way/206891067', x: -241, z: 4968, face: 'S', art: 'texas', w: 6, h: 1.5, y: 6.6, src: 'OSM way 206891067' },
  { id: 'wholefoods', name: 'Whole Foods Market', way: 'way/206891037', x: -141, z: 5247, face: 'E', art: 'wholefoods', w: 12.8, h: 3.2, y: 6.8, door: { w: 22, h: 4.4, color: 0x1f6f60 }, src: 'OSM node 3613120094; Google Maps point 6689' },
  { id: 'ulta', name: 'Ulta Beauty', way: 'way/206891037', x: -156, z: 5218, face: 'E', art: 'ulta', w: 6, h: 1.5, y: 4.4, src: 'OSM node 4843185121 (6689)' },
  { id: 'totalwine', name: 'Total Wine & More', way: 'way/603129565', x: -45, z: 5546, face: 'E', art: 'totalwine', w: 10, h: 2.5, y: 5.2, door: { w: 12, h: 3.8, color: 0x2b3a46 }, src: 'OSM way 603129565 (6885)' },
  { id: 'brokenyolk', name: 'Broken Yolk Cafe', way: 'way/1126369523', x: -30, z: 5420, face: 'E', art: 'brokenyolk', w: 6.4, h: 1.6, y: 4.0, door: { w: 5, h: 2.4, color: 0x5d7684, canopy: false, sill: 0.8 }, src: 'OSM way 1126369523 (6805)' },
  { id: 'verizon', name: 'Verizon', way: 'way/1126369524', x: -103, z: 5348, face: 'auto', art: 'verizon', w: 4.4, h: 1.1, y: 3.5, src: 'OSM way 1126369524' },
  { id: 'sleepnumber', name: 'Sleep Number', way: 'way/1390842060', x: -85, z: 5344, face: 'auto', art: 'sleepnumber', w: 4.4, h: 1.1, y: 3.4, src: 'OSM way 1390842060' },
];

// ---------------------------------------------------------------- putting a sign on a wall

export interface PlacedSign {
  id: string;
  art: string;
  /** Centre (world metres), the bottom edge height, and the outward unit normal. */
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  w: number;
  h: number;
  /**
   * World x of the centroid of the building the sign hangs on: a building is drawn by the district its centroid is in, so its signs are planted by that district too (a sign planted by
   * another one would hang in the air while the building's district is not loaded). Unset: the sign's own x.
   */
  home?: number;
  /** The entrance: centre on the wall plane (world metres), width, height, glass colour. */
  door?: { x: number; z: number; w: number; h: number; color: number; canopy: boolean; sill: number };
}

const FACE: Record<Exclude<Face, 'auto'>, [number, number]> = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };

const signedArea = (r: Ring): number => {
  let s = 0;
  for (let i = 0; i < r.length; i++) {
    const [x1, z1] = r[i];
    const [x2, z2] = r[(i + 1) % r.length];
    s += x1 * z2 - x2 * z1;
  }
  return s / 2;
};

/** The longest outline of an area (its outer ring). */
export const outerOf = (a: Area): Ring => {
  let best: Ring = [];
  let area = -1;
  for (const p of a.polys) {
    const s = Math.abs(signedArea(p.o as Ring));
    if (s > area) {
      area = s;
      best = p.o as Ring;
    }
  }
  return best;
};

/** Distance from a point to a segment, and where along it (0..1) the nearest point is. */
function toSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): { d: number; t: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return { d: Math.hypot(px - ax - t * dx, pz - az - t * dz), t };
}

function nearestStreet(px: number, pz: number, streets: readonly (readonly [number, number][])[]): { d: number; x: number; z: number } {
  let best = { d: Infinity, x: px, z: pz };
  for (const pts of streets) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const s = toSegment(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (s.d < best.d) best = { d: s.d, x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * s.t, z: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * s.t };
    }
  }
  return best;
}

interface Edge {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  len: number;
  nx: number;
  nz: number;
}

function edgesOf(ring: Ring): Edge[] {
  const out: Edge[] = [];
  const sgn = signedArea(ring) >= 0 ? 1 : -1;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 3) continue;
    // for a ring of positive signed area the outward side of the direction (dx, dz) is (dz, -dx)
    out.push({ ax, az, bx, bz, len, nx: ((bz - az) / len) * sgn, nz: (-(bx - ax) / len) * sgn });
  }
  return out;
}

/**
 * The wall a place's sign hangs on: by `face` when one is given; otherwise the nearest wall that is long enough for the sign (`need` metres) and faces a street, so a sign never lands on
 * a back wall or a 3 m jog of the outline. A wall is "facing a street" when the nearest street point lies on its outward side within 90 m.
 */
export function pickEdge(ring: Ring, x: number, z: number, face: Face, streets: readonly (readonly [number, number][])[], need = 0, blocked?: (x: number, z: number) => boolean): { e: Edge; t: number } | null {
  const all = edgesOf(ring);
  if (!all.length) return null;
  // a wall with another building 2 m in front of it (a shared wall, a 2 m alley) is no place for a sign
  const open = blocked ? all.filter((e) => { const s = toSegment(x, z, e.ax, e.az, e.bx, e.bz); const px = e.ax + (e.bx - e.ax) * s.t; const pz = e.az + (e.bz - e.az) * s.t; return !blocked(px + e.nx * 2, pz + e.nz * 2); }) : all;
  const usable = open.length ? open : all;
  const long = usable.filter((e) => e.len >= need);
  const edges = long.length ? long : usable;
  const dist = (e: Edge): { d: number; t: number } => toSegment(x, z, e.ax, e.az, e.bx, e.bz);
  if (face !== 'auto') {
    const f = FACE[face];
    let best: { e: Edge; d: number; t: number } | null = null;
    for (const e of edges) {
      if (e.nx * f[0] + e.nz * f[1] < 0.7) continue;
      const s = dist(e);
      if (!best || s.d < best.d) best = { e, d: s.d, t: s.t };
    }
    if (best) return { e: best.e, t: best.t };
  }
  let best: { e: Edge; score: number; t: number } | null = null;
  for (const e of edges) {
    const mx = (e.ax + e.bx) / 2;
    const mz = (e.az + e.bz) / 2;
    const st = nearestStreet(mx, mz, streets);
    const faces = Number.isFinite(st.d) && st.d < 90 && (st.x - mx) * e.nx + (st.z - mz) * e.nz > 0;
    const s = dist(e);
    const score = s.d + (faces ? 0 : 40);
    if (!best || score < best.score) best = { e, score, t: s.t };
  }
  return best ? { e: best.e, t: best.t } : null;
}

/** A sign for each place whose footprint is in `areas`, on its wall, in world metres. Deterministic; a wall shorter than the sign shrinks it. */
export function placeSigns(areas: readonly Area[], places: readonly S2Place[], streets: readonly (readonly [number, number][])[]): PlacedSign[] {
  const byId = new Map(areas.map((a) => [a.id, a]));
  const out: PlacedSign[] = [];
  const solids = areas.filter((a) => a.k === 'building' || a.k === 'part').map((a) => ({ id: a.id, polys: a.polys.map((q) => q.o as Ring) }));
  for (const p of places) {
    const a = byId.get(p.way);
    if (!a) continue;
    const blocked = (px: number, pz: number): boolean => solids.some((o) => o.id !== p.way && o.polys.some((r) => inRing([px, pz], r)));
    const pick = pickEdge(outerOf(a), p.x, p.z, p.face, streets, p.w + 1.6, blocked);
    if (!pick) continue;
    const { e } = pick;
    const k = Math.min(1, Math.max(2, e.len - 1.6) / p.w);
    const w = p.w * k;
    const h = p.h * k;
    const half = w / 2 + 0.8;
    // where along the wall: the point nearest the place, kept clear of the corners
    const along = Math.max(half, Math.min(e.len - half, pick.t * e.len));
    const ux = (e.bx - e.ax) / e.len;
    const uz = (e.bz - e.az) / e.len;
    let door: PlacedSign['door'];
    if (p.door) {
      const dw = Math.min(p.door.w, e.len - 1.6);
      if (dw >= 3) {
        const da = Math.max(dw / 2 + 0.8, Math.min(e.len - dw / 2 - 0.8, pick.t * e.len));
        door = { x: e.ax + ux * da, z: e.az + uz * da, w: dw, h: p.door.h, color: p.door.color, canopy: p.door.canopy !== false, sill: p.door.sill ?? 0.15 };
      }
    }
    out.push({ id: p.id, art: p.art, x: e.ax + ux * along + e.nx * 0.12, y: p.y, z: e.az + uz * along + e.nz * 0.12, nx: e.nx, nz: e.nz, w, h, home: centroid(a.polys[0].o)[0], door });
  }
  return out;
}

/** Points on the line out from each sign (3, 6 and 9 m from the wall, world metres): street trees keep clear of them so no sign is hidden behind a trunk. */
export const signFronts = (signs: readonly PlacedSign[]): { x: number; z: number }[] => signs.flatMap((s) => [3, 6, 9].map((d) => ({ x: s.x + s.nx * d, z: s.z + s.nz * d })));

/** The areas S2 draws: the OSM ones plus the traced ones. */
export const withTraced = (areas: readonly Area[]): Area[] => [...areas, ...TRACED_AREAS.map((t) => t.area), tracedPopStroke(), tracedCourse()];

/** The PopStroke clubhouse as an area (the outline of OSM way 1316169081, converted to world metres once, here). */
export const POPSTROKE_CLUBHOUSE: Ring = [[-428, 5387], [-428, 5395], [-431, 5395], [-431, 5399], [-428, 5399], [-428, 5419], [-430, 5419], [-430, 5443], [-422, 5443], [-422, 5448], [-412, 5448], [-412, 5426], [-418, 5426], [-418, 5421], [-416, 5421], [-416, 5411], [-419, 5411], [-419, 5407], [-408, 5407], [-408, 5402], [-414, 5402], [-414, 5387]];
function tracedPopStroke(): Area {
  return traced('traced/popstroke', 'PopStroke', { building: 'yes', leisure: 'miniature_golf', 'addr:housenumber': '6617' }, POPSTROKE_CLUBHOUSE);
}

/** The PopStroke course: a dark green patch of ground (the same colour as S1's golf_course), nothing to play on. */
function tracedCourse(): Area {
  return { id: 'traced/popstroke-course', k: 'golf', cls: 'golf_course', tags: { golf: 'golf_course', name: 'PopStroke course (estimate)' }, polys: [{ o: POPSTROKE_COURSE, h: [] }] };
}

/** A seeded place: a stable number per place for the sign painter's small variations (none today; the hash keeps the door open without a Math.random). */
export const placeSeed = (p: S2Place): number => hash32(p.id);

/** The look the style gives a named place (or null): used by `townSquareStyle.look`. */
export function placeLook(a: Area, base: Look): { look: Look; modern: boolean } | null {
  const pl = PLACE_LOOKS[a.id];
  if (!pl) return null;
  return { look: { ...base, name: `${pl.modern ? MODERN_PREFIX : 's2-spanish'}-${a.id}`, facade: pl.facade, wall: pl.wall, roof: pl.roof, height: pl.height, heightFrom: 'estimate', lit: pl.lit, gear: 2, plain: pl.plain ?? false, gable: false }, modern: pl.modern };
}
