import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { Kit, buildSlots, glowMat, slotBankSpots, vcMat, type SlotPlacement } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { canvasTex, lazyInterior, mapLit } from './themedKit';
import { looksUsable } from './usable';
import { ceilRect, floorRect, gateOf, pottedPalm, vcDouble, wrapDraw } from './walkinKit';
import './walkinCatalogsNew';

/*
 * The tall end of the Fontainebleau, south of the old casino floor (insideFontainebleau.district.ts, true-size map only): the round bar under its chandelier of
 * gold and crystal rods, white fluted columns with gold seams, a white ceiling in steps with light behind each, a carpet of white waves on midnight blue; and the
 * south lobby with its white floor and black ovals, a gold figure as tall as a house, the white grid wall and the long bright flight up to the gallery.
 * From pictures of the present place (2026). The gold figure is our own shape. The casino's numbers.
 */

/** The room. */
export const BB = { x0: 8, x1: 66, z0: -737.3, z1: -704, h: 16 } as const;
/** Its two ways in: from the street (west) and from the casino's hall (north). */
export const BB_WEST = { z0: -726, z1: -719 } as const;
export const BB_NORTH = { x0: 21.4, x1: 29.9 } as const;
const DOOR_H = 6;
const BAR = { x: 25, z: -719.5, r: 10.2 } as const;
/** The chandelier: round clouds of rods, [x, z, radius, rods]. */
const CLOUDS: ReadonlyArray<readonly [number, number, number, number]> = [[25, -719.5, 5, 190], [17.6, -722.5, 2.7, 62], [32.4, -722, 2.9, 70], [27, -712, 2.3, 48]];
const FIGURE = { x: 54, z: -716.5, r: 3.1, h: 1.25 } as const;
/** The gallery along the north wall and the flight up to it. */
const GAL = { x0: 34, x1: 49.4, z1: -732.6, y: 5.2 } as const;
const STAIR = { x0: 61.6, x1: 49.4, z0: -736.9, z1: -734.7, n: 20 } as const;

const NAVY = 0x16264a;
const GILT = 0xd2a64e;
const WHITE = 0xf3f1ec;

const waves = () =>
  carpet('fb-waves', '#16264a', (ctx, S) => {
    // white waves on midnight blue: the same line twelve times, seamless both ways
    ctx.lineWidth = 3;
    for (let j = 0; j < 12; j++) {
      ctx.strokeStyle = j % 3 === 1 ? '#5f7cb4' : '#d9e0ee';
      ctx.beginPath();
      for (let x = -4; x <= S + 4; x += 4) {
        const y = ((j + 0.5) * S) / 12 + Math.sin((x / S) * Math.PI * 4 + j * 1.3) * 14 + Math.sin((x / S) * Math.PI * 2 + j * 2.1) * 9;
        if (x < 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });

let ovalTex: THREE.CanvasTexture | null = null;
/** White terrazzo with ovals let into it, half black and half grey, every one turned another way. Eight metres to a picture. */
const ovals = (): THREE.Material =>
  mapLit((ovalTex ??= canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#efece5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(150,144,132,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.strokeRect(-2, (i * h) / 4, w + 4, h / 4);
      ctx.strokeRect((i * w) / 4, -2, w / 4, h + 4);
    }
    for (const [x, y, a, r] of [[130, 160, 0.4, 44], [470, 90, 1.5, 34], [800, 230, 2.4, 50], [300, 420, 2.9, 36], [650, 520, 0.9, 46], [940, 640, 1.9, 32], [140, 760, 2.2, 48], [440, 860, 0.2, 38], [760, 900, 1.2, 44]]) {
      wrapDraw(w, h, x, y, r + 5, (px, py) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a);
        for (const s of [0, 1]) {
          ctx.fillStyle = s ? '#8f8e92' : '#26262c';
          ctx.beginPath();
          ctx.ellipse(0, 0, r, r * 0.52, 0, s * Math.PI, (s + 1) * Math.PI);
          ctx.fill();
        }
        // a brass strip round each, so it lies in the stone and is no hole in it
        ctx.strokeStyle = '#c9a154';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }
  }, true)), 0.22);

let panelTex: THREE.CanvasTexture | null = null;
/** The walls: tall white panels drawn in at the waist like an hourglass, gold wire down their edges. Four metres wide, eight high. */
const panels = (): THREE.Material =>
  mapLit((panelTex ??= canvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#efece6';
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * s;
      const g = ctx.createLinearGradient(x, 0, x + s, 0);
      g.addColorStop(0, '#d9d4ca');
      g.addColorStop(0.5, '#faf8f4');
      g.addColorStop(1, '#dcd7cd');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + s * 0.32, h / 2);
      ctx.lineTo(x, h);
      ctx.lineTo(x + s, h);
      ctx.lineTo(x + s * 0.68, h / 2);
      ctx.lineTo(x + s, 0);
      ctx.fill();
      ctx.strokeStyle = '#b99a5a';
      ctx.lineWidth = 2;
      for (const [a, b] of [[0, 0.32], [1, 0.68]]) {
        ctx.beginPath();
        ctx.moveTo(x + s * a, 0);
        ctx.lineTo(x + s * b, h / 2);
        ctx.lineTo(x + s * a, h);
        ctx.stroke();
      }
    }
  }, true)), 0.8);

let facetTex: THREE.CanvasTexture | null = null;
/** The ceiling past the white steps: small pyramids in blue and bronze. */
const facets = (): THREE.Material =>
  mapLit((facetTex ??= canvasTex(256, 256, (ctx, w) => {
    const n = 4;
    const s = w / n;
    const tones = ['#2c3a66', '#1c2748', '#6e5a3c', '#3c4a78'];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const [x, y] = [i * s, j * s];
      const c = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
      for (let q = 0; q < 4; q++) {
        ctx.fillStyle = tones[(q + i * 3 + j) % 4];
        ctx.beginPath();
        ctx.moveTo(c[q][0], c[q][1]);
        ctx.lineTo(c[(q + 1) % 4][0], c[(q + 1) % 4][1]);
        ctx.lineTo(x + s * (0.5 + (((i + j) % 3) - 1) * 0.14), y + s * 0.5);
        ctx.fill();
      }
    }
  }, true)), 0.75);

/** The gold figure: two broad ribbons of beaten metal that lean on each other and turn, and the grey stones they stand on. */
function figure(k: Kit): void {
  const gold = vcMat(0.34, 0.55);
  const ribbon = (pts: ReadonlyArray<readonly [number, number, number]>, turn: readonly [number, number], wide: (t: number) => number, thick: number): void => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const [n, m] = [34, 12];
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = curve.getPoint(t);
      const a = turn[0] + (turn[1] - turn[0]) * t;
      const w = wide(t) * Math.min(1, 6 * t + 0.25, 7 * (1 - t) + 0.12);
      for (let j = 0; j <= m; j++) {
        const q = (j / m) * Math.PI * 2;
        // a flat oval, dented: beaten by hand, not turned on a lathe
        const dent = 1 + 0.13 * Math.sin(q * 3 + t * 17) + 0.09 * Math.sin(q * 5 - t * 31);
        const [u, v] = [Math.cos(q) * w * dent, Math.sin(q) * thick * dent + 0.25 * w * Math.cos(q) ** 2];
        pos.push(p.x + Math.cos(a) * u - Math.sin(a) * v, p.y + Math.sin(q * 2 + t * 9) * 0.12, p.z + Math.sin(a) * u + Math.cos(a) * v);
        if (i < n && j < m) {
          const o = i * (m + 1) + j;
          idx.push(o, o + m + 1, o + 1, o + 1, o + m + 1, o + m + 2);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    k.add(g, gold, 0xe8b23c);
  };
  k.at(FIGURE.x, FIGURE.h, FIGURE.z, 0.5, () => {
    ribbon([[-1.5, 0.2, 0.9], [-1, 2.2, 0.7], [0.2, 4.6, 0.1], [0.1, 7.2, -0.2], [-0.5, 9.8, 0.1], [0.3, 12.2, 0.2], [1.6, 12.9, -0.1]], [0.2, 3.4], (t) => 0.95 + 0.55 * Math.sin(t * 9 + 0.6) ** 2, 0.34);
    ribbon([[0.7, 1.2, -0.3], [0.5, 3.4, -0.4], [-0.3, 5.6, 0.2], [0.5, 7.6, 0.5], [1.7, 8.3, 0.3], [2.4, 7.1, 0.1]], [2, -0.9], (t) => 0.8 + 0.5 * Math.sin(t * 7 + 2) ** 2, 0.3);
    for (const [x, y, z, r, s] of [[0.7, 0.75, -0.4, 0.95, 1.1], [-0.9, 5.1, -0.8, 0.85, 1.5], [-0.3, 0.4, 0.5, 0.55, 0.9]]) {
      const g = new THREE.SphereGeometry(r, 18, 12);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const f = 1 + 0.13 * Math.sin(p.getX(i) * 4.1 + p.getY(i) * 3.3) * Math.cos(p.getZ(i) * 3.7) + 0.06 * Math.sin(p.getY(i) * 8.7 - p.getZ(i) * 6.1);
        p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * s, p.getZ(i) * f);
      }
      g.computeVertexNormals();
      k.add(g, vcMat(0.4, 0.5), 0xb9b6b2, x, y, z);
    }
  });
}

const LOOK: BarLook = { top: 0xe9dfca, front: 0x8a7a66, trim: GILT, stool: 0x3a2a24, glow: 0xffd690, bartender: [0xf4f4f0, 0x16264a] };

export function buildBleauBar(b: WorldBuilder): void {
  const f = new Fitout(b, 'Fontainebleau', [1024, 512]);
  const { x0, x1, z0, z1, h } = BB;
  const T = 0.4;
  // ---- the walls, solid, with the two ways through them left open
  const wall = (ax: number, bx: number, az: number, bz: number): void => void b.collider(ax, bx, az, bz, 0, h, true);
  wall(x0, x0 + T, z0, BB_WEST.z0);
  wall(x0, x0 + T, BB_WEST.z1, z1);
  wall(x0, BB_NORTH.x0, z0, z0 + T);
  wall(BB_NORTH.x1, x1, z0, z0 + T);
  wall(x0, x1, z1 - T, z1);
  wall(x1 - T, x1, z0, z1);
  f.draw((k) => {
    const face = (len: number, y0: number, y1: number, x: number, z: number, ry: number): void => {
      const g = new THREE.PlaneGeometry(len, y1 - y0);
      const uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * len) / 4, (y0 + uv.getY(i) * (y1 - y0)) / 8);
      k.add(g, panels(), 0xffffff, x, (y0 + y1) / 2, z, ry);
    };
    const E = Math.PI / 2;
    const west = (a: number, c: number, y0: number): void => face(c - a, y0, h, x0 + T, (a + c) / 2, E);
    west(z0, BB_WEST.z0, 0);
    west(BB_WEST.z0, BB_WEST.z1, DOOR_H);
    west(BB_WEST.z1, z1, 0);
    const north = (a: number, c: number, y0: number): void => face(c - a, y0, h, (a + c) / 2, z0 + T, 0);
    north(x0, BB_NORTH.x0, 0);
    north(BB_NORTH.x0, BB_NORTH.x1, DOOR_H);
    north(BB_NORTH.x1, x1, 0);
    face(x1 - x0, 0, h, (x0 + x1) / 2, z1 - T, Math.PI);
    face(z1 - z0, 0, h, x1 - T, (z0 + z1) / 2, -E);
    // the jambs and lintels of the two openings
    const trim = vcMat(0.4, 0.5);
    for (const z of [BB_WEST.z0, BB_WEST.z1]) k.box(trim, GILT, x0 + T / 2, DOOR_H / 2, z, T + 0.1, DOOR_H, 0.14);
    k.box(trim, GILT, x0 + T / 2, DOOR_H, (BB_WEST.z0 + BB_WEST.z1) / 2, T + 0.1, 0.16, BB_WEST.z1 - BB_WEST.z0);
    for (const x of [BB_NORTH.x0, BB_NORTH.x1]) k.box(trim, GILT, x, DOOR_H / 2, z0 + T / 2, 0.14, DOOR_H, T + 0.1);
    k.box(trim, GILT, (BB_NORTH.x0 + BB_NORTH.x1) / 2, DOOR_H, z0 + T / 2, BB_NORTH.x1 - BB_NORTH.x0, 0.16, T + 0.1);
    // a line of light along the foot of the walls, and a bronze rail over it
    for (const [ax, c] of [[x0, BB_NORTH.x0], [BB_NORTH.x1, x1]]) k.box(glowMat(), 0xffe2ae, (ax + c) / 2, 0.14, z0 + T + 0.04, c - ax - 0.6, 0.05, 0.04);
    k.box(glowMat(), 0xffe2ae, (x0 + x1) / 2, 0.14, z1 - T - 0.04, x1 - x0 - 0.8, 0.05, 0.04);
    // floors: stone everywhere, the carpet a disc under the bar and its chairs, a gold ring between
    floorRect(k, ovals(), x0, x1, z0, z1, 0.026, 8);
    const disc = new THREE.CircleGeometry(BAR.r, 48);
    disc.rotateX(-Math.PI / 2);
    const p = disc.getAttribute('position');
    const uv = disc.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4);
    k.add(disc, waves(), 0xffffff, BAR.x, 0.034, BAR.z);
    const ring = new THREE.RingGeometry(BAR.r - 0.02, BAR.r + 0.16, 48);
    ring.rotateX(-Math.PI / 2);
    k.add(ring, vcMat(0.35, 0.6), GILT, BAR.x, 0.037, BAR.z);
    // ---- the ceiling: pyramids, and under them the white steps round every cloud of rods, light behind each
    ceilRect(k, facets(), x0, x1, z0, z1, h, 3);
    for (const [cx, cz, r] of CLOUDS) for (let i = 0; i < 4; i++) {
      const out = r + 0.35 + i * 0.75;
      const y = h - 0.95 + i * 0.22;
      const step = new THREE.LatheGeometry([new THREE.Vector2(i ? out - 0.78 : r + 0.1, y), new THREE.Vector2(out, y), new THREE.Vector2(out + 0.06, y + 0.12)], 36);
      k.add(step, vcDouble(0.7), WHITE, cx, 0, cz);
      const glow = new THREE.LatheGeometry([new THREE.Vector2(out + 0.02, y + 0.13), new THREE.Vector2(out + 0.3, y + 0.2)], 36);
      k.add(glow, glowMat(), 0xffe9c4, cx, 0, cz);
    }
  });

  // ---- the chandelier: gold rods over crystal ones, longest in the middle of each cloud
  f.draw((k) => {
    for (const [cx, cz, r, n] of CLOUDS) {
      k.cyl(glowMat(), 0xffc860, cx, h - 0.98, cz, r + 0.1, r + 0.1, 0.05, 36);
      for (let i = 0; i < n; i++) {
        const q = Math.sqrt((i + 0.5) / n);
        const a = i * 2.39996;
        const [x, z] = [cx + Math.cos(a) * r * q, cz + Math.sin(a) * r * q];
        const long = (1 - q * q) * r * 1.15 + 1.6 + ((i * 7) % 5) * 0.26;
        const start = h - 1.05 - ((i * 13) % 7) * 0.18;
        const gold = long * 0.52;
        k.box(glowMat(), [0xe0a43c, 0xc98a2c, 0xf0be5e][i % 3], x, start - gold / 2, z, 0.075, gold, 0.075, a);
        k.box(glowMat(), [0xf6ead4, 0xe4e6ea, 0xfff6e2][(i + 1) % 3], x, start - gold - long * 0.24, z, 0.065, long * 0.48, 0.065, a);
      }
    }
  });

  // ---- columns: fluted white, a gold seam in every third groove
  const COLS: ReadonlyArray<readonly [number, number]> = [[13.4, -731.6], [36.6, -731.2], [13.2, -708.4], [36.8, -708.4], [45.4, -725.2], [62.4, -708]];
  for (const [x, z] of COLS) b.collider(x - 0.85, x + 0.85, z - 0.85, z + 0.85, 0, h, true);
  f.draw((k) => {
    for (const [x, z] of COLS) {
      k.cyl(vcMat(0.55), WHITE, x, h / 2, z, 0.86, 0.86, h, 24);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        k.box(vcMat(0.35, 0.5), i % 3 ? 0xdad5ca : GILT, x + Math.sin(a) * 0.87, h / 2, z + Math.cos(a) * 0.87, 0.1, h, 0.05, a);
      }
      k.cyl(vcMat(0.4, 0.4), GILT, x, 0.12, z, 0.96, 1, 0.24, 24);
      k.cyl(vcMat(0.7), WHITE, x, h - 0.5, z, 1.7, 1, 0.6, 24);
      k.cyl(glowMat(), 0xffe9c4, x, h - 0.16, z, 1.75, 1.75, 0.05, 24);
    }
  });

  // ---- the bar, and pairs of chairs round it
  f.bar(BAR.x, BAR.z, 7, 0, LOOK, 'fb-bleau-bar', 'Bleau Bar (Fontainebleau Lobby)', 'a round bar under a cloud of gold rods', 77);
  const name = f.sheet.text(512, 96, 'BLEAU BAR', '#f6e2b0', '#16264a', 'Georgia, "Times New Roman", serif');
  f.draw((k, _p, sheet) => {
    // a square crown over the bottles, its name on the two long sides
    k.box(vcMat(0.4, 0.4), 0x6a5a44, BAR.x, 3.5, BAR.z, 3.4, 0.7, 3.4);
    for (const [dx, dz, ry] of [[0, 1.71, 0], [0, -1.71, Math.PI], [1.71, 0, Math.PI / 2], [-1.71, 0, -Math.PI / 2]]) sheet.quad(k, name, BAR.x + dx, 3.5, BAR.z + dz, 2.9, 0.544, ry);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(vcMat(0.4, 0.5), GILT, BAR.x + s * 1.6, 2.2, BAR.z + t * 1.6, 0.08, 2.1, 0.08);
  });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.55;
    // (the way from the casino's hall to the bar stays open)
    if (Math.sin(a) < -0.8) continue;
    const [tx, tz] = [BAR.x + Math.cos(a) * 8.3, BAR.z + Math.sin(a) * 8.3];
    f.lowTable(tx, tz, 0xf0ece2, 0x8a6a34);
    for (const s of [-1, 1]) {
      const c = a + s * 0.15;
      const [x, z] = [BAR.x + Math.cos(c) * 8.3, BAR.z + Math.sin(c) * 8.3];
      f.chair(x, z, Math.atan2(tx - x, tz - z), i % 2 ? 0xa8623a : 0x24345c, 0xc9a24a, (i * 2 + (s > 0 ? 1 : 0)) % 5 === 1);
    }
  }

  // ---- a row of slots against the south wall, their backs to it
  const slots: SlotPlacement[] = [];
  for (let i = 0; i < 9; i++) slots.push({ x: 16.6 + i * 1.02 + (i > 4 ? 3.2 : 0), z: z1 - 1.05, rot: Math.PI, theme: [3, 0, 7, 2, 6][i % 5], style: i === 4 || i === 5 ? 'wheel' : 'video', accent: 0x7ab8ff, played: i % 4 === 1 });
  slotBankSpots(b.gamblingSpots, 'Fontainebleau', 'Fontainebleau Slots', 'fontainebleau-lobby', slots);
  for (const [a, c] of [[slots[0], slots[4]], [slots[5], slots[8]]]) b.collider(a.x - 0.5, c.x + 0.5, z1 - 1.6, z1 - T, 0, 2, true);

  // ---- the south lobby: the gold figure on its white drum
  {
    const { x, z, r, h: up } = FIGURE;
    for (const [w, d] of [[r, r * 0.42], [r * 0.42, r], [r * 0.76, r * 0.76]]) b.collider(x - w, x + w, z - d, z + d, 0, up, true);
    f.draw((k) => {
      k.cyl(vcMat(0.35), 0xf6f4ef, x, 0.35, z, r, r + 0.12, 0.7, 44);
      k.cyl(vcMat(0.35), 0xf6f4ef, x, 0.95, z, r - 0.5, r - 0.42, 0.6, 44);
      k.cyl(glowMat(), 0xfff0cc, x, 0.05, z, r + 0.17, r + 0.17, 0.04, 44);
      figure(k);
    });
  }
  // the white grid wall at the east end: deep squares, a lit room behind each
  f.draw((k) => {
    const [az, cz, n, m] = [-731, -706, 7, 4];
    const w = (cz - az) / n;
    const t = (h - 1.6) / m;
    const X = x1 - T - 0.02;
    for (let j = 0; j <= m; j++) k.box(vcMat(0.6), WHITE, X - 0.35, 1.3 + j * t, (az + cz) / 2, 0.7, 0.62, cz - az + 0.6);
    for (let i = 0; i <= n; i++) k.box(vcMat(0.6), WHITE, X - 0.33, 1 + (h - 1) / 2, az + i * w, 0.66, h - 1.2, 0.62);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) k.box(glowMat(), (i * 3 + j * 5) % 4 ? 0xf2dcb4 : 0xb8c4d4, X - 0.02, 1.3 + (j + 0.5) * t, az + (i + 0.5) * w, 0.03, t - 0.7, w - 0.7);
    // under it, a long bench of the same white
    k.box(vcMat(0.5), 0xe9e4d8, X - 0.75, 0.42, (az + cz) / 2, 0.8, 0.1, cz - az - 2);
    k.box(vcMat(0.5), 0xd8d2c4, X - 0.75, 0.19, (az + cz) / 2, 0.6, 0.38, cz - az - 2.4);
  });
  b.collider(x1 - T - 1.17, x1 - T, -730, -707, 0, 0.47);
  for (const z of [-726, -719, -711]) b.seat({ kind: 'bench', x: x1 - T - 0.8, y: 0, z, h: 0.47, yaw: -Math.PI / 2 });

  // ---- the gallery on the north side, and the bright flight up to it
  const { x0: gx0, x1: gx1, z1: gz, y: gy } = GAL;
  b.collider(gx0, gx1, z0, gz, gy - 0.35, gy);
  b.collider(gx0, gx1 + 0.05, gz - 0.12, gz, gy, gy + 1.1, true);
  b.collider(gx0, gx0 + 0.12, z0, gz, gy, gy + 1.1, true);
  b.collider(gx1 - 0.12, gx1, STAIR.z1, gz, gy, gy + 1.1, true);
  const step = (STAIR.x0 - STAIR.x1) / STAIR.n;
  const topOf = (i: number): number => (gy * (i + 1)) / STAIR.n;
  looksUsable('escalator', STAIR.x0, (STAIR.z0 + STAIR.z1) / 2, { to: [STAIR.x1, (STAIR.z0 + STAIR.z1) / 2], y: 0, toY: gy });
  for (let i = 0; i < STAIR.n; i++) {
    const c = STAIR.x0 - i * step;
    b.collider(c - step, c, STAIR.z0, STAIR.z1, 0, topOf(i));
    if (i % 2 === 0) {
      const j = Math.min(STAIR.n - 1, i + 1);
      b.collider(c - step * 2, c, STAIR.z1, STAIR.z1 + 0.1, topOf(i) - 0.2, topOf(j) + 0.95, true);
    }
  }
  for (const x of [38.4, 44]) b.collider(x - 0.2, x + 0.2, gz - 0.5, gz - 0.1, 0, gy - 0.35, true);
  for (const [x, yaw] of [[36, 0], [38.2, 0], [41.4, 0], [43.6, 0]]) {
    b.collider(x - 0.42, x + 0.42, gz - 1.9, gz - 1.06, gy, gy + 0.45, true);
    b.seat({ kind: 'chair', x, y: gy, z: gz - 1.48, h: 0.47, yaw, furniture: true, reach: 1.5 });
  }
  f.draw((k) => {
    const rail = vcMat(0.35, 0.6);
    k.box(vcMat(0.6), WHITE, (gx0 + gx1) / 2, gy - 0.175, (z0 + gz) / 2, gx1 - gx0, 0.35, gz - z0);
    floorRect(k, waves(), gx0, gx1, z0 + T, gz, gy + 0.012, 4);
    k.box(glowMat(), 0xffe2ae, (gx0 + gx1) / 2, gy - 0.3, gz + 0.02, gx1 - gx0, 0.06, 0.04);
    k.box(rail, GILT, (gx0 + gx1) / 2, gy + 1.08, gz - 0.06, gx1 - gx0, 0.06, 0.08);
    k.box(rail, GILT, gx0 + 0.06, gy + 1.08, (z0 + gz) / 2, 0.08, 0.06, gz - z0);
    k.box(rail, GILT, gx1 - 0.06, gy + 1.08, (STAIR.z1 + gz) / 2, 0.08, 0.06, gz - STAIR.z1);
    for (let x = gx0 + 0.1; x <= gx1; x += 0.28) k.box(rail, 0xb9a06a, x, gy + 0.54, gz - 0.06, 0.025, 1.04, 0.025);
    for (let z = z0 + T; z <= gz; z += 0.28) k.box(rail, 0xb9a06a, gx0 + 0.06, gy + 0.54, z, 0.025, 1.04, 0.025);
    for (let z = STAIR.z1; z <= gz; z += 0.28) k.box(rail, 0xb9a06a, gx1 - 0.06, gy + 0.54, z, 0.025, 1.04, 0.025);
    for (const x of [38.4, 44]) k.cyl(vcMat(0.4, 0.5), GILT, x, (gy - 0.35) / 2, gz - 0.3, 0.14, 0.14, gy - 0.35, 14);
    for (const x of [36, 38.2, 41.4, 43.6]) {
      k.box(vcMat(0.75), 0xa8623a, x, gy + 0.34, gz - 1.48, 0.76, 0.22, 0.72);
      k.box(vcMat(0.75), 0xa8623a, x, gy + 0.66, gz - 1.84, 0.76, 0.6, 0.14);
      for (const s of [-1, 1]) k.box(vcMat(0.75), 0xa8623a, x + s * 0.36, gy + 0.52, gz - 1.5, 0.1, 0.3, 0.68);
      k.box(vcMat(0.35, 0.6), 0xc9a24a, x, gy + 0.12, gz - 1.48, 0.5, 0.22, 0.44);
    }
    // the flight: white steps, a closed white side with a line of light along its slope
    const len = Math.hypot(STAIR.x0 - STAIR.x1, gy);
    const slope = Math.atan2(gy, STAIR.x0 - STAIR.x1);
    const [mx, my] = [(STAIR.x0 + STAIR.x1) / 2, gy / 2];
    for (let i = 0; i < STAIR.n; i++) {
      const c = STAIR.x0 - (i + 0.5) * step;
      k.box(vcMat(0.45), 0xe6e2da, c, topOf(i) / 2, (STAIR.z0 + STAIR.z1) / 2, step, topOf(i), STAIR.z1 - STAIR.z0);
      k.box(glowMat(), 0xffe2ae, c + step / 2 - 0.02, topOf(i) - 0.02, (STAIR.z0 + STAIR.z1) / 2, 0.03, 0.03, STAIR.z1 - STAIR.z0 - 0.2);
    }
    k.box(vcMat(0.5), WHITE, mx, my + 0.75, STAIR.z1 + 0.05, len, 0.95, 0.1, 0, 0, -slope);
    k.box(glowMat(), 0xfff2d8, mx, my + 0.42, STAIR.z1 + 0.115, len - 0.1, 0.09, 0.03, 0, 0, -slope);
    k.box(vcMat(0.35, 0.6), GILT, mx, my + 1.25, STAIR.z1 + 0.05, len, 0.06, 0.12, 0, 0, -slope);
  });

  // ---- green between the bar and the lobby, and a sofa under the gallery
  for (const [x, z] of [[40.6, -722.6], [41.6, -712.4], [11, -716], [11, -729]]) f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0.8, (k) => pottedPalm(k, x, z, 3.1, 0xf0ece2));
  f.sofa(40.2, -735.9, 0, 4.4, 0x24345c, 0xc9a24a, [-1.2]);
  // people looking up at the figure
  f.draw((_k, ppl) => {
    for (const [x, z, shirt] of [[49.2, -712.6, 0x2a9a5a], [50, -721.4, 0xf2f2f2], [58.8, -720.6, 0xe8a02a]]) ppl.standing.push({ x, z, rot: Math.atan2(FIGURE.x - x, FIGURE.z - z), shirt });
  });
  const way = f.sheet.text(512, 84, 'CASINO  •  LIV  •  PORTE COCHERE', '#f6e2b0', '#16264a', 'Georgia, "Times New Roman", serif');
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.4, 0.4), NAVY, (BB_NORTH.x0 + BB_NORTH.x1) / 2, DOOR_H + 0.75, z0 + T + 0.08, 5.4, 0.96, 0.12);
    sheet.quad(k, way, (BB_NORTH.x0 + BB_NORTH.x1) / 2, DOOR_H + 0.75, z0 + T + 0.15, 5.2, 0.853);
  });

  const gate = gateOf(x0, x1, z0, z1, h, [
    { side: 'west', at: (BB_WEST.z0 + BB_WEST.z1) / 2, width: BB_WEST.z1 - BB_WEST.z0 },
    { side: 'north', at: (BB_NORTH.x0 + BB_NORTH.x1) / 2, width: BB_NORTH.x1 - BB_NORTH.x0 },
  ]);
  lazyInterior(b, 'interior:fontainebleau-bleau-slots', gate, (group) => {
    buildSlots(group, slots, 0x1f4a9a);
    return [];
  });
  f.finish('fontainebleau-bleau-bar', gate);
  b.zone('Fontainebleau Lobby • South lobby', 44, x1, z0, z1);
  b.zone('Bleau Bar (Fontainebleau Lobby)', x0, 44, z0, z1);
  b.light(0xffe2b0, 26, 26, BAR.x, 8.4, BAR.z, 0.8);
  b.light(0xfff2dc, 24, 26, FIGURE.x, 9.5, FIGURE.z + 4, 0.8);
  b.light(0xffe6c0, 12, 16, 44, 7.6, -731, 0.5);
}
