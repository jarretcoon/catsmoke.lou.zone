// `?map=real`'s far pass (beyond 300 m, src/realMap/farView.ts) draws each district's small meshes as a few batches instead of one call each.
//
// Meshes that differ only in colour, roughness, metalness, glow or textures are copied into one geometry. Each copy carries its source's number;
// the colours and glow are read every frame from a small data texture, so the night glow, a colour a district changes or a mesh it hides show
// exactly as before. The textures become layers of one array texture, never with fewer texels than the screen has pixels for them from where the
// far pass begins. Of the shaders of their own only the one paint most places share is known here (`washOf`): its glow has the colour of the wall it
// falls on. The sources stay as they are for the near pass and the shadows. A source that moves, or whose textures or material change in
// any other way, drops out of its batch and is drawn by itself again.

import * as THREE from 'three';
import { paintedOnce, pictureOf } from '../world/textureKeep.ts';
import { washOf } from '../world/washedPaint.ts';
import { lods } from './weld.ts';

/** Meshes with more triangles than this are left alone: one draw call for that much is cheap, and a second copy of it is not. */
const MAX_TRIS = 5000;
/** Layer sizes. A texture that needs more than the last one (a big sign, a painted front) keeps its mesh out of the batches. */
const TIERS = [64, 128, 256];
/** Screen pixels a metre can cover at 300 m on a 1080p screen at 1.5 device pixels each, rounded up: a layer never has fewer texels. */
const TEXELS_PER_M = 5;
/** Array textures have at least this many layers on any WebGL 2 device. */
const MAX_LAYERS = 250;
const MAX_SOURCES = 2048;
/**
 * Data texture texels per source: [colour, roughness], [glow, metalness], [map layer, glow layer, clamp across, clamp down]. A roughness below zero hides the copy.
 * Glow layer `WASHED`: its glow takes the colour of what it falls on.
 */
const TEXELS = 3;
const ROW_FLOATS = TEXELS * 4;
const WASHED = -1;

/** Where a district's batches put what they make, so that unloading the district frees it. */
export interface FarResources {
  material<T extends THREE.Material>(m: T): T;
  texture<T extends THREE.Texture>(t: T): T;
}

/** A mesh that can be batched, and what its copy needs. */
interface Candidate {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  map: THREE.Texture | null;
  glow: THREE.Texture | null;
  washed: boolean;
  /** Layer size its textures need; 0 for a mesh without any. */
  tier: number;
}

interface Source {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  geometry: THREE.BufferGeometry;
  map: THREE.Texture | null;
  glow: THREE.Texture | null;
  /** The numbers a change shows in: material, positions and colours, then each texture's. */
  materialVersion: number;
  positionVersion: number;
  colorVersion: number;
  mapState: number[];
  glowState: number[];
  matrix: Float64Array;
  row: number;
  live: boolean;
}

interface Batch {
  mesh: THREE.Mesh;
  sources: Source[];
  data: Float32Array;
  texture: THREE.DataTexture;
}

const attributeVersion = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined): number => (a as THREE.BufferAttribute | undefined)?.version ?? 0;

const textureState = (t: THREE.Texture | null): number[] => (t ? [t.version, t.repeat.x, t.repeat.y, t.offset.x, t.offset.y, t.rotation] : []);

const sameTexture = (t: THREE.Texture, was: number[]): boolean =>
  t.version === was[0] && t.repeat.x === was[1] && t.repeat.y === was[2] && t.offset.x === was[3] && t.offset.y === was[4] && t.rotation === was[5];

/** A texture that can be drawn into an array layer: an ordinary picture, sampled the ordinary way. */
function plainTexture(t: THREE.Texture): boolean {
  const image = pictureOf(t);
  if (!image || !image.width || !image.height || image.data) return false;
  if ((t as { isCompressedTexture?: boolean }).isCompressedTexture || (t as { isVideoTexture?: boolean }).isVideoTexture || (t as { isCubeTexture?: boolean }).isCubeTexture) return false;
  const wraps = (w: THREE.Wrapping): boolean => w === THREE.RepeatWrapping || w === THREE.ClampToEdgeWrapping;
  return t.channel === 0 && t.colorSpace === THREE.SRGBColorSpace && wraps(t.wrapS) && wraps(t.wrapT);
}

const samePlacement = (a: THREE.Texture, b: THREE.Texture): boolean =>
  a.repeat.equals(b.repeat) && a.offset.equals(b.offset) && a.center.equals(b.center) && a.rotation === b.rotation && a.flipY === b.flipY && a.wrapS === b.wrapS && a.wrapT === b.wrapT;

const uvMatrix = (t: THREE.Texture): THREE.Matrix3 => new THREE.Matrix3().setUvTransform(t.offset.x, t.offset.y, t.repeat.x, t.repeat.y, t.rotation, t.center.x, t.center.y);

/** The layer size `t` needs on this mesh: enough texels for the metres one copy of the picture covers, and no more than the picture has. */
function tierFor(mesh: THREE.Mesh, t: THREE.Texture): number | null {
  const g = mesh.geometry;
  const position = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const index = g.index;
  const tris = (index?.count ?? position.count) / 3;
  const step = Math.max(1, Math.floor(tris / 64));
  const m = uvMatrix(t);
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const q = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()];
  const du = new THREE.Vector3();
  const dv = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  let across = 0;
  let down = 0;
  let weight = 0;
  for (let f = 0; f < tris; f += step) {
    for (let k = 0; k < 3; k++) {
      const i = index ? index.getX(f * 3 + k) : f * 3 + k;
      p[k].fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      q[k].fromBufferAttribute(uv, i).applyMatrix3(m);
    }
    e1.subVectors(p[1], p[0]);
    e2.subVectors(p[2], p[0]);
    const u1 = q[1].x - q[0].x;
    const v1 = q[1].y - q[0].y;
    const u2 = q[2].x - q[0].x;
    const v2 = q[2].y - q[0].y;
    const det = u1 * v2 - u2 * v1;
    const area = du.crossVectors(e1, e2).length();
    if (Math.abs(det) < 1e-10 || area < 1e-8) continue;
    du.copy(e1).multiplyScalar(v2).addScaledVector(e2, -v1).divideScalar(det);
    dv.copy(e2).multiplyScalar(u1).addScaledVector(e1, -u2).divideScalar(det);
    across += du.length() * area;
    down += dv.length() * area;
    weight += area;
  }
  const image = pictureOf(t) as { width: number; height: number };
  const need = weight ? Math.max(Math.min(image.width, (across / weight) * TEXELS_PER_M), Math.min(image.height, (down / weight) * TEXELS_PER_M)) : 0;
  return TIERS.find((s) => s >= need) ?? null;
}

/** What a mesh needs to go into a batch, and what it must share with the others there; null for a mesh that stays by itself. */
function candidate(o: THREE.Object3D): { key: string; c: Candidate } | null {
  const mesh = o as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
  if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || mesh.children.length || mesh.layers.mask !== 1) return null;
  const m = mesh.material as THREE.MeshStandardMaterial;
  if (Array.isArray(m) || m.type !== 'MeshStandardMaterial' || m.transparent || m.opacity !== 1 || m.alphaTest !== 0 || !m.visible || m.wireframe) return null;
  if (m.blending !== THREE.NormalBlending || !m.colorWrite || !m.depthWrite || !m.depthTest || m.clippingPlanes) return null;
  if (m.alphaMap || m.bumpMap || m.displacementMap || m.lightMap || m.envMap || m.normalMap || m.roughnessMap || m.metalnessMap || m.aoMap) return null;
  // a shader of its own may read anything: leave it, unless it is the one that is known
  let wash = 0;
  if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) {
    const known = washOf(m);
    if (known === null || m.emissiveMap) return null;
    wash = known;
  }
  const g = mesh.geometry;
  if (!g.attributes.position || !g.attributes.normal || g.drawRange.start !== 0 || g.drawRange.count !== Infinity || Object.keys(g.morphAttributes).length) return null;
  if (m.vertexColors && !g.attributes.color) return null;
  if ((g.index?.count ?? g.attributes.position.count) / 3 > MAX_TRIS) return null;
  if (mesh.matrixWorld.determinant() <= 0) return null; // a mirrored copy would turn inside out
  let tier = 0;
  const textures = [m.map, m.emissiveMap].filter((t): t is THREE.Texture => !!t);
  if (textures.length) {
    if (!g.attributes.uv || !textures.every(plainTexture) || (textures.length === 2 && !samePlacement(textures[0], textures[1]))) return null;
    for (const t of textures) {
      const s = tierFor(mesh, t);
      if (s === null) return null;
      tier = Math.max(tier, s);
    }
  }
  const key = [m.side, m.flatShading, m.envMapIntensity, m.fog, m.toneMapped, m.dithering, m.polygonOffset ? `${m.polygonOffsetFactor},${m.polygonOffsetUnits}` : '', mesh.renderOrder, mesh.receiveShadow].join('|');
  return { key, c: { mesh, material: m, map: m.map, glow: m.emissiveMap, washed: wash === 1, tier } };
}

/** The meshes of one batch to be, and the layer each texture gets. Layer 0 is plain white, for a mesh without that texture. */
interface Plan {
  size: number;
  members: Candidate[];
  layers: Map<THREE.Texture, number>;
}

function plan(mount: THREE.Object3D): Plan[] {
  const groups = new Map<string, Candidate[]>();
  mount.traverse((o) => {
    const found = candidate(o);
    if (!found) return;
    const list = groups.get(found.key);
    if (list) list.push(found.c);
    else groups.set(found.key, [found.c]);
  });
  const out: Plan[] = [];
  for (const list of groups.values()) {
    // meshes without textures ride along in the fullest textured batch
    const count = (size: number): number => list.filter((c) => c.tier === size).length;
    const home = TIERS.reduce((best, s) => (count(s) > count(best) ? s : best), TIERS[0]);
    const flatSize = count(home) ? home : 0;
    for (const size of [0, ...TIERS]) {
      let p: Plan = { size: size || 4, members: [], layers: new Map() };
      const done = (): void => {
        if (p.members.length > 1) out.push(p);
      };
      for (const c of list) {
        if ((c.tier || flatSize) !== size) continue;
        const fresh = new Set([c.map, c.glow].filter((t): t is THREE.Texture => !!t && !p.layers.has(t)));
        if (p.members.length >= MAX_SOURCES || p.layers.size + fresh.size + 1 > MAX_LAYERS) {
          done();
          p = { size: p.size, members: [], layers: new Map() };
        }
        for (const t of [c.map, c.glow]) if (t && !p.layers.has(t)) p.layers.set(t, p.layers.size + 1);
        p.members.push(c);
      }
      done();
    }
  }
  return out;
}

/** The batch's material: the shared look, with colours, glow and texture layers read per source. */
function batchMaterial(like: THREE.MeshStandardMaterial, rows: THREE.DataTexture, maps: THREE.DataArrayTexture, size: number, vertexColors: boolean): THREE.MeshStandardMaterial {
  const m = like.clone();
  m.map = null;
  m.emissiveMap = null;
  m.vertexColors = vertexColors;
  m.color.setRGB(1, 1, 1);
  m.roughness = 1;
  m.metalness = 1;
  m.emissive.setRGB(1, 1, 1);
  m.emissiveIntensity = 1;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.farRows = { value: rows };
    shader.uniforms.farMaps = { value: maps };
    shader.uniforms.farHalfTexel = { value: 0.5 / size };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float farRow;\nattribute vec2 farUv;\nuniform highp sampler2D farRows;\nvarying vec4 vFarColor;\nvarying vec4 vFarGlow;\nvarying vec4 vFarLayer;\nvarying vec2 vFarUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFarColor = texelFetch(farRows, ivec2(0, int(farRow)), 0);\nvFarGlow = texelFetch(farRows, ivec2(1, int(farRow)), 0);\nvFarLayer = texelFetch(farRows, ivec2(2, int(farRow)), 0);\nvFarUv = farUv;\nif (vFarColor.a < 0.0) transformed = vec3(0.0);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform highp sampler2DArray farMaps;\nuniform float farHalfTexel;\nvarying vec4 vFarColor;\nvarying vec4 vFarGlow;\nvarying vec4 vFarLayer;\nvarying vec2 vFarUv;')
      .replace('#include <map_fragment>', 'vec2 farAt = mix(vFarUv, clamp(vFarUv, farHalfTexel, 1.0 - farHalfTexel), step(0.5, vFarLayer.zw));\ndiffuseColor.rgb *= texture(farMaps, vec3(farAt, floor(vFarLayer.x + 0.5))).rgb;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vFarColor.rgb;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vFarColor.a;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vFarGlow.a;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vFarGlow.rgb * (vFarLayer.y < -0.5 ? diffuseColor.rgb : texture(farMaps, vec3(farAt, floor(vFarLayer.y + 0.5))).rgb);');
  };
  m.customProgramCacheKey = () => 'farBatch';
  return m;
}

/** The members' geometry as one, in the mount's frame, each vertex with its source's number. */
function merge(members: Candidate[], toMount: THREE.Matrix4, vertexColors: boolean): THREE.BufferGeometry {
  let vertices = 0;
  let indices = 0;
  for (const { mesh } of members) {
    vertices += mesh.geometry.attributes.position.count;
    indices += mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uvs = new Float32Array(vertices * 2);
  const color = vertexColors ? new Float32Array(vertices * 3) : null;
  const rows = new Uint16Array(vertices);
  const index = new Uint32Array(indices);
  const v = new THREE.Vector3();
  const uv = new THREE.Vector2();
  const relative = new THREE.Matrix4();
  const turn = new THREE.Matrix3();
  let base = 0;
  let at = 0;
  members.forEach((c, row) => {
    const g = c.mesh.geometry;
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = g.attributes.normal as THREE.BufferAttribute;
    const t = c.map ?? c.glow;
    const own = t ? uvMatrix(t) : null;
    const tint = c.material.vertexColors ? (g.attributes.color as THREE.BufferAttribute) : null;
    relative.multiplyMatrices(toMount, c.mesh.matrixWorld);
    turn.getNormalMatrix(relative);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(relative).toArray(position, (base + i) * 3);
      v.fromBufferAttribute(n, i).applyMatrix3(turn).normalize().toArray(normal, (base + i) * 3);
      if (own) uv.fromBufferAttribute(g.attributes.uv as THREE.BufferAttribute, i).applyMatrix3(own).toArray(uvs, (base + i) * 2);
      if (color) {
        color[(base + i) * 3] = tint ? tint.getX(i) : 1;
        color[(base + i) * 3 + 1] = tint ? tint.getY(i) : 1;
        color[(base + i) * 3 + 2] = tint ? tint.getZ(i) : 1;
      }
      rows[base + i] = row;
    }
    const count = g.index?.count ?? p.count;
    for (let i = 0; i < count; i++) index[at + i] = base + (g.index ? g.index.getX(i) : i);
    at += count;
    base += p.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.setAttribute('farUv', new THREE.BufferAttribute(uvs, 2));
  if (color) out.setAttribute('color', new THREE.BufferAttribute(color, 3));
  out.setAttribute('farRow', new THREE.BufferAttribute(rows, 1));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.computeBoundingSphere();
  return out;
}

/**
 * The small copies of pictures that more than one district uses (the street fronts, the walls every plain building shares), by size. The picture itself is let
 * go once the graphics card has it, and painting it again for each district's copy took a tenth of a second. Kept from the second time one is asked for.
 */
const copies = new WeakMap<object, Map<string, Uint8ClampedArray>>();
function copyOf(t: THREE.Texture, size: number, make: () => Uint8ClampedArray): Uint8ClampedArray {
  if (!paintedOnce(t)) return make();
  const kept = copies.get(t.source);
  const key = `${size} ${t.flipY}`;
  const had = kept?.get(key);
  if (had) return had;
  const made = make();
  if (kept) kept.set(key, made);
  else copies.set(t.source, new Map());
  return made;
}

export class FarBatch {
  private readonly batches: Batch[] = [];
  private readonly hidden: THREE.Object3D[] = [];
  private readonly row = new Float32Array(8);
  private turn = 0;
  readonly mount: THREE.Object3D;

  private constructor(mount: THREE.Object3D) {
    this.mount = mount;
  }

  /**
   * Makes the batches of everything under `mount` that can share one, a piece at a time (one texture drawn, or one geometry merged, per step),
   * and adds them to `mount`, out of sight. Returns null when nothing can.
   */
  static *build(mount: THREE.Object3D, res: FarResources): Generator<void, FarBatch | null, void> {
    mount.updateMatrixWorld(true);
    const plans = plan(mount);
    if (!plans.length) return null;
    yield;
    const out = new FarBatch(mount);
    const toMount = mount.matrixWorld.clone().invert();
    let canvas: HTMLCanvasElement | null = null;
    let draw: CanvasRenderingContext2D | null = null;
    for (const { size, members, layers } of plans) {
      const pixels = new Uint8Array(size * size * 4 * (layers.size + 1));
      pixels.fill(255, 0, size * size * 4);
      let anisotropy = 1;
      for (const [t, layer] of layers) {
        const copy = copyOf(t, size, () => {
          canvas ??= document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          draw ??= canvas.getContext('2d', { willReadFrequently: true })!;
          draw.imageSmoothingQuality = 'high';
          // row 0 of a data layer is v = 0: the bottom of a picture that three would have flipped
          if (t.flipY) draw.setTransform(1, 0, 0, -1, 0, size);
          draw.drawImage(t.image as CanvasImageSource, 0, 0, size, size);
          return draw.getImageData(0, 0, size, size).data;
        });
        pixels.set(copy, layer * size * size * 4);
        anisotropy = Math.max(anisotropy, t.anisotropy);
        yield;
      }
      const maps = res.texture(new THREE.DataArrayTexture(pixels, size, size, layers.size + 1));
      maps.colorSpace = THREE.SRGBColorSpace;
      maps.wrapS = maps.wrapT = THREE.RepeatWrapping;
      maps.magFilter = THREE.LinearFilter;
      maps.minFilter = THREE.LinearMipmapLinearFilter;
      maps.generateMipmaps = true;
      maps.anisotropy = anisotropy;
      maps.needsUpdate = true;

      const data = new Float32Array(members.length * ROW_FLOATS);
      const texture = res.texture(new THREE.DataTexture(data, TEXELS, members.length, THREE.RGBAFormat, THREE.FloatType));
      const vertexColors = members.some((c) => c.material.vertexColors);
      const first = members[0];
      const mesh = new THREE.Mesh(merge(members, toMount, vertexColors), res.material(batchMaterial(first.material, texture, maps, size, vertexColors)));
      mesh.name = 'farBatch';
      mesh.userData.farBatch = true;
      mesh.receiveShadow = first.mesh.receiveShadow;
      mesh.renderOrder = first.mesh.renderOrder;
      mesh.visible = false;
      mesh.matrixAutoUpdate = false;
      mesh.raycast = () => {};
      mount.add(mesh);
      mesh.updateMatrixWorld(true);
      const sources = members.map((c, row): Source => {
        const at = row * ROW_FLOATS + 8;
        const t = c.map ?? c.glow;
        data[at] = c.map ? layers.get(c.map)! : 0;
        data[at + 1] = c.washed ? WASHED : c.glow ? layers.get(c.glow)! : 0;
        data[at + 2] = t?.wrapS === THREE.ClampToEdgeWrapping ? 1 : 0;
        data[at + 3] = t?.wrapT === THREE.ClampToEdgeWrapping ? 1 : 0;
        return {
          mesh: c.mesh,
          material: c.material,
          geometry: c.mesh.geometry,
          map: c.map,
          glow: c.glow,
          materialVersion: c.material.version,
          positionVersion: attributeVersion(c.mesh.geometry.attributes.position),
          colorVersion: attributeVersion(c.mesh.geometry.attributes.color),
          mapState: textureState(c.map),
          glowState: textureState(c.glow),
          matrix: Float64Array.from(c.mesh.matrixWorld.elements),
          row,
          live: true,
        };
      });
      texture.needsUpdate = true;
      out.batches.push({ mesh, sources, data, texture });
      yield;
    }
    return out;
  }

  /** The far pass is about to be drawn: bring the rows up to date and put the batches in place of their sources. */
  begin(): void {
    // whether a source is still what was copied is looked at for one in eight each frame: a change far away may show a few frames late
    const turn = this.turn++ & 7;
    for (const b of this.batches) {
      let changed = false;
      let any = false;
      const d = b.data;
      for (const s of b.sources) {
        const at = s.row * ROW_FLOATS;
        if (s.live && (s.row & 7) === turn && !this.unchanged(s)) s.live = false;
        if (!s.live || !this.shown(s.mesh)) {
          if (d[at + 3] !== -1) {
            d[at + 3] = -1;
            changed = true;
          }
          continue;
        }
        const m = s.material;
        const k = m.emissiveIntensity;
        const row = this.row;
        row[0] = m.color.r;
        row[1] = m.color.g;
        row[2] = m.color.b;
        row[3] = m.roughness;
        row[4] = m.emissive.r * k;
        row[5] = m.emissive.g * k;
        row[6] = m.emissive.b * k;
        row[7] = m.metalness;
        for (let i = 0; i < 8; i++) {
          if (d[at + i] !== row[i]) {
            d[at + i] = row[i];
            changed = true;
          }
        }
        any = true;
        s.mesh.visible = false;
        this.hidden.push(s.mesh);
      }
      if (changed) b.texture.needsUpdate = true;
      b.mesh.visible = any;
    }
  }

  /** The far pass is drawn: the sources are back. */
  end(): void {
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
    for (const b of this.batches) b.mesh.visible = false;
  }

  /** Visible all the way up, and still under the district: what was taken out of it is no longer drawn for it. */
  private shown(o: THREE.Object3D): boolean {
    let p: THREE.Object3D | null = o;
    for (; p && p !== this.mount; p = p.parent) if (!p.visible) return false;
    return p === this.mount;
  }

  /** Still the mesh that was copied? */
  private unchanged(s: Source): boolean {
    const { mesh, material, geometry } = s;
    // (a district's smaller size is the same mesh without its small parts: the copy, made of the full one, still stands for it)
    if (!mesh.parent || mesh.material !== material || (mesh.geometry !== geometry && mesh.geometry !== lods.get(mesh)?.far) || material.map !== s.map || material.emissiveMap !== s.glow) return false;
    if (material.version !== s.materialVersion || attributeVersion(geometry.attributes.position) !== s.positionVersion || attributeVersion(geometry.attributes.color) !== s.colorVersion) return false;
    if ((s.map && !sameTexture(s.map, s.mapState)) || (s.glow && !sameTexture(s.glow, s.glowState))) return false;
    const e = mesh.matrixWorld.elements;
    for (let i = 0; i < 16; i++) if (e[i] !== s.matrix[i]) return false;
    return true;
  }
}

/** The batches of the districts that are mounted, for the far pass to switch on. */
export const farBatches = new Set<FarBatch>();
