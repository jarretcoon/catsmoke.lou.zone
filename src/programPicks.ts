import * as THREE from 'three';

// Which objects stand for the GPU programs the world needs, for loading.ts: the opening view's set (the Ready gate) and the whole world's (after Ready).
// Pure (three.js only), so the unit tests run it on small scenes.

/** What decides which GPU program a mesh needs: the same signature, the same program (finer than three.js's own key only costs a little time; coarser would miss one). */
function programSig(o: THREE.Object3D, m: THREE.Material): string {
  const L = m as unknown as Record<string, unknown>;
  const O = o as unknown as Record<string, unknown>;
  const a = ((o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined)?.attributes ?? {};
  const slots = ['map', 'alphaMap', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap', 'bumpMap', 'displacementMap', 'envMap', 'specularMap', 'gradientMap', 'matcap'].map((k) => (L[k] ? 1 : 0)).join('');
  const attrs = ['uv', 'uv1', 'color', 'normal', 'tangent', 'skinIndex'].map((k) => (a[k] ? 1 : 0)).join('');
  const obj = [O.isInstancedMesh, O.instanceColor, O.isSkinnedMesh, O.isPoints, O.isLine, O.isSprite, O.receiveShadow, (O.morphTargetInfluences as unknown[] | undefined)?.length].map((v) => (v ? 1 : 0)).join('');
  const own = (m as THREE.ShaderMaterial).isShaderMaterial ? m.id : 0;
  return [m.type, own, m.side, m.alphaTest > 0 ? 1 : 0, m.transparent ? 1 : 0, m.toneMapped ? 1 : 0, m.dithering ? 1 : 0, m.premultipliedAlpha ? 1 : 0, L.vertexColors ? 1 : 0, L.flatShading ? 1 : 0, L.fog === false ? 0 : 1, L.wireframe ? 1 : 0, slots, attrs, obj, m.customProgramCacheKey()].join('|');
}

/**
 * The three big shaders (about 117,000 characters of GLSL each; three.js waits 1.3 to 2.7 s on the GPU for each of
 * them the first time) that the title screen draws within its first seconds but the opening view does not
 * contain: when the warm-up runs, their objects are switched off by distance culling or out of view. They used to
 * compile after "Ready", back to back, as one freeze of 4.2 to 5.8 s (measured on a real GPU). Found by logging
 * every program the page links and which object drew it, not by guessing:
 *  1. alpha-tested, double-sided standard material (leaves and the like): USE_ALPHATEST, DOUBLE_SIDED
 *  2. vertex-coloured standard material with an onBeforeCompile patch (its program key is long)
 *  3. transparent, double-sided standard material (glass): three draws it as a back pass and a front pass
 * Material kinds, not objects: a new material of one of these kinds is warmed too, and a kind nothing uses any
 * more costs nothing. Emissive-map leaves are left out on purpose (not drawn in those seconds).
 */
const lateKind = (m: THREE.MeshStandardMaterial): boolean => (m.alphaTest > 0 && m.side === THREE.DoubleSide && !m.emissiveMap) || (m.vertexColors && m.customProgramCacheKey().length > 100) || (m.transparent && m.side === THREE.DoubleSide);

/**
 * What the first frame will draw: switched on (after the first frame's distance culling) and in the camera's
 * view, plus the three late kinds above wherever they sit. One object per GPU program (not per material: one
 * material can need two programs, for an object with vertex colours or without, shadowed or not), gathered
 * under a stand-in parent that doesn't re-parent them. Everything else compiles when it first shows up, as
 * before; only the opening view (and those three) waits on its shaders.
 */
export function inFirstFrame(scene: THREE.Scene, camera: THREE.Camera, wholeWorld = false): THREE.Object3D {
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const sigs = new Set<string>();
  const picks: THREE.Object3D[] = [];
  const take = (o: THREE.Object3D, keep: (m: THREE.Material) => boolean): void => {
    const mat = (o as THREE.Mesh).material;
    const mats = Array.isArray(mat) ? mat : [mat];
    const fresh = mats.filter(keep).map((m) => programSig(o, m)).filter((s) => !sigs.has(s));
    if (!fresh.length) return;
    for (const s of fresh) sigs.add(s);
    picks.push(o);
  };
  scene.traverseVisible((o) => {
    const r = o as THREE.Mesh;
    const sprite = (o as THREE.Sprite).isSprite;
    if (!(r.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || sprite) || !r.material) return;
    if (!wholeWorld && o.frustumCulled && !(sprite ? frustum.intersectsSprite(o as THREE.Sprite) : frustum.intersectsObject(o))) return;
    take(o, () => true);
  });
  // The late kinds wherever they sit; for the whole world, everything the distance culling has switched off as well (a tower or a street a mile
  // away has programs the opening view never used, and they would link the first time the culler turns them on: a stall of up to a second
  // in the middle of a drive). renderer.compile walks hidden objects too.
  scene.traverse((o) => {
    const r = o as THREE.Mesh;
    if (wholeWorld) {
      if ((r.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite) && r.material) take(o, () => true);
    } else if (r.isMesh && r.material) take(o, (m) => (m as THREE.MeshStandardMaterial).isMeshStandardMaterial && lateKind(m as THREE.MeshStandardMaterial));
  });
  const stand = new THREE.Group();
  stand.children = picks; // traversal only: their real parent stays as it is
  return stand;
}
