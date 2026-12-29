// How Brooklyn Bowl's hall is put together (brooklynBowlInterior.ts, bowlLanes.ts, bowlStage.ts): three collectors of small pieces, one that takes the light
// of the room's lamps, one that takes it and shines (leather, bowling balls, varnish), one that glows by itself. The light is worked out once, for every
// corner of every piece, and kept in the colours: amber under the bar top, blue off the stage, white out of the pin decks, and no lamp for the GPU to add up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, additiveMat, glowMat } from './interiorKit';
import { mapGlow } from './themedKit';

export interface Lamp {
  x: number;
  y: number;
  z: number;
  color: number;
  power: number;
  /** Metres at which it has a quarter of its light left. */
  reach: number;
}
/** What stands on the floor: the floor is darker round it. */
export interface Foot {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
export interface Light {
  lamps: readonly Lamp[];
  /** What reaches everything: from above, and from below. */
  sky: number;
  ground: number;
  feet: readonly Foot[];
  /** Where shine is seen from: about where the camera is when he walks in. */
  eye: readonly [number, number, number];
}

const col = new THREE.Color();

const mirrors = new WeakMap<THREE.Texture, THREE.MeshBasicMaterial>();
/** What a varnished floor gives back of a lit picture: added over it, as strong as its vertex colours. */
function mirrored(t: THREE.Texture): THREE.MeshBasicMaterial {
  let m = mirrors.get(t);
  if (!m) mirrors.set(t, (m = new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  return m;
}

/** Puts the light on one merged list of pieces, in its vertex colours. `gloss`: how strongly the lamps shine in it. */
function shine(g: THREE.BufferGeometry, light: Light, gloss: number): void {
  const lamps = light.lamps.map((l) => {
    col.setHex(l.color);
    return { ...l, r: col.r * l.power, g: col.g * l.power, b: col.b * l.power, r2: l.reach * l.reach };
  });
  const sky = new THREE.Color(light.sky);
  const ground = new THREE.Color(light.ground);
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  const c = g.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [nx, ny, nz] = [n.getX(i), n.getY(i), n.getZ(i)];
    const up = ny * 0.5 + 0.5;
    let [r, gr, b] = [ground.r + (sky.r - ground.r) * up, ground.g + (sky.g - ground.g) * up, ground.b + (sky.b - ground.b) * up];
    let [sr, sg, sb] = [0, 0, 0];
    let [vx, vy, vz] = [light.eye[0] - x, light.eye[1] - y, light.eye[2] - z];
    const vl = Math.hypot(vx, vy, vz) || 1;
    vx /= vl;
    vy /= vl;
    vz /= vl;
    for (const l of lamps) {
      const [dx, dy, dz] = [l.x - x, l.y - y, l.z - z];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.r2 * 25) continue;
      const d = Math.sqrt(d2) || 1;
      const face = (nx * dx + ny * dy + nz * dz) / d;
      const near = 1 / (1 + d2 / l.r2) ** 2;
      const w = Math.max(0, (face + 0.18) / 1.18) * near;
      r += l.r * w;
      gr += l.g * w;
      b += l.b * w;
      if (gloss && face > 0) {
        const [hx, hy, hz] = [dx / d + vx, dy / d + vy, dz / d + vz];
        const s = Math.max(0, (nx * hx + ny * hy + nz * hz) / (Math.hypot(hx, hy, hz) || 1)) ** 26 * near * gloss;
        sr += l.r * s;
        sg += l.g * s;
        sb += l.b * s;
      }
    }
    let shade = 1;
    if (y < 0.12 && ny > 0.5) {
      for (const f of light.feet) {
        const d = Math.hypot(Math.max(f.x0 - x, 0, x - f.x1), Math.max(f.z0 - z, 0, z - f.z1));
        shade = Math.min(shade, 0.35 + 0.65 * Math.min(1, d / 0.5));
      }
    } else if (Math.abs(ny) < 0.5) shade = 0.72 + 0.28 * Math.min(1, Math.max(0, y) / 0.7);
    c.setXYZ(i, Math.min(1.4, c.getX(i) * r * shade + sr), Math.min(1.4, c.getY(i) * gr * shade + sg), Math.min(1.4, c.getZ(i) * b * shade + sb));
  }
}

export class BowlKit {
  /** Takes the light. */
  readonly lit = new Kit();
  /** Takes the light, and shines. */
  readonly gloss = new Kit();
  /** Its own light: bulbs, neon, screens. */
  readonly glow = new Kit();
  readonly glowing = glowMat();
  readonly feet: Foot[] = [];

  /** Runs `fn` with all three in one local frame (interiorKit.ts Kit.at). */
  at(x: number, y: number, z: number, ry: number, fn: () => void): void {
    this.lit.at(x, y, z, ry, () => this.gloss.at(x, y, z, ry, () => this.glow.at(x, y, z, ry, fn)));
  }
  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, rx = 0, rz = 0): void {
    this.lit.box(glowMat(), color, x, y, z, w, h, d, ry, rx, rz);
  }
  cyl(color: number, x: number, y: number, z: number, top: number, bottom: number, h: number, seg = 10, ry = 0, rx = 0, rz = 0): void {
    this.lit.cyl(glowMat(), color, x, y, z, top, bottom, h, seg, ry, rx, rz);
  }
  add(g: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0): void {
    this.lit.add(g, glowMat(), color, x, y, z, ry, rx, rz);
  }
  shiny(g: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0): void {
    this.gloss.add(g, glowMat(), color, x, y, z, ry, rx, rz);
  }
  bulb(color: number, x: number, y: number, z: number, r: number): void {
    this.glow.add(new THREE.OctahedronGeometry(r, 1), glowMat(), color, x, y, z);
  }
  lamp(color: number, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0): void {
    this.glow.box(glowMat(), color, x, y, z, w, h, d, ry);
  }
  /** A round, soft glow in the air round a lamp, seen the same from all sides. */
  halo(color: number, x: number, y: number, z: number, r: number): void {
    for (const [ry, rx] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]] as const) this.disc(color, x, y, z, r, ry, rx);
  }
  /** One soft disc of added light, bright in the middle; it faces local +z before it is turned. */
  disc(color: number, x: number, y: number, z: number, r: number, ry = 0, rx = 0): void {
    const g = new THREE.CircleGeometry(r, 14);
    col.setHex(color);
    const c = new Float32Array(g.attributes.position.count * 3);
    [c[0], c[1], c[2]] = [col.r, col.g, col.b]; // (the rim stays black: nothing is added there)
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (rx) g.rotateX(rx);
    this.glow.painted(g, additiveMat(), x, y, z, ry);
  }
  /** A picture that is lit by the room (a poster, a painted sign). */
  picture(t: THREE.Texture, g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, color = 0xffffff, rx = 0): void {
    this.lit.add(g, mapGlow(t), color, x, y, z, ry, rx);
  }
  /** The same, varnished: the lamps shine in it (a lane, a bar top, a dance floor). */
  varnished(t: THREE.Texture, g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, color = 0xffffff, rx = 0): void {
    this.gloss.add(g, mapGlow(t), color, x, y, z, ry, rx);
  }
  /** A picture that lights itself (a screen, neon). */
  screen(t: THREE.Texture, g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, color = 0xffffff): void {
    this.glow.add(g, mapGlow(t), color, x, y, z, ry);
  }
  /** A lit picture seen in a varnished floor: a flat sheet, its near side (v = 0) the brightest, gone at the far side. `strength`: 0 to 1. */
  reflection(t: THREE.Texture, g: THREE.BufferGeometry, x: number, y: number, z: number, ry: number, strength: number): void {
    const p = g.attributes.position as THREE.BufferAttribute;
    let [lo, hi] = [Infinity, -Infinity];
    for (let i = 0; i < p.count; i++) [lo, hi] = [Math.min(lo, p.getY(i)), Math.max(hi, p.getY(i))];
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(strength * (1 - (p.getY(i) - lo) / (hi - lo)) ** 1.6, i * 3, i * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.rotateX(-Math.PI / 2);
    this.glow.painted(g, mirrored(t), x, y, z, ry);
  }

  /** Lights everything and hands it over: one mesh for each material. */
  flush(into: THREE.Group, light: Omit<Light, 'feet'>): void {
    const lists = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const [kit, gloss] of [[this.lit, 0], [this.gloss, 1], [this.glow, -1]] as const) {
      for (const m of kit.flush(new THREE.Group())) {
        if (gloss >= 0) shine(m.geometry, { ...light, feet: this.feet }, gloss * 0.9);
        const l = lists.get(m.material as THREE.Material);
        if (l) l.push(m.geometry);
        else lists.set(m.material as THREE.Material, [m.geometry]);
      }
    }
    for (const [m, geos] of lists) {
      const g = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (geos.length > 1) for (const old of geos) old.dispose();
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, m);
      mesh.matrixAutoUpdate = false;
      into.add(mesh);
    }
  }
}

/**
 * A flat sheet with enough corners to carry the light: one every `step` metres. It faces +z; its picture repeats every `tile` metres, along and across
 * (none = once over the sheet).
 */
export function sheet(w: number, h: number, tile?: readonly [number, number], step = 0.3, u0 = 0, v0 = 0): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / step)), Math.max(1, Math.round(h / step)));
  if (tile) {
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (uv.getX(i) * w) / tile[0], v0 + (uv.getY(i) * h) / tile[1]);
  }
  return g;
}

/** A box whose sides carry a tiling picture at its true size. */
export function tiledBox(w: number, h: number, d: number, tile: readonly [number, number]): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const [su, sv] = Math.abs(n.getX(i)) > 0.5 ? [d, h] : Math.abs(n.getY(i)) > 0.5 ? [w, d] : [w, h];
    uv.setXY(i, (uv.getX(i) * su) / tile[0], (uv.getY(i) * sv) / tile[1]);
  }
  return g;
}
