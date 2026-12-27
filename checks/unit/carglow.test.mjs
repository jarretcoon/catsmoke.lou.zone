// The glow of the traffic's lamps (src/world/carGlow.ts): one draw for every car, two halos in front, two behind, and one patch of light on the road.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carGlow } from '../../src/world/carGlow.ts';

test('CG1 a car has two head halos, two tail halos and one light on the road, one of each flank, in one mesh', () => {
  const { geometry, lamp } = carGlow(40);
  const part = geometry.getAttribute('aPart');
  const quads = new Map();
  for (let i = 0; i < part.count; i += 4) {
    const key = `${part.getX(i)}/${part.getY(i)}`;
    for (let k = 1; k < 4; k++) assert.equal(`${part.getX(i + k)}/${part.getY(i + k)}`, key, 'the four corners of a halo belong together');
    quads.set(key, (quads.get(key) ?? 0) + 1);
  }
  assert.deepEqual([...quads.keys()].sort(), ['0/-1', '0/1', '1/-1', '1/1', '2/0']);
  assert.ok([...quads.values()].every((n) => n === 1));
  assert.equal(geometry.index.count, 5 * 6);
  assert.equal(lamp.count, 40);
  assert.ok(lamp.isInstancedBufferAttribute);
});

test('CG2 it only adds light, writes no depth, and a pixel is as wide as the eye makes it', () => {
  const { material, sized } = carGlow(1);
  assert.equal(material.depthWrite, false);
  assert.equal(material.transparent, true);
  assert.equal(material.uniforms.uNight.value, 0, 'dark until somebody says that it is night');
  const eye = (fov) => ({ projectionMatrix: { elements: [0, 0, 0, 0, 0, 1 / Math.tan((fov * Math.PI) / 360)] } });
  const renderer = (h) => ({ getDrawingBufferSize: (v) => v.set(1600, h) });
  sized(renderer(900), eye(60));
  assert.ok(Math.abs(material.uniforms.uPixel.value - (2 * Math.tan(Math.PI / 6)) / 900) < 1e-9);
  const wide = material.uniforms.uPixel.value;
  sized(renderer(900), eye(30));
  assert.ok(material.uniforms.uPixel.value < wide, 'through a longer lens a pixel is narrower');
});
