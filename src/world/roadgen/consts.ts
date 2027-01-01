// Named numbers of the road generator. Metres everywhere. Where a value is a US standard rather than something read from OSM it is
// marked "estimate" and says where it comes from (roads-study.md section 3: NDOT's manual was not available, so these are the usual
// US freeway and arterial values). No number here is the world frame: that lives once, in realScale, and reaches the generator
// only as the ground function and the coordinates the OSM tool already wrote.

export const LANE_M = 3.66; // 12 ft lane (estimate)
/** One dash cycle along the road: 10 ft of paint, 30 ft of gap (MUTCD). */
export const CYCLE_M = 12.192;
export const DASH_M = 3.048;
export const LOCAL_LANE_M = 3.35; // 11 ft lane on local streets (estimate)
export const SHOULDER_OUT_M = 3.05; // 10 ft right shoulder on freeways (estimate)
export const SHOULDER_IN_M = 1.22; // 4 ft left shoulder, narrow (estimate)
export const SIDEWALK_M = 1.52; // 5 ft sidewalk (estimate)
export const CURB_H = 0.15; // curb face height (6 in)
export const CURB_TOP_M = 0.3; // the width of a median curb's top (1 ft)
export const MEDIAN_MIN_M = 1.2;
export const MEDIAN_LAP_M = 0.3; // each carriageway's half of a median reaches this far past the middle of the gap, so the wedge that opens where the two carriageways drift apart (a median crack, 5 to 20 cm, light as a line down the planted median) is covered by the other half
export const MEDIAN_DEFAULT_M = 4.6; // 15 ft raised median when no partner way gives a width (estimate, low end of 15 to 50 ft)
/**
 * Halves of a street further apart than this have a block, a park or open land between them, not a median: each is a street of its own there, with a curb and a
 * walk on both sides. Paved from one to the other, whole blocks were brick (Main Street and its northbound half, Bonneville, Symphony Park; 12-28).
 */
export const MEDIAN_MAX_M = 16;
export const PARKING_M = 2.44; // 8 ft parking lane on local streets (estimate)
export const RESIDENTIAL_W = 10.0; // 33 ft curb to curb, no width tag (estimate)
export const SERVICE_W = 6.1; // 20 ft service road / driveway (estimate)
export const CENTRE_TURN_M = 3.66; // centre two-way left-turn lane (estimate)

export const BARRIER_H = 0.81; // concrete median barrier, 32 in (estimate)
export const BARRIER_W = 0.6; // base width
export const PARAPET_H = 1.07; // bridge parapet, 42 in (estimate)
export const PARAPET_W = 0.35;

// Vertical clearances and grades (the test list C4).
export const CLEARANCE_M = 5.03; // 16.5 ft over the road beneath (freeway minimum)
export const DECK_THICK_M = 1.4; // girder and slab
export const DECK_PER_LAYER_M = CLEARANCE_M + DECK_THICK_M + 0.1; // deck surface height per OSM layer step: 6.53 m
export const MAX_APPROACH_GRADE = 0.05; // road approach to a deck (estimate; arterial 5 percent)
export const MAX_RAMP_GRADE = 0.06; // ramps (6 percent)
export const LOW_BRIDGE_MAX_M = 60; // a bridge structure up to this long with nothing beneath it is a channel crossing at grade, not a deck (network.ts: bridgesOverNothing); 61 of the 62 such structures in the south data fit
/** Longer ones that are channel crossings all the same, by way: on the whole map no road and no rail passes under any of them (a divided road and its cross street over one wash add up
 *  to more than LOW_BRIDGE_MAX_M). Asked of all the map's ways in checks/unit/washbridges.test.mjs. */
export const WASH_BRIDGES: ReadonlySet<number> = new Set([
  637369690, 637369693, 682597231, 1394013136, // Pebble Road and Topaz Street
  146181022, 367575994, // Galleria Drive
  429280172, 429280168, // East Sahara Avenue
  1044352828, 1096862711, // East Desert Inn Road
  460487658, // Red Rock Canyon Road
  1089975812, 1191705620, // Via Nobila
  1443604001, 1443604002, // Sloan Lane
  364766287, 488397613, 488397614, // Lamb Boulevard
  563516339, // East Washington Avenue
  319208773, 643624870, 1419736166, 1419736167, // Nellis Boulevard
  619163411, // Broadbent Boulevard
]);
export const RAIL_APPROACH_GRADE = 0.012; // railroad approach (estimate: mainline rail rarely exceeds 1 to 2 percent)
export const TRENCH_DEPTH_M = 7.0; // road surface below ground in a trench or cut-and-cover tunnel (estimate: 16.5 ft clear plus roof slab)
export const TUBE_CLEAR_M = 5.2; // clear height inside a tunnel tube (estimate)
export const WALL_T = 0.6; // retaining wall and tunnel wall thickness
export const PIER_SPACING_M = 35; // maximum distance of any deck point from a pier or abutment along the deck
export const PIER_W = 1.4;

// Polyline handling.
export const MITER_CAP_DEG = 30; // bends up to this keep full width at the join; sharper joins are capped at this miter length
export const MITER_LIMIT = 1 / Math.cos((MITER_CAP_DEG / 2) * (Math.PI / 180));
/** With room on both sides a bend keeps its full width up to this sharp (100 degrees), for a road as wide as this from its middle to the back of its walk. */
export const MITER_SHARPEST = Math.cos((100 / 2) * (Math.PI / 180));
export const WIDEST_HALF_M = 14;
export const RIBBON_STEP_M = 30; // long segments are split so a ribbon follows the ground
export const CLIP_EPS = 1e-9;

// Rail (P20). Gauge is 4 ft 8.5 in.
export const GAUGE_M = 1.435;
export const RAIL_HEAD_W = 0.07;
export const RAIL_H = 0.18;
export const TIE_L = 2.59; // 8 ft 6 in tie
export const TIE_W = 0.25;
export const TIE_SPACING_M = 0.6;
export const BALLAST_TOP_W = 3.4; // wider than the ties
export const BALLAST_BASE_W = 4.6;
export const BALLAST_H = 0.3;
export const CROSSING_GATE_OFFSET_M = 4.5; // gate mast distance from the track centre line (the US manual asks for at least 12 ft)
/** Where a road crosses it on one level the track lies this much lower, so that its rail heads are a hair proud of the asphalt and not a foot over it. */
export const CROSSING_SINK_M = BALLAST_H + RAIL_H - 0.07;
export const CROSSING_RUN_M = 36; // and over this length it comes back up on its ballast (the 1.2 percent a railroad climbs)
export const CROSSING_MAX_GRADE = 0.04; // a bridge nearer than this lets it down to: the track stays up and the road goes under it
export const CROSSING_REACH_M = 700; // as far as the lift of a rail bridge goes, down at its own grade

// Poles (P16) and sign gantries (P15).
export const POLE_SPACING_M: Record<string, number> = { motorway: 45, motorway_link: 45, trunk: 45, trunk_link: 40, primary: 35, secondary: 35, tertiary: 35, default: 40 };
export const POLE_H_M: Record<string, number> = { motorway: 13.5, motorway_link: 12, trunk: 13.5, trunk_link: 12, primary: 10.5, secondary: 10.5, tertiary: 9, default: 8 };
export const GANTRY_H_M = 7.0; // clear height under the beam (23 ft)
export const SIGN_PANEL_H_M = 2.4;

// Defaults by OSM class when a way carries no lanes tag (estimate).
export const DEFAULT_LANES: Record<string, number> = { motorway: 3, trunk: 3, primary: 3, secondary: 2, tertiary: 2, unclassified: 2, residential: 2, service: 1, living_street: 1, road: 2 };

export const ATLAS_SIZE = 2048;
export const ATLAS_CELL = 256;

// Advance exit signs stand about one mile and half a mile ahead of the exit (US practice; a round distance, not a frame number).
export const ADV_SIGN_1_M = 1600;
export const ADV_SIGN_HALF_M = 800;
