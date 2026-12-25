// Terminal 1's baggage claim on the true-size map: the hall is inside the real building, and its doors are in the real curb front.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BAGGAGE_AT, BAGGAGE_DOOR, BAGGAGE_HALL, baggageWall } from '../../src/districts/airportHallFacts.ts';
import { TERMINAL_ONE } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { REAL_PLACES } from '../../src/realMap/places.ts';

const T1 = JSON.parse(readFileSync(new URL('../../data/osm/areas/south/e+01_n+00.json', import.meta.url), 'utf8')).areas.find((a) => a.id === 'way/543168097').polys[0].o;
const within = (x, z) => T1.reduce((c, [ax, az], i) => {
  const [bx, bz] = T1[(i + T1.length - 1) % T1.length];
  return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !c : c;
}, false);

test('the hall stands inside the terminal, walls and all', () => {
  const { x0, x1, z0, z1, h } = BAGGAGE_HALL;
  for (let x = x0 - 0.5; x <= x1 + 0.5; x += 0.5) for (let z = z0 - 0.5; z <= z1 + 0.5; z += 0.5) assert.ok(within(x + BAGGAGE_AT[0], z + BAGGAGE_AT[1]), `(${x}, ${z}) is out of the building`);
  assert.ok(h < 15, 'under the terminal\'s own roof');
});

test('the doors are in the real front, and the way behind them is cut free to the hall', () => {
  for (let z = BAGGAGE_DOOR.z0; z <= BAGGAGE_DOOR.z1; z += 0.2) {
    const x = baggageWall(z) + BAGGAGE_AT[0];
    assert.ok(within(x + 0.15, z + BAGGAGE_AT[1]) && !within(x - 0.15, z + BAGGAGE_AT[1]), `the front is somewhere else at z ${z}`);
    for (let u = x - 0.1; u < BAGGAGE_AT[0] + BAGGAGE_HALL.x0; u += 0.2) assert.ok(TERMINAL_ONE.rooms.some((r) => u >= r.x0 && u <= r.x1 && z + BAGGAGE_AT[1] >= r.z0 && z + BAGGAGE_AT[1] <= r.z1 && r.y1 > 2), `something of the terminal is left at (${u.toFixed(1)}, ${z.toFixed(1)})`);
  }
});

test('its door is on the map, a few steps from where he arrives', () => {
  const door = DOORS.find((d) => d.inside === TERMINAL_ONE.id);
  assert.ok(Math.abs(baggageWall(door.z - BAGGAGE_AT[1]) + BAGGAGE_AT[0] - door.x) < 0.3);
  const lou = REAL_PLACES.find((p) => p.id === 'airport').lou;
  assert.ok(Math.hypot(lou[0] - door.x, lou[1] - door.z) < 12);
});
