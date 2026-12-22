// Every mission of the real-size map (src/realMap/missions.ts), played from its marker to the reward with real key presses. Only the long ways between the
// places are skipped (he is put there), and he is given money where a mission needs some.
//
//   bun run build:check && node scripts/walk-missions.mjs [mission id ...] [--shots=folder]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLACES, REAL_MISSIONS } from '../src/realMap/missions.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'dist-check');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' };
const shots = process.argv.find((a) => a.startsWith('--shots='))?.slice(8);
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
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
    await page.screenshot({ path: path.join(shots, `mission-${name}.png`) });
  };
  const soon = (fn, of, ms = 8000) => page.waitForFunction(fn, of, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const now = () => page.evaluate(() => window.__game.missions.snapshot());
  const step = (n, ms) => soon((v) => (window.__game.missions.snapshot()?.step ?? 99) >= v, n, ms);
  const loaded = (id) => page.waitForFunction((i) => window.__game.world.streaming.loader.state(i) === 'loaded', id, { timeout: 120000, polling: 200 });
  const money = (n) => page.evaluate((v) => (window.__game.state().cash = v), n);
  const put = async (x, z, y = 0.3) => {
    await page.evaluate(([a, h, b]) => {
      window.__game.catHolder.position.set(a, h, b);
      window.__game.cam(0.5, 0.2, 6);
    }, [x, y, z]);
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => window.__game.world.streaming.loader.buildingId() === null, null, { timeout: 90000, polling: 200 }).catch(() => {});
    await page.waitForTimeout(400);
  };
  /** The nearest thing of a list of the world. */
  const spotOf = (list, test) =>
    page.evaluate(([l, t]) => {
      const g = window.__game;
      const c = g.catHolder.position;
      const is = new Function('s', `return ${t}`);
      const at = g.world[l].filter(is).map(({ position: p }) => [p.x, p.z, p.y]);
      return at.sort((a, b) => Math.hypot(a[0] - c.x, a[1] - c.z) - Math.hypot(b[0] - c.x, b[1] - c.z))[0] ?? null;
    }, [list, test]);
  const close = async () => {
    if (await page.evaluate(() => !!document.querySelector('dialog[open]'))) await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  };

  const shopFor = async (item) => {
    await put(17, 633); // in front of the door: before the shop is there, the building is solid and would push him out
    await loaded('inside-abc-miracle-mile');
    await put(31, 640);
    await page.waitForTimeout(500);
    await page.keyboard.press('KeyF');
    if (item === 'mod') await page.locator('#abc-dialog [data-tab="Vape"]').click({ timeout: 20000 }).catch(() => {});
    await page.locator(`#abc-dialog [data-item="${item}"]`).click({ timeout: 20000 }).catch(() => bad(`the ABC did not sell him the ${item}`));
    await close();
  };
  const lunch = async (what) => {
    await put(244.2, -274.2);
    await loaded('inside-innout-linq');
    await page.waitForTimeout(600);
    await page.keyboard.press('KeyF');
    await page.locator('.food-dialog [data-food]', { hasText: what }).first().click({ timeout: 20000 }).catch(() => bad(`no ${what} at the counter`));
    if (what !== 'water') {
      await soon(() => window.__game.restaurants.cat.state === 'ready', null, 90000);
      await put(248.1, -274.2);
      await page.keyboard.press('KeyF');
    }
    if (!(await soon(() => window.__game.restaurants.cat.state === 'carrying'))) return bad(`he does not carry the ${what}`);
    await seat();
    if (await page.evaluate(() => window.__game.restaurants.cat.state === 'carrying')) bad(`no seat for the ${what}`);
  };
  /** To the first free seat, and again when somebody else is faster. */
  const seat = async () => {
    for (let i = 0; i < 90 && (await page.evaluate(() => window.__game.restaurants.cat.state === 'carrying')); i++) {
      const t = await page.evaluate(() => {
        const free = window.__game.restaurants.places.find((p) => p.open)?.def.tables.find((q) => !q.taken);
        return free ? [free.pos.x, free.pos.z] : null;
      });
      if (t) {
        await page.evaluate(([x, z]) => window.__game.catHolder.position.set(x, 0.2, z), t);
        await page.waitForTimeout(150);
        await page.keyboard.press('KeyF');
      }
      await page.waitForTimeout(400);
    }
  };

  /** What he does once the mission runs. */
  const PLAY = {
    welcome: async () => {
      await page.keyboard.press('KeyB');
      if (!(await step(1))) bad('welcome: the photo at the sign does not count');
      await put(...PLACES.fountains);
      await shoot('welcome-there');
    },
    'first-hustle': async () => {
      for (let i = 0; i < 90 && (await now())?.step === 0; i++) {
        await page.keyboard.press('KeyB');
        await page.waitForTimeout(700);
        const next = await page.evaluate(() => {
          const { crowd, catHolder } = window.__game;
          const c = catHolder.position;
          const t = crowd.tourists.filter((q) => q.mesh.position.distanceTo(c) < 90).sort(() => Math.random() - 0.5)[0];
          return t ? t.mesh.position.toArray() : null;
        });
        if (next) await page.evaluate(([x, y, z]) => window.__game.catHolder.position.set(x + 0.9, y + 0.1, z), next);
        await page.waitForTimeout(500);
      }
      if ((await now())?.step !== 1) return bad(`first-hustle: no $30 in tips (${JSON.stringify(await now())})`);
      await money(60);
      await shopFor('pack');
      if (!(await step(2))) return bad('first-hustle: the smokes from the ABC do not count');
      await put(...PLACES.eiffel);
      await shoot('eiffel');
      await page.keyboard.press('KeyE');
    },
    'double-double': async () => {
      await money(200);
      await put(...PLACES.innOutLinq);
      if (!(await step(1))) return bad('double-double: the In-N-Out is not where it says');
      for (let i = 0; i < 4 && (await now()); i++) {
        if (await page.evaluate(() => window.__game.restaurants.cat.state === 'carrying')) await seat(); // (thrown off his seat, the tray still in his mouth)
        else await lunch('#1');
        await soon(() => !window.__game.missions.snapshot() || window.__game.restaurants.cat.state !== 'eating', null, 60000);
      }
    },
    'table-wars': async () => {
      for (let i = 0; i < 4 && (await now()); i++) {
        if (await page.evaluate(() => window.__game.restaurants.cat.state === 'carrying')) await seat();
        else await lunch('water');
        await page.waitForTimeout(500);
        await soon(() => window.__game.restaurants.cat.state !== 'eating', null, 60000);
      }
    },
    'card-sharp': async () => {
      await money(3000);
      await put(-300, 320);
      await loaded('inside-bellagio');
      const table = await spotOf('gamblingSpots', "s.gameType === 'blackjack' && !s.vipOnly");
      if (!table) return bad('card-sharp: no blackjack at the Bellagio');
      await put(table[0], table[1], table[2] + 0.2);
      await page.keyboard.press('KeyF');
      await soon(() => document.querySelector('#casino-dialog').open);
      await shoot('card-sharp-table');
      for (let i = 0; i < 40 && (await now()); i++) {
        const before = (await page.locator('#casino-result').textContent()).trim();
        await page.locator('[data-bj-bet="10"]').click({ timeout: 15000 }).catch(() => {});
        await page.locator('#bj-stand').click({ timeout: 2000 }).catch(() => {});
        await soon((was) => ((t) => t && t !== was && !t.endsWith('...'))(document.querySelector('#casino-result').textContent.trim()), before, 6000);
      }
      await close();
    },
    'slots-a-fun': async () => {
      await money(300);
      await put(PLACES.slotsAFun[0] + 9, PLACES.slotsAFun[1]);
      await loaded('inside-slots');
      const machine = await spotOf('gamblingSpots', "s.gameType === 'slots' && String(s.casinoName).includes('Slots')");
      if (!machine) return bad('slots-a-fun: no slots there');
      await put(machine[0], machine[1], machine[2] + 0.2);
      await page.keyboard.press('KeyF');
      await soon(() => document.querySelector('#casino-dialog').open);
      for (let i = 0; i < 12 && (await now()); i++) {
        const before = (await page.locator('#casino-result').textContent()).trim();
        await page.locator('[data-slot-bet="5"]').click({ timeout: 15000 }).catch(() => {});
        await soon((was) => ((t) => t && t !== was && !t.endsWith('...'))(document.querySelector('#casino-result').textContent.trim()), before, 6000);
      }
      await shoot('slots-a-fun-spins');
      await close();
    },
    'high-roller-smoke': async () => {
      await put(...PLACES.wheelHall);
      await page.waitForFunction(() => window.__game.world.rideables.some((r) => r.id === 'high-roller-real'), null, { timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(1500);
      await page.keyboard.press('KeyG');
      await page.waitForTimeout(6000);
      if (!(await page.evaluate(() => window.__game.catHolder.position.y > 1))) bad('high-roller-smoke: G does not take him up');
      await page.evaluate(() => (window.__game.state().cigStash = 6)); // (he lights the next one by himself)
      const t0 = Date.now();
      for (let i = 0; Date.now() - t0 < 600000 && (await now()); i++) {
        if (!(await page.evaluate(() => window.__game.state().isLit))) await page.keyboard.press('KeyE');
        if (i === 40) await shoot('high-roller-smoke-top');
        await page.waitForTimeout(1500);
      }
    },
    'the-whale': async () => {
      await money(5000);
      const host = await spotOf('shopSpots', "s.kind === 'vip-host'");
      if (!host) return bad('the-whale: no VIP host in the Cosmopolitan');
      const inLounge = () => page.evaluate((x) => window.__game.catHolder.position.x < x - 3, host[0]);
      const west = async (ms) => {
        await page.evaluate(() => window.__game.cam(Math.PI / 2, 0.2, 5));
        await page.keyboard.down('KeyW');
        await page.waitForTimeout(ms);
        await page.keyboard.up('KeyW');
      };
      await put(host[0], host[1], host[2] + 0.2);
      await west(1500);
      if (await inLounge()) bad('the-whale: he walks through the rope before he is on the list');
      await page.evaluate(([x, y, z]) => window.__game.catHolder.position.set(x - 5, y + 0.2, z), [host[0], host[2], host[1]]);
      await page.waitForTimeout(1200);
      if (await inLounge()) bad('the-whale: nobody walks him out of the lounge');
      else if (await page.evaluate(([x, z]) => Math.hypot(window.__game.catHolder.position.x - x, window.__game.catHolder.position.z - z) > 4, host)) bad('the-whale: he is walked out to somewhere else');
      await page.evaluate(() => (window.__game.state().stats.casinoWon = 500)); // (what the host asks for)
      await put(host[0], host[1], host[2] + 0.2);
      await page.keyboard.press('KeyF');
      if (!(await step(1))) return bad('the-whale: the host does not put him on the list');
      await west(2500);
      if (!(await inLounge())) bad('the-whale: the rope is still shut');
      await shoot('the-whale-lounge');
      const table = await spotOf('gamblingSpots', "s.gameType === 'blackjack' && s.vipOnly");
      if (!table) return bad('the-whale: no high-limit table');
      await put(table[0], table[1], table[2] + 0.2);
      await page.keyboard.press('KeyF');
      await soon(() => document.querySelector('#casino-dialog').open);
      for (let i = 0; i < 80 && (await now()); i++) {
        await money(5000);
        const before = (await page.locator('#casino-result').textContent()).trim();
        await page.locator('[data-bj-bet="500"]').click({ timeout: 15000 }).catch(() => {});
        await page.locator('#bj-stand').click({ timeout: 2000 }).catch(() => {});
        await soon((was) => ((t) => t && t !== was && !t.endsWith('...'))(document.querySelector('#casino-result').textContent.trim()), before, 6000);
      }
      await close();
    },
    'smoke-screen': async () => {
      await page.evaluate(() => {
        const g = window.__game;
        g.wanted.crime(2.4);
        Object.assign(g.state(), { hasVapeMod: true, vapeJuice: 100 });
      });
      if (!(await step(1))) return bad('smoke-screen: two stars do not count');
      // the van comes along the kerb lane, and it is on the road wherever it is
      let van = null;
      for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(500);
        van = await page.evaluate(() => {
          const c = window.__game.world.trafficVehicles.find((v) => v.label === 'Animal Control truck');
          return c ? [...c.mesh.position.toArray(), c.mesh.rotation.y, c.parked ? 1 : 0].map((v) => Math.round(v * 100) / 100) : null;
        });
        if (van?.[4]) break;
      }
      console.log(`  the van: ${JSON.stringify(van)}`);
      if (!van) bad('smoke-screen: no van came');
      await shoot('smoke-screen-van');
      if ((await page.evaluate(() => window.__game.state().deviceMode)) !== 'vape') await page.keyboard.press('KeyV');
      // a cloud, a few steps inside it away from whoever is nearest, the next cloud: they walk to where they saw him last. Caught, he starts over
      const t0 = Date.now();
      while ((await now()) && Date.now() - t0 < 240000) {
        await page.evaluate(() => {
          const g = window.__game;
          g.state().vapeJuice = 100;
          if (g.wanted.stars === 0) g.wanted.crime(2.4);
        });
        await page.keyboard.down('KeyE');
        await page.waitForTimeout(1800);
        await page.keyboard.up('KeyE');
        await page.evaluate(() => {
          const g = window.__game;
          const p = g.catHolder.position;
          const near = g.crowd.pursuers.map((q) => q.mesh.position).sort((a, b) => a.distanceTo(p) - b.distanceTo(p))[0];
          if (near) g.cam(Math.atan2(near.x - p.x, near.z - p.z), 0.2, 5); // (he walks away from the camera)
        });
        await page.keyboard.down('KeyW');
        await page.waitForTimeout(500);
        await page.keyboard.up('KeyW');
      }
      await shoot('smoke-screen-cloud');
    },
    'grand-theft-uber': async () => {
      for (let i = 0; i < 25 && (await now())?.step === 0; i++) {
        const car = await page.evaluate(() => {
          const g = window.__game;
          const c = g.catHolder.position;
          const near = g.farCars.filter((f) => !f.hidden && !f.taken && Math.hypot(f.x - c.x, f.z - c.z) < 90).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
          if (near) c.set(near.x + Math.cos(near.yaw) * 1.8, 0.2, near.z - Math.sin(near.yaw) * 1.8);
          return !!near;
        });
        if (car) await page.keyboard.press('KeyG');
        await page.waitForTimeout(500);
      }
      if ((await now())?.step !== 1) return bad('grand-theft-uber: no car to take');
      await shoot('uber-car');
      await page.evaluate(() => {
        const g = window.__game;
        g.driving.car.mesh.position.set(427.4, 0.05, -222);
        g.driving.heading = Math.PI;
        g.driving.speed = 0;
        g.catHolder.position.set(427.4, 0.3, -222);
      });
      await page.waitForTimeout(6000);
      await page.keyboard.down('KeyW');
      await soon(() => !window.__game.missions.snapshot(), null, 25000);
      await page.keyboard.up('KeyW');
      await page.keyboard.press('Space');
      await shoot('uber-there');
      await page.keyboard.press('KeyG');
      await page.waitForTimeout(800);
    },
    'vape-god': async () => {
      await money(200);
      await shopFor('mod');
      if (!(await step(1))) return bad('vape-god: the mod does not count');
      for (const k of ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit1', 'Digit2']) {
        if (!(await now())) break;
        await page.keyboard.press(k);
        await page.waitForTimeout(1900);
      }
      await shoot('vape-god');
    },
  };

  await page.goto(`http://127.0.0.1:${server.address().port}/?map=real&stats=0`);
  await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 250 });
  await page.click('#btn-new-game');
  await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 60000 });
  for (let i = 0; i < 40 && !(await page.evaluate(() => !document.querySelector('.intro') || document.querySelector('.intro').hidden === true)); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  for (const m of REAL_MISSIONS) {
    if (wanted.length && !wanted.includes(m.id)) {
      await page.evaluate((id) => window.__game.state().stats.missionsDone.push(id), m.id);
      continue;
    }
    await page.evaluate(() => {
      Object.assign(window.__game.state(), { hasVapeMod: false, deviceMode: 'cig' }); // (Smoke Screen gives him one)
      window.__game.wanted.clearAll();
      window.__game.missions.refreshMarkers();
    });
    if (m.id === 'the-whale') {
      await put(-56, 572); // (his giver stands in a building, solid until its inside is loaded)
      await loaded('inside-cosmo');
    }
    await put(m.at[0], m.at[1]);
    const says = await page.evaluate(() => window.__game.prompt());
    if (!says.includes(m.title)) bad(`${m.id}: no offer at the marker, he reads "${says}"`);
    const solid = await page.evaluate(([x, z]) => window.__game.world.colliders.some((c) => c.minX < x && c.maxX > x && c.minZ < z && c.maxZ > z && c.topY > 0.6 && c.minY < 1), m.at);
    if (solid) bad(`${m.id}: the marker stands in something solid`);
    await shoot(`${m.id}-offer`);
    await page.keyboard.press('KeyF');
    if (!(await soon((id) => window.__game.missions.snapshot()?.id === id, m.id))) {
      bad(`${m.id}: F does not start it`);
      continue;
    }
    await PLAY[m.id]();
    const passed = await soon((id) => window.__game.state().stats.missionsDone.includes(id), m.id, 5000);
    if (passed) console.log(`  ${m.id}: passed`);
    else {
      bad(`${m.id}: not passed, he is at step ${JSON.stringify(await now())}`);
      await page.evaluate((id) => {
        window.__game.missions.abandon();
        window.__game.state().stats.missionsDone.push(id);
      }, m.id);
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(problems.length ? `${problems.length} problem(s)` : 'every mission can be played');
process.exitCode = problems.length ? 1 : 0;
