// The sightseeing flight on `?map=real`: Gate A20 upstairs in Terminal 1, seven minutes over the Strip and downtown, back to the baggage claim. The way it goes is
// flightPath.ts and the jet is stripJet.ts; this is the ride. Fetched when Lou first comes near the terminal (streets.ts), and not part of a district: the airport
// is put away while he is over Fremont Street.
import * as THREE from 'three';
import { BAGGAGE_AT, FLIGHT_GATE } from '../districts/airportHallFacts.ts';
import type { Rideable, RideView } from '../rides';
import { bus, type Loop } from '../sound/bus';
import { viewer, type WorldBuilder } from '../world/builder';
import { FLIGHT, FLIGHT_S, flightAt, newPose, type Phase } from './flightPath.ts';
import { REAL_PLACES } from './places.ts';
import { buildStripJet, SEAT } from './stripJet.ts';

/** What the captain points out, by the place it is at (places.ts). */
const SIGHTS: Record<string, string> = {
  sign: 'the Welcome to Las Vegas sign', mandalay: 'Mandalay Bay', luxor: 'the Luxor pyramid', excalibur: 'Excalibur', nyny: 'New York-New York', mgm: 'the MGM Grand', parkmgm: 'Park MGM', cosmopolitan: 'the Cosmopolitan',
  paris: 'the Eiffel Tower at Paris', bellagio: 'the Bellagio fountains', caesars: 'Caesars Palace', flamingo: 'the Flamingo', linq: 'the High Roller', sphere: 'the Sphere', venetian: 'the Venetian', treasureisland: 'Treasure Island',
  wynn: 'the Wynn and Encore', resortsworld: 'Resorts World', circus: 'Circus Circus', fontainebleau: 'the Fontainebleau', sahara: 'the Sahara', strat: 'the Strat, 1,149 feet of it', fremont: 'Fremont Street',
};
const SAYS: Record<Phase, string> = {
  doors: 'Doors closing. Tray table up, tail in',
  pushback: 'Pushing back from Gate A20',
  hold: 'Lined up on runway 19 Left',
  takeoff: 'Taking off to the south',
  climb: 'Climbing, then a right turn for the Strip',
  strip: 'North along the Strip',
  downtown: 'Once around downtown',
  return: 'Back down the other side',
  final: 'Cleared to land on runway 19 Right',
  landing: 'Touchdown. Welcome to Las Vegas, again',
  over: 'Taxiing in',
};
const mmss = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function addStripFlight(b: WorldBuilder): void {
  const jet = buildStripJet();
  b.scene.add(jet.group);
  const p = newPose();
  /** Seconds into the flight, or -1 at the gate. */
  let s = -1;
  let inside = false;
  let sight = '';
  let sightFor = 0;
  let round = 0.35;
  const seat = new THREE.Vector3();
  const look = new THREE.Vector3();
  const seen: RideView = { yaw: 0, pitch: 0, dist: 1, free: true, rigid: true };
  const [gx, gz] = [BAGGAGE_AT[0] + FLIGHT_GATE.x, BAGGAGE_AT[1] + FLIGHT_GATE.z];

  const lookOut = (): void => {
    let best = Infinity;
    let name = '';
    for (const q of REAL_PLACES) {
      const says = SIGHTS[q.id];
      if (!says) continue;
      const [dx, dz] = [q.lou[0] - p.x, q.lou[1] - p.z];
      const ahead = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw);
      const right = -dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw);
      if (ahead < -300 || ahead > 800 || right < 60 || right > 2600) continue;
      const far = Math.abs(ahead - 250) + right * 0.3;
      if (far < best) [best, name] = [far, says];
    }
    sight = name;
  };

  // ---- what it sounds like: the air over the hull, the engines, their whine; quiet as soon as the game stops
  let hum: Array<{ loop: Loop; level: number; engine: boolean }> = [];
  let heard = 0;
  const sound = (): void => {
    heard = performance.now();
    if (!bus.audible) return;
    if (!hum.length) {
      const want = [['cabin', 0.16, false], ['wind', 0.1, false], ['idle', 0.16, true], ['whine', 0.05, true]] as const;
      const bufs = want.map(([k]) => bus.loopBuffer(k));
      if (bufs.some((q) => !q)) return; // still being drawn
      want.forEach(([, level, engine], i) => {
        const loop = bus.loop(bufs[i], { channel: 'sfx' });
        if (loop) hum.push({ loop, level, engine });
      });
      const watch = window.setInterval(() => {
        if (!hum.length) return window.clearInterval(watch);
        if (performance.now() - heard > 350) for (const h of hum) h.loop.set(0, 0.08);
      }, 200);
    }
    const air = Math.min(1, p.speed / FLIGHT.cruise);
    for (const h of hum) {
      h.loop.set(h.level * (h.engine ? 0.25 + p.thrust : 0.15 + air) * (inside ? 0.7 : 1) * (1 - p.dark * 0.7), 0.25);
      if (h.engine) h.loop.rate(0.7 + p.thrust * 0.75, 0.4);
    }
  };
  const quiet = (): void => {
    for (const h of hum) h.loop.stop(0.8);
    hum = [];
  };

  const home = { name: 'Terminal 1', x: BAGGAGE_AT[0] - 7, z: BAGGAGE_AT[1] - 2.2, room: 'inside-t1-baggage' };
  const ride: Rideable & { seek(to: number): void } = {
    /** For the checks: jump to this second of it. */
    seek: (to) => {
      s = to;
    },
    id: 'strip-flight',
    kind: 'seat',
    label: 'the 7:11 over Las Vegas',
    boardRadius: 1.9,
    boardPoint: (out) => out.set(gx, FLIGHT_GATE.y, gz),
    seat: (out) => out.copy(seat),
    yaw: () => p.yaw - Math.PI / 2, // at the window
    exitPoint: (out) => out.set(gx - 0.6, FLIGHT_GATE.y + 0.2, gz),
    canBoard: () => ({ ok: true }),
    onBoard: () => {
      s = 0;
      inside = false;
      sight = '';
      round = 0.35;
      step(0);
    },
    onExit: () => {
      s = -1;
      quiet();
    },
    // seat belts on from the push back until it is down again
    canExit: () => (s < FLIGHT.doors ? { ok: true } : { ok: false, reason: 'The seat belt sign is on. [C] skips to the landing.' }),
    wantsExit: () => s >= FLIGHT_S,
    skipTo: () => (s < 0 ? null : home),
    endsAt: () => home,
    dark: () => (s < 0 ? 0 : p.dark),
    swapView: () => {
      inside = !inside;
      return inside ? 'Window seat. [F] goes back outside.' : 'Outside view. [F] goes back to the window.';
    },
    boardMessage: 'Lou Air flight 711, now boarding all cats.',
    boardPrompt: `Press [G] to fly over the Strip and downtown (${Math.round(FLIGHT_S / 60)} minutes, lands back here)`,
    ridingPrompt: 'Lou Air 711 • [F] window seat or outside • [C] skip to the landing',
    status: () => `${sight && (p.phase === 'strip' || p.phase === 'downtown' || p.phase === 'return') ? `On the right: ${sight}` : SAYS[p.phase]} • ${mmss(Math.max(0, FLIGHT_S - s))}`,
    exitMessage: () => 'Thanks for flying Lou Air. Your bag is on belt nobody knows.',
    view: () => {
      if (inside) {
        // over his ears from the seat beside him, a little towards the wing
        seen.yaw = p.yaw + 1.2;
        seen.pitch = 0.3;
        seen.dist = 0.8;
        look.set(-2.4, 3.62, 8.72).applyEuler(turn).add(jet.group.position);
      } else {
        // behind it; over the Strip, out on the far side, so the Strip is beyond it, and looking past its nose so that it does not stand in the way
        const past = (round - 0.35) / 0.6;
        seen.yaw = p.yaw + Math.PI - round;
        seen.pitch = p.phase === 'final' || p.phase === 'landing' || s < FLIGHT.doors + FLIGHT.push + 40 ? 0.14 : 0.24;
        seen.dist = 40 + 8 * past;
        look.set(p.x - Math.cos(p.yaw) * 6 * past + Math.sin(p.yaw) * 17 * past, p.y + 3.2 + 6 * past, p.z + Math.sin(p.yaw) * 6 * past + Math.cos(p.yaw) * 17 * past);
      }
      seen.look = look;
      return seen;
    },
  };
  b.rideables.push(ride);

  const turn = new THREE.Euler(0, 0, 0, 'YXZ');
  function step(dt: number): void {
    flightAt(Math.max(0, s), p);
    turn.copy(jet.group.rotation);
    seat.set(SEAT[0], SEAT[1], SEAT[2]).applyEuler(turn).add(jet.group.position);
    const side = p.phase === 'strip' || p.phase === 'downtown' || p.phase === 'return' ? 0.95 : 0.35;
    round += (side - round) * Math.min(1, dt * 0.35);
    if ((sightFor -= dt) <= 0) {
      sightFor = 2.5;
      lookOut();
    }
  }
  b.every((dt, t, night) => {
    if (s >= 0) s = Math.min(FLIGHT_S, s + dt);
    flightAt(Math.max(0, s), p);
    jet.group.visible = s >= 0 || Math.hypot(viewer.cam.x - p.x, viewer.cam.z - p.z) < 2600;
    if (!jet.group.visible) return;
    jet.pose(p, dt, t, night, inside && s >= 0);
    step(dt);
    if (s >= 0) sound();
  });
}
