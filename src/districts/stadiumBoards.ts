// The boards inside Allegiant Stadium: the big one over the south end, the two beside the glass doors, the bands of light along the fronts of the tiers and the
// televisions on the concourse. They all show one picture, which is drawn again a few times a second: the score, the noise meter, a cat, and what Lou is
// doing on the grass. The south board shows all of it, the others its middle.
import * as THREE from 'three';
import { CLUB, DEG, outOf, radiusAt } from '../realMap/stadiumFacts.ts';
import { AISLES, TIERS, FRONT, rowsIn, runT } from '../realMap/stadiumBowl.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Ctx } from './heroParisKit.ts';
import { SANS, fill, type } from './placeKit.ts';
import { Sheeting } from './stadiumShell.ts';
import { C, ROUND, between, stand, wallPaint } from './stadiumStands.ts';
import type { V3 } from './stadiumStands.ts';

export const PX = { w: 1024, h: 202, mid: 0.62 } as const;
const [W, H] = [PX.w, PX.h];
/** The middle part, which every board shows. */
const [M0, M1] = [W * (0.5 - PX.mid / 2), W * (0.5 + PX.mid / 2)];
const RIBBON = { w: 1024, h: 40, m: 41 } as const;

/** What the game on the boards stands at. Kept while he is away: a stadium does not forget. */
export const GAME = { home: 24, guest: 17, quarter: 4, left: 14 * 60 };
export type Show =
  | { readonly kind: 'game' }
  | { readonly kind: 'run'; readonly togo: number; readonly secs: number; readonly to: 1 | -1 }
  | { readonly kind: 'score'; readonly secs: number; readonly pay: boolean; readonly best: number }
  | { readonly kind: 'word'; readonly top: string; readonly low: string };

const [INK, SILVER, HOT] = ['#08090c', '#b9c0ca', '#ff6a1e'];
const clockText = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** A sitting cat seen from the front, `s` high, its foot at (x, y). He blinks. */
function catFace(g: Ctx, x: number, y: number, s: number, t: number): void {
  const e = (cx: number, cy: number, rx: number, ry: number, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x + cx * s, y + cy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    g.fill();
  };
  const tri = (pts: ReadonlyArray<readonly [number, number]>, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    pts.forEach(([a, b], i) => (i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s)));
    g.fill();
  };
  e(0, -0.12, 0.42, 0.34, '#8a6a48');
  for (const q of [-1, 1]) {
    tri([[q * 0.33, -0.62], [q * 0.36, -1.0], [q * 0.08, -0.84]], '#8a6a48');
    tri([[q * 0.29, -0.7], [q * 0.32, -0.9], [q * 0.16, -0.82]], '#e2a493');
  }
  e(0, -0.58, 0.37, 0.31, '#9b7852');
  // stripes, muzzle, eyes, nose, whiskers
  for (const q of [-0.12, 0, 0.12]) fill(g, '#4c3824', x + q * s - 0.018 * s, y - 0.87 * s, 0.036 * s, 0.13 * s);
  e(0, -0.47, 0.18, 0.12, '#efe2cf');
  const shut = t % 3.7 < 0.16;
  for (const q of [-1, 1]) {
    e(q * 0.15, -0.62, 0.078, shut ? 0.012 : 0.078, '#d7e36a');
    if (!shut) e(q * 0.15, -0.62, 0.026, 0.07, '#0c0c0c');
    g.strokeStyle = '#f7f1e6';
    g.lineWidth = Math.max(1, 0.012 * s);
    for (const w of [-0.03, 0.04]) {
      g.beginPath();
      g.moveTo(x + q * 0.12 * s, y - 0.46 * s);
      g.lineTo(x + q * 0.52 * s, y + (-0.48 + w) * s);
      g.stroke();
    }
  }
  tri([[-0.035, -0.53], [0.035, -0.53], [0, -0.48]], '#c4675a');
}
/** A cat at full stretch, going right (or left). */
function runner(g: Ctx, x: number, y: number, s: number, t: number, way: number): void {
  g.save();
  g.translate(x, y);
  g.scale(way * s, s);
  g.fillStyle = g.strokeStyle = '#f2f4f8';
  g.lineCap = 'round';
  const k = Math.sin(t * 16);
  g.beginPath();
  g.ellipse(0, -0.42, 0.46 + k * 0.05, 0.15, -0.05, 0, Math.PI * 2);
  g.ellipse(0.5, -0.56, 0.16, 0.14, 0, 0, Math.PI * 2);
  g.fill();
  for (const e of [0.42, 0.56]) {
    g.beginPath();
    g.moveTo(e - 0.06, -0.64);
    g.lineTo(e + 0.02, -0.82);
    g.lineTo(e + 0.07, -0.64);
    g.fill();
  }
  g.lineWidth = 0.075;
  const leg = (a: number, d: number): void => {
    g.beginPath();
    g.moveTo(a, -0.38);
    g.lineTo(a + d * 0.6, -0.18);
    g.lineTo(a + d, -0.02);
    g.stroke();
  };
  leg(0.34, 0.34 * k + 0.05);
  leg(0.28, 0.28 * k - 0.06);
  leg(-0.32, -0.34 * k + 0.02);
  leg(-0.38, -0.28 * k - 0.08);
  g.beginPath();
  g.moveTo(-0.42, -0.46);
  g.quadraticCurveTo(-0.78, -0.5, -0.86, -0.78 + k * 0.05);
  g.stroke();
  g.restore();
}

/** One look of the big picture at time `t` (seconds). */
export function drawBoard(g: Ctx, show: Show, t: number): void {
  const back = g.createLinearGradient(0, 0, 0, H);
  back.addColorStop(0, '#1b1e25');
  back.addColorStop(1, INK);
  g.fillStyle = back;
  g.fillRect(0, 0, W, H);
  const cx = W / 2;
  const mw = M1 - M0;
  // the two ends, which only the south board has: the score on the left, a cat or a word on the right
  for (const x of [M0 - 3, M1]) fill(g, '#3a3f49', x, 0, 3, H);
  const [ls, rs] = [M0 / 2, (M1 + W) / 2];
  type(g, 'HOME', ls - 44, 34, 80, 24, { font: SANS, color: SILVER });
  type(g, 'GUEST', ls + 44, 34, 80, 24, { font: SANS, color: SILVER });
  type(g, String(GAME.home), ls - 44, 92, 84, 78, { font: SANS, color: '#ffffff' });
  type(g, String(GAME.guest), ls + 44, 92, 84, 78, { font: SANS, color: '#ffffff' });
  type(g, `Q${GAME.quarter}  ${clockText(GAME.left)}`, ls, 164, 170, 38, { font: SANS, color: HOT });
  if (show.kind === 'run' || show.kind === 'score') catFace(g, rs, H - 12, 176, t);
  else {
    // a wall of silver bars that never stands still
    for (let i = 0; i < 12; i++) {
      const v = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.7 + i * 0.9) * Math.sin(t * 0.6 + i * 2.1));
      fill(g, i % 4 === 3 ? HOT : SILVER, M1 + 14 + i * 14.4, H - 14 - v * 160, 9.5, v * 160);
    }
  }
  g.save();
  g.beginPath();
  g.rect(M0, 0, mw, H);
  g.clip();
  if (show.kind === 'run') {
    fill(g, '#24502a', M0, H * 0.6, mw, H * 0.4);
    const speed = (t * 130 * -show.to) % 60;
    for (let i = -1; i < 12; i++) fill(g, 'rgba(255,255,255,.8)', M0 + i * 60 + speed, H * 0.6, 3, H * 0.4);
    type(g, String(show.togo), cx - 150, 62, 190, 104, { font: SANS, color: '#ffffff' });
    type(g, show.togo === 1 ? 'YARD TO GO' : 'YARDS TO GO', cx + 92, 48, 280, 46, { font: SANS, color: SILVER });
    type(g, `${show.secs.toFixed(1)} s`, cx + 92, 94, 260, 34, { font: SANS, color: HOT });
    runner(g, cx + show.to * (120 - show.togo * 2.4), H - 12, 92, t, show.to);
  } else if (show.kind === 'score') {
    const on = Math.floor(t * 5) % 2 === 0;
    fill(g, on ? '#c9ced6' : '#0b0c0f', M0, 0, mw, H);
    type(g, 'TOUCHDOWN', cx, 82, mw * 0.94, 128, { font: SANS, color: on ? '#101216' : '#ffffff' });
    type(g, `LOU  •  100 YARDS IN ${show.secs.toFixed(1)} s  •  BEST ${show.best.toFixed(1)} s`, cx, 172, mw * 0.9, 34, { font: SANS, color: on ? '#8a1f12' : HOT });
  } else if (show.kind === 'word') {
    type(g, show.top, cx, 76, mw * 0.9, 96, { font: SANS, color: '#ffffff' });
    type(g, show.low, cx, 158, mw * 0.86, 38, { font: SANS, color: HOT });
  } else {
    const page = Math.floor(t / 9) % 5;
    const u = t % 9;
    if (page === 0) {
      type(g, 'HOME', cx - 200, 34, 180, 32, { font: SANS, color: SILVER });
      type(g, 'GUEST', cx + 200, 34, 180, 32, { font: SANS, color: SILVER });
      type(g, String(GAME.home), cx - 200, 116, 190, 126, { font: SANS, color: '#ffffff' });
      type(g, String(GAME.guest), cx + 200, 116, 190, 126, { font: SANS, color: '#ffffff' });
      type(g, clockText(GAME.left), cx, 82, 190, 66, { font: SANS, color: HOT });
      type(g, `QUARTER ${GAME.quarter}`, cx, 142, 170, 28, { font: SANS, color: SILVER });
      type(g, 'TIME OUT, FIELD OPEN', cx, 180, 190, 20, { font: SANS, color: SILVER });
    } else if (page === 1) {
      type(g, 'MAKE SOME NOISE', cx, 44, mw * 0.9, 56, { font: SANS, color: '#ffffff' });
      for (let i = 0; i < 30; i++) {
        const v = Math.min(1, u / 3) * (0.35 + 0.65 * Math.abs(Math.sin(t * 6 + i * 1.3)));
        fill(g, i > 22 ? '#e0342a' : i > 15 ? '#f0b02a' : SILVER, M0 + 22 + i * 19.8, H - 14 - v * 104, 14, v * 104);
      }
    } else if (page === 2) {
      catFace(g, M0 + 118, H - 6, 184 + Math.sin(t * 2) * 5, t);
      type(g, 'CAT CAM', cx + 90, 70, 350, 82, { font: SANS, color: '#ffffff' });
      type(g, 'WAVE. OR LICK SOMETHING.', cx + 90, 140, 350, 36, { font: SANS, color: HOT });
    } else if (page === 3) {
      // a ball that goes over the posts
      for (const q of [-1, 1]) fill(g, '#f2c62a', cx + 170 + q * 62 - 3, 24, 6, 96);
      fill(g, '#f2c62a', cx + 108, 118, 124, 6);
      fill(g, '#f2c62a', cx + 167, 122, 6, 80);
      const k = Math.min(1, u / 2.6);
      g.save();
      g.translate(M0 + 40 + k * (cx + 130 - M0), H - 20 - Math.sin(k * 2.1) * 150);
      g.rotate(t * 7);
      g.fillStyle = '#a4582c';
      g.beginPath();
      g.ellipse(0, 0, 19 - k * 7, 12 - k * 4, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
      type(g, k >= 1 ? 'IT IS GOOD' : 'KICK IS UP', cx - 120, 78, 330, 70, { font: SANS, color: '#ffffff' });
      type(g, 'NOBODY ASKED THE CAT', cx - 120, 134, 320, 26, { font: SANS, color: HOT });
    } else {
      type(g, '100 YARDS, 40 SECONDS', cx, 60, mw * 0.92, 66, { font: SANS, color: '#ffffff' });
      type(g, 'ONE END ZONE TO THE OTHER, IN BOUNDS', cx, 116, mw * 0.92, 34, { font: SANS, color: SILVER });
      type(g, 'CATS MAY ENTER THE FIELD AT ANY AISLE', cx, 164, mw * 0.86, 28, { font: SANS, color: HOT });
      runner(g, M0 - 60 + (((t * 190) % (mw + 120)) + mw + 120) % (mw + 120), H - 2, 34, t, 1);
    }
  }
  g.restore();
}
/** The band of light: what it says on a common day above, a touchdown below. */
function drawRibbon(g: Ctx): void {
  const { w, h } = RIBBON;
  fill(g, '#0c0d11', 0, 0, w, h);
  type(g, 'LAS VEGAS   •   HOLD THE LINE   •   LAS VEGAS   •   SILVER AND BLACK   •', w / 2, h / 2, w * 0.98, h * 0.66, { font: SANS, color: '#e8ecf2' });
  fill(g, '#ff7a24', 0, h, w, h);
  type(g, 'TOUCHDOWN   •   TOUCHDOWN   •   TOUCHDOWN   •   TOUCHDOWN   •', w / 2, h * 1.5, w * 0.98, h * 0.74, { font: SANS, color: '#0b0c0f' });
}

export interface Boards {
  /** Every frame; `on`: somebody inside can see them. */
  update(time: number, show: Show, on: boolean): void;
}

export function* buildBoards(b: DistrictBuilder, screens: Sheeting): Generator<string, Boards> {
  const canvas = b.res.canvas(W, H);
  const g = canvas.getContext('2d') as Ctx;
  drawBoard(g, { kind: 'game' }, 0);
  const map = b.res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const paint = b.res.material(new THREE.MeshBasicMaterial({ map, vertexColors: true }));
  const strip = b.res.canvas(RIBBON.w, RIBBON.h * 2);
  drawRibbon(strip.getContext('2d') as Ctx);
  const band = b.res.texture(new THREE.CanvasTexture(strip));
  band.colorSpace = THREE.SRGBColorSpace;
  band.wrapS = THREE.RepeatWrapping;
  band.anisotropy = 8;
  const bandPaint = b.res.material(new THREE.MeshBasicMaterial({ map: band, vertexColors: true }));
  yield 'stadium board pictures';

  const face = new Sheeting();
  const body = new Sheeting();
  /** A board from `a` to `e` as they are seen from the field, left to right. */
  const board = (a: readonly [number, number], e: readonly [number, number], y0: number, y1: number, u0: number, u1: number): void => {
    const [dx, dz] = [e[0] - a[0], e[1] - a[1]];
    const l = Math.hypot(dx, dz);
    // (towards the field: to the right of the way from left to right)
    const [nx, nz] = [-dz / l, dx / l];
    const inward = nx * a[0] + nz * a[1] < 0 ? 1 : -1;
    const p = (q: readonly [number, number], out: number, y: number, grow = 0): V3 => [q[0] + nx * out * inward + (dx / l) * grow, y, q[1] + nz * out * inward + (dz / l) * grow];
    const n: V3 = [nx * inward, 0, nz * inward];
    face.quad(face.at(p(a, 0.12, y0), n, u0, 0), face.at(p(e, 0.12, y0), n, u1, 0), face.at(p(e, 0.12, y1), n, u1, 1), face.at(p(a, 0.12, y1), n, u0, 1));
    const m = 0.45;
    body.flat(p(a, 0, y0 - m, -m), p(e, 0, y0 - m, m), p(e, 0, y1 + m, m), p(a, 0, y1 + m, -m), C.front);
    body.flat(p(e, 0, y0 - m, m), p(a, 0, y0 - m, -m), p(a, -0.8, y0 - m, -m), p(e, -0.8, y0 - m, m), C.dark);
    body.flat(p(a, -0.8, y0 - m, -m), p(a, 0, y0 - m, -m), p(a, 0, y1 + m, -m), p(a, -0.8, y1 + m, -m), C.dark);
    body.flat(p(e, 0, y0 - m, m), p(e, -0.8, y0 - m, m), p(e, -0.8, y1 + m, m), p(e, 0, y1 + m, m), C.dark);
    body.flat(p(a, 0, y1 + m, -m), p(e, 0, y1 + m, m), p(e, -0.8, y1 + m, m), p(a, -0.8, y1 + m, -m), C.dark);
  };
  const side = (1 - PX.mid) / 2;
  for (const s of [-1, 1]) {
    const [t0, t1] = [30.8 * DEG, 53.2 * DEG];
    const [near, far] = [outOf(s * t0, radiusAt(t0, 50) - 1.2), outOf(s * t1, radiusAt(t1, 50) - 1.2)];
    board(s > 0 ? near : far, s > 0 ? far : near, 26.4, 39, side, 1 - side);
  }
  board([38, 103.4], [-38, 103.4], 27.3, 42.3, 0, 1);
  stand(b, 'stadium boards', face.geometry(), paint);
  stand(b, 'stadium televisions', screens.geometry(), paint);

  // ---- the bands along the fronts
  const light = new Sheeting();
  let run = 0;
  const along = (ts: readonly number[], s: number, y0: number, y1: number): void => {
    for (let i = 1; i < ts.length; i++) {
      const [[x0, z0], [x1, z1]] = [outOf(ts[i - 1], radiusAt(ts[i - 1], s)), outOf(ts[i], radiusAt(ts[i], s))];
      const l = Math.hypot(x1 - x0, z1 - z0);
      const [u0, u1] = [run / RIBBON.m, (run + l) / RIBBON.m];
      const n: V3 = [-(z1 - z0) / l, 0, (x1 - x0) / l];
      light.quad(light.at([x0, y0, z0], n, u0, 0.5), light.at([x1, y0, z1], n, u1, 0.5), light.at([x1, y1, z1], n, u1, 1), light.at([x0, y1, z0], n, u0, 1));
      run += l;
    }
  };
  const [, two, three] = TIERS;
  along(ROUND, two.s0 - FRONT.lip - 0.06, 11.5, 13.1);
  for (let r = 0; r < AISLES; r++) if (rowsIn(three, r)) {
    // (the stairs up to the third tier are open between the ends)
    const [a, e] = runT(r);
    const cut = 0.95 / radiusAt(a, three.s0);
    if (Math.cos(a) > Math.cos(CLUB.half - 0.02)) continue;
    along(between(a + cut, e - cut, 4), three.s0 - 0.06, 19.75, 21.1);
  }
  stand(b, 'stadium ribbons', light.geometry(), bandPaint);
  stand(b, 'stadium board frames', body.geometry(), wallPaint(b));
  yield 'stadium boards';
  let next = 0;
  let last = 0;
  return {
    update(time, show, on) {
      const dt = Math.min(0.2, Math.max(0, time - last));
      last = time;
      GAME.left -= dt;
      if (GAME.left <= 0) {
        GAME.left = 15 * 60;
        GAME.quarter = (GAME.quarter % 4) + 1;
        if (GAME.quarter === 1) GAME.home = GAME.guest = 0;
      }
      if (!on) return;
      const party = show.kind === 'score';
      band.offset.set((time * (party ? 0.16 : 0.03)) % 1, party ? -0.5 : 0);
      if (time < next && time > next - 1) return;
      next = time + (show.kind === 'game' || show.kind === 'word' ? 0.12 : 0.066);
      drawBoard(g, show, time);
      map.needsUpdate = true;
    },
  };
}
