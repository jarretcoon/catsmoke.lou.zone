import type { WorldBuilder } from './builder';
import { parkingGarage } from './backOfHouse';
import { tower } from './buildings';
import { Merger, palmInto, v3 } from './southKit';
import { mat } from './props';
import { signBoard } from './westKit';

/**
 * Behind the Luxor pyramid (x −158…−110, z 543…602): the two stepped hotel towers that flank it from the Strip
 * (the real Luxor's East and West Towers, bronze glass in three setbacks), and the Luxor self-parking garage Lou can
 * walk up: decks, ramps, parked cars. It replaces the old solid street garage on Mandalay Bay Rd's north side.
 */
export function buildLuxorTowers(b: WorldBuilder): void {
  const skin = (seed: number) => ({ wall: '#5a4422', mullion: '#c9a050', glass: '#241a0c', lit: '#ffdca0', cols: 8, rows: 14, style: 2 as const, seed });
  const tiers: Array<[number, number, number]> = [
    [18, 20, 22],
    [11, 13, 33],
  ];
  for (const [x, z, name, seed] of [
    [-143, 557, 'Luxor West Tower', 421],
    [-121, 558, 'Luxor East Tower', 431],
  ] as Array<[number, number, string, number]>) {
    tiers.forEach(([w, d, h], i) => {
      tower(b, { x, z, w, d, h, facade: skin(seed + i), minimal: true, roof: 0x3a3226, accent: 0xffc860, metal: 0.7, rough: 0.25, crownGlow: i === 1 ? 1.6 : 0.6 });
    });
    b.building(x, z, 18, 20, '#5a4422', name);
  }
  // LUXOR in gold on the top tier of each tower, facing the Strip
  for (const x of [-143, -121]) signBoard(b, 'LUXOR', '#1a1208', '#f1d27a', 6.4, 1.3, x + 5.62, 28.5, 558, Math.PI / 2, 'HOTEL', 0.2);

  // the walkable garage: ramps at the north end, three decks, a stair tower at the south-east corner
  parkingGarage(b, -158, -110, 568, 598, 4, 'Luxor Self Parking', '+z', 206);
  signBoard(b, 'LUXOR SELF PARKING', '#14181e', '#f1d27a', 7.6, 1.0, -109.88, 8, 584, Math.PI / 2, 'GUEST & EMPLOYEE • HEIGHT 7 FT', 0.15);
  signBoard(b, 'LUXOR SELF PARKING', '#14181e', '#f1d27a', 7.6, 1.0, -134, 8, 567.88, Math.PI, 'ENTER HERE • TICKET REQUIRED', 0.15);

  // a landscaped service plaza between the towers and the garage
  const mg = new Merger();
  let seed = 90;
  for (const x of [-150, -137, -128, -115]) palmInto(mg, x, 567, 6.2 + (seed % 3) * 0.5, seed++);
  mg.beam(mat(0x30343a, 0.5, 0.6), v3(-134, 0, 566.4), v3(-134, 5.6, 566.4), 0.06, 6);
  mg.flush(b);
}
