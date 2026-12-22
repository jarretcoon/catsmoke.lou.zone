// Lucky the Clown, drawn: every outline, tube, bulb and letter of the Circus Circus roadside sign (YESCO, 1976), traced from dated photos.
// Pure 2D, no three.js: heroLucky.ts turns this into the sign. Points are pixels of one straight-on daytime picture (960 x 1280, y down), which
// looks up at the sign; `toSign` takes the lean out again, using the proportions of a long-distance picture of 27 September 2026.
export type Pt = [number, number];
type Ctx = CanvasRenderingContext2D;

// ---- from the picture to the sign's own flat face ----------------------------------------------------------------------------------

/** The same spots in the two pictures: the leaning close one, and the upright distant one. */
const PAIRS: ReadonlyArray<[Pt, Pt]> = [
  [[410, 195], [425, 45]], [[625, 238], [663, 135]], [[473, 366], [505, 290]], [[65, 628], [75, 585]], [[245, 478], [272, 425]], [[752, 478], [805, 432]],
  [[236, 645], [282, 608]], [[762, 640], [815, 627]], [[205, 1072], [290, 1050]], [[778, 1075], [835, 1080]], [[698, 362], [735, 305]],
];

function solve(a: number[][], v: number[]): number[] {
  const n = v.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
    [a[i], a[p]] = [a[p], a[i]];
    [v[i], v[p]] = [v[p], v[i]];
    for (let r = i + 1; r < n; r++) {
      const f = a[r][i] / a[i][i];
      for (let c = i; c < n; c++) a[r][c] -= f * a[i][c];
      v[r] -= f * v[i];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = v[i];
    for (let c = i + 1; c < n; c++) s -= a[i][c] * x[c];
    x[i] = s / a[i][i];
  }
  return x;
}

/** Least-squares perspective fit over PAIRS, on numbers scaled down to near one. */
const H: number[] = (() => {
  const ata = Array.from({ length: 8 }, () => new Array<number>(8).fill(0));
  const atv = new Array<number>(8).fill(0);
  for (const [[u0, v0], [x0, y0]] of PAIRS) {
    const [u, v, x, y] = [u0 / 1000, v0 / 1000, x0 / 1000, y0 / 1000];
    for (const [row, t] of [[[u, v, 1, 0, 0, 0, -u * x, -v * x], x], [[0, 0, 0, u, v, 1, -u * y, -v * y], y]] as Array<[number[], number]>) {
      for (let i = 0; i < 8; i++) {
        atv[i] += row[i] * t;
        for (let j = 0; j < 8; j++) ata[i][j] += row[i] * row[j];
      }
    }
  }
  return solve(ata, atv);
})();

const HEIGHT_M = 123 * 0.3048; // the published height of the sign
const GROUND = 1310; // the ground, and the hat's top, in the upright picture (with its small tilt taken out)
const TOP = 45;
export const M_PER_PX = HEIGHT_M / (GROUND - TOP);

/** A picture point to metres on the sign's face: x across (0 at the screens' middle), y up from the ground. */
export function toSign([u0, v0]: Pt): Pt {
  const [u, v] = [u0 / 1000, v0 / 1000];
  const w = H[6] * u + H[7] * v + 1;
  const x = (1000 * (H[0] * u + H[1] * v + H[2])) / w;
  const y = (1000 * (H[3] * u + H[4] * v + H[5])) / w - 0.045 * (x - 556);
  return [(x - 556) * M_PER_PX, (GROUND - y) * M_PER_PX];
}

// ---- tracing helpers ---------------------------------------------------------------------------------------------------------------

/** Points read off an enlarged cut of the picture: `x0, y0` is its corner and `k` its enlargement. */
const cut = (x0: number, y0: number, k: number) => (flat: number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < flat.length; i += 2) out.push([x0 + flat[i] / k, y0 + flat[i + 1] / k]);
  return out;
};
const HEAD = cut(270, 170, 2.5);
const LEFT = cut(40, 420, 3.4375);
const FEET = cut(20, 990, 1.7857);
const AS_IS = cut(0, 0, 1);
const hd = (x: number, y: number): Pt => HEAD([x, y])[0];
const ft = (x: number, y: number): Pt => FEET([x, y])[0];
const lf = (x: number, y: number): Pt => LEFT([x, y])[0];

export const circle = (c: Pt, r: number, n = 32, a0 = 0, a1 = Math.PI * 2): Pt[] => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / n;
  return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r] as Pt;
});

/** A rounded curve through the points (Catmull-Rom). */
export function smooth(pts: Pt[], closed: boolean, per = 5): Pt[] {
  const n = pts.length;
  const at = (i: number): Pt => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const out: Pt[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const f = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

const spiral = (c: Pt, r: number, turns: number, rot: number, dir = 1): Pt[] => Array.from({ length: Math.round(turns * 14) + 1 }, (_, i) => {
  const t = i / Math.round(turns * 14);
  const a = rot + dir * t * turns * Math.PI * 2;
  return [c[0] + Math.cos(a) * r * (1 - t * 0.85), c[1] + Math.sin(a) * r * (1 - t * 0.85)] as Pt;
});

// ---- outlines ----------------------------------------------------------------------------------------------------------------------

const COLLAR = smooth(HEAD([60, 700, 75, 635, 110, 588, 180, 562, 260, 540, 345, 515, 430, 470, 560, 432, 680, 415, 765, 420, 865, 432, 965, 462, 1005, 495, 1018, 545, 1015, 650, 1000, 722, 962, 782, 900, 815, 600, 825, 300, 825, 80, 815, 58, 762]), true, 3);
const HAIR_L = smooth(HEAD([190, 470, 215, 440, 222, 395, 250, 358, 300, 343, 345, 355, 375, 390, 395, 440, 385, 475, 372, 500, 345, 508, 345, 545, 302, 558, 270, 542, 235, 548, 203, 522, 184, 495]), true, 4);
const HAIR_R = smooth(HEAD([575, 290, 610, 260, 660, 250, 702, 262, 725, 290, 772, 300, 796, 335, 782, 372, 752, 380, 762, 420, 746, 456, 710, 472, 680, 452, 688, 420, 668, 395, 630, 385, 595, 345, 578, 320]), true, 4);
const FACE = smooth(HEAD([372, 380, 382, 340, 420, 318, 470, 303, 545, 288, 582, 300, 612, 345, 642, 380, 682, 388, 694, 440, 670, 476, 648, 480, 666, 502, 668, 548, 655, 592, 626, 645, 586, 680, 522, 692, 470, 684, 420, 657, 390, 612, 374, 562, 372, 525, 342, 540, 318, 502, 322, 470, 352, 453, 375, 465, 370, 420]), true, 3);
const CONE = HEAD([318, 82, 390, 70, 530, 234, 372, 310]);
const BRIM = smooth(HEAD([330, 308, 460, 260, 560, 224, 580, 242, 575, 272, 505, 302, 420, 326, 345, 338, 330, 324]), true, 3);
const POM = circle(hd(352, 56), 16.5, 24);
const EAR_R: Pt = hd(655, 436);
const EAR_L: Pt = hd(350, 498);
const LOLLI_C: Pt = hd(886, 170);
const LOLLI_R = 76;
const STICK = HEAD([968, 340, 990, 330, 1078, 470, 1056, 482]);
const GLOVE_R = smooth(HEAD([1030, 495, 1046, 470, 1086, 466, 1126, 490, 1136, 522, 1136, 552, 1150, 528, 1166, 500, 1200, 492, 1224, 506, 1226, 540, 1206, 558, 1240, 560, 1256, 586, 1250, 610, 1236, 620, 1276, 628, 1294, 652, 1286, 686, 1256, 696, 1260, 720, 1236, 740, 1196, 746, 1158, 754, 1118, 746, 1080, 720, 1055, 682, 1044, 640, 1055, 600, 1070, 572, 1045, 542, 1030, 516]), true, 3);
const GLOVE_L = smooth(LEFT([330, 400, 346, 378, 376, 370, 402, 390, 420, 430, 440, 464, 482, 478, 532, 484, 558, 520, 578, 566, 602, 600, 606, 650, 586, 692, 550, 712, 502, 722, 486, 756, 430, 778, 390, 776, 340, 762, 322, 736, 330, 720, 300, 716, 270, 692, 240, 690, 206, 710, 140, 752, 100, 768, 78, 746, 84, 718, 120, 684, 182, 638, 262, 573, 330, 538, 354, 524, 340, 490, 324, 448, 320, 420]), true, 3);
const FLANGE_L = smooth(LEFT([860, 40, 790, 110, 730, 130, 680, 118, 640, 140, 624, 182, 640, 232, 660, 270, 640, 300, 600, 280, 560, 264, 520, 268, 480, 294, 450, 340, 440, 395, 400, 500, 320, 600, 400, 720, 500, 735, 482, 772, 452, 792, 434, 842, 444, 892, 480, 932, 530, 946, 566, 932, 576, 900, 560, 852, 574, 812, 600, 790, 632, 810, 640, 870, 660, 892, 692, 890, 702, 860, 720, 760, 780, 700, 900, 500, 900, 100]), true, 3);
const FLANGE_R = smooth(AS_IS([735, 430, 780, 438, 802, 444, 826, 462, 842, 486, 838, 506, 820, 512, 814, 498, 800, 495, 794, 506, 808, 520, 826, 526, 834, 542, 820, 556, 800, 550, 790, 562, 794, 578, 780, 588, 766, 578, 752, 592, 700, 590, 690, 470]), true, 3);
const NAMES_PANEL = AS_IS([243, 476, 754, 474, 758, 640, 240, 643]);
const SCREEN_BOX = AS_IS([236, 640, 764, 638, 780, 1078, 203, 1076]);
export const SCREEN: Pt[] = AS_IS([252, 660, 747, 656, 760, 1056, 222, 1056]); // top left, top right, bottom right, bottom left
const TRIM_L = smooth(FEET([230, 130, 252, 95, 292, 80, 302, 45, 345, 40, 380, 130, 600, 130, 662, 165, 678, 205, 678, 242, 660, 266, 638, 270, 614, 258, 604, 228, 585, 208, 566, 214, 560, 250, 570, 284, 556, 302, 520, 302, 500, 282, 494, 242, 480, 214, 464, 224, 466, 270, 482, 300, 462, 322, 420, 316, 400, 290, 394, 244, 384, 220, 366, 224, 360, 250, 344, 252, 330, 236, 320, 208, 300, 220, 270, 236, 244, 226, 234, 190, 250, 170, 262, 154, 240, 150]), true, 3);
const TRIM_R = smooth(FEET([790, 130, 1240, 130, 1258, 196, 1274, 232, 1278, 272, 1256, 292, 1230, 276, 1210, 240, 1186, 220, 1166, 232, 1166, 276, 1154, 302, 1120, 306, 1100, 280, 1096, 236, 1082, 210, 1062, 216, 1056, 260, 1062, 302, 1046, 326, 1010, 332, 976, 310, 964, 270, 954, 230, 936, 214, 920, 224, 920, 270, 926, 300, 900, 312, 866, 300, 854, 260, 844, 230, 826, 234, 810, 252, 790, 246, 776, 215]), true, 3);
const SHOE_L = smooth(FEET([25, 210, 60, 164, 112, 146, 182, 154, 252, 184, 332, 248, 362, 298, 392, 328, 430, 308, 482, 292, 542, 298, 578, 330, 578, 400, 556, 442, 530, 468, 502, 512, 478, 516, 430, 470, 378, 440, 390, 396, 330, 396, 280, 402, 228, 382, 188, 346, 118, 302, 68, 250]), true, 3);
const SHOE_R = smooth(FEET([848, 332, 880, 298, 942, 288, 1002, 308, 1062, 360, 1102, 418, 1142, 388, 1192, 368, 1292, 353, 1382, 358, 1442, 388, 1464, 440, 1466, 492, 1420, 508, 1350, 506, 1250, 512, 1150, 518, 1100, 512, 1040, 482, 1000, 470, 992, 500, 984, 514, 870, 514, 860, 440, 848, 380]), true, 3);

/** Where the two legs stand, and how high they reach, in the picture. */
export const FOOT_L: Pt = ft(478, 500);
export const FOOT_R: Pt = ft(925, 500);
export const NOSE: { at: Pt; r: number } = { at: hd(510, 492), r: 21 };

// ---- painting ----------------------------------------------------------------------------------------------------------------------

/** A colour by day; after dark the paint is only lit by its own tubes, so it is `k` as bright. */
function tone(night: boolean, hex: string, k = 0.34): string {
  if (!night) return hex;
  const n = parseInt(hex.slice(1), 16);
  const f = (s: number) => Math.round(((n >> s) & 255) * k);
  return `rgb(${f(16)},${f(8)},${f(0)})`;
}

function trace(c: Ctx, pts: Pt[], closed = true): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (closed) c.closePath();
}

const fill = (c: Ctx, pts: Pt[], color: string): void => {
  trace(c, pts);
  c.fillStyle = color;
  c.fill();
};
const line = (c: Ctx, pts: Pt[], color: string, w: number, closed = false): void => {
  trace(c, pts, closed);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.stroke();
};
const dots = (c: Ctx, pts: Pt[], step: number, r: number, color: string): void => {
  let carry = 0;
  c.fillStyle = color;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; carry < len; carry += step) {
      c.beginPath();
      c.arc(a[0] + ((b[0] - a[0]) * carry) / len, a[1] + ((b[1] - a[1]) * carry) / len, r, 0, Math.PI * 2);
      c.fill();
    }
    carry -= len;
  }
};
const ringed = (pts: Pt[]): Pt[] => [...pts, pts[0]];
/** A clipped wash inside an outline, lighter at the top, so no face is one flat colour. */
function inside(c: Ctx, ring: Pt[], draw: () => void): void {
  c.save();
  trace(c, ring);
  c.clip();
  draw();
  c.restore();
}

/** The wavy pink pieces: a yellow band just inside a cream edge set with lamps. */
function frill(c: Ctx, ring: Pt[], night: boolean, base: string): void {
  fill(c, ring, tone(night, base));
  inside(c, ring, () => {
    line(c, ring, tone(night, '#e9b93a'), 21, true);
    line(c, ring, tone(night, '#f6ecd0', 0.5), 11, true);
    dots(c, ringed(ring), 7.5, 1.7, tone(night, '#c9a44a', 0.9));
  });
  line(c, ring, tone(night, '#8a2440'), 1.6, true);
}

function paintFlangeL(c: Ctx, night: boolean): void {
  frill(c, FLANGE_L, night, '#d9879f');
  for (const [x, y] of LEFT([560, 340, 600, 560, 540, 620, 620, 700, 520, 820, 660, 160, 700, 250, 780, 200, 680, 600, 640, 450])) fill(c, circle([x, y], 2.2, 10), tone(night, '#f7e6e6', 0.6));
}
function paintFlangeR(c: Ctx, night: boolean): void {
  frill(c, FLANGE_R, night, '#e87d96');
  for (const p of AS_IS([770, 470, 800, 480, 775, 530, 786, 558, 760, 500])) fill(c, circle(p, 2.2, 10), tone(night, '#f7e6e6', 0.6));
}
const paintTrim = (ring: Pt[]) => (c: Ctx, night: boolean): void => {
  frill(c, ring, night, '#d4789c');
  inside(c, ring, () => dots(c, FEET([250, 130, 660, 140, 1260, 150, 800, 180]), 14, 2, tone(night, '#f7e6e6', 0.6)));
};

/** The ruffled loops along the bottom of the collar, and the line they hang from. */
const RUFF_LINE = smooth(HEAD([78, 640, 150, 668, 260, 702, 385, 726, 520, 742, 650, 725, 790, 678, 895, 596, 952, 478]), false, 6);
export const RUFF: Pt[] = (() => {
  const loops = 27;
  const per = 14;
  const drop = HEAD([0, 796])[0][1];
  const at = (t: number): Pt => {
    const f = Math.max(0, Math.min(1, t)) * (RUFF_LINE.length - 1);
    const i = Math.min(RUFF_LINE.length - 2, Math.floor(f));
    const [a, b] = [RUFF_LINE[i], RUFF_LINE[i + 1]];
    return [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)];
  };
  const w = (RUFF_LINE[RUFF_LINE.length - 1][0] - RUFF_LINE[0][0]) / loops;
  return Array.from({ length: loops * per + 1 }, (_, n) => {
    const turn = (n / per) * Math.PI * 2;
    const [x, y] = at(n / (loops * per));
    const low = (1 - Math.cos(turn)) / 2;
    return [x + Math.sin(turn) * w * 0.5, y + 4 + (drop - y - 4) * low] as Pt;
  });
})();
/** A run of ribbon loops along a line, standing `high` (head-crop pixels) to one side of it. */
function ribbon(flat: number[], loops: number, high: number): Pt[] {
  const path = smooth(HEAD(flat), false, 6);
  const lengths = [0];
  for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = lengths[path.length - 1];
  const size = Math.hypot(hd(0, high)[0] - hd(0, 0)[0], hd(0, high)[1] - hd(0, 0)[1]) * Math.sign(high);
  const w = total / loops;
  return Array.from({ length: loops * 12 + 1 }, (_, n) => {
    const d = (n / (loops * 12)) * total;
    let i = 1;
    while (i < path.length - 1 && lengths[i] < d) i++;
    const [a, b] = [path[i - 1], path[i]];
    const len = lengths[i] - lengths[i - 1] || 1;
    const f = (d - lengths[i - 1]) / len;
    const [tx, ty] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const turn = (n / 12) * Math.PI * 2;
    const along = Math.sin(turn) * w * 0.55;
    const out = ((1 - Math.cos(turn)) / 2) * size;
    return [a[0] + (b[0] - a[0]) * f + tx * along - ty * out, a[1] + (b[1] - a[1]) * f + ty * along + tx * out] as Pt;
  });
}
/** Small loops over the line the ruff hangs from, and the run of them up each shoulder. */
export const LOOPS: ReadonlyArray<Pt[]> = [
  ribbon([82, 628, 150, 655, 260, 690, 385, 713, 520, 728, 650, 710, 790, 664, 890, 584, 945, 474], 34, -30),
  ribbon([952, 478, 992, 520, 1000, 600, 975, 690, 930, 765], 9, -44),
  ribbon([150, 790, 92, 742, 76, 690, 80, 645], 5, 36),
];
const SCROLLS: ReadonlyArray<[number, number, number, number]> = [
  [150, 640, 34, 1], [232, 598, 38, -1], [305, 655, 32, 1], [205, 690, 24, -1], [355, 560, 30, 1], [110, 690, 22, 1],
  [700, 560, 38, 1], [782, 500, 42, -1], [866, 470, 34, 1], [718, 478, 30, -1], [836, 580, 34, 1], [642, 642, 32, -1], [930, 540, 26, 1],
];

function paintCollar(c: Ctx, night: boolean): void {
  fill(c, COLLAR, tone(night, '#d9606a'));
  inside(c, COLLAR, () => {
    // the upper cape: leaves and scrolls in pink, orange and red
    for (const [x, y, a, col] of [[420, 690, 0.3, '#f2a05a'], [460, 720, -0.5, '#e87d96'], [250, 640, 1.2, '#f2a05a'], [180, 620, -0.9, '#c9303a'], [330, 610, 0.8, '#e87d96'], [610, 690, 2.6, '#f2a05a'], [690, 640, -2.1, '#c9303a'], [760, 570, 2.2, '#e87d96'], [860, 530, -1.2, '#f2a05a'], [660, 480, 0.4, '#e87d96'], [925, 610, 1.7, '#c9303a'], [120, 600, 0.2, '#e87d96']] as Array<[number, number, number, string]>) {
      const p = hd(x, y);
      c.save();
      c.translate(p[0], p[1]);
      c.rotate(a);
      c.fillStyle = tone(night, col);
      c.beginPath();
      c.ellipse(0, 0, 17, 7, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = tone(night, '#f6d9a0');
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();
    }
    for (const [x, y, r, dir] of SCROLLS) {
      const s = spiral(hd(x, y), r / 2.3, 1.7, x, dir);
      line(c, s, tone(night, '#f0a9b4'), 8);
      line(c, s, tone(night, '#f6d9a0'), 2.4);
    }
    // below the dotted line, the ruff
    fill(c, [...RUFF_LINE, ...HEAD([1040, 500, 1040, 840, 40, 840, 40, 640])], tone(night, '#d86a7c'));
    line(c, RUFF, tone(night, '#8a2440'), 8);
    line(c, RUFF, tone(night, '#edc05a', 0.5), 5);
    line(c, RUFF_LINE, tone(night, '#8a5a20'), 6);
    dots(c, RUFF_LINE, 6.5, 2, tone(night, '#f6d477', 0.9));
    for (const run of LOOPS) {
      line(c, run, tone(night, '#8a2440'), 5.5);
      line(c, run, tone(night, '#f2c254', 0.55), 3);
    }
  });
  line(c, COLLAR, tone(night, '#7a1830'), 2.4, true);
}

const CURLS_L: ReadonlyArray<[number, number, number, number]> = [[232, 478, 44, 1], [264, 408, 42, -1], [320, 388, 40, 1], [350, 448, 32, -1], [300, 515, 36, 1], [248, 525, 28, -1], [212, 438, 24, 1]];
const CURLS_R: ReadonlyArray<[number, number, number, number]> = [[624, 296, 40, -1], [690, 290, 42, 1], [756, 336, 38, -1], [702, 360, 34, 1], [722, 428, 38, -1], [648, 345, 30, 1]];

function paintHair(ring: Pt[], curls: ReadonlyArray<[number, number, number, number]>) {
  return (c: Ctx, night: boolean): void => {
    fill(c, ring, tone(night, '#dca584'));
    inside(c, ring, () => {
      curls.forEach(([x, y, r, dir], i) => {
        const p = hd(x, y);
        fill(c, circle(p, r / 2.5, 24), tone(night, ['#f0d896', '#eeb09a', '#f7e6b4'][i % 3], 0.42));
        const s = spiral(p, r / 2.75, 1.6, i * 1.7, dir);
        line(c, s, tone(night, '#2a0e10'), 3.6);
        line(c, circle(p, r / 2.5, 24), tone(night, '#5a1a18'), 1.8);
      });
    });
    line(c, ring, '#140606', 4.5, true);
  };
}

function paintFace(c: Ctx, night: boolean): void {
  const k = 0.62; // the face stays the brightest paint after dark
  fill(c, FACE, tone(night, '#f7f2e6', k));
  inside(c, FACE, () => {
    // the orange and red make-up lines
    const sweeps: number[][] = [
      [395, 470, 388, 410, 420, 355, 470, 330, 520, 322], [405, 462, 402, 420, 428, 385, 470, 368, 498, 385], [610, 440, 602, 385, 575, 340, 525, 325], [590, 448, 580, 410, 560, 378, 522, 365, 505, 385],
      [480, 312, 492, 350, 490, 400, 500, 440], [385, 505, 412, 482, 450, 488], [632, 462, 612, 446, 572, 450],
    ];
    sweeps.forEach((s, i) => line(c, smooth(HEAD(s), false, 6), tone(night, i % 2 ? '#d2452f' : '#ee9a52', k), 4.5));
    for (const [x, y, rx] of [[448, 428, 31], [538, 400, 29]] as const) {
      const e = hd(x, y);
      c.fillStyle = tone(night, '#c9c22c', 0.8);
      c.beginPath();
      c.ellipse(e[0], e[1], rx / 2.5, 13.5, -0.25, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#14100a';
      c.lineWidth = 2.4;
      c.stroke();
      fill(c, HEAD([x - 14, y + 24, x + 6, y - 16, x + 24, y + 16]), '#14100a');
      fill(c, circle(hd(x + 6, y + 4), 2.2, 10), night ? '#d8d8d8' : '#ffffff');
    }
    // brows
    for (const s of [[392, 385, 402, 352, 434, 342, 460, 352, 452, 378, 440, 362, 420, 364, 404, 390], [502, 335, 522, 318, 552, 314, 574, 332, 566, 358, 556, 340, 538, 334, 512, 350]]) {
      fill(c, smooth(HEAD(s), true, 4), tone(night, '#c0272e', 0.55));
      line(c, smooth(HEAD(s), true, 4), '#3a0a0c', 1.4, true);
    }
    // the mouth: a wide orange lip round an open laugh
    const lips = smooth(HEAD([402, 540, 440, 534, 466, 548, 512, 548, 556, 534, 590, 504, 614, 494, 634, 516, 622, 578, 586, 632, 532, 662, 470, 664, 428, 642, 404, 598]), true, 4);
    fill(c, lips, tone(night, '#e98a4a', 0.6));
    line(c, lips, tone(night, '#7a1a10'), 2.2, true);
    const open = smooth(HEAD([430, 562, 470, 576, 520, 572, 566, 554, 608, 524, 602, 578, 562, 622, 512, 644, 466, 634, 440, 602]), true, 4);
    fill(c, open, '#16060a');
    fill(c, smooth(HEAD([492, 618, 522, 598, 560, 592, 568, 606, 540, 630, 508, 636]), true, 4), tone(night, '#d32a34', 0.7));
    line(c, smooth(HEAD([436, 566, 472, 580, 520, 576, 564, 558, 600, 532]), false, 5), tone(night, '#fdf6ea', 0.7), 3.2);
    for (const [x, y] of [[398, 580], [642, 526]]) line(c, circle(hd(x, y), 6, 18), tone(night, '#3a1410'), 1.8);
  });
  for (const e of [EAR_L, EAR_R]) {
    line(c, circle(e, 9, 18, -1.9, 1.9), tone(night, '#c0272e', 0.6), 2.6);
    line(c, circle(e, 4.5, 12, -1.4, 2.6), tone(night, '#c0272e', 0.6), 2.2);
  }
  line(c, FACE, '#120808', 5.5, true);
}

function paintCone(c: Ctx, night: boolean): void {
  fill(c, CONE, tone(night, '#efc85c', 0.45));
  inside(c, CONE, () => {
    for (let i = 0; i < 9; i++) line(c, HEAD([270, 138 + i * 36, 580, 40 + i * 36]), tone(night, i % 3 === 2 ? '#f6e8c8' : '#e0607a', 0.45), i % 3 === 2 ? 5 : 9);
    for (let i = 0; i < 9; i++) dots(c, HEAD([270, 156 + i * 36, 580, 58 + i * 36]), 7, 1.3, tone(night, '#fff1c0', 0.8));
  });
  line(c, CONE, tone(night, '#7a2030'), 2.2, true);
}
function paintBrim(c: Ctx, night: boolean): void {
  fill(c, BRIM, tone(night, '#dc6a80', 0.45));
  inside(c, BRIM, () => line(c, HEAD([340, 316, 450, 282, 570, 240]), tone(night, '#f6d477', 0.8), 3));
  dots(c, HEAD([338, 326, 450, 292, 574, 248]), 6, 1.6, tone(night, '#fff1c0', 0.9));
  line(c, BRIM, tone(night, '#6a1828'), 2, true);
}
function paintPom(c: Ctx, night: boolean): void {
  const p = hd(352, 56);
  fill(c, POM, tone(night, '#e8a93a', 0.7));
  inside(c, POM, () => {
    for (let y = -16; y <= 16; y += 6) for (let x = -16; x <= 16; x += 6) fill(c, circle([p[0] + x + ((y / 6) % 2) * 3, p[1] + y], 1.9, 8), tone(night, '#ffe9a0', 0.95));
  });
  line(c, POM, tone(night, '#7a4a10'), 2, true);
}

/** A petal of the pinwheel: from the hub it sweeps round as it goes out. */
export function petal(k: number, from = 16, to = 68): Pt[] {
  const out: Pt[] = [];
  const back: Pt[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const r = from + (to - from) * t;
    const a = (k / 8) * Math.PI * 2 + t * 1.25;
    const half = 0.06 + 0.3 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62);
    out.push([LOLLI_C[0] + Math.cos(a - half) * r, LOLLI_C[1] + Math.sin(a - half) * r]);
    back.push([LOLLI_C[0] + Math.cos(a + half * 0.75) * r, LOLLI_C[1] + Math.sin(a + half * 0.75) * r]);
  }
  return [...out, ...back.reverse()];
}
function paintLolly(c: Ctx, night: boolean): void {
  const disc = circle(LOLLI_C, LOLLI_R, 64);
  fill(c, disc, tone(night, '#f1dcc0', 0.3));
  inside(c, disc, () => {
    for (let k = 0; k < 8; k++) {
      const p = petal(k);
      fill(c, p, tone(night, k % 2 ? '#c5272f' : '#e5768c', 0.42));
      line(c, p, tone(night, '#f6ecd0', 0.45), 4.5, true);
      line(c, p, tone(night, '#8a5a28'), 1.2, true);
    }
    line(c, circle(LOLLI_C, LOLLI_R - 5, 64), tone(night, '#f6ecd0', 0.55), 9);
    dots(c, circle(LOLLI_C, LOLLI_R - 5, 64), 7.5, 1.8, tone(night, '#c9a44a', 0.9));
  });
  fill(c, circle(LOLLI_C, 13, 24), tone(night, '#e5768c', 0.5));
  line(c, circle(LOLLI_C, 13, 24), tone(night, '#f6ecd0', 0.6), 3.5);
  line(c, disc, tone(night, '#6a1018'), 2.6);
}

const paintStick = (c: Ctx, night: boolean): void => {
  fill(c, STICK, tone(night, '#d9a33c', 0.55));
  line(c, STICK, tone(night, '#5a3a10'), 1.8, true);
};

/** White gloves: a heavy black edge, finger creases and a row of stitching. */
function glove(ring: Pt[], creases: Pt[][], stitch: Pt[]) {
  return (c: Ctx, night: boolean): void => {
    fill(c, ring, tone(night, '#f6f3e8', 0.5));
    inside(c, ring, () => {
      for (const p of creases) line(c, p, '#171210', 3.2);
      c.setLineDash([4, 4]);
      line(c, stitch, tone(night, '#3a3430'), 1.5);
      c.setLineDash([]);
    });
    line(c, ring, '#100c0a', 7, true);
  };
}
const CREASE_R = [[1136, 552, 1140, 580, 1180, 560, 1212, 548], [1090, 600, 1140, 610, 1200, 600, 1250, 606], [1100, 650, 1160, 668, 1220, 650, 1268, 648], [1130, 700, 1180, 712, 1225, 696, 1256, 694]].map((s) => smooth(HEAD(s), false, 5));
const CREASE_L = [[290, 690, 300, 650, 360, 640, 402, 610, 442, 604, 472, 626, 462, 662, 420, 692, 380, 702, 340, 714], [330, 722, 384, 728, 458, 692, 492, 700], [392, 762, 444, 742, 502, 716], [350, 525, 382, 562, 432, 600, 500, 612, 546, 592, 576, 560]].map((s) => smooth(LEFT(s), false, 5));

const paintPanel = (c: Ctx, night: boolean): void => {
  const g = c.createLinearGradient(0, 474, 0, 643);
  g.addColorStop(0, tone(night, '#e4728c'));
  g.addColorStop(1, tone(night, '#cc5470'));
  trace(c, NAMES_PANEL);
  c.fillStyle = g;
  c.fill();
  line(c, NAMES_PANEL, tone(night, '#8a2440'), 3, true);
};

function paintCabinet(c: Ctx, night: boolean): void {
  fill(c, SCREEN_BOX, tone(night, '#e3ae32', 0.55));
  const bezel = AS_IS([244, 649, 756, 646, 770, 1068, 213, 1067]);
  fill(c, bezel, tone(night, '#1c181a', 0.6));
  dots(c, ringed(AS_IS([240, 644, 760, 642, 775, 1073, 208, 1072])), 9, 1.7, tone(night, '#ffe9a0', 1));
}

/** Concentric painted rings, the shoes' own ornament. */
const rings = (c: Ctx, night: boolean, at: Pt, r: number, cols: string[]): void => {
  cols.forEach((col, i) => fill(c, circle(at, r * (1 - i / cols.length), 28), tone(night, col, 0.42)));
  line(c, circle(at, r, 28), tone(night, '#7a1a18'), 2);
};

function paintShoe(left: boolean) {
  const ring = left ? SHOE_L : SHOE_R;
  return (c: Ctx, night: boolean): void => {
    fill(c, ring, tone(night, '#c22a2e', 0.42));
    inside(c, ring, () => {
      // the yellow vamp with its orange edge, the laces, the heel
      const vamp = left ? smooth(FEET([75, 215, 110, 172, 175, 172, 245, 210, 270, 280, 262, 340, 205, 330, 130, 280]), true, 5) : smooth(FEET([1170, 488, 1215, 420, 1290, 385, 1375, 385, 1432, 420, 1440, 470, 1380, 488, 1280, 492]), true, 5);
      line(c, vamp, tone(night, '#e8782a', 0.45), 20, true);
      line(c, vamp, tone(night, '#f6ecd0', 0.5), 9, true);
      fill(c, vamp, tone(night, '#f0c832', 0.45));
      const instep = left ? smooth(FEET([372, 340, 470, 322, 545, 345, 560, 410, 505, 460, 430, 420, 372, 390]), true, 5) : smooth(FEET([862, 372, 950, 340, 1030, 372, 1070, 440, 1000, 466, 900, 462, 862, 440]), true, 5);
      line(c, instep, tone(night, '#f6ecd0', 0.5), 7, true);
      fill(c, instep, tone(night, '#f0c832', 0.45));
      for (let i = 0; i < 6; i++) {
        const p = left ? ft(262 + i * 7 + Math.max(0, i - 2) * 6, 232 + i * 30) : ft(1190 - i * 26, 372 + i * 17);
        rings(c, night, p, 10, ['#e8782a', '#f6ecd0', '#f0c832']);
      }
      rings(c, night, left ? ft(108, 196) : ft(1398, 432), 24, ['#f6ecd0', '#c22a2e', '#f6ecd0', '#c22a2e']);
      rings(c, night, left ? ft(385, 290) : ft(1074, 345), 33, ['#c22a2e', '#e8782a', '#e5768c', '#f0c832', '#c22a2e']);
      rings(c, night, left ? ft(512, 368) : ft(912, 368), 33, ['#f6ecd0', '#e5768c', '#f6ecd0', '#e5768c', '#c22a2e']);
      const sole = left ? FEET([25, 215, 70, 255, 120, 305, 190, 350, 232, 385, 330, 398, 390, 398]) : FEET([1100, 505, 1150, 510, 1250, 505, 1350, 498, 1430, 498, 1462, 470]);
      line(c, sole, tone(night, '#e8782a', 0.5), 17);
      dots(c, sole, 9, 1.8, tone(night, '#fff1c0', 0.95));
      dots(c, left ? FEET([400, 420, 470, 460]) : FEET([870, 462, 975, 466]), 8, 1.8, tone(night, '#fff1c0', 0.95));
    });
    line(c, ring, tone(night, '#7a0f16'), 4.5, true);
  };
}

export interface Piece {
  readonly key: string;
  readonly ring: Pt[];
  /** Half the cabinet's depth, metres: front and back faces stand this far from the middle. */
  readonly depth: number;
  /** The colour of the cabinet's sides. */
  readonly side: number;
  readonly paint: (c: Ctx, night: boolean) => void;
}

export const PIECES: readonly Piece[] = [
  { key: 'flangeL', ring: FLANGE_L, depth: 0.55, side: 0x7a1c34, paint: paintFlangeL },
  { key: 'flangeR', ring: FLANGE_R, depth: 0.55, side: 0x7a1c34, paint: paintFlangeR },
  { key: 'collar', ring: COLLAR, depth: 0.7, side: 0x8a2a3a, paint: paintCollar },
  { key: 'panel', ring: NAMES_PANEL, depth: 0.85, side: 0x9a2a44, paint: paintPanel },
  { key: 'cabinet', ring: SCREEN_BOX, depth: 0.95, side: 0xa81e28, paint: paintCabinet },
  { key: 'trimL', ring: TRIM_L, depth: 0.75, side: 0x7a1c34, paint: paintTrim(TRIM_L) },
  { key: 'trimR', ring: TRIM_R, depth: 0.75, side: 0x7a1c34, paint: paintTrim(TRIM_R) },
  { key: 'shoeL', ring: SHOE_L, depth: 1.15, side: 0x7a0f18, paint: paintShoe(true) },
  { key: 'shoeR', ring: SHOE_R, depth: 1.15, side: 0x7a0f18, paint: paintShoe(false) },
  { key: 'hairL', ring: HAIR_L, depth: 0.95, side: 0x5a1a18, paint: paintHair(HAIR_L, CURLS_L) },
  { key: 'hairR', ring: HAIR_R, depth: 0.95, side: 0x5a1a18, paint: paintHair(HAIR_R, CURLS_R) },
  { key: 'face', ring: FACE, depth: 1.1, side: 0x241414, paint: paintFace },
  { key: 'cone', ring: CONE, depth: 1.14, side: 0x8a2a3a, paint: paintCone },
  { key: 'brim', ring: BRIM, depth: 1.22, side: 0x8a2a3a, paint: paintBrim },
  { key: 'pom', ring: POM, depth: 1.2, side: 0x9a6a18, paint: paintPom },
  { key: 'stick', ring: STICK, depth: 0.3, side: 0x8a6420, paint: paintStick },
  { key: 'lolly', ring: circle(LOLLI_C, LOLLI_R, 48).slice(1), depth: 1.05, side: 0x7a1220, paint: paintLolly },
  { key: 'gloveR', ring: GLOVE_R, depth: 1.3, side: 0x1c1412, paint: glove(GLOVE_R, CREASE_R, smooth(HEAD([1070, 700, 1120, 716, 1170, 690]), false, 6)) },
  { key: 'gloveL', ring: GLOVE_L, depth: 1.45, side: 0x1c1412, paint: glove(GLOVE_L, CREASE_L, LEFT([104, 722, 190, 660, 270, 590, 336, 556])) },
];

// ---- neon ---------------------------------------------------------------------------------------------------------------------------

export type Neon = 'white' | 'azure' | 'cyan' | 'blue' | 'red' | 'pink' | 'orange' | 'yellow' | 'curl' | 'swirl' | 'lolly0' | 'lolly1' | 'lolly2';

export interface Tube {
  readonly on: Neon;
  readonly pts: Pt[];
  /** The piece whose face it stands on. */
  readonly piece: string;
  /** Tube radius, metres. */
  readonly r: number;
}

const inset = (ring: Pt[], k: number): Pt[] => {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  return ring.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k] as Pt);
};

export const TUBES: readonly Tube[] = (() => {
  const out: Tube[] = [];
  const add = (on: Neon, piece: string, pts: Pt[], r = 0.07, closed = false) => out.push({ on, piece, pts: closed ? ringed(pts) : pts, r });
  // hat
  add('yellow', 'cone', inset(CONE, 0.94), 0.075, true);
  for (let i = 0; i < 4; i++) {
    const t = 0.2 + i * 0.2;
    const at = (a: Pt, b: Pt): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    add(i % 2 ? 'pink' : 'white', 'cone', [at(CONE[0], CONE[3]), at(CONE[1], CONE[2])], 0.06);
  }
  add('red', 'brim', inset(BRIM, 0.95), 0.07, true);
  add('yellow', 'pom', circle(hd(352, 56), 14, 24), 0.09);
  add('yellow', 'pom', circle(hd(352, 56), 7, 16), 0.08);
  // hair: a red spiral in every curl, an orange edge round each cluster
  for (const [piece, ring, curls] of [['hairL', HAIR_L, CURLS_L], ['hairR', HAIR_R, CURLS_R]] as const) {
    add('curl', piece, inset(ring, 0.97), 0.085, true);
    curls.forEach(([x, y, r, dir], i) => add(i % 3 === 1 ? 'red' : 'curl', piece, spiral(hd(x, y), r / 3.1, 1.6, i * 1.7, dir), 0.065));
  }
  // face: white round the head, red brows and laugh, yellow eyes
  add('white', 'face', inset(FACE, 0.965), 0.06, true);
  add('red', 'face', smooth(HEAD([432, 562, 470, 576, 520, 572, 566, 554, 606, 526, 600, 578, 562, 620, 512, 642, 466, 632, 440, 600]), true, 4), 0.085, true);
  add('orange', 'face', smooth(HEAD([402, 540, 440, 534, 466, 548, 512, 548, 556, 534, 590, 504, 614, 494, 634, 516, 622, 578, 586, 632, 532, 662, 470, 664, 428, 642, 404, 598]), true, 4), 0.075, true);
  add('yellow', 'face', circle(hd(448, 428), 11.5, 20), 0.055);
  add('yellow', 'face', circle(hd(538, 400), 11, 20), 0.055);
  add('red', 'face', smooth(HEAD([394, 384, 406, 354, 434, 344, 458, 354]), false, 5), 0.08);
  add('red', 'face', smooth(HEAD([504, 334, 524, 320, 552, 316, 572, 332]), false, 5), 0.08);
  for (const e of [EAR_L, EAR_R]) add('pink', 'face', circle(e, 9, 14, -1.9, 1.9), 0.05);
  // the collar: the cape's scrolls in blue, the ruff in yellow
  add('pink', 'collar', inset(COLLAR, 0.985), 0.08, true);
  for (const [x, y, r, dir] of SCROLLS) add((x + y) % 3 ? 'swirl' : 'yellow', 'collar', spiral(hd(x, y), r / 2.3, 1.7, x, dir), 0.065);
  add('yellow', 'collar', RUFF, 0.065);
  for (const run of LOOPS) add('yellow', 'collar', run, 0.04);
  add('pink', 'collar', RUFF_LINE, 0.06);
  // the lollipop: three sets of petals that light in turn, so it spins
  for (let k = 0; k < 8; k++) add((['lolly0', 'lolly1', 'lolly2'] as const)[k % 3], 'lolly', petal(k), 0.075, true);
  add('white', 'lolly', circle(LOLLI_C, LOLLI_R - 1.5, 56), 0.085);
  add('red', 'lolly', circle(LOLLI_C, LOLLI_R - 9, 56), 0.07);
  add('pink', 'lolly', circle(LOLLI_C, 13, 20), 0.07);
  add('yellow', 'stick', [hd(979, 335), hd(1067, 476)], 0.09);
  // gloves in blue-white, the pointing finger most of all
  add('cyan', 'gloveL', inset(GLOVE_L, 1.0), 0.09, true);
  for (const p of CREASE_L) add('white', 'gloveL', p, 0.055);
  add('cyan', 'gloveR', GLOVE_R, 0.09, true);
  for (const p of CREASE_R) add('white', 'gloveR', p, 0.055);
  // the frills, the panel, the screens' frame
  for (const [piece, ring] of [['flangeL', FLANGE_L], ['flangeR', FLANGE_R], ['trimL', TRIM_L], ['trimR', TRIM_R]] as const) {
    add('yellow', piece, inset(ring, 0.93), 0.065, true);
    add('pink', piece, inset(ring, 0.84), 0.055, true);
  }
  add('red', 'panel', NAMES_PANEL, 0.07, true);
  add('yellow', 'cabinet', SCREEN_BOX, 0.08, true);
  add('red', 'cabinet', AS_IS([244, 649, 756, 646, 770, 1068, 213, 1067]), 0.07, true);
  // the shoes
  for (const [piece, ring] of [['shoeL', SHOE_L], ['shoeR', SHOE_R]] as const) {
    const L = piece === 'shoeL';
    add('red', piece, ring, 0.09, true);
    add('yellow', piece, L ? smooth(FEET([75, 215, 110, 172, 175, 172, 245, 210, 270, 280, 262, 340, 205, 330, 130, 280]), true, 5) : smooth(FEET([1170, 488, 1215, 420, 1290, 385, 1375, 385, 1432, 420, 1440, 470, 1380, 488, 1280, 492]), true, 5), 0.075, true);
    add('orange', piece, circle(L ? ft(385, 290) : ft(1074, 345), 30, 28), 0.07);
    add('pink', piece, circle(L ? ft(385, 290) : ft(1074, 345), 17, 22), 0.065);
    add('pink', piece, spiral(L ? ft(512, 368) : ft(912, 368), 30, 2.2, 0, L ? 1 : -1), 0.07);
    add('white', piece, circle(L ? ft(108, 196) : ft(1398, 432), 19, 22), 0.065);
  }
  return out;
})();

// ---- lamps -------------------------------------------------------------------------------------------------------------------------

export interface LampRun {
  readonly piece: string;
  readonly pts: Pt[];
  /** Spacing, picture pixels. */
  readonly step: number;
  /** Which chase it belongs to. */
  readonly ring: number;
}

export const LAMPS: readonly LampRun[] = [
  { piece: 'cabinet', pts: ringed(AS_IS([239, 643, 761, 641, 776, 1074, 207, 1073])), step: 13, ring: 0 },
  { piece: 'flangeL', pts: ringed(inset(FLANGE_L, 0.975)), step: 11, ring: 1 },
  { piece: 'flangeR', pts: ringed(inset(FLANGE_R, 0.975)), step: 11, ring: 1 },
  { piece: 'trimL', pts: ringed(inset(TRIM_L, 0.975)), step: 11, ring: 1 },
  { piece: 'trimR', pts: ringed(inset(TRIM_R, 0.975)), step: 11, ring: 1 },
  { piece: 'lolly', pts: circle(LOLLI_C, LOLLI_R - 4.5, 56), step: 12, ring: 2 },
  { piece: 'brim', pts: HEAD([338, 326, 450, 292, 574, 248]), step: 10, ring: 0 },
  { piece: 'collar', pts: RUFF_LINE, step: 12, ring: 2 },
];

// ---- the raised letters -------------------------------------------------------------------------------------------------------------

/** Fat circus letters on a grid 14 high (y down): the outline first, then any holes. */
const GLYPHS: Readonly<Record<string, number[][]>> = {
  I: [[0, 0, 5.2, 0, 5.2, 2.6, 4.4, 2.6, 4.4, 11.4, 5.2, 11.4, 5.2, 14, 0, 14, 0, 11.4, 0.8, 11.4, 0.8, 2.6, 0, 2.6]],
  L: [[0, 0, 5.2, 0, 5.2, 2.4, 4.4, 2.4, 4.4, 11, 6, 11, 6, 9, 8, 9, 8, 14, 0, 14, 0, 11.6, 0.8, 11.6, 0.8, 2.4, 0, 2.4]],
  T: [[0, 0, 9.4, 0, 9.4, 5, 7.2, 5, 7, 2.8, 6.4, 2.8, 6.4, 11.6, 7.4, 11.6, 7.4, 14, 2, 14, 2, 11.6, 3, 11.6, 3, 2.8, 2.4, 2.8, 2.2, 5, 0, 5]],
  E: [[0, 0, 8, 0, 8, 4.4, 6, 4.4, 5.8, 2.8, 4.6, 2.8, 4.6, 5.6, 6.2, 5.6, 6.2, 8.4, 4.6, 8.4, 4.6, 11.2, 6, 11.2, 6.2, 9.4, 8.4, 9.4, 8.4, 14, 0, 14, 0, 11.6, 0.8, 11.6, 0.8, 2.4, 0, 2.4]],
  H: [[0, 0, 4.8, 0, 4.8, 2.4, 4, 2.4, 4, 5.6, 6, 5.6, 6, 2.4, 5.2, 2.4, 5.2, 0, 10, 0, 10, 2.4, 9.2, 2.4, 9.2, 11.6, 10, 11.6, 10, 14, 5.2, 14, 5.2, 11.6, 6, 11.6, 6, 8.4, 4, 8.4, 4, 11.6, 4.8, 11.6, 4.8, 14, 0, 14, 0, 11.6, 0.8, 11.6, 0.8, 2.4, 0, 2.4]],
  U: [[0, 0, 4.8, 0, 4.8, 2.4, 4, 2.4, 4, 10.2, 5.2, 11.4, 6.4, 10.2, 6.4, 2.4, 5.6, 2.4, 5.6, 0, 10, 0, 10, 2.4, 9.4, 2.4, 9.4, 10.2, 8.6, 12.6, 6.6, 14, 3.8, 14, 1.8, 12.6, 0.8, 10.2, 0.8, 2.4, 0, 2.4]],
  C: [[9, 0.4, 9, 5, 6.9, 5, 6.5, 3.2, 5.4, 2.6, 4.4, 3.4, 4, 5, 4, 9, 4.4, 10.6, 5.4, 11.4, 6.5, 10.8, 6.9, 9, 9.1, 9, 8.8, 11.6, 7.2, 13.4, 5, 14, 2.6, 13.4, 0.9, 11.8, 0.1, 9, 0.1, 5, 0.9, 2.2, 2.6, 0.6, 5, 0, 6.6, 0.4, 7.6, 1.2, 7.8, 0.4]],
  O: [[4.8, 0, 7.4, 0.7, 9, 2.4, 9.6, 5, 9.6, 9, 9, 11.6, 7.4, 13.3, 4.8, 14, 2.2, 13.3, 0.6, 11.6, 0, 9, 0, 5, 0.6, 2.4, 2.2, 0.7], [4.8, 2.8, 5.8, 3.6, 6, 5, 6, 9, 5.8, 10.4, 4.8, 11.2, 3.8, 10.4, 3.6, 9, 3.6, 5, 3.8, 3.6]],
  S: [[8.5, 0.4, 8.5, 4.8, 6.4, 4.8, 5.8, 3.2, 4.4, 2.6, 3.5, 3.2, 3.6, 4.4, 4.8, 5.2, 6.8, 6, 8.3, 7.4, 8.8, 9.6, 8.1, 12, 6.4, 13.5, 4.2, 14, 2.6, 13.7, 1.8, 13, 1.6, 13.7, 0.2, 13.7, 0.2, 9.2, 2.3, 9.2, 2.9, 10.8, 4.2, 11.4, 5.3, 10.8, 5.3, 9.7, 4, 8.9, 2, 8, 0.7, 6.7, 0.2, 4.6, 0.8, 2.2, 2.4, 0.6, 4.4, 0, 6, 0.3, 7, 1.1, 7.2, 0.4]],
  R: [[0, 0, 6, 0, 8.3, 0.8, 9.4, 2.6, 9.4, 4.8, 8.6, 6.4, 7.2, 7.3, 8.6, 8.4, 9.1, 11.4, 10, 11.6, 10, 14, 6, 14, 5.5, 9.2, 4.4, 8.4, 4.4, 11.6, 5.2, 11.6, 5.2, 14, 0, 14, 0, 11.6, 0.8, 11.6, 0.8, 2.4, 0, 2.4], [4.4, 2.6, 5.4, 2.8, 5.9, 3.6, 5.9, 4.8, 5.4, 5.6, 4.4, 5.8]],
  A: [[3, 0, 7, 0, 9.2, 11.6, 10, 11.6, 10, 14, 5.4, 14, 5.4, 11.6, 6.3, 11.6, 6, 10, 4, 10, 3.7, 11.6, 4.6, 11.6, 4.6, 14, 0, 14, 0, 11.6, 0.8, 11.6], [5, 3.4, 5.8, 7.6, 4.2, 7.6]],
  N: [[0, 0, 4.2, 0, 7, 6.6, 7, 2.4, 6.2, 2.4, 6.2, 0, 10, 0, 10, 2.4, 9.2, 2.4, 9.2, 14, 6.2, 14, 3, 6.8, 3, 11.6, 3.9, 11.6, 3.9, 14, 0, 14, 0, 11.6, 0.8, 11.6, 0.8, 2.4, 0, 2.4]],
  '.': [[1.6, 5.6, 2.7, 6, 3.2, 7, 2.7, 8, 1.6, 8.4, 0.5, 8, 0, 7, 0.5, 6]],
};

export interface Letter {
  readonly outline: Pt[];
  readonly holes: Pt[][];
}

/** The name in two lines, fitted to the spans the real letters fill. */
export const LETTERS: readonly Letter[] = (() => {
  const out: Letter[] = [];
  const lines: ReadonlyArray<{ text: string; x0: number; x1: number; y0: number; y1: number }> = [
    { text: 'CIRCUS CIRCUS', x0: 255, x1: 747, y0: 489, y1: 561 },
    { text: 'HOTEL.CASINO', x0: 249, x1: 743, y0: 567, y1: 635 },
  ];
  const GAP = 1.1;
  const SPACE = 6;
  for (const l of lines) {
    const widths = [...l.text].map((ch) => (ch === ' ' ? SPACE : Math.max(...GLYPHS[ch][0].filter((_, i) => i % 2 === 0))));
    const total = widths.reduce((s, w) => s + w, 0) + GAP * (l.text.length - 1);
    const kx = (l.x1 - l.x0) / total;
    const ky = (l.y1 - l.y0) / 14;
    let at = 0;
    [...l.text].forEach((ch, i) => {
      if (ch !== ' ') {
        const rings = GLYPHS[ch].map((flat) => {
          const pts: Pt[] = [];
          for (let j = 0; j < flat.length; j += 2) pts.push([l.x0 + (at + flat[j]) * kx, l.y0 + flat[j + 1] * ky]);
          return pts;
        });
        out.push({ outline: rings[0], holes: rings.slice(1) });
      }
      at += widths[i] + GAP;
    });
  }
  return out;
})();

// ---- the screens --------------------------------------------------------------------------------------------------------------------

export const SCREEN_W = 512;
export const SCREEN_H = 400;

function say(c: Ctx, text: string, x: number, y: number, size: number, color: string, maxW: number, weight = '800', family = "'Segoe UI', Arial, sans-serif"): void {
  c.font = `${weight} ${size}px ${family}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, x, y, maxW);
}

/** A coaster loop for the theme park's panel: two rails with their ties, lattice posts and a train climbing the loop. */
function coaster(c: Ctx, x: number, y: number, r: number): void {
  c.strokeStyle = '#8f5fb8';
  c.lineWidth = 2;
  for (let i = -4; i <= 4; i++) {
    const px = x + (i * r) / 2.2;
    c.beginPath();
    c.moveTo(px, y + r);
    c.lineTo(px, y + r * 1.72);
    c.lineTo(px + r / 2.2, y + r * 1.1);
    c.stroke();
  }
  const track = (grow: number) => {
    c.beginPath();
    c.moveTo(x - r * 2.2, y + r + grow);
    c.quadraticCurveTo(x - r, y + r * 1.1 + grow, x, y + r + grow);
    c.arc(x, y, r + grow, Math.PI / 2, Math.PI / 2 - Math.PI * 2, true);
    c.quadraticCurveTo(x + r, y + r * 1.1 + grow, x + r * 2.2, y - r * 0.2 + grow);
  };
  c.lineWidth = 4;
  c.strokeStyle = '#ffd34d';
  track(0);
  c.stroke();
  c.lineWidth = 3;
  c.strokeStyle = '#e8486a';
  track(7);
  c.stroke();
  c.strokeStyle = '#ffe9b0';
  c.lineWidth = 1.5;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.lineTo(x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7));
    c.stroke();
  }
  // the train: three cars on the inside of the loop, riders with their arms up
  [-0.75, -0.25, 0.25].forEach((a, i) => {
    c.save();
    c.translate(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8));
    c.rotate(a - Math.PI / 2);
    c.fillStyle = ['#ff5a4a', '#4ac0ff', '#7ae06a'][i];
    c.beginPath();
    c.roundRect(-11, -6, 22, 12, 4);
    c.fill();
    for (const dx of [-5, 5]) {
      c.fillStyle = '#f2c7a0';
      c.beginPath();
      c.arc(dx, -10, 4, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#f2c7a0';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(dx - 2, -8);
      c.lineTo(dx - 6, -17);
      c.moveTo(dx + 2, -8);
      c.lineTo(dx + 6, -17);
      c.stroke();
    }
    c.restore();
  });
}

/** A little snapshot: sky or hall, then what is in it, so a board's photo never reads as an empty block. */
function snap(c: Ctx, x: number, y: number, w: number, h: number, kind: number): void {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, ['#f7a8c0', '#7fc4ee', '#f5b45a', '#8a6fd0', '#5fb8a8'][kind]);
  sky.addColorStop(1, '#2a1c3a');
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);
  if (kind === 1 || kind === 3) {
    // a ride: hoops of track on their posts
    c.strokeStyle = kind === 1 ? '#d8303c' : '#ffd34d';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x + w * 0.42, y + h * 0.5, h * 0.3, 0, Math.PI * 2);
    c.moveTo(x, y + h * 0.82);
    c.quadraticCurveTo(x + w * 0.7, y + h * 0.9, x + w, y + h * 0.25);
    for (let i = 1; i < 6; i++) {
      c.moveTo(x + (w * i) / 6, y + h * 0.8);
      c.lineTo(x + (w * i) / 6, y + h);
    }
    c.stroke();
  } else {
    // faces at the games: heads over bright shirts under a string of lamps
    for (let i = 0; i < 6; i++) {
      c.fillStyle = '#ffe9a0';
      c.fillRect(x + (w * i) / 6 + 4, y + 4 + (i % 2) * 3, 3, 3);
    }
    for (let i = 0; i < 3; i++) {
      const cx = x + w * (0.2 + i * 0.3);
      const cy = y + h * (0.5 + (i % 2) * 0.08);
      c.fillStyle = ['#e8486a', '#f4f1ea', '#3a78c8', '#e8a02a'][(i + kind) % 4];
      c.beginPath();
      c.ellipse(cx, cy + h * 0.38, w * 0.14, h * 0.27, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = ['#e9bd97', '#b9805c', '#f2cfb0'][(i + kind) % 3];
      c.beginPath();
      c.arc(cx, cy, h * 0.14, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2;
  c.strokeRect(x, y, w, h);
}

/** A flyer stretched out from a trapeze: arms up to the bar, pointed toes trailing, in a spotlight. */
function acrobat(c: Ctx, x: number, y: number, k: number): void {
  c.save();
  c.translate(x, y);
  c.scale(Math.abs(k), Math.abs(k));
  // a negative size is the partner, flying the other way
  if (k < 0) c.scale(-1, 1);
  c.rotate(-0.12);
  const beam = c.createRadialGradient(0, 0, 4, 0, 0, 78);
  beam.addColorStop(0, 'rgba(255,244,200,0.4)');
  beam.addColorStop(1, 'rgba(255,244,200,0)');
  c.fillStyle = beam;
  c.fillRect(-78, -62, 156, 124);
  // a limb drawn as joints with a width at each, so it tapers like one
  const limb = (pts: ReadonlyArray<[number, number, number]>, color: string) => {
    c.fillStyle = color;
    pts.forEach(([px, py, w], i) => {
      c.beginPath();
      c.arc(px, py, w / 2, 0, Math.PI * 2);
      c.fill();
      if (!i) return;
      const [qx, qy, v] = pts[i - 1];
      const len = Math.hypot(px - qx, py - qy) || 1;
      const [nx, ny] = [-(py - qy) / len, (px - qx) / len];
      c.beginPath();
      c.moveTo(qx + (nx * v) / 2, qy + (ny * v) / 2);
      c.lineTo(px + (nx * w) / 2, py + (ny * w) / 2);
      c.lineTo(px - (nx * w) / 2, py - (ny * w) / 2);
      c.lineTo(qx - (nx * v) / 2, qy - (ny * v) / 2);
      c.fill();
    });
  };
  // the trapeze: two ropes and the bar
  c.strokeStyle = '#d8c9a0';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(56, -62);
  c.lineTo(62, -30);
  c.moveTo(78, -62);
  c.lineTo(72, -14);
  c.stroke();
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(59, -32);
  c.lineTo(73, -13);
  c.stroke();
  limb([[18, -10, 9], [40, -13, 6], [62, -26, 4], [64, -28, 6]], '#c99a76'); // far arm
  limb([[-12, -4, 12], [-38, -8, 7], [-62, -20, 4], [-72, -22, 2.5]], '#c99a76'); // far leg
  limb([[-8, 1, 13], [-35, 11, 8], [-60, 13, 4.5], [-72, 17, 2.5]], '#eab894');
  // the body in its leotard, waist drawn in, spangles across it
  limb([[-10, -1, 14], [2, -3, 10], [17, -9, 15]], '#d8243c');
  c.fillStyle = '#ffe9a0';
  for (const [px, py] of [[-12, -4], [-7, 1], [-1, -5], [5, -1], [10, -10], [16, -5], [20, -12], [13, -14]]) c.fillRect(px, py, 2, 2);
  limb([[22, -8, 8], [44, -3, 5.5], [65, -14, 4], [68, -17, 6]], '#eab894'); // near arm
  limb([[20, -13, 6], [27, -18, 5.5]], '#eab894'); // neck
  c.fillStyle = '#eab894';
  c.beginPath();
  c.ellipse(32, -22, 8, 9, 0.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#4a2214';
  c.beginPath();
  c.arc(30, -25, 8.5, Math.PI * 0.7, Math.PI * 1.9);
  c.fill();
  c.beginPath();
  c.arc(23, -27, 4.5, 0, Math.PI * 2);
  c.fill();
  c.fillRect(34, -24, 2, 2);
  c.restore();
}

/** The three pages the boards turn through; the first is the board as photographed on 27 September 2026. */
export const PAGES: ReadonlyArray<(c: Ctx) => void> = [
  (c) => {
    c.fillStyle = '#0c0a12';
    c.fillRect(0, 0, SCREEN_W, SCREEN_H);
    c.fillStyle = '#4b2a78';
    c.fillRect(8, 8, 496, 196);
    say(c, 'The Adventuredome', 134, 44, 44, '#ffffff', 236, 'italic 700', "'Segoe Script', 'Brush Script MT', cursive");
    c.fillStyle = '#ffffff';
    c.fillRect(34, 70, 204, 24);
    say(c, 'INDOOR THEME PARK', 136, 83, 17, '#3a1c60', 196);
    snap(c, 42, 106, 92, 86, 1);
    snap(c, 140, 106, 92, 86, 3);
    for (let i = 0; i < 3; i++) snap(c, 258 + i * 80, 24, 76, 62, [0, 2, 4][i]);
    say(c, 'THE', 366, 116, 30, '#ffffff', 200, '900', "'Cooper Black', 'Arial Black', sans-serif");
    say(c, 'MIDWAY', 378, 162, 58, '#ffffff', 228, '900', "'Cooper Black', 'Arial Black', sans-serif");
    c.fillStyle = '#231b33';
    c.fillRect(8, 214, 176, 178);
    c.fillStyle = '#c02a62';
    c.beginPath();
    c.arc(96, 303, 80, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      c.beginPath();
      c.arc(96 + Math.cos(a) * 70, 303 + Math.sin(a) * 70, 2.2, 0, Math.PI * 2);
      c.fill();
    }
    say(c, 'FREE', 96, 284, 46, '#ffffff', 120, '900');
    say(c, 'PARKING', 96, 328, 31, '#ffffff', 126, '900');
    c.fillStyle = '#141a38';
    c.fillRect(194, 214, 310, 178);
    acrobat(c, 348, 282, 1.55);
    say(c, 'FREE CIRCUS ACTS', 349, 362, 32, '#ffffff', 296, '900');
  },
  (c) => {
    c.fillStyle = '#14102c';
    c.fillRect(0, 0, SCREEN_W, SCREEN_H);
    say(c, 'FREE', 128, 68, 78, '#ff4a63', 220, '900', 'Georgia, serif');
    say(c, 'WORLD CLASS', 128, 132, 32, '#ffffff', 232);
    say(c, 'CIRCUS ACTS!', 128, 172, 32, '#ffffff', 232);
    const g = c.createLinearGradient(0, 12, 0, 208);
    g.addColorStop(0, '#ffb13a');
    g.addColorStop(1, '#e86a1c');
    c.fillStyle = g;
    c.fillRect(256, 12, 244, 196);
    acrobat(c, 352, 72, 1.05);
    acrobat(c, 402, 158, -1.05);
    say(c, 'Fun & Games at the Midway!', 256, 256, 40, '#ffe14a', 486, '800', 'Georgia, serif');
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? '#f4f1ea' : '#d62c3c';
      c.beginPath();
      c.moveTo(256, 296);
      c.lineTo(i * 57, 400);
      c.lineTo((i + 1) * 57, 400);
      c.fill();
    }
  },
  (c) => {
    c.fillStyle = '#3c2468';
    c.fillRect(0, 0, SCREEN_W, SCREEN_H);
    say(c, 'The Adventuredome', 256, 52, 50, '#ffffff', 470, '800', "'Trebuchet MS', 'Segoe UI', sans-serif");
    say(c, 'THEME PARK', 256, 100, 28, '#9ee8ff', 300);
    coaster(c, 256, 202, 58);
    say(c, '25 Rides &', 256, 322, 46, '#ffffff', 470, '800', 'Georgia, serif');
    say(c, 'Attractions!', 256, 370, 46, '#ffe14a', 470, '800', 'Georgia, serif');
  },
];
