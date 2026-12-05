// Device probe 1: which depth strategy keeps a 0.5 m decal in front of a surface at 1 to 36 km?
// Self-contained (three is bundled in). Open on the phone, wait about 10 seconds, tap Copy result and paste it into the chat.
// Each cell is the worst of three nearby distances (x1, x1.03, x1.06) so one lucky depth step cannot read as a pass.
// Modes: standard (24-bit, near 0.25), reversed (three reversedDepthBuffer, needs EXT_clip_control), log (logarithmicDepthBuffer),
// farpass (near 300 m, the "second camera for the far ring" option).
import * as THREE from 'three';
import { deviceFacts, factLines, say, showResult, verdict } from './report.js';

const DISTS = [1000, 5000, 10000, 20000, 36000];
const SEPS = [0.5, 5];
const MODES = ['standard', 'reversed', 'log', 'farpass'];

function runMode(mode, sep) {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const opts = { canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' };
  if (mode === 'reversed') opts.reversedDepthBuffer = true;
  if (mode === 'log') opts.logarithmicDepthBuffer = true;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer(opts);
  } catch (e) {
    return { error: String(e.message || e).slice(0, 80) };
  }
  renderer.setSize(192, 192, false);
  renderer.setClearColor(0x000000, 1);
  const reversedOk = renderer.capabilities.reversedDepthBuffer === true;
  const gl = renderer.getContext();
  const near = mode === 'farpass' ? 300 : 0.25;
  const res = {};
  const px = new Uint8Array(4 * 64 * 64);
  for (const D0 of DISTS) {
    let worst = 100;
    for (const k of [1, 1.03, 1.06]) {
      const D = D0 * k;
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(60, 1, near, 40000);
      cam.position.set(0, 0, 0);
      cam.lookAt(0, 0, -1);
      cam.updateMatrixWorld(true);
      const s = D * 0.4;
      const blue = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: 0x0000ff }));
      const red = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
      blue.position.set(0, 0, -D - sep);
      red.position.set(0, 0, -D); // red is the nearer surface and must win
      red.renderOrder = 0;
      blue.renderOrder = 1; // near one drawn first (like the game's front-to-back sort); three's LEQUAL test lets an equal depth value overwrite it, which shows the failure
      blue.frustumCulled = red.frustumCulled = false;
      scene.add(blue, red);
      renderer.render(scene, cam);
      gl.readPixels(64, 64, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let r = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i] > 200 && px[i + 2] < 80) r++;
      worst = Math.min(worst, Math.round((100 * r) / (64 * 64)));
      blue.geometry.dispose();
      red.geometry.dispose();
      blue.material.dispose();
      red.material.dispose();
    }
    res[D0] = worst;
  }
  const bits = gl.getParameter(gl.DEPTH_BITS);
  renderer.dispose();
  renderer.forceContextLoss();
  return { res, bits, reversedOk };
}

async function main() {
  say('Smoking Cat probe 1: depth at distance');
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  if (!gl) {
    say('NO WEBGL2: this phone cannot run the game at all');
    showResult('depth v2', ['webgl2: NO', 'overall: FAIL - no WebGL 2, the game cannot run here', 'device: ' + navigator.userAgent]);
    return;
  }
  const facts = deviceFacts(gl);
  const clipControl = !!gl.getExtension('EXT_clip_control');
  const facts2 = factLines(facts);
  facts2.forEach((l) => say(l));
  say('EXT_clip_control: ' + (clipControl ? 'YES' : 'NO') + '   EXT_depth_clamp: ' + (gl.getExtension('EXT_depth_clamp') ? 'yes' : 'no') + '   WEBGL_clip_cull_distance: ' + (gl.getExtension('WEBGL_clip_cull_distance') ? 'yes' : 'no'));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  say('');
  const all = {}; // mode -> every cell, both gaps
  const unsupported = {};
  for (const sep of SEPS) {
    say(`A ${sep} m gap between two surfaces; % of the nearer surface that shows correctly (100 = perfect)`);
    say('mode       1 km   5 km  10 km  20 km  36 km   depth');
    say('(miles:    0.6    3.1    6.2   12.4   22.4)');
    for (const mode of MODES) {
      await new Promise((r) => setTimeout(r, 60));
      const r = runMode(mode, sep);
      if (r.error) {
        say(mode.padEnd(10) + ' failed: ' + r.error);
        unsupported[mode] = r.error;
        continue;
      }
      if (mode === 'reversed' && !r.reversedOk) unsupported[mode] = 'ran as standard (no EXT_clip_control)';
      (all[mode] ??= {})[sep] = r.res;
      const note = mode === 'reversed' && !r.reversedOk ? ' (NOT SUPPORTED: ran as standard)' : '';
      say(mode.padEnd(9) + DISTS.map((d) => String(r.res[d]).padStart(6)).join('') + '   ' + r.bits + ' bit' + note);
    }
    say('');
  }
  // the verdict per mode: every cell of both gaps reads 100
  const perfect = (mode) => !unsupported[mode] && all[mode] && SEPS.every((sep) => DISTS.every((d) => all[mode][sep]?.[d] === 100));
  const row = (mode) => SEPS.map((sep) => DISTS.map((d) => all[mode]?.[sep]?.[d] ?? '?').join('/')).join('  and  ');
  const body = [
    ...facts2,
    'EXT_clip_control: ' + (clipControl ? 'YES' : 'NO'),
    'reversed depth: ' + (unsupported.reversed ? 'UNSUPPORTED (' + unsupported.reversed + ')' : verdict(perfect('reversed'))) + '   [% correct at 1/5/10/20/36 km (0.6/3.1/6.2/12.4/22.4 miles), 0.5 m gap  and  5 m gap: ' + row('reversed') + ']',
    'log depth:      ' + (unsupported.log ? 'UNSUPPORTED (' + unsupported.log + ')' : verdict(perfect('log'))) + '   [' + row('log') + ']',
    'far pass:       ' + (unsupported.farpass ? 'UNSUPPORTED (' + unsupported.farpass + ')' : verdict(perfect('farpass'))) + '   [' + row('farpass') + ']',
    'standard depth: ' + row('standard') + '   (expected to fail beyond 1 km: that is why the plan needs one of the three above)',
    'overall: ' + (perfect('reversed') ? 'PASS - reversed depth works on this phone' : perfect('farpass') ? 'PASS WITH FAR PASS ONLY - reversed depth does NOT work here, the second-camera far pass does' : 'FAIL - neither reversed depth nor the far pass is correct here'),
  ];
  say('DONE. Tap "Copy result" below and paste it into the chat (or screenshot this page).');
  showResult('depth v2', body);
}
main().catch((e) => {
  say('ERROR ' + (e && e.message));
  showResult('depth v2', ['overall: ERROR ' + (e && e.message), 'device: ' + navigator.userAgent]);
});
