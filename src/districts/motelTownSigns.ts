// The signs of the motels on and round Fremont Street (motelTownPlan.ts), after photographs by day and by night. In metres in the sign's own frame, as the
// Boulevard's (motelRowSigns.ts): u to the right of somebody looking at its front, y up; the back shows the same.
import { BLOCK_FONT, HAND_FONT, NARROW_FONT, SANS_FONT, SLAB_FONT, Stand, drawn } from './boneyardKit.ts';
import { horseshoe } from './boneyardPens.ts';
import type { P2 } from './heroFaces.ts';
import { column, face, filled, star } from './motelRowSigns.ts';
import { down, glass, neon, paper, plate, post, reader, round, shine, there, tin } from './neonTrailSigns.ts';
import type { Tools } from './neonTrailSigns.ts';
import { HEAVY, SANS, SCRIPT } from './placeKit.ts';

const [DARK, WHITE, CREAM, RED, YELLOW, GREEN] = [0x24252a, 0xf6f5f0, 0xf3ead0, 0xc6262c, 0xf2c62a, 0x2f9a5c];
/** An outline bent up in the middle: `w` wide, its ends `h` high, `up` more in the middle. */
const arched = (w: number, h: number, up: number): P2[] => [[-w / 2, -h / 2], [w / 2, -h / 2], ...Array.from({ length: 13 }, (_, i): P2 => [w / 2 - (i / 12) * w, h / 2 + Math.sin((i / 12) * Math.PI) * up])];

/** On the roof over 8th Street: a navy box, white letters in red glass, an arrow of bulbs down to the lobby. */
function downtowner(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffffff, 0.08);
  for (const u of [-2.2, 0, 2.2]) t.y.bar(S, [u, 6, 0], [u, 8.2, 0], 0.07, 0x6a6e72);
  tin(t, plate(6, 1.75), 0, 9.6, 0.7, 0x1d3a5c, { edge: 0x15293f, tube: 0x7fc4ff, r: 0.022, power: 0.3 });
  neon(t, 'MOTEL', 0, 9.6, 5, 1.24, 0.35, 0xff5a4a, { font: BLOCK_FONT, face: WHITE, r: 0.03 });
  tin(t, plate(5.2, 0.86), 0.2, 8.24, 0.56, WHITE, { edge: 0x8a8e92 });
  paper(t, 5, 0.74, 0.2, 8.24, 0.29, face('#f5f3ec', '#aca694', [['Downtowner', 0.34, 0.6, '#1d3a5c', SCRIPT], ['A P T S .', 0.82, 0.28, '#c6262c', SANS]]));
  // the arrow bends off the box and points down at the door
  tin(t, there([-2.9, 10.7], [-3.6, 10.7], [-4.5, 9.9], [-4.5, 7.4], [-5.1, 7.4], [-4.2, 6.1], [-3.3, 7.4], [-3.9, 7.4], [-3.9, 9.6], [-3.45, 10.1], [-2.9, 10.1]), 0, 0, 0.3, 0xf4efe0, { edge: 0x1d3a5c, bulbs: 0.2 });
}

function cityCenter(t: Tools): void {
  column(t, -1.7, 0.7, 0, 9.4, 0xc9775a);
  tin(t, plate(0.56, 1.5), -1.7, 8.1, 0.76, CREAM);
  down(t, '700', -1.7, 8.55, 0.42, 0.4, 0.45, 0.38, 0xff6a50, { font: SANS_FONT, face: 0x7a3a2c, r: 0.012, inset: 0.012 });
  tin(t, plate(4.4, 3), 0.9, 7.3, 0.62, WHITE, { edge: 0x8c2f2c, tube: 0xff7a5a, r: 0.022, power: 0.35 });
  neon(t, 'CITY\nCENTER', 0.9, 7.85, 3.7, 1.36, 0.31, 0xff4a3a, { font: BLOCK_FONT, face: RED, r: 0.02 });
  neon(t, 'MOTEL', 0.9, 6.42, 2.9, 0.62, 0.31, 0xff4a3a, { font: SLAB_FONT, face: RED, r: 0.018 });
  tin(t, drawn('center skyline', 4.2, 0.9, filled(420, 90, 'M 0 90 L 0 60 L 40 60 L 40 34 L 84 34 L 84 70 L 120 70 L 120 12 L 150 12 L 150 4 L 160 4 L 160 12 L 188 12 L 188 52 L 230 52 L 230 26 L 276 26 L 276 62 L 316 62 L 316 40 L 352 40 L 352 72 L 420 72 L 420 90 Z')), 0.9, 9.25, 0.3, 0x8c2f2c, { tube: 0xffa060, r: 0.016, inset: 0.03 });
  tin(t, plate(4.4, 1.2), 0.9, 5.05, 0.5, 0x1c1c1f);
  paper(t, 4.24, 1.06, 0.9, 5.05, 0.26, face('#1c1c1f', '#121214', [['DAILY • WEEKLY', 0.29, 0.4, '#ffb060'], ['FREE WIFI • PARKING', 0.74, 0.36, '#ffb060']]));
}

function lucky(t: Tools): void {
  post(t, 0, 0.34, 6.4, CREAM);
  tin(t, plate(3.9, 3.7), 0, 6.1, 0.62, CREAM, { edge: 0x1f7a4c, tube: 0x6affa0, r: 0.026, power: 0.35 });
  tin(t, there(...arched(4.7, 1.1, 0.62)), 0, 8.1, 0.76, 0x1f7a4c, { edge: 0x145234, bulbs: 0.24 });
  neon(t, 'LUCKY', 0, 8.28, 3.7, 1.06, 0.39, 0xffe25a, { font: BLOCK_FONT, face: YELLOW, r: 0.026 });
  // four leaves on a stem
  for (const [a, c] of [[0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]] as const) tin(t, there(...round(0.42, 16).map(([p, q]): P2 => [p + a * 0.8, q + c * 0.8])), -1.1, 6.95, 0.68, GREEN, { tube: 0x7affa8, r: 0.014, inset: 0.05, power: 0.4 });
  glass(t, [[[-1.1, 6.6], [-0.98, 6.2], [-0.7, 5.95]]], 0.37, 0.024, 0x7affa8);
  neon(t, 'MOTEL', 0.42, 6.86, 2.05, 0.7, 0.31, 0xff8a3a, { font: BLOCK_FONT, face: 0xe87a24, r: 0.022 });
  paper(t, 3.5, 0.72, 0, 5.62, 0.32, face('#f3ead0', '#b3a680', [['AIR CONDITIONED', 0.3, 0.44, '#1f5a8c', HEAVY], ['KITCHENETTES • WEEKLY', 0.78, 0.36, '#c6262c', SANS]]));
  tin(t, plate(3.7, 0.72), 0, 4.72, 0.68, 0x1f7a4c);
  neon(t, 'TV', -1.3, 4.72, 0.6, 0.44, 0.34, 0xfff4d0, { r: 0.016, inset: 0.014 });
  neon(t, 'VACANCY', 0.45, 4.72, 2.1, 0.42, 0.34, 0xff6a4a, { r: 0.018, inset: 0.014 });
}

function alicia(t: Tools): void {
  post(t, 0, 0.26, 4.6, YELLOW, false);
  tin(t, there(...arched(3.2, 2.7, 0.7)), 0, 5.5, 0.5, YELLOW, { edge: 0x9a7a14, tube: 0xffd860, r: 0.022, power: 0.3 });
  neon(t, 'ALICIA', 0, 6.72, 2.4, 0.66, 0.25, 0xff4a3a, { font: SLAB_FONT, face: RED, r: 0.02 });
  neon(t, 'MOTEL', 0, 5.92, 2.7, 0.76, 0.25, 0xff4a3a, { font: BLOCK_FONT, face: RED, r: 0.022 });
  paper(t, 2.9, 1.04, 0, 4.84, 0.26, face('#f2c62a', '#d8a818', [['1200', 0.2, 0.3, '#1c1c20', HEAVY], ['ROOMS', 0.52, 0.26, '#c6262c', HEAVY], ['DAILY  WEEKLY', 0.84, 0.24, '#c6262c', SANS]]));
}

/** Hung over the pavement from the corner of the tiled front. */
function alpine(t: Tools): void {
  const S = new Stand(t.F, 0, 0);
  shine(t, 0xffffff, 0.06);
  for (const y of [7.7, 4]) t.y.bar(S, [1.65, y, 0], [-0.7, y, 0], 0.05, 0x2a2a2c);
  tin(t, plate(1.5, 4.5), 0, 5.85, 0.4, 0xc4281f, { edge: 0x7a1712, tube: 0xff8a70, r: 0.018, power: 0.3 });
  neon(t, 'ALPINE', 0, 7.5, 1.3, 0.5, 0.2, 0xfff0dc, { font: BLOCK_FONT, r: 0.016 });
  down(t, 'MOTEL', 0, 6.82, 0.62, 0.46, 0.55, 0.2, 0xfff0dc, { font: SLAB_FONT, r: 0.016 });
  paper(t, 1.34, 0.42, 0, 3.95, 0.21, face('#f5f1e6', '#ada690', [['APARTMENTS', 0.5, 0.62, '#c4281f', SANS]]));
}

/** White letters on the band over the glass door. */
function dragon(t: Tools): void {
  tin(t, plate(9.4, 0.92), 0, 3.36, 0.34, WHITE, { edge: 0xb9b2a0 });
  neon(t, 'DRAGON MOTEL', 0.55, 3.36, 6.8, 0.56, 0.17, 0xff5a40, { font: BLOCK_FONT, face: RED, r: 0.018 });
  // a dragon as long as its first letter is high
  tin(t, drawn('dragon|fascia', 1.5, 0.74, filled(150, 74, 'M 4 46 Q 20 22 44 34 Q 62 44 78 28 Q 92 12 114 20 L 124 8 L 128 22 L 146 28 L 130 36 L 118 34 Q 104 32 98 46 Q 84 68 58 60 Q 34 50 22 62 L 6 70 Z')), -3.75, 3.36, 0.42, GREEN, { tube: 0x7affa0, r: 0.014, inset: 0.03 });
  tin(t, plate(0.96, 0.42), 1.9, 2.42, 0.62, 0x1c1c20);
  neon(t, 'OPEN', 1.9, 2.42, 0.78, 0.26, 0.31, 0xff4a5a, { r: 0.012, inset: 0.012 });
}

function luckyLady(t: Tools): void {
  for (const u of [-1.7, -1.35, -1]) column(t, u, 0.2, 0, u < -1.5 ? 8.6 : 9.4, YELLOW);
  tin(t, plate(4.5, 2.1), 0.5, 7.3, 0.6, WHITE, { edge: 0xd8a818, bulbs: 0.2 });
  neon(t, 'Lucky Lady', 0.5, 7.3, 3.9, 1.35, 0.3, 0xff4a4a, { font: HAND_FONT, face: RED, r: 0.026 });
  tin(t, drawn('lady shoe', 1.9, 2.1, (g, w, h) => { g.translate(0, h); g.scale(1, -1); horseshoe(g, w, h); }), 0.6, 9.6, 0.5, YELLOW, { edge: 0x9a7a14, tube: 0xffe08a, r: 0.022, inset: 0.05 });
  [...'MOTEL'].forEach((c, i) => {
    const y = 5.9 - i * 0.86;
    tin(t, plate(0.8, 0.78), -1.35, y, 0.5, RED, { edge: 0x7a1712 });
    neon(t, c, -1.35, y, 0.56, 0.54, 0.25, 0xfff4e0, { font: SLAB_FONT, r: 0.016 });
  });
  tin(t, plate(2.9, 1.5), 0.75, 5.35, 0.5, RED, { edge: 0x7a1712 });
  neon(t, 'KITCHENETTES', 0.75, 5.72, 2.5, 0.34, 0.25, 0xfff0d0, { r: 0.013, inset: 0.012 });
  neon(t, 'VACANCY', 0.75, 5.05, 2.2, 0.44, 0.25, 0xffd84a, { r: 0.017, inset: 0.014 });
}

function travelersTown(t: Tools): void {
  column(t, -1.4, 0.72, 0, 9.8, 0x7c241c);
  [...'MOTEL'].forEach((c, i) => {
    const y = 9 - i * 1.26;
    tin(t, there([0, 0.78], [0.78, 0], [0, -0.78], [-0.78, 0]), -1.4, y, 0.92, WHITE, { edge: 0x7c241c });
    neon(t, c, -1.4, y, 0.6, 0.62, 0.46, 0xff5a40, { font: SLAB_FONT, face: RED, r: 0.016 });
  });
  tin(t, there([-0.95, -0.72], [3.2, -0.72], [3.5, 0.72], [-0.95, 0.72]), 0, 8.3, 0.6, RED, { edge: 0x7c1a16, tube: 0xff9a80, r: 0.022, power: 0.35 });
  neon(t, 'Travelers', 1.2, 8.3, 3.9, 1.1, 0.3, 0xfff4e0, { font: HAND_FONT, r: 0.024 });
  tin(t, plate(3.5, 1.4), 0.95, 6.4, 0.44, WHITE, { edge: 0x7c241c });
  paper(t, 3.36, 1.26, 0.95, 6.4, 0.23, reader(['DAILY • WEEKLY', 'RENTAL', 'AIR COND. • TV'], 3));
  tin(t, plate(1.3, 0.5), 0, 4.9, 0.4, WHITE);
  paper(t, 1.2, 0.42, 0, 4.9, 0.21, face('#f5f3ec', '#ada690', [['1100', 0.5, 0.8, '#7c241c', HEAVY]]));
}

function gables(t: Tools): void {
  column(t, -1.2, 0.36, 0, 5, YELLOW);
  tin(t, plate(1.5, 6.4), -1.2, 7.9, 0.6, WHITE, { edge: 0xd8a818, bulbs: 0.24 });
  down(t, 'MOTEL', -1.2, 10.3, 0.96, 0.92, 1.2, 0.3, 0xffb03a, { font: SLAB_FONT, face: 0x1c1c20, r: 0.024 });
  tin(t, plate(3.7, 1.8), 1.45, 8.7, 0.5, 0xe0731f, { edge: 0x9a4a10, tube: 0xffc070, r: 0.022, power: 0.35 });
  neon(t, 'THE', 1.45, 9.28, 0.8, 0.3, 0.25, 0xfff4dc, { font: SLAB_FONT, r: 0.012, inset: 0.012 });
  neon(t, 'GABLES', 1.45, 8.52, 3.2, 0.86, 0.25, 0xfff4dc, { font: SLAB_FONT, r: 0.024 });
  tin(t, plate(3.3, 1.7), 1.25, 6.75, 0.42, WHITE, { edge: 0x8a8478 });
  paper(t, 3.16, 1.56, 1.25, 6.75, 0.22, reader(['DAILY  WEEKLY', 'NICE ROOMS', 'TV  PHONE'], 3));
  tin(t, plate(3.3, 0.6), 1.25, 5.5, 0.46, RED);
  neon(t, 'VACANCY', 1.25, 5.5, 2.4, 0.36, 0.23, 0xfff0d0, { r: 0.016, inset: 0.014 });
  paper(t, 0.34, 1.6, -1.2, 3.6, 0.19, face('#f2c62a', '#c89a18', [['1', 0.13, 0.22, '#1c1c20', HEAVY], ['3', 0.37, 0.22, '#1c1c20', HEAVY], ['0', 0.61, 0.22, '#1c1c20', HEAVY], ['1', 0.85, 0.22, '#1c1c20', HEAVY]]));
}

function villaInn(t: Tools): void {
  for (const u of [-1.9, 1.9]) {
    column(t, u, 0.26, 0, 9.6, 0x2f8a55);
    tin(t, there(...star(0.86, 0.36, u * 0.1)), u, 9.9, 0.4, RED, { edge: 0x7a1712, tube: 0xff7a5a, r: 0.02, inset: 0.04 });
  }
  tin(t, plate(4.6, 1.7), 0, 8.1, 0.56, WHITE, { edge: 0x2f8a55, tube: 0x6affa8, r: 0.024, power: 0.35 });
  neon(t, 'Villa Inn', 0, 8.1, 4, 1.25, 0.28, 0xff4a4a, { font: HAND_FONT, face: RED, r: 0.026 });
  [...'MOTEL'].forEach((c, i) => {
    const u = -1.76 + i * 0.88;
    tin(t, plate(0.82, 0.98), u, 6.68, 0.6, i % 2 ? RED : 0x2f8a55, { edge: 0xe8e4d8 });
    neon(t, c, 0, 6.68, 0.58, 0.7, 0.3, 0xfff6e4, { font: SLAB_FONT, r: 0.018, right: u });
  });
  tin(t, plate(3.4, 0.6), 0, 5.72, 0.46, RED);
  neon(t, 'VACANCY', 0, 5.72, 2.5, 0.38, 0.23, 0xfff0d0, { r: 0.016, inset: 0.014 });
  tin(t, there([-1.7, -0.34], [1.3, -0.34], [1.3, -0.62], [2.1, 0], [1.3, 0.62], [1.3, 0.34], [-1.7, 0.34]), 0, 4.8, 0.36, 0x2f8a55, { tube: 0x7affa8, r: 0.016, inset: 0.03 });
  paper(t, 2.7, 0.5, -0.2, 4.8, 0.19, face('#2f8a55', '#1f6a3f', [['MOTEL • Parking in Rear', 0.5, 0.62, '#ffffff', SANS]]));
}

/** At the corner of 11th Street: the old blue tower with a sunflower on it. */
function fergusons(t: Tools): void {
  column(t, 0, 0.44, 0, 4.4, YELLOW);
  tin(t, plate(1.7, 7.6), 0, 7.9, 0.66, 0x2466a8, { edge: 0x174472, tube: 0x7fc4ff, r: 0.024, power: 0.4 });
  tin(t, there([-0.85, 0], [0.85, 0], [0.85, 0.9], [0.1, 2.6], [-0.3, 2.6], [-0.85, 1.2]), 0, 11.7, 0.4, 0x3f9a6a, { edge: 0x2a6a48, tube: 0x7affb0, r: 0.02 });
  tin(t, there(...Array.from({ length: 32 }, (_, i): P2 => { const [a, r] = [(i / 32) * Math.PI * 2, i % 2 ? 0.7 : 1.02]; return [Math.cos(a) * r, Math.sin(a) * r]; })), 0, 10.75, 0.86, YELLOW, { edge: 0xb8860e, tube: 0xffd84a, r: 0.016 });
  tin(t, there(...round(0.46, 18)), 0, 10.75, 0.98, 0x5a3416, { edge: 0x3a200c });
  down(t, 'MOTEL', 0, 9.2, 1.1, 0.96, 1.18, 0.33, 0xfff4e0, { font: SLAB_FONT, r: 0.026 });
  tin(t, plate(6.2, 1.5), 0.9, 4.95, 0.8, 0x2466a8, { edge: 0x174472, bulbs: 0.24 });
  neon(t, 'FERGUSONS', 0.9, 5.22, 5.5, 0.72, 0.4, 0xfff4e0, { font: BLOCK_FONT, r: 0.022 });
  neon(t, 'DOWNTOWN', 0.9, 4.54, 3.4, 0.36, 0.4, 0xffd86a, { font: NARROW_FONT, r: 0.014, inset: 0.012, spread: 0.1 });
  tin(t, plate(2.7, 0.92), 2, 3.68, 0.44, DARK);
  neon(t, 'VACANCY', 2, 3.88, 1.9, 0.32, 0.22, 0xff6a4a, { r: 0.015, inset: 0.012 });
  neon(t, 'KITCHENS', 2, 3.48, 1.7, 0.24, 0.22, 0x8affc0, { r: 0.012, inset: 0.012 });
}

/** A low slab by the walk, the same five yellow discs on it as on the wall. */
function goldSpikeOasis(t: Tools): void {
  for (const u of [-1.1, 1.1]) column(t, u, 0.16, 0, 1.6, 0x8c8d8c, 0.16);
  tin(t, plate(2.9, 1.15), 0, 1.7, 0.24, 0xe6e2d8);
  paper(t, 2.7, 0.98, 0, 1.7, 0.13, face('#e6e2d8', '#b3a584', [['OASIS', 0.4, 0.56, '#e0962a', HEAVY], ['AT GOLD SPIKE', 0.82, 0.22, '#2f9a90', SANS]]));
}

/** The signs by their motels' names in the plan, and the light each throws on the road. */
export const RAISE_TOWN: Readonly<Record<string, readonly [(t: Tools) => void, number]>> = {
  downtowner: [downtowner, 0xffc8b0], 'city-center': [cityCenter, 0xffa080], lucky: [lucky, 0xc8ffb0], alicia: [alicia, 0xffd870], alpine: [alpine, 0xff9a80],
  dragon: [dragon, 0xffb8a0], 'lucky-lady': [luckyLady, 0xffc080], 'travelers-fremont': [travelersTown, 0xff9a80], gables: [gables, 0xffc070], 'villa-inn': [villaInn, 0xd0ffc0],
  fergusons: [fergusons, 0xb0d8ff], 'gold-spike-oasis': [goldSpikeOasis, 0xffd890],
};
