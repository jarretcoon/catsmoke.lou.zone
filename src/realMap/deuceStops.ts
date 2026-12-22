// The Deuce's real stops on Las Vegas Boulevard, from Town Square to Oakey Boulevard: OpenStreetMap's `highway=bus_stop` nodes whose `route_ref` names the
// Deuce (map data © OpenStreetMap contributors, ODbL), in world metres (world/realScale.ts). `side` -1 is southbound (the west curb), 1 northbound. The
// names are the RTC's, shortened. South of Town Square the route leaves the Boulevard for the South Strip Transit Terminal, off the map's roads.
//
// Plain data, no imports: the page's first script and the road tiles both read it.

export interface DeuceStop {
  x: number;
  z: number;
  side: 1 | -1;
  name: string;
  /** What the mapper wrote of its furniture. */
  shelter: boolean;
  bench: boolean;
}

export const DEUCE_STOPS_REAL: readonly DeuceStop[] = [
  { x: 4.2, z: 5248.4, side: -1, name: 'Town Square', shelter: false, bench: false }, // node 13124283648
  { x: 45.1, z: 5133.2, side: 1, name: 'Town Square', shelter: false, bench: false }, // node 13124285579
  { x: 6.7, z: 4941.6, side: -1, name: 'Sunset Road', shelter: false, bench: false }, // node 13124283649
  { x: -35.2, z: 3708.7, side: -1, name: 'Welcome sign', shelter: true, bench: true }, // node 5378321223
  { x: 17.5, z: 3649.6, side: 1, name: 'Welcome sign', shelter: true, bench: true }, // node 5378338721
  { x: 7.4, z: 2724, side: 1, name: 'Four Seasons', shelter: true, bench: true }, // node 6330375457
  { x: -46.6, z: 2443.8, side: -1, name: 'Mandalay Bay', shelter: true, bench: true }, // node 5145305083
  { x: 5.9, z: 2256.8, side: 1, name: 'Luxor', shelter: true, bench: true }, // node 5145262527
  { x: -49.1, z: 2226.4, side: -1, name: 'Luxor', shelter: true, bench: false }, // node 327365232
  { x: -52.1, z: 1682.3, side: -1, name: 'Excalibur', shelter: true, bench: true }, // node 5374215232
  { x: -3.1, z: 1678.2, side: 1, name: 'Tropicana Avenue', shelter: false, bench: false }, // node 5374215233
  { x: 6.6, z: 1351.1, side: 1, name: 'MGM Grand', shelter: false, bench: true }, // node 5374215231
  { x: -57.3, z: 1131.6, side: -1, name: 'Park MGM', shelter: true, bench: true }, // node 5374204030
  { x: 2.7, z: 1021.1, side: 1, name: 'Polo Towers', shelter: true, bench: true }, // node 5374215234
  { x: 4.8, z: 606.5, side: 1, name: 'Planet Hollywood', shelter: true, bench: true }, // node 1565477641
  { x: -54.4, z: 489.4, side: -1, name: 'Bellagio', shelter: true, bench: false }, // node 1688891884
  { x: 2.1, z: 321.5, side: 1, name: 'Paris', shelter: false, bench: false }, // node 1688891876
  { x: -36, z: -321.5, side: -1, name: 'Caesars Palace', shelter: true, bench: false }, // node 5374215230
  { x: 18.3, z: -472.6, side: 1, name: "Harrah's", shelter: true, bench: true }, // node 6275795485
  { x: 10, z: -593.7, side: -1, name: 'Hard Rock (Mirage)', shelter: false, bench: false }, // node 13124283650
  { x: 97.4, z: -741, side: 1, name: 'Venetian', shelter: false, bench: false }, // node 13124284116
  { x: 117.8, z: -871.8, side: -1, name: 'Treasure Island', shelter: false, bench: false }, // node 13124283651
  { x: 331.6, z: -1272, side: -1, name: 'Fashion Show', shelter: true, bench: true }, // node 1565477591
  { x: 407, z: -1320, side: 1, name: 'Wynn', shelter: true, bench: true }, // node 1565477539
  { x: 574.8, z: -1728.2, side: -1, name: 'Encore', shelter: true, bench: true }, // node 5374215229
  { x: 779.2, z: -2037.6, side: 1, name: 'Convention Center Drive', shelter: false, bench: false }, // node 13124284115
  { x: 776.2, z: -2104.4, side: -1, name: 'Resorts World', shelter: false, bench: false }, // node 13124284117
  { x: 900.6, z: -2248.1, side: 1, name: 'Circus Circus', shelter: false, bench: false }, // node 5374215221
  { x: 893.5, z: -2314.4, side: -1, name: 'Circus Circus', shelter: true, bench: true }, // node 5374215227
  { x: 1045.7, z: -2517.8, side: 1, name: 'Fontainebleau', shelter: true, bench: false }, // node 13124284113
  { x: 1094.4, z: -2707, side: -1, name: 'Hilton Grand Vacations', shelter: true, bench: false }, // node 5374215226
  { x: 1187.3, z: -2813.1, side: 1, name: 'Hilton Grand Vacations', shelter: false, bench: false }, // node 13124284112
  { x: 1303.6, z: -3109.8, side: -1, name: 'Sahara Avenue', shelter: true, bench: true }, // node 4428049090
  { x: 1431.2, z: -3268, side: 1, name: 'Sahara', shelter: true, bench: true }, // node 5374215222
  { x: 1569.7, z: -3524.1, side: 1, name: 'The STRAT', shelter: false, bench: false }, // node 1928192189
  { x: 1605.5, z: -3663.1, side: -1, name: 'The STRAT', shelter: true, bench: true }, // node 13124284099
  { x: 1719.9, z: -3801.5, side: 1, name: 'St. Louis Avenue', shelter: false, bench: false }, // node 5374204026
  { x: 1784, z: -3982.5, side: -1, name: 'Oakey Boulevard', shelter: false, bench: true }, // node 5374204029
  { x: 1818.5, z: -3993.2, side: 1, name: 'Oakey Boulevard', shelter: true, bench: true }, // node 5374215321
];
