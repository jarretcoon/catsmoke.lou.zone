// Light pool walk probe (streaming PR 1 pool, src/streaming/lightPool.ts): does a light pop while Lou walks down the Strip, and what does the pool do to the
// frame time of a slow phone?
//
//   node scripts/probes/lightpool-walk.mjs --mode=pops     [--site=dist-check] [--gpu] [--hz=20] [--speed=walk|sprint] [--dir=north|south] [--segments=8] [--seconds=12] [--times=day,night] [--skip=2] [--only=3] [--out=walk-pops.json] [--shots=2]
//   node scripts/probes/lightpool-walk.mjs --mode=realtime [--site=dist-check] [--gpu] [--throttle=6] [--segments=6] [--seconds=12] [--times=day,night] [--size=0] [--out=walk-rt.json]
//
// POPS: the frozen check build walks Lou north along the Strip (Welcome sign to Harmon Ave, or back with --dir=south), `segments` stretches of `seconds` each, spread
// from the Welcome sign to Harmon. After every rendered frame (the sim moves 1/hz s between frames: 20 Hz is a slow phone, 60 a fast one) the frame is drawn twice from ONE
// state, as the pool lights it and with every light on (LightPool.reference(true), what the game did without the pool), and both are read back and cut into 16 px blocks of
// mean colour. The pool's error in a block is (pool - all lights). A light that changes hands pops when that error CHANGES from one frame to the next, so the pop of a frame
// is the largest change, over blocks and colour channels, of the error since the frame before (in levels of 255). Walking itself moves both pictures the same way, so it
// does not show up in the pop. `--shots=n` saves the n worst frames (the frame before, the frame, the same frame with every light) as PNG.
//
// REALTIME: the game's own loop in Chrome with mobile emulation (412 x 915, 1.75 device pixels, touch), the CPU slowed `throttle` times after Ready, Lou holding W for
// `seconds` at each of `segments` places along the Strip, day and night; frame times from requestAnimationFrame, the shader programs, the pool's own numbers. `--size` sets
// the pool (default: the game's default, 0 = off).
// This is what a PC can say about a phone: a slowed CPU with a PC's GPU. It cannot say how a phone's GPU or thermals behave.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const arg = (name, d) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? d;
const SITE = path.resolve(ROOT, arg('site', 'dist-check'));
const mode = arg('mode', 'pops');
const useGpu = args.includes('--gpu');
const hz = Number(arg('hz', 20));
const speed = arg('speed', 'walk');
const dir = arg('dir', 'north');
const segments = Number(arg('segments', mode === 'pops' ? 8 : 6));
const seconds = Number(arg('seconds', 12));
const times = arg('times', 'day,night').split(',');
const size = arg('size', null);
const throttle = Number(arg('throttle', 6));
const shots = Number(arg('shots', 2));
// Frames at the start of a stretch that do not count. The stretch starts with a teleport, and the pool reads the camera one step before the camera has moved, so frame 0 is
// lit for the place Lou just left and frame 1 is right: the change between them is an artefact of the test's teleport, not a hand-over (the game never teleports).
const skip = Number(arg('skip', 2));
// `--only=3` or `--only=2,4`: run just those stretches (numbered from 0 in walking order), to look at one place again.
const only = arg('only', null)?.split(',').map(Number) ?? null;
const OUT = path.resolve(ROOT, arg('out', mode === 'pops' ? 'walk-pops.json' : 'walk-rt.json'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://walk').pathname);
  let file = path.join(SITE, p);
  if (!file.startsWith(SITE)) return res.writeHead(403).end();
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/?map=old${size !== null ? `&lightpool=${size}` : ''}`;

const { chromium } = await import('playwright');
const gpuArgs = useGpu ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: [...gpuArgs, '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required'] });
const MOBILE_UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36';
const context = await browser.newContext(
  mode === 'realtime'
    ? { viewport: { width: 412, height: 915 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, userAgent: MOBILE_UA }
    : { viewport: { width: 412, height: 915 }, deviceScaleFactor: 1 },
);
const page = await context.newPage();
await page.addInitScript((frozen) => {
  window.__freezeEarly = frozen;
  const stream = (s) => {
    let a = s >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  let next = stream(1);
  Math.random = () => next();
  window.__reseed = (s = 1) => {
    next = stream(s);
  };
}, mode === 'pops');
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));

const t0 = Date.now();
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 900000, polling: 500 });
const readySeconds = (Date.now() - t0) / 1000;
await page.click('#btn-new-game');
await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 60000 });
await page.keyboard.press('Escape');
await page.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 20000 });
if (mode === 'pops') await page.evaluate(() => window.__game.freeze());

// where each stretch starts: from the Welcome sign (z 872) to just short of Harmon Ave (z 214.8), on the east sidewalk
const Z_FROM = 860;
const Z_TO = 300;
const startZ = (k) => {
  const f = segments === 1 ? 0 : k / (segments - 1);
  const z = Z_FROM + (Z_TO - Z_FROM) * f;
  return dir === 'north' ? z : Z_FROM + Z_TO - z;
};
const X = 15;
const YAW = dir === 'north' ? 0 : Math.PI;
const pool = await page.evaluate(() => window.__game.world.lightPool?.stats() ?? null);
console.log(`${mode}: Ready in ${readySeconds.toFixed(1)} s, pool ${pool ? `size ${pool.size}` : 'off'}, ${segments} stretches of ${seconds} s, ${times.join('+')}`);

const result = { mode, site: path.basename(SITE), size: pool?.size ?? 0, readySeconds, hz, speed, dir, segments, seconds, skip, throttle: mode === 'realtime' ? throttle : null, runs: [], errors };

if (mode === 'pops') {
  for (const time of times) {
    for (let k = 0; k < segments; k++) {
      if (only && !only.includes(k)) continue;
      const z0 = startZ(k);
      const run = await page.evaluate(
        async ({ time, x, z0, yaw, seconds, hz, sprint, skip }) => {
          const g = window.__game;
          const gl = g.renderer.getContext();
          const canvas = document.getElementById('game-canvas');
          const W = gl.drawingBufferWidth;
          const H = gl.drawingBufferHeight;
          const BS = 16;
          const bw = Math.ceil(W / BS);
          const bh = Math.ceil(H / BS);
          const px = new Uint8Array(W * H * 4);
          const blocks = (out) => {
            out.fill(0);
            const cnt = new Float32Array(bw * bh);
            for (let y = 0; y < H; y++) {
              const by = (y / BS) | 0;
              for (let x = 0; x < W; x++) {
                const b = by * bw + ((x / BS) | 0);
                const o = (y * W + x) * 4;
                out[b * 3] += px[o];
                out[b * 3 + 1] += px[o + 1];
                out[b * 3 + 2] += px[o + 2];
                cnt[b]++;
              }
            }
            for (let b = 0; b < bw * bh; b++) {
              out[b * 3] /= cnt[b];
              out[b * 3 + 1] /= cnt[b];
              out[b * 3 + 2] /= cnt[b];
            }
          };
          window.__reseed(1);
          g.resetSim();
          window.__reseed(1);
          g.world.setTimePreset(time);
          g.tp(x, 0.5, z0);
          g.face(yaw);
          g.cam(yaw, 0.26, 4.2);
          g.advance(1.5); // settle on the ground
          const lp = g.world.lightPool;
          const P = new Float32Array(bw * bh * 3);
          const A = new Float32Array(bw * bh * 3);
          const Eprev = new Float32Array(bw * bh * 3);
          let have = false;
          const frames = [];
          g.keys.add('KeyW');
          if (sprint) g.keys.add('ShiftLeft');
          const startPos = g.catHolder.position.clone();
          const n = Math.round(seconds * hz);
          for (let i = 0; i < n; i++) {
            g.advance(1 / hz);
            g.drawNow();
            gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
            blocks(P);
            lp.reference(true);
            g.drawNow();
            gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
            blocks(A);
            lp.reference(false);
            let pop = 0;
            let popAt = -1;
            let err = 0;
            for (let j = 0; j < P.length; j++) {
              const e = P[j] - A[j];
              const ae = Math.abs(e);
              if (ae > err && i >= skip) err = ae;
              if (have && i >= skip) {
                const d = Math.abs(e - Eprev[j]);
                if (d > pop) {
                  pop = d;
                  popAt = j;
                }
              }
              Eprev[j] = e;
            }
            have = true;
            const st = lp.stats();
            frames.push([+pop.toFixed(2), +err.toFixed(2), st.relevant, st.dropped, st.swaps, popAt < 0 ? -1 : (popAt / 3) | 0]);
          }
          g.keys.clear();
          const end = g.catHolder.position;
          return { moved: Math.hypot(end.x - startPos.x, end.z - startPos.z), frames, W, H, bw, bh };
        },
        { time, x: X, z0, yaw: YAW, seconds, hz, sprint: speed === 'sprint', skip },
      );
      const pops = run.frames.map((f) => f[0]);
      const sorted = [...pops].sort((a, b) => a - b);
      const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
      const row = {
        time,
        k,
        z0: +z0.toFixed(0),
        moved: +run.moved.toFixed(1),
        frames: run.frames.length,
        popMedian: q(0.5),
        popP99: q(0.99),
        popMax: sorted[sorted.length - 1],
        over2: pops.filter((p) => p > 2).length,
        over4: pops.filter((p) => p > 4).length,
        over8: pops.filter((p) => p > 8).length,
        errMax: Math.max(...run.frames.map((f) => f[1])),
        relevantMax: Math.max(...run.frames.map((f) => f[2])),
        droppedMax: Math.max(...run.frames.map((f) => f[3])),
        swaps: run.frames[run.frames.length - 1][4] - run.frames[0][4],
        worst: pops.indexOf(sorted[sorted.length - 1]),
        worstBlock: run.frames[pops.indexOf(sorted[sorted.length - 1])][5],
        grid: [run.bw, run.bh],
      };
      result.runs.push(row);
      console.log(`${time.padEnd(5)} z ${String(row.z0).padStart(5)} moved ${String(row.moved).padStart(5)} m  pop median ${row.popMedian.toFixed(2)} p99 ${row.popP99.toFixed(2)} max ${row.popMax.toFixed(2)} (frame ${row.worst})  frames over 2/4/8: ${row.over2}/${row.over4}/${row.over8}  err max ${row.errMax.toFixed(1)}  relevant<=${row.relevantMax} dropped<=${row.droppedMax} swaps ${row.swaps}`);
    }
  }
  // the worst frames as pictures: run the stretch again to the frame and keep the one before it, the frame and the all-lights frame
  const worst = [...result.runs].sort((a, b) => b.popMax - a.popMax).slice(0, shots);
  for (const w of worst) {
    const pics = await page.evaluate(
      async ({ time, x, z0, yaw, hz, sprint, upto }) => {
        const g = window.__game;
        const canvas = document.getElementById('game-canvas');
        window.__reseed(1);
        g.resetSim();
        window.__reseed(1);
        g.world.setTimePreset(time);
        g.tp(x, 0.5, z0);
        g.face(yaw);
        g.cam(yaw, 0.26, 4.2);
        g.advance(1.5);
        const lp = g.world.lightPool;
        g.keys.add('KeyW');
        if (sprint) g.keys.add('ShiftLeft');
        let before = null;
        let at = null;
        let all = null;
        for (let i = 0; i <= upto; i++) {
          g.advance(1 / hz);
          if (i === upto - 1 || i === upto) {
            g.drawNow();
            const png = canvas.toDataURL('image/png');
            if (i === upto - 1) before = png;
            else {
              at = png;
              lp.reference(true);
              g.drawNow();
              all = canvas.toDataURL('image/png');
              lp.reference(false);
            }
          }
        }
        g.keys.clear();
        return { before, at, all };
      },
      { time: w.time, x: X, z0: startZ(w.k), yaw: YAW, hz, sprint: speed === 'sprint', upto: Math.max(1, w.worst) },
    );
    const stem = OUT.replace(/\.json$/, '') + `-${w.time}-z${w.z0}`;
    for (const [name, data] of Object.entries(pics)) if (data) fs.writeFileSync(`${stem}-${name}.png`, Buffer.from(data.split(',')[1], 'base64'));
    w.shots = path.basename(stem);
  }
} else {
  // REALTIME: slow the CPU after Ready, hold W at each place, and time the frames
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const loop = (t) => {
      window.__frames.push(t - last);
      last = t;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  for (const time of times) {
    for (let k = 0; k < segments; k++) {
      const z0 = startZ(k);
      await page.evaluate(
        ({ time, x, z0, yaw }) => {
          const g = window.__game;
          g.world.setTimePreset(time);
          g.tp(x, 0.5, z0);
          g.face(yaw);
          g.cam(yaw, 0.26, 4.2);
          g.keys.clear();
        },
        { time, x: X, z0, yaw: YAW },
      );
      await page.waitForTimeout(2500); // settle: the stream-in, the first shader use at this place
      const before = await page.evaluate(() => {
        window.__frames.length = 0;
        const g = window.__game;
        g.keys.add('KeyW');
        return { pos: [g.catHolder.position.x, g.catHolder.position.z], pool: g.world.lightPool?.stats() ?? null, programs: g.renderer.info.programs?.length ?? null };
      });
      await page.waitForTimeout(seconds * 1000);
      const after = await page.evaluate(() => {
        const g = window.__game;
        g.keys.clear();
        const f = window.__frames.slice();
        return { f, pos: [g.catHolder.position.x, g.catHolder.position.z], pool: g.world.lightPool?.stats() ?? null, programs: g.renderer.info.programs?.length ?? null };
      });
      const s = [...after.f].sort((a, b) => a - b);
      const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
      const row = {
        time,
        k,
        z0: +z0.toFixed(0),
        moved: +Math.hypot(after.pos[0] - before.pos[0], after.pos[1] - before.pos[1]).toFixed(1),
        frames: s.length,
        fps: +(s.length / seconds).toFixed(1),
        median: +q(0.5).toFixed(1),
        p95: +q(0.95).toFixed(1),
        p99: +q(0.99).toFixed(1),
        max: +s[s.length - 1].toFixed(1),
        over100: s.filter((v) => v > 100).length,
        over250: s.filter((v) => v > 250).length,
        programs: after.programs,
        pool: after.pool && { relevant: after.pool.relevant, dropped: after.pool.dropped, swaps: after.pool.swaps - (before.pool?.swaps ?? 0) },
      };
      result.runs.push(row);
      console.log(`${time.padEnd(5)} z ${String(row.z0).padStart(5)} moved ${String(row.moved).padStart(5)} m  ${String(row.fps).padStart(5)} fps  frame median ${row.median} p95 ${row.p95} p99 ${row.p99} max ${row.max} ms  >100 ms: ${row.over100}  programs ${row.programs}  pool ${row.pool ? `relevant ${row.pool.relevant} dropped ${row.pool.dropped} swaps ${row.pool.swaps}` : 'off'}`);
    }
  }
}

result.errors = errors;
fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(`${errors.length} page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}; wrote ${OUT}`);
await browser.close();
server.close();
