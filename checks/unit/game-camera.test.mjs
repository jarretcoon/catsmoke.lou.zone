// The follow camera's helpers (src/gameCamera.ts): easing that is the same at any frame rate, looking up past the lowest
// pitch, and the glide between camera modes. Plain node --test, no browser: node scripts/check.mjs runs it in shard 1,
// `bun run unit` runs it by hand.
// What it proves: damp() is exactly the old `min(1, k * dt)` at 60 frames a second (so the feel and the check's 60 Hz steps do not
// change) and covers the same ground per second at 30 and 144; a touch screen's pitch limits are the old ones to the last bit
// while a mouse can tilt the aim up and back down again; tiltAim turns the aim by exactly the tilt and keeps its length; and the
// boom and aim glides return exactly the wanted value while the mode stays the same, glide when it changes, and cut on a reset.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import * as C from '../../src/gameCamera.ts';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`);

test('damp: the old per-frame share at 60 Hz, the same ground per second at other rates', () => {
  for (const k of [1.6, 2, 2.5, 3, 6, 10]) {
    near(C.damp(k, 1 / 60), Math.min(1, k / 60));
    // one second of frames at 30, 60 and 144 Hz leaves the same share of the distance
    const left = (fps) => Math.pow(1 - C.damp(k, 1 / fps), fps);
    near(left(30), left(60), 1e-9);
    near(left(144), left(60), 1e-9);
  }
  assert.equal(C.damp(5, 0), 0);
  assert.equal(C.damp(5, -1), 0);
  assert.ok(C.damp(10, 0.05) < 1, 'a long frame never overshoots');
});

test('damp: a touch screen (legacy ease) is the old min(1, k * dt) to the last bit at any frame rate', () => {
  C.setLegacyEase(true);
  try {
    for (const k of [1.6, 2, 2.5, 3, 6, 10]) {
      for (const dt of [1 / 144, 1 / 120, 1 / 90, 1 / 60, 1 / 30, 0.2, 5]) assert.equal(C.damp(k, dt), Math.min(1, k * dt));
    }
  } finally {
    C.setLegacyEase(false);
  }
  assert.notEqual(C.damp(6, 1 / 120), Math.min(1, 6 / 120), 'back to the frame-rate independent ease');
});

test('orbitPitch: touch keeps the old limits exactly, a mouse can look up past the floor and come back', () => {
  const old = (p, d) => Math.min(1.2, Math.max(0.04, p + d));
  for (const p of [0.04, 0.26, 0.9, 1.2]) {
    for (const d of [-2, -0.3, -0.01, 0, 0.01, 0.4, 3]) {
      const t = C.orbitPitch(p, 0, d, false);
      assert.equal(t.pitch, old(p, d));
      assert.equal(t.lookUp, 0);
      // a mouse inside the old range is identical too
      if (p + d >= 0.04) assert.equal(C.orbitPitch(p, 0, d, true).pitch, old(p, d));
    }
  }
  let s = { pitch: 0.26, lookUp: 0 };
  s = C.orbitPitch(s.pitch, s.lookUp, -0.5, true); // 0.26 -> 0.04 and 0.28 of tilt
  near(s.pitch, 0.04);
  near(s.lookUp, 0.28);
  s = C.orbitPitch(s.pitch, s.lookUp, -5, true); // as far as it goes
  near(s.lookUp, C.MAX_LOOK_UP);
  near(s.pitch, 0.04);
  s = C.orbitPitch(s.pitch, s.lookUp, 0.4, true); // dragging down undoes the tilt first
  near(s.lookUp, C.MAX_LOOK_UP - 0.4);
  near(s.pitch, 0.04);
  s = C.orbitPitch(s.pitch, s.lookUp, 1, true); // then raises the camera
  near(s.lookUp, 0);
  near(s.pitch, 0.04 + 0.5);
});

test('tiltAim: turns the aim up by the tilt and keeps its distance and heading', () => {
  const cam = new THREE.Vector3(3, 1, -2);
  const target = new THREE.Vector3(5, 0.75, 4);
  const out = new THREE.Vector3();
  assert.ok(C.tiltAim(out, cam, target, 0).equals(target), 'no tilt, no change');
  const len = target.distanceTo(cam);
  const el0 = Math.atan2(target.y - cam.y, Math.hypot(target.x - cam.x, target.z - cam.z));
  const az0 = Math.atan2(target.x - cam.x, target.z - cam.z);
  C.tiltAim(out, cam, target, 0.6);
  near(out.distanceTo(cam), len, 1e-9);
  near(Math.atan2(out.y - cam.y, Math.hypot(out.x - cam.x, out.z - cam.z)), el0 + 0.6, 1e-9);
  near(Math.atan2(out.x - cam.x, out.z - cam.z), az0, 1e-9);
  // writing into the target itself works (the game aims from its own look vector)
  const t2 = target.clone();
  C.tiltAim(t2, cam, t2, 0.6);
  assert.ok(t2.distanceTo(out) < 1e-9);
});

test('BlendNum: exact while the mode stays, a glide when it changes, a cut on reset or instant', () => {
  const b = new C.BlendNum();
  assert.equal(b.step('foot', 4.2, 1 / 60, false), 4.2, 'the first call is a cut');
  for (let i = 0; i < 100; i++) assert.equal(b.step('foot', 4.2 + i * 0.01, 1 / 60, false), 4.2 + i * 0.01, 'same mode: exactly the wanted value');
  const start = 4.2 + 0.99;
  let prev = start;
  let maxStep = 0;
  let v = start;
  for (let i = 0; i < 20; i++) {
    v = b.step('car', 8.7, 1 / 60, false);
    maxStep = Math.max(maxStep, Math.abs(v - prev));
    prev = v;
  }
  assert.ok(v > start && v < 8.7, 'part of the way after a third of a second');
  assert.ok(maxStep < 0.12, `no jump (largest step ${maxStep})`);
  for (let i = 0; i < 60; i++) v = b.step('car', 8.7, 1 / 60, false);
  assert.equal(v, 8.7, 'arrives exactly, and stays');
  b.step('foot', 4.2, 1 / 60, false);
  b.reset();
  assert.equal(b.step('car', 8.7, 1 / 60, false), 8.7, 'a reset cuts');
  assert.equal(b.step('foot', 4.2, 1 / 60, true), 4.2, 'instant (reduced motion) cuts');
});

test('BlendVec: the same for the aim point', () => {
  const b = new C.BlendVec();
  const out = new THREE.Vector3();
  const a = new THREE.Vector3(0, 1, 0);
  const z = new THREE.Vector3(20, 3, -10);
  assert.ok(b.step('foot', a, 1 / 60, false, out).equals(a));
  assert.ok(b.step('foot', z, 1 / 60, false, out).equals(z), 'same mode: exactly the wanted point');
  b.step('foot', a, 1 / 60, false, out);
  const mid = b.step('ride', z, 1 / 60, false, out).clone();
  assert.ok(mid.distanceTo(a) < 0.5 && mid.distanceTo(z) > 10, 'the first frame of a glide has barely moved');
  for (let i = 0; i < 80; i++) b.step('ride', z, 1 / 60, false, out);
  assert.ok(out.equals(z), 'arrives exactly');
  b.reset();
  assert.ok(b.step('foot', a, 1 / 60, false, out).equals(a));
});

test('gameCamera.ts keeps the rules of a unit-tested module: no random, no clock', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../../src/gameCamera.ts', import.meta.url), 'utf8');
  assert.ok(!/Math\.random|Date\.now|performance\.now/.test(src));
});
