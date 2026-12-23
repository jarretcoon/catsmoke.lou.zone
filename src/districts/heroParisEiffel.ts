// The half-size Eiffel Tower, a corner to the Strip: four lattice legs, the arches between them, the restaurant deck, the second platform, the
// narrowing shaft, the top gallery and the spire. Golden at night.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Beams, lit, mesh, picture } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { buildLiftHall } from './heroParisLift.ts';
import { EIFFEL, ORIGIN, PROFILE } from './heroParisPlan.ts';

const DECK = { y0: 32, y1: 42, half: 17 } as const;
const LAMP = new THREE.Color(0xffb44a);

/** How far the corners stand from the axis at height y. */
function reach(y: number): number {
  for (let i = 1; i < PROFILE.length; i++) {
    const [y0, r0] = PROFILE[i - 1];
    const [y1, r1] = PROFILE[i];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return PROFILE[PROFILE.length - 1][1];
}

/** A point by the axis: `r` metres out towards corner k (0 west, 1 north, 2 east, 3 south), and `q` metres towards the next corner. */
function at(k: number, r: number, y: number, q = 0): THREE.Vector3 {
  const dir = [[-1, 0], [0, -1], [1, 0], [0, 1]];
  const [ax, az] = dir[k % 4];
  const [bx, bz] = dir[(k + 1) % 4];
  return new THREE.Vector3(EIFFEL.x - ORIGIN.x + ax * r + bx * q, y, EIFFEL.z - ORIGIN.z + az * r + bz * q);
}

/** The point moved 0.8 m further from the tower's axis. */
function proud(p: THREE.Vector3): THREE.Vector3 {
  const out = new THREE.Vector3(p.x - (EIFFEL.x - ORIGIN.x), 0, p.z - (EIFFEL.z - ORIGIN.z)).normalize();
  return p.clone().addScaledVector(out, 0.8);
}

export function* buildEiffel(b: DistrictBuilder, glow: Glow): Generator<string> {
  // dull brown-bronze paint by day; the gold is the night's floodlighting only
  const iron = lit(b, { color: 0x6a5138, emissive: 0xd8933a, roughness: 0.7, metalness: 0.3 }, 0, 0.95);
  const steel = new Beams();

  // ---- the four legs, each a square lattice column, up to the second platform
  const legs = [0, 6, 13, 20, 27, 32, 42, 48, 54, 59, 64];
  const width = (y: number) => 10.5 - (y / 64) * 6;
  // the four chords of leg k: the outer one on the profile, two beside it on the tower's faces, the inner one
  const chords = (k: number, y: number) => {
    const r = reach(y);
    const w = width(y) / Math.SQRT2;
    return [at(k, r, y), at(k, r - w, y, w), at(k, r - 2 * w, y), at(k, r - w, y, -w)];
  };
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i + 1 < legs.length; i++) {
      const lo = chords(k, legs[i]);
      const hi = chords(k, legs[i + 1]);
      for (let c = 0; c < 4; c++) {
        const d = (c + 1) % 4;
        steel.add(lo[c], hi[c], c === 0 ? 1.35 : 1.05);
        // (the lift's doors are between the Strip leg's two inner faces: no braces across them)
        if (k || i || !(c % 3)) steel.add(lo[c], hi[d], 0.45), steel.add(lo[d], hi[c], 0.45);
        steel.add(hi[c], hi[d], 0.55);
      }
      // just outside the steel, or the steel would hide its own light
      glow.line(proud(lo[0]), proud(hi[0]), LAMP);
    }
  }
  yield 'eiffel legs';

  // ---- the great arches between neighbouring legs, under the restaurant deck
  for (let k = 0; k < 4; k++) {
    const arc = (lift: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const s = Math.sin(t * Math.PI);
        const y = 6 + lift + 22 * s;
        // from the foot of leg k to the foot of the next, on the face between them
        const r = reach(y) - width(y) * 0.45;
        const p = at(k, r, y).lerp(at(k + 1, r, y), 0.5 - 0.5 * Math.cos(t * Math.PI));
        pts.push(p);
      }
      return pts;
    };
    const low = arc(0);
    const high = arc(3);
    for (let i = 0; i < 18; i++) {
      steel.add(low[i], low[i + 1], 1.1);
      steel.add(high[i], high[i + 1], 0.8);
      steel.add(low[i], high[i], 0.4);
      steel.add(low[i], high[i + 1], 0.32);
      glow.line(proud(low[i]), proud(low[i + 1]), LAMP);
    }
  }

  // ---- the shaft above: four chords, cross bracing on each face, the bays getting shorter as it narrows
  let y = 64;
  while (y < 145) {
    const next = Math.min(145, y + Math.max(5, reach(y) * 1.05));
    for (let k = 0; k < 4; k++) {
      const a0 = at(k, reach(y), y);
      const a1 = at(k, reach(next), next);
      const c0 = at(k + 1, reach(y), y);
      const c1 = at(k + 1, reach(next), next);
      steel.add(a0, a1, 0.95);
      steel.add(a0, c1, 0.38);
      steel.add(c0, a1, 0.38);
      steel.add(a1, c1, 0.48);
      // the middle upright of the face
      steel.add(a0.clone().lerp(c0, 0.5), a1.clone().lerp(c1, 0.5), 0.42);
      glow.line(proud(a0), proud(a1), LAMP);
    }
    y = next;
  }
  steel.build(b, iron);
  yield 'eiffel shaft';

  // ---- the decks, the gallery, the cupola and the spire
  const x = EIFFEL.x - ORIGIN.x;
  const z = EIFFEL.z - ORIGIN.z;
  const windows = picture(b, 512, 128, (g) => {
    g.fillStyle = '#6f5c45';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#20242c';
    for (let i = 0; i < 16; i++) g.fillRect(i * 32 + 4, 54, 24, 50);
    g.fillStyle = '#c8a860';
    g.fillRect(0, 10, 512, 26);
    g.fillStyle = '#2a1f14';
    g.font = 'bold 22px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('EIFFEL TOWER RESTAURANT', 256, 24, 470);
  }, false);
  const deck = lit(b, { map: windows, emissiveMap: windows, roughness: 0.6 }, 0, 1.0);
  const turn = Math.PI / 4;
  const box = (half: number, y0: number, y1: number, m: THREE.Material) => {
    mesh(b, new THREE.BoxGeometry(half * 2, y1 - y0, half * 2), m, x, (y0 + y1) / 2, z).rotation.y = turn;
  };
  box(DECK.half, DECK.y0, DECK.y1 - 1.4, deck);
  box(DECK.half + 0.8, DECK.y1 - 1.4, DECK.y1, iron);
  box(9.6, 63, 66, iron);
  box(5.2, 145, 147, iron);
  buildLiftHall(b, iron);
  box(4.2, 151, 152, iron);
  mesh(b, new THREE.SphereGeometry(2.8, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), iron, x, 152, z);
  mesh(b, new THREE.CylinderGeometry(0.7, 1.1, 5, 8), iron, x, 157, z);
  mesh(b, new THREE.CylinderGeometry(0.12, 0.3, EIFFEL.height - 159, 6), iron, x, (EIFFEL.height + 159) / 2, z);
  glow.point(x, EIFFEL.height, z, LAMP);
  for (const yy of [42, 66, 147, 151]) for (let k = 0; k < 4; k++) {
    const r = yy === 42 ? 25 : yy === 66 ? 13 : 6;
    for (let i = 0; i < 8; i++) {
      const p = at(k, r, yy).lerp(at(k + 1, r, yy), i / 8);
      glow.point(p.x, p.y, p.z, LAMP);
    }
  }
  // the feet: solid on the ground where each leg stands outside the casino
  for (let k = 0; k < 4; k++) {
    const p = at(k, reach(0) - 5, 0);
    b.collider(p.x - 4, p.x + 4, p.z - 4, p.z + 4, 0, 13, true);
    mesh(b, new THREE.CylinderGeometry(k ? 5.5 : 4.2, k ? 7 : 5.6, 3, 4), iron, p.x, 1.5, p.z); // (the lift stands behind the first)
  }
}
