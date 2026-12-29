// The resorts' own ground along the Boulevard. The map names next to nothing between the sidewalk and the walls there, so the game laid what it lays on any
// unnamed ground: the dusty asphalt of a service yard. In front of Caesars, along the Bellagio's lake and at the MGM's corner it is pale paving, so out to
// PAVED_M from the middle of the Boulevard the floor of a tile (strip.district.ts) shows slabs instead, and past it the yard again. Where shops and motels
// stand in their own car parks (YARDS) it is the yard right up to the walk.
import * as THREE from 'three';
import kerbs from '../../data/street/boulevard.json' with { type: 'json' };
import { APRON_TILE_M, YARD_TILE_M } from '../world/stripGround.ts';

/** Metres from the middle of the Boulevard: slabs right up to the first, none past the second. */
export const PAVED_M = [95, 140] as const;

/** The asphalt stretches, from the aerial photographs: the shops and the Peppermill between Encore and Riviera Boulevard, and both sides north of Sahara Avenue. */
const YARDS: readonly { side: 'west' | 'east'; z0: number; z1: number }[] = [
  { side: 'east', z0: -2330, z1: -1740 },
  { side: 'east', z0: -Infinity, z1: -3205 },
  { side: 'west', z0: -Infinity, z1: -3205 },
];
/** Whether the ground beside the Boulevard at `z` is asphalt. */
export const isYard = (side: 'west' | 'east', z: number): boolean => YARDS.some((y) => y.side === side && z > y.z0 && z < y.z1);

/** The middle of the Boulevard, every `step` metres from `z0` on. Its data ends by Circus Circus; from there it runs dead straight on downtown. */
const LINE = ((): { z0: number; step: number; x: number[] } => {
  const mid = kerbs.south.map((x, i) => (x + kerbs.north[i]) / 2);
  const slope = 0.5305 * kerbs.step;
  const more = 120;
  return { z0: kerbs.z0 - more * kerbs.step, step: kerbs.step, x: [...Array.from({ length: more }, (_, i) => mid[0] + slope * (more - i)), ...mid] };
})();

/** The Boulevard's middle at `z`, and how much shorter than the step in x the way to it is (it runs north-east past Encore). */
export function stripMiddle(z: number): { x: number; across: number } {
  const k = Math.max(0, Math.min(LINE.x.length - 1.001, (z - LINE.z0) / LINE.step));
  const i = Math.floor(k);
  const [a, b] = [LINE.x[i], LINE.x[i + 1]];
  return { x: a + (b - a) * (k - i), across: LINE.step / Math.hypot(LINE.step, b - a) };
}

/** Metres from (x, z) to the middle of the Boulevard. */
export function fromStrip(x: number, z: number): number {
  const m = stripMiddle(z);
  return Math.abs(x - m.x) * m.across;
}

/** Whether any of a tile's floor is near enough for slabs. */
export function reachesStrip(box: { x0: number; x1: number; z0: number; z1: number }): boolean {
  for (let z = box.z0; ; z = Math.min(box.z1, z + LINE.step)) {
    const m = stripMiddle(z);
    if (Math.max(box.x0 - m.x, m.x - box.x1, 0) * m.across < PAVED_M[1]) return true;
    if (z >= box.z1) return false;
  }
}

let line: THREE.DataTexture | null = null;
/** The same line for the shader, a pixel to a step: x, `across`, and whether the ground west and east of it is a yard. One small picture for every tile. */
function lineTexture(): THREE.DataTexture {
  if (line) return line;
  const n = LINE.x.length;
  const px = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) {
    const m = stripMiddle(LINE.z0 + i * LINE.step);
    px[i * 4] = THREE.DataUtils.toHalfFloat(m.x);
    px[i * 4 + 1] = THREE.DataUtils.toHalfFloat(m.across);
    px[i * 4 + 2] = THREE.DataUtils.toHalfFloat(isYard('west', LINE.z0 + i * LINE.step) ? 1 : 0);
    px[i * 4 + 3] = THREE.DataUtils.toHalfFloat(isYard('east', LINE.z0 + i * LINE.step) ? 1 : 0);
  }
  line = new THREE.DataTexture(px, n, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  line.minFilter = line.magFilter = THREE.LinearFilter;
  line.needsUpdate = true;
  return line;
}

/** Slabs near the Boulevard on a tile's floor. Its picture must be the yard, laid in world metres (u = x, v = -z over YARD_TILE_M), and glow by its own colours. */
export function paveStrip<T extends THREE.MeshStandardMaterial>(m: T, slabs: THREE.Texture): T {
  // (after the grain of world/groundDetail.ts, which then lies on the slabs as well)
  const prev = m.onBeforeCompile;
  const prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, renderer) => {
    prev.call(m, sh, renderer);
    sh.uniforms.uSlabs = { value: slabs };
    sh.uniforms.uStripLine = { value: lineTexture() };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uSlabs;\nuniform sampler2D uStripLine;')
      .replace(
        '#include <map_fragment>',
        `vec3 ground = texture2D(map, vMapUv).rgb;
        {
          vec2 at = vec2(vMapUv.x, -vMapUv.y) * ${YARD_TILE_M.toFixed(1)};
          vec4 mid = texture2D(uStripLine, vec2(((at.y - (${LINE.z0.toFixed(1)})) / ${LINE.step.toFixed(1)} + 0.5) / ${LINE.x.length.toFixed(1)}, 0.5));
          float shade = dot(ground, vec3(0.3333));
          float off = abs(at.x - mid.x) * mid.y + (shade - 0.11) * 260.0;
          // (the yard's own light and dark, faintly, keep the slabs from being one flat tone)
          vec3 slab = texture2D(uSlabs, at / ${APRON_TILE_M.toFixed(1)}).rgb * clamp(0.78 + shade * 1.9, 0.8, 1.12);
          ground = mix(slab, ground, smoothstep(${PAVED_M[0].toFixed(1)}, ${PAVED_M[1].toFixed(1)}, off));
          ground = mix(ground, texture2D(map, vMapUv).rgb, smoothstep(0.35, 0.65, at.x < mid.x ? mid.z : mid.w));
        }
        diffuseColor.rgb *= ground;`
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => `${prevKey.call(m)}|stripPaving`;
  return m;
}
