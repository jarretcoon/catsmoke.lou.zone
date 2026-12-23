// What the loading screen sends to the GPU for the start area. That area is built before the loader has a renderer (main.ts: runCoreFirst comes
// long before world.streaming.attach), so none of the loader's own preparing (districtHost.ts: textures, then shaders) reaches it.
import type * as THREE from 'three';

/** Every picture the materials under `root` hold that can go to the GPU now, once each; hidden things too (they are shown later). */
export function sceneTextures(root: THREE.Object3D): THREE.Texture[] {
  const found = new Set<THREE.Texture>();
  const take = (v: unknown): void => {
    const t = v as (THREE.Texture & { isRenderTargetTexture?: boolean; isVideoTexture?: boolean }) | null | undefined;
    // version 0: no pixels yet. A render target's picture is the GPU's already, and a video's changes every frame.
    if (t?.isTexture === true && t.version > 0 && !t.isRenderTargetTexture && !t.isVideoTexture) found.add(t);
  };
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m) return;
    for (const x of Array.isArray(m) ? m : [m]) {
      for (const v of Object.values(x)) take(v);
      const uniforms = (x as THREE.ShaderMaterial).uniforms;
      if (uniforms) for (const u of Object.values(uniforms)) take(u.value);
    }
  });
  return [...found];
}

/** Sends the pictures one after another, giving the browser a turn whenever `sliceMs` has gone by. */
export async function uploadTextures(
  renderer: { initTexture(t: THREE.Texture): void },
  textures: THREE.Texture[],
  pause: () => Promise<void>,
  now: () => number = () => performance.now(),
  sliceMs = 8,
): Promise<void> {
  let from = now();
  for (const t of textures) {
    if (now() - from >= sliceMs) {
      await pause();
      from = now();
    }
    try {
      renderer.initTexture(t);
    } catch (e) {
      console.warn('Texture warm-up skipped one:', e);
    }
  }
}
