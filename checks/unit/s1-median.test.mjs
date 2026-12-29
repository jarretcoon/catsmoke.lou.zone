// S1: the planted median's helpers (pure: no three.js, no browser).
import assert from 'node:assert/strict';
import test from 'node:test';
import { medianLawns, medianPalms } from '../../src/districts/s1Median.ts';

/** A district with one median band, 8 m wide, running 100 m along z at x = 5: pairs of vertices (left and right edge) every 20 m. */
function bandDistrict(width = 8) {
  const positions = [];
  for (let z = 0; z <= 100; z += 20) positions.push(5 - width / 2, 0.2, z, 5 + width / 2, 0.2, z);
  return { parts: [{ id: 'way/1', material: 'median', positions }] };
}

test('M1 median palms stand on the middle of the band, one every 16 m starting half a spacing in, and not in a band narrower than 3.5 m', () => {
  const palms = medianPalms(bandDistrict(), 16);
  assert.equal(palms.length, 6, 'a 100 m band holds six palms at 16 m');
  assert.deepEqual(palms.slice(0, 3).map((p) => p.z), [8, 24, 40]);
  assert.ok(palms.every((p) => Math.abs(p.x - 5) < 1e-9), 'on the middle of the band');
  assert.ok(palms.every((p) => p.tx === 0 && Math.abs(p.tz - 1) < 1e-9), 'each carries the direction of the band');
  assert.deepEqual(medianPalms(bandDistrict(3), 16), [], 'a 3 m band is bare');
  const again = medianPalms(bandDistrict(), 16);
  assert.deepEqual(again, palms, 'the same input gives the same palms (seeds come from the way id)');
  assert.equal(medianPalms(bandDistrict(), 16, 3.5, [{ x0: 0, x1: 10, z0: 0, z1: 30 }]).length, 4, 'a keep-out rectangle (a landmark builds its own) takes the palms inside it');
});

test('M1b no palm stands on a median up on a bridge or its ramp: its trunk starts on the ground and would come up through the deck', () => {
  const d = bandDistrict();
  const y = [0.2, 0.2, 3, 6, 6, 0.2]; // the band climbs onto a bridge and comes down again
  y.forEach((h, i) => { d.parts[0].positions[i * 6 + 1] = h; d.parts[0].positions[i * 6 + 4] = h; });
  assert.deepEqual(medianPalms(d, 16).map((p) => p.z), [8], 'only the one where the median lies on the ground');
});

test('M2 median lawns: one turf mound between two palms of a row, none past the last palm', () => {
  const row = [0, 1, 2, 3].map((i) => ({ x: 5, z: 100 + i * 16, h: 9, seed: i, tx: 0, tz: 1 }));
  const lawns = medianLawns(row);
  assert.equal(lawns.length, 3, 'four palms in a row have three gaps');
  assert.deepEqual(lawns.map((l) => l.z), [108, 124, 140], 'each mound is in the middle of its gap');
  assert.ok(lawns.every((l) => l.x === 5 && l.len < 16), 'on the row, shorter than the gap');
  assert.equal(medianLawns([row[0], { ...row[1], z: 150 }]).length, 0, 'palms not one spacing apart have no mound between them (another band, or a gap in the planting)');
  assert.equal(medianLawns([]).length, 0);
});
