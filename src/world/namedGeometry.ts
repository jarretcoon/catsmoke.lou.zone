// The geometry of the rank B named places (namedPlaces.ts): wall signs and pole signs as `Sign` data, steel poles and a gable and steeple as Parts.
// Pure, like the rest of buildingGen: the same ring gives the same bytes. Metres, district-local; x east, z south, y up.
//
// Which wall is the front: the edge of the footprint that faces the Boulevard most (longest, and turned toward the street's centre line). All three places in
// S1 face it; a place that does not (an airport terminal facing its ramp) names its front when it is added.
import { addBox, centroid, lin, part } from './buildingGen.ts';
import type { Box, Look, Parts, Ring } from './buildingGen.ts';
import type { HallmarkId, Sign } from './namedPlaces.ts';

export interface HallmarkOut {
  signs: Sign[];
  colliders: { box: Box; top: number }[];
}

interface Edge {
  /** Midpoint. */
  mx: number;
  mz: number;
  /** Outward unit normal. */
  nx: number;
  nz: number;
  /** Unit direction along the wall and its length. */
  ux: number;
  uz: number;
  len: number;
}

/** The wall that faces the street's centre line (x = `streetX`) the most: longest edge, weighted by how squarely it faces. Outer rings run positive, so (dz, -dx) points out. */
export function streetEdge(o: Ring, streetX: number): Edge {
  const [cx] = centroid(o);
  const toward = Math.sign(streetX - cx) || 1;
  let best: Edge | null = null;
  let bestScore = -1;
  for (let i = 0; i < o.length; i++) {
    const a = o[i];
    const b = o[(i + 1) % o.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 1) continue;
    const nx = dz / len;
    const nz = -dx / len;
    const score = len * Math.max(0, nx * toward);
    if (score > bestScore) {
      bestScore = score;
      best = { mx: (a[0] + b[0]) / 2, mz: (a[1] + b[1]) / 2, nx, nz, ux: dx / len, uz: dz / len, len };
    }
  }
  if (!best) throw new Error('namedGeometry: a building with no edge');
  return best;
}

type V3 = [number, number, number];

/** One flat triangle into `p`, its normal turned away from `inside` (so a roof or a spire is solid whichever way the corners were listed). */
function tri(p: ReturnType<typeof part>, a: V3, b: V3, c: V3, col: [number, number, number], inside: V3): void {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l;
  ny /= l;
  nz /= l;
  const cx = (a[0] + b[0] + c[0]) / 3 - inside[0];
  const cy = (a[1] + b[1] + c[1]) / 3 - inside[1];
  const cz = (a[2] + b[2] + c[2]) / 3 - inside[2];
  const flip = nx * cx + ny * cy + nz * cz < 0;
  const base = p.pos.length / 3;
  const order = flip ? [a, c, b] : [a, b, c];
  for (const v of order) {
    p.pos.push(v[0], v[1], v[2]);
    p.nrm.push(flip ? -nx : nx, flip ? -ny : ny, flip ? -nz : nz);
    p.uv.push(0, 0);
    p.col.push(col[0], col[1], col[2]);
  }
  p.idx.push(base, base + 1, base + 2);
}

/** A gable roof over an oriented rectangle: ridge along `u` (the long way), steep slopes, a small overhang. */
function addGable(p: ReturnType<typeof part>, cx: number, cz: number, ux: number, uz: number, len: number, depth: number, eaveY: number, rise: number, over: number, col: [number, number, number], endCol: [number, number, number] = col): void {
  const vx = -uz;
  const vz = ux;
  const L = len / 2 + over;
  const D = depth / 2 + over;
  const at = (su: number, sv: number, y: number): V3 => [cx + ux * su + vx * sv, y, cz + uz * su + vz * sv];
  const inside: V3 = [cx, eaveY + rise * 0.3, cz];
  const rN = at(-L, 0, eaveY + rise);
  const rP = at(L, 0, eaveY + rise);
  const e = (su: number, sv: number) => at(su, sv, eaveY);
  // the two slopes
  tri(p, e(-L, D), e(L, D), rP, col, inside);
  tri(p, e(-L, D), rP, rN, col, inside);
  tri(p, e(-L, -D), rN, rP, col, inside);
  tri(p, e(-L, -D), rP, e(L, -D), col, inside);
  // the gable ends (inside the overhang, flush with the wall's ends)
  const Le = len / 2;
  const De = depth / 2;
  tri(p, at(Le, -De, eaveY), at(Le, De, eaveY), at(Le, 0, eaveY + rise * (De / D)), endCol, inside);
  tri(p, at(-Le, -De, eaveY), at(-Le, De, eaveY), at(-Le, 0, eaveY + rise * (De / D)), endCol, inside);
}

/** A rounded bush or tree crown: a stretched icosahedron (20 triangles). */
function addBlob(p: ReturnType<typeof part>, cx: number, cy: number, cz: number, rxz: number, ry: number, col: [number, number, number], rz = rxz): void {
  const t = (1 + Math.sqrt(5)) / 2;
  const n = Math.hypot(1, t);
  const base: V3[] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  const v = base.map(([x, y, z]): V3 => [cx + (x / n) * rxz, cy + (y / n) * ry, cz + (z / n) * rz]);
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const inside: V3 = [cx, cy, cz];
  for (const [a, b, c] of f) tri(p, v[a], v[b], v[c], col, inside);
}

/** A four-sided spire. */
function addSpire(p: ReturnType<typeof part>, cx: number, cz: number, w: number, y0: number, h: number, col: [number, number, number]): void {
  const k = w / 2;
  const apex: V3 = [cx, y0 + h, cz];
  const c: V3[] = [[cx - k, y0, cz - k], [cx + k, y0, cz - k], [cx + k, y0, cz + k], [cx - k, y0, cz + k]];
  const inside: V3 = [cx, y0 + h * 0.2, cz];
  for (let i = 0; i < 4; i++) tri(p, c[i], c[(i + 1) % 4], apex, col, inside);
}

const poleBox = (parts: Parts, x: number, z: number, w: number, h: number, hex: number): void => addBox(part(parts, 'paint'), x, 0, z, w, h, w, 0, lin(hex));

/**
 * What a named place adds to its building. `o` is the footprint ring in local metres; `look` is the place's look (its height is the eave for a gable);
 * `streetX` is the Boulevard's centre line in the same frame.
 */
export function addHallmark(id: HallmarkId, parts: Parts, o: Ring, look: Look, streetX: number): HallmarkOut {
  const out: HallmarkOut = { signs: [], colliders: [] };
  const e = streetEdge(o, streetX);
  const at = (alongU: number, alongN: number): [number, number] => [e.mx + e.ux * alongU + e.nx * alongN, e.mz + e.uz * alongU + e.nz * alongN];
  const yaw = Math.atan2(e.uz, e.ux);
  // a point out by the road: `offset` metres from the street's centre line on this side (the sidewalk's outer edge is about 15), `alongU` along the wall from its middle.
  // A place set back from the road puts its pole sign here (the Pinball Hall's building is 170 m from the Boulevard; its sign stands at the kerb).
  const [cxo] = centroid(o);
  const side = -(Math.sign(streetX - cxo) || 1);
  const road = (alongU: number, offset: number): [number, number] => {
    // straight out to the kerb in x, whatever angle the wall is at; `alongU` slides it north or south along the road
    return [streetX + side * offset, e.mz + alongU * Math.sign(e.uz || 1)];
  };
  const pole = (x: number, z: number, h: number, w: number, hex: number): void => {
    poleBox(parts, x, z, w, h, hex);
    out.colliders.push({ box: [x - w / 2, x + w / 2, z - w / 2, z + w / 2], top: h });
  };
  /** A wall sign faces out of its wall; a pole sign (`toRoad`) faces the street squarely, whichever way the building is turned. */
  const sign = (art: string, x: number, z: number, y: number, w: number, h: number, sides: 1 | 2, glow: number, toRoad = false): void => {
    // a pole sign hangs 0.45 m toward the street from its poles, so the poles are behind the picture
    out.signs.push({ art, x: toRoad ? x - side * 0.45 : x, y, z, nx: toRoad ? -side : e.nx, nz: toRoad ? 0 : e.nz, w, h, sides, glow });
  };

  if (id === 'pinball') {
    // a dark olive ground floor under the white slab, the giant red letters across the slab, and the pole sign out by the road
    const [bx, bz] = at(0, 0.16);
    addBox(part(parts, 'paint'), bx, 0, bz, e.len, 4.6, 0.3, yaw, lin(0x5d5b45));
    // the glass entrance: a tinted bay with a pale frame, two door leaves, and the asphalt apron in front of the building (photo 05)
    const [gx, gz] = at(-e.len * 0.18, 0.34);
    addBox(part(parts, 'paint'), gx, 0.1, gz, Math.min(e.len * 0.3, 14), 3.5, 0.12, yaw, lin(0x274552));
    addBox(part(parts, 'paint'), gx, 0.1, gz, 0.2, 3.5, 0.2, yaw, lin(0xd9d6cc));
    addBox(part(parts, 'paint'), gx, 3.55, gz, Math.min(e.len * 0.3, 14) + 0.4, 0.2, 0.22, yaw, lin(0xd9d6cc));
    const [ax, az] = at(0, 8.5);
    addBox(part(parts, 'paint'), ax, 0, az, e.len * 0.98, 0.05, 16, yaw, lin(0x3d3e42));
    const h = Math.min(look.height - 5.4, (e.len * 0.9) / 3.1);
    const [sx, sz] = at(0, 0.22);
    sign('pinball-wall', sx, sz, look.height - 0.7 - h, e.len * 0.96, h, 1, 0.4); // the letters run the slab's whole width (photo 02)
    const [px, pz] = road(e.len * 0.3, 24);
    pole(px, pz, 13.6, 0.7, 0x3a5a8a);
    sign('pinball-pole', px, pz, 6.4, 5.6, 7.2, 2, 1.3, true);
  } else if (id === 'harley') {
    // the Welcome-sign-shaped wall sign and the shield on the pale wall, the gold letters in the yard, the shield on twin poles by the road
    const [bnx, bnz] = at(0, 0.2);
    addBox(part(parts, 'paint'), bnx, look.height - 2.3, bnz, e.len, 0.8, 0.3, yaw, lin(0xe4691a));
    addBox(part(parts, 'paint'), bnx, look.height - 3.2, bnz, e.len, 0.55, 0.3, yaw, lin(0xf0bf2e));
    const [wx, wz] = at(-e.len * 0.22, 0.12);
    sign('hd-welcome', wx, wz, Math.max(2.6, look.height - 6.2), 6.4, 4.9, 1, 1.0);
    const [hx, hz] = at(e.len * 0.2, 0.12);
    sign('hd-shield', hx, hz, 2.6, 3.4, 2.9, 1, 1.0);
    const [lx, lz] = at(-e.len * 0.16, 11);
    sign('hd-letters', lx, lz, 0.25, 32, 2.2, 2, 1.4);
    out.colliders.push({ box: [Math.min(lx - e.ux * 16, lx + e.ux * 16) - 0.4, Math.max(lx - e.ux * 16, lx + e.ux * 16) + 0.4, Math.min(lz - e.uz * 16, lz + e.uz * 16) - 0.4, Math.max(lz - e.uz * 16, lz + e.uz * 16) + 0.4], top: 2.6 });
    const [tx, tz] = road(e.len * 0.36, 22);
    for (const s of [-1, 1]) pole(tx + e.ux * 1.6 * s, tz + e.uz * 1.6 * s, 13.8, 0.5, 0x2c2e33);
    sign('hd-shield', tx, tz, 8.2, 6.4, 5.4, 2, 1.2, true);
  } else if (id === 'diamond') {
    // a teal fascia round the roof edge, the open upper walkway (slab, white rail, an end stair) and a carport on the front wall, the pole sign and a chain-link fence by the road
    const teal = lin(0x1f7f86);
    const white = lin(0xf1efe8);
    const paint = part(parts, 'paint');
    for (let i = 0; i < o.length; i++) {
      const a = o[i];
      const b = o[(i + 1) % o.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const l = Math.hypot(dx, dz);
      if (l < 3) continue;
      addBox(paint, (a[0] + b[0]) / 2 + (dz / l) * 0.2, look.height - 0.2, (a[1] + b[1]) / 2 - (dx / l) * 0.2, l, 0.8, 0.5, Math.atan2(dz, dx), teal);
    }
    const walk = Math.min(e.len, 60);
    const [wx, wz] = at(0, 0.95);
    addBox(paint, wx, 3.25, wz, walk, 0.22, 1.9, yaw, lin(0xcfc9bd));
    const [rx, rz] = at(0, 1.85);
    addBox(paint, rx, 4.2, rz, walk, 0.07, 0.07, yaw, white);
    addBox(paint, rx, 3.5, rz, walk, 0.05, 0.05, yaw, white);
    for (let u = -walk / 2 + 0.3; u <= walk / 2; u += 1.5) {
      const [px, pz] = at(u, 1.85);
      addBox(paint, px, 3.4, pz, 0.07, 0.85, 0.07, 0, white);
    }
    // the stair at the north end of the walkway: seventeen steps going out from the wall, each a solid block
    const su = -walk / 2 + 0.9;
    for (let k = 0; k < 17; k++) {
      const [sx, sz] = at(su, 2.2 + k * 0.27);
      const top = 3.25 - k * 0.19;
      addBox(paint, sx, 0, sz, 1.1, top, 0.27, yaw, lin(0xbdb7ab));
      out.colliders.push({ box: [sx - 0.6, sx + 0.6, sz - 0.2, sz + 0.2], top });
    }
    const [cx0, cz0] = at(0, 0.95);
    out.colliders.push({ box: [cx0 - (Math.abs(e.ux) * walk) / 2 - Math.abs(e.nx) * 0.95, cx0 + (Math.abs(e.ux) * walk) / 2 + Math.abs(e.nx) * 0.95, cz0 - (Math.abs(e.uz) * walk) / 2 - Math.abs(e.nz) * 0.95, cz0 + (Math.abs(e.uz) * walk) / 2 + Math.abs(e.nz) * 0.95], top: 3.47 });
    // the carport: a flat teal roof on canted white posts, along the front of the walkway's south half
    const cl = Math.min(e.len * 0.45, 24);
    const [kx, kz] = at(e.len * 0.5 - cl / 2 - 1, 6.0);
    addBox(paint, kx, 2.7, kz, cl, 0.25, 6.4, yaw, teal);
    for (let u = -cl / 2 + 0.6; u <= cl / 2; u += 4.4) {
      const [px, pz] = [kx + e.ux * u + e.nx * 2.9, kz + e.uz * u + e.nz * 2.9];
      addBox(paint, px, 0, pz, 0.22, 2.7, 0.22, yaw, white);
      out.colliders.push({ box: [px - 0.12, px + 0.12, pz - 0.12, pz + 0.12], top: 2.7 });
    }
    // the pole sign by the road and the chain-link fence of a closed lot (posts and rails: the wire is thin enough not to draw)
    const [tx, tz] = road(e.len * 0.1, 23);
    pole(tx, tz, 9.0, 0.35, 0xe8e6df);
    sign('diamond-pole', tx, tz, 5.0, 2.6, 5.2, 2, 0.8, true);
    const [bdx, bdz] = road(e.len * 0.1 - 16, 22);
    for (const k of [-1, 1]) pole(bdx, bdz + k * 2.1, 3.7, 0.32, 0xf4f2ea);
    sign('diamond-board', bdx, bdz, 3.7, 5.6, 3.6, 2, 0.8, true);
    // the pink elephant by the sign: concrete, dusty pink, 13.5 ft (4.1 m) to the ear tops, trunk raised, white tusks, in a ring of hedge
    // (Highsmith photo, Library of Congress: notes look/references/S1/diamond-inn); it faces the Boulevard here
    const [elx, elz] = road(e.len * 0.1 + 8, 21);
    const face = -side;
    const pink = lin(0xc9929f);
    const pinkDark = lin(0xb5808d);
    const ivory = lin(0xe9e4d6);
    addBlob(paint, elx, 2.35, elz, 2.0, 1.35, pink, 1.25); // the body, long in x
    for (const [lx2, lz2] of [[-1.2, -0.65], [-1.2, 0.65], [1.2, -0.65], [1.2, 0.65]]) addBox(paint, elx + lx2, 0, elz + lz2, 0.65, 1.7, 0.65, 0, pinkDark);
    addBlob(paint, elx + face * 2.0, 2.95, elz, 1.0, 1.0, pink, 0.95); // the head
    addBox(paint, elx + face * 2.75, 1.95, elz, 0.5, 0.7, 0.5, 0, pinkDark); // the trunk: out of the face, then up, ending above the head
    addBox(paint, elx + face * 3.15, 2.1, elz, 0.45, 1.9, 0.45, 0, pinkDark);
    addBox(paint, elx + face * 2.95, 3.9, elz, 0.8, 0.4, 0.4, 0, pinkDark);
    for (const s2 of [-1, 1]) {
      addBlob(paint, elx + face * 1.55, 3.0, elz + s2 * 1.15, 0.16, 1.1, pinkDark, 0.8); // the ears, broad and flat
      addBox(paint, elx + face * 2.7, 1.75, elz + s2 * 0.42, 1.2, 0.1, 0.1, 0, ivory); // the tusks
    }
    addBlob(paint, elx - face * 2.0, 2.3, elz, 0.16, 0.6, pinkDark, 0.16); // the tail
    const hedge = lin(0x3f6b35);
    for (const [hx2, hz2] of [[-2.6, -1.9], [0.2, -2.2], [2.8, -1.8], [-2.8, 1.9], [0.3, 2.3], [2.9, 1.9]]) addBlob(paint, elx + hx2, 0.55, elz + hz2, 0.95, 0.6, hedge);
    out.colliders.push({ box: [elx - 2.2, elx + 2.2, elz - 1.3, elz + 1.3], top: 3.2 });
    // the closed lot is fenced all round the frontage (RJ photos 2023: chain-link panels with dark green screening about head height): a screen along the whole
    // Boulevard side of the property and a return to the building at each end; the sign and the elephant stand inside it
    let zLo = Infinity, zHi = -Infinity, xNear = Infinity;
    for (const [px, pz] of o) {
      zLo = Math.min(zLo, pz);
      zHi = Math.max(zHi, pz);
      xNear = Math.min(xNear, Math.abs(px - streetX));
    }
    const steel = lin(0x8b9096);
    const screen = lin(0x365f40);
    const fenceX = streetX + side * 16.5;
    const fenceRun = (x0: number, z0: number, x1: number, z1: number): void => {
      const l = Math.hypot(x1 - x0, z1 - z0);
      if (l < 1) return;
      const ux = (x1 - x0) / l;
      const uz = (z1 - z0) / l;
      const yawF = Math.atan2(z1 - z0, x1 - x0);
      addBox(paint, (x0 + x1) / 2, 0.15, (z0 + z1) / 2, l, 1.85, 0.07, yawF, screen);
      addBox(paint, (x0 + x1) / 2, 2.0, (z0 + z1) / 2, l, 0.07, 0.09, yawF, steel);
      for (let u = 0; u <= l + 0.01; u += 3) addBox(paint, x0 + ux * u, 0, z0 + uz * u, 0.14, 2.1, 0.14, 0, steel);
      out.colliders.push({ box: [Math.min(x0, x1) - 0.1, Math.max(x0, x1) + 0.1, Math.min(z0, z1) - 0.1, Math.max(z0, z1) + 0.1], top: 2.1 });
    };
    const zA = zLo - 4;
    const zB = zHi + 4;
    fenceRun(fenceX, zA, fenceX, zB);
    const legX = streetX + side * Math.max(xNear, 20);
    fenceRun(fenceX, zA, legX, zA);
    fenceRun(fenceX, zB, legX, zB);
  } else if (id === 'chapel') {
    // a steep shingled gable over the oriented box of the footprint, a square steeple at the street end, the log-post sign by the road
    const edge = longestEdge(o);
    const ax = edge.ux;
    const az = edge.uz;
    const vx = -az;
    const vz = ax;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [px, pz] of o) {
      const u = px * ax + pz * az;
      const v = px * vx + pz * vz;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    const len = u1 - u0;
    const depth = v1 - v0;
    const cu = (u0 + u1) / 2;
    const cv = (v0 + v1) / 2;
    const cx = cu * ax + cv * vx;
    const cz = cu * az + cv * vz;
    const roof = lin(look.roof);
    const wall = lin(look.wall);
    const dark = lin(0x2e1c12);
    const glass = lin(0xc78b2a);
    const paint = part(parts, 'paint');
    // a steep (about 50 degree) shingled gable; its end walls are the board walls, not roof
    addGable(paint, cx, cz, ax, az, len, depth, look.height, depth * 0.6, 0.5, roof, wall);
    // the front is the end nearer the street; the tower stands at one corner of it, the nave door at the other
    const fe = (cx + ax * len * 0.5 - streetX) ** 2 < (cx - ax * len * 0.5 - streetX) ** 2 ? 1 : -1;
    const yawU = Math.atan2(az, ax);
    const yawV = Math.atan2(vz, vx);
    const at2 = (u: number, v: number): [number, number] => [cx + ax * u * fe + vx * v, cz + az * u * fe + vz * v];
    const towerV = depth / 2 - 1.4;
    const [tx, tz] = at2(len / 2 - 1.2, towerV);
    // the bell tower: board walls to a flared shingle cap, a belfry with three dark arched openings, a tall shingle spire
    addBox(paint, tx, 0, tz, 2.4, 7.0, 2.4, yawU, wall);
    addSpire(paint, tx, tz, 3.1, 7.0, 0.8, roof);
    addBox(paint, tx, 7.7, tz, 1.7, 2.0, 1.7, yawU, wall);
    for (const s of [-1, 0, 1]) {
      const [ox, oz] = at2(len / 2 - 1.2 + 0.86, towerV + s * 0.5);
      addBox(paint, ox, 8.1, oz, 0.34, 1.1, 0.06, yawV, dark);
    }
    addSpire(paint, tx, tz, 2.1, 9.7, 6.0, roof);
    // the two doors, a shingle awning over each on its brackets, the pointed stained-glass windows
    const door = (v: number, w: number, h: number): void => {
      const [dx, dz] = at2(len / 2 + 0.03, v);
      addBox(paint, dx, 0, dz, w, h, 0.08, yawV, lin(0x3b2418));
      const [px, pz] = at2(len / 2 + 0.5, v);
      addBox(paint, px, h + 0.25, pz, w + 1.2, 0.14, 1.1, yawV, roof);
    };
    door(towerV, 1.1, 2.2);
    door(-1.2, 2.3, 2.6);
    const win = (u: number, v: number, y: number, w: number, h: number): void => {
      const [wx, wz] = at2(u, v);
      addBox(paint, wx, y, wz, w, h, 0.06, yawV, glass);
    };
    win(len / 2 + 0.03, towerV, 4.2, 0.5, 1.6);
    win(len / 2 + 0.03, -1.2, 4.6, 0.7, 1.7);
    win(len / 2 + 0.03, -2.6, 4.6, 0.5, 1.3);
    // clipped hedges beside the doors
    for (const v of [towerV - 2.4, -3.1, 0.7]) {
      const [hx, hz] = at2(len / 2 + 0.6, v);
      addBlob(paint, hx, 0.5, hz, 0.75, 0.55, lin(0x3f6b35));
    }
    // a clipped hedge row along both long walls
    for (const sv of [-1, 1]) for (let u = -len / 2 + 2.5; u <= len / 2 - 2; u += 2.0) {
      const [hx, hz] = at2(u, sv * (depth / 2 + 0.7));
      addBlob(paint, hx, 0.55, hz, 0.85, 0.6, lin(0x3f6b35));
    }
    // the lawn it stands on (the real chapel sits in a garden), and the big shade trees round it
    addBox(paint, cx, 0, cz, len + 14, 0.05, depth + 14, yawU, lin(0x62833d));
    for (const [tu, tv, th] of [[len / 2 + 5, -depth / 2 - 4.5, 11.5], [len / 2 + 6.5, depth / 2 + 5, 10.0], [-len / 2 - 4, depth / 2 + 4, 11.0], [-len / 2 - 3.5, -depth / 2 - 3.5, 9.5]] as [number, number, number][]) {
      const [trx, trz] = at2(tu, tv);
      addBox(paint, trx, 0, trz, 0.4, th * 0.5, 0.4, 0, lin(0x6b5238));
      addBlob(paint, trx, th * 0.7, trz, th * 0.4, th * 0.26, lin(0x5f8a3f));
      addBlob(paint, trx + 1.4, th * 0.82, trz - 1.0, th * 0.3, th * 0.2, lin(0x74984a));
      addBlob(paint, trx - 1.2, th * 0.86, trz + 1.1, th * 0.28, th * 0.2, lin(0x6a9444));
      addBlob(paint, trx + 0.2, th * 0.97, trz + 0.3, th * 0.24, th * 0.16, lin(0x7ea24f));
      out.colliders.push({ box: [trx - 0.3, trx + 0.3, trz - 0.3, trz + 0.3], top: th * 0.6 });
    }
    // the tall pole sign by the road: dark post on a white base, the cream shield, a small bell cupola on top (look check: the old board was too small to read)
    const [px, pz] = road(Math.min(e.len * 0.3, 4), 19);
    pole(px, pz, 8.0, 0.5, 0x3b2a22);
    addBox(paint, px, 0, pz, 1.3, 0.8, 1.3, 0, lin(0xe9e6df));
    sign('church-sign', px, pz, 3.0, 3.4, 4.2, 2, 1.1, true);
    addBox(paint, px, 7.2, pz, 0.9, 1.0, 0.9, 0, lin(0x5a3b2a));
    addSpire(paint, px, pz, 1.2, 8.2, 0.9, roof);
  }
  return out;
}

function longestEdge(o: Ring): { ux: number; uz: number } {
  let best = 0;
  let ux = 1;
  let uz = 0;
  for (let i = 0; i < o.length; i++) {
    const p = o[i];
    const q = o[(i + 1) % o.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > best) {
      best = l;
      ux = (q[0] - p[0]) / l;
      uz = (q[1] - p[1]) / l;
    }
  }
  return { ux, uz };
}
