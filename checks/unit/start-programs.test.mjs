// The counter behind the check that the start area stays warmed: a program linked and first asked about in one task was built inside a draw
// (scripts/startPrograms.mjs). One compiled ahead is asked about later, when it is first used.
import assert from 'node:assert/strict';
import test from 'node:test';
import { countDrawBuilds } from '../../scripts/startPrograms.mjs';

globalThis.WebGL2RenderingContext = class {
  shaderSource() {}
  attachShader() {}
  linkProgram() {}
  getProgramInfoLog() {
    return '';
  }
};
countDrawBuilds();
const gl = new globalThis.WebGL2RenderingContext();
const link = (type) => {
  const program = {};
  const shader = {};
  gl.shaderSource(shader, `#version 300 es\n#define SHADER_TYPE ${type}\nvoid main() {}`);
  gl.attachShader(program, shader);
  gl.linkProgram(program);
  return program;
};
const nextTask = () => new Promise((r) => setTimeout(r, 5));

test('a program asked about in the task that linked it counts, by its kind', () => {
  globalThis.__drawBuilds.length = 0;
  gl.getProgramInfoLog(link('MeshStandardMaterial'));
  assert.deepEqual(globalThis.__drawBuilds, ['MeshStandardMaterial']);
});

test('one linked ahead and first used later does not', async () => {
  globalThis.__drawBuilds.length = 0;
  const program = link('MeshStandardMaterial');
  await nextTask();
  gl.getProgramInfoLog(program);
  assert.deepEqual(globalThis.__drawBuilds, []);
});

test('shadow programs are left out: compile() cannot build them ahead', () => {
  globalThis.__drawBuilds.length = 0;
  gl.getProgramInfoLog(link('MeshDepthMaterial'));
  gl.getProgramInfoLog(link('MeshDistanceMaterial'));
  assert.deepEqual(globalThis.__drawBuilds, []);
});
