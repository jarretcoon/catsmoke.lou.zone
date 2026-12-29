// What makes the floor of Paris Las Vegas look like the real one, from photographs: the tower's east leg landing on a stone base as tall as a room, where the
// true tower's leg stands; the rewards desk under a yellow awning round that base; trees, columns of green iron, lamps with five globes, an iron trellis over
// the tables, a carpet of red scrolls and a sky at sunset. In the old map's numbers, like the casino it stands in (insideParis.district.ts).
import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import { peopleInGroups } from '../world/interiorKit';
import { basic, mat } from '../world/props';
import '../world/realShopCatalogs';
import { Merger } from '../world/southKit';
import { EIFFEL, PROFILE } from './heroParisPlan.ts';
import { dice, picture, tree } from './peppermillKit';

type P = readonly [number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** The tower's axis in the old numbers (insides.ts moves them 0.6 m west and 192 m south). */
const AXIS = { x: EIFFEL.x + 0.6, z: EIFFEL.z - 192 };
const CEILING = 11.18;
/** The stone base: its middle, half its width from corner to corner (a corner looks at the way in), and its height. */
const BASE = { x: 76, z: 78, r: 8.4, high: 3.3 };
/** The desk's corner, before the base's own. */
const DESK = { x: 64.6, z: 78, long: 8.2 };

const TREES: readonly P[] = [[57.4, 90.8], [73.6, 90.8], [59.4, 64], [66.8, 66.2], [91.4, 90.8], [88.4, 64.2]];
const COLUMNS: readonly P[] = [[59.9, 90.6], [76.2, 90.6], [61.8, 63.6], [80.2, 66.6], [94, 90.6], [90.9, 63.8]];
const LAMPS: readonly P[] = [[54.2, 92], [62, 91.8], [69.8, 91.8], [82, 91.8], [104.6, 91.8], [57.4, 72.8], [61.8, 72.6], [89, 78]];
/** The trellis over the roulette. */
const TRELLIS = { x0: 47.6, x1: 56.4, z0: 63.2, z1: 70.8 };

/** Floor the slot machines must leave free: [minX, maxX, minZ, maxZ]. */
export const KEEP_OUT: Array<[number, number, number, number]> = [
  // the base is a square on its corner: three rectangles, the desk's people before them
  [72, 80.6, 69.4, 86.6],
  [66, 84.8, 73, 83],
  [62.4, 72, 70.6, 85.4],
  ...[...TREES, ...COLUMNS].map(([x, z]): [number, number, number, number] => [x - 1, x + 1, z - 1, z + 1]),
  ...LAMPS.map(([x, z]): [number, number, number, number] => [x - 0.5, x + 0.5, z - 0.5, z + 0.5]),
];

// ---------------------------------------------------------------- the pictures

/** Scrolls of red, orange, blue and violet, looped over one another. */
export function scrolls(): THREE.CanvasTexture {
  return picture(512, 512, (g, w, h) => {
    const R = dice(41);
    g.fillStyle = '#5a1620';
    g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    const tones = ['#a8322a', '#c8642a', '#2a3a7a', '#6a2a62', '#d8984a', '#8a1e28', '#1e2a5a', '#b04a5a'];
    const all = (draw: (x: number, y: number) => void, x: number, y: number) => {
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) draw(x + ox, y + oy);
    };
    for (let i = 0; i < 16; i++) {
      const [x, y, r, a, turn] = [R() * w, R() * h, 60 + R() * 50, R() * 6.3, R() < 0.5 ? 1 : -1];
      g.fillStyle = ['#7a2228', '#3a1a48', '#8a3a24', '#26285a'][i % 4];
      g.globalAlpha = 0.6;
      all((px, py) => { g.beginPath(); g.ellipse(px, py, r, r * 0.6, a, 0, 7); g.fill(); }, x, y);
      g.globalAlpha = 1;
      for (const [k, wide] of [[0, 9], [1, 4]] as const) {
        g.strokeStyle = tones[(i * 3 + k * 4) % tones.length];
        g.lineWidth = wide;
        all((px, py) => {
          g.beginPath();
          for (let t = 0; t <= 40; t++) {
            const s = t / 40;
            const rr = (r + k * 9) * (1 - s * 0.78);
            const q = a + turn * s * 8;
            g.lineTo(px + Math.cos(q) * rr, py + Math.sin(q) * rr * 0.8);
          }
          g.stroke();
        }, x, y);
      }
    }
  });
}

let evening: THREE.CanvasTexture | null = null;
/** The painted sky: blue, with banks of cloud in cream and peach. */
export function sky(): THREE.CanvasTexture {
  return (evening ??= picture(1024, 1024, (g, w, h) => {
    const R = dice(97);
    g.fillStyle = '#4a86b4';
    g.fillRect(0, 0, w, h);
    const puff = (x: number, y: number, rx: number, ry: number, a: number, tone: string, alpha: number) => {
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        if (x + ox < -rx || x + ox > w + rx || y + oy < -rx || y + oy > h + rx) continue;
        g.save();
        g.translate(x + ox, y + oy);
        g.rotate(a);
        g.scale(rx, ry);
        const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        f.addColorStop(0, tone);
        f.addColorStop(1, tone + '00');
        g.globalAlpha = alpha;
        g.fillStyle = f;
        g.fillRect(-1, -1, 2, 2);
        g.restore();
      }
    };
    const wash = (n: number, tones: readonly string[], long: number, tall: number, alpha: number) => {
      for (let i = 0; i < n; i++) {
        const [x, y, a] = [R() * w, R() * h, (R() - 0.5) * 0.34];
        const [rx, ry] = [long * (0.5 + R()), tall * (0.5 + R())];
        puff(x, y, rx, ry, a, tones[i % tones.length], alpha);
      }
    };
    wash(30, ['#2b5c8c', '#356e9e', '#5a96c0', '#24507e'], 300, 190, 0.6);
    // banks of cloud, each a drift of soft puffs: grey blue beneath, cream and peach where the light catches them
    for (let k = 0; k < 15; k++) {
      const [x, y, lean, long] = [R() * w, R() * h, (R() - 0.5) * 0.5, 90 + R() * 150];
      for (const [tone, n, down, size, alpha] of [['#8fa6ba', 16, 12, 46, 0.4], ['#e6dacb', 22, 0, 36, 0.46], ['#fbe6cc', 16, -10, 22, 0.55], ['#f0c6a0', 7, 4, 26, 0.35]] as const)
        for (let i = 0; i < n; i++) {
          const u = (R() + R() - 1) * long;
          puff(x + u, y + u * lean + down + (R() - 0.5) * 34, size * (0.5 + R()) * 1.7, size * (0.5 + R()) * 0.75, lean, tone, alpha);
        }
    }
  }));
}

const leaves = (): THREE.Material => {
  const map = picture(256, 256, (g, w, h) => {
    const R = dice(23);
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const [a, r] = [R() * 6.283, Math.sqrt(R()) * w * 0.46];
      g.fillStyle = ['#2f5a2a', '#47803a', '#5f9a44', '#254a24', '#7aac50'][i % 5];
      g.beginPath();
      g.ellipse(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 0.92, 10, 5.5, R() * 6, 0, 7);
      g.fill();
    }
  }, false);
  return new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, emissive: 0x2a3220, emissiveMap: map });
};

// ---------------------------------------------------------------- the pieces

const STONE = () => mat(0xc9b48e, 0.9);
const GOLD = () => mat(0xc8983a, 0.35, 0.6, { emissive: 0x2a1a04 });
const IRON = () => mat(0x1c1d20, 0.5, 0.5);
const GREEN = () => mat(0x4a5a42, 0.6, 0.35);

/** The four corners of a square on its corner: west, north, east, south. */
const diamond = (x: number, z: number, r: number): P[] => [[x - r, z], [x, z - r], [x + r, z], [x, z + r]];

/** The tower's east leg from its base to the ceiling, on the true tower's own lines (heroParisEiffel.ts), lit from inside. */
export function leg(b: WorldBuilder): void {
  const m = new Merger();
  const reach = (y: number) => {
    const i = Math.max(1, PROFILE.findIndex((p) => p[0] >= y));
    const [[y0, r0], [y1, r1]] = [PROFILE[i - 1], PROFILE[i]];
    return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  };
  const chords = (y: number) => {
    const w = (10.5 - (y / 64) * 6) / Math.SQRT2;
    return diamond(AXIS.x + reach(y) - w, AXIS.z, w).map(([x, z]) => V(x, y, z));
  };
  const steel = mat(0x6e5640, 0.65, 0.3, { emissive: 0x160b03 });
  const lit = mat(0x967048, 0.6, 0.2, { emissive: 0x4a2408 });
  // a square iron column from one point to another
  const column = (a: THREE.Vector3, c: THREE.Vector3, w: number) => {
    const way = c.clone().sub(a);
    const g = new THREE.BoxGeometry(w, way.length() + 0.2, w).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().normalize()));
    m.at(steel, g, (a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
  };
  const levels = [BASE.high, 7.2, CEILING];
  for (let i = 0; i + 1 < levels.length; i++) {
    const [lo, hi] = [chords(levels[i]), chords(levels[i + 1])];
    for (let c = 0; c < 4; c++) {
      const d = (c + 1) % 4;
      column(lo[c], hi[c], 0.62);
      // each brace is two thin bars with rungs between them, as on the real one
      for (const [p, q] of [[lo[c], hi[d]], [lo[d], hi[c]]]) {
        for (const s of [-0.2, 0.2]) m.beam(lit, p.clone().setY(p.y + s), q.clone().setY(q.y + s), 0.06, 4);
        for (let k = 1; k < 9; k++) {
          const a = p.clone().lerp(q, k / 9);
          m.beam(lit, a.clone().setY(a.y - 0.2), p.clone().lerp(q, (k + 0.6) / 9.6).setY(p.y + ((q.y - p.y) * (k + 0.6)) / 9.6 + 0.2), 0.035, 4);
        }
      }
      for (const s of [0, 0.42]) m.beam(steel, hi[c].clone().setY(hi[c].y - s - 0.1), hi[d].clone().setY(hi[d].y - s - 0.1), 0.09, 4);
    }
  }
  // where it goes through the painted sky: the glow above it
  const top = chords(CEILING);
  const cap = new THREE.ShapeGeometry(new THREE.Shape(top.map((p) => new THREE.Vector2(p.x, p.z)))).rotateX(Math.PI / 2);
  m.at(basic(0x6a3c1a), cap, 0, CEILING - 0.03, 0);
  // the base: blocks of stone, a step at the foot, a cornice at the top
  const block = (mt: THREE.Material, r0: number, r1: number, y0: number, y1: number) => m.at(mt, new THREE.CylinderGeometry(r1, r0, y1 - y0, 4), BASE.x, (y0 + y1) / 2, BASE.z);
  block(STONE(), BASE.r + 0.35, BASE.r + 0.25, 0, 0.5);
  block(STONE(), BASE.r, BASE.r - 0.25, 0.5, BASE.high - 0.55);
  block(mat(0xb8a27c, 0.9), BASE.r - 0.1, BASE.r + 0.25, BASE.high - 0.55, BASE.high - 0.3);
  block(STONE(), BASE.r + 0.25, BASE.r + 0.2, BASE.high - 0.3, BASE.high);
  const joint = mat(0xa08c68, 0.95);
  for (const y of [1.15, 1.95]) block(joint, BASE.r - 0.05 - (y / 3.3) * 0.2, BASE.r - 0.05 - (y / 3.3) * 0.2, y, y + 0.03);
  for (let z = -8.4; z < 8.4; z += 1.2) {
    const wide = BASE.r + 0.2 - Math.min(Math.abs(z), Math.abs(z + 1.2));
    b.collider(BASE.x - wide, BASE.x + wide, BASE.z + z, BASE.z + z + 1.2, 0, BASE.high, true);
  }
  b.light(0xffa860, 20, 17, 74.4, 5.6, BASE.z, 0.95);
  m.flush(b);
}

/** The rewards desk round the base's near corner, under its yellow awning. */
export function desk(b: WorldBuilder): void {
  const m = new Merger();
  const wood = mat(0x4c1614, 0.4, 0.05);
  const top = mat(0x140c0a, 0.2, 0.3);
  const cloth = mat(0xf0b41c, 0.8, 0, { emissive: 0x4a3404 });
  cloth.side = THREE.DoubleSide;
  const name = picture(1024, 128, (g, w, h) => {
    g.fillStyle = '#15100c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c8983a';
    g.lineWidth = 8;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffd66a';
    g.font = "700 78px Georgia, 'Times New Roman', serif";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('CAESARS REWARDS', w / 2, h / 2 + 4, w - 60);
  }, false);
  const sign = new THREE.MeshBasicMaterial({ map: name });
  const S = Math.SQRT1_2;
  const people = [];
  for (const s of [-1, 1]) {
    // along the base's side away from its corner, and out from it
    const [ax, az] = [S, s * S];
    const [ox, oz] = [-S, s * S];
    const turn = Math.atan2(-az, ax);
    const at = (u: number, out: number): P => [DESK.x + ax * u + ox * out, DESK.z + az * u + oz * out];
    const slab = (mt: THREE.Material, u0: number, u1: number, out: number, y: number, high: number, deep: number) => {
      const [x, z] = at((u0 + u1) / 2, out);
      m.box(mt, x, y, z, u1 - u0, high, deep, turn);
    };
    slab(wood, 0, DESK.long, -0.3, 0.53, 1.06, 0.6);
    slab(top, -0.3, DESK.long + 0.1, -0.28, 1.1, 0.08, 0.86);
    slab(GOLD(), 0, DESK.long, 0.02, 0.12, 0.05, 0.03);
    for (let u = 0.5; u + 1.3 < DESK.long; u += 1.5) {
      for (const y of [0.3, 0.86]) slab(GOLD(), u, u + 1.2, 0.015, y, 0.03, 0.03);
      for (const e of [0, 1.17]) slab(GOLD(), u + e, u + e + 0.03, 0.015, 0.58, 0.56, 0.03);
    }
    for (const u of [2.1, 5.4]) {
      slab(top, u, u + 0.55, -0.4, 1.36, 0.4, 0.05);
      const [px, pz] = at(u + 0.3, -1.35);
      people.push({ x: px, y: 0, z: pz, rot: Math.atan2(ox, oz), shirt: 0x1c2440, vest: 0x8a1420 });
    }
    // solid in short lengths, for it runs at a slant
    for (let u = 0.3; u < DESK.long; u += 0.6) {
      const [x, z] = at(u, -0.3);
      b.collider(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0, 1.14, true);
    }
    // the awning: from the cornice down to a scalloped edge over the counter
    const back = (BASE.x - BASE.r - DESK.x) * S; // the base's side stands this far behind the counter's front
    const [n, long] = [22, DESK.long + 1.6];
    const pos: number[] = [];
    const tri = (...q: ReadonlyArray<readonly [number, number, number]>) => q.forEach(([u, out, y]) => { const [x, z] = at(u, out); pos.push(x, y, z); });
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [(i / n) * long - 0.25, ((i + 1) / n) * long - 0.25];
      const w = (u: number) => u; // (the two sides meet before the corner)
      const inner = (u: number) => Math.max(u, back);
      tri([inner(u0), -back, 3.25], [w(u0), 0.25, 2.62], [w(u1), 0.25, 2.62], [inner(u0), -back, 3.25], [w(u1), 0.25, 2.62], [inner(u1), -back, 3.25]);
      const mid = (w(u0) + w(u1)) / 2;
      tri([w(u0), 0.25, 2.62], [w(u0), 0.25, 2.42], [w(u1), 0.25, 2.62], [w(u1), 0.25, 2.62], [w(u0), 0.25, 2.42], [w(u1), 0.25, 2.42]);
      tri([w(u0), 0.25, 2.42], [mid, 0.25, 2.28], [w(u1), 0.25, 2.42]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    g.computeVertexNormals();
    m.add(g, cloth);
    const [sx, sz] = at(4.9, -0.5);
    const board = new THREE.PlaneGeometry(4.6, 0.575);
    m.at(sign, board, sx, 3.3, sz, Math.atan2(ox, oz));
    slab(IRON(), 2.55, 7.25, -0.56, 3.3, 0.66, 0.08);
  }
  b.light(0xffd890, 9, 9, DESK.x + 1.4, 2.2, DESK.z, 0.95);
  b.shopSpots.push({ kind: 'store', position: V(DESK.x - 1.1, 0, DESK.z), radius: 2.2, label: 'Caesars Rewards', hint: 'a card with his name on it', catalog: 'paris-rewards' });
  m.flush(b);
  const g = new THREE.Group();
  const near = peopleInGroups(g, { seated: [], standing: people }, 12, 16);
  b.scene.add(g);
  b.every(() => near());
}

/** Trees, iron and light between the machines. */
export function street(b: WorldBuilder): void {
  const m = new Merger();
  const leaf = leaves();
  TREES.forEach(([x, z], i) => {
    m.at(STONE(), new THREE.CylinderGeometry(0.85, 0.95, 0.5, 16), x, 0.25, z);
    m.at(mat(0x3a2a1c, 1), new THREE.CylinderGeometry(0.72, 0.72, 0.04, 16), x, 0.51, z);
    // two crowns, one over the other: these are taller than the Peppermill's
    m.at(mat(0x5a4a3a, 0.95), new THREE.CylinderGeometry(0.17, 0.24, 3.4, 9), x, 2, z);
    for (const [spread, up] of [[2.5, 5.9], [1.9, 7.3]]) crown(m, leaf, x, z, spread, up, i * 7 + Math.round(up));
    b.collider(x - 0.8, x + 0.8, z - 0.8, z + 0.8, 0, 0.55, true);
    b.collider(x - 0.24, x + 0.24, z - 0.24, z + 0.24, 0.5, 4, true);
  });
  for (const [x, z] of COLUMNS) {
    m.box(STONE(), x, 0.55, z, 1.1, 1.1, 1.1);
    m.box(GOLD(), x, 1.13, z, 0.96, 0.06, 0.96);
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box(GREEN(), x + dx * 0.36, 6.1, z + dz * 0.36, 0.09, 10, 0.09);
    for (let y = 1.2; y < 10.4; y += 0.72)
      for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
        m.beam(GREEN(), V(x + ax * 0.36, y, z + az * 0.36), V(x + bx * 0.36, y + 0.72, z + bz * 0.36), 0.025, 4);
        m.beam(GREEN(), V(x + bx * 0.36, y, z + bz * 0.36), V(x + ax * 0.36, y + 0.72, z + az * 0.36), 0.025, 4);
      }
    m.box(basic(0x8a6a2a), x, 6, z, 0.12, 9.6, 0.12);
    for (const [y, w] of [[10.5, 1.0], [10.8, 1.4], [11.05, 1.8]]) m.box(GOLD(), x, y, z, w, 0.14, w);
    b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0, 11, true);
  }
  const globe = basic(0xfff0cc);
  for (const [x, z] of LAMPS) {
    m.at(IRON(), new THREE.CylinderGeometry(0.2, 0.28, 0.4, 10), x, 0.2, z);
    m.at(IRON(), new THREE.CylinderGeometry(0.05, 0.08, 3.1, 8), x, 1.9, z);
    for (let i = 0; i < 5; i++) {
      const a = (i / 4) * Math.PI * 2;
      const r = i < 4 ? 0.46 : 0;
      const [gx, gy, gz] = [x + Math.cos(a) * r, i < 4 ? 3.55 : 3.98, z + Math.sin(a) * r];
      if (r) m.beam(IRON(), V(x, 3.2, z), V(gx, gy - 0.18, gz), 0.03, 5);
      m.at(globe, new THREE.SphereGeometry(0.2, 12, 9), gx, gy, gz);
    }
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 3.4, true);
  }
  // iron over the roulette, with a string of small lamps along it
  const { x0, x1, z0, z1 } = TRELLIS;
  for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) {
    m.at(GREEN(), new THREE.CylinderGeometry(0.09, 0.13, 3.5, 8), x, 1.75, z);
    m.at(GOLD(), new THREE.CylinderGeometry(0.17, 0.12, 0.2, 8), x, 3.5, z);
    b.collider(x - 0.14, x + 0.14, z - 0.14, z + 0.14, 0, 3.5, true);
  }
  for (const z of [z0, (z0 + z1) / 2, z1]) m.box(GREEN(), (x0 + x1) / 2, 3.66, z, x1 - x0 + 1, 0.16, 0.12);
  for (let x = x0 - 0.3; x <= x1 + 0.4; x += 0.62) {
    m.box(GREEN(), x, 3.8, (z0 + z1) / 2, 0.06, 0.12, z1 - z0 + 1.2);
    for (const z of [z0 - 0.5, z1 + 0.5]) m.at(globe, new THREE.SphereGeometry(0.055, 7, 5), x, 3.66, z);
  }
  // blue, white and red, in strings under the sky
  for (const [x, z, turn] of [[49, 82.6, 0.5], [60, 67.4, -0.4], [69.4, 92.2, 0.2]]) {
    m.box(IRON(), x, 9.6, z, 0.02, 3, 0.02);
    for (let i = 0; i < 4; i++) for (const [k, color] of [0x24408c, 0xe8e4da, 0xb81e2c].entries())
      m.box(mat(color, 0.9, 0, { emissive: new THREE.Color(color).multiplyScalar(0.12).getHex() }), x + Math.cos(turn + i * 0.5) * (k - 1) * 0.42, 9.4 - i * 0.85, z - Math.sin(turn + i * 0.5) * (k - 1) * 0.42, 0.42, 0.72, 0.02, turn + i * 0.5);
  }
  m.flush(b);
}

/** A round head of leaves. */
function crown(m: Merger, leaf: THREE.Material, x: number, z: number, spread: number, top: number, seed: number): void {
  tree(m, { blossom: leaf, wisteria: leaf }, x, z, spread, top, seed);
}
