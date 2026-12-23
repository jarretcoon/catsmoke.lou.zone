// Pictures painted while a district builds live in ordinary memory, not on the graphics card. The far view packs them into one sheet
// (farBatch.ts), and reading one back from the card waits for everything the card still has queued: 50 to 240 ms of standing still,
// a district (measured on a real drive, 12-23). A canvas keeps the first context it is asked for, so only that first call matters.
let painting = 0;
let installed = false;

function install(): void {
  installed = true;
  const own = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, options?: unknown) => RenderingContext | null;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, options?: object) {
    return own.call(this, kind, painting > 0 && kind === '2d' ? { willReadFrequently: true, ...options } : options);
  } as typeof HTMLCanvasElement.prototype.getContext;
}

/** Runs `work`; every canvas first drawn on during it is a plain one. */
export function onPlainCanvas<T>(work: () => T): T {
  if (!installed && typeof HTMLCanvasElement !== 'undefined') install();
  painting++;
  try {
    return work();
  } finally {
    painting--;
  }
}
