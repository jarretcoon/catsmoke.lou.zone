import * as THREE from 'three';
import { CATALOGS } from '../shopCatalogs';
import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, vcMat, glassMat, type GateBox, type PeopleLists } from './interiorKit';
import { sofaSeats } from './seats';
import { canvasTex, lazyParts, mapLit } from './themedKit';
import { looksUsable } from './usable';
import { deskCatalog, fixtureSpot } from './walkinFixtures';
import { SignSheet, islandBar, pile, storefront, wrapDraw } from './walkinKit';
import './walkinCatalogsNew';

/** The colours of what a gift shop has in its windows. */
const GIFTS = [0xc8302a, 0x1c4a8a, 0xe0b040, 0xf0e6d2, 0x2c7a5c, 0xd86a94, 0x3a2a4a, 0x4aa0c8] as const;

/*
 * What the casinos that are only on the true-size map share (the Vanderpump, Casino Royale, the Strat, the Sahara). Each floor is buildCasinoFloor's
 * (casinos.ts: walls, slots, tables, cage, guards) with the property's own things over it, and those are added here in pairs: what the game needs at once
 * (the solid, the seat, the counter that answers F) and what is drawn when Lou comes near (lazyInterior), so the two can never be apart.
 */

type Draw = (k: Kit, ppl: PeopleLists, sheet: SignSheet) => void;
export interface BarLook {
  top: number;
  front: number;
  trim: number;
  stool: number;
  glow: number;
  bartender: [number, number];
}

export class Fitout {
  private readonly draws: Draw[] = [];
  readonly sheet: SignSheet;
  constructor(readonly b: WorldBuilder, readonly name: string, sheet: [number, number] = [1024, 512]) {
    this.sheet = new SignSheet(sheet);
  }

  /** Only drawn: nothing the game has to know about. */
  draw(fn: Draw): void {
    this.draws.push(fn);
  }

  /** A solid block of the floor plan, drawn by `fn`. */
  solid(x0: number, x1: number, z0: number, z1: number, h: number, fn?: Draw): void {
    this.b.collider(x0, x1, z0, z1, 0, h, true);
    if (fn) this.draws.push(fn);
  }

  /** An island bar with its stools, its keepers and its card. Round when d is 0 (w across). `y`: the floor it stands on, for one upstairs. */
  bar(x: number, z: number, w: number, d: number, look: BarLook, catalog: string, label: string, hint: string, seed: number, y = 0): void {
    const round = d === 0;
    const hw = w / 2 + (round ? 0.25 : 0.1);
    const hd = round ? hw : d / 2 + 0.1;
    this.b.collider(x - hw, x + hw, z - hd, z + hd, y, y + 1.15, true);
    // the line in front of the counter, on the side that faces the middle of the floor: its reach covers the stools
    this.b.shopSpots.push({
      kind: 'bar',
      catalog,
      position: new THREE.Vector3(round ? x : x - w / 2 + 0.8, y, z + hd + 1.2),
      end: round ? undefined : new THREE.Vector3(x + w / 2 - 0.8, y, z + hd + 1.2),
      radius: 2,
      label,
      hint,
    });
    this.draws.push((k, ppl) => {
      const here: PeopleLists = { seated: [], standing: [] };
      k.at(0, y, 0, 0, () => islandBar(k, x, z, w, round ? w : d, look, here, seed, round));
      for (const p of here.seated) ppl.seated.push({ ...p, y: (p.y ?? 0) + y });
      for (const p of here.standing) ppl.standing.push({ ...p, y: (p.y ?? 0) + y });
    });
    // (a zone has no height: one upstairs would name the floor below it)
    if (!y) this.b.zone(label, x - hw - 2, x + hw + 2, z - hd - 2, z + hd + 2);
  }

  /** The front desk against a wall: `rot` turns its guest side (0 looks to +z). */
  desk(x: number, z: number, rot: number, w: number, look: { body: number; top: number; line: number; back: number; shirt: number; vest: number }, sign: { text: string; sub: string; fg: string; bg: string; family?: string }): void {
    const alongX = Math.abs(Math.sin(rot)) < 0.5;
    const s = Math.round(alongX ? Math.cos(rot) : Math.sin(rot));
    const hw = w / 2;
    if (alongX) this.b.collider(x - hw, x + hw, z - 0.45, z + 0.45, 0, 1.2, true);
    else this.b.collider(x - 0.45, x + 0.45, z - hw, z + hw, 0, 1.2, true);
    const out = 1.3 * s;
    const u = hw - 0.7;
    fixtureSpot(this.b, {
      catalog: deskCatalog(this.name),
      label: `${this.name} Front Desk`,
      hint: 'a map, mints, a Do Not Disturb sign',
      ...(alongX ? { x: x - u, z: z + out, ex: x + u, ez: z + out } : { x: x + out, z: z - u, ex: x + out, ez: z + u }),
      radius: 1.8,
    });
    if (alongX) looksUsable('desk', x, z + out);
    else looksUsable('desk', x + out, z);
    const px = this.sheet.text(512, 96, sign.text, sign.fg, sign.bg, sign.family, sign.sub);
    this.draws.push((k, ppl, sheet) => {
      k.at(x, 0, z, rot, () => {
        k.box(vcMat(0.45), look.body, 0, 0.57, 0, w, 1.14, 0.8);
        k.box(vcMat(0.2, 0.3), look.top, 0, 1.17, 0, w + 0.2, 0.06, 0.95);
        k.box(glowMat(), look.line, 0, 0.09, 0.42, w - 0.3, 0.05, 0.03);
        k.box(vcMat(0.7), look.back, 0, 1.7, -1.36, w, 3.4, 0.08);
        k.box(glowMat(), look.line, 0, 3.44, -1.3, w, 0.06, 0.06);
        sheet.quad(k, px, 0, 2.6, -1.3, Math.min(w - 0.8, 4.4), Math.min(w - 0.8, 4.4) * 0.1875);
        for (let i = 0; i < 3; i++) k.box(glowMat(), 0x9ab8d8, (i - 1) * (w / 3), 1.4, 0.12, 0.44, 0.3, 0.03, Math.PI);
      });
      const n = [-1, 0, 1];
      for (const i of n) {
        const du = i * (w / 3);
        ppl.standing.push({ x: alongX ? x + du : x - 0.75 * s, z: alongX ? z - 0.75 * s : z + du, rot, shirt: look.shirt, vest: look.vest });
      }
    });
  }

  /** A counter or shop in the wall that answers F, `w` wide, looking out along `rot`. `y`: the floor it stands on, for one upstairs. */
  shop(x: number, z: number, rot: number, w: number, h: number, frame: number, sign: { text: string; fg: string; bg: string; family?: string; sub?: string }, catalog: string, label: string, hint: string, glass = 0xfff0d8, sales?: number, show?: (k: Kit, x: number, z: number, i: number) => void, y = 0): void {
    const px = this.sheet.text(384, 60, sign.text, sign.fg, sign.bg, sign.family ?? '"Arial Black", Impact, sans-serif', sign.sub);
    const out = 1.2;
    this.b.shopSpots.push({ kind: 'store', catalog, position: new THREE.Vector3(x + Math.sin(rot) * out, y, z + Math.cos(rot) * out), radius: 2.1, label, hint });
    this.draws.push((k, _ppl, sheet) => k.at(0, y, 0, 0, () => storefront(k, sheet, px, x, z, rot, w, h, frame, glass, sales, undefined, undefined, show, GIFTS)));
  }

  /**
   * A food counter in the wall that answers F, `w` wide, looking out along `rot`: the menu in lights behind a clerk, cups, and a glass case of what it sells.
   * Its name hangs over all that, so nothing stands in front of it. `y`: the floor it stands on, for one upstairs.
   */
  food(x: number, z: number, rot: number, w: number, h: number, frame: number, sign: { text: string; fg: string; bg: string; family?: string; sub?: string }, catalog: string, label: string, hint: string, glow: number, wares: [number, number], clerk: { shirt: number; vest: number }, y = 0): void {
    const px = this.sheet.text(384, 60, sign.text, sign.fg, sign.bg, sign.family ?? '"Arial Black", Impact, sans-serif', sign.sub);
    // what the counter really sells, with its prices, half on each board
    const { items } = CATALOGS[catalog];
    const half = Math.ceil(items.length / 2);
    const menus = [items.slice(0, half), items.slice(half)].map((mine) =>
      this.sheet.add(300, 90, (ctx, mw, mh) => {
        ctx.fillStyle = '#17120e';
        ctx.fillRect(0, 0, mw, mh);
        ctx.fillStyle = '#fff0cc';
        ctx.font = '600 18px Georgia, serif';
        ctx.textBaseline = 'middle';
        mine.forEach((d, i) => {
          const line = ((i + 0.5) * mh) / mine.length;
          ctx.textAlign = 'left';
          ctx.fillText(d.name, 12, line, mw - 76);
          ctx.textAlign = 'right';
          ctx.fillText(`$${d.price}`, mw - 12, line);
        });
      }),
    );
    const [sx, sz] = [Math.sin(rot), Math.cos(rot)];
    const at = (u: number, n: number): [number, number] => [x + sx * n + sz * u, z + sz * n - sx * u];
    const [ax, az] = at(-w / 2, 0.5);
    const [cx, cz] = at(w / 2, 1.1);
    this.b.collider(Math.min(ax, cx), Math.max(ax, cx), Math.min(az, cz), Math.max(az, cz), y, y + 1.35, true);
    const [px0, pz0] = at(0, 1.6);
    this.b.shopSpots.push({ kind: 'store', catalog, position: new THREE.Vector3(px0, y, pz0), radius: 2, label, hint });
    this.draws.push((k, ppl, sheet) => {
      k.at(x, y, z, rot, () => {
        k.box(vcMat(0.7), 0x2a2018, 0, h / 2, 0.05, w, h, 0.1);
        for (const s of [-1, 1]) k.box(vcMat(0.4, 0.5), frame, s * (w / 2 - 0.12), h / 2, 0.55, 0.24, h, 1.1);
        k.box(vcMat(0.4, 0.5), frame, 0, h - 0.1, 0.55, w, 0.2, 1.1);
        k.box(glowMat(), glow, 0, h - 0.21, 0.55, w - 0.6, 0.02, 0.5);
        // the name on a board under the canopy's edge, the menu on the wall
        sheet.quad(k, px, 0, h - 0.62, 1.12, Math.min(w - 0.5, 5.2), 0.8);
        k.box(vcMat(0.4, 0.5), frame, 0, h - 0.62, 1.05, Math.min(w - 0.4, 5.4), 0.9, 0.1);
        const m = Math.min((w - 1.2) / 2, 2.6);
        // (a box in front of whatever pier the room's own wall has there, and over the clerk's head)
        const my = Math.min(2.3, h - 1.16 - m * 0.15);
        k.box(vcMat(0.4, 0.5), frame, 0, my, 0.3, m * 2 + 0.44, m * 0.3 + 0.12, 0.3);
        menus.forEach((q, i) => sheet.quad(k, q, (i ? 1 : -1) * (m / 2 + 0.06), my, 0.456, m, m * 0.3));
        k.box(glowMat(), glow, 0, 1.5, 0.13, w - 0.6, 0.03, 0.03);
        for (let i = 0; i < 9; i++) k.cyl(vcMat(0.5), i % 3 ? 0xf4efe6 : wares[1], -w / 2 + 0.6 + (i * (w - 1.2)) / 8, 1.24, 0.2, 0.05, 0.04, 0.14, 8);
        // the counter, its glass case on one half and the till on the other
        k.box(vcMat(0.5), frame, 0, 0.5, 0.8, w - 0.24, 1, 0.55);
        k.box(vcMat(0.2, 0.2), 0xe9e2d6, 0, 1.02, 0.8, w - 0.2, 0.05, 0.62);
        k.box(glowMat(), glow, 0, 0.1, 1.09, w - 0.5, 0.04, 0.03);
        const cw = w * 0.44;
        const mid = -w / 2 + 0.3 + cw / 2;
        k.box(glowMat(), glow, mid, 1.47, 0.72, cw - 0.06, 0.02, 0.06);
        for (let r = 0; r < 2; r++)
          for (let i = 0; i < 7; i++) {
            const u = mid - cw / 2 + 0.2 + (i * (cw - 0.4)) / 6;
            const c = wares[(i + r) % 2];
            if ((i + r) % 3) k.cyl(vcMat(0.7), c, u, 1.09 + r * 0.2, 0.86 - r * 0.12, 0.085, 0.095, 0.08, 10);
            else k.box(vcMat(0.7), c, u, 1.09 + r * 0.2, 0.86 - r * 0.12, 0.17, 0.08, 0.12);
          }
        k.box(vcMat(0.3, 0.3), 0xf4efe6, mid, 1.235, 0.74, cw - 0.08, 0.015, 0.2);
        k.box(glassMat(), 0xffffff, mid, 1.27, 1.03, cw, 0.42, 0.02);
        k.box(vcMat(0.3, 0.6), 0xc8c2b6, mid, 1.49, 0.85, cw, 0.03, 0.4);
        k.box(vcMat(0.4), 0x1a1a1e, w * 0.24, 1.14, 0.8, 0.34, 0.2, 0.3);
        k.box(glowMat(), 0x9ad0e8, w * 0.24, 1.33, 0.72, 0.3, 0.2, 0.03, Math.PI);
      });
      const [qx, qz] = at(w * 0.24, 0.3);
      ppl.standing.push({ x: qx, y, z: qz, rot, shirt: clerk.shirt, vest: clerk.vest });
    });
  }

  /** A club chair anybody can sit in, with a guest already in it when `guest`. */
  chair(x: number, z: number, rot: number, cloth: number, legs: number, guest = false): void {
    this.b.collider(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0, 0.45, true);
    if (!guest) this.b.seat({ kind: 'chair', x, y: 0, z, h: 0.47, yaw: rot, furniture: true, reach: 1.5 });
    this.draws.push((k, ppl) => {
      k.at(x, 0, z, rot, () => {
        k.box(vcMat(0.75), cloth, 0, 0.36, 0.02, 0.72, 0.2, 0.7);
        // a tub back: seven staves round the seat
        for (let i = 0; i < 7; i++) {
          const a = Math.PI + (i / 6 - 0.5) * Math.PI * 1.02;
          k.box(vcMat(0.75), cloth, Math.sin(a) * 0.4, 0.56, Math.cos(a) * 0.38, 0.24, 0.6, 0.1, a);
        }
        for (const [lx, lz] of [[-0.28, -0.26], [0.28, -0.26], [-0.28, 0.28], [0.28, 0.28]]) k.cyl(vcMat(0.35, 0.7), legs, lx, 0.13, lz, 0.025, 0.02, 0.26, 5);
      });
      if (guest) ppl.seated.push({ x: x + Math.sin(rot) * 0.05, y: 0.02, z: z + Math.cos(rot) * 0.05, rot, shirt: GUEST_SHIRTS[Math.abs(Math.round(x * 7 + z * 3)) % GUEST_SHIRTS.length] });
    });
  }

  /** A straight sofa with free seats (guests at `taken`, metres from the middle). */
  sofa(x: number, z: number, rot: number, w: number, cloth: number, legs: number, taken: number[] = []): void {
    const alongX = Math.abs(Math.sin(rot)) < 0.5;
    this.b.collider(x - (alongX ? w / 2 : 0.48), x + (alongX ? w / 2 : 0.48), z - (alongX ? 0.48 : w / 2), z + (alongX ? 0.48 : w / 2), 0, 0.45, true);
    sofaSeats(this.b, x, z, rot, w, 0.47, taken);
    this.draws.push((k, ppl) => {
      k.at(x, 0, z, rot, () => {
        k.box(vcMat(0.8), cloth, 0, 0.35, 0.03, w, 0.22, 0.86);
        const n = Math.max(2, Math.round(w / 0.45));
        for (let i = 0; i < n; i++) k.box(vcMat(0.8), cloth, -w / 2 + (w / n) * (i + 0.5), 0.72, -0.36, w / n - 0.03, 0.62, 0.2); // channel-tufted back
        for (const s of [-1, 1]) k.box(vcMat(0.8), cloth, s * (w / 2 - 0.08), 0.52, 0.02, 0.18, 0.34, 0.86);
        for (const s of [-1, 1]) for (const t of [-1, 1]) k.cyl(vcMat(0.35, 0.7), legs, s * (w / 2 - 0.14), 0.12, t * 0.32, 0.03, 0.02, 0.24, 5);
      });
      for (const u of taken) ppl.seated.push({ x: x + Math.cos(rot) * u, y: 0.02, z: z - Math.sin(rot) * u, rot, shirt: GUEST_SHIRTS[Math.abs(Math.round(x * 5 + u * 9)) % GUEST_SHIRTS.length] });
    });
  }

  /** A low round table with a drink on it. */
  lowTable(x: number, z: number, top: number, leg: number): void {
    this.solid(x - 0.38, x + 0.38, z - 0.38, z + 0.38, 0.5, (k) => {
      k.cyl(vcMat(0.25, 0.2), top, x, 0.48, z, 0.42, 0.42, 0.05, 18);
      k.cyl(vcMat(0.35, 0.7), leg, x, 0.24, z, 0.05, 0.2, 0.46, 10);
      k.cyl(glowMat(), 0xffd9a0, x + 0.12, 0.57, z, 0.035, 0.03, 0.12, 6);
      k.cyl(glowMat(), 0xe88a5a, x - 0.14, 0.56, z + 0.1, 0.04, 0.02, 0.1, 6);
    });
  }

  /** Draws everything added so far into a kit of the room's own (a room with moving parts, or with more people than one batch). */
  each(k: Kit, ppl: PeopleLists): void {
    for (const d of this.draws) d(k, ppl, this.sheet);
  }

  /** Everything added so far is drawn as one piece when Lou is near and the room can be seen. It is put together one thing at a time (see WorldBuilder.prebuild). */
  finish(id: string, gate: GateBox): void {
    const { draws, sheet } = this;
    lazyParts(this.b, `interior:${id}-look`, gate, function* (group) {
      const k = new Kit();
      const ppl: PeopleLists = { seated: [], standing: [] };
      let n = 0;
      yield* sheet.painting();
      for (const d of draws) {
        d(k, ppl, sheet);
        yield `look ${++n}`;
      }
      yield* k.flushing(group);
      buildPeople(group, 'sit', ppl.seated);
      yield 'seated';
      buildPeople(group, 'stand', ppl.standing);
      return [];
    });
  }
}

const carpets = new Map<string, THREE.MeshStandardMaterial>();
/**
 * A property's own carpet: a seamless tile painted once. `wrap` draws a motif at a spot and again over the edges it crosses. A `gloss` (0 to 1) makes it a
 * floor of stone: smooth, without a pile.
 */
export function carpet(id: string, base: string, paint: (ctx: CanvasRenderingContext2D, S: number, wrap: (x: number, y: number, r: number, fn: (x: number, y: number) => void) => void) => void, gloss = 0): THREE.MeshStandardMaterial {
  let m = carpets.get(id);
  if (!m) {
    m = mapLit(
      canvasTex(
        512,
        512,
        (ctx, w, h) => {
          ctx.fillStyle = base;
          ctx.fillRect(0, 0, w, h);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          paint(ctx, w, (x, y, r, fn) => wrapDraw(w, h, x, y, r, fn));
          if (!gloss) pile(ctx, w, h, 11, 7000);
        },
        true,
      ),
      gloss ? 1 - gloss : 0.94,
    );
    carpets.set(id, m);
  }
  return m;
}
