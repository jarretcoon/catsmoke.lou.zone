// Durango in numbers, world metres. The outlines are the map's (way/1170364751 the casino, the hotel and the garage in one, way/1221586029 the roof over the hotel's drive); the
// hotel is 211 feet tall with 15 floors (the county's papers of 2021, Skyscraperpage); the rest is measured in photographs and in the aerial of September 2025. It stands as it
// opened in December 2023: the second garage and the hall south of it, built since, are not on the map.
import type { P2 } from '../../districts/heroFaces.ts';

export const DURANGO = {
  id: 'valley-durango',
  zone: 'Durango Casino & Resort',
  origin: { x: -9880, z: 5690 },
  site: { x0: -10044, x1: -9630, z0: 5504, z1: 5884 },
  house: [
    [-10028.96, 5624.1], [-10028.78, 5533.41], [-10029.08, 5527.95], [-10029.11, 5511.95], [-10027.33, 5510.11], [-10024.27, 5510.12], [-10024.25, 5504.85], [-9937.79, 5505.22],
    [-9937.81, 5511.29], [-9932.85, 5511.31], [-9933.35, 5600.44], [-9933.29, 5617.96], [-9926.09, 5617.99], [-9926.11, 5625.62], [-9904.63, 5625.71], [-9890.08, 5639.85],
    [-9839.46, 5640.58], [-9839.38, 5634.27], [-9809.59, 5634.7], [-9795.62, 5630.76], [-9786.84, 5661.6], [-9789, 5662.87], [-9793.41, 5679.45], [-9799.66, 5677.8],
    [-9803.2, 5691.14], [-9796.84, 5692.82], [-9801.75, 5711.29], [-9827.21, 5704.58], [-9826.89, 5723.44], [-9820.93, 5723.34], [-9803.07, 5728.13], [-9808.63, 5748.65],
    [-9818.06, 5746.12], [-9818.07, 5755.29], [-9811.8, 5755.31], [-9811.84, 5778.31], [-9883.34, 5778.16], [-9883.36, 5786.92], [-9916.07, 5786.44], [-9931.44, 5786.82],
    [-9931.46, 5799.87], [-9955.14, 5799.82], [-9955.11, 5786.41], [-9972.85, 5786.37], [-9972.87, 5795.95], [-9991.25, 5795.92], [-9991.23, 5786.66], [-10003.02, 5786.64],
    [-10002.82, 5695.58], [-9999.57, 5695.59], [-9999.4, 5624.16],
  ] as readonly P2[],
  porte: [
    [-9906.85, 5786.46], [-9906.84, 5793.74], [-9902.64, 5793.73], [-9902.61, 5815.71], [-9922.66, 5815.73], [-9922.69, 5793.62], [-9916.06, 5793.62], [-9916.07, 5786.44],
  ] as readonly P2[],
  /** The same outline cut into its houses: the garage, the high casino, the two low wings with the restaurants north and south of the door. */
  garage: [
    [-10028.96, 5624.1], [-10028.78, 5533.41], [-10029.08, 5527.95], [-10029.11, 5511.95], [-10027.33, 5510.11], [-10024.27, 5510.12], [-10024.25, 5504.85], [-9937.79, 5505.22],
    [-9937.81, 5511.29], [-9932.85, 5511.31], [-9933.35, 5600.44], [-9933.29, 5617.96], [-9933.29, 5624.16],
  ] as readonly P2[],
  main: [
    [-9933.29, 5624.16], [-9933.29, 5617.96], [-9926.09, 5617.99], [-9926.11, 5625.62], [-9904.63, 5625.71], [-9890.08, 5639.85], [-9839.46, 5640.58], [-9839.4, 5778.25],
    [-9883.34, 5778.16], [-9883.36, 5786.92], [-9916.07, 5786.44], [-9931.44, 5786.82], [-9931.46, 5799.87], [-9955.14, 5799.82], [-9955.11, 5786.41], [-9972.85, 5786.37],
    [-9972.87, 5795.95], [-9991.25, 5795.92], [-9991.23, 5786.66], [-10003.02, 5786.64], [-10002.82, 5695.58], [-9999.57, 5695.59], [-9999.4, 5624.16],
  ] as readonly P2[],
  north: [
    [-9839.46, 5640.58], [-9839.38, 5634.27], [-9809.59, 5634.7], [-9795.62, 5630.76], [-9786.84, 5661.6], [-9789, 5662.87], [-9793.41, 5679.45], [-9799.66, 5677.8],
    [-9803.2, 5691.14], [-9796.84, 5692.82], [-9801.75, 5711.29], [-9827.21, 5704.58], [-9827.05, 5714], [-9839.42, 5714],
  ] as readonly P2[],
  south: [
    [-9839.42, 5714], [-9827.05, 5714], [-9826.89, 5723.44], [-9820.93, 5723.34], [-9803.07, 5728.13], [-9808.63, 5748.65], [-9818.06, 5746.12], [-9818.07, 5755.29],
    [-9811.8, 5755.31], [-9811.84, 5778.31], [-9839.4, 5778.25],
  ] as readonly P2[],
  walls: { garage: 15, main: 14, wing: 8.2 },
  /** The hotel: a slab from north to south, its long sides look east and west. Heights: the lowest pane's foot, seven rows of two floors each, the white band, the crown of split stone, the roof's edge at its highest. */
  tower: { x0: -9955.14, x1: -9931.46, z0: 5740, z1: 5799.85, foot: 9, floor: 3.1, body: 54.3, band: 56.1, low: 60.3, top: 64.3 },
  /** The roof over the hotel's drive: its trellis, and the dark band that stands on it. */
  canopy: { y: 6.4, thick: 0.9, band: 2.3 },
  /** The white blocks before the garage, with the name. */
  screen: { z: 5556, half: 7.6, h: 17.4 },
  /** The two road signs: by the beltway's frontage road and by Durango Drive. `out`: the way the front looks; `s`: their size, the first one is 38 m high. */
  signs: [
    { x: -9766, z: 5541, out: [0.891, 0.454], s: 1 },
    { x: -9645.4, z: 5737.5, out: [0, 1], s: 0.7 },
  ] as const,
  /** Private drives: the one along the front, the one from the north corner, the two from Durango Drive on both sides of palms, the hotel's loop. */
  drives: [
    { wide: 11.6, line: [[-9778.6, 5536], [-9778.4, 5600], [-9776.8, 5640], [-9776.6, 5662], [-9782, 5685], [-9787.4, 5706], [-9788.2, 5726], [-9787, 5746], [-9783.6, 5768], [-9780.4, 5790], [-9777, 5830], [-9773, 5872]] },
    { wide: 8.4, line: [[-9770.8, 5647], [-9631, 5647]] },
    { wide: 7.6, line: [[-9780.2, 5751.6], [-9631, 5751.6]] },
    { wide: 7.6, line: [[-9777.8, 5767], [-9631, 5767]] },
    { wide: 7, line: [[-9920, 5953], [-9920, 5868]] },
    { wide: 7, line: [[-9920, 5864.2], [-9930, 5861.6], [-9937.6, 5855], [-9941.2, 5846], [-9941.6, 5826], [-9939, 5813.6], [-9933, 5806.6], [-9925, 5804.4], [-9901, 5804.4], [-9895.6, 5807.4], [-9892.6, 5813.4], [-9892.4, 5828], [-9896, 5846], [-9902, 5856.4], [-9910, 5862.4], [-9920, 5864.2]] },
  ] as readonly { readonly wide: number; readonly line: readonly P2[] }[],
  /** Strips of green between them, x0, x1, z0, z1. */
  strips: [
    [-9768, -9642, 5756.2, 5762.2], [-9767, -9654, 5742.6, 5746.8], [-9766, -9642, 5771.8, 5775.8], [-9766, -9642, 5638, 5641.8], [-9766, -9642, 5652.2, 5656.4],
    [-9769, -9765, 5660, 5672], [-9773, -9769, 5682, 5694], [-9777, -9773, 5702, 5714], [-9777.4, -9773.4, 5722, 5736],
  ] as readonly (readonly [number, number, number, number])[],
  /** The trees inside the hotel's loop. */
  island: { x: -9917.6, z: 5834.4, a: 17, c: 17.4 },
  /** The Bel-Aire Backyard: deck, water, its two white pavilions, the lawn. */
  yard: {
    deck: [[-10038, 5798.6], [-9974, 5798.6], [-9974, 5852.4], [-10038, 5852.4]],
    pool: [[-10008.4, 5815.6], [-10001.4, 5815.6], [-10001.4, 5806], [-9992, 5806], [-9992, 5839.4], [-9998.4, 5839.4], [-9998.4, 5849], [-10008.4, 5849]],
    spa: [[-10019, 5822], [-10015.6, 5822], [-10015.6, 5828], [-10019, 5828]],
    bar: { x: -9992.6, z: 5845.4, w: 9.4, d: 9 },
    hut: { x: -10005.6, z: 5808.6, w: 9, d: 9.6 },
    lawn: [[-10022, 5853.4], [-9986, 5853.4], [-9986, 5877.6], [-10022, 5877.6]],
  } as { readonly deck: readonly P2[]; readonly pool: readonly P2[]; readonly spa: readonly P2[]; readonly bar: { readonly x: number; readonly z: number; readonly w: number; readonly d: number }; readonly hut: { readonly x: number; readonly z: number; readonly w: number; readonly d: number }; readonly lawn: readonly P2[] },
} as const;
