// The fast rounded box (src/world/roundedBox.ts) is the one three.js makes, to the last point.
import assert from 'node:assert/strict';
import test from 'node:test';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { roundedBox } from '../../src/world/roundedBox.ts';

test('every size and number of segments the cars use: the same points, the same normals, the same picture coordinates', () => {
  for (const [w, h, d, seg, r] of [[1.5, 0.62, 1.1, 2, 0.08], [0.55, 0.14, 0.5, 1, 0.04], [4, 0.1, 0.05, 1, 0.2], [2, 1, 4, 3, 0.12], [0.3, 0.3, 0.3, 4, 0.5], [1.46, 0.035, 0.07, 1, 0.012]]) {
    const [ours, theirs] = [roundedBox(w, h, d, seg, r), new RoundedBoxGeometry(w, h, d, seg, r)];
    assert.equal(!!ours.index, !!theirs.index);
    for (const name of ['position', 'normal', 'uv']) {
      const [a, b] = [ours.attributes[name].array, theirs.attributes[name].array];
      assert.equal(a.length, b.length);
      for (let i = 0; i < a.length; i++) assert.ok(Math.abs(a[i] - b[i]) < 2e-7, `${name} ${i} of ${w} x ${h} x ${d}, ${seg}: ${a[i]}, three has ${b[i]}`);
    }
  }
});
