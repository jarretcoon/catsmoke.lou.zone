// What makes three casinos in the middle of the Strip look like themselves inside, from photographs: the Flamingo's low cream ceiling with its mirror
// panels, the feathered carpet and grey walks; the LINQ's black grid ceiling, its big box of moving blue light and plank floor; the Cosmopolitan's
// ribbon carpet, marble, and the swags of beads round the foot of the Chandelier. All in the old map's numbers, like the rooms they stand in.
import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import { basic, mat } from '../world/props';
import { Merger } from '../world/southKit';
import { dice, picture } from './peppermillKit';

type G = CanvasRenderingContext2D;
/** Draws at every place where a tile's edge could cut it, so that the picture repeats. */
const wrap = (w: number, h: number, x: number, y: number, r: number, draw: (x: number, y: number) => void) => {
  for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) if (x + ox > -r && x + ox < w + r && y + oy > -r && y + oy < h + r) draw(x + ox, y + oy);
};

// ---------------------------------------------------------------- the Flamingo

/** Feathers laid over one another in tan, brown, charcoal and pink. */
export function feathers(): THREE.CanvasTexture {
  return picture(512, 512, (g, w, h) => {
    const R = dice(1946);
    g.fillStyle = '#5e4c48';
    g.fillRect(0, 0, w, h);
    const tones = ['#8a7264', '#3a3032', '#a88a78', '#9a3e62', '#4c3c3e', '#c0a08c', '#7a3450', '#6c5a52'];
    for (let i = 0; i < 74; i++) {
      const [x, y, a, s] = [R() * w, R() * h, R() * 6.283, 44 + R() * 52];
      wrap(w, h, x, y, 110, (px, py) => {
        g.save();
        g.translate(px, py);
        g.rotate(a);
        g.fillStyle = tones[i % tones.length];
        g.beginPath();
        g.moveTo(-s, 0);
        g.bezierCurveTo(-s * 0.4, -s * 0.5, s * 0.5, -s * 0.46, s, -s * 0.1);
        g.bezierCurveTo(s * 0.5, s * 0.1, -s * 0.2, s * 0.42, -s, 0);
        g.fill();
        g.strokeStyle = 'rgba(30,20,22,0.4)';
        g.lineWidth = 2;
        g.stroke();
        g.restore();
      });
    }
  });
}

/** What the ceiling's mirrors show: the machines' lights, upside down and out of focus, between black joints. */
function mirrors(): THREE.CanvasTexture {
  return picture(512, 512, (g, w, h) => {
    const R = dice(77);
    g.fillStyle = '#4a525a';
    g.fillRect(0, 0, w, h);
    const tones = ['#d84a9a', '#4a8ae0', '#e0a040', '#5ac8b0', '#9a5ae0', '#e86a5a', '#f0e0d0'];
    for (let i = 0; i < 90; i++) {
      const [x, y, rx, ry] = [R() * w, R() * h, 8 + R() * 20, 20 + R() * 52];
      g.save();
      g.translate(x, y);
      g.scale(rx, ry);
      const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      f.addColorStop(0, tones[i % tones.length]);
      f.addColorStop(1, tones[i % tones.length] + '00');
      g.globalAlpha = 0.75;
      g.fillStyle = f;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    g.fillStyle = '#101214';
    for (let i = 0; i < 4; i++) g.fillRect((i * w) / 4 - 2, 0, 5, h), g.fillRect(0, (i * h) / 4 - 2, w, 5);
  });
}

/** Under this height the Flamingo's floor has its own ceiling. */
export const FLAMINGO_CEILING = 6.4;

export function flamingoCeiling(b: WorldBuilder): void {
  const m = new Merger();
  const [x0, x1, z0, z1] = [26.2, 65.8, -93.8, -38.2];
  const cream = mat(0xf0e6d8, 0.9, 0, { emissive: 0x5e554a });
  const rib = mat(0xf4ece0, 0.8, 0, { emissive: 0x443e36 });
  const glass = new THREE.MeshBasicMaterial({ map: mirrors(), color: 0xffffff });
  const pink = basic(0xd8508e);
  const can = basic(0xffe6c4);
  const down = (mt: THREE.Material, x: number, z: number, w: number, d: number, y: number) => m.at(mt, new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), x, y, z);
  const y = FLAMINGO_CEILING - 0.06;
  down(cream, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y);
  const [nx, nz] = [5, 7];
  const [w, d] = [(x1 - x0) / nx, (z1 - z0) / nz];
  for (let i = 0; i <= nx; i++) m.box(rib, x0 + i * w, y - 0.2, (z0 + z1) / 2, 1.1, 0.4, z1 - z0);
  for (let j = 0; j <= nz; j++) m.box(rib, (x0 + x1) / 2, y - 0.21, z0 + j * d, x1 - x0, 0.38, 1.1);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [x, z] = [x0 + (i + 0.5) * w, z0 + (j + 0.5) * d];
      if ((i + j) % 2) {
        down(glass, x, z, w - 1.8, d - 1.8, y - 0.05);
        for (const s of [-1, 1]) m.box(rib, x + s * (w / 2 - 0.75), y - 0.1, z, 0.3, 0.2, d - 1.5), m.box(rib, x, y - 0.1, z + s * (d / 2 - 0.75), w - 1.5, 0.2, 0.3);
      } else {
        // a line of pink light behind the lip, all round
        for (const s of [-1, 1]) m.box(pink, x + s * (w / 2 - 0.62), y - 0.07, z, 0.1, 0.06, d - 1.3), m.box(pink, x, y - 0.07, z + s * (d / 2 - 0.62), w - 1.3, 0.06, 0.1);
        for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.at(can, new THREE.CircleGeometry(0.13, 12).rotateX(Math.PI / 2), x + dx * w * 0.22, y - 0.02, z + dz * d * 0.22);
      }
    }
  // the grey walks through the carpet, from door to door
  const grey = mat(0x3c3a3e, 0.97);
  const walk = (ax: number, bx: number, az: number, bz: number) => m.at(grey, new THREE.PlaneGeometry(bx - ax, bz - az).rotateX(-Math.PI / 2), (ax + bx) / 2, 0.045, (az + bz) / 2);
  walk(28.6, 31.4, -91.4, -40.6);
  walk(31.4, 63.4, -43.4, -40.6);
  walk(31.4, 63.4, -91.4, -88.6);
  walk(26.6, 28.6, -50, -44);
  walk(26.6, 28.6, -87, -81);
  walk(47.4, 52.6, -93.4, -91.4);
  for (const [x, z] of [[36, -52], [56, -52], [36, -78], [56, -78]]) b.light(0xffe2cc, 8, 20, x, 3.7, z, 0.95);
  m.flush(b);
}

// ---------------------------------------------------------------- the LINQ

/** Planks of grey and brown wood. */
export function planks(): THREE.CanvasTexture {
  return picture(512, 512, (g, w, h) => {
    const R = dice(35);
    const tones = ['#4a443f', '#3a3634', '#5c524a', '#6c6058', '#2f2c2b', '#544a42'];
    const rows = 12;
    for (let r = 0; r < rows; r++) {
      const [y, high] = [(r * h) / rows, h / rows];
      let x = -R() * 200;
      const start = x;
      while (x < w) {
        const long = Math.min(120 + R() * 150, Math.max(60, w + start - x));
        g.fillStyle = tones[Math.floor(R() * tones.length)];
        for (const o of [0, w]) g.fillRect(x + o, y, long, high);
        for (let k = 0; k < 7; k++) {
          g.fillStyle = R() < 0.5 ? 'rgba(20,16,14,0.16)' : 'rgba(180,165,150,0.09)';
          const gy = y + R() * high;
          for (const o of [0, w]) g.fillRect(x + o, gy, long, 1 + R() * 2);
        }
        g.fillStyle = 'rgba(10,8,8,0.7)';
        for (const o of [0, w]) g.fillRect(x + o, y, 2, high);
        x += long;
      }
      g.fillStyle = 'rgba(10,8,8,0.7)';
      g.fillRect(0, y, w, 1.5);
    }
  });
}

/** Folds of blue and white, like silk under water. */
function liquid(): THREE.CanvasTexture {
  return picture(1024, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    const T = Math.PI * 2;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const [u, v] = [(i / w) * T, (j / h) * T];
        const a = Math.sin(u * 2 + 1.7 * Math.sin(v + u) + 0.8 * Math.sin(u * 3 - v * 2));
        const c = Math.sin(v * 2 + u * 3 + 2.2 * a + Math.cos(u * 4 + v));
        const s = Math.pow(0.5 + 0.5 * c, 1.7);
        const l = Math.pow(Math.max(0, 1 - Math.abs(c - 0.55) * 2.6), 2);
        const k = (j * w + i) * 4;
        img.data[k] = 10 + 60 * s + 150 * l;
        img.data[k + 1] = 60 + 110 * s + 80 * l;
        img.data[k + 2] = 120 + 110 * s + 25 * l;
        img.data[k + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });
}

/** The grid overhead and the box of light over the aisle: `y` the ceiling's own height. */
export function linqCeiling(b: WorldBuilder, y: number, [x0, x1, z0, z1]: readonly [number, number, number, number]): void {
  const m = new Merger();
  const grid = picture(256, 256, (g: G, w: number, h: number) => {
    g.fillStyle = '#050507';
    g.fillRect(0, 0, w, h);
    const n = 4;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const [x, z, s] = [(i * w) / n, (j * h) / n, w / n];
        g.fillStyle = '#17171d';
        g.fillRect(x, z, s, 9);
        g.fillRect(x, z, 9, s);
        g.fillStyle = '#2c2c36';
        g.fillRect(x, z, s, 3);
        g.fillRect(x, z, 3, s);
      }
  });
  const [w, d] = [x1 - x0, z1 - z0];
  const g = new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 1.4, (uv.getY(i) * d) / 1.4);
  m.at(basic(0xffffff, { map: grid }), g, (x0 + x1) / 2, y - 0.06, (z0 + z1) / 2);
  // the box: seven yards long, moving pictures on its four sides and underneath
  const show = liquid();
  const face = basic(0xb4b4b4, { map: show });
  const [bx, by, bz, long, high, deep] = [39.4, y - 1.75, -123.2, 9, 1.5, 2.4];
  const quad = (qw: number, qh: number, u: number, turn: number, x: number, qy: number, z: number, flat = false) => {
    const p = new THREE.PlaneGeometry(qw, qh);
    const q = p.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < q.count; i++) q.setXY(i, u + (q.getX(i) * qw) / 9, (q.getY(i) * qh) / 2.4);
    if (flat) p.rotateX(Math.PI / 2);
    m.at(face, p, x, qy, z, turn);
  };
  quad(long, high, 0, 0, bx, by, bz + deep / 2);
  quad(long, high, 0.4, Math.PI, bx, by, bz - deep / 2);
  quad(deep, high, 0.1, Math.PI / 2, bx + long / 2, by, bz);
  quad(deep, high, 0.6, -Math.PI / 2, bx - long / 2, by, bz);
  quad(long, deep, 0.2, 0, bx, by - high / 2, bz, true);
  const black = mat(0x0c0c10, 0.6, 0.3);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) m.box(black, bx, by + (t * high) / 2, bz + (s * deep) / 2, long + 0.1, 0.07, 0.07), m.box(black, bx + (s * long) / 2, by + (t * high) / 2, bz, 0.07, 0.07, deep);
    for (const t of [-1, 1]) m.box(black, bx + s * 3.6, by + high / 2 + 0.5, bz + t * 0.8, 0.05, 1, 0.05);
  }
  b.light(0x6ac0ff, 12, 15, bx, by - 1.6, bz, 0.95);
  m.flush(b);
  b.every((dt: number) => void (show.offset.x = (show.offset.x + dt * 0.02) % 1));
}

// ---------------------------------------------------------------- the Cosmopolitan

/** Wide soft ribbons of plum and mauve, with a hair of rose along them. */
export function ribbons(): THREE.CanvasTexture {
  return picture(512, 512, (g, w, h) => {
    const R = dice(2010);
    g.fillStyle = '#2c2038';
    g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    for (const [n, wide, tones, alpha] of [[9, 74, ['#46345a', '#1e1628', '#5a4470'], 0.55], [8, 30, ['#735a88', '#3a2a4c', '#8a6e9c'], 0.6], [9, 2.4, ['#c8a0b8', '#a884b4'], 0.85]] as const)
      for (let i = 0; i < n; i++) {
        const [y, a1, a2, p1, p2] = [R() * h, 30 + R() * 60, 14 + R() * 30, R() * 6.3, R() * 6.3];
        g.globalAlpha = alpha;
        g.strokeStyle = tones[i % tones.length];
        g.lineWidth = wide;
        for (const oy of [-h, 0, h]) {
          g.beginPath();
          for (let x = -20; x <= w + 20; x += 8) {
            const t = (x / w) * Math.PI * 2;
            g.lineTo(x, y + oy + Math.sin(t + p1) * a1 + Math.sin(t * 2 + p2) * a2);
          }
          g.stroke();
        }
      }
    g.globalAlpha = 1;
  });
}

function marble(): THREE.CanvasTexture {
  return picture(512, 512, (g, w, h) => {
    const R = dice(9);
    g.fillStyle = '#b8acb4';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const [x, y, a] = [R() * w, R() * h, 0.5 + R() * 0.5];
      g.strokeStyle = ['rgba(120,104,124,0.35)', 'rgba(226,218,224,0.5)', 'rgba(84,70,92,0.3)'][i % 3];
      g.lineWidth = 1 + R() * 7;
      wrap(w, h, x, y, 260, (px, py) => {
        g.beginPath();
        g.moveTo(px - Math.cos(a) * 180, py - Math.sin(a) * 180);
        g.bezierCurveTo(px - 60, py - 10 - (i % 9) * 5, px + 40, py + 30, px + Math.cos(a) * 180, py + Math.sin(a) * 180);
        g.stroke();
      });
    }
  });
}

/** Swags of beads round the Chandelier's foot, columns of marble and a marble floor under the bar. `ceil`: the room's ceiling. */
export function cosmoDress(b: WorldBuilder, ceil: number): void {
  const m = new Merger();
  const [cx, cz] = [-40, 182];
  const stone = new THREE.MeshStandardMaterial({ map: marble(), roughness: 0.3, metalness: 0.05, color: 0xb8a8c4 });
  const disc = new THREE.CircleGeometry(5.5, 48).rotateX(-Math.PI / 2);
  m.at(stone, disc, cx, 0.042, cz);
  const bead = basic(0x9a88be);
  // each swag hangs between two points of the ring: five deep, the lowest longest
  const n = 12;
  for (let i = 0; i < n; i++) {
    const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    for (let k = 0; k < 7; k++) {
      const [top, sag, r] = [ceil - 0.5 - k * 0.42, 0.5 + k * 0.17, 5.62 + 0.05 * k];
      const pts: THREE.Vector3[] = [];
      for (let q = 0; q <= 10; q++) {
        const t = q / 10;
        const a = a0 + (a1 - a0) * t;
        const belly = 4 * t * (1 - t);
        pts.push(new THREE.Vector3(cx + Math.cos(a) * (r + belly * 0.35), top - belly * sag, cz + Math.sin(a) * (r + belly * 0.35)));
      }
      m.at(bead, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.018, 4), 0, 0, 0);
    }
    for (let k = 0; k < 3; k++) {
      // and the long lines out to the ceiling round it
      const a = a0 + (k / 3) * (a1 - a0);
      const [p, q] = [new THREE.Vector3(cx + Math.cos(a) * 5.62, ceil - 1.5, cz + Math.sin(a) * 5.62), new THREE.Vector3(cx + Math.cos(a) * 8.6, ceil - 0.05, cz + Math.sin(a) * 8.6)];
      const mid = p.clone().lerp(q, 0.5).setY(ceil - 1.25);
      m.at(bead, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, mid, q), 10, 0.014, 4), 0, 0, 0);
    }
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const [x, z] = [cx + dx * 7.9, cz + dz * 4.1];
    m.at(stone, new THREE.CylinderGeometry(0.5, 0.5, ceil - 0.1, 24), x, ceil / 2, z);
    m.at(mat(0xb08a6a, 0.3, 0.8), new THREE.CylinderGeometry(0.56, 0.6, 0.24, 24), x, 0.12, z);
    m.at(mat(0xb08a6a, 0.3, 0.8), new THREE.CylinderGeometry(0.62, 0.54, 0.18, 24), x, ceil - 0.2, z);
    b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, ceil, true);
  }
  m.flush(b);
}
