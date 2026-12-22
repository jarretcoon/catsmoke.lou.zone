// Treasure Island at true size, by hand, on the map's outlines (`?district=heroTreasureIsland`; the strip district brings it along with the north).
// The three-winged terracotta tower with its white window columns, arched top floor and quoined end piers, the name split between two wings, the
// casino under it, the village round Sirens' Cove and the "ti" marquee on the Strip. (The pirate ships are not built: nothing to sail in.)
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { footprintBoxes, hash32 } from '../world/buildingGen.ts';
import type { AreaChunk } from './s1Frontage.ts';
import { CASINO_ID, CASINO_M, COVE_IDS, COVE_M, TOWER_ID, TOWER_M } from './heroTreasureIslandFacts.ts';
import { collector, edges, mat, onOutline, picture, roof, tube, wall, type Ctx, type Pt, deck, flatRoof } from './mandalayHeroKit.ts';
import { lanes } from './laneClear.ts';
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

/** A material from a day picture and a night picture drawn by the same painter. */
function painted(b: DistrictBuilder, w: number, h: number, paint: (night: boolean) => (g: Ctx) => void, tall: boolean, glow = 0.72): THREE.MeshStandardMaterial {
  return mat(b, { map: picture(b, w, h, paint(false)), emissiveMap: picture(b, w, h, paint(true)), emissive: 0xffffff, roughness: 0.75 }, glow, tall);
}

function* buildIsland(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>): Generator<string, void, void> {
  b.zone('Treasure Island', SITE.x0 - ORIGIN.x, SITE.x1 - ORIGIN.x, SITE.z0 - ORIGIN.z, SITE.z1 - ORIGIN.z);
  const local = (id: string): Pt[] => rings.get(id)!.map(([x, z]) => [x - ORIGIN.x, z - ORIGIN.z]);
  const c = collector();

  // ---- the tower's walls: white-framed window columns on terracotta, floodlit gold after dark
  const columns = painted(b, 256, 512, (night) => (g) => {
    g.fillStyle = night ? '#6b4516' : '#d97e5c';
    g.fillRect(0, 0, 256, 512);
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
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: tower, h: [] }, 3, 1)) b.collider(x0, x1, z0, z1, 0, TOWER_M, true);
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
    for (let x = 0; x < 128; x += 32) {
      g.fillStyle = night ? '#8a7440' : '#f2e6d2';
      g.beginPath();
      g.arc(x + 16, 78, 12, Math.PI, 0);
      g.fill();
      g.fillRect(x + 4, 78, 24, 50);
      g.fillStyle = night ? '#ffce7a' : '#4a3a34';
      g.beginPath();
      g.arc(x + 16, 78, 8, Math.PI, 0);
      g.fill();
      g.fillRect(x + 8, 78, 16, 50);
    }
    g.fillStyle = night ? '#4a1c14' : '#a84c38';
    g.fillRect(0, 0, 128, 14);
  }, false, 0.7);
  const village = painted(b, 256, 128, (night) => (g) => {
    const plaster = ['#c98d62', '#b86a52', '#d8b47c', '#a87a5a'];
    for (let house = 0; house < 4; house++) {
      const x = house * 64;
      g.fillStyle = night ? '#3a2416' : plaster[house];
      g.fillRect(x, 0, 64, 128);
      g.fillStyle = night ? '#2a120c' : '#8a3f30';
      g.fillRect(x, 0, 64, 12 + (house % 2) * 10);
      for (const [wx, wy, ww, wh] of [[10, 40, 16, 24], [38, 40, 16, 24], [10, 86, 18, 42], [38, 90, 18, 26]]) {
        g.fillStyle = night ? '#ffc870' : '#3a2e2a';
        g.fillRect(x + wx, wy, ww, wh);
      }
    }
  }, false, 0.8);
  const tiles = mat(b, { color: 0x9a5040, roughness: 0.9 });

  const standing: Pt[][] = [];
  for (const [id, height] of [[CASINO_ID, CASINO_M], ...COVE_IDS.map((id) => [id, COVE_M] as const)] as const) {
    const ring = local(id);
    const casino = id === CASINO_ID;
    for (const e of edges(ring)) {
      if (standing.some((s) => onOutline((e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2, s))) continue;
      const unit = casino ? 24 : 26;
      c.put(wall(e.p, e.q, 0, height, e.n, e.at / unit, (e.at + e.len) / unit, 0, 1), casino ? resort : village);
    }
    if (casino) flatRoof(b, c, ring, height, flat);
    else c.put(roof(ring, height), tiles);
    standing.push(ring);
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] }, 3, 1)) b.collider(x0, x1, z0, z1, 0, height, true);
    yield `ti ${id}`;
  }

  // ---- the cove's round turret with its dome
  const tx = 240 - ORIGIN.x;
  const tz = -1140 - ORIGIN.z;
  const stone = mat(b, { color: 0x9a7460, roughness: 0.95, emissive: 0x5a3018 }, 0.6);
  const domeMat = mat(b, { color: 0x6a4a6a, roughness: 0.5, metalness: 0.3 });
  c.put(tube(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(tx, 17, tz), 4.2, 3.8, 8, false), stone);
  c.put(tube(new THREE.Vector3(tx, 17, tz), new THREE.Vector3(tx, 18, tz), 4.8, 4.8, 8, false), trim);
  const dome = new THREE.SphereGeometry(4, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.translate(tx, 18, tz);
  c.put(dome, domeMat);
  b.collider(tx - 4, tx + 4, tz - 4, tz + 4, 0, 18, true);
  c.done(b);
  yield 'ti cove';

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
  const wanted = new Set<string>([TOWER_ID, CASINO_ID, ...COVE_IDS]);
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
    estimate: { vertices: 30000, geometryMB: 1.2, canvasMB: 4.2 },
    build: function* (b) {
      yield* buildIsland(b, rings);
      yield* clear.keepClear(b);
    },
  });
  return [ID];
}
