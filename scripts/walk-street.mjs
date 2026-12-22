// Lou on the streets of the real-size map (?map=real), with real key presses: he begs from the walkers, poses for a photo, swipes a pack and a tourist's cig,
// stands with a street act, sits on a bench and knocks a bin over. Then he visits every stretch of the Boulevard (src/districts/streetLife.district.ts), and
// nothing that stands or walks there may be in something solid.
//
//   bun run build:check && node scripts/walk-street.mjs [--shots=folder] [--no-sweep] [--no-play]
//   bun run build:check && node scripts/walk-street.mjs --blocked   (writes data/street/blocked.json for scripts/street-spots.mjs)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOCKED, placesToAsk } from './street-spots.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'dist-check');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' };
const shots = process.argv.find((a) => a.startsWith('--shots='))?.slice(8);
const cells = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'street', 'spots.json'), 'utf8'));
if (!fs.existsSync(path.join(SITE, 'index.html'))) throw new Error('no dist-check: run `bun run build:check` first');

const server = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = p.startsWith(SITE) && fs.existsSync(p) && !fs.statSync(p).isDirectory() ? p : path.join(SITE, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const { chromium } = await import('playwright');
const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const problems = [];
const bad = (m) => {
  problems.push(m);
  console.error(`  ${m}`);
};

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => bad(`page error: ${e.message.slice(0, 200)}`));
  page.on('console', (m) => m.type() === 'error' && !/audio device/.test(m.text()) && bad(`console error: ${m.text().slice(0, 200)}`));
  const shoot = async (name) => {
    if (!shots) return;
    fs.mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: path.join(shots, `street-${name}.png`) });
  };
  /** Stands Lou at (x, z), looking at (tx, tz). */
  const put = (x, y, z, tx, tz) =>
    page.evaluate(([a, h, b, c, d]) => {
      window.__game.catHolder.position.set(a, h, b);
      window.__game.cam(Math.atan2(a - c, b - d), 0.2, 5);
    }, [x, y + 0.1, z, tx, tz]);
  const loaded = (id) => page.waitForFunction((i) => window.__game.world.streaming.loader.state(i) === 'loaded', id, { timeout: 120000, polling: 200 });
  const stats = () => page.evaluate(() => ({ cash: window.__game.state().cash, stash: window.__game.state().cigStash, ...window.__game.state().stats }));
  const prompt = () => page.evaluate(() => window.__game.prompt());
  const soon = (fn, of, ms = 8000) => page.waitForFunction(fn, of, { timeout: ms, polling: 100 }).then(() => true, () => false);

  await page.goto(`http://127.0.0.1:${server.address().port}/?map=real&stats=0`);
  await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 250 });
  await page.click('#btn-new-game');
  await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 60000 });
  for (let i = 0; i < 40 && !(await page.evaluate(() => !document.querySelector('.intro') || document.querySelector('.intro').hidden === true)); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }

  if (process.argv.includes('--blocked')) {
    const ask = placesToAsk().sort((a, b) => b[1] - a[1]);
    const found = [];
    const own = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'street', 'spots.json'), 'utf8')).flatMap((s) => [...s.urns, ...s.bins, ...s.racks, ...s.benches].map((o) => [o.x, o.z])); // (its own things are not in its way)
    for (let i = 0; i < ask.length; ) {
      const z = ask[i][1];
      const some = [];
      while (i < ask.length && ask[i][1] > z - 60) some.push(ask[i++]);
      const mid = some[some.length >> 1];
      await put(mid[0], 0.1, mid[1], mid[0], mid[1] - 5);
      await page.waitForTimeout(3000);
      await page.waitForFunction(() => window.__game.world.streaming.loader.buildingId() === null, null, { timeout: 60000, polling: 200 }).catch(() => {});
      found.push(...(await page.evaluate(([places, own]) => {
        const near = window.__game.world.colliders.filter((k) => !own.some(([a, b]) => k.minX < a && k.maxX > a && k.minZ < b && k.maxZ > b && k.maxX - k.minX < 3 && k.maxZ - k.minZ < 3));
        return places.filter(([x, pz, y]) => near.some((k) => k.minX < x + 0.3 && k.maxX > x - 0.3 && k.minZ < pz + 0.3 && k.maxZ > pz - 0.3 && k.topY > y + 0.35 && k.minY < y + 1.8));
      }, [some, own])).map(([x, pz]) => [x, pz]));
    }
    fs.writeFileSync(BLOCKED, `[\n${found.map((p) => JSON.stringify(p)).join(',\n')}\n]\n`);
    console.log(`  ${found.length} of ${ask.length} places stand in something solid`);
  } else if (!process.argv.includes('--no-play')) {
    await loaded('street-sign');
    await put(-8, 0.2, 3652, -8, 3644);
    await page.waitForTimeout(1500);
    await shoot('0-sign');
    const cell = cells.find((c) => c.acts.length && c.benches.length && c.bins.length && c.routes.length > 2);
    const at = (s, d) => [s.x + Math.sin(s.yaw) * d, s.y, s.z + Math.cos(s.yaw) * d, s.x, s.z];
    await put(...at(cell.urns[0], 1.4));
    await loaded(cell.id);
    await page.waitForTimeout(1500);

    // the pack on the urn
    let was = await stats();
    if (!/swipe/i.test(await prompt())) bad(`no prompt at the pack: "${await prompt()}"`);
    await shoot('1-pack');
    await page.keyboard.press('KeyQ');
    if (!(await soon((n) => window.__game.state().stats.steals > n, was.steals))) bad('Q did not swipe the pack');

    // the people of the sidewalk, then the ones with a phone out until somebody has taken his picture
    let walkers = 0;
    let photos = 0;
    for (let i = 0; i < 80 && (walkers < 4 || photos < 1); i++) {
      const w = await page.evaluate((cameras) => {
        const { life, catHolder } = window.__game;
        const id = life.nearest(catHolder.position.x, catHolder.position.z, 4);
        return id >= 0 && !life.cooling(id) && (!cameras || life.hasCamera(id));
      }, walkers >= 4);
      if (w) {
        was = await stats();
        await page.keyboard.press('KeyB');
        await page.waitForTimeout(600);
        const now = await stats();
        if (now.begs > was.begs) walkers++;
        photos = now.photoOps;
        if (walkers === 1) await shoot('2-beg');
      }
      const r = cell.routes[i % cell.routes.length];
      const [x, z] = r.pts[(i >> 2) % r.pts.length];
      await put(x, r.y, z, x, z - 5);
      await page.waitForTimeout(700);
    }
    const st = await stats();
    if (walkers < 1) bad('no walker of the crowd let him beg');
    if (st.tipsEarned <= 0) bad(`nobody tipped him in ${st.begs} tries`);
    console.log(`  begged ${st.begs} times: $${st.tipsEarned} in tips, ${st.photoOps} photos`);

    // a tourist's cig
    const smoker = await page.evaluate(() => {
      const { crowd, catHolder } = window.__game;
      const t = crowd.tourists.find((q) => q.hasCig && !q.cigStolen && q.mesh.position.distanceTo(catHolder.position) < 150);
      return t ? t.mesh.position.toArray() : null;
    });
    if (!smoker) bad('no smoker in the stretch');
    else {
      await put(smoker[0] + 1.2, smoker[1], smoker[2], smoker[0], smoker[2]);
      await page.waitForTimeout(400);
      was = await stats();
      await page.keyboard.press('KeyQ');
      if (!(await soon((n) => window.__game.state().stats.steals > n, was.steals))) bad("Q did not take the tourist's cig");
      await shoot('3-smoker');
    }

    await put(...at(cell.acts[0], 2.2));
    await page.waitForTimeout(700);
    await shoot('4-act');
    if (!(await page.evaluate(() => !!window.__game.crowd.nearestPerformer(window.__game.catHolder.position, 6)))) bad('the street act is not there');

    await put(...at(cell.benches[0], 1));
    await page.waitForTimeout(500);
    await page.keyboard.press('KeyG');
    if (!(await soon((n) => window.__game.state().stats.seatsVisited.length > n, 0))) bad('the bench did not take him');
    await page.waitForTimeout(700);
    await shoot('5-bench');
    await page.keyboard.press('KeyG');
    await page.waitForTimeout(700);

    // a bin, at a run along the walk
    const bin = cell.bins[0];
    const standing = () =>
      page.evaluate(([x, z]) => window.__game.world.props.filter((p) => p.kind === 'trash' && Math.hypot(p.obj.position.x - x, p.obj.position.z - z) < 0.05).length, [bin.x, bin.z]);
    if ((await standing()) !== 1) bad('the bin is not where it should be');
    await put(bin.x - Math.cos(bin.yaw) * 6, bin.y, bin.z + Math.sin(bin.yaw) * 6, bin.x, bin.z);
    await page.waitForTimeout(300);
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1800);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    if ((await standing()) !== 0) bad('the bin still stands after he ran into it');
    await shoot('6-bin');
  }

  if (!process.argv.includes('--no-sweep') && !process.argv.includes('--blocked')) {
    for (const c of cells) {
      const [x, z] = c.routes[0]?.pts[0] ?? [c.urns[0].x, c.urns[0].z];
      await put(x, 0.1, z, x, z - 5);
      await loaded(c.id);
      const hits = await page.evaluate((cell) => {
        const spots = [
          ...['urns', 'bins', 'racks', 'benches', 'acts'].flatMap((k) => cell[k].map((s) => ({ what: k, r: 0.3, ...s }))),
          ...cell.routes.flatMap((r) => r.pts.map(([px, pz]) => ({ what: 'route', x: px, z: pz, y: r.y, r: 0.25 }))),
        ];
        return spots.flatMap((s) => {
          const b = window.__game.world.colliders.find((k) => k.minX < s.x + s.r && k.maxX > s.x - s.r && k.minZ < s.z + s.r && k.maxZ > s.z - s.r && k.topY > s.y + 0.35 && k.minY < s.y + 1.6);
          return b ? [`${s.what} at (${s.x}, ${s.z}) in a solid ${(b.maxX - b.minX).toFixed(1)} x ${(b.maxZ - b.minZ).toFixed(1)} m, ${b.minY.toFixed(1)} to ${b.topY.toFixed(1)} m high`] : [];
        });
      }, c);
      for (const h of hits) bad(`${c.id}: ${h}`);
    }
    console.log(`  looked at ${cells.length} stretches`);
  }
} finally {
  await browser.close();
  server.close();
}
console.log(problems.length ? `${problems.length} problems` : 'the street works');
process.exitCode = problems.length ? 1 : 0;
