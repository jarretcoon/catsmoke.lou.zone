// ?frames=1 on any build, the live one too (src/perfFrames.ts): a slow frame says which district and object it was drawing.
import assert from 'node:assert/strict';
import test from 'node:test';
import { watchFrames } from '../../src/perfFrames.ts';

/** A page with a clock of its own: `frame(work)` runs one animation frame whose work is `work`. */
function rig() {
  let now = 0;
  let rafs = [];
  let tasks = [];
  const lines = [];
  let prep = { buildMs: 0 };
  const renderer = {
    info: { memory: { geometries: 10, textures: 5 }, programs: [1] },
    drawn: 0,
    renderBufferDirect(camera, scene, geometry, material, object) {
      this.drawn++;
      now += object.cost;
    },
  };
  const host = { finish: (def) => ({ vertices: def.vertices }), prepStats: () => ({ ...prep }) };
  const slow = watchFrames(renderer, host, { now: () => now, frame: (f) => rafs.push(f), after: (f) => tasks.push(f), log: (l) => lines.push(l) });
  const frame = (work = () => {}) => {
    const run = rafs;
    rafs = [];
    run.forEach((f) => f(now));
    work();
    tasks.splice(0).forEach((f) => f());
    now = Math.ceil((now + 1) / 16) * 16;
  };
  const draw = (object, vertices) => renderer.renderBufferDirect(null, null, { attributes: { position: { count: vertices } } }, { type: 'MeshStandardMaterial', name: '' }, object);
  return { renderer, host, lines, slow, frame, draw, spend: (ms) => (now += ms), build: (ms) => ((prep = { buildMs: prep.buildMs + ms }), (now += ms)) };
}
const district = { name: 'district:hero-linq', parent: null };

test('a fast frame is not written down', () => {
  const r = rig();
  r.frame();
  r.frame(() => r.draw({ name: 'sign', type: 'Mesh', parent: district, cost: 3 }, 24));
  r.frame();
  assert.deepEqual(r.slow, []);
  assert.equal(r.renderer.drawn, 1, 'the draw still happens');
});

test('a slow frame names the slowest draw, its district, and what arrived', () => {
  const r = rig();
  r.frame();
  r.frame(() => {
    r.draw({ name: '', type: 'Mesh', parent: district, cost: 2 }, 100);
    r.draw({ name: 'wheel', type: 'InstancedMesh', parent: { name: 'rim', parent: district }, cost: 420 }, 9000);
    assert.deepEqual(r.host.finish({ id: 'hero-linq', vertices: 7 }, null), { vertices: 7 }, 'the district still reaches the loader');
    r.renderer.info.memory.textures += 3;
    r.build(12);
  });
  r.frame(() => r.draw({ name: 'next', type: 'Mesh', parent: null, cost: 1 }, 3));
  r.frame();
  assert.equal(r.slow.length, 1);
  const f = r.slow[0];
  assert.ok(f.ms >= 434, `${f.ms} ms`);
  assert.deepEqual(f.draw, { ms: 420, district: 'hero-linq', object: 'InstancedMesh wheel (MeshStandardMaterial)', vertices: 9000 });
  assert.equal(f.drawMs, 422);
  assert.equal(f.buildMs, 12);
  assert.deepEqual(f.arrived, ['hero-linq']);
  assert.deepEqual(f.gained, { textures: 3 });
  assert.equal(r.lines.length, 1);
  assert.match(r.lines[0], /hero-linq.*wheel/);
});

test('a slow frame with no slow draw says so, and keeps no place or player', () => {
  const r = rig();
  r.frame();
  r.frame(() => r.spend(300));
  r.frame();
  assert.equal(r.slow.length, 1);
  assert.deepEqual(Object.keys(r.slow[0]).sort(), ['arrived', 'buildMs', 'draw', 'drawMs', 'gained', 'ms']);
  assert.equal(r.slow[0].draw, null);
});

test('the list stays short', () => {
  const r = rig();
  r.frame();
  for (let i = 0; i < 260; i++) r.frame(() => r.spend(200));
  r.frame();
  assert.equal(r.slow.length, 200);
});
