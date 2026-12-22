/** The counters: what stands on and behind each of them is what it sells (menus.ts): bottles and taps, a pizza case and its oven, a taco line, fryers and warmers. */
import * as THREE from 'three';
import { Draft, K, polar } from './kit.ts';
import type { Kind, Rgb } from './kit.ts';
import { BACK_OFF } from './plan.ts';
import type { Stood } from './plan.ts';

const STEEL: Rgb = [0.3, 0.32, 0.36];
const PALE: Rgb = [0.55, 0.57, 0.62];
const DARK: Rgb = [0.06, 0.065, 0.08];
const ICE: Rgb = [0.55, 0.85, 1];
const WARM: Rgb = [1, 0.62, 0.26];
const CRUST: Rgb = [0.62, 0.34, 0.12];
const CHEESE: Rgb = [0.95, 0.68, 0.2];
const RED: Rgb = [0.75, 0.1, 0.06];
const GREEN: Rgb = [0.25, 0.55, 0.14];

type What = 'bar' | 'drinks' | 'grill' | 'chicken' | 'pizza' | 'tacos';
const WHAT: Record<string, What> = { 'lobby-bar': 'drinks', 'west-bar': 'grill', 'east-bar': 'chicken', 'east-200': 'pizza', 'east-300': 'tacos' };
const POPCORN = new Set(['atrium-bar', 'gallery-bar']);

/** Draws in the counter's own frame: x along its front (positive with the bearing), o out from its middle (the guests are at minus o). */
class Bench {
  constructor(
    readonly d: Draft,
    readonly c: Stood
  ) {}
  box(x: number, o: number, y: number, w: number, h: number, deep: number, c: Rgb, kind: Kind = K.paint, u = 0, skip = 'b'): void {
    const r = this.c.r + o;
    this.d.boxAt(this.c.phi + x / r, r, this.c.y + y, w, h, deep, c, kind, u, skip);
  }
  drum(x: number, o: number, y: number, h: number, r0: number, r1: number, c: Rgb, kind: Kind = K.paint, u = 0, top = true, seg = 14): void {
    const r = this.c.r + o;
    const [t, s] = polar(r, this.c.phi + x / r);
    this.d.drum(t, s, this.c.y + y, this.c.y + y + h, r0, r1, seg, c, kind, { u, top });
  }
  /** A three.js shape made at the origin, x along the front, z towards the guests. */
  add(g: THREE.BufferGeometry, x: number, o: number, y: number, c: Rgb, kind: Kind = K.paint, u = 0): void {
    const r = this.c.r + o;
    const phi = this.c.phi + x / r;
    const [t, s] = polar(r, phi);
    this.d.add(g, new THREE.Matrix4().makeRotationY(Math.PI - phi).setPosition(-t, this.c.y + y, s), c, kind, u);
  }
  /** A case with glass sides: only its edges are drawn, and the light along its top. */
  glassCase(x: number, o: number, y: number, w: number, h: number, deep: number, light: Rgb): void {
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(x + (a * w) / 2, o + (b * deep) / 2, y, 0.03, h, 0.03, STEEL, K.paint, 0, 'tb');
    this.box(x, o, y + h, w + 0.05, 0.05, deep + 0.05, STEEL, K.paint, 0, '');
    this.box(x, o, y + h - 0.02, w - 0.06, 0.02, deep * 0.5, light, K.shine, 1.5, '');
    this.box(x, o, y, w, 0.03, deep, PALE);
  }
}

/** A round pizza lying at a height, a little tipped to the guests. */
function pizza(b: Bench, x: number, o: number, y: number, r: number, n: number, tip = 0.35): void {
  const at = (g: THREE.BufferGeometry, up: number): THREE.BufferGeometry => g.translate(0, up, 0).rotateX(tip);
  b.add(at(new THREE.CylinderGeometry(r, r, 0.035, 20), 0), x, o, y, CRUST, K.shine, 0.55);
  b.add(at(new THREE.CylinderGeometry(r * 0.87, r * 0.87, 0.02, 20), 0.02), x, o, y, CHEESE, K.shine, 0.62);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const q = r * 0.74 * Math.sqrt((i + 0.6) / n);
    b.add(at(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 7).translate(Math.cos(a) * q, 0, Math.sin(a) * q), 0.036), x, o, y, RED, K.shine, 0.75);
  }
}

function shelves(b: Bench, x0: number, x1: number): void {
  // coolers under two shelves of bottles
  const o = b.c.d / 2 + BACK_OFF - 0.3;
  const n = Math.max(1, Math.round((x1 - x0) / 1.1));
  const tint: Rgb[] = [[0.2, 0.9, 0.5], [1, 0.55, 0.15], [0.3, 0.6, 1], [1, 0.25, 0.3], [0.95, 0.9, 0.7]];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) / n) * (x1 - x0);
    b.box(x, o - 0.02, 0.12, 0.98, 1.2, 0.06, [0.5, 0.8, 1], K.shine, 0.35, 'tb');
    for (let row = 0; row < 2; row++) for (let k = 0; k < 6; k++) b.box(x + (k - 2.5) * 0.15, o - 0.08, 0.24 + row * 0.56, 0.085, 0.24, 0.05, tint[(i * 3 + k + row) % 5], K.shine, 0.55);
    for (let row = 0; row < 2; row++) {
      b.box(x, o - 0.1, 1.5 + row * 0.46, 1.02, 0.03, 0.26, ICE, K.shine, 0.7, '');
      for (let k = 0; k < 7; k++) b.box(x + (k - 3) * 0.14, o - 0.1, 1.53 + row * 0.46, 0.07, 0.24 + 0.06 * ((k * 7 + i) % 3), 0.07, tint[(k * 2 + i + row * 3) % 5], K.shine, 0.3);
    }
  }
}

/** A row of beer taps on the counter. */
function taps(b: Bench, x: number): void {
  const h = b.c.h;
  b.box(x, 0.1, h, 1.3, 0.05, 0.3, STEEL);
  for (const s of [-1, 1]) b.drum(x + s * 0.5, 0.15, h, 0.42, 0.04, 0.04, PALE);
  b.box(x, 0.15, h + 0.4, 1.3, 0.1, 0.1, PALE, K.paint, 0, '');
  const c: Rgb[] = [[0.9, 0.5, 0.1], [0.2, 0.5, 0.95], [0.85, 0.15, 0.15], [0.9, 0.85, 0.7]];
  c.forEach((q, i) => {
    b.box(x - 0.48 + i * 0.32, 0.04, h + 0.5, 0.06, 0.24, 0.05, q, K.shine, 0.7);
    b.drum(x - 0.48 + i * 0.32, 0.02, h + 0.3, 0.12, 0.012, 0.018, STEEL, K.paint, 0, false, 6);
  });
}

function popcorn(b: Bench, x: number): void {
  const h = b.c.h;
  b.box(x, 0.02, h, 0.72, 0.12, 0.6, RED);
  b.glassCase(x, 0.02, h + 0.12, 0.7, 0.62, 0.56, WARM);
  b.box(x, 0.02, h + 0.79, 0.78, 0.14, 0.64, RED, K.paint, 0, '');
  // the heap of popcorn
  const heap = new THREE.SphereGeometry(0.31, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 0.8);
  b.add(heap, x, 0.02, h + 0.15, [1, 0.86, 0.5], K.shine, 0.8);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    const q = 0.29 * Math.sqrt((i + 0.5) / 26);
    b.box(x + Math.cos(a) * q, 0.02 + Math.sin(a) * q * 0.8, h + 0.15 + 0.23 * Math.sqrt(Math.max(0, 1 - (q / 0.31) ** 2)), 0.05, 0.045, 0.05, i % 3 ? [1, 0.93, 0.72] : [1, 0.76, 0.3], K.shine, 0.9);
  }
  b.drum(x, 0.02, h + 0.48, 0.16, 0.12, 0.14, PALE, K.paint, 0, false);
}

function soda(b: Bench, x: number): void {
  const h = b.c.h;
  b.box(x, 0.1, h, 1.1, 0.06, 0.55, STEEL);
  b.box(x, 0.24, h, 1.1, 0.72, 0.26, DARK);
  b.box(x, 0.02, h + 0.5, 1.1, 0.3, 0.3, DARK, K.paint, 0, '');
  const c: Rgb[] = [[0.85, 0.08, 0.06], [0.1, 0.55, 0.2], [0.95, 0.5, 0.05], [0.15, 0.3, 0.9], [0.95, 0.85, 0.2]];
  c.forEach((q, i) => {
    b.box(x - 0.42 + i * 0.21, -0.135, h + 0.56, 0.17, 0.18, 0.012, q, K.shine, 0.85, '');
    b.drum(x - 0.42 + i * 0.21, -0.04, h + 0.42, 0.09, 0.02, 0.028, PALE, K.paint, 0, false, 7);
  });
  for (let i = 0; i < 3; i++) b.drum(x + 0.72 + i * 0.12, 0.1, h, 0.42 - i * 0.07, 0.05, 0.05, [0.85, 0.87, 0.9], K.paint, 0, true, 10);
}

/** A warming light on two posts over a tray. */
function heatLamp(b: Bench, x: number, w: number): void {
  const h = b.c.h;
  for (const s of [-1, 1]) b.box(x + (s * w) / 2, 0.1, h, 0.03, 0.75, 0.03, STEEL);
  b.box(x, 0.05, h + 0.72, w + 0.1, 0.08, 0.34, STEEL, K.paint, 0, 'b');
  b.box(x, 0.05, h + 0.705, w, 0.02, 0.24, WARM, K.shine, 2, 't');
  b.box(x, 0.05, h, w, 0.05, 0.5, PALE);
}

function drinks(b: Bench): void {
  const h = b.c.h;
  const jars: Array<[number, Rgb]> = [[-2.9, [0.5, 0.2, 0.04]], [-2.35, [0.5, 0.2, 0.04]], [-1.8, [0.98, 0.86, 0.25]], [-1.25, [0.98, 0.86, 0.25]]];
  for (const [x, c] of jars) {
    b.box(x, 0.05, h, 0.34, 0.16, 0.34, STEEL);
    b.drum(x, 0.05, h + 0.16, 0.48, 0.17, 0.19, c, K.shine, 0.62, true, 18);
    b.drum(x, 0.05, h + 0.64, 0.07, 0.2, 0.14, STEEL, K.paint, 0, true, 18);
    b.box(x, -0.16, h + 0.18, 0.05, 0.06, 0.1, PALE);
    // slices of lemon at the glass
    for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 10).rotateX(Math.PI / 2), x - 0.07 + i * 0.07, -0.13, h + 0.3 + 0.09 * ((i * 2) % 3), [1, 0.95, 0.35], K.shine, 0.9);
  }
  // the pretzels, on pegs in a warm case
  b.glassCase(2.1, 0.02, h, 1.5, 0.85, 0.5, WARM);
  for (let i = 0; i < 8; i++) {
    const x = 1.55 + (i % 4) * 0.37;
    const y = h + 0.24 + (i > 3 ? 0.36 : 0);
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.066, 0.023, 7, 14), x + s * 0.062, -0.02, y + 0.03, CRUST, K.shine, 0.62);
    b.add(new THREE.TorusGeometry(0.105, 0.023, 7, 12, Math.PI).rotateZ(Math.PI), x, -0.02, y, CRUST, K.shine, 0.6);
    b.box(x, 0.06, y + 0.1, 0.02, 0.02, 0.16, PALE);
  }
  shelves(b, -3.9, 3.9);
}

function fryer(b: Bench, x: number): void {
  const o = b.c.d / 2 + BACK_OFF - 0.42;
  b.box(x, o, 0, 0.95, 0.92, 0.5, PALE);
  b.box(x, o - 0.26, 0.2, 0.8, 0.5, 0.02, STEEL);
  b.box(x, o - 0.27, 0.74, 0.1, 0.05, 0.02, [1, 0.3, 0.1], K.shine, 1.4);
  for (const s of [-1, 1]) {
    b.box(x + s * 0.22, o, 0.92, 0.36, 0.02, 0.36, [0.75, 0.42, 0.08], K.shine, 0.5);
    b.box(x + s * 0.22, o, 1.06, 0.3, 0.1, 0.28, STEEL);
    for (let i = 0; i < 9; i++) b.box(x + s * 0.22 - 0.12 + (i % 5) * 0.06, o - 0.08 + 0.04 * (i % 4), 1.14, 0.022, 0.08 + 0.02 * (i % 3), 0.022, [1, 0.75, 0.24], K.shine, 0.75);
    b.box(x + s * 0.22, o - 0.26, 1.14, 0.03, 0.03, 0.26, DARK);
  }
}
/** The hood over what cooks, with its lamps, and white tiles behind. */
function hood(b: Bench, x0: number, x1: number): void {
  const o = b.c.d / 2 + BACK_OFF;
  const w = x1 - x0;
  const x = (x0 + x1) / 2;
  b.box(x, o - 0.31, 0.95, w, 1.2, 0.02, [0.5, 0.52, 0.55], K.paint, 0, 'otb');
  for (let i = 1; i < 6; i++) b.box(x, o - 0.325, 0.95 + i * 0.2, w, 0.008, 0.012, STEEL, K.paint, 0, '');
  b.box(x, o - 0.45, 2.15, w, 0.36, 0.7, STEEL, K.paint, 0, 'b');
  b.box(x, o - 0.45, 2.13, w - 0.2, 0.03, 0.3, WARM, K.shine, 1.5, 't');
}

function grill(b: Bench): void {
  const h = b.c.h;
  // the hot dogs turn on their rollers
  b.box(-2.7, 0, h, 1.5, 0.14, 0.62, STEEL);
  for (let i = 0; i < 6; i++) {
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.36, 8).rotateZ(Math.PI / 2), -2.7, -0.24 + i * 0.095, h + 0.16 + i * 0.014, PALE);
    for (let k = 0; k < 6; k++) b.add(new THREE.CapsuleGeometry(0.028, 0.15, 3, 8).rotateZ(Math.PI / 2), -3.24 + k * 0.215, -0.19 + i * 0.095, h + 0.205 + i * 0.014, [0.62, 0.17, 0.07], K.shine, 0.7);
  }
  heatLamp(b, -2.7, 1.5);
  // the nachos: a warm case of chips and the cheese beside it
  b.glassCase(-0.75, 0, h, 1.1, 0.7, 0.55, WARM);
  for (let i = 0; i < 70; i++) {
    const a = i * 2.4;
    const q = Math.sqrt((i + 0.5) / 70);
    b.add(new THREE.ConeGeometry(0.055, 0.012, 3).rotateX(0.5 * Math.sin(i * 3.1)).rotateY(i), -0.75 + Math.cos(a) * q * 0.46, Math.sin(a) * q * 0.2, h + 0.06 + 0.26 * (1 - q * q), i % 4 ? [1, 0.72, 0.22] : [0.95, 0.55, 0.12], K.shine, 0.75);
  }
  b.drum(0.1, 0, h, 0.34, 0.14, 0.14, PALE, K.paint, 0, false, 16);
  b.drum(0.1, 0, h + 0.3, 0.02, 0.125, 0.125, [1, 0.62, 0.08], K.shine, 0.9, true, 16);
  soda(b, 2.7);
  fryer(b, -2.9);
  fryer(b, -1.7);
  hood(b, -4.2, -0.8);
  shelves(b, -0.4, 4.2);
}

function chicken(b: Bench): void {
  const h = b.c.h;
  for (const [x, kind] of [[-3, 0], [-1.35, 1]] as const) {
    heatLamp(b, x, 1.3);
    for (let i = 0; i < 6; i++) {
      const px = x - 0.45 + (i % 3) * 0.45;
      const o = i > 2 ? 0.12 : -0.12;
      // a paper boat with the food in it
      b.box(px, o, h + 0.05, 0.26, 0.055, 0.17, i % 2 ? RED : [0.9, 0.9, 0.88]);
      for (let k = 0; k < (kind ? 12 : 4); k++) {
        if (kind) b.box(px - 0.1 + (k % 6) * 0.04, o - 0.04 + 0.05 * (k % 3), h + 0.09, 0.018, 0.07 + 0.02 * (k % 4), 0.018, [1, 0.74, 0.22], K.shine, 0.8);
        else b.add(new THREE.CapsuleGeometry(0.026, 0.1, 3, 7).rotateZ(Math.PI / 2 + 0.3).rotateY(k * 0.8), px - 0.06 + 0.04 * k, o, h + 0.13, [0.72, 0.4, 0.12], K.shine, 0.7);
      }
    }
  }
  soda(b, 2.7);
  for (const x of [-3.4, -2.3, -1.2]) fryer(b, x);
  hood(b, -4.2, -0.4);
  shelves(b, 0, 4.2);
}

function pizzas(b: Bench): void {
  const h = b.c.h;
  // two cases of whole pizzas on slanted trays, under warm light
  for (const x of [-3, -1]) {
    b.glassCase(x, 0.02, h, 1.8, 0.86, 0.62, WARM);
    b.box(x, 0.06, h + 0.42, 1.74, 0.02, 0.5, STEEL, K.paint, 0, '');
    for (const s of [-1, 1]) {
      pizza(b, x + s * 0.44, -0.02, h + 0.14, 0.33, x < -2 === s > 0 ? 13 : 0);
      pizza(b, x + s * 0.44, 0.02, h + 0.55, 0.33, x < -2 === s > 0 ? 0 : 13);
    }
  }
  // lemonade, and boxes to carry a pie in
  b.drum(1.1, 0.05, h, 0.14, 0.17, 0.17, STEEL, K.paint, 0, true, 18);
  b.drum(1.1, 0.05, h + 0.14, 0.46, 0.17, 0.19, [0.98, 0.86, 0.25], K.shine, 0.62, true, 18);
  for (let i = 0; i < 9; i++) b.box(3.6, 0.05, h + i * 0.05, 0.62, 0.045, 0.62, i % 2 ? [0.75, 0.6, 0.42] : [0.68, 0.53, 0.36], K.paint, 0, '');
  // the deck oven: steel, three slots of fire
  const o = b.c.d / 2 + BACK_OFF - 0.4;
  b.box(-2.2, o, 0, 3.2, 2.05, 0.7, PALE);
  for (let i = 0; i < 3; i++) {
    b.box(-2.2, o - 0.36, 0.72 + i * 0.42, 2.7, 0.24, 0.02, [1, 0.42, 0.08], K.shine, 1 - i * 0.12);
    b.box(-2.2, o - 0.38, 0.66 + i * 0.42, 2.8, 0.03, 0.06, STEEL, K.paint, 0, '');
    for (const s of [-1, 1]) pizza(b, -2.2 + s * 0.7, o - 0.3, 0.76 + i * 0.42, 0.24, 9, 0.12);
  }
  hood(b, -4.2, -0.3);
  shelves(b, 0.4, 4.2);
}

function tacos(b: Bench): void {
  const h = b.c.h;
  // the line: steel wells of everything
  b.box(-2.1, 0, h, 3.9, 0.08, 0.8, PALE);
  const fill: Rgb[] = [[0.42, 0.16, 0.06], [0.85, 0.42, 0.1], GREEN, [0.8, 0.12, 0.08], [0.95, 0.93, 0.85], [0.35, 0.6, 0.12], [0.98, 0.8, 0.3], [0.2, 0.09, 0.04]];
  fill.forEach((c, i) => {
    const x = -3.8 + i * 0.49;
    b.box(x, 0.05, h + 0.08, 0.42, 0.012, 0.5, STEEL);
    for (let k = 0; k < 14; k++) b.box(x - 0.15 + (k % 5) * 0.075, -0.12 + 0.11 * (k % 4), h + 0.09, 0.075, 0.035 + 0.03 * ((k * 5 + i) % 3), 0.08, c, K.shine, 0.5 + 0.1 * (k % 3));
  });
  b.box(-2.1, -0.36, h + 0.42, 3.9, 0.02, 0.3, [0.35, 0.5, 0.55], K.paint, 0, '');
  for (const x of [-4, -2.1, -0.2]) b.box(x, -0.3, h, 0.03, 0.44, 0.03, STEEL);
  // tacos ready in a rack, churros in a warm glass
  b.box(0.7, 0, h, 1, 0.05, 0.4, STEEL);
  for (let i = 0; i < 5; i++) {
    const x = 0.32 + i * 0.19;
    for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(0.11, 10, 0, Math.PI).rotateY(Math.PI / 2 + s * 0.22), x + s * 0.022, 0, h + 0.05, CHEESE, K.shine, 0.62);
    b.add(new THREE.CircleGeometry(0.11, 10, 0, Math.PI).rotateY(-Math.PI / 2 - 0.22), x - 0.026, 0, h + 0.05, CHEESE, K.shine, 0.5);
    b.box(x, 0, h + 0.1, 0.05, 0.055, 0.17, i % 2 ? GREEN : [0.45, 0.16, 0.06], K.shine, 0.7);
  }
  b.glassCase(2, 0, h, 0.8, 0.62, 0.45, WARM);
  for (let i = 0; i < 14; i++) b.add(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6).rotateZ(0.25 * Math.sin(i * 2.7)), 1.74 + (i % 7) * 0.085, i > 6 ? 0.08 : -0.06, h + 0.25, [0.62, 0.32, 0.09], K.shine, 0.65);
  for (const [x, c] of [[3.1, [1, 0.3, 0.3]], [3.65, [0.98, 0.86, 0.5]]] as Array<[number, Rgb]>) {
    b.drum(x, 0.05, h, 0.12, 0.17, 0.17, STEEL, K.paint, 0, true, 18);
    b.drum(x, 0.05, h + 0.12, 0.46, 0.17, 0.19, c, K.shine, 0.62, true, 18);
  }
  // behind: the griddle with its tortillas, and the spit
  const o = b.c.d / 2 + BACK_OFF - 0.42;
  b.box(-2.7, o, 0, 2.4, 0.92, 0.6, PALE);
  b.box(-2.7, o, 0.92, 2.3, 0.04, 0.56, [0.02, 0.02, 0.024]);
  for (let i = 0; i < 12; i++) b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 12), -3.7 + (i % 6) * 0.4, o - 0.13 + (i > 5 ? 0.26 : 0), 0.97, [0.95, 0.76, 0.42], K.shine, 0.65);
  b.box(-0.7, o, 0, 0.8, 0.92, 0.6, PALE);
  b.drum(-0.7, o - 0.05, 0.92, 0.95, 0.012, 0.012, STEEL, K.paint, 0, false, 6);
  b.drum(-0.7, o - 0.05, 1.02, 0.62, 0.11, 0.23, [0.68, 0.24, 0.07], K.shine, 0.7, true, 18);
  b.drum(-0.7, o - 0.05, 1.64, 0.12, 0.1, 0.09, [1, 0.8, 0.2], K.shine, 0.8, true, 12);
  b.box(-0.7, o + 0.24, 1, 0.5, 0.72, 0.03, [1, 0.35, 0.06], K.shine, 1.3);
  hood(b, -4.2, -0.1);
  shelves(b, 0.4, 4.2);
  // paper flags along the front
  const flag: Rgb[] = [[0.95, 0.2, 0.45], [1, 0.7, 0.1], [0.1, 0.7, 0.55], [0.3, 0.45, 1]];
  for (let i = 0; i < 21; i++) b.box(-4.2 + i * 0.42, -0.45, 2.32 - 0.1 * Math.abs(Math.sin(i * 0.449)), 0.34, 0.24, 0.006, flag[i % 4], K.shine, 0.55, '');
  b.box(0, -0.45, 2.56, 8.8, 0.012, 0.012, STEEL, K.paint, 0, '');
}

/** A bar or a desk: the counter, its lit front, and what goes on behind it. */
export function counter(d: Draft, c: Stood): void {
  const b = new Bench(d, c);
  const what: What = WHAT[c.id] ?? 'bar';
  const food = what === 'grill' || what === 'chicken' || what === 'pizza' || what === 'tacos';
  const glow: Rgb = food ? WARM : ICE;
  b.box(0, 0, 0, c.w, c.h - 0.06, c.d, food ? [0.16, 0.11, 0.08] : DARK, K.paint, 0, 'bt');
  b.box(0, 0, c.h - 0.06, c.w + 0.12, 0.06, c.d + 0.12, PALE, K.paint, 0, '');
  b.box(0, -c.d / 2 - 0.012, 0.1, c.w - 0.2, 0.07, 0.02, glow, K.shine, 1.5, '');
  b.box(0, -c.d / 2 - 0.012, 0.86, c.w - 0.2, 0.05, 0.02, glow, K.shine, 1.5, '');
  // upright slats on the front
  const slats = Math.round(c.w / 0.3);
  for (let i = 0; i <= slats; i++) b.box(-c.w / 2 + 0.06 + (i * (c.w - 0.12)) / slats, -c.d / 2 - 0.01, 0.2, 0.05, 0.62, 0.03, food ? [0.4, 0.25, 0.13] : [0.12, 0.13, 0.17], K.paint, 0, 'otb');
  if (c.id === 'box-office') {
    // four windows, each with its own light, a screen for the clerk and a slot of glass between them
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 2.2;
      b.box(x, 1.7, 0.9, 1.9, 1.35, 0.08, [0.16, 0.5, 0.9], K.shine, 0.5, '');
      b.box(x, 1.62, 0.86, 1.98, 0.05, 0.1, ICE, K.shine, 1.1, '');
      b.box(x + 0.5, 0.18, c.h, 0.5, 0.36, 0.05, [0.04, 0.045, 0.06]);
      b.box(x + 0.5, 0.21, c.h + 0.03, 0.44, 0.28, 0.012, [0.3, 0.6, 1], K.shine, 0.8, '');
      b.box(x - 0.4, -0.2, c.h, 0.3, 0.012, 0.2, [0.9, 0.92, 0.95]);
      if (i < 3) b.box(x + 1.1, 0, c.h, 0.05, 1.1, c.d, STEEL);
    }
    return;
  }
  b.box(0, c.d / 2 + BACK_OFF + 0.15, 0, c.w, 3, 0.3, [0.05, 0.055, 0.07], K.paint, 0, 'b');
  // the till
  const till = c.id === 'store' ? 1.6 : 0.55 + (what === 'tacos' ? 0.6 : what === 'pizza' ? 1.5 : what === 'drinks' ? -0.45 : 0.55);
  b.box(till, 0.12, c.h, 0.34, 0.05, 0.3, DARK);
  b.box(till, 0.16, c.h + 0.05, 0.36, 0.28, 0.04, DARK);
  b.box(till, 0.19, c.h + 0.08, 0.3, 0.21, 0.012, [0.35, 0.7, 1], K.shine, 0.8, '');
  if (c.id === 'store') return;
  if (what === 'drinks') return drinks(b);
  if (what === 'grill') return grill(b);
  if (what === 'chicken') return chicken(b);
  if (what === 'pizza') return pizzas(b);
  if (what === 'tacos') return tacos(b);
  shelves(b, -c.w / 2 + 0.1, c.w / 2 - 0.1);
  taps(b, -1.1);
  if (POPCORN.has(c.id)) popcorn(b, 3.2);
  // glasses on the counter
  for (let i = 0; i < 9; i++) b.drum(-3.6 + (i % 5) * 0.13, 0.12 + 0.14 * (i > 4 ? 1 : 0), c.h, 0.15, 0.032, 0.045, i % 4 ? [0.6, 0.75, 0.85] : [0.15, 0.5, 1], K.shine, 0.45, false, 8);
}
