import * as THREE from 'three';
import { releaseAfterUpload, reviveCanvas } from './textureKeep';
import { uvTo } from './themedKit';

/*
 * One 1024 x 2048 canvas picture for every In-N-Out sign (the fascia and pole-sign plates, the menu board, PICK UP, DRIVE THRU, the
 * Vegas shells' street number), shared by all stores. Each sign used to be its own canvas and its own material, so each was its
 * own draw call, per store; now they all read one material and the bake merges them into one mesh per cell of the map.
 *
 * `innoutRegion(name, h, paint)` reserves the next `h` rows (full width) and paints them at once, so it can be called while the
 * world is built, in any order: the rect it returns never moves. `innoutQuad(name, w, h)` is a w x h plane that shows that region.
 * The number board is not here: it is redrawn while the game runs.
 */

export const INNOUT_ATLAS_W = 1024;
export const INNOUT_ATLAS_H = 2048;
/** Gap between two regions; the top and bottom row of a region are repeated 4 px into it so a far, small sign never blends with its neighbour. */
const PAD = 8;
const BLEED = 4;

type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
type Rect = [number, number, number, number];

const regions = new Map<string, { rect: Rect; paint: Paint }>();
let canvas: HTMLCanvasElement | null = null;
let tex: THREE.CanvasTexture | null = null;
let mat: THREE.MeshBasicMaterial | null = null;
let cursor = PAD;

function paintOne(ctx: CanvasRenderingContext2D, rect: Rect, paint: Paint): void {
  const [x, y, w, h] = rect;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  paint(ctx, w, h);
  ctx.restore();
  const c = ctx.canvas;
  ctx.drawImage(c, x, y, w, 1, x, y - BLEED, w, BLEED);
  ctx.drawImage(c, x, y + h - 1, w, 1, x, y + h, w, BLEED);
}

/** The same layout and pixels on any blank canvas of the atlas's size (the texture's canvas is given back after the GPU has it: textureKeep.ts). */
function paintAll(c: HTMLCanvasElement): void {
  const ctx = c.getContext('2d')!;
  for (const r of regions.values()) paintOne(ctx, r.rect, r.paint);
}

function ensure(): THREE.CanvasTexture {
  if (!tex) {
    canvas = document.createElement('canvas');
    canvas.width = INNOUT_ATLAS_W;
    canvas.height = INNOUT_ATLAS_H;
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    releaseAfterUpload(tex, paintAll, 'innoutAtlas');
  }
  return tex;
}

/** Reserve the next `h` rows for `name` and paint them (a second call with the same name changes nothing). Paint within (0, 0, w, h). */
export function innoutRegion(name: string, h: number, paint: Paint): void {
  if (regions.has(name)) return;
  const t = ensure();
  const y = cursor;
  if (y + h + PAD > INNOUT_ATLAS_H) throw new Error(`innoutAtlas: out of room at ${name}`);
  cursor += h + PAD;
  const rect: Rect = [0, y, INNOUT_ATLAS_W, h];
  regions.set(name, { rect, paint });
  // the canvas may have been given back already (a region added once the game is up): bring the picture back, then draw the new region
  reviveCanvas(t);
  paintOne(canvas!.getContext('2d')!, rect, paint);
}

/** The one material every In-N-Out sign shares (unlit, like the plates it replaces). */
export function innoutMat(): THREE.MeshBasicMaterial {
  mat ??= new THREE.MeshBasicMaterial({ map: ensure() });
  return mat;
}

/** A w x h plane (facing +z) that shows the region `name`, which must be registered first. */
export function innoutQuad(name: string, w: number, h: number): THREE.Mesh {
  const r = regions.get(name);
  if (!r) throw new Error(`innoutAtlas: no region ${name}`);
  return new THREE.Mesh(uvTo(new THREE.PlaneGeometry(w, h), r.rect, [INNOUT_ATLAS_W, INNOUT_ATLAS_H]), innoutMat());
}
