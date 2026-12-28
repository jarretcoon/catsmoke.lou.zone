// The Cosmopolitan, Aria and Vdara at true size, by hand, on the map's outlines (`?district=heroCityCenter`; the strip district brings it along with the
// north). Cosmopolitan: two towers of dark blue glass ribbed by balcony slabs, screens and the name crowning the slim one (its podium: heroCosmo). Aria: bright curved glass
// under white louvred crowns. Vdara: three stepped crescents banded in white.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { footprintBoxes, hash32, rng } from '../world/buildingGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { TOWERS, type Skin } from './heroCityCenterFacts.ts';
import { collector, edges, mat, picture, sign, wall, type Ctx, type Edge, type Pt, deck, flatRoof } from './mandalayHeroKit.ts';
import { lanes } from './laneClear.ts';
import { finishLeds, led } from './ledBoards.ts';
import { SERIF, show } from './ledArt.ts';
import type { LedPage } from './ledBoards.ts';

const ID = 'hero-citycenter';
const SITE = { x0: -555, x1: -90, z0: 495, z1: 940 } as const;
/** Half a mile: how far off the district is already asked for. */
const SEEN_FROM = 800;
const ORIGIN = { x: (SITE.x0 + SITE.x1) / 2, z: (SITE.z0 + SITE.z1) / 2 };
const AREAS = import.meta.glob('../../data/osm/areas/south/e-01_n+01.json', { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

/** One picture is 4 bays of 3.2 m by 8 floors of 3.2 m. */
const TILE_W = 12.8;
const TILE_H = 25.6;

/** Glass, slab edges and mullions per skin, and which rooms are lit at night. */
const LOOK: Record<Skin, { glass: string[]; slab: string; slabPx: number; mullion: string; night: string; lit: number; nightSlab: string; metal?: number }> = {
  cosmo: { glass: ['#243b5a', '#2c4869', '#375879', '#1e314b'], slab: '#bfc8d3', slabPx: 10, mullion: '#4a5c7c', night: '#ffd9a0', lit: 0.14, nightSlab: '#10182c' },
  aria: { glass: ['#628e82', '#709e90', '#8cb6a8', '#568074'], slab: '#e6ebe6', slabPx: 9, mullion: '#a9c2bc', metal: 0.16, night: '#dfeaff', lit: 0.16, nightSlab: '#1a2a44' },
  vdara: { glass: ['#3a5878', '#476a8c', '#314a66', '#557a9c'], slab: '#eef1f4', slabPx: 9, mullion: '#7b90a6', night: '#ffd28c', lit: 0.13, nightSlab: '#202a38' },
};

function facade(b: DistrictBuilder, skin: Skin): THREE.MeshStandardMaterial {
  const look = LOOK[skin];
  const paint = (night: boolean) => (g: Ctx) => {
    const r = rng(hash32(`cc-${skin}`));
    for (let row = 0; row < 8; row++) {
      // a room is two panes wide: lit or dark together
      for (let col = 0; col < 8; col += 2) {
        const u = r();
        for (let pane = col; pane < col + 2; pane++) {
          const glass = look.glass[Math.floor(r() * look.glass.length)];
          g.fillStyle = night ? (u < look.lit ? look.night : '#05080f') : glass;
          g.fillRect(pane * 32, row * 32, 32, 32);
          if (night) continue;
          const sky = g.createLinearGradient(0, row * 32, 0, row * 32 + 32);
          sky.addColorStop(0, 'rgba(215,232,255,0.2)');
          sky.addColorStop(0.6, 'rgba(215,232,255,0.03)');
          sky.addColorStop(1, 'rgba(0,0,0,0.12)');
          g.fillStyle = sky;
          g.fillRect(pane * 32, row * 32, 32, 32);
        }
      }
      g.fillStyle = night ? look.nightSlab : look.slab;
      g.fillRect(0, row * 32 + 32 - look.slabPx, 256, look.slabPx);
      if (night) continue;
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(0, row * 32 + 32 - look.slabPx, 256, 0.6);
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.fillRect(0, row * 32, 256, 1.1);
    }
    g.fillStyle = night ? '#05080f' : look.mullion;
    for (let col = 0; col < 8; col++) g.fillRect(col * 32, 0, 1.6, 256);
    if (night) return;
    g.fillStyle = 'rgba(255,255,255,0.3)';
    for (let col = 0; col < 8; col++) g.fillRect(col * 32, 0, 0.4, 256);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    for (let col = 0; col < 8; col++) g.fillRect(col * 32 + 1.6, 0, 0.6, 256);
  };
  return mat(b, { map: picture(b, 256, 256, paint(false), 3), emissiveMap: picture(b, 256, 256, paint(true), 2), emissive: 0xffffff, roughness: 0.22, metalness: look.metal ?? 0.35 }, 0.8, true); // (the less metal, the less of the blue sky in it)
}

/** The longest edge of a ring that faces `d` (and passes `where`), or undefined. */
function facing(ring: readonly Pt[], d: Pt, where: (e: Edge) => boolean = () => true): Edge | undefined {
  return edges(ring)
    .filter((e) => e.n[0] * d[0] + e.n[1] * d[1] > 0.7 && where(e))
    .sort((a, z) => z.len - a.len)[0];
}

const mid = (e: Edge): Pt => [(e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2];

function* buildCityCenter(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>): Generator<string, void, void> {
  b.zone('CityCenter', SITE.x0 - ORIGIN.x, SITE.x1 - ORIGIN.x, SITE.z0 - ORIGIN.z, SITE.z1 - ORIGIN.z);
  const local = (id: string, poly: number): Pt[] => rings.get(`${id}#${poly}`)!.map(([x, z]) => [x - ORIGIN.x, z - ORIGIN.z]);
  const c = collector();
  const skins = { cosmo: facade(b, 'cosmo'), aria: facade(b, 'aria'), vdara: facade(b, 'vdara') };
  const flat = deck(b, 0x808488, true);
  const podium = mat(b, { color: 0x9aa0aa, roughness: 0.6, metalness: 0.2, emissive: 0x20242e }, 0.5, true);
  // Aria's crowns: white louvres
  const louvres = (g: Ctx, back: string, bar: string) => {
    g.fillStyle = back;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = bar;
    for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 4, 64);
  };
  const lattice = mat(b, { map: picture(b, 64, 64, (g) => louvres(g, '#7f8b99', '#eef2f6')), emissiveMap: picture(b, 64, 64, (g) => louvres(g, '#000000', '#aab4cc')), emissive: 0xffffff, roughness: 0.7 }, 0.8, true);
  const dark = mat(b, { color: 0x1c2436, roughness: 0.4, metalness: 0.4 }, 0, true);

  for (const t of TOWERS) {
    const ring = local(t.id, t.poly);
    const skin = t.skin === 'podium' ? podium : skins[t.skin];
    const top = t.height - t.crown;
    for (const e of edges(ring)) {
      c.put(wall(e.p, e.q, 0, top, e.n, e.at / TILE_W, (e.at + e.len) / TILE_W, 0, top / TILE_H), skin);
      if (t.crown) c.put(wall(e.p, e.q, top, t.height, e.n, e.at / 6.4, (e.at + e.len) / 6.4, 0, 1), t.skin === 'aria' ? lattice : dark);
    }
    flatRoof(b, c, ring, top, flat);
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] })) b.collider(x0, x1, z0, z1, 0, t.height, true);
    yield `citycenter ${t.id} ${t.poly}`;
  }

  // ---- The Cosmopolitan: the video screens crowning the slim tower, the names
  // moving art rather than advertisements, as the hotel likes it
  const art: LedPage[] = [
    show({ bg: ['#1a0f5c', '#6a2bd0', '#0a5f6a'], art: 'bloom', ink: '#ff9ad8', head: ['THE', 'CHANDELIER'], font: SERIF, move: 'flow', change: 'iris' }),
    show({ bg: ['#8a1420', '#25040a'], art: 'ball', ink: '#ffd0b0', head: ['MARQUEE'], sub: 'NIGHTCLUB', move: 'sparkle', change: 'blocks' }),
    show({ bg: ['#0a6a8a', '#0a1f4a'], art: 'dancers', ink: '#a8f0ff', head: ['THE CHELSEA'], sub: 'LIVE ON STAGE', move: 'water', change: 'push' }),
  ];
  const screen = (e: Edge, y0: number, y1: number) => {
    const out: (p: Pt) => Pt = (p) => [p[0] + e.n[0] * 0.3, p[1] + e.n[1] * 0.3];
    led(b, { w: e.len, h: y1 - y0, px: Math.min(18, 1000 / e.len), hold: 8, pages: art }).on(wall(out(e.p), out(e.q), y0, y1, e.n, 0, 1, 0, 1));
  };
  const slim = local('way/134795273', 0);
  // the screens crown its north and south faces, the name the one towards the Boulevard; all three on a dark band
  const name = { day: '#f4f6fa', night: '#ffffff', tall: true };
  for (const d of [[0, -1], [0, 1], [1, 0]] as Pt[]) {
    const e = facing(slim, d);
    if (!e) continue;
    const off: (p: Pt, by: number) => Pt = (p, by) => [p[0] + e.n[0] * by, p[1] + e.n[1] * by];
    c.put(wall(off(e.p, 0.15), off(e.q, 0.15), 171.4, 184.6, e.n, 0, 1, 0, 1), dark);
    if (d[1]) screen(e, 172, 184);
    else {
      // a small THE beside letters as tall as the band, edge to edge
      const letters = (ink: string) => (g: Ctx) => {
        g.fillStyle = '#05070c';
        g.fillRect(0, 0, 1024, 224);
        g.fillStyle = ink;
        g.textBaseline = 'middle';
        for (const [text, x, y, wide, tall] of [['THE', 26, 74, 88, 62], ['COSMOPOLITAN', 128, 118, 872, 172]] as const) {
          g.save();
          g.font = `bold ${tall}px 'Arial Narrow', Arial`;
          g.translate(x, y);
          g.scale(wide / g.measureText(text).width, 1);
          g.fillText(text, 0, 0);
          g.restore();
        }
      };
      const board = mat(b, { map: picture(b, 1024, 224, letters('#f4f6fa')), emissiveMap: picture(b, 1024, 224, letters('#ffffff')), emissive: 0xffffff, roughness: 0.6 }, 0.95, true);
      c.put(wall(off(e.p, 0.35), off(e.q, 0.35), 173.6, 182.2, e.n, 0, 1, 0, 1), board);
    }
  }
  const slab = local('way/27897905', 0);
  // on the slab the name runs along the straight stretch at the west end (x -385 to -341), on both of its long faces
  sign(b, 'THE COSMOPOLITAN', -363 - ORIGIN.x, 180.5, 537 - ORIGIN.z, [0, -1], 42, 6.5, name);
  sign(b, 'THE COSMOPOLITAN', -372 - ORIGIN.x, 180.5, 562.8 - ORIGIN.z, [0, 1], 38, 6.5, name);
  // at night a few balconies carry a line of blue light
  const blue = mat(b, { color: 0x2a4a9a, emissive: 0x2f5cff }, 1.5, true);
  const r = rng(hash32('cosmo balconies'));
  for (const ring of [slim, slab]) {
    for (const e of edges(ring)) {
      if (e.len < 20) continue;
      for (let i = 0; i < e.len * 0.62; i++) {
        const long = 3.2 * (1 + Math.floor(r() * 4));
        const s = r() * (e.len - long);
        const y = 24 + Math.floor(r() * 45) * 3.2 + 0.2;
        const at: (k: number) => Pt = (k) => [e.p[0] + ((e.q[0] - e.p[0]) * k) / e.len + e.n[0] * 0.12, e.p[1] + ((e.q[1] - e.p[1]) * k) / e.len + e.n[1] * 0.12];
        c.put(wall(at(s), at(s + long), y, y + 0.32, e.n, 0, 1, 0, 1), blue);
      }
    }
  }
  // ---- the names on Aria's tallest wing and on Vdara
  const aria = facing(local('way/134930092', 0), [1, 0]);
  if (aria) sign(b, 'ARIA', mid(aria)[0], 171, mid(aria)[1], aria.n, 30, 9, { day: '#f8fafc', night: '#ffffff', tall: true });
  const vdara = facing(local('relation/20214578', 0), [0, -1]);
  if (vdara) {
    const [x, z] = mid(vdara);
    sign(b, 'VDARA', x, 156, z, vdara.n, 20, 4.5, { day: '#f8fafc', night: '#ffffff', tall: true });
  }
  c.done(b);
  yield* finishLeds(b);
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ID)) return [ID];
  const chunks = await Promise.all(Object.values(AREAS).map((load) => load()));
  const wanted = new Set(TOWERS.map((t) => t.id));
  const rings = new Map<string, Pt[]>();
  for (const c of chunks) for (const a of c.areas) if (wanted.has(a.id)) a.polys.forEach((p, i) => rings.set(`${a.id}#${i}`, p.o as Pt[]));
  const clear = await lanes();
  await ensureTerrain({ minX: SITE.x0, minZ: SITE.z0, maxX: SITE.x1, maxZ: SITE.z1 });
  // two callers (the hero loader and the strip district) may have got here together
  if (registry.has(ID)) return [ID];
  registry.add({
    id: ID,
    bounds: { minX: SITE.x0 - SEEN_FROM, maxX: SITE.x1 + SEEN_FROM, minZ: SITE.z0 - SEEN_FROM, maxZ: SITE.z1 + SEEN_FROM },
    origin: { x: ORIGIN.x, z: ORIGIN.z },
    version: 1,
    estimate: { vertices: 12000, geometryMB: 0.5, canvasMB: 11.5 },
    build: function* (b) {
      yield* buildCityCenter(b, rings);
      yield* clear.keepClear(b);
    },
  });
  return [ID];
}
