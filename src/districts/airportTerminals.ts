// The terminals on the true-size map (airport.district.ts): Terminal 1 and its A, B, C and D gates, Terminal 3, the parking garages, the control
// tower and the sheds inside the fence, on OpenStreetMap's outlines. The fronts are from photographs: Terminal 3's tan stone, tall glass and upturned
// roof over the curb, the tower's tan shaft under a round glass cab, the garages' open decks lit amber. The real doors: Terminal 1's baggage claim (insideAirport.district.ts)
// and three in Terminal 3's curb front, at its west end (insideAirportT3.district.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { adopt } from './s1Welcome.ts';
import { TOWER, chance, inRing } from './airportPlan.ts';
import type { Landmark, Pt } from './airportPlan.ts';
import { edges, kit, lettering, lid, panel, signs } from './airportSignature.ts';
import type { Kit } from './airportSignature.ts';

export type Passage = (x: number, z: number, more?: number) => boolean;
export type FacadeStyle = Landmark['style'] | 'stone' | 'shed';
/** How high the floor of a building over a road is. */
const OVER = 5.4;

/** One repeat of a facade, `tile` metres each way: what it looks like, and what of it is lit at night. */
function facade(b: DistrictBuilder, glow: number, draw: (g: CanvasRenderingContext2D, lit: CanvasRenderingContext2D) => void): THREE.MeshStandardMaterial {
  const make = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = b.res.canvas(256, 256) as HTMLCanvasElement;
    return [c, c.getContext('2d') as CanvasRenderingContext2D];
  };
  const [day, g] = make();
  const [night, lit] = make();
  lit.fillStyle = '#000';
  lit.fillRect(0, 0, 256, 256);
  draw(g, lit);
  const texture = (c: HTMLCanvasElement): THREE.Texture => {
    const t = b.res.texture(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const m = b.res.material(new THREE.MeshStandardMaterial({ map: texture(day), emissiveMap: texture(night), emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.75 }));
  b.nightGlow(m, 0, glow);
  return m;
}

const fill = (g: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number): void => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};

/** A row of panes; at night some of them are lit. */
function panes(g: CanvasRenderingContext2D, lit: CanvasRenderingContext2D, y: number, h: number, step: number, glass: string, share: number, warm = '#ffd9a0'): void {
  for (let x = 0; x < 256; x += step) {
    fill(g, glass, x + 2, y, step - 3, h);
    if (chance(x, y) < share) fill(lit, warm, x + 2, y, step - 3, h);
  }
}

export interface Facades {
  wall: Record<FacadeStyle, { m: THREE.MeshStandardMaterial; tile: number }>;
  glass: { m: THREE.MeshStandardMaterial; tile: number };
}

export function facades(b: DistrictBuilder): Facades {
  const of = (tile: number, glow: number, draw: Parameters<typeof facade>[2]) => ({ m: facade(b, glow, draw), tile });
  return {
    glass: of(8, 0.75, (g, lit) => {
      fill(g, '#c9ccce', 0, 0, 256, 256);
      for (const y of [4, 132]) panes(g, lit, y, 120, 51, '#6f8a9c', 0.8);
    }),
    wall: {
      t1: of(10, 0.8, (g, lit) => {
        fill(g, '#c9b492', 0, 0, 256, 256);
        for (const y of [0, 128]) {
          fill(g, '#ab9777', 0, y, 256, 8);
          panes(g, lit, y + 40, 46, 32, '#3f4d58', 0.6);
        }
      }),
      t3: of(12, 0.6, (g, lit) => {
        fill(g, '#baa68a', 0, 0, 256, 256);
        for (let y = 0; y < 256; y += 43) fill(g, '#a39076', 0, y, 256, 2);
        for (let x = 0; x < 256; x += 64) fill(g, '#a39076', x, 0, 2, 256);
        panes(g, lit, 150, 30, 64, '#4a5a66', 0.5);
      }),
      // (one repeat is the building's height: a stone foot, a band of glass, a pale cap)
      concourse: of(13, 0.9, (g, lit) => {
        fill(g, '#cbbda3', 0, 0, 256, 256);
        fill(g, '#e4ded2', 0, 0, 256, 46);
        panes(g, lit, 62, 92, 32, '#456a78', 0.75, '#dff0ff');
        fill(g, '#a8987c', 0, 214, 256, 42);
      }),
      garage: of(6.4, 0.55, (g, lit) => {
        for (const y of [0, 128]) {
          fill(g, '#2e2b27', 0, y, 256, 78);
          fill(lit, '#8a5a22', 0, y + 4, 256, 30);
          fill(g, '#c9c4b8', 0, y + 78, 256, 50);
          fill(g, '#b3aea2', 0, y + 122, 256, 6);
        }
        fill(g, '#bdb8ac', 0, 0, 16, 256);
        fill(lit, '#000', 0, 0, 16, 256);
      }),
      stone: of(9, 0.5, (g, lit) => {
        fill(g, '#b7a68a', 0, 0, 256, 256);
        for (let x = 0; x < 256; x += 85) fill(g, '#a4947a', x, 0, 3, 256);
        panes(g, lit, 120, 40, 85, '#4a5a66', 0.4);
      }),
      shed: of(6, 0.25, (g, lit) => {
        fill(g, '#cfccc4', 0, 0, 256, 256);
        for (let x = 0; x < 256; x += 16) fill(g, '#b8b5ad', x, 0, 4, 256);
        panes(g, lit, 200, 16, 128, '#4a5258', 0.4);
      }),
    },
  };
}

function box(k: Kit, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, tilt = 0): void {
  const g = new THREE.BoxGeometry(w, h, d);
  if (tilt) g.rotateX(tilt);
  g.rotateY(yaw);
  g.translate(x - k.o[0], y, z - k.o[1]);
  k.mg.add(g, m);
}

/** A wall in pieces no longer than 2 m: solid where it reaches the ground, raised where a road passes under. */
function walls(k: Kit, look: { m: THREE.Material; tile: number }, ring: readonly Pt[], h: number, pass: Passage): boolean {
  let over = false;
  for (const e of edges(ring)) {
    const n = Math.max(1, Math.ceil(e.len / 2));
    const at = (i: number): Pt => [e.a[0] + ((e.c[0] - e.a[0]) * i) / n, e.a[1] + ((e.c[1] - e.a[1]) * i) / n];
    let from = 0;
    let raised = false;
    for (let i = 0; i <= n; i++) {
      const up = i < n && h > OVER + 1 && pass(...at(i + 0.5));
      if (i > 0 && (i === n || up !== raised)) {
        panel(k, look.m, at(from), at(i), raised ? OVER : 0, h, e.n, look.tile);
        from = i;
      }
      raised = up;
      if (i >= n) continue;
      over ||= up;
      if (up || pass(...at(i + 0.5), -1.5)) continue;
      const [p, q] = [at(i), at(i + 1)];
      k.b.collider(Math.min(p[0], q[0]) - k.o[0] - 0.15, Math.max(p[0], q[0]) - k.o[0] + 0.15, Math.min(p[1], q[1]) - k.o[1] - 0.15, Math.max(p[1], q[1]) - k.o[1] + 0.15, 0, h, true);
    }
  }
  return over;
}

/** A few units on a flat roof. */
function plant(k: Kit, m: THREE.Material, ring: readonly Pt[], h: number): void {
  const xs = ring.map((p) => p[0]);
  const zs = ring.map((p) => p[1]);
  for (let x = Math.min(...xs) + 9; x < Math.max(...xs); x += 17) {
    for (let z = Math.min(...zs) + 9; z < Math.max(...zs); z += 17) {
      if (chance(x, z) > 0.3 || ![-4, 4].every((d) => inRing(x + d, z, ring) && inRing(x, z + d, ring))) continue;
      box(k, m, x, h + 0.8, z, 3 + chance(x, z, 1) * 3, 1.6, 2.5 + chance(x, z, 2) * 2);
    }
  }
}

/** One building: walls, roof, and on a terminal the roof over the curb (Terminal 3's turns up at its edge) and its name. */
export function buildBlock(k: Kit, f: Facades, ring: readonly Pt[], style: FacadeStyle, h: number, pass: Passage, mark?: Landmark): void {
  const terminal = style === 't1' || style === 't3';
  const curb = terminal ? edges(ring).filter((e) => e.len > 9 && [9, 16].some((d) => pass((e.a[0] + e.c[0]) / 2 + e.n[0] * d, (e.a[1] + e.c[1]) / 2 + e.n[1] * d, 4))) : [];
  const fronts = new Set(curb.map((e) => `${e.a}`));
  // glass along the curb side, the style's wall round the rest
  const over = walls(k, f.wall[style], ring, h, pass);
  // (piece by piece, as the walls are: over a road it starts above it, never a sheet of glass standing in the way)
  for (const e of curb) {
    const n = Math.max(1, Math.ceil(e.len / 2));
    const at = (i: number): Pt => [e.a[0] + ((e.c[0] - e.a[0]) * i) / n, e.a[1] + ((e.c[1] - e.a[1]) * i) / n];
    let from = 0;
    let raised = pass(...at(0.5));
    for (let i = 1; i <= n; i++) {
      const up = i < n && pass(...at(i + 0.5));
      if (i < n && up === raised) continue;
      panel(k, f.glass.m, at(from), at(i), raised ? OVER + 0.3 : 0.3, h - 3.5, e.n, f.glass.tile, 0.08);
      from = i;
      raised = up;
    }
  }
  const roof = k.mat(style === 'garage' ? 0x8d897f : style === 'concourse' ? 0xd9d5cc : 0xa9a296, 0.9);
  lid(k, roof, ring, h);
  if (over) lid(k, k.mat(0x6f6a60, 0.95), ring, OVER, true);
  const trim = k.mat(style === 't3' ? 0x6d6157 : style === 'garage' ? 0xd6d1c5 : 0x8e8068, 0.8);
  for (const e of edges(ring)) panel(k, trim, e.a, e.c, h - 0.35, h + 0.8, e.n, 3, 0.05);
  if (style !== 'garage') plant(k, k.mat(0x93908a, 0.8, 0.1), ring, h);

  const deck = k.mat(style === 't3' ? 0xd5d0c6 : 0xc3b498, 0.6, 0.15);
  const post = k.mat(style === 't3' ? 0x5d544c : 0xa89878, 0.6, 0.2);
  const glow = terminal ? k.mat(0xfff2cf, 0.4) : null;
  if (glow) {
    glow.emissive.set(0xffe6b0);
    k.b.nightGlow(glow, 0, 1.6);
  }
  for (const e of curb) {
    const [y, depth] = style === 't3' ? [13, 11] : [6, 6];
    const yaw = Math.atan2(e.n[0], e.n[1]);
    const mid = (s: number, out: number): Pt => [e.a[0] + (e.c[0] - e.a[0]) * s + e.n[0] * out, e.a[1] + (e.c[1] - e.a[1]) * s + e.n[1] * out];
    const tilt = style === 't3' ? -0.16 : 0;
    const [rx, rz] = mid(0.5, depth / 2);
    box(k, deck, rx, y + (style === 't3' ? 0.9 : 0), rz, e.len, 0.55, depth, yaw, tilt);
    const [lx, lz] = mid(0.5, depth * 0.45);
    box(k, glow!, lx, y - 0.34 + (style === 't3' ? 0.8 : 0), lz, e.len * 0.9, 0.08, 0.5, yaw);
    for (let s = 6; s < e.len; s += 13) {
      const [px, pz] = mid(s / e.len, depth - 1.2);
      if (pass(px, pz, 0.9) || inRing(px, pz, ring)) continue;
      box(k, post, px, y / 2, pz, 0.7, y, 1.1, yaw);
      k.b.collider(px - 0.6 - k.o[0], px + 0.6 - k.o[0], pz - 0.6 - k.o[1], pz + 0.6 - k.o[1], 0, y, true);
    }
  }
  if (mark?.window) {
    // the end of Terminal 3 over the arrivals curb: glass from the ground to the roof in a white frame, dark by day, the hall's light in it at night
    const [wx, wz] = mark.window;
    const e = edges(ring).sort((p, q) => Math.hypot((p.a[0] + p.c[0]) / 2 - wx, (p.a[1] + p.c[1]) / 2 - wz) - Math.hypot((q.a[0] + q.c[0]) / 2 - wx, (q.a[1] + q.c[1]) / 2 - wz))[0];
    const at = (s: number): Pt => [e.a[0] + (e.c[0] - e.a[0]) * s, e.a[1] + (e.c[1] - e.a[1]) * s];
    const pane = k.mat(0x2a3a45, 0.12, 0.5);
    pane.emissive.set(0xffdca8);
    k.b.nightGlow(pane, 0, 0.42);
    const white = k.mat(0xe8e4da, 0.6);
    panel(k, pane, e.a, e.c, 0.4, h - 2, e.n, 4, 0.06);
    const [foot, top] = [0.4, h - 2];
    for (const [y0, y1] of [[0, 1], [top - 0.6, top + 0.7]] as const) panel(k, white, e.a, e.c, y0, y1, e.n, 4, 0.16);
    for (const s of [0, 1]) panel(k, white, at(Math.max(0, s - 0.045)), at(Math.min(1, s + 0.045)), 0, top + 0.7, e.n, 4, 0.16);
    const line = (s: number, w: number, off: number): void => panel(k, white, at(s - w / 2 / e.len), at(s + w / 2 / e.len), foot, top, e.n, 4, off);
    for (let i = 1; i < 6; i++) line(i / 6, 0.34, 0.13);
    for (let i = 0; i < 6; i++) for (const u of [1 / 3, 2 / 3]) line((i + u) / 6, 0.07, 0.1);
    for (let y = 2.4; y < top - 1; y += 1.5) panel(k, white, e.a, e.c, y, y + 0.12, e.n, 4, 0.11);
  }
  if (mark?.sign && mark.face) {
    const w = Math.min(46, mark.sign.length * 1.9);
    const front = edges(ring)
      .filter((e) => e.len > w * 0.6 && (mark.face![0] - e.a[0]) * e.n[0] + (mark.face![1] - e.a[1]) * e.n[1] > 0)
      .sort((p, q) => Math.hypot((p.a[0] + p.c[0]) / 2 - mark.face![0], (p.a[1] + p.c[1]) / 2 - mark.face![1]) - Math.hypot((q.a[0] + q.c[0]) / 2 - mark.face![0], (q.a[1] + q.c[1]) / 2 - mark.face![1]))[0];
    if (front) {
      const at: Pt = [(front.a[0] + front.c[0]) / 2 + front.n[0] * 0.5, (front.a[1] + front.c[1]) / 2 + front.n[1] * 0.5];
      const sw = Math.min(w, front.len - 1);
      panel(k, k.mat(0x23262b, 0.6), [at[0] + front.n[1] * (sw / 2 + 0.6), at[1] - front.n[0] * (sw / 2 + 0.6)], [at[0] - front.n[1] * (sw / 2 + 0.6), at[1] + front.n[0] * (sw / 2 + 0.6)], h - 3.4, h - 0.8, front.n, 3, -0.25);
      signs(k, [lettering(mark.sign, [at[0] - front.n[0] * 0.15, at[1] - front.n[1] * 0.15], front.n, h - 3.1, sw, 2)]);
    }
  }
}

/** The control tower: a tan shaft that narrows and flares into a round glass cab, 107 m to the tip. */
export function buildTower(k: Kit, f: Facades): void {
  const [x, z] = TOWER;
  const drum = (m: THREE.Material, r0: number, r1: number, y0: number, y1: number, sides = 16): void => {
    const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, sides);
    g.translate(x - k.o[0], (y0 + y1) / 2, z - k.o[1]);
    k.mg.add(g, m);
  };
  const tan = k.mat(0x9a8266, 0.8);
  const pale = k.mat(0xd8d4ca, 0.5, 0.2);
  drum(tan, 7.2, 4.8, 0, 78);
  for (let i = 0; i < 4; i++) box(k, pale, x + Math.sin(i * 1.5708) * 5.9, 39, z + Math.cos(i * 1.5708) * 5.9, 0.9, 78, 0.9);
  drum(pale, 4.8, 8.6, 78, 88);
  drum(f.glass.m, 8.2, 9.4, 88, 95);
  drum(pale, 10, 7.5, 95, 98);
  drum(pale, 3, 2.4, 98, 101);
  drum(k.mat(0x555a60, 0.5, 0.5), 0.3, 0.15, 101, 107, 6);
  const red = k.mat(0x7a1c18, 0.5);
  red.emissive.set(0xff2a1a);
  k.b.nightGlow(red, 0.2, 3);
  drum(red, 0.7, 0.7, 107, 108, 8);
  k.b.collider(x - 6 - k.o[0], x + 6 - k.o[0], z - 6 - k.o[1], z + 6 - k.o[1], 0, 100, true);
}

/** The jet bridges: a closed corridor along each mapped one, on a leg where it meets the airliner. */
export function buildBridges(k: Kit, bridges: readonly (readonly Pt[])[], buildings: readonly (readonly Pt[])[]): void {
  const skin = k.mat(0xc4c7c9, 0.6, 0.2);
  const dark = k.mat(0x2c333a, 0.3, 0.4);
  const steel = k.mat(0x55595e, 0.5, 0.5);
  for (const pts of bridges) {
    for (let i = 1; i < pts.length; i++) {
      const [a, c] = [pts[i - 1], pts[i]];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < 0.5) continue;
      const yaw = Math.atan2(c[0] - a[0], c[1] - a[1]);
      const [x, z] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      box(k, skin, x, 4.9, z, 2.8, 2.6, len + 1.2, yaw);
      box(k, dark, x, 5.1, z, 2.9, 0.8, len * 0.85, yaw);
    }
    const ends = [pts[0], pts[pts.length - 1]];
    const out = buildings.some((r) => inRing(ends[1][0], ends[1][1], r)) ? ends[0] : ends[1];
    box(k, steel, out[0], 1.9, out[1], 0.5, 3.8, 0.5);
    box(k, steel, out[0], 0.35, out[1], 2.2, 0.7, 1);
    k.b.collider(out[0] - 1 - k.o[0], out[0] + 1 - k.o[0], out[1] - 1 - k.o[1], out[1] + 1 - k.o[1], 0, 3.8, true);
  }
}

/** A kit for one district, and its meshes when it is done. */
export const blockKit = (b: DistrictBuilder, origin: Pt): Kit => kit(b, origin);
export const done = (k: Kit): void => adopt(k.b, k.mg.flush(k.b));
