// A resort's drives are out of doors whatever its name says (src/world/openAir.ts): outside Casino Royale and the ARIA the rain stopped, the street's sounds went and no stray came.
import assert from 'node:assert/strict';
import test from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const { game } = await solidsOf(['heroRoyale', 'heroAztecInn', 'heroStageDoor', 'heroMardiGras'], '?map=real', ['world/builder.ts', 'world/openAir.ts', 'sound/steps.ts', 'sound/places.ts', 'metro/landmarks.ts']);
const outdoors = ['Casino Royale', 'Aztec Inn Casino', 'Stage Door Casino', 'Mardi Gras Hotel & Casino'];

test('a landmark\'s own zone is no room, though its name may say casino', () => {
  for (const zone of outdoors) {
    assert.ok(game.openAir.has(zone), zone);
    assert.ok(game.INDOOR_ZONE.test(zone), `${zone}: this test is about names like that`);
    assert.ok(!game.namesRoom(zone), zone);
    assert.equal(game.surfaceAt(zone, 0, 0, false), 'sidewalk', zone);
    assert.equal(game.placeKind(zone, 0, 'sidewalk', false), 'street', zone);
  }
});

test('a room with a casino\'s name stays a room, and the Station casinos have carpet and tiles, not a platform\'s steel', () => {
  for (const zone of ['Boulder Station Casino', 'Casino Royale Casino', 'Suncoast Casino']) {
    assert.ok(game.namesRoom(zone), zone);
    assert.equal(game.surfaceAt(zone, 0, 0, true), 'carpet', zone);
    assert.equal(game.placeKind(zone, 0, 'carpet', true), 'casino', zone);
  }
  assert.equal(game.surfaceAt('Monorail • Convention Center Station', 0, 6, false), 'metal');
});
