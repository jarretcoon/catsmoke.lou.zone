// The street sign + poster atlas: what is on it, and the drawing of it. Moved here from world/streetTextures.ts so a worker can draw it (paint/worker.ts).
// The drawing needs a 2D context and nothing else: no window, no document, no clock (rules for src/paint/*: checks/unit/paint.test.mjs).
import type { Ctx2D } from './types.ts';

export interface SignSpec {
  text: string;
  sub?: string;
  bg: string;
  fg: string;
  font?: string;
}
/** Fascia strips (1024×128) in a 2×12 grid, then 8 posters (256×512) along the bottom. */
export const SIGN_W = 1024;
export const SIGN_H = 120;
export const SIGN_ROWS = 14;
export const POSTER_W = 256;
export const POSTER_H = 368;
export const ATLAS = 2048;

export const SIGNS: Record<string, SignSpec> = {
  souvenirs: { text: 'LAS VEGAS SOUVENIRS', sub: 'T-SHIRTS • HATS • GIFTS • 3/$20', bg: '#0c1a3a', fg: '#ffd24d' },
  pharmacy: { text: 'PHARMACY & LIQUOR', sub: 'OPEN 24 HOURS • PHOTO • SNACKS', bg: '#c8102e', fg: '#ffffff' },
  daiquiri: { text: 'FROZEN DAIQUIRIS', sub: 'FAT CUP FRIDAY • 32 OZ TO GO', bg: '#2a0f3a', fg: '#ff5fd2' },
  coffee: { text: 'STRIP COFFEE CO.', sub: 'ESPRESSO • COLD BREW • PASTRY', bg: '#1e3a2a', fg: '#f4ead8', font: 'Georgia, serif' },
  foodcourt: { text: 'FOOD COURT', sub: 'PIZZA • TACOS • WOK • BURGERS', bg: '#1a1a22', fg: '#ffb000' },
  chapel: { text: 'Vegas Wedding Chapel', sub: 'WALK-INS WELCOME • ELVIS ON REQUEST', bg: '#fff4f8', fg: '#c8306a', font: 'italic bold Georgia, serif' },
  miracle: { text: 'MIRACLE MILE SHOPS', sub: '170 SHOPS • DINING • SHOWS', bg: '#120c22', fg: '#7ad0ff' },
  bazaar: { text: 'GRAND BAZAAR SHOPS', sub: 'OPEN-AIR MARKET • 24/7', bg: '#3a1408', fg: '#ffcc66' },
  linq: { text: 'THE LINQ PROMENADE', sub: 'SHOPS • BARS • HIGH ROLLER', bg: '#0a1a1e', fg: '#5ef2d0' },
  sneakers: { text: 'KICKS & CO.', sub: 'SNEAKERS • STREETWEAR', bg: '#101014', fg: '#ff7a1a' },
  jewelry: { text: 'DIAMOND ROW', sub: 'FINE WATCHES & JEWELRY', bg: '#0a0a0e', fg: '#e8d08a', font: 'Georgia, serif' },
  candy: { text: 'SUGAR RUSH CANDY', sub: 'PICK & MIX • FUDGE • GIANT POPS', bg: '#ff6fb0', fg: '#ffffff' },
  smoke: { text: 'SMOKE SHOP', sub: 'CIGARS • VAPES • HOOKAH', bg: '#140c08', fg: '#ff9a3a' },
  gallery: { text: 'STRIP ART GALLERY', sub: 'ORIGINALS • PRINTS', bg: '#f6f4f0', fg: '#1a1a1a', font: 'Georgia, serif' },
  slots: { text: 'SLOTS • VIDEO POKER', sub: 'FREE PULL • $1 BEER', bg: '#2a0838', fg: '#ffd24d' },
  boutique: { text: 'BOUTIQUE', sub: 'RESORT WEAR • SWIM', bg: '#f2ece2', fg: '#3a2a1a', font: 'Georgia, serif' },
  employees: { text: 'TEAM MEMBER ENTRANCE', sub: 'ID REQUIRED • CLOCK IN HERE', bg: '#1e2a3a', fg: '#ffffff' },
  dock: { text: 'RECEIVING • DOCKS 1–6', sub: 'DELIVERIES 5AM–2PM • NO PARKING', bg: '#f2c230', fg: '#111111' },
  garage: { text: 'SELF PARKING', sub: 'ALL LEVELS ↑', bg: '#12306a', fg: '#ffffff' },
  fireLane: { text: 'FIRE LANE', sub: 'NO PARKING • TOW AWAY ZONE', bg: '#c8102e', fg: '#ffffff' },
  koval: { text: 'KOVAL LN', bg: '#0e6a3a', fg: '#ffffff' },
  sinatra: { text: 'FRANK SINATRA DR', bg: '#0e6a3a', fg: '#ffffff' },
  linqLn: { text: 'LINQ LN', bg: '#0e6a3a', fg: '#ffffff' },
  water: { text: 'ICE COLD WATER $1', sub: 'GATORADE $3', bg: '#1e5fb8', fg: '#ffffff' },
  smoking: { text: 'DESIGNATED SMOKING AREA', sub: 'TEAM MEMBERS ONLY • 10 MIN BREAKS', bg: '#2a2a2e', fg: '#ffcc55' },
  valet: { text: 'VALET', sub: 'ARRIVALS • RIDESHARE PICKUP →', bg: '#101820', fg: '#f4d58d', font: 'Georgia, serif' },
  taxi: { text: 'TAXI • RIDESHARE', sub: 'LINE FORMS HERE', bg: '#f4c430', fg: '#111111' },
  audrie: { text: 'AUDRIE ST', bg: '#0e6a3a', fg: '#ffffff' },
};
export const SIGN_ORDER = Object.keys(SIGNS);

export const POSTERS: Array<{ title: string; sub: string; bg: [string, string]; fg: string }> = [
  { title: 'MAGIC', sub: 'LAS VEGAS', bg: ['#1a0838', '#5a1a8a'], fg: '#ffd24d' },
  { title: 'CIRQUE', sub: 'AQUATIC SPECTACLE', bg: ['#04283a', '#0a7aa0'], fg: '#ffffff' },
  { title: 'COMEDY', sub: 'LAS VEGAS', bg: ['#3a0a0a', '#c8302a'], fg: '#ffe9a0' },
  { title: 'RESIDENCY', sub: 'LAS VEGAS', bg: ['#0a0a0a', '#3a3a4a'], fg: '#ff5fd2' },
  { title: 'VEGAS', sub: 'WHAT HAPPENS HERE', bg: ['#3a2a08', '#c89a2a'], fg: '#ffffff' },
  { title: 'FIGHT NIGHT', sub: 'LAS VEGAS', bg: ['#111111', '#8a1010'], fg: '#ffffff' },
  { title: 'POOL PARTY', sub: 'LAS VEGAS', bg: ['#0a5a8a', '#2de2ff'], fg: '#ffffff' },
  { title: 'LOU THE CAT', sub: 'MISSING? NO. LEGEND.', bg: ['#2a2018', '#8a6a4a'], fg: '#ffe9c0' },
];

/** Draw the whole atlas (ATLAS x ATLAS units) onto `ctx`: the fascia strips two to a row, then the posters along the bottom. */
export function paintSigns(ctx: Ctx2D): void {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ATLAS, ATLAS);
  SIGN_ORDER.forEach((key, i) => {
    const s = SIGNS[key];
    const x = (i % 2) * SIGN_W;
    const y = Math.floor(i / 2) * SIGN_H;
    ctx.fillStyle = s.bg;
    ctx.fillRect(x, y, SIGN_W, SIGN_H);
    ctx.strokeStyle = s.fg;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 8, y + 8, SIGN_W - 16, SIGN_H - 16);
    ctx.globalAlpha = 1;
    ctx.fillStyle = s.fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = s.fg;
    ctx.shadowBlur = 12;
    const fam = s.font ?? 'bold system-ui, sans-serif';
    const [style, ...rest] = fam.includes('serif') || fam.includes('sans') ? [fam.includes('italic') ? 'italic bold' : 'bold', fam.replace(/italic|bold/g, '').trim()] : ['bold', fam];
    ctx.font = `${style} ${s.sub ? 62 : 80}px ${rest.join(' ') || 'sans-serif'}`;
    let tw = ctx.measureText(s.text).width;
    if (tw > SIGN_W - 60) ctx.font = `${style} ${Math.floor((s.sub ? 62 : 80) * ((SIGN_W - 60) / tw))}px ${rest.join(' ') || 'sans-serif'}`;
    ctx.fillText(s.text, x + SIGN_W / 2, y + (s.sub ? 46 : 62));
    if (s.sub) {
      ctx.shadowBlur = 0;
      ctx.font = 'bold 28px system-ui, sans-serif';
      tw = ctx.measureText(s.sub).width;
      if (tw > SIGN_W - 60) ctx.font = `bold ${Math.floor(28 * ((SIGN_W - 60) / tw))}px system-ui, sans-serif`;
      ctx.globalAlpha = 0.85;
      ctx.fillText(s.sub, x + SIGN_W / 2, y + 96);
      ctx.globalAlpha = 1;
    }
    ctx.shadowBlur = 0;
  });
  // posters
  POSTERS.forEach((p, i) => {
    const x = i * POSTER_W;
    const y = ATLAS - POSTER_H;
    const g = ctx.createLinearGradient(x, y, x, y + POSTER_H);
    g.addColorStop(0, p.bg[0]);
    g.addColorStop(1, p.bg[1]);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, POSTER_W, POSTER_H);
    // a hero shape
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(x + POSTER_W / 2, y + 150, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.fg;
    if (i === 7) {
      // Lou silhouette: chunky cat
      ctx.fillStyle = '#4a4038';
      ctx.beginPath();
      ctx.ellipse(x + 128, y + 170, 70, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 128, y + 98, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 92, y + 80);
      ctx.lineTo(x + 100, y + 42);
      ctx.lineTo(x + 116, y + 66);
      ctx.moveTo(x + 164, y + 80);
      ctx.lineTo(x + 156, y + 42);
      ctx.lineTo(x + 140, y + 66);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 150, y + 110, 34, 5);
      ctx.fillStyle = '#ff5a1f';
      ctx.fillRect(x + 182, y + 110, 5, 5);
      ctx.fillStyle = p.fg;
    }
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px system-ui, sans-serif';
    let tw = ctx.measureText(p.title).width;
    if (tw > POSTER_W - 20) ctx.font = `bold ${Math.floor(44 * ((POSTER_W - 20) / tw))}px system-ui, sans-serif`;
    ctx.fillText(p.title, x + POSTER_W / 2, y + 292);
    ctx.font = 'bold 20px system-ui, sans-serif';
    tw = ctx.measureText(p.sub).width;
    if (tw > POSTER_W - 16) ctx.font = `bold ${Math.floor(20 * ((POSTER_W - 16) / tw))}px system-ui, sans-serif`;
    ctx.fillText(p.sub, x + POSTER_W / 2, y + 330);
    ctx.strokeStyle = p.fg;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 10, y + 10, POSTER_W - 20, POSTER_H - 20);
  });
  // Flyer/litter area: small cards at (0..1536, 1536..1536)? (posters fill the bottom row fully; flyers live in the litter atlas)
}
