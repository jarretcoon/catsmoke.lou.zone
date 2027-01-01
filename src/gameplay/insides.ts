// The insides of the true-size map: which pieces of the old map stand in which real buildings, and where.
//
// One row an inside. `turn` puts the old piece in its place (turn.ts: quarter turns only), and `rooms` are the old map's own numbers of every room of it,
// walls and roof included, with its doorways: that space is taken out of the building around it while the inside is loaded (openings.ts). The district that
// builds it is src/districts/inside<Name>.district.ts. How to add one: catsmoke-notes/gameplay-12-22/RECIPE.md.
//
// Pure data (node reads it in checks/unit/gameplay-insides.test.mjs).

import { DECK, DOUGH, doughFront, SHOP_ROOMS } from '../districts/heroBlvdPlan.ts';
import type { ShopRoom } from '../districts/heroBlvdPlan.ts';
import { BAGGAGE_AT, BAGGAGE_DOOR, BAGGAGE_HALL, baggageWall } from '../realMap/airportHallFacts.ts';
import { T3_AT, T3_DOOR, T3_DOORS, T3_HALL, t3Front } from '../realMap/terminal3Facts.ts';
import { CRYSTALS_AT, CRYSTALS_ROOMS } from '../realMap/crystalsHallFacts.ts';
import { CATEGORY10_DOOR } from '../districts/heroCategory10Facts.ts';
import { CALIFORNIA_HALL, CIRCA_HALL, CORTEZ_HALL, COSMO_HALL, D_HALL, FREMONT_HALL, GATE_HALL, GRAND_HALL, HARRAHS_HALL, LINQ_HALL, NUGGET_HALL, NYNY_HALL, PARK_MGM_HALL, PLANET_HALL, PLAZA_HALL, QUEENS_HALL, STATION_HALL, TI_HALL, VENETIAN_HALL, hallRoom } from '../districts/moreFloorPlan.ts';
import type { Space } from './carve.ts';
import type { Inside } from './openings.ts';
import { LUXOR_ATRIUM } from './luxorAtrium.ts';
import { makeTurn } from './turn.ts';
import type { Turn } from './turn.ts';
import { STADIUM_AT, stadiumRooms } from '../realMap/stadiumFacts.ts';
import { HALL as METRO_HALL, STATION_AT, STATION_DOOR } from '../realMap/metroStationFacts.ts';
import { COLD as A15_COLD, DOOR as A15_DOOR, MART as A15_MART, PASSAGE as A15_PASSAGE, SPINE as A15_SPINE } from '../realMap/area15Facts.ts';
import { CANTEEN as RIO_CANTEEN, CASINO as RIO_CASINO, DOOR as RIO_DOOR, LOUNGE as RIO_LOUNGE, PASSAGE as RIO_PASSAGE } from '../realMap/rioFacts.ts';
import { BOOK as WESTGATE_BOOK, CASINO as WESTGATE_CASINO, DOOR as WESTGATE_DOOR, LOBBY as WESTGATE_LOBBY, PASSAGE as WESTGATE_PASSAGE } from '../realMap/westgateFacts.ts';
import { ALLEY as MG_ALLEY, CASINO as MG_CASINO, COURT_DOOR as MG_COURT_DOOR, DOOR as MG_DOOR } from '../realMap/mardiGrasFacts.ts';
import { POOL_DOOR, POOL_WAY, MIDDLE as CABANA_AT } from '../realMap/cabanaFacts.ts';
import { EASTERN as DT_EASTERN, SAHARA as DT_SAHARA, type Tavern } from '../realMap/dottysFacts.ts';
import { DOOR as GS_DOOR, LOUNGE as GS_LOUNGE, PASSAGE as GS_PASSAGE, YARD_DOOR as GS_YARD_DOOR, YARD_PASSAGE as GS_YARD_PASSAGE } from '../realMap/goldSpikeFacts.ts';
import { CAFE as AZ_CAFE, CAFE_DOOR as AZ_CAFE_DOOR, CASINO as AZ_CASINO, DOOR as AZ_DOOR } from '../realMap/aztecInnFacts.ts';
import { DOOR as DD_DOOR, SALOON as DD_SALOON } from '../realMap/doubleDownFacts.ts';
import { DOOR as HB_DOOR, GARDEN as HB_GARDEN, HALL as HB_HALL } from '../realMap/hofbrauFacts.ts';
import { CASINO as SD_CASINO, DOOR as SD_DOOR, LIQUOR as SD_LIQUOR, LIQUOR_DOOR as SD_LIQUOR_DOOR } from '../realMap/stageDoorFacts.ts';
import { CASINO as OYO_CASINO, DOOR as OYO_DOOR, LOBBY as OYO_LOBBY, STEAK as OYO_STEAK, STEAK_DOOR as OYO_STEAK_DOOR, TAJ as OYO_TAJ, TAJ_DOOR as OYO_TAJ_DOOR } from '../realMap/oyoFacts.ts';
import { CASINO as VIRGIN_CASINO, DOOR as VIRGIN_DOOR, KITCHEN as VIRGIN_KITCHEN, LOBBY as VIRGIN_LOBBY, PASSAGE as VIRGIN_PASSAGE } from '../realMap/virginFacts.ts';
import { CASINO as ELLIS_CASINO, DOOR as ELLIS_DOOR, ENTRY as ELLIS_ENTRY, FRONT_YARD as ELLIS_YARD, PUB as ELLIS_PUB, WINDOW_HALL as ELLIS_WINDOWS } from '../realMap/ellisFacts.ts';
import * as TUSC from '../realMap/tuscanyFacts.ts';
import * as SEVENS from '../realMap/silverSevensFacts.ts';
import * as PALACE from '../realMap/palaceStationFacts.ts';
import * as SPT from '../realMap/southPointFacts.ts';
import { HOUSE as LOUS } from '../metro/places/louHousePlan.ts';
import { DOOR as VET_DOOR, HALL as VET_HALL, VET_AT } from '../realMap/vetFacts.ts';
import * as RRK from '../realMap/redRockFacts.ts';
import * as GVR from '../realMap/greenValleyFacts.ts';
import * as ORL from '../realMap/orleansFacts.ts';
import * as GCO from '../realMap/goldCoastFacts.ts';
import * as SIL from '../realMap/silvertonFacts.ts';
import * as STN from '../realMap/samsTownFacts.ts';
import * as BOU from '../realMap/boulderStationFacts.ts';
import * as DUR from '../realMap/durangoFacts.ts';
import * as MRE from '../realMap/mResortFacts.ts';
import * as SUN from '../realMap/sunsetStationFacts.ts';
import * as CST from '../realMap/suncoastFacts.ts';
import * as SFE from '../realMap/santaFeStationFacts.ts';
import * as ALI from '../realMap/alianteFacts.ts';

/** A room in the old map's numbers: x, z, then from what height to what height. */
type OldRoom = readonly [x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, solids?: 'solids'];

export interface InsideRow extends Inside {
  readonly turn: Turn;
  /** The rectangle the loader measures to. */
  readonly bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

/** Big rooms that want less house light than a casino floor: white halls that would wash out, and those that are meant to be dim. */
const HOUSE: Readonly<Record<string, number>> = {
  'inside-fashion': 0.35, 'inside-forum-shops': 0.3, 'inside-palazzo': 0.6, 'inside-venetian': 0.6, 'inside-fontainebleau': 0.7, 'inside-miracle-mile-shops': 0.2,
  'inside-crystals': 0.3, 'inside-shark-reef': 0, 'inside-adventuredome': 0.3, 'inside-brooklyn-bowl': 0.4, 'inside-category10': 0.45, 'inside-nyny': 0.7,
  'inside-area15': 0.12, 'inside-stadium': 0.9, 'inside-samstown': 0.75, 'inside-boulderstation': 0.75,
};
/** The ones under the open sky: he is not indoors there. */
const OUTDOORS: ReadonlySet<string> = new Set(['inside-wynn-lake', 'inside-flamingo-garden', 'inside-grand-bazaar', 'inside-cabana']);

function row(id: string, turn: Turn, old: readonly OldRoom[]): InsideRow {
  const rooms: Space[] = old.map(([x0, x1, z0, z1, y0, y1, solids]) => {
    const r = turn.rect({ minX: x0, maxX: x1, minZ: z0, maxZ: z1 });
    return { x0: r.minX, x1: r.maxX, z0: r.minZ, z1: r.maxZ, y0: y0 + turn.y, y1: y1 + turn.y, ...(solids ? { solids: true } : {}) };
  });
  const bounds = { minX: Math.min(...rooms.map((r) => r.x0)), maxX: Math.max(...rooms.map((r) => r.x1)), minZ: Math.min(...rooms.map((r) => r.z0)), maxZ: Math.max(...rooms.map((r) => r.z1)) };
  const floor = Math.max(...rooms.map((r) => (r.solids ? 0 : (r.x1 - r.x0) * (r.z1 - r.z0))));
  return { id, turn, rooms, bounds, house: HOUSE[id] ?? (floor > 600 ? 1 : 0), ...(OUTDOORS.has(id) ? { outdoors: true } : {}) };
}

/**
 * Bellagio: the lobby, the casino and the Conservatory. The old lobby's door faces south; the real one faces east, under the porte-cochère at the end of
 * Bellagio Drive. The old front wall (z 100.5) stands a hand behind the real wall (x -258). (In the real hotel the Conservatory is on the far side of the
 * lobby, not the near one: the old rooms stay in their old order.)
 */
export const BELLAGIO = row('inside-bellagio', makeTurn({ from: [-122, 100.5], to: [-258.15, 323.4], quarter: 1 }), [
  [-125.6, -78.4, 16.4, 63.6, -0.3, 12.1], // the casino
  [-133.2, -111.2, 61.2, 100.52, -0.3, 12.6], // the lobby
  [-112.7, -79.3, 65.3, 98.7, -0.3, 9.8], // the Conservatory
  [-112.7, -79.3, 63.4, 65.5, -0.3, 5.7], // the passage between those two
  [-79.5, -72.7, 21.2, 104.3, -0.3, 5.7], // the gallery that joins the casino's and the Conservatory's east doors (insideBellagio.district.ts)
  [-86.9, -72.7, 98.6, 104.3, -0.3, 5.7], // and round to the Conservatory's south door
  [-126, -118, 100, 101.4, 0.02, 4.8], // the doorway
  [-126, -118, 100, 108, -0.3, 4.8, 'solids'],
]);

/** ABC Stores in the Miracle Mile Shops' Strip front (the old map's #103): its front stands a hand's breadth proud of the mall's wall. */
export const ABC_MIRACLE_MILE = row('inside-abc-miracle-mile', makeTurn({ from: [21.5, 158], to: [24, 632] }), [
  [21.35, 39.8, 144.7, 171.3, -0.3, 5.6],
  [19, 21.5, 156, 160, 0.02, 3.1, 'solids'],
]);

/** M&M'S World at the Showcase: the old block's front wall stands behind the real bowed glass (x 11 to 14.4), its door on the real doors (z 1285.7). */
export const MMS_WORLD = row('inside-mms-world', makeTurn({ from: [30, 394], to: [14.45, 1285.7] }), [
  [30, 68.05, 375.15, 405.05, -0.3, 16.05],
  [26.05, 30.02, 391, 397, 0.02, 3.15], // the lobby through the real front
  [22, 26.05, 391, 397, 0.02, 3.15, 'solids'],
]);

/** ABC Stores #104 at the Showcase, under the Hard Rock Cafe's balconies. */
export const ABC_SHOWCASE = row('inside-abc-showcase', makeTurn({ from: [23.5, 361], to: [13.4, 1198.6] }), [
  [23.32, 40.75, 353.75, 368.25, -0.3, 5.52],
  [20.6, 23.4, 359, 363, 0.02, 3.1], // the lobby through the real front
  [17, 20.6, 359, 363, 0.02, 3.1, 'solids'],
]);

/** The Peppermill, booths and Fireside Lounge. New. The door is in the north side, by the corner towards the Boulevard; he walks in along his own +x. */
export const PEPPERMILL = row('inside-peppermill', makeTurn({ from: [844.6, -2081.1], to: [857.5, -2093.7], quarter: 3 }), [
  [845.5, 868.7, -2105.1, -2069.1, -0.3, 3.2],
  [843.7, 845.6, -2082.6, -2079.6, 0.02, 2.95], // the doorway
  [841.6, 843.7, -2082.6, -2079.6, 0.02, 2.95, 'solids'],
  [849.3, 866.7, -2086.4, -2073.3, 3.2, 4.3], // the high ceiling over the dining room, and over the fire
  [850.5, 858.1, -2102.5, -2094.9, 3.2, 4.2],
]);

/**
 * In-N-Out on the LINQ Promenade, Ste L24: the south row's 12.8 m bay at x 237.3 to 250.1 (its point on the map is x 252, z -279). The old stone front stands
 * a hand's breadth proud of the bay's wall (z -282.6); awnings, blade sign and the Company Store window hang over the walk as they did. The room behind it is
 * this store's own (src/world/innoutRoom.ts, LINQ_PLAN), deeper than the old one.
 */
export const INNOUT_LINQ = row('inside-innout-linq', makeTurn({ from: [100, -97], to: [243.7, -282.75] }), [
  [92.7, 107.3, -96.5, -87.2, -0.3, 11.9], // the restaurant and the storey above it
  [92.7, 107.3, -87.2, -80.3, -0.3, 4.5], // the kitchen, under the building's own roof
  [92.7, 107.3, -97.5, -96.5, 0.02, 11.9], // the front (the paving under it stays)
]);

/** Whataburger at the Waldorf Astoria's corner. New: its own numbers are the true-size map's. While it is there its real glass takes the painted front's place. */
export const WHATABURGER_WALDORF = row('inside-whataburger', makeTurn({ from: [-71.1, 967.1], to: [-71.1, 967.1] }), [
  [-84.05, -70.9, 959.55, 979.45, -0.3, 4.42],
  [-70.9, -68.6, 966, 968.2, 0.02, 2.9, 'solids'],
]);

/**
 * In-N-Out at 4888 Dean Martin Drive, west of the freeway: a building of its own (src/world/innoutStore.ts, on the map's outline way/257307259), its short
 * front to the west. The room is the front three quarters of it.
 */
export const INNOUT_DEAN_MARTIN = row('inside-innout-deanmartin', makeTurn({ from: [0, 0], to: [-874.75, 1505.95], quarter: 1 }), [
  [-6.54, 6.54, 0.31, 21.96, -0.3, 4.6],
  [-1.5, 1.5, -0.7, 0.31, 0.046, 3.3], // the doorway (over its paving; a wall left standing there may be no higher than 5 cm, or it stops him)
]);

/** In-N-Out at 4705 University Road, by UNLV: a building of its own like the one on Dean Martin Drive (outline way/257307262), its front to the east. */
export const INNOUT_UNLV = row('inside-innout-unlv', makeTurn({ from: [0, 0], to: [3166, 1190.4], quarter: 3 }), [
  [-6.39, 6.39, 0.31, 19.6, -0.3, 4.6],
  [-1.5, 1.5, -0.7, 0.31, 0.046, 3.3],
]);

/**
 * In-N-Out at BLVD, Suite 3-150: on the roof deck (heroBlvdPlan.ts DECK), in the west arm of the third floor. The deck stays as it is under the room, and the
 * wall over the awning too.
 */
export const INNOUT_BLVD = row('inside-innout-blvd', makeTurn({ from: [0, 0], to: [15.4, 950.97], quarter: 1, y: 14.4 }), [
  [-6.5, 6.5, 0.31, 19.2, 0.02, 4.6],
  [-6.5, 6.5, -0.45, 0.31, 0.02, 2.72], // the front under the awning, doors and windows (the wall is solid from x 15.0, in squares of a metre)
]);

/**
 * Luxor: the whole pyramid (luxorAtrium.ts): the floors under the galleries, then two galleries at a time, each room as wide as the lower one is at the doors of
 * its hotel rooms, so all of it is well inside the glass. The way in runs from the middle doors under the sphinx (x -171) through the link building.
 */
const LX = LUXOR_ATRIUM;
export const LUXOR = row('inside-luxor', makeTurn({ from: [-78, 1724 / 3], to: [-218.5, 2156] }), [
  [LX.x - LX.half, LX.x + LX.half, LX.z - LX.half, LX.z + LX.half, -0.3, LX.first - 0.4],
  ...Array.from({ length: LX.floors / 2 }, (_, i): OldRoom => {
    const y = LX.first + i * 2 * LX.step;
    const r = LX.railing(y) + 2.5;
    return [LX.x - r, LX.x + r, LX.z - r, LX.z + r, y - 0.4, y + 2 * LX.step - 0.4];
  }),
  [LX.x + LX.half - 0.1, -45.7, LX.z - 3.4, LX.z + 3.4, -0.3, 4.95], // the way in, under the first rooms
  [-45.8, -30.8, 1724 / 3 - 3.45, 1724 / 3 + 3.45, -0.3, 4.7], // and through the link building (insideLuxor.district.ts)
  [-31, -30.2, 1724 / 3 - 3.1, 1724 / 3 + 3.1, 0.02, 4.4], // its doorway
]);

/**
 * New York-New York: the main door is in the blue house of the Boulevard front (z 1406 to 1420), whose painted doors it opens; the old Brooklyn Bridge door
 * comes out beside Nine Fine Irishmen. The house fronts are 4 to 6 m deep: the casino's own wall stands behind them.
 */
export const NYNY = row('inside-nyny', makeTurn({ from: [-44, 400.5], to: [-89.2, 1413] }), [
  [-86.7, -43.3, 376.3, 424.3, -0.3, 10.9],
  [-43.4, -37.9, 396.15, 404.85, -0.3, 4.95], // the way in from the blue house
  [-38.1, -37.3, 396.5, 404.5, 0.02, 4.1],
  [-43.4, -35.8, 409.65, 416.35, -0.3, 4.95], // the way in beside the Irishmen
  [-36, -35.1, 410, 416, 0.02, 3.3],
  // the coaster's station (insideNynyStation.ts): its hall behind the back door, the stairs, and the platform beside the track
  [-60.2, -45.8, 340.3, 376.8, -0.3, 5.3],
  [-57.8, -48.2, 318.3, 340.6, -0.3, 14.7],
  [-97.7, -46.5, 294.2, 318.8, 8.6, 14.7],
  [-102.6, -97.6, 294.2, 318.8, 8.6, 14.7, 'solids'], // (the track lies here, and stays)
  hallRoom(NYNY_HALL),
]);

/**
 * MGM Grand: the Lion Rotunda's doors stand in the recess of the Strip wall south of the tall sign (z 1452 to 1459), the rotunda and the casino floor behind
 * them. The strip in front keeps its paving; the bushes in the way are gone while the inside is loaded.
 */
export const MGM_GRAND = row('inside-mgm', makeTurn({ from: [44, 414.7], to: [25.5, 1455.6] }), [
  [67.9, 120.7, 379.3, 424.5, -0.3, 13.9], // the casino
  [43.3, 69, 404.9, 424.5, -0.3, 13.9], // the Lion Rotunda
  [40.8, 43.5, 409.9, 419.5, -0.3, 4.9], // the way in
  [40, 41, 411.5, 417.9, 0.02, 4.6],
  [31, 40.5, 411.6, 417.8, 0.03, 3], // the bushes in front
]);

/**
 * The LINQ's casino: the old covered walk stands a hand behind the shop front at the west end of the Promenade's north side, its doors in the middle of that
 * front. The room's roof is a little higher than the row's (9 m); the front's parapet hides it from the walk (insideLinq.district.ts closes it over).
 */
export const LINQ_CASINO = row('inside-linq-casino', makeTurn({ from: [30.7, -111.5], to: [52.6, -289.7] }), [
  [26.9, 56.7, -138.8, -117.2, -0.3, 10], // the casino
  [27.4, 33.1, -117.3, -111.6, -0.3, 4.9], // the covered walk
  [28.4, 33, -111.7, -110.6, 0.02, 3.95], // the opening in the front
  [28.4, 33, -110.6, -108.5, -0.3, 3.95, 'solids'],
  hallRoom(LINQ_HALL), // the big floor (moreFloor.ts)
]);

/** Brooklyn Bowl: the old hall behind the middle door of its brick front on the Promenade's south side. */
export const BROOKLYN_BOWL = row('inside-brooklyn-bowl', makeTurn({ from: [118.6, -97], to: [287, -294.95] }), [
  [113.95, 124.05, -97.02, -88.1, -0.3, 5.5], // the hall
  [117.4, 119.8, -97.95, -96.6, 0.02, 3.95], // the opening in the front
  [117.4, 119.8, -99.5, -97.95, -0.3, 3.95, 'solids'],
]);

/** ABC Stores at BLVD: the old store, narrower, set back two metres behind the real front, which has its doors at z 907.9. */
export const ABC_BLVD = row('inside-abc-blvd', makeTurn({ from: [19.4, 158], to: [10.75, 907.9] }), [
  [20.78, 39.8, 149.3, 166.7, -0.3, 5.6], // the store, behind the shop windows
  [18.7, 20.8, 156.97, 159.03, 0.02, 2.88], // the leaves of the shut door and the way in between the windows
  [17.4, 18.7, 156.97, 159.03, -0.3, 2.88, 'solids'],
]);

/** The other shops at BLVD (src/world/stripShopRoom.ts): made for their place, so their numbers are the world's own. Each is a room and its ways in. */
const HERE = makeTurn({ from: [0, 0], to: [0, 0] });
const shopRooms = (r: ShopRoom): OldRoom[] => [
  [r.x0, r.x1 + 0.16, r.z0 - 0.16, r.z1 + 0.16, -0.3, r.h + 0.2],
  ...r.doors.flatMap((z): OldRoom[] => [
    [r.wall - 0.6, r.x0 + 0.02, z - 1.03, z + 1.03, 0.02, r.doorH],
    [r.wall - 2, r.wall - 0.6, z - 1.03, z + 1.03, -0.3, r.doorH, 'solids'],
  ]),
];
export const JD_BLVD = row('inside-jd-blvd', HERE, shopRooms(SHOP_ROOMS.jd));
export const HM_BLVD = row('inside-hm-blvd', HERE, shopRooms(SHOP_ROOMS.hm));
export const ADIDAS_BLVD = row('inside-adidas-blvd', HERE, shopRooms(SHOP_ROOMS.adidas));
export const LULULEMON_BLVD = row('inside-lululemon-blvd', HERE, shopRooms(SHOP_ROOMS.lululemon));
export const ABERCROMBIE_BLVD = row('inside-abercrombie-blvd', HERE, shopRooms(SHOP_ROOMS.abercrombie));
export const PANDORA_BLVD = row('inside-pandora-blvd', HERE, shopRooms(SHOP_ROOMS.pandora));
export const PUMA_BLVD = row('inside-puma-blvd', HERE, shopRooms(SHOP_ROOMS.puma));

/** How Ya Dough'n on the roof deck, under the band with its name. Its front stands at a slant, so the space is taken out in slices a metre deep. */
const slice = (z0: number, z1: number): OldRoom => [Math.min(doughFront(z0), doughFront((z0 + z1) / 2), doughFront(z1)) - 0.3, DOUGH.x1 + 0.15, z0, z1, 0.02, DOUGH.glass];
export const HOWYA_BLVD = row('inside-howya-blvd', makeTurn({ from: [0, 0], to: [0, 0], y: DECK }), [
  [DOUGH.a[0] - 0.3, DOUGH.x1 + 0.15, 983.8, 984.1, 0.02, DOUGH.glass],
  ...Array.from({ length: 10 }, (_, i) => slice(984.1 + i, 985.1 + i)),
  slice(994.1, 994.26),
]);

/**
 * Caesars Palace: the casino's old front (x -56.4, facing east) stands behind the two lanes of the porte-cochère, which run through the building's front part
 * behind the curved arcade. The arcade is opened in the middle and the lanes' lining is taken out between it and the doors; the road stays.
 */
export const CAESARS = row('inside-caesars', makeTurn({ from: [-56.4, -52], to: [-167, -140] }), [
  [-100.8, -56.2, -80.8, -23.2, -0.3, 12.95],
  [-56.2, -37.8, -59, -45, 0.12, 5.65],
  [-56.2, -36, -56, -48, -0.3, 5.65, 'solids'],
]);

/** The Forum Shops: the lobby, the Roman street and its shops, behind the flat stretch of the real Strip front north of the Trevi fountain. */
export const FORUM_SHOPS = row('inside-forum-shops', makeTurn({ from: [-25.5, -150], to: [-22.2, -502.8] }), [
  [-90, -45.6, -180, -120, -0.3, 15.05],
  [-46.6, -25.5, -162.6, -137.4, -0.3, 10.55],
  [-26.6, -23.5, -153, -147, 0.02, 5],
  [-26.6, -20, -153, -147, -0.3, 5, 'solids'],
]);

/**
 * The Venetian: the lobby, the casino, the Grand Canal Shoppes and St. Mark's Square. The old front wall (x 43.4) stands a hand behind the Doge's Palace's
 * painted arcade, its doors between two of the columns.
 */
export const VENETIAN = row('inside-venetian', makeTurn({ from: [43.4, -276], to: [193.62, -797.3] }), [
  [43.35, 88.8, -318.8, -245.2, -0.3, 18.05],
  [42.9, 43.5, -279, -273, 0.02, 5], // the lobby's doors
  [42.9, 43.5, -308, -302, 0.02, 4.2], // the casino's
  [38.5, 43.5, -308, -302, 0.3, 5.1], // and their canopy, between the columns
  hallRoom(VENETIAN_HALL),
]);

/** Wynn: the atrium and the casino, behind the short front that faces the drive between the two wings. */
export const WYNN = row('inside-wynn', makeTurn({ from: [52.5, -491.1], to: [569.35, -1382.9] }), [
  [52.45, 78.2, -496.4, -485.8, -0.3, 10.9],
  [77.3, 100.3, -497.7, -422.3, -0.3, 10.9],
  [84.1, 92.9, -422.4, -382.1, -0.3, 5.8], // the old south door: the hall to the lake (WYNN_LAKE)
  [51.1, 84.2, -390.5, -382.1, -0.3, 5.8],
  [51.9, 52.6, -494, -488.2, 0.02, 5.6],
  [92.7, 100.35, -389.65, -382.95, -0.3, 5.4], // the first steps of the way to the pools (WYNN_POOLS, realMap/cabanaFacts.ts)
]);

/**
 * The Lake of Dreams, in the world's own numbers but one step up: the bar in the house on its east shore, the terrace before it (the old wall over it goes
 * too, to under the roof), and the side of the mountain that the falls and the woods stand in the place of.
 */
export const WYNN_LAKE = row('inside-wynn-lake', makeTurn({ from: [0, 0], to: [0, 0], y: 0.3 }), [
  [531.4, 567.95, -1284.1, -1262, -0.6, 7.4],
  [514, 531.5, -1283.6, -1262.3, -0.6, 16.6],
  [469.6, 500, -1306, -1240, -0.1, 45],
  [466, 469.7, -1276, -1260, 13, 24], // the head of the mountain's old waterfall, and its small one to the south
  [464.6, 476.4, -1239.6, -1230.4, -0.1, 17.5],
]);

/** The Palazzo: the casino and the waterfall atrium, behind the innermost point of the bowed front of its drive. */
export const PALAZZO = row('inside-palazzo', makeTurn({ from: [21, -337.7], to: [326.6, -987] }), [
  [20.95, 47.7, -390.7, -317.3, -0.3, 9.9],
  [47.6, 54.4, -341.8, -333.6, -0.3, 5.8],
  [19, 21.1, -340, -335.4, 0.02, 4.4],
  [16, 21.1, -340, -335.4, -0.3, 4.4, 'solids'],
]);

/** Encore: the casino and the Esplanade, eight metres behind the narrow west-facing front at the head of the drive it shares with the Wynn. */
export const ENCORE = row('inside-encore', makeTurn({ from: [25.4, -510], to: [677.6, -1488.6] }), [
  [25.35, 57.2, -546.7, -499.3, -0.3, 10.9],
  [17.6, 25.4, -514.2, -505.8, -0.3, 9.3],
  [35.9, 44.1, -554, -546.5, -0.3, 5.8],
  [49.5, 56.8, -499.5, -492.7, -0.3, 5.8],
  [16.6, 17.7, -513.8, -506.2, 0.02, 5.6],
]);

/** Harrah's: the casino behind the bowed Strip front, its wide door and its north door in the front's flattest part. */
export const HARRAHS = row('inside-harrahs', makeTurn({ from: [43.95, -153], to: [27, -484] }), [
  [43.9, 61.1, -185.7, -142.3, -0.3, 12.9],
  [41, 44, -157.9, -148.1, 0.02, 4.4],
  [41, 44, -179, -173, 0.02, 4.4],
  [52.9, 73.1, -109.1, -95.9, 0.02, 9.9], // Carnaval Court's tent, on the paving south of the casino
  hallRoom(HARRAHS_HALL),
]);

/** The Flamingo: the casino behind the low front between the neon plume and Flamingo Road. */
export const FLAMINGO = row('inside-flamingo', makeTurn({ from: [25.4, -47], to: [8.6, -102] }), [
  [25.35, 66.7, -94.7, -37.3, -0.3, 12.9],
  [18.6, 25.4, -88, -80, -0.3, 5.7],
  [45.9, 54.1, -118, -94.5, -0.3, 5.8], // the way to the garden, from the old north door: north, then east under the towers
  [23.5, 25.4, -51, -43, 0.02, 4.4],
  [17.9, 18.7, -87.5, -80.5, 0.02, 4.6],
  [54, 120.5, -118, -111.8, -0.3, 5.8],
]);

/**
 * The Flamingo's garden behind its towers, in the world's own numbers: the passage to it from the LINQ Promenade, and nothing else to cut (it is open ground).
 * The last box is only for the loader's rectangle: it lies in the air over the garden, where there is nothing.
 */
export const FLAMINGO_GARDEN = row('inside-flamingo-garden', makeTurn({ from: [0, 0], to: [0, 0] }), [
  [103.7, 107.9, -274.5, -228.1, -0.3, 5],
  [103.7, 104.9, -172.6, -167.2, 0.02, 4.2], // the garden's end of the hall from the casino (FLAMINGO's)
  [104.25, 172, -226, -150.9, 60, 60.5, 'solids'],
]);

/** Fontainebleau: the casino behind the slanted Strip front, its two doors led out to it. */
export const FONTAINEBLEAU = row('inside-fontainebleau', makeTurn({ from: [30, -765], to: [1062.6, -2489.6] }), [
  [29.95, 46.1, -792.1, -737.9, -0.3, 12.9],
  [12.8, 30, -769, -761, -0.3, 6.3],
  [24, 30, -788.4, -782.6, -0.3, 5.3],
  [21.4, 29.9, -761, -737.3, -0.3, 6.3], // to the tall room with the Bleau Bar and the south lobby
  [8, 66, -737.3, -704, -0.3, 16.4],
  [-9.4, 8, -726, -719, -0.3, 6.3], // its own door at the corner
]);

/** Resorts World: the casino behind the base's front on the Boulevard side; the north doors reach the slanted front through a hall. */
export const RESORTS_WORLD = row('inside-resorts', makeTurn({ from: [-30, -597], to: [647.3, -1998] }), [
  [-66.1, -29.95, -668.1, -587.9, -0.3, 22.9],
  [-30, -6, -663, -655, -0.3, 5.9],
  [-30, -28.6, -600, -594, 0.02, 4.8],
]);

/** Slots-A-Fun: the floor at the Boulevard end of the building. */
export const SLOTS_A_FUN = row('inside-slots', makeTurn({ from: [-24.5, -704.5], to: [891.6, -2327.4] }), [
  [-46.2, -24.4, -712.2, -696.8, -0.3, 7.3],
  [-24.6, -15.9, -708, -701, -0.3, 4.1],
]);

/** The Fashion Show: the mall behind the round front on the Boulevard, the restaurants on both sides of the way in, and the ABC Store beside it. */
export const FASHION_SHOW = row('inside-fashion', makeTurn({ from: [-50, -455], to: [333, -1357] }), [
  [-104.1, -49.9, -475.4, -419.9, -0.3, 13.7],
  [-50, -25.7, -462.9, -447.1, -0.3, 9.3],
  [-49.97, -36.2, -447.2, -434.2, -0.3, 5.6],
]);

/** Treasure Island: the casino behind the straight piece of front north of the cove's planters, and the wooden bridge over the cove to its doors. */
export const TREASURE_ISLAND = row('inside-ti', makeTurn({ from: [-73, -374], to: [167.4, -1067.5] }), [
  [-98.7, -72.9, -391.7, -369.3, -0.3, 10.9],
  [-73, -63.03, -377.2, -370.8, -0.3, 5.3],
  [-112, -76, -417, -391.5, -0.3, 8.7], // the front lobby, behind the old north door
  hallRoom(TI_HALL),
]);

/**
 * Circus Circus: the big top's casino and Midway under the big striped tent of the front (heroCircusFront.ts: a round wall of 37 m, 16 m high, its peak at 39 m),
 * in its north half: the entrance drive runs under the south one. The way in is through the round wall, beside the drive.
 */
export const CIRCUS = row('inside-circus', makeTurn({ from: [-54, -767], to: [857, -2443] }), [
  [-72.6, -35.4, -785.6, -748.4, -0.3, 15],
  [-67, -41, -780, -754, 14.9, 22.4],
  [-36.4, -21.4, -771.2, -762.8, -0.3, 6.3],
  [-21.4, -20.7, -771.2, -765.8, -0.3, 6.3],
]);

/**
 * The Adventuredome under the real one's roof, and the Promenade that leads to it from the court north of the big top. Two service drives run under the
 * building between the two (OpenStreetMap ways 1067886934 and 1216793170, `tunnel=building_passage`): the link between them crosses both at street level.
 */
export const ADVENTUREDOME = row('inside-adventuredome', makeTurn({ from: [-105.7, -711.4], to: [590, -2545] }), [
  [-52.6, 9.1, -726.2, -712.9, -0.3, 9.1],
  [-88, -52.5, -720.2, -715.2, -0.3, 4.9],
  [-127, -84.4, -726.2, -696.6, -0.3, 17.4],
  [-101, -90.8, -699.4, -694, -0.3, 5.7],
  [9, 26.5, -723, -716.1, -0.3, 5.3],
]);

/** The Sahara: made for this map. The doors are in the curved lattice wall under the porte-cochere (heroSaharaFront.ts), between two of its lit columns; the lobby lies behind that wall, the casino north of it. */
export const SAHARA = row('inside-sahara', makeTurn({ from: [0, 0], to: [1362.1, -3018.7] }), [
  [2.4, 45.7, -62.7, -23.9, -0.3, 10.3],
  [6, 12.5, -14, 8, -0.3, 6.3],
  [4.6, 12.4, -24.5, -14, -0.3, 6.3],
  [4.6, 6, -2.4, 2.4, -0.3, 4.74], // the way through the lattice wall
]);

/** The Vanderpump Hotel (the Cromwell until 2026): made for this map, so its numbers count from its doors on the round corner of Flamingo and the Boulevard. */
export const VANDERPUMP = row('inside-vanderpump', makeTurn({ from: [0, 0], to: [4.7, -6.5] }), [
  [9.4, 48.7, -29.7, 2.7, -0.3, 8.9],
  [-0.4, 10, -4.2, 2.4, -0.3, 5.1],
]);

/** Casino Royale: made for this map; counted from its doors, in the middle of the slanted front on the Boulevard. */
export const CASINO_ROYALE = row('inside-casino-royale', makeTurn({ from: [0, 0], to: [59, -644] }), [
  [12.4, 48.7, -18.7, 14.7, -0.3, 8.1],
  [1.3, 13, -3.4, 3.4, -0.3, 4.5],
]);

/**
 * The Strat: made for this map; counted from its doors in the round glass entrance at the tower's foot, past the middle shaft and into the base behind. The last
 * three are its lift and Level 108 (stratDeck.ts; the tower's axis is at -19.8, -11.4): the pod's glass at the deck's height, and the Big Shot's car on the mast.
 */
export const STRAT = row('inside-strat', makeTurn({ from: [0, 0], to: [1564.5, -3596] }), [
  [-94.2, -48.8, -28.7, 8.7, -0.3, 10.9],
  [-49.5, -6.5, -3.4, 4.6, -0.3, 6.3],
  [-6.5, 0, -3, 3, -0.3, 5],
  [-23.3, -16.3, -6.6, -3.3, -0.3, 6.3],
  [-46.5, 6.9, -38.1, 15.3, 262.8, 268.1],
  [-24.1, -15.5, -15.7, -7.1, 301.1, 302.9],
]);

/** Excalibur's gate looks north-east along a diagonal, and rooms are boxes along the axes: the way through it is a stair of thin ones (old numbers). */
const gateSteps = (from: number, to: number, y0: number, solids?: 'solids'): OldRoom[] => {
  const steps: OldRoom[] = [];
  for (let z = 417; z < 454; z += 0.5) {
    // the gate stands at x -37.5, z 447.1: `out` is how far a point is in front of it, `across` how far to its side
    let lo = Infinity;
    let hi = -Infinity;
    for (let x = -45; x < -5; x += 0.05) {
      const out = (x + 37.5 - (z + 0.25 - 447.1)) * Math.SQRT1_2;
      const across = (x + 37.5 + (z + 0.25 - 447.1)) * Math.SQRT1_2;
      if (out > from && out < to && Math.abs(across) < 3.95) (lo = Math.min(lo, x)), (hi = Math.max(hi, x));
    }
    if (hi > lo) steps.push([lo, hi, z, z + 0.5, y0, 5.45, solids]);
  }
  return steps;
};

/**
 * Excalibur: along a causeway under the covered walkway, over the drawbridge and through the castle gate into a hall behind it (insideExcalibur.district.ts), and from there through the north wall of
 * the old casino, which stands in the middle of the podium. (Its old door was in the east wall.)
 */
export const EXCALIBUR = row('inside-excalibur', makeTurn({ from: [-50, 472], to: [-164, 1699.4] }), [
  [-78.7, -49.3, 471.3, 516.7, -0.3, 10.9], // the casino
  [-63.3, -39.7, 452.3, 471.4, -0.3, 7.6], // the castle hall
  [-46.3, -34.4, 449.7, 462.9, -0.3, 7.6], // its end at the gate
  [-46.3, -40.2, 444.1, 449.8, -0.3, 7.6],
  [-40.3, -37.7, 446.8, 449.8, -0.3, 7.6],
  ...gateSteps(-2.2, 1.95, 0.02),
  ...gateSteps(1.9, 2.75, 0.42, 'solids'), // the corners of the gate's solid stick out over the planks
  ...gateSteps(34.4, 37.9, 0.02), // the moat's stone edge, where the way out of the drawbridge meets the pavement
]);

/**
 * Mandalay Bay: the old casino floor behind the podium's Strip front, its own east door in line with the middle of the straight piece of that front
 * (x -165, z 2498 to 2528). The old south and north doors are walls here: the resort goes on behind them.
 */
export const MANDALAY = row('inside-mandalay', makeTurn({ from: [-46, 662], to: [-171, 2512] }), [
  [-84.7, -45.3, 647.3, 698.7, -0.3, 12.9],
  [-45.4, -39.8, 658.65, 665.35, -0.3, 5.15], // the way in
  [-40.2, -39.2, 659, 665, 0.02, 4.7],
  [-156.5, -84.5, 643.5, 680.5, -0.3, 6.5], // the restaurants behind it (insideMandalayRow.ts)
]);

/**
 * Shark Reef: its real place on the south side of Mandalay Bay, 0.25 miles behind the casino, in the building of the convention center beside it. The old
 * hall behind the north wall there (z 2904), its door by the row of palms.
 */
export const SHARK_REEF = row('inside-shark-reef', makeTurn({ from: [-64, 732], to: [-334, 2904.1] }), [
  [-82.1, -45.9, 734.15, 752.1, -0.3, 7.9],
  [-67.4, -60.6, 732.1, 734.3, -0.3, 5.05], // the way in
  [-67.05, -60.95, 731.4, 732.4, 0.02, 4.6],
]);

/**
 * Park MGM: the old covered walk begins at the Strip wall north of Eataly (x -64, z 1118.7 to 1121.3), the casino behind it. Its four restaurants outside
 * the old casino's south wall are on a restaurant row here (insideParkMgm.district.ts).
 */
export const PARK_MGM = row('inside-park-mgm', makeTurn({ from: [-20.2, 329.6], to: [-63.95, 1120] }), [
  [-62.7, -29.1, 318.3, 336.3, -0.3, 9.9],
  [-29.3, -20.25, 326.2, 332.9, -0.3, 6.8], // the covered walk
  [-28.1, -21.1, 332.5, 347.4, -0.3, 5.1], // restaurant row: south from the walk, west behind Eataly, and the four fronts
  [-47.5, -27.9, 343.1, 347.4, -0.3, 5.1],
  [-62.4, -46.6, 336.1, 347.4, -0.3, 5.1],
  [-20.6, -19.4, 328.3, 330.9, 0.02, 3.4], // the door
  hallRoom(PARK_MGM_HALL),
]);

/**
 * Aria: the hotel's front door on the curved drop-off (its middle, x -326.5, z 838 to 854), the old hall behind it.
 */
export const ARIA_CASINO = row('inside-aria', makeTurn({ from: [-62, 280], to: [-332.5, 846] }), [
  [-104.7, -61.2, 255.3, 304.7, -0.3, 12.9],
  [-61.4, -55.8, 276.1, 283.9, -0.3, 5.05], // the way in
  [-56.2, -55.2, 276.5, 283.5, 0.02, 4.6],
  [-53.8, -53, 279.4, 280.4, 0.02, 2.99], // the one post of the drop-off's roof that stands in the middle of the doorway
]);

/**
 * The Cosmopolitan: through the podium's Strip front (x -65) between its two towers. The podium is 10 m high, the old casino was 12: it has a lower ceiling
 * here (insideCosmo.district.ts).
 */
export const COSMO = row('inside-cosmo', makeTurn({ from: [-24, 182], to: [-70.9, 570] }), [
  [-62.7, -23.3, 159.3, 204.7, -0.3, 9.93],
  [-23.4, -17.9, 177.9, 186.1, -0.3, 5.05], // the way in
  [-18.3, -17.3, 178.3, 185.7, 0.02, 4.6],
  hallRoom(COSMO_HALL),
]);

/** Planet Hollywood: a door in the recess of the mall's Strip front (x 18.4, z 575), the casino behind the shops. */
export const PLANET = row('inside-planet-hollywood', makeTurn({ from: [21.6, 141.95], to: [24.8, 575] }), [
  [20.6, 62.1, 115.9, 144.1, -0.3, 14.9],
  [14.6, 21.1, 139.8, 144.1, -0.3, 5.1], // the way in
  [13.6, 15.4, 140.2, 143.7, 0.02, 3.95],
  hallRoom(PLANET_HALL),
]);

/**
 * The Miracle Mile Shops: from the Strip door beside the white drum with the red M (z 516.5) down the mall to the court with the rain show. New: its
 * own numbers are the true-size map's, 2.5 m north.
 */
export const MIRACLE_SHOPS = row('inside-miracle-mile-shops', makeTurn({ from: [11.15, 514], to: [11.1, 516.5] }), [
  [15.9, 66.2, 508.4, 519.6, -0.3, 7.3],
  [65.9, 87.4, 503.6, 524.4, -0.3, 10.6],
  [11.45, 16.1, 509.4, 518.6, -0.3, 5.2], // the way in
  [10.4, 12.7, 510.6, 517.4, 0.02, 4.6],
]);

/**
 * Paris: the door in the front behind the tower's Strip leg (x 30, z 280 to 288), where the old map's shops stood in the way of the old one.
 * The room runs 24 m further east than the old map's, so that the tower's east leg lands in the middle of it, as it does.
 */
export const PARIS = row('inside-paris', makeTurn({ from: [36, 92], to: [35.4, 284] }), [
  [35.3, 110.7, 57.3, 98.7, -0.3, 12.9],
  [30.7, 35.5, 88.1, 95.9, -0.3, 5.05], // the way in
  [29.9, 30.9, 88.7, 95.3, 0.02, 4.6],
  [27.5, 30.5, 88.7, 95.3, 0.02, 4.6, 'solids'], // the building's solid stands two metres in front of its wall here
]);

/** Horseshoe: under the porte-cochere behind the Grand Bazaar Shops, the casino's own west front (x 190, z 60 to 115). */
export const HORSESHOE = row('inside-horseshoe', makeTurn({ from: [54, 37], to: [195.3, 88] }), [
  [53.3, 94.7, 17.3, 56.7, -0.3, 11.9],
  [48.6, 53.5, 32.6, 41.4, -0.3, 5.05], // the way in
  [47.8, 48.9, 33.1, 40.9, 0.02, 4.6],
]);

/**
 * The Grand Bazaar Shops: the tenants' fronts in the lane between the market's roofs, outdoors. Nothing is taken out of the buildings, so its rooms lie
 * under the ground: they only say where the loader measures to.
 */
export const GRAND_BAZAAR = row('inside-grand-bazaar', makeTurn({ from: [45, 100], to: [45, 100] }), [
  [6, 102.6, 50, 124.4, -0.3, -0.2, 'solids'],
]);

/** Every inside, one a line. */
/**
 * Via Bellagio: the real arcade runs west from the corner of Flamingo Road along the north shore, in the hotel's low building (11 m; its east wall there is
 * x -65, z 70 to 77). The old one fits as it is, its Strip door in that wall; the roof opens over its glass vault, so the sky shows as in the real one.
 */
export const VIA_BELLAGIO = row('inside-via-bellagio', makeTurn({ from: [-24.4, 116.2], to: [-64.97, 73.5] }), [
  [-124.65, -24.4, 110.35, 122.05, -0.3, 11.6],
  [-24.45, -23.9, 113.4, 119, 0.02, 4.4], // the doorway
  [-24.9, -20.5, 112.9, 119.5, -0.3, 4.4, 'solids'],
]);

/** Boxes along the slanted corner wall of Category 10: a stair of thin ones from `s0` to `s1` metres along it, from `n0` to `n1` metres into the building. */
const slantBoxes = (s0: number, s1: number, n0: number, n1: number, y0: number, y1: number, step: number, solids?: 'solids'): OldRoom[] => {
  const { x, z, out } = CATEGORY10_DOOR;
  const boxes: OldRoom[] = [];
  for (let s = s0; s < s1 - 0.01; s += step) {
    // along the wall is (-out z, out x); a step's box reaches from its outer to its inner side at its own middle
    const m = s + step / 2;
    const [ax, bx] = [x - out[1] * s, x - out[1] * (s + step)];
    const mid = z + out[0] * m;
    boxes.push([ax, bx, mid + n0 / -out[1], mid + n1 / -out[1], y0, y1, ...(solids ? [solids] as const : [])] as OldRoom);
  }
  return boxes;
};

/** ABC Stores at 23 Fremont Street, behind the front on the mall's south side. */
export const ABC_FREMONT = row('inside-abc-fremont', makeTurn({ from: [0, 0], to: [2431, -6246.2] }), [
  [-6.25, 6.25, -7.25, 7.25, -0.3, 5.6],
  [-2.3, 2.3, -11.9, -7.1, -0.3, 4.2], // the lobby through the front
  [-2.2, 2.2, -12.9, -11.9, 0.02, 3.35],
  [-2.2, 2.2, -13.6, -10.6, 0.02, 3.35, 'solids'],
]);

/** Fremont Street: the Golden Nugget, its door in the front on the mall (insideFremont.district.ts builds both about their own middles). */
export const GOLDEN_NUGGET = row('inside-golden-nugget', makeTurn({ from: [0, 0], to: [2517, -6184] }), [
  [-17.25, 17.25, -16.25, 16.25, -0.3, 8.3],
  [10, 16, -21.9, -15.9, -0.3, 5.05], // the way in
  [10.1, 15.9, -22.6, -21.6, 0.02, 4.6],
  [10.1, 15.9, -23.4, -20.4, 0.02, 4.6, 'solids'],
  hallRoom(NUGGET_HALL),
]);

/** Binion's, across the mall. */
export const BINIONS = row('inside-binions', makeTurn({ from: [0, 0], to: [2556, -6239] }), [
  [-16.25, 16.25, -12.75, 12.75, -0.3, 5.9],
  [-14, -8, 12.4, 19.2, -0.3, 5.05], // the way in
  [-13.9, -8.1, 18.8, 19.8, 0.02, 4.6],
  [-13.9, -8.1, 17.6, 20.6, 0.02, 4.6, 'solids'],
]);

/** Fremont Street: Circa (insideFremontMore.district.ts). */
export const CIRCA = row('inside-circa', makeTurn({ from: [0, 0], to: [2433, -6305.5] }), [
  [-17.25, 17.25, -14.25, 14.25, -0.3, 10.5],
  [-15.5, -9.5, 13.9, 20, -0.3, 5.05], // the way in
  [-15.4, -9.6, 19.5, 20.5, 0.02, 4.4],
  [-15.4, -9.6, 18.8, 21.6, 0.02, 4.4, 'solids'],
  hallRoom(CIRCA_HALL),
]);

/** Fremont Street: Four Queens (insideFremontMore.district.ts). */
export const FOUR_QUEENS = row('inside-four-queens', makeTurn({ from: [0, 0], to: [2621, -6134] }), [
  [-15.25, 15.25, -12.25, 12.25, -0.3, 6.7],
  [7.5, 13.5, -17.8, -11.9, -0.3, 5.05], // the way in
  [7.6, 13.4, -18.3, -17.3, 0.02, 4.4],
  [7.6, 13.4, -19.4, -16.6, 0.02, 4.4, 'solids'],
  hallRoom(QUEENS_HALL),
]);

/** Fremont Street: The D (insideFremontMore.district.ts). */
export const THE_D = row('inside-the-d', makeTurn({ from: [0, 0], to: [2720, -6082.5] }), [
  [-15.25, 15.25, -11.25, 11.25, -0.3, 6.1],
  [7.5, 13.5, -16.9, -10.9, -0.3, 5.05], // the way in
  [7.6, 13.4, -17.4, -16.4, 0.02, 4.4],
  [7.6, 13.4, -18.5, -15.7, 0.02, 4.4, 'solids'],
  hallRoom(D_HALL),
]);

/** Fremont Street: Fremont (insideFremontMore.district.ts). */
export const FREMONT_CASINO = row('inside-fremont-casino', makeTurn({ from: [0, 0], to: [2627.5, -6199.5] }), [
  [-15.25, 15.25, -12.25, 12.25, -0.3, 6.5],
  [-13.5, -7.5, 11.9, 18, -0.3, 5.05], // the way in
  [-13.4, -7.6, 17.5, 18.5, 0.02, 4.4],
  [-13.4, -7.6, 16.8, 19.6, 0.02, 4.4, 'solids'],
  hallRoom(FREMONT_HALL),
]);

/** Fremont Street: Golden Gate (insideFremontMore.district.ts). */
export const GOLDEN_GATE = row('inside-golden-gate', makeTurn({ from: [0, 0], to: [2393, -6258.5] }), [
  [-10.25, 10.25, -9.25, 9.25, -0.3, 5.9],
  [2.5, 8.5, -15.1, -8.9, -0.3, 5.05], // the way in
  [2.6, 8.4, -15.6, -14.6, 0.02, 4.4],
  [2.6, 8.4, -16.7, -13.9, 0.02, 4.4, 'solids'],
  hallRoom(GATE_HALL),
]);

/** Fremont Street: Plaza (insideFremontMore.district.ts). */
export const PLAZA = row('inside-plaza', makeTurn({ from: [0, 0], to: [2335, -6314.5] }), [
  [-15.25, 15.25, -12.25, 12.25, -0.3, 7.5],
  [14.9, 23.6, 4, 10, -0.3, 5.05], // the way in
  [23.1, 24.1, 4.1, 9.9, 0.02, 4.4],
  [22.4, 25.2, 4.1, 9.9, 0.02, 4.4, 'solids'],
  hallRoom(PLAZA_HALL),
]);

/** Downtown: El Cortez (insideDowntown.district.ts). */
export const EL_CORTEZ = row('inside-el-cortez', makeTurn({ from: [0, 0], to: [3035, -6014] }), [
  [-14.25, 14.25, -11.25, 11.25, -0.3, 5.9],
  [-19.6, -13.9, -9.5, -3.5, -0.3, 5.05], // the way in
  [-20.1, -19.1, -9.4, -3.6, 0.02, 4.4],
  [-21.2, -18.4, -9.4, -3.6, 0.02, 4.4, 'solids'],
  hallRoom(CORTEZ_HALL),
]);

/** Downtown: Downtown Grand (insideDowntown.district.ts). */
export const DOWNTOWN_GRAND = row('inside-downtown-grand', makeTurn({ from: [0, 0], to: [2795, -6295] }), [
  [-15.25, 15.25, -12.25, 12.25, -0.3, 6.7],
  [-20.1, -14.9, -10.5, -4.5, -0.3, 5.05], // the way in
  [-20.6, -19.6, -10.4, -4.6, 0.02, 4.4],
  [-21.7, -18.9, -10.4, -4.6, 0.02, 4.4, 'solids'],
  hallRoom(GRAND_HALL),
]);

/** Downtown: California (insideDowntown.district.ts). */
export const CALIFORNIA = row('inside-california', makeTurn({ from: [0, 0], to: [2538, -6441] }), [
  [-15.25, 15.25, -12.25, 12.25, -0.3, 6.1],
  [14.9, 21.6, 4.5, 10.5, -0.3, 5.05], // the way in
  [21.1, 22.1, 4.6, 10.4, 0.02, 4.4],
  [20.4, 23.2, 4.6, 10.4, 0.02, 4.4, 'solids'],
  hallRoom(CALIFORNIA_HALL),
]);

/** Downtown: Main Street Station (insideDowntown.district.ts). */
export const MAIN_STREET = row('inside-main-street', makeTurn({ from: [0, 0], to: [2460, -6548] }), [
  [-14.25, 14.25, -13.25, 13.25, -0.3, 7.7],
  [13.9, 19.1, 5.5, 11.5, -0.3, 5.05], // the way in
  [18.6, 19.6, 5.6, 11.4, 0.02, 4.4],
  [17.9, 20.7, 5.6, 11.4, 0.02, 4.4, 'solids'],
  hallRoom(STATION_HALL),
]);

/** Category 10 in the Flamingo's north corner: made for this map, in world metres. The street door is in the slanted corner wall (heroCategory10Facts.ts). */
export const CATEGORY_TEN = row('inside-category10', makeTurn({ from: [0, 0], to: [0, 0] }), [
  [1.1, 33.4, -261.9, -228, -0.3, 5.7],
  [9.3, 33.4, -277.2, -261.9, -0.3, 5.7],
  ...slantBoxes(-2.8, 5.6, 0.55, 5, -0.3, 5.7, 0.7), // the corner behind the slanted wall
  ...slantBoxes(-1.65, 1.65, -0.2, 0.2, 0.02, 2.98, 0.33), // the two shut leaves
  ...slantBoxes(-1.65, 1.65, -1.6, 1.6, 0.02, 2.98, 0.33, 'solids'), // well into the hall, or slivers of the front stand in the way
]);

/** Boxes behind the airport's slanted curb front, a stair of thin ones: from `n0` metres before the wall to `n1` behind it, or to the hall. */
const curbBoxes = (z0: number, z1: number, n0: number, n1: number | 'hall', y1: number, step: number, solids?: 'solids'): OldRoom[] => {
  const boxes: OldRoom[] = [];
  for (let z = z0; z < z1 - 0.01; z += step) {
    const x = baggageWall(z + step / 2);
    boxes.push([x - n0, n1 === 'hall' ? BAGGAGE_HALL.x0 - 0.3 : x + n1, z, z + step, 0.02, y1, ...(solids ? [solids] as const : [])] as OldRoom);
  }
  return boxes;
};

/** Harry Reid, Terminal 1: the baggage claim behind the curb doors where he arrives. New, in metres from its own middle (airportHallFacts.ts). */
export const TERMINAL_ONE = row('inside-t1-baggage', makeTurn({ from: [0, 0], to: BAGGAGE_AT }), [
  [BAGGAGE_HALL.x0 - 0.5, BAGGAGE_HALL.x1 + 0.5, BAGGAGE_HALL.z0 - 0.5, BAGGAGE_HALL.z1 + 0.5, -0.3, BAGGAGE_HALL.h + 0.5],
  ...curbBoxes(BAGGAGE_DOOR.z0, BAGGAGE_DOOR.z1, 0.4, 'hall', BAGGAGE_DOOR.h, 0.43), // the lobby between the front and the hall
  ...curbBoxes(BAGGAGE_DOOR.z0, BAGGAGE_DOOR.z1, 1.6, 1.6, BAGGAGE_DOOR.h, 0.43, 'solids'),
]);

/** Harry Reid, Terminal 3: Level Zero behind the curb doors and the ticketing hall over it. New, in metres from its own middle (terminal3Facts.ts). */
export const TERMINAL_THREE = row('inside-t3', makeTurn({ from: [0, 0], to: T3_AT }), [
  [T3_HALL.x0 - 0.4, T3_HALL.x1 + 0.5, T3_HALL.z0 - 0.5, T3_HALL.z1 + 0.5, -0.3, T3_HALL.h + 0.8],
  ...T3_DOORS.flatMap((x): OldRoom[] => [
    [x - T3_DOOR.half, x + T3_DOOR.half, t3Front(x) - 0.4, T3_HALL.z0 - 0.4, 0.02, T3_DOOR.h],
    [x - T3_DOOR.half, x + T3_DOOR.half, t3Front(x) - 1.6, T3_HALL.z0 - 0.4, 0.02, T3_DOOR.h, 'solids'],
  ]),
]);
/** The Shops at Crystals: two levels round a bent hall, with a door on the Boulevard and one on CityCenter Place. New, in metres from its own middle (crystalsHallFacts.ts). */
export const CRYSTALS = row('inside-crystals', makeTurn({ from: [0, 0], to: CRYSTALS_AT }), CRYSTALS_ROOMS);

/** The Metro station south of Mandalay Bay: the lobby, booking and the cells. New, in metres from its own middle (metroStationFacts.ts). */
export const METRO_STATION = row('inside-metro-station', makeTurn({ from: [0, 0], to: STATION_AT }), [
  [METRO_HALL.x0 - 0.3, METRO_HALL.x1 + 0.2, METRO_HALL.z0 - 0.3, METRO_HALL.z1 + 0.3, -0.3, METRO_HALL.h + 0.1],
  [METRO_HALL.x1 + 0.1, STATION_DOOR.front + 0.4, STATION_DOOR.z - STATION_DOOR.half, STATION_DOOR.z + STATION_DOOR.half, 0.02, STATION_DOOR.h],
  [METRO_HALL.x1 + 0.1, STATION_DOOR.front + 1.6, STATION_DOOR.z - STATION_DOOR.half, STATION_DOOR.z + STATION_DOOR.half, 0.02, STATION_DOOR.h, 'solids'],
]);

/**
 * Boxes along a door that stands askew, a stair of thin ones from `s0` to `s1` metres along it (to the right of whoever comes in): from `n0` metres out of
 * it to `n1` (behind it below zero), or, with `to`, from that z to `n1`. For a door that looks more south or north than east or west.
 */
const askew = (d: { x: number; z: number; out: readonly [number, number] }, s0: number, s1: number, n0: number, n1: number, y0: number, y1: number, step: number, solids?: 'solids', to?: number): OldRoom[] => {
  const n = Math.round((s1 - s0) / step);
  return Array.from({ length: n }, (_, i): OldRoom => {
    const [a, e] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n];
    const mid = d.z - (d.out[0] * (a + e)) / 2;
    const [xs, zs] = [[d.x + d.out[1] * a, d.x + d.out[1] * e], [to ?? mid + n0 / d.out[1], mid + n1 / d.out[1]]].map((q) => q.sort((p, r) => p - r));
    return [xs[0], xs[1], zs[0], zs[1], y0, y1, solids];
  });
};

/** Virgin Hotels Las Vegas: the lobby, the casino and The Kitchen, new, in world metres; the doors stand askew in their recess (virginFacts.ts). */
export const VIRGIN = row('inside-virgin', makeTurn({ from: [0, 0], to: [0, 0] }), [
  [VIRGIN_LOBBY.x0 - 0.2, VIRGIN_LOBBY.x1 + 0.2, VIRGIN_LOBBY.z0 - 0.2, VIRGIN_LOBBY.z1 + 0.2, -0.3, VIRGIN_LOBBY.h + 0.4],
  [VIRGIN_CASINO.x0 - 0.7, VIRGIN_CASINO.x1 + 0.7, VIRGIN_CASINO.z0 - 0.7, VIRGIN_CASINO.z1 + 0.7, -0.3, VIRGIN_CASINO.h + 0.9],
  [VIRGIN_KITCHEN.x0 - 0.2, VIRGIN_KITCHEN.x1 + 0.2, VIRGIN_KITCHEN.z0 - 0.2, VIRGIN_KITCHEN.z1 + 0.2, -0.3, VIRGIN_KITCHEN.h + 0.4],
  ...askew(VIRGIN_DOOR, -VIRGIN_DOOR.half, VIRGIN_DOOR.half, 0, -0.2, -0.3, VIRGIN_PASSAGE.h + 0.1, 0.46, undefined, VIRGIN_PASSAGE.z0), // the passage
  ...askew(VIRGIN_DOOR, -VIRGIN_DOOR.half, VIRGIN_DOOR.half, -0.25, 0.06, 0.02, VIRGIN_DOOR.h - 0.02, 0.33), // the two shut leaves
  ...askew(VIRGIN_DOOR, -VIRGIN_DOOR.half, VIRGIN_DOOR.half, -2.8, 1.6, 0.02, VIRGIN_DOOR.h - 0.02, 0.33, 'solids'), // and what is solid behind and before them
]);

/** AREA15: the Spine, the grocery and what is behind its fourth freezer, in world metres; the doors stand askew in the white portal (area15Facts.ts). */
export const AREA_FIFTEEN = row('inside-area15', makeTurn({ from: [0, 0], to: [0, 0] }), [
  [A15_SPINE.x0, A15_SPINE.x1, A15_SPINE.z0, A15_SPINE.z1, -0.3, A15_SPINE.h + 0.4],
  [A15_MART.x0, A15_MART.x1, A15_MART.z0, A15_MART.z1, -0.3, A15_MART.h + 0.4],
  [A15_COLD.x0, A15_COLD.x1, A15_COLD.z0, A15_COLD.z1, -0.3, A15_COLD.h + 0.4],
  ...askew(A15_DOOR, -A15_DOOR.half, A15_DOOR.half, 0, -0.2, -0.3, A15_PASSAGE.h + 0.1, 0.4, undefined, A15_PASSAGE.z0), // the passage
  ...askew(A15_DOOR, -A15_DOOR.half, A15_DOOR.half, -0.25, 0.06, 0.02, A15_DOOR.h - 0.02, 0.34), // the two shut leaves
  ...askew(A15_DOOR, -A15_DOOR.half, A15_DOOR.half, -5, 1.6, 0.02, A15_DOOR.h - 0.02, 0.34, 'solids'), // and what is solid behind and before them
]);

/** Allegiant Stadium: the bowl, the club behind the glass and the five halls. New, in metres from its middle (stadiumFacts.ts). */
export const STADIUM = row('inside-stadium', makeTurn({ from: [0, 0], to: STADIUM_AT }), stadiumRooms());

/** The Rio: the casino, the Lapa Lounge and the Canteen Food Hall, new, in world metres; the doors are the middle ones of the red portal (rioFacts.ts). */
export const RIO = row('inside-rio', makeTurn({ from: [0, 0], to: [0, 0] }), [
  [RIO_CASINO.x0 - 0.7, RIO_CASINO.x1 + 0.7, RIO_CASINO.z0 - 0.7, RIO_CASINO.z1 + 0.7, -0.3, RIO_CASINO.h + 0.9],
  [RIO_LOUNGE.x0 - 0.2, RIO_LOUNGE.x1 + 0.2, RIO_LOUNGE.z0 - 0.2, RIO_LOUNGE.z1 + 0.2, -0.3, RIO_LOUNGE.h + 0.4],
  [RIO_CANTEEN.x0 - 0.2, RIO_CANTEEN.x1 + 0.2, RIO_CANTEEN.z0 - 0.2, RIO_CANTEEN.z1 + 0.2, -0.3, RIO_CANTEEN.h + 0.4],
  ...askew(RIO_DOOR, -RIO_DOOR.half, RIO_DOOR.half, 0, -0.2, -0.3, RIO_PASSAGE.h + 0.1, 0.5, undefined, RIO_PASSAGE.z0), // the passage
  ...askew(RIO_DOOR, -RIO_DOOR.half, RIO_DOOR.half, -0.25, 0.2, 0.02, RIO_DOOR.h - 0.02, 0.5), // the two shut leaves
  ...askew(RIO_DOOR, -RIO_DOOR.half, RIO_DOOR.half, -2.8, 1.6, 0.02, RIO_DOOR.h - 0.02, 0.5, 'solids'), // and what is solid behind and before them
]);

/** The same stair of boxes for a door that looks more west than anywhere else: with `to`, from `n1` metres out of it in to that x. */
const askewWest = (d: { x: number; z: number; out: readonly [number, number] }, s0: number, s1: number, n0: number, n1: number, y0: number, y1: number, step: number, solids?: 'solids', to?: number): OldRoom[] => {
  const n = Math.round((s1 - s0) / step);
  return Array.from({ length: n }, (_, i): OldRoom => {
    const [a, e] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n];
    const mid = d.x + (d.out[1] * (a + e)) / 2;
    return [mid + n1 / d.out[0], to ?? mid + n0 / d.out[0], d.z - d.out[0] * a, d.z - d.out[0] * e, y0, y1, solids];
  });
};

/** The Westgate: the lobby, the casino and the SuperBook, new, in world metres; the doors stand askew in the bent front (westgateFacts.ts). */
export const WESTGATE = row('inside-westgate', makeTurn({ from: [0, 0], to: [0, 0] }), [
  [WESTGATE_LOBBY.x0 - 0.2, WESTGATE_LOBBY.x1 + 0.2, WESTGATE_LOBBY.z0 - 0.2, WESTGATE_LOBBY.z1 + 0.2, -0.3, WESTGATE_LOBBY.h + 0.4],
  [WESTGATE_CASINO.x0 - 0.7, WESTGATE_CASINO.x1 + 0.7, WESTGATE_CASINO.z0 - 0.7, WESTGATE_CASINO.z1 + 0.7, -0.3, WESTGATE_CASINO.h + 0.9],
  [WESTGATE_BOOK.x0 - 0.2, WESTGATE_BOOK.x1 + 0.2, WESTGATE_BOOK.z0 - 0.2, WESTGATE_BOOK.z1 + 0.2, -0.3, WESTGATE_BOOK.h + 0.4],
  ...askewWest(WESTGATE_DOOR, -WESTGATE_DOOR.half, WESTGATE_DOOR.half, 0, -0.2, -0.3, WESTGATE_PASSAGE.h + 0.1, 0.5, undefined, WESTGATE_PASSAGE.x1), // the passage
  ...askewWest(WESTGATE_DOOR, -WESTGATE_DOOR.half, WESTGATE_DOOR.half, -0.25, 0.2, 0.02, WESTGATE_DOOR.h - 0.02, 0.5), // the two shut leaves
  ...askewWest(WESTGATE_DOOR, -WESTGATE_DOOR.half, WESTGATE_DOOR.half, -2.8, 3.8, 0.02, WESTGATE_DOOR.h - 0.02, 0.5, 'solids'), // and what is solid behind them, and before them where the podium's great box stands out of its front
]);

// Ellis Island on Koval Lane (ellisInterior.ts): the hall behind the doors, the beer hall, the hall behind the big window, the pub, the casino; then the two
// shut leaves, and what is solid behind and before them.
export const ELLIS_ISLAND = row('inside-ellis-island', makeTurn({ from: [0, 0], to: [0, 0] }), [
  ...[ELLIS_ENTRY, ELLIS_YARD, ELLIS_WINDOWS, ELLIS_PUB].map((r): OldRoom => [r.x0 - 0.2, r.x1 + 0.2, r.z0 - 0.2, r.z1 + 0.2, -0.3, r.h + 0.4]),
  [ELLIS_CASINO.x0 - 0.7, ELLIS_CASINO.x1 + 0.7, ELLIS_CASINO.z0 - 0.7, ELLIS_CASINO.z1 + 0.7, -0.3, ELLIS_CASINO.h + 0.9],
  [ELLIS_DOOR.x - 0.02, ELLIS_DOOR.x + 0.3, ELLIS_DOOR.z - ELLIS_DOOR.half, ELLIS_DOOR.z + ELLIS_DOOR.half, 0.02, ELLIS_DOOR.h - 0.02],
  [ELLIS_DOOR.x - 1.5, ELLIS_DOOR.x + 1.6, ELLIS_DOOR.z - ELLIS_DOOR.half, ELLIS_DOOR.z + ELLIS_DOOR.half, 0.02, ELLIS_DOOR.h - 0.02, 'solids'],
]);

// The Tuscany on Flamingo Road (tuscanyInterior.ts): the hall behind the casino's doors, the steakhouse, the pub, the café, the lounge, the hotel's lobby and
// the walk between; the casino; then each door's shut leaves, and what is solid behind and before them.
export const TUSCANY = row('inside-tuscany', makeTurn({ from: [0, 0], to: [0, 0] }), [
  ...[TUSC.ENTRY, TUSC.GARDENS, TUSC.PUB, TUSC.CAFE, TUSC.PIAZZA, TUSC.LOBBY].map((r): OldRoom => [r.x0 - 0.2, r.x1 + 0.2, r.z0 - 0.2, r.z1 + 0.2, -0.3, r.h + 0.4]),
  // (the walk's three pieces, wide enough to meet: what is left between two of them would stand across it)
  ...[TUSC.WALK_A, TUSC.WALK_B, TUSC.WALK_C].map((r): OldRoom => [r.x0 - 0.42, r.x1 + 0.42, r.z0 - 0.42, r.z1 + 0.42, -0.3, r.h + 0.4]),
  [TUSC.CASINO.x0 - 0.7, TUSC.CASINO.x1 + 0.7, TUSC.CASINO.z0 - 0.7, TUSC.CASINO.z1 + 0.7, -0.3, TUSC.CASINO.h + 0.9],
  ...[TUSC.DOOR, TUSC.HOTEL_DOOR].flatMap((d): OldRoom[] => [
    [d.x - d.half, d.x + d.half, d.z - 0.02, d.z + 0.3, 0.02, d.h - 0.02],
    [d.x - d.half, d.x + d.half, d.z - 1.5, d.z + 1.6, 0.02, d.h - 0.02, 'solids'],
  ]),
]);

/** The same boxes for a door that looks north: its right hand runs the other way, so their ends come out crossed. */
const askewNorth = (...a: Parameters<typeof askew>): OldRoom[] => askew(...a).map(([a0, a1, c0, c1, ...rest]) => [Math.min(a0, a1), Math.max(a0, a1), Math.min(c0, c1), Math.max(c0, c1), ...rest] as OldRoom);
/** And for one that looks more west or east: thin boxes along z, from `n0` metres out of the door to `n1` behind it, or to that x. */
const slantWest = (d: { x: number; z: number; out: readonly [number, number]; half: number; h: number }, n0: number, n1: number | { to: number }, y0: number, y1: number, n: number, solids?: 'solids'): OldRoom[] => {
  const [z0, step] = [d.z - d.half * Math.abs(d.out[0]), (2 * d.half * Math.abs(d.out[0])) / n];
  return Array.from({ length: n }, (_, i): OldRoom => {
    const x = d.x - ((z0 + step * (i + 0.5) - d.z) * d.out[1]) / d.out[0];
    return [x - n0, typeof n1 === 'number' ? x + n1 : n1.to, z0 + step * i, z0 + step * (i + 1), y0, y1, ...(solids ? [solids] as const : [])] as OldRoom;
  });
};

// Silver Sevens on Paradise Road (silverSevensInterior.ts): the casino, the café; then, for each of its two slanted doors, the way in behind it, its shut
// leaves, and what is solid behind and before them.
export const SILVER_SEVENS = row('inside-silver-sevens', makeTurn({ from: [0, 0], to: [0, 0] }), [
  [SEVENS.CASINO.x0 - 0.7, SEVENS.CASINO.x1 + 0.7, SEVENS.CASINO.z0 - 0.7, SEVENS.CASINO.z1 + 0.7, -0.3, SEVENS.CASINO.h + 0.9],
  [SEVENS.CAFE.x0 - 0.2, SEVENS.CAFE.x1 + 0.2, SEVENS.CAFE.z0 - 0.2, SEVENS.CAFE.z1 + 0.2, -0.3, SEVENS.CAFE.h + 0.4],
  ...askewNorth(SEVENS.DOOR, -SEVENS.DOOR.half, SEVENS.DOOR.half, 0, -0.2, -0.3, SEVENS.PASSAGE.h + 0.1, 0.44, undefined, SEVENS.CASINO.z0),
  ...askewNorth(SEVENS.DOOR, -SEVENS.DOOR.half, SEVENS.DOOR.half, -0.25, 0.06, 0.02, SEVENS.DOOR.h - 0.02, 0.34),
  ...askewNorth(SEVENS.DOOR, -SEVENS.DOOR.half, SEVENS.DOOR.half, -4.4, 1.6, 0.02, SEVENS.DOOR.h - 0.02, 0.34, 'solids'),
  ...slantWest(SEVENS.WEST_DOOR, -0.2, { to: SEVENS.CASINO.x0 }, -0.3, SEVENS.WEST_PASSAGE.h + 0.1, 10),
  ...slantWest(SEVENS.WEST_DOOR, 0.06, 0.25, 0.02, SEVENS.WEST_DOOR.h - 0.02, 13),
  ...slantWest(SEVENS.WEST_DOOR, 1.6, { to: SEVENS.CASINO.x0 }, 0.02, SEVENS.WEST_DOOR.h - 0.02, 13, 'solids'),
]);

/**
 * Palace Station on Sahara: the casino behind the main doors, the bingo hall north of it, the sports book and the food hall east, the lounge south, the hotel's
 * lobby in the west and the long walk between them. Both doors stand askew: the main ones look north, the hotel's west. The rooms' boxes meet in the ways through.
 */
export const PALACE_STATION = row('inside-palace-station', makeTurn({ from: [0, 0], to: [0, 0] }), [
  [PALACE.CASINO.x0 - 0.7, PALACE.CASINO.x1 + 0.7, PALACE.CASINO.z0 - 0.7, PALACE.CASINO.z1 + 0.7, -0.3, PALACE.CASINO.h + 0.9],
  [PALACE.BINGO.x0 - 0.2, PALACE.BINGO.x1 + 0.2, PALACE.BINGO.z0 - 0.2, PALACE.BINGO.z1 + 0.6, -0.3, PALACE.BINGO.h + 0.4],
  ...[PALACE.SPORTS, PALACE.FOOD, PALACE.LOUNGE].map((r) => [r.x0 - 0.2, r.x1 + 0.2, r.z0 - 0.2, r.z1 + 0.2, -0.3, r.h + 0.4] as OldRoom),
  [PALACE.LOBBY.x0 - 0.2, PALACE.LOBBY.x1 + 0.6, PALACE.LOBBY.z0 - 0.2, PALACE.LOBBY.z1 + 0.2, -0.3, PALACE.LOBBY.h + 0.4],
  [PALACE.WALK.x0 - 0.6, PALACE.WALK.x1 + 0.6, PALACE.WALK.z0 - 0.2, PALACE.WALK.z1 + 0.2, -0.3, PALACE.WALK.h + 0.4],
  ...askewNorth(PALACE.DOOR, -PALACE.DOOR.half, PALACE.DOOR.half, 0, -0.2, -0.3, PALACE.PASSAGE.h + 0.1, 0.44, undefined, PALACE.CASINO.z0),
  ...askewNorth(PALACE.DOOR, -PALACE.DOOR.half, PALACE.DOOR.half, -0.25, 0.06, 0.02, PALACE.DOOR.h - 0.02, 0.34),
  ...askewNorth(PALACE.DOOR, -PALACE.DOOR.half, PALACE.DOOR.half, -4.4, 1.6, 0.02, PALACE.DOOR.h - 0.02, 0.34, 'solids'),
  ...slantWest(PALACE.HOTEL_DOOR, -0.2, { to: PALACE.LOBBY.x0 }, -0.3, PALACE.HOTEL_PASSAGE.h + 0.1, 10),
  ...slantWest(PALACE.HOTEL_DOOR, 0.06, 0.25, 0.02, PALACE.HOTEL_DOOR.h - 0.02, 13),
  ...slantWest(PALACE.HOTEL_DOOR, 1.6, { to: PALACE.LOBBY.x0 }, 0.02, PALACE.HOTEL_DOOR.h - 0.02, 13, 'solids'),
]);

/** A door in a straight wall as a room needs it: the hole from a hand before the wall to `deep` metres behind it, and the solids taken from 1.8 m before it. */
function straight(d: { x: number; z: number; out: readonly [number, number]; half: number; h: number }, deep: number): OldRoom[] {
  const [ox, oz] = d.out;
  const box = (near: number, far: number, h: number, solids?: 'solids'): OldRoom => {
    const [a, c] = [oz ? d.z + oz * near : d.x + ox * near, oz ? d.z - oz * far : d.x - ox * far].sort((p, q) => p - q);
    return oz ? [d.x - d.half, d.x + d.half, a, c, 0.02, h, solids] : [a, c, d.z - d.half, d.z + d.half, 0.02, h, solids];
  };
  return [box(0.16, deep, d.h), box(1.8, deep + 1.2, d.h, 'solids')];
}
const inFull = (h: { x0: number; x1: number; z0: number; z1: number; h: number }, grow: number, over: number): OldRoom => [h.x0 - grow, h.x1 + grow, h.z0 - grow, h.z1 + grow, -0.3, h.h + over];

/** The OYO Las Vegas: the lobby, the casino floor and Steak 'n Shake in the casino's house, and the Indian kitchen in the glass pavilion before it. */
export const OYO = row('inside-oyo', HERE, [
  inFull(OYO_CASINO, 0.7, 0.9),
  inFull(OYO_LOBBY, 0.1, 0.4),
  inFull(OYO_STEAK, 0.1, 0.4),
  inFull(OYO_TAJ, 0.05, 0.4),
  ...straight(OYO_STEAK_DOOR, OYO_STEAK.z0 - OYO_STEAK_DOOR.z + 0.1),
  ...straight(OYO_TAJ_DOOR, OYO_TAJ_DOOR.x - OYO_TAJ.x1 + 0.1),
  ...straight(OYO_DOOR, OYO_LOBBY.z0 - OYO_DOOR.z + 0.1),
]);

/** The Mardi Gras on Paradise Road: the casino floor with the front desk behind the copper front, Hurricane Alley south of it, a door to the court. */
export const MARDI_GRAS = row('inside-mardi-gras', HERE, [
  inFull(MG_CASINO, 0.62, 0.9),
  inFull(MG_ALLEY, 0.1, 0.4),
  ...straight(MG_COURT_DOOR, MG_COURT_DOOR.x - MG_CASINO.x1),
  ...straight(MG_DOOR, MG_CASINO.x0 - MG_DOOR.x),
]);

/** The Hofbräuhaus on Paradise Road: the beer hall, and the garden behind it. */
export const HOFBRAU = row('inside-hofbrau', HERE, [
  inFull(HB_HALL, 0.05, 0.4),
  inFull(HB_GARDEN, 0.05, 0.4),
  ...straight(HB_DOOR, HB_HALL.z0 - HB_DOOR.z + 0.1),
]);

/** The Stage Door on Linq Lane: the bar with the machines, and the liquor store behind it. */
export const STAGE_DOOR = row('inside-stage-door', HERE, [
  inFull(SD_CASINO, 0.62, 0.9),
  inFull(SD_LIQUOR, 0.05, 0.4),
  ...straight(SD_LIQUOR_DOOR, SD_LIQUOR.x0 - SD_LIQUOR_DOOR.x + 0.1),
  ...straight(SD_DOOR, SD_DOOR.z - SD_CASINO.z1),
]);

/** The Aztec Inn across from the Strat: the gaming room behind the round front, the cafe beside it. */
export const AZTEC_INN = row('inside-aztec-inn', HERE, [
  inFull(AZ_CASINO, 0.62, 0.9),
  inFull(AZ_CAFE, 0.05, 0.4),
  ...straight(AZ_CAFE_DOOR, AZ_CAFE_DOOR.x - AZ_CAFE.x1 + 0.1),
  ...straight(AZ_DOOR, AZ_DOOR.x - AZ_CASINO.x1),
]);

/** The Double Down Saloon on Paradise Road: one room behind one door. */
export const DOUBLE_DOWN = row('inside-double-down', HERE, [inFull(DD_SALOON, 0.62, 0.8), ...straight(DD_DOOR, DD_DOOR.x - DD_SALOON.x1)]);

/** The Gold Spike downtown: the Lounge between the doors on Ogden Avenue and the ones to the yard; the house stands askew round it (goldSpikeFacts.ts). */
export const GOLD_SPIKE = row('inside-gold-spike', HERE, [
  inFull(GS_LOUNGE, 0.05, 0.4),
  ...([[GS_DOOR, GS_PASSAGE.h, GS_LOUNGE.z1, 3.6], [GS_YARD_DOOR, GS_YARD_PASSAGE.h, GS_LOUNGE.z0, 5.4]] as const).flatMap(([d, h, z, deep]) => [
    ...askew(d, -d.half, d.half, 0, -0.2, -0.3, h + 0.1, 0.42, undefined, z), // the passage
    ...askew(d, -d.half, d.half, -0.25, 0.06, 0.02, d.h - 0.02, 0.34), // the shut leaves
    ...askew(d, -d.half, d.half, -deep, 1.6, 0.02, d.h - 0.02, 0.34, 'solids'), // and what is solid behind and before them
  ]),
]);

/** The two Dotty's, on West Sahara and on South Eastern Avenue: one room each behind a door that looks east (dottysFacts.ts). */
const dottys = ({ door, room }: Tavern) => [inFull(room, 0.05, 0.85), ...straight(door, door.x - room.x1 + 0.1)];
export const DOTTYS_WEST = row('inside-dottys-west', HERE, dottys(DT_SAHARA));
export const DOTTYS_EAST = row('inside-dottys-east', HERE, dottys(DT_EASTERN));

/** The Wynn's way to the pools: from the hall to the lake (WYNN) through the hotel's foot to the porch in the garden (cabanaFacts.ts). */
export const WYNN_POOLS = row('inside-wynn-pools', HERE, [inFull(POOL_WAY, 0.05, 0.4), ...straight(POOL_DOOR, POOL_DOOR.x - POOL_WAY.x1 + 0.1)]);

/** The Cabana Bar & Casino in that garden: a tent without walls (heroCabana.district.ts), so its room takes nothing out; the bar and the tables come when he is near. */
export const CABANA = row('inside-cabana', HERE, [[CABANA_AT[0] - 3.4, CABANA_AT[0] + 3.4, CABANA_AT[1] - 3.4, CABANA_AT[1] + 3.4, 0.1, 2.9]]);

/** A door in a wall that leans a little out of north and south, as a room east or west of it needs it: from before the wall (`near`: farther, the more it leans) to the
 *  room's edge `x`. */
const leaning = (d: { x: number; z: number; out: readonly [number, number]; half: number; h: number }, x: number, near = 0.4): OldRoom[] => {
  const s = Math.sign(d.out[0]);
  const span = (near: number, far: number): [number, number] => (s > 0 ? [x - far, d.x + near] : [d.x - near, x + far]);
  return [[...span(near, 0.1), d.z - d.half, d.z + d.half, 0.02, d.h], [...span(1.8, 0.6), d.z - d.half, d.z + d.half, 0.02, d.h, 'solids']];
};

/** The Paradise Pet Hospital on Flamingo Road, where Lou comes to when he has been hurt too badly: its rooms in metres from their own middle (vetFacts.ts). */
export const PET_HOSPITAL = row('inside-pet-hospital', makeTurn({ from: [0, 0], to: VET_AT }), [
  [VET_HALL.x0 - 0.3, VET_HALL.x1 + 0.3, VET_HALL.z0 - 0.3, VET_HALL.z1 + 0.2, -0.3, VET_HALL.h + 0.3],
  [VET_DOOR.x - VET_DOOR.half, VET_DOOR.x + VET_DOOR.half, VET_HALL.z1 + 0.1, VET_DOOR.front + 0.4, 0.02, VET_DOOR.h],
  [VET_DOOR.x - VET_DOOR.half, VET_DOOR.x + VET_DOOR.half, VET_HALL.z1 + 0.1, VET_DOOR.front + 1.6, 0.02, VET_DOOR.h, 'solids'],
]);

/** Lou's house in Paradise Palms: its rooms under the roof, in metres from the middle of its front (metro/places/louHousePlan.ts). */
export const LOU_HOUSE = row('inside-lou-house', makeTurn({ from: [0, 0], to: [LOUS.origin.x, LOUS.origin.z] }), [[LOUS.u0 + 0.2, LOUS.u1 - 0.2, LOUS.back + 0.2, -0.2, 0.09, 2.2]]);

/** South Point: the lobby behind the big porch, the floor under its vault, the race and sports book (southPointFacts.ts). */
export const SOUTH_POINT = row('inside-south-point', HERE, [inFull(SPT.LOBBY, 0.1, 0.4), inFull(SPT.CASINO, 0.7, 0.4), inFull(SPT.BOOK, 0.1, 0.4), ...leaning(SPT.DOOR, SPT.LOBBY.x1)]);

/** Red Rock: the passage behind the north door, the floor round the Lucky Bar, the sports book (redRockFacts.ts). */
export const RED_ROCK = row('inside-red-rock', HERE, [inFull(RRK.PASSAGE, 0.1, 0.4), inFull(RRK.CASINO, 0.7, 0.4), inFull(RRK.BOOK, 0.1, 0.4), ...straight(RRK.DOOR, RRK.PASSAGE.z0 - RRK.DOOR.z + 0.1)]);

/** Green Valley Ranch: the hall under painted vaults, the floor round the Drop Bar, the Italian kitchen (greenValleyFacts.ts). */
export const GREEN_VALLEY = row('inside-green-valley', HERE, [inFull(GVR.HALL, 0.1, 0.4), inFull(GVR.CASINO, 0.7, 0.4), inFull(GVR.TABLE, 0.1, 0.4), ...leaning(GVR.DOOR, GVR.HALL.x1, 0.66)]);

/** The Gold Coast: the lobby behind the three arches, the floor under its gold tray, sixteen of its lanes (goldCoastFacts.ts). */
export const GOLD_COAST = row('inside-gold-coast', HERE, [inFull(GCO.HALL, 0.1, 0.4), inFull(GCO.CASINO, 0.7, 0.4), inFull(GCO.BOWL, 0.1, 0.4), ...straight(GCO.DOOR, GCO.DOOR.z - GCO.HALL.z1 + 0.1)]);
/** The Silverton: the hall round its tank, the floor under the trusses, the Shady Grove; the doors stand askew under the gable (silvertonFacts.ts). */
export const SILVERTON = row('inside-silverton', HERE, [
  inFull(SIL.HALL, 0.1, 0.4),
  inFull(SIL.CASINO, 0.7, 0.4),
  inFull(SIL.GROVE, 0.1, 0.4),
  ...askew(SIL.DOOR, -SIL.DOOR.half, SIL.DOOR.half, 0, -0.2, -0.3, SIL.PASSAGE.h + 0.1, 0.4, undefined, SIL.HALL.z1), // the passage
  ...askew(SIL.DOOR, -SIL.DOOR.half, SIL.DOOR.half, -0.25, 0.06, 0.02, SIL.DOOR.h - 0.02, 0.33), // the shut leaves
  ...askew(SIL.DOOR, -SIL.DOOR.half, SIL.DOOR.half, -4.6, 1.6, 0.02, SIL.DOOR.h - 0.02, 0.33, 'solids'), // and what is solid behind and before them
]);
/** Sam's Town: the hall with the wagon, the floor, Mystic Falls Park under the glass, the short ways between them; the doors stand askew under the roof over the drive (samsTownFacts.ts). */
export const SAMS_TOWN = row('inside-samstown', HERE, [
  inFull(STN.HALL, 0.1, 0.4),
  inFull(STN.CASINO, 0.7, 0.4),
  inFull(STN.PARK, 0.1, 8),
  [STN.HALL_TO_CASINO.x - STN.HALL_TO_CASINO.half, STN.HALL_TO_CASINO.x + STN.HALL_TO_CASINO.half, STN.CASINO.z1 - 0.1, STN.HALL.z0 + 0.1, -0.3, 4.4],
  [STN.HALL_TO_PARK.x - STN.HALL_TO_PARK.half, STN.HALL_TO_PARK.x + STN.HALL_TO_PARK.half, STN.PARK.z1 - 0.1, STN.HALL.z0 + 0.1, -0.3, 4.4],
  [STN.CASINO.x1 - 0.1, STN.PARK.x0 + 0.1, STN.CASINO_TO_PARK.z - STN.CASINO_TO_PARK.half, STN.CASINO_TO_PARK.z + STN.CASINO_TO_PARK.half, -0.3, 4.4],
  ...askewWest(STN.DOOR, -STN.DOOR.half, STN.DOOR.half, 0, -0.2, -0.3, STN.PASSAGE.h + 0.1, 0.5, undefined, STN.PASSAGE.x1), // the passage
  ...askewWest(STN.DOOR, -STN.DOOR.half, STN.DOOR.half, -0.25, 0.2, 0.02, STN.DOOR.h - 0.02, 0.5), // the shut leaves
  ...askewWest(STN.DOOR, -STN.DOOR.half, STN.DOOR.half, -4.6, 1.6, 0.02, STN.DOOR.h - 0.02, 0.5, 'solids'), // and what is solid behind and before them
]);
/** Durango, eight miles southwest of the Strip: the hall behind the east door, the floor, the food hall north of it. */
export const DURANGO = row('inside-durango', HERE, [
  inFull(DUR.HALL, 0.1, 0.4),
  inFull(DUR.CASINO, 0.7, 0.4),
  inFull(DUR.FOOD, 0.1, 0.4),
  [DUR.CASINO.x1 - 0.1, DUR.HALL.x0 + 0.1, DUR.TO_CASINO.z - DUR.TO_CASINO.half, DUR.TO_CASINO.z + DUR.TO_CASINO.half, -0.3, 4.4],
  [DUR.TO_FOOD.x - DUR.TO_FOOD.half, DUR.TO_FOOD.x + DUR.TO_FOOD.half, DUR.FOOD.z1 - 0.1, DUR.CASINO.z0 + 0.1, -0.3, 4.4],
  ...straight(DUR.DOOR, DUR.DOOR.x - DUR.HALL.x1 + 0.1),
]);
/** M Resort, where Las Vegas Boulevard meets St. Rose Parkway: the lobby behind the south door, the floor east of it, the tavern north of the floor. */
export const M_RESORT = row('inside-m-resort', HERE, [
  inFull(MRE.LOBBY, 0.1, 0.4),
  inFull(MRE.CASINO, 0.7, 0.4),
  inFull(MRE.TAVERN, 0.1, 0.4),
  [MRE.LOBBY.x1 - 0.1, MRE.CASINO.x0 + 0.1, MRE.TO_CASINO.z - MRE.TO_CASINO.half, MRE.TO_CASINO.z + MRE.TO_CASINO.half, -0.3, 4.4],
  [MRE.TO_TAVERN.x - MRE.TO_TAVERN.half, MRE.TO_TAVERN.x + MRE.TO_TAVERN.half, MRE.TAVERN.z1 - 0.1, MRE.CASINO.z0 + 0.1, -0.3, 4.4],
  ...straight(MRE.DOOR, MRE.DOOR.z - MRE.LOBBY.z1 + 0.1),
]);
/** Sunset Station in Henderson: the street of the small town behind the north doors, the floor with the Gaudi Bar south of it, the food hall on the floor's north side. */
export const SUNSET_STATION = row('inside-sunset-station', HERE, [
  inFull(SUN.PLAZA, 0.1, 0.4),
  inFull(SUN.CASINO, 0.7, 0.4),
  inFull(SUN.FOOD, 0.1, 0.4),
  [SUN.TO_CASINO.x - SUN.TO_CASINO.half, SUN.TO_CASINO.x + SUN.TO_CASINO.half, SUN.PLAZA.z1 - 0.1, SUN.CASINO.z0 + 0.1, -0.3, 4.4],
  [SUN.TO_FOOD.x - SUN.TO_FOOD.half, SUN.TO_FOOD.x + SUN.TO_FOOD.half, SUN.FOOD.z1 - 0.1, SUN.CASINO.z0 + 0.1, -0.3, 4.4],
  ...straight(SUN.DOOR, SUN.PLAZA.z0 - SUN.DOOR.z + 0.1),
]);
/** The Suncoast in Summerlin: the hall with the front desk behind the doors under the tiled roof, the floor north of it, the food hall in the southeast corner. */
export const SUNCOAST = row('inside-suncoast', HERE, [
  inFull(CST.LOBBY, 0.1, 0.4),
  inFull(CST.CASINO, 0.7, 0.4),
  inFull(CST.FOOD, 0.1, 0.4),
  [CST.TO_CASINO.x - CST.TO_CASINO.half, CST.TO_CASINO.x + CST.TO_CASINO.half, CST.CASINO.z1 - 0.1, CST.LOBBY.z0 + 0.1, -0.3, 4.4],
  [CST.TO_FOOD.x - CST.TO_FOOD.half, CST.TO_FOOD.x + CST.TO_FOOD.half, CST.CASINO.z1 - 0.1, CST.FOOD.z0 + 0.1, -0.3, 4.4],
  ...straight(CST.DOOR, CST.DOOR.z - CST.LOBBY.z1 + 0.1),
]);
/** Santa Fe Station in the northwest: the hall with the front desk behind the north doors, the floor south of it, the food hall beside the hall, the lanes at the floor's west end. */
export const SANTA_FE_STATION = row('inside-santa-fe-station', HERE, [
  inFull(SFE.LOBBY, 0.1, 0.4),
  inFull(SFE.CASINO, 0.7, 0.4),
  inFull(SFE.FOOD, 0.1, 0.4),
  inFull(SFE.LANES, 0.1, 0.4),
  [SFE.TO_CASINO.x - SFE.TO_CASINO.half, SFE.TO_CASINO.x + SFE.TO_CASINO.half, SFE.LOBBY.z1 - 0.1, SFE.CASINO.z0 + 0.1, -0.3, 4.4],
  [SFE.TO_FOOD.x - SFE.TO_FOOD.half, SFE.TO_FOOD.x + SFE.TO_FOOD.half, SFE.FOOD.z1 - 0.1, SFE.CASINO.z0 + 0.1, -0.3, 4.4],
  [SFE.LANES.x1 - 0.1, SFE.CASINO.x0 + 0.1, SFE.TO_LANES.z - SFE.TO_LANES.half, SFE.TO_LANES.z + SFE.TO_LANES.half, -0.3, 4.4],
  ...straight(SFE.DOOR, SFE.LOBBY.z0 - SFE.DOOR.z + 0.1),
]);
/** Aliante by the 215: the hall with the front desk behind the west doors, which stand askew at the end of their passage; the casino east of it, the food court north of the floor, MRKT south of it. */
export const ALIANTE_CASINO = row('inside-aliante', HERE, [
  inFull(ALI.HALL, 0.1, 0.4),
  inFull(ALI.CASINO, 0.7, 0.4),
  inFull(ALI.FOOD, 0.1, 0.4),
  inFull(ALI.MRKT, 0.1, 0.4),
  [ALI.HALL.x1 - 0.1, ALI.CASINO.x0 + 0.1, ALI.TO_CASINO.z - ALI.TO_CASINO.half, ALI.TO_CASINO.z + ALI.TO_CASINO.half, -0.3, 4.4],
  [ALI.TO_FOOD.x - ALI.TO_FOOD.half, ALI.TO_FOOD.x + ALI.TO_FOOD.half, ALI.FOOD.z1 - 0.1, ALI.CASINO.z0 + 0.1, -0.3, 4.4],
  [ALI.TO_MRKT.x - ALI.TO_MRKT.half, ALI.TO_MRKT.x + ALI.TO_MRKT.half, ALI.CASINO.z1 - 0.1, ALI.MRKT.z0 + 0.1, -0.3, 4.4],
  ...askewWest(ALI.DOOR, -ALI.DOOR.half, ALI.DOOR.half, 0, -0.2, -0.3, ALI.PASSAGE.h + 0.1, 0.5, undefined, ALI.PASSAGE.x1), // the passage
  ...askewWest(ALI.DOOR, -ALI.DOOR.half, ALI.DOOR.half, -0.25, 0.2, 0.02, ALI.DOOR.h - 0.02, 0.5), // the shut leaves
  ...askewWest(ALI.DOOR, -ALI.DOOR.half, ALI.DOOR.half, -4.6, 1.6, 0.02, ALI.DOOR.h - 0.02, 0.5, 'solids'), // and what is solid behind and before them
]);
/** Boulder Station: the waiting room, the floor under its vault, the Railhead, the short ways between them; the south doors stand square to the waiting room, the west ones askew at the end of their passage (boulderStationFacts.ts). */
export const BOULDER_STATION = row('inside-boulderstation', HERE, [
  inFull(BOU.HALL, 0.1, 0.4),
  inFull(BOU.CASINO, 0.7, 0.4),
  inFull(BOU.RAILHEAD, 0.1, 0.4),
  [BOU.HALL_TO_CASINO.x - BOU.HALL_TO_CASINO.half, BOU.HALL_TO_CASINO.x + BOU.HALL_TO_CASINO.half, BOU.CASINO.z1 - 0.1, BOU.HALL.z0 + 0.1, -0.3, 4.4],
  [BOU.CASINO.x1 - 0.1, BOU.RAILHEAD.x0 + 0.1, BOU.CASINO_TO_RAILHEAD.z - BOU.CASINO_TO_RAILHEAD.half, BOU.CASINO_TO_RAILHEAD.z + BOU.CASINO_TO_RAILHEAD.half, -0.3, 4.4],
  ...straight(BOU.DOOR, BOU.DOOR.z - BOU.HALL.z1 + 0.1),
  ...askewWest(BOU.DOOR2, -BOU.DOOR2.half, BOU.DOOR2.half, 0, -0.2, -0.3, BOU.PASSAGE2.h + 0.1, 0.5, undefined, BOU.PASSAGE2.x1), // the passage
  ...askewWest(BOU.DOOR2, -BOU.DOOR2.half, BOU.DOOR2.half, -0.25, 0.2, 0.02, BOU.DOOR2.h - 0.02, 0.5), // the shut leaves
  ...askewWest(BOU.DOOR2, -BOU.DOOR2.half, BOU.DOOR2.half, -4.6, 1.6, 0.02, BOU.DOOR2.h - 0.02, 0.5, 'solids'), // and what is solid behind and before them
]);
/** The Orleans: the hall behind the portico, the floor with its street of houses, Big Al's oysters (orleansFacts.ts). */
export const ORLEANS = row('inside-orleans', HERE, [inFull(ORL.HALL, 0.1, 0.4), inFull(ORL.CASINO, 0.7, 0.4), inFull(ORL.TABLE, 0.1, 0.4), ...straight(ORL.DOOR, ORL.DOOR.z - ORL.HALL.z1 + 0.1)]);

export const INSIDES: readonly InsideRow[] = [
  MAIN_STREET,
  CALIFORNIA,
  DOWNTOWN_GRAND,
  EL_CORTEZ,
  PLAZA,
  GOLDEN_GATE,
  FREMONT_CASINO,
  THE_D,
  FOUR_QUEENS,
  CIRCA,
  TERMINAL_ONE,
  TERMINAL_THREE,
  CRYSTALS,
  ABC_FREMONT,
  GOLDEN_NUGGET,
  BINIONS,
  CATEGORY_TEN,
  BELLAGIO,
  ABC_MIRACLE_MILE,
  INNOUT_LINQ,
  INNOUT_DEAN_MARTIN,
  INNOUT_UNLV,
  INNOUT_BLVD,
  LUXOR,
  NYNY,
  MGM_GRAND,
  LINQ_CASINO,
  BROOKLYN_BOWL,
  ABC_BLVD,
  JD_BLVD,
  HM_BLVD,
  ADIDAS_BLVD,
  LULULEMON_BLVD,
  ABERCROMBIE_BLVD,
  PANDORA_BLVD,
  PUMA_BLVD,
  HOWYA_BLVD,
  CAESARS,
  FORUM_SHOPS,
  VENETIAN,
  WYNN,
  WYNN_LAKE,
  PALAZZO,
  ENCORE,
  HARRAHS,
  FLAMINGO,
  FLAMINGO_GARDEN,
  FONTAINEBLEAU,
  RESORTS_WORLD,
  SLOTS_A_FUN,
  FASHION_SHOW,
  TREASURE_ISLAND,
  VANDERPUMP,
  CASINO_ROYALE,
  STRAT,
  CIRCUS,
  ADVENTUREDOME,
  SAHARA,
  MMS_WORLD,
  ABC_SHOWCASE,
  PEPPERMILL,
  WHATABURGER_WALDORF,
  EXCALIBUR,
  MANDALAY,
  SHARK_REEF,
  PARK_MGM,
  ARIA_CASINO,
  COSMO,
  PLANET,
  MIRACLE_SHOPS,
  PARIS,
  HORSESHOE,
  GRAND_BAZAAR,
  VIA_BELLAGIO,
  METRO_STATION,
  VIRGIN,
  AREA_FIFTEEN,
  STADIUM,
  RIO,
  WESTGATE,
  ELLIS_ISLAND,
  TUSCANY,
  SILVER_SEVENS,
  PALACE_STATION,
  OYO,
  MARDI_GRAS,
  STAGE_DOOR,
  HOFBRAU,
  AZTEC_INN,
  DOUBLE_DOWN,
  GOLD_SPIKE,
  DOTTYS_WEST,
  DOTTYS_EAST,
  WYNN_POOLS,
  CABANA,
  SOUTH_POINT,
  PET_HOSPITAL,
  LOU_HOUSE,
  RED_ROCK,
  GREEN_VALLEY,
  ORLEANS,
  GOLD_COAST,
  SILVERTON,
  SAMS_TOWN,
  BOULDER_STATION,
  DURANGO,
  M_RESORT,
  SUNSET_STATION,
  SUNCOAST,
  SANTA_FE_STATION,
  ALIANTE_CASINO,
];
