// A hash of everything a district build made, for the purity check (streaming PR 2; plan section 0.2 rule 2, REBUILD-PLAN item 6).
//
// A district is a pure function of (id, data version, seed). The check builds a district twice (with Math.random and the clock replaced
// by things that differ every call, and the other districts built in between in a different order) and compares these hashes: if a
// build function used either, or kept state in a module-level variable, the two hashes differ. The hash covers the shape of every mesh
// (positions, normals, uvs, index, groups), every object's transform and name, the material settings, the pixels painted on the
// district's canvases, the lights, and the world-space records (colliders, zones, map features, water, light anchors). It does not
// cover uuids (three.js draws them from Math.random) or anything about the GPU.
//
// Two 32-bit FNV-1a lanes with different offsets: 64 bits, written as 16 hex digits.

import * as THREE from 'three';
import type { DistrictBuilder } from './districtBuilder.ts';

class Hasher {
  private a = 0x811c9dc5;
  private b = 0x9e3779b9;
  private readonly view = new DataView(new ArrayBuffer(8));

  byte(v: number): void {
    this.a = Math.imul(this.a ^ v, 0x01000193) >>> 0;
    this.b = Math.imul(this.b ^ v, 0x85ebca6b) >>> 0;
    this.b ^= this.b >>> 13;
  }

  num(n: number): void {
    this.view.setFloat64(0, n);
    for (let i = 0; i < 8; i++) this.byte(this.view.getUint8(i));
  }

  str(s: string): void {
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      this.byte(c & 255);
      this.byte(c >> 8);
    }
    this.byte(0xff);
  }

  bytes(u: Uint8Array): void {
    for (let i = 0; i < u.length; i++) this.byte(u[i]);
  }

  hex(): string {
    return (this.a >>> 0).toString(16).padStart(8, '0') + (this.b >>> 0).toString(16).padStart(8, '0');
  }
}

const bytesOf = (a: ArrayLike<number> & { buffer?: ArrayBufferLike; byteOffset?: number; byteLength?: number }): Uint8Array =>
  new Uint8Array(a.buffer as ArrayBuffer, a.byteOffset ?? 0, a.byteLength ?? 0);

function hashGeometry(h: Hasher, g: THREE.BufferGeometry): void {
  for (const name of Object.keys(g.attributes).sort()) {
    const attr = g.attributes[name] as THREE.BufferAttribute;
    h.str(name);
    h.num(attr.itemSize);
    h.bytes(bytesOf(attr.array as unknown as Float32Array));
  }
  if (g.index) h.bytes(bytesOf(g.index.array as unknown as Uint16Array));
  for (const grp of g.groups) {
    h.num(grp.start);
    h.num(grp.count);
    h.num(grp.materialIndex ?? 0);
  }
}

function hashMaterial(h: Hasher, m: THREE.Material): void {
  const x = m as THREE.MeshStandardMaterial;
  h.str(m.type);
  h.str(m.name);
  h.num(m.opacity);
  h.num(m.side);
  h.num(m.transparent ? 1 : 0);
  if (x.color) h.num(x.color.getHex());
  if (x.emissive) h.num(x.emissive.getHex());
  if (x.roughness !== undefined) h.num(x.roughness);
  if (x.metalness !== undefined) h.num(x.metalness);
  if (x.map) {
    h.num(1);
    const img = x.map.image as { width?: number; height?: number } | null;
    h.num(img?.width ?? 0);
    h.num(img?.height ?? 0);
  }
}

function hashRecord(h: Hasher, r: unknown): void {
  if (r === null || r === undefined) return h.str('~');
  if (typeof r === 'number') return h.num(r);
  if (typeof r === 'string') return h.str(r);
  if (typeof r === 'boolean') return h.num(r ? 1 : 0);
  if (typeof r === 'function') return h.str('fn');
  if (Array.isArray(r)) {
    h.num(r.length);
    for (const v of r) hashRecord(h, v);
    return;
  }
  if (r instanceof THREE.Vector3) {
    h.num(r.x);
    h.num(r.y);
    h.num(r.z);
    return;
  }
  if (typeof r === 'object') {
    const o = r as Record<string, unknown>;
    for (const k of Object.keys(o).sort()) {
      if ((o[k] as { isObject3D?: boolean })?.isObject3D) continue; // meshes and lights are hashed through the group, not twice
      h.str(k);
      hashRecord(h, o[k]);
    }
  }
}

/** The hash of a finished (not necessarily mounted) district build. */
export function hashDistrict(b: DistrictBuilder): string {
  const h = new Hasher();
  b.mount.updateMatrixWorld(true);
  b.mount.traverse((o) => {
    h.str(o.type);
    h.str(o.name);
    h.num(o.visible ? 1 : 0);
    for (const e of o.matrix.elements) h.num(e);
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) hashGeometry(h, mesh.geometry);
    if (mesh.material) for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) hashMaterial(h, m);
    h.num(mesh.castShadow ? 1 : 0);
    h.num(mesh.receiveShadow ? 1 : 0);
  });
  for (const o of b.worldObjects) {
    h.str(o.type);
    for (const e of o.matrixWorld.elements) h.num(e);
    const l = o as THREE.Light;
    if (l.isLight) {
      h.num(l.color.getHex());
      h.num(l.intensity);
      h.num((l as THREE.PointLight).distance ?? 0);
    }
  }
  for (const c of b.res.canvases()) {
    h.num(c.width);
    h.num(c.height);
    const ctx = c.getContext('2d');
    if (ctx && c.width > 0 && c.height > 0) h.bytes(new Uint8Array(ctx.getImageData(0, 0, c.width, c.height).data.buffer));
  }
  for (const k of ['colliders', 'vipColliders', 'zones', 'mapFeatures', 'staticMarkers', 'waterZones', 'gamblingSpots', 'shopSpots', 'restaurants'] as const) {
    h.str(k);
    hashRecord(h, b[k]);
  }
  h.str('lights');
  for (const a of b.lights) {
    h.num(a.day);
    h.num(a.night);
    h.num(a.light.color.getHex());
    h.num(a.light.position.x);
    h.num(a.light.position.y);
    h.num(a.light.position.z);
  }
  h.str('counts');
  h.num(b.nightMaterials.length);
  h.num(b.updaters.length);
  h.num(b.rideables.length);
  const s = b.res.stats();
  h.num(s.geometries);
  h.num(s.materials);
  h.num(s.textures);
  return h.hex();
}
