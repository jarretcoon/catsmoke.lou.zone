// The lanes of Brooklyn Bowl's hall (brooklynBowlInterior.ts): three of them, maple between gutters, the ball returns on the approach, the lit pin decks under
// the long picture, and the frames that are being bowled on the two outer lanes. The middle one stands racked: it is Lou's ([F], bowling.ts).
import * as THREE from 'three';
import { bowlArt, onArt } from './bowlArt';
import { sheet, type BowlKit, type Lamp } from './bowlKit';
import { glowMat } from './interiorKit';
import { prng } from './themedKit';

/** Middles of the lanes, west to east (old map numbers, as everything here). */
export const LANES = [119.85, 121.4, 122.95] as const;
export const LANE_WEST = 119.0;
export const LANE_EAST = 123.7;
export const FOUL = -93.7;
/** The front of the pin decks. */
export const DECK = -90.5;
const BACK = -88.9;
const TOP = 0.055;
const HEAD_PIN = -90.2;
/** The two ball returns, between the lanes. */
export const RETURNS = [120.625, 122.175] as const;
export const RETURN_Z = -94.2;
export const BALLS = [0xd8281e, 0x1c62d8, 0x2aa84a, 0xe8861a, 0x7a2ab8, 0xe83a8a, 0x18a0a8, 0xd8c01e, 0x20242e] as const;

export const LANE_LAMPS: readonly Lamp[] = [
  ...LANES.map((x) => ({ x, y: 0.92, z: -90.15, color: 0xf2f4ff, power: 1.7, reach: 0.95 })),
  { x: 120.3, y: 1.8, z: -91.3, color: 0xff4a4a, power: 0.8, reach: 1.7 },
  { x: 122.6, y: 1.8, z: -91.3, color: 0xff4a5a, power: 0.8, reach: 1.7 },
  { x: 121.4, y: 2.7, z: -92.2, color: 0x8abaff, power: 0.7, reach: 2 },
  { x: 121.4, y: 4, z: -92.9, color: 0xffe6c4, power: 1.3, reach: 2.6 },
];

/** A bowling ball of the house. */
export function houseBall(k: BowlKit, color: number, x: number, y: number, z: number): void {
  k.shiny(new THREE.SphereGeometry(0.108, 14, 10), color, x, y, z);
}

/** One ball return: the hood the balls come out of, the tray, and two key pads on bent arms. */
function ballReturn(k: BowlKit, x: number, seed: number): void {
  const R = prng(seed);
  k.feet.push({ x0: x - 0.2, x1: x + 0.2, z0: RETURN_Z - 0.4, z1: RETURN_Z + 0.42 });
  k.at(x, 0, RETURN_Z, 0, () => {
    k.box(0x26282e, 0, 0.1, 0, 0.26, 0.14, 0.7);
    k.shiny(new THREE.BoxGeometry(0.38, 0.42, 0.34), 0x17181c, 0, 0.27, 0.24);
    k.shiny(new THREE.CylinderGeometry(0.17, 0.17, 0.38, 16, 1, false, 0, Math.PI), 0x17181c, 0, 0.48, 0.24, 0, 0, Math.PI / 2);
    k.add(new THREE.CircleGeometry(0.125, 16), 0x040405, 0, 0.47, 0.066, Math.PI);
    k.add(new THREE.RingGeometry(0.125, 0.145, 18), 0x6a6e76, 0, 0.47, 0.064, Math.PI);
    k.box(0x202228, 0, 0.36, -0.14, 0.34, 0.03, 0.44);
    for (const s of [-1, 1]) {
      k.shiny(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), 0xb8bcc4, s * 0.19, 0.43, -0.13, 0, Math.PI / 2);
      k.cyl(0x34363c, s * 0.12, 0.25, -0.28, 0.02, 0.02, 0.24, 6);
      // the arm: up, then out over the tray, with the pad at the end
      k.shiny(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 8), 0xb8bcc4, s * 0.17, 0.62, -0.3, 0, -0.22);
      k.shiny(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8), 0xb8bcc4, s * 0.145, 0.93, -0.36, 0, 0.1, s * 0.3);
      k.box(0xc8ccd4, s * 0.105, 1.045, -0.36, 0.19, 0.028, 0.15, 0, -0.75);
      k.screen(bowlArt().sheet, onArt(new THREE.PlaneGeometry(0.17, 0.127), 'keys').rotateX(0.82), s * 0.105, 1.058, -0.374, Math.PI);
    }
    for (let i = 0; i < 6; i++) houseBall(k, BALLS[Math.floor(R() * BALLS.length)], (i % 2 ? 0.1 : -0.1) + (R() - 0.5) * 0.02, 0.485, -0.3 + Math.floor(i / 2) * 0.2 + (i % 2) * 0.05);
  });
}

/** The maple and what is let into it. */
function lane(k: BowlKit, x: number): void {
  const { boards } = bowlArt();
  const len = BACK - FOUL;
  const mid = (FOUL + BACK) / 2;
  const flat = -Math.PI / 2;
  k.varnished(boards, sheet(len, 1.05, [1.9, 0.4], 0.16, x), x, TOP, mid, Math.PI / 2, 0xffd694, flat);
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.21, len, 6, 14);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, -Math.sqrt(Math.max(0, 0.105 ** 2 - p.getX(i) ** 2)) * 0.36);
    g.computeVertexNormals();
    k.shiny(g, 0x24262c, x + s * 0.63, TOP, mid, 0, flat);
  }
  k.box(0x0c0c0e, x, TOP + 0.002, FOUL, 1.05, 0.004, 0.03); // the foul line
  // seven arrows, and the dots before them
  for (let i = -3; i <= 3; i++) {
    const a = new THREE.BufferGeometry();
    a.setAttribute('position', new THREE.Float32BufferAttribute([-0.026, 0, 0, 0.026, 0, 0, 0, 0, 0.15], 3));
    a.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    a.setIndex([0, 2, 1]);
    k.add(a, 0x5a2410, x + i * 0.13, TOP + 0.003, FOUL + 1.28 - Math.abs(i) * 0.14);
  }
  for (const i of [-4, -3, -2, 2, 3, 4]) k.add(new THREE.CircleGeometry(0.012, 8), 0x5a2410, x + i * 0.1, TOP + 0.003, FOUL + 0.55, 0, flat);
}

/** Everything of the lanes that stands still. */
export function lanes(k: BowlKit): void {
  const { sheet: art, boards } = bowlArt();
  const width = LANE_EAST - LANE_WEST;
  const cx = (LANE_EAST + LANE_WEST) / 2;
  for (const x of LANES) lane(k, x);
  const between = [LANE_WEST + 0.05, ...RETURNS, LANE_EAST - 0.03];
  for (const x of between) k.box(0x17181c, x, TOP - 0.01, (FOUL + DECK) / 2, x === between[0] ? 0.12 : 0.05, 0.03, DECK - FOUL);
  RETURNS.forEach((x, i) => ballReturn(k, x, 5 + i * 7));

  // the pin decks: pale side walls, a black curtain behind, the tube over the pins
  for (const x of between) k.box(0xc8ccd4, x, 0.55, (DECK + BACK) / 2, 0.07, 1.1, BACK - DECK);
  k.box(0x16171c, cx, 0.55, BACK + 0.03, width, 1.1, 0.06);
  k.box(0x101114, cx, 1.1, (DECK + BACK) / 2, width, 0.04, BACK - DECK);
  for (const x of LANES) k.lamp(0xf4f6ff, x, 1.05, -90.36, 1.2, 0.03, 0.05);

  // the long picture over them, in a black frame, and the timber wall over that
  k.box(0x0b0b0e, cx, 1.72, DECK + 0.02, width, 1.3, 0.08);
  k.screen(art, onArt(new THREE.PlaneGeometry(width - 0.06, 1.18), 'pins'), cx, 1.72, DECK - 0.024, Math.PI);
  k.box(0x0b0b0e, cx, 1.075, DECK - 0.01, width, 0.05, 0.1);
  k.reflection(art, onArt(sheet(width - 0.06, 2.5, undefined, 0.3), 'pins', [1, 0]), cx, TOP + 0.005, DECK - 1.25, 0, 0.3);
  k.picture(boards, sheet(width, 3.06, [2.6, 1.5]), cx, 3.9, DECK, Math.PI, 0x8a6446);
  k.picture(boards, sheet(BACK + 0.45 - DECK, 5.4, [2.6, 1.5]), LANE_WEST - 0.005, 2.7, (DECK + BACK + 0.45) / 2, -Math.PI / 2, 0x8a6446); // its side toward the stage
  k.box(0x1a1a1e, LANE_WEST, 2.7, DECK, 0.06, 5.4, 0.06);
  k.box(0x1a1a1e, cx, 2.39, DECK - 0.03, width, 0.07, 0.12);
  // BOWLING SHOWS & SIDE-SHOWS, in bulbs
  k.box(0x120c08, cx, 4.2, DECK - 0.03, 2.62, 1.14, 0.06);
  k.screen(art, onArt(new THREE.PlaneGeometry(2.5, 1.05), 'shows'), cx, 4.2, DECK - 0.066, Math.PI);

  // a screen with the badge over each lane, on rods from a pipe
  const z = -91.75;
  k.cyl(0x202228, cx, 4.62, z, 0.03, 0.03, width, 8, 0, 0, Math.PI / 2);
  for (const x of LANES) {
    for (const s of [-1, 1]) k.cyl(0x202228, x + s * 0.3, 3.85, z + 0.02, 0.01, 0.01, 1.54, 5);
    k.box(0x0b0b0e, x, 2.84, z + 0.03, 0.92, 0.58, 0.07);
    k.screen(art, onArt(new THREE.PlaneGeometry(0.84, 0.51), 'badge'), x, 2.84, z - 0.008, Math.PI);
    k.disc(0x1a3c66, x, 2.84, z - 0.05, 0.75);
  }
}

// ---------------------------------------------------------------- the frames being bowled
const pinShape = [[0, 0], [0.026, 0], [0.034, 0.02], [0.057, 0.09], [0.06, 0.13], [0.05, 0.18], [0.03, 0.24], [0.0235, 0.27], [0.027, 0.3], [0.032, 0.335], [0.026, 0.365], [0, 0.38]] as const;

/** One pin, painted: white, the two red rings on its neck, a little darker toward the floor and away from the room. */
function pinGeometry(): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(pinShape.map(([r, y]) => new THREE.Vector2(r, y)), 10);
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  const c = new Float32Array(p.count * 3);
  const [white, red] = [new THREE.Color(0xf6f4ee), new THREE.Color(0xc41e22)];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const ring = Math.abs(y - 0.27) < 0.01 || Math.abs(y - 0.24) < 0.01;
    const s = 0.62 + 0.2 * Math.max(0, n.getY(i)) + 0.24 * Math.max(0, -n.getZ(i)) + 0.1 * Math.min(1, y * 3);
    const t = ring ? red : white;
    c.set([t.r * s, t.g * s, t.b * s], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

const PERIOD = 13;
const ROLL = 1.9;
const at = new THREE.Matrix4();
const turn = new THREE.Quaternion();
const axis = new THREE.Vector3();
const place = new THREE.Vector3();
const full = new THREE.Vector3(1, 1, 1);
const ease = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** The pins on their decks and the balls that come down the two outer lanes: a throw, the pins fall, the deck is cleared, the next rack comes down. */
export function framesInPlay(into: THREE.Group): (t: number) => void {
  const pins = new THREE.InstancedMesh(pinGeometry(), glowMat(), LANES.length * 10);
  const ball = new THREE.SphereGeometry(0.108, 16, 12);
  {
    const n = ball.attributes.normal as THREE.BufferAttribute;
    const c = new Float32Array(n.count * 3);
    const blue = new THREE.Color(0x2470e0);
    for (let i = 0; i < n.count; i++) {
      const s = 0.4 + 0.5 * Math.max(0, n.getY(i));
      const hot = Math.max(0, n.getY(i) * 0.8 - n.getZ(i) * 0.6) ** 20 * 0.9;
      c.set([blue.r * s + hot, blue.g * s + hot, blue.b * s + hot], i * 3);
    }
    ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  const balls = new THREE.InstancedMesh(ball, glowMat(), 2);
  for (const m of [pins, balls]) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; // (a few pins; the room itself is only drawn when he is in it or looks in)
    m.userData.dynamic = true;
    into.add(m);
  }

  const spot = (i: number): [number, number] => {
    const r = i < 1 ? 0 : i < 3 ? 1 : i < 6 ? 2 : 3;
    return [(i - (r * (r + 1)) / 2 - r / 2) * 0.305, r * 0.264];
  };
  const put = (l: number, i: number, x: number, y: number, z: number, lean = 0, way = 0): void => {
    turn.setFromAxisAngle(axis.set(Math.cos(way), 0, -Math.sin(way)), lean);
    pins.setMatrixAt(l * 10 + i, at.compose(place.set(x, y, z), turn, full));
  };
  for (let l = 0; l < LANES.length; l++) for (let i = 0; i < 10; i++) {
    const [px, pz] = spot(i);
    put(l, i, LANES[l] + px, TOP, HEAD_PIN + pz);
  }

  return (t) => {
    [0, 2].forEach((l, which) => {
      const now = t + which * 6.1;
      const s = now % PERIOD;
      const R = prng(1 + l * 97 + (Math.floor(now / PERIOD) % 500) * 13);
      const hook = (R() - 0.5) * 0.5;
      const aim = (R() - 0.5) * 0.2;
      const u = s / ROLL;
      const gone = s > ROLL + 0.45;
      place.set(LANES[l] + aim * Math.min(1, u) + hook * Math.sin(Math.min(1, u) * Math.PI) * 0.4, gone ? -3 : TOP + 0.108, FOUL + 0.1 + u * (HEAD_PIN - FOUL - 0.2));
      balls.setMatrixAt(which, at.compose(place, turn.identity(), full));
      const left = R() < 0.4 ? 0 : 1 + Math.floor(R() * 3); // a strike, or one to three that stay up
      for (let i = 0; i < 10; i++) {
        const [px, pz] = spot(i);
        const x = LANES[l] + px;
        const z = HEAD_PIN + pz;
        const [a, b] = [R(), R()];
        if (s > 6.2) put(l, i, x, TOP + (1 - ease((s - 6.2) / 1.1)) * 1.15, z); // the next rack comes down
        else if (s > 4.7) put(l, i, x, -3, z);
        else {
          const falls = i < 10 - left;
          const f = falls ? ease((s - ROLL - pz * 0.35 - a * 0.08) / 0.32) : 0;
          const way = (px - aim) * 3 + (b - 0.5) * 1.1;
          const swept = ease((s - 3.7) / 0.9) * 1.5; // the bar pushes what is left back into the dark
          put(l, i, x + Math.sin(way) * f * 0.2, TOP + f * 0.05, Math.min(BACK + 0.6, z + Math.cos(way) * f * 0.2 + swept), f * 1.5, way);
        }
      }
    });
    pins.instanceMatrix.needsUpdate = true;
    balls.instanceMatrix.needsUpdate = true;
  };
}
