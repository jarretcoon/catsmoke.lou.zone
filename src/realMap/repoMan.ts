// Three payments missed: Repo Ray comes for the car. His tow truck drives in the traffic like the cars for hire (world/trafficCalls.ts, a slot of its own), he walks over, drives
// Lou's car up the ramps and is gone with it. Until then Lou can pay him, drive off, or take the truck, car and all. The numbers are repoPlan.ts.
import * as THREE from 'three';
import type { OwnedCar } from '../garage.ts';
import { buildHuman, idleRig, poseRig } from '../npcs';
import type { OwnCars } from '../ownCars';
import type { ShopSpot } from '../world/builder';
import { ABOVE_POOLS } from '../world/drawOrder.ts';
import type { TrafficCar } from '../world/strip';
import { REPO, REPO_HALF, trafficCalls, type HireDesk } from '../world/trafficCalls';
import { buildTowTruck } from '../world/trucks2';
import { along, around, AWAY, FEE, GIVE_UP_S, onRamp, plan, SHORT_M, TRUCK, waitsAt, wayBehind, wholeWay, type Way } from './repoPlan.ts';

export interface RepoGame {
  scene: THREE.Scene;
  cars: TrafficCar[];
  spots: ShopSpot[];
  lou: THREE.Vector3;
  own: OwnCars;
  driven(): TrafficCar | null;
  solid(x: number, y: number, z: number): boolean;
  ready(o: THREE.Object3D): Promise<unknown>;
  record(id: string): OwnedCar | undefined;
  /** What he is behind with on it: 0 when that is settled. */
  behind(id: string): number;
  /** He pays what he is behind, and this on top: false when he has not got it. */
  pay(id: string, fee: number): boolean;
  /** The bank has it now. */
  took(id: string, seen: boolean): void;
  /** The bank hears what he did to Ray. */
  told(id: string): void;
  toast(msg: string, ms?: number): void;
  text(msg: string): void;
}
type Phase = 'off' | 'due' | 'coming' | 'around' | 'walk' | 'open' | 'load' | 'tie' | 'back' | 'go' | 'leaving' | 'stolen' | 'unload';
type Person = ReturnType<typeof buildHuman>;
const usd = (n: number): string => `$${Math.ceil(n).toLocaleString('en-US')}`;

export class RepoMan {
  phase: Phase = 'off';
  private readonly queue: string[] = [];
  private id = '';
  private t = 0;
  private total = 0;
  private away = 0;
  private retry = 0;
  private tries = 0;
  private clock = 0;
  /** No road he can work from: he waits until nobody looks. */
  private sly = false;
  private again = false;
  private truck: THREE.Group | null = null;
  private tc: TrafficCar | null = null;
  private desk: HireDesk | null = null;
  private onRoad = false;
  private ramps: THREE.Object3D | null = null;
  private lamps: THREE.Mesh | null = null;
  private ray: Person | null = null;
  private down = 0;
  private step = 0;
  private spot: ShopSpot | null = null;
  private readonly goal = { x: 0, z: 0, lane: false };
  private still = 0;
  private from = { x: 0, z: 0, yaw: 0, all: 0, s: 0, v: 0, had: 0 };
  private cargo: { car: TrafficCar; way: Way | null; k: number; z: number; flip: boolean; base: number } | null = null;
  private readonly p = new THREE.Vector3();
  private readonly e = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly q = new THREE.Quaternion();

  constructor(private readonly g: RepoGame) {}

  come(id: string): void {
    if (id === this.id || this.queue.includes(id)) return;
    this.queue.push(id);
  }
  /** Is this car on his truck, or on its way up? */
  holds(id: string): boolean {
    return !!this.cargo && this.id === id;
  }
  /** Where his truck is, for the map. */
  where(): { x: number; z: number } | null {
    return this.truck?.visible && this.phase !== 'stolen' ? this.truck.position : null;
  }

  update(dt: number): void {
    if (this.phase === 'off') {
      const id = this.queue.shift();
      if (!id) return;
      this.id = id;
      this.total = this.away = this.retry = this.tries = 0;
      this.sly = this.again = false;
      this.to('due');
      return;
    }
    this.clock += dt;
    this.t += dt;
    this.total += dt;
    const c = this.g.record(this.id);
    if (this.tc && this.g.driven() === this.tc && this.phase !== 'stolen') return this.stolen();
    const waits = this.phase !== 'stolen' && this.phase !== 'unload' && this.phase !== 'leaving' && this.phase !== 'go';
    if (waits && (!c || !this.g.behind(this.id))) {
      // paid, or sold: nothing for him here
      if (!this.tc) return this.end(); // (he had not left yet)
      if (this.cargo) this.to('unload');
      else if (this.phase !== 'back') this.pack();
      this.again = false;
    }
    if (this.lamps) this.lamps.visible = this.phase !== 'leaving' && this.phase !== 'stolen' && this.clock % 0.7 < 0.35;
    if (this.onRoad && this.tc) this.follow();
    this.person(dt);
    this.act(dt, c);
    this.carry();
  }
  private act(dt: number, c: OwnedCar | undefined): void {
    if (this.phase !== 'off') this[this.phase](dt, c);
  }
  private to(p: Phase): void {
    this.phase = p;
    this.t = 0;
  }

  // ---- finding it
  private due(dt: number, c: OwnedCar | undefined): void {
    if (!c) return this.end();
    if (this.total > GIVE_UP_S) {
      this.g.text(`Ray lost the trail of the ${this.g.own.name(c)}. He tries again next month.`);
      return this.end();
    }
    if (!c.at) return this.take(false);
    if (this.g.driven()?.owned === this.id) {
      this.t = 0; // not with a cat in it
      return;
    }
    const d = Math.hypot(this.g.lou.x - c.at[0], this.g.lou.z - c.at[2]);
    if (d > (this.sly ? 90 : AWAY.m)) {
      this.away += dt;
      if (this.away > (this.sly ? 20 : AWAY.s)) this.take(false);
      return;
    }
    if (this.t < 4 || this.sly || (this.retry -= dt) > 0) return;
    this.retry = 5;
    this.build();
    const desk = trafficCalls.hire;
    if (!desk || !this.truck!.userData.warm) return;
    const to = this.place(desk, c);
    if (!to || ++this.tries > 7) return void (this.sly = true);
    if (!desk.send(to.x, to.z, this.truck!, REPO, to.hx, to.hz)) return;
    this.desk = desk;
    this.still = 0;
    this.onRoad = true;
    this.g.scene.add(this.truck!);
    desk.rush(REPO, 1.35);
    const mesh = this.truck!, tc: TrafficCar = (this.tc = {
      mesh, laneX: 0, dir: 1, speed: 0, cruise: 12, halfLen: REPO_HALF + 0.2, halfWidth: TRUCK.wide, axis: 'z', spec: 'truck', label: 'tow truck', empty: true, seatAt: new THREE.Vector3(0.5, 1.45, 2.55),
      restoreWhen: (p) => p.distanceTo(mesh.position) > 340,
      restore: (cars) => {
        this.g.scene.remove(mesh);
        const i = cars.indexOf(tc);
        if (i >= 0) cars.splice(i, 1);
      },
    });
    this.g.cars.push(tc);
    this.to('coming');
    if (d < 120) this.g.toast(`Repo Ray is on his way for the ${this.g.own.name(c)}.`, 3600);
  }

  /** Where he has to stop for it, and which way he comes: one that stands in the lane he goes round, from beside the road it comes to him. Null when no road is near enough. */
  private place(desk: HireDesk, c: OwnedCar): { x: number; z: number; hx: number; hz: number } | null {
    const [x, , z] = c.at!, at = desk.curb(x, z), off = at ? Math.hypot(at.x - x, at.z - z) : Infinity;
    if (!at || off > 55) return null;
    const lane = off < 3, on = lane ? -SHORT_M : 9, [hx, hz] = [Math.sin(at.yaw), Math.cos(at.yaw)];
    Object.assign(this.goal, { x, z, lane });
    return { x: at.x + hx * on, z: at.z + hz * on, hx, hz };
  }

  private build(): void {
    if (this.truck) return;
    const t = (this.truck = buildTowTruck()), steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.5, metalness: 0.5 });
    t.rotation.order = 'YXZ';
    this.ramps = new THREE.Group();
    const long = Math.hypot(TRUCK.ramp, TRUCK.bed);
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, long), steel);
      m.position.set(s * 0.78, TRUCK.bed / 2 - 0.04, TRUCK.end - TRUCK.ramp / 2);
      m.rotation.x = -Math.atan2(TRUCK.bed, TRUCK.ramp);
      this.ramps.add(m);
    }
    this.ramps.visible = false;
    this.lamps = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.15, 0.32), new THREE.MeshBasicMaterial({ color: 0xffa51e }));
    this.lamps.position.set(0, 3.3, 2.5);
    t.add(this.ramps, this.lamps);
    t.traverse((o) => {
      o.userData.dynamic = true;
      o.renderOrder = ABOVE_POOLS;
    });
    const r = (this.ray ??= buildHuman(22, 'worker', 'none'));
    r.group.visible = false;
    r.group.traverse((o) => (o.userData.dynamic = true));
    this.g.scene.add(r.group);
    void Promise.all([this.g.ready(t), this.g.ready(r.group)]).finally(() => (t.userData.warm = true));
  }

  /** Lou took it, moved it or sits in it. */
  private moved(c: OwnedCar | undefined): boolean {
    return this.g.driven()?.owned === this.id || !c?.at || Math.hypot(c.at[0] - this.goal.x, c.at[2] - this.goal.z) > 4;
  }
  private follow(): void {
    const tc = this.tc!, m = tc.mesh, desk = this.desk!;
    if (trafficCalls.hire !== desk || !desk.on(REPO)) {
      // the road under him is gone: so is he
      this.onRoad = false;
      if (this.phase === 'leaving') return;
      if (this.cargo) return this.take(true);
      this.clear();
      this.retry = 6;
      return this.to('due');
    }
    tc.speed = desk.speed(REPO);
    tc.axis = Math.abs(Math.cos(m.rotation.y)) > 0.7 ? 'z' : 'x';
    tc.dir = (tc.axis === 'z' ? Math.cos(m.rotation.y) : Math.sin(m.rotation.y)) > 0 ? 1 : -1;
    tc.laneX = tc.axis === 'z' ? m.position.x : m.position.z;
  }
  private coming(dt: number, c: OwnedCar | undefined): void {
    if (!this.onRoad || !c) return;
    if (this.moved(c)) return this.turnBack();
    const m = this.truck!.position, yaw = this.truck!.rotation.y, dx = this.goal.x - m.x, dz = this.goal.z - m.z, ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw), left = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    this.still = this.tc!.speed < 0.4 ? this.still + dt : 0;
    const there = this.desk!.there(REPO);
    if (!there && !(this.still > 3 && this.goal.lane && Math.hypot(dx, dz) < 38)) {
      if (this.t > 150) this.turnBack();
      return;
    }
    const can = plan({ x: m.x, z: m.z, yaw }, { x: c.at![0], z: c.at![2], yaw: c.at![3] }, this.half(), this.goal.lane);
    if (can === 'round') {
      // he leaves the line and goes round
      this.desk!.taken(REPO);
      this.onRoad = false;
      this.tc!.parked = true;
      Object.assign(this.from, { x: m.x, z: m.z, yaw, all: wholeWay(ahead, this.half(), -left), s: 0, v: 0, had: Math.max(0, -left) });
      return this.to('around');
    }
    if (!there) return; // (held up by somebody else)
    if (can === 'load') this.out();
    else this.turnBack();
  }
  private half(): number {
    return (this.g.own.body(this.id)?.halfLen ?? 2.7) - 0.3;
  }
  private around(dt: number, c: OwnedCar | undefined): void {
    const f = this.from, m = this.truck!;
    if (this.moved(c)) return this.pack();
    f.v = Math.min(f.v + 2.2 * dt, 5.5, Math.sqrt(2 * 1.8 * Math.max(0.02, f.all - f.s)));
    f.s = Math.min(f.all, f.s + f.v * dt);
    const a = around(f.s, f.all, f.had), [sx, sz] = [Math.sin(f.yaw), Math.cos(f.yaw)], left = a.left - f.had;
    m.position.set(f.x + sx * f.s + sz * left, m.position.y, f.z + sz * f.s - sx * left);
    m.rotation.set(m.rotation.x, f.yaw + a.yaw, 0);
    if (f.s > f.all - 0.05) this.out();
  }

  // ---- on foot
  private beside(z: number, side = 1.95): THREE.Vector3 {
    const m = this.truck!, yaw = m.rotation.y;
    return this.p.set(m.position.x + Math.cos(yaw) * side + Math.sin(yaw) * z, m.position.y, m.position.z - Math.sin(yaw) * side + Math.cos(yaw) * z);
  }
  private out(z = 2.6): void {
    const r = this.ray!.group;
    r.position.copy(this.beside(z));
    r.rotation.set(0, this.truck!.rotation.y, 0);
    r.visible = true;
    this.down = 0;
    this.to('walk');
  }
  private stroll(x: number, z: number, dt: number, pace: number, within: number): boolean {
    const r = this.ray!, g = r.group, dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz);
    if (this.down > 0) return false;
    if (d < within) return true;
    const s = Math.min(d, pace * dt), want = Math.atan2(dx, dz);
    g.position.x += (dx / d) * s;
    g.position.z += (dz / d) * s;
    g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 7);
    poseRig(r, (this.step += dt * pace * 2.6), Math.min(1.25, pace / 2.4));
    return false;
  }
  /** What he has to say, and what he can be paid, while he is about; and a car that hits him. */
  private person(dt: number): void {
    const r = this.ray;
    if (!r) return;
    const about = r.group.visible && this.phase !== 'stolen', owed = about ? this.g.behind(this.id) : 0;
    if (about && owed && !this.spot) {
      this.spot = { kind: 'talk', position: r.group.position, radius: 2.8, label: 'Repo Ray', hint: '', say: () => this.paid() };
      this.g.spots.push(this.spot);
    } else if (this.spot && !(about && owed)) this.unspot();
    if (this.spot) this.spot.hint = `pay him ${usd(owed + FEE)}`;
    const car = this.g.driven(), at = r.group.position;
    if (r.group.visible && car && this.down <= 0 && Math.abs(car.speed) > 3.5) {
      const p = car.mesh.position, yaw = car.mesh.rotation.y, dx = at.x - p.x, dz = at.z - p.z;
      if (Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) < car.halfLen + 0.3 && Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < (car.halfWidth ?? 0.95) + 0.35) {
        this.down = 5;
        this.g.toast('Ray: “That goes on the bill, cat!”', 3000);
      }
    }
    if (this.down > 0) {
      this.down -= dt;
      const k = Math.min(1, (5 - this.down) * 4, Math.max(0, this.down * 1.6));
      r.group.rotation.x = (-Math.PI / 2) * k;
      r.group.position.y = this.truck!.position.y + 0.14 * k;
    } else r.group.rotation.x = 0;
  }
  private paid(): string {
    const n = this.g.behind(this.id) + FEE;
    return this.g.pay(this.id, FEE) ? `Ray counts it twice. “${usd(n)}. Pleasure, cat.”` : `Ray: “${usd(n)}, cash or card. Or I take the car.”`;
  }
  private unspot(): void {
    const i = this.spot ? this.g.spots.indexOf(this.spot) : -1;
    if (i >= 0) this.g.spots.splice(i, 1);
    this.spot = null;
  }
  private walk(dt: number, c: OwnedCar | undefined): void {
    if (this.moved(c)) {
      this.g.toast('Ray: “Hey! That one is spoken for!”', 2800);
      this.again = true;
      return this.pack();
    }
    const yaw = c!.at![3];
    if (!this.stroll(c!.at![0] + Math.cos(yaw) * 1.3, c!.at![2] - Math.sin(yaw) * 1.3, dt, 2, 0.35) && this.t < 60) return;
    this.g.toast('Ray: “Nothing personal, cat. Three letters, no answer.”', 3200);
    this.to('open');
  }
  private open(dt: number, c: OwnedCar | undefined): void {
    if (this.moved(c)) return this.walk(dt, c);
    const r = this.ray!, yaw = c!.at![3];
    if (this.down > 0) return void (this.t = 0);
    r.group.rotation.y = yaw - Math.PI / 2;
    idleRig(r, this.clock, 3, dt);
    r.rightArm.rotation.x = -1.1 + Math.sin(this.clock * 7) * 0.12;
    r.leftArm.rotation.x = -0.9;
    if (this.t < 4) return;
    const m = this.truck!, way = wayBehind({ x: m.position.x, z: m.position.z, yaw: m.rotation.y }, { x: c!.at![0], z: c!.at![2], yaw }, this.half());
    for (let s = 3; s < way.len - 1; s += 1.2) {
      const q = along(way, s / way.len);
      if (this.g.solid(q.x, m.position.y + 0.9, q.z)) {
        // no way out for it: another night
        this.g.toast('Ray: “Who parks like this? I will be back for it.”', 3200);
        this.sly = true;
        this.again = true;
        return this.pack();
      }
    }
    const car = this.g.own.hold(this.id);
    if (!car) return this.pack();
    const lz = waitsAt(this.half());
    this.cargo = { car, way, k: 0, z: lz, flip: way.back, base: car.mesh.position.y };
    r.group.visible = false;
    this.ramps!.visible = true;
    this.to('load');
  }
  private load(dt: number): void {
    const c = this.cargo!;
    if (c.way) {
      c.k += (Math.min(3.6, 1 + this.t) * dt) / Math.max(1, c.way.len);
      if (c.k >= 1) c.way = null;
      return;
    }
    c.z = Math.min(TRUCK.mid, c.z + 1.5 * dt);
    if (c.z < TRUCK.mid) return;
    this.ray!.group.visible = true;
    this.ray!.group.position.copy(this.beside(-3.2));
    this.to('tie');
  }
  private tie(dt: number): void {
    const r = this.ray!;
    r.group.rotation.y = this.truck!.rotation.y - Math.PI / 2;
    idleRig(r, this.clock, 3, dt);
    r.rightArm.rotation.x = r.leftArm.rotation.x = -1.5 + Math.sin(this.clock * 6) * 0.2;
    if (this.t > 3) this.to('back');
  }

  // ---- and away
  /** He gives it up: back into the truck. */
  private pack(): void {
    if (this.ray?.group.visible) return this.to('back');
    this.to('go');
  }
  private turnBack(): void {
    // once round the block, if he can
    const c = this.g.record(this.id), to = this.onRoad && c?.at && this.g.driven()?.owned !== this.id && ++this.tries < 7 ? this.place(this.desk!, c) : null;
    if (to && this.desk!.guide(REPO, to.x, to.z, to.hx, to.hz)) {
      this.still = 0;
      return this.to('coming');
    }
    this.again = true;
    this.to('go');
  }
  private back(dt: number): void {
    const p = this.beside(2.6);
    if (!this.stroll(p.x, p.z, dt, 2.4, 0.5) && this.t < 40) return;
    this.ray!.group.visible = false;
    this.to('go');
  }
  private go(dt: number): void {
    this.ramps!.visible = false;
    const m = this.truck!, yaw = m.rotation.y;
    if (this.onRoad) this.desk!.letGo(REPO);
    else {
      // into a gap in the traffic
      if (this.t < 0.6) return;
      const desk = trafficCalls.hire;
      if (!desk?.join(REPO, m.position.x, m.position.z, Math.sin(yaw), Math.cos(yaw), m)) {
        // (on a crossing there is no lane to join: on to the other side of it)
        if (this.t > 5 && this.t < 25) m.position.set(m.position.x + Math.sin(yaw) * 2.5 * dt, m.position.y, m.position.z + Math.cos(yaw) * 2.5 * dt);
        if (this.t < 45 || m.position.distanceTo(this.g.lou) < 150) return;
      } else {
        this.desk = desk;
        this.onRoad = true;
        this.tc!.parked = false;
      }
    }
    if (this.onRoad) this.desk!.rush(REPO, 1);
    this.to('leaving');
  }
  private leaving(): void {
    if (this.onRoad && this.truck!.position.distanceTo(this.g.lou) < 230 && this.t < 240) return;
    if (this.cargo) return this.take(true);
    const again = this.again;
    this.clear();
    if (!again) return this.end();
    this.again = false;
    this.retry = 8;
    this.to('due');
  }
  /** The bank has it. */
  private take(seen: boolean): void {
    const id = this.id;
    this.cargo = null;
    this.g.own.letGo(id);
    this.clear();
    this.end();
    this.g.took(id, seen);
  }

  // ---- Lou has the truck
  private stolen(): void {
    if (this.phase !== 'stolen') {
      if (this.onRoad) this.desk!.taken(REPO);
      this.onRoad = false;
      this.ramps!.visible = false;
      this.unspot();
      const c = this.cargo;
      if (c?.way) this.putDown(); // it was still on the road
      this.g.toast(this.cargo ? 'Lou has the tow truck, and his own car on the back of it. Stop and get out to roll it down.' : 'Lou has Ray’s truck. Ray walks.', 4600);
      if (!this.ray!.group.visible) this.ray!.group.position.copy(this.beside(3.4, 2.4));
      this.ray!.group.visible = true;
      return this.to('stolen');
    }
    idleRig(this.ray!, this.clock, 3, 0.016);
    if (this.t > 14) this.ray!.group.visible = false;
    if (this.g.driven() === this.tc) return;
    if (this.cargo) return this.to('unload');
    this.leave();
  }
  /** Down the ramps again: it is paid, or Lou has the truck. */
  private unload(dt: number): void {
    const c = this.cargo;
    if (c) {
      this.ramps!.visible = true;
      if (c.way) return this.putDown();
      c.z = Math.max(waitsAt(this.half()), c.z - 2.4 * dt);
      if (c.z > waitsAt(this.half()) + 0.01) return;
      this.putDown();
    }
    if (this.g.behind(this.id)) {
      const r = this.g.record(this.id);
      if (r) this.g.toast(`Down it rolls. The ${this.g.own.name(r)} is his again, till the bank hears about it.`, 4200);
      this.g.told(this.id);
      this.ramps!.visible = false;
      return this.leave();
    }
    this.pack();
  }
  /** The truck is Lou's to leave where he likes: it goes the way of everything he takes. */
  private leave(): void {
    this.truck = this.tc = null;
    this.ramps = this.lamps = null;
    if (this.ray) this.ray.group.visible = false;
    this.end();
  }
  private putDown(): void {
    const c = this.cargo!;
    this.carry();
    c.car.mesh.rotation.set(0, this.e.y, 0);
    c.car.mesh.position.y = c.base;
    this.cargo = null;
    this.g.own.letGo(this.id);
  }

  /** His car where it is by now: on its way round, on the ramps, on the bed. */
  private carry(): void {
    const c = this.cargo;
    if (!c || !this.truck) return;
    const m = c.car.mesh, t = this.truck;
    if (c.way) {
      const q = along(c.way, c.k);
      m.position.set(q.x, c.base + (t.position.y - c.base) * Math.min(1, c.k), q.z);
      m.quaternion.setFromEuler(this.e.set(0, q.yaw, 0));
      return;
    }
    const r = onRamp(c.z, this.half());
    this.e.set(c.flip ? r.up : -r.up, c.flip ? Math.PI : 0, 0);
    m.quaternion.copy(t.quaternion).multiply(this.q.setFromEuler(this.e));
    m.position.set(0, r.y, c.z).applyQuaternion(t.quaternion).add(t.position);
    this.e.set(0, t.rotation.y + (c.flip ? Math.PI : 0), 0);
  }

  private clear(): void {
    if (this.onRoad) this.desk?.taken(REPO);
    this.onRoad = false;
    if (this.tc) this.tc.restore!(this.g.cars);
    this.truck = this.tc = null;
    this.ramps = this.lamps = null;
    if (this.ray) this.ray.group.visible = false;
    this.unspot();
  }
  private end(): void {
    if (this.truck && !this.tc) this.truck = null;
    this.unspot();
    this.id = '';
    this.cargo = null;
    this.to('off');
  }
}
