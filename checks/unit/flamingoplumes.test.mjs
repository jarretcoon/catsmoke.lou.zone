// The Flamingo's three plumes: at their real places, the great flower on the corner, and built within what the district promised the loader.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solidsOf } from './lib/districts-headless.mjs';

test('P1 one mesh holds the three plumes, each at its own place and height', async () => {
  const { builders, THREE } = await solidsOf(['heroFlamingo']);
  const b = [...(builders.values?.() ?? builders)].find((x) => { let hit = false; (x.root ?? x).traverse?.((o) => { if (o.name === 'flamingo-plumes') hit = true; }); return hit; });
  assert.ok(b, 'the plumes are built');
  let mesh;
  (b.root ?? b).traverse((o) => { if (o.name === 'flamingo-plumes') mesh = o; });
  mesh.updateWorldMatrix(true, false);
  const p = mesh.geometry.getAttribute('position');
  const v = new THREE.Vector3();
  const boxes = { great: new THREE.Box3(), lotus: new THREE.Box3(), north: new THREE.Box3() };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
    assert.ok(Number.isFinite(v.x + v.y + v.z));
    boxes[v.z < -170 ? 'north' : v.z < -115 ? 'lotus' : 'great'].expandByPoint(v);
  }
  const say = Object.fromEntries(Object.entries(boxes).map(([k, q]) => [k, [q.min.toArray().map(Math.round), q.max.toArray().map(Math.round)]]));
  assert.ok(boxes.great.max.y > 19 && boxes.great.max.y < 23, JSON.stringify(say));
  assert.ok(boxes.lotus.max.y > 14 && boxes.lotus.max.y < 17, JSON.stringify(say));
  assert.ok(boxes.north.max.y > 31 && boxes.north.max.y < 35, JSON.stringify(say));
  // nothing of them hangs low enough over the sidewalk to meet a cat or a camera
  for (const q of Object.values(boxes)) assert.ok(q.min.y > 4.5, JSON.stringify(say));
  assert.ok(p.count < 40000, `${p.count} vertices`);
  let all = 0;
  (b.root ?? b).traverse((o) => { if (o.geometry) all += o.geometry.getAttribute('position').count * (o.isInstancedMesh ? o.count : 1); });
  console.log(JSON.stringify(say), p.count, all);
});
