// How the inside of a building opens in a building that is a district of its own.
//
// The outsides (the hero districts) are drawn from miles away and are solid all through. The insides (src/gameplay/insides.ts lists them) are districts too,
// loaded only near their door. When an outside has been built, everything of it that stands in an inside's rooms is cut loose (carve.ts), and that part is
// kept as a plug: drawn and solid while the inside is not there, so nothing changes from the street, and out of the way from the moment it is. The pavement
// under a room goes with it. So a hero file needs no hole of its own, and a wall is never open onto nothing.

import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictOpenings } from '../streaming/districtHost.ts';
import type { PlatformBox } from '../world/builder';
import { cutWalls, cutSteps, splitSolid } from './carve.ts';
import type { CutGeometry } from './carve.ts';
import type { Space } from './carve.ts';

export interface Inside {
  /** The id of the district the rooms are in. */
  readonly id: string;
  /** The space of each room, from under its floor to over its roof, and of its doorways (world metres). */
  readonly rooms: readonly Space[];
  /** Its rooms are in the open air: standing in one is not being indoors. */
  readonly outdoors?: boolean;
  /** How much house light its rooms want over what stands in them, 0 to 1 (vegasWorld.ts): a casino floor is lit by hundreds of small lamps nobody could draw one by one. */
  readonly house?: number;
}

interface Plug {
  meshes: THREE.Mesh[];
  boxes: Array<{ c: PlatformBox; minY: number; topY: number }>;
  copies: Array<{ mesh: THREE.InstancedMesh; i: number; at: THREE.Matrix4 }>;
}

/** How far from a room a terrace of its own begins, at most. */
const TERRACE_M = 8;

/** Where a plug's solid waits while the room is open: under everything. */
const AWAY_Y = -10000;
/** One planted or placed copy bigger than this (metres) is not taken out for standing in a room. */
const COPY_R = 9;
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);

const touches = (b: THREE.Box3, s: Space): boolean => b.min.x < s.x1 && b.max.x > s.x0 && b.min.y < s.y1 && b.max.y > s.y0 && b.min.z < s.z1 && b.max.z > s.z0;

export function createOpenings(insides: readonly Inside[]): DistrictOpenings & { isOpen(id: string): boolean } {
  const ids = new Set(insides.map((i) => i.id));
  const roomy = insides.filter((i) => !i.outdoors);
  const open = new Set<string>();
  /** Inside -> the plugs each outside in the world has for it. */
  const plugs = new Map<string, Map<DistrictBuilder, Plug>>(insides.map((i) => [i.id, new Map()]));

  const apply = (id: string, p: Plug): void => {
    const away = open.has(id);
    for (const m of p.meshes) m.visible = !away;
    for (const { c, minY, topY } of p.boxes) {
      c.minY = away ? AWAY_Y : minY;
      c.topY = away ? AWAY_Y : topY;
    }
    for (const { mesh, i, at } of p.copies) {
      mesh.setMatrixAt(i, away ? NOWHERE : at);
      mesh.instanceMatrix.needsUpdate = true;
    }
  };

  const cutMesh = function* (b: DistrictBuilder, m: THREE.Mesh, rooms: readonly Space[], p: Plug): Generator<string, void, void> {
    if ((m.material as THREE.Material).userData?.over) return; // it is built round these rooms and over their ceilings (heroCrystals.district.ts)
    const g = m.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const box = new THREE.Box3().copy(g.boundingBox!).applyMatrix4(m.matrixWorld);
    const near = rooms.filter((s) => !s.solids && touches(box, s));
    if (!near.length) return;
    let parts: CutGeometry | null;
    try {
      if (Array.isArray(m.material)) throw new Error('carve: a mesh with several materials');
      parts = yield* cutSteps(g, m.matrixWorld, near);
    } catch (e) {
      console.warn(`Openings: ${m.name || 'a mesh'} of ${b.def.id} stays whole in a room:`, e);
      return;
    }
    if (!parts) return;
    m.geometry = b.res.geometry(parts.keep);
    const plug = new THREE.Mesh(b.res.geometry(parts.cut), m.material);
    plug.name = 'plug';
    plug.matrixAutoUpdate = false;
    plug.matrix.copy(m.matrixAutoUpdate ? m.matrix.compose(m.position, m.quaternion, m.scale) : m.matrix);
    plug.castShadow = m.castShadow;
    plug.receiveShadow = m.receiveShadow;
    plug.renderOrder = m.renderOrder;
    plug.userData = { ...m.userData };
    m.parent!.add(plug);
    p.meshes.push(plug);
  };

  const cutCopies = (m: THREE.InstancedMesh, rooms: readonly Space[], p: Plug): void => {
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const c = m.geometry.boundingSphere!.center;
    const at = new THREE.Matrix4();
    const v = new THREE.Vector3();
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, at);
      if (m.geometry.boundingSphere!.radius * at.getMaxScaleOnAxis() > COPY_R) continue;
      v.copy(c).applyMatrix4(at).applyMatrix4(m.matrixWorld);
      if (rooms.some((s) => !s.solids && v.x > s.x0 && v.x < s.x1 && v.z > s.z0 && v.z < s.z1 && v.y > s.y0 && v.y < s.y1)) p.copies.push({ mesh: m, i, at: at.clone() });
    }
  };

  /** The insides with a room in that district. */
  const within = (b: DistrictBuilder): Inside[] => {
    const d = b.def.bounds;
    return ids.has(b.def.id) ? [] : insides.filter((i) => i.rooms.some((s) => s.x0 < d.maxX && s.x1 > d.minX && s.z0 < d.maxZ && s.z1 > d.minZ));
  };

  return {
    isOpen: (id) => open.has(id),
    room(x, y, z) {
      // a little over his feet, so the slab a room begins at does not matter
      const at = y + 0.5;
      for (const i of roomy) if (open.has(i.id)) for (const s of i.rooms) if (!s.solids && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && at > s.y0 && at < s.y1) return i;
      return null;
    },
    terraces(id) {
      const mine = insides.find((i) => i.id === id)?.rooms ?? [];
      const by = (a: Space, s: Space): boolean => a.x0 < s.x1 + TERRACE_M && a.x1 > s.x0 - TERRACE_M && a.z0 < s.z1 + TERRACE_M && a.z1 > s.z0 - TERRACE_M;
      return insides.filter((i) => i.outdoors && i.id !== id && i.rooms.some((a) => mine.some((s) => by(a, s)))).flatMap((i) => i.rooms);
    },
    *cut(b) {
      const here = within(b);
      if (!here.length) return;
      b.mount.updateMatrixWorld(true);
      const meshes: THREE.Mesh[] = [];
      b.mount.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !(m.geometry as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) meshes.push(m);
      });
      for (const inside of here) {
        const p: Plug = { meshes: [], boxes: [], copies: [] };
        for (const m of meshes) {
          if ((m as THREE.InstancedMesh).isInstancedMesh) cutCopies(m as THREE.InstancedMesh, inside.rooms, p);
          else {
            const before = p.meshes.length;
            yield* cutMesh(b, m, inside.rooms, p);
            if (p.meshes.length > before) yield `opened ${inside.id}`;
          }
        }
        // (for good, unlike the boxes: while the room is away the boxes inside it stand there)
        for (const r of b.raised) r.walls = cutWalls(r.walls, inside.rooms);
        const list = b.colliders;
        const kept: PlatformBox[] = [];
        let hit = false;
        for (const c of list) {
          const parts = b.vipColliders.includes(c) ? null : splitSolid(c, inside.rooms);
          if (!parts) {
            kept.push(c);
            continue;
          }
          hit = true;
          kept.push(...parts.out, ...parts.inside);
          for (const x of parts.inside) p.boxes.push({ c: x, minY: x.minY, topY: x.topY });
        }
        if (hit) {
          list.length = 0;
          for (const c of kept) list.push(c);
        }
        if (!p.meshes.length && !p.boxes.length && !p.copies.length) continue;
        const mine = plugs.get(inside.id)!;
        mine.set(b, p);
        b.res.onDispose(() => mine.delete(b));
        apply(inside.id, p);
        yield `opened ${inside.id}`;
      }
    },
    clear: (b, walls) => cutWalls(walls, within(b).flatMap((i) => i.rooms)),
    mounted(id, b) {
      if (ids.has(id)) {
        open.add(id);
        for (const p of plugs.get(id)!.values()) apply(id, p);
      } else for (const [inside, mine] of plugs) if (mine.has(b)) apply(inside, mine.get(b)!);
    },
    unmounted(id) {
      if (!ids.has(id)) return;
      open.delete(id);
      for (const p of plugs.get(id)!.values()) apply(id, p);
    },
  };
}
