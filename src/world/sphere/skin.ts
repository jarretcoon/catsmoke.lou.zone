import * as THREE from 'three';
import { viewer, type WorldBuilder } from '../builder';
import { SKIN_FRAG, SKIN_VERT } from './skinShaders';
import { SHELL, m } from './spec';

/**
 * The Exosphere at true size: one spherical zone, one ShaderMaterial draw (about 37,000 triangles), carrying the exterior show cycle.
 * Eight shows of 13 s each (the eye that follows Lou, Earth, the Oz twister, the Moon, the ball, the cat, Orbi, fireworks), cross-fading;
 * `debug.show` pins one (the lab's `__sphereLab.show`), for the likeness rig and the checks.
 */
export interface SphereSkin {
  mesh: THREE.Mesh;
  update: (dt: number, t: number, night: number) => void;
}

export const SKIN_SHOWS = 8;
const DUR = 13;

/** Four rows of white text for the shows that carry words (the shader reads the row it wants). */
function titleAtlas(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const rows: Array<[string, string]> = [
    ['THE WIZARD OF OZ', 'bold 100px Georgia, "Times New Roman", serif'],
    ['AT SPHERE', 'bold 96px Georgia, "Times New Roman", serif'],
    ['SMOKING CAT SIMULATOR', '900 84px Impact, "Arial Black", sans-serif'],
    ['SPHERE', 'bold 100px Arial, sans-serif'],
  ];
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

export function buildSkin(b: WorldBuilder, cx: number, cz: number, debug: { show: number } = { show: -1 }): SphereSkin {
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
    uFine: { value: 0 },
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uCam: { value: new THREE.Vector3() },
    uFront: { value: front },
    uRight: { value: right },
    uUp: { value: up },
    uText: { value: titleAtlas() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: SKIN_VERT,
    fragmentShader: SKIN_FRAG,
    fog: true,
  });
  Object.assign(mat.uniforms, uniforms);
  // from the top pole (theta 0) down to the skin's lower edge, which is below the equator
  const thetaEnd = Math.PI / 2 + Math.asin((SHELL.centreY - SHELL.skinFromY) / SHELL.R);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 192, 96, 0, Math.PI * 2, 0, thetaEnd), mat);
  mesh.position.copy(centre);
  mesh.castShadow = true;
  b.scene.add(mesh);

  const lookWant = new THREE.Vector3();
  const update = (dt: number, t: number, night: number): void => {
    const cyc = t % (SKIN_SHOWS * DUR);
    const forced = debug.show >= 0;
    const idx = forced ? debug.show % SKIN_SHOWS : Math.floor(cyc / DUR);
    const local = forced ? (t % DUR) * 0.8 : cyc - idx * DUR;
    const next = (idx + 1) % SKIN_SHOWS;
    const mix = forced ? 0 : sstep(DUR - 1.6, DUR, local);
    uniforms.uTime.value = t;
    uniforms.uShowA.value = idx;
    uniforms.uShowB.value = next;
    uniforms.uMix.value = mix;
    uniforms.uTA.value = local;
    uniforms.uTB.value = local - DUR;
    // black glass by day (the LEDs are drowned by the sun, only the sheen and a dim picture show), the full show at night
    uniforms.uBright.value = THREE.MathUtils.lerp(0.14, 0.95, night);
    uniforms.uDay.value = 1 - night;
    uniforms.uSun.value.copy(viewer.sun);
    uniforms.uCam.value.copy(viewer.cam);
    // the eye follows Lou
    lookWant.copy(viewer.cat).setY(viewer.cat.y + 0.6).sub(centre).normalize();
    lookWant.y = Math.max(lookWant.y, -0.12);
    lookWant.normalize();
    uniforms.uLook.value.lerp(lookWant, Math.min(1, dt * 3)).normalize();
    const eyeT = idx === 0 ? local : next === 0 ? local - DUR : -99;
    const bp = ((eyeT % 3.7) + 3.7) % 3.7;
    uniforms.uBlink.value = eyeT > -1.5 && bp < 0.3 ? 1 - Math.abs(bp - 0.15) / 0.15 : 0;
  };
  b.every(update);
  return { mesh, update };
}
