// The Welcome sign's textures and materials belong to the streamed district that builds it: unloading frees them (src/world/ownership.ts; districts/s1Boulevard).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { ownMat, ownTex, withOwner } from '../../src/world/ownership.ts';
import { createResourceScope } from '../../src/streaming/resources.ts';

const disposed = (o) => {
  const state = { n: 0 };
  o.addEventListener('dispose', () => state.n++);
  return state;
};
const scopeOwner = (res) => ({ texture: (t) => res.texture(t), material: (m) => res.material(m) });

test('O1 with no owner the sign\'s textures and materials come back untouched (the compressed Strip keeps them forever)', () => {
  const t = new THREE.Texture();
  const m = new THREE.MeshStandardMaterial();
  assert.equal(ownTex(t), t);
  assert.equal(ownMat(m), m);
});

test('O2 a district\'s scope owns what was made through the hooks: unload disposes every one of them, and nothing else', () => {
  const res = createResourceScope();
  const made = withOwner(scopeOwner(res), () => ({ tex: ownTex(new THREE.Texture()), mat: ownMat(new THREE.MeshStandardMaterial({ color: 0xff0000 })) }));
  const bystander = new THREE.Texture(); // made outside the hooks: not the district's to free
  const dt = disposed(made.tex);
  const dm = disposed(made.mat);
  const db = disposed(bystander);
  assert.equal(res.stats().textures, 1);
  assert.equal(res.stats().materials, 1);
  assert.ok(res.owns(made.tex) && res.owns(made.mat));
  res.dispose();
  assert.equal(dt.n, 1, 'the sign\'s texture is freed on unload');
  assert.equal(dm.n, 1, 'the sign\'s material is freed on unload');
  assert.equal(db.n, 0, 'a texture the district did not make is left alone');
  assert.equal(res.stats().textures + res.stats().materials, 0);
  res.dispose(); // twice is safe
  assert.equal(dt.n, 1);
});

test('O3 the owner is only set for the length of the build, and is restored even when the build throws', () => {
  const res = createResourceScope();
  assert.throws(() => withOwner(scopeOwner(res), () => { ownTex(new THREE.Texture()); throw new Error('boom'); }), /boom/);
  assert.equal(res.stats().textures, 1, 'what was made before the throw is still owned (and so freed)');
  const after = ownTex(new THREE.Texture());
  assert.equal(res.stats().textures, 1, 'after the build nothing more goes to the scope');
  assert.ok(!res.owns(after));
  // nested builds: the inner owner takes its own, the outer one gets control back
  const outer = createResourceScope();
  const inner = createResourceScope();
  withOwner(scopeOwner(outer), () => {
    ownTex(new THREE.Texture());
    withOwner(scopeOwner(inner), () => ownTex(new THREE.Texture()));
    ownTex(new THREE.Texture());
  });
  assert.equal(outer.stats().textures, 2);
  assert.equal(inner.stats().textures, 1);
});

test('O4 the sign file makes no texture or material except through the hooks, and the district runs it inside withOwner (a new one made with `new` would leak on unload)', () => {
  const sign = fs.readFileSync(new URL('../../src/world/welcomeSign.ts', import.meta.url), 'utf8');
  const lines = sign.split(/\r?\n/);
  const bare = (re) => lines.map((l, i) => [i + 1, l]).filter(([, l]) => re.test(l) && !/^\s*(\/\/|import )/.test(l));
  const newStd = bare(/new THREE\.MeshStandardMaterial\(/);
  assert.equal(newStd.length, 1, 'only the ownedStd helper builds a material: ' + JSON.stringify(newStd));
  assert.match(newStd[0][1], /ownMat\(new THREE\.MeshStandardMaterial\(/);
  const tex = bare(/\bcanvasTex\(/);
  assert.equal(tex.length, 1, 'only the ownedTex helper makes a texture: ' + JSON.stringify(tex));
  assert.match(tex[0][1], /ownTex\(canvasTex\(/);
  assert.equal(bare(/new THREE\.(MeshBasicMaterial|MeshLambertMaterial|SpriteMaterial|CanvasTexture|Texture)\(/).length, 0, 'no other material or texture type is made in the sign file');
  const kit = fs.readFileSync(new URL('../../src/world/southKit.ts', import.meta.url), 'utf8');
  assert.match(kit, /ownTex\(t\.clone\(\)\)/, 'paving() takes its own clone of the paver picture');
  assert.match(kit, /ownMat\(addGroundDetail/, 'and its own material');
  const district = fs.readFileSync(new URL('../../src/districts/s1Boulevard.district.ts', import.meta.url), 'utf8');
  assert.match(district, /withOwner\([^\n]*buildWelcomeSign\(/, 's1 builds the sign inside withOwner');
});
