import * as THREE from 'three';
import { clippedBall, palmCrown } from './clippedGreen.ts';
import { bottle } from './barBottles';
import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, Kit, additiveMat, glassMat, glowMat, kitDoor, kitSeat, usableDoor, vcMat, type GateBox, type PeopleLists } from './interiorKit';
import { canvasTex, fitText, mapGlow, mapLit, prng, uvScale, uvTo, type Px } from './themedKit';
import { fixtureSpotLocal } from './walkinFixtures';

/*
 * Shared pieces for the build-5 walk-ins (Wynn, Encore, Harrah's, Palazzo, Treasure Island, Mandalay
 * Bay): a hall shell for lobbies and atriums that connect to a casino floor, a sign sheet (one canvas
 * per property for every storefront, bar and wayfinding sign), floors with tiled canvas patterns,
 * flowers and planting, bars with stools and back bars, and boutique storefronts. Everything that is
 * dressing goes into a lazily built, door-gated group (themedKit's lazyInterior), so none of it costs
 * a draw call from the street.
 */

export type Side = 'north' | 'south' | 'east' | 'west';
export interface Door {
  side: Side;
  at: number;
  width: number;
  /** Door height (lintel), default 4.6. */
  h?: number;
}

export interface HallSpec {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
  wall: THREE.Material;
  doors: Door[];
  /** Sides with no wall at all (the hall opens straight into a neighbour). */
  open?: Side[];
  roof?: THREE.Material;
  /** Wall thickness (default 1.2). */
  t?: number;
  /** Leave the roof off (the caller builds its own, e.g. round a skylight). */
  noRoof?: boolean;
}

/** Walls (with door gaps and lintels), the roof slab and the colliders for a lobby / atrium / arcade box. */
export function hallShell(b: WorldBuilder, s: HallSpec): GateBox {
  const t = s.t ?? 1.2;
  const sides: Side[] = ['north', 'south', 'east', 'west'];
  for (const side of sides) {
    if (s.open?.includes(side)) continue;
    const alongZ = side === 'east' || side === 'west';
    const lo = alongZ ? s.z0 : s.x0;
    const hi = alongZ ? s.z1 : s.x1;
    const fixed = side === 'east' ? s.x1 : side === 'west' ? s.x0 : side === 'north' ? s.z0 : s.z1;
    const ds = s.doors.filter((d) => d.side === side).sort((a, c) => a.at - c.at);
    let cur = lo;
    const seg = (a: number, c: number, y0: number, y1: number) => {
      if (c - a < 0.05) return;
      if (alongZ) b.box(fixed, y0, (a + c) / 2, t, y1 - y0, c - a, s.wall, true, true);
      else b.box((a + c) / 2, y0, fixed, c - a, y1 - y0, t, s.wall, true, true);
    };
    for (const d of ds) {
      const g0 = d.at - d.width / 2;
      const g1 = d.at + d.width / 2;
      // a doorway: Lou stands outside it (the wall's outward normal) and has to be able to walk through
      const nx = side === 'east' ? 1 : side === 'west' ? -1 : 0;
      const nz = side === 'south' ? 1 : side === 'north' ? -1 : 0;
      usableDoor(alongZ ? fixed : d.at, alongZ ? d.at : fixed, nx, nz, 0, t / 2 + 1.5, t / 2 + 2);
      seg(cur, g0, 0, s.h);
      seg(g0, g1, d.h ?? 4.6, s.h);
      cur = g1;
    }
    seg(cur, hi, 0, s.h);
  }
  if (!s.noRoof) b.box((s.x0 + s.x1) / 2, s.h, (s.z0 + s.z1) / 2, s.x1 - s.x0 + t, 0.6, s.z1 - s.z0 + t, s.roof ?? s.wall, false, true);
  return gateOf(s.x0, s.x1, s.z0, s.z1, s.h, [...s.doors, ...(s.open ?? []).map((side) => ({ side, at: side === 'east' || side === 'west' ? (s.z0 + s.z1) / 2 : (s.x0 + s.x1) / 2, width: side === 'east' || side === 'west' ? s.z1 - s.z0 : s.x1 - s.x0 }))]);
}

/** A gate box for a rectangle with doors on its sides. */
export function gateOf(x0: number, x1: number, z0: number, z1: number, h: number, doors: Array<{ side: Side; at: number; width: number }>): GateBox {
  return {
    minX: x0,
    maxX: x1,
    minZ: z0,
    maxZ: z1,
    height: h,
    doors: doors.map((e) =>
      e.side === 'east'
        ? { x: x1, z: e.at, nx: 1, nz: 0, half: e.width / 2 }
        : e.side === 'west'
          ? { x: x0, z: e.at, nx: -1, nz: 0, half: e.width / 2 }
          : e.side === 'north'
            ? { x: e.at, z: z0, nx: 0, nz: -1, half: e.width / 2 }
            : { x: e.at, z: z1, nx: 0, nz: 1, half: e.width / 2 }
    ),
  };
}

const dblCache = new Map<string, THREE.MeshStandardMaterial>();
/** Vertex-coloured, double-sided (parasols, fabric, open shades seen from below). */
export function vcDouble(rough = 0.7, metal = 0): THREE.MeshStandardMaterial {
  const key = `${rough}|${metal}`;
  let m = dblCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, side: THREE.DoubleSide });
    dblCache.set(key, m);
  }
  return m;
}

let _glowDbl: THREE.MeshBasicMaterial | null = null;
/** Unlit vertex-coloured, double-sided (skylight vaults, lamp shades seen from inside). */
export function glowDouble(): THREE.MeshBasicMaterial {
  return (_glowDbl ??= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

/**
 * A barrel vault along z (springing at y0, crown y0 + r): a skylight glow surface and a lattice of
 * ribs (arcs every `step` m and longitudinal ribs), like the Wynn/Encore Esplanade ceilings.
 */
export function latticeVault(k: Kit, x: number, z0: number, z1: number, y0: number, r: number, sky: number, rib: number, step = 0.9): void {
  const L = z1 - z0;
  const zc = (z0 + z1) / 2;
  const g = new THREE.CylinderGeometry(r, r, L, 20, 1, true, Math.PI / 2, Math.PI);
  g.rotateX(Math.PI / 2);
  k.add(g, glowDouble(), sky, x, y0, zc);
  for (let z = z0 + step / 2; z < z1; z += step) {
    const a = new THREE.TorusGeometry(r - 0.03, 0.035, 4, 18, Math.PI);
    k.add(a, vcMat(0.6, 0.1), rib, x, y0, z);
  }
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI;
    k.box(vcMat(0.6, 0.1), rib, x + Math.cos(a) * (r - 0.04), y0 + Math.sin(a) * (r - 0.04), zc, 0.05, 0.05, L, 0, 0, a);
  }
}

/** An open parasol hanging upside-up: canopy cone, ribs, pole and finial (Parasol Up / Down). */
export function parasol(k: Kit, x: number, y: number, z: number, r: number, color: number, tilt = 0, ry = 0): void {
  k.at(x, y, z, ry, () => {
    const c = new THREE.ConeGeometry(r, r * 0.38, 12, 1, true);
    c.rotateZ(tilt);
    k.add(c, vcDouble(0.8), color, 0, 0, 0);
    // scalloped trim ring
    const ring = new THREE.TorusGeometry(r * 0.99, 0.03, 4, 24);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, -r * 0.19, 0);
    ring.rotateZ(tilt);
    k.add(ring, vcMat(0.6), 0xf4ead8, 0, 0, 0);
    const pole = new THREE.CylinderGeometry(0.025, 0.025, r * 1.1, 5);
    pole.translate(0, -r * 0.4, 0);
    pole.rotateZ(tilt);
    k.add(pole, vcMat(0.4, 0.6), 0xd8c8a0, 0, 0, 0);
  });
}

// ---------------------------------------------------------------- sign sheet
/**
 * One canvas for every sign in a property: `add` reserves a rect and remembers how to paint it; the
 * texture is painted once on first use. Shelf-packed, rows as tall as their tallest sign.
 */
export class SignSheet {
  private x = 0;
  private y = 0;
  private row = 0;
  private readonly jobs: Array<[Px, (ctx: CanvasRenderingContext2D, w: number, h: number) => void]> = [];
  private tex: THREE.CanvasTexture | null = null;
  constructor(readonly size: [number, number] = [1024, 1024]) {}
  add(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): Px {
    if (this.x + w > this.size[0]) {
      this.x = 0;
      this.y += this.row + 2;
      this.row = 0;
    }
    const r: Px = [this.x, this.y, w, h];
    this.x += w + 2;
    this.row = Math.max(this.row, h);
    if (this.y + h > this.size[1]) console.warn(`SignSheet overflow: ${this.size[0]}x${this.size[1]} sheet needs ${this.y + h} rows for a ${w}x${h} sign`);
    this.jobs.push([r, draw]);
    return r;
  }
  /** A plain text sign: background, border and fitted text (optionally a second, smaller line). */
  text(w: number, h: number, s: string, fg: string, bg: string, family = 'Georgia, "Times New Roman", serif', sub?: string, border?: string): Px {
    const r = this.add(w, h, (ctx, pw, ph) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, pw, ph);
      if (border) {
        ctx.strokeStyle = border;
        ctx.lineWidth = Math.max(2, ph * 0.05);
        ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, pw - ctx.lineWidth * 2, ph - ctx.lineWidth * 2);
      }
      ctx.fillStyle = fg;
      fitText(ctx, s, pw / 2, ph * (sub ? 0.4 : 0.5), ph * (sub ? 0.5 : 0.62), pw * 0.88, family, 'bold');
    });
    // (the second line is a job of its own: another weight of the letters, another wait for the browser)
    if (sub)
      this.jobs.push([r, (ctx, pw, ph) => {
        ctx.fillStyle = fg;
        fitText(ctx, sub, pw / 2, ph * 0.78, ph * 0.2, pw * 0.88, family, 'normal');
      }]);
    return r;
  }
  private sign(ctx: CanvasRenderingContext2D, [r, draw]: SignSheet['jobs'][number]): void {
    ctx.save();
    ctx.translate(r[0], r[1]);
    ctx.beginPath();
    ctx.rect(0, 0, r[2], r[3]);
    ctx.clip();
    draw(ctx, r[2], r[3]);
    ctx.restore();
  }
  texture(painted?: HTMLCanvasElement): THREE.CanvasTexture {
    return (this.tex ??= canvasTex(this.size[0], this.size[1], (ctx) => this.jobs.forEach((j) => this.sign(ctx, j)), false, painted));
  }
  /** Paints the sheet one sign a step (the first text in a font takes the browser a while). Nothing may be added after it. */
  *painting(): Generator<string> {
    if (this.tex || !this.jobs.length) return;
    const c = document.createElement('canvas');
    [c.width, c.height] = this.size;
    const ctx = c.getContext('2d')!;
    for (const j of this.jobs) {
      this.sign(ctx, j);
      yield 'sign';
    }
    this.texture(c);
  }
  glow(): THREE.MeshBasicMaterial {
    return mapGlow(this.texture());
  }
  lit(rough = 0.7): THREE.MeshStandardMaterial {
    return mapLit(this.texture(), rough);
  }
  /** A quad facing +z (local), mapped to `r`. */
  quad(k: Kit, r: Px, x: number, y: number, z: number, w: number, h: number, ry = 0, tint = 0xffffff, lit = false): void {
    const g = new THREE.PlaneGeometry(w, h);
    uvTo(g, r, this.size);
    k.add(g, lit ? this.lit() : this.glow(), tint, x, y, z, ry);
  }
}

// ---------------------------------------------------------------- floors
/** A floor rectangle with a tiling canvas texture (repeats every `tile` metres). */
export function floorRect(k: Kit, m: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number, tile: number, tint = 0xffffff): void {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2);
  uvScale(g, (x1 - x0) / tile, (z1 - z0) / tile);
  k.add(g, m, tint, (x0 + x1) / 2, y, (z0 + z1) / 2);
}
/** A ceiling rectangle (facing down) with a tiling canvas texture. */
export function ceilRect(k: Kit, m: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number, tile: number, tint = 0xffffff): void {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(Math.PI / 2);
  uvScale(g, (x1 - x0) / tile, (z1 - z0) / tile);
  k.add(g, m, tint, (x0 + x1) / 2, y, (z0 + z1) / 2);
}

/** Marble: a pale stone with soft veins, seamless. */
export function paintMarble(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, vein: string, seed: number, veins = 14): void {
  const rnd = prng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(rnd() * w, rnd() * h, 3, 3);
  }
  ctx.strokeStyle = vein;
  ctx.lineCap = 'round';
  for (let i = 0; i < veins; i++) {
    let x = rnd() * w;
    let y = rnd() * h;
    ctx.globalAlpha = 0.1 + rnd() * 0.25;
    ctx.lineWidth = 0.6 + rnd() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const a = rnd() * Math.PI * 2;
    for (let s = 0; s < 14; s++) {
      x += Math.cos(a + (rnd() - 0.5) * 1.4) * w * 0.05;
      y += Math.sin(a + (rnd() - 0.5) * 1.4) * h * 0.05;
      ctx.lineTo(((x % w) + w) % w, ((y % h) + h) % h);
      if (x < 0 || x > w || y < 0 || y > h) {
        x = ((x % w) + w) % w;
        y = ((y % h) + h) % h;
        ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** A five-petal flower (mosaic-style: tesserae dots inside the petals). */
export function paintFlower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, centre: string, rot = 0, petals = 5, edge?: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (let i = 0; i < petals; i++) {
    ctx.rotate((Math.PI * 2) / petals);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.34, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fillStyle = petal;
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = Math.max(1, r * 0.08);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = centre;
  ctx.fill();
  ctx.restore();
}

/** A butterfly (Encore's motif): swept upper wings, rounded lower wings, eye spots, body and antennae. */
export function paintButterfly(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, wing: string, edge: string, rot = 0, lower?: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.strokeStyle = edge;
  for (const s of [-1, 1]) {
    // upper wing
    ctx.beginPath();
    ctx.moveTo(0, -0.05 * r);
    ctx.bezierCurveTo(s * 0.3 * r, -0.85 * r, s * 1.05 * r, -1.0 * r, s * 1.0 * r, -0.42 * r);
    ctx.bezierCurveTo(s * 0.95 * r, -0.08 * r, s * 0.45 * r, 0.04 * r, 0, 0.04 * r);
    ctx.fillStyle = wing;
    ctx.fill();
    ctx.stroke();
    // lower wing
    ctx.beginPath();
    ctx.moveTo(0, 0.04 * r);
    ctx.bezierCurveTo(s * 0.62 * r, 0.02 * r, s * 0.82 * r, 0.55 * r, s * 0.45 * r, 0.75 * r);
    ctx.bezierCurveTo(s * 0.25 * r, 0.86 * r, s * 0.06 * r, 0.5 * r, 0, 0.16 * r);
    ctx.fillStyle = lower ?? wing;
    ctx.fill();
    ctx.stroke();
    // veins
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s * 0.8 * r, -0.62 * r);
    ctx.moveTo(0, 0);
    ctx.lineTo(s * 0.85 * r, -0.25 * r);
    ctx.moveTo(0, 0.08 * r);
    ctx.lineTo(s * 0.5 * r, 0.55 * r);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // eye spot + margin dots
    ctx.fillStyle = '#fff4dc';
    ctx.beginPath();
    ctx.arc(s * 0.62 * r, -0.5 * r, 0.13 * r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.arc(s * 0.62 * r, -0.5 * r, 0.06 * r, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(s * (0.92 - i * 0.04) * r, (-0.72 + i * 0.2) * r, 0.045 * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.ellipse(0, 0.12 * r, r * 0.06, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -0.25 * r);
  ctx.quadraticCurveTo(-0.12 * r, -0.55 * r, -0.25 * r, -0.62 * r);
  ctx.moveTo(0, -0.25 * r);
  ctx.quadraticCurveTo(0.12 * r, -0.55 * r, 0.25 * r, -0.62 * r);
  ctx.stroke();
  ctx.restore();
}

/** Draw `fn` at (x, y) and its wrapped copies so a tile stays seamless. */
export function wrapDraw(w: number, h: number, x: number, y: number, r: number, fn: (x: number, y: number) => void): void {
  for (const ox of [-w, 0, w])
    for (const oy of [-h, 0, h]) {
      const px = x + ox;
      const py = y + oy;
      if (px + r < 0 || px - r > w || py + r < 0 || py - r > h) continue;
      fn(px, py);
    }
}

/** Wool pile noise over a carpet tile. */
export function pile(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, n = 9000): void {
  const rnd = prng(seed);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
  }
}

// ---------------------------------------------------------------- planting
const FLOWER_TEX = new Map<string, THREE.CanvasTexture>();
/** A dense flower-bed texture: blossoms of the given colours over dark leaves. */
export function flowerTex(colors: string[], leaf = '#2a5a2a', seed = 3): THREE.CanvasTexture {
  const key = colors.join(',') + leaf + seed;
  let t = FLOWER_TEX.get(key);
  if (!t) {
    t = canvasTex(
      256,
      256,
      (ctx, w, h) => {
        const rnd = prng(seed);
        ctx.fillStyle = leaf;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) {
          ctx.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(120,180,90,0.2)';
          const x = rnd() * w;
          const y = rnd() * h;
          wrapDraw(w, h, x, y, 8, (px, py) => {
            ctx.beginPath();
            ctx.ellipse(px, py, 7, 3.5, rnd() * 3, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        for (let i = 0; i < 150; i++) {
          const c = colors[Math.floor(rnd() * colors.length)];
          const x = rnd() * w;
          const y = rnd() * h;
          const r = 6 + rnd() * 7;
          wrapDraw(w, h, x, y, r, (px, py) => paintFlower(ctx, px, py, r, c, '#f8e070', rnd() * 3, 5 + Math.floor(rnd() * 2)));
        }
      },
      true
    );
    FLOWER_TEX.set(key, t);
  }
  return t;
}

/** A flower sphere (Wynn's hanging balls, topiary heads): a textured sphere plus a ring of blossoms. */
export function flowerBall(k: Kit, x: number, y: number, z: number, r: number, tex: THREE.CanvasTexture): void {
  const g = new THREE.SphereGeometry(r, 14, 10);
  uvScale(g, Math.max(1, Math.round(r * 2)), Math.max(1, Math.round(r)));
  k.add(g, mapLit(tex, 0.85), 0xffffff, x, y, z);
}

/** A planter box (stone rim) packed with flowers. */
export function flowerBed(k: Kit, x: number, z: number, w: number, d: number, tex: THREE.CanvasTexture, rim = 0xe8dcc4, hRim = 0.55): void {
  k.box(vcMat(0.7), rim, x, hRim / 2, z, w, hRim, d);
  k.box(vcMat(0.6), rim, x, hRim + 0.03, z, w + 0.1, 0.06, d + 0.1);
  const g = new THREE.BoxGeometry(w - 0.16, 0.4, d - 0.16);
  uvScale(g, Math.max(1, w / 1.2), Math.max(1, d / 1.2));
  k.add(g, mapLit(tex, 0.85), 0xffffff, x, hRim + 0.12, z);
  // a few mounded heads so it isn't a flat slab
  const rnd = prng(Math.round(x * 13 + z * 7));
  const n = Math.max(2, Math.round((w * d) / 1.2));
  for (let i = 0; i < n; i++) {
    const sx = x + (rnd() - 0.5) * (w - 0.5);
    const sz = z + (rnd() - 0.5) * (d - 0.5);
    const rr = 0.22 + rnd() * 0.18;
    const s = new THREE.SphereGeometry(rr, 8, 6);
    s.scale(1, 0.7, 1);
    k.add(s, mapLit(tex, 0.85), 0xffffff, sx, hRim + 0.3, sz);
  }
}

/** Potted ficus-style tree: urn, trunk, a cluster of leafy balls. */
export function pottedTree(k: Kit, x: number, z: number, h: number, urn = 0xd8c8a8, leaf = 0x2e6a32): void {
  k.cyl(vcMat(0.6, 0.1), urn, x, 0.45, z, 0.55, 0.4, 0.9, 14);
  k.cyl(vcMat(0.5, 0.3), urn, x, 0.92, z, 0.62, 0.62, 0.08, 14);
  k.cyl(vcMat(0.9), 0x5a4030, x, 0.9 + h * 0.3, z, 0.06, 0.09, h * 0.6, 6);
  const rnd = prng(Math.round(x * 17 + z * 3));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const rr = 0.5 + rnd() * 0.25;
    k.painted(clippedBall(rr, 80, 0.2, i + 1, i % 2 ? leaf : 0x3a7a3a, 1), vcMat(0.85), x + Math.cos(a) * 0.5, 0.9 + h * 0.6 + rnd() * 0.6, z + Math.sin(a) * 0.5);
  }
  k.painted(clippedBall(0.7, 120, 0.2, 9, leaf, 1), vcMat(0.85), x, 0.9 + h * 0.85, z);
}

/** A palm in a pot (for tropical rooms): trunk + drooping fronds. */
export function pottedPalm(k: Kit, x: number, z: number, h: number, pot = 0x8a6a4a): void {
  k.cyl(vcMat(0.7), pot, x, 0.4, z, 0.5, 0.38, 0.8, 12);
  const trunk = 0x8a6a48;
  for (let i = 0; i < 6; i++) k.cyl(vcMat(0.9), i % 2 ? trunk : 0x7a5a3a, x, 0.8 + (i + 0.5) * (h / 6), z, 0.11, 0.13, h / 6, 7);
  k.cyl(vcMat(0.95), 0x3a2a1c, x, 0.805, z, 0.44, 0.44, 0.02, 12);
  k.painted(palmCrown(Math.min(2, 0.95 + h * 0.28), 15, 1 + (Math.abs(Math.round(x * 7 + z * 3)) % 17)), vcMat(0.8), x, 0.8 + h, z);
}

// ---------------------------------------------------------------- bars and shops
/**
 * A free-standing island bar (round or rectangular), bartenders inside, stools and seated guests all
 * round. Returns the stool ring radius so the caller can put the shop spot just outside it.
 */
export function islandBar(k: Kit, x: number, z: number, w: number, d: number, look: { top: number; front: number; trim: number; stool: number; glow: number; bartender: [number, number] }, ppl: PeopleLists, seed: number, round = false): void {
  const rnd = prng(seed);
  if (round) {
    const r = w / 2;
    const ring = (rr: number, h: number, y: number, c: number, m: THREE.Material) => {
      const g = new THREE.CylinderGeometry(rr, rr, h, 28, 1, true);
      k.add(g, m, c, x, y, z);
    };
    ring(r, 1.05, 0.525, look.front, vcMat(0.5));
    ring(r - 0.05, 1.05, 0.525, look.front, vcMat(0.5));
    const top = new THREE.RingGeometry(r - 0.55, r + 0.2, 28);
    top.rotateX(-Math.PI / 2);
    k.add(top, vcMat(0.2, 0.3), look.top, x, 1.1, z);
    const glow = new THREE.TorusGeometry(r + 0.02, 0.025, 4, 28);
    glow.rotateX(Math.PI / 2);
    k.add(glow, glowMat(), look.glow, x, 0.08, z);
    // back-bar tower in the middle
    k.cyl(vcMat(0.4, 0.4), look.trim, x, 1.3, z, 0.7, 0.8, 2.6, 16);
    for (const y of [1.3, 1.75, 2.2]) {
      const gg = new THREE.TorusGeometry(0.78, 0.02, 4, 18);
      gg.rotateX(Math.PI / 2);
      k.add(gg, glowMat(), look.glow, x, y, z);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const c = [0x3aa85a, 0xc8783a, 0xe8d8a8, 0x6ab8e8, 0xc8203a, 0xf2c23a, 0x8a5a2a][Math.floor(rnd() * 7)];
        bottle(k, c, x + Math.cos(a) * 0.86, y + 0.17, z + Math.sin(a) * 0.86, 0.32);
      }
    }
    const n = Math.floor((Math.PI * 2 * (r + 0.6)) / 0.85);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const sx = x + Math.cos(a) * (r + 0.55);
      const sz = z + Math.sin(a) * (r + 0.55);
      k.cyl(vcMat(0.3, 0.8), 0xb8a070, sx, 0.4, sz, 0.035, 0.05, 0.8, 6);
      k.cyl(vcMat(0.6), look.stool, sx, 0.82, sz, 0.22, 0.2, 0.1, 10);
      kitSeat(k, 'stool', sx, sz, 0.87, [x, z]); // faces the bar
      if (rnd() < 0.45) ppl.seated.push({ x: sx, y: 0.15, z: sz, rot: Math.atan2(x - sx, z - sz), shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
    }
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI + 0.6;
      ppl.standing.push({ x: x + Math.cos(a) * (r - 0.35), z: z + Math.sin(a) * (r - 0.35), rot: Math.atan2(Math.cos(a), Math.sin(a)), shirt: look.bartender[0], vest: look.bartender[1] });
    }
    return;
  }
  // rectangular: counter ring (open middle) with a back-bar island
  const t = 0.6;
  for (const [cx, cz, cw, cd] of [
    [x, z - d / 2 + t / 2, w, t],
    [x, z + d / 2 - t / 2, w, t],
    [x - w / 2 + t / 2, z, t, d - t * 2],
    [x + w / 2 - t / 2, z, t, d - t * 2],
  ]) {
    k.box(vcMat(0.5), look.front, cx, 0.53, cz, cw, 1.05, cd);
    k.box(vcMat(0.2, 0.3), look.top, cx, 1.1, cz, cw + 0.2, 0.06, cd + 0.2);
  }
  const deep = Math.max(0.5, d - 2.6); // (of a narrow bar too, so its bottles stand on the shelf and not in it)
  k.box(vcMat(0.4, 0.4), look.trim, x, 1.2, z, Math.max(0.6, w - 2.6), 2.4, deep);
  for (const y of [1.3, 1.8]) {
    for (let i = 0; i < Math.floor((w - 2.6) / 0.18); i++) {
      const bx = x - (w - 2.6) / 2 + 0.1 + i * 0.18;
      const c = [0x3aa85a, 0xc8783a, 0xe8d8a8, 0x6ab8e8, 0xc8203a, 0xf2c23a][Math.floor(rnd() * 6)];
      for (const s of [-1, 1]) bottle(k, c, bx, y + 0.16, z + s * (deep / 2 + 0.05), 0.31);
    }
    k.box(glowMat(), look.glow, x, y, z, w - 2.5, 0.02, deep + 0.1);
  }
  for (let sx = x - w / 2 + 0.6; sx < x + w / 2 - 0.3; sx += 0.85) {
    for (const s of [-1, 1]) {
      const sz = z + s * (d / 2 + 0.5);
      k.cyl(vcMat(0.3, 0.8), 0xb8a070, sx, 0.4, sz, 0.035, 0.05, 0.8, 6);
      k.cyl(vcMat(0.6), look.stool, sx, 0.82, sz, 0.22, 0.2, 0.1, 10);
      kitSeat(k, 'stool', sx, sz, 0.87, [sx, z]); // faces the bar
      if (rnd() < 0.45) ppl.seated.push({ x: sx, y: 0.15, z: sz, rot: s > 0 ? Math.PI : 0, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
    }
  }
  ppl.standing.push({ x: x - w / 4, z: z - d / 2 + 1.0, rot: Math.PI, shirt: look.bartender[0], vest: look.bartender[1] });
  ppl.standing.push({ x: x + w / 4, z: z + d / 2 - 1.0, rot: 0, shirt: look.bartender[0], vest: look.bartender[1] });
}

/** The shop behind a storefront's door (storefrontCatalogs.ts storeShop): F one metre out from the glass opens this catalog. */
export interface StoreShop {
  b: WorldBuilder;
  catalog: string;
  label: string;
  hint: string;
}

/** One thing on a shop's shelf, a foot high at most: a mug, a box, a cap, a bottle, a cat of plush, folded shirts, a ball of glass. `thin`: for a window hardly deeper than a hand. */
export function trinket(k: Kit, goods: readonly number[], wood: number, i: number, u: number, y: number, n: number, thin = false): void {
  const c = goods[(i * 5 + (i >> 2)) % goods.length];
  const d = goods[(i * 3 + 1) % goods.length];
  switch ((i * 7 + (i >> 3)) % 7) {
    case 0: k.cyl(vcMat(0.35), c, u, y + 0.07, n, 0.055, 0.05, 0.14, 10); k.add(new THREE.TorusGeometry(0.04, 0.011, 5, 10), vcMat(0.35), c, u + 0.07, y + 0.07, n); break;
    case 1: k.box(vcMat(0.7), c, u, y + 0.11, n, 0.2, 0.22, 0.12, thin ? 0 : 0.12); k.box(vcMat(0.7), 0xf0e8d6, u + 0.008, y + 0.12, n + 0.056, 0.13, 0.09, 0.02, thin ? 0 : 0.12); break;
    case 2:
      if (thin) { k.box(vcMat(0.6), wood, u, y + 0.12, n, 0.2, 0.24, 0.03); k.box(vcMat(0.6), c, u, y + 0.12, n + 0.017, 0.16, 0.2, 0.01); k.box(vcMat(0.6), d, u, y + 0.075, n + 0.024, 0.16, 0.07, 0.01); break; } // (a picture: a cap's peak would go through the glass)
      k.cyl(vcMat(0.9), c, u, y + 0.07, n, 0.085, 0.1, 0.12, 12); k.box(vcMat(0.9), c, u, y + 0.03, n + 0.12, 0.15, 0.02, 0.12); break;
    case 3: k.cyl(vcMat(0.2, 0.2), c, u, y + 0.09, n, 0.042, 0.046, 0.18, 10); k.cyl(vcMat(0.2, 0.2), c, u, y + 0.22, n, 0.016, 0.024, 0.1, 8); k.cyl(vcMat(0.6), 0xf0e8d6, u, y + 0.09, n, 0.047, 0.047, 0.07, 10); break;
    case 4: k.add(new THREE.SphereGeometry(0.085, 10, 8), vcMat(0.95), d, u, y + 0.08, n); k.add(new THREE.SphereGeometry(0.06, 10, 8), vcMat(0.95), d, u, y + 0.2, n + 0.02); for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.022, 0.05, 4), vcMat(0.95), d, u + s * 0.032, y + 0.265, n + 0.02); break;
    case 5: for (let q = 0; q < 4; q++) k.box(vcMat(0.95), q % 2 ? c : d, u, y + 0.025 + q * 0.048, n, 0.26, 0.044, thin ? 0.14 : 0.2); break;
    default: k.add(new THREE.SphereGeometry(0.075, 12, 8), vcMat(0.12, 0.2), c, u, y + 0.12, n); k.cyl(vcMat(0.6), wood, u, y + 0.025, n, 0.06, 0.07, 0.05, 10);
  }
}

/** A colour with its light turned down. */
const dimmed = (c: number, by: number): number => [16, 8, 0].reduce((out, s) => out | (Math.round(((c >> s) & 255) * by) << s), 0);
/** What the figures in a dress shop's window wear: top, then skirt or trousers. */
const WINDOW_LOOKS: readonly (readonly [number, number])[] = [[0x8a2438, 0x2a2430], [0x2c4a78, 0xc8b898], [0xd0a040, 0x3a2a24], [0x2f6a58, 0x1c1c22], [0xc86a7a, 0xc86a7a], [0x46403e, 0x8a2438], [0x6a4a86, 0x24222c], [0xe0d2b8, 0x5a3c2a]];
/** A dressed figure in a window a hand deep: on a low block, in trousers or a skirt, one hand on its hip. */
function figure(k: Kit, x: number, y: number, z: number, i: number, top?: number): void {
  const [coat, below] = WINDOW_LOOKS[i % WINDOW_LOOKS.length], skin = 0xa89484, up = top ?? coat, flat = 0.42, side = i % 2 ? 1 : -1;
  const round = (r0: number, r1: number, h: number, cx: number, cy: number, c: number, tilt = 0): void => {
    const g = new THREE.CylinderGeometry(r0, r1, h, 10);
    g.scale(1, 1, flat);
    if (tilt) g.rotateZ(tilt);
    k.add(g, vcMat(0.75), c, x + cx, y + cy, z);
  };
  k.box(vcMat(0.5), 0xe6dfd2, x, y - 0.12, z, 0.5, 0.24, 0.17);
  if (i % 3 === 1) { for (const s of [-1, 1]) round(0.035, 0.03, 0.42, s * 0.06, 0.21, skin); round(0.1, 0.2, 0.48, 0, 0.62, below); }
  else for (const s of [-1, 1]) round(0.075, 0.055, 0.82, s * 0.075, 0.41, below);
  round(0.17, 0.115, 0.5, 0, 1.07, up);
  round(0.045, 0.05, 0.12, 0, 1.37, skin);
  round(0.045, 0.038, 0.52, -side * 0.2, 1.05, up, -side * 0.1);
  round(0.045, 0.042, 0.3, side * 0.23, 1.19, up, side * 0.55);
  round(0.04, 0.034, 0.28, side * 0.21, 0.98, up, -side * 0.75);
  const head = new THREE.SphereGeometry(0.095, 10, 8);
  head.scale(0.88, 1.22, 0.75);
  k.add(head, vcMat(0.6), skin, x, y + 1.52, z);
}

/** What a shop sells, by its name and the line under it: its windows show that. Nothing here: a dress shop. */
export type Wares = 'jewels' | 'watches' | 'shoes' | 'bags' | 'bottles' | 'gifts';
const WARES: readonly (readonly [Wares, RegExp])[] = [
  ['watches', /rolex|omega|breitling|hublot|watches/i],
  ['jewels', /cartier|jewel|goldsmith|tiffany|bulgari|bvlgari|pandora|swarovski|chopard|graff/i],
  ['shoes', /crocs|martens|steve madden|shiekh|sneakers|foot locker|boots/i],
  ['bottles', /drybar|lip lab|bellami|perfume shop|sephora/i],
  ['gifts', /anthropologie|artem galerie|house of blues|box office/i],
  ['bags', /louis vuitton|hermès|chanel|dior|kors|kate spade|tory burch|gucci|prada|coach/i],
];
export const waresOf = (shop: { label: string; hint: string }): Wares | null => (WARES.find(([, name]) => name.test(shop.label)) ?? WARES.find(([, name]) => name.test(shop.hint)))?.[0] ?? null;

const GOLD = 0xd8a83c, SILVER = 0xd6dade;
const GEMS = [0xeef6ff, 0x2f9a6a, 0xc82a48, 0x3a62c8, 0xeef6ff, 0xe8c0d8] as const;
// (few materials: each kind of shine is a draw of its own for every shop front in sight)
const gem = (k: Kit, c: number, x: number, y: number, z: number, r: number): void => k.add(new THREE.OctahedronGeometry(r, 0), c === GEMS[0] ? glowMat() : vcMat(0.12, 0.3), c, x, y, z);
/** A jeweler's bust of velvet with a necklace on it. */
function bust(k: Kit, x: number, y: number, z: number, i: number, velvet: number): void {
  const flat = 0.42, metal = i % 3 === 1 ? SILVER : GOLD, stone = GEMS[i % GEMS.length];
  const part = (r0: number, r1: number, h: number, cy: number): void => { const g = new THREE.CylinderGeometry(r0, r1, h, 14); g.scale(1, 1, flat); k.add(g, vcMat(0.85), velvet, x, y + cy, z); };
  part(0.075, 0.09, 0.03, 0.015);
  part(0.17, 0.09, 0.2, 0.13);
  part(0.052, 0.17, 0.09, 0.275);
  part(0.047, 0.052, 0.12, 0.38);
  // two chains, the longer with a drop of stones
  for (const [w, drop] of [[0.062, 0.05], [0.105, 0.125]] as const) {
    const n = 11;
    for (let q = 0; q <= n; q++) { const a = (q / n) * Math.PI; k.add(new THREE.SphereGeometry(w > 0.1 ? 0.0095 : 0.007, 6, 4), vcMat(0.25, 0.85), metal, x - Math.cos(a) * w, y + 0.31 - Math.sin(a) * drop, z + 0.052 + Math.sin(a) * 0.02); }
  }
  gem(k, stone, x, y + 0.165, z + 0.078, 0.022);
  for (const s of [-1, 1]) gem(k, stone, x + s * 0.035, y + 0.187, z + 0.076, 0.012);
}
/** A watch round its cushion, dial to the glass. */
function watch(k: Kit, x: number, y: number, z: number, i: number): void {
  const metal = i % 3 === 0 ? GOLD : SILVER, dial = [0x0e3a28, 0x10182c, 0xf0ece0, 0x16161a][i % 4];
  k.box(vcMat(0.85), 0xe8e2d4, x, y + 0.07, z - 0.012, 0.09, 0.14, 0.06);
  k.box(vcMat(0.25, 0.85), metal, x, y + 0.075, z + 0.02, 0.034, 0.15, 0.01);
  for (const [r, d, m, c] of [[0.036, 0.018, vcMat(0.25, 0.85), metal], [0.029, 0.022, vcMat(0.12, 0.3), dial]] as const) { const g = new THREE.CylinderGeometry(r, r, d, 16); g.rotateX(Math.PI / 2); k.add(g, m, c, x, y + 0.08, z + 0.028); }
  k.box(vcMat(0.5), dial === 0xf0ece0 ? 0x222222 : 0xf4f0e4, x, y + 0.089, z + 0.041, 0.003, 0.018, 0.002);
  k.box(vcMat(0.5), dial === 0xf0ece0 ? 0x222222 : 0xf4f0e4, x + 0.007, y + 0.08, z + 0.041, 0.014, 0.003, 0.002);
}
/** Rings on velvet cones, three to a tray. */
function rings(k: Kit, x: number, y: number, z: number, i: number, velvet: number): void {
  k.box(vcMat(0.85), velvet, x, y + 0.01, z, 0.24, 0.02, 0.1);
  for (const [q, u] of [-0.075, 0, 0.075].entries()) {
    k.add(new THREE.ConeGeometry(0.02, 0.085, 10), vcMat(0.85), 0xe8e2d4, x + u, y + 0.062, z);
    const g = new THREE.TorusGeometry(0.0135, 0.004, 5, 12);
    g.rotateX(Math.PI / 2);
    k.add(g, vcMat(0.25, 0.85), (i + q) % 3 ? GOLD : SILVER, x + u, y + 0.062, z);
    gem(k, GEMS[(i + q) % GEMS.length], x + u, y + 0.068, z + 0.018, 0.009);
  }
}
/** A shoe side on: a sneaker, a boot or a clog, a toe to the left or to the right. */
function shoe(k: Kit, x: number, y: number, z: number, i: number, c: number, boot: boolean): void {
  const s = i % 2 ? 1 : -1, sole = boot ? 0x2a241c : 0xf2efe8;
  k.box(vcMat(0.85), sole, x, y + 0.014, z, 0.25, 0.028, 0.085);
  const toe = new THREE.SphereGeometry(0.052, 10, 6);
  toe.scale(1.35, 0.95, 0.78);
  k.add(toe, vcMat(0.6), c, x + s * 0.062, y + 0.05, z);
  const heel = new THREE.CylinderGeometry(0.043, 0.056, boot ? 0.2 : 0.085, 10);
  heel.scale(1.1, 1, 0.75);
  k.add(heel, vcMat(0.6), c, x - s * 0.06, y + 0.028 + (boot ? 0.1 : 0.042), z);
  for (let q = 0; q < (boot ? 4 : 2); q++) k.box(vcMat(0.85), boot ? 0xd8b030 : sole, x - s * 0.012 - (boot ? s * 0.012 * q : 0), y + 0.075 + q * 0.028, z + 0.037, 0.034, 0.007, 0.012);
}
/** A handbag with its flap, clasp and handle. */
function handbag(k: Kit, x: number, y: number, z: number, i: number): void {
  const c = [0x7a4a2a, 0x1c1a1e, 0xb8402a, 0xd8c4a0, 0x2f4a6a, 0xa8506a][i % 6], w = 0.3 + (i % 3) * 0.05, h = 0.2 + (i % 2) * 0.05;
  k.box(vcMat(0.5), c, x, y + h / 2, z, w, h, 0.11);
  k.box(vcMat(0.5), dimmed(c, 0.8), x, y + h * 0.74, z + 0.057, w * 0.98, h * 0.5, 0.008);
  k.box(vcMat(0.25, 0.85), GOLD, x, y + h * 0.5, z + 0.063, 0.036, 0.028, 0.008);
  const g = new THREE.TorusGeometry(w * 0.3, 0.009, 6, 16, Math.PI);
  g.scale(1, 1.15, 1);
  k.add(g, vcMat(0.5), dimmed(c, 0.8), x, y + h, z);
}
/** A window of what the shop sells, a hand deep: `cx` its middle, `w` its width, z 0.13 to 0.29. */
function waresWindow(k: Kit, wares: Wares, goods: readonly number[] | undefined, frame: number, glass: number, cx: number, w: number, seed: number): void {
  const at = (i: number, n: number): number => cx - w / 2 + ((i + 0.5) * w) / n;
  const boards = (ys: readonly number[], fn: (r: number, y: number) => void, wood = frame): void => {
    for (const [r, y] of ys.entries()) {
      k.box(vcMat(0.5), wood, cx, y - 0.02, 0.205, w, 0.04, 0.16);
      k.box(glowMat(), glass, cx, y - 0.045, 0.268, w - 0.1, 0.012, 0.018);
      fn(r, y);
    }
  };
  if (wares === 'jewels' || wares === 'watches') {
    // dark velvet, a plinth of stone at the height of the eye, and small bright lamps over it
    const velvet = [0x4a1420, 0x14203c, 0x123026, 0x24202a][seed % 4], bright = 0xe8e2d4;
    k.box(vcMat(0.85), dimmed(velvet, 0.8), cx, 1.55, 0.13, w, 2.3, 0.012);
    k.box(vcMat(0.5), frame, cx, 0.72, 0.205, w, 0.66, 0.16);
    k.box(vcMat(0.5), 0xe0d8c8, cx, 1.07, 0.205, w, 0.05, 0.17);
    const n = Math.max(2, Math.round(w / 0.5));
    for (let i = 0; i < n; i++) {
      const x = at(i, n), odd = (i + seed) % 2;
      k.cyl(vcMat(0.25, 0.85), 0x2a2a2e, x, 2.56, 0.21, 0.03, 0.03, 0.08, 8);
      k.cyl(glowMat(), 0xfff6e2, x, 2.515, 0.21, 0.022, 0.022, 0.012, 8);
      if (wares === 'watches') for (const u of [-0.12, 0, 0.12]) watch(k, x + u, 1.095, 0.2, i * 3 + seed + (u > 0 ? 2 : u < 0 ? 0 : 1));
      else if (odd) { k.box(vcMat(0.5), 0xe0d8c8, x, 1.15, 0.2, 0.2, 0.11, 0.12); bust(k, x, 1.205, 0.195, i + seed, bright); }
      else rings(k, x, 1.095, 0.2, i + seed, bright);
      // a shelf of glass over it
      k.box(vcMat(0.12, 0.3), 0xbfd4d6, x, 1.78, 0.2, w / n - 0.08, 0.014, 0.13);
      if (wares === 'watches') for (const u of [-0.08, 0.08]) watch(k, x + u, 1.787, 0.2, i * 5 + seed + (u > 0 ? 1 : 0));
      else if (odd) rings(k, x, 1.787, 0.2, i + seed + 3, velvet);
      else bust(k, x, 1.787, 0.195, i + seed + 2, bright);
    }
    return;
  }
  if (wares === 'bags') {
    // a lady between two stands of bags
    const n = Math.max(2, Math.round(w / 0.62));
    for (let i = 0; i < n; i++) {
      const x = at(i, n);
      if ((i + seed) % 3 === 1) { figure(k, x, 0.64, 0.21, seed + i); continue; }
      for (const [r, y] of [0.78, 1.42].entries()) {
        k.box(vcMat(0.5), 0xe6dfd2, x, r ? y - 0.02 : (y + 0.4) / 2, 0.205, 0.46, r ? 0.04 : y - 0.4, 0.15);
        handbag(k, x, y, 0.205, seed + i * 2 + r);
      }
    }
    return;
  }
  if (wares === 'shoes') return boards([0.55, 1.0, 1.45, 1.9, 2.35], (r, y) => {
    const n = Math.max(3, Math.round(w / 0.32)), boot = seed % 5 === 0;
    for (let i = 0; i < n; i++) shoe(k, at(i, n), y, 0.205, i, SHOES[(i * 3 + r * 5 + seed) % SHOES.length], boot && r % 2 === 0);
  });
  // small things on four boards: bottles and pots, or a gift shop's
  boards([0.5, 1.05, 1.6, 2.15], (r, y) => {
    const n = Math.max(3, Math.round(w / (wares === 'bottles' ? 0.17 : 0.3)));
    for (let i = 0; i < n; i++) {
      if (wares === 'gifts') { trinket(k, goods ?? BOTTLES, frame, i + r * 17 + seed * 40, at(i, n), y, 0.2, true); continue; }
      const c = BOTTLES[(i + r * 3 + seed) % BOTTLES.length], tall = 0.1 + ((i * 5 + r) % 4) * 0.035, x = at(i, n);
      k.cyl(vcMat(0.12, 0.3), c, x, y + tall / 2, 0.2, 0.034, 0.036, tall, 10);
      k.cyl(vcMat(0.25, 0.85), i % 2 ? GOLD : 0x2a2a2e, x, y + tall + 0.018, 0.2, 0.017, 0.02, 0.036, 8);
      k.cyl(vcMat(0.6), 0xf4efe6, x, y + tall / 2, 0.2, 0.0355, 0.0372, tall * 0.4, 10);
    }
  });
}
const SHOES = [0xf0ece4, 0x1a1a1e, 0xb8342c, 0x2c5a9a, 0x3a8a4a, 0xe0a02c, 0x8a5a34, 0xd87a9a] as const;
const BOTTLES = [0xe8a8b8, 0xd8c090, 0xa8c8d8, 0xc84a6a, 0xe8e0d0, 0x7a5a9a] as const;

/**
 * A storefront against a wall (local frame: wall at z = 0, mall side toward +z): pilasters, a lit
 * display window either side of the door, the name sign over the door, a glow strip at the floor.
 * With `shop` the door answers F: the spot stands 1 m out on the door's centre line, in this front's own frame.
 * With `goods` (the colours of what it sells) the windows are shelves of small things, a gift shop's. A jeweler, a shoe shop and so on show their own (`waresOf` the shop); all
 * others have dressed figures in them.
 * With `closed` (the reason) the store is shut for good: the glass and the doorway go dark and the door is scenery on purpose (usable.ts decor).
 */
export function storefront(k: Kit, sheet: SignSheet, sign: Px, x: number, z: number, rot: number, w: number, h: number, frame: number, glass = 0xfff0d8, sales?: number, shop?: StoreShop, closed?: string, show?: (k: Kit, x: number, z: number, i: number) => void, goods?: readonly number[]): void {
  k.at(x, 0, z, rot, () => {
    k.box(vcMat(0.6, 0.2), frame, 0, h / 2, 0.05, w, h, 0.1);
    for (const s of [-1, 1]) k.box(vcMat(0.4, 0.5), frame, s * (w / 2 - 0.15), h / 2, 0.2, 0.3, h, 0.3);
    // lit interior seen through the glass: a warm panel set back, the glass in front
    const winW = (w - 2.4) / 2;
    const wares = shop && !goods ? waresOf(shop) : null;
    for (const s of [-1, 1]) {
      const cx = s * (1.2 + winW / 2);
      const shelves = goods && !closed && !show;
      if (shelves || wares === 'shoes' || wares === 'bottles' || wares === 'gifts') k.box(vcMat(0.85), 0x4a4038, cx, 1.55, 0.12, winW, 2.3, 0.02);
      else k.box(glowMat(), closed ? 0x2a2622 : dimmed(glass, show ? 1 : 0.62), cx, 1.55, 0.12, winW, 2.3, 0.02);
      k.box(glassMat(), 0xffffff, cx, 1.55, show ? 0.78 : 0.3, winW, 2.4, 0.02);
      if (show) {
        // a bay deep enough for dressed figures: a floor, two cheeks and a lid with a light
        k.box(vcMat(0.6), frame, cx, 0.17, 0.45, winW + 0.1, 0.34, 0.68);
        k.box(vcMat(0.6), frame, cx, 2.82, 0.45, winW + 0.1, 0.14, 0.68);
        k.box(glowMat(), 0xfff0d8, cx, 2.74, 0.5, winW - 0.4, 0.02, 0.1);
        for (const e of [-1, 1]) k.box(vcMat(0.6), frame, cx + e * (winW / 2 + 0.03), 1.5, 0.45, 0.06, 2.6, 0.68);
        const n = Math.max(2, Math.round(winW / 0.95));
        for (let i = 0; i < n; i++) show(k, cx - winW / 2 + (winW * (i + 0.5)) / n, 0.44, s > 0 ? i + n : i);
        continue;
      }
      if (closed) continue; // (cleared out)
      if (wares) { waresWindow(k, wares, goods, frame, glass, cx, winW, Math.abs(Math.round(x + z * 3)) + (s > 0 ? 1 : 0)); continue; }
      if (shelves) {
        // four boards, a lamp under each, things all along them
        const n = Math.max(3, Math.round(winW / 0.3));
        for (const [r, y] of [0.5, 1.05, 1.6, 2.15].entries()) {
          k.box(vcMat(0.55), frame, cx, y - 0.02, 0.205, winW, 0.04, 0.15);
          k.box(glowMat(), glass, cx, y + 0.47, 0.265, winW - 0.1, 0.015, 0.02);
          for (let i = 0; i < n; i++) trinket(k, goods, frame, i + r * 17 + (s > 0 ? 40 : 0), cx - winW / 2 + ((i + 0.5) * winW) / n, y, 0.2, true);
        }
        continue;
      }
      const n = Math.max(1, Math.min(3, Math.round(winW / 0.8)));
      for (let i = 0; i < n; i++) figure(k, cx - winW / 2 + ((i + 0.5) * winW) / n, 0.64, 0.21, Math.abs(Math.round(x * 3 + z * 7)) + i + (s > 0 ? n : 0), sales);
    }
    // the open doorway: a darker lit interior
    kitDoor(k, 0, 0.11, 0, 1.5, 2, closed);
    if (shop) fixtureSpotLocal(shop.b, k, { catalog: shop.catalog, label: shop.label, hint: shop.hint, lx: 0, lz: 1.0, radius: 2.1 });
    k.box(glowMat(), closed ? 0x1c1a16 : 0x5e4a34, 0, 1.4, 0.11, 2.2, 2.8, 0.02);
    if (!closed) {
      // the shop behind its doors: lit shelves on the far wall, a counter with a till; then two leaves of glass with a bar to pull
      for (const [r, y] of [1.2, 1.66, 2.12].entries()) {
        k.box(glowMat(), 0xc89a60, 0, y + 0.3, 0.124, 1.9, 0.02, 0.006);
        for (let i = 0; i < 9; i++) k.box(vcMat(0.7), WINDOW_LOOKS[(i * 3 + r * 5) % WINDOW_LOOKS.length][i % 2], -0.86 + i * 0.215, y + 0.07 + ((i * 7 + r) % 3) * 0.025, 0.124, 0.13, 0.15 + ((i * 7 + r) % 3) * 0.05, 0.008);
      }
      k.box(vcMat(0.6), 0x3a2a1e, 0.2, 0.52, 0.126, 1.3, 1.0, 0.012);
      k.box(vcMat(0.6), 0x8a7258, 0.2, 1.03, 0.13, 1.36, 0.04, 0.02);
      k.box(vcMat(0.5), 0x22252a, 0.5, 1.13, 0.13, 0.26, 0.16, 0.012);
      const bar = 0xb9b4a8;
      for (const s of [-1, 1]) {
        for (const u of [0.04, 1.06]) k.box(vcMat(0.35, 0.7), bar, s * u, 1.38, 0.17, 0.05, 2.76, 0.05);
        for (const y of [0.07, 2.74]) k.box(vcMat(0.35, 0.7), bar, s * 0.55, y, 0.17, 1.06, y < 1 ? 0.14 : 0.06, 0.05);
        k.box(glassMat(), 0xffffff, s * 0.55, 1.4, 0.165, 1.0, 2.6, 0.012);
        k.cyl(vcMat(0.25, 0.85), 0xe4e0d6, s * 0.16, 1.15, 0.24, 0.016, 0.016, 0.7, 8);
        for (const y of [0.86, 1.44]) k.box(vcMat(0.25, 0.85), 0xe4e0d6, s * 0.16, y, 0.215, 0.02, 0.02, 0.06);
      }
    }
    k.box(vcMat(0.4, 0.5), frame, 0, 3.0, 0.25, 2.6, 0.3, 0.3);
    // the name over the door; in a low front it hangs before the lintel, which would hide it
    if (h < 4.5) sheet.quad(k, sign, 0, h - 0.5, 0.42, Math.min(w - 0.8, 4), 0.62);
    else sheet.quad(k, sign, 0, h - 0.9, 0.27, Math.min(w - 0.8, 5.2), 0.8);
    k.box(glowMat(), closed ? 0x3a352c : 0xffe8c0, 0, 0.04, 0.42, w - 0.4, 0.04, 0.04);
  });
}

/** A hanging cable from (x, y0, z) up to the ceiling at cy. */
export function cable(k: Kit, x: number, y: number, z: number, cy: number, color = 0x8a7a5a): void {
  if (cy - y < 0.05) return;
  k.cyl(vcMat(0.4, 0.8), color, x, (y + cy) / 2, z, 0.012, 0.012, cy - y, 4);
}

/** A soft light pool on the floor under a fixture. */
export function lightPool(k: Kit, x: number, z: number, r: number, color: number, y = 0.06): void {
  const g = new THREE.CircleGeometry(r, 20);
  g.rotateX(-Math.PI / 2);
  k.add(g, additiveMat(), color, x, y, z);
}

/** A glowing open-drum pendant (gold lantern chandelier): ribs, glow drum, crystal skirt. */
export function drumPendant(k: Kit, x: number, y: number, z: number, r: number, h: number, glow: number, rib: number, cy: number): void {
  cable(k, x, y + h / 2, z, cy, rib);
  const drum = new THREE.CylinderGeometry(r, r, h, 20, 1, true);
  k.add(drum, glowMat(), glow, x, y, z);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    k.box(vcMat(0.3, 0.85), rib, x + Math.cos(a) * (r + 0.02), y, z + Math.sin(a) * (r + 0.02), 0.04, h + 0.1, 0.04, -a);
  }
  for (const yy of [y - h / 2, y + h / 2]) {
    const ring = new THREE.TorusGeometry(r + 0.03, 0.035, 4, 20);
    ring.rotateX(Math.PI / 2);
    k.add(ring, vcMat(0.3, 0.85), rib, x, yy, z);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    k.cyl(glowMat(), 0xfff4dc, x + Math.cos(a) * r * 0.8, y - h / 2 - 0.2, z + Math.sin(a) * r * 0.8, 0.015, 0.03, 0.35, 4);
  }
}

/** Velvet-lined table lamp glow (bars, lounges): a little pool of light on a table top. */
export function tableLamp(k: Kit, x: number, y: number, z: number, shade: number): void {
  k.cyl(vcMat(0.3, 0.8), 0xc8a050, x, y + 0.15, z, 0.02, 0.05, 0.3, 6);
  k.cyl(glowMat(), shade, x, y + 0.38, z, 0.08, 0.14, 0.18, 10);
}

// ---------------------------------------------------------------- outside walls
const facadeCache = new Map<string, THREE.MeshStandardMaterial>();
/**
 * A tiling outside-wall bay (one bay per `bay` metres): stucco, pilasters, an arched window of lit
 * shop glass with a sill and keystone; only the glass glows after dark. For the sides of the walk-in
 * podiums that the street front code doesn't dress.
 */
export function archFacade(b: WorldBuilder, wall: string, trim: string, glass: string, glow: string): THREE.MeshStandardMaterial {
  const key = wall + trim + glass + glow;
  let m = facadeCache.get(key);
  if (m) return m;
  const arch = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const x0 = w * 0.24;
    const x1 = w * 0.76;
    const yTop = h * 0.22;
    const yBot = h * 0.9;
    ctx.beginPath();
    ctx.moveTo(x0, yBot);
    ctx.lineTo(x0, yTop + (x1 - x0) / 2);
    ctx.arc((x0 + x1) / 2, yTop + (x1 - x0) / 2, (x1 - x0) / 2, Math.PI, 0);
    ctx.lineTo(x1, yBot);
    ctx.closePath();
  };
  const map = canvasTex(
    256,
    320,
    (ctx, w, h) => {
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = trim;
      ctx.fillRect(0, 0, w * 0.08, h);
      ctx.fillRect(w * 0.92, 0, w * 0.08, h);
      ctx.fillRect(0, h * 0.95, w, h * 0.05);
      arch(ctx, w, h);
      const g = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.9);
      g.addColorStop(0, glass);
      g.addColorStop(1, '#3a2a1a');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.24);
      ctx.lineTo(w / 2, h * 0.9);
      ctx.moveTo(w * 0.24, h * 0.52);
      ctx.lineTo(w * 0.76, h * 0.52);
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.fillRect(w * 0.2, h * 0.9, w * 0.6, h * 0.03);
      ctx.fillRect(w * 0.46, h * 0.16, w * 0.08, h * 0.07);
    },
    true
  );
  const emis = canvasTex(
    256,
    320,
    (ctx, w, h) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      arch(ctx, w, h);
      ctx.fillStyle = glow;
      ctx.fill();
    },
    true
  );
  m = b.nightGlow(new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: emis, emissiveIntensity: 0.05, roughness: 0.75 }), 0.05, 0.75);
  facadeCache.set(key, m);
  return m;
}

/** Lay an archFacade plane on an outside wall face (centre x/z, `len` long, facing `ry`), bays every `bay` m. */
export function facadePlane(b: WorldBuilder, m: THREE.Material, x: number, z: number, len: number, ry: number, y0 = 0.4, h = 5.6, bay = 4.5): void {
  if (len < 0.5) return;
  const g = new THREE.PlaneGeometry(len, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * len) / bay);
  const me = new THREE.Mesh(g, m);
  me.position.set(x, y0 + h / 2, z);
  me.rotation.y = ry;
  me.receiveShadow = true;
  b.add(me);
}
