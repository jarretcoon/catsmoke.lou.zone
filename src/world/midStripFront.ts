import * as THREE from 'three';
import type { ShopKind, WorldBuilder } from './builder';
import type { FrontInterior, ShopAtlas, SignSpec } from './frontAtlas';
import type { Interior } from './linqAtlas';
import { aq, patioTable, stringLights, type Pools } from './frontKit';
import { glowMat, Kit, kitDoor, vcMat } from './interiorKit';

/*
 * Shopfronts for the south half of the Strip (Flamingo → Tropicana), the sibling of frontKit.ts'
 * `storefront` with two additions: a front can face any of the four directions (Harmon Corner and the
 * Miracle Mile face south onto Harmon Ave, Planet Hollywood's north flank faces north onto Paris Dr), and
 * one data row builds the sign, the shop spot, the map building and the zone together.
 *
 * `facing` is the direction the front looks: a shop on the EAST side of the Strip looks 'west', one on the
 * west side looks 'east'. Inside `k.at(...)` local +z points out to the street and local +x runs along the
 * front (south for 'west', north for 'east', east for 'south', west for 'north').
 */

export type Facing = 'west' | 'east' | 'south' | 'north';

export interface SFront {
  id: string;
  facing: Facing;
  /** Facade plane: |x| for 'west'/'east' fronts (the east side is +x), z for 'south'/'north' fronts. */
  plane: number;
  /** Extent along the facade (a0 < a1): z for 'west'/'east', x for 'south'/'north'. */
  a0: number;
  a1: number;
  /** Depth of the building behind the facade, and height. */
  d: number;
  h: number;
  wall: number;
  trim: number;
  /** The fascia sign: its text and look (registered in the atlas as `fs:<id>`). */
  sign: SignSpec;
  /** Sign height in metres (width follows the sign's aspect ratio). */
  signH?: number;
  groundH?: number;
  win: FrontInterior | Interior;
  style?: 'brick' | 'stone' | 'modern' | 'stucco' | 'glass';
  awning?: string;
  /** Awning projection (default 1.6). */
  awnDepth?: number;
  /** Patio depth out onto the sidewalk (tables, rail, string lights). */
  patio?: number;
  /** Projecting blade sign (atlas region name, tall). */
  blade?: string;
  /** A second sign higher up (a roof-line name). */
  topSign?: string;
  topSignH?: number;
  /** A working shop: opens a catalog dialog (menu in midStripCatalogs.ts). */
  shop?: { kind?: ShopKind; catalog: string; label: string; hint?: string };
  /** Map/zone label when it's not a shop. */
  label?: string;
  /** Skip the collider (something else already blocks this lot). */
  noCollider?: boolean;
  pool?: number;
  softSign?: boolean;
  /** World coordinate (along the facade) of the door; default the middle pane. */
  doorAt?: number;
  /** Skip the building/zone registrations (an addition to a place that already has them). */
  noMap?: boolean;
}

const M = () => vcMat(0.8);
const MET = () => vcMat(0.45, 0.5);

export function frameOf(s: Pick<SFront, 'facing' | 'plane' | 'a0' | 'a1'>): { x: number; z: number; ry: number; ox: number; oz: number; along: number } {
  const mid = (s.a0 + s.a1) / 2;
  switch (s.facing) {
    case 'west':
      return { x: s.plane, z: mid, ry: -Math.PI / 2, ox: -1, oz: 0, along: s.a1 - s.a0 };
    case 'east':
      return { x: -s.plane, z: mid, ry: Math.PI / 2, ox: 1, oz: 0, along: s.a1 - s.a0 };
    case 'south':
      return { x: mid, z: s.plane, ry: 0, ox: 0, oz: 1, along: s.a1 - s.a0 };
    case 'north':
      return { x: mid, z: s.plane, ry: Math.PI, ox: 0, oz: -1, along: s.a1 - s.a0 };
  }
}

/** The sign's atlas name for a front. */
export const signName = (id: string): string => `fs:${id}`;

/** Register every front's sign in the atlas (call before the atlas is first used). */
export function registerSigns(A: ShopAtlas, fronts: SFront[]): void {
  for (const s of fronts) if (!A.has(signName(s.id))) A.sign(signName(s.id), s.sign);
}

/** One shopfront. */
export function shopFront(b: WorldBuilder, k: Kit, A: ShopAtlas, s: SFront, pools?: Pools): void {
  const f = frameOf(s);
  const w = f.along - 0.08;
  const wall = M();
  const trimM = M();
  const dark = MET();
  const SM = A.signMat(b);
  const WM = A.winMat(b);
  const groundH = s.groundH ?? 4.3;
  const style = s.style ?? 'stucco';
  const alongX = s.facing === 'south' || s.facing === 'north';
  if (!s.noCollider) {
    // the footprint: `d` deep behind the facade plane
    const x0 = f.x + Math.min(0, -f.ox * s.d) - (alongX ? f.along / 2 : 0);
    const x1 = f.x + Math.max(0, -f.ox * s.d) + (alongX ? f.along / 2 : 0);
    const z0 = f.z + Math.min(0, -f.oz * s.d) - (alongX ? 0 : f.along / 2);
    const z1 = f.z + Math.max(0, -f.oz * s.d) + (alongX ? 0 : f.along / 2);
    b.collider(x0, x1, z0, z1, 0, s.h, true);
  }
  // door position along the front in local x
  const doorWorld = s.doorAt ?? (s.a0 + s.a1) / 2;
  const mid = (s.a0 + s.a1) / 2;
  const sgn = s.facing === 'west' || s.facing === 'south' ? 1 : -1;
  const doorLocal = (doorWorld - mid) * sgn;
  k.at(f.x, 0, f.z, f.ry, () => {
    k.box(wall, s.wall, 0, s.h / 2, -s.d / 2, w, s.h, s.d);
    // ground floor: glass panes with the painted interior, a door
    const glassW = w - 0.9;
    const paneTarget = style === 'glass' ? 3.4 : 2.8;
    // always a window beside the door, even on a narrow shop
    const panes = Math.max(2, Math.round(glassW / paneTarget));
    const pw = glassW / panes;
    const door = Math.max(0, Math.min(panes - 1, Math.floor((doorLocal + glassW / 2) / pw)));
    const glassTop = style === 'glass' ? groundH - 0.25 : Math.min(3.9, groundH - 0.3);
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
    // pilasters
    if (style !== 'glass') for (const sd of [-1, 1]) k.box(trimM, s.trim, sd * (w / 2 - 0.25), s.h / 2, 0.08, 0.5, s.h, 0.3);
    else for (const sd of [-1, 1]) k.box(dark, 0x2a2a30, sd * (w / 2 - 0.12), s.h / 2, 0.06, 0.24, s.h, 0.2);
    // sign band + sign
    const sn = signName(s.id);
    if (A.has(sn)) {
      const r = A.rect(sn);
      // the sign sits centred between the lintel and the cornice; it never gets squeezed to fit a narrow
      // shop (it shrinks, keeping its proportions) and never runs under the cornice
      const gap = s.h - 0.3 - (groundH + 0.14);
      const sh = Math.min(s.signH ?? 1.0, gap - 0.16, ((w - 1.0) * r[3]) / r[2]);
      const sw = (sh * r[2]) / r[3];
      const sy = groundH + 0.14 + gap / 2;
      if (style !== 'glass') k.box(dark, style === 'modern' ? 0x0c0c0e : s.trim, 0, sy, 0.1, Math.min(w - 0.7, sw + 0.3), sh + 0.14, 0.22);
      aq(k, A, s.softSign ? A.softSignMat(b) : SM, sn, 0, sy, 0.22, sw, sh);
    }
    k.box(trimM, s.trim, 0, groundH, 0.18, w, 0.22, 0.4);
    // upper floors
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
    if (s.topSign && A.has(s.topSign)) {
      const r = A.rect(s.topSign);
      const th = s.topSignH ?? 1.4;
      const tw = Math.min(w - 0.6, (th * r[2]) / r[3]);
      aq(k, A, SM, s.topSign, 0, s.h - th / 2 - 0.55, 0.12, tw, th);
    }
    k.box(trimM, style === 'glass' ? 0xd8d8dc : s.trim, 0, s.h - 0.15, 0.1, w + 0.1, 0.3, 0.4);
    // awning: sloped striped canvas with a valance
    if (s.awning) {
      const aw = Math.min(w - 0.8, 9);
      const depth = s.awnDepth ?? 1.6;
      const slope = Math.atan2(0.7, depth);
      const len = Math.hypot(depth, 0.7);
      const ay = Math.min(3.95, groundH - 0.35);
      aq(k, A, A.litMat(), s.awning, 0, ay - 0.35, depth / 2 + 0.1, aw, len, 0, -Math.PI / 2 + slope);
      aq(k, A, A.litMat(), s.awning, 0, ay - 0.88, depth + 0.1, aw, 0.34);
      for (const sd of [-1, 1]) k.box(MET(), 0x111111, sd * (aw / 2), ay - 0.4, depth / 2 + 0.1, 0.04, 0.04, depth);
    }
    if (s.blade && A.has(s.blade)) {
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
  // the rail's colliders (patios): leave a gap at the door
  const out = (n: number): { x: number; z: number } => ({ x: f.x + f.ox * n, z: f.z + f.oz * n });
  if (s.patio) {
    const pw2 = Math.min(w - 0.6, 12);
    const p = out(s.patio);
    if (alongX) {
      b.collider(f.x - pw2 / 2, f.x - 0.9, p.z - 0.15, p.z + 0.15, 0, 1.0, true);
      b.collider(f.x + 0.9, f.x + pw2 / 2, p.z - 0.15, p.z + 0.15, 0, 1.0, true);
    } else {
      b.collider(p.x - 0.15, p.x + 0.15, f.z - pw2 / 2, f.z - 0.9, 0, 1.0, true);
      b.collider(p.x - 0.15, p.x + 0.15, f.z + 0.9, f.z + pw2 / 2, 0, 1.0, true);
    }
  }
  if (s.shop) {
    const sp = out(s.patio ? s.patio + 1 : 1.3);
    const px = alongX ? doorWorld : sp.x;
    const pz = alongX ? sp.z : doorWorld;
    b.shopSpots.push({ kind: s.shop.kind ?? 'store', position: new THREE.Vector3(px, 0, pz), radius: 2.6, label: s.shop.label, catalog: s.shop.catalog, hint: s.shop.hint });
  }
  if (pools) {
    const c = new THREE.Color(s.pool ?? s.trim).lerp(new THREE.Color(0xffd29a), s.pool ? 0 : 0.55);
    const p = out(2.4);
    if (alongX) pools.add(p.x, p.z, 4.6, w * 0.95, c.getHex());
    else pools.add(p.x, p.z, w * 0.95, 4.6, c.getHex());
  }
  if (!s.noMap) {
    const label = s.shop?.label ?? s.label ?? s.id;
    const cx = f.x - (f.ox * s.d) / 2;
    const cz = f.z - (f.oz * s.d) / 2;
    b.building(cx, cz, alongX ? f.along : s.d, alongX ? s.d : f.along, `#${new THREE.Color(s.wall).getHexString()}`, label);
    const pat = (s.patio ?? 0) + 1.5;
    const bx0 = alongX ? s.a0 : Math.min(f.x - f.ox * s.d, f.x + f.ox * pat);
    const bx1 = alongX ? s.a1 : Math.max(f.x - f.ox * s.d, f.x + f.ox * pat);
    const bz0 = alongX ? Math.min(f.z - f.oz * s.d, f.z + f.oz * pat) : s.a0;
    const bz1 = alongX ? Math.max(f.z - f.oz * s.d, f.z + f.oz * pat) : s.a1;
    b.zone(label, bx0, bx1, bz0, bz1);
  }
  void glowMat;
}
