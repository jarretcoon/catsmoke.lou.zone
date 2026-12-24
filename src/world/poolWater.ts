// The water of the map's own pools and lakes on the true-size map: the light net on a pool's floor, soft waves that drift, a pool lit from inside at
// night. Two small pictures for the whole city, painted once. (A resort that builds its own water has its own: waterSurface.ts.)
import * as THREE from 'three';
import type { ResourceScope } from '../streaming/resources.ts';

const N = 256;
const TURN = (Math.PI * 2) / N;

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d') as CanvasRenderingContext2D];
}

/** Bright lines where the waves gather the sun: folded sines, so the picture repeats without a seam. */
function lightNet(): HTMLCanvasElement {
  const [c, g] = canvas(N);
  const img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x * TURN, v = y * TURN;
    const wx = u + 0.55 * Math.sin(2 * v + 0.6) + 0.3 * Math.sin(3 * u - 2 * v);
    const wy = v + 0.55 * Math.sin(2 * u + 2.1) + 0.3 * Math.sin(2 * u + 3 * v + 1.2);
    const a = Math.abs(Math.sin(2 * wx + wy)), b = Math.abs(Math.sin(2 * wy - wx + 1.4)), d = Math.abs(Math.sin(wx + 3 * wy + 0.7));
    const line = Math.pow(1 - Math.min(a, b), 7) * 0.8 + Math.pow(1 - d, 9) * 0.45;
    const l = 188 + 10 * Math.sin(u + 2 * v) + 62 * Math.min(1, line);
    img.data.set([l * 0.96, l, l, 255], (y * N + x) * 4);
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Soft waves as a normal map that repeats. */
function waves(): HTMLCanvasElement {
  const M = 128, T = (Math.PI * 2) / M;
  const [c, g] = canvas(M);
  const img = g.createImageData(M, M);
  const trains = [[1, 2, 1, 0.2], [3, -1, 0.7, 1.3], [-2, 4, 0.5, 2.9], [5, 3, 0.36, 4.1], [-6, 5, 0.26, 0.7], [8, -7, 0.18, 5.2]];
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    let dx = 0, dy = 0;
    for (const [kx, ky, a, f] of trains) {
      const s = Math.cos((kx * x + ky * y) * T + f) * a, k = Math.hypot(kx, ky);
      dx += (s * kx) / k;
      dy += (s * ky) / k;
    }
    const l = Math.hypot(dx * 0.3, dy * 0.3, 1);
    img.data.set([127 + (dx * 0.3 * 127) / l, 127 + (dy * 0.3 * 127) / l, 127 + 127 / l, 255], (y * M + x) * 4);
  }
  g.putImageData(img, 0, 0);
  return c;
}

let pictures: { net: THREE.CanvasTexture; ripple: THREE.CanvasTexture } | null = null;
function shared(res: ResourceScope): { net: THREE.CanvasTexture; ripple: THREE.CanvasTexture } {
  if (!pictures) {
    const tex = (c: HTMLCanvasElement): THREE.CanvasTexture => {
      const t = res.shared(new THREE.CanvasTexture(c));
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      return t;
    };
    pictures = { net: tex(lightNet()), ripple: tex(waves()) };
    pictures.net.colorSpace = THREE.SRGBColorSpace;
  }
  return pictures;
}

/** What `ground/<layer>/pool` and `ground/<layer>/lake` are drawn with; the vertex colour is the water's own. */
export function waterMaterial(res: ResourceScope, pool: boolean, base: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const { net, ripple } = shared(res);
  const m = new THREE.MeshStandardMaterial({
    ...base,
    map: pool ? net : null,
    roughness: pool ? 0.2 : 0.14,
    normalMap: ripple,
    normalScale: new THREE.Vector2(pool ? 0.2 : 0.55, pool ? 0.2 : 0.55),
    ...(pool ? { emissiveMap: net, emissive: 0x0b5a6c, emissiveIntensity: 0 } : {}),
  });
  // Less of the sky in it: the night's neon in full made an oil slick of a pool. (envMapIntensity does nothing for the scene's own environment.)
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#if defined( RE_IndirectSpecular )
  radiance *= ${pool ? '0.28' : '0.6'};
#endif
#include <lights_fragment_end>`);
  };
  m.customProgramCacheKey = () => `map water ${pool}`;
  return m;
}

/** Moves the waves on; called as a pool is drawn, so water nobody sees costs nothing. */
export function driftWater(): void {
  if (!pictures) return;
  const t = performance.now() / 1000;
  pictures.ripple.offset.set((t * 0.017) % 1, (t * 0.026) % 1);
  pictures.net.offset.set(Math.sin(t * 0.31) * 0.03, (t * 0.008) % 1);
}
