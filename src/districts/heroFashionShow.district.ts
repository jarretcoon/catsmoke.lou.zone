// Fashion Show at true size (`?district=heroFashionShow`; the strip district brings it along with the north): the Cloud over the Strip plaza on its two
// screen-wrapped masts, the curved glass front with its restaurants, and the stone mall behind, on the map's outlines.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { footprintBoxes, hash32 } from '../world/buildingGen.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { adopt } from './s1Welcome.ts';
import { CLOUD_ID, CLOUD_M, FRONT_ID, FRONT_M, MALL_ID, MALL_M, MAST_M } from './heroFashionShowFacts.ts';
import { collector, edges, mat, onOutline, picture, roof, sign, tube, wall, type Ctx, type Pt, deck, flatRoof } from './mandalayHeroKit.ts';
import { finishWindow, weather } from './facadePaint.ts';
import { lanes } from './laneClear.ts';
import { plazaFloor } from './plazaFloor.ts';
import { finishLeds, led as ledSign } from './ledBoards.ts';
import { show } from './ledArt.ts';
import type { LedPage } from './ledBoards.ts';

const ID = 'hero-fashionshow';
const SITE = { x0: 190, x1: 425, z0: -1502, z1: -1195 } as const;
/** Half a mile: how far off the district is already asked for. */
const SEEN_FROM = 800;
const ORIGIN = { x: (SITE.x0 + SITE.x1) / 2, z: (SITE.z0 + SITE.z1) / 2 };
const AREAS = import.meta.glob('../../data/osm/areas/strip/e+00_n+03.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

/** The masts stand on the Cloud's long axis, either side of its middle. */
const MASTS: Pt[] = [[321, -1310], [361, -1372]];

/** The Strip plaza under the Cloud, from the sidewalk to the glass; it runs on under both, so its own edges never show. */
const PLAZA: Pt[] = [[291, -1196], [421, -1428], [384, -1424], [330, -1345], [274, -1236]];

function* buildShow(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>): Generator<string, void, void> {
  b.zone('Fashion Show', SITE.x0 - ORIGIN.x, SITE.x1 - ORIGIN.x, SITE.z0 - ORIGIN.z, SITE.z1 - ORIGIN.z);
  const local = (id: string): Pt[] => rings.get(id)!.map(([x, z]) => [x - ORIGIN.x, z - ORIGIN.z]);
  const c = collector();
  const painted = (w: number, h: number, paint: (night: boolean) => (g: Ctx) => void, glow: number, rough = 0.8, sharp = 2) =>
    mat(b, { map: picture(b, w, h, paint(false), sharp), emissiveMap: picture(b, w, h, paint(true), sharp / 2), emissive: 0xffffff, roughness: rough }, glow);

  // ---- the mall: pale stone with shop glass at the foot, and the curved front in a grid of dark glass lit from inside
  const stone = painted(128, 256, (night) => (g) => {
    g.fillStyle = night ? '#2c2218' : '#cfc4ae';
    g.fillRect(0, 0, 128, 256);
    if (!night) weather(g, 128, 256, 0.27, 0.35);
    g.fillStyle = night ? '#000000' : '#bdb09a';
    for (let y = 0; y < 180; y += 30) g.fillRect(0, y, 128, 1);
    if (!night) {
      // big pale slabs: their upright joints, a light edge under each course
      for (let y = 0; y < 180; y += 30) {
        g.fillStyle = 'rgba(255,255,255,0.3)';
        g.fillRect(0, y + 1, 128, 0.4);
        g.fillStyle = 'rgba(120,106,84,0.5)';
        for (let x = (y % 60 ? 21 : 0); x < 128; x += 42) g.fillRect(x, y, 0.5, 30);
      }
    }
    for (let x = 6; x < 128; x += 42) {
      g.fillStyle = night ? '#ffcf8a' : '#3c4650';
      g.fillRect(x, 190, 34, 66);
      if (!night) {
        // what stands in the window: a pale floor, a lit back wall, and three figures in season colours
        g.fillStyle = 'rgba(236,222,196,0.42)';
        g.fillRect(x + 1, 200, 32, 50);
        g.fillStyle = 'rgba(250,244,230,0.5)';
        g.fillRect(x + 1, 248, 32, 6);
        const wear = ['#a8322e', '#2f5d86', '#d8a93a', '#3d6b4f', '#8a4a7c', '#22252b'];
        for (let i = 0; i < 3; i++) {
          const m = x + 7 + i * 10;
          g.fillStyle = '#d9c3a8';
          g.beginPath();
          g.arc(m, 212, 1.7, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = wear[(Math.round(x / 42) * 3 + i * 2) % 6];
          g.fillRect(m - 2.8, 214.4, 5.6, 13);
          g.fillStyle = '#3a3630';
          g.fillRect(m - 2, 227.4, 1.7, 21);
          g.fillRect(m + 0.3, 227.4, 1.7, 21);
        }
      }
      finishWindow(g, night, x, 190, 34, 66, { frame: '#3a3d40', up: 1, rail: 0.14 });
      g.fillStyle = night ? '#9a6a3a' : '#6a4a3a';
      g.fillRect(x, 180, 34, 9);
      if (!night) {
        g.fillStyle = 'rgba(255,255,255,0.2)';
        g.fillRect(x, 180, 34, 0.7);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.fillRect(x, 189, 34, 1.4);
      }
    }
  }, 0.7, 0.8, 4);
  const glass = painted(256, 256, (night) => (g) => {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const warm = hash32(`show:${row >> 1}:${col}`) % 100 < 55;
        g.fillStyle = night ? (warm ? '#c88c4c' : '#241c18') : ['#33434e', '#3b4d59', '#2c3a44'][hash32(`show-d:${row}:${col}`) % 3];
        g.fillRect(col * 32, row * 32, 32, 32);
      }
    }
    g.fillStyle = night ? '#140e08' : '#9aa2a8';
    for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 2, 256);
    for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 8);
  }, 0.85, 0.3);
  const led = mat(b, { color: 0xf4e8c8, emissive: 0xffd080 }, 1.4);
  const flat = deck(b, 0x989287);

  const standing: Pt[][] = [];
  for (const [id, height] of [[FRONT_ID, FRONT_M], [MALL_ID, MALL_M]] as const) {
    const ring = local(id);
    for (const e of edges(ring)) {
      if (standing.some((s) => onOutline((e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2, s))) continue;
      // the Strip is north-east of the front
      const showing = id === FRONT_ID && e.n[0] > 0.3;
      c.put(wall(e.p, e.q, 0, height, e.n, e.at / (showing ? 26 : 14), (e.at + e.len) / (showing ? 26 : 14), 0, 1), showing ? glass : stone);
      if (showing) {
        const out = (p: Pt): Pt => [p[0] + e.n[0] * 1.2, p[1] + e.n[1] * 1.2];
        c.put(wall(out(e.p), out(e.q), height - 0.4, height + 0.1, e.n, 0, 1, 0, 1), led, false);
        c.put(roof([e.p, e.q, out(e.q), out(e.p)], height + 0.1), flat, false);
      }
    }
    flatRoof(b, c, ring, height, flat);
    standing.push(ring);
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] })) b.collider(x0, x1, z0, z1, 0, height, true);
    yield `fashion show ${id}`;
  }

  // ---- the Cloud: the mapped saucer, domed above and below, silver, lit warm from underneath after dark
  const rim = local(CLOUD_ID);
  const mid: Pt = [(MASTS[0][0] + MASTS[1][0]) / 2 - ORIGIN.x, (MASTS[0][1] + MASTS[1][1]) / 2 - ORIGIN.z];
  const skin = mat(b, { color: 0xb9bcc0, roughness: 0.45, metalness: 0.45, side: THREE.DoubleSide }, 0, true);
  const belly = mat(b, { color: 0x9aa0a8, roughness: 0.6, metalness: 0.25, emissive: 0x9a7440, side: THREE.DoubleSide }, 0.55, true);
  const dome = (rings3: readonly (readonly [number, number])[]): THREE.BufferGeometry => {
    const pos: number[] = [];
    const at = (p: Pt, [scale, y]: readonly [number, number]): [number, number, number] => [mid[0] + (p[0] - mid[0]) * scale, y, mid[1] + (p[1] - mid[1]) * scale];
    for (let r = 0; r + 1 < rings3.length; r++) {
      for (let i = 0; i < rim.length; i++) {
        const p = rim[i];
        const q = rim[(i + 1) % rim.length];
        pos.push(...at(p, rings3[r]), ...at(q, rings3[r]), ...at(q, rings3[r + 1]), ...at(p, rings3[r]), ...at(q, rings3[r + 1]), ...at(p, rings3[r + 1]));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    g.computeVertexNormals();
    return g;
  };
  c.put(dome([[1, CLOUD_M + 1.2], [0.75, CLOUD_M + 2.8], [0.4, CLOUD_M + 3.8], [0, CLOUD_M + 4.2]]), skin);
  c.put(dome([[1, CLOUD_M], [0.75, CLOUD_M - 1.6], [0.4, CLOUD_M - 2.8], [0, CLOUD_M - 3.2]]), belly);
  c.put(dome([[1, CLOUD_M], [1, CLOUD_M + 1.2]]), skin);
  c.put(dome([[1.004, CLOUD_M + 0.45], [1.004, CLOUD_M + 0.75]]), led, false);
  yield 'fashion show cloud';

  // ---- the two masts: ringed steel, wrapped in screens, a lattice head with cables down to the rim
  const steel = painted(64, 128, (night) => (g) => {
    g.fillStyle = night ? '#1c1a16' : '#b4b6b8';
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = night ? '#000000' : '#4a4e52';
    for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 64, 3);
  }, 1, 0.45);
  // the screens go right round: every page is painted twice, so that one is in sight from any side
  const twice = (p: LedPage): LedPage => ({
    ...p,
    paint: (g, w, h) => {
      for (const at of [0, w / 2]) {
        g.save();
        g.translate(at, 0);
        g.beginPath();
        g.rect(0, 0, w / 2, h);
        g.clip();
        p.paint(g, w / 2, h);
        g.restore();
      }
    },
  });
  const screens = ledSign(b, {
    w: 31.4, h: 17, px: 20, hold: 6,
    pages: [
      show({ bg: ['#12a8d8', '#1c2c8c'], art: 'fashion', ink: '#ff4f8a', head: ['NEW', 'SEASON'], move: 'flow', change: 'push' }),
      show({ bg: ['#c81e5a', '#3a0620'], art: 'dancers', ink: '#ffd0a0', head: ['RUNWAY', 'SHOWS'], sub: 'INSIDE', move: 'rays', change: 'blinds' }),
      show({ bg: ['#f0a020', '#8a2a10'], art: 'bloom', ink: '#fff0c0', head: ['FASHION', 'SHOW'], sub: 'OVER 250 SHOPS', move: 'sparkle', change: 'wipe' }),
    ].map(twice),
  });
  const lattice = mat(b, { color: 0x5a5e64, roughness: 0.6, metalness: 0.5 }, 0, true);
  MASTS.forEach(([wx, wz], m) => {
    const x = wx - ORIGIN.x;
    const z = wz - ORIGIN.z;
    const v = (y: number, dx = 0, dz = 0) => new THREE.Vector3(x + dx, y, z + dz);
    const shaft = new THREE.CylinderGeometry(4.6, 4.6, 44, 16, 1, true);
    const uv = shaft.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 5);
    shaft.translate(x, 22, z);
    c.put(shaft, steel);
    const wrap = new THREE.CylinderGeometry(5, 5, 17, 16, 1, true);
    wrap.translate(x, 16.5, z);
    screens.on(wrap);
    const corners: [number, number][] = [[-3.5, -3.5], [3.5, -3.5], [3.5, 3.5], [-3.5, 3.5]];
    corners.forEach(([dx, dz], i) => {
      const [nx, nz] = corners[(i + 1) % 4];
      c.put(tube(v(44, dx, dz), v(MAST_M, dx, dz), 0.3, 0.3, 5), lattice);
      for (const y of [44, 49, MAST_M]) c.put(tube(v(y, dx, dz), v(y, nx, nz), 0.22, 0.22, 4), lattice);
      c.put(tube(v(44, dx, dz), v(49, nx, nz), 0.15, 0.15, 4), lattice, false);
      c.put(tube(v(49, dx, dz), v(MAST_M, nx, nz), 0.15, 0.15, 4), lattice, false);
    });
    // cables to the rim, out from this mast's end of the saucer
    const reach = rim.filter((p) => Math.hypot(p[0] - x, p[1] - z) < 45).filter((_, i) => i % 3 === 0);
    for (const p of reach) c.put(tube(v(MAST_M), new THREE.Vector3(p[0], CLOUD_M + 1.2, p[1]), 0.07, 0.07, 3), lattice, false);
    sign(b, 'FASHION SHOW', x + 4.8, 27.5, z + 1.6, [0.95, 0.32], 7.6, 3.4, { day: '#f4f0e4', night: '#ffffff', board: '#2a2622', tall: true });
    if (m === 0) sign(b, 'FASHION SHOW', x + 3.6, MAST_M + 2.4, z + 1.2, [0.95, 0.32], 13, 4.6, { day: '#f8f4e8', night: '#ffffff', board: '#201c18', tall: true });
    b.collider(x - 4, x + 4, z - 4, z + 4, 0, MAST_M, true);
  });
  c.done(b);
  yield 'fashion show masts';

  // ---- the names on the front and on the south wall
  const name = (text: string, ax: number, az: number, bx: number, bz: number, y: number, w: number, h: number, night: string) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n: Pt = [-(bz - az) / len, (bx - ax) / len];
    const out: Pt = n[0] > 0 ? n : [-n[0], -n[1]];
    sign(b, text, (ax + bx) / 2 - ORIGIN.x + out[0] * 0.9, y, (az + bz) / 2 - ORIGIN.z + out[1] * 0.9, out, w, h, { day: '#f8f4e8', night, board: '#26221e' });
  };
  name('FASHION SHOW', 343, -1329, 357, -1351, 14.5, 22, 4, '#ffffff');
  name('THE CAPITAL GRILLE', 398, -1399, 371, -1389, 17, 24, 3, '#ffe0a8');
  name("MAGGIANO'S", 398, -1399, 371, -1389, 7.4, 18, 3.4, '#ff6a40');
  name('Neiman Marcus', 285.2, -1237, 285.2, -1266, 14, 20, 3.2, '#ffffff');

  plazaFloor(b, PLAZA, { base: '#bdb6a8', joint: '#8f887c', along: [122, -223], pattern: 'band' }); // (the courses run along the Boulevard)
  // ---- palms between the sidewalk and the plaza
  const palms = new Merger();
  for (let t = 0.02; t < 1; t += 0.052) {
    const wx = 296 + 122 * t;
    const wz = -1199 - 223 * t;
    const seed = hash32(`show-palm:${Math.round(t * 100)}`) % 1000;
    const h = 9 + (seed % 5);
    palmInto(palms, wx - ORIGIN.x, wz - ORIGIN.z, h, seed, 0);
    b.collider(wx - ORIGIN.x - 0.3, wx - ORIGIN.x + 0.3, wz - ORIGIN.z - 0.3, wz - ORIGIN.z + 0.3, 0, h, true);
  }
  adopt(b, palms.flush(b));
  for (const [wx, wz] of MASTS) b.light(0xffc878, 45, 55, wx - ORIGIN.x + 8, 10, wz - ORIGIN.z + 3, 0.05);
  yield* finishLeds(b);
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ID)) return [ID];
  const chunks = await Promise.all(Object.values(AREAS).map((load) => load()));
  const wanted = new Set([MALL_ID, FRONT_ID, CLOUD_ID]);
  const rings = new Map<string, Pt[]>();
  for (const c of chunks) for (const a of c.areas) if (wanted.has(a.id)) rings.set(a.id, a.polys[0].o as Pt[]);
  const clear = await lanes();
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  // two callers (the hero loader and the strip district) may have got here together
  if (registry.has(ID)) return [ID];
  registry.add({
    id: ID,
    bounds: { minX: SITE.x0 - SEEN_FROM, maxX: SITE.x1 + SEEN_FROM, minZ: SITE.z0 - SEEN_FROM, maxZ: SITE.z1 + SEEN_FROM },
    origin: { x: ORIGIN.x, z: ORIGIN.z },
    version: 1,
    estimate: { vertices: 40000, geometryMB: 1.6, canvasMB: 8 },
    build: function* (b) {
      yield* buildShow(b, rings);
      yield* clear.keepClear(b);
    },
  });
  return [ID];
}
