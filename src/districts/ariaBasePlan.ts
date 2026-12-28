// ARIA's low buildings behind the Shops at Crystals, in world metres (heroAriaBase.district.ts builds them; its towers are heroCityCenter's). The map has one
// outline round everything, pool garden and all; here it is taken apart after the USGS aerial and photographs: the casino's base with the C of glass over its
// drop-off, the spa along the garden's north side, the garden with its four pools, the convention center with the pleated glass front, and the theater's drums.
type P = readonly [number, number];

/** Outlines run clockwise on the map (x to the right, z down). */
export const ARIA_BASE = {
  id: 'hero-aria-base',
  zone: 'ARIA Resort & Casino',
  origin: { x: -440, z: 870 },
  site: { x0: -641, x1: -254, z0: 665, z1: 1084 },
  /** What the map calls the pieces that this district draws. */
  ways: ['way/52175576', 'way/463856739', 'way/1436983791'],
  /** Heights: the base, the spa, the convention center, the theater's foot, the garden's screen. */
  base: 20, spa: 13, hall: 22, stage: 13, screen: 7.5,
} as const;

/** The middle of the round drop-off, where the fountain stands. */
export const ROUND: P = [-275.5, 842.5];

export const MAIN: readonly P[] = [
  [-522, 807.9], [-498.5, 807.9], [-462.9, 807], [-455, 787.1], [-448.6, 789.3], [-444.7, 789.8], [-440.2, 789.9], [-433.9, 790.4], [-429.4, 790.1], [-431.6, 778.3], [-424.4, 777.8],
  [-421.5, 776.9], [-418.7, 775.7], [-415.1, 774.5], [-410.7, 772.3], [-406.8, 769.8], [-402.9, 766.9], [-400.6, 765.4], [-398.3, 763], [-394.6, 758.4], [-390, 753.1], [-386.6, 747.9],
  [-383.9, 742.6], [-383, 738.5], [-375.7, 736.9], [-364.6, 697.8], [-362.4, 689.3], [-355.1, 682.5], [-350.9, 674.3], [-336.5, 667.1], [-336.1, 670.8], [-322.1, 667.9], [-311.4, 666.1],
  [-306.1, 665.5], [-298.6, 665.2], [-293.6, 665.5], [-288, 666.5], [-282.4, 667.9], [-276, 669.3], [-270.2, 671.1], [-263.7, 673.6], [-263.3, 679.7], [-256.4, 680.5], [-254.4, 699],
  [-254.4, 726.5], [-265.1, 726.4], [-265.8, 739.6], [-267.1, 789.8], [-274.4, 789.5], [-277, 789.7], [-281.6, 790.1], [-284.6, 790.8], [-288.1, 791.6], [-291.9, 792.9], [-294.4, 793.8],
  [-299.2, 796], [-303, 798.3], [-306.1, 800.4], [-309.4, 803.1], [-311.3, 804.9], [-315.1, 809], [-317.7, 812.4], [-320.8, 817.1], [-322.6, 820.5], [-324.5, 825.2], [-326.2, 830.6],
  [-327.5, 837.7], [-327.9, 842.6], [-327.7, 848.3], [-326.9, 854], [-326.5, 856], [-325, 861.5], [-322.9, 866.6], [-320.2, 871.8], [-318.1, 875], [-315.8, 878], [-314.2, 879.9],
  [-313.2, 881], [-309.3, 884.8], [-306.4, 887.2], [-303.3, 889.4], [-300.1, 891.3], [-296.8, 893], [-290.1, 895.7], [-284.4, 897.2], [-277.1, 898.2], [-269.8, 898.2], [-307.4, 944.9],
  [-337.6, 943.8], [-385.2, 944.9], [-455, 944.9], [-453.5, 930], [-460, 908], [-470, 885], [-478, 870], [-505, 864], [-522, 857], [-530.5, 856],
  [-530.5, 840.7], [-522, 840],
];

/** The spa: a long wing with the steel trellis of its roof curving along the garden, its own roof behind that. */
export const SPA: readonly P[] = [
  [-640.6, 816.8], [-633, 808.6], [-609, 809.1], [-522, 807.9], [-522, 840], [-530.5, 840.7], [-530.5, 856], [-539.9, 856.3], [-551.2, 855.4], [-563, 854.1], [-581, 849.5], [-595.4, 845],
  [-612.5, 837.8], [-627.5, 829],
];
/** The trellis over it: the line of its edge by the garden and of its other edge. */
export const TRELLIS: readonly (readonly [garden: P, inner: P])[] = [
  [[-640.6, 816.8], [-629.6, 809.6]], [[-627.5, 829], [-612.8, 821.1]], [[-612.5, 837.8], [-600.4, 827.7]], [[-595.4, 845], [-589, 832.4]], [[-581, 849.5], [-575, 836.2]],
  [[-563, 854.1], [-560, 839]], [[-551.2, 855.4], [-549, 840.5]], [[-539.9, 856.3], [-535, 840.9]],
];

/** The pleats of the convention center's glass front, west to east: each comes out toward the garden as it goes east, then steps back. */
const PLEATS = [-633, -603, -576, -556, -537, -519, -501, -483, -464] as const;
const FRONT = 967;
export const HALL: readonly P[] = [
  ...PLEATS.slice(0, -1).flatMap((x, i): P[] => [[x, FRONT], [PLEATS[i + 1], FRONT - 5]]),
  [-464, FRONT], [-456.9, FRONT], [-456.6, 1083.5], [-632.2, 1083.9], [-632.4, 1057.8], [-632.9, 978.9],
];
export const THEATER: readonly P[] = [
  [-455, 944.9], [-385.2, 944.9], [-385.1, 949.2], [-384.7, 1016.4], [-385.6, 1023.6], [-388.8, 1029], [-394.6, 1033], [-400.4, 1035.2], [-444.5, 1034.8], [-449.2, 1032.2], [-453.4, 1017.5],
  [-456.9, 1016.6], [-456.9, 967],
];
/** Its drums: middle, half sizes, top. */
export const DRUMS = [{ x: -426, z: 966, rx: 26, rz: 25, y: 22 }, { x: -425, z: 1005, rx: 30, rz: 24, y: 27 }] as const;

/** The garden's bounds: the screen toward the freeway side runs along its west; Lou comes in by a gate in it. */
export const GARDEN: readonly P[] = [
  [-639, 831], [-627.5, 829], [-612.5, 837.8], [-595.4, 845], [-581, 849.5], [-563, 854.1], [-551.2, 855.4], [-539.9, 856.3], [-530.5, 856], [-522, 857], [-505, 864], [-478, 870], [-470, 885],
  [-460, 908], [-453.5, 930], [-455, 944.9], [-456.9, 967], [-464, 967], ...PLEATS.slice(0, -1).map((x, i): readonly [number, number] => [x, PLEATS[i + 1]]).reverse().flatMap(([a, c]): P[] => [[c, FRONT - 5], [a, FRONT]]),
];
export const GATE = { x: -634.8, z: 931, half: 2.8 } as const;
export const SCREEN: readonly (readonly [P, P])[] = [[[-639.2, 831], [-634.92, GATE.z - GATE.half]], [[-634.68, GATE.z + GATE.half], [-633.2, 966]]];

/** The mapped pools (the ground draws their water; the garden's floor leaves them open). */
export const POOLS: readonly { way: string; o: readonly P[] }[] = [
  { way: 'way/463842644', o: [[-604.5, 867.9], [-596.8, 869.7], [-596.1, 870.5], [-595.8, 871.7], [-595.6, 876.4], [-596, 882.5], [-596.4, 884.2], [-599.2, 884.5], [-603.1, 876.5], [-604.6, 871.1], [-604.9, 869.2]] },
  { way: 'way/463842738', o: [[-561.6, 886.6], [-559.6, 884.7], [-553.5, 879.9], [-547.5, 876.4], [-540.4, 873.7], [-538.9, 872.9], [-536.9, 873.3], [-534.7, 874], [-533.1, 876.4], [-533.1, 879.6], [-535, 882.8], [-539.6, 887.7], [-542.5, 889], [-559.3, 889.6], [-560.8, 889.4], [-561.6, 888.2]] },
  { way: 'way/463842885', o: [[-600.1, 930.4], [-600, 928.8], [-598.7, 927.4], [-590.4, 922], [-581.3, 917.9], [-568.8, 914.4], [-561.9, 913.9], [-560.5, 914.2], [-559.6, 915.2], [-559.6, 916.3], [-559.8, 917.6], [-561.8, 919.3], [-565.9, 922.4], [-573, 925.9], [-577.4, 927.7], [-584.1, 929.9], [-590.6, 931.4], [-595.8, 931.9], [-598.4, 932]] },
  { way: 'way/463843000', o: [[-520.3, 920.7], [-518, 918.6], [-510.3, 914.4], [-503.4, 911.7], [-497.3, 910.2], [-492.2, 909.7], [-489.4, 910.4], [-487, 911.8], [-484.6, 914.2], [-484, 916.8], [-484.2, 920.6], [-485.1, 923.1], [-486.7, 925.3], [-490.1, 927], [-492.3, 927.7], [-503.5, 928], [-510.4, 927], [-515.9, 925.9], [-518.6, 925.2], [-520.1, 924.1], [-520.8, 922.6]] },
];
/** How wide the paving lies round each. */
export const DECK = 6.4;
/** The white sail over the garden's cafe: its corners. */
export const SAIL: readonly P[] = [[-566, 936.5], [-549, 930], [-529, 941.5], [-529, 952], [-562.5, 952.5]];
/** The walks of the garden, each a line and its width. */
export const WALKS: readonly { line: readonly P[]; w: number }[] = [
  { w: 4.4, line: [[-634, 931], [-621, 930], [-617, 914], [-606, 901], [-584, 900.5], [-560, 902], [-538, 903], [-520, 899], [-503, 893], [-486, 890]] },
  { w: 3.2, line: [[-606, 901], [-606, 889]] },
  { w: 3.2, line: [[-560, 902], [-550, 896]] },
  { w: 3.6, line: [[-538, 903], [-534, 918], [-535, 934], [-546, 946], [-566, 949], [-590, 950], [-618, 949], [-621, 930]] },
  { w: 3.6, line: [[-531, 947], [-505, 950], [-474, 948], [-470, 930], [-480, 904], [-486, 890]] },
];

/** The C of glass over the drop-off, in pairs: where a rib leaves the wall, and its free end; then the wide fan of it on the north side. */
export const CANOPY: readonly (readonly [wall: P, free: P])[] = [
  [[-267, 890.5], [-269.4, 877]], [[-277.5, 891], [-275.8, 877.6]], [[-284.7, 890.7], [-282.3, 877.1]], [[-291.8, 888.6], [-287.4, 875.6]], [[-298.3, 885.9], [-291.9, 873.6]], [[-304.4, 881.9], [-296.2, 870.8]],
  [[-309.8, 877.6], [-300, 867.6]], [[-314.4, 872.3], [-303.4, 863.9]], [[-318.2, 866.4], [-306.2, 859.6]], [[-321.2, 859.9], [-308.4, 855]], [[-323.4, 853], [-309.8, 850]], [[-324.4, 845.8], [-310.4, 845]],
  [[-324.4, 838.7], [-310.3, 839.9]], [[-323.2, 831.6], [-309.4, 834.9]], [[-321.2, 824.9], [-307.9, 830.1]], [[-318, 819], [-305.5, 826.4]],
];
export const FAN: readonly (readonly [wall: P, free: P])[] = [
  [[-316.4, 810.6], [-285.7, 836.2]], [[-305.4, 800], [-283.4, 833.6]], [[-291.9, 792.9], [-280, 831.4]], [[-277, 789.7], [-276, 830.6]], [[-267.1, 789.8], [-273.4, 830.7]], [[-257.4, 791.8], [-271.2, 831.4]],
];
/** And over the drive on the Harmon side, by the Sky Suites. */
export const HARMON: readonly (readonly [wall: P, free: P])[] = [
  [[-429.4, 789], [-453, 768]], [[-425.6, 778], [-449.5, 760]], [[-421.5, 776.9], [-444, 753.5]], [[-415.1, 774.5], [-436, 747.5]], [[-408, 770.6], [-428, 742.5]], [[-400.6, 765.4], [-419, 738]], [[-394.6, 758.4], [-411.5, 734]],
  [[-388.5, 750.8], [-406, 731]], [[-383.9, 742.6], [-401, 727]],
];
/** The leaning columns: under the C, two rings under the fan, and by the wall on the Harmon side. Angles (degrees) and distances from the fountain, or places. */
const at = (deg: number, r: number): P => [ROUND[0] + Math.cos((deg * Math.PI) / 180) * r, ROUND[1] + Math.sin((deg * Math.PI) / 180) * r];
export const COLUMNS: readonly { at: P; to: P; y: number }[] = [
  ...[104, 119, 134, 149, 164, 196].map((d) => ({ at: at(d, 38.6), to: at(d, 41.5), y: 10.6 })),
  ...[222, 238, 254, 270, 286].map((d) => ({ at: at(d, 38.6), to: at(d, 41), y: 10.2 })),
  ...[230, 250, 270, 290].map((d) => ({ at: at(d, 24.6), to: at(d, 22.6), y: 13.3 })),
  ...([[-430.5, 782.5], [-425.6, 772.4], [-419, 767.5], [-411, 762.5], [-402.8, 758.4], [-395.6, 751.4]] as const).map((p): { at: P; to: P; y: number } => ({ at: p, to: [p[0] - 0.9, p[1] - 1.2], y: 10.2 })),
];

/** The garden's trees: kind (plantingKit: 1 date palm, 2 leafy, 4 pine, 7 shrub), x, z, height. Sown on a loose grid, off the pools with their decks, the walks, the sail and the walls. */
export function gardenPlan(): number[] {
  const out: number[] = [];
  const hash = (a: number, b: number): number => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
  const seg = (x: number, z: number, [ax, az]: P, [cx, cz]: P): number => { const [dx, dz] = [cx - ax, cz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  const inside = (ring: readonly P[], x: number, z: number): boolean => ring.reduce((on, [ax, az], i) => { const [cx, cz] = ring[(i + 1) % ring.length]; return az > z !== cz > z && x < ((cx - ax) * (z - az)) / (cz - az) + ax ? !on : on; }, false);
  const off = (ring: readonly P[], x: number, z: number): number => Math.min(...ring.map((p, i) => seg(x, z, p, ring[(i + 1) % ring.length])));
  for (let i = 0; i < 26; i++) for (let j = 0; j < 20; j++) {
    const [u, v, w] = [hash(i, j), hash(i + 40, j), hash(i, j + 40)];
    const [x, z] = [-636 + (i + 0.15 + u * 0.7) * 7.2, 834 + (j + 0.15 + v * 0.7) * 7];
    if (!inside(GARDEN, x, z) || off(GARDEN, x, z) < 2.6) continue;
    const pool = Math.min(...POOLS.map((p) => (inside(p.o, x, z) ? -1 : off(p.o, x, z))));
    const walk = Math.min(...WALKS.flatMap((k) => k.line.slice(1).map((q, n) => seg(x, z, k.line[n], q) - k.w / 2)));
    if (pool < DECK + 0.6 || walk < 1.1 || inside(SAIL, x, z) || off(SAIL, x, z) < 3) continue;
    if (w < 0.34) out.push(4, x, z, 8 + u * 4);
    else if (w < 0.6) out.push(1, x, z, 7 + u * 3);
    else if (w < 0.78) out.push(2, x, z, 6 + u * 2.5);
    else out.push(7, x, z, 0.8 + u * 0.4);
  }
  return out.map((n) => Math.round(n * 100) / 100);
}
