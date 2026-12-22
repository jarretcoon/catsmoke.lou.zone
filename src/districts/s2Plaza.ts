// S2-D6: the lawn plaza of Town Square Park, as a plan (pure data: no THREE, no canvas), so the node tests can hold it to the map. The geometry is s2PlazaBuild.ts.
//
// What the map gives: the park outline, the lawn, the gazebo footprint, the splash pad ("playground") and two water polygons (OpenStreetMap way/206891151 and neighbours). What this adds by rule, from the photos
// (references S2/town-square-park: 09 the splash pad, 10 the lawn plaza at dusk, 11 the gazebo at night): the gazebo's columns, roof and string lights; round tables with terracotta umbrellas and white chairs
// on the paving east of the lawn; benches on the lawn's edge; the low white balustrade along its north side; the iron fence round the splash pad. Positions are estimates: the map has none of them.

export interface PlazaArea {
  id: string;
  k: string;
  cls: string;
  tags: Record<string, string>;
  polys: { o: readonly (readonly [number, number])[] }[];
}

export interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface PlazaPlan {
  park: Box;
  lawn: Box;
  gazebo: { x: number; z: number; r: number };
  pad: Box;
  /** Benches: centre and the direction the sitter faces (unit vector). */
  benches: { x: number; z: number; fx: number; fz: number }[];
  /** Round tables with an umbrella, four chairs each. `tone` picks the umbrella colour. */
  sets: { x: number; z: number; tone: number }[];
  /** The low white balustrade along the north edge of the lawn. */
  balustrade: { x0: number; x1: number; z: number };
  /** Planter pots round the gazebo steps. */
  pots: { x: number; z: number }[];
  /** Pad nozzles. */
  nozzles: { x: number; z: number }[];
  /** White-globe lamp posts at the corners of the splash pad's fence (photo S2/town-square-park/09). */
  lamps: { x: number; z: number }[];
}

const bboxOf = (a: PlazaArea): Box => {
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const p of a.polys) {
    for (const [x, z] of p.o) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
  }
  return { x0, x1, z0, z1 };
};

const inside = (b: Box, o: Box): boolean => b.x0 >= o.x0 - 0.5 && b.x1 <= o.x1 + 0.5 && b.z0 >= o.z0 - 0.5 && b.z1 <= o.z1 + 0.5;
export const boxesTouch = (a: Box, b: Box, gap = 0): boolean => a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.z0 < b.z1 + gap && a.z1 > b.z0 - gap;

/** How far (x, z) is from a building's outline; 0 inside it. */
function near(ring: readonly (readonly [number, number])[], x: number, z: number): number {
  let best = Infinity;
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return hit ? 0 : best;
}

/** The plan of Town Square Park from the map's areas, or null where the areas do not hold it (the other district). Deterministic. */
export function plazaPlan(areas: readonly PlazaArea[]): PlazaPlan | null {
  const park = areas.find((a) => a.tags.leisure === 'park' && a.tags.name === 'Town Square Park');
  const gz = areas.find((a) => a.k === 'building' && a.cls === 'gazebo');
  const pg = areas.find((a) => a.tags.leisure === 'playground');
  if (!park || !gz || !pg) return null;
  const pb = bboxOf(park);
  const g = bboxOf(gz);
  const pad = bboxOf(pg);
  const lawns = areas.filter((a) => a.k === 'grass' && a.cls === 'grass' && inside(bboxOf(a), pb)).map(bboxOf);
  if (!lawns.length) return null;
  const lawn = lawns.reduce((p, q) => ({ x0: Math.min(p.x0, q.x0), x1: Math.max(p.x1, q.x1), z0: Math.min(p.z0, q.z0), z1: Math.max(p.z1, q.z1) }));
  const water = areas.filter((a) => a.k === 'water' && inside(bboxOf(a), pb)).map(bboxOf);
  const houses = areas.filter((o) => o.k === 'building' && o !== gz && boxesTouch(bboxOf(o), pb, 0)).map((o) => o.polys[0].o); // (the pavilion on its east side)
  const gaz = { x: (g.x0 + g.x1) / 2, z: (g.z0 + g.z1) / 2, r: Math.max(g.x1 - g.x0, g.z1 - g.z0) / 2 };
  const keepClear = (x: number, z: number, r: number): boolean => {
    const c: Box = { x0: x - r, x1: x + r, z0: z - r, z1: z + r };
    if (boxesTouch(c, pad, 0.5)) return false;
    if (water.some((w) => boxesTouch(c, w, 0.5))) return false;
    if (houses.some((ring) => near(ring, x, z) < r - 0.1)) return false;
    if (Math.hypot(x - gaz.x, z - gaz.z) < gaz.r + r + 0.5) return false;
    return x - r >= pb.x0 && x + r <= pb.x1 && z - r >= pb.z0 && z + r <= pb.z1;
  };

  const benches: PlazaPlan['benches'] = [];
  const lw = lawn.x1 - lawn.x0;
  const ld = lawn.z1 - lawn.z0;
  // west edge, facing east onto the lawn; south edge, facing north
  for (const t of [0.35, 0.7]) benches.push({ x: lawn.x0 - 1.3, z: lawn.z0 + ld * t, fx: 1, fz: 0 });
  for (const t of [0.3, 0.7]) benches.push({ x: lawn.x0 + lw * t, z: lawn.z1 + 1.3, fx: 0, fz: -1 });
  const benchesOk = benches.filter((b) => keepClear(b.x, b.z, 0.9));

  // tables on the paving east of the lawn and north of the pad: two rows, staggered
  const sets: PlazaPlan['sets'] = [];
  const gapZ0 = Math.max(lawn.z0 + ld * 0.55, ...water.map((w) => w.z1 + 3));
  const gapZ1 = pad.z0 - 3.5;
  const rows = gapZ1 - gapZ0 >= 4 ? [gapZ0 + 1.5, gapZ1 - 1.5] : [(gapZ0 + gapZ1) / 2];
  let n = 0;
  rows.forEach((z, r) => {
    for (let x = lawn.x1 + 3.5 + (r % 2) * 1.7; x < pb.x1 - 2.5; x += 3.4) {
      if (keepClear(x, z, 1.5)) sets.push({ x, z, tone: n++ % 3 });
    }
  });

  const pots: PlazaPlan['pots'] = [];
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    pots.push({ x: gaz.x + Math.cos(a) * (gaz.r + 1.5), z: gaz.z + Math.sin(a) * (gaz.r + 1.5) });
  }
  const nozzles: PlazaPlan['nozzles'] = [];
  const pw = pad.x1 - pad.x0;
  const pd = pad.z1 - pad.z0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) nozzles.push({ x: pad.x0 + pw * (0.22 + 0.19 * i) + (j % 2) * 0.9, z: pad.z0 + pd * (0.28 + 0.17 * j) });

  // white-globe lamps: one beyond each corner of the pad's fence
  const lamps: PlazaPlan['lamps'] = [];
  for (const [cx, cz, sx, sz] of [[pad.x0, pad.z0, -1, -1], [pad.x1, pad.z0, 1, -1], [pad.x0, pad.z1, -1, 1], [pad.x1, pad.z1, 1, 1]] as const) lamps.push({ x: cx + sx * 1.6, z: cz + sz * 1.6 });
  const lampsOk = lamps.filter((p) => keepClear(p.x, p.z, 0.3));

  return {
    park: pb,
    lawn,
    gazebo: gaz,
    pad,
    benches: benchesOk,
    sets,
    balustrade: { x0: gaz.x + gaz.r + 2, x1: Math.min(lawn.x1, ...water.filter((w) => w.z0 < lawn.z0 + 1 && w.z1 > lawn.z0 - 1.5).map((w) => w.x0 - 1)), z: lawn.z0 - 0.5 },
    pots,
    nozzles,
    lamps: lampsOk,
  };
}
