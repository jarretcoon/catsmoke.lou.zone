// Device probe 3 (12-09, the iPhone crash hunt): the game's renderer start-up with three.js and NO world: context with the game's attributes, pixel ratio,
// shadow map, the post chain (half-float MSAA target, bloom, output), the first shader compile, the first frame, 90 frames. The tiers are the game's
// (src/graphicsTiers.ts: low / medium / high), medium is what a phone starts at. Every step is written to localStorage BEFORE it runs, so after a killed
// page the top of the page says which step it died in. Nothing is sent anywhere.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const KEY = 'cs-rend-probe';
const $ = (id) => document.getElementById(id);
const T0 = Date.now();
let runs = [];
try {
  runs = JSON.parse(localStorage.getItem(KEY) || '[]');
} catch {
  runs = [];
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(runs.slice(-150)));
  } catch {
    /* storage may be off */
  }
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const line = (r) => '[' + ((r.t / 1000) | 0) + 's] ' + r.s + ' ' + r.m;
const logBox = () => $('out');
function log(s, m) {
  const r = { t: Date.now() - T0, s, m };
  runs.push(r);
  save(); // synchronous: on disk before whatever comes next
  const cls = s === 'OK' ? 'ok' : s === 'FAIL' ? 'bad' : s === 'START' ? 'warn' : '';
  logBox().insertAdjacentHTML('beforeend', '<span class="' + cls + '">' + esc(line(r)) + '</span>\n');
}

const css = document.createElement('style');
css.textContent = '.ok{color:#7e7}.bad{color:#f77}.warn{color:#fc5}button.sm{font-size:15px;padding:9px 12px;margin:3px 4px 3px 0;background:#ddd}select{font-size:16px;padding:6px}';
document.head.appendChild(css);

// what the last visit left
{
  const last = runs[runs.length - 1];
  const box = document.createElement('pre');
  if (!runs.length) box.textContent = '(first visit)';
  else {
    const loads = runs.filter((r) => r.s === 'LOAD').length;
    box.innerHTML = (last.s === 'START' ? '<span class="bad">THE PAGE DIED DURING THIS STEP: ' + esc(last.m) + '</span>\n' : '<span class="ok">the last step finished (' + esc(last.s) + ')</span>\n') + 'visits so far: ' + loads + '\nlast lines:\n' + esc(runs.slice(-6).map(line).join('\n'));
  }
  const h = document.createElement('h2');
  h.style.cssText = 'font-size:16px;margin:10px 0 4px';
  h.textContent = 'What happened last time';
  $('out').before(h, box);
}
log('LOAD', 'page opened, ' + Math.round(performance.now()) + ' ms after navigation start');

// the game's tiers (src/graphicsTiers.ts)
const TIERS = {
  low: { cap: 1, shadows: false, shadowSize: 1024, msaa: 0 },
  medium: { cap: 1.25, shadows: true, shadowSize: 1024, msaa: 2 },
  high: { cap: 2, shadows: true, shadowSize: 2048, msaa: 4 },
};

// ---------------------------------------------------------------- the controls
const ui = document.createElement('div');
ui.innerHTML =
  '<p>Level <select id="tier"><option value="medium">Medium (a phone starts here)</option><option value="high">High</option><option value="low">Low</option></select> ' +
  'Antialias <select id="aa"><option value="1">on (the game)</option><option value="0">off</option></select> ' +
  'Pixel ratio cap <select id="dpr"><option value="0">the tier\'s (the game)</option><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></p>' +
  '<p><button id="all">Run all in game order</button> <button id="reset" class="sm">Start again (free everything)</button></p><div id="steps"></div>' +
  '<p style="color:#aaa">Open the game with one change: <a href="/?trace=1" style="color:#fc5">/?trace=1</a> · <a href="/?trace=1&aa=0" style="color:#fc5">aa=0</a> · <a href="/?trace=1&dpr=1" style="color:#fc5">dpr=1</a> · <a href="/?trace=1&q=low" style="color:#fc5">q=low</a> · <a href="/probes/ctx" style="color:#fc5">the context page</a></p>';
$('out').before(ui);

let S = null; // the live renderer, scene, composer

function free() {
  if (!S) return;
  try {
    S.composer?.dispose();
    S.renderer.dispose();
    S.renderer.forceContextLoss();
  } catch {
    /* ignore */
  }
  S.canvas.remove();
  S = null;
}

function makeScene() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x9fc4e8, 0.0018);
  scene.background = new THREE.Color(0x070917);
  scene.add(new THREE.HemisphereLight(0x7c92d6, 0x201828, 0.85));
  const sun = new THREE.DirectionalLight(0xfff4de, 2.4);
  sun.position.set(40, 80, 30);
  sun.castShadow = true;
  sun.shadow.camera.left = -70;
  sun.shadow.camera.right = 70;
  sun.shadow.camera.top = 70;
  sun.shadow.camera.bottom = -70;
  scene.add(sun, sun.target);
  // a 2048 x 4096 canvas texture (the game's biggest pictures are this size) on the ground
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 4096;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 2048, 4096);
  g.addColorStop(0, '#3b3a40');
  g.addColorStop(1, '#8a6f4a');
  x.fillStyle = g;
  x.fillRect(0, 0, 2048, 4096);
  x.fillStyle = '#fff';
  x.font = 'bold 120px sans-serif';
  for (let i = 0; i < 20; i++) x.fillText('STRIP ' + i, 80, 200 + i * 200);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 800), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(geo, i % 5 === 0 ? new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL((i * 0.13) % 1, 1, 0.55) }) : new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL((i * 0.07) % 1, 0.4, 0.5), roughness: 0.6, metalness: i % 7 === 0 ? 0.8 : 0.1 }));
    m.scale.set(4 + (i % 5), 6 + ((i * 3) % 30), 4 + (i % 4));
    m.position.set(((i % 9) - 4) * 22, m.scale.y / 2, -Math.floor(i / 9) * 30 + 40);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  }
  for (let i = 0; i < 4; i++) {
    const p = new THREE.PointLight(0xff66aa, 40, 60, 2);
    p.position.set(-30 + i * 20, 6, -10 - i * 15);
    scene.add(p);
  }
  return { scene, sun };
}

const STEPS = [
  [
    '1. make the renderer (the game\'s attributes) and the canvas',
    () => {
      free();
      const tier = TIERS[$('tier').value];
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'width:100%;height:200px;display:block;background:#000;margin:8px 0';
      $('steps').after(canvas);
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: $('aa').value === '1', powerPreference: 'high-performance' });
      const cap = Number($('dpr').value) || tier.cap;
      const pr = Math.min(window.devicePixelRatio, cap);
      renderer.setPixelRatio(pr);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      S = { canvas, renderer, tier, pr };
      return 'drawing buffer ' + canvas.width + 'x' + canvas.height + ' (pixel ratio ' + pr + ')';
    },
  ],
  [
    '2. shadow map and the scene (a 2048x4096 picture, 90 boxes, lights)',
    () => {
      const { renderer, tier } = S;
      renderer.shadowMap.enabled = tier.shadows;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const { scene, sun } = makeScene();
      sun.castShadow = tier.shadows;
      sun.shadow.mapSize.set(tier.shadowSize, tier.shadowSize);
      const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 1600);
      camera.position.set(0, 14, 90);
      camera.lookAt(0, 6, 0);
      Object.assign(S, { scene, camera, sun });
      return 'shadows ' + (tier.shadows ? tier.shadowSize + 'px' : 'off');
    },
  ],
  [
    '3. the post chain: half-float target with MSAA, bloom, output',
    () => {
      const { renderer, tier, pr } = S;
      if (tier.msaa === 0) return 'Low has no post chain';
      const w = Math.round(window.innerWidth * pr);
      const h = Math.round(window.innerHeight * pr);
      const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: tier.msaa });
      const composer = new EffectComposer(renderer, rt);
      composer.addPass(new RenderPass(S.scene, S.camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.6, 0.4, 0.9));
      composer.addPass(new OutputPass());
      composer.setPixelRatio(pr);
      composer.setSize(window.innerWidth, window.innerHeight);
      S.composer = composer;
      return 'target ' + w + 'x' + h + ' half float x' + tier.msaa + ' samples';
    },
  ],
  [
    '4. first shader compile (renderer.compile, all programs at once)',
    () => {
      const t0 = performance.now();
      const programs = S.renderer.compile(S.scene, S.camera);
      return 'compiled in ' + Math.round(performance.now() - t0) + ' ms; ' + (S.renderer.info.programs?.length ?? '?') + ' programs';
    },
  ],
  [
    '5. the same through compileAsync (what the game\'s loader uses)',
    async () => {
      const t0 = performance.now();
      await S.renderer.compileAsync(S.scene, S.camera);
      return 'ready in ' + Math.round(performance.now() - t0) + ' ms';
    },
  ],
  [
    '6. the first frame',
    () => {
      const t0 = performance.now();
      if (S.composer) S.composer.render(0.016);
      else S.renderer.render(S.scene, S.camera);
      const gl = S.renderer.getContext();
      const px = new Uint8Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.finish();
      const m = S.renderer.info.memory;
      return 'drawn in ' + Math.round(performance.now() - t0) + ' ms, error ' + gl.getError() + ', geometries ' + m.geometries + ', textures ' + m.textures;
    },
  ],
  [
    '7. ninety frames',
    () =>
      new Promise((resolve) => {
        const times = [];
        let last = performance.now();
        let n = 0;
        const tick = () => {
          const now = performance.now();
          times.push(now - last);
          last = now;
          S.camera.position.x = Math.sin(n * 0.03) * 30;
          S.camera.lookAt(0, 6, 0);
          if (S.composer) S.composer.render(0.016);
          else S.renderer.render(S.scene, S.camera);
          if (++n < 90) requestAnimationFrame(tick);
          else {
            const s = times.slice(1).sort((a, b) => a - b);
            resolve('frames: median ' + s[(s.length / 2) | 0].toFixed(1) + ' ms, p95 ' + s[Math.floor(s.length * 0.95)].toFixed(1) + ' ms, worst ' + s[s.length - 1].toFixed(1) + ' ms');
          }
        };
        requestAnimationFrame(tick);
      }),
  ],
];

async function runStep(i) {
  const [name, fn] = STEPS[i];
  if (i > 0 && !S) {
    log('FAIL', name + ' -> run step 1 first');
    return false;
  }
  log('START', name + ' [' + $('tier').value + ', aa ' + $('aa').value + ', dpr cap ' + $('dpr').value + ']');
  try {
    const r = await fn();
    log('OK', name + (typeof r === 'string' ? ' -> ' + r : ''));
    return true;
  } catch (e) {
    log('FAIL', name + ' -> ' + (e && e.message ? e.message : e));
    return false;
  }
}
STEPS.forEach((st, i) => {
  const b = document.createElement('button');
  b.className = 'sm';
  b.textContent = st[0];
  b.onclick = () => runStep(i);
  $('steps').appendChild(b);
});
$('all').onclick = async () => {
  for (let i = 0; i < STEPS.length; i++) {
    if (!(await runStep(i))) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  log('NOTE', 'run finished');
};
$('reset').onclick = () => {
  free();
  log('NOTE', 'freed');
};
