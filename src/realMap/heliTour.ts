// The helicopter tour on `?map=real`: [G] beside the Maverick that waits with its rotor turning, seven minutes with a pilot up the Strip, round downtown and back.
// The way it goes is heliTourPath.ts, the helicopter is Lou's own (flying.ts). Fetched when he first comes near the base (streets.ts), and not part of a
// district: the airport is put away while he is over Fremont Street.
import * as THREE from 'three';
import { HELI } from '../districts/airportAircraft.ts';
import type { Rideable, RideView } from '../rides';
import { bus, type Loop } from '../sound/bus';
import { viewer, type WorldBuilder } from '../world/builder';
import { aircraftShape, heliPilot } from './aircraftShapes.ts';
import { TOUR_PAD } from './airportHallFacts.ts';
import { TOUR_S, newTourPose, tourAt } from './heliTourPath.ts';

const mmss = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Where Lou sits: the front seat on the right, the pilot on his left. */
const SEAT = [-HELI.seat[0], HELI.seat[1], HELI.seat[2]] as const;

export function addHeliTour(b: WorldBuilder): void {
  const p = newTourPose();
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const shape = aircraftShape('heli', 0);
  group.add(shape.group);
  // the pilot: white shirt, headset
  const pilot = heliPilot(711, 0xf1f1ee);
  const black = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.5 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1e }));
  beacon.position.set(0, 4.1, -7.9);
  group.add(pilot, beacon);
  // where to stand: a board on two legs beside the pad
  const board = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#14181d';
  g.fillRect(0, 0, 256, 320);
  g.fillStyle = '#c4202a';
  g.fillRect(0, 0, 256, 74);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.font = 'bold 34px sans-serif';
  g.fillText('MAVERICK', 128, 50);
  g.font = 'bold 40px sans-serif';
  g.fillText('VEGAS', 128, 134);
  g.fillText('NIGHTS', 128, 178);
  g.font = '24px sans-serif';
  g.fillText('The Strip and', 128, 222);
  g.fillText('downtown by air', 128, 252);
  g.fillStyle = '#ffd23c';
  g.font = 'bold 26px sans-serif';
  g.fillText('BOARD HERE', 128, 298);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const lit = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 0.6 });
  for (const s of [1, -1]) {
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.95, 0.03), [black, black, black, black, lit, black]);
    face.position.set(0, 0.62, 0.17 * s);
    face.rotation.set(-0.24 * s, s > 0 ? 0 : Math.PI, 0, 'YXZ');
    if (s < 0) face.rotation.set(-0.24, Math.PI, 0, 'YXZ');
    face.castShadow = true;
    board.add(face);
  }
  const [bx, bz] = [TOUR_PAD.x - 0.6, TOUR_PAD.z + 5.4];
  board.position.set(bx, 0, bz);
  b.scene.add(board, group);
  group.traverse((o) => (o.userData.dynamic = true));
  board.traverse((o) => (o.userData.dynamic = true));
  b.collider(bx - 0.4, bx + 0.4, bz - 0.3, bz + 0.3, 0, 1.1, true);
  // its cabin and tail, while it stands there
  const [cos, sin] = [Math.cos(TOUR_PAD.yaw), Math.sin(TOUR_PAD.yaw)];
  const stands = [[-1, 2.6, 1.1], [-7.6, -1, 0.45]].map(([z0, z1, w]) => {
    const xs = [z0 * sin - w * cos, z1 * sin + w * cos, z0 * sin + w * cos, z1 * sin - w * cos];
    const zs = [z0 * cos + w * sin, z1 * cos - w * sin, z0 * cos - w * sin, z1 * cos + w * sin];
    return b.collider(TOUR_PAD.x + Math.min(...xs), TOUR_PAD.x + Math.max(...xs), TOUR_PAD.z + Math.min(...zs), TOUR_PAD.z + Math.max(...zs), 0, 2.7, true);
  });
  const tops = stands.map((c) => c.topY);

  /** Seconds since he got in, or -1 while it waits. */
  let s = -1;
  let inside = false;
  let round = 0.5;
  const seat = new THREE.Vector3();
  const look = new THREE.Vector3();
  const seen: RideView = { yaw: 0, pitch: 0, dist: 1, free: true, rigid: true };

  let hum: Array<{ loop: Loop; level: number; rotor: boolean }> = [];
  let heard = 0;
  const sound = (): void => {
    heard = performance.now();
    if (!bus.audible) return;
    if (!hum.length) {
      const want = [['rotor', 0.5, true], ['wind', 0.1, false]] as const;
      const bufs = want.map(([k]) => bus.loopBuffer(k));
      if (bufs.some((q) => !q)) return; // still being drawn
      want.forEach(([, level, rotor], i) => {
        const loop = bus.loop(bufs[i], { channel: 'sfx' });
        if (loop) hum.push({ loop, level, rotor });
      });
      const watch = window.setInterval(() => {
        if (!hum.length) return window.clearInterval(watch);
        if (performance.now() - heard > 350) for (const h of hum) h.loop.set(0, 0.08);
      }, 200);
    }
    for (const h of hum) {
      h.loop.set(h.level * (h.rotor ? p.power : p.speed / 60) * (inside ? 0.6 : 1), 0.2);
      if (h.rotor) h.loop.rate(0.35 + 0.65 * p.power, 0.3);
    }
  };
  const quiet = (): void => {
    for (const h of hum) h.loop.stop(0.8);
    hum = [];
  };

  const home = { name: 'Maverick Helicopters', x: TOUR_PAD.x, z: TOUR_PAD.z + 3.6, room: 'airport-west' };
  const ride: Rideable & { seek(to: number): void } = {
    /** For the checks: jump to this second of it. */
    seek: (to) => {
      s = to;
    },
    id: 'heli-tour',
    kind: 'seat',
    label: 'the Vegas Nights helicopter tour',
    boardRadius: 3.4,
    boardPoint: (out) => (s < 0 ? out.set(TOUR_PAD.x - 0.8, 0, TOUR_PAD.z + 3.2) : out.set(0, -900, 0)),
    seat: (out) => out.copy(seat),
    yaw: () => p.yaw,
    exitPoint: (out) => out.set(TOUR_PAD.x - 0.8, 0.1, TOUR_PAD.z + 3.6),
    canBoard: () => ({ ok: true }),
    onBoard: () => {
      s = 0;
      inside = false;
      round = 0.5;
      for (const c of stands) c.topY = -5;
      step(0);
    },
    onExit: () => {
      s = -1;
      stands.forEach((c, i) => (c.topY = tops[i]));
      quiet();
    },
    canExit: () => (s < 6 ? { ok: true } : { ok: false, reason: 'Belts stay on until it is down. [C] skips to the landing.' }),
    wantsExit: () => s >= TOUR_S,
    skipTo: () => (s < 0 ? null : home),
    endsAt: () => home,
    swapView: () => {
      inside = !inside;
      return inside ? 'The front seat. [F] goes back outside.' : 'Outside view. [F] goes back to his seat.';
    },
    boardMessage: 'Headset on, belt on, paws off the stick.',
    boardPrompt: `Press [G] for the helicopter tour of the Strip and downtown (${Math.round(TOUR_S / 60)} minutes, lands back here)`,
    ridingPrompt: 'Vegas Nights tour • [F] front seat or outside • [C] skip to the landing',
    status: () => `${p.phase === 'belts' ? 'Belts on. The rotor is winding up' : p.phase === 'up' ? 'Up we go' : p.phase === 'down' || p.phase === 'over' ? 'Setting down' : p.says ? `Pilot: ${p.says}` : 'Vegas by night'} • ${mmss(Math.max(0, TOUR_S - s))}`,
    exitMessage: () => 'Thanks for flying with Maverick. The pilot asks who ate his sandwich.',
    view: () => {
      if (inside) {
        // from behind his right ear, a little towards the pilot: the Strip through the whole front of the glass
        group.updateMatrixWorld();
        group.localToWorld(look.set(0.1, 1.74, 3.2));
        seen.yaw = p.yaw + Math.PI - 0.3;
        seen.pitch = 0.2 + p.pitch * 0.6;
        seen.dist = 1.6;
        seen.fov = 66;
      } else {
        seen.yaw = p.yaw + Math.PI + round;
        seen.pitch = 0.3;
        seen.dist = 17;
        look.set(p.x + Math.sin(p.yaw) * 5, p.y + 3.4, p.z + Math.cos(p.yaw) * 5);
        seen.fov = 58;
      }
      seen.look = look;
      return seen;
    },
  };
  b.rideables.push(ride);

  function step(dt: number): void {
    tourAt(s, p);
    group.position.set(p.x, p.y, p.z);
    group.rotation.set(p.pitch, p.yaw, p.roll);
    const w = p.power * p.power * 34 + (s < 0 ? 2 : 0);
    shape.rotor!.rotation.y -= w * dt;
    shape.fan!.rotation.x += w * 1.7 * dt;
    (shape.disc!.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.power - 0.45) * 0.3;
    shape.disc!.visible = p.power > 0.46;
    group.updateMatrixWorld();
    group.localToWorld(seat.set(SEAT[0], SEAT[1], SEAT[2]));
    // it is seen from the side away from what the pilot talks about least: slowly round and back
    round += (0.55 * Math.sin(s * 0.045) - round) * Math.min(1, dt * 0.4);
  }
  b.every((dt, t, night) => {
    if (s >= 0) s = Math.min(TOUR_S, s + dt);
    group.visible = s >= 0 || Math.hypot(viewer.cam.x - p.x, viewer.cam.z - p.z) < 900;
    board.visible = Math.hypot(viewer.cam.x - bx, viewer.cam.z - bz) < 120;
    if (!group.visible) return;
    lit.emissiveIntensity = 0.12 + 0.6 * night;
    beacon.visible = t % 1.1 < 0.12;
    step(dt);
    if (s >= 0) sound();
  });
}
