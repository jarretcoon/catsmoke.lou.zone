// Device probe 2: how fast does a mid phone decode a 1 to 5 KB generated tile into a mesh, upload it, and draw 100 to 400 of them?
// Self-contained (three is bundled in). Tiles are fake but shaped like the plan's format: quantised boxes + road quads, one merged mesh per tile,
// one shared window atlas, tint in vertex colour. Open, tap "Run" (about 40 s), tap Copy result and paste it into the chat.
// The second button, the memory ramp, keeps adding 2048 x 2048 canvases + textures until the phone says no (it may reload the page: that is the answer).
import * as THREE from 'three';
import { deviceFacts, factLines, say, showResult, verdict } from './report.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const TILE = 402.3;

// The limits from streaming-plan.md section 8 for a mid phone: decode plus mesh build and the frame that adds a tile, each at most 8 ms; no frame over 100 ms while streaming.
const LIMIT_DECODE_MS = 8;
const LIMIT_ADD_MS = 8;
const LIMIT_HITCH_MS = 100;

// ---- the packed tile: header(2) + n buildings x 9 bytes (x u16, z u16, w u8, d u8, h u8, tint u8) + roads x 9 bytes (x1,z1,x2,z2 u16, width u8)
function makeTileBytes(nb, nr) {
  const buf = new ArrayBuffer(4 + nb * 9 + nr * 9);
  const dv = new DataView(buf);
  dv.setUint16(0, nb, true); dv.setUint16(2, nr, true);
  let o = 4;
  for (let i = 0; i < nb; i++) { dv.setUint16(o, (rnd() * 65535) | 0, true); dv.setUint16(o + 2, (rnd() * 65535) | 0, true); dv.setUint8(o + 4, 8 + ((rnd() * 60) | 0)); dv.setUint8(o + 5, 8 + ((rnd() * 60) | 0)); dv.setUint8(o + 6, 6 + ((rnd() * 100) | 0)); dv.setUint8(o + 7, (rnd() * 255) | 0); dv.setUint8(o + 8, 0); o += 9; }
  for (let i = 0; i < nr; i++) { dv.setUint16(o, (rnd() * 65535) | 0, true); dv.setUint16(o + 2, (rnd() * 65535) | 0, true); dv.setUint16(o + 4, (rnd() * 65535) | 0, true); dv.setUint16(o + 6, (rnd() * 65535) | 0, true); dv.setUint8(o + 8, 6 + ((rnd() * 20) | 0)); o += 9; }
  return buf;
}

// ---- decode to merged geometry: 20 vertices per building (4 walls + roof), 4 per road
function decodeTile(buf, ox, oz) {
  const dv = new DataView(buf);
  const nb = dv.getUint16(0, true), nr = dv.getUint16(2, true);
  const nv = nb * 20 + nr * 4, ni = nb * 30 + nr * 6;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Uint8Array(nv * 3);
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, ii = 0, o = 4;
  const k = TILE / 65535;
  const quad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, u1, v1, r, g, b) => {
    const base = v;
    const set = (px, py, pz, u, vv) => { const q = v * 3; pos[q] = px; pos[q + 1] = py; pos[q + 2] = pz; nor[q] = nx; nor[q + 1] = ny; nor[q + 2] = nz; uv[v * 2] = u; uv[v * 2 + 1] = vv; col[q] = r; col[q + 1] = g; col[q + 2] = b; v++; };
    set(ax, ay, az, 0, 0); set(bx, by, bz, u1, 0); set(cx, cy, cz, u1, v1); set(dx, dy, dz, 0, v1);
    idx[ii++] = base; idx[ii++] = base + 1; idx[ii++] = base + 2; idx[ii++] = base; idx[ii++] = base + 2; idx[ii++] = base + 3;
  };
  for (let i = 0; i < nb; i++, o += 9) {
    const x = ox + dv.getUint16(o, true) * k, z = oz + dv.getUint16(o + 2, true) * k;
    const w = dv.getUint8(o + 4) * 0.5, d = dv.getUint8(o + 5) * 0.5, h = dv.getUint8(o + 6) * 0.5, t = dv.getUint8(o + 7);
    const r = 120 + (t & 63), g = 110 + ((t >> 2) & 63), b = 100 + ((t >> 4) & 63);
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, uw = w / 4, ud = d / 4, uh = h / 3.5;
    quad(x0, 0, z1, x1, 0, z1, x1, h, z1, x0, h, z1, 0, 0, 1, uw, uh, r, g, b);
    quad(x1, 0, z0, x0, 0, z0, x0, h, z0, x1, h, z0, 0, 0, -1, uw, uh, r, g, b);
    quad(x1, 0, z1, x1, 0, z0, x1, h, z0, x1, h, z1, 1, 0, 0, ud, uh, r, g, b);
    quad(x0, 0, z0, x0, 0, z1, x0, h, z1, x0, h, z0, -1, 0, 0, ud, uh, r, g, b);
    quad(x0, h, z1, x1, h, z1, x1, h, z0, x0, h, z0, 0, 1, 0, 0.01, 0.01, r - 40, g - 40, b - 40);
  }
  for (let i = 0; i < nr; i++, o += 9) {
    const ax = ox + dv.getUint16(o, true) * k, az = oz + dv.getUint16(o + 2, true) * k, bx = ox + dv.getUint16(o + 4, true) * k, bz = oz + dv.getUint16(o + 6, true) * k, hw = dv.getUint8(o + 8) * 0.25;
    let dx = bx - ax, dz = bz - az; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const nxp = -dz * hw, nzp = dx * hw;
    quad(ax + nxp, 0.05, az + nzp, bx + nxp, 0.05, bz + nzp, bx - nxp, 0.05, bz - nzp, ax - nxp, 0.05, az - nzp, 0, 1, 0, 0.01, 0.01, 60, 60, 64);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return { geo: g, verts: nv, bytes: pos.byteLength + nor.byteLength + uv.byteLength + col.byteLength + idx.byteLength };
}

function atlasTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#c9c2b3'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#2b3a4a'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) g.fillRect(x * 32 + 6, y * 32 + 8, 20, 16);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t;
}

const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);

async function run() {
  document.getElementById('go').disabled = true;
  say('Smoking Cat probe 2: tile decode and draw');
  const canvas = document.getElementById('cv');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  const gl = renderer.getContext();
  const facts = factLines(deviceFacts(gl));
  facts.forEach((l) => say(l));
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87a7c9);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x556677, 1.4)); const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(80, 120, 40); scene.add(sun);
  const mat = new THREE.MeshStandardMaterial({ map: atlasTexture(), vertexColors: true, roughness: 0.9 });
  const cam = new THREE.PerspectiveCamera(60, canvas.clientWidth / canvas.clientHeight, 0.25, 12000);
  const px1 = new Uint8Array(4);
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1);

  const kinds = [['light', '(1 KB: 60 buildings, 40 roads)', 60, 40], ['dense', '(5 KB: 400 buildings, 120 roads)', 400, 120]];
  const resident = [];
  const R = {}; // the numbers the RESULT block quotes
  for (const [key, label, nb, nr] of kinds) {
    const bytes = Array.from({ length: 24 }, () => makeTileBytes(nb, nr));
    const dec = [], up = [];
    let verts = 0, gpuBytes = 0;
    for (let i = 0; i < 120; i++) {
      const ox = (i % 12) * TILE, oz = Math.floor(i / 12) * TILE;
      let t0 = performance.now();
      const d = decodeTile(bytes[i % 24], ox, oz);
      dec.push(performance.now() - t0);
      verts = d.verts; gpuBytes = d.bytes;
      const m = new THREE.Mesh(d.geo, mat); m.frustumCulled = false;
      scene.add(m); resident.push(m);
      cam.position.set(ox, 60, oz + 120); cam.lookAt(ox, 20, oz - 200); cam.updateMatrixWorld(true);
      t0 = performance.now();
      renderer.render(scene, cam); sync();
      up.push(performance.now() - t0);
      if (i % 10 === 9) await sleep(0);
    }
    const r = (R[key] = { verts, gpuKB: gpuBytes / 1024, wire: 4 + nb * 9 + nr * 9, decMed: pct(dec, 0.5), decP95: pct(dec, 0.95), decMax: Math.max(...dec), upMed: pct(up, 0.5), upP95: pct(up, 0.95), upMax: Math.max(...up), frames: {} });
    say(`${key} ${label}`);
    say(`  ${verts} vertices, ${(gpuBytes / 1024).toFixed(0)} KB of GPU memory per tile (plus the ${r.wire} byte download)`);
    say(`  decode to mesh   median ${f1(r.decMed)} ms   p95 ${f1(r.decP95)} ms   max ${f1(r.decMax)} ms`);
    say(`  upload + first draw (the frame that adds a tile)  median ${f1(r.upMed)} ms   p95 ${f1(r.upP95)} ms   max ${f1(r.upMax)} ms`);
    // steady frame time with N tiles resident
    for (const n of [113, 400]) {
      for (let j = 0; j < resident.length; j++) resident[j].visible = j < n;
      while (resident.length < n) { const ox = (resident.length % 20) * TILE, oz = Math.floor(resident.length / 20) * TILE; const d = decodeTile(bytes[resident.length % 24], ox, oz); const m = new THREE.Mesh(d.geo, mat); m.frustumCulled = false; scene.add(m); resident.push(m); }
      for (let j = 0; j < resident.length; j++) resident[j].visible = j < n;
      const ft = [];
      for (let f = 0; f < 40; f++) { cam.position.set(2000 + f * 3, 40, 2000); cam.lookAt(2000 + f * 3, 20, 1500); cam.updateMatrixWorld(true); const t0 = performance.now(); renderer.render(scene, cam); sync(); ft.push(performance.now() - t0); await sleep(0); }
      r.frames[n] = { med: pct(ft, 0.5), p95: pct(ft, 0.95) };
      say(`  ${n} tiles resident (${n} draw calls, ${(n * verts / 1e6).toFixed(2)} M vertices): frame ${f1(r.frames[n].med)} ms median, ${f1(r.frames[n].p95)} ms p95`);
    }
    for (const m of resident) { scene.remove(m); m.geometry.dispose(); }
    resident.length = 0;
    say('');
    await sleep(100);
  }
  // hitch: stream dense tiles while the page keeps animating, 1 / 2 / 4 per frame
  const bytes = makeTileBytes(400, 120);
  say('Streaming 48 dense tiles while animating (the hitch test): worst frame and frames over 25 ms');
  const hitch = {};
  for (const per of [1, 2, 4]) {
    let n = 0; const ms = []; let last = performance.now();
    await new Promise((resolve) => {
      const step = () => {
        const now = performance.now(); ms.push(now - last); last = now;
        for (let q = 0; q < per && n < 48; q++, n++) { const d = decodeTile(bytes, (n % 12) * TILE, Math.floor(n / 12) * TILE); const m = new THREE.Mesh(d.geo, mat); m.frustumCulled = false; scene.add(m); resident.push(m); }
        cam.position.set(1000, 50, 400 + n * 4); cam.lookAt(1000, 20, -200); cam.updateMatrixWorld(true);
        renderer.render(scene, cam);
        if (n < 48 || ms.length < 30) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
    const body = ms.slice(2);
    hitch[per] = { worst: Math.max(...body), med: pct(body, 0.5), over25: body.filter((x) => x > 25).length, total: body.length };
    say(`  ${per} tile(s) per frame: worst ${f1(hitch[per].worst)} ms, median ${f1(hitch[per].med)} ms, ${hitch[per].over25} of ${hitch[per].total} frames over 25 ms`);
    for (const m of resident) { scene.remove(m); m.geometry.dispose(); }
    resident.length = 0;
    await sleep(200);
  }
  const heap = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : 'hidden by this browser';
  say('JS heap now: ' + heap);
  say('');
  const d = R.dense;
  const worstHitch = Math.max(...Object.values(hitch).map((h) => h.worst));
  const pass = { decode: d.decMed <= LIMIT_DECODE_MS, add: d.upMed <= LIMIT_ADD_MS, hitch: worstHitch <= LIMIT_HITCH_MS };
  const body = [
    ...facts,
    `decode a dense tile to a mesh: median ${f1(d.decMed)} ms (p95 ${f1(d.decP95)})   limit ${LIMIT_DECODE_MS} ms   ${verdict(pass.decode)}`,
    `the frame that adds a dense tile: median ${f1(d.upMed)} ms (p95 ${f1(d.upP95)}, max ${f1(d.upMax)})   limit ${LIMIT_ADD_MS} ms   ${verdict(pass.add)}`,
    `streaming 1/2/4 dense tiles a frame: worst frame ${Object.entries(hitch).map(([k, h]) => k + '/frame ' + f1(h.worst) + ' ms').join(', ')}   limit ${LIMIT_HITCH_MS} ms   ${verdict(pass.hitch)}`,
    `113 / 400 dense tiles resident: frame ${f1(d.frames[113].med)} / ${f1(d.frames[400].med)} ms median, ${f1(d.frames[113].p95)} / ${f1(d.frames[400].p95)} ms p95 (information, no limit)`,
    `memory estimate: a dense tile is ${d.gpuKB.toFixed(0)} KB of GPU memory and ${d.wire} bytes on the wire, a light tile ${R.light.gpuKB.toFixed(0)} KB and ${R.light.wire} bytes; 400 dense tiles resident = ${(400 * d.gpuKB / 1024).toFixed(0)} MB of GPU memory`,
    'JS heap after the run: ' + heap,
    'overall: ' + (pass.decode && pass.add && pass.hitch ? 'PASS - a phone like this can stream generated tiles within the plan' : 'FAIL - ' + [!pass.decode && 'decode', !pass.add && 'adding a tile', !pass.hitch && 'hitch'].filter(Boolean).join(', ') + ' over the limit on this phone'),
  ];
  say('DONE. Tap "Copy result" below and paste it into the chat (or screenshot this page).');
  showResult('tile v2', body);
  renderer.dispose();
}

// ---- the memory ramp: how much canvas + texture memory does this phone hold before it stops?
const RAMP_KEY = 'smokingcat-probe-ramp';
const STEP_MB = 37; // one 2048 x 2048 canvas = 16 MB of backing store, plus its mipmapped RGBA texture on the GPU = about 21 MB
function rampLast() {
  try { return JSON.parse(localStorage.getItem(RAMP_KEY) || 'null'); } catch { return null; }
}
const rampSave = (o) => { try { localStorage.setItem(RAMP_KEY, JSON.stringify(o)); } catch { /* private mode: no memory of a crash, the live run still works */ } };

async function ramp() {
  document.getElementById('ramp').disabled = true;
  document.getElementById('go').disabled = true;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false });
  const facts = factLines(deviceFacts(renderer.getContext()));
  say('Memory ramp: each step adds one 2048 x 2048 canvas and uploads it as a mipmapped texture (about ' + STEP_MB + ' MB). If the page dies and reloads, that is the answer: it tells you how far it got.');
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
  scene.add(quad);
  const keep = [];
  let reached = 0, why = '';
  const MAXSTEPS = Number(new URLSearchParams(location.search).get('maxsteps')) || 90; // ?maxsteps=6 for a quick test
  for (let i = 1; i <= MAXSTEPS; i++) {
    rampSave({ trying: i, ok: i - 1, mb: (i - 1) * STEP_MB, at: Date.now(), done: false });
    try {
      const c = document.createElement('canvas'); c.width = c.height = 2048;
      const g = c.getContext('2d');
      g.fillStyle = `hsl(${(i * 37) % 360} 60% 50%)`; g.fillRect(0, 0, 2048, 2048);
      g.fillStyle = '#000'; g.fillRect(i * 11 % 2000, i * 7 % 2000, 40, 40);
      const t = new THREE.CanvasTexture(c);
      quad.material.map = t; quad.material.needsUpdate = true;
      renderer.render(scene, cam); // uploads the texture and its mipmaps
      if (renderer.getContext().isContextLost()) { why = 'the graphics context was lost at step ' + i; break; }
      const err = renderer.getContext().getError();
      if (err !== 0) { why = 'WebGL error ' + err + ' at step ' + i; break; }
      keep.push([c, t]);
      reached = i;
    } catch (e) { why = 'an exception at step ' + i + ': ' + String(e && e.message).slice(0, 60); break; }
    if (i % 5 === 0) say(`  step ${i}: ${i * STEP_MB} MB of canvas + texture so far` + (performance.memory ? `, JS heap ${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB` : ''));
    await sleep(30);
  }
  rampSave({ trying: reached, ok: reached, mb: reached * STEP_MB, at: Date.now(), done: true, why });
  const mb = reached * STEP_MB;
  const stopped = reached < MAXSTEPS;
  if (!stopped) why = 'no failure up to the ceiling of this test (' + MAXSTEPS + ' steps)';
  const body = [...facts, `memory ramp: held ${mb} MB of canvas + texture memory (${reached} steps of ${STEP_MB} MB) - ${why}`, 'overall: ' + (!stopped ? 'PASS - held all ' + mb + ' MB the test asked for, nothing failed' : mb >= 1000 ? 'PASS - at least 1 GB held before it stopped' : 'LOW - this phone stopped under 1 GB; the game must budget below ' + mb + ' MB here')];
  say('RAMP DONE.');
  showResult('ramp v2', body);
  for (const [c, t] of keep) { t.dispose(); c.width = c.height = 1; }
  renderer.dispose();
}

function showPrevious() {
  const p = rampLast();
  if (p && !p.done) {
    const t = `Last time the page died while adding step ${p.trying} of the memory ramp: the phone held about ${p.mb} MB of canvas + texture memory (${p.ok} steps of ${STEP_MB} MB) and then the browser killed the page. Tell this number to the plan.`;
    say(t);
    showResult('ramp v2 (page died)', ['memory ramp: the page DIED at step ' + p.trying + '; last good step ' + p.ok + ' = about ' + p.mb + ' MB of canvas + texture memory', 'device: ' + navigator.userAgent, 'overall: ' + (p.mb >= 1000 ? 'PASS - at least 1 GB held' : 'LOW - this phone dies under 1 GB: the game must budget below ' + p.mb + ' MB here')]);
    say('');
  }
}
document.getElementById('go').addEventListener('click', () => run().catch((e) => { say('ERROR ' + (e && e.message)); showResult('tile v2', ['overall: ERROR ' + (e && e.message), 'device: ' + navigator.userAgent]); }));
document.getElementById('ramp').addEventListener('click', () => ramp().catch((e) => { say('ERROR ' + (e && e.message)); }));
showPrevious();
