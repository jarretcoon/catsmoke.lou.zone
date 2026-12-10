// The paint worker (src/paint): the painters a worker runs may touch nothing of the page, and draw the same thing every time.
// (The pixels themselves, a worker's against the page's, text and all, are compared in the browser: `__game.paintVerify` in the PR check.)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const PAINTERS = ['src/paint/types.ts', 'src/paint/rng.ts', 'src/paint/facade.ts', 'src/paint/signs.ts', 'src/paint/painters.ts'];

test('P1 a painter file reaches nothing of the page: no window, document, clock, random, network, storage', () => {
  const PAGE = /\b(window|document|navigator|location|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|requestAnimationFrame|setTimeout|setInterval|Date|performance|Math\.random|import\.meta|postMessage|self)\b/;
  for (const f of PAINTERS) {
    const src = code(f);
    const m = src.match(PAGE);
    assert.equal(m, null, `${f} mentions ${m && m[0]}: a worker has none of it, and a painter must draw the same pixels on the page and in the worker`);
  }
});

test('P2 a painter file imports only its own folder (and Color from three)', () => {
  for (const f of PAINTERS) {
    for (const m of code(f).matchAll(/^\s*(?:import|export)\b[^;]*?from\s+['"]([^'"]+)['"]/gms)) {
      const spec = m[1];
      if (spec === 'three') {
        assert.match(m[0], /import\s*\{\s*Color\s*\}\s*from/, `${f}: from three, a painter takes Color and nothing else (it is the one piece of three that is plain maths)`);
      } else {
        assert.match(spec, /^\.\/[\w-]+\.ts$/, `${f} imports ${spec}: only siblings in src/paint, with the .ts extension`);
      }
    }
  }
  // and the other way: no painter file is reached through a page-only module
  const w = code('src/paint/worker.ts');
  for (const m of w.matchAll(/from\s+['"]([^'"]+)['"]/g)) assert.equal(m[1], './painters.ts', `worker.ts imports ${m[1]}`);
});

test('P3 the fonts a painter draws with are the ones the worker and the page both have', () => {
  // system-ui and Georgia resolve on their own in a worker as on the page (a font loaded on the page, or one named after a DOM
  // font-face, would not exist there). A new family needs this list changed, on purpose.
  const OK = new Set(['system-ui', 'sans-serif', 'Georgia', 'serif']);
  const seen = new Set();
  for (const f of PAINTERS) {
    const src = code(f);
    for (const m of src.matchAll(/(?:\bfont\s*[:=]\s*|\bfam\s*=\s*|\?\?\s*)([`'"])([^`'"\n]*)\1/g)) {
      const spec = m[2].replace(/\$\{[^}]*\}/g, '').replace(/[\d.]*px\b/g, ' ').replace(/\b(bold|italic|normal)\b/g, ' ');
      for (const fam of spec.split(',').map((s) => s.replace(/\d+/g, '').trim()).filter(Boolean)) {
        seen.add(fam);
        assert.ok(OK.has(fam), `${f}: font family "${fam}" is not on the list (${[...OK].join(', ')})`);
      }
    }
  }
  assert.ok(seen.has('system-ui') && seen.has('Georgia'), `the scan found no fonts (${[...seen]}): the pattern needs a look`);
});

// ---------------------------------------------------------------- a recording context

function recorder() {
  const log = [];
  const used = new Set();
  const gradient = () => ({ addColorStop: (...a) => log.push(['stop', ...a]) });
  const ctx = new Proxy(
    {},
    {
      get(_, k) {
        if (k === 'measureText') return (t) => ({ width: String(t).length * 11.5 });
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return (...a) => (log.push([k, ...a]), gradient());
        return (...a) => {
          used.add(String(k));
          log.push([String(k), ...a]);
        };
      },
      set(_, k, v) {
        log.push(['set', String(k), String(v)]);
        return true;
      },
    },
  );
  return { ctx, log, used };
}

const FORBIDDEN = ['drawImage', 'getImageData', 'putImageData', 'createPattern', 'createImageData'];

test('P4 the same job draws the same calls twice, and uses no call that needs a page canvas', async () => {
  const { runJob, sizesOf } = await import(pathToFileURL(path.join(ROOT, 'src/paint/painters.ts')).href);
  const jobs = [
    { painter: 'signs', detail: 1 },
    { painter: 'facade', detail: 1, spec: { wall: '#c8b89a', mullion: '#e8e0d0', glass: '#3a4a5a', lit: '#ffe2a4', cols: 8, rows: 20 } },
    { painter: 'facade', detail: 2, spec: { wall: '#2c3a4a', mullion: '#88b4c4', glass: '#226b82', lit: '#ffe9b8', cols: 10, rows: 30, style: 1, seed: 11 } },
    { painter: 'facade', detail: 1, spec: { wall: '#1b744c', mullion: '#2f9a68', glass: '#0c4a2e', lit: '#f0e6a8', cols: 10, rows: 40, style: 2, seed: 3 } },
  ];
  for (const job of jobs) {
    const a = sizesOf(job).map(recorder);
    const b = sizesOf(job).map(recorder);
    runJob(job, a.map((r) => r.ctx));
    runJob(job, b.map((r) => r.ctx));
    assert.equal(JSON.stringify(a.map((r) => r.log)), JSON.stringify(b.map((r) => r.log)), `${job.painter}: two runs drew different calls (a clock, Math.random or leftover state)`);
    const n = a.reduce((s, r) => s + r.log.length, 0);
    assert.ok(n > 100, `${job.painter} drew only ${n} calls: the recorder is not seeing the painter`);
    for (const r of a) for (const k of FORBIDDEN) assert.ok(!r.used.has(k), `${job.painter} calls ${k}: that needs a page canvas, a worker has none`);
  }
});

test('P5 different specs draw different pictures (the recorder can tell)', async () => {
  const { runJob, sizesOf } = await import(pathToFileURL(path.join(ROOT, 'src/paint/painters.ts')).href);
  const draw = (spec) => {
    const rs = sizesOf({ painter: 'facade', detail: 1, spec }).map(recorder);
    runJob({ painter: 'facade', detail: 1, spec }, rs.map((r) => r.ctx));
    return JSON.stringify(rs.map((r) => r.log));
  };
  const base = { wall: '#c8b89a', mullion: '#e8e0d0', glass: '#3a4a5a', lit: '#ffe2a4', cols: 8, rows: 20 };
  assert.notEqual(draw(base), draw({ ...base, seed: 8 }));
  assert.notEqual(draw(base), draw({ ...base, wall: '#c8b89b' }));
});

test('P6 the worker is the only module that makes OffscreenCanvases, and the page keeps its own copy of every painter call', () => {
  // The textures the page draws itself (a phone, `?paint=main`, a picture read before the worker's arrives) call the same functions.
  const tex = code('src/world/textures.ts');
  assert.match(tex, /paintFacade\(spec, S, ES, ctx, ectx\)/);
  const st = code('src/world/streetTextures.ts');
  assert.match(st, /paintSigns\(ctx\)/);
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).flatMap((d) => (fs.statSync(path.join(ROOT, 'src', d)).isDirectory() ? fs.readdirSync(path.join(ROOT, 'src', d)).map((x) => `src/${d}/${x}`) : []))) {
    if (!f.endsWith('.ts') || f === 'src/paint/worker.ts') continue;
    assert.ok(!/new OffscreenCanvas\b/.test(code(f)), `${f} makes an OffscreenCanvas: pictures a worker draws go through src/paint/worker.ts`);
  }
});
