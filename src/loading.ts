import * as THREE from 'three';
import { DRACO_GLTF_CONFIG, DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { type GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { diag, markStage } from './fatal';
import { sweepKeep } from './world/textureKeep';
import type { BuildStep } from './vegasWorld';

// Getting from the link to "Ready" fast. Everything here starts the moment the game's code runs, before the
// Strip is built: Lou's model (a lighter one on phones) and the Draco decoder start downloading. Once the
// Strip is built, the shaders of the opening view compile in the GPU process while Lou's model is parsed,
// instead of one after the other inside the first frame, and the title screen shows progress.

/** Set by vite.config.ts: Lou's models with content-hashed URLs (relative to BASE_URL) and their sizes. */
declare const __LOU_MODELS__: Record<'full' | 'lite', { url: string; bytes: number }>;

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
  () => {
    louArrived = true;
    diag('done', 'lou-download');
  },
  () => {},
);
// Fetch and compile the Draco decoder now too, while the Strip builds.
diag('start', 'draco-preload');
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
  sweepKeep(); // phones: the pictures the last step painted go back before the next step paints more (textureKeep.ts, setEagerKeep)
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
    diag('start', 'lou-parse', `${buf.byteLength} bytes`);
    return new Promise<GLTF>((resolve, reject) =>
      new GLTFLoader().setDRACOLoader(draco).parse(
        buf,
        '',
        (g) => {
          diag('done', 'lou-parse');
          resolve(g);
        },
        (e) => {
          diag('fail', 'lou-parse', e instanceof Error ? e.message : String(e));
          reject(e);
        },
      ),
    );
  });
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
  // Test builds (the iPhone crash hunt): `?warm=off` skips the warm-up, `?serial=1` waits for each slice's programs before the next, `?batch=N` sets the slice size;
  // with `?trace=1` the slices are one object each and every one is named in the trace before it compiles.
  const dq = new URLSearchParams(location.search);
  const traced = !!window.__catDiag;
  const forLou = batch === 0;
  if (dq.get('warm') === 'off') {
    diag('info', forLou ? 'warm-lou-skipped' : 'warm-skipped', '?warm=off');
    return;
  }
  if (traced && !forLou) batch = Number(dq.get('batch')) > 0 ? Number(dq.get('batch')) : 1;
  const serial = dq.get('serial') === '1';
  // three r18x draws PCFSoftShadowMap as PCFShadowMap, switching on the first shadow render; switch now so
  // the shaders compiled here are the ones that frame uses (the shadow type is part of every lit shader).
  if (renderer.shadowMap.type === THREE.PCFSoftShadowMap) renderer.shadowMap.type = THREE.PCFShadowMap;
  // `batch`: hand the objects to the GPU that many at a time with a turn for the browser between (sending about 60 programs of 117,000
  // characters of GLSL in one go held the page for 2.5 s or more). Only for a stand-in parent whose children are the objects (inFirstFrame):
  // it holds one slice at a time (traversal only: their real parent stays as it is) and gets them all back. No new object is made, since
  // every one draws four numbers from Math.random for its UUID, and the check's pinned stream counts them.
  const all = root.children;
  const slices = batch > 0 && all.length > batch ? Math.ceil(all.length / batch) : 1;
  const label = (i: number): string => (forLou ? 'compile-lou' : `compile-${i + 1}/${slices}`);
  for (let i = 0; i < slices; i++) {
    const sliceMats = new Set<THREE.Material>();
    try {
      renderer.setRenderTarget(target);
      if (slices > 1) root.children = all.slice(i * batch, (i + 1) * batch);
      if (traced) diag('start', label(i), kindsOf(root.children));
      for (const m of renderer.compile(root, camera, scene ?? (root as THREE.Scene))) {
        materials.add(m);
        sliceMats.add(m);
      }
      if (traced) diag('done', label(i), `${renderer.info.programs?.length ?? '?'} programs so far`, renderer.info.programs?.length ?? 0);
    } catch (e) {
      console.warn('Shader warm-up skipped:', e);
      diag('fail', label(i), e instanceof Error ? e.message : String(e));
      return;
    } finally {
      root.children = all;
      renderer.setRenderTarget(prev);
    }
    if (serial) await settle(renderer, sliceMats, `settle-${label(i)}`);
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
  const total = programs.size;
  let lastNote = 0;
  diag('start', forLou ? 'lou-wait' : 'ask-wait', `${total} programs to wait for`);
  await askAfter;
  diag('done', forLou ? 'lou-wait' : 'ask-wait');
  await new Promise<void>((resolve) => {
    const check = () => {
      if (traced && performance.now() - lastNote > 500) {
        lastNote = performance.now();
        diag('info', forLou ? 'lou-poll' : 'poll', `${programs.size} of ${total} programs not ready yet, ${Math.round(performance.now() - started)} ms`, programs.size);
      }
      for (const p of programs) {
        if (!p.isReady || p.isReady()) {
          programs.delete(p);
          progress.shadersDone++;
        }
      }
      showProgress();
      // A driver that never reports "ready" can't hold the game hostage: draw anyway after 90 s.
      if (programs.size === 0 || performance.now() - started > 90000) {
        diag('done', forLou ? 'lou-programs-ready' : 'programs-ready', `${programs.size} left after ${Math.round(performance.now() - started)} ms`);
        resolve();
      } else setTimeout(check, 16);
    };
    check();
  });
}

/** The trace's short name for what an object draws with (kind, flags): "MeshStandardMaterial+at+ds+map road-12". */
function kindsOf(objs: THREE.Object3D[]): string {
  return objs
    .map((o) => {
      const mm = (o as THREE.Mesh).material;
      const m = (Array.isArray(mm) ? mm[0] : mm) as (THREE.Material & { map?: unknown; vertexColors?: boolean; customProgramCacheKey?: () => string }) | undefined;
      const O = o as unknown as Record<string, unknown>;
      const flags = m
        ? [m.type, m.alphaTest > 0 ? 'at' : '', m.side === THREE.DoubleSide ? 'ds' : '', m.transparent ? 'tr' : '', m.vertexColors ? 'vc' : '', m.map ? 'map' : '', m.customProgramCacheKey && m.customProgramCacheKey().length > 100 ? 'custom' : '', O.isInstancedMesh ? 'inst' : '', O.isSkinnedMesh ? 'skin' : '', O.receiveShadow ? 'rs' : '']
        : [o.type];
      return `${flags.filter(Boolean).join('+')} ${o.name.slice(0, 18)}`.trim();
    })
    .join(' | ')
    .slice(0, 700);
}

/** `?serial=1`: wait until the programs of one slice are linked (at most 20 s) before the next slice goes to the GPU, naming how long each took. */
async function settle(renderer: THREE.WebGLRenderer, mats: Set<THREE.Material>, name: string): Promise<void> {
  const programs: ProgramLike[] = [];
  for (const m of mats) {
    const p = (renderer.properties.get(m) as { currentProgram?: ProgramLike }).currentProgram;
    if (p && !programs.includes(p)) programs.push(p);
  }
  const t0 = performance.now();
  diag('start', name, `${programs.length} programs`);
  while (programs.some((p) => p.isReady && !p.isReady()) && performance.now() - t0 < 20000) await sleep(8);
  diag('done', name, `${Math.round(performance.now() - t0)} ms`, Math.round(performance.now() - t0));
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
function inFirstFrame(scene: THREE.Scene, camera: THREE.Camera): THREE.Object3D {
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
    if (o.frustumCulled && !(sprite ? frustum.intersectsSprite(o as THREE.Sprite) : frustum.intersectsObject(o))) return;
    take(o, () => true);
  });
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material) take(o, (m) => (m as THREE.MeshStandardMaterial).isMeshStandardMaterial && lateKind(m as THREE.MeshStandardMaterial));
  });
  const stand = new THREE.Group();
  stand.children = picks; // traversal only: their real parent stays as it is
  return stand;
}

/** Warm the shaders of the Strip's opening view once it's built (call before the first frame). */
export function warmWorld(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, target: THREE.WebGLRenderTarget | null): Promise<void> {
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
  warmShaders(renderer, inFirstFrame(scene, camera), camera, target, scene, askAfter, 6).then(() => {
    performance.mark('strip-shaders-ready');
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
  markStage('ready'); // the card says what failed: the next load is not "lost"
  document.getElementById('title-screen')?.classList.add('is-failed');
}

/** Seconds from the link to "Ready", or null while still loading. */
export function loadSeconds(): number | null {
  return readyAt;
}
