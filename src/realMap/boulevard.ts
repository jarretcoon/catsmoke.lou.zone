// The kerb lanes of the true-size Boulevard (data/street/boulevard.json, made by scripts/street-spots.mjs): where the vans and cruisers that come for Lou drive.
// Only `?map=real` loads this file.
import kerbs from '../../data/street/boulevard.json';

/** The kerb lane of the side that goes `dir` (1 = south, on the west) at `z`: its x and the way a car on it looks (0 = south). Null where the road ends. */
export function kerbLane(z: number, dir: 1 | -1): { x: number; yaw: number } | null {
  const xs = dir === 1 ? kerbs.south : kerbs.north;
  const i = Math.floor((z - kerbs.z0) / kerbs.step);
  if (i < 0 || i + 1 >= xs.length) return null;
  const k = (z - kerbs.z0) / kerbs.step - i;
  return { x: xs[i] + (xs[i + 1] - xs[i]) * k, yaw: Math.atan2(dir * (xs[i + 1] - xs[i]), dir * kerbs.step) };
}
