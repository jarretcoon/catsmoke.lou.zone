// South Point in numbers, world metres. The outlines are the map's (way/472813789 the casino, way/747285316 the hotel, both with their corners left out where they only
// step round a pipe); the tower's height is the builder's (25 floors) and Wikipedia's 245 feet; everything between is measured in photographs and in the aerial.
import type { P2 } from '../../districts/heroFaces.ts';

export const SOUTH_POINT = {
  id: 'valley-south-point',
  zone: 'South Point',
  origin: { x: -220, z: 11490 },
  site: { x0: -426, x1: -6, z0: 11378, z1: 11626 },
  /** The casino without its porch. */
  casino: [
    [-163.64, 11392.76], [-161.56, 11392.69], [-160.45, 11423.66], [-167.55, 11423.91], [-166.64, 11449.06], [-159.84, 11448.81], [-158.97, 11472.84], [-165.44, 11473.07],
    [-163.7, 11510.77], [-157.3, 11510.54], [-156.27, 11538], [-163, 11538.25], [-162.75, 11559.5], [-161.89, 11583.65], [-153.16, 11583.34], [-153.08, 11585.62],
    [-146.83, 11585.38], [-146.09, 11605.6], [-152.35, 11605.83], [-152.27, 11608.07], [-158.48, 11608.3], [-158.23, 11615.16], [-180.08, 11615.94], [-179.96, 11619.62],
    [-253.04, 11622.21], [-253.51, 11609], [-274.82, 11609.76], [-276.46, 11563.8], [-288.26, 11564.41], [-289.92, 11516.05], [-287.04, 11515.96], [-287.69, 11496.65],
    [-298.49, 11496.99], [-299.85, 11463.42], [-289.31, 11463.09], [-290.33, 11431.87], [-294.94, 11432.02], [-296.05, 11398.31], [-243.62, 11396.61], [-243.98, 11385.63],
    [-233.03, 11385.27], [-232.71, 11395.04], [-212.53, 11394.38], [-212.82, 11385.61], [-195.19, 11385.02], [-194.88, 11393.87], [-178.97, 11393.33], [-179.3, 11383.47],
    [-163.98, 11382.95],
  ] as readonly P2[],
  /** Its walls' height, up to the white cornice. */
  wall: 12.4,
  /** The porch over the drive: from the wall out to the Boulevard side. */
  porch: { half: 17, deep: 40.6, eaves: 6.4, rise: 6.2 },
  /** The hotel: a long house with another behind it, in the shape of a T. The frame stands in the long house's middle and looks east; `half` along it, `deep` across. */
  tower: { x: -310.54, z: 11491.93, out: [0.99917, -0.0408], half: 85.7, deep: 11.85, wing: { u0: -12.05, u1: 11.8, v0: -97.2, pier: -104.05, mid: 3.73 } },
  /** The low houses in the corner by the pool. */
  low: [
    [[-318.9, 11549.6], [-319.8, 11578.1], [-345.04, 11579.15], [-346.26, 11549.08]],
    [[-319.6, 11505], [-318.9, 11549.2], [-334.83, 11548.63], [-335.76, 11525.72], [-323.9, 11514.44]],
  ] as readonly (readonly P2[])[],
  /** Heights up the tower. */
  up: { base: 15.6, ledge: 16.3, row: 5.6, rows: 7, cornice: 55.5, strip: 56.3, frieze: 57.9, strip2: 61.3, band: 63, glass: 68.3, crown: 71.6, top: 74.7 },
  pylon: { x: -20.8, z: 11447.6, half: 7.7, deep: 1.35, h: 29 },
  /** The big pool with its lobes, the small one, the round spa. */
  pools: [
    [[-396, 11524], [-390, 11521.8], [-379, 11524], [-371, 11523], [-360, 11524.6], [-354.6, 11530], [-355.6, 11537], [-362, 11541], [-364.4, 11547.6], [-371, 11553], [-379.6, 11551.4], [-383, 11544.6], [-390, 11541.6], [-396.6, 11536]],
    [[-416.4, 11528.6], [-411, 11527.6], [-405.6, 11529], [-404.8, 11534.4], [-406.6, 11538.8], [-412, 11539.4], [-416.8, 11537]],
  ] as readonly (readonly P2[])[],
  bar: { x: -413, z: 11556, r: 5.6 },
  yard: [[-324.4, 11505.4], [-336.4, 11526], [-335.6, 11549.6], [-347, 11550], [-346.4, 11578.6], [-424, 11581.6], [-425.6, 11513], [-414.2, 11509]] as readonly P2[],
} as const;
