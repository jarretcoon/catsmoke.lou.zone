/** Every word inside the Sphere: one painted sheet, one mesh. The show's title for the screen is a sheet of its own (one channel, soft-edged). */
import * as THREE from 'three';
import type { DistrictBuilder } from '../../../streaming/districtBuilder.ts';
import { ATRIUM_HALF, BRIDGE, COUNTERS, FLIGHTS, PORTALS, PORTAL_H, R, WALL_IN, Y, DOORS, DOOR_H } from './plan.ts';

const W = 2048;
const H = 1280;
const FONT = 'Arial, Helvetica, sans-serif';

/** What each bar and desk is called and lists on its board. */
export const NAMES: Record<string, { name: string; list: readonly string[] }> = {
  'box-office': { name: 'BOX OFFICE', list: ['Tonight: Nine Lives', 'Every hour, on the hour', 'Any seat is a good seat'] },
  'lobby-bar': { name: 'PLAZA BAR', list: ['Iced tea', 'Lemonade', 'Pretzel'] },
  store: { name: 'SPHERE STORE', list: [] },
  'atrium-bar': { name: 'ATRIUM BAR', list: ['Blue Dome', 'Zero Gravity', 'Popcorn'] },
  'west-bar': { name: 'BITES 101', list: ['Hot dog', 'Nachos', 'Soft drinks'] },
  'east-bar': { name: 'BITES 110', list: ['Chicken tenders', 'Fries', 'Soft drinks'] },
  'west-200': { name: 'ORBIT BAR', list: ['Blue Dome', 'Draft beer', 'Pretzel'] },
  'east-200': { name: 'SLICE 211', list: ['Cheese slice', 'Pepperoni slice', 'Lemonade'] },
  'west-300': { name: 'EQUATOR BAR', list: ['Draft beer', 'Zero Gravity', 'Nachos'] },
  'east-300': { name: 'TACOS 311', list: ['Tacos', 'Churros', 'Agua fresca'] },
  'gallery-bar': { name: 'TOP SHELF', list: ['Draft beer', 'Popcorn', 'Iced tea'] },
};
const SECTIONS: ReadonlyArray<[number, readonly string[]]> = [
  [Y.l2, ['101 102', '103 104', '105 106', '107 108', '109 110']],
  [Y.l4, ['201 202', '203 204', '205 206 207', '208 209', '210 211']],
  [Y.l6, ['301 302', '303 304', '305 306 307', '308 309', '310 311']],
  [Y.l7, ['403', '404 405', '406', '407 408', '409']],
];

export function buildSigns(b: DistrictBuilder): { mesh: THREE.Mesh; title: THREE.Texture } {
  const canvas = b.res.canvas(W, H);
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#05070c';
  g.fillRect(0, 0, W, H);
  g.textBaseline = 'middle';
  let x = 0;
  let y = 0;
  let row = 0;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  /** Room on the sheet for a picture w by h pixels, painted by `paint` with its corner at (0, 0). */
  const room = (w: number, h: number, paint: (w: number, h: number) => void): [number, number, number, number] => {
    if (x + w > W) {
      x = 0;
      y += row + 4;
      row = 0;
    }
    if (y + h > H) throw new Error('Sphere signs: the sheet is full');
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    paint(w, h);
    g.restore();
    const at: [number, number, number, number] = [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H];
    x += w + 4;
    row = Math.max(row, h);
    return at;
  };
  /** Hangs it: middle at (t, y, s), facing along the bearing `face` (0 is out from the atrium's middle; add pi to face the axis). */
  const hang = (at: readonly number[], t: number, yy: number, s: number, w: number, h: number, face: number): void => {
    const nx = -Math.sin(face);
    const nz = Math.cos(face);
    const base = pos.length / 3;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const a = (i - 0.5) * w;
      pos.push(-t + nz * a, yy + (j - 0.5) * h, s - nx * a);
      uv.push(i ? at[2] : at[0], j ? at[3] : at[1]);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const plate = (text: string, w: number, h: number, size: number, o: { fg?: string; bg?: string; sub?: string; align?: CanvasTextAlign } = {}): [number, number, number, number] =>
    room(w, h, () => {
      g.fillStyle = o.bg ?? '#070b16';
      g.fillRect(0, 0, w, h);
      g.fillStyle = o.fg ?? '#e8f4ff';
      g.textAlign = o.align ?? 'center';
      g.font = `700 ${size}px ${FONT}`;
      const tx = o.align === 'left' ? h * 0.3 : w / 2;
      g.fillText(text, tx, o.sub ? h * 0.38 : h * 0.53, w * 0.94);
      if (!o.sub) return;
      g.fillStyle = '#7fc4ff';
      g.font = `400 ${size * 0.52}px ${FONT}`;
      g.fillText(o.sub, tx, h * 0.78, w * 0.94);
    });
  const P = (r: number, phi: number): [number, number] => [Math.sin(phi) * r, Math.cos(phi) * r];

  // the portals: SECTIONS over each opening, seen from the gallery; the way out, seen from the seats
  const backs = new Map<number, number>([[Y.l2, R.back2], [Y.l4, R.back4], [Y.l6, R.back6], [Y.l7, R.back7]]);
  for (const [floor, names] of SECTIONS)
    names.forEach((n, i) => {
      const [t, s] = P(backs.get(floor)! + 0.2, PORTALS[i]);
      hang(plate(n, 248, 60, 40), t, floor + PORTAL_H + 0.62, s, 2.7, 0.65, PORTALS[i]);
    });

  // over the moving stairs, and the names of the entries over the doors, seen from the lobby
  const up = plate('\u2191  ATRIUM AND ALL SECTIONS', 620, 60, 36);
  const on = plate('\u2191  200, 300 AND 400 SECTIONS', 620, 60, 36);
  const top = plate('\u2191  300 AND 400 SECTIONS', 520, 60, 36);
  const last = plate('\u2191  400 SECTIONS', 400, 60, 36);
  for (const f of FLIGHTS) {
    const o = Math.sign(f.t0 - f.t1);
    const at = f.id === 'atrium' ? on : f.id === 'high' ? top : f.id === 'gallery' ? last : up;
    const w = f.id === 'gallery' ? 2.9 : f.id === 'high' ? 3.7 : 4.4;
    hang(at, f.t0 + o * 0.4, f.y0 + 3.35, (f.s0 + f.s1) / 2, w, 0.43, o > 0 ? Math.PI / 2 : -Math.PI / 2);
  }
  for (const d of DOORS) {
    const [t, s] = P(WALL_IN - 0.06, d.phi);
    hang(plate(d.sign.replace('ENTRY', 'EXIT TO THE PLAZA'), 640, 56, 32), t, DOOR_H + 0.55, s, 5.6, 0.49, d.phi + Math.PI);
  }
  {
    const [t, s] = P(R.front - 0.08, BRIDGE.phi);
    hang(plate('BRIDGE', 260, 60, 38), t, Y.l2 + BRIDGE.h + 0.45, s, 2.4, 0.55, BRIDGE.phi + Math.PI);
  }

  // the bars and desks: the name in light, and the boards
  for (const c of COUNTERS) {
    const n = NAMES[c.id];
    const back = c.r + c.d / 2 + (c.id === 'box-office' ? 1.2 : c.id === 'store' ? 0.8 : 1.15);
    const [t, s] = P(back, c.phi);
    hang(plate(n.name, 420, 62, 44, { fg: '#bfe6ff', bg: '#081022' }), t, c.y + 3.35, s, 3.9, 0.58, c.phi + Math.PI);
    if (!n.list.length) continue;
    const board = room(300, 128, (w, h) => {
      g.fillStyle = '#0a0f1c';
      g.fillRect(0, 0, w, h);
      g.textAlign = 'left';
      n.list.forEach((line, i) => {
        g.fillStyle = i % 2 ? '#ffd9a0' : '#f4f8ff';
        g.font = `600 25px ${FONT}`;
        g.fillText(line, 16, 24 + i * 40, w - 28);
      });
    });
    for (const k of [-1, 1]) {
      const [bt, bs] = P(back, c.phi + (k * c.w * 0.32) / back);
      hang(board, bt, c.y + 2.78, bs, 1.7, 0.72, c.phi + Math.PI);
    }
  }

  // the big sign between the columns, both ways: the house's name over tonight's
  const big = room(760, 420, (w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#050b20');
    sky.addColorStop(1, '#101a4a');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = `800 120px ${FONT}`;
    g.fillText('SPHERE', w / 2, 84, w * 0.9);
    g.fillStyle = '#ffd34d';
    g.font = `800 104px ${FONT}`;
    g.fillText('NINE LIVES', w / 2, 228, w * 0.92);
    g.fillStyle = '#8fe8ff';
    g.font = `500 40px ${FONT}`;
    g.fillText("A CAT'S NIGHT OVER LAS VEGAS", w / 2, 314, w * 0.9);
    g.fillText('TONIGHT', w / 2, 372, w * 0.9);
  });
  for (const turn of [0, Math.PI]) hang(big, 0, 17.6, 67.9 + (turn ? -0.12 : 0.12), 11.4, 6.3, turn);
  // the round picture on the side wall of the atrium
  const round = room(320, 320, (w) => {
    g.fillStyle = '#04060c';
    g.fillRect(0, 0, w, w);
    const c = g.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w / 2);
    c.addColorStop(0, '#ffd34d');
    c.addColorStop(0.45, '#d8761c');
    c.addColorStop(1, '#3a1404');
    g.fillStyle = c;
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.49, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#060302';
    g.beginPath();
    g.ellipse(w / 2, w / 2, w * 0.07, w * 0.33, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath();
    g.arc(w * 0.38, w * 0.32, w * 0.05, 0, Math.PI * 2);
    g.fill();
  });
  for (const k of [-1, 1]) {
    const [t, s] = P(66.6, k * ATRIUM_HALF);
    hang(round, t - k * 0.12, 21, s - 0.1, 6.4, 6.4, k * ATRIUM_HALF - (k * Math.PI) / 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const tex = b.res.texture(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = b.res.material(new THREE.MeshBasicMaterial({ map: tex, fog: false }));
  mat.color.setScalar(1.25);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'signs';

  const tc = b.res.canvas(1024, 256);
  const q = tc.getContext('2d')!;
  q.fillStyle = '#000';
  q.fillRect(0, 0, 1024, 256);
  q.fillStyle = '#fff';
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.font = `800 150px ${FONT}`;
  q.fillText('NINE LIVES', 512, 100, 960);
  q.font = `500 46px ${FONT}`;
  q.fillText("A CAT'S NIGHT OVER LAS VEGAS", 512, 214, 960);
  const title = b.res.texture(new THREE.CanvasTexture(tc));
  title.colorSpace = THREE.NoColorSpace;
  title.wrapS = title.wrapT = THREE.ClampToEdgeWrapping;
  return { mesh, title };
}
