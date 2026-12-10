import * as THREE from 'three';
import { CARRY_KINDS, carryKindFor, type CarryItem, type CarryKind } from './carryKinds.ts';
import { carryGeometry, LIGHTER_FLAME_Y } from './world/carryShapes.ts';

export { carryKindFor };
export type { CarryItem, CarryKind };

/** Seconds the prop is up, from popping in to shrinking away. */
export const CARRY_SECONDS = 2.7;
const POP = 0.3;
const OUT = 0.35;

/** How each prop is used while it is held: tilts toward the muzzle (radians, negative = the top comes toward him), once or twice. */
const USE: Record<CarryKind, { tilt: number; sips: number; scale: number; squash?: boolean }> = {
  beerCan: { tilt: 0.75, sips: 2, scale: 1.0 },
  pint: { tilt: 0.7, sips: 2, scale: 1.0 },
  waterBottle: { tilt: 0.8, sips: 2, scale: 1.0 },
  sodaCan: { tilt: 0.7, sips: 2, scale: 1.1 },
  energyCan: { tilt: 0.75, sips: 2, scale: 1.1 },
  coffeeCup: { tilt: 0.45, sips: 2, scale: 1.1 },
  cocktail: { tilt: 0.5, sips: 2, scale: 1.0 },
  chipBag: { tilt: 0.25, sips: 3, scale: 1.0, squash: true },
  shotGlass: { tilt: 1.2, sips: 1, scale: 1.9 },
  lighter: { tilt: 0.1, sips: 1, scale: 1.9 },
};

/**
 * The thing Lou holds up for a moment after he buys something he would use (a beer, a water, an energy drink, chips, a shot of milk, a lighter):
 * it pops up in front of his muzzle, tips toward his face a couple of times (or crinkles, or flicks a flame) and shrinks away. It is a
 * look, not a thing to pick up: there is no new control and no new state, it only plays after a purchase, never while he drives, sits at a
 * table with his burger or has a dialog open, and it waits for those to end. Each prop is one mesh on one shared material, hidden when idle,
 * so it costs one draw call (two for the lighter's flame) for under three seconds.
 */
export class CarryProps {
  readonly root = new THREE.Group();
  private readonly pivots = new Map<CarryKind, THREE.Group>();
  private readonly flame: THREE.Mesh;
  private readonly mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.08 });
  private kind: CarryKind | null = null;
  private pending: CarryKind | null = null;
  private t = 0;

  constructor() {
    this.root.visible = false;
    for (const k of CARRY_KINDS) {
      // each prop turns about a point 45% of the way up it (where a hand would hold it), not about its base
      const geo = carryGeometry(k);
      geo.computeBoundingBox();
      const m = new THREE.Mesh(geo, this.mat);
      m.position.y = -geo.boundingBox!.max.y * 0.45;
      const pv = new THREE.Group();
      pv.add(m);
      pv.visible = false;
      this.pivots.set(k, pv);
      this.root.add(pv);
    }
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.045, 8).translate(0, 0.0225, 0), new THREE.MeshBasicMaterial({ color: 0xffb02e, fog: false }));
    f.position.set(0, LIGHTER_FLAME_Y - 0.005, 0);
    f.visible = false;
    this.flame = f;
    this.pivots.get('lighter')!.children[0].add(f);
  }

  /** Line up this item's prop to play at the next quiet moment (nothing if it has none). */
  queue(item: CarryItem): void {
    this.pending = carryKindFor(item);
  }

  /** Play a prop now (the dev hook and the picture-taking tools). */
  play(kind: CarryKind): void {
    this.pending = null;
    this.start(kind);
  }

  get active(): CarryKind | null {
    return this.kind;
  }

  /** Where the animation is, 0 to 1, or -1 when nothing is up. */
  get progress(): number {
    return this.kind ? this.t / CARRY_SECONDS : -1;
  }

  /** Freeze the animation at `t` seconds (dev only: pictures of a held pose). */
  seek(t: number): void {
    if (this.kind) {
      this.t = t;
      this.pose();
    }
  }

  /** `blocked` is true while a dialog is open, he is driving or he is eating at a table: a pending prop waits, a playing one pauses. */
  update(dt: number, blocked: boolean): void {
    if (blocked) return;
    if (!this.kind && this.pending) {
      const k = this.pending;
      this.pending = null;
      this.start(k);
    }
    if (!this.kind) return;
    this.t += dt;
    if (this.t >= CARRY_SECONDS) {
      this.stop();
      return;
    }
    this.pose();
  }

  private start(kind: CarryKind): void {
    this.stop();
    this.kind = kind;
    this.t = 0;
    this.pivots.get(kind)!.visible = true;
    this.root.visible = true;
    this.pose();
  }

  private stop(): void {
    if (this.kind) this.pivots.get(this.kind)!.visible = false;
    this.flame.visible = false;
    this.kind = null;
    this.root.visible = false;
  }

  private pose(): void {
    const kind = this.kind!;
    const u = USE[kind];
    const mesh = this.pivots.get(kind)!;
    const t = this.t;
    const inK = THREE.MathUtils.smoothstep(t, 0, POP);
    const outK = 1 - THREE.MathUtils.smoothstep(t, CARRY_SECONDS - OUT, CARRY_SECONDS);
    const k = Math.min(inK, outK);
    // the hold: from the end of the pop-in to the start of the shrink, split into one tip per sip
    const hold = Math.max(0.001, CARRY_SECONDS - POP - OUT);
    const h = THREE.MathUtils.clamp((t - POP) / hold, 0, 1);
    const sip = Math.pow(Math.max(0, Math.sin(h * Math.PI * u.sips)), 0.7);
    const s = u.scale * (0.2 + 0.8 * k) * (u.squash ? 1 + 0.07 * Math.sin(h * Math.PI * u.sips * 2) : 1);
    mesh.scale.set(s, s * (u.squash ? 1 - 0.06 * Math.sin(h * Math.PI * u.sips * 2) : 1), s);
    // a small hover, rising as it pops in, and a lean toward his muzzle on each sip
    const bob = 0.012 * Math.sin(t * 5.2);
    mesh.position.set(0, -0.06 * (1 - k) + bob + 0.05 * sip, -0.05 * sip);
    // the label turns back toward the camera behind him, a little to the side so the shape reads
    mesh.rotation.set(-u.tilt * sip, Math.PI - 0.55 + 0.06 * Math.sin(t * 2.1), 0.05 * Math.sin(t * 3.3));
    if (kind === 'lighter') {
      const on = t > 0.55 && t < CARRY_SECONDS - OUT - 0.1;
      this.flame.visible = on;
      if (on) this.flame.scale.set(0.9 + 0.2 * Math.sin(t * 41), 0.85 + 0.35 * Math.sin(t * 27 + 1), 0.9 + 0.2 * Math.sin(t * 36));
    }
  }
}
