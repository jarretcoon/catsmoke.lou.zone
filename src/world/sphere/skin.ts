import * as THREE from 'three';
import { viewer, type WorldBuilder } from '../builder';
import { SKIN_FRAG, SKIN_VERT, realSkinFrag } from './skinShaders';
import { REAL_ROWS, REAL_SHOWS } from './skinShows';
import { SHELL, m } from './spec';

/**
 * The Exosphere at true size: one spherical zone, one ShaderMaterial draw (about 37,000 triangles), carrying the exterior show cycle.
 * The lab: eight shows of 13 s each (the eye that follows Lou, Earth, the Oz twister, the Moon, the ball, the cat, Orbi, fireworks), cross-fading;
 * `debug.show` pins one (the lab's `__sphereLab.show`), for the likeness rig and the checks.
 */
export interface SphereSkin {
  mesh: THREE.Mesh;
  /** Every paint the dome can wear: one for the lab, one for each show on the real-size map. */
  materials: THREE.ShaderMaterial[];
  /** The colour the picture throws round the dome right now, already scaled by how bright it is (real-size map only; black for the lab). */
  spill: THREE.Color;
  update: (dt: number, t: number, night: number) => void;
}

export const SKIN_SHOWS = 8;
const DUR = 13;
/** The real-size map's cycle: its own pictures (skinShows.ts), 14 s each. By day every fourth one is the bare mesh, as the real dome often is. */
const REAL_DUR = 14;
const OLD_ROWS: ReadonlyArray<readonly [string, string]> = [
  ['THE WIZARD OF OZ', 'bold 100px Georgia, "Times New Roman", serif'],
  ['AT SPHERE', 'bold 96px Georgia, "Times New Roman", serif'],
  ['SMOKING CAT SIMULATOR', '900 84px Impact, "Arial Black", sans-serif'],
  ['SPHERE', 'bold 100px Arial, sans-serif'],
];

/** Four rows of white text for the shows that carry words (the shader reads the row it wants). */
function titleAtlas(rows: ReadonlyArray<readonly [string, string]>): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  rows.forEach(([s, f], i) => {
    g.font = f;
    const w = g.measureText(s).width;
    const sc = Math.min(1, 990 / Math.max(w, 1));
    g.save();
    g.translate(512, 64 + i * 128);
    g.scale(sc, 1);
    g.fillText(s, 0, 4);
    g.restore();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

const sstep = (a: number, b: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/**
 * Has the graphics driver build a mesh's shader while the game goes on, and says when it is there. It asks with the renderer, the scene and the target the dome
 * was last drawn with; before that it can only say no. (As the district loader does it, but one picture at a time and when its turn comes near.)
 */
function builder(drawn: THREE.Mesh): (mat: THREE.ShaderMaterial, mesh: THREE.Mesh) => boolean {
  let seen: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.Camera; target: THREE.WebGLRenderTarget | null } | null = null;
  drawn.onBeforeRender = (renderer, scene, camera) => {
    seen = { renderer, scene, camera, target: renderer.getRenderTarget() };
  };
  const asked = new Set<THREE.Material>();
  return (mat, mesh) => {
    if (!seen) return false;
    const { renderer, scene, camera, target } = seen;
    const program = (): { isReady(): boolean } | undefined => (renderer.properties.get(mat) as { currentProgram?: { isReady(): boolean } }).currentProgram;
    if (!asked.has(mat) && !program()) {
      asked.add(mat);
      const was = renderer.getRenderTarget();
      mesh.material = mat;
      renderer.setRenderTarget(target);
      renderer.compile(mesh, camera, scene);
      renderer.setRenderTarget(was);
    }
    return program()?.isReady() ?? false;
  };
}

export function buildSkin(b: WorldBuilder, cx: number, cz: number, debug: { show: number } = { show: -1 }, real = false): SphereSkin {
  const shows = real ? REAL_SHOWS.length : SKIN_SHOWS;
  const dur = real ? REAL_DUR : DUR;
  const change = real ? 2.4 : 1.6; // seconds the next picture takes to come in
  const R = m(SHELL.R);
  const centre = new THREE.Vector3(cx, m(SHELL.centreY), cz);
  // the shows are drawn on the side that faces the Strip (west), for the shows that have a front (the cat, the title, the emoji)
  const front = new THREE.Vector3(-1, 0.12, 0.25).normalize();
  const fwd = front.clone().negate();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const uniforms = {
    uTime: { value: 0 },
    uShowA: { value: 0 },
    uShowB: { value: 1 },
    uMix: { value: 0 },
    uTA: { value: 0 },
    uTB: { value: 0 },
    uLook: { value: front.clone() },
    uBlink: { value: 0 },
    uBright: { value: 1 },
    uDay: { value: 1 },
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uCam: { value: new THREE.Vector3() },
    uFront: { value: front },
    uRight: { value: right },
    uUp: { value: up },
    uText: { value: titleAtlas(real ? REAL_ROWS : OLD_ROWS) },
  };
  const all = Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), uniforms);
  const materials = (real ? REAL_SHOWS.map((_, i) => realSkinFrag(i)) : [SKIN_FRAG]).map((fragmentShader) => {
    const mat = new THREE.ShaderMaterial({ vertexShader: SKIN_VERT, fragmentShader, fog: true });
    mat.uniforms = all; // one set for all of them
    return mat;
  });
  // from the top pole (theta 0) down to the skin's lower edge, which is below the equator
  const thetaEnd = Math.PI / 2 + Math.asin((SHELL.centreY - SHELL.skinFromY) / SHELL.R);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 192, 96, 0, Math.PI * 2, 0, thetaEnd), materials[0]);
  mesh.position.copy(centre);
  mesh.castShadow = true;
  b.scene.add(mesh);
  // the next picture, drawn over the same dome while it comes in: each of the two leaves the other's lights alone
  const over = new THREE.Mesh(mesh.geometry, materials[0]);
  over.position.copy(centre);
  over.visible = false;
  if (real) b.scene.add(over);
  const ready = builder(mesh);
  let on = 0; // the picture the dome wears

  const lookWant = new THREE.Vector3();
  const spill = new THREE.Color(0, 0, 0);
  const update = (dt: number, t: number, night: number): void => {
    const cyc = t % (shows * dur);
    const forced = debug.show >= 0;
    const idx = forced ? debug.show % shows : Math.floor(cyc / dur);
    const local = forced ? (t % dur) * 0.8 : cyc - idx * dur;
    const next = (idx + 1) % shows;
    let mix = forced ? 0 : sstep(dur - change, dur, local);
    if (real) {
      // a picture whose shader is not there yet waits its turn: the one before stays on
      if (on !== idx && ready(materials[idx], over)) on = idx;
      const ahead = on === idx && !forced && local > 2 && ready(materials[next], over);
      if (!ahead) mix = 0;
      mesh.material = materials[on];
      over.visible = mix > 0.001;
      if (over.visible) over.material = materials[next];
    }
    uniforms.uTime.value = t;
    const shown = real ? on : idx;
    uniforms.uShowA.value = shown;
    uniforms.uShowB.value = next;
    uniforms.uMix.value = mix;
    uniforms.uTA.value = local;
    uniforms.uTB.value = local - dur;
    // black glass by day (the LEDs are drowned by the sun, only the sheen and a dim picture show), the full show at night
    // (on the real-size map the picture can be read in the sun too, a little washed out, with rests between)
    let day = 0.14;
    if (real) {
      const lap = Math.floor(t / dur);
      const rests = debug.show === -2 || (!forced && (lap + Math.floor(lap / shows)) % 2 === 1); // every other turn, and the other half of the shows next time round
      day = debug.show === -2 ? 0 : rests ? 0.5 * (1 - sstep(0, 1.6, local) * (1 - sstep(dur - change, dur, local))) : 0.5;
      const a = REAL_SHOWS[shown].spill;
      const c = REAL_SHOWS[next].spill;
      const k = night * (forced ? 1 : 0.94 + 0.06 * Math.sin(t * 2.3));
      spill.setRGB((a[0] + (c[0] - a[0]) * mix) * k, (a[1] + (c[1] - a[1]) * mix) * k, (a[2] + (c[2] - a[2]) * mix) * k);
    }
    uniforms.uBright.value = THREE.MathUtils.lerp(day, 0.95, night);
    uniforms.uDay.value = 1 - night;
    uniforms.uSun.value.copy(viewer.sun);
    uniforms.uCam.value.copy(viewer.cam);
    // the eye follows Lou
    lookWant.copy(viewer.cat).setY(viewer.cat.y + 0.6).sub(centre).normalize();
    lookWant.y = Math.max(lookWant.y, -0.12);
    lookWant.normalize();
    uniforms.uLook.value.lerp(lookWant, Math.min(1, dt * 3)).normalize();
    const eyeT = shown === 0 ? local : next === 0 ? local - dur : -99;
    const bp = ((eyeT % 3.7) + 3.7) % 3.7;
    uniforms.uBlink.value = eyeT > -1.5 && bp < 0.3 ? 1 - Math.abs(bp - 0.15) / 0.15 : 0;
  };
  b.every(update);
  return { mesh, materials, spill, update };
}
