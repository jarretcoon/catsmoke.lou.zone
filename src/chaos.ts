import * as THREE from 'three';
import type { PlatformBox } from './world/builder';
import type { PursuerNPC, StripCrowdSystem } from './npcs';
import { bakeGroup } from './meshBake';
import { sirenColors } from './motionPref';
import { cues, type ChaseSource } from './sound/cues';
import { basic, mat, mesh } from './world/props';
import { buildChaseVehicle, chaseSeat } from './world/vehicles';
import type { TrafficCar } from './world/strip';

// ============================================================ Degen Points (Goat-Simulator style score)
const RANKS: Array<[number, string]> = [
  [0, 'Stray'],
  [500, 'Alley Cat'],
  [2000, 'Strip Hustler'],
  [6000, 'Casino Menace'],
  [15000, 'Neon Nuisance'],
  [40000, 'Gigantic Degen'],
  [100000, 'Lou Legend'],
];

export function rankFor(points: number): { name: string; next: number | null } {
  let name = RANKS[0][1];
  let next: number | null = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (points >= RANKS[i][0]) {
      name = RANKS[i][1];
      next = RANKS[i + 1]?.[0] ?? null;
    }
  }
  return { name, next };
}

export class DegenScore {
  private pending = 0;
  private mult = 1;
  private timer = 0;
  private readonly root: HTMLElement;
  private readonly pointsEl: HTMLElement;
  private readonly rankEl: HTMLElement;
  private readonly comboEl: HTMLElement;
  private readonly popLayer: HTMLElement;

  constructor(
    private readonly getTotal: () => number,
    private readonly setTotal: (n: number) => void,
    private readonly onRankUp: (rank: string) => void
  ) {
    const host = document.getElementById('game-root')!;
    this.root = document.createElement('div');
    this.root.className = 'degen-hud';
    this.root.innerHTML = '<span class="degen-label">Degen Points</span><strong class="degen-points">0</strong><span class="degen-rank"></span><span class="degen-combo"></span>';
    this.pointsEl = this.root.querySelector('.degen-points')!;
    this.rankEl = this.root.querySelector('.degen-rank')!;
    this.comboEl = this.root.querySelector('.degen-combo')!;
    this.popLayer = document.createElement('div');
    this.popLayer.className = 'pop-layer';
    host.append(this.root, this.popLayer);
    this.render();
  }

  add(points: number, label: string): void {
    if (this.timer > 0) this.mult = Math.min(10, this.mult + 1);
    this.pending += points;
    this.timer = 3.5;
    this.popup(`${label} +${points}`, this.mult > 1 ? `×${this.mult}` : '');
    this.render();
  }

  update(dt: number): void {
    if (this.timer <= 0) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    const before = rankFor(this.getTotal()).name;
    const banked = this.pending * this.mult;
    this.setTotal(this.getTotal() + banked);
    if (this.mult > 1) this.popup(`COMBO ×${this.mult}! +${banked.toLocaleString()}`, '', true);
    this.pending = 0;
    this.mult = 1;
    const after = rankFor(this.getTotal()).name;
    if (after !== before) this.onRankUp(after);
    this.render();
  }

  private popup(text: string, badge: string, big = false): void {
    const el = document.createElement('div');
    el.className = big ? 'pop pop--big' : 'pop';
    el.textContent = text;
    if (badge) {
      const b = document.createElement('b');
      b.textContent = ` ${badge}`;
      el.append(b);
    }
    el.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 160)}px`);
    this.popLayer.append(el);
    window.setTimeout(() => el.remove(), 1700);
  }

  render(): void {
    const total = this.getTotal();
    this.pointsEl.textContent = total.toLocaleString();
    const r = rankFor(total);
    this.rankEl.textContent = r.next ? `${r.name} → ${r.next.toLocaleString()}` : r.name;
    this.comboEl.textContent = this.timer > 0 ? `+${this.pending} ×${this.mult}` : '';
    this.root.classList.toggle('degen-hud--combo', this.timer > 0);
  }
}

/** Paints a light's shape with how strong it is at each point (0 to 1 and a bit), for an additive material with vertex colours. */
function fade(g: THREE.BufferGeometry, at: (x: number, y: number, z: number) => number): void {
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(at(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

// ============================================================ Wanted level: Clark County Animal Control → Metro → helicopter
interface ChaseVehicle {
  group: THREE.Group;
  kind: 'van' | 'cop';
  laneX: number;
  dir: 1 | -1;
  /** 'taken': Lou has it (or ditched it); it is an ordinary car of the world now, and the wanted level lets go of it. */
  state: 'drive' | 'parked' | 'leave' | 'taken';
  lights: THREE.MeshBasicMaterial[];
  travelled: number;
  /** The car-system entry: Lou can take the cruiser or the truck like any car (it is in the world's traffic list). */
  car: TrafficCar;
}

/** Where the vans and cruisers drive: the kerb lane of the side that goes `dir` (1 = south) at `z`, or null where the road is not. */
export type ChaseRoad = (z: number, dir: 1 | -1) => { x: number; yaw: number } | null;

/** Metro's cruisers on the real-size map (src/realMap/pursuit.ts): they come after him over the lanes, wherever he is. */
export interface Squad {
  readonly units: readonly ChaseSource[];
  /** One of them has him in sight. */
  readonly sees: boolean;
  update(dt: number, stars: number): void;
  /** They let go of him: gone at once, or they drive off. */
  clear(now: boolean): void;
}

export interface WantedCallbacks {
  onBusted: (by: PursuerNPC) => void;
  onEscaped: (stars: number) => void;
  onStarsChanged: (stars: number) => void;
}

function chaseVehicle(kind: 'van' | 'cop', open = false): { group: THREE.Group; lights: THREE.MeshBasicMaterial[] } {
  // Shaped Metro cruiser / Animal Control truck with light bars; plain parts merge to a few draw calls.
  const built = buildChaseVehicle(kind, open);
  bakeGroup(built.group);
  return built;
}

export class WantedSystem {
  heat = 0;
  private unseen = 0;
  private spawnTimer = 0;
  private vehicles: ChaseVehicle[] = [];
  private heli: THREE.Group | null = null;
  private heliRotor: THREE.Mesh | null = null;
  private beamMat: THREE.MeshBasicMaterial | null = null;
  private clouds: Array<{ x: number; z: number; r: number; t: number }> = [];
  private lastSeen = new THREE.Vector3();
  private readonly hud: HTMLElement;
  private shownStars = -1;
  private readonly tmp = new THREE.Vector3();
  /** The real-size map's Boulevard, which bends (src/realMap/boulevard.ts); null: the old map's straight lanes. */
  road: ChaseRoad | null = null;
  /** The real-size map's cruisers, once their code is there; the ones below then stay the old map's. */
  squad: Squad | null = null;
  private readonly heard: ChaseSource[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly crowd: StripCrowdSystem,
    private readonly laneCenters: number[],
    private readonly cb: WantedCallbacks,
    /** The world's traffic list: the chase vehicles are cars in it, so Lou can take one. */
    private readonly traffic: () => TrafficCar[] = () => []
  ) {
    this.hud = document.createElement('div');
    this.hud.className = 'wanted-hud';
    this.hud.setAttribute('aria-label', 'Wanted level');
    document.getElementById('game-root')!.append(this.hud);
    this.renderHud(false);
  }

  get stars(): number {
    return Math.floor(this.heat);
  }

  /** Somebody who is after him has him in sight. */
  get watched(): boolean {
    return this.stars > 0 && this.unseen < 0.5;
  }

  crime(amount: number): void {
    const before = this.stars;
    this.heat = Math.min(5.99, this.heat + amount);
    this.unseen = 0;
    if (this.stars !== before) this.cb.onStarsChanged(this.stars);
  }

  /** A thick vape cloud: Animal Control can't see the cat inside it. */
  addCloud(x: number, z: number, r: number, seconds: number): void {
    this.clouds.push({ x, z, r, t: seconds });
  }

  /** Boutique disguise etc. */
  lose(starsToDrop: number): void {
    const before = this.stars;
    this.heat = Math.max(0, this.heat - starsToDrop);
    if (this.stars < 1) this.clearAll(false);
    if (this.stars !== before) this.cb.onStarsChanged(this.stars);
  }

  clearAll(now = true): void {
    this.squad?.clear(now);
    this.heat = 0;
    this.unseen = 0;
    for (const p of [...this.crowd.pursuers]) this.crowd.removePursuer(p);
    // a cruiser Lou is driving (or left standing) stays in the world as an ordinary car; the rest go
    for (const v of this.vehicles) if (v.state !== 'taken') this.drop(v);
    this.vehicles = this.vehicles.filter((v) => v.state === 'taken');
    if (this.heli) {
      this.scene.remove(this.heli);
      this.heli = null;
    }
    this.renderHud(false);
  }

  update(dt: number, t: number, cat: THREE.Vector3, opts: { riding: boolean; inCar: boolean; indoors: boolean; dark: number; floor?: number }): void {
    this.squad?.update(dt, this.stars);
    // for the sound (sound/chase.ts): the sirens follow these
    this.heard.length = 0;
    this.heard.push(...this.vehicles, ...(this.squad?.units ?? []));
    cues.chaseVehicles = this.heard;
    cues.chaseHeli = this.heli;
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      this.clouds[i].t -= dt;
      if (this.clouds[i].t <= 0) this.clouds.splice(i, 1);
    }
    const stars = this.stars;
    if (stars === 0) {
      if (this.crowd.pursuers.length || this.vehicles.some((v) => v.state !== 'taken') || this.heli) this.clearAll(false);
      this.heat = Math.max(0, this.heat - dt * 0.05);
      this.renderHud(false);
      return;
    }

    // ---- Who's looking ----
    const inCloud = this.clouds.some((c) => Math.hypot(cat.x - c.x, cat.z - c.z) < c.r);
    let seen = false;
    for (const p of this.crowd.pursuers) {
      const d = p.mesh.position.distanceTo(cat);
      const range = inCloud ? 2.5 : opts.indoors ? 14 : opts.riding ? 7 : 30;
      if (d < range && !p.knock) seen = true;
    }
    for (const v of this.vehicles) if (v.group.position.distanceTo(cat) < (inCloud ? 4 : 26)) seen = true;
    if (this.heli && !opts.indoors && !inCloud) seen = true;
    if (this.squad?.sees && !inCloud) seen = true;
    if (seen) {
      this.unseen = 0;
      this.lastSeen.copy(cat);
    } else {
      this.unseen += dt;
      if (this.unseen > 6 + stars * 1.5) {
        this.unseen = 0;
        this.heat = stars - 1 + 0.4;
        if (this.stars < 1) {
          this.cb.onEscaped(stars);
          this.clearAll(false);
          this.cb.onStarsChanged(0);
          return;
        }
        this.cb.onStarsChanged(this.stars);
      }
    }

    // ---- Units on foot ----
    const wantFoot = [0, 1, 2, 3, 4, 6][stars];
    this.spawnTimer -= dt;
    if (this.crowd.pursuers.length < wantFoot && this.spawnTimer <= 0) {
      this.spawnTimer = 2.2;
      let a = Math.random() * Math.PI * 2;
      const r = 34 + Math.random() * 10;
      // (nobody starts inside a wall)
      for (let i = 0; i < 8 && this.crowd.footing?.solid(cat.x + Math.cos(a) * r, 0, cat.z + Math.sin(a) * r); i++) a += 0.8;
      this.crowd.spawnPursuer(stars >= 4 && this.crowd.pursuers.length % 2 === 1 ? 'cop' : 'ac', cat.x + Math.cos(a) * r, cat.z + Math.sin(a) * r);
    }
    // Drop far-away stragglers so the chase stays local
    for (const p of [...this.crowd.pursuers]) if (p.mesh.position.distanceTo(cat) > 120) this.crowd.removePursuer(p);
    const target = seen || this.unseen < 2 ? cat : this.lastSeen;
    const caught = this.crowd.updatePursuers(dt, target, true, !opts.inCar && !opts.riding);
    if (caught) {
      this.cb.onBusted(caught);
      return;
    }

    // ---- Vans and cruisers on Las Vegas Blvd ----
    const wantVans = stars >= 3 ? 2 : stars >= 2 ? 1 : 0;
    const wantCops = stars >= 4 && !this.squad ? (stars >= 5 ? 2 : 1) : 0;
    const count = (k: 'van' | 'cop') => this.vehicles.filter((v) => v.kind === k && v.state !== 'leave').length;
    if (count('van') < wantVans) this.spawnVehicle('van', cat);
    if (count('cop') < wantCops) this.spawnVehicle('cop', cat);
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      const [red, blue] = sirenColors(t);
      if ((v.car.hijacked || v.car.burnt) && v.state !== 'taken') {
        // Lou took it (or it burnt out): it is a car of the world now, the officers' siren on while he drives it
        v.state = 'taken';
        v.car.scripted = false;
      }
      if (v.state === 'taken') {
        if (!this.traffic().includes(v.car)) {
          this.vehicles.splice(i, 1); // it went back to where it came from (ditched far away)
          continue;
        }
        v.lights[0].color.setHex(v.car.hijacked ? red : 0x330505);
        v.lights[1].color.setHex(v.car.hijacked ? blue : 0x0a1233);
        continue;
      }
      v.lights[0].color.setHex(red);
      v.lights[1].color.setHex(blue);
      const pos = v.group.position;
      if (v.state === 'drive') {
        const dz = cat.z - pos.z;
        if (Math.abs(dz) < 12) {
          v.state = 'parked';
          if (!this.road) pos.x = Math.sign(v.laneX) * 10.6;
          // the officers get out and the car stands at the kerb, empty: Lou can take it
          v.car.scripted = false;
          v.car.parked = true;
          v.car.empty = true;
          v.car.speed = 0;
          v.car.laneX = pos.x;
          for (let k = 0; k < (v.kind === 'van' ? 2 : 1); k++) this.crowd.spawnPursuer(v.kind === 'van' ? 'ac' : 'cop', pos.x - (this.road ? v.dir : Math.sign(pos.x)) * 2.2, pos.z + (k - 0.5) * 2);
        } else {
          if (!this.road) v.dir = dz > 0 ? 1 : -1; // (on the real-size map it stays on its side of the median, and leaves once it is past him)
          else if (dz * v.dir < 0) v.state = 'leave';
          v.car.dir = v.dir;
          if (!this.road) v.group.rotation.y = v.dir === 1 ? 0 : Math.PI;
          this.roll(v, 19 * dt);
          v.travelled += 19 * dt;
          if (v.travelled > 400) v.state = 'leave';
        }
      } else if (v.state === 'leave') {
        this.roll(v, 22 * dt);
        v.travelled += 22 * dt;
        if (v.travelled > 520 || pos.distanceTo(cat) > 160) {
          this.drop(v);
          this.vehicles.splice(i, 1);
        }
      }
    }

    // ---- Helicopter at 5 stars ----
    if (stars >= 5 && !this.heli) this.spawnHeli(cat);
    if (stars < 5 && this.heli) {
      this.scene.remove(this.heli);
      this.heli = null;
    }
    if (this.heli) {
      this.tmp.set(cat.x + Math.sin(t * 0.3) * 14, 42, cat.z + Math.cos(t * 0.3) * 14);
      this.heli.position.lerp(this.tmp, Math.min(1, dt * 0.8));
      this.heli.lookAt(cat.x, 42, cat.z);
      if (this.heliRotor) this.heliRotor.rotation.y += dt * 30;
      const beam = this.heli.getObjectByName('beam');
      if (beam) {
        const dx = cat.x - this.heli.position.x;
        const dz = cat.z - this.heli.position.z;
        const len = Math.hypot(dx, 42, dz);
        beam.position.set(0, 0, 0);
        beam.lookAt(cat.x, cat.y, cat.z);
        beam.scale.set(1, 1, len);
      }
      const pool = this.heli.getObjectByName('pool');
      if (pool) {
        this.heli.updateMatrixWorld();
        pool.position.copy(this.heli.worldToLocal(this.tmp.set(cat.x, (opts.floor ?? cat.y) + 0.06, cat.z)));
        pool.quaternion.copy(this.heli.quaternion).invert(); // flat on the ground, however the helicopter hangs
      }
      // a search light shows against the dark: a clear cone at night, a trace of one by day (it was a beige slab across the road at noon)
      if (this.beamMat) this.beamMat.opacity = opts.indoors || inCloud ? 0.04 * (0.3 + 0.7 * opts.dark) : 0.012 + 0.15 * opts.dark;
    }

    this.renderHud(!seen && this.unseen > 1);
  }

  /** On along its lane by `metres`. */
  private roll(v: ChaseVehicle, metres: number): void {
    const pos = v.group.position;
    const at = this.road?.(pos.z, v.dir);
    if (at) {
      pos.z += v.dir * Math.abs(Math.cos(at.yaw)) * metres;
      const next = this.road!(pos.z, v.dir) ?? at;
      pos.x = next.x;
      v.group.rotation.y = next.yaw;
    } else pos.z += v.dir * metres;
  }

  private spawnVehicle(kind: 'van' | 'cop', cat: THREE.Vector3): void {
    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const z = cat.z - dir * (95 + 16 * this.vehicles.length); // one behind the other, not in the same place
    const start = this.road?.(z, dir);
    // away from the Boulevard they come on foot
    if (this.road && (!start || Math.abs((this.road(cat.z, dir)?.x ?? Infinity) - cat.x) > 80)) return;
    const built = chaseVehicle(kind);
    const laneX = start?.x ?? (dir === 1 ? -1 : 1) * this.laneCenters[1];
    built.group.position.set(laneX, 0, z);
    built.group.rotation.y = start?.yaw ?? (dir === 1 ? 0 : Math.PI);
    this.scene.add(built.group);
    // a real car of the world: the traffic list holds it, the wanted level drives it until Lou takes it (or it parks at the kerb, empty)
    const car: TrafficCar = {
      mesh: built.group,
      laneX,
      dir,
      speed: 19,
      cruise: 19,
      halfLen: kind === 'cop' ? 2.75 : 3.1,
      axis: 'z',
      scripted: true,
      spec: kind === 'cop' ? 'cruiser' : 'animal',
      halfWidth: kind === 'cop' ? 0.95 : 1.03,
      label: kind === 'cop' ? 'Metro cruiser' : 'Animal Control truck',
      seatAt: chaseSeat(kind),
      homeLane: NaN, // ditched, it stays where it is left and goes when Lou is far away
    };
    const v: ChaseVehicle = { group: built.group, kind, laneX, dir, state: 'drive', lights: built.lights, travelled: 0, car };
    car.openUp = () => {
      // Lou takes it: the see-through cabin goes in, so he shows at the wheel
      const o = chaseVehicle(kind, true);
      while (v.group.children.length) v.group.remove(v.group.children[0]);
      while (o.group.children.length) v.group.add(o.group.children[0]);
      v.lights = o.lights;
    };
    car.restoreWhen = () => true;
    car.restore = () => this.drop(v);
    this.traffic().push(car);
    this.vehicles.push(v);
  }

  /** Takes a chase vehicle out of the world (the scene and the traffic list). */
  private drop(v: ChaseVehicle): void {
    this.scene.remove(v.group);
    const list = this.traffic();
    const i = list.indexOf(v.car);
    if (i >= 0) list.splice(i, 1);
  }

  private spawnHeli(cat: THREE.Vector3): void {
    const g = new THREE.Group();
    // the helicopter itself is the one that stands at the airport, in the police's paint (fetched now: hardly anybody gets this far)
    this.heliRotor = null;
    void import('./realMap/aircraftShapes.ts').then(({ aircraftShape, heliPilot }) => {
      const shape = aircraftShape('heli', 2);
      shape.group.position.y = -2; // (the lamp hangs under its nose)
      (shape.disc!.material as THREE.MeshBasicMaterial).opacity = 0.18;
      shape.group.add(heliPilot(911, 0x1c2a44));
      g.add(shape.group);
      this.heliRotor = shape.rotor as THREE.Mesh;
    });
    g.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), basic(0xff2020), 0, 2.1, -7.9));
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false });
    // the shaft: seen near the lamp and gone before it is down where the camera is (it was a pale disc over half the picture, with a hard edge)
    const beamGeo = new THREE.ConeGeometry(4, 1, 28, 8, true);
    beamGeo.rotateX(-Math.PI / 2);
    beamGeo.translate(0, 0, 0.5);
    fade(beamGeo, (_x, _y, z) => Math.max(0, 1 - z / 0.86) ** 1.4);
    const beam = new THREE.Mesh(beamGeo, this.beamMat);
    beam.name = 'beam';
    g.add(beam);
    // and the pool it throws on the ground round him, soft at its edge
    const poolGeo = new THREE.RingGeometry(0, 5.2, 36, 6);
    poolGeo.rotateX(-Math.PI / 2);
    fade(poolGeo, (x, _y, z) => { const d = Math.min(1, Math.hypot(x, z) / 5.2); return 1.5 * (1 - d * d) ** 2; });
    const pool = new THREE.Mesh(poolGeo, this.beamMat);
    pool.name = 'pool';
    g.add(pool);
    g.position.set(cat.x + 40, 42, cat.z + 40);
    this.scene.add(g);
    this.heli = g;
  }

  private renderHud(flashing: boolean): void {
    const stars = this.stars;
    const key = stars * 2 + (flashing ? 1 : 0);
    if (key === this.shownStars) return;
    this.shownStars = key;
    this.hud.textContent = '★★★★★'.slice(0, stars) + '☆☆☆☆☆'.slice(0, 5 - stars);
    this.hud.hidden = stars === 0;
    this.hud.classList.toggle('wanted-hud--flash', flashing);
  }
}

// ============================================================ Knockable street props
export interface PropDef {
  obj: THREE.Object3D;
  r: number;
  h: number;
  kind: string;
}

interface PropBody extends PropDef {
  vel: THREE.Vector3;
  tip: number;
  tipVel: number;
  axis: THREE.Vector3;
  baseQuat: THREE.Quaternion;
  baseY: number;
  awake: boolean;
  hitCooldown: number;
}

export class PropPhysics {
  private readonly bodies: PropBody[] = [];
  private readonly q = new THREE.Quaternion();

  register(defs: PropDef[]): void {
    for (const d of defs) {
      this.bodies.push({ ...d, vel: new THREE.Vector3(), tip: 0, tipVel: 0, axis: new THREE.Vector3(1, 0, 0), baseQuat: d.obj.quaternion.clone(), baseY: d.obj.position.y, awake: false, hitCooldown: 0 });
    }
  }

  /** These are gone from the world (their streamed district unloaded). */
  unregister(defs: readonly PropDef[]): void {
    const gone = new Set(defs.map((d) => d.obj));
    let n = 0;
    for (const b of this.bodies) if (!gone.has(b.obj)) this.bodies[n++] = b;
    this.bodies.length = n;
  }

  /** Something moving at `vel` with radius `radius` hits props near `pos`. Returns the kinds hit. */
  hit(pos: THREE.Vector3, vel: THREE.Vector3, radius: number, minSpeed = 3.2): string[] {
    const speed = Math.hypot(vel.x, vel.z);
    if (speed < minSpeed) return [];
    const kinds: string[] = [];
    for (const b of this.bodies) {
      if (b.hitCooldown > 0) continue;
      const dx = b.obj.position.x - pos.x;
      const dz = b.obj.position.z - pos.z;
      if (dx * dx + dz * dz > (radius + b.r) ** 2 || pos.y > b.baseY + b.h + 0.5) continue;
      const push = speed * (b.kind === 'cone' ? 1.3 : 0.9);
      b.vel.set(vel.x / speed * push + dx * 1.5, 2 + speed * 0.25, vel.z / speed * push + dz * 1.5);
      b.axis.set(vel.z, 0, -vel.x).normalize();
      b.tipVel = 6 + speed * 0.4;
      b.awake = true;
      b.hitCooldown = 1.2;
      kinds.push(b.kind);
    }
    return kinds;
  }

  /** Hide props far from the camera: hundreds of cans, racks and benches line 1.8 km of Strip. */
  cull(cam: THREE.Vector3, limit: number): void {
    const l2 = limit * limit;
    for (const b of this.bodies) b.obj.visible = b.awake || b.obj.position.distanceToSquared(cam) < l2;
  }

  update(dt: number, colliders: PlatformBox[]): void {
    for (const b of this.bodies) {
      if (b.hitCooldown > 0) b.hitCooldown -= dt;
      if (!b.awake) continue;
      const p = b.obj.position;
      b.vel.y -= 18 * dt;
      p.addScaledVector(b.vel, dt);
      const floor = b.baseY + Math.sin(b.tip) * b.r;
      if (p.y < floor) {
        p.y = floor;
        b.vel.y = Math.abs(b.vel.y) > 2 ? -b.vel.y * 0.3 : 0;
        const f = Math.max(0, 1 - dt * 3);
        b.vel.x *= f;
        b.vel.z *= f;
      }
      for (const c of colliders) {
        if (!c.isWall || p.y > c.topY) continue;
        if (p.x + b.r > c.minX && p.x - b.r < c.maxX && p.z + b.r > c.minZ && p.z - b.r < c.maxZ) {
          const ox = Math.min(p.x + b.r - c.minX, c.maxX - (p.x - b.r));
          const oz = Math.min(p.z + b.r - c.minZ, c.maxZ - (p.z - b.r));
          if (ox < oz) {
            p.x += p.x < (c.minX + c.maxX) / 2 ? -ox : ox;
            b.vel.x *= -0.4;
          } else {
            p.z += p.z < (c.minZ + c.maxZ) / 2 ? -oz : oz;
            b.vel.z *= -0.4;
          }
        }
      }
      b.tip = Math.min(Math.PI / 2, b.tip + b.tipVel * dt);
      if (b.tip >= Math.PI / 2) b.tipVel = 0;
      this.q.setFromAxisAngle(b.axis, b.tip);
      b.obj.quaternion.copy(this.q).multiply(b.baseQuat);
      if (Math.hypot(b.vel.x, b.vel.z) < 0.05 && b.vel.y === 0 && b.tipVel === 0) b.awake = false;
    }
  }
}
