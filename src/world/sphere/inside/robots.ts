/** The five robots of the atrium. They turn to Lou when he comes near, lift a hand, and answer when he asks them something ([F]). */
import * as THREE from 'three';
import { auraRobot } from '../../sphere.ts';
import { Draft, K } from './kit.ts';
import type { Rgb } from './kit.ts';
import { ROBOTS } from './plan.ts';

/** What each says, in turn. */
export const LINES: readonly (readonly string[])[] = [
  ['Welcome to the Sphere. You are the first cat I have scanned today.', 'The dome over the seats is 366 feet high. You are nine inches.', 'I have counted 17,600 seats. I recommend one near the middle.'],
  ['Doors are open. Take any moving stairs up: 100s here, 200s one flight on, 300s and 400s above.', 'The screen inside covers 160,000 square feet. Please do not scratch it.', 'My joints are quiet. Yours are quieter. I am impressed.'],
  ['Ask me anything. I will not know what cats dream of. Nobody does.', 'Outside, the skin has 1.2 million lights. Each is the size of a hockey puck.', 'If you are thirsty, the bars are behind you. They will serve you. They serve everyone.'],
  ['The store has wristbands that light up with the show. They also fit a tail.', 'Tonight is Nine Lives. No spoilers, but there is a very large cat.', 'I do not blink. You do not either. We are getting along.'],
  ['The best view up is from here: four floors of light and a great many rings.', 'I am learning to purr. It is not going well.', 'Sit down when the lights go down. Or do not. I have seen you on the rails.'],
];

export interface Robots {
  update(dt: number, t: number, cat: THREE.Vector3): void;
  /** The next thing robot i says. */
  say(i: number): string;
}

export function buildRobots(o: { group: THREE.Object3D; geometry: (g: THREE.BufferGeometry) => THREE.BufferGeometry; mat: THREE.Material }): Robots {
  // the old map's robot, its parts painted for this room's light
  const src = new THREE.Group();
  const bot = auraRobot(src, 0, 0, 0, 0);
  src.updateMatrixWorld(true);
  const draft = (root: THREE.Object3D, skip: THREE.Object3D[]): THREE.BufferGeometry => {
    const d = new Draft();
    const back = root.matrixWorld.clone().invert();
    const walk = (x: THREE.Object3D): void => {
      if (skip.includes(x)) return;
      const m = x as THREE.Mesh;
      if (m.isMesh) {
        const mat = m.material as THREE.MeshStandardMaterial;
        const c = mat.color;
        const shine = !(mat as unknown as { roughness?: number }).roughness;
        const g = m.geometry;
        const vc = g.attributes.color as THREE.BufferAttribute | undefined;
        const at = back.clone().multiply(m.matrixWorld);
        // (a baked part carries its colours a corner: take the first, the parts are one colour each)
        const rgb: Rgb = vc ? [vc.getX(0) * c.r, vc.getY(0) * c.g, vc.getZ(0) * c.b] : [c.r, c.g, c.b];
        d.add(g, at, rgb, shine ? K.shine : K.paint, shine ? 1.4 : 0);
      }
      x.children.forEach(walk);
    };
    walk(root);
    return o.geometry(d.geometry());
  };
  const body = draft(bot.root, [bot.head, bot.arm]);
  const head = draft(bot.head, []);
  const arm = draft(bot.arm, []);
  src.traverse((x) => (x as THREE.Mesh).isMesh && (x as THREE.Mesh).geometry.dispose());
  const all = ROBOTS.map((p, i) => {
    const root = new THREE.Group();
    root.position.set(-p.t, p.y, p.s);
    // it faces out over the atrium's floor (the one by the windows looks in), each a little its own way
    root.rotation.y = (i === 4 ? 1 : -1) * (Math.PI / 2) + [0.3, -0.3, 0.45, -0.45, 0][i];
    const h = new THREE.Mesh(head, o.mat);
    h.position.copy(bot.head.position);
    const a = new THREE.Mesh(arm, o.mat);
    a.position.copy(bot.arm.position);
    root.add(new THREE.Mesh(body, o.mat), h, a);
    root.name = `aura ${i + 1}`;
    o.group.add(root);
    return { root, h, a, n: 0, talk: 0 };
  });
  const v = new THREE.Vector3();
  return {
    say(i) {
      const r = all[i];
      r.talk = 4;
      return LINES[i][r.n++ % LINES[i].length];
    },
    update(dt, t, cat) {
      all.forEach((r, i) => {
        v.copy(cat);
        r.root.parent!.worldToLocal(v).sub(r.root.position);
        const near = v.x * v.x + v.z * v.z < 81 && Math.abs(v.y) < 4;
        let want = Math.sin(t * 0.4 + i * 1.7) * 0.5;
        if (near) {
          want = Math.atan2(-v.z, v.x) - r.root.rotation.y;
          while (want > Math.PI) want -= Math.PI * 2;
          while (want < -Math.PI) want += Math.PI * 2;
          want = Math.min(1.2, Math.max(-1.2, want));
        }
        r.talk = Math.max(0, r.talk - dt);
        const ease = 1 - Math.exp(-dt * 5);
        r.h.rotation.y += (want - r.h.rotation.y) * ease;
        r.h.rotation.z = near ? -0.16 + (r.talk ? 0.05 * Math.sin(t * 9) : 0) : 0.04 * Math.sin(t * 0.7 + i);
        const lift = r.talk ? -1.2 + 0.25 * Math.sin(t * 3.1) : near ? -2.3 + 0.3 * Math.sin(t * 6 + i) : -0.1 + 0.04 * Math.sin(t * 1.2 + i);
        r.a.rotation.x += (lift - r.a.rotation.x) * ease;
      });
    },
  };
}
