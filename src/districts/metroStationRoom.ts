import * as THREE from 'three';
import { buildHuman, idleRig, poseRig, sitRig } from '../npcs';
import type { Outfit, Rig } from '../npcs';
import { jail } from '../realMap/arrest.ts';
import { BARS, CELLS, CELL_DOOR, HALL, LOUS, PARTITION, STATION_DOOR as DOOR } from '../realMap/metroStationFacts.ts';
import type { WorldBuilder } from '../world/builder';
import { viewer } from '../world/builder';
import { Kit, gateOpen, glassMat, glowMat, usableDoor, vcMat, type GateBox, type PeopleLists } from '../world/interiorKit';
import '../world/metroStationCatalogs';
import { Fitout } from '../world/newFloorKit';
import { canvasTex, lazyInterior, mapGlow } from '../world/themedKit';
import { looksUsable } from '../world/usable';
import { flat, seatRow, terrazzo } from './airportPieces';
import { stationArt } from './metroStationArt';

/*
 * Behind the doors of the Metro station south of Mandalay Bay: the lobby with its two windows, the most wanted on the wall, the vending machine and the
 * coffee; through the gap in the wall booking, with the height chart, the desks and what they took off people; and along the back three cells. The one in
 * the middle is Lou's when he has been caught (realMap/arrest.ts): its door is shut only while he is held. Metres from the room's middle: x east (the car
 * park), z south.
 */
const { x0, x1, z0, z1, h } = HALL;
const LID = 3.15;
const [WALL, LOW, NAVY, STEEL, OAK] = [0xdfe2e0, 0x8fa0ad, 0x16264a, 0xaeb4ba, 0x8a6a48];
/** The counter with the windows in the lobby: its front, and its two ends. */
const DESK = { x: 3.6, z0: -3.2, z1: 2.6 } as const;
/** The booking counter. */
const BOOK = { x0: -5.1, x1: -1.3, z: -5 } as const;
/** What the officer who walks about goes round. */
const BEAT: ReadonlyArray<readonly [number, number]> = [[-5.5, -3.1], [-5.5, 3.8], [-0.5, 3.8], [-0.5, -2.9]];

let _lid: THREE.MeshBasicMaterial | null = null;
/** Ceiling tiles in their thin grid. They have their own light, as every room's do. */
const lidMat = (): THREE.MeshBasicMaterial =>
  (_lid ??= mapGlow(
    canvasTex(128, 128, (g, w, hh) => {
      g.fillStyle = '#e4e4df';
      g.fillRect(0, 0, w, hh);
      g.fillStyle = '#cfcfc9';
      for (let i = 0; i < 90; i++) g.fillRect((i * 37.7) % w, (i * 61.3) % hh, 1.5, 1.5);
      g.fillStyle = '#b4b4ae';
      g.fillRect(0, 0, w, 3);
      g.fillRect(0, 0, 3, hh);
    }, true),
  ));

export function buildMetroStation(b: WorldBuilder): void {
  const f = new Fitout(b, 'Metro station', [1024, 768]);
  const art = stationArt(f);
  const T = 0.2;

  // ================================================================ the shell
  b.collider(x0 - T, x0, z0 - T, z1 + T, 0, h, true);
  b.collider(x0 - T, x1 + T, z0 - T, z0, 0, h, true);
  b.collider(x0 - T, x1 + T, z1, z1 + T, 0, h, true);
  b.collider(x1, x1 + T, z0, DOOR.z - DOOR.half, 0, h, true);
  b.collider(x1, x1 + T, DOOR.z + DOOR.half, z1, 0, h, true);
  b.collider(x1, x1 + T, DOOR.z - DOOR.half, DOOR.z + DOOR.half, DOOR.h, h, true);
  b.collider(x0 - T, x1 + T, z0 - T, z1 + T, LID, h);
  const P = PARTITION;
  b.collider(P.x0, P.x1, z0, P.gap.z0, 0, h, true);
  b.collider(P.x0, P.x1, P.gap.z1, z1, 0, h, true);
  b.collider(P.x0, P.x1, P.gap.z0, P.gap.z1, P.h, h, true);

  f.draw((k) => {
    const matte = vcMat(0.85);
    /** A wall: pale paint, a grey-blue lower part, a navy line between, a dark foot. Its face lies at the box's edge. */
    const wall = (ax: number, bx: number, az: number, bz: number, y0 = 0, y1 = LID + 0.02): void => {
      const [mx, mz, w, d] = [(ax + bx) / 2, (az + bz) / 2, bx - ax, bz - az];
      if (y0 < 1.1) {
        k.box(matte, LOW, mx, 0.55, mz, w, 1.1, d);
        k.box(matte, NAVY, mx, 1.14, mz, w + 0.012, 0.08, d + 0.012);
        k.box(matte, 0x30353b, mx, 0.06, mz, w + 0.02, 0.12, d + 0.02);
      }
      const from = Math.max(y0, 1.18);
      k.box(matte, WALL, mx, (from + y1) / 2, mz, w, y1 - from, d);
    };
    wall(x0 - T, x0, z0 - T, z1 + T);
    wall(x0, x1, z0 - T, z0);
    wall(x0, x1, z1, z1 + T);
    wall(x1, x1 + T, z0 - T, DOOR.z - DOOR.half);
    wall(x1, x1 + T, DOOR.z + DOOR.half, z1 + T);
    wall(x1, x1 + T, DOOR.z - DOOR.half, DOOR.z + DOOR.half, DOOR.h);
    wall(P.x0, P.x1, z0, P.gap.z0);
    wall(P.x0, P.x1, P.gap.z1, z1);
    wall(P.x0, P.x1, P.gap.z0, P.gap.z1, P.h);
    for (const z of [P.gap.z0, P.gap.z1]) k.box(vcMat(0.4, 0.5), 0x5c646c, (P.x0 + P.x1) / 2, P.h / 2, z, 0.28, P.h, 0.1);
    k.box(vcMat(0.4, 0.5), 0x5c646c, (P.x0 + P.x1) / 2, P.h, (P.gap.z0 + P.gap.z1) / 2, 0.28, 0.1, P.gap.z1 - P.gap.z0 + 0.1);

    const rect = (ax: number, bx: number, az: number, bz: number): Array<[number, number]> => [[ax, bz], [bx, bz], [bx, az], [ax, az]];
    flat(k, terrazzo(), rect(P.x0 + 0.1, x1 + 0.02, z0, z1), 0.034, 1.6, 0xd9d6cc);
    flat(k, terrazzo(), rect(x0, P.x0 + 0.1, z0, z1), 0.034, 1.6, 0xa9adb0);
    // the way in, darker: from the doors to the gap
    flat(k, terrazzo(), rect(P.x1, x1 + 0.02, P.gap.z0, P.gap.z1 + 0.3), 0.038, 1.6, 0x74808c);
    // a yellow line before the cells
    k.box(vcMat(0.7), 0xe8b92e, BARS + 0.85, 0.037, (z0 + CELLS[2].z1) / 2, 0.08, 0.008, CELLS[2].z1 - z0);

    const lid = new THREE.PlaneGeometry(x1 - x0 + T * 2, z1 - z0 + T * 2).rotateX(Math.PI / 2);
    const [p, uv] = [lid.getAttribute('position'), lid.getAttribute('uv')];
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.62, p.getZ(i) / 0.62);
    k.add(lid, lidMat(), 0xb9bbb8, 0, LID, 0);
    for (const x of [-8.6, -3.7, -0.6, 5.6, 8.7]) for (const z of [-5.4, -1.2, 3]) k.box(glowMat(), 0xf6f8ff, x, LID - 0.012, z, 0.6, 0.02, 1.22);
  });

  // ================================================================ the lobby
  // ---- the counter: two windows of thick glass, an officer behind each
  b.collider(P.x1, DESK.x + 0.4, DESK.z0, DESK.z1, 0, h, true);
  f.draw((k, _p, sheet) => {
    const mid = (DESK.z0 + DESK.z1) / 2;
    const run = DESK.z1 - DESK.z0;
    k.box(vcMat(0.6), OAK, DESK.x, 0.52, mid, 0.7, 1.04, run);
    for (let i = 0; i < 5; i++) k.box(vcMat(0.6), 0x745638, DESK.x + 0.352, 0.56, DESK.z0 + ((i + 0.5) * run) / 5, 0.012, 0.76, run / 5 - 0.14);
    k.box(vcMat(0.25, 0.1), 0x3c4248, DESK.x, 1.07, mid, 0.84, 0.06, run);
    k.box(glassMat(), 0xffffff, DESK.x + 0.1, 1.75, mid, 0.03, 1.3, run - 0.1);
    for (const z of [DESK.z0 + 0.04, mid, DESK.z1 - 0.04]) k.box(vcMat(0.3, 0.7), STEEL, DESK.x + 0.1, 1.75, z, 0.08, 1.3, 0.08);
    k.box(vcMat(0.7), NAVY, DESK.x, 2.78, mid, 0.5, 0.76, run);
    for (const z of [DESK.z0 - 0.06, DESK.z1 + 0.06]) {
      k.box(vcMat(0.85), WALL, (P.x1 + DESK.x + 0.4) / 2, LID / 2, z, DESK.x + 0.4 - P.x1, LID, 0.12);
      k.box(vcMat(0.85), NAVY, (P.x1 + DESK.x + 0.4) / 2, 1.14, z, DESK.x + 0.41 - P.x1, 0.08, 0.13);
    }
    for (const [i, z] of [-1.7, 1.1].entries()) {
      sheet.quad(k, i ? art.payments : art.records, DESK.x + 0.26, 2.74, z, 1.5, 0.36, Math.PI / 2);
      // the slot under the glass, a speaking grille, a screen turned to whoever works there
      k.box(vcMat(0.3, 0.8), 0xd0d4d8, DESK.x + 0.12, 1.108, z, 0.4, 0.02, 0.5);
      k.cyl(vcMat(0.3, 0.8), 0xc0c4c8, DESK.x + 0.12, 1.3, z - 0.45, 0.075, 0.075, 0.05, 16, 0, 0, Math.PI / 2);
      k.box(vcMat(0.5), 0x17181b, DESK.x - 0.16, 1.32, z + 0.75, 0.05, 0.34, 0.52);
      k.box(glowMat(), 0x8fb4dc, DESK.x - 0.19, 1.33, z + 0.75, 0.012, 0.28, 0.46);
    }
    // the star on the wall behind them
    sheet.quad(k, art.badge, P.x1 + 0.012, 2.1, mid, 1.15, 1.15, Math.PI / 2);
    for (const [z, c] of [[-2.6, 0x7a4a2a], [2, 0x6a7480]] as const) {
      k.box(vcMat(0.6, 0.2), c, P.x1 + 0.22, 0.7, z, 0.42, 1.4, 0.9);
      for (let i = 0; i < 4; i++) k.box(vcMat(0.3, 0.7), 0xc8ccd0, P.x1 + 0.44, 0.24 + i * 0.33, z, 0.02, 0.03, 0.2);
    }
  });
  let asked = 0;
  b.shopSpots.push(
    {
      kind: 'talk', position: new THREE.Vector3(DESK.x + 1.25, 0, -1.7), radius: 1.35, label: 'Front desk officer', hint: 'about his record',
      say: () => {
        const { busts, stars } = jail.record;
        const now = stars > 0 ? ` And ${stars} star${stars > 1 ? 's' : ''} on him right now. The window next to this one takes cash.` : ' Nothing open on him today.';
        const past = busts === 0
          ? '“Lou. Cat. Clean record.” They look at him for a while. “So far.”'
          : busts === 1 ? '“Lou. Cat. Written up once.”' : `“Lou. Cat. Written up ${busts} times. We kept the bowl.”`;
        return asked++ % 3 === 2 ? '“You can go through and look around. Do not touch the evidence. I said that to the last cat too.”' : past + now;
      },
    },
    { kind: 'store', catalog: 'metro-desk', position: new THREE.Vector3(DESK.x + 1.25, 0, 1.1), radius: 1.35, label: 'Payments window', hint: 'pay a fine, lose the stars' },
  );
  looksUsable('desk', DESK.x + 1.2, -1.7);
  looksUsable('desk', DESK.x + 1.2, 1.1);

  // ---- places to wait
  seatRow(b, f, 7.2, z0 + 0.75, 7, 0, 0, [5], 0x24365c);
  // (off the wall: the camera behind him keeps inside the building's own)
  seatRow(b, f, x1 - 0.9, -3.6, 5, -Math.PI / 2, 0, [1], 0x24365c);

  // ---- the vending machine and the coffee
  f.solid(x1 - 0.86, x1, 0.6, 1.66, 1.95, (k, _p, sheet) => {
    k.box(vcMat(0.45, 0.2), 0x1f3a6e, x1 - 0.42, 0.97, 1.13, 0.84, 1.94, 1.06);
    sheet.quad(k, art.vending, x1 - 0.846, 1.2, 1.0, 0.74, 1.24, -Math.PI / 2);
    k.box(vcMat(0.3, 0.5), 0x17181b, x1 - 0.85, 0.36, 1.0, 0.02, 0.22, 0.66);
    k.box(vcMat(0.4), 0x2a2d33, x1 - 0.85, 1.25, 1.53, 0.02, 0.5, 0.16);
    k.box(glowMat(), 0x6cf0a0, x1 - 0.863, 1.42, 1.53, 0.012, 0.06, 0.12);
  });
  b.shopSpots.push({ kind: 'store', catalog: 'metro-vending', position: new THREE.Vector3(x1 - 1.7, 0, 1.1), radius: 1.2, label: 'Vending machine', hint: 'soda, chips, tuna' });
  f.solid(P.x1, P.x1 + 0.7, -6.3, -4.3, 0.95, (k, _p, sheet) => {
    const x = P.x1 + 0.34;
    k.box(vcMat(0.6), OAK, x, 0.45, -5.3, 0.66, 0.9, 1.98);
    k.box(vcMat(0.3, 0.1), 0xe6e2d8, x, 0.92, -5.3, 0.72, 0.04, 2.02);
    k.box(vcMat(0.4), 0x202226, x - 0.05, 1.16, -5.75, 0.34, 0.44, 0.3);
    k.cyl(vcMat(0.12, 0.1), 0x3a2010, x + 0.02, 1.06, -5.75, 0.08, 0.09, 0.15, 12);
    k.box(glowMat(), 0xff5a3a, x + 0.125, 1.32, -5.68, 0.01, 0.03, 0.03);
    for (let i = 0; i < 4; i++) k.cyl(vcMat(0.6), 0xf4f1e8, x + (i % 2) * 0.13 - 0.02, 1.0 + (i > 1 ? 0.03 : 0), -5.25 + (i > 1 ? 0.14 : 0), 0.04, 0.03, 0.11 + (i > 1 ? 0.05 : 0), 9);
    // the box of donuts with one in it, the honor box
    k.box(vcMat(0.7), 0xe88aa8, x + 0.02, 0.965, -4.85, 0.36, 0.05, 0.42);
    k.add(new THREE.TorusGeometry(0.06, 0.03, 7, 14).rotateX(Math.PI / 2), vcMat(0.4), 0xb06a34, x + 0.06, 1.02, -4.92);
    k.box(vcMat(0.4), 0xc23a32, x + 0.1, 1.02, -4.45, 0.16, 0.16, 0.16);
    sheet.quad(k, art.coffee, P.x1 + 0.012, 1.8, -5.3, 1.2, 0.48, Math.PI / 2);
  });
  b.shopSpots.push({ kind: 'store', catalog: 'metro-coffee', position: new THREE.Vector3(P.x1 + 1.5, 0, -5.3), radius: 1.2, label: 'Lobby coffee', hint: 'a dollar in the box' });

  // ---- the south wall: the most wanted, and what else is pinned up
  f.draw((k, _p, sheet) => {
    const z = z1 - 0.03;
    k.box(vcMat(0.5), OAK, 5, 1.72, z, 3.3, 1.86, 0.05);
    sheet.quad(k, art.wanted, 5, 1.72, z - 0.03, 3.16, 1.733, Math.PI);
    k.box(vcMat(0.4, 0.5), 0x9aa2a8, 8.5, 1.72, z, 2.1, 1.24, 0.05);
    sheet.quad(k, art.notices, 8.5, 1.72, z - 0.03, 2, 1.133, Math.PI);
    k.cyl(vcMat(0.35, 0.7), 0xb8925a, x1 - 0.4, 0.03, z1 - 0.42, 0.16, 0.18, 0.06, 14);
    k.cyl(vcMat(0.35, 0.7), 0xb8925a, x1 - 0.4, 1.2, z1 - 0.42, 0.018, 0.018, 2.36, 7);
    k.add(new THREE.SphereGeometry(0.05, 8, 6), vcMat(0.3, 0.8), 0xd9b25a, x1 - 0.4, 2.42, z1 - 0.42);
    // a flag that hangs in its folds
    for (let i = 0; i < 6; i++) k.box(vcMat(0.9), i < 2 ? 0x22356b : i % 2 ? 0xb3242e : 0xf0ece2, x1 - 0.43 - i * 0.045, 1.75 - i * 0.03, z1 - 0.44 - (i % 2) * 0.05, 0.05, 1.1 - i * 0.05, 0.09, i * 0.35);
  });
  b.shopSpots.push({
    kind: 'talk', position: new THREE.Vector3(5, 0, z1 - 1.1), radius: 1.2, label: 'Most wanted', hint: 'one of them looks familiar',
    say: () => (jail.record.busts ? 'The picture in the middle is new. He thinks they got his good side.' : 'The picture in the middle is a cat. A handsome one. He keeps his face turned away from the desk.'),
  });

  // ================================================================ booking
  f.solid(BOOK.x0, BOOK.x1, BOOK.z - 0.4, BOOK.z + 0.4, 1.12, (k, _p, sheet) => {
    const [mx, w] = [(BOOK.x0 + BOOK.x1) / 2, BOOK.x1 - BOOK.x0];
    k.box(vcMat(0.55, 0.1), 0x4a5866, mx, 0.53, BOOK.z, w, 1.06, 0.76);
    k.box(vcMat(0.25, 0.1), 0x24282d, mx, 1.09, BOOK.z, w + 0.1, 0.06, 0.88);
    k.box(vcMat(0.6), NAVY, mx, 0.62, BOOK.z + 0.385, w, 0.1, 0.012);
    // a screen, a stack of forms, the ink pad and its paper with prints on it
    k.box(vcMat(0.5), 0x17181b, mx - 0.9, 1.4, BOOK.z - 0.1, 0.56, 0.36, 0.05, 0.2);
    k.box(vcMat(0.5), 0x17181b, mx - 0.9, 1.17, BOOK.z - 0.12, 0.1, 0.12, 0.1);
    for (let i = 0; i < 5; i++) k.box(vcMat(0.85), i % 2 ? 0xe9e5d8 : 0xf6f3ea, mx + 0.4, 1.128 + i * 0.012, BOOK.z + 0.05, 0.24, 0.011, 0.32, i * 0.07);
    k.box(vcMat(0.5), 0x17181b, mx + 1.1, 1.135, BOOK.z + 0.1, 0.2, 0.03, 0.14);
    k.box(vcMat(0.85), 0xf6f3ea, mx + 1.42, 1.125, BOOK.z + 0.1, 0.26, 0.006, 0.2);
    for (let i = 0; i < 4; i++) k.cyl(vcMat(0.6), 0x1b2f5c, mx + 1.34 + i * 0.05, 1.13, BOOK.z + 0.09, 0.016, 0.016, 0.004, 7);
    sheet.quad(k, art.booking, mx, 2.7, z0 + 0.02, 1.8, 0.43);
    // pigeonholes on the wall behind, a paper in most of them
    k.box(vcMat(0.6), 0x6a5a48, mx, 1.75, z0 + 0.14, 2.6, 1.1, 0.26);
    for (let i = 0; i < 24; i++) {
      const [u, y] = [mx - 1.14 + (i % 8) * 0.325, 1.38 + Math.floor(i / 8) * 0.36];
      k.box(vcMat(0.8), 0x2c2620, u, y, z0 + 0.274, 0.28, 0.3, 0.01);
      if (i % 5 !== 2) k.box(vcMat(0.85), [0xf4f0e4, 0xf0d890, 0xe8e4d8][i % 3], u, y - 0.1, z0 + 0.285, 0.22, 0.05, 0.02);
    }
  });
  const BOOKED = [
    '“Name? ... Lou. Occupation? ... Cat. Anything to declare?” He puts one paw on the ink pad and one on the form.',
    '“We ran his paw print. It matched every screen door in Clark County.”',
    '“Bail is thirty percent of what he carries. He seems to know that already.”',
  ];
  let booked = 0;
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3((BOOK.x0 + BOOK.x1) / 2, 0, BOOK.z + 1.2), radius: 1.5, label: 'Booking officer', hint: 'paperwork', say: () => BOOKED[booked++ % BOOKED.length] });
  looksUsable('desk', (BOOK.x0 + BOOK.x1) / 2, BOOK.z + 1.2);

  // ---- the height chart, the camera on its three legs
  f.draw((k, _p, sheet) => {
    sheet.quad(k, art.chart, P.x0 - 0.012, 1.1, -5.6, 1.44, 2.13, -Math.PI / 2);
    k.box(vcMat(0.8), 0xe8b92e, P.x0 - 0.5, 0.037, -5.6, 0.5, 0.008, 0.9);
    k.at(-0.35, 0, -5.6, 0, () => {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        k.at(Math.cos(a) * 0.16, 0.6, Math.sin(a) * 0.16, -a, () => k.cyl(vcMat(0.4, 0.6), 0x2a2d31, 0, 0, 0, 0.012, 0.014, 1.24, 6, 0, 0, 0.26));
      }
      k.box(vcMat(0.45), 0x17181b, 0, 1.3, 0, 0.13, 0.13, 0.2);
      k.cyl(vcMat(0.3, 0.3), 0x24262a, 0.11, 1.3, 0, 0.05, 0.05, 0.12, 14, 0, 0, Math.PI / 2);
      k.box(glowMat(), 0xfff6e0, 0.03, 1.44, 0, 0.05, 0.09, 0.16);
    });
  });
  b.collider(-0.55, -0.15, -5.8, -5.4, 0, 1.4, true);
  const SHOTS = ['Flash. “Turn to the right.” Flash. “He is not turning, he is washing. Fine. We will use that one.”', 'He stands against the chart. One foot, two inches. The ears do not count, they say.'];
  let shot = 0;
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(P.x0 - 0.7, 0, -5.6), radius: 0.9, label: 'Mug shot corner', hint: 'stand on the yellow mark', say: () => SHOTS[shot++ % SHOTS.length] });

  // ---- a bench by the wall, two desks
  seatRow(b, f, P.x0 - 0.5, -0.9, 5, -Math.PI / 2, 0, [], 0x3a3f46);
  for (const [i, x] of [-4.5, -1.9].entries()) f.solid(x - 0.8, x + 0.8, 5.75, 6.5, 0.8, (k) => {
    k.box(vcMat(0.55), 0x9a7a54, x, 0.74, 6.12, 1.6, 0.05, 0.78);
    for (const s of [-1, 1]) k.box(vcMat(0.5, 0.3), 0x5a626a, x + s * 0.6, 0.36, 6.12, 0.38, 0.72, 0.7);
    k.box(vcMat(0.5, 0.3), 0x5a626a, x, 0.45, 5.8, 1.5, 0.5, 0.03);
    k.box(vcMat(0.5), 0x17181b, x - 0.35, 1.0, 6.0, 0.54, 0.34, 0.04, 0.15);
    k.box(vcMat(0.5), 0x17181b, x - 0.35, 0.8, 6.0, 0.16, 0.1, 0.12);
    k.box(vcMat(0.6), 0x24262a, x - 0.3, 0.775, 6.3, 0.42, 0.02, 0.15);
    for (let q = 0; q < 6; q++) k.box(vcMat(0.85), [0xf4f0e4, 0xe0c478][q % 2], x + 0.42, 0.775 + q * 0.022, 6.1, 0.24, 0.02, 0.32, q * 0.09 + i);
    k.cyl(vcMat(0.4), i ? 0xc23a32 : 0x2a5ad8, x + 0.12, 0.81, 6.0, 0.04, 0.035, 0.1, 10);
    // the chair behind it
    k.box(vcMat(0.7), 0x24282d, x, 0.47, 6.95, 0.48, 0.08, 0.46);
    k.box(vcMat(0.7), 0x24282d, x, 0.82, 7.19, 0.46, 0.58, 0.06);
    k.cyl(vcMat(0.3, 0.8), 0x8a9096, x, 0.24, 6.95, 0.03, 0.03, 0.42, 7);
    k.cyl(vcMat(0.4, 0.5), 0x3a3e44, x, 0.045, 6.95, 0.26, 0.28, 0.05, 10);
  });

  // ---- what they took off people: shelves, boxes, one table with a pile of cigarettes on it
  f.draw((k, _p, sheet) => {
    const zz = z1 - 0.26;
    for (const y of [0.4, 1.05, 1.7]) k.box(vcMat(0.4, 0.6), 0x7c848c, -8.7, y, zz, 2.9, 0.04, 0.5);
    for (const u of [-10.12, -8.7, -7.28]) k.box(vcMat(0.4, 0.6), 0x6a727a, u, 1.05, zz, 0.05, 2.1, 0.5);
    for (let i = 0; i < 12; i++) {
      const [u, y] = [-9.85 + (i % 6) * 0.46, [0.42, 1.07][Math.floor(i / 6)]];
      if (i === 4) continue;
      k.box(vcMat(0.85), [0xb48a5a, 0xa67c4e, 0xc09868][i % 3], u, y + 0.16, zz, 0.38, 0.3, 0.38, (i % 3) * 0.05);
      k.box(vcMat(0.85), 0xf4f0e4, u, y + 0.17, zz - 0.196, 0.16, 0.1, 0.012);
    }
    // on top: a guitar case, a slot machine's arm, a single high heel's box, a plush tiger
    k.box(vcMat(0.7), 0x1c1d20, -9.4, 1.8, zz, 1.05, 0.13, 0.36);
    k.add(new THREE.SphereGeometry(0.15, 10, 7), vcMat(0.9), 0xe08a2c, -8.3, 1.86, zz);
    k.add(new THREE.SphereGeometry(0.1, 9, 6), vcMat(0.9), 0xe08a2c, -8.3, 2.04, zz - 0.04);
    k.box(vcMat(0.5), 0xd82a5a, -7.75, 1.8, zz, 0.36, 0.15, 0.24);
    sheet.quad(k, art.evidence, -8.7, 2.52, z1 - 0.02, 1.7, 0.41, Math.PI);
  });
  b.collider(-10.2, -7.2, z1 - 0.52, z1, 0, 2.1, true);
  f.solid(-9.3, -8.1, 5.62, 6.28, 0.56, (k) => {
    k.box(vcMat(0.4, 0.4), 0x8a9298, -8.7, 0.53, 5.95, 1.2, 0.05, 0.66);
    for (const [u, w] of [[-9.2, 5.7], [-8.2, 5.7], [-9.2, 6.2], [-8.2, 6.2]]) k.box(vcMat(0.4, 0.6), 0x5a626a, u, 0.26, w, 0.05, 0.5, 0.05);
    // cigarettes, loose, in a heap
    for (let i = 0; i < 46; i++) {
      const [a, r] = [i * 2.4, Math.sqrt(i) * 0.043];
      const y = 0.565 + Math.max(0, 0.11 - r * 0.35) * ((i * 7) % 5) * 0.25;
      k.at(-8.95 + Math.cos(a) * r, y, 5.95 + Math.sin(a) * r * 0.8, i * 1.7, () => {
        k.cyl(vcMat(0.8), 0xf6f3ea, 0.012, 0, 0, 0.006, 0.006, 0.062, 5, 0, 0, Math.PI / 2);
        k.cyl(vcMat(0.8), 0xd08a3e, -0.032, 0, 0, 0.0062, 0.0062, 0.026, 5, 0, 0, Math.PI / 2);
      });
    }
    k.box(vcMat(0.85), 0xf4f0e4, -8.45, 0.56, 5.8, 0.16, 0.006, 0.1, 0.3);
  });
  b.pickup(-8.5, 0.75, 5.95, 8, 'Evidence, bag 7', true);

  // ================================================================ the cells
  /** Sitting, a person's feet are drawn this far under the floor he sits over. */
  const SAT = -0.38;
  CELLS.forEach((c, i) => {
    const mid = (c.z0 + c.z1) / 2;
    // the wall to the next one, and this one's furniture: a bunk along the back, a steel toilet, a high window
    b.collider(x0, BARS + 0.06, c.z1 - 0.07, c.z1 + 0.07, 0, h, true);
    f.solid(x0, x0 + 0.85, c.z0 + 0.12, c.z0 + 2.2, 0.48, (k) => {
      k.box(vcMat(0.4, 0.5), 0x6a727a, x0 + 0.42, 0.36, c.z0 + 1.16, 0.84, 0.05, 2.04);
      for (const u of [0.2, 1.84]) k.box(vcMat(0.4, 0.5), 0x5a626a, x0 + 0.42, 0.17, c.z0 + 0.14 + u, 0.8, 0.34, 0.05);
      k.box(vcMat(0.9), 0x3f5878, x0 + 0.42, 0.43, c.z0 + 1.16, 0.78, 0.1, 1.98);
      k.box(vcMat(0.95), 0x8a8f94, x0 + 0.42, 0.49, c.z0 + 1.5, 0.8, 0.03, 1.1);
      k.box(vcMat(0.95), 0xe6e4da, x0 + 0.42, 0.52, c.z0 + 0.4, 0.5, 0.1, 0.34);
    });
    f.solid(x0, x0 + 0.62, c.z1 - 0.85, c.z1 - 0.35, 0.42, (k) => {
      const z = c.z1 - 0.6;
      k.box(vcMat(0.25, 0.8), 0xb4babf, x0 + 0.11, 0.55, z, 0.22, 1.1, 0.5);
      k.cyl(vcMat(0.25, 0.8), 0xb4babf, x0 + 0.42, 0.2, z, 0.19, 0.13, 0.4, 14);
      k.cyl(vcMat(0.2, 0.8), 0x5a6268, x0 + 0.42, 0.405, z, 0.13, 0.13, 0.012, 14);
      k.box(vcMat(0.25, 0.8), 0xc4cace, x0 + 0.24, 1.08, z, 0.26, 0.08, 0.36);
    });
    f.draw((k, _p, sheet) => {
      k.box(vcMat(0.85), 0xc9cdca, (x0 + BARS) / 2 + 0.03, LID / 2, c.z1, BARS - x0 + 0.06, LID, 0.14);
      k.box(vcMat(0.4, 0.5), 0x5c646c, x0 + 0.02, 2.45, mid, 0.06, 0.56, 1.3);
      k.box(glowMat(), 0xa8c8e4, x0 + 0.055, 2.45, mid, 0.012, 0.44, 1.18);
      for (let q = 0; q < 6; q++) k.cyl(vcMat(0.35, 0.7), 0x3a4046, x0 + 0.09, 2.45, mid - 0.5 + q * 0.2, 0.014, 0.014, 0.5, 6);
      sheet.quad(k, art.numbers[i], BARS + 0.075, 2.72, i === 1 ? c.z1 - 0.7 : mid + 1.2, 0.34, 0.34, Math.PI / 2);
      // somebody was here a while: days on the wall
      for (let q = 0; q < 11 + i * 5; q++) k.box(vcMat(0.9), 0x6a6e70, x0 + 0.004, 1.5 - Math.floor(q / 10) * 0.2, c.z0 + 2.6 + (q % 10) * 0.055, 0.004, 0.13, 0.012, 0, q % 5 === 4 ? 1.1 : 0.06);
    });
  });
  b.seat({ kind: 'chair', x: x0 + 0.64, y: 0, z: LOUS.z0 + 1.2, h: 0.52, yaw: Math.PI / 2, furniture: true, reach: 1.2 });

  // ---- the bars, with the opening of the middle cell's door in them
  const south = CELLS[2].z1;
  const fences: ReadonlyArray<readonly [number, number]> = [[z0, CELL_DOOR.z0], [CELL_DOOR.z1, south]];
  for (const [a, c] of fences) b.collider(BARS - 0.06, BARS + 0.06, a, c, 0, h, true);
  b.collider(BARS - 0.06, BARS + 0.06, CELL_DOOR.z0, CELL_DOOR.z1, CELL_DOOR.h, h, true);
  const paint = vcMat(0.4, 0.55);
  const BAR = 0x59636c;
  const bars = (k: Kit, a: number, c: number, x: number, y0: number, y1: number): void => {
    const n = Math.round((c - a) / 0.115);
    for (let i = 0; i <= n; i++) k.add(new THREE.CylinderGeometry(0.0125, 0.0125, y1 - y0, 6, 1, true), paint, BAR, x, (y0 + y1) / 2, a + ((c - a) * i) / n);
  };
  const rail = (k: Kit, a: number, c: number, x: number, y: number, t = 0.05): void => k.box(paint, BAR, x, y, (a + c) / 2, 0.04, t, c - a);
  f.draw((k, _p, sheet) => {
    for (const [a, c] of fences) {
      bars(k, a + 0.05, c - 0.05, BARS, 0.03, LID);
      for (const y of [0.06, 1.05, 2.35]) rail(k, a, c, BARS, y);
    }
    bars(k, CELL_DOOR.z0 + 0.06, CELL_DOOR.z1 - 0.06, BARS, CELL_DOOR.h, LID);
    rail(k, CELL_DOOR.z0, CELL_DOOR.z1, BARS, CELL_DOOR.h);
    for (const z of [CELL_DOOR.z0, CELL_DOOR.z1, -4.6, -6, 2.4, 3.8, south - 0.03]) k.box(paint, 0x4a535b, BARS, LID / 2, z, 0.07, LID, 0.07);
    // the doors of the two others, shut: a lock on each
    for (const z of [-4.7, 3.7]) {
      k.box(vcMat(0.3, 0.7), 0x8a9298, BARS + 0.03, 1.1, z, 0.09, 0.26, 0.16);
      k.cyl(vcMat(0.3, 0.3), 0x17181b, BARS + 0.08, 1.08, z, 0.02, 0.02, 0.012, 8, 0, 0, Math.PI / 2);
    }
    // what the middle door runs along
    k.box(vcMat(0.35, 0.7), 0x7c848c, BARS + 0.09, CELL_DOOR.h + 0.08, (CELL_DOOR.z0 + CELL_DOOR.z1 - CELL_DOOR.slide) / 2, 0.08, 0.1, CELL_DOOR.z1 - CELL_DOOR.z0 + CELL_DOOR.slide);
    sheet.quad(k, art.holding, BARS + 0.075, 2.76, LOUS.z0 + 0.95, 1.55, 0.29, Math.PI / 2);
    sheet.quad(k, art.rules, BARS + 0.085, 1.62, CELL_DOOR.z1 + 0.62, 0.72, 0.53, Math.PI / 2);
    sheet.quad(k, art.exit, P.x0 - 0.02, P.h + 0.26, (P.gap.z0 + P.gap.z1) / 2, 0.62, 0.25, -Math.PI / 2);
  });
  const stop = b.collider(BARS - 0.06, BARS + 0.12, CELL_DOOR.z0, CELL_DOOR.z1, -10000, -10000, true);

  // ---- who is in the two others
  const ELVIS = ['“They said I left the building. I was still in the building, baby. That was the problem.”', '“Got a light, little fella? ... No? They took mine too.”'];
  const GUEST = ['“I bet the rental car. It was not my rental car.”', '“If you see my wife, I am at the buffet.”'];
  let [sang, moaned] = [0, 0];
  b.shopSpots.push(
    { kind: 'talk', position: new THREE.Vector3(BARS + 0.8, 0, -4.4), radius: 1.15, label: 'Elvis, cell 1', hint: 'he has a story', say: () => ELVIS[sang++ % ELVIS.length] },
    { kind: 'talk', position: new THREE.Vector3(BARS + 0.8, 0, 3.1), radius: 1.15, label: 'The gentleman in cell 3', hint: 'he has a story too', say: () => GUEST[moaned++ % GUEST.length] },
  );

  // ================================================================ light, the name, the way in
  for (const [x, z] of [[6.4, -2], [6.6, 4.6], [-3.2, -2.6], [-3.4, 4.2], [-8.6, -1.2]]) b.light(0xf4f7ff, 7, 14, x, LID - 0.5, z, 0.95);
  b.zone('Metro station', x0, x1, z0, z1);

  const porch = new Kit();
  const GAP = 0.82;
  const [a, c] = [DOOR.z - DOOR.half, DOOR.z + DOOR.half];
  flat(porch, terrazzo(), [[x1 - 0.02, c], [DOOR.front + 0.12, c], [DOOR.front + 0.12, a], [x1 - 0.02, a]], 0.032, 1.6, 0x74808c);
  for (const s of [-1, 1]) {
    const at = DOOR.z + s * (DOOR.half + 0.06);
    b.collider(x1, DOOR.front + 0.1, at - 0.1, at + 0.1, 0, DOOR.h, true);
    porch.box(vcMat(0.4, 0.5), 0x3a3f44, (x1 + DOOR.front) / 2, DOOR.h / 2, at, DOOR.front - x1 + 0.1, DOOR.h, 0.12);
    b.collider(x1 + 0.2, x1 + 0.4, s > 0 ? DOOR.z + GAP : a, s > 0 ? c : DOOR.z - GAP, 0, DOOR.h, true);
    for (const [i, q] of [GAP + 0.19, GAP + 0.17].entries()) {
      const x = x1 + 0.25 + i * 0.1;
      porch.box(glassMat(), 0xffffff, x, DOOR.h / 2, DOOR.z + s * q, 0.02, DOOR.h - 0.1, 0.36);
      for (const u of [-0.18, 0.18]) porch.box(vcMat(0.35, 0.6), 0x3a3f44, x, DOOR.h / 2, DOOR.z + s * q + u, 0.05, DOOR.h, 0.05);
    }
  }
  b.collider(x1, DOOR.front + 0.1, a, c, DOOR.h, DOOR.h + 0.5);
  porch.box(vcMat(0.4, 0.5), 0x3a3f44, (x1 + DOOR.front) / 2, DOOR.h + 0.06, DOOR.z, DOOR.front - x1 + 0.1, 0.12, c - a + 0.24);
  f.sheet.quad(porch, art.exit, x1 - 0.03, DOOR.h + 0.22, DOOR.z, 0.62, 0.25, -Math.PI / 2);
  usableDoor(DOOR.front, DOOR.z, 1, 0, 0, 1.4, 2.2);
  const gate: GateBox = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, height: h, doors: [{ x: DOOR.front, z: DOOR.z, nx: 1, nz: 0, half: DOOR.half }] };
  // from too far away to have the room drawn, a lit wall behind the doors
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xa8aeb0 }));
  shade.scale.set(DOOR.half * 2, DOOR.h, 1);
  shade.rotation.y = Math.PI / 2;
  shade.position.set(x1 + 0.04, DOOR.h / 2, DOOR.z);
  shade.userData.dynamic = true; // (it comes and goes: no wall to be stopped at)
  shade.visible = false;
  b.every(() => void (shade.visible = !gateOpen(gate)));
  const way = new THREE.Group();
  way.name = 'metro-station/door';
  porch.flush(way);
  way.add(shade);
  b.add(way);

  // ---- the solid of the cell's door follows it: shut only while he is held, and never closed on somebody who stands in it
  b.every(() => {
    const shut = jail.shut;
    stop.minY = shut ? 0 : -10000;
    stop.topY = shut ? CELL_DOOR.h : -10000;
  });

  lazyInterior(b, 'interior:metro-station-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    f.each(k, ppl);
    k.flush(group);

    const d = new Kit();
    const w = CELL_DOOR.z1 - CELL_DOOR.z0;
    bars(d, 0.05, w - 0.05, 0, 0.05, CELL_DOOR.h + 0.06);
    for (const y of [0.08, 1.05, CELL_DOOR.h + 0.03]) rail(d, 0, w, 0, y, 0.07);
    for (const u of [0.02, w - 0.02]) d.box(paint, 0x4a535b, 0, (CELL_DOOR.h + 0.1) / 2, u, 0.05, CELL_DOOR.h + 0.06, 0.05);
    d.box(vcMat(0.3, 0.7), 0x9aa2a8, 0.02, 1.12, w - 0.12, 0.09, 0.3, 0.18);
    const door = new THREE.Group();
    door.position.set(BARS + 0.09, 0, CELL_DOOR.z0);
    d.flush(door);
    group.add(door);

    // the lamp over the way out goes round when somebody has gone between the bars
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12), new THREE.MeshBasicMaterial({ color: 0x5a1414 }));
    lamp.position.set(P.x0 - 0.12, P.h + 0.24, P.gap.z0 - 0.4);
    group.add(lamp);

    // Metro's people, and two guests of theirs. One is made a frame: seven at once would be felt.
    type One = Rig & { still?: boolean };
    const officer = (seed: number, x: number, z: number, rot: number, sits = false, outfit: Outfit = 'officer', y = 0) => (): One => {
      const r: One = buildHuman(seed, outfit, 'none');
      if ('flashMat' in r && r.flashMat) (r.flashMat as THREE.Material).visible = false; // (the torch is off in here)
      r.group.position.set(x, y, z);
      r.group.rotation.y = rot;
      if (sits) sitRig(r, true);
      r.still = sits;
      group.add(r.group);
      return r;
    };
    const walker = officer(24, BEAT[0][0], BEAT[0][1], 0);
    const todo = [
      walker,
      officer(3, DESK.x - 0.85, -1.7, Math.PI / 2),
      officer(8, DESK.x - 0.85, 1.1, Math.PI / 2),
      officer(15, (BOOK.x0 + BOOK.x1) / 2, BOOK.z - 1, 0),
      officer(31, -4.5, 6.92, Math.PI, true, 'officer', SAT),
      officer(5, x0 + 0.62, CELLS[0].z0 + 1.25, Math.PI / 2, true, 'elvis', SAT),
      officer(19, x0 + 0.62, CELLS[2].z0 + 1.25, Math.PI / 2, true, 'tourist', SAT),
    ];
    const rigs: One[] = [];
    const legs = BEAT.map(([ax, az], i) => {
      const [bx, bz] = BEAT[(i + 1) % BEAT.length];
      return { ax, az, dx: bx - ax, dz: bz - az, len: Math.hypot(bx - ax, bz - az) };
    });
    let [open, leg, along, facing, phase] = [jail.shut ? 0 : 1, 0, 0, 0, 0];
    return [
      (t, dt) => {
        if (todo.length) rigs.push(todo.shift()!());
        // the cell's door: shut while he is held
        const want = jail.shut ? 0 : 1;
        open += Math.sign(want - open) * Math.min(Math.abs(want - open), dt * 1.4);
        door.position.z = CELL_DOOR.z0 - open * CELL_DOOR.slide;
        const alarm = jail.alarm > 0;
        (lamp.material as THREE.MeshBasicMaterial).color.setHex(alarm && Math.sin(t * 14) > 0 ? 0xff3020 : 0x5a1414);
        rigs.forEach((r, i) => {
          if (i && !r.still) idleRig(r, t, i, dt);
        });
        const r = rigs[0];
        if (!r) return;
        // his beat; when there is an alarm, or Lou in his way, he stands and looks at him
        const [cx, cz] = [viewer.cat.x - r.group.position.x, viewer.cat.z - r.group.position.z];
        const near = Math.hypot(cx, cz);
        const stands = (alarm && near < 14) || near < 0.9;
        const L = legs[leg];
        if (!stands) {
          along += dt * 1.05;
          phase += dt * 5.2;
          if (along >= L.len) {
            along = 0;
            leg = (leg + 1) % legs.length;
          }
          r.group.position.set(L.ax + (L.dx * along) / L.len, 0, L.az + (L.dz * along) / L.len);
        }
        const to = stands ? Math.atan2(cx, cz) : Math.atan2(L.dx, L.dz);
        const turn = Math.atan2(Math.sin(to - facing), Math.cos(to - facing));
        facing += turn * Math.min(1, dt * 6);
        r.group.rotation.y = facing;
        poseRig(r, phase, stands ? 0 : 1);
        if (alarm && stands) r.rightArm.rotation.x = -1.5;
      },
    ];
  });
}
