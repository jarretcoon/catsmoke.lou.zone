// The slabs in front of the resorts (src/districts/stripPaving.ts): the line they follow is the real Boulevard, end to end, and the shader's
// replacements all still find their place in three's own text.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { addGroundDetail } from '../../src/world/groundDetail.ts';
import { PAVED_M, fromStrip, isYard, paveStrip, reachesStrip, stripMiddle } from '../../src/districts/stripPaving.ts';

test('the middle of the Boulevard is where the map has it, from Russell Road to the Strat', () => {
  const at = [];
  for (const d of ['south', 'strip', 'strat']) for (const f of fs.readdirSync(new URL(`../../data/osm/chunks/${d}/`, import.meta.url))) {
    for (const w of JSON.parse(fs.readFileSync(new URL(`../../data/osm/chunks/${d}/${f}`, import.meta.url), 'utf8')).ways ?? []) {
      if (/^(South )?Las Vegas Boulevard/.test(w.tags?.name ?? '')) for (const p of w.pts) at.push(p);
    }
  }
  const seen = at.filter(([, z]) => z > -3900 && z < 2400);
  assert.ok(seen.length > 100, `${seen.length} points`);
  // a carriageway's middle is 10 to 20 m off the road's own; ramps and turn lanes a little more
  const far = seen.filter(([x, z]) => fromStrip(x, z) > 45);
  assert.ok(far.length < seen.length * 0.03, `${far.length} of ${seen.length} points far off: ${JSON.stringify(far.slice(0, 5))}`);
});

test('the slabs reach the fronts of the resorts and stop short of what is behind them', () => {
  for (const [name, x, z] of [["Caesars' garden", -90, -320], ['the Bellagio lake walk', -55, 180], ['the MGM corner', 8, 1416], ["Fashion Show's plaza", 160, -1040], ['Circus Circus', 900, -2404]]) assert.ok(fromStrip(x, z) < PAVED_M[0], `${name}: ${fromStrip(x, z)}`);
  for (const [name, x, z] of [['Koval Lane', 420, 0], ['behind the Bellagio', -520, 180], ['Paradise Road', 1300, 600]]) assert.ok(fromStrip(x, z) > PAVED_M[1], `${name}: ${fromStrip(x, z)}`);
  assert.equal(reachesStrip({ x0: -460, x1: 440, z0: 0, z1: 800 }), true);
  assert.equal(reachesStrip({ x0: 440, x1: 1200, z0: 0, z1: 800 }), false);
  assert.equal(stripMiddle(99999).x, stripMiddle(4100).x); // past the ends: the last of it, not a number out of nowhere
});

test("three's shader still has the places the slabs go in", () => {
  const m = paveStrip(new THREE.MeshStandardMaterial(), new THREE.Texture());
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  m.onBeforeCompile(sh);
  for (const text of ['uniform sampler2D uSlabs;', 'diffuseColor.rgb *= ground;', 'totalEmissiveRadiance *= diffuseColor.rgb;']) assert.ok(sh.fragmentShader.includes(text), text);
  assert.ok(!sh.fragmentShader.includes('#include <map_fragment>') && !sh.fragmentShader.includes('#include <emissivemap_fragment>'));
});

test('the slabs and the yard have the grain of the roads, laid after their picture', () => {
  const m = paveStrip(addGroundDetail(new THREE.MeshStandardMaterial(), { kind: 'asphalt' }), new THREE.Texture());
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  m.onBeforeCompile(sh);
  const [slabs, grain] = [sh.fragmentShader.indexOf('diffuseColor.rgb *= ground;'), sh.fragmentShader.indexOf('diffuseColor.rgb = clamp(tone')];
  assert.ok(slabs > 0 && grain > slabs, `${slabs} ${grain}`);
  assert.ok(sh.uniforms.uSlabs && sh.uniforms.uGdNoise && m.customProgramCacheKey().includes('ground-detail'));
});

test('slabs give way to asphalt where shops and motels stand in their own car parks', () => {
  assert.equal(isYard('east', -2000), true); // the shops by the Peppermill
  assert.equal(isYard('west', -2000), false); // Resorts World's plaza over the road
  for (const side of ['west', 'east']) {
    assert.equal(isYard(side, -3600), true); // the motels north of Sahara Avenue
    for (const z of [-3100, -1500, -300, 200, 1400]) assert.equal(isYard(side, z), false, `${side} ${z}`);
  }
});
