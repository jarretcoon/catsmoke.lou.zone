// The news helicopter: Sky 970, of the station on his car's radio (radioNews.ts). It turns up when he is worth a live picture (a chase of three stars, a stolen aircraft over the city, a
// car on fire), circles him over the roofs with a line of news along the bottom of the screen, and flies home when it is over.
import * as THREE from 'three';
import { NewsFlight, STRAPS, type Scene } from './newsFlight.ts';
import { cues } from './sound/cues';

/** Its paint, in FLEETS (districts/airportAircraft.ts). */
const SKY_970 = 4;
/** How long there must be something to see before it is there, and how long after the end it stays (s). */
const WARMS_UP = 5;
const STAYS = 9;
const BACK_IN = 45;

export class NewsHeli {
  private flight: NewsFlight | null = null;
  private group: THREE.Group | null = null;
  private rotor: THREE.Object3D | null = null;
  private fan: THREE.Object3D | null = null;
  private readonly lamp: THREE.Mesh;
  private wait = 0;
  private over = 0;
  private rest = 0;
  private line = 0;
  private lineT = 0;
  private t = 0;
  private readonly box = document.createElement('div');
  private readonly text: HTMLElement;

  constructor(private readonly h: { scene: THREE.Scene; lou: THREE.Vector3; solid: (x: number, y: number, z: number) => boolean; ready: (o: THREE.Object3D) => Promise<unknown> }) {
    this.box.className = 'news-strap';
    this.box.hidden = true;
    this.box.innerHTML = '<b>Live</b><i>Sky 970</i><span></span>';
    this.text = this.box.querySelector('span')!;
    document.getElementById('game-root')!.append(this.box);
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a20 }));
    this.lamp.position.set(0, 4.1, -7.9);
  }

  /** It is over him now. */
  get there(): boolean {
    return !!this.flight && !this.flight.leaving && this.flight.away(this.h.lou) < 130;
  }
  /** For the checks. */
  get at(): { x: number; y: number; z: number } | null {
    return this.flight;
  }

  private come(): void {
    const g = new THREE.Group();
    g.add(this.lamp);
    this.rotor = this.fan = null;
    this.group = g;
    this.flight = new NewsFlight(this.h.lou, Math.random() * Math.PI * 2, this.h.solid);
    g.visible = false;
    g.rotation.order = 'YXZ';
    this.h.scene.add(g);
    // (its shape is fetched now, for hardly any game gets this far, and its paint made ready, while it is still a quarter of a mile off)
    void import('./realMap/aircraftShapes.ts').then(({ aircraftShape, heliPilot }) => {
      const shape = aircraftShape('heli', SKY_970);
      (shape.disc!.material as THREE.MeshBasicMaterial).opacity = 0.18;
      g.add(shape.group, heliPilot(970, 0x2a4d8f));
      if (this.group === g) [this.rotor, this.fan] = [shape.rotor ?? null, shape.fan ?? null];
      return this.h.ready(g);
    }).finally(() => { g.visible = true; });
    this.line = 0;
    this.lineT = 0;
  }
  private gone(): void {
    if (this.group) this.h.scene.remove(this.group);
    this.group = this.flight = null;
    cues.newsHeli = null;
    this.rest = BACK_IN;
  }

  /** Every frame; `see`: what there is to film, null when nothing. */
  update(dt: number, see: Scene | null): void {
    if (dt <= 0) return;
    this.t += dt;
    this.rest = Math.max(0, this.rest - dt);
    this.wait = see ? this.wait + dt : 0;
    this.over = see ? 0 : this.over + dt;
    if (!this.flight) {
      if (see && this.wait > WARMS_UP && this.rest <= 0) this.come();
      else return;
    }
    const f = this.flight!;
    const g = this.group!;
    const { lou } = this.h;
    f.leaving = this.over > STAYS;
    f.step(dt, lou);
    // (gone home; or he is somewhere else altogether: a cell, a taxi ride away)
    if ((f.leaving && f.away(lou) > 400) || f.away(lou) > 900) {
      this.show('');
      return this.gone();
    }
    // its nose, and the camera under it, at him; leaving, the way it goes
    const yaw = f.leaving ? Math.atan2(f.vx, f.vz) : Math.atan2(lou.x - f.x, lou.z - f.z);
    const turn = Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y));
    g.rotation.y += turn * Math.min(1, dt * 1.6);
    const [s, c] = [Math.sin(g.rotation.y), Math.cos(g.rotation.y)];
    g.rotation.x = 0.012 * (f.vx * s + f.vz * c);
    g.rotation.z = -0.012 * (f.vx * c - f.vz * s);
    g.position.set(f.x, f.y, f.z);
    if (this.rotor) this.rotor.rotation.y += dt * 30;
    if (this.fan) this.fan.rotation.x += dt * 60;
    this.lamp.visible = this.t % 1.1 < 0.16;
    cues.newsHeli = g;
    // the line along the bottom: a new one every few seconds, while it films
    this.lineT -= dt;
    if (!see || !this.there) return void (this.lineT < 0 && this.show(''));
    if (this.lineT > 0) return;
    const lines = STRAPS[see.kind];
    if (this.line >= lines.length * 2) return this.show('');
    // (shown, then a rest as long, or it would be all he reads)
    if (this.line % 2 === 0) this.show(lines[this.line / 2](see));
    else this.show('');
    this.lineT = this.line % 2 === 0 ? 6 : 5;
    this.line++;
  }

  private show(text: string): void {
    if (text === this.text.textContent && !this.box.hidden === !!text) return;
    if (text) this.text.textContent = text;
    this.box.hidden = !text;
  }
}
