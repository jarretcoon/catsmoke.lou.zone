// What the ground is called round the Strip where no street is near: the cities and the big neighbourhoods of the valley, each by a point in its middle and how far it goes.
// Metres in the frame of src/realScale.ts (x east of the Welcome sign's meridian, z south).
export const TOWNS: readonly (readonly [name: string, x: number, z: number, r: number])[] = [
  ['Summerlin', -14200, -7300, 5200],
  ['Red Rock', -14500, -4600, 1500],
  ['Spring Valley', -6500, 760, 4300],
  ['Mountains Edge', -8600, 11850, 2900],
  ['Southern Highlands', -2900, 14400, 2600],
  ['Enterprise', -3400, 9400, 3300],
  ['Henderson', 17200, 9200, 6300],
  ['Green Valley', 8000, 9300, 4300],
  ['Anthem', 7500, 16000, 4000],
  ['Whitney', 12300, 1650, 2900],
  ['Sunrise Manor', 10150, -6100, 4300],
  ['North Las Vegas', 4700, -10400, 4300],
  ['Aliante', -900, -19000, 3300],
  ['Centennial Hills', -9650, -18300, 4600],
  ['Nellis', 12450, -13450, 3300],
  ['Paradise', 4750, 2300, 2600],
];
/** The part of the valley (x, z) lies in: the one whose middle is nearest for its size. */
export function townAt(x: number, z: number): string {
  let best = 1;
  let name = 'Las Vegas';
  for (const [n, tx, tz, r] of TOWNS) {
    const d = Math.hypot(x - tx, z - tz) / r;
    if (d < best) [best, name] = [d, n];
  }
  return name;
}
