import * as THREE from 'three';
import { buildHuman, idleRig, poseRig, Rig, sitRig, StripCrowdSystem } from './npcs';
import { viewer } from './world/builder';
import { burgerTray, RestaurantDef, RestaurantTable, StaffSpot } from './world/food';
import { dollars } from './world/innoutMenu';
import type { MenuItem } from './world/innoutMenu';
import { inHand, mealMesh } from './world/mealShape';
import { shopIcon } from './shopIcons';

type DinerState = 'queue' | 'waiting' | 'seeking' | 'eating' | 'leaving' | 'sleeping';

interface Diner extends Rig {
  id: string;
  mesh: THREE.Group;
  state: DinerState;
  timer: number;
  target: THREE.Vector3;
  table: RestaurantTable | null;
  speechSprite: THREE.Sprite | null;
  speechTimer: number;
  walkPhase: number;
  tray: THREE.Object3D;
  /** In a real-size store: what is left on the tray, what they hold while they eat, and the way they still have to go. */
  rest: THREE.Object3D | null;
  bite: THREE.Object3D | null;
  path: THREE.Vector3[];
}

interface Worker extends Rig {
  mesh: THREE.Group;
  speechSprite: THREE.Sprite | null;
  speechTimer: number;
  spot: StaffSpot | null;
  tray: THREE.Object3D | null;
}

interface Place {
  def: RestaurantDef;
  diners: Diner[];
  workers: Worker[];
  serving: number;
  /** False while its district is unloaded (true-size map): nobody is in it, and Lou's order there waits for him. */
  open: boolean;
  /** Its people still to be built, one a frame. */
  filling: Generator<void> | null;
}

export type { MenuItem };

const MENUS: Record<RestaurantDef['kind'], MenuItem[]> = {
  innout: [
    { name: 'Double-Double', price: 6, minutes: 2, tipBoost: 1.25, speedBoost: 1.1, blurb: 'Two patties, two cheese. Perfection.' },
    { name: '#1 Combo, Animal Style + shake', price: 14, minutes: 3, tipBoost: 1.5, speedBoost: 1.15, blurb: 'Mustard-grilled, extra spread, grilled onions, Neapolitan shake.' },
    { name: 'Flying Dutchman (secret menu)', price: 6, minutes: 2, tipBoost: 1.2, speedBoost: 1.25, blurb: 'Just meat and cheese. Lou respects it.' },
  ],
  whataburger: [
    { name: 'Whataburger', price: 8, minutes: 1, tipBoost: 1.08, speedBoost: 1.0, blurb: 'It was… fine.' },
    { name: 'Honey Butter Chicken Biscuit', price: 6, minutes: 1, tipBoost: 1.1, speedBoost: 1.0, blurb: 'Sticky. Lou is now sticky.' },
  ],
};

const RUSH_LINES = ['THAT’S MY TABLE!', 'I was here FIRST!', 'We have SIX kids, Brenda!', 'Move it, buddy!', 'I’ve been standing for 40 minutes!', 'Back off, I’m from Cleveland!'];
const STARED = ['Okay, okay. I was done.', 'He just keeps STARING.', 'Take it, cat. Enjoy.', 'I am not going to win this.'];
const KICK_LINES = [
  'Manager: “Sir, these tables are for... is that a cat?”',
  'A family of nine: “We need this table. All of it. Including you.”',
  'Bachelorette party: “Ew, the cat’s in our seats!”',
  'Guy in a Raiders jersey: “Shoo. SHOO.”',
];

const tmp = new THREE.Vector3();
/** Seated on a chair 0.45 m high, a person's feet reach the floor. */
const SEATED_Y = -0.38;
const TABLE_TOP = 0.77;

export interface RestaurantCallbacks {
  getCash: () => number;
  spend: (n: number) => void;
  toast: (msg: string, ms?: number) => void;
  onAte: (place: RestaurantDef, item: MenuItem) => void;
  onKicked: (place: RestaurantDef) => void;
  onTableWon: (place: RestaurantDef) => void;
  sfxCash: () => void;
  sfxBad: () => void;
}

/** In-N-Out chaos + Whataburger peace. Lou orders, waits for his number, then fights for a table. */
export class RestaurantSystem {
  private readonly places: Place[] = [];
  private seq = 0;
  private readonly dialog: HTMLDialogElement;
  /** What Lou is doing with food right now. */
  cat: { place: Place | null; state: 'idle' | 'ordered' | 'ready' | 'carrying' | 'eating'; number: number; timer: number; item: MenuItem | null; table: RestaurantTable | null } = {
    place: null,
    state: 'idle',
    number: 0,
    timer: 0,
    item: null,
    table: null,
  };
  readonly burger: THREE.Group;
  /** In a real-size store: who Lou stands beside with his tray, waiting for the seat. */
  private stared: Diner | null = null;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly crowd: StripCrowdSystem,
    defs: RestaurantDef[],
    private readonly cb: RestaurantCallbacks
  ) {
    this.burger = new THREE.Group();
    this.serve(null);
    this.burger.visible = false;
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'casino-dialog food-dialog';
    this.dialog.setAttribute('closedby', 'any');
    document.getElementById('game-root')!.append(this.dialog);
    for (const def of defs) for (const _ of this.fill(this.placeOf(def))) void _;
  }

  /** A restaurant came with its district (true-size map). The one of that name that was here before goes on where it was: its number, and Lou's order. */
  join(def: RestaurantDef): void {
    const place = this.placeOf(def);
    if (place.open && place.def === def && (place.filling || place.workers.length)) return;
    place.def = def;
    place.open = true;
    place.filling = this.fill(place);
    def.numberBoard?.set(place.serving);
  }

  /** What Lou holds: the old map's burger, or his order at its real size: the whole tray, or (`eating`) one thing in his paws and the rest on the table. */
  private serve(item: MenuItem | null, eating = false): void {
    this.burger.clear();
    if (!item?.meal) {
      this.burger.scale.setScalar(1.6);
      this.burger.add(...burgerTray().children);
      return;
    }
    this.burger.scale.setScalar(1);
    if (!eating) {
      this.burger.add(mealMesh(item.meal, true));
      return;
    }
    const held = mealMesh(inHand(item.meal), false);
    const rest = mealMesh(without(item.meal), true);
    rest.position.set(0, TABLE_TOP - 0.92, 0.05); // he sits 0.42 up with this group 0.5 over his feet
    this.burger.add(held, rest);
  }

  /** Its district unloads: its people go, and Lou's order is kept for when he is back. */
  leave(def: RestaurantDef): void {
    const place = this.places.find((p) => p.def === def);
    if (!place) return;
    if (this.cat.table && this.cat.place === place) {
      this.cat.table = null;
      this.cat.state = 'carrying';
      this.serve(this.cat.item);
      this.burger.visible = true;
    }
    for (const n of [...place.workers, ...place.diners]) {
      n.speechSprite?.material.map?.dispose();
      n.speechSprite?.material.dispose();
      n.speechSprite?.removeFromParent();
      n.speechSprite = null;
      n.mesh.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());
      this.scene.remove(n.mesh);
    }
    place.workers.length = 0;
    place.diners.length = 0;
    place.filling = null;
    place.open = false;
  }

  private placeOf(def: RestaurantDef): Place {
    let place = this.places.find((p) => p.def.name === def.name);
    if (!place) this.places.push((place = { def, diners: [], workers: [], serving: 60 + Math.floor(Math.random() * 20), open: true, filling: null }));
    return place;
  }

  /**
   * PR check only (`__game.resetSim`): note who sits, queues and waits where once the game is up; the function it
   * returns puts the diners, the tables, the serving number and Lou's order back like that.
   */
  captureHome(): () => void {
    const diners = this.places.flatMap((p) => p.diners).map((d) => ({ d, state: d.state, timer: d.timer, target: d.target.clone(), table: d.table, walkPhase: d.walkPhase, pos: d.mesh.position.clone(), ry: d.mesh.rotation.y, tray: d.tray.visible, speech: d.speechSprite, speechTimer: d.speechTimer }));
    const tables = this.places.flatMap((p) => p.def.tables).map((t) => ({ t, taken: t.taken }));
    const serving = this.places.map((p) => ({ p, serving: p.serving }));
    return () => {
      for (const h of diners) {
        const d = h.d;
        if (d.speechSprite && d.speechSprite !== h.speech) {
          d.mesh.remove(d.speechSprite);
          d.speechSprite.material.map?.dispose();
          d.speechSprite.material.dispose();
        }
        d.speechSprite = h.speech;
        d.speechTimer = h.speechTimer;
        d.state = h.state;
        d.timer = h.timer;
        d.target.copy(h.target);
        d.table = h.table;
        d.walkPhase = h.walkPhase;
        d.mesh.position.copy(h.pos);
        d.mesh.rotation.set(0, h.ry, 0);
        d.tray.visible = h.tray;
      }
      for (const h of tables) h.t.taken = h.taken;
      for (const h of serving) h.p.serving = h.serving;
      this.cat = { place: null, state: 'idle', number: 0, timer: 0, item: null, table: null };
      this.burger.visible = false;
    };
  }

  isOpen(): boolean {
    return this.dialog.open;
  }

  /** Its staff and its customers, one a step. */
  private *fill(place: Place): Generator<void> {
    const { def } = place;
    const nth = this.places.indexOf(place);
    for (const [i, w] of def.workers.entries()) {
      const rig = buildHuman(200 + i + nth * 7, def.kind === 'innout' ? 'worker' : 'tourist', 'none');
      rig.group.position.copy(w);
      tmp.copy(def.door).sub(w);
      const spot = def.staff?.[i] ?? null;
      rig.group.rotation.y = spot ? spot.yaw : Math.atan2(tmp.x, tmp.z);
      this.scene.add(rig.group);
      const tray = spot?.job === 'carry' ? mealMesh(def.menu![0].meal!, true) : null;
      if (tray) {
        tray.position.set(0, 1.13, 0.44);
        rig.group.add(tray);
      }
      place.workers.push({ ...rig, mesh: rig.group, speechSprite: null, speechTimer: 0, spot, tray });
      yield;
    }
    if (def.kind === 'innout') {
      // Packed: almost every table taken, a line out the door
      for (const [i, t] of def.tables.entries()) {
        if (def.menu ? i % 5 === 3 : i % 7 === 3) continue;
        const d = this.newDiner(place, t.pos);
        this.seat(d, t);
        d.timer = 4 + Math.random() * 30;
        yield;
      }
      for (let i = 0; i < Math.min(def.lineAtStart ?? 9, def.queue.length); i++) {
        const d = this.newDiner(place, def.queue[i]);
        d.state = 'queue';
        d.target.copy(def.queue[i]);
        if (def.menu) d.mesh.rotation.y = Math.atan2(def.queue[0].x - def.queue[1].x, def.queue[0].z - def.queue[1].z);
        yield;
      }
      for (let i = 0; i < 2; i++) {
        const d = this.newDiner(place, def.waits ? def.waits[i] : tmp.copy(def.pickup).add(new THREE.Vector3(i - 0.5, 0, 1.2)));
        if (def.waits) d.mesh.rotation.y = Math.atan2(def.pickup.x - def.waits[i].x, def.pickup.z - def.waits[i].z);
        d.state = 'waiting';
        d.timer = 2 + i * 4;
      }
    } else {
      // One customer, asleep, since Tuesday
      const t = def.tables[def.tables.length - 1];
      const d = this.newDiner(place, t.pos);
      this.seat(d, t);
      d.state = 'sleeping';
      this.crowd.say(d, 'Zzz…', 9999, '#888888');
    }
  }

  private newDiner(place: Place, at: THREE.Vector3): Diner {
    const rig = buildHuman(300 + this.seq * 3, 'tourist', this.seq % 4 === 0 ? 'bag' : 'none');
    rig.group.position.copy(at);
    this.scene.add(rig.group);
    const { menu } = place.def;
    const meal = menu?.[(this.seq * 5) % menu.length].meal;
    const tray = meal ? mealMesh(meal, true) : burgerTray();
    let rest: THREE.Object3D | null = null;
    let bite: THREE.Object3D | null = null;
    if (meal) {
      tray.position.set(0, 1.13, 0.44);
      rest = mealMesh(without(meal), true);
      rest.position.set(0, TABLE_TOP - SEATED_Y, 0.66);
      bite = mealMesh(inHand(meal), false);
      bite.position.set(0, -0.33, 0.05);
      bite.rotation.x = 1.6;
      rest.visible = bite.visible = false;
      rig.group.add(rest);
      rig.rightFore.add(bite);
    } else {
      tray.scale.setScalar(1.8);
      tray.position.set(0, 1.08, 0.32);
    }
    tray.visible = false;
    rig.group.add(tray);
    const d: Diner = { ...rig, id: `d${this.seq++}`, mesh: rig.group, state: 'queue', timer: 0, target: at.clone(), table: null, speechSprite: null, speechTimer: 0, walkPhase: 0, tray, rest, bite, path: [] };
    place.diners.push(d);
    return d;
  }

  private seat(d: Diner, t: RestaurantTable): void {
    d.table = t;
    t.taken = d.id;
    d.state = 'eating';
    d.timer = 18 + Math.random() * 25;
    d.mesh.position.set(t.pos.x, t.pos.y + SEATED_Y, t.pos.z);
    d.mesh.rotation.y = t.yaw;
    if (d.rest) poseRig(d, 0, 0);
    sitRig(d, true);
    d.tray.visible = !d.rest;
    if (d.rest) d.rest.visible = d.bite!.visible = true;
  }

  private standUp(d: Diner): void {
    if (d.table && d.table.taken === d.id) d.table.taken = null;
    d.mesh.position.y = d.table ? d.table.pos.y : d.mesh.position.y;
    d.path = [...(d.table?.via ?? [])].reverse();
    d.table = null;
    sitRig(d, false);
    if (d.rest) d.rest.visible = d.bite!.visible = false;
  }

  /** What's near Lou (for prompts and the [F] key). */
  nearest(pos: THREE.Vector3): { place: Place; what: 'counter' | 'pickup' | 'table'; table?: RestaurantTable } | null {
    for (const place of this.places) {
      if (!place.open) continue;
      const b = place.def.bounds;
      if (pos.x < b.minX - 2 || pos.x > b.maxX + 2 || pos.z < b.minZ - 2 || pos.z > b.maxZ + 2) continue;
      if (this.cat.state === 'ready' && this.cat.place === place && pos.distanceTo(place.def.pickup) < 2.4) return { place, what: 'pickup' };
      if (this.cat.state === 'carrying') {
        const off = (t: RestaurantTable): number => Math.hypot(pos.x - t.pos.x, pos.z - t.pos.z);
        const free = place.def.tables.filter((t) => !t.taken && off(t) < 1.8);
        if (place.def.menu) free.sort((a, c) => off(a) - off(c));
        if (free.length) return { place, what: 'table', table: free[0] };
      }
      if (this.cat.state === 'idle' && pos.distanceTo(place.def.counter) < 2.6) return { place, what: 'counter' };
    }
    return null;
  }

  promptFor(pos: THREE.Vector3): string | null {
    const n = this.nearest(pos);
    const at = n?.place ?? this.cat.place;
    if (at?.def.menu) return n || this.cat.state === 'eating' || at.def.door.distanceTo(pos) < 30 ? this.promptReal(n, at) : null; // (away from it other prompts count)
    if (this.cat.state === 'eating') return `Eating at ${this.cat.place!.def.name}… (${Math.ceil(this.cat.timer)}s) — [G] get up`;
    if (!n) {
      if (this.cat.state === 'ordered') return `Order #${this.cat.number} — wait for your number (${Math.ceil(this.cat.timer)}s)`;
      if (this.cat.state === 'ready') return `Order #${this.cat.number} is READY — grab it at the pickup counter`;
      if (this.cat.state === 'carrying') return this.cat.place?.def.kind === 'whataburger' ? 'Pick a table and press [F] (take your time)' : 'Find a FREE table and press [F] — move fast, it’s a war zone';
      return null;
    }
    if (n.what === 'counter') return n.place.def.kind === 'innout' ? 'Press [F] to order at In-N-Out (the line is real)' : 'Press [F] to order at Whataburger (no line. no anything.)';
    if (n.what === 'pickup') return `Press [F] to grab order #${this.cat.number}`;
    return 'Press [F] to CLAIM this table!';
  }

  /** The same for a real-size store. */
  private promptReal(n: ReturnType<RestaurantSystem['nearest']>, place: Place): string | null {
    const c = this.cat;
    if (c.state === 'eating') return `Eating (${Math.ceil(c.timer)}s). [G] to get up`;
    if (n?.what === 'counter') return 'Press [F] to order at In-N-Out';
    if (n?.what === 'pickup') return `Press [F] to take order ${c.number}`;
    if (n?.what === 'table') return 'Press [F] to take this seat';
    if (c.state === 'ordered') return `Lou is number ${c.number}. They just called ${place.serving}`;
    if (c.state === 'ready') return `Number ${c.number} is up: Lou’s order is at the pickup counter`;
    if (c.state === 'carrying') return this.stared ? 'Taken. Stay close and stare: they get up sooner' : 'Find a free seat and press [F]. Quick, they are circling';
    return null;
  }

  /** [F] near a restaurant. Returns true if it handled the key. */
  interact(pos: THREE.Vector3): boolean {
    const n = this.nearest(pos);
    const { place, state } = this.cat;
    if (!n && place?.def.menu && place.open && state !== 'idle' && inside(place.def.bounds, pos)) {
      this.cb.toast(this.stared ? 'That seat is taken. Stay close and stare: they get up sooner.' : state === 'carrying' ? 'Walk right up to a seat. If it is taken, stand there and stare.' : this.promptReal(null, place)!);
      return true;
    }
    if (!n) return false;
    if (n.what === 'counter') {
      this.openMenu(n.place);
      return true;
    }
    if (n.what === 'pickup') {
      this.cat.state = 'carrying';
      this.serve(this.cat.item);
      this.burger.visible = true;
      this.cb.toast('Got the food. Now find a table before someone else does.');
      return true;
    }
    if (n.what === 'table' && n.table) {
      this.cat.state = 'eating';
      this.cat.table = n.table;
      n.table.taken = 'cat';
      this.cat.timer = 10;
      this.serve(this.cat.item, true);
      this.cb.onTableWon(n.place.def);
      // Anyone else rushing this table now has a problem with Lou
      for (const d of n.place.diners) {
        if (d.state === 'seeking' && d.table === n.table) {
          d.table = null;
          d.state = 'waiting';
          this.crowd.say(d, ['Are you KIDDING me?', 'A CAT took my table!', 'Unbelievable. Vegas.'][Math.floor(Math.random() * 3)], 2.6, '#ff4d4d');
        }
      }
      if (n.place.def.menu) this.cb.toast('SEAT SECURED. Eat fast, they are circling.');
      else this.cb.toast(n.place.def.kind === 'innout' ? 'TABLE SECURED. Eat fast — they’re circling.' : 'Plenty of tables. All of them, actually.');
      return true;
    }
    return false;
  }

  private openMenu(place: Place): void {
    if (place.def.menu) return this.openRealMenu(place, place.def.menu);
    const items = MENUS[place.def.kind];
    const isIno = place.def.kind === 'innout';
    this.dialog.classList.toggle('food-dialog--wb', !isIno);
    this.dialog.innerHTML = `
      <div class="casino-header"><div><h1>${isIno ? 'In-N-Out Burger' : 'Whataburger'}</h1>
      <p class="casino-sub">${isIno ? `Line: ${place.diners.filter((d) => d.state === 'queue').length} people deep • Now serving #${place.serving}` : 'Line: none • Cashier: barely conscious'}</p></div>
      <div class="casino-bank-wrap"><span class="stat-label">Cash</span><strong class="casino-bank">$${this.cb.getCash()}</strong></div></div>
      <div class="abc-grid">${items
        .map((it, i) => `<button type="button" class="abc-card" data-food="${i}">${shopIcon({ id: `${place.def.kind}-${i}`, name: it.name, desc: it.blurb, cat: 'Food' })}<strong>${it.name}</strong><span>${it.blurb}</span><em>$${it.price}</em></button>`)
        .join('')}</div>
      <p class="casino-result">${isIno ? 'Tip: your number gets called, THEN you fight for a table.' : '“You’re our first customer since Tuesday.”'}</p>
      <form method="dialog" class="casino-footer"><button type="submit" class="action-btn">Never mind</button></form>`;
    this.dialog.querySelectorAll<HTMLButtonElement>('[data-food]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const item = items[Number(btn.dataset.food)];
        if (this.cb.getCash() < item.price) {
          this.cb.sfxBad();
          this.dialog.querySelector('.casino-result')!.textContent = `That’s $${item.price}. Go hustle some tourists first.`;
          return;
        }
        this.cb.spend(item.price);
        this.cb.sfxCash();
        this.cat.place = place;
        this.cat.item = item;
        this.cat.number = place.serving + (isIno ? 3 + place.diners.filter((d) => d.state === 'queue').length : 1);
        this.cat.timer = isIno ? 14 + Math.random() * 8 : 3;
        this.cat.state = 'ordered';
        this.dialog.close();
        this.cb.toast(isIno ? `Order #${this.cat.number}. ${Math.round(this.cat.timer)} seconds. Stake out a table.` : `Order #${this.cat.number}. It’s already sitting under a heat lamp. Has been for a while.`);
      })
    );
    if (!this.dialog.open) this.dialog.showModal();
  }

  /** A real-size store: everything it makes, at the prices on its board. */
  private openRealMenu(place: Place, menu: readonly MenuItem[]): void {
    const cash = this.cb.getCash();
    const inLine = place.diners.filter((d) => d.state === 'queue').length;
    const card = (it: MenuItem): string =>
      `<button type="button" class="food-row" data-food="${menu.indexOf(it)}"><strong>${it.name}</strong><span>${it.blurb}</span><em>${it.cents ? `${dollars(it.cents)}<small>$${it.price} with tax</small>` : 'Free'}</em></button>`;
    const part = (title: string, some: readonly MenuItem[]): string => `<h2>${title}</h2><div class="food-list">${some.map(card).join('')}</div>`;
    this.dialog.classList.remove('food-dialog--wb');
    this.dialog.innerHTML = `
      <div class="casino-header"><div><h1>In-N-Out Burger</h1>
      <p class="casino-sub">${inLine} in line. They just called ${place.serving}.</p></div>
      <div class="casino-bank-wrap"><span class="stat-label">Cash</span><strong class="casino-bank">$${cash}</strong></div></div>
      <p class="casino-result" role="status">${cash ? 'Order, wait for your number, then find a seat.' : 'No money yet? The water is free. For a burger: walk up to a tourist outside and press [B] for a tip.'}</p>
      ${part('On the board', menu.filter((it) => it.cents && !it.offBoard))}
      ${part('Not on the board', menu.filter((it) => !it.cents || it.offBoard))}
      <form method="dialog" class="casino-footer"><button type="submit" class="action-btn">Never mind</button></form>`;
    this.dialog.querySelectorAll<HTMLButtonElement>('[data-food]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const item = menu[Number(btn.dataset.food)];
        const has = this.cb.getCash();
        if (has < item.price) {
          this.cb.sfxBad();
          const line = this.dialog.querySelector('.casino-result')!;
          line.textContent = `That is $${item.price} with tax, and Lou has $${has}. Tourists tip a cat: walk up to one and press [B]. The cup of water is free.`;
          line.scrollIntoView({ block: 'nearest' });
          return;
        }
        const c = this.cat;
        c.place = place;
        c.item = item;
        this.dialog.close();
        if (!item.price) {
          c.state = 'carrying';
          this.serve(item);
          this.burger.visible = true;
          this.cb.toast('One free cup of water. Find a seat.');
          return;
        }
        this.cb.spend(item.price);
        this.cb.sfxCash();
        c.number = place.serving + 3 + Math.min(4, inLine);
        c.timer = 14 + Math.random() * 8;
        this.callEvery = c.timer / (c.number - place.serving);
        c.state = 'ordered';
        this.cb.toast(`Lou is number ${c.number}. They just called ${place.serving}.`);
      })
    );
    if (!this.dialog.open) this.dialog.showModal();
    this.dialog.scrollTop = 0;
  }

  /** Seconds between two numbers while Lou waits for his. */
  private callEvery = 4;

  /** The next number is up. */
  private callOut(place: Place, n: number, text: string, secs: number): void {
    place.serving = n;
    place.def.numberBoard?.set(n);
    const w = place.workers.find((x) => x.spot?.job === 'call') ?? place.workers[2] ?? place.workers[0];
    if (w) this.crowd.say(w, text, secs, '#ffc72c');
  }

  /** Lou walked off / got kicked: lose the seat. */
  private catLoseTable(reason: string): void {
    if (this.cat.table && this.cat.table.taken === 'cat') this.cat.table.taken = null;
    this.cat.table = null;
    this.cat.state = 'carrying';
    this.serve(this.cat.item);
    this.burger.visible = true;
    this.cb.toast(reason, 4200);
  }

  /** Lou pressed G / moved while eating. */
  getUp(): void {
    if (this.cat.state !== 'eating') return;
    this.catLoseTable('Lou got up. The table was taken before his butt left the seat.');
  }

  /** Per-frame. Returns the seat to pin Lou to while eating, else null. */
  update(dt: number, t: number, catPos: THREE.Vector3): { pos: THREE.Vector3; yaw: number } | null {
    if (this.cat.state === 'carrying' && this.cat.place?.def.menu && this.cat.place.def.door.distanceTo(catPos) > 60) {
      this.cat.state = 'idle';
      this.cat.place = null;
      this.burger.visible = false;
      this.cb.toast('Lou ate it on the walk. Without a seat it does not count.');
    }
    this.stared = this.cat.state === 'carrying' && this.cat.place?.def.menu ? besideHim(this.cat.place.diners, catPos) : null;
    for (const place of this.places) {
      if (!place.open) continue;
      if (place.filling?.next().done) place.filling = null;
      const away = place.def.door.distanceTo(catPos);
      const near = away < 90;
      // the staff behind the counter show out to 160 m; the diners, small by 70 m and mostly behind glass, are drawn only that far
      const show = away < 160;
      const showDiners = away < 70;
      for (const w of place.workers) w.mesh.visible = show;
      for (const d of place.diners) d.mesh.visible = showDiners && !(place.def.menu && inTheWay(d.mesh.position, catPos));
      for (const w of place.workers) {
        this.crowd.tickSpeech(w, dt);
        if (w.spot) {
          if (near) work(w, w.spot, dt, t);
          continue;
        }
        w.rightArm.rotation.x = -0.6 + Math.sin(t * 6 + w.mesh.position.x) * 0.3;
      }
      if (place.def.kind === 'innout' && near && Math.random() < dt * 0.08) {
        // (while Lou waits in a real-size store, the numbers come up to his: below)
        if (!(place.def.menu && this.cat.place === place && this.cat.state === 'ordered')) this.callOut(place, place.serving + 1, `NUMBER ${place.serving + 1}!`, 2.2);
      }
      for (const d of place.diners) this.updateDiner(place, d, dt, t, near);
    }

    // Lou's order flow
    const c = this.cat;
    if (c.state === 'ordered') {
      c.timer -= dt;
      if (c.place?.def.menu && c.timer > 0 && c.number - Math.ceil(c.timer / this.callEvery) > c.place.serving) this.callOut(c.place, c.place.serving + 1, `NUMBER ${c.place.serving + 1}!`, 2.2);
      if (c.timer <= 0 && c.place) {
        c.state = 'ready';
        this.callOut(c.place, c.number, `NUMBER ${c.number}! …FOR A CAT?`, 3.5);
        this.cb.toast(`🔔 NUMBER ${c.number}! Lou’s order is up.`);
      }
    }
    if (c.state === 'eating' && c.table && c.place) {
      c.timer -= dt;
      // In-N-Out is a battlefield: you can get booted mid-burger
      if (c.place.def.kind === 'innout' && Math.random() < dt * 0.035) {
        this.cb.onKicked(c.place.def);
        this.catLoseTable(`${KICK_LINES[Math.floor(Math.random() * KICK_LINES.length)]} Lou was booted from the table!`);
        return null;
      }
      if (c.timer <= 0) {
        const item = c.item!;
        c.table.taken = null;
        this.cb.onAte(c.place.def, item);
        c.state = 'idle';
        c.table = null;
        c.place = null;
        this.burger.visible = false;
        return null;
      }
      return { pos: tmp.copy(c.table.pos).setY(c.table.pos.y + 0.42), yaw: c.table.yaw };
    }
    return null;
  }

  private updateDiner(place: Place, d: Diner, dt: number, t: number, near: boolean): void {
    this.crowd.tickSpeech(d, dt);
    if (this.crowd.tickKnock(d, dt)) return;
    if (!near && d.state !== 'eating' && d.state !== 'sleeping') return;
    const real = !!place.def.menu;
    const walkTo = (target: THREE.Vector3, speed: number): boolean => {
      tmp.copy(d.path[0] ?? target).sub(d.mesh.position);
      tmp.y = 0;
      const dist = tmp.length();
      if (dist < 0.25) {
        if (d.path.length) {
          d.path.shift();
          return false;
        }
        poseRig(d, 0, 0);
        if (real) {
          idleRig(d, t, d.mesh.id % 13, 1);
          if (d.tray.visible) carryPose(d);
        }
        return true;
      }
      tmp.normalize();
      d.mesh.position.addScaledVector(tmp, Math.min(dist, speed * dt));
      d.mesh.rotation.y = Math.atan2(tmp.x, tmp.z);
      d.walkPhase += dt * speed * 4;
      poseRig(d, d.walkPhase, 1.1);
      if (real && d.tray.visible) carryPose(d);
      return false;
    };
    switch (d.state) {
      case 'sleeping':
        d.head.rotation.x = 0.6 + Math.sin(t * 0.8) * 0.05;
        break;
      case 'eating':
        d.timer -= dt;
        // a cat with a tray who stands and stares gets the seat sooner: whoever he waits beside is always somebody who gets up
        if (real && this.cat.state === 'carrying' && this.cat.place === place && this.stared === d) {
          d.timer -= dt * 4;
          if (d.timer <= 0) this.crowd.say(d, STARED[d.mesh.id % STARED.length], 2.6);
        }
        if (d.rest) {
          // elbow on the table, a bite now and then
          const up = THREE.MathUtils.smoothstep(Math.sin(t * 0.8 + d.mesh.id * 1.7), 0.1, 0.8);
          d.rightArm.rotation.set(-0.75 - 0.2 * up, 0, 0.12);
          d.rightFore.rotation.x = -1.0 - 1.15 * up;
          d.leftArm.rotation.set(-0.7, 0, 0.05);
          d.leftFore.rotation.x = -0.95;
          d.head.rotation.set(0.12 + 0.1 * up, Math.sin(t * 0.37 + d.mesh.id) * 0.35 * (1 - up), 0);
        } else d.rightArm.rotation.x = -1.2 + Math.max(0, Math.sin(t * 2.2 + d.mesh.position.x)) * -0.5;
        if (d.timer <= 0) {
          this.standUp(d);
          d.tray.visible = false;
          d.state = 'leaving';
        }
        break;
      case 'leaving':
        if (walkTo(place.def.door, 1.6)) {
          // Rejoin at the back of the line (In-N-Out never empties)
          d.state = 'queue';
          d.target.copy(place.def.queue[place.def.queue.length - 1]);
          d.path = [...(place.def.tail ?? [])];
        }
        break;
      case 'queue': {
        const inLine = place.diners.filter((x) => x.state === 'queue');
        const idx = inLine.indexOf(d);
        const spot = place.def.queue[Math.min(idx, place.def.queue.length - 1)];
        walkTo(spot, 1.2);
        if (idx === 0 && Math.random() < dt * 0.18) {
          d.state = 'waiting';
          d.timer = 6 + Math.random() * 8;
          if (place.def.waits) d.target.copy(place.def.waits[place.diners.filter((x) => x !== d && x.state === 'waiting').length % place.def.waits.length]);
          else d.target.copy(place.def.pickup).add(new THREE.Vector3((Math.random() - 0.5) * 2, 0, 1 + Math.random()));
        }
        break;
      }
      case 'waiting':
        walkTo(d.target, 1.3);
        d.timer -= dt;
        if (d.timer <= 0) {
          d.tray.visible = true;
          const free = place.def.tables.filter((tb) => !tb.taken && !place.diners.some((o) => o.state === 'seeking' && o.table === tb));
          if (free.length) {
            free.sort((a, b2) => a.pos.distanceTo(d.mesh.position) - b2.pos.distanceTo(d.mesh.position));
            d.table = free[0];
            d.state = 'seeking';
            d.path = [...(free[0].via ?? [])];
          } else {
            d.timer = 2 + Math.random() * 3; // hovering… circling…
            if (Math.random() < 0.35) this.crowd.say(d, ['Anyone leaving??', 'Are you done with that?', 'I’ll stand. It’s FINE.'][Math.floor(Math.random() * 3)], 2.2);
          }
        }
        break;
      case 'seeking': {
        const tb = d.table!;
        if (tb.taken) {
          // Someone (maybe Lou) beat them to it
          d.state = 'waiting';
          d.timer = 1.5;
          d.table = null;
          d.path = [];
          if (Math.random() < 0.5) this.crowd.say(d, RUSH_LINES[Math.floor(Math.random() * RUSH_LINES.length)], 2.4, '#ff4d4d');
          break;
        }
        // Two people racing for the same table → shoving match
        const rival = place.diners.find((o) => o !== d && o.state === 'seeking' && o.table === tb);
        if (rival && rival.mesh.position.distanceTo(d.mesh.position) < 1.2) {
          const loser = Math.random() < 0.5 ? d : rival;
          const winner = loser === d ? rival : d;
          this.crowd.knockdown(loser, loser.mesh.position.x - winner.mesh.position.x, loser.mesh.position.z - winner.mesh.position.z, 3.5);
          this.crowd.say(winner, RUSH_LINES[Math.floor(Math.random() * RUSH_LINES.length)], 2.4, '#ff4d4d');
          this.crowd.say(loser, 'OW! My fries!', 2.2);
          loser.table = null;
          loser.state = 'waiting';
          loser.timer = 4;
          loser.path = [];
        }
        if (walkTo(tb.pos, 2.6)) this.seat(d, tb);
        break;
      }
    }
  }
}

const inside = (b: RestaurantDef['bounds'], p: THREE.Vector3): boolean => p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ;

/** The nearest of those who eat, within the reach of a seat (nearest()). */
function besideHim(diners: readonly Diner[], p: THREE.Vector3): Diner | null {
  let best: Diner | null = null;
  let least = 1.8;
  for (const d of diners) {
    const off = Math.hypot(d.mesh.position.x - p.x, d.mesh.position.z - p.z);
    if (d.state !== 'eating' || off >= least) continue;
    least = off;
    best = d;
  }
  return best;
}

/** The order without what is eaten first. */
const without = (m: NonNullable<MenuItem['meal']>): NonNullable<MenuItem['meal']> => {
  const rest = { ...m };
  delete rest[m.burger ? 'burger' : m.fries ? 'fries' : 'cup'];
  return rest;
};

/** Both hands under the tray. */
function carryPose(r: Rig): void {
  r.leftArm.rotation.set(-0.55, 0, 0.02);
  r.rightArm.rotation.set(-0.55, 0, -0.02);
  r.leftFore.rotation.x = r.rightFore.rotation.x = -1.0;
}

/** Whether somebody stands between the camera and Lou, close to the line of sight: a stranger's back must not fill the picture. */
function inTheWay(p: THREE.Vector3, cat: THREE.Vector3): boolean {
  const { cam } = viewer;
  const dx = cat.x - cam.x;
  const dz = cat.z - cam.z;
  const far = Math.hypot(dx, dz);
  if (far < 0.5 || far > 14) return false;
  const along = ((p.x - cam.x) * dx + (p.z - cam.z) * dz) / far;
  if (along < -0.4 || along > far - 0.7) return false;
  return Math.abs((p.x - cam.x) * dz - (p.z - cam.z) * dx) / far < 0.45;
}

/** One of the staff at their job. */
function work(w: Worker, spot: StaffSpot, dt: number, t: number): void {
  const n = w.mesh.id * 1.3;
  if (spot.job === 'carry' && spot.to) {
    // wait for a tray, walk it to the counter, put it down, go back for the next
    const WALK_S = 2.4;
    const u = (t + n) % (2 * WALK_S + 4);
    const out = u < 2.5 ? 0 : u < 2.5 + WALK_S ? (u - 2.5) / WALK_S : u < 4 + WALK_S ? 1 : 1 - (u - 4 - WALK_S) / WALK_S;
    const going = u >= 2.5 && u < 2.5 + WALK_S;
    const back = u >= 4 + WALK_S;
    w.mesh.position.lerpVectors(spot.pos, spot.to, out);
    const there = Math.atan2(spot.to.x - spot.pos.x, spot.to.z - spot.pos.z);
    const want = going || (out === 1 && !back) ? there : back ? there + Math.PI : spot.yaw;
    w.mesh.rotation.y += Math.atan2(Math.sin(want - w.mesh.rotation.y), Math.cos(want - w.mesh.rotation.y)) * Math.min(1, dt * 7);
    poseRig(w, t * 6.5, going || back ? 1 : 0);
    w.tray!.visible = u > 1.8 && u < 2.9 + WALK_S;
    if (w.tray!.visible) carryPose(w);
    return;
  }
  idleRig(w, t, n, dt);
  const s = Math.sin(t * 2.4 + n);
  const beat = Math.max(0, Math.sin(t * 1.1 + n));
  w.leftArm.rotation.set(-0.5, 0, 0.06);
  w.leftFore.rotation.x = -0.9;
  w.rightArm.rotation.set(-0.5, 0, -0.06);
  w.rightFore.rotation.x = -0.9;
  w.head.rotation.set(0.25, 0, 0);
  if (spot.job === 'till') {
    // looks up at the guest, then types it in
    const typing = Math.sin(t * 0.7 + n) > 0;
    w.head.rotation.set(typing ? 0.32 : 0.02, typing ? 0 : Math.sin(t * 0.9 + n) * 0.15, 0);
    w.rightArm.rotation.x = -0.62;
    w.rightFore.rotation.x = -0.75 + (typing ? Math.sin(t * 11) * 0.07 : 0);
  } else if (spot.job === 'grill') {
    // the spatula goes under, up and over
    w.rightArm.rotation.set(-0.7 - 0.12 * beat, 0, 0.15 * s);
    w.rightFore.rotation.x = -0.5 - 0.65 * beat * beat;
  } else if (spot.job === 'fry') {
    // shakes the basket
    w.rightArm.rotation.x = -0.62;
    w.rightFore.rotation.x = -0.72 + (beat > 0.3 ? Math.sin(t * 13) * 0.12 : 0);
    w.leftArm.rotation.x = -0.2;
    w.leftFore.rotation.x = -0.4;
  } else if (spot.job === 'wrap') {
    w.leftArm.rotation.set(-0.6, 0, -0.1 + 0.12 * s);
    w.rightArm.rotation.set(-0.6, 0, 0.1 + 0.12 * s);
    w.leftFore.rotation.x = -0.75 - 0.14 * s;
    w.rightFore.rotation.x = -0.75 + 0.14 * s;
  } else {
    // calls the numbers: looks over the room
    w.head.rotation.set(0, Math.sin(t * 0.6 + n) * 0.5, 0);
    w.leftFore.rotation.x = w.rightFore.rotation.x = -0.75;
  }
}
