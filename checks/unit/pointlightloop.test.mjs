// The point-light loop as a loop (src/pointLightLoop.ts): three.js's own chunk text goes in, the same lights come out as one loop, nothing else moves.
// Plain node --test, no browser: node scripts/check.mjs runs it in shard 1, `bun run unit` runs it by hand. (The pictures were compared on 91
// postcards, rolled against unrolled and unrolled against unrolled: see the PR; this checks the text.)
import assert from 'node:assert/strict';
import test from 'node:test';
import { ShaderChunk } from 'three';
import { rollPointLightLoop, rollPointLights } from '../../src/pointLightLoop.ts';

const chunk = ShaderChunk;
const ORIGINAL = chunk.lights_fragment_begin;
const restore = () => (chunk.lights_fragment_begin = ORIGINAL);

/** three.js's own unrolling (WebGLProgram.js unrollLoops), so the text is read the way the compiler gets it. */
function unrollLoops(s) {
  const pattern = /#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;
  return s.replace(pattern, (_m, start, end, snippet) => {
    let out = '';
    for (let i = parseInt(start); i < parseInt(end); i++) out += snippet.replace(/\[\s*i\s*\]/g, '[ ' + i + ' ]').replace(/UNROLLED_LOOP_INDEX/g, i);
    return out;
  });
}
const lights = (s, n, shadows) => s.replace(/NUM_POINT_LIGHT_SHADOWS/g, shadows).replace(/NUM_POINT_LIGHTS/g, n);

test('before: the point-light loop is a three.js unrolled loop (the text this patch expects is there)', () => {
  assert.ok(ORIGINAL.includes('#pragma unroll_loop_start\n\tfor ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {'));
  assert.ok(ORIGINAL.includes('UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS'));
});

test('after: one plain loop over the point lights, no pragma left for them, the spot and directional loops untouched', () => {
  restore();
  rollPointLightLoop();
  const s = chunk.lights_fragment_begin;
  assert.ok(s.includes('for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {'));
  assert.ok(!s.includes('#pragma unroll_loop_start\n\tfor ( int i = 0; i < NUM_POINT_LIGHTS; i ++ )'));
  const unrolled = lights(unrollLoops(lights(s, 21, 0)), 21, 0);
  assert.equal((unrolled.match(/pointLights\[/g) ?? []).length, 1, 'the loop is not written out per light');
  assert.equal((s.match(/#pragma unroll_loop_start/g) ?? []).length, (ORIGINAL.match(/#pragma unroll_loop_start/g) ?? []).length - 1, 'every other loop keeps its pragma');
  for (const other of ['NUM_SPOT_LIGHTS', 'NUM_DIR_LIGHTS']) assert.ok(s.includes(`for ( int i = 0; i < ${other}; i ++ )`), other);
  // nothing is left half open: every unroll pragma has its end, every #if its #endif, and the counts moved by exactly the one loop and its shadow branch
  const n = (t, re) => (t.match(re) ?? []).length;
  assert.equal(n(s, /#pragma unroll_loop_end/g), n(s, /#pragma unroll_loop_start/g));
  assert.equal(n(s, /^\s*#if/gm), n(s, /^\s*#endif/gm));
  assert.equal(n(ORIGINAL, /^\s*#if/gm), n(ORIGINAL, /^\s*#endif/gm));
  assert.equal(n(s, /^\s*#if/gm), n(ORIGINAL, /^\s*#if/gm), 'the shadow #if is still one #if');
  // everything outside the point-light block is byte for byte what three.js has
  const cut = (t) => {
    const a = t.indexOf('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )');
    const b = t.indexOf('#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )');
    return [t.slice(0, a), t.slice(b)];
  };
  assert.deepEqual(cut(s), cut(ORIGINAL));
  restore();
});

test('the lights are the same lights: what each pass of the loop does is the unrolled body, with the index in place of the number', () => {
  restore();
  const want = lights(unrollLoops(lights(ORIGINAL, 3, 0)), 3, 0);
  rollPointLightLoop();
  const got = chunk.lights_fragment_begin;
  // the unrolled original runs getPointLightInfo + RE_Direct once per light, in order; the loop has the same two calls once, in the same order
  const calls = (t) => (t.match(/getPointLightInfo\(|RE_Direct\( directLight/g) ?? []).map((c) => c.slice(0, 12));
  const unrolledCalls = calls(want.slice(want.indexOf('PointLight pointLight;'), want.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )')));
  const loopText = lights(got, 3, 0);
  const loopCalls = calls(loopText.slice(loopText.indexOf('PointLight pointLight;'), loopText.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )')));
  assert.deepEqual(unrolledCalls, ['getPointLigh', 'RE_Direct( d', 'getPointLigh', 'RE_Direct( d', 'getPointLigh', 'RE_Direct( d']);
  assert.deepEqual(loopCalls, ['getPointLigh', 'RE_Direct( d']);
  restore();
});

test('with no point-light shadows (the game) the shadow lines are gone from the program; with some, they are a run-time if on the loop index', () => {
  restore();
  rollPointLightLoop();
  const s = chunk.lights_fragment_begin;
  const block = (t) => t.slice(t.indexOf('PointLight pointLight;'), t.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )'));
  const preprocess = (text, defs) => {
    // just enough of a C preprocessor for these #if lines: the numbers and defined( X ) the chunk uses
    const out = [];
    const keep = [true];
    for (const line of text.split('\n')) {
      const t = line.trim();
      if (t.startsWith('#if ')) keep.push(keep[keep.length - 1] && evalIf(t.slice(4), defs));
      else if (t === '#endif') keep.pop();
      else if (keep[keep.length - 1]) out.push(line);
    }
    return out.join('\n');
  };
  const evalIf = (expr, defs) => {
    const js = expr.replace(/defined\(\s*(\w+)\s*\)/g, (_m, n) => (defs.has(n) ? 'true' : 'false'));
    return Function(`return !!(${js})`)();
  };
  const none = preprocess(block(lights(s, 21, 0)), new Set(['RE_Direct', 'USE_SHADOWMAP', 'SHADOWMAP_TYPE_PCF']));
  assert.ok(!/getPointShadow|pointLightShadow/.test(none.replace(/PointLightShadow pointLightShadow;/, '')), 'no shadow code at 0 shadows');
  const some = preprocess(block(lights(s, 21, 2)), new Set(['RE_Direct', 'USE_SHADOWMAP', 'SHADOWMAP_TYPE_PCF']));
  assert.ok(some.includes('if ( i < 2 ) {') && some.includes('getPointShadow( pointShadowMap[ i ]'), 'two shadowed lights: the first two, by index');
  restore();
});

test('a second call changes nothing and says nothing; a chunk that is not three.js\'s says so and is left alone', () => {
  restore();
  rollPointLightLoop();
  const once = chunk.lights_fragment_begin;
  const warns = [];
  const warn = console.warn;
  console.warn = (m) => warns.push(m);
  try {
    rollPointLightLoop();
    assert.equal(chunk.lights_fragment_begin, once);
    assert.deepEqual(warns, []);
    chunk.lights_fragment_begin = 'a chunk that has changed';
    rollPointLightLoop();
    assert.equal(chunk.lights_fragment_begin, 'a chunk that has changed');
    assert.equal(warns.length, 1);
    assert.match(warns[0], /point lights stay unrolled/);
  } finally {
    console.warn = warn;
    restore();
  }
});

test('the gate: a desktop rolls the loop, a phone and a tablet keep the stock text; ?unrolled=1 and ?rolled=1 override, ?unrolled=1 first', () => {
  for (const q of ['', '?x=1', '?lightpool=21', '?rolled=0', '?unrolled=0', '?rolled=yes', '?unrolled=true']) {
    assert.equal(rollPointLights('desktop', q), true, `desktop ${q}`);
    assert.equal(rollPointLights('phone', q), false, `phone ${q}`);
    assert.equal(rollPointLights('tablet', q), false, `tablet ${q}`);
  }
  assert.equal(rollPointLights('desktop', '?unrolled=1'), false);
  assert.equal(rollPointLights('desktop', '?a=1&unrolled=1&b=2'), false);
  assert.equal(rollPointLights('phone', '?rolled=1'), true, 'a touch device can be sent to the loop to try it');
  assert.equal(rollPointLights('tablet', '?rolled=1'), true);
  assert.equal(rollPointLights('phone', '?rolled=1&unrolled=1'), false, 'both: the stock text');
  assert.equal(rollPointLights('desktop', '?rolled=1&unrolled=1'), false);
  assert.equal(rollPointLights('phone', ''), false, 'no query on a phone: stock');
});
