// The shops at BLVD that Lou can walk into: one room behind each street window, in the shop's own colours, with real goods on the walls (the instanced
// shoes, shirts and mannequins of shopWindows.ts), somebody at the till and a list to buy from. Looks after photographs of the real stores: JD's black hall with
// its lit yellow gates and the ring over the floor, the white neon LAS VEGAS on adidas's olive mesh, PUMA's red carpet, bulb letters and golden cat.
// Numbers: heroBlvdPlan.ts SHOP_ROOMS. The way in runs between the panes of the window, as at the ABC Store next door.
import * as THREE from 'three';
import { merged, paint, slab, things } from '../districts/shopWindows.ts';
import type { Thing } from '../districts/shopWindows.ts';
import type { ShopRoom } from '../districts/heroBlvdPlan.ts';
import { buildHuman } from '../npcs';
import type { WorldBuilder } from './builder';
import { viewer } from './builder';
import { usableDoor } from './interiorKit';
import { basic } from './props';
import { releaseAfterUpload } from './textureKeep';
import './frontageCatalogs';

type Ctx = CanvasRenderingContext2D;
interface Look {
  label: string;
  catalog: string;
  hint: string;
  wall: number;
  floor: number;
  ceil: number;
  /** The lamps on the ceiling: strips along the room, warm bulbs in rows, or black rails of small spots. */
  lamps: 'strips' | 'bulbs' | 'spots';
  lamp: number;
  counter: readonly [body: number, top: number];
  shirt: number;
  goods: readonly number[];
  /** The name on the wall behind the till (8 by 2), and the smaller sign over the till (4 by 1). */
  name(c: Ctx, w: number, h: number): void;
  till(c: Ctx, w: number, h: number): void;
  furnish(r: Room): void;
}

/** One of the four parts of a room's picture sheet: u and v from, to. */
const PICTURE = { name: [0, 0.75, 1, 1], till: [0, 0.625, 0.5, 0.75], extra: [0, 0.5, 1, 0.625], tall: [0.5, 0, 0.875, 0.5] } as const;
type Picture = keyof typeof PICTURE;

/** Lit by the shop's own lamps, day and night: what it shows is its own colour. One for all the rooms (How Ya Dough'n's too). */
let own: THREE.MeshStandardMaterial | null = null;
export function shopLit(): THREE.MeshStandardMaterial {
  if (own) return own;
  own = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.7, emissive: 0xfff4e6, emissiveIntensity: 0.42 });
  own.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;');
  };
  own.customProgramCacheKey = () => 'shop-window';
  return own;
}

/** `g` without the triangles that look one of these ways: against the wall, on the shelf, under the next one in the pile. */
function seen(g: THREE.BufferGeometry, ...hidden: readonly THREE.Vector3Tuple[]): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  const [p, n] = [flat.getAttribute('position'), flat.getAttribute('normal')];
  const keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) if (!hidden.some(([x, y, z]) => n.getX(i) * x + n.getY(i) * y + n.getZ(i) * z > 0.9)) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = flat.getAttribute(name);
    out.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap((i) => Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k))), a.itemSize));
  }
  return out;
}
const DOWN = [0, -1, 0] as const satisfies THREE.Vector3Tuple;
const BEHIND = [0, 0, -1] as const satisfies THREE.Vector3Tuple;
/** The same goods in few triangles, for where nobody comes close: high and low shelves, the shirts behind the first of a colour, what lies under the top of a pile. */
const plainThings = {
  farUpper: () => merged([paint(seen(slab([[-0.14, 0.03], [0.145, 0.035], [0.13, 0.066], [0.03, 0.105], [-0.03, 0.15], [-0.142, 0.138]], 0.088), DOWN, BEHIND), 0xffffff)]),
  farSole: () => merged([paint(seen(new THREE.BoxGeometry(0.3, 0.036, 0.1).translate(0, 0.018, 0), DOWN, BEHIND), 0xf4f3ef)]),
  farShirt: () => merged([paint(seen(slab([[-0.22, -0.72], [0.22, -0.72], [0.33, -0.34], [0.22, -0.08], [-0.22, -0.08], [-0.33, -0.34]], 0.05), DOWN), 0xffffff)]),
  // a folded shirt as it lies on top: soft edges, the collar's band with its opening, a fold down each side
  shirtTop: () => merged([
    paint(seen(new THREE.CylinderGeometry(0.205, 0.225, 0.1, 4, 1).rotateY(Math.PI / 4).scale(1.06, 1, 0.7).translate(0, 0.05, 0), DOWN), 0xffffff),
    paint(new THREE.BoxGeometry(0.03, 0.02, 0.1).translate(-0.12, 0.108, 0), 0xd9d9d9),
    paint(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 3).rotateY(Math.PI / 2).translate(-0.085, 0.103, 0), 0x8f8f8f),
    ...[-1, 1].map((s) => paint(new THREE.PlaneGeometry(0.2, 0.006).rotateX(-Math.PI / 2).translate(0.03, 0.1015, s * 0.06), 0xb5b5b5)),
  ]),
  folded: () => merged([paint(seen(new THREE.BoxGeometry(0.336, 0.112, 0.216).translate(0, 0.056, 0), DOWN), 0xf4f4f4)]),
  farJewel: () => merged([paint(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 7, 1, true).translate(0, 0.025, 0), 0xffffff), paint(new THREE.ConeGeometry(0.022, 0.1, 5, 1, true).translate(0, 0.1, 0), 0xfaf3f1)]),
} satisfies Record<string, () => THREE.BufferGeometry>;
const goodsOf = { ...things, ...plainThings };
type Good = Thing | keyof typeof plainThings;

class Room {
  readonly parts: THREE.BufferGeometry[] = [];
  readonly glows: THREE.BufferGeometry[] = [];
  private readonly signs: THREE.BufferGeometry[] = [];
  private readonly places = new Map<Good, { m: THREE.Matrix4; c: number }[]>();
  readonly zc: number;
  readonly half: number;
  readonly deep: number;
  private seed: number;
  constructor(readonly b: WorldBuilder, readonly r: ShopRoom, readonly look: Look) {
    this.zc = (r.z0 + r.z1) / 2;
    this.half = (r.z1 - r.z0) / 2;
    this.deep = r.x1 - r.x0;
    this.seed = Math.round(r.z0 * 97) % 2147483647;
  }
  next(): number {
    return ((this.seed = (this.seed * 16807) % 2147483647) - 1) / 2147483646;
  }
  any(): number {
    return this.look.goods[Math.floor(this.next() * this.look.goods.length)];
  }
  /** `x` runs in from the room's front wall, `z` from its middle line, `y` up from the floor. `solid`: he cannot walk through it. */
  box(c: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solid = false, to = this.parts): void {
    to.push(paint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate(this.r.x0 + (x0 + x1) / 2, (y0 + y1) / 2, this.zc + (z0 + z1) / 2), c));
    if (solid) this.wall(x0, x1, y0, y1, z0, z1);
  }
  wall(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
    this.b.collider(this.r.x0 + x0, this.r.x0 + x1, this.zc + z0, this.zc + z1, y0, y1, true);
  }
  tube(c: number, x: number, z: number, y0: number, y1: number, r0: number, r1 = r0, sides = 18, to = this.parts): void {
    to.push(paint(new THREE.CylinderGeometry(r1, r0, y1 - y0, sides).translate(this.r.x0 + x, (y0 + y1) / 2, this.zc + z), c));
  }
  shape(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, to = this.parts): void {
    to.push(paint(g.translate(this.r.x0 + x, y, this.zc + z), c));
  }
  put(t: Good, x: number, y: number, z: number, yaw: number, c = this.any(), size = 1): void {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(this.r.x0 + x, y, this.zc + z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(size, size, size));
    if (!this.places.has(t)) this.places.set(t, []);
    this.places.get(t)!.push({ m, c });
  }
  shoe(x: number, y: number, z: number, yaw: number, size = 1, c = this.any()): void {
    this.put('upper', x, y, z, yaw, c, size);
    this.put('sole', x, y, z, yaw, 0xffffff, size);
  }
  /** A pile of folded clothes: each lies a little askew and a shade off the one under it, the top one with its collar up. */
  clothes(x: number, y: number, z: number, yaw: number, high: number, step: number, size: number): void {
    const c = new THREE.Color(this.any());
    for (let n = 0; n < high; n++) {
      const shade = c.clone().multiplyScalar(n % 2 ? 0.86 : 1).getHex();
      this.put(n === high - 1 ? 'shirtTop' : 'folded', x + (this.next() - 0.5) * 0.02, y + n * step, z + (this.next() - 0.5) * 0.02, yaw + (this.next() - 0.5) * 0.14, shade, size);
    }
  }
  /** A pile of boxes: the top one is the one people see. */
  pile(x: number, y: number, z: number, yaw: number, high: number, step: number, size: number, c = this.any()): void {
    for (let n = 0; n < high; n++) this.put(n === high - 1 ? 'carton' : 'folded', x, y + n * step, z, yaw, c, size);
  }
  /** A picture `w` by `h`, its middle at x, y, z; `yaw` 0 looks along +z, -90 degrees back at the door. */
  sign(p: Picture, x: number, y: number, z: number, w: number, h: number, yaw: number): void {
    const g = new THREE.PlaneGeometry(w, h).rotateY(yaw).translate(this.r.x0 + x, y, this.zc + z);
    this.onSheet(g, p);
    this.signs.push(g);
  }
  onSheet(g: THREE.BufferGeometry, p: Picture, round = 1): THREE.BufferGeometry {
    const [u0, v0, u1, v1] = PICTURE[p];
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i) * round, v0 + (v1 - v0) * uv.getY(i));
    return g;
  }
  raw(g: THREE.BufferGeometry): void {
    this.signs.push(g.index ? g.toNonIndexed() : g);
  }

  // ---- what stands in it. `side` -1 is the north wall, 1 the south one
  /** Shelves of shoes along a side wall. */
  shoes(side: -1 | 1, x0: number, x1: number, rows: number, back: number, shelf: number, from = 0.55): void {
    const at = side * this.half;
    const span = (d0: number, d1: number): [number, number] => (side < 0 ? [at + d0, at + d1] : [at - d1, at - d0]);
    const yaw = side < 0 ? 0 : Math.PI;
    this.box(back, x0, x1, 0.02, from + rows * 0.42 + 0.1, ...span(0, 0.06));
    this.box(shelf, x0, x1, 0.02, from - 0.16, ...span(0.06, 0.42));
    this.wall(x0, x1, 0, 2.4, ...span(0, 0.44));
    for (let n = 0; n < rows; n++) {
      const y = from + n * 0.42;
      this.box(shelf, x0, x1, y - 0.03, y, ...span(0.05, 0.36));
      this.box(0xffffff, x0, x1, y - 0.045, y - 0.03, ...span(0.3, 0.35), false, this.glows);
      for (let x = x0 + 0.26; x < x1 - 0.2; x += 0.5) {
        const [z, turn] = [at - side * 0.2, yaw - 0.2 + (n % 2) * 0.12];
        if (n === 1 || n === 2) {
          this.shoe(x, y, z, turn); // (the two rows at eye height)
          continue;
        }
        this.put('farUpper', x, y, z, turn);
        this.put('farSole', x, y, z, turn, 0xffffff);
      }
    }
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 2.2))) this.box(back, x - 0.03, x + 0.03, 0, from + rows * 0.42 + 0.1, ...span(0, 0.4));
  }
  /** A rail of shirts along a side wall, a shelf with folded ones over it and some hung to be seen. */
  rail(side: -1 | 1, x0: number, x1: number, bar: number, shelf: number): void {
    const at = side * this.half;
    const span = (d0: number, d1: number): [number, number] => (side < 0 ? [at + d0, at + d1] : [at - d1, at - d0]);
    this.box(bar, x0, x1, 1.52, 1.55, ...span(0.33, 0.36));
    this.box(shelf, x0, x1, 1.86, 1.9, ...span(0, 0.42));
    this.box(shelf, x0, x1, 0.02, 0.12, ...span(0, 0.5));
    for (const x of [x0 + 0.02, x1 - 0.02]) this.box(bar, x - 0.02, x + 0.02, 0, 2.9, ...span(0.02, 0.36));
    this.wall(x0, x1, 0, 1.9, ...span(0, 0.55));
    let c = this.any();
    let k = 0;
    for (let x = x0 + 0.16; x < x1 - 0.1; x += 0.17) {
      const first = k++ % 6 === 0; // (the same shirt in every size, then the next)
      if (first) c = this.any();
      this.put(first || x + 0.17 >= x1 - 0.1 ? 'shirt' : 'farShirt', x, 1.5, at - side * 0.34, Math.PI / 2 + (this.next() - 0.5) * 0.2, c);
    }
    for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.5) for (let n = 0, f = this.any(); n < 3; n++) this.put('folded', x, 1.9 + n * 0.07, at - side * 0.2, 0, f, 0.62 - n * 0.012);
    for (let x = x0 + 0.7; x < x1 - 0.4; x += 1.15) this.put('shirt', x, 3.05, at - side * 0.12, side < 0 ? 0 : Math.PI);
  }
  /** A table with folded clothes in stacks. */
  table(x: number, z: number, w: number, d: number, top: number, legs: number, round = false): void {
    const y = 0.72;
    if (round) {
      for (const s of [-1, 1]) this.tube(top, x, z + s * (d / 2 - w / 2), y - 0.05, y, w / 2, w / 2, 20);
      this.box(top, x - w / 2, x + w / 2, y - 0.05, y, z - d / 2 + w / 2, z + d / 2 - w / 2);
      for (const s of [-1, 1]) this.tube(legs, x, z + s * (d / 2 - w / 2), 0, y - 0.05, 0.2, 0.2, 14);
    } else {
      this.box(top, x - w / 2, x + w / 2, y - 0.05, y, z - d / 2, z + d / 2);
      for (const i of [-1, 1]) for (const j of [-1, 1]) this.box(legs, x + i * (w / 2 - 0.05) - 0.03, x + i * (w / 2 - 0.05) + 0.03, 0, y - 0.05, z + j * (d / 2 - 0.05) - 0.03, z + j * (d / 2 - 0.05) + 0.03);
      this.box(top, x - w / 2 + 0.05, x + w / 2 - 0.05, 0.22, 0.25, z - d / 2 + 0.05, z + d / 2 - 0.05);
    }
    this.wall(x - w / 2, x + w / 2, 0, y, z - d / 2, z + d / 2);
    for (let i = x - w / 2 + 0.24; i < x + w / 2 - 0.1; i += 0.4) for (let j = z - d / 2 + 0.28; j < z + d / 2 - 0.12; j += 0.42) this.clothes(i, y, j, Math.PI / 2, 2 + Math.floor(this.next() * 3), 0.065, 0.7);
  }
  /** A dressed figure on its own low step. */
  figure(x: number, z: number, yaw: number, step: number, c = this.any(), legs = 0x23262d): void {
    this.tube(step, x, z, 0, 0.14, 0.42, 0.42, 22);
    this.wall(x - 0.3, x + 0.3, 0, 1.9, z - 0.3, z + 0.3);
    this.put('figure', x, 0.14, z, yaw, 0xf1efeb);
    this.put('top', x, 0.14, z, yaw, c);
    this.put('trousers', x, 0.14, z, yaw, legs);
  }
  /** Blocks of three heights with one shoe on each. */
  stands(x: number, z: number, c: number): void {
    for (const [i, h] of [0.45, 0.95, 0.65].entries()) {
      this.box(c, x - 0.24, x + 0.24, 0, h, z + (i - 1) * 0.56 - 0.24, z + (i - 1) * 0.56 + 0.24);
      this.shoe(x, h, z + (i - 1) * 0.56, -Math.PI / 2 - 0.5, 1.7);
    }
    this.wall(x - 0.26, x + 0.26, 0, 0.95, z - 0.82, z + 0.82);
  }
  /** A bench to try things on: he can sit there. */
  bench(x: number, z: number, w: number, c: number): void {
    this.box(c, x - w / 2, x + w / 2, 0.1, 0.44, z - 0.24, z + 0.24);
    this.box(0x17181b, x - w / 2 + 0.06, x + w / 2 - 0.06, 0, 0.1, z - 0.18, z + 0.18);
    this.wall(x - w / 2, x + w / 2, 0, 0.44, z - 0.24, z + 0.24);
    this.b.seat({ kind: 'bench', x: this.r.x0 + x, y: 0, z: this.zc + z, h: 0.44, yaw: -Math.PI / 2, furniture: true });
  }

  // ---- the shell, and what comes of it all
  shell(): void {
    const { r, look, half, deep } = this;
    this.box(look.floor, 0, deep, 0.01, 0.045, -half, half);
    this.box(look.ceil, 0, deep, r.h, r.h + 0.12, -half, half);
    this.box(look.wall, deep, deep + 0.14, 0, r.h, -half, half, true);
    for (const s of [-1, 1]) this.box(look.wall, 0, deep, 0, r.h, s < 0 ? -half - 0.14 : half, s < 0 ? -half : half + 0.14, true);
    // the front: the back of the shop window, open where the ways in arrive
    const doors = r.doors.map((z) => z - this.zc);
    let from = -half;
    for (const at of doors) {
      if (at - 1.03 - from > 0.02) this.box(look.wall, 0, 0.1, 0, r.h, from, at - 1.03, true);
      this.box(look.wall, 0, 0.1, r.doorH, r.h, at - 1.03, at + 1.03);
      from = at + 1.03;
    }
    this.box(look.wall, 0, 0.1, 0, r.h, from, half, true);
    // the ways in, between the goods in the window: glass both sides (or a pillar where two of them stand side by side), a ceiling with a lamp
    const out = r.wall + 0.06 - r.x0;
    const glass: THREE.BufferGeometry[] = [];
    for (const [i, at] of doors.entries()) {
      for (const s of [-1, 1]) {
        const side = at + s * 1.06;
        const other = doors[i + s];
        if (other !== undefined && Math.abs(other - at) < 3) {
          if (s > 0) this.box(look.wall, out, 0, 0, r.doorH, at + 1.03, other - 1.03, true);
          continue;
        }
        this.box(0x17181b, out, 0, 0, 0.32, side - 0.05, side + 0.05);
        glass.push(new THREE.PlaneGeometry(-out, r.doorH - 0.32).translate(r.x0 + out / 2, (r.doorH + 0.32) / 2, this.zc + side));
        this.wall(out, 0, 0, r.doorH, side - 0.05, side + 0.05);
      }
      this.box(look.floor, out, 0, 0.01, 0.045, at - 1.03, at + 1.03);
      this.box(look.ceil, out, 0, r.doorH, r.doorH + 0.08, at - 1.1, at + 1.1);
      this.box(0xfff6e0, out + 0.3, -0.3, r.doorH - 0.03, r.doorH, at - 0.12, at + 0.12, false, this.glows);
      usableDoor(r.wall, r.z0 + half + at, -1, 0, 0, 1.6, 2.6);
    }
    if (glass.length) {
      const o = new THREE.Mesh(merged(glass.map((g) => g.toNonIndexed())), new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }));
      o.renderOrder = 2;
      o.userData.dynamic = true;
      this.b.add(o);
    }
    if (look.lamps === 'strips') for (let z = -half + 1.2; z < half - 0.6; z += 2) this.box(look.lamp, 0.8, deep - 0.8, r.h - 0.3, r.h - 0.25, z - 0.05, z + 0.05, false, this.glows);
    else if (look.lamps === 'spots') {
      for (let z = -half + 1.5; z < half - 1; z += (this.half * 2 - 3) / 2 - 0.01) {
        this.box(0x17181b, 0.9, deep - 2.6, r.h - 0.55, r.h - 0.51, z - 0.02, z + 0.02);
        for (let x = 1.1; x < deep - 2.6; x += 0.95) {
          this.tube(0xe9e7e2, x, z, r.h - 0.75, r.h - 0.56, 0.055, 0.045, 8);
          this.tube(look.lamp, x, z, r.h - 0.76, r.h - 0.745, 0.05, 0.05, 8, this.glows);
        }
      }
    } else for (let x = 1; x < deep - 0.5; x += 1.5) for (let z = -half + 0.9; z < half - 0.4; z += 1.5) this.tube(look.lamp, x, z, r.h - 0.42, r.h - 0.3, 0.17, 0.05, 10, this.glows);
  }

  /** The till at the back, somebody behind it, and where one buys. */
  till(w: number, at = 0): void {
    const { b, r, look, deep } = this;
    const [body, top] = look.counter;
    this.box(body, deep - 2.15, deep - 1.5, 0, 0.98, at - w / 2, at + w / 2);
    this.box(top, deep - 2.22, deep - 1.44, 0.98, 1.03, at - w / 2 - 0.06, at + w / 2 + 0.06);
    this.wall(deep - 2.2, deep - 1.45, 0, 1.03, at - w / 2, at + w / 2);
    this.box(0x1d1f23, deep - 1.72, deep - 1.68, 1.12, 1.42, at + 0.35, at + 0.8); // the screen of the till
    this.box(0x1d1f23, deep - 1.76, deep - 1.64, 1.03, 1.12, at + 0.52, at + 0.63);
    for (let n = 0; n < 3; n++) this.put('carton', deep - 1.85, 1.03 + n * 0.07, at - w / 2 + 0.4, Math.PI / 2, this.any(), 0.8);
    const clerk = buildHuman(5 + Math.round(r.z0), 'tourist', 'none', { shirt: look.shirt });
    clerk.group.position.set(r.x0 + deep - 0.95, 0.045, this.zc + at);
    clerk.group.rotation.y = -Math.PI / 2;
    b.scene.add(clerk.group);
    b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(r.x0 + deep - 2.85, 0, this.zc + at), radius: 2.4, label: look.label, catalog: look.catalog, hint: look.hint });
  }

  finish(): void {
    const { b, r, look } = this;
    const sheet = pictures(look);
    const group = new THREE.Group();
    group.name = look.label;
    const add = (g: THREE.BufferGeometry[], m: THREE.Material): void => {
      if (!g.length) return;
      const o = new THREE.Mesh(merged(g), m);
      o.userData.dynamic = true;
      o.receiveShadow = true;
      group.add(o);
    };
    add(this.parts, shopLit());
    add(this.glows, new THREE.MeshBasicMaterial({ vertexColors: true }));
    add(this.signs.map((g) => (g.index ? g.toNonIndexed() : g)), new THREE.MeshBasicMaterial({ map: sheet, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    const goods = new THREE.Group();
    const tint = new THREE.Color();
    for (const [name, list] of this.places) {
      const o = new THREE.InstancedMesh(goodsOf[name](), shopLit(), list.length);
      list.forEach((p, i) => (o.setMatrixAt(i, p.m), o.setColorAt(i, tint.setHex(p.c))));
      o.computeBoundingSphere();
      o.userData.dynamic = true;
      goods.add(o);
    }
    group.add(goods);
    b.add(group);
    // the small things only while somebody can make them out
    b.every(() => {
      const dx = Math.max(r.wall - viewer.cam.x, 0, viewer.cam.x - r.x1);
      const dz = Math.max(r.z0 - viewer.cam.z, 0, viewer.cam.z - r.z1);
      goods.visible = Math.hypot(dx, dz) < 14;
    });
    // a pale room throws its light about by itself: the paler, the less it is given
    const pale = [look.wall, look.floor, look.ceil].reduce((n, c) => n + new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l, 0) / 3;
    b.light(0xfff2e0, 9 * (1 - 0.8 * pale), 16, (r.x0 + r.x1) / 2, r.h - 0.7, this.zc, 0.7);
    b.zone(look.label, r.x0, r.x1, r.z0, r.z1);
    b.staticMarkers.push({ x: r.x0 + 1, z: this.zc, color: '#ff9ecb', glyph: '🛍️', size: 2 });
    const [x, z] = [r.x0 + 1.4, r.doors[0]];
    b.crowd.tourists.push({ pts: [[x, z], [r.x0 + this.deep - 3.4, z]], prop: 'bag' });
  }
}

function pictures(look: Look): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const draw = (cv: HTMLCanvasElement): void => {
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, 1024, 1024);
    const at = (x: number, y: number, w: number, h: number, fn: (c: Ctx, w: number, h: number) => void) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.translate(x, y);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fn(ctx, w, h);
      ctx.restore();
    };
    at(0, 0, 1024, 256, look.name);
    at(0, 256, 512, 128, look.till);
    at(0, 384, 1024, 128, (g, w, h) => {
      // the band that runs round JD's ring
      g.fillStyle = '#11151c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffd21a';
      g.font = `italic 900 ${h * 0.6}px Arial, sans-serif`;
      for (let i = 0; i < 4; i++) g.fillText(i % 2 ? 'JD' : 'LAS VEGAS', (w * (i + 0.5)) / 4, h * 0.54, w * 0.22);
    });
    at(512, 512, 384, 512, (g, w, h) => {
      // the tall lit picture: somebody in a coat against a pale sky, in flat shapes
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#dfe6ea');
      sky.addColorStop(1, '#f3e3d3');
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#c9b39c';
      g.beginPath();
      g.arc(w * 0.5, h * 1.35, w * 0.95, 0, 7);
      g.fill();
      g.fillStyle = '#5a2630';
      g.beginPath();
      g.moveTo(w * 0.18, h);
      g.quadraticCurveTo(w * 0.2, h * 0.5, w * 0.42, h * 0.44);
      g.lineTo(w * 0.58, h * 0.44);
      g.quadraticCurveTo(w * 0.82, h * 0.52, w * 0.84, h);
      g.fill();
      g.fillStyle = '#c98f6e';
      g.fillRect(w * 0.45, h * 0.36, w * 0.1, h * 0.1);
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.28, w * 0.095, h * 0.095, 0, 0, 7);
      g.fill();
      g.fillStyle = '#1f1714';
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.235, w * 0.12, h * 0.075, 0, Math.PI, 0);
      g.lineTo(w * 0.625, h * 0.4);
      g.lineTo(w * 0.585, h * 0.25);
      g.lineTo(w * 0.415, h * 0.25);
      g.lineTo(w * 0.375, h * 0.4);
      g.fill();
    });
  };
  draw(c);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return releaseAfterUpload(t, draw, `${look.label} signs`);
}

const plain = (text: string, font: string, fill: string, size = 0.62) => (c: Ctx, w: number, h: number): void => {
  c.fillStyle = fill;
  c.font = `${font.replace('$', String(Math.round(h * size)))}`;
  c.fillText(text, w / 2, h * 0.53, w * 0.96);
};
/** Letters made of rows of bulbs on a painted face. */
const bulbs = (text: string, face: string, edge: string) => (c: Ctx, w: number, h: number): void => {
  c.font = `900 ${Math.round(h * 0.66)}px Impact, 'Arial Black', sans-serif`;
  c.lineJoin = 'round';
  c.lineWidth = h * 0.09;
  c.strokeStyle = edge;
  c.strokeText(text, w / 2, h * 0.54, w * 0.93);
  c.fillStyle = face;
  c.fillText(text, w / 2, h * 0.54, w * 0.93);
  c.globalCompositeOperation = 'source-atop';
  const step = h * 0.085;
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      c.fillStyle = '#fff3c4';
      c.beginPath();
      c.arc(x, y, step * 0.24, 0, 7);
      c.fill();
    }
  }
  c.globalCompositeOperation = 'source-over';
};
/** The outline of the letters as a glass tube, lit. */
const neon = (text: string, font: string, tube: string, glow: string) => (c: Ctx, w: number, h: number): void => {
  c.font = font.replace('$', String(Math.round(h * 0.74)));
  c.lineJoin = 'round';
  c.shadowColor = glow;
  c.shadowBlur = h * 0.12;
  c.strokeStyle = tube;
  for (const [lw, a] of [[0.045, 0.5], [0.022, 1]]) {
    c.globalAlpha = a;
    c.lineWidth = h * lw;
    c.strokeText(text, w / 2, h * 0.54, w * 0.93);
  }
  c.globalAlpha = 1;
  c.shadowBlur = 0;
};

const BACK = -Math.PI / 2;
export const LOOKS = {
  jd: {
    label: 'JD Sports (BLVD)', catalog: 'jd-sports', hint: 'sneakers and streetwear', wall: 0x1c2733, floor: 0x4b4d50, ceil: 0x14181e, lamps: 'strips', lamp: 0xf4f8ff, counter: [0xb9bcc0, 0x22252a], shirt: 0x15171b,
    goods: [0xf2f2ee, 0x1d1f24, 0xc9ccd0, 0x2b4a86, 0xb3302a, 0x3b3f45, 0xe9e6df, 0xd9a441, 0x3f8f7a],
    name: (c, w, h) => {
      c.fillStyle = '#0c0f14';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffd21a';
      c.font = `italic 900 ${h * 0.8}px Arial, sans-serif`;
      c.fillText('JD', w * 0.17, h * 0.54);
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.3}px Arial, sans-serif`;
      c.fillText('SNEAKERS  STREETWEAR', w * 0.64, h * 0.36, w * 0.62);
      c.fillStyle = '#5fd2e6';
      c.fillText('LAS VEGAS BOULEVARD', w * 0.64, h * 0.7, w * 0.62);
    },
    till: plain('CHECKOUT', '800 $px Arial, sans-serif', '#ffffff'),
    furnish(r) {
      r.shoes(-1, 0.7, r.deep - 2.6, 5, 0x15181d, 0x2a2e35);
      r.shoes(1, 0.7, 5.4, 5, 0x15181d, 0x2a2e35);
      r.rail(1, 5.7, r.deep - 2.6, 0x9aa0a8, 0x22262d);
      // the lit yellow gates over the two aisles
      for (const z of [-3.4, 3.4]) {
        for (const s of [-1, 1]) {
          r.box(0xffd21a, 2.3, 3.1, 0, 3, z + s * 1.18 - 0.1, z + s * 1.18 + 0.1, true);
          r.box(0xffe45c, 2.28, 3.12, 0.1, 2.9, z + s * 1.07 - 0.012, z + s * 1.07 + 0.012, false, r.glows);
        }
        r.box(0xffd21a, 2.3, 3.1, 3, 3.24, z - 1.28, z + 1.28);
        r.box(0xffe45c, 2.4, 3, 2.985, 3, z - 1, z + 1, false, r.glows);
      }
      // the ring over the round table of shoes
      const ring = r.onSheet(new THREE.CylinderGeometry(1.35, 1.35, 0.5, 40, 1, true), 'extra', 1);
      r.raw(ring.translate(r.r.x0 + 5.6, 3.3, r.zc));
      r.tube(0xe9edf2, 5.6, 0, 3.52, 3.56, 0.62, 0.62, 28, r.glows);
      r.tube(0x23272e, 5.6, 0, 0, 0.5, 0.5, 0.42, 24);
      r.tube(0xa8adb3, 5.6, 0, 0.5, 0.72, 1.05, 1.05, 32);
      r.tube(0x33404f, 5.6, 0, 0.72, 1.12, 0.45, 0.45, 24);
      r.wall(4.75, 6.45, 0, 0.72, -0.85, 0.85);
      for (let i = 0; i < 9; i++) r.shoe(5.6 + Math.cos((i / 9) * 6.283) * 0.78, 0.72, Math.sin((i / 9) * 6.283) * 0.78, (-i / 9) * 6.283, 1.25);
      r.stands(2.7, 0, 0x2b3038);
      r.figure(8, -1.9, BACK - 0.3, 0x2b3038, 0x2b4a86);
      r.figure(8, 1.9, BACK + 0.3, 0x2b3038, 0xd9d9d6, 0x55585e);
      r.till(4.2);
    },
  },
  hm: {
    label: 'H&M (BLVD)', catalog: 'hm-blvd', hint: 'clothes', wall: 0xe9e1d3, floor: 0xcdbfa8, ceil: 0xf1ece2, lamps: 'strips', lamp: 0xffffff, counter: [0xcfc4b0, 0xe6dcc9], shirt: 0x1d1d1f,
    goods: [0x1f2328, 0xece7dd, 0x9a8f80, 0x3d4b5c, 0xb8a58a, 0x6d2a34, 0x55604e, 0xd8d3c8, 0xc9303a],
    name: plain('H&M', "italic 700 $px Georgia, 'Times New Roman', serif", '#e50010', 0.92),
    till: plain('CHECKOUT', '600 $px Arial, sans-serif', '#2a2622', 0.4),
    furnish(r) {
      r.rail(-1, 0.6, 4.6, 0x8d8a84, 0xf4efe5);
      r.rail(-1, 5, r.deep - 2.4, 0x8d8a84, 0xf4efe5);
      r.rail(1, 0.6, 4.6, 0x8d8a84, 0xf4efe5);
      r.rail(1, 5, r.deep - 2.4, 0x8d8a84, 0xf4efe5);
      for (const s of [-1, 1]) {
        r.table(3, s * 3.6, 1.1, 2, 0xd9c5a4, 0xb79f7a);
        r.table(6.4, s * 3.6, 1.1, 2, 0xd9c5a4, 0xb79f7a);
        r.figure(1.2, s * 3.1, BACK + s * 0.25, 0xf4efe5);
        r.figure(4.7, s * 2.9, BACK - s * 0.2, 0xf4efe5, undefined, 0xc8bca4);
      }
      r.sign('tall', r.deep - 0.02, 2.05, -4.4, 1.8, 2.4, BACK);
      r.till(4);
    },
  },
  adidas: {
    label: 'adidas (BLVD)', catalog: 'adidas-blvd', hint: 'shoes and apparel', wall: 0x8a9066, floor: 0xb7ab98, ceil: 0x3a3c3f, lamps: 'strips', lamp: 0xfafcff, counter: [0x2f5c63, 0xd8d3c4], shirt: 0x101113,
    goods: [0xf2f2ee, 0x17181b, 0xf2f2ee, 0x17181b, 0x2b4a86, 0xd8542a, 0x7a5fae, 0x5f7a5a, 0xc9ccd0],
    name: neon('LAS VEGAS', "900 $px 'Arial Black', Arial, sans-serif", '#f4fbff', '#9fd6ff'),
    till: plain('CHECKOUT', '800 $px Arial, sans-serif', '#ffffff', 0.5),
    furnish(r) {
      r.shoes(-1, 0.7, r.deep - 2.6, 5, 0x6f7550, 0xdad6c8);
      r.rail(1, 0.7, 4.2, 0x3a4a3c, 0x2f5c63);
      r.rail(1, 4.5, r.deep - 2.6, 0x3a4a3c, 0x2f5c63);
      r.stands(3, -1.75, 0xdad6c8);
      r.bench(5.2, -1.75, 1.3, 0x2f5c63);
      r.figure(7.2, -1.7, BACK, 0x2f5c63, 0x17181b, 0x17181b);
      r.till(3);
    },
  },
  lululemon: {
    label: 'lululemon (BLVD)', catalog: 'lululemon-blvd', hint: 'yoga and running', wall: 0xe0cdb2, floor: 0xe6e0d6, ceil: 0xf3f0ea, lamps: 'strips', lamp: 0xfff6e6, counter: [0xd8c19c, 0xf1e9dc], shirt: 0x6a6fa8,
    goods: [0x23252b, 0x6a6fa8, 0xf0ece4, 0x8f7d86, 0x2d3b52, 0xb9a7a0, 0x5d6b5a, 0x3b3036],
    name: plain('lululemon', '600 $px Arial, sans-serif', '#7d2b22', 0.6),
    till: plain('checkout', '500 $px Arial, sans-serif', '#5d4632', 0.42),
    furnish(r) {
      // the walls are pale boards
      for (const s of [-1, 1]) for (let x = 0.5; x < r.deep; x += 0.5) r.box(0xcbb594, x - 0.012, x + 0.012, 0, r.r.h, s < 0 ? -r.half : r.half - 0.015, s < 0 ? -r.half + 0.015 : r.half);
      r.rail(-1, 0.7, 4.4, 0xb9a27c, 0xe9d9bd);
      r.rail(-1, 4.8, r.deep - 2.6, 0xb9a27c, 0xe9d9bd);
      r.rail(1, 0.7, 4.4, 0xb9a27c, 0xe9d9bd);
      r.rail(1, 4.8, r.deep - 2.6, 0xb9a27c, 0xe9d9bd);
      // the terracotta column on its round step, with three figures round it
      r.tube(0xb8674f, 4.6, 2.4, 0, 0.34, 1.1, 1.05, 32);
      r.box(0xb8674f, 4.3, 4.9, 0.34, r.r.h, 2.1, 2.7);
      r.wall(3.7, 5.5, 0, 1.9, 1.5, 3.3);
      for (const [x, z, yaw, c] of [[3.85, 2.2, BACK, 0x6a6fa8], [4.5, 1.65, Math.PI, 0xf0ece4], [5.35, 2.5, BACK + Math.PI, 0x8f7d86]] as const) {
        r.put('figure', x, 0.32, z, yaw, 0x3a3532);
        r.put('top', x, 0.32, z, yaw, c);
        r.put('trousers', x, 0.32, z, yaw, 0x23252b);
      }
      r.table(3, -2.3, 0.95, 2, 0xd8c19c, 0xc4aa82, true);
      r.table(6.2, -2.3, 0.95, 2, 0xd8c19c, 0xc4aa82, true);
      r.till(3.4);
    },
  },
  abercrombie: {
    label: 'Abercrombie & Fitch (BLVD)', catalog: 'abercrombie-blvd', hint: 'jeans and sweaters', wall: 0xf0ede7, floor: 0x8f8c87, ceil: 0x35332f, lamps: 'spots', lamp: 0xfff1da, counter: [0x5c3f2a, 0xcfc9be], shirt: 0x2c3a52,
    goods: [0x2f4a6d, 0x6d8db0, 0xede7da, 0x8a6f56, 0x2a2b2e, 0x6b7359, 0xcdb99a, 0x7a2f33, 0xb8c4cf],
    name: plain('Abercrombie & Fitch', "600 $px Garamond, 'EB Garamond', 'Times New Roman', serif", '#f7f2e8', 0.44),
    till: plain('Checkout', "500 $px Garamond, 'EB Garamond', 'Times New Roman', serif", '#f1e6d2', 0.42),
    furnish(r) {
      // the wall behind the till: narrow walnut slats from floor to ceiling
      r.box(0x24170f, r.deep - 0.01, r.deep, 0, r.r.h, -2.9, 2.9);
      for (let n = 0; n < 48; n++) r.box(n % 3 ? 0x553a27 : 0x61442e, r.deep - 0.03, r.deep - 0.01, 0, r.r.h, -2.856 + n * 0.12, -2.784 + n * 0.12);
      // white walls in panels
      for (const s of [-1, 1]) {
        for (let x = 0.5; x < r.deep - 1.5; x += 1.7) {
          for (const [x0, x1, y0, y1] of [[x, x + 1.4, 3.3, 3.34], [x, x + 1.4, 4.1, 4.14], [x, x + 0.04, 3.34, 4.1], [x + 1.36, x + 1.4, 3.34, 4.1]]) r.box(0xd9d4ca, x0, x1, y0, y1, s < 0 ? -r.half : r.half - 0.02, s < 0 ? -r.half + 0.02 : r.half);
        }
      }
      r.rail(-1, 0.7, 4.4, 0xf4f2ed, 0x8a6142);
      r.rail(-1, 4.8, r.deep - 2.6, 0xf4f2ed, 0x8a6142);
      r.rail(1, 0.7, 4.4, 0xf4f2ed, 0x8a6142);
      // the perfume: a white rack with small dark boxes either side of a lit picture
      for (const y of [0.5, 0.95, 1.4, 1.85, 2.3]) {
        r.box(0xf7f5f1, 5, 7.6, y - 0.025, y, r.half - 0.3, r.half);
        for (let i = 0; i < 15; i++) {
          const x = 5.12 + i * 0.17;
          if (x < 5.85 || x > 6.75) r.box(i % 3 ? 0x1d2733 : 0x9fb0bd, x - 0.045, x + 0.045, y, y + 0.17, r.half - 0.22, r.half - 0.12);
        }
      }
      r.wall(5, 7.6, 0, 2.4, r.half - 0.32, r.half);
      r.sign('tall', 6.3, 1.5, r.half - 0.32, 0.85, 1.35, Math.PI);
      // walnut tables with round ends, somebody dressed beside each
      r.table(3, -1.9, 1.05, 2.3, 0xe6e0d4, 0x5c3f2a, true);
      r.table(6.3, -1.9, 1.05, 2.3, 0xe6e0d4, 0x5c3f2a, true);
      r.figure(1.1, -2, BACK, 0x5c3f2a, 0xede7da, 0x6d8db0);
      r.figure(4.7, -2.4, BACK - 0.3, 0x5c3f2a, 0x8a6f56, 0xe6dcc4);
      r.bench(4.4, 0.35, 1.5, 0x8a5a36);
      r.till(3.6);
      // the desk's rounded end and its stone block, as at a hotel's reception
      r.tube(0x5c3f2a, r.deep - 1.825, -1.8, 0, 0.98, 0.325, 0.325, 20);
      r.tube(0xcfc9be, r.deep - 1.83, -1.86, 0.98, 1.03, 0.39, 0.39, 20);
      r.wall(r.deep - 2.15, r.deep - 1.5, 0, 1.03, -2.1, -1.8);
      r.box(0xcfc9be, r.deep - 2.24, r.deep - 1.42, 0, 1.06, -0.2, 1.3);
      // glass globes on black arms over the desk
      const [cx, cy] = [r.deep - 2.1, 3.78];
      r.tube(0x17181b, cx, -0.4, cy, r.r.h, 0.012, 0.012, 5);
      for (let i = 0; i < 6; i++) {
        const [dx, dz, y] = [Math.cos(i * 1.047) * 0.34, Math.sin(i * 1.047) * 0.55, cy + (i % 2 ? 0.16 : -0.08)];
        const reach = Math.hypot(dx, dz);
        r.shape(new THREE.BoxGeometry(reach, 0.016, 0.016).translate(reach / 2, 0, 0).rotateY(-Math.atan2(dz, dx)), 0x17181b, cx, y, -0.4);
        r.shape(new THREE.SphereGeometry(0.115, 12, 8), 0xffe9bf, cx + dx, y, -0.4 + dz, r.glows);
      }
    },
  },
  pandora: {
    label: 'Pandora (BLVD)', catalog: 'pandora-blvd', hint: 'charms and bracelets', wall: 0xf0d9d8, floor: 0xd9c9c4, ceil: 0xfaf4f2, lamps: 'bulbs', lamp: 0xfff1e2, counter: [0xf6eceb, 0xffffff], shirt: 0x1b1b1d,
    goods: [0xffffff, 0xf2a9b4, 0xd9657a, 0xffffff],
    name: (c, w, h) => {
      c.fillStyle = '#3a2b2d';
      c.font = `500 ${h * 0.5}px Georgia, 'Times New Roman', serif`;
      [...'PANDORA'].forEach((l, i) => c.fillText(l, w * (0.14 + i * 0.12), h * 0.54));
    },
    till: neon('Be love', "italic 400 $px 'Segoe Script', 'Brush Script MT', cursive", '#ff8fb0', '#ff4f86'),
    furnish(r) {
      // glass counters down both sides, gift boxes on lit shelves behind them
      for (const s of [-1, 1] as const) {
        const [z0, z1] = s < 0 ? [-r.half + 0.75, -r.half + 1.35] : [r.half - 1.35, r.half - 0.75];
        r.box(0xf6eceb, 0.8, 5.4, 0, 0.8, z0, z1);
        r.box(0xffffff, 0.8, 5.4, 0.8, 0.83, z0, z1, false, r.glows);
        r.box(0xf1cfd0, 0.8, 5.4, 1.1, 1.13, z0, z0 + 0.05);
        r.box(0xf1cfd0, 0.8, 5.4, 1.1, 1.13, z1 - 0.05, z1);
        r.wall(0.8, 5.4, 0, 1.13, z0, z1);
        for (let x = 1, n = 0; x < 5.3; x += 0.2, n++) {
          const front = n % 2 === 0; // (the row at the glass he stands at)
          r.put(front ? 'jewel' : 'farJewel', x, 0.83, front === s < 0 ? z0 + 0.42 : z0 + 0.18, 0, 0xffffff, 1.5);
        }
        for (const y of [1.2, 1.65, 2.1]) {
          const [a, e] = s < 0 ? [-r.half, -r.half + 0.28] : [r.half - 0.28, r.half];
          r.box(0xffffff, 0.8, 5.4, y - 0.03, y, a, e);
          for (let x = 1.05; x < 5.3; x += 0.44) r.pile(x, y, (a + e) / 2, 0, 2, 0.1, 0.8);
        }
      }
      r.tube(0xe6a9ad, 4, 0.95, 0, 0.9, 0.5, 0.58, 28);
      r.tube(0xffffff, 4, 0.95, 0.9, 0.93, 0.56, 0.56, 28, r.glows);
      r.wall(3.55, 4.45, 0, 0.93, 0.5, 1.4);
      for (let i = 0; i < 8; i++) r.put('jewel', 4 + Math.cos((i / 8) * 6.283) * 0.36, 0.93, 0.95 + Math.sin((i / 8) * 6.283) * 0.36, 0, 0xffffff, 1.8);
      r.till(2.6);
    },
  },
  puma: {
    label: 'PUMA (BLVD)', catalog: 'puma-blvd', hint: 'shoes and apparel', wall: 0x9b8b78, floor: 0x8d8b88, ceil: 0x5c5750, lamps: 'bulbs', lamp: 0xffd99a, counter: [0x4a3427, 0xc8a24a], shirt: 0xc9202c,
    goods: [0xc9202c, 0xf2f2ee, 0x17181b, 0x1f8a4c, 0xf0b930, 0xc9ccd0, 0x2b4a86],
    name: bulbs('FOREVER. VEGAS.', '#e39a2c', '#7a3a12'),
    till: bulbs('CASHIER', '#e8b04a', '#5a2a10'),
    furnish(r) {
      // the red carpet, its edge a slow wave over the polished floor
      const carpet = new THREE.Shape();
      carpet.moveTo(2.4, -r.half + 0.6);
      carpet.bezierCurveTo(1.6, -1.5, 4.4, -0.6, 4, 1.2);
      carpet.bezierCurveTo(3.8, 2.6, 6, 2.6, r.deep - 2.4, 2.4);
      carpet.lineTo(r.deep - 2.4, -r.half + 0.6);
      r.shape(new THREE.ShapeGeometry(carpet, 10).rotateX(Math.PI / 2).scale(1, -1, 1), 0xa3261f, 0, 0.056, 0);
      r.shoes(1, 0.7, 5.6, 5, 0x2b2c30, 0xe5e2dc);
      r.rail(1, 6, r.deep - 2.6, 0xc8a24a, 0x6b4a33);
      r.rail(-1, 0.7, 4.8, 0xc8a24a, 0x6b4a33);
      r.rail(-1, 5.2, r.deep - 2.6, 0xc8a24a, 0x6b4a33);
      cat(r, 5.2, 0.2);
      r.table(3, -2.6, 1, 1.9, 0x8d5f3c, 0xc8a24a, true);
      r.figure(7.6, -2.4, BACK, 0xc8a24a, 0x1f8a4c, 0x1f8a4c);
      r.figure(1.2, -1.3, BACK, 0x2b2c30, 0xc9202c);
      r.bench(2.6, 1.3, 1.5, 0x1c1d20);
      r.till(3.6);
    },
  },
} satisfies Record<string, Look>;

/** PUMA's golden cat, sitting up on its round step in the middle of the floor. He has seen better. */
function cat(r: Room, x: number, z: number): void {
  const gold = 0xd9a02c;
  const ball = (sx: number, sy: number, sz: number, px: number, y: number, pz: number, c = gold) => r.shape(new THREE.SphereGeometry(1, sy > 0.2 ? 12 : 8, sy > 0.2 ? 8 : 5).scale(sx, sy, sz), c, x + px, y, z + pz);
  r.tube(0x4a3427, x, z, 0, 0.3, 0.85, 0.85, 28);
  r.tube(0xffe0a0, x, z, 0.3, 0.33, 0.87, 0.87, 28, r.glows);
  r.wall(x - 0.7, x + 0.7, 0, 2, z - 0.7, z + 0.7);
  ball(0.42, 0.5, 0.4, 0.12, 0.78, 0);
  ball(0.3, 0.55, 0.29, -0.05, 1.2, 0);
  ball(0.25, 0.23, 0.24, -0.16, 1.83, 0);
  ball(0.12, 0.09, 0.12, -0.36, 1.76, 0);
  for (const s of [-1, 1]) {
    r.tube(gold, x - 0.32, z + s * 0.15, 0.33, 1.15, 0.075, 0.09, 12);
    ball(0.13, 0.07, 0.09, -0.4, 0.4, s * 0.15);
    ball(0.26, 0.24, 0.14, 0.06, 0.55, s * 0.32);
    r.shape(new THREE.ConeGeometry(0.085, 0.2, 4), gold, x - 0.12, 2.1, z + s * 0.14);
    ball(0.02, 0.03, 0.025, -0.385, 1.87, s * 0.1, 0x1c5a34);
  }
  r.shape(new THREE.TorusGeometry(0.42, 0.055, 8, 22, Math.PI * 1.1).rotateX(Math.PI / 2), gold, x + 0.18, 0.42, z + 0.05);
}

/** Builds the shop into its place (the numbers are the world's). */
export function buildStripShop(b: WorldBuilder, plan: ShopRoom, look: Look): void {
  const r = new Room(b, plan, look);
  r.shell();
  const name = Math.min(5.6, r.half * 1.5);
  const under = plan.h - 0.35 - name * 0.14; // (the letters fill about half of their picture)
  r.sign('name', r.deep - 0.02, Math.min(under, plan.h - 0.74), 0, name, name / 4, BACK);
  look.furnish(r);
  // on the wall under the name: hung over the till, its rods would run across the name
  r.sign('till', r.deep - 0.02, Math.min(2.5, plan.h - 1.43), 0, 2, 0.5, BACK);
  r.finish();
}
