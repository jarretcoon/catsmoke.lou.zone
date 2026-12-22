// Walks Lou into every inside of the real-size map (?map=real), as a player would: from the street through the door with real key presses, one thing used
// there (a game played, something bought, a seat taken), and out again. Then he goes far away and comes back, and the place must be gone and then the same.
// One line of data per place: checks/walk-insides.json.
//
//   bun run build:check && node scripts/walk-insides.mjs [inside-bellagio ...] [--shots=folder] [--part=1/2]
//
// Fails on: a door he cannot get through, a jump (more than he can run in the time) or a step of more than 0.6 m, a game or shop that does not open or does
// not take the click, a seat that does not take him, anything left behind when he is gone, and a different count when he comes back.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INSIDES } from '../src/gameplay/insides.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'dist-check');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' };
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const shots = arg('shots');
const [part, parts] = (arg('part') ?? '1/1').split('/').map(Number);
const { walks } = JSON.parse(fs.readFileSync(path.join(ROOT, 'checks', 'walk-insides.json'), 'utf8'));
const mine = walks.filter((w) => !wanted.length || wanted.includes(w.id)).filter((_, i) => i % parts === part - 1);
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

/** One place, in a page of its own. */
async function walk(w) {
  const bad = (m) => {
    problems.push(`${w.id}: ${m}`);
    console.error(`  ${w.id}: ${m}`);
  };
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => bad(`page error: ${e.message.slice(0, 200)}`));
  page.on('console', (m) => m.type() === 'error' && !/audio device/.test(m.text()) && bad(`console error: ${m.text().slice(0, 200)}`));
  const shoot = async (name) => {
    if (!shots) return;
    fs.mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: path.join(shots, `${w.id}-${name}.png`) });
  };
  const cat = () => page.evaluate(() => window.__game.catHolder.position.toArray());
  const cash = () => page.evaluate(() => window.__game.state().cash);
  const state = () => page.evaluate((id) => window.__game.world.streaming.loader.state(id), w.id);
  const until = (id, s) => page.waitForFunction(([i, v]) => window.__game.world.streaming.loader.state(i) === v, [id, s], { timeout: 90000, polling: 200 });
  /** Whether it comes true within a few seconds (a busy machine draws few frames). */
  const soon = (fn, of) => page.waitForFunction(fn, of, { timeout: 8000, polling: 100 }).then(() => true, () => false);
  const put = (x, z) => page.evaluate(([a, b]) => window.__game.catHolder.position.set(a, 0.1, b), [x, z]);
  /** What is in its rooms (a neighbour that loads or unloads meanwhile does not count). */
  const count = () =>
    page.evaluate((r) => {
      const { world: g, crowd, stools } = window.__game;
      const here = (x, z) => x > r.minX - 1 && x < r.maxX + 1 && z > r.minZ - 1 && z < r.maxZ + 1;
      const n = (list, at) => list.filter((q) => here(at(q).x, at(q).z)).length;
      const pos = (q) => q.position;
      const self = (q) => q;
      const point = window.__game.catHolder.position.clone();
      const mesh = (q) => q.mesh.position;
      return { shops: n(g.shopSpots, pos), games: n(g.gamblingSpots, pos), seats: n(g.seats, self), rides: n(g.rideables, (q) => q.boardPoint(point)), packs: n(g.cigPickups, pos), people: n(crowd.tourists, mesh), guards: n(crowd.guards, mesh), stools: n(stools(), self) };
    }, INSIDES.find((i) => i.id === w.id).bounds);
  /** Until nothing has loaded or unloaded for a second and a half. */
  const settle = async () => {
    let last = '';
    for (let same = 0; same < 6; ) {
      const now = await page.evaluate(() => { const s = window.__game.world.streaming.stats().loader; return `${s.steps}/${s.loads}/${s.unloads}`; });
      same = now === last ? same + 1 : 0;
      last = now;
      await page.waitForTimeout(250);
    }
  };
  /** Holds W and steers with the camera, like a player. False when he does not get there. */
  const go = async (x, z, reach = 0.7) => {
    let last = null;
    let still = 0;
    await page.keyboard.down('KeyW');
    try {
      for (;;) {
        const at = await page.evaluate(
          ([tx, tz]) => {
            const g = window.__game;
            const p = g.catHolder.position;
            g.cam(Math.atan2(p.x - tx, p.z - tz), 0.2, 5);
            return { x: p.x, y: p.y, z: p.z, t: performance.now() };
          },
          [x, z]
        );
        if (Math.hypot(at.x - x, at.z - z) < reach) return true;
        if (last) {
          const moved = Math.hypot(at.x - last.x, at.z - last.z);
          if (moved > 1 + (13 * (at.t - last.t)) / 1000) bad(`he jumped ${moved.toFixed(1)} m at (${at.x.toFixed(1)}, ${at.z.toFixed(1)})`);
          if (Math.abs(at.y - last.y) > 0.6) bad(`a step of ${(at.y - last.y).toFixed(2)} m at (${at.x.toFixed(1)}, ${at.z.toFixed(1)})`);
          still = moved < 0.02 ? still + at.t - last.t : 0;
          if (still > 4000) {
            bad(`stuck at (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) on the way to (${x}, ${z})`);
            return false;
          }
        }
        last = at;
        await page.waitForTimeout(60);
      }
    } finally {
      await page.keyboard.up('KeyW');
    }
  };

  await page.goto(`http://127.0.0.1:${server.address().port}/?map=real&stats=0`);
  await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 250 });
  await page.click('#btn-new-game');
  await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 60000 });
  for (let i = 0; i < 40 && !(await page.evaluate(() => !document.querySelector('.intro') || document.querySelector('.intro').hidden === true)); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  const far = [w.from[0], w.from[1] + (w.far ?? 260)];
  const near = async () => {
    await put(...w.from);
    await until(w.id, 'loaded');
    // its neighbours too (a big hero may take longer than the room itself): the counts below are of the whole page
    await page.evaluate(() => (window.__settled = 0));
    await page
      .waitForFunction(
        () => {
          const l = window.__game.world.streaming.loader;
          const all = l.buildingId() === null && l.wantedIds().every((i) => l.state(i) === 'loaded');
          if (!all) window.__settled = 0;
          else window.__settled ||= performance.now();
          return window.__settled > 0 && performance.now() - window.__settled > 2500;
        },
        null,
        { timeout: 90000, polling: 200 }
      )
      .catch(() => {});
    await page.waitForTimeout(500);
    await settle();
  };
  await near();
  const first = await count();
  await page.evaluate(() => (window.__game.state().cash = 500));
  await page.evaluate(([x, z, tx, tz]) => window.__game.cam(Math.atan2(x - tx, z - tz), 0.15, 7), [...w.from, ...w.path[0]]);
  await page.waitForTimeout(800);
  await shoot('1-outside');
  let inside = true;
  for (const [x, z] of w.path) if (inside) inside = await go(x, z);
  await page.waitForTimeout(600);
  await shoot('2-inside');
  if (inside) {
    if (w.sit) {
      const y0 = (await cat())[1];
      await page.keyboard.press('KeyG');
      const sat = await soon(() => /Sitting|Get up|get down/i.test(document.body.innerText));
      if (!sat) bad(`the seat at (${w.sit.join(', ')}) did not take him (height ${y0.toFixed(2)} to ${(await cat())[1].toFixed(2)})`);
      await shoot('3-sitting');
    }
    await page.keyboard.press('KeyF');
    await soon((id) => document.querySelector(id).open, w.opens ? w.opens : w.buy ? '#abc-dialog' : w.eat ? '.food-dialog' : '#casino-dialog');
    const had = await cash();
    if (w.play) {
      if (!(await page.evaluate(() => document.querySelector('#casino-dialog').open))) bad('F did not open a game');
      else {
        const bet = { slots: '[data-slot-bet="5"]', roulette: '[data-roulette-pick="red"]', blackjack: '[data-bj-bet="10"]', craps: '[data-craps="field"]' }[w.play];
        const before = (await page.locator('#casino-result').textContent()).trim();
        await page.locator(bet).click({ timeout: 30000 }).catch(() => bad(`the ${w.play} game does not take a bet`));
        if (w.play === 'craps') await page.locator('#craps-roll').click({ timeout: 30000 }).catch(() => {});
        if (w.play === 'blackjack') await page.locator('#bj-stand').click({ timeout: 5000 }).catch(() => {}); // (a dealt blackjack is over at once)
        await page.waitForFunction((was) => ((t) => t && t !== was && !t.endsWith('...'))(document.querySelector('#casino-result').textContent.trim()), before, { timeout: 30000 }).catch(() => bad(`the ${w.play} game never ended`));
        const said = await page.locator('#casino-result').innerText();
        if (!said.trim()) bad(`the ${w.play} game said nothing`);
        console.log(`  ${w.id}: played ${w.play}: "${said.trim()}", $${had} to $${await cash()}`);
      }
    }
    if (w.eat) {
      // the whole visit: order, go away while it cooks (the place unloads), come back, take it, find a table, eat
      const food = () => page.evaluate(() => window.__game.restaurants.cat.state);
      const is = (s, ms = 60000) => page.waitForFunction((v) => window.__game.restaurants.cat.state === v, s, { timeout: ms, polling: 100 }).then(() => true, () => false);
      // without money he is told where to get some, and the menu stays
      await page.evaluate(() => (window.__game.state().cash = 0));
      await page.locator('.food-dialog [data-food]').first().click({ timeout: 30000 }).catch(() => bad('no menu at the counter'));
      const told = await page.locator('.food-dialog .casino-result').innerText();
      if (!/tourist/i.test(told) || (await food()) !== 'idle') bad(`with $0: "${told}" (${await food()})`);
      await page.evaluate((c) => (window.__game.state().cash = c), had);
      await page.locator('.food-dialog [data-food]').first().click({ timeout: 30000 }).catch(() => bad('no menu at the counter'));
      const paid = await cash();
      if (!((await food()) === 'ordered' && paid < had)) bad(`he could not order (${await food()}, $${had} to $${paid})`);
      await put(...far);
      await until(w.id, 'unloaded');
      if (!(await is('ready'))) bad('his number never came while he was away');
      await near();
      if ((await food()) !== 'ready') bad(`his order was lost when the place unloaded (${await food()})`);
      for (const [x, z] of w.path) await go(x, z);
      for (const [x, z] of w.eat.pickup) await go(x, z, 0.4);
      await page.keyboard.press('KeyF');
      if (!(await is('carrying', 8000))) bad('he could not take his order');
      await shoot('4a-carrying');
      // between the tables: with nothing free there he stands and stares until somebody gets up
      for (const [x, z] of w.eat.table) await go(x, z, 0.4);
      for (let tries = 0; tries < 120 && (await food()) === 'carrying'; tries++) {
        await page.keyboard.press('KeyF');
        await page.waitForTimeout(500);
      }
      if ((await food()) !== 'eating') bad(`no table for him (${await food()})`);
      else {
        await shoot('4b-eating');
        const eaten = await page.evaluate(() => window.__game.state().stats.burgersEaten);
        await page.waitForFunction(() => window.__game.restaurants.cat.state !== 'eating', null, { timeout: 60000, polling: 100 });
        const now = await page.evaluate(() => window.__game.state().stats.burgersEaten);
        console.log(`  ${w.id}: ordered for $${had - paid}, his number came while he was away, ${now > eaten ? 'ate at a table' : 'was thrown off his table (it happens there)'}`);
      }
      await page.waitForTimeout(1500);
    }
    if (w.buy) {
      if (!(await page.evaluate(() => document.querySelector('#abc-dialog').open))) bad('F did not open the shop');
      else {
        await page.locator('#abc-dialog [data-item]').first().click({ timeout: 30000 });
        await page.waitForTimeout(500);
        const now = await cash();
        if (!(now < had)) bad(`nothing was bought ($${had} to $${now})`);
        console.log(`  ${w.id}: bought for $${had - now}: "${(await page.locator('#abc-dialog .casino-result').innerText()).trim()}"`);
      }
    }
    if (w.opens && !(await page.evaluate((id) => document.querySelector(id).open, w.opens))) bad(`F did not open ${w.opens}`);
    await shoot('4-using');
    if (await page.evaluate(() => !!document.querySelector('dialog[open]'))) await page.keyboard.press('Escape'); // (with nothing open it is the pause menu)
    await page.waitForTimeout(500);
    if (w.sit) {
      await page.keyboard.press('KeyG');
      await page.waitForTimeout(1200);
    }
    let out = true;
    for (const [x, z] of [...(w.eat ? [] : w.path.slice(0, -1).reverse()), w.from]) if (out) out = await go(x, z);
    await page.waitForTimeout(500);
    await shoot('5-out-again');
  }
  await put(...far);
  await until(w.id, 'unloaded');
  await settle();
  const gone = await count();
  await near();
  const again = await count();
  // (people walk in and out of the rooms)
  for (const k of Object.keys(first)) if (k !== 'people' && again[k] !== first[k]) bad(`${k}: ${first[k]} the first time, ${again[k]} when he came back`);
  if (gone.shops + gone.games + gone.stools + gone.seats) bad(`its shops, games and seats stay when he is gone (${JSON.stringify(gone)})`);
  if ((await state()) !== 'loaded') bad('it did not load again');
  console.log(`${w.id}: here ${JSON.stringify(first)}, gone ${JSON.stringify(gone)}`);
  await page.close();
}

try {
  for (const w of mine) await walk(w).catch((e) => problems.push(`${w.id}: ${e.message.split('\n')[0]}`));
} finally {
  await browser.close();
  server.close();
}
console.log(problems.length ? `${problems.length} problem(s):\n${problems.join('\n')}` : `${mine.length} place(s) walked, no problem`);
process.exitCode = problems.length ? 1 : 0;
