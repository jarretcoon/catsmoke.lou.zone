/**
 * The page's side of the paint worker (paint/worker.ts): post a job, get ImageBitmaps back. Shared infrastructure for any picture
 * that is "drawn once from data": a painter in painters.ts, a call to `startPaint`, and `offloadPictures` (paint/offload.ts) to hand a
 * texture's picture over.
 *
 * Desktop only, and only while the Strip is loading: main.ts turns it on (`enablePaintWorker`) for a desktop, and the loader closes it
 * (`finishPainting`) when the build is over, so a texture made later is drawn on the page as before. Anything that goes wrong (no worker,
 * no OffscreenCanvas, an error in the worker, too slow) leaves the picture to the page, which draws it when it is first read.
 */
import type { PaintJob } from './painters.ts';

interface Pending {
  done: (bitmaps: ImageBitmap[]) => void;
  fail: () => void;
}

let enabled = false;
let closed = false;
let broken = false;
let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();
let wake: (() => void) | null = null;

/** Check and dev builds read these (`__game.paintStats`): what the worker did and what it cost the page. */
export const paintStats = { jobs: 0, workerMs: 0, pageMs: 0, failed: 0, waitedMs: 0, abandoned: 0, pageDraws: 0, pageDrawMs: 0 };
/** Check and dev builds: every job posted (`paintVerify` draws each one on the page too and compares). */
export const postedJobs: PaintJob[] = [];
const keepJobs = import.meta.env.DEV || import.meta.env.MODE === 'check';

/** A picture drawn on this thread (no worker, or a phone): check and dev builds count how long the page spent in the drawing calls (not the canvas's raster, which comes after). */
export function drawOnPage(draw: () => void): void {
  if (!keepJobs) return draw();
  const t0 = performance.now();
  draw();
  paintStats.pageDrawMs += performance.now() - t0;
  paintStats.pageDraws++;
}

/** Main.ts: a desktop turns the worker on (a phone or tablet never does); `?paint=main` keeps everything on the page for the A/B. */
export function enablePaintWorker(on: boolean): void {
  enabled = on;
}

export function paintWorkerOpen(): boolean {
  return enabled && !closed && !broken && typeof Worker === 'function' && typeof OffscreenCanvas === 'function';
}

function spawn(): Worker | null {
  if (worker) return worker;
  try {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ id: number; bitmaps?: ImageBitmap[]; ms?: number; error?: string }>) => {
      const t0 = performance.now();
      const { id, bitmaps, ms, error } = e.data;
      const p = pending.get(id);
      pending.delete(id);
      if (p) {
        if (bitmaps) {
          paintStats.workerMs += ms ?? 0;
          p.done(bitmaps);
        } else {
          paintStats.failed++;
          console.warn(`paint worker: ${error}`);
          p.fail();
        }
      } else bitmaps?.forEach((b) => b.close());
      paintStats.pageMs += performance.now() - t0;
      if (!pending.size && wake) wake();
    };
    w.onerror = (e) => {
      console.warn(`paint worker: ${e.message}`);
      broken = true;
      paintStats.failed += pending.size;
      for (const p of pending.values()) p.fail();
      pending.clear();
      if (wake) wake();
    };
    worker = w;
    return w;
  } catch {
    broken = true;
    return null;
  }
}

/** Post a job. `done` gets the pictures (the page owns them: draw them somewhere and `close()` each); `fail` runs if the worker cannot make them. False: no worker, the caller draws it. */
export function startPaint(job: PaintJob, done: (bitmaps: ImageBitmap[]) => void, fail: () => void): boolean {
  if (!paintWorkerOpen()) return false;
  const w = spawn();
  if (!w) return false;
  const id = nextId++;
  pending.set(id, { done, fail });
  paintStats.jobs++;
  if (keepJobs) postedJobs.push(job);
  w.postMessage({ id, job });
  return true;
}

/**
 * The build is over: no more jobs, and wait (at most `maxMs`) for the ones in flight, so nothing is drawn after the first frame.
 * A job still out after that is dropped: its picture is drawn on the page when it is first read. Then the worker stops.
 */
export async function finishPainting(maxMs = 10000): Promise<void> {
  closed = true;
  if (pending.size) {
    const t0 = performance.now();
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, maxMs);
      wake = () => {
        clearTimeout(timer);
        resolve();
      };
    });
    wake = null;
    paintStats.waitedMs = performance.now() - t0;
    for (const p of pending.values()) {
      paintStats.abandoned++;
      p.fail();
    }
    pending.clear();
  }
  worker?.terminate();
  worker = null;
}
