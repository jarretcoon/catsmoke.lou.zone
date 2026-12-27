// Virgin Hotels Las Vegas (the Hard Rock Hotel until 2020), Paradise Road at Harmon, in numbers: heroVirgin.district.ts draws it. The outlines and the
// towers' heights are the map's (way/133757429, its parts 133757428, 133758151 and 1582229506, the canopy 133757524); the podium's height, the theater's
// box and what stands in the gardens are measured on photographs. World metres: x east, z south.
import { BAY, FRONT, RECESS, atDoor } from '../realMap/virginFacts.ts';
import type { Pt } from '../realMap/virginFacts.ts';

export type P = Pt;
export const ORIGIN = { x: 1654, z: 590 } as const;

/** The casino's low house, with the front door's recess let into it. */
export const PODIUM: readonly P[] = [
  [1606.7, 730.1], [1606.8, 724.6], [1571, 724.1], [1571, 660.5], [1497.2, 659.9], [1496.8, 649.4], [1496.8, 644.1], [1484.9, 644.2], [1484.9, 634.1], [1480.8, 634.1],
  [1480.7, 613.6], [1488.6, 613.5], [1488.6, 603.9], [1555.3, 603.8], [1555.4, 599.9], [1611, 599.7], [1611.2, 606.6], [1615.9, 606.6], [1613.4, 615.4], [1621.8, 614.8],
  [1630.1, 612.8], [1638.4, 609.8], [1645.2, 605.9], [1653, 600.5], [1658.9, 594.5], [1664.6, 587.3], [1668.9, 579.5], [1672.5, 570], [1674.8, 559], [1683.2, 485.4],
  [1654.5, 482.3], [1629, 479.9], [1629.4, 476.4], [1555, 469.8], [1557, 448], [1651.7, 456.4], [1651.9, 453.3], [1689, 457.4], [1688.6, 459.6], [1709.4, 461.8],
  [1712.8, 462.1], [1714.8, 442.8], [1747.8, 434.9], [1760.2, 488.4], [1781.1, 578.1], [1785.1, 577], [1786.6, 584.3], [1778.5, 586.5], [1792.4, 645.2], [1763.4, 652.5],
  [1752.9, 655.1], [1750.8, 655.7], [1743.9, 657.3], [1739.3, 658.1], [1736.3, 660], [1733.5, 659.7], [1729.2, 659], [1726.3, 656.6], [1722.3, 661], [1716.7, 666.5],
  [1709.7, 672.2], FRONT[1], atDoor(BAY, RECESS), atDoor(BAY, 0), atDoor(-BAY, 0), atDoor(-BAY, RECESS), FRONT[0], [1693.6, 683.6], [1689.8, 685.9], [1683.3, 689.5],
  [1677.3, 692.6], [1669, 695.8], [1665.5, 698.3], [1655.3, 709.8], [1655.4, 735.9], [1648.4, 736.4], [1642.5, 736.7], [1636.3, 736.5], [1629.9, 736.2], [1624.8, 735.4], [1619.9, 734.4],
];
export const PODIUM_Y = 9.6;
/** The Theater's taller box down Paradise Road, and the step in it at the corner. */
export const THEATER: readonly P[] = [[1714.8, 442.8], [1747.8, 434.9], [1760.2, 488.4], [1781.1, 578.1], [1785.1, 577], [1786.6, 584.3], [1778.5, 586.5], [1754, 592.4], [1738, 594], [1724, 520]];
export const THEATER_Y = 15.6;
export const CORNER: readonly P[] = [[1754, 592.4], [1778.5, 586.5], [1792.4, 645.2], [1763.4, 652.5]];
export const CORNER_Y = 13.2;

/** The curved tower of 1995: its face to the pool from north to south, its face to the drive from south to north. Eleven floors. */
export const POOL_FACE: readonly P[] = [[1683.2, 485.4], [1674.8, 559], [1672.5, 570], [1668.9, 579.5], [1664.6, 587.3], [1658.9, 594.5], [1653, 600.5], [1645.2, 605.9], [1638.4, 609.8], [1630.1, 612.8], [1621.8, 614.8], [1613.4, 615.4]];
export const DRIVE_FACE: readonly P[] = [[1622.3, 634.4], [1633.8, 632.5], [1646, 628.1], [1655.6, 623], [1666.1, 615.5], [1674.4, 607.4], [1682.1, 597.6], [1688.9, 585.5], [1693.5, 572.9], [1695.9, 560.4], [1705.1, 493.8]];
const SOUTH_END: readonly P[] = [[1613.6, 620.1], [1611.1, 620.2], [1611.5, 629.8], [1613.7, 629.7], [1613.9, 634.5]];
const NORTH_END: readonly P[] = [[1709, 463.1], [1693.7, 461.5], [1692.8, 468.2], [1689.3, 467.8], [1688.7, 473], [1684.9, 472.6]];
export const CURVE: readonly P[] = [...POOL_FACE, ...SOUTH_END, ...DRIVE_FACE, ...NORTH_END];
/** The plain ends between the two long faces. */
export const CURVE_ENDS: readonly (readonly P[])[] = [[POOL_FACE[11], ...SOUTH_END, DRIVE_FACE[0]], [DRIVE_FACE[10], ...NORTH_END, POOL_FACE[0]]];
export const CURVE_Y = 34;
/** Floors above the podium's roof line: where the first one's slab is, how many, and how far apart. */
export const FLOORS = { first: 4.6, n: 10, rise: 2.86 } as const;
/** The brown shaft of the lifts in the pool face, metres from its north end. */
export const SHAFT = [44, 48.4] as const;

/** The two blue glass slabs of 2009, 49 m; the north one's south face looks at the pool, the south one's at Harmon Avenue. */
export const NORTH_SLAB: readonly P[] = [[1649.8, 478.3], [1629.4, 476.4], [1555, 469.8], [1557, 448], [1651.7, 456.4]];
export const SOUTH_SLAB: readonly P[] = [[1601.1, 613.1], [1601.2, 633.6], [1484.9, 634.1], [1480.8, 634.1], [1480.7, 613.6], [1488.6, 613.5]];
export const SLAB_Y = 49;

/** The gold canopy: a folded sheet, low over the doors and high at its far end over the island. Corner by corner: x, z, height. */
export const CANOPY = {
  doorWest: [1693.4, 689.6, 6.3], doorEast: [1715.2, 675, 6.3], midWest: [1698.6, 702.4, 11.6], midEast: [1721.6, 689.4, 8.6], farWest: [1704.4, 713.2, 12.8], farEast: [1727.6, 702.8, 11],
} as const satisfies Record<string, readonly [number, number, number]>;

/** Sandstone: x, z, half its length, half its thickness, its height, and the way it runs (degrees from east toward south). */
export const STONES: readonly (readonly [number, number, number, number, number, number])[] = [
  [1717.4, 675.6, 4.6, 0.8, 12.2, -45], // the tall wall east of the doors, out toward the drive
  [1692.4, 690.6, 2.6, 0.7, 8.4, 60], // and the one west of them
  [1723, 698.6, 2.5, 0.75, 9.6, 59], // the canopy's slab on the island
  [1724.6, 669.6, 2.6, 0.6, 3.2, -32], // and two low ones before the plain wall, as beds
  [1733.8, 666, 1.9, 0.5, 2.2, 4],
];
/** The white block lattice that carries the canopy's high corner. */
export const LATTICE = { x: 1708.6, z: 703.6, half: 1.6, thick: 0.9, y: 12.2, turn: 59 } as const;
/** The stone with the name, on the west island before the drive. */
export const NAME_STONE = { x: 1692.8, z: 707.6, half: 3.4, thick: 0.9, y: 7.6, turn: -8 } as const;

export const ISLAND: readonly P[] = [[1707.2, 695.4], [1713, 691.4], [1722, 687.4], [1729.6, 685.2], [1732.4, 688], [1732.4, 701], [1729, 703.8], [1719, 704.6], [1712, 706.6], [1707.6, 708.8], [1705.8, 704]];
export const WEST_ISLAND: readonly P[] = [[1688.4, 705.6], [1696, 702.2], [1697.4, 703.4], [1698, 712.4], [1685.4, 712.4], [1680.6, 711.6]];
/** The desert beds along the walls and the Harmon front, as [middle x, z, half width, half depth]. */
export const BEDS: readonly (readonly [number, number, number, number])[] = [[1734, 664, 3.4, 1.4], [1682.6, 696.6, 2.6, 1.6], [1674.6, 702.6, 2, 1.4]];

/** The gardens between the towers: sand-coloured stone, with the pools and the lawn let into it. */
export const GARDEN: readonly P[] = [
  [1555.2, 470], [1629.2, 476.6], [1628.9, 480.1], [1654.5, 482.5], ...POOL_FACE, [1615.7, 606.7], [1611.3, 606.5], [1611, 599.8], [1555.3, 600], [1555.2, 603.7], [1488.7, 603.8], [1486.9, 581.2], [1555, 513.4], [1557.4, 476.8],
];
export const LAWN: readonly P[] = [[1622, 497], [1636, 492.6], [1652, 493.4], [1663, 498.6], [1666.4, 508], [1664, 524], [1660.6, 540], [1650, 546.6], [1636, 545], [1625.6, 538], [1620.4, 526], [1619.4, 510]];
/** The pools as the map draws them (way/133758063, way/133758065, relation/22175962): the stone is left out over their water. */
export const POOLS: readonly (readonly P[])[] = [
  [[1575.2, 488.2], [1577.6, 489.2], [1579.1, 490.4], [1580.6, 492.6], [1581.2, 495.2], [1581, 497.8], [1580.4, 499.2], [1578.9, 501.3], [1577.6, 502.3], [1575.3, 503.3], [1573.6, 503.5], [1570.9, 503.2], [1567.9, 501.4], [1565.9, 498.1], [1565.6, 495.9], [1566, 493.3], [1566.9, 491.4], [1568.7, 489.5], [1570.5, 488.5], [1573, 488]],
  [[1548.8, 546.2], [1553.1, 548.6], [1557.2, 553.2], [1559.9, 559.2], [1560.6, 564.7], [1559.9, 572.1], [1556.2, 577], [1550.7, 578.4], [1546.8, 577.9], [1538.9, 574.6], [1534.5, 574.6], [1530.2, 574.8], [1526.8, 573.8], [1522.7, 572.2], [1521.5, 568.1], [1522.9, 563.5], [1526.3, 558], [1535, 550.3], [1542.5, 545.9], [1545.9, 546.4]],
  [[1636.3, 563], [1641.7, 561.1], [1643.9, 560.4], [1644.3, 561.1], [1645.9, 561.6], [1647.5, 566.8], [1649.1, 566.3], [1650.2, 567.7], [1649.1, 569.4], [1647.4, 571], [1646.6, 573.3], [1643.4, 574.8], [1642.9, 575.9], [1643.8, 577.1], [1646.6, 578.5], [1647.7, 580.8], [1647.4, 582.8], [1645.3, 584.5], [1642.4, 585.2], [1639.7, 585.4], [1638, 586.5], [1636.7, 588.4], [1635.7, 590.4], [1634, 591.4], [1631.7, 591.5], [1629.5, 590.1], [1627.2, 589.1], [1625.8, 589.2], [1625.1, 591.5], [1624.2, 593], [1620.8, 593.6], [1618.7, 592.8], [1615.6, 589.1], [1615.6, 587.4], [1617.4, 586.2], [1619.9, 586], [1620.9, 585.4], [1620.8, 584.2], [1619.5, 583.7], [1619.1, 582.6], [1617.8, 581.5], [1617.6, 579.9], [1617, 579.2], [1620.1, 575.6], [1624, 572.1], [1625.3, 573], [1626.8, 573.2], [1628.4, 574.9], [1627.7, 575.2], [1626.9, 576.8], [1627.3, 578.1], [1628.7, 578.6], [1630.4, 578.6], [1632.9, 577], [1633.6, 575.8], [1633.2, 574.6], [1634.2, 573.9], [1634.8, 572.5], [1634.6, 570.9], [1634.1, 570.1], [1633.1, 569.6], [1632.8, 568.7], [1633.2, 567.3], [1632.8, 566.4], [1631.6, 565.8]],
];
/** The terrace house between the pools, with a glass-sided pool on its roof (way/133758066). */
export const TERRACE: readonly P[] = [[1573.7, 519.9], [1560.8, 532.5], [1548.6, 520.1], [1561.5, 507.5]];
export const TERRACE_Y = 4.4;
/** The gate house at the west end (way/1509415874), banded stone: where the towels are handed out when somebody is there. */
export const GATE: readonly P[] = [[1487.9, 584.4], [1483.6, 588.3], [1480.2, 584.4], [1493.7, 571.4], [1501, 579.1], [1497.1, 583.5], [1495.2, 581.1], [1489.9, 586.4]];
export const GATE_Y = 3.6;
/** White cabanas in a row between the lawn and the pools, looking at the lawn: x of their fronts, then where the row runs. */
export const CABANAS = { x: 1612.6, z0: 498, z1: 540, n: 7, wide: 4.4, deep: 3.4, h: 2.9 } as const;
/** "Money, Baby!": the sports bar's corner by the main pool. */
export const MONEY = { x0: 1602.4, x1: 1611, z: 599.75 } as const;

/** Palms in the gardens and before the doors: x, z, height. */
export const PALMS: readonly (readonly [number, number, number])[] = [
  // the island and the walls of the drive
  [1707.4, 696.4, 14.6], [1715, 694, 13.2], [1729, 686.6, 11.4], [1728.6, 700, 12.4], [1696.4, 709.4, 13.6], [1686.6, 709.6, 9.4], [1721.2, 664.4, 9.6], [1729.4, 664.8, 10.6], [1737, 663.6, 9], [1680.6, 699, 9.4], [1672.4, 704, 10.6],
  // round the lawn
  [1616.4, 495, 11], [1629, 489.4, 12.6], [1644, 488.6, 10.4], [1658.6, 489.6, 12], [1671.4, 496, 11.4], [1671.6, 512, 13], [1668.6, 530, 10.6], [1666.8, 545.6, 12.2], [1655, 551.4, 11], [1641, 551.8, 12.8], [1627.6, 547.4, 10.8], [1615.6, 545, 12.4],
  // between the pools
  [1606, 496.6, 11.8], [1600.4, 506, 10.4], [1605.4, 517, 12.6], [1598.8, 528, 11.2], [1604.6, 540, 13], [1596.4, 551, 10.8], [1606.4, 556, 11.8], [1600, 566, 12.8], [1605.6, 577, 10.4], [1597.4, 585.4, 11.6], [1590, 494, 12.4], [1588.4, 508, 11], [1584.4, 522, 12.8], [1590.6, 536, 10.2],
  [1583, 547, 11.6], [1589.6, 560, 13], [1580.2, 571.6, 11], [1587.4, 583, 12.2], [1574, 541, 12], [1571.6, 556, 10.6], [1570.8, 584, 12.6], [1558, 589.4, 11.2], [1542, 588.6, 12], [1526.6, 589.4, 10.4], [1511.6, 586.4, 12.6], [1508.6, 572.6, 11.4], [1511.8, 560, 12], [1522.4, 547.4, 11.4],
  [1533.4, 538.6, 12.8], [1546.6, 536.6, 10.8], [1561, 542.6, 11.6], [1564.4, 480.4, 10.4], [1580, 481.6, 12], [1597, 483.6, 11], [1613.6, 484.6, 12.4],
  // and round the main pool
  [1660.4, 562, 11.8], [1658.4, 577, 10.6], [1649.6, 594.6, 11.8], [1636.4, 601.4, 12.6], [1622.6, 603.6, 10.8], [1611.8, 591, 11.6],
];

/** Lamp posts, and who stands about: x, z, the way they look. */
export const LAMPS: readonly P[] = [[1682.6, 710.6], [1731.4, 692.6], [1741, 667.6], [1617.2, 503.6], [1617.2, 534.6], [1669, 520.4], [1655.4, 556.4], [1608.6, 566.4], [1594, 520], [1577.4, 560.6], [1517.4, 578.6]];
export const WAITING: readonly (readonly [number, number, number])[] = [[1697.6, 684.2, 0.6], [1709.6, 676.6, 0.3], [1710.8, 677.4, -1.9], [1715.6, 681.6, -2.2], [1731, 697, 1.3]];
