// What stands on the flat roofs of the big hotels: the membrane's seams and stains, packaged air conditioners with their ducts, exhaust fans, cooling towers,
// skylights and stair heads. From the Eiffel Tower, the High Roller or a helicopter those roofs are half of what one sees, and they were blank slabs.
//
// The kits' flat-roof functions call `noteRoof`; the work is done when the whole place is built (DistrictBuilder.paints), because only then is it known what
// else stands on a roof: the towers, the signs, the pools.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { underRail } from '../realMap/railLines.ts';
import { ROOF_DECKS } from './roofPoolsPlan.ts';
import { keptCanvas, sharedPicture } from '../world/sharedPicture.ts';

type Pt = readonly [number, number];
interface Roof {
  ring: readonly Pt[];
  hole?: readonly Pt[];
  y: number;
}

const noted = new WeakMap<DistrictBuilder, Roof[]>();
const membranes = new WeakMap<DistrictBuilder, { map: THREE.Texture; looks: Map<string, THREE.MeshStandardMaterial> }>();

let membranePainted = false;

/** Metres one tile of the membrane's picture covers. */
const TILE = 32;
/** A roof smaller than this (square metres), or lower than this (metres), is left as it is. */
const LEAST = 500;
const LOW = 4;

const areaOf = (r: readonly Pt[]): number => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;

const within = (r: readonly Pt[], x: number, z: number): boolean => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j];
    const [bx, bz] = r[i];
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) hit = !hit;
  }
  return hit;
};

/** Metres from a point to the nearest edge of a ring. */
const edge = (r: readonly Pt[], x: number, z: number): number => {
  let best = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j];
    const [dx, dz] = [r[i][0] - ax, r[i][1] - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

const dice = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Boxes and drums in one geometry with a colour at every corner: no bottoms, nobody sees those. */
class Gear {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];
  private readonly tint = new THREE.Color();
  private readonly rand: () => number;
  constructor(rand: () => number) {
    this.rand = rand;
  }

  private quad(p: readonly (readonly [number, number, number])[], n: readonly [number, number, number], shade: number): void {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(...p[i]);
      this.nor.push(...n);
      this.col.push(this.tint.r * shade, this.tint.g * shade, this.tint.b * shade);
    }
  }

  /** A box `w` along the heading, `d` across it, standing at `y`. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, color: number): void {
    this.tint.setHex(color).multiplyScalar(0.93 + this.rand() * 0.14);
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const at = (u: number, v: number, t: number) => [x + (u * w * c - v * d * s) / 2, t, z + (u * w * s + v * d * c) / 2] as const;
    const top = y + h;
    this.quad([at(-1, -1, top), at(-1, 1, top), at(1, 1, top), at(1, -1, top)], [0, 1, 0], 1);
    for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const [a, b] = u ? [[u, -u], [u, u]] : [[v, v], [-v, v]];
      this.quad([at(a[0], a[1], y), at(a[0], a[1], top), at(b[0], b[1], top), at(b[0], b[1], y)], [u * c - v * s, 0, u * s + v * c], 0.9);
    }
  }

  drum(x: number, y: number, z: number, r: number, h: number, color: number, lid = color, n = 10): void {
    const ring = (i: number) => [Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)] as const;
    this.tint.setHex(color);
    for (let i = 0; i < n; i++) {
      const [a, b] = [ring(i), ring(i + 1)];
      const m = ring(i + 0.5);
      this.quad([[x + a[0] * r, y, z + a[1] * r], [x + a[0] * r, y + h, z + a[1] * r], [x + b[0] * r, y + h, z + b[1] * r], [x + b[0] * r, y, z + b[1] * r]], [m[0], 0, m[1]], 0.9);
    }
    this.tint.setHex(lid);
    for (let i = 0; i < n; i++) {
      const [a, b] = [ring(i), ring(i + 1)];
      for (const p of [[x, z], [x + b[0] * r, z + b[1] * r], [x + a[0] * r, z + a[1] * r]]) {
        this.pos.push(p[0], y + h, p[1]);
        this.nor.push(0, 1, 0);
        this.col.push(this.tint.r, this.tint.g, this.tint.b);
      }
    }
  }

  take(): THREE.BufferGeometry | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}

/** The sheets of a flat roof from above: seams two metres apart, patches, the marks standing water leaves, drains and a walkway of pads. */
function paintMembrane(cv: HTMLCanvasElement): void {
  const S = cv.width;
  const k = S / TILE;
  const c = cv.getContext('2d')!;
  const rnd = dice(77);
  c.fillStyle = '#eeebe4';
  c.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) {
    c.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '90,80,65'},${0.03 + rnd() * 0.06})`;
    c.fillRect(0, i * 2 * k, S, 2 * k);
  }
  // each mark is drawn again one tile over, so the picture repeats without a cut
  const wrap = (x: number, y: number, r: number, draw: (x: number, y: number) => void) => {
    for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) if (x + dx + r > 0 && x + dx - r < S && y + dy + r > 0 && y + dy - r < S) draw(x + dx, y + dy);
  };
  // dust and dried puddles: a handful of soft blots lying over each other, so no mark is a circle
  for (let i = 0; i < 15; i++) {
    const dark = 0.018 + rnd() * 0.03;
    const [mx, my] = [rnd() * S, rnd() * S];
    for (let j = 0; j < 7; j++) {
      const r = (0.9 + rnd() * 2.6) * k;
      wrap(mx + (rnd() - 0.5) * 7 * k, my + (rnd() - 0.5) * 4 * k, r, (x, y) => {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(86,72,52,${dark})`);
        g.addColorStop(0.6, `rgba(86,72,52,${dark * 0.8})`);
        g.addColorStop(1, 'rgba(86,72,52,0)');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
  }
  c.fillStyle = 'rgba(60,52,40,0.26)';
  for (let y = 0; y < S; y += 2 * k) c.fillRect(0, y, S, 2);
  c.fillStyle = 'rgba(60,52,40,0.2)';
  for (let i = 0; i < 16; i++) c.fillRect((i % 3) * 9 * k + rnd() * 5 * k, i * 2 * k, 1.8, 2 * k);
  for (let i = 0; i < 15; i++) {
    c.fillStyle = rnd() < 0.6 ? 'rgba(255,255,255,0.34)' : 'rgba(70,64,54,0.13)';
    c.fillRect(rnd() * (S - 40), rnd() * (S - 30), (0.8 + rnd() * 1.8) * k, (0.6 + rnd() * 1.2) * k);
  }
  c.fillStyle = 'rgba(80,76,68,0.24)';
  for (let x = 0; x < S; x += 1.25 * k) c.fillRect(x + 1, 11.2 * k, 1.1 * k, 0.8 * k);
  c.fillStyle = 'rgba(30,28,25,0.6)';
  for (const [x, y] of [[6, 5], [21, 23], [13, 28]]) c.fillRect(x * k, y * k, 0.45 * k, 0.45 * k);
}

/** The material of a flat roof with that surface, one for every colour in a district. The picture is painted when the building is done (DistrictBuilder.paints). */
function covered(b: DistrictBuilder, old: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  let own = membranes.get(b);
  if (!own) {
    const map = sharedPicture(b.res, 'roof membrane', () => {
      const t = new THREE.CanvasTexture(keptCanvas(512, 512));
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    });
    // (by the first district that is finished: one that is given up half way leaves it to the next)
    b.paints.push(() => {
      if (membranePainted) return;
      membranePainted = true;
      paintMembrane(map.image as HTMLCanvasElement);
      map.needsUpdate = true;
    });
    membranes.set(b, (own = { map, looks: new Map() }));
  }
  const key = `${old.color.getHex()}|${old.roughness}|${old.metalness}|${old.side}`;
  let m = own.looks.get(key);
  if (!m) own.looks.set(key, (m = b.res.material(new THREE.MeshStandardMaterial({ color: old.color, roughness: old.roughness, metalness: old.metalness, side: old.side, map: own.map }))));
  return m;
}

/** A plain flat roof: no picture of its own, no glow, not water or glass, and grey or sandy rather than tiled red or painted. */
function plain(m: THREE.Material): m is THREE.MeshStandardMaterial {
  const s = m as THREE.MeshStandardMaterial;
  if (!s.isMeshStandardMaterial || s.map || s.transparent || s.roughness < 0.75 || s.emissive.getHex() !== 0) return false;
  const hsl = { h: 0, s: 0, l: 0 };
  s.color.getHSL(hsl, THREE.SRGBColorSpace);
  return hsl.s < 0.32 && hsl.l > 0.2;
}

/** Remembers a flat roof just drawn (`ring` and `y` in the district's own metres) and has it furnished when the place is finished. */
export function noteRoof(b: DistrictBuilder, ring: readonly Pt[], y: number, mesh: THREE.Mesh, hole?: readonly Pt[]): void {
  let list = noted.get(b);
  if (!list) noted.set(b, (list = []));
  const roof: Roof = { ring, y, hole };
  list.push(roof);
  const m = mesh.material as THREE.Material;
  if (y < LOW || areaOf(ring) < LEAST || !plain(m)) return;
  // now, not later: the batcher (rowKit.ts, bakeStatic) joins what has no picture into one mesh and forgets this one
  mesh.material = covered(b, m);
  const pos = mesh.geometry.getAttribute('position');
  mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: pos.count * 2 }, (_v, i) => (i % 2 ? pos.getZ(i >> 1) : pos.getX(i >> 1)) / TILE), 2));
  b.paints.push(() => furnish(b, roof, list));
}

const UNIT = 0xc3c5c0;
const CURB = 0x6b6860;
const DARK = 0x3a3c3e;
const DUCT = 0xcfd2cf;

function furnish(b: DistrictBuilder, roof: Roof, all: readonly Roof[]): void {
  const { ring, y } = roof;
  const area = areaOf(ring);
  const rand = dice(Math.round(area * 7 + ring[0][0] * 131 + ring[0][1] * 17 + y * 1009));
  // everything lies along the roof's longest side
  let yaw = 0;
  let longest = 0;
  ring.forEach(([x, z], i) => {
    const [nx, nz] = ring[(i + 1) % ring.length];
    const d = Math.hypot(nx - x, nz - z);
    if (d > longest) [longest, yaw] = [d, Math.atan2(nz - z, nx - x)];
  });
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, z] of ring) [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)];
  // what stands on it: the towers, whatever is solid up here, and the pools with the decks round them
  const above = all.filter((r) => r !== roof && r.y > y + 0.5);
  const o = b.toWorld(0, 0, 0);
  const solids = b.colliders.filter((k) => k.topY > o.y + y + 0.6 && k.minY < o.y + y + 4 && k.maxX > o.x + x0 && k.minX < o.x + x1 && k.maxZ > o.z + z0 && k.minZ < o.z + z1);
  const pools = b.waterZones.filter((w) => Math.abs(w.y - o.y - y) < 3);
  // a pool garden is a district of its own (roofPools.district.ts), so it is looked up in its plan
  const decks = ROOF_DECKS.filter((d) => Math.abs(d.roof - o.y - y) < 1 && within(ring, d.water[0].ring[0][0] - o.x, d.water[0].ring[0][1] - o.z));
  const used: [number, number, number][] = [];
  /** Is there room for something `r` metres round here? */
  const room = (x: number, z: number, r: number): boolean => {
    if (!within(ring, x, z) || edge(ring, x, z) < r + 1.6) return false;
    if (roof.hole && (within(roof.hole, x, z) || edge(roof.hole, x, z) < r + 1.5)) return false;
    if (above.some((a) => within(a.ring, x, z) || edge(a.ring, x, z) < r + 1.5)) return false;
    const [wx, wz] = [x + o.x, z + o.z];
    if (solids.some((k) => wx > k.minX - r - 1 && wx < k.maxX + r + 1 && wz > k.minZ - r - 1 && wz < k.maxZ + r + 1)) return false;
    if (underRail(wx, wz, o.y + y + 5, r + 1)) return false; // the Monorail runs over the low roofs behind the Strip
    if (pools.some((w) => wx > w.minX - r - 12 && wx < w.maxX + r + 12 && wz > w.minZ - r - 12 && wz < w.maxZ + r + 12)) return false;
    if (decks.some((d) => [d.outline, ...(d.houses ?? []).map((h) => h.ring)].some((q) => within(q, wx, wz) || edge(q, wx, wz) < r + 1))) return false;
    return !used.some(([ux, uz, ur]) => Math.hypot(ux - x, uz - z) < ur + r);
  };
  const gear = new Gear(rand);
  const solid = (x: number, z: number, w: number, d: number, h: number) => {
    const [hx, hz] = [(Math.abs(w * c) + Math.abs(d * s)) / 2, (Math.abs(w * s) + Math.abs(d * c)) / 2];
    b.collider(x - hx, x + hx, z - hz, z + hz, y, y + h, true);
  };

  const pack = (x: number, z: number, big: number) => {
    const [w, h, d] = [3.4 * big, 1.6 * big, 2.1 * big];
    gear.box(x, y, z, w + 0.2, 0.35, d + 0.2, yaw, CURB);
    gear.box(x, y + 0.35, z, w, h, d, yaw, UNIT);
    gear.box(x + c * w * 0.28, y + 0.6, z + s * w * 0.28, w * 0.34, h * 0.62, d + 0.05, yaw, DARK);
    for (const u of [-0.24, 0.2]) gear.drum(x + c * w * u, y + 0.35 + h, z + s * w * u, d * 0.34, 0.16, UNIT, DARK, 8);
    gear.box(x - c * (w / 2 + 0.45), y + 0.35, z - s * (w / 2 + 0.45), 0.9, h * 0.6, d * 0.7, yaw, DUCT);
    solid(x, z, w + 1.8, d, h + 0.4);
  };
  /** Along (u) and across (v) the roof from a spot. */
  const off = (x: number, z: number, u: number, v: number): [number, number] => [x + c * u - s * v, z + s * u + c * v];
  const kinds: { r: number; share: number; put: (x: number, z: number) => void }[] = [
    {
      r: 9,
      share: 0.3, // a row of air conditioners on one duct
      put: (x, z) => {
        const n = 3 + Math.floor(rand() * 2);
        for (let i = 0; i < n; i++) pack(...off(x, z, 1.2, (i - (n - 1) / 2) * 4.2), 0.9 + rand() * 0.2);
        const [dx, dz] = off(x, z, -2.6, 0);
        gear.box(dx, y + 0.45, dz, 0.9, 0.85, n * 4.2, yaw, DUCT);
        for (let i = 0; i <= n; i++) gear.box(...((p) => [p[0], y, p[1]] as const)(off(x, z, -2.6, (i - n / 2) * 4)), 1.1, 0.45, 0.14, yaw, CURB);
      },
    },
    {
      r: 11,
      share: 0.17, // a long duct with a bend
      put: (x, z) => {
        const n = 14 + rand() * 6;
        gear.box(x, y + 0.5, z, n, 0.8, 1, yaw, DUCT);
        gear.box(...((p) => [p[0], y + 0.5, p[1]] as const)(off(x, z, n / 2 - 0.5, 2.5)), 1, 0.8, 5, yaw, DUCT);
        for (let u = -n / 2 + 1; u < n / 2; u += 3) gear.box(...((p) => [p[0], y, p[1]] as const)(off(x, z, u, 0)), 0.14, 0.5, 1.2, yaw, CURB);
        solid(x, z, n, 1, 1.3);
      },
    },
    {
      r: 4.5,
      share: 0.24, // exhaust fans
      put: (x, z) => {
        const n = 2 + Math.floor(rand() * 4);
        for (let i = 0; i < n; i++) {
          const [fx, fz] = off(x, z, (i % 3) * 2.6 - 2.6, i < 3 ? -1.3 : 1.3);
          gear.box(fx, y, fz, 1, 0.4, 1, yaw, CURB);
          gear.drum(fx, y + 0.4, fz, 0.4, 0.5, UNIT, UNIT, 8);
          gear.drum(fx, y + 0.9, fz, 0.62, 0.26, 0xb5b8b4, 0xd6d8d4, 8);
        }
      },
    },
    {
      r: 8.5,
      share: 0.09, // cooling towers
      put: (x, z) => {
        for (const v of [-3, 3]) {
          const [tx, tz] = off(x, z, 0, v);
          gear.box(tx, y, tz, 5.4, 0.5, 5, yaw, CURB);
          gear.box(tx, y + 0.5, tz, 5, 3.6, 4.6, yaw, 0xb4b8ae);
          gear.box(tx, y + 1, tz, 5.06, 1.5, 4.1, yaw, DARK);
          gear.drum(tx, y + 4.1, tz, 1.75, 0.95, 0xc7cac3, 0x26282a, 14);
        }
        solid(x, z, 5.4, 11, 4.2);
        gear.box(...((p) => [p[0], y + 0.3, p[1]] as const)(off(x, z, -5, 0)), 0.45, 0.45, 9, yaw, 0x5d7f8c);
      },
    },
    {
      r: 6,
      share: 0.12, // skylights
      put: (x, z) => {
        for (let i = 0; i < 4; i++) {
          const [lx, lz] = off(x, z, 0, (i - 1.5) * 2.6);
          gear.box(lx, y, lz, 4.2, 0.4, 1.8, yaw, 0xd9d8d2);
          gear.box(lx, y + 0.4, lz, 3.9, 0.14, 1.5, yaw, 0x63788a);
        }
      },
    },
    {
      r: 4,
      share: 0.08, // the head of a stair
      put: (x, z) => {
        gear.box(x, y, z, 4.6, 2.8, 3.4, yaw, 0xcdc2ad);
        gear.box(x, y + 2.8, z, 4.9, 0.22, 3.7, yaw, 0xa39a88);
        gear.box(...((p) => [p[0], y, p[1]] as const)(off(x, z, 1, 1.68)), 1.1, 2.1, 0.12, yaw, 0x55606a);
        solid(x, z, 4.6, 3.4, 3);
      },
    },
  ];
  const want = Math.min(70, Math.round((area - decks.reduce((sum, d) => sum + areaOf(d.outline), 0)) / 420));
  for (let tries = 0, put = 0; tries < want * 14 && put < want; tries++) {
    let roll = rand();
    const kind = kinds.find((k) => (roll -= k.share) < 0) ?? kinds[2];
    const [x, z] = [x0 + rand() * (x1 - x0), z0 + rand() * (z1 - z0)];
    if (!room(x, z, kind.r)) continue;
    used.push([x, z, kind.r]);
    kind.put(x, z);
    put++;
  }
  const g = gear.take();
  if (!g) return;
  const m = new THREE.Mesh(b.res.geometry(g), b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide })));
  m.castShadow = true;
  m.receiveShadow = true;
  m.name = 'roof-gear';
  b.add(m);
}
