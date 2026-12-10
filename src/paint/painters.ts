// The paint jobs a worker can run (paint/worker.ts), and the same drawing for the page to run itself when no worker is used.
//
// A job is plain data: which painter, the texture detail (1, or 2 on Ultra: the picture is drawn at that many times its size, in the
// painter's own units) and whatever the painter needs (a facade spec). A painter draws one or more pictures from that and nothing
// else, so the page and the worker draw the same pixels (checks/unit/paint.test.mjs holds the files to that; `paintVerify` in
// the check build compares a worker's picture with the page's, text and all).
//
// To add one: write the drawing as `(ctx...) => void` in its own file here, add it to PaintJob, `sizesOf` and `runJob`.
import { paintFacade, type FacadeSpec } from './facade.ts';
import { ATLAS, paintSigns } from './signs.ts';
import type { Ctx2D } from './types.ts';

export type PaintJob = { painter: 'signs'; detail: number } | { painter: 'facade'; detail: number; spec: FacadeSpec };

/** The albedo and lit-rooms pictures of a tower skin, in painter units. */
export const FACADE_S = 512;
export const FACADE_ES = 256;

/** The pictures a job draws, in painter units (width, height), in the order `runJob` takes its contexts. */
export function sizesOf(job: PaintJob): Array<[number, number]> {
  return job.painter === 'signs' ? [[ATLAS, ATLAS]] : [[FACADE_S, FACADE_S], [FACADE_ES, FACADE_ES]];
}

/** Draw a job onto contexts that are sized for `sizesOf` x detail and already scaled by it. */
export function runJob(job: PaintJob, ctxs: Ctx2D[]): void {
  if (job.painter === 'signs') paintSigns(ctxs[0]);
  else paintFacade(job.spec, FACADE_S, FACADE_ES, ctxs[0], ctxs[1]);
}
