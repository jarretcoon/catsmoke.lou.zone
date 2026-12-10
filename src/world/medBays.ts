// S2-E, the bay recipe (src/world/medBays.ts): the data model that lets a street front be many different shop fronts instead of one repeated arcade.
//
// Why a bay and not a building: the map draws Town Square's shop rows as a few very long footprints (the longest street front is 291 m in one OSM way; the 20 longest carry 2,610 m, about
// 290 bays of 9 m) while the real rows are dozens of separate, differently dressed fronts (photo town-square-las-vegas/11: in 40 m a stepped Dutch gable, a yellow front with brown carved
// window surrounds and small balconies, a cream front with relief scrolls, blue-grey shutters and a curved wrought-iron balcony, and a corbelled green mansard). So the unit of data is the
// bay: a width, a storey count, a type and a tint. A hand-authored recipe (a hero front) and the generated one (this file's `planBays`) are the same thing, so both draw through the same
// renderer and the same picture page; the generator only picks the bays by rule.
//
// Pure: no canvas, no texture, no clock; the caller passes the random stream.

/** The kinds of bay, each read off a photo in notes look/references/S2 (the pictures and the 3D elements for them are the renderer's, S2-E later steps). */
export type BayType = 'arcade' | 'carved-yellow' | 'relief-cream' | 'stepped-gable' | 'green-mansard' | 'brown-carved' | 'curved-eave' | 'mission-parapet';

export interface BaySpec {
  /** The photo this type is read off (folder/file under look/references/S2) and what it shows. */
  photo: string;
  note: string;
  /** Width range in metres. */
  minW: number;
  maxW: number;
  /** Storey counts this type is seen with. */
  storeys: readonly number[];
}

export const BAY_TYPES: Record<BayType, BaySpec> = {
  arcade: { photo: 'town-square-las-vegas/11-street-facades-arcade.jpg', note: 'ground floor of deep round arches on columns, a plain upper storey with paired windows (the right-hand fronts)', minW: 7, maxW: 11, storeys: [2, 3] },
  'carved-yellow': { photo: 'town-square-las-vegas/11-street-facades-arcade.jpg', note: 'yellow plaster, dark brown carved window surrounds with brackets, small iron balconies, a brown cornice', minW: 7, maxW: 10, storeys: [2, 3] },
  'relief-cream': { photo: 'town-square-las-vegas/11-street-facades-arcade.jpg', note: 'cream front with plaster scroll reliefs, blue-grey shutters, a curved wrought-iron balcony on a corbelled slab, a shaped gable', minW: 8, maxW: 12, storeys: [3] },
  'stepped-gable': { photo: 'town-square-las-vegas/11-street-facades-arcade.jpg', note: 'pale green-white front with a stepped Dutch gable and tall narrow arched windows', minW: 6, maxW: 9, storeys: [2, 3] },
  'green-mansard': { photo: 'town-square-las-vegas/11-street-facades-arcade.jpg', note: 'peach and yellow front with large paired windows under a green copper mansard on scroll corbels', minW: 8, maxW: 12, storeys: [2, 3] },
  'brown-carved': { photo: 'town-square-las-vegas/11-street-facades-arcade.jpg', note: 'dark brown carved front with a row of narrow arched windows and iron balconies', minW: 6, maxW: 9, storeys: [3] },
  'curved-eave': { photo: 'town-square-las-vegas/05-corner-building-bell-towers-day.jpg', note: 'cream stucco front on columns under a deep clay-tile eave, green awnings, a bar or restaurant front', minW: 9, maxW: 14, storeys: [1, 2] },
  'mission-parapet': { photo: 'town-square-las-vegas/05-corner-building-bell-towers-day.jpg', note: 'cream front under a scalloped Mission parapet with a round window and an arched door', minW: 6, maxW: 9, storeys: [1, 2] },
};

export const BAY_ORDER = Object.keys(BAY_TYPES) as BayType[];

export interface Bay {
  type: BayType;
  /** Width along the wall, m. */
  w: number;
  storeys: number;
  /** Colourway 0 to 2 of the type's picture (a vertex tint, so one picture cell serves three looks). */
  tint: 0 | 1 | 2;
}

/** How far a bay may be stretched or squeezed from its type's range to make a row fit its wall exactly. */
export const FIT_SLACK = 0.18;

/** The width range a type may be drawn at once the fit slack is allowed. */
const widthOk = (type: BayType, w: number): boolean => w >= BAY_TYPES[type].minW * (1 - FIT_SLACK) - 1e-9 && w <= BAY_TYPES[type].maxW * (1 + FIT_SLACK) + 1e-9;

/**
 * Cut a wall of `len` metres into bays: a type for each, never the same type twice in a row (when more than one is allowed), storeys that differ from the neighbour by at most one, a tint
 * that differs from the neighbour's, and widths inside the type's range stretched or squeezed by at most FIT_SLACK so the row is exactly as long as the wall. A wall shorter than the
 * narrowest bay is one bay of its own length. Deterministic for a given random stream.
 */
export function planBays(len: number, rnd: () => number, allowed: readonly BayType[] = BAY_ORDER): Bay[] {
  const types = allowed.length ? allowed : BAY_ORDER;
  const pick = <T>(xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))];
  const dress = (type: BayType, w: number, prev: Bay | null): Bay => {
    const spec = BAY_TYPES[type];
    const near = prev ? spec.storeys.filter((s) => Math.abs(s - prev.storeys) <= 1) : spec.storeys;
    const tints = ([0, 1, 2] as const).filter((x) => !prev || x !== prev.tint);
    return { type, w, storeys: pick(near.length ? near : spec.storeys), tint: pick(tints) };
  };
  const next = (prev: Bay | null): BayType => pick(types.length > 1 && prev ? types.filter((x) => x !== prev.type) : types);
  if (len < 6) return [dress(pick(types), len, null)];
  // draw random rows and keep the first whose widths scale to the wall within the slack
  for (let attempt = 0; attempt < 60; attempt++) {
    const row: Bay[] = [];
    let used = 0;
    let prev: Bay | null = null;
    while (used < len - 1e-6 && row.length < 400) {
      const type = next(prev);
      const spec = BAY_TYPES[type];
      const w = spec.minW + rnd() * (spec.maxW - spec.minW);
      prev = dress(type, w, prev);
      row.push(prev);
      used += w;
    }
    const k = len / used;
    const fitted = row.map((b) => ({ ...b, w: b.w * k }));
    if (fitted.every((b) => widthOk(b.type, b.w))) return fitted;
  }
  // no luck: split the wall evenly into the number of bays that suits the types' mean width, and give each the type that can take its width
  const mean = types.reduce((s, x) => s + (BAY_TYPES[x].minW + BAY_TYPES[x].maxW) / 2, 0) / types.length;
  const n = Math.max(1, Math.round(len / mean));
  const w = len / n;
  const fits = types.filter((x) => widthOk(x, w));
  const pool = fits.length ? fits : types;
  const row: Bay[] = [];
  let prev: Bay | null = null;
  for (let i = 0; i < n; i++) {
    const ok = pool.length > 1 && prev ? pool.filter((x) => x !== prev?.type) : pool;
    prev = dress(pick(ok), w, prev);
    row.push(prev);
  }
  return row;
}
