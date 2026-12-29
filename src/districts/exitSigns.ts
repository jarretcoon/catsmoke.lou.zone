// The green signs over the freeways (exitSignPlan.ts has where, and what they say): a galvanized post on the far side of the shoulder with an arm out over the right lanes, the board as the
// state paints it (the exit's number on a tab, the roads on their shields, the places, how far), and beside the road the shields and the speed limit. One sheet of pictures a block of streets.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import { Merger } from '../world/southKit.ts';
import { BOARD, SMALL } from './exitSignPlan.ts';
import type { GuideSign } from './exitSignPlan.ts';
import { adopt } from './s1Welcome.ts';

type Ctx = CanvasRenderingContext2D;
const GREEN = '#0b6b3f', WHITE = '#f4f6f2';
/** A big board's picture, its tab on top; a small one takes a quarter of its width. */
const W = 512, H = 320, TAB = 58;
const FACE = '"Arial Narrow", "Roboto Condensed", "Liberation Sans Narrow", Arial, sans-serif';

/** A road's number on its own shield, `s` high, its left edge at x; gives back how wide it is. */
export function paintShield(g: Ctx, ref: string, x: number, y: number, s: number): number {
  const [, kind = '', no = ''] = /^(\D+?) ?(\d+)/.exec(ref) ?? [];
  const wide = s * (no.length > 2 ? 1.2 : 1);
  const m = x + wide / 2;
  const crest = (k: number): void => {
    const [l, r, t, b] = [m - (wide / 2) * k, m + (wide / 2) * k, y + (s / 2) * (1 - k), y + s - (s / 2) * (1 - k)];
    g.beginPath();
    g.moveTo(l + (r - l) * 0.12, t);
    g.quadraticCurveTo(m - (r - l) * 0.2, t + s * 0.1, m, t + s * 0.02);
    g.quadraticCurveTo(m + (r - l) * 0.2, t + s * 0.1, r - (r - l) * 0.12, t);
    g.quadraticCurveTo(r + (r - l) * 0.06, t + (b - t) * 0.45, r - (r - l) * 0.1, t + (b - t) * 0.72);
    g.quadraticCurveTo(m + (r - l) * 0.2, b - (b - t) * 0.05, m, b);
    g.quadraticCurveTo(m - (r - l) * 0.2, b - (b - t) * 0.05, l + (r - l) * 0.1, t + (b - t) * 0.72);
    g.quadraticCurveTo(l - (r - l) * 0.06, t + (b - t) * 0.45, l + (r - l) * 0.12, t);
    g.closePath();
  };
  const number = (colour: string, at: number, size: number): void => {
    g.fillStyle = colour;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `bold ${Math.round(size)}px ${FACE}`;
    g.fillText(no, m, at, wide * 0.8);
  };
  if (kind.startsWith('I')) {
    g.fillStyle = WHITE;
    crest(1);
    g.fill();
    g.save();
    crest(0.9);
    g.clip();
    g.fillStyle = '#1f4b9b';
    g.fillRect(x, y, wide, s);
    g.fillStyle = '#b3282d';
    g.fillRect(x, y, wide, s * 0.27);
    g.fillStyle = WHITE;
    g.fillRect(x, y + s * 0.27, wide, s * 0.035);
    g.restore();
    number(WHITE, y + s * 0.59, s * 0.5);
  } else if (kind.startsWith('US')) {
    g.fillStyle = '#111111';
    g.fillRect(x, y, wide, s);
    g.fillStyle = WHITE;
    crest(0.88);
    g.fill();
    number('#111111', y + s * 0.5, s * 0.55);
  } else if (kind.startsWith('CC')) {
    // the county's own: a blue pentagon with yellow on it
    const five = (k: number): void => {
      const q = [[-0.36, 0.5], [-0.5, -0.12], [0, -0.5], [0.5, -0.12], [0.36, 0.5]] as const;
      g.beginPath();
      q.forEach(([u, v], i) => (i ? g.lineTo(m + u * wide * k, y + s / 2 + v * s * k) : g.moveTo(m + u * wide * k, y + s / 2 + v * s * k)));
      g.closePath();
    };
    g.fillStyle = '#f2c31b';
    five(1);
    g.fill();
    g.fillStyle = '#1b3f8b';
    five(0.9);
    g.fill();
    number('#f2c31b', y + s * 0.56, s * 0.44);
  } else {
    // Nevada's: the state in white on black
    g.fillStyle = '#111111';
    g.fillRect(x, y, wide, s);
    g.fillStyle = WHITE;
    g.beginPath();
    for (const [u, v] of [[0.14, 0.08], [0.86, 0.08], [0.86, 0.72], [0.8, 0.94], [0.14, 0.5]] as const) g.lineTo(x + u * wide, y + v * s);
    g.closePath();
    g.fill();
    number('#111111', y + s * 0.34, s * 0.42);
  }
  return wide;
}

function arrow(g: Ctx, x: number, y: number, s: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(Math.PI / 4);
  g.fillStyle = WHITE;
  g.fillRect(-s * 0.1, -s * 0.2, s * 0.2, s * 0.72);
  g.beginPath();
  g.moveTo(0, -s * 0.56);
  g.lineTo(s * 0.36, -s * 0.08);
  g.lineTo(-s * 0.36, -s * 0.08);
  g.closePath();
  g.fill();
  g.restore();
}

/** A road as the map says it, "I 15 North": its number, and which way. */
const heads = (ref: string): [string, string] => {
  const [, road = ref, way = ''] = /^(\S+ ?\d+\S*)\s*(.*)$/.exec(ref) ?? [];
  return [road, way.toUpperCase()];
};

/** One sign's picture into the box with its corner at the middle of the sheet's own (0, 0). */
export function paintGuide(g: Ctx, s: GuideSign): void {
  g.textBaseline = 'middle';
  const panel = (x: number, y: number, w: number, h: number, r: number, colour: string, line: string, edge = 5): void => {
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
    g.strokeStyle = line;
    g.lineWidth = edge;
    g.beginPath();
    g.roundRect(x + edge + 2, y + edge + 2, w - 2 * edge - 4, h - 2 * edge - 4, Math.max(2, r - edge));
    g.stroke();
  };
  if (s.kind === 'speed') {
    panel(2, 60, W / 4 - 4, 160, 10, '#f6f6f2', '#111111', 3);
    g.fillStyle = '#111111';
    g.textAlign = 'center';
    g.font = `bold 25px ${FACE}`;
    g.fillText('SPEED', W / 8, 90, 100);
    g.fillText('LIMIT', W / 8, 116, 100);
    g.font = `bold 74px ${FACE}`;
    g.fillText(s.lines[0], W / 8, 172, 100);
    return;
  }
  if (s.kind === 'shield') {
    const inter = s.refs[0].startsWith('I');
    panel(12, 44, W / 4 - 24, 40, 6, inter ? '#1f4b9b' : s.refs[0].startsWith('CC') ? '#1b3f8b' : '#f6f6f2', inter || s.refs[0].startsWith('CC') ? WHITE : '#111111', 2);
    g.fillStyle = inter || s.refs[0].startsWith('CC') ? WHITE : '#111111';
    g.textAlign = 'center';
    g.font = `bold 26px ${FACE}`;
    g.fillText(s.lines[0], W / 8, 65, 92);
    const wide = 116 * (/\d{3}/.test(s.refs[0]) ? 1.05 : 1);
    paintShield(g, s.refs[0], W / 8 - wide / 2, 96, /\d{3}/.test(s.refs[0]) ? wide / 1.2 : wide);
    return;
  }
  if (s.kind === 'gore') {
    panel(2, 60, W / 4 - 4, 170, 10, GREEN, WHITE, 4);
    g.fillStyle = WHITE;
    g.textAlign = 'center';
    g.font = `bold 38px ${FACE}`;
    g.fillText('EXIT', W / 8, 94, 104);
    if (s.no) {
      g.font = `bold 46px ${FACE}`;
      g.fillText(s.no, W / 8, 140, 104);
    }
    arrow(g, W / 8, s.no ? 192 : 166, s.no ? 50 : 80);
    return;
  }
  // the number on its tab, over the board's right end
  if (s.no) {
    panel(W - 186, 2, 182, TAB + 8, 12, GREEN, WHITE, 4);
    g.fillStyle = WHITE;
    g.textAlign = 'center';
    g.font = `bold 36px ${FACE}`;
    g.fillText(`EXIT ${s.no}`, W - 95, TAB / 2 + 5, 158);
  }
  panel(2, TAB, W - 4, H - TAB - 2, 20, GREEN, WHITE);
  const room = H - TAB - 34;
  const foot = s.kind === 'board' ? 52 : 0;
  const refs = s.refs.map(heads);
  const lines = s.lines.slice(0, refs.length ? 2 : 3);
  const top = refs.length ? Math.min(96, room - foot - lines.length * 46) : 0;
  const each = Math.min(72, lines.length ? (room - foot - top) / lines.length : 0);
  let y = TAB + 17 + (room - foot - top - each * lines.length) / 2;
  if (refs.length) {
    // the shields side by side, each with its direction
    const size = top - 12;
    g.font = `bold ${Math.round(size * 0.46)}px ${FACE}`;
    const wides = refs.map(([road, way]) => size * (/\d{3}/.test(road) ? 1.2 : 1) + (way ? 10 + Math.min(130, g.measureText(way).width) : 0));
    let x = (W - wides.reduce((a, b) => a + b, 0) - 26 * (refs.length - 1)) / 2;
    refs.forEach(([road, way], i) => {
      const wide = paintShield(g, road, x, y + 4, size);
      g.fillStyle = WHITE;
      g.textAlign = 'left';
      g.font = `bold ${Math.round(size * 0.46)}px ${FACE}`;
      if (way) g.fillText(way, x + wide + 10, y + 4 + size / 2, 130);
      x += wides[i] + 26;
    });
    y += top;
  }
  g.textAlign = 'center';
  g.fillStyle = WHITE;
  for (const line of lines) {
    g.font = `bold ${Math.round(Math.min(58, each * 0.86))}px ${FACE}`;
    g.fillText(line, s.kind === 'at' ? W / 2 - 30 : W / 2, y + each / 2 + 2, s.kind === 'at' ? W - 130 : W - 50);
    y += each;
  }
  if (s.kind === 'at') arrow(g, W - 56, H - 62, 78);
  else {
    g.font = `bold 44px ${FACE}`;
    g.fillText(s.tail, W / 2, H - 46, W - 60);
  }
}

const small = (s: GuideSign): boolean => s.kind !== 'board' && s.kind !== 'at';

export function* hangGuides(b: DistrictBuilder, signs: readonly GuideSign[]): Generator<string, void, void> {
  // the sheet: two big ones a row, eight small ones
  const big = signs.filter((s) => !small(s)), little = signs.filter(small);
  const rows = Math.ceil(big.length / 2) + Math.ceil(little.length / 8);
  const canvas = b.res.canvas(2 * W, rows * H);
  const g = canvas.getContext('2d') as Ctx;
  const cells = new Map<GuideSign, [number, number, number]>();
  big.forEach((s, i) => cells.set(s, [(i % 2) * W, Math.floor(i / 2) * H, W]));
  little.forEach((s, i) => cells.set(s, [(i % 8) * (W / 4), (Math.ceil(big.length / 2) + Math.floor(i / 8)) * H, W / 4]));
  for (const [s, [x, y]] of cells) {
    g.save();
    g.translate(x, y);
    paintGuide(g, s);
    g.restore();
  }
  paintNow(g);
  yield 'freeway signs painted';
  const map = b.res.texture(new THREE.CanvasTexture(canvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const face = b.res.material(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.55, alphaTest: 0.5 }));
  b.nightGlow(face, 0, 0.42);
  const zinc = b.res.material(new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.5, metalness: 0.55 }));
  const mg = new Merger();
  for (const s of signs) {
    const [cx, cy, cw] = cells.get(s)!;
    const size = small(s) ? SMALL : BOARD;
    const yaw = Math.atan2(-s.d[0], -s.d[1]);
    // the picture's middle: out from the post toward the drivers' left
    const [lx, lz] = [s.d[1], -s.d[0]];
    const [px, pz] = [s.x + lx * s.out, s.z + lz * s.out];
    const lift = small(s) ? 0.09 : 0.42; // (in front of its post)
    const quad = new THREE.PlaneGeometry(size.w, small(s) ? size.w * (H / (W / 4)) : size.h);
    const uv = quad.getAttribute('uv');
    for (let i = 0; i < 4; i++) uv.setXY(i, (cx + 1.5 + uv.getX(i) * (cw - 3)) / canvas.width, 1 - (cy + 1.5 + (1 - uv.getY(i)) * (H - 3)) / canvas.height);
    mg.at(face, quad, px - s.d[0] * lift, s.at, pz - s.d[1] * lift, yaw);
    if (small(s)) {
      const top = s.at + (s.kind === 'shield' ? 0.6 : 0.95);
      mg.box(zinc, s.x, (s.y + top) / 2, s.z, 0.09, top - s.y, 0.09, yaw);
      // the back of the plate
      const [h, mid] = s.kind === 'shield' ? [1.2, -0.02] : [1.85, 0.1];
      mg.box(zinc, px - s.d[0] * 0.06, s.at + mid, pz - s.d[1] * 0.06, size.w * (s.kind === 'shield' ? 0.6 : 0.9), h, 0.03, yaw);
      b.collider(s.x - 0.1, s.x + 0.1, s.z - 0.1, s.z + 0.1, s.y, top, true);
      continue;
    }
    const plate = size.h * ((H - TAB) / H), low = s.at - size.h / 2;
    mg.box(zinc, px - s.d[0] * (lift - 0.05), low + plate / 2, pz - s.d[1] * (lift - 0.05), size.w - 0.1, plate - 0.1, 0.06, yaw);
    if (s.no) mg.box(zinc, px - s.d[0] * (lift - 0.05) - lx * (size.w / 2 - 1.18), low + plate + (size.h - plate) / 2 - 0.05, pz - s.d[1] * (lift - 0.05) - lz * (size.w / 2 - 1.18), 2.1, size.h - plate, 0.06, yaw);
    const high = low + plate * 0.86;
    mg.beam(zinc, new THREE.Vector3(s.x, s.y, s.z), new THREE.Vector3(s.x, high + 0.5, s.z), 0.3, 10, 0.24, true);
    // two arms from the post to the board's far end
    const far = s.out + Math.sign(s.out || 1) * (size.w / 2 - 0.4);
    for (const y of [high, low + plate * 0.24]) mg.beam(zinc, new THREE.Vector3(s.x, y, s.z), new THREE.Vector3(s.x + lx * far, y, s.z + lz * far), 0.17, 8, 0.12, true);
    for (let i = 0; i < 4; i++) {
      const o = (i / 3 - 0.5) * (size.w - 1.2);
      mg.box(zinc, px + lx * o - s.d[0] * (lift - 0.12), low + plate / 2, pz + lz * o - s.d[1] * (lift - 0.12), 0.1, plate - 0.3, 0.12, yaw);
    }
    b.collider(s.x - 0.35, s.x + 0.35, s.z - 0.35, s.z + 0.35, s.y, high + 0.5, true);
    mg.box(zinc, s.x, s.y + 0.15, s.z, 0.95, 0.3, 0.95, yaw);
  }
  const meshes = yield* mg.flushing(b);
  adopt(b, meshes);
  yield 'freeway signs';
}
