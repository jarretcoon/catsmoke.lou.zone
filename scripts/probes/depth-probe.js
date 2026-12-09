// Device probe 1: which depth strategy keeps a 0.5 m decal in front of a surface at 1 to 36 km, and what does the far ring cost each way?
// Self-contained (three is bundled in). Open on the phone, wait about 40 seconds, tap Copy result and paste it into the chat.
// Each cell is the worst of three nearby distances (x1, x1.03, x1.06) so one lucky depth step cannot read as a pass.
// Modes: standard (24-bit, near 0.25), reversed (three reversedDepthBuffer, needs EXT_clip_control), log (logarithmicDepthBuffer),
// farpass (near 300 m, the "second camera for the far ring" option).
// v3 adds the COST part: the frame time at the phone's real resolution of a stand-in near scene (3 lit walls, 300 lit boxes, 8 point lights) alone and with
// a far ring of 60 chunks (216,000 vertices, flat colours) drawn the way each option would draw it: a second render with its own camera (far pass), or one
// render with a log or reversed depth buffer. The first line of the result is the one line to send.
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

// ---------------------------------------------------------------- the cost of the far ring, each way
const COST_WARM = 12;
const COST_FRAMES = 80;

/** A stand-in for the near game: three lit walls one behind the other (depth complexity 3), 300 lit boxes (300 draw calls), eight point lights. */
function nearGroup() {
  const g = new THREE.Group();
  g.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(60, 120, 40);
  g.add(sun);
  for (let i = 0; i < 8; i++) {
    const l = new THREE.PointLight(0xffc080 + i * 0x101, 60, 70);
    l.position.set(-32 + i * 9, 6, -20 - (i % 3) * 25);
    g.add(l);
  }
  const colors = [0xb08060, 0x6080b0, 0x80b060];
  for (let i = 0; i < 3; i++) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(320, 240), new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.8 }));
    wall.position.set(0, 30, -40 - i * 25);
    g.add(wall);
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.9 });
  for (let i = 0; i < 300; i++) {
    const m = new THREE.Mesh(box, mat);
    m.position.set(((i % 20) - 10) * 7, 3 + (i % 7), -12 - Math.floor(i / 20) * 5.5);
    m.scale.set(4 + (i % 3), 6 + (i % 5) * 2, 4);
    g.add(m);
  }
  return g;
}

/** The far ring: 60 chunks of 150 flat-coloured boxes each (3,600 vertices a chunk, 216,000 in all) from 1.6 to 18 miles, always drawn (the worst case). */
function farGroup() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const up = unit.attributes.position;
  const ui = unit.index;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 60; k++) {
    const r = 2600 + (k % 10) * 3000;
    const a = k * 2.399;
    const cx = r * Math.sin(a);
    const cz = -r * Math.cos(a);
    const n = 150;
    const pos = new Float32Array(n * 24 * 3);
    const col = new Float32Array(n * 24 * 3);
    const idx = new Uint32Array(n * 36);
    for (let b = 0; b < n; b++) {
      const w = 30 + rnd() * 120;
      const d = 30 + rnd() * 120;
      const h = 20 + rnd() * 300;
      const x = cx + (rnd() - 0.5) * 1500;
      const z = cz + (rnd() - 0.5) * 1500;
      const shade = 0.35 + rnd() * 0.4;
      for (let v = 0; v < 24; v++) {
        const o = (b * 24 + v) * 3;
        pos[o] = x + up.getX(v) * w;
        pos[o + 1] = h * (up.getY(v) + 0.5);
        pos[o + 2] = z + up.getZ(v) * d;
        col[o] = shade;
        col[o + 1] = shade;
        col[o + 2] = shade + 0.1;
      }
      for (let i = 0; i < 36; i++) idx[b * 36 + i] = b * 24 + ui.getX(i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    g.add(m);
  }
  unit.dispose();
  return g;
}

const median = (a) => {
  const s = [...a].sort((p, q) => p - q);
  return s[s.length >> 1];
};

/** Frame time (render + wait for the GPU) of `draw`, in ms: median of COST_FRAMES after COST_WARM frames that pay for the shader compiles. */
function timeFrames(gl, draw) {
  const px = new Uint8Array(4);
  for (let i = 0; i < COST_WARM; i++) {
    draw();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  }
  const ts = [];
  for (let i = 0; i < COST_FRAMES; i++) {
    const t0 = performance.now();
    draw();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    ts.push(performance.now() - t0);
  }
  return median(ts);
}

/** kind: 'standard' (the far ring is a second render with its own camera), 'log' or 'reversed' (one render, one camera, near 0.25 and far 40 km). */
function runCost(kind, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.style.cssText = 'width:100%;height:120px;display:block;background:#000;margin:4px 0';
  document.body.appendChild(canvas);
  const opts = { canvas, antialias: false, powerPreference: 'high-performance' };
  if (kind === 'reversed') opts.reversedDepthBuffer = true;
  if (kind === 'log') opts.logarithmicDepthBuffer = true;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer(opts);
  } catch (e) {
    canvas.remove();
    return { error: String(e.message || e).slice(0, 80) };
  }
  if (kind === 'reversed' && renderer.capabilities.reversedDepthBuffer !== true) {
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    return { error: 'no EXT_clip_control' };
  }
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.setClearColor(0x87a7c9, 1);
  renderer.autoClear = false;
  const gl = renderer.getContext();
  const world = new THREE.Scene();
  const near = nearGroup();
  const far = farGroup();
  world.add(near, far);
  const aspect = w / h;
  const place = (c) => {
    c.position.set(0, 2, 0);
    c.lookAt(0, 12, -50);
    c.updateMatrixWorld(true);
    return c;
  };
  const single = kind !== 'standard';
  const camNear = place(new THREE.PerspectiveCamera(60, aspect, 0.25, single ? 40000 : 3000));
  const camFar = place(new THREE.PerspectiveCamera(60, aspect, 300, 40000));
  const nearOnly = () => {
    near.visible = true;
    far.visible = false;
    renderer.clear();
    renderer.render(world, camNear);
  };
  const withFar = single
    ? () => {
        near.visible = true;
        far.visible = true;
        renderer.clear();
        renderer.render(world, camNear);
      }
    : () => {
        // the far ring first with its own camera and no lights (the near group is hidden, and three skips the lights of hidden objects), then the depth is cleared and the near scene goes over it
        near.visible = false;
        far.visible = true;
        renderer.clear();
        renderer.render(world, camFar);
        renderer.clearDepth();
        near.visible = true;
        far.visible = false;
        renderer.render(world, camNear);
      };
  const a = timeFrames(gl, nearOnly);
  const b = timeFrames(gl, withFar);
  for (const g of [near, far]) g.traverse((o) => o.geometry && o.geometry.dispose());
  renderer.dispose();
  renderer.forceContextLoss();
  canvas.remove();
  return { near: a, withFar: b };
}

async function costPart() {
  const pr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(200, Math.round(innerWidth * pr));
  const h = Math.max(200, Math.round(innerHeight * pr));
  const mp = (w * h) / 1e6;
  say(`Cost of the far ring at ${w}x${h} (${mp.toFixed(2)} megapixels, the phone's own size, at most 2 device pixels per css pixel); median of ${COST_FRAMES} frames, ms (render and wait for the GPU)`);
  const out = { w, h, mp };
  for (const kind of ['standard', 'log', 'reversed']) {
    await new Promise((r) => setTimeout(r, 120));
    const r = runCost(kind, w, h);
    out[kind] = r;
    const name = kind === 'standard' ? 'far pass (2nd render)' : kind === 'log' ? 'log depth, one render' : 'reversed depth, one render';
    if (r.error) say(name.padEnd(28) + ' not run: ' + r.error);
    else say(name.padEnd(28) + ` near scene ${r.near.toFixed(1)}   with the far ring ${r.withFar.toFixed(1)}   far ring adds ${(r.withFar - r.near).toFixed(1)}`);
  }
  return out;
}

async function main() {
  say('Smoking Cat probe 1: depth at distance, and what the far ring costs');
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2');
  if (!gl) {
    say('NO WEBGL2: this phone cannot run the game at all');
    showResult('depth v3', ['webgl2: NO', 'overall: FAIL - no WebGL 2, the game cannot run here', 'device: ' + navigator.userAgent]);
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
  const word = (mode) => (unsupported[mode] ? 'UNSUPPORTED' : verdict(perfect(mode)));

  let cost = null;
  let costError = null;
  try {
    cost = await costPart();
  } catch (e) {
    costError = String((e && e.message) || e).slice(0, 120);
    say('COST PART FAILED: ' + costError);
  }
  const ms = (v) => (typeof v === 'number' ? v.toFixed(1) : '?');
  const gpuName = String(facts.gpu).replace(/^ANGLE \(|\)$/g, '').slice(0, 60);
  let costLine;
  if (!cost) costLine = 'cost: not measured (' + costError + ')';
  else {
    const s = cost.standard;
    const l = cost.log;
    const r = cost.reversed;
    costLine =
      `${cost.w}x${cost.h} px: near scene ${ms(s?.near)} ms; far pass adds ${s?.error ? 'n/a' : ms(s.withFar - s.near)} (total ${ms(s?.withFar)}); ` +
      `log depth costs ${l?.error ? 'n/a' : ms(l.near - s.near)} on the near scene alone and the far ring adds ${l?.error ? 'n/a' : ms(l.withFar - l.near)} (total ${ms(l?.withFar)}); ` +
      `reversed ${r?.error ? 'not run' : 'adds ' + ms(r.withFar - r.near) + ' (total ' + ms(r.withFar) + ')'}`;
  }
  const oneLine = `SEND THIS TO THE LEAD: depth reversed ${word('reversed')}, log ${word('log')}, far pass ${word('farpass')} | ${costLine} | ${gpuName}, ${facts.cores} cores, ${facts.deviceMemory.split(' (')[0]}`;
  const body = [
    oneLine,
    '',
    ...facts2,
    'EXT_clip_control: ' + (clipControl ? 'YES' : 'NO'),
    'reversed depth: ' + (unsupported.reversed ? 'UNSUPPORTED (' + unsupported.reversed + ')' : verdict(perfect('reversed'))) + '   [% correct at 1/5/10/20/36 km (0.6/3.1/6.2/12.4/22.4 miles), 0.5 m gap  and  5 m gap: ' + row('reversed') + ']',
    'log depth:      ' + (unsupported.log ? 'UNSUPPORTED (' + unsupported.log + ')' : verdict(perfect('log'))) + '   [' + row('log') + ']',
    'far pass:       ' + (unsupported.farpass ? 'UNSUPPORTED (' + unsupported.farpass + ')' : verdict(perfect('farpass'))) + '   [' + row('farpass') + ']',
    'standard depth: ' + row('standard') + '   (expected to fail beyond 1 km: that is why the plan needs one of the three above)',
    'overall: ' + (perfect('reversed') ? 'PASS - reversed depth works on this phone' : perfect('farpass') ? 'PASS WITH FAR PASS ONLY - reversed depth does NOT work here, the second-camera far pass does' : 'FAIL - neither reversed depth nor the far pass is correct here'),
  ];
  if (cost) {
    body.push(
      `cost at ${cost.w}x${cost.h} (${cost.mp.toFixed(2)} MP), median ms of ${COST_FRAMES} frames, render + wait for the GPU; the near scene is 3 lit walls, 300 lit boxes, 8 point lights; the far ring 60 chunks, 216,000 vertices, always drawn:`,
    );
    for (const [kind, name] of [['standard', 'far pass (2nd render, 2nd camera)'], ['log', 'log depth, one render'], ['reversed', 'reversed depth, one render']]) {
      const r = cost[kind];
      body.push('  ' + name.padEnd(34) + (r.error ? 'not run: ' + r.error : `near scene ${ms(r.near)}   with far ring ${ms(r.withFar)}   far ring adds ${ms(r.withFar - r.near)}`));
    }
  }
  say('DONE. Tap "Copy result" below and paste it into the chat (or screenshot this page).');
  showResult('depth v3', body);
}
main().catch((e) => {
  say('ERROR ' + (e && e.message));
  showResult('depth v3', ['overall: ERROR ' + (e && e.message), 'device: ' + navigator.userAgent]);
});
