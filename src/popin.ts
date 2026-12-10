// Pop-in counter: the loader gate's check (c), loader-design.md section 4 ("0 frames where a mesh enters view within 200 m other than through the dither fade").
//
// Check and dev builds only (src/main.ts `__game.popin`; the live build does not contain this file). Nothing here draws, changes or keeps anything in the
// scene, and nothing draws from Math.random (no three.js object with a uuid is made while sampling), so a check run that samples sees the same world as one that does not.
//
// What counts: an object that BECAME present between two samples and is, now, in the camera's view and within RADIUS metres of the camera.
//   present  = in the scene with every ancestor visible (what `traverseVisible` reaches) and drawable (a mesh, points, line or sprite with a material).
//   in view  = its bounding sphere meets the camera frustum.
//   within   = the distance from the camera to the nearest point of its bounding sphere is at most RADIUS.
// So: a building that was there and comes into the picture because the camera turned, or a car that drives toward the player, is NOT a pop-in (it was
// present the sample before); a district that is built, a group that is switched on, or a mesh that is added while it is in view and near, IS.
// Things that arrive on purpose without a pop mark themselves with `userData.popin` on the object or any ancestor: 'fade' (dithered in: the crowd, the cars drawn
// from agents.ts), 'swap' (replaces something that was drawn the same frame: an instanced car and its full-size body) or 'fx' (an effect that comes and goes with
// what the game is doing, not with what is loaded). A sprite is an effect by nature (smoke puffs, speech bubbles) and counts as 'fx' without a mark. They are counted
// apart, not hidden.

import * as THREE from 'three';

/** The distance inside which an object may not appear (loader-design.md section 2, the pop-in rule). */
export const POPIN_RADIUS_M = 200;

/** Values of `userData.popin` that excuse an arrival. */
export type PopinExcuse = 'fade' | 'swap' | 'fx';

export interface PopinEvent {
  /** Which sample (1 = the first after the baseline). */
  sample: number;
  /** three.js object id, the name of the nearest named ancestor (or the type), and the object's own type. */
  id: number;
  source: string;
  type: string;
  /** What it is made of: the geometry's type and vertex count, and the material's type (to tell unnamed meshes apart). */
  info: string;
  /** Metres from the camera to the nearest point of the object's bounding sphere. */
  distance: number;
}

export interface PopinReport {
  /** Samples taken after the baseline. */
  samples: number;
  /** Arrivals that count. */
  total: number;
  /** Arrivals excused by `userData.popin`, by excuse. */
  excused: Record<string, number>;
  /** Counted arrivals by source, most first. */
  bySource: { source: string; count: number }[];
  /** Counted arrivals by what they are made of (`info`), most first, the top 12. */
  byInfo: { info: string; count: number }[];
  /** Counted arrivals by distance from the camera to the nearest point: up to 25 m, 50, 100, 150, 175, 200 (the last bucket is the radius). */
  byDistance: { upToM: number; count: number }[];
  /** The first arrivals, in order (at most `keep`). */
  first: PopinEvent[];
}

const isDrawable = (o: THREE.Object3D): boolean => {
  const r = o as THREE.Mesh;
  return (r.isMesh === true || (o as THREE.Points).isPoints === true || (o as THREE.Line).isLine === true || (o as THREE.Sprite).isSprite === true) && !!r.material;
};

export class PopinCounter {
  private readonly radius: number;
  private readonly keep: number;
  private seen = new Set<number>();
  private now = new Set<number>();
  private baselined = false;
  private samples = 0;
  private total = 0;
  private readonly excused: Record<string, number> = {};
  private readonly sources = new Map<string, number>();
  private readonly infos = new Map<string, number>();
  private readonly distances = new Map<number, number>();
  private readonly events: PopinEvent[] = [];
  private readonly edges = [25, 50, 100, 150, 175];
  private readonly frustum = new THREE.Frustum();
  private readonly viewProj = new THREE.Matrix4();
  private readonly sphere = new THREE.Sphere();
  private readonly camPos = new THREE.Vector3();

  constructor(options: { radius?: number; keep?: number } = {}) {
    this.radius = options.radius ?? POPIN_RADIUS_M;
    this.keep = options.keep ?? 40;
  }

  /** The first sample after `reset` is the baseline: everything present then is the world as it stands, not an arrival. Returns the arrivals that count in this sample. */
  sample(scene: THREE.Object3D, camera: THREE.Camera): number {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    this.viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.viewProj);
    this.camPos.setFromMatrixPosition(camera.matrixWorld);
    if (this.baselined) this.samples++;
    let counted = 0;
    this.now.clear();
    scene.traverseVisible((o) => {
      if (!isDrawable(o)) return;
      this.now.add(o.id);
      if (!this.baselined || this.seen.has(o.id)) return;
      const d = this.distanceIfInView(o);
      if (d === null) return;
      const excuse = this.excuseOf(o);
      if (excuse) {
        this.excused[excuse] = (this.excused[excuse] ?? 0) + 1;
        return;
      }
      counted++;
      this.total++;
      const source = this.sourceOf(o);
      const info = this.infoOf(o);
      this.sources.set(source, (this.sources.get(source) ?? 0) + 1);
      this.infos.set(info, (this.infos.get(info) ?? 0) + 1);
      const edge = this.edges.find((e) => d <= e) ?? this.radius;
      this.distances.set(edge, (this.distances.get(edge) ?? 0) + 1);
      if (this.events.length < this.keep) this.events.push({ sample: this.samples, id: o.id, source, type: o.type, info, distance: Math.round(d * 10) / 10 });
    });
    const t = this.seen;
    this.seen = this.now;
    this.now = t;
    this.baselined = true;
    return counted;
  }

  report(): PopinReport {
    return {
      samples: this.samples,
      total: this.total,
      excused: { ...this.excused },
      bySource: [...this.sources].map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count || (a.source < b.source ? -1 : 1)),
      byInfo: [...this.infos].map(([info, count]) => ({ info, count })).sort((a, b) => b.count - a.count || (a.info < b.info ? -1 : 1)).slice(0, 12),
      byDistance: [...this.edges, this.radius].map((upToM) => ({ upToM, count: this.distances.get(upToM) ?? 0 })),
      first: this.events.slice(),
    };
  }

  /** Forget everything: the next sample is a new baseline. */
  reset(): void {
    this.seen.clear();
    this.now.clear();
    this.baselined = false;
    this.samples = 0;
    this.total = 0;
    for (const k of Object.keys(this.excused)) delete this.excused[k];
    this.sources.clear();
    this.infos.clear();
    this.distances.clear();
    this.events.length = 0;
  }

  /** Metres from the camera to the nearest point of the object's bounding sphere when that sphere is in view and within the radius; null otherwise (or when it has no bounds). */
  private distanceIfInView(o: THREE.Object3D): number | null {
    const s = this.sphere;
    const m = o as THREE.Mesh & THREE.InstancedMesh;
    if ((o as THREE.Sprite).isSprite) {
      s.center.setFromMatrixPosition(o.matrixWorld);
      s.radius = 0.5 * Math.max(o.matrixWorld.getMaxScaleOnAxis(), 0);
    } else if (m.isInstancedMesh) {
      if (!m.boundingSphere) m.computeBoundingSphere();
      if (!m.boundingSphere || m.boundingSphere.radius < 0) return null;
      s.copy(m.boundingSphere).applyMatrix4(o.matrixWorld);
    } else {
      const g = m.geometry as THREE.BufferGeometry | undefined;
      if (!g) return null;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (!g.boundingSphere || g.boundingSphere.radius < 0 || Number.isNaN(g.boundingSphere.radius)) return null;
      s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    }
    if (!this.frustum.intersectsSphere(s)) return null;
    const d = Math.max(0, s.center.distanceTo(this.camPos) - s.radius);
    return d <= this.radius ? d : null;
  }

  private excuseOf(o: THREE.Object3D): PopinExcuse | null {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) {
      const e = p.userData?.popin as PopinExcuse | undefined;
      if (e) return e;
    }
    return (o as THREE.Sprite).isSprite ? 'fx' : null;
  }

  private infoOf(o: THREE.Object3D): string {
    const r = o as THREE.Mesh;
    const g = r.geometry as THREE.BufferGeometry | undefined;
    const m = Array.isArray(r.material) ? r.material[0] : r.material;
    const up = o.parent && o.parent.type !== 'Scene' ? `, in ${o.parent.name || o.parent.type}` : '';
    return `${g?.type ?? 'no geometry'} ${g?.attributes?.position?.count ?? 0} vertices, ${m?.type ?? 'no material'}${up}`;
  }

  /** The name of the nearest named object from `o` up, so a group's name stands for everything under it; the type when nothing on the way has one. */
  private sourceOf(o: THREE.Object3D): string {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.name) return p.name;
    return o.type;
  }
}
