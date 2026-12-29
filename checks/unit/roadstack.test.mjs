// All the lanes of a road tile in one mesh (src/world/roadStack.ts, roadKit.ts): every kind of road in the city's data has a layer, and every corner has its own road's.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';
import { linesOf, lookOf, parseRoadKey, roadMeshes } from '../../src/world/roadKit.ts';
import { CYCLE_PX, halfCover, LAYER_M, LAYER_PX, layerFor, MOST_LOOKS, paintLook } from '../../src/world/roadStack.ts';
import { roadNames } from './lib/road-names.mjs';

const at = (px, across, x) => {
  const y = Math.floor((across / LAYER_M + 0.5) * LAYER_PX);
  return [...px.subarray((y * CYCLE_PX + x) * 4, (y * CYCLE_PX + x) * 4 + 3)];
};
const isYellow = ([r, g, b]) => r > 180 && g > 140 && b < 90;
const isWhite = ([r, g, b]) => r > 200 && g > 200 && b > 200;
const isPale = ([r, g, b]) => r > 105 && r < 165 && r - b > 4 && r - b < 18;
const isJoint = ([r]) => r > 70 && r < 85;
const isAsphalt = ([r, g, b]) => r > 70 && r < 95 && Math.abs(r - b) < 12;

test('there is a layer for every kind of road in the data, with room to spare', async () => {
  const names = await roadNames(readdirSync, readFileSync);
  assert.ok(names.size > 40, `${names.size} names read`);
  const looks = new Set([...names].map((n) => lookOf(parseRoadKey(n)).key).map((k) => `${k.lanes}|${JSON.stringify(linesOf(k))}|${k.concrete}`));
  assert.ok(looks.size <= MOST_LOOKS, `${looks.size} kinds, room for ${MOST_LOOKS}`);
});

test('the paint is where the plan has it: each line at its distance from the middle, dashes a quarter of the cycle', () => {
  for (const name of ['road/P9/one/3', 'road/P10/two/4', 'road/P10/two-turn/5', 'road/P1/one/7', 'road/P1/one/4/concrete', 'road/P2/one/5/concrete']) {
    const k = parseRoadKey(name);
    const px = new Uint8Array(CYCLE_PX * LAYER_PX * 4);
    paintLook(px, 1, k.lanes, linesOf(k), k.concrete);
    const isGround = k.concrete ? isPale : isAsphalt;
    for (const l of linesOf(k)) {
      const dash = at(px, l.o, 5);
      assert.ok(l.colour === '#e2b523' ? isYellow(dash) : isWhite(dash), `${name} at ${l.o}: ${dash}`);
      const gap = at(px, l.o, CYCLE_PX - 5);
      assert.equal(isGround(gap) || (!!k.concrete && isJoint(gap)), l.dashed, `${name} at ${l.o} in the gap: ${gap}`);
    }
    assert.ok(isGround(at(px, halfCover(k.lanes) - 0.1, 5)), `${name} past its paint`);
    assert.ok(isGround(at(px, LAYER_M / 2 - 0.1, 5)), `${name} at the layer's edge`);
  }
});

test('a road wider than a layer is drawn smaller in it, by what the shader undoes', () => {
  const k = parseRoadKey('road/P10/two-turn/10');
  const px = new Uint8Array(CYCLE_PX * LAYER_PX * 4);
  paintLook(px, 1, k.lanes, linesOf(k));
  const fit = Math.min(1, LAYER_M / 2 / halfCover(k.lanes));
  assert.ok(fit < 1);
  for (const l of linesOf(k).filter((q) => !q.dashed)) assert.ok(isYellow(at(px, l.o * fit, 5)), `${l.o}`);
});

test('the same lanes and paint share a layer, whatever the road is called', () => {
  const layer = (n) => layerFor(parseRoadKey(n).lanes, linesOf(parseRoadKey(n)), parseRoadKey(n).concrete);
  assert.equal(layer('road/P9/one/3'), layer('road/P3/one/3'));
  assert.notEqual(layer('road/P9/one/3'), layer('road/P9/one/4'));
  assert.notEqual(layer('road/P9/one/3'), layer('road/P11/one/3'));
});

test('all the lanes are one mesh, and each corner has its own road’s layer and number of lanes', () => {
  const tri = (material, x) => ({ id: `${material}@${x}`, material, positions: new Float32Array([x, 0, 0, x + 1, 0, 0, x, 0, 1]), uvs: new Float32Array([0, 0, 0.5, 0, 0, 0.5]), indices: new Uint32Array([0, 1, 2]) });
  const names = ['road/P9/one/3', 'road/P10/two/4', 'road/P1/one/5'];
  const meshes = roadMeshes({ parts: [...names.map((n, i) => tri(n, i * 10)), tri('curb', 50)] }, { material: () => new THREE.MeshStandardMaterial() }, { geometry: (g) => g });
  assert.deepEqual(meshes.map((m) => m.name).sort(), ['road:curb', 'road:road']);
  const road = meshes.find((m) => m.name === 'road:road');
  assert.equal(road.userData.ground, true);
  const { position, roadLook } = road.geometry.attributes;
  assert.equal(roadLook.count, 9);
  for (let i = 0; i < 9; i++) {
    const k = parseRoadKey(names[Math.floor(position.getX(i) / 10)]);
    assert.equal(roadLook.getX(i), layerFor(k.lanes, linesOf(k), k.concrete));
    assert.equal(roadLook.getY(i), k.lanes);
  }
  assert.equal(meshes.find((m) => m.name === 'road:curb').geometry.attributes.roadLook, undefined);
});
