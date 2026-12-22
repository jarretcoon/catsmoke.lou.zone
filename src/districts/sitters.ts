// People who have sat down at a district's own seats: the crowd's own bodies in two instanced draws at most, gone when nobody is near enough to tell.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder.ts';
import { CrowdBatch, crowdLook, crowdMaterial, POSE } from '../humanKit.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import type { SeatSpot } from '../world/seats.ts';

/** How far off they are still drawn, metres from the middle of them. */
const SEEN = 150;
/** Within this many metres they get the fuller body, at most so many of them. */
const CLOSE = 18;
const FULL = 8;

/** Seats somebody on each spot `pick` says yes to (its place in the list, from north to south). Lou cannot take a seat that has somebody on it. */
export function sitters(b: DistrictBuilder, of: (s: SeatSpot) => boolean, pick: (i: number) => boolean): void {
  const guests = b.seats.filter(of).sort((p, q) => p.z - q.z || p.x - q.x).filter((_, i) => pick(i));
  if (!guests.length) return;
  const taken = new Set(guests.map((s) => s.id));
  for (const list of [b.seats, b.rideables] as { id?: string }[][]) for (let i = list.length - 1; i >= 0; i--) if (taken.has(list[i].id)) list.splice(i, 1);
  // the few nearest have the fuller body, everybody else the light one: two draws at most
  const full = new CrowdBatch(1, FULL);
  const light = new CrowdBatch(2, guests.length);
  const people = guests.map((s, i) => {
    const R = makeRng(hashString(`${b.def.id}|sitter|${i}`));
    const m = new THREE.Matrix4().makeRotationY(s.yaw);
    // (the seated body is made for a seat 0.75 up)
    return { at: s, m: m.setPosition(s.x - b.frame.x, s.y - b.frame.y + s.h - 0.75, s.z - b.frame.z), look: crowdLook(R), seed: R() };
  });
  b.res.shared(crowdMaterial().mat);
  for (const c of [full, light]) {
    b.res.geometry(c.mesh.geometry);
    c.mesh.frustumCulled = false;
    c.mesh.castShadow = false;
    c.mesh.userData.dynamic = true;
    c.mesh.visible = false;
    b.root.add(c.mesh);
  }
  const mid = guests.reduce((a, s) => [a[0] + s.x / guests.length, a[1] + s.z / guests.length], [0, 0]);
  const reach = SEEN + Math.max(...guests.map((s) => Math.hypot(s.x - mid[0], s.z - mid[1])));
  let last = '';
  b.every(() => {
    const seen = Math.hypot(viewer.cam.x - mid[0], viewer.cam.z - mid[1]) < reach;
    const far = (p: (typeof people)[number]) => Math.hypot(viewer.cam.x - p.at.x, viewer.cam.y - p.at.y, viewer.cam.z - p.at.z);
    const near = seen ? people.filter((p) => far(p) < CLOSE).sort((p, q) => far(p) - far(q)).slice(0, FULL) : [];
    light.mesh.visible = seen && near.length < people.length;
    full.mesh.visible = near.length > 0;
    const now = near.map((p) => people.indexOf(p)).sort((p, q) => p - q).join();
    if (!seen || (now === last && light.mesh.count === people.length - near.length)) return;
    last = now;
    for (const [c, list] of [[full, near], [light, people.filter((p) => !near.includes(p))]] as const) {
      list.forEach((p, i) => {
        c.mesh.setMatrixAt(i, p.m);
        c.setLook(i, p.look);
        c.setAnim(i, 0, 0, POSE.sit, p.seed);
      });
      c.mesh.count = list.length;
      c.touch(list.length);
    }
  });
}
