// Where a road widens past its own way, the people beside it stay on the sidewalk that is drawn (resortFronts.ts ontoSidewalks).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import * as R from '../../src/world/realScale.ts';
import { buildDistrict } from '../../src/world/roadGen.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { offLanes, ontoSidewalks } from '../../src/world/resortFronts.ts';
import { carriageway, clipAcross, onSidewalkSteps, roadGrid } from '../../src/districts/stripClip.ts';
import { allAtOnce } from '../../src/world/steps.ts';

const walk = (points) => ({ id: 'w', kind: 'sidewalk', points, width: 2, y: 0.15, density: 5, flow: 0 });

test('a walk moves out with the sidewalk where the road is wider, and back after', () => {
  const wide = (z) => z > 20 && z < 40;
  const [w] = ontoSidewalks([walk([0, 0, 0, 60])], (x, z) => x < (wide(z) ? 2 : -1), (x, z) => (wide(z) ? x >= 2 && x < 5 : x >= -1 && x < 2));
  for (let i = 0; i < w.points.length; i += 2) if (wide(w.points[i + 1])) assert.ok(w.points[i] >= 2 && w.points[i] < 5, `${w.points[i]} at ${w.points[i + 1]}`);
  assert.deepEqual([w.points.slice(0, 2), w.points.slice(-2)], [[0, 0], [0, 60]]);
});

test('a driveway is still walked straight across, and an untouched walk comes back as it was', () => {
  const across = walk([0, 0, 0, 60]);
  const drive = (x, z) => z > 28 && z < 34; // asphalt on both sides, no sidewalk to move to
  assert.equal(ontoSidewalks([across], drive, (x, z) => !drive(x, z))[0], across);
});

test('beside the Boulevard from Mandalay Bay to the sign, hardly anybody is left on the asphalt', () => {
  const read = (f) => JSON.parse(fs.readFileSync(`data/osm/chunks/south/${f}`, 'utf8'));
  const chunks = fs.readdirSync('data/osm/chunks/south').filter((f) => /^e(-01|\+00)_n(-0[12]|\+00)\.json$/.test(f)).sort().map(read)
    .map((c) => ({ ...c, ways: c.ways.filter((w) => !w.tags.bridge) }));
  const args = { sets: [{ id: 'south', chunks }], cut: [-460, 2300, 440, 4030], ground: { y: R.y } };
  const drawn = clipAcross(buildDistrict({ id: 's1', ...args, origin: { x: 0, z: 0 } }));
  const paths = pathsOf(args);
  const [road, side] = [roadGrid(drawn, carriageway), roadGrid(drawn, (m) => m === 'sidewalk')];
  const astray = (walks) => {
    let m = 0;
    for (const w of walks)
      for (let i = 0; i + 3 < w.points.length; i += 2) {
        const [a, b, c, d] = w.points.slice(i, i + 4);
        const len = Math.hypot(c - a, d - b);
        for (let s = 0; s < len; s++) if (road(a + ((c - a) * s) / len, b + ((d - b) * s) / len) && !side(a + ((c - a) * s) / len, b + ((d - b) * s) / len)) m++;
      }
    return m;
  };
  const before = offLanes(paths.walkways, paths.lanes);
  const after = offLanes(allAtOnce(onSidewalkSteps(before, drawn, 0, 0)), paths.lanes);
  // (what is left is a yard or two at a corner; the walks themselves go out with the road's edge since 12-28, so there is less to move)
  assert.ok(astray(after) < 100 && astray(after) < astray(before), `${astray(before)} m before, ${astray(after)} m after`);
});
