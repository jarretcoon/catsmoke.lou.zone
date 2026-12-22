// New York-New York's roadside sign at the corner of Park Avenue: 222 ft to the tip of its mast, bent in the middle like an open book, one end to the
// Boulevard. From the top: the half sun with its neon rays, NEW YORK NEW YORK in white on two black boards edged with bulbs, a pair of lit posters, the
// moving screen, and the amber news ticker; beside the name a little skyscraper top with its mast. Heights and order read off photographs of 2019 to 2024.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, glowing, solid } from './heroNynyKit.ts';
import { led } from './ledBoards.ts';
import type { Ctx, Led, LedPage } from './ledBoards.ts';
import { SERIF, show, type } from './ledArt.ts';
import { hang, letterFace, placed, solidShape } from './signLetters.ts';

export const NYNY_SIGN = { x: -62, z: 1300, top: 68 } as const;

// the plan, x from the middle and half the thickness there: a narrow end to the road, the fold, the far end
const ROAD = 10.5;
const FOLD = -10.5;
const FAR = -24;
const half = (x: number): number => (x > FOLD ? 1.1 + ((ROAD - x) / (ROAD - FOLD)) * 2.3 : 1.5 + ((x - FAR) / (FOLD - FAR)) * 1.9);
const TURN_ROAD = Math.atan2(2.3, ROAD - FOLD);
const TURN_FAR = -Math.atan2(1.9, FOLD - FAR);

const TICKER = [14, 17.4] as const;
const SCREEN = [19, 31.4] as const;
const POSTER = [33, 45.8] as const;
const NAME = [47, 53, 59] as const;

/** NEW YORK as on the sign: heavy serif letters drawn narrow, to fill the board. */
const narrow = (g: Ctx, cw: number, ch: number): void => {
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = '900 200px "Times New Roman", Georgia, serif';
  const m = g.measureText('NEW YORK');
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  g.setTransform((cw - 4) / w, 0, 0, (ch - 4) / h, 2, 2);
  g.fillText('NEW YORK', m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  g.setTransform(1, 0, 0, 1, 0, 0);
};

const news = (text: string): LedPage => ({
  paint: (g, w, h) => {
    g.fillStyle = '#0a0705';
    g.fillRect(0, 0, w, h);
    type(g, text, w / 2, h * 0.52, w * 0.95, h * 0.68, '700 #px "Courier New", monospace', '#ff9c1c');
  },
  change: 'push',
});

/** A flat strip whose uv runs in metres, for the bulbs. */
function strip(w: number, h: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * w, (uv.getY(i) - 0.5) * h);
  return g;
}

/** The whole sign, standing on `y0`. The words and the screens go up with the district's own (finishLeds). */
export function* nynySign(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const { x: X, z: Z } = NYNY_SIGN;
  const metal = glowing(b, 0x6d6a66, 0x8a8178, 0.16);
  const dark = solid(b, 0x24211f, 0.5, 0.5);
  const black = solid(b, 0x0d0c0c, 0.6, 0.2);
  const parts = { metal: new Pile(), dark: new Pile(), black: new Pile() };

  // ---- the body: the bent plan drawn up in ribs, wider and narrower by turns, so the cladding between the boards has its shadow lines
  const plan = (grow: number, from: number, to: number): THREE.Shape => {
    const xs = [from, ...(from < FOLD && to > FOLD ? [FOLD] : []), to];
    const end = (x: number): number => (x === to ? x + grow : x === from ? x - grow : x);
    const pts = [...xs.map((x) => [end(x), half(x) + grow]), ...[...xs].reverse().map((x) => [end(x), -half(x) - grow])];
    return new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  };
  const slab = (pile: Pile, grow: number, y: number, h: number, from = FAR, to = ROAD): void => {
    const g = new THREE.ExtrudeGeometry(plan(grow, from, to), { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    pile.add(g, X, y0 + y, Z);
  };
  slab(parts.dark, 0, 18.2, 28.6);
  slab(parts.dark, 0, TICKER[0] - 0.4, 4.6, FOLD);
  const ribs = (lo: number, hi: number, from?: number, to?: number): void => {
    const n = Math.max(1, Math.round((hi - lo) / 0.8));
    for (let i = 0; i < n; i++) slab(parts.metal, 0.22, lo + ((hi - lo) * i) / n, ((hi - lo) / n) * 0.62, from, to);
  };
  ribs(17.9, SCREEN[0] - 0.5);
  ribs(SCREEN[1] + 0.4, POSTER[0] - 0.4);
  ribs(POSTER[1] + 0.4, NAME[0]);
  ribs(SCREEN[0], SCREEN[1], FAR, FOLD - 1);
  // two legs that carry it down
  for (const [lx, w] of [[4.2, 4.2], [-10.2, 3.6]] as const) {
    parts.metal.add(new THREE.BoxGeometry(w, 18.4, 2), X + lx, y0 + 9.2, Z);
    parts.dark.add(new THREE.BoxGeometry(w * 0.55, 18.4, 2.5), X + lx, y0 + 9.2, Z);
    parts.metal.add(new THREE.BoxGeometry(w + 1, 1, 3.2), X + lx, y0 + 0.5, Z);
    b.collider(X + lx - w / 2, X + lx + w / 2, Z - 1.2, Z + 1.2, y0, y0 + 18, true);
  }
  yield 'sign body';

  // ---- the faces, the same on both sides
  const bulbs = letterFace(b, { color: 0xfff0c8, glow: 0xffc45a, night: 0.9, day: 0.35, bulbs: 0.62 });
  const white = letterFace(b, { color: 0xf8f6ee, glow: 0xfff8ea, night: 0.84, day: 0.22 });
  const edge = solid(b, 0xb9b2a4, 0.6);
  /** Where a flat board of the sign hangs: `at` along the sign, `out` in front of the body. */
  const spot = (at: number, side: 1 | -1, out: number): { x: number; z: number; turn: number } => {
    const t = at > FOLD ? TURN_ROAD : TURN_FAR;
    return { x: X + at + Math.sin(t) * out, z: Z + side * (half(at) + Math.cos(t) * out), turn: side > 0 ? t : Math.PI - t };
  };
  const lamps = (g: THREE.PlaneGeometry, f: ReturnType<typeof spot>, y: number): void => {
    g.rotateY(f.turn);
    g.translate(f.x, y, f.z);
    b.add(new THREE.Mesh(g, bulbs));
  };
  /** A framed board with its picture; `lit`: a string of bulbs up its road side. */
  const framed = (at: number, w: number, [lo, hi]: readonly [number, number], side: 1 | -1, lit: boolean, picture: Led): void => {
    const s = spot(at, side, 0.35);
    const y = y0 + (lo + hi) / 2;
    parts.black.add(new THREE.BoxGeometry(w + 0.9, hi - lo + 0.9, 0.7), s.x, y, s.z, 0, s.turn);
    if (lit) {
      const g = strip(0.34, hi - lo + 0.8);
      g.translate(side * (w / 2 + 0.24), 0, 0);
      lamps(g, spot(at, side, 0.74), y);
    }
    const f = spot(at, side, 0.76);
    picture.face(f.x, y, f.z, f.turn, w);
  };
  const screen = led(b, {
    w: 17, h: SCREEN[1] - SCREEN[0], px: 24, hold: 7,
    pages: [
      show({ bg: ['#0f3f8a', '#06122c'], art: 'coaster', ink: '#ff5a3c', head: ['THE BIG APPLE', 'COASTER'], move: 'flow', change: 'push' }),
      show({ bg: ['#5a2c14', '#1c0c05'], art: 'bloom', ink: '#ffcf8a', head: ["HERSHEY'S", 'CHOCOLATE WORLD'], color: '#fff0dc', move: 'sparkle', change: 'iris' }),
      show({ bg: ['#7c1030', '#240410'], art: 'cocktail', head: ['THE BAR AT', 'TIMES SQUARE'], sub: 'DUELING PIANOS', move: 'bars', change: 'blinds' }),
    ],
  });
  const ticker = led(b, { w: 18.4, h: TICKER[1] - TICKER[0], px: 14, hold: 6, pages: [news('NEW YORK NEW YORK'), news('RIDE THE COASTER'), news('NINE FINE IRISHMEN')] });
  // the posters are printed and lit from behind: they stay as they are
  const poster = (w: number, px: number, p: LedPage): Led => led(b, { w, h: POSTER[1] - POSTER[0], px, pages: [p] });
  const main = poster(16, 20, show({ bg: ['#1d6a4a', '#06251a'], art: 'crown', ink: '#8ff0cc', head: ['NEW YORK-', 'NEW YORK'], sub: 'LAS VEGAS', font: SERIF, move: 'still' }));
  const irish = poster(12, 18, show({ bg: ['#26180e', '#0d0805'], art: 'guitar', ink: '#f0b04a', head: ['NINE FINE', 'IRISHMEN'], sub: 'LIVE MUSIC NIGHTLY', font: SERIF, color: '#ffe9c0', move: 'still' }));
  const sweet = poster(12, 18, show({ bg: ['#1f6fa8', '#0a2a48'], art: 'bloom', ink: '#ffcf8a', head: ["HERSHEY'S", 'CHOCOLATE WORLD'], color: '#fff0dc', move: 'still' }));

  // a board of the name: its upper corner at the road rounded. On the north side the road is at the left hand, so the outline is drawn mirrored
  const LEFT = -11.6;
  const row = (right: number, side: 1 | -1): THREE.Shape => {
    const s = new THREE.Shape();
    s.moveTo(LEFT * side, 0);
    s.lineTo(right * side, 0);
    s.lineTo(right * side, 3.6);
    s.quadraticCurveTo(right * side, 5.9, (right - 2.2) * side, 5.9);
    s.lineTo(LEFT * side, 5.9);
    s.closePath();
    return s;
  };
  for (const side of [1, -1] as const) {
    framed(1.2, 17, SCREEN, side, true, screen);
    framed(0.6, 16, POSTER, side, true, main);
    framed(-17.2, 12, POSTER, side, false, side > 0 ? irish : sweet);
    framed(0.4, 18.4, TICKER, side, false, ticker);
    // the name: a board to each NEW YORK, the lower one longer toward the road
    for (const [lo, right] of [[NAME[0], 9.4], [NAME[1], 7.6]] as const) {
      const back = spot(0, side, -0.8);
      parts.black.add(new THREE.ExtrudeGeometry(row(right, side), { depth: 1.6, bevelEnabled: false, curveSegments: 5 }), back.x, y0 + lo, back.z, 0, back.turn);
      const f = spot(0, side, 0.83);
      const mid = ((right + LEFT) / 2) * side;
      const wide = right - LEFT;
      const word = solidShape('nyny-name', wide - 1.5, 4.3, 0.5, narrow, 520);
      for (const g of [word.face, word.side]) g.translate(mid, 0, 0);
      hang(b, placed(word, f.x, y0 + lo + 2.95, f.z, f.turn), white, edge);
      // bulbs along the top, the foot and the road end
      for (const [cx, cy, w, h] of [[mid - side * 1.1, 5.62, wide - 2.6, 0.32], [mid, 0.24, wide - 0.4, 0.32], [(right - 0.24) * side, 1.9, 0.32, 3]] as const) {
        const g = strip(w, h);
        g.translate(cx, cy, 0);
        lamps(g, f, y0 + lo);
      }
    }
    yield 'sign faces';
  }

  // ---- the half sun on top: a dark fan, two neon arcs, and rays long and short in yellow and orange
  const neon = [new Pile(), new Pile()];
  const sunX = X - 2;
  const sunY = y0 + NAME[2] - 0.15;
  parts.black.add(new THREE.CircleGeometry(3.3, 24, 0, Math.PI), sunX, sunY, Z + 0.7);
  parts.black.add(new THREE.CircleGeometry(3.3, 24, 0, Math.PI), sunX, sunY, Z - 0.7, 0, Math.PI);
  parts.black.add(new THREE.CylinderGeometry(3.3, 3.3, 1.4, 24, 1, true, -Math.PI / 2, Math.PI), sunX, sunY, Z, -Math.PI / 2);
  for (const side of [1, -1]) {
    const z = Z + side * 0.78;
    for (const [r, pile] of [[1.1, 0], [3.2, 1]] as const) neon[pile].add(new THREE.TorusGeometry(r, 0.13, 5, 24, Math.PI), sunX, sunY, z);
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      const from = new THREE.Vector3(sunX, sunY, z);
      neon[0].bar(from.clone().addScaledVector(dir, 1.2), from.clone().addScaledVector(dir, 3), 0.12);
    }
  }
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    const long = i % 2 === 0 ? 2.7 : 1.7;
    neon[i % 2].add(new THREE.ConeGeometry(0.36, long, 4), sunX + Math.cos(a) * (3.45 + long / 2), sunY + Math.sin(a) * (3.45 + long / 2), Z, 0, 0, a - Math.PI / 2);
  }
  neon[0].mesh(b, glowing(b, 0xe8c23a, 0xffc21a, 0.92, 0.2));
  neon[1].mesh(b, glowing(b, 0xd8622a, 0xff6a1c, 0.92, 0.2));
  yield 'sign sun';

  // ---- the little skyscraper top beside the name, its mast drawn in red and green tubes
  const tx = X - 17.4;
  for (const [y, h, w, d] of [[46, 5, 11.4, 4.4], [51, 3.4, 8.6, 3.6], [54.4, 2.6, 5.6, 2.8], [57, 1.6, 3, 2]]) {
    parts.dark.add(new THREE.BoxGeometry(w, h, d), tx, y0 + y + h / 2, Z);
    for (let k = -2; k <= 2; k++) parts.metal.add(new THREE.BoxGeometry(w * 0.07, h + 0.3, d + 0.3), tx + (k * w) / 5, y0 + y + h / 2, Z);
  }
  const red = new Pile();
  const green = new Pile();
  const tip = new THREE.Vector3(tx, y0 + NYNY_SIGN.top, Z);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const foot = new THREE.Vector3(tx + dx * 1.2, y0 + 58.6, Z + dz * 0.9);
    const mid = foot.clone().lerp(tip, 0.5);
    red.bar(foot, mid, 0.12);
    green.bar(mid, tip, 0.1);
  }
  for (const f of [0.18, 0.4, 0.62]) parts.metal.add(new THREE.BoxGeometry(2.5 * (1 - f), 0.12, 1.9 * (1 - f)), tx, y0 + 58.6 + (NYNY_SIGN.top - 58.6) * f, Z);
  red.mesh(b, glowing(b, 0xa03028, 0xff3a2a, 0.9, 0.1));
  green.mesh(b, glowing(b, 0x2c7a4a, 0x35ff80, 0.9, 0.1));

  parts.metal.mesh(b, metal, true);
  parts.dark.mesh(b, dark, true);
  parts.black.mesh(b, black, true);
  b.building(X, Z, 21, 4, '#e0b85a', 'New York-New York');
  yield 'sign mast';
}
