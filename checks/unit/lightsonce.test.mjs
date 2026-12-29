// src/lightsOnce.ts: a program gets the lights once in a render call, again in the next one, and everything else as often as ever.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { lightsOnce } from '../../src/lightsOnce.ts';

function setUp() {
  const sent = [];
  class List {
    constructor(program, id) {
      this.program = program;
      this.id = id;
      this.seq = [];
    }
    setValue(_gl, value) {
      sent.push(`${this.program} ${this.id} ${value}`);
    }
  }
  const program = (n) => ({ pointLights: new List(n, 'pointLights'), fogs: new List(n, 'fogs') });
  const [a, b] = [program('a'), program('b')];
  const lit = new THREE.MeshStandardMaterial();
  const scene = new THREE.Scene().add(new THREE.Mesh(new THREE.BoxGeometry(), lit));
  let body = () => {};
  const renderer = { render: () => body(), properties: { get: (m) => (m === lit ? { currentProgram: { getUniforms: () => ({ map: a }) } } : {}) } };
  const once = lightsOnce(renderer);
  const frame = (f) => {
    sent.length = 0;
    body = f;
    renderer.render(scene, null);
    return [...sent];
  };
  frame(() => {}); // the first call finds where the lights are sent
  return { a, b, once, frame, renderer, scene, use: (p, v) => (p.pointLights.setValue(null, v), p.fogs.setValue(null, v)) };
}

test('each program gets them once a call, and in the next call again', () => {
  const { a, b, frame, use } = setUp();
  const go = () => [a, b, a, a, b].forEach((p) => use(p, 1));
  for (let i = 0; i < 2; i++) assert.deepEqual(frame(go), ['a pointLights 1', 'a fogs 1', 'b pointLights 1', 'b fogs 1', 'a fogs 1', 'a fogs 1', 'b fogs 1']);
});

test('a render call inside another one has its own, and the rest of the outer one gets the outer ones back', () => {
  const { a, frame, use, renderer, scene } = setUp();
  let inside = false;
  const got = frame(() => {
    if (inside) return use(a, 'inner');
    use(a, 'outer');
    inside = true;
    renderer.render(scene, null);
    inside = false;
    use(a, 'outer');
  });
  assert.deepEqual(got.filter((x) => x.includes('pointLights')), ['a pointLights outer', 'a pointLights inner', 'a pointLights outer']);
});

test('switched off it is three as it was', () => {
  const { a, frame, use, once } = setUp();
  once.on = false;
  assert.equal(frame(() => [a, a].forEach((p) => use(p, 1))).length, 4);
});
