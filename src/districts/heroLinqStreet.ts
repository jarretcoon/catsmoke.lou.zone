// The LINQ: the hotel tower, the casino block whose Strip front carries the hexagon panels, and the promenade's two rows of shops running east to the
// High Roller, each on its OpenStreetMap outline. Shop names are the promenade's; which bay each one has is an estimate.
import { PAVING_Y } from '../world/buildingKit.ts';
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { footprintBoxes, hash32, rng } from '../world/buildingGen.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { CASINO_ID, CHAYO_ID, NORTH_ROW_ID, SOUTH_ROW_ID, TOWER_ID } from './heroLinqFacts.ts';
import { adopt } from './s1Welcome.ts';
import { collector, edges, mat, onOutline, picture, sign, wall, type Ctx, type Edge, type Pt, deck, flatRoof } from './mandalayHeroKit.ts';

const TOWER_M = 66;
const CASINO_M = 24;
const SHOPS_M = 9;

/** The walk, x0, x1, z0, z1, between the two rows, from the Strip to the wheel. */
const WALK: [number, number, number, number][] = [
  [10, 92, -289, -277.7],
  [92, 113, -291, -274],
  [113, 193, -305, -292],
  [193, 253, -310, -282],
  [253, 318, -306, -295],
  [318, 353, -315, -295],
  [353, 378, -330, -316],
  [368, 404, -316, -296],
];

function gridPictures(b: DistrictBuilder): { map: THREE.CanvasTexture; glow: THREE.CanvasTexture } {
  // 4 rooms by 4 floors: 12.8 m x 13.2 m
  const paint = (night: boolean) => (g: Ctx) => {
    const r = rng(hash32('linq-grid'));
    g.fillStyle = night ? '#000' : '#e9edf2';
    g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const u = r();
        g.fillStyle = night ? (u < 0.4 ? '#ffd690' : '#0a0f22') : u < 0.5 ? '#2f63b8' : u < 0.8 ? '#5a93d6' : '#20468c';
        g.fillRect(col * 64 + 5, row * 64 + 8, 54, 46);
      }
      if (!night) {
        g.fillStyle = '#a4303c';
        g.fillRect(0, row * 64 + 58, 256, 3);
      }
    }
  };
  return { map: picture(b, 256, 256, paint(false)), glow: picture(b, 256, 256, paint(true)) };
}

/** White metal panels with drifts of hexagons in blues and greys: 48 m x 24 m. */
function hexPicture(b: DistrictBuilder): THREE.CanvasTexture {
  return picture(b, 1024, 512, (g) => {
    g.fillStyle = '#e4e7ea';
    g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = '#c4c9d0';
    g.lineWidth = 2;
    for (let x = 0; x <= 1024; x += 32) g.strokeRect(x, -2, 32, 516);
    for (let y = 0; y <= 512; y += 24) g.strokeRect(-2, y, 1028, 24);
    const r = rng(hash32('linq-hex'));
    const palette = ['#1f2f6b', '#2c4f7c', '#4f93a8', '#7cc6d0', '#c9bccd', '#8f8d74'];
    const R = 30;
    const hex = (col: number, row: number) => {
      const x = col * R * 1.5;
      const y = row * R * Math.sqrt(3) + (col % 2 ? (R * Math.sqrt(3)) / 2 : 0);
      g.fillStyle = palette[Math.floor(r() * palette.length)];
      g.beginPath();
      for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos((k * Math.PI) / 3) * (R - 1), y + Math.sin((k * Math.PI) / 3) * (R - 1));
      g.fill();
    };
    for (let chain = 0; chain < 16; chain++) {
      let col = Math.floor(r() * 23);
      let row = Math.floor(r() * 10);
      for (let i = 0; i < 9; i++) {
        hex(col, row);
        col = (col + Math.floor(r() * 3) - 1 + 23) % 23;
        row = Math.max(0, Math.min(9, row + (r() < 0.6 ? 1 : -1)));
      }
    }
  });
}

/** Five bays side by side (8 m x 12 m each): brick, cream stucco, slate and teal fronts with shops below, and a plain back wall. */
function shopPictures(b: DistrictBuilder): { map: THREE.CanvasTexture; glow: THREE.CanvasTexture } {
  const walls = ['#8d4a38', '#d8cbb0', '#4a4e58', '#3f6e70', '#c3bbab'];
  const paint = (night: boolean) => (g: Ctx) => {
    g.scale(0.5, 0.5);
    const r = rng(hash32('linq-shops'));
    for (let i = 0; i < 5; i++) {
      const x = i * 256;
      g.fillStyle = night ? '#000' : walls[i];
      g.fillRect(x, 0, 256, 512);
      if (!night && i === 0) {
        g.fillStyle = '#763a2c';
        for (let y = 0; y < 512; y += 12) g.fillRect(x, y, 256, 3);
      }
      // upper windows: two floors of three
      for (let row = 0; row < 2; row++) {
        for (let k = 0; k < 3; k++) {
          const lit = r() < (i === 4 ? 0.2 : 0.5);
          if (!night) {
            g.fillStyle = '#efe8da';
            g.fillRect(x + 24 + k * 76, 92 + row * 120, 56, 86);
          }
          g.fillStyle = night ? (lit ? '#ffcf8a' : '#000') : '#27333f';
          g.fillRect(x + 28 + k * 76, 96 + row * 120, 48, 78);
        }
      }
      if (i === 4) continue;
      if (!night) {
        g.fillStyle = '#2a2622';
        g.fillRect(x + 8, 340, 240, 172);
        g.fillStyle = ['#1f6b4a', '#a8323a', '#d8a838', '#20508c'][i];
        g.fillRect(x + 4, 340, 248, 34);
        g.fillStyle = '#e9e2d0';
        g.fillRect(x, 58, 256, 10);
      }
      // shop windows and a closed double door
      g.fillStyle = night ? '#ffe6b8' : '#5d7688';
      g.fillRect(x + 20, 388, 76, 110);
      g.fillRect(x + 160, 388, 76, 110);
      g.fillStyle = night ? '#8a744e' : '#3a302a';
      g.fillRect(x + 104, 396, 48, 116);
      g.fillStyle = night ? '#000' : '#cdb370';
      g.fillRect(x + 126, 396, 4, 116);
    }
  };
  return { map: picture(b, 640, 256, paint(false)), glow: picture(b, 640, 256, paint(true)) };
}

/** The signs along the walk: name, row, world x, width and height, lettering by day and by night, board. */
const NAMES: [string, 'north' | 'south', number, number, number, string, string, string][] = [
  ["O'SHEA'S", 'north', 40, 11, 2.2, '#f4e8c0', '#ffe070', '#14502e'],
  ['GHIRARDELLI', 'south', 28, 11, 1.9, '#f4e6c8', '#ffd080', '#4a2618'],
  ['JA BURRITOS', 'south', 70, 10, 1.9, '#ffe8c0', '#ff5040', '#1d2c6a'],
  ['SPRINKLES', 'north', 70, 9, 1.8, '#ffffff', '#ff8ac8', '#5a2a3e'],
  ['CHAYO', 'north', 97, 7, 2.2, '#ffe0c0', '#ff9a50', '#3c1410'],
  ['TILTED KILT', 'north', 140, 11, 2, '#f0ead8', '#ffd890', '#20262c'],
  ['ICEBAR', 'south', 150, 8, 2.2, '#dff4ff', '#60d0ff', '#10305a'],
  ["VIRGIL'S BBQ", 'south', 235, 2.6, 9, '#ffffff', '#ffffff', '#b02c22'],
  ['IN-N-OUT BURGER', 'south', 243.7, 12, 2, '#e8212c', '#ff5050', '#f4f0e4'],
  ['BROOKLYN BOWL', 'south', 305, 16, 3, '#f6e6b4', '#ffd050', '#1c1c20'],
  ['I LOVE SUGAR', 'north', 335, 11, 2, '#ffffff', '#ff60b0', '#a8206c'],
];

export function buildStreet(b: DistrictBuilder, rings: ReadonlyMap<string, Pt[]>, ox: number, oz: number): void {
  const local = (id: string): Pt[] => rings.get(id)!.map(([x, z]) => [x - ox, z - oz]);
  const c = collector();
  const solid = (ring: Pt[], top: number) => {
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] }, 3, 1)) b.collider(x0, x1, z0, z1, 0, top, true);
  };
  const flat = deck(b, 0xa89a80, true);
  const casino = local(CASINO_ID);
  const onCasino = (e: Edge) => onOutline((e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2, casino);

  // ---- the hotel tower: window grid on the long faces, white end walls that take a violet wash after dark
  const grid = gridPictures(b);
  const rooms = mat(b, { map: grid.map, emissiveMap: grid.glow, emissive: 0xffffff, roughness: 0.3, metalness: 0.2 }, 1.1, true);
  const end = mat(b, { color: 0xf0eef0, roughness: 0.8, emissive: 0xb45ad8 }, 0.3, true);
  const tower = local(TOWER_ID);
  for (const e of edges(tower)) {
    const isEnd = Math.abs(e.n[0]) > 0.7;
    // where the casino's own wall is in the same place, the tower starts above it
    const y0 = onCasino(e) ? CASINO_M : 0;
    c.put(wall(e.p, e.q, y0, TOWER_M, e.n, e.at / 12.8, (e.at + e.len) / 12.8, y0 / 13.2, TOWER_M / 13.2), isEnd ? end : rooms);
    c.put(wall(e.p, e.q, TOWER_M, TOWER_M + 1.6, e.n, 0, 1, 0, 1), end);
  }
  flatRoof(b, c, tower, TOWER_M, flat);
  solid(tower, TOWER_M);
  // its name, high on the westernmost end wall (the one the Strip sees) and on the easternmost
  const ends = edges(tower).filter((e) => Math.abs(e.n[0]) > 0.9 && e.len >= 12);
  for (const side of [-1, 1]) {
    const e = ends.filter((e) => Math.sign(e.n[0]) === side).sort((a, z) => side * (z.p[0] - a.p[0]))[0];
    if (e) sign(b, 'THE LINQ', (e.p[0] + e.q[0]) / 2, TOWER_M - 4.5, (e.p[1] + e.q[1]) / 2, e.n, Math.min(14, e.len - 1), 4.2, { day: '#2c2a7a', night: '#d8d0ff', tall: true });
  }

  // ---- the casino block: hexagon panels round the west end (the Strip), plain panels behind
  const hexes = hexPicture(b);
  const hex = mat(b, { map: hexes, emissiveMap: hexes, emissive: 0x8a96c8, roughness: 0.55, metalness: 0.15 }, 0.45);
  const panel = mat(b, { color: 0xdcdfe3, roughness: 0.7 });
  for (const e of edges(casino)) {
    const west = Math.max(e.p[0], e.q[0]) + ox <= 106;
    c.put(wall(e.p, e.q, 0, CASINO_M, e.n, e.at / 48, (e.at + e.len) / 48, 0, 1), west ? hex : panel);
  }
  flatRoof(b, c, casino, CASINO_M, flat);
  solid(casino, CASINO_M);
  // the Strip side is the west end (x under 20), not the back faces that also look west
  const fronts = edges(casino).filter((e) => e.n[0] < -0.9 && e.len >= 14 && Math.max(e.p[0], e.q[0]) + ox < 20).sort((a, z) => z.len - a.len).slice(0, 2);
  for (const e of fronts) sign(b, 'THE LINQ', (e.p[0] + e.q[0]) / 2, CASINO_M - 4, (e.p[1] + e.q[1]) / 2, e.n, Math.min(15, e.len - 2), 4.5, { day: '#1f2a66', night: '#c8d8ff' });

  // ---- the two rows of shops
  const shops = shopPictures(b);
  const front = mat(b, { map: shops.map, emissiveMap: shops.glow, emissive: 0xffffff, roughness: 0.85 }, 0.55);
  const bay = (i: number, u: number) => (i + u) / 5;
  const faces: { row: 'north' | 'south'; x0: number; x1: number; z: number; n: Pt }[] = [];
  const drawn: Pt[][] = [casino];
  for (const [id, row] of [[NORTH_ROW_ID, 'north'], [SOUTH_ROW_ID, 'south'], [CHAYO_ID, 'north']] as const) {
    const ring = local(id);
    for (const e of edges(ring)) {
      // a wall already standing in the same place (the casino's, or the neighbour's) is not drawn twice
      if (drawn.some((r) => onOutline((e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2, r))) continue;
      // the faces that look onto the walk: the north row's south faces, the south row's north faces
      const onWalk = row === 'north' ? e.n[1] > 0.7 : e.n[1] < -0.7;
      const n = Math.max(1, Math.round(e.len / 8));
      for (let k = 0; k < n; k++) {
        const p: Pt = [e.p[0] + ((e.q[0] - e.p[0]) * k) / n, e.p[1] + ((e.q[1] - e.p[1]) * k) / n];
        const q: Pt = [e.p[0] + ((e.q[0] - e.p[0]) * (k + 1)) / n, e.p[1] + ((e.q[1] - e.p[1]) * (k + 1)) / n];
        const h = hash32(`${id}:${Math.round(p[0])}:${Math.round(p[1])}`);
        const style = onWalk ? h % 4 : 4;
        const top = onWalk ? SHOPS_M + [0, 1.5, 3, 2][(h >>> 4) % 4] : SHOPS_M;
        c.put(wall(p, q, 0, top, e.n, bay(style, 0), bay(style, e.len / n >= 5 ? 1 : 0.4), 0, top / 12), front);
      }
      if (onWalk) faces.push({ row, x0: Math.min(e.p[0], e.q[0]), x1: Math.max(e.p[0], e.q[0]), z: (e.p[1] + e.q[1]) / 2, n: e.n });
    }
    flatRoof(b, c, ring, SHOPS_M, flat);
    solid(ring, SHOPS_M);
    drawn.push(ring);
  }
  // the walk's south side at the Strip end is the Flamingo's long blank wall on the map, (8.9, -277.5) to (91.3, -278.2): shop fronts stand just off it
  const southZ = (wx: number) => -277.75 - (wx - 8.9) * 0.0085 - oz;
  for (let wx = 10; wx < 90; wx += 8) {
    const style = hash32(`linq-south:${wx}`) % 4;
    const top = 6.5 + (hash32(`linq-south-top:${wx}`) % 3);
    c.put(wall([wx - ox, southZ(wx)], [wx + 8 - ox, southZ(wx + 8)], 0, top, [0, -1], bay(style, 0), bay(style, 1), 0, top / 12), front);
  }
  faces.push({ row: 'south', x0: 10 - ox, x1: 90 - ox, z: southZ(50), n: [0, -1] });
  for (const [text, row, wx, w, h, day, night, board] of NAMES) {
    const x = wx - ox;
    // on the face of that row, at that distance from the Strip, that stands furthest into the walk
    const hit = faces.filter((f) => f.row === row && f.x0 <= x && f.x1 >= x).sort((a, z) => (row === 'north' ? z.z - a.z : a.z - z.z))[0];
    if (hit) sign(b, text, x, h > w ? 7.6 : 4.9, hit.z, hit.n, w, h, { day, night, board });
  }

  // ---- the walk: stone paving, palms down both sides, strings of bulbs across
  const paving = b.res.material(
    new THREE.MeshStandardMaterial({
      map: picture(b, 256, 256, (g) => {
        const r = rng(hash32('linq-walk'));
        g.fillStyle = '#6e665c';
        g.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 8; y++) {
          for (let x = -1; x < 4; x++) {
            const v = 128 + Math.floor(r() * 26);
            g.fillStyle = `rgb(${v + 12},${v + 2},${v - 10})`;
            g.fillRect(x * 64 + (y % 2) * 32, y * 32, 63, 31);
          }
        }
      }),
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const bulbs = mat(b, { color: 0xfff0c8, emissive: 0xffd080 }, 1.5);
  const palms = new Merger();
  for (const [x0, x1, z0, z1] of WALK) {
    const floor = b.floor((x0 + x1) / 2 - ox, (z0 + z1) / 2 - oz, x1 - x0, z1 - z0, paving, PAVING_Y);
    const uv = floor.geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / 6, (uv.getY(i) * (z1 - z0)) / 6);
    adopt(b, [floor]);
    for (let x = x0 + 8; x < x1 - 4; x += 17) {
      for (const z of [z0 + 2.2, z1 - 2.2]) {
        const seed = hash32(`linq-palm:${Math.round(x)}:${Math.round(z)}`) % 1000;
        const h = 9 + (seed % 4);
        palmInto(palms, x - ox, z - oz, h, seed, 0);
        b.collider(x - ox - 0.3, x - ox + 0.3, z - oz - 0.3, z - oz + 0.3, 0, h, true);
      }
    }
    for (let x = x0 + 4; x < x1; x += 11) {
      for (let k = 1; k < 14; k++) {
        const t = k / 14;
        const g = new THREE.BoxGeometry(0.16, 0.2, 0.16);
        g.translate(x - ox, 7 - Math.sin(t * Math.PI) * 1.1, z0 + (z1 - z0) * t - oz);
        c.put(g, bulbs, false);
      }
    }
    if (x1 - x0 > 30) b.light(0xffd9a0, 40, 60, (x0 + x1) / 2 - ox, 6, (z0 + z1) / 2 - oz, 0);
  }
  c.done(b);
  adopt(b, palms.flush(b));
}
