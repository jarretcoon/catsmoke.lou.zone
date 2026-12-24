// The Pleasure Pool on Planet Hollywood's mall roof: two pools on a paved deck six floors over the Strip, loungers with their feet to the water, parasols and
// curtained cabanas in the house's magenta, palms in planters, and a bar between the two.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger, palmInto } from '../world/southKit.ts';
import { lid, lit, picture, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { adopt } from './s1Welcome.ts';
import { sitters } from './sitters.ts';

type Rect = readonly [x0: number, x1: number, z0: number, z1: number];
/** World metres: the water, and the paving round it. */
export const PLANET_POOLS: ReadonlyArray<{ water: Rect; deck: Rect }> = [
  { water: [38, 60, 483, 499], deck: [31.5, 69.5, 475, 508] },
  { water: [38, 60, 571, 587], deck: [31.5, 69.5, 563, 596] },
];
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** `y`: the roof the deck lies on; `X` and `Z` turn world metres into the district's. */
export function* poolDeck(b: DistrictBuilder, glow: Glow, y: number, X: (x: number) => number, Z: (z: number) => number): Generator<string> {
  const rect = ([x0, x1, z0, z1]: Rect, g = 0) => [[x0 - g, z0 - g], [x1 + g, z0 - g], [x1 + g, z1 + g], [x0 - g, z1 + g]].map(([x, z]) => new THREE.Vector2(X(x), Z(z)));
  const pavers = std(b, {
    map: picture(b, 128, 128, (g) => {
      g.fillStyle = '#d8cbb4';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        g.fillStyle = ['rgba(150,128,96,0.16)', 'rgba(255,250,238,0.22)', 'rgba(120,100,76,0.08)'][(i * 5 + j * 3) % 3];
        g.fillRect(i * 32, j * 32, 32, 32);
        g.fillStyle = 'rgba(96,80,60,0.5)';
        g.fillRect(i * 32, j * 32, 32, 1);
        g.fillRect(i * 32, j * 32, 1, 32);
      }
    }),
    roughness: 0.92,
  });
  // the water: tiles seen through it, a web of light on top, and lamps under it at night
  const ripples = picture(b, 256, 256, (g) => {
    g.fillStyle = '#39b6d8';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(20,110,150,0.35)';
    for (let i = 0; i <= 256; i += 16) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
    g.strokeStyle = 'rgba(214,250,255,0.55)';
    g.lineWidth = 2.4;
    for (let i = 0; i < 90; i++) {
      const at = (k: number) => ((Math.sin(i * k + k) * 43758.5453) % 1 + 1) % 1; // scattered, and the same every time
      const [px, pz, r] = [at(12.9898) * 256, at(78.233) * 256, 9 + at(39.425) * 17];
      for (const dx of [-256, 0, 256]) for (const dz of [-256, 0, 256]) {
        g.beginPath();
        g.ellipse(px + dx, pz + dz, r, r * 0.62, at(93.989) * 3.14, 0.4, 3.6);
        g.stroke();
      }
    }
  });
  const water = lit(b, { map: ripples, emissiveMap: ripples, emissive: 0x9fe6ff, roughness: 0.12, metalness: 0.05 }, 0.05, 0.85);
  const white = lit(b, { color: 0xeceae4, emissive: 0x6a5a70, roughness: 0.7 }, 0, 0.35);
  const linen = lit(b, { color: 0xf4f0e8, emissive: 0x8a7a80, roughness: 0.9, side: THREE.DoubleSide }, 0, 0.35);
  const magenta = lit(b, { color: 0xb8206e, emissive: 0x9a1458, roughness: 0.85, side: THREE.DoubleSide }, 0, 0.45);
  const teak = std(b, { color: 0x86613f, roughness: 0.8 });
  const steel = std(b, { color: 0xc9ced4, roughness: 0.4, metalness: 0.5 });
  const leaf = std(b, { color: 0x4d7a3c, roughness: 0.95 });
  const mg = new Merger();
  const floor = y + 0.14;
  for (const { water: w, deck: d } of PLANET_POOLS) {
    lid(b, rect(d), floor, pavers);
    const [cx, cz] = [X((d[0] + d[1]) / 2), Z((d[2] + d[3]) / 2)];
    const [dw, dd] = [d[1] - d[0], d[3] - d[2]];
    // a low planted wall all round, open at the bar's corner
    for (const s of [-1, 1]) {
      mg.box(white, cx, y + 0.35, cz + s * (dd / 2), dw, 0.7, 0.7);
      mg.box(leaf, cx, y + 0.95, cz + s * (dd / 2), dw - 0.3, 0.6, 0.55);
      mg.box(white, cx + s * (dw / 2), y + 0.35, cz, 0.7, 0.7, dd);
      mg.box(leaf, cx + s * (dw / 2), y + 0.95, cz, 0.55, 0.6, dd - 0.3);
    }
    lid(b, rect(w, 0.7), floor + 0.16, white);
    for (const s of [-1, 1]) {
      mg.box(white, X((w[0] + w[1]) / 2), floor + 0.08, Z(s < 0 ? w[2] - 0.7 : w[3] + 0.7), w[1] - w[0] + 1.4, 0.16, 0.04);
      mg.box(white, X(s < 0 ? w[0] - 0.7 : w[1] + 0.7), floor + 0.08, Z((w[2] + w[3]) / 2), 0.04, 0.16, w[3] - w[2] + 1.4);
    }
    lid(b, rect(w), floor + 0.2, water);
    b.waterZones.push({ name: 'Pleasure Pool', minX: w[0], maxX: w[1], minZ: w[2], maxZ: w[3], y: floor + 0.2 });
    // the ladder's rails
    for (const s of [0, 0.6]) {
      mg.beam(steel, v3(X(w[1] + 0.4), floor, Z(w[2] + 3 + s)), v3(X(w[1] + 0.4), floor + 0.95, Z(w[2] + 3 + s)), 0.03, 5);
      mg.beam(steel, v3(X(w[1] + 0.4), floor + 0.95, Z(w[2] + 3 + s)), v3(X(w[1] - 0.3), floor + 0.3, Z(w[2] + 3 + s)), 0.03, 5);
    }
  }
  yield 'planet pools';

  // loungers in two rows a pool, feet to the water; a parasol to every third
  for (const { water: w } of PLANET_POOLS) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 11; i++) {
        const wx = w[0] + 1 + i * 2;
        const [x, z] = [X(wx), Z(s < 0 ? w[2] - 2.6 : w[3] + 2.6)];
        const cloth = i % 2 ? magenta : linen;
        mg.box(white, x, floor + 0.28, z, 0.7, 0.1, 1.9);
        mg.box(cloth, x, floor + 0.36, z - s * 0.24, 0.64, 0.07, 1.4);
        mg.at(cloth, new THREE.BoxGeometry(0.64, 0.07, 0.72).rotateX(-s * 0.8), x, floor + 0.6, z + s * 0.72);
        for (const e of [-0.75, 0.75]) mg.box(steel, x, floor + 0.12, z + e, 0.6, 0.24, 0.05);
        b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, floor, floor + 0.42, false);
        b.seat({ kind: 'lounger', x, y: floor, z, h: 0.42, yaw: s < 0 ? 0 : Math.PI });
        if (i % 3 !== 1) continue;
        mg.beam(steel, v3(x + 1, floor, z + s * 0.5), v3(x + 1, floor + 2.5, z + s * 0.5), 0.035, 6);
        mg.at(i % 2 ? linen : magenta, new THREE.ConeGeometry(1.45, 0.55, 8, 1, true), x + 1, floor + 2.55, z + s * 0.5);
      }
    }
  }
  yield 'planet loungers';

  // cabanas along the towers' side: four posts, a canvas roof with a valance, curtains tied back, a day bed and a lamp
  for (const { water: w, deck: d } of PLANET_POOLS) {
    for (let i = 0; i < 6; i++) {
      const [x, z] = [X(d[1] - 2.9), Z(d[2] + 3.2 + i * 5.3)];
      for (const [i2, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mg.box(white, x + i2 * 1.7, floor + 1.35, z + j * 1.7, 0.14, 2.7, 0.14);
      mg.box(i % 2 ? magenta : linen, x, floor + 2.78, z, 3.9, 0.14, 3.9, 0, true);
      for (const s of [-1, 1]) {
        mg.box(i % 2 ? magenta : linen, x, floor + 2.56, z + s * 1.9, 3.8, 0.34, 0.05);
        mg.box(i % 2 ? magenta : linen, x + s * 1.9, floor + 2.56, z, 0.05, 0.34, 3.8);
        mg.box(linen, x - 1.55, floor + 1.35, z + s * 1.62, 0.42, 2.5, 0.16);
      }
      mg.box(linen, x + 1.72, floor + 1.35, z, 0.06, 2.6, 3.4);
      mg.box(teak, x + 0.75, floor + 0.2, z, 1.6, 0.4, 2.7);
      mg.box(linen, x + 0.75, floor + 0.48, z, 1.5, 0.18, 2.6);
      for (const s of [-0.8, 0, 0.8]) mg.box(magenta, x + 1.35, floor + 0.72, z + s, 0.2, 0.4, 0.55);
      b.collider(x - 0.1, x + 1.9, z - 1.8, z + 1.8, floor, floor + 1.1, true);
      glow.point(x, floor + 2.35, z, new THREE.Color(0xffc890));
    }
    // palms in tubs at the corners of the water
    for (const [i, [px, pz]] of ([[w[0] - 3.6, w[2] - 5.4], [w[0] - 3.6, w[3] + 5.4], [w[1] + 2.6, w[2] - 5.4], [w[1] + 2.6, w[3] + 5.4], [w[0] - 3.8, (w[2] + w[3]) / 2]] as const).entries()) {
      const [x, z] = [X(px), Z(pz)];
      mg.at(white, new THREE.CylinderGeometry(0.95, 0.75, 0.8, 12), x, floor + 0.4, z);
      palmInto(mg, x, z, 5.4 + (i % 3) * 0.8, 500 + i, floor + 0.6);
      b.collider(x - 0.7, x + 0.7, z - 0.7, z + 0.7, floor, floor + 1, true);
      glow.point(x, floor + 0.95, z, new THREE.Color(0xff8ad0));
    }
  }
  yield 'planet cabanas';

  // the bar on the first deck, its counter to the water
  const d = PLANET_POOLS[0].deck;
  const [bx, bz] = [X(d[0] + 2.9), Z(d[3] - 5.6)];
  const shelf = lit(b, { color: 0x3a1430, emissive: 0xff4fb0, roughness: 0.6 }, 0.15, 1.1);
  mg.box(teak, bx + 1.1, floor + 0.55, bz, 0.6, 1.1, 6);
  mg.box(white, bx + 1.1, floor + 1.14, bz, 0.86, 0.08, 6.3);
  mg.box(teak, bx - 1.5, floor + 1.4, bz, 0.16, 2.8, 6.4);
  for (const h of [1.2, 1.7, 2.2]) {
    mg.box(shelf, bx - 1.36, floor + h, bz, 0.16, 0.05, 5.6);
    for (let i = 0; i < 16; i++) mg.box([teak, leaf, white, magenta][(i * 7 + Math.round(h * 10)) % 4], bx - 1.3, floor + h + 0.17, bz - 2.6 + i * 0.35, 0.09, 0.28, 0.09);
  }
  for (const s of [-1, 1]) for (const e of [-1.4, 1.4]) mg.box(white, bx + e, floor + 1.45, bz + s * 3.2, 0.14, 2.9, 0.14);
  mg.box(magenta, bx, floor + 2.98, bz, 4, 0.16, 7.2, 0, true);
  mg.box(white, bx + 2.02, floor + 2.8, bz, 0.05, 0.3, 7.2);
  for (let i = 0; i < 5; i++) {
    mg.beam(steel, v3(bx + 2.1, floor, bz - 2.4 + i * 1.2), v3(bx + 2.1, floor + 0.7, bz - 2.4 + i * 1.2), 0.04, 6);
    mg.at(magenta, new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), bx + 2.1, floor + 0.74, bz - 2.4 + i * 1.2);
  }
  b.collider(bx - 1.6, bx + 1.5, bz - 3.2, bz + 3.2, floor, floor + 1.14, false);
  b.shopSpots.push({ kind: 'bar', position: b.toWorld(bx + 2.3, floor, bz), radius: 2.4, label: 'Pleasure Pool Bar', hint: 'drinks six floors over the Strip' });
  adopt(b, mg.flush(b));
  sitters(b, (s) => s.kind === 'lounger', (i) => i % 4 === 1);
  yield 'planet pool bar';
}
