import * as THREE from 'three';
import { viewer, type WorldBuilder } from '../builder';
import { SKIN_FRAG, SKIN_VERT } from './skinShaders';
import { SHELL, m } from './spec';

/** The Exosphere at true size: one spherical zone, one ShaderMaterial draw (about 37,000 triangles). */
export interface SphereSkin {
  mesh: THREE.Mesh;
  update: (dt: number, t: number, night: number) => void;
}

export function buildSkin(b: WorldBuilder, cx: number, cz: number): SphereSkin {
  const R = m(SHELL.R);
  const uniforms = {
    uTime: { value: 0 },
    uDay: { value: 1 },
    uBright: { value: 1 },
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uCam: { value: new THREE.Vector3() },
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
  mesh.position.set(cx, m(SHELL.centreY), cz);
  mesh.castShadow = true;
  b.scene.add(mesh);
  const update = (_dt: number, t: number, night: number): void => {
    uniforms.uTime.value = t;
    uniforms.uDay.value = 1 - night;
    uniforms.uBright.value = THREE.MathUtils.lerp(0.14, 0.95, night);
    uniforms.uSun.value.copy(viewer.sun);
    uniforms.uCam.value.copy(viewer.cam);
  };
  b.every(update);
  return { mesh, update };
}
