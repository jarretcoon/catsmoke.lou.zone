// The ground of the private terminals (src/districts/westAirPlan.ts): its asphalt is the top layer, whoever else lays ground there. The Boulevard's frontage laid the old building
// site's gravel over all of it, a sheet that is drawn after the asphalt and wins where the two lie within centimetres.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as S from '../../src/districts/westAirPlan.ts';
import { inRing } from '../../src/districts/airportPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';

test('WG1 no gravel over the campus’s asphalt', async () => {
  const out = await solidsOf(['heroWestAir', 's1Boulevard', 'airport', 'strip'], '?map=real', []);
  const ray = new out.THREE.Raycaster();
  const sheets = [];
  for (const [id, b] of out.builders) {
    b.mount.updateMatrixWorld(true);
    b.mount.traverse((o) => { if (o.isMesh && /gravel|dirt|stones/.test(o.name)) sheets.push([id, o, new out.THREE.Box3().setFromObject(o)]); });
  }
  assert.ok(sheets.length > 3, `${sheets.length} sheets of gravel looked at`);
  const over = [];
  let n = 0;
  for (let x = 22; x < 190; x += 12) for (let z = 3362; z < 3482; z += 12) {
    if (!inRing(x, z, S.ASPHALT)) continue;
    n++;
    ray.set(new out.THREE.Vector3(x, 2, z), new out.THREE.Vector3(0, -1, 0));
    for (const [id, o, box] of sheets) {
      if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z) continue;
      o.material.side = out.THREE.DoubleSide;
      if (ray.intersectObject(o, false).length) over.push(`${id} ${o.name} at ${x}, ${z}`);
    }
  }
  assert.ok(n > 60 && !over.length, `${over.length} of ${n} spots under gravel: ${over.slice(0, 3).join('; ')}`);
});
