// Shop windows inside a mall that somebody can look into: a shallow lit room behind each front with what that shop sells in it. The things are drawn once a
// kind for the whole mall (instanced), the rooms are one mesh. The Forum Shops and the Miracle Mile use it (insideForum.ts, insideMiracleMile.district.ts).
// Everything is given in the kit's current frame: x along the front, y up, +z out to the walk, so the room is at negative z.
import * as THREE from 'three';
import type { Kit, Person } from '../world/interiorKit';
import { glassMat, glowMat, vcMat } from '../world/interiorKit';
import { merged, paint, slab, things } from './shopWindows.ts';

const PI = Math.PI;

const lathe = (pts: ReadonlyArray<readonly [number, number]>, seg: number): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** What stands in the windows, each at its own origin (feet or shelf at y 0), facing +z. White takes the colour it is put there with. */
const GOODS = {
  figure: things.figure,
  top: things.top,
  trousers: things.trousers,
  shirt: things.shirt,
  upper: things.upper,
  sole: things.sole,
  carton: things.carton,
  jewel: things.jewel,
  gown: () => merged([paint(lathe([[0.31, 0.07], [0.3, 0.1], [0.24, 0.42], [0.185, 0.74], [0.172, 0.95], [0.132, 1.1], [0.165, 1.26], [0.182, 1.38], [0.15, 1.46]], 18).scale(1, 1, 0.74), 0xffffff), paint(new THREE.TorusGeometry(0.133, 0.014, 5, 16).rotateX(PI / 2).scale(1, 1, 0.74).translate(0, 1.1, 0), 0xe6c878)]),
  frock: () => merged([paint(lathe([[0.27, 0.6], [0.262, 0.62], [0.215, 0.8], [0.172, 0.96], [0.134, 1.1], [0.168, 1.26], [0.186, 1.38], [0.13, 1.49]], 16).scale(1, 1, 0.72), 0xffffff), paint(new THREE.CylinderGeometry(0.052, 0.036, 0.56, 8).translate(0.08, 0.34, 0.02), 0xf1efeb), paint(new THREE.CylinderGeometry(0.052, 0.036, 0.56, 8).translate(-0.08, 0.34, 0.02), 0xf1efeb)]),
  bag: () =>
    merged([
      paint(slab([[-0.17, 0], [0.17, 0], [0.176, 0.03], [0.14, 0.205], [-0.14, 0.205], [-0.176, 0.03]], 0.12), 0xffffff),
      paint(slab([[-0.152, 0.1], [0.152, 0.1], [0.143, 0.212], [-0.143, 0.212]], 0.134), 0xd8d8d8),
      paint(new THREE.TorusGeometry(0.082, 0.0095, 5, 14, PI).translate(0, 0.205, 0), 0xc9c9c9),
      paint(new THREE.BoxGeometry(0.044, 0.03, 0.016).translate(0, 0.108, 0.072), 0xe2b653),
    ]),
  bust: () => merged([paint(lathe([[0.1, 0], [0.105, 0.018], [0.04, 0.05], [0.045, 0.09], [0.098, 0.17], [0.056, 0.26], [0.045, 0.33], [0.0, 0.335]], 12).scale(1, 1, 0.75), 0xffffff), paint(new THREE.TorusGeometry(0.066, 0.008, 5, 16).rotateX(PI / 2 - 0.55).translate(0, 0.222, 0.018), 0xfbe7a8), paint(new THREE.OctahedronGeometry(0.02).translate(0, 0.182, 0.078), 0xeaf8ff)]),
  bottle: () => merged([paint(lathe([[0, 0], [0.036, 0], [0.038, 0.18], [0.014, 0.245], [0.013, 0.3], [0, 0.302]], 9), 0xffffff)]),
  phone: () => merged([paint(new THREE.BoxGeometry(0.082, 0.165, 0.01).rotateX(-0.35).translate(0, 0.12, 0), 0x17181a), paint(new THREE.PlaneGeometry(0.072, 0.152).rotateX(-0.35).translate(0, 0.1218, 0.0062), 0xffffff), paint(new THREE.CylinderGeometry(0.03, 0.036, 0.045, 10).translate(0, 0.022, 0), 0xd8dade)]),
  plate: () => merged([paint(new THREE.CylinderGeometry(0.125, 0.08, 0.018, 16).translate(0, 0.009, 0), 0xf7f5ef), paint(new THREE.SphereGeometry(0.062, 9, 5, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1).translate(0, 0.017, 0), 0xffffff)]),
} satisfies Record<string, () => THREE.BufferGeometry>;
export type Good = keyof typeof GOODS;

/** What a shop shows: which things and how they stand. */
export type Show = 'bags' | 'gowns' | 'clothes' | 'shoes' | 'jewels' | 'phones' | 'dining' | 'counter' | 'tickets';

export interface Look {
  show: Show;
  wall: number;
  floor: number;
  /** The colours of the things. */
  tints: readonly number[];
  /** Shelves and stands. */
  shelf?: number;
}

/** Lit by its own shop: it shows its own colour, a little brighter than the walk, and never burns out. Shares its program with the Boulevard's windows. */
const lamplit = new Map<string, THREE.MeshStandardMaterial>();
export const shopLit = (): THREE.MeshStandardMaterial => ownLit(0.34, 0.75);
/** Stone or cloth in its own colour with `glow` of its own light: marble under spotlights. */
export function ownLit(glow: number, roughness: number): THREE.MeshStandardMaterial {
  const kept = lamplit.get(`${glow}|${roughness}`);
  if (kept) return kept;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness, emissive: 0xfff0dc, emissiveIntensity: glow });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'shop-window';
  lamplit.set(`${glow}|${roughness}`, m);
  return m;
}

/** A wall `w` by `h` that is brighter under the lamps at its top than at its foot. */
function washed(w: number, h: number, c: number, foot = 0.62, head = 1.12): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 1, 4);
  const at = g.getAttribute('position');
  const col = new THREE.Color(c);
  const out: number[] = [];
  for (let i = 0; i < at.count; i++) {
    const k = foot + (head - foot) * (at.getY(i) / h + 0.5) ** 1.5;
    out.push(Math.min(1, col.r * k), Math.min(1, col.g * k), Math.min(1, col.b * k));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(out, 3));
  return g;
}

export class ShopWindows {
  private readonly lists = new Map<Good, { m: THREE.Matrix4; c: number }[]>();
  /** Whoever works in the shops: draw them with the mall's other people. */
  readonly staff: Person[] = [];
  private seed = 11;
  private readonly p = new THREE.Vector3();

  constructor(readonly k: Kit) {}

  private next(): number {
    return ((this.seed = (this.seed * 16807) % 2147483647) - 1) / 2147483646;
  }

  put(what: Good, x: number, y: number, z: number, turn: number, c: number, size = 1): void {
    const { k, p } = this;
    k.world(x, y, z, p);
    let l = this.lists.get(what);
    if (!l) this.lists.set(what, (l = []));
    l.push({ m: new THREE.Matrix4().compose(p.clone(), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k.worldRot(turn)), new THREE.Vector3(size, size, size)), c });
  }

  person(x: number, z: number, turn: number, shirt: number, vest?: number): void {
    const p = this.k.world(x, 0, z, this.p);
    this.staff.push({ x: p.x, y: 0, z: p.z, rot: this.k.worldRot(turn), shirt, ...(vest === undefined ? {} : { vest }) });
  }

  /** The room behind an opening from x0 to x1 and y0 to y1: floor, three walls and a ceiling with its row of lamps, seen from the front only. */
  room(x0: number, x1: number, y0: number, y1: number, deep: number, look: Pick<Look, 'wall' | 'floor'>): void {
    const { k } = this;
    const m = shopLit();
    const [w, h, x, y] = [x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2];
    k.painted(washed(w, h, look.wall), m, x, y, -deep);
    k.painted(washed(deep, h, look.wall, 0.5, 0.95), m, x0, y, -deep / 2, PI / 2);
    k.painted(washed(deep, h, look.wall, 0.5, 0.95), m, x1, y, -deep / 2, -PI / 2);
    k.quad(m, look.floor, x, y0, -deep / 2, w, deep, 0, undefined, -PI / 2);
    k.quad(m, 0xb9b4aa, x, y1, -deep / 2, w, deep, 0, undefined, PI / 2);
    const n = Math.max(2, Math.round(w / 0.9));
    for (let i = 0; i < n; i++) k.quad(glowMat(), 0xffe9c8, x0 + (w * (i + 0.5)) / n, y1 - 0.012, -deep * 0.42, 0.16, 0.16, 0, undefined, PI / 2);
  }

  private block(c: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
    this.k.box(shopLit(), c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
  }

  /** A shelf along the back wall with a thin line of light under its lip. */
  private shelf(c: number, x0: number, x1: number, y: number, deep: number, out = 0.32): void {
    this.block(c, x0, x1, y - 0.035, y, -deep, -deep + out);
    this.k.quad(glowMat(), 0xffdfae, (x0 + x1) / 2, y - 0.045, -deep + out + 0.002, x1 - x0, 0.016);
  }

  /** A wall of lit shelves of bags and hats without a window before it: behind a counter. The back is at -deep. */
  shelves(x0: number, x1: number, y0: number, y1: number, deep: number, look: Look): void {
    const m = shopLit();
    this.k.painted(washed(x1 - x0, y1 - y0, look.wall), m, (x0 + x1) / 2, (y0 + y1) / 2, -deep);
    for (const x of [x0, x1]) this.block(look.shelf ?? 0x3a2e26, x - 0.05, x + 0.05, y0, y1, -deep, -deep + 0.4);
    this.block(look.shelf ?? 0x3a2e26, x0 - 0.05, x1 + 0.05, y1, y1 + 0.1, -deep, -deep + 0.44);
    for (let y = y0 + 1.25; y < y1 - 0.4; y += 0.55) {
      this.shelf(look.shelf ?? 0x3a2e26, x0 + 0.05, x1 - 0.05, y, deep);
      const n = Math.floor((x1 - x0) / 0.5);
      for (let i = 0; i < n; i++) this.put('bag', x0 + ((x1 - x0) * (i + 0.5)) / n, y, -deep + 0.17, (this.next() - 0.5) * 0.4, look.tints[Math.floor(this.next() * look.tints.length)], 1.05);
    }
  }

  /** What the shop sells, between x0 and x1; `door` is the half width kept clear in the middle (0: no door). */
  dress(look: Look, x0: number, x1: number, y0: number, y1: number, deep: number, door: number): void {
    const { k } = this;
    const tint = (i: number) => look.tints[((i % look.tints.length) + look.tints.length) % look.tints.length];
    const any = () => tint(Math.floor(this.next() * look.tints.length));
    const wood = look.shelf ?? 0x3a2e26;
    const mid = (x0 + x1) / 2;
    /** The windows either side of the door (or the whole width): each [from, to]. */
    const sides: [number, number][] = door ? [[x0, mid - door], [mid + door, x1]] : [[x0, x1]];
    const model = (x: number, z: number, y: number, i: number, kind: 'gown' | 'frock' | 'suit') => {
      const turn = ((i % 3) - 1) * 0.34;
      this.put('figure', x, y, z, turn, 0xe9e4da);
      if (kind === 'suit') {
        this.put('top', x, y, z, turn, tint(i));
        this.put('trousers', x, y, z, turn, tint(i + 2));
      } else this.put(kind, x, y, z, turn, tint(i));
    };
    const spread = (a: number, e: number, step: number) => {
      const n = Math.max(1, Math.floor((e - a) / step));
      return Array.from({ length: n }, (_, i) => a + ((e - a) * (i + 0.5)) / n);
    };
    const each = (f: (a: number, e: number, i: number) => void) => sides.forEach(([a, e], i) => f(a, e, i));
    const back = -deep + 0.17;

    if (look.show === 'bags') {
      for (const y of [y0 + 0.75, y0 + 1.3, y0 + 1.85, y0 + 2.4]) {
        if (y > y1 - 0.4) continue;
        this.shelf(wood, x0 + 0.06, x1 - 0.06, y, deep);
        for (const x of spread(x0 + 0.1, x1 - 0.1, 0.52)) this.put('bag', x, y, back, (this.next() - 0.5) * 0.4, any(), 1.05);
      }
      each((a, e, i) => {
        const w = e - a;
        if (i % 2) model(a + w * 0.3, -0.62, y0 + 0.06, i + 1, 'frock');
        else {
          this.block(0xe9e2d4, a + w * 0.12, a + w * 0.46, y0, y0 + 0.95, -0.75, -0.4);
          this.put('bag', a + w * 0.29, y0 + 0.95, -0.57, 0.3, tint(0), 1.7);
        }
        this.block(0xe9e2d4, a + w * 0.56, a + w * 0.92, y0, y0 + 0.6, -0.62, -0.26);
        this.put('bag', a + w * 0.74, y0 + 0.6, -0.44, -0.25, tint(i + 1), 1.75);
      });
    } else if (look.show === 'gowns') {
      // panels of cloth on the wall, a rail of dresses between them
      for (const [i, x] of spread(x0 + 0.05, x1 - 0.05, 0.62).entries()) this.block(i % 2 ? look.wall : wood, x - 0.27, x + 0.27, y0, y1 - 0.05, -deep, -deep + 0.04 + (i % 2) * 0.03);
      each((a, e, i) => {
        const w = e - a;
        this.block(0xf2ece2, a, e, y0, y0 + 0.1, -deep * 0.92, -0.08);
        model(a + w * 0.33, -0.62, y0 + 0.1, i, 'gown');
        this.block(wood, a + w * 0.68, a + w * 0.94, y0 + 0.1, y0 + 0.85, -0.6, -0.34);
        this.put('bag', a + w * 0.81, y0 + 0.85, -0.47, -0.3, tint(i + 2), 1.4);
        this.put('shirt', a + w * 0.78, y0 + 2.3, -deep + 0.2, 0, tint(i + 1), 1.15);
      });
    } else if (look.show === 'clothes') {
      this.block(wood, x0 + 0.08, x1 - 0.08, y0 + 1.72, y0 + 1.75, -deep + 0.27, -deep + 0.3);
      for (const x of spread(x0 + 0.12, x1 - 0.12, 0.17)) this.put('shirt', x, y0 + 1.7, -deep + 0.29, 1.2 + this.next() * 0.3, any());
      this.shelf(wood, x0 + 0.06, x1 - 0.06, y0 + 2.05, deep, 0.34);
      for (const x of spread(x0 + 0.1, x1 - 0.1, 0.46)) for (let n = 0, c = any(); n < 3; n++) this.put('carton', x, y0 + 2.05 + n * 0.07, back, 0, c, 0.62);
      each((a, e, i) => {
        const w = e - a;
        this.block(0xe9e2d6, a, e, y0, y0 + 0.08, -0.95, -0.08);
        model(a + w * 0.3, -0.6, y0 + 0.08, i, i % 2 ? 'frock' : 'suit');
        if (w > 1.2) model(a + w * 0.74, -0.42, y0 + 0.08, i + 1, 'suit');
      });
    } else if (look.show === 'shoes') {
      for (let y = y0 + 0.55, n = 0; y < Math.min(y1 - 0.35, y0 + 2.7); y += 0.4, n++) {
        this.shelf(wood, x0 + 0.06, x1 - 0.06, y, deep, 0.3);
        for (const x of spread(x0 + 0.1, x1 - 0.1, 0.42)) {
          const c = any();
          this.put('upper', x, y, back, 0.5 + (n % 2) * 0.2, c, 1.1);
          this.put('sole', x, y, back, 0.5 + (n % 2) * 0.2, 0xffffff, 1.1);
        }
      }
      each((a, e, i) => {
        const w = e - a;
        for (const [at, high] of [[0.25, 0.85], [0.58, 0.5], [0.86, 0.68]] as const) {
          this.block(0xe9e2d6, a + w * at - 0.19, a + w * at + 0.19, y0, y0 + high, -0.72, -0.34);
          const c = tint(i * 3 + Math.round(at * 10));
          this.put('upper', a + w * at, y0 + high, -0.53, 0.35, c, 1.9);
          this.put('sole', a + w * at, y0 + high, -0.53, 0.35, 0xffffff, 1.9);
        }
      });
    } else if (look.show === 'jewels') {
      // three lit niches in the wall, and steps of velvet at the glass
      for (const x of spread(x0 + 0.1, x1 - 0.1, 0.75)) {
        this.block(0xf6efe0, x - 0.24, x + 0.24, y0 + 1.25, y0 + 2.1, -deep, -deep + 0.03);
        this.block(wood, x - 0.28, x + 0.28, y0 + 1.19, y0 + 1.25, -deep, -deep + 0.3);
        this.put('bust', x, y0 + 1.25, back, 0, tint(1), 1.5);
      }
      each((a, e, i) => {
        for (const [n, h] of [0.78, 0.98, 1.18].entries()) this.block(tint(0), a + 0.06, e - 0.06, y0, y0 + h, -0.42 - n * 0.27, -0.16 - n * 0.27);
        for (const x of spread(a + 0.08, e - 0.08, 0.2)) this.put('jewel', x, y0 + 0.78, -0.29, 0, 0xffffff, 1.9);
        for (const x of spread(a + 0.08, e - 0.08, 0.34)) this.put('jewel', x, y0 + 0.98, -0.56, 0, 0xfff0c8, 2.3);
        for (const [n, x] of spread(a + 0.08, e - 0.08, 0.5).entries()) this.put('bust', x, y0 + 1.18, -0.83, (n - i) * 0.25, n % 2 ? tint(1) : 0x3a3439, 1.35);
      });
    } else if (look.show === 'phones') {
      // a wide screen with a morning on it
      const wide = Math.min(3, (x1 - x0) * 0.68);
      const view = new THREE.PlaneGeometry(wide, 1.35, 1, 5);
      const c: number[] = [];
      for (let i = 0; i < 6; i++) {
        const q = new THREE.Color([0xffd9a0, 0xf6a07a, 0xc86a98, 0x5a4aa8, 0x2a3a8a, 0x18204e][5 - i]);
        for (let n = 0; n < 2; n++) c.push(q.r, q.g, q.b);
      }
      view.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      this.k.box(shopLit(), 0x1a1b1d, mid, y0 + 2, -deep + 0.03, wide + 0.08, 1.43, 0.04);
      this.k.painted(view, glowMat(), mid, y0 + 2, -deep + 0.055);
      each((a, e, i) => {
        this.block(0xc89a62, a + 0.08, e - 0.08, y0 + 0.78, y0 + 0.85, -deep + 0.25, -0.25);
        for (const x of [a + 0.2, e - 0.2]) for (const z of [-deep + 0.35, -0.35]) this.block(0xb0855a, x - 0.04, x + 0.04, y0, y0 + 0.78, z - 0.04, z + 0.04);
        for (const [n, x] of spread(a + 0.1, e - 0.1, 0.27).entries()) for (const z of [-0.42, -0.78]) this.put('phone', x, y0 + 0.85, z, 0, [0x7fb6ff, 0xf5f7fa, 0xffc48a, 0xa8e0c0][(n + i + (z < -0.5 ? 1 : 0)) % 4], 1.25);
      });
    } else if (look.show === 'dining') {
      // the bar wall: bottles in front of an amber light, and a table laid at the window
      this.k.quad(glowMat(), 0x8a4a1c, mid, y0 + 1.75, -deep + 0.02, x1 - x0 - 0.3, 1.5);
      for (const y of [y0 + 1.05, y0 + 1.55, y0 + 2.05]) {
        this.shelf(wood, x0 + 0.15, x1 - 0.15, y, deep, 0.24);
        for (const x of spread(x0 + 0.2, x1 - 0.2, 0.135)) if (this.next() > 0.12) this.put('bottle', x, y, -deep + 0.13, 0, [0x7a3a12, 0x1f5a34, 0xd8b45a, 0xc8d8dc, 0x5a1420, 0xe8e2d0][Math.floor(this.next() * 6)], 1.15);
      }
      this.block(wood, x0, x1, y0, y0 + 0.95, -deep, -deep + 0.3);
      each((a, e, i) => {
        const x = (a + e) / 2;
        k.cyl(shopLit(), 0xf4efe4, x, y0 + 0.74, -0.6, 0.42, 0.42, 0.04, 20);
        k.cyl(shopLit(), 0xe6dfd0, x, y0 + 0.5, -0.6, 0.42, 0.47, 0.46, 14);
        k.cyl(shopLit(), 0x2a2420, x, y0 + 0.14, -0.6, 0.05, 0.22, 0.28, 10);
        for (const s of [-1, 1]) this.put('plate', x + s * 0.22, y0 + 0.76, -0.55, 0, tint(i + (s > 0 ? 1 : 0)), 1.15);
        this.put('bottle', x + 0.03, y0 + 0.76, -0.76, 0, 0x2a4a2a, 0.95);
        k.cyl(glowMat(), 0xffc46a, x, y0 + 0.81, -0.42, 0.028, 0.028, 0.08, 8);
        k.cyl(shopLit(), 0x2a2420, x, y1 - 0.35, -0.6, 0.012, 0.012, 0.7, 5);
        k.cyl(glowMat(), 0xffcf86, x, y1 - 0.78, -0.6, 0.1, 0.17, 0.18, 14);
      });
    } else if (look.show === 'counter') {
      // a place to eat on foot: menus over the back, a counter with its glass case, and somebody behind it
      const [cx0, cx1] = [x0 + 0.1, x1 - 0.1];
      this.block(wood, cx0, cx1, y0, y0 + 0.95, -0.62, -0.18);
      this.block(tint(0), cx0, cx1, y0 + 0.2, y0 + 0.75, -0.18, -0.165);
      this.block(0xdedad2, cx0 - 0.03, cx1 + 0.03, y0 + 0.95, y0 + 1, -0.68, -0.12);
      for (const x of spread(cx0, cx1, 0.36)) {
        this.put('plate', x, y0 + 1, -0.42, 0, any(), 1.15);
        if (this.next() > 0.6) this.put('bottle', x + 0.14, y0 + 1, -0.56, 0, any(), 0.8);
      }
      k.quad(glassMat(), 0xffffff, mid, y0 + 1.22, -0.2, cx1 - cx0, 0.42, 0, undefined, -0.25);
      // the boards with what there is and what it costs, each with a picture of its dish
      const n = Math.max(2, Math.round((x1 - x0) / 1.9));
      for (let i = 0; i < n; i++) {
        const at = x0 + ((x1 - x0) * (i + 0.5)) / n;
        const w = (x1 - x0) / n - 0.16;
        const z = -deep + 0.09;
        this.block(0x191716, at - w / 2, at + w / 2, y0 + 1.95, y0 + 2.85, -deep, -deep + 0.08);
        k.quad(glowMat(), tint(0), at, y0 + 2.76, z, w - 0.08, 0.1);
        for (let q = 0; q < 5; q++) {
          const long = w * (0.26 + 0.14 * this.next());
          k.quad(glowMat(), 0xe6dfd0, at - w / 2 + 0.08 + long / 2, y0 + 2.62 - q * 0.13, z, long, 0.034);
          k.quad(glowMat(), 0xd8b060, at + w * 0.07, y0 + 2.62 - q * 0.13, z, 0.1, 0.034);
        }
        k.add(new THREE.CircleGeometry(0.25, 18), glowMat(), 0xd8d2c6, at + w * 0.32, y0 + 2.34, z);
        k.add(new THREE.CircleGeometry(0.17, 14), glowMat(), tint(i + 1), at + w * 0.32, y0 + 2.34, z + 0.004);
        k.add(new THREE.CircleGeometry(0.09, 10), glowMat(), tint(i + 2), at + w * 0.32 + 0.03, y0 + 2.36, z + 0.008);
      }
      this.shelf(0xb8b8b8, x0 + 0.1, x1 - 0.1, y0 + 1.35, deep, 0.2);
      for (const x of spread(x0 + 0.15, x1 - 0.15, 0.24)) this.put('carton', x, y0 + 1.35, -deep + 0.1, 0, any(), 0.55);
    } else {
      // tickets: a desk under a row of posters
      for (const [i, x] of spread(x0 + 0.1, x1 - 0.1, 0.95).entries()) {
        this.block(0xe2b653, x - 0.36, x + 0.36, y0 + 1.15, y0 + 2.25, -deep, -deep + 0.03);
        this.k.quad(glowMat(), tint(i), x, y0 + 1.7, -deep + 0.035, 0.64, 1.02);
        this.k.quad(glowMat(), tint(i + 1), x, y0 + 1.86, -deep + 0.04, 0.4, 0.42);
        this.k.quad(glowMat(), 0xf4ead0, x, y0 + 1.36, -deep + 0.04, 0.46, 0.09);
      }
      this.block(wood, x0 + 0.1, x1 - 0.1, y0, y0 + 1.02, -0.62, -0.2);
      this.block(0xe2b653, x0 + 0.06, x1 - 0.06, y0 + 1.02, y0 + 1.06, -0.68, -0.14);
    }
  }

  /** A pane from x0 to x1 and y0 to y1 at z. */
  pane(x0: number, x1: number, y0: number, y1: number, z = 0): void {
    this.k.quad(glassMat(), 0xffffff, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0);
  }

  /** A pair of glass doors in a metal frame, 2 * half wide, standing at z, with their pulls. */
  doors(x: number, half: number, top: number, metal: number, z = 0): void {
    const { k } = this;
    const m = vcMat(0.35, 0.6);
    for (const s of [-1, 1]) {
      k.box(m, metal, x + s * half, top / 2, z, 0.08, top, 0.1);
      k.box(m, metal, x + s * 0.035, top / 2, z, 0.045, top - 0.05, 0.05);
      k.box(m, metal, x + (s * half) / 2, 0.08, z, half - 0.06, 0.16, 0.05);
      k.cyl(m, 0xe0dccf, x + s * 0.13, 1.12, z + 0.06, 0.016, 0.016, 0.75, 8);
      for (const y of [0.8, 1.44]) k.box(m, 0xe0dccf, x + s * 0.13, y, z + 0.035, 0.025, 0.025, 0.05);
    }
    k.box(m, metal, x, top, z, half * 2 + 0.08, 0.08, 0.1);
    this.pane(x - half, x + half, 0.16, top - 0.04, z);
  }

  /** Call before the kit's own flush: what there are only a few of goes into its meshes, everything else is drawn once a kind. */
  flush(parent: THREE.Object3D): void {
    const tint = new THREE.Color();
    for (const [name, list] of this.lists) {
      const one = GOODS[name]();
      if (one.getAttribute('position').count * list.length < 6000) {
        this.k.at(0, 0, 0, 0, () => {
          for (const p of list) {
            const g = one.clone().applyMatrix4(p.m);
            const c = g.getAttribute('color');
            tint.setHex(p.c);
            for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * tint.r, c.getY(i) * tint.g, c.getZ(i) * tint.b);
            if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(c.count * 2), 2));
            if (!g.index) g.setIndex(Array.from({ length: c.count }, (_, i) => i));
            this.k.painted(g, shopLit(), 0, 0, 0);
          }
        });
        one.dispose();
        continue;
      }
      const o = new THREE.InstancedMesh(one, shopLit(), list.length);
      list.forEach((p, i) => (o.setMatrixAt(i, p.m), o.setColorAt(i, tint.setHex(p.c))));
      o.computeBoundingSphere();
      o.castShadow = o.receiveShadow = false;
      o.name = `window ${name}`;
      parent.add(o);
    }
    this.lists.clear();
  }
}
