// Being arrested on the real-size map, and the station it ends in: the three ways out of the cell and that there is always one (realMap/arrest.ts), the
// station's outline and its solids, and that Lou can walk from the car park into the middle cell and out again, but not through its door while he is held.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { moveCat } from '../../src/catPhysics.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as S from '../../src/districts/metroStationPlan.ts';
import { S1_EXCLUDE } from '../../src/districts/s1Frontage.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { exitFor } from '../../src/world/seats.ts';
import { INSIDES, METRO_STATION } from '../../src/gameplay/insides.ts';
import { Arrest, SERVE_S, SQUEEZE_S, bailFor } from '../../src/realMap/arrest.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { BARS, HALL, LANDING, LOUS, PAVEMENT, SQUEEZED, STATION_DOOR, STATION_ID, inWorld } from '../../src/realMap/metroStationFacts.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const DT = 1 / 60;
const STILL = { x: 0, z: 0 };
const EAST = { x: 1, z: 0 };
const spot = (x, z, y = 0) => ({ x: inWorld(x, z)[0], y, z: inWorld(x, z)[1] });
const IN = spot(LANDING.x, LANDING.z);
const held = (bail = 100) => {
  const a = new Arrest();
  a.take(bail);
  a.lock();
  return a;
};
/** Frames until something happens: how he got out, and after how long. */
const run = (a, at, way, most = 60) => {
  for (let t = 0; t < most; t += DT) {
    const how = a.update(DT, at, way);
    if (how) return [how, t];
  }
  return [null, most];
};

test('A1 the bail is the old one: 30% of his money, 25 dollars at least, never more than he has, half with a good lawyer', () => {
  for (const cash of [0, 3, 24, 25, 40, 83, 84, 100, 333, 9999]) for (const lawyer of [false, true]) {
    const half = lawyer ? 0.5 : 1;
    assert.equal(bailFor(cash, lawyer), Math.min(cash, Math.floor(Math.max(25, Math.floor(cash * 0.3)) * half)), `${cash}`);
  }
  assert.equal(bailFor(400, false), 120);
  assert.equal(bailFor(400, true), 60);
  assert.equal(bailFor(10, false), 10);
  assert.equal(bailFor(0, false), 0);
});

test('A2 paying opens the door and costs the bail, once; without the money it stays shut', () => {
  const a = held(120);
  assert.ok(a.shut);
  assert.equal(a.pay(119), null);
  assert.ok(a.shut);
  assert.equal(a.pay(120), 120);
  assert.ok(!a.shut);
  assert.equal(a.pay(500), null, 'nothing to pay twice');
  const broke = held(0);
  assert.equal(broke.pay(0), null, 'no bail for nothing: he waits');
  assert.match(broke.prompt(0), /^No money/);
  assert.match(held(120).prompt(400), /^Press \[F\] to pay \$120 bail/);
});

test('A3 sitting still he is let go when his time is served, and not before', () => {
  const [how, t] = run(held(), IN, STILL);
  assert.equal(how, 'served');
  assert.ok(Math.abs(t - SERVE_S) < 0.1, `${t} s`);
  const paused = held();
  for (let i = 0; i < 5000; i++) assert.equal(paused.update(0, IN, EAST), null, 'no time passes in the menu');
});

test('A4 pushing at the bars takes him through; walking about, or pushing at the other walls, does not', () => {
  const by = spot(BARS - 0.35, LANDING.z);
  const a = held();
  const [how, t] = run(a, by, EAST);
  assert.equal(how, 'squeezed');
  assert.ok(Math.abs(t - SQUEEZE_S) < 0.1, `${t} s`);
  assert.ok(!a.shut && a.alarm > 5);
  assert.equal(run(held(), by, { x: -1, z: 0 })[0], 'served');
  assert.equal(run(held(), by, { x: 0, z: 1 })[0], 'served');
  assert.equal(run(held(), IN, EAST)[0], 'served', 'too far from the bars');
  // a push that lets go starts over
  const b = held();
  for (let i = 0; i < 8; i++) {
    for (let q = 0; q < 1; q += DT) assert.equal(b.update(DT, by, EAST), null);
    assert.equal(b.update(DT, by, STILL), null);
  }
});

test('A5 wherever he turns up instead of the cell, he is not held any more: nothing can shut him in', () => {
  for (const at of [spot(0, 0), spot(PAVEMENT.x, PAVEMENT.z), spot(-8, LOUS.z0 - 2), spot(-8, LOUS.z1 + 2), spot(-8, 0, 12), { x: 0, y: 0, z: 0 }]) {
    const a = held();
    assert.equal(a.update(DT, at, STILL), 'gone');
    assert.ok(!a.shut);
  }
  const fresh = new Arrest();
  assert.ok(!fresh.shut, 'a game that is loaded finds the door open');
  fresh.lock();
  assert.equal(fresh.phase, 'free', 'nobody is locked in who was not taken');
  // in the dark nothing runs out
  fresh.take(50);
  assert.equal(fresh.update(60, spot(0, 0), EAST), null);
  assert.equal(fresh.left, SERVE_S);
});

const built = await solidsOf(['heroMetroStation', 'insideMetroStation'], undefined, ['shopCatalogs.ts', 'realMap/arrest.ts', 'world/carPool.ts']);
const hero = built.builders.get(S.STATION.id);
const room = built.builders.get(STATION_ID);

test('M1 the station takes its outline from the map, inside its lot, and the row of buildings leaves it out', () => {
  const id = S.STATION.ways[0];
  assert.ok(HERO_IDS.has(id));
  assert.ok(S1_EXCLUDE.some((e) => e.test({ id, k: 'building', tags: {}, cls: '' }, -108, 3372)));
  const dir = 'data/osm/areas/south';
  const area = fs.readdirSync(dir).filter((f) => /^e.*json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')).areas).find((a) => a.id === id);
  const { site } = S.STATION;
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const corners = [[S.GABLE[1], S.GABLE[3]], [S.GABLE[0], S.GABLE[3]], [S.SOUTH[0], S.SOUTH[3]], [S.SOUTH[0], S.SOUTH[2]], [S.REAR[0], S.REAR[2]], [S.GABLE[1], S.GABLE[2]]].map(([u, v]) => S.world(u, v));
  for (const c of corners) assert.ok(area.polys[0].o.some((p) => near(p, c) < 0.4), `${c} is a corner of the map's outline`);
  for (const [x, z] of area.polys[0].o) assert.ok(x > site.x0 && x < site.x1 && z > site.z0 && z < site.z1);
});

test('M2 Metro’s cruisers stand in their bays: real cars, each with its own body and its name in the prompt', () => {
  const { farCars } = built.game;
  assert.equal(farCars.length, S.CRUISERS.length);
  for (const [i, bay] of S.CRUISERS.entries()) {
    const car = farCars[i];
    const [x, z] = S.cruiser(bay);
    assert.ok(Math.hypot(car.x - x, car.z - z) < 0.1, `bay ${bay}`);
    assert.equal(car.label, 'Metro cruiser');
    assert.equal(typeof car.special, 'function');
  }
});

/** Lou walks the line with the game's own feet; null when he gets there, else where he stuck. */
function stroll(cols, line) {
  const pos = { x: line[0][0], y: 0, z: line[0][1] };
  let fall = 0;
  for (const [x, z] of line.slice(1)) {
    let left = (Math.hypot(x - pos.x, z - pos.z) / 2.5) * 1.6 + 1;
    while (Math.hypot(x - pos.x, z - pos.z) > 0.3) {
      if ((left -= DT) < 0) return `${(pos.x - inWorld(0, 0)[0]).toFixed(2)}, ${(pos.z - inWorld(0, 0)[1]).toFixed(2)}`;
      const l = Math.hypot(x - pos.x, z - pos.z);
      const floor = moveCat(pos, { x: ((x - pos.x) / l) * 2.5, y: (fall -= 18 * DT), z: ((z - pos.z) / l) * 2.5 }, DT, cols);
      if (pos.y <= floor) [pos.y, fall] = [floor, 0];
    }
  }
  return null;
}
const settle = () => {
  for (const f of room.updaters) f(DT, 1, 0);
};
/** What stops him: the front with the room's own space taken out of it, and the room. */
const solids = () => [...hero.colliders.flatMap((c) => splitSolid(c, METRO_STATION.rooms)?.out ?? [c]), ...room.colliders];
const way = [S.world(...S.WAY[0]), S.world(...S.WAY[1]), inWorld(12.5, 5.37), inWorld(9, 5.37), inWorld(3, 5.2), inWorld(-0.2, 4.6), inWorld(-5.8, 0), inWorld(LANDING.x, LANDING.z)];

test('M3 he can walk in from the car park, through the lobby and booking, into the middle cell and out again', () => {
  built.game.jail.end();
  settle();
  assert.equal(stroll(solids(), way), null);
  assert.equal(stroll(solids(), [...way].reverse()), null);
  // to both windows, the vending machine, the coffee and the evidence
  for (const line of [[[9, 5.37], [6, 3.6], [4.9, 1.1], [4.9, -1.7], [3.2, -5.3]], [[4.9, 1.1], [8.65, 1.1]], [[-0.2, 4.6], [-5.8, 5.9], [-7.4, 5.9]], [[-0.2, 4.6], [-0.2, -3.6], [0.8, -5.6]]]) assert.equal(stroll(solids(), line.map(([x, z]) => inWorld(x, z))), null);
});

test('M4 while he is held the door is solid and no other way leads out of the cell; the moment he is free it is open', () => {
  const { jail } = built.game;
  jail.take(50);
  jail.lock();
  settle();
  const out = [...way].reverse();
  const stuck = stroll(solids(), out);
  assert.ok(stuck && +stuck.split(',')[0] < BARS, `held at the bars, not at ${stuck}`);
  for (const [x, z] of [[-8.3, -6], [-8.3, 4], [-13, -1], [-5.9, -2.8], [-5.9, 0.7]]) assert.ok(stroll(solids(), [inWorld(LANDING.x, LANDING.z), inWorld(x, z)]), `shut toward ${x}, ${z}`);
  assert.equal(jail.pay(50), 50);
  settle();
  assert.equal(stroll(solids(), out), null);
});

test('M5 where he is put down there is nothing in his way: the cell, before the bars, and the pavement', () => {
  built.game.jail.end();
  settle();
  const R = 0.34;
  for (const [name, x, z] of [['cell', LANDING.x, LANDING.z], ['pavement', PAVEMENT.x, PAVEMENT.z], ...[-2.9, -1.4, 0, 0.5].map((q) => ['before the bars', SQUEEZED.x, q])]) {
    const [wx, wz] = inWorld(x, z);
    const c = solids().find((q) => q.topY > 0.3 && q.minY < 0.8 && q.minX < wx + R && q.maxX > wx - R && q.minZ < wz + R && q.maxZ > wz - R);
    assert.ok(!c, `${name}: ${JSON.stringify(c)}`);
  }
});

test('M6 he gets up from every seat inside the station, the bunk in his cell too, with the building’s own box put away under the room as the game does', () => {
  const [x0, z0] = inWorld(HALL.x0, HALL.z0);
  const [x1, z1] = inWorld(HALL.x1, HALL.z1);
  const colliders = [...room.colliders, { minX: x0 - 0.3, maxX: x1 + 0.2, minZ: z0 - 0.3, maxZ: z1 + 0.3, minY: -10000, topY: -10000 }];
  for (const s of room.seats) {
    const e = exitFor(s, { colliders, waterZones: [] });
    assert.ok(e.clear && e.x > x0 && e.x < x1 && e.z > z0 && e.z < z1, `from ${(s.x - x0).toFixed(1)}, ${(s.z - z0).toFixed(1)} to ${(e.x - x0).toFixed(1)}, ${(e.z - z0).toFixed(1)}`);
  }
});

test('M7 the door is on the maps, the room is last of the insides, and everything in it that asks for [F] answers', () => {
  const door = DOORS.find((d) => d.inside === STATION_ID);
  assert.ok(Math.hypot(door.x - inWorld(STATION_DOOR.front, 0)[0], door.z - inWorld(0, STATION_DOOR.z)[1]) < 0.2);
  assert.equal(INSIDES.at(-1), METRO_STATION);
  const { CATALOGS } = built.game;
  const inside = ({ x, z }) => x > inWorld(HALL.x0, 0)[0] && x < inWorld(HALL.x1, 0)[0] && z > inWorld(0, HALL.z0)[1] && z < inWorld(0, HALL.z1)[1];
  for (const id of ['metro-desk', 'metro-vending', 'metro-coffee']) {
    assert.ok(room.shopSpots.some((s) => s.catalog === id && inside(s.position)), id);
    assert.ok(CATALOGS[id].items.length >= 3 && CATALOGS[id].items.every((i) => i.fx && !/—/.test(i.desc)), id);
  }
  assert.ok(CATALOGS['metro-desk'].items.some((i) => i.fx.heat === 5));
  const talks = room.shopSpots.filter((s) => s.kind === 'talk');
  assert.equal(talks.length, 6);
  for (const t of talks) for (let i = 0; i < 4; i++) assert.ok(t.say().length > 20 && !t.say().includes('—'), t.label);
  const { record } = built.game.jail;
  const desk = talks.find((t) => /desk/.test(t.label));
  const hears = (busts, stars) => {
    Object.assign(record, { busts, stars });
    return [desk.say(), desk.say(), desk.say()].join(' ');
  };
  assert.match(hears(0, 0), /Clean record/);
  assert.match(hears(4, 2), /Brought in 4 times.* 2 stars on him/);
  assert.ok(room.seats.length >= 14, `${room.seats.length} seats`);
  assert.ok(room.cigPickups.length === 1);
});
