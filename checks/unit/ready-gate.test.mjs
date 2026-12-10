// scripts/ready-gate.mjs: the pure parts (the numbers and the report). The browser part needs a real GPU and runs by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GATE_MAX_S, GATE_MEDIAN_S, median, parseArgs, renderReport, runOrder, summarize, verdict } from '../../scripts/ready-gate.mjs';

const run = (label, ready, extra = {}) => ({ run: 1, label, marks: ready === null ? {} : { 'strip-built': ready - 3000, 'strip-shaders-ready': ready - 1500, 'game-ready': ready, ...extra }, task: 9000, script: 6000 });

test('importing the script starts nothing (no build, no browser)', () => {
  assert.equal(typeof parseArgs, 'function');
});

test('the gate is the written one: median 10.0 s, no run over 11.5 s', () => {
  assert.equal(GATE_MEDIAN_S, 10.0);
  assert.equal(GATE_MAX_S, 11.5);
});

test('parseArgs: defaults, values, flags, and a typo is an error', () => {
  assert.deepEqual(parseArgs([]), { runs: 4 });
  const a = parseArgs(['--runs=6', '--base=origin/main', '--enforce', '--vs-query=earlycompile=0']);
  assert.equal(a.runs, 6);
  assert.equal(a.base, 'origin/main');
  assert.equal(a.enforce, true);
  assert.equal(a['vs-query'], 'earlycompile=0');
  assert.throws(() => parseArgs(['--runs=0']), /--runs/);
  assert.throws(() => parseArgs(['--runs=2.5']), /--runs/);
  assert.throws(() => parseArgs(['runs=4']), /not an option/);
});

test('median: odd, even, and values that are not numbers are left out', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([5, NaN, undefined, 1, 3]), 3);
  assert.equal(median([]), null);
});

test('runOrder: every pass visits every row once, and the order turns round each pass', () => {
  const o = runOrder(4, ['base', 'head']).map((x) => `${x.run}${x.label[0]}`);
  assert.deepEqual(o, ['1b', '1h', '2h', '2b', '3b', '3h', '4h', '4b']);
  assert.equal(runOrder(3, ['head']).length, 3);
});

test('summarize: medians per mark, the spread, and a run that never got to Ready is counted, not averaged in', () => {
  const s = summarize([run('head', 19000), run('head', 20000), run('head', 21000), run('head', null)]);
  assert.equal(s.n, 4);
  assert.equal(s.failed, 1);
  assert.equal(s.ready, 20000);
  assert.equal(s.min, 19000);
  assert.equal(s.max, 21000);
  assert.equal(s.marks['strip-built'], 17000);
  assert.equal(s.marks['early-compile'], undefined, 'a mark the build does not have is not invented');
});

test('verdict: pass needs the median and the slowest run and every run to reach Ready', () => {
  assert.equal(verdict(summarize([run('h', 9600), run('h', 9800), run('h', 10000), run('h', 11400)])).pass, true);
  const slowMedian = verdict(summarize([run('h', 10500), run('h', 10600)]));
  assert.equal(slowMedian.pass, false);
  assert.match(slowMedian.reasons.join(' '), /median 10\.6 s is over 10\.0 s/);
  const oneSlow = verdict(summarize([run('h', 9000), run('h', 9100), run('h', 9200), run('h', 12000)]));
  assert.equal(oneSlow.pass, false);
  assert.match(oneSlow.reasons.join(' '), /slowest run 12\.0 s is over 11\.5 s/);
  const lost = verdict(summarize([run('h', 9000), run('h', null)]));
  assert.equal(lost.pass, false);
  assert.match(lost.reasons.join(' '), /1 of 2 runs never reached Ready/);
  assert.equal(verdict(summarize([run('h', null)])).pass, false);
});

test('renderReport: a row per variant, each run, the delta between the rows and the gate line', () => {
  const runs = [run('base', 20000), run('head', 18400), run('base', 19800), run('head', 18200)];
  const labels = ['base', 'head'];
  const summaries = Object.fromEntries(labels.map((l) => [l, summarize(runs.filter((r) => r.label === l))]));
  const text = renderReport({ runs, summaries, labels, renderer: 'AMD Radeon RX 7600 XT' });
  assert.match(text, /2 cold runs per row, 1920 x 1080, AMD Radeon RX 7600 XT/);
  assert.match(text, /\| strip-built \| strip-shaders-ready \| game-ready \|/);
  assert.match(text, /- base: 20\.00, 19\.80/);
  assert.match(text, /- head: 18\.40, 18\.20/);
  assert.match(text, /head against base, median Ready: -1\.60 s \(-8\.0%\)\./);
  assert.match(text, /Gate on head .*: FAIL \(median 18\.3 s is over 10\.0 s; slowest run 18\.4 s is over 11\.5 s\)\./);
});

test('renderReport: a difference under a second says it is noise', () => {
  const runs = [run('base', 19800), run('head', 19400)];
  const summaries = { base: summarize([runs[0]]), head: summarize([runs[1]]) };
  assert.match(renderReport({ runs, summaries, labels: ['base', 'head'] }), /Under 1 s: noise on one PC is about that/);
});
