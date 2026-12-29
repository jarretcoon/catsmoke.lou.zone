// The aircraft of the private ramp and the helipads: business jets (rear engines, a T-tail) and the sightseeing helicopter (an EC130: the bubble of glass, the
// tail rotor in its ring, in the tour fleet's silver, black and red), after photographs. The parked ones are drawn instanced (airportSignature.ts); the ones
// Lou flies are the same with the rotor turning and glass one sees through (src/realMap/flying.ts). Nose +z, wheels or skids on y = 0.
import * as THREE from 'three';
import { Hull, box, join, tint, tube, turned, upright, wheel, wing } from './aircraftKit.ts';

const COAL = 0x24272c;
const GLASS = 0x141d27;
const LEATHER = 0xb8a88c;

// ---------------------------------------------------------------- the helicopter

/** The rotor's hub over the ground, and how far its blades reach; the tail rotor's middle. */
export const HELI = { mast: 3.42, reach: 5.35, fan: [0, 2.02, -7.05] as const, seat: [0.45, 1.28, 0.95] as const, half: 1.15, nose: 3.05, tail: -8.2 };

const HELI_HULL = new Hull([
  { z: 3.05, y: 1.32, rx: 0.02, ry: 0.02 }, { z: 2.98, y: 1.33, rx: 0.3, ry: 0.27 }, { z: 2.78, y: 1.37, rx: 0.56, ry: 0.5 }, { z: 2.35, y: 1.48, rx: 0.82, ry: 0.78 },
  { z: 1.6, y: 1.63, rx: 0.98, ry: 0.98, n: 2.2 }, { z: 0.7, y: 1.7, rx: 1.03, ry: 1.06, n: 2.3 }, { z: -0.4, y: 1.72, rx: 1.02, ry: 1.05, n: 2.4 }, { z: -1.3, y: 1.78, rx: 0.93, ry: 0.96, n: 2.3 },
  { z: -2.0, y: 1.9, rx: 0.68, ry: 0.72, n: 2.1 }, { z: -2.7, y: 2.02, rx: 0.42, ry: 0.46 }, { z: -3.7, y: 2.08, rx: 0.32, ry: 0.35 }, { z: -5.2, y: 2.12, rx: 0.25, ry: 0.28 }, { z: -6.6, y: 2.14, rx: 0.17, ry: 0.22 },
]);
const COWL = new Hull([
  { z: 1.0, y: 2.62, rx: 0.12, ry: 0.06, n: 3 }, { z: 0.7, y: 2.72, rx: 0.4, ry: 0.22, n: 3 }, { z: 0.2, y: 2.8, rx: 0.52, ry: 0.36, n: 3 }, { z: -0.9, y: 2.78, rx: 0.54, ry: 0.42, n: 3 },
  { z: -1.9, y: 2.62, rx: 0.46, ry: 0.42, n: 2.8 }, { z: -2.7, y: 2.42, rx: 0.3, ry: 0.3, n: 2.4 }, { z: -3.3, y: 2.3, rx: 0.1, ry: 0.12 },
]);
/** Where the silver ends and the black begins, in degrees from the top, and the foot of the windows over it. */
const waist = (z: number): number => (z > 1 ? 118 + (z - 1) * 4 : z > -1.25 ? 103 + (z + 1.25) * 6.7 : Math.max(28, 103 + (z + 1.25) * 52));
const sill = (z: number): number => Math.min(waist(z) - 9, z > 0.95 ? 93 + (z - 0.95) * 6 : 88);

const strut = (s: number): THREE.BufferGeometry[] => [
  tube([[s * 1.12, 0.62, 2.55], [s * 1.12, 0.2, 2.35], [s * 1.12, 0.08, 1.9], [s * 1.12, 0.08, 0.6], [s * 1.12, 0.08, -1.3], [s * 1.12, 0.14, -1.7]], 0.055, COAL, 22, 7),
  tube([[s * 0.3, 0.72, 1.45], [s * 0.72, 0.66, 1.45], [s * 1.02, 0.34, 1.45], [s * 1.12, 0.08, 1.45]], 0.05, COAL, 10, 6),
  tube([[s * 0.3, 0.72, -0.75], [s * 0.72, 0.66, -0.75], [s * 1.02, 0.34, -0.75], [s * 1.12, 0.08, -0.75]], 0.05, COAL, 10, 6),
  box(0.34, 0.03, 0.9, s * 1.12, 0.3, 0.35, 0x3a3d42),
];

export interface Fleet {
  readonly name: string;
  readonly number: string;
  readonly body: number;
  readonly belly: number;
  readonly stripe: number;
  readonly ink: string;
  readonly numberInk: string;
}
/** The two sightseeing fleets by the Strip, Maverick's beside the private terminal and Papillon's on Koval Lane; what comes for Lou at five stars (chaos.ts), and 5 Star's by its hangar. */
export const FLEETS: readonly Fleet[] = [
  { name: 'Maverick', number: 'N711LV', body: 0xaab1b9, belly: COAL, stripe: 0xc4202a, ink: '#c4202a', numberInk: '#e8eaec' },
  { name: 'Papillon', number: 'N702CT', body: 0xa91320, belly: 0x8c0f1a, stripe: 0xcaa23c, ink: '#f0dca0', numberInk: '#f0dca0' },
  { name: 'POLICE', number: 'N911LV', body: 0xe9ebec, belly: 0x11161d, stripe: 0xc7a03a, ink: '#1a2d52', numberInk: '#e8eaec' },
  { name: '5 STAR', number: 'N355LV', body: 0xc6cace, belly: 0x25282d, stripe: 0x14161a, ink: '#14161a', numberInk: '#e8eaec' },
  // (the news, src/newsHeli.ts: it stands nowhere)
  { name: 'SKY 970', number: 'N970LV', body: 0xf1f3f5, belly: 0x14366f, stripe: 0xf0a81c, ink: '#14366f', numberInk: '#f6c24a' },
];

/** What does not turn. `open` leaves the windows out and fits the cabin: the one Lou flies; else they are dark glass. */
export function helicopterBody(open = false, fleet: Fleet = FLEETS[0]): THREE.BufferGeometry {
  const h = HELI_HULL;
  const { body: SILVER, belly: DARK, stripe: RED } = fleet;
  const list: THREE.BufferGeometry[] = [];
  const skin = (z0: number, z1: number, a0: number | ((z: number) => number), a1: number | ((z: number) => number), nz: number, na: number, hex: number, off = 0): void => void list.push(...h.both(z0, z1, a0, a1, nz, na, hex, off));
  // the nose's cap, the roof, the posts, the skin under the windows, the belly, the boom
  skin(2.9, 3.05, 0, 122, 3, 10, SILVER);
  skin(2.9, 3.05, 122, 180, 3, 4, DARK);
  skin(-2.7, 0.95, 0, 30, 14, 3, SILVER);
  skin(0.95, 2.9, 0, 2.6, 8, 1, COAL);
  for (const [z0, z1] of [[0.86, 0.98], [-0.3, -0.18]]) skin(z0, z1, 30, sill, 1, 8, COAL);
  skin(-2.7, -1.2, 30, (z) => Math.max(30, sill(z)), 8, 6, SILVER);
  skin(-2.7, 2.9, (z) => Math.max(30, sill(z)), waist, 27, 2, SILVER);
  skin(-2.7, 2.9, waist, 180, 27, 7, DARK);
  skin(-6.6, -2.7, 0, 180, 9, 9, DARK);
  // the red that sweeps from under the door up to the cowling, one broad and two thin
  skin(-2.6, 2.3, (z) => waist(z) - 3.4, (z) => waist(z) + 3.4, 26, 1, RED, 0.012);
  skin(-2.4, 1.5, (z) => waist(z) - 11, (z) => waist(z) - 8, 22, 1, RED, 0.012);
  skin(-2.2, 0.7, (z) => waist(z) - 17, (z) => waist(z) - 15, 18, 1, RED, 0.012);
  if (!open) for (const [z0, z1, n] of [[0.98, 2.9, 10], [-0.18, 0.86, 5], [-1.2, -0.3, 5]] as const) skin(z0, z1, z0 > 0.9 ? 2.6 : 30, sill, n, 8, GLASS, -0.004);
  // the engine's cowling, its intakes and the pipe
  list.push(...COWL.both(-3.3, 1.0, 0, 125, 14, 8, SILVER));
  for (const s of [1, -1]) list.push(box(0.05, 0.2, 0.5, s * 0.53, 2.86, 0.0, 0x111317));
  list.push(turned([[0.16, -2.9], [0.19, -3.1], [0.19, -3.55], [0.14, -3.55], [0.13, -3.1]], 0, 2.5, 12, 0x5c5650));
  // the ring round the tail rotor with the fin over it, and the stabiliser
  list.push(
    upright([[-6.35, 2.36], [-7.1, 2.94], [-7.62, 4.06], [-8.12, 4.06], [-7.96, 2.72], [-7.98, 1.72], [-7.6, 1.14], [-6.95, 0.98], [-6.4, 1.3], [-6.2, 1.9]], 0.2, 0, DARK, (s) => {
      const hole = new THREE.Path();
      hole.absarc(-7.05, 2.02, 0.66, 0, Math.PI * 2, true);
      s.holes.push(hole);
    }, 0.05)
  );
  for (const s of [1, -1]) list.push(upright([[-7.24, 3.22], [-7.4, 3.56], [-7.99, 3.56], [-7.96, 3.22]], 0.01, s * 0.156, RED));
  list.push(tint(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 12).rotateZ(Math.PI / 2).translate(...HELI.fan), 0x3c4047));
  for (const s of [1, -1]) {
    list.push(wing([{ x: 0.1, y: 2.12, z: -4.75, chord: 0.62, thick: 0.09 }, { x: 1.3, y: 2.12, z: -4.86, chord: 0.5, thick: 0.07 }], s as 1 | -1, DARK));
    list.push(...strut(s));
    list.push(tint(new THREE.SphereGeometry(0.05, 8, 6).translate(s * 1.32, 2.12, -5.0), s > 0 ? 0xff2a2a : 0x2aff62));
  }
  list.push(box(0.06, 0.5, 0.36, 0, 0.72, -7.25, COAL)); // the skid under the ring
  // the mast
  list.push(tint(new THREE.CylinderGeometry(0.075, 0.1, 0.52, 10).translate(0, 3.26, 0.05), 0x6a6e74));
  list.push(tint(new THREE.CylinderGeometry(0.2, 0.24, 0.1, 12).translate(0, 3.14, 0.05), 0x44484e));
  if (open) {
    // each on a slim pedestal: a cushion, a back with its wings, a head rest and the belts over it
    const seat = (x: number, z: number, w: number, y: number): void => {
      list.push(box(w, 0.1, 0.44, x, y, z, LEATHER), box(w * 0.82, 0.05, 0.38, x, y + 0.07, z + 0.01, 0xc9baa0), box(w, 0.6, 0.09, x, y + 0.36, z - 0.24, LEATHER, (g) => g.rotateX(-0.12)));
      for (const s of [1, -1]) list.push(box(0.05, 0.52, 0.16, x + s * (w / 2 - 0.01), y + 0.34, z - 0.19, 0xa3947a, (g) => g.rotateX(-0.12)), box(0.035, 0.5, 0.012, x + s * w * 0.2, y + 0.38, z - 0.183, COAL, (g) => g.rotateX(-0.12)));
      list.push(box(w * 0.55, 0.17, 0.08, x, y + 0.77, z - 0.29, LEATHER), box(w * 0.42, 0.16, 0.26, x, y - 0.12, z, COAL));
    };
    for (const x of [0.45, -0.45]) seat(x, 1.0, 0.44, 1.05);
    for (const x of [0.63, 0.21, -0.21, -0.63]) seat(x, -0.55, 0.38, 1.16);
    list.push(box(1.3, 0.04, 3.1, 0, 0.86, 0.3, 0x33363c));
    list.push(box(0.62, 0.42, 0.3, 0, 1.28, 2.1, 0x1b1d21, (g) => g.rotateX(-0.35)), box(0.5, 0.26, 0.02, 0, 1.36, 1.93, 0x274a63, (g) => g.rotateX(-0.35)), box(0.2, 0.5, 0.7, 0, 0.95, 1.9, 0x1b1d21));
    list.push(tube([[0.45, 0.78, 1.62], [0.45, 1.05, 1.56], [0.45, 1.24, 1.46]], 0.02, 0x111317, 6, 5));
  }
  return join(list);
}

/** The glass alone: the windscreen and the doors' windows. */
export function helicopterGlass(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const [z0, z1, n] of [[0.98, 2.9, 10], [-0.18, 0.86, 5], [-1.2, -0.3, 5]] as const) list.push(...HELI_HULL.both(z0, z1, z0 > 0.9 ? 2.6 : 30, sill, n, 8, 0xffffff));
  return join(list);
}

/** The three blades and their hub, about its own axis at the origin. */
export function helicopterRotor(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [tint(new THREE.CylinderGeometry(0.16, 0.2, 0.16, 12), 0x3c4047), tint(new THREE.SphereGeometry(0.13, 10, 6).translate(0, 0.09, 0), 0x6a6e74)];
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.5;
    const blade = [box(0.13, 0.07, 0.8, 0, 0, 0.55, 0x4a4e55), box(0.3, 0.035, 4.5, 0, -0.02, 3.1, 0x2a2d32), box(0.3, 0.037, 0.3, 0, -0.02, 5.2, 0xe8d24a)];
    for (const g of blade) list.push(g.rotateX(0.02).rotateY(a)); // (they hang a little)
  }
  return join(list);
}
/** The tail rotor's ten blades, about its own axis (x) at the origin. */
export function helicopterFan(): THREE.BufferGeometry {
  return join(Array.from({ length: 10 }, (_, k) => box(0.05, 0.5, 0.1, 0, 0.38, 0, 0x9aa0a8, (g) => g.rotateY(0.5)).rotateX((k * Math.PI) / 5)));
}
/** Where its names are: a strip on each side of the cowling, and the number on the boom (u, v in the picture of `helicopterNames`). */
export function helicopterLetters(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const side of [1, -1] as const) {
    list.push(COWL.patch(-1.6, 0.35, 48, 84, 6, 3, 0, { off: 0.012, side, uv: [0, 0.5, 1, 1] }));
    list.push(HELI_HULL.patch(-5.0, -3.1, 62, 112, 4, 4, 0, { off: 0.01, side, uv: [0, 0, 1, 0.5] }));
  }
  return join(list);
}
export function helicopterNames(g: CanvasRenderingContext2D, w: number, h: number, fleet: Fleet): void {
  g.clearRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = fleet.ink;
  g.font = `italic 900 ${h * 0.34}px Georgia, 'Times New Roman', serif`;
  g.fillText(fleet.name, w / 2, h * 0.25, w * 0.94);
  g.fillStyle = fleet.numberInk;
  g.font = `700 ${h * 0.36}px Arial, sans-serif`;
  g.fillText(fleet.number, w / 2, h * 0.75, w * 0.9);
}
/** The parked one in one piece, its rotor still. */
export function helicopterGeometry(fleet: Fleet = FLEETS[0]): THREE.BufferGeometry {
  return join([helicopterBody(false, fleet), helicopterRotor().translate(0, HELI.mast, 0.05), helicopterFan().translate(...HELI.fan)]);
}

// ---------------------------------------------------------------- the business jet

/** Its middle over the wheels, for the one Lou flies. */
export const JET = { seat: [0.35, 2.35, 5.9] as const, half: 1.05, nose: 9.1, tail: -10.6, span: 9.2, gear: -1.1 };
const JET_HULL = new Hull([
  { z: 9.1, y: 1.76, rx: 0.02, ry: 0.02 }, { z: 9.04, y: 1.76, rx: 0.17, ry: 0.15 }, { z: 8.85, y: 1.78, rx: 0.34, ry: 0.3 }, { z: 8.4, y: 1.83, rx: 0.57, ry: 0.5 }, { z: 7.8, y: 1.91, rx: 0.75, ry: 0.67 }, { z: 7.1, y: 2.0, rx: 0.89, ry: 0.82 },
  { z: 6.4, y: 2.1, rx: 0.98, ry: 0.97 }, { z: 5.4, y: 2.15, rx: 1.05, ry: 1.06 }, { z: 0, y: 2.15, rx: 1.05, ry: 1.06 }, { z: -4.2, y: 2.16, rx: 1.05, ry: 1.05 }, { z: -6.4, y: 2.3, rx: 0.86, ry: 0.88 },
  { z: -8.4, y: 2.5, rx: 0.5, ry: 0.56 }, { z: -10.2, y: 2.68, rx: 0.12, ry: 0.18 },
]);
/** `body` is white and `accent` takes the owner's colour; `fixed` has its own colours. About 20 m long and 18 m across. */
export function bizJetGeometry(): { body: THREE.BufferGeometry; accent: THREE.BufferGeometry; fixed: THREE.BufferGeometry } {
  const h = JET_HULL;
  const body = [...h.both(-10.2, 5.4, 0, 108, 22, 9, 0xf4f4f2), ...h.both(5.4, 9.1, 0, 108, 10, 9, 0xf4f4f2)];
  const accent: THREE.BufferGeometry[] = [];
  const fixed: THREE.BufferGeometry[] = [];
  // the owner's colour: the belly, a broad stripe that climbs to the fin and a thin one over it
  const line = (z: number): number => (z > 2 ? 108 : z > -5 ? 108 - (2 - z) * 1.6 : 96.8 - (-5 - z) * 13);
  accent.push(...h.both(-10.2, 5.4, 124, 180, 22, 5, 0xffffff), ...h.both(5.4, 9.1, 124, 180, 10, 5, 0xffffff));
  body.push(...h.both(-10.2, 5.4, 108, 124, 22, 2, 0xf4f4f2), ...h.both(5.4, 9.1, 108, 124, 10, 2, 0xf4f4f2));
  accent.push(...h.both(-9.6, 8.6, (z) => Math.max(8, line(z) - 4), (z) => Math.max(14, line(z) + 1.5), 40, 1, 0xffffff, 0.012));
  accent.push(...h.both(-9.2, 7.6, (z) => Math.max(4, line(z) - 7.4), (z) => Math.max(6, line(z) - 6.2), 40, 1, 0xffffff, 0.012));
  // the windscreen in four panes, the seven windows a side with their frames, the door
  for (const [z0, z1, a0, a1] of [[6.62, 7.5, 2, 30], [6.35, 7.25, 32, 60]] as const) fixed.push(...h.both(z0, z1, (z) => a0 + (7.5 - z) * 2, a1, 4, 4, 0x10161e, 0.012));
  for (let i = 0; i < 7; i++) {
    const z = 3.5 - i * 1.02;
    fixed.push(...h.both(z - 0.27, z + 0.27, 60, 84, 2, 3, 0x9aa0a8, 0.008), ...h.both(z - 0.21, z + 0.21, 62.5, 81.5, 2, 3, 0x141c26, 0.016));
  }
  for (const [z0, z1, a0, a1] of [[5.24, 5.27, 46, 116], [4.36, 4.39, 46, 116], [4.36, 5.27, 45, 46.6], [4.36, 5.27, 115.4, 117]] as const) fixed.push(h.patch(z0, z1, a0, a1, 1, 8, 0x7c848c, { off: 0.01 }));
  for (const s of [1, -1] as const) {
    fixed.push(wing([{ x: 0.5, y: 1.45, z: 2.6, chord: 4.4, thick: 0.42 }, { x: 3.2, y: 1.58, z: 0.9, chord: 2.7, thick: 0.28 }, { x: 8.0, y: 1.86, z: -1.9, chord: 1.35, thick: 0.13 }, { x: 8.35, y: 1.95, z: -2.15, chord: 1.2, thick: 0.1, lean: 30 }], s, 0xd3d7dc));
    accent.push(wing([{ x: 8.35, y: 1.95, z: -2.15, chord: 1.2, thick: 0.1, lean: 30 }, { x: 8.6, y: 2.2, z: -2.35, chord: 1.05, thick: 0.08, lean: 65 }, { x: 8.85, y: 3.15, z: -3.0, chord: 0.55, thick: 0.05, lean: 82 }], s, 0xffffff));
    fixed.push(wing([{ x: 0, y: 6.12, z: -8.9, chord: 1.75, thick: 0.17 }, { x: 3.5, y: 6.2, z: -10.35, chord: 0.85, thick: 0.08 }], s, 0xdde1e5));
    // the engine on its pylon
    fixed.push(wing([{ x: 0.75, y: 2.72, z: -4.2, chord: 1.9, thick: 0.2 }, { x: 1.35, y: 2.78, z: -4.2, chord: 1.9, thick: 0.2 }], s, 0xe6e8ea));
    body.push(turned([[0.52, -3.42], [0.63, -3.55], [0.7, -4.0], [0.7, -5.0], [0.6, -6.0], [0.46, -6.7]], s * 1.92, 2.8, 20, 0xf4f4f2));
    fixed.push(turned([[0.52, -3.42], [0.575, -3.36], [0.63, -3.44], [0.665, -3.62]], s * 1.92, 2.8, 20, 0xc4cad0), turned([[0.001, -3.5], [0.12, -3.72], [0.13, -3.8], [0.54, -3.8], [0.52, -3.42]], s * 1.92, 2.8, 20, 0x1c1f24));
    fixed.push(turned([[0.44, -6.6], [0.36, -6.95], [0.3, -6.95], [0.001, -6.5]], s * 1.92, 2.8, 14, 0x4a4742));
    accent.push(turned([[0.707, -4.05], [0.71, -4.1], [0.71, -4.45], [0.707, -4.5]], s * 1.92, 2.8, 20, 0xffffff));
    // the legs, their doors and wheels
    fixed.push(box(0.12, 1.15, 0.14, s * 1.75, 0.9, -1.1, 0xb4b8bd), box(0.05, 0.8, 0.7, s * 1.92, 1.0, -1.1, 0xe6e8ea), ...wheel(0.34, 0.2, s * 1.62, -1.1), ...wheel(0.34, 0.2, s * 1.9, -1.1));
    fixed.push(...wheel(0.25, 0.14, s * 0.12, 6.5));
    fixed.push(tint(new THREE.SphereGeometry(0.06, 8, 6).translate(s * 8.4, 1.98, -2.1), s > 0 ? 0xff2a2a : 0x2aff62));
  }
  fixed.push(box(0.1, 1.0, 0.12, 0, 0.72, 6.5, 0xb4b8bd));
  accent.push(upright([[-6.0, 3.0], [-7.4, 3.5], [-9.1, 6.15], [-10.75, 6.15], [-10.1, 2.75], [-8.2, 2.7]], 0.16, 0, 0xffffff, undefined, 0.04));
  return { body: join(body), accent: join(accent), fixed: join(fixed) };
}
