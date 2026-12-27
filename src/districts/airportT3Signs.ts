import type { Fitout } from '../world/newFloorKit';
import { fitText, prng, type Px } from '../world/themedKit';

/*
 * Every picture of Terminal 3's hall, on one sheet (airportT3.ts). The signs over the halls are as the airport's own there: a black end with the arrow, a
 * red half for what is downstairs and outside, a blue half for the gates and the check-in, white letters. The airlines are plain letters on a colour.
 */
export const SANS = '"Segoe UI", system-ui, Arial, sans-serif';
export const SHEET: [number, number] = [1024, 2048];
const RED = '#d0461a';
const BLUE = '#1f3fae';
const BLACK = '#131417';

/** Eight of the airlines at Terminal 3, west to east: the long flights first, across from the bar. */
export const AIRLINES = [
  { id: 'ap-t3-ba', name: 'British Airways', bg: '#1b2a5a', body: 0x1b2a5a, line: 0xc8323a, shirt: 0x1b2440 },
  { id: 'ap-t3-vs', name: 'Virgin Atlantic', bg: '#a80f28', body: 0xa80f28, line: 0xf0f0f2, shirt: 0xb0122a },
  { id: 'ap-t3-ac', name: 'Air Canada', bg: '#17181b', body: 0x17181b, line: 0xd8292f, shirt: 0x22242a },
  { id: 'ap-t3-kl', name: 'KLM', bg: '#1a93cf', body: 0x1a93cf, line: 0xf0f6fa, shirt: 0x1f8ac2 },
  { id: 'ap-t3-ha', name: 'Hawaiian Airlines', bg: '#46217a', body: 0x46217a, line: 0xe23f8c, shirt: 0x5a2f94 },
  { id: 'ap-t3-as', name: 'Alaska Airlines', bg: '#0c2f50', body: 0x0c2f50, line: 0x6fc2a0, shirt: 0x12304c },
  { id: 'ap-t3-b6', name: 'JetBlue', bg: '#0b2f8a', body: 0x0b2f8a, line: 0x5ab4ff, shirt: 0x123a92 },
  { id: 'ap-t3-f9', name: 'Frontier', bg: '#0b6236', body: 0x0b6236, line: 0xd8e2dc, shirt: 0x14563a },
] as const;

/** The carousels whose numbers are known. */
export const CLAIMS = ['11', '12', '20', '21'] as const;

export function pictures(f: Fitout) {
  const { sheet } = f;
  const fill = (ctx: CanvasRenderingContext2D, w: number, h: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, w, h);
  };
  const left = (ctx: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, maxW: number, weight = '600'): void => {
    let size = px;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    do ctx.font = `${weight} ${size}px ${SANS}`;
    while (ctx.measureText(s).width > maxW && --size > 9);
    ctx.fillText(s, x, y);
  };

  // ---- over the belts
  const welcome = sheet.add(510, 140, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0c1c66');
    g.addColorStop(0.55, '#4a1f9a');
    g.addColorStop(1, '#c22a86');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(8,8,34,0.75)';
    for (let i = 0, x = 0; x < w; i++) {
      const bw = 14 + ((i * 29) % 26);
      ctx.fillRect(x, h - 16 - ((i * 47) % 40), bw, 60);
      x += bw + 2;
    }
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'Welcome to Las Vegas', w / 2, 58, 46, w - 50, SANS, '800');
    ctx.fillStyle = '#ffd98a';
    fitText(ctx, 'Your bag is on its way. The rest is up to you.', w / 2, 98, 20, w - 60, SANS, '600');
  });
  const strip = sheet.add(510, 140, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f08a2a');
    g.addColorStop(0.6, '#d8385a');
    g.addColorStop(1, '#4a1a5a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(420, 78, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a1240';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 17) ctx.lineTo(x, 104 - Math.abs(Math.sin(x * 0.021) * 26 + Math.sin(x * 0.07) * 9));
    ctx.lineTo(w, h);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'Red Rock is 20 miles west', 190, 46, 30, 340, SANS, '800');
    fitText(ctx, 'The Strip is right outside', 190, 78, 24, 340, SANS, '600');
  });

  // ---- the pillars at the belts
  const from = [['London', 'BA 275'], ['Toronto', 'AC 1847'], ['Seattle', 'AS 1204'], ['Denver', 'F9 2411']];
  const pylons = CLAIMS.map((no, i) => sheet.add(120, 300, (ctx, w, h) => {
    fill(ctx, w, h, '#23262c');
    ctx.fillStyle = RED;
    ctx.fillRect(0, 0, w, 112);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, no, w / 2, 60, 84, w - 16, SANS, '700');
    ctx.fillStyle = '#0b1a4a';
    ctx.fillRect(8, 122, w - 16, 104);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, from[i][0], w / 2, 148, 25, w - 26, SANS, '700');
    fitText(ctx, from[i][1], w / 2, 177, 19, w - 26, SANS, '600');
    ctx.fillStyle = i === 3 ? '#ffd34a' : '#8df7a0';
    fitText(ctx, i === 3 ? 'LAST BAGS' : 'BAGS ON BELT', w / 2, 206, 15, w - 26, SANS, '700');
    ctx.fillStyle = '#dfe2e8';
    fitText(ctx, 'Baggage Claim', w / 2, 256, 16, w - 16, SANS, '600');
  }));

  // ---- the flights
  const board = (title: string, bg: string, rows: ReadonlyArray<readonly [string, string, string, string]>): Px => sheet.add(510, 300, (ctx, w, h) => {
    fill(ctx, w, h, '#070b16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, 42);
    ctx.fillStyle = '#ffffff';
    left(ctx, title, 14, 22, 27, 300, '700');
    ctx.font = '600 19px Consolas, monospace';
    rows.forEach((r, i) => {
      const y = 60 + i * 25;
      if (i % 2) {
        ctx.fillStyle = '#121a2e';
        ctx.fillRect(0, y - 12, w, 25);
      }
      r.forEach((s, c) => {
        ctx.fillStyle = c === 0 ? '#ffd34a' : c < 3 ? '#e8ecf4' : /DELAY/.test(s) ? '#ff7a66' : '#74f09a';
        ctx.fillText(s, [12, 104, 300, 372][c], y);
      });
    });
  });
  const arrivals = board('Arrivals', '#1d5a38', [
    ['BA 275', 'London', '11', 'BAGS'], ['AC 1847', 'Toronto', '12', 'BAGS'], ['AS 1204', 'Seattle', '20', 'BAGS'], ['F9 2411', 'Denver', '21', 'BAGS'], ['B6 0277', 'New York', '20', 'LANDED'],
    ['HA 0018', 'Honolulu', '21', 'LANDED'], ['KL 0635', 'Amsterdam', '11', '12 MIN'], ['WS 1108', 'Calgary', '12', 'DELAY 30'], ['VS 0155', 'London', '11', '55 MIN']]);
  const departures = board('Departures', '#14305e', [
    ['BA 274', 'London', 'E2', 'BOARDING'], ['VS 0156', 'London', 'E1', 'ON TIME'], ['AC 1848', 'Toronto', 'E8', 'BOARDING'], ['KL 0636', 'Amsterdam', 'E3', 'ON TIME'], ['HA 0017', 'Honolulu', 'E14', 'ON TIME'],
    ['AS 1207', 'Seattle', 'E10', 'DELAY 25'], ['B6 0278', 'New York', 'E12', 'ON TIME'], ['F9 2412', 'Denver', 'E7', 'ON TIME'], ['WS 1109', 'Calgary', 'E5', 'ON TIME']]);
  const mural = sheet.add(510, 300, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#141a4e');
    g.addColorStop(0.62, '#7a2a7e');
    g.addColorStop(0.8, '#f0784a');
    g.addColorStop(1, '#2a1626');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const r = prng(41);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i++) ctx.fillRect(r() * w, r() * 120, 1.6, 1.6);
    // the hills, then the Strip along the foot of them: slabs, a tower, a wheel, a globe
    ctx.fillStyle = '#3a1a44';
    ctx.beginPath();
    ctx.moveTo(0, 246);
    for (let x = 0; x <= w; x += 15) ctx.lineTo(x, 214 - Math.abs(Math.sin(x * 0.017) * 24 + Math.sin(x * 0.06) * 6));
    ctx.lineTo(w, 246);
    ctx.fill();
    ctx.fillStyle = '#150d20';
    for (let i = 0, x = 4; x < w; i++) {
      const [bw, bh] = [20 + ((i * 31) % 30), 32 + ((i * 53) % 58)];
      ctx.fillRect(x, 268 - bh, bw, bh + 40);
      x += bw + 6;
    }
    ctx.fillRect(0, 266, w, 40);
    ctx.fillRect(404, 116, 5, 160);
    ctx.fillRect(396, 122, 21, 9);
    ctx.strokeStyle = '#ff6ac0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(120, 214, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5ad0ff';
    ctx.beginPath();
    ctx.arc(306, 238, 27, Math.PI, 0);
    ctx.fill();
    for (let i = 0; i < 330; i++) {
      ctx.fillStyle = ['#ffd98a', '#ff8ac8', '#8ad0ff', '#fff4d8'][i % 4];
      ctx.fillRect(r() * w, 206 + r() * 74, 2, 2);
    }
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'Las Vegas', w / 2, 78, 84, w - 60, 'Georgia, "Times New Roman", serif', 'italic 700');
    ctx.fillStyle = '#ffd98a';
    fitText(ctx, 'Come back soon. Bring your shoes.', w / 2, 136, 22, w - 80, SANS, '600');
  });

  // ---- the airlines, the bar
  const names = AIRLINES.map((a) => sheet.text(330, 70, a.name, '#ffffff', a.bg, SANS));
  const bar = sheet.text(330, 70, 'CRAFTED BAR', '#ffcf8a', '#17130f', SANS);

  // ---- where to go
  const way = (w: number, arrow: string, red: readonly string[], blue: readonly string[]): Px => sheet.add(w, 90, (ctx, sw, h) => {
    fill(ctx, sw, h, BLACK);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, arrow, 40, 46, 56, 60, SANS, '700');
    const halves = ([[red, RED], [blue, BLUE]] as const).filter(([t]) => t.length);
    const hw = (sw - 80) / halves.length;
    halves.forEach(([lines, c], i) => {
      ctx.fillStyle = c;
      ctx.fillRect(80 + i * hw, 0, hw, h);
      ctx.fillStyle = '#ffffff';
      lines.forEach((s, j) => left(ctx, s, 98 + i * hw, lines.length > 1 ? 25 + j * 40 : 46, lines.length > 1 ? 29 : 42, hw - 30, '700'));
    });
  });
  // (a wide and a narrow one fill a row of the sheet)
  const east = way(700, '↑', ['Baggage Claim 20, 21', 'Taxis  •  Rideshare'], ['Ticketing', 'Escalators ahead']);
  const d55 = way(320, '55', ['Baggage Claim'], []);
  const west = way(700, '↑', ['Baggage Claim 11, 12', 'Door 55  •  Terminal 1 shuttle'], ['Ticketing', 'Escalators ahead']);
  const door = way(320, '→', ['Baggage Claim'], []);
  const upEast = way(700, '↑', ['Baggage Claim', 'Ground Transportation'], ['Check-in', 'Hawaiian to Frontier']);
  const out = way(320, '↑', ['Ground Transportation', 'Taxis  •  Shuttles'], []);
  const upWest = way(700, '↑', ['Baggage Claim', 'Ground Transportation'], ['E Gates', 'D Gates']);
  const customs = way(320, '✕', ['Customs exit', 'No way in'], []);
  const check = way(700, '↓', [], ['E Gates     D Gates']);
  const money = sheet.text(510, 62, 'Currency Exchange', '#ffffff', '#1f6a4a', SANS);
  const lost = sheet.text(330, 62, 'Lost & Found', '#ffffff', '#5a4a8a', SANS);
  const info = sheet.add(90, 90, (ctx, w, h) => {
    fill(ctx, w, h, '#e0561e');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0561e';
    fitText(ctx, 'i', w / 2, h / 2 + 2, 60, 40, 'Georgia, serif', 'bold');
  });
  const jackpot = sheet.add(510, 84, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#5a0a4a');
    g.addColorStop(0.5, '#d81e6a');
    g.addColorStop(1, '#5a0a4a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd34a';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'ONE MORE BEFORE YOU GO', w / 2, h / 2 + 2, 44, w - 40, SANS, '900');
  });

  // ---- a check-in screen, the glass of the sunset wall, what the artworks are called
  const screen = sheet.add(120, 70, (ctx, w, h) => {
    fill(ctx, w, h, '#0c3f8c');
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'Check-in', w / 2, 20, 20, w - 20, SANS, '700');
    ctx.fillStyle = '#8fd0ff';
    fitText(ctx, 'and bag drop', w / 2, 38, 14, w - 20, SANS, '600');
    ctx.fillStyle = '#8df7a0';
    fitText(ctx, 'OPEN', w / 2, 56, 14, w - 20, SANS, '700');
  });
  const kiosk = sheet.add(120, 126, (ctx, w, h) => {
    fill(ctx, w, h, '#dfe9f4');
    ctx.fillStyle = '#12305e';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'Welcome', w / 2, 13, 17, w - 12, SANS, '700');
    ['Boarding pass', 'Bag tags', 'Change seat'].forEach((s, i) => {
      ctx.fillStyle = i ? '#3a6cb0' : '#1f8a4a';
      ctx.fillRect(10, 34 + i * 30, w - 20, 24);
      ctx.fillStyle = '#ffffff';
      fitText(ctx, s, w / 2, 47 + i * 30, 14, w - 30, SANS, '600');
    });
  });
  const mosaic = (w: number, h: number, seed: number, colors: readonly string[]): Px => sheet.add(w, h, (ctx) => {
    const r = prng(seed);
    fill(ctx, w, h, '#3a1408');
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
      // yellow at the edge, red in the middle
      const mid = 1 - Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2));
      ctx.fillStyle = colors[Math.min(colors.length - 1, Math.max(0, Math.floor((mid + r() * 0.7 - 0.2) * colors.length)))];
      ctx.fillRect(x + r() * 1.5, y + r() * 1.5, 6.4, 6.4);
    }
  });
  const flame = mosaic(256, 96, 5, ['#e8e02a', '#f2c21a', '#f08a1e', '#d8301e', '#b81826', '#e8502a']);
  const sun = mosaic(96, 96, 9, ['#f0b41a', '#f4d42a', '#f6e85a', '#fbf29a']);
  const plates = ['Sunset Mirage', 'Cloud 9', 'Rays', 'Mirare', 'Blue Arroyo', 'Desert Sunrise'].map((s) => sheet.text(120, 30, s, '#23262b', '#e9e6df', SANS));
  return { welcome, strip, pylons, arrivals, departures, mural, names, bar, east, west, upEast, upWest, check, d55, door, out, customs, money, lost, info, jackpot, screen, kiosk, flame, sun, plates };
}
