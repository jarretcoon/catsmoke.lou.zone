// What Lou and the cars stand on (terrain PR 11b-2): the ground function while `?terrain=` has a ground plugged in, and nothing in the flat world.
// `undefined` is the flat world on purpose: catPhysics and the cars' groundAt then run exactly the code they ran before the terrain existed (a floor at 0, no
// stick-to-slope), so a visit without the flag cannot change.
import { terrainActive } from '../streaming/terrainState.ts';
import { tunnelFloor } from './airportTunnel.ts';
import { raisedRoads } from './raisedRoads.ts';
import { y } from './realScale.ts';

const ground = (x: number, z: number): number => y(x, z);

let under: ((x: number, z: number) => number) | undefined;
let reach = 0;
/** The road over the ground there, if he can step on it, or else the ground. */
const raised = (x: number, z: number): number => Math.max(under ? under(x, z) : 0, raisedRoads.floor(x, z, reach));

/**
 * For whoever is at x, z and can step up to the height `top`: in and beside the Airport Connector's bores (world/airportTunnel.ts) there is a floor
 * under the ground, and a bridge or the climb to one (world/raisedRoads.ts) is a floor over it. What it returns holds until the next question.
 */
export function playerGround(x: number, z: number, top: number): ((x: number, z: number) => number) | undefined {
  const bare = terrainActive() ? ground : tunnelFloor(x, z);
  if (!raisedRoads.near(x, z)) return bare;
  under = bare;
  reach = top;
  return raised;
}
