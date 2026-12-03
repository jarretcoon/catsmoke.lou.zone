import type { WorldBuilder } from './builder';
import { parkingGarage } from './backOfHouse';
import { Merger, palmInto } from './southKit';
import { signBoard } from './westKit';

/**
 * Excalibur Self Parking (x −158…−108, z 489…519), Reno Ave's north side: a garage Lou can walk up (ramps, four
 * decks, parked cars, roof lights), in place of the old solid street garage. The stair/elevator tower that the
 * garage kit adds past its south wall (z 519…524) used to run into Reno Ave's north walk (z 524.4…526.8), so the
 * garage stands six metres further north than the old block, with a planted strip between it and the walk.
 */
export function buildExcaliburGarage(b: WorldBuilder): void {
  parkingGarage(b, -158, -108, 489, 519, 4, 'Excalibur Self Parking', '+z', 207);
  // Excalibur-red boards: on the tower's face to Reno Ave, on the west face to Frank Sinatra Dr, and the way in
  signBoard(b, 'EXCALIBUR', '#5a0c0c', '#f6e2a0', 4.0, 0.9, -110.5, 9.2, 523.64, 0, 'SELF PARKING', 0.12);
  signBoard(b, 'EXCALIBUR SELF PARKING', '#5a0c0c', '#f6e2a0', 7.6, 1.0, -158.12, 8, 504, -Math.PI / 2, 'GUEST & EMPLOYEE • HEIGHT 7 FT', 0.15);
  signBoard(b, 'EXCALIBUR SELF PARKING', '#5a0c0c', '#f6e2a0', 5.2, 0.8, -155, 5.4, 488.88, Math.PI, 'ENTER HERE • TICKET REQUIRED', 0.12);

  // palms in the strip between the garage and the walk
  const mg = new Merger();
  let seed = 210;
  for (const x of [-153, -144, -135, -126, -118]) palmInto(mg, x, 521.8, 6.4 + (seed % 3) * 0.5, seed++);
  mg.flush(b);
}
