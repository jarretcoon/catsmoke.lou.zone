// What Resorts World's outside screens play, all drawn here with shapes: by day the house's own advertisements, by night pictures without words that
// fill the whole screen (a reef, a red glow), as the real ones do every evening. ledBoards.ts moves them.
import { ART, type } from './ledArt.ts';
import type { Ctx, LedPage } from './ledBoards.ts';

const HEAVY = "900 #px 'Arial Black', 'Segoe UI', sans-serif";
const PLAIN = "600 #px 'Segoe UI', Arial, sans-serif";

const random = (seed: number): (() => number) => {
  let r = seed;
  return () => (r = (r * 16807) % 2147483647) / 2147483647;
};
const bump = (x: number, at: number, wide: number): number => Math.exp(-(((x - at) / wide) ** 2));

const CORAL = {
  blue: ['#1c3cff', '#4a7bff', '#7a5cff', '#20b8e8', '#bfe6ff', '#35e0c8', '#9a4cf0', '#ff8a4a'],
  violet: ['#6a2cff', '#b04cff', '#ff4cc0', '#4a5cff', '#ffc0f0', '#38c8ff', '#ff6a8a', '#ffd070'],
} as const;

/** A reef under deep water. `peak`: where along the picture it climbs to the top (0 to 1); it also climbs at both ends. */
export function* reef(g: Ctx, w: number, h: number, peak: number, tint: keyof typeof CORAL): Generator<void, void, void> {
  const rnd = random(tint === 'blue' ? 77 : 1234);
  const sea = g.createLinearGradient(0, 0, 0, h);
  for (const [i, c] of (tint === 'blue' ? ['#0b2f9c', '#061850', '#030a2a'] : ['#33108a', '#1c0850', '#0c0428']).entries()) sea.addColorStop(i / 2, c);
  g.fillStyle = sea;
  g.fillRect(0, 0, w, h);
  // shafts of light from above
  for (let i = 0; i < 14; i++) {
    const x = w * rnd();
    const wide = h * (0.02 + 0.05 * rnd());
    const shaft = g.createLinearGradient(0, 0, 0, h * 0.7);
    shaft.addColorStop(0, tint === 'blue' ? 'rgba(80,170,255,0.4)' : 'rgba(200,120,255,0.36)');
    shaft.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shaft;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + wide, 0);
    g.lineTo(x + wide * 2.2 - h * 0.2, h * 0.7);
    g.lineTo(x - h * 0.2, h * 0.7);
    g.fill();
  }
  // the coral: round heads one over the other from the back (top) to the front, each dark below and built of paler knobs above
  // (an upright screen is mostly water: the reef keeps to its foot and one side)
  const slope = Math.min(0.17, (0.36 * h) / w);
  const high = (x: number): number => 0.24 + 0.08 * Math.sin(x * 31) + 0.05 * Math.sin(x * 83 + 2) + (w > h ? 0.78 : 0.4) * bump(x, peak, slope) + 0.6 * (bump(x, 0, slope) + (w > h ? bump(x, 1, slope) : 0));
  const colors = CORAL[tint];
  const size = Math.max(5, h * 0.042);
  const rows = 22;
  const across = Math.ceil(w / (size * 1.15));
  const disc = (x: number, y: number, r: number): void => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  for (let row = rows; row >= 0; row--) {
    if (row % 3 === 0) yield;
    for (let i = 0; i <= across; i++) {
      const x = (i + rnd()) / across;
      const y = row / rows + 0.03 * rnd();
      if (y > Math.min(1.05, high(x))) continue;
      const r = size * (0.55 + 0.75 * rnd());
      const [cx, cy] = [x * w, h * (1 - y)];
      // neighbours share a colour, so that it stands in banks
      const bank = Math.floor(5 * (Math.sin(x * 47 + y * 6) + Math.sin(x * 113 - y * 11) + 2.2));
      const color = colors[(bank + (rnd() < 0.2 ? 3 : 0)) % colors.length];
      g.globalAlpha = 0.85;
      g.fillStyle = tint === 'blue' ? '#040b34' : '#14062e';
      disc(cx, cy + r * 0.25, r);
      g.fillStyle = color;
      g.globalAlpha = 0.38;
      disc(cx, cy, r * 0.8);
      const branches = rnd() < 0.3;
      const knobs = branches ? 7 : 11;
      const lit = 0.45 + 0.55 * rnd();
      for (let k = 0; k < knobs; k++) {
        const a = -Math.PI * (branches ? 0.15 + (0.7 * k) / (knobs - 1) : 1.15 * rnd() - 0.08);
        const far = branches ? r * (0.9 + 0.5 * rnd()) : r * 0.9 * Math.sqrt(rnd());
        const [kx, ky] = [cx + Math.cos(a) * far, cy + Math.sin(a) * far];
        g.globalAlpha = lit * (0.45 + 0.5 * rnd());
        if (branches) {
          g.strokeStyle = color;
          g.lineWidth = r * 0.16;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx, cy);
          g.lineTo(kx, ky);
          g.stroke();
        }
        g.fillStyle = k % 4 === 3 ? '#e4f4ff' : color;
        disc(kx, ky, r * (k % 4 === 3 ? 0.1 : 0.19));
      }
    }
  }
  g.globalAlpha = 1;
  // lamps in it, and a haze of small fish over it
  for (const [x, y, r] of [[peak - 0.2, 0.8, 0.2], [peak + 0.17, 0.84, 0.16], [0.05, 0.55, 0.13], [0.95, 0.66, 0.13]] as const) {
    const orb = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * h);
    orb.addColorStop(0, 'rgba(245,252,255,1)');
    orb.addColorStop(0.22, 'rgba(225,246,255,0.92)');
    orb.addColorStop(0.42, tint === 'blue' ? 'rgba(70,170,255,0.5)' : 'rgba(255,130,230,0.5)');
    orb.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = orb;
    g.fillRect(x * w - r * h, (y - r) * h, 2 * r * h, 2 * r * h);
  }
  g.fillStyle = tint === 'blue' ? '#8fd4ff' : '#ffb8f4';
  for (let i = 0; i < 170; i++) {
    g.globalAlpha = 0.25 + 0.6 * rnd();
    g.fillRect(w * rnd(), h * (0.05 + 0.6 * rnd()), h * 0.014, h * 0.006);
  }
  g.globalAlpha = 1;
}

/** The house's red: a glow with blades of light crossing it, brightest low on the corner. */
export function glow(g: Ctx, w: number, h: number, peak: number): void {
  const f = g.createLinearGradient(0, 0, 0, h);
  for (const [i, c] of ['#7a0410', '#c80a1c', '#8a0614'].entries()) f.addColorStop(i / 2, c);
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  const blade = (x0: number, y0: number, x1: number, y1: number, wide: number, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x0 * w, y0 * h);
    g.lineTo(x1 * w, y1 * h);
    g.lineTo(x1 * w, (y1 + wide) * h);
    g.fill();
  };
  for (let i = 0; i < 7; i++) {
    blade(0, 0.1 + i * 0.16, peak, 0.62 + i * 0.05, 0.05 + 0.02 * (i % 3), `rgba(255,${40 + i * 14},${50 + i * 8},0.34)`);
    blade(1, 0.05 + i * 0.15, peak, 0.6 + i * 0.05, 0.05 + 0.02 * (i % 2), `rgba(255,${60 + i * 12},${60 + i * 8},0.3)`);
  }
  const hot = g.createRadialGradient(peak * w, h * 0.8, 0, peak * w, h * 0.8, h * 0.8);
  hot.addColorStop(0, 'rgba(255,236,200,0.9)');
  hot.addColorStop(0.25, 'rgba(255,150,80,0.55)');
  hot.addColorStop(1, 'rgba(255,40,40,0)');
  g.fillStyle = hot;
  g.fillRect(0, 0, w, h);
}

/** A bowl of noodles with chopsticks and steam, `s` high round (0, 0). */
function bowl(g: Ctx, s: number): void {
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.lineWidth = s * 0.02;
  g.lineCap = 'round';
  for (const x of [-0.14, 0, 0.14]) {
    g.beginPath();
    g.moveTo(x * s, -0.2 * s);
    g.bezierCurveTo((x + 0.08) * s, -0.3 * s, (x - 0.08) * s, -0.36 * s, (x + 0.02) * s, -0.48 * s);
    g.stroke();
  }
  g.fillStyle = '#ffe08a';
  g.beginPath();
  g.ellipse(0, 0, 0.36 * s, 0.11 * s, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#d89a2c';
  g.lineWidth = s * 0.014;
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.ellipse((i - 3) * 0.075 * s, 0.005 * s, 0.09 * s, 0.05 * s, 0, 0, Math.PI * 2);
    g.stroke();
  }
  for (const [x, c] of [[-0.18, '#4aa84a'], [0.02, '#d8402c'], [0.2, '#ffffff']] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x * s, -0.03 * s, 0.06 * s, 0.034 * s, 0.3, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#8a1220';
  g.beginPath();
  g.moveTo(-0.38 * s, 0);
  g.bezierCurveTo(-0.34 * s, 0.34 * s, -0.12 * s, 0.4 * s, 0, 0.4 * s);
  g.bezierCurveTo(0.12 * s, 0.4 * s, 0.34 * s, 0.34 * s, 0.38 * s, 0);
  g.bezierCurveTo(0.2 * s, 0.16 * s, -0.2 * s, 0.16 * s, -0.38 * s, 0);
  g.fill();
  g.strokeStyle = '#3a1a10';
  g.lineWidth = s * 0.024;
  for (const d of [0, 0.06]) {
    g.beginPath();
    g.moveTo((0.06 + d) * s, -0.02 * s);
    g.lineTo((0.46 + d) * s, -0.4 * s);
    g.stroke();
  }
}

/** The two red wings of the hotel with their windows. */
function wings(g: Ctx, s: number): void {
  for (const [x0, x1, top0, top1, c] of [[-0.42, -0.03, -0.34, -0.28, '#c81420'], [0.03, 0.44, -0.3, -0.5, '#a00c18']] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x0 * s, 0.46 * s);
    g.lineTo(x0 * s, top0 * s);
    g.quadraticCurveTo(((x0 + x1) / 2) * s, ((top0 + top1) / 2 + 0.05) * s, x1 * s, top1 * s);
    g.lineTo(x1 * s, 0.46 * s);
    g.fill();
    g.fillStyle = '#ffd890';
    for (let r = 0; r < 13; r++) for (let k = 0; k < 7; k++) if ((r * 5 + k * 3) % 4) g.fillRect((x0 + 0.03 + k * 0.052) * s, (-0.22 + r * 0.05) * s, 0.03 * s, 0.02 * s);
  }
}

interface Ad {
  bg: readonly [string, string];
  draw: (g: Ctx, s: number) => void;
  over: string;
  head: string;
  /** Beside the corner. */
  short: string;
  color: string;
}
const ADS: readonly Ad[] = [
  { bg: ['#18a8d8', '#0b6cb4'], draw: (g, s) => ART.pool(g, s, '#0a4a5a'), over: 'POOLS, CABANAS AND DJS', head: 'AYU DAYCLUB', short: 'AYU', color: '#ffffff' },
  { bg: ['#f08a1c', '#d8481a'], draw: bowl, over: 'STREET EATS, ALL UNDER ONE ROOF', head: 'FAMOUS FOODS', short: 'EAT', color: '#fff4d8' },
  { bg: ['#2f3ed8', '#4a62e8'], draw: wings, over: 'HILTON, CONRAD AND CROCKFORDS', head: 'STAY RED HOT', short: 'STAY', color: '#ffffff' },
];

const sheet = (g: Ctx, w: number, h: number, bg: readonly [string, string]): void => {
  const f = g.createLinearGradient(0, 0, w * 0.3, h);
  f.addColorStop(0, bg[0]);
  f.addColorStop(1, bg[1]);
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  // a few large soft shapes, so that it is a picture and not a plain ground
  g.fillStyle = 'rgba(255,255,255,0.09)';
  for (const [x, y, r] of [[0.3, 1.2, 0.9], [0.62, -0.4, 0.8], [0.95, 1.1, 0.7]] as const) {
    g.beginPath();
    g.arc(x * w, y * h, r * h, 0, Math.PI * 2);
    g.fill();
  }
};

/** The nightclub's wrap: a drawing on the west end as high as the screen, a line over the windows, large words under them, one word round the corner.
 * `turn`: where the corner is along it; `from`: where the windows begin. */
export function clubPages(turn: number, from: number): LedPage[] {
  const change = ['push', 'wipe', 'blinds'] as const;
  return [
    ...ADS.map((ad, i): LedPage => ({
      when: 'day',
      move: 'drift',
      change: change[i],
      paint: (g, w, h) => {
        sheet(g, w, h, ad.bg);
        g.save();
        g.translate(w * from * 0.5, h * 0.52);
        ad.draw(g, Math.min(h * 0.98, w * from * 1.02));
        g.restore();
        const mid = w * (from + (turn - from) * 0.5);
        type(g, ad.over, mid, h * 0.165, w * (turn - from) * 0.9, h * 0.13, PLAIN, ad.color);
        type(g, ad.head, mid, h * 0.76, w * (turn - from) * 0.93, h * 0.34, HEAVY, ad.color);
        type(g, ad.short, w * (turn + (1 - turn) * 0.5), h * 0.76, w * (1 - turn) * 0.8, h * 0.36, HEAVY, ad.color);
      },
    })),
    { when: 'night', move: 'reef', change: 'fade', paint: (g, w, h) => reef(g, w, h, turn, 'blue') },
    { when: 'night', move: 'rays', change: 'fade', paint: (g, w, h) => glow(g, w, h, turn) },
    { when: 'night', move: 'reef', change: 'fade', paint: (g, w, h) => reef(g, w, h, turn, 'violet') },
  ];
}

/** The rooms' windows show between the lamps of the giant screen: a grid of dark dots over every picture. */
const grid = (g: Ctx, w: number, h: number): void => {
  g.fillStyle = 'rgba(6,6,20,0.5)';
  const step = w / 38;
  for (let y = step * 0.4; y < h; y += step) for (let x = step * 0.35; x < w; x += step) g.fillRect(x, y, step * 0.34, step * 0.4);
};

function* gridded(g: Ctx, w: number, h: number, peak: number, tint: keyof typeof CORAL): Generator<void, void, void> {
  yield* reef(g, w, h, peak, tint);
  grid(g, w, h);
}

/** The giant screen on the hotel: the same pictures as the club's, laid out for a nearly square screen. */
export function towerPages(): LedPage[] {
  return [
    ...ADS.map((ad, i): LedPage => ({
      when: 'day',
      move: 'drift',
      change: (['push', 'wipe', 'blinds'] as const)[i],
      paint: (g, w, h) => {
        sheet(g, w, h, ad.bg);
        g.save();
        g.translate(w * 0.24, h * 0.62);
        ad.draw(g, h * 0.62);
        g.restore();
        const words = ad.head.split(' ');
        words.forEach((t, k) => type(g, t, w * 0.66, h * (0.5 + (k - (words.length - 1) / 2) * 0.17), w * 0.42, h * 0.15, HEAVY, ad.color));
        type(g, 'RESORTS WORLD LAS VEGAS', w * 0.66, h * 0.86, w * 0.42, h * 0.06, PLAIN, ad.color);
        grid(g, w, h);
      },
    })),
    { when: 'night', move: 'reef', change: 'fade', paint: (g, w, h) => gridded(g, w, h, 0.62, 'blue') },
    { when: 'night', move: 'rays', change: 'fade', paint: (g, w, h) => {
        glow(g, w, h, 0.5);
        grid(g, w, h);
      } },
    { when: 'night', move: 'reef', change: 'fade', paint: (g, w, h) => gridded(g, w, h, 0.3, 'violet') },
  ];
}

/** The upright screen on the end of the east wing: the name read from the side by day, the same night pictures. */
export function endPages(script: string): LedPage[] {
  const upright = (text: string, font: string, bg: readonly [string, string]): LedPage['paint'] => (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h);
    f.addColorStop(0, bg[0]);
    f.addColorStop(1, bg[1]);
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI / 2);
    type(g, text, 0, 0, h * 0.86, w * 0.62, font, '#ffffff');
    g.restore();
  };
  return [
    { when: 'day', move: 'drift', change: 'rise', paint: upright('AYU DAYCLUB', HEAVY, ADS[0].bg) },
    { when: 'day', move: 'drift', change: 'wipe', paint: upright('Resorts World', script, ['#c81420', '#7a0a18']) },
    { when: 'night', move: 'reef', change: 'fade', paint: (g, w, h) => reef(g, w, h, 0.5, 'blue') },
    { when: 'night', move: 'rays', change: 'fade', paint: (g, w, h) => glow(g, w, h, 0.5) },
    { when: 'night', move: 'reef', change: 'fade', paint: (g, w, h) => reef(g, w, h, 0.5, 'violet') },
  ];
}
