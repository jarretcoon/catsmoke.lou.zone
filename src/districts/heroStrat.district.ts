// The Strat at true size, by hand (`?district=heroStrat`; the strip district brings it along with the north). The 350 m tower: three tapering
// legs round a shaft, the pod with its lattice bowl under a wider glass one, the rides on the roof and the mast; the hotel behind it on the
// map's outline; and the street front as it has been since the makeover of 2019 and 2020 (heroStratStreet.ts).
//
// Two districts. The tower and the hotel are wanted from anywhere on the Strip, so they are light and have no colliders; the base, the
// entrance, the plaza and everything solid load when the player is near.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { hash32, rng } from '../world/buildingGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { COLLAR, GLASS, HOTEL_ID, HOTEL_M, LATTICE, LEG, LEG_ANGLES, MAST, PODIUM_ID, ROOF, SHAFT, TOWER } from './heroStratFacts.ts';
import { ORIGIN, SITE } from './heroStratPlan.ts';
import { finish, plaza, podium, porte } from './heroStratStreet.ts';
import { collector, deck, edges, flatRoof, mat, picture, sign, tube, wall, type Ctx, type Pt } from './mandalayHeroKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { raiseDistrict } from './rowKit.ts';

const ID = 'hero-strat';
const FAR_ID = 'hero-strat-far';
/** How far off the street front is asked for. */
const NEAR_FROM = 800;
/** The tower and the hotel: from the whole Strip. */
const FAR_BOUNDS = { minX: -1700, maxX: 2300, minZ: -4500, maxZ: 5700 } as const;
const AREAS = import.meta.glob('../../data/osm/areas/strat/e{+00,+01}_n+04.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

/** One leg: a tapering slab from the shaft outwards, at angle `a` round the axis, given in district-local numbers about (cx, cz). */
function leg(cx: number, cz: number, a: number): THREE.BufferGeometry {
  const ux = Math.cos(a);
  const uz = Math.sin(a);
  const at = (r: number, side: number, y: number): number[] => [cx + ux * r - uz * side, y, cz + uz * r + ux * side];
  const pos: number[] = [];
  const quad = (p: number[], q: number[], r: number[], s: number[]): void => {
    pos.push(...p, ...q, ...r, ...p, ...r, ...s);
  };
  for (let i = 0; i + 1 < LEG.length; i++) {
    const l = LEG[i];
    const h = LEG[i + 1];
    const [lt, ht] = [l.thick / 2, h.thick / 2];
    // outer face, the two sides, inner face
    quad(at(l.out, -lt, l.y), at(h.out, -ht, h.y), at(h.out, ht, h.y), at(l.out, lt, l.y));
    quad(at(l.out, lt, l.y), at(h.out, ht, h.y), at(h.in, ht, h.y), at(l.in, lt, l.y));
    quad(at(l.in, -lt, l.y), at(h.in, -ht, h.y), at(h.out, -ht, h.y), at(l.out, -lt, l.y));
    quad(at(l.in, lt, l.y), at(h.in, ht, h.y), at(h.in, -ht, h.y), at(l.in, -lt, l.y));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** A band of the pod: its profile turned about the axis. */
function turned(profile: readonly [number, number][], cx: number, cz: number, sides = 40): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  g.translate(cx, 0, cz);
  return g;
}

/** A ring from r0 to r1, y0 to y1, about (cx, cz). */
const drum = (cx: number, cz: number, r0: number, r1: number, y0: number, y1: number, sides = 40): THREE.BufferGeometry => {
  const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1, true);
  g.translate(cx, (y0 + y1) / 2, cz);
  return g;
};

function* buildFar(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>): Generator<string, void, void> {
  const [ox, oz] = [TOWER.x, TOWER.z];
  const c = collector();
  const cream = mat(b, { color: 0xeee3c6, roughness: 0.75, emissive: 0xffd9a0, side: THREE.DoubleSide }, 0.32, true);
  for (const a of LEG_ANGLES) c.put(leg(0, 0, a), cream);
  c.put(drum(0, 0, SHAFT.base, SHAFT.top, 0, 236, 18), cream);
  c.put(turned(COLLAR, 0, 0), cream);

  // the lattice bowl: a diamond net over dark glass, its lines lit green after dark
  const net = (bg: string, line: string, width: number) => (g: Ctx) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 64);
    g.strokeStyle = line;
    g.lineWidth = width;
    for (let x = -64; x < 576; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 32, 64);
      g.moveTo(x + 32, 0);
      g.lineTo(x, 64);
      g.stroke();
    }
  };
  const lattice = mat(b, { map: picture(b, 512, 64, net('#1c232a', '#c8ccc8', 3)), emissiveMap: picture(b, 512, 64, net('#000000', '#50ff70', 2)), emissive: 0xffffff, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }, 0.9, true);
  c.put(turned(LATTICE, 0, 0), lattice);

  // the wide glass bowl: the observation floors, a few windows lit
  const panes = (night: boolean) => (g: Ctx) => {
    const r = rng(hash32('strat-pod'));
    g.fillStyle = night ? '#000000' : '#141a22';
    g.fillRect(0, 0, 512, 64);
    for (let x = 0; x < 512; x += 8) {
      for (const y of [8, 30]) {
        const lit = r() < 0.3;
        g.fillStyle = night ? (lit ? '#ffd9a0' : '#000000') : lit ? '#3a4858' : '#232c38';
        g.fillRect(x + 1, y, 6, 14);
      }
    }
    g.fillStyle = night ? '#ff3040' : '#6a6e74';
    g.fillRect(0, 56, 512, 3);
  };
  const glass = mat(b, { map: picture(b, 512, 64, panes(false)), emissiveMap: picture(b, 512, 64, panes(true)), emissive: 0xffffff, roughness: 0.15, metalness: 0.55, side: THREE.DoubleSide }, 1.1, true);
  c.put(turned(GLASS, 0, 0), glass);
  const dark = mat(b, { color: 0x3a4048, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }, 0, true);
  c.put(turned(ROOF, 0, 0, 32), dark);
  yield 'strat tower';

  // ---- the rides on the roof (standing still: nobody can get up there)
  const yellow = mat(b, { color: 0xe8b830, roughness: 0.5, metalness: 0.4, emissive: 0x806010 }, 0.8, true);
  const red = mat(b, { color: 0xc81e28, roughness: 0.5, metalness: 0.3, emissive: 0xff2030 }, 0.9, true);
  const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  // X-Scream: the see-saw track out over the edge; Insanity: the arm with its hanging seats
  c.put(tube(v(2, 273, 2), v(24, 276, 22), 0.8, 0.8, 6, false), yellow);
  c.put(tube(v(-3, 272, 0), v(-30, 279, -6), 0.9, 0.9, 6, false), red);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    c.put(tube(v(-30, 279, -6), v(-30 + Math.cos(a) * 4, 275, -6 + Math.sin(a) * 4), 0.3, 0.3, 4, false), yellow);
  }
  // the mast: a tapering lattice in red and white bands, Big Shot's car ring on it, a red lamp on the tip
  const white = mat(b, { color: 0xe8e8e8, roughness: 0.6, emissive: 0x505050 }, 0.5, true);
  const steps = 10;
  const rise = (MAST.to - MAST.from) / steps;
  for (let i = 0; i < steps; i++) {
    const [y0, y1] = [MAST.from + i * rise, MAST.from + (i + 1) * rise];
    const [r0, r1] = [MAST.base + ((MAST.top - MAST.base) * i) / steps, MAST.base + ((MAST.top - MAST.base) * (i + 1)) / steps];
    const paint = i % 2 ? white : red;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const n = ((k + 1) / 3) * Math.PI * 2;
      c.put(tube(v(Math.cos(a) * r0, y0, Math.sin(a) * r0), v(Math.cos(a) * r1, y1, Math.sin(a) * r1), 0.28, 0.28, 4), paint, false);
      c.put(tube(v(Math.cos(a) * r0, y0, Math.sin(a) * r0), v(Math.cos(n) * r1, y1, Math.sin(n) * r1), 0.16, 0.16, 3), paint, false);
    }
  }
  const car = new THREE.TorusGeometry(3.4, 0.7, 6, 20);
  car.rotateX(Math.PI / 2);
  car.translate(0, 302, 0);
  c.put(car, yellow, false);
  const lamp = mat(b, { color: 0xff2020, emissive: 0xff1010 }, 2.4, true);
  const tip = new THREE.SphereGeometry(1.1, 8, 6);
  tip.translate(0, MAST.to - 1.1, 0);
  c.put(tip, lamp, false);
  yield 'strat rides';

  // ---- the hotel: cream, banded with gold-tinted windows, on the map's outline
  const bands = (night: boolean) => (g: Ctx) => {
    const r = rng(hash32('strat-hotel'));
    g.fillStyle = night ? '#000000' : '#e6dcc0';
    g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 16; col++) {
        const lit = r() < 0.17;
        g.fillStyle = night ? (lit ? '#ffd08a' : '#000000') : lit ? '#8a7448' : '#5e5438';
        g.fillRect(col * 32, row * 42.66 + 13, 30, 22);
        if (night) continue;
        const y = row * 42.66 + 13;
        g.fillStyle = 'rgba(235,240,250,0.16)';
        g.fillRect(col * 32, y, 30, 8);
        g.fillStyle = 'rgba(0,0,0,0.4)';
        g.fillRect(col * 32, y, 30, 1.5);
        g.fillRect(col * 32 + 14.6, y, 0.9, 22);
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.fillRect(col * 32, y + 22, 32, 1);
        g.fillStyle = 'rgba(90,74,40,0.25)';
        g.fillRect(col * 32, y + 23, 32, 0.8);
      }
    }
  };
  const windows = mat(b, { map: picture(b, 512, 512, bands(false), 2), emissiveMap: picture(b, 512, 512, bands(true)), emissive: 0xffffff, roughness: 0.45, metalness: 0.2 }, 0.9, true);
  const plain = mat(b, { color: 0xe6dcc0, roughness: 0.85, emissive: 0x806850 }, 0.3, true);
  const ring = rings.get(HOTEL_ID)!.map(([x, z]): Pt => [x - ox, z - oz]);
  // the picture is 16 bays of 2.6 m by 12 floors of 3.2 m
  for (const e of edges(ring)) {
    if (e.len < 6) c.put(wall(e.p, e.q, 0, HOTEL_M, e.n, 0, 1, 0, 1), plain);
    else {
      c.put(wall(e.p, e.q, 0, HOTEL_M - 4, e.n, 0, e.len / 42, 0, (HOTEL_M - 4) / 38.4), windows);
      c.put(wall(e.p, e.q, HOTEL_M - 4, HOTEL_M, e.n, 0, 1, 0, 1), plain);
    }
  }
  flatRoof(b, c, ring, HOTEL_M, deck(b, 0x9c8f78, true));
  // the name down the blind end wall of each wing, a letter under the other
  for (const [x, z] of [[1398, -3553.7], [1557.9, -3739.5]] as const) {
    const end = edges(ring).filter((e) => e.len > 15).sort((p, q) => Math.hypot((p.p[0] + p.q[0]) / 2 + ox - x, (p.p[1] + p.q[1]) / 2 + oz - z) - Math.hypot((q.p[0] + q.q[0]) / 2 + ox - x, (q.p[1] + q.q[1]) / 2 + oz - z))[0];
    c.put(wall(end.p, end.q, 0, HOTEL_M, end.n, 0, 1, 0, 1).translate(end.n[0] * 0.15, 0, end.n[1] * 0.15), plain);
    sign(b, 'STRAT', (end.p[0] + end.q[0]) / 2, HOTEL_M - 24, (end.p[1] + end.q[1]) / 2, end.n, 9, 40, { day: '#2f7fc4', night: '#46b0ff', tall: true });
  }
  c.done(b);
  yield 'strat hotel';
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the two districts. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ids = [FAR_ID, ID];
  if (registry.has(ID)) return ids;
  const chunks = await Promise.all(Object.values(AREAS).map((load) => load()));
  const wanted = new Set<string>([PODIUM_ID, HOTEL_ID]);
  const rings = new Map<string, Pt[]>();
  for (const ch of chunks) for (const a of ch.areas) if (wanted.has(a.id)) rings.set(a.id, a.polys[0].o as Pt[]);
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  // two callers (the hero loader and the strip district) may have got here together
  if (registry.has(FAR_ID)) return ids;
  registry.add({
    id: FAR_ID,
    bounds: { ...FAR_BOUNDS },
    origin: { x: TOWER.x, z: TOWER.z },
    version: 1,
    estimate: { vertices: 9000, geometryMB: 0.5, canvasMB: 3 },
    build: (b) => buildFar(b, rings),
  });
  await raiseDistrict(tidy, {
    id: ID,
    zone: 'The Strat',
    origin: ORIGIN,
    site: SITE,
    seenFrom: NEAR_FROM,
    paving: null,
    estimate: { vertices: 95000, geometryMB: 5, canvasMB: 16 },
    pieces: [(b) => podium(b, rings.get(PODIUM_ID)!), porte, (b) => plaza(b, (x, z, r) => clear.blocks(x, z, r)), finish],
  });
  return ids;
}
