/**
 * Places the builders note for the street's people (and, later, its animals): benches, valet stands, bellhop carts, taxi lines.
 * They are written while the Strip is built and read once, last, by streetCrowd.ts, so the people stand where the furniture
 * really is instead of at numbers copied from it. `yaw` is the way a person standing there faces (0 = +z, PI/2 = +x).
 */
export interface Spot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
/** A line of people waiting: `x, z` is the front, `dx, dz` the way the line runs back from it, `yaw` the way they face (toward the front), `n` how many fit. */
export interface QueueSpot extends Spot {
  dx: number;
  dz: number;
  n: number;
}
/** A waiting line at a show door; `usher` (a vest colour) puts a person in uniform just ahead of the front. */
export interface ShowLine extends QueueSpot {
  usher?: number;
}
export const lifeSpots = {
  /** a bench's centre and the way a person sitting on it faces */
  benches: [] as Spot[],
  /** a valet's place beside a podium, an attendant's place beside a luggage cart, the way they face */
  valets: [] as Spot[],
  bellhops: [] as Spot[],
  /** the waiting line at a taxi stand */
  taxiLines: [] as QueueSpot[],
  /** the waiting line at a show or box-office door: the front goes in now and then, the rest step up */
  showLines: [] as ShowLine[],
  /** Runtime, rewritten every frame by strip.ts: the Deuce buses standing at a stop right now (the line there boards) and the side of the Strip they are on (-1 west, 1 east). */
  busDwell: [] as Array<{ z: number; side: number }>,
};
