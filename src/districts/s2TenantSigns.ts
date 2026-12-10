// S2-D3: where each shop's sign hangs (the data half is s2Tenants.ts, the lettering s2TenantArt.ts). Each tenant goes on the street-facing wall of the building its map point is in (or the
// nearest one within 14 m), at the point of the wall nearest the shop, above the arcade on a two-storey front and on the parapet of a pad, then slid along the wall (or shrunk, or dropped) so
// no two signs touch. Pure (no DOM, no three.js); deterministic (the tenants in id order, the slide in fixed steps).
import { centroid, inRing } from '../world/buildingGen.ts';
import type { Area } from '../world/buildingGen.ts';
import { PLACE_LOOKS, outerOf, pickEdge } from './s2Places.ts';
import type { PlacedSign, Ring } from './s2Places.ts';
import type { Tenant } from './s2Tenants.ts';
import { tenantArt, tenantStyle, tenantText } from './s2TenantArt.ts';

/** Kinds that have no shop front: car parks, the park, the charging bays, the golf, the cinema (the AMC has its own sign), a hair stylist's suite. */
const NO_SIGN_KINDS = new Set(['parking', 'park', 'charging_station', 'golf_course', 'miniature_golf', 'cinema', 'hairdresser']);
/** The tenants that already have a named sign (s2Places.ts), and Saks Off 5th, permanently closed in 2026. */
const HAS_SIGN = /amc town square|popstroke|tommy bahama|^brio|texas de brazil|whole foods|^ulta|total wine|broken yolk|verizon|sleep number|saks off 5th/i;

/** True for a tenant that gets a fascia sign here. */
export const signable = (t: Tenant): boolean => !NO_SIGN_KINDS.has(t.kind) && !HAS_SIGN.test(t.name);

/** How far from its map point a tenant may find its building, m. */
export const FIND_BUILDING_M = 14;
/** Narrowest and widest a fascia sign is, m (its cell is 4:1). */
export const MIN_W_M = 3.4;
export const MAX_W_M = 7.4;
/** The slide that frees a sign from its neighbour, in steps of 0.5 m, up to this far. */
const SLIDE_M = 7;

/** The width a name wants: a short name is a short sign. */
export function signWidth(t: Tenant): number {
  const chars = tenantText(t.name, tenantStyle(t.name, t.kind)).length;
  return Math.min(MAX_W_M, Math.max(4.4, 1.6 + chars * 0.4));
}

function distToRing(x: number, z: number, ring: Ring): number {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const l2 = dx * dx + dz * dz || 1;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(x - ax - u * dx, z - az - u * dz));
  }
  return best;
}

/** The wall height of a footprint: the look's if a place has one, else the map's `height` or storeys, else two storeys (8 m). */
export function heightOf(a: Area): number {
  const look = PLACE_LOOKS[a.id];
  if (look) return look.height;
  const h = parseFloat(a.tags.height ?? '');
  if (Number.isFinite(h) && h > 2) return h;
  const lv = parseFloat(a.tags['building:levels'] ?? '');
  if (Number.isFinite(lv) && lv >= 1) return lv * 3.8;
  return 8;
}

const clashes = (a: PlacedSign, b: PlacedSign): boolean => {
  if (a.nx * b.nx + a.nz * b.nz < 0.7) return false;
  if (Math.abs(a.y - b.y) > 1.7) return false;
  // along the wall: the unit along it is (nz, -nx)
  const d = (b.x - a.x) * a.nz - (b.z - a.z) * a.nx;
  const across = Math.abs((b.x - a.x) * a.nx + (b.z - a.z) * a.nz);
  return across < 1.5 && Math.abs(d) < (a.w + b.w) / 2 + 0.3;
};

/**
 * A fascia sign for each signable tenant in `tenants`, in world metres. `taken` are the signs already on the walls (the named places and the monuments): nothing is placed on top of them.
 * `streets` are the shopping streets' polylines in world metres (the wall that faces one is chosen).
 */
export function placeTenants(areas: readonly Area[], tenants: readonly Tenant[], taken: readonly PlacedSign[], streets: readonly (readonly [number, number][])[]): PlacedSign[] {
  const solids = areas.filter((a) => (a.k === 'building' || a.k === 'part') && a.cls !== 'gazebo' && a.tags.building !== 'parking' && a.tags.building !== 'garage');
  const rings = solids.map((a) => ({ a, ring: outerOf(a) })).filter((r) => r.ring.length >= 3);
  const out: PlacedSign[] = [];
  for (const t of [...tenants].sort((p, q) => (p.id < q.id ? -1 : 1))) {
    if (!signable(t)) continue;
    // the building: the one the point is in, else the nearest within reach
    let home = rings.find((r) => inRing([t.x, t.z], r.ring));
    if (!home) {
      let best = FIND_BUILDING_M;
      for (const r of rings) {
        const d = distToRing(t.x, t.z, r.ring);
        if (d < best) {
          best = d;
          home = r;
        }
      }
    }
    if (!home) continue;
    const { a, ring } = home;
    const w0 = signWidth(t);
    const blocked = (px: number, pz: number): boolean => rings.some((r) => r.a.id !== a.id && inRing([px, pz], r.ring));
    const pick = pickEdge(ring, t.x, t.z, 'auto', streets, w0 + 1.6, blocked);
    if (!pick) continue;
    const { e } = pick;
    const ux = (e.bx - e.ax) / e.len;
    const uz = (e.bz - e.az) / e.len;
    const H = heightOf(a);
    const slot = (w: number, along: number): PlacedSign => {
      const h = w / 4;
      const y = H >= 8 ? 5.35 : Math.max(3.2, H - h - 0.35);
      return { id: `tenant/${t.id}`, art: tenantArt(t.kind, t.name), x: e.ax + ux * along + e.nx * 0.12, y, z: e.az + uz * along + e.nz * 0.12, nx: e.nx, nz: e.nz, w, h, home: centroid(a.polys[0].o)[0] };
    };
    // the shop's own spot on the wall, kept clear of the corners, then slid to the nearest free place; narrower if it must be, dropped if nothing fits
    let placed: PlacedSign | null = null;
    for (let w = Math.min(w0, e.len - 1.6); w >= MIN_W_M - 1e-9 && !placed; w -= 0.6) {
      const half = w / 2 + 0.8;
      if (e.len < 2 * half) continue;
      const want = Math.max(half, Math.min(e.len - half, pick.t * e.len));
      for (let step = 0; step * 0.5 <= SLIDE_M && !placed; step++) {
        for (const sgn of step === 0 ? [1] : [1, -1]) {
          const along = want + sgn * step * 0.5;
          if (along < half || along > e.len - half) continue;
          const cand = slot(w, along);
          if ([...taken, ...out].some((s) => clashes(cand, s))) continue;
          placed = cand;
          break;
        }
      }
    }
    if (placed) out.push(placed);
  }
  return out;
}
