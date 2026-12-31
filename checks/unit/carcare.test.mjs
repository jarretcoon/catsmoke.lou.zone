// Car washes and body shops of the valley: the rules (src/carCareGame.ts), and that a car gets through every tunnel and into every bay as the blocks are built
// (src/metro/carCare.ts on data/street/car-care.json).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { CarCare, FULL_S, TANK_PRICE, TANK_S, WASH_PRICE, WET_S, fixPrice, nextPaint } from '../../src/carCareGame.ts';
import { areasOf, cellAt, cellName, streetsOf } from '../../src/metro/cells.ts';
import { BAY, BUYS, CARE, TUNNEL } from '../../src/metro/carCarePlan.ts';
import { VALLEY_IDS } from '../../src/metro/valleyIds.ts';
import { fixers, inTunnel, pumpRows, washes } from '../../src/world/carCareSpots.ts';
import { solidsOf } from './lib/districts-headless.mjs';

function game(over = {}) {
  const log = [];
  const g = {
    cash: 100, stars: 0, watched: false, night: false, log,
    ...over,
  };
  g.care = new CarCare({
    purse: () => g.cash, pay: (n) => (log.push(['pay', n]), (g.cash -= n)), toast: (m) => log.push(['say', m]), stars: () => g.stars, coolOff: (n) => (log.push(['cool', n]), (g.stars = Math.max(0, g.stars - n))),
    dark: () => g.night, sell: (n) => (log.push(['sold', n]), (g.cash += n)),
    seen: () => g.watched, renew: (paint) => log.push(['renew', paint]), washed: () => log.push(['washed']), tank: () => g.tank ?? 0, fill: (s) => (log.push(['fill', s]), (g.tank = s)), brushed: (x, z) => log.push(['brush', x, z]),
  });
  return g;
}
const did = (g, k) => g.log.filter((q) => q[0] === k).map((q) => q[1]);
const CAR = { damage: 0.5, speed: 0, fits: true, paints: true };
const wash = { id: 'w', name: 'Test Wash', x: 0, z: 0, yaw: 0, half: 15, wide: 2.2, brushes: [[-2, 1.9, 0.62]], on: false };
const bay = { id: 's', name: 'Test Shop', x: 100, z: 0, yaw: 0, r: 2.6 };
const drive = (g, from, to, seconds, car = CAR) => {
  const n = Math.round(seconds * 30);
  for (let i = 0; i <= n; i++) g.care.step(1 / 30, { x: 0, z: from + ((to - from) * i) / n }, car);
};

test('C1 a wash costs its price once, counts at the other end, and takes one star', () => {
  washes.add([wash]);
  const g = game({ stars: 2 });
  drive(g, 25, -25, 8);
  assert.deepEqual(did(g, 'pay'), [WASH_PRICE]);
  assert.equal(did(g, 'washed').length, 1);
  assert.equal(g.stars, 1);
  assert.equal(wash.on, false, 'it stops when he has left');
  drive(g, -25, 25, 8);
  assert.equal(did(g, 'pay').length, 1, 'not again within the minute');
  const back = game({ stars: 1 });
  drive(back, 25, 0, 6);
  drive(back, 0, 25, 6);
  assert.equal(did(back, 'washed').length, 0, 'backing out is no wash');
  assert.equal(back.stars, 1);
  const race = game({ stars: 1 });
  drive(race, 25, -25, 1);
  assert.equal(did(race, 'washed').length, 0, 'nor is racing through');
  const poor = game({ cash: 3 });
  drive(poor, 25, -25, 8);
  assert.equal(poor.cash, 3);
  assert.equal(did(poor, 'washed').length, 1, 'without the money they wave him through');
  washes.clear();
});

test('C2 a brush throws a cat on foot out of its way, wets him, and lets him go before it does it again', () => {
  washes.add([wash]);
  const g = game();
  for (let i = 0; i < 30; i++) g.care.step(1 / 30, { x: 1.6, z: -1.8 }, null);
  assert.equal(did(g, 'brush').length, 1);
  assert.ok(g.log.find((q) => q[0] === 'brush')[2] > 0.9, 'away from the brush');
  assert.ok(g.care.tips > 1);
  for (let i = 0; i < 30 * (WET_S + 1); i++) g.care.step(1 / 30, { x: 50, z: 0 }, null);
  assert.equal(g.care.tips, 1, 'dry again');
  washes.clear();
});

test('C3 a shop takes the dents out for money, and a new color loses who did not see it', () => {
  fixers.add([bay]);
  const at = { x: 100.5, z: 0.5 };
  const g = game({ cash: 1000, stars: 3 });
  assert.match(g.care.prompt(at, CAR), /\[F\].*Test Shop.*\$270/);
  assert.equal(fixPrice(CAR), 270);
  assert.equal(g.care.use(at, CAR), true);
  assert.deepEqual([did(g, 'pay'), did(g, 'renew'), g.stars], [[270], [true], 0]);
  const seen = game({ cash: 1000, stars: 3, watched: true });
  seen.care.use(at, CAR);
  assert.equal(seen.stars, 3, 'who watched it knows the new color');
  const cab = game({ cash: 1000, stars: 3 });
  cab.care.use(at, { ...CAR, paints: false });
  assert.deepEqual([did(cab, 'pay'), cab.stars], [[210], 3], 'a cab stays yellow');
  const poor = game({ cash: 20 });
  poor.care.use(at, CAR);
  assert.deepEqual([did(poor, 'pay'), did(poor, 'renew')], [[], []]);
  assert.equal(g.care.use(at, { ...CAR, speed: 9 }), true, 'rolling through: nothing, but the key is taken');
  assert.equal(did(g, 'pay').length, 1);
  assert.equal(g.care.prompt(at, { ...CAR, fits: false }).includes('[F]'), false);
  assert.equal(g.care.use({ x: 0, z: 0 }, CAR), false, 'nowhere near');
  for (const had of [0xe8e8ea, 0xf0c23c, 0x16171b, 0x123456]) {
    const got = nextPaint([0xe8eaed, 0x16171b, 0x7b828c, 0xa8242c, 0x244e86], had);
    assert.ok([16, 8, 0].reduce((s, k) => s + Math.abs(((got >> k) & 255) - ((had >> k) & 255)), 0) > 90, `${had.toString(16)} to ${got.toString(16)}: nobody would see it`);
  }
  assert.equal(fixPrice({ ...CAR, price: 4000 }), 4060, 'his own car costs what it is worth');
  fixers.clear();
});

test('C5 a shop without a name buys what he took, after dark, one at a time', () => {
  const yard = { ...bay, id: 'y', buys: true };
  fixers.add([yard]);
  const at = { x: 100, z: 0 };
  const hot = { ...CAR, damage: 0, hot: 'suv' };
  const g = game({ night: true });
  assert.match(g.care.prompt(at, hot), /\[F\].*\$500/);
  g.care.use(at, hot);
  assert.deepEqual(did(g, 'sold'), [500]);
  g.care.use(at, hot);
  assert.equal(did(g, 'sold').length, 1, 'the yard is full');
  for (let i = 0; i < (FULL_S + 1) * 10; i++) g.care.step(0.1, { x: 0, z: 900 }, null);
  g.care.use(at, { ...hot, damage: 0.5 });
  assert.deepEqual(did(g, 'sold'), [500, 350], 'dents cost');
  const day = game({ cash: 1000 });
  day.care.use(at, { ...hot, damage: 0.5 });
  assert.deepEqual([did(day, 'sold'), did(day, 'pay')], [[], [270]], 'by day it is a repair shop');
  const chased = game({ night: true, stars: 2, watched: true });
  chased.care.use(at, hot);
  assert.deepEqual(did(chased, 'sold'), []);
  const own = game({ night: true, cash: 1000 });
  own.care.use(at, { ...CAR, price: 300 });
  assert.deepEqual(did(own, 'sold'), [], 'his own is not for sale here');
  fixers.clear();
  assert.ok([...CARE.values()].filter(BUYS).length >= 3);
});

test('C4 a car gets through every tunnel and into every bay, and their walls stand', async () => {
  assert.ok(CARE.size > 100, `${CARE.size} places`);
  const { game: built, THREE } = await solidsOf([], '?district=strip&map=real', ['metro/metroTown.ts', 'districts/laneClear.ts', 'metro/cells.ts', 'world/carCareSpots.ts']);
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  // (which square's file has it: the one its middle lies in, or next to it where that is on the line)
  const ids = new Map();
  const has = (name, id) => {
    if (!ids.has(name)) ids.set(name, new Set(fs.existsSync(`data/metro/${name}.json`) ? areasOf(JSON.parse(fs.readFileSync(`data/metro/${name}.json`, 'utf8'))).map((a) => a.id) : []));
    return ids.get(name).has(id);
  };
  const byCell = Map.groupBy([...CARE.values()], (p) => {
    const [x, z] = [p.x - (Math.sin(p.yaw) * p.deep) / 2, p.z - (Math.cos(p.yaw) * p.deep) / 2];
    const names = [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]].map(([dx, dz]) => cellName(...cellAt(x + dx, z + dz)));
    return names.find((n) => has(n, p.id)) ?? names[0];
  });
  const bad = [];
  let [through, into] = [0, 0];
  for (const [name, places] of byCell) {
    const file = JSON.parse(fs.readFileSync(`data/metro/${name}.json`, 'utf8'));
    const road = built.lanesOf([streetsOf(file)]);
    const rows = built.townRows(file, index, road);
    for (const p of places) {
      if (!has(name, p.id) || VALLEY_IDS.has(p.id)) { bad.push(`${p.id} is not a building of ${name}`); continue; }
      let hit = false;
      for (const def of rows.filter((d) => Math.abs(d.origin.x - p.x) < 520 && Math.abs(d.origin.z - p.z) < 520)) {
        const b = new built.DistrictBuilder(new THREE.Scene(), { ...def, frame: { x: def.origin.x, y: 0, z: def.origin.z }, seed: 0 }, true);
        for (const _ of def.build(b)) void _;
        const spots = [...(p.kind === 'wash' ? built.washes : built.fixers)].flat();
        const spot = spots.find((s) => s.id === p.id);
        if (!spot) { b.dispose?.(); continue; }
        hit = true;
        const [half, long] = p.kind === 'wash' ? [1.2, spot.half] : [1.15, 0];
        // the way a car takes: into it and out at the other end, or into the bay, and the last yards before it
        for (const c of b.colliders) {
          if (c.minY > 2.2 || c.maxY < 0.4) continue;
          const corners = [[c.minX, c.minZ], [c.maxX, c.minZ], [c.maxX, c.maxZ], [c.minX, c.maxZ]].map(([x, z]) => inTunnel(spot, x, z));
          const [a0, a1, q0, q1] = [Math.min(...corners.map((q) => q[0])), Math.max(...corners.map((q) => q[0])), Math.min(...corners.map((q) => q[1])), Math.max(...corners.map((q) => q[1]))];
          const [from, to] = p.kind === 'wash' ? [-long - 7, long + 7] : [-3.2, BAY.deep / 2 + 8];
          if (a1 > from && a0 < to && q1 > -half && q0 < half) bad.push(`${p.name} ${p.id} (${p.x},${p.z}): something solid ${a0.toFixed(1)}..${a1.toFixed(1)} along, ${q0.toFixed(1)}..${q1.toFixed(1)} across`);
        }
        if (p.kind === 'wash') through++;
        else into++;
        built.washes.clear();
        built.fixers.clear();
        break;
      }
      if (!hit) bad.push(`${p.name} ${p.id} is not built`);
    }
  }
  assert.ok(TUNNEL > 4.5);
  assert.deepEqual(bad.slice(0, 25), [], `${bad.length} of ${CARE.size}; ${through} through, ${into} into`);
});

test('C-gas a car beside the pumps fills up once, for money; a battery car and a cat without cash do not', () => {
  const row = [{ name: 'Test Gas', x: 0, z: 0, dx: 1, dz: 0, half: 2 }];
  pumpRows.add(row);
  const side = { x: 1, z: 2.4 };
  const g = game();
  assert.match(g.care.prompt(side, CAR), /premium/);
  assert.equal(g.care.use(side, CAR), true);
  assert.deepEqual([did(g, 'pay'), did(g, 'fill')], [[TANK_PRICE], [TANK_S]]);
  assert.match(g.care.prompt(side, CAR), /full/);
  g.care.use(side, CAR);
  assert.equal(did(g, 'pay').length, 1, 'a full tank costs nothing');
  assert.equal(game().care.prompt({ x: 1, z: 9 }, CAR), null, 'out of reach of the hose');
  assert.equal(game().care.prompt(side, { ...CAR, speed: 9 }), null, 'driving through');
  const poor = game({ cash: 3 });
  poor.care.use(side, CAR);
  assert.deepEqual([did(poor, 'pay'), did(poor, 'fill')], [[], []]);
  const volts = game();
  volts.care.use(side, { ...CAR, electric: true });
  assert.deepEqual(did(volts, 'pay'), []);
  pumpRows.delete(row);
});
