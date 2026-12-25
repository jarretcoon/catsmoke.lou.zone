// Hundreds of trees that cost what a few cost: every tree of a wood is drawn by its simple shape in one go, and those within a stone's throw of the viewer
// change to the full one. Which are near is looked at again only when the viewer has moved some way.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder.ts';

/** One mesh of a tree's full shape; `matrix` puts it in the tree's own metres. */
export interface NearPart {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  matrix?: THREE.Matrix4;
  cast: boolean;
  /** Multiplies its colour, on every tree. */
  tint?: readonly [number, number, number];
}
export interface GroveKind {
  near: readonly NearPart[];
  /** The shape from afar, or nothing: it is too small to be missed. */
  far: { geo: THREE.BufferGeometry; mat: THREE.Material } | null;
}
export interface GroveTree {
  kind: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Size of the full shape, and of the simple one. */
  near: readonly [number, number, number];
  far: readonly [number, number, number];
  tint?: number;
}

/** How far the viewer moves before the near ones are chosen again. */
const STEP_M = 9;

/** `reach`: metres within which a tree is drawn in full. `most`: how many of one kind can be at once (the rest keep their simple shape). */
export function grove(b: DistrictBuilder, kinds: readonly GroveKind[], trees: readonly GroveTree[], reach: number, most = 90): void {
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  const place = (t: GroveTree, s: readonly [number, number, number]): THREE.Matrix4 => m.compose(at.set(t.x, t.y, t.z), turn.setFromAxisAngle(up, t.yaw), size.set(...s));
  const sets = kinds.map((k, i) => {
    const mine = trees.filter((t) => t.kind === i);
    const cap = Math.min(most, mine.length);
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, cast: boolean, tinted: boolean): THREE.InstancedMesh => {
      const me = new THREE.InstancedMesh(b.res.geometry(geo), mat, count);
      if (!b.res.owns(mat)) b.res.shared(mat);
      if (tinted) me.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
      me.name = 'grove';
      me.castShadow = cast;
      me.receiveShadow = true;
      me.count = 0;
      b.root.add(me);
      return me;
    };
    const tinted = mine.some((t) => t.tint !== undefined);
    return {
      mine,
      cap,
      near: cap ? k.near.map((p) => ({ part: p, mesh: add(p.geo, p.mat, cap, p.cast, tinted || !!p.tint) })) : [],
      far: cap && k.far ? add(k.far.geo, k.far.mat, mine.length, false, tinted) : null,
      last: '',
    };
  });
  const eye = new THREE.Vector3(Infinity, 0, 0);
  const o = b.toWorld(0, 0, 0, new THREE.Vector3());
  const choose = (): void => {
    eye.copy(viewer.cam);
    const [ex, ez] = [eye.x - o.x, eye.z - o.z];
    for (const s of sets) {
      if (!s.cap) continue;
      const near: number[] = [];
      const far = (i: number): number => Math.hypot(s.mine[i].x - ex, s.mine[i].z - ez);
      for (let i = 0; i < s.mine.length; i++) if (far(i) < reach) near.push(i);
      if (near.length > s.cap) {
        near.sort((p, q) => far(p) - far(q));
        near.length = s.cap;
      }
      const key = near.join();
      if (key === s.last && s.far?.count) continue;
      s.last = key;
      for (const { part, mesh } of s.near) {
        near.forEach((i, n) => {
          const t = s.mine[i];
          place(t, t.near);
          mesh.setMatrixAt(n, part.matrix ? m.multiply(part.matrix) : m);
          if (part.tint) mesh.setColorAt(n, c.setRGB(...part.tint));
          else if (mesh.instanceColor && t.tint !== undefined) mesh.setColorAt(n, c.setHex(t.tint));
        });
        done(mesh, near.length);
      }
      if (!s.far) continue;
      const full = new Set(near);
      let n = 0;
      s.mine.forEach((t, i) => {
        if (full.has(i)) return;
        s.far!.setMatrixAt(n, place(t, t.far));
        if (s.far!.instanceColor && t.tint !== undefined) s.far!.setColorAt(n, c.setHex(t.tint));
        n++;
      });
      done(s.far, n);
    }
  };
  const done = (mesh: THREE.InstancedMesh, count: number): void => {
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (count) mesh.computeBoundingSphere();
  };
  choose();
  b.every(() => {
    if (Math.hypot(viewer.cam.x - eye.x, viewer.cam.z - eye.z) > STEP_M) choose();
  });
}

// ---------------------------------------------------------------- shapes from afar, one unit high

interface Soup {
  pos: number[];
  col: number[];
}
const face = (s: Soup, color: THREE.Color, shade: readonly number[], ...p: (readonly [number, number, number])[]): void => {
  for (let i = 1; i + 1 < p.length; i++) for (const k of [0, i, i + 1]) {
    s.pos.push(...p[k]);
    s.col.push(color.r * shade[k], color.g * shade[k], color.b * shade[k]);
  }
};
const made = (s: Soup): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((s.pos.length / 3) * 2), 2));
  // lit from above and all round, like a crown is: flat faces would flash as one walks
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.pos.map((v, i) => (i % 3 === 1 ? 0.75 : v * 1.2)), 3));
  g.normalizeNormals();
  return g;
};

/** A palm from afar: a trunk of four sides, and fronds of two bent pieces. `r`: the crown's radius in heights; `droop`: how far the tips hang. */
export function farPalm(trunk: number, thick: number, r: number, droop: number, fronds: number, green: number): THREE.BufferGeometry {
  const s: Soup = { pos: [], col: [] };
  const [wood, leaf] = [new THREE.Color(trunk), new THREE.Color(green)];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [(i * Math.PI) / 2, ((i + 1) * Math.PI) / 2];
    const p = (q: number, w: number, y: number): [number, number, number] => [Math.cos(q) * w, y, Math.sin(q) * w];
    face(s, wood, [0.7, 0.7, 1, 1], p(a, thick, 0), p(b, thick, 0), p(b, thick * 0.75, 0.98), p(a, thick * 0.75, 0.98));
  }
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.39996;
    const rise = 0.55 - (i / fronds) * 1.25; // the inner ones stand, the outer ones hang
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const w = r * 0.16;
    const p = (out: number, y: number, side: number): [number, number, number] => [ca * out - sa * side, y, sa * out + ca * side];
    const [midY, tipY] = [0.98 + r * 0.42 * rise + r * 0.1, 0.98 + r * 0.42 * rise - r * droop];
    face(s, leaf, [0.55, 0.95, 0.95], p(0, 0.98, 0), p(r * 0.58, midY, -w), p(r * 0.58, midY, w));
    face(s, leaf, [0.95, 0.95, 0.8], p(r * 0.58, midY, -w), p(r * 0.58, midY, w), p(r, tipY, 0));
  }
  return made(s);
}

/** A tuft of tall grass with its plumes, a metre high. */
export function pampas(seed: number, blade: number, plume: number): THREE.BufferGeometry {
  const s: Soup = { pos: [], col: [] };
  const [green, pale] = [new THREE.Color(blade), new THREE.Color(plume)];
  let q = seed * 9301 + 49297;
  const r = (): number => (q = (q * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.28;
    const out = 0.25 + r() * 0.75;
    const top = 0.95 - out * 0.35 - r() * 0.15;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const p = (o: number, y: number, side: number): [number, number, number] => [ca * o - sa * side, y, sa * o + ca * side];
    const v = 0.75 + r() * 0.5;
    face(s, green, [0.45 * v, 0.45 * v, v, v], p(0.05, 0, -0.02), p(0.05, 0, 0.02), p(out * 0.5, top, 0.014), p(out * 0.5, top, -0.014));
    face(s, green, [v, v, v * 0.9], p(out * 0.5, top, -0.014), p(out * 0.5, top, 0.014), p(out, top * (0.35 + r() * 0.3), 0));
  }
  for (let i = 0; i < 7; i++) {
    const a = r() * 6.28;
    const [x, z] = [Math.cos(a) * (0.1 + r() * 0.25), Math.sin(a) * (0.1 + r() * 0.25)];
    const h = 1.15 + r() * 0.35;
    for (const t of [0, 1.57]) {
      const [cx, cz] = [Math.cos(t + a) * 0.05, Math.sin(t + a) * 0.05];
      face(s, pale, [0.8, 0.9, 1, 0.9], [x * 0.9, h - 0.42, z * 0.9], [x + cx, h - 0.2, z + cz], [x * 1.15, h, z * 1.15], [x - cx, h - 0.2, z - cz]);
      face(s, green, [0.7, 0.8, 0.8], [x * 0.3, 0, z * 0.3], [x * 0.9 + cx * 0.12, h - 0.4, z * 0.9 + cz * 0.12], [x * 0.9 - cx * 0.12, h - 0.4, z * 0.9 - cz * 0.12]);
    }
  }
  return made(s);
}
