/**
 * Everybody who stands about in front of the stands: the staff behind the counters, the lines before them, the tables, the balcony's rail, the robots'
 * audience, people talking in the halls. The crowd's own bodies (humanKit.ts) in three instanced draws: a full one for the few beside the camera, a lighter
 * one, and a plain one. Those who walk are tourists (build.ts).
 */
import * as THREE from 'three';
import { adultScale, CrowdBatch, crowdLook, crowdMaterial, POSE } from '../../../humanKit.ts';
import type { LookOverride } from '../../../humanKit.ts';
import type { DistrictBuilder } from '../../../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../../../streaming/rng.ts';
import { ATRIUM_HALF, COUNTERS, R, ROBOTS, TABLES, Y, spansAt } from './plan.ts';

const D = Math.PI / 180;
const FULL = 5;
const LIGHT = 34;
const PLAIN = 150;

export interface Guest {
  t: number;
  s: number;
  y: number;
  /** The way they face, in (t, s). */
  ft: number;
  fs: number;
  pose: number;
  /** The one they talk to: +1 on their left, -1 on their right. */
  mate: number;
  wear?: LookOverride;
}

/** Whether somebody has room to stand here. */
export function standsFree(t: number, s: number, y: number): boolean {
  for (const [a, b] of [[0, 0], [0.24, 0], [-0.24, 0], [0, 0.24], [0, -0.24]]) {
    const over = spansAt(t + a, s + b);
    if (!over.some((x) => !x[2] && Math.abs(x[1] - y) < 0.05) && y > 0.1) return false;
    if (over.some((x) => x[0] < y + 1.9 && x[1] > y + 0.05)) return false;
  }
  return true;
}

/** Where they all stand. The same people every time. */
export function guestList(): Guest[] {
  const out: Guest[] = [];
  const roll = makeRng(hashString('sphere guests'));
  const pick = <T>(a: readonly T[]): T => a[Math.floor(roll() * a.length) % a.length];
  const put = (t: number, s: number, y: number, ft: number, fs: number, pose: number, mate = 0, wear?: LookOverride): void => {
    if (standsFree(t, s, y)) out.push({ t, s, y, ft, fs, pose, mate, wear });
  };
  for (const c of COUNTERS) {
    // (x along its front, o out from its middle: toward the axis is where the guests are)
    const at = (x: number, o: number): [number, number] => [Math.sin(c.phi) * (c.r + o) + Math.cos(c.phi) * x, Math.cos(c.phi) * (c.r + o) - Math.sin(c.phi) * x];
    const inT = -Math.sin(c.phi);
    const inS = -Math.cos(c.phi);
    const desk = c.id === 'box-office';
    const food = /west-bar|east-bar|east-200|east-300/.test(c.id);
    const wear: LookOverride = desk || c.id === 'store' ? { top: 0xe8eef6, vest: 0x1a3a8a } : food ? { top: 0xf2f2ee, vest: c.id === 'east-300' ? 0x9a2440 : c.id === 'east-200' ? 0x9a1f1a : 0x26282e } : { top: 0x9ac8ff, vest: 0x15161b };
    for (const x of desk ? [-3.35, -1.15, 1.05, 3.25] : c.id === 'store' ? [-2, 1.6] : [-2.6, 0.7, 2.7]) {
      const [t, s] = at(x + (roll() - 0.5) * 0.3, c.d / 2 + 0.45);
      put(t, s, c.y, inT, inS, POSE.free, 0, wear);
    }
    // the line
    for (const [x, n] of desk ? [[-1.4, 3], [2.6, 2]] : c.id === 'store' ? [[-2.4, 1]] : [[-1.9, 3], [1.9, 2]])
      for (let i = 0; i < n; i++) {
        if (i && roll() < 0.2) continue;
        const [t, s] = at(x + (roll() - 0.5) * 0.35, -c.d / 2 - 0.62 - i * (0.85 + 0.15 * roll()));
        const turn = (roll() - 0.5) * 0.5;
        put(t, s, c.y, -inT * Math.cos(turn) - inS * Math.sin(turn), -inS * Math.cos(turn) + inT * Math.sin(turn), pick([POSE.phone, POSE.pockets, POSE.free, POSE.gawk]));
      }
  }
  for (const c of TABLES) {
    const n = roll() < 0.45 ? 3 : 2;
    const from = roll() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = from + (i / n) * 6.283 + (roll() - 0.5) * 0.4;
      put(Math.sin(c.phi) * c.r + Math.sin(a) * 0.8, Math.cos(c.phi) * c.r + Math.cos(a) * 0.8, c.y, -Math.sin(a), -Math.cos(a), i ? pick([POSE.talk, POSE.sip, POSE.phone]) : POSE.sip, i % 2 ? 1 : -1);
    }
  }
  // looking down from the fourth floor's rail, over the atrium
  for (const deg of [-43, -41.6, -35, -25.5, -24.2, -20, -7.5, -6.2, 1.5, 24.5, 27, 28.3, 36, 41]) {
    const phi = deg * D;
    const r = R.edge4 - 0.55;
    put(Math.sin(phi) * r, Math.cos(phi) * r, Y.l4, Math.sin(phi), Math.cos(phi), pick([POSE.film, POSE.gawk, POSE.free, POSE.photo, POSE.phone]));
  }
  // round the robots
  for (const [i, p] of ROBOTS.entries()) {
    const side = i === 4 ? -1 : 1;
    for (const a of [-0.75, 0.7]) {
      const q = 2.3 + 0.4 * roll();
      put(p.t + Math.sin(a) * q, p.s + Math.cos(a) * q * side, p.y, -Math.sin(a), -Math.cos(a) * side, pick([POSE.film, POSE.gawk, POSE.photo]));
    }
  }
  // two and two in the halls
  for (const [deg, r, y] of [
    [-36, 58, Y.l1], [-24, 54, Y.l1], [-1, 50, Y.l1], [2, 69.5, Y.l1], [12, 52, Y.l1], [27, 57, Y.l1], [34, 61, Y.l1], [46, 64, Y.l1], [48, 53, Y.l1],
    [-33, 51.5, Y.l2], [-19, 50, Y.l2], [-10, 68.5, Y.l2], [6.5, 50, Y.l2], [17, 50.5, Y.l2], [21.5, 68, Y.l2], [40, 58, Y.l2], [-49, 50, Y.l2], [-63, 50, Y.l2], [49, 50, Y.l2], [63, 50.5, Y.l2],
    [-38, 54, Y.l4], [-15, 54, Y.l4], [20, 54, Y.l4], [33, 54.2, Y.l4], [-49, 55, Y.l4], [-62, 54.6, Y.l4], [49, 55, Y.l4], [63, 54.6, Y.l4],
    [-60, 59, Y.l6], [-45, 63, Y.l6], [-37, 67, Y.l6], [-22, 59, Y.l6], [-5, 60, Y.l6], [14, 68, Y.l6], [22, 59, Y.l6], [34, 67, Y.l6], [44, 60, Y.l6], [60, 59, Y.l6],
    [-58, 62, Y.l7], [-40, 61, Y.l7], [-12, 61, Y.l7], [6, 61.5, Y.l7], [22, 68, Y.l7], [35, 61.5, Y.l7], [47, 63, Y.l7], [61, 62, Y.l7],
  ] as const) {
    const a = roll() * 6.28;
    const [t, s] = [Math.sin(deg * D) * r, Math.cos(deg * D) * r];
    const n = roll() < 0.3 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const q = a + (i / n) * 6.283;
      put(t + Math.sin(q) * 0.52, s + Math.cos(q) * 0.52, y, -Math.sin(q + 0.25), -Math.cos(q + 0.25), i ? pick([POSE.talk, POSE.free, POSE.phone, POSE.pockets]) : POSE.talk, i % 2 ? 1 : -1);
    }
  }
  return out;
}

export interface Guests {
  /** The camera in the building's frame (x is -t), and whether anybody is to be drawn at all. */
  update(cam: THREE.Vector3, on: boolean, time: number): void;
  count: number;
}

/** `outside`: they stand outdoors, where all of them near enough can be seen. */
export function buildGuests(b: DistrictBuilder, group: THREE.Object3D, list: readonly Guest[] = guestList(), outside = false): Guests {
  const all = list.map((g, i) => {
    const R0 = makeRng(hashString(`sphere guest ${i}`));
    const look = crowdLook(R0, g.wear);
    const size = adultScale(look[8], R0());
    const m = new THREE.Matrix4().makeRotationY(Math.atan2(-g.ft, g.fs)).scale(new THREE.Vector3(size, size, size)).setPosition(-g.t, g.y + 0.02, g.s);
    return { g, look, m, seed: R0(), side: Math.abs(Math.atan2(g.t, g.s)) > ATRIUM_HALF, far: 0 };
  });
  b.res.shared(crowdMaterial().mat);
  const kinds = ([[0, FULL], [1, LIGHT], [2, PLAIN]] as const).map(([lod, cap]) => {
    const c = new CrowdBatch(lod, cap);
    b.res.geometry(c.mesh.geometry);
    c.mesh.name = `guests ${lod}`;
    c.mesh.frustumCulled = false;
    c.mesh.castShadow = false;
    c.mesh.receiveShadow = false;
    c.mesh.userData.dynamic = true;
    c.mesh.count = 0;
    group.add(c.mesh);
    return { c, cap };
  });
  // a soft shadow under each
  const canvas = b.res.canvas(64, 64);
  const g2 = canvas.getContext('2d')!;
  const grad = g2.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.6)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g2.fillStyle = grad;
  g2.fillRect(0, 0, 64, 64);
  const shade = new THREE.InstancedMesh(
    b.res.geometry(new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2)),
    b.res.material(new THREE.MeshBasicMaterial({ map: b.res.texture(new THREE.CanvasTexture(canvas)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })),
    LIGHT + FULL
  );
  shade.name = 'guests shade';
  shade.frustumCulled = false;
  shade.count = 0;
  group.add(shade);
  const flat = new THREE.Matrix4();
  const at = new THREE.Vector3(Infinity, 0, 0);
  return {
    count: all.length,
    update(cam, on, time) {
      for (const k of kinds) k.c.mesh.visible = on;
      shade.visible = on;
      if (!on) return;
      crowdMaterial().time.value = time;
      if (cam.distanceToSquared(at) < 0.25) return;
      at.copy(cam);
      const phi = Math.atan2(-cam.x, cam.z);
      const open = cam.y > Y.l2 - 0.4 && cam.y < Y.l6 - 0.6; // (in the atrium one floor looks at another)
      const seen = all.filter((p) => {
        p.far = Math.hypot(p.g.t + cam.x, p.g.s - cam.z, p.g.y + 1 - cam.y);
        if (p.far > (outside ? 130 : 75)) return false;
        if (outside) return true;
        const same = cam.y > p.g.y - 0.3 && cam.y < p.g.y + 6;
        if (same) return true;
        return open && !p.side && Math.abs(phi) < ATRIUM_HALF && p.g.y > Y.l1 && p.g.y < Y.l6;
      });
      seen.sort((p, q) => p.far - q.far);
      let i = 0;
      for (const [n, { c, cap }] of kinds.entries()) {
        let k = 0;
        while (k < cap && i < seen.length && (n === 2 || seen[i].far < [6.5, 24][n])) {
          const p = seen[i++];
          c.mesh.setMatrixAt(k, p.m);
          c.setLook(k, p.look);
          c.setAnim(k, 0, 0, p.g.pose, p.seed);
          c.setPartner(k, p.g.mate);
          if (n < 2) shade.setMatrixAt(i - 1, flat.makeTranslation(-p.g.t, p.g.y + 0.03, p.g.s));
          k++;
        }
        c.mesh.count = k;
        if (n < 2) shade.count = i;
        if (k) c.touch(k);
      }
      shade.instanceMatrix.needsUpdate = true;
    },
  };
}
