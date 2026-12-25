// The airport shuttle on `?map=real`: the white bus between Terminal 1, Terminal 3, the Strip and the Rent-A-Car Center (shuttleStops.ts). It is a
// car of the traffic's own (a car for hire with a slot of its own, world/trafficCalls.ts SHUTTLE), so it keeps its lane, waits at the lights and
// queues like the rest. It comes to the stop Lou is at, stands with him for a while, and takes him to the stop he picks with [Tab]; [C] skips the
// ride, [F] takes the wheel. With nobody on board it goes round its stops while somebody is near to see it.
import * as THREE from 'three';
import type { Rideable } from '../rides';
import { DRIVER } from '../world/airportShuttle';
import { buildShuttleBus } from '../world/shuttleBus';
import { viewer, type WorldBuilder } from '../world/builder';
import { ABOVE_POOLS } from '../world/drawOrder.ts';
import { mat } from '../world/props';
import type { TrafficCar } from '../world/strip';
import { SHUTTLE, trafficCalls, type HireDesk } from '../world/trafficCalls';
import { signBoard } from '../world/westKit';
import { driveWay, type Drive, type Driven } from './shuttleDrive.ts';
import { SHUTTLE_STOPS, type ShuttleStop } from './shuttleStops.ts';

/** It is sent to a stop when Lou is this near it, metres, and drives off the map when he is this far from the bus. */
const CALL_M = 220;
const DROP_M = 800;
/** How long it stands at a stop, seconds; with Lou beside it, at least this much longer. */
const DWELL = 25;
const HOLD = 10;
const UP = new THREE.Vector3(0, 1, 0);
/** What its sign says on the way to each stop. */
const SAYS: Record<ShuttleStop['id'], string> = { t1: 'TERMINAL 1', t3: 'TERMINAL 3', strip: 'THE STRIP', rac: 'RENTAL CARS' };

/** off: not on the road. leaving: on its way with nobody on board. gone: let go, driving off like any car. taken: Lou has the wheel. */
type Phase = 'off' | 'coming' | 'waiting' | 'leaving' | 'riding' | 'dropping' | 'gone' | 'taken';

export function buildShuttle(b: WorldBuilder, cars: TrafficCar[]): void {
  for (const s of SHUTTLE_STOPS) {
    const [x, z, face] = s.pole;
    b.box(x, 0, z, 0.16, 3.2, 0.16, mat(0x5a5e66, 0.5, 0.6), true, false);
    signBoard(b, 'AIRPORT SHUTTLE', '#1f4a8a', '#ffffff', 2.8, 0.7, x, 3.35, z, face, s.name.replace('the ', '').toUpperCase(), 0.08);
    b.zone(`Airport Shuttle Stop • ${s.name}`, x - 5, x + 5, z - 5, z + 5);
  }
  const mesh = buildShuttleBus(SAYS.t1);
  const wheels = mesh.userData.wheels as THREE.Mesh[];
  mesh.traverse((o) => (o.renderOrder = ABOVE_POOLS)); // over the street lamps' glow (drawOrder.ts)
  mesh.rotation.order = 'YXZ';
  mesh.visible = false;
  b.scene.add(mesh);
  const p = mesh.position;

  let phase: Phase = 'off';
  let slot = -1;
  let desk: HireDesk | null = null; // the one its slot is from: with the roads gone and come again there is another
  let at: ShuttleStop = SHUTTLE_STOPS[0]; // where it is going to or stands
  let to: ShuttleStop = SHUTTLE_STOPS[2]; // where it takes him
  let leg: Drive | null = null;
  let t = 0;
  let clock = 0;
  let retryAt = 0;
  let lost = false;
  let msg: string | undefined;

  const car: TrafficCar = {
    mesh, laneX: 0, dir: 1, speed: 0, cruise: 11, halfLen: 4.9, halfWidth: 1.3, axis: 'z', spec: 'bus', label: 'Airport shuttle', empty: true, seatAt: DRIVER.clone(),
    // Lou has taken it and left it behind: it is gone once he is far away
    restoreWhen: (cat) => cat.distanceTo(p) > 340,
    restore: () => {
      car.parked = car.hijacked = false;
      offRoad();
    },
  };

  const offRoad = (): void => {
    phase = 'off';
    slot = -1;
    mesh.visible = false;
    const i = cars.indexOf(car);
    if (i >= 0) cars.splice(i, 1);
    retryAt = clock + 4;
  };
  const letGo = (): void => {
    desk?.letGo(slot);
    phase = 'gone';
  };
  const hired: Driven = { guide: (x, z, hx, hz) => desk!.guide(slot, x, z, hx, hz), toGo: () => desk!.toGo(slot), there: () => desk!.there(slot) };
  const drive = (from: ShuttleStop, dest: ShuttleStop): void => {
    to = dest;
    mesh.userData.says(SAYS[dest.id]);
    leg = driveWay(from, dest);
  };
  /** Where it takes him unless he says otherwise: from the airport to the Strip, else to Terminal 1. */
  const usual = (from: ShuttleStop): ShuttleStop => SHUTTLE_STOPS[from.id === 't1' || from.id === 't3' ? 2 : 0];
  const around = (from: ShuttleStop): ShuttleStop => SHUTTLE_STOPS[(SHUTTLE_STOPS.indexOf(from) + 1) % SHUTTLE_STOPS.length];
  const stopAt = (s: ShuttleStop): void => {
    at = s;
    to = usual(s);
    phase = 'waiting';
    t = 0;
  };
  const away = (): number => Math.hypot(viewer.cat.x - p.x, viewer.cat.z - p.z);

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Tab' || phase !== 'waiting' || away() > 9 || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    do to = SHUTTLE_STOPS[(SHUTTLE_STOPS.indexOf(to) + 1) % SHUTTLE_STOPS.length];
    while (to === at);
  });

  const yaw = (): number => mesh.rotation.y;
  const local = (x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => out.set(x, y, z).applyAxisAngle(UP, yaw()).add(p);
  const door = new THREE.Vector3();
  const ride: Rideable = {
    id: 'airport-shuttle',
    kind: 'seat',
    label: 'the airport shuttle',
    get boardRadius() {
      return phase === 'waiting' ? 5 : 0;
    },
    // anywhere along its curb side
    boardPoint(out) {
      const near = local(-1.6, 0, 2.5, door).distanceTo(viewer.cat) < 5 || local(-1.6, 0, -2, door).distanceTo(viewer.cat) < 4;
      return near ? out.copy(viewer.cat) : local(-1.6, 0, 2.5, out);
    },
    seat: (out) => local(0.8, 1.12, -0.5, out),
    yaw,
    exitPoint: (out) => local(-2.6, 0.3, 2.5, out),
    canBoard: () => (phase === 'waiting' ? { ok: true } : { ok: false, reason: 'The airport shuttle has pulled away.' }),
    onBoard: () => {
      phase = 'riding';
      lost = false;
      drive(at, to);
    },
    onExit: () => {
      msg = lost ? 'The shuttle ran out of road.' : phase === 'dropping' ? `Doors open: ${to.name}.` : undefined;
      if (phase === 'dropping') stopAt(to);
      else if (phase === 'riding') phase = 'leaving'; // he hopped off on the way: it goes on without him
    },
    wantsExit: () => lost || (phase === 'dropping' && t > 0.8),
    exitMessage: () => msg,
    skipTo: () => (phase === 'riding' ? to : null),
    arrive() {
      // he is put down at the other end; this bus drives on and another comes to that stop
      letGo();
      msg = undefined;
    },
    get boardPrompt() {
      return `Press [G] to ride the airport shuttle to ${to.name} (free)  ·  [Tab] another stop`;
    },
    ridingPrompt: 'Riding the airport shuttle (free) • [C] skips the ride • [F] take the wheel • [G] hop off',
    status() {
      if (phase === 'dropping') return `Doors open at ${to.name}`;
      const min = Math.max(1, Math.round((desk && leg ? leg.metresLeft(hired) : 0) / 8 / 60));
      return `Airport shuttle → ${to.name} · about ${min} min`;
    },
    takeWheel: () => (phase === 'riding' || phase === 'waiting' || phase === 'dropping' ? car : null),
    view: () => ({ yaw: yaw() + Math.PI / 2 + 0.5, pitch: 0.22, dist: 7.5 }),
  };
  b.rideables.push(ride);

  b.every((dt) => {
    clock += dt;
    const now = trafficCalls.hire;
    if (slot >= 0) {
      if (car.hijacked || car.parked) {
        if (phase !== 'taken') {
          desk?.taken(slot);
          phase = 'taken';
        }
        return;
      }
      if (now !== desk || !desk?.on(slot)) {
        // off the edge of the loaded roads, or driven out of sight
        const aboard = phase === 'riding' || phase === 'dropping';
        offRoad();
        lost = aboard;
        return;
      }
      car.speed = desk.speed(slot);
      for (const w of wheels) w.rotation.x += (car.speed * dt) / 0.48;
      car.axis = Math.abs(Math.cos(yaw())) > 0.7 ? 'z' : 'x';
      car.dir = (car.axis === 'z' ? Math.cos(yaw()) : Math.sin(yaw())) > 0 ? 1 : -1;
      car.laneX = car.axis === 'z' ? p.x : p.z;
    }
    if (phase === 'off') {
      if (!now || clock < retryAt) return;
      const near = SHUTTLE_STOPS.find((s) => Math.hypot(viewer.cat.x - s.x, viewer.cat.z - s.z) < CALL_M);
      if (!near) return;
      const got = now.send(near.x, near.z, mesh, SHUTTLE);
      if (!got) {
        retryAt = clock + 4;
        return;
      }
      desk = now;
      slot = got.slot;
      at = near;
      phase = 'coming';
      car.parked = car.hijacked = false;
      cars.push(car);
      return;
    }
    t += dt;
    if (phase === 'coming') {
      if (desk!.there(slot)) stopAt(at);
      else if (Math.hypot(viewer.cat.x - at.x, viewer.cat.z - at.z) > DROP_M) letGo();
    } else if (phase === 'waiting') {
      if (away() < 12) t = Math.min(t, DWELL - HOLD);
      if (t > DWELL) {
        phase = 'leaving';
        drive(at, around(at));
      }
    } else if (phase === 'leaving') {
      if (leg!.follow(hired, dt)) stopAt(to);
      else if (away() > DROP_M) letGo();
    } else if (phase === 'riding') {
      if (leg!.follow(hired, dt)) {
        phase = 'dropping';
        t = 0;
      }
    }
  });
}
