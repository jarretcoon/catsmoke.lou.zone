// The other cats of the real-size map (straysPlan.ts): twelve strays, each about its own place, and Duke, who steals from Lou. Each is Lou's own model, bones, fur
// and moves in another coat (strayCoat.ts), without his collar and his cigarette. Only those near him exist; this file is fetched once he is out on the street.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CatLook } from '../catLook';
import { CatMotion } from '../catMotion';
import type { MapMarker } from '../minimap';
import { meetStray, STRAY_CATS } from '../strayTrail.ts';
import type { ShopSpot } from '../world/builder.ts';
import { ABOVE_POOLS } from '../world/drawOrder.ts';
import { paintCoat } from './strayCoat.ts';
import { live, newMind, newThief, steal, type Around, type Mind, type Thief } from './strayMind.ts';
import { ALL_MET, DUKE, STRAYS, strayBy, type Coat, type Stray } from './straysPlan.ts';

export interface StrayHooks {
  scene: THREE.Scene;
  camera: THREE.Camera;
  lou: THREE.Vector3;
  /** How he is getting about; null when he is not out on the street (in a room, a cell, or over the roofs). */
  going(): { vx: number; vz: number; car: boolean } | null;
  /** Whether a thief may come for him now (on foot, nothing else going on). */
  easy(): boolean;
  solid(x: number, y: number, z: number): boolean;
  ground(x: number, z: number, y: number): number;
  water: ReadonlyArray<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  spots: ShopSpot[];
  stats(): { straysMet: string[]; dukeCaught: number };
  cash(): number;
  give(what: 'cash' | 'smokes', n: number): void;
  toast(text: string, ms?: number): void;
  sound(k: 'meow' | 'cash' | 'whoosh'): void;
  points(n: number, why: string): void;
  model(): THREE.Object3D | null;
  load(): Promise<GLTF>;
  ready(o: THREE.Object3D): Promise<unknown>;
  night(): number;
  save(): void;
}

/** How near a home is when its cat comes out, and how far when it is put away (m). */
const COMES = 62, GOES = 85;
/** Seconds out on the street at night before Duke turns up, the first time and after that. */
const FIRST = 150, AGAIN = 330;
const FAR_FROM_HOME = 1609.344;

interface Cat { root: THREE.Group; motion: CatMotion; look: CatLook; model: THREE.Object3D; map: THREE.Texture; y: number; yaw: number; hop: number }

const NOWHERE = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'] as const;
/** "0.9 miles north": from one place to another (north is -z). */
export function wayTo(dx: number, dz: number): string {
  const mi = Math.hypot(dx, dz) / FAR_FROM_HOME, way = NOWHERE[Math.round((Math.atan2(dx, -dz) / (Math.PI * 2)) * 8 + 8) % 8];
  return mi < 0.4 ? `${Math.max(1, Math.round((mi * 1760) / 50)) * 50} yards ${way}` : `${mi.toFixed(1)} miles ${way}`;
}

export class Strays {
  private kit: Promise<GLTF> | null = null;
  private readonly here = new Map<string, { cat: Cat | null; mind: Mind; stray: Stray; spot: ShopSpot | null }>();
  private thief: { cat: Cat | null; t: Thief; took: number; spot: ShopSpot | null } | null = null;
  private wait = FIRST;
  private look = 0;
  private later: Array<{ in: number; text: string; ms: number }> = [];
  private readonly vel = new THREE.Vector3();
  private warned = false;

  constructor(private readonly h: StrayHooks) {}

  /** For the checks: who is out, and where. */
  get out(): Array<{ id: string; x: number; z: number; mode: string; drawn: boolean }> {
    const a = [...this.here.values()].map((c) => ({ id: c.stray.id, x: c.mind.x, z: c.mind.z, mode: c.mind.mode as string, drawn: !!c.cat }));
    if (this.thief) a.push({ id: DUKE.id, x: this.thief.t.x, z: this.thief.t.z, mode: this.thief.t.mode, drawn: !!this.thief.cat });
    return a;
  }

  /** Those he knows, at home on his map; and Duke while he has Lou's money. */
  markers(): MapMarker[] {
    const out: MapMarker[] = this.h.stats().straysMet.flatMap((id) => { const s = strayBy(id); return s ? [{ x: s.home[0], z: s.home[1], color: s.coat.light, shape: 'dot' as const, size: 2.4 }] : []; });
    if (this.thief?.took) out.push({ x: this.thief.t.x, z: this.thief.t.z, color: '#ff4030', shape: 'dot', size: 3.4 });
    return out;
  }

  private async make(coat: Coat, size: number): Promise<Cat> {
    this.kit ??= this.h.load().then((g) => {
      // His pictures are on the card already: the copy uses those, and its own are never sent there.
      const lou = new Map<string, THREE.MeshStandardMaterial>();
      this.h.model()?.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat() as THREE.MeshStandardMaterial[]) if (m.name && !lou.has(m.name)) lou.set(m.name, m); });
      const off: THREE.Object3D[] = [];
      g.scene.traverse((o) => {
        if (/^(Cig|Vape|Collar|LouText|EyeGlints_)/.test(o.name) || /^(NoirCollar|BrassTag|TagEnamel|Cig|Vape)/.test(((o as THREE.Mesh).material as THREE.Material | undefined)?.name ?? '')) off.push(o);
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined, his = m?.name ? lou.get(m.name) : undefined;
        if (!m || !his) return;
        if (his.normalMap && m.normalMap) m.normalMap = his.normalMap;
        if (his.map && m.map) m.map = his.map;
      });
      for (const o of off) o.removeFromParent();
      return g;
    });
    const g = await this.kit, pause = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
    await pause();
    const model = cloneSkinned(g.scene);
    let body: THREE.SkinnedMesh | null = null;
    model.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      if (m.name === 'CatBody') body = m;
      m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
      m.castShadow = m.name === 'CatBody';
      m.receiveShadow = true;
      m.renderOrder = ABOVE_POOLS;
    });
    if (!body) throw new Error('no cat');
    const skin = body as THREE.SkinnedMesh, fur = skin.material as THREE.MeshStandardMaterial, map = await paintCoat(fur.map!, skin, coat, 1024, pause);
    model.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m?.name === 'TabbyFur') m.map = map;
      else if (m?.name === 'LidFur') m.color.set(coat.dark);
      else if (m?.name === 'EarFur') m.color.set(coat.light);
      else if (m?.name === 'CatEye') m.color.set(coat.eyes).lerp(new THREE.Color(1, 1, 1), 0.35);
    });
    await pause();
    const root = new THREE.Group();
    model.scale.setScalar(size);
    root.add(model);
    const look = new CatLook(model), motion = new CatMotion();
    motion.attach(model, g.animations);
    root.visible = false;
    root.updateMatrixWorld(true);
    await this.h.ready(root);
    this.h.scene.add(root);
    return { root, motion, look, model, map, y: 0, yaw: 0, hop: 0 };
  }

  private drop(c: Cat): void {
    c.root.removeFromParent();
    c.look.dispose();
    c.map.dispose();
    c.root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; for (const x of [m.material].flat()) x.dispose(); if (m.name === 'CatFurShell') m.geometry.dispose(); m.skeleton?.dispose(); });
  }

  /** May a cat stand there: nothing solid, no water, and no step higher than a curb. */
  private around(y: number): Around {
    const g = this.h.going(), h = this.h;
    return {
      lou: g ? { x: h.lou.x, z: h.lou.z, vx: g.vx, vz: g.vz, car: g.car } : null,
      eye: h.camera.position,
      free: (x, z) => {
        if (h.solid(x, y + 0.1, z)) return false;
        for (const w of h.water) if (x > w.minX - 0.3 && x < w.maxX + 0.3 && z > w.minZ - 0.3 && z < w.maxZ + 0.3) return false;
        return Math.abs(h.ground(x, z, y) - y) < 0.5;
      },
      rnd: Math.random,
    };
  }

  private draw(c: Cat, m: { x: number; z: number; yaw: number; speed: number }, dt: number, first: boolean): void {
    const y = this.h.ground(m.x, m.z, first ? 0.6 : c.y);
    c.y = first ? y : c.y + (y - c.y) * Math.min(1, dt * 12);
    c.root.position.set(m.x, c.y, m.z);
    c.root.rotation.y = m.yaw;
    this.vel.set(Math.sin(m.yaw) * m.speed, 0, Math.cos(m.yaw) * m.speed);
    const pose = c.motion.update(dt, 'free', true, this.vel, m.yaw, c.y);
    c.look.update(dt, { night: this.h.night(), idle: pose === 'idle' || pose === 'sit', roam: pose === 'walk' || pose === 'run', groom: c.motion.grooming, focus: this.eye.copy(this.h.lou).setY(this.h.lou.y + 0.55) });
    c.root.visible = true;
  }
  private readonly eye = new THREE.Vector3();

  private hello(s: Stray): string {
    const e = this.here.get(s.id), { fresh, n } = meetStray(this.h.stats(), s.id);
    if (e?.cat) { const a = e.cat.motion.actions.Beg; e.mind.mode = 'rest'; e.mind.left = 14; if (a) e.cat.motion.play(a, a.getClip().duration * 0.9); }
    this.h.sound('meow');
    if (!fresh) return s.again[Math.floor(Math.random() * s.again.length)];
    const [what, amount, why] = s.gift;
    this.h.give(what, amount);
    this.h.points(60, 'Street Family');
    const met = this.h.stats().straysMet, next = STRAYS.filter((x) => !met.includes(x.id)).sort((a, b) => Math.hypot(a.home[0] - s.home[0], a.home[1] - s.home[1]) - Math.hypot(b.home[0] - s.home[0], b.home[1] - s.home[1]))[0];
    const got = what === 'cash' ? `$${amount}` : `${amount} smokes`;
    this.later.push({ in: 5.4, ms: 7000, text: `${s.name} leaves him ${got}. ${why} Street cats met: ${n} of ${STRAY_CATS}.${next ? ` Word is there is one at ${next.where}, ${wayTo(next.home[0] - s.home[0], next.home[1] - s.home[1])}.` : ''}` });
    if (n >= STRAY_CATS) {
      this.h.give('cash', ALL_MET.cash);
      this.later.push({ in: 13, ms: 6500, text: ALL_MET.text });
    }
    this.h.save();
    return s.hello;
  }

  private dukeSays(): string {
    this.h.sound('meow');
    return ['Duke moves over one inch. For Duke that is a hug.', 'Duke says nothing about the money. Neither does Lou.', 'Duke watches the street for him. Nobody steals from Lou but Duke, and Duke has stopped.'][Math.floor(Math.random() * 3)];
  }

  update(dt: number): void {
    const h = this.h, going = h.going(), step = Math.min(dt, 0.1);
    for (const l of this.later) l.in -= dt;
    const due = this.later.findIndex((l) => l.in <= 0);
    if (due >= 0) { const [l] = this.later.splice(due, 1); h.toast(l.text, l.ms); }

    // who lives near where he is
    this.look -= dt;
    if (this.look <= 0) {
      this.look = 0.5;
      for (const s of STRAYS) {
        const d = Math.hypot(s.home[0] - h.lou.x, s.home[1] - h.lou.z), e = this.here.get(s.id);
        if (!e && going && d < COMES) {
          const a = this.around(h.ground(s.home[0], s.home[1], 0.6));
          if (!a.free(s.home[0], s.home[1])) continue; // (its corner of town is not built yet)
          const row = { cat: null as Cat | null, mind: newMind(s.home[0], s.home[1], Math.random() * Math.PI * 2), stray: s, spot: null as ShopSpot | null };
          this.here.set(s.id, row);
          void this.make(s.coat, s.size).then((c) => {
            if (this.here.get(s.id) !== row) return this.drop(c);
            row.cat = c;
            this.draw(c, row.mind, 0.016, true);
            // hello with F: the spot goes about with the cat, for it is the cat's own place in the world
            row.spot = { kind: 'talk', position: c.root.position, radius: 2, label: s.name, hint: 'say hello', say: () => this.hello(s) };
            h.spots.push(row.spot);
          }, () => this.here.delete(s.id));
        } else if (e && d > GOES) this.away(s.id);
      }
    }
    for (const e of this.here.values()) {
      if (!e.cat) continue;
      live(e.mind, e.stray.home, e.stray.roam, this.around(e.cat.y), step);
      this.draw(e.cat, e.mind, step, false);
    }
    this.duke(step, !!going);
  }

  private away(id: string): void {
    const e = this.here.get(id);
    if (!e) return;
    this.here.delete(id);
    if (e.spot) { const i = this.h.spots.indexOf(e.spot); if (i >= 0) this.h.spots.splice(i, 1); }
    if (e.cat) this.drop(e.cat);
  }

  private duke(dt: number, out: boolean): void {
    const h = this.h, friends = h.stats().dukeCaught >= 3;
    if (!this.thief) {
      if (!out || !h.easy() || h.night() < 0.5 || (!friends && h.cash() < 25)) return;
      this.wait -= dt;
      if (this.wait > 0) return;
      // from behind him, where nobody is looking, with a clear run at him
      const a = this.around(h.lou.y), cx = h.lou.x - h.camera.position.x, cz = h.lou.z - h.camera.position.z, back = Math.atan2(-cx, -cz);
      for (let i = 0; i < 9; i++) {
        const w = back + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.28, r = 17, x = h.lou.x + Math.sin(w) * r, z = h.lou.z + Math.cos(w) * r;
        let ok = true;
        for (let k = 1; k <= 28 && ok; k++) ok = a.free(h.lou.x + ((x - h.lou.x) * k) / 28, h.lou.z + ((z - h.lou.z) * k) / 28);
        if (!ok) continue;
        const row = { cat: null as Cat | null, t: newThief(x, z, w + Math.PI), took: 0, spot: null as ShopSpot | null };
        this.thief = row;
        this.wait = AGAIN;
        this.warned = false;
        void this.make(DUKE.coat, DUKE.size).then((c) => {
          if (this.thief !== row) return this.drop(c);
          const ear = c.model.getObjectByName('Ear_L');
          ear?.scale.set(0.8, 0.52, 0.8); // the torn one
          row.cat = c;
          this.draw(c, row.t, 0.016, true);
        }, () => { this.thief = null; });
        return;
      }
      this.wait = 12;
      return;
    }
    const e = this.thief;
    if (!e.cat) return;
    if (friends) return this.dukeAsFriend(e as { cat: Cat; t: Thief; took: number; spot: ShopSpot | null }, dt);
    const was = e.t.mode, turn = !out || (was === 'stalk' && !h.easy()) ? (e.took ? 'away' : 'gone') : steal(e.t, this.around(e.cat.y), DUKE, dt);
    if (turn === 'grab') {
      e.took = Math.max(1, Math.min(DUKE.most, Math.floor(h.cash() * DUKE.share)));
      h.give('cash', -e.took);
      h.sound('whoosh');
      h.sound('meow');
      h.toast(`Duke. Grey, torn ear, no shame. He just took $${e.took} from Lou. Sprint after him [Shift]!`, 5200);
      const a = e.cat.motion.actions.Steal;
      if (a) e.cat.motion.play(a, 0.45);
    } else if (turn === 'caught') {
      const n = ++h.stats().dukeCaught;
      h.give('cash', e.took * 2);
      h.sound('cash');
      h.sound('meow');
      h.points(150, 'Nobody Steals From Lou');
      h.toast(n >= 3 ? `Third time. Duke gives back the $${e.took}, another $${e.took}, and sits down beside him. That is an apology. He will not do it again.` : `Got him! Duke gives back the $${e.took} and $${e.took} more, for the trouble.`, 6200);
      e.took = 0;
      h.save();
    } else if (turn === 'away') {
      h.toast(`Duke got away with $${e.took}. He will be back. He always comes back.`, 4600);
      e.took = 0;
      h.save();
    } else if (e.took && !this.warned && e.t.secs < DUKE.secs / 2) {
      this.warned = true;
      h.toast('Duke is getting away. Cut the corner when he looks back!', 3000);
    }
    if (turn === 'gone' || e.t.mode === 'gone' || !out) return this.dukeGoes();
    this.draw(e.cat, e.t, dt, false);
  }

  /** After the third time he only comes to sit with him. */
  private dukeAsFriend(e: { cat: Cat; t: Thief; took: number; spot: ShopSpot | null }, dt: number): void {
    const g = this.h.going(), a = this.around(e.cat.y), t = e.t, dx = this.h.lou.x - t.x, dz = this.h.lou.z - t.z, d = Math.hypot(dx, dz);
    if (!g || g.car || d > 45) return this.dukeGoes();
    if (!e.spot) {
      t.left = 90;
      e.spot = { kind: 'talk', position: e.cat.root.position, radius: 2, label: 'Duke', hint: 'say hello', say: () => this.dukeSays() };
      this.h.spots.push(e.spot);
    }
    t.left -= dt;
    const leaving = t.left <= 0, pace = leaving ? 4 : d > 6 ? 7 : d > 2 ? 3 : 0, way = leaving ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz);
    let turn = (way - t.yaw) % (Math.PI * 2);
    if (turn > Math.PI) turn -= Math.PI * 2;
    else if (turn < -Math.PI) turn += Math.PI * 2;
    t.yaw += Math.max(-7 * dt, Math.min(7 * dt, turn));
    t.speed += (pace - t.speed) * Math.min(1, dt * 6);
    const x = t.x + Math.sin(t.yaw) * t.speed * dt, z = t.z + Math.cos(t.yaw) * t.speed * dt;
    if (a.free(x, z)) { t.x = x; t.z = z; } else { t.speed = 0; if (leaving) return this.dukeGoes(); }
    if (leaving && d > 34) return this.dukeGoes();
    this.draw(e.cat, t, dt, false);
  }

  private dukeGoes(): void {
    const e = this.thief;
    this.thief = null;
    if (e?.spot) { const i = this.h.spots.indexOf(e.spot); if (i >= 0) this.h.spots.splice(i, 1); }
    if (e?.cat) this.drop(e.cat);
  }

  /** For the checks: Duke comes now. */
  sendDuke(): void {
    this.wait = 0;
  }
}
