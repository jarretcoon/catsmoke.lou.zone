// Streaming PR 7b-1 GPU probe: do the shaders' camera-relative values hold at 0, 5, 20 and 40 miles from the origin, old form against new form, on the real GPU?
//   node scripts/probes/worldframe-probe.mjs        (run from the repo root; Chrome on this PC's real GPU; prints a table and one JSON line)
// For each distance, 120 random scenes (camera, an object origin within 900 m of it, a vertex within 40 m of that): three.js builds the matrices the
// way the game does (doubles, then float32 uniforms) and the REAL shader text of src/world/worldFrame.ts runs on the GPU, next to the old text
// (`modelMatrix * position`, `cameraPosition`). Each quantity is read back from a float render target and compared with the same number in doubles.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = process.cwd();
const { chromium } = await import('playwright');
const wf = await import(pathToFileURL(path.join(ROOT, 'src', 'world', 'worldFrame.ts')).href);

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (u === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script><body></body>');
  const f = path.join(ROOT, 'node_modules', u.replace(/^\//, ''));
  if (u === '/favicon.ico') return res.writeHead(204).end();
  if (!fs.existsSync(f)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': u.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }).end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && console.log('console.error', m.text().slice(0, 300)));
await page.goto(base + '/?map=old');
const MI = 1609.34;
const out = await page.evaluate(
  async ({ FLAT, MI, relExpr }) => {
    const THREE = await import('/three/build/three.module.js');
    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(4, 4);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false });
    const pts = new THREE.BufferGeometry();
    pts.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); // the object's vertex is set by `local` (a uniform): the point itself is the readout pixel
    const frag = `varying vec4 vOut; void main() { gl_FragColor = vOut; }`;
    const head = (body, extra = '') => `
      uniform vec3 uLocal; ${extra} varying vec4 vOut;
      void main() { ${body} gl_Position = vec4(-0.5, -0.5, 0.0, 1.0); gl_PointSize = 8.0; }`;
    // old forms, as the shaders had them; new forms from the chunk
    const mk = (vs) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: frag, uniforms: { uLocal: { value: new THREE.Vector3() } }, depthTest: false, depthWrite: false });
    const mats = {
      flatOld: mk(head('vec3 axis = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vOut = vec4(length(cameraPosition.xz - axis.xz), 0.0, 0.0, 1.0);')),
      flatNew: mk(head('vOut = vec4(wfFlatDistance(), 0.0, 0.0, 1.0);', FLAT)),
      relOld: mk(head('vec4 wp = modelMatrix * vec4(uLocal, 1.0); vOut = vec4(wp.xyz - cameraPosition, 1.0);')),
      relNew: mk(head(`vOut = vec4(${relExpr}, 1.0);`)),
    };
    const pointsMesh = new THREE.Points(pts, mats.flatOld);
    pointsMesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(pointsMesh);
    const camera = new THREE.PerspectiveCamera(56, 1, 0.25, 1600);
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const read = (m) => {
      pointsMesh.material = m;
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(scene, camera);
      const px = new Float32Array(4);
      // the point lands on pixel (1,1) (NDC -0.5 of 4)
      renderer.readRenderTargetPixels(rt, 1, 1, 1, 1, px);
      return px;
    };
    const rows = [];
    for (const miles of [0, 5, 20, 40]) {
      const R = miles * MI;
      let eFlatOld = 0, eFlatNew = 0, eRelOld = 0, eRelNew = 0;
      for (let k = 0; k < 120; k++) {
        const ang = rnd() * 2 * Math.PI;
        const cam = new THREE.Vector3(Math.cos(ang) * R + rnd() * 30, 1.7 + rnd() * 80, Math.sin(ang) * R + rnd() * 30);
        const origin = new THREE.Vector3(cam.x + (rnd() - 0.5) * 900, rnd() * 20, cam.z + (rnd() - 0.5) * 900);
        const local = new THREE.Vector3((rnd() - 0.5) * 40, rnd() * 30, (rnd() - 0.5) * 40);
        camera.position.copy(cam);
        camera.rotation.set((rnd() - 0.5) * 1.2, rnd() * 6.28, 0, 'YXZ');
        camera.updateMatrixWorld(true);
        pointsMesh.position.copy(origin); // doubles in the object's matrix, float32 only at upload
        pointsMesh.updateMatrixWorld(true);
        for (const m of [mats.relOld, mats.relNew]) m.uniforms.uLocal.value.copy(local);
        // three's own uniforms: modelMatrix (float32 of the doubles), viewMatrix, modelViewMatrix (view * model in doubles, then float32), cameraPosition (float32)
        const flatExact = Math.hypot(origin.x - cam.x, origin.z - cam.z);
        const relExact = [origin.x + local.x - cam.x, origin.y + local.y - cam.y, origin.z + local.z - cam.z];
        const fo = read(mats.flatOld)[0];
        const fn = read(mats.flatNew)[0];
        const ro = read(mats.relOld);
        const rn = read(mats.relNew);
        eFlatOld = Math.max(eFlatOld, Math.abs(fo - flatExact));
        eFlatNew = Math.max(eFlatNew, Math.abs(fn - flatExact));
        eRelOld = Math.max(eRelOld, Math.hypot(ro[0] - relExact[0], ro[1] - relExact[1], ro[2] - relExact[2]));
        eRelNew = Math.max(eRelNew, Math.hypot(rn[0] - relExact[0], rn[1] - relExact[1], rn[2] - relExact[2]));
      }
      rows.push({ miles, flatOldMm: eFlatOld * 1000, flatNewMm: eFlatNew * 1000, rayOldMm: eRelOld * 1000, rayNewMm: eRelNew * 1000 });
    }
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return { gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?', rows };
  },
  { FLAT: wf.FLAT_DISTANCE, MI, relExpr: wf.cameraRel('uLocal') }
);
console.log('GPU:', out.gpu);
console.log('miles | flat distance error (mm) old / new | camera-to-point vector error (mm) old / new');
for (const r of out.rows) console.log(String(r.miles).padStart(5), '|', r.flatOldMm.toFixed(3).padStart(8), '/', r.flatNewMm.toFixed(3).padStart(8), '|', r.rayOldMm.toFixed(3).padStart(8), '/', r.rayNewMm.toFixed(3).padStart(8));
console.log(JSON.stringify(out));
await browser.close();
server.close();
