// The ground in front of the Strat, in numbers (heroStratStreet.ts draws it, checks/unit/strat.test.mjs checks it). World metres. Outlines are
// OpenStreetMap's (the podium's corners, in the map's own order); the rest is read off photographs from after the 2019-2020 makeover: the porte-cochere
// between its two stepped piers with the screen over it, the lit canopy that runs along the whole front and round the tower's foot, the panels over it,
// the round flower planters and the LOOK! figures on the plaza, the street beds behind their iron fence.
import { TOWER } from './heroStratFacts.ts';

export type P = readonly [number, number];

/** The district's own zero. */
export const ORIGIN = { x: 1477.5, z: -3640 } as const;
export const SITE = { x0: 1315, x1: 1645, z0: -3780, z1: -3495 } as const;

// ---- the podium's front, from the north-east corner round to the west (the building is on the right hand)
export const NORTH: readonly P[] = [[1637.28, -3746.75], [1635.78, -3714.54]];
/** The rounded end, then the long straight by the bus stop, then the curve up to the tower. */
export const BEND: readonly P[] = [[1635.78, -3714.54], [1617.66, -3682.59], [1615.78, -3679.37], [1613.59, -3677.7], [1611.5, -3676.55], [1609.6, -3676.45], [1607.88, -3676.82], [1605.57, -3677.66]];
export const STRAIGHT: readonly P[] = [[1605.57, -3677.66], [1593.16, -3653.7], [1589.42, -3646.5], [1588.44, -3644.61], [1585.91, -3640.41], [1581.8, -3635.96]];
export const CURVE: readonly P[] = [[1581.8, -3635.96], [1578.19, -3633.07], [1573.6, -3630.55], [1569.93, -3628.81], [1564.62, -3627.28], [1561.71, -3626.78]];
/** South of the tower to the first pier: open below, over the drive. */
export const EAST_WING: readonly P[] = [[1519.06, -3604], [1520.66, -3597.93], [1522.68, -3591.19], [1521.31, -3582.81], [1519.02, -3574.85], [1515.79, -3568.1], [1511.95, -3561.98], [1508.5, -3558.05], [1506.17, -3555.66]];
/** Between the piers. */
export const GATE: readonly P[] = [[1503.08, -3551.3], [1498.23, -3546.46], [1494.06, -3543.22], [1489.39, -3540.81], [1481.84, -3537.44]];
export const WEST_WING: readonly P[] = [[1476.35, -3536.87], [1466.7, -3535.87], [1459.33, -3535.12], [1447.49, -3536.2], [1446.07, -3529.51], [1444.86, -3525.31], [1442.79, -3521.42], [1440.26, -3519.01], [1437.36, -3517.22], [1434.22, -3516.01], [1432.17, -3515.77], [1428.79, -3515.77]];
/** The boxy west end with its two tall posters, along Bob Stupak Avenue. */
export const WEST_END: readonly P[] = [[1429.04, -3502.37], [1390.97, -3505.5]];
/** The piers: inner back, outer back, outer front, inner front. */
export const PIERS: readonly (readonly [P, P, P, P])[] = [
  [[1503.08, -3551.3], [1506.17, -3555.66], [1513.66, -3548.96], [1510.16, -3544.78]],
  [[1481.84, -3537.44], [1476.35, -3536.87], [1479.56, -3527.25], [1484.68, -3528.73]],
];

/** The drive runs under the building here: its outline, the front first, then the glass wall behind the cars from east to west. */
export const HALL_FRONT: readonly P[] = [[1519.02, -3574.85], [1515.79, -3568.1], [1511.95, -3561.98], [1508.5, -3558.05], [1506.17, -3555.66], ...GATE, [1476.35, -3536.87], [1466.7, -3535.87], [1459.33, -3535.12]];
export const HALL_BACK: readonly P[] = [[1519.02, -3574.85], [1511.4, -3573.8], [1501.4, -3568.8], [1493.6, -3563.8], [1485.6, -3558.8], [1477.6, -3553.8], [1470.4, -3548.8], [1464.4, -3543.8], [1459.6, -3539], [1459.33, -3535.12]];
/** The columns between the drive and the plaza, and those on the door side. */
export const COLUMNS: readonly P[] = [[1500.9, -3553.2], [1493.1, -3547.9], [1485.2, -3542.6], [1506.6, -3570], [1496.4, -3563.9], [1486.6, -3557.7], [1476.9, -3551.7], [1468.6, -3545.8]];

// ---- heights
/** The canopy: a thin edge with a lit slope over it, the same all along the front. */
export const CANOPY = { under: 6.3, edge: 6.8, wall: 8.3, out: 2.2 } as const;
export const PANELS = { y0: 8.4, y1: 17.5 } as const;
/** The way in for cars, the brown beam over it, the screen, the white top with the name. */
export const PORTE = { clear: 5.1, beam: 7.5, screen0: 7.8, screen1: 16.4, top: 19.2 } as const;
export const PIER_TIERS = [{ y0: 0, y1: 8, d0: 9.6, d1: 7.4 }, { y0: 8, y1: 14.2, d0: 6.6, d1: 5.2 }, { y0: 14.2, y1: 20, d0: 5.6, d1: 4.4 }, { y0: 20, y1: 21.6, d0: 3.4, d1: 3.2 }] as const;

// ---- the tower's foot
export const RING_R = 25.7;
/** Behind the canopy: the glass drum with its blue dashes, and the brown crown over it. */
export const GLASS_DRUM = { r: 19.5, y0: 8, y1: 20.6, crown0: 22.4, crown1: 24.4, crownTop: 25 } as const;
/** The front runs round the tower from the north wing to the east wing: degrees from east, toward south. */
export const RING_FROM = -48.5;
export const RING_TO = 172;
/** The street door (src/realMap/doors.ts, inside-strat): it looks east at (1564.5, -3596), 5.2 m wide. The portal round it stands square to the sidewalk. */
export const DOOR = { x: 1564.5, z: -3596, half: 2.6 } as const;
export const PORTAL = { at: [1569.4, -3596.2] as P, face: (26 * Math.PI) / 180, half: 5.4, open: 3.6, deep: 3.2, clear: 5.2, top: 9.6 } as const;
/** The part of the ring wall that is not there: the portal stands in it. */
export const RING_GAP = [18.1, 34.3] as const;
/** The screen and the name between the two legs that look down the Strip. */
export const BOARD = { r: 15.4, face: 2.147, w: 20, y0: 28, y1: 40, name: 44.6 } as const;

export const polar = (deg: number, r: number): P => [TOWER.x + Math.cos((deg * Math.PI) / 180) * r, TOWER.z + Math.sin((deg * Math.PI) / 180) * r];
/** The tower's round wall between two bearings, a corner every `step` degrees or so. */
export function arc(from: number, to: number, r = RING_R, step = 5): P[] {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => polar(from + ((to - from) * i) / n, r));
}
/** How far a point is from a line, metres. */
export const off = (line: readonly P[], [x, z]: readonly number[]): number =>
  Math.min(...line.slice(1).map(([bx, bz], i) => {
    const [ax, az] = line[i];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
  }));
/** A line moved `d` metres out, away from the building on its right, its corners kept. */
export function out(line: readonly P[], d: number): P[] {
  const n = line.slice(1).map(([bx, bz], i) => {
    const [ax, az] = line[i];
    const l = Math.hypot(bx - ax, bz - az) || 1;
    return [(bz - az) / l, -(bx - ax) / l];
  });
  return line.map(([x, z], i) => {
    const a = n[Math.max(0, i - 1)];
    const c = n[Math.min(n.length - 1, i)];
    const k = d / Math.max(0.5, 1 + a[0] * c[0] + a[1] * c[1]);
    return [x + (a[0] + c[0]) * k, z + (a[1] + c[1]) * k];
  });
}
/** A point of the portal: `s` along its face (positive south), `d` out from it. */
export const portal = (s: number, d: number): P => {
  const [nx, nz] = [Math.cos(PORTAL.face), Math.sin(PORTAL.face)];
  return [PORTAL.at[0] + nx * d - nz * s, PORTAL.at[1] + nz * d + nx * s];
};

// ---- the plaza: `t` runs along the porte-cochere to the north-east, `n` out from its middle toward the corner of the street
const MID: P = [1492.5, -3544.4];
const N: P = [0.547, 0.837];
export const plaza = (t: number, n: number): P => [MID[0] + N[0] * n + N[1] * t, MID[1] + N[1] * n - N[0] * t];
/** Which way the front looks, as a turn about the upright (0 is south). */
export const FRONT_TURN = Math.atan2(N[0], N[1]);

/** LOOK!, three steel figures with rings for heads, in a round bed. */
export const LOOK = { at: plaza(2.2, 14), r: 2.3 } as const;
/** The round flower planters, three to a side. */
export const PLANTERS: readonly { at: P; r: number }[] = [
  { at: plaza(-10.5, 10), r: 2.4 }, { at: plaza(-10.5, 16.8), r: 2.6 }, { at: plaza(-23, 8), r: 2.2 },
  { at: plaza(10.5, 10), r: 2.4 }, { at: plaza(10.5, 16.8), r: 2.6 }, { at: plaza(23, 8), r: 2.2 },
];
export const VALET = { at: plaza(-8.2, 2.6) } as const;

/** The planted beds: the two that frame the way to the corner, and the one at the foot of the tower's wall. */
export const BEDS: readonly (readonly P[])[] = [
  [[1470, -3502.2], [1470, -3506.2], [1486, -3506.6], [1498, -3507.6], [1503.5, -3510.8], [1508, -3510.4], [1512.2, -3503.6], [1510.6, -3501.8], [1490, -3502]],
  [[1521.2, -3510.6], [1524.6, -3511], [1529, -3519.5], [1534.4, -3530], [1539.8, -3540], [1541.8, -3545], [1540.4, -3548.4], [1535.6, -3548.6], [1534.4, -3543], [1531.6, -3535], [1528.4, -3530], [1524.6, -3525], [1519.6, -3519.8], [1518.2, -3516.8]],
  [...arc(76, 120, 26, 11), ...arc(76, 120, 29.6, 11).reverse()],
];
/** Grass in front of the north wing, a paved T between its halves. */
export const LAWNS: readonly (readonly P[])[] = [
  [[1595.4, -3652.6], [1599.6, -3650.1], [1596.6, -3644.6], [1592.4, -3647.1]],
  [[1590.8, -3644], [1594.9, -3641.4], [1589.2, -3632.9], [1585.2, -3635.6]],
];

/** The Boulevard's west curb, north from the tower: [z, x]. */
export const CURB: readonly P[] = [[-3580, 1564.3], [-3590, 1569.8], [-3600, 1576.3], [-3620, 1588], [-3640, 1598.8], [-3660, 1609.8], [-3680, 1620.5], [-3700, 1631.3], [-3720, 1639.3], [-3750, 1644.5]];
export const curb = (z: number): number => {
  const i = Math.max(1, CURB.findIndex(([q]) => q <= z) < 0 ? CURB.length - 1 : CURB.findIndex(([q]) => q <= z));
  const [[z0, x0], [z1, x1]] = [CURB[i - 1], CURB[i]];
  return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
};
/** Fan palms along the curb of the north wing (they keep off the lamp posts and the bus shelter). */
export const STREET_PALMS: readonly { at: P; h: number }[] = [-3625, -3633, -3641, -3649, -3674, -3687.5].map((z, i) => ({ at: [curb(z) - 1.15, z], h: 9.5 + ((i * 7) % 4) * 0.8 }));
export const BED_PALMS: readonly { at: P; h: number }[] = [
  { at: [1476, -3504.3], h: 6.5 }, { at: [1488, -3504.4], h: 7.2 }, { at: [1501, -3505.6], h: 6.4 },
  { at: [1525.2, -3518.4], h: 6.6 }, { at: [1531.6, -3530.6], h: 7.4 }, { at: [1537.4, -3542], h: 6.8 },
];
/** Sago palms, in pairs by the planters. */
export const SAGOS: readonly P[] = [plaza(-7.2, 9.5), plaza(7.2, 9.5), plaza(-7.4, 19.4), plaza(7.4, 19.4), plaza(-15, 14), plaza(15, 14)];
/** Black posts along the corner of the Boulevard, steel ones across the walk where it meets the drive. */
export const POSTS: readonly P[] = Array.from({ length: 13 }, (_, i) => [1530 + i * 1.2, -3513 - i * 2.35] as P);
export const STEEL_POSTS: readonly P[] = [plaza(-3.6, 36.2), plaza(-1.2, 36.2), plaza(1.2, 36.2), plaza(3.6, 36.2), plaza(-5, 24.4), plaza(-1.7, 24.8), plaza(1.7, 24.8), plaza(5, 24.4)];
