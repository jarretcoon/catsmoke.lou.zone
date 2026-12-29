// The Metro station south of Mandalay Bay (South Central Area Command, 4860 Las Vegas Boulevard South): where its room lies in the building, where the
// doors, the cells and the bars are. Pure numbers: the front (districts/heroMetroStation), the room (districts/metroStationRoom), the arrest (arrest.ts)
// and the tests all read them. The room's own numbers are metres from its middle: x east (the car park and the Boulevard), z south.

/** The room's middle, in world metres. */
export const STATION_AT = [-107.05, 3369.1] as const;
export const STATION_ID = 'inside-metro-station';

/** The room inside its walls. */
export const HALL = { x0: -10.35, x1: 10.35, z0: -7.5, z1: 7.5, h: 3.7 } as const;
/** The wall between the lobby and booking, and the way through it. */
export const PARTITION = { x0: 1.5, x1: 1.7, gap: { z0: 4.1, z1: 6.2 }, h: 2.6 } as const;
/** The front door: its middle and half its width; `front` is the outer face of the building there. */
export const STATION_DOOR = { z: 5.37, half: 1.2, front: 11.01, h: 2.5 } as const;

/** The bars of the three cells stand along x = BARS; behind them each cell is this wide. */
export const BARS = -6.7;
export const CELLS = [
  { z0: -7.5, z1: -3.3 },
  { z0: -3.3, z1: 0.9 },
  { z0: 0.9, z1: 5.1 },
] as const;
/** Lou's: the one in the middle. */
export const LOUS = CELLS[1];
/** Its door slides north along the bars: where it is when shut, and how far it goes. */
export const CELL_DOOR = { z0: -0.75, z1: 0.6, slide: 1.4, h: 2.35 } as const;

/** A spot of the room in world metres. */
export const inWorld = (x: number, z: number): readonly [number, number] => [STATION_AT[0] + x, STATION_AT[1] + z];
/** Where he comes to in the cell, and the way he looks (at the bars: east). */
export const LANDING = { x: -8.3, z: -0.9, yaw: Math.PI / 2 } as const;
/** On the pavement before the front door, looking at the car park: where he is let out when there is no room to be shown, and where a game saved in the cell goes on. */
export const PAVEMENT = { x: 15.2, z: 5.2, yaw: Math.PI / 2 } as const;
/** In front of the bars, when he has squeezed through. */
export const SQUEEZED = { x: BARS + 0.75 } as const;
