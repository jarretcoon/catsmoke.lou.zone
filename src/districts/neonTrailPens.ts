// Outlines of the old signs on the Boulevard's median (neonTrailSigns.ts), drawn by hand after photographs. No three.js here.
import { boxed, path } from './boneyardPens.ts';
import type { Pen } from './boneyardPens.ts';

/** A pen that fills one outline in a box of `bw` by `bh`. */
const filled = (bw: number, bh: number, d: string): Pen => (g, w, h) => {
  boxed(g, w, h, bw, bh);
  path(g, d);
  g.fill();
};

/** Rummel: the black bean its name is written on, and the board under `Heated Pool` that leans to the right. */
export const bean = filled(300, 170, 'M 40 22 C 78 2 120 20 156 18 C 200 14 246 4 276 30 C 304 58 294 110 268 138 C 236 166 196 152 156 154 C 116 156 74 172 38 146 C 4 118 2 52 40 22 Z');
export const lean = filled(300, 100, 'M 8 98 L 8 34 Q 10 14 30 12 L 296 2 L 262 98 Z');
/** Fun City's cloud. */
export const cloud = filled(660, 220, 'M 74 10 C 120 0 160 22 210 34 C 270 48 330 50 392 42 C 450 34 510 28 560 24 C 624 20 656 52 652 96 C 650 136 612 158 572 160 C 520 164 486 172 456 196 C 430 214 380 216 330 210 C 270 204 226 206 188 184 C 158 164 120 168 82 158 C 28 144 4 110 10 72 C 14 38 38 16 74 10 Z');
/** Its crooked arrow, down. */
export const zigzag = filled(80, 300, 'M 20 0 L 48 0 L 48 34 L 66 66 L 38 104 L 62 146 L 36 186 L 48 212 L 78 212 L 32 298 L 2 206 L 22 208 L 10 184 L 36 146 L 12 104 L 38 66 L 20 38 Z');
/** Domino: a board with round corners, wider at its foot. */
export const board = filled(500, 260, 'M 78 8 L 422 8 Q 446 8 452 30 L 492 206 Q 498 250 460 252 L 40 252 Q 2 250 8 206 L 48 30 Q 54 8 78 8 Z');
/** Lone Palm: the arrow that comes round from under the name and points left; the trunk; the leaves. */
export const loop = filled(420, 300, 'M 6 118 L 78 28 L 78 84 L 250 84 C 344 84 412 140 412 206 C 412 254 380 288 336 296 L 306 296 L 306 250 C 338 244 352 226 350 204 C 346 170 304 148 250 148 L 78 148 L 78 208 Z');
export const trunk = filled(120, 460, 'M 8 6 L 30 0 C 78 120 104 250 100 458 L 72 458 C 74 262 52 130 8 6 Z');
export const fronds = filled(300, 240, 'M 150 104 C 132 70 104 48 66 46 C 92 56 104 70 110 84 C 84 72 48 78 24 104 C 52 96 78 98 98 108 C 62 112 34 140 28 182 C 48 150 76 134 108 132 C 92 156 88 190 100 226 C 108 192 124 164 144 144 C 146 176 162 206 192 226 C 180 196 176 168 178 146 C 204 156 226 178 236 210 C 246 174 232 142 204 124 C 232 122 258 132 280 152 C 272 116 240 96 206 98 C 224 86 246 82 268 86 C 246 62 214 62 190 78 C 194 54 208 34 230 22 C 196 20 170 38 162 66 C 156 42 142 22 118 12 C 134 38 144 70 150 104 Z');
/** Clark Inn: the bracket behind it, the cloud with the name, the board and its arrow. */
export const boomerang: Pen = (g, w, h) => {
  boxed(g, w, h, 300, 200);
  g.lineWidth = 34;
  path(g, 'M 24 96 L 214 26 Q 240 18 246 44 L 268 184');
  g.stroke();
};
export const puff = filled(300, 90, 'M 30 20 C 60 4 96 12 130 14 C 170 16 214 -2 256 12 C 298 24 300 60 268 72 C 236 84 200 74 160 76 C 118 78 78 94 38 78 C 0 64 0 34 30 20 Z');
export const pointing = filled(420, 170, 'M 4 34 L 296 34 L 296 4 L 414 86 L 296 168 L 296 136 L 4 136 Z');
/** Apache: an eye of a board, and the arrow through both. */
export const eye = filled(400, 130, 'M 2 66 C 70 20 134 4 200 4 C 268 4 330 22 398 66 C 330 110 268 126 200 126 C 134 126 70 110 2 66 Z');
/** The Lucky Cuss' cap. */
export const cap = filled(320, 120, 'M 42 10 L 262 26 C 300 30 318 52 316 74 C 312 100 290 112 262 110 L 42 96 C 14 92 2 74 4 50 C 6 24 22 10 42 10 Z');
/** Normandie: a hatchet's blade. */
export const blade = filled(330, 200, 'M 6 196 L 6 118 C 70 120 176 92 288 6 C 330 50 336 104 306 158 C 206 136 100 148 46 196 Z');
/** Society Cleaners: five clouds in one, a hat, a cane. */
export const dome = filled(300, 120, 'M 4 118 L 4 92 Q 6 66 34 64 Q 40 10 150 6 Q 260 10 266 64 Q 294 66 296 92 L 296 118 Z');
export const topHat = filled(100, 70, 'M 22 4 Q 50 14 78 4 L 72 48 Q 88 48 98 42 Q 92 64 50 66 Q 8 64 2 42 Q 12 48 28 48 Z');
/** Bow & Arrow: the bow, strung. */
export const bow: Pen = (g, w, h) => {
  boxed(g, w, h, 160, 260);
  g.lineWidth = 9;
  path(g, 'M 60 6 C 100 20 142 60 126 104 C 118 124 112 128 112 134 C 112 142 122 146 126 164 C 136 206 92 244 60 254');
  g.stroke();
};

/** The Hacienda's rider and his palomino, in one box of 800 by 850. */
const RIDER = [800, 850] as const;
export const horse = filled(...RIDER, 'M 395 5 L 405 22 L 418 10 L 428 40 Q 470 75 505 118 Q 512 140 498 152 L 470 160 Q 460 138 436 128 Q 412 138 424 160 Q 440 182 475 184 Q 510 186 530 200 Q 532 150 566 136 Q 600 150 624 186 Q 626 215 602 258 L 562 280 Q 552 330 540 375 Q 520 430 488 470 Q 474 500 490 540 Q 520 590 488 640 Q 462 680 470 720 L 500 800 L 520 842 L 430 842 L 432 800 L 408 720 Q 404 680 420 640 Q 380 620 340 590 Q 262 540 236 480 Q 240 430 284 400 Q 330 330 300 240 L 262 214 Q 300 214 318 150 Q 326 80 372 24 Z');
export const hindLeg = filled(...RIDER, 'M 372 590 Q 384 660 334 700 Q 322 740 350 800 L 362 842 L 280 842 L 284 800 Q 262 740 280 690 Q 300 640 286 560 Z');
export const tail = filled(...RIDER, 'M 262 470 Q 170 510 150 620 Q 140 720 84 782 Q 150 784 192 720 Q 234 640 290 560 Z');
export const mane = filled(...RIDER, 'M 338 10 Q 262 34 238 96 Q 224 150 236 200 Q 270 226 306 206 Q 330 130 336 88 Q 346 44 386 26 Z');
export const hooves = filled(...RIDER, 'M 612 168 L 690 200 L 750 225 L 786 262 L 772 270 L 734 260 L 700 226 L 660 212 L 676 232 L 688 262 L 690 288 L 678 302 L 654 280 L 638 248 L 622 210 Z');
export const saddle = filled(...RIDER, 'M 262 226 Q 330 232 396 240 Q 476 270 486 330 Q 484 386 444 408 L 396 436 Q 350 400 300 398 Q 236 370 228 304 Q 250 260 262 226 Z');
export const coat = filled(...RIDER, 'M 15 75 L 50 70 L 75 125 L 140 133 L 160 136 L 196 176 L 226 214 L 198 238 L 160 195 L 110 163 L 55 155 L 28 115 Z');
export const shirt = filled(...RIDER, 'M 150 130 L 186 108 Q 216 140 224 190 L 262 232 L 214 254 L 200 236 L 226 214 Z');
export const hand = filled(...RIDER, 'M 16 74 L 6 50 L 8 18 L 14 6 L 21 18 L 23 30 L 36 40 L 42 22 L 49 26 L 47 50 L 41 74 Z');
export const hat = filled(...RIDER, 'M 84 78 Q 90 62 112 58 L 118 38 Q 138 26 156 36 L 162 56 Q 190 50 202 56 Q 190 82 146 84 Q 106 90 84 78 Z');
export const face = filled(...RIDER, 'M 122 76 Q 146 70 176 74 Q 182 104 164 118 Q 146 122 132 108 Q 120 94 122 76 Z');
export const leg = filled(...RIDER, 'M 218 252 L 262 238 Q 330 258 392 302 L 424 366 L 474 452 L 430 474 L 380 364 Q 330 318 240 304 Z');
export const boot = filled(...RIDER, 'M 428 470 L 476 450 Q 500 438 520 446 L 562 456 L 566 480 L 500 482 L 444 492 Z');

/** Binion's horseshoe, open side down. */
export const arch = filled(640, 400, 'M 8 396 L 8 262 C 8 92 140 6 320 6 C 500 6 632 92 632 262 L 632 396 L 524 396 L 524 262 C 524 158 434 102 320 102 C 206 102 116 158 116 262 L 116 396 Z');
