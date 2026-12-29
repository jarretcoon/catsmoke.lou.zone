// three sends a shader program all the lights each time it comes back to it: with the pool's 21 lights and some 280 changes of program in the near pass of
// the real-size map, that was 0.8 ms of a 19 ms frame. Within one render call the lights cannot change, so once is enough: the picture is the same.

import type * as THREE from 'three';

/** The lights in three's shaders: each of these is a list, with four or more values to every light. */
const LIGHTS: ReadonlySet<unknown> = new Set(['pointLights', 'directionalLights', 'spotLights', 'hemisphereLights', 'rectAreaLights', 'directionalLightShadows', 'spotLightShadows', 'pointLightShadows']);

/** A list of structs among a program's uniforms, as three keeps it (WebGLUniforms.js). */
export interface UniformList {
  id: unknown;
  seq: unknown[];
  /** The render call it was last sent in. */
  sentIn?: number;
  setValue(gl: unknown, value: unknown, textures: unknown): void;
}

interface Renderer {
  render(scene: THREE.Object3D, camera: THREE.Camera): void;
  properties: { get(m: THREE.Material): unknown };
}

/** How many render calls between two looks for the first lit material. */
const LOOK_EVERY = 30;

/**
 * From now on `renderer` does that. The class that sends such a list is found with the first lit material that was drawn; until then nothing is changed.
 */
export function lightsOnce(renderer: Renderer): { on: boolean } {
  const once = { on: true }; // (the timing scripts switch it)
  let call = 0;
  let found = false;
  let age = 0;
  const draw = renderer.render;

  const look = (scene: THREE.Object3D): void => {
    scene.traverseVisible((o) => {
      const m = (o as THREE.Mesh).material;
      if (found || !m || Array.isArray(m)) return;
      const { currentProgram } = renderer.properties.get(m) as { currentProgram?: { getUniforms(): { map: Record<string, UniformList | undefined> } } };
      const list = currentProgram?.getUniforms().map.pointLights;
      if (!list?.seq) return;
      found = true;
      const kind = Object.getPrototypeOf(list) as UniformList;
      const send = kind.setValue;
      kind.setValue = function (this: UniformList, gl, value, textures) {
        if (once.on && LIGHTS.has(this.id)) {
          if (this.sentIn === call) return;
          this.sentIn = call;
        }
        send.call(this, gl, value, textures);
      };
    });
  };

  renderer.render = function (scene, camera) {
    call++;
    try {
      draw.call(renderer, scene, camera);
    } finally {
      call++; // (a render call inside this one has lights of its own, and so has the rest of this one)
      if (!found && age++ % LOOK_EVERY === 0) look(scene);
    }
  };
  return once;
}
