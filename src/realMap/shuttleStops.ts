// The airport shuttle's four stops on `?map=real`: where the bus is sent (it pulls up at the curb nearest the spot, on the lanes the traffic drives),
// where each sign pole stands on the sidewalk beside it and what it is called. Pure, for the route script and the tests (scripts/shuttle-routes.mjs).

export interface ShuttleStop {
  id: 't1' | 't3' | 'strip' | 'rac';
  name: string;
  /** Where it pulls up, and the way the lane at that curb runs. */
  x: number;
  z: number;
  heading: readonly [number, number];
  /** Where the sign pole stands, and the way its face looks. */
  pole: readonly [number, number, number];
}

/** In the order it goes round when nobody is on board. */
export const SHUTTLE_STOPS: readonly ShuttleStop[] = [
  { id: 't1', name: 'Terminal 1', x: 2105, z: 3345, heading: [0.4, 0.9], pole: [2096, 3349, 1.99] },
  { id: 't3', name: 'Terminal 3', x: 3150, z: 3128, heading: [1, 0], pole: [3156, 3131, 3.14] },
  { id: 'strip', name: 'the Strip at MGM Grand', x: 5, z: 1400, heading: [0, -1], pole: [1.5, 1414, -1.57] },
  { id: 'rac', name: 'the Rent-A-Car Center', x: 850, z: 6087, heading: [0, -1], pole: [847, 6087, -1.57] },
];
