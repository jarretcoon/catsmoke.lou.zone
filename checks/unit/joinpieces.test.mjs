// The meshes a landmark's pieces leave for one material become one again (src/districts/joinPieces.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { solidsOf } from './lib/districts-headless.mjs';

test('J1 the Showcase and the Casino Royale row leave no material in more than one mesh for the same shadow', async () => {
  const got = await solidsOf(['heroShowcase', 'heroRoyale']);
  for (const [id, b] of got.builders) {
    const seen = new Map();
    let meshes = 0;
    b.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh) && !o.isMesh) return;
      meshes++;
      if (!o.userData.lod || o.material.transparent) return;
      const key = `${o.material.uuid} ${o.castShadow} ${o.renderOrder}`;
      assert.ok(!seen.has(key), `${id}: a second mesh of one material`);
      seen.set(key, o);
      assert.ok(o.geometry.boundingSphere, `${id}: a joined mesh without its sphere is never culled`);
    });
    assert.ok(meshes < 34, `${id}: ${meshes} meshes`);
  }
});
