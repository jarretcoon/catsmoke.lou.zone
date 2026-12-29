// Lou takes a helicopter, a private jet or an airliner and flies it (`?map=real`): [G] beside any that stands at the airport (world/parkedAircraft.ts) or where he
// left the last one. How it flies is flyModel.ts; this is what one sees and hears of it, the way in and out, and the bang. Fetched when he first comes near one
// (streets.ts), and not part of a district: the airport is put away while he is over the Strip.
import * as THREE from 'three';
import { LIVERIES, LINER } from '../districts/airliner.ts';
import { FLEETS, HELI, JET } from '../districts/airportAircraft.ts';
import { boxesAt } from '../districts/parkedBoxes.ts';
import type { FlyStep, Rideable, RideView } from '../rides';
import { bus, type Loop } from '../sound/bus';
import type { LoopKind } from '../sound/loops';
import { viewer, type PlatformBox, type WorldBuilder } from '../world/builder';
import { parkedAircraft, takeAircraft } from '../world/parkedAircraft.ts';
import type { AircraftKind, ParkedAircraft } from '../world/parkedAircraft.ts';
import { raisedRoads } from '../world/raisedRoads.ts';
import { aircraftShape } from './aircraftShapes.ts';
import { districtParts } from '../streaming/partCull.ts';
import { DrawnMass } from './drawnMass.ts';
import { HELI_FLY, PLANE_FLY, clearOf, newCraft, passBy, stepCraft } from './flyModel.ts';
import type { Craft, Solid } from './flyModel.ts';
import { sky } from './airSpace.ts';

/** What a kind is like from the outside: how near he has to be, the camera's distance and height, the seat, the camera in the cockpit. */
const KINDS: Readonly<Record<AircraftKind, { reach: number; from: number; to: number; dist: number; look: number; seat: readonly [number, number, number]; eye: readonly [number, number, number]; gear: number; side: number }>> = {
  heli: { reach: 3.2, from: -2, to: 2.4, dist: 14.5, look: 3.6, seat: HELI.seat, eye: [0.1, 1.72, 3.2], gear: 0, side: 2.3 },
  jet: { reach: 3.4, from: -8, to: 8, dist: 26, look: 5, seat: JET.seat, eye: [0, -1, 60], gear: JET.gear, side: 2.6 },
  liner: { reach: 5.2, from: -30, to: 3, dist: 52, look: 10, seat: LINER.seat, eye: [0, -1, 60], gear: LINER.gear, side: 4 },
};
const SOUND: Readonly<Record<AircraftKind, ReadonlyArray<readonly [LoopKind, number, 'power' | 'air']>>> = {
  heli: [['rotor', 0.62, 'power'], ['wind', 0.12, 'air']],
  jet: [['idle', 0.2, 'power'], ['whine', 0.09, 'power'], ['wind', 0.16, 'air']],
  liner: [['idle', 0.32, 'power'], ['whine', 0.05, 'power'], ['wind', 0.16, 'air']],
};
const FT = 3.28084;
const MPH = 2.236936;
/** One he left farther than this from him is gone, once there are more than KEEP of them. */
const FORGET_M = 260;
const KEEP = 2;

interface Flown {
  readonly craft: Craft<AircraftKind>;
  readonly paint: number;
  readonly name: string;
  readonly group: THREE.Group;
  readonly rotor?: THREE.Object3D;
  readonly fan?: THREE.Object3D;
  readonly disc?: THREE.Mesh;
  readonly beacon: THREE.Mesh;
  boxes: PlatformBox[];
  /** It stands where he left it. */
  still: boolean;
}

const nameOf = (kind: AircraftKind, paint: number): string => (kind === 'heli' ? `the ${FLEETS[paint].name} helicopter` : kind === 'jet' ? 'the private jet' : `the ${LIVERIES[paint].name} 737`);

/** Fire, then smoke: soft round pictures that grow, rise and go. */
class Blast {
  private readonly bits: Array<{ s: THREE.Sprite; fire: boolean; age: number; life: number; v: THREE.Vector3; size: number }> = [];

  constructor(scene: THREE.Object3D) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, a] of [[0, 1], [0.45, 0.7], [0.75, 0.2], [1, 0]] as const) r.addColorStop(at, `rgba(255,255,255,${a})`);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    for (let i = 0; i < 26; i++) {
      const fire = i % 2 === 0;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, color: fire ? 0xffa040 : 0x2c2a28, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0 }));
      s.scale.setScalar(0.001); // (drawn too small to see, so that its shader is there when it is wanted)
      s.frustumCulled = false;
      s.renderOrder = 6;
      scene.add(s);
      this.bits.push({ s, fire, age: 9, life: 1, v: new THREE.Vector3(), size: 1 });
    }
  }

  at(x: number, y: number, z: number, big: number, vx: number, vz: number): void {
    this.bits.forEach((b, i) => {
      const [u, w] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random())];
      b.s.position.set(x + Math.cos(u) * w * big * 0.5, y + 1 + Math.random() * big * 0.4, z + Math.sin(u) * w * big * 0.5);
      b.v.set(Math.cos(u) * w * 5 + vx * 0.12, 2 + Math.random() * (b.fire ? 7 : 5), Math.sin(u) * w * 5 + vz * 0.12);
      b.age = b.fire ? -Math.random() * 0.15 : -0.15 - Math.random() * 0.5;
      b.life = b.fire ? 0.7 + Math.random() * 0.6 : 2.4 + Math.random() * 1.8;
      b.size = big * (b.fire ? 0.5 : 0.65) * (0.7 + Math.random() * 0.6);
      (b.s.material as THREE.SpriteMaterial).rotation = i;
    });
  }

  step(dt: number): void {
    for (const b of this.bits) {
      if (b.age >= b.life) continue;
      b.age += dt;
      const m = b.s.material as THREE.SpriteMaterial;
      if (b.age < 0) continue;
      const u = Math.min(1, b.age / b.life);
      b.s.position.addScaledVector(b.v, dt);
      b.v.multiplyScalar(1 - 1.4 * dt);
      b.s.scale.setScalar(b.size * (0.35 + 1.1 * Math.sqrt(u)));
      m.opacity = (b.fire ? 0.95 : 0.62) * (1 - u) * Math.min(1, b.age / 0.06);
      if (b.fire) m.color.setHSL(0.09 * (1 - u) + 0.01, 1, 0.62 - 0.25 * u);
      if (b.age >= b.life) {
        b.s.scale.setScalar(0.001);
        m.opacity = 0;
      }
    }
  }
}

export function addFlying(b: WorldBuilder): void {
  const blast = new Blast(b.scene);
  const beaconShape = new THREE.SphereGeometry(0.13, 8, 6);
  const beaconRed = new THREE.MeshBasicMaterial({ color: 0xff2a1e });
  const left: Flown[] = [];
  let now: Flown | null = null;
  let inside = false;
  let edge = false;
  let wreck: THREE.Vector3 | null = null;

  // ---- the solids near it: a plane is longer than what the game keeps at hand for Lou and the cars; and what is only drawn, higher up (drawnMass.ts)
  let near: Solid[] = [];
  const mass = new DrawnMass();
  /** Reads what stands around where `c` will be in a few seconds. */
  const readAhead = (c: Craft): void => {
    const [x, z] = [c.x + c.vx * 2.5, c.z + c.vz * 2.5];
    if (!mass.step(districtParts.around(x, z, 220), x, z)) return;
    count = -1;
    passBy(c, mass.near(c.x, c.z, 45, c.y - 5, c.y + 20, []));
  };
  // ---- and for Lou himself, when he fell out over a roof or got out on one: what is drawn round him is solid until he is down on the street again
  let roofs: PlatformBox[] = [];
  let aloft = false;
  let roofAge = 0;
  const takeOut = (gone: Set<PlatformBox>): void => {
    if (gone.size) for (let i = b.colliders.length - 1; i >= 0; i--) if (gone.has(b.colliders[i])) b.colliders.splice(i, 1);
  };
  const roofsUnder = (): void => {
    const p = viewer.cat;
    if (now || !aloft) return;
    if (p.y < 4) {
      takeOut(new Set(roofs));
      roofs = [];
      aloft = false;
      if (left.every((f) => f.still)) mass.clear();
      return;
    }
    const more = mass.step(districtParts.around(p.x, p.z, 60), p.x, p.z);
    if (!more && ++roofAge < 6) return;
    roofAge = 0;
    takeOut(new Set(roofs));
    const real = b.colliders.filter((s) => s.maxX > p.x - 14 && s.minX < p.x + 14 && s.maxZ > p.z - 14 && s.minZ < p.z + 14);
    roofs = [];
    for (const s of mass.near(p.x, p.z, 9, p.y - 30, p.y + 4, [])) {
      const [x, z] = [(s.minX + s.maxX) / 2, (s.minZ + s.maxZ) / 2];
      if (real.some((q) => q.minX < x && q.maxX > x && q.minZ < z && q.maxZ > z && Math.abs(q.topY - s.topY) < 3)) continue; // the game's own floor is there
      roofs.push(b.collider(s.minX, s.maxX, s.minZ, s.maxZ, s.minY, s.topY));
    }
  };
  let [nx, nz, count, age] = [Infinity, Infinity, -1, 0];
  const solids = (c: Craft): Solid[] => {
    if (Math.max(Math.abs(c.x - nx), Math.abs(c.z - nz)) > 25 || count !== b.colliders.length || ++age > 20) {
      [nx, nz, count, age] = [c.x, c.z, b.colliders.length, 0];
      near = b.colliders.filter((s) => s.maxX > nx - 72 && s.minX < nx + 72 && s.maxZ > nz - 72 && s.minZ < nz + 72);
      mass.near(nx, nz, 60, c.y - 40, c.y + 45, near);
    }
    return near;
  };
  const floor = (x: number, z: number, top: number): number => Math.max(0, raisedRoads.floor(x, z, top));

  sky.space = {
    near: (c, lou) => {
      if (lou && !now) {
        if (roofs.length) takeOut(new Set(roofs));
        roofs = [];
        aloft = false;
      }
      readAhead(c);
      return solids(c);
    },
    floor,
    aloft: () => {
      aloft = true;
      roofAge = 99;
    },
    blast: (...at) => blast.at(...at),
  };

  // ---- which one [G] would take
  let [found, foundAt]: [ParkedAircraft | Flown | null, number] = [null, -1];
  const offOf = (kind: AircraftKind, x: number, z: number, yaw: number, scale: number, y = 0): number => {
    const k = KINDS[kind];
    const p = viewer.cat;
    if (Math.abs(p.y - y) > 3) return Infinity;
    const [dx, dz] = [p.x - x, p.z - z];
    const along = Math.min(k.to * scale, Math.max(k.from * scale, dx * Math.sin(yaw) + dz * Math.cos(yaw)));
    return Math.hypot(dx - Math.sin(yaw) * along, dz - Math.cos(yaw) * along) - k.reach;
  };
  /** The nose wheel of one he flew (a parked one is given by it). */
  const noseOf = (c: Craft<AircraftKind>): [number, number] => {
    const g = KINDS[c.kind].gear * c.scale;
    return [c.x - Math.sin(c.yaw) * g, c.z - Math.cos(c.yaw) * g];
  };
  const nearest = (): ParkedAircraft | Flown | null => {
    if (foundAt === frame) return found;
    foundAt = frame;
    found = null;
    let best = 0.01;
    for (const a of parkedAircraft) {
      const d = offOf(a.kind, a.x, a.z, a.yaw, a.scale);
      if (d < best) [best, found] = [d, a];
    }
    for (const f of left) {
      if (!f.still) continue;
      const d = offOf(f.craft.kind, ...noseOf(f.craft), f.craft.yaw, f.craft.scale, f.craft.y);
      if (d < best) [best, found] = [d, f];
    }
    return found;
  };
  let frame = 0;

  const take = (a: ParkedAircraft | Flown): Flown => {
    if ('craft' in a) {
      left.splice(left.indexOf(a), 1);
      takeOut(new Set(a.boxes));
      a.boxes = [];
      a.still = false;
      return a;
    }
    takeAircraft(a);
    const { gear } = KINDS[a.kind];
    const craft = newCraft(a.kind, a.x + Math.sin(a.yaw) * gear * a.scale, 0, a.z + Math.cos(a.yaw) * gear * a.scale, a.yaw, a.scale);
    const shape = aircraftShape(a.kind, a.paint);
    const group = new THREE.Group();
    group.rotation.order = 'YXZ';
    group.scale.setScalar(a.scale);
    shape.group.position.z = -gear;
    const beacon = new THREE.Mesh(beaconShape, beaconRed);
    beacon.position.set(0, a.kind === 'heli' ? 4.1 : a.kind === 'jet' ? 6.35 : 5.65, (a.kind === 'heli' ? -7.9 : a.kind === 'jet' ? -9.9 : -11) - gear);
    group.add(shape.group, beacon);
    group.traverse((o) => (o.userData.dynamic = true));
    b.scene.add(group);
    return { craft, paint: a.paint, name: nameOf(a.kind, a.paint), group, rotor: shape.rotor, fan: shape.fan, disc: shape.disc, beacon, boxes: [], still: false };
  };
  const place = (f: Flown): void => {
    const c = f.craft;
    f.group.position.set(c.x, c.y, c.z);
    f.group.rotation.set(c.pitch, c.yaw, c.roll);
  };
  const pose = (f: Flown, dt: number, t: number): void => {
    const c = f.craft;
    place(f);
    f.beacon.visible = c.power > 0.02 && t % 1.1 < 0.12;
    if (f.rotor && c.kind === 'heli') {
      const w = c.power * c.power * 34;
      f.rotor.rotation.y -= w * dt;
      f.fan!.rotation.x += w * 1.7 * dt;
      (f.disc!.material as THREE.MeshBasicMaterial).opacity = Math.max(0, c.power - 0.45) * 0.3;
      f.disc!.visible = c.power > 0.46;
    }
  };
  const remove = (f: Flown): void => {
    b.scene.remove(f.group);
    f.disc && (f.disc.material as THREE.Material).dispose();
  };
  const explode = (f: Flown): void => {
    const c = f.craft;
    blast.at(c.x, c.y, c.z, c.kind === 'heli' ? 9 : c.kind === 'jet' ? 15 : 26, c.vx, c.vz);
    remove(f);
  };

  // ---- what it sounds like; quiet as soon as the game stops
  let hum: Array<{ loop: Loop; level: number; by: 'power' | 'air' }> = [];
  let heard = 0;
  const sound = (c: Craft<AircraftKind>): void => {
    heard = performance.now();
    if (!bus.audible) return;
    if (!hum.length) {
      const want = SOUND[c.kind];
      const bufs = want.map(([k]) => bus.loopBuffer(k));
      if (bufs.some((q) => !q)) return; // still being drawn
      want.forEach(([, level, by], i) => {
        const loop = bus.loop(bufs[i], { channel: 'sfx' });
        if (loop) hum.push({ loop, level, by });
      });
      const watch = window.setInterval(() => {
        if (!hum.length) return window.clearInterval(watch);
        if (performance.now() - heard > 350) for (const h of hum) h.loop.set(0, 0.08);
      }, 200);
    }
    const air = Math.min(1, Math.hypot(c.vx, c.vy, c.vz) / 90);
    for (const h of hum) {
      h.loop.set(h.level * (h.by === 'air' ? air : c.kind === 'heli' ? c.power : 0.25 + 0.75 * c.power) * (inside ? 0.75 : 1), 0.12);
      if (h.by === 'power') h.loop.rate(c.kind === 'heli' ? 0.35 + 0.65 * c.power : 0.7 + 0.75 * c.power, 0.2);
    }
  };
  const quiet = (): void => {
    for (const h of hum) h.loop.stop(0.6);
    hum = [];
  };

  const seat = new THREE.Vector3();
  const look = new THREE.Vector3();
  const low = { at: new THREE.Vector3(), velocity: new THREE.Vector3(), reach: 2 };
  const seen: RideView = { yaw: 0, pitch: 0, dist: 1, rigid: true };
  const local = (f: Flown, p: readonly [number, number, number], out: THREE.Vector3): THREE.Vector3 => {
    f.group.updateMatrixWorld();
    return f.group.localToWorld(out.set(p[0], p[1], p[2] - KINDS[f.craft.kind].gear));
  };

  const ride: Rideable & { place(x: number, z: number, yaw: number, y?: number): void } = {
    /** For the checks: puts it somewhere else. */
    place: (x, z, yaw, y = 0) => {
      if (now) Object.assign(now.craft, { x, z, yaw, y, vx: 0, vz: 0, speed: 0, power: y > 0 ? 1 : 0, ground: y === 0 });
    },
    id: 'aircraft',
    kind: 'aircraft',
    get label() {
      const f = now ?? nearest();
      return !f ? 'an aircraft' : 'craft' in f ? f.name : nameOf(f.kind, f.paint);
    },
    boardRadius: 0.5,
    boardPoint: (out) => (now || nearest() ? out.copy(viewer.cat as THREE.Vector3) : out.set(0, -900, 0)),
    seat: (out) => (now ? local(now, KINDS[now.craft.kind].seat, seat) && out.copy(seat) : out),
    yaw: () => now?.craft.yaw ?? 0,
    exitPoint: (out) => {
      if (wreck) return out.copy(wreck);
      if (!now) return out.copy(viewer.cat as THREE.Vector3);
      const c = now.craft;
      const k = KINDS[c.kind];
      const [s, a] = [k.side * c.scale, (c.kind === 'heli' ? 0.9 : c.kind === 'jet' ? 4.8 - k.gear : -1 - k.gear) * c.scale];
      return out.set(c.x + Math.cos(c.yaw) * s + Math.sin(c.yaw) * a, c.y + (c.ground ? 0.15 : 0.6), c.z - Math.sin(c.yaw) * s + Math.cos(c.yaw) * a);
    },
    pose: 'sit',
    canBoard: () => ({ ok: true }),
    onBoard: () => {
      const a = nearest();
      if (!a) return;
      now = take(a);
      takeOut(new Set(roofs));
      roofs = [];
      foundAt = -1;
      inside = false;
      wreck = null;
      edge = false;
      count = -1;
      clearOf(now.craft, solids(now.craft));
      pose(now, 0, 0);
    },
    onExit: () => {
      quiet();
      aloft = true;
      roofAge = 99;
      if (now) left.push(now);
      now = null;
      foundAt = -1;
    },
    fly: {
      step: (keys, dt): FlyStep => {
        const out: FlyStep = { impact: 0, landed: 0, crashed: false, low: null };
        if (!now) return out;
        const c = now.craft;
        readAhead(c);
        const r = stepCraft(c, keys, dt, solids(c), floor);
        edge = r.edge;
        [out.impact, out.landed, out.crashed] = [r.impact, r.landed, r.crashed];
        if (r.crashed) {
          wreck = new THREE.Vector3(c.x - Math.sin(c.yaw) * 4, c.y + 2, c.z - Math.cos(c.yaw) * 4);
          explode(now);
          now = null;
          return out;
        }
        place(now); // now, and not with the world's next step: the camera goes by where it is, and it hung a frame's flight behind and shook with every frame that took longer
        if (c.y < 2.2 && Math.hypot(c.vx, c.vz) > 3) {
          const f = c.kind === 'heli' ? 0.5 : (c.kind === 'jet' ? 5 : 1) - KINDS[c.kind].gear;
          low.at.set(c.x + Math.sin(c.yaw) * f, c.y, c.z + Math.cos(c.yaw) * f);
          low.velocity.set(c.vx, 0, c.vz);
          low.reach = c.kind === 'liner' ? 2.8 : 2.1;
          out.low = low;
        }
        return out;
      },
    },
    swapView: () => {
      inside = !inside;
      return inside ? (now?.craft.kind === 'heli' ? 'Over his shoulder. [F] goes back outside.' : 'Out of the front windows. [F] goes back outside.') : 'Outside view. [F] goes back in.';
    },
    get boardMessage() {
      if (now?.craft.kind === 'heli') return 'Lou has a helicopter. Hold Space to go up, Shift to come down.';
      return `Lou has ${now?.name ?? 'a plane'}. S backs it off its stand, W is power, Space lifts the nose once it is fast enough.`;
    },
    get boardPrompt() {
      const a = nearest();
      return `Press [G] to take ${a ? ('craft' in a ? a.name : nameOf(a.kind, a.paint)) : 'it'}`;
    },
    get ridingPrompt() {
      return now?.craft.kind === 'heli' ? '[W]/[S] forward/back • [A]/[D] turn • Space up • Shift down • [F] view • [G] get out' : '[W]/[S] power • [A]/[D] turn • Space nose up • Shift nose down • [F] view • [G] get out';
    },
    status: () => {
      if (!now) return '';
      const c = now.craft;
      const says = [`${Math.round((c.y * FT) / 5) * 5} ft`, `${Math.round(Math.abs(c.speed) * MPH)} mph`];
      if (c.kind === 'heli') {
        if (c.power < 0.86) says.push('rotor starting');
      } else {
        const p = PLANE_FLY[c.kind];
        says.push(`power ${Math.round(c.power * 100)}%`);
        if (c.ground && c.way && c.speed < -0.2) says.push(c.way === 'S' ? 'backing up' : c.way === 'W' ? 'far enough: [W] is power' : `far enough: hold [W] and [${c.way}]`);
        else if (c.ground && c.way && c.way !== 'W') says.push(c.way === 'S' ? 'something is in the way: hold [S] to back up' : `something is in the way: hold [${c.way}] to turn`);
        else if (c.ground && c.power > 0.3) says.push(c.speed > p.rotate ? 'hold Space to lift off' : `lifts off at ${Math.round(p.rotate * MPH)} mph`);
        else if (!c.ground && c.speed < p.stall * 1.12) says.push('TOO SLOW: more power');
        else if (!c.ground && c.y < 90 && c.climb < -0.03 && c.speed > p.stall * 1.9) says.push('too fast to land: hold [S]');
      }
      if (c.hurt > 0.04) says.push(`damage ${Math.round(c.hurt * 100)}%`);
      if (edge) says.push('end of the map: turning back');
      return says.join(' • ');
    },
    exitMessage: () => (wreck ? 'That was one of his nine lives.' : 'Lou got out. Somebody will want that back.'),
    view: () => {
      if (!now) return null;
      const c = now.craft;
      const k = KINDS[c.kind];
      const fast = Math.min(1, Math.hypot(c.vx, c.vz) / (c.kind === 'heli' ? HELI_FLY.top : 110));
      seen.yaw = c.yaw + Math.PI;
      if (inside) {
        // in the helicopter past his ear, a little to the middle; in a plane his own eyes, out of the front windows
        local(now, k.eye, look);
        if (c.kind === 'heli') seen.yaw += 0.3;
        seen.dist = c.kind === 'heli' ? 1.6 : -2.6 * c.scale;
        seen.pitch = c.kind === 'heli' ? 0.2 + c.pitch * 0.6 : 0;
        seen.fov = 66;
      } else {
        look.set(c.x, c.y + k.look * c.scale, c.z);
        seen.dist = k.dist * c.scale * (1 + 0.18 * fast);
        seen.pitch = (c.kind === 'heli' ? 0.33 : 0.24) + c.climb * -0.35; // (over its fin)
        seen.fov = 56 + 8 * fast;
      }
      seen.free = inside;
      seen.look = look;
      return seen;
    },
  };
  b.rideables.push(ride);

  b.every((dt, t) => {
    frame++;
    blast.step(dt);
    roofsUnder();
    if (now) {
      pose(now, dt, t);
      sound(now.craft);
    }
    for (let i = left.length - 1; i >= 0; i--) {
      const f = left[i];
      const c = f.craft;
      if (!f.still || c.power > 0) {
        const r = stepCraft(c, { ahead: 0, turn: 0, lift: 0 }, dt, f.still ? [] : mass.near(c.x, c.z, 40, c.y - 40, c.y + 20, b.colliders.filter((s): boolean => s.maxX > c.x - 40 && s.minX < c.x + 40 && s.maxZ > c.z - 40 && s.minZ < c.z + 40) as Solid[]), floor, false);
        if (r.crashed) {
          explode(f);
          left.splice(i, 1);
          continue;
        }
        pose(f, dt, t);
      }
      if (!f.still && c.ground && Math.hypot(c.vx, c.vz) < 0.3) {
        f.still = true;
        for (const [x0, x1, z0, z1, y0, y1] of boxesAt(c.kind, ...noseOf(c), c.yaw, c.scale)) f.boxes.push(b.collider(x0, x1, z0, z1, c.y + y0, c.y + y1, true));
      }
      if (left.length > KEEP && f.still && Math.hypot(viewer.cat.x - c.x, viewer.cat.z - c.z) > FORGET_M) {
        takeOut(new Set(f.boxes));
        remove(f);
        left.splice(i, 1);
      }
    }
  });
}
