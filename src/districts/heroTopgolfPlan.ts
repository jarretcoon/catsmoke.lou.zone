// Topgolf at Koval Lane and Harmon Avenue: outlines and heights, no pictures and no scene objects, so the tests read it straight. The building and the
// field are OpenStreetMap's (© OpenStreetMap contributors, ODbL: way 1023100979 and way 435339578); its four floors of thirty bays, the 170-foot poles and
// the 215 yards of field are Topgolf's own figures, and the looks come from photographs.
import { TARGETS, TRENCH } from '../golfTargets.ts';

export type P = readonly [number, number];
export const ORIGIN = { x: 716, z: 900 } as const;
export const TOPGOLF_ID = 'way/1023100979';

/** The bays' edge, west to east: it curls round the field. */
export const FRONT: readonly P[] = [[656.87, 962.58], [660.27, 962.62], [683.08, 969.46], [693.86, 971.72], [695.6, 972.08], [708.12, 973.6], [725.32, 973.43], [742.24, 971.87], [759.03, 967.83], [770.26, 964.14], [774.73, 962.67]];
/** The rest of the building, on from there: the corner with the doors, the back wall, the west end. */
export const BACK: readonly P[] = [[775.89, 975.41], [772.48, 977.19], [763.19, 994.59], [758.47, 995.97], [756.95, 999.28], [657.27, 999.06]];
export const OUTLINE: readonly P[] = [...FRONT, ...BACK];
/** The field's own edge, from the building's west end round to its east end. */
export const FIELD: readonly P[] = [[656.87, 962.58], [657.07, 901.15], [682.76, 789.83], [697.25, 786.23], [730.48, 785.71], [747.13, 789.93], [770.26, 964.14]];

export const FLOORS = 4;
export const FLOOR_M = 4.4;
export const TOP = FLOORS * FLOOR_M;
export const BAYS = 30;
/** How deep the bays are, with the walk behind them. */
export const DEEP = 9;
/** From here east the ground floor is the lobby. */
export const LOBBY_X = 748;
export const POLE_M = 52;
/** The door, on the wall that looks at the corner. */
export const DOOR: P = [767.8, 985.9];
export const DOOR_HALF = 2.2;

const YARD = 0.9144;
/** A place on the field, from yards (golfTargets.ts). */
export const onField = (out: number, across: number): P => [716 + across * YARD, 973 - out * YARD];
export const DISCS = TARGETS.map((t) => ({ ...t, at: onField(t.out, t.across), metres: t.r * YARD }));
export const DITCH = { z0: onField(TRENCH.to, 0)[1], z1: onField(TRENCH.from, 0)[1], x0: onField(0, -TRENCH.half)[0], x1: onField(0, TRENCH.half)[0] };

/** An open line moved `d` metres to the right of the way it runs (south, for the bays' edge), corner by corner. */
export function beside(line: readonly P[], d: number): P[] {
  const side = (i: number): P => {
    const [a, c] = [line[i], line[i + 1]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
  };
  return line.map(([x, z], i): P => {
    const p = side(Math.max(0, i - 1));
    const n = side(Math.min(line.length - 2, i));
    const k = d / Math.max(0.3, 1 + p[0] * n[0] + p[1] * n[1]);
    return [x + (p[0] + n[0]) * k, z + (p[1] + n[1]) * k];
  });
}

/** Places along a line: `s` metres from its start, with the way it runs there. */
export function along(line: readonly P[]): { length: number; at(s: number): { x: number; z: number; dx: number; dz: number } } {
  const run = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const length = run[run.length - 1];
  return {
    length,
    at(s) {
      let i = 1;
      while (i < line.length - 1 && run[i] < s) i++;
      const l = run[i] - run[i - 1] || 1;
      const [dx, dz] = [(line[i][0] - line[i - 1][0]) / l, (line[i][1] - line[i - 1][1]) / l];
      return { x: line[i - 1][0] + dx * (s - run[i - 1]), z: line[i - 1][1] + dz * (s - run[i - 1]), dx, dz };
    },
  };
}

/** Every bay: the middle of its edge, and the way out onto the field is (dz, -dx). */
export const bays = (): { x: number; z: number; dx: number; dz: number }[] => {
  const line = along(FRONT.slice(0, -1)); // (the last few yards are past the net)
  return Array.from({ length: BAYS }, (_, i) => line.at(((i + 0.5) * line.length) / BAYS));
};

/** The poles that hold the nets: every 60 feet or so round the field. */
export function poles(): P[] {
  const line = along(FIELD);
  const n = Math.round(line.length / 18);
  return Array.from({ length: n + 1 }, (_, i): P => {
    const p = line.at((i * line.length) / n);
    return [p.x, p.z];
  });
}
