import * as THREE from 'three';
import { FOOD_PANELS, GARBAGE_PANEL, SHUTTLE_PANEL, TOW_PANEL, V, archPoints, palette, profile } from './truckKit';
import { cached, done } from './trucks';

/*
 * The working trucks of the Strip: a front-loading garbage truck, a rollback tow truck, a step-van food truck and a rental-car
 * shuttle. Built like the box truck and semi in trucks.ts (merged per-role meshes from truckKit.ts), all facing +z with the
 * wheels on y = 0.
 */

const SIDES = [-1, 1] as const;

// ================================================================ garbage truck (front loader)
export interface GarbageOpts {
  body?: number;
  cab?: number;
  /** Colour of the stripe round the body. */
  band?: number;
  /** Painted-on company name on both sides of the body (default on). */
  livery?: boolean;
}

/** About 12.7 m long with the forks raised (cab front z +5.3, forks to z +7.0, tailgate z -5.6), 2.6 m wide, 3.95 m high. */
export function buildGarbageTruck(o: GarbageOpts = {}): THREE.Group {
  const li = o.livery ?? true;
  const kit = cached(`garbage|${li ? 1 : 0}`, (k) => {
    // ---- chassis and running gear: steer axle under the cab, tandem under the body
    for (const s of SIDES) k.box('dark', 0.16, 0.26, 10.3, s * 0.55, 0.98, 0.05);
    k.cylX('dark', 0.11, 2.1, 0, 0.52, 3.9);
    for (const z of [-1.0, -2.4]) k.cylX('dark', 0.14, 2.3, 0, 0.52, z);
    for (const s of SIDES) {
      k.wheel(s * 0.98, 3.9, 0.52, 0.34, s);
      for (const z of [-1.0, -2.4]) {
        k.wheel(s * 0.84, z, 0.52, 0.3, s);
        k.wheel(s * 1.17, z, 0.52, 0.3, s);
      }
      k.box('rubber', 0.55, 0.5, 0.03, s * 1.05, 0.5, -3.1); // mud flaps
    }
    k.cylZ('steel', 0.3, 1.7, -1.0, 0.82, 1.4, 12); // fuel tank
    k.rbox('dark', 0.5, 0.4, 1.1, 1.0, 0.82, 1.4, 0.05, 1); // hydraulic tank
    // ---- the packer body: rounded shell, hopper lid, stripe, painted name
    k.add('body', profile([[-5.25, 1.15], [-5.25, 3.0], [-4.95, 3.38], [-3.2, 3.58], [-1.0, 3.66], [1.6, 3.62], [2.05, 3.45], [2.1, 1.15]], 2.5, 0.12));
    k.rbox('band', 2.54, 0.28, 7.25, 0, 1.46, -1.62, 0.03, 1);
    k.box('dark', 2.0, 0.06, 1.7, 0, 3.7, 0.8); // hopper lid
    for (const s of SIDES) k.box('dark', 0.06, 0.1, 1.7, s * 1.02, 3.74, 0.8);
    if (li) for (const s of SIDES) k.sideQuad('livery', s, s * 1.256, -4.8, -0.5, 1.82, 3.16, GARBAGE_PANEL);
    // tailgate seams, lights, bumper with hazard chevrons, grab bars, beacon
    k.box('dark', 2.3, 0.05, 0.03, 0, 2.7, -5.27);
    k.box('dark', 2.3, 0.05, 0.03, 0, 1.55, -5.27);
    for (const s of SIDES) {
      k.box('dark', 0.05, 1.2, 0.03, s * 1.1, 2.1, -5.27);
      k.box('lampR', 0.18, 0.5, 0.05, s * 1.0, 1.95, -5.28);
      k.box('lampA', 0.18, 0.12, 0.05, s * 1.0, 1.55, -5.28);
      k.box('lampW', 0.14, 0.1, 0.05, s * 0.75, 1.22, -5.28);
      k.box('steel', 0.04, 1.0, 0.04, s * 1.12, 2.2, -5.4);
      k.box('dark', 0.5, 0.05, 0.3, s * 0.85, 0.6, -5.4); // step
    }
    k.rbox('dark', 2.45, 0.3, 0.3, 0, 0.85, -5.45, 0.04, 1);
    for (let i = 0; i < 8; i++) k.box(i % 2 ? 'lampR' : 'plate', 0.29, 0.22, 0.02, -1.015 + i * 0.29, 0.85, -5.61);
    k.box('plate', 0.5, 0.25, 0.03, 0, 1.2, -5.29);
    k.box('lampA', 0.28, 0.16, 0.28, 0.7, 3.78, -4.9); // rear beacon
    // ---- low-entry cab-over cab with a deep windscreen
    const cab = archPoints(0.7, [{ z: 3.9, r: 0.62 }], 2.3, 5.25);
    cab.push([2.3, 3.05], [4.5, 3.1], [4.95, 2.9], [5.25, 1.95], [5.28, 1.4], [5.28, 0.9], [5.22, 0.75]);
    k.add('cab', profile(cab, 2.4, 0.07));
    k.quad('glass', V(-1.1, 2.0, 5.255), V(-0.03, 2.0, 5.255), V(-0.03, 2.85, 4.985), V(-1.1, 2.85, 4.985));
    k.quad('glass', V(0.03, 2.0, 5.255), V(1.1, 2.0, 5.255), V(1.1, 2.85, 4.985), V(0.03, 2.85, 4.985));
    k.box('dark', 0.05, 0.95, 0.05, 0, 2.43, 5.12, -0.3);
    for (const s of SIDES) {
      k.sideQuad('glass', s, s * 1.205, 2.45, 3.35, 1.9, 2.85);
      k.sideQuad('glass', s, s * 1.205, 3.45, 4.4, 1.75, 2.85); // low door window
      k.box('dark', 0.03, 1.95, 0.03, s * 1.203, 1.75, 2.38);
      k.box('dark', 0.03, 1.95, 0.03, s * 1.203, 1.75, 4.45);
      k.box('chrome', 0.05, 0.05, 0.2, s * 1.22, 1.5, 4.25); // handle
      k.box('steel', 0.3, 0.05, 0.5, s * 1.1, 0.55, 4.6); // step
      k.box('dark', 0.42, 0.04, 0.04, s * 1.4, 2.5, 4.62); // mirror arm and housing
      k.rbox('dark', 0.07, 0.55, 0.22, s * 1.62, 2.4, 4.68, 0.02, 1);
      k.box('lampW', 0.5, 0.26, 0.05, s * 0.8, 1.3, 5.285); // headlamps
      k.box('lampA', 0.22, 0.12, 0.05, s * 0.95, 1.02, 5.29);
    }
    k.box('dark', 1.0, 0.5, 0.05, 0, 1.2, 5.285); // grille
    for (let i = 0; i < 4; i++) k.box('chrome', 0.92, 0.025, 0.03, 0, 1.02 + i * 0.12, 5.31);
    k.rbox('dark', 2.5, 0.28, 0.3, 0, 0.72, 5.3, 0.04, 1);
    k.box('lampA', 0.3, 0.2, 0.3, 0, 3.2, 3.6); // roof beacon
    // ---- lift arms rising over the cab to the fork carriage, with their rams
    for (const s of SIDES) {
      k.box('dark', 0.2, 0.3, 4.4, s * 1.35, 3.22, 2.9, -0.245);
      k.box('chrome', 0.1, 0.1, 2.0, s * 1.4, 2.93, 1.3, -0.44);
      k.box('dark', 0.16, 0.14, 1.4, s * 0.55, 3.62, 5.7); // forks
      k.box('dark', 0.24, 0.36, 0.3, s * 1.35, 3.75, 5.0); // carriage lugs
    }
    k.box('dark', 2.8, 0.3, 0.3, 0, 3.75, 5.0);
  });
  const pal = palette({ body: o.body ?? 0xf1f1ee, cab: o.cab ?? 0xf1f1ee, band: o.band ?? 0x1f7a3a }, 0.45, 0.1);
  return done(kit, pal);
}

// ================================================================ rollback tow truck
export interface TowOpts {
  cab?: number;
  /** Paint of the bed apron. */
  bed?: number;
  /** Painted-on name on the apron behind the rear wheels (default on). */
  livery?: boolean;
}

/** 10.8 m long (bumper z +5.2, bed end z -5.5), 2.5 m wide, 3.4 m high. */
export function buildTowTruck(o: TowOpts = {}): THREE.Group {
  const li = o.livery ?? true;
  const kit = cached(`tow|${li ? 1 : 0}`, (k) => {
    // ---- chassis, axles, wheels
    for (const s of SIDES) k.box('dark', 0.16, 0.26, 10.6, s * 0.52, 0.98, -0.1);
    k.cylX('dark', 0.1, 2.0, 0, 0.47, 4.2);
    k.cylX('dark', 0.13, 2.1, 0, 0.5, -1.6);
    for (const s of SIDES) {
      k.wheel(s * 1.0, 4.2, 0.47, 0.3, s);
      k.wheel(s * 0.82, -1.6, 0.5, 0.28, s);
      k.wheel(s * 1.11, -1.6, 0.5, 0.28, s);
      k.box('rubber', 0.5, 0.45, 0.03, s * 1.05, 0.48, -2.3);
    }
    k.cylZ('steel', 0.3, 1.4, -0.95, 0.85, 0.4, 12); // fuel tank
    k.cylZ('chrome', 0.07, 2.4, 0, 1.12, -0.4, 8); // tilt ram
    // ---- cab and hood
    k.add('cab', profile([[1.9, 0.62], [3.6, 0.62], [3.6, 2.45], [3.1, 3.2], [2.0, 3.2], [1.9, 3.1]], 2.3, 0.07));
    const hood = archPoints(0.62, [{ z: 4.2, r: 0.62 }], 3.55, 5.1);
    hood.push([3.55, 2.4], [4.0, 2.38], [4.95, 2.3], [5.08, 2.05], [5.1, 1.2]);
    k.add('cab', profile(hood, 2.2, 0.08));
    k.quad('glass', V(-1.0, 2.55, 3.55), V(1.0, 2.55, 3.55), V(1.0, 3.1, 3.184), V(-1.0, 3.1, 3.184)); // windscreen
    k.rearQuad('glass', 1.885, -0.8, 0.8, 2.05, 2.95);
    for (const s of SIDES) {
      k.sideQuad('glass', s, s * 1.155, 2.15, 3.2, 2.0, 3.0);
      k.box('dark', 0.03, 2.2, 0.03, s * 1.153, 1.8, 2.08); // door lines
      k.box('dark', 0.03, 2.2, 0.03, s * 1.153, 1.8, 3.45);
      k.box('chrome', 0.05, 0.05, 0.2, s * 1.17, 1.8, 3.25);
      k.box('steel', 0.3, 0.05, 0.6, s * 1.05, 0.62, 2.8); // step
      k.box('dark', 0.42, 0.04, 0.04, s * 1.35, 2.8, 3.4); // mirror
      k.rbox('dark', 0.07, 0.55, 0.2, s * 1.57, 2.68, 3.45, 0.02, 1);
      k.box('lampW', 0.4, 0.22, 0.05, s * 0.82, 1.75, 5.1);
      k.box('lampA', 0.2, 0.1, 0.05, s * 0.95, 1.45, 5.11);
      k.cyl('chrome', 0.06, 0.06, 2.0, s * 1.12, 2.3, 1.95, 8); // stack behind the cab
    }
    k.box('dark', 1.1, 0.45, 0.05, 0, 1.55, 5.1); // grille
    for (let i = 0; i < 3; i++) k.box('chrome', 1.0, 0.025, 0.03, 0, 1.4 + i * 0.12, 5.13);
    k.rbox('dark', 2.3, 0.3, 0.3, 0, 0.85, 5.15, 0.04, 1);
    k.box('plate', 0.42, 0.2, 0.03, 0, 0.85, 5.32);
    k.box('lampA', 1.3, 0.12, 0.28, 0, 3.3, 2.5); // roof light bar
    for (const s of SIDES) k.box('dark', 0.08, 0.1, 0.08, s * 0.55, 3.25, 2.5);
    // ---- the flatbed: deck, apron, headache rack, winch, rollers
    k.box('steel', 2.5, 0.12, 6.6, 0, 1.4, -1.55);
    for (const s of SIDES) {
      k.box('dark', 0.12, 0.28, 6.4, s * 0.6, 1.24, -1.55);
      k.rbox('bed', 0.1, 0.35, 6.6, s * 1.2, 1.225, -1.55, 0.02, 1);
      k.rbox('bed', 0.1, 0.7, 2.5, s * 1.2, 1.05, -3.6, 0.02, 1);
      k.box('dark', 0.1, 0.1, 6.5, s * 1.2, 1.5, -1.55); // side rail
      k.box('dark', 0.12, 1.86, 0.12, s * 1.0, 2.38, 1.55); // rack posts
      k.box('lampA', 0.14, 0.08, 0.14, s * 1.0, 3.34, 1.55);
      k.box('lampR', 0.2, 0.3, 0.05, s * 1.05, 1.1, -4.86);
      k.box('lampA', 0.2, 0.1, 0.05, s * 1.05, 0.85, -4.86);
    }
    if (li) for (const s of SIDES) k.sideQuad('livery', s, s * 1.256, -4.6, -2.5, 0.8, 1.37, TOW_PANEL);
    for (const y of [3.28, 2.9, 2.3]) k.box('dark', 2.1, 0.1, 0.1, 0, y, 1.55);
    k.cylX('dark', 0.16, 1.2, 0, 1.75, 1.3); // winch drum
    k.cylX('steel', 0.07, 2.4, 0, 1.45, -5.0); // tail roller
    k.box('steel', 2.5, 0.08, 0.9, 0, 1.33, -5.1);
    k.box('plate', 0.5, 0.25, 0.03, 0, 1.2, -4.86);
  });
  const pal = palette({ cab: o.cab ?? 0xd8352b, bed: o.bed ?? 0x1b1c20 }, 0.4, 0.15);
  return done(kit, pal);
}

// ================================================================ food truck (step van)
export interface FoodOpts {
  body?: number;
  /** Awning, trim and bumper accent. */
  accent?: number;
  /** 0 or 1: painted-on name on both sides (FOOD_PANELS). */
  livery?: number;
}

/** 7.9 m long (z -3.95..+4.0), 2.3 m wide, 3.3 m high; serving window and awning on the -x side. */
export function buildFoodTruck(o: FoodOpts = {}): THREE.Group {
  const li = o.livery ?? 0;
  const kit = cached(`food|${li}`, (k) => {
    const fz = 2.2;
    const rz = -2.4;
    for (const s of SIDES) k.box('dark', 0.14, 0.24, 7.6, s * 0.52, 0.92, 0);
    k.cylX('dark', 0.1, 2.0, 0, 0.46, fz);
    k.cylX('dark', 0.13, 2.1, 0, 0.46, rz);
    for (const s of SIDES) {
      k.wheel(s * 0.96, fz, 0.46, 0.28, s);
      k.wheel(s * 0.8, rz, 0.46, 0.27, s);
      k.wheel(s * 1.08, rz, 0.46, 0.27, s);
      k.box('rubber', 0.45, 0.4, 0.03, s * 1.0, 0.45, -3.2);
    }
    // ---- body: one rounded shell, wheel arches cut in, near-vertical face
    const pts = archPoints(0.58, [{ z: fz, r: 0.58 }, { z: rz, r: 0.6 }], -3.9, 3.9);
    pts.push([-3.9, 3.0], [-3.7, 3.22], [3.5, 3.24], [3.8, 3.1], [3.95, 2.6], [3.98, 1.0], [3.94, 0.7]);
    k.add('body', profile(pts, 2.3, 0.12));
    k.quad('glass', V(-1.05, 1.6, 3.99), V(-0.03, 1.6, 3.99), V(-0.03, 2.9, 3.88), V(-1.05, 2.9, 3.88));
    k.quad('glass', V(0.03, 1.6, 3.99), V(1.05, 1.6, 3.99), V(1.05, 2.9, 3.88), V(0.03, 2.9, 3.88));
    k.box('dark', 1.2, 0.35, 0.05, 0, 1.15, 3.995); // grille
    for (const s of SIDES) {
      k.box('lampW', 0.3, 0.2, 0.05, s * 0.85, 1.2, 4.0);
      k.box('lampA', 0.14, 0.1, 0.05, s * 1.0, 0.9, 3.99);
      k.sideQuad('livery', s, s * 1.156, -3.7, -0.85, 1.25, 2.37, FOOD_PANELS[li]);
      k.sideQuad('glass', s, s * 1.158, 2.95, 3.75, 1.35, 2.75); // door glass
      k.box('dark', 0.03, 2.0, 0.03, s * 1.157, 1.7, 2.9);
      k.box('dark', 0.03, 2.0, 0.03, s * 1.157, 1.7, 3.8);
      k.box('chrome', 0.05, 0.05, 0.18, s * 1.17, 1.5, 3.7);
      k.box('steel', 0.3, 0.05, 0.7, s * 1.2, 0.5, 3.35); // step
      k.box('dark', 0.42, 0.04, 0.04, s * 1.35, 2.5, 3.7); // mirrors
      k.rbox('dark', 0.07, 0.5, 0.22, s * 1.57, 2.4, 3.75, 0.02, 1);
      k.box('lampR', 0.16, 0.4, 0.05, s * 1.0, 1.7, -3.93);
      k.box('lampA', 0.16, 0.1, 0.05, s * 1.0, 1.35, -3.93);
    }
    k.rbox('accent', 2.3, 0.25, 0.28, 0, 0.7, 4.04, 0.04, 1);
    k.rbox('dark', 2.3, 0.25, 0.26, 0, 0.62, -3.98, 0.04, 1);
    k.box('plate', 0.45, 0.2, 0.03, 0, 0.62, -4.12);
    k.rearQuad('glass', -3.925, -0.55, -0.05, 1.7, 2.7); // rear door glass
    k.rearQuad('glass', -3.925, 0.05, 0.55, 1.7, 2.7);
    k.box('dark', 0.03, 2.1, 0.03, 0, 1.9, -3.93);
    // ---- serving window, counter and the awning (right-hand side, -x)
    k.sideQuad('dark', -1, -1.159, -0.4, 1.4, 1.5, 2.55);
    k.box('steel', 0.04, 0.06, 1.95, -1.17, 2.58, 0.5);
    k.box('steel', 0.3, 0.05, 2.0, -1.3, 1.48, 0.5);
    for (const z of [-0.42, 1.42]) k.box('steel', 0.04, 1.1, 0.06, -1.17, 2.02, z);
    k.box('accent', 0.9, 0.05, 2.9, -1.58, 2.62, 0.5, 0, 0, 0.28);
    for (let i = 0; i < 4; i++) k.box('plate', 0.9, 0.056, 0.3625, -1.58, 2.62, -0.725 + i * 0.725 + 0.18, 0, 0, 0.28);
    for (const z of [-0.9, 1.9]) k.box('steel', 0.03, 0.95, 0.03, -2.0, 2.0, z);
    // ---- the roof: air-conditioner, vent hood, exhaust, propane tank
    k.rbox('steel', 1.1, 0.32, 1.3, 0.4, 3.4, -1.2, 0.05, 1);
    k.rbox('steel', 0.6, 0.25, 0.9, -0.5, 3.36, 0.3, 0.04, 1);
    k.cyl('chrome', 0.07, 0.07, 0.55, 0.9, 3.5, 0.4, 8);
    k.cylZ('steel', 0.2, 1.0, -0.6, 3.46, -3.0, 10);
  });
  const pal = palette({ body: o.body ?? 0xf3f0e8, accent: o.accent ?? 0xd9302a }, 0.45, 0.1);
  return done(kit, pal);
}

// ================================================================ rental-car shuttle (cutaway van chassis)
export interface ShuttleOpts {
  body?: number;
  stripe?: number;
  /** The model that stands in once Lou has taken the shuttle: see-through glass and a hollow cab, so he and the seat show. */
  open?: boolean;
}

/** 9.4 m long (z -4.5..+4.9), 2.4 m wide, 3.4 m high; entry door on the -x side. */
export function buildShuttle(o: ShuttleOpts = {}): THREE.Group {
  const open = !!o.open;
  const kit = cached(open ? 'shuttle|open' : 'shuttle', (k) => {
    const fz = 3.4;
    const rz = -1.9;
    for (const s of SIDES) k.box('dark', 0.14, 0.24, 9.3, s * 0.5, 0.74, 0.2);
    k.cylX('dark', 0.1, 2.0, 0, 0.43, fz);
    k.cylX('dark', 0.13, 2.1, 0, 0.45, rz);
    for (const s of SIDES) {
      k.wheel(s * 0.92, fz, 0.43, 0.26, s);
      k.wheel(s * 0.8, rz, 0.45, 0.26, s);
      k.wheel(s * 1.08, rz, 0.45, 0.26, s);
      k.box('rubber', 0.4, 0.4, 0.03, s * 1.0, 0.42, -2.6);
    }
    // ---- passenger body with wheel arch, overhanging the cab
    const body = archPoints(0.85, [{ z: rz, r: 0.6 }], -4.5, 2.3);
    body.push([-4.5, 3.1], [-4.3, 3.3], [2.0, 3.3], [2.3, 3.15]);
    k.add('body', profile(body, 2.4, 0.1));
    k.rbox('stripe', 2.44, 0.1, 6.8, 0, 1.76, -1.1, 0.02, 1);
    const W: Array<[number, number]> = [[-4.1, -3.1], [-3.0, -2.0], [-1.9, -0.9], [-0.8, 0.2], [0.3, 1.3]];
    for (const s of SIDES) {
      for (const [a, b] of W) k.sideQuad('glass', s, s * 1.205, a, b, 1.85, 2.85);
      k.sideQuad('livery', s, s * 1.206, -0.95, 1.4, 0.98, 1.71, SHUTTLE_PANEL);
      k.box('lampA', 0.05, 0.08, 0.3, s * 1.2, 3.0, -4.3); // roof marker
    }
    k.sideQuad('glass', 1, 1.205, 1.4, 2.15, 1.85, 2.85); // last window (+x)
    k.sideQuad('glass', -1, -1.205, 1.45, 2.1, 1.0, 2.85); // entry door glass (-x)
    k.box('dark', 0.03, 2.0, 0.03, -1.207, 1.85, 1.38);
    k.box('dark', 0.03, 2.0, 0.03, -1.207, 1.85, 2.15);
    k.box('chrome', 0.04, 1.2, 0.04, -1.22, 1.9, 2.05); // grab rail
    k.box('steel', 0.3, 0.05, 0.7, -1.2, 0.55, 1.75); // step
    // roof hatches and air conditioner
    k.rbox('steel', 0.9, 0.1, 0.9, 0, 3.35, 0.5, 0.03, 1);
    k.rbox('steel', 0.9, 0.1, 0.9, 0, 3.35, -1.6, 0.03, 1);
    k.rbox('steel', 1.4, 0.3, 1.6, 0, 3.45, -3.3, 0.05, 1);
    // rear: window, lamps, bumper, plate
    k.rearQuad('glass', -4.512, -0.9, 0.9, 1.7, 2.8);
    for (const s of SIDES) {
      k.box('lampR', 0.16, 0.5, 0.05, s * 1.05, 1.5, -4.52);
      k.box('lampA', 0.16, 0.1, 0.05, s * 1.05, 1.15, -4.52);
    }
    k.rbox('dark', 2.3, 0.22, 0.26, 0, 0.7, -4.6, 0.04, 1);
    k.box('plate', 0.5, 0.25, 0.03, 0, 1.2, -4.53);
    // ---- cutaway cab and bonnet
    const cab = archPoints(0.5, [{ z: fz, r: 0.52 }], 2.2, 4.85);
    cab.push([2.2, 2.25], [3.3, 2.28], [3.9, 1.55], [4.1, 1.5], [4.8, 1.4], [4.85, 1.3], [4.85, 0.7]);
    const SILL = 1.4; // the open cab: belt line and head of the glass
    const HEAD = 2.14;
    if (open) {
      k.cabShell('body', cab, 2.1, 0.08, SILL, HEAD, { floor: 0.9, cowlFrom: 3.55, cowlTop: 1.55 });
      k.quad('glass', V(-0.95, 1.55, 3.913), V(0.95, 1.55, 3.913), V(0.95, HEAD, 3.428), V(-0.95, HEAD, 3.428));
    } else {
      k.add('body', profile(cab, 2.1, 0.08));
      k.quad('glass', V(-0.95, 1.62, 3.855), V(0.95, 1.62, 3.855), V(0.95, 2.2, 3.381), V(-0.95, 2.2, 3.381));
    }
    // the driver's seat (left side), dash and wheel: Lou sits here when he takes the shuttle
    const seat = open ? 'seat' : 'dark';
    k.rbox(seat, 0.5, 0.18, 0.5, 0.45, 1.0, 2.8, 0.04, 1);
    k.rbox(seat, 0.5, 0.6, 0.12, 0.45, 1.4, 2.5, 0.04, 1);
    k.rbox('dark', 1.8, 0.3, 0.34, 0, 1.38, 3.72, 0.05, 1);
    k.cyl('dark', 0.19, 0.19, 0.04, 0.45, 1.58, 3.4, 14, -1.0);
    k.box('dark', 0.05, 0.36, 0.05, 0.45, 1.42, 3.55, -0.45);
    k.box('dark', 1.0, 0.3, 0.05, 0, 1.0, 4.86); // grille
    k.box('chrome', 0.22, 0.1, 0.03, 0, 1.2, 4.88);
    for (const s of SIDES) {
      if (!open) k.sideQuad('glass', s, s * 1.056, 2.4, 3.3, 1.55, 2.2);
      k.box('dark', 0.03, 1.4, 0.03, s * 1.054, 1.45, 2.3);
      k.box('chrome', 0.05, 0.05, 0.18, s * 1.07, 1.4, 3.15);
      k.box('lampW', 0.3, 0.2, 0.05, s * 0.78, 1.0, 4.86);
      k.box('dark', 0.4, 0.04, 0.04, s * 1.3, 2.0, 3.3); // mirror arm and housing
      k.rbox('dark', 0.08, 0.6, 0.25, s * 1.55, 1.9, 3.35, 0.02, 1);
    }
    k.rbox('dark', 2.15, 0.22, 0.26, 0, 0.62, 4.9, 0.04, 1);
    k.box('lampA', 1.2, 0.18, 0.04, 0, 2.95, 2.32); // destination sign over the windscreen
  });
  const pal = palette({ body: o.body ?? 0xf1f1ee, stripe: o.stripe ?? 0x1f4a8a }, 0.45, 0.1, open);
  return done(kit, pal);
}

// ================================================================ golf cart
export interface GolfCartOpts {
  body?: number;
  roof?: number;
}

/** 2.5 m long (z -1.25..+1.25), 1.2 m wide, 1.95 m high to the roof; the driver sits on the left (+x). */
export function buildGolfCart(o: GolfCartOpts = {}): THREE.Group {
  const body = o.body ?? 0xf4f1ea;
  const roof = o.roof ?? 0x1f5a30;
  const kit = cached(`cart|${body}|${roof}`, (k) => {
    k.box('dark', 0.86, 0.12, 2.2, 0, 0.36, 0); // chassis
    k.rbox('body', 1.1, 0.44, 0.9, 0, 0.62, 0.8, 0.07, 2); // front cowl
    k.rbox('body', 1.1, 0.34, 0.9, 0, 0.55, -0.82, 0.07, 2); // rear deck
    k.box('dark', 1.0, 0.05, 1.25, 0, 0.45, 0.02); // floor
    k.rbox('rubber', 1.0, 0.14, 0.46, 0, 0.7, -0.3, 0.04, 1); // seat
    k.rbox('rubber', 1.0, 0.42, 0.09, 0, 1.0, -0.55, 0.04, 1); // seat back
    k.rbox('dark', 1.15, 0.1, 0.12, 0, 0.45, 1.28, 0.04, 1); // front bumper
    k.rbox('dark', 1.15, 0.1, 0.12, 0, 0.45, -1.3, 0.04, 1); // rear bumper
    // roof on four posts, raked windscreen
    k.rbox('roof', 1.22, 0.07, 2.0, 0, 1.92, 0.05, 0.03, 1);
    for (const sx of [-0.56, 0.56]) {
      k.box('steel', 0.04, 1.2, 0.04, sx, 1.3, 0.72);
      k.box('steel', 0.04, 1.2, 0.04, sx, 1.3, -0.82);
    }
    k.quad('glass', V(-0.54, 0.98, 0.84), V(0.54, 0.98, 0.84), V(0.54, 1.88, 0.7), V(-0.54, 1.88, 0.7));
    // wheel and column (driver on the left), pedals
    k.box('dark', 0.04, 0.4, 0.04, 0.28, 0.92, 0.5, -0.8);
    k.cyl('dark', 0.15, 0.15, 0.03, 0.28, 1.08, 0.38, 14, -0.9);
    k.box('dark', 0.16, 0.03, 0.12, 0.28, 0.5, 0.7);
    // lamps
    for (const sx of [-1, 1]) {
      k.box('lampW', 0.2, 0.1, 0.04, sx * 0.38, 0.68, 1.26);
      k.box('lampR', 0.16, 0.08, 0.04, sx * 0.4, 0.62, -1.28);
    }
    // golf bag strap on the back
    k.box('dark', 0.5, 0.45, 0.14, 0, 0.98, -1.14);
    // wheels
    for (const s of SIDES) {
      k.wheel(s * 0.56, 0.78, 0.24, 0.15, s, 12);
      k.wheel(s * 0.56, -0.78, 0.24, 0.15, s, 12);
    }
  });
  const pal = palette({ body, roof }, 0.55, 0.05);
  return done(kit, pal);
}
