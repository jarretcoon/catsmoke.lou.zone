import * as THREE from 'three';
import { CrowdBatch, crowdLook, POSE } from '../humanKit';
import { closePeople } from './closePeople';
import { bottle } from './barBottles';
import { bowlArt, onArt, type ArtName } from './bowlArt';
import { BowlKit, sheet, tiledBox, type Lamp } from './bowlKit';
import { DECK, FOUL, framesInPlay, houseBall, BALLS, LANE_EAST, LANE_LAMPS, LANE_WEST, LANES, lanes, RETURN_Z, RETURNS } from './bowlLanes';
import { BAND, SITS, STAGE, stage, STAGE_LAMPS, type OnStage } from './bowlStage';
import type { WorldBuilder } from './builder';
import { glowMat, kitSeat, type Kit } from './interiorKit';
import { occupyStools, sofaSeats } from './seats';
import { lazyInterior, prng } from './themedKit';
import { looksUsable } from './usable';

/*
 * Brooklyn Bowl as a walk-in, built from photographs of the real hall on the LINQ Promenade: old brick and black steel, the long wooden bar with amber light
 * under its top, the stage with its red velvet, the ball racks along the rail, the black tufted sofas by the lanes with the lane numbers on the chests, the
 * guitar player on the screens over the pins, and wire cages with a bulb in each. The real one has 32 lanes on three floors; this is the piece of it that
 * fits behind the front door. The parts: bowlLanes.ts, bowlStage.ts, the pictures bowlArt.ts, and the light, worked out once, bowlKit.ts.
 * The dressing is built when the cat comes within 80 m and drawn only while he is inside or looking in.
 */

const X0 = 114; // the box behind the front
const X1 = 124;
const ZF = -97; // the promenade-side (front) face
const ZB = -88.15; // the Flamingo's north wall stands at -88.1, right behind the Bowl
const H = 12;
const CEIL = 5.4;
const DOOR = { x: 118.6, half: 1.2, h: 4.2 };

/** The hollow shell: front wall with the doorway, back and side walls, the roof. Returns nothing; colliders too. */
export function bowlShell(b: WorldBuilder, k: Kit, wall: THREE.Material): void {
  const T = 0.3;
  const dl = DOOR.x - DOOR.half;
  const dr = DOOR.x + DOOR.half;
  const body = 0xe8e6e0;
  // front: left of the door (mostly behind the drum), right of the door, and the header over it
  k.box(wall, body, (X0 + dl) / 2, H / 2, ZF + T / 2, dl - X0, H, T);
  k.box(wall, body, (dr + X1) / 2, H / 2, ZF + T / 2, X1 - dr, H, T);
  k.box(wall, body, DOOR.x, (DOOR.h + H) / 2, ZF + T / 2, dr - dl, H - DOOR.h, T);
  // back and sides
  k.box(wall, body, (X0 + X1) / 2, H / 2, ZB - T / 2, X1 - X0, H, T);
  k.box(wall, body, X0 + T / 2, H / 2, (ZF + ZB) / 2, T, H, ZB - ZF);
  k.box(wall, body, X1 - T / 2, H / 2, (ZF + ZB) / 2, T, H, ZB - ZF);
  // the roof over the room and the floor above it (the upstairs lanes are not open)
  k.box(wall, 0xd8d6d0, (X0 + X1) / 2, H + 0.05, (ZF + ZB) / 2, X1 - X0, 0.1, ZB - ZF);
  // colliders: walls with the door gap, and a solid block above the ceiling
  b.collider(X0, dl, ZF, ZF + T, 0, H, true);
  b.collider(dr, X1, ZF, ZF + T, 0, H, true);
  b.collider(dl, dr, ZF, ZF + T, DOOR.h, H, true);
  b.collider(X0, X1, ZB - T, ZB, 0, H, true);
  b.collider(X0, X0 + T, ZF, ZB, 0, H, true);
  b.collider(X1 - T, X1, ZF, ZB, 0, H, true);
  b.collider(X0, X1, ZF, ZB, CEIL, H, true);
}

// ---------------------------------------------------------------- where things stand (old map numbers)
const IN = { x0: X0 + 0.3, x1: X1 - 0.3, z0: ZF + 0.3, z1: ZB - 0.3 };
const FLOOR = 0.045;
/** The bar along the west wall: he can walk behind it from its south end. */
const BAR = { front: 116.15, back: 115.5, z0: -96.3, z1: -92.45, h: 1.08 };
const STOOL_X = 116.62;
const STOOLS = [-95.8, -95.1, -94.4, -93.7, -93.0] as const;
const ON_STOOLS = [0, 3] as const;
/** The rail between the hall and the lanes, with the house balls in it. */
const RACK = { x0: 118.68, x1: 118.98, z0: -93.35, z1: DECK };
const SOFA = { x: 121.55, z: -96.2, len: 2.3, h: 0.47 };
const CHAIR = { x: 123.24, z: -95.45 };
const CHEST = { x: 121.45, z: -95.28, w: 1.05, d: 0.46, h: 0.42 };
/** The wire cages with a bulb in each. */
const CAGES = [[120.7, 3.05, -95.7], [121.15, 2.75, -95.3], [121.6, 3.15, -95.75], [122.9, 2.95, -95.1], [118.6, 3.35, -94.9], [118.25, 3.05, -94.5]] as const;

const LAMPS: readonly Lamp[] = [
  ...STAGE_LAMPS,
  ...LANE_LAMPS,
  { x: 121.2, y: 2.75, z: -95.5, color: 0xffc084, power: 2.0, reach: 1.7 },
  { x: 122.9, y: 2.9, z: -95.2, color: 0xffc084, power: 1.2, reach: 1.5 },
  { x: 118.45, y: 3.1, z: -94.7, color: 0xffc084, power: 1.7, reach: 1.7 },
  // the bar: the strip under its top, the shelves, the three shades over it
  ...[-95.7, -94.4, -93.1].flatMap((z): Lamp[] => [
    { x: BAR.front + 0.22, y: 0.86, z, color: 0xffa030, power: 1.5, reach: 0.62 },
    { x: 114.95, y: 1.9, z, color: 0xffb45a, power: 0.95, reach: 0.95 },
    { x: 115.9, y: 2.0, z, color: 0xffc27a, power: 1.3, reach: 0.95 },
  ]),
  // the picture lamps over the posters
  { x: 121, y: 2.9, z: -96.15, color: 0xffdcb0, power: 1.0, reach: 0.95 },
  { x: 123.1, y: 2.9, z: -93.2, color: 0xffdcb0, power: 1.0, reach: 0.95 },
  { x: 123.1, y: 2.9, z: -91.6, color: 0xffdcb0, power: 1.0, reach: 0.95 },
  { x: 118.6, y: 2.6, z: -96.5, color: 0xffe8cc, power: 0.6, reach: 1.4 },
  // the lamps up between the beams, over everything
  { x: 116.9, y: 4.3, z: -94.6, color: 0xffe0bc, power: 1.1, reach: 2.6 },
  { x: 121.6, y: 4.3, z: -95.2, color: 0xffe0bc, power: 1.1, reach: 2.6 },
];

// ---------------------------------------------------------------- the room
function room(k: BowlKit): void {
  const { sheet: art, brick, boards } = bowlArt();
  const { x0, x1, z0, z1 } = IN;
  const flat = -Math.PI / 2;
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  // floors: old boards in the hall, stained concrete by the sofas, the diamonds by the bar
  const wood = 0x9a5a30;
  k.varnished(boards, sheet(LANE_WEST - x0, STAGE.z0 - z0, [2.4, 1.05], 0.22), (x0 + LANE_WEST) / 2, FLOOR, (z0 + STAGE.z0) / 2, 0, wood, flat);
  k.varnished(boards, sheet(LANE_WEST - STAGE.x1, z1 - STAGE.z0, [2.4, 1.05], 0.22), (STAGE.x1 + LANE_WEST) / 2, FLOOR, (STAGE.z0 + z1) / 2, 0, wood, flat);
  k.shiny(sheet(x1 - LANE_WEST, -95 - z0, undefined, 0.2), 0x5a2c1c, (LANE_WEST + x1) / 2, FLOOR, (z0 - 95) / 2, 0, flat);
  k.varnished(boards, sheet(1.3, x1 - LANE_WEST, [1.9, 0.4], 0.16), (LANE_WEST + x1) / 2, FLOOR + 0.002, (FOUL - 95) / 2, Math.PI / 2, 0xd89c54, flat); // the approach
  for (const z of [-95.35, -94.35, -93.35]) k.varnished(art, onArt(sheet(1.0, 1.0, undefined, 0.2), 'diamonds'), BAR.front + 0.56, FLOOR + 0.004, z + 0.05, 0, 0xffffff, flat);

  // walls: brick from floor to roof, dark boards to the height of a table
  const wall = (w: number, x: number, z: number, ry: number, y0 = 0, y1 = CEIL, low = true): void => {
    k.picture(brick, sheet(w, y1 - y0, [1.25, 1.25], 0.28, x + z, y0 / 1.25), x, (y0 + y1) / 2, z, ry, 0xf4ece6);
    if (!low) return;
    const [nx, nz] = [Math.sin(ry), Math.cos(ry)];
    k.picture(boards, sheet(w, 0.95, [2.6, 1.3], 0.3), x + nx * 0.03, 0.475, z + nz * 0.03, ry, 0x4e3222);
    k.box(0x2e1c12, x + nx * 0.035, 0.97, z + nz * 0.035, w, 0.05, 0.07, ry);
  };
  const [dl, dr] = [DOOR.x - DOOR.half, DOOR.x + DOOR.half];
  wall(dl - x0, (x0 + dl) / 2, z0 + 0.04, 0);
  wall(x1 - dr, (dr + x1) / 2, z0 + 0.04, 0);
  wall(dr - dl, DOOR.x, z0 + 0.04, 0, DOOR.h, CEIL, false);
  wall(z1 - z0, x0 + 0.04, cz, Math.PI / 2);
  wall(z1 - z0, x1 - 0.04, cz, -Math.PI / 2);
  k.picture(brick, sheet(LANE_WEST - x0, CEIL, [1.25, 1.25]), (x0 + LANE_WEST) / 2, CEIL / 2, z1 - 0.05, Math.PI, 0xa89c98);
  // the doorway: black steel, and EXIT over it
  for (const x of [dl - 0.02, dr + 0.02]) k.box(0x2c2c32, x, DOOR.h / 2, z0 - 0.12, 0.14, DOOR.h, 0.42);
  k.box(0x2c2c32, DOOR.x, DOOR.h + 0.02, z0 - 0.12, dr - dl + 0.18, 0.16, 0.42);
  k.box(0x0c0c0e, DOOR.x, DOOR.h - 0.28, z0 + 0.06, 0.5, 0.26, 0.05);
  k.screen(art, onArt(new THREE.PlaneGeometry(0.46, 0.225), 'exit'), DOOR.x, DOOR.h - 0.28, z0 + 0.09);

  // overhead: black, with everything showing: beams, the big duct, pipes, cable trays, speakers
  k.add(sheet(x1 - x0, z1 - z0, undefined, 0.5), 0x4a4440, cx, CEIL - 0.01, cz, 0, Math.PI / 2);
  const steel = 0x2c2a2c;
  for (const z of [-95.9, -93.95, -92.2]) {
    k.box(steel, cx, CEIL - 0.36, z, x1 - x0, 0.03, 0.2);
    k.box(steel, cx, CEIL - 0.03, z, x1 - x0, 0.03, 0.2);
    k.box(steel, cx, CEIL - 0.19, z, x1 - x0, 0.32, 0.025);
  }
  k.cyl(0x5a5c64, 119.6, 4.62, cz, 0.26, 0.26, z1 - z0, 18, 0, Math.PI / 2);
  for (let i = 0; i < 9; i++) k.cyl(0x6c6e76, 119.6, 4.62, z0 + 0.5 + i * 0.95, 0.275, 0.275, 0.05, 18, 0, Math.PI / 2);
  for (const [x, r, c] of [[115.4, 0.05, 0x5a2018], [117.3, 0.035, 0x4a4c52], [122.4, 0.05, 0x5a2018], [122.75, 0.03, 0x4a4c52]] as const) k.cyl(c, x, 4.88, cz, r, r, z1 - z0, 8, 0, Math.PI / 2);
  for (const [x, z] of [[120.4, -94.6], [122.6, -94.2], [116.9, -94.9]] as const) {
    k.cyl(0x17171a, x, 4.6, z, 0.01, 0.01, 1.1, 5);
    k.cyl(0x17171a, x, 3.95, z, 0.07, 0.17, 0.3, 14);
    k.cyl(0x3a3a40, x, 3.795, z, 0.15, 0.15, 0.012, 14);
  }
  // two steel posts with their lacing, as in the real hall
  for (const [x, z] of [[LANE_EAST - 0.12, -95.02], [x0 + 0.14, STAGE.z0 - 0.16]] as const) {
    k.box(0x1c1e24, x, CEIL / 2, z, 0.2, CEIL, 0.2);
    for (let i = 0; i < 12; i++) k.box(0x34363e, x, 0.4 + i * 0.42, z - 0.105, 0.25, 0.02, 0.012, 0, 0, i % 2 ? 0.95 : -0.95);
  }

  // the posters, each in its frame with a small lamp over it
  const poster = (name: ArtName, x: number, y: number, z: number, w: number, h: number, ry: number): void =>
    k.at(x, y, z, ry, () => {
      k.box(0x2a1a10, 0, 0, 0.02, w + 0.07, h + 0.07, 0.04);
      k.picture(art, onArt(sheet(w, h, undefined, 0.25), name), 0, 0, 0.043);
      k.cyl(0x101013, 0, h / 2 + 0.23, 0.14, 0.012, 0.012, 0.28, 6, 0, Math.PI / 2);
      k.cyl(0x101013, 0, h / 2 + 0.2, 0.28, 0.03, 0.09, 0.12, 12, 0, 0.35);
      k.bulb(0xffe0a8, 0, h / 2 + 0.15, 0.265, 0.03);
    });
  poster('posterCat', 120.4, 1.98, z0 + 0.05, 0.72, 1.1, 0);
  poster('posterCyclone', 121.75, 1.98, z0 + 0.05, 1.32, 1.0, 0);
  poster('posterReward', 123.1, 1.98, z0 + 0.05, 0.72, 1.1, 0);
  poster('posterWeird', x1 - 0.05, 1.98, -93.2, 0.72, 1.1, -Math.PI / 2);
  poster('posterCat', x1 - 0.05, 1.98, -92.2, 0.72, 1.1, -Math.PI / 2);
  poster('posterReward', x1 - 0.05, 1.98, -91.2, 0.72, 1.1, -Math.PI / 2);
  // painted boards over the front windows of the hall
  k.box(0x20130b, 121.75, 3.42, z0 + 0.06, 3.3, 0.68, 0.05);
  k.picture(art, onArt(sheet(3.2, 0.6), 'boards'), 121.75, 3.42, z0 + 0.09);

  // coloured bulbs on wires, from the brick over the bar to the beam over the rail
  const colours = [0xff4a3a, 0xffc83a, 0x3ac86a, 0x3a8aff, 0xff7ac0];
  for (let s = 0; s < 5; s++) {
    const z = -96.2 + s * 0.95;
    const [ax, ay, bx, by] = [x0 + 0.1, 4.35 - (s % 2) * 0.2, 118.85, 4.2 + (s % 2) * 0.2];
    let px = ax;
    let py = ay;
    for (let i = 1; i <= 12; i++) {
      const u = i / 12;
      const x = ax + (bx - ax) * u;
      const y = ay + (by - ay) * u - Math.sin(u * Math.PI) * 0.42;
      const len = Math.hypot(x - px, y - py);
      k.box(0x0c0c0c, (x + px) / 2, (y + py) / 2, z, len, 0.008, 0.008, 0, 0, Math.atan2(y - py, x - px));
      if (i < 12) k.bulb(colours[(i + s * 2) % colours.length], x, y - 0.04, z, 0.03);
      px = x;
      py = y;
    }
  }
}

/** A wire cage with an old bulb in it, on a cord. */
function cage(k: BowlKit, x: number, y: number, z: number): void {
  const top = CEIL - 0.36;
  k.cyl(0x141210, x, (top + y + 0.42) / 2, z, 0.007, 0.007, top - y - 0.42, 5);
  k.cyl(0x7a4e2a, x, y + 0.34, z, 0.012, 0.024, 0.2, 8);
  k.cyl(0x8a5a30, x, y + 0.23, z, 0.035, 0.035, 0.05, 10);
  const wire = 0xb87a44;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    // out from the neck, then in again to the foot
    k.at(x, y, z, a, () => {
      k.box(wire, 0, 0.11, 0.065, 0.008, 0.215, 0.008, 0, -0.38);
      k.box(wire, 0, -0.1, 0.07, 0.008, 0.225, 0.008, 0, 0.3);
    });
  }
  for (const [ry, r] of [[0.01, 0.105], [-0.205, 0.036]] as const) k.add(new THREE.TorusGeometry(r, 0.005, 4, 12).rotateX(Math.PI / 2), wire, x, y + ry, z);
  k.glow.add(new THREE.SphereGeometry(0.04, 10, 8).scale(1, 1.5, 1), k.glowing, 0xffc46a, x, y + 0.06, z);
  k.halo(0x7a3c10, x, y + 0.05, z, 0.34);
}

function bar(k: BowlKit): void {
  const { sheet: art, boards } = bowlArt();
  const { front, back, z0, z1, h } = BAR;
  const [cz, len] = [(z0 + z1) / 2, z1 - z0];
  const barn = 0x7a5236;
  // the front in barn boards, the light under the top, the brass rail for feet
  k.picture(boards, sheet(len, h - 0.06, [2.3, 0.95], 0.13), front, (h - 0.06) / 2, cz, Math.PI / 2, barn);
  k.picture(boards, sheet(front - back, h - 0.06, [2.3, 0.95], 0.2), (front + back) / 2, (h - 0.06) / 2, z1, 0, barn);
  k.box(0x1a120c, back + 0.03, (h - 0.06) / 2, cz, 0.06, h - 0.06, len);
  for (let i = 0; i <= 4; i++) k.box(0x24160e, front + 0.012, (h - 0.06) / 2, z0 + 0.05 + (i * (len - 0.1)) / 4, 0.03, h - 0.06, 0.08);
  k.lamp(0xffb84a, front + 0.05, h - 0.085, cz, 0.02, 0.018, len - 0.06);
  k.varnished(boards, tiledBox(front - back + 0.3, 0.06, len + 0.06, [1.1, 2.6]), (front + back) / 2 + 0.05, h, cz, 0, 0x5c3018);
  k.shiny(new THREE.CylinderGeometry(0.035, 0.035, len + 0.06, 10), 0x6a381c, front + 0.2, h, cz, 0, Math.PI / 2);
  k.shiny(new THREE.CylinderGeometry(0.022, 0.022, len, 10), 0xd8a848, front + 0.2, 0.2, cz, 0, Math.PI / 2);
  for (let i = 0; i <= 4; i++) k.cyl(0xb88a38, front + 0.11, 0.2, z0 + 0.1 + (i * (len - 0.2)) / 4, 0.012, 0.012, 0.19, 6, 0, 0, Math.PI / 2);

  // behind it: coolers with glass fronts, a steel top, three lit shelves, the painted panel, and pins along the very top
  const w = IN.x0;
  k.box(0x141416, w + 0.25, 0.45, cz, 0.5, 0.9, len);
  k.box(0x8a8e96, w + 0.26, 0.92, cz, 0.54, 0.04, len);
  for (let i = 0; i < 4; i++) {
    const z = z0 + (i + 0.5) * (len / 4);
    k.lamp(0x8a5a26, w + 0.505, 0.47, z, 0.012, 0.62, len / 4 - 0.14);
    for (let j = 0; j < 5; j++) k.box([0x2a5a2c, 0x7a3a14, 0xc8c8c0][(i + j) % 3], w + 0.515, 0.33, z - 0.3 + j * 0.15, 0.012, 0.24, 0.07);
    k.box(0xb8bcc4, w + 0.525, 0.5, z + len / 8 - 0.12, 0.02, 0.4, 0.015);
  }
  k.box(0x3a2416, w + 0.07, 1.95, cz, 0.04, 2.0, len);
  const glass = [0x2a8a3a, 0xc8801a, 0xd8d8e0, 0x7a2a8a, 0xb02a2a, 0x2a5ac8];
  for (let r = 0; r < 3; r++) {
    const y = 1.2 + r * 0.42;
    k.lamp(0xe8a850, w + 0.17, y, cz, 0.26, 0.022, len - 0.1);
    for (let i = 0; i < 19; i++) if (i % 5 !== 4) bottle(k.glow, glass[(i * 2 + r) % glass.length], w + 0.17, y + 0.155, z0 + 0.14 + i * ((len - 0.28) / 18), 0.27 + ((i * 7 + r) % 3) * 0.02);
  }
  for (let i = 0; i <= 4; i++) k.box(0x241810, w + 0.17, 1.95, z0 + (i * len) / 4, 0.32, 2.0, 0.05);
  k.picture(art, onArt(sheet(len, 0.72, undefined, 0.25), 'backbar'), w + 0.2, 2.72, cz, Math.PI / 2);
  k.box(0x1c120c, w + 0.1, 2.72, cz, 0.18, 0.78, len + 0.04);
  k.box(0x2a1a10, w + 0.18, 3.12, cz, 0.36, 0.05, len + 0.1);
  for (let i = 0; i < 12; i++) {
    const z = z0 + 0.2 + i * ((len - 0.4) / 11);
    k.shiny(new THREE.LatheGeometry([[0, 0], [0.034, 0.02], [0.06, 0.13], [0.03, 0.24], [0.032, 0.335], [0, 0.38]].map(([r, y]) => new THREE.Vector2(r, y)), 9), 0xf0e8d8, w + 0.18, 3.145, z);
    k.cyl(0xb81e24, w + 0.18, 3.4, z, 0.031, 0.031, 0.02, 9);
  }

  // on the bar: the taps, glasses, a basket of chicken, napkins, the till
  const tapZ = -94.42;
  k.shiny(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10), 0xc89438, 115.82, h + 0.2, tapZ - 0.3);
  k.shiny(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10), 0xc89438, 115.82, h + 0.2, tapZ + 0.3);
  k.shiny(new THREE.CylinderGeometry(0.035, 0.035, 0.84, 12), 0xc89438, 115.82, h + 0.38, tapZ, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const z = tapZ - 0.33 + i * 0.132;
    k.cyl(0xc8ccd4, 115.75, h + 0.33, z, 0.01, 0.01, 0.1, 6);
    k.box([0xb02020, 0xe0b030, 0x1c5a3a, 0xd8d0c0, 0x1c3a7a, 0x201814][i], 115.86, h + 0.49, z, 0.035, 0.17, 0.045);
  }
  const pint = (x: number, z: number, beer = 0xd8922a): void => {
    k.cyl(beer, x, h + 0.09, z, 0.036, 0.028, 0.11, 10);
    k.cyl(0xf6efdc, x, h + 0.155, z, 0.037, 0.036, 0.022, 10);
  };
  pint(116.02, -95.72);
  pint(116.05, -93.9);
  pint(115.98, -93.5, 0x3a1a0c);
  k.cyl(0xb03a20, 115.98, h + 0.07, -95.42, 0.12, 0.09, 0.08, 14);
  for (let i = 0; i < 6; i++) k.add(new THREE.SphereGeometry(0.045, 8, 6).scale(1.25, 0.85, 1), [0xb8641c, 0xc87424, 0x9a5014][i % 3], 115.98 + Math.cos(i * 1.05) * 0.055, h + 0.125 + (i % 2) * 0.02, -95.42 + Math.sin(i * 1.05) * 0.055);
  for (const z of [-94.95, -92.95]) {
    k.box(0x17171a, 115.95, h + 0.08, z, 0.12, 0.1, 0.15);
    k.box(0xf0ece0, 115.95, h + 0.135, z, 0.1, 0.03, 0.12);
  }
  k.box(0x1c1c20, 115.66, h + 0.12, -92.72, 0.2, 0.2, 0.3);
  k.lamp(0x3a7ab0, 115.555, h + 0.18, -92.72, 0.01, 0.13, 0.24);

  // the shades over it, the BEER arrow and the kitchen's board
  for (const z of [-95.7, -94.4, -93.1]) {
    k.cyl(0x101012, 115.9, 3.65, z, 0.008, 0.008, 2.8, 5);
    k.add(new THREE.CylinderGeometry(0.045, 0.2, 0.17, 18, 1, true), 0x1c1e22, 115.9, 2.28, z);
    k.glow.add(new THREE.CircleGeometry(0.185, 18), k.glowing, 0xffd08a, 115.9, 2.2, z, 0, Math.PI / 2);
    k.disc(0x5a3410, 115.9, 2.19, z, 0.42, 0, Math.PI / 2);
  }
  k.box(0x0c0808, 115.95, 3.42, -96.02, 1.5, 0.64, 0.08);
  k.screen(art, onArt(new THREE.PlaneGeometry(1.42, 0.6), 'beer'), 115.95, 3.42, -95.975);
  k.disc(0x5a1c08, 115.95, 3.42, -95.95, 0.95);
  k.box(0x3a2416, 117.05, 1.85, IN.z0 + 0.06, 0.62, 0.92, 0.05);
  k.picture(art, onArt(sheet(0.56, 0.85, undefined, 0.2), 'menu'), 117.05, 1.85, IN.z0 + 0.09);

  for (const [i, z] of STOOLS.entries()) {
    k.shiny(new THREE.CylinderGeometry(0.19, 0.175, 0.07, 18), 0x3a1a14, STOOL_X, 0.745, z);
    k.shiny(new THREE.TorusGeometry(0.182, 0.012, 6, 20).rotateX(Math.PI / 2), 0xb0863a, STOOL_X, 0.715, z);
    k.cyl(0x26262a, STOOL_X, 0.39, z, 0.028, 0.028, 0.66, 8);
    k.add(new THREE.TorusGeometry(0.13, 0.01, 5, 16).rotateX(Math.PI / 2), 0x8a8e96, STOOL_X, 0.28, z);
    k.cyl(0x26262a, STOOL_X, FLOOR + 0.02, z, 0.05, 0.19, 0.035, 16);
    if (!(ON_STOOLS as readonly number[]).includes(i)) kitSeat(k.lit, 'stool', STOOL_X, z, 0.78, [115.8, z]);
  }
  k.feet.push({ x0: back, x1: front, z0, z1 }, { x0: w, x1: w + 0.5, z0, z1 });
}

/** The rail between the hall and the lanes: two rows of house balls under a wooden top. */
function rack(k: BowlKit): void {
  const { x0, x1, z0, z1 } = RACK;
  const [cx, cz, len] = [(x0 + x1) / 2, (z0 + z1) / 2, z1 - z0];
  k.feet.push(RACK);
  k.box(0x151518, x1 - 0.02, 0.5, cz, 0.04, 1.0, len);
  for (const y of [0.06, 0.4, 0.72]) k.box(0x1e1e22, cx, y, cz, x1 - x0, 0.035, len);
  k.varnished(bowlArt().boards, tiledBox(x1 - x0 + 0.1, 0.06, len + 0.04, [1.1, 2.6]), cx, 1.02, cz, 0, 0x6a3a1e);
  for (let i = 0; i <= 3; i++) k.box(0x1e1e22, cx, 0.5, z0 + 0.02 + (i * (len - 0.04)) / 3, x1 - x0, 0.98, 0.04);
  // they stand by weight, each weight its colour
  for (const [row, y] of [0.19, 0.53].entries()) for (let i = 0; i < 12; i++) {
    const z = z0 + 0.15 + i * ((len - 0.3) / 11);
    houseBall(k, BALLS[(Math.floor(i / 2) + row * 3) % 8], cx - 0.03, y, z);
  }
}

/** Buttoned leather: rows of diamonds that swell between the buttons. */
function buttoned(w: number, h: number, across: number, up: number, deep: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, across * 4, up * 4);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) / w + 0.5) * across;
    const v = (p.getY(i) / h + 0.5) * up;
    p.setZ(i, deep * Math.sqrt(Math.abs(Math.sin((u + v) * Math.PI * 0.5) * Math.sin((u - v) * Math.PI * 0.5))) * 1.2);
  }
  g.computeVertexNormals();
  return g;
}

/** A black Chesterfield, `len` long, its back to local -z: rolled arms and back, all the same height, buttons, a row of brass nails. */
function chesterfield(k: BowlKit, x: number, z: number, ry: number, len: number, cushions: number): void {
  const hide = 0x5e5252;
  k.at(x, 0, z, ry, () => {
    k.shiny(new THREE.BoxGeometry(len - 0.1, 0.24, 0.78), hide, 0, 0.23, 0);
    const seat = (len - 0.5) / cushions;
    for (let i = 0; i < cushions; i++) {
      const cx = -(len - 0.5) / 2 + (i + 0.5) * seat;
      k.shiny(new THREE.BoxGeometry(seat - 0.02, 0.1, 0.58), 0x6a5c5a, cx, 0.4, 0.09);
      k.shiny(new THREE.CylinderGeometry(0.05, 0.05, seat - 0.02, 10), 0x6a5c5a, cx, 0.4, 0.38, 0, 0, Math.PI / 2);
    }
    k.shiny(new THREE.BoxGeometry(len - 0.2, 0.42, 0.14), hide, 0, 0.5, -0.33);
    k.shiny(buttoned(len - 0.46, 0.3, Math.round(len * 4), 2, 0.05), hide, 0, 0.6, -0.265, 0, -0.12);
    k.shiny(new THREE.CylinderGeometry(0.095, 0.095, len - 0.16, 14), hide, 0, 0.75, -0.34, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      k.shiny(new THREE.BoxGeometry(0.17, 0.42, 0.74), hide, s * (len / 2 - 0.15), 0.47, 0);
      k.shiny(new THREE.CylinderGeometry(0.105, 0.105, 0.8, 16), hide, s * (len / 2 - 0.13), 0.71, 0, 0, Math.PI / 2);
      k.shiny(new THREE.CircleGeometry(0.085, 16), 0x4c4040, s * (len / 2 - 0.13), 0.71, 0.404);
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.02 + i * 0.12);
        k.shiny(new THREE.SphereGeometry(0.008, 5, 4), 0xd8b060, s * (len / 2 - 0.13) + Math.cos(a) * 0.094, 0.71 + Math.sin(a) * 0.094, 0.405);
      }
      for (let i = 0; i < 9; i++) k.shiny(new THREE.SphereGeometry(0.008, 5, 4), 0xd8b060, s * (len / 2 - 0.225), 0.15 + i * 0.06, 0.372);
      for (const d of [-1, 1]) k.cyl(0x5a3018, s * (len / 2 - 0.16), 0.06, d * 0.3, 0.035, 0.022, 0.12, 10);
    }
  });
}

/** By the lanes: the sofa and its chair, the chest with the lane numbers, shoes in their holes. */
function lounge(k: BowlKit): void {
  const { sheet: art } = bowlArt();
  chesterfield(k, SOFA.x, SOFA.z, 0, SOFA.len, 2);
  chesterfield(k, CHAIR.x, CHAIR.z, -Math.PI / 2, 0.98, 1);
  k.feet.push({ x0: SOFA.x - SOFA.len / 2, x1: SOFA.x + SOFA.len / 2, z0: SOFA.z - 0.42, z1: SOFA.z + 0.42 }, { x0: CHAIR.x - 0.42, x1: CHAIR.x + 0.42, z0: CHAIR.z - 0.49, z1: CHAIR.z + 0.49 });
  const c = CHEST;
  k.feet.push({ x0: c.x - c.w / 2, x1: c.x + c.w / 2, z0: c.z - c.d / 2, z1: c.z + c.d / 2 });
  k.at(c.x, 0, c.z, 0, () => {
    k.box(0x16302a, 0, 0.23, 0, c.w, c.h - 0.1, c.d);
    k.varnished(bowlArt().boards, tiledBox(c.w + 0.06, 0.05, c.d + 0.06, [1.2, 0.5]), 0, c.h - 0.02, 0, 0, 0x6e3a20);
    for (const [name, x] of [['two', -0.26], ['three', 0.26]] as const) {
      k.screen(art, onArt(new THREE.PlaneGeometry(0.27, 0.27), name), x, 0.23, -c.d / 2 - 0.004, Math.PI, 0x9a9a9a);
      k.screen(art, onArt(new THREE.PlaneGeometry(0.27, 0.27), name), -x, 0.23, c.d / 2 + 0.004, 0, 0x9a9a9a);
    }
    for (const x of [-0.46, 0.46]) for (const z of [-0.17, 0.17]) k.cyl(0x8a8e96, x, 0.045, z, 0.028, 0.028, 0.025, 10, 0, 0, Math.PI / 2);
    // what is on it: two beers, a shake, a paper boat of fries
    const y = c.h + 0.005;
    for (const [x, z, col] of [[-0.36, 0.08, 0xd8922a], [0.18, -0.1, 0xd8922a]] as const) {
      k.cyl(col, x, y + 0.06, z, 0.036, 0.028, 0.11, 10);
      k.cyl(0xf6efdc, x, y + 0.125, z, 0.037, 0.036, 0.022, 10);
    }
    k.cyl(0xe8cfae, 0.38, y + 0.08, 0.06, 0.045, 0.03, 0.15, 12);
    k.add(new THREE.SphereGeometry(0.045, 10, 6), 0xfdf6ea, 0.38, y + 0.16, 0.06);
    k.cyl(0xd82a2a, 0.395, y + 0.22, 0.06, 0.006, 0.006, 0.14, 5, 0, 0, -0.2);
    k.box(0xe8e2d4, -0.08, y + 0.025, 0.06, 0.2, 0.045, 0.13);
    for (let i = 0; i < 9; i++) k.box(0xe0a838, -0.15 + (i % 5) * 0.034, y + 0.06, 0.02 + (i % 3) * 0.035, 0.014, 0.014, 0.1, i * 0.8, 0.35);
  });

  // the shoe holes on the east wall
  const [cols, rows, s] = [5, 4, 0.225];
  k.at(IN.x1 - 0.13, 1.32, -94.28, -Math.PI / 2, () => {
    k.box(0x2a1a10, 0, 0.45, -0.11, cols * s + 0.05, rows * s + 0.05, 0.02);
    for (let i = 0; i <= cols; i++) k.box(0x5a3820, (i - cols / 2) * s, 0.45, 0, 0.02, rows * s, 0.23);
    for (let j = 0; j <= rows; j++) k.box(0x5a3820, 0, j * s, 0, cols * s + 0.02, 0.02, 0.23);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      if ((i * 3 + j * 5) % 7 === 0) continue;
      const [a, b] = (i + j) % 2 ? [0xb82420, 0x20407a] : [0xd8c8a0, 0x9a2420];
      for (const d of [-1, 1]) {
        const x = (i - (cols - 1) / 2) * s + d * 0.05;
        k.box(d < 0 ? a : b, x, j * s + 0.05, 0.015, 0.068, 0.055, 0.19);
        k.box(0xf0ece2, x, j * s + 0.018, 0.015, 0.074, 0.014, 0.196);
        k.box(d < 0 ? b : a, x, j * s + 0.09, -0.045, 0.06, 0.04, 0.07);
      }
    }
  });
}

/** The mirror ball over the floor, and the flecks it throws, which go round with it. */
function mirrorBall(into: THREE.Group): (t: number) => void {
  const [x, y, z] = [117.65, 4.0, -93.15];
  const ball = new THREE.SphereGeometry(0.26, 20, 13).toNonIndexed(); // every tile flat
  ball.computeVertexNormals();
  const n = ball.attributes.normal as THREE.BufferAttribute;
  const c = new Float32Array(n.count * 3);
  const R = prng(77);
  for (let i = 0; i < n.count; i += 6) {
    const s = R() < 0.16 ? 1.25 : 0.12 + R() * 0.45;
    const warm = R();
    for (let j = 0; j < 6; j++) c.set([s * (0.8 + warm * 0.2), s * 0.88, s * (1.05 - warm * 0.25)], (i + j) * 3);
  }
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const k = new BowlKit();
  for (let i = 0; i < 46; i++) {
    const [a, r] = [R() * Math.PI * 2, 0.25 + Math.sqrt(R()) * 1.0];
    k.disc([0x5a5648, 0x2c3c66, 0x5c2c46][i % 3], Math.cos(a) * r, FLOOR + 0.012 - y, Math.sin(a) * r, 0.05 + R() * 0.03, 0, -Math.PI / 2);
  }
  const spin = new THREE.Group();
  const drawn = new THREE.Mesh(ball, glowMat());
  spin.add(drawn);
  k.flush(spin, { lamps: [], sky: 0, ground: 0, eye: [0, 0, 0] });
  spin.position.set(x, y, z);
  spin.traverse((o) => {
    o.userData.dynamic = true;
    o.matrixAutoUpdate = true;
  });
  into.add(spin);
  return (t) => {
    spin.rotation.y = t * 0.35;
  };
}

/** Everybody in the hall, in one draw: the bartender, guests on stools and on the sofa, two who bowl, some who listen, and the band. */
function people(into: THREE.Group): void {
  type Who = OnStage & { pose: number; top: number; vest?: number };
  const guest = (x: number, z: number, rot: number, pose: number, top: number, y = FLOOR): Who => ({ x, y, z, rot, pose, top });
  const sitting: Who[] = [
    ...ON_STOOLS.map((i, n) => guest(STOOL_X, STOOLS[i], -Math.PI / 2, POSE.sit, [0x2a5a8a, 0x8a2a3a][n], 0.78 - SITS)),
    guest(SOFA.x + 0.62, SOFA.z + 0.02, 0.1, POSE.sit, 0x3a6a4a, SOFA.h - SITS),
  ];
  const all: Who[] = [
    ...sitting,
    { x: 115.12, y: FLOOR, z: -94.75, rot: Math.PI / 2, pose: POSE.free, top: 0x17171a, vest: 0x5a1c18 },
    guest(LANES[0] + 0.16, FOUL - 0.32, 0.05, POSE.free, 0xc8a02a),
    guest(LANES[2] - 0.14, FOUL - 0.3, -0.05, POSE.pockets, 0x9a2a6a),
    guest(117.35, -92.75, 0.1, POSE.cheer, 0x1c1c22),
    guest(117.95, -92.62, 0.25, POSE.sip, 0xd8d0c0),
    { ...BAND.singer, pose: POSE.sip, top: 0x7a1c2a },
    { ...BAND.guitar, pose: POSE.hold, top: 0x1a1a1e },
    { ...BAND.bass, pose: POSE.hold, top: 0x3a3a44 },
    { ...BAND.drums, pose: POSE.sit, top: 0x222a22 },
  ];
  occupyStools(sitting);
  const batch = new CrowdBatch(1, all.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  all.forEach((p, i) => {
    batch.mesh.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(up, p.rot), one));
    const R = prng(900 + i * 71);
    batch.setLook(i, crowdLook(R, { top: p.top, vest: p.vest }));
    batch.setAnim(i, 0, 0, p.pose, R());
  });
  batch.touch(all.length);
  batch.mesh.computeBoundingSphere();
  batch.mesh.receiveShadow = false;
  into.add(batch.mesh);
  closePeople.add(batch, 1);
}

export function brooklynBowlInterior(b: WorldBuilder): void {
  const { x0, x1, z0, z1 } = IN;
  // what stops him: the bar and its shelves (he can go behind it), the ball rail, the stage and what is on it, the pin decks, the furniture
  b.collider(BAR.back, BAR.front + 0.2, BAR.z0, BAR.z1, 0, BAR.h + 0.03, true);
  b.collider(x0, x0 + 0.5, BAR.z0, BAR.z1, 0, 0.94, true);
  b.collider(x0, x0 + 0.34, BAR.z0, BAR.z1, 0.94, 3.15, true);
  b.collider(RACK.x0, RACK.x1, RACK.z0, RACK.z1, 0, 1.05, true);
  b.collider(STAGE.x0, STAGE.x1, STAGE.z0, z1, 0, STAGE.y, true);
  b.collider(116.45 - 1.1, 116.45 + 1.1, -90.03, z1, STAGE.y, STAGE.y + 0.24, true);
  b.collider(116.45 - 0.62, 116.45 + 0.62, -89.85, -88.8, STAGE.y, STAGE.y + 1.1, true);
  for (const s of [-1, 1]) b.collider(116.45 + s * 1.62 - 0.33, 116.45 + s * 1.62 + 0.33, -89.27, z1, STAGE.y, STAGE.y + 0.95, true);
  b.collider(LANE_WEST, x1, DECK, z1, 0, CEIL, true);
  for (const x of RETURNS) b.collider(x - 0.2, x + 0.2, RETURN_Z - 0.4, RETURN_Z + 0.42, 0, 0.62, true);
  b.collider(SOFA.x - SOFA.len / 2, SOFA.x + SOFA.len / 2, z0, SOFA.z + 0.4, 0, SOFA.h, true);
  b.collider(SOFA.x - SOFA.len / 2, SOFA.x + SOFA.len / 2, z0, SOFA.z - 0.26, SOFA.h, 0.84, true);
  b.collider(CHAIR.x - 0.42, x1, CHAIR.z - 0.49, CHAIR.z + 0.49, 0, SOFA.h, true);
  b.collider(CHEST.x - CHEST.w / 2, CHEST.x + CHEST.w / 2, CHEST.z - CHEST.d / 2, CHEST.z + CHEST.d / 2, 0, CHEST.h + 0.01, true);

  // the middle lane is his; the bar pours; the free half of the sofa and the chair are to sit on (the stools too: kitSeat)
  b.shopSpots.push({ kind: 'bowling', position: new THREE.Vector3(120.0, 0, -94.6), radius: 2.2, label: 'Brooklyn Bowl', hint: 'bowl a frame ($8, strike pays $40)' });
  b.shopSpots.push({ kind: 'bar', position: new THREE.Vector3(STOOL_X + 0.1, 0, STOOLS[0]), end: new THREE.Vector3(STOOL_X + 0.1, 0, STOOLS[4]), radius: 1.3, label: 'Brooklyn Bowl Bar', hint: 'fried chicken, a bourbon shake, cold beer' });
  looksUsable('bar', STOOL_X, STOOLS[2]);
  sofaSeats(b, SOFA.x, SOFA.z + 0.05, 0, SOFA.len, SOFA.h, [0.62]);
  sofaSeats(b, CHAIR.x - 0.05, CHAIR.z, -Math.PI / 2, 0.98, SOFA.h);

  lazyInterior(b, 'interior:brooklyn-bowl', { minX: x0, maxX: x1, minZ: z0, maxZ: z1, height: CEIL, doors: [{ x: DOOR.x, z: ZF, nx: 0, nz: -1, half: DOOR.half }] }, (group) => {
    const k = new BowlKit();
    room(k);
    for (const [x, y, z] of CAGES) cage(k, x, y, z);
    bar(k);
    rack(k);
    lounge(k);
    lanes(k);
    stage(k);
    k.flush(group, { lamps: LAMPS, sky: 0x857a72, ground: 0x4c433c, eye: [118.6, 1.5, -95.9] });
    people(group);
    return [mirrorBall(group), framesInPlay(group)];
  });
}
