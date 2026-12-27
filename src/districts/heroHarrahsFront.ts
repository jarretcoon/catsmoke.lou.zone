// Harrah's on the Boulevard, at true size on the map's own wall line and as photographs of 2020 to 2022 show it: one ribbed cream shell round the
// whole block from corner to corner, dark glass under it, a stepped arch in the middle and one on each cut corner, a crest of scrolls and gold balls
// over the middle one, a globe over each, purple light all along it after dark, and shop windows at the pavement.
//
// Everything is laid out along the wall: `s` metres from the south end, `y` metres up and `o` metres out.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { HARRAHS_OSM } from './heroHarrahsMap.ts';
import { HARRAHS_FONT, harrahsGlobe, globeSkins, starPath } from './heroHarrahsSign.ts';
import { Pile, canvasTexture, glowing, solid, throughHaze } from './heroNynyKit.ts';
import type { Pt } from './heroNynyKit.ts';
import { show, type } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { Ctx } from './ledBoards.ts';
import { hang, placed, solidShape, solidWords } from './signLetters.ts';

const RING = HARRAHS_OSM['way/128622185'];
/** The wall's corners from the south end, by Carnaval Court, to the north end, by the passage to Casino Royale. */
const LINE: Pt[] = [[58, -441.43], ...RING.slice(5, 17)];
/** The edges of the ring this front stands before: the plain wall of the block leaves them out. */
export const FRONTED: ReadonlySet<number> = new Set([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);

const N = LINE.length - 1;
const LEN: number[] = [];
const FROM: number[] = [0];
const OUT: Pt[] = [];
for (let i = 0; i < N; i++) {
  const [a, c] = [LINE[i], LINE[i + 1]];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  LEN.push(l);
  FROM.push(FROM[i] + l);
  OUT.push([(c[1] - a[1]) / l, -(c[0] - a[0]) / l]); // the wall runs with the block on its right
}
const END = FROM[N];
/** Bends are rounded over this much either way. */
const SOFT = 1.3;

/** Where `s` is on the wall, and which way is out there. */
function on(s: number): { x: number; z: number; nx: number; nz: number } {
  let i = 0;
  while (i < N - 1 && s > FROM[i + 1]) i++;
  const t = (s - FROM[i]) / LEN[i];
  const x = LINE[i][0] + (LINE[i + 1][0] - LINE[i][0]) * t;
  const z = LINE[i][1] + (LINE[i + 1][1] - LINE[i][1]) * t;
  let [nx, nz] = OUT[i];
  const near = s - FROM[i] < SOFT && i > 0 ? [i - 1, i, FROM[i]] : FROM[i + 1] - s < SOFT && i < N - 1 ? [i, i + 1, FROM[i + 1]] : null;
  if (near) {
    const k = (s - near[2] + SOFT) / (2 * SOFT);
    nx = OUT[near[0]][0] * (1 - k) + OUT[near[1]][0] * k;
    nz = OUT[near[0]][1] * (1 - k) + OUT[near[1]][1] * k;
    const l = Math.hypot(nx, nz);
    nx /= l;
    nz /= l;
  }
  return { x, z, nx, nz };
}

const mid = (i: number): number => FROM[i] + LEN[i] / 2;
const edge = (x: number, z: number): number => LINE.findIndex((p) => p[0] === x && p[1] === z);
/** The three arches: the south corner, the middle, the north corner. */
const SOUTH = mid(edge(41.5, -441.7));
const MIDDLE = mid(edge(24.7, -495.2));
const NORTH = mid(edge(36.8, -561.6));
const ARCHES = [SOUTH, MIDDLE, NORTH];

const STREET = 4.6; // the top of the shop windows
const FOOT = 7.4; // the shell's straight lower edge
const TOP = 17.6;
const HALF = 13; // half an arch
const RIM = 6.2; // half its raised middle

/** The arch's edge `u` metres from its middle: a round head on wide shoulders. */
const head = (u: number): number => 9.8 + Math.sqrt(Math.max(0, 1 - (u / 6) ** 2)) * 4.7;
function arch(u: number): number {
  if (u >= HALF) return FOOT;
  const shoulder = u <= RIM ? 11.9 : FOOT + Math.sqrt(1 - ((u - RIM) / (HALF - RIM)) ** 2) * 4.5;
  return u < 6 ? Math.max(shoulder, head(u)) : shoulder;
}
const nearest = (s: number): number => ARCHES.reduce((a, c) => (Math.abs(c - s) < Math.abs(a - s) ? c : a));
const foot = (s: number): number => arch(Math.abs(s - nearest(s)));
/** The top edge climbs to a peak on either side of a corner's globe, and dips under it. */
function top(s: number): number {
  const c = nearest(s);
  const u = Math.abs(s - c);
  if (c === MIDDLE || u >= HALF) return TOP;
  if (u > RIM) return TOP + ((HALF - u) / (HALF - RIM)) * 2.6;
  return 19.1 + Math.max(0, (u - 2.6) / (RIM - 2.6)) * 1.1;
}

/** The ribs fall away from each arch and meet in a V between two of them, nearer the corner's. */
const VEES = [SOUTH + (MIDDLE - SOUTH) * 0.32, MIDDLE + (NORTH - MIDDLE) * 0.62];
const ribsFrom = (s: number): number => (s < VEES[0] ? SOUTH : s < VEES[1] ? MIDDLE : NORTH);

/** The cuts along the wall: each corner, each arch's curve, and no piece longer than 4 m. */
const CUTS = ((): number[] => {
  const cut = [0, END, ...VEES];
  for (let i = 1; i < N; i++) cut.push(FROM[i] - SOFT, FROM[i], FROM[i] + SOFT);
  for (const c of ARCHES)
    for (const d of [-1, 1]) {
      for (let k = 0; k <= 9; k++) cut.push(c + d * (RIM + (HALF - RIM) * Math.sin(((k / 9) * Math.PI) / 2)));
      for (let k = 0; k <= 7; k++) cut.push(c + d * 5.35 * Math.sin(((k / 7) * Math.PI) / 2));
      cut.push(c + d * 2.6);
    }
  cut.sort((a, c) => a - c);
  const out: number[] = [];
  for (const s of cut) {
    if (s < 0 || s > END) continue;
    const last = out.at(-1);
    if (last !== undefined && s - last < 0.04) continue;
    if (last !== undefined) for (let k = 1, n = Math.ceil((s - last) / 4); k < n; k++) out.push(last + ((s - last) * k) / n);
    out.push(s);
  }
  return out;
})();

/** Triangles laid out along the wall. */
class Sheet {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  /** A quad between two cuts: [s, y, out, u, v] at the lower left, lower right, upper right and upper left as seen from outside; `n` tips the light: [out, up]. */
  quad(p: ReadonlyArray<readonly [number, number, number, number, number]>, n: readonly [number, number] = [1, 0]): void {
    // seen from the street the wall runs right to left with s
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [s, y, o, u, v] = p[i];
      const w = on(s);
      this.pos.push(w.x + w.nx * o, y, w.z + w.nz * o);
      this.nor.push(w.nx * n[0], n[1], w.nz * n[0]);
      this.uv.push(u, v);
    }
  }
  geometry(y0: number): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.translate(0, y0, 0);
    return g;
  }
  mesh(b: DistrictBuilder, y0: number, m: THREE.Material, cast = false): void {
    if (!this.pos.length) return;
    const mesh = new THREE.Mesh(b.res.geometry(this.geometry(y0)), m);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    b.add(mesh);
  }
}

/** A strip between two heights, `o` metres out; `per` metres to a turn of the picture (across, up). */
function strip(sheet: Sheet, lo: (s: number) => number, hi: (s: number) => number, o: number, u: (s: number, right: number) => number, v: (y: number) => number, from = 0, to = END): void {
  for (let i = 0; i + 1 < CUTS.length; i++) {
    const [r, l] = [CUTS[i], CUTS[i + 1]]; // right and left as seen from the street
    if (l <= from + 0.01 || r >= to - 0.01) continue;
    const m = (l + r) / 2;
    const e = Math.min(0.005, (l - r) / 4); // (an arch's end stands straight up: read just inside the piece)
    const [lr, ll, hr, hl] = [lo(r + e), lo(l - e), hi(r + e), hi(l - e)];
    if (hr - lr < 0.02 && hl - ll < 0.02) continue;
    sheet.quad([[l, ll, o, u(l, m), v(ll)], [r, lr, o, u(r, m), v(lr)], [r, hr, o, u(r, m), v(hr)], [l, hl, o, u(l, m), v(hl)]]);
  }
}

/** The lines the mouldings follow: [s, y] all along. */
function follow(edgeAt: (s: number) => number): [number, number][] {
  const pts: [number, number][] = [];
  for (const s of CUTS) {
    const e = 0.02;
    const [a, c] = [edgeAt(Math.max(0, s - e)), edgeAt(Math.min(END, s + e))];
    if (Math.abs(a - c) > 0.6) pts.push(s === 0 ? [s, c] : [s, a], [s, c]);
    else pts.push([s, edgeAt(s)]);
  }
  return pts;
}

/** A moulding of one section all along a line: `section` is [across the line, out] from its lowest lip to its highest; across is up, or down with `side` -1. */
function moulding(sheet: Sheet, line: ReadonlyArray<readonly [number, number]>, section: ReadonlyArray<readonly [number, number]>, side: 1 | -1 = 1): void {
  const across = line.map((p, i): [number, number] => {
    const [a, c] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const u1 = [p[0] - a[0], p[1] - a[1]];
    const u2 = [c[0] - p[0], c[1] - p[1]];
    const l1 = Math.hypot(u1[0], u1[1]) || 1;
    const l2 = Math.hypot(u2[0], u2[1]) || 1;
    let [tx, ty] = [(u1[0] / l1) * (i ? 1 : 0) + (u2[0] / l2) * (i < line.length - 1 ? 1 : 0), (u1[1] / l1) * (i ? 1 : 0) + (u2[1] / l2) * (i < line.length - 1 ? 1 : 0)];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const cos = i && i < line.length - 1 ? Math.max(0.7, (tx * u1[0] + ty * u1[1]) / l1) : 1; // a square corner is mitred
    return [(-ty / cos) * side, (tx / cos) * side];
  });
  let run = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const d = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
    if (d < 0.01) continue;
    for (let k = 0; k + 1 < section.length; k++) {
      const [[q0, o0], [q1, o1]] = [section[k], section[k + 1]];
      const len = Math.hypot(q1 - q0, o1 - o0) || 1;
      const at = (j: number, q: number, o: number, u: number, v: number): [number, number, number, number, number] => [line[j][0] + across[j][0] * q, line[j][1] + across[j][1] * q, o, u, v];
      const face: [number, number] = [Math.max(0.05, ((q1 - q0) * side) / len), (o0 - o1) / len];
      sheet.quad([at(i + 1, q0, o0, run + d, k), at(i, q0, o0, run, k), at(i, q1, o1, run, k + 1), at(i + 1, q1, o1, run + d, k + 1)], face);
    }
    run += d;
  }
}

/** The ribs, one falling 45 degrees with every metre, and the lamps between them. */
function ribs(b: DistrictBuilder): THREE.Material {
  const S = 256;
  const M = 2; // metres to a sheet: two ribs
  const stroke = (g: Ctx, o: number, c: string, t: number): void => {
    g.strokeStyle = c;
    g.lineWidth = t;
    for (let k = -2; k < 4; k++) {
      g.beginPath();
      g.moveTo(k * 128 + o - 32, S + 32);
      g.lineTo(k * 128 + o + S + 32, -32);
      g.stroke();
    }
  };
  const day = canvasTexture(b, S, S, (g) => {
    g.fillStyle = '#b9b09e';
    g.fillRect(0, 0, S, S);
    for (const [o, c, t] of [[-8, '#9a917f', 12], [58, '#ddd5c4', 74], [66, '#ebe4d5', 52], [74, '#f6f1e6', 26], [30, '#c9c0ae', 8]] as const) stroke(g, o, c, t);
  });
  const night = canvasTexture(b, S, S, (g) => {
    g.fillStyle = '#3a0a6a';
    g.fillRect(0, 0, S, S);
    for (const [o, c, t] of [[58, '#6a18b8', 74], [66, '#8a2ce0', 48], [74, '#a848f4', 20], [-8, '#c858f8', 14]] as const) stroke(g, o, c, t);
    // the lamps in the grooves, a hand apart
    for (let k = -3; k < 4; k++)
      for (let i = 0; i < 12; i++) {
        const y = S - (i * S) / 12 - 6;
        const x = k * 128 - 8 + (S - y);
        const r = g.createRadialGradient(x, y, 0.5, x, y, 9);
        r.addColorStop(0, '#ffffff');
        r.addColorStop(0.4, '#ffb0ff');
        r.addColorStop(1, 'rgba(200,88,248,0)');
        g.fillStyle = r;
        g.fillRect(x - 9, y - 9, 18, 18);
      }
  });
  for (const t of [day, night]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / M, 1 / M);
    t.anisotropy = 8;
  }
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: day, emissive: 0xffffff, emissiveMap: night, emissiveIntensity: 0, roughness: 0.6 })));
  b.nightGlow(m, 0, 0.8);
  return m;
}

/** Tall dark panes with thin bars. */
function darkGlass(b: DistrictBuilder): THREE.Material {
  const t = canvasTexture(b, 128, 128, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 128);
    f.addColorStop(0, '#1d222c');
    f.addColorStop(1, '#0d1016');
    g.fillStyle = f;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(120,140,170,0.10)';
    g.fillRect(66, 0, 58, 128);
    g.fillStyle = '#3b4049';
    for (const x of [0, 64]) g.fillRect(x, 0, 2, 128);
    g.fillRect(0, 0, 128, 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return b.res.material(new THREE.MeshStandardMaterial({ map: t, roughness: 0.14, metalness: 0.35 }));
}

const BAY = 12;
/** The pavement's side: piers, arched windows with the lights on, and a lit frieze over them. */
function street(b: DistrictBuilder): THREE.Material {
  const [W, H] = [768, 256];
  const px = W / BAY;
  const pictures = [false, true].map((dark) =>
    canvasTexture(b, W, H, (g) => {
      const wall = dark ? '#2a1838' : '#e6dfd0';
      g.fillStyle = wall;
      g.fillRect(0, 0, W, H);
      const y = (m: number): number => H - (m / STREET) * H;
      // the frieze
      g.fillStyle = dark ? '#5a1c98' : '#3a2470';
      g.fillRect(0, y(4.5), W, y(3.85) - y(4.5));
      g.fillStyle = dark ? '#ffd890' : '#c9b06a';
      for (let i = 0; i < 24; i++) {
        g.beginPath();
        g.arc((i + 0.5) * (W / 24), y(4.18), 4.5, 0, Math.PI * 2);
        g.fill();
      }
      if (!dark) {
        g.fillStyle = '#f4eee0';
        g.fillRect(0, y(3.85), W, 6);
        g.fillRect(0, y(0.55), W, 5);
        g.fillStyle = '#8f8674';
        g.fillRect(0, y(0.45), W, H);
      }
      for (let i = 0; i < 3; i++) {
        const cx = (i + 0.5) * 4 * px;
        const w = 1.35 * px;
        const path = (r: number): void => {
          g.beginPath();
          g.moveTo(cx - w - r, y(0.55 - (r ? 0.05 : 0)));
          g.lineTo(cx - w - r, y(2.35));
          g.ellipse(cx, y(2.35), w + r, y(2.35) - y(3.55) + r, 0, Math.PI, 0);
          g.lineTo(cx + w + r, y(0.55 - (r ? 0.05 : 0)));
          g.closePath();
        };
        path(10);
        g.fillStyle = dark ? '#6a3fa0' : '#f6f1e6';
        g.fill();
        path(0);
        const f = g.createLinearGradient(0, y(3.5), 0, y(0.55));
        f.addColorStop(0, dark ? '#ffcf78' : '#8a6b3c');
        f.addColorStop(0.55, dark ? '#e08a38' : '#5c4428');
        f.addColorStop(1, dark ? '#6a3414' : '#2e2218');
        g.fillStyle = f;
        g.fill();
        g.save();
        path(0);
        g.clip();
        // what is on show: lamps, tables or bottles in a dim room
        for (let k = 0; k < 5; k++) {
          const x = cx - w + ((k + 0.5) * 2 * w) / 5;
          g.fillStyle = dark ? '#fff0c0' : '#e8d09a';
          g.beginPath();
          g.arc(x, y(2.7 + (k % 2) * 0.25), 5, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = dark ? 'rgba(40,16,6,0.75)' : 'rgba(24,16,10,0.7)';
          if (i === 1) for (let r = 0; r < 3; r++) g.fillRect(x - 11, y(1.05 + r * 0.5), 22 - ((k * 5 + r * 3) % 9), 16);
          else g.fillRect(x - 15, y(1.25), 30, H);
        }
        g.strokeStyle = dark ? '#3a1c0c' : '#2b2018';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(cx, 0);
        g.lineTo(cx, H);
        g.moveTo(cx - w, y(2.35));
        g.lineTo(cx + w, y(2.35));
        g.stroke();
        g.restore();
        // a pier between two windows, with its lantern
        const x = i * 4 * px;
        g.fillStyle = dark ? '#3a2350' : '#f1ebdd';
        g.fillRect(x - 0.42 * px, y(3.8), 0.84 * px, H);
        if (i === 0) g.fillRect(W - 0.42 * px, y(3.8), 0.42 * px, H);
        for (const lx of i === 0 ? [0, W] : [x]) {
          const r = g.createRadialGradient(lx, y(2.75), 1, lx, y(2.75), dark ? 34 : 9);
          r.addColorStop(0, '#fff4d0');
          r.addColorStop(1, dark ? 'rgba(255,190,110,0)' : 'rgba(255,240,210,0.2)');
          g.fillStyle = r;
          g.fillRect(lx - 34, y(2.75) - 34, 68, 68);
        }
      }
    }),
  );
  for (const t of pictures) {
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: pictures[0], emissive: 0xffffff, emissiveMap: pictures[1], emissiveIntensity: 0.06, roughness: 0.6 })));
  b.nightGlow(m, 0.06, 1);
  return m;
}

/** The crest's outline: waves of scrolls climbing to the middle. */
function crest(g: Ctx, w: number, h: number): void {
  g.beginPath();
  g.moveTo(0, h);
  for (const s of [0, 1]) {
    const m = (u: number) => (s ? w - u * w : u * w);
    const pts: [number, number, number, number][] = s
      ? [[0.4, 0.02, 0.36, 0.2], [0.36, 0.36, 0.28, 0.34], [0.27, 0.58, 0.17, 0.58], [0.16, 0.8, 0.06, 0.78], [0.02, 0.84, 0, 1]]
      : [[0.02, 0.84, 0.06, 0.78], [0.16, 0.8, 0.17, 0.58], [0.27, 0.58, 0.28, 0.34], [0.36, 0.36, 0.36, 0.2], [0.4, 0.02, 0.5, 0.02]];
    for (const [cx, cy, x, y] of pts) g.quadraticCurveTo(m(cx), cy * h, m(x), y * h);
  }
  g.closePath();
  g.fill();
}

/** The scrolls and the bunch of grapes that hold a corner's globe. */
function bracket(g: Ctx, w: number, h: number): void {
  g.beginPath();
  g.moveTo(w * 0.5, h);
  g.quadraticCurveTo(w * 0.36, h * 0.72, w * 0.3, h * 0.5);
  g.quadraticCurveTo(w * 0.2, h * 0.56, w * 0.1, h * 0.46);
  g.quadraticCurveTo(-w * 0.04, h * 0.2, w * 0.12, h * 0.06);
  g.quadraticCurveTo(w * 0.24, -h * 0.02, w * 0.5, h * 0.12);
  g.quadraticCurveTo(w * 0.76, -h * 0.02, w * 0.88, h * 0.06);
  g.quadraticCurveTo(w * 1.04, h * 0.2, w * 0.9, h * 0.46);
  g.quadraticCurveTo(w * 0.8, h * 0.56, w * 0.7, h * 0.5);
  g.quadraticCurveTo(w * 0.64, h * 0.72, w * 0.5, h);
  g.closePath();
  g.fill();
}

const PURPLE = '#2a1870';

/** The name as the hotel writes it now: white on purple, a star for the apostrophe. */
function name(g: Ctx, w: number, h: number, cy: number, size: number): void {
  g.font = HARRAHS_FONT.replace('#', '100');
  const [all, last] = [g.measureText('Harrahs').width / 100, g.measureText('s').width / 100];
  size = Math.min(size, (w * 0.86) / all);
  type(g, 'Harrahs', w / 2, cy, w * 0.9, size, HARRAHS_FONT, '#ffffff');
  g.fillStyle = '#c8e03a';
  g.save();
  g.translate(w / 2 + size * (all / 2 - last * 0.95), cy - size * 0.5);
  starPath(g, size * 0.24);
  g.fill();
  g.restore();
}

export function* harrahsStrip(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const shell = ribs(b);
  const cream = glowing(b, 0xefe8da, 0x9a58d8, 0.34);
  const plain = solid(b, 0xb9b1a2, 0.85);
  // the ribbed shell and its plain back over the roof
  const ribbed = new Sheet();
  strip(ribbed, foot, top, 0.9, (s, m) => -Math.abs(s - ribsFrom(m)), (y) => y);
  ribbed.mesh(b, y0, shell, true);
  const back = new Sheet();
  for (let i = 0; i + 1 < CUTS.length; i++) {
    const [r, l] = [CUTS[i], CUTS[i + 1]];
    back.quad([[r, 12.9, 0, 0, 0], [l, 12.9, 0, 0, 0], [l, top(l), 0, 0, 0], [r, top(r), 0, 0, 0]], [-1, 0]);
  }
  for (const [s, flip] of [[0, false], [END, true]] as const) {
    const four: [number, number, number, number, number][] = [[s, STREET, 0, 0, 0], [s, STREET, 0.9, 0, 0], [s, TOP, 0.9, 0, 0], [s, TOP, 0, 0, 0]];
    back.quad(flip ? four : four.reverse());
  }
  back.mesh(b, y0, plain, true);
  yield 'ribs';

  // cream mouldings along the lower edge with the purple stripe between them, and the cornice
  const low = follow(foot);
  const trim = new Sheet();
  moulding(trim, low, [[-0.2, 0.12], [-0.2, 1.15], [0.1, 1.5], [0.55, 1.5], [0.85, 1.05], [0.85, 0.9]]);
  moulding(trim, low, [[1.5, 0.9], [1.5, 1.2], [1.75, 1.35], [2, 1.2], [2, 0.9]]);
  const high = follow(top);
  moulding(trim, high, [[0.9, 0.9], [0.9, 1.15], [0.55, 1.3], [0.5, 1.6], [0, 1.75], [-0.3, 1.5], [-0.3, -0.05]], -1);
  // a ledge over the shop windows
  moulding(trim, [...CUTS.map((s): [number, number] => [s, STREET])], [[-0.12, 0.05], [-0.12, 0.42], [0.18, 0.55], [0.3, 0.3], [0.3, 0.2]]);
  trim.mesh(b, y0, cream, true);
  const stripe = new Sheet();
  moulding(stripe, low, [[0.85, 1.0], [1.5, 1.0]]);
  stripe.mesh(b, y0, glowing(b, 0x2c1a86, 0x3a30ff, 1, 0.05));
  yield 'mouldings';

  // dark glass under the shell, and the shop windows under that
  const glass = new Sheet();
  strip(glass, () => STREET, (s) => foot(s) + 0.3, 0.2, (s) => s / 3, (y) => (y - STREET) / 2.6);
  glass.mesh(b, y0, darkGlass(b));
  const shops = new Sheet();
  strip(shops, () => 0, () => STREET, 0.02, (s) => -(s - MIDDLE) / BAY, (y) => y / STREET);
  shops.mesh(b, y0, street(b));
  yield 'windows';

  /** World numbers from an arch's middle: `u` to the right as seen from the street, `y` up, `o` out; and the turn that faces out. */
  const frame = (s: number) => {
    const w = on(s);
    return {
      yaw: Math.atan2(w.nx, w.nz),
      at: (u: number, y: number, o: number): [number, number, number] => [w.x + w.nx * o + w.nz * u, y0 + y, w.z + w.nz * o - w.nx * u],
    };
  };
  const gold = new Pile();
  const carved = new Pile();
  const put = (p: Pile, f: ReturnType<typeof frame>, g: THREE.BufferGeometry, u: number, y: number, o: number): void => p.add(g, ...f.at(u, y, o), 0, f.yaw);
  const ball = (f: ReturnType<typeof frame>, u: number, y: number, r: number, o = 2.95): void => {
    put(gold, f, new THREE.SphereGeometry(r, 12, 8), u, y, o);
    put(carved, f, new THREE.TorusGeometry(r * 1.35, r * 0.3, 6, 18), u, y, o - 0.05);
  };
  const stone = glowing(b, 0xf1ece0, 0xe0a8f0, 0.2);
  const stoneEdge = solid(b, 0xcfc8b8, 0.7);
  const skins = globeSkins(b);

  // the middle: the crest and the big globe
  const m = frame(MIDDLE);
  hang(b, placed(solidShape('harrahs-crest', 23, 6.4, 1.9, crest), ...m.at(0, 20.4, 1), m.yaw), stone, stoneEdge);
  for (const s of [-1, 1]) {
    ball(m, s * 3, 19.8, 0.95);
    ball(m, s * 6.2, 19.1, 0.75);
    ball(m, s * 9, 18.1, 0.6);
    for (const [u, y] of [[8, 20.1], [8.6, 20.3], [8.3, 20.75]]) put(gold, m, new THREE.SphereGeometry(0.36, 8, 6), s * u, y, 2.95);
  }
  for (const [u, y] of [[-0.45, 22.2], [0.45, 22.2], [0, 21.4], [0, 23], [-0.8, 22.9], [0.8, 22.9]]) put(gold, m, new THREE.SphereGeometry(0.42, 8, 6), u, y, 3);
  harrahsGlobe(b, skins, carved, gold, m.at(0, 27.5, 1), m.yaw, 3.2);
  yield 'crest';

  // the corners: a bracket of scrolls, a globe in the dip, and a framed board on the glass
  for (const [s, key] of [[SOUTH, 'south'], [NORTH, 'north']] as const) {
    const f = frame(s);
    hang(b, placed(solidShape('harrahs-bracket', 6.4, 5, 0.9, bracket), ...f.at(0, 17.2, 1.35), f.yaw), stone, stoneEdge);
    ball(f, -2.35, 18.5, 0.42, 2.35);
    ball(f, 2.35, 18.5, 0.42, 2.35);
    for (const [u, y] of [[-0.5, 18.4], [0.5, 18.4], [0, 18.5], [-0.28, 17.7], [0.28, 17.7], [0, 17], [0, 15.9]]) put(gold, f, new THREE.SphereGeometry(0.34, 8, 6), u, y, 2.35);
    harrahsGlobe(b, skins, carved, gold, f.at(0, 22, 0.9), f.yaw, 2.65);
    // the board: an arched frame with a boss at each corner and one on top
    const [w, h] = [4.2, 5.4];
    const face = canvasTexture(b, 336, 432, (g) => {
      const [W, H] = [336, 432];
      const f2 = g.createLinearGradient(0, 0, 0, H);
      f2.addColorStop(0, key === 'south' ? '#3a1a8c' : '#15120f');
      f2.addColorStop(1, key === 'south' ? '#160a3a' : '#3a2a12');
      g.fillStyle = f2;
      g.fillRect(0, 0, W, H);
      if (key === 'south') {
        name(g, W, H, H * 0.44, 92);
        type(g, 'CASINO', W / 2, H * 0.66, W * 0.7, 44, "800 #px 'Segoe UI', sans-serif", '#ffd46a');
        type(g, 'CARNAVAL COURT', W / 2, H * 0.82, W * 0.8, 30, "700 #px 'Segoe UI', sans-serif", '#ff9af0');
      } else {
        type(g, 'FULTON', W / 2, H * 0.36, W * 0.84, 84, "800 #px 'Segoe UI', sans-serif", '#f4e6c0');
        type(g, 'STREET', W / 2, H * 0.55, W * 0.84, 84, "800 #px 'Segoe UI', sans-serif", '#f4e6c0');
        type(g, 'FOOD HALL', W / 2, H * 0.74, W * 0.8, 48, "700 #px 'Segoe UI', sans-serif", '#ffb03a');
      }
    });
    const board = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: face, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0.15, roughness: 0.5 })));
    b.nightGlow(board, 0.15, 0.95);
    const outline = (r: number): THREE.Shape => {
      const q = new THREE.Shape();
      q.moveTo(-w / 2 - r, -h / 2 - r).lineTo(w / 2 + r, -h / 2 - r).lineTo(w / 2 + r, h / 2 - 1.5).absellipse(0, h / 2 - 1.5, w / 2 + r, 1.5 + r, 0, Math.PI, false).closePath();
      return q;
    };
    const pane = new THREE.ShapeGeometry(outline(0), 16);
    const p = pane.getAttribute('position');
    const uv = pane.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    pane.rotateY(f.yaw);
    pane.translate(...f.at(0, 8.6, 1));
    b.add(new THREE.Mesh(b.res.geometry(pane), board));
    const rim = outline(0.38);
    rim.holes.push(new THREE.Path(outline(0).getPoints(16).reverse()));
    const frameGeo = new THREE.ExtrudeGeometry(rim, { depth: 0.85, bevelEnabled: false, curveSegments: 16 });
    frameGeo.translate(0, 0, 0);
    put(carved, f, frameGeo, 0, 8.6, 0.25);
    for (const [u, y] of [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2 - 1.3], [w / 2, h / 2 - 1.3], [0, h / 2 + 0.2]]) put(carved, f, new THREE.SphereGeometry(0.44, 12, 8), u, 8.6 + y, 1.05);
  }
  // the awning over the wide casino door (inside-harrahs opens the wall at z -489 to -479, up to 4.4 m)
  const bulbs = new Pile();
  const door = on(CUTS.reduce((a, s) => (Math.abs(on(s).z + 484) < Math.abs(on(a).z + 484) ? s : a)));
  const dy = Math.atan2(door.nx, door.nz);
  const lip = new THREE.Shape();
  lip.moveTo(-6, 0).lineTo(6, 0).lineTo(6, 0.5).quadraticCurveTo(0, 2.1, -6, 0.5).closePath();
  const awning = new THREE.ExtrudeGeometry(lip, { depth: 1.9, bevelEnabled: false, curveSegments: 14 });
  const dx = door.x + (-484 - door.z) * -0.08;
  carved.add(awning, dx, y0 + 4.72, -484, 0, dy);
  for (let i = -11; i <= 11; i++) bulbs.add(new THREE.SphereGeometry(0.09, 6, 4), dx + door.nx * 1.95 + door.nz * i * 0.53, y0 + 4.86, -484 + door.nz * 1.95 - door.nx * i * 0.53);
  hang(b, placed(solidWords('CASINO', "900 #px 'Segoe UI', sans-serif", 5.4, 0.95, 0.22), dx + door.nx * 1.5, y0 + 6.55, -484 + door.nz * 1.5, dy), skins.silver, skins.steel);
  carved.mesh(b, stone, true);
  gold.mesh(b, glowing(b, 0xd6a23a, 0xffa030, 0.85, 0.04), true);
  bulbs.mesh(b, glowing(b, 0xfff0cc, 0xffdc8a, 0.95, 0.2));
  yield 'corners';

  // the screen under the middle arch
  const [WIDE, LOW] = [25, STREET + 0.35];
  const TALL = 14.6 - LOW;
  const stage = led(b, {
    w: WIDE, h: TALL, px: 26, hold: 8,
    pages: [
      { move: 'sparkle', change: 'fade', paint: (g, w, h) => {
        const f = g.createLinearGradient(0, 0, 0, h);
        f.addColorStop(0, '#3a24a0');
        f.addColorStop(1, PURPLE);
        g.fillStyle = f;
        g.fillRect(0, 0, w, h);
        name(g, w, h, h * 0.6, h * 0.46);
      } },
      show({ bg: ['#0d1a5c', '#1a0a3a'], art: 'singer', ink: '#8ad0ff', head: ['DONNY'], sub: 'OSMOND, LIVE ON STAGE', font: "300 #px 'Century Gothic', 'Segoe UI Light', 'Segoe UI', sans-serif", move: 'rays', change: 'rise' }),
      show({ bg: ['#7a0f14', '#1c0406'], art: 'cards', ink: '#ffffff', head: ['CASINO'], sub: 'OPEN ALL NIGHT', move: 'flow', change: 'blinds' }),
    ],
  });
  const screen = new Sheet();
  strip(screen, () => LOW, (s) => foot(s) - 0.1, 0.45, (s) => 0.5 - (s - MIDDLE) / WIDE, (y) => (y - LOW) / TALL, MIDDLE - HALF + 0.6, MIDDLE + HALF - 0.6);
  stage.on(screen.geometry(y0));
  yield 'screen';

  // the tall sign on the walk by Carnaval Court's drive: purple, the name down both faces, a white frame
  const [px, pz, tall] = [25.2, -446.4, 21];
  const turn = 0.22;
  const post = new Pile();
  post.add(new THREE.BoxGeometry(5.2, tall, 1.5), px, y0 + tall / 2, pz, 0, turn);
  post.mesh(b, solid(b, 0xe9e4d8, 0.6), true);
  const sheet = canvasTexture(b, 256, 1024, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 1024);
    f.addColorStop(0, '#7a3cf0');
    f.addColorStop(0.5, '#4a1cb8');
    f.addColorStop(1, '#c03ae0');
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 1024);
    name(g, 256, 1024, 250, 74);
    type(g, 'CASINO', 128, 420, 200, 44, "800 #px 'Segoe UI', sans-serif", '#ffffff');
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.fillRect(40, 480, 176, 3);
    ['CARNAVAL COURT', 'PIANO BAR', 'FULTON STREET', 'RUTH’S CHRIS', 'OYSTER BAR'].forEach((t, i) => type(g, t, 128, 560 + i * 74, 212, 32, "700 #px 'Segoe UI', sans-serif", i % 2 ? '#ffe27a' : '#ffffff'));
  });
  const lit = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: sheet, emissive: 0xffffff, emissiveMap: sheet, emissiveIntensity: 0.2, roughness: 0.5 })));
  b.nightGlow(lit, 0.2, 0.9);
  for (const s of [0, Math.PI]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 18.6), lit);
    mesh.position.set(px + Math.sin(turn + s) * 0.77, y0 + 11.2, pz + Math.cos(turn + s) * 0.77);
    mesh.rotation.y = turn + s;
    b.add(mesh);
  }
  b.collider(px - 2.6, px + 2.6, pz - 1.2, pz + 1.2, y0, y0 + tall);
  yield 'sign';
}
