// Loader step 3, the decisions made before the world builds (src/tier.ts). The point of these tests: nothing a visitor already had changes.
// decideTier is the choice GraphicsQuality and startingQuality made inline before; the old text is kept here as the oracle and every input is run
// through both. programKeys is where the early compile of the opening view is allowed: a desktop with shadows, and nowhere else.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { EMBER_LIGHT, EMBER_LIGHTS, decideTier, openingPose, programKeys } from '../../src/tier.ts';

const LEVELS = ['low', 'medium', 'high', 'ultra'];
const isQuality = (s) => LEVELS.includes(s);

// the logic as it stood in quality.ts before this change (startingQuality and the GraphicsQuality constructor), written over the same inputs
function oldStarting({ url, pin, memory, coarse, automated }) {
  if (url && url !== 'auto') return url;
  if (!url && isQuality(pin)) return pin;
  const start = coarse ? 'medium' : 'high';
  if (automated) return start;
  return memory ?? start;
}
function oldConstructor({ url, pin, memory, coarse, automated }) {
  const start = coarse ? 'medium' : 'high';
  const saved = url ?? pin;
  if (isQuality(saved)) return { choice: saved, level: saved };
  return { choice: 'auto', level: (!automated && memory) || start };
}

function* allInputs() {
  for (const url of [null, 'auto', ...LEVELS])
    for (const pin of [null, 'junk', '', ...LEVELS])
      for (const memory of [null, ...LEVELS])
        for (const coarse of [false, true])
          for (const automated of [false, true]) yield { url, pin, memory, coarse, automated };
}

test('decideTier: the constructor chose exactly this, for every input', () => {
  let n = 0;
  for (const i of allInputs()) {
    assert.deepEqual(decideTier(i), oldConstructor(i), JSON.stringify(i));
    n++;
  }
  assert.equal(n, 6 * 7 * 5 * 2 * 2);
});

test('decideTier: startingQuality (the texture detail) chose exactly this level, for every input where it and the constructor shared the memory rule', () => {
  // startingQuality read the Auto memory even under `?quality=auto`, where the constructor ignores it (urlPinned): both are kept as they were,
  // so the constructor's caller passes null there and startingQuality's passes the memory. Same function, different input: the level agrees.
  for (const i of allInputs()) assert.equal(decideTier(i).level, oldStarting(i), JSON.stringify(i));
});

test('decideTier: a touch screen starts where it always did, and no input gives it a different level than before', () => {
  for (const i of allInputs()) {
    if (!i.coarse) continue;
    const now = decideTier(i);
    const before = oldConstructor(i);
    assert.equal(now.level, before.level, JSON.stringify(i));
    assert.equal(now.choice, before.choice, JSON.stringify(i));
    // the platform default on touch is medium, unless a pin or a remembered level says otherwise
    if (i.url == null && !isQuality(i.pin) && (i.automated || !i.memory)) assert.equal(now.level, 'medium');
  }
});

test('decideTier: a pin is never overridden, automation keeps the starting level', () => {
  for (const i of allInputs()) {
    const d = decideTier(i);
    const pin = i.url ?? i.pin;
    if (isQuality(pin)) assert.deepEqual(d, { choice: pin, level: pin });
    else if (i.automated) assert.equal(d.level, i.coarse ? 'medium' : 'high');
  }
});

const TIERS = {
  low: { shadows: false, msaa: 0 },
  medium: { shadows: true, msaa: 4 },
  high: { shadows: true, msaa: 4 },
  ultra: { shadows: true, msaa: 4 },
};

test('programKeys: the early compile is for a desktop with shadows, and for nothing else', () => {
  const searches = ['', '?', '?quality=high', '?earlycompile=1', '?a=1&earlycompile=1&b=2', '?rolled=1', '?earlycompile=yes'];
  for (const device of ['phone', 'tablet'])
    for (const q of LEVELS)
      for (const s of searches) assert.equal(programKeys(device, s, TIERS[q]), null, `${device} ${q} ${s}`);
  for (const s of searches) {
    assert.equal(programKeys('desktop', s, TIERS.low), null, `desktop low ${s}`);
    for (const q of ['medium', 'high', 'ultra']) assert.deepEqual(programKeys('desktop', s, TIERS[q]), { offscreen: true, emberLights: EMBER_LIGHTS }, `desktop ${q} ${s}`);
  }
  assert.equal(programKeys('desktop', '?earlycompile=0', TIERS.high), null);
  assert.equal(programKeys('desktop', '?x=1&earlycompile=0', TIERS.high), null);
  assert.equal(programKeys('phone', '?earlycompile=0', TIERS.high), null);
});

test('programKeys: a tier drawn straight to the screen (no composer) is offscreen:false', () => {
  assert.deepEqual(programKeys('desktop', '', { shadows: true, msaa: 0 }), { offscreen: false, emberLights: 1 });
});

test('openingPose: the boom main.ts places for the first view', () => {
  // a new game: camYaw = PI, the camera is behind Lou's start on +z... as placeBoom computes it
  const p = openingPose([0, 0, 920], 0, false);
  const h = Math.cos(0.26) * 4.2;
  assert.deepEqual(p.target, [0, 0.8, 920]);
  assert.ok(Math.abs(p.position[0] - Math.sin(Math.PI) * h) < 1e-9);
  assert.ok(Math.abs(p.position[1] - (0.8 + Math.sin(0.26) * 4.2)) < 1e-9);
  assert.ok(Math.abs(p.position[2] - (920 + Math.cos(Math.PI) * h)) < 1e-9);
  // a saved game: behind him, whichever way he was facing
  const q = openingPose([10, 2, -50], Math.PI / 2, true);
  const yaw = Math.PI / 2 + Math.PI;
  assert.ok(Math.abs(q.position[0] - (10 + Math.sin(yaw) * h)) < 1e-9);
  assert.ok(Math.abs(q.position[2] - (-50 + Math.cos(yaw) * h)) < 1e-9);
  // never below 0.4 m
  assert.equal(openingPose([0, -5, 0], 0, false).position[1], 0.4);
});

test('the ember: main.ts makes its light from EMBER_LIGHT, and the early compile stands in exactly EMBER_LIGHTS of them', () => {
  assert.deepEqual([...EMBER_LIGHT], [0xff8a3c, 0.4, 1.5, 2.0]);
  const main = fs.readFileSync(new URL('../../src/main.ts', import.meta.url), 'utf8');
  assert.equal((main.match(/new THREE\.PointLight\(\.\.\.EMBER_LIGHT\)/g) ?? []).length, 1);
  assert.equal(/new THREE\.PointLight\(0xff8a3c/.test(main), false, 'the ember light is not spelled out a second time');
  // the early compile is called only where programKeys said yes: once after the start area is built, and while it is being built (the real map only)
  const calls = main.match(/warmEarly\(/g) ?? [];
  assert.equal(calls.length, 2);
  assert.match(main, /if \(earlyKeys\) warmEarly\(/);
  assert.match(main, /const keys = onRealMap \? programKeys\(deviceClass\(\), location\.search, [^\n]*\) : null;/);
  assert.match(main, /if \(!keys \|\|[^\n]*\) return;\r?\n\s*warmEarly\(renderer, scene, camera, keys, /);
  assert.match(main, /programKeys\(deviceClass\(\), location\.search, /);
});
