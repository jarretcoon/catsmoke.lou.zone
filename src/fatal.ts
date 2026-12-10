/**
 * "The game can't start" and "the game started" reports for public/boot.js, which owns the card (#fatal) and the
 * handlers for files that fail to download. This is the game's side of it: main.ts and loading.ts call showFatal
 * with what went wrong, and markAlive once the page is up (after that, a stray error is only logged).
 */
export type FatalKind = 'files' | 'webgl' | 'model' | 'crash';

declare global {
  interface Window {
    __showFatal?: (kind: FatalKind, detail?: string) => void;
    __catAlive?: boolean;
    /** public/boot.js: send an anonymous crash report (README "Crash reports"). */
    __catReport?: (kind: 'frame', err: unknown) => void;
    /** public/boot.js: keeps the loading stage reached, so the next load can say where a page that was killed stopped. */
    __catStage?: (name: string) => void;
    /** public/boot.js, `?trace=1` on a preview address only: the finer step-by-step trace of the iPhone crash hunt (sent to /api/diag). */
    __catDiag?: ((ev: 'start' | 'done' | 'info' | 'fail', step: string, detail?: string, value?: number) => void) | null;
    /** src/crashContext.ts: what a crash report says about the game's state when boot.js sends one. */
    __catCtx?: () => { q: string; phase: string; gpu: string };
  }
}

/** An error the game caught and logged (a frame that threw) still goes in the crash reports; boot.js decides if one is sent. */
export function reportCrash(kind: 'frame', err: unknown): void {
  try {
    window.__catReport?.(kind, err);
  } catch {
    /* reporting must never break the game */
  }
}

/** The load has reached `name` (kept for the next page load: public/boot.js reports a page lost while loading, with its last stage). */
export function markStage(name: string): void {
  try {
    window.__catStage?.(name);
  } catch {
    /* a stage mark must never break the game */
  }
}

/** THROWAWAY (the iPhone crash hunt): one step of the trace of a `?trace=1` load on a preview address (public/boot.js sends it); nothing happens anywhere else. */
export function diag(ev: 'start' | 'done' | 'info' | 'fail', step: string, detail = '', value = 0): void {
  try {
    window.__catDiag?.(ev, step, detail, value);
  } catch {
    /* a trace must never break the game */
  }
}

export function showFatal(kind: FatalKind, detail?: string): void {
  if (window.__showFatal) window.__showFatal(kind, detail);
  else window.alert(`Smoking Cat Simulator couldn't start (${kind}). Reload the page to try again.`);
}

/** The game's code ran to the end without throwing: boot.js stops treating errors as "couldn't start". */
export function markAlive(): void {
  window.__catAlive = true;
  try {
    sessionStorage.removeItem('cs-reload');
  } catch {
    /* blocked storage: nothing to clear */
  }
}

/**
 * The graphics context was lost (a driver reset, GPU memory pressure, a laptop switching graphics cards, a long
 * sleep). three.js rebuilds its GPU objects when the browser gives the context back; this says what is happening in
 * the meantime instead of leaving a blank canvas, and offers a reload if it doesn't come back.
 */
export function watchContext(canvas: HTMLCanvasElement): void {
  const note = document.getElementById('gl-lost');
  if (!note) return;
  let timer = 0;
  canvas.addEventListener('webglcontextlost', () => {
    note.hidden = false;
    note.classList.remove('is-stuck');
    clearTimeout(timer);
    timer = window.setTimeout(() => note.classList.add('is-stuck'), 6000);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(timer);
    note.hidden = true;
  });
  document.getElementById('gl-lost-reload')?.addEventListener('click', () => location.reload());
}
