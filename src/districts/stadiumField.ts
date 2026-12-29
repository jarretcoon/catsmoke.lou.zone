// The grass inside Allegiant Stadium: its mown bands and white lines, the numbers, two black end zones with their words, the goal posts, the benches and what
// stands along the sidelines. All of it lies flat on one level (LEVEL.field); what is solid: stadiumBowl.ts.
import * as THREE from 'three';
import { FIELD, LEVEL, STADIUM_YAW, pitR } from '../realMap/stadiumFacts.ts';
import { BENCH, GOAL } from '../realMap/stadiumBowl.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Kit, box, solid } from './heroChapelKit.ts';
import { paint } from './heroLinqKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { frameOf } from './stadiumHalls.ts';
import { Sheeting } from './stadiumShell.ts';
import { rgb, stand } from './stadiumStands.ts';
import type { V3 } from './stadiumStands.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

const YARD = 0.9144;
const Y = LEVEL.field;
const up: V3 = [0, 1, 0];
const WHITE: V3 = [1, 1, 1];

/** Blades: a small picture that repeats every two metres. */
function blades(g: Ctx): void {
  const n = 128;
  g.fillStyle = '#7f9f6a';
  g.fillRect(0, 0, n, n);
  let s = 7;
  const r = (): number => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 2600; i++) {
    const v = 0.72 + r() * 0.5;
    g.fillStyle = `rgb(${Math.min(255, 120 * v)},${Math.min(255, 160 * v)},${Math.min(255, 98 * v)})`;
    g.fillRect(r() * n, r() * n, 1, 2 + r() * 3);
  }
}
/** The words and numbers: end zones in the upper half, a row of numerals below. */
const LETTERS = { w: 1024, h: 512, zone: 192, num: 96 } as const;
function letters(g: Ctx): void {
  g.clearRect(0, 0, LETTERS.w, LETTERS.h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ['LAS VEGAS', 'RAIDERS'].forEach((word, i) => {
    g.save();
    g.translate(LETTERS.w / 2, LETTERS.zone * (i + 0.53));
    g.font = `900 ${LETTERS.zone * 0.94}px "Arial Black", Impact, sans-serif`;
    g.scale((LETTERS.w * 0.94) / g.measureText(word).width, 1);
    g.lineJoin = 'round';
    g.strokeStyle = '#ffffff';
    g.lineWidth = 13;
    g.strokeText(word, 0, 0);
    g.fillStyle = '#b4bac3';
    g.fillText(word, 0, 0);
    g.restore();
  });
  g.fillStyle = '#ffffff';
  g.font = `800 ${LETTERS.num * 0.98}px Georgia, "Times New Roman", serif`;
  ['1', '2', '3', '4', '5', '0'].forEach((q, i) => g.fillText(q, 48 + i * 80, LETTERS.zone * 2 + LETTERS.num * 0.54));
}

export function* buildField(b: DistrictBuilder): Generator<string> {
  const canvas = (w: number, h: number, draw: (g: Ctx) => void, repeat = false): THREE.Texture => {
    const c = b.res.canvas(w, h);
    draw(c.getContext('2d') as Ctx);
    const t = b.res.texture(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const turf = paint(b, { map: canvas(128, 128, blades, true), roughness: 1 }, 0.08, 0.42, 1);
  const chalk = paint(b, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 0.08, 0.8, 1);
  const words = paint(b, { map: canvas(LETTERS.w, LETTERS.h, letters), roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, 0.08, 0.8, 1);
  // (white paint under the light that goes with Lou is a lamp of its own at night: duller then, and glowing evenly instead)
  b.every((_dt, _time, night) => {
    chalk.color.setScalar(1 - 0.66 * night);
    words.color.setScalar(1 - 0.66 * night);
  });
  const [line, goal] = [FIELD.x, FIELD.z];

  // ---- the ground: out to the wall in dark green, the field in ten-yard bands
  const h = new Sheeting();
  const flat = (x0: number, x1: number, z0: number, z1: number, c: V3): void => {
    const p = (x: number, z: number): number => h.at([x, Y, z], up, x / 2, z / 2, c);
    h.quad(p(x0, z1), p(x1, z1), p(x1, z0), p(x0, z0));
  };
  const [light, dark, edge, black] = [rgb(0xb8d490), rgb(0x8fb56c), rgb(0x76915c), rgb(0x2a2c30)];
  const inner = FIELD.z - FIELD.endZone;
  for (let i = 0; i < 20; i++) flat(-line, line, -inner + i * 5 * YARD, -inner + (i + 1) * 5 * YARD, i % 2 ? light : dark);
  for (const s of [-1, 1]) flat(-line, line, Math.min(s * inner, s * goal), Math.max(s * inner, s * goal), black);
  // the border: from the field's edge out to the wall, as a fan
  const rim: Array<readonly [number, number]> = [];
  for (let i = 0; i < 120; i++) {
    const t = (i / 120) * Math.PI * 2;
    rim.push([Math.sin(t) * (pitR(t) + 0.05), -Math.cos(t) * (pitR(t) + 0.05)]);
  }
  const near = (x: number, z: number): readonly [number, number] => {
    const k = Math.max(Math.abs(x) / line, Math.abs(z) / goal);
    return [x / k, z / k];
  };
  rim.forEach(([x1, z1], i) => {
    const [x2, z2] = rim[(i + 1) % rim.length];
    const [[a, c], [d, e]] = [near(x1, z1), near(x2, z2)];
    const p = (x: number, z: number): number => h.at([x, Y, z], up, x / 2, z / 2, edge);
    h.quad(p(a, c), p(d, e), p(x2, z2), p(x1, z1));
    // (a corner of the field between two of them)
    if (Math.abs(a - d) > 1e-3 && Math.abs(c - e) > 1e-3) h.tri(p(a, c), p(Math.sign(a) * line, Math.sign(c) * goal), p(d, e));
  });
  stand(b, 'stadium grass', h.geometry(), turf).receiveShadow = true;
  yield 'stadium grass';

  // ---- the lines
  const m = new Sheeting();
  const bar = (x0: number, x1: number, z0: number, z1: number, c: V3 = WHITE): void => m.flat([x0, Y + 0.004, z1], [x1, Y + 0.004, z1], [x1, Y + 0.004, z0], [x0, Y + 0.004, z0], c);
  const wide = 1.83;
  for (const s of [-1, 1]) {
    bar(Math.min(s * line, s * (line + wide)), Math.max(s * line, s * (line + wide)), -goal - wide, goal + wide);
    bar(-line, line, Math.min(s * goal, s * (goal + wide)), Math.max(s * goal, s * (goal + wide)));
    bar(-line, line, s * inner - 0.1, s * inner + 0.1);
    // the coach's box: a broken line a little farther out
    for (let i = -14; i < 14; i++) bar(s * 28 - 0.05, s * 28 + 0.05, i * 1.9, i * 1.9 + 1.1, rgb(0xf0d23c));
  }
  const hash = 2.82;
  for (let i = 1; i < 100; i++) {
    const z = -inner + i * YARD;
    if (i % 5 === 0) bar(-line, line, z - 0.055, z + 0.055);
    else for (const s of [-1, 1]) {
      bar(s * hash - 0.3, s * hash + 0.3, z - 0.05, z + 0.05);
      bar(Math.min(s * line, s * (line - 0.6)), Math.max(s * line, s * (line - 0.6)), z - 0.05, z + 0.05);
    }
  }
  for (const s of [-1, 1]) bar(-0.5, 0.5, s * (inner - 2 * YARD) - 0.05, s * (inner - 2 * YARD) + 0.05);
  stand(b, 'stadium lines', m.geometry(), chalk);
  // ---- words and numbers
  const q = new Sheeting();
  const cell = (x: number, z: number, w: number, d: number, turn: 1 | -1 | 0, u0: number, u1: number, v0: number, v1: number): void => {
    // `turn` 0: read from the south; 1 / -1: read from the side with that sign of x
    const at = (a: number, c: number): V3 => (turn === 0 ? [x + a, Y + 0.008, z - c] : [x - c * turn, Y + 0.008, z - a * turn]);
    q.quad(q.at(at(-w / 2, -d / 2), up, u0, v0), q.at(at(w / 2, -d / 2), up, u1, v0), q.at(at(w / 2, d / 2), up, u1, v1), q.at(at(-w / 2, d / 2), up, u0, v1));
  };
  const [zv, wv] = [LETTERS.zone / LETTERS.h, LETTERS.num / LETTERS.h];
  // both are read from the middle of the field looking at their end
  const mid = inner + FIELD.endZone / 2;
  cell(0, -mid, 46, 7.7, 0, 0, 1, 1 - zv, 1);
  // (the south one the other way round)
  {
    const at = (a: number, c: number): V3 => [-a, Y + 0.008, mid + c];
    q.quad(q.at(at(-22, -3.85), up, 0, 1 - zv * 2), q.at(at(22, -3.85), up, 1, 1 - zv * 2), q.at(at(22, 3.85), up, 1, 1 - zv), q.at(at(-22, 3.85), up, 0, 1 - zv));
  }
  for (const s of [-1, 1] as const) for (let i = 1; i < 10; i++) {
    const n = i <= 5 ? i : 10 - i;
    const z = -inner + i * 10 * YARD;
    const x = s * (line - 12 * YARD);
    // two digits astride the line
    for (const [k, off] of [[n - 1, -0.95], [5, 0.95]] as const) {
      const u0 = (8 + k * 80) / LETTERS.w;
      cell(x, z - off * s, 1.5, 1.85, s, u0, u0 + 80 / LETTERS.w, 1 - zv * 2 - wv, 1 - zv * 2);
    }
  }
  stand(b, 'stadium field words', q.geometry(), words).renderOrder = 1;
  yield 'stadium lines';

  // ---- goal posts, benches, and what a sideline is full of
  const k = Kit.of(b, 'block');
  const L = frameOf(b);
  const gold = 0xf2c62a;
  for (const s of [-1, 1]) {
    const post = L.at(0, s * GOAL.z);
    k.plain.post(post.x, post.z, GOAL.r, Y, 1.9, 0x15161a, 12);
    k.plain.post(post.x, post.z, 0.13, 1.9, 2.3, gold, 10);
    // the neck bends over the end line
    const from = (y: number, z: number): readonly [number, number, number] => L.p(0, y, s * z);
    k.plain.bar(from(2.25, GOAL.z), from(GOAL.bar, GOAL.z - 0.7), 0.24, gold);
    k.plain.bar(from(GOAL.bar, GOAL.z - 0.7), from(GOAL.bar, FIELD.z), 0.24, gold);
    k.plain.bar(L.p(-GOAL.half, GOAL.bar, s * FIELD.z), L.p(GOAL.half, GOAL.bar, s * FIELD.z), 0.2, gold);
    for (const e of [-1, 1]) {
      k.plain.post(...L.g(e * GOAL.half, s * FIELD.z), 0.055, GOAL.bar, GOAL.top, gold, 8);
      k.plain.bar(L.p(e * GOAL.half, GOAL.top, s * FIELD.z), L.p(e * GOAL.half + 0.9, GOAL.top - 0.12, s * FIELD.z), 0.09, 0xff6a2a);
    }
    // orange pylons at the corners of the end zones
    for (const e of [-1, 1]) for (const z of [inner, goal]) box(k.plain, L, e * (line + 0.1) - 0.08, e * (line + 0.1) + 0.08, Y, Y + 0.46, s * z - 0.08, s * z + 0.08, 0xff6a1a, false);
  }
  const people: Stander[] = [];
  for (const s of [-1, 1] as const) {
    for (const [z0, z1] of BENCH.runs) {
      const [x0, x1] = [s * BENCH.x - BENCH.half, s * BENCH.x + BENCH.half];
      box(k.metal, L, x0, x1, BENCH.h - 0.07, BENCH.h, z0, z1, 0xb4bac3);
      const back = s * (BENCH.x + BENCH.half + 0.02);
      box(k.plain, L, Math.min(back, back + s * 0.06), Math.max(back, back + s * 0.06), 0.5, 0.92, z0, z1, 0x17181c);
      for (let z = z0 + 0.6; z < z1; z += (z1 - z0 - 1.2) / 3 - 1e-6) box(k.plain, L, s * BENCH.x - 0.2, s * BENCH.x + 0.2, Y, BENCH.h - 0.07, z - 0.05, z + 0.05, 0x2c2f35, false);
      for (let z = z0 + 0.8; z < z1 - 0.4; z += 1.7) {
        const [x, zz] = L.g(s * BENCH.x, z);
        b.seat({ kind: 'bench', x, y: Y, z: zz, h: BENCH.h, yaw: STADIUM_YAW - (s * Math.PI) / 2, reach: 1.1 });
      }
    }
    // coolers on a table, a phone on a post, a big fan, bags: solid, and nothing to use
    for (const z of [-6.5, 6.5]) {
      box(k.plain, L, s * 31.6 - 0.4, s * 31.6 + 0.4, 0.72, 0.78, z - 0.95, z + 0.95, 0x22252a);
      for (const e of [-0.8, 0.8]) box(k.plain, L, s * 31.6 - 0.3, s * 31.6 + 0.3, Y, 0.72, z + e - 0.04, z + e + 0.04, 0x22252a, false);
      for (const e of [-0.45, 0.45]) {
        const [x, zz] = L.g(s * 31.6, z + e);
        k.plain.post(x, zz, 0.2, 0.78, 1.3, 0xff7a1a, 12);
        k.plain.post(x, zz, 0.21, 1.3, 1.36, 0xf4f4f2, 12);
      }
      solid(b, L, s * 31.6 - 0.4, s * 31.6 + 0.4, z - 0.95, z + 0.95, Y, 1.36);
    }
    for (const z of [-23, 23]) {
      const [x, zz] = L.g(s * 32.2, z);
      k.metal.post(x, zz, 0.42, 0.9, 1.0, 0x3a3e45, 14);
      k.plain.post(x, zz, 0.05, Y, 1.0, 0x2c2f35, 6);
      box(k.plain, L, s * 32.2 - 0.12, s * 32.2 + 0.12, 0.75, 1.75, z - 0.5, z + 0.5, 0x202329);
      box(k.metal, L, s * 32.2 - 0.16, s * 32.2 + 0.16, 0.85, 1.65, z - 0.4, z + 0.4, 0x8b929b);
      solid(b, L, s * 32.2 - 0.4, s * 32.2 + 0.4, z - 0.5, z + 0.5, Y, 1.75);
    }
    // staff: vests with cables and radios, looking at the game
    const jobs = [[29.2, -13], [29.4, -2.6], [29.1, 3.4], [29.5, 14.5], [33.6, -28], [33.8, 29], [29.3, 24], [29.2, -25]] as const;
    jobs.forEach(([x, z], i) => {
      const [px, pz] = L.g(s * x, z);
      people.push({ x: px, y: Y, z: pz, yaw: STADIUM_YAW - (s * Math.PI) / 2 + ((i * 37) % 7) * 0.12 - 0.36, pose: (['hold', 'free', 'talk', 'gawk'] as const)[i % 4], look: { top: i % 3 ? 0x1b1d22 : 0xd8e24a } });
    });
  }
  standers(b, 'stadium-sidelines', people);
  yield 'stadium sidelines';
}
