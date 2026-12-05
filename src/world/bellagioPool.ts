import type { WorldBuilder } from './builder';
import { poolDeck } from './backOfHouse';

/*
 * The Bellagio's pool courtyard. The real pools sit in a walled courtyard behind the lobby, inside the arms of the hotel
 * (a swimming pool, loungers and umbrellas in rows, a pool bar), and the Carbone Riviera front on the Via Bellagio plaza is
 * signed "RIVIERA • POOL TERRACE" (midStripBellagio.ts), so the game needs one.
 *
 * Where: the crescent of paving between the tower's inner face and the casino's west wall. The tower is the six-segment arc
 * at (-65, 70), r 86 (westSide.ts curvedTower); its inner plinth face is 77.6 m from the centre, so at z 39 it stands at
 * x -136.1 (its blue canopy band projects about 1.5 m more). The casino's west wall is x -124 (z 18..62) and the lobby's north
 * wall is z 62 (x -132..-124), which closes the courtyard's south end. The north end opens onto the paving beside Flamingo Rd.
 * The same kit as the Garden of the Gods pool (backOfHouse.ts poolDeck): pool with coping and a water zone, loungers with a
 * Sit seat each, umbrellas, palms, and a pool bar hut that sells drinks (a bar shop spot).
 */
export function buildBellagioPool(b: WorldBuilder): void {
  poolDeck(b, -134, -125, 39, 61, [[-129.5, 49.5, 5, 8]], 'Bellagio Pool Courtyard', 611, { bar: [-128.5, 59.2], cabanas: false });
}
