// What the corner of the screen calls the ground where no place has a name (src/realMap/streetNames.ts), on the map as it is.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { StreetNames, groundName } from '../../src/realMap/streetNames.ts';

const map = JSON.parse(readFileSync('public/realmap.json', 'utf8'));

test('a street is called what people call it, the airfield is the airport, and beside a street he is off it', () => {
  const at = (x, z) => new StreetNames(map).at(x, z);
  for (const [x, z, name] of [[-10, 300, 'Las Vegas Boulevard'], [257, 3604, 'Harry Reid International Airport'], [1700, 3200, 'Harry Reid International Airport'], [2300, 4270, 'Harry Reid International Airport']]) {
    assert.equal(at(x, z), name, `${x}, ${z}`);
  }
  // in the middle of its longest straight a street has its own name
  for (const name of ['Main Street', 'Fremont Street', 'Paradise Road', 'Koval Lane', 'Sahara Avenue', 'Flamingo Road', 'Maryland Parkway', 'I-15']) {
    const straights = map.roads.filter((r) => map.streets[r[2]] === name).flatMap(([, p]) => p.slice(3).map((_, i) => p.slice(i, i + 4)).filter((_, i) => i % 2 === 0));
    const [a, b, c, d] = straights.sort((p, q) => Math.hypot(q[2] - q[0], q[3] - q[1]) - Math.hypot(p[2] - p[0], p[3] - p[1]))[0];
    assert.equal(at((a + c) / 2, (b + d) / 2), name);
  }
  assert.match(at(-1100, 5480), /^(Off )?[A-Z]/);
  assert.equal(at(-30000, 0), 'Las Vegas', 'out in the desert');
  assert.ok(map.streets.length > 500 && map.streets.includes('I-15') && map.streets.includes('I-215'));
  assert.deepEqual(map.streets.filter((s) => /^(North|South|East|West) \w+ \w/.test(s) || /[;_]/.test(s)), [], 'no side of town, no code');
  assert.equal(new Set(map.streets).size, map.streets.length);
  for (const [, , name] of map.roads) assert.ok(name === undefined || map.streets[name], `street ${name}`);
});

test('only the Boulevard is called the Strip: a block off it he is told the street', () => {
  const names = new StreetNames(map);
  const at = (zone, x, z) => groundName(zone, () => names.at(x, z));
  assert.equal(at('Las Vegas Strip', -10, 300), 'Las Vegas Strip');
  assert.match(at('Las Vegas Strip', -1383, -1987), /Procyon Street$/);
  assert.equal(at('Bellagio', -1383, -1987), 'Bellagio', 'a place keeps its own name');
  assert.equal(at('Las Vegas Strip', -30000, 0), 'Las Vegas Strip', 'where there is no street');
  assert.equal(groundName('Paris Las Vegas', () => assert.fail('asked for nothing')), 'Paris Las Vegas');
});

test('driving through a crossing the name changes once, not back and forth', () => {
  const names = new StreetNames(map);
  // down the Boulevard past Harmon, Tropicana and Russell, a little out of the middle
  const seen = [];
  for (let z = 400; z < 3300; z += 3) {
    const n = names.at(-12 + 4 * Math.sin(z / 9), z);
    if (n !== seen.at(-1)) seen.push(n);
  }
  assert.ok(seen.every((n) => n === 'Las Vegas Boulevard'), seen.join(', '));
  // and off it into Tropicana Avenue
  const turn = [];
  for (let x = -12; x < 500; x += 3) {
    const n = names.at(x, 1548 + 2 * Math.sin(x / 7));
    if (n !== turn.at(-1)) turn.push(n);
  }
  assert.deepEqual(turn, ['Las Vegas Boulevard', 'Tropicana Avenue']);
});

test('reading the streets costs no more than a frame or two, and a look at them nothing', () => {
  const t0 = performance.now();
  const names = new StreetNames(map);
  const read = performance.now() - t0;
  const t1 = performance.now();
  for (let i = 0; i < 2000; i++) names.at(-2000 + i * 3, -6000 + i * 6);
  assert.ok(read < 120, `${read.toFixed(0)} ms to read`);
  assert.ok((performance.now() - t1) / 2000 < 0.4, 'a look');
});
