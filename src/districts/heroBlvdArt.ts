// BLVD's painted pictures: one sheet of signs and printed hoardings, one of rooms behind glass, one of what plays on the screens. All drawn here.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { howYaName, howYaPaper } from '../world/howYaArt.ts';
import { picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { fill, HEAVY, mullions, person, shirt, round, SANS, Sheet, shell, stacked, type, upward } from './signSheet.ts';
import type { Spot } from './signSheet.ts';

function smooth(g: Ctx, pts: readonly (readonly [number, number])[], w: number, h: number): void {
  const at = (i: number) => pts[(i + pts.length) % pts.length];
  g.beginPath();
  g.moveTo(((at(0)[0] + at(1)[0]) / 2) * w, ((at(0)[1] + at(1)[1]) / 2) * h);
  for (let i = 1; i <= pts.length; i++) g.quadraticCurveTo(at(i)[0] * w, at(i)[1] * h, ((at(i)[0] + at(i + 1)[0]) / 2) * w, ((at(i)[1] + at(i + 1)[1]) / 2) * h);
  g.closePath();
}

/** PUMA's cat in mid-leap, nose to the upper left, inside a box of 1 by 1. */
const LEAP: readonly (readonly [number, number])[] = [
  [0.115, 0.045], [0.14, 0.0], [0.175, 0.035], [0.21, 0.0], [0.235, 0.075], [0.31, 0.17], [0.44, 0.27], [0.58, 0.345], [0.69, 0.345], [0.78, 0.27], [0.87, 0.18], [0.97, 0.15],
  [1.0, 0.2], [0.95, 0.28], [0.86, 0.35], [0.79, 0.43], [0.76, 0.52], [0.77, 0.62], [0.81, 0.74], [0.85, 0.86], [0.86, 0.95], [0.82, 1.0], [0.77, 0.97],
  [0.74, 0.87], [0.67, 0.75], [0.62, 0.66], [0.56, 0.56], [0.44, 0.47], [0.33, 0.4], [0.25, 0.355], [0.14, 0.37], [0.05, 0.32], [0.01, 0.25],
  [0.06, 0.225], [0.11, 0.26], [0.17, 0.25], [0.12, 0.17], [0.03, 0.145], [0.03, 0.1], [0.1, 0.06],
];

function cat(g: Ctx, x: number, y: number, w: number, h: number, c: string | CanvasGradient): void {
  g.save();
  g.translate(x, y);
  smooth(g, LEAP, w, h);
  g.fillStyle = c;
  g.fill();
  g.restore();
}

/** adidas's three bars. */
function bars(g: Ctx, x: number, y: number, s: number, c: string): void {
  g.fillStyle = c;
  for (let i = 0; i < 3; i++) {
    const h = s * (0.36 + i * 0.27);
    const x0 = x + i * s * 0.33;
    g.beginPath();
    g.moveTo(x0, y + s - h * 0.55);
    g.lineTo(x0 + s * 0.2, y + s - h);
    g.lineTo(x0 + s * 0.42, y + s);
    g.lineTo(x0 + s * 0.12, y + s);
    g.fill();
  }
}

/** lululemon's mark: a rounded arch with turned-out feet. */
function arch(g: Ctx, cx: number, cy: number, r: number, c: string): void {
  g.strokeStyle = c;
  g.lineWidth = r * 0.24;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - r * 0.75, cy + r * 0.95);
  g.bezierCurveTo(cx - r * 0.1, cy + r * 0.9, cx - r * 0.35, cy + r * 0.2, cx - r * 0.55, cy - r * 0.2);
  g.bezierCurveTo(cx - r * 0.8, cy - r * 1.1, cx + r * 0.8, cy - r * 1.1, cx + r * 0.55, cy - r * 0.2);
  g.bezierCurveTo(cx + r * 0.35, cy + r * 0.2, cx + r * 0.1, cy + r * 0.9, cx + r * 0.75, cy + r * 0.95);
  g.stroke();
}

export interface Art {
  signs: THREE.CanvasTexture;
  spot: Record<string, Spot>;
  rooms: THREE.CanvasTexture;
  room: Record<'pizza' | 'clothes' | 'shoes' | 'gifts' | 'upstairs' | 'diner' | 'diner2' | 'jewels', Spot>;
  shows: THREE.CanvasTexture;
  show: Record<'pylon' | 'adidas' | 'lulu' | 'hm', readonly Spot[]>;
}

export function paintBlvd(b: DistrictBuilder): Art {
  const s = new Sheet(2048, 2048);
  const plate = (g: Ctx, w: number, h: number, c: string) => {
    round(g, 0, 0, w, h, 26, '#c9ced4');
    round(g, 6, 6, w - 12, h - 12, 22, c);
  };
  // the printed wall in front of Netflix House
  s.add('netflix', 768, 560, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    for (const [t, c] of [[0, '#8e0b14'], [0.3, '#e8414c'], [0.34, '#7a0a12'], [0.63, '#ea4a55'], [0.67, '#860a13'], [1, '#ee5560']] as const) wash.addColorStop(t, c);
    fill(g, wash, 0, 0, w, h);
    type(g, 'NETFLIX', `bold $ ${SANS}`, '#e50914', 118, 44, 104, 24);
    type(g, 'HOUSE', `bold $ ${SANS}`, '#ffffff', 80, 74, 180, 62);
    type(g, 'LAS VEGAS', `bold $ ${SANS}`, '#ffffff', 124, 146, 92, 15);
    type(g, 'PLAY. EAT. SHOP.', `bold $ ${SANS}`, '#ffffff', 300, 246, 396, 60);
    type(g, 'OPENING IN', `bold $ ${SANS}`, '#ffffff', 60, 410, 232, 46);
    type(g, '2027', `bold $ ${SANS}`, '#ffffff', 110, 470, 130, 46);
    const card = (x: number, y: number, cw: number, ch: number, a: string, c: string, tall: readonly string[]) => {
      const sky = g.createLinearGradient(x, y, x + cw, y + ch);
      sky.addColorStop(0, a);
      sky.addColorStop(1, c);
      round(g, x, y, cw, ch, 16, sky);
      tall.forEach((p, i) => person(g, x + (cw * (i + 0.7)) / (tall.length + 0.4), y + ch - 6, ch * 0.72, p));
    };
    card(424, 24, 300, 150, '#243a8c', '#e0403a', ['#f2c230', '#2f9e5a', '#e8e2d2', '#c93b7a', '#3f7fd0']);
    card(24, 204, 210, 150, '#5b2a6e', '#d98a2b', ['#b9402e', '#f0ead8', '#3a7a4c']);
    card(424, 392, 92, 150, '#0b1330', '#29407a', ['#141b33']);
    card(530, 392, 92, 150, '#2b1c14', '#a8622e', ['#e8d8c0']);
    card(636, 392, 92, 150, '#6a705a', '#c9a25a', ['#3b4032', '#7a5a3a']);
  });
  s.add('miniso', 640, 450, (g, w, h) => {
    fill(g, '#d8101c', 0, 0, w, h);
    type(g, 'MINI', `bold $ ${SANS}`, '#ffffff', 210, 56, 270, 100);
    type(g, 'SO', `bold $ ${SANS}`, '#ffffff', 214, 186, 176, 104);
    // a round panda peeping up at the corner
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(100, 380, 78, 70, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#15151a';
    for (const [x, y, r] of [[46, 318, 24], [154, 318, 24], [72, 374, 17], [128, 374, 17]]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    fill(g, '#ffffff', 68, 368, 6, 6);
    fill(g, '#ffffff', 124, 368, 6, 6);
    g.beginPath();
    g.ellipse(100, 396, 8, 6, 0, 0, Math.PI * 2);
    g.fillStyle = '#15151a';
    g.fill();
    type(g, 'COMING SOON', `bold $ ${SANS}`, '#ffffff', 370, 398, 190, 22);
  });
  s.add('innout', 640, 440, (g) => {
    // the bulb-lit arrow: down from the upper left, a hard turn, and off to the right
    const path = () => {
      g.beginPath();
      for (const [i, [x, y]] of ([[14, 12], [508, 92], [500, 50], [626, 128], [478, 196], [486, 156], [168, 106], [330, 420], [262, 436]] as const).entries()) i ? g.lineTo(x, y) : g.moveTo(x, y);
      g.closePath();
    };
    path();
    g.fillStyle = '#f0a81c';
    g.fill();
    g.strokeStyle = '#c67f0a';
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = '#fff3b8';
    const bulbs = (x0: number, y0: number, x1: number, y1: number, n: number) => {
      for (let i = 0; i <= n; i++) {
        g.beginPath();
        g.arc(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 7, 0, Math.PI * 2);
        g.fill();
      }
    };
    bulbs(74, 42, 590, 128, 20);
    bulbs(120, 78, 520, 140, 15);
    bulbs(74, 60, 286, 420, 14);
    g.save();
    g.translate(120, 196);
    g.rotate(-0.06);
    fill(g, '#5c0d1e', -4, -4, 452, 186);
    fill(g, '#861334', 2, 2, 440, 174);
    type(g, 'IN-N-OUT', `bold $ ${SANS}`, '#fffaf0', 26, 20, 390, 60);
    type(g, 'BURGER', `bold $ ${SANS}`, '#fffaf0', 34, 98, 360, 60);
    g.restore();
  });
  s.add('puma', 384, 560, (g, w, h) => {
    const sun = g.createLinearGradient(0, 0, 0, h);
    sun.addColorStop(0, '#ffffff');
    sun.addColorStop(0.42, '#fff2dc');
    sun.addColorStop(0.6, '#f5b86a');
    sun.addColorStop(0.8, '#8c6a34');
    sun.addColorStop(1, '#e8c04a');
    g.save();
    g.translate(12, 12);
    smooth(g, LEAP, w - 24, h - 24);
    g.lineWidth = 18;
    g.lineJoin = 'round';
    g.strokeStyle = '#6a6c74';
    g.stroke();
    g.fillStyle = sun;
    g.fill();
    g.restore();
  });
  s.add('pumaGrey', 320, 460, (g, w, h) => cat(g, 6, 6, w - 12, h - 12, '#8e939e'));
  s.add('hilton', 512, 330, (g, w, h) => {
    plate(g, w, h, '#17181d');
    type(g, 'Hilton', "bold $ 'Times New Roman', serif", '#ffffff', 136, 96, 240, 78);
    type(g, 'GRAND VACATIONS', `$ ${SANS}`, '#ffffff', 74, 206, 364, 34);
  });
  s.add('park', 512, 286, (g, w, h) => {
    plate(g, w, h, '#7c1020');
    g.strokeStyle = '#ffffff';
    g.lineWidth = 10;
    g.setLineDash([22, 14]);
    g.strokeRect(24, 24, w - 48, h - 48);
    g.setLineDash([]);
    type(g, 'PARK', `bold $ ${SANS}`, '#ffffff', 214, 66, 220, 58);
    type(g, 'HERE', `bold $ ${SANS}`, '#ffffff', 214, 142, 220, 58);
    fill(g, '#ffffff', 112, 62, 22, 100);
    g.beginPath();
    g.moveTo(74, 150);
    g.lineTo(172, 150);
    g.lineTo(123, 216);
    g.fill();
  });
  s.add('overlook', 512, 112, (g, w, h) => {
    plate(g, w, h, '#17181d');
    type(g, 'THIRD FLOOR', `$ ${SANS}`, '#ffffff', 26, 44, 170, 22);
    type(g, '/', `bold $ ${SANS}`, '#ffffff', 204, 24, 20, 62);
    type(g, 'THE', `italic bold $ ${SANS}`, '#ffffff', 236, 22, 52, 16);
    type(g, 'OVERLOOK', `italic bold $ ${SANS}`, '#ffffff', 232, 46, 246, 38);
  });
  s.add('polo', 512, 122, (g, w, h) => {
    plate(g, w, h, '#17181d');
    type(g, 'POLO TOWERS', `$ ${SANS}`, '#ffffff', 62, 24, 388, 40);
    type(g, 'HILTON VACATION CLUB', `$ ${SANS}`, '#ffffff', 104, 78, 304, 20);
  });
  s.add('blvd', 512, 150, (g, w, h) => type(g, 'BLVD', `$ ${HEAVY}`, '#ffffff', 22, 20, w - 44, h - 40, '#15161a'));
  s.add('abc', 512, 300, (g, w, h) => {
    // white letters on grey punched metal
    fill(g, '#8d9196', 0, 0, w, h);
    g.fillStyle = '#7a7e84';
    for (let y = 6; y < h; y += 12) for (let x = (y % 24 ? 6 : 0) + 4; x < w; x += 12) g.fillRect(x, y, 5, 5);
    type(g, 'ABC', `bold $ ${SANS}`, '#ffffff', 118, 58, 276, 98, '#4a4d52');
    type(g, 'STORES', `bold $ ${SANS}`, '#ffffff', 96, 178, 320, 66, '#4a4d52');
  });
  s.add('mural', 768, 300, (g, w, h) => {
    fill(g, '#0d3b52', 0, 0, w, h);
    const wave = (c: string, x: number, y: number, r: number, sy: number) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x, y, r, r * sy, -0.5, 0, Math.PI * 2);
      g.fill();
    };
    wave('#7b2a80', 60, 280, 150, 0.5);
    wave('#d8432e', 190, 250, 120, 0.45);
    wave('#1f58b0', 330, 210, 120, 0.5);
    wave('#2fae9a', 610, 80, 190, 0.6);
    wave('#8fd23c', 420, 250, 170, 0.3);
    wave('#1b7f8c', 720, 220, 130, 0.6);
    type(g, 'VIEWS OF THE STRIP', `bold $ ${SANS}`, '#ffffff', 24, 246, 170, 22);
    type(g, 'MEET UP / HANG OUT', `bold $ ${SANS}`, '#ffffff', 214, 176, 210, 24);
    type(g, 'LIVE MUSIC & EVENTS', `bold $ ${SANS}`, '#ffffff', 486, 74, 252, 28);
  });
  s.add('pumaWord', 512, 236, (g, w, h) => {
    round(g, 0, 0, w, h, 10, '#3a3f46');
    const scene = g.createLinearGradient(0, 0, 0, h);
    scene.addColorStop(0, '#6f8ea8');
    scene.addColorStop(0.7, '#8fa07a');
    scene.addColorStop(1, '#4d5a45');
    fill(g, scene, 8, 8, w - 16, h - 16);
    type(g, 'PUMA', `$ ${HEAVY}`, '#ffffff', 26, 30, w - 52, h - 60, '#d8d8d4');
  });
  s.add('boot', 300, 420, (g, w, h) => {
    fill(g, '#2c2a2c', 0, 0, w, h);
    ['AN', 'AMERICAN', 'ICON'].forEach((t, i) => type(g, t, `bold $ ${SANS}`, '#d0402e', 22, 30 + i * 76, [84, 256, 140][i], 58));
    type(g, 'BOOT BARN', `bold $ ${SANS}`, '#ffffff', 22, 306, 200, 32);
    type(g, 'COMING SOON', `bold $ ${SANS}`, '#d9d4c8', 22, 356, 160, 18);
  });
  s.add('anf', 448, 200, (g, w, h) => {
    fill(g, '#8a4526', 0, 0, w, h);
    g.fillStyle = '#7a3b20';
    for (let x = 0; x < w; x += 10) g.fillRect(x, 0, 4, h);
    type(g, 'Abercrombie', "bold $ 'Times New Roman', serif", '#1a1210', 74, 38, 300, 56);
    type(g, '& Fitch', "bold $ 'Times New Roman', serif", '#1a1210', 134, 112, 180, 52);
  });
  s.add('directory', 320, 240, (g, w, h) => {
    fill(g, '#efeae0', 0, 0, w, h);
    fill(g, '#16171a', 8, 44, w - 16, h - 52);
    type(g, 'LEVEL 3 // THE OVERLOOK', `bold $ ${SANS}`, '#16171a', 12, 14, 296, 18);
    ['IN-N-OUT BURGER', "HOW YA DOUGH'N", 'SILVERLAKE RAMEN', 'PEPPER LUNCH', 'GO GREEK YOGURT'].forEach((t, i) => type(g, t, `bold $ ${SANS}`, '#efeae0', 24, 62 + i * 33, Math.min(272, t.length * 15), 17));
  });
  s.add('howya', 640, 140, howYaName);
  s.add('film', 512, 256, (g, w, h) => howYaPaper(g, w, h, '#efeae0'));
  // the black boards before a room nobody has taken: the property's letters and its white stripes
  s.add('boards', 384, 288, (g, w, h) => {
    fill(g, '#15161a', 0, 0, w, h);
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(w * 0.7 + i * 14, h * 0.05);
      g.lineTo(w * 0.7 + i * 14 + 7, h * 0.05);
      g.lineTo(w * 0.5 + i * 22 + 9, h);
      g.lineTo(w * 0.5 + i * 22, h);
      g.fill();
    }
    g.fillRect(0, h * 0.95, w, 3);
    g.fillRect(0, h * 0.975, w, 2);
    type(g, 'B', `$ ${HEAVY}`, '#ffffff', 60, 96, 56, 44);
    type(g, 'LV', `$ ${HEAVY}`, '#ffffff', 60, 146, 56, 44);
    type(g, 'D', `$ ${HEAVY}`, '#ffffff', 60, 196, 56, 44);
    fill(g, '#2a2c31', w - 3, 0, 3, h);
    fill(g, '#2a2c31', w / 2 - 1, 0, 2, h);
  });
  s.add('ramen', 256, 256, (g, w, h) => {
    fill(g, '#b3131f', 0, 0, w, h);
    g.fillStyle = '#f4ead6';
    g.beginPath();
    g.ellipse(128, 156, 84, 30, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#20140f';
    g.beginPath();
    g.arc(128, 158, 82, 0, Math.PI);
    g.fill();
    g.strokeStyle = '#f0c468';
    g.lineWidth = 6;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(84 + i * 18, 152, 14, Math.PI, 0);
      g.stroke();
    }
    type(g, 'SILVERLAKE', `bold $ ${SANS}`, '#ffffff', 30, 26, 196, 26);
    type(g, 'RAMEN', `bold $ ${SANS}`, '#ffffff', 64, 62, 128, 28);
  });
  s.add('jd', 220, 260, (g, w, h) => {
    fill(g, '#5d6167', 0, 0, w, h);
    type(g, 'JD', `italic bold $ ${SANS}`, '#ffffff', 52, 74, 116, 96);
  });
  s.add('lulu', 512, 100, (g, w, h) => type(g, 'lululemon', `bold $ ${SANS}`, '#ffffff', 14, 14, w - 28, h - 28));
  s.add('palms', 256, 40, (g, w, h) => {
    fill(g, '#eceae6', 0, 0, w, h);
    g.strokeStyle = g.fillStyle = '#b3131f';
    g.lineWidth = 2.4;
    for (let x = 16; x < w; x += 32) {
      g.beginPath();
      g.moveTo(x, h - 5);
      g.lineTo(x, 15);
      g.stroke();
      for (const a of [-1.2, -0.5, 0.5, 1.2]) {
        g.beginPath();
        g.ellipse(x + Math.sin(a) * 6, 14 - Math.cos(a) * 3 + 2, 6, 1.8, a > 0 ? 0.5 : -0.5, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  s.add('closed', 128, 56, (g, w, h) => {
    round(g, 0, 0, w, h, 6, '#f4f1ea');
    round(g, 4, 4, w - 8, h - 8, 5, '#b01722');
    type(g, 'CLOSED', `bold $ ${SANS}`, '#ffffff', 16, 16, w - 32, h - 32);
  });
  s.add('bar', 220, 90, (g) => type(g, 'BAR', "bold $ 'Times New Roman', serif", '#fff4d8', 10, 8, 200, 74));
  const blade = (name: string, bg: string, paint: (g: Ctx, w: number, h: number) => void, h = 460) =>
    s.add(name, 92, h, (g, w, hh) => {
      fill(g, bg, 0, 0, w, hh);
      paint(g, w, hh);
    });
  blade('abcBlade', '#26272b', (g, w, h) => stacked(g, 'ABC STORES', '#ffffff', w, h, 0.04, 0.96));
  blade('jdBlade', '#101115', (g, w, h) => {
    type(g, 'JD', `italic bold $ ${SANS}`, '#ffffff', 20, 30, 52, 44);
    upward(g, 'JDSPORTS.COM', `bold $ ${SANS}`, '#ffffff', w, h, 0.26, 0.92, 0.32);
  });
  blade('hmBlade', '#efe6c8', (g) => type(g, 'H&M', `italic bold $ ${SANS}`, '#b3131f', 12, 180, 68, 54));
  blade('adidasBlade', '#101115', (g, w, h) => {
    bars(g, 20, 26, 48, '#ffffff');
    upward(g, 'ADIDAS LAS VEGAS', `bold $ ${SANS}`, '#ffffff', w, h, 0.24, 0.82, 0.26);
    bars(g, 20, h - 74, 48, '#ffffff');
  });
  blade('luluBlade', '#101115', (g, w, h) => {
    g.save();
    g.translate(w, 0);
    g.rotate(Math.PI / 2);
    type(g, 'lululemon', `bold $ ${SANS}`, '#ffffff', h * 0.12, w * 0.26, h * 0.76, w * 0.5);
    g.restore();
  });
  blade('pandoraBlade', '#8d8f94', (g, w, h) => upward(g, 'PANDORA', `bold $ ${SANS}`, '#ffffff', w, h, 0.12, 0.88, 0.4));
  blade('pumaBlade', '#101115', (g, w, h) => upward(g, 'PUMA', `$ ${HEAVY}`, '#ffffff', w, h, 0.2, 0.8, 0.5));

  // ---- the rooms behind the glass ----
  const rooms = new Sheet(2048, 1024);
  rooms.add('clothes', 512, 512, (g, w, h) => {
    shell(g, w, h, '#8a6a45', '#c79a62', '#5d4530');
    fill(g, '#4b3522', 0, 250, w, 12); // the upper floor's edge
    const cloth = ['#28384f', '#e8e2d6', '#7d2f38', '#4c5a46', '#c9a36a', '#1d1d22'];
    for (const [y, n] of [[110, 20], [330, 20]] as const) {
      fill(g, '#2a2220', 20, y - 6, w - 40, 5);
      for (let i = 0; i < n; i++) round(g, 24 + i * 23.4, y, 19, 78 + ((i * 7) % 5) * 5, 5, cloth[(i * 5 + (y > 200 ? 2 : 0)) % 6]);
    }
    for (const x of [90, 200, 330, 430]) person(g, x, h - 40, 150, ['#efe8dc', '#22242b', '#d9c3a0', '#33435c'][(x / 10) % 4 | 0]);
    mullions(g, w, h, 4, 4);
  });
  rooms.add('shoes', 512, 512, (g, w, h) => {
    shell(g, w, h, '#a08c66', '#f0e0ba', '#6a5a44'); // lit warm, as it shows across the Strip after dark
    const shoe = ['#f4f4f2', '#e0482e', '#2f6fd0', '#1c1d20', '#7cc04a', '#f0b030'];
    for (let j = 0; j < 7; j++) {
      const y = 78 + j * 54;
      fill(g, '#f2f4f6', 16, y + 22, w - 32, 5);
      for (let i = 0; i < 12; i++) {
        const x = 24 + i * 40;
        round(g, x, y + 8, 28, 13, 6, shoe[(i * 5 + j * 3) % 6]);
        round(g, x, y, 12, 16, 5, shoe[(i * 5 + j * 3) % 6]);
        fill(g, '#ffffff', x, y + 18, 28, 3);
      }
    }
    fill(g, '#24262a', 0, 252, w, 14);
    mullions(g, w, h, 4, 4);
  });
  rooms.add('gifts', 512, 512, (g, w, h) => {
    // a souvenir shop: shirts on the wall, shelves of small things, tables of folded shirts, racks near the glass
    shell(g, w, h, '#d9cdb4', '#f7efdc', '#a99a80');
    const c = ['#c8443a', '#d9a63a', '#4a7fa8', '#5f9a68', '#8a6aa0', '#e8e2d4', '#2f3740', '#d98a5a'];
    for (let i = 0; i < 9; i++) shirt(g, 28 + i * 54, 92, 40, c[(i * 3 + 1) % 8]);
    for (let j = 0; j < 3; j++) {
      const y = 196 + j * 42;
      fill(g, '#b89f78', 14, y, w - 28, 4);
      fill(g, 'rgba(60,45,25,0.25)', 14, y + 4, w - 28, 5);
      for (let i = 0; i < 34; i++) {
        const [x, k, tall] = [18 + i * 14.2, (i * 7 + j * 5) % 8, 15 + ((i * 5 + j * 3) % 12)];
        const kind = Math.floor(i / 5 + j) % 4;
        if (kind === 0) {
          round(g, x + 2, y - tall, 7, tall, 3, c[k]); // bottles
          fill(g, '#f3efe4', x + 2, y - tall * 0.6, 7, 5);
        } else if (kind === 1) {
          round(g, x, y - 11, 9, 11, 2, c[k]); // mugs
          g.strokeStyle = c[k];
          g.lineWidth = 2;
          g.strokeRect(x + 8, y - 8, 4, 5);
        } else if (kind === 2) {
          fill(g, c[k], x, y - tall, 12, tall); // boxes of chocolate
          fill(g, '#fff6dc', x + 2, y - tall + 4, 8, 4);
        } else {
          g.fillStyle = c[k]; // soft toys
          g.beginPath();
          g.arc(x + 6, y - 6, 6, 0, 7);
          g.arc(x + 6, y - 14, 4, 0, 7);
          g.fill();
        }
      }
    }
    for (const x of [40, 216, 392]) {
      fill(g, '#8b6f4b', x, 352, 96, 8);
      fill(g, '#6f5638', x + 6, 360, 5, 52);
      fill(g, '#6f5638', x + 85, 360, 5, 52);
      for (let i = 0; i < 4; i++) for (let n = 0; n < 4; n++) round(g, x + 5 + i * 23, 346 - n * 5, 19, 5, 1, c[(i * 3 + n + x) % 8]);
    }
    for (const x of [8, 180, 352]) {
      fill(g, '#3a3c40', x, 396, 150, 4);
      for (let i = 0; i < 10; i++) shirt(g, x + 4 + i * 14, 402, 26, c[(i * 5 + x) % 8]);
      fill(g, '#3a3c40', x + 73, 396, 4, 108);
    }
    mullions(g, w, h, 3, 2, '#2a2a2c');
  });
  rooms.add('upstairs', 512, 512, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#3a4750');
    wash.addColorStop(1, '#22282d');
    fill(g, wash, 0, 0, w, h);
    g.fillStyle = '#ffdf9e';
    for (let i = 0; i < 6; i++) g.fillRect(30 + i * 86, 60 + (i % 3) * 26, 10, 6);
    fill(g, '#8fa9b0', 0, h * 0.56, w, h * 0.44); // the frosted lower panes
    fill(g, '#a8bfc4', 0, h * 0.56, w, 10);
    mullions(g, w, h, 4, 1);
    fill(g, '#1b1c20', 0, h * 0.55, w, 7);
  });

  // In-N-Out behind a pane 2.8 m wide whose sill is 0.75 m up: 244 pixels to the metre, so whoever stands there is a person's height and
  // the tables come up to the sill. The crew works further back, behind the counter.
  for (const [n, name] of (['diner', 'diner2'] as const).entries()) {
    rooms.add(name, 512, 512, (g, w, h) => {
      shell(g, w, h, '#f1ebe0', '#e6dccb', '#c9beb0');
      fill(g, '#b3131f', 0, 84, w, 8);
      fill(g, '#b3131f', 0, 98, w, 4);
      const flip = (x: number) => (n ? w - x : x);
      for (const x of [70, 200, 330, 440]) round(g, flip(x) - 52, 122, 104, 62, 4, '#2c2622'); // the menus over the counter
      for (const x of [70, 200, 330, 440]) for (let i = 0; i < 4; i++) fill(g, ['#f2c230', '#f4ead6'][i % 2], flip(x) - 44, 132 + i * 12, 56 + ((i * 17) % 30), 5);
      for (const x of n ? [130, 372] : [92, 246, 414]) {
        person(g, x, 520, 306, '#f6f4ef'); // the crew: white shirt, red apron, paper hat
        round(g, x - 26, 330, 52, 90, 6, '#c3202c');
        round(g, x - 20, 206, 40, 16, 4, '#ffffff');
      }
      fill(g, '#f7f4ee', 0, 386, w, 126);
      fill(g, '#b3131f', 0, 386, w, 12);
      for (const x of [60, 320, 470]) round(g, flip(x) - 20, 366, 40, 20, 3, x === 320 ? '#c3202c' : '#ffffff'); // trays on it
      // those waiting stand at the glass, those eating sit at it
      if (n) person(g, 250, 694, 420, '#2f5a8a');
      else person(g, 330, 694, 408, '#6a8a52');
      for (const [x, c] of n ? ([[88, '#e0b23c'], [420, '#7a5a86']] as const) : ([[70, '#b9402e'], [190, '#2c2f36']] as const)) person(g, x, 786, 414, c);
      for (const x of n ? [88, 420] : [130]) {
        round(g, x - 84, 482, 168, 14, 6, '#ffffff');
        round(g, x - 52, 456, 44, 26, 4, '#c3202c'); // a basket of fries
        for (let i = 0; i < 6; i++) fill(g, '#f0c24a', x - 48 + i * 7, 440 + (i % 3) * 5, 4, 20);
        round(g, x + 22, 436, 22, 46, 4, '#ffffff'); // a cup with the palms round it
        fill(g, '#c3202c', x + 22, 452, 22, 4);
      }
      mullions(g, w, h, 2, 2, '#eceae6');
    });
  }
  // How Ya Dough'n through its two storeys of glass, 7.2 m by 4.3: the drawn-on wave under the slats, the menus, boxes on black shelves, the counter's glow
  rooms.add('pizza', 512, 512, (g, w, h) => {
    fill(g, '#4a3a28', 0, 0, w, h);
    g.fillStyle = '#c9a870';
    for (let x = 0; x < w; x += 12) g.fillRect(x, 0, 7, 70); // the slats
    g.save();
    g.translate(0, 58);
    howYaPaper(g, w, 126, '#f3dfae');
    g.restore();
    fill(g, '#8a8172', 0, 184, w, 20);
    for (const [x, m] of [[196, 80], [280, 110], [394, 112]]) {
      fill(g, '#eef0fa', x, 194, m, 54);
      for (let i = 0; i < 5; i++) fill(g, '#33343a', x + 8, 202 + i * 9, m * (0.3 + ((i * 7) % 4) * 0.1), 3);
    }
    fill(g, '#d9a552', 0, 250, w, 130);
    for (const y of [286, 330]) {
      fill(g, '#17181b', 190, y, 322, 5);
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3 + ((i * 5) % 3); j++) fill(g, j % 2 ? '#b98f5c' : '#a87e4c', 198 + i * 35, y - 6 - j * 6, 28, 5);
    }
    fill(g, '#9ba0a4', 190, 340, 322, 40);
    for (const x of [262, 430]) {
      person(g, x, 520, 250, '#1a1a1c');
    }
    fill(g, '#17181b', 20, 236, 96, 220); // the drinks
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) fill(g, ['#c22a22', '#2f6f3a', '#e8a02c', '#d9e6ee'][(i + j) % 4], 28 + i * 11, 256 + j * 48, 7, 34);
    fill(g, '#f6f4ef', 130, 396, w - 130, 9);
    fill(g, '#ffbf55', 130, 405, w - 130, 7);
    fill(g, '#cfae78', 130, 412, w - 130, 84);
    g.fillStyle = '#b8965f';
    for (let x = 130; x < w; x += 9) g.fillRect(x, 412, 2, 84);
    fill(g, '#c8a03a', 300, 430, 52, 34);
    fill(g, '#3d3c3b', 0, 496, w, 16);
    fill(g, '#e3cfa6', 262, 400, w - 262, 8); // the board along the window, its stools
    for (const x of [300, 362, 424, 486]) {
      round(g, x - 20, 420, 40, 9, 4, '#141416');
      fill(g, '#141416', x - 15, 428, 4, 76);
      fill(g, '#141416', x + 11, 428, 4, 76);
    }
  });
  rooms.add('jewels', 512, 512, (g, w, h) => {
    shell(g, w, h, '#f3d9d6', '#f7e9e4', '#d9c2ba');
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 4; i++) {
        const [x, y] = [22 + i * 124, 110 + j * 128];
        round(g, x, y, 96, 96, 8, '#fffaf5');
        g.strokeStyle = (i + j) % 2 ? '#c9a24a' : '#a9b0b8';
        g.lineWidth = 5;
        g.beginPath();
        g.arc(x + 48, y + 44, 24, 0, Math.PI * 2);
        g.stroke();
        for (let k = 0; k < 6; k++) round(g, x + 44 + Math.cos(k) * 24, y + 40 + Math.sin(k) * 24, 9, 9, 4, ['#e58aa0', '#c9a24a', '#8fb6d8'][k % 3]);
      }
    }
    mullions(g, w, h, 4, 2, '#2a2a2c');
  });

  // ---- what plays on the screens: every screen steps through its own strip of frames ----
  const shows = new Sheet(2048, 1024);
  const PW = 320;
  const PH = 544;
  const pylon: ((g: Ctx, w: number, h: number) => void)[] = [
    (g, w, h) => {
      const c = g.createLinearGradient(0, 0, w, h);
      c.addColorStop(0, '#d6d8dc');
      c.addColorStop(1, '#5d626b');
      fill(g, c, 0, 0, w, h);
      cat(g, 60, 70, 190, 270, '#15161a');
      type(g, 'PUMA LAS VEGAS', `bold $ ${SANS}`, '#ffffff', 28, 380, w - 56, 46);
      type(g, 'BLVD', `$ ${HEAVY}`, '#ffffff', 108, 462, 104, 30);
    },
    (g, w, h) => {
      fill(g, '#15161a', 0, 0, w, h);
      for (let i = 0; i < 7; i++) type(g, 'BLVD', `$ ${HEAVY}`, i % 2 ? '#ffffff' : '#e8622a', 24, 22 + i * 73, w - 48, 56);
    },
    (g, w, h) => {
      const c = g.createLinearGradient(0, 0, 0, h);
      c.addColorStop(0, '#f2a03d');
      c.addColorStop(0.55, '#c8407a');
      c.addColorStop(1, '#3b1a6e');
      fill(g, c, 0, 0, w, h);
      g.fillStyle = '#ffe9a8';
      g.beginPath();
      g.arc(w / 2, 220, 74, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1c1030';
      [40, 70, 54, 96, 62, 110, 48, 84].forEach((t, i) => g.fillRect(i * 40, 330 - t, 38, t + 220));
      type(g, 'THE OVERLOOK', `bold $ ${SANS}`, '#ffffff', 26, 384, w - 52, 38);
      type(g, 'THIRD FLOOR. OPEN AIR.', `bold $ ${SANS}`, '#ffffff', 40, 446, w - 80, 20);
    },
    (g, w, h) => {
      fill(g, '#c8102e', 0, 0, w, h);
      cat(g, 40, 90, 240, 330, '#ffffff');
      type(g, 'FOREVER FASTER', `bold $ ${SANS}`, '#ffffff', 34, 460, w - 68, 34);
    },
    (g, w, h) => {
      fill(g, '#f3efe6', 0, 0, w, h);
      type(g, 'SHOP', `$ ${HEAVY}`, '#15161a', 30, 70, w - 60, 84);
      type(g, 'EAT', `$ ${HEAVY}`, '#d8432e', 30, 196, w - 60, 84);
      type(g, 'PLAY', `$ ${HEAVY}`, '#1f58b0', 30, 322, w - 60, 84);
      type(g, 'BLVD LAS VEGAS', `bold $ ${SANS}`, '#15161a', 50, 460, w - 100, 26);
    },
    (g, w, h) => {
      const c = g.createRadialGradient(w / 2, 250, 20, w / 2, 250, 330);
      c.addColorStop(0, '#53e0c8');
      c.addColorStop(1, '#0c2b4a');
      fill(g, c, 0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.75)';
      g.lineWidth = 7;
      for (let i = 1; i < 6; i++) {
        g.beginPath();
        g.ellipse(w / 2, 250, i * 46, i * 18, 0, 0, Math.PI * 2);
        g.stroke();
      }
      type(g, 'LIVE MUSIC', `bold $ ${SANS}`, '#ffffff', 34, 396, w - 68, 44);
      type(g, 'ON THE ROOF', `bold $ ${SANS}`, '#ffffff', 64, 462, w - 128, 26);
    },
  ];
  pylon.forEach((p, i) => shows.add(`pylon${i}`, PW, PH, p));
  const wide: [string, string, string, string][] = [['#ffffff', '#15161a', 'adidas', 'bars'], ['#0c47c8', '#ffffff', 'ORIGINALS', 'bars'], ['#15161a', '#ffffff', 'YOU GOT THIS', 'bars'], ['#d9e021', '#15161a', 'LAS VEGAS', 'bars']];
  wide.forEach(([bg, fg, word], i) =>
    shows.add(`adidas${i}`, 420, 234, (g, w, h) => {
      fill(g, bg, 0, 0, w, h);
      bars(g, 40, 58, 118, fg);
      type(g, word, `bold $ ${SANS}`, fg, 190, 96, 200, i ? 38 : 60);
    }),
  );
  for (let i = 0; i < 2; i++) {
    shows.add(`hm${i}`, 128, 234, (g, w, h) => {
      const c = g.createLinearGradient(0, 0, 0, h);
      c.addColorStop(0, ['#a9cdf0', '#f3d9c4'][i]);
      c.addColorStop(1, ['#dbe9f5', '#e9a9a0'][i]);
      fill(g, c, 0, 0, w, h);
      person(g, w * 0.5, h - 4, h * 0.82, ['#28384f', '#7a2438'][i]);
      type(g, 'H&M', `italic bold $ ${SANS}`, '#d0111f', 36, 14, 56, 34);
    });
  }
  for (let i = 0; i < 4; i++) {
    shows.add(`lulu${i}`, 420, 234, (g, w, h) => {
      const c = g.createLinearGradient(0, 0, w, h);
      c.addColorStop(0, ['#d9d3e6', '#f0c7bd', '#c4dbe8', '#e9e4dc'][i]);
      c.addColorStop(1, ['#a9a3c4', '#d98f94', '#8fb2cf', '#c9b9a8'][i]);
      fill(g, c, 0, 0, w, h);
      if (i % 2) [120, 210, 300].forEach((x, k) => person(g, x, h - 8, 190, ['#3a2f4a', '#7a2438', '#2a3a44'][k]));
      else arch(g, w / 2, h / 2, 74, 'rgba(255,255,255,0.92)');
      g.fillStyle = 'rgba(40,40,60,0.12)'; // the mesh the lamps sit in
      for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
    });
  }
  const signsMap = s.paint(b);
  const roomsMap = rooms.paint(b);
  const showsMap = shows.paint(b);
  const strip = (k: string, n: number) => Array.from({ length: n }, (_, i) => shows.spots[`${k}${i}`]);
  return {
    signs: signsMap,
    spot: s.spots,
    rooms: roomsMap,
    room: rooms.spots as Art['room'],
    shows: showsMap,
    show: { pylon: strip('pylon', 6), adidas: strip('adidas', 4), lulu: strip('lulu', 4), hm: strip('hm', 2) },
  };
}
