import * as THREE from 'three';
import { BOX_PANELS, Kit, TRAILER_PANELS, V, archPoints, assemble, liveryMat, palette, profile, type Palette } from './truckKit';

/*
 * Shaped trucks: a medium-duty box truck, a tractor-trailer, a front-loading garbage truck, a rollback tow truck, a food truck
 * and a rental-car shuttle. Each is built once per variant as a few merged meshes (see truckKit.ts), so a truck costs about what
 * a car does and statics fold into the shared batches. All face +z with their wheels on y = 0.
 */

const kitCache = new Map<string, Map<string, THREE.BufferGeometry>>();
export function cached(key: string, make: (k: Kit) => void): Map<string, THREE.BufferGeometry> {
  let m = kitCache.get(key);
  if (!m) {
    const k = new Kit();
    make(k);
    m = k.merged();
    kitCache.set(key, m);
  }
  return m;
}
export function done(kit: Map<string, THREE.BufferGeometry>, pal: Palette): THREE.Group {
  pal.livery = liveryMat();
  return assemble(kit, pal);
}

// ================================================================ box truck
export interface BoxTruckOpts {
  /** Paint of the box and of the cab. */
  box?: number;
  cab?: number;
  /** Stripe round the lower box (used when there is no livery). */
  band?: number;
  /** 0..5: a painted-on company name on both sides (BOX_PANELS); omit for the plain striped truck. */
  livery?: number;
  /** The model that stands in once Lou has taken the truck: see-through glass and a hollow cab, so he and the seat show. */
  open?: boolean;
}

/** Overall 9.4 m long (cab front z +5.0, rear bumper z -4.2), 2.5 m wide, 3.9 m high. The box spans z -4.0..2.2. */
export function buildBoxTruck(o: BoxTruckOpts = {}): THREE.Group {
  const li = o.livery ?? -1;
  const open = !!o.open;
  const kit = cached(open ? `box|${li}|open` : `box|${li}`, (k) => {
    // ---- the box: rounded shell, aluminium posts, rails, a roll-up door at the back
    k.rbox('box', 2.5, 2.7, 6.2, 0, 2.55, -0.9, 0.08, 2);
    k.box('dark', 2.3, 0.18, 6.0, 0, 1.1, -0.9); // floor and cross-members
    for (const s of [-1, 1]) {
      k.box('steel', 0.05, 0.1, 6.15, s * 1.262, 1.32, -0.9); // bottom rail
      k.box('steel', 0.05, 0.07, 6.15, s * 1.262, 3.84, -0.9); // top rail
      for (let i = 0; i < 8; i++) k.box('steel', 0.04, 2.45, 0.07, s * 1.262, 2.58, -3.75 + i * 0.82); // posts
    }
    if (li >= 0) {
      for (const s of [-1, 1]) k.sideQuad('livery', s, s * 1.262, -3.4, 1.6, 1.78, 3.38, BOX_PANELS[li]);
    } else {
      k.rbox('band', 2.53, 0.34, 6.23, 0, 1.78, -0.9, 0.02, 1);
    }
    k.frontQuad('steel', 2.208, -1.1, 1.1, 1.3, 3.8); // front wall above the cab, plain
    // rear: roll-up door in its frame
    k.rearQuad('steel', -4.012, -1.1, 1.1, 1.42, 3.78);
    for (let y = 1.52; y < 3.76; y += 0.17) k.box('dark', 2.1, 0.022, 0.025, 0, y, -4.025);
    for (const x of [-1.12, 1.12]) k.box('dark', 0.06, 2.4, 0.04, x, 2.6, -4.02);
    k.box('dark', 2.3, 0.06, 0.04, 0, 3.8, -4.02);
    k.box('chrome', 0.22, 0.05, 0.05, 0, 1.58, -4.045); // pull handle
    // rear bumper (ICC bar), lights, plate, flaps
    k.rbox('dark', 2.42, 0.24, 0.26, 0, 0.78, -4.14, 0.04, 1);
    for (const s of [-1, 1]) {
      k.box('dark', 0.1, 0.4, 0.1, s * 1.0, 0.98, -4.0);
      k.box('lampR', 0.16, 0.46, 0.05, s * 1.15, 1.9, -4.03);
      k.box('lampA', 0.16, 0.1, 0.05, s * 1.15, 1.55, -4.03);
      k.box('lampW', 0.14, 0.09, 0.05, s * 0.9, 1.3, -4.03);
      k.box('rubber', 0.5, 0.45, 0.03, s * 1.08, 0.55, -2.75); // mud flaps
    }
    k.box('plate', 0.5, 0.25, 0.03, 0, 1.18, -4.03);
    // ---- chassis
    for (const s of [-1, 1]) k.box('dark', 0.14, 0.24, 8.3, s * 0.52, 0.97, 0.15);
    k.cylX('dark', 0.13, 2.0, 0, 0.46, -2.0); // rear axle + diff
    k.cylX('dark', 0.1, 2.0, 0, 0.46, 3.8); // front axle
    k.cylZ('steel', 0.3, 1.1, -0.95, 0.8, 0.9, 12); // fuel tank
    k.rbox('dark', 0.5, 0.3, 0.6, 0.95, 0.82, 1.3, 0.04, 1); // battery box
    // ---- wheels: single front, duals behind
    for (const s of [-1, 1]) {
      k.wheel(s * 0.98, 3.8, 0.46, 0.27, s);
      k.wheel(s * 0.8, -2.0, 0.46, 0.27, s);
      k.wheel(s * 1.09, -2.0, 0.46, 0.27, s);
    }
    // ---- cab-over cab: side silhouette with the wheel arch, raked windscreen, rounded edges
    const pts = archPoints(0.62, [{ z: 3.8, r: 0.6 }], 2.3, 4.9);
    pts.push([2.3, 2.62], [4.3, 2.66], [4.74, 2.56], [4.97, 1.62], [5.0, 1.5], [5.0, 0.88], [4.96, 0.7]);
    const SILL = 1.6; // the open cab: belt line and head of the glass
    const HEAD = 2.47;
    if (open) k.cabShell('cab', pts, 2.3, 0.07, SILL, HEAD, { posts: [3.25], cowlFrom: 4.3 });
    else k.add('cab', profile(pts, 2.3, 0.07));
    k.add('cab', profile([[2.24, 2.5], [2.24, 3.55], [3.0, 2.64]], 2.1, 0.03)); // roof air deflector
    // the driver's seat (left side), dash and wheel: Lou sits here when he takes the truck
    const seat = open ? 'seat' : 'dark';
    k.rbox(seat, 0.56, 0.2, 0.56, 0.5, 1.2, 3.5, 0.04, 1);
    k.rbox(seat, 0.54, 0.72, 0.14, 0.5, 1.64, 3.18, 0.04, 1);
    k.rbox('dark', 1.9, 0.34, 0.4, 0, 1.58, 4.7, 0.05, 1);
    k.cyl('dark', 0.2, 0.2, 0.04, 0.5, 1.82, 4.2, 14, -1.0);
    k.box('dark', 0.05, 0.4, 0.05, 0.5, 1.62, 4.38, -0.45);
    // windscreen (two panes), door glass, doors, handles
    const gy = open ? SILL : 1.7;
    const gz = open ? 4.972 : 4.955;
    k.quad('glass', V(-1.0, gy, gz), V(-0.03, gy, gz), V(-0.03, 2.47, 4.765), V(-1.0, 2.47, 4.765));
    k.quad('glass', V(0.03, gy, gz), V(1.0, gy, gz), V(1.0, 2.47, 4.765), V(0.03, 2.47, 4.765));
    k.box('dark', 0.05, 0.85, 0.05, 0, 2.08, 4.86, -0.24);
    for (const s of [-1, 1]) {
      if (!open) {
        k.sideQuad('glass', s, s * 1.158, 2.5, 3.2, 1.72, 2.46);
        k.sideQuad('glass', s, s * 1.158, 3.3, 3.75, 1.9, 2.4); // quarter glass
      }
      k.box('dark', 0.03, 1.55, 0.03, s * 1.156, 1.62, 2.4); // door shut lines
      k.box('dark', 0.03, 1.55, 0.03, s * 1.156, 1.62, 3.26);
      k.box('dark', 0.03, 0.03, 0.9, s * 1.156, 0.9, 2.83);
      k.box('chrome', 0.05, 0.05, 0.2, s * 1.17, 1.5, 2.55); // door handle
      k.box('steel', 0.3, 0.05, 0.55, s * 1.05, 0.62, 2.7); // step
      // mirrors: arm, housing, convex lower mirror
      k.box('dark', 0.42, 0.04, 0.04, s * 1.35, 2.18, 4.62);
      k.rbox('dark', 0.07, 0.5, 0.22, s * 1.6, 2.05, 4.7, 0.02, 1);
      k.box('chrome', 0.04, 0.2, 0.16, s * 1.57, 1.72, 4.9);
      // lamps and face
      k.box('lampW', 0.5, 0.24, 0.05, s * 0.8, 1.2, 4.99);
      k.box('lampA', 0.22, 0.12, 0.05, s * 0.9, 0.93, 5.0);
    }
    k.box('dark', 1.04, 0.42, 0.05, 0, 1.0, 5.0); // grille panel
    for (let i = 0; i < 4; i++) k.box('chrome', 0.96, 0.025, 0.03, 0, 0.86 + i * 0.1, 5.03);
    k.box('chrome', 0.3, 0.1, 0.03, 0, 1.45, 5.0); // badge
    k.rbox('dark', 2.34, 0.22, 0.24, 0, 0.72, 5.02, 0.04, 1);
    k.box('plate', 0.42, 0.2, 0.03, 0, 0.72, 5.15);
    for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) k.box('lampA', 0.1, 0.06, 0.06, x, 2.69, 4.55); // roof markers
  });
  const lp = li >= 0 ? BOX_LIVERY_PAINT[li] : undefined;
  const pal = palette({ box: o.box ?? lp?.box ?? 0xdcdad4, cab: o.cab ?? lp?.cab ?? 0xe6e4de, band: o.band ?? 0xd8352b }, 0.45, 0.12, open);
  return done(kit, pal);
}

/** Box and cab paint that goes with each box-truck livery (BOX_PANELS order). */
export const BOX_LIVERY_PAINT: Array<{ box: number; cab: number }> = [
  { box: 0xf1f1ee, cab: 0xe6e4de },
  { box: 0xfbfaf0, cab: 0x2e7d3a },
  { box: 0x1c1233, cab: 0x1c1233 },
  { box: 0xf6efe0, cab: 0xb3261e },
  { box: 0xe8f4f6, cab: 0x157a8a },
  { box: 0xf7ecd2, cab: 0x7a4a24 },
];

// ================================================================ tractor-trailer
export interface SemiOpts {
  cab?: number;
  trailer?: number;
  /** Sleeper cab (long haul) or a day cab. */
  sleeper?: boolean;
  /** 0..2: painted-on name along the trailer (TRAILER_PANELS); omit for a plain trailer. */
  livery?: number;
  /** A refrigerated trailer: the unit on the nose. */
  reefer?: boolean;
  /** Trailer length in metres (a 53 ft trailer is 16.15). */
  trailerLength?: number;
  /** The whole rig (origin at the fifth wheel), or just the tractor or just the trailer, each with its origin at the fifth wheel (for a rig that articulates). */
  part?: 'rig' | 'tractor' | 'trailer';
  /** The tractor that stands in once Lou has taken the rig: see-through glass and a hollow cab, so he and the seat show. */
  open?: boolean;
}

/**
 * Tractor (day cab / sleeper) coupled to a trailer. The origin is the fifth wheel (kingpin). The tractor reaches z +6.9
 * (sleeper) and the trailer rear z -(trailerLength - 0.9) - 0.2; with the default 53 ft trailer the rig is 22.3 m long.
 * It faces +z; rotate it by Math.PI / 2 to face +x.
 */
export function buildSemi(o: SemiOpts = {}): THREE.Group {
  const sleeper = o.sleeper ?? true;
  const TL = o.trailerLength ?? 16.15;
  const li = o.livery ?? -1;
  const part = o.part ?? 'rig';
  const open = !!o.open && part !== 'trailer';
  const key = `semi|${sleeper ? 1 : 0}|${li}|${o.reefer ? 1 : 0}|${TL}|${part}${open ? '|open' : ''}`;
  const kit = cached(key, (k) => {
    const nose = 0.9;
    const tail = nose - TL;
    const midZ = (nose + tail) / 2;
    if (part !== 'tractor') {
    // ---------------- trailer
    k.rbox('trailer', 2.6, 2.8, TL, 0, 2.65, midZ, 0.05, 1);
    k.box('dark', 2.4, 0.16, TL - 0.4, 0, 1.2, midZ); // floor
    for (const s of [-1, 1]) {
      k.box('steel', 0.05, 0.12, TL - 0.1, s * 1.312, 1.36, midZ); // bottom rail
      k.box('steel', 0.05, 0.06, TL - 0.1, s * 1.312, 4.04, midZ); // top rail
      const n = Math.floor((TL - 0.8) / 0.92);
      for (let i = 0; i <= n; i++) k.box('steel', 0.035, 2.6, 0.09, s * 1.31, 2.7, nose - 0.4 - i * 0.92); // posts
      // aero skirts between the landing gear and the axles
      k.box('trailer', 0.04, 0.5, TL * 0.55, s * 1.2, 0.98, midZ + 0.5);
    }
    if (li >= 0) for (const s of [-1, 1]) k.sideQuad('livery', s, s * 1.318, tail + 0.7, nose - 0.7, 2.2, 3.62, TRAILER_PANELS[li]);
    k.frontQuad('steel', nose + 0.012, -1.2, 1.2, 1.4, 3.95);
    if (o.reefer) {
      k.rbox('steel', 2.3, 1.15, 0.5, 0, 3.4, nose + 0.27, 0.05, 1);
      k.cyl('dark', 0.38, 0.38, 0.05, 0, 3.4, nose + 0.54, 14, Math.PI / 2);
      for (let i = 0; i < 3; i++) k.box('chrome', 0.72, 0.02, 0.02, 0, 3.4 - 0.12 + i * 0.12, nose + 0.58);
      k.rbox('dark', 0.9, 0.35, 0.4, -0.5, 1.0, nose - 1.2, 0.04, 1); // diesel tank
    }
    // rear doors with lock bars and hinges, impact guard, lights
    k.rearQuad('steel', tail - 0.012, -1.2, 1.2, 1.4, 3.95);
    k.box('dark', 0.03, 2.5, 0.04, 0, 2.7, tail - 0.02);
    for (const x of [-0.95, -0.35, 0.35, 0.95]) {
      k.box('chrome', 0.04, 2.3, 0.04, x, 2.7, tail - 0.04);
      k.box('dark', 0.12, 0.06, 0.05, x, 1.65, tail - 0.045);
    }
    for (const s of [-1, 1]) {
      k.box('dark', 0.08, 2.5, 0.06, s * 1.24, 2.7, tail - 0.03); // hinge column
      k.box('lampR', 0.16, 0.5, 0.05, s * 1.12, 1.85, tail - 0.03);
      k.box('lampA', 0.16, 0.1, 0.05, s * 1.12, 1.5, tail - 0.03);
      k.box('lampW', 0.14, 0.09, 0.05, s * 0.85, 1.12, tail - 0.03);
      k.box('dark', 0.1, 0.55, 0.1, s * 0.95, 0.9, tail + 0.05);
    }
    k.rbox('dark', 2.5, 0.24, 0.24, 0, 0.7, tail - 0.18, 0.04, 1); // underride guard
    k.box('plate', 0.5, 0.25, 0.03, 0, 1.1, tail - 0.05);
    // trailer running gear: tandem at the back, landing gear up front
    const ax = [tail + 2.2, tail + 3.5];
    for (const z of ax) {
      k.cylX('dark', 0.1, 2.4, 0, 0.5, z);
      for (const s of [-1, 1]) {
        k.wheel(s * 0.84, z, 0.5, 0.3, s);
        k.wheel(s * 1.17, z, 0.5, 0.3, s);
      }
    }
    for (const s of [-1, 1]) {
      k.box('rubber', 0.55, 0.5, 0.03, s * 1.1, 0.5, ax[0] - 0.8); // mud flaps
      k.box('dark', 0.1, 0.9, 0.1, s * 0.95, 0.8, -1.8); // landing gear legs
      k.box('dark', 0.35, 0.05, 0.25, s * 0.95, 0.36, -1.8);
    }
    k.box('dark', 1.9, 0.1, 0.1, 0, 1.0, -1.8);
    k.box('dark', 0.1, 0.1, 5.0, -0.5, 1.02, ax[0] + 1.2); // slider rails
    k.box('dark', 0.1, 0.1, 5.0, 0.5, 1.02, ax[0] + 1.2);
    }
    if (part !== 'trailer') {
    // ---------------- tractor
    const cabRear = sleeper ? 1.75 : 2.2;
    const cowl = sleeper ? 4.5 : 4.0;
    const steer = sleeper ? 5.6 : 5.0;
    const bumper = sleeper ? 6.85 : 6.25;
    const roofY = sleeper ? 3.7 : 3.38;
    for (const s of [-1, 1]) k.box('dark', 0.2, 0.3, bumper + 2.1, s * 0.5, 0.95, (bumper - 2.4) / 2 - 0.15); // frame rails
    // fifth wheel plate
    k.rbox('dark', 1.4, 0.14, 1.4, 0, 1.2, -0.1, 0.05, 1);
    k.box('dark', 0.3, 0.18, 0.5, 0, 1.13, 0.8);
    // cab and sleeper
    const cabPts: Array<[number, number]> = [[cabRear, 1.12], [cabRear, roofY], [cowl - 0.65, roofY + 0.03], [cowl - 0.28, roofY - 0.15], [cowl + 0.04, 2.34], [cowl + 0.04, 1.12]];
    const SILL = 1.88; // the open cab: belt line, head of the glass and the bulkhead behind the seat
    const HEAD = roofY - 0.22;
    const FROM = cowl - 1.72;
    if (open) k.cabShell('cab', cabPts, 2.5, 0.09, SILL, HEAD, { from: FROM, floor: 1.36, cowlFrom: cowl - 0.45, cowlTop: 2.34 });
    else k.add('cab', profile(cabPts, 2.5, 0.09));
    if (!sleeper) {
      k.add('cab', profile([[cabRear - 0.05, roofY - 0.05], [cabRear - 0.05, roofY + 0.62], [cowl - 0.55, roofY + 0.03]], 2.3, 0.04)); // roof fairing
    } else {
      k.add('cab', profile([[cabRear - 0.04, roofY - 0.05], [cabRear - 0.04, roofY + 0.28], [cowl - 0.7, roofY + 0.04]], 2.3, 0.04));
      for (const s of [-1, 1]) {
        k.box('cab', 0.06, 0.78, 1.0, s * 1.27, 2.3, cabRear + 0.65); // extender fairings
        k.sideQuad(open ? 'tint' : 'glass', s, s * 1.253, cabRear + 0.25, cabRear + 0.95, 2.75, 3.3); // sleeper window
      }
    }
    // the driver's seat (left side), dash and wheel: Lou sits here when he takes the truck
    const seat = open ? 'seat' : 'dark';
    k.rbox(seat, 0.56, 0.2, 0.56, 0.5, 1.46, cowl - 1.2, 0.04, 1);
    k.rbox(seat, 0.54, 0.72, 0.14, 0.5, 1.9, cowl - 1.52, 0.04, 1);
    k.rbox('dark', 1.9, 0.34, 0.42, 0, 2.02, cowl - 0.34, 0.05, 1);
    k.cyl('dark', 0.2, 0.2, 0.04, 0.5, 2.12, cowl - 0.78, 14, -1.0);
    k.box('dark', 0.05, 0.4, 0.05, 0.5, 1.92, cowl - 0.62, -0.45);
    // hood: narrower, sloping down to the grille
    const hood: Array<[number, number]> = [[cowl - 0.04, 1.12], [cowl - 0.04, 2.3], [cowl + 0.9, 2.16], [bumper - 0.4, 1.95], [bumper - 0.12, 1.8], [bumper - 0.04, 1.45], [bumper - 0.04, 1.12]];
    k.add('cab', profile(hood, 2.18, 0.1));
    // windscreen (two panes), side glass, doors, handles, steps
    const gz0 = cowl + 0.0;
    const gz1 = cowl - 0.25;
    const wy = open ? 2.34 : 2.4;
    const wz = gz0 + (open ? 0.045 : 0.02);
    k.quad('glass', V(-1.12, wy, wz), V(-0.03, wy, wz), V(-0.03, roofY - 0.22, gz1 + 0.04), V(-1.12, roofY - 0.22, gz1 + 0.04));
    k.quad('glass', V(0.03, wy, wz), V(1.12, wy, wz), V(1.12, roofY - 0.22, gz1 + 0.04), V(0.03, roofY - 0.22, gz1 + 0.04));
    for (const s of [-1, 1]) {
      const d0 = cowl - 1.6;
      if (!open) k.sideQuad('glass', s, s * 1.258, d0 + 0.1, d0 + 1.35, 2.5, roofY - 0.28);
      k.box('dark', 0.03, 1.9, 0.03, s * 1.256, 2.1, d0 - 0.02);
      k.box('dark', 0.03, 1.9, 0.03, s * 1.256, 2.1, d0 + 1.5);
      k.box('chrome', 0.05, 0.05, 0.22, s * 1.27, 2.15, d0 + 1.2);
      k.box('steel', 0.4, 0.05, 0.6, s * 1.05, 0.72, d0 + 0.8); // cab steps
      k.box('steel', 0.4, 0.05, 0.6, s * 1.05, 1.0, d0 + 0.8);
      // big mirrors on arms
      k.box('dark', 0.55, 0.05, 0.05, s * 1.5, 2.9, cowl - 0.1);
      k.rbox('dark', 0.08, 0.6, 0.24, s * 1.83, 2.78, cowl - 0.05, 0.02, 1);
      k.rbox('dark', 0.07, 0.3, 0.2, s * 1.7, 2.28, cowl + 0.12, 0.02, 1);
      // fuel tank, exhaust stack, battery, air cleaner
      k.cylZ('chrome', 0.42, 1.5, s * 1.2, 0.86, cowl - 0.9, 14);
      k.cyl('chrome', 0.07, 0.07, roofY - 0.3, s * 1.05, (roofY - 0.3) / 2 + 1.2, cabRear - 0.18, 8);
      // headlights, turn lamps, bumper, steer fender
      k.box('lampW', 0.5, 0.26, 0.05, s * 0.86, 1.62, bumper + 0.0);
      k.box('lampA', 0.2, 0.12, 0.05, s * 1.0, 1.28, bumper + 0.0);
      k.box('dark', 0.55, 0.12, 1.5, s * 1.06, 1.22, steer);
      k.box('dark', 0.55, 0.45, 0.1, s * 1.06, 1.1, steer + 0.85); // flare front
      k.box('dark', 0.55, 0.45, 0.1, s * 1.06, 1.1, steer - 0.85);
      k.wheel(s * 0.96, steer, 0.52, 0.32, s);
    }
    k.rbox('dark', 1.0, 0.78, 0.06, 0, 1.55, bumper + 0.01, 0.02, 1); // grille
    for (let i = 0; i < 6; i++) k.box('chrome', 0.9, 0.025, 0.04, 0, 1.25 + i * 0.12, bumper + 0.05);
    k.rbox('dark', 2.4, 0.36, 0.34, 0, 0.74, bumper + 0.06, 0.05, 1); // bumper
    k.box('plate', 0.42, 0.2, 0.03, 0, 0.74, bumper + 0.24);
    k.cylX('dark', 0.12, 2.1, 0, 0.52, steer);
    // drive tandem with duals, mud flaps, air lines
    for (const z of [-0.3, -1.7]) {
      k.cylX('dark', 0.14, 2.3, 0, 0.52, z);
      for (const s of [-1, 1]) {
        k.wheel(s * 0.84, z, 0.52, 0.3, s);
        k.wheel(s * 1.17, z, 0.52, 0.3, s);
      }
    }
    for (const s of [-1, 1]) {
      k.box('rubber', 0.55, 0.5, 0.03, s * 1.1, 0.52, -2.35);
      k.rbox('dark', 0.6, 0.12, 1.9, s * 1.05, 1.18, -1.0, 0.03, 1); // rear fenders
    }
    k.cylX('rubber', 0.045, 1.0, 0, 1.4, -0.65, 6); // air lines
    }
  });
  const pal = palette({ cab: o.cab ?? 0x1f3f7a, trailer: o.trailer ?? 0xf0eeea }, 0.35, 0.3, open);
  pal.trailer = palette({ trailer: o.trailer ?? 0xf0eeea }, 0.5, 0.15).trailer;
  pal.box = pal.trailer;
  return done(kit, pal);
}

