import * as THREE from 'three';
import type { KitSpec, Role } from './carKit';

/** The numbers of a body (the fields of vehicles.ts' Spec the kit reads). */
export interface BodyNumbers {
  L: number;
  W: number;
  clear: number;
  nose: number;
  belt: number;
  deck: number;
  roof: number;
  ws0: number;
  ws1: number;
  rw1: number;
  rw0: number;
  wr: number;
  wf: number;
  wb: number;
  tumble: number;
  posts: number[];
  taper: number;
}

/**
 * Cadillac Escalade ESV stretch. Dimensions of the base ESV (5.70 m long, 2.06 m wide, 1.89 m tall, 3.40 m wheelbase) with the
 * stretch put in between the axles, as the Strip's limos have it: a long run of narrow glass and posts behind the front doors.
 * Hood a long flat table, a near-square nose, the tail a straight liftgate, big round arches over 22 inch wheels.
 */
export function limoKit(s: BodyNumbers): KitSpec {
  const hw = s.W / 2;
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const role = (c: THREE.Vector3, n: THREE.Vector3): Role => {
    if (n.y < -0.45) return 'trim';
    if (Math.abs(n.z) < 0.6 && c.y < 0.5) return 'trim'; // the black rocker under the doors
    return 'paint';
  };
  return {
    tub: {
      fz,
      rz,
      top: [[rz, s.deck], [s.ws0, s.belt], [s.ws0 + 0.3, s.belt - 0.004], [fz - 0.7, s.belt - 0.06], [fz, s.nose + 0.03]],
      bot: [[rz, s.clear + 0.05], [rz + 0.5, s.clear + 0.01], [fz - 0.6, s.clear], [fz, s.clear + 0.02]],
      // the fenders swell a little over each wheel, the way the real body's flares do
      half: [[rz, hw - 0.02], [rz + 0.35, hw], [s.wb - 0.45, hw + 0.01], [s.wb, hw + 0.03], [s.wb + 0.45, hw + 0.01], [s.wb + 0.95, hw], [s.wf - 0.95, hw], [s.wf - 0.45, hw + 0.01], [s.wf, hw + 0.03], [s.wf + 0.45, hw + 0.012], [fz - 0.35, hw - 0.01], [fz, hw - 0.04]],
      // the hood is crowned a little more toward its leading edge, and that edge is squarer than the old bubble nose (the real hood's front is a crisp line over the grille)
      crown: [[rz, 0.004], [s.ws0, 0.004], [s.ws0 + 0.5, 0.032], [fz - 0.5, 0.05], [fz, 0.05]],
      rPlan: [0.14, 0.17],
      rTop: [0.065, 0.09],
      rBot: [0.14, 0.11],
      cBot: 0.07,
      cTop: 0.1,
      bulge: 0.012,
      seams: [0.52, 1.05],
      arches: [{ z: s.wf, r: s.wr + 0.085, y: s.wr }, { z: s.wb, r: s.wr + 0.085, y: s.wr }],
      stations: [s.ws0, s.rw0, s.ws0 + 0.3],
      role,
      cabin: { z0: s.rw0 - 0.05, z1: s.ws0 + 0.05, hw: hw - s.tumble - 0.02 },
    },
    green: {
      belt: s.belt,
      roof: s.roof,
      ws0: s.ws0,
      ws1: s.ws1,
      rw0: s.rw0,
      rw1: s.rw1,
      hw: hw - s.tumble,
      taper: s.taper,
      rFront: 0.36,
      rRear: 0.14,
      rRoof: 0.08,
      crown: 0.03,
      sill: 0.06,
      header: 0.07,
      posts: s.posts.map((z) => ({ z, w: 0.1 })),
      rearGlass: true,
      inset: 0.014,
      wall: 0.04,
    },
  };
}

/**
 * Chevrolet Tahoe: a tall flat hood, a raked windscreen, two doors' worth of glass with a B and a C pillar, the squared-off tail with an
 * upright liftgate, black cladding on the sills, 22 inch wheels in round arches.
 */
export function suvKit(s: BodyNumbers): KitSpec {
  const hw = s.W / 2;
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const role = (c: THREE.Vector3, n: THREE.Vector3): Role => {
    if (n.y < -0.45) return 'trim';
    if (Math.abs(n.z) < 0.6 && c.y < s.clear + 0.22) return 'trim'; // the black sill cladding
    return 'paint';
  };
  return {
    tub: {
      fz,
      rz,
      top: [[rz, s.deck], [s.ws0, s.belt], [s.ws0 + 0.3, s.belt - 0.004], [fz - 0.6, s.belt - 0.06], [fz, s.nose + 0.03]],
      bot: [[rz, s.clear + 0.1], [rz + 0.5, s.clear + 0.02], [fz - 0.6, s.clear], [fz, s.clear + 0.04]],
      half: [[rz, hw - 0.04], [rz + 0.35, hw - 0.005], [s.wb - 0.45, hw + 0.005], [s.wb, hw + 0.025], [s.wb + 0.45, hw + 0.005], [s.wb + 0.95, hw], [s.wf - 0.95, hw], [s.wf - 0.45, hw + 0.005], [s.wf, hw + 0.025], [s.wf + 0.45, hw + 0.01], [fz - 0.35, hw - 0.02], [fz, hw - 0.06]],
      crown: [[rz, 0.004], [s.ws0, 0.004], [s.ws0 + 0.5, 0.03], [fz, 0.035]],
      rPlan: [0.2, 0.18],
      rTop: [0.12, 0.1],
      rBot: [0.16, 0.12],
      cBot: 0.07,
      cTop: 0.1,
      bulge: 0.012,
      seams: [0.5, 0.92],
      arches: [{ z: s.wf, r: s.wr + 0.085, y: s.wr }, { z: s.wb, r: s.wr + 0.085, y: s.wr }],
      stations: [s.ws0, s.rw0, s.ws0 + 0.3],
      role,
      cabin: { z0: s.rw0 - 0.05, z1: s.ws0 + 0.05, hw: hw - s.tumble - 0.02 },
    },
    green: {
      belt: s.belt,
      roof: s.roof,
      ws0: s.ws0,
      ws1: s.ws1,
      rw0: s.rw0,
      rw1: s.rw1,
      hw: hw - s.tumble,
      taper: s.taper,
      rFront: 0.3,
      rRear: 0.12,
      rRoof: 0.1,
      crown: 0.03,
      sill: 0.06,
      header: 0.07,
      posts: s.posts.map((z) => ({ z, w: 0.11 })),
      rearGlass: true,
      inset: 0.014,
      wall: 0.04,
    },
  };
}

/**
 * A crew-cab pickup (F-150): the Tahoe's cab and nose, a long bed behind the cab wall (the tub's top steps down to the bed floor there;
 * the rails, liner and tailgate are separate boxes), big round arches, a near-upright cab back.
 */
export function pickupKit(s: BodyNumbers): KitSpec {
  const k = suvKit(s);
  const fz = s.L / 2;
  const rz = -s.L / 2;
  return {
    ...k,
    tub: {
      ...k.tub,
      top: [[rz, s.deck], [s.rw0 - 0.1, s.deck], [s.rw0 - 0.02, s.belt - 0.03], [s.ws0, s.belt], [s.ws0 + 0.3, s.belt - 0.004], [fz - 0.6, s.belt - 0.1], [fz, s.nose + 0.03]],
      crown: [[rz, 0.004], [s.ws0, 0.004], [s.ws0 + 0.5, 0.03], [fz, 0.035]],
      stations: [s.ws0, s.rw0, s.rw0 - 0.1, s.ws0 + 0.3],
      rPlan: [0.2, 0.1],
      rTop: [0.12, 0.05],
      arches: [{ z: s.wf, r: s.wr + 0.06, y: s.wr }, { z: s.wb, r: s.wr + 0.06, y: s.wr }],
    },
    green: { ...k.green, rFront: 0.3, rRear: 0.06, rRoof: 0.1, posts: s.posts.map((z) => ({ z, w: 0.12 })) },
  };
}

/**
 * The box truck's cab: a cab-over, a tall flat face with the screen standing nearly upright, a deck behind it for the box
 * (the box, the rear doors and the tall mirrors are separate boxes in vehicles.ts).
 */
export function truckKit(s: BodyNumbers): KitSpec {
  const k = suvKit(s);
  const fz = s.L / 2;
  const rz = -s.L / 2;
  return {
    ...k,
    tub: {
      ...k.tub,
      top: [[rz, s.deck], [s.rw0 - 0.1, s.deck], [s.rw0 - 0.02, s.belt - 0.02], [s.ws0, s.belt], [s.ws0 + 0.08, s.belt - 0.01], [fz, s.nose + 0.03]],
      crown: [[rz, 0.004], [s.ws0, 0.004], [fz, 0.012]],
      stations: [s.ws0, s.rw0, s.rw0 - 0.1],
      rPlan: [0.14, 0.05],
      rTop: [0.1, 0.05],
      arches: [{ z: s.wf, r: s.wr + 0.07, y: s.wr }, { z: s.wb, r: s.wr + 0.07, y: s.wr }],
    },
    green: { ...k.green, rearGlass: false, rFront: 0.16, rRear: 0.05, rRoof: 0.09, crown: 0.02, posts: [] },
  };
}

/**
 * Las Vegas Yellow Cab: a Toyota Prius v wagon. The sedan's body with the roof carried back to a tall hatch, a longer raked screen, a rounder tail.
 */
export function taxiKit(s: BodyNumbers): KitSpec {
  const k = sedanKit(s);
  return {
    tub: { ...k.tub, rPlan: [0.24, 0.2], rTop: [0.06, 0.1] },
    green: {
      ...k.green,
      rRear: 0.2,
      rRoof: 0.14,
      frontTable: [[s.belt, s.ws0], [s.belt + 0.2, s.ws0 - 0.3], [s.belt + 0.38, s.ws0 - 0.62], [s.roof - 0.02, s.ws1 + 0.03], [s.roof, s.ws1]],
      rearTable: [[s.belt, s.rw0], [s.belt + 0.12, s.rw0 + 0.1], [s.belt + 0.3, s.rw0 + 0.3], [s.belt + 0.45, s.rw0 + 0.55], [s.roof - 0.04, s.rw1 - 0.08], [s.roof, s.rw1]],
    },
  };
}

/**
 * Waymo's Jaguar I-PACE: an electric crossover coupe, 4.68 m long on a 2.99 m wheelbase. A short front overhang, a low nose with a hood that
 * rises to a long raked screen, the roof arching back and falling into a cut-off hatch with a lip spoiler, a black sill swoosh, big black wheels
 * in tight round arches.
 */
export function ipaceKit(s: BodyNumbers): KitSpec {
  const hw = s.W / 2;
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const role = (c: THREE.Vector3, n: THREE.Vector3): Role => {
    if (n.y < -0.45) return 'trim';
    if (Math.abs(n.z) < 0.6 && c.y < s.clear + 0.1) return 'trim'; // the black sill
    return 'paint';
  };
  return {
    tub: {
      fz,
      rz,
      top: [[rz, s.deck - 0.03], [s.rw0 + 0.15, s.deck], [s.posts[0], s.belt + 0.03], [s.ws0, s.belt], [s.ws0 + 0.3, s.belt - 0.004], [fz - 0.55, s.belt - 0.1], [fz, s.nose + 0.02]],
      bot: [[rz, s.clear + 0.08], [rz + 0.4, s.clear + 0.02], [fz - 0.5, s.clear], [fz, s.clear + 0.05]],
      half: [[rz, hw - 0.08], [rz + 0.3, hw - 0.02], [s.wb - 0.4, hw + 0.004], [s.wb, hw + 0.026], [s.wb + 0.4, hw + 0.004], [s.wb + 0.8, hw], [s.wf - 0.8, hw], [s.wf - 0.4, hw + 0.004], [s.wf, hw + 0.026], [s.wf + 0.4, hw + 0.008], [fz - 0.3, hw - 0.04], [fz, hw - 0.12]],
      crown: [[rz, 0.012], [s.rw0, 0.012], [s.ws0, 0.004], [s.ws0 + 0.5, 0.03], [fz, 0.04]],
      rPlan: [0.24, 0.24],
      rTop: [0.08, 0.1],
      rBot: [0.09, 0.12],
      cBot: 0.06,
      cTop: 0.1,
      bulge: 0.016,
      seams: [0.46, 0.8],
      arches: [{ z: s.wf, r: s.wr + 0.04, y: s.wr }, { z: s.wb, r: s.wr + 0.04, y: s.wr }],
      stations: [s.ws0, s.rw0, s.ws0 + 0.3],
      role,
      cabin: { z0: s.rw0 - 0.05, z1: s.ws0 + 0.05, hw: hw - s.tumble - 0.02 },
    },
    green: {
      belt: s.belt,
      roof: s.roof,
      ws0: s.ws0,
      ws1: s.ws1,
      rw0: s.rw0,
      rw1: s.rw1,
      hw: hw - s.tumble,
      taper: s.taper,
      rFront: 0.2,
      rRear: 0.16,
      rRoof: 0.14,
      crown: 0.035,
      sill: 0.05,
      header: 0.06,
      posts: s.posts.map((z) => ({ z, w: 0.1 })),
      frontArc: 0.1,
      // the roof arches over the front seats and falls in one long fastback line to the base of the hatch
      rearTable: [[s.belt, s.rw0], [s.belt + 0.09, s.rw0 + 0.2], [s.belt + 0.22, s.rw0 + 0.62], [s.belt + 0.35, s.rw0 + 1.05], [s.belt + 0.47, s.rw0 + 1.5], [s.roof - 0.015, s.rw1 - 0.1], [s.roof, s.rw1]],
      pillarDark: true,
      rearGlass: true,
      inset: 0.014,
      wall: 0.035,
    },
  };
}

/**
 * The Strip's sports coupé: a low wedge, a cab-forward glasshouse under a short roof that falls in one line to a high tail, wide hips over big arches.
 */
export function sportKit(s: BodyNumbers): KitSpec {
  const k = ipaceKit(s);
  const hw = s.W / 2;
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const run = s.rw1 - s.rw0;
  return {
    tub: {
      ...k.tub,
      top: [[rz, s.deck - 0.04], [s.rw0 + 0.1, s.deck], [s.posts[0], s.belt + 0.03], [s.ws0, s.belt], [s.ws0 + 0.3, s.belt - 0.004], [fz - 0.55, s.belt - 0.1], [fz, s.nose + 0.02]],
      half: [[rz, hw - 0.1], [rz + 0.3, hw - 0.02], [s.wb - 0.4, hw + 0.01], [s.wb, hw + 0.03], [s.wb + 0.4, hw + 0.01], [s.wb + 0.8, hw], [s.wf - 0.8, hw], [s.wf - 0.4, hw + 0.004], [s.wf, hw + 0.026], [s.wf + 0.4, hw + 0.004], [fz - 0.3, hw - 0.05], [fz, hw - 0.14]],
      rPlan: [0.26, 0.26],
      arches: [{ z: s.wf, r: s.wr + 0.04, y: s.wr }, { z: s.wb, r: s.wr + 0.045, y: s.wr }],
    },
    green: {
      ...k.green,
      rFront: 0.22,
      rRear: 0.18,
      rRoof: 0.15,
      sill: 0.04,
      header: 0.05,
      frontArc: 0.12,
      rearTable: [[s.belt, s.rw0], [s.belt + 0.04, s.rw0 + run * 0.1], [s.belt + 0.1, s.rw0 + run * 0.35], [s.belt + 0.19, s.rw0 + run * 0.65], [s.belt + 0.28, s.rw0 + run * 0.88], [s.roof - 0.01, s.rw1 - 0.04], [s.roof, s.rw1]],
    },
  };
}

/**
 * The Zeekr-built Waymo Ojai: a capsule minivan with a short blunt nose, a deeply raked screen, a tall flat roof, a near-vertical tail, big
 * round corners, no B pillar to speak of and a black lower fascia, on dark covered wheels pushed out to the corners.
 */
export function ojaiKit(s: BodyNumbers): KitSpec {
  const hw = s.W / 2;
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const role = (c: THREE.Vector3, n: THREE.Vector3): Role => {
    if (n.y < -0.45) return 'trim';
    if (Math.abs(n.z) < 0.6 && c.y < s.clear + 0.12) return 'trim'; // the sill
    return 'paint';
  };
  return {
    tub: {
      fz,
      rz,
      top: [[rz, s.deck - 0.04], [s.rw0 + 0.1, s.deck], [s.ws0 - 0.2, s.belt], [s.ws0, s.belt], [s.ws0 + 0.2, s.belt - 0.008], [fz - 0.3, s.belt - 0.04], [fz, s.nose]],
      bot: [[rz, s.clear + 0.06], [rz + 0.4, s.clear + 0.02], [fz - 0.5, s.clear], [fz, s.clear + 0.05]],
      half: [[rz, hw - 0.1], [rz + 0.3, hw - 0.02], [s.wb - 0.4, hw + 0.004], [s.wb, hw + 0.02], [s.wb + 0.4, hw + 0.004], [s.wb + 0.8, hw], [s.wf - 0.8, hw], [s.wf - 0.4, hw + 0.004], [s.wf, hw + 0.02], [s.wf + 0.4, hw + 0.004], [fz - 0.3, hw - 0.06], [fz, hw - 0.14]],
      crown: [[rz, 0.01], [s.rw0, 0.01], [s.ws0, 0.004], [fz, 0.02]],
      rPlan: [0.3, 0.32],
      rTop: [0.14, 0.12],
      rBot: [0.12, 0.14],
      cBot: 0.08,
      cTop: 0.12,
      bulge: 0.012,
      seams: [0.5],
      arches: [{ z: s.wf, r: s.wr + 0.05, y: s.wr }, { z: s.wb, r: s.wr + 0.05, y: s.wr }],
      stations: [s.ws0, s.rw0, s.ws0 + 0.2],
      role,
      cabin: { z0: s.rw0 - 0.05, z1: s.ws0 + 0.05, hw: hw - s.tumble - 0.02 },
    },
    green: {
      belt: s.belt,
      roof: s.roof,
      ws0: s.ws0,
      ws1: s.ws1,
      rw0: s.rw0,
      rw1: s.rw1,
      hw: hw - s.tumble,
      taper: s.taper,
      rFront: 0.34,
      rRear: 0.3,
      rRoof: 0.22,
      crown: 0.03,
      sill: 0.05,
      header: 0.06,
      posts: s.posts.map((z, i) => ({ z, w: i === 0 ? 0.06 : 0.09 })),
      frontArc: 0.1,
      pillarDark: true,
      rearGlass: true,
      inset: 0.014,
      wall: 0.035,
    },
  };
}

/**
 * A mid-size four-door sedan (Toyota Camry class): a long low hood, a raked screen, a roof that falls to a short trunk, wide round-cornered
 * ends, 18 inch wheels in round arches.
 */
export function sedanKit(s: BodyNumbers): KitSpec {
  const hw = s.W / 2;
  const fz = s.L / 2;
  const rz = -s.L / 2;
  const role = (c: THREE.Vector3, n: THREE.Vector3): Role => {
    if (n.y < -0.45) return 'trim';
    if (Math.abs(n.z) < 0.6 && c.y < s.clear + 0.09) return 'trim'; // the black rocker
    return 'paint';
  };
  return {
    tub: {
      fz,
      rz,
      top: [[rz, s.deck - 0.04], [s.rw0 + 0.2, s.deck], [s.ws0, s.belt], [s.ws0 + 0.3, s.belt - 0.004], [fz - 0.7, s.belt - 0.07], [fz, s.nose + 0.02]],
      bot: [[rz, s.clear + 0.06], [rz + 0.4, s.clear + 0.02], [fz - 0.5, s.clear], [fz, s.clear + 0.04]],
      half: [[rz, hw - 0.06], [rz + 0.3, hw - 0.01], [s.wb - 0.4, hw + 0.003], [s.wb, hw + 0.018], [s.wb + 0.4, hw + 0.003], [s.wb + 0.8, hw], [s.wf - 0.8, hw], [s.wf - 0.4, hw + 0.003], [s.wf, hw + 0.018], [s.wf + 0.4, hw + 0.006], [fz - 0.3, hw - 0.03], [fz, hw - 0.08]],
      crown: [[rz, 0.012], [s.rw0, 0.012], [s.ws0, 0.004], [s.ws0 + 0.5, 0.025], [fz, 0.03]],
      rPlan: [0.22, 0.26],
      rTop: [0.05, 0.12],
      rBot: [0.08, 0.12],
      cBot: 0.06,
      cTop: 0.1,
      bulge: 0.012,
      seams: [0.46, 0.8],
      arches: [{ z: s.wf, r: s.wr + 0.05, y: s.wr }, { z: s.wb, r: s.wr + 0.05, y: s.wr }],
      stations: [s.ws0, s.rw0, s.ws0 + 0.3],
      role,
      cabin: { z0: s.rw0 - 0.05, z1: s.ws0 + 0.05, hw: hw - s.tumble - 0.02 },
    },
    green: {
      belt: s.belt,
      roof: s.roof,
      ws0: s.ws0,
      ws1: s.ws1,
      rw0: s.rw0,
      rw1: s.rw1,
      hw: hw - s.tumble,
      taper: s.taper,
      rFront: 0.16,
      rRear: 0.14,
      rRoof: 0.12,
      crown: 0.03,
      sill: 0.05,
      header: 0.06,
      posts: s.posts.map((z) => ({ z, w: 0.1 })),
      frontTable: [[s.belt, s.ws0], [s.belt + 0.25, s.ws0 - 0.42], [s.belt + 0.38, s.ws0 - 0.6], [s.roof - 0.02, s.ws1 + 0.03], [s.roof, s.ws1]],
      rearTable: [[s.belt, s.rw0], [s.belt + 0.15, s.rw0 + 0.3], [s.belt + 0.29, s.rw0 + 0.57], [s.belt + 0.38, s.rw0 + 0.74], [s.roof - 0.02, s.rw1 - 0.05], [s.roof, s.rw1]],
      pillarDark: true,
      rearGlass: true,
      inset: 0.014,
      wall: 0.035,
    },
  };
}
