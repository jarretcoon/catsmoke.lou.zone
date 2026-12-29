// The concrete aprons round the Strip's buildings (src/world/stripGround.ts addBorder) face up at every corner, whichever way the outline runs: a piece
// that faces down is lit from below and shows as a dark wedge in the pavement. Pure data.
import assert from 'node:assert/strict';
import test from 'node:test';
import { addBorder } from '../../src/world/stripGround.ts';

const bent = [[0, 0], [20, 0], [20, 8], [12, 8], [12, 20], [6, 26], [0, 20]];

test('every piece of a border faces up, at bends in and out, for outlines drawn either way round', () => {
  for (const ring of [bent, [...bent].reverse()]) {
    const parts = new Map();
    addBorder(parts, 'apron', ring, 4.5, 0, 0xffffff);
    const { pos, idx } = parts.get('apron');
    assert.ok(idx.length > 30);
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [pos[idx[i + k] * 3], pos[idx[i + k] * 3 + 2]]);
      const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      assert.ok(up > -1e-6, `piece ${i / 3} faces down`);
    }
  }
});
