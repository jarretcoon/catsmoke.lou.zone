// The foot of Resorts World as it stands (photographs of 2025 and 2026): cream stone with shop windows along the ground, a stone shelf over them,
// thin fins standing off the wall above, the tall red frame round the casino's front door, and the glass bay between the shops and the nightclub.
// The nightclub's corner carries its screen instead (heroResortsSign.ts, clubScreen).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, Skin, board, canvasTexture, glowing, inside, solid, throughHaze, words, type Pt } from './heroNynyKit.ts';
import './heroResortsMenu.ts';

const HIGH = 22;
/** One picture is three shop bays wide and the whole wall high. */
const TILE = 24;
const S = 512;
/** The casino's front door (src/gameplay/insides.ts, RESORTS_WORLD): the frame stands round it. */
export const DOOR = { x: 648.05, z: -1998, wide: 14, high: 15.5 } as const;

interface Face {
  a: Pt;
  c: Pt;
  n: Pt;
  len: number;
}

function faces(ring: readonly Pt[]): Face[] {
  return ring.map((a, i): Face => {
    const c = ring[(i + 1) % ring.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    let n: Pt = [(c[1] - a[1]) / len, (a[0] - c[0]) / len];
    if (inside(ring, (a[0] + c[0]) / 2 + n[0] * 0.2, (a[1] + c[1]) / 2 + n[1] * 0.2)) n = [-n[0], -n[1]];
    return { a, c, n, len };
  });
}

/** The two sides of the nightclub's corner. */
export const clubSide = (a: Pt, c: Pt): boolean => Math.min(a[1], c[1]) > -1930 && Math.min(a[0], c[0]) > 530 && Math.max(a[0], c[0]) < 642;
/** The bay between them and the shops. */
const bay = (f: Face): boolean => Math.min(f.a[0], f.c[0]) > 650 && Math.min(f.a[1], f.c[1]) > -1973;
/** Glass goes on past the end of the nightclub's screen, up to that bay. */
const BESIDE: readonly [Pt, Pt] = [[640.66, -1906.3], [641.36, -1926.4]];
/** Sides a walker sees from the Boulevard, Resorts World Drive or the way in. */
const street = (f: Face): boolean => f.n[0] > 0.3 || (f.n[1] > 0.6 && Math.max(f.a[1], f.c[1]) > -2070);

const px = S / TILE;
const up = (m: number): number => S - (m * S) / HIGH;

function stone(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#e6d8bc';
  g.fillRect(0, 0, S, S);
  // slabs, no two quite alike
  for (let r = 0; r < 11; r++)
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `rgba(${(r * 5 + i * 3) % 4 < 2 ? '255,250,238' : '120,104,82'},${0.04 + 0.03 * ((r + i * 2) % 3)})`;
      g.fillRect(i * 64 + (r % 2) * 32, r * 46.5, 63, 45.5);
      g.fillRect(i * 64 + (r % 2) * 32 - S, r * 46.5, 63, 45.5);
    }
  g.fillStyle = '#b9ad98';
  g.fillRect(0, up(9), S, 10);
  g.fillRect(0, up(20.6), S, 5);
  g.fillStyle = '#8f8473';
  g.fillRect(0, up(0.5), S, S);
}

/** Display windows: three to a tile, 21 ft high, a lit floor of things behind them. */
function shops(g: CanvasRenderingContext2D, night: boolean): void {
  const goods = ['#c8906a', '#7a94b0', '#d8c49a', '#a05a64', '#6c8a78'];
  for (let i = 0; i < 3; i++) {
    const x = (i * 8 + 0.8) * px;
    const w = 6.4 * px;
    const top = up(6.8);
    const foot = up(0.6);
    const f = g.createLinearGradient(0, top, 0, foot);
    f.addColorStop(0, night ? '#6a5030' : '#2c343c');
    f.addColorStop(0.45, night ? '#e8bc78' : '#48535c');
    f.addColorStop(1, night ? '#b88848' : '#3a3c3c');
    g.fillStyle = f;
    g.fillRect(x, top, w, foot - top);
    // shelves and figures
    for (let k = 0; k < 6; k++) {
      g.fillStyle = goods[(i * 2 + k) % goods.length];
      const h = (0.9 + ((i * 7 + k * 5) % 6) * 0.22) * px;
      g.globalAlpha = night ? 0.85 : 0.6;
      g.fillRect(x + w * (0.06 + k * 0.155), foot - h, w * 0.09, h);
    }
    g.globalAlpha = 1;
    g.fillStyle = night ? '#1a130c' : '#22262a';
    for (let k = 0; k <= 4; k++) g.fillRect(x + (w * k) / 4 - 1.5, top, 3, foot - top);
    g.fillRect(x, up(4.6), w, 3);
    g.fillRect(x - 2, top - 3, w + 4, 4);
  }
}

export function resortsBase(b: DistrictBuilder, ring: readonly Pt[], y0: number): void {
  const day = canvasTexture(b, S, S, (g) => {
    stone(g);
    shops(g, false);
  });
  const night = canvasTexture(b, S, S, (g) => {
    // lamps on the shelf wash the wall over it
    const f = g.createLinearGradient(0, up(21), 0, up(9));
    f.addColorStop(0, '#171310');
    f.addColorStop(1, '#6e5a40');
    g.fillStyle = f;
    g.fillRect(0, 0, S, up(9));
    g.fillStyle = '#2c251c';
    g.fillRect(0, up(9), S, S);
    shops(g, true);
  });
  for (const t of [day, night]) {
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: day, emissive: 0xffffff, emissiveMap: night, emissiveIntensity: 0.02, roughness: 0.82 })));
  b.nightGlow(m, 0.02, 0.8);

  const walls = new Pile();
  const shelf = new Pile();
  const fins = new Pile();
  const glass = new Skin({ wall: '#e6d8bc', glass: '#4a4036', trim: '#2a2622', pattern: 'curtain', bayW: 2.2, floorH: 2.9, lit: 0.55, light: '#ffc888', rough: 0.35 });
  let run = 0;
  for (const f of faces(ring)) {
    if (f.len < 0.05) continue;
    const mid: Pt = [(f.a[0] + f.c[0]) / 2, (f.a[1] + f.c[1]) / 2];
    const turn = Math.atan2(f.n[0], f.n[1]);
    const club = clubSide(f.a, f.c);
    const g = new THREE.PlaneGeometry(f.len, HIGH);
    if (!club) {
      // whole bays on a long wall; a short one takes a piece of plain stone from between two windows
      const bays = Math.round(f.len / 8);
      const uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, bays ? (uv.getX(i) * bays) / 3 : uv.getX(i) * 0.02 - 0.01);
      walls.add(g, mid[0], y0 + HIGH / 2, mid[1], 0, turn);
    } else {
      // slabs from foot to top, no shop windows: the wall behind the nightclub's screen and on to the west of it
      const uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * f.len) / TILE, 0.45 + uv.getY(i) * 0.47);
      walls.add(g, mid[0], y0 + HIGH / 2, mid[1], 0, turn);
    }
    if (club) continue;
    if (bay(f)) {
      if (f.len > 1.5) glass.wall([f.a[0] + f.n[0] * 0.15, f.a[1] + f.n[1] * 0.15], [f.c[0] + f.n[0] * 0.15, f.c[1] + f.n[1] * 0.15], f.n[0], f.n[1], y0 + 7.4, y0 + 17.6, undefined, y0 + 7.4);
      for (const y of [7.1, 18, 21.8]) shelf.add(new THREE.BoxGeometry(f.len + 0.8, y > 20 ? 0.6 : 0.7, 0.9), mid[0] + f.n[0] * 0.4, y0 + y, mid[1] + f.n[1] * 0.4, 0, turn);
      continue;
    }
    if (!street(f) || f.len < 3) continue;
    shelf.add(new THREE.BoxGeometry(f.len + 0.6, 0.55, 1.5), mid[0] + f.n[0] * 0.7, y0 + 8.6, mid[1] + f.n[1] * 0.7, 0, turn);
    shelf.add(new THREE.BoxGeometry(f.len + 0.3, 0.5, 0.5), mid[0] + f.n[0] * 0.2, y0 + 21.8, mid[1] + f.n[1] * 0.2, 0, turn);
    // the fins: uneven lengths, a rhythm that runs on round the corners
    const n = Math.floor(f.len / 3);
    for (let i = 0; i < n; i++, run++) {
      const s = ((i + 0.5) / n - 0.5) * f.len;
      const tx = (f.c[0] - f.a[0]) / f.len;
      const tz = (f.c[1] - f.a[1]) / f.len;
      const x = mid[0] + tx * s;
      const z = mid[1] + tz * s;
      if (Math.abs(z - DOOR.z) < DOOR.wide / 2 + 1 && Math.abs(x - DOOR.x) < 4) continue;
      const lo = 9.6 + (run % 3) * 0.9;
      const hi = 20.8 - ((run * 2) % 5) * 0.7;
      fins.add(new THREE.BoxGeometry(0.22, hi - lo, 0.7), x + f.n[0] * 0.33, y0 + (lo + hi) / 2, z + f.n[1] * 0.33, 0, turn);
    }
  }
  {
    const [p, q] = BESIDE;
    glass.wall([p[0] + 0.15, p[1]], [q[0] + 0.15, q[1]], 1, 0, y0 + 5.2, y0 + 20.4, undefined, y0 + 5.2);
    for (const y of [4.9, 20.7]) shelf.add(new THREE.BoxGeometry(0.9, 0.6, p[1] - q[1] + 0.6), (p[0] + q[0]) / 2 + 0.4, y0 + y, (p[1] + q[1]) / 2);
  }
  walls.mesh(b, m);
  shelf.mesh(b, glowing(b, 0xcfc4b0, 0x8a744e, 0.3));
  fins.mesh(b, solid(b, 0x8d7f6e, 0.7));
  glass.mesh(b);

  // the red frame round the front door: two legs, a head, a grid of glass in it over the doors
  const red = new Pile();
  const bars = new Pile();
  const { x, z, wide, high } = DOOR;
  for (const s of [-1, 1]) {
    red.add(new THREE.BoxGeometry(1.7, high, 1.2), x + 0.8, y0 + high / 2, z + s * (wide / 2 - 0.6));
    b.collider(x - 0.1, x + 1.65, z + s * (wide / 2 - 0.6) - 0.6, z + s * (wide / 2 - 0.6) + 0.6, y0, y0 + high, true);
  }
  red.add(new THREE.BoxGeometry(1.7, 1.3, wide), x + 0.8, y0 + high - 0.65, z);
  red.mesh(b, glowing(b, 0xc01a24, 0xd8202a, 0.5, 0.03), true);
  const grid = new Skin({ wall: '#33302e', glass: '#3c3a3a', trim: '#1c1a1a', pattern: 'curtain', bayW: 1.6, floorH: 1.7, lit: 0.6, light: '#ffcf94', rough: 0.35 });
  grid.wall([x + 0.35, z - wide / 2 + 1.2], [x + 0.35, z + wide / 2 - 1.2], 1, 0, y0 + 7.4, y0 + high - 1.3, undefined, y0 + 7.4);
  grid.mesh(b);
  bars.add(new THREE.BoxGeometry(1.5, 0.35, wide - 2.4), x + 0.75, y0 + 7.3, z);
  bars.mesh(b, solid(b, 0x2a2624, 0.5, 0.3));

  corner(b, y0);

  // the house's mark on the round corner of the glass bay, silver, over the parapet
  board(b, 6.2, 6.2, 658.7, y0 + 21.4, -1933.9, Math.atan2(0.66, 0.75), 40, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#b9c1ca';
    g.lineWidth = w * 0.06;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
    g.stroke();
    words(g, 'RW', w / 2, h * 0.53, w * 0.7, h * 0.5, 'italic 700 #px Georgia, serif', '#b9c1ca');
  }, 0.85, true);
}

/** Along the glass bay, round its corner and on beside the way in to the nightclub: where the red porch runs. */
const PORCH: readonly Pt[] = [[659.95, -1946.5], [659.7, -1938.2], [657.9, -1935.8], [655.9, -1934.7], [654.5, -1934.1], [651.9, -1933.5], [643.6, -1933.7]];

/** The red porch under the round corner: a deep glowing frame, lit doors of glass in it, and the nightclub's window for the line outside. */
function corner(b: DistrictBuilder, y0: number): void {
  const red = new Pile();
  const lamp = new Pile();
  const doors = new Skin({ wall: '#2a1114', glass: '#4a1a1c', trim: '#1a0d0e', pattern: 'curtain', bayW: 1.5, floorH: 2.8, lit: 0.85, light: '#ff9a5e', rough: 0.3 });
  const high = 6.6;
  PORCH.slice(1).forEach((c, i) => {
    const a = PORCH[i];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const n: Pt = [-(c[1] - a[1]) / len, (c[0] - a[0]) / len];
    const side = n[0] + n[1] > 0 ? 1 : -1; // to the south-east, off the wall
    const [nx, nz] = [n[0] * side, n[1] * side];
    const turn = Math.atan2(nx, nz);
    const at = (out: number): Pt => [(a[0] + c[0]) / 2 + nx * out, (a[1] + c[1]) / 2 + nz * out];
    doors.wall([a[0] + nx * 0.2, a[1] + nz * 0.2], [c[0] + nx * 0.2, c[1] + nz * 0.2], nx, nz, y0, y0 + 5.6, undefined, y0);
    red.add(new THREE.BoxGeometry(len + 0.7, 1.15, 1.5), at(0.75)[0], y0 + high - 0.55, at(0.75)[1], 0, turn);
    // strips of light under the porch
    for (const out of [0.45, 0.95]) lamp.add(new THREE.BoxGeometry(len, 0.05, 0.12), at(out)[0], y0 + high - 1.16, at(out)[1], 0, turn);
  });
  for (const [x, z] of [PORCH[0], PORCH[PORCH.length - 1]]) {
    const east = x > 650;
    const [px, pz] = east ? [x + 0.75, z] : [x, z + 0.75];
    red.add(new THREE.BoxGeometry(east ? 1.5 : 1.3, high, east ? 1.3 : 1.5), px, y0 + high / 2, pz);
    b.collider(px - 0.75, px + 0.75, pz - 0.75, pz + 0.75, y0, y0 + high, true);
  }
  // two shafts of white light either side of the way in
  for (const [x, z] of [[661, -1940.4], [650, -1932.6]] as const) {
    lamp.add(new THREE.CylinderGeometry(0.28, 0.28, high - 1.2, 10), x, y0 + (high - 1.2) / 2, z);
    b.collider(x - 0.28, x + 0.28, z - 0.28, z + 0.28, y0, y0 + high, true);
  }
  red.mesh(b, glowing(b, 0xc01a24, 0xe0202a, 0.9, 0.05), true);
  lamp.mesh(b, glowing(b, 0xfff4e4, 0xfff0dc, 1.1, 0.25));
  doors.mesh(b);
  const face = Math.atan2(0.66, 0.75);
  board(b, 5.2, 0.85, 659.15, y0 + high - 0.55, -1934.05, face, 60, (g, w, h) => {
    g.fillStyle = '#a5121c';
    g.fillRect(0, 0, w, h);
    words(g, 'ZOUK NIGHTCLUB', w / 2, h * 0.54, w * 0.9, h * 0.66, '700 #px Arial, Helvetica, sans-serif', '#ffffff');
  }, 0.9);
  b.shopSpots.push({ kind: 'store', catalog: 'rw-line', position: new THREE.Vector3(659.6, y0, -1933.4), radius: 2.6, label: 'Zouk Nightclub (the line)', hint: 'a wristband, a glow stick, a drink for the wait' });
}
