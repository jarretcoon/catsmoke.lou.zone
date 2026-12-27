// The two signs at a closed street (edgeKit.ts paints the rest of the barricades by itself): ROAD CLOSED over the barricades, and the orange diamond that
// says so 200 ft before them. Both on one small picture, shared by every district of the city's edge.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { releaseAfterUpload } from '../world/textureKeep.ts';
import { SANS, fill, type } from './placeKit.ts';

const [W, H] = [768, 512];
/** Where each lies on it: left, bottom, right, top, as a picture's coordinates go. */
export const CLOSED_UV = [0.006, 0.386, 0.66, 0.99] as const;
export const AHEAD_UV = [0.672, 0.52, 0.99, 0.996] as const;

let made: THREE.CanvasTexture | null = null;
export function edgeSigns(b: DistrictBuilder): THREE.Texture {
  if (made) return b.res.shared(made);
  const draw = (g: CanvasRenderingContext2D): void => {
    fill(g, '#e9e7e0', 0, 0, W, H);
    // 48 by 30 inches, black on white, a black line round it
    const [x, y, w, h] = [5, 5, 502, 309];
    fill(g, '#f3f2ee', x, y, w, h);
    g.strokeStyle = '#111111';
    g.lineWidth = 9;
    g.strokeRect(x + 12, y + 12, w - 24, h - 24);
    type(g, 'ROAD', x + w / 2, y + 100, 330, 118, { font: SANS, color: '#0d0d0d' });
    type(g, 'CLOSED', x + w / 2, y + 220, 430, 118, { font: SANS, color: '#0d0d0d' });
    // the diamond, painted square: it hangs on its corner
    const [dx, dy, d] = [516, 2, 244];
    fill(g, '#f07818', dx, dy, d, d);
    g.save();
    g.translate(dx + d / 2, dy + d / 2);
    g.rotate(-Math.PI / 4);
    type(g, 'ROAD', 0, -52, 100, 44, { font: SANS, color: '#0d0d0d' });
    type(g, 'CLOSED', 0, 0, 156, 44, { font: SANS, color: '#0d0d0d' });
    type(g, 'AHEAD', 0, 52, 124, 44, { font: SANS, color: '#0d0d0d' });
    g.restore();
    g.strokeStyle = '#111111';
    g.lineWidth = 5;
    g.strokeRect(dx + 9, dy + 9, d - 18, d - 18);
  };
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  draw(c.getContext('2d')!);
  made = new THREE.CanvasTexture(c);
  made.colorSpace = THREE.SRGBColorSpace;
  made.anisotropy = 8;
  releaseAfterUpload(made, (cv) => draw(cv.getContext('2d')!), 'edge signs');
  return b.res.shared(made);
}
