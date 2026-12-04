/**
 * The Sphere at true size: every number the rebuild uses, in one place (feet, with a metres getter), plus the checks
 * that keep the numbers honest. Pure TypeScript (no three.js, no DOM), so `bun scripts/sphere-spec-check.ts` runs it.
 *
 * Source key (sphere-rebuild-plan.md section 8, facts in catsmoke-notes/sphere-rebuild-12-04/facts.md):
 *   SRC   a published source says so (Wikipedia, Populous, Severud, the official site)
 *   EST   derived or estimated, with the reasoning next to it; the first number to change when a better photo turns up
 *   PHOTO read off a real photo (re-measure in the slice that builds it)
 *   OSM   the OpenStreetMap outline the real-scale map uses
 *
 * Frame: feet above the plaza (y = 0), the building's axis at x = 0, z = 0 (the build places it with `placeAt`).
 */

export const FT = 0.3048;
/** Feet to metres. */
export const m = (ft: number): number => ft * FT;

// ------------------------------------------------------------------ where it stands (OSM real-scale frame, metres)

/** The Sphere's centre on the real-scale map (game metres at 1:1: x east of the Strip centreline, z = minus metres north of Flamingo). */
export const REAL_CENTRE = { x: 792, z: -1162 } as const; // OSM (position-audit-12-02/real-scale.json)

// ------------------------------------------------------------------ the shell (the Exosphere and what it sits on)

export const SHELL = {
  /** Radius of the sphere (516 ft across at the widest ring). SRC */
  R: 258,
  /** Top of the shell above the plaza. SRC */
  top: 366,
  /** Centre of the sphere above the plaza = top - R = the widest ring (level 6). SRC (two sources agree) */
  centreY: 108,
  /** The LED skin starts this high; below it the pale base wall. EST (a 40 ft light pole against the wall in the day shot; area check allows 8 to 20 ft) */
  skinFromY: 16,
  /** The pale grey base wall's radius (nearly flush with the skin's lower ring, as in the day shot) and the low apron past it. EST: the OSM building outline is a circle of radius 285 ft. */
  baseWallR: 244,
  apronR: 285,
  /** Horizontal ring bands of the steel diagrid from the skin's lower edge over the top (a row of triangles each: side = band height x 2 / sqrt 3, about 82 ft). PHOTO (the night shot): 6 to 7 bands of 16 to 17 degrees, about 9 triangles across the width */
  ringBands: 7,
  /** Puck pitch: "8 inches on centre" SRC; 580,000 sq ft over 1.2 million pucks gives 8.3 in, which is what the count uses. */
  puckPitch: 8.3 / 12,
  puckPitchNominal: 8 / 12,
  /** Published totals. SRC */
  ledArea: 580_000,
  puckTotal: 1_200_000,
  diodesPerPuck: 48,
} as const;

/** Radius of the shell at height y above the plaza (a true sphere). */
export const shellRadiusAt = (y: number): number => Math.sqrt(Math.max(0, SHELL.R ** 2 - (y - SHELL.centreY) ** 2));
/** The ring where the skin starts. */
export const skinFromR = (): number => shellRadiusAt(SHELL.skinFromY);
/** Skin area from its lower edge to the top (a spherical zone). */
export const skinArea = (): number => 2 * Math.PI * SHELL.R * (SHELL.top - SHELL.skinFromY);
/** The skin's arc from its lower edge over the top, in radians. */
export const skinArc = (): number => Math.PI / 2 + Math.asin((SHELL.centreY - SHELL.skinFromY) / SHELL.R);
/** Height of one ring band along the shell, and the triangle side that makes (feet). */
export const bandHeight = (): number => (skinArc() * SHELL.R) / SHELL.ringBands;
export const triSide = (): number => (bandHeight() * 2) / Math.sqrt(3);
/** Pucks around the widest ring. */
export const pucksAround = (): number => Math.round((2 * Math.PI * SHELL.R) / SHELL.puckPitch);
/** Pucks from the lower edge over the top. */
export const puckRows = (): number => {
  const below = Math.asin((SHELL.centreY - SHELL.skinFromY) / SHELL.R); // the arc under the equator
  return Math.round(((Math.PI / 2 + below) * SHELL.R) / SHELL.puckPitch);
};
export const puckCount = (): number => skinArea() / SHELL.puckPitch ** 2;

// ------------------------------------------------------------------ the levels

export interface Level {
  id: string;
  name: string;
  /** Floor height above the plaza. EST: 65 ft at the 4th level and 108 ft at the 6th are SRC, the rest interpolated, plus or minus 15 ft. */
  y: number;
}
export const LEVELS: readonly Level[] = [
  { id: 'E', name: 'Event level', y: -21 }, // the basement: the stage floor, the Delta Sky360 Club. SRC: 21 ft excavation
  { id: '1', name: 'Plaza', y: 0 },
  { id: '2', name: 'Main (atrium, 100 tier)', y: 20 },
  { id: '3', name: 'Lower suites', y: 41 },
  { id: '4', name: 'Terrace (200 tier)', y: 62 },
  { id: '5', name: 'Upper suites', y: 85 },
  { id: '6', name: 'Lower Gallery (300 tier)', y: 108 }, // the widest ring. SRC
  { id: '7', name: 'Upper Gallery (400 tier)', y: 130 },
  { id: '8', name: 'Catwalks', y: 152 },
];
export const levelY = (id: string): number => {
  const l = LEVELS.find((x) => x.id === id);
  if (!l) throw new Error(`no level ${id}`);
  return l.y;
};

// ------------------------------------------------------------------ the inside

export const INNER = {
  /** The structural dome: 400 ft across (Severud), concentric with the shell. SRC + EST (the crown is 308 ft; one source reads 281). */
  R: 200,
  centreY: SHELL.centreY,
  /** The event (stage) floor: the basement. EST */
  floorY: -21,
} as const;
export const innerCrownY = (): number => INNER.centreY + INNER.R;

export const ATRIUM = {
  /** 80 ft tall, four central escalators, five Aura robots. SRC */
  height: 80,
  escalators: 4,
  aura: 5,
  /** Footprint radius (150 to 200 ft across) and the round white columns. EST + PHOTO */
  r: 90,
  columnDia: 8,
  level: '2',
} as const;

export interface Tier {
  tier: number;
  level: string;
  /** Rows and sections. SRC (ticket sites; the sections are 101-110, 201-211, 301-311, 403-409) */
  rows: number;
  sections: number;
  /** First row's radius from the axis, the depth of a row, the rise of a row, the height of the first row. EST (steep: 28 to 34 degrees) */
  r0: number;
  rowDepth: number;
  rise: number;
  y0: number;
  /** The row where the portals from the concourse open (the vomitories). EST */
  portalRow: number;
}
export const TIERS: readonly Tier[] = [
  { tier: 100, level: '2', rows: 37, sections: 10, r0: 66, rowDepth: 2.4, rise: 1.15, y0: -8, portalRow: 24 },
  { tier: 200, level: '4', rows: 21, sections: 11, r0: 121, rowDepth: 2.4, rise: 1.25, y0: 50, portalRow: 10 },
  { tier: 300, level: '6', rows: 20, sections: 11, r0: 138, rowDepth: 2.4, rise: 1.3, y0: 95, portalRow: 10 },
  { tier: 400, level: '7', rows: 25, sections: 7, r0: 150, rowDepth: 1.7, rise: 1.45, y0: 124, portalRow: 5 },
];
export const SEATS = {
  /** 17,600 seated; the official page says 17,385 in the bowl; 20,000 with the standing floor. SRC */
  target: 17_600,
  withFloor: 20_000,
  haptic: 10_000,
  suites: 23,
  /** Seat pitch (about 21.6 in), the share of a row lost to aisles and portals, the arc each tier covers. EST (the arc is the knob that makes the total come out right) */
  pitch: 1.8,
  aisleShare: 0.1,
  arcDeg: 139,
} as const;

export const rowRadius = (t: Tier, row: number): number => t.r0 + (row - 1) * t.rowDepth;
export const rowHeight = (t: Tier, row: number): number => t.y0 + (row - 1) * t.rise;
export const seatsInRow = (t: Tier, row: number): number => Math.floor((rowRadius(t, row) * ((SEATS.arcDeg * Math.PI) / 180) * (1 - SEATS.aisleShare)) / SEATS.pitch);
export const seatsInTier = (t: Tier): number => {
  let n = 0;
  for (let r = 1; r <= t.rows; r++) n += seatsInRow(t, r);
  return n;
};
export const seatTotal = (): number => TIERS.reduce((s, t) => s + seatsInTier(t), 0);
export const sectionRows = (): number => TIERS.reduce((s, t) => s + t.rows * t.sections, 0);

export const SCREEN = {
  /** 160,000 sq ft, 16,000 x 16,000 pixels, 9 mm pitch, the apex 240 ft above the stage, a 270 degree wrap. SRC */
  area: 160_000,
  apexAboveFloor: 240,
  wrapDeg: 270,
  pitchMm: 9,
  /** The sources cannot all hold at once, so: a spherical segment of this radius whose centre sits so that the apex is where it is. EST */
  R: 190,
} as const;
export const screenCentreY = (): number => INNER.floorY + SCREEN.apexAboveFloor - SCREEN.R;
/** Height above the stage floor where the screen's lower edge must be for the area to come out at 160,000 sq ft. */
export const screenLowerEdge = (): number => SCREEN.apexAboveFloor - SCREEN.area / ((SCREEN.wrapDeg / 360) * 2 * Math.PI * SCREEN.R);
export const screenArea = (lowerEdge: number): number => (SCREEN.wrapDeg / 360) * 2 * Math.PI * SCREEN.R * (SCREEN.apexAboveFloor - lowerEdge);

export const STAGE = {
  /** The proscenium speaker arch: 25 to 30 ft above the stage. SRC */
  archHeight: 28,
  longestThrow: 360,
} as const;

// ------------------------------------------------------------------ the site

export const SITE = {
  acres: 18,
  /** Parking on the site and the pedestrian bridge. SRC */
  parkingSpaces: 304,
  bridgeLength: 1000,
  /** The bridge's deck is level 2; clear width and headroom. EST / the handshake with north-b (BACKLOG.md) */
  bridgeDeckLevel: '2',
  bridgeWidth: 13,
  bridgeHeadroom: 10,
  /** Over Koval Ln the deck's underside clears 14 ft 6 in. SRC (the old game's sign says so too) */
  bridgeClearance: 14.5,
  /** Light poles in the lots, and the lot's own look. PHOTO */
  lightPole: 40,
} as const;

// ------------------------------------------------------------------ the checks

/** Every way the numbers above contradict each other or the published figures. An empty list is a pass. */
export function checkSpec(): string[] {
  const bad: string[] = [];
  const within = (what: string, got: number, want: number, pct: number): void => {
    if (Math.abs(got - want) > (want * pct) / 100) bad.push(`${what}: ${Math.round(got).toLocaleString('en-US')}, want ${want.toLocaleString('en-US')} within ${pct} %`);
  };
  if (SHELL.top - SHELL.R !== SHELL.centreY) bad.push('shell: top - R must equal the centre height');
  if (levelY('6') !== SHELL.centreY) bad.push('levels: the widest ring is level 6, so level 6 must sit at the centre height');
  for (let i = 1; i < LEVELS.length; i++) if (LEVELS[i].y <= LEVELS[i - 1].y) bad.push(`levels: ${LEVELS[i].id} is not above ${LEVELS[i - 1].id}`);
  within('skin area (sq ft)', skinArea(), SHELL.ledArea, 3);
  within('puck count', puckCount(), SHELL.puckTotal, 3);
  within('seat total', seatTotal(), SEATS.target, 2);
  within('screen area at the solved lower edge (sq ft)', screenArea(screenLowerEdge()), SCREEN.area, 1);
  const edge = screenLowerEdge();
  if (edge < 0 || edge > 90) bad.push(`screen: the solved lower edge is ${Math.round(edge)} ft above the stage; expected 0 to 90`);
  if (INNER.floorY + SCREEN.apexAboveFloor >= innerCrownY()) bad.push('screen: the apex must sit under the inner dome crown');
  if (TIERS.map((t) => t.rows).join() !== '37,21,20,25') bad.push('tiers: rows must be 37, 21, 20, 25');
  if (TIERS.reduce((s, t) => s + t.sections, 0) !== 39) bad.push('tiers: 39 sections');
  if (sectionRows() !== 996) bad.push(`tiers: ${sectionRows()} section-rows, want 996`);
  for (const t of TIERS) {
    const rOut = rowRadius(t, t.rows);
    if (rOut > INNER.R - 5) bad.push(`tier ${t.tier}: the last row reaches ${rOut.toFixed(1)} ft, inside the dome wall at ${INNER.R}`);
    if (rowHeight(t, t.rows) >= innerCrownY() - 20) bad.push(`tier ${t.tier}: the last row is too near the crown`);
    const slope = (Math.atan2(t.rise, t.rowDepth) * 180) / Math.PI;
    if (slope < 22 || slope > 45) bad.push(`tier ${t.tier}: rake ${slope.toFixed(1)} degrees, expected 22 to 45 (the real one is steep, 28 to 34)`);
    if (rowHeight(t, t.portalRow) < levelY(t.level) - 6 || rowHeight(t, t.portalRow) > levelY(t.level) + 6) bad.push(`tier ${t.tier}: the portal row is not at its concourse level (${levelY(t.level)} ft)`);
  }
  if (SHELL.puckPitch < SHELL.puckPitchNominal || SHELL.puckPitch > SHELL.puckPitchNominal * 1.1) bad.push('pucks: the used pitch strays from the 8 in nominal');
  if (ATRIUM.r + 20 > skinFromR()) bad.push('atrium: wider than the building at its foot');
  if (levelY(ATRIUM.level) + ATRIUM.height > SHELL.top) bad.push('atrium: taller than the shell');
  if (SHELL.baseWallR < skinFromR() || SHELL.baseWallR > skinFromR() + 8) bad.push('base: the wall must reach the skin and sit nearly flush with it');
  if (triSide() < 65 || triSide() > 100) bad.push(`skin: triangle side ${triSide().toFixed(0)} ft, expected about 82 (65 to 100)`);
  return bad;
}

/** A one-screen summary for the PR body and the check log. */
export function specSummary(): string[] {
  const edge = screenLowerEdge();
  return [
    `shell ${SHELL.R * 2} x ${SHELL.top} ft, centre ${SHELL.centreY} ft up; skin from ${SHELL.skinFromY} ft (ring r ${skinFromR().toFixed(0)} ft); inner dome r ${INNER.R} ft, crown ${innerCrownY()} ft`,
    `skin ${Math.round(skinArea()).toLocaleString('en-US')} sq ft, pucks ${Math.round(puckCount()).toLocaleString('en-US')} (${pucksAround()} around the widest ring, ${puckRows()} from the lower edge over the top)`,
    `seats ${seatTotal().toLocaleString('en-US')} (${TIERS.map((t) => `${t.tier}: ${seatsInTier(t).toLocaleString('en-US')}`).join(', ')}), ${sectionRows()} section-rows`,
    `screen ${SCREEN.area.toLocaleString('en-US')} sq ft: R ${SCREEN.R} ft, centre ${(screenCentreY() - INNER.floorY).toFixed(0)} ft above the stage, lower edge ${edge.toFixed(0)} ft above the stage, ${SCREEN.wrapDeg} degree wrap`,
  ];
}
