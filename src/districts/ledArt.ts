// Our own pictures for the LED signs (ledBoards.ts): a ground, a drawing, and the words. Everything is drawn here with shapes; no photo and nobody's
// advertising artwork. Shows and rooms named on the pages are ones that were open in December 2026.
import type { Ctx, LedPage } from './ledBoards.ts';

/** Draws in a box `s` high around (0, 0), y down. */
type Drawing = (g: Ctx, s: number, c: string) => void;

const disc = (g: Ctx, x: number, y: number, r: number): void => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
const poly = (g: Ctx, s: number, pts: ReadonlyArray<readonly [number, number]>): void => {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x * s, y * s);
  g.closePath();
  g.fill();
};
const line = (g: Ctx, s: number, wide: number, pts: ReadonlyArray<readonly [number, number]>): void => {
  g.lineWidth = wide * s;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x * s, y * s);
  g.stroke();
};
/** A figure from joints: a head and limbs. */
const figure = (g: Ctx, s: number, x: number, k: number, limbs: ReadonlyArray<ReadonlyArray<readonly [number, number]>>): void => {
  g.save();
  g.translate(x * s, 0);
  disc(g, 0, -0.34 * s * k, 0.055 * s * k);
  for (const l of limbs) line(g, s * k, 0.062, l);
  g.restore();
};

export const ART = {
  none: () => {},
  /** A singer at a microphone, arm up, in a cone of light. */
  singer: (g, s, c) => {
    g.fillStyle = 'rgba(255,255,255,0.13)';
    poly(g, s, [[-0.06, -0.6], [0.06, -0.6], [0.34, 0.5], [-0.34, 0.5]]);
    g.fillStyle = g.strokeStyle = c;
    figure(g, s, 0, 1.15, [[[0, -0.24], [0, 0.06]], [[0, -0.22], [0.15, -0.32], [0.22, -0.48]], [[0, -0.22], [-0.1, -0.12], [-0.03, -0.25]], [[0, 0.06], [-0.09, 0.24], [-0.11, 0.42]], [[0, 0.06], [0.1, 0.24], [0.15, 0.42]]]);
    line(g, s, 0.012, [[-0.07, -0.33], [-0.1, 0.48], [-0.17, 0.5], [-0.03, 0.5]]);
  },
  /** Three dancers in a line. */
  dancers: (g, s, c) => {
    g.fillStyle = g.strokeStyle = c;
    for (const x of [-0.38, 0, 0.38]) {
      const f = x > 0 ? -1 : 1;
      figure(g, s, x, 0.95, [[[0, -0.24], [0.01 * f, 0.04]], [[0, -0.2], [0.17 * f, -0.3], [0.2 * f, -0.46]], [[0, -0.2], [-0.16 * f, -0.13], [-0.27 * f, -0.24]], [[0, 0.04], [0.17 * f, 0.1], [0.2 * f, 0.32]], [[0, 0.04], [-0.06 * f, 0.22], [-0.03 * f, 0.42]]]);
    }
  },
  /** An acrobat hanging in a hoop. */
  acrobat: (g, s, c) => {
    g.strokeStyle = c;
    g.lineWidth = s * 0.022;
    g.beginPath();
    g.arc(0, 0, s * 0.34, 0, Math.PI * 2);
    g.stroke();
    line(g, s, 0.014, [[0, -0.34], [0, -0.62]]);
    g.fillStyle = c;
    disc(g, -0.2 * s, 0.02 * s, 0.052 * s);
    for (const l of [[[-0.15, 0.03], [0.05, 0.13], [0.2, 0.02]], [[-0.13, 0.02], [-0.18, -0.16], [-0.08, -0.32]], [[0.2, 0.02], [0.33, -0.12], [0.46, -0.22]], [[0.2, 0.02], [0.36, 0.06], [0.5, 0.02]]] as const) line(g, s, 0.055, l);
  },
  /** Stage curtains drawn to the sides. */
  curtain: (g, s, c) => {
    g.fillStyle = c;
    for (const f of [-1, 1]) {
      g.beginPath();
      g.moveTo(f * s * 1.1, -s * 0.62);
      g.lineTo(f * s * 0.12, -s * 0.62);
      g.quadraticCurveTo(f * s * 0.34, s * 0.02, f * s * 0.72, s * 0.12);
      g.quadraticCurveTo(f * s * 0.6, s * 0.4, f * s * 0.66, s * 0.62);
      g.lineTo(f * s * 1.1, s * 0.62);
      g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (const f of [-1, 1]) for (let i = 0; i < 4; i++) poly(g, s, [[f * (0.3 + i * 0.2), -0.62], [f * (0.35 + i * 0.2), -0.62], [f * (0.74 + i * 0.09), 0.12], [f * (0.7 + i * 0.09), 0.12]]);
  },
  /** Fountain jets. */
  fountain: (g, s, c) => {
    g.strokeStyle = c;
    for (let i = -6; i <= 6; i++) {
      const h = 0.95 * Math.exp(-i * i * 0.045) * (i % 2 ? 0.72 : 1);
      line(g, s, 0.026, [[i * 0.1, 0.42], [i * 0.103, 0.42 - h * 0.6], [i * 0.106, 0.42 - h]]);
      g.fillStyle = c;
      disc(g, i * 0.106 * s, (0.42 - h) * s, 0.035 * s);
    }
    line(g, s, 0.02, [[-0.75, 0.45], [0.75, 0.45]]);
  },
  /** A jousting knight's shield and crossed lances. */
  knight: (g, s, c) => {
    g.strokeStyle = '#d9dee6';
    line(g, s, 0.035, [[-0.5, 0.45], [0.42, -0.55]]);
    line(g, s, 0.035, [[0.5, 0.45], [-0.42, -0.55]]);
    g.fillStyle = '#d8232f';
    poly(g, s, [[0.42, -0.55], [0.18, -0.52], [0.31, -0.42]]);
    poly(g, s, [[-0.42, -0.55], [-0.18, -0.52], [-0.31, -0.42]]);
    g.beginPath();
    g.moveTo(-0.27 * s, -0.28 * s);
    g.lineTo(0.27 * s, -0.28 * s);
    g.quadraticCurveTo(0.27 * s, 0.22 * s, 0, 0.42 * s);
    g.quadraticCurveTo(-0.27 * s, 0.22 * s, -0.27 * s, -0.28 * s);
    g.fillStyle = c;
    g.fill();
    g.fillStyle = '#8e1420';
    poly(g, s, [[-0.035, -0.22], [0.035, -0.22], [0.035, 0.3], [0, 0.34], [-0.035, 0.3]]);
    poly(g, s, [[-0.2, -0.06], [0.2, -0.06], [0.2, 0.01], [-0.2, 0.01]]);
  },
  /** A coaster's loop with a train on it. */
  coaster: (g, s, c) => {
    g.strokeStyle = c;
    for (const r of [0.34, 0.28]) {
      g.lineWidth = s * 0.02;
      g.beginPath();
      g.moveTo(-0.9 * s, (0.16 + r) * s);
      g.lineTo(0, r * s);
      g.arc(0, 0, r * s, Math.PI / 2, -Math.PI * 1.5, true);
      g.lineTo(0.9 * s, (r - 0.24) * s);
      g.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      line(g, s, 0.012, [[Math.cos(a) * 0.28, Math.sin(a) * 0.28], [Math.cos(a) * 0.34, Math.sin(a) * 0.34]]);
    }
    g.fillStyle = '#ffd23c';
    for (let i = 0; i < 5; i++) {
      g.save();
      g.rotate(-2.3 + i * 0.36);
      g.fillRect(0.36 * s, -0.05 * s, 0.08 * s, 0.1 * s);
      g.restore();
    }
  },
  /** Two cocktail glasses. */
  cocktail: (g, s, c) => {
    for (const [x, tilt, drink] of [[-0.2, -0.16, '#ff5c9a'], [0.2, 0.16, '#ffb02e']] as const) {
      g.save();
      g.translate(x * s, 0);
      g.rotate(tilt);
      g.fillStyle = drink;
      poly(g, s, [[-0.2, -0.24], [0.2, -0.24], [0, 0.02]]);
      g.strokeStyle = c;
      line(g, s, 0.022, [[-0.25, -0.31], [0, 0.03], [0.25, -0.31], [-0.25, -0.31]]);
      line(g, s, 0.022, [[0, 0.03], [0, 0.38]]);
      line(g, s, 0.03, [[-0.13, 0.4], [0.13, 0.4]]);
      g.fillStyle = '#7fd04a';
      disc(g, 0.2 * s, -0.32 * s, 0.06 * s);
      g.restore();
    }
  },
  /** Palms and a sun over a pool. */
  pool: (g, s, c) => {
    g.fillStyle = '#ffcf4a';
    disc(g, 0, -0.06 * s, 0.27 * s);
    g.fillStyle = 'rgba(20,150,200,0.95)';
    g.fillRect(-1.2 * s, 0.14 * s, 2.4 * s, 0.4 * s);
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 4; i++) line(g, s, 0.012, [[-0.5 + i * 0.12, 0.22 + i * 0.07], [0.3 - i * 0.05, 0.22 + i * 0.07]]);
    g.strokeStyle = c;
    for (const x of [-0.5, 0.52]) {
      line(g, s, 0.045, [[x, 0.42], [x * 0.94, 0.05], [x * 0.82, -0.28]]);
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        line(g, s, 0.03, [[x * 0.82, -0.28], [x * 0.82 + Math.cos(a) * 0.16, -0.3 + Math.sin(a) * 0.13], [x * 0.82 + Math.cos(a) * 0.28, -0.22 + Math.sin(a) * 0.08]]);
      }
    }
  },
  /** A mirror ball with beams. */
  ball: (g, s, c) => {
    g.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      poly(g, s, [[0, 0], [Math.cos(a) * 1.3, Math.sin(a) * 1.3], [Math.cos(a + 0.2) * 1.3, Math.sin(a + 0.2) * 1.3]]);
    }
    for (let j = -4; j <= 4; j++) {
      const y = (j / 4.5) * 0.3;
      const r = Math.sqrt(0.09 - y * y);
      for (let i = -4; i <= 4; i++) {
        const x = r * Math.sin((i / 4.5) * 1.5);
        g.fillStyle = (i * 3 + j * 5) % 4 === 0 ? '#ffffff' : (i + j) % 2 ? c : 'rgba(255,255,255,0.45)';
        g.fillRect((x - 0.026) * s, (y - 0.028) * s, 0.052 * s, 0.054 * s);
      }
    }
    g.strokeStyle = c;
    line(g, s, 0.012, [[0, -0.31], [0, -0.62]]);
  },
  /** Cards and chips. */
  cards: (g, s) => {
    for (const [i, suit, red] of [[-1, 'A\u2660', 0], [0, 'K\u2665', 1], [1, 'Q\u2663', 0]] as const) {
      g.save();
      g.translate(i * 0.2 * s, Math.abs(i) * 0.05 * s);
      g.rotate(i * 0.24);
      g.fillStyle = '#e9e6de';
      g.fillRect(-0.15 * s, -0.24 * s, 0.3 * s, 0.44 * s);
      g.fillStyle = red ? '#c4141f' : '#15171c';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `bold ${Math.round(0.17 * s)}px Georgia, serif`;
      g.fillText(suit, 0, -0.03 * s);
      g.restore();
    }
    for (const [x, c] of [[-0.4, '#c81e2a'], [0, '#1f7a43'], [0.4, '#2445b8']] as const) {
      g.fillStyle = c;
      disc(g, x * s, 0.36 * s, 0.11 * s);
      g.strokeStyle = '#f1eee6';
      g.lineWidth = 0.02 * s;
      g.setLineDash([0.045 * s, 0.045 * s]);
      g.beginPath();
      g.arc(x * s, 0.36 * s, 0.09 * s, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
    }
  },
  /** A plate with knife and fork. */
  plate: (g, s, c) => {
    g.fillStyle = '#e9e4d8';
    disc(g, 0, 0, 0.3 * s);
    g.fillStyle = '#c9c2b2';
    disc(g, 0, 0, 0.21 * s);
    g.fillStyle = '#7a3320';
    g.beginPath();
    g.ellipse(0, 0, 0.15 * s, 0.1 * s, 0.4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = c;
    line(g, s, 0.034, [[0.43, -0.3], [0.43, 0.32]]);
    line(g, s, 0.03, [[-0.43, -0.08], [-0.43, 0.32]]);
    for (const x of [-0.49, -0.43, -0.37]) line(g, s, 0.018, [[x, -0.3], [x, -0.14], [-0.43, -0.07]]);
  },
  /** A dress on a form, and a bag. */
  fashion: (g, s, c) => {
    g.fillStyle = c;
    poly(g, s, [[-0.09, -0.4], [0.09, -0.4], [0.055, -0.12], [0.25, 0.42], [-0.25, 0.42], [-0.055, -0.12]]);
    disc(g, 0, -0.49 * s, 0.04 * s);
    g.fillStyle = '#ffd23c';
    g.fillRect(0.34 * s, 0.12 * s, 0.24 * s, 0.26 * s);
    g.strokeStyle = '#ffd23c';
    g.lineWidth = 0.024 * s;
    g.beginPath();
    g.arc(0.46 * s, 0.12 * s, 0.08 * s, Math.PI, 0);
    g.stroke();
    poly(g, s, [[-0.62, 0.4], [-0.58, 0.02], [-0.5, 0.26], [-0.34, 0.33], [-0.34, 0.4], [-0.5, 0.36], [-0.58, 0.22], [-0.6, 0.4]]);
  },
  /** A hockey player's crossed sticks and a puck. */
  hockey: (g, s, c) => {
    g.strokeStyle = c;
    line(g, s, 0.05, [[-0.42, -0.5], [0.3, 0.32], [0.54, 0.32]]);
    line(g, s, 0.05, [[0.42, -0.5], [-0.3, 0.32], [-0.54, 0.32]]);
    g.fillStyle = '#101114';
    g.beginPath();
    g.ellipse(0, 0.42 * s, 0.13 * s, 0.05 * s, 0, 0, Math.PI * 2);
    g.fill();
  },
  /** An electric guitar. */
  guitar: (g, s, c) => {
    g.save();
    g.rotate(0.7);
    g.fillStyle = c;
    disc(g, 0, 0.27 * s, 0.17 * s);
    disc(g, 0, 0.06 * s, 0.125 * s);
    g.fillRect(-0.028 * s, -0.55 * s, 0.056 * s, 0.6 * s);
    g.fillRect(-0.055 * s, -0.66 * s, 0.11 * s, 0.13 * s);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    disc(g, 0, 0.16 * s, 0.055 * s);
    g.fillRect(-0.08 * s, 0.29 * s, 0.16 * s, 0.026 * s);
    g.restore();
  },
  /** A lotus of light. */
  bloom: (g, s, c) => {
    for (let k = 2; k >= 0; k--) {
      g.fillStyle = k === 1 ? 'rgba(255,255,255,0.45)' : c;
      const n = 7 + k * 3;
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate((i / n) * Math.PI * 2 + k * 0.2);
        g.beginPath();
        g.ellipse(0, -(0.14 + k * 0.12) * s, 0.055 * s, (0.1 + k * 0.03) * s, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }
  },
  /** The Eiffel Tower. */
  eiffel: (g, s, c) => {
    g.fillStyle = c;
    poly(g, s, [[-0.02, -0.55], [0.02, -0.55], [0.05, -0.1], [0.11, 0.16], [0.24, 0.5], [0.13, 0.5], [0, 0.24], [-0.13, 0.5], [-0.24, 0.5], [-0.11, 0.16], [-0.05, -0.1]]);
    g.fillRect(-0.09 * s, -0.12 * s, 0.18 * s, 0.03 * s);
    g.fillRect(-0.15 * s, 0.13 * s, 0.3 * s, 0.04 * s);
  },
  /** A crown. */
  crown: (g, s, c) => {
    g.fillStyle = c;
    poly(g, s, [[-0.4, 0.26], [-0.46, -0.22], [-0.22, 0.02], [0, -0.34], [0.22, 0.02], [0.46, -0.22], [0.4, 0.26]]);
    g.fillRect(-0.4 * s, 0.3 * s, 0.8 * s, 0.07 * s);
    for (const [x, y] of [[-0.46, -0.26], [0, -0.38], [0.46, -0.26]] as const) disc(g, x * s, y * s, 0.045 * s);
  },
} satisfies Record<string, Drawing>;

export interface Show {
  /** Ground, top to bottom. */
  bg: readonly string[];
  art?: keyof typeof ART;
  /** The drawing's colour. */
  ink?: string;
  /** The name, a line to each entry. */
  head: readonly string[];
  color?: string;
  font?: string;
  /** Small lines above and below the name. */
  over?: string;
  sub?: string;
  subColor?: string;
  move?: LedPage['move'];
  change?: LedPage['change'];
}

const SANS = "800 #px 'Arial Black', 'Segoe UI', Arial, sans-serif";
export const SERIF = '700 #px Georgia, serif';

/** One line, no larger than `px`, made to fit `max`. Gives the size it came out at. */
export function type(g: Ctx, text: string, x: number, y: number, max: number, px: number, font: string, color: string): number {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = font.replace('#', String(Math.round(px)));
  const wide = g.measureText(text).width;
  const size = wide > max ? Math.max(5, Math.floor((px * max) / wide)) : Math.round(px);
  if (size !== Math.round(px)) g.font = font.replace('#', String(size));
  g.fillStyle = color;
  g.fillText(text, x, y);
  return size;
}

/** A page: ground, drawing, words. It lays itself out for the sign's shape (upright, square or a ribbon). */
export function show(s: Show): LedPage {
  return {
    move: s.move,
    change: s.change,
    paint: (g, w, h) => {
      const fill = g.createLinearGradient(0, 0, w * 0.25, h);
      s.bg.forEach((c, i) => fill.addColorStop(s.bg.length > 1 ? i / (s.bg.length - 1) : 0, c));
      g.fillStyle = fill;
      g.fillRect(0, 0, w, h);
      const ribbon = w > h * 2.6;
      const tall = h > w * 0.62;
      const lines = s.head.length;
      const color = s.color ?? '#ffffff';
      const font = s.font ?? SANS;
      const bare = !s.art || s.art === 'none';
      if (!bare) {
        const size = tall ? Math.min(w * 0.86, h * 0.5) : h * (ribbon ? 0.86 : 0.8);
        g.save();
        g.translate(tall ? w / 2 : ribbon ? Math.max(h * 0.7, w * 0.12) : w * 0.24, tall ? h * 0.3 : h * 0.5);
        ART[s.art!](g, size, s.ink ?? '#ffffff');
        g.restore();
      }
      // the words' own field
      const left = bare || tall ? w * 0.05 : ribbon ? w * 0.24 : w * 0.44;
      const wide = w * (bare || tall ? 0.9 : ribbon ? 0.72 : 0.53);
      const top = tall && !bare ? h * 0.62 : h * 0.1;
      const high = tall && !bare ? h * 0.33 : h * 0.8;
      const small = Math.min(high * 0.17, wide * 0.13);
      const above = s.over ? small * 1.25 : 0;
      const below = s.sub ? small * 1.35 : 0;
      const step = (high - above - below) / lines;
      const x = left + wide / 2;
      // a soft dark bed keeps the letters clear of the drawing
      if (!bare) {
        const bed = g.createLinearGradient(tall ? 0 : left - wide * 0.12, tall ? top - high * 0.16 : 0, tall ? 0 : left + wide * 0.12, tall ? top + high * 0.12 : 0);
        bed.addColorStop(0, 'rgba(0,0,0,0)');
        bed.addColorStop(1, 'rgba(0,0,0,0.26)');
        g.fillStyle = bed;
        if (tall) g.fillRect(0, top - high * 0.16, w, h);
        else g.fillRect(left - wide * 0.12, 0, w, h);
      }
      if (s.over) type(g, s.over, x, top + small * 0.55, wide, small, "700 #px 'Segoe UI', Arial, sans-serif", s.subColor ?? '#ffe2a0');
      s.head.forEach((t, i) => type(g, t, x, top + above + step * (i + 0.52), wide, step * 0.86, font, color));
      if (s.sub) type(g, s.sub, x, top + high - small * 0.5, wide, small, "700 #px 'Segoe UI', Arial, sans-serif", s.subColor ?? '#ffe2a0');
    },
  };
}
