// The sidewalk walkers of the true-size map (districtLife.ts) as people Lou can beg from and pose for: what the street crowd of the old map gives
// `viewer.life` (builder.ts), for walkers whose place is worked out from the time. A walker who stops for him falls behind by as long as they stood, and walks
// on from there; nothing else about them changes. What a car, a pounce or a loud noise does to them is walkerReact.ts; whoever is knocked down falls behind the same way. The other of a pair waits with them. Each district's walkers are one group; `viewer.life` asks them all.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { makeSpeechTexture } from '../npcs';
import { viewer } from './builder';
import { DOWN_S, WalkerReact } from './walkerReact.ts';
import type { Reaction } from './walkerReact.ts';

/** Walkers this near Lou (metres) are noted each frame: more than any reach asked of them. */
const NOTED_M = 12;
/** How long one who tipped him, or would not, has had enough of him (seconds): the old crowd's. */
const COOL_S = 18;
/** An adult in the old crowd's groups can never have a number this high. */
const FIRST_ID = 1_000_000;
const GROUP = 100_000;

export interface Walkers {
  /** Start of a frame: time passes for the ones who stand with Lou. */
  begin(dt: number): void;
  /** Seconds walker `i` is behind their timetable. */
  late(i: number): number;
  /** Is somebody standing for Lou right now? Then their time runs into `late`, and the lights add nothing to it. */
  held(i: number): boolean;
  /** Notes where a drawn walker is; returns 0 (walking) to 1 (stopped, turned to Lou). */
  note(i: number, x: number, y: number, z: number, fade: number): number;
  /** What happens to walker `i`, who would be at (x, y, z) facing `yaw`: null when nothing does (walkerReact.ts). Scores a knock-down. */
  react(i: number, x: number, y: number, z: number, yaw: number, dt: number): Reaction | null;
  /** Time began again (the check's reset): everybody is back on their feet. */
  reset(): void;
  /** End of a frame: the speech bubbles follow. */
  end(dt: number): void;
}

interface Group {
  live(): boolean;
  /** The nearest of these within r: [index, squared distance]. */
  nearest(x: number, z: number, r: number): [number, number] | null;
  cooling(i: number): boolean;
  hasCamera(i: number): boolean;
  hustle(i: number, text: string, secs: number): void;
}

const groups: (Group | null)[] = [];
let installed = false;

function install(): void {
  if (installed) return;
  installed = true;
  const old = { ...viewer.life };
  const of = (id: number): [Group | null | undefined, number] => [groups[Math.floor((id - FIRST_ID) / GROUP)], (id - FIRST_ID) % GROUP];
  viewer.life.nearest = (x, z, r) => {
    let best = -1;
    let bd = Infinity;
    groups.forEach((g, k) => {
      const hit = g?.live() ? g.nearest(x, z, r) : null;
      if (hit && hit[1] < bd) [best, bd] = [FIRST_ID + k * GROUP + hit[0], hit[1]];
    });
    return best >= 0 ? best : old.nearest(x, z, r);
  };
  viewer.life.walkerNear = (x, z, r, out) => groups.some((g) => !!g?.live() && !!g.nearest(x, z, r)) || old.walkerNear(x, z, r, out);
  viewer.life.cooling = (id) => (id < FIRST_ID ? old.cooling(id) : (of(id)[0]?.cooling(of(id)[1]) ?? true));
  viewer.life.hasCamera = (id) => (id < FIRST_ID ? old.hasCamera(id) : (of(id)[0]?.hasCamera(of(id)[1]) ?? false));
  viewer.life.hustle = (id, text, secs) => (id < FIRST_ID ? old.hustle(id, text, secs) : of(id)[0]?.hustle(of(id)[1], text, secs));
}

/** `phone[i]`: has their phone out (would take his picture). `scales[i]`: how tall. `mate(i)`: who they walk with (themselves when alone). */
export function walkersOf(b: DistrictBuilder, n: number, phone: Uint8Array, scales: Float32Array, mate: (i: number) => number): Walkers {
  const behind = new Float32Array(n);
  const hold = new Float32Array(n);
  const cool = new Float32Array(n);
  const turn = new Float32Array(n);
  const at = new Float32Array(n * 3);
  /** Whoever stands, cools down or turns: the only ones a frame has to look at. */
  const busy = new Set<number>();
  let noted: number[] = [];
  const reacts = new WalkerReact();
  const bubble = { i: -1, t: 0, sprite: null as THREE.Sprite | null };

  const quiet = (): void => {
    bubble.t = 0;
    bubble.i = -1;
    if (!bubble.sprite) return;
    bubble.sprite.visible = false;
    bubble.sprite.material.map?.dispose();
    bubble.sprite.material.map = null;
  };
  const group: Group = {
    live: () => b.mount.parent !== null,
    nearest(x, z, r) {
      let best = -1;
      let bd = r * r;
      for (const i of noted) {
        if (Math.abs(at[i * 3 + 1] - viewer.cat.y) > 2.2 || reacts.isDown(i)) continue;
        const d2 = (at[i * 3] - x) ** 2 + (at[i * 3 + 2] - z) ** 2;
        if (d2 < bd) [best, bd] = [i, d2];
      }
      return best < 0 ? null : [best, bd];
    },
    cooling: (i) => cool[i] > 0,
    hasCamera: (i) => phone[i] > 0,
    hustle(i, text, secs) {
      if (cool[i] <= 0) cool[i] = COOL_S;
      for (const one of [i, mate(i)]) {
        hold[one] = secs + 0.4; // always both, so a pair stays side by side
        busy.add(one);
      }
      quiet();
      if (!bubble.sprite) {
        bubble.sprite = new THREE.Sprite(b.res.material(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })));
        bubble.sprite.scale.set(2.3, 0.72, 1);
        b.mount.add(bubble.sprite);
      }
      bubble.sprite.material.map = makeSpeechTexture(text);
      bubble.sprite.material.needsUpdate = true;
      bubble.sprite.visible = true;
      bubble.i = i;
      bubble.t = secs;
    },
  };
  install();
  const free = groups.indexOf(null);
  const k = free < 0 ? groups.length : free;
  groups[k] = group;
  b.res.onDispose(() => {
    quiet();
    groups[k] = null;
  });

  return {
    begin(dt) {
      noted = [];
      for (const i of busy) {
        if (hold[i] > 0) {
          hold[i] -= dt;
          behind[i] += dt;
          turn[i] = Math.min(1, turn[i] + dt * 4);
        } else turn[i] = Math.max(0, turn[i] - dt * 4);
        if (cool[i] > 0) cool[i] -= dt;
        if (hold[i] <= 0 && cool[i] <= 0 && turn[i] <= 0) busy.delete(i);
      }
    },
    late: (i) => behind[i],
    held: (i) => hold[i] > 0,
    note(i, x, y, z, fade) {
      const dx = x - viewer.cat.x;
      const dz = z - viewer.cat.z;
      if (fade >= 0.8 && dx * dx + dz * dz < NOTED_M * NOTED_M) noted.push(i);
      else if (i !== bubble.i) return turn[i];
      at[i * 3] = x;
      at[i * 3 + 1] = y;
      at[i * 3 + 2] = z;
      return turn[i];
    },
    react(i, x, y, z, yaw, dt) {
      const r = reacts.step(i, x, y, z, yaw, dt, viewer);
      if (!r) return null;
      if (r.hit) {
        viewer.knocks.push({ by: r.hit, x: r.x, y, z: r.z });
        viewer.noises.push({ x: r.x, z: r.z, kind: 'thump' });
        cool[i] = COOL_S;
        // the other of a pair waits until they are up again
        for (const one of [i, mate(i)]) {
          hold[one] = DOWN_S;
          busy.add(one);
        }
        if (bubble.i === i) quiet();
      }
      at[i * 3] = r.x;
      at[i * 3 + 2] = r.z;
      return r;
    },
    reset() {
      reacts.clear();
      hold.fill(0);
    },
    end(dt) {
      if (bubble.t <= 0 || !bubble.sprite) return;
      bubble.t -= dt;
      if (bubble.t <= 0) return quiet();
      const i = bubble.i;
      bubble.sprite.position.set(at[i * 3] - b.frame.x, at[i * 3 + 1] - b.frame.y + 2.32 * Math.max(0.9, scales[i]), at[i * 3 + 2] - b.frame.z);
    },
  };
}
