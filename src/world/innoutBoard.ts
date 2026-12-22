// The pictures of the real-size In-N-Outs: the menu over the counter (drawn from innoutMenu.ts, so it says what the counter charges), the palm tile, the neon script.
import type * as THREE from 'three';
import { BOARD, COMBOS, DRINKS } from './innoutMenu';
import { canvasTex } from './southKit';

const RED = '#c4161c';
const TYPE = '"Arial Narrow", Arial, sans-serif';

function price(ctx: CanvasRenderingContext2D, cents: number, right: number, y: number, size: number): void {
  const [d, c] = (cents / 100).toFixed(2).split('.');
  ctx.textAlign = 'right';
  ctx.font = `bold ${size * 0.58}px ${TYPE}`;
  ctx.fillText(c, right, y - size * 0.3);
  const w = ctx.measureText(c).width;
  ctx.fillRect(right - w, y - size * 0.2, w, size * 0.05);
  ctx.font = `bold ${size}px ${TYPE}`;
  ctx.fillText(`$${d}`, right - w - size * 0.05, y);
}

function palm(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, lean = 0.22): void {
  ctx.save();
  ctx.strokeStyle = RED;
  ctx.lineCap = 'round';
  ctx.lineWidth = h * 0.09;
  const tx = x + h * lean;
  const ty = y - h * 0.72;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x, y - h * 0.45, tx, ty);
  ctx.stroke();
  ctx.lineWidth = h * 0.11;
  for (const [dx, dy] of [
    [-0.36, 0.2],
    [-0.34, -0.02],
    [-0.1, -0.2],
    [0.2, -0.16],
    [0.36, 0.04],
    [0.3, 0.24],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + dx * h * 0.5, ty + dy * h - h * 0.12, tx + dx * h, ty + dy * h);
    ctx.stroke();
  }
  ctx.restore();
}

/** The big board, 2 x 1: burgers, fries, shakes, drinks. */
export function menuBoard(): THREE.CanvasTexture {
  return canvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f7f4ee';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = RED;
    ctx.fillRect(0, h - 56, w, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic bold 32px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Made when you order it. Prices before tax.', w / 2, h - 18);
    ctx.fillStyle = RED;
    BOARD.slice(0, 5).forEach((it, i) => {
      const y = 82 + i * 84;
      ctx.textAlign = 'left';
      ctx.font = `bold ${i ? 58 : 66}px ${TYPE}`;
      ctx.fillText((it.name === 'Shake' ? 'Shakes' : it.name).toUpperCase(), 36, y, 400);
      price(ctx, it.cents!, 608, y, 60);
    });
    ctx.strokeStyle = RED;
    ctx.lineWidth = 5;
    ctx.strokeRect(652, 30, 338, 398);
    ctx.textAlign = 'left';
    ctx.font = `bold 36px ${TYPE}`;
    ['COLA', 'ROOT BEER', 'LEMON-LIME', 'LEMONADE', 'ICED TEA'].forEach((t, i) => ctx.fillText(t, 676, 78 + i * 42));
    DRINKS.forEach(([size, cents], i) => {
      const x = 676 + (i % 2) * 160;
      const y = 322 + Math.floor(i / 2) * 70;
      ctx.textAlign = 'left';
      ctx.font = `bold 32px ${TYPE}`;
      ctx.fillText(size, x, y);
      price(ctx, cents, x + 142, y, 32);
    });
  });
}

/** A burger, fries and a cup, drawn small. */
function meal(ctx: CanvasRenderingContext2D, x: number, y: number, patties: number, cheese: boolean): void {
  const shape = (pts: ReadonlyArray<readonly [number, number]>): void => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#8f8678';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [dx, dy] of pts) ctx.lineTo(x + dx, y + dy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  shape([[34, -100], [84, -100], [77, -20], [41, -20]]); // the cup
  ctx.fillStyle = RED;
  ctx.fillRect(x + 37, y - 84, 44, 4);
  ctx.fillRect(x + 40, y - 36, 38, 4);
  for (let i = 0; i < 3; i++) palm(ctx, x + 47 + i * 12, y - 40, 32, 0.1);
  ctx.fillStyle = '#efbf4a'; // the fries
  for (let i = 0; i < 15; i++) ctx.fillRect(x + 28 + i * 5, y - 40 - ((i * 7) % 16), 4, 34);
  shape([[22, -22], [108, -22], [98, 0], [32, 0]]);
  // the burger, from the bottom bun up
  let at = y;
  const layer = (color: string, wide: number, tall: number, round = 3): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - wide / 2 - 22, at - tall, wide, tall, round);
    ctx.fill();
    at -= tall;
  };
  layer('#d39a45', 90, 15, 6);
  layer('#c23a28', 90, 5);
  layer('#6fae3c', 100, 7);
  for (let i = 0; i < patties; i++) {
    layer('#4b2713', 94, 11, 4);
    if (cheese) layer('#ffc72e', 98, 5);
  }
  layer('#d99f4a', 92, 34, 26);
}

/** The combos, 3 x 2: 1, 2, 3. */
export function comboBoard(): THREE.CanvasTexture {
  return canvasTex(768, 512, (ctx, w, h) => {
    ctx.fillStyle = RED;
    ctx.fillRect(0, 0, w, h);
    COMBOS.forEach((it, i) => {
      const y = 16 + i * 163;
      ctx.fillStyle = '#f7f4ee';
      ctx.fillRect(16, y, w - 32, 152);
      ctx.fillStyle = RED;
      ctx.beginPath();
      for (const [px, py] of [[16, 0], [96, 0], [138, 76], [96, 152], [16, 152]]) ctx.lineTo(px, y + py);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `bold 104px ${TYPE}`;
      ctx.fillText(String(i + 1), 66, y + 112);
      meal(ctx, 232, y + 124, it.meal!.burger!, i < 2);
      ctx.fillStyle = '#26190f';
      ctx.textAlign = 'left';
      ctx.font = `bold 36px ${TYPE}`;
      ctx.fillText(it.name.slice(3).split(',')[0], 352, y + 62, 230);
      ctx.font = `28px ${TYPE}`;
      ctx.fillText('fries and a medium drink', 352, y + 104, 230);
      ctx.fillStyle = RED;
      price(ctx, it.cents!, w - 34, y + 98, 56);
    });
  });
}

/** One wall tile's worth of the palm band, 20 cm wide and 40 cm tall; it repeats along the wall. */
export function palmTile(): THREE.CanvasTexture {
  return canvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f3f2ee';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = RED;
    ctx.fillRect(0, 44, w, 9);
    ctx.fillRect(0, h - 53, w, 9);
    ctx.fillRect(0, h - 86, w, 5);
    palm(ctx, w * 0.42, h - 84, 112);
    ctx.fillStyle = 'rgba(120,120,115,0.45)';
    ctx.fillRect(0, 0, 2, h);
    ctx.fillRect(0, 0, w, 2);
  });
}

/** White wall tile, 1 m of it. */
export function whiteTile(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w) => {
    ctx.fillStyle = '#f1f0ec';
    ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = 'rgba(130,130,124,0.45)';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect((i * w) / 5, 0, 2, w);
      ctx.fillRect(0, (i * w) / 5, w, 2);
    }
  });
}

/** Floor tile laid as a check, 1.2 m of it (four by four). */
export function floorTile(a: string, b: string, grout: string): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w) => {
    const s = w / 4;
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 ? a : b;
        ctx.fillRect(x * s, y * s, s, s);
        ctx.strokeStyle = grout;
        ctx.lineWidth = 3;
        ctx.strokeRect(x * s, y * s, s, s);
      }
  });
}

/** The yellow neon script on the tile over the counter, 3 x 1. */
export function neonScript(): THREE.CanvasTexture {
  return canvasTex(768, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d9d8d3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,120,115,0.5)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 64) ctx.strokeRect(x, -2, 64, h + 4);
    for (let y = 0; y < h; y += 64) ctx.strokeRect(-2, y, w + 4, 64);
    ctx.textAlign = 'center';
    ctx.font = '400 100px "Segoe Script", "Brush Script MT", cursive';
    ctx.shadowColor = '#ffc400';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffd21f';
    for (let twice = 0; twice < 2; twice++) {
      ctx.fillText('Quality', w / 2, 108, w - 380);
      ctx.fillText('you can taste', w / 2, 212, w - 60);
    }
    ctx.shadowColor = '#ff2a4a';
    ctx.fillStyle = '#ff3b57';
    ctx.fillRect(50, 74, 110, 9);
    ctx.fillRect(w - 160, 74, 110, 9);
  });
}
