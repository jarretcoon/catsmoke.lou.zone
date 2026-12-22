// The check that the start area stays warmed (part of scripts/check.mjs; the real-size map, a desktop). A shader program built inside a draw call
// holds the picture still while it links (0.2 to 2 s each on Windows), so after "Ready" there should be next to none: the title compiles everything
// built so far (src/loading.ts warmWorld) and the loader compiles a district before it shows it (src/streaming/districtHost.ts).

/** Runs in the page before the game: from then on `__drawBuilds` names every program linked and first asked about within one task (see the test). */
export function countDrawBuilds() {
  const built = (globalThis.__drawBuilds = []);
  const P = globalThis.WebGL2RenderingContext.prototype;
  const parts = new WeakMap();
  const source = new WeakMap();
  const justLinked = new WeakSet();
  const wrap = (name, make) => {
    P[name] = make(P[name]);
  };
  wrap('shaderSource', (f) => function (shader, text) {
    source.set(shader, text);
    return f.call(this, shader, text);
  });
  wrap('attachShader', (f) => function (program, shader) {
    if (!parts.has(program)) parts.set(program, []);
    parts.get(program).push(shader);
    return f.call(this, program, shader);
  });
  wrap('linkProgram', (f) => function (program) {
    justLinked.add(program);
    setTimeout(() => justLinked.delete(program), 0);
    return f.call(this, program);
  });
  wrap('getProgramInfoLog', (f) => function (program) {
    if (justLinked.delete(program)) {
      const text = (parts.get(program) ?? []).map((s) => source.get(s) ?? '').join('\n');
      const kind = /#define SHADER_TYPE (\S+)/.exec(text)?.[1] ?? 'unknown';
      // the shadow pass's own programs: compile() does not build those ahead, and each is a small one
      if (kind !== 'MeshDepthMaterial' && kind !== 'MeshDistanceMaterial') built.push(kind);
    }
    return f.call(this, program);
  });
}

/** Where the start is tried, and how many programs may still be built inside a draw in the first seconds there. */
export const START_SPOTS = ['sign', 'bellagio', 'linq'];
export const SECONDS_WATCHED = 25;
// Measured after "Ready" at sign, bellagio, linq. CI's software graphics: with the warm-up 1, 1, 0 (a sprite made in play); without it 10, 11, 23.
// A desktop GPU: with it 0, 0, 0; without it 3, 3, 5.
export const START_PROGRAM_LIMIT = 2;

/** Starts a new game at each spot of the real-size map in a page of its own; failures and notes go into the given lists. */
export async function startProgramsStep(browser, url, { limit, loadSeconds, failures, log = console.log }) {
  for (const spot of START_SPOTS) {
    let page;
    try {
      page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      await page.addInitScript(countDrawBuilds);
      await page.goto(`${url}?map=real&at=${spot}`, { waitUntil: 'load' });
      await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: loadSeconds * 1000, polling: 500 });
      await page.evaluate(() => (globalThis.__drawBuilds.length = 0));
      await page.click('#btn-new-game');
      const until = Date.now() + SECONDS_WATCHED * 1000;
      await page.waitForTimeout(3000);
      for (let i = 0; i < 3; i++) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(800);
      }
      await page.waitForTimeout(Math.max(0, until - Date.now()));
      const built = await page.evaluate(() => globalThis.__drawBuilds);
      log(`start programs at ${spot}: ${built.length} built inside a draw after Ready (${limit} allowed)`);
      if (built.length > limit) {
        failures.push(`Start of the real-size map at ${spot}: ${built.length} shader programs were built inside draws after Ready (${limit} allowed): ${built.join(', ')}. Each holds the picture still; the title's warm-up (src/loading.ts warmWorld) or the loader's (src/streaming/districtHost.ts) has to take them.`);
      }
    } catch (e) {
      failures.push(`the start programs check at ${spot} crashed: ${e.message.split('\n')[0]}`);
    } finally {
      await page?.close().catch(() => {});
    }
  }
}
