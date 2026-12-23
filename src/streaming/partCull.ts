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
}

const sphere = new THREE.Sphere();
const around = new THREE.Box3();
const frustum = new THREE.Frustum();
const seen = new THREE.Matrix4();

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

export class PartCull {
  private readonly parts = new Map<THREE.Object3D, Part>();
  private readonly fresh: THREE.Object3D[] = [];
  private order: Part[] = [];
  private next = 0;
  private readonly hidden: THREE.Object3D[] = [];

  /** `mount` is in the scene; `bounds` is the ground it stands on. It is drawn as ever until it has been measured (one a frame). */
  add(mount: THREE.Object3D, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): void {
    const box = new THREE.Box3(new THREE.Vector3(bounds.minX, 0, bounds.minZ), new THREE.Vector3(bounds.maxX, 10, bounds.maxZ));
    this.parts.set(mount, { box, always: true, moving: [], clear: [], solid: [], weight: 0 });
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

  /** Leaves out what stands wholly outside `camera`'s view. */
  hideUnseen(camera: THREE.Camera): void {
    frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    this.hide((box) => !frustum.intersectsBox(around.copy(box).expandByScalar(PART_SLACK_M)));
  }

  /** The districts `camera` may see, without those that are always drawn. */
  seenBy(camera: THREE.Camera): SeenPart[] {
    frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    const found: SeenPart[] = [];
    for (const [mount, part] of this.parts) {
      if (!part.always && mount.visible && frustum.intersectsBox(around.copy(part.box).expandByScalar(PART_SLACK_M))) found.push({ mount, weight: part.weight, clear: part.clear, solid: part.solid });
    }
    return found;
  }

  /** The pass is drawn: everything is back. */
  show(): void {
    for (const m of this.hidden) m.visible = true;
    this.hidden.length = 0;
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
