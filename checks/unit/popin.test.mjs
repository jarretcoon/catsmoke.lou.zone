// The pop-in counter (src/popin.ts): what counts as an arrival inside the view, what does not, and that sampling changes nothing.
// Plain node --test, no browser: node scripts/check.mjs runs it in shard 1, `bun run unit` runs it by hand.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { PopinCounter, POPIN_RADIUS_M } from '../../src/popin.ts';

const geo = new THREE.BoxGeometry(2, 2, 2);
const mat = new THREE.MeshBasicMaterial();
/** A box (radius 1.73 m) at (x, y, z). */
const box = (x, y, z, name = '') => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.name = name;
  return m;
};
/** A camera at the origin looking down -z (60 degrees, 16:9), far 2000 m. */
const camera = () => {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};
const setup = () => {
  const scene = new THREE.Scene();
  const cam = camera();
  const counter = new PopinCounter();
  const resident = box(0, 0, -50, 'resident');
  scene.add(resident);
  counter.sample(scene, cam); // the baseline
  return { scene, cam, counter, resident };
};

test('the first sample is a baseline: what is already there is not an arrival', () => {
  const scene = new THREE.Scene();
  scene.add(box(0, 0, -20), box(5, 0, -40));
  const counter = new PopinCounter();
  assert.equal(counter.sample(scene, camera()), 0);
  assert.equal(counter.report().total, 0);
  assert.equal(counter.report().samples, 0);
});

test('a mesh added in view and near counts once, with its distance and source', () => {
  const { scene, cam, counter } = setup();
  const g = new THREE.Group();
  g.name = 'Lucky Dragon';
  g.add(box(0, 0, -100));
  scene.add(g);
  assert.equal(counter.sample(scene, cam), 1);
  assert.equal(counter.sample(scene, cam), 0, 'the same state sampled again is not another arrival');
  const r = counter.report();
  assert.equal(r.total, 1);
  assert.equal(r.samples, 2);
  assert.deepEqual(r.bySource, [{ source: 'Lucky Dragon', count: 1 }]);
  assert.deepEqual(r.byDistance.map((b) => [b.upToM, b.count]), [[25, 0], [50, 0], [100, 1], [150, 0], [175, 0], [200, 0]]);
  assert.deepEqual(r.byInfo, [{ info: 'BoxGeometry 24 vertices, MeshBasicMaterial, in Lucky Dragon', count: 1 }]);
  assert.equal(r.first[0].sample, 1);
  assert.ok(Math.abs(r.first[0].distance - (100 - Math.sqrt(3))) < 0.2, `distance ${r.first[0].distance}`);
});

test('behind the camera, outside the view or beyond the radius: not counted', () => {
  const { scene, cam, counter } = setup();
  scene.add(box(0, 0, 60, 'behind'), box(400, 0, -20, 'off to the side'), box(0, 0, -(POPIN_RADIUS_M + 30), 'far'));
  assert.equal(counter.sample(scene, cam), 0);
  assert.equal(counter.report().total, 0);
});

test('the radius is measured to the nearest point of the object, not its centre', () => {
  const { scene, cam, counter } = setup();
  const big = new THREE.Mesh(new THREE.BoxGeometry(100, 20, 100), mat); // radius about 112 m
  big.position.set(0, 0, -(POPIN_RADIUS_M + 60)); // centre 260 m away, nearest point about 148 m
  scene.add(big);
  assert.equal(counter.sample(scene, cam), 1);
});

test('turning the camera or driving toward a mesh that was already present is not an arrival', () => {
  const { scene, cam, counter } = setup();
  const far = box(0, 0, 300, 'behind and far'); // present but out of view and out of range
  scene.add(far);
  counter.sample(scene, cam); // outside the view: not counted, but now present
  cam.rotation.y = Math.PI; // turn round: it is now in view
  cam.position.z = 150; // and 150 m from it
  cam.updateMatrixWorld();
  assert.equal(counter.sample(scene, cam), 0);
  assert.equal(counter.report().total, 0);
});

test('switching a hidden object on counts; so does removing and adding it again', () => {
  const { scene, cam, counter } = setup();
  const hidden = box(0, 0, -80, 'interior');
  hidden.visible = false;
  scene.add(hidden);
  assert.equal(counter.sample(scene, cam), 0, 'hidden: not present');
  hidden.visible = true;
  assert.equal(counter.sample(scene, cam), 1);
  scene.remove(hidden);
  assert.equal(counter.sample(scene, cam), 0);
  scene.add(hidden);
  assert.equal(counter.sample(scene, cam), 1, 'a district that is thrown away and built again pops in again');
});

test('a group switched off hides everything under it', () => {
  const { scene, cam, counter } = setup();
  const g = new THREE.Group();
  g.add(box(0, 0, -70), box(2, 0, -90));
  g.visible = false;
  scene.add(g);
  counter.sample(scene, cam);
  g.visible = true;
  assert.equal(counter.sample(scene, cam), 2);
});

test('userData.popin on the object or an ancestor excuses an arrival and is counted apart', () => {
  const { scene, cam, counter } = setup();
  const crowd = new THREE.Group();
  crowd.userData.popin = 'fade';
  crowd.add(box(0, 0, -60));
  const swapped = box(3, 0, -70);
  swapped.userData.popin = 'swap';
  scene.add(crowd, swapped, box(-3, 0, -80, 'real'));
  assert.equal(counter.sample(scene, cam), 1);
  const r = counter.report();
  assert.equal(r.total, 1);
  assert.deepEqual(r.excused, { fade: 1, swap: 1 });
  assert.deepEqual(r.bySource, [{ source: 'real', count: 1 }]);
});

test('an unnamed mesh is reported by its type; the report is sorted and the event list is capped', () => {
  const scene = new THREE.Scene();
  const cam = camera();
  const counter = new PopinCounter({ keep: 3 });
  counter.sample(scene, cam);
  for (let i = 0; i < 5; i++) scene.add(box(0, 0, -30 - i * 5, 'a'));
  scene.add(box(0, 0, -20), box(0, 0, -22));
  scene.add(box(0, 0, -25, 'b'));
  counter.sample(scene, cam);
  const r = counter.report();
  assert.equal(r.total, 8);
  assert.deepEqual(r.bySource, [
    { source: 'a', count: 5 },
    { source: 'Mesh', count: 2 },
    { source: 'b', count: 1 },
  ]);
  assert.equal(r.first.length, 3);
});

test('instanced meshes are drawn objects too; a sprite is an effect and is excused as fx without a mark', () => {
  const { scene, cam, counter } = setup();
  const inst = new THREE.InstancedMesh(geo, mat, 2);
  inst.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -60));
  inst.setMatrixAt(1, new THREE.Matrix4().makeTranslation(4, 0, -62));
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial());
  sprite.position.set(0, 0, -40);
  scene.add(inst, sprite);
  assert.equal(counter.sample(scene, cam), 1);
  assert.deepEqual(counter.report().excused, { fx: 1 });
  assert.match(counter.report().first[0].info, /^BoxGeometry 24 vertices, MeshBasicMaterial$/);
});

test('lights, empty groups and an object without a drawable are not objects that pop in', () => {
  const { scene, cam, counter } = setup();
  scene.add(new THREE.PointLight(0xffffff, 1, 30), new THREE.Group(), new THREE.Object3D());
  assert.equal(counter.sample(scene, cam), 0);
});

test('reset makes the next sample a new baseline', () => {
  const { scene, cam, counter } = setup();
  scene.add(box(0, 0, -50, 'x'));
  counter.sample(scene, cam);
  assert.equal(counter.report().total, 1);
  counter.reset();
  assert.equal(counter.report().total, 0);
  assert.equal(counter.sample(scene, cam), 0, 'everything present now is the baseline');
});

test('sampling draws nothing from Math.random and leaves the scene as it was', () => {
  const { scene, cam, counter } = setup();
  scene.add(box(0, 0, -60, 'new'));
  const before = JSON.stringify(scene.children.map((c) => [c.id, c.position.toArray(), c.visible]));
  const random = Math.random;
  Math.random = () => {
    throw new Error('Math.random drawn while sampling');
  };
  try {
    assert.equal(counter.sample(scene, cam), 1);
  } finally {
    Math.random = random;
  }
  assert.equal(JSON.stringify(scene.children.map((c) => [c.id, c.position.toArray(), c.visible])), before);
});

// ---------------------------------------------------------------- scripts/popin-run.mjs (the table and the options; the run itself needs a browser)
import { parseArgs, renderReport } from '../../scripts/popin-run.mjs';

test('popin-run: options and the table', () => {
  assert.deepEqual(parseArgs([]), { seconds: 60, sprint: false, gpu: false, max: null, out: null, dist: 'dist-check' });
  const o = parseArgs(['--seconds=30', '--sprint', '--max=0', '--gpu', '--out=x.json']);
  assert.equal(o.seconds, 30);
  assert.equal(o.sprint, true);
  assert.equal(o.max, 0);
  assert.equal(parseArgs(['--seconds=abc']).seconds, 60, 'a bad number falls back to the default');
  const text = renderReport(
    { samples: 3600, total: 3, excused: { fade: 2 }, bySource: [{ source: 'pickups', count: 2 }, { source: 'guards', count: 1 }], byInfo: [{ info: 'BoxGeometry 24 vertices, MeshStandardMaterial', count: 3 }], byDistance: [{ upToM: 100, count: 1 }, { upToM: 200, count: 2 }], first: [{ sample: 12, id: 7, source: 'pickups', type: 'Mesh', info: 'BoxGeometry 24 vertices, MeshStandardMaterial', distance: 160.9344 }] },
    { seconds: 60, sprint: false, movedM: 804.672, radiusM: 200, renderer: 'software' },
  );
  assert.match(text, /0\.50 mi walked/);
  assert.match(text, /Arrivals inside the view within 200 m: 3 \(excused: 2 fade\)/);
  assert.match(text, /\| pickups \| 2 \|/);
  assert.match(text, /\| BoxGeometry 24 vertices, MeshStandardMaterial \| 3 \|/);
  assert.match(text, /By distance \(nearest point\): 0\.062 mi 1, 0\.124 mi 2/);
  assert.match(text, /12: pickups \(Mesh: BoxGeometry 24 vertices, MeshStandardMaterial\), 0\.100 mi/);
});
