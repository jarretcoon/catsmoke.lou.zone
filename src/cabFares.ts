// Lou drives a cab. Anyone who waves gets in when he stops by them; he has so many seconds to get them to a real place; they tip for drifting, close calls
// and top speed, and take it back for crashes. One after another without a miss pays more each time. Only in a taxi he took, and only on the true-size map.
import * as THREE from 'three';
import type { PlayerDriving } from './driving';
import type { MapMarker } from './minimap';
import { buildHuman, type Rig } from './npcs';
import type { kerbLane } from './realMap/boulevard';
import { type FareStop, farePay, fareSeconds, fareStops, hailSpots, pickStop, roadMetres } from './realMap/fares';

export interface CabHooks {
  scene: THREE.Scene;
  camera: THREE.Camera;
  driving: PlayerDriving;
  toast(msg: string, ms?: number): void;
  /** Money in his pocket, with its sound; and the run's numbers for the save. */
  paid(cash: number, streak: number): void;
  points(n: number, label: string): void;
  /** Someone steps out at (x, z) and walks off, saying so. */
  leaves(x: number, z: number, toX: number, toZ: number, line: string): void;
}

interface Waiting {
  rig: Rig;
  x: number;
  z: number;
  yaw: number;
  phase: number;
}

const HOP_IN = ['Step on it!', 'I’m late for a buffet!', 'You’re a cat. Fine. Drive!', 'My wedding is in ten minutes!', 'Follow that limo! No? Then just go!', 'Is the meter on?', 'I bet the house on red. Go!'];
const HAPPY = ['Best ride in Vegas!', 'Keep the change, kitty!', 'Again! Again!', 'Five stars. No notes.'];
const FINE = ['That’ll do.', 'Thanks, cat.', 'I’ve had worse.'];
const LATE = ['Too slow! I’ll walk!', 'My buffet is closed now!', 'The Deuce is faster!'];
const BAILED = ['Hey! Who’s driving?!', 'I’m not paying for that!'];

const CLOSE = 9;
const DROP = 13;
const STOPPED = 2.2;

// lit by nothing and drawn bright, they would glow white at night: these sit under the bloom
const GO = 0x35b862;
const HAIL = 0xd9a520;
const SOON = 0xd07a10;
const HURRY = 0xd02c20;

export class CabFares {
  private state: 'off' | 'looking' | 'boarding' | 'riding' = 'off';
  /** The Boulevard's kerbs and the places along them; the old map never loads that file, so they come when it is there (`onto`). */
  private road: typeof kerbLane | null = null;
  private stops: readonly FareStop[] = [];
  private waiting: Waiting[] = [];
  private fare: Waiting | null = null;
  private goal: FareStop | null = null;
  private metres = 0;
  private limit = 0;
  private left = 0;
  private tips = 0;
  private streak = 0;
  private clock = 0;
  private hello = 0;
  private look = 0;
  private drift = 0;
  private fast = 0;
  private said = '';
  private saidT = 0;
  private seed = Math.floor(Math.random() * 500);
  private spawnIn = 0;
  private readonly last = new THREE.Vector3();
  /** The arrow over the roof: a plate leaned toward the camera behind the car, so that ahead reads up, back reads down. The arrow turns on it. */
  private readonly plate = new THREE.Group();
  private readonly arrow: THREE.Mesh;
  /** A ring at the feet and a pointer over the head of whoever waves. */
  private readonly marks: THREE.Group[] = [];
  private readonly zone: THREE.Group;
  private readonly hud: HTMLElement;
  private readonly parts: Record<'clock' | 'to' | 'pay', HTMLElement>;

  constructor(private readonly h: CabHooks) {
    const s = new THREE.Shape();
    for (const [i, [x, y]] of ([[0, 1.15], [0.78, 0.2], [0.32, 0.2], [0.32, -0.85], [-0.32, -0.85], [-0.32, 0.2], [-0.78, 0.2]] as const).entries()) i ? s.lineTo(x, y) : s.moveTo(x, y);
    // drawn standing, laid down so that its tip looks along +z
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }).rotateX(Math.PI / 2);
    this.arrow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: GO }));
    const edge = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.11, bevelThickness: 0.02, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, -0.1, 0), new THREE.MeshBasicMaterial({ color: 0x0c140e }));
    this.arrow.add(edge);
    this.arrow.scale.setScalar(0.6);
    this.plate.add(this.arrow);
    this.plate.visible = false;
    this.plate.rotation.order = 'YXZ';
    this.zone = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.13, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: GO }));
    ring.position.y = 0.2;
    this.zone.add(ring);
    for (let i = 0; i < 8; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), ring.material);
      post.position.set(Math.cos((i * Math.PI) / 4) * 6.5, 1.2, Math.sin((i * Math.PI) / 4) * 6.5);
      this.zone.add(post);
    }
    this.zone.visible = false;
    const hail = new THREE.MeshBasicMaterial({ color: HAIL });
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Group();
      const feet = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 28).rotateX(Math.PI / 2), hail);
      feet.position.y = 0.12;
      const over = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 4).rotateX(Math.PI), hail);
      over.position.y = 2.75;
      m.add(feet, over);
      m.visible = false;
      this.marks.push(m);
    }
    h.scene.add(this.plate, this.zone, ...this.marks);
    this.hud = document.createElement('div');
    this.hud.className = 'cab-hud';
    this.hud.hidden = true;
    this.hud.setAttribute('aria-hidden', 'true'); // the toasts say it all aloud; a clock read out every second would drown them
    const part = (tag: string, c: string) => this.hud.appendChild(Object.assign(document.createElement(tag), { className: c }));
    this.parts = { clock: part('b', 'cab-clock'), to: part('span', 'cab-to'), pay: part('span', 'cab-pay') };
    document.getElementById('game-root')!.append(this.hud);
  }

  /** The road is there: from now on people wave. */
  onto(road: typeof kerbLane): void {
    this.road = road;
    this.stops = fareStops(road);
  }

  /** What the line at the bottom of the screen says while he drives a cab; null when he does not. */
  prompt(): string | null {
    if (this.state === 'off') return null;
    if (this.state === 'riding') return 'Stop in the green ring • drifts and close calls earn tips • [G] to bail';
    return this.state === 'boarding' ? 'Hold still: your fare is getting in' : 'It’s a cab: stop by anyone waving, or just drive • [G] to bail';
  }

  markers2D(): MapMarker[] {
    if (this.goal && this.state === 'riding') return [{ x: this.goal.x, z: this.goal.z, color: '#5cff8a', glyph: '◆', size: 3.4, pin: true }];
    return this.state === 'looking' ? this.waiting.map((w) => ({ x: w.x, z: w.z, color: '#ffd24d', glyph: '$', size: 2.8 })) : [];
  }

  /** Read by the checks. */
  reading(): { state: string; streak: number; left: number; goal: FareStop | null; waiting: Array<{ x: number; z: number }> } {
    return { state: this.state, streak: this.streak, left: this.left, goal: this.goal, waiting: this.waiting.map(({ x, z }) => ({ x, z })) };
  }

  update(dt: number, hit: { impact: number; nearMiss: number }): void {
    const { driving } = this.h;
    this.clock += dt;
    const car = driving.active && driving.car?.kind === 'taxi' ? driving.car : null;
    if (!car) return this.state === 'off' ? undefined : this.stop();
    const at = car.mesh.position;
    if (this.state === 'off') {
      this.state = 'looking';
      this.hello = 3.2; // after the line about the stolen car
      this.streak = 0;
      this.look = 0;
      this.hud.hidden = false;
    }
    if (this.hello > 0 && (this.hello -= dt) <= 0 && this.state === 'looking') this.h.toast('It’s a cab: people wave for it. Stop by one and get them there before the clock runs out.', 5200);
    const speed = Math.abs(driving.speed);
    if (this.state === 'looking') this.search(dt, at, speed);
    else if (this.state === 'boarding') this.board(dt, at, speed);
    else this.ride(dt, at, speed, hit);
    this.point(at);
    this.show(at);
  }

  private stop(): void {
    if (this.state === 'riding' && this.goal) {
      const p = this.h.driving.car?.mesh.position ?? this.last;
      this.h.leaves(p.x + 2.6, p.z + 1.5, p.x + 9, p.z + 9, BAILED[Math.floor(Math.random() * BAILED.length)]);
    }
    this.state = 'off';
    this.goal = this.fare = null;
    this.streak = 0;
    for (const w of this.waiting) this.h.scene.remove(w.rig.group);
    this.waiting = [];
    this.plate.visible = this.zone.visible = false;
    for (const m of this.marks) m.visible = false;
    this.hud.hidden = true;
  }

  // ---- looking for one

  private search(dt: number, at: THREE.Vector3, speed: number): void {
    this.look -= dt;
    this.spawnIn -= dt;
    if (this.look <= 0) {
      this.look = 1;
      // left behind, or he turned the other way: they give up and others wave farther on
      this.waiting = this.waiting.filter((w) => {
        if (Math.hypot(w.x - at.x, w.z - at.z) < 330) return true;
        this.h.scene.remove(w.rig.group);
        return false;
      });
    }
    if (this.road && this.waiting.length < 2 && this.spawnIn <= 0) {
      const spots = hailSpots(this.road, at, Math.cos(this.h.driving.heading) >= 0 ? 1 : -1, Math.random).filter((s) => this.waiting.every((w) => Math.hypot(w.x - s.x, w.z - s.z) > 50));
      if (spots[0]) this.wave(spots[0]);
      this.spawnIn = 0.4; // one person at a time: a body takes a few milliseconds to make
    }
    for (const w of this.waiting) {
      const t = this.clock * 5 + w.phase;
      const g = w.rig.group;
      g.rotation.y = Math.atan2(at.x - w.x, at.z - w.z);
      g.position.y = Math.max(0, Math.sin(t)) * 0.07;
      w.rig.rightArm.rotation.x = -2.75;
      w.rig.rightArm.rotation.z = 0.25 + Math.sin(t) * 0.4;
    }
    if (speed > STOPPED) return;
    const near = this.waiting.find((w) => Math.hypot(w.x - at.x, w.z - at.z) < CLOSE);
    if (!near) return;
    this.fare = near;
    near.phase = 0;
    this.state = 'boarding';
    this.goal = pickStop(at, this.stops, this.streak, Math.random());
    this.h.toast(`“${HOP_IN[Math.floor(Math.random() * HOP_IN.length)]}”  ${this.goal.name}!`, 3400);
  }

  private wave(s: { x: number; z: number; yaw: number }): void {
    const rig = buildHuman(9000 + (this.seed += 7), 'tourist', 'none');
    rig.group.position.set(s.x, 0, s.z);
    rig.group.rotation.y = s.yaw;
    this.h.scene.add(rig.group);
    this.waiting.push({ rig, ...s, phase: Math.random() * 6 });
  }

  private board(dt: number, at: THREE.Vector3, speed: number): void {
    const w = this.fare!;
    const g = w.rig.group;
    if (speed > 5 && Math.hypot(w.x - at.x, w.z - at.z) > CLOSE + 3) {
      // he drove off: they wave again
      this.state = 'looking';
      this.fare = this.goal = null;
      g.position.set(w.x, 0, w.z);
      return;
    }
    w.phase += dt / 1.1;
    const t = Math.min(1, w.phase);
    const side = Math.sign((w.x - at.x) * Math.cos(this.h.driving.heading) - (w.z - at.z) * Math.sin(this.h.driving.heading)) || 1;
    const [dx, dz] = [at.x + Math.cos(this.h.driving.heading) * side * 1.15, at.z - Math.sin(this.h.driving.heading) * side * 1.15];
    g.position.set(w.x + (dx - w.x) * t, 0, w.z + (dz - w.z) * t);
    g.rotation.y = Math.atan2(dx - w.x, dz - w.z);
    w.rig.rightArm.rotation.set(0, 0, 0);
    const step = Math.sin(this.clock * 14) * 0.6 * (t < 1 ? 1 : 0);
    w.rig.leftLeg.rotation.x = step;
    w.rig.rightLeg.rotation.x = -step;
    if (t < 1) return;
    for (const o of this.waiting) this.h.scene.remove(o.rig.group);
    this.waiting = [];
    this.fare = null;
    this.state = 'riding';
    const goal = this.goal!;
    this.metres = roadMetres(at, goal);
    const h = this.h.driving.heading;
    this.limit = this.left = fareSeconds(this.metres, this.streak, Math.sin(h) * (goal.x - at.x) + Math.cos(h) * (goal.z - at.z) < 0);
    this.tips = this.drift = this.fast = this.saidT = 0;
    this.zone.position.set(goal.x, 0, goal.z);
    this.zone.visible = true;
  }

  // ---- on the way

  private tip(n: number, why: string): void {
    this.tips = Math.max(0, this.tips + n);
    this.said = n > 0 ? `${why} +$${n}` : why;
    this.saidT = 1.8;
  }

  private ride(dt: number, at: THREE.Vector3, speed: number, hit: { impact: number; nearMiss: number }): void {
    const goal = this.goal!;
    this.left -= dt;
    this.saidT -= dt;
    if (hit.nearMiss > 0) this.tip(2, 'Close call!');
    if (hit.impact > 5) this.tip(-3, 'Ow! Watch it!');
    this.drift = speed > 9 && this.h.driving.d.skid > 0.5 ? this.drift + dt : 0;
    if (this.drift > 0.8) this.tip(3, 'Drift!'), (this.drift = 0);
    this.fast = speed > 31 ? this.fast + dt : 0;
    if (this.fast > 3) this.tip(3, 'Flooring it!'), (this.fast = 0);
    const far = Math.hypot(goal.x - at.x, goal.z - at.z);
    if (far < DROP && speed < STOPPED) {
      const pay = farePay(this.metres, Math.max(0, this.left), this.limit, this.tips, this.streak);
      this.streak += 1;
      const lines = pay.rating === 'SPEEDY' ? HAPPY : FINE;
      this.out(at, lines[Math.floor(Math.random() * lines.length)]);
      this.h.paid(pay.total, this.streak);
      this.h.points(pay.rating === 'SPEEDY' ? 120 : 60, pay.rating === 'SPEEDY' ? 'Speedy Kitty Cab' : 'Kitty Cab');
      this.h.toast(`${pay.rating}! $${pay.total}: fare $${pay.fare}${pay.bonus ? `, bonus $${pay.bonus}` : ''}${pay.tips ? `, tips $${pay.tips}` : ''}.${this.streak > 1 ? ` ${this.streak} in a row!` : ''}`, 5200);
    } else if (this.left <= 0) {
      this.out(at, LATE[Math.floor(Math.random() * LATE.length)]);
      this.streak = 0;
      this.h.toast('Out of time: your fare jumped out without paying.', 4200);
    }
  }

  private out(at: THREE.Vector3, line: string): void {
    // to the right of the car: the curb's side
    const h = this.h.driving.heading;
    const [x, z] = [-Math.cos(h), Math.sin(h)];
    this.h.leaves(at.x + x * 2.2, at.z + z * 2.2, at.x + x * 9, at.z + z * 9, line);
    this.state = 'looking';
    this.goal = null;
    this.zone.visible = false;
    this.spawnIn = 1.6;
    this.look = 0;
  }

  // ---- the arrow over the car, and the panel

  private aim(at: THREE.Vector3): { x: number; z: number } | null {
    if (this.state === 'riding') return this.goal;
    if (this.state !== 'looking' || !this.waiting.length) return null;
    return this.waiting.reduce((a, b) => (Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z) ? b : a));
  }

  private point(at: THREE.Vector3): void {
    this.last.copy(at);
    this.marks.forEach((m, i) => {
      const w = this.waiting[i];
      m.visible = !!w && this.state === 'looking';
      if (w) m.position.set(w.x, Math.max(0, Math.sin(this.clock * 4)) * 0.1, w.z);
    });
    const to = this.aim(at);
    this.plate.visible = !!to && Math.hypot(to.x - at.x, to.z - at.z) > 12;
    if (!to) return;
    const heading = this.h.driving.heading;
    this.plate.position.set(at.x, at.y + 2.75 + Math.sin(this.clock * 4) * 0.08, at.z);
    this.plate.rotation.set(-0.95, heading, 0);
    this.arrow.rotation.y = Math.atan2(to.x - at.x, to.z - at.z) - heading;
    // reversing or against a wall the camera comes over the roof: never look through the arrow
    if (this.plate.position.distanceTo(this.h.camera.position) < 3.6) this.plate.visible = false;
    const m = this.arrow.material as THREE.MeshBasicMaterial;
    m.color.setHex(this.state !== 'riding' ? HAIL : this.left > this.limit * 0.35 ? GO : this.left > 10 ? SOON : HURRY);
  }

  private show(at: THREE.Vector3): void {
    const to = this.aim(at);
    const far = to ? Math.hypot(to.x - at.x, to.z - at.z) : 0;
    const miles = far / 1609.344;
    const away = miles > 0.19 ? `${miles.toFixed(1)} mi` : `${Math.round((far * 1.09361) / 10) * 10} yd`;
    const riding = this.state === 'riding';
    this.put('clock', riding ? String(Math.max(0, Math.ceil(this.left))) : 'TAXI');
    this.put('to', riding ? `${this.goal!.name} • ${away}` : this.state === 'boarding' ? `${this.goal!.name}` : to ? `Fare waving • ${away}` : 'For hire');
    this.put('pay', riding ? (this.saidT > 0 ? this.said : `Tips $${this.tips}${this.streak ? ` • ${this.streak} in a row` : ''}`) : this.state === 'boarding' ? 'Getting in' : this.streak ? `${this.streak} in a row` : to ? 'Stop by them to pick up' : 'Drive on: someone will wave');
    this.hud.classList.toggle('is-late', riding && this.left < 10);
  }

  private put(part: 'clock' | 'to' | 'pay', text: string): void {
    if (this.parts[part].textContent !== text) this.parts[part].textContent = text;
  }
}
