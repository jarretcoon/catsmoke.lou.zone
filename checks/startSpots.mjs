// What makes a good start on the real-size map (src/realMap/places.ts): Lou on open paving with the landmark in front of him, his car beside him, and
// nothing between him and the camera. Pure functions, used by scripts/start-spots.mjs (against the solids of the running game) and checks/unit/realmap.test.mjs.
import { readdirSync, readFileSync } from 'node:fs';
import { createWater } from '../src/realMap/water.ts';

/** Half the footprint of the largest start car, parked north-south, and how far the camera stands behind him. */
const CAR = [1.15, 2.9];
const CAMERA = 5;
/** Farther than this from him [G] does not take the car; and this much road it needs in front of it (it faces north) to get going. */
const REACH = 5.6;
const RUN_UP = 9;

/** (x, z) seen from Lou: metres ahead of him and metres to his side. */
const seen = (p, x, z) => {
  const [s, c] = [Math.sin(p.face), Math.cos(p.face)];
  const [dx, dz] = [x - p.lou[0], z - p.lou[1]];
  return [dx * s + dz * c, dx * c - dz * s];
};

/** Where the car may be: beside him, not on him, not in front of the landmark and not in front of the camera. */
export function layout(p) {
  const wrong = [];
  const near = [Math.max(0, Math.abs(p.car[0] - p.lou[0]) - CAR[0]), Math.max(0, Math.abs(p.car[1] - p.lou[1]) - CAR[1])];
  if (Math.hypot(...near) < 0.9) wrong.push('the car stands on him');
  if (Math.hypot(p.car[0] - p.lou[0], p.car[1] - p.lou[1]) > REACH) wrong.push('the car is out of his reach');
  for (let a = -CAR[0]; a <= CAR[0]; a += CAR[0] / 2) {
    for (let b = -CAR[1]; b <= CAR[1]; b += CAR[1] / 4) {
      const [ahead, side] = seen(p, p.car[0] + a, p.car[1] + b);
      if (ahead < 0.5 && ahead > -CAMERA - 1.5 && Math.abs(side) < 1.59) wrong.push('the car is between him and the camera');
      if (ahead >= 0.5 && Math.abs(side) < 1 + ahead * 0.35) wrong.push('the car is in front of the landmark');
    }
  }
  return [...new Set(wrong)];
}

/** What the solids [minX, maxX, minZ, maxZ, minY, topY] near a place do to it. */
export function stands(p, solids) {
  const wrong = [];
  const gap = (s, x, z) => Math.hypot(Math.max(0, s[0] - x, x - s[1]), Math.max(0, s[2] - z, z - s[3]));
  const low = (s) => s[4] < 1.4 && s[5] > 0.35;
  for (const s of solids) {
    if (low(s) && gap(s, ...p.lou) < 0.8) wrong.push('he stands on or against something solid');
    if (low(s) && s[0] < p.car[0] + CAR[0] && s[1] > p.car[0] - CAR[0] && s[2] < p.car[1] + CAR[1] && s[3] > p.car[1] - CAR[1]) wrong.push('the car stands in something solid');
    else if (low(s) && s[0] < p.car[0] + CAR[0] && s[1] > p.car[0] - CAR[0] && s[2] < p.car[1] && s[3] > p.car[1] - CAR[1] - RUN_UP) wrong.push('the car cannot drive off');
    // the camera: 4.2 m behind him, a good metre up
    for (let d = 0.8; d <= CAMERA; d += 0.4) if (s[5] > 0.4 && s[4] < 2.4 && gap(s, p.lou[0] - Math.sin(p.face) * d, p.lou[1] - Math.cos(p.face) * d) < 0.5) wrong.push('something solid is where the camera stands');
  }
  // nor a trunk, a wall or a big bush beside that line, where it would fill half the picture, nor a tree the camera would be up in
  for (const s of solids) {
    const [sin, cos] = [Math.sin(p.face), Math.cos(p.face)];
    const eye = [p.lou[0] - sin * 4.2, p.lou[1] - cos * 4.2];
    if (s[5] > 1.2 && s[4] < 2.4) for (let d = 0.6; d <= 4.2; d += 0.4) for (const k of [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45]) if (gap(s, eye[0] + sin * d + cos * d * k, eye[1] + cos * d - sin * d * k) < 0.1) wrong.push('something big is between the camera and what he looks at');
    if (s[5] > 3 && s[1] - s[0] < 1.2 && s[3] - s[2] < 1.2 && gap(s, ...eye) < 1.8) wrong.push('the camera stands in a tree or against a pole');
  }
  // what he looks at: no bin, post or trunk right in front of him
  for (const s of solids) for (let d = 0.8; d <= 6; d += 0.4) if (s[5] > 0.6 && s[4] < 1.4 && gap(s, p.lou[0] + Math.sin(p.face) * d, p.lou[1] + Math.cos(p.face) * d) < 0.45 + d * 0.05) wrong.push('something solid is right in front of him');
  return [...new Set(wrong)];
}

let water = null;
/** Lou, his car and the camera behind him are off the water. */
export function dry(p) {
  water ??= createWater(JSON.parse(readFileSync(new URL('../public/realwater.json', import.meta.url), 'utf8')));
  const wet = (x, z, r) => water.push(x, 0, z, r) !== null;
  return [...(wet(...p.lou, 0.6) ? ['Lou is in or beside the water'] : []), ...(wet(...p.car, 1.5) ? ['the car is in the water'] : [])];
}

let roads = null;
/** Metres to the nearest carriageway edge, a lane taken as 3.6 m. */
export function clearOfRoads(x, z) {
  roads ??= ['south', 'strip'].flatMap((area) => {
    const dir = new URL(`../data/osm/chunks/${area}/`, import.meta.url);
    return readdirSync(dir)
      .filter((f) => /^e[+-]/.test(f))
      .flatMap((f) => JSON.parse(readFileSync(new URL(f, dir))).ways)
      .filter((w) => w.k === 'road');
  });
  let best = Infinity;
  for (const w of roads) {
    const half = 1.8 * (Number(w.tags.lanes) || (w.cls === 'service' ? 1 : 2));
    for (let i = 1; i < w.pts.length; i++) {
      const [[x0, z0], [x1, z1]] = [w.pts[i - 1], w.pts[i]];
      const [dx, dz] = [x1 - x0, z1 - z0];
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - x0 - dx * t, z - z0 - dz * t) - half);
    }
  }
  return best;
}

/** The car lies north-south. */
export const offRoad = (p) => [
  ...(clearOfRoads(...p.lou) > 1 ? [] : ['Lou is in or beside a road']),
  ...([-2.5, 0, 2.5].every((d) => clearOfRoads(p.car[0], p.car[1] + d) > 1.1) ? [] : ['the car reaches into a road']),
];
