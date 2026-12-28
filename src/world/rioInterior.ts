import * as THREE from 'three';
import { askewPassage, doorLine } from './askewPassage';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { ball, limb, mask, monkey } from './figureKit';
import { GUEST_SHIRTS, Kit, additiveMat, glowMat, vcMat } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { mat } from './props';
import { lazyParts, prng } from './themedKit';
import { TvWall } from './tvWall';
import { looksUsable } from './usable';
import { fixtureSpot, sportsbookCatalog } from './walkinFixtures';
import { ceilRect, floorRect, gateOf, paintMarble, pottedPalm } from './walkinKit';
import { ACROSS, AISLE, CANTEEN, CASINO, DOOR, LOUNGE, PASSAGE, atDoor } from '../realMap/rioFacts.ts';
import './rioCatalogs';

/*
 * The Rio inside, made for the true-size map from pictures of the rooms as they are since the works of 2023 to 2025: the casino under a cream ceiling that
 * runs in lit waves, over a carpet of jungle leaves in orange, teal and gold; kidney-shaped chandeliers of glass rods, pillars of dark mosaic and wood with
 * screens on them, the cage that calls itself Banco do Rio, the race and sports book round a bar with a ring of screens; the Lapa Lounge with golden
 * monkeys on its ribs; and the Canteen Food Hall. The carnival masks are the Masquerade Village's. World metres; where the rooms are: realMap/rioFacts.ts.
 */
type V = readonly [number, number, number];
const CREAM = 0xf3e8d6;
const WALNUT = 0x4a2414;
const REDWOOD = 0x6e2a16;
const BRONZE = 0x9a6a3a;
const GOLD = 0xd9ab58;
const CY = 6.4;
const FEATHERS = [0xffb52a, 0xf2561f, 0xe0287a, 0x7a2ab0, 0x1f7fd0, 0x12a58a];
const CROSS = ACROSS.z;

/** Jungle leaves over drops and ferns of orange, red, gold, teal and blue, as it lies there now. */
const jungle = (): THREE.MeshStandardMaterial =>
  carpet('rio-floor', '#8c2c1a', (ctx, S, wrap) => {
    const r = prng(77);
    const warm = ['#c8441c', '#d9782a', '#e0a23a', '#a02a1c', '#b8551e', '#6e1c18', '#d6b45a'];
    const cool = ['#2c6f86', '#22527a', '#4d8a86', '#163048', '#6f9a8a', '#d9782a', '#8c1f24'];
    const cold: [number, number][] = [[70, 250], [260, 160], [420, 60], [330, 470], [470, 330]];
    const near = (x: number, y: number): boolean => cold.some(([a, b]) => Math.hypot(Math.min(Math.abs(x - a), S - Math.abs(x - a)), Math.min(Math.abs(y - b), S - Math.abs(y - b))) < 62);
    for (let i = 0; i < 3400; i++) {
      const [x, y, a] = [r() * S, r() * S, r() * 6.3];
      const [w, h] = [2 + r() * 6.5, 1.3 + r() * 2.8];
      const c = near(x, y) ? cool : warm;
      ctx.fillStyle = c[Math.floor(r() * c.length)];
      wrap(x, y, 9, (px, py) => {
        ctx.beginPath();
        ctx.ellipse(px, py, w, h, a, 0, 6.3);
        ctx.fill();
      });
    }
    // fans of fern, in ink and in gold
    for (let i = 0; i < 26; i++) {
      const [x, y, a, l] = [r() * S, r() * S, r() * 6.3, 26 + r() * 34];
      const c = ['#1a1420', '#e9b844', '#1a1420', '#d6381c'][i % 4];
      wrap(x, y, l + 4, (px, py) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = i % 2 ? 2.4 : 1.4;
        for (let q = 0; q < 11; q++) {
          const t = a + (q - 5) * 0.16;
          ctx.beginPath();
          ctx.moveTo(px + Math.cos(t) * l * 0.25, py + Math.sin(t) * l * 0.25);
          ctx.quadraticCurveTo(px + Math.cos(t + 0.1) * l * 0.7, py + Math.sin(t + 0.1) * l * 0.7, px + Math.cos(t) * l, py + Math.sin(t) * l);
          ctx.stroke();
          if (i % 2) {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(px + Math.cos(t) * l, py + Math.sin(t) * l, 2.8, 0, 6.3);
            ctx.fill();
          }
        }
      });
    }
    // the leaves: a dull green blade cut to the rib, ink round it and in it
    const leaf = (x: number, y: number, a: number, l: number, f: string, e: string): void => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-l / 2, 0);
      const n = 6;
      for (const s of [-1, 1]) {
        for (let q = 0; q < n; q++) {
          const [t0, t1] = [s < 0 ? q / n : 1 - q / n, s < 0 ? (q + 1) / n : 1 - (q + 1) / n];
          const m = (t0 + t1) / 2;
          const w = Math.sin(m * Math.PI) ** 0.7 * l * 0.27;
          ctx.quadraticCurveTo(-l / 2 + (m + 0.06) * l, s * w * 1.35, -l / 2 + t1 * l, q === n - 1 ? 0 : s * w * 0.62);
        }
      }
      ctx.closePath();
      ctx.fillStyle = f;
      ctx.fill();
      ctx.strokeStyle = e;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-l * 0.62, 0);
      ctx.lineTo(l / 2, 0);
      for (let q = 1; q < 12; q++) for (const s of [-1, 1]) {
        const u = -l / 2 + (q / 12.6) * l;
        ctx.moveTo(u, 0);
        ctx.lineTo(u + l * 0.08, s * Math.sin((q / 12.6) * Math.PI) * l * 0.21);
      }
      ctx.stroke();
      ctx.restore();
    };
    const spots = [[60, 70, 0.5, 118], [196, 40, 2.4, 92], [330, 96, 1.1, 124], [452, 150, 2.9, 96], [120, 176, 1.9, 104], [240, 236, 0.2, 128], [388, 262, 2.2, 104], [40, 320, 2.7, 100], [160, 344, 0.9, 122], [300, 360, 1.5, 96], [440, 402, 0.4, 126], [86, 452, 1.3, 98], [226, 466, 2.6, 118], [360, 484, 0.1, 92], [500, 500, 1.8, 104]];
    for (const [i, [x, y, a, l]] of spots.entries()) wrap(x, y, l * 0.7, (px, py) => leaf(px, py, a, l, ['#5f7f62', '#47706c', '#8f9458', '#6d8a78', '#b08a4a'][i % 5], ['#1c2a22', '#12262e', '#3a2a14', '#1c2a26', '#4a2412'][i % 5]));
  });
/** Pale wood cut in long upright waves, as behind their screens and machines. */
const waved = (): THREE.MeshStandardMaterial =>
  carpet('rio-waves', '#c9ad86', (ctx, S) => {
    const n = 32;
    for (let i = -1; i <= n; i++) {
      const x0 = (i / n) * S;
      const line = (dx: number, c: string, w: number): void => {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (let y = -8; y <= S + 8; y += 8) {
          const t = (y / S) * Math.PI * 2;
          ctx.lineTo(x0 + dx + Math.sin(t + i * 0.78) * 5 + Math.sin(t * 2 + i * 1.9) * 3, y);
        }
        ctx.stroke();
      };
      line(0, 'rgba(74,48,26,0.75)', 2.6);
      line(3.4, 'rgba(255,240,212,0.65)', 3);
      line(8.5, i % 3 ? 'rgba(150,114,74,0.3)' : 'rgba(230,206,166,0.4)', 5);
    }
  });

/** Black marble with white veins, in slabs. */
const nero = (): THREE.MeshStandardMaterial =>
  carpet('rio-nero', '#14110f', (ctx, S) => {
    paintMarble(ctx, S, S, '#15110f', '#d8cdbd', 31, 22);
    const r = prng(8);
    for (let i = 0; i < 9; i++) {
      // the broad veins, white and gold, in broken pieces
      let [x, y, a] = [r() * S, r() * S, 0.5 + r() * 0.6];
      ctx.strokeStyle = i % 3 ? 'rgba(236,226,208,0.7)' : 'rgba(206,150,84,0.75)';
      for (let q = 0; q < 9; q++) {
        const [px, py] = [x, y];
        a += (r() - 0.5) * 0.9;
        x += Math.cos(a) * 24;
        y += Math.sin(a) * 24;
        ctx.lineWidth = 0.8 + r() * 4.6;
        for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
          ctx.beginPath();
          ctx.moveTo(px + dx, py + dy);
          ctx.lineTo(x + dx, y + dy);
          ctx.stroke();
        }
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 2;
    for (const u of [0, S / 2]) {
      ctx.beginPath();
      ctx.moveTo(u, 0);
      ctx.lineTo(u, S);
      ctx.moveTo(0, u);
      ctx.lineTo(S, u);
      ctx.stroke();
    }
  }, 0.42);
/** Little tiles of glass, deep blue, with a ribbon of carnival colours that winds up through them. */
const mosaic = (): THREE.MeshStandardMaterial =>
  carpet('rio-mosaic', '#0c0f1c', (ctx, S) => {
    const r = prng(3);
    const n = 32;
    const a = S / n;
    const deep = ['#1c2a5a', '#24407a', '#16203f', '#2f558f', '#1a3a5c', '#101830'];
    const hot = ['#c8402a', '#e2852a', '#e9b844', '#b02a5a', '#e2852a', '#c8402a'];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const d = (((i - 7 - Math.sin((j / n) * Math.PI * 2) * 4.4) % 16) + 16) % 16;
      ctx.fillStyle = d < 5 ? hot[Math.floor(d + r() * 1.4) % 6] : deep[Math.floor(r() * 6)];
      ctx.fillRect(i * a + 1, j * a + 1, a - 2, a - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      if (r() < 0.3) ctx.fillRect(i * a + 2, j * a + 2, a - 5, 3);
    }
  }, 0.35);
/** Polished concrete, patched and cracked. */
const concrete = (): THREE.MeshStandardMaterial =>
  carpet('rio-concrete', '#73695e', (ctx, S, wrap) => {
    const r = prng(5);
    const c = ['rgba(170,158,142,0.1)', 'rgba(50,44,38,0.09)', 'rgba(150,116,88,0.1)', 'rgba(120,112,104,0.1)'];
    for (let i = 0; i < 700; i++) {
      const [x, y, a, b2, t] = [r() * S, r() * S, 4 + r() * 42, 4 + r() * 24, r() * 3];
      ctx.fillStyle = c[i % 4];
      wrap(x, y, 60, (px, py) => {
        ctx.beginPath();
        ctx.ellipse(px, py, a, b2, t, 0, 6.3);
        ctx.fill();
      });
    }
    ctx.strokeStyle = 'rgba(38,32,28,0.6)';
    ctx.lineWidth = 1.3;
    for (const [x0, y0] of [[0, 140], [0, 390]]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (let i = 1; i <= 18; i++) ctx.lineTo((i * S) / 18, y0 + (i === 18 ? 0 : (r() - 0.5) * 44));
      ctx.stroke();
    }
  }, 0.28);
/** The dark red panels between the lounge's ribs, all over leaves. */
const plush = (): THREE.MeshStandardMaterial =>
  carpet('rio-plush', '#5a1a14', (ctx, S, wrap) => {
    const r = prng(19);
    for (let i = 0; i < 420; i++) {
      const [x, y, a, l] = [r() * S, r() * S, r() * 6.3, 12 + r() * 16];
      ctx.strokeStyle = ['#a8402a', '#c8743a', '#7a261c', '#d89a5a', '#8c3040'][i % 5];
      ctx.lineWidth = 3.4;
      wrap(x, y, 34, (px, py) => {
        ctx.beginPath();
        ctx.arc(px, py, l, a, a + 1.7);
        ctx.stroke();
      });
    }
  });

/** The back of a tub chair: a wall that comes round from arm to arm, highest behind, darker inside and at its foot. */
function tubBack(cloth: number, dark: number): THREE.BufferGeometry {
  const n = 18;
  const [p, c, ix]: [number[], number[], number[]] = [[], [], []];
  const [c0, c1] = [new THREE.Color(cloth), new THREE.Color(dark)];
  for (let i = 0; i <= n; i++) {
    const t = -0.6 + (i / n) * (Math.PI + 1.2);
    const top = 0.88 - (Math.abs(i / n - 0.5) * 2) ** 2.4 * 0.24;
    for (const [r, y, q] of [[0.36, 0.24, c1], [0.45, 0.24, c1], [0.47, 0.5, c0], [0.46, top - 0.03, c0], [0.42, top, c0], [0.37, top - 0.03, c0], [0.34, 0.44, c1]] as const) {
      p.push(Math.cos(t) * r, y, -Math.sin(t) * r);
      c.push(q.r, q.g, q.b);
    }
  }
  const m = 7;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [a, b2, d, e] = [i * m + j, i * m + ((j + 1) % m), (i + 1) * m + j, (i + 1) * m + ((j + 1) % m)];
    ix.push(a, d, e, a, e, b2);
  }
  // the ends of the arms
  for (const [i, s] of [[0, 1], [n, -1]]) for (let j = 1; j < m - 1; j++) ix.push(i * m, i * m + (s > 0 ? j : j + 1), i * m + (s > 0 ? j + 1 : j));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/** A tub chair of velvet: a round seat in a back that comes round to both arms, on thin legs. Free, or with somebody in it. */
function tub(f: Fitout, x: number, z: number, rot: number, cloth: number, guest: boolean): void {
  f.b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, 0.46, true);
  if (!guest) f.b.seat({ kind: 'chair', x, y: 0, z, h: 0.45, yaw: rot, furniture: true, reach: 1.5 });
  const dark = new THREE.Color(cloth).multiplyScalar(0.72).getHex();
  f.draw((k, ppl) => {
    k.at(x, 0, z, rot, () => {
      k.cyl(vcMat(0.95), cloth, 0, 0.36, 0.02, 0.35, 0.31, 0.2, 18);
      // (the open side of the back looks to +z)
      k.painted(tubBack(cloth, dark), vcMat(0.95), 0, 0, 0);
      for (const [lx, lz] of [[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]]) limb(k, vcMat(0.35, 0.7), BRONZE, [lx, 0.28, lz], [lx * 1.35, 0, lz * 1.35], 0.022, 0.014, 6);
    });
    if (guest) ppl.seated.push({ x: x + Math.sin(rot) * 0.05, z: z + Math.cos(rot) * 0.05, rot, shirt: GUEST_SHIRTS[Math.abs(Math.round(x * 3 + z * 7)) % GUEST_SHIRTS.length] });
  });
}
/** A closed bent line round (cx, cz), one point a step: what the ceiling, its lamps and its light are cut along. */
function kidney(cx: number, cz: number, rx: number, rz: number, turn: number, n: number, s = 1): [number, number][] {
  return Array.from({ length: n }, (_, i): [number, number] => {
    const t = (i / n) * Math.PI * 2;
    const r = (1 - 0.3 * Math.exp(-(((t - Math.PI / 2) / 0.62) ** 2)) + 0.1 * Math.sin(3 * t + 0.6)) * s;
    const [x, z] = [Math.cos(t) * rx * r, Math.sin(t) * rz * r];
    return [cx + x * Math.cos(turn) - z * Math.sin(turn), cz + x * Math.sin(turn) + z * Math.cos(turn)];
  });
}
/** A strip between two closed lines (or the same one at two heights), its colour running from the one to the other. */
function strip(k: Kit, m: THREE.Material, a: readonly [number, number][], ya: number, ca: number, b: readonly [number, number][], yb: number, cb: number): void {
  const n = a.length;
  const [p, c, ix]: [number[], number[], number[]] = [[], [], []];
  const [p0, p1] = [new THREE.Color(ca), new THREE.Color(cb)];
  for (let i = 0; i <= n; i++) {
    p.push(a[i % n][0], ya, a[i % n][1], b[i % n][0], yb, b[i % n][1]);
    c.push(p0.r, p0.g, p0.b, p1.r, p1.g, p1.b);
    // seen from outside and from below
    if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(((n + 1) * 4)).fill(0), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  k.painted(g, m, 0, 0, 0);
}
function lidOf(k: Kit, m: THREE.Material, color: number, ring: readonly [number, number][], y: number): void {
  const s = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ShapeGeometry(s, 1);
  g.rotateX(Math.PI / 2);
  k.add(g, m, color, 0, y, 0);
}
/** One wave of the ceiling: lids of cream, each a step under the last and smaller, light welling out of the slot over every one and running over the lid
 *  above it. (Drawn unlit: the light is painted in, as the room's own lamps do not reach up there.) */
const LID = 0.18;
const DROP = 0.21;
const lidY = (i: number): number => CY - 0.12 - (i + 1) * DROP;
function wave(k: Kit, cx: number, cz: number, rx: number, rz: number, turn: number, lids: number): void {
  const N = 44;
  const m = Math.min(rx, rz);
  const at = (s: number): [number, number][] => kidney(cx, cz, rx, rz, turn, N, s);
  for (let i = 0; i < lids; i++) {
    const s = 1 - i * LID;
    const y = lidY(i);
    const edge = at(s);
    const back = at(s - 0.3 / m);
    lidOf(k, glowMat(), [0x897660, 0x907c64, 0x978269, 0x9e886e][i], edge, y);
    strip(k, glowMat(), edge, y + 0.09, 0xfff3dc, edge, y, 0xead6b4);
    strip(k, glowMat(), back, y + DROP, 0xffd79a, back, y + 0.08, 0xffe9c4);
    const top = y + DROP - 0.012;
    strip(k, additiveMat(), back, top, 0xb08c5c, at(s + 0.35 / m), top, 0x54422a);
    strip(k, additiveMat(), at(s + 0.35 / m), top, 0x54422a, at(s + 1.5 / m), top, 0x000000);
  }
}
/** A chandelier of glass rods, bent like the ceiling it hangs from. */
function rods(k: Kit, cx: number, y: number, cz: number, rx: number, rz: number, turn: number, top: number): void {
  const r = prng(Math.round(cx * 13 + cz * 7) >>> 0);
  for (const [s, n, len] of [[1, 54, 0.75], [0.72, 38, 0.95], [0.42, 20, 1.1]] as const) {
    for (const [x, z] of kidney(cx, cz, rx, rz, turn, n, s)) {
      const l = len * (0.82 + r() * 0.3);
      k.box(glowMat(), [0xffe9c8, 0xfff4de, 0xf6d8a8, 0xffdfae][Math.floor(r() * 4)], x, y - l / 2, z, 0.085, l, 0.085, r() * 1.5);
    }
  }
  const ring = kidney(cx, cz, rx, rz, turn, 44, 1.04);
  strip(k, vcMat(0.3, 0.8), ring, y + 0.12, GOLD, ring, y - 0.06, GOLD);
  lidOf(k, vcMat(0.4, 0.5), 0xc8a468, ring, y + 0.02);
  for (const [x, z] of kidney(cx, cz, rx, rz, turn, 5, 0.6)) k.cyl(vcMat(0.3, 0.8), GOLD, x, (y + top) / 2, z, 0.02, 0.02, top - y, 5);
}
/** A pillar as they are there: wood at the foot, dark mosaic up the shaft, screens round its head. Solid. */
function pillar(f: Fitout, tv: TvWall, x: number, z: number, wood: boolean, i: number): void {
  f.solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5, CY, (k) => {
    k.box(vcMat(0.5), WALNUT, x, 0.5, z, 1.04, 1, 1.04);
    k.box(vcMat(0.3, 0.8), BRONZE, x, 1.02, z, 1.08, 0.05, 1.08);
    if (wood) {
      k.box(vcMat(0.45), REDWOOD, x, CY / 2 + 0.5, z, 0.96, CY - 1, 0.96);
      for (let y = 1.5; y < CY; y += 0.62) k.box(vcMat(0.4), 0x4a1a0e, x, y, z, 0.975, 0.02, 0.975);
    } else {
      k.box(vcMat(0.35, 0.3), 0x232a40, x, CY / 2 + 0.5, z, 0.92, CY - 1, 0.92);
      for (const [dx, dz, ry] of [[0, 0.47, 0], [0, -0.47, Math.PI], [0.47, 0, Math.PI / 2], [-0.47, 0, -Math.PI / 2]] as const) facing(k, mosaic(), x + dx, (CY + 1.05) / 2, z + dz, 0.94, CY - 1.05, ry, 1.88);
    }
    k.box(vcMat(0.4), 0x0c0c10, x, 4.45, z, 1.36, 0.92, 1.36);
  });
  const shots = ['promo', 'football', 'nap', 'race', 'hoops', 'odds', 'golf', 'studio'] as const;
  for (const [q, [dx, dz, ry]] of ([[0, 0.69, 0], [0.69, 0, Math.PI / 2], [0, -0.69, Math.PI], [-0.69, 0, -Math.PI / 2]] as const).entries()) tv.flat(x + dx, 4.45, z + dz, ry, 1.26, 0.72, shots[(i * 3 + q) % 8], shots[(i + q * 3 + 1) % 8]);
}

// ---------------------------------------------------------------- the casino

export function buildRioCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, 'Rio', [1024, 1024]);
  const tv = new TvWall();
  const inX1 = x1 - 0.6;
  const inZ0 = z0 + 0.6;
  // ---- the race and sports book: a bar of red wood under a ring of screens, a wall of them behind rows of armchairs, the windows
  const [bx, bz] = [-1377.4, -227.6];
  const BAR: BarLook = { top: 0x2c2a30, front: REDWOOD, trim: 0x2a1410, stool: 0x243a5e, glow: 0xff9a4a, bartender: [0x17181c, 0x1f4a86] };
  f.bar(bx, bz, 7.6, 4.2, BAR, 'rio-bookbar', 'The Photo Finish Bar (Rio)', 'a tall draft, eight wings, a losing ticket', 41);
  const book = f.sheet.text(700, 128, 'RACE & SPORTSBOOK', '#fff6e4', '#4a1c10', 'Arial, sans-serif', 'EVERY RACE  •  EVERY GAME  •  ONE CAT', '#c88a4a');
  const [rw, rd, ry0, rh] = [9, 5.6, 3.25, 1.05];
  for (const [i, [dx, dz, ry, w]] of ([[0, rd / 2, 0, rw], [rw / 2, 0, Math.PI / 2, rd], [0, -rd / 2, Math.PI, rw], [-rw / 2, 0, -Math.PI / 2, rd]] as const).entries()) {
    const n = i % 2 ? 3 : 5;
    for (let q = 0; q < n; q++) {
      const u = (q + 0.5) / n - 0.5;
      tv.flat(bx + dx * 1.004 + Math.cos(ry) * u * w, ry0 + rh / 2, bz + dz * 1.004 - Math.sin(ry) * u * w, ry, w / n - 0.02, rh - 0.12, (['lines', 'hockey', 'odds', 'soccer', 'tote'] as const)[(q + i) % 5], (['promo', 'race', 'dunk', 'quarterback', 'tennis'] as const)[(q * 2 + i) % 5]);
    }
  }
  f.draw((k, _p, sheet) => {
    // the ring the screens hang on, and the wooden board with the name before it
    for (const s of [-1, 1]) {
      k.box(vcMat(0.4), 0x0b0b10, bx, ry0 + rh / 2, bz + s * (rd / 2 - 0.14), rw, rh, 0.26);
      k.box(vcMat(0.4), 0x0b0b10, bx + s * (rw / 2 - 0.14), ry0 + rh / 2, bz, 0.26, rh, rd);
      k.box(glowMat(), 0x3a8aff, bx, ry0 - 0.02, bz + s * (rd / 2 - 0.05), rw, 0.03, 0.05);
      for (const t of [-1, 1]) k.cyl(vcMat(0.4, 0.6), 0x2a2a30, bx + s * (rw / 2 - 0.5), (ry0 + rh + CY) / 2, bz + t * (rd / 2 - 0.5), 0.04, 0.04, CY - ry0 - rh, 6);
    }
    k.box(vcMat(0.4), REDWOOD, bx, 5.02, bz + rd / 2 + 0.5, 6.2, 1.06, 0.14);
    for (const s of [-1, 1]) {
      k.box(vcMat(0.4), 0x9a5a30, bx + s * 2.75, 5.02, bz + rd / 2 + 0.58, 0.5, 0.86, 0.04);
      k.box(glowMat(), 0xffd9a0, bx + s * 2.75, 5.36, bz + rd / 2 + 0.62, 0.34, 0.05, 0.05);
      k.cyl(vcMat(0.3, 0.8), BRONZE, bx + s * 2.2, 5.98, bz + rd / 2 + 0.5, 0.03, 0.03, 0.86, 6);
    }
    sheet.quad(k, book, bx, 5.02, bz + rd / 2 + 0.58, 4.8, 0.88, 0);
  });
  // its wall of screens
  const [wx, ww] = [-1376.4, 15];
  const cells = [['race', 'tote'], ['football', 'quarterback'], ['hoops', 'dunk'], ['odds', 'lines']] as const;
  cells.forEach(([p, q], i) => tv.flat(wx - ww / 2 + (i + 0.5) * (ww / 4), 3.55, inZ0 + 0.36, 0, ww / 4 - 0.03, 2.2, p, q));
  tv.ticker((u, v) => [wx + (u - 0.5) * ww, 2.12 + v * 0.3, inZ0 + 0.36], 1, ww, 0.3, 0);
  f.draw((k) => {
    k.box(vcMat(0.4), 0x0b0b10, wx, 3.4, inZ0 + 0.17, ww + 0.3, 2.75, 0.34);
    k.box(glowMat(), 0xffb060, wx, 1.96, inZ0 + 0.3, ww, 0.04, 0.04);
    k.box(vcMat(0.5), REDWOOD, wx, 0.95, inZ0 + 0.1, ww + 0.3, 1.9, 0.14);
  });
  for (const [r, z] of [-237.6, -235].entries()) for (let i = 0; i < 6; i++) {
    const x = wx - 5.6 + i * 2.24;
    f.chair(x, z, Math.PI, 0xe8dcc8, BRONZE, (i * 5 + r * 3) % 7 === 2);
    f.draw((k) => k.box(vcMat(0.55), 0x2b4a78, x, 0.62, z + 0.45, 0.6, 0.56, 0.06));
  }
  // the windows on its east wall
  const [cz, cw] = [-227.6, 9.6];
  f.solid(inX1 - 1.7, inX1 - 1.05, cz - cw / 2, cz + cw / 2, 1.25, (k, ppl) => {
    k.box(vcMat(0.45), REDWOOD, inX1 - 1.38, 0.56, cz, 0.62, 1.12, cw);
    k.box(vcMat(0.2, 0.3), 0x24262c, inX1 - 1.4, 1.15, cz, 0.78, 0.07, cw + 0.1);
    k.box(glowMat(), 0xffa850, inX1 - 1.71, 0.98, cz, 0.03, 0.06, cw - 0.2);
    k.box(vcMat(0.5), WALNUT, inX1 - 0.1, 1.7, cz, 0.16, 3.4, cw + 0.4);
    for (let i = 0; i < 4; i++) {
      const z = cz - cw / 2 + (i + 0.5) * (cw / 4);
      if (i) k.box(vcMat(0.45), WALNUT, inX1 - 1.3, 1.5, z - cw / 8, 0.7, 0.7, 0.06);
      k.box(glowMat(), 0x9ad0ff, inX1 - 1.24, 1.38, z + 0.4, 0.03, 0.3, 0.44);
      if (i !== 2) ppl.standing.push({ x: inX1 - 0.72, z, rot: -Math.PI / 2, shirt: 0xf4efe6, vest: 0x1f4a86 });
    }
    k.box(vcMat(0.4), 0x0b0b10, inX1 - 0.7, 2.75, cz, 1.4, 0.16, cw + 0.4);
  });
  f.solid(inX1 - 1.05, inX1, cz - cw / 2 - 0.2, cz - cw / 2, 3.4, (k) => k.box(vcMat(0.45), REDWOOD, inX1 - 0.86, 1.36, cz - cw / 2 - 0.1, 1.7, 2.72, 0.2));
  f.solid(inX1 - 1.05, inX1, cz + cw / 2, cz + cw / 2 + 0.2, 3.4, (k) => k.box(vcMat(0.45), REDWOOD, inX1 - 0.86, 1.36, cz + cw / 2 + 0.1, 1.7, 2.72, 0.2));
  for (let i = 0; i < 4; i++) tv.flat(inX1 - 0.17, 2.25, cz - cw / 2 + (i + 0.5) * (cw / 4), -Math.PI / 2, 2, 0.8, (['odds', 'lines', 'tote', 'odds'] as const)[i], (['lines', 'odds', 'tote', 'lines'] as const)[i]);
  fixtureSpot(b, { catalog: sportsbookCatalog('Rio'), label: 'Rio Race & Sportsbook', hint: 'a betting slip, a parlay card, wings', x: inX1 - 2.5, z: cz - cw / 2 + 0.6, ex: inX1 - 2.5, ez: cz + cw / 2 - 0.6, radius: 1.7, gaming: false });
  looksUsable('sportsbook', inX1 - 2.5, cz);

  // ---- the front desk, right by the way in
  f.desk(-1404.6, z1 - 2.3, Math.PI, 11, { body: REDWOOD, top: 0xe8dcc8, line: 0xffc070, back: 0x9a7650, shirt: 0xf4efe6, vest: 0x6e1f2a }, { text: 'BEM-VINDO', sub: 'CHECK IN  •  CHECK OUT  •  ALL SUITES, NO DOGHOUSE', fg: '#fff3dc', bg: '#6e1f2a', family: 'Georgia, "Times New Roman", serif' });
  // ---- pillars at the crossing and down both sides
  const at: [number, number, boolean][] = [[-1391.4, -220.9, false], [-1383.7, -220.9, true], [-1391.4, -211.1, true], [-1383.7, -211.1, false], [-1408.6, -220.9, true], [-1408.6, -211.1, false], [-1391.4, -200.6, false], [-1383.7, -200.6, true]];
  at.forEach(([x, z, w], i) => pillar(f, tv, x, z, w, i));

  buildCasinoFloor(b, {
    id: 'rio',
    casinoName: 'Rio',
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    entrance: { side: 'south', at: (PASSAGE.x0 + PASSAGE.x1) / 2, width: PASSAGE.x1 - PASSAGE.x0, inner: true },
    extraEntrances: [{ side: 'east', at: CROSS, width: ACROSS.half * 2, inner: true }, { side: 'west', at: CROSS, width: ACROSS.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      ceil: 0xece0cc,
      trim: GOLD,
      cove: 0xffc880,
      wainscot: WALNUT,
      upperWall: 0xd6b88a,
      seat: 0x2b4a78,
      slotThemes: [5, 0, 6, 1, 7, 3],
      columns: false,
      chandeliers: false,
      bar: false,
      cashier: false,
      atm: false,
      sportsbook: false,
      highLimit: false,
      fill: 0.95,
      wallFixtures: [
        { kind: 'cage', side: 'north', u: -1404, w: 10 },
        { kind: 'atm', side: 'east', u: -196.4 },
        { kind: 'atm', side: 'west', u: -234 },
      ],
      paths: [[AISLE - 2.5, AISLE + 2.5, z0 + 0.6, z1 - 0.6], [x0 + 0.6, x1 - 0.6, CROSS - 3.2, CROSS + 3.2]],
      keepOut: [[-1385, x1, z0, CROSS], [-1417.4, -1390, z0, CROSS - 3], [-1411.2, -1398, z1 - 5.6, z1], ...at.map(([x, z]): [number, number, number, number] => [x - 1.1, x + 1.1, z - 1.1, z + 1.1])],
    },
    carpet: ['#b4502a', '#e2852a', '#2f7f9a'],
    wall: 0xb8935e,
    ceiling: 0xe8dcc8,
    light: 0xffdcb0,
    slots: { accent: '#ff8a2a', topper: 0xff8a2a, rows: [
      { x: -1377, z: -206.4, count: 7, along: 'x', facing: Math.PI },
      { x: -1377, z: -205.3, count: 7, along: 'x', facing: 0 },
      { x: -1404, z: -206.4, count: 7, along: 'x', facing: Math.PI },
      { x: -1404, z: -205.3, count: 7, along: 'x', facing: 0 },
    ] },
    slotLabel: 'Rio Slots',
    tables: [
      { game: 'blackjack', x: -1413.2, z: -224, label: 'Rio Blackjack' },
      { game: 'roulette', x: -1405, z: -224, label: 'Rio Roulette' },
      { game: 'blackjack', x: -1396.8, z: -224, label: 'Rio Blackjack' },
      { game: 'craps', x: -1413.2, z: -229.6, label: 'Rio Craps' },
      { game: 'blackjack', x: -1405, z: -229.6, label: 'Rio Blackjack' },
      { game: 'craps', x: -1396.8, z: -229.6, label: 'Rio Craps' },
      { game: 'blackjack', x: -1413.2, z: -235.2, label: 'Rio Blackjack' },
      { game: 'roulette', x: -1405, z: -235.2, label: 'Rio Roulette' },
      { game: 'blackjack', x: -1396.8, z: -235.2, label: 'Rio Blackjack' },
    ],
    felt: 0x13707a,
    guard: { kick: atDoor(0, 2) as [number, number] },
    pickups: [{ x: bx - 2.4, y: 1.3, z: bz + 1.7, amount: 5, label: 'Photo Finish Pack' }],
    tourists: [
      { pts: [[AISLE, -193], [AISLE, -214.6], [-1370, -214.6], [AISLE, -214.6]], prop: 'yard-drink' },
      { pts: [[AISLE - 1, -238], [AISLE - 1, -217.4], [-1416, -217.4], [AISLE - 1, -217.4]], prop: 'bag' },
      { pts: [[AISLE + 1, -196], [AISLE + 1, -238]], prop: 'cig' },
    ],
  });

  // ---- what hangs over it and lies under it
  const lapa = f.sheet.text(512, 96, 'LAPA LOUNGE', '#ffd9a0', '#5a1a14', 'Georgia, "Times New Roman", serif', undefined, '#d9ab58');
  const plate = f.sheet.text(520, 100, 'MASQUERADE IN THE SKY', '#ffe2a0', '#2a0e0a', 'Georgia, "Times New Roman", serif', '1997 TO 2013  •  IT FLEW OVER THIS FLOOR', '#d9ab58');
  const banco = f.sheet.text(512, 80, 'BANCO DO RIO', '#fff3dc', '#3a2414', 'Georgia, "Times New Roman", serif');
  const canteen = f.sheet.add(1000, 300, (ctx, w, hh) => {
    ctx.fillStyle = '#16181f';
    ctx.fillRect(0, 0, w, hh);
    const bulbs = (s: string, x: number, y: number, px: number, wide: number): void => {
      ctx.font = `italic bold ${px}px 'Brush Script MT', 'Segoe Script', cursive`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const [lw, c] of [[34, '#d9471f'], [22, '#f2a03a'], [6, '#fff2c0']] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = lw;
        ctx.strokeText(s, x, y, wide);
      }
      ctx.fillStyle = '#ffd98a';
      ctx.fillText(s, x, y, wide);
    };
    bulbs('Canteen', 360, 118, 190, 620);
    ctx.font = "900 46px 'Arial Black', Arial, sans-serif";
    ctx.fillStyle = '#ffffff';
    for (const [i, c] of [...'FOOD HALL'].entries()) {
      if (c === ' ') continue;
      ctx.fillStyle = '#c93a24';
      ctx.beginPath();
      ctx.arc(130 + i * 58, 250, 29, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(c, 130 + i * 58, 253);
    }
    for (const [i, c] of ['#35c8e0', '#7ae07a', '#f2d23a', '#f27a3a', '#e84a8a'].entries()) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 17;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(712 + i * 46, 36);
      ctx.lineTo(778 + i * 46, 150);
      ctx.lineTo(712 + i * 46, 264);
      ctx.stroke();
    }
  });
  const banks = (['SAMBA SEVENS', 'FEATHER FRENZY', 'LIZARD LINK', 'NINE LIVES DELUXE'] as const).map((t, i) => f.sheet.text(500, 90, t, ['#ffe27a', '#ffffff', '#c8ff7a', '#ffd9f0'][i], ['#7a1220', '#7a2ab0', '#0f4a3a', '#b01f5a'][i], '"Arial Black", Impact, sans-serif', undefined, '#ffb52a'));
  f.draw(() => void waved());
  f.draw((k) => {
    floorRect(k, jungle(), x0 + 0.6, inX1, inZ0, z1 - 0.6, 0.037, 3.6);
    ceilRect(k, glowMat(), x0 + 0.6, inX1, inZ0, z1 - 0.6, CY - 0.12, 4, 0x80705c);
    // the walls over the dado
    for (const [a, e, z, ry] of [[x0 + 0.6, inX1, inZ0 + 0.075, 0], [x0 + 0.6, PASSAGE.x0, z1 - 0.675, Math.PI], [PASSAGE.x1, inX1, z1 - 0.675, Math.PI]] as const) panel(k, a, e, z, ry);
    for (const [a, e] of [[inZ0, CROSS - ACROSS.half], [CROSS + ACROSS.half, z1 - 0.6]]) for (const [x, ry] of [[x0 + 0.675, Math.PI / 2], [inX1 - 0.075, -Math.PI / 2]] as const) panel(k, a, e, x, ry);
  });
  // the waves of the ceiling, each with its chandelier, small lamps between them
  const waves: [number, number, number, number, number, number, boolean][] = [
    [-1405, -229.4, 12, 7.6, 0.2, 4, true], [-1376.4, -236.6, 8, 4.4, 3.4, 3, false], [-1387.4, -216, 7.4, 6, 1.4, 4, true], [-1407.6, -214.4, 8.4, 4.6, 3.5, 3, true],
    [-1404.6, -198.6, 11.4, 6.2, 2.9, 4, true], [-1376.4, -203.4, 7.6, 8.6, 0.5, 4, true], [-1388, -232.8, 4.4, 5.4, 1.2, 3, false],
  ];
  for (const [x, z, rx, rz, turn, lids, lamp] of waves) f.draw((k) => {
    wave(k, x, z, rx, rz, turn, lids);
    const low = lidY(lids - 1);
    if (lamp) rods(k, x, low - 0.32, z, 1.7, 1.05, turn + 0.3, low);
  });
  f.draw((k) => {
    const lids = waves.flatMap(([cx, cz2, rx, rz, turn, n]) => Array.from({ length: n }, (_, i) => ({ y: lidY(i) - 0.012, edge: kidney(cx, cz2, rx, rz, turn, 24, 1 - i * LID) })));
    for (let x = x0 + 3; x < x1 - 2; x += 3.7) for (let z = z0 + 3; z < z1 - 2; z += 3.7) {
      // (a small lamp in the lowest lid over it)
      let y = CY - 0.135;
      for (const l of lids) if (l.y < y && holds(l.edge, x, z)) y = l.y;
      k.can(x, y, z, 0.1, 0xfff0d2);
    }
  });
  f.draw((k, _p, sheet) => {
    // names over the ways out and on the cage
    k.box(vcMat(0.4), 0x3a120c, x0 + 0.72, 5.06, CROSS, 0.1, 1.24, 6.2);
    sheet.quad(k, lapa, x0 + 0.78, 5.06, CROSS, 5.8, 1.08, Math.PI / 2);
    k.box(vcMat(0.4), 0x0c0e14, inX1 - 0.16, 5.2, CROSS, 0.16, 1.95, 6.3);
    sheet.quad(k, canteen, inX1 - 0.25, 5.2, CROSS, 6.1, 1.83, -Math.PI / 2);
    k.box(vcMat(0.4), WALNUT, -1404, 4.5, inZ0 + 1.72, 5.4, 0.8, 0.1);
    for (const s of [-1, 1]) k.cyl(vcMat(0.3, 0.8), BRONZE, -1404 + s * 2.4, 5.5, inZ0 + 1.72, 0.025, 0.025, 1.4, 5);
    sheet.quad(k, banco, -1404, 4.5, inZ0 + 1.78, 4.9, 0.77, 0);
    // a name over every bank of machines
    for (const [i, [x, z, ry]] of ([[-1377, -205.85, 0], [-1377, -205.85, Math.PI], [-1404, -205.85, 0], [-1404, -205.85, Math.PI]] as const).entries()) {
      if (i % 2 === 0) k.box(vcMat(0.4), 0x18121c, x, 4.7, z, 4.3, 0.86, 0.12);
      if (i % 2 === 0) for (const s of [-1, 1]) k.cyl(vcMat(0.3, 0.8), GOLD, x + s * 1.9, 5.45, z, 0.02, 0.02, 0.7, 5);
      sheet.quad(k, banks[i], x, 4.7, z + (ry ? -0.07 : 0.07), 4.1, 0.74, ry);
    }
  });
  // the masks: one over the aisle that looks at whoever comes in, one on either side of the ways out
  f.draw((k) => {
    mask(k, AISLE, 4.45, -206.2, 0, 1.45, 0xf4ead2, FEATHERS);
    for (const s of [-0.8, 0.8]) k.cyl(vcMat(0.3, 0.8), GOLD, AISLE + s * 0.5, 5.4, -206.36, 0.018, 0.018, 1.7, 5);
  });
  const pairs = [[x0 + 0.86, Math.PI / 2, [0x1f9a8a, 0x1f7fd0, 0x7a2ab0, 0xe0287a], 0xe2b250], [inX1 - 0.26, -Math.PI / 2, [0xffb52a, 0xf2561f, 0xe0287a], 0x1a1c2c]] as const;
  for (const [x, ry, hues, face] of pairs) for (const s of [-1, 1]) f.draw((k) => mask(k, x, 2.55, CROSS + s * 7.2, ry, 1.3, face, hues));
  f.draw((k) => {
    for (const [x, z] of [[x0 + 1.4, -206], [x0 + 1.4, -226.4], [-1391.2, z1 - 1.3], [-1383.9, z1 - 1.3]] as const) pottedPalm(k, x, z, 2.9, 0x2b3a5e);
  });
  for (const [x, z] of [[x0 + 1.4, -206], [x0 + 1.4, -226.4], [-1391.2, z1 - 1.3], [-1383.9, z1 - 1.3]]) b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 1.2, true);
  // ---- at the end of the aisle: a mask off the floats that once flew over this floor, and what the plate under it says
  f.solid(AISLE - 1.7, AISLE + 1.7, inZ0, inZ0 + 1.5, 0.9, (k, _p, sheet) => {
    k.box(vcMat(0.45), REDWOOD, AISLE, 0.4, inZ0 + 0.72, 3.4, 0.8, 1.44);
    k.box(vcMat(0.3, 0.8), GOLD, AISLE, 0.82, inZ0 + 0.72, 3.46, 0.05, 1.5);
    k.box(vcMat(0.6), 0x3a120c, AISLE, 3, inZ0 + 0.14, 5.4, 4.3, 0.12);
    for (const s of [-1, 1]) k.box(vcMat(0.3, 0.8), GOLD, AISLE + s * 2.7, 3, inZ0 + 0.16, 0.1, 4.3, 0.16);
    k.box(vcMat(0.3, 0.8), GOLD, AISLE, 5.15, inZ0 + 0.16, 5.5, 0.1, 0.16);
    k.cyl(vcMat(0.3, 0.8), GOLD, AISLE, 1.35, inZ0 + 0.62, 0.05, 0.09, 1.1, 8);
    mask(k, AISLE, 2.3, inZ0 + 0.7, 0, 2.5, 0xf4ead2, FEATHERS);
    sheet.quad(k, plate, AISLE, 0.42, inZ0 + 1.45, 2.6, 0.5, 0);
  });
  const said = [
    'The plate: “Masquerade in the Sky, 1997 to 2013. Floats full of dancers flew over this casino on rails and threw beads.” Lou looks up for a while. No beads.',
    'Under it, smaller: “Please do not touch the feathers.” Lou reads that one twice. They are very good feathers.',
  ];
  let turn = 0;
  b.shopSpots.push({
    kind: 'talk',
    position: new THREE.Vector3(AISLE, 0, inZ0 + 2.2),
    radius: 1.6,
    label: 'The mask from the sky',
    hint: 'read the plate',
    say: () => said[turn++ % said.length],
  });
  // (the passage counts as the casino: from there it is seen whole)
  const gate = gateOf(x0, x1, z0, PASSAGE.z1, h, [{ side: 'south', at: AISLE, width: PASSAGE.x1 - PASSAGE.x0 }, { side: 'east', at: CROSS, width: ACROSS.half * 2 }, { side: 'west', at: CROSS, width: ACROSS.half * 2 }]);
  f.finish('rio', gate);
  lazyParts(b, 'interior:rio-screens', gate, function* (group) {
    yield* tv.build(group);
    return [];
  });
}
const holds = (r: readonly [number, number][], x: number, z: number): boolean => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
};

/** A stretch of the waved wood from `a` to `e` along a wall, from the dado to the cove. */
function panel(k: Kit, a: number, e: number, fixed: number, ry: number): void {
  const [y0, y1] = [1.26, CY - 0.4];
  const along = Math.abs(Math.cos(ry)) > 0.5;
  facing(k, waved(), along ? (a + e) / 2 : fixed, (y0 + y1) / 2, along ? fixed : (a + e) / 2, e - a, y1 - y0, ry, 3.2);
}
/** An upright sheet of a tiled picture that repeats every `tile` metres. */
function facing(k: Kit, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, ry: number, tile: number): void {
  const p = new THREE.PlaneGeometry(w, h);
  const uv = p.getAttribute('uv') as THREE.BufferAttribute;
  for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * (w / tile), uv.getY(q) * (h / tile));
  p.rotateY(ry);
  k.add(p, m, 0xffffff, x, y, z);
}

// ---------------------------------------------------------------- the Lapa Lounge

export function buildRioLounge(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOUNGE;
  const f = new Fitout(b, 'Rio', [1024, 512]);
  const [cx, cz] = [-1432.4, CROSS];
  const look: BarLook = { top: 0x3a2418, front: 0x5a2f18, trim: 0x8a4a22, stool: 0x9a1f2a, glow: 0xffb050, bartender: [0x17181c, 0x8a3a1a] };
  const R0 = 3.5;
  f.bar(cx, cz, R0 * 2, 0, look, 'rio-lapa', 'Lapa Lounge (Rio)', 'a caipirinha, cheese bread, a monkey', 88);
  const name = f.sheet.add(420, 236, (ctx, w, hh) => {
    const s = ctx.createLinearGradient(0, 0, w, hh);
    s.addColorStop(0, '#0d2f3a');
    s.addColorStop(1, '#14505a');
    ctx.fillStyle = s;
    ctx.fillRect(0, 0, w, hh);
    ctx.strokeStyle = 'rgba(90,190,190,0.35)';
    ctx.lineWidth = 6;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 97) % w, (i * 61) % hh, 60, 14, i, 0, 3);
      ctx.stroke();
    }
    ctx.fillStyle = '#f4ead2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 74px Georgia, serif';
    ctx.fillText('LAPA', w / 2, 82);
    ctx.fillText('LOUNGE', w / 2, 154, w - 40);
  });
  f.draw((k, _p, sheet) => {
    // the front of the bar: blocks of wood end on, no two the same
    const r = prng(9);
    const n = 78;
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) {
      const a = (i / n) * Math.PI * 2;
      const d = 0.03 + r() * 0.07;
      k.box(vcMat(0.55), [0x8a5426, 0x5a3014, 0xa86a34, 0x3c1f0e, 0xc08848, 0x74421c][Math.floor(r() * 6)], cx + Math.cos(a) * (R0 + d / 2), 0.2 + j * 0.145, cz + Math.sin(a) * (R0 + d / 2), d, 0.135, 0.265, -a);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      k.box(vcMat(0.4), 0x0c0c10, cx + Math.cos(a) * 0.95, 3.02, cz + Math.sin(a) * 0.95, 0.08, 0.98, 1.66, -a);
      sheet.quad(k, name, cx + Math.cos(a) * 1.0, 3.02, cz + Math.sin(a) * 1.0, 1.56, 0.88, Math.PI / 2 - a);
    }
    k.cyl(vcMat(0.4, 0.4), 0x8a4a22, cx, 2.9, cz, 0.92, 0.8, 0.7, 16);
  });
  // ribs of orange plaster that climb from the pillars and the walls to a ring in the middle; panels of dark red between them
  const ORANGE = 0xd98a45;
  const [topY, topR] = [6.35, 1.6];
  const ribs = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const [ux, uz] = [Math.cos(a), Math.sin(a)];
    const out = i % 2 ? 8.9 : i === 0 ? x1 - cx : i === 4 ? cx - x0 - 0.35 : (z1 - z0) / 2 - 0.35;
    return { a, ux, uz, out, low: i % 2 ? 4.5 : 5 };
  });
  const under = (i: number, r: number): number => ribs[i].low + ((topY - ribs[i].low) * (ribs[i].out - r)) / (ribs[i].out - topR) - 0.26;
  f.draw((k) => {
    ceilRect(k, plush(), x0 + 0.4, x1 - 0.02, z0 + 0.4, z1 - 0.4, h - 0.04, 5);
    for (const { a, ux, uz, out, low } of ribs) {
      const len = Math.hypot(out - topR, topY - low);
      const g = new THREE.BoxGeometry(len, 0.5, 1.05);
      // broader where it stands
      const p = g.getAttribute('position');
      for (let q = 0; q < p.count; q++) p.setZ(q, p.getZ(q) * (p.getX(q) > 0 ? 1.25 : 0.62));
      g.rotateZ(Math.atan2(low - topY, out - topR));
      g.rotateY(-a);
      g.computeVertexNormals();
      k.add(g, vcMat(0.8), ORANGE, cx + ux * ((out + topR) / 2), (topY + low) / 2, cz + uz * ((out + topR) / 2));
      // the web from its back up to the ceiling
      const mid = (out + topR) / 2;
      k.box(vcMat(0.85), 0xb8682e, cx + ux * mid, (h + (topY + low) / 2) / 2 + 0.1, cz + uz * mid, out - topR, h - (topY + low) / 2, 0.3, -a);
      k.box(glowMat(), 0xffc070, cx + ux * (out - 0.9), h - 0.1, cz + uz * (out - 0.9), 1.4, 0.04, 0.9, -a);
    }
    k.cyl(vcMat(0.8), 0xe29a54, cx, topY + 0.24, cz, topR + 0.25, topR - 0.15, 0.62, 24);
    k.cyl(vcMat(0.8), ORANGE, cx, h - 0.2, cz, 1.2, 1.2, 0.4, 20);
  });
  // the chandelier over the bar: tiers of glass strips, gold hoops
  f.draw((k) => {
    for (const [i, [r, y]] of ([[1.35, 5.86], [1.28, 5.42], [1.06, 4.98], [0.78, 4.54], [0.44, 4.1]] as const).entries()) {
      const n = Math.round(r * 24);
      for (let q = 0; q < n; q++) {
        const a = ((q + (i % 2) / 2) / n) * Math.PI * 2;
        k.box(glowMat(), (q + i) % 3 ? 0xffe2b4 : 0xfff2d8, cx + Math.cos(a) * r, y - 0.24, cz + Math.sin(a) * r, 0.03, 0.46, 0.15, -a);
      }
      const hoop = new THREE.TorusGeometry(r, 0.035, 5, 28);
      hoop.rotateX(Math.PI / 2);
      k.add(hoop, vcMat(0.25, 0.85), GOLD, cx, y, cz);
    }
    k.cyl(vcMat(0.3, 0.8), GOLD, cx, 5.2, cz, 0.05, 0.05, 2.2, 8);
  });
  // six golden monkeys on the ribs
  f.draw((k) => {
    for (const [n, i, r, sw] of [[0, 1, 5.6, 0.12], [1, 2, 6.4, -0.2], [2, 3, 5.4, 0.2], [3, 5, 5.6, -0.14], [4, 6, 6.6, 0.16], [5, 7, 5.4, -0.1]] as const) {
      const { ux, uz } = ribs[i];
      monkey(k, cx + ux * r, under(i, r) + 0.04, cz + uz * r, Math.atan2(-ux, -uz) + (n % 2 ? 0.7 : -0.7), sw, 1.15);
    }
  });
  // the four pillars, a pair of pink shells alight on each side
  for (const i of [1, 3, 5, 7]) {
    const [px, pz] = [cx + ribs[i].ux * 8.9, cz + ribs[i].uz * 8.9];
    f.solid(px - 0.55, px + 0.55, pz - 0.55, pz + 0.55, h, (k) => {
      k.box(vcMat(0.55), 0xa85c2c, px, 2.4, pz, 1.1, 4.8, 1.1);
      k.box(vcMat(0.45), REDWOOD, px, 0.55, pz, 1.18, 1.1, 1.18);
      k.box(vcMat(0.8), 0xb8682e, px, (4.8 + h) / 2, pz, 0.9, h - 4.8, 0.9);
      for (const [dx, dz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]] as const) for (const s of [-1, 1]) k.at(px + dx * 0.58, 2.7 + s * 0.26, pz + dz * 0.58, ry, () => ball(k, glowMat(), s > 0 ? 0xffc4a6 : 0xffd2b8, [0, 0, 0], [0.15, 0.25, 0.07], 12));
    });
  }
  // where people sit: red tub chairs round low tables, a green and a yellow sofa in wooden frames
  const VELVET = 0xa81c2c;
  const rounds: [number, number][] = [[-1422.6, -208.6], [-1422.6, -223.4], [-1426.6, -210.6], [-1426.6, -221.4], [-1437.6, -210.2], [-1437.6, -221.8], [-1438.8, -216], [-1432.2, -209.4], [-1432.2, -222.6]];
  for (const [i, [x, z]] of rounds.entries()) {
    f.lowTable(x, z, 0xf0e8dc, BRONZE);
    for (let q = 0; q < 3; q++) {
      const a = (q / 3) * Math.PI * 2 + i * 0.9 + 0.5;
      tub(f, x + Math.cos(a) * 1.2, z + Math.sin(a) * 1.2, Math.atan2(-Math.cos(a), -Math.sin(a)), q === 1 ? 0xb87a2a : VELVET, (i * 3 + q) % 5 === 1);
    }
  }
  const sofas: [number, number, number, number, number[]][] = [
    [x0 + 1.3, -212, Math.PI / 2, 0x4a6a46, [0.7]], [x0 + 1.3, -220, Math.PI / 2, 0xc8952e, []],
    [-1435.6, z0 + 1.3, 0, 0xc8952e, [-1]], [-1427.6, z0 + 1.3, 0, 0x4a6a46, []], [-1435.6, z1 - 1.3, Math.PI, 0x4a6a46, []], [-1427.6, z1 - 1.3, Math.PI, 0xc8952e, [0.2, 1.1]],
  ];
  for (const [x, z, rot, c, taken] of sofas) {
    f.sofa(x, z, rot, 4, c, REDWOOD, taken);
    f.lowTable(x + Math.sin(rot) * 1.45, z + Math.cos(rot) * 1.45, 0xf0e8dc, BRONZE);
    f.draw((k) => k.at(x, 0, z, rot, () => {
      for (const s of [-1, 1]) for (const t of [-0.34, 0.34]) limb(k, vcMat(0.5), 0x7a4420, [s * 2.05, 0, t], [s * 2.05, 0.95, t * 0.7], 0.035, 0.05, 6);
      k.box(vcMat(0.85), c === 0x4a6a46 ? 0x1c3a30 : 0x8a5a1a, 0, 1.05, -0.38, 3.9, 0.2, 0.24);
    }));
  }
  f.draw((k) => {
    // the casino's wall, seen from this side
    for (const s of [-1, 1]) {
      const d = (z1 - z0) / 2 - ACROSS.half;
      k.box(vcMat(0.7), 0x9a5228, x1 - 0.06, h / 2, cz + s * (ACROSS.half + d / 2), 0.1, h, d);
      k.box(vcMat(0.45), REDWOOD, x1 - 0.12, 0.75, cz + s * (ACROSS.half + d / 2), 0.08, 1.5, d);
      k.box(vcMat(0.3, 0.8), GOLD, x1 - 0.12, 1.52, cz + s * (ACROSS.half + d / 2), 0.11, 0.05, d);
    }
    k.box(vcMat(0.7), 0x9a5228, x1 - 0.06, (4.2 + h) / 2, cz, 0.1, h - 4.2, ACROSS.half * 2);
    // a wood dado all round, brass over it; a mask on the long wall between the sofas
    for (const [x, z, w, d] of [[x0 + 0.46, cz, 0.08, z1 - z0 - 0.8], [(x0 + x1) / 2, z0 + 0.46, x1 - x0 - 0.8, 0.08], [(x0 + x1) / 2, z1 - 0.46, x1 - x0 - 0.8, 0.08]] as const) {
      k.box(vcMat(0.45), REDWOOD, x, 0.75, z, w, 1.5, d);
      k.box(vcMat(0.3, 0.8), GOLD, x, 1.52, z, w + 0.03, 0.05, d);
    }
    mask(k, x0 + 0.66, 2.9, cz, Math.PI / 2, 1.8, 0xf4ead2, FEATHERS);
    for (const [x, z] of [[x0 + 1.1, z0 + 1.1], [x0 + 1.1, z1 - 1.1], [x1 - 1.2, z0 + 1.1], [x1 - 1.2, z1 - 1.1]] as const) pottedPalm(k, x, z, 3, 0x8a4a22);
  });
  for (const [x, z] of [[x0 + 1.1, z0 + 1.1], [x0 + 1.1, z1 - 1.1], [x1 - 1.2, z0 + 1.1], [x1 - 1.2, z1 - 1.1]]) b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 1.2, true);
  f.finish('rio-lounge', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: CROSS, width: ACROSS.half * 2 }]));
}

// ---------------------------------------------------------------- the Canteen Food Hall

const PAINTS = [0xc8322a, 0xe0b52a, 0x5aa08a, 0xc8322a];
/** A high chair of painted pipe with a seat of slats; free, or with somebody on it. */
function pipeChair(f: Fitout, x: number, z: number, rot: number, c: number, guest: boolean): void {
  f.b.collider(x - 0.24, x + 0.24, z - 0.24, z + 0.24, 0, 0.46, true);
  if (!guest) f.b.seat({ kind: 'chair', x, y: 0, z, h: 0.48, yaw: rot, furniture: true, reach: 1.4 });
  f.draw((k, ppl) => {
    k.at(x, 0, z, rot, () => {
      const pipe = (a: V, d: V): void => limb(k, vcMat(0.4, 0.3), c, a, d, 0.018, 0.018, 5);
      for (const s of [-1, 1]) {
        pipe([s * 0.25, 0, 0.24], [s * 0.2, 0.46, 0.19]);
        pipe([s * 0.25, 0, -0.24], [s * 0.19, 0.46, -0.19]);
        pipe([s * 0.19, 0.46, -0.19], [s * 0.2, 0.92, -0.24]);
      }
      pipe([-0.2, 0.92, -0.24], [0.2, 0.92, -0.24]);
      for (let i = 0; i < 4; i++) k.box(vcMat(0.6), 0xb98a54, 0, 0.47, -0.16 + i * 0.107, 0.42, 0.025, 0.085);
      for (const y of [0.68, 0.8]) k.box(vcMat(0.6), 0xb98a54, 0, y, -0.225, 0.4, 0.08, 0.02);
    });
    if (guest) ppl.seated.push({ x: x + Math.sin(rot) * 0.04, y: 0.03, z: z + Math.cos(rot) * 0.04, rot, shirt: GUEST_SHIRTS[Math.abs(Math.round(x * 5 + z * 7)) % GUEST_SHIRTS.length] });
  });
}
function woodTable(f: Fitout, x: number, z: number, n: number, i: number): void {
  f.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0.78, (k) => {
    k.cyl(vcMat(0.5), 0xb08850, x, 0.76, z, 0.62, 0.62, 0.05, 22);
    k.cyl(vcMat(0.4, 0.5), 0x1c1c20, x, 0.38, z, 0.045, 0.045, 0.74, 8);
    k.cyl(vcMat(0.4, 0.5), 0x1c1c20, x, 0.03, z, 0.32, 0.34, 0.04, 14);
    k.box(vcMat(0.6), 0xc8322a, x + 0.16, 0.8, z - 0.1, 0.3, 0.02, 0.2, 0.4);
    k.box(vcMat(0.7), 0xe8c07a, x + 0.16, 0.83, z - 0.1, 0.2, 0.05, 0.09, 0.4);
    k.cyl(vcMat(0.4), 0xf4efe6, x - 0.2, 0.86, z + 0.14, 0.045, 0.035, 0.15, 8);
  });
  for (let q = 0; q < n; q++) {
    const a = (q / n) * Math.PI * 2 + i * 0.5;
    pipeChair(f, x + Math.cos(a) * 0.98, z + Math.sin(a) * 0.98, Math.atan2(-Math.cos(a), -Math.sin(a)), PAINTS[(q + i) % 4], (i * 5 + q * 3) % 7 === 0);
  }
}

export function buildRioCanteen(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CANTEEN;
  const f = new Fitout(b, 'Rio', [1024, 1024]);
  const cx = -1351.6;
  const fam = '"Arial Black", Impact, sans-serif';
  f.food(cx, z0 + 0.5, 0, 9, 4.4, 0xa51c20, { text: 'PHILLY ME UP', fg: '#fff6e4', bg: '#7a1216', family: fam, sub: 'THE REAL TASTE OF SOMEWHERE ELSE' }, 'rio-steak', 'Philly Me Up (Canteen)', 'a cheesesteak, cheese fries, birch beer', 0xfff0d0, [0xc8842e, 0xf0d8a0], { shirt: 0xf4efe6, vest: 0xa51c20 });
  f.food(x1 - 0.5, CROSS, -Math.PI / 2, 9, 4.4, 0xd8432a, { text: 'Tender Is the Bite', fg: '#fff6ea', bg: '#c81e1e', family: "'Brush Script MT', 'Segoe Script', cursive", sub: 'CHICKEN  •  SEVEN SAUCES  •  REGRETS' }, 'rio-chicken', 'Tender Is the Bite (Canteen)', 'four tenders, a waffle, regret', 0xffe8c0, [0xd8862a, 0xf2c060], { shirt: 0xc81e1e, vest: 0xf4efe6 });
  f.food(cx, z1 - 0.5, Math.PI, 9, 4.4, 0x2a1c16, { text: 'SLURP NO MORE', fg: '#ffe2b0', bg: '#5a1a14', family: fam, sub: 'RAMEN  •  BOWLS  •  NOISE' }, 'rio-ramen', 'Slurp No More Ramen (Canteen)', 'pork bone ramen, a tuna bowl, gyoza', 0xffd8a0, [0xb8402a, 0xf2e2c0], { shirt: 0x17181c, vest: 0x8a1f1a });
  // the round counter in the middle, pink and white down its front, a drum of painted sweets over it
  const R0 = 3.1;
  f.bar(cx, CROSS, R0 * 2, 0, { top: 0xf4efe6, front: 0xf6eef0, trim: 0xe86a8a, stool: 0x2a2a30, glow: 0xff9ac0, bartender: [0xf4efe6, 0xe86a8a] }, 'rio-sweet', 'The Sprinkle Embassy (Canteen)', 'a cone, a donut, a paper mask', 17);
  const sweets = f.sheet.add(1020, 180, (ctx, w, hh) => {
    ctx.fillStyle = '#f0a24a';
    ctx.fillRect(0, 0, w, hh);
    const r = prng(23);
    const c = ['#e84a6a', '#f7efe0', '#7a3a24', '#4aa0b0', '#f2c83a', '#f29ab8', '#8ac070'];
    const at = (x: number, y: number, fn: () => void): void => {
      for (const dx of [-w, 0, w]) {
        if (x + dx < -70 || x + dx > w + 70) continue;
        ctx.save();
        ctx.translate(x + dx, y);
        fn();
        ctx.restore();
      }
    };
    for (let i = 0; i < 46; i++) {
      const [x, y, s, t, q] = [(i * 89) % w, 24 + ((i * 53) % 132), 24 + r() * 16, r() * 0.8 - 0.4, i % 4];
      const [a, d] = [c[Math.floor(r() * 7)], c[Math.floor(r() * 7)]];
      at(x, y, () => {
        ctx.rotate(t);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#3a1a1c';
        const blob = (fill: string, px: number, py: number, rx: number, ry: number): void => {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0, 0, 7);
          ctx.fill();
          ctx.stroke();
        };
        if (q === 0) {
          ctx.fillStyle = '#d8964a';
          ctx.beginPath();
          ctx.moveTo(-s * 0.55, 0);
          ctx.lineTo(s * 0.55, 0);
          ctx.lineTo(0, s * 1.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          blob(a, 0, -s * 0.2, s * 0.62, s * 0.58);
          blob(d, 0, -s * 0.9, s * 0.42, s * 0.4);
        } else if (q === 1) {
          blob(a, 0, 0, s, s);
          blob('#f0a24a', 0, 0, s * 0.34, s * 0.34);
          for (let p = 0; p < 9; p++) {
            ctx.fillStyle = c[p % 7];
            ctx.fillRect(Math.cos(p * 0.7) * s * 0.66 - 2, Math.sin(p * 0.7) * s * 0.66 - 5, 5, 10);
          }
        } else if (q === 2) {
          blob('#f7efe0', 0, s * 0.5, s, s * 0.4);
          blob(a, 0, 0, s * 0.8, s * 0.62);
          blob('#c81e2e', 0, -s * 0.72, s * 0.2, s * 0.2);
        } else {
          blob(a, 0, 0, s * 0.7, s * 0.7);
          ctx.beginPath();
          for (let p = 0; p < 30; p++) ctx.lineTo(Math.cos(p * 0.5) * p * s * 0.022, Math.sin(p * 0.5) * p * s * 0.022);
          ctx.stroke();
        }
      });
    }
  });
  f.draw((k, _p, sheet) => {
    const n = 44;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (i % 2) k.box(vcMat(0.4), 0xe86a8a, cx + Math.cos(a) * (R0 + 0.012), 0.6, CROSS + Math.sin(a) * (R0 + 0.012), 0.03, 0.88, (Math.PI * 2 * R0) / n, -a);
    }
    // the drum, seen from outside: a band of pictures, a dark hoop at its foot and its head, struts to the ceiling
    const [r, y, dh] = [3.5, 4.2, 1.5];
    const segs = 48;
    for (let i = 0; i < segs; i++) {
      const a = ((i + 0.5) / segs) * Math.PI * 2;
      const [px, py, pw, ph] = sweets;
      // (to the right for whoever looks at it from outside is against the clock)
      sheet.quad(k, [px + 1 + ((segs - 1 - i) * (pw - 2)) / segs, py + 1, (pw - 2) / segs, ph - 2], cx + Math.cos(a) * r, y, CROSS + Math.sin(a) * r, 2 * r * Math.tan(Math.PI / segs) + 0.004, dh, Math.PI / 2 - a);
    }
    for (const [ry, c] of [[y - dh / 2, 0x1c1c20], [y + dh / 2, 0x1c1c20]] as const) {
      const hoop = new THREE.TorusGeometry(r + 0.02, 0.06, 5, 40);
      hoop.rotateX(Math.PI / 2);
      k.add(hoop, vcMat(0.4, 0.5), c, cx, ry, CROSS);
    }
    const inner = new THREE.CylinderGeometry(r - 0.05, r - 0.05, dh, 40, 1, true);
    inner.scale(-1, 1, 1);
    k.add(inner, vcMat(0.8), 0xf7efe0, cx, y, CROSS);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.cyl(vcMat(0.4, 0.5), 0x1c1c20, cx + Math.cos(a) * (r - 0.2), (y + dh / 2 + h) / 2, CROSS + Math.sin(a) * (r - 0.2), 0.03, 0.03, h - y - dh / 2, 5);
      const g = new THREE.SphereGeometry(0.16, 10, 7);
      k.add(g, glowMat(), 0xffecc8, cx + Math.cos(a) * 2, 3.5, CROSS + Math.sin(a) * 2);
      k.cyl(vcMat(0.6), 0x2a2a30, cx + Math.cos(a) * 2, (3.6 + h) / 2, CROSS + Math.sin(a) * 2, 0.012, 0.012, h - 3.6, 4);
    }
  });
  const tables: [number, number, number][] = [[-1358.4, -221.4, 3], [-1358.4, -210.8, 4], [-1355.6, -226.2, 3], [-1355.6, -205.6, 3], [-1347, -226.2, 3], [-1347, -205.6, 4], [-1344.4, -219.4, 3], [-1344.4, -212.4, 3], [-1362.8, -226.8, 4], [-1362.8, -222.6, 3], [-1359.2, -224.6, 4], [-1362.8, -209.2, 3], [-1362.8, -205, 4], [-1359.2, -207.2, 4], [-1342, -227.2, 4], [-1343.6, -223.4, 3], [-1342, -204.6, 4], [-1343.6, -208.6, 3]];
  for (const [i, [x, z, n]] of tables.entries()) woodTable(f, x, z, n, i);
  // under the open black ceiling: sheets of white grid, ducts, tubes of light; white tile up the walls
  f.draw((k) => {
    ceilRect(k, glowMat(), x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4, h - 0.07, 4, 0x0c0d0e);
    const white = 0xd8d6cf;
    for (const [gx0, gx1, gz0, gz1] of [[x0 + 1, x0 + 10, z0 + 1, z0 + 11], [x1 - 10, x1 - 1, z0 + 1, z0 + 9], [x0 + 1, x0 + 10, z1 - 11, z1 - 1], [x1 - 10, x1 - 1, z1 - 9, z1 - 1]] as const) {
      for (let x = gx0; x <= gx1 + 0.01; x += 1.2857) k.box(vcMat(0.6), white, x, h - 0.75, (gz0 + gz1) / 2, 0.05, 0.05, gz1 - gz0);
      const nz = Math.round((gz1 - gz0) / 1.25);
      for (let i = 0; i <= nz; i++) k.box(vcMat(0.6), white, (gx0 + gx1) / 2, h - 0.75, gz0 + ((gz1 - gz0) * i) / nz, gx1 - gx0, 0.05, 0.05);
      for (const [px, pz] of [[gx0, gz0], [gx1, gz0], [gx0, gz1], [gx1, gz1]]) k.box(vcMat(0.6), white, px, h - 0.37, pz, 0.03, 0.75, 0.03);
      for (let i = 0; i < 3; i++) k.box(glowMat(), 0xfff6e6, gx0 + 1.6 + i * 2.6, h - 0.8, (gz0 + gz1) / 2 + (i - 1) * 2.2, 1.7, 0.06, 0.12, 0.5);
    }
    k.cyl(vcMat(0.4, 0.6), 0x6a6e74, cx - 6.4, h - 0.5, CROSS, 0.34, 0.34, z1 - z0 - 1, 12, 0, Math.PI / 2);
    k.cyl(vcMat(0.4, 0.6), 0x6a6e74, cx + 6.2, h - 0.5, CROSS, 0.28, 0.28, z1 - z0 - 1, 12, 0, Math.PI / 2);
    for (const [x, z, w, ry] of [[(x0 + x1) / 2, z0 + 0.42, x1 - x0 - 0.8, 0], [(x0 + x1) / 2, z1 - 0.42, x1 - x0 - 0.8, Math.PI], [x1 - 0.42, CROSS, z1 - z0 - 0.8, -Math.PI / 2]] as const) {
      facing(k, tile(), x, 1.72, z, w, 3.4, ry, 2.4);
      k.box(vcMat(0.4), 0x1c1c20, x, 3.45, z, Math.abs(Math.cos(ry)) > 0.5 ? w : 0.05, 0.06, Math.abs(Math.cos(ry)) > 0.5 ? 0.05 : w);
    }
  });
  // the casino's wall, seen from this side; striped awnings along the other walls between the counters
  f.draw((k) => {
    for (const s of [-1, 1]) {
      const d = (z1 - z0) / 2 - ACROSS.half;
      k.box(vcMat(0.7), 0xe8e2d6, x0 + 0.06, h / 2, CROSS + s * (ACROSS.half + d / 2), 0.1, h, d);
      k.box(vcMat(0.5), 0xc8322a, x0 + 0.12, 0.6, CROSS + s * (ACROSS.half + d / 2), 0.06, 1.2, d);
      k.box(vcMat(0.4), 0x1c1c20, x0 + 0.12, 3.45, CROSS + s * (ACROSS.half + d / 2), 0.06, 0.06, d);
    }
    k.box(vcMat(0.7), 0xe8e2d6, x0 + 0.06, (4.2 + h) / 2, CROSS, 0.1, h - 4.2, ACROSS.half * 2);
    const awning = (x: number, z: number, ry: number, w: number, a: number, c: number): void => k.at(x, 0, z, ry, () => {
      const n = Math.round(w / 0.42);
      for (let i = 0; i < n; i++) k.box(vcMat(0.8), i % 2 ? a : c, -w / 2 + (i + 0.5) * (w / n), 3.0, 0.42, w / n, 0.04, 0.95, 0, 0.5);
      for (let i = 0; i < n; i++) k.box(vcMat(0.8), i % 2 ? a : c, -w / 2 + (i + 0.5) * (w / n), 2.66, 0.85, w / n, 0.22, 0.03);
    });
    awning(-1360.9, z0 + 0.45, 0, 9, 0xc8322a, 0xf6f0e4);
    awning(-1342.8, z0 + 0.45, 0, 7.6, 0x23463f, 0xf6f0e4);
    awning(-1360.9, z1 - 0.45, Math.PI, 9, 0x23463f, 0xf6f0e4);
    awning(-1342.8, z1 - 0.45, Math.PI, 7.6, 0xc8322a, 0xf6f0e4);
  });
  const walls = (['EAT NOW, NAP LATER', 'TRAYS UP. TAILS UP.', 'PLEASE DO NOT SIT IN THE BOWLS', 'IF IT FITS, HE SITS'] as const).map((t, i) => f.sheet.text(500, 96, t, ['#fff6e4', '#1c1c20', '#fff6e4', '#1c1c20'][i], ['#23463f', '#f2c83a', '#c8322a', '#f29ab8'][i], fam));
  f.draw((k, _p, sheet) => {
    for (const [i, [x, z, ry]] of ([[-1360.9, z0 + 0.47, 0], [-1342.8, z0 + 0.47, 0], [-1360.9, z1 - 0.47, Math.PI], [-1342.8, z1 - 0.47, Math.PI]] as const).entries()) sheet.quad(k, walls[i], x, 1.75, z, 5.4, 1.04, ry, 0xe8e8e8);
  });
  f.finish('rio-canteen', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: CROSS, width: ACROSS.half * 2 }]));
}
const tile = (): THREE.MeshStandardMaterial =>
  carpet('rio-tile', '#b9b4a8', (ctx, S) => {
    for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) {
      const [w, h] = [S / 8, S / 16];
      ctx.fillStyle = ['#f6f4ee', '#efece4', '#faf8f3', '#eae6dc'][(i * 5 + j * 3 + 20) % 4];
      ctx.fillRect(i * w + (j % 2 ? w / 2 : 0) + 1, j * h + 1, w - 2, h - 2);
    }
  });

// ---------------------------------------------------------------- the way in

/** The short passage from the doors, walls of dark mosaic with light up them. */
export function buildRioDoors(b: WorldBuilder): void {
  const { x0, x1, z0, h } = PASSAGE;
  askewPassage(b, DOOR, PASSAGE, { wall: mat(0x6e2a16, 0.6), floor: mat(0x2a201c, 0.35, 0.1), ceiling: mat(0xf0dcb8, 0.8, 0, { emissive: 0xffd9a0, emissiveIntensity: 0.45 }) });
  const k = new Kit();
  floorRect(k, jungle(), x0 + 0.35, x1 - 0.35, z0, doorLine(DOOR, x0) - 0.9, 0.034, 3.6);
  for (const [x, s] of [[x0, 1], [x1, -1]] as const) {
    const end = doorLine(DOOR, x) - 0.06;
    facing(k, mosaic(), x + s * 0.02, h / 2, (z0 + end) / 2, end - z0, h - 0.04, (s * Math.PI) / 2, 2.1);
    k.box(vcMat(0.3, 0.8), GOLD, x + s * 0.04, 0.1, (z0 + end) / 2, 0.06, 0.2, end - z0);
    for (const z of [z0 + 1.2, z0 + 3.8]) {
      k.box(vcMat(0.3, 0.8), GOLD, x + s * 0.06, 2.1, z, 0.06, 1.5, 0.3);
      k.box(glowMat(), 0xffd9a0, x + s * 0.1, 2.1, z, 0.04, 1.3, 0.16);
    }
  }
  k.flush(b.root);
  b.light(0xffd0a0, 10, 12, (x0 + x1) / 2, h - 0.6, -187, 0.9);
  b.zone('Rio Las Vegas Lobby • Doors', x0, x1, z0, doorLine(DOOR, x0));
}
export const RIO_LOUNGE_LOOK = { floor: nero, wall: 0x9a5228, ceiling: 0x5a1a14, lamp: 0xffb878 };
export const RIO_CANTEEN_LOOK = { floor: concrete, wall: 0xe8e2d6, ceiling: 0x17181a, lamp: 0xfff0dc };
