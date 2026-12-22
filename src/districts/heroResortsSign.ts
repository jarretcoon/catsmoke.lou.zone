// Resorts World's screens and roadside sign: what the giant screen on the west wing plays, the names along the roof, and the dark red blade that
// stands where Resorts World Avenue leaves the Boulevard, square to the traffic of both ways.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, footprintColliders, glowing, type Pt } from './heroNynyKit.ts';
import { SERIF, show, type } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { Ctx, LedPage } from './ledBoards.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';

export const HAND = "italic 700 #px 'Segoe Script', 'Brush Script MT', cursive";

/** The house's own page: rings of light round the name. */
const rings = (g: Ctx, w: number, h: number): void => {
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, '#c81420');
  f.addColorStop(1, '#5a0612');
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,170,90,0.5)';
  g.lineWidth = w * 0.012;
  for (let r = 0.16; r < 0.9; r += 0.12) {
    g.beginPath();
    g.arc(w / 2, h * 0.45, w * r, 0, Math.PI * 2);
    g.stroke();
  }
  type(g, 'Resorts World', w / 2, h * 0.45, w * 0.92, h * 0.17, HAND, '#ffffff');
  type(g, 'LAS VEGAS', w / 2, h * 0.6, w * 0.6, h * 0.06, SERIF, '#ffe6c0');
};

const PAGES: LedPage[] = [
  { paint: rings, move: 'flow', change: 'iris' },
  show({ bg: ['#0d1a6a', '#c81e7a'], art: 'ball', ink: '#9ae0ff', head: ['ZOUK'], sub: 'NIGHTCLUB', move: 'sparkle', change: 'blocks' }),
  show({ bg: ['#0f9ac8', '#0a3a6a'], art: 'pool', ink: '#fff0a8', head: ['AYU'], sub: 'DAYCLUB', move: 'water', change: 'push' }),
  show({ bg: ['#3a0f6a', '#10041e'], art: 'singer', ink: '#ffc0e8', head: ['RESORTS', 'WORLD LIVE'], sub: 'IN CONCERT', move: 'rays', change: 'rise' }),
  show({ bg: ['#8a1a10', '#2a0604'], art: 'plate', ink: '#ffe0a0', head: ['FUHU'], sub: 'ASIAN KITCHEN', move: 'drift', change: 'wipe' }),
];

/** What each page fades to at its foot. */
const FOOT = ['#5a0612', '#c81e7a', '#0a3a6a', '#10041e', '#2a0604'];

/** The giant screen, 420 ft by 330: `g` is the wing's own curve, its uv running over the picture. The casino hides the lowest third from the street, so
 * the pages keep to what is above it. */
export function giantScreen(b: DistrictBuilder, g: THREE.BufferGeometry, wide: number, high: number): void {
  led(b, { w: wide, h: high, px: 640 / Math.max(wide, high), hold: 8, pages: PAGES.map((p, i): LedPage => ({
    ...p,
    paint: (c, w, h) => {
      p.paint(c, w, h * 0.72);
      c.fillStyle = FOOT[i];
      c.fillRect(0, h * 0.72, w, h * 0.28);
    },
  })) }).on(g);
}

/** White names cut from sheet: script or capitals. */
export function roofNames(b: DistrictBuilder): (text: string, font: string, x: number, y: number, z: number, yaw: number, w: number, h: number) => void {
  const face = letterFace(b, { color: 0xffffff, glow: 0xfff4ee, night: 0.88, day: 0.3 });
  const edge = glowing(b, 0xb8b2b0, 0xffd0c8, 0.2);
  return (text, font, x, y, z, yaw, w, h) => hang(b, placed(solidWords(text, font, w, h, 0.7, font === HAND ? 0 : 0.08), x, y, z, yaw), face, edge);
}

/** The blade: middle, and the way the Boulevard runs there. */
const AT = { x: 792, z: -2154, yaw: Math.atan2(0.46, -0.89), w: 15, d: 3.6, h: 60 } as const;

export function resortsSign(b: DistrictBuilder, y0: number): void {
  const { x, z, yaw, w, d, h } = AT;
  const red = new Pile();
  const dark = new Pile();
  const line = new Pile();
  const put = (p: Pile, g: THREE.BufferGeometry, u: number, y: number, o: number): void => p.add(g, x + Math.cos(yaw) * u + Math.sin(yaw) * o, y0 + y, z - Math.sin(yaw) * u + Math.cos(yaw) * o, 0, yaw);
  put(red, new THREE.BoxGeometry(w, h, d), 0, h / 2, 0);
  put(red, new THREE.BoxGeometry(w + 1.4, 1.2, d + 1.4), 0, 0.6, 0);
  put(dark, new THREE.BoxGeometry(w - 1.4, 34.6, d + 0.24), 0, 27.6, 0);
  put(dark, new THREE.BoxGeometry(w - 1.4, 6.4, d + 0.24), 0, 6.2, 0);
  // the lamp line up its edges and over the top
  for (const u of [-1, 1]) for (const o of [-1, 1]) put(line, new THREE.BoxGeometry(0.22, h, 0.22), u * (w / 2 + 0.05), h / 2, o * (d / 2 + 0.05));
  for (const o of [-1, 1]) put(line, new THREE.BoxGeometry(w + 0.3, 0.22, 0.22), 0, h + 0.05, o * (d / 2 + 0.05));
  const corner = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]): Pt => [x + (Math.cos(yaw) * u * w + Math.sin(yaw) * v * d) / 2, z + (-Math.sin(yaw) * u * w + Math.cos(yaw) * v * d) / 2]);
  footprintColliders(b, corner, y0, y0 + h, 1);
  red.mesh(b, glowing(b, 0x9c1220, 0xc01020, 0.42, 0.03), true);
  dark.mesh(b, glowing(b, 0x1c1012, 0x200808, 0.4));
  line.mesh(b, glowing(b, 0xd83038, 0xff3a40, 0.95, 0.1));
  const face = letterFace(b, { color: 0xffffff, glow: 0xfff4ee, night: 0.88, day: 0.25 });
  const edge = glowing(b, 0xb8b2b0, 0xffd0c8, 0.2);
  const screen = led(b, { w: w - 2, h: 33.8, px: 20, hold: 7, pages: PAGES });
  const up = led(b, {
    w: d - 0.6, h: 40, px: 20, hold: 8,
    pages: (['RESORTS WORLD', 'ZOUK', 'AYU DAYCLUB'] as const).map((t, i): LedPage => ({
      change: (['rise', 'wipe', 'push'] as const)[i],
      move: 'flow',
      paint: (g, cw, ch) => {
        const f = g.createLinearGradient(0, 0, 0, ch);
        f.addColorStop(0, ['#c81420', '#0d1a6a', '#0f9ac8'][i]);
        f.addColorStop(1, ['#5a0612', '#c81e7a', '#0a3a6a'][i]);
        g.fillStyle = f;
        g.fillRect(0, 0, cw, ch);
        g.save();
        g.translate(cw / 2, ch / 2);
        g.rotate(-Math.PI / 2);
        type(g, t, 0, 0, ch * 0.88, cw * 0.72, "900 #px 'Arial Black', 'Segoe UI', sans-serif", '#ffffff');
        g.restore();
      },
    })),
  });
  for (const s of [1, -1]) {
    const turn = yaw + (s > 0 ? 0 : Math.PI);
    const p = (u: number, y: number, o: number): [number, number, number] => [x + Math.cos(turn) * u + Math.sin(turn) * o, y0 + y, z - Math.sin(turn) * u + Math.cos(turn) * o];
    screen.face(...p(0, 27.6, d / 2 + 0.18), turn);
    hang(b, placed(solidWords('Resorts World', HAND, 14, 4.6, 0.4), ...p(0, 49.4, d / 2), turn), face, edge);
    hang(b, placed(solidWords('RW', "italic 700 #px Georgia, serif", 5, 3.4, 0.4), ...p(0, 55.4, d / 2), turn), face, edge);
    hang(b, placed(solidWords('Hilton', "700 #px Georgia, serif", 8, 2, 0.25), ...p(0, 7.9, d / 2 + 0.12), turn), face, edge);
    hang(b, placed(solidWords('CONRAD', "600 #px Georgia, serif", 9.4, 1.5, 0.25, 0.12), ...p(0, 4.9, d / 2 + 0.12), turn), face, edge);
    const side = yaw + (s * Math.PI) / 2;
    up.face(x + (Math.sin(side) * (w + 0.16)) / 2, y0 + 30, z + (Math.cos(side) * (w + 0.16)) / 2, side);
  }
}

/** The nightclub's corner of the casino, world: along Resorts World Drive from the west, round the corner, up to the gold entrance. */
const CLUB: readonly Pt[] = [[552, -1883.94], [639.7, -1879.9], [641.4, -1927.3]];

/** The club is wrapped in one long screen, over and under a strip of windows that runs round the corner; its foot is
 * cream stone and the screen, off, is charcoal. */
export function clubScreen(b: DistrictBuilder, y0: number): void {
  const runs = CLUB.slice(1).map((q, i) => {
    const p = CLUB[i];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const d: Pt = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    // the outside is on the right of the way round
    return { p, d, len, n: [-d[1], d[0]] as Pt };
  });
  const O = 0.7;
  const all = runs[0].len + runs[1].len + O * 2;
  const LOW = 4.2;
  const HIGH = 21.6;
  const GLASS: Pt = [12.6, 15.2];
  const WINDOWS: Pt = [34, all - 14];
  const corner = runs[0].len + O;
  /** A point `s` along the wrap, `o` out from the wall. */
  const at = (s: number, o: number): Pt => {
    const r = runs[s <= corner ? 0 : 1];
    const u = s <= corner ? s : s - corner - O;
    // (both runs reach the corner of the wrap itself, not of the wall)
    return [r.p[0] + r.d[0] * u + r.n[0] * o, r.p[1] + r.d[1] * u + r.n[1] * o];
  };
  const quad = (pos: number[], uv: number[], s0: number, s1: number, lo: number, hi: number, o: number, end = false): void => {
    const [ax, az] = at(s0 + (end ? 1e-6 : 0), o);
    const [cx, cz] = at(s1, o);
    pos.push(ax, y0 + lo, az, cx, y0 + lo, cz, cx, y0 + hi, cz, ax, y0 + lo, az, cx, y0 + hi, cz, ax, y0 + hi, az);
    const [u0, u1, v0, v1] = [s0 / all, s1 / all, (lo - LOW) / (HIGH - LOW), (hi - LOW) / (HIGH - LOW)];
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  };
  const sheet = (fill: (put: (s0: number, s1: number, lo: number, hi: number, o: number) => void) => void): THREE.BufferGeometry => {
    const pos: number[] = [];
    const uv: number[] = [];
    fill((s0, s1, lo, hi, o) => {
      if (s1 <= corner) quad(pos, uv, s0, s1, lo, hi, o);
      else if (s0 >= corner) quad(pos, uv, s0, s1, lo, hi, o, true);
      else {
        quad(pos, uv, s0, corner, lo, hi, o);
        quad(pos, uv, corner, s1, lo, hi, o, true);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };

  const SANS = "900 #px 'Arial Black', 'Segoe UI', sans-serif";
  // the pages are long and low: the picture runs round the corner, the words stand on either side of it
  const turn = corner / all;
  const page = (top: string, foot: string, words: readonly [string, string], color: string, draw: (g: Ctx, w: number, h: number) => void): LedPage['paint'] => (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, top);
    f.addColorStop(1, foot);
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    draw(g, w, h);
    type(g, words[0], w * turn * 0.5, h * 0.76, w * turn * 0.6, h * 0.34, SANS, color);
    type(g, words[1], w * (turn + (1 - turn) * 0.5), h * 0.76, w * (1 - turn) * 0.8, h * 0.34, SANS, color);
  };
  const waves = (color: string) => (g: Ctx, w: number, h: number): void => {
    g.strokeStyle = color;
    for (let k = 0; k < 9; k++) {
      g.lineWidth = h * (0.012 + 0.006 * (k % 3));
      g.beginPath();
      for (let x = 0; x <= w; x += 6) g.lineTo(x, h * (0.1 + k * 0.105) + Math.sin(x * 0.021 + k * 1.3) * h * 0.06 + Math.sin(x * 0.047 + k) * h * 0.03);
      g.stroke();
    }
  };
  const reef = (g: Ctx, w: number, h: number): void => {
    // weed and fans standing up from the foot, fish over them
    for (let i = 0; i < 70; i++) {
      const x = ((i * 61.8) % 100) / 100 * w;
      const tall = h * (0.14 + 0.24 * Math.abs(Math.sin(i * 2.4)));
      g.strokeStyle = ['#2ad0c0', '#e0508a', '#f0a040', '#5a70ff'][i % 4];
      g.lineWidth = h * 0.02;
      for (const s of [-1, 0, 1]) {
        g.beginPath();
        g.moveTo(x, h);
        g.quadraticCurveTo(x + s * tall * 0.1, h - tall * 0.6, x + s * tall * 0.45, h - tall);
        g.stroke();
      }
    }
    g.fillStyle = '#8af0ff';
    for (let i = 0; i < 46; i++) {
      const x = ((i * 38.2 + 7) % 100) / 100 * w;
      const y = h * (0.08 + 0.4 * Math.abs(Math.sin(i * 1.7)));
      g.beginPath();
      g.ellipse(x, y, h * 0.045, h * 0.018, 0, 0, Math.PI * 2);
      g.fill();
      g.fillRect(x - h * 0.07, y - h * 0.015, h * 0.03, h * 0.03);
    }
  };
  const wrap = led(b, {
    w: all,
    h: HIGH - LOW,
    px: 9,
    hold: 8,
    ahead: 4,
    pages: [
      { paint: page('#0a2a8a', '#041038', ['ZOUK NIGHTCLUB', 'ZOUK'], '#ffffff', reef), move: 'water', change: 'wipe' },
      { paint: page('#c81e7a', '#1a0a4a', ['RESORTS WORLD', 'LAS VEGAS'], '#ffffff', waves('rgba(120,220,255,0.55)')), move: 'flow', change: 'push' },
      { paint: page('#0f9ac8', '#0a3a6a', ['AYU DAYCLUB', 'AYU'], '#fff0a8', waves('rgba(190,255,240,0.5)')), move: 'water', change: 'blinds' },
    ],
  });
  wrap.on(
    sheet((put) => {
      put(0, all, LOW, GLASS[0], O);
      put(0, all, GLASS[1], HIGH, O);
      put(0, WINDOWS[0], GLASS[0], GLASS[1], O);
      put(WINDOWS[1], all, GLASS[0], GLASS[1], O);
    }),
  );
  const add = (g: THREE.BufferGeometry, m: THREE.Material): void => {
    const p = new Pile();
    p.add(g);
    p.mesh(b, m);
  };
  // the window strip sits back in the wall, warm behind its glass; the edges close the wrap
  add(sheet((put) => put(WINDOWS[0], WINDOWS[1], GLASS[0], GLASS[1], 0.12)), glowing(b, 0x2a2420, 0xffc070, 0.4, 0.02));
  const black = new Pile();
  black.add(sheet((put) => put(0, all, 0, LOW, O - 0.04)));
  for (let s = WINDOWS[0]; s <= WINDOWS[1]; s += 3.2) {
    const [x, z] = at(s, 0.4);
    const r = runs[s <= corner ? 0 : 1];
    black.add(new THREE.BoxGeometry(0.16, GLASS[1] - GLASS[0], 0.6), x, y0 + (GLASS[0] + GLASS[1]) / 2, z, 0, Math.atan2(r.n[0], r.n[1]));
  }
  for (const [y, lo, hi] of [[HIGH + 0.2, 0, all], [GLASS[0], WINDOWS[0], WINDOWS[1]], [GLASS[1], WINDOWS[0], WINDOWS[1]]] as const)
    for (const [s0, s1] of [[lo, corner], [corner + 1e-6, hi]] as const) {
      const [x0, z0] = at(s0, 0.38);
      const [x1, z1] = at(s1, 0.38);
      black.add(new THREE.BoxGeometry(Math.hypot(x1 - x0, z1 - z0), y > HIGH ? 0.4 : 0.14, 0.72), (x0 + x1) / 2, y0 + y, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0));
    }
  black.mesh(b, glowing(b, 0x2c2e32, 0x0c0e14, 0.3));
  add(sheet((put) => put(0, all, 0, LOW, O - 0.04)), glowing(b, 0xd6ccba, 0x4a4032, 0.45));
  // the club's name in green over the west end, on its own piece of wall
  const [wx, wz] = at(13, -0.6);
  const face = Math.atan2(runs[0].n[0], runs[0].n[1]);
  const wall = new Pile();
  wall.add(new THREE.BoxGeometry(24, 5, 0.8), wx, y0 + 24, wz, 0, face);
  wall.mesh(b, glowing(b, 0xd8d3c8, 0x6a6458, 0.25));
  const [nx, nz] = at(13, -0.2);
  hang(b, placed(solidWords('ZOUK', "700 #px 'Segoe UI', sans-serif", 15, 3, 0.35, 0.3), nx, y0 + 24, nz, face), letterFace(b, { color: 0x3cc06a, glow: 0x3cff80, night: 0.85, day: 0.25 }), glowing(b, 0x1c5c34, 0x1c5c34, 0.2));
}
