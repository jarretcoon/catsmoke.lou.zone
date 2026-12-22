// Where an open cabin's seats stand, front to back (vehicles.ts cabinInterior). Plain numbers, so checks/unit can walk every case.

/** Lou's head from his seat point, as drawn (measured in the sedan, sports car, I-PACE and Uber sedan): it starts this far ahead of the point... */
export const HEAD_BACK = 0.07;
/** ...and reaches this far ahead of it. Its underside is HEAD_FLOOR above the point. */
export const HEAD_REACH = 0.56;
export const HEAD_FLOOR = 0.55;
/** A front seat from its z: the leaning back and headrest reach this far behind it, its foot this far ahead. */
export const SEAT_BACK = 0.19;
export const SEAT_FRONT = 0.05;

/**
 * `louZ` is Lou's seat point at the wheel, `zR` the rear bench. The rider sits between the bench and the front row, which moves forward with
 * the bench. The driver's seat does not: Lou is in front of it wherever the bench is. The passenger's keeps its place, but where a rider's
 * head would be in it, it is only as tall as the underside of his head.
 */
export function cabinSeats(louZ: number, zR: number, rider: boolean): { driverZ: number; passengerZ: number; passengerLow: boolean; riderZ: number } {
  const passengerZ = Math.max(louZ - 0.45, zR + 0.55);
  const riderZ = (passengerZ + zR) / 2 - 0.04;
  return { driverZ: louZ - 0.45, passengerZ, passengerLow: rider && passengerZ - SEAT_BACK < riderZ + HEAD_REACH, riderZ };
}
