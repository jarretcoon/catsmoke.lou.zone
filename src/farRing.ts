// The far ring, the three.js half (streaming PR 10; plan section 4 "Depth precision": the far pass). The pure half (which cells, which buildings) is
// src/streaming/farRing.ts. Only loaded with `?farring=ghost`, so a normal visit does not download this file and draws exactly what it drew before
// (it lives outside src/world/ on purpose: vite.config.ts puts everything in src/world/ in the always-loaded `districts` chunk).
//
// THE FAR PASS. The street pass has a near plane of 0.25 m and a far plane of 1,600 m; a 24-bit depth buffer cannot also carry a skyline 25 miles
// out (a decal 0.5 m in front of a surface is lost from 3 miles, measured 12-04; the depth probe, #150, found the far pass passes on every phone
// and desktop tried). So the frame is drawn twice, far first:
//
//   1. the far camera (the game camera's place and lens, near plane 300 m, far plane 45 km) draws a scene of its own, `farScene`: the sky dome, the
//      mountains and the ring's cells. The scene's background colour clears the frame, as before.
//   2. the depth buffer is cleared, and the game camera draws the game's scene over it with its own planes, with no background of its own (a
//      Colour background would clear the far pass away).
//
// The sky dome and the mountains move to the far scene (they carry `userData.farLayer`); everything else stays where it was. A scene of its own,
// not a layer of the game's: a render call walks every object of the scene it is given and runs the sun's shadow pass, so a second camera on
// the same scene cost about 5 ms a frame (measured) for nothing. The dome's own vertex shader puts it at the far plane (`gl_Position = p.xyww`), so
// in the far pass it still only shades what nothing else covers, now behind a skyline 25 miles out instead of 900 m.
//
// THE CELLS. One mesh a cell (tileMesh.ts arrays, so a cell is the same vertex format as a generated tile), one shared unlit material: the walls
// take the sun and the ambient light, lit windows at night, and a fog of their own (the scene's fog is 0.0018, opaque by 1.5 km; the ring's is
// FAR_FOG_DENSITY, in the scene fog's colour). Inside FAR_INNER_M of the camera the material discards: the street and mid bands draw there.
//
// Nothing here runs without the flag. Not under the streaming purity rule (it reads three.js); the pure parts are tested in
// checks/unit/streaming-farring.test.mjs.

import * as THREE from 'three';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import type { AtmosphereState } from './look';
import {
  FAR_FAR_PLANE_M,
  FAR_FOG_DENSITY,
  FAR_HAZE_M,
  FAR_INNER_M,
  FAR_NEAR_PLANE_M,
  ghostBuildings,
  selectFarCells,
} from './streaming/farRing.ts';
import type { FarCell } from './streaming/farRing.ts';
import { buildTileArrays } from './streaming/tileMesh.ts';
import { cameraRel } from './world/worldFrame';

/** The ring is re-selected when the camera has moved this far from where it was last selected (metres). */
const RESELECT_M = 400;
/** Cells built in one frame (a ghost cell is about 2,000 vertices: well under a millisecond). */
const BUILDS_PER_FRAME = 4;

const VERT = /* glsl */ `
varying vec3 vColor;
varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vLocal;
varying vec2 vRelXZ;
varying float vDist;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  // the ground-plane vector from the camera (exact at any distance: worldFrame.ts), and the point in the cell's own frame (for the window pattern)
  vRelXZ = ${cameraRel('position')}.xz;
  vLocal = position;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vColor = color;
  vUv = uv;
  vDist = length(mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform float uInner;
uniform float uHaze;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uAmbient;
uniform float uNight;
uniform vec3 uFogColor;
uniform float uFogDensity;
varying vec3 vColor;
varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vLocal;
varying vec2 vRelXZ;
varying float vDist;
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main() {
  if (length(vRelXZ) < uInner) discard;
  vec3 n = normalize(vNormal);
  float lam = max(dot(n, uSunDir), 0.0);
  vec3 col = vColor * (uAmbient + uSunColor * lam);
  float wall = 1.0 - step(0.5, abs(n.y));
  // lit windows: one bay is 4 m across and 3.5 m up (the uv's repeat); a window is about 2 pixels at 2 km and under one by 4 km, so it fades to its average by 2.2 km (a pattern finer than a pixel shimmers)
  vec2 bay = vec2(floor((vLocal.x + vLocal.z) / 4.0), floor(vUv.y));
  float on = step(0.62, hash21(bay));
  float w = mix(on, 0.2, smoothstep(600.0, 2200.0, vDist));
  col += wall * uNight * w * vec3(1.0, 0.8, 0.5) * 0.55;
  float f = 1.0 - exp(-pow(uFogDensity * vDist, 2.0));
  f = max(f, 1.0 - smoothstep(0.0, uHaze, length(vRelXZ) - uInner)); // fully hazed at the inner edge, like the street's fog there, clear 2.4 km further out
  gl_FragColor = vec4(mix(col, uFogColor, f), 1.0);
  #include <colorspace_fragment>
}`;

/** The far pass in a composer: the far camera follows the game camera, then the scene draws. */
class FarPass extends RenderPass {
  private readonly ring: FarRing;
  constructor(scene: THREE.Scene, ring: FarRing) {
    super(scene, ring.camera);
    this.ring = ring;
  }
  override render(...args: Parameters<RenderPass['render']>): void {
    this.ring.syncCamera();
    super.render(...args);
  }
}

export class FarRing {
  /** The far camera: the game camera's place and lens, its own planes. */
  readonly camera = new THREE.PerspectiveCamera(56, 1, FAR_NEAR_PLANE_M, FAR_FAR_PLANE_M);
  /** What the far pass draws: the sky dome, the mountains, the ring's cells (`group`). */
  readonly farScene = new THREE.Scene();
  readonly group = new THREE.Group();
  /** What the ring holds now, for the check and the probe. */
  readonly stats = { cells: 0, wanted: 0, vertices: 0, builtTotal: 0 };
  private readonly scene: THREE.Scene;
  private readonly main: THREE.PerspectiveCamera;
  private readonly cells = new Map<string, THREE.Mesh | null>();
  private wanted: FarCell[] = [];
  private selX = Number.NaN;
  private selZ = Number.NaN;
  private readonly material: THREE.ShaderMaterial;
  private readonly moved: THREE.Object3D[] = [];
  private readonly wrote: THREE.Material[] = [];
  private readonly background: THREE.Scene['background'];
  private readonly sunColor = new THREE.Color();

  constructor(scene: THREE.Scene, main: THREE.PerspectiveCamera) {
    this.scene = scene;
    this.main = main;
    this.group.name = 'far-ring';
    this.background = scene.background;
    this.material = new THREE.ShaderMaterial({
      name: 'far-ring',
      vertexColors: true,
      fog: false,
      depthWrite: true,
      depthTest: true,
      uniforms: {
        uInner: { value: FAR_INNER_M },
        uHaze: { value: FAR_HAZE_M },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uSunColor: { value: new THREE.Color(1, 0.95, 0.85) },
        uAmbient: { value: new THREE.Color(0.4, 0.45, 0.55) },
        uNight: { value: 0 },
        uFogColor: { value: new THREE.Color(0x9fc4e8) },
        uFogDensity: { value: FAR_FOG_DENSITY },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    // the sky dome and the mountains go to the far scene. They are a backdrop: the mountains' mesh stands about a kilometre out, which is nearer than
    // the ring's cells, so it must not write depth (the sky dome already does not) or it would hide every cell below its ridge line.
    scene.traverse((o) => {
      if (o.userData.farLayer === true) this.moved.push(o);
    });
    for (const o of this.moved) {
      // the dome goes first, then the mountains, then the cells: the dome is drawn last on the game's own pass, at the far plane, and would
      // paint over mountains that write no depth
      o.renderOrder = o.renderOrder > 0 ? -2 : -1;
      this.farScene.add(o);
      const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (mat && mat.depthWrite) {
        mat.depthWrite = false;
        this.wrote.push(mat);
      }
    }
    this.farScene.add(this.group);
    // the far pass clears with the game's background colour; the game's own pass must not clear again
    this.farScene.background = this.background;
    scene.background = null;
  }

  /** The two passes that replace the composer's single RenderPass: far first, then the game camera over it with a fresh depth buffer. */
  passes(scene: THREE.Scene, camera: THREE.Camera): RenderPass[] {
    const far = new FarPass(this.farScene, this);
    const near = new RenderPass(scene, camera);
    near.clear = false;
    near.clearDepth = true;
    return [far, near];
  }

  /** Without a composer (Low graphics): the same two draws straight to the canvas. */
  drawDirect(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
    this.syncCamera();
    const auto = renderer.autoClear;
    renderer.autoClear = true;
    renderer.render(this.farScene, this.camera);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = auto;
  }

  /** The far camera on the game camera: same place, same turn, same lens. */
  syncCamera(): void {
    const m = this.main;
    const c = this.camera;
    c.position.copy(m.position);
    c.quaternion.copy(m.quaternion);
    if (c.fov !== m.fov || c.aspect !== m.aspect) {
      c.fov = m.fov;
      c.aspect = m.aspect;
      c.updateProjectionMatrix();
    }
    c.updateMatrixWorld(true);
  }

  /** Once a frame: the light and the fog follow the sky, the ring is re-selected when the camera has moved, a few cells are built. */
  update(atm: AtmosphereState, fog: { color: THREE.Color } | null): void {
    const u = this.material.uniforms;
    const p = this.main.position;
    (u.uSunDir.value as THREE.Vector3).copy(atm.sunDir).normalize();
    // sun colour: white-warm by day, orange at sunset; none at night (the moon is the dome's, not a light here)
    this.sunColor.setRGB(1, 0.96 - 0.3 * atm.sunset, 0.86 - 0.5 * atm.sunset).multiplyScalar(0.75 * atm.day);
    (u.uSunColor.value as THREE.Color).copy(this.sunColor);
    // sky light on the shaded sides: the horizon's colour more than the zenith's (a wall sees the horizon), dimmer by night
    (u.uAmbient.value as THREE.Color).copy(atm.top).lerp(atm.horizon, 0.65).multiplyScalar(0.1 + 0.8 * atm.day);
    u.uNight.value = atm.night;
    if (fog) (u.uFogColor.value as THREE.Color).copy(fog.color);
    if (!(Math.hypot(p.x - this.selX, p.z - this.selZ) < RESELECT_M)) this.reselect(p.x, p.z);
    this.build();
  }

  /** Loader step 3b (`?loader=core`): choose the ring around (x, z) now, before the camera is there, so the skyline can be built ahead of "Ready". */
  prime(x: number, z: number): void {
    this.reselect(x, z);
  }

  /** How many cells the ring wants that are not built yet (0 until `prime` or the first `update` has chosen them). */
  pending(): number {
    let n = 0;
    for (const c of this.wanted) if (!this.cells.has(c.id)) n++;
    return n;
  }

  /** Build the next few wanted cells (`BUILDS_PER_FRAME`) without touching the light, the fog or the choice of cells. */
  buildSome(): void {
    this.build();
  }

  private reselect(x: number, z: number): void {
    this.selX = x;
    this.selZ = z;
    this.wanted = selectFarCells(x, z);
    const keep = new Set(this.wanted.map((c) => c.id));
    for (const [id, mesh] of this.cells) {
      if (keep.has(id)) continue;
      if (mesh) {
        this.group.remove(mesh);
        mesh.geometry.dispose();
      }
      this.cells.delete(id);
    }
    this.stats.wanted = this.wanted.length;
  }

  private build(): void {
    let made = 0;
    for (const c of this.wanted) {
      if (this.cells.has(c.id)) continue;
      if (made++ >= BUILDS_PER_FRAME) break;
      this.cells.set(c.id, this.makeCell(c));
    }
    let vertices = 0;
    let cells = 0;
    for (const m of this.cells.values()) {
      if (!m) continue;
      cells++;
      vertices += (m.geometry.getAttribute('position') as THREE.BufferAttribute).count;
    }
    this.stats.cells = cells;
    this.stats.vertices = vertices;
  }

  private makeCell(c: FarCell): THREE.Mesh | null {
    const buildings = ghostBuildings(c);
    this.stats.builtTotal++;
    if (!buildings.length) return null;
    const a = buildTileArrays(buildings, []);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(a.color, 3, true));
    geo.setIndex(new THREE.BufferAttribute(a.index, 1));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, this.material);
    mesh.name = `far:${c.id}`;
    mesh.position.set(c.cx, 0, c.cz);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    this.group.add(mesh);
    return mesh;
  }

  dispose(): void {
    for (const m of this.cells.values()) m?.geometry.dispose();
    this.cells.clear();
    this.farScene.remove(this.group);
    this.material.dispose();
    for (const o of this.moved) this.scene.add(o);
    this.moved.length = 0;
    this.scene.background = this.background;
    for (const m of this.wrote) m.depthWrite = true;
    this.wrote.length = 0;
  }
}
