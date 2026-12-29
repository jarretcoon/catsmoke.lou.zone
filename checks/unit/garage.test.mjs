// The cars Lou owns (src/garage.ts): paid for, financed, sold with the bank paid first, and safe to load from any save.
import assert from 'node:assert/strict';
import test from 'node:test';
import { newBank, openAccount, owedOn } from '../../src/bank.ts';
import { buy, finance, MODELS, modelOf, MOST, readCars, repairPrice, sell, worth } from '../../src/garage.ts';
import { CLASSES } from '../../src/driveModel.ts';

const opened = (checking) => {
  const b = newBank();
  openAccount(b);
  b.checking = checking;
  return b;
};

test('every model is a car the game can drive, by price, with at least two colors', () => {
  let was = 0;
  for (const m of MODELS) {
    assert.ok(CLASSES.includes(m.kind), m.kind);
    assert.ok(m.price > was, m.id);
    was = m.price;
    assert.ok(m.colors.length >= 2 && new Set(m.colors).size === m.colors.length, m.id);
  }
});

test('buying one takes its price, card first, and not a dollar more', () => {
  const b = opened(1000), cars = [];
  const no = buy(b, cars, 500, modelOf('beater'), 0);
  assert.ok(!no.ok && cars.length === 0 && b.checking === 1000);
  const d = buy(b, cars, 900, modelOf('beater'), 0);
  assert.ok(d.ok);
  assert.deepEqual([d.cash, b.checking, cars.length], [100, 0, 1]);
  assert.ok(modelOf('beater').colors.includes(cars[0].color), 'a color it comes in');
});

test('a financed one: the down payment now, the rest at the bank, and the bank first when it is sold', () => {
  const b = opened(30000), cars = [], m = modelOf('sedan');
  const d = finance(b, cars, 0, m, m.colors[1], 5000, 48);
  assert.ok(d.ok, d.why);
  assert.equal(b.checking, 25000);
  assert.equal(owedOn(b, cars[0].id), 16500);
  const got = sell(b, cars, 0, cars[0].id);
  assert.equal(got, 700, '17,200 for it, 16,500 of it the bank’s');
  assert.equal(cars.length + b.loans.length, 0);
});

test('he cannot sell one he owes more on than it brings, unless he makes up the difference', () => {
  const b = opened(30000), cars = [], m = modelOf('sedan');
  finance(b, cars, 0, m, m.colors[0], 2150, 60);
  assert.equal(sell(b, cars, 0, cars[0].id), null);
  assert.equal(cars.length, 1);
  assert.equal(sell(b, cars, 2150, cars[0].id), 0);
});

test('it is worth less with miles and dents, and never less than nothing', () => {
  const car = { id: 'car1', model: 'suv', color: 0, at: null, damage: 0, miles: 0 }, fresh = worth(car);
  assert.ok(fresh < modelOf('suv').price && fresh > modelOf('suv').price * 0.75);
  assert.ok(worth({ ...car, miles: 100 }) < fresh);
  assert.ok(worth({ ...car, damage: 60 }) < fresh);
  assert.ok(worth({ ...car, damage: 1e9, miles: 1e9 }) > 0);
  assert.equal(repairPrice(car), 0);
  assert.ok(repairPrice({ ...car, damage: 100 }) < modelOf('suv').price * 0.26);
});

test('a full garage, and names that never repeat', () => {
  const b = opened(1e6), cars = [];
  for (let i = 0; i < MOST; i++) assert.ok(buy(b, cars, 0, modelOf('beater'), 0).ok);
  assert.ok(!buy(b, cars, 0, modelOf('beater'), 0).ok);
  sell(b, cars, 0, 'car3');
  buy(b, cars, 0, modelOf('beater'), 0);
  assert.equal(new Set(cars.map((c) => c.id)).size, MOST);
});

test('whatever is in a save, the cars that come out of it are ones the game can place', () => {
  assert.deepEqual(readCars(null), []);
  assert.deepEqual(readCars([null, 3, {}, { id: 'car1', model: 'ufo' }, { id: 'x', model: 'suv' }]), []);
  const [c] = readCars([{ id: 'car2', model: 'suv', color: 5, at: [1, 2, null, 4], damage: 900, miles: 'far' }, { id: 'car2', model: 'suv' }]);
  assert.deepEqual([c.color, c.at, c.damage, c.miles], [modelOf('suv').colors[0], null, 100, 0]);
  const b = opened(1e6), cars = [];
  buy(b, cars, 0, modelOf('roadster'), 0x9c1218);
  cars[0].at = [3, 0, 3665, 1.5];
  assert.deepEqual(readCars(JSON.parse(JSON.stringify(cars))), cars);
});
