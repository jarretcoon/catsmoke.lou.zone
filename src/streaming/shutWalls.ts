// What is drawn as a wall stops whoever walks into it. The solid things of a district are boxes that somebody wrote beside what is drawn, and where nobody
// did, Lou walked through the stone. So when a district is built, every wall it draws at the height of his head (drawnWalls.ts reads them) is asked for: with
// nothing solid from half a metre before it to a metre behind it, it becomes a wall itself, as thin as a line, at any slant (world/raisedRoads.ts). Doorways
// have been cut out of what is drawn by then (gameplay/openings.ts), so they stay open.
//
// Not shut: plants (`userData.soft` on the mesh or its material, and sheets too narrow to be a panel), roads (they list their own walls, and leave out those
// where one runs into another), the panels of a doorway (their boxes come and go with them), glass and whatever moves (never read).
import * as THREE from 'three';
import type { Took } from './drawnWalls.ts';
import type { PlatformBox } from '../world/builder.ts';
import { RaisedRoads } from '../world/raisedRoads.ts';
import type { Raised } from '../world/raisedRoads.ts';

/** A sheet seen from both sides is a panel from this width on (m); narrower it is a leaf, a flag, a sign on a post. */
const PANEL_M = 1.2;
/** He is asked for along the wall every so many metres, this wide round. */
const STEP_M = 0.5;
const BODY_M = 0.3;
/** Something solid will do from half a metre before the wall to a metre behind it (asked in this order: it is nearly always right there). */
const ASKED_M = [0, -0.25, -0.5, -0.75, -1, 0.25, 0.5] as const;
/** Higher than he can jump: what is lower and wide is as shut above as it is on foot, or he would drop into it. */
const JUMP_M = 2.1;
/** A low thing no thicker than this has another side to come down on. */
const THIN_M = 0.8;
/** What is no higher than this he steps onto (catPhysics.ts CAT_STEP). */
const STAIR_M = 0.56;
/** Boxes that begin over his head or that he steps on do not stop him. */
const HEAD_M = 0.6;
const FOOT_M = 0.5;
const CELL_M = 8;
/** Lines asked about, and things sorted, before the loader gets its turn back: a millisecond or two of each. */
const SLICE = 250;
const SORTED = 1500;

const keyOf = (x: number, z: number): number => Math.floor(x / CELL_M) * 65536 + Math.floor(z / CELL_M);
const isSoft = (m: THREE.Mesh): boolean => {
  const one = Array.isArray(m.material) ? m.material[0] : m.material;
  return !!m.userData.soft || !!one.userData.soft || m.name === 'plug' || m.name.startsWith('road:');
};

interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

interface Line {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  nx: number;
  nz: number;
  both: boolean;
  top: number;
}

export class ShutWalls {
  private readonly lines: Line[] = [];
  private readonly bounds: Bounds;

  /** `bounds`: what the district says it takes up. Something drawn outside them waits to be put in its place, like a boat at the origin. */
  constructor(bounds: Bounds) {
    this.bounds = bounds;
  }

  private last: THREE.Mesh | null = null;
  private skip = false;

  /** For `DrawnWalls.read`: takes down what may have to be shut. */
  readonly take: Took = (mesh, line, top) => {
    if (mesh !== this.last) {
      this.last = mesh;
      this.skip = isSoft(mesh);
    }
    if (this.skip || top <= STAIR_M) return;
    const [ax, az, bx, bz, nx, nz, both] = line;
    const b = this.bounds;
    if (Math.max(ax, bx) < b.minX || Math.min(ax, bx) > b.maxX || Math.max(az, bz) < b.minZ || Math.min(az, bz) > b.maxZ) return;
    this.lines.push({ ax, az, bx, bz, nx, nz, both: both === 1, top });
  };

  /** The walls that nothing among `boxes` and `raised` makes solid, or null when there is none. One yield a slice. */
  *shut(boxes: readonly PlatformBox[], raised: readonly Raised[]): Generator<void, Raised | null, void> {
    const lines = yield* this.panels();
    if (!lines.length) return null;
    const cells = new Map<number, PlatformBox[]>();
    let done = 0;
    for (const c of boxes) {
      if (++done % SORTED === 0) yield;
      if (c.minY > HEAD_M || c.topY < FOOT_M) continue;
      for (let x = Math.floor((c.minX - 1) / CELL_M); x <= Math.floor((c.maxX + 1) / CELL_M); x++) {
        for (let z = Math.floor((c.minZ - 1) / CELL_M); z <= Math.floor((c.maxZ + 1) / CELL_M); z++) {
          const l = cells.get(x * 65536 + z);
          if (l) l.push(c);
          else cells.set(x * 65536 + z, [c]);
        }
      }
    }
    const listed = new RaisedRoads();
    if (raised.length) listed.add(this, raised);
    const shove = { x: 0, z: 0 };
    const solidAt = (x: number, z: number): boolean => {
      for (const c of cells.get(keyOf(x, z)) ?? []) {
        const dx = Math.max(c.minX - x, 0, x - c.maxX);
        const dz = Math.max(c.minZ - z, 0, z - c.maxZ);
        if (dx * dx + dz * dz < BODY_M * BODY_M) return true;
      }
      return raised.length > 0 && listed.push(x, z, BODY_M, 1, BODY_M, shove);
    };
    const open: Line[] = [];
    done = 0;
    for (const l of lines) {
      if (++done % SLICE === 0) yield;
      const [dx, dz] = [l.bx - l.ax, l.bz - l.az];
      const parts = Math.max(1, Math.round(Math.hypot(dx, dz) / STEP_M));
      let from = -1;
      for (let i = 0; i <= parts; i++) {
        let free = i < parts;
        const f = (i + 0.5) / parts;
        for (let k = 0; free && k < ASKED_M.length; k++) free = !solidAt(l.ax + dx * f + l.nx * ASKED_M[k], l.az + dz * f + l.nz * ASKED_M[k]);
        if (free && from < 0) from = i;
        if (free || from < 0) continue;
        open.push({ ...l, ax: l.ax + (dx * from) / parts, az: l.az + (dz * from) / parts, bx: l.ax + (dx * i) / parts, bz: l.az + (dz * i) / parts });
        from = -1;
      }
    }
    if (!open.length) return null;
    const walls: number[] = [];
    done = 0;
    for (const l of open) {
      if (++done % SLICE === 0) yield;
      const top = l.top >= JUMP_M || this.thin(l, open) ? l.top : JUMP_M;
      walls.push(l.ax, l.az, l.bx, l.bz, 0.05, 0, top, 0, top);
    }
    return { floors: [], walls };
  }

  /** What was taken down, without the sheets that are too narrow. A panel is two triangles, or many: lines that go on in one another count as one. */
  private *panels(): Generator<void, Line[], void> {
    const ends = new Map<number, Line[]>();
    const key = (x: number, z: number): number => Math.round(x * 100) * 4_194_304 + Math.round(z * 100); // (to the centimetre)
    let done = 0;
    for (const l of this.lines) {
      if (!l.both) continue;
      if (++done % SORTED === 0) yield;
      for (const k of [key(l.ax, l.az), key(l.bx, l.bz)]) {
        const at = ends.get(k);
        if (at) at.push(l);
        else ends.set(k, [l]);
      }
    }
    const wide = new Map<Line, boolean>();
    for (const first of this.lines) {
      if (!first.both || wide.has(first)) continue;
      if (++done % SORTED === 0) yield;
      const all = [first];
      wide.set(first, false);
      let long = 0;
      for (const l of all) {
        long += Math.hypot(l.bx - l.ax, l.bz - l.az);
        for (const k of [key(l.ax, l.az), key(l.bx, l.bz)]) {
          for (const o of ends.get(k)!) {
            if (wide.has(o) || Math.abs(o.nx * l.nx + o.nz * l.nz) < 0.97) continue;
            wide.set(o, false);
            all.push(o);
          }
        }
      }
      if (long >= PANEL_M) for (const l of all) wide.set(l, true);
    }
    return this.lines.filter((l) => !l.both || wide.get(l));
  }

  /** Whether the other side of a low thing is close behind this one. */
  private thin(l: Line, open: readonly Line[]): boolean {
    if (l.both) return true;
    const [x, z] = [(l.ax + l.bx) / 2, (l.az + l.bz) / 2];
    return open.some((o) => {
      if (o.nx * l.nx + o.nz * l.nz > -0.7) return false;
      const deep = (x - o.ax) * l.nx + (z - o.az) * l.nz;
      if (deep < 0 || deep > THIN_M) return false;
      const [dx, dz] = [o.bx - o.ax, o.bz - o.az];
      const t = ((x - o.ax) * dx + (z - o.az) * dz) / (dx * dx + dz * dz || 1);
      return t > -0.1 && t < 1.1;
    });
  }
}
