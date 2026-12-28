// Works out the three golf courses beside the Strip (src/world/golfCourses.ts) and writes data/street/golf.json, which src/districts/golf.district.ts
// builds: the mapped fairways, greens, tees and bunkers, the cart paths, and where the trees, rocks, flags, carts and players stand. Nothing grows on a
// fairway, in the water, on a path or a road. Pure: the same map gives the same file; checks/unit/golf.test.mjs says when it is out of date.
//
//   node scripts/golf.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FENCE, HOUSE, PAVED } from '../src/districts/golfCenterPlan.ts';
import { PATHS, TREES } from '../src/world/golfCenterFacts.ts';
import { COURSES, TERRACE, courseAt, courseOf, inside, isCartPath } from '../src/world/golfCourses.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const GOLF = path.join(ROOT, 'data', 'street', 'golf.json');
const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const r1 = (v) => Math.round(v * 10) / 10 + 0;
const r2 = (v) => Math.round(v * 100) / 100 + 0;

/** Kinds of the tree list, as plantingKit.ts numbers them. */
const [FAN, DATE, LEAF, PINE, SHRUB] = [0, 1, 2, 4, 7];

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const toSeg = (x, z, a, b) => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
const toLine = (x, z, pts) => {
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) d = Math.min(d, toSeg(x, z, pts[i - 1], pts[i]));
  return d;
};
const area = (o) => Math.abs(o.reduce((s, p, i) => s + p[0] * o[(i + 1) % o.length][1] - o[(i + 1) % o.length][0] * p[1], 0)) / 2;
const middle = (o) => {
  let [x, z, s] = [0, 0, 0];
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const c = p[0] * q[1] - q[0] * p[1];
    x += (p[0] + q[0]) * c;
    z += (p[1] + q[1]) * c;
    s += c * 3;
  });
  return [x / s, z / s];
};
/** The way a piece runs (radians from +z toward +x): what the mower follows. */
const run = (o) => {
  const [mx, mz] = middle(o);
  let [xx, zz, xz] = [0, 0, 0];
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length];
    const w = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [x, z] = [(p[0] + q[0]) / 2 - mx, (p[1] + q[1]) / 2 - mz];
    xx += w * x * x;
    zz += w * z * z;
    xz += w * x * z;
  });
  return 0.5 * Math.atan2(2 * xz, zz - xx);
};

/** An outline without the points it can do without (nothing moves more than 30 cm; the game rounds its corners again). */
const lean = (o) => {
  const go = (i, j) => {
    let [m, k] = [0.3, -1];
    for (let q = i + 1; q < j; q++) {
      const d = toSeg(...o[q], o[i], o[j % o.length]);
      if (d > m) [m, k] = [d, q];
    }
    return k < 0 ? [o[i]] : [...go(i, k), ...go(k, j)];
  };
  const half = o.length >> 1;
  const out = [...go(0, half), ...go(half, o.length)];
  return (out.length < 3 ? o : out).map((p) => p.map(r1));
};

export function golf() {
  const areas = new Map();
  const ways = new Map();
  for (const set of ['south', 'strip']) {
    for (const f of fs.readdirSync(path.join(ROOT, 'data/osm/areas', set)).sort()) for (const a of json(`data/osm/areas/${set}/${f}`).areas ?? []) areas.set(a.id, a);
    for (const f of fs.readdirSync(path.join(ROOT, 'data/osm/chunks', set)).sort()) for (const w of json(`data/osm/chunks/${set}/${f}`).ways ?? []) if (w.k === 'road' && !ways.has(w.id)) ways.set(w.id, w);
  }
  return COURSES.map((c, n) => {
    const r = rng(1997 + n * 8);
    const bali = c.id === 'bali-hai';
    const center = c.id === 'las-vegas';
    const own = [...areas.values()].filter((a) => a.cls !== 'golf_course' && courseOf(a) === c).sort((p, q) => (p.id < q.id ? -1 : 1));
    const pieces = (test) => own.filter(test).flatMap((a) => a.polys.map((p) => ({ o: lean(p.o), ...(p.h.length ? { h: p.h.map(lean) } : {}) })));
    const golfing = (cls) => pieces((a) => a.k === 'golf' && a.cls === cls);
    const fairway = golfing('fairway').map((p) => ({ ...p, a: r2(run(p.o)) }));
    const green = golfing('green').map((p) => ({ ...p, a: r2(run(p.o)) }));
    const tee = golfing('tee').map((p) => ({ ...p, a: r2(run(p.o)) }));
    const bunker = golfing('bunker');
    const rough = [...golfing('rough'), ...pieces((a) => a.k === 'grass')];
    const rock = pieces((a) => a.k === 'scrub' || a.k === 'sand' || a.k === 'dirt');
    const on = (x, z) => inside(x, z, c.ring);
    const water = [...areas.values()].filter((a) => a.k === 'water' || /water_hazard/.test(a.cls)).flatMap((a) => a.polys.map((p) => p.o)).filter((o) => on(...middle(o)) || o.some((p) => on(...p)));
    const houses = [...areas.values()].filter((a) => a.k === 'building' || a.k === 'part' || a.k === 'parking').flatMap((a) => a.polys.map((p) => p.o)).filter((o) => o.some((p) => courseAt(...p) === c || c.ring.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 60)));
    if (bali) houses.push(TERRACE);
    if (center) houses.push(...PAVED, HOUSE);
    const paths = [...ways.values()].filter((w) => isCartPath(w) && courseAt(...w.pts[Math.floor(w.pts.length / 2)]) === c).sort((p, q) => p.id - q.id).map((w) => w.pts.map((p) => p.map(r1)));
    if (center) paths.push(...PATHS.map((l) => l.map((p) => [...p])));
    const [x0, x1] = [Math.min(...c.ring.map((p) => p[0])), Math.max(...c.ring.map((p) => p[0]))];
    const [z0, z1] = [Math.min(...c.ring.map((p) => p[1])), Math.max(...c.ring.map((p) => p[1]))];
    const roads = [...ways.values()].filter((w) => !isCartPath(w) && w.pts.some(([x, z]) => x > x0 - 60 && x < x1 + 60 && z > z0 - 60 && z < z1 + 60)).map((w) => ({ pts: w.pts, half: /motorway|primary|secondary/.test(w.cls) ? 13 : /service/.test(w.cls) ? 5.5 : 8 }));

    /** Whether something `m` metres round may stand at (x, z). */
    const ring = (o) => [...o, o[0]];
    const clear = (x, z, m, play = m) =>
      on(x, z) &&
      ![[fairway, play], [green, play + 3], [tee, play], [bunker, play * 0.6]].some(([list, d]) => list.some((p) => inside(x, z, p.o) || toLine(x, z, ring(p.o)) < d)) &&
      !water.some((o) => inside(x, z, o) || toLine(x, z, ring(o)) < m) &&
      !houses.some((o) => inside(x, z, o) || toLine(x, z, ring(o)) < m + 3) &&
      !paths.some((p) => toLine(x, z, p) < 1.3 + m) &&
      !roads.some((w) => toLine(x, z, w.pts) < w.half + m);

    const trees = [];
    const room = new Map();
    const free = (x, z, d) => {
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const p of room.get(`${Math.floor(x / 6) + i},${Math.floor(z / 6) + j}`) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < Math.min(d, p[2])) return false;
      return true;
    };
    const set = (kind, x, z, h, d) => {
      if (!free(x, z, d)) return;
      const k = `${Math.floor(x / 6)},${Math.floor(z / 6)}`;
      room.set(k, [...(room.get(k) ?? []), [x, z, d]]);
      trees.push([kind, r1(x), r1(z), r1(h)]);
    };
    const tall = (x, z) => {
      const q = r();
      if (bali) return q < 0.6 ? set(DATE, x, z, 6.5 + r() * 5, 5) : q < 0.9 ? set(FAN, x, z, 10 + r() * 7, 4) : set(LEAF, x, z, 5 + r() * 3, 6);
      return q < 0.62 ? set(PINE, x, z, 9 + r() * 7, 5.5) : q < 0.93 ? set(LEAF, x, z, 6.5 + r() * 5, 6) : set(FAN, x, z, 10 + r() * 6, 4);
    };
    // the golf center's own trees, as the aerial has them, each as tall as its crown is wide; east and north of the picture a few more of the same
    if (center) {
      const range = (x, z) => inside(x, z, FENCE) || toLine(x, z, ring(FENCE)) < 2;
      const grow = (x, z, wide) => {
        if (range(x, z) || !clear(x, z, 1, 0.4)) return;
        if (r() < 0.3) set(PINE, x, z, 6.5 + wide * 0.65, 3.2);
        else set(LEAF, x, z, 3.6 + wide * 0.5, 3.2);
      };
      for (let i = 0; i < TREES.length; i += 3) grow(TREES[i] + r() - 0.5, TREES[i + 1] + r() - 0.5, TREES[i + 2]);
      for (let x = x0; x < x1; x += 9) for (let z = z0; z < z1; z += 9) {
        const [px, pz, q, wide] = [x + r() * 8, z + r() * 8, r(), 3 + r() * 5];
        if ((px > 420 || pz < 4896) && q < 0.24) grow(px, pz, wide);
        else if (q > 0.95 && !range(px, pz) && clear(px, pz, 1, 1.5)) set(SHRUB, px, pz, 0.8 + r() * 0.6, 2);
      }
    }
    // a screen along the outline, so that no street looks straight in
    if (!center) for (let i = 0; i < c.ring.length; i++) {
      const [a, b] = [c.ring[i], c.ring[(i + 1) % c.ring.length]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 3; s < len; s += 8.5) {
        const [ux, uz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        for (const side of [-1, 1]) {
          const off = 3 + r() * 3;
          const [x, z] = [r1(a[0] + ux * (s + r() * 3) - uz * side * off), r1(a[1] + uz * (s + r() * 3) + ux * side * off)];
          if (clear(x, z, 1.5, 4)) tall(x, z);
        }
      }
    }
    // groves: where the holes leave room, in clumps; the white rock between Bali Hai's holes is thick with palms
    const lumps = Array.from({ length: 256 }, () => r());
    const lump = (x, z) => {
      const at = (i, j) => lumps[(((i * 57 + j * 131) % 256) + 256) % 256];
      const [u, v] = [x / 46, z / 46];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [p, q] = [u - i, v - j].map((t) => t * t * (3 - 2 * t));
      return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q;
    };
    if (!center) for (let x = x0; x < x1; x += 7) {
      for (let z = z0; z < z1; z += 7) {
        const [px, pz] = [r1(x + r() * 6), r1(z + r() * 6)];
        const rocky = rock.some((p) => inside(px, pz, p.o));
        const chance = rocky ? 0.42 : lump(px, pz) > 0.52 ? 0.36 : 0.05;
        if (r() < chance && clear(px, pz, 1.5, 3.5)) tall(px, pz);
        const [sx, sz] = [r1(x + r() * 7), r1(z + r() * 7)];
        if (r() < (rocky ? 0.2 : lump(sx, sz) > 0.6 ? 0.09 : 0.015) && clear(sx, sz, 1, 2.2)) set(SHRUB, sx, sz, 0.9 + r() * 0.9, 2);
      }
    }
    // stones round the water, now and then a gap, none where a path or a road crosses
    const stones = [];
    for (const o of water) {
      let s = r() * 2;
      ring(o).slice(1).forEach((b, i) => {
        const a = o[i];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (; s < len; s += 1.1 + r() * 1.7) {
          const size = 0.35 + r() ** 2 * 0.95;
          const [x, z] = [a[0] + ((b[0] - a[0]) * s) / len + (r() - 0.5) * 0.5, a[1] + ((b[1] - a[1]) * s) / len + (r() - 0.5) * 0.5];
          if (r() < 0.16 || !on(x, z) || paths.some((p) => toLine(x, z, p) < 2.6) || roads.some((w) => toLine(x, z, w.pts) < w.half) || green.some((g) => inside(x, z, g.o)) || houses.some((h) => inside(x, z, h))) continue;
          stones.push([r1(x), r1(z), r2(size), r2(r() * 6.28)]);
          if (r() < 0.1 && clear(x + 1.2, z, 0.2, 1.5)) set(SHRUB, x + 1.2, z, 1 + r() * 0.8, 1.8);
        }
        s -= len;
      });
    }
    // the cup: off the middle of the green, as it is set for the day
    const pins = green.filter((g) => area(g.o) > 60).map((g) => {
      const [mx, mz] = middle(g.o);
      for (let k = 0; k < 20; k++) {
        const [x, z] = [mx + (r() - 0.5) * 9, mz + (r() - 0.5) * 9];
        if (inside(x, z, g.o) && toLine(x, z, ring(g.o)) > 3) return [r1(x), r1(z)];
      }
      return [r1(mx), r1(mz)];
    });
    // carts: on a path's edge where there is one, else beside a tee; never two together but at the clubhouse
    const carts = [];
    const near = bali ? [-215, 3570] : center ? [120, 5215] : [860, -1050];
    const spots = (paths.length ? paths.flatMap((p) => p.slice(1).map((b, i) => [(p[i][0] + b[0]) / 2, (p[i][1] + b[1]) / 2, Math.atan2(b[0] - p[i][0], b[1] - p[i][1])])) : tee.map((t) => { const [x, z] = middle(t.o); return [x + Math.cos(t.a) * 5, z - Math.sin(t.a) * 5, t.a]; })).sort((p, q) => Math.hypot(p[0] - near[0], p[1] - near[1]) - Math.hypot(q[0] - near[0], q[1] - near[1]) || p[0] - q[0]);
    for (const [x, z, yaw] of spots) {
      if (carts.length >= 7) break;
      const [u, v] = paths.length ? [x + Math.cos(yaw) * 2.2, z - Math.sin(yaw) * 2.2] : [x, z];
      if (carts.some((q) => Math.hypot(q[0] - u, q[1] - v) < (carts.length < 3 ? 6 : 90)) || water.some((o) => inside(u, v, o) || toLine(u, v, ring(o)) < 2.5) || !free(u, v, 3) || houses.some((o) => inside(u, v, o) || toLine(u, v, ring(o)) < 2) || roads.some((w) => toLine(u, v, w.pts) < w.half + 1.5)) continue;
      carts.push([r1(u), r1(v), r2(yaw)]);
    }
    // three groups at play, on the greens nearest the street side
    const players = [];
    const seen = [...pins].sort((p, q) => Math.hypot(p[0] - near[0], p[1] - near[1]) - Math.hypot(q[0] - near[0], q[1] - near[1]));
    for (const [i, [x, z]] of seen.slice(0, 5).entries()) for (let k = 0; k < 2 + (i % 2); k++) {
      const a = 1 + k * 2 + i;
      players.push([r1(x + Math.cos(a) * (2 + k)), r1(z + Math.sin(a) * (2 + k)), r2(Math.atan2(-Math.cos(a), -Math.sin(a)))]);
    }
    return { id: c.id, fairway, green, tee, bunker, rough, rock, paths, trees, stones, pins, carts, players };
  });
}

/** One course piece a line: a change of the map shows where. */
export const golfText = (courses) => `[\n${courses.map((c) => `{\n${Object.entries(c).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}`).join(',\n')}\n]\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const made = golf();
  const text = golfText(made);
  for (const c of made) console.log(c.id, Object.entries(c).slice(1).map(([k, v]) => `${k} ${v.length}`).join(', '), '| trees by kind', JSON.stringify(c.trees.reduce((m, [k]) => ({ ...m, [k]: (m[k] ?? 0) + 1 }), {})));
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(GOLF, 'utf8').replace(/\r\n/g, '\n') !== text) throw new Error('data/street/golf.json is out of date: node scripts/golf.mjs');
  } else fs.writeFileSync(GOLF, text);
  console.log(`${Math.round(text.length / 1024)} KB`);
}
