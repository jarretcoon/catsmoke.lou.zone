// The names on the ordinary buildings (src/world/nameSigns.ts, src/districts/streetNames.ts): on the wall that faces the street, off the road, with a
// menu behind every door.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { nameSigns, packSigns, sells, signLines } from '../../src/world/nameSigns.ts';
import { ALL_MOTELS } from '../../src/districts/motelRowIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const area = (tags, id = 'way/1') => ({ id, k: 'building', cls: 'retail', tags, polys: [{ o: [[0, 0], [20, 0], [20, 10], [0, 10]], h: [] }] });
// wound the way addWalls wants it: (dz, -dx) points out, so the first wall (z = 0) faces -z
const ring = [[0, 0], [20, 0], [20, 10], [0, 10]];
const look = { name: 'retail-pad', facade: 'shop', height: 5.2, wall: 0xd8c8a8, roof: 0, lit: 1, gear: 0, canopy: false, boarded: false, plain: false, gable: false, hallmark: '' };
const street = (from) => ({ lane: (_x, z, r) => z < from + r && z > from - 8 - r, paved: (_x, z, r) => z < from + r && z > from - 8 - r, built: () => false, busy: () => false });

test('N1 a name goes on the wall that looks at the street, and no wider than the wall', () => {
  const [s] = nameSigns(area({ name: 'Evel Pie', amenity: 'restaurant' }), look, ring, street(-9));
  assert.deepEqual([s.nx, s.nz], [0, -1]);
  assert.ok(s.z < 0 && Math.abs(s.x - 10) < 0.01 && s.w < 20 && s.y > 3 && s.y < look.height);
  assert.deepEqual(nameSigns(area({ name: 'Building 7' }), look, ring, street(-9)), [], 'a number is no name');
  assert.deepEqual(nameSigns(area({}), look, ring, street(-9)), []);
  assert.deepEqual(nameSigns(area({ name: 'Evel Pie' }), look, ring, { ...street(-9), built: (_x, z) => z < -2 && z > -5 }), [], 'nobody can see it behind another building');
});

test('N2 long names break in two, and the small print goes', () => {
  assert.deepEqual(signLines('Gold & Silver Pawn Shop'), ['Gold & Silver', 'Pawn Shop']);
  assert.deepEqual(signLines('Hilton Grand Vacations Suites - Las Vegas (Convention Center)', true), ['Hilton Grand', 'Vacations Suites']);
  assert.deepEqual(signLines('Zappos Self Parking'), ['Self Parking']);
});

test('N3 a place that sells something Lou can use has a door; a law office has not', () => {
  const kinds = (tags) => sells(area(tags));
  assert.equal(kinds({ name: '7-Eleven', shop: 'convenience' }), 'corner');
  assert.equal(kinds({ name: 'Tacos El Gordo', amenity: 'fast_food' }), 'taco');
  assert.equal(kinds({ name: "Denny's", amenity: 'restaurant' }), 'diner');
  assert.equal(kinds({ name: 'The Griffin', amenity: 'bar' }), 'bar');
  assert.equal(kinds({ name: 'Fun City Motel', tourism: 'motel' }), 'motel');
  assert.equal(kinds({ name: 'Little White Chapel' }), 'chapel');
  assert.equal(kinds({ name: 'Aria Resort & Casino', tourism: 'hotel' }), null, 'the big casinos have insides of their own');
  assert.equal(kinds({ name: 'Nicholas M. Bui Law Firm', office: 'lawyer' }), null);
  assert.equal(kinds({ name: "Pop's Automotive", shop: 'car_repair' }), null);
  assert.equal(nameSigns(area({ name: '7-Eleven', shop: 'convenience' }), look, ring, street(-9), false).filter((s) => s.kind === 'door').length, 0, 'a shop that has a door already gets no second one');
});

test('N3b on a wall of windows the letters stand on a panel along the roof, clear of the slab over the way in; an office alone in the open has them on its back, too', () => {
  const office = { ...look, name: 'civic-office-lowrise', facade: 'glass', height: 14.4 };
  const tours = area({ name: '5 Star Helicopter Tours', office: 'company' });
  const signs = nameSigns(tours, office, ring, street(-9));
  assert.ok(signs.length >= 2 && signs.some((s) => s.nz === -1) && signs.some((s) => s.nz === 1), 'front and back');
  for (const s of signs) assert.ok(s.bg && s.deep > 0.3 && s.y < office.height && s.y + s.h > office.height && s.y > office.height - 2.2, 'on a panel, over the top windows');
  const crowded = nameSigns(tours, office, ring, { ...street(-9), built: (_x, z) => z > 20 && z < 30 });
  assert.ok(crowded.every((s) => s.nz !== 1), 'nobody reads a back that looks at another building');
  assert.equal(nameSigns(tours, { ...office, facade: 'stucco' }, ring, street(-9))[0].bg, '', 'on a plain wall they need none');
});

test('N4 every sign has its own room on the picture', () => {
  const signs = ['Evel Pie', 'Discount Liquor', 'The Griffin', 'A Very Long Name For A Very Small Shop'].flatMap((name, i) => nameSigns(area({ name, amenity: 'bar' }, `way/${i}`), look, ring, street(-9)));
  const { cells, H } = packSigns(signs, 1024);
  const list = [...new Set(cells.values())];
  for (const [i, a] of list.entries()) {
    assert.ok(a.x >= 0 && a.x + a.w <= 1024 && a.y + a.h <= H);
    for (const b of list.slice(i + 1)) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, 'two signs on one spot');
  }
});

/** Flat on a wall and above any truck a name is in nobody's way (a lane runs along some walls, and into the car parks: garageFronts.ts); a closed car park says so
 * on its grille, where no car comes (scripts/garage-doors.mjs). */
const WAYS_IN = Object.values(JSON.parse(fs.readFileSync('data/street/garage-doors.json', 'utf8'))).flat();
const clear = (s, x, z) => s.kind === 'board' && ((s.y >= 4.5 && !s.deep) || WAYS_IN.some(([wx, wz, nx, nz, half, open]) => {
  const out = (x - wx) * nx + (z - wz) * nz;
  return !open && out < -1 && out > -1.7 && Math.abs((x - wx) * nz - (z - wz) * nx) < half;
}));

test('N5 on the real map: hundreds of names, no picture too big for a phone, every door opens a menu, no sign or pole in the road', { timeout: 110000 }, async () => {
  const out = await solidsOf(['strip', 'downtown', 's1Boulevard', 'airport'], undefined, ['shopCatalogs.ts', 'districts/laneClear.ts']);
  const road = await out.game.lanes();
  const over = [];
  let signs = 0, doors = 0, poles = 0;
  for (const b of out.builders.values()) {
    let mesh = null;
    b.root.traverse((o) => { if (o.name === 'sign/names') mesh = o; });
    if (!mesh) continue;
    const { width, height } = mesh.material.map.image;
    assert.ok(width <= 1024 && height <= 4096, `a picture of ${width} by ${height}`);
    for (const s of mesh.userData.names) {
      signs++;
      const p = b.toWorld(s.x, 0, s.z);
      if (s.kind === 'door') doors++;
      if (s.kind === 'pole') poles++;
      if (road.blocks(p.x, p.z, s.kind === 'pole' && s.deep ? 1 : 0) && !clear(s, p.x, p.z)) over.push(`${s.lines.join(' ')} hangs over a lane at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
    }
    for (const shop of b.shopSpots) if (shop.catalog?.startsWith('side-')) assert.ok(out.game.CATALOGS[shop.catalog]?.items.length >= 3, `${shop.label} has no menu`);
  }
  assert.deepEqual(over, []);
  assert.ok(signs > 700, `${signs} names`);
  assert.ok(doors > 100, `${doors} doors`);
  // (most motels are built by hand by now, each with its own sign on its own posts: MR2 holds those; what is left here is the few without a photograph)
  assert.ok(poles >= 3 && poles + ALL_MOTELS.length >= 40, `${poles} motel and chapel signs, and ${ALL_MOTELS.length} motels built by hand`);
});
