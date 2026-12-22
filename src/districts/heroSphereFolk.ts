// The people round the Sphere on the real-size map: walkers up the footbridge's two stairs and over it, a stream round the paving at its foot, and the ones
// who stand and film it. The walkers are the sidewalks' own (districtLife.ts: Lou can stop them), the others stand like the inside's guests.
import * as THREE from 'three';
import type { MetaWalkwayInput } from '../streaming/paths.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { POSE } from '../humanKit.ts';
import { plantLife } from '../world/districtLife.ts';
import { viewer } from '../world/builder';
import { HALF, LENGTHS, STAIRS, along, bridgeWalk, deckY, point } from '../world/sphere/bridgePlan.ts';
import { buildGuests } from '../world/sphere/inside/guests.ts';
import type { Guest } from '../world/sphere/inside/guests.ts';
import { ER, toTS, toXZ } from '../world/sphere/inside/plan.ts';
import { TOTEMS } from '../world/sphere/wayfinding.ts';

/** Clear of the planters (82 to 84 m from the axis) on both sides: [radius, width, people per 100 m]. */
const RINGS = [[78.4, 3.8, 9], [85.4, 1.5, 5]] as const;

/** Those who stand: in threes and pairs on the paving, all looking up at the picture, and at the bridge's glass. */
export function onlookers(): Guest[] {
  const out: Guest[] = [];
  const roll = makeRng(hashString('sphere onlookers'));
  const pick = <T>(a: readonly T[]): T => a[Math.floor(roll() * a.length) % a.length];
  for (let i = 0; i < 26; i++) {
    const phi = ((i + 0.2 + 0.6 * roll()) / 26) * 2 * Math.PI;
    const n = 1 + Math.floor(roll() * 3);
    for (let k = 0; k < n; k++) {
      const r = 87.2 + roll() * 0.7;
      const a = phi + ((k - n / 2) * 0.75) / r;
      const [t, s] = [Math.sin(a) * r, Math.cos(a) * r];
      const [x, z] = toXZ(t, s);
      if (TOTEMS.some((q) => Math.hypot(x - Math.cos(q.a) * q.r, z - Math.sin(q.a) * q.r) < 1.9)) continue;
      const turn = (roll() - 0.5) * 0.5;
      out.push({ t, s, y: 0.075, ft: -Math.sin(a + turn), fs: -Math.cos(a + turn), pose: pick([POSE.film, POSE.photo, POSE.gawk, POSE.gawk, POSE.phone, POSE.sip]), mate: 0 });
    }
  }
  const [from, to] = [STAIRS[0].u + 6, LENGTHS[6] - 8];
  for (let i = 0; i < 11; i++) {
    const u = from + ((i + 0.5 * roll()) / 11) * (to - from);
    const side = pick([-1, 1]);
    if (STAIRS.some((q) => Math.abs(u - q.u) < 3)) continue;
    const [x, z] = point(u, side * (HALF - 0.45));
    const [x1, z1] = point(u, side * HALF);
    const [t, s] = toTS(x, z);
    const [t1, s1] = toTS(x1, z1);
    const d = Math.hypot(t1 - t, s1 - s);
    out.push({ t, s, y: deckY(along(x, z)[0]), ft: (t1 - t) / d, fs: (s1 - s) / d, pose: pick([POSE.film, POSE.photo, POSE.gawk, POSE.phone]), mate: 0 });
  }
  return out;
}

export function sphereFolk(b: DistrictBuilder, cx: number, cz: number, y0: number): void {
  const ways = STAIRS.map((_, i) => bridgeWalk(i));
  const heights = new Map(ways.map((w, i) => [`sphere-bridge-${i}`, w.height]));
  const world = (pts: number[]): number[] => pts.map((v, k) => v + (k % 2 ? cz : cx));
  const walkways: MetaWalkwayInput[] = [
    ...ways.map((w, i) => ({ id: `sphere-bridge-${i}`, kind: 'bridge' as const, points: world(w.points), width: 1.9, y: y0, density: 10 })),
    ...RINGS.map(([r, width, density], i) => ({
      id: `sphere-ring-${i}`,
      kind: 'plaza' as const,
      // (it starts and ends at the back, away from the Strip, where nobody sees them come and go)
      points: world(Array.from({ length: 73 }, (_, k) => [Math.cos((k / 72) * 2 * Math.PI) * r, Math.sin((k / 72) * 2 * Math.PI) * r]).flat()),
      width,
      y: y0 + 0.075,
      density,
    })),
  ];
  plantLife(b, { walkways }, { height: (id, s) => heights.get(id)?.(s) ?? 0 });

  const group = new THREE.Group();
  group.name = 'sphere-onlookers';
  group.position.set(cx - b.frame.x, y0 - b.frame.y, cz - b.frame.z);
  group.rotation.y = Math.atan2(ER[0], ER[1]);
  b.scene.add(group);
  const folk = buildGuests(b, group, onlookers(), true);
  const cam = new THREE.Vector3();
  b.every((_dt, time) => {
    const [t, s] = toTS(viewer.cam.x - cx, viewer.cam.z - cz);
    cam.set(-t, viewer.cam.y - y0, s);
    folk.update(cam, Math.hypot(t, s) < 230, time);
  });
}
