// Atomic Golf, 1850 South Main Street, beside the Strat: its outline as mapped, the curve of its bays, the field with its targets. World metres. Three-free: the
// tests read it too.
import { TARGETS, TRENCH } from '../golfTargets.ts';

export type P = readonly [number, number];
export const ORIGIN = { x: 1590, z: -3825 } as const;
export const GOLF_ID = 'way/1213440758';
export const RANGE_ID = 'way/1213440757';
export const PORCH_ID = 'way/1553042969';
export const SITE = { x0: 1388, x1: 1632, z0: -3882, z1: -3758 } as const;

/** The open edge of the bays, from the south end to the north: the field is on its left hand. */
export const EDGE: readonly P[] = [[1575.3, -3775.3], [1580.5, -3787.9], [1584.8, -3800.6], [1588.3, -3816.3], [1590.7, -3832.3], [1591, -3851.5], [1588.3, -3873.5]];
/** The walls behind them, from the north end round the back to the south: the high part, and the lower front with the doors. */
export const HIGH: readonly P[] = [[1588.3, -3873.5], [1597.2, -3874.5], [1598.2, -3869.1], [1601.9, -3869.4], [1601.4, -3858.3], [1613.8, -3857.3], [1613.3, -3851.5], [1605, -3851]];
export const STEP: readonly P[] = [[1605, -3851], [1603.5, -3797.8]];
export const LOW_END: readonly P[] = [[1603.5, -3797.8], [1600.6, -3797.9], [1596.5, -3783.7], [1595.4, -3764.4], [1589.8, -3764.6], [1589.7, -3772.2], [1582.5, -3772.4], [1575.3, -3775.3]];
export const FRONT: readonly P[] = [[1613.3, -3851.5], [1620, -3851], [1618.8, -3824.7], [1615.7, -3824.9], [1613.6, -3797.4], [1603.5, -3797.8]];
export const FLOORS = 4;
export const FLOOR_M = 4.5;
export const TOP = FLOORS * FLOOR_M;
export const HIGH_TOP = 20;
export const FRONT_TOP = 14;
export const BAYS = 26;
export const DEEP = 8.6;

/** The doors, in the front's east wall. */
export const DOOR = { x: 1619.2, z: -3832.6, out: [0.999, -0.0456] as P, half: 2.4, h: 3.4 } as const;
/** The room behind them, open to the bays at its far side. */
export const LOBBY = { z0: -3846, z1: -3827, h: 4.1 } as const;
export const WAY = { z0: -3839, z1: -3829 } as const;

/** The roof on tall white stems at the south end, where cars let people out. */
export const PORCH: readonly P[] = [[1596.5, -3783.8], [1600.8, -3797.8], [1613.7, -3797.2], [1616.6, -3797], [1615.7, -3779.6], [1612.3, -3764.2], [1595.4, -3764.4]];
export const PORCH_Y = 8.2;

export const FIELD: readonly P[] = [[1588.3, -3873.5], [1586.2, -3876.7], [1564.3, -3870.4], [1503, -3874], [1402, -3871], [1392, -3818], [1542, -3794], [1553, -3792], [1564, -3784], [1575.3, -3775.3]];
export const POLE_M = 50;
/** Where the field's line starts at the bays, and the way it runs. */
const [BASE, WAY_OUT]: [P, P] = [[1589.6, -3825], [-0.9945, -0.1047]];
const YARD = 0.9144;
export const onField = (out: number, across: number): P => [BASE[0] + (WAY_OUT[0] * out - WAY_OUT[1] * across) * YARD, BASE[1] + (WAY_OUT[1] * out + WAY_OUT[0] * across) * YARD];
/** The ditch before the last net, once round. */
export const DITCH: readonly P[] = [[TRENCH.from, -TRENCH.half], [TRENCH.from, TRENCH.half], [TRENCH.to, TRENCH.half], [TRENCH.to, -TRENCH.half]].map(([o, a]) => onField(o, a));
export const DISCS = TARGETS.map((t) => ({ ...t, at: onField(t.out, t.across), metres: t.r * YARD }));
