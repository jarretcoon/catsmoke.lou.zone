// The price boards of the valley's gas stations (scripts/gas-signs.mjs finds the places), for the kit that builds them with the blocks (world/gasKit.ts).
import found from '../../data/street/gas-signs.json' with { type: 'json' };
import { boards } from '../world/gasKit.ts';

for (const [id, x, z, yaw] of found.signs as [string, number, number, number][]) boards.set(id, [x, z, yaw]);
