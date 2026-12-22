// Carry props (src/carryKinds.ts, src/carryProps.ts, src/world/carryShapes.ts): what Lou holds up after a purchase, and how it plays.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CARRY_KINDS, carryKindFor } from '../../src/carryKinds.ts';
import { CARRY_SECONDS, CarryProps } from '../../src/carryProps.ts';
import { carryGeometry } from '../../src/world/carryShapes.ts';

const pick = (name) => carryKindFor({ id: name, name });

test('drinks, snacks, a shot glass and a lighter get a prop by their name', () => {
  assert.equal(pick('24 oz Beer'), 'beerCan');
  assert.equal(pick('Five-State Can Flight'), 'beerCan');
  assert.equal(pick('Half-Yard of Beer'), 'pint');
  assert.equal(pick('Green Beer Pitcher'), 'pint');
  assert.equal(pick('Bottle of Water'), 'waterBottle');
  assert.equal(pick('Cold Bottled Water'), 'waterBottle');
  assert.equal(pick('Energy Drink'), 'energyCan');
  assert.equal(pick('Polar Pop (44 oz)'), 'sodaCan');
  assert.equal(pick('Venti Cold Brew'), 'coffeeCup');
  assert.equal(pick('Margarita'), 'cocktail');
  assert.equal(pick('Yard Daiquiri'), 'cocktail'); // a cocktail, not a pint, whatever its size
  assert.equal(pick('Flamin’ Hot Chips'), 'chipBag');
  assert.equal(pick('Macadamia Nuts'), 'chipBag');
  assert.equal(pick('High Roller Shot Glass'), 'shotGlass');
  assert.equal(pick('Neon BIC Lighter'), 'lighter');
});

test('things he wears, keeps, plays with or cannot hold up get none', () => {
  for (const n of ['Rhinestone Cowboy Hat', 'Classic Logo Mug', 'Palm Tree Tumbler', 'Empty Novelty Yard Cup', 'Candy Martini', 'Sour Belts by the Foot', 'Fish & Chips', 'Beer Pong vs. the Bachelor Party', 'Refill With a Souvenir Cup', 'Mini Welcome Sign', 'Double-Double', 'Playing Cards', 'Whiskey Neat', 'Pack of Cigarettes', 'Spam Musubi']) {
    assert.equal(pick(n), null, n);
  }
});

test('every prop is one small mesh with colours and no broken numbers', () => {
  for (const k of CARRY_KINDS) {
    const g = carryGeometry(k);
    const pos = g.attributes.position;
    assert.ok(g.attributes.color && g.attributes.normal && g.attributes.uv, k);
    assert.ok(pos.count / 3 > 80 && pos.count / 3 < 1600, `${k} has ${pos.count / 3} triangles`);
    for (let i = 0; i < pos.array.length; i++) assert.ok(Number.isFinite(pos.array[i]), `${k} has a broken number`);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y > -0.001 && g.boundingBox.max.y > 0.07 && g.boundingBox.max.y < 0.35, `${k} stands on y = 0 and is a hand-sized thing`);
  }
});

test('a purchase queues a prop that plays once the paws are free, then goes away', () => {
  const c = new CarryProps();
  assert.equal(c.root.visible, false);
  c.queue({ id: 'beer', name: '24 oz Beer' });
  c.update(0.016, true); // a dialog is open: it waits
  assert.equal(c.active, null);
  c.update(0.016, false);
  assert.equal(c.active, 'beerCan');
  assert.equal(c.root.visible, true);
  assert.equal(c.root.children.filter((p) => p.visible).length, 1, 'one prop at a time');
  c.update(1, true); // paused while he drives or sits down to eat
  assert.ok(c.progress < 0.1);
  for (let t = 0; t < CARRY_SECONDS + 0.2; t += 0.1) c.update(0.1, false);
  assert.equal(c.active, null);
  assert.equal(c.root.visible, false);
});

test('something with no prop plays nothing, and a new purchase replaces the one in the air', () => {
  const c = new CarryProps();
  c.queue({ id: 'hat', name: 'Rhinestone Cowboy Hat' });
  c.update(0.1, false);
  assert.equal(c.active, null);
  c.play('lighter');
  c.update(0.7, false);
  assert.equal(c.active, 'lighter');
  c.play('pint');
  assert.equal(c.active, 'pint');
  assert.equal(c.root.children.filter((p) => p.visible).length, 1);
});
