// Treasure Island at true size, by hand, on the map's outlines (`?district=heroTreasureIsland`; the strip district brings it along with the north).
// The three-winged terracotta tower with its white window columns, arched top floor and quoined end piers, the name split between two wings, the
// casino under it, Sirens' Cove with its two pirate ships (heroTreasureIslandCove.ts) and the "ti" marquee on the Strip.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { footprintBoxes, hash32 } from '../world/buildingGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { CASINO_ID, CASINO_M, COVE_IDS, COVE_M, TOWER_ID, TOWER_M } from './heroTreasureIslandFacts.ts';
import { collector, edges, mat, onOutline, picture, roof, wall, type Ctx, type Edge, type Pt, deck, flatRoof } from './mandalayHeroKit.ts';
import { finishWindow, weather } from './facadePaint.ts';
import { lanes } from './laneClear.ts';
import { LAGOON_ID, buildCove, frontOf, frontPicture, type Front } from './heroTreasureIslandCove.ts';
import { finishLeds, led } from './ledBoards.ts';
import { SERIF, show } from './ledArt.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';

const ID = 'hero-treasureisland';
const SITE = { x0: -30, x1: 262, z0: -1166, z1: -972 } as const;
/** Half a mile: how far off the district is already asked for. */
const SEEN_FROM = 800;
const ORIGIN = { x: (SITE.x0 + SITE.x1) / 2, z: (SITE.z0 + SITE.z1) / 2 };
const AREAS = import.meta.glob(['../../data/osm/areas/strip/e-01_n+02.json', '../../data/osm/areas/strip/e+00_n+02.json'], { import: 'default' }) as Record<string, () => Promise<AreaChunk>>;

/** One picture is 8 window columns of 4.2 m by 16 floors. */
const FLOOR_M = TOWER_M / 38;
const BAY_M = 4.2;
const CROWN_M = 10;
/** The wing ends: where each pier stands, and the way it faces. */
const ENDS: { at: Pt; n: Pt }[] = [
  { at: [-21, -1089.5], n: [-1, 0] },
  { at: [123.5, -1145], n: [0.71, -0.71] },
  { at: [123.5, -1025], n: [0.71, 0.71] },
];

/** A serif name standing on nothing, glowing after dark. */
function lettering(b: DistrictBuilder, text: string, x: number, y: number, z: number, n: Pt, w: number, h: number, day: string, night: string): void {
  const paint = (color: string, edge: string) => (g: Ctx) => {
    g.clearRect(0, 0, 512, 112);
    g.font = 'italic bold 92px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const wide = g.measureText(text).width;
    if (wide > 490) g.font = `italic bold ${(92 * 490) / wide}px Georgia, serif`;
    g.lineWidth = 14;
    g.lineJoin = 'round';
    g.strokeStyle = edge;
    g.strokeText(text, 256, 60);
    g.fillStyle = color;
    g.fillText(text, 256, 60);
  };
  const m = mat(b, { map: picture(b, 512, 112, paint(day, '#4a1c12')), emissiveMap: picture(b, 512, 112, paint(night, '#7a5a20')), emissive: 0xffffff, alphaTest: 0.3, roughness: 0.6 }, 0.85, true);
  const mesh = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(w, h)), m);
  mesh.position.set(x + n[0] * 0.8, y, z + n[1] * 0.8);
  mesh.rotation.y = Math.atan2(n[0], n[1]);
  b.add(mesh);
}

/** A material from a day picture and a night picture drawn by the same painter, the day one `sharp` times finer than its units and the night one half that. */
function painted(b: DistrictBuilder, w: number, h: number, paint: (night: boolean) => (g: Ctx) => void, tall: boolean, glow = 0.72, sharp = 2): THREE.MeshStandardMaterial {
  return mat(b, { map: picture(b, w, h, paint(false), sharp), emissiveMap: picture(b, w, h, paint(true), sharp / 2), emissive: 0xffffff, roughness: 0.75 }, glow, tall);
}

function* buildIsland(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>): Generator<string, void, void> {
  b.zone('Treasure Island', SITE.x0 - ORIGIN.x, SITE.x1 - ORIGIN.x, SITE.z0 - ORIGIN.z, SITE.z1 - ORIGIN.z);
  const local = (id: string): Pt[] => rings.get(id)!.map(([x, z]) => [x - ORIGIN.x, z - ORIGIN.z]);
  const c = collector();

  // ---- the tower's walls: white-framed window columns on terracotta, floodlit gold after dark
  const columns = painted(b, 256, 512, (night) => (g) => {
    g.fillStyle = night ? '#6b4516' : '#d97e5c';
    g.fillRect(0, 0, 256, 512);
    if (!night) weather(g, 256, 512, 0.18, 0.6);
    for (let col = 0; col < 8; col++) {
      g.fillStyle = night ? '#76622e' : '#f4e9dc';
      g.fillRect(col * 32 + 6, 0, 20, 512);
      for (let row = 0; row < 16; row++) {
        const lit = hash32(`ti-room:${row}:${col}`) % 100 < 20;
        g.fillStyle = night ? (lit ? '#ffdf9a' : '#171006') : '#3b5066';
        g.fillRect(col * 32 + 9, row * 32 + 6, 14, 21);
        g.fillStyle = night ? '#4a3a18' : '#f4e9dc';
        g.fillRect(col * 32 + 15, row * 32 + 6, 2, 21);
        g.fillRect(col * 32 + 9, row * 32 + 15, 14, 2);
        finishWindow(g, night, col * 32 + 9, row * 32 + 6, 14, 21, { frame: '#efe2d2', rail: 0.47, sill: '#fff7ec' });
        if (night) continue;
        g.fillStyle = 'rgba(90,50,30,0.28)'; // the edge of the white column on the terracotta
        g.fillRect(col * 32 + 26, row * 32, 0.9, 32);
        g.fillRect(col * 32 + 9, row * 32 + 30.6, 14, 0.7);
      }
    }
  }, true);
  // the top floor: one tall arched window to a bay, under a white cornice
  const crown = painted(b, 64, 128, (night) => (g) => {
    g.fillStyle = night ? '#7a5019' : '#d97e5c';
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = night ? '#a8904c' : '#f6ede2';
    g.beginPath();
    g.arc(32, 46, 19, Math.PI, 0);
    g.fill();
    g.fillRect(13, 46, 38, 70);
    g.fillStyle = night ? '#ffdf9a' : '#3b5066';
    g.beginPath();
    g.arc(32, 46, 12, Math.PI, 0);
    g.fill();
    g.fillRect(20, 46, 24, 62);
    g.fillStyle = night ? '#c8ac60' : '#fbf5ec';
    g.fillRect(0, 0, 64, 12);
    g.fillRect(0, 118, 64, 10);
    g.fillRect(30, 46, 4, 62);
  }, true);
  const quoins = painted(b, 64, 64, (night) => (g) => {
    g.fillStyle = night ? '#7a4a18' : '#cf7354';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = night ? '#b89c54' : '#f8f0e4';
    for (let y = 0; y < 64; y += 16) {
      g.fillRect(0, y, y % 32 ? 8 : 13, 11);
      g.fillRect(y % 32 ? 56 : 51, y, 13, 11);
    }
    g.fillRect(29, 0, 6, 64);
  }, true);
  const trim = mat(b, { color: 0xf4ece0, roughness: 0.7, emissive: 0x8a7038 }, 0.8, true);
  const flat = deck(b, 0xa8765c, true);

  const tower = local(TOWER_ID);
  const top = TOWER_M - CROWN_M;
  for (const e of edges(tower)) {
    const bays = Math.max(1, Math.round(e.len / BAY_M));
    const from = Math.round(e.at / BAY_M);
    c.put(wall(e.p, e.q, 0, top, e.n, from / 8, (from + bays) / 8, 0, top / (FLOOR_M * 16)), columns);
    c.put(wall(e.p, e.q, top, TOWER_M, e.n, 0, bays, 0, 1), crown);
    // the cornices stand proud of the wall
    const out = (p: Pt): Pt => [p[0] + e.n[0] * 0.55, p[1] + e.n[1] * 0.55];
    for (const [y0, y1] of [[top - 0.6, top], [TOWER_M - 0.2, TOWER_M + 1.1]]) c.put(wall(out(e.p), out(e.q), y0, y1, e.n, 0, 1, 0, 1), trim, false);
  }
  flatRoof(b, c, tower, TOWER_M, flat);
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: tower, h: [] })) b.collider(x0, x1, z0, z1, 0, TOWER_M, true);
  yield 'ti tower';

  // ---- the quoined pier at each wing end, standing above the roof
  const PIER_M = TOWER_M + 9;
  for (const end of ENDS) {
    const x = end.at[0] - ORIGIN.x;
    const z = end.at[1] - ORIGIN.z;
    const pier = new THREE.BoxGeometry(5.4, PIER_M, 4.4);
    const uv = pier.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * PIER_M) / 6);
    pier.rotateY(Math.atan2(end.n[0], end.n[1]));
    pier.translate(x, PIER_M / 2, z);
    c.put(pier, quoins);
    const cap = new THREE.BoxGeometry(6.6, 1.2, 5.6);
    cap.rotateY(Math.atan2(end.n[0], end.n[1]));
    cap.translate(x, PIER_M + 0.6, z);
    c.put(cap, trim, false);
    b.collider(x - 2.4, x + 2.4, z - 2.4, z + 2.4, 0, PIER_M, true);
  }

  // ---- the casino and the cove's village, leaving out any wall that runs along one already standing
  const resort = painted(b, 128, 128, (night) => (g) => {
    g.fillStyle = night ? '#6a3c20' : '#dcae80';
    g.fillRect(0, 0, 128, 128);
    if (!night) {
      weather(g, 128, 128, 0.74, 0.35);
      // stucco over stone: the corners of the blocks show here and there
      g.fillStyle = 'rgba(120,74,40,0.16)';
      for (let i = 0; i < 26; i++) {
        const bx = (hash32(`ti-block:${i}`) % 120) + 1;
        const by = 18 + (hash32(`ti-course:${i}`) % 34) * 3;
        g.fillRect(bx, by, 5, 0.3);
        g.fillRect(bx, by, 0.3, 2.4);
      }
    }
    for (let x = 0; x < 128; x += 32) {
      g.fillStyle = night ? '#8a7440' : '#f2e6d2';
      g.beginPath();
      g.arc(x + 16, 78, 12, Math.PI, 0);
      g.fill();
      g.fillRect(x + 4, 78, 24, 50);
      if (!night) {
        // the arch is cut stone: its joints, a keystone, and a moulding where it springs
        g.strokeStyle = 'rgba(120,90,60,0.5)';
        g.lineWidth = 0.3;
        for (let i = 1; i < 11; i++) {
          const a = Math.PI + (i / 11) * Math.PI;
          g.beginPath();
          g.moveTo(x + 16 + Math.cos(a) * 8, 78 + Math.sin(a) * 8);
          g.lineTo(x + 16 + Math.cos(a) * 12, 78 + Math.sin(a) * 12);
          g.stroke();
        }
        g.fillStyle = 'rgba(120,90,60,0.4)';
        for (let y = 84; y < 128; y += 5.5) {
          g.fillRect(x + 4, y, 4, 0.3);
          g.fillRect(x + 24, y, 4, 0.3);
        }
        g.fillStyle = '#fff6e6';
        g.fillRect(x + 3.2, 77.2, 5.2, 1.6);
        g.fillRect(x + 23.6, 77.2, 5.2, 1.6);
        g.fillRect(x + 14.6, 65, 2.8, 5.4);
        g.fillStyle = 'rgba(70,40,20,0.35)';
        g.fillRect(x + 28, 78, 0.7, 50);
        g.fillRect(x + 3.2, 78.8, 5.2, 0.5);
        g.fillRect(x + 23.6, 78.8, 5.2, 0.5);
      }
      g.fillStyle = night ? '#ffce7a' : '#4a3a34';
      g.beginPath();
      g.arc(x + 16, 78, 8, Math.PI, 0);
      g.fill();
      g.fillRect(x + 8, 78, 16, 50);
      // tall doors of dark wood and glass, a fanlight over them
      finishWindow(g, night, x + 8, 78, 16, 50, { frame: '#6e4a30', up: 3, rail: 0.62, round: true });
      g.fillStyle = night ? 'rgba(0,0,0,0.8)' : '#5a3a26';
      g.fillRect(x + 8, 114, 16, 14);
      if (!night) {
        g.fillStyle = 'rgba(255,220,170,0.16)';
        for (let i = 0; i < 4; i++) g.fillRect(x + 8.8 + i * 4, 116, 2.4, 10);
      }
    }
    g.fillStyle = night ? '#4a1c14' : '#a84c38';
    g.fillRect(0, 0, 128, 14);
    if (!night) {
      // clay tiles in rows, and the shadow of the eaves
      for (let row = 0; row < 4; row++) {
        g.fillStyle = 'rgba(60,18,10,0.4)';
        g.fillRect(0, row * 3.5 + 3, 128, 0.5);
        for (let i = 0; i < 64; i++) {
          g.fillStyle = i % 3 ? 'rgba(255,190,150,0.14)' : 'rgba(60,18,10,0.16)';
          g.fillRect(i * 2 + (row % 2), row * 3.5, 1.2, 3);
        }
      }
      g.fillStyle = 'rgba(60,30,14,0.34)';
      g.fillRect(0, 14, 128, 1.6);
      g.fillStyle = 'rgba(60,30,14,0.16)';
      g.fillRect(0, 15.6, 128, 1.6);
    }
  }, false, 0.7, 8);
  const tiles = mat(b, { color: 0x9a5040, roughness: 0.9 });
  // the cove's own fronts (heroTreasureIslandCove.ts): each wall gets its painted picture here and its solid pieces there
  const pictures = new Map<Front, { m: THREE.Material; wide: number }>();
  const paintOf = (front: Front): { m: THREE.Material; wide: number } => {
    if (front === 'resort') return { m: resort, wide: 24 };
    let p = pictures.get(front);
    if (!p) {
      const q = frontPicture(front);
      pictures.set(front, (p = { m: painted(b, q.w, q.h, q.paint, false, 0.7), wide: q.wide }));
    }
    return p;
  };
  const fronts: { e: Edge; front: Front; h: number }[] = [];

  const standing: Pt[][] = [];
  for (const [id, height] of [[CASINO_ID, CASINO_M], ...COVE_IDS.map((id, i) => [id, COVE_M[i]] as const)] as const) {
    const ring = local(id);
    const casino = id === CASINO_ID;
    for (const e of edges(ring)) {
      const mid: Pt = [(e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2];
      if (standing.some((s) => onOutline(mid[0], mid[1], s))) continue;
      // a wall that two of the cove's buildings share is inside
      if (!casino && COVE_IDS.some((o) => o !== id && onOutline(mid[0], mid[1], local(o)))) continue;
      const front = frontOf(mid[0] + ORIGIN.x, mid[1] + ORIGIN.z, casino);
      const { m, wide } = paintOf(front);
      c.put(wall(e.p, e.q, 0, height, e.n, e.at / wide, (e.at + e.len) / wide, 0, 1), m);
      fronts.push({ e, front, h: height });
    }
    if (casino) flatRoof(b, c, ring, height, flat);
    else if (id === COVE_IDS[2]) c.put(roof(ring, height), tiles);
    else flatRoof(b, c, ring, height, flat);
    standing.push(ring);
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] })) b.collider(x0, x1, z0, z1, 0, height, true);
    yield `ti ${id}`;
  }

  c.done(b);
  yield* buildCove(b, ORIGIN, rings.get(LAGOON_ID)!, fronts);

  // ---- the name, split over the two Strip-facing wings
  const south: Pt = [0.73, -0.68];
  const north: Pt = [0.69, 0.72];
  const y = TOWER_M - 3.4;
  // (the crown's own cornice sits behind the letters' feet)
  lettering(b, 'TREASURE', 108 - ORIGIN.x, y, -1057.5 - ORIGIN.z, south, 54, 11.8, '#fbf4e6', '#fff0c0');
  lettering(b, 'ISLAND', 109.5 - ORIGIN.x, y, -1115.5 - ORIGIN.z, north, 42, 11.8, '#fbf4e6', '#fff0c0');

  // ---- the marquee on the Strip: a gold shield with the two letters, the name and free parking under it
  const shield = (night: boolean) => (g: Ctx) => {
    g.clearRect(0, 0, 256, 320);
    g.fillStyle = night ? '#a8842a' : '#d8b04a';
    g.beginPath();
    g.moveTo(20, 14);
    g.quadraticCurveTo(128, 44, 236, 14);
    g.lineTo(214, 190);
    g.quadraticCurveTo(128, 214, 42, 190);
    g.closePath();
    g.fill();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [text, top, size] of [['TREASURE ISLAND', 214, 25], ['FREE PARKING', 266, 28]] as const) {
      g.fillStyle = '#181410';
      g.fillRect(8, top, 240, 44);
      g.fillStyle = night ? '#ffffff' : '#f4ecd8';
      g.font = `bold ${size}px Arial`;
      g.fillText(text, 128, top + 23);
    }
  };
  const face = mat(b, { map: picture(b, 256, 320, shield(false)), emissiveMap: picture(b, 256, 320, shield(true)), emissive: 0xffffff, alphaTest: 0.3, roughness: 0.5 }, 0.9, true);
  const mx = 199 - ORIGIN.x;
  const mz = -1008 - ORIGIN.z;
  // the two letters are solid, white with a blue neon edge; the screen hangs under the shield
  const white = letterFace(b, { color: 0xf4f2ea, glow: 0xfff6e4, night: 0.62 });
  const blue = letterFace(b, { color: 0x2f8fd8, glow: 0x2a8cff, night: 0.9 });
  const screen = led(b, {
    w: 11, h: 7.6, px: 28, hold: 7,
    pages: [
      show({ bg: ['#3a1470', '#0e0420'], art: 'acrobat', ink: '#ffcf6a', head: ['MYST\u00c8RE'], sub: 'CIRQUE DU SOLEIL', color: '#ffe6b0', font: SERIF, move: 'sparkle', change: 'iris' }),
      show({ bg: ['#0f6f4a', '#04201a'], art: 'cocktail', head: ["SE\u00d1OR", "FROG'S"], move: 'water', change: 'push' }),
      show({ bg: ['#8a1c1c', '#200505'], art: 'cards', head: ['TREASURE', 'ISLAND'], sub: 'FREE PARKING', color: '#ffd66a', font: SERIF, move: 'rays', change: 'doors' }),
    ],
  });
  for (const turn of [Math.PI / 4, (Math.PI * 5) / 4]) {
    const board = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(14, 17.5)), face);
    board.position.set(mx + Math.sin(turn) * 0.3, 21, mz + Math.cos(turn) * 0.3);
    board.rotation.y = turn;
    b.add(board);
    hang(b, placed(solidWords('ti', '900 #px Georgia, serif', 7.6, 8.2, 0.9), mx + Math.sin(turn) * 0.35, 23.9, mz + Math.cos(turn) * 0.35, turn), white, blue);
    screen.face(mx + Math.sin(turn) * 0.68, 8.4, mz + Math.cos(turn) * 0.68, turn);
  }
  const frame = new THREE.Mesh(b.res.geometry(new THREE.BoxGeometry(11.6, 8.2, 1.2)), flat);
  frame.position.set(mx, 8.4, mz);
  frame.rotation.y = Math.PI / 4;
  b.add(frame);
  const post = new THREE.Mesh(b.res.geometry(new THREE.BoxGeometry(2.4, 13, 0.5)), flat);
  post.position.set(mx, 6.5, mz);
  post.rotation.y = Math.PI / 4;
  b.add(post);
  b.collider(mx - 1, mx + 1, mz - 1, mz + 1, 0, 13, true);
  b.light(0xffc878, 30, 50, mx + 3, 8, mz + 3, 0.1);
  b.light(0xffc878, 30, 50, 215 - ORIGIN.x, 7, -1085 - ORIGIN.z, 0.1);
  yield* finishLeds(b);
}

/** The hero loader's entry (src/streaming/heroLoader.ts): registers the one district. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  if (registry.has(ID)) return [ID];
  const chunks = await Promise.all(Object.values(AREAS).map((load) => load()));
  const wanted = new Set<string>([TOWER_ID, CASINO_ID, LAGOON_ID, ...COVE_IDS]);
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
    estimate: { vertices: 155000, geometryMB: 6.8, canvasMB: 5.2 },
    build: function* (b) {
      yield* buildIsland(b, rings);
      yield* clear.keepClear(b);
    },
  });
  return [ID];
}
