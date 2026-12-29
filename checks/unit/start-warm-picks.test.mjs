// The warm-up of the whole start area has to take what is switched off too: people, lit signs and far things are hidden until he is near, and their
// shaders were then built inside the first draw that showed them (the people's takes 1.5 to 2 s).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import * as THREE from 'three';

// loading.ts is bundled the way the game is (its imports have no extension, and one uses TypeScript that node cannot strip); what the build defines
// for it, and the little of a page it reads as it loads, are stood in
globalThis.location = new URL('http://localhost/');
globalThis.fetch = () => new Promise(() => {}); // Lou's download starts as the module loads
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'start-warm-'));
test.after(() => fs.rmSync(out, { recursive: true, force: true }));
await build({
  root,
  configFile: false,
  logLevel: 'error',
  define: { __LOU_MODELS__: JSON.stringify({ full: { url: 'full.glb', bytes: 1 }, lite: { url: 'lite.glb', bytes: 1 } }), __LOU_CLASSIC_COAT__: '""' },
  resolve: { alias: { three: path.join(root, 'node_modules', 'three') } },
  ssr: { noExternal: true },
  build: { ssr: path.join(root, 'src', 'loading.ts'), outDir: out, emptyOutDir: true, minify: false },
});
fs.writeFileSync(path.join(out, 'package.json'), '{"type":"module"}');
const made = fs.readdirSync(out).find((n) => /^loading\./.test(n));
const { wholeWorldPicks } = await import(pathToFileURL(path.join(out, made)).href);

test('the whole world is one object per shader, hidden ones included', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const mesh = (material) => new THREE.Mesh(new THREE.BoxGeometry(), material);
  const shown = mesh(new THREE.MeshStandardMaterial());
  const twin = mesh(new THREE.MeshStandardMaterial());
  const hidden = mesh(new THREE.MeshBasicMaterial());
  hidden.visible = false;
  const inHiddenGroup = mesh(new THREE.MeshLambertMaterial());
  const group = new THREE.Group();
  group.visible = false;
  group.add(inHiddenGroup);
  scene.add(shown, twin, hidden, group);
  const picks = wholeWorldPicks(scene, camera).children;
  assert.deepEqual(new Set(picks), new Set([shown, hidden, inHiddenGroup]));
  assert.equal(hidden.parent, scene, 'the pick does not move anything');
});
