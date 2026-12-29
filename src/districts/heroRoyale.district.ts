// The Casino Royale row at true size, by hand: the painted Victorian houses between Harrah's and the Venetian's library. North to south: Walgreens with
// Denny's upstairs, the stone front that was White Castle (shut in March 2026, its windows papered), the green house with the lantern, the blue house with
// the tower and the tall CASINO ROYALE sign, the round house with the cone, the pink house with Outback, the copper dome, the copper-roofed corner
// entrance; then McDonald's behind its single golden arch. Numbers: heroRoyalePlan.ts; the signs: heroRoyaleArt.ts. Lab entry: `?district=heroRoyale`.
//
// Every lit door sells something (press F). The casino's two real ways in are DOORS in the plan, for the room behind them. The screens are one list
// (placeKit.ts `boards`), each its own art and a page more (MORE).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/frontageCatalogs';
import '../world/northBCatalogs';
import '../world/showcaseStores';
import { Beams, lid, lit, mesh, picture, std, walls } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import * as art from './heroRoyaleArt.ts';
import { ARCH, CORNER, DOME, FRONT, GARAGE, HOUSES, MCDONALDS, MCDONALDS_H, ORIGIN, ROOMS, ROOMS_H, ROYALE, ROYALE_H, SIDE, SITE, at, face } from './heroRoyalePlan.ts';
import type { Face } from './heroRoyalePlan.ts';
import { SERIF, show } from './ledArt.ts';
import type { LedPage } from './ledBoards.ts';
import { clearing } from './laneClear.ts';
import { Sheet, boards, glass, panels, shop } from './placeKit.ts';
import type { Board, Cell, Glass, Paint, V3 } from './placeKit.ts';
import { clearSolid, local, raiseDistrict, windows } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import type { Ring } from './rowKit.ts';

const PX = 30;
const GLASS_PX = 34;
/** What each screen shows after its own art. */
const MORE: Record<string, readonly LedPage[]> = {
  'casino-royale-tower': [show({ bg: ['#1f4aa8', '#0a1238'], art: 'cards', head: ['CASINO', 'ROYALE'], sub: 'ON THE STRIP', color: '#ffe066', font: SERIF, move: 'sparkle', change: 'wipe' })],
  'casino-royale-corner': [show({ bg: ['#7a1f8a', '#1a0628'], art: 'cocktail', ink: '#ffd0f4', head: ['COLD', 'DRINKS'], sub: 'AT THE BAR', move: 'drift', change: 'blocks' })],
};
const CREAM = 0xf6f1e6;

interface Kit {
  signs: Sheet;
  street: Sheet;
  screens: Board[];
  siding: THREE.CanvasTexture;
  trim: THREE.MeshStandardMaterial;
  slate: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  patina: THREE.MeshStandardMaterial;
  wine: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  tan: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  bulb: THREE.MeshStandardMaterial;
  paints: Map<number, THREE.MeshStandardMaterial>;
}
const kits = new WeakMap<DistrictBuilder, Kit>();
function kitOf(b: DistrictBuilder): Kit {
  let k = kits.get(b);
  if (!k) {
    const siding = picture(b, 64, 256, (g) => {
      for (let i = 0; i < 12; i++) {
        const y = (i * 256) / 12;
        const s = g.createLinearGradient(0, y, 0, y + 256 / 12);
        s.addColorStop(0, '#ffffff');
        s.addColorStop(0.8, '#ececec');
        s.addColorStop(1, '#8e8e8e');
        g.fillStyle = s;
        g.fillRect(0, y, 64, 256 / 12);
      }
    });
    const shingles = picture(b, 256, 256, (g) => {
      for (let j = 0; j < 12; j++) for (let i = -1; i < 12; i++) {
        const t = 200 + Math.floor(b.rand() * 55);
        g.fillStyle = `rgb(${t},${t},${t})`;
        g.fillRect(((i + (j % 2) * 0.5) * 256) / 12, (j * 256) / 12, 256 / 12 - 1, 256 / 12 - 2);
      }
    });
    const seams = picture(b, 128, 8, (g) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 128, 8);
      g.fillStyle = '#9a9a9a';
      for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 4, 8);
    });
    // roofs are floodlit dimly, so the row still stands out against the sky at night
    const over = (map: THREE.Texture, color: number, night: number, more: THREE.MeshStandardMaterialParameters = {}) => lit(b, { map, color, emissive: color, emissiveMap: map, side: THREE.DoubleSide, roughness: 0.85, ...more }, 0, night);
    k = {
      signs: new Sheet(b, 2048, false),
      street: new Sheet(b, 2048, true),
      screens: [],
      siding,
      trim: lit(b, { color: CREAM, emissive: 0xffe2b0, roughness: 0.7 }, 0, 0.3),
      slate: over(shingles, 0x565760, 0.18),
      copper: over(seams, 0xb5693a, 0.55, { roughness: 0.42, metalness: 0.45 }),
      patina: over(seams, 0x57a285, 0.3, { roughness: 0.6 }),
      wine: over(shingles, 0x6e2c2a, 0.25),
      stone: panels(b, { base: '#d9cdb8', joint: 'rgba(120,104,84,0.55)', night: '#6a5a44', cols: 7, rows: 14, vary: 0.34, lamp: 0.6 }),
      brick: panels(b, { base: '#7c5648', joint: 'rgba(200,180,160,0.35)', night: '#2e201a', cols: 6, rows: 16, vary: 0.2, lamp: 0.4 }),
      tan: windows(b, { wall: '#cdb491', night: '#3c3022', glass: '#4b5a66', room: '#ffd698', cols: 4, rows: 4, w: 0.36, h: 0.46, band: '#b79c78' }, 0.7, 0.3),
      dark: std(b, { color: 0x2a2a2d, roughness: 0.6, metalness: 0.3 }),
      roof: std(b, { color: 0x9a948a, roughness: 0.95 }),
      bulb: lit(b, { color: 0xfff0cc, emissive: 0xffd890 }, 0.15, 1.7),
      paints: new Map(),
    };
    kits.set(b, k);
  }
  return k;
}
/** Painted clapboard of a colour. */
function paintOf(b: DistrictBuilder, k: Kit, color: number): THREE.MeshStandardMaterial {
  let m = k.paints.get(color);
  if (!m) k.paints.set(color, (m = lit(b, { map: k.siding, color, emissive: color, emissiveMap: k.siding, roughness: 0.82, side: THREE.DoubleSide }, 0, 0.34)));
  return m;
}

/** Everything on one straight stretch of front, in its own numbers: t along it to the right as seen from the street, y up, `out` towards the street. */
class Front {
  readonly m: THREE.Matrix4;
  readonly b: DistrictBuilder;
  readonly k: Kit;
  readonly f: Face;

  constructor(b: DistrictBuilder, k: Kit, f: Face) {
    this.b = b;
    this.k = k;
    this.f = f;
    this.m = new THREE.Matrix4().makeBasis(new THREE.Vector3(f.ux, 0, f.uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-f.uz, 0, f.ux)).setPosition(f.x - ORIGIN.x, 0, f.z - ORIGIN.z);
  }

  p(t: number, y: number, out: number): THREE.Vector3 {
    return new THREE.Vector3(t, y, out).applyMatrix4(this.m);
  }
  v(t: number, y: number, out: number): V3 {
    const q = this.p(t, y, out);
    return [q.x, q.y, q.z];
  }
  add(g: THREE.BufferGeometry, m: THREE.Material): void {
    mesh(this.b, g.applyMatrix4(this.m), m);
  }
  box(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, m: THREE.Material): void {
    this.add(new THREE.BoxGeometry(t1 - t0, y1 - y0, o1 - o0).translate((t0 + t1) / 2, (y0 + y1) / 2, (o0 + o1) / 2), m);
  }
  /** Flat faces by their corners (any number, fanned), with the picture laid on in metres: `per` metres a picture. */
  faces(list: readonly (readonly V3[])[], m: THREE.Material, per: number): void {
    const pos: number[] = [];
    const uv: number[] = [];
    for (const ps of list) {
      const a = new THREE.Vector3(...ps[0]);
      const n = new THREE.Vector3().crossVectors(new THREE.Vector3(...ps[1]).sub(a), new THREE.Vector3(...ps[ps.length - 1]).sub(a)).normalize();
      const side = Math.abs(n.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(n).normalize();
      const up = n.clone().cross(side);
      const put = (q: V3) => {
        const d = new THREE.Vector3(...q);
        pos.push(...q);
        uv.push(d.dot(side) / per, d.dot(up) / per);
      };
      for (let i = 1; i < ps.length - 1; i++) for (const q of [ps[0], ps[i], ps[i + 1]]) put(q);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    this.add(g, m);
  }
  /** A clapboard wall of any outline, [t, y] counted anticlockwise as seen from the street. */
  wall(pts: readonly (readonly [number, number])[], out: number, color: number): void {
    this.faces([pts.map(([t, y]) => [t, y, out] as const)], paintOf(this.b, this.k, color), 2.4);
  }
  quad(s: Sheet, c: Cell, t0: number, t1: number, y0: number, y1: number, out: number): void {
    s.quad(c, this.v(t0, y1, out), this.v(t1, y1, out), this.v(t1, y0, out), this.v(t0, y0, out));
  }
  sign(p: Paint, t0: number, t1: number, y0: number, y1: number, out: number, px = PX): void {
    this.quad(this.k.signs, this.k.signs.cell((t1 - t0) * px, (y1 - y0) * px, p), t0, t1, y0, y1, out);
  }
  screen(id: string, p: Paint, t0: number, t1: number, y0: number, y1: number, out: number, px = PX): void {
    this.k.screens.push({ id, art: this.k.signs.cell((t1 - t0) * px, (y1 - y0) * px, p), tl: this.v(t0, y1, out), tr: this.v(t1, y1, out), br: this.v(t1, y0, out), bl: this.v(t0, y0, out) });
  }
  sash(t0: number, t1: number, y0: number, y1: number, out: number, lamp: boolean): void {
    this.quad(this.k.street, this.k.street.cell((t1 - t0) * 26, (y1 - y0) * 26, art.sash(lamp)), t0, t1, y0, y1, out);
    this.box(t0 - 0.12, t1 + 0.12, y1, y1 + 0.22, out - 0.05, out + 0.16, this.k.trim);
    this.box(t0 - 0.12, t1 + 0.12, y0 - 0.16, y0, out - 0.05, out + 0.2, this.k.trim);
  }
  shopWindow(t0: number, t1: number, y0: number, y1: number, out: number, g: Omit<Glass, 'metres' | 'tall'>): void {
    this.quad(this.k.street, this.k.street.cell((t1 - t0) * GLASS_PX, (y1 - y0) * GLASS_PX, glass({ ...g, metres: t1 - t0, tall: y1 - y0 })), t0, t1, y0, y1, out);
  }
  /** Corner boards, floor lines and the like: upright and level white boards. */
  boards(ts: readonly number[], ys: readonly number[], t0: number, t1: number, y0: number, y1: number, out: number): void {
    for (const t of ts) this.box(t - 0.13, t + 0.13, y0, y1, out - 0.05, out + 0.1, this.k.trim);
    for (const y of ys) this.box(t0, t1, y - 0.12, y + 0.12, out - 0.05, out + 0.12, this.k.trim);
  }
  /** A cornice with its brackets. */
  cornice(t0: number, t1: number, y: number, out: number, deep = 0.7, step = 1.5): void {
    this.box(t0, t1, y - 0.18, y + 0.14, out, out + deep, this.k.trim);
    const n = Math.max(1, Math.round((t1 - t0) / step));
    for (let i = 0; i <= n; i++) {
      const t = t0 + 0.12 + ((t1 - t0 - 0.24) * i) / n;
      this.box(t - 0.1, t + 0.1, y - 0.75, y - 0.18, out, out + deep * 0.55, this.k.trim);
      this.box(t - 0.1, t + 0.1, y - 0.42, y - 0.18, out, out + deep * 0.9, this.k.trim);
    }
  }
  /** A roof whose ridge runs back from the street, its gable end clapboard with white boards along the slope. */
  gable(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, color: number): void {
    const c = (t0 + t1) / 2;
    const over = 0.5;
    const drop = ((y1 - y0) * over) / ((t1 - t0) / 2);
    this.wall([[t0, y0], [t1, y0], [c, y1]], o1, color);
    this.faces([
      [[t0 - over, y0 - drop, o1 + over], [c, y1, o1 + over], [c, y1, o0], [t0 - over, y0 - drop, o0]],
      [[c, y1, o1 + over], [t1 + over, y0 - drop, o1 + over], [t1 + over, y0 - drop, o0], [c, y1, o0]],
    ], this.k.slate, 2.6);
    const edge = new Beams();
    for (const s of [-1, 1]) edge.add(this.p(c + s * ((t1 - t0) / 2 + over), y0 - drop - 0.1, o1 + over), this.p(c, y1 - 0.06, o1 + over), 0.32);
    edge.build(this.b, this.k.trim);
  }
  /** A string of bulbs. */
  bulbs(glow: Glow, a: V3, c: V3, step = 0.75): void {
    const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) / step));
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      const q = this.p(a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s, a[2] + (c[2] - a[2]) * s);
      glow.point(q.x, q.y, q.z, WARM);
    }
  }
  /** Where the player stands at a door here, world metres. */
  door(t: number, out: number): [number, number] {
    return at(this.f, t, out);
  }
}
const WARM = new THREE.Color(0xffd08a);

/** A round or many-sided wall or roof about an upright axis, in the district's own numbers. Flat faces when `flat`. */
function drum(b: DistrictBuilder, x: number, z: number, r0: number, r1: number, y0: number, y1: number, sides: number, m: THREE.Material, turn = 0, flat = true, per = 2.4): void {
  let g: THREE.BufferGeometry = new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1, true);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const round = Math.max(1, Math.round((Math.PI * 2 * Math.max(r0, r1)) / per));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * round, (uv.getY(i) * Math.hypot(y1 - y0, r0 - r1)) / per);
  if (flat) {
    g = g.toNonIndexed();
    g.computeVertexNormals();
  }
  mesh(b, g, m, x, (y0 + y1) / 2, z).rotation.y = turn;
}
function dish(b: DistrictBuilder, x: number, z: number, r: number, y: number, h: number, sides: number, m: THREE.Material, turn = 0): void {
  mesh(b, new THREE.CylinderGeometry(r, r, h, sides), m, x, y, z).rotation.y = turn;
}
function turned(b: DistrictBuilder, x: number, z: number, prof: readonly (readonly [number, number])[], m: THREE.Material, seams: number, sides = 32): void {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * seams);
  mesh(b, g, m, x, 0, z);
}
const inRing = (ring: Ring) => local(ring, ORIGIN);

// ---- the buildings behind the fronts ---------------------------------------------------------------------------------------------------------------

function* shells(b: DistrictBuilder): Generator<string> {
  const k = kitOf(b);
  walls(b, inRing(ROYALE), 0, ROYALE_H, k.tan, 14, 13.6);
  lid(b, inRing(ROYALE), ROYALE_H, k.roof);
  for (const r of ROOMS) {
    walls(b, inRing(r), ROYALE_H, ROOMS_H, k.tan, 14, 13.6);
    lid(b, inRing(r), ROOMS_H, k.roof);
  }
  clearSolid(b, ROYALE, ORIGIN, 0, ROYALE_H, [], 1.2);
  for (const r of ROOMS) clearSolid(b, r, ORIGIN, ROYALE_H, ROOMS_H, [], 3);
  yield 'royale walls';
  const deck = windows(b, { wall: '#b9ad9a', night: '#4a4234', glass: '#23221f', room: '#d8b884', cols: 2, rows: 4, w: 0.9, h: 0.5 }, 0.7, 0.8);
  walls(b, inRing(GARAGE), 0, 16, deck, 9, 12.8);
  lid(b, inRing(GARAGE), 16, k.roof);
  clearSolid(b, GARAGE, ORIGIN, 0, 16, [], 3);
  yield 'royale garage';
}

// ---- Walgreens and Denny's, the stone front, the green house -----------------------------------------------------------------------------------------

function* northEnd(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const f = new Front(b, k, face(FRONT));
  const red = lit(b, { color: 0xc01a26, emissive: 0xff2a30, roughness: 0.5 }, 0.04, 0.5);
  const [d0, d1] = HOUSES.dennys;
  // two floors of glass in a red steel frame
  f.box(d0, d1, 0, 11.8, 0.02, 0.25, k.dark);
  for (const t of [d0 + 0.2, d1 - 0.2]) f.box(t - 0.22, t + 0.22, 0, 12, 0.2, 0.75, red);
  for (const y of [11.8, 6.1]) f.box(d0, d1, y - 0.2, y + 0.2, 0.2, 0.75, red);
  f.shopWindow(d0 + 0.5, d1 - 0.5, 0.05, 4.4, 0.3, { goods: 'shelves', door: 0.3, room: '#fff6e4', paint: ['#d8232f', '#2f7ab0', '#e8e2d6', '#3a9a5a', '#e0a030'] });
  f.shopWindow(d0 + 0.5, d1 - 0.5, 6.5, 11.4, 0.3, { goods: 'tables', room: '#ffe0a0', paint: ['#a8202a', '#c84a2a'] });
  f.sign(art.walgreens, d0 + 0.5, d1 - 0.5, 4.5, 5.8, 0.42);
  f.sign(art.dennysBand, d0 + 0.5, d1 - 0.5, 11, 12.2, 0.8, 26);
  // Walgreens again round the corner, to whoever walks down from the Venetian
  const n = new Front(b, k, face({ from: [98.82, -687.92], to: FRONT.from }));
  n.box(12, 23, 0, 11.8, 0.02, 0.25, k.dark);
  n.shopWindow(12.4, 22.6, 0.05, 4.4, 0.3, { goods: 'shelves', room: '#fff6e4', paint: ['#d8232f', '#2f7ab0', '#e8e2d6', '#3a9a5a'] });
  n.shopWindow(12.4, 22.6, 6.5, 11.4, 0.3, { goods: 'tables', room: '#ffe0a0', paint: ['#a8202a', '#c84a2a'] });
  n.sign(art.walgreens, 14, 22, 4.5, 5.8, 0.42);
  // the stone pylon with the yellow lozenge on top
  f.box(d0 + 0.3, d0 + 1.7, 0, 17.6, -1.2, 0.2, k.stone);
  f.box(d0 + 0.6, d0 + 7.6, 17.7, 21.5, -0.9, -0.1, std(b, { color: 0xc8781a, roughness: 0.6 }));
  f.sign(art.dennys, d0 - 0.4, d0 + 8.4, 17.3, 21.9, 0.02);
  const back = k.signs.cell(8.8 * 20, 4.6 * 20, art.dennys);
  k.signs.quad(back, f.v(d0 + 8.4, 21.9, -1), f.v(d0 - 0.4, 21.9, -1), f.v(d0 - 0.4, 17.3, -1), f.v(d0 + 8.4, 17.3, -1));
  const legs = new Beams();
  for (const t of [d0 + 3.6, d0 + 6.4]) legs.add(f.p(t, 11.2, -0.5), f.p(t, 17.8, -0.5), 0.3);
  legs.build(b, k.dark);
  shop(b, ORIGIN, ...f.door(d0 + 3.1, 1.2), 'Walgreens (Casino Royale)', 'sunscreen, smokes and snacks, all night', 'walgreens-polo');
  shop(b, ORIGIN, ...f.door(d0 + 7.4, 1.2), 'Denny’s (Casino Royale)', 'up the stairs: pancakes at any hour', 'showcase-dennys');
  yield 'royale dennys';

  // the stone front, empty since March 2026
  const [s0, s1] = HOUSES.stone;
  f.box(s0, s1, 0, ROYALE_H, 0.02, 0.4, k.stone);
  f.faces([[[s0, ROYALE_H, 0.4], [s1, ROYALE_H, 0.4], [s1, 14.6, -3], [s0, 14.6, -3]]], k.slate, 2.6);
  f.cornice(s0, s1, ROYALE_H, 0.35, 0.5, 2);
  for (const t of [s0 + 1.4, s0 + 5]) f.sash(t, t + 1.7, 7, 9.6, 0.44, false);
  f.box(s0, s1, 4.7, 6, 0.4, 0.65, std(b, { color: 0xefeae0, roughness: 0.8 }));
  f.quad(k.street, k.street.cell((s1 - s0 - 1.4) * 20, 3.8 * 20, art.papered), s0 + 0.7, s1 - 0.7, 0.3, 4.1, 0.44);
  // the green house and its lantern
  const [g0, g1] = HOUSES.green;
  const mint = 0xc4dcc8;
  const moss = std(b, { color: 0x3f6b55, roughness: 0.7 });
  f.wall([[g0, 0], [g1, 0], [g1, 11], [g0, 11]], 0.15, mint);
  f.boards([g0 + 0.15, g1 - 0.15], [5.9, 10.7], g0, g1, 0, 11, 0.15);
  f.faces([[[g0, 11, 0.7], [g1, 11, 0.7], [g1, 15.6, -4.2], [g0, 15.6, -4.2]]], k.slate, 2.6);
  f.box(g0, g1, 10.9, 11.15, 0, 0.75, moss);
  f.sash(g0 + 1, g0 + 3, 6.8, 9.4, 0.2, true);
  f.shopWindow(g0 + 0.5, g0 + 3.6, 0.1, 3.5, 0.22, { goods: 'racks', room: '#ffd6a0' });
  f.faces([[[g0, 3.7, 1.7], [g1, 3.7, 1.7], [g1, 5.6, 0.15], [g0, 5.6, 0.15]]], k.slate, 2.6);
  const tc = f.p(g0 + 5.8, 0, -0.6);
  const cream = k.trim;
  drum(b, tc.x, tc.z, 2.5, 2.5, 3.4, 11, 20, paintOf(b, k, mint), 0, false);
  dish(b, tc.x, tc.z, 2.66, 6, 0.5, 20, cream);
  dish(b, tc.x, tc.z, 2.66, 10.2, 0.9, 20, cream);
  dish(b, tc.x, tc.z, 2.8, 11, 0.3, 20, moss);
  for (const t of [g0 + 4.2, g0 + 6.5]) f.sash(t + 0.1, t + 1.3, 6.7, 9.4, t < g0 + 5 ? 1.55 : 1.85, true);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    const post = mesh(b, new THREE.CylinderGeometry(0.09, 0.11, 3, 8), cream, tc.x + Math.cos(a) * 2.2, 12.6, tc.z + Math.sin(a) * 2.2);
    post.receiveShadow = false;
  }
  drum(b, tc.x, tc.z, 2.25, 2.25, 11.95, 12.1, 20, cream, 0, false);
  drum(b, tc.x, tc.z, 1.3, 1.3, 11, 14, 14, paintOf(b, k, mint), 0, false);
  dish(b, tc.x, tc.z, 2.45, 14.1, 0.4, 20, cream);
  dish(b, tc.x, tc.z, 3, 14.45, 0.35, 20, moss);
  const verdigris = std(b, { color: 0x9fc4b4, roughness: 0.5, metalness: 0.3 });
  turned(b, tc.x, tc.z, [[2.6, 14.6], [2.45, 15.6], [2, 16.7], [1.2, 17.5], [0.75, 17.8]], verdigris, 8, 24);
  drum(b, tc.x, tc.z, 0.7, 0.62, 17.8, 19.4, 8, cream);
  turned(b, tc.x, tc.z, [[0.95, 19.4], [0.85, 19.9], [0.4, 20.5], [0.16, 20.8], [0.1, 22.4], [0, 22.9]], moss, 1, 12);
  f.bulbs(glow, [d0, 12.1, 0.8], [d1, 12.1, 0.8]);
  f.bulbs(glow, [s0, 11.4, 0.9], [g1, 11.2, 0.8]);
  for (let i = 0; i < 14; i++) glow.point(tc.x + Math.cos((i * Math.PI) / 7) * 3, 14.6, tc.z + Math.sin((i * Math.PI) / 7) * 3, WARM);
  yield 'royale green house';
}

// ---- the blue house, its tower, the round house with the cone ----------------------------------------------------------------------------------------------

function* blueHouse(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const f = new Front(b, k, face(FRONT));
  const blue = 0x5b8cc4;
  const eave = 11.4;
  const [b0, b1] = HOUSES.blue;
  const [w0, w1] = HOUSES.tower;
  const [m0, m1] = HOUSES.middle;
  const [c0, c1] = HOUSES.cone;
  f.wall([[b0, 0], [b1, 0], [b1, eave], [b0, eave]], 0.4, blue);
  f.wall([[b1, 0], [c1, 0], [c1, eave], [b1, eave]], 0.15, blue);
  f.gable(b0, b1, eave, 17.8, -11, 0.4, blue);
  f.boards([b0 + 0.13, b0 + 3.6, b0 + 8.8, b1 - 0.13], [5.8, 9.9, eave - 0.2], b0, b1, 0, eave, 0.4);
  f.sash(b0 + 4.8, b0 + 7.6, 6.7, 9.5, 0.45, true);
  f.sash(b0 + 4.9, b0 + 7.5, 12.2, 15, 0.45, true);
  f.cornice(b0 + 3.4, b0 + 9, eave + 0.3, 0.4, 0.8, 1.9);
  // the brick chimney behind it
  f.box(b0 - 0.2, b0 + 1.7, 11, 20.6, -7.2, -5.2, k.brick);
  f.box(b0 - 0.5, b0 + 2, 20.6, 21.2, -7.5, -4.9, k.brick);
  // the mansard over the middle, with its dormer
  f.faces([[[w1 - 1, eave, 0.7], [c0 + 1.5, eave, 0.7], [c0 + 1.5, 17, -4.6], [w1 - 1, 17, -4.6]]], k.slate, 2.6);
  f.gable(m0 + 1.6, m0 + 5, 14.6, 17.4, -5, -0.3, blue);
  f.wall([[m0 + 1.6, 11.6], [m0 + 5, 11.6], [m0 + 5, 14.7], [m0 + 1.6, 14.7]], -0.3, blue);
  f.sash(m0 + 2.1, m0 + 4.5, 12, 14.4, -0.24, true);
  f.cornice(m0, c0 + 1, eave, 0.15, 0.6);
  f.boards([m0 + 0.3, m0 + 6.2], [5.8, 9.9], m0, m1, 0, eave, 0.15);
  f.sash(m0 + 1.9, m0 + 4.7, 6.7, 9.5, 0.2, false);
  yield 'royale blue house';

  // the tower
  const out = 1.25;
  const wall = paintOf(b, k, blue);
  f.box(w0, w1, 5.6, 24.4, -6, out, wall);
  for (const t of [w0 + 0.14, w1 - 0.14]) for (const o of [out - 0.1, -5.9]) f.box(t - 0.18, t + 0.18, 5.6, 24.4, o - 0.05, o + 0.2, k.trim);
  for (const y of [11.6, 17.2, 20.6]) f.box(w0 - 0.06, w1 + 0.06, y - 0.12, y + 0.12, -6.05, out + 0.06, k.trim);
  for (const [t, o] of [[w1 + 0.02, -2.4]] as const) f.box(t, t + 0.06, 21, 23.6, o - 1.2, o + 1.2, k.trim);
  // its eaves on brackets, a round-headed dormer each way, the steep cap
  const cx = (w0 + w1) / 2;
  const cz = (out - 6) / 2;
  const hw = (w1 - w0) / 2;
  const hd = (out + 6) / 2;
  f.box(w0 - 1.3, w1 + 1.3, 24.4, 25.1, -7.3, out + 1.3, k.trim);
  for (let i = 0; i <= 5; i++) {
    const t = w0 + 0.1 + ((w1 - w0 - 0.2) * i) / 5;
    f.box(t - 0.14, t + 0.14, 23.2, 24.4, out, out + 1.05, k.trim);
    f.box(t - 0.14, t + 0.14, 22.4, 23.2, out, out + 0.5, k.trim);
    const o = -5.9 + ((out + 5.8) * i) / 5;
    for (const s of [-1, 1]) f.box(s < 0 ? w0 - 1.05 : w1, s < 0 ? w0 : w1 + 1.05, 23.2, 24.4, o - 0.14, o + 0.14, k.trim);
  }
  const top = 30;
  f.faces([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], i, all) => {
    const [ex, ez] = all[(i + 1) % 4];
    const lo = (x: number, z: number): V3 => [cx + x * (hw + 0.7), 25.1, cz + z * (hd + 0.7)];
    const hi = (x: number, z: number): V3 => [cx + x * 1.1, top, cz + z * 1.1];
    return [lo(ex, ez), lo(sx, sz), hi(sx, sz), hi(ex, ez)];
  }), k.slate, 2.6);
  f.box(cx - 1.35, cx + 1.35, top - 0.1, top + 0.4, cz - 1.35, cz + 1.35, k.trim);
  f.box(cx - 0.95, cx + 0.95, top + 0.4, top + 0.9, cz - 0.95, cz + 0.95, k.trim);
  f.box(cx - 0.6, cx + 0.6, top + 0.9, top + 1.5, cz - 0.6, cz + 0.6, k.trim);
  const sky = std(b, { color: 0x9cc4dc, roughness: 0.5 });
  const hood = (r0: number, r1: number) => {
    const s = new THREE.Shape();
    s.absarc(0, 0, r1, 0, Math.PI, false);
    if (r0) s.absarc(0, 0, r0, Math.PI, 0, true);
    return s;
  };
  for (const [turn, dist] of [[0, hd + 1], [Math.PI / 2, hw + 1], [-Math.PI / 2, hw + 1]] as const) {
    for (const [s, deep, y, m, lift] of [[hood(1.35, 1.9), 2.4, 25.1, k.trim, 0], [hood(0, 1.4), 0.1, 25.1, sky, 0.1]] as const) {
      const g = new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 14 });
      g.translate(0, y, dist - deep - lift).rotateY(turn).translate(cx, 0, cz);
      f.add(g, m);
    }
  }
  // the tall sign, the screen, the hotel's name, and the lobby under them
  f.box(w0 - 0.1, w1 + 0.1, 5.5, 10.3, out, out + 0.5, k.dark);
  f.sign(art.tower, w0 - 0.35, w1 + 0.35, 10.3, 23.4, out + 0.42, 32);
  f.box(cx - 2.2, cx + 2.2, 11, 23, out, out + 0.36, k.dark);
  f.screen('casino-royale-tower', art.night, w0, w1, 5.7, 10.2, out + 0.54);
  f.box(w0 - 0.1, w1 + 0.1, 4.15, 5.55, 0.2, out + 0.6, k.dark);
  f.sign(art.bestWestern, w0 - 0.1, w1 + 0.1, 4.2, 5.5, out + 0.63);
  f.shopWindow(w0 + 0.2, w1 - 0.2, 0.05, 4.1, 0.2, { goods: 'counter', door: 0.5, room: '#ffe4b4', paint: ['#1d3f63', '#c8a060', '#a8142c'] });
  yield 'royale tower';

  // the round house with the cone
  const c = f.p((c0 + c1) / 2, 0, -3.4);
  const turn = -Math.atan2(f.f.uz, f.f.ux) + Math.PI / 8;
  drum(b, c.x, c.z, 5.9, 5.9, 3.4, 13, 8, wall, turn);
  for (const y of [5.8, 9.9, 12.8]) drum(b, c.x, c.z, 6.02, 6.02, y - 0.14, y + 0.14, 8, k.trim, turn);
  const r = 5.9 * Math.cos(Math.PI / 8);
  // the three faces that look at the street, each with its windows and brackets
  for (const s of [-1, 0, 1]) {
    const a = (s * Math.PI) / 4;
    const sub = new Front(b, k, {
      ...f.f,
      x: at(f.f, (c0 + c1) / 2 + Math.sin(a) * r, -3.4 + Math.cos(a) * r)[0],
      z: at(f.f, (c0 + c1) / 2 + Math.sin(a) * r, -3.4 + Math.cos(a) * r)[1],
      ux: f.f.ux * Math.cos(a) + f.f.uz * Math.sin(a),
      uz: f.f.uz * Math.cos(a) - f.f.ux * Math.sin(a),
    });
    sub.sash(-1.5, 1.5, 6.6, 9.6, 0.06, s !== 0);
    for (const t of [-2.2, 2.2]) sub.box(t - 0.14, t + 0.14, 3.6, 12.8, -0.05, 0.12, k.trim);
    for (const t of [-1.6, -0.55, 0.55, 1.6]) sub.box(t - 0.1, t + 0.1, 12, 13, 0, 0.6, k.trim);
    if (s === 0) sub.sign(art.fatTuesday, -2.1, 2.1, 10.2, 11.7, 0.16, 40);
  }
  dish(b, c.x, c.z, 6.7, 13.15, 0.35, 8, k.trim, turn);
  drum(b, c.x, c.z, 6.8, 0.75, 13.3, 22.4, 8, k.slate, turn, true, 2.6);
  const ribs = new Beams();
  for (let i = 0; i < 8; i++) {
    const a = turn + (i * Math.PI) / 4;
    ribs.add(new THREE.Vector3(c.x + Math.sin(a) * 6.8, 13.35, c.z + Math.cos(a) * 6.8), new THREE.Vector3(c.x + Math.sin(a) * 0.75, 22.45, c.z + Math.cos(a) * 0.75), 0.16);
  }
  ribs.build(b, k.trim);
  dish(b, c.x, c.z, 1.1, 22.5, 0.3, 12, k.trim);
  dish(b, c.x, c.z, 0.8, 22.9, 0.5, 12, k.trim);
  dish(b, c.x, c.z, 0.45, 23.4, 0.5, 12, k.trim);
  drum(b, c.x, c.z, 0.05, 0.02, 23.6, 26, 6, k.dark);
  // the slate awning over the sidewalk, all along the blue, and what is under it
  f.faces([[[b0, 3.7, 2], [w0 - 0.1, 3.7, 2], [w0 - 0.1, 5.6, 0.4], [b0, 5.6, 0.4]], [[w1 + 0.1, 3.7, 2], [c1, 3.7, 2], [c1, 5.6, 0.15], [w1 + 0.1, 5.6, 0.15]]], k.slate, 2.6);
  f.box(b0, w0 - 0.1, 3.5, 3.75, 1.85, 2.05, k.trim);
  f.box(w1 + 0.1, c1, 3.5, 3.75, 1.85, 2.05, k.trim);
  f.shopWindow(b0 + 0.6, b0 + 5.6, 0.1, 3.4, 0.46, { goods: 'counter', room: '#ffcf8a', paint: ['#7a1f3a', '#ffd24a', '#c8447e'] });
  f.shopWindow(b0 + 6.4, b1 - 0.6, 0.1, 3.4, 0.46, { goods: 'counter', room: '#ffcf8a', paint: ['#1d3f63', '#ffd24a', '#c8447e'] });
  f.shopWindow(m0 + 0.6, m1 - 0.2, 0.1, 3.4, 0.22, { goods: 'counter', room: '#ffcf8a', paint: ['#7a1f3a', '#ffd24a'] });
  f.shopWindow(c0 + 0.6, c0 + 9, 0.05, 3.4, 2.1, { goods: 'counter', door: 0.5, room: '#c77aff', paint: ['#5a1f92', '#f04a8c', '#7aff5a', '#ffd24d'] });
  f.box(c0 + 0.4, c0 + 9.2, 3.35, 3.6, 0, 2.2, k.trim);
  for (const t of [c0 + 0.42, c0 + 9.08]) {
    f.box(t, t + 0.12, 0, 3.5, 0, 2.08, wall);
    f.box(t - 0.06, t + 0.18, 0, 3.5, 1.96, 2.16, k.trim);
  }
  b.collider(...boxOf(f, c0 + 0.6, c0 + 9, 2), 0, 3.5, true);
  shop(b, ORIGIN, ...f.door(cx, 1.6), 'Best Western Plus Casino Royale', 'the lobby: coffee, waffles, a bucket of ice', 'best-western-royale');
  shop(b, ORIGIN, ...f.door(c0 + 4.8, 3), 'Fat Tuesday (Casino Royale)', 'frozen drinks by the yard', 'fat-tuesday', 'bar');
  // bulbs along every edge, as the row is dressed at night
  f.bulbs(glow, [b0 - 0.5, 10.9, 0.95], [(b0 + b1) / 2, 17.8, 0.95]);
  f.bulbs(glow, [b1 + 0.5, 10.9, 0.95], [(b0 + b1) / 2, 17.8, 0.95]);
  for (const [ta, oa, tb, ob] of [[w0 - 1.3, out + 1.3, w1 + 1.3, out + 1.3], [w0 - 1.3, -7.3, w0 - 1.3, out + 1.3], [w1 + 1.3, -7.3, w1 + 1.3, out + 1.3]]) f.bulbs(glow, [ta, 25.1, oa], [tb, 25.1, ob]);
  for (const s of [-1, 1]) f.bulbs(glow, [cx + s * (hw + 0.7), 25.1, cz + hd + 0.7], [cx + s * 1.1, top, cz + 1.1]);
  for (let i = 0; i < 8; i++) {
    const a = turn + (i * Math.PI) / 4;
    for (let j = 0; j <= 9; j++) {
      const q = 6.85 - (6.1 * j) / 9;
      glow.point(c.x + Math.sin(a) * q, 13.4 + (9.1 * j) / 9, c.z + Math.cos(a) * q, WARM);
    }
  }
  f.bulbs(glow, [b0, 3.6, 2.08], [w0, 3.6, 2.08]);
  f.bulbs(glow, [w1, 3.6, 2.08], [c1, 3.6, 2.08]);
  yield 'royale round house';
}

/** A solid box in front of a face, as the box round its four corners (the row stands a little off the compass). */
function boxOf(f: Front, t0: number, t1: number, out: number): [number, number, number, number] {
  const ps = [f.p(t0, 0, 0), f.p(t1, 0, 0), f.p(t0, 0, out * 0.6), f.p(t1, 0, out * 0.6)];
  return [Math.min(...ps.map((p) => p.x)), Math.max(...ps.map((p) => p.x)), Math.min(...ps.map((p) => p.z)), Math.max(...ps.map((p) => p.z))];
}

// ---- the pink house, the copper dome, the corner entrance -----------------------------------------------------------------------------------------------------

function* southEnd(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const f = new Front(b, k, face(FRONT));
  const pink = 0xe39ad0;
  const gold = 0xe9b45c;
  const [p0, p1] = HOUSES.pink;
  const [q0, q1] = HOUSES.pinkSouth;
  const [y0, y1] = HOUSES.yellow;
  f.wall([[p0, 0], [p1, 0], [p1, 11.6], [p0, 11.6]], 0.7, pink);
  f.box(p0, p0 + 0.1, 0, 11.6, 0, 0.7, paintOf(b, k, pink));
  f.box(p1 - 0.1, p1, 0, 11.6, 0, 0.7, paintOf(b, k, pink));
  f.gable(p0, p1, 11.6, 17.4, -12, 0.7, pink);
  f.boards([p0 + 0.13, p1 - 0.13], [5.8, 11.4], p0, p1, 0, 11.6, 0.7);
  f.sash(p0 + 3.8, p0 + 8.8, 6.4, 9.6, 0.76, true);
  f.sash(p0 + 4.9, p0 + 7.7, 12.4, 14.9, 0.76, true);
  f.sign(art.outback, p0 + 3.1, p0 + 9.5, 9.85, 11.75, 0.98, 34);
  f.wall([[q0, 0], [q1, 0], [q1, 10.8], [q0, 10.8]], 0.2, pink);
  f.boards([q1 - 0.13], [5.8, 10.6], q0, q1, 0, 10.8, 0.2);
  f.sash(q0 + 1.6, q0 + 4.4, 6.5, 9.3, 0.26, true);
  f.cornice(q0, q1 + 0.4, 10.9, 0.2, 0.6);
  f.faces([[[q0 - 0.2, 10.9, 0.8], [q1 + 0.5, 10.9, 0.8], [q1 - 2.2, 15.2, -4], [q0 - 0.2, 15.2, -4]], [[q1 + 0.5, 10.9, 0.8], [q1 + 0.5, 10.9, -8.8], [q1 - 2.2, 15.2, -4]]], k.slate, 2.6);
  // the red blade between the two
  f.box(p1 + 0.1, p1 + 0.5, 5.9, 11.1, 0.7, 2, k.dark);
  const down = k.signs.cell(1.3 * 40, 5.2 * 40, art.outbackDown);
  k.signs.quad(down, f.v(p1 + 0.53, 11.1, 2), f.v(p1 + 0.53, 11.1, 0.7), f.v(p1 + 0.53, 5.9, 0.7), f.v(p1 + 0.53, 5.9, 2));
  k.signs.quad(down, f.v(p1 + 0.07, 11.1, 0.7), f.v(p1 + 0.07, 11.1, 2), f.v(p1 + 0.07, 5.9, 2), f.v(p1 + 0.07, 5.9, 0.7));
  f.box(p1 + 0.08, p1 + 0.52, 5.9, 11.1, 2, 2.03, std(b, { color: 0xb01a14, roughness: 0.5 }));
  // the awning and the way up to Outback
  f.faces([[[p0, 3.7, 2.2], [p1, 3.7, 2.2], [p1, 5.6, 0.7], [p0, 5.6, 0.7]]], k.slate, 2.6);
  f.box(p0, p1, 3.5, 3.75, 2.05, 2.25, k.trim);
  f.shopWindow(p0 + 0.6, p0 + 5.4, 0.05, 3.4, 0.76, { goods: 'tables', room: '#ffb46a', paint: ['#7a2a1c', '#5a3a20'] });
  f.shopWindow(p0 + 6, p0 + 11.8, 0.05, 3.4, 0.76, { goods: 'tables', door: 0.5, room: '#ffb46a', paint: ['#7a2a1c', '#5a3a20'] });
  f.shopWindow(q0 + 0.8, q1 - 0.5, 0.1, 3.4, 0.26, { goods: 'counter', room: '#ffcf8a', paint: ['#7a1f3a', '#ffd24a'] });
  shop(b, ORIGIN, ...f.door(p0 + 8.9, 1.8), 'Outback Steakhouse (Casino Royale)', 'a Bloomin’ Onion and a sirloin', 'showcase-outback');
  // the narrow yellow front
  f.wall([[y0, 0], [y1, 0], [y1, 10.4], [y0, 10.4]], 0.15, gold);
  f.boards([y0 + 0.13], [5.8, 10.2], y0, y1, 0, 10.4, 0.15);
  f.sash(y0 + 0.8, y0 + 3.2, 6.8, 8.6, 0.2, false);
  f.faces([[[y0, 10.4, 0.6], [y1 + 1, 10.4, 0.6], [y1 + 1, 13.4, -3.4], [y0, 13.4, -3.4]]], k.wine, 2.6);
  f.box(y0, y1, 10.3, 10.55, 0, 0.65, k.trim);
  yield 'royale pink house';

  // the copper dome on its many-sided house
  const [dx, dz] = [DOME.x - ORIGIN.x, DOME.z - ORIGIN.z];
  const turn = -Math.atan2(f.f.uz, f.f.ux) + Math.PI / 8;
  drum(b, dx, dz, DOME.r, DOME.r, 0, 14, 8, paintOf(b, k, gold), turn);
  for (const y of [5.9, 9.7, 13.5]) drum(b, dx, dz, DOME.r + 0.12, DOME.r + 0.12, y - 0.14, y + 0.14, 8, k.trim, turn);
  const r = DOME.r * Math.cos(Math.PI / 8);
  const [bx, bz] = [f.f.ux, f.f.uz];
  for (const s of [-1, 0, 1, 2]) {
    const a = (s * Math.PI) / 4;
    const ux = bx * Math.cos(a) + bz * Math.sin(a);
    const uz = bz * Math.cos(a) - bx * Math.sin(a);
    const sub = new Front(b, k, { x: DOME.x - uz * r, z: DOME.z + ux * r, ux, uz, len: 0 });
    sub.sash(-1.35, 1.35, 6.5, 9.3, 0.06, s !== -1);
    sub.quad(k.street, k.street.cell(90, 90, art.lattice), -1.8, 1.8, 9.9, 13.3, 0.05);
    for (const t of [-1.92, 1.92]) sub.box(t - 0.14, t + 0.14, 5.9, 13.6, -0.05, 0.14, k.trim);
    for (const t of [-1.2, 1.2]) sub.box(t - 0.16, t + 0.16, 13, 14, 0, 0.8, k.trim);
    if (s === 0 || s === 1) sub.shopWindow(-1.7, 1.7, 0.1, 3.6, 0.06, { goods: 'counter', room: '#ffcf8a', paint: ['#7a1f3a', '#ffd24a', '#14606e'] });
  }
  drum(b, dx, dz, DOME.r + 1.7, DOME.r + 0.05, 4.1, 5.6, 8, k.patina, turn);
  drum(b, dx, dz, DOME.r + 1.72, DOME.r + 1.72, 3.9, 4.15, 8, k.trim, turn);
  dish(b, dx, dz, DOME.r + 0.95, 14.15, 0.4, 8, k.trim, turn);
  const R = DOME.r - 0.2;
  turned(b, dx, dz, [[R + 0.3, 14.3], [R, 15], [R * 1.02, 16.2], [R * 0.95, 17.8], [R * 0.78, 19.3], [R * 0.5, 20.5], [R * 0.2, 21.2], [0.5, 21.5]], k.copper, 8, 32);
  turned(b, dx, dz, [[0.55, 21.4], [0.5, 22], [0.75, 22.3], [0.3, 22.7], [0.08, 23.2], [0, 24.4]], k.copper, 1, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    for (const [rr, yy] of [[R, 15], [R * 1.03, 16.2], [R * 0.96, 17.8], [R * 0.79, 19.3], [R * 0.51, 20.5]]) glow.point(dx + Math.cos(a) * rr, yy + 0.05, dz + Math.sin(a) * rr, WARM);
  }
  yield 'royale dome';

  // the corner entrance: a square house with a bell-shaped copper roof, the crowned sign and the screen
  const c = new Front(b, k, face(CORNER));
  const L = c.f.len;
  c.box(-0.2, L + 0.2, 0, 15.6, -6.8, 0.1, paintOf(b, k, gold));
  for (const t of [0, L]) for (const o of [0, -6.7]) c.box(t - 0.32, t + 0.32, 0, 15.6, o - 0.1, o + 0.25, k.trim);
  for (const y of [11.3, 15.5]) c.box(-0.9, L + 0.9, y - 0.2, y + 0.25, -7.5, 0.9, k.trim);
  for (let i = 0; i <= 4; i++) for (const y of [10.4, 14.6]) c.box((L * i) / 4 - 0.15, (L * i) / 4 + 0.15, y, y + 0.8, 0.1, 0.8, k.trim);
  const mid = L / 2;
  const prof: readonly (readonly [number, number])[] = [[L / 2 + 0.9, 15.75], [L / 2 + 0.1, 16.3], [L / 2 - 0.55, 17.3], [L / 2 - 1, 18.6], [L / 2 - 1.3, 20.3]];
  const skirts: V3[][] = [];
  for (let i = 0; i < prof.length - 1; i++) for (let s = 0; s < 4; s++) {
    const [sx, sz] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][s];
    const [ex, ez] = [[1, -1], [1, 1], [-1, 1], [-1, -1]][s];
    const put = (x: number, z: number, j: number): V3 => [mid + x * prof[j][0], prof[j][1], -3.35 + z * prof[j][0] * 0.94];
    skirts.push([put(ex, ez, i), put(sx, sz, i), put(sx, sz, i + 1), put(ex, ez, i + 1)]);
  }
  c.faces(skirts, k.copper, 1.6);
  c.box(mid - 2.6, mid + 2.6, 20.25, 20.6, -5.9, -0.8, k.copper);
  const rail = new Beams();
  for (let i = 0; i <= 4; i++) for (const o of [-5.8, -0.9]) rail.add(c.p(mid - 2.5 + i * 1.25, 20.6, o), c.p(mid - 2.5 + i * 1.25, 21.7, o), 0.06);
  for (const o of [-5.8, -0.9]) rail.add(c.p(mid - 2.5, 21.7, o), c.p(mid + 2.5, 21.7, o), 0.07);
  rail.build(b, k.dark);
  c.box(mid - 2.9, mid + 2.9, 5.6, 10, 0.1, 0.8, k.dark);
  c.screen('casino-royale-corner', art.offer, mid - 2.75, mid + 2.75, 5.7, 9.9, 0.84);
  c.sign(art.crown, mid - 3.9, mid + 3.9, 9.7, 13.6, 1.05, 40);
  c.box(mid - 2.9, mid + 2.9, 10, 12.2, 0.1, 0.95, k.dark);
  c.box(mid - 3, mid + 3, 13.1, 15.1, 0.1, 0.5, k.dark);
  c.sign(art.bestWesternTall, mid - 3, mid + 3, 13.1, 15.1, 0.54);
  // the lit canopy and the doors
  c.box(-0.8, L + 0.8, 4.1, 5.3, 0.1, 2.1, k.trim);
  c.sign(art.casinoDoor, -0.7, L + 0.7, 4.2, 5.2, 2.13);
  c.box(-0.5, L + 0.5, 4.04, 4.12, 0.3, 1.9, k.bulb);
  c.shopWindow(0.35, L - 0.35, 0.05, 4, 0.14, { goods: 'counter', door: 0.5, room: '#ffd08a', paint: ['#7a1f3a', '#ffd24a', '#c8447e', '#2fc0ee'] });
  shop(b, ORIGIN, ...c.door(L / 2, 1.1), 'Casino Royale', 'penny slots, craps and cheap drinks', 'casino-royale');
  for (const [a, o] of [[[-0.9, 0.9], [L + 0.9, 0.9]], [[L + 0.9, 0.9], [L + 0.9, -7.5]], [[-0.9, 0.9], [-0.9, -7.5]]]) for (const y of [11.6, 15.8]) c.bulbs(glow, [a[0], y, a[1]], [o[0], y, o[1]]);
  for (const s of [-1, 1]) for (let i = 0; i < prof.length - 1; i++) c.bulbs(glow, [mid + s * prof[i][0], prof[i][1], -3.35 + prof[i][0] * 0.94], [mid + s * prof[i + 1][0], prof[i + 1][1], -3.35 + prof[i + 1][0] * 0.94]);

  // its side, towards McDonald's: two floors of yellow boards under a wine-red roof
  const side = new Front(b, k, face(SIDE));
  const S = side.f.len;
  side.wall([[0, 0], [S, 0], [S, 11.3], [0, 11.3]], 0.1, gold);
  side.boards([S - 0.13], [5.8, 11.1], 0, S, 0, 11.3, 0.1);
  for (const t of [1.6, 5, 8.2]) side.sash(t, t + 1.5, 6.6, 9.4, 0.16, t > 2);
  side.cornice(0, S + 0.4, 11.3, 0.1, 0.7);
  side.faces([[[-0.4, 11.4, 0.8], [S + 0.5, 11.4, 0.8], [S - 3, 16, -4.4], [-0.4, 16, -4.4]], [[S + 0.5, 11.4, 0.8], [S + 0.5, 11.4, -9], [S - 3, 16, -4.4]]], k.wine, 2.6);
  side.shopWindow(1, 5.6, 0.1, 3.6, 0.16, { goods: 'counter', room: '#ffcf8a', paint: ['#7a1f3a', '#ffd24a'] });
  side.bulbs(glow, [0, 11.5, 0.85], [S + 0.5, 11.5, 0.85]);
  // the long yellow wall behind it, facing McDonald's
  const long = new Front(b, k, face({ from: [61.64, -591.35], to: [104, -590.4] }));
  long.wall([[0, 0], [30, 0], [30, 11.2], [0, 11.2]], 0.1, gold);
  long.boards([0.13, 15, 29.9], [5.8, 11], 0, 30, 0, 11.2, 0.1);
  for (let t = 2; t < 28; t += 4.2) long.sash(t, t + 1.5, 6.6, 9.4, 0.16, b.rand() < 0.5);
  f.bulbs(glow, [p0 - 0.5, 11.1, 1.25], [(p0 + p1) / 2, 17.4, 1.25]);
  f.bulbs(glow, [p1 + 0.5, 11.1, 1.25], [(p0 + p1) / 2, 17.4, 1.25]);
  f.bulbs(glow, [p0, 3.6, 2.28], [p1, 3.6, 2.28]);
  f.bulbs(glow, [q0, 11.1, 0.85], [q1, 11.1, 0.85]);
  yield 'royale corner';
}

// ---- McDonald's and the arch ---------------------------------------------------------------------------------------------------------------------------------

function* golden(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = kitOf(b);
  const brown = panels(b, { base: '#8a6248', joint: 'rgba(50,30,20,0.35)', night: '#3a281c', cols: 4, rows: 3, vary: 0.08, lamp: 0.5 });
  walls(b, inRing(MCDONALDS), 0, MCDONALDS_H, brown, 6, 4.7);
  lid(b, inRing(MCDONALDS), MCDONALDS_H, k.roof);
  clearSolid(b, MCDONALDS, ORIGIN, 0, MCDONALDS_H, [], 1.5);
  const f = new Front(b, k, face({ from: [65.22, -580.69], to: [65.01, -568.03] }));
  const L = f.f.len;
  f.shopWindow(0.6, 8.2, 0.05, 4, 0.08, { goods: 'counter', door: 0.6, room: '#ffe2a0', paint: ['#b3141f', '#ffc72c', '#e8e2d6'] });
  f.shopWindow(8.8, L - 0.3, 0.05, 4, 0.08, { goods: 'counter', door: 0.5, room: '#ffd2a0', paint: ['#451400', '#c8a060'] });
  f.shopWindow(0.6, L - 0.6, 5.4, 8.6, 0.08, { goods: 'tables', room: '#ffe2a0', paint: ['#b3141f', '#ffc72c'] });
  f.box(0.4, L, 4.1, 5.3, 0.02, 0.4, k.dark);
  f.sign(art.mcdonalds, 0.6, 8.2, 4.15, 5.25, 0.44);
  f.sign(art.chipotle, 8.8, L - 0.2, 4.15, 5.25, 0.44);
  shop(b, ORIGIN, ...f.door(5.2, 1.1), 'McDonald’s (Casino Royale)', 'fries, always hot, under the arch', 'mcdonalds-royale');
  shop(b, ORIGIN, ...f.door(10.6, 1.1), 'Chipotle (Casino Royale)', 'a bowl, hold the cat hair', 'chipotle');
  yield 'royale mcdonalds';

  // one arch, 22 m high, from the casino's corner to Harrah's, lit in bands
  const stripes = picture(b, 64, 256, (g) => {
    g.fillStyle = '#e8b21c';
    g.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = '#fff07a';
      g.fillRect(0, i * 32 + 4, 64, 12);
      g.fillStyle = '#a87808';
      g.fillRect(0, i * 32 + 26, 64, 4);
    }
  });
  const skin = lit(b, { map: stripes, emissiveMap: stripes, roughness: 0.45 }, 0.1, 0.72);
  const [ax, az] = ARCH.a;
  const [cx, cz] = ARCH.b;
  const span = Math.hypot(cx - ax, cz - az);
  const g0 = new Front(b, k, { x: ax, z: az, ux: (cx - ax) / span, uz: (cz - az) / span, len: span });
  const half = span / 2;
  const n = 44;
  const spine = Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI - (Math.PI * i) / n;
    return new THREE.Vector2(half + Math.cos(a) * half, ARCH.h * Math.sin(a) ** 0.9 - ARCH.thick / 2);
  });
  const pos: number[] = [];
  const uv: number[] = [];
  let run = 0;
  const frame = spine.map((p, i) => {
    const q = spine[Math.min(n, i + 1)].clone().sub(spine[Math.max(0, i - 1)]).normalize();
    const nrm = new THREE.Vector2(-q.y, q.x).multiplyScalar(ARCH.thick / 2);
    if (i) run += p.distanceTo(spine[i - 1]);
    const o = ARCH.wide / 2;
    return { v: run / 4, c: [[p.x + nrm.x, p.y + nrm.y, o], [p.x - nrm.x, p.y - nrm.y, o], [p.x - nrm.x, p.y - nrm.y, -o], [p.x + nrm.x, p.y + nrm.y, -o]] };
  });
  for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) {
    const e = (s + 1) % 4;
    const [p, q] = [frame[i], frame[i + 1]];
    for (const [v, u, w] of [[p.c[s], 0, p.v], [p.c[e], 1, p.v], [q.c[e], 1, q.v], [p.c[s], 0, p.v], [q.c[e], 1, q.v], [q.c[s], 0, q.v]] as const) {
      pos.push(...v);
      uv.push(u, w);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  g0.add(g, skin);
  const yellow = new THREE.Color(0xffc21c);
  for (let i = 0; i < n; i++) for (const s of [0, 1]) glow.line(g0.p(frame[i].c[s][0], frame[i].c[s][1], frame[i].c[s][2] + 0.05), g0.p(frame[i + 1].c[s][0], frame[i + 1].c[s][1], frame[i + 1].c[s][2] + 0.05), yellow);
  for (const [x, z] of [ARCH.a, ARCH.b]) b.collider(x - ORIGIN.x - 0.9, x - ORIGIN.x + 0.9, z - ORIGIN.z - 0.9, z - ORIGIN.z + 0.9, 0, 9, true);
  // the red box sign, held by the arch's north leg and reaching over the walk
  const y0 = 11.6;
  g0.box(-5.4, 4.6, y0, y0 + 2.6, -0.95, 0.95, k.dark);
  g0.sign(art.mcdonalds, -5.4, 4.6, y0, y0 + 2.6, 1.08, 40);
  const rear = k.signs.cell(10 * 26, 2.6 * 26, art.mcdonalds);
  k.signs.quad(rear, g0.v(4.6, y0 + 2.6, -1.08), g0.v(-5.4, y0 + 2.6, -1.08), g0.v(-5.4, y0, -1.08), g0.v(4.6, y0, -1.08));
  const end = k.signs.cell(60, 80, art.mcdonaldsEnd);
  k.signs.quad(end, g0.v(-5.43, y0 + 2.6, -1), g0.v(-5.43, y0 + 2.6, 1), g0.v(-5.43, y0, 1), g0.v(-5.43, y0, -1));
  g0.sign(art.oneArch, -0.5, 0.75, 3.4, 4.1, ARCH.wide / 2 + 0.02, 60);
  yield 'royale arch';

  // the red tents over the tables, and the tables
  const tent = std(b, { color: 0x9c2233, roughness: 0.8, side: THREE.DoubleSide });
  const poles = new Beams();
  for (const [x, z] of [[59.5, -578.6], [59.9, -574.4]]) {
    const [px, pz] = [x - ORIGIN.x, z - ORIGIN.z];
    drum(b, px, pz, 3, 0.15, 4, 6, 4, tent, Math.PI / 4);
    poles.add(new THREE.Vector3(px, 0, pz), new THREE.Vector3(px, 6, pz), 0.14);
    b.collider(px - 0.1, px + 0.1, pz - 0.1, pz + 0.1, 0, 4, true);
    for (const [dx, dz] of [[-1.3, -1.1], [1.3, 1.1]]) {
      mesh(b, new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14), k.trim, px + dx, 0.76, pz + dz);
      mesh(b, new THREE.CylinderGeometry(0.05, 0.05, 0.74, 8), k.dark, px + dx, 0.38, pz + dz);
      b.collider(px + dx - 0.4, px + dx + 0.4, pz + dz - 0.4, pz + dz + 0.4, 0, 0.8, true);
    }
  }
  poles.build(b, k.dark);
  boards(b, k.screens, MORE);
  b.building(0, 0, 60, 116, '#8fa6c4', 'Casino Royale');
  yield* k.signs.build(0.3, 0.85, { alphaTest: 0.5, roughness: 0.5 });
  yield* k.street.build(0.03, 0.85, { roughness: 0.35, metalness: 0.05 });
  kits.delete(b);
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  return raiseDistrict(registry, {
    id: 'hero-royale',
    zone: 'Casino Royale',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 330, near: LOW_NEAR,
    paving: 0xb9b0a2,
    estimate: { vertices: 40000, geometryMB: 2, canvasMB: 30 },
    pieces: [shells, northEnd, blueHouse, southEnd, golden],
  });
}
