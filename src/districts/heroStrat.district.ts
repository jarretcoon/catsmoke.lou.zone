// The Strat at true size, by hand (`?district=heroStrat`; the strip district brings it along with the north). The 350 m tower: three tapering
// legs round a shaft, the pod with its lattice bowl under a wider glass one, the rides on the roof and the mast; the hotel behind it on the
// map's outline; the casino base with the round glass entrance, whose doors are closed.
//
// Two districts. The tower and the hotel are wanted from anywhere on the Strip, so they are light and have no colliders; the base, the
// entrance and everything solid load when the player is near.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { footprintBoxes, hash32, rng } from '../world/buildingGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { COLLAR, DRUM, GLASS, HOTEL_ID, HOTEL_M, LATTICE, LEG, LEG_ANGLES, MAST, PODIUM_ID, PODIUM_M, ROOF, SHAFT, TOWER } from './heroStratFacts.ts';
import { collector, deck, edges, flatRoof, mat, picture, sign, tube, wall, type Ctx, type Pt } from './mandalayHeroKit.ts';
import { lanes } from './laneClear.ts';

const ID = 'hero-strat';
const FAR_ID = 'hero-strat-far';
const SITE = { x0: 1315, x1: 1640, z0: -3780, z1: -3500 } as const;
/** How far off the base and the solid walls are asked for. */
const NEAR_FROM = 800;
/** The tower and the hotel: from the whole Strip. */
const FAR_BOUNDS = { minX: -1700, maxX: 2300, minZ: -4500, maxZ: 5700 } as const;
const AREAS = import.meta.glob('../../data/osm/areas/strat/e{+00,+01}_n+04.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

type Collected = ReturnType<typeof collector>;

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
  c.done(b);
  // the name near the top of the longest wall that looks towards the Boulevard
  const face = edges(ring).filter((e) => e.n[0] > 0.4).sort((p, q) => q.len - p.len)[0];
  if (face) sign(b, 'THE STRAT', (face.p[0] + face.q[0]) / 2, HOTEL_M - 7, (face.p[1] + face.q[1]) / 2, face.n, Math.min(32, face.len * 0.8), 6, { day: '#c01828', night: '#ff3040', tall: true });
  yield 'strat hotel';
}

/** A pair of doors of the entrance that stays shut: two leaves and a card that sends you to the open one, `w` wide, facing outwards at angle `a` of the drum. */
function doors(b: DistrictBuilder, c: Collected, cx: number, cz: number, a: number, w: number): void {
  const paint = (g: Ctx) => {
    g.fillStyle = '#24282e';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#10161e';
    g.fillRect(8, 8, 116, 116);
    g.fillRect(132, 8, 116, 116);
    g.fillStyle = '#c8ccd0';
    g.fillRect(104, 66, 16, 5);
    g.fillRect(136, 66, 16, 5);
    g.fillStyle = '#f4f0e8';
    g.fillRect(70, 26, 116, 30);
    g.fillStyle = '#b01c24';
    g.font = 'bold 22px Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('NEXT DOOR', 128, 42, 104); // (the open one is a few steps south: insideStrat.district.ts)
  };
  const m = mat(b, { map: picture(b, 256, 128, paint), roughness: 0.4 });
  const n: Pt = [Math.cos(a), Math.sin(a)];
  const r = DRUM.r + 0.25;
  const mid: Pt = [cx + n[0] * r, cz + n[1] * r];
  const side: Pt = [-n[1] * (w / 2), n[0] * (w / 2)];
  c.put(wall([mid[0] + side[0], mid[1] + side[1]], [mid[0] - side[0], mid[1] - side[1]], 0, 3.4, n, 0, 1, 0, 1), m, false);
}

function* buildNear(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>, origin: { x: number; z: number }): Generator<string, void, void> {
  b.zone('The Strat', SITE.x0 - origin.x, SITE.x1 - origin.x, SITE.z0 - origin.z, SITE.z1 - origin.z);
  const local = (id: string): Pt[] => rings.get(id)!.map(([x, z]) => [x - origin.x, z - origin.z]);
  const [cx, cz] = [TOWER.x - origin.x, TOWER.z - origin.z];
  const c = collector();

  // ---- the casino base: cream, a red fascia along the top, a dark band of glass at street level
  const cream = mat(b, { color: 0xe2d8bc, roughness: 0.85 });
  const red = mat(b, { color: 0xb0202c, roughness: 0.6, emissive: 0xff2838 }, 0.7);
  const dark = mat(b, { color: 0x1c2430, roughness: 0.15, metalness: 0.6, emissive: 0x302414 }, 0.8);
  const podium = local(PODIUM_ID);
  for (const e of edges(podium)) {
    c.put(wall(e.p, e.q, 0, PODIUM_M, e.n, 0, 1, 0, 1), cream);
    if (e.len < 3) continue;
    const out = (p: Pt, d: number): Pt => [p[0] + e.n[0] * d, p[1] + e.n[1] * d];
    c.put(wall(out(e.p, 0.12), out(e.q, 0.12), PODIUM_M - 2.2, PODIUM_M - 0.6, e.n, 0, 1, 0, 1), red, false);
    c.put(wall(out(e.p, 0.1), out(e.q, 0.1), 1, 4.2, e.n, 0, 1, 0, 1), dark, false);
  }
  flatRoof(b, c, podium, PODIUM_M, deck(b, 0x8e8470));
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: podium, h: [] })) b.collider(x0, x1, z0, z1, 0, PODIUM_M, true);
  yield 'strat base';

  // ---- the round glass entrance under the red ring, its doors closed
  const mullions = (g: Ctx) => {
    g.fillStyle = '#2a3c50';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#c8ccd0';
    for (let x = 0; x < 512; x += 16) g.fillRect(x, 0, 2, 128);
    for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 512, 2);
  };
  const panes = picture(b, 512, 128, mullions);
  const glass = mat(b, { map: panes, emissiveMap: panes, emissive: 0xffe0b0, roughness: 0.12, metalness: 0.5 }, 0.8);
  c.put(drum(cx, cz, DRUM.r, DRUM.r, 0, DRUM.high), glass);
  c.put(drum(cx, cz, DRUM.ring, DRUM.ring, DRUM.high, DRUM.ringTop), red);
  const under = new THREE.RingGeometry(DRUM.r, DRUM.ring, 40);
  under.rotateX(Math.PI / 2);
  under.translate(cx, DRUM.high, cz);
  c.put(under, red, false);
  const over = new THREE.RingGeometry(0.1, DRUM.ring, 40);
  over.rotateX(-Math.PI / 2);
  over.translate(cx, DRUM.ringTop, cz);
  c.put(over, cream);
  for (const a of [-0.62, 0.62]) doors(b, c, cx, cz, a, 7);
  const round = Array.from({ length: 24 }, (_, i): Pt => [cx + Math.cos((i / 24) * Math.PI * 2) * DRUM.r, cz + Math.sin((i / 24) * Math.PI * 2) * DRUM.r]);
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: round, h: [] })) b.collider(x0, x1, z0, z1, 0, DRUM.high, true);
  // the feet of the legs, outside the entrance
  for (const a of LEG_ANGLES) {
    for (let r = DRUM.r; r < LEG[0].out; r += 3) {
      const [x, z] = [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
      b.collider(x - 2, x + 2, z - 2, z + 2, 0, 30, true);
    }
  }
  c.done(b);
  // the marquee on the Boulevard leg
  const face = cx + 25.3; // the leg leans in: this clears it at the board's foot
  sign(b, 'THE STRAT', face, 44, cz, [1, 0], 17, 6, { day: '#ffffff', night: '#ff4858', board: '#10182c' });
  sign(b, 'TOWER · CASINO · HOTEL', face + 0.2, 38.6, cz, [1, 0], 17, 2.2, { day: '#ffd870', night: '#ffd870', board: '#10182c' });
  b.light(0xff5060, 14, 40, cx + DRUM.ring + 6, 8, cz, 0.1);
  b.light(0xffe0b0, 24, 45, cx + DRUM.ring + 8, 6, cz + 16, 0.1);
  yield 'strat entrance';
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the two districts. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ids = [FAR_ID, ID];
  if (registry.has(ID)) return ids;
  const chunks = await Promise.all(Object.values(AREAS).map((load) => load()));
  const wanted = new Set<string>([PODIUM_ID, HOTEL_ID]);
  const rings = new Map<string, Pt[]>();
  for (const ch of chunks) for (const a of ch.areas) if (wanted.has(a.id)) rings.set(a.id, a.polys[0].o as Pt[]);
  const clear = await lanes();
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  // two callers (the hero loader and the strip district) may have got here together
  if (registry.has(ID)) return ids;
  registry.add({
    id: FAR_ID,
    bounds: { ...FAR_BOUNDS },
    origin: { x: TOWER.x, z: TOWER.z },
    version: 1,
    estimate: { vertices: 9000, geometryMB: 0.5, canvasMB: 3 },
    build: (b) => buildFar(b, rings),
  });
  const origin = { x: (SITE.x0 + SITE.x1) / 2, z: (SITE.z0 + SITE.z1) / 2 };
  registry.add({
    id: ID,
    bounds: { minX: SITE.x0 - NEAR_FROM, maxX: SITE.x1 + NEAR_FROM, minZ: SITE.z0 - NEAR_FROM, maxZ: SITE.z1 + NEAR_FROM },
    origin,
    version: 1,
    estimate: { vertices: 6000, geometryMB: 0.4, canvasMB: 2 },
    build: function* (b) {
      yield* buildNear(b, rings, origin);
      yield* clear.keepClear(b);
    },
  });
  return ids;
}
