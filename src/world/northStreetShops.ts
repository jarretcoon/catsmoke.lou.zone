import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { Kit, glowMat, vcMat } from './interiorKit';
import { neonSign } from './props';
import { looksUsable } from './usable';
import './northStreetCatalogs';

/*
 * Two more street-side shops on the Strip's north end (north-a15), both from the "missing fronts" list:
 *   - the Big Bus stop pole at Slots-A-Fun (northStrip.ts draws the pole and its red sign): the pole now answers F with the company's tickets
 *     and map. The game keeps its one stop; no source puts a stop at Fontainebleau, so none is invented there.
 *   - LIV Beach's ticket window (saharaDistrict.ts draws the pool deck on the Fontainebleau podium, 8 m up, and a neon sign on its north wall;
 *     the wall under it was bare): a small white booth against the podium's north face with a sign, a lit window, a counter ledge and a rope
 *     lane, and an F spot at the window. LIV Beach is an adults-only dayclub that runs Friday to Sunday in pool season (livnightclub.com).
 * Called from buildConvFront (convFront.ts), which keeps northStrip.ts and saharaDistrict.ts untouched.
 */

export function buildNorthStreetShops(b: WorldBuilder): void {
  // ---- Big Bus: the pole stands at (−12.4, −701.2) on the east curb; Lou stands beside it
  b.shopSpots.push({ kind: 'store', catalog: 'bigbus-stop', position: new THREE.Vector3(-12.9, 0, -701.2), radius: 2.4, label: 'Big Bus stop', hint: 'a hop-on hop-off ticket, the route map' });

  // ---- LIV Beach ticket window against the podium's north wall (the wall is at z −821.5, the neon sign over it at x 47)
  const bx = 47;
  const wall = -821.5;
  const zf = wall - 2.0; // the booth's front face
  const k = new Kit();
  const white = vcMat(0.55, 0.1);
  const matte = vcMat(0.7);
  const steel = vcMat(0.3, 0.8);
  const post = vcMat(0.3, 0.8);
  const rope = vcMat(0.7);
  // body against the podium, a dark frame with a lit window, two front pilasters, a blue canopy on top, a steel counter ledge
  k.box(white, 0xf2f1ee, bx, 1.4, wall - 1.0, 3.2, 2.8, 2.0);
  k.box(matte, 0x2a2e36, bx, 1.55, zf + 0.02, 1.8, 1.45, 0.05);
  k.box(glowMat(), 0xfff2d8, bx, 1.55, zf - 0.01, 1.6, 1.25, 0.02);
  // inside the window: a price board (three dark rows) and a ticket printer on the sill
  for (let i = 0; i < 3; i++) k.box(matte, 0x3a3a44, bx - 0.35, 1.95 - i * 0.28, zf - 0.03, 0.9 - i * 0.12, 0.1, 0.01);
  k.box(matte, 0x2a2e36, bx + 0.45, 1.3, zf - 0.03, 0.4, 0.24, 0.01);
  for (const s of [-1, 1]) k.box(white, 0xf2f1ee, bx + s * 1.35, 1.4, zf - 0.03, 0.5, 2.8, 0.1);
  k.box(matte, 0x2a8ad8, bx, 2.9, wall - 1.15, 3.8, 0.14, 2.3);
  k.box(steel, 0xd8d8dc, bx, 1.1, zf - 0.28, 2.1, 0.07, 0.5);
  // the sign stands on two posts above the canopy
  for (const s of [-1, 1]) k.box(steel, 0x2a2e36, bx + s * 1.5, 3.5, zf - 0.04, 0.08, 1.1, 0.08);
  // a rope lane out from the window: four posts, two ropes
  const posts: Array<[number, number]> = [[bx - 1.1, zf - 2.3], [bx + 1.1, zf - 2.3], [bx - 1.1, zf - 4.4], [bx + 1.1, zf - 4.4]];
  for (const [px, pz] of posts) {
    k.cyl(post, 0xc9ccd2, px, 0.48, pz, 0.03, 0.04, 0.96, 8);
    k.cyl(post, 0xc9ccd2, px, 0.02, pz, 0.17, 0.17, 0.04, 10);
  }
  for (const s of [-1, 1]) k.box(rope, 0x14110e, bx + s * 1.1, 0.88, zf - 3.35, 0.05, 0.06, 2.1);
  const meshes = k.flush(b.root);
  for (const m of meshes) {
    m.castShadow = false;
    m.receiveShadow = true;
  }
  b.collider(bx - 1.9, bx + 1.9, zf - 0.55, wall, 0, 3, true);
  b.add(neonSign('LIV BEACH', '#0a1a2a', '#ffffff', 3.2, 0.95, 'TICKETS • DAYBEDS • CABANAS', 0.08), bx, 3.55, zf - 0.04, Math.PI);
  looksUsable('kiosk', bx, zf - 1.5);
  b.shopSpots.push({ kind: 'store', catalog: 'liv-beach-window', position: new THREE.Vector3(bx, 0, zf - 1.5), radius: 2.4, label: 'LIV Beach tickets', hint: 'a daybed, a cabana, a frozen margarita' });
}
