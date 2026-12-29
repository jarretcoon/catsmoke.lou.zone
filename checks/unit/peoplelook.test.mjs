// What a passer-by wears and how the hair sits (src/humanKit.ts): straps lie on the body, and no hair hangs in anybody's eyes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { solidsOf } from './lib/districts-headless.mjs';

const { THREE, game } = await solidsOf(['heroAllure'], '?district=strip&map=real', ['humanKit.ts']);
const { BONE, HEAD_C, HEAD_R, OPT, SLOT, bit, bodyGeometry, crowdBody } = game;

const TIERS = [['close', crowdBody(0, true)], ['near', crowdBody(0)]];
/** The parts as meshes, in the rest pose. */
const meshes = (parts) => {
  const all = new THREE.Group();
  for (const p of parts) all.add(new THREE.Mesh(p.g.clone().applyMatrix4(p.m), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
  all.updateMatrixWorld(true);
  return all;
};
const on = (part, id) => part.opt === 0 || (part.opt & bit(id)) !== 0;

for (const [name, body] of TIERS) {
  test(`${name}: the straps of a backpack and a shoulder bag lie on the chest, neither in it nor off it`, () => {
    const torso = meshes(body.parts.filter((p) => p.bone === BONE.spine && p.slot === SLOT.top && (p.opt === bit(OPT.torsoM) || p.opt === bit(OPT.torsoF))));
    for (const id of [OPT.backpack, OPT.bag]) {
      const straps = meshes(body.parts.filter((p) => p.bone === BONE.spine && p.opt === bit(id)));
      let seen = 0;
      for (let y = 1.12; y <= 1.4; y += 0.02) for (let x = -0.13; x <= 0.13; x += 0.01) {
        const ray = new THREE.Raycaster(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1), 0, 1.02);
        const strap = ray.intersectObject(straps, true)[0];
        const chest = ray.intersectObject(torso, true)[0];
        if (!strap || !chest) continue;
        seen++;
        const off = strap.point.z - chest.point.z;
        assert.ok(off > 0 && off < 0.028, `at ${x.toFixed(2)} ${y.toFixed(2)} the strap is ${(off * 1000).toFixed(0)} mm off the chest`);
      }
      assert.ok(seen > 40, `${seen} places seen`);
    }
  });

  test(`${name}: short hair and curls leave the eyes free and cover the crown`, () => {
    for (const id of [OPT.hShort, OPT.hCurly]) {
      const hair = meshes(body.parts.filter((p) => p.bone === BONE.head && p.slot === SLOT.hair && p.opt && on(p, id)));
      const face = meshes(body.parts.filter((p) => p.bone === BONE.head && p.slot === SLOT.skin && !p.opt));
      const first = (from, dir) => new THREE.Raycaster(from, dir.normalize()).intersectObjects([hair, face], true)[0];
      const isHair = (hit) => { let o = hit.object; while (o.parent) o = o.parent; return o === hair; };
      for (const ux of [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6]) for (const uy of [-0.6, -0.3, 0, 0.1, 0.17]) {
        const hit = first(new THREE.Vector3(HEAD_C[0] + ux * HEAD_R[0], HEAD_C[1] + uy * HEAD_R[1], 1), new THREE.Vector3(0, 0, -1));
        assert.ok(hit && !isHair(hit), `hair ${id} in front of the face at ${ux} ${uy}`);
      }
      for (const [x, z] of [[0, 0], [0.04, 0], [-0.04, 0], [0, -0.05], [0, 0.03]]) {
        const hit = first(new THREE.Vector3(x, 2.4, HEAD_C[2] + z), new THREE.Vector3(0, -1, 0));
        assert.ok(hit && isHair(hit), `hair ${id}: a bare patch on the crown at ${x} ${z}`);
      }
    }
  });
}

test('what a person costs to draw: the few beside the camera, and the many a little further', () => {
  const tris = (b) => bodyGeometry(b).index.count / 3;
  const [close, near] = TIERS.map(([, b]) => tris(b));
  assert.ok(close < 27000, `close: ${close} triangles`);
  assert.ok(near < 13000, `near: ${near} triangles`);
});
