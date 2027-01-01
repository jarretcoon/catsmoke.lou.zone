import { doorKeys } from './homes.ts';
import { HOUSE } from './metro/places/louHousePlan.ts';
import * as THREE from 'three';
import { dentCar } from './carDamage';
import { modelOf, type OwnedCar } from './garage.ts';
import type { TrafficCar } from './world/strip';
import { trafficCalls } from './world/trafficCalls';
import { overPools } from './world/drawOrder.ts';
import { buildCar, wearLou } from './world/vehicles';

/** Lou's own cars in the street: each stands where he left it, near him as a real car he can get into, and the valet brings one when he asks. The rules are garage.ts. */
const NEAR = 280;
const FAR = 420;
/** Miles in a metre. */
const MILE = 1 / 1609.34;
/** From the middle of the outer lane to where a car stands at its curb. */
const CURB = 0.75;

export class OwnCars {
  private readonly bodies = new Map<string, TrafficCar>();
  private readonly was = new THREE.Vector3();
  private rode: string | null = null;
  /** Those the repo man moves (realMap/repoMan.ts): his record stays where it stood. */
  private readonly held = new Set<string>();
  /** Those a valet or a dealer left where they are, till he has driven them: nobody writes them a ticket. */
  private readonly valets = new Set<string>();

  constructor(
    private readonly scene: THREE.Scene,
    private readonly traffic: TrafficCar[],
    private readonly cars: () => OwnedCar[]
  ) {}

  /** Whose it is: his record of it, or undefined. */
  of(car: TrafficCar | null | undefined): OwnedCar | undefined {
    return car?.owned ? this.cars().find((c) => c.id === car.owned) : undefined;
  }
  name(car: OwnedCar): string {
    return modelOf(car.model)?.name ?? 'car';
  }

  private build(c: OwnedCar): TrafficCar {
    const kind = modelOf(c.model)!.kind, made = buildCar(kind, c.color), [x, y, z, yaw] = c.at!;
    made.group.position.set(x, y, z);
    made.group.rotation.y = yaw;
    // the dents it had
    for (let i = 0; i < Math.min(4, Math.round(c.damage / 22)); i++) {
      const s = i & 1 ? 1 : -1, end = i < 2 ? 1 : -1;
      dentCar(made.group, { x: s * 0.7, y: 0.6, z: (end * made.length) / 2.1, dx: -s * 0.4, dz: -end * 0.917, s: 0.35 + c.damage / 200 });
    }
    wearLou(made.group);
    overPools(made.group);
    this.scene.add(made.group);
    const car: TrafficCar = { mesh: made.group, laneX: x, dir: 1, speed: 0, cruise: 0, halfLen: made.length / 2 + 0.3, axis: 'z', parked: true, empty: true, kind, color: c.color, dmg: c.damage / 100, owned: c.id };
    this.bodies.set(c.id, car);
    this.traffic.push(car);
    return car;
  }
  private drop(id: string): void {
    const car = this.bodies.get(id);
    if (!car) return;
    this.bodies.delete(id);
    this.held.delete(id);
    this.scene.remove(car.mesh);
    const i = this.traffic.indexOf(car);
    if (i >= 0) this.traffic.splice(i, 1);
  }

  /** The car itself, while it stands near him. */
  body(id: string): TrafficCar | undefined {
    return this.bodies.get(id);
  }
  minded(id: string): boolean {
    return this.valets.has(id);
  }
  /** Somebody else has it now: nobody can get in, and it goes where he takes it. Null when Lou is in it. */
  hold(id: string): TrafficCar | null {
    const body = this.bodies.get(id), i = body && !body.hijacked ? this.traffic.indexOf(body) : -1;
    if (i < 0) return null;
    this.traffic.splice(i, 1);
    this.held.add(id);
    return body!;
  }
  letGo(id: string): void {
    const body = this.bodies.get(id);
    if (this.held.delete(id) && body) this.traffic.push(body);
  }

  /** Every frame: `driven` is the car he is in, if he is in one. */
  tick(cat: THREE.Vector3, driven: TrafficCar | null): void {
    const list = this.cars();
    for (const c of list) {
      const body = this.bodies.get(c.id);
      if (this.held.has(c.id)) continue;
      if (body) {
        const p = body.mesh.position;
        if (body === driven) {
          this.valets.delete(c.id);
          if (this.rode === c.id) c.miles += Math.min(40, Math.hypot(p.x - this.was.x, p.z - this.was.z)) * MILE;
          this.was.copy(p);
        }
        c.damage = Math.round((body.dmg ?? 0) * 100);
        c.at = [Math.round(p.x * 100) / 100, Math.round(Math.max(0, p.y) * 100) / 100, Math.round(p.z * 100) / 100, Math.round(body.mesh.rotation.y * 1000) / 1000];
        if (body !== driven && Math.hypot(p.x - cat.x, p.z - cat.z) > FAR) this.drop(c.id);
      } else if (c.at && Math.hypot(c.at[0] - cat.x, c.at[2] - cat.z) < NEAR) this.build(c);
    }
    this.rode = driven?.owned ?? null;
    // sold, or the bank has it
    for (const [id, body] of this.bodies) {
      if (list.some((c) => c.id === id)) continue;
      if (body === driven) {
        body.owned = undefined; // he is in it: from now on it is just a car he took
        this.bodies.delete(id);
      } else this.drop(id);
    }
  }

  /** The valet brings it: to the curb near him, or beside him where there is none; at his own house under the carport. Returns the spot, or null while he sits in it. */
  bring(id: string, cat: THREE.Vector3, yaw: number, driven: TrafficCar | null): { x: number; z: number; home?: boolean } | null {
    const c = this.cars().find((q) => q.id === id);
    if (!c || (driven && driven.owned === id)) return null;
    const clear = (x: number, z: number): boolean => !this.traffic.some((v) => v.owned !== id && Math.hypot(v.mesh.position.x - x, v.mesh.position.z - z) < v.halfLen + 3);
    let at: { x: number; z: number; yaw: number; home?: boolean } | null = null;
    // at his own house it goes under the carport
    if (doorKeys.has('home-paradise-palms')) for (const [u, v] of HOUSE.bays) {
      const [x, z] = [HOUSE.origin.x + u, HOUSE.origin.z + v];
      // (the bays are side by side: only what stands in one keeps a car out of it)
      const free = !this.traffic.some((v) => v.owned !== id && Math.hypot(v.mesh.position.x - x, v.mesh.position.z - z) < 2.6);
      if (!at && free && Math.hypot(x - cat.x, z - cat.z) < 60) at = { x, z, yaw: 0, home: true };
    }
    if (!at) for (const [dx, dz] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12], [24, 0], [-24, 0], [0, 24], [0, -24]]) {
      const q = trafficCalls.hire?.curb(cat.x + dx, cat.z + dz) ?? null;
      if (q && Math.hypot(q.x - cat.x, q.z - cat.z) < 90 && clear(q.x, q.z)) {
        // (over to the curb, out of the middle of the lane)
        at = { x: q.x - Math.cos(q.yaw) * CURB, z: q.z + Math.sin(q.yaw) * CURB, yaw: q.yaw };
        break;
      }
    }
    at ??= { x: cat.x + Math.cos(yaw) * 4.5, z: cat.z - Math.sin(yaw) * 4.5, yaw };
    this.drop(id);
    c.at = [at.x, 0, at.z, at.yaw];
    this.valets.add(id);
    this.build(c);
    return at;
  }

  /** It stands ready here, unless something is in the way. */
  put(id: string, x: number, z: number, yaw: number): boolean {
    const c = this.cars().find((q) => q.id === id);
    if (!c || this.traffic.some((v) => v.owned !== id && Math.hypot(v.mesh.position.x - x, v.mesh.position.z - z) < v.halfLen + 2)) return false;
    this.drop(id);
    c.at = [x, 0, z, yaw];
    this.valets.add(id);
    this.build(c);
    return true;
  }

  /** It is gone from the street (a wreck that was towed). */
  lose(id: string): void {
    const body = this.bodies.get(id);
    if (!body?.burnt) return this.drop(id);
    // what is left of it lies there till nobody sees it
    this.bodies.delete(id);
    body.owned = undefined;
    body.restoreWhen = (p) => p.distanceTo(body.mesh.position) > 200;
    body.restore = (cars) => {
      this.scene.remove(body.mesh);
      const i = cars.indexOf(body);
      if (i >= 0) cars.splice(i, 1);
    };
  }

  /** The body shop: as new again. */
  mend(id: string): void {
    const c = this.cars().find((q) => q.id === id), body = this.bodies.get(id);
    if (!c) return;
    c.damage = 0;
    if (body && !body.hijacked) {
      this.drop(id);
      this.build(c);
    } else if (body) body.dmg = 0;
  }
}
