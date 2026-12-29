// The streets are planned on another core (src/districts/roadPlan.ts, roadWorker.ts, roadPlanner.ts): a plan has to come over whole, and without a worker the street is planned all the same.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const workers = [];
globalThis.Worker = class {
  asked = [];
  constructor() {
    workers.push(this);
  }
  postMessage(m) {
    this.asked.push(m);
  }
  terminate() {
    this.over = true;
  }
};
const { game } = await solidsOf([], '?map=real', ['districts/roadPlan.ts', 'districts/roadPlanner.ts', 'districts/laneClear.ts', 'districts/stripTiles.ts']);
const { WAIT, lanesOf, oneOwner, plannedRoads, planRoads, received, sent, stripTiles } = game;

const read = (area, pick) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const sets = oneOwner(oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));
const shared = lanesOf(sets);
const tile = stripTiles(2300).find((t) => t.x0 <= 0 && t.x1 > 0 && t.z0 <= 300 && t.z1 > 300);
const finish = (steps) => {
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
};

test('a plan comes over from the worker whole, and handing it over leaves nothing behind that the next one needs', () => {
  assert.ok(tile, 'no tile at the Bellagio');
  const here = finish(planRoads(tile, sets, shared));
  assert.ok(here.drawn.parts.length > 100 && here.traffic && here.walkways.length > 5, `${here.drawn.parts.length} parts, ${here.walkways.length} walks`);
  const { plan, transfer } = sent(finish(planRoads(tile, sets, shared)));
  const over = received(structuredClone(plan, { transfer })); // (throws for anything that cannot be handed over: a function, a mesh)
  assert.deepEqual(sent(over).plan, sent(here).plan); // (as flat lists: the lanes point at each other in circles)
  const { segs, lanes } = over.traffic;
  assert.ok(segs.length > 50 && segs.every((s) => [...s.next, ...s.prev, ...s.conflicts, ...s.forks, ...s.joins, ...s.feet.map((q) => q.seg)].every((o) => segs[segs.indexOf(o)] === o)));
  assert.ok(lanes.every((l) => l.segs.every((s) => s.lane === l || segs.includes(s))));
  assert.deepEqual(sent(finish(planRoads(tile, sets, shared))).plan, sent(here).plan);
});

// ---- the page's side of it
const ask = () => plannedRoads(tile, sets, shared, 'strip');

test('a street waits for its plan without holding anything up, and gets the one it asked for', () => {
  const [a, b] = [ask(), ask()];
  assert.equal(a.next().value, WAIT);
  assert.equal(b.next().value, WAIT);
  assert.equal(workers.length, 1);
  const [first, second] = workers[0].asked;
  assert.equal(first.source, 'strip');
  assert.equal(first.tile, tile);
  workers[0].onmessage({ data: { id: second.id, plan: { n: 2 } } });
  assert.equal(a.next().value, WAIT);
  assert.deepEqual(b.next(), { value: { n: 2, traffic: undefined }, done: true });
  workers[0].onmessage({ data: { id: first.id, plan: { n: 1 } } });
  assert.deepEqual(a.next(), { value: { n: 1, traffic: undefined }, done: true });
});

test('a street that is given up is not planned', () => {
  const a = ask();
  a.next();
  const { id } = workers[0].asked.at(-1);
  a.return();
  assert.deepEqual(workers[0].asked.at(-1), { drop: id });
});

test('when the worker fails, everybody who waits plans for himself, and nobody asks it again', (t) => {
  t.mock.method(console, 'warn', () => {});
  const [a, b] = [ask(), ask()];
  a.next();
  b.next();
  workers[0].onmessage({ data: { id: workers[0].asked.at(-2).id, error: 'no map' } });
  assert.notEqual(a.next().value, WAIT);
  workers[0].onerror({ message: 'gone' });
  assert.ok(workers[0].over);
  assert.notEqual(b.next().value, WAIT);
  assert.notEqual(ask().next().value, WAIT);
  assert.equal(workers.length, 1);
  assert.ok(finish(b).drawn.parts.length > 100);
});
