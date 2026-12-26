// The far ring, looked at and measured (streaming PR 10): serves the check build, loads it with ?farring=ghost (or without, with --off), and for day and
// night from the spawn and from two places far from it takes a screenshot and the frame's draw calls, triangles and time (`__game.bench`). Not run by CI.
//
//   node scripts/far-probe.mjs [--dist=dist-check] [--out=far-probe-out] [--off] [--gpu-software] [--places="x,z,yawDeg;x,z,yawDeg"] [--times=day,night] [--q=low|medium|high|ultra] [--depth [--std-near=300]] [--stress [--street-near=0.25 --street-far=45000]]
//
// Needs the check build (`bun run build:check`). Uses this machine's real GPU unless --gpu-software; the numbers are for comparing the two
// runs on one machine (with and without the ring), not for another one.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright');
const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? `--${n}=${d}`).split('=')[1];
const off = process.argv.includes('--off');
const soft = process.argv.includes('--gpu-software');
const SITE = path.resolve(ROOT, arg('dist', 'dist-check'));
const OUT = path.resolve(ROOT, arg('out', 'far-probe-out'));
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = path.join(SITE, p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const sleep = (ms) => new Promise((s) => setTimeout(s, ms));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: soft ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const errs = [];
if (process.argv.includes('--pix')) {
  // the same seeded random stream the PR check uses (scripts/check.mjs), so that a view can be made again exactly
  await page.addInitScript(() => {
    const stream = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    let next = stream(1);
    Math.random = () => next();
    window.__reseed = (s = 1) => { next = stream(s); };
  });
}
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
const quality = arg('q', '');
await page.goto(base + '?' + ['map=old', off ? '' : 'farring=ghost', quality ? `quality=${quality}` : ''].filter(Boolean).join('&'), { waitUntil: 'commit' });
let ready = false;
for (let i = 0; i < 480 && !ready; i++) { await sleep(250); ready = await page.evaluate(() => performance.getEntriesByType('mark').some((m) => m.name === 'game-ready')).catch(() => false); }
console.log('ready', ready, off ? '(ring off)' : '(ring: ghost)');
if (!ready) { console.log('errors', JSON.stringify(errs.slice(0, 4))); await browser.close(); server.close(); process.exit(1); }
await page.click('#btn-new-game'); await sleep(2500);
await page.getByText('Skip intro').first().click().catch(() => {}); await sleep(2500);
await page.evaluate(() => { window.__game.freeze(); window.__game.resetSim(); });
// --depth: the depth-precision probe. For 3, 10 and 25 miles out, the same cells (those whose whole bounding sphere lies in 0.4 to 2.5 times the
// distance, and inside the far plane) are drawn twice from the same camera: once with the far pass's planes (near 300 m, far 45 km) and once
// with planes made for that distance (a ratio of about 6:1, depth resolution of a few centimetres). A pixel that differs between the two is a
// depth-precision error (z-fighting or a wrong building in front). A third draw with the cells hidden marks which pixels the ring covers.
// --stress: how thin a separation the far pass resolves. The same test as scripts/probes/depth-probe.js (the device probe) but in the game's own far
// pass: two quads facing the camera, a white 'decal' at the distance d and a blue 'slab' h metres behind it, the decal drawn first (renderOrder), so
// that a depth tie lets the slab overwrite it. Drawn alone in the ring's material (no fog) at 3, 10 and 25 miles from the far pass's planes (near
// 300 m, far 45 km) and from the street pass's (near 0.25 m, far 45 km), each compared with planes made for the distance. Counts the decal's pixels
// that turned blue. The control must lose decals (the street planes do beyond a few miles); the far pass must not.
if (process.argv.includes('--stress')) {
  const out = [];
  await page.evaluate(() => window.__game.world.setTimePreset('day'));
  for (const mi of [3, 10, 25]) {
    for (const h of [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 30]) {
      const r = await page.evaluate(async ({ mi, h, sn, sf }) => {
        const g = window.__game;
        const ring = g.farRing;
        const d = mi * 1609.344;
        g.tp(0, 0.3, d);
        g.cam(0, 0.04, 5);
        for (let i = 0; i < 80; i++) { g.snap(0.4); if (ring.wanted.length > 0 && ring.cells.size >= ring.wanted.length) break; }
        ring.syncCamera();
        const cam = ring.camera.position;
        const proto = ring.group.children[0];
        const Mesh = proto.constructor, Geo = proto.geometry.constructor, Attr = proto.geometry.getAttribute('position').constructor;
        const wall = (z, size, rgb) => {
          const a = size / 2;
          const cx = cam.x, cy = cam.y - d * 0.04; // the screen's centre ray is 0.04 rad below the horizon
          const P = [cx - a, cy - a, z, cx + a, cy - a, z, cx + a, cy + a, z, cx - a, cy - a, z, cx + a, cy + a, z, cx - a, cy + a, z];
          const geo = new Geo();
          geo.setAttribute('position', new Attr(new Float32Array(P), 3));
          geo.setAttribute('normal', new Attr(new Float32Array(Array(6).fill([0, 0, 1]).flat()), 3));
          geo.setAttribute('uv', new Attr(new Float32Array(12), 2));
          geo.setAttribute('color', new Attr(new Float32Array(Array(6).fill(rgb).flat()), 3));
          const m = new Mesh(geo, ring.material);
          m.frustumCulled = false;
          return m;
        };
        const decal = wall(cam.z - d, d * 0.4, [0.95, 0.95, 0.95]);
        const slab = wall(cam.z - d - h, d * 0.4, [0.1, 0.2, 0.95]);
        decal.renderOrder = 0;
        slab.renderOrder = 1;
        const hidden = [...ring.group.children, ...ring.farScene.children.filter((o) => o !== ring.group)];
        const was = hidden.map((o) => o.visible);
        hidden.forEach((o) => { o.visible = false; });
        ring.group.add(decal, slab);
        const fogWas = ring.material.uniforms.uFogDensity.value;
        ring.material.uniforms.uFogDensity.value = 0;
        const px = async (url) => {
          const img = new Image();
          img.src = url;
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, c.width, c.height).data;
        };
        const draw = async (near, far) => {
          ring.camera.near = near; ring.camera.far = far; ring.camera.updateProjectionMatrix();
          g.drawNow();
          const url = document.querySelector('canvas').toDataURL('image/png');
          window.__lastShot = url; // read straight after the draw: the drawing buffer is not kept
          return px(url);
        };
        const ref = await draw(d * 0.5, d * 1.6);
        const shotRef = window.__lastShot;
        const far300 = await draw(300, 45000);
        const street = await draw(sn, sf);
        const shotStreet = window.__lastShot;
        ring.material.uniforms.uFogDensity.value = fogWas;
        ring.group.remove(decal, slab);
        decal.geometry.dispose(); slab.geometry.dispose();
        hidden.forEach((o, i) => { o.visible = was[i]; });
        ring.camera.near = 300; ring.camera.far = 45000; ring.camera.updateProjectionMatrix();
        const isDecal = (a, i) => a[i + 2] - a[i] < 40 && a[i] > 120; // grey-white, not the blue slab
        const isSlab = (a, i) => a[i + 2] - a[i] > 80;
        let decalPx = 0, lost300 = 0, lostStreet = 0;
        for (let i = 0; i < ref.length; i += 4) {
          if (!isDecal(ref, i)) continue;
          decalPx++;
          if (isSlab(far300, i)) lost300++;
          if (isSlab(street, i)) lostStreet++;
        }
        return { decalPx, lost300, lostStreet, shotRef: h === 5 ? shotRef : null, shotStreet: h === 5 ? shotStreet : null };
      }, { mi, h, sn: Number(arg('street-near', 0.25)), sf: Number(arg('street-far', 45000)) });
      if (r.shotRef) { fs.writeFileSync(path.join(OUT, `stress-${mi}mi-ref.png`), Buffer.from(r.shotRef.split(',')[1], 'base64')); fs.writeFileSync(path.join(OUT, `stress-${mi}mi-street.png`), Buffer.from(r.shotStreet.split(',')[1], 'base64')); }
      delete r.shotRef; delete r.shotStreet;
      out.push({ mi, 'decal gap m': h, ...r });
    }
  }
  console.table(out);
  fs.writeFileSync(path.join(OUT, 'stress-rows.json'), JSON.stringify(out, null, 1));
  console.log('errors', JSON.stringify(errs.slice(0, 4)));
  await browser.close();
  server.close();
  process.exit(0);
}
if (process.argv.includes('--depth')) {
  const out = [];
  for (const time of arg('times', 'day,night').split(',')) {
    await page.evaluate((t) => window.__game.world.setTimePreset(t), time);
    for (const spec of [{ mi: 3, y: 0.3, pitch: 0.04 }, { mi: 10, y: 0.3, pitch: 0.04 }, { mi: 25, y: 0.3, pitch: 0.04 }, { mi: 3, y: 900, pitch: 0.35 }, { mi: 10, y: 3000, pitch: 0.3 }, { mi: 25, y: 9000, pitch: 0.25 }]) {
      const r = await page.evaluate(async (spec) => {
        const g = window.__game;
        const ring = g.farRing;
        const stdNear = spec.stdNear;
        const M = 1609.344;
        const D = spec.mi * M;
        g.tp(0, spec.y, D);
        g.cam(0, spec.pitch, 5);
        for (let i = 0; i < 80; i++) {
          g.snap(0.4); // a render: the ring is re-selected and 4 cells are built each frame
          if (ring.wanted.length > 0 && ring.cells.size >= ring.wanted.length) break;
        }
        ring.syncCamera();
        // only the ring's cells are compared: the sky and the mountains share the far camera and would be clipped by the tight planes
        const others = ring.farScene.children.filter((o) => o !== ring.group);
        const cam = ring.camera.position;
        const lo = 0.4 * D;
        const hi = Math.min(2.5 * D, 44000);
        const meshes = ring.group.children;
        let used = 0;
        const keep = meshes.map((m) => {
          const s = m.geometry.boundingSphere;
          const dx = m.position.x + s.center.x - cam.x, dy = s.center.y - cam.y, dz = m.position.z + s.center.z - cam.z;
          const c = Math.hypot(dx, dy, dz);
          const ok = c - s.radius >= lo && c + s.radius <= hi;
          if (ok) used++;
          return ok;
        });
        const px = async (url) => {
          const img = new Image();
          img.src = url;
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, c.width, c.height).data;
        };
        const draw = async (show, near, far) => {
          others.forEach((o) => { o.visible = false; });
          meshes.forEach((m, i) => { m.visible = show && keep[i]; });
          ring.camera.near = near; ring.camera.far = far; ring.camera.updateProjectionMatrix();
          g.drawNow(); // a render without a simulation step: the cat and the smoke must not move between the draws being compared
          return px(document.querySelector('canvas').toDataURL('image/png'));
        };
        const fogWas = ring.material.uniforms.uFogDensity.value;
        ring.material.uniforms.uFogDensity.value = 0; // geometry, not haze
        const std = await draw(true, stdNear, 45000);
        const tight = await draw(true, Math.max(lo * 0.9, 1), hi * 1.1);
        const none = await draw(false, stdNear, 45000);
        ring.material.uniforms.uFogDensity.value = fogWas;
        meshes.forEach((m) => { m.visible = true; });
        others.forEach((o) => { o.visible = true; });
        ring.camera.near = 300; ring.camera.far = 45000; ring.camera.updateProjectionMatrix();
        let ringPx = 0, bad = 0, badStrong = 0;
        for (let i = 0; i < std.length; i += 4) {
          const dRing = Math.max(Math.abs(std[i] - none[i]), Math.abs(std[i + 1] - none[i + 1]), Math.abs(std[i + 2] - none[i + 2]));
          const dDepth = Math.max(Math.abs(std[i] - tight[i]), Math.abs(std[i + 1] - tight[i + 1]), Math.abs(std[i + 2] - tight[i + 2]));
          if (dRing > 12) ringPx++;
          if (dDepth > 12) bad++;
          if (dDepth > 48) badStrong++;
        }
        return { cells: meshes.length, wanted: ring.wanted.length, used, ringPx, bad, badStrong, lo: Math.round(lo), hi: Math.round(hi) };
      }, { ...spec, stdNear: Number(arg('std-near', 300)) });
      out.push({ time, mi: spec.mi, camY: spec.y, ...r });
    }
  }
  console.table(out);
  fs.writeFileSync(path.join(OUT, 'depth-rows.json'), JSON.stringify(out, null, 1));
  console.log('errors', JSON.stringify(errs.slice(0, 4)));
  await browser.close();
  server.close();
  process.exit(0);
}
// --seam: the depth-clear seam at the near/far boundary. At the spawn, looking four ways, at day, sunset and night: one frame with the ring
// and one with the ring's cells hidden (sky and mountains stay), saved as seam-<time>-<yaw>-on|off.png. A seam would be a visible line or a
// second fog band where the street pass ends (its far plane, 1.6 km, with the street fog opaque by about 1.5 km) and the ring begins (it
// discards inside 1.5 mi = 2.4 km). Also prints, per frame, the largest one-row brightness step in the band between 60 rows above and below the
// horizon for each of the two frames: a seam would be a step that the ring-on frame has and the ring-off frame does not.
if (process.argv.includes('--seam')) {
  const out = [];
  const SY = Number(arg('seam-y', 0.3)), SP = Number(arg('seam-pitch', 0.04)), TAG = SY > 5 ? 'air-' : '';
  for (const time of ['day', 'sunset', 'night']) {
    await page.evaluate((t) => window.__game.world.setTimePreset(t), time);
    for (const deg of [0, 90, 180, 270]) {
      const r = await page.evaluate(async ({ deg, SY, SP }) => {
        const g = window.__game;
        const ring = g.farRing;
        g.tp(1.5, SY, 919.6);
        g.cam((deg * Math.PI) / 180, SP, 5);
        for (let i = 0; i < 14; i++) g.advance(0.1);
        const px = async (url) => {
          const img = new Image();
          img.src = url;
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          return { w: img.width, h: img.height, d: ctx.getImageData(0, 0, c.width, c.height).data };
        };
        const grab = async () => { g.drawNow(); return document.querySelector('canvas').toDataURL('image/png'); };
        const onUrl = await grab();
        ring.group.visible = false;
        const offUrl = await grab();
        ring.group.visible = true;
        const a = await px(onUrl), b = await px(offUrl);
        // the horizon row: the topmost row where, in the ring-off frame, the middle columns stop being sky (a big step); fall back to the middle
        const lum = (im, x, y) => { const i = (y * im.w + x) * 4; return 0.2126 * im.d[i] + 0.7152 * im.d[i + 1] + 0.0722 * im.d[i + 2]; };
        const prof = (im) => { const p = []; for (let y = 0; y < im.h; y++) { let s = 0, n = 0; for (let x = Math.floor(im.w * 0.15); x < im.w * 0.85; x += 3) { s += lum(im, x, y); n++; } p.push(s / n); } return p; };
        const pa = prof(a), pb = prof(b);
        let hy = Math.floor(a.h / 2), best = 0;
        for (let y = Math.floor(a.h * 0.25); y < a.h * 0.75; y++) { const d = Math.abs(pb[y + 1] - pb[y]); if (d > best) { best = d; hy = y; } }
        const maxStep = (p) => { let m = 0, at = 0; for (let y = Math.max(1, hy - 60); y < Math.min(p.length, hy + 60); y++) { const d = Math.abs(p[y] - p[y - 1]); if (d > m) { m = d; at = y; } } return { step: +m.toFixed(2), row: at }; };
        let changed = 0, band = 0;
        for (let y = Math.max(0, hy - 60); y < Math.min(a.h, hy + 60); y++) for (let x = 0; x < a.w; x += 2) { band++; if (Math.abs(lum(a, x, y) - lum(b, x, y)) > 6) changed++; }
        return { hy, on: maxStep(pa), off: maxStep(pb), ringPxPct: +((100 * changed) / band).toFixed(1), onUrl, offUrl };
      }, { deg, SY, SP });
      fs.writeFileSync(path.join(OUT, `seam-${TAG}${time}-${deg}-on.png`), Buffer.from(r.onUrl.split(',')[1], 'base64'));
      fs.writeFileSync(path.join(OUT, `seam-${TAG}${time}-${deg}-off.png`), Buffer.from(r.offUrl.split(',')[1], 'base64'));
      out.push({ time, yaw: deg, horizonRow: r.hy, 'max step ring on': `${r.on.step} @${r.on.row}`, 'max step ring off': `${r.off.step} @${r.off.row}`, 'band px changed %': r.ringPxPct });
    }
  }
  console.table(out);
  fs.writeFileSync(path.join(OUT, 'seam-rows.json'), JSON.stringify(out, null, 1));
  console.log('errors', JSON.stringify(errs.slice(0, 4)));
  await browser.close();
  server.close();
  process.exit(0);
}
const custom = arg('places', '');

const places = custom ? custom.split(';').map((s, i) => { const [x, z, deg] = s.split(',').map(Number); return { id: `p${i}-${x}_${z}_${deg}`, tp: [x, 0.3, z], yaw: (deg * Math.PI) / 180 }; }) : [
  { id: 'spawn-north', tp: [1.5, 0.3, 919.6], yaw: 0 },
  { id: 'spawn-east', tp: [1.5, 0.3, 919.6], yaw: Math.PI / 2 },
  { id: 'far-north', tp: [0, 0.3, -20000], yaw: Math.PI },
  { id: 'far-east', tp: [30000, 0.3, 5000], yaw: Math.PI / 2 },
];
// --pix: exact frames for a pixel comparison between two builds (run it once on each with --dist=, then compare the PNG files byte for byte). Each view
// is made twice in a row the same way (resetSim, place, advance, one draw, the canvas read straight after it) so the run says whether it repeats
// itself; `same` is that self-check, and only a view that repeats can say anything about two builds.
if (process.argv.includes('--pix')) {
  const out = [];
  const crypto = await import('node:crypto');
  for (const time of arg('times', 'day,night').split(',')) {
    await page.evaluate((t) => window.__game.world.setTimePreset(t), time);
    for (const p of places) {
      const shot = [];
      const urls = [];
      for (let k = 0; k < 2; k++) {
        const url = await page.evaluate((p) => {
          const g = window.__game;
          g.resetSim();
          window.__reseed(1);
          g.tp(...p.tp);
          g.cam(p.yaw, 0.04, 5);
          for (let i = 0; i < 12; i++) g.advance(0.1);
          g.drawNow();
          return document.querySelector('canvas').toDataURL('image/png');
        }, p);
        shot.push(Buffer.from(url.split(',')[1], 'base64'));
        urls.push(url);
      }
      const d = await page.evaluate(async ([u0, u1]) => {
        const get = async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
        const a = await get(u0), b = await get(u1);
        let n = 0, big = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
        for (let i = 0; i < a.data.length; i += 4) { const dd = Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]); if (dd > 0) { n++; if (dd > 24) big++; const p = i / 4, x = p % a.width, y = (p / a.width) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
        return { n, big, box: n ? [x0, y0, x1, y1] : null };
      }, urls);
      const h = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 12);
      fs.writeFileSync(path.join(OUT, `pix-${time}-${p.id}.png`), shot[0]);
      out.push({ time, place: p.id, hash: h(shot[0]), same: h(shot[0]) === h(shot[1]), 'px differ': d.n, 'px big': d.big, box: d.box ? d.box.join(',') : '' });
    }
  }
  console.table(out);
  fs.writeFileSync(path.join(OUT, 'pix-rows.json'), JSON.stringify(out, null, 1));
  console.log('errors', JSON.stringify(errs.slice(0, 4)));
  await browser.close();
  server.close();
  process.exit(0);
}
const rows = [];
for (const time of arg('times', 'day,night').split(',')) {
  await page.evaluate((t) => window.__game.world.setTimePreset(t), time);
  for (const p of places) {
    const row = await page.evaluate(async (p) => {
      const g = window.__game;
      g.tp(...p.tp);
      g.cam(p.yaw, 0.04, 5);
      for (let i = 0; i < 12; i++) g.advance(0.1); // lets the ring build its cells (4 a frame) and the camera settle
      const b = g.bench(12);
      // the frame's real cost: the page clock is frozen in the check build, so time with a fresh iframe's clock, GPU-synced (gl.finish)
      const ifr = document.createElement('iframe');
      document.body.appendChild(ifr);
      const clock = ifr.contentWindow.performance;
      const gl = document.querySelector('canvas').getContext('webgl2');
      for (let i = 0; i < 6; i++) g.drawNow();
      gl.finish();
      const t0 = clock.now();
      for (let i = 0; i < 40; i++) { g.drawNow(); gl.finish(); }
      const drawMs = (clock.now() - t0) / 40;
      ifr.remove();
      const ring = g.farRing ? { ...g.farRing.stats } : null;
      return { bench: b, ring, drawMs, shot: g.snap(0.9) };
    }, p);
    fs.writeFileSync(path.join(OUT, `${off ? 'off' : 'ghost'}-${time}-${p.id}.jpg`), Buffer.from(row.shot.split(',')[1], 'base64'));
    rows.push({ time, place: p.id, drawMs: +row.drawMs.toFixed(2), calls: row.bench.calls, tris: row.bench.tris, cells: row.ring?.cells ?? 0, ringVertices: row.ring?.vertices ?? 0 });
  }
}
console.table(rows);
fs.writeFileSync(path.join(OUT, `${off ? 'off' : 'ghost'}${quality ? '-' + quality : ''}-rows.json`), JSON.stringify(rows, null, 1));
console.log('errors', JSON.stringify(errs.slice(0, 4)));
await browser.close();
server.close();
