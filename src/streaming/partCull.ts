// `?map=real` keeps about a hundred districts in the scene, some 4,500 objects, and draws the world in two passes (src/realMap/farView.ts). three
// asks each object of every pass whether it can be seen. Here a district is asked as a whole first: one that is nowhere near the pass is left out
// of it, objects and all.

import * as THREE from 'three';

/** Room around a district's box (m): what moves in it may have gone this far since the box was last measured. */
export const PART_SLACK_M = 120;
/** Something this big (the sky, an endless floor) has no useful box: its district is always drawn. */
const ENDLESS_M = 4000;

interface Part {
  box: THREE.Box3;
  /** Asked for every pass: it holds a light (leaving one out would rebuild every shader), or something without an end. */
  always: boolean;
  /** What moves; measured again now and then. */
  moving: THREE.Mesh[];
  /** What is see-through, and what is solid and can be left out without leaving out anything see-through (`layersOf`). */
  clear: THREE.Object3D[];
  solid: THREE.Object3D[];
  /** How many things it has to draw. */
  weight: number;
  /** What stands still, each with a box of its own: a road under the camera is not hidden as a whole when only its lamps can be seen. */
  pieces: Piece[];
}

interface Piece {
  o: THREE.Mesh;
  box: THREE.Box3;
  /** Where it was when the box was taken. */
  at: THREE.Matrix4;
  /** Whether some of it is in that room, before its walls (`reaches`): a shop window by the door, the coaster's track in its station. Null: not known yet. */
  in?: { room: string; yes: boolean | null };
}

const sphere = new THREE.Sphere();
const around = new THREE.Box3();
const frustum = new THREE.Frustum();
const seen = new THREE.Matrix4();
const corner = new THREE.Vector3();
const copy = new THREE.Matrix4();

/** Takes `m` as it stands now into `part`'s box. */
function take(part: Part, m: THREE.Mesh): void {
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
  else part.box.union(sphere.getBoundingBox(around));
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

  /** `mount` is in the scene; `bounds` is the ground it stands on. It is drawn as ever until it has been measured (one a frame). */
  add(mount: THREE.Object3D, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): void {
    const box = new THREE.Box3(new THREE.Vector3(bounds.minX, 0, bounds.minZ), new THREE.Vector3(bounds.maxX, 10, bounds.maxZ));
    this.parts.set(mount, { box, always: true, moving: [], clear: [], solid: [], weight: 0, pieces: [] });
    this.fresh.push(mount);
    this.version++;
  }

  has(o: THREE.Object3D): boolean {
    return this.parts.has(o);
  }

  /** Changes whenever a district comes or goes. */
  version = 0;

  delete(mount: THREE.Object3D): void {
    this.parts.delete(mount);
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
        take(part, m);
        part.weight++;
        if (o.userData.dynamic || !o.frustumCulled || (m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) part.moving.push(m);
        else if (!m.children.length) {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          part.pieces.push({ o: m, box: new THREE.Box3().copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld), at: m.matrixWorld.clone() });
        }
      });
      layersOf(mount, part.clear, part.solid);
      this.order = [...this.parts.values()];
      return;
    }
    if (!this.order.length) return;
    const part = this.order[this.next++ % this.order.length];
    for (const m of part.moving) if (m.visible) take(part, m);
  }

  /** Leaves out what stands wholly beyond `reach` metres of (x, z). */
  hideBeyond(x: number, z: number, reach: number): void {
    const r2 = (reach + PART_SLACK_M) ** 2;
    this.hide(({ min, max }) => Math.max(min.x - x, 0, x - max.x) ** 2 + Math.max(min.z - z, 0, z - max.z) ** 2 > r2);
  }

  /** Leaves out what stands wholly outside `camera`'s view, or behind the walls around it. */
  hideUnseen(camera: THREE.PerspectiveCamera): void {
    frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    this.hide((box) => !frustum.intersectsBox(around.copy(box).expandByScalar(PART_SLACK_M)));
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
      if (!part.always && out(part.box, part.moving.length > 0) && !this.comesIn(part)) {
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

  private hide(out: (box: THREE.Box3) => boolean): void {
    for (const [mount, part] of this.parts) {
      if (part.always || !mount.visible || !out(part.box)) continue;
      mount.visible = false;
      this.hidden.push(mount);
    }
  }
}

/** The districts that are in the scene. */
export const districtParts = new PartCull();
