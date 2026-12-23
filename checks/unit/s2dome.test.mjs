// S2-M: the Raiders centre's dome awnings (src/world/mediterranean.ts `domeAwning`): a quarter-ellipsoid over each arch with a normal at every vertex, a skirt and a soffit, on the existing paint part.
import assert from 'node:assert/strict';
import test from 'node:test';
import { lookOf, rng } from '../../src/world/buildingGen.ts';
import { addMediterranean, mediterraneanLook } from '../../src/world/mediterranean.ts';

const sq = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];

test('S2-M the dome awnings are smooth quarter-domes standing on the spring line, in the paint part, the same every time', () => {
  const street = [{ pts: [[-30, 0], [90, 0]] }];
  const look = mediterraneanLook({ ...lookOf({ id: 'x', k: 'building', cls: 'retail', tags: {}, polys: [] }, 1800, 2, () => 0.5) }, rng(7), 1800);
  const run = (opts) => {
    const m = new Map();
    addMediterranean(m, sq(0, 12, 60, 30), look, 1800, street, rng(3), opts);
    return m;
  };
  const plain = run({ bays: true });
  const dome = run({ bays: true, domeAwnings: true });
  assert.deepEqual(dome.get('paint').pos, run({ bays: true, domeAwnings: true }).get('paint').pos, 'the same every time');
  assert.deepEqual([...plain.keys()].filter((k) => k !== 'shopfront').sort(), [...dome.keys()].sort(), 'no new part (and the dark glass of the Raiders centre in place of the shops)');
  const p = dome.get('paint');
  assert.ok(p.pos.every(Number.isFinite) && p.nrm.every(Number.isFinite), 'finite');
  assert.equal(p.pos.length, p.nrm.length, 'a normal for every vertex');
  // every normal is a unit vector
  for (let i = 0; i + 2 < p.nrm.length; i += 3) {
    const l = Math.hypot(p.nrm[i], p.nrm[i + 1], p.nrm[i + 2]);
    assert.ok(Math.abs(l - 1) < 1e-3, `unit normal at ${i / 3}: ${l}`);
  }
  // the dome vertices are the ones the plain front does not have: they climb from the spring line (2.7 m) to under the band (4.2 m), and the skirt drops below the spring line
  const had = new Set();
  const pp = plain.get('paint').pos;
  for (let i = 0; i + 2 < pp.length; i += 3) had.add(pp[i].toFixed(3) + ',' + pp[i + 1].toFixed(3) + ',' + pp[i + 2].toFixed(3));
  let n = 0;
  let maxY = 0;
  let minY = 99;
  for (let i = 0; i + 2 < p.pos.length; i += 3) {
    if (had.has(p.pos[i].toFixed(3) + ',' + p.pos[i + 1].toFixed(3) + ',' + p.pos[i + 2].toFixed(3))) continue;
    // the front wall is z = 12 and the street is at z = 0: an awning stands in the strip in front of the wall, between the spring line and the band
    if (!(p.pos[i + 2] > 10.5 && p.pos[i + 2] < 12.2 && p.pos[i + 1] > 2.4 && p.pos[i + 1] < 4.15)) continue;
    n++;
    if (p.pos[i + 1] > 2.6) maxY = Math.max(maxY, p.pos[i + 1]);
    minY = Math.min(minY, p.pos[i + 1]);
  }
  assert.ok(n > 400, n + ' dome vertices');
  assert.ok(maxY > 3.6 && maxY < 4.15, 'apex ' + maxY);
  assert.ok(minY > 2.45 && minY < 2.55, 'skirt hem ' + minY);
  const nv = p.pos.length / 3;
  assert.ok(p.idx.every((k) => k >= 0 && k < nv), 'indices in range');
});
