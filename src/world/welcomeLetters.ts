// The lettering of the Welcome to Fabulous Las Vegas sign as it is painted: "Fabulous" in its brush script, LAS VEGAS and NEVADA in the sign painter's own capitals,
// not any typeface's. The outlines were traced from photographs taken square on; each group is in the measure of the picture it was traced from, and `FROM` says
// where that picture lies on the sign. Canvas paths only.

type Ctx = CanvasRenderingContext2D;
/** Where a tracing's origin lies (in the sign's own measure, whose middle is MID and whose width is WIDE), and how many of its units go to one of those. */
type From = readonly [x: number, y: number, per: number];

const MID = [787.2, 629.8] as const;
const WIDE = 1145.8;
/** The photographs hang a hair clockwise. */
const LEAN = 0.0115;

const FROM = {
  script: [440, 500, 2.846],
  end: [840, 500, 3.7],
  city: [830, 473.9, 3.7],
  state: [560, 700, 3.5238],
} as const satisfies Record<string, From>;

function on(ctx: Ctx, w: number, h: number, [x, y, per]: From, draw: () => void): void {
  const k = w / WIDE;
  ctx.save();
  ctx.transform(1, -LEAN, 0, 1, 0, LEAN * (w / 2));
  ctx.translate(w / 2 + (x - MID[0]) * k, h / 2 + (y - MID[1]) * k);
  ctx.scale(k / per, k / per);
  draw();
  ctx.restore();
}

const fill = (ctx: Ctx, d: string): void => ctx.fill(new Path2D(d), 'evenodd');

const TO = 'M48,96 H154 V108 H105 V215 H90 V108 H48 Z M226,96 A62,60 0 1 1 225.9,96 Z M226,109 A48,47 0 1 0 226.1,109 Z';
const F = 'M427,90 C423,62 432,53 452,54 L752,70 L772,92 L553,92 L521,143 L618,148 L636,167 L507,164 L442,250 C430,268 398,268 395,250 L462,163 L434,150 L432,139 L475,141 L506,92 Z';
/** a, b, u and the beginning of l, as the brush went. */
const ABU = [
  'M803,137 C775,117 716,140 686,182 C660,220 686,232 716,220 C756,202 790,160 806,134 C784,176 768,206 782,221 C796,234 830,220 862,198',
  'M862,198 C905,166 968,112 982,78 C984,66 966,68 950,86 C920,122 892,170 884,200 C880,226 896,228 914,226 C954,220 996,184 1000,156 C1002,142 990,142 984,148 C1014,166 1052,156 1086,138',
  'M1088,136 C1058,176 1036,206 1046,219 C1058,230 1090,212 1112,190 C1134,168 1152,146 1163,132 C1146,162 1122,202 1134,220 C1148,232 1186,212 1222,184',
];
/** l, o, u, s, in the other picture. */
const LOUS = [
  'M-14,284 C60,258 130,214 185,166 C232,126 266,110 264,98 C258,86 232,94 212,118 C176,160 140,208 132,250 C126,284 146,288 174,286 C214,282 262,254 306,222',
  'M416,188 C392,176 344,200 318,244 C296,284 314,300 344,298 C384,292 424,254 430,218 C432,200 424,190 412,190 C434,212 470,214 504,202',
  'M526,188 C504,226 482,262 494,280 C508,294 542,280 566,254 C590,226 610,202 622,188 C602,224 584,262 600,282 C616,294 652,278 692,252',
  'M692,252 C724,232 756,206 776,184 C770,216 788,248 776,280 C762,300 716,300 698,286',
];
const TAIL = 'M770,270 L932,264 C920,284 902,297 878,298 L770,300 Z';

const S1 = 'M555,311 C530,298 505,293 480,293 C402,293 351,332 351,392 C351,445 385,466 425,494 C455,514 472,526 472,546 C472,564 452,573 428,573 C400,573 372,563 351,549 L351,609 C374,618 400,622 428,622 C512,622 569,582 569,514 C569,470 540,458 494,432 C462,414 437,404 437,384 C437,362 458,349 492,349 C512,349 532,354 555,366 Z';
const LAS_VE = [
  // (the L was traced lower down the same picture and brought over)
  'M-184,292 L-94,292 L-104,546 L4,549 L2,613 L-200,611 Z',
  'M130,294 L237,294 L321,616 L226,614 L209,553 L122,552 L105,613 L22,612 Z M174,357 L137,507 L208,509 Z',
  S1,
  'M728,302 L832,304 L904,500 L983,305 L1062,307 L930,624 L857,624 Z',
  'M1087,308 L1281,309 V365 H1172 V433 L1272,434 V489 H1172 V569 L1281,571 V628 L1084,627 Z',
];
const GAS = [
  'M652,598 C630,545 560,497 468,497 C335,497 252,585 252,705 C252,835 340,922 470,922 C600,922 672,830 672,700 L672,685 L446,683 V752 L553,754 C553,810 520,848 470,848 C408,848 371,795 371,706 C371,625 405,573 468,573 C510,573 537,596 549,634 Z',
  'M789,503 L925,505 L1057,924 L933,923 L914,848 L786,848 L768,921 L669,920 Z M849,590 L809,784 L892,786 Z',
  'M1340,522 C1305,508 1265,503 1232,503 C1140,503 1080,556 1080,630 C1080,700 1125,728 1178,765 C1222,795 1251,805 1251,827 C1251,848 1222,857 1195,857 C1158,857 1122,845 1094,827 L1094,911 C1125,925 1160,931 1195,931 C1300,931 1373,875 1373,785 C1373,738 1335,716 1275,686 C1235,664 1199,650 1199,622 C1199,594 1222,576 1262,576 C1288,576 1315,583 1340,597 Z',
];
const NEVADA = [
  'M195,197 H240 L288,268 L286,200 H326 L321,331 H276 L231,262 L232,331 L191,330 Z',
  'M410,202 L518,203 L517,231 H450 L449,254 L512,255 V282 H447 L446,304 L518,305 L517,334 L404,333 Z',
  'M588,204 L640,205 L664,292 L692,206 L729,207 L684,336 L634,335 Z',
  'M829,207 L870,208 L920,338 H876 L867,316 L823,315 L815,336 H777 Z M846,243 L834,287 L858,288 Z',
  'M996,209 L1056,210 C1100,210 1118,238 1117,275 C1116,318 1092,341 1050,341 H992 Z M1038,239 L1036,312 H1050 C1066,312 1075,300 1075,275 C1075,252 1068,239 1050,239 Z',
  'M1230,211 L1272,212 L1321,343 H1278 L1268,321 L1224,320 L1216,342 L1176,341 Z M1248,247 L1235,291 L1260,292 Z',
];
/** The sign company's mark, small under it all. */
const MARK = 'M634,479 H668 V511 H648 C640,511 634,505 634,497 Z M651,521 A17,14.5 0 1 1 650.9,521 Z M676,479 H716 V549 H676 C685,540 685,520 676,511 Z';

function brush(ctx: Ctx, wide: number, strokes: readonly string[]): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = wide;
  for (const s of strokes) ctx.stroke(new Path2D(s));
}

/** The words of the south face, over the whole of a canvas that is the cabinet's own box, `w` by `h`. */
export function letterSign(ctx: Ctx, w: number, h: number, red: string, blue: string): void {
  ctx.fillStyle = ctx.strokeStyle = blue;
  on(ctx, w, h, FROM.script, () => {
    fill(ctx, TO);
    fill(ctx, F);
    brush(ctx, 25, ABU);
  });
  on(ctx, w, h, FROM.end, () => {
    brush(ctx, 32, LOUS);
    fill(ctx, TAIL);
  });
  on(ctx, w, h, FROM.state, () => {
    for (const d of NEVADA) fill(ctx, d);
  });
  ctx.fillStyle = red;
  on(ctx, w, h, FROM.script, () => {
    for (const d of LAS_VE) fill(ctx, d);
  });
  on(ctx, w, h, FROM.city, () => {
    for (const d of GAS) fill(ctx, d);
  });
  on(ctx, w, h, FROM.state, () => {
    ctx.fillStyle = '#b01228';
    fill(ctx, MARK);
    ctx.font = '60px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('YESCO', 752, 538, 192);
  });
}

/** The neon tubes of WELCOME, one letter a dollar, as single lines in a box from -1 to 1 (y down). */
export const TUBES: Readonly<Record<string, string>> = {
  W: 'M-0.62,-0.56 L-0.34,0.54 L0,-0.42 L0.34,0.54 L0.62,-0.56',
  E: 'M0.4,-0.56 H-0.4 V0.54 H0.42 M-0.4,-0.04 H0.32',
  L: 'M-0.34,-0.58 V0.54 H0.44',
  C: 'M0.42,-0.42 C0.14,-0.72 -0.5,-0.62 -0.5,0 C-0.5,0.62 0.14,0.7 0.42,0.42',
  O: 'M0,-0.6 C0.76,-0.6 0.76,0.6 0,0.6 C-0.76,0.6 -0.76,-0.6 0,-0.6 Z',
  M: 'M-0.52,0.56 V-0.56 L0,0.44 L0.52,-0.56 V0.56',
};
