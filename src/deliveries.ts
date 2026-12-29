// DoorCat: Lou brings people their dinner. He signs on in his phone; the app sends him to a real restaurant near him and from there to a house, or to a hotel on the Boulevard,
// before the food is cold. In any car, on foot or by air, as long as he stops in the ring. What it looks like when it gets there is up to his driving. True-size map only.
import * as THREE from 'three';
import type { MapMarker } from './minimap';
import { type DeliveryFile, EATEN, GIVE_UP, nextOrder, type Order, payFor, REVIEWS, starsFor } from './realMap/deliveryPlaces';
import type { FareStop } from './realMap/fares';
import type { GameStats } from './state';
import { awayText, GUIDE, WayGuide } from './wayGuide';

export interface DeliveryHooks {
  scene: THREE.Scene;
  camera: THREE.Camera;
  stats(): GameStats;
  /** Where he is, and whether at the wheel or the controls of something; null while he can deliver nothing (indoors, in a cell, on a ride). */
  lou(): { at: THREE.Vector3; car: boolean } | null;
  /** The height of what he would stand on at (x, z), coming from the height y. */
  ground(x: number, z: number, y: number): number;
  hotels(): readonly FareStop[];
  toast(msg: string, ms?: number): void;
  sound(kind: 'order' | 'got' | 'eat' | 'no'): void;
  /** What the customer wrote, onto his phone. */
  text(msg: string): void;
  /** Money in his pocket, with its sound; the numbers of the job are in the save by then. */
  paid(cash: number): void;
  points(n: number, label: string): void;
  /** Someone steps out at (x, z) and walks off, saying so. */
  leaves(x: number, z: number, toX: number, toZ: number, line: string): void;
  /** He starts work: no other job's arrow over him. */
  starts(): void;
}

const RING = 13;
const STOPPED = 2.2;
/** Higher than this over the ring he only flies past. */
const LANDED = 3.5;
const HANDED = ['Order for Lou? You’re Lou. Sure.', 'Careful, it’s hot.', 'He can’t have any. I mean it.', 'Tell them extra napkins.'];
const THANKS = ['You’re a cat!', 'Keep the change, whiskers.', 'Is that a cigarette?', 'It smells great. You smell like smoke.', 'Good boy. Is it all there?'];

export class Deliveries {
  private state: 'off' | 'looking' | 'toShop' | 'packing' | 'toDoor' = 'off';
  private file: DeliveryFile | null = null;
  private order: Order | null = null;
  private left = 0;
  private shape = 1;
  private streak = 0;
  private wait = 0;
  private clock = 0;
  private last = '';
  private readonly was = new THREE.Vector3();
  private readonly guide: WayGuide;
  private page: HTMLElement | null = null;

  constructor(private readonly h: DeliveryHooks) {
    this.guide = new WayGuide(h.scene, 'door-hud');
  }

  get on(): boolean {
    return this.state !== 'off';
  }

  async start(): Promise<void> {
    if (this.on) return;
    this.state = 'looking';
    this.wait = 0.6;
    this.streak = 0;
    this.h.starts();
    if (!this.file) {
      try {
        this.file = (await import('../data/street/deliveries.json')).default as unknown as DeliveryFile;
      } catch {
        this.stop();
        this.h.toast('DoorCat cannot reach the kitchens right now. Try again in a minute.', 3600);
      }
    }
  }
  stop(): void {
    this.state = 'off';
    this.order = null;
    this.streak = 0;
    this.guide.panel(false);
    this.draw();
  }
  /** Another order, please: the one he has not fetched yet goes to somebody else. */
  private skip(): void {
    if (this.state !== 'toShop') return;
    this.last = this.order!.shop.name;
    this.next(0.4);
  }
  /** He is a cat, and it is dinner. */
  private eat(): void {
    if (this.state !== 'toDoor') return;
    const s = this.h.stats(), o = this.order!;
    s.deliveries += 1;
    s.deliveryStars += 1;
    s.ordersEaten += 1;
    this.streak = 0;
    this.h.sound('eat');
    this.h.points(90, 'Quality Control');
    this.h.toast(`Lou ate ${o.who}’s dinner. All of it. The app would like a word.`, 4600);
    this.h.text(EATEN[Math.floor(Math.random() * EATEN.length)]);
    this.h.paid(0);
    this.next(4);
  }
  private next(wait: number): void {
    this.order = null;
    this.state = 'looking';
    this.wait = wait;
    this.guide.ring(null);
    this.draw();
  }

  update(dt: number, impact: number): void {
    if (this.state === 'off') return;
    this.clock += dt;
    const lou = this.h.lou();
    if (this.state === 'toDoor') {
      this.left -= dt;
      if (impact > 5) this.bump(impact);
      if (this.left < -this.order!.hot * (GIVE_UP - 1)) return this.cancelled();
    }
    if (!lou) return this.guide.panel(false);
    this.guide.panel(true);
    const speed = dt > 0 ? this.was.distanceTo(lou.at) / dt : 0; // (whatever carries him)
    this.was.copy(lou.at);
    if (this.state === 'looking') this.find(dt, lou.at);
    const o = this.order, goal = this.goal();
    if (o && goal) {
      const floor = this.h.ground(goal.x, goal.z, lou.at.y + 0.5);
      this.guide.ring({ x: goal.x, y: floor, z: goal.z });
      const there = Math.hypot(goal.x - lou.at.x, goal.z - lou.at.z) < RING && speed < STOPPED && lou.at.y - floor < LANDED;
      if (this.state === 'toShop' && there) {
        this.state = 'packing';
        this.wait = 1.8;
        this.h.leaves(goal.x + Math.sign(goal.dx || 1) * 3, goal.z + Math.sign(goal.dz || 1) * 3, goal.x + goal.dx * 0.7, goal.z + goal.dz * 0.7, HANDED[Math.floor(Math.random() * HANDED.length)]);
      } else if (this.state === 'packing') {
        if (!there) this.state = 'toShop';
        else if ((this.wait -= dt) <= 0) this.got(o);
      } else if (this.state === 'toDoor' && there) this.brought(o, goal);
    }
    this.show(lou);
  }

  private goal(): Order['to'] | null {
    return !this.order ? null : this.state === 'toDoor' ? this.order.to : this.order.shop;
  }

  private find(dt: number, at: THREE.Vector3): void {
    if (!this.file || (this.wait -= dt) > 0) return;
    this.order = nextOrder(at, this.file, this.h.hotels(), this.streak, this.last, Math.random);
    if (!this.order) {
      this.stop();
      return this.h.toast('DoorCat: nobody cooks out here. Go back toward town and sign on again.', 4600);
    }
    this.state = 'toShop';
    this.h.sound('order');
    this.h.toast(`DoorCat: ${this.order.shop.name}, ${awayText(Math.hypot(this.order.shop.x - at.x, this.order.shop.z - at.z))} away. ${this.order.who} wants ${this.order.food}.`, 5200);
    this.draw();
  }
  private got(o: Order): void {
    this.state = 'toDoor';
    this.left = o.hot;
    this.shape = 1;
    this.last = o.shop.name;
    this.h.sound('got');
    this.h.toast(`Got it. Take it to ${o.who} ${this.where(o)} while it is hot, and keep it level.`, 4600);
    this.draw();
  }
  private where(o: Order): string {
    return this.h.hotels().some((s) => s.name === o.to.name) ? `at ${o.to.name}` : `on ${o.to.name}`;
  }
  private bump(impact: number): void {
    const had = this.shape;
    this.shape = Math.max(0, this.shape - Math.min(0.45, impact / 45));
    if (had > 0.75 && this.shape <= 0.75) this.h.toast('Something slid. It was not Lou.', 2600);
    else if (had > 0.25 && this.shape <= 0.25) this.h.toast('The bag is making a noise bags should not make.', 2800);
  }

  private brought(o: Order, goal: Order['to']): void {
    const stars = starsFor(this.left / o.hot, this.shape);
    const pay = payFor(o.metres, stars, this.streak);
    this.streak = stars >= 4 ? this.streak + 1 : 0;
    const s = this.h.stats();
    s.deliveries += 1;
    s.deliveryStars += stars;
    s.deliveryBest = Math.max(s.deliveryBest, this.streak);
    this.h.leaves(goal.x + goal.dx * 0.6, goal.z + goal.dz * 0.6, goal.x + goal.dx * 0.95, goal.z + goal.dz * 0.95, stars >= 4 ? THANKS[Math.floor(Math.random() * THANKS.length)] : stars === 1 ? 'What happened to it?!' : 'It’s cold.');
    this.h.paid(pay.total);
    this.h.points(stars * 25, stars === 5 ? 'Five-Star Cat' : 'DoorCat');
    const again = REVIEWS[stars];
    this.h.text(`${o.who}: ${again[Math.floor(Math.random() * again.length)]}`);
    this.h.toast(`Delivered! $${pay.total}: $${pay.fee} for the ride, ${pay.tip ? `$${pay.tip} tip` : 'no tip'}. ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}${this.streak > 1 ? ` ${this.streak} good ones in a row!` : ''}`, 5200);
    this.next(2.6);
  }
  private cancelled(): void {
    const s = this.h.stats();
    s.deliveries += 1;
    s.deliveryStars += 1;
    this.streak = 0;
    this.h.sound('no');
    this.h.toast(`${this.order!.who} gave up and had cereal. No pay, one star. The food is Lou’s now.`, 4600);
    this.h.paid(0);
    this.next(3);
  }

  private show(lou: { at: THREE.Vector3; car: boolean }): void {
    const goal = this.goal(), door = this.state === 'toDoor', o = this.order;
    const far = goal ? Math.hypot(goal.x - lou.at.x, goal.z - lou.at.z) : 0;
    const share = o ? this.left / o.hot : 1;
    const { camera } = this.h;
    this.guide.point(lou.at, (lou.car ? 2.75 : 1.2) + Math.sin(this.clock * 4) * (lou.car ? 0.08 : 0.03), Math.atan2(lou.at.x - camera.position.x, lou.at.z - camera.position.z), goal, camera, !door ? GUIDE.hail : share > 0.35 ? GUIDE.go : share > 0 ? GUIDE.soon : GUIDE.hurry, lou.car ? 1 : 0.42);
    const s = Math.max(0, Math.ceil(this.left));
    this.guide.say(
      !door ? 'DOORCAT' : this.left > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'COLD',
      goal ? `${goal.name} • ${awayText(far)}` : 'Waiting for an order',
      this.state === 'packing' ? 'They are packing it' : !door ? (o ? `Pick up for ${o.who}` : '') : `${share > 0.35 ? 'Hot' : share > 0 ? 'Warm' : 'They still want it'}${this.shape < 0.99 ? ` • ${this.shape > 0.75 ? 'a little shaken' : this.shape > 0.5 ? 'it slid' : this.shape > 0.25 ? 'upside down' : 'a mess'}` : ''}${this.streak > 1 ? ` • ${this.streak} in a row` : ''}`,
      door && share < 0.12
    );
  }

  markers2D(): MapMarker[] {
    const g = this.goal();
    return g ? [{ x: g.x, z: g.z, color: this.state === 'toDoor' ? '#5cff8a' : '#ffd24d', glyph: '◆', size: 3.4, pin: true }] : [];
  }
  /** Read by the checks. */
  reading(): { state: string; order: Order | null; left: number; shape: number; streak: number } {
    return { state: this.state, order: this.order, left: this.left, shape: this.shape, streak: this.streak };
  }

  // ---- the app on his phone

  open(el: HTMLElement): void {
    this.page = el;
    el.addEventListener('click', (e) => {
      const what = (e.target as HTMLElement).closest<HTMLElement>('[data-door]')?.dataset.door;
      if (what === 'on') void this.start().then(() => this.draw());
      else if (what === 'off') this.stop();
      else if (what === 'skip') this.skip();
      else if (what === 'eat') this.eat();
      if (what) this.draw();
    });
    this.draw();
  }
  private draw(): void {
    const el = this.page;
    if (!el?.isConnected) return;
    const s = this.h.stats(), o = this.order, door = this.state === 'toDoor';
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    const btn = (id: string, text: string, first = false, plain = false) => `<button type="button" class="lp-door-btn${plain ? ' is-plain' : ''}" data-door="${id}"${first ? ' data-pad-first' : ''}>${text}</button>`;
    el.innerHTML = `
      <p class="lp-door-name">DoorCat<small>${s.deliveries ? `${(s.deliveryStars / s.deliveries).toFixed(1)} ★ • ${s.deliveries} ${s.deliveries === 1 ? 'order' : 'orders'}` : 'New driver. Allegedly.'}</small></p>
      ${
        this.state === 'off'
          ? `<p>Real kitchens, hungry people, one cat. Any car will do, and so will four paws. The flying one is cheating and we allow it.</p>${btn('on', 'Start work', true)}`
          : o
            ? `<div class="lp-door-card"><b>${esc(o.shop.name)}</b><span>${door ? 'Picked up' : 'Pick up'}: ${esc(o.food)}</span><b>${esc(o.to.name)}</b><span>For ${esc(o.who)}${door ? `, ${this.left > 0 ? 'and still hot' : 'and cold by now'}` : ''}</span></div>
               ${door ? btn('eat', 'Eat it himself', false, true) : btn('skip', 'Give me another one', false, true)}${btn('off', door ? 'Quit. Leave the bag here' : 'Stop work', true, true)}`
            : `<p>Looking for somebody hungry…</p>${btn('off', 'Stop work', true, true)}`
      }
      ${s.ordersEaten ? `<p class="lp-door-tip">Orders that never arrived: ${s.ordersEaten}. We have our suspicions.</p>` : ''}`;
  }
}
