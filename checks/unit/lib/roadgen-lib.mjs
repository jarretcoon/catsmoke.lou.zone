// Shared helpers of the road generator's unit tests (S0 PR 1). Not a test file itself (the runner only takes *.test.mjs).
// Everything here is offline and pure: the fixture is committed, the synthetic ways are built in memory.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDistrict, dumpDistrict } from '../../../src/world/roadGen.ts';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const FIXTURE = path.join(ROOT, 'checks', 'unit', 'fixtures', 'osm-mini');
export const FLAT = { y: () => 0 };
export const sha = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
export { buildDistrict, dumpDistrict };

/** The fixture district origin: a fixed point so the golden hash does not depend on anything else. */
export const FIXTURE_ORIGIN = { x: 1500, z: 4500 };

export function readChunkDir(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json').sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
}

export const fixtureChunks = () => readChunkDir(path.join(FIXTURE, 'chunks', 'mini'));

export function fixtureDistrict(extra = {}) {
  return buildDistrict({ id: 'osm-mini', sets: [{ id: 'osm-mini', chunks: fixtureChunks() }], ground: FLAT, origin: FIXTURE_ORIGIN, seed: 0, ...extra });
}

/** A way record as the OSM tool writes it. Node ids default to id * 1000 + index. */
export function way(id, pts, tags = {}, cls = 'primary', k = 'road', nodes = undefined) {
  return { id, k, cls, tags, nodes: nodes ?? pts.map((_, i) => id * 1000 + i), pts: pts.map((p) => [p[0], p[1]]) };
}

export const chunkOf = (ways, nodes = []) => ({ _license: '', _source: null, cell: { e: 0, n: 0, miles: 1 }, bounds: [0, 0, 0, 0], ways, nodes });

/** Builds an in-memory district from synthetic ways. */
export function synth(ways, { nodes = [], ground = FLAT, origin = { x: 0, z: 0 }, seed = 0, cut = undefined } = {}) {
  return buildDistrict({ id: 'synth', sets: [{ id: 'synth', chunks: [chunkOf(ways, nodes)] }], ground, origin, seed, cut });
}

/** A hash of the geometry (and, with dressing, the seeded arrays) of a district. */
export const hashOf = (d, dressing = true) => sha(dumpDistrict(d, { dressing }));

/** Deterministic shuffle (an LCG, so the tests never touch Math.random). */
export function shuffled(arr, seed) {
  const a = [...arr];
  let s = seed >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Runs fn with every source of time and randomness made to throw, then puts them back. fn must be synchronous. */
export function poisoned(fn) {
  const boom = (what) => () => {
    throw new Error(`the district build used ${what}`);
  };
  const savedDate = globalThis.Date;
  const savedRandom = Math.random;
  const patch = (obj, key, value) => {
    const own = Object.getOwnPropertyDescriptor(obj, key);
    Object.defineProperty(obj, key, { value, configurable: true, writable: true });
    return () => (own ? Object.defineProperty(obj, key, own) : delete obj[key]);
  };
  const undo = [];
  try {
    Math.random = boom('Math.random');
    undo.push(patch(Date, 'now', boom('Date.now')));
    undo.push(patch(globalThis, 'Date', function PoisonedDate() { throw new Error('the district build used new Date'); }));
    undo.push(patch(performance, 'now', boom('performance.now')));
    if (globalThis.crypto) undo.push(patch(globalThis.crypto, 'getRandomValues', boom('crypto.getRandomValues')));
    return fn();
  } finally {
    for (const u of undo.reverse()) u();
    globalThis.Date = savedDate;
    Math.random = savedRandom;
  }
}

/** World coordinates of every vertex of a part (double add of the district origin). */
export function* vertices(d, part) {
  const p = part.positions;
  for (let i = 0; i < p.length; i += 3) yield [p[i] + d.origin.x, p[i + 1], p[i + 2] + d.origin.z];
}

export const partsOf = (d, test) => d.parts.filter((p) => test(p));
export const roadParts = (d, entity) => d.parts.filter((p) => p.entity === entity && p.material.startsWith('road/'));

/** The centre line of an entity as [x, y, z] (world x/z, height). */
export const centreOf = (d, id) => d.entities.find((e) => e.id === id)?.centre;

/** Height of a polyline [x,y,z][] at the point (x, z) nearest the segment it crosses; null when (x, z) is not on it (within 0.5 m). */
export function heightAt(centre, x, z, tol = 0.5) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < centre.length - 1; i++) {
    const [ax, ay, az] = centre[i];
    const [bx, by, bz] = centre[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const dd = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (dd < bestD) {
      bestD = dd;
      best = ay + (by - ay) * t;
    }
  }
  return bestD <= tol ? best : null;
}

/** Crossings of two polylines in plan: [x, z] of every segment pair that intersects. */
export function crossings(a, b) {
  const out = [];
  for (let i = 0; i < a.length - 1; i++) {
    for (let j = 0; j < b.length - 1; j++) {
      const [p, q, r, s] = [a[i], a[i + 1], b[j], b[j + 1]];
      const d1x = q[0] - p[0], d1z = q[2] - p[2], d2x = s[0] - r[0], d2z = s[2] - r[2];
      const den = d1x * d2z - d1z * d2x;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((r[0] - p[0]) * d2z - (r[2] - p[2]) * d2x) / den;
      const u = ((r[0] - p[0]) * d1z - (r[2] - p[2]) * d1x) / den;
      if (t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6) out.push([p[0] + d1x * t, p[2] + d1z * t]);
    }
  }
  return out;
}

/** Vertex count of everything a way's entity owns (road parts, parapets, piers and abutments), and its centre-line length. */
export function budgetOf(d) {
  const byPrim = new Map();
  const wayEntities = d.entities.filter((e) => e.role === 'road' || e.role === 'rail');
  for (const e of wayEntities) {
    let verts = 0;
    for (const p of d.parts) if (p.entity === e.id || p.entity.startsWith(`${e.id}/`)) verts += p.positions.length / 3;
    const cur = byPrim.get(e.prim) ?? { verts: 0, metres: 0, ways: 0 };
    cur.verts += verts;
    cur.metres += e.length;
    cur.ways++;
    byPrim.set(e.prim, cur);
  }
  return byPrim;
}
