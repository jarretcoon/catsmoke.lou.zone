/**
 * Check and dev builds (`__game.paintVerify`): is a picture the worker draws the one the page draws? Every job the load posted is drawn
 * again by a fresh worker and by the page (same painter, same data) and the two are compared pixel by pixel. Text is where they could part:
 * a worker finds its fonts on its own (`system-ui`, Georgia), so a machine where it picks another one shows up here as a loud difference
 * across the sign atlas. A few anti-aliasing pixels may differ (the same allowance as textureKeep.ts's `verifyRegen`); more is a failure.
 */
import { postedJobs } from './client.ts';
import { runJob, sizesOf, type PaintJob } from './painters.ts';

const LOUD = 8;

interface Result {
  label: string;
  w: number;
  h: number;
  diffPixels: number;
  loud: number;
  maxDelta: number;
}

const labelOf = (job: PaintJob, i: number): string => (job.painter === 'signs' ? 'sign atlas' : `facade ${job.spec.wall}/${job.spec.cols}x${job.spec.rows}/${job.spec.style ?? 0}/${job.spec.seed ?? 7} ${i ? 'lit rooms' : 'albedo'}`);

function grab(c: HTMLCanvasElement): Uint8ClampedArray {
  return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
}

export async function paintVerify(extra: PaintJob[] = []): Promise<{ checked: number; bad: Result[]; worst: Result | null }> {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const ask = (job: PaintJob): Promise<ImageBitmap[]> =>
    new Promise((resolve, reject) => {
      worker.onmessage = (e: MessageEvent<{ bitmaps?: ImageBitmap[]; error?: string }>) => (e.data.bitmaps ? resolve(e.data.bitmaps) : reject(new Error(e.data.error)));
      worker.onerror = (e) => reject(new Error(e.message));
      worker.postMessage({ id: 0, job });
    });
  const bad: Result[] = [];
  let worst: Result | null = null;
  let checked = 0;
  const seen = new Set<string>();
  for (const job of [...postedJobs, ...extra]) {
    const key = JSON.stringify(job);
    if (seen.has(key)) continue;
    seen.add(key);
    const sizes = sizesOf(job);
    // the page's own drawing, as texture code does it: a canvas of size x detail, the context scaled by it
    const mine = sizes.map(([w, h]) => {
      const c = document.createElement('canvas');
      c.width = Math.round(w * job.detail);
      c.height = Math.round(h * job.detail);
      return c;
    });
    const ctxs = mine.map((c, i) => {
      const x = c.getContext('2d')!;
      if (job.detail !== 1) x.scale(c.width / sizes[i][0], c.height / sizes[i][1]);
      return x;
    });
    runJob(job, ctxs);
    const theirs = await ask(job);
    theirs.forEach((b, i) => {
      const t = document.createElement('canvas');
      t.width = b.width;
      t.height = b.height;
      t.getContext('2d')!.drawImage(b, 0, 0);
      b.close();
      const a = grab(mine[i]);
      const c = grab(t);
      let diff = 0;
      let loud = 0;
      let maxDelta = 0;
      for (let p = 0; p < a.length; p += 4) {
        const d = Math.max(Math.abs(a[p] - c[p]), Math.abs(a[p + 1] - c[p + 1]), Math.abs(a[p + 2] - c[p + 2]), Math.abs(a[p + 3] - c[p + 3]));
        if (!d) continue;
        diff++;
        if (d > maxDelta) maxDelta = d;
        if (d > LOUD) loud++;
      }
      checked++;
      const r: Result = { label: labelOf(job, i), w: t.width, h: t.height, diffPixels: diff, loud, maxDelta };
      if (!worst || loud > worst.loud || (loud === worst.loud && diff > worst.diffPixels)) worst = r;
      if (loud > Math.ceil(t.width * t.height * 2e-5)) bad.push(r);
    });
  }
  worker.terminate();
  return { checked, bad, worst };
}
