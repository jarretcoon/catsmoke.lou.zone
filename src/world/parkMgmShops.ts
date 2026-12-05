import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { mat } from './props';
import { Merger } from './southKit';
import { signBoard } from './westKit';
import './parkMgmShopCatalogs';

/*
 * Park MGM's four restaurants that were on the Strip's directory board and had no door:
 *  - Best Friend and La La Noodle: two serving windows on the casino's south wall, facing the pocket of The Park
 *    between the casino and Top Round (open paving, z 336.2..344.2). The wall (casinos.ts, 1.2 m thick, centred on
 *    z 335.6) has its front face at z 336.2 and a pilaster every 4.5 m (x -60.8, -56.3, -51.8, -47.3); each window
 *    sits between two of them.
 *  - Toscana Ristorante & Bar and La Pizza e La Pasta: the two Eataly Las Vegas restaurants, on Eataly's west face
 *    (the building is x -47..-28, z 336.6..343), a lit window, a small awning and a sign each, rotY -PI/2 (facing -x).
 * Each has an F spot at its window, a zone and its own menu (parkMgmShopCatalogs.ts).
 */

const WALL_Z = 336.2; // the front face of the casino's south wall (PMGM.CZ1 335.6 + half of casinos.ts's 1.2 m wall)
const EATALY_X = -47; // Eataly's west face (tmobileArena.ts, buildParkMGMPlazaEdge)

interface Window {
  cx: number;
  name: string;
  label: string;
  sub: string;
  bg: string;
  fg: string;
  awn: number;
  catalog: string;
  hint: string;
}

const WINDOWS: Window[] = [
  { cx: -58.55, name: 'BEST FRIEND', label: 'Best Friend', sub: 'ROY CHOI • KOREAN-AMERICAN', bg: '#16110d', fg: '#ff9a3c', awn: 0xb3402a, catalog: 'pmgm-best-friend', hint: 'short-rib tacos and Korean barbecue' },
  { cx: -54.05, name: 'LA LA NOODLE', label: 'La La Noodle', sub: 'NOODLES • DUMPLINGS • SOUP', bg: '#f4ead2', fg: '#b3202a', awn: 0x1d3a52, catalog: 'pmgm-la-la-noodle', hint: 'dan dan noodles and dumplings' },
];

export function buildParkMgmShops(b: WorldBuilder): void {
  const mg = new Merger();
  const warmGlass = new THREE.MeshStandardMaterial({ color: 0x26201a, emissive: 0xffc878, emissiveIntensity: 0.3, roughness: 0.22, metalness: 0.3 });
  b.nightGlow(warmGlass, 0.25, 0.9);
  const dark = mat(0x2a2622, 0.7);

  // ---- two serving windows on the casino wall, facing +z, each between two of the wall's pilasters
  for (const w of WINDOWS) {
    mg.box(warmGlass, w.cx, 1.95, WALL_Z + 0.06, 3.0, 1.3, 0.1); // the lit serving window
    mg.box(dark, w.cx, 1.95, WALL_Z + 0.13, 0.1, 1.3, 0.06); // one mullion
    mg.box(mat(w.awn, 0.7), w.cx, 3.1, WALL_Z + 0.75, 3.7, 0.2, 1.5); // awning
    mg.box(mat(w.awn, 0.7), w.cx, 1.1, WALL_Z + 0.35, 3.4, 0.12, 0.7); // counter ledge
    b.collider(w.cx - 1.7, w.cx + 1.7, WALL_Z, WALL_Z + 0.7, 0, 1.15, true);
    signBoard(b, w.name, w.bg, w.fg, 3.6, 0.85, w.cx, 4.0, WALL_Z + 0.12, 0, w.sub, 0.12);
    b.zone(`${w.label} • Park MGM`, w.cx - 2.2, w.cx + 2.2, WALL_Z + 0.1, WALL_Z + 6);
    b.shopSpots.push({ kind: 'store', catalog: w.catalog, position: new THREE.Vector3(w.cx, 0, WALL_Z + 2.7), radius: 2.0, label: w.label, hint: w.hint });
  }

  // ---- Eataly's two restaurants, on its west face, facing -x
  const green = mat(0x1e4d30, 0.75);
  const eatalyWins: Array<{ zc: number; name: string; sub: string; bg: string; fg: string; catalog: string; label: string; hint: string }> = [
    { zc: 338.3, name: 'TOSCANA', sub: 'RISTORANTE & BAR', bg: '#2b1710', fg: '#f0d9a0', catalog: 'pmgm-toscana', label: 'Toscana Ristorante & Bar', hint: 'bistecca alla Fiorentina and Chianti' },
    { zc: 341.5, name: 'LA PIZZA E LA PASTA', sub: 'EATALY LAS VEGAS', bg: '#143320', fg: '#f7ecd4', catalog: 'pmgm-la-pizza', label: 'La Pizza e La Pasta', hint: 'wood-fired pizza and fresh pasta' },
  ];
  for (const e of eatalyWins) {
    mg.box(warmGlass, EATALY_X - 0.06, 2.0, e.zc, 0.1, 2.0, 2.4); // lit restaurant window
    mg.box(dark, EATALY_X - 0.12, 2.0, e.zc, 0.06, 2.0, 0.1); // a mullion
    mg.box(dark, EATALY_X - 0.12, 2.0, e.zc, 0.06, 0.1, 2.4);
    mg.box(green, EATALY_X - 0.7, 3.4, e.zc, 1.4, 0.16, 2.8); // awning
    signBoard(b, e.name, e.bg, e.fg, 2.8, 0.8, EATALY_X - 0.1, 4.1, e.zc, -Math.PI / 2, e.sub, 0.12);
    b.shopSpots.push({ kind: 'store', catalog: e.catalog, position: new THREE.Vector3(EATALY_X - 1.7, 0, e.zc), radius: 1.6, label: e.label, hint: e.hint });
  }
  b.zone('Eataly restaurants • Park MGM', EATALY_X - 4, EATALY_X, 336.7, 343);

  mg.flush(b);
}
