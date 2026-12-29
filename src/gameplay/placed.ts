// A piece of the old map at its place on the true-size one.
//
// The old build functions take a WorldBuilder and use the old map's own numbers. `placeOld` gives them one that keeps everything they make in those numbers,
// then brings it over: the drawn things as one group that is moved and turned (turn.ts), and every record the rest of the game reads (solids, shops, games,
// seats, rides, packs, zones, water, lights, people) with its numbers changed, into the lists of the district it is built in. So it loads and unloads with
// that district. The old updaters keep running in the old numbers: the camera, the cat and the car are put there for them and back afterwards.
//
// What cannot come over this way says so when it is built, by name.

import * as THREE from 'three';
import type { Rideable } from '../rides';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer, WorldBuilder } from '../world/builder';
import type { PlatformBox } from '../world/builder';
import { dropInteriorBoxes } from '../world/grandInteriors';
import { withMovedFrame } from '../world/movedFrame.ts';
import type { MovedFrame } from '../world/movedFrame.ts';
import { collectSeats, dropStools, edgeSeats, pruneSeats } from '../world/seats';
import { bakeStatic } from '../world/staticBatch.ts';
import { pictureOf } from '../world/textureKeep.ts';
import { dropUsable } from '../world/usable';
import type { Turn } from './turn.ts';

/** Cell of the static batch, metres: a room or two, so the camera still culls most of a big inside. */
const BAKE_CELL = 32;

const m4 = new THREE.Matrix4();
const keep = { cam: new THREE.Vector3(), cat: new THREE.Vector3(), catVel: new THREE.Vector3(), sun: new THREE.Vector3(), frustum: new THREE.Frustum() };

/** Runs `fn` with what the updaters read (`viewer`) in the old map's numbers, and puts it back. */
function inOldNumbers(t: Turn, frame: MovedFrame, toOld: THREE.Matrix4, fn: () => void): void {
  keep.cam.copy(viewer.cam);
  keep.cat.copy(viewer.cat);
  keep.catVel.copy(viewer.catVel);
  keep.sun.copy(viewer.sun);
  keep.frustum.copy(viewer.frustum);
  const { x, y, z, yaw } = viewer.car;
  const { noises, knocks } = viewer;
  viewer.cam.applyMatrix4(toOld);
  viewer.cat.applyMatrix4(toOld);
  viewer.catVel.transformDirection(toOld).multiplyScalar(keep.catVel.length());
  viewer.sun.transformDirection(toOld);
  for (const p of viewer.frustum.planes) p.applyMatrix4(toOld);
  [viewer.car.x, viewer.car.z] = t.back(x, z);
  viewer.car.y = y - t.y;
  viewer.car.yaw = yaw - t.yaw;
  viewer.noises = noises.map((n) => {
    const [nx, nz] = t.back(n.x, n.z);
    return { ...n, x: nx, z: nz };
  });
  viewer.knocks = [];
  try {
    withMovedFrame(frame, fn);
  } finally {
    for (const k of viewer.knocks) {
      const [kx, kz] = t.at(k.x, k.z);
      knocks.push({ ...k, x: kx, y: k.y + t.y, z: kz });
    }
    viewer.noises = noises;
    viewer.knocks = knocks;
    viewer.cam.copy(keep.cam);
    viewer.cat.copy(keep.cat);
    viewer.catVel.copy(keep.catVel);
    viewer.sun.copy(keep.sun);
    viewer.frustum.copy(keep.frustum);
    Object.assign(viewer.car, { x, y, z, yaw });
  }
}

/** The same ride, its points and turns in the world's numbers. Everything else is the old ride's own (its prompts may change while it runs). */
function movedRide(r: Rideable, t: Turn): Rideable {
  const put = (out: THREE.Vector3): THREE.Vector3 => {
    const [x, z] = t.at(out.x, out.z);
    return out.set(x, out.y + t.y, z);
  };
  const point = (p?: THREE.Vector3): THREE.Vector3 | undefined => p && put(p.clone());
  const w = Object.create(r) as Rideable;
  w.boardPoint = (out) => put(r.boardPoint(out));
  w.seat = (out) => put(r.seat(out));
  w.exitPoint = (out) => put(r.exitPoint(out));
  w.yaw = () => r.yaw() + t.yaw;
  if (r.view) {
    w.view = () => {
      const v = r.view!();
      return v && { ...v, yaw: v.yaw + t.yaw, look: point(v.look), focus: point(v.focus) };
    };
  }
  return w;
}

export interface OldPiece {
  /** For messages. */
  name: string;
  turn: Turn;
  /** The old build functions, in the order the old map runs them; one step each. */
  parts: ReadonlyArray<(old: WorldBuilder) => void>;
}

/** Builds the piece into district `b` (yield it from the district's own build). */
export function* placeOld(b: DistrictBuilder, piece: OldPiece): Generator<string> {
  const { turn: t, name } = piece;
  const owner = {};
  const frame: MovedFrame = { owner, at: t.at, y: t.y, yaw: t.yaw };
  b.res.onDispose(() => {
    dropUsable(owner);
    dropStools(owner);
    dropInteriorBoxes(owner);
  });

  const scene = new THREE.Scene();
  scene.fog = b.scene.fog;
  const old = new WorldBuilder(scene, false);
  old.pooledLights = true; // a point light is a record here; the district decides whether it is a scene child too
  for (const part of piece.parts) {
    withMovedFrame(frame, () => part(old));
    yield `${name}: built`;
  }
  // The rooms that wait for the cat to come near: he is near, or this district would not be loading.
  for (let i = 0; i < old.prebuild.length; i++) {
    const parts = withMovedFrame(frame, () => old.prebuild[i]());
    yield `${name}: room ${i + 1}`;
    for (let p = parts && withMovedFrame(frame, () => parts.next()); parts && !p!.done; p = withMovedFrame(frame, () => parts.next())) yield `${name}: room ${i + 1}, ${p!.value}`;
  }

  const addSeat = (s: Parameters<WorldBuilder['seat']>[0]): void => old.seat(s);
  collectSeats(old.root, addSeat);
  collectSeats(old.scene, addSeat);
  edgeSeats(old, addSeat);
  pruneSeats(old);
  yield `${name}: seats`;

  // ---- what is drawn
  bakeStatic(old.root, BAKE_CELL, new Set<THREE.Material>(old.nightMaterials.map((n) => n.mat)));
  const [ox, oz] = t.at(0, 0);
  const group = new THREE.Group();
  group.name = `old:${name}`;
  group.position.set(ox - b.frame.x, t.y - b.frame.y, oz - b.frame.z);
  group.rotation.y = t.yaw;
  group.add(old.root, scene);
  b.scene.add(group);
  yield `${name}: baked`;

  // ---- what the game reads
  const point = (p: THREE.Vector3): THREE.Vector3 => {
    const [x, z] = t.at(p.x, p.z);
    return new THREE.Vector3(x, p.y + t.y, z);
  };
  const spotAt = <T extends { position: THREE.Vector3; end?: THREE.Vector3 }>(s: T): T => ({ ...s, position: point(s.position), ...(s.end ? { end: point(s.end) } : {}) });
  const boxes = new Map<PlatformBox, PlatformBox>();
  const solid = (c: PlatformBox): PlatformBox => {
    let to = boxes.get(c);
    if (!to) boxes.set(c, (to = { ...t.rect(c), minY: c.minY + t.y, topY: c.topY + t.y }));
    return to;
  };
  for (const c of old.colliders) b.colliders.push(solid(c));
  for (const c of old.vipColliders) b.vipColliders.push(solid(c));
  for (const s of old.gamblingSpots) b.gamblingSpots.push(spotAt(s));
  for (const s of old.shopSpots) b.shopSpots.push(spotAt(s));
  for (const z of old.zones) b.zones.push(t.rect(z));
  for (const z of old.waterZones) b.waterZones.push({ ...t.rect(z), y: z.y + t.y });
  for (const m of old.staticMarkers) {
    const [x, z] = t.at(m.x, m.z);
    b.staticMarkers.push({ ...m, x, z });
  }
  // (the old map's footprints stay behind: the true-size drawing has the building already)
  b.nightMaterials.push(...old.nightMaterials);
  for (const l of old.lights) {
    l.light.position.copy(point(l.light.position));
    if ((l.light as THREE.SpotLight).isSpotLight) {
      const s = l.light as THREE.SpotLight;
      s.target.position.copy(point(s.target.position));
      scene.remove(s, s.target);
      b.worldObjects.push(s, s.target);
    } else if (!b.pooledLights) b.worldObjects.push(l.light);
    b.lights.push(l);
  }

  const seated = new Set(old.seats.map((s) => s.id));
  for (const s of old.seats) {
    const [x, z] = t.at(s.x, s.z);
    b.seatAt({ ...s, x, y: s.y + t.y, z, yaw: s.yaw + t.yaw });
  }
  for (const r of old.rideables) if (!seated.has(r.id)) b.rideables.push(movedRide(r, t));

  for (const r of old.restaurants) {
    b.restaurants.push({
      ...r,
      counter: point(r.counter),
      pickup: point(r.pickup),
      door: point(r.door),
      queue: r.queue.map(point),
      workers: r.workers.map(point),
      tables: r.tables.map((s) => ({ ...s, pos: point(s.pos), yaw: s.yaw + t.yaw, ...(s.via ? { via: s.via.map(point) } : {}) })),
      ...(r.staff ? { staff: r.staff.map((s) => ({ ...s, pos: point(s.pos), yaw: s.yaw + t.yaw, ...(s.to ? { to: point(s.to) } : {}) })) } : {}),
      ...(r.tail ? { tail: r.tail.map(point) } : {}),
      ...(r.waits ? { waits: r.waits.map(point) } : {}),
      bounds: t.rect(r.bounds),
    });
  }

  const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.yaw);
  const bring = (o: THREE.Object3D): void => {
    o.position.copy(point(o.position));
    o.quaternion.premultiply(turned);
    b.worldObjects.push(o);
  };
  for (const p of old.cigPickups) {
    p.mesh.removeFromParent(); // (a lazy room took it into its own group)
    bring(p.mesh);
    b.cigPickups.push({ ...p, id: b.cigPickups.length, position: point(p.position) });
  }
  for (const p of old.props) {
    p.obj.removeFromParent();
    bring(p.obj);
    b.props.push(p);
  }

  for (const r of old.crowd.tourists) b.crowd.tourists.push({ ...r, pts: r.pts.map(([x, z]) => t.at(x, z)) });
  for (const p of old.crowd.performers) {
    const [x, z] = t.at(p.x, p.z);
    b.crowd.performers.push({ ...p, x, z, y: (p.y ?? 0) + t.y, facing: p.facing + t.yaw });
  }
  for (const g of old.crowd.guards) b.crowd.guards.push({ ...g, pts: g.pts.map(([x, z]) => t.at(x, z)), kick: t.at(g.kick[0], g.kick[1]), zone: t.rect(g.zone) });

  // ---- what moves
  if (old.updaters.length) {
    const toOld = m4.clone().makeRotationY(t.yaw).setPosition(ox, t.y, oz).invert();
    const pairs = [...boxes];
    b.every((dt, time, night) => {
      inOldNumbers(t, frame, toOld, () => {
        for (const fn of old.updaters) fn(dt, time, night);
      });
      // a door or a lift moves its box: the world's box follows
      for (const [from, to] of pairs) {
        const r = t.rect(from);
        to.minX = r.minX;
        to.maxX = r.maxX;
        to.minZ = r.minZ;
        to.maxZ = r.maxZ;
        to.minY = from.minY + t.y;
        to.topY = from.topY + t.y;
      }
    });
  }

  // ---- what it costs: its pictures go to the GPU ahead of time and come off it with the district (a cached picture is sent again when it is next needed);
  // the materials are the old map's shared ones and stay
  const pictures = new Set<THREE.Texture>();
  group.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m) return;
    for (const x of Array.isArray(m) ? m : [m]) {
      b.res.shared(x);
      for (const v of Object.values(x)) if ((v as THREE.Texture | null)?.isTexture) pictures.add(v as THREE.Texture);
    }
  });
  for (const p of pictures) {
    b.res.texture(p);
    const img = pictureOf(p); // (asking for `image` would paint every picture that was let go again, all in this one step)
    b.borrowedCanvasMB += ((img?.width ?? 0) * (img?.height ?? 0) * 4) / 1048576;
  }
}
