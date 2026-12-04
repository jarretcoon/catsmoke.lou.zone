/**
 * Draws the looping beds off the main thread: a loop takes 20 to 60 ms to compute, which is a dropped frame if it
 * happens in the game loop. The engine (bus.ts) asks for a kind by name and gets the samples back.
 */
import { renderLoop } from './loops';
import type { LoopKind } from './loops';

self.onmessage = (e: MessageEvent<LoopKind>) => {
  const kind = e.data;
  const data = renderLoop(kind);
  (self as unknown as { postMessage(message: unknown, options: { transfer: Transferable[] }): void }).postMessage({ kind, data }, { transfer: [data.buffer] });
};
