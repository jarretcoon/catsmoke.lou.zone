// The people filling up at a gas station of the valley, and their cars. No three.js.
import type { Station } from '../world/gasPlan.ts';
import { PUMP } from '../world/gasPlan.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { KIND_LEN_M, KIND_WID_M, carCorners } from './s2LotCarSelect.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import type { Stander } from './standers.ts';

const PAINTS = [0xe8eaed, 0x48505c, 0xa8242c, 0x244e86, 0x7b828c, 0x16181b];
/** From the middle of an island to the middle of a car at its pumps. */
const BESIDE_M = 2.05;

/** Who is filling up, at under half of the pumps: their cars, and most of them standing beside. `free`: nothing in the way there. All in the block's own metres. */
export function customers(stations: readonly Station[], origin: readonly [number, number], free: (x: number, z: number) => boolean): { cars: LotCar[]; people: Stander[] } {
  const cars: LotCar[] = [];
  const people: Stander[] = [];
  for (const s of stations) {
    const R = makeRng(hashString(`pumps|${Math.round(s.x + origin[0])},${Math.round(s.z + origin[1])}`));
    for (const q of s.islands) for (const side of [-1, 1]) {
      const [busy, along, turned, stands] = [R() < 0.42, (R() - 0.5) * 1.6, R() < 0.5, R() < 0.7];
      const kind = [0, 0, 1, 1, 3, 2][Math.floor(R() * 6)];
      const color = PAINTS[Math.floor(R() * PAINTS.length)];
      const pose = (['hold', 'phone', 'pockets'] as const)[Math.floor(R() * 3)];
      if (!busy) continue;
      const at = (t: number, off: number): [number, number] => [q.x + q.dx * t - q.dz * off * side, q.z + q.dz * t + q.dx * off * side];
      const [x, z] = at(along, BESIDE_M);
      const yaw = Math.atan2(q.dx, q.dz) + (turned ? Math.PI : 0);
      if (cars.some((c) => Math.hypot(c.x - x, c.z - z) < 5 && Math.abs((c.z - z) * q.dx - (c.x - x) * q.dz) < 2.5)) continue;
      if (!carCorners(x, z, yaw, KIND_LEN_M[kind], KIND_WID_M[kind]).every(([u, v]) => free(u, v))) continue;
      cars.push({ x, z, yaw, kind, color });
      if (!stands || !q.pumps.length) continue;
      const [px, pz] = q.pumps[side > 0 ? 0 : q.pumps.length - 1];
      const off = PUMP.thick / 2 + 0.42;
      people.push({ x: px - q.dz * off * side + q.dx * 0.5, y: 0, z: pz + q.dx * off * side + q.dz * 0.5, yaw: Math.atan2(q.dz * side, -q.dx * side), pose });
    }
  }
  return { cars, people };
}
