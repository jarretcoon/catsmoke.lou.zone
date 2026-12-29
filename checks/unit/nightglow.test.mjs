// Lamps that keep their size on the screen must thin out with distance, or a wall of them blinds from miles away (City Hall did).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import * as THREE from 'three';
import { solidsOf } from './lib/districts-headless.mjs';

const { FULL_TO, lampLines, lampPoints, lightLeft } = await import('../../src/districts/nightGlow.ts');

test('a lamp shows all its light nearby and thins out past that', () => {
  assert.equal(lightLeft(10), 1);
  assert.equal(lightLeft(FULL_TO), 1);
  let last = 1;
  for (let d = FULL_TO + 50; d < 9000; d += 50) {
    const now = lightLeft(d);
    assert.ok(now < last, `at ${d} m a lamp is no fainter than nearer by`);
    last = now;
  }
});

test('the shaders of both kinds of lamp do that', () => {
  for (const [m, lib] of [[lampPoints(), THREE.ShaderLib.points], [lampLines(), THREE.ShaderLib.basic]]) {
    const shader = { vertexShader: lib.vertexShader };
    m.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /vColor\.rgb \*= min\( 1\.0, pow\(/, `${m.type} does not thin out`);
    assert.ok(m.vertexColors, `${m.type} has no colours to thin`);
  }
});

test('City Hall seen from miles off is no brighter than its own windows', async () => {
  const { builders } = await solidsOf(['heroCityHall'], '?map=real');
  const lamps = [];
  builders.get('hero-city-hall').root.traverse((o) => { if (o.isPoints) lamps.push(o); });
  const n = lamps.reduce((s, o) => s + o.geometry.attributes.position.count, 0);
  assert.ok(n > 200, 'the lamps on its fins are gone');
  // 1080 lines high, 55 degrees: how many lamps lie over one another on the west block (55 m by 36 m), each a square of 2.2 pixels
  for (const d of [800, 1600, 3200, 6400]) {
    const px = 540 / Math.tan((55 * Math.PI) / 360) / d;
    const deep = (n * 2.2 * 2.2) / (55 * px * 36 * px);
    assert.ok(deep * lightLeft(d) < 0.6, `at ${d} m its lamps add up to ${(deep * lightLeft(d)).toFixed(2)}`);
  }
});

test('nothing else in the game draws such lamps on its own', () => {
  const own = [];
  const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith('.ts') && e.name !== 'nightGlow.ts' && /sizeAttenuation: false/.test(fs.readFileSync(f, 'utf8'))) own.push(f); } };
  walk('src');
  assert.deepEqual(own, []);
});
