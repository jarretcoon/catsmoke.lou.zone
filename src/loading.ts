import * as THREE from 'three';
import { DRACO_GLTF_CONFIG, DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { type GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { markStage } from './fatal';
import { sceneTextures, uploadTextures } from './startWarm';
import { programsOf, shadowPrograms, useOnce } from './streaming/firstUse';
import { counterRandom, withRandom } from './streaming/isolation';
import { EMBER_LIGHT, type OpeningPose, type ProgramKeys } from './tier';
import type { BuildStep } from './vegasWorld';

// Getting from the link to "Ready" fast. Everything here starts the moment the game's code runs, before the
// Strip is built: Lou's model (a lighter one on phones) and the Draco decoder start downloading. Once the
// Strip is built, the shaders of the opening view compile in the GPU process while Lou's model is parsed,
// instead of one after the other inside the first frame, and the title screen shows progress.

/** Set by vite.config.ts: Lou's models with content-hashed URLs (relative to BASE_URL) and their sizes. */
declare const __LOU_MODELS__: Record<'full' | 'lite', { url: string; bytes: number }>;
/** Set by vite.config.ts: the coat Lou had until 12-10 (a texture), or '' when the build has none. */
declare const __LOU_CLASSIC_COAT__: string;

export type DeviceClass = 'desktop' | 'phone' | 'tablet';

const mq = (q: string) => typeof matchMedia === 'function' && matchMedia(q).matches;

/** Desktop = any mouse/trackpad; a touch-only screen is a phone, or a tablet from 600 CSS px on its short side. */
export function deviceClass(): DeviceClass {
  if (mq('(any-pointer: fine)') || !mq('(any-pointer: coarse)')) return 'desktop';
  return Math.min(screen.width, screen.height) >= 600 ? 'tablet' : 'phone';
}

// Phones and tablets get the lite model (half-size fur textures, ~half the download); `?lou=full|lite` overrides.
const louPick = new URLSearchParams(location.search).get('lou');
const louModel = __LOU_MODELS__[louPick === 'full' || louPick === 'lite' ? louPick : deviceClass() === 'desktop' ? 'full' : 'lite'];
const louUrl = new URL(`${import.meta.env.BASE_URL}${louModel.url}`, location.href).href;
// `?coat=classic`: the coat Lou had until 12-10 (warm golden brown), swapped in over the new default coat (grey-olive brown, from the photos).
const classicCoatUrl = __LOU_CLASSIC_COAT__ && new URLSearchParams(location.search).get('coat') === 'classic' ? new URL(`${import.meta.env.BASE_URL}${__LOU_CLASSIC_COAT__}`, location.href).href : '';

// ---------------------------------------------------------------- progress on the title screen
const progress = { bytes: 0, shaders: 0, shadersDone: 0, louShadersKnown: false, done: false, shown: 0, note: '', building: true, step: 0, steps: 0 };
const LOU_PROGRAMS_GUESS = 8; // until his model is parsed, count his shaders as this many
/** The share of the bar that is the Strip's build: about 12 of the 26 seconds of a cold load on a real GPU. The rest is Lou's download and the shaders. */
const BUILD_WEIGHT = 0.45;
/** The steps main.ts takes after the Strip's own, one `await tailStep()` each (the lighting, the crowd, the restaurants): the bar counts them with the build's. warmWorld checks the count. */
const TAIL_STEPS = 3;
let shownAt = 0;
function showProgress(force = false): void {
  if (progress.done) return;
  const now = performance.now();
  if (!force && now - shownAt < 100) return;
  shownAt = now;
  const el = document.getElementById('title-loading');
  if (!el) return;
  const lou = Math.min(1, progress.bytes / Math.max(1, louModel.bytes));
  const total = progress.shaders + (progress.louShadersKnown ? 0 : LOU_PROGRAMS_GUESS);
  const shaders = total ? progress.shadersDone / total : 0;
  const built = progress.steps ? progress.step / progress.steps : 0;
  // Never step backwards (Lou's real shader count replaces the guess).
  progress.shown = Math.max(progress.shown, Math.min(99, Math.round(100 * (BUILD_WEIGHT * built + (1 - BUILD_WEIGHT) * (0.4 * lou + 0.6 * shaders)))));
  const text = progress.building ? (progress.steps ? `Building the Strip… ${progress.step} of ${progress.steps} (${progress.shown}%)` : 'Building the Strip…') : `Loading the Strip… ${progress.shown}%`;
  el.textContent = progress.note || text;
  const fill = document.getElementById('title-bar-fill');
  if (fill) {
    fill.style.width = `${progress.shown}%`;
    fill.parentElement?.setAttribute('aria-valuenow', String(progress.shown));
  }
}

// ---------------------------------------------------------------- Lou's download
// Requested the moment this module runs, before the Strip is built: the browser keeps receiving it while the
// build keeps the page busy. (A worker would be no better: it can't even start until the page is free.)
class HttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

/** A dropped connection or a server hiccup gets two more tries (1.2 s, then 3.5 s later), saying so; a 404 doesn't. */
async function download(url: string): Promise<ArrayBuffer> {
  const waits = [0, 1200, 3500];
  let last: unknown;
  for (const ms of waits) {
    if (ms) {
      progress.note = 'The connection hiccuped. Trying again…';
      showProgress(true);
      await new Promise<void>((r) => setTimeout(r, ms));
    }
    try {
      progress.bytes = 0;
      const buf = await downloadOnce(url);
      progress.note = '';
      return buf;
    } catch (e) {
      last = e;
      if (e instanceof HttpError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) break;
    }
  }
  throw last;
}

async function downloadOnce(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url, { credentials: 'same-origin' });
  if (!r.ok) throw new HttpError(r.status);
  if (!r.body) return r.arrayBuffer();
  const reader = r.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.byteLength;
    progress.bytes = size;
    showProgress();
  }
  const out = new Uint8Array(size);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.byteLength;
  }
  return out.buffer;
}

const louBytes = download(louUrl);
let louArrived = false;
louBytes.then(
  () => (louArrived = true),
  () => {},
);
// Fetch and compile the Draco decoder now too, while the Strip builds.
const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG).preload();

// ---------------------------------------------------------------- the Strip's build, step by step
/** The browser's next turn with a frame drawn (a background tab draws none: do not wait on one for long). */
const nextPaint = () =>
  new Promise<void>((resolve) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      resolve();
    };
    requestAnimationFrame(() => setTimeout(go, 0));
    setTimeout(go, 100);
  });

/** The check (`?build=sync`, check builds only) can run the whole build in one piece, to compare it with the staged one. */
const oneGo = import.meta.env.MODE === 'check' && new URLSearchParams(location.search).get('build') === 'sync';
let turnAt = performance.now();
let turns = 0;

/**
 * A turn for the browser (a frame drawn) once 40 ms of work have gone by since the last one, so the title screen keeps moving through the
 * parts of the load that used to hold the page for seconds. Never in a hidden tab (timers there run once a second) or in the one-piece mode.
 * Nothing but plain code may run in a gap before `loadLou()` is called (main.ts): his parse draws from Math.random.
 */
export async function stageGap(): Promise<void> {
  if (oneGo || document.hidden || performance.now() - turnAt <= 40) return;
  turns++;
  await nextPaint();
  turnAt = performance.now();
}

/** One more step of the build, the part main.ts does after the Strip itself: counted on the bar and in the timeline (`build-step-21`…), then a turn. */
export async function tailStep(): Promise<void> {
  progress.step++;
  markStage(`tail-${progress.step}`);
  performance.mark(`build-step-${progress.step}`);
  showProgress(true);
  await stageGap();
}

/**
 * Runs the Strip's build (src/vegasWorld.ts, buildVegasStripSteps) one step at a time and gives the browser a turn between steps,
 * so the title screen draws its progress ("Building the Strip… 7 of 20 (31%)", the bar) instead of freezing for the 12 seconds
 * the build takes. The steps run in the same order with the same code as the one-piece build, so the world is the same. A turn is
 * taken only when 40 ms of work have gone by (several small steps share one, see {@link stageGap}). The build's last step is not the
 * end of the work: main.ts goes on with {@link tailStep}s until `warmWorld`. The title buttons stay disabled until "Ready"
 * (index.html; main.ts enables them with Ready).
 */
export async function buildInStages<T>(steps: Generator<BuildStep, T, void>): Promise<T> {
  let last: BuildStep | null = null;
  for (;;) {
    const r = steps.next();
    if (r.done) {
      if (last && last.k !== last.n) console.error(`The Strip's build reported ${last.k} of ${last.n} steps`);
      return r.value;
    }
    last = r.value;
    progress.step = last.k;
    progress.steps = last.n + TAIL_STEPS;
    markStage(`strip-${last.k}`);
    performance.mark(`build-step-${last.k}`);
    showProgress(true);
    await stageGap();
  }
}

/** Lou's glTF, parsed (Draco geometry decodes in workers, WebP textures decode off the main thread). */
export function loadLou(): Promise<GLTF> {
  return louBytes.then((buf) => {
    performance.mark('lou-downloaded');
    return new Promise<GLTF>((resolve, reject) => new GLTFLoader().setDRACOLoader(draco).parse(buf, '', resolve, reject));
  }).then(async (gltf) => {
    if (classicCoatUrl) await swapClassicCoat(gltf);
    return gltf;
  });
}

/** `?coat=classic` only: the old coat's texture goes on the fur material in place of the new one (same UV layout, same sampler settings). */
async function swapClassicCoat(gltf: GLTF): Promise<void> {
  try {
    const tex = await new THREE.TextureLoader().loadAsync(classicCoatUrl);
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const mat = m as THREE.MeshStandardMaterial;
        if (mat.name !== 'TabbyFur' || !mat.map) continue;
        const was = mat.map;
        tex.flipY = was.flipY; // glTF textures are not flipped
        tex.colorSpace = was.colorSpace;
        tex.wrapS = was.wrapS;
        tex.wrapT = was.wrapT;
        tex.anisotropy = was.anisotropy;
        tex.channel = was.channel;
        tex.needsUpdate = true;
        mat.map = tex;
        mat.needsUpdate = true;
      }
    });
  } catch (err) {
    console.warn('?coat=classic: could not load the old coat, keeping the new one', err);
  }
}

// ---------------------------------------------------------------- shaders
type ProgramLike = { isReady?: () => boolean };

/**
 * Compiles every material under `root` the way `target` will draw it (the bloom composer's render target, or
 * null for the screen: tone mapping and output colour space differ, so it must match or they'd compile twice).
 * Resolves when the GPU has them all ready. The compiling happens in the GPU process; asking whether a program
 * is ready can wait for everything queued before it, so the asking starts only once `askAfter` settles (Lou's
 * model parses on the main thread meanwhile).
 */
export async function warmShaders(renderer: THREE.WebGLRenderer, root: THREE.Object3D, camera: THREE.Camera, target: THREE.WebGLRenderTarget | null, scene?: THREE.Scene, askAfter: Promise<unknown> = Promise.resolve(), batch = 0): Promise<void> {
  const prev = renderer.getRenderTarget();
  const materials = new Set<THREE.Material>();
  // three r18x draws PCFSoftShadowMap as PCFShadowMap, switching on the first shadow render; switch now so
  // the shaders compiled here are the ones that frame uses (the shadow type is part of every lit shader).
  if (renderer.shadowMap.type === THREE.PCFSoftShadowMap) renderer.shadowMap.type = THREE.PCFShadowMap;
  // `batch`: hand the objects to the GPU that many at a time with a turn for the browser between (sending about 60 programs of 117,000
  // characters of GLSL in one go held the page for 2.5 s or more). Only for a stand-in parent whose children are the objects (inFirstFrame):
  // it holds one slice at a time (traversal only: their real parent stays as it is) and gets them all back. No new object is made, since
  // every one draws four numbers from Math.random for its UUID, and the check's pinned stream counts them.
  const all = root.children;
  const slices = batch > 0 && all.length > batch ? Math.ceil(all.length / batch) : 1;
  for (let i = 0; i < slices; i++) {
    try {
      renderer.setRenderTarget(target);
      if (slices > 1) root.children = all.slice(i * batch, (i + 1) * batch);
      for (const m of renderer.compile(root, camera, scene ?? (root as THREE.Scene))) materials.add(m);
    } catch (e) {
      console.warn('Shader warm-up skipped:', e);
      return;
    } finally {
      root.children = all;
      renderer.setRenderTarget(prev);
    }
    if (i < slices - 1) await stageGap();
  }
  // Many materials share one GPU program; wait on (and count progress in) programs.
  const programs = new Set<ProgramLike>();
  for (const m of materials) {
    const program = (renderer.properties.get(m) as { currentProgram?: ProgramLike }).currentProgram;
    if (program) programs.add(program);
  }
  progress.shaders += programs.size;
  const started = performance.now();
  await askAfter;
  await new Promise<void>((resolve) => {
    const check = () => {
      for (const p of programs) {
        if (!p.isReady || p.isReady()) {
          programs.delete(p);
          progress.shadersDone++;
        }
      }
      showProgress();
      // A driver that never reports "ready" can't hold the game hostage: draw anyway after 90 s.
      if (programs.size === 0 || performance.now() - started > 90000) resolve();
      else setTimeout(check, 16);
    };
    check();
  });
}

let worldWarmDone: () => void = () => {};
const worldWarm = new Promise<void>((r) => (worldWarmDone = r));
let louParsedDone: () => void = () => {};
const louParsed = new Promise<void>((r) => (louParsedDone = r));
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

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
function inFirstFrame(scene: THREE.Scene, camera: THREE.Camera, wholeWorld = false, sigs = new Set<string>()): THREE.Object3D {
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const picks: THREE.Object3D[] = [];
  const take = (o: THREE.Object3D, keep: (m: THREE.Material) => boolean): void => {
    const mat = (o as THREE.Mesh).material;
    const mats = Array.isArray(mat) ? mat : [mat];
    const fresh = mats.filter(keep).map((m) => programSig(o, m)).filter((s) => !sigs.has(s));
    if (!fresh.length) return;
    for (const s of fresh) sigs.add(s);
    picks.push(o);
  };
  // the whole world is what is switched off too: people, lit signs and far things are hidden until he is near
  const walk = (visit: (o: THREE.Object3D) => void) => (wholeWorld ? scene.traverse(visit) : scene.traverseVisible(visit));
  walk((o) => {
    const r = o as THREE.Mesh;
    const sprite = (o as THREE.Sprite).isSprite;
    if (!(r.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || sprite) || !r.material) return;
    if (!wholeWorld && o.frustumCulled && !(sprite ? frustum.intersectsSprite(o as THREE.Sprite) : frustum.intersectsObject(o))) return;
    take(o, () => true);
  });
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material) take(o, (m) => (m as THREE.MeshStandardMaterial).isMeshStandardMaterial && lateKind(m as THREE.MeshStandardMaterial));
  });
  const stand = new THREE.Group();
  stand.children = picks; // traversal only: their real parent stays as it is
  return stand;
}

/**
 * Loader step 3: start compiling the opening view's programs as soon as the Strip is built, while the rest of the setup (the crowd, the smoke,
 * Lou's download) goes on, instead of after it all. On a desktop only (`programKeys` in tier.ts says where); it changes no program, it only asks for
 * the same ones sooner: `warmWorld` below runs as it always did and finds them linked (three.js keeps a program per key). What had to be settled first:
 * the scene's point lights are 20 when the build ends and 21 when the opening view is drawn (the cigarette's ember is made after the build), and every
 * lit program is keyed on that count, so a stand-in of the same light is in the scene for this compile; the camera is at the pose the opening view
 * will have; the target is the one the composer will draw into. Measured on a real GPU (notes: loader-step1-experiment.md): without the stand-in none of
 * the early programs were reused. Everything is put back as it was, and nothing here may draw from `Math.random` (the check pins that stream
 * and counts every UUID): the objects made here (the stand-in, the render target, the gather group) get a generator of their own.
 *
 * `asked`: everything built so far instead of the opening view, except the kinds of program already in this set, and the shadows' shaders with it.
 * `?map=real` calls it again and again while the start area is built, so the GPU links while the page builds, not after it.
 */
export function warmEarly(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, keys: ProgramKeys, pose: OpeningPose, asked?: Set<string>): void {
  const random = Math.random;
  let seed = 0x2545f491;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const keepPosition = camera.position.clone();
  const keepQuaternion = camera.quaternion.clone();
  const prev = renderer.getRenderTarget();
  const lights: THREE.PointLight[] = [];
  let target: THREE.WebGLRenderTarget | null = null;
  try {
    for (let i = 0; i < keys.emberLights; i++) {
      const light = new THREE.PointLight(...EMBER_LIGHT);
      scene.add(light);
      lights.push(light);
    }
    camera.position.fromArray(pose.position);
    camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    if (renderer.shadowMap.type === THREE.PCFSoftShadowMap) renderer.shadowMap.type = THREE.PCFShadowMap; // as warmShaders does: the type is part of every lit program
    target = keys.offscreen ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) : null;
    renderer.setRenderTarget(target);
    const stand = inFirstFrame(scene, camera, !!asked, asked);
    if (stand.children.length) renderer.compile(stand, camera, scene);
    if (asked) shadowPrograms(renderer, scene, camera, [scene]);
    else performance.mark('early-compile');
  } catch (e) {
    console.warn('Early shader compile skipped:', e);
  } finally {
    renderer.setRenderTarget(prev);
    for (const light of lights) scene.remove(light);
    camera.position.copy(keepPosition);
    camera.quaternion.copy(keepQuaternion);
    target?.dispose();
    Math.random = random;
  }
}

/**
 * Starts linking what is drawn off to the side of the world: a scene of its own (the sky, a second and more by itself) and the materials of full-screen
 * passes. No walk through the world finds them, so the first frame asked for them one after another and waited for each.
 */
export function warmAside(renderer: THREE.WebGLRenderer, scene: THREE.Scene | null, camera: THREE.Camera, screens: Iterable<unknown> = []): void {
  const prev = renderer.getRenderTarget();
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }); // drawn off screen, all of them (a shader is written for a target or for the screen)
  withRandom(counterRandom(0x51de), () => {
    try {
      if (renderer.shadowMap.type === THREE.PCFSoftShadowMap) renderer.shadowMap.type = THREE.PCFShadowMap; // as in warmEarly
      renderer.setRenderTarget(target);
      if (scene) renderer.compile(scene, camera);
      for (const m of screens) if ((m as THREE.ShaderMaterial | null)?.isShaderMaterial) renderer.compile((new FullScreenQuad(m as THREE.ShaderMaterial) as unknown as { _mesh: THREE.Mesh })._mesh, camera);
    } catch (e) {
      console.warn('Early shader compile skipped:', e);
    } finally {
      renderer.setRenderTarget(prev);
      target.dispose();
    }
  });
}

/**
 * Warm the shaders of the Strip's opening view once it's built (call before the first frame). `wholeStart`: everything built so far, not just that
 * view, and its pictures too. The start area was built before the loader had a renderer, so whatever is left out here is linked and uploaded inside
 * the first draw that shows it, seconds of standing still once he walks or turns.
 */
export function warmWorld(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, target: THREE.WebGLRenderTarget | null, wholeStart = false): Promise<void> {
  performance.mark('strip-built');
  // The build is over (main.ts took all its steps, and has its listeners by now): the text turns to "Loading the Strip…".
  if (progress.step !== progress.steps) console.error(`The Strip's build took ${progress.step} of ${progress.steps} steps`);
  progress.building = false;
  showProgress(true);
  // A window resized during a gap reached no listener: say so once more, when main.ts has them (this runs at the end of its module, the timer after it).
  if (turns) setTimeout(() => window.dispatchEvent(new Event('resize')), 0);
  // Lou parses while the GPU compiles the Strip. If he's still downloading after 2.5 s (a slow link), don't
  // hold the Strip back for him; if he's here and parsing, give him up to 5 s more.
  const askAfter = Promise.race([louParsed, sleep(2500).then(() => (louArrived ? Promise.race([louParsed, sleep(5000)]) : undefined))]);
  warmShaders(renderer, inFirstFrame(scene, camera, wholeStart), camera, target, scene, askAfter, 6).then(async () => {
    performance.mark('strip-shaders-ready');
    if (wholeStart) {
      await uploadTextures(renderer, sceneTextures(scene), stageGap);
      performance.mark('strip-textures-ready');
      // and the shadows' shaders, and each shader's first use, which a district loaded later gets from the district host (streaming/firstUse.ts)
      const depth = withRandom(counterRandom(0x5d17), () => shadowPrograms(renderer, scene, camera, [scene]));
      const list = programsOf(renderer, [scene], depth);
      for (let until = performance.now() + 20000; list.length && performance.now() < until; ) {
        for (let i = list.length - 1; i >= 0; i--) if (list[i].isReady()) useOnce(list.splice(i, 1)[0]);
        await sleep(list.length ? 16 : 0);
      }
      performance.mark('strip-shaders-used');
    }
    worldWarmDone();
  });
  return worldWarm;
}

/** Warm Lou's own shaders, and wait for the Strip's: then the first frames can't stall. */
export function warmLou(renderer: THREE.WebGLRenderer, model: THREE.Object3D, camera: THREE.Camera, target: THREE.WebGLRenderTarget | null, scene: THREE.Scene): Promise<void> {
  performance.mark('lou-parsed');
  progress.louShadersKnown = true;
  louParsedDone();
  return Promise.all([worldWarm, warmShaders(renderer, model, camera, target, scene).then(() => performance.mark('lou-shaders-ready'))]).then(() => {});
}

// ---------------------------------------------------------------- done
let readyAt: number | null = null;

/** Call when the title screen says "Ready": stops the progress text and records the load time. */
export function loadingDone(): void {
  if (readyAt !== null) return;
  progress.done = true;
  markStage('ready');
  readyAt = performance.now() / 1000;
  performance.mark('game-ready');
  document.getElementById('title-screen')?.classList.add('is-ready');
}

/** Loading can't finish (Lou's model wouldn't download or parse): the progress text must stop overwriting the message. */
export function loadingFailed(): void {
  progress.done = true;
  markStage('failed'); // the card says what failed (and is reported as such): the next load is not "lost", and it did not reach Ready either
  document.getElementById('title-screen')?.classList.add('is-failed');
}

/** Seconds from the link to "Ready", or null while still loading. */
export function loadSeconds(): number | null {
  return readyAt;
}

/**
 * One object per GPU program of everything switched on in the world, in view or not: for the warm-up after "Ready" (src/carEnterWarm.ts), which links
 * what the opening view did not need (a far tower that comes into the picture when the camera turns, with the first car Lou takes) in the background.
 */
export function wholeWorldPicks(scene: THREE.Scene, camera: THREE.Camera): THREE.Object3D {
  return inFirstFrame(scene, camera, true);
}
