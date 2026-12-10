// The tower-skin painter (albedo + lit-rooms map), moved here from world/textures.ts so a worker can run it (paint/worker.ts): it draws on whatever
// 2D context it is given, from the spec and its seed alone, and imports nothing of the page. Rules for src/paint/* (checks/unit/paint.test.mjs):
// no window, document, clock or Math.random; imports only its own folder and `Color` from three; the only fonts are the ones the test lists.
import { Color } from 'three';
import { rng } from './rng.ts';
import type { Ctx2D } from './types.ts';

export interface FacadeSpec {
  wall: string;
  mullion: string;
  glass: string;
  lit: string;
  cols: number;
  rows: number;
  /** 0 = punched windows, 1 = ribbon glass bands, 2 = full curtain wall */
  style?: 0 | 1 | 2;
  seed?: number;
}

interface WinRect {
  x: number;
  y: number;
  w: number;
  h: number;
  col: number;
  row: number;
}

export function facadeLayout(S: number, cols: number, rows: number, style: number): WinRect[] {
  const cw = S / cols;
  const rh = S / rows;
  const out: WinRect[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (style === 2) out.push({ x: col * cw + 1, y: row * rh + rh * 0.2, w: cw - 2, h: rh * 0.8 - 1, col, row });
      else if (style === 1) out.push({ x: col * cw, y: row * rh + rh * 0.3, w: cw, h: rh * 0.62, col, row });
      else out.push({ x: col * cw + cw * 0.2, y: row * rh + rh * 0.24, w: cw * 0.6, h: rh * 0.58, col, row });
    }
  }
  return out;
}

/** Paint a tower skin: the albedo into `ctx` (S x S) and the lit-rooms map into `ectx` (ES x ES). The same pixels every time (the dice are seeded here). */
export function paintFacade(spec: FacadeSpec, S: number, ES: number, ctx: Ctx2D, ectx: Ctx2D): void {
  ectx.scale(ES / S, ES / S);
  const seed = spec.seed ?? 7;
  const style = spec.style ?? 0;
  const R = rng(seed * 7919 + spec.cols * 31 + spec.rows * 131);
  const cw = S / spec.cols;
  const rh = S / spec.rows;
  const wallC = new Color(spec.wall);
  const glassC = new Color(spec.glass);
  const mullC = new Color(spec.mullion);
  const tmp = new Color();
  const hex = (col: Color) => `#${col.getHexString()}`;

  // Wall with weathering
  ctx.fillStyle = style === 2 ? hex(glassC.clone().multiplyScalar(0.85)) : spec.wall;
  ctx.fillRect(0, 0, S, S);
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, S, S);
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(R() * S, R() * S, 2, 2);
  }
  if (style !== 2) {
    for (let i = 0; i < 26; i++) {
      const x = R() * S;
      const g = ctx.createLinearGradient(0, 0, 0, S);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(R(), `rgba(20,16,12,${0.03 + R() * 0.05})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 2 + R() * 6, S);
    }
  }

  // Floor bands / spandrels
  const bandLight = R() < 0.5;
  for (let row = 0; row < spec.rows; row++) {
    const y = row * rh;
    if (style === 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, S, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(0, y + 2, S, 1);
    } else if (style === 1) {
      tmp.copy(wallC).multiplyScalar(bandLight ? 1.12 : 0.86);
      ctx.fillStyle = hex(tmp);
      ctx.fillRect(0, y, S, rh * 0.3);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, y, S, 1.5);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(0, y + rh * 0.3 - 1.5, S, 1.5);
    } else {
      // opaque spandrel glass at each slab
      tmp.copy(glassC).multiplyScalar(0.55);
      ctx.fillStyle = hex(tmp);
      ctx.fillRect(0, y, S, rh * 0.2);
    }
  }
  // Pilasters between punched windows
  if (style === 0) {
    for (let col = 0; col < spec.cols; col++) {
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(col * cw, 0, cw * 0.08, S);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(col * cw + cw * 0.92, 0, cw * 0.08, S);
    }
  }

  // Windows
  const litShare = 0.3 + R() * 0.3;
  const warm = new Color(spec.lit);
  for (const w of facadeLayout(S, spec.cols, spec.rows, style)) {
    // Glass: per-pane tint jitter + sky reflection (lighter at the top)
    tmp.copy(glassC).multiplyScalar(0.86 + R() * 0.28);
    const g = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
    g.addColorStop(0, hex(tmp.clone().lerp(new Color(0xc8d8e8), style === 2 ? 0.28 : 0.18)));
    g.addColorStop(1, hex(tmp.clone().multiplyScalar(0.8)));
    ctx.fillStyle = g;
    ctx.fillRect(w.x, w.y, w.w, w.h);

    // Curtains, furniture and lamps live in the facade shader (rooms behind the glass, see facadeShader.ts);
    // the textures only say which rooms are lit and in what colour, so near and far views agree.
    const lit = R() < litShare;
    if (lit) {
      const k = R();
      let col: Color;
      let bright = 0.65 + R() * 0.35;
      if (k < 0.55) col = warm.clone().offsetHSL((R() - 0.5) * 0.03, 0, (R() - 0.5) * 0.1);
      else if (k < 0.78) col = new Color(0xe8eeff);
      else if (k < 0.9) {
        col = warm.clone();
        bright *= 0.45;
      } else if (k < 0.96) col = new Color(0x5a8cff);
      else col = new Color(0xff9a6a);
      col.multiplyScalar(bright);
      if (k >= 0.9 && k < 0.96) {
        // TV glow: blue flicker gradient from the bottom of the room
        const tg = ectx.createLinearGradient(0, w.y + w.h, 0, w.y);
        tg.addColorStop(0, hex(col));
        tg.addColorStop(1, hex(col.clone().multiplyScalar(0.35)));
        ectx.fillStyle = tg;
      } else {
        // Ceiling-lit room: brighter at the top
        const lg = ectx.createLinearGradient(0, w.y, 0, w.y + w.h);
        lg.addColorStop(0, hex(col));
        lg.addColorStop(1, hex(col.clone().multiplyScalar(0.55)));
        ectx.fillStyle = lg;
      }
      ectx.fillRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);
    }
    // Frame, centre mullion, sill
    ctx.strokeStyle = hex(mullC.clone().multiplyScalar(0.8));
    ctx.lineWidth = 1;
    ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
    if (w.w > 18) {
      ctx.fillStyle = spec.mullion;
      const n = style === 1 ? 2 : 1;
      for (let k = 1; k <= n; k++) ctx.fillRect(w.x + (w.w * k) / (n + 1) - 1, w.y, 2, w.h);
    }
    if (style === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(w.x - 1, w.y + w.h, w.w + 2, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(w.x, w.y, w.w, 2);
    }
  }
  // Curtain-wall mullion grid + ribbon mullions
  if (style !== 0) {
    ctx.fillStyle = spec.mullion;
    for (let col = 0; col <= spec.cols; col++) ctx.fillRect(col * cw - 1.5, 0, 3, S);
    for (let row = 0; row <= spec.rows; row++) ctx.fillRect(0, row * rh + rh * 0.2 - 1, S, 2);
  }
}
