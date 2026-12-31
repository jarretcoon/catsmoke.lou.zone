// `?map=real` keeps about a hundred districts in the scene, some 4,500 objects, and draws the world in two passes (src/realMap/farView.ts). three
// asks each object of every pass whether it can be seen. Here a district is asked as a whole first: one that is nowhere near the pass is left out
// of it, objects and all.

import * as THREE from 'three';
import { Cover } from '../realMap/cover.ts';
import { hasOwnRoom, isStill, piecesOf, shapeOf, stands, wallsOf } from './coverWalls.ts';
import type { MeshWalls, Shape } from './coverWalls.ts';

/** Room around a district's box (m): what moves in it may have gone this far since the box was last measured. */
export const PART_SLACK_M = 120;
/** Something this big (the sky, an endless floor) has no useful box: its district is always drawn. */
const ENDLESS_M = 4000;

interface Part {
  mount: THREE.Object3D;
  box: THREE.Box3;
  /** Asked for every pass: it holds a light (leaving one out would rebuild every shader), or something without an end. */
  always: boolean;
  /**
   * The same, no larger than need be, for asking what a room's walls hide. The box above is made of the spheres round its things: a mile of road is 600 m high
   * in it, and stood behind every window.
   */
  tight: THREE.Box3;
  /** What moves; measured again now and then. */
  moving: THREE.Mesh[];
  /** What is see-through, and what is solid and can be left out without leaving out anything see-through (`layersOf`). */
  clear: THREE.Object3D[];
  solid: THREE.Object3D[];
  /** How many things it has to draw. */
  weight: number;
  /** What stands still, each with a box of its own: a road under the camera is not hidden as a whole when only its lamps can be seen. */
  pieces: Piece[];
  /** Its large solid walls (coverWalls.ts), and what of its moving things may be left out one by one. */
  walls: readonly MeshWalls[];
  loose: Loose[];
  /** Whether it is placed anew in this frame (`rest`). */
  awake: boolean;
  /** Whether some of it was in the far pass's view. */
  seen: boolean;
  /** Where the things of it that have no piece of their own were when it was last placed; null: it has bones, which move without it. */
  marks: Array<{ o: THREE.Object3D; was: THREE.Matrix4 }> | null;
  /** The frame it was last placed in, the one until which it is placed in every frame because something in it moved, and its turn among the others. */
  placed: number;
  lively: number;
  turn: number;
}

interface Piece {
  o: THREE.Mesh;
  box: THREE.Box3;
  /** How far (m) it may be drawn outside of its box; null: also when something is in front of it. */
  slack: number | null;
  /** Where it was when the box was taken, and as what. */
  at: THREE.Matrix4;
  shape: Shape;
  /** In which frame the walls are asked about it again: one that was just seen may be drawn a moment longer than need be. */
  again: number;
  /** Whether it was elsewhere when its district was last placed. */
  gone: boolean;
  /** Whether some of it is in that room, before its walls (`reaches`): a shop window by the door, the coaster's track in its station. Null: not known yet. */
  in?: { room: string; yes: boolean | null };
}

/** Something that moves, or comes in copies. */
interface Loose {
  o: THREE.Mesh;
  slack: number;
  shape: Shape;
  again: number;
  /** The sphere round it in the world, and of which placing of its district that is. */
  ball: THREE.Sphere;
  placed: number;
  /** Of its copies: which state of them the sphere round it is of. */
  version: number;
}

/**
 * The sphere round all copies, as they are now. three makes one the first time it draws them and then keeps it, wherever they are put later: the wheel of
 * a roulette table, made at the middle of the world and then set on its table, was not drawn from most sides. `more`: how far (m) they may go until next time.
 */
function roundCopies(m: THREE.InstancedMesh, more = 0): number {
  const old = m.boundingSphere?.clone() ?? null; // (three writes the new one into the same sphere)
  m.computeBoundingSphere();
  const now = m.boundingSphere!;
  if (now.radius < 0) m.boundingSphere = old; // there are none yet
  else if (old && old.center.distanceTo(now.center) + now.radius <= old.radius + 1e-3) m.boundingSphere = old; // given more room, by hand or here
  else now.radius += more;
  return m.instanceMatrix.version;
}

/** How far (m) out of its shape something may be drawn: hardly; by a shader of its own (palms in the wind); as points with a size; moving its limbs. */
function slackOf(m: THREE.Mesh): number | null {
  const all = [m.material].flat();
  if (!m.frustumCulled || !all.every((x) => x.depthTest)) return null;
  if ((m as unknown as THREE.Points).isPoints || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return 1.5;
  return all.some((x) => (x as THREE.ShaderMaterial).isShaderMaterial || Object.hasOwn(x, 'onBeforeCompile')) ? 0.6 : 0.02;
}

/** The most of these (m), for a district's tight box. */
const STILL_SLACK_M = 1.5;

/** Room round a district that something moves in (m), for asking about it as a whole. */
const MOVES_M = 12;

/** Room round a car, a bus or someone on foot (m): doors open, arms are stretched out. */
const ABOUT_M = 1.5;
/** Something wider than this (m) is no car. */
const ABOUT_MOST_M = 25;
/** Frames until it is measured again: a driver gets in, a trailer is hitched. */
const ABOUT_AGAIN = 90;

/** What stands still and was seen is asked about again after this many frames, and up to three more, so that not all of it has its turn in the same one. */
const SEEN_AGAIN = 3;
/** A district farther off than this (m), in which nothing moves, is placed only in every `PLACE_EVERY`th frame... */
const PLACE_NEAR_M = 60;
const PLACE_EVERY = 4;
/** ...and one in which something does, in every frame until it has stood still for so many. */
const LIVELY_FRAMES = 40;

/** How far (m) what hangs on `o` reaches from where it is; -1: it is not to be left out. */
export function reachOf(o: THREE.Object3D): number {
  let ok = true;
  o.traverse((c) => {
    if ((c as THREE.Light).isLight) ok = false; // leaving one out would rebuild every shader
    const { material } = c as THREE.Mesh;
    if (material && ![material].flat().every((m) => m.depthTest)) ok = false; // drawn over what stands before it
  });
  if (!ok) return -1;
  const { min, max } = around.setFromObject(o);
  const e = o.matrixWorld.elements;
  const r = Math.hypot(Math.max(max.x - e[12], e[12] - min.x), Math.max(max.y - e[13], e[13] - min.y), Math.max(max.z - e[14], e[14] - min.z));
  return r < ABOUT_MOST_M ? r + ABOUT_M : -1;
}

const sphere = new THREE.Sphere();
const around = new THREE.Box3();
const frustum = new THREE.Frustum();
const seen = new THREE.Matrix4();
const corner = new THREE.Vector3();
const copy = new THREE.Matrix4();

/** Takes `m` as it stands now into `part`'s box; into its tight one too, unless `still`: what stands still has an exact box for that. */
function take(part: Part, m: THREE.Mesh, still = false): void {
  const copies = m as unknown as THREE.InstancedMesh;
  if (copies.isInstancedMesh) {
    if (!copies.count) return;
    if (!copies.boundingSphere) copies.computeBoundingSphere();
    sphere.copy(copies.boundingSphere!);
  } else {
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    sphere.copy(m.geometry.boundingSphere!);
  }
  if (sphere.radius < 0) return;
  sphere.applyMatrix4(m.matrixWorld);
  if (!(sphere.radius < ENDLESS_M)) part.always = true;
  else {
    part.box.union(sphere.getBoundingBox(around));
    if (!still) part.tight.union(around);
  }
}

/** Sorts what `o` draws into see-through and solid. False when something see-through is in it: what is solid but holds such a thing is in neither list. */
export function layersOf(o: THREE.Object3D, clear: THREE.Object3D[], solid: THREE.Object3D[]): boolean {
  const material = (o as THREE.Mesh).material;
  if (material && [material].flat().some((m) => m.transparent)) {
    clear.push(o); // and all that hangs on it goes with it
    return false;
  }
  let all = true;
  for (const c of o.children) if (!layersOf(c, clear, solid)) all = false;
  if (material && all) solid.push(o);
  return all;
}

/** One district, for a pass that draws the world in two goes. */
export interface SeenPart {
  mount: THREE.Object3D;
  weight: number;
  clear: readonly THREE.Object3D[];
  solid: readonly THREE.Object3D[];
}

/** The inside of a building a camera is in. */
export interface Room {
  /** Its district. */
  mount: THREE.Object3D;
  /** The space of each of its rooms, and of its doorways. */
  spaces: readonly THREE.Box3[];
}

/** A space this small (square metres) is a doorway: from there he also sees what stands right beside it. */
const DOORWAY_M2 = 40;
const BESIDE_M = 2;
/** What only touches a room, such as the wall around the hole cut for it, is not in it. */
const TOUCH_M = 0.06;
/** Triangles looked at in a frame, to find out what reaches into a room. */
const A_FRAME = 12000;

/** Whether one of a building's spaces is no more than a way in. */
export function isDoorway(s: THREE.Box3): boolean {
  return (s.max.x - s.min.x) * (s.max.z - s.min.z) < DOORWAY_M2;
}

/** The places from which a room's walls hide nothing: its rooms, and a little around its doorways. */
export function openSpaces(spaces: readonly THREE.Box3[]): THREE.Box3[] {
  return spaces.map((s) => {
    const by = isDoorway(s) ? BESIDE_M : -TOUCH_M;
    return s.clone().expandByVector(new THREE.Vector3(by, -TOUCH_M, by));
  });
}

/** Looks through `left.n` more triangles of `m`, from `left.at` on, for one that comes into `spaces`. Null: there are more to look at. */
export function reaches(m: THREE.Mesh, spaces: readonly THREE.Box3[], left: { at: number; n: number }): boolean | null {
  const { position } = m.geometry.attributes;
  const { index } = m.geometry;
  const end = index ? index.count : position.count;
  for (; left.at + 2 < end; left.at += 3) {
    if (left.n-- <= 0) return null;
    around.makeEmpty();
    for (let k = 0; k < 3; k++) around.expandByPoint(corner.fromBufferAttribute(position, index ? index.getX(left.at + k) : left.at + k).applyMatrix4(m.matrixWorld));
    for (const s of spaces) if (s.intersectsBox(around)) return true;
  }
  return false;
}

/** What the walls around a camera hide (src/realMap/indoorSight.ts). */
export interface Sight {
  behind(camera: THREE.PerspectiveCamera): ((box: THREE.Box3, moves: boolean) => boolean) | null;
  readonly room: Room | null;
}

/** From now on `o` is watched for moving. */
function mark(part: Part, o: THREE.Object3D): void {
  if (part.marks && !part.marks.some((m) => m.o === o)) part.marks.push({ o, was: o.matrixWorld.clone() });
}

export class PartCull {
  /** Set on the page that has rooms to look out of. */
  sight: Sight | null = null;
  private readonly parts = new Map<THREE.Object3D, Part>();
  private readonly fresh: THREE.Object3D[] = [];
  private order: Part[] = [];
  private next = 0;
  private readonly hidden: THREE.Object3D[] = [];
  private readonly behind: THREE.Object3D[] = [];
  private room: Room | null = null; // whose `open` spaces these are
  private open: THREE.Box3[] = [];
  /** What may reach into the room, and is not looked at yet. */
  private unsure: Piece[] = [];
  private readonly left = { at: 0, n: 0 };
  private resting = false;
  /** False: every district is placed anew in every frame (the timing scripts switch it). */
  restOn = true;

  /** `mount` is in the scene; `bounds` is the ground it stands on. It is drawn as ever until it has been measured (one a frame). */
  add(mount: THREE.Object3D, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): void {
    const box = new THREE.Box3(new THREE.Vector3(bounds.minX, 0, bounds.minZ), new THREE.Vector3(bounds.maxX, 10, bounds.maxZ));
    const part: Part = { mount, box, tight: new THREE.Box3(), always: true, moving: [], clear: [], solid: [], weight: 0, pieces: [], walls: [], loose: [], awake: true, seen: true, marks: [], placed: -Infinity, lively: 0, turn: this.turns++ };
    this.parts.set(mount, part);
    mount.updateMatrixWorld = (force) => {
      if (this.resting && !(part.awake && this.isDue(part))) return;
      THREE.Object3D.prototype.updateMatrixWorld.call(mount, force);
      this.look(part);
    };
    this.fresh.push(mount);
    this.version++;
  }

  has(o: THREE.Object3D): boolean {
    return this.parts.has(o);
  }

  private turns = 0;
  private draws = 0;

  /** Whether a district that can be seen is placed anew in this frame. One that was out of sight till now is. */
  private isDue(part: Part): boolean {
    return !part.marks || part.lively > this.draws || this.draws - part.placed >= PLACE_EVERY || (this.draws + part.turn) % PLACE_EVERY === 0;
  }

  /** Whether something in a district moved since it was last placed. */
  private look(part: Part): void {
    part.placed = this.draws;
    let moved = false;
    for (const m of part.marks ?? []) {
      if (m.was.equals(m.o.matrixWorld)) continue;
      m.was.copy(m.o.matrixWorld);
      moved = true;
    }
    for (const p of part.pieces) {
      const gone = !p.at.equals(p.o.matrixWorld);
      if (gone === p.gone) continue;
      moved = true;
      p.gone = gone;
      mark(part, p.o);
    }
    if (moved) part.lively = this.draws + LIVELY_FRAMES;
  }

  /** Changes whenever a district comes or goes. */
  version = 0;

  /** The districts that stand within `r` metres of (x, z). */
  around(x: number, z: number, r: number): Array<{ mount: THREE.Object3D; box: THREE.Box3 }> {
    return [...this.parts.values()].filter(({ box }) => box.min.x < x + r && box.max.x > x - r && box.min.z < z + r && box.max.z > z - r);
  }

  delete(mount: THREE.Object3D): void {
    if (this.parts.delete(mount)) delete (mount as { updateMatrixWorld?: unknown }).updateMatrixWorld; // three's own again
    this.version++;
    this.order = [...this.parts.values()];
    const i = this.fresh.indexOf(mount);
    if (i >= 0) this.fresh.splice(i, 1);
  }

  /** Once a frame, with the scene's matrices up to date: measures one new district, or what moves in one that is known. */
  measure(): void {
    this.lookIn();
    const mount = this.fresh.shift();
    if (mount) {
      const part = this.parts.get(mount)!;
      part.always = false;
      mount.traverse((o) => {
        const m = o as THREE.Mesh;
        if ((o as THREE.Light).isLight) part.always = true;
        if (!m.geometry || !m.geometry.attributes.position) return;
        const copies = m as unknown as THREE.InstancedMesh;
        const version = copies.isInstancedMesh ? roundCopies(copies) : 0;
        const moves = o.userData.dynamic || !o.frustumCulled || (m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh;
        take(part, m, !moves && !m.children.length);
        part.weight++;
        if ((m as unknown as THREE.SkinnedMesh).isSkinnedMesh) part.marks = null;
        else if (moves || m.children.length) part.marks?.push({ o: m, was: m.matrixWorld.clone() });
        if (moves) {
          part.moving.push(m);
          const slack = slackOf(m);
          if (slack !== null && !m.children.length) part.loose.push({ o: m, slack, shape: shapeOf(m), version, again: 0, ball: new THREE.Sphere(), placed: NaN });
        } else if (!m.children.length) {
          const shape = shapeOf(m);
          const box = hasOwnRoom(shape.g) ? shape.g.boundingSphere!.getBoundingBox(new THREE.Box3()) : new THREE.Box3().copy(shape.g.boundingBox!);
          part.pieces.push({ o: m, shape, box: box.applyMatrix4(m.matrixWorld), at: m.matrixWorld.clone(), slack: slackOf(m), again: 0, gone: false });
          part.tight.union(around.copy(box).expandByScalar(STILL_SLACK_M));
        }
      });
      part.walls = wallsOf(mount);
      for (const w of part.walls) w.shape = shapeOf(w.mesh);
      layersOf(mount, part.clear, part.solid);
      this.order = [...this.parts.values()];
      return;
    }
    if (!this.order.length) return;
    const part = this.order[this.next++ % this.order.length];
    if (!part.awake && part.moving.length) part.mount.updateMatrixWorld(true); // what moves out of sight may come into it
    for (const l of part.loose) {
      const copies = l.o as unknown as THREE.InstancedMesh;
      if (copies.isInstancedMesh && copies.visible && copies.instanceMatrix.version !== l.version) (l.version = roundCopies(copies, 4)), (l.again = 0), (l.placed = NaN);
    }
    for (const m of part.moving) if (m.visible) take(part, m);
  }

  /**
   * The renderer places every object of the scene anew in every frame, some 5,500 of them. While `draw` runs, it does so only with the districts that this
   * frame can show: those `hideUnseen` found in the far pass's view, and those within `reach` metres of (x, z), for the near pass and its shadows.
   */
  withRest(x: number, z: number, reach: number, draw: () => void): void {
    const r2 = (reach + PART_SLACK_M) ** 2;
    this.draws++;
    for (const part of this.parts.values()) {
      const { min, max } = part.box;
      const d2 = Math.max(min.x - x, 0, x - max.x) ** 2 + Math.max(min.z - z, 0, z - max.z) ** 2;
      part.awake = part.always || part.seen || d2 <= r2;
      if (part.always || d2 <= PLACE_NEAR_M ** 2) part.placed = -Infinity; // what he can walk up to, in every frame
    }
    this.resting = this.restOn;
    try {
      draw();
    } finally {
      this.resting = false;
    }
  }

  /** Leaves out what stands wholly beyond `reach` metres of (x, z). */
  hideBeyond(x: number, z: number, reach: number): void {
    const r2 = (reach + PART_SLACK_M) ** 2;
    this.hide(({ min, max }) => Math.max(min.x - x, 0, x - max.x) ** 2 + Math.max(min.z - z, 0, z - max.z) ** 2 > r2);
  }

  /** Leaves out what stands wholly outside `camera`'s view, or behind the walls around it. */
  hideUnseen(camera: THREE.PerspectiveCamera): void {
    frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    this.hide((box, part) => !(part.seen = frustum.intersectsBox(around.copy(box).expandByScalar(PART_SLACK_M))));
    this.hideBehind(camera);
  }

  /** Leaves out what the walls around `camera` hide, until `showBehind`: whole districts, and with `pieces` also what stands in the others. */
  hideBehind(camera: THREE.PerspectiveCamera, pieces = false): void {
    const out = this.sight?.behind(camera);
    if (!out) return;
    const room = this.sight!.room!;
    this.enter(room);
    for (const [mount, part] of this.parts) {
      if (!mount.visible || mount === room.mount) continue;
      if (!part.always && out(part.tight.isEmpty() ? part.box : part.tight, part.moving.length > 0) && !this.comesIn(part)) {
        mount.visible = false;
        this.behind.push(mount);
        continue;
      }
      if (!pieces) continue;
      let gone = false;
      for (const p of part.pieces) {
        if (!p.o.visible || !out(p.box, false) || this.isIn(p)) continue;
        if (!p.at.equals(p.o.matrixWorld)) {
          // nobody said that it moves, and it does
          part.moving.push(p.o);
          p.gone = true;
          mark(part, p.o);
          take(part, p.o);
          gone = true;
          continue;
        }
        p.o.visible = false;
        this.behind.push(p.o);
      }
      if (gone) part.pieces = part.pieces.filter((p) => !part.moving.includes(p.o));
    }
  }

  /** False: what stands behind the walls outside is drawn too (the timing scripts switch it). */
  coverOn = true;
  readonly cover = new Cover();
  /** How many districts and how many other things the last frame's walls hid. */
  readonly covered = { districts: 0, things: 0 };

  /** Leaves out what the large walls in `camera`'s view hide, and what is not in its view, until `showBehind`. */
  hideCovered(camera: THREE.PerspectiveCamera, scene?: THREE.Scene): void {
    if (!this.coverOn) return;
    this.frame++;
    const { cover, covered } = this;
    covered.districts = covered.things = 0;
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.zoom;
    frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    cover.begin(camera.matrixWorld.elements, tanY * camera.aspect, tanY, camera.far);
    for (const [mount, part] of this.parts) {
      if (!mount.visible || !part.walls.length || !frustum.intersectsBox(part.box)) continue;
      for (const w of part.walls) {
        const { min, max } = w.box;
        if (!cover.beside(min.x, min.y, min.z, max.x, max.y, max.z) && stands(w)) cover.walls(w);
      }
    }
    cover.end();
    for (const [mount, part] of this.parts) {
      if (!mount.visible) continue;
      const { min, max } = part.box;
      const more = part.moving.length ? MOVES_M : 1;
      if (!part.always && cover.hides(min.x - more, min.y - more, min.z - more, max.x + more, max.y + more, max.z + more)) {
        mount.visible = false;
        this.behind.push(mount);
        covered.districts++;
        continue;
      }
      for (const p of part.pieces) {
        if (p.slack === null || p.again > this.frame || !p.o.visible) continue;
        const { min: a, max: b } = p.box;
        const s = p.slack;
        if (!(cover.hides(a.x - s, a.y - s, a.z - s, b.x + s, b.y + s, b.z + s) || this.allHidden(p.o, s)) || p.gone || !isStill(p.o, p.shape)) {
          p.again = this.frame + SEEN_AGAIN + (p.o.id & 3);
          continue;
        }
        p.o.visible = false;
        this.behind.push(p.o);
        covered.things++;
      }
      for (const l of part.loose) {
        const { o, slack, shape, version } = l;
        if (l.again > this.frame || !o.visible) continue;
        const copies = o as unknown as THREE.InstancedMesh; // (or a skinned one: both have a sphere of their own)
        if (copies.isInstancedMesh && copies.instanceMatrix.version !== version) continue;
        const whole = copies.boundingSphere ?? (copies.isInstancedMesh ? null : o.geometry.boundingSphere);
        if (!whole || whole.radius < 0) continue;
        if (l.placed !== part.placed) {
          l.ball.copy(whole).applyMatrix4(o.matrixWorld);
          l.placed = part.placed;
        }
        const { center: c, radius } = l.ball;
        const r = radius + slack;
        if (!cover.hides(c.x - r, c.y - r, c.z - r, c.x + r, c.y + r, c.z + r) && !this.allHidden(o, slack)) {
          l.again = this.frame + SEEN_AGAIN + (o.id & 3);
          continue;
        }
        if (!isStill(o, shape)) continue;
        o.visible = false;
        this.behind.push(o);
        covered.things++;
      }
    }
    if (scene) this.hideAbout(scene);
  }

  private frame = 0;
  private readonly about = new WeakMap<THREE.Object3D, { r: number; again: number }>();

  /** The same for what goes about by itself: cars, buses, people. */
  private hideAbout(scene: THREE.Scene): void {
    for (const o of scene.children) {
      if (!o.visible || o.type !== 'Group' || !o.children.length || this.parts.has(o)) continue;
      let a = this.about.get(o);
      if (!a || a.again <= this.frame) {
        if (!a) this.about.set(o, (a = { r: 0, again: 0 }));
        a.r = reachOf(o);
        a.again = this.frame + ABOUT_AGAIN + (o.id % 30);
      }
      if (a.r < 0) continue;
      const e = o.matrixWorld.elements;
      if (!this.cover.hides(e[12] - a.r, e[13] - a.r, e[14] - a.r, e[12] + a.r, e[13] + a.r, e[14] + a.r)) continue;
      o.visible = false;
      this.behind.push(o);
      this.covered.things++;
    }
  }

  /** Whether every piece of something long is hidden. */
  private allHidden(o: THREE.Mesh, s: number): boolean {
    const p = piecesOf(o);
    if (!p) return false;
    const { boxes: b } = p;
    const n = b.length;
    for (let k = 0, i = p.seen; k < n; k += 6, i = i + 6 === n ? 0 : i + 6) {
      if (this.cover.hides(b[i] - s, b[i + 1] - s, b[i + 2] - s, b[i + 3] + s, b[i + 4] + s, b[i + 5] + s)) continue;
      p.seen = i;
      return false;
    }
    return true;
  }

  private enter(room: Room): void {
    if (this.room === room) return;
    this.room = room;
    this.open = openSpaces(room.spaces);
    this.unsure = [];
    this.left.at = 0;
  }

  /** Whether `p` reaches into the room. While that is not known, it does. */
  private isIn(p: Piece): boolean {
    const { name } = this.room!.mount;
    if (p.in?.room !== name) {
      p.in = { room: name, yes: this.open.some((s) => s.intersectsBox(p.box)) ? null : false };
      if (p.in.yes === null) this.unsure.push(p);
    }
    return p.in.yes !== false;
  }

  /** Looks some more at what may reach into the room. */
  private lookIn(): void {
    if (!this.unsure.length) return;
    this.left.n = A_FRAME;
    while (this.unsure.length && this.left.n > 0) {
      const p = this.unsure[0];
      const yes = reaches(p.o, this.open, this.left);
      if (yes === null) return;
      p.in = { room: this.room!.mount.name, yes };
      this.unsure.shift();
      this.left.at = 0;
    }
  }

  /** Whether something of `part` is in the room: what stands there, a train in its station, someone who came in from the street. */
  private comesIn(part: Part): boolean {
    if (!this.open.some((s) => s.intersectsBox(part.box))) return false;
    return part.pieces.some((p) => p.o.visible && this.isIn(p)) || part.moving.some((m) => m.visible && this.isThere(m));
  }

  private isThere(m: THREE.Mesh): boolean {
    const i = m as unknown as THREE.InstancedMesh;
    const whole = i.isInstancedMesh ? i.boundingSphere : m.geometry.boundingSphere;
    if (!whole || whole.radius < 0) return false;
    if (!this.open.some((s) => s.intersectsSphere(sphere.copy(whole).applyMatrix4(m.matrixWorld)))) return false;
    if (!i.isInstancedMesh) return true;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    for (let k = 0; k < i.count; k++) {
      i.getMatrixAt(k, copy);
      sphere.copy(m.geometry.boundingSphere!).applyMatrix4(copy).applyMatrix4(m.matrixWorld);
      if (this.open.some((s) => s.intersectsSphere(sphere))) return true;
    }
    return false;
  }

  showBehind(): void {
    for (const m of this.behind) m.visible = true;
    this.behind.length = 0;
  }

  /** The districts `camera` may see, without those that are always drawn. */
  seenBy(camera: THREE.PerspectiveCamera): SeenPart[] {
    frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    const found: SeenPart[] = [];
    const out = this.sight?.behind(camera);
    if (out) this.enter(this.sight!.room!);
    for (const [mount, part] of this.parts) {
      if (!part.always && mount.visible && frustum.intersectsBox(around.copy(part.box).expandByScalar(PART_SLACK_M)) && (!out || mount === this.room!.mount || !out(part.box, part.moving.length > 0) || this.comesIn(part))) found.push({ mount, weight: part.weight, clear: part.clear, solid: part.solid });
    }
    return found;
  }

  /** The pass is drawn: everything is back. */
  show(): void {
    for (const m of this.hidden) m.visible = true;
    this.hidden.length = 0;
    this.showBehind();
  }

  private hide(out: (box: THREE.Box3, part: Part) => boolean): void {
    for (const [mount, part] of this.parts) {
      if (part.always || !mount.visible || !out(part.box, part)) continue;
      mount.visible = false;
      this.hidden.push(mount);
    }
  }
}

/** The districts that are in the scene. */
export const districtParts = new PartCull();
