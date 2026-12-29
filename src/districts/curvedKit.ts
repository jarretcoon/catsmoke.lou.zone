// Things on a round wall: a front that looks out from a middle, and letters that follow the curve.
import { words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import type { Frame, Kit } from './heroChapelKit.ts';

/** A front `r` metres from the middle (u, v) of a grid, that looks out toward `deg` (0 along u, 90 along v). */
export function outward(M: Frame, u: number, v: number, r: number, deg: number): Frame {
  const t = (deg * Math.PI) / 180;
  return M.at(u + Math.cos(t) * r, v + Math.sin(t) * r, Math.PI / 2 - t);
}

/** Letters take the room they need. */
const WIDE: Readonly<Record<string, number>> = { ' ': 0.6, i: 0.5, l: 0.5, r: 0.8, t: 0.7, H: 1.25, A: 1.25, G: 1.25, I: 0.55, '’': 0.35 };

export interface Curve {
  u: number;
  v: number;
  r: number;
  /** Where the middle of the line looks, and how far it goes to either side (degrees). */
  mid: number;
  spread: number;
}
/** One line round a curved wall, read from outside: its middle at height y, h tall. */
export function* curved(k: Kit, M: Frame, c: Curve, text: string, font: string, y: number, h: number, face: number, edge: number): Generator<string> {
  const w = [...text].map((ch) => WIDE[ch] ?? 1);
  const all = w.reduce((s, n) => s + n, 0);
  let t = 0;
  for (const [i, ch] of [...text].entries()) {
    const deg = c.mid + c.spread - ((t + w[i] / 2) / all) * c.spread * 2;
    t += w[i];
    if (ch !== ' ') {
      const room = (((w[i] / all) * c.spread * 2 * Math.PI) / 180) * c.r * 0.8;
      raised(k, outward(M, c.u, c.v, c.r, deg), words(ch, font, room, h), 0, y, 0.02, 0.12, face, edge);
    }
    if (i % 5 === 4) yield 'curved letters';
  }
}
