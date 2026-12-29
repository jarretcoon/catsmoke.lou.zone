// Shadow shaders and first use are taken before a district shows (src/streaming/firstUse.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GpuQueue, QUEUE_WAIT_MS, programsOf, shadowPrograms, shadowSig, useOnce } from '../../src/streaming/firstUse.ts';

const program = () => ({ asked: 0, isReady: () => true, getUniforms() { this.asked++; }, getAttributes() {} });
function fakeRenderer() {
  const kept = new Map();
  const worn = [];
  const r = {
    shadowMap: { enabled: true },
    target: null,
    getRenderTarget: () => r.target,
    setRenderTarget: (t) => { r.target = t; },
    properties: { get: (m) => { if (!kept.has(m)) kept.set(m, {}); return kept.get(m); } },
    compile(root, _camera, scene) { root.traverse((o) => worn.push({ o, depth: o.material, fog: scene.fog, target: r.target })); },
  };
  return { r, worn };
}
const caster = (mat, Kind = THREE.Mesh, ...rest) => { const m = new Kind(new THREE.BoxGeometry(), mat, ...rest); m.castShadow = true; return m; };

test('each kind of shadow is asked for once, in its own depth material, and everything is put back', () => {
  const { r, worn } = fakeRenderer();
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0, 1, 2);
  const plain = new THREE.MeshStandardMaterial();
  const root = new THREE.Group();
  const quiet = new THREE.Mesh(new THREE.BoxGeometry(), plain); // casts none
  const leaf = new THREE.MeshStandardMaterial({ map: new THREE.Texture(), alphaTest: 0.5, side: THREE.DoubleSide });
  root.add(caster(plain), caster(plain.clone()), quiet, caster(plain, THREE.InstancedMesh, 2), caster(leaf));
  const made = shadowPrograms(r, scene, new THREE.Camera(), [root]);
  assert.equal(made.length, 3);
  assert.ok(worn.every((w) => w.depth.isMeshDepthMaterial && w.fog === null && w.target !== null));
  assert.equal(worn.find((w) => w.o === root.children[0]).depth.side, THREE.BackSide);
  assert.equal(root.children[0].material, plain);
  assert.equal(root.children[4].material, leaf);
  assert.ok(scene.fog && r.target === null);
  assert.ok(made.every((d) => d.map === null), 'no district picture is held');
  assert.equal(shadowPrograms(r, scene, new THREE.Camera(), [root]).length, 0, 'the same kinds are not made again');
});

test('people, trees and plain walls need different shadow shaders', () => {
  const m = new THREE.MeshStandardMaterial();
  const sigs = [caster(m), caster(m, THREE.InstancedMesh, 1), caster(m, THREE.SkinnedMesh), caster(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }))].map((o) => shadowSig(o, o.material));
  assert.equal(new Set(sigs).size, 4);
});

test('a program is asked about once', () => {
  const { r } = fakeRenderer();
  const mesh = caster(new THREE.MeshStandardMaterial());
  const p = program();
  r.properties.get(mesh.material).programs = new Map([['a', p]]);
  const list = programsOf(r, [mesh]);
  assert.deepEqual(list, [p]);
  for (const x of [...list, p]) useOnce(x);
  assert.equal(p.asked, 1);
  assert.equal(programsOf(r, [mesh]).length, 0);
});

test('the GPU queue is empty once what was queued before the first question is done, and never holds the page', async () => {
  const made = [];
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, lost: false, flushed: 0,
    fenceSync() { const s = { done: false, gone: false }; made.push(s); return gl.lost ? null : s; },
    getSyncParameter: (s) => (s.done ? 3 : 4), deleteSync(s) { s.gone = true; }, flush() { gl.flushed++; }, isContextLost: () => gl.lost,
  };
  const q = new GpuQueue({ getContext: () => gl });
  assert.equal(q.done(), false);
  assert.equal(q.done(), false);
  assert.equal(made.length, 1, 'one marker, however often it is asked');
  assert.equal(gl.flushed, 1, 'the marker is sent off, or it would never come back');
  made[0].done = true;
  assert.equal(q.done(), true);
  assert.ok(made[0].gone);
  assert.equal(q.done(), true, 'more questions in the same frame need no new marker');
  assert.equal(made.length, 1);
  await null;
  assert.equal(q.done(), false, 'the next question is about what is queued by then');
  q.drop();
  assert.ok(made[1].gone);
  gl.lost = true;
  assert.equal(q.done(), true, 'a lost graphics context has nothing to wait for');
  assert.equal(new GpuQueue({}).done(), true);
});

test('a browser that never says the queue is empty holds a district back once, and only for a while', async () => {
  let now = 1e9;
  const made = [];
  const gl = { SYNC_STATUS: 1, SIGNALED: 2, SYNC_GPU_COMMANDS_COMPLETE: 3, flush() {}, isContextLost: () => false, fenceSync() { made.push(1); return {}; }, getSyncParameter: () => 0, deleteSync() {} };
  const queue = () => new GpuQueue({ getContext: () => gl }, () => now);
  const q = queue();
  assert.equal(q.done(), false);
  now += QUEUE_WAIT_MS - 1;
  assert.equal(q.done(), false);
  now += 1;
  assert.equal(q.done(), true);
  assert.equal(q.gaveUp, 1);
  await null;
  assert.equal(q.done(), true, 'the next shader does not wait again');
  assert.equal(queue().done(), true, 'nor does the next district');
  assert.equal(made.length, 1);
  now += 60000;
  assert.equal(queue().done(), false, 'and later it is asked again');
});
