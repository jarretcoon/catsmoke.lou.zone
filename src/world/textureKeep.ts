import type * as THREE from 'three';

/*
 * A canvas texture keeps two copies of its picture: the canvas (CPU side, `width x height x 4` bytes) and the GPU's copy
 * three.js makes the first time the texture is drawn. After that upload the game does not read the canvas again, except
 * when the graphics context is lost and handed back (a driver reset, GPU memory pressure, a laptop switching cards): then
 * three.js uploads every texture again from its canvas.
 *
 * `releaseAfterUpload(tex, regen)` is the one place that policy lives. The texture says how to draw its picture again
 * (`regen`, which paints onto a blank canvas of the original size). three.js reads `texture.image` only to upload, so the
 * texture's `source.data` is a getter: a read marks the picture 'in use', and a second after the last read the canvas
 * shrinks to 1 x 1 (the browser frees the backing store). Any later read (a clone or a `needsUpdate` that uploads after the
 * release, a restored context) gets the picture drawn again first. The pixels the GPU holds are the ones that were uploaded.
 *
 * Only textures that are painted once and then only sampled opt in. A texture that is redrawn while the game runs (a
 * screen, an LED page, water, the sky) never calls this; an owner that draws into an opted-in canvas again calls
 * `reviveCanvas` first.
 */

type Regen = (canvas: HTMLCanvasElement) => void;

interface Group {
  readonly canvas: HTMLCanvasElement;
  readonly w: number;
  readonly h: number;
  readonly regen: Regen;
  /** Where it was opted in (check and dev builds: the call site). */
  readonly label: string;
  released: boolean;
  /** A worker is drawing it (src/paint): the canvas is blank and given back until the picture arrives, and a read before that draws it here. */
  pending: boolean;
  /** `verifyRegen` has drawn it again and compared. */
  verified: boolean;
  /** When three.js last read the picture (an upload is happening, or just did). */
  readAt: number;
  queued: boolean;
}

/** After the last read, wait this long before releasing: the textures of one view upload over a few frames. */
const GRACE_MS = 1500;

const groups = new Map<HTMLCanvasElement, Group>();
const bySource = new WeakMap<object, Group>();
const candidates: Group[] = [];
const stats = { released: 0, revived: 0, restored: 0, worstSlice: 0, reviveMs: 0, worstRevive: 0 };
/** Check and dev builds: what drawing pictures again cost, by where they were opted in. */
const reviveBy = new Map<string, { n: number; ms: number; max: number }>();
const timed = import.meta.env.DEV || import.meta.env.MODE === 'check';
let enabled = !/[?&]nokeep\b/.test(typeof location === 'undefined' ? '' : location.search);

/** Turn the policy off (the A/B measurement, `?nokeep`): every canvas stays as drawn. */
export function setKeepEnabled(on: boolean): void {
  enabled = on;
}

// the game's own clock is pinned in the check build (freezeSim): the one taken when this module loads is the real one
const realNow = performance.now.bind(performance);
const now = (): number => realNow();

function mark(g: Group, t: number): void {
  g.readAt = t;
  if (!g.queued) {
    g.queued = true;
    candidates.push(g);
  }
}

function release(g: Group): void {
  g.canvas.width = 1;
  g.canvas.height = 1;
  g.released = true;
  stats.released++;
}

/** Give a released canvas its picture back. */
function revive(g: Group): void {
  if (!g.released) return;
  g.pending = false; // read before the worker's picture came: drawn here, the worker's is dropped when it arrives
  g.canvas.width = g.w;
  g.canvas.height = g.h;
  g.released = false;
  const t0 = realNow();
  g.regen(g.canvas);
  const ms = realNow() - t0;
  stats.revived++;
  stats.reviveMs += ms;
  if (ms > stats.worstRevive) stats.worstRevive = ms;
  if (timed) {
    const k = g.label.split(' @ ')[0];
    const r = reviveBy.get(k) ?? { n: 0, ms: 0, max: 0 };
    r.n++;
    r.ms += ms;
    if (ms > r.max) r.max = ms;
    reviveBy.set(k, r);
  }
}

/**
 * Opt `tex` in: once the GPU has it (and has not asked for it for a second), its canvas shrinks to 1 x 1, and the picture is
 * drawn again by `regen` if anything reads it later. `regen` paints onto a blank canvas of the original size (a fresh context
 * state: set the scale again). Clones of `tex` share its source, so they are covered too.
 */
export function releaseAfterUpload<T extends THREE.CanvasTexture>(tex: T, regen: Regen, name = ''): T {
  const src = tex.source as unknown as { data: HTMLCanvasElement };
  const canvas = src.data;
  let g = groups.get(canvas);
  if (!g) {
    const label = import.meta.env.DEV || import.meta.env.MODE === 'check' ? `${name} @ ${(new Error().stack ?? '').split('\n').slice(2, 6).map((l) => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+/, '(')).join(' < ')}` : '';
    g = { canvas, w: canvas.width, h: canvas.height, regen, label, released: false, pending: false, verified: false, readAt: 0, queued: false };
    groups.set(canvas, g);
  }
  if (bySource.has(src)) return tex;
  const grp = g;
  bySource.set(src, grp);
  Object.defineProperty(src, 'data', {
    configurable: true,
    get() {
      if (grp.released) revive(grp);
      mark(grp, now());
      return grp.canvas;
    },
    set(v: HTMLCanvasElement) {
      // someone put another image in: the texture is not ours any more
      Object.defineProperty(src, 'data', { value: v, writable: true, configurable: true, enumerable: true });
    },
  });
  return tex;
}

/**
 * A worker is going to draw this opted-in picture (src/paint/offload.ts): its canvas is given back now, and `arrive` draws what the
 * worker made. False if the texture is not opted in or is already given back (then nothing is handed over).
 */
export function handOff(tex: THREE.CanvasTexture): boolean {
  const g = bySource.get(tex.source);
  if (!g || g.released) return false;
  release(g);
  g.pending = true;
  return true;
}

/** The worker's picture for a handed-over texture: drawn into its canvas unless the page drew it first (a read), then it is dropped. */
export function arrive(tex: THREE.CanvasTexture, bitmap: ImageBitmap): boolean {
  const g = bySource.get(tex.source);
  if (!g || !g.pending) return false;
  g.pending = false;
  g.canvas.width = g.w;
  g.canvas.height = g.h;
  g.canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
  g.released = false;
  return true;
}

/**
 * For a module whose texture functions are `canvas()` ... paint from seeds ... `finish()`: the painting runs again, unchanged, to give a
 * canvas its picture back. The module's `canvas()` takes `rp.take() ?? document.createElement('canvas')` and its `finish()` returns
 * early while `rp.repainting` (no texture is made then, so nothing draws from Math.random); `rp.kept(() => someTexture(...), name)`
 * opts the made texture in. Only for functions that make exactly one canvas and paint it from fixed seeds.
 */
export function repainter(): {
  take(): HTMLCanvasElement | null;
  readonly repainting: boolean;
  /** True while `kept(..., true)` runs `make`: a worker draws the picture, so `make` makes the canvas and the texture and does not draw. */
  readonly deferred: boolean;
  kept<T extends THREE.CanvasTexture>(make: () => T, name: string, deferred?: boolean): T;
} {
  let into: HTMLCanvasElement | null = null;
  let on = false;
  let deferring = false;
  return {
    take() {
      const c = into;
      into = null;
      return c;
    },
    get repainting() {
      return on;
    },
    get deferred() {
      return deferring;
    },
    kept(make, name, deferred = false) {
      deferring = deferred;
      let tex: ReturnType<typeof make>;
      try {
        tex = make();
      } finally {
        deferring = false;
      }
      return releaseAfterUpload(tex, (cv) => {
        into = cv;
        on = true;
        try {
          make();
        } finally {
          into = null;
          on = false;
        }
      }, name);
    },
  };
}

/**
 * Check and dev builds (the lost-context test): every picture back at full size and kept that way, or every picture given back right now
 * (and the policy on again). The test restores a lost context once with everything held and once with everything released, and compares.
 */
export function holdAll(held: boolean): void {
  enabled = held;
  for (const g of groups.values()) {
    if (held) {
      if (!g.released) release(g);
    } else revive(g);
    g.queued = false;
  }
  candidates.length = 0;
}

/** The owner of this texture's canvas is about to draw into it again: bring the picture back first (it is given back again after the next upload). */
export function reviveCanvas(tex: THREE.Texture): void {
  const g = bySource.get(tex.source);
  if (g) revive(g);
}

/** Once a frame (cheap): release the canvases three.js has not read for a second. */
export function sweepKeep(): void {
  if (!enabled || !candidates.length) return;
  const t = now();
  let w = 0;
  for (let i = 0; i < candidates.length; i++) {
    const g = candidates[i];
    if (t - g.readAt < GRACE_MS) candidates[w++] = g;
    else {
      g.queued = false;
      if (!g.released) release(g);
    }
  }
  candidates.length = w;
}

// ---------------------------------------------------------------- a lost graphics context
const restoreQueue: Group[] = [];
const restored: Group[] = [];

/** The graphics context came back: every released picture is drawn again (in slices, `pumpRestore`) before the next upload needs it. */
export function contextRestored(): void {
  restoreQueue.length = 0;
  for (const g of groups.values()) if (g.released) restoreQueue.push(g);
}

/** True while pictures are still being drawn back: the caller skips rendering so three.js does not upload a 1 x 1 canvas. */
export function restoreBusy(): boolean {
  return restoreQueue.length > 0;
}

/** Draw back the pictures a restored context needs, at most `budgetMs` of work per call (call it once a frame). */
export function pumpRestore(budgetMs = 4): void {
  if (!restoreQueue.length) return;
  const t0 = now();
  while (restoreQueue.length && now() - t0 < budgetMs) {
    const g = restoreQueue.shift()!;
    revive(g);
    restored.push(g);
    stats.restored++;
  }
  stats.worstSlice = Math.max(stats.worstSlice, now() - t0);
  if (!restoreQueue.length) {
    // all back: the ones three.js uploads in the next frames stay as long as they are read; the rest shrink again after the grace
    const t = now();
    for (const g of restored) mark(g, t);
    restored.length = 0;
  }
}

// ---------------------------------------------------------------- what is held (check build counters)
/** Check and dev builds: zero the cost counters (the probe starts counting once the game is up), and read them by where the picture was opted in. */
export function resetReviveStats(): void {
  stats.reviveMs = 0;
  stats.worstRevive = 0;
  stats.revived = 0;
  reviveBy.clear();
}

export function reviveReport(): Array<{ label: string; n: number; totalMs: number; maxMs: number }> {
  return [...reviveBy.entries()].map(([label, r]) => ({ label, n: r.n, totalMs: +r.ms.toFixed(1), maxMs: +r.max.toFixed(1) })).sort((a, b) => b.totalMs - a.totalMs);
}

export function textureStats(): { groups: number; released: number; live: number; liveMB: number; releasedMB: number; revived: number; restored: number; queued: number; worstSliceMs: number; reviveMs: number; worstReviveMs: number } {
  let live = 0;
  let liveMB = 0;
  let releasedN = 0;
  let releasedMB = 0;
  for (const g of groups.values()) {
    const mb = (g.w * g.h * 4) / 1048576;
    if (g.released) {
      releasedN++;
      releasedMB += mb;
    } else {
      live++;
      liveMB += mb;
    }
  }
  return { groups: groups.size, released: releasedN, live, liveMB: +liveMB.toFixed(1), releasedMB: +releasedMB.toFixed(1), revived: stats.revived, restored: stats.restored, queued: restoreQueue.length, worstSliceMs: +stats.worstSlice.toFixed(1), reviveMs: +stats.reviveMs.toFixed(1), worstReviveMs: +stats.worstRevive.toFixed(1) };
}

/** How two drawings of one canvas differ: every pixel that is not identical, and the ones where some channel is more than `LOUD` levels apart. */
interface Delta {
  diff: number;
  loud: number;
  maxDelta: number;
  box: [number, number, number, number];
}

const LOUD = 8;

function compare(a: Uint8ClampedArray, b: Uint8ClampedArray, w: number, h: number): Delta {
  const out: Delta = { diff: 0, loud: 0, maxDelta: 0, box: [w, h, -1, -1] };
  const n = w * h;
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2] && a[i + 3] === b[i + 3]) continue;
    out.diff++;
    const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]));
    if (d > out.maxDelta) out.maxDelta = d;
    if (d <= LOUD) continue;
    out.loud++;
    const x = p % w;
    const y = (p / w) | 0;
    if (x < out.box[0]) out.box[0] = x;
    if (y < out.box[1]) out.box[1] = y;
    if (x > out.box[2]) out.box[2] = x;
    if (y > out.box[3]) out.box[3] = y;
  }
  return out;
}

/**
 * Check build: does every opted-in picture come back as it was drawn? Each live canvas is copied, released, drawn again by its
 * `regen` and compared; a released one (no original left) is drawn twice and the two compared (the ones an earlier call checked are skipped). The browser may rasterise a canvas
 * on the GPU for one drawing and in software for the next, so a gradient can differ by a level or two and an edge of text by a few
 * more: only pixels more than `LOUD` levels apart count as a difference. Returns the pictures that differ.
 */
export function verifyRegen(): {
  checked: number;
  live: number;
  releasedChecked: number;
  minor: Array<{ label: string; diffPixels: number; maxDelta: number }>;
  bad: Array<{ label: string; w: number; h: number; diffPixels: number; loud: number; maxDelta: number; again: number; box: [number, number, number, number] }>;
} {
  const bad: Array<{ label: string; w: number; h: number; diffPixels: number; loud: number; maxDelta: number; again: number; box: [number, number, number, number] }> = [];
  const minor: Array<{ label: string; diffPixels: number; maxDelta: number }> = [];
  const grab = (c: HTMLCanvasElement): Uint8ClampedArray => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let live = 0;
  let releasedChecked = 0;
  let checked = 0;
  for (const g of groups.values()) {
    if (g.verified) continue; // an earlier call did it
    g.verified = true;
    checked++;
    let a: Uint8ClampedArray;
    if (g.released) {
      revive(g);
      a = grab(g.canvas);
      releasedChecked++;
    } else {
      a = grab(g.canvas);
      live++;
    }
    release(g);
    revive(g);
    const b = grab(g.canvas);
    const d = compare(a, b, g.w, g.h);
    if (d.loud > Math.ceil(g.w * g.h * 2e-5)) {
      // draw it a third time: if the second and third differ, the painter is not deterministic; if they match, the first drawing was different (fonts, order, state)
      release(g);
      revive(g);
      const again = compare(b, grab(g.canvas), g.w, g.h).loud;
      bad.push({ label: g.label, w: g.w, h: g.h, diffPixels: d.diff, loud: d.loud, maxDelta: d.maxDelta, again, box: d.box });
    } else if (d.diff) minor.push({ label: g.label, diffPixels: d.diff, maxDelta: d.maxDelta });
    release(g);
  }
  return { checked, live, releasedChecked, minor, bad };
}
