// The Hard Rock guitar tower as it stands (`?district=heroGuitar`; the strip district brings it along with the north): a 660 ft guitar of blue glass
// with its six strings, over a podium that is still open steel, behind the site's banner fence. Nothing here opens yet, so nothing looks as if it does.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { hash32 } from '../world/buildingGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { HEIGHT_M, PROFILE, TOWER_ID } from './heroGuitarFacts.ts';
import { collector, mat, picture, type Ctx, type Pt } from './mandalayHeroKit.ts';
import { lanes } from './laneClear.ts';

const ID = 'hero-guitar';
const SITE = { x0: -80, x1: 50, z0: -728, z1: -648 } as const;
/** Half a mile: how far off the district is already asked for. */
const SEEN_FROM = 800;
const ORIGIN = { x: (SITE.x0 + SITE.x1) / 2, z: (SITE.z0 + SITE.z1) / 2 };
const AREAS = import.meta.glob('../../data/osm/areas/strip/e-01_n+02.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

const WIDTH_M = 96;
const PODIUM_M = 21;

function* buildGuitar(b: DistrictBuilder, ring: Pt[]): Generator<string, void, void> {
  b.zone('Hard Rock Guitar Tower', SITE.x0 - ORIGIN.x, SITE.x1 - ORIGIN.x, SITE.z0 - ORIGIN.z, SITE.z1 - ORIGIN.z);
  const xs = ring.map((p) => p[0] - ORIGIN.x);
  const zs = ring.map((p) => p[1] - ORIGIN.z);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const north = Math.min(...zs);
  const south = Math.max(...zs);
  const c = collector();

  // ---- the glass: floor lines and mullions over two blues, the darker one swept across as the body's shading
  const glassPaint = (night: boolean) => (g: Ctx) => {
    g.fillStyle = night ? '#0d2236' : '#63b9d2';
    g.fillRect(0, 0, 512, 1024);
    g.fillStyle = night ? '#0a1830' : '#4f84b8';
    g.beginPath();
    g.moveTo(330, 0);
    g.bezierCurveTo(340, 300, 390, 520, 340, 690);
    g.bezierCurveTo(300, 830, 240, 940, 200, 1024);
    g.lineTo(512, 1024);
    g.lineTo(512, 0);
    g.fill();
    g.beginPath();
    g.moveTo(150, 230);
    g.bezierCurveTo(110, 420, 160, 560, 260, 660);
    g.bezierCurveTo(200, 500, 190, 380, 230, 260);
    g.fill();
    g.fillStyle = night ? 'rgba(90,150,200,0.25)' : 'rgba(225,245,255,0.75)';
    for (let y = 0; y < 1024; y += 24) g.fillRect(0, y, 512, 3);
    g.fillStyle = night ? 'rgba(0,0,0,0.4)' : 'rgba(30,60,100,0.35)';
    for (let x = 0; x < 512; x += 11) g.fillRect(x, 0, 2, 1024);
    if (!night) return;
    // work lights left on, floor by floor
    g.fillStyle = '#ffe2a8';
    for (let row = 0; row < 42; row++) for (let col = 0; col < 46; col++) if (hash32(`guitar:${row}:${col}`) % 100 < 4) g.fillRect(col * 11 + 3, row * 24 + 8, 6, 9);
  };
  const glass = mat(b, { map: picture(b, 512, 1024, glassPaint(false)), emissiveMap: picture(b, 512, 1024, glassPaint(true)), emissive: 0xffffff, roughness: 0.18, metalness: 0.35, side: THREE.DoubleSide }, 0.9, true);
  const silver = mat(b, { color: 0xdfe4ea, roughness: 0.35, metalness: 0.5, emissive: 0x6a86a8 }, 0.6, true);
  const concrete = mat(b, { color: 0x8c8a86, roughness: 0.95 }, 0, true);
  const steel = mat(b, { color: 0x4a3c36, roughness: 0.7, metalness: 0.4 });
  const lamp = mat(b, { color: 0xfff2d0, emissive: 0xffd890 }, 1.4, true);
  const beacon = mat(b, { color: 0x801810, emissive: 0xff2a1a }, 2, true);

  // ---- the body: its two faces, then the curved side between them
  const outline = [...PROFILE.map(([y, h]) => new THREE.Vector2(h, y)), ...[...PROFILE].reverse().map(([y, h]) => new THREE.Vector2(-h, y))];
  const faceOf = (z: number, toSouth: boolean): THREE.BufferGeometry => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(outline));
    const pos = g.getAttribute('position');
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / WIDTH_M + 0.5, pos.getY(i) / HEIGHT_M);
    if (!toSouth) g.rotateY(Math.PI);
    g.translate(cx, 0, z);
    return g;
  };
  c.put(faceOf(south, true), glass);
  c.put(faceOf(north, false), glass);
  for (const side of [-1, 1]) {
    for (let i = 0; i + 1 < PROFILE.length; i++) {
      const [y0, h0] = PROFILE[i];
      const [y1, h1] = PROFILE[i + 1];
      const x0 = cx + side * h0;
      const x1 = cx + side * h1;
      const [u0, u1] = [0.02, 0.02 + (south - north) / WIDTH_M];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, south, x0, y0, north, x1, y1, north, x0, y0, south, x1, y1, north, x1, y1, south], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, y0 / HEIGHT_M, u1, y0 / HEIGHT_M, u1, y1 / HEIGHT_M, u0, y0 / HEIGHT_M, u1, y1 / HEIGHT_M, u0, y1 / HEIGHT_M], 2));
      g.computeVertexNormals();
      c.put(g, glass);
    }
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, cast = true) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    c.put(g, m, cast);
  };
  box(54, 1.2, south - north, cx, HEIGHT_M + 0.6, (north + south) / 2, concrete);
  for (const dx of [-22, 22]) box(1.2, 1.2, 1.2, cx + dx, HEIGHT_M + 1.8, (north + south) / 2, beacon, false);
  yield 'guitar body';

  // ---- the six strings and their bridge, on both faces
  for (const z of [south + 0.7, north - 0.7]) {
    for (let i = 0; i < 6; i++) box(0.8, HEIGHT_M + 3 - 92, 1, cx - 6.5 + i * 2.6, (HEIGHT_M + 3 + 92) / 2, z, silver);
    box(16.5, 2.6, 1.6, cx, 91, z, silver);
  }

  // ---- the podium, still open steel: columns, three floors of beams, a slab here and there, work lamps
  const rows = [south + 16, south + 8, south + 0.8, north - 0.8, north - 9, north - 17];
  const cols = Array.from({ length: 13 }, (_, i) => cx - 45 + i * 8.5);
  for (const z of rows) for (const x of cols) box(0.6, PODIUM_M, 0.6, x, PODIUM_M / 2, z, steel);
  for (const y of [7, 14, PODIUM_M]) {
    for (const z of rows) box(102.6, 0.5, 0.35, cx + 6, y, z, steel, false);
    for (const x of cols) box(0.35, 0.5, rows[0] - rows[2], x, y, (rows[0] + rows[2]) / 2, steel, false);
    for (const x of cols) box(0.35, 0.5, rows[3] - rows[5], x, y, (rows[3] + rows[5]) / 2, steel, false);
  }
  for (const [z0, z1] of [[rows[2], rows[0]], [rows[5], rows[3]]]) box(102, 0.35, z1 - z0, cx + 6, 6.8, (z0 + z1) / 2, concrete);
  cols.forEach((x, i) => {
    if (i % 2) return;
    box(0.5, 0.5, 0.5, x, 6, rows[0] + 0.4, lamp, false);
    box(0.5, 0.5, 0.5, x + 4, 13, rows[0] + 0.4, lamp, false);
  });
  b.collider(cx - 48, cx + 57, rows[5] - 0.5, rows[0] + 0.5, 0, PODIUM_M, true);
  b.collider(cx - WIDTH_M / 2, cx + WIDTH_M / 2, north, south, PODIUM_M, HEIGHT_M, true);
  yield 'guitar podium';

  // ---- the banner fence between the site and the Strip
  const banner = picture(b, 512, 128, (g) => {
    g.fillStyle = '#1a1614';
    g.fillRect(0, 0, 512, 128);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#e8b040';
    g.font = 'bold 60px Georgia, serif';
    g.fillText('Hard Rock', 256, 50);
    g.fillStyle = '#f0e8d8';
    g.font = 'bold 22px Arial';
    g.fillText('HOTEL & CASINO · LAS VEGAS', 256, 100);
  });
  const fence = mat(b, { map: banner, emissiveMap: banner, emissive: 0xffffff, roughness: 0.8, side: THREE.DoubleSide }, 0.45);
  const from: Pt = [26 - ORIGIN.x, -652 - ORIGIN.z];
  const to: Pt = [46 - ORIGIN.x, -722 - ORIGIN.z];
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const run = new THREE.PlaneGeometry(len, 3);
  const uv = run.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * len) / 12);
  run.rotateY(Math.atan2(-(to[1] - from[1]), to[0] - from[0]));
  run.translate((from[0] + to[0]) / 2, 1.5, (from[1] + to[1]) / 2);
  c.put(run, fence);
  for (let d = 0; d < len; d += 3) {
    const x = from[0] + ((to[0] - from[0]) * d) / len;
    const z = from[1] + ((to[1] - from[1]) * d) / len;
    b.collider(x - 0.6, x + 1.4, z - 3, z, 0, 3, true);
  }
  c.done(b);
  b.light(0xffd890, 20, 40, cx + 20, 8, rows[0] + 4, 0.05);
  b.light(0xffd890, 20, 40, cx - 20, 8, rows[0] + 4, 0.05);
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ID)) return [ID];
  const chunks = await Promise.all(Object.values(AREAS).map((load) => load()));
  const ring = chunks.flatMap((c) => c.areas).find((a) => a.id === TOWER_ID)?.polys[0].o as Pt[] | undefined;
  if (!ring) return [];
  const clear = await lanes();
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  // two callers (the hero loader and the strip district) may have got here together
  if (registry.has(ID)) return [ID];
  registry.add({
    id: ID,
    bounds: { minX: SITE.x0 - SEEN_FROM, maxX: SITE.x1 + SEEN_FROM, minZ: SITE.z0 - SEEN_FROM, maxZ: SITE.z1 + SEEN_FROM },
    origin: { x: ORIGIN.x, z: ORIGIN.z },
    version: 1,
    estimate: { vertices: 14000, geometryMB: 0.6, canvasMB: 6 },
    build: function* (b) {
      yield* buildGuitar(b, ring);
      yield* clear.keepClear(b);
    },
  });
  return [ID];
}
