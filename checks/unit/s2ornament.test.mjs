// S2-K: the upper-floor ornament of the bay fronts (src/world/mediterranean.ts `bayFronts`): scroll brackets under the eave of the arcade and carved bays, a small pediment over each
// window of the arcade bays. Flat colour on the existing paint part, nothing else.
import assert from 'node:assert/strict';
import test from 'node:test';
import { lookOf, rng } from '../../src/world/buildingGen.ts';
import { addMediterranean, mediterraneanLook } from '../../src/world/mediterranean.ts';

const sq = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];

test('S2-K a 60 m bay front has rows of eave brackets and window pediments, flat colour on the paint part, the same every time', () => {
  const street = [{ pts: [[-30, 0], [90, 0]] }];
  const look = mediterraneanLook({ ...lookOf({ id: 'x', k: 'building', cls: 'retail', tags: {}, polys: [] }, 1800, 2, () => 0.5) }, rng(7), 1800);
  const H = look.height;
  const run = () => {
    const m = new Map();
    addMediterranean(m, sq(0, 12, 60, 30), look, 1800, street, rng(3), { bays: true });
    return m;
  };
  const a = run();
  const b = run();
  assert.deepEqual(a.get('paint').pos, b.get('paint').pos, 'the same every time');
  const pos = a.get('paint').pos;
  // the top of a bracket (the bottom of a bracket block is H - 0.95 on the arcade bays, H - 1.05 on the carved ones, 0.5 tall)
  let tops = 0;
  for (let i = 1; i < pos.length; i += 3) if (Math.abs(pos[i] - (H - 0.45)) < 1e-4 || Math.abs(pos[i] - (H - 0.55)) < 1e-4) tops++;
  assert.ok(tops >= 40, `${tops} vertices at the top of a bracket`);
  for (const k of a.keys()) assert.ok(['paint', 'roof', 'shopglass', 'shopfront', 'steel', 'gear'].includes(k) || k.startsWith('wall/'), `${k}: no new part`);
  assert.ok(pos.every(Number.isFinite), 'finite');
});
