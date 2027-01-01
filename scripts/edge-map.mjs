// Everything the true-size map draws, as one picture of 2 m squares (scripts/metro-map.mjs builds the valley round it). Which district draws what,
// and from which part of the data, is as the districts have it: a road that a tile leaves out is not in the picture either.
import fs from 'node:fs';
import { centroid, groundLook } from '../src/world/buildingGen.ts';
import { pavedLines, streetLines } from '../src/world/roadgen/build.ts';
import { ADDED_LAWNS, ADDED_LOTS } from '../src/districts/addedLots.ts';
import { EAST_BLOCKS, GROUND_TILES, ROAD_TILES as AIRPORT_TILES, flatRoads, inBox } from '../src/districts/airportPlan.ts';
import { BUILDING_TILES, ROAD_TILES as DOWNTOWN_TILES } from '../src/districts/downtownPlan.ts';
import { SOUTH_BOX, SOUTH_TILES, southRoads } from '../src/districts/southPlan.ts';
import { onHandGround } from '../src/districts/handGround.ts';
import { ownsGround } from '../src/districts/heroIds.ts';
import { byHand } from '../src/districts/landmarkSolids.ts';
import { LOST_GROUND } from '../src/districts/lostGround.ts';
import { FAR_WEST_X, localChunks, oneOwner, stripTiles } from '../src/districts/stripTiles.ts';

/** Metres to a square, and the picture's corners. */
export const CELL = 2;
export const AREA = [-2700, -7700, 5700, 7760];

export class Grid {
  constructor([x0, z0, x1, z1] = AREA, cell = CELL) {
    Object.assign(this, { x0, z0, cell, w: Math.round((x1 - x0) / cell), h: Math.round((z1 - z0) / cell) });
    this.d = new Uint8Array(this.w * this.h);
  }
  at(x, z) {
    const [i, j] = [Math.floor((x - this.x0) / this.cell), Math.floor((z - this.z0) / this.cell)];
    return i < 0 || j < 0 || i >= this.w || j >= this.h ? 0 : this.d[j * this.w + i];
  }
  /** Marks every square whose middle is within `r` of the line, inside `box` when there is one. */
  line(ax, az, bx, bz, r, v = 1, box = null) {
    const [dx, dz] = [bx - ax, bz - az];
    const l2 = dx * dx + dz * dz || 1;
    const c = this.cell;
    const [lx, hx, lz, hz] = [Math.max(Math.min(ax, bx) - r, box?.x0 ?? -Infinity), Math.min(Math.max(ax, bx) + r, box?.x1 ?? Infinity), Math.max(Math.min(az, bz) - r, box?.z0 ?? -Infinity), Math.min(Math.max(az, bz) + r, box?.z1 ?? Infinity)];
    for (let j = Math.max(0, Math.floor((lz - this.z0) / c)); j < this.h && this.z0 + j * c < hz; j++) {
      const z = this.z0 + (j + 0.5) * c;
      for (let i = Math.max(0, Math.floor((lx - this.x0) / c)); i < this.w && this.x0 + i * c < hx; i++) {
        const x = this.x0 + (i + 0.5) * c;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 <= r * r) this.d[j * this.w + i] = v;
      }
    }
  }
  /** The inside of a ring, and `r` round it. */
  ring(o, r = 0, v = 1) {
    const c = this.cell;
    const zs = o.map((p) => p[1]);
    for (let j = Math.max(0, Math.floor((Math.min(...zs) - this.z0) / c)); j < this.h && this.z0 + j * c < Math.max(...zs); j++) {
      const z = this.z0 + (j + 0.5) * c;
      const xs = [];
      for (let i = 0; i < o.length; i++) {
        const [ax, az] = o[i];
        const [bx, bz] = o[(i + 1) % o.length];
        if (az > z !== bz > z) xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.round((xs[k] - this.x0) / c)); i < this.w && this.x0 + (i + 0.5) * c < xs[k + 1]; i++) this.d[j * this.w + i] = v;
    }
    if (r > 0) for (let i = 0; i < o.length; i++) this.line(...o[i], ...o[(i + 1) % o.length], r, v);
  }
}

const read = (dir) => fs.readdirSync(dir).filter((f) => /^e.*json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')));
const chunks = (d) => read(`data/osm/chunks/${d}`);
const areasOf = (d) => read(`data/osm/areas/${d}`).flatMap((c) => c.areas ?? []);
export const AIRFIELD = JSON.parse(fs.readFileSync('data/osm/airport.json', 'utf8')).boundary;

const [south, strip, strat, downtown] = ['south', 'strip', 'strat', 'downtown'].map(chunks);
/** The streets along the border that those four do not have (scripts/metro-map.mjs writes them, and reads this file for the rest). */
const SEAM = fs.existsSync('data/street/seam.json') ? [JSON.parse(fs.readFileSync('data/street/seam.json', 'utf8'))] : [];
const S1 = [2300, 3165, 4030, 4895].map((z0, i) => ({ id: `s1-${i + 1}`, x0: -460, x1: 440, z0, z1: [3165, 4030, 4895, 5700][i] }));
/** Town Square's own streets: no freeway and no bridge among them (s2TownSquare.district.ts). */
const S2 = { id: 's2', x0: -690, x1: -460, z0: 4860, z1: 5760 };
const S2_EAST = { id: 's2-east', x0: -460, x1: 100, z0: 5700, z1: 5760 };

const stripSets = [...oneOwner(oneOwner(south, strip), strat), ...SEAM];
const southSets = southRoads([...south, ...SEAM]);
const airportSets = flatRoads([...oneOwner(south, strip), ...SEAM], AIRFIELD);
/** Every road tile: its box, and the ways it reads. */
export const ROAD_TILES = [
  ...stripTiles(2300).map((t) => ({ ...t, sets: stripSets })),
  ...S1.map((t) => ({ ...t, sets: south })),
  { ...S2, sets: south.map((c) => ({ ...c, ways: c.ways.filter((w) => !w.cls.startsWith('motorway') && !w.tags.bridge) })) },
  ...AIRPORT_TILES.map((t) => ({ ...t, sets: airportSets })),
  ...SOUTH_TILES.map((t) => ({ ...t, sets: southSets })),
  ...DOWNTOWN_TILES.map((t) => ({ ...t, sets: [...oneOwner(strat, downtown), ...SEAM] })),
];
export const S2_EAST_BOX = S2_EAST;
/** All the ways of the four downloads. */
export const CHUNKS = oneOwner(oneOwner(oneOwner(south, strip), strat), downtown);
export const WAYS = [...CHUNKS, ...SEAM].flatMap((c) => c.ways);
export const onRoadTile = (x, z) => ROAD_TILES.some((t) => x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1);

/** East of the Strip's blocks the map has every building from here south; north of it only the streets. */
export const TOWN_FROM_Z = 395;
const laid = [
  { x0: FAR_WEST_X.north, x1: 1950, z0: -4500, z1: -900 }, { x0: FAR_WEST_X.north, x1: 1300, z0: -900, z1: 660 }, { x0: FAR_WEST_X.south, x1: 1300, z0: 660, z1: 3150 },
  { x0: FAR_WEST_X.south, x1: 440, z0: 3150, z1: 5700 }, ...Object.values(EAST_BLOCKS), ...BUILDING_TILES, S2, S2_EAST, SOUTH_BOX,
  // the town beside the university and east of Maryland Parkway (airport.district.ts builds it, as far north as the map's buildings go)
  { x0: 2200, x1: 4900, z0: TOWN_FROM_Z, z1: 1450 },
];
/** Whether some district of the hand-built map would build what stands at (x, z), if its data had it. */
const reached = (x, z) => laid.some((t) => inBox(t, x, z)) || (x >= 440 && x < 4900 && z >= 1450 && z < 7200) || GROUND_TILES.some((t) => inBox(t, x, z));

/** Whether the hand-built map has the ground at (x, z): all else is the valley's. */
export const onGround = onHandGround;

/** The areas somebody lays or builds. */
export const AREAS = [...new Map(['south', 'strip', 'strat', 'downtown'].flatMap(areasOf).map((a) => [a.id, a])).values(), ...ADDED_LOTS, ...ADDED_LAWNS, ...LOST_GROUND]
  .filter((a) => (a.k === 'building' || groundLook(a)) && reached(...centroid(a.polys[0].o)));

/** Each tile's roads as straight pieces [ax, az, bx, bz, half width], its streets as [.., way id, height]. */
const roadsAt = new Map();
export function roadsOf(tile) {
  if (!roadsAt.has(tile)) roadsAt.set(tile, readRoads(tile));
  return roadsAt.get(tile);
}
function readRoads(tile) {
  const sets = [{ id: 'south', chunks: localChunks(tile, tile.sets) }];
  const box = [tile.x0, tile.z0, tile.x1, tile.z1];
  return { paved: pavedLines(sets, box), streets: streetLines(sets, box), rails: tile.sets.flatMap((c) => c.ways).filter((w) => w.k === 'rail') };
}

/**
 * The picture: 1 where a street, a drive, a lot, a building or the airfield is, with its walk and a yard's width round it. `room`: how far (m) behind a
 * street's edge its own ground goes; `yard`: the same for buildings and lots.
 */
export function drawMap({ room = 4.6, yard = 4 } = {}) {
  const g = new Grid();
  const lines = [];
  for (const t of ROAD_TILES) {
    const r = roadsOf(t);
    for (const [ax, az, bx, bz, half] of r.paved) g.line(ax, az, bx, bz, half + 1, 1);
    for (const [ax, az, bx, bz, half] of r.streets) g.line(ax, az, bx, bz, half + room, 1);
    lines.push({ tile: t, ...r });
  }
  for (const a of AREAS) for (const p of a.polys) g.ring(p.o, a.k === 'building' ? (ownsGround(a.id) ? 20 : yard) : 2);
  g.ring(AIRFIELD, 5);
  for (const s of byHand()) g.line(s.x, s.z, s.x, s.z, 5);
  return { grid: g, lines };
}
