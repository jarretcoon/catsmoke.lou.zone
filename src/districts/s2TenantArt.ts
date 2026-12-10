// S2-D3: the lettering of the shop signs of Town Square (the picture half; the choosing half is s2TenantSigns.ts). Every sign is our own typesetting in the brand's colours and the style of its
// letters (a serif for Banana Republic, a script for Chick-fil-A's cousins, spaced capitals for Sephora, a navy board for the Gap), drawn from the tenant's name alone: no logo image, no photo.
// The art id is `tenant:<kind>:<name>`. Shops without a style of their own get one from their kind (clothes: black serif capitals; a restaurant: brick-red slab; and so on).

type Ctx = CanvasRenderingContext2D;

export const TENANT_PREFIX = 'tenant:';
export const tenantArt = (kind: string, name: string): string => `${TENANT_PREFIX}${kind}:${name}`;

export interface TenantStyle {
  /** Letter colour. */
  fg: string;
  /** A board behind the letters (none: letters straight on the wall, with a hairline `edge` so they read on any wall). */
  board?: string;
  /** The board's rim, or the letters' hairline. */
  edge?: string;
  face: 'sans' | 'serif' | 'script' | 'round' | 'slab';
  weight: 'bold' | 'normal' | '600';
  italic?: boolean;
  /** Capitals, with the letters spread. */
  spaced?: boolean;
  /** Lower case whatever the name says (the way some brands print it). */
  lower?: boolean;
  /** Two lines: the first, then the rest of the name. */
  twoLines?: string;
}

const FACES: Record<TenantStyle['face'], string> = {
  sans: 'Arial, Helvetica, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  script: '"Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive',
  round: '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif',
  slab: 'Rockwell, "Courier New", Georgia, serif',
};

/** Per brand, by a lower-case test of the name. The colours are the brands' own, from memory of their shop fronts (estimates, said so in the PR). */
const BRANDS: [RegExp, TenantStyle][] = [
  [/^gap$/, { fg: '#ffffff', board: '#0c2c5c', face: 'sans', weight: 'bold' }],
  [/abercrombie kids/, { fg: '#2b2b2b', face: 'serif', weight: 'normal', lower: true }],
  [/abercrombie/, { fg: '#2b2b2b', face: 'serif', weight: 'normal', spaced: true }],
  [/aveda/, { fg: '#1d1d1b', face: 'sans', weight: 'normal', spaced: true }],
  [/bon breads/, { fg: '#6b3f1d', face: 'script', weight: 'bold' }],
  [/fossil/, { fg: '#1a1a1a', face: 'sans', weight: 'bold', spaced: true }],
  [/gymboree/, { fg: '#1b75bc', face: 'round', weight: 'bold' }],
  [/juicy couture/, { fg: '#111111', face: 'serif', weight: 'bold', italic: true, spaced: true }],
  [/^justice$/, { fg: '#7a2a8f', face: 'round', weight: 'bold', lower: true }],
  [/oakley/, { fg: '#111111', face: 'sans', weight: 'bold', italic: true, spaced: true }],
  [/sunglass icon/, { fg: '#111111', face: 'sans', weight: '600', spaced: true }],
  [/swarovski/, { fg: '#f2f2f2', board: '#141414', face: 'serif', weight: 'normal', spaced: true }],
  [/^xtc$/, { fg: '#ffffff', board: '#161616', face: 'sans', weight: 'bold', spaced: true }],
  [/apple store/, { fg: '#4a4a4c', face: 'sans', weight: 'normal' }],
  [/yard house/, { fg: '#b1121b', face: 'slab', weight: 'bold', spaced: true }],
  [/^h&m$/, { fg: '#e50010', face: 'serif', weight: 'bold' }],
  [/kabuki/, { fg: '#f4e9d2', board: '#6a1612', face: 'serif', weight: 'bold', twoLines: 'kabuki' }],
  [/^express$/, { fg: '#111111', face: 'sans', weight: 'bold', spaced: true }],
  [/banana republic/, { fg: '#161616', face: 'serif', weight: 'bold', spaced: true }],
  [/guitar center/, { fg: '#ffffff', board: '#c8102e', face: 'sans', weight: 'bold', italic: true }],
  [/sephora/, { fg: '#111111', face: 'sans', weight: '600', spaced: true }],
  [/colorcase/, { fg: '#1f9a8a', face: 'round', weight: 'bold' }],
  [/california pizza kitchen/, { fg: '#ffffff', board: '#171717', edge: '#f4c20d', face: 'sans', weight: 'bold', twoLines: 'california' }],
  [/shiekh/, { fg: '#111111', face: 'sans', weight: 'bold', italic: true, spaced: true }],
  [/armani exchange/, { fg: '#111111', face: 'sans', weight: '600', spaced: true }],
  [/a.gaci/, { fg: '#ffffff', board: '#1a1a1a', face: 'sans', weight: 'bold', spaced: true }],
  [/victoria.s secret/, { fg: '#111111', face: 'serif', weight: 'normal', spaced: true }],
  [/old navy/, { fg: '#0d3a7a', face: 'sans', weight: 'bold' }],
  [/double helix/, { fg: '#e6c27a', board: '#3a2417', face: 'serif', weight: 'bold', twoLines: 'DOUBLE HELIX' }],
  [/hollister/, { fg: '#1f2d3d', face: 'sans', weight: 'bold', spaced: true }],
  [/skechers/, { fg: '#111111', face: 'sans', weight: 'bold', italic: true, spaced: true }],
  [/sunglass hut/, { fg: '#ffd21f', board: '#161616', face: 'sans', weight: 'bold', spaced: true }],
  [/stoney/, { fg: '#ffe9a8', board: '#3b1a10', edge: '#d9a441', face: 'slab', weight: 'bold', twoLines: 'Stoney’s' }],
  [/p\.f\. chang/, { fg: '#b01e23', face: 'serif', weight: 'bold', spaced: true }],
  [/yogurtland/, { fg: '#e11d8c', face: 'round', weight: 'bold' }],
  [/le macaron/, { fg: '#c75a8a', face: 'script', weight: 'bold' }],
  [/wiseguys/, { fg: '#ffd21f', board: '#8a1b1b', face: 'sans', weight: 'bold', twoLines: 'WISEGUYS' }],
  [/tj maxx/, { fg: '#c8102e', face: 'sans', weight: 'bold', lower: true }],
  [/coffee bean/, { fg: '#ffffff', board: '#4b2a7f', face: 'serif', weight: 'bold', twoLines: 'The Coffee Bean' }],
];

/** The style of a shop sign: its brand's, else its kind's. */
export function tenantStyle(name: string, kind: string): TenantStyle {
  const n = name.toLowerCase();
  for (const [re, s] of BRANDS) if (re.test(n)) return s;
  switch (kind) {
    case 'restaurant':
    case 'fast_food':
      return { fg: '#8a2b1e', face: 'slab', weight: 'bold', spaced: true };
    case 'cafe':
    case 'bakery':
    case 'ice_cream':
    case 'pastry':
      return { fg: '#5b3a22', face: 'script', weight: 'bold' };
    case 'jewelry':
    case 'watches':
      return { fg: '#e3c88a', board: '#1a1a1a', face: 'serif', weight: 'normal', spaced: true };
    case 'cosmetics':
    case 'optician':
      return { fg: '#161616', face: 'sans', weight: '600', spaced: true };
    default:
      return { fg: '#1d1d1d', face: 'serif', weight: 'bold', spaced: true };
  }
}

/** Capitals with the letters spread: one space between letters, three between words. */
const spread = (s: string): string => s.toUpperCase().split(/\s+/).map((w) => [...w].join(' ')).join('   ');

/** The name as it prints: the brand's own case and spacing. */
export function tenantText(name: string, style: TenantStyle): string {
  const base = name.replace(/^the /i, '').replace(/ japanese restaurant$/i, '').replace(/ wine & whiskey lounge$/i, '').replace(/ rockin.+$/i, '').replace(/ live comedy$/i, '').replace(/ & tea leaf$/i, '');
  if (style.spaced) return spread(base);
  return style.lower ? base.toLowerCase() : base;
}

/** The second line of a two-line sign: what the name has after its first words, in capitals. */
export function tenantSub(name: string, style: TenantStyle): string {
  if (!style.twoLines) return '';
  const n = name.toLowerCase();
  if (/california pizza/.test(n)) return 'PIZZA KITCHEN';
  if (/double helix/.test(n)) return 'WINE & WHISKEY LOUNGE';
  if (/kabuki/.test(n)) return 'JAPANESE RESTAURANT';
  if (/stoney/.test(n)) return 'ROCKIN’ COUNTRY';
  if (/wiseguys/.test(n)) return 'LIVE COMEDY';
  if (/coffee bean/.test(n)) return '& TEA LEAF';
  return '';
}

/** Draws the sign of `art` (`tenant:<kind>:<name>`) into a (w x h) box. Letters straight on the wall are transparent around the letters (alpha test). */
export function paintTenantArt(g: Ctx, art: string, w: number, h: number): void {
  const rest = art.slice(TENANT_PREFIX.length);
  const cut = rest.indexOf(':');
  const kind = rest.slice(0, cut);
  const name = rest.slice(cut + 1);
  const st = tenantStyle(name, kind);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fit = (text: string, font: (px: number) => string, maxW: number, maxH: number): number => {
    g.font = font(100);
    return Math.min(maxH, (100 * maxW) / (g.measureText(text).width || 1));
  };
  const text = (t: string, y: number, maxW: number, maxH: number, color: string, bold = st.weight): void => {
    const font = (px: number): string => `${st.italic ? 'italic ' : ''}${bold} ${px}px ${FACES[st.face]}`;
    const px = fit(t, font, maxW, maxH);
    g.font = font(px);
    if (!st.board) {
      // a hairline in the opposite tone so the letters read on cream stucco and on dark glass alike
      g.lineWidth = Math.max(2, px * 0.1);
      g.strokeStyle = isLight(color) ? 'rgba(30,24,16,0.85)' : 'rgba(250,246,236,0.7)';
      g.lineJoin = 'round';
      g.strokeText(t, w / 2, y);
    }
    g.fillStyle = color;
    g.fillText(t, w / 2, y);
  };
  if (st.board) {
    g.fillStyle = st.board;
    g.fillRect(0, h * 0.06, w, h * 0.88);
    g.strokeStyle = st.edge ?? 'rgba(255,255,255,0.35)';
    g.lineWidth = Math.max(2, h * 0.04);
    g.strokeRect(g.lineWidth / 2, h * 0.06 + g.lineWidth / 2, w - g.lineWidth, h * 0.88 - g.lineWidth);
  }
  const main = tenantText(name, st);
  const sub = tenantSub(name, st);
  if (sub) {
    const first = st.twoLines ?? main;
    text(first, h * 0.36, w * 0.84, h * 0.46, st.fg);
    text(sub, h * 0.74, w * 0.84, h * 0.22, st.fg, 'normal');
  } else {
    text(main, h * 0.5, w * 0.92, h * (st.board ? 0.56 : 0.7), st.fg);
  }
}

/** True for a colour whose letters would vanish on a pale wall. */
function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const gr = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * gr + 0.114 * b > 150;
}
