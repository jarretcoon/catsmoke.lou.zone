// The Hard Rock guitar tower: the map's outline and height, and the generic builder stepping aside for it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HEIGHT_M, PROFILE, TOWER_ID } from '../../src/districts/heroGuitarFacts.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';

const area = JSON.parse(fs.readFileSync(new URL('../../data/osm/areas/strip/e-01_n+02.json', import.meta.url))).areas.find((a) => a.id === TOWER_ID);

test('G1 the outline is mapped, claimed, and as long as the body is wide', () => {
  assert.ok(HERO_IDS.has(TOWER_ID), 'claimed in heroIds.ts');
  const xs = area.polys[0].o.map((p) => p[0]);
  const widest = 2 * Math.max(...PROFILE.map((p) => p[1]));
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - widest) < 2);
});

test('G2 the published 660 ft, from the outline and from the profile', () => {
  assert.equal(HEIGHT_M, parseFloat(area.tags['roof:height']));
  assert.ok(Math.abs(HEIGHT_M - 660 * 0.3048) < 1);
  assert.equal(PROFILE.at(-1)[0], HEIGHT_M);
});
