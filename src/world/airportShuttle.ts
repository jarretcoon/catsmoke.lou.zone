import * as THREE from 'three';
import { bakeGroup } from '../meshBake';
import { viewer, type WorldBuilder } from './builder';
import { basic, mat, mesh, neonSign } from './props';
import { scripts, spawnVehicle } from './rig';
import { signBoard } from './westKit';

/*
 * The airport shuttle. One white bus loops between the Rental Car Center's curb on the Boulevard and Terminal 1's
 * curb, the way the real one does: north from the Rental Car Center to the median gap at Four Seasons Dr, a U-turn,
 * south down the bus lane, a left onto Russell Rd, east into the terminal's landside, west along the curb with a stop
 * under the SHUTTLES pole, out the west end onto Russell Rd (westbound) and back up the Boulevard to the Rental Car
 * Center. It stops at each curb for 14 s with the doors open; [G] at either stop gets Lou on (free), and the bus
 * drops him at the other stop. The clock is the world clock, so every view of it agrees.
 *
 * It is also a real vehicle (rig.ts scripted vehicles, the way the airport crew's tugs are): riding it, [F] takes the wheel and
 * Lou drives it like the Deuce (the 'bus' feel); [G] next to it anywhere else on its loop steals it, moving or not. Once he
 * has taken it the loop lets go of it for good; when he has left it and is far from the airport it goes back to its rounds,
 * at the place the clock has it, out of sight.
 */

type Pt = [number, number];
const BUS_LANE = 9.9; // the Boulevard's outer lane (STRIP.laneCenters[2]): the Deuce's lane, nothing else drives it
const CURB_Z = 830.5; // the terminal's curb lane (the taxi stand sits at 827.5, the raised curb starts at 832)

/** The loop, starting at the Rental Car Center stop and heading north. [x, z] in metres. */
const LOOP: Pt[] = [
  [BUS_LANE, 738], // stop A
  [BUS_LANE, 730],
  [BUS_LANE, 722],
  // the U-turn through the median gap at Four Seasons Dr (a half circle of radius 9.9 about x 0, z 722)
  [8.57, 717.05],
  [4.95, 713.43],
  [0, 712.1],
  [-4.95, 713.43],
  [-8.57, 717.05],
  [-BUS_LANE, 722],
  [-BUS_LANE, 740],
  [-BUS_LANE, 770],
  [-BUS_LANE, 792],
  // the left onto Russell Rd (eastbound)
  [-9.7, 801],
  [-8.0, 808.0],
  [-3.5, 813.3],
  [3.5, 815.6],
  [12, 816],
  [40, 816],
  [80, 816],
  [120, 816],
  [146, 816.2],
  // the right into the landside, then west along the curb lane
  [150.8, 817.6],
  [153.0, 821.5],
  [153.2, 826.2],
  [151.3, 829.6],
  [147, CURB_Z],
  [130, CURB_Z],
  [108, CURB_Z], // stop B (the SHUTTLES pole)
  [90, CURB_Z],
  [78, CURB_Z],
  // out the west end, north onto Russell Rd and left, westbound
  [73.5, 828.4],
  [72.3, 823],
  [72.3, 817.5],
  [69.8, 812.4],
  [64, 809.6],
  [50, 809.3],
  [30, 809.3],
  [21, 809.3],
  // the right up the Boulevard
  [14.5, 807.3],
  [11, 802.5],
  [BUS_LANE, 796],
  [BUS_LANE, 780],
  [BUS_LANE, 760],
  [BUS_LANE, 746],
];
const STOP_A: Pt = [BUS_LANE, 738];
const STOP_B: Pt = [108, CURB_Z];
const DWELL = 14;
const CRUISE = 6.8; // average m/s over a leg, easing in and out of each stop
const EASE_EXTRA = 3;
const LEN = 9.2;
const WID = 2.6;
/** Where the driver sits, in the bus's own frame: behind the driver's wall, y = where a rider's seat top is. */
export const DRIVER = new THREE.Vector3(0.6, 1.12, 3.95);

interface Stop {
  id: 0 | 1;
  name: string;
  /** Where Lou stands to board, and where he is put when he gets off. */
  curb: THREE.Vector3;
}

export function buildBus(night: THREE.MeshStandardMaterial, under = 'HARRY REID T1 • RENTAL CARS', board = 'TERMINAL 1'): THREE.Group {
  const g = new THREE.Group();
  const white = mat(0xf4f4f2, 0.5);
  const blue = mat(0x1f4a8a, 0.5);
  const dark = mat(0x16171a, 0.9);
  const seatM = mat(0x2a3550, 0.8);
  const hw = WID / 2;
  // skirt, floor, roof (the windows between them are glass, so a rider is seen sitting inside)
  g.add(mesh(new THREE.BoxGeometry(WID, 0.5, LEN), white, 0, 0.5, 0, true));
  g.add(mesh(new THREE.BoxGeometry(WID + 0.04, 0.18, LEN + 0.04), blue, 0, 0.5, 0));
  g.add(mesh(new THREE.BoxGeometry(WID - 0.1, 0.06, LEN - 0.2), dark, 0, 0.78, 0));
  g.add(mesh(new THREE.BoxGeometry(WID + 0.04, 0.3, LEN + 0.04), white, 0, 2.62, 0, true));
  g.add(mesh(new THREE.BoxGeometry(WID - 0.5, 0.12, LEN - 1.6), mat(0xd7d9dc, 0.6, 0.3), 0, 2.84, 0));
  // pillars between the windows, a bench down each side, the driver's wall at the front
  for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.08, 1.8, 0.12), white, s * (hw - 0.02), 1.72, k * 1.25));
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.5, 0.32, LEN - 2.8), seatM, s * 0.8, 0.98, -0.5));
  g.add(mesh(new THREE.BoxGeometry(WID - 0.1, 1.8, 0.1), white, 0, 1.72, LEN / 2 - 1.1));
  // the driver's seat and wheel behind the windscreen, on the left (+x) like every car in the game
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.3, 0.5), seatM, DRIVER.x, 0.95, DRIVER.z - 0.05));
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.62, 0.1), seatM, DRIVER.x, 1.4, DRIVER.z - 0.32));
  const wheel = mesh(new THREE.TorusGeometry(0.2, 0.028, 6, 14), dark, DRIVER.x, 1.62, DRIVER.z + 0.5);
  wheel.rotation.x = 0.9; // a bus wheel lies nearly flat, its face turned up toward the driver
  g.add(wheel);
  g.add(mesh(new THREE.BoxGeometry(0.07, 0.55, 0.07), dark, DRIVER.x, 1.28, DRIVER.z + 0.58));
  // wheels
  for (const wz of [-3.1, 3.1]) for (const wx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.3, 0.95, 0.95), dark, wx * (hw - 0.1), 0.48, wz));
  // glass: the side bands and the windscreen
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.4, depthWrite: false });
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.05, 1.7, LEN - 0.3), night, s * (hw + 0.005), 1.72, 0));
  g.add(mesh(new THREE.BoxGeometry(WID - 0.1, 1.5, 0.05), glass, 0, 1.7, LEN / 2 + 0.01));
  // lamps: white at the front, red at the back
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.BoxGeometry(0.35, 0.18, 0.06), basic(0xfff1c4), s * 0.8, 0.72, LEN / 2 + 0.03));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.16, 0.06), basic(0xff2a20), s * 0.9, 0.78, -LEN / 2 - 0.03));
  }
  bakeGroup(g);
  // signs (not baked: they carry their own textures)
  const side = neonSign('AIRPORT SHUTTLE', '#1f4a8a', '#ffffff', 4.6, 0.55, under, 0.05);
  for (const s of [-1, 1]) {
    const m = side.clone();
    m.position.set(s * (hw + 0.06), 0.52, 0.3);
    m.rotation.y = s * (Math.PI / 2);
    g.add(m);
  }
  const front = neonSign(board, '#10243f', '#ffd24d', 2.1, 0.4, undefined, 0.05);
  front.position.set(0, 2.62, LEN / 2 + 0.05);
  g.add(front);
  return g;
}

/** Builds the bus, its two stops and the two rideables. Called from rentalCenter.ts, where the old parked bus stood. */
export function buildAirportShuttle(b: WorldBuilder): void {
  const curve = new THREE.CatmullRomCurve3(
    LOOP.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    'centripetal'
  );
  const total = curve.getLength();
  // where each stop sits on the loop (u in [0, 1), by arc length), found by nearest sample
  const nearestU = (p: Pt): number => {
    let best = 0;
    let bd = Infinity;
    const v = new THREE.Vector3();
    for (let i = 0; i < 4000; i++) {
      curve.getPointAt(i / 4000, v);
      const d = (v.x - p[0]) ** 2 + (v.z - p[1]) ** 2;
      if (d < bd) {
        bd = d;
        best = i / 4000;
      }
    }
    return best;
  };
  const uA = nearestU(STOP_A);
  const uB = nearestU(STOP_B);
  // the loop, re-based so stop A is arc length 0
  const sB = (((uB - uA) % 1) + 1) % 1; // fraction of the loop from A to B
  const lenAB = sB * total;
  const lenBA = (1 - sB) * total;
  const durAB = lenAB / CRUISE + EASE_EXTRA;
  const durBA = lenBA / CRUISE + EASE_EXTRA;
  const cycle = 2 * DWELL + durAB + durBA;

  const night = b.nightGlow(new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.4, depthWrite: false, emissive: 0xffe9b0, emissiveIntensity: 0.4 }), 0.0, 0.9);
  // the bus is a scripted vehicle: the loop below stands it (rig.ts `place`), and Lou can take it
  const car = spawnVehicle(b, {
    build: () => buildBus(night),
    x: STOP_A[0],
    z: STOP_A[1],
    yaw: 0,
    cz: 0,
    halfLen: LEN / 2 + 0.3,
    halfWidth: WID / 2,
    height: 3,
    spec: 'bus',
    label: 'Airport shuttle',
    seat: DRIVER,
    script: { home: new THREE.Vector3(72, 0, 773), far: 520 },
  });
  const sc = scripts.get(car)!;
  // a bus Lou has left goes back to its rounds once he is 300 m from where he left it and from where the clock has it
  // (it vanishes and reappears out of sight, never in view): never sooner, 40 s at the least (driving.ts tickAbandoned)
  car.restoreWhen = (cat) => Math.hypot(cat.x - car.mesh.position.x, cat.z - car.mesh.position.z) > 300 && Math.hypot(cat.x - state.x, cat.z - state.z) > 300;

  const stops: Stop[] = [
    { id: 0, name: 'the Rental Car Center', curb: new THREE.Vector3(14.6, 0.2, 738) },
    { id: 1, name: 'Terminal 1', curb: new THREE.Vector3(108, 0.2, 833.8) },
  ];

  // the bus on the loop at world time t
  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const state = { dwell: 0 as -1 | 0 | 1, eta: [0, 0] as [number, number], x: 0, z: 0, yaw: 0, pitch: 0 };
  const ease = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));
  const at = (t: number): void => {
    let c = ((t % cycle) + cycle) % cycle;
    let frac: number;
    let dwell: -1 | 0 | 1 = -1;
    if (c < DWELL) {
      frac = 0;
      dwell = 0;
    } else if ((c -= DWELL) < durAB) frac = sB * ease(c / durAB);
    else if ((c -= durAB) < DWELL) {
      frac = sB;
      dwell = 1;
    } else {
      c -= DWELL;
      frac = sB + (1 - sB) * ease(c / durBA);
    }
    const u = (uA + frac) % 1;
    curve.getPointAt(u, P);
    curve.getTangentAt(u, T);
    state.dwell = dwell;
    state.x = P.x;
    state.z = P.z;
    state.yaw = Math.atan2(T.x, T.z);
  };
  /** Seconds until the bus is next dwelling at a stop (0 while it is). */
  const etaTo = (stop: 0 | 1, t: number): number => {
    const start = stop === 0 ? 0 : DWELL + durAB; // the cycle second the dwell begins
    const c = ((t % cycle) + cycle) % cycle;
    if (c >= start && c < start + DWELL) return 0;
    return (start - c + cycle) % cycle;
  };

  // check builds: a postcard's "airT" pins the airport clock (airport.ts), and the shuttle follows it, so a view can stand at a stop
  const dev = import.meta.env.DEV || import.meta.env.MODE === 'check';
  const dbg = (): { t: number; shuttle?: unknown } | undefined => (dev ? (window as unknown as { __airport?: { t: number } }).__airport : undefined);
  const hook = dbg();
  if (hook) hook.shuttle = { cycle, atA: 0, atB: DWELL + durAB, dwell: DWELL };
  let clock = 0;
  b.every((dt, t) => {
    const pin = dbg()?.t ?? -1;
    clock = pin >= 0 ? pin : t;
    const px = state.x;
    const pz = state.z;
    at(clock);
    const near = Math.hypot(viewer.cam.x - state.x, viewer.cam.z - state.z) < 420;
    sc.place(state.x, state.z, state.yaw, !near);
    // how fast the loop is moving it, so a bus Lou steals on the move keeps rolling (a pinned clock can jump: that is not speed)
    const v = dt > 0 ? Math.hypot(state.x - px, state.z - pz) / dt : 0;
    if (!sc.taken) car.speed = v < 14 ? v : 0;
  });

  // riding
  let rider: -1 | 0 | 1 = -1; // the stop Lou got on at
  const seatOut = (out: THREE.Vector3): THREE.Vector3 => {
    const s = Math.sin(state.yaw);
    const c = Math.cos(state.yaw);
    // the bench on the bus's +x side, a little aft of the middle: local (0.8, ·, -0.5), turned by the bus's yaw
    return out.set(state.x + 0.8 * c - 0.5 * s, 1.12, state.z - 0.8 * s - 0.5 * c);
  };
  for (const stop of stops) {
    const other = stops[1 - stop.id];
    b.rideables.push({
      id: `airport-shuttle-${stop.id === 0 ? 'rcc' : 't1'}`,
      kind: 'seat',
      label: 'Airport Shuttle',
      boardRadius: 5.2,
      boardPoint: (out) => out.copy(stop.curb),
      seat: seatOut,
      yaw: () => state.yaw,
      exitPoint: (out) => out.copy(rider === 0 ? stops[1].curb : rider === 1 ? stops[0].curb : stop.curb),
      canBoard: () => {
        if (sc.taken) return { ok: false, reason: 'The airport shuttle is off its loop: it goes back to its rounds once Lou is well away from it.' };
        const eta = etaTo(stop.id, clock);
        return eta === 0 ? { ok: true } : { ok: false, reason: `The airport shuttle is out on its loop: back at ${stop.name} in about ${Math.ceil(eta)} s.` };
      },
      onBoard: () => {
        rider = stop.id;
      },
      onExit: () => {
        rider = -1;
      },
      // the doors open at the other stop and the bus holds there: Lou gets off
      wantsExit: () => rider >= 0 && state.dwell === 1 - rider,
      boardPrompt: `Press [G] to ride the airport shuttle to ${other.name} (free)`,
      ridingPrompt: `Riding the airport shuttle to ${other.name} • [F] take the wheel`,
      // [F]: the bus is Lou's now (main.ts lets go of the ride and puts him at the wheel)
      takeWheel: () => (sc.taken || car.hijacked ? null : car),
      exitMessage: () => `Doors open: ${other.name}.`,
      status: () => (state.dwell >= 0 ? `Doors open at ${stops[state.dwell].name}` : `Next stop: ${other.name}`),
      view: () => ({ yaw: state.yaw + Math.PI / 2 + 0.5, pitch: 0.22, dist: 7.5 }),
    });
  }

  // the stop at the Rental Car Center: a sign pole on the sidewalk facing the Strip, and a zone
  b.box(13.2, 0, 735.2, 0.16, 3.2, 0.16, mat(0x5a5e66, 0.5, 0.6), true, false);
  signBoard(b, 'AIRPORT SHUTTLE', '#1f4a8a', '#ffffff', 2.8, 0.7, 13.2, 3.35, 735.2, -Math.PI / 2, 'TERMINAL 1 • EVERY FEW MINUTES', 0.08);
  b.zone('Airport Shuttle Stop • Rental Car Center', 10.5, 20, 733, 743);
}
