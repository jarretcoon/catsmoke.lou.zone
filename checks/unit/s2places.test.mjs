// S2-B (named places and their signs): which real footprint each place stands in, that every sign hangs flush on a wall of its own building facing out, that all signs of a
// district share ONE small picture, and that the places the look rule says to leave alone (Saks Off 5th: closed) have no sign. Pure data in; a recording stand-in for the canvas.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { inRing, lookOf, rng } from '../../src/world/buildingGen.ts';
import { townSquareStyle, streetWays, streetTrees, FRONT_STREETS, SIGN_CLEAR_M, tileOf } from '../../src/districts/s2Frontage.ts';
import { MODERN_PREFIX, PLACES, PLACE_LOOKS, POPSTROKE_COURSE, TRACED_AREAS, isHotelShop, outerOf, pickEdge, placeLook, placeSigns, signFronts, withTraced } from '../../src/districts/s2Places.ts';
import { ATLAS_COLS, CELL_H, CELL_W, artsOf, atlasSize, cellUV, paintArt, plantSigns } from '../../src/districts/s2Signs.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (dir) => {
  const d = path.join(ROOT, 'data', 'osm', dir, 'south');
  return ['e-01_n-01', 'e-01_n-02', 'e+00_n-01', 'e+00_n-02'].map((c) => JSON.parse(fs.readFileSync(path.join(d, `${c}.json`), 'utf8')));
};
const roadChunks = read('chunks');
const areasChunks = read('areas');
const osmAreas = areasChunks.flatMap((c) => c.areas);
const all = withTraced(osmAreas);
const byId = new Map(all.map((a) => [a.id, a]));
const streets = streetWays(roadChunks, FRONT_STREETS).map((w) => w.pts);

/** Distance from (x, z) to the nearest point of a ring (0 inside). */
function ringDistance(ring, x, z) {
  if (inRing([x, z], ring)) return 0;
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}

/** A recording stand-in for a 2D context: remembers every colour and every call; measureText is a fixed 50 px so the fitting maths runs. */
function recorder() {
  const calls = [];
  const colours = [];
  const ctx = new Proxy(
    {},
    {
      get: (t, k) => (k in t ? t[k] : (...a) => (calls.push([k, a]), k === 'measureText' ? { width: 50 } : undefined)),
      set: (t, k, v) => {
        t[k] = v;
        if (k === 'fillStyle' || k === 'strokeStyle') colours.push(String(v));
        return true;
      },
    },
  );
  return { ctx, calls, colours };
}

test('S2B-1 every place stands in a footprint that exists, and its own point is inside it or within 14 m', () => {
  for (const p of PLACES) {
    const a = byId.get(p.way);
    assert.ok(a, `${p.id}: footprint ${p.way} is in the data`);
    assert.ok(p.src.length > 8, `${p.id}: says where its position comes from`);
    const d = ringDistance(outerOf(a), p.x, p.z);
    assert.ok(d <= 14, `${p.id} (${p.way}): point is ${d.toFixed(1)} m from the footprint`);
  }
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length, 'unique ids');
  assert.ok(PLACES.length >= 12);
});

test('S2B-2 the traced footprints are in the S2 box, are the only ones added, and do not overlap an OSM building', () => {
  assert.equal(TRACED_AREAS.length, 1, 'Element is the one hotel OpenStreetMap lacks');
  const extra = withTraced([]).map((a) => a.id).sort();
  assert.deepEqual(extra, ['traced/element', 'traced/popstroke', 'traced/popstroke-course']);
  const osmBuildings = osmAreas.filter((a) => a.k === 'building');
  for (const id of ['traced/element', 'traced/popstroke']) {
    const ring = outerOf(byId.get(id));
    for (const [x, z] of ring) assert.ok(x > -690 && x < 100 && z > 4860 && z < 5760, `${id} vertex in the site`);
    const mx = ring.reduce((s, q) => s + q[0], 0) / ring.length;
    const mz = ring.reduce((s, q) => s + q[1], 0) / ring.length;
    for (const b of osmBuildings) assert.ok(!b.polys.some((q) => inRing([mx, mz], q.o)) || b.id === 'way/1316169081', `${id}'s middle is not inside ${b.id}`);
  }
  assert.ok(POPSTROKE_COURSE.every(([x, z]) => x > -410 && x < -340 && z > 5380 && z < 5445), 'the course is east of the clubhouse strip');
});

test('S2B-3 every sign hangs flush on a wall of its own footprint, facing out, no wider than the wall, at a believable height', () => {
  const signs = placeSigns(all, PLACES, streets);
  assert.equal(signs.length, PLACES.length, 'a sign for every place');
  for (const s of signs) {
    const p = PLACES.find((q) => q.id === s.id);
    const ring = outerOf(byId.get(p.way));
    const flush = [s.x - s.nx * 0.12, s.z - s.nz * 0.12];
    assert.ok(ringDistance(ring, flush[0], flush[1]) < 0.35, `${s.id}: on the wall (${ringDistance(ring, flush[0], flush[1]).toFixed(2)} m off)`);
    assert.ok(!inRing([s.x + s.nx * 1.5, s.z + s.nz * 1.5], ring), `${s.id}: 1.5 m out is outside the building`);
    assert.ok(Math.abs(Math.hypot(s.nx, s.nz) - 1) < 1e-6, 'unit normal');
    assert.ok(s.w >= 1.5 && s.w <= p.w + 1e-9 && s.h <= p.h + 1e-9, `${s.id}: size ${s.w.toFixed(1)} x ${s.h.toFixed(2)}`);
    assert.ok(s.y >= 3 && s.y + s.h <= 16, `${s.id}: height ${s.y}`);
  }
  assert.deepEqual(placeSigns(all, PLACES, streets), signs, 'deterministic');
});

test('S2B-4 a sign never lands on a short jog of the outline: the wall is at least as long as the sign needs', () => {
  const need = (p) => p.w + 1.6;
  for (const p of PLACES) {
    const ring = outerOf(byId.get(p.way));
    const long = ring.some((q, i) => Math.hypot(ring[(i + 1) % ring.length][0] - q[0], ring[(i + 1) % ring.length][1] - q[1]) >= need(p));
    if (!long) continue;
    const pick = pickEdge(ring, p.x, p.z, p.face, streets, need(p));
    assert.ok(pick && pick.e.len >= need(p) - 1e-9, `${p.id}: wall of ${pick?.e.len.toFixed(1)} m for a sign that needs ${need(p).toFixed(1)}`);
  }
});

test('S2B-5 no place is Saks Off 5th (closed, no sign) and the look rule\'s closed place keeps its wall blank', () => {
  assert.ok(!PLACES.some((p) => /saks/i.test(p.name) || p.way === 'way/172739683'), 'no sign on the closed Saks');
  const saks = PLACE_LOOKS['way/172739683'];
  assert.ok(saks && saks.lit === 0 && saks.modern, 'Saks: a plain closed box, nothing lit');
});

test('S2B-6 the style: a hotel-tagged shop is a retail pad, the modern places skip the Mediterranean kit, the Spanish ones keep it', () => {
  const style = townSquareStyle([]);
  const sleep = byId.get('way/1390842060');
  assert.ok(sleep && isHotelShop(sleep), 'Sleep Number is a shop mapped as a hotel');
  const base = lookOf(sleep, 350, 1.5, () => 0.5);
  assert.equal(base.name, 'motel', 'the generic chooser would make it a motel');
  const look = style.look(sleep, base, rng(1), 350);
  assert.equal(look.name.startsWith(MODERN_PREFIX), true, 'the retail pad is a modern box');
  assert.ok(look.height < 7, `${look.height} m, a shop`);
  const amc = byId.get('way/172739681');
  const amcLook = style.look(amc, lookOf(amc, 3000, 1.5, () => 0.5), rng(2), 3000);
  const parts = new Map();
  style.dress(parts, outerOf(amc).map(([x, z]) => [x + 0, z + 0]), amcLook, 3000, rng(3));
  // no arcade (shopglass), tile (roof) or tower (wall/med): the plain boxes get only the flat-colour cladding panels on the paint part
  assert.deepEqual([...parts.keys()], ['paint'], 'a modern place gets no arcade, tile or tower');
  const brio = byId.get('way/206891043');
  const brioLook = style.look(brio, lookOf(brio, 900, 1.5, () => 0.5), rng(4), 900);
  assert.ok(!brioLook.name.startsWith(MODERN_PREFIX), 'Brio keeps the Spanish kit');
  const spanish = new Map();
  style.dress(spanish, outerOf(brio), brioLook, 900, rng(5));
  assert.ok(spanish.size > 0, 'and it is dressed');
  assert.equal(placeLook({ id: 'nowhere', tags: {} }, base), null);
  for (const id of Object.keys(PLACE_LOOKS)) assert.ok(byId.has(id), `a look for ${id} is a look for a footprint that exists`);
});

test('S2B-7 the atlas: 256 x 64 cells, four to a row, no cell touches another, the pixels stay tiny', () => {
  const arts = artsOf(PLACES.map((p) => ({ art: p.art })));
  assert.equal(arts.length, new Set(PLACES.map((p) => p.art)).size);
  const { w, h } = atlasSize(arts.length);
  assert.equal(w, CELL_W * ATLAS_COLS);
  assert.ok(h >= Math.ceil(arts.length / ATLAS_COLS) * CELL_H && (h & (h - 1)) === 0, `height ${h} is a power of two that holds ${arts.length} cells`);
  assert.ok(w * h <= 1024 * 256, `${w * h} px: one atlas of 1024 x 256 at most`);
  const seen = [];
  for (let i = 0; i < arts.length; i++) {
    const [u0, v0, u1, v1] = cellUV(i, arts.length);
    assert.ok(u0 >= 0 && u1 <= 1 && v0 >= 0 && v1 <= 1 && u0 < u1 && v0 < v1, `cell ${i} inside the picture`);
    for (const q of seen) assert.ok(u1 <= q[0] || q[2] <= u0 || v1 <= q[1] || q[3] <= v0, `cell ${i} overlaps another`);
    seen.push([u0, v0, u1, v1]);
  }
});

test('S2B-8 every art id has a picture (the unknown-art fallback magenta never appears) and draws something', () => {
  for (const art of new Set(PLACES.map((p) => p.art))) {
    const r = recorder();
    paintArt(r.ctx, art, CELL_W - 6, CELL_H - 6);
    assert.ok(!r.colours.includes('#ff00ff'), `${art}: has a picture`);
    assert.ok(r.calls.some(([k]) => k === 'fillText' || k === 'fill' || k === 'fillRect'), `${art}: draws`);
  }
  const unknown = recorder();
  paintArt(unknown.ctx, 'no-such-art', 100, 40);
  assert.ok(unknown.colours.includes('#ff00ff'), 'the fallback is loud, so a missing art cannot pass');
});

test('S2B-9 a district\'s signs make exactly ONE canvas and ONE mesh, and a district without signs makes none', () => {
  const made = { canvases: [], meshes: 0, textures: 0, glow: 0 };
  const r = recorder();
  const b = {
    res: {
      canvas: (w, h) => (made.canvases.push([w, h]), { width: w, height: h, getContext: () => r.ctx }),
      texture: (t) => (made.textures++, t),
      material: (m) => m,
      geometry: (g) => g,
    },
    add: () => made.meshes++,
    nightGlow: () => made.glow++,
  };
  const signs = placeSigns(all, PLACES, streets);
  for (let i = 0; i < 2; i++) {
    const t = tileOf(i);
    const here = signs.filter((s) => s.x >= t.x0 && s.x < t.x1);
    const before = made.canvases.length;
    plantSigns(b, here, { x: (t.x0 + t.x1) / 2, z: (t.z0 + t.z1) / 2 });
    assert.equal(made.canvases.length - before, here.length ? 1 : 0, `district ${i}: one canvas for ${here.length} signs`);
  }
  assert.equal(made.canvases.length, 2, 'two districts, two canvases');
  assert.equal(made.meshes, 2);
  assert.equal(made.glow, 2);
  const px = made.canvases.reduce((s, [w, h]) => s + w * h, 0);
  assert.ok(px <= 2 * 1024 * 256, `${px} px in all`);
  const none = made.canvases.length;
  plantSigns(b, [], { x: 0, z: 0 });
  assert.equal(made.canvases.length, none, 'no signs, no canvas');
});

test('S2B-10 each sign belongs to exactly one district tile', () => {
  for (const s of placeSigns(all, PLACES, streets)) {
    const hits = [0, 1].filter((i) => s.x >= tileOf(i).x0 && s.x < tileOf(i).x1);
    assert.equal(hits.length, 1, `${s.id} x ${s.x.toFixed(0)}`);
  }
});

test('S2B-11 an entrance sits on its sign\'s wall, inside the wall, wide enough to read as a door, and only the big places have one', () => {
  const signs = placeSigns(all, PLACES, streets);
  const withDoor = signs.filter((s) => s.door);
  assert.deepEqual(withDoor.map((s) => s.id).sort(), PLACES.filter((p) => p.door).map((p) => p.id).sort(), 'every configured door is placed');
  assert.ok(withDoor.length >= 3 && withDoor.length <= 6, `${withDoor.length} entrances`);
  for (const s of withDoor) {
    const p = PLACES.find((q) => q.id === s.id);
    const ring = outerOf(byId.get(p.way));
    assert.ok(ringDistance(ring, s.door.x, s.door.z) < 0.35, `${s.id}: the door is on the wall`);
    assert.ok(s.door.w >= 3 && s.door.w <= p.door.w + 1e-9, `${s.id}: door ${s.door.w.toFixed(1)} m`);
    assert.ok(s.door.h >= (s.door.canopy ? 3 : 2) && s.door.h <= 5, `${s.id}: door height ${s.door.h}`);
    assert.ok(s.door.sill >= 0 && s.door.sill + s.door.h <= (s.door.canopy ? 5 : 4), `${s.id}: glass from ${s.door.sill} m to ${s.door.sill + s.door.h} m`);
    // both ends of the door are on the building's outline too (the wall is at least as long as the door)
    const ux = s.nz;
    const uz = -s.nx;
    for (const k of [-0.5, 0.5]) assert.ok(ringDistance(ring, s.door.x + ux * s.door.w * k, s.door.z + uz * s.door.w * k) < 0.6, `${s.id}: the door end ${k} stays on the wall`);
  }
});

test('S2B-12 no street tree stands in front of a wall sign (the line 3 to 9 m out from it), and without signs the trees are exactly as before', () => {
  const signs = placeSigns(all, PLACES, streets);
  const fronts = signFronts(signs);
  assert.equal(fronts.length, signs.length * 3);
  for (let i = 0; i < 2; i++) {
    const t = tileOf(i);
    const o = { x: (t.x0 + t.x1) / 2, z: (t.z0 + t.z1) / 2 };
    const trees = streetTrees(t, o, areasChunks, roadChunks, fronts);
    for (const tr of trees) for (const f of fronts) assert.ok(Math.hypot(tr.x + o.x - f.x, tr.z + o.z - f.z) >= SIGN_CLEAR_M - 1e-9, `a tree ${Math.hypot(tr.x + o.x - f.x, tr.z + o.z - f.z).toFixed(1)} m from a sign front`);
    const plain = streetTrees(t, o, areasChunks, roadChunks);
    assert.ok(plain.length >= trees.length && plain.length - trees.length <= 6, `${plain.length - trees.length} trees dropped for signs in district ${i}`);
    assert.deepEqual(plain, streetTrees(t, o, areasChunks, roadChunks, []), 'an empty keep-clear list changes nothing');
  }
});
