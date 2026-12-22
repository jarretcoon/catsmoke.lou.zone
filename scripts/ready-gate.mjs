#!/usr/bin/env node
// The Ready gate, check "a": how long the production build takes to reach "Ready" on a cold start, on this machine's real GPU, with the
// monolith as a row next to it. It is the number the real-scale flip is gated on (desktop Ready about 10 s; today's monolith is about 19 to 20 s).
//
//   node scripts/ready-gate.mjs [--runs=4] [--base=<git ref>|none] [--vs-query=earlycompile=0] [--base-dist=DIR] [--head-dist=DIR] [--enforce]
//
//   Head   = this working tree (committed or not), built the way the live site is built (`vite build`, minified).
//   Base   = the PR's merge base with origin/main unless --base says another ref; `--base=none` for the head alone. The base is built from a
//            temporary `git worktree` that uses this tree's node_modules, so the row is the difference in CODE, never in packages.
//            When head is the merge base itself (a clean main), there is nothing to compare and only the head runs.
//   --vs-query  one more row: the head build again with that query on the URL (an A/B of a flag, like ?earlycompile=0 for the loader PR).
//   --base-dist / --head-dist  use a finished build folder instead of building that side (a quick rerun).
//
// Every run is cold: a new browser with a new profile (nothing cached), the GPU shader disk cache off, 1920 x 1080, Chrome with the real GPU,
// the page's own clock (`performance.mark`, from navigationStart) read at the mark `game-ready`. The runs are interleaved (base, head, base, head...
// with the order turned round each pass), so a slow minute on the machine lands on both sides. The report is printed and also written to
// ready-gate-out/report.md and report.json: paste the block into the PR.
//
// What the numbers can say: noise on one PC is about 1 s, as large as most single PRs' gains, so two reports taken apart are never subtracted;
// the delta that counts is the one between the rows of ONE report. Gate (docs: "Ready for the flip gate"): median of the runs 10.0 s or less and
// no run over 11.5 s. Until the flip PR the head is expected to fail it; `--enforce` makes a failure exit 1.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const GATE_MEDIAN_S = 10.0;
export const GATE_MAX_S = 11.5;
/** The marks of the load in the order they happen; a build shows the ones it has (the loader PRs add `core-built`, `lou-ready`, `programs-compiled`). */
export const PHASES = ['early-compile', 'strip-built', 'paint-settled', 'strip-shaders-ready', 'lou-parsed', 'lou-shaders-ready', 'core-built', 'lou-ready', 'programs-compiled', 'game-ready'];
const TIMEOUT_MS = 120_000;

/** `--runs=4 --base=origin/main --enforce` → { runs: '4', base: 'origin/main', enforce: true }. */
export function parseArgs(argv) {
  const out = {};
  for (const a of argv) {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(a);
    if (!m) throw new Error(`"${a}" is not an option (see the top of scripts/ready-gate.mjs)`);
    out[m[1]] = m[2] === undefined ? true : m[2];
  }
  const runs = out.runs === undefined ? 4 : Number(out.runs);
  if (!Number.isInteger(runs) || runs < 1 || runs > 20) throw new Error('--runs is a whole number from 1 to 20');
  return { ...out, runs };
}

/** The middle value (the mean of the two middle ones for an even count), in the unit given. */
export function median(values) {
  const a = values.filter((v) => Number.isFinite(v)).sort((x, y) => x - y);
  if (!a.length) return null;
  const mid = a.length >> 1;
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

/** The order of the runs: every pass goes through the variants once, and the order turns round each pass, so neither side always goes first. */
export function runOrder(runs, labels) {
  const order = [];
  for (let r = 0; r < runs; r++) {
    const pass = r % 2 ? labels.slice().reverse() : labels;
    for (const label of pass) order.push({ run: r + 1, label });
  }
  return order;
}

/** One variant's runs → medians per mark, the spread of Ready, how many never got there. */
export function summarize(runs) {
  const done = runs.filter((r) => Number.isFinite(r.marks?.['game-ready']));
  const marks = {};
  for (const name of PHASES) {
    const m = median(done.map((r) => r.marks[name]));
    if (m !== null) marks[name] = m;
  }
  const readies = done.map((r) => r.marks['game-ready']);
  return {
    n: runs.length,
    failed: runs.length - done.length,
    marks,
    ready: median(readies),
    min: readies.length ? Math.min(...readies) : null,
    max: readies.length ? Math.max(...readies) : null,
    task: median(done.map((r) => r.task)),
    script: median(done.map((r) => r.script)),
  };
}

/** The gate on one summary (ms): the median at 10.0 s or less, no run over 11.5 s, every run reached Ready. */
export function verdict(s) {
  const reasons = [];
  if (s.failed) reasons.push(`${s.failed} of ${s.n} runs never reached Ready`);
  if (s.ready === null) return { pass: false, reasons: reasons.length ? reasons : ['no run reached Ready'] };
  if (s.ready > GATE_MEDIAN_S * 1000) reasons.push(`median ${sec(s.ready)} s is over ${GATE_MEDIAN_S.toFixed(1)} s`);
  if (s.max > GATE_MAX_S * 1000) reasons.push(`slowest run ${sec(s.max)} s is over ${GATE_MAX_S.toFixed(1)} s`);
  return { pass: reasons.length === 0, reasons };
}

const sec = (ms) => (ms / 1000).toFixed(1);
const secs = (ms) => (ms === null || ms === undefined ? '-' : (ms / 1000).toFixed(2));

/** The block for the PR: the runs, the medians per mark, the delta between the rows of this one report, the gate. */
export function renderReport({ runs, summaries, labels, renderer, headLabel = 'head' }) {
  const present = PHASES.filter((p) => labels.some((l) => summaries[l]?.marks[p] !== undefined));
  const lines = [];
  lines.push(`Ready gate, check a: ${summaries[labels[0]].n} cold run${summaries[labels[0]].n === 1 ? '' : 's'} per row, 1920 x 1080, ${renderer || 'this machine\'s GPU'}, production build, runs interleaved. Times in seconds from navigation start.`);
  lines.push('');
  lines.push(`| row | ${present.join(' | ')} | main-thread task (s) | slowest Ready |`);
  lines.push(`|---|${present.map(() => '---:').join('|')}|---:|---:|`);
  for (const l of labels) {
    const s = summaries[l];
    lines.push(`| **${l}** (median) | ${present.map((p) => secs(s.marks[p])).join(' | ')} | ${secs(s.task)} | ${secs(s.max)} |`);
  }
  lines.push('');
  lines.push('Each run (Ready):');
  for (const l of labels) lines.push(`- ${l}: ${runs.filter((r) => r.label === l).map((r) => (Number.isFinite(r.marks?.['game-ready']) ? secs(r.marks['game-ready']) : 'no Ready')).join(', ')}`);
  const head = summaries[headLabel];
  for (const other of labels.filter((l) => l !== headLabel)) {
    const o = summaries[other];
    if (head?.ready == null || o?.ready == null) continue;
    const d = head.ready - o.ready;
    lines.push('');
    lines.push(`${headLabel} against ${other}, median Ready: ${d <= 0 ? '' : '+'}${secs(d)} s (${((d / o.ready) * 100).toFixed(1)}%)${Math.abs(d) < 1000 ? '. Under 1 s: noise on one PC is about that, so this is not a result by itself.' : '.'}`);
  }
  const v = verdict(head);
  lines.push('');
  lines.push(`Gate on ${headLabel} (median at most ${GATE_MEDIAN_S.toFixed(1)} s, no run over ${GATE_MAX_S.toFixed(1)} s): ${v.pass ? 'PASS' : 'FAIL'}${v.reasons.length ? ` (${v.reasons.join('; ')})` : ''}.`);
  return lines.join('\n');
}

// ---- everything below runs only when the file is started, not when a test imports it ----

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'ready-gate-out');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm', '.json': 'application/json', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };

function git(args, cwd = ROOT) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr.trim()}`);
  return r.stdout.trim();
}

function build(srcRoot, outDir, label) {
  const vite = path.join(srcRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(vite)) throw new Error(`${vite} is missing: run \`bun install\` first`);
  const t0 = Date.now();
  process.stdout.write(`building ${label} (${srcRoot}) ... `);
  const r = spawnSync(process.execPath, [vite, 'build', '--outDir', outDir, '--emptyOutDir'], { cwd: srcRoot, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) {
    console.log('FAILED');
    throw new Error(`the ${label} build failed:\n${(r.stdout + r.stderr).split('\n').slice(-25).join('\n')}`);
  }
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

/** A temporary checkout of `ref` that borrows this tree's node_modules (a junction), built into `outDir`, then removed. */
function buildBase(ref, outDir) {
  const wt = path.join(OUT, 'base-src');
  if (fs.existsSync(wt)) removeWorktree(wt);
  git(['worktree', 'add', '--detach', wt, ref]);
  const link = path.join(wt, 'node_modules');
  try {
    fs.symlinkSync(path.join(ROOT, 'node_modules'), link, 'junction');
    build(wt, outDir, `base ${ref.slice(0, 9)}`);
  } finally {
    removeWorktree(wt);
  }
}

function removeWorktree(wt) {
  const link = path.join(wt, 'node_modules');
  try {
    // rmdir on a junction removes the link and leaves the folder it points to alone
    if (fs.lstatSync(link).isSymbolicLink()) fs.rmdirSync(link);
  } catch {
    /* no link */
  }
  try {
    git(['worktree', 'remove', '--force', wt]);
  } catch (e) {
    console.warn(`could not remove ${wt} (${e.message}); remove it by hand: git worktree remove --force "${wt}"`);
  }
}

function serve(site) {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(site, p);
    if (!file.startsWith(site)) return res.writeHead(403).end();
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(site, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/` })));
}

async function coldRun(chromium, url, wantRenderer) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--disable-gpu-shader-disk-cache', '--disk-cache-size=1', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await page.goto(url, { waitUntil: 'commit' });
    try {
      await page.waitForFunction(() => performance.getEntriesByName('game-ready').length > 0, undefined, { polling: 250, timeout: TIMEOUT_MS });
    } catch {
      return { marks: {}, task: null, script: null };
    }
    const marks = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').map((e) => [e.name, Math.round(e.startTime)])));
    const metrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    const renderer = wantRenderer
      ? await page.evaluate(() => {
          const gl = document.createElement('canvas').getContext('webgl');
          const ext = gl?.getExtension('WEBGL_debug_renderer_info');
          return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
        }).catch(() => '')
      : '';
    return { marks, task: Math.round(metrics.TaskDuration * 1000), script: Math.round(metrics.ScriptDuration * 1000), renderer };
  } finally {
    await browser.close();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  fs.mkdirSync(OUT, { recursive: true });
  const variants = []; // { label, dist, query }

  // head
  let headDist = args['head-dist'] ? path.resolve(args['head-dist']) : path.join(OUT, 'head');
  if (!args['head-dist']) build(ROOT, headDist, 'head');

  // base
  let baseRef = null;
  if (args['base-dist']) {
    variants.push({ label: 'base', dist: path.resolve(args['base-dist']), query: '' });
  } else if (args.base !== 'none') {
    baseRef = typeof args.base === 'string' ? args.base : git(['merge-base', 'HEAD', 'origin/main']);
    const headSha = git(['rev-parse', 'HEAD']);
    const baseSha = git(['rev-parse', baseRef]);
    const dirty = git(['status', '--porcelain', '--untracked-files=no']) !== '';
    if (baseSha === headSha && !dirty) {
      console.log('head is the base itself (a clean checkout of it): nothing to compare, the head alone runs.');
      baseRef = null;
    } else {
      const baseDist = path.join(OUT, 'base');
      buildBase(baseSha, baseDist);
      variants.push({ label: 'base', dist: baseDist, query: '' });
    }
  }
  variants.push({ label: 'head', dist: headDist, query: '' });
  if (args['vs-query']) variants.push({ label: `head ?${args['vs-query']}`, dist: headDist, query: `&${args['vs-query']}` });

  const labels = variants.map((v) => v.label);
  const { chromium } = await import('playwright');
  const servers = new Map();
  for (const v of variants) if (!servers.has(v.dist)) servers.set(v.dist, await serve(v.dist));

  const runs = [];
  let renderer = '';
  for (const { run, label } of runOrder(args.runs, labels)) {
    const v = variants.find((x) => x.label === label);
    // ?stats=0: a test browser reports nothing anyway; this keeps it out of the numbers whatever the build does
    const r = await coldRun(chromium, `${servers.get(v.dist).url}?stats=0${v.query}`, !renderer);
    renderer ||= r.renderer || '';
    runs.push({ run, label, ...r });
    console.log(`run ${run} ${label.padEnd(22)} ${Number.isFinite(r.marks['game-ready']) ? `Ready ${secs(r.marks['game-ready'])} s` : 'no Ready within 2 minutes'}`);
  }
  for (const { server } of servers.values()) server.close();

  const summaries = Object.fromEntries(labels.map((l) => [l, summarize(runs.filter((r) => r.label === l))]));
  const text = renderReport({ runs, summaries, labels, renderer, headLabel: 'head' });
  console.log(`\n${text}`);
  fs.writeFileSync(path.join(OUT, 'report.md'), `${text}\n`);
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ baseRef, renderer, runs, summaries }, null, 2));
  console.log(`\n(also written to ${path.join('ready-gate-out', 'report.md')} and report.json)`);
  if (args.enforce && !verdict(summaries.head).pass) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(2);
  });
}
