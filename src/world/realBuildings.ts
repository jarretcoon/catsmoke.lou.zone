// The real Strip's buildings from their OpenStreetMap outlines, at true position and height (map-first pass 1). Pure: no DOM, no clock, no Math.random;
// three.js only for earcut (through buildingGen.ts). The paint, materials and meshes are realBuildingsPaint.ts.
//
// Heights: the `height` tag ("122", "110 m", "360 ft"), else `building:levels` at 3.3 m a floor; `min_height` / `building:min_level` for parts. A named
// resort with neither takes a height from the table below. Everything else is left to buildingGen's archetype (generic buildings, `plan().generic`).
import { inset } from './buildingTrim.ts';
import { addFlat, centroid, hash32, inRing, lin, part, polyArea, ringArea } from './buildingGen.ts';
import type { Area, AreaPoly, Parts, Ring } from './buildingGen.ts';
import { deckColor, layDeck, rooftopPlant } from './stripGround.ts';
import { addPlant } from './roofPlant.ts';

export const FLOOR_M = 3.3;
/** A group at least this tall is drawn by the skyline district (seen from miles away), not by its half-mile tile. */
export const TALL_M = 30;

/** "122", "110 m", "360 ft" or "360'" to metres; null when the tag holds no number. */
export function metres(s: string | undefined): number | null {
  if (s === undefined) return null;
  const m = /^\s*(\d+(?:\.\d+)?)\s*(m|ft|')?/.exec(s);
  if (!m) return null;
  return m[2] === 'ft' || m[2] === "'" ? Number(m[1]) * 0.3048 : Number(m[1]);
}

export function heightOf(tags: Record<string, string>): number | null {
  const h = metres(tags.height);
  if (h !== null) return h;
  const l = metres(tags['building:levels']);
  return l !== null ? l * FLOOR_M : null;
}

/** Heights measured from photographs where the map's tag is wrong. */
const SURVEYED: Record<string, number> = {
  'way/111339081': 17, // the staff garage on Koval Lane beside the Sphere: five decks and an open roof, not the tag's 25 m
};

export function minHeightOf(tags: Record<string, string>): number {
  const h = metres(tags.min_height);
  if (h !== null) return h;
  const l = metres(tags['building:min_level'] ?? tags.min_level);
  return l !== null ? l * FLOOR_M : 0;
}

// ---------------------------------------------------------------- the facade atlas's strips (painted in realBuildingsPaint.ts)

export type Strip = 'gold' | 'black' | 'bronze' | 'castle' | 'stone' | 'resort' | 'hotel' | 'garage' | 'arena' | 'panel' | 'tint' | 'checker' | 'ribbon' | 'piers' | 'pairs';
/** Row in the atlas, metres of wall one texture width covers, metres of height one strip covers. */
export const STRIPS: Record<Strip, { row: number; uM: number; hM: number }> = {
  gold: { row: 0, uM: 32, hM: 6.6 },
  black: { row: 1, uM: 32, hM: 6.6 },
  bronze: { row: 2, uM: 32, hM: 6.6 },
  castle: { row: 3, uM: 32, hM: 6.6 },
  stone: { row: 4, uM: 24, hM: 6.6 },
  resort: { row: 5, uM: 32, hM: 8 },
  hotel: { row: 6, uM: 32, hM: 6.6 },
  garage: { row: 7, uM: 16, hM: 3.2 },
  arena: { row: 8, uM: 48, hM: 8 },
  panel: { row: 9, uM: 32, hM: 10 },
  tint: { row: 10, uM: 32, hM: 6.6 },
  checker: { row: 11, uM: 24, hM: 6.6 },
  ribbon: { row: 12, uM: 32, hM: 6.6 },
  piers: { row: 13, uM: 24, hM: 6.6 },
  pairs: { row: 14, uM: 24, hM: 6.6 },
};
export const ATLAS_W = 1024;
export const ATLAS_H = 2048;
export const ROW_PX = 128;
export const GUTTER_PX = 4;
/** The reflective strips: they go in their own part ('glass'), with a shinier material. */
export const GLASS: ReadonlySet<Strip> = new Set<Strip>(['gold', 'bronze', 'arena', 'tint']);
const facadeKey = (s: Strip): string => (GLASS.has(s) ? 'glass' : 'facade');
/** Texture v (bottom-up, as three.js samples a canvas) of the bottom and the top of a strip's picture. */
export function stripV(s: Strip): [number, number] {
  const top = STRIPS[s].row * ROW_PX;
  return [1 - (top + ROW_PX - GUTTER_PX) / ATLAS_H, 1 - (top + GUTTER_PX) / ATLAS_H];
}

// ---------------------------------------------------------------- the named resorts

export interface SignSpec {
  text: string;
  /** Letter height, m. */
  h: number;
  /** Which way the signed walls face (unit x, z): the longest walls facing it get the name. */
  face: [number, number];
  count: number;
  serif: boolean;
  day: string;
  night: string;
  /** Bottom of the letters, m above ground; default: centred on the crown band. */
  y?: number;
}

export interface Resort {
  name: string;
  style: Strip;
  wall: number;
  /** Used only when the map has no height for it. */
  height?: number;
  roof?: number;
  /** The parapet's colour (default: pale stucco). */
  trim?: number;
  /** A band of another colour at the top, inside the height. */
  crown?: { h: number; color: number };
  sign?: SignSpec;
  shape?: 'pyramid' | 'arena' | 'castle' | 'site' | 'obelisk' | 'turret' | 'bowl' | 'shards' | 'eiffel' | 'balloon' | 'sphere' | 'campanile';
  /** A dark floor band part way up. */
  band?: { y: number; h: number; color: number };
  /** The crown band is lit white at night. */
  litCrown?: boolean;
  /** Metres a floor for this resort's parts that give floors only (so they meet its published height). */
  floorM?: number;
  /** The colour of one part (the map ids); a `glass` one is painted as tinted glass instead of `style`. */
  tones?: Record<string, { wall: number; glass?: boolean }>;
  /** World metres: a garden or a pool deck lies here on the roof (a district of its own), so none of the roof's machinery does. */
  clear?: Ring;
  /** What everything under 30 m is painted as, where the podium differs from the towers. */
  base?: { style: Strip; wall: number };
  /** Parts that end in a point (the map ids): a silver or stone spire on top. */
  spires?: Record<string, number>;
}

const GOLD_NAME = { serif: true, day: '#15120c', night: '#ffd36a' };

export const RESORTS: Record<string, Resort> = {
  'way/27858550': { name: 'Mandalay Bay', style: 'gold', wall: 0xffffff, crown: { h: 8, color: 0xe6e0d0 }, sign: { text: 'MANDALAY BAY', h: 5.5, face: [0.8, -0.6], count: 2, ...GOLD_NAME } },
  'way/118347176': { name: 'W Las Vegas', style: 'gold', wall: 0xffffff, crown: { h: 8, color: 0xe6e0d0 }, sign: { text: 'W LAS VEGAS', h: 5, face: [0.8, -0.6], count: 2, ...GOLD_NAME } },
  'way/116660358': { name: 'Mandalay Bay casino', style: 'resort', wall: 0xc9ae82, height: 18, roof: 0xa9987c, trim: 0xb59f78 },
  'way/502624676': { name: 'Four Seasons', style: 'resort', wall: 0xc4a77c, height: 17, roof: 0xa9987c, trim: 0xb59f78 },
  'way/128025409': { name: 'Mandalay Beach Club', style: 'resort', wall: 0xd9c6a0, height: 6 },
  'way/116660354': { name: 'Mandalay Bay Convention Center', style: 'panel', wall: 0xd8cdb6, roof: 0xc4bfb2 },
  'way/27858551': { name: 'Michelob Ultra Arena', style: 'panel', wall: 0x5b5a60, roof: 0x6b6a6e, sign: { text: 'MICHELOB ULTRA ARENA', h: 2.6, face: [1, 0], count: 1, serif: false, day: '#f2f2f2', night: '#ffffff', y: 11 } },
  'way/27858544': { name: 'Luxor', style: 'black', wall: 0xffffff, shape: 'pyramid' },
  'way/136520122': { name: 'Luxor towers', style: 'bronze', wall: 0xffffff, height: 20, roof: 0x3d342b, trim: 0x4c3d2c },
  'way/399368723': { name: 'Luxor obelisk', style: 'stone', wall: 0xc2a97a, shape: 'obelisk', sign: { text: 'LUXOR', h: 34, face: [1, 0], count: 2, serif: true, day: '#4a2f0e', night: '#ffcf63' } },
  'way/114866100': { name: 'Excalibur spire', style: 'stone', wall: 0xf1eee6, shape: 'turret' },
  'relation/8086330': { name: 'Excalibur', style: 'stone', wall: 0xe6dcc4, height: 12, roof: 0xc9bfa8, shape: 'castle', sign: { text: 'EXCALIBUR', h: 4.2, face: [1, 0], count: 1, serif: true, day: '#8c1f1f', night: '#ff5340', y: 6.5 } },
  // north of Tropicana. New York-New York and MGM Grand are stand-ins until the people lane's own are ready (heroIds.ts)
  'way/115661793': {
    name: 'New York-New York', style: 'hotel', wall: 0xd9cdb0, height: 7, roof: 0x8a8478,
    // by where each stands in the photo: blue glass at the south end, the Empire State, purple glass, pink stone, green glass, then on to the Chrysler
    tones: {
      'way/115661802': { wall: 0x3f86ad, glass: true },
      'way/115661796': { wall: 0xe2d6b8 }, 'way/115661806': { wall: 0xe2d6b8 },
      'way/115661805': { wall: 0x9a3d66, glass: true },
      'way/115661798': { wall: 0xc98a68 },
      'way/115661799': { wall: 0xd2ad77 },
      'way/115661801': { wall: 0x2f9a5c, glass: true },
      'way/115661795': { wall: 0x4f8fc4, glass: true },
      'way/115661797': { wall: 0xb8b0a0 },
      'way/115661792': { wall: 0x6d5142 },
      'way/115661791': { wall: 0xcbb58c },
      'way/115661807': { wall: 0xe9e4d8 },
      'way/115661800': { wall: 0xd2ad77 },
    },
    spires: { 'way/115661796': 0xd9cfae, 'way/115661807': 0xd8dde4 },
    sign: { text: 'NEW YORK NEW YORK', h: 6, face: [1, 0], count: 1, serif: true, day: '#b4861a', night: '#ffd76a', y: 8 },
  },
  'way/116770006': { name: 'MGM Grand', style: 'tint', wall: 0x3cc7b2, base: { style: 'stone', wall: 0xe6ddc6 }, height: 7, roof: 0x5d6b68, trim: 0x1d6f66, floorM: 2.97, sign: { text: 'MGM GRAND', h: 11, face: [-1, 0], count: 2, serif: false, day: '#e8d089', night: '#ffd45a' } },
  'way/27831695': { name: 'Park MGM', style: 'hotel', wall: 0xf4f1e8, roof: 0x8f8c85, crown: { h: 9, color: 0x8b9a5e }, sign: { text: 'PARK MGM', h: 5.5, face: [1, 0], count: 2, serif: false, day: '#ffffff', night: '#ffffff' } },
  'way/364489406': { name: 'T-Mobile Arena', style: 'arena', wall: 0xffffff, height: 44, shape: 'bowl', sign: { text: 'T-Mobile ARENA', h: 6, face: [1, 0], count: 1, serif: true, day: '#e20074', night: '#ff2b93', y: 34 } },
  // on to Harmon: CityCenter and what stands round it (only with ?map=real: the old map sits there)
  'way/52194829': { name: 'Waldorf Astoria', style: 'hotel', wall: 0xc6d6e6, roof: 0x8b96a2, trim: 0xa9bccf, band: { y: 74, h: 7, color: 0x2c4866 } },
  'way/52134834': { name: 'Veer East', style: 'checker', wall: 0xffffff, roof: 0x6b6a62, trim: 0x9a9a90 },
  'way/52134835': { name: 'Veer West', style: 'checker', wall: 0xffffff, roof: 0x6b6a62, trim: 0x9a9a90 },
  'way/52134608': { name: 'Crystals', style: 'tint', wall: 0xaab4bf, roof: 0xc3cad2, height: 30, shape: 'shards', sign: { text: 'CRYSTALS', h: 5, face: [1, 0], count: 1, serif: false, day: '#2b3037', night: '#ffffff', y: 17 } },
  'way/95223224': { name: 'The Signature I', style: 'ribbon', wall: 0xf1ebda, roof: 0xb9b2a2 },
  'way/95223231': { name: 'The Signature III', style: 'ribbon', wall: 0xf1ebda, roof: 0xb9b2a2 },
  'way/95223232': { name: 'The Signature II', style: 'ribbon', wall: 0xf1ebda, roof: 0xb9b2a2 },
  'relation/5342155': { name: 'Elara', style: 'tint', wall: 0x54718f, roof: 0x4a5058 },
  'way/276427203': { name: "Marriott's Grand Chateau", style: 'pairs', wall: 0xdcbd90, roof: 0x9a7a58 },
  'way/27897911': { name: 'Polo Towers', style: 'ribbon', wall: 0xc9a783, roof: 0x8a6d55 },
  // Harmon north to Wynn and Encore (only with ?map=real). The west side's signs face east, the east side's face west
  'way/134921373': { name: 'Planet Hollywood', style: 'tint', wall: 0x565a78, roof: 0x3a3c46, sign: { text: 'planet hollywood', h: 5.5, face: [-1, 0], count: 1, serif: true, day: '#e8e4f4', night: '#ff5fd0' } },
  'way/134921371': { name: 'Planet Hollywood towers', style: 'tint', wall: 0x7a8296 },
  'way/134921379': { name: 'Planet Hollywood towers', style: 'tint', wall: 0x7a8296 },
  'way/25723909': { name: 'Bellagio', style: 'hotel', wall: 0xf0dcb0, roof: 0xb5663f, trim: 0xd9b98a, crown: { h: 6, color: 0xc9764a }, sign: { text: 'BELLAGIO', h: 6, face: [1, 0], count: 1, serif: true, day: '#7a5a28', night: '#ffe6a8' } },
  'way/25723910': { name: 'Bellagio', style: 'hotel', wall: 0xf0dcb0, roof: 0xb5663f, trim: 0xd9b98a, crown: { h: 6, color: 0xc9764a } },
  'way/27831697': { name: 'Paris Las Vegas', style: 'piers', wall: 0xece0c4, roof: 0x66778a, crown: { h: 9, color: 0x66778a } },
  'way/27831699': { name: 'Eiffel Tower', style: 'stone', wall: 0x9a7650, height: 165, shape: 'eiffel' },
  'way/364846544': { name: 'Paris balloon', style: 'stone', wall: 0x2f62ad, height: 46, shape: 'balloon' },
  'way/116867081': { name: 'Horseshoe', style: 'pairs', wall: 0xe6d4b4, roof: 0x9a8a72, crown: { h: 6, color: 0x8a2d2d }, sign: { text: 'HORSESHOE', h: 5, face: [-1, 0], count: 1, serif: true, day: '#f4e2b0', night: '#ffcf4a' } },
  'way/115769438': { name: 'Flamingo', style: 'tint', wall: 0xffbcd8, roof: 0x7a5a66, trim: 0xe8a0ba },
  'way/115768620': { name: 'Flamingo', style: 'tint', wall: 0xffbcd8, roof: 0x7a5a66, trim: 0xe8a0ba },
  'way/134944648': { name: 'Palace Tower', style: 'piers', wall: 0xf2ecdc, roof: 0xc4bba4, trim: 0xe2d8c0, crown: { h: 5, color: 0xded3b8 } },
  'way/1176928048': { name: 'Augustus Tower', style: 'piers', wall: 0xf2ecdc, roof: 0xc4bba4, trim: 0xe2d8c0, crown: { h: 5, color: 0xded3b8 }, sign: { text: 'CAESARS PALACE', h: 6, face: [1, 0], count: 1, serif: true, day: '#6e5a2e', night: '#fff0c0' } },
  'way/126267789': { name: 'Octavius Tower', style: 'piers', wall: 0xf2ecdc, roof: 0xc4bba4, trim: 0xe2d8c0, crown: { h: 5, color: 0xded3b8 } },
  'way/134949098': { name: 'Julius Tower', style: 'piers', wall: 0xf2ecdc, roof: 0xc4bba4, trim: 0xe2d8c0, crown: { h: 5, color: 0xded3b8 } },
  'way/134949101': { name: 'Julius Tower', style: 'piers', wall: 0xf2ecdc, roof: 0xc4bba4, trim: 0xe2d8c0, crown: { h: 5, color: 0xded3b8 } },
  'way/134949102': { name: 'Forum Tower', style: 'piers', wall: 0xf2ecdc, roof: 0xc4bba4, trim: 0xe2d8c0, crown: { h: 5, color: 0xded3b8 } },
  'way/134949402': { name: 'Nobu Hotel', style: 'piers', wall: 0xf2ecdc, roof: 0xc4bba4, trim: 0xe2d8c0, crown: { h: 5, color: 0xded3b8 } },
  'way/115773426': { name: 'The LINQ', style: 'tint', wall: 0x93acc4, roof: 0x5a6068, sign: { text: 'THE LINQ', h: 5, face: [-1, 0], count: 1, serif: true, day: '#ffffff', night: '#7fe0ff' } },
  'way/111367828': { name: "Harrah's", style: 'hotel', wall: 0xefe8da, roof: 0x8f8678, sign: { text: "Harrah's", h: 6, face: [-1, 0], count: 1, serif: true, day: '#a02c6a', night: '#ff6ac0' } },
  'way/128632721': { name: "Harrah's", style: 'hotel', wall: 0xefe8da, roof: 0x8f8678 },
  'way/30618090': { name: 'The Venetian', style: 'hotel', wall: 0xecc896, roof: 0xa8744c, crown: { h: 7, color: 0xf2e6cc }, sign: { text: 'THE VENETIAN', h: 5, face: [-1, 0], count: 1, serif: true, day: '#6a4a22', night: '#ffe2a0' } },
  'way/111322067': { name: 'Venezia Tower', style: 'hotel', wall: 0xecc896, roof: 0xa8744c, crown: { h: 5, color: 0xf2e6cc } },
  'way/30424125': { name: 'The Palazzo', style: 'hotel', wall: 0xf0dab2, roof: 0xb08a62, crown: { h: 8, color: 0xf6ecd6 }, sign: { text: 'THE PALAZZO', h: 5, face: [-1, 0], count: 1, serif: true, day: '#6a4a22', night: '#ffe2a0' } },
  'way/43875964': { name: 'The Campanile', style: 'stone', wall: 0xb4603f, height: 96, shape: 'campanile' },
  'way/33957359': { name: 'Hard Rock Las Vegas', style: 'tint', wall: 0xdfe6ee, height: 17, roof: 0x9aa0a8, base: { style: 'resort', wall: 0xd8cdb4 } },
  'way/205501268': { name: 'Wynn', style: 'gold', wall: 0xc9865a, roof: 0x8a5c38, trim: 0xd8a070, sign: { text: 'Wynn', h: 11, face: [-1, 0], count: 1, serif: true, day: '#fff6e0', night: '#ffffff' } },
  'way/27910891': { name: 'Encore', style: 'gold', wall: 0xc9865a, roof: 0x8a5c38, trim: 0xd8a070, sign: { text: 'encore', h: 9, face: [-1, 0], count: 1, serif: true, day: '#fff6e0', night: '#ffffff' } },
  'way/111380666': { name: 'Trump International', style: 'gold', wall: 0xffffff, roof: 0xb89038, trim: 0xd8b050, sign: { text: 'TRUMP', h: 9, face: [1, 0], count: 1, serif: true, day: '#fff2c8', night: '#ffe08a' } },
  'way/972129019': { name: 'Resorts World', style: 'tint', wall: 0xc4524a, height: 17, roof: 0x7a3c38, base: { style: 'resort', wall: 0xc8b49c }, sign: { text: 'RESORTS WORLD', h: 6, face: [1, 0], count: 1, serif: true, day: '#ffffff', night: '#ff5a50' } },
  'way/135332959': { name: 'Circus Circus', style: 'hotel', wall: 0xf4dede, height: 14, roof: 0xc0607a, sign: { text: 'CIRCUS CIRCUS', h: 5, face: [1, 0], count: 1, serif: true, day: '#c0305a', night: '#ff5a8a' } },
  'way/134068318': { name: 'Fontainebleau', style: 'tint', wall: 0x6d98cc, roof: 0x3c5c84, trim: 0xd8e6f4, crown: { h: 9, color: 0xdfe9f4 }, sign: { text: 'FONTAINEBLEAU', h: 5, face: [-1, 0], count: 1, serif: true, day: '#2a4a72', night: '#bfe0ff' } },
  'way/27998223': { name: 'Rio', style: 'tint', wall: 0x9a3560, roof: 0x4a2234, sign: { text: 'Rio', h: 9, face: [1, 0], count: 1, serif: true, day: '#ffffff', night: '#ff5a9a' } },
  'way/134938481': { name: 'Rio', style: 'tint', wall: 0x9a3560, roof: 0x4a2234 },
  'way/134938477': { name: 'Rio', style: 'tint', wall: 0x9a3560, roof: 0x4a2234 },
  'way/134938479': { name: 'Rio', style: 'tint', wall: 0x9a3560, roof: 0x4a2234 },
  'way/27998220': { name: 'Rio', style: 'tint', wall: 0x9a3560, roof: 0x4a2234 },
  'way/976405284': { name: 'Sphere', style: 'stone', wall: 0x42464f, height: 112, shape: 'sphere' },
  'way/691478555': { name: 'Allegiant Stadium', style: 'arena', wall: 0xffffff, shape: 'arena', sign: { text: 'allegiant stadium', h: 7, face: [1, 0], count: 1, serif: false, day: '#f4f4f4', night: '#ffffff', y: 30 } },
  'way/1468590525': { name: 'ballpark construction site', style: 'panel', wall: 0xa9a69c, height: 15, shape: 'site' },
};

export const isGarage = (a: Area): boolean => a.cls === 'garage' || a.cls === 'parking' || a.tags.amenity === 'parking' || /parking|garage/i.test(a.tags.name ?? '');

// ---------------------------------------------------------------- the plan: which outline becomes what

export interface Group {
  /** The outline (a resort's, or a garage's). */
  area: Area;
  resort: Resort;
  /** The building:parts inside the outline, in id order. */
  parts: Area[];
  /** The outline's own height and the tallest thing in the group, m. */
  height: number;
  top: number;
}

/** A car park whose top deck is open to the sky: garageTops.ts lays it. */
export const isOpenDeck = (g: Group): boolean => g.resort.style === 'garage' && !g.parts.length;
/** One whose walls garageFronts.ts lays, too: nobody drew it by hand. */
export const isPlainGarage = (g: Group): boolean => isOpenDeck(g) && g.top < TALL_M;

export interface Plan {
  groups: Group[];
  /** Outlines left to buildingGen's archetypes. */
  generic: Area[];
}

const byId = (p: Area, q: Area): number => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0);

/** The outline's highest point: a resort's height, plus what stands on it (Excalibur's turret roofs, the stadium's dome). */
export const TOP_EXCALIBUR_M = 79.5;
export const TOP_ARENA_M = 69;

/** A tower the map gives a height and no look: one of five window rhythms in a wall colour of its own, the same every visit. */
const TOWER_LOOKS: readonly { style: Strip; walls: number[] }[] = [
  { style: 'hotel', walls: [0xd8cbb0, 0xc9a98c, 0xe4ddcf] },
  { style: 'ribbon', walls: [0xe4ddcf, 0xc7b9a0, 0xbfc4c8] },
  { style: 'piers', walls: [0xd9c3a0, 0xcfc9bd, 0xb99c7e] },
  { style: 'pairs', walls: [0xdccdb2, 0xc3b09c, 0xd5d2ca] },
  { style: 'tint', walls: [0x8fa6bb, 0x6f8797, 0xa89478] },
];
export function genericTower(a: Area): Resort {
  const h = hash32(`tower:${a.id}`);
  const look = TOWER_LOOKS[h % TOWER_LOOKS.length];
  return { name: a.tags.name ?? a.id, style: look.style, wall: look.walls[(h >>> 8) % look.walls.length] };
}

/**
 * Sorts the areas this builder owns (`mine`, asked with the first ring's centroid) into resort groups and generic buildings. An outline in `heroes` is
 * skipped with its parts. A part belongs to the smallest outline that holds its centroid; parts of generic outlines are dropped (the outline is drawn).
 */
/** Drawn once already: the map has these a second time under another outline. */
const TWICE = new Set(['way/180250475', 'way/1427873608', 'way/1427873609', 'way/1427873610', 'way/1427873611', 'way/1427873612', 'way/1427873613']);
/** Buildings with a wall in the same plane as a neighbour's or their podium's: this much smaller all round, metres, or the two flicker through each other. */
const TUCKED: Readonly<Record<string, number>> = {
  'way/116876230': 0.4, 'way/134938481': 0.3, 'way/27998223': 0.2, 'way/134938477': 0.1, // the Rio and the shapes its tower is made of
  'way/372750765': 0.15, 'way/502624676': 0.15, 'way/52134608': 0.15, 'way/134696134': 0.12, 'way/134696138': 0.12, 'way/1470126526': 0.12, 'way/544016659': 0.15, 'way/463856739': 0.12,
};
/** Stair towers and upper storeys the map puts at the very height of the roof they stand on: their real, higher tops. */
const HIGHER: Readonly<Record<string, string>> = { 'way/115767967': '8.4', 'way/205742409': '18.6', 'way/205742410': '18.6' };
/** An area as it is drawn, with those three put right (checks/unit/sharedwalls.test.mjs finds any other). */
function untangled(a: Area): Area {
  const [by, top] = [TUCKED[a.id], HIGHER[a.id]];
  if (!by && !top) return a;
  return { ...a, tags: top ? { ...a.tags, height: top } : a.tags, polys: by ? a.polys.map((p) => ({ ...p, o: inset(p.o, ringArea(p.o) > 0 ? by : -by) })) : a.polys };
}

/** A part's height: its own `height`, else its floors at the resort's floor height. */
function partHeight(p: Area, r: Resort): number | null {
  const lv = Number.parseFloat(p.tags['building:levels'] ?? '');
  return r.floorM && !p.tags.height && lv > 0 ? lv * r.floorM : heightOf(p.tags);
}

export function plan(areas: readonly Area[], mine: (cx: number, cz: number) => boolean, heroes: ReadonlySet<string>): Plan {
  const all = new Map<string, Area>();
  for (const a of areas) if ((a.k === 'building' || a.k === 'part') && !TWICE.has(a.id)) all.set(a.id, untangled(a));
  const sorted = [...all.values()].sort(byId);
  const outlines = sorted.filter((a) => a.k === 'building');
  const size = new Map(outlines.map((a) => [a.id, polyArea(a.polys[0])]));
  const partsOf = new Map<string, Area[]>();
  const round = outlines.map(boxOf);
  for (const p of sorted) {
    if (p.k !== 'part') continue;
    const c = centroid(p.polys[0].o);
    let owner: Area | null = null;
    for (const [i, o] of outlines.entries()) {
      const b = round[i];
      if (c[0] < b[0] || c[0] > b[1] || c[1] < b[2] || c[1] > b[3]) continue;
      if (o.polys.some((q) => inRing(c, q.o)) && (!owner || size.get(o.id)! < size.get(owner.id)!)) owner = o;
    }
    if (!owner) continue;
    const list = partsOf.get(owner.id);
    if (list) list.push(p);
    else partsOf.set(owner.id, [p]);
  }
  const groups: Group[] = [];
  const generic: Area[] = [];
  for (const a of outlines) {
    const [cx, cz] = centroid(a.polys[0].o);
    if (heroes.has(a.id) || !mine(cx, cz)) continue;
    const named = RESORTS[a.id];
    const tagged = SURVEYED[a.id] ?? heightOf(a.tags);
    let resort = named;
    // an outline that is only a podium in the map, with its towers drawn as parts
    if (!resort && (partsOf.get(a.id) ?? []).some((p) => (heightOf(p.tags) ?? 0) >= TALL_M)) resort = genericTower(a);
    if (!resort && isGarage(a)) resort = { name: a.tags.name ?? 'garage', style: 'garage', wall: 0xc9c4b8, height: 16.5, roof: 0x8f8c85 };
    if (!resort && tagged !== null && tagged >= TALL_M) resort = genericTower(a);
    if (!resort) {
      generic.push(a);
      continue;
    }
    const height = tagged ?? resort.height ?? 17;
    const parts = partsOf.get(a.id) ?? [];
    let top = height;
    for (const p of parts) top = Math.max(top, partHeight(p, resort) ?? 0);
    if (resort.shape === 'castle') top = TOP_EXCALIBUR_M;
    if (resort.shape === 'arena') top = TOP_ARENA_M;
    groups.push({ area: a, resort, parts, height, top });
  }
  // Mandalay Bay's theatre stands inside the casino's own walls: nothing of it shows but the stretches where both draw the same one
  const boxed = groups.filter((g) => !g.resort.shape).map((g) => ({ g, height: boxSolids(g).height, box: boxOf(g.area) }));
  const swallowed = (a: Area): boolean => {
    if (a.tags.name) return false;
    const high = SURVEYED[a.id] ?? heightOf(a.tags) ?? 12;
    const [x, z] = a.polys[0].o[0]; // (one corner outside the other's box is enough to say no)
    return boxed.some((q) => q.height >= high && x > q.box[0] && x < q.box[1] && z > q.box[2] && z < q.box[3] && a.polys.every((p) => p.o.every((v) => q.g.area.polys.some((o) => holds(o, v)))));
  };
  return { groups, generic: generic.filter((a) => !swallowed(a)) };
}

/** The box round an outline, with the reach `holds` has over its edge. */
function boxOf(a: Area): [x0: number, x1: number, z0: number, z1: number] {
  const b: [number, number, number, number] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const p of a.polys) for (const [x, z] of p.o) {
    b[0] = Math.min(b[0], x - 0.5);
    b[1] = Math.max(b[1], x + 0.5);
    b[2] = Math.min(b[2], z - 0.5);
    b[3] = Math.max(b[3], z + 0.5);
  }
  return b;
}

/** Whether a corner is in the outline or on it. */
function holds(poly: AreaPoly, v: readonly [number, number]): boolean {
  if (inRing([v[0], v[1]], poly.o)) return !poly.h.some((h) => inRing([v[0], v[1]], h));
  return poly.o.some((a, i) => {
    const b = poly.o[(i + 1) % poly.o.length];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.min(1, Math.max(0, ((v[0] - a[0]) * dx + (v[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(v[0] - a[0] - dx * t, v[1] - a[1] - dz * t) < 0.3;
  });
}

// ---------------------------------------------------------------- geometry

/** A sign on a wall: the line it follows (left to right as read from outside; two points, or more round a curved wall), its bottom edge's height, its size. */
export interface WallSign {
  spec: SignSpec;
  pts: [number, number][];
  y: number;
  nx: number;
  nz: number;
  w: number;
  h: number;
}

/** A flat sign centred on (x, z), facing (nx, nz). */
export function flatSign(spec: SignSpec, x: number, y: number, z: number, nx: number, nz: number, w: number, h: number): WallSign {
  return { spec, y, nx, nz, w, h, pts: [[x - nz * (w / 2), z + nx * (w / 2)], [x + nz * (w / 2), z - nx * (w / 2)]] };
}

/** [minX, maxX, minZ, maxZ, top] in local metres; the boxes come from footprintBoxes in the district. */
export interface Footprint {
  poly: AreaPoly;
  top: number;
}

export interface Built {
  /** 'flood' (lit from below at night), 'facade' and 'glass' (atlas), 'trim' (vertex colour), 'bulbs' (vertex colour, lit at night), 'beam' (the Luxor sky beam, night only). */
  parts: Parts;
  signs: WallSign[];
  footprints: Footprint[];
}

type Col = [number, number, number];
type P3 = [number, number, number];

/** One quad a-b-c-d (counter-clockwise from the front), flat-shaded. */
function quad(parts: Parts, key: string, a: P3, b: P3, c: P3, d: P3, col: Col, uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]]): void {
  const p = part(parts, key);
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l;
  ny /= l;
  nz /= l;
  const base = p.pos.length / 3;
  for (const [i, v] of [a, b, c, d].entries()) {
    p.pos.push(v[0], v[1], v[2]);
    p.nrm.push(nx, ny, nz);
    p.col.push(col[0], col[1], col[2]);
    p.uv.push(uv[i][0], uv[i][1]);
  }
  p.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/** A ring walked so that the outside is to the right of each edge (ringArea positive is what addWalls assumes). */
function outward(r: Ring, hole = false): Ring {
  const positive = ringArea(r) > 0;
  return positive !== hole ? r : [...r].reverse();
}

const local = (r: Ring, origin: [number, number]): Ring => {
  const out: Ring = [];
  for (const p of r) {
    const q: [number, number] = [p[0] - origin[0], p[1] - origin[1]];
    const last = out[out.length - 1];
    if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 0.05) out.push(q);
  }
  while (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= 0.05) out.pop();
  return out;
};

/** Facade walls round a ring from y0 to y1: cut into strip-high bands, u in metres along the ring so the picture runs round corners. */
export function addFacade(parts: Parts, ring: Ring, y0: number, y1: number, style: Strip, col: Col, uStart = 0): void {
  let run = uStart;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.05) continue;
    facadeWall(parts, a, b, run, y0, y1, style, col);
    run += len;
  }
}

/** One straight stretch of it from a to b, the picture starting `run` metres along. */
function facadeWall(parts: Parts, a: Ring[number], b: Ring[number], run: number, y0: number, y1: number, style: Strip, col: Col): void {
  const { uM, hM } = STRIPS[style];
  const [v0, v1] = stripV(style);
  const u0 = run / uM;
  const u1 = (run + Math.hypot(b[0] - a[0], b[1] - a[1])) / uM;
  for (let y = y0; y < y1 - 0.05; y += hM) {
    const top = Math.min(y1, y + hM);
    const vt = v0 + (v1 - v0) * ((top - y) / hM);
    // the same winding as buildingGen.addWalls: the face points away from the solid
    quad(parts, facadeKey(style), [b[0], y, b[1]], [a[0], y, a[1]], [a[0], top, a[1]], [b[0], top, b[1]], col, [[u1, v0], [u0, v0], [u0, vt], [u1, vt]]);
  }
}

/**
 * The stretches of the wall a-b, in metres from a, that none of the outlines `over` draws too: a tower's wall standing on its podium's outline
 * is the podium's as well, and the same wall drawn twice flickers. Every outline has its outside to the right.
 */
export function ownStretches(a: Ring[number], b: Ring[number], over: readonly Ring[]): [number, number][] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [tx, tz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  let own: [number, number][] = [[0, len]];
  for (const ring of over) {
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i];
      const q = ring[(i + 1) % ring.length];
      const along = (v: Ring[number]): number => (v[0] - a[0]) * tx + (v[1] - a[1]) * tz;
      const off = (v: Ring[number]): number => Math.abs((v[1] - a[1]) * tx - (v[0] - a[0]) * tz);
      const [from, to] = [along(p), along(q)];
      if (to - from < 0.3 || off(p) > 0.03 || off(q) > 0.03) continue;
      own = own.flatMap(([s, e]) => ([[s, Math.min(e, from)], [Math.max(s, to), e]] as [number, number][]).filter(([x, y]) => y - x > 0.05));
    }
  }
  return own;
}

/** Plain walls in one colour. */
function addBand(parts: Parts, key: string, ring: Ring, y0: number, y1: number, col: Col): void {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05) continue;
    bandWall(parts, key, a, b, y0, y1, col);
  }
}

function bandWall(parts: Parts, key: string, a: Ring[number], b: Ring[number], y0: number, y1: number, col: Col): void {
  quad(parts, key, [b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], col);
}

/** A box, axis-aligned. */
export function addBlock(parts: Parts, key: string, cx: number, y0: number, cz: number, w: number, h: number, d: number, col: Col): void {
  const ring = outward([[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]]);
  addBand(parts, key, ring, y0, y0 + h, col);
  addFlat(part(parts, key), ring, [], y0 + h, col, () => [0, 0]);
}

/** A block on any outline (local metres), with its lid. */
export function ringBlock(parts: Parts, key: string, ring: Ring, y0: number, h: number, col: Col): void {
  const o = outward(ring);
  addBand(parts, key, o, y0, y0 + h, col);
  addFlat(part(parts, key), o, [], y0 + h, col, () => [0, 0]);
}

/** Crenels: a merlon every 4 m of wall. */
function addMerlons(parts: Parts, ring: Ring, y: number, col: Col): void {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.floor(len / 4);
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n;
      addBlock(parts, 'trim', a[0] + (b[0] - a[0]) * f, y, a[1] + (b[1] - a[1]) * f, 1.5, 1.4, 1.5, col);
    }
  }
}

/** A cone (or a pyramid, with `sides` 4) from radius r at y0 to a point. */
export function addCone(parts: Parts, key: string, cx: number, y0: number, cz: number, r: number, h: number, col: Col, sides = 10): void {
  const turn = sides === 4 ? Math.PI / 4 : 0;
  for (let i = 0; i < sides; i++) {
    const a0 = turn + (i / sides) * Math.PI * 2;
    const a1 = turn + ((i + 1) / sides) * Math.PI * 2;
    const p0: P3 = [cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r];
    const p1: P3 = [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r];
    const tip: P3 = [cx, y0 + h, cz];
    quad(parts, key, p1, p0, tip, tip, col);
  }
}

/** Rings shrunk towards a centre at rising heights: a pyramid or a dome. u stays in metres of the shrunk edge, centred, so panes keep their size. */
function addLoft(parts: Parts, ring: Ring, c: [number, number], levels: [number, number][], style: Strip | null, col: Col, key = 'trim'): void {
  const at = (p: [number, number], s: number): [number, number] => [c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s];
  for (let k = 0; k + 1 < levels.length; k++) {
    const [y0, s0] = levels[k];
    const [y1, s1] = levels[k + 1];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.05) continue;
      const a0 = at(a, s0), b0 = at(b, s0), a1 = at(a, s1), b1 = at(b, s1);
      const pts: [P3, P3, P3, P3] = [[b0[0], y0, b0[1]], [a0[0], y0, a0[1]], [a1[0], y1, a1[1]], [b1[0], y1, b1[1]]];
      if (style) {
        const { uM, hM } = STRIPS[style];
        const [v0, v1] = stripV(style);
        const vt = v0 + (v1 - v0) * Math.min(1, Math.hypot(y1 - y0, ((s0 - s1) * len) / 2) / hM);
        const w0 = (len * s0) / 2 / uM;
        const w1 = (len * s1) / 2 / uM;
        quad(parts, facadeKey(style), ...pts, col, [[w0, v0], [-w0, v0], [-w1, vt], [w1, vt]]);
      } else quad(parts, key, ...pts, col);
    }
  }
}

/** The signs of one outline: its longest walls that face the spec's way. */
export function wallSigns(ring: Ring, spec: SignSpec, y: number): WallSign[] {
  const edges: { len: number; x: number; z: number; nx: number; nz: number }[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 8) continue;
    const nx = (b[1] - a[1]) / len;
    const nz = -(b[0] - a[0]) / len;
    if (nx * spec.face[0] + nz * spec.face[1] < 0.55) continue;
    edges.push({ len, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, nx, nz });
  }
  edges.sort((p, q) => q.len - p.len || p.x - q.x || p.z - q.z);
  // 1.5 m proud of the wall: at a mile the skyline's depth has no finer step than that
  return edges.slice(0, spec.count).map((e) => {
    const w = Math.min(e.len * 0.86, spec.h * 0.72 * spec.text.length);
    return flatSign(spec, e.x + e.nx * 1.5, y, e.z + e.nz * 1.5, e.nx, e.nz, w, spec.h);
  });
}

/** A sign that follows a curved wall (the stadium, whose outline is all short edges): the vertices nearest the facing side, over the sign's width. */
export function curvedSign(ring: Ring, spec: SignSpec, y: number): WallSign {
  const [fx, fz] = spec.face;
  const along = (p: [number, number]): number => p[0] * fx + p[1] * fz;
  const across = (p: [number, number]): number => p[0] * fz - p[1] * fx;
  const far = ring.reduce((best, p) => (along(p) > along(best) ? p : best), ring[0]);
  const w = spec.h * 0.62 * spec.text.length;
  const pts = ring
    .filter((p) => along(p) > along(far) - w * 0.3 && Math.abs(across(p) - across(far)) <= w / 2)
    .sort((p, q) => across(p) - across(q))
    .map((p): [number, number] => [p[0] + fx * 1.5, p[1] + fz * 1.5]);
  return { spec, y, nx: fx, nz: fz, w, h: spec.h, pts };
}

const CONE_COLORS = [0xb3232c, 0x1f63b5, 0x6f6a52, 0xb3232c, 0x1f63b5];

function addCastle(out: Built, g: Group, origin: [number, number]): void {
  const cream = lin(g.resort.wall);
  const white = lin(0xf1eee6);
  const roofBlue = lin(0x1f63b5);
  const roofRed = lin(0xb3232c);
  for (const poly of g.area.polys) {
    const o = outward(local(poly.o, origin));
    addFacade(out.parts, o, 0, g.height, 'stone', cream);
    addMerlons(out.parts, o, g.height, cream);
    addFlat(part(out.parts, 'trim'), o, poly.h.map((h) => local(h, origin)), g.height, lin(g.resort.roof ?? 0xc9bfa8), () => [0, 0]);
    out.footprints.push({ poly: { o, h: poly.h.map((h) => local(h, origin)) }, top: g.height });
  }
  for (const p of g.parts) {
    const h = heightOf(p.tags);
    if (h === null) continue;
    const o = outward(local(p.polys[0].o, origin));
    const area = Math.abs(ringArea(o));
    const c = centroid(o);
    if (area >= 1000) {
      // the two hotel towers (20 floors in the map) and their lower wings
      const tower = h >= 60;
      addFacade(out.parts, o, 0, h, tower ? 'castle' : 'stone', tower ? lin(0xffffff) : cream);
      addFlat(part(out.parts, 'trim'), o, [], h, lin(0xc9bfa8), () => [0, 0]);
      addMerlons(out.parts, o, h, white);
      if (tower) {
        // a blue cap over each end of the tower
        const far = (from: [number, number]): [number, number] => o.reduce((best, q) => (Math.hypot(q[0] - from[0], q[1] - from[1]) > Math.hypot(best[0] - from[0], best[1] - from[1]) ? q : best), o[0]);
        const endA = far(c);
        for (const end of [endA, far(endA)]) {
          const d = Math.hypot(c[0] - end[0], c[1] - end[1]) || 1;
          const x = end[0] + ((c[0] - end[0]) / d) * 7;
          const z = end[1] + ((c[1] - end[1]) / d) * 7;
          addBlock(out.parts, 'flood', x, h, z, 12, 7, 12, roofBlue);
          addCone(out.parts, 'flood', x, h + 7, z, 8, TOP_EXCALIBUR_M - h - 8, roofBlue, 4);
        }
        // red caps on the four compass-most corners
        const picks = new Set<[number, number]>();
        for (const [ax, az] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) picks.add(o.reduce((best, q) => (q[0] * ax + q[1] * az > best[0] * ax + best[1] * az ? q : best), o[0]));
        for (const q of picks) {
          addBlock(out.parts, 'flood', q[0], h - 6, q[1], 4.2, 8, 4.2, white);
          addCone(out.parts, 'flood', q[0], h + 2, q[1], 3.4, 8, roofRed, 8);
        }
      }
      out.footprints.push({ poly: { o, h: [] }, top: h });
    } else if (o.length >= 12) {
      // a round turret: white shaft, a corbelled ring, a painted cone
      const r = o.reduce((s, q) => s + Math.hypot(q[0] - c[0], q[1] - c[1]), 0) / o.length;
      addBand(out.parts, 'flood', o, 0, h, white);
      addBand(out.parts, 'flood', outward(o.map((q): [number, number] => [c[0] + (q[0] - c[0]) * 1.25, c[1] + (q[1] - c[1]) * 1.25])), h - 2.4, h, cream);
      const cone = Math.max(3, Math.min(TOP_EXCALIBUR_M - h, r * 2.6));
      addCone(out.parts, 'flood', c[0], h, c[1], r * 1.3, cone, lin(CONE_COLORS[hash32(p.id) % CONE_COLORS.length]), 12);
    } else {
      addFacade(out.parts, o, 0, h, 'stone', cream);
      addFlat(part(out.parts, 'trim'), o, [], h, lin(0xc9bfa8), () => [0, 0]);
      addMerlons(out.parts, o, h, cream);
    }
  }
}

function addPyramid(out: Built, g: Group, origin: [number, number]): void {
  const o = outward(local(g.area.polys[0].o, origin));
  const xs = o.map((p) => p[0]);
  const zs = o.map((p) => p[1]);
  const c: [number, number] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
  const H = g.height;
  const levels: [number, number][] = [];
  const n = Math.ceil(H / STRIPS.black.hM);
  for (let k = 0; k <= n; k++) {
    const y = Math.min(H, k * STRIPS.black.hM);
    levels.push([y, 1 - y / H]);
  }
  addLoft(out.parts, o, c, levels, 'black', lin(g.resort.wall));
  // the lit edges, the bright apex and the sky beam
  const corners: Ring = [[Math.min(...xs), Math.min(...zs)], [Math.max(...xs), Math.min(...zs)], [Math.max(...xs), Math.max(...zs)], [Math.min(...xs), Math.max(...zs)]];
  const bulb = lin(0xdfe8ff);
  for (const q of corners) for (let y = 4; y < H - 4; y += 4) addBlock(out.parts, 'bulbs', c[0] + (q[0] - c[0]) * (1 - y / H), y, c[1] + (q[1] - c[1]) * (1 - y / H), 0.9, 0.7, 0.9, bulb);
  addCone(out.parts, 'bulbs', c[0], H - 5, c[1], 7, 5.5, bulb, 4);
  const beam = lin(0x8fb4ff);
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2;
    const a1 = ((i + 1) / 8) * Math.PI * 2;
    const at = (a: number, y: number, r: number): P3 => [c[0] + Math.cos(a) * r, y, c[1] + Math.sin(a) * r];
    quad(out.parts, 'beam', at(a1, H, 3), at(a0, H, 3), at(a0, H + 420, 9), at(a1, H + 420, 9), beam);
  }
  out.footprints.push({ poly: { o, h: [] }, top: 20 });
}

/** The obelisk the map has on the Strip side of the Luxor: a tapering shaft with a point, the name running down two faces. */
function addObelisk(out: Built, g: Group, origin: [number, number]): void {
  const o = outward(local(g.area.polys[0].o, origin));
  const c = centroid(o);
  const sand = lin(g.resort.wall);
  const half = Math.sqrt(Math.abs(ringArea(o))) / 2;
  const tip = g.height - 7;
  const rect = (r: number): Ring => outward([[c[0] - r, c[1] - r], [c[0] + r, c[1] - r], [c[0] + r, c[1] + r], [c[0] - r, c[1] + r]]);
  addLoft(out.parts, rect(half), c, [[0, 1], [tip, 0.7]], null, sand);
  addLoft(out.parts, rect(half * 0.7), c, [[tip, 1], [g.height, 0]], null, sand);
  out.footprints.push({ poly: { o: rect(half), h: [] }, top: tip });
  const spec = g.resort.sign!;
  // the Strip side (east) and the north side, flat on the shaft's mean width
  for (const [nx, nz] of [[1, 0], [0, -1]]) out.signs.push(flatSign(spec, c[0] + nx * (half + 0.3), tip - spec.h - 4, c[1] + nz * (half + 0.3), nx, nz, half * 1.1, spec.h));
}

/** A lone castle turret: a white shaft and a red cone, up to the castle's top. */
function addTurret(out: Built, g: Group, origin: [number, number]): void {
  const o = outward(local(g.area.polys[0].o, origin));
  const c = centroid(o);
  const r = o.reduce((s, q) => s + Math.hypot(q[0] - c[0], q[1] - c[1]), 0) / o.length;
  addBand(out.parts, 'flood', o, 0, g.height, lin(g.resort.wall));
  addCone(out.parts, 'flood', c[0], g.height, c[1], r * 1.25, Math.min(TOP_EXCALIBUR_M - g.height, r * 2.6), lin(CONE_COLORS[0]), 12);
  out.footprints.push({ poly: { o, h: [] }, top: g.height });
}

function addArena(out: Built, g: Group, origin: [number, number]): void {
  const o = outward(local(g.area.polys[0].o, origin));
  const c = centroid(o);
  const wallTop = 45;
  addFacade(out.parts, o, 0, wallTop, 'arena', lin(g.resort.wall));
  addLoft(out.parts, o, c, [[wallTop, 1], [53, 0.965]], 'arena', lin(0xffffff));
  addLoft(out.parts, o, c, [[53, 0.965], [58, 0.88]], null, lin(0x16171b));
  // the silver roof
  addLoft(out.parts, o, c, [[58, 0.88], [64, 0.68], [68, 0.38], [TOP_ARENA_M, 0]], null, lin(0xc9ced6));
  // the two white ribbons that wave round the black glass
  const white = lin(0xf2f4f8);
  let run = 0;
  for (let i = 0; i < o.length; i++) {
    const a = o[i];
    const b = o[(i + 1) % o.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.05) continue;
    const nx = (b[1] - a[1]) / len;
    const nz = -(b[0] - a[0]) / len;
    const steps = Math.max(1, Math.ceil(len / 8));
    for (let k = 0; k < steps; k++) {
      for (const [base, amp, wave, phase] of [[14, 9, 62, 0], [34, 7, 47, 2.1]]) {
        const s0 = k / steps;
        const s1 = (k + 1) / steps;
        const y0 = base + amp * Math.sin((run + len * s0) / wave + phase);
        const y1 = base + amp * Math.sin((run + len * s1) / wave + phase);
        const p: P3 = [a[0] + (b[0] - a[0]) * s0 + nx * 0.6, y0, a[1] + (b[1] - a[1]) * s0 + nz * 0.6];
        const q: P3 = [a[0] + (b[0] - a[0]) * s1 + nx * 0.6, y1, a[1] + (b[1] - a[1]) * s1 + nz * 0.6];
        quad(out.parts, 'bulbs', q, p, [p[0], p[1] + 0.9, p[2]], [q[0], q[1] + 0.9, q[2]], white);
      }
    }
    run += len;
  }
  out.footprints.push({ poly: { o, h: [] }, top: wallTop });
}

/** A lower round arena: black glass, a tan band, a shallow silver roof. */
function addBowl(out: Built, g: Group, origin: [number, number]): void {
  const o = outward(local(g.area.polys[0].o, origin));
  const c = centroid(o);
  const top = g.height;
  addFacade(out.parts, o, 0, top - 14, 'arena', lin(g.resort.wall));
  // the bronze flank on the side towards Tropicana
  for (let i = 0; i < o.length; i++) {
    const a = o[i];
    const b = o[(i + 1) % o.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nz = -(b[0] - a[0]) / len;
    if (len < 0.5 || nz < 0.45) continue;
    const nx = (b[1] - a[1]) / len;
    const at = (q: readonly [number, number], y: number): P3 => [q[0] + nx * 0.5, y, q[1] + nz * 0.5];
    quad(out.parts, 'trim', at(b, 0), at(a, 0), at(a, top - 14), at(b, top - 14), lin(0x9a7049));
  }
  addBand(out.parts, 'trim', o, top - 14, top - 10, lin(0xa97f55));
  addLoft(out.parts, o, c, [[top - 10, 1], [top - 5, 0.9], [top - 2, 0.6], [top, 0]], null, lin(0xc9ced6));
  addBand(out.parts, 'bulbs', outward(o.map((q): [number, number] => [c[0] + (q[0] - c[0]) * 1.01, c[1] + (q[1] - c[1]) * 1.01])), top - 14.6, top - 14, lin(0xf2f4f8));
  out.footprints.push({ poly: { o, h: [] }, top: top - 10 });
}

/** A low mall under a roof of silver shards. */
function addShards(out: Built, g: Group, origin: [number, number], beside: readonly Raised[]): void {
  addBox(out, g, origin, beside);
  const o = outward(local(g.area.polys[0].o, origin));
  const c = centroid(o);
  // five peaks, each part of the way out to a corner, so they stay over the roof
  for (let k = 0; k < 5; k++) {
    const q = o[Math.floor((k * o.length) / 5)];
    const x = c[0] + (q[0] - c[0]) * 0.55;
    const z = c[1] + (q[1] - c[1]) * 0.55;
    addCone(out.parts, 'trim', x, g.height, z, 18 + (hash32(`${g.area.id}|${k}`) % 10), 8 + (hash32(`h|${g.area.id}|${k}`) % 9), lin(k % 2 ? 0xc9d0d8 : 0x99a2ad), 4);
  }
}

/** A square of half-width r round the origin, walked outside-right. */
const square = (r: number): Ring => outward([[-r, -r], [r, -r], [r, r], [-r, r]]);

/** A square-sectioned strut from p to q. */
function strut(parts: Parts, key: string, p: P3, q: P3, t: number, col: Col): void {
  const d: P3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const len = Math.hypot(d[0], d[1], d[2]) || 1;
  // two directions square to the strut: one level, the other its cross product
  const flat = Math.hypot(d[0], d[2]);
  const a: P3 = flat > 1e-4 ? [(-d[2] / flat) * t, 0, (d[0] / flat) * t] : [t, 0, 0];
  const b: P3 = [((d[1] * a[2] - d[2] * a[1]) / len), ((d[2] * a[0] - d[0] * a[2]) / len), ((d[0] * a[1] - d[1] * a[0]) / len)];
  const corners: P3[] = [[a[0] + b[0], a[1] + b[1], a[2] + b[2]], [-a[0] + b[0], -a[1] + b[1], -a[2] + b[2]], [-a[0] - b[0], -a[1] - b[1], -a[2] - b[2]], [a[0] - b[0], a[1] - b[1], a[2] - b[2]]];
  const at = (o: P3, c: P3): P3 => [o[0] + c[0], o[1] + c[1], o[2] + c[2]];
  for (let i = 0; i < 4; i++) {
    const c0 = corners[i];
    const c1 = corners[(i + 1) % 4];
    quad(parts, key, at(p, c0), at(p, c1), at(q, c1), at(q, c0), col);
  }
}

/** Paris's half-size Eiffel Tower: four legs that close in, three decks, cross bracing, lit gold at night. */
function addEiffel(out: Built, g: Group, origin: [number, number]): void {
  const c = centroid(local(g.area.polys[0].o, origin));
  const col = lin(g.resort.wall);
  // [height, half width]
  const levels: [number, number][] = [[0, 24], [20, 16], [40, 11], [78, 6], [112, 3.8], [145, 2.2]];
  const corner = (y: number, w: number, k: number): P3 => [c[0] + (k === 0 || k === 3 ? -w : w), y, c[1] + (k < 2 ? -w : w)];
  for (let i = 0; i + 1 < levels.length; i++) {
    const [y0, w0] = levels[i];
    const [y1, w1] = levels[i + 1];
    for (let k = 0; k < 4; k++) {
      strut(out.parts, 'flood', corner(y0, w0, k), corner(y1, w1, k), i < 2 ? 2.2 : 1.1, col);
      strut(out.parts, 'flood', corner(y0, w0, k), corner(y1, w1, (k + 1) % 4), 0.45, col);
      strut(out.parts, 'flood', corner(y0, w0, (k + 1) % 4), corner(y1, w1, k), 0.45, col);
      strut(out.parts, 'flood', corner(y1, w1, k), corner(y1, w1, (k + 1) % 4), 0.7, col);
    }
  }
  for (const [y, w] of [levels[2], levels[3], levels[5]]) addBlock(out.parts, 'flood', c[0], y, c[1], w * 2 + 5, 3, w * 2 + 5, col);
  addBlock(out.parts, 'flood', c[0], 148, c[1], 3, 5, 3, col);
  addCone(out.parts, 'flood', c[0], 153, c[1], 1.2, g.height - 153, col, 6);
  out.footprints.push({ poly: { o: outward([[c[0] - 24, c[1] - 24], [c[0] - 18, c[1] - 24], [c[0] - 18, c[1] - 18], [c[0] - 24, c[1] - 18]]), h: [] }, top: 20 });
}

/** A ball of radius r round [x, y, z]; `paint` gives each facet its part and colour. */
function addBall(parts: Parts, x: number, y: number, z: number, r: number, around: number, up: number, floor: number, paint: (i: number, j: number) => [string, Col]): void {
  const at = (i: number, j: number): P3 => {
    const lat = -Math.PI / 2 + (j / up) * Math.PI;
    const lon = (i / around) * Math.PI * 2;
    return [x + Math.cos(lat) * Math.cos(lon) * r, Math.max(floor, y + Math.sin(lat) * r), z + Math.cos(lat) * Math.sin(lon) * r];
  };
  for (let j = 0; j < up; j++) {
    if (y + Math.sin(-Math.PI / 2 + ((j + 1) / up) * Math.PI) * r <= floor) continue;
    for (let i = 0; i < around; i++) {
      const [key, col] = paint(i, j);
      quad(parts, key, at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1), col);
    }
  }
}

/** The Sphere: a dark ball 158 m across, dotted with the lights that make its screen. */
function addSphere(out: Built, g: Group, origin: [number, number]): void {
  const c = centroid(local(g.area.polys[0].o, origin));
  const r = 79;
  const y = g.height - r;
  const dark = lin(g.resort.wall);
  addBall(out.parts, c[0], y, c[1], r, 48, 28, 0, () => ['trim', dark]);
  const lights = [0x1f5fd8, 0x2a8ae0, 0x49c0d8, 0xe8a030].map(lin);
  addBall(out.parts, c[0], y, c[1], r + 0.5, 96, 56, 0.5, (i, j) => (i % 2 === 0 && j % 2 === 0 ? ['screen', lights[Math.min(3, Math.floor((j / 56) * 5.5) % 4)]] : ['skip', dark]));
  out.parts.delete('skip');
  out.footprints.push({ poly: { o: square(r * 0.7).map((p): [number, number] => [p[0] + c[0], p[1] + c[1]]), h: [] }, top: g.height });
}

/** The Paris sign's balloon on its mast. */
function addBalloon(out: Built, g: Group, origin: [number, number]): void {
  const c = centroid(local(g.area.polys[0].o, origin));
  const blue = lin(g.resort.wall);
  const gold = lin(0xe0b23a);
  addBlock(out.parts, 'trim', c[0], 0, c[1], 2.4, 24, 2.4, lin(0x6a5a44));
  addBall(out.parts, c[0], g.height - 10, c[1], 10, 16, 12, 0, (i, j) => ['flood', j === 4 || j === 8 ? gold : blue]);
  out.footprints.push({ poly: { o: outward([[c[0] - 1.2, c[1] - 1.2], [c[0] + 1.2, c[1] - 1.2], [c[0] + 1.2, c[1] + 1.2], [c[0] - 1.2, c[1] + 1.2]]), h: [] }, top: 24 });
}

/** The Venetian's bell tower: brick shaft, white belfry, green spire. */
function addCampanile(out: Built, g: Group, origin: [number, number]): void {
  const c = centroid(local(g.area.polys[0].o, origin));
  const brick = lin(g.resort.wall);
  addBlock(out.parts, 'flood', c[0], 0, c[1], 12, 64, 12, brick);
  addBlock(out.parts, 'flood', c[0], 64, c[1], 13, 10, 13, lin(0xf0e8d6));
  addBlock(out.parts, 'flood', c[0], 74, c[1], 11, 8, 11, brick);
  addCone(out.parts, 'flood', c[0], 82, c[1], 8, g.height - 82, lin(0x5f8c74), 4);
  out.footprints.push({ poly: { o: square(6).map((p): [number, number] => [p[0] + c[0], p[1] + c[1]]), h: [] }, top: 82 });
}

/** The ballpark under construction: a half-built concrete bowl and two tower cranes on bare ground. */
function addSite(out: Built, g: Group, origin: [number, number]): void {
  const o = outward(local(g.area.polys[0].o, origin));
  const c = centroid(o);
  const inner = o.map((p): [number, number] => [c[0] + (p[0] - c[0]) * 0.72, c[1] + (p[1] - c[1]) * 0.72]);
  const concrete = lin(g.resort.wall);
  addFlat(part(out.parts, 'trim'), o, [], 0.06, lin(0xa89072), () => [0, 0]);
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i];
    const b = inner[(i + 1) % inner.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = 0; k * 9 < len; k++) {
      const f = (k * 9 + 1) / len;
      if (f > 1) break;
      const h = 4 + (hash32(`${g.area.id}|${i}|${k}`) % 12);
      addBlock(out.parts, 'trim', a[0] + (b[0] - a[0]) * f, 0, a[1] + (b[1] - a[1]) * f, 1.2, h, 1.2, concrete);
      if (h > 9) addBlock(out.parts, 'trim', a[0] + (b[0] - a[0]) * f, 7, a[1] + (b[1] - a[1]) * f, 7, 0.6, 7, concrete);
    }
  }
  const yellow = lin(0xe0b01e);
  for (const s of [-1, 1]) {
    const x = c[0] + s * 45;
    const z = c[1] + s * 30;
    addBlock(out.parts, 'trim', x, 0, z, 2, 62, 2, yellow);
    addBlock(out.parts, 'trim', x + s * 18, 62, z, 52, 1.4, 1.4, yellow);
    addBlock(out.parts, 'trim', x - s * 6, 60, z, 4, 2.4, 3, concrete);
  }
}

interface BoxSolid { poly: AreaPoly; y0: number; y1: number; id: string }

/** What addBox raises: the outline, and every part with a height of its own. */
function boxSolids(g: Group): { solids: BoxSolid[]; hasParts: boolean; height: number } {
  const r = g.resort;
  // an outline whose parts carry the height (Luxor's stepped towers) is only their plinth; one lone turret (Bellagio's) is not
  const covered = g.parts.filter((p) => partHeight(p, r) !== null).reduce((sum, p) => sum + polyArea(p.polys[0]), 0);
  const hasParts = covered >= polyArea(g.area.polys[0]) * 0.1;
  const height = hasParts ? Math.min(g.height, 20) : g.height;
  const solids: BoxSolid[] = g.area.polys.map((poly) => ({ poly, y0: 0, y1: height, id: g.area.id }));
  for (const p of g.parts) {
    const h = partHeight(p, r);
    if (h !== null) for (const poly of p.polys) solids.push({ poly, y0: minHeightOf(p.tags), y1: h, id: p.id });
  }
  return { solids, hasParts, height };
}

/** An outline and how high it stands. */
interface Raised { ring: Ring; y0: number; y1: number }

/** `beside`: the other buildings here, of which some stand on the same line (Veer Towers on Crystals). */
function addBox(out: Built, g: Group, origin: [number, number], beside: readonly Raised[] = []): void {
  const r = g.resort;
  const col = lin(r.wall);
  const roof = lin(r.roof ?? 0xbdb7aa);
  const { solids, hasParts, height } = boxSolids(g);
  // the name goes on the outline, or where there are towers on the biggest of the tallest
  const tallest = Math.max(...solids.map((s) => s.y1));
  const named = hasParts && (r.sign?.y === undefined) ? solids.filter((s) => s.y1 >= tallest - 8).sort((a, b) => polyArea(b.poly) - polyArea(a.poly))[0] : solids[0];
  const outlines = solids.map((s) => outward(local(s.poly.o, origin)));
  for (const [i, s] of solids.entries()) {
    const o = outlines[i];
    if (o.length < 3) continue;
    const over = outlines.filter((_, k) => k !== i && solids[k].y0 <= s.y0 && (solids[k].y1 > s.y1 || (solids[k].y1 === s.y1 && k < i)));
    for (const q of beside) if (q.y0 <= s.y0 && q.y1 > s.y1) over.push(q.ring);
    const holes = s.poly.h.map((h) => outward(local(h, origin), true)).filter((h) => h.length >= 3);
    const crown = r.crown && s.y1 - s.y0 > 40 ? r.crown : null;
    const wallTop = crown ? s.y1 - crown.h : s.y1;
    const parapet = lin(r.trim ?? 0xd6cfbe);
    const paint = r.tones?.[s.id];
    const low = r.base && s.y1 < TALL_M ? r.base : null;
    for (const ring of [o, ...holes]) {
      let run = 0;
      for (let k = 0; k < ring.length; k++) {
        const a = ring[k];
        const b = ring[(k + 1) % ring.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 0.05) continue;
        const at = (d: number): [number, number] => (d <= 0 ? [a[0], a[1]] : d >= len ? [b[0], b[1]] : [a[0] + ((b[0] - a[0]) * d) / len, a[1] + ((b[1] - a[1]) * d) / len]);
        for (const [from, to] of over.length ? ownStretches(a, b, over) : ([[0, len]] as const)) {
          if (!isPlainGarage(g)) facadeWall(out.parts, at(from), at(to), run + from, s.y0, wallTop, low ? low.style : paint?.glass ? 'tint' : r.style, low ? lin(low.wall) : paint ? lin(paint.wall) : col);
          if (crown) bandWall(out.parts, r.litCrown ? 'bulbs' : 'trim', at(from), at(to), wallTop, s.y1, lin(crown.color));
          else bandWall(out.parts, 'trim', at(from), at(to), s.y1, s.y1 + 1.1, parapet);
        }
        run += len;
      }
    }
    if (r.band && s.y1 > r.band.y + r.band.h) {
      const c = centroid(o);
      addBand(out.parts, 'trim', outward(o.map((q): [number, number] => [c[0] + (q[0] - c[0]) * 1.012, c[1] + (q[1] - c[1]) * 1.012])), r.band.y, r.band.y + r.band.h, lin(r.band.color));
    }
    addFlat(part(out.parts, 'deck'), o, holes, s.y1, lin(deckColor(r.roof, s.id)), () => [0, 0]);
    const clear = r.clear && local(r.clear, origin);
    if (!isOpenDeck(g)) for (const q of rooftopPlant(o, holes, s.id)) if (!clear || ![-1, 0, 1].some((i) => [-1, 0, 1].some((k) => inRing([q.x + (i * q.w) / 2, q.z + (k * q.d) / 2], clear)))) addPlant(out.parts, q, s.y1, lin(q.color));
    if (s.y0 < 2) out.footprints.push({ poly: { o, h: holes }, top: s.y1 });
    const spire = r.spires?.[s.id];
    if (spire !== undefined) {
      const c = centroid(o);
      addCone(out.parts, 'flood', c[0], s.y1, c[1], Math.sqrt(Math.abs(ringArea(o))) * 0.45, 18, lin(spire), 8);
    }
    if (r.sign && s === named) {
      const y = r.sign.y ?? wallTop + ((crown?.h ?? r.sign.h) - r.sign.h) / 2;
      out.signs.push(...wallSigns(o, r.sign, y));
    }
  }
  if (r.style === 'gold') addGoldRibs(out, outward(local(g.area.polys[0].o, origin)), height - (r.crown?.h ?? 0));
}

/** The pale ribs up Mandalay Bay's and the W's glass, lit as gold lines at night: one every 9 m on the long walls. */
function addGoldRibs(out: Built, o: Ring, top: number): void {
  const pale = lin(0xe9e2cc);
  const gold = lin(0xffc34d);
  for (let i = 0; i < o.length; i++) {
    const a = o[i];
    const b = o[(i + 1) % o.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 16) continue;
    const tx = (b[0] - a[0]) / len;
    const tz = (b[1] - a[1]) / len;
    const n = Math.floor(len / 9);
    for (let k = 1; k < n; k++) {
      const x = a[0] + tx * ((len * k) / n);
      const z = a[1] + tz * ((len * k) / n);
      const at = (s: number, off: number, y: number): P3 => [x + tx * s + tz * off, y, z + tz * s - tx * off];
      quad(out.parts, 'trim', at(0.45, 0.35, 8), at(-0.45, 0.35, 8), at(-0.45, 0.35, top), at(0.45, 0.35, top), pale);
      quad(out.parts, 'bulbs', at(0.1, 0.45, 8), at(-0.1, 0.45, 8), at(-0.1, 0.45, top), at(0.1, 0.45, top), gold);
    }
  }
}

/** The groups' geometry, signs and footprints, in metres from `origin`. */
export function build(groups: readonly Group[], origin: [number, number]): Built {
  const out: Built = { parts: new Map(), signs: [], footprints: [] };
  const boxes = groups.filter((g) => !g.resort.shape || g.resort.shape === 'shards').map((g) => ({
    g,
    raised: boxSolids(g).solids.map((s): Raised => ({ ring: outward(local(s.poly.o, origin)), y0: s.y0, y1: s.y1 })),
  }));
  for (const g of groups) {
    const beside = (): Raised[] => boxes.flatMap((q) => (q.g === g ? [] : q.raised));
    if (g.resort.shape === 'castle') {
      addCastle(out, g, origin);
      if (g.resort.sign) out.signs.push(...wallSigns(outward(local(g.area.polys[0].o, origin)), g.resort.sign, g.resort.sign.y ?? 5));
    } else if (g.resort.shape === 'pyramid') addPyramid(out, g, origin);
    else if (g.resort.shape === 'arena') {
      addArena(out, g, origin);
      if (g.resort.sign) out.signs.push(curvedSign(outward(local(g.area.polys[0].o, origin)), g.resort.sign, g.resort.sign.y ?? 30));
    } else if (g.resort.shape === 'bowl') {
      addBowl(out, g, origin);
      if (g.resort.sign) out.signs.push(curvedSign(outward(local(g.area.polys[0].o, origin)), g.resort.sign, g.resort.sign.y ?? g.height));
    } else if (g.resort.shape === 'shards') addShards(out, g, origin, beside());
    else if (g.resort.shape === 'eiffel') addEiffel(out, g, origin);
    else if (g.resort.shape === 'sphere') addSphere(out, g, origin);
    else if (g.resort.shape === 'balloon') addBalloon(out, g, origin);
    else if (g.resort.shape === 'campanile') addCampanile(out, g, origin);
    else if (g.resort.shape === 'site') addSite(out, g, origin);
    else if (g.resort.shape === 'obelisk') addObelisk(out, g, origin);
    else if (g.resort.shape === 'turret') addTurret(out, g, origin);
    else addBox(out, g, origin, beside());
  }
  layDeck(out.parts, 'deck', origin);
  return out;
}
