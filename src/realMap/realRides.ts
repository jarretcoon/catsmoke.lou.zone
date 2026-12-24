// Rides from the phone on `?map=real`: a yellow cab, a Waymo or an Uber. The car drives in the traffic on the real lanes (src/streaming/trafficSim.ts `send`,
// `guide`): it comes to the curb by Lou, waits with its flashers on, takes him to the place he looks at ([Tab] picks another), pulls over and lets him out.
// It obeys the lights and queues like everybody else, and any of them can be stolen. The old map's rides are src/rideshare.ts, which hands over to this file.
import * as THREE from 'three';
import { SoundFX } from '../audio';
import { bakeGroup } from '../meshBake';
import type { Rideable, RideView } from '../rides';
import type { RideService as AppService, RideshareApi, RideshareHooks } from '../rideshare';
import { uberFare } from '../travel';
import { RIDE_PLACES } from './ridePlaces.ts';
import { INDOOR_ZONE } from '../world/builder';
import { ABOVE_POOLS } from '../world/drawOrder.ts';
import { car as buildCar } from '../world/props';
import type { TrafficCar } from '../world/strip';
import { trafficCalls } from '../world/trafficCalls';
import { buildRideshareCar, type RideBrand, type RideModel } from '../world/vehicles';

/** The two apps', and the cab, which only this map has. */
type RideService = AppService | 'cab';

export interface RideDriver {
  name: string;
  rating: string;
  lines: string[];
}

const CABBIE: RideDriver = {
  name: 'Ray',
  rating: 'medallion 1187',
  lines: [
    'Meter’s running, chief. Smoke if you got ’em, I didn’t see nothing.',
    'Thirty-one years in this cab. You’re my fourth cat.',
    'They want to put robots out here. Can a robot cuss at that bus?',
    'I could take the tunnel. You want the tunnel? No? Smart cat.',
    'Tip’s not included. I say that to everybody. Mostly to cats.',
  ],
};

/** Metres a second a ride gets along the Strip, its red lights counted. */
const PACE = 4.2;
/** How long a car waits at the curb for him, seconds. */
const WAIT_S = 75;

interface Ride {
  service: RideService;
  desc: string;
  driver: RideDriver | null;
  tc: TrafficCar;
  hazard: THREE.Object3D;
  led: THREE.Object3D | null;
  lidar: THREE.Object3D | null;
  seat: THREE.Vector3;
  rideable: Rideable;
  /** Its slot in the traffic while it is on the road, or -1. */
  slot: number;
}

interface Job {
  ride: Ride;
  phase: 'arriving' | 'waiting' | 'riding' | 'dropping';
  t: number;
  dest: number;
  /** He picked it with [Tab]; otherwise it follows the camera. */
  picked: boolean;
  fare: number;
  far: number;
  statusT: number;
  lineI: number;
}

const NAMES: Record<RideService, string> = { cab: 'cab', waymo: 'Waymo', uber: 'Uber' };
const UP = new THREE.Vector3(0, 1, 0);

export function installRealRides(h: RideshareHooks, drivers: readonly RideDriver[], screen: readonly string[]): RideshareApi {
  const { world, camera, cat } = h;
  const lou = cat.position;
  const tmp = new THREE.Vector3();
  const built = new Map<string, Ride>();
  let job: Job | null = null;
  let clock = 0;
  let last: string | undefined; // what the toast says as he gets out

  const emit = (service: RideService, state: string, eta?: number, label?: string): void => {
    window.dispatchEvent(new CustomEvent('catsmoke:ride-status', { detail: { kind: service, state, etaSeconds: eta === undefined ? undefined : Math.max(0, Math.round(eta)), label } }));
  };
  const etaOf = (j: Job): number => (j.phase === 'arriving' ? (trafficCalls.hire?.eta(j.ride.slot) ?? 0) : (trafficCalls.hire?.toGo(j.ride.slot) ?? 0) / PACE + 3);
  const money = (n: number): string => `$${n.toFixed(2)}`;

  // ---- the cars: built the first time one is sent, and kept
  const FLEET: Array<{ service: RideService; model?: RideModel; brand?: RideBrand; color: number; desc: string; driver?: RideDriver; look?: { skin: number; shirt: number; hair: number } }> = [
    { service: 'cab', color: 0xf4c430, desc: 'yellow cab', driver: CABBIE },
    { service: 'waymo', model: 'ojai', brand: 'waymo', color: 0xf2f3f1, desc: 'white Waymo Ojai' },
    { service: 'waymo', model: 'ipace', brand: 'waymo', color: 0xf2f3f1, desc: 'white Jaguar I-PACE Waymo' },
    { service: 'uber', model: 'sedan', brand: 'uber', color: 0xe9eaec, desc: 'white Toyota Camry', driver: drivers[0], look: { skin: 0xe2ae88, shirt: 0x2e4d7a, hair: 0x3a2a1e } },
    { service: 'uber', model: 'suv', brand: 'uber', color: 0xa7abb2, desc: 'silver Toyota RAV4', driver: drivers[1], look: { skin: 0xc88c64, shirt: 0xc8324a, hair: 0x1c1512 } },
    { service: 'uber', model: 'sedan', brand: 'uber', color: 0x16171b, desc: 'black Tesla Model 3', driver: drivers[2], look: { skin: 0x9b6342, shirt: 0x222222, hair: 0x111111 } },
  ];
  const flashers = (halfLen: number): THREE.Object3D => {
    const g = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: 0xffa01e });
    const b = new THREE.BoxGeometry(0.2, 0.12, 0.06);
    for (const x of [-0.72, 0.72]) for (const z of [-halfLen + 0.02, halfLen - 0.02]) g.add(new THREE.Mesh(b, m).translateX(x).translateY(0.72).translateZ(z));
    return g;
  };
  const make = (i: number): Ride => {
    const key = String(i);
    const had = built.get(key);
    if (had) return had;
    const f = FLEET[i];
    let mesh: THREE.Group;
    let length: number;
    let hazard: THREE.Object3D;
    let led: THREE.Object3D | null = null;
    let lidar: THREE.Object3D | null = null;
    let seat: THREE.Vector3;
    if (f.model && f.brand) {
      const c = buildRideshareCar(f.model, f.brand, f.color, f.look);
      ({ group: mesh, length, hazard, led, lidar, seat } = c);
      bakeGroup(mesh, (m) => !!m.userData.keep);
    } else {
      const c = buildCar('taxi', f.color);
      mesh = c.group;
      length = c.length;
      bakeGroup(mesh);
      hazard = flashers(length / 2);
      hazard.visible = false;
      mesh.add(hazard);
      seat = new THREE.Vector3(-0.42, 0.48, -0.62);
    }
    mesh.rotation.order = 'YXZ';
    mesh.visible = false;
    mesh.traverse((o) => (o.renderOrder = ABOVE_POOLS)); // over the street lamps' glow (drawOrder.ts)
    h.scene.add(mesh);
    const tc: TrafficCar = {
      mesh, laneX: 0, dir: 1, speed: 0, cruise: 11, halfLen: length / 2 + 0.3, axis: 'z', label: f.service === 'cab' ? 'cab' : f.service === 'waymo' ? 'Waymo' : 'Uber', empty: f.service === 'waymo',
      // stolen and left behind: it is gone once he is far away
      restoreWhen: (p) => p.distanceTo(mesh.position) > 340,
      restore: () => {
        tc.parked = tc.hijacked = false;
        offRoad(ride);
      },
    };
    if (f.service === 'cab') {
      tc.kind = 'taxi';
      tc.color = f.color;
    }
    const ride: Ride = { service: f.service, desc: f.desc, driver: f.driver ?? null, tc, hazard, led, lidar, seat, rideable: null as unknown as Rideable, slot: -1 };
    ride.rideable = rideableOf(ride);
    world.rideables.push(ride.rideable);
    built.set(key, ride);
    return ride;
  };
  const offRoad = (r: Ride): void => {
    r.slot = -1;
    r.tc.mesh.visible = false;
    r.hazard.visible = false;
    if (r.led) r.led.visible = false;
    const i = world.trafficVehicles.indexOf(r.tc);
    if (i >= 0) world.trafficVehicles.splice(i, 1);
  };

  // ---- hailing
  const hail = (service: RideService): void => {
    const name = NAMES[service];
    if (job) {
      if (job.phase === 'riding' || job.phase === 'dropping') return emit(service, 'unavailable', undefined, 'You’re already on a ride');
      if (job.ride.service === service) return report();
      end('Switched rides');
    }
    const desk = trafficCalls.hire;
    if (!desk) return emit(service, 'unavailable', undefined, `No ${name}s about right now`);
    if (INDOOR_ZONE.test(world.getZoneName(lou.x, lou.z))) return emit(service, 'unavailable', undefined, 'No roads in here. Head outside');
    if (lou.y > 5) return emit(service, 'unavailable', undefined, 'Head down to the street');
    const free = FLEET.map((f, i) => (f.service === service && !world.trafficVehicles.includes(built.get(String(i))?.tc as TrafficCar) ? i : -1)).filter((i) => i >= 0);
    if (!free.length) return emit(service, 'unavailable', undefined, `No ${name}s free right now`);
    const ride = make(free[Math.floor(Math.random() * free.length)]);
    const got = desk.send(lou.x, lou.z, ride.tc.mesh);
    if (!got) return emit(service, 'unavailable', undefined, 'No car can stop near here. Walk out to the Strip');
    ride.slot = got.slot;
    ride.tc.hijacked = ride.tc.parked = false;
    world.trafficVehicles.push(ride.tc);
    if (ride.led) ride.led.visible = true;
    job = { ride, phase: 'arriving', t: 0, dest: 0, picked: false, fare: 0, far: 0, statusT: 0, lineI: Math.floor(Math.random() * 5) };
    const who = ride.driver ? `${ride.driver.name} (${ride.driver.rating}${service === 'uber' ? '★' : ''}) in a ${ride.desc}` : `a ${ride.desc}, nobody driving`;
    const steps = Math.round(Math.hypot(got.x - lou.x, got.z - lou.z));
    const where = steps < 12 ? 'the curb by you' : `the curb ${steps < 60 ? 'across the sidewalk' : 'up the street'}`;
    emit(service, 'requested', etaOf(job), `${who} → ${where}`);
    h.toast(`${service === 'cab' ? 'Cab' : name} on the way: ${who}. Meet it at ${where} (~${Math.round(etaOf(job))} s).`, 4200);
  };
  window.addEventListener('catsmoke:hail', (e) => {
    const kind = (e as CustomEvent<{ kind?: string }>).detail?.kind;
    hail(kind === 'uber' ? 'uber' : kind === 'cab' ? 'cab' : 'waymo');
  });

  /** The job is over: the car drives off in the traffic. */
  const letGo = (r: Ride): void => {
    if (r.slot >= 0) trafficCalls.hire?.letGo(r.slot);
    r.hazard.visible = false;
    if (r.led) r.led.visible = false;
    job = null;
  };
  const end = (why: string): void => {
    if (!job) return;
    const r = job.ride;
    letGo(r);
    emit(r.service, 'cancelled', undefined, why);
  };
  const report = (): void => {
    if (!job) return;
    const { ride, phase } = job;
    if (phase === 'arriving') emit(ride.service, 'arriving', etaOf(job), 'Coming to the curb by you');
    else if (phase === 'waiting') emit(ride.service, 'arrived', 0, ride.driver ? `${ride.driver.name} is waiting in the ${ride.desc}` : 'Your Waymo is here (the dome says LOU)');
    else if (phase === 'riding') emit(ride.service, 'riding', etaOf(job), `→ ${RIDE_PLACES[job.dest].name}`);
  };

  // ---- where to
  const farFrom = (i: number): number => Math.hypot(RIDE_PLACES[i].x - lou.x, RIDE_PLACES[i].z - lou.z);
  /** The nearest place in the direction the camera looks, at least a few minutes' walk away. */
  const lookedAt = (): number => {
    camera.getWorldDirection(tmp);
    const l = Math.hypot(tmp.x, tmp.z) || 1;
    let best = 0;
    let least = Infinity;
    for (let i = 0; i < RIDE_PLACES.length; i++) {
      const d = farFrom(i);
      if (d < 250) continue;
      const cos = ((RIDE_PLACES[i].x - lou.x) * tmp.x + (RIDE_PLACES[i].z - lou.z) * tmp.z) / (d * l);
      const score = d * (cos > 0.85 ? 1 : 6 - 4 * cos);
      if (score < least) {
        least = score;
        best = i;
      }
    }
    return best;
  };
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Tab' || job?.phase !== 'waiting' || lou.distanceTo(job.ride.tc.mesh.position) > 9) return;
    e.preventDefault();
    do job.dest = (job.dest + 1) % RIDE_PLACES.length;
    while (farFrom(job.dest) < 250);
    job.picked = true;
  });

  // ---- the ride
  function rideableOf(r: Ride): Rideable {
    const mine = (): boolean => job?.ride === r;
    const p = r.tc.mesh.position;
    const yaw = (): number => r.tc.mesh.rotation.y;
    const local = (x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 => out.set(x, y, z).applyAxisAngle(UP, yaw()).add(p);
    return {
      id: `ride-${r.service}-${built.size}`,
      kind: 'rideshare',
      label: r.driver ? `${r.driver.name}’s ${r.service === 'cab' ? 'cab' : 'Uber'}` : 'your Waymo',
      get boardRadius() {
        return mine() && job!.phase === 'waiting' ? 6 : 0;
      },
      boardPoint(out) {
        // the car he stands next to wins over whatever else is near
        return local(-1.3, 0, -0.7, out).distanceTo(lou) < 6 ? out.copy(lou) : out;
      },
      seat: (out) => local(r.seat.x, r.seat.y, r.seat.z, out),
      yaw,
      exitPoint: (out) => local(-2.7, 0.3, 0, out),
      canBoard: () => (mine() && job!.phase === 'waiting' ? { ok: true } : { ok: false, reason: 'That ride isn’t yours.' }),
      onBoard: start,
      skipTo: () => (mine() && job!.phase === 'riding' ? RIDE_PLACES[job!.dest] : null),
      arrive() {
        if (!mine()) return;
        job!.phase = 'dropping'; // as if it stood there: the whole fare
        job!.t = 0;
      },
      onExit: finish,
      exitMessage: () => last,
      wantsExit: () => mine() && job!.phase === 'dropping' && job!.t > 0.6,
      get boardPrompt() {
        if (!mine()) return '';
        return `Press [G] to hop in the back of ${r.driver ? `${r.driver.name}’s ${r.desc}` : 'your Waymo'} → ${RIDE_PLACES[job!.dest].name}  ·  [Tab] another place`;
      },
      ridingPrompt: r.driver ? `Riding with ${r.driver.name} — [C] skip the ride • [G] hop out` : 'Riding in a Waymo, nobody at the wheel — [C] skip the ride • [G] hop out',
      status() {
        if (!mine()) return '';
        const to = RIDE_PLACES[job!.dest].name;
        if (job!.phase === 'dropping') return r.driver ? `${r.driver.name}: “${to}! Watch the door.”` : `Rider screen: “You’ve arrived at ${to}.”`;
        const eta = etaOf(job!);
        const time = eta > 90 ? `about ${Math.round(eta / 60)} min` : `${Math.max(5, Math.round(eta / 5) * 5)} s`;
        const lines = r.driver ? r.driver.lines : screen;
        return `${r.driver?.name ?? 'Rider screen'}: “${lines[job!.lineI % lines.length]}” · ${to} in ${time}`;
      },
      view(): RideView {
        // from the curb side, a little behind: the car and Lou in the back window
        const s = Math.sin(yaw());
        const c = Math.cos(yaw());
        return { yaw: Math.atan2(-c * 0.82 - s * 0.58, s * 0.82 - c * 0.58), pitch: 0.16, dist: 4.8, free: true, fov: 54 };
      },
    } satisfies Rideable;
  }

  function start(): void {
    if (!job) return;
    const { ride } = job;
    const place = RIDE_PLACES[job.dest];
    if (!trafficCalls.hire?.guide(ride.slot, place.x, place.z)) {
      // no way there: he takes him as far as he can see, which is the next light
      job.phase = 'dropping';
      job.t = 0;
      return;
    }
    job.phase = 'riding';
    job.t = 0;
    job.far = trafficCalls.hire.toGo(ride.slot);
    job.fare = ride.service === 'waymo' ? 0 : uberFare(job.far) + (ride.service === 'cab' ? 1.5 : 0);
    ride.hazard.visible = false;
    report();
  }

  function finish(): void {
    if (!job || job.phase === 'arriving' || job.phase === 'waiting') return;
    const { ride, phase, far, fare } = job;
    const place = RIDE_PLACES[job.dest].name;
    const there = phase === 'dropping';
    let label = 'Free. Rides are on Waymo tonight';
    if (ride.service !== 'waymo') {
      const left = trafficCalls.hire?.toGo(ride.slot) ?? 0;
      const due = there ? fare : Math.max(4, Math.round(fare * (1 - left / Math.max(1, far)) * 4) / 4);
      const paid = h.pay(due);
      if (paid > 0) SoundFX.current?.playCash();
      label = paid >= due - 0.001 ? `${money(due)} paid` : `Lou paid ${money(paid)} of ${money(due)} and a hairball`;
      last = there ? `${ride.driver!.name}: “Here we are, ${place}!” ${label}.` : `Lou bailed out early. ${label}.`;
    } else last = there ? `Rider screen: “You’ve arrived at ${place}. Don’t forget your cigarettes.”` : 'Rider screen: “Ending your ride here. Mind the traffic, Lou.”';
    letGo(ride);
    emit(ride.service, 'done', 0, there ? `${place} · ${label}` : `Hopped out early · ${label}`);
  }

  // ---- per frame
  function update(dt: number): void {
    clock += dt;
    const blink = clock % 0.9 < 0.5;
    const desk = trafficCalls.hire;
    for (const r of built.values()) {
      if (r.slot < 0) continue;
      if (r.lidar) r.lidar.rotation.y += dt * 11;
      if (r.tc.hijacked || r.tc.parked) {
        // stolen: it is not in the traffic any more
        desk?.taken(r.slot);
        r.slot = -1;
        r.hazard.visible = false;
        if (r.led) r.led.visible = false;
        if (job?.ride === r) {
          job = null;
          emit(r.service, 'cancelled', undefined, 'Your car got… borrowed');
        }
        continue;
      }
      if (!desk?.on(r.slot)) {
        // it drove off out of sight, or its road is gone
        offRoad(r);
        if (job?.ride === r) {
          const riding = job.phase === 'riding';
          job = null;
          emit(r.service, 'cancelled', undefined, riding ? 'The road ran out' : 'Your car got lost');
        }
        continue;
      }
      const y = r.tc.mesh.rotation.y;
      r.tc.speed = desk.speed(r.slot);
      r.tc.axis = Math.abs(Math.cos(y)) > 0.7 ? 'z' : 'x';
      r.tc.dir = (r.tc.axis === 'z' ? Math.cos(y) : Math.sin(y)) > 0 ? 1 : -1;
      r.tc.laneX = r.tc.axis === 'z' ? r.tc.mesh.position.x : r.tc.mesh.position.z;
    }
    if (!job || !desk) return;
    const { ride } = job;
    const away = lou.distanceTo(ride.tc.mesh.position);
    job.t += dt;
    const there = desk.there(ride.slot);
    if (job.phase === 'arriving') {
      if (there) {
        job.phase = 'waiting';
        job.t = 0;
        report();
        if (ride.driver && away < 60) SoundFX.current?.playHonk();
        h.toast(ride.driver ? `${ride.driver.name} pulled up. Hop in the back with [G].` : 'Your Waymo pulled up (the dome says LOU). Hop in the back with [G].', 3600);
      } else if (away > 1000) return end('Lou wandered off');
    } else if (job.phase === 'waiting') {
      ride.hazard.visible = blink;
      if (!job.picked) job.dest = lookedAt();
      if (job.t > WAIT_S || away > 200) {
        h.toast(ride.driver ? `${ride.driver.name} gave up waiting. No-show!` : 'Your Waymo left. You were a no-show.');
        return end('No-show: the car left');
      }
    } else if (job.phase === 'riding') {
      if (Math.floor(job.t / 9) !== Math.floor((job.t - dt) / 9)) job.lineI++;
      if (there) {
        job.phase = 'dropping';
        job.t = 0;
      }
    } else ride.hazard.visible = blink;
    job.statusT += dt;
    if (job.statusT > 1.5) {
      job.statusT = 0;
      report();
    }
  }

  return {
    update,
    reset: () => {
      job = null;
      for (const r of built.values()) if (r.slot >= 0) offRoad(r);
    },
  };
}
