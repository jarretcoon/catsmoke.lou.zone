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
