// How Ya Dough'n, the sourdough pizza place in the corner of BLVD's roof: two storeys of glass, a ceiling of pale wooden slats that ends in a white wave with
// pizza faces drawn on it, the long counter with the light under its top, menus over it, black shelves full of pizza boxes, two deck ovens, stools along the
// window. After photographs of 2026. World metres; y 0 is the roof deck (src/gameplay/insides.ts HOWYA_BLVD). Where its walls stand: heroBlvdPlan.ts DOUGH.
import * as THREE from 'three';
import { DOUGH, doughFront } from '../districts/heroBlvdPlan.ts';
import { merged, paint } from '../districts/shopWindows.ts';
import { buildHuman } from '../npcs';
import type { WorldBuilder } from './builder';
import { viewer } from './builder';
import { howYaName, howYaPaper } from './howYaArt.ts';
import { usableDoor } from './interiorKit';
import { shopLit } from './stripShopRoom';
import { releaseAfterUpload } from './textureKeep';
import './frontageCatalogs';

const H = 4.18;
/** The counter runs north to south; he stands on its west side. */
const COUNTER = { x0: 54.7, x1: 55.45, z0: 986.4, z1: 992.6 } as const;
const WOOD = 0xd8bd8e;
const BLACK = 0x17181b;
const STEEL = 0xb4b8bc;
const KRAFT = 0xb98f5c;

/** Parts of the one picture: u, v from and to. */
const SHEET = { paper: [0, 0, 1, 0.5], menu: [0, 0.5, 1, 0.75], name: [0, 0.75, 0.5, 0.875], gold: [0.5, 0.75, 0.75, 0.875], box: [0.75, 0.75, 1, 0.875] } as const;
type Part = keyof typeof SHEET;

export function buildHowYaDoughn(b: WorldBuilder): void {
  const parts: THREE.BufferGeometry[] = [];
  const glows: THREE.BufferGeometry[] = [];
  const signs: THREE.BufferGeometry[] = [];
  const small: THREE.BufferGeometry[] = [];
  const panes: THREE.BufferGeometry[] = [];
  const box = (c: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solid = false, to = parts): void => {
    to.push(paint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c));
    if (solid) b.collider(x0, x1, z0, z1, y0, y1, true);
  };
  const tube = (c: number, x: number, z: number, y0: number, y1: number, r0: number, r1 = r0, sides = 14, to = parts): void => {
    to.push(paint(new THREE.CylinderGeometry(r1, r0, y1 - y0, sides).translate(x, (y0 + y1) / 2, z), c));
  };
  /** A flat picture; `yaw` 0 looks south, -90 degrees west. `times`: the paper goes on past its edge. */
  const sign = (p: Part, x: number, y: number, z: number, w: number, h: number, yaw: number, times = 1): void => {
    const g = new THREE.PlaneGeometry(w, h).rotateY(yaw).translate(x, y, z);
    onSheet(g, p, times);
    signs.push(g);
  };
  const onSheet = (g: THREE.BufferGeometry, p: Part, times = 1): void => {
    const [u0, v0, u1, v1] = SHEET[p];
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i) * times, v0 + (v1 - v0) * uv.getY(i));
  };
  /** A straight piece of the front from p to q, seen from inside: posts, a bar over the door's height, glass; `gap` is where the door stands (metres from p). */
  const front = (p: readonly number[], q: readonly number[], bays: number, gap?: readonly [number, number], film = false): void => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uz] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const yaw = Math.atan2(-uz, ux);
    const bar = (u0: number, u1: number, y0: number, y1: number, d = 0.12): void => {
      const m = (u0 + u1) / 2;
      parts.push(paint(new THREE.BoxGeometry(u1 - u0, y1 - y0, d).rotateY(yaw).translate(p[0] + ux * m, (y0 + y1) / 2, p[1] + uz * m), BLACK));
    };
    const cuts = Array.from({ length: bays + 1 }, (_, i) => (len * i) / bays);
    if (gap) for (const g of gap) cuts[cuts.reduce((best, c, i) => (Math.abs(c - g) < Math.abs(cuts[best] - g) ? i : best), 0)] = g;
    for (const u of cuts) bar(Math.max(0, u - 0.05), Math.min(len, u + 0.05), 0, H + 0.1);
    for (const y of [2.72, H]) bar(0, len, y, y + 0.1);
    for (let i = 0; i < bays; i++) {
      const [u0, u1] = [cuts[i], cuts[i + 1]];
      const door = gap && u0 === gap[0];
      if (!door) bar(u0, u1, 0, 0.12);
      const m = (u0 + u1) / 2;
      const g = new THREE.PlaneGeometry(u1 - u0, H - (door ? 2.8 : 0.12)).rotateY(yaw).translate(p[0] + ux * m, (H + (door ? 2.8 : 0.12)) / 2, p[1] + uz * m);
      if (film) {
        onSheet(g, 'paper', (u1 - u0) / 8.4);
        const v = g.getAttribute('uv');
        for (let k = 0; k < v.count; k++) v.setX(k, v.getX(k) + i * 0.2);
        signs.push(g);
      } else panes.push(g);
    }
    // solid in short steps, so that a slanting front is no saw
    for (let u = 0.1; u < len; u += 0.2) {
      if (gap && u > gap[0] - 0.05 && u < gap[1] + 0.05) continue;
      const [x, z] = [p[0] + ux * u, p[1] + uz * u];
      b.collider(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, H, true);
    }
  };

  const { a, b: turn, c, d, x1, z1 } = DOUGH;
  // ---- floor and walls
  const plan = new THREE.Shape([a, turn, c, d, [d[0], z1], [x1, z1], [x1, a[1]]].map(([x, z]) => new THREE.Vector2(x, z)));
  const flat = (y: number, col: number, up: boolean): void => {
    const g = new THREE.ShapeGeometry(plan).rotateX(Math.PI / 2); // (x, z) on the floor, looking down
    if (up) g.index!.array.reverse();
    g.computeVertexNormals();
    parts.push(paint(g.translate(0, y, 0), col));
  };
  flat(0.045, 0x3d3c3b, true);
  flat(H - 0.02, 0x3a332b, false);
  const west = (z: number): number => (z > d[1] ? d[0] : doughFront(z)) + 0.02;
  for (let z = 985; z < z1; z += 1.2) box(0x6a6865, west(z) + 0.1, x1, 0.045, 0.048, z - 0.008, z + 0.008);
  for (let x = 50.4; x < x1; x += 1.2) {
    const from = x > a[0] ? a[1] : a[1] + ((a[0] - x) * (turn[1] - a[1])) / (a[0] - turn[0]);
    box(0x6a6865, x - 0.008, x + 0.008, 0.045, 0.048, from + 0.15, z1);
  }
  box(0xe9e3d8, d[0] - 0.1, x1 + 0.14, 0, H, z1, z1 + 0.14, true);
  box(0xe9e3d8, x1, x1 + 0.14, 0, H, a[1], z1, true);
  sign('paper', (d[0] + x1) / 2, H / 2, z1 - 0.012, x1 - d[0], H, Math.PI, 1.1);
  front(a, turn, 4, [DOUGH.door - DOUGH.doorWide / 2, DOUGH.door + DOUGH.doorWide / 2]);
  front(turn, c, 1);
  front(c, d, 1);
  front([x1, a[1]], a, 4, undefined, true);
  // the door, open against the glass inside
  const n = [(turn[1] - a[1]) / 7.2, (a[0] - turn[0]) / 7.2]; // into the room
  const on = (u: number, into: number): [number, number] => [a[0] + ((turn[0] - a[0]) * u) / 7.2 + n[0] * into, a[1] + ((turn[1] - a[1]) * u) / 7.2 + n[1] * into];
  {
    const [hx, hz] = on(DOUGH.door + DOUGH.doorWide / 2, 0.1);
    const leaf = (w: number, y0: number, y1: number, from: number, col: number): void => {
      parts.push(paint(new THREE.BoxGeometry(w, y1 - y0, 0.05).translate(from + w / 2, (y0 + y1) / 2, 0).rotateY(Math.atan2(-n[1], n[0])).translate(hx, 0, hz), col));
    };
    leaf(0.1, 0.05, 2.7, 0, BLACK);
    leaf(0.1, 0.05, 2.7, 1.3, BLACK);
    leaf(1.4, 0.05, 0.25, 0, BLACK);
    leaf(1.4, 2.58, 2.7, 0, BLACK);
    leaf(0.03, 0.9, 1.7, 1.22, 0xc9a24a);
    for (let s = 0.1; s < 1.4; s += 0.2) b.collider(hx + n[0] * s - 0.06, hx + n[0] * s + 0.06, hz + n[1] * s - 0.06, hz + n[1] * s + 0.06, 0, 2.7, true);
    const [dx, dz] = on(DOUGH.door, 0);
    usableDoor(dx, dz, -n[0], -n[1], 0, 1.3, 1.6);
    parts.push(paint(new THREE.BoxGeometry(1.9, 0.012, 1.1).rotateY(Math.atan2(n[1], n[0]) + Math.PI / 2).translate(on(DOUGH.door, 1)[0], 0.052, on(DOUGH.door, 1)[1]), 0x232326)); // the mat
  }
  for (const [x, z] of [[53.35, 985], [50.1, 992.6]]) {
    tube(0xe7dcc4, x, z, 0, H, 0.22, 0.22, 18);
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, H, true);
  }

  // ---- the ceiling: slats over the guests, a white wave from which the kitchen's lower ceiling goes on
  const wave = (z: number): number => 55.1 - 0.75 * Math.sin(((z - a[1]) / (z1 - a[1])) * Math.PI * 1.35 + 0.35);
  for (let z = a[1] + 0.2; z < z1; z += 0.24) box(WOOD, west(z) + 0.05, wave(z), H - 0.17, H - 0.03, z - 0.035, z + 0.035);
  for (const [x, z] of [[53.2, 986.6], [51.9, 988.3], [53.4, 989.4], [51.2, 991.2], [53.1, 992.4]]) box(0xfff3d8, x - 0.3, x + 0.3, H - 0.185, H - 0.17, z - 0.05, z + 0.05, false, glows);
  const LOW = 3.05;
  {
    const steps = 26;
    const g = new THREE.PlaneGeometry(1, 1, steps, 1);
    const low = new THREE.PlaneGeometry(1, 1, steps, 1);
    const line = new THREE.PlaneGeometry(1, 1, steps, 1);
    for (let i = 0; i <= steps; i++) {
      const z = a[1] + ((z1 - a[1]) * i) / steps;
      for (const j of [0, 1]) {
        const k = j * (steps + 1) + i;
        g.getAttribute('position').setXYZ(k, wave(z), j ? LOW : H, z);
        g.getAttribute('uv').setXY(k, (i / steps) * 1.3, j ? 0.2 : 0.62);
        low.getAttribute('position').setXYZ(k, j ? wave(z) : x1, LOW, z);
        line.getAttribute('position').setXYZ(k, wave(z) - 0.015, j ? H - 0.24 : H - 0.19, z);
      }
    }
    for (const q of [g, low, line]) q.computeVertexNormals();
    onSheet(g, 'paper');
    signs.push(g);
    parts.push(paint(low, 0xd9d3c8));
    glows.push(paint(line, 0xffd68a));
    for (const [x, z] of [[56.3, 986.5], [56.3, 989], [56.3, 991.5], [58.4, 987.7], [58.4, 990.4]]) tube(0xfff0cf, x, z, LOW - 0.02, LOW - 0.005, 0.09, 0.09, 10, glows);
  }

  // ---- the counter: narrow boards, a white top, the light under it, two gold plates
  const k = COUNTER;
  const mid = (k.z0 + k.z1) / 2;
  box(WOOD, k.x0 + 0.06, k.x1 - 0.06, 0.12, 0.94, k.z0 + 0.06, k.z1 - 0.06);
  box(0xf3f1ec, k.x0 + 0.02, k.x1 - 0.02, 0, 0.12, k.z0 + 0.02, k.z1 - 0.02);
  box(0xf6f4ef, k.x0 - 0.05, k.x1 + 0.04, 0.96, 1.02, k.z0 - 0.05, k.z1 + 0.05);
  box(0xffb648, k.x0 + 0.03, k.x0 + 0.06, 0.9, 0.955, k.z0 + 0.1, k.z1 - 0.1, false, glows);
  for (let z = k.z0 + 0.1; z < k.z1 - 0.06; z += 0.085) {
    const s = new THREE.PlaneGeometry(0.018, 0.78).rotateY(-Math.PI / 2).translate(k.x0 + 0.055, 0.51, z);
    parts.push(paint(s, 0xa98c5f));
  }
  b.collider(k.x0, k.x1, k.z0, k.z1, 0, 1.02, true);
  sign('gold', k.x0 + 0.01, 0.62, 989.9, 0.62, 0.4, -Math.PI / 2);
  sign('gold', k.x0 + 0.01, 0.66, 990.9, 0.4, 0.27, -Math.PI / 2);
  for (const z of [988.1, 989.2, 990.3]) {
    // tills: a screen that leans to the cashier, a small one to the guest
    box(BLACK, k.x0 + 0.42, k.x0 + 0.46, 1.06, 1.3, z - 0.17, z + 0.17);
    box(BLACK, k.x0 + 0.14, k.x0 + 0.17, 1.02, 1.16, z + 0.24, z + 0.42);
    box(0x9fc4e8, k.x0 + 0.13, k.x0 + 0.14, 1.04, 1.15, z + 0.25, z + 0.41, false, glows);
  }
  box(0x222225, k.x0 - 1.2, k.x0 - 0.25, 0.045, 0.053, 987.9, 989.4);
  box(0x222225, k.x0 - 1.2, k.x0 - 0.25, 0.045, 0.053, 989.6, 991.6);

  // ---- behind it: the menus, black shelves with boxes, the steel table, two deck ovens
  sign('menu', 56.45, 2.68, mid, 5.2, 0.98, -Math.PI / 2);
  box(BLACK, 56.47, 56.52, 2.16, 3.05, mid - 2.64, mid + 2.64);
  const shelf = (x0: number, x1s: number, z0: number, z1s: number, ys: readonly number[], posts: number): void => {
    for (const y of ys) box(BLACK, x0, x1s, y - 0.035, y, z0, z1s);
    for (let i = 0; i <= posts; i++) for (const x of [x0 + 0.02, x1s - 0.02]) box(BLACK, x - 0.02, x + 0.02, ys[0] - 0.03, x < 55 ? H - 0.1 : LOW, z0 + ((z1s - z0) * i) / posts - 0.02, z0 + ((z1s - z0) * i) / posts + 0.02);
  };
  let seed = 7;
  const next = (): number => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pile = (x: number, y: number, z: number, high: number): void => {
    for (let i = 0; i < high; i++) {
      const [dx, dz] = [(next() - 0.5) * 0.04, (next() - 0.5) * 0.04];
      box(i % 2 ? KRAFT : 0xc49a66, x - 0.21 + dx, x + 0.21 + dx, y + i * 0.048, y + i * 0.048 + 0.044, z - 0.21 + dz, z + 0.21 + dz, false, small);
      const g = new THREE.PlaneGeometry(0.34, 0.036).rotateY(-Math.PI / 2).translate(x - 0.214 + dx, y + i * 0.048 + 0.022, z + dz);
      onSheet(g, 'box');
      signs.push(g);
    }
  };
  // over the counter's north end, hung from the ceiling, and in two rows under the menus
  shelf(54.85, 55.35, 986.3, 988, [2.05, 2.5], 2);
  for (const y of [2.05, 2.5]) for (const z of [986.62, 987.12, 987.65]) pile(55.1, y, z, 5 + Math.floor(next() * 3));
  shelf(57.1, 57.55, 986.4, 992.6, [1.5, 1.93], 4);
  for (const y of [1.5, 1.93]) for (let z = 986.75; z < 992.4; z += 0.52) if (next() > 0.16) pile(57.32, y, z, 3 + Math.floor(next() * 4));
  box(STEEL, 56.95, 57.7, 0.12, 0.9, 986.4, 992.6, true);
  box(0xd6d9dc, 56.9, 57.75, 0.9, 0.95, 986.35, 992.65);
  for (let z = 986.9; z < 992.5; z += 1.02) {
    box(0x8f9397, 56.935, 56.95, 0.16, 0.84, z + 0.5, z + 0.515);
    box(BLACK, 56.9, 56.95, 0.5, 0.53, z + 0.08, z + 0.4);
  }
  ([0xd23b2a, 0xe8b22f, 0xf0ece2, 0x4f9a4a, 0x2f5fb0, 0xe27a2c] as const).forEach((col, i) => {
    tube(col, 57.15, 991 + i * 0.1, 0.95, 1.12, 0.032, 0.03, 8, small);
    tube(col, 57.15, 991 + i * 0.1, 1.12, 1.18, 0.02, 0.006, 6, small);
  });
  for (const z of [988, 989.4]) {
    // dough on its boards
    box(0xcaa56e, 57, 57.45, 0.95, 0.97, z - 0.28, z + 0.28);
    tube(0xf3e6c9, 57.2, z, 0.97, 0.995, 0.19, 0.18, 14);
    tube(0xc23c22, 57.2, z, 0.995, 1, 0.15, 0.15, 14);
  }
  for (const z of [987.7, 990.5]) {
    const [w, x] = [1.15, 58.75];
    box(0x2a2b2e, x, x1, 0, 0.3, z - w, z + w);
    for (let i = 0; i < 3; i++) {
      const y = 0.3 + i * 0.5;
      box(STEEL, x - 0.02, x1, y, y + 0.47, z - w, z + w);
      box(0x1d1712, x - 0.03, x - 0.02, y + 0.1, y + 0.32, z - w + 0.12, z + w - 0.42);
      box(0xff8a2c, x - 0.034, x - 0.03, y + 0.12, y + 0.17, z - w + 0.2, z + w - 0.5, false, glows);
      box(BLACK, x - 0.09, x - 0.05, y + 0.37, y + 0.4, z - w + 0.2, z + w - 0.5);
      box(0xd43a22, x - 0.03, x - 0.02, y + 0.12, y + 0.18, z + w - 0.25, z + w - 0.12, false, glows);
      for (const dz of [0.29, 0.16]) tube(BLACK, x - 0.03, z + w - dz, y + 0.3, y + 0.34, 0.03, 0.03, 8);
    }
    b.collider(x - 0.1, x1, z - w, z + w, 0, 1.8, true);
  }
  // the kitchen's end walls: nobody strolls in behind the counter
  for (const z of [k.z0, k.z1]) {
    b.collider(k.x1, x1, z - 0.05, z + 0.05, 0, 2, true);
    for (const [x0, x2] of [[k.x1, 56.95], [57.7, x1]]) box(BLACK, x0, x2, 0.06, 0.94, z - 0.03, z + 0.03);
  }

  // ---- the drinks fridge at the far end, bottles in its light
  {
    const [x0, x2, z0, z2] = [54, 55, 984.35, 985.05];
    box(BLACK, x0, x2, 0, 0.18, z0, z2);
    box(BLACK, x0, x2, 1.95, 2.1, z0, z2);
    for (const x of [x0, x2 - 0.05]) box(BLACK, x, x + 0.05, 0.18, 1.95, z0, z2);
    box(0xeef3f6, x0 + 0.05, x2 - 0.05, 0.18, 1.95, z0, z0 + 0.03, false, glows);
    for (let i = 0; i < 4; i++) {
      const y = 0.2 + i * 0.44;
      box(0xcfd4d8, x0 + 0.05, x2 - 0.05, y - 0.02, y, z0, z2 - 0.06);
      for (let j = 0; j < 9; j++) tube([0xc22a22, 0x2f6f3a, 0xe8a02c, 0x3a2016, 0xd9e6ee][(i * 2 + Math.floor(j / 2)) % 5], x0 + 0.13 + j * 0.092, z2 - 0.18, y, y + 0.24, 0.034, 0.02, 6, small);
    }
    panes.push(new THREE.PlaneGeometry(0.9, 1.75).translate((x0 + x2) / 2, 1.06, z2 - 0.02));
    b.collider(x0, x2, z0, z2, 0, 2.1, true);
  }

  // ---- along the window: a pale board, black stools, dome lamps with gold inside, the black tubes
  const len = 7.2;
  const lie = (g: THREE.BufferGeometry, u: number, into: number): THREE.BufferGeometry => g.rotateY(Math.atan2(n[1], n[0]) + Math.PI / 2).translate(on(u, into)[0], 0, on(u, into)[1]);
  const [u0, u1] = [DOUGH.door + DOUGH.doorWide / 2 + 0.35, len - 0.15];
  parts.push(paint(lie(new THREE.BoxGeometry(u1 - u0, 0.05, 0.36).translate(0, 1.03, 0), (u0 + u1) / 2, 0.3), 0xe3cfa6));
  for (const u of [u0 + 0.05, (u0 + u1) / 2, u1 - 0.05]) parts.push(paint(lie(new THREE.BoxGeometry(0.05, 1, 0.3).translate(0, 0.5, 0), u, 0.3), BLACK));
  for (let u = u0; u < u1; u += 0.2) b.collider(on(u, 0.3)[0] - 0.12, on(u, 0.3)[0] + 0.12, on(u, 0.3)[1] - 0.12, on(u, 0.3)[1] + 0.12, 0, 1.05, true);
  for (let i = 0; i < 4; i++) {
    const [x, z] = on(u0 + 0.4 + i * ((u1 - u0 - 0.8) / 3), 0.85);
    tube(0xdcdcd8, x, z, 0.71, 0.75, 0.19, 0.19, 14);
    tube(BLACK, x, z, 0.67, 0.71, 0.2, 0.2, 14);
    for (let q = 0; q < 4; q++) tube(BLACK, x + Math.cos(q * 1.57 + 0.5) * 0.17, z + Math.sin(q * 1.57 + 0.5) * 0.17, 0, 0.69, 0.017, 0.014, 5);
    parts.push(paint(new THREE.TorusGeometry(0.17, 0.012, 4, 14).rotateX(Math.PI / 2).translate(x, 0.28, z), BLACK));
    parts.push(paint(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 12, 1, true, Math.atan2(n[0], n[1]) - 0.8, 1.6).translate(x, 0.94, z), BLACK));
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.75, yaw: Math.atan2(-n[0], -n[1]), furniture: true, serves: "How Ya Dough'n" });
    b.collider(x - 0.17, x + 0.17, z - 0.17, z + 0.17, 0, 0.75, false);
  }
  const dome = (r: number, c1: number, side: THREE.Side): void => {
    for (const u of [u0 + 0.5, (u0 + u1) / 2, u1 - 0.5]) {
      const [x, z] = on(u, 0.55);
      const g = new THREE.SphereGeometry(r, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(x, 2.3, z);
      if (side === THREE.BackSide) {
        const i = g.index!.array;
        for (let q = 0; q < i.length; q += 3) [i[q], i[q + 1]] = [i[q + 1], i[q]];
        g.computeVertexNormals();
        glows.push(paint(g, c1));
      } else {
        parts.push(paint(g, c1));
        tube(BLACK, x, z, 2.5, H, 0.008, 0.008, 4);
      }
    }
  };
  dome(0.29, 0x1b1a19, THREE.FrontSide);
  dome(0.28, 0xd99a35, THREE.BackSide);
  for (const [x, z] of [[53.3, 987.6], [52.3, 990.2], [53, 992]]) tube(BLACK, x, z, H - 0.75, H - 0.3, 0.1, 0.1, 14);

  // ---- who works there
  for (const [i, [x, z, yaw]] of ([[56.15, 989.35, -Math.PI / 2], [58.2, 990.2, Math.PI / 2]] as const).entries()) {
    const p = buildHuman(41 + i * 9, 'tourist', 'none', { shirt: 0x1a1a1c });
    p.group.position.set(x, 0.045, z);
    p.group.rotation.y = yaw;
    b.scene.add(p.group);
  }
  b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(k.x0 - 0.75, 0, 989.4), radius: 2.4, label: "How Ya Dough'n", catalog: 'howya-blvd', hint: 'sourdough pizza' });

  // ---- all of it, a mesh a material
  const group = new THREE.Group();
  group.name = "How Ya Dough'n";
  const add = (list: THREE.BufferGeometry[], m: THREE.Material): THREE.Mesh => {
    const o = new THREE.Mesh(merged(list.map((g) => (g.index ? g.toNonIndexed() : g))), m);
    o.userData.dynamic = true;
    group.add(o);
    return o;
  };
  add(parts, shopLit()).receiveShadow = true;
  add(glows, new THREE.MeshBasicMaterial({ vertexColors: true }));
  add(signs, new THREE.MeshBasicMaterial({ map: pictures(), side: THREE.DoubleSide }));
  const near = add(small, shopLit());
  const glass = add(panes, new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }));
  glass.renderOrder = 2;
  b.add(group);
  b.every(() => {
    near.visible = Math.hypot(viewer.cam.x - 54.5, viewer.cam.z - 989.5) < 22;
  });
  b.light(0xffe2b4, 10, 15, 54, 3, 989.3, 0.7);
  b.zone("How Ya Dough'n", turn[0], x1, a[1], z1);
  b.staticMarkers.push({ x: 52.4, z: 988, color: '#ff9d5a', glyph: '🍕', size: 2 });
  b.crowd.tourists.push({ pts: [[52.3, 987.4], [53.3, 991.6]], prop: 'bag' });
}

type Ctx = CanvasRenderingContext2D;
/** The three lit boards over the counter, as they read in 2026. */
function menu(g: Ctx, w: number, h: number): void {
  const text = (s: string, x: number, y: number, px: number, font: string, align: CanvasTextAlign = 'left'): void => {
    g.font = font.replace('$', String(px));
    g.textAlign = align;
    g.fillText(s, x, y);
  };
  const FAT = "900 $px 'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif";
  const SMALL = "600 $px 'Courier New', monospace";
  g.fillStyle = '#121214';
  g.fillRect(0, 0, w, h);
  const board = (x: number, bw: number, title: string, cols: readonly (readonly [string, string, string][])[]): void => {
    g.fillStyle = '#eef0fa';
    g.fillRect(x + 3, 4, bw - 6, h - 8);
    g.fillStyle = '#15151a';
    text(title, x + bw / 2, 26, 21, FAT, 'center');
    cols.forEach((list, i) => {
      const cw = bw / cols.length;
      list.forEach(([name, what, price], j) => {
        const y = 58 + j * 38;
        text(name, x + 14 + i * cw, y, 15, FAT);
        text(what, x + 14 + i * cw, y + 15, 11, SMALL);
        text(price, x + (i + 1) * cw - 12, y, 13, SMALL, 'right');
      });
    });
  };
  board(0, w * 0.26, 'HOT STUFF', [[['Wings', 'lollipop, hot honey', '14'], ['Meatballs', 'ricotta, basil', '13'], ['Caesar', 'sourdough crumbs', '14'], ['Drinks', 'cans and bottles', '4']]]);
  board(w * 0.26, w * 0.34, 'PIZZAS: NO SAUCE', [[['White', 'mozz, ricotta, garlic', '19/28'], ['Pistachio', 'mozz, pistachio, honey', '20/28'], ['Cremini', 'mushroom, thyme', '20/28']], [['The Garlic', 'a lot of it', '19/27'], ['Sausage', 'fennel, onion', '20/28']]]);
  board(w * 0.6, w * 0.4, 'PIZZAS: SAUCE', [[['OG', 'mozz, basil, sauce', '18/25'], ['NY OG', 'sauce, burnt mozz', '16/22'], ['Pep & Onion', 'mozz, sauce', '20/28']], [['Vodka', 'ricotta, vodka sauce', '20/28'], ['Hot Mozz', 'soppressata, honey', '20/28'], ['Spicy Goose', 'chili, garlic', '20/28']]]);
}

function pictures(): THREE.CanvasTexture {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const draw = (cv: HTMLCanvasElement): void => {
    const ctx = cv.getContext('2d')!;
    const at = (p: Part, fn: (g: Ctx, w: number, h: number) => void): void => {
      const [u0, v0, u1, v1] = SHEET[p];
      const [x, y, w, h] = [u0 * S, (1 - v1) * S, (u1 - u0) * S, (v1 - v0) * S];
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.translate(x, y);
      fn(ctx, w, h);
      ctx.restore();
    };
    const name = (ground: string) => (g: Ctx, w: number, h: number): void => {
      g.fillStyle = ground;
      g.fillRect(0, 0, w, h);
      howYaName(g, w, h);
    };
    at('paper', (g, w, h) => howYaPaper(g, w, h, '#f1ece2'));
    at('menu', menu);
    at('name', name('#f4f1ea'));
    at('gold', (g, w, h) => {
      g.fillStyle = '#c8a03a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#17171a';
      g.textAlign = 'center';
      g.font = "900 44px 'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif";
      g.fillText('HOW YA', w / 2, h * 0.44, w * 0.8);
      g.fillText("DOUGH'N?", w / 2, h * 0.82, w * 0.86);
    });
    at('box', (g, w, h) => {
      // the front edge of a pizza box
      g.fillStyle = '#bd9260';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#8f6a3f';
      g.fillRect(0, h - 10, w, 10);
      g.fillStyle = '#2a1d10';
      g.textAlign = 'left';
      g.font = "900 34px 'Arial Black', Arial, sans-serif";
      g.fillText("HOW YA DOUGH'N", 14, h * 0.6, w * 0.62);
    });
  };
  draw(c);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return releaseAfterUpload(t, draw, "How Ya Dough'n signs");
}
