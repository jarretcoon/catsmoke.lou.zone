// A landmark of the valley (src/metro/places) for the checks: its square's outlines and streets from data/metro, and itself built without a browser. small-casino.mjs asks it
// the same questions as the casinos of the hand-built map.
import fs from 'node:fs';
import { areasOf, cellAt, cellName, streetsOf } from '../../../src/metro/cells.ts';
import { VALLEY_IDS } from '../../../src/metro/valleyIds.ts';
import { solidsOf } from './districts-headless.mjs';

const files = new Map();
export const squareAt = (x, z) => {
  const name = cellName(...cellAt(x, z));
  if (!files.has(name)) files.set(name, JSON.parse(fs.readFileSync(`data/metro/${name}.json`, 'utf8')));
  return { name, file: files.get(name) };
};

/** The outlines a landmark has for its own, as the map gives them. */
export const outlinesOf = (file) => new Map(areasOf(file).map((a) => [a.id, a]));

/** `place`: its file in src/metro/places; `room`: the inside district's file; x, z: a point of its square; `more`: other files of the game to ask things of. */
export async function valleyPlace({ place, room, x, z, more = [] }) {
  const { name, file } = squareAt(x, z);
  const built = await solidsOf([room[0]], '?district=strip&map=real', [`metro/places/${place}.ts`, 'metro/landmarks.ts', 'districts/laneClear.ts', 'shopCatalogs.ts', ...more]);
  const { game, THREE } = built;
  const road = game.lanesOf([streetsOf(file)]);
  const [def] = game.landmarkRows([{ site: game.site }], road);
  const hero = new game.DistrictBuilder(new THREE.Scene(), { ...def, frame: { x: def.origin.x, y: 0, z: def.origin.z }, seed: 0 }, true);
  for (const _ of def.build(hero)) void _;
  const outlines = outlinesOf(file);
  return {
    name, file, road, built, hero, def,
    room: built.builders.get(room[1]),
    mapped: (id) => outlines.get(id)?.polys[0].o,
    claims: VALLEY_IDS,
    /** (pavement comes back as a list there, empty where there is none) */
    paved: (px, pz) => (road.paved(px, pz, 0.01) ? [1] : []),
  };
}
