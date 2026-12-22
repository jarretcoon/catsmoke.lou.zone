// The pure numbers of districtLife.ts (streaming PR 6b): no three.js, no DOM, no clock, so a node test can run them. Erasable TypeScript only.

/** Radians of walk phase per metre walked: the crowd's `phase += dt * speed * 3.6` (streetCrowd.ts), so a stride matches the pace and no foot slides. */
export const STRIDE = 3.6;

/** The crowd shader's stride strength for a walker of this pace (m/s): streetCrowd.ts `0.6 + speed * 0.32`. */
export const walkStrength = (pace: number): number => 0.6 + pace * 0.32;

/** The level the crowd shader dithers a person in or out at (streetCrowd.ts `fadeLevel`): 0 = fully there, 1 to 8 = that many ninths shown. */
export const fadeLevel = (v: number): number => (v >= 0.96 ? 0 : Math.max(1, Math.min(8, Math.round(v * 9))));

/** Below this fade a person or car is at the very end of its path and is not drawn at all. */
export const MIN_FADE = 0.02;

/**
 * Writes the instance matrix of a thing standing at (x, y, z) turned `yaw` about the vertical and scaled by `k` (the same numbers as
 * `Matrix4.compose` with a Y rotation and a uniform scale) into `out` at instance `i` (16 floats each, column-major).
 */
export function yawMatrix(out: Float32Array, i: number, x: number, y: number, z: number, yaw: number, k: number): void {
  const c = Math.cos(yaw) * k;
  const s = Math.sin(yaw) * k;
  const o = i * 16;
  out[o] = c;
  out[o + 1] = 0;
  out[o + 2] = -s;
  out[o + 3] = 0;
  out[o + 4] = 0;
  out[o + 5] = k;
  out[o + 6] = 0;
  out[o + 7] = 0;
  out[o + 8] = s;
  out[o + 9] = 0;
  out[o + 10] = c;
  out[o + 11] = 0;
  out[o + 12] = x;
  out[o + 13] = y;
  out[o + 14] = z;
  out[o + 15] = 1;
}

/** `yawMatrix` for a car on a slope: its nose is `pitch` radians up. */
export function poseMatrix(out: Float32Array, i: number, x: number, y: number, z: number, yaw: number, pitch: number, k: number): void {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const cp = Math.cos(pitch) * k;
  const sp = Math.sin(pitch) * k;
  const o = i * 16;
  out[o] = c * k;
  out[o + 1] = 0;
  out[o + 2] = -s * k;
  out[o + 3] = 0;
  out[o + 4] = -s * sp;
  out[o + 5] = cp;
  out[o + 6] = -c * sp;
  out[o + 7] = 0;
  out[o + 8] = s * cp;
  out[o + 9] = sp;
  out[o + 10] = c * cp;
  out[o + 11] = 0;
  out[o + 12] = x;
  out[o + 13] = y;
  out[o + 14] = z;
  out[o + 15] = 1;
}

/** The distances the crowd changes body at (streetCrowd.ts): a detailed body within NEAR_M (at most NEAR_MAX of them), a lighter one to MID_M, a light one beyond. */
export const NEAR_M = 20;
export const MID_M = 55;
export const NEAR_MAX = 90;
/** The few right beside the camera get the close-up body (faces in relief, jointed fingers, laced shoes): at most CLOSE_MAX within CLOSE_M. */
export const CLOSE_M = 7;
export const CLOSE_MAX = 8;
export const LOD_CLOSE = 3;

/** Which body a person `d2` (squared metres) from the camera gets: 3 close, 0 near, 1 mid, 2 far; `nearUsed` and `closeUsed` people already have those. */
export function bodyLod(d2: number, nearUsed: number, closeUsed: number): 0 | 1 | 2 | 3 {
  if (d2 < CLOSE_M * CLOSE_M && closeUsed < CLOSE_MAX) return LOD_CLOSE;
  return d2 < NEAR_M * NEAR_M && nearUsed < NEAR_MAX ? 0 : d2 < MID_M * MID_M ? 1 : 2;
}

/**
 * The render layer of what is only ever close to the camera (people): the real map's mid pass, which starts past PEOPLE_R, leaves it out
 * (src/realMap/farView.ts); the game camera and the near pass see it.
 */
export const NEAR_ONLY_LAYER = 1;
/**
 * Whether a person standing at x, y (their feet), z, `d` metres from the camera, can be on the screen. The margin grows with the distance, so
 * that a turn of the camera since the frustum was taken (a frame ago) shows no gap at the edge of the picture.
 */
export function personInView(frustum: { planes: ReadonlyArray<{ normal: { x: number; y: number; z: number }; constant: number }> }, x: number, y: number, z: number, d: number): boolean {
  const r = 1.5 + 0.2 * d;
  for (const { normal, constant } of frustum.planes) if (normal.x * x + normal.y * (y + 0.9) + normal.z * z + constant < -r) return false;
  return true;
}
/** How far from the camera people are drawn at all (m). Past it a path costs one rectangle test a frame. */
export const PEOPLE_R = 170;
/** How far from the camera cars drive (world/realTraffic.ts). */
export const TRAFFIC_R = 420;
/** The same on a phone, a tablet and the lowest graphics level. */
export const TRAFFIC_R_NEAR = 240;

/** How full the paths are kept (0 = nobody, 1 = every slot): the graphics level's crowd share (graphicsTiers.ts), or the whole of it for the stress view. */
export const busyOf = (crowdScale: number, mode: 'on' | 'stress'): number => (mode === 'stress' ? 1 : Math.max(0, Math.min(1, crowdScale)));

/** `?life=` of the page: 'off' draws nothing (the A/B of the draw numbers), 'stress' fills every slot and draws all the way out (the peak), anything else is on. */
export function lifeMode(search: string): 'on' | 'off' | 'stress' {
  const v = new URLSearchParams(search).get('life');
  return v === 'off' || v === 'stress' ? v : 'on';
}
