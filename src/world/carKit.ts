import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * The car body kit: a lofted shell instead of a slab.
 *
 * The old bodies were a side profile pushed out to the car's width (one flat slab) with a tapered cabin pushed up on top. A lofted shell
 * is cut across the car instead: a ring (the section at one place along the car) at every station from the nose to the tail, and the
 * rings are joined into one skin. Each ring has its own width, floor, roof line and crown, so the hood is crowned, the corners are
 * round in the plan view and in the side view, the sides bulge over the doors, the wheel arches are real arches with a dark well behind them.
 * The greenhouse is lofted the other way: plan-view loops stacked from the belt line to the roof, so the windscreen rake, the A and C
 * pillars, the tumblehome and the roof edge fall out of the same numbers, and the glass is whatever cells of that skin lie between the pillars
 * (inset, with a dark rubber seal round each pane).
 *
 * Pure geometry (no materials, no atlas): it hands back geometry lists per role and vehicles.ts puts them on the car's own materials, so
 * a kit body is the same five meshes a slab body was and costs no extra draw call. Car space: x across, y up, z to the nose; wheels on y = 0.
 */

export type Role = 'paint' | 'trim' | 'bright' | 'glass' | 'dark';
export type Table = ReadonlyArray<readonly [number, number]>;

export interface KitOut {
  paint: THREE.BufferGeometry[];
  glass: THREE.BufferGeometry[];
  trim: THREE.BufferGeometry[];
  bright: THREE.BufferGeometry[];
  /** The cabin's dark floor and inner skin (the open cabin only). */
  dark: THREE.BufferGeometry[];
}

/** Monotone cubic interpolation (Fritsch-Carlson) through a table sorted by x; flat outside it. */
export function pchip(tbl: Table): (x: number) => number {
  const n = tbl.length;
  const xs = tbl.map((p) => p[0]);
  const ys = tbl.map((p) => p[1]);
  for (let i = 1; i < n; i++) if (!(xs[i] > xs[i - 1])) throw new Error(`pchip: table x must ascend (${xs[i - 1]} then ${xs[i]})`);
  if (n === 1) return () => ys[0];
  const d: number[] = [];
  const m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the skin builder
/** Triangles collected with a role each; `finish` smooths the normals across the seams (creased) and splits by role. */
class Skin {
  pos: number[] = [];
  role: Role[] = [];
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, role: Role): void {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    this.role.push(role);
  }
  /** A quad a-b-c-d (counter-clockwise seen from the outside). */
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, role: Role): void {
    this.tri(a, b, c, role);
    this.tri(a, c, d, role);
  }
  finish(into: KitOut, crease = 0.78): void {
    if (!this.role.length) return;
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g = toCreasedNormals(g, crease);
    const P = g.attributes.position.array as Float32Array;
    const N = g.attributes.normal.array as Float32Array;
    const lists = new Map<Role, { p: number[]; n: number[] }>();
    for (let t = 0; t < this.role.length; t++) {
      let l = lists.get(this.role[t]);
      if (!l) lists.set(this.role[t], (l = { p: [], n: [] }));
      for (let k = 0; k < 9; k++) {
        l.p.push(P[t * 9 + k]);
        l.n.push(N[t * 9 + k]);
      }
    }
    for (const [role, l] of lists) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(l.n, 3));
      into[role].push(geo);
    }
    g.dispose();
  }
}

/** Orient a skin of triangles outward: flip any triangle whose normal points toward the centre line of the car (cheap and good enough for a convex-ish shell). */
function outwardQuad(skin: Skin, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, role: Role, ref: THREE.Vector3): void {
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a));
  const cen = new THREE.Vector3().add(a).add(b).add(c).add(d).multiplyScalar(0.25);
  if (n.dot(cen.sub(ref)) < 0) skin.quad(a, d, c, b, role);
  else skin.quad(a, b, c, d, role);
}

// ---------------------------------------------------------------- the lower body (stations along the car)
export interface Arch {
  /** wheel centre z, radius of the opening, wheel centre height */
  z: number;
  r: number;
  y: number;
}

export interface TubSpec {
  fz: number;
  rz: number;
  /** top centre line of the lower body (hood, belt, deck) against z */
  top: Table;
  /** underside (bumper bottoms, floor) against z */
  bot: Table;
  /** half width against z */
  half: Table;
  /** crown (centre of the top higher than its edges) against z */
  crown: Table;
  /** plan-view corner radius, top-edge radius and bottom-edge radius of the nose and of the tail */
  rPlan: [number, number];
  rTop: [number, number];
  rBot: [number, number];
  /** section: bottom corner radius, top corner radius, side bulge */
  cBot: number;
  cTop: number;
  bulge: number;
  /** extra heights where the side wall gets a seam (rocker / body split, strip line) */
  seams: number[];
  arches: Arch[];
  /** extra station positions (cowl, belt breaks) */
  stations?: number[];
  /** colour of the skin by place: the quad centre and its normal */
  role: (c: THREE.Vector3, n: THREE.Vector3) => Role;
  /** the footprint of the greenhouse (the top there is the cabin floor): z range and half width */
  cabin?: { z0: number; z1: number; hw: number };
}

const arcAngles = (n: number) => Array.from({ length: n + 1 }, (_, i) => (i / n) * (Math.PI / 2));

/** The z of every station: ends rounded, arches sampled, the rest evenly spaced. */
function stationsOf(s: TubSpec): number[] {
  const zs = new Set<number>();
  const add = (z: number) => {
    if (z > s.rz - 1e-6 && z < s.fz + 1e-6) zs.add(Math.round(z * 10000) / 10000);
  };
  const ends = Math.max(s.rPlan[0], s.rTop[0], s.rBot[0], s.rPlan[1], s.rTop[1], s.rBot[1]);
  void ends;
  for (const a of arcAngles(5)) {
    for (const [r, z0, sign] of [[s.rPlan[0], s.fz, -1], [s.rTop[0], s.fz, -1], [s.rBot[0], s.fz, -1], [s.rPlan[1], s.rz, 1], [s.rTop[1], s.rz, 1], [s.rBot[1], s.rz, 1]] as const) {
      if (r > 0.01) add(z0 + sign * r * (1 - Math.cos(a)));
    }
  }
  for (const ar of s.arches) {
    for (let k = 0; k <= 8; k++) add(ar.z + ar.r * Math.cos((k / 8) * Math.PI));
    add(ar.z - ar.r + 0.004);
    add(ar.z + ar.r - 0.004);
  }
  for (const z of s.stations ?? []) add(z);
  const sorted = [...zs].sort((a, b) => a - b);
  const out: number[] = [];
  for (let i = 0; i < sorted.length; i++) {
    out.push(sorted[i]);
    if (i + 1 < sorted.length) {
      const gap = sorted[i + 1] - sorted[i];
      const n = Math.floor(gap / 0.55);
      for (let k = 1; k <= n; k++) out.push(sorted[i] + (gap * k) / (n + 1));
    }
  }
  return out;
}

/** The half ring (bottom centre, round the right side, to the top centre) of a station. */
function ringHalf(s: TubSpec, w: number, yb: number, ybSide: number, yt: number, crown: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const cb = Math.min(s.cBot, w * 0.5, (yt - ybSide) * 0.3);
  const ct = Math.min(s.cTop, w * 0.5, (yt - ybSide) * 0.3);
  pts.push([0, yb]);
  const flat = Math.max(0.02, w - cb - 0.04);
  if (ybSide > yb + 0.01) {
    // over a wheel arch the sides ride up and the underside slopes from the floor up to them (the roof of the wheel well)
    pts.push([flat, yb + (ybSide - yb) * 0.55]);
    pts.push([w - cb, ybSide]);
  } else {
    pts.push([flat, yb]);
    pts.push([w - cb, yb]);
  }
  for (const a of [Math.PI / 6, Math.PI / 3]) pts.push([w - cb + cb * Math.sin(a), ybSide + cb - cb * Math.cos(a)]);
  pts.push([w, ybSide + cb]);
  const y0 = ybSide + cb;
  const y1 = yt - ct;
  const seams = s.seams.length ? s.seams : [(y0 + y1) / 2];
  for (const sy of seams) {
    const y = THREE.MathUtils.clamp(sy, y0 + 0.01, y1 - 0.01);
    const k = (y - y0) / Math.max(1e-6, y1 - y0);
    pts.push([w + s.bulge * Math.sin(Math.PI * k), y]);
  }
  pts.push([w, y1]);
  for (const a of [Math.PI / 6, Math.PI / 3]) pts.push([w - ct + ct * Math.cos(a), y1 + ct * Math.sin(a)]);
  const xt = w - ct;
  pts.push([xt, yt]);
  for (const f of [0.66, 0.33]) pts.push([xt * f, yt + crown * (1 - f * f)]);
  pts.push([0, yt + crown]);
  return pts;
}

/** Everything of the lower body: skin triangles into `skin`; returns the full-ring rows for further use. */
function buildTub(s: TubSpec, skin: Skin, open: boolean): void {
  const top = pchip(s.top);
  const bot = pchip(s.bot);
  const half = pchip(s.half);
  const crown = pchip(s.crown);
  const zs = stationsOf(s);
  const rows: THREE.Vector3[][] = [];
  const archY = (z: number): number => {
    let y = 0;
    for (const a of s.arches) {
      const dz = z - a.z;
      if (Math.abs(dz) < a.r) y = Math.max(y, a.y + Math.sqrt(a.r * a.r - dz * dz));
    }
    return y;
  };
  const ringAt = (z: number): THREE.Vector3[] => {
    const dF = s.fz - z;
    const dR = z - s.rz;
    let w = half(z);
    let yt = top(z);
    let yb = bot(z);
    const cr = crown(z);
    // the ends: round the plan, the top edge and the bottom edge by the circle that fits the distance from the end
    const arc = (d: number, r: number) => (r > 0.01 && d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))) : 0);
    w -= arc(dF, s.rPlan[0]) + arc(dR, s.rPlan[1]);
    yt -= arc(dF, s.rTop[0]) + arc(dR, s.rTop[1]);
    yb += arc(dF, s.rBot[0]) + arc(dR, s.rBot[1]);
    const ya = Math.max(yb, archY(z));
    const half2 = ringHalf(s, Math.max(0.05, w), yb, ya, yt, cr);
    const m = half2.length;
    const full: THREE.Vector3[] = half2.map(([x, y]) => V(x, y, z));
    for (let i = m - 2; i >= 1; i--) full.push(V(-half2[i][0], half2[i][1], z));
    return full;
  };
  for (const z of zs) rows.push(ringAt(z));
  const n = rows[0].length;
  const ref = V(0, 0.9, 0);
  const roleOf = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3): Role => {
    const cen = new THREE.Vector3().add(a).add(b).add(c).add(d).multiplyScalar(0.25);
    const nn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    if (nn.dot(new THREE.Vector3().subVectors(cen, ref)) < 0) nn.negate();
    return s.role(cen, nn);
  };
  for (let i = 0; i + 1 < rows.length; i++) {
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n;
      const a = rows[i][j];
      const b = rows[i + 1][j];
      const c = rows[i + 1][j2];
      const d = rows[i][j2];
      if (a.distanceToSquared(b) < 1e-10 && d.distanceToSquared(c) < 1e-10) continue;
      let role = roleOf(a, b, c, d);
      // the top inside the greenhouse's footprint is the cabin floor
      if (s.cabin && role === 'paint') {
        const cz = (a.z + b.z) / 2;
        const cx = Math.abs((a.x + c.x) / 2);
        const cy = (a.y + c.y) / 2;
        if (cz > s.cabin.z0 && cz < s.cabin.z1 && cx < s.cabin.hw && cy > (top(cz) - 0.15)) role = open ? 'dark' : 'paint';
      }
      outwardQuad(skin, a, b, c, d, role, ref);
    }
  }
  // the end caps: concentric rings shrinking to the middle of the face (a flat face with enough vertices to take a dent)
  for (const [row, dir] of [[rows[rows.length - 1], 1], [rows[0], -1]] as const) {
    const cen = new THREE.Vector3();
    for (const p of row) cen.add(p);
    cen.multiplyScalar(1 / row.length);
    const steps = [1, 0.66, 0.33, 0];
    for (let k = 0; k + 1 < steps.length; k++) {
      for (let j = 0; j < n; j++) {
        const j2 = (j + 1) % n;
        const p = (r: number, jj: number) => cen.clone().lerp(row[jj], r);
        const a = p(steps[k], j);
        const b = p(steps[k], j2);
        const c = p(steps[k + 1], j2);
        const d = p(steps[k + 1], j);
        const nz = dir;
        const nn = V(0, 0, nz);
        const role = s.role(a.clone().add(b).add(c).add(d).multiplyScalar(0.25), nn);
        // a degenerate quad at the middle becomes a triangle
        const t1 = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a));
        if (steps[k + 1] === 0) {
          const tri = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
          if (tri.z * nz >= 0) skin.tri(a, b, c, role);
          else skin.tri(a, c, b, role);
        } else if (t1.z * nz >= 0) skin.quad(a, b, c, d, role);
        else skin.quad(a, d, c, b, role);
      }
    }
  }
}

// ---------------------------------------------------------------- the greenhouse (loops stacked up the car)
export interface GreenSpec {
  belt: number;
  roof: number;
  /** windscreen line z at the belt and at the roof, rear glass line z at the belt and at the roof */
  ws0: number;
  ws1: number;
  rw0: number;
  rw1: number;
  /** half width at the belt, how much it narrows to the roof (fraction) */
  hw: number;
  taper: number;
  /** plan-view corner radii of the loop: A pillar and C pillar corners */
  rFront: number;
  rRear: number;
  /** roof edge radius and roof crown */
  rRoof: number;
  crown: number;
  /** sill (belt strip under the glass) and header (strip between glass and roof) */
  sill: number;
  header: number;
  /** pillars: z centre and width of the posts splitting the side glass */
  posts: Array<{ z: number; w: number }>;
  /** how many of the 10 columns of the A corner are screen (the rest is the pillar, then the side glass) */
  screenCols?: number;
  /** how much of the run of the rear glass / the screen is saved for the top, where the line curves over into the roof (0 = a straight rake, 0.3 = a fastback's arc) */
  rearArc?: number;
  frontArc?: number;
  /** the side profile of the screen and of the rear glass line as z against height (belt to roof), in place of the straight run and the arc */
  frontTable?: Table;
  rearTable?: Table;
  /** the pillars between the panes are blacked out (a modern sedan's glasshouse) rather than body colour */
  pillarDark?: boolean;
  /** is there a rear window (a van's box has none) */
  rearGlass: boolean;
  /** inset of the glass behind the skin, thickness of the shell in the open cabin */
  inset: number;
  wall: number;
}

type ColRole = 'ws' | 'side' | 'rear' | 'pillar';

function buildGreenhouse(g: GreenSpec, skin: Skin, open: boolean): void {
  const { belt, roof } = g;
  const lerp = THREE.MathUtils.lerp;
  const hwAt = (y: number) => g.hw * (1 - g.taper * THREE.MathUtils.clamp((y - belt) / (roof - belt), 0, 1));
  const arcOf = (k: number, y: number) => {
    const t = THREE.MathUtils.clamp((y - belt) / (roof - belt), 0, 1);
    return (1 - k) * t + k * t * t * t * t;
  };
  const fT = g.frontTable ? pchip(g.frontTable) : null;
  const rT = g.rearTable ? pchip(g.rearTable) : null;
  const zfAt = (y: number) => (fT ? fT(y) : lerp(g.ws0, g.ws1, arcOf(g.frontArc ?? 0, y)));
  const zrAt = (y: number) => (rT ? rT(y) : lerp(g.rw0, g.rw1, arcOf(g.rearArc ?? 0, y)));
  const yGlass0 = belt + g.sill;
  const yGlass1 = roof - g.rRoof - g.header;
  const yEdge = roof - g.rRoof;
  const levels: Array<{ y: number; dh: number; kind: 'belt' | 'sill' | 'glass' | 'top' | 'edge' | 'roof' }> = [{ y: belt, dh: 0, kind: 'belt' }, { y: yGlass0, dh: 0, kind: 'sill' }];
  const nGlass = Math.max(g.rearArc || g.frontArc || g.rearTable ? 3 : 2, Math.round((yGlass1 - yGlass0) / 0.2));
  for (let k = 1; k <= nGlass; k++) levels.push({ y: yGlass0 + ((yGlass1 - yGlass0) * k) / nGlass, dh: 0, kind: k === nGlass ? 'top' : 'glass' });
  if (yEdge > yGlass1 + 0.01) levels.push({ y: yEdge, dh: 0, kind: 'edge' });
  for (const a of [Math.PI / 6, Math.PI / 3, Math.PI / 2]) levels.push({ y: yEdge + g.rRoof * Math.sin(a), dh: g.rRoof * (1 - Math.cos(a)), kind: 'roof' });
  const idxTop = levels.findIndex((l) => l.kind === 'top');
  const posts = g.posts.filter((p) => p.z - p.w / 2 > g.rw0 + g.rRear + 0.1 && p.z + p.w / 2 < g.ws0 - g.rFront - 0.1).sort((a, b) => b.z - a.z);
  const nF = 3;
  const nA = 10;
  const nC = 6;
  const nR = 3;
  const screenCols = g.screenCols ?? 7;
  // the right half of the loop at a level: front centre -> front straight -> A corner -> the side -> C corner -> rear straight -> rear centre
  const halfLoop = (lv: { y: number; dh: number }): Array<[number, number]> => {
    const hw = Math.max(0.2, hwAt(lv.y) - lv.dh);
    const zf = zfAt(lv.y) - lv.dh * 0.6;
    const zr = zrAt(lv.y) + lv.dh * 0.6;
    const rf = Math.min(g.rFront, hw * 0.9, (zf - zr) / 3);
    const rr = Math.min(g.rRear, hw * 0.9, (zf - zr) / 3);
    const out: Array<[number, number]> = [];
    for (let k = 0; k < nF; k++) out.push([((hw - rf) * k) / nF, zf]);
    for (let k = 0; k <= nA; k++) {
      const a = (k / nA) * (Math.PI / 2);
      out.push([hw - rf + rf * Math.sin(a), zf - rf + rf * Math.cos(a)]);
    }
    const zA = zf - rf;
    const zC = zr + rr;
    for (const p of posts) {
      out.push([hw, THREE.MathUtils.clamp(p.z + p.w / 2, zC + 0.02, zA - 0.02)]);
      out.push([hw, THREE.MathUtils.clamp(p.z - p.w / 2, zC + 0.02, zA - 0.02)]);
    }
    for (let k = 0; k <= nC; k++) {
      const a = (k / nC) * (Math.PI / 2);
      out.push([hw - rr + rr * Math.cos(a), zr + rr - rr * Math.sin(a)]);
    }
    for (let k = 1; k <= nR; k++) out.push([((hw - rr) * (nR - k)) / nR, zr]);
    return out;
  };
  // what each column of the half loop is
  const colRoles: ColRole[] = [];
  for (let k = 0; k < nF; k++) colRoles.push('ws');
  for (let k = 0; k < nA; k++) colRoles.push(k < screenCols ? 'ws' : k < nA - 1 ? 'pillar' : 'side');
  colRoles.push('side'); // the straight from the end of the A corner to the first post (or the C corner)
  for (let k = 0; k < posts.length; k++) {
    colRoles.push('pillar');
    colRoles.push('side');
  }
  // the side run to the C corner: the last 'side' above is that run when there are no posts; with posts it is the one after the last post
  for (let k = 0; k < nC; k++) colRoles.push('pillar');
  for (let k = 0; k < nR; k++) colRoles.push(g.rearGlass ? 'rear' : 'pillar');
  const H = colRoles.length;
  const halves = levels.map(halfLoop);
  if (halves[0].length !== H + 1) throw new Error(`greenhouse loop: ${halves[0].length} vertices for ${H} columns`);
  const rows = levels.map((lv, li) => {
    const hv = halves[li];
    const full: THREE.Vector3[] = [];
    for (let m = 0; m <= H; m++) full.push(V(hv[m][0], lv.y, hv[m][1]));
    for (let m = H + 1; m < 2 * H; m++) full.push(V(-hv[2 * H - m][0], lv.y, hv[2 * H - m][1]));
    return full;
  });
  const n = rows[0].length;
  const roleOfCol = (j: number): ColRole => colRoles[j < H ? j : 2 * H - 1 - j];
  const isGlassCell = (li: number, j: number): boolean => {
    if (li < 1 || li >= idxTop) return false;
    const r = roleOfCol(((j % n) + n) % n);
    return r === 'ws' || r === 'side' || r === 'rear';
  };
  const mid = V(0, belt, (g.ws0 + g.rw0) / 2);
  // outward normal of every vertex of the grid, from its neighbours
  const norms: THREE.Vector3[][] = rows.map((row, li) =>
    row.map((p, j) => {
      const up = rows[Math.min(rows.length - 1, li + 1)][j];
      const dn = rows[Math.max(0, li - 1)][j];
      const tA = new THREE.Vector3().subVectors(row[(j + 1) % n], row[(j + n - 1) % n]);
      const tU = new THREE.Vector3().subVectors(up, dn);
      const nn = new THREE.Vector3().crossVectors(tA, tU).normalize();
      if (nn.dot(V(p.x, 0, p.z - mid.z)) < 0) nn.negate();
      return nn;
    }),
  );
  const insetP = (li: number, j: number) => rows[li][j % n].clone().addScaledVector(norms[li][j % n], -g.inset);
  const innerP = (li: number, j: number) => rows[li][j % n].clone().addScaledVector(norms[li][j % n], -g.wall);
  for (let li = 0; li + 1 < rows.length; li++) {
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n;
      const a = rows[li][j];
      const b = rows[li + 1][j];
      const c = rows[li + 1][j2];
      const d = rows[li][j2];
      if (a.distanceToSquared(d) < 1e-10 && b.distanceToSquared(c) < 1e-10) continue;
      if (isGlassCell(li, j)) {
        outwardQuad(skin, insetP(li, j), insetP(li + 1, j), insetP(li + 1, j2), insetP(li, j2), 'glass', mid);
        // the rubber seal: from the skin's edge in to the glass, on every side that meets paint
        const cellMid = a.clone().add(b).add(c).add(d).multiplyScalar(0.25);
        const sides: Array<[number, number, number, number, boolean]> = [
          [li, j, li, j2, !isGlassCell(li - 1, j)],
          [li + 1, j, li + 1, j2, !isGlassCell(li + 1, j)],
          [li, j, li + 1, j, !isGlassCell(li, j - 1)],
          [li, j2, li + 1, j2, !isGlassCell(li, j + 1)],
        ];
        for (const [l0, j0, l1, j1, seal] of sides) {
          if (!seal) continue;
          const o0 = rows[l0][j0 % n];
          const o1 = rows[l1][j1 % n];
          const i0 = insetP(l0, j0);
          const i1 = insetP(l1, j1);
          const e = new THREE.Vector3().subVectors(o1, o0);
          const f = new THREE.Vector3().subVectors(i0, o0);
          const nn = new THREE.Vector3().crossVectors(e, f);
          const edgeMid = o0.clone().add(o1).multiplyScalar(0.5);
          if (nn.dot(cellMid.clone().sub(edgeMid)) > 0) skin.quad(o0, o1, i1, i0, 'trim');
          else skin.quad(o0, i0, i1, o1, 'trim');
        }
      } else {
        outwardQuad(skin, a, b, c, d, g.pillarDark && li >= 1 && li < idxTop ? 'dark' : 'paint', mid);
        // the inside of the shell (open cabin): the same skin pulled in by the wall thickness, facing in
        if (open) outwardQuad(skin, innerP(li, j), innerP(li, j2), innerP(li + 1, j2), innerP(li + 1, j), 'dark', V(0, 40, 0).add(mid));
      }
    }
  }
  // the roof: the top loop closed by shrinking copies of it, raised by the crown
  const topRow = rows[rows.length - 1];
  const cen = V(0, 0, 0);
  for (const p of topRow) cen.add(p);
  cen.multiplyScalar(1 / topRow.length);
  const scales = [1, 0.7, 0.4, 0.14, 0];
  const dome = (r: number, p: THREE.Vector3) => V(cen.x + (p.x - cen.x) * r, p.y + g.crown * (1 - r * r), cen.z + (p.z - cen.z) * r);
  const up = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3) => new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(r, p)).y >= 0;
  const down = (p: THREE.Vector3) => p.clone().add(V(0, -g.wall, 0));
  for (let k = 0; k + 1 < scales.length; k++) {
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n;
      const a = dome(scales[k], topRow[j]);
      const b = dome(scales[k], topRow[j2]);
      const c = dome(scales[k + 1], topRow[j2]);
      const d = dome(scales[k + 1], topRow[j]);
      if (scales[k + 1] === 0) {
        if (up(a, b, c)) skin.tri(a, b, c, 'paint');
        else skin.tri(a, c, b, 'paint');
        if (open) {
          if (up(a, b, c)) skin.tri(down(a), down(c), down(b), 'dark');
          else skin.tri(down(a), down(b), down(c), 'dark');
        }
      } else {
        if (up(a, b, c)) skin.quad(a, b, c, d, 'paint');
        else skin.quad(a, d, c, b, 'paint');
        if (open) {
          if (up(a, b, c)) skin.quad(down(a), down(d), down(c), down(b), 'dark');
          else skin.quad(down(a), down(b), down(c), down(d), 'dark');
        }
      }
    }
  }
}

// ---------------------------------------------------------------- the whole body
export interface KitSpec {
  tub: TubSpec;
  green: GreenSpec;
}

export function buildKitBody(spec: KitSpec, open = false): KitOut {
  const out: KitOut = { paint: [], glass: [], trim: [], bright: [], dark: [] };
  const tub = new Skin();
  buildTub(spec.tub, tub, open);
  tub.finish(out);
  const gh = new Skin();
  buildGreenhouse(spec.green, gh, open);
  gh.finish(out);
  return out;
}

// ---------------------------------------------------------------- wheels and arch trim
export interface WheelParts {
  /** tyre, brake disc */
  trim: THREE.BufferGeometry[];
  /** rim lip, spokes, hub */
  bright: THREE.BufferGeometry[];
}

/** Reverse a geometry's faces (and its normals): the inside of a tube seen from its axis. */
export function flipFaces(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g.clone();
  const pos = out.attributes.position;
  const nor = out.attributes.normal;
  for (let i = 0; i + 2 < pos.count; i += 3) {
    for (const a of [pos, nor, out.attributes.uv]) {
      if (!a) continue;
      for (let c = 0; c < a.itemSize; c++) {
        const t = a.getComponent(i + 1, c);
        a.setComponent(i + 1, c, a.getComponent(i + 2, c));
        a.setComponent(i + 2, c, t);
      }
    }
  }
  if (nor) for (let i = 0; i < nor.count; i++) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i));
  return out;
}

/**
 * One wheel, axle along x, centred on the origin, the outer face toward +x (`side` -1 turns it round): a tyre with a bulging sidewall and
 * a rounded tread shoulder, a chrome rim lip, `spokes` spokes in a dish, a dark brake disc behind them and a hub cap.
 */
export function wheelParts(r: number, w: number, side: 1 | -1 = 1, spokes = 10, lite = false): WheelParts {
  const hw = w / 2;
  const rb = r * 0.64; // the rim's radius
  const out: WheelParts = { trim: [], bright: [] };
  if (lite) {
    // the wheels baked into a traffic car: a 14-sided tyre, one dark disc, a ring, flat spokes and a cap; about a quarter of the full wheel's triangles
    const prof: Array<[number, number]> = [[rb, -hw * 0.8], [r * 0.9, -hw], [r, -hw * 0.5], [r, hw * 0.5], [r * 0.9, hw], [rb, hw * 0.8]];
    const tyreL = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 14);
    tyreL.rotateZ(-Math.PI / 2);
    out.trim.push(tyreL);
    const discL = new THREE.CircleGeometry(rb * 0.92, 12);
    discL.rotateY(Math.PI / 2);
    discL.translate(hw * 0.4, 0, 0);
    out.trim.push(discL);
    const ringL = new THREE.RingGeometry(rb * 0.9, rb + 0.004, 14);
    ringL.rotateY(Math.PI / 2);
    ringL.translate(hw * 0.805, 0, 0);
    out.bright.push(ringL);
    const len = rb * 0.9 - r * 0.15;
    for (let i = 0; i < spokes; i++) {
      const sp = new THREE.PlaneGeometry(rb * 0.17, len);
      sp.rotateY(Math.PI / 2);
      sp.translate(0, r * 0.15 + len / 2, 0);
      sp.rotateX((i / spokes) * Math.PI * 2);
      sp.translate(hw * 0.7, 0, 0);
      out.bright.push(sp);
    }
    const capL = new THREE.CircleGeometry(r * 0.18, 8);
    capL.rotateY(Math.PI / 2);
    capL.translate(hw * 0.72, 0, 0);
    out.bright.push(capL);
    if (side < 0) for (const g of [...out.trim, ...out.bright]) g.rotateY(Math.PI);
    return out;
  }
  const tyreProfile: Array<[number, number]> = [[rb, -hw * 0.8], [rb + 0.025, -hw * 0.96], [r * 0.9, -hw], [r * 0.975, -hw * 0.84], [r, -hw * 0.5], [r, hw * 0.5], [r * 0.975, hw * 0.84], [r * 0.9, hw], [rb + 0.025, hw * 0.96], [rb, hw * 0.8]];
  const tyre = new THREE.LatheGeometry(tyreProfile.map(([x, y]) => new THREE.Vector2(x, y)), 26);
  tyre.rotateZ(-Math.PI / 2);
  out.trim.push(tyre);
  // brake disc behind the spokes
  const disc = new THREE.CylinderGeometry(rb * 0.92, rb * 0.92, 0.02, 20);
  disc.rotateZ(-Math.PI / 2);
  disc.translate(hw * 0.35, 0, 0);
  out.trim.push(disc);
  // rim lip (a short open barrel at the outer edge)
  const lip = new THREE.CylinderGeometry(rb + 0.004, rb + 0.004, 0.05, 26, 1, true);
  lip.rotateZ(-Math.PI / 2);
  lip.translate(hw * 0.78, 0, 0);
  out.bright.push(lip);
  const ring = new THREE.RingGeometry(rb * 0.9, rb + 0.004, 26);
  ring.rotateY(Math.PI / 2);
  ring.translate(hw * 0.805, 0, 0);
  out.bright.push(ring);
  // spokes: tapered boxes from the hub to the rim, set in the dish
  for (let i = 0; i < spokes; i++) {
    const len = rb * 0.9 - r * 0.15;
    const sp = new THREE.BoxGeometry(0.03, len, rb * 0.17);
    sp.translate(0, r * 0.15 + len / 2, 0);
    sp.rotateX((i / spokes) * Math.PI * 2);
    sp.translate(hw * 0.62, 0, 0);
    out.bright.push(sp);
  }
  const hub = new THREE.CylinderGeometry(r * 0.17, r * 0.19, 0.07, 14);
  hub.rotateZ(-Math.PI / 2);
  hub.translate(hw * 0.7, 0, 0);
  out.bright.push(hub);
  if (side < 0) for (const g of [...out.trim, ...out.bright]) g.rotateY(Math.PI);
  return out;
}

/** A half ring of black flare round a wheel arch, on the body side: in the plane x = 0 facing +x (side -1 faces -x), centred on the wheel centre. */
export function archFlare(ra: number, width: number, side: 1 | -1): THREE.BufferGeometry {
  const g = new THREE.RingGeometry(ra, ra + width, 22, 1, 0, Math.PI);
  g.rotateY(side * (Math.PI / 2));
  return g;
}

/** The inside of a wheel well: a half tube over the wheel, its faces turned to the wheel. Axis along x, centred on the wheel centre. */
export function wellLiner(ra: number, depth: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(ra, ra, depth, 22, 1, true, 0, Math.PI);
  g.rotateZ(Math.PI / 2);
  return flipFaces(g);
}

/**
 * A shoulder or character line: a thin triangular ridge along the side wall (flat shaded), `len` long, `h` tall, standing `d` proud of the wall.
 * Its back edge sits in the wall; mirror it for the left side by rotating it half a turn about y.
 */
export function ridge(len: number, h: number, d: number): THREE.BufferGeometry {
  const z = len / 2;
  const a = V(-0.01, -h / 2, 0);
  const b = V(d, 0, 0);
  const c = V(-0.01, h / 2, 0);
  const pos: number[] = [];
  const tri = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3) => pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
  const at = (p: THREE.Vector3, zz: number) => V(p.x, p.y, zz);
  // upper face a-b ... the outward side is +x: lower face (a, b), upper face (b, c)
  tri(at(a, -z), at(b, -z), at(b, z));
  tri(at(a, -z), at(b, z), at(a, z));
  tri(at(b, -z), at(c, -z), at(c, z));
  tri(at(b, -z), at(c, z), at(b, z));
  // end caps
  tri(at(a, z), at(b, z), at(c, z));
  tri(at(a, -z), at(c, -z), at(b, -z));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g.toNonIndexed();
}

/** A flat plate with a trapezoid face (wide at the top for a grille that leans back, `lean` > 0), facing +z, centred on the origin, `depth` thick. */
export function trapPrism(wTop: number, wBot: number, h: number, depth: number, skewTop = 0): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  sh.moveTo(-wBot / 2, -h / 2);
  sh.lineTo(wBot / 2, -h / 2);
  sh.lineTo(wTop / 2 + skewTop, h / 2);
  sh.lineTo(-wTop / 2 + skewTop, h / 2);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}
