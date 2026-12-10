// What Lou and the cars stand on (terrain PR 11b-2): the ground function while `?terrain=` has a ground plugged in, and nothing in the flat world.
// `undefined` is the flat world on purpose: catPhysics and the cars' groundAt then run exactly the code they ran before the terrain existed (a floor at 0, no
// stick-to-slope), so a visit without the flag cannot change.
import { terrainActive } from '../streaming/terrainState.ts';
import { y } from './realScale.ts';

const ground = (x: number, z: number): number => y(x, z);

export function playerGround(): ((x: number, z: number) => number) | undefined {
  return terrainActive() ? ground : undefined;
}
