/**
 * Draws pictures off the main thread (src/paint/client.ts asks): the sign atlas and the tower skins are hundreds of
 * canvas calls each, and the main thread was blocked in them (drawing, font making, the canvas's raster) all through the build.
 * The pictures come back as ImageBitmaps (moved, not copied).
 */
import { runJob, sizesOf, type PaintJob } from './painters.ts';

const post = self as unknown as { postMessage(message: unknown, options: { transfer: Transferable[] }): void };

self.onmessage = (e: MessageEvent<{ id: number; job: PaintJob }>) => {
  const { id, job } = e.data;
  const t0 = performance.now();
  try {
    const sizes = sizesOf(job);
    const canvases = sizes.map(([w, h]) => new OffscreenCanvas(Math.round(w * job.detail), Math.round(h * job.detail)));
    const ctxs = canvases.map((c, i) => {
      const ctx = c.getContext('2d')!;
      if (job.detail !== 1) ctx.scale(c.width / sizes[i][0], c.height / sizes[i][1]); // as the page's own canvas() does
      return ctx;
    });
    runJob(job, ctxs);
    const bitmaps = canvases.map((c) => c.transferToImageBitmap());
    post.postMessage({ id, bitmaps, ms: performance.now() - t0 }, { transfer: bitmaps });
  } catch (err) {
    post.postMessage({ id, error: String(err) }, { transfer: [] });
  }
};
