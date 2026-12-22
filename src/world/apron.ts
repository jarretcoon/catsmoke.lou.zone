import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { type HitchedSpec, type ScriptOpts, spawnHitched, spawnVehicle } from './rig';
import { cached, done } from './trucks';
import { palette } from './truckKit';

/*
 * The airport's ground crew, all real vehicles (rig.ts): the baggage tug and its three carts on a hitch, the fuel truck, the belt
 * loader and the catering truck. Models face +z with the wheels on y = 0, built like the trucks (truckKit.ts). They stand where
 * the crew parked them until Lou takes one; the ones at gates 1 and 2 run the turnover (gateTurnover.ts) until then, and go back
 * to it once he has left them far away.
 */

const SIDES = [-1, 1] as const;

// ================================================================ baggage tug and carts (a rig: the hitch is the origin)
/** The tug: its rear bumper at z -0.25, its nose at z +2.75, 1.5 m wide, 2.3 m to the top of its roof. */
export function buildBaggageTug(): THREE.Group {
  const kit = cached('tug', (k) => {
    k.box('dark', 1.2, 0.3, 2.5, 0, 0.5, 1.2); // chassis
    k.rbox('paint', 1.5, 0.62, 1.1, 0, 0.88, 2.15, 0.08, 2); // hood
    k.rbox('paint', 1.5, 0.55, 1.55, 0, 0.82, 0.55, 0.08, 2); // rear body
    k.rbox('dark', 1.55, 0.2, 0.25, 0, 0.45, 2.72, 0.04, 1);
    k.rbox('dark', 1.55, 0.2, 0.25, 0, 0.45, -0.22, 0.04, 1);
    // the open cab: floor, four posts, a roof and a windscreen, so Lou shows in it
    k.box('dark', 1.3, 0.05, 1.0, 0, 1.12, 0.65);
    for (const px of [-0.64, 0.64]) for (const pz of [0.15, 1.2]) k.box('dark', 0.05, 1.3, 0.05, px, 1.8, pz);
    k.rbox('paint', 1.45, 0.07, 1.3, 0, 2.48, 0.68, 0.03, 1);
    k.frontQuad('glass', 1.2, -0.62, 0.62, 1.4, 2.4);
    k.rbox('rubber', 0.55, 0.14, 0.5, 0, 1.3, 0.55, 0.04, 1); // seat
    k.rbox('rubber', 0.55, 0.6, 0.1, 0, 1.64, 0.28, 0.04, 1);
    k.cyl('dark', 0.17, 0.17, 0.03, 0, 1.58, 1.0, 12, -1.0);
    k.box('dark', 0.04, 0.4, 0.04, 0, 1.4, 1.1, -1.0);
    k.box('lampA', 0.2, 0.14, 0.2, 0, 2.6, 0.68); // beacon
    for (const s of SIDES) {
      k.box('lampW', 0.2, 0.1, 0.04, s * 0.5, 0.85, 2.72);
      k.box('lampR', 0.16, 0.08, 0.04, s * 0.55, 0.8, -0.3);
      k.wheel(s * 0.72, 2.0, 0.32, 0.22, s, 12);
      k.wheel(s * 0.72, 0.2, 0.34, 0.26, s, 12);
    }
    k.box('steel', 0.14, 0.1, 0.35, 0, 0.58, -0.3); // the pintle
    k.cyl('steel', 0.04, 0.04, 0.16, 0, 0.66, -0.36, 6);
  });
  return done(kit, palette({ paint: 0x2a6ad8 }, 0.5, 0.1));
}

/** Three loaded baggage carts on one drawbar, behind the hitch (z -0.8 to z -8.2), 1.5 m wide. */
export function buildBagCarts(): THREE.Group {
  const kit = cached('bagcarts', (k) => {
    k.box('dark', 0.12, 0.1, 0.9, 0, 0.5, -0.4); // the drawbar
    for (let c = 0; c < 3; c++) {
      const z = -1.9 - c * 2.6;
      k.rbox('deck', 1.5, 0.18, 2.2, 0, 0.55, z, 0.03, 1);
      k.box('dark', 1.3, 0.12, 2.0, 0, 0.42, z);
      for (const sx of [-0.7, 0.7]) for (const sz of [-1.0, 1.0]) k.box('steel', 0.04, 0.7, 0.04, sx, 0.98, z + sz);
      k.rbox('cover', 1.52, 0.06, 2.24, 0, 1.34, z, 0.02, 1); // the green canopy
      for (const s of SIDES) {
        k.rbox(['bagA', 'bagB', 'bagC'][(c + (s > 0 ? 1 : 0)) % 3], 0.55, 0.42, 1.7, s * 0.36, 0.85, z, 0.05, 1);
        for (const sz of [-0.75, 0.75]) k.wheel(s * 0.74, z + sz, 0.2, 0.14, s, 10);
      }
      if (c < 2) k.box('dark', 0.1, 0.1, 0.55, 0, 0.5, z - 1.35); // coupling to the next cart
    }
  });
  return done(kit, palette({ deck: 0x5a6068, cover: 0x2c6e46, bagA: 0xc8202e, bagB: 0x2d6fd8, bagC: 0x111216 }, 0.6, 0.05));
}

export const BAGGAGE_TRAIN: HitchedSpec = {
  whole: () => {
    const g = new THREE.Group();
    g.add(buildBaggageTug(), buildBagCarts());
    return g;
  },
  tractor: buildBaggageTug,
  trailer: buildBagCarts,
  kp: 1.25,
  hl: 1.5,
  hw: 0.8,
  height: 2.6,
  mid: -4.1,
  tl: 4.1,
  thw: 0.8,
  theight: 1.5,
  L: 4.5,
  max: 1.2,
  spec: 'tug',
  label: 'baggage tug',
  seat: new THREE.Vector3(0, 1.4, 0.55),
};

/** A baggage tug and its three carts that Lou can take; (x, z) is the hitch, the tug toward `yaw`. With `script` the crew runs it until he does. */
export function spawnBaggageTrain(b: WorldBuilder, x: number, z: number, yaw: number, script?: ScriptOpts) {
  return spawnHitched(b, BAGGAGE_TRAIN, x, z, yaw, script);
}

// ================================================================ refuelling truck
/** Origin at the middle of the body: the tank behind the cab, the nose at z +3.95, the tail at z -3.6; 2.3 m wide, 2.9 m high. */
export function buildFuelTruck(): THREE.Group {
  const kit = cached('fuel', (k) => {
    k.box('dark', 1.5, 0.4, 7.2, 0, 0.85, 0); // chassis
    k.cylZ('white', 1.0, 4.8, 0, 2.05, -0.8, 18); // the tank
    for (const z of [-2.4, -0.8, 0.8]) k.cylZ('red', 1.03, 0.4, 0, 2.05, z, 18);
    for (const s of SIDES) k.cyl('white', 1.0, 1.0, 0.03, 0, 2.05, -0.8 + s * 2.4, 18, Math.PI / 2); // end caps
    k.box('steel', 0.9, 0.06, 4.2, 0, 3.08, -0.8); // the walkway on top
    for (const z of [-2.2, -0.8, 0.6]) k.cyl('steel', 0.22, 0.26, 0.18, 0, 3.17, z, 8); // hatches
    k.rbox('dark', 1.9, 0.9, 0.9, 0, 1.25, -3.2, 0.05, 1); // hose cabinet at the tail
    k.cylZ('steel', 0.12, 1.0, 0.75, 1.0, -3.2, 8);
    // the cab: a frame open at the sides under the window line, so Lou shows in it
    k.box('dark', 2.0, 0.06, 1.9, 0, 1.12, 2.85);
    k.rbox('white', 2.3, 0.9, 0.14, 0, 1.45, 3.88, 0.05, 1); // the nose
    k.rbox('white', 2.2, 0.5, 0.3, 0, 1.9, 3.78, 0.05, 1);
    for (const px of [-1.08, 1.08]) for (const pz of [2.0, 3.75]) k.box('dark', 0.07, 1.15, 0.07, px, 2.05, pz);
    for (const s of SIDES) k.rbox('white', 0.08, 0.55, 1.9, s * 1.12, 1.4, 2.85, 0.02, 1); // lower doors
    k.rbox('white', 2.35, 0.1, 2.1, 0, 2.66, 2.85, 0.04, 1); // the roof
    k.frontQuad('glass', 3.78, -1.0, 1.0, 2.0, 2.6);
    k.rbox('rubber', 0.55, 0.15, 0.55, 0.5, 1.3, 2.55, 0.04, 1); // seat
    k.rbox('rubber', 0.55, 0.7, 0.12, 0.5, 1.72, 2.25, 0.04, 1);
    k.cyl('dark', 0.19, 0.19, 0.03, 0.5, 1.7, 3.3, 12, -1.0);
    k.box('lampA', 0.24, 0.16, 0.24, 0, 2.82, 3.2); // beacon
    for (const s of SIDES) {
      k.box('lampW', 0.24, 0.12, 0.04, s * 0.85, 1.2, 3.96);
      k.box('lampR', 0.2, 0.1, 0.04, s * 0.8, 1.0, -3.62);
      k.wheel(s * 1.0, 2.8, 0.5, 0.35, s);
      k.wheel(s * 1.0, -0.4, 0.5, 0.35, s);
      k.wheel(s * 1.0, -2.6, 0.5, 0.35, s);
    }
    k.rbox('dark', 2.2, 0.25, 0.3, 0, 0.7, 4.0, 0.04, 1); // bumper
  });
  return done(kit, palette({ white: 0xf4f4f2, red: 0xc8202e }, 0.45, 0.1));
}

export function spawnFuelTruck(b: WorldBuilder, x: number, z: number, yaw: number, script?: ScriptOpts) {
  return spawnVehicle(b, {
    build: buildFuelTruck,
    x,
    z,
    yaw,
    cz: 0.2,
    halfLen: 4.1,
    halfWidth: 1.2,
    height: 3.2,
    spec: 'truck',
    label: 'fuel truck',
    seat: new THREE.Vector3(0.5, 1.45, 2.55),
    script,
  });
}

// ================================================================ pushback tug
/** Origin at the middle of the body, nose toward +z (away from the jet); the tow bar trails behind it to the jet's nose gear. 2.4 m wide. */
export function buildPushbackTug(): THREE.Group {
  const kit = cached('pushtug', (k) => {
    k.box('dark', 1.6, 0.4, 3.9, 0, 0.62, 0); // chassis
    k.rbox('paint', 2.4, 0.9, 4.2, 0, 0.95, 0, 0.1, 2); // body
    k.rbox('dark', 2.3, 0.22, 0.3, 0, 0.55, 2.2, 0.04, 1); // bumper
    // the cab, an open frame on the left front so Lou shows in it
    k.box('dark', 1.1, 0.05, 1.3, 0.55, 1.42, 1.0);
    for (const px of [0.0, 1.1]) for (const pz of [0.4, 1.6]) k.box('dark', 0.06, 1.35, 0.06, px, 2.1, pz);
    k.rbox('paint', 1.25, 0.08, 1.5, 0.55, 2.78, 1.0, 0.03, 1);
    k.frontQuad('glass', 1.62, 0.0, 1.1, 1.65, 2.7);
    k.rbox('rubber', 0.5, 0.14, 0.5, 0.55, 1.58, 0.85, 0.04, 1);
    k.rbox('rubber', 0.5, 0.6, 0.1, 0.55, 1.9, 0.6, 0.04, 1);
    k.cyl('dark', 0.17, 0.17, 0.03, 0.55, 1.9, 1.25, 12, -1.0);
    k.box('lampA', 0.22, 0.14, 0.22, 0.55, 2.9, 1.0); // beacon
    for (const s of SIDES) {
      k.box('lampW', 0.24, 0.1, 0.04, s * 0.85, 0.95, 2.12);
      k.box('lampR', 0.2, 0.08, 0.04, s * 0.85, 0.9, -2.12);
      for (const z of [1.3, -1.3]) k.wheel(s * 1.1, z, 0.52, 0.36, s);
    }
    // the tow bar, a fork to the nose gear
    for (const s of SIDES) k.box('steel', 0.1, 0.1, 2.9, s * 0.18, 0.55, -3.55, 0, s * 0.06);
    k.box('steel', 0.4, 0.14, 0.18, 0, 0.55, -5.0);
  });
  return done(kit, palette({ paint: 0xf2c400 }, 0.55, 0.1));
}

export function spawnPushbackTug(b: WorldBuilder, x: number, z: number, yaw: number, script?: ScriptOpts) {
  return spawnVehicle(b, {
    build: buildPushbackTug,
    x,
    z,
    yaw,
    cz: 0,
    halfLen: 2.5,
    halfWidth: 1.25,
    height: 3.0,
    spec: 'tug',
    label: 'pushback tug',
    seat: new THREE.Vector3(0.55, 1.68, 0.85),
    wall: false,
    script,
  });
}

// ================================================================ belt loader
/** Origin at the middle of the base; the conveyor climbs toward +z (to z +5.7 at 2.9 m), the cab sits on the left. */
export function buildBeltLoader(): THREE.Group {
  const kit = cached('beltloader', (k) => {
    k.box('dark', 1.3, 0.3, 3.3, 0, 0.5, 0); // chassis
    k.rbox('paint', 1.5, 0.7, 2.6, 0, 0.95, -0.2, 0.08, 2); // the base
    k.rbox('dark', 1.55, 0.2, 0.25, 0, 0.45, 1.65, 0.04, 1);
    k.rbox('dark', 1.55, 0.2, 0.25, 0, 0.45, -1.65, 0.04, 1);
    // the conveyor: a dark belt with cleats between two rails, on a rod
    const tilt = -0.32;
    k.box('dark', 0.9, 0.18, 7.5, 0, 1.6, 2.1, tilt);
    for (const s of SIDES) k.box('paint', 0.06, 0.28, 7.5, s * 0.5, 1.7, 2.1, tilt);
    for (let i = -6; i <= 6; i++) {
      const t = i * 0.55; // cleats along the belt
      k.box('steel', 0.82, 0.03, 0.06, 0, 1.695 + 0.3146 * t, 2.07 + 0.9492 * t, tilt);
    }
    k.box('steel', 0.1, 0.9, 0.1, 0, 0.9, 1.4);
    k.rbox('paint', 1.4, 0.16, 0.5, 0, 1.0, 1.4, 0.03, 1);
    // the operator's cab, left front: a frame with a roof and a screen
    k.box('dark', 0.9, 0.05, 1.0, 0.9, 1.3, 0.75);
    for (const px of [0.5, 1.3]) for (const pz of [0.3, 1.2]) k.box('dark', 0.05, 1.3, 0.05, px, 1.95, pz);
    k.rbox('paint', 1.0, 0.07, 1.25, 0.9, 2.63, 0.75, 0.03, 1);
    k.frontQuad('glass', 1.22, 0.5, 1.3, 1.5, 2.58);
    k.rbox('rubber', 0.5, 0.14, 0.5, 0.9, 1.45, 0.65, 0.04, 1);
    k.rbox('rubber', 0.5, 0.55, 0.1, 0.9, 1.78, 0.42, 0.04, 1);
    k.cyl('dark', 0.16, 0.16, 0.03, 0.9, 1.75, 1.0, 12, -1.0);
    k.box('lampA', 0.2, 0.14, 0.2, 0.9, 2.75, 0.75);
    for (const s of SIDES) {
      k.wheel(s * 0.74, 1.05, 0.34, 0.24, s, 12);
      k.wheel(s * 0.74, -1.05, 0.34, 0.24, s, 12);
      k.box('lampW', 0.2, 0.1, 0.04, s * 0.5, 0.85, 1.72);
    }
  });
  return done(kit, palette({ paint: 0xf2c400 }, 0.55, 0.1));
}

export function spawnBeltLoader(b: WorldBuilder, x: number, z: number, yaw: number, script?: ScriptOpts) {
  return spawnVehicle(b, {
    build: buildBeltLoader,
    x,
    z,
    yaw,
    cz: 0,
    halfLen: 1.9,
    halfWidth: 0.85,
    height: 2.7,
    spec: 'tug',
    label: 'belt loader',
    seat: new THREE.Vector3(0.9, 1.55, 0.65),
    wall: false,
    script,
  });
}

// ================================================================ catering truck
/** Origin at the middle; the cab at the nose (z +3.3), the box behind it (raised at the gate, lowered once Lou drives); 2.3 m wide. */
export function buildCateringTruck(raised = true): THREE.Group {
  const kit = cached(`catering|${raised ? 1 : 0}`, (k) => {
    k.box('dark', 1.9, 0.4, 5.9, 0, 0.7, 0.1); // chassis
    const floor = raised ? 1.9 : 1.05;
    const cy = floor + 1.05;
    // the lift: two crossed pairs of rams between the chassis and the box floor
    for (const s of SIDES) {
      k.box('steel', 0.08, floor - 0.9, 0.08, s * 0.9, (floor + 0.9) / 2, -0.4, 0.55);
      k.box('steel', 0.08, floor - 0.9, 0.08, s * 0.9, (floor + 0.9) / 2, -0.4, -0.55);
      k.box('steel', 0.08, floor - 0.9, 0.08, s * 0.9, (floor + 0.9) / 2, -2.0, 0.55);
      k.box('steel', 0.08, floor - 0.9, 0.08, s * 0.9, (floor + 0.9) / 2, -2.0, -0.55);
    }
    k.rbox('white', 2.3, 2.1, 4.0, 0, cy, -0.8, 0.08, 2); // the box
    k.rbox('band', 2.34, 0.34, 4.04, 0, cy - 0.45, -0.8, 0.03, 1);
    k.box('dark', 2.0, 0.06, 0.02, 0, cy + 0.9, -2.81);
    k.rbox('dark', 1.9, 1.6, 0.05, 0, cy - 0.1, -2.82, 0.02, 1); // the rear door
    for (const s of SIDES) k.box('glass', 0.03, 0.7, 1.1, s * 1.16, cy + 0.3, 0.7);
    k.box('lampA', 0.24, 0.16, 0.24, 0, cy + 1.12, 0.9);
    // the cab: open under the window line
    k.box('dark', 2.0, 0.06, 1.6, 0, 1.0, 2.5);
    k.rbox('white', 2.2, 0.9, 0.14, 0, 1.4, 3.28, 0.05, 1);
    for (const px of [-1.04, 1.04]) for (const pz of [1.8, 3.1]) k.box('dark', 0.07, 1.3, 0.07, px, 1.75, pz);
    for (const s of SIDES) k.rbox('white', 0.08, 0.55, 1.4, s * 1.08, 1.3, 2.45, 0.02, 1);
    k.rbox('white', 2.25, 0.1, 1.7, 0, 2.48, 2.5, 0.04, 1);
    k.frontQuad('glass', 3.26, -1.0, 1.0, 1.9, 2.42);
    k.rbox('rubber', 0.55, 0.15, 0.55, 0.5, 1.2, 2.35, 0.04, 1);
    k.rbox('rubber', 0.55, 0.7, 0.12, 0.5, 1.62, 2.05, 0.04, 1);
    k.cyl('dark', 0.19, 0.19, 0.03, 0.5, 1.6, 2.9, 12, -1.0);
    for (const s of SIDES) {
      k.box('lampW', 0.24, 0.12, 0.04, s * 0.85, 1.1, 3.36);
      k.box('lampR', 0.2, 0.1, 0.04, s * 0.8, 0.9, -2.98);
      k.wheel(s * 1.0, 2.5, 0.5, 0.35, s);
      k.wheel(s * 1.0, -1.7, 0.5, 0.35, s);
    }
    k.rbox('dark', 2.2, 0.25, 0.3, 0, 0.62, 3.38, 0.04, 1);
  });
  return done(kit, palette({ white: 0xf4f4f2, band: 0x1d4a8a }, 0.45, 0.1));
}

/** At the gate the box is raised to the aircraft's door; the moment Lou takes it, it drops to travelling height. */
export function spawnCateringTruck(b: WorldBuilder, x: number, z: number, yaw: number, script?: ScriptOpts) {
  return spawnVehicle(b, {
    build: () => buildCateringTruck(true),
    live: () => buildCateringTruck(false),
    x,
    z,
    yaw,
    cz: 0.2,
    halfLen: 3.5,
    halfWidth: 1.2,
    height: 4.1,
    spec: 'truck',
    label: 'catering truck',
    seat: new THREE.Vector3(0.5, 1.35, 2.35),
    script,
  });
}
