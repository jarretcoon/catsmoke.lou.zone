// The outlines of the old signs in the Neon Museum's yard, drawn by hand after photographs: each is filled once on a canvas and traced (glyphTrace.ts), so
// the sign is as solid as its letters. Straight-edged ones are given by their corners. No three.js here.
import type { Ctx } from './ledBoards.ts';

export type P = readonly [number, number];
export type Pen = (g: Ctx, w: number, h: number) => void;

/** Strokes in a box of `bw` by `bh`: M, L, C (two handles and an end), Q, Z, numbers apart by spaces. */
export function path(g: Ctx, d: string): void {
  g.beginPath();
  for (const [, op, rest] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const n = rest.trim() ? rest.trim().split(/[\s,]+/).map(Number) : [];
    if (op === 'Z') g.closePath();
    const step = op === 'C' ? 6 : op === 'Q' ? 4 : 2;
    for (let i = 0; i + step <= n.length; i += step) {
      const a = n.slice(i, i + step);
      if (op === 'M') g.moveTo(a[0], a[1]);
      else if (op === 'L') g.lineTo(a[0], a[1]);
      else if (op === 'C') g.bezierCurveTo(a[0], a[1], a[2], a[3], a[4], a[5]);
      else g.quadraticCurveTo(a[0], a[1], a[2], a[3]);
    }
  }
}
export const boxed = (g: Ctx, w: number, h: number, bw: number, bh: number): void => {
  g.scale(w / bw, h / bh);
  g.lineCap = g.lineJoin = 'round';
};

/** The Moulin Rouge's hand (Betty Willis, 1955): a small `Moulin` that runs into a great `Rouge`. */
export const moulin: Pen = (g, w, h) => {
  boxed(g, w, h, 1000, 420);
  g.lineWidth = 15;
  path(g, 'M 22 352 C 40 300 58 238 74 214 C 84 204 80 240 72 292 C 88 250 110 214 122 214 C 132 218 116 268 118 300 C 121 318 140 306 150 288');
  g.stroke();
  path(g, 'M 178 262 C 158 262 146 288 154 304 C 164 318 188 296 190 274 C 190 262 180 258 176 266 C 184 280 200 278 210 268 C 204 288 200 304 212 306 C 224 304 236 282 242 266 C 236 288 234 304 246 304 C 262 298 284 236 296 178 C 298 164 288 172 282 200 C 272 246 268 300 282 304 C 292 302 300 284 306 268 C 300 290 300 304 310 304 C 318 300 326 282 332 268 C 330 286 326 296 326 304 C 334 282 350 264 358 268 C 364 276 352 300 364 304');
  g.stroke();
  g.lineWidth = 30;
  // R: the stem up from the ground, the long loop over it, the leg
  path(g, 'M 372 402 C 396 330 436 208 480 104 M 352 226 C 380 118 470 24 566 22 C 632 24 616 104 548 156 C 516 180 480 194 452 200 C 492 220 508 300 560 304 C 586 302 604 270 618 246');
  g.stroke();
  // o, u
  path(g, 'M 668 214 C 630 208 604 252 616 284 C 632 310 676 276 680 238 C 682 218 670 210 662 220 C 672 240 700 236 716 216 C 702 254 696 288 716 290 C 740 286 760 240 772 210 C 760 250 756 282 776 282');
  g.stroke();
  // g with its long tail
  path(g, 'M 776 282 C 796 276 806 252 814 232 M 872 184 C 836 172 804 212 814 246 C 828 270 868 232 880 188 C 866 262 836 372 776 384 C 738 382 772 328 850 286 C 886 266 904 250 918 236');
  g.stroke();
  // e
  path(g, 'M 912 214 C 950 214 984 180 974 150 C 960 122 912 156 908 206 C 908 256 954 254 986 208');
  g.stroke();
};

/** La Concha's board: two lobes with a dip between them, and the points under. */
export const conchaBoard: Pen = (g, w, h) => {
  boxed(g, w, h, 700, 300);
  path(g, 'M 14 118 C 30 24 150 -12 238 40 C 290 72 318 92 350 94 C 382 92 410 72 462 40 C 550 -12 670 24 686 118 C 690 176 640 214 560 222 C 480 230 420 238 350 292 C 280 238 220 230 140 222 C 60 214 10 176 14 118 Z');
  g.fill();
};

/** A Les Paul seen from the front, 300 wide and 1000 high: the body's edge, then the neck and the head as their own pieces. */
export const guitarBody: Pen = (g, w, h) => {
  boxed(g, w, h, 300, 380);
  path(g, 'M 128 34 C 112 30 100 46 84 50 C 40 56 22 90 30 128 C 34 158 52 164 44 186 C 14 206 4 250 10 288 C 20 350 90 374 150 374 C 214 374 282 350 292 288 C 298 244 282 204 254 186 C 240 172 246 150 246 134 C 250 116 268 100 262 84 C 252 72 236 96 214 96 C 196 96 188 76 180 40 Z');
  g.fill();
};
export const guitarHead: Pen = (g, w, h) => {
  boxed(g, w, h, 90, 150);
  path(g, 'M 30 148 L 60 148 C 64 128 70 116 78 104 C 86 78 88 40 86 18 C 74 22 64 26 60 8 C 52 4 48 16 45 20 C 42 16 38 4 30 8 C 26 26 16 22 4 18 C 2 40 4 78 12 104 C 20 116 26 128 30 148 Z');
  g.fill();
};

/** The Ugly Duckling, walking to the left: body and head, its bill apart. */
export const duck: Pen = (g, w, h) => {
  boxed(g, w, h, 400, 360);
  path(g, 'M 118 138 C 84 120 84 58 132 40 C 176 26 214 60 206 108 C 202 136 214 148 246 146 C 290 142 318 116 344 74 C 356 58 372 64 376 86 C 392 172 372 262 300 292 C 240 314 160 304 126 264 C 98 230 104 180 118 138 Z');
  g.fill();
};
export const bill: Pen = (g, w, h) => {
  boxed(g, w, h, 100, 60);
  path(g, 'M 98 6 C 70 0 40 14 4 10 C 0 20 14 28 34 30 C 16 34 6 44 12 54 C 44 60 80 52 98 44 Z');
  g.fill();
};

/** The Silver Slipper: a high heel seen from its side, the toe to the left. */
export const slipper: Pen = (g, w, h) => {
  boxed(g, w, h, 560, 380);
  path(g, 'M 6 340 C 10 300 70 268 140 236 C 220 198 300 130 356 66 C 396 26 470 6 540 26 C 556 34 552 60 544 92 C 528 158 520 240 518 372 L 484 372 C 484 300 478 246 462 214 C 420 236 372 272 330 318 C 306 348 280 366 240 368 L 40 368 C 14 368 4 358 6 340 Z');
  g.fill();
};
/** Where the foot goes in: cut out of the slipper's side, in the same box. */
export const slipperMouth: Pen = (g, w, h) => {
  boxed(g, w, h, 560, 380);
  path(g, 'M 200 226 C 280 190 350 130 392 88 C 430 60 480 50 520 58 C 500 110 470 150 420 184 C 350 226 270 250 200 226 Z');
  g.fill();
};

/** One of the Flamingo's feathers: up from the ground, over, and curled in. */
export const plume: Pen = (g, w, h) => {
  boxed(g, w, h, 300, 460);
  path(g, 'M 40 452 C 10 320 0 160 64 70 C 116 0 220 0 268 62 C 306 120 284 208 222 226 C 172 236 136 200 146 156 C 154 126 188 118 204 140 C 206 118 180 98 150 112 C 104 136 100 240 122 330 C 132 380 144 420 160 452 Z');
  g.fill();
};

/** A horseshoe, open side down, thick as in the casino's sign. */
export const horseshoe: Pen = (g, w, h) => {
  boxed(g, w, h, 400, 460);
  path(g, 'M 34 452 L 34 412 C 62 412 66 396 56 366 C 22 290 10 226 26 160 C 46 62 116 8 200 8 C 284 8 354 62 374 160 C 390 226 378 290 344 366 C 334 396 338 412 366 412 L 366 452 L 262 452 L 262 400 C 300 320 312 256 300 196 C 286 128 246 96 200 96 C 154 96 114 128 100 196 C 88 256 100 320 138 400 L 138 452 Z');
  g.fill();
};

/** An arrow that swoops down and turns up at its head (`Cocktails`). */
export const arrow: Pen = (g, w, h) => {
  boxed(g, w, h, 420, 300);
  path(g, 'M 410 16 C 420 120 380 220 250 236 L 128 236 L 128 292 L 6 190 L 128 92 L 128 150 L 236 150 C 300 146 330 92 330 16 Z');
  g.fill();
};

/** A star of four long points with hollow sides (the Stardust's), corners against the clock in a box of 1 by 1 round the middle. */
export function spark(waist = 0.17, n = 5): P[] {
  const out: P[] = [];
  for (let q = 0; q < 4; q++) {
    const a0 = (q * Math.PI) / 2;
    const tip: P = [Math.cos(a0) * 0.5, Math.sin(a0) * 0.5];
    const next: P = [Math.cos(a0 + Math.PI / 2) * 0.5, Math.sin(a0 + Math.PI / 2) * 0.5];
    const mid: P = [Math.cos(a0 + Math.PI / 4) * waist, Math.sin(a0 + Math.PI / 4) * waist];
    for (let i = 0; i < n; i++) {
      const t = i / n;
      out.push([(1 - t) ** 2 * tip[0] + 2 * t * (1 - t) * (2 * mid[0] - (tip[0] + next[0]) / 2) + t * t * next[0], (1 - t) ** 2 * tip[1] + 2 * t * (1 - t) * (2 * mid[1] - (tip[1] + next[1]) / 2) + t * t * next[1]]);
    }
  }
  return out;
}
/** A star of five points, one up, in a box of about 1 by 1. */
export const star5 = (inner = 0.22): P[] => Array.from({ length: 10 }, (_, i) => {
  const [a, r] = [Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? inner : 0.5];
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
});

/** The Stardust's own letters (1965): wedges and splinters, no two sides alike. Each in a box of 1 by 1, its holes after its edge. */
export const STARDUST: Readonly<Record<string, readonly (readonly P[])[]>> = {
  S: [[[0, 0.07], [0.5, 0], [0.97, 0.3], [0.86, 0.5], [0.4, 0.66], [0.44, 0.8], [0.9, 0.79], [1, 0.95], [0.3, 1], [0.06, 0.64], [0.18, 0.47], [0.62, 0.32], [0.54, 0.19], [0.1, 0.22]]],
  T: [[[0.4, 0.02], [0.54, 0], [0.63, 0.8], [0.95, 0.77], [1, 0.93], [0, 1], [0.05, 0.85], [0.43, 0.82]]],
  A: [[[0, 0.02], [0.2, 0], [0.33, 0.31], [0.7, 0.28], [0.8, 0.02], [1, 0], [0.64, 0.97], [0.42, 1]], [[0.4, 0.45], [0.54, 0.77], [0.65, 0.42]]],
  R: [[[0.08, 0], [0.27, 0], [0.33, 0.36], [0.76, 0], [1, 0.02], [0.52, 0.42], [0.82, 0.5], [0.98, 0.74], [0.72, 1], [0, 0.97]], [[0.28, 0.55], [0.3, 0.83], [0.63, 0.84], [0.75, 0.72], [0.6, 0.58]]],
  D: [[[0.05, 0], [0.7, 0.08], [1, 0.55], [0.55, 0.95], [0, 1]], [[0.24, 0.17], [0.22, 0.8], [0.5, 0.77], [0.75, 0.53], [0.56, 0.22]]],
  U: [[[0.14, 0.07], [0.55, 0], [0.9, 0.13], [1, 0.96], [0.8, 0.99], [0.72, 0.28], [0.5, 0.16], [0.3, 0.25], [0.2, 1], [0, 1]]],
};
