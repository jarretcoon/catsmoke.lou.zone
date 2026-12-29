// What the big walls outside hide (src/realMap/cover.ts, src/streaming/coverWalls.ts and hideCovered in partCull.ts): nothing that can be seen is left out.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import * as THREE from 'three';
import { readWalls } from '../../src/streaming/coverWalls.ts';
import { PartCull, reachOf } from '../../src/streaming/partCull.ts';

const plain = () => new THREE.MeshBasicMaterial();
const mesh = (w, h, d, x, y, z, material = plain()) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
};
/** A district of `things`, built and measured. */
function district(cull, things) {
  const mount = new THREE.Group();
  mount.add(...things);
  for (const _ of readWalls(mount));
  const { min, max } = new THREE.Box3().setFromObject(mount);
  cull.add(mount, { minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z });
  cull.measure();
  return mount;
}
const cameraAt = (x, y, z, tx, ty, tz) => {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 305);
  c.position.set(x, y, z);
  c.lookAt(tx, ty, tz);
  c.updateMatrixWorld(true);
  return c;
};
const ahead = () => cameraAt(0, 2, 0, 0, 2, -10);

test('a hotel hides what stands behind it, and nothing before it, over it or beside it; and it is all back afterwards', () => {
  const cull = new PartCull();
  const hotel = mesh(60, 20, 10, 0, 10, -50);
  const behind = mesh(4, 4, 4, 0, 2, -80);
  const before = mesh(4, 4, 4, 0, 2, -30);
  const over = mesh(4, 40, 4, 0, 22, -80);
  const beside = mesh(8, 4, 4, 48, 2, -80);
  const sign = mesh(6, 2, 0.02, 0, 10, -44.98); // on its front
  const all = [hotel, behind, before, over, beside, sign];
  district(cull, all);
  cull.hideCovered(ahead());
  assert.deepEqual(all.map((m) => m.visible), [true, false, true, true, true, true]);
  assert.equal(cull.covered.things, 1);
  cull.showBehind();
  assert.ok(all.every((m) => m.visible));
  cull.coverOn = false;
  cull.hideCovered(ahead());
  assert.ok(behind.visible);
});

test('a whole district behind it goes at once, but never one with a light in it', () => {
  const cull = new PartCull();
  district(cull, [mesh(80, 30, 10, 0, 15, -50), mesh(300, 1, 300, 0, -0.5, 0)]);
  const dark = district(cull, [mesh(4, 4, 4, 0, 2, -90), mesh(4, 4, 4, 6, 2, -90)]);
  const lit = district(cull, [mesh(4, 4, 4, 0, 2, -90), new THREE.PointLight()]);
  cull.hideCovered(ahead());
  assert.deepEqual([dark.visible, lit.visible], [false, true]);
  cull.showBehind();
  assert.ok(dark.visible);
});

test('glass, a fence with holes, a wall that is not drawn or has gone somewhere else, and the back of a one-sided wall hide nothing', () => {
  const glass = Object.assign(plain(), { transparent: true });
  const fence = Object.assign(plain(), { alphaTest: 0.5 });
  const holes = plain();
  holes.userData.holes = true;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), plain());
  sheet.position.set(0, 0, -50);
  sheet.rotation.y = Math.PI;
  const shows = (wall, change = () => {}) => {
    const cull = new PartCull();
    const thing = mesh(4, 4, 4, 0, 2, -80);
    const group = new THREE.Group();
    group.add(wall);
    const mount = district(cull, [group, thing]);
    change(wall, group);
    mount.updateMatrixWorld(true);
    cull.hideCovered(ahead());
    return thing.visible;
  };
  const wall = (m) => mesh(80, 60, 1, 0, 0, -50, m);
  assert.ok(!shows(wall()), 'a plain one does');
  for (const m of [glass, fence, holes]) assert.ok(shows(wall(m)));
  assert.ok(shows(wall(), (w) => (w.visible = false)));
  assert.ok(shows(wall(), (_, g) => (g.visible = false)), 'the panels of an open doorway are put away as a group');
  assert.ok(shows(wall(), (w) => (w.position.x = 200)));
  assert.ok(shows(sheet));
  sheet.material.side = THREE.DoubleSide;
  assert.ok(!shows(sheet));
});

test('a long thing is left out when each of its pieces is hidden, though the box round it is not', () => {
  const cull = new PartCull();
  // two posts of one mesh, each behind a wall of its own; between them there is nothing
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 4, 2), plain(), 2);
  [-30, 30].forEach((x, i) => posts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 2, -80)));
  posts.computeBoundingSphere();
  const [left, right] = [mesh(16, 20, 2, -19, 5, -50), mesh(16, 20, 2, 19, 5, -50)];
  district(cull, [left, right, posts]);
  cull.hideCovered(ahead());
  assert.ok(!posts.visible);
  cull.showBehind();
  // once a copy has moved, the pieces are not where they were
  posts.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 2, -80));
  posts.instanceMatrix.needsUpdate = true;
  cull.hideCovered(ahead());
  assert.ok(posts.visible);
});

test('copies that were put somewhere else after three had looked at them are drawn where they are, and only left out by where they are', () => {
  const cull = new PartCull();
  const wheel = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1), plain(), 1);
  wheel.setMatrixAt(0, new THREE.Matrix4());
  wheel.computeBoundingSphere(); // drawn once at the middle of the world
  wheel.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 1, -20));
  wheel.instanceMatrix.needsUpdate = true;
  district(cull, [mesh(80, 60, 1, 0, 0, -50), wheel]);
  assert.ok(wheel.boundingSphere.center.distanceTo(new THREE.Vector3(3, 1, -20)) < 0.1);
  cull.hideCovered(ahead());
  assert.ok(wheel.visible);
  // it goes behind the wall: left out once it has been measured there, and not before
  wheel.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 1, -90));
  wheel.instanceMatrix.needsUpdate = true;
  cull.hideCovered(ahead());
  assert.ok(wheel.visible);
  cull.measure();
  cull.hideCovered(ahead());
  assert.ok(!wheel.visible);
  cull.showBehind();
  // and back before it: at once
  wheel.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 1, -20));
  wheel.instanceMatrix.needsUpdate = true;
  cull.hideCovered(ahead());
  assert.ok(wheel.visible);
});

test('copies keep the room that was given them by hand', () => {
  const cull = new PartCull();
  const jets = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.1, 1), plain(), 1);
  jets.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -80));
  jets.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 30, -80), 60);
  district(cull, [mesh(80, 30, 1, 0, 10, -50), jets]);
  assert.equal(jets.boundingSphere.radius, 60);
  cull.hideCovered(ahead());
  assert.ok(jets.visible);
});

test('room given by hand to what a shader moves about counts, and so does a shape that is changed later', () => {
  const cull = new PartCull();
  const jets = mesh(4, 0.2, 4, 0, 0.1, -80);
  jets.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 30, 0), 60); // the water goes over the hotel
  const sheet = mesh(4, 4, 4, 0, 2, -80);
  const [wall, thin] = [mesh(80, 30, 1, 0, 10, -50), mesh(80, 30, 1, 0, 10, -55)];
  district(cull, [wall, thin, jets, sheet]);
  cull.hideCovered(ahead());
  assert.deepEqual([jets.visible, sheet.visible], [true, false]);
  cull.showBehind();
  sheet.geometry.attributes.position.needsUpdate = true;
  cull.hideCovered(ahead());
  assert.ok(sheet.visible);
  cull.showBehind();
  for (const w of [wall, thin]) w.geometry = new THREE.BoxGeometry(1, 1, 1); // a hole is cut in them
  const other = mesh(4, 4, 4, 0, 2, -80);
  district(cull, [other]);
  cull.hideCovered(ahead());
  assert.ok(other.visible);
});

test('a car behind a hotel is left out; one with a light on it, or a name over it that is drawn through walls, is not', () => {
  const cull = new PartCull();
  const scene = new THREE.Scene();
  const hotel = district(cull, [mesh(80, 30, 10, 0, 15, -50), mesh(300, 1, 300, 0, -0.5, 0)]); // (and the ground it stands on)
  const car = (more = []) => {
    const g = new THREE.Group();
    g.add(mesh(2, 1.5, 4.5, 0, 0.8, 0), ...more);
    g.position.set(0, 0, -80);
    return g;
  };
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false }));
  const cars = [car(), car([new THREE.SpotLight()]), car([label])];
  scene.add(hotel, ...cars);
  scene.updateMatrixWorld(true);
  cull.hideCovered(ahead(), scene);
  assert.deepEqual(cars.map((c) => c.visible), [false, true, true]);
  cull.showBehind();
  assert.ok(cars[0].visible);
  assert.equal(reachOf(cars[1]), -1);
  assert.ok(reachOf(cars[0]) > 2.4 && reachOf(cars[0]) < 6);
});

test('whatever is left out cannot be seen, from four thousand places among walls that stand anywhere', () => {
  let seed = 7;
  const r = (a, b) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const ray = new THREE.Raycaster();
  const from = new THREE.Vector3();
  let left = 0;
  for (let town = 0; town < 80; town++) {
    const cull = new PartCull();
    // boxes that are turned: their faces stand at every angle, and share their edges
    const walls = Array.from({ length: 5 }, () => {
      const w = mesh(r(8, 50), r(6, 40), r(4, 30), r(-60, 60), r(0, 12), r(-60, 60));
      w.rotation.set(town % 2 ? r(-0.3, 0.3) : 0, r(0, 6), 0);
      return w;
    });
    const things = Array.from({ length: 24 }, () => mesh(r(0.5, 9), r(0.5, 9), r(0.5, 9), r(-90, 90), r(0, 10), r(-90, 90)));
    district(cull, [...walls, ...things]);
    for (let look = 0; look < 50; look++) {
      const camera = cameraAt(r(-70, 70), r(0.4, 9), r(-70, 70), r(-50, 50), r(-4, 12), r(-50, 50));
      cull.hideCovered(camera);
      const gone = things.filter((t) => !t.visible);
      cull.showBehind();
      if (look % 10) continue;
      camera.getWorldPosition(from);
      const view = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      for (const t of gone) {
        left++;
        const others = [...walls, ...things.filter((o) => o !== t)]; // (the larger of the things are walls themselves)
        const p = t.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 1) {
          const at = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(t.matrixWorld);
          const on = at.clone().applyMatrix4(view);
          if (Math.abs(on.x) > 1 || Math.abs(on.y) > 1 || Math.abs(on.z) > 1) continue;
          const d = at.distanceTo(from);
          ray.set(from, at.clone().sub(from).normalize());
          ray.far = d - 1e-3;
          assert.ok(ray.intersectObjects(others, false).length, `town ${town}, look ${look}: a corner of something that was left out is in plain sight`);
        }
      }
    }
  }
  assert.ok(left > 400, `${left} things were left out: enough to say so`);
});

test('every shader that leaves out some of its pixels is see-through, not lit walls, or says that it has holes', () => {
  const root = path.resolve(import.meta.dirname, '../../src');
  // each of these was looked at: how a wall with holes in it is kept from counting as solid
  const KNOWN = {
    'catLook.ts': 'fur, see-through', 'driveFx.ts': 'see-through', 'world/fireworks.ts': 'see-through', 'farRing.ts': 'a shader of its own', 'humanKit.ts': 'people move', 'sightLine.ts': 'its users say so',
    'metro/houseKit.ts': 'userData.holes', 'districts/heroSphereDay.ts': 'a shader of its own', 'world/airport.ts': 'a shader of its own', 'world/facadeShader.ts': 'userData.holes', 'world/interiorKit.ts': 'copies',
    'world/parisIcons.ts': 'a shader of its own', 'world/sphere/inside/screen.ts': 'a shader of its own', 'world/sphere/skinShows.ts': 'a shader of its own',
  };
  const found = fs.readdirSync(root, { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => f.endsWith('.ts') && /\bdiscard;/.test(fs.readFileSync(path.join(root, f), 'utf8')));
  assert.deepEqual(found.filter((f) => !KNOWN[f]), [], 'a new shader with `discard`: set `userData.holes = true` on its material (streaming/coverWalls.ts), then add it here');
  for (const f of ['world/facadeShader.ts', 'world/sightWindow.ts']) assert.match(fs.readFileSync(path.join(root, f), 'utf8'), /userData\.holes = true/);
});
