import * as THREE from 'three';
import { viewer, type ShopKind, type WorldBuilder } from './builder';
import { glowText, ShopAtlas, text, type FrontInterior } from './frontAtlas';
import { aq, patioTable, Pools, stringLights } from './frontKit';
import { glowMat, Kit, kitDoor, vcMat } from './interiorKit';
import './northFrontCatalogs';

/*
 * Storefronts for the north end (north-a: Sahara, Fashion Show, Wynn Plaza, the Convention Center Dr row,
 * Treasure Island): the same data-row idea as frontKit.ts, but a front can face any way (+x, -x, -z, +z),
 * because the Sahara's shops face Sahara Ave and the Fashion Show restaurants face Fashion Show Dr as well
 * as the Strip. One shared atlas (`NA`) holds every sign, awning and painted shop window of these areas;
 * each area builds its fronts into a `FrontCluster2` that flushes to a handful of meshes and only shows
 * while the camera is near.
 */

/** The one sign / window atlas of the north-a areas. */
export const NA = new ShopAtlas('northA', 2048, 4096);

export type Face = 'E' | 'W' | 'N' | 'S';
export type NStyle = 'brick' | 'stone' | 'modern' | 'stucco' | 'glass';

export interface NFront {
  id: string;
  /** Which way the facade looks: 'E' = toward +x (a west-side building facing the Strip), 'W' = toward -x, 'N' = toward -z, 'S' = toward +z. */
  face: Face;
  /** The facade plane: x for E/W, z for N/S. */
  at: number;
  /** Extent along the facade (z for E/W, x for N/S), a0 < a1. */
  a0: number;
  a1: number;
  /** Depth behind the plane and height. */
  d: number;
  h: number;
  wall: number;
  trim: number;
  /** Atlas region of the fascia sign ('' = none). */
  sign: string;
  signH?: number;
  groundH?: number;
  win: FrontInterior;
  style?: NStyle;
  awning?: string;
  /** Patio depth out onto the sidewalk (tables, rail, string lights). */
  patio?: number;
  blade?: string;
  topSign?: string;
  topSignH?: number;
  shop?: { kind: ShopKind; catalog?: string; label: string; hint?: string };
  label?: string;
  noCollider?: boolean;
  pool?: number;
  softSign?: boolean;
  /** Where along the facade the door is (a-coordinate). */
  doorAt?: number;
  /** No glass shopfront (an anchor store's blank wall with just the sign band). */
  blank?: boolean;
}

const M = () => vcMat(0.8);
const MET = () => vcMat(0.45, 0.5);

const RY: Record<Face, number> = { E: Math.PI / 2, W: -Math.PI / 2, N: Math.PI, S: 0 };

/** The local frame of a front: origin on the facade plane at the middle of its run, local +z out to the street. */
export function frame2(s: Pick<NFront, 'face' | 'at' | 'a0' | 'a1'>): { x: number; z: number; ry: number; out: [number, number]; along: [number, number] } {
  const mid = (s.a0 + s.a1) / 2;
  const ry = RY[s.face];
  const out: [number, number] = [Math.sin(ry), Math.cos(ry)];
  const along: [number, number] = [Math.cos(ry), -Math.sin(ry)];
  const alongZ = s.face === 'E' || s.face === 'W';
  return { x: alongZ ? s.at : mid, z: alongZ ? mid : s.at, ry, out, along };
}

/** Axis-aligned box of a front's body. */
export function bodyBox(s: Pick<NFront, 'face' | 'at' | 'a0' | 'a1' | 'd'>): { x0: number; x1: number; z0: number; z1: number } {
  switch (s.face) {
    case 'E':
      return { x0: s.at - s.d, x1: s.at, z0: s.a0, z1: s.a1 };
    case 'W':
      return { x0: s.at, x1: s.at + s.d, z0: s.a0, z1: s.a1 };
    case 'N':
      return { x0: s.a0, x1: s.a1, z0: s.at, z1: s.at + s.d };
    default:
      return { x0: s.a0, x1: s.a1, z0: s.at - s.d, z1: s.at };
  }
}

/** One storefront into kit `k`. */
export function nFront(b: WorldBuilder, k: Kit, s: NFront, pools?: Pools): void {
  const A = NA;
  const f = frame2(s);
  const w = s.a1 - s.a0 - 0.08;
  const wall = M();
  const trimM = M();
  const dark = MET();
  const SM = A.signMat(b);
  const WM = A.winMat(b);
  const groundH = s.groundH ?? 4.3;
  const style = s.style ?? 'stucco';
  const body = bodyBox(s);
  if (!s.noCollider) b.collider(body.x0, body.x1, body.z0, body.z1, 0, s.h, true);
  const alongZ = s.face === 'E' || s.face === 'W';
  const mid = (s.a0 + s.a1) / 2;
  const doorWorld = s.doorAt ?? mid;
  // local x grows along `along`: z decreases for 'E', z increases for 'W'; x increases for 'S', decreases for 'N'
  const sgn = alongZ ? (s.face === 'E' ? -1 : 1) : s.face === 'S' ? 1 : -1;
  const doorLocal = (doorWorld - mid) * sgn;
  k.at(f.x, 0, f.z, f.ry, () => {
    k.box(wall, s.wall, 0, s.h / 2, -s.d / 2, w, s.h, s.d);
    const glassW = w - 0.9;
    const paneTarget = style === 'glass' ? 3.4 : 2.8;
    const panes = Math.max(1, Math.round(glassW / paneTarget));
    const pw = glassW / panes;
    const door = Math.max(0, Math.min(panes - 1, Math.floor((doorLocal + glassW / 2) / pw)));
    const glassTop = style === 'glass' ? groundH - 0.25 : Math.min(3.9, groundH - 0.3);
    if (!s.blank) {
      for (let i = 0; i < panes; i++) {
        const px = -glassW / 2 + pw * (i + 0.5);
        if (i === door) kitDoor(k, px, 0, 0, s.patio ? s.patio + 1 : 1.5, 2);
        if (i === door && style === 'glass') {
          aq(k, A, WM, `win:${s.win}`, px, glassTop / 2, 0.04, pw - 0.15, glassTop - 0.1, 0, 0, 0xc8c8c8);
          const dw = Math.min(1.9, pw - 0.3);
          for (const sd of [-1, 1]) k.box(dark, 0x2a2a30, px + (sd * dw) / 2, 1.3, 0.08, 0.07, 2.6, 0.07);
          k.box(dark, 0x2a2a30, px, 2.62, 0.08, dw, 0.07, 0.07);
          k.box(dark, 0x2a2a30, px, 0.03, 0.08, dw, 0.06, 0.07);
          for (const sd of [-1, 1]) k.box(dark, 0xd0d0d4, px + sd * 0.12, 1.15, 0.12, 0.03, 0.9, 0.03);
        } else if (i === door) {
          k.box(dark, 0x101014, px, 1.35, 0.02, Math.min(1.9, pw - 0.2), 2.7, 0.08);
          k.box(dark, 0xc8c8cc, px + 0.38, 1.2, 0.08, 0.04, 0.7, 0.04);
          aq(k, A, WM, `win:${s.win}`, px, 2.7 + (glassTop - 2.7) / 2 + 0.05, 0.04, pw - 0.15, glassTop - 2.8, 0, 0, 0xb0b0b0);
        } else {
          aq(k, A, WM, `win:${s.win}`, px, 0.55 + (glassTop - 0.55) / 2, 0.04, pw - 0.15, glassTop - 0.55);
          k.box(trimM, style === 'brick' || style === 'stone' ? 0x141418 : s.trim, px, 0.27, 0.08, pw - 0.1, 0.55, 0.16);
        }
        k.box(dark, style === 'glass' ? 0x9aa0a8 : 0x16161a, px - pw / 2, glassTop / 2, 0.06, 0.1, glassTop, 0.12);
      }
      k.box(dark, style === 'glass' ? 0x9aa0a8 : 0x16161a, glassW / 2, glassTop / 2, 0.06, 0.1, glassTop, 0.12);
      k.box(dark, 0x16161a, 0, glassTop + 0.05, 0.07, glassW, 0.1, 0.12);
    }
    if (style !== 'glass') for (const sd of [-1, 1]) k.box(trimM, s.trim, sd * (w / 2 - 0.25), s.h / 2, 0.08, 0.5, s.h, 0.3);
    else for (const sd of [-1, 1]) k.box(dark, 0x2a2a30, sd * (w / 2 - 0.12), s.h / 2, 0.06, 0.24, s.h, 0.2);
    if (s.sign) {
      const r = A.rect(s.sign);
      const sh = s.signH ?? 1.0;
      const sw = Math.min(w - 1.0, (sh * r[2]) / r[3]);
      const sy = groundH + 0.25 + sh / 2;
      if (style !== 'glass') k.box(dark, style === 'modern' ? 0x0c0c0e : s.trim, 0, sy, 0.1, Math.min(w - 0.7, sw + 0.3), sh + 0.25, 0.22);
      aq(k, A, s.softSign ? A.softSignMat(b) : SM, s.sign, 0, sy, 0.22, sw, sh);
    }
    k.box(trimM, s.trim, 0, groundH, 0.18, w, 0.22, 0.4);
    if (s.h > groundH + 2.6) {
      const yb = groundH + 0.6 + (s.signH ?? 1);
      if (style === 'glass') {
        const top = s.h - 0.6;
        if (top - yb > 1) {
          aq(k, A, WM, 'win:upper', 0, (yb + top) / 2, 0.03, w - 0.4, top - yb, 0, 0, 0x6a6a70);
          for (let x = -w / 2 + 2; x < w / 2 - 1; x += 2.2) k.box(dark, 0x9aa0a8, x, (yb + top) / 2, 0.06, 0.08, top - yb, 0.1);
        }
      } else {
        const rows = Math.max(1, Math.floor((s.h - yb - 0.6) / 2.6));
        const cols = Math.max(1, Math.floor((w - 1.2) / 2.3));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = -((cols - 1) * 2.3) / 2 + c * 2.3;
            const y = yb + 1.0 + r * 2.6;
            aq(k, A, WM, style === 'modern' ? `win:${s.win}` : 'win:upper', x, y, 0.03, 1.25, 1.75, 0, 0, style === 'modern' ? 0x8a8a8a : 0xffffff);
            if (style !== 'modern') {
              k.box(trimM, style === 'brick' ? 0xe8dcc0 : 0xf4efe6, x, y - 0.95, 0.07, 1.5, 0.12, 0.18);
              k.box(trimM, style === 'brick' ? 0xe8dcc0 : 0xf4efe6, x, y + 0.98, 0.06, 1.55, 0.18, 0.14);
            } else k.box(dark, 0x0c0c0e, x, y, 0.02, 1.45, 1.95, 0.04);
          }
        }
      }
    }
    if (s.topSign) {
      const r = A.rect(s.topSign);
      const th = s.topSignH ?? 1.4;
      const tw = Math.min(w - 0.6, (th * r[2]) / r[3]);
      aq(k, A, SM, s.topSign, 0, s.h - th / 2 - 0.55, 0.12, tw, th);
    }
    k.box(trimM, style === 'glass' ? 0xd8d8dc : s.trim, 0, s.h - 0.2, 0.1, w + 0.1, 0.4, 0.4);
    if (s.awning) {
      const aw = Math.min(w - 0.8, 9);
      const depth = 1.6;
      const slope = Math.atan2(0.7, depth);
      const len = Math.hypot(depth, 0.7);
      const ay = Math.min(3.95, groundH - 0.35);
      aq(k, A, A.litMat(), s.awning, 0, ay - 0.35, depth / 2 + 0.1, aw, len, 0, -Math.PI / 2 + slope);
      aq(k, A, A.litMat(), s.awning, 0, ay - 0.88, depth + 0.1, aw, 0.34);
      for (const sd of [-1, 1]) k.box(MET(), 0x111111, sd * (aw / 2), ay - 0.4, depth / 2 + 0.1, 0.04, 0.04, depth);
    }
    if (s.blade) {
      const r = A.rect(s.blade);
      const bh = Math.min(4.2, s.h - groundH - 0.6);
      const bw = (bh * r[2]) / r[3];
      const bx = w / 2 - 0.7;
      const bz = 0.2 + bw / 2;
      const by = groundH + 0.4 + bh / 2;
      k.box(dark, 0x111111, bx, by, bz, 0.2, bh + 0.2, bw + 0.2);
      aq(k, A, SM, s.blade, bx + 0.11, by, bz, bw, bh, Math.PI / 2);
      aq(k, A, SM, s.blade, bx - 0.11, by, bz, bw, bh, -Math.PI / 2);
    }
    if (s.patio) {
      const pw2 = Math.min(w - 0.6, 12);
      const pz = s.patio;
      const rail = MET();
      k.box(rail, 0x141416, 0, 0.95, pz, pw2, 0.05, 0.05);
      for (let x = -pw2 / 2; x <= pw2 / 2 + 0.01; x += pw2 / Math.max(1, Math.round(pw2 / 1.6))) k.box(rail, 0x141416, x, 0.48, pz, 0.05, 0.96, 0.05);
      const tables = Math.max(1, Math.floor(pw2 / 2.6));
      for (let i = 0; i < tables; i++) patioTable(k, -pw2 / 2 + (pw2 / tables) * (i + 0.5), pz / 2 + 0.1, s.awning && pz < 2.5 ? null : [s.trim, 0xf4efe6][i % 2]);
      for (let i = 0; i <= 2; i++) {
        const x = -pw2 / 2 + (pw2 / 2) * i;
        stringLights(k, new THREE.Vector3(x * 0.8, groundH, 0.2), new THREE.Vector3(x, 2.1, pz), 0.35, 0.6);
      }
      for (const sd of [-1, 1]) k.cyl(rail, 0x141416, sd * (pw2 / 2), 1.1, pz, 0.04, 0.04, 2.2, 5);
    }
  });
  // patio rail colliders (leave a gap in the middle for the door)
  const sx = f.x + f.out[0] * (s.patio ? s.patio + 1 : 1.3);
  const sz = f.z + f.out[1] * (s.patio ? s.patio + 1 : 1.3);
  if (s.patio) {
    const pw2 = Math.min(w - 0.6, 12);
    const px = f.x + f.out[0] * s.patio;
    const pzz = f.z + f.out[1] * s.patio;
    if (alongZ) {
      b.collider(px - 0.15, px + 0.15, mid - pw2 / 2, mid - 0.9, 0, 1.0, true);
      b.collider(px - 0.15, px + 0.15, mid + 0.9, mid + pw2 / 2, 0, 1.0, true);
    } else {
      b.collider(mid - pw2 / 2, mid - 0.9, pzz - 0.15, pzz + 0.15, 0, 1.0, true);
      b.collider(mid + 0.9, mid + pw2 / 2, pzz - 0.15, pzz + 0.15, 0, 1.0, true);
    }
  }
  if (s.shop) {
    const at = alongZ ? new THREE.Vector3(sx, 0, doorWorld) : new THREE.Vector3(doorWorld, 0, sz);
    b.shopSpots.push({ kind: s.shop.kind, position: at, radius: 2.6, label: s.shop.label, catalog: s.shop.catalog, hint: s.shop.hint });
  }
  if (pools) {
    const c = new THREE.Color(s.pool ?? s.trim).lerp(new THREE.Color(0xffd29a), s.pool ? 0 : 0.55);
    pools.add(f.x + f.out[0] * 2.4, f.z + f.out[1] * 2.4, alongZ ? w * 0.95 : 4.6, alongZ ? 4.6 : w * 0.95, c.getHex());
  }
  const label = s.shop?.label ?? s.label ?? s.id;
  b.building((body.x0 + body.x1) / 2, (body.z0 + body.z1) / 2, body.x1 - body.x0, body.z1 - body.z0, `#${new THREE.Color(s.wall).getHexString()}`, s.shop?.label ?? s.label);
  const pat = s.patio ?? 0;
  b.zone(label, alongZ ? (s.face === 'E' ? body.x0 : body.x0 - pat - 1.5) : body.x0, alongZ ? (s.face === 'E' ? body.x1 + pat + 1.5 : body.x1) : body.x1, alongZ ? body.z0 : s.face === 'S' ? body.z0 : body.z0 - pat - 1.5, alongZ ? body.z1 : s.face === 'S' ? body.z1 + pat + 1.5 : body.z1);
}

/** A block of storefronts flushed together and shown only while the camera is within `range` of (x, z). */
export class FrontCluster2 {
  readonly k = new Kit();
  readonly pools = new Pools();
  constructor(
    readonly x: number,
    readonly z: number,
    readonly range = 260
  ) {}
  add(b: WorldBuilder, s: NFront): void {
    nFront(b, this.k, s, this.pools);
  }
  flush(b: WorldBuilder): void {
    const meshes = this.k.flush(b.root);
    const before = b.root.children.length;
    this.pools.flush(b);
    meshes.push(...(b.root.children.slice(before) as THREE.Mesh[]));
    for (const m of meshes) {
      m.castShadow = m.material === M() || m.material === MET();
      m.receiveShadow = true;
      m.userData.dynamic = true;
    }
    const r2 = this.range * this.range;
    let shown = true;
    b.every(() => {
      const dx = viewer.cam.x - this.x;
      const dz = viewer.cam.z - this.z;
      const on = dx * dx + dz * dz < r2;
      if (on === shown) return;
      shown = on;
      for (const m of meshes) m.visible = on;
    });
  }
}

// ---------------------------------------------------------------- shared sign painters
export type SignLook = 'panel' | 'neon' | 'channel';
/** A plain sign into the shared atlas. */
export function sg(name: string, textS: string, o: { sub?: string; style?: 'roman' | 'serif' | 'script' | 'block' | 'sans' | 'deco' | 'slab' | 'thin'; fg: string; bg: string; look?: SignLook; border?: string; w?: number; h?: number }): string {
  NA.sign(name, { text: textS, sub: o.sub, style: o.style ?? 'sans', fg: o.fg, bg: o.bg, look: o.look ?? 'panel', border: o.border, w: o.w ?? 512, h: o.h ?? 128 });
  return name;
}
/** A sign painted by hand. */
export function sgPaint(name: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): string {
  NA.reg(name, w, h, paint);
  return name;
}
export { glowText, text, glowMat };
