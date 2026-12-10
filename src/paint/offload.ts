import type * as THREE from 'three';
import { arrive, handOff } from '../world/textureKeep';
import { startPaint } from './client.ts';
import type { PaintJob } from './painters.ts';

/**
 * Have a worker draw the pictures of these canvas textures (one per picture `sizesOf(job)` lists, in that order; each is opted in with
 * `releaseAfterUpload` already). Each texture's canvas is given back at once (it is blank: textureKeep.ts), and when the worker's picture
 * arrives it is drawn into the canvas. A read of the picture before that (three.js uploading it) draws it on the page instead, with the
 * painter the texture already has for that, and the worker's picture is dropped: so the pixels are always the right ones, only the time
 * they are made differs. False: no worker; nothing was handed over (the caller draws).
 */
export function offloadPictures(textures: THREE.CanvasTexture[], job: PaintJob): boolean {
  if (!textures.every(handOff)) return false;
  return startPaint(
    job,
    (bitmaps) => {
      bitmaps.forEach((b, i) => {
        arrive(textures[i], b);
        b.close();
      });
    },
    () => {}, // the picture stays handed over: the page draws it when it is first read
  );
}
