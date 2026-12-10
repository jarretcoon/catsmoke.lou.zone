// The programs linked ahead of time (src/programPicks.ts, used by src/loading.ts). The Ready gate's set (the opening view) is what it was before the
// after-Ready set widened to the meshes distance culling has switched off: the old function is kept here as the oracle and run on the same scenes.
// A touch screen never takes the wide set at all (src/carEnterWarm.ts is started by main.ts only for `!touchUi`; the last test reads that).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { inFirstFrame } from '../../src/programPicks.ts';

// ---- the function as it stood in loading.ts before the change (first pass: traverseVisible; second pass: the late kinds only, for every mode)
function sig(o, m) {
  return [m.type, m.side, m.alphaTest > 0 ? 1 : 0, m.transparent ? 1 : 0, m.vertexColors ? 1 : 0, o.geometry?.attributes?.uv ? 1 : 0, o.geometry?.attributes?.color ? 1 : 0, m.customProgramCacheKey()].join('|');
}
const lateKind = (m) => (m.alphaTest > 0 && m.side === THREE.DoubleSide && !m.emissiveMap) || (m.vertexColors && m.customProgramCacheKey().length > 100) || (m.transparent && m.side === THREE.DoubleSide);
function oldInFirstFrame(scene, camera, wholeWorld = false) {
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const sigs = new Set();
  const picks = [];
  const take = (o, keep) => {
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const fresh = mats.filter(keep).map((m) => sig(o, m)).filter((s) => !sigs.has(s));
    if (!fresh.length) return;
    for (const s of fresh) sigs.add(s);
    picks.push(o);
  };
  scene.traverseVisible((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
    if (!wholeWorld && o.frustumCulled && !(o.isSprite ? frustum.intersectsSprite(o) : frustum.intersectsObject(o))) return;
    take(o, () => true);
  });
  scene.traverse((o) => {
    if (o.isMesh && o.material) take(o, (m) => m.isMeshStandardMaterial && lateKind(m));
  });
  return picks;
}

// a scene: some meshes in the view, some out of it, some switched off (their own flag, or a group's), of a handful of material kinds
function build(seed) {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 500);
  camera.position.set(0, 2, 0);
  camera.lookAt(0, 2, -100);
  const kinds = [
    () => new THREE.MeshBasicMaterial(),
    () => new THREE.MeshStandardMaterial(),
    () => new THREE.MeshStandardMaterial({ vertexColors: true }),
    () => new THREE.MeshStandardMaterial({ transparent: true, side: THREE.DoubleSide }),
    () => new THREE.MeshStandardMaterial({ alphaTest: 0.5, side: THREE.DoubleSide }),
    () => new THREE.MeshLambertMaterial(),
    () => new THREE.MeshPhysicalMaterial({ transmission: 0.5 }),
  ];
  const group = new THREE.Group();
  scene.add(group);
  for (let i = 0; i < 40; i++) {
    const g = new THREE.BoxGeometry(1, 1, 1);
    if (rnd() < 0.5) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const m = new THREE.Mesh(g, kinds[Math.floor(rnd() * kinds.length)]());
    const inView = rnd() < 0.4;
    m.position.set(inView ? (rnd() - 0.5) * 6 : (rnd() - 0.5) * 6, 2, inView ? -10 - rnd() * 40 : 30 + rnd() * 300); // behind the camera, or far off
    if (rnd() < 0.3) m.visible = false;
    (rnd() < 0.25 ? group : scene).add(m);
  }
  group.visible = rnd() < 0.5;
  return { scene, camera };
}

test('the Ready gate set (opening view): the very objects the old function picked, in the same order, on 200 scenes', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const { scene, camera } = build(seed);
    assert.deepEqual(inFirstFrame(scene, camera).children.map((o) => o.id), oldInFirstFrame(scene, camera).map((o) => o.id), `seed ${seed}`);
  }
});

test('the whole-world set: everything the old one had, in its order, then the hidden objects whose programs nothing before them had', () => {
  let widened = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const { scene, camera } = build(seed);
    const before = oldInFirstFrame(scene, camera, true).map((o) => o.id);
    const now = inFirstFrame(scene, camera, true).children.map((o) => o.id);
    assert.deepEqual(now.slice(0, before.length), before, `seed ${seed}: the old picks come first, unchanged`);
    const extra = now.slice(before.length).map((id) => scene.getObjectById(id));
    for (const o of extra) {
      let visible = true;
      for (let p = o; p; p = p.parent) if (!p.visible) visible = false;
      assert.equal(visible, false, `seed ${seed}: an object added by the wide set is one that was switched off`);
    }
    assert.equal(new Set(now).size, now.length, 'no object twice');
    if (extra.length) widened++;
  }
  assert.ok(widened > 20, `the wide set grew on ${widened} of 200 scenes`); // the scenes do hold culled-out meshes of kinds the visible ones lack
});

test('one pick per program: a hidden mesh of a kind a visible one has is not asked for again', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 500);
  camera.lookAt(0, 0, -1);
  const shown = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  shown.position.set(0, 0, -5);
  const hiddenSame = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  hiddenSame.visible = false;
  const hiddenOther = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial());
  hiddenOther.visible = false;
  scene.add(shown, hiddenSame, hiddenOther);
  assert.deepEqual(inFirstFrame(scene, camera).children, [shown]);
  assert.deepEqual(inFirstFrame(scene, camera, true).children, [shown, hiddenOther]);
});

test('the wide set is only asked for after Ready, by the desktop warm-up; the touch path never reaches it', () => {
  const src = (f) => fs.readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  // wholeWorldPicks has one user: carEnterWarm
  const users = fs.readdirSync(new URL('../../src/', import.meta.url), { recursive: true }).filter((f) => /\.ts$/.test(f) && src(f).includes('wholeWorldPicks') && !f.endsWith('loading.ts'));
  assert.deepEqual(users.map((f) => f.replaceAll('\\', '/')), ['carEnterWarm.ts']);
  // and carEnterWarm is started from one place, behind the desktop (and not-the-PR-check) condition
  const main = src('main.ts');
  const calls = [...main.matchAll(/warmCarEnter\(\{/g)];
  assert.equal(calls.length, 1);
  const before = main.slice(Math.max(0, calls[0].index - 400), calls[0].index);
  assert.match(before, /if \(!touchUi && import\.meta\.env\.MODE !== 'check'\)/);
  // the gate calls (warmEarly, warmWorld) ask for the opening view's set: no `true` argument
  const loading = src('loading.ts');
  const asks = [...loading.matchAll(/inFirstFrame\(([^)]*)\)/g)].map((m) => m[1]);
  assert.deepEqual(asks.sort(), ['scene, camera', 'scene, camera', 'scene, camera, true']);
});
