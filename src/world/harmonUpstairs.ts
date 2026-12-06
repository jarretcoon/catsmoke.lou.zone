import * as THREE from 'three';
import { looksUsable } from './usable';
import type { WorldBuilder } from './builder';
import { aq, FrontCluster } from './frontKit';
import { vcMat } from './interiorKit';
import { A } from './midStripPH';
import './harmonUpstairsCatalogs';

/*
 * Harmon Corner's upstairs restaurants: Rainforest Cafe, Bubba Gump Shrimp Co., Sugar Factory and Nacho Daddy.
 * Their names hang high on the glass wall over Harmon Ave (harmonAve.ts) and have no door of their own: the real ones are
 * reached by the escalators and lifts, and the hosts stand on the pavement below to say so. Each gets a host stand on the
 * Harmon sidewalk, next to its sign: a slim lectern (the sidewalk is only 1.3 m wide in front of the ground-floor
 * fronts, so it is 0.34 m deep and leaves 0.7 m of walkway) with a sign board over it, and a walk-up spot at the curb.
 * The Candy Martini Bar's host stand (frontageLinq.ts) is the precedent.
 */

const M = () => vcMat(0.8);
const MET = () => vcMat(0.45, 0.5);

// the boards share the Harmon Corner fronts' sign atlas (an atlas of its own carries every shop window: 16 MB)
A.sign('hu:rainforest', { text: 'RAINFOREST CAFE', sub: 'UPSTAIRS • HARMON CORNER', style: 'serif', fg: '#f2d24a', bg: '#1f4a24', look: 'panel', border: '#7fd05a', w: 640, h: 133 });
A.sign('hu:bubba', { text: 'BUBBA GUMP SHRIMP CO.', sub: 'UPSTAIRS • HARMON CORNER', style: 'serif', fg: '#ffffff', bg: '#1d4f8a', look: 'panel', border: '#d4b060', w: 640, h: 133 });
A.sign('hu:sugar', { text: 'SUGAR FACTORY', sub: 'UPSTAIRS • AMERICAN BRASSERIE', style: 'serif', fg: '#ff6fb5', bg: '#2a0a1e', look: 'panel', border: '#ffd0e6', w: 640, h: 133 });
A.sign('hu:nacho', { text: 'NACHO DADDY', sub: 'UPSTAIRS • THE STRIP', style: 'block', fg: '#ff6a00', bg: '#161616', look: 'panel', border: '#ffd24d', w: 640, h: 133 });

const WALL = 206.5; // the ground-floor fronts' plane (midStripPH.ts); their glass and trims stand to 206.66
const CURB = 207.8;
const ZC = 206.89; // the stand's middle: 206.72..207.06, its brass top 206.68..207.10
// (a pole stands at x 59.44..59.76, z 206.84..207.16: Nacho Daddy's stand sits west of it)
const BOARD_W = 2.5;
const BOARD_H = 0.52; // the signs are 640 x 133

interface Upstairs {
  sign: string;
  x: number;
  pool: number;
  label: string;
  catalog: string;
  hint: string;
}

const VENUES: Upstairs[] = [
  { sign: 'hu:rainforest', x: 31.1, pool: 0x7fd05a, label: 'Rainforest Cafe (upstairs, Harmon Corner)', catalog: 'harmon-rainforest-cafe', hint: 'waterfalls, thunderstorms and the Volcano' },
  { sign: 'hu:bubba', x: 37.6, pool: 0x5aa0e8, label: 'Bubba Gump Shrimp Co. (upstairs, Harmon Corner)', catalog: 'harmon-bubba-gump', hint: 'shrimp every way you can think of' },
  { sign: 'hu:sugar', x: 47.0, pool: 0xff8ac8, label: 'Sugar Factory (upstairs, Harmon Corner)', catalog: 'harmon-sugar-factory', hint: 'Insane Milkshakes and candy' },
  { sign: 'hu:nacho', x: 57.9, pool: 0xff9a40, label: 'Nacho Daddy (upstairs, Harmon Corner)', catalog: 'harmon-nacho-daddy', hint: 'gourmet nachos and a Strip-sized margarita' },
];

export function buildHarmonUpstairs(b: WorldBuilder): void {
  const c = new FrontCluster(45, 207, 95);
  const k = c.k;
  const SM = A.signMat(b);
  // the board hangs below the awning valances of the Taco Bell and Pizza d'Italia fronts (valance 2.20..2.54 m, 1.1 m out from the wall,
  // midStripFront.ts): at 2.2 m their lower edge hid the top half of the Rainforest and Sugar Factory names from the street
  const yb = 1.66; // frame 1.34..1.98 m, 0.13 m over the lectern's brass top
  const top = yb + BOARD_H / 2 + 0.05;
  for (const v of VENUES) {
    k.at(v.x, 0, ZC, 0, () => {
      k.box(M(), 0x1a1a1e, 0, 0.575, 0, 0.8, 1.15, 0.34);
      k.box(MET(), 0xc8a24a, 0, 1.18, 0, 0.9, 0.05, 0.42);
      for (const s of [-1, 1]) k.box(M(), 0x141416, s * (BOARD_W / 2 - 0.05), (1.15 + top) / 2, -0.04, 0.06, top - 1.15, 0.06);
      k.box(M(), 0x101012, 0, yb, -0.04, BOARD_W + 0.12, BOARD_H + 0.12, 0.1);
      aq(k, A, SM, v.sign, 0, yb, 0.02, BOARD_W, BOARD_H);
    });
    b.collider(v.x - 0.45, v.x + 0.45, ZC - 0.21, ZC + 0.21, 0, 1.2, true);
    const spot = { x: v.x, z: CURB - 0.05 };
    looksUsable('desk', spot.x, spot.z);
    c.pools.add(spot.x, spot.z - 0.3, 1.8, 3.0, v.pool);
    b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(spot.x, 0, spot.z), radius: 1.8, label: v.label, catalog: v.catalog, hint: v.hint });
  }
  c.flush(b);
}
