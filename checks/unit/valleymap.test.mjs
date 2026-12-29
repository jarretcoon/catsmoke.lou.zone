// The map of the whole valley (src/realMap/valleySheet.ts): the picture from the air in the map's colours, the freeways over it, and their numbers on them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import freeways from '../../data/street/freeways.json' with { type: 'json' };
import { LEGEND, NAMES, repaint } from '../../src/realMap/valleySheet.ts';
import { scaleBar } from '../../src/realMap/mapDrawing.ts';
import { PICTURE } from '../../src/realMap/valleyPicture.ts';

const png = fs.readFileSync('public/valley.png');
/** A picture's parts: [type, what is in it, whether its check sum is right]. */
const parts = (b) => {
  const out = [];
  for (let at = 8; at < b.length; ) {
    const long = b.readUInt32BE(at);
    out.push([b.toString('latin1', at + 4, at + 8), b.subarray(at + 8, at + 8 + long), zlib.crc32(b.subarray(at + 4, at + 8 + long)) === b.readUInt32BE(at + 8 + long)]);
    at += 12 + long;
  }
  return out;
};

test('VM1 its colours stand in the order the picture numbers them', () => {
  const looks = fs.readFileSync('scripts/metro-picture.mjs', 'utf8').match(/const LOOKS = \{([\s\S]*?)\n\};/)[1];
  assert.deepEqual(LEGEND.map((l) => l[0]), [...looks.matchAll(/(\w+): \[0x/g)].map((m) => m[1]));
});

test('VM2 only the table of colours changes, everything is solid, and a browser takes it', () => {
  const [was, now] = [parts(png), parts(Buffer.from(repaint(new Uint8Array(png), LEGEND.map((l) => l[1]))))];
  assert.deepEqual(now.map((p) => p[0]), was.map((p) => p[0]));
  assert.ok(now.every((p) => p[2]), 'a check sum is wrong');
  for (let i = 0; i < now.length; i++) {
    const [type, data] = now[i];
    if (type === 'PLTE') assert.deepEqual([...data], LEGEND.flatMap(([, c]) => [c >> 16, (c >> 8) & 255, c & 255]));
    else if (type === 'tRNS') assert.ok(data.every((v) => v === 255));
    else assert.ok(data.equals(was[i][1]), `${type} is another`);
  }
  assert.throws(() => repaint(new Uint8Array(png), [1, 2, 3]), /colours, not 3/);
});

test('VM3 every number stands on its freeway, and every name on the map', () => {
  const near = (x, z) => {
    let best = Infinity;
    for (const [, p] of freeways.lines) for (let i = 2; i < p.length; i += 2) {
      const [ax, az, dx, dz] = [p[i - 2], p[i - 1], p[i] - p[i - 2], p[i + 1] - p[i - 1]];
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
    return best;
  };
  for (const n of NAMES) {
    if (n.kind === 'road') assert.ok(near(n.x, n.z) < 420, `${n.label} is ${Math.round(near(n.x, n.z))} m from any freeway`);
    assert.ok(n.x > PICTURE.minX && n.x < PICTURE.minX + PICTURE.size && n.z > PICTURE.minZ && n.z < PICTURE.minZ + PICTURE.size, n.label);
  }
  assert.ok(fs.statSync('data/street/freeways.json').size < 20000);
});

test('VM4 the phone says how far that is in feet and miles, whatever the zoom', () => {
  assert.deepEqual([0.12, 0.8, 6, 24, 100].map((mpp) => scaleBar(mpp)[1]), ['20 ft', '200 ft', '1000 ft', '1 mi', '5 mi']);
  for (let mpp = 0.12; mpp <= 100; mpp *= 1.1) assert.ok(scaleBar(mpp)[0] / mpp <= 90 && scaleBar(mpp)[0] / mpp > 25, `${mpp}`);
});
