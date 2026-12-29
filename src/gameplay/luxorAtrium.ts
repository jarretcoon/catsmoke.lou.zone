// The Luxor's atrium at true size, the numbers its rooms (insides.ts) and what is built in them (src/districts/insideLuxor*.ts) share. No three.js: plain data.
export const LUXOR_ATRIUM = {
  /** The middle of the pyramid's floor in the old map's numbers: (-280.5, 2156) on the true-size map. */
  x: -140,
  z: 1724 / 3,
  /** The floor under the galleries reaches this far from the middle, every way. */
  half: 76,
  /** The attractions level's floor, over the casino. */
  deck: 7,
  /** The lowest gallery, how many there are, and how high each is. */
  first: 9.9,
  floors: 26,
  step: 2.9,
  /** How far a gallery's railing is from the middle at height `y`: the slope of the glass, with the rooms in between. */
  railing: (y: number): number => 78 - 0.8505 * y,
};
