// The asphalt of the true-size map, from the road generator's own polygons (carriageways, shoulders, curb returns: not lane middles, so turn
// pockets, junction mouths and the pavement where carriageways split count too) and only where it is the top surface: a median, walk or curb
// drawn over it is not asphalt. And what stands or is drawn on it.
import fs from 'node:fs';
import { buildDistrict } from '../../../src/world/roadGen.ts';
import { localChunks, oneOwner, stripTiles } from '../../../src/districts/stripTiles.ts';
import { carriageway, clipAcross } from '../../../src/districts/stripClip.ts';
import { ROAD_TILES } from '../../../src/districts/downtownPlan.ts';
import { SOUTH_TILES, southRoads } from '../../../src/districts/southPlan.ts';
import { ROAD_TILES as EAST_TILES } from '../../../src/districts/airportPlan.ts';

const read = (area, keep = () => true) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => /^e.*\.json$/.test(f) && keep(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
/** S1's southern edge (the strip tiles start there) and its four districts, as s1Boulevard.district.ts cuts them. */
const S1_Z = [2300, 3165, 4030, 4895, 5700];
const CELL = 4;

/** The Boulevard's roads past the Beltway (southRoads.district.ts), those that touch a box. */
const southOf = (x0, x1, z0, z1) => {
  const near = SOUTH_TILES.filter((t) => t.x1 > x0 && t.x0 < x1 && t.z1 > z0 && t.z0 < z1);
  const sets = near.length ? southRoads(read('south', (f) => /^e(-0[12]|\+0[01])_n-0[1234]\.json$/.test(f))) : [];
  return near.map((t) => clipAcross(buildDistrict({ id: t.id, sets: [{ id: 'south', chunks: localChunks(t, sets) }], cut: [t.x0, t.z0, t.x1, t.z1], ground: { y: () => 0 }, origin: { x: 0, z: 0 } })));
};

/** Every road the true-size map draws: the Strip's tiles, S1's four districts, Town Square's streets and the Boulevard past the Beltway. */
function roadDistricts() {
  const sets = oneOwner(oneOwner(read('south'), read('strip')), read('strat'));
  const s1 = read('south', (f) => /^e(-01|\+00)_n(-02|-01|\+00)\.json$/.test(f));
  const make = (id, chunks, cut) => buildDistrict({ id, sets: [{ id: 'south', chunks }], cut, ground: { y: () => 0 }, origin: { x: 0, z: 0 } });
  return [
    // the Strip's tiles and S1's districts cut their walks and medians off the carriageways before drawing them (stripClip.ts); Town Square does not
    ...stripTiles(S1_Z[0]).map((t) => clipAcross(make(t.id, localChunks(t, sets), [t.x0, t.z0, t.x1, t.z1]))),
    ...S1_Z.slice(1).map((z1, i) => clipAcross(make(`s1-${i}`, s1, [-460, S1_Z[i], 440, z1]))),
    make('s2', s1, [-690, 4860, -460, 5760]),
    ...southOf(-Infinity, Infinity, -Infinity, Infinity),
  ];
}

/** The road tiles that touch a box, the Strip's and downtown's, as the game draws them: for a check of one small place. */
export function roadsIn(x0, x1, z0, z1) {
  const sets = oneOwner(oneOwner(oneOwner(read('south'), read('strip')), read('strat')), read('downtown'));
  return [...stripTiles(S1_Z[0]), ...ROAD_TILES].filter((t) => t.x1 > x0 && t.x0 < x1 && t.z1 > z0 && t.z0 < z1)
    .map((t) => clipAcross(buildDistrict({ id: t.id, sets: [{ id: 'south', chunks: localChunks(t, sets) }], cut: [t.x0, t.z0, t.x1, t.z1], ground: { y: () => 0 }, origin: { x: 0, z: 0 } }))).concat(southOf(x0, x1, z0, z1));
}

/** The road tiles east of the Strip's (Paradise Road, Harmon, Flamingo, UNLV and on: airportRoads.district.ts) that touch a box. `pavement()` alone knows nothing
 * of them: a check of a place out there passes these to it. (Streets on the ground only: the airport's own roads and tunnels are not looked after here.) */
export function eastRoadsIn(x0, x1, z0, z1) {
  const sets = oneOwner(read('south'), read('strip'));
  return EAST_TILES.filter((t) => t.x1 > x0 && t.x0 < x1 && t.z1 > z0 && t.z0 < z1)
    .map((t) => clipAcross(buildDistrict({ id: t.id, sets: [{ id: 'south', chunks: localChunks(t, sets) }], cut: [t.x0, t.z0, t.x1, t.z1], ground: { y: () => 0 }, origin: { x: 0, z: 0 } })));
}

/** Triangles of the parts `take` accepts, filed in squares; `at(x, z)` gives their heights at a point. */
export function surface(districts, take) {
  const cells = new Map();
  for (const d of districts) {
    for (const p of d.parts) {
      if (!take(p.material)) continue;
      const v = p.positions;
      for (let n = 0; n + 2 < p.indices.length; n += 3) {
        const t = [0, 1, 2].flatMap((c) => { const i = p.indices[n + c] * 3; return [v[i], v[i + 1], v[i + 2]]; });
        for (let i = Math.floor(Math.min(t[0], t[3], t[6]) / CELL); i <= Math.floor(Math.max(t[0], t[3], t[6]) / CELL); i++) {
          for (let j = Math.floor(Math.min(t[2], t[5], t[8]) / CELL); j <= Math.floor(Math.max(t[2], t[5], t[8]) / CELL); j++) {
            const key = i * 100_000 + j;
            const list = cells.get(key);
            if (list) list.push(t);
            else cells.set(key, [t]);
          }
        }
      }
    }
  }
  return (x, z) => {
    const out = [];
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of cells.get(Math.floor(x / CELL) * 100_000 + Math.floor(z / CELL)) ?? []) {
      const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(area) < 1e-9) continue;
      const a = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area;
      const b = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area;
      if (a >= 0 && b >= 0 && a + b <= 1) out.push(a * ay + b * by + (1 - a - b) * cy);
    }
    return out;
  };
}

/** `at(x, z)`: the heights at which there is bare asphalt at that point (empty where there is none), on every road or on those given. */
export function pavement(roads = roadDistricts()) {
  // (not 'deck': a bridge's whole slab, its walks included; its lanes are road and shoulder parts of their own)
  const asphalt = surface(roads, (m) => carriageway(m) && m !== 'deck');
  const raised = surface(roads, (m) => m === 'median' || m === 'sidewalk' || m === 'curb');
  return (x, z) => {
    const found = asphalt(x, z);
    if (!found.length) return found;
    const over = raised(x, z);
    return found.filter((y) => !over.some((top) => top > y - 0.05 && top < y + 0.6));
  };
}

/** A curb's width: a post, a trunk or a rail keeps this much clear of the pavement. */
export const CURB_CLEAR = 0.15;
/** What a car or a cat runs into: from just over a curb to a car's roof. */
const LOW = 0.25;
const HIGH = 2;
/** Anything wider than this is a wall or a building, not street furniture. */
const SMALL = 2.5;

export function kindOf(c) {
  const w = Math.max(c.maxX - c.minX, c.maxZ - c.minZ);
  const h = c.topY - c.minY;
  const near = (a, b) => Math.abs(a - b) < 0.011;
  if (near(w, 0.6) && h > 6) return 'palm';
  if ((near(w, 0.34) || near(w, 0.3)) && h > 5) return 'lamp post';
  if (near(w, 0.25) && h > 3) return 'signal';
  if (near(w, 0.3) && near(h, 2.6)) return 'crossing gate';
  if (near(w, 0.26) && near(h, 1)) return 'bollard';
  if (near(h, 1.1)) return 'rail';
  if (near(w, 0.36) && near(h, 9.1)) return 'car park lamp';
  return near(h, 4.5) ? 'wall end' : 'other post';
}

/** Whether pavement at a height a car or a cat meets comes within `reach` of (x, z), for a thing from minY to topY. */
function reaches(at, c, x, z, reach) {
  const hit = (px, pz) => at(px, pz).some((y) => c.minY < y + HIGH && c.topY > y + LOW);
  if (hit(x, z)) return true;
  for (let ring = 1; ring <= 2; ring++) {
    for (let k = 0; k < 16; k++) if (hit(x + (Math.cos((k * Math.PI) / 8) * reach * ring) / 2, z + (Math.sin((k * Math.PI) / 8) * reach * ring) / 2)) return true;
  }
  return false;
}

/** The solids of every district that stand on the pavement, a curb's clearance counted: `{ kind, id, x, z, w, d, h }`. A post is taken as round. */
export function solidsOnPavement(districts, at) {
  const found = [];
  for (const [id, list] of districts) {
    for (const c of list) {
      const w = c.maxX - c.minX;
      const d = c.maxZ - c.minZ;
      if (Math.max(w, d) > SMALL) continue;
      // a square footprint is a post; a long one (a wall end, a bench) is walked along its length
      const reach = Math.min(w, d) / 2 + CURB_CLEAR;
      const n = Math.max(0, Math.ceil((Math.max(w, d) - Math.min(w, d)) / 0.3));
      let on = false;
      for (let i = 0; i <= n && !on; i++) {
        const f = n ? i / n : 0.5;
        const x = w >= d ? c.minX + Math.min(w, d) / 2 + (w - Math.min(w, d)) * f : (c.minX + c.maxX) / 2;
        const z = w >= d ? (c.minZ + c.maxZ) / 2 : c.minZ + Math.min(w, d) / 2 + (d - Math.min(w, d)) * f;
        on = reaches(at, c, x, z, reach - 0.01);
      }
      const [x, z] = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
      if (on) found.push({ kind: kindOf(c), id, x, z, onAsphalt: reaches(at, c, x, z, 0), w: +w.toFixed(2), d: +d.toFixed(2), h: +(c.topY - c.minY).toFixed(2) });
    }
  }
  return found;
}

/** What the districts draw over the pavement (shrubs, sign posts and anything else with no solid), as patches of joined square metres: `{ id, x, z, size }`. */
export function drawnOnPavement(districts, at) {
  const { THREE, builders } = districts;
  const v = new THREE.Vector3();
  const found = [];
  for (const [id, b] of builders) {
    const squares = new Set();
    b.mount.updateMatrixWorld(true);
    b.mount.traverse((o) => {
      // (a light's pool or cone is see-through, not a thing)
      if (!o.isMesh || o.userData.road || o.name.startsWith('road:') || [o.material].flat().every((m) => m.transparent) || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position;
      const idx = o.geometry.index;
      const n = idx ? idx.count : pos.count;
      const places = o.isInstancedMesh ? Array.from({ length: o.count }, (_, i) => { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); return m.premultiply(o.matrixWorld); }) : [o.matrixWorld];
      for (const m of places) {
        if (m.determinant() === 0) continue;
        for (let t = 0; t + 2 < n; t += 3) {
          const [p, q, r] = [0, 1, 2].map((k) => v.fromBufferAttribute(pos, idx ? idx.getX(t + k) : t + k).applyMatrix4(m).toArray());
          if (Math.max(p[1], q[1], r[1]) < LOW || Math.min(p[1], q[1], r[1]) > 12) continue;
          const edge = Math.max(Math.hypot(q[0] - p[0], q[2] - p[2], q[1] - p[1]), Math.hypot(r[0] - p[0], r[2] - p[2], r[1] - p[1]));
          const steps = Math.min(120, Math.max(1, Math.ceil(edge / 0.4)));
          for (let i = 0; i <= steps; i++) {
            for (let j = 0; i + j <= steps; j++) {
              const [a, c] = [i / steps, j / steps];
              const x = p[0] + (q[0] - p[0]) * a + (r[0] - p[0]) * c;
              const y = p[1] + (q[1] - p[1]) * a + (r[1] - p[1]) * c;
              const z = p[2] + (q[2] - p[2]) * a + (r[2] - p[2]) * c;
              const key = `${Math.floor(x)},${Math.floor(z)}`;
              if (!squares.has(key) && at(x, z).some((road) => y >= road + LOW && y <= road + HIGH)) squares.add(key);
            }
          }
        }
      }
    });
    while (squares.size) {
      const patch = [squares.values().next().value];
      squares.delete(patch[0]);
      for (let i = 0; i < patch.length; i++) {
        const [x, z] = patch[i].split(',').map(Number);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (squares.delete(`${x + dx},${z + dz}`)) patch.push(`${x + dx},${z + dz}`);
      }
      const [x, z] = patch[0].split(',').map(Number);
      found.push({ id, x: x + 0.5, z: z + 0.5, size: patch.length });
    }
  }
  return found;
}
