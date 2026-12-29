// Terminal 3's hall on the true-size map: it is inside the real building under its roof, its three doors are in the real curb front and not behind a post of the
// roof over the curb, and what stands on its two floors leaves the ways free.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { T3_AT, T3_DOOR, T3_DOORS, T3_HALL, T3_UP, t3Front } from '../../src/realMap/terminal3Facts.ts';
import { TERMINAL_THREE } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { LANDMARKS } from '../../src/districts/airportPlan.ts';

const ID = 'way/143878600';
const T3 = JSON.parse(readFileSync(new URL('../../data/osm/areas/south/e+01_n+00.json', import.meta.url), 'utf8')).areas.find((a) => a.id === ID).polys[0].o;
const within = (x, z) => T3.reduce((c, [ax, az], i) => {
  const [bx, bz] = T3[(i + T3.length - 1) % T3.length];
  return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !c : c;
}, false);

test('the hall stands inside the terminal, walls and all, under its roof', () => {
  const { x0, x1, z0, z1, h } = T3_HALL;
  for (let x = x0 - 0.4; x <= x1 + 0.5; x += 0.45) for (let z = z0 - 0.5; z <= z1 + 0.5; z += 0.5) assert.ok(within(x + T3_AT[0], z + T3_AT[1]), `(${x}, ${z}) is out of the building`);
  assert.ok(h + 1 < LANDMARKS[ID].height, 'under the terminal\'s own roof');
  assert.ok(T3_UP.y - T3_UP.t > 4 && h - T3_UP.y > 10, 'room on both floors');
});

test('the doors are in the real front, and the way behind each is cut free to the hall', () => {
  for (const d of T3_DOORS) {
    for (let x = d - T3_DOOR.half; x <= d + T3_DOOR.half; x += 0.2) {
      const [wx, wz] = [x + T3_AT[0], t3Front(x) + T3_AT[1]];
      assert.ok(within(wx, wz + 0.15) && !within(wx, wz - 0.15), `the front is somewhere else at x ${x}`);
      for (let z = wz - 0.1; z < T3_AT[1] + T3_HALL.z0; z += 0.2) assert.ok(TERMINAL_THREE.rooms.some((r) => !r.solids && wx >= r.x0 - 0.01 && wx <= r.x1 + 0.01 && z >= r.z0 && z <= r.z1 && r.y1 > 2), `something of the terminal is left at (${wx.toFixed(1)}, ${z.toFixed(1)})`);
    }
  }
});

test('its west door is on the map, and no post of the roof over the curb stands before any of them', () => {
  // (the maps show one door for an inside: the one where the shuttle between the terminals stops)
  const door = DOORS.find((d) => d.inside === TERMINAL_THREE.id);
  assert.ok(Math.abs(door.x - T3_DOORS[0] - T3_AT[0]) < 0.3 && Math.abs(door.z - t3Front(T3_DOORS[0]) - T3_AT[1]) < 0.3);
  // the posts, as airportTerminals.ts sets them: 13 m apart from 6 m on, along every piece of the front
  const n = T3.length;
  for (let i = 0; i < n; i++) {
    const [a, c] = [T3[i], T3[(i + 1) % n]];
    if (Math.abs(a[1] - 3146) > 1 || Math.abs(c[1] - 3146) > 1) continue;
    const len = Math.abs(c[0] - a[0]);
    for (let s = 6; s < len; s += 13) {
      const px = a[0] + ((c[0] - a[0]) * s) / len;
      for (const x of T3_DOORS) assert.ok(Math.abs(px - x - T3_AT[0]) > T3_DOOR.half + 0.4, `a post at x ${px.toFixed(1)} stands before the door at ${x + T3_AT[0]}`);
    }
  }
});
