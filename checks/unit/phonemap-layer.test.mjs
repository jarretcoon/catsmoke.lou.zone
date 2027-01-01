// The phone map's optional layer (streaming PR 4b: src/phoneMap.ts + src/streaming/mapPyramid.ts). Plain node --test, no browser: the map is
// drawn onto a recording canvas. node scripts/check.mjs runs it in shard 1, `bun run unit` runs it by hand.
// What it proves: a map with no layer, with a layer that is idle and with `null` draws exactly the same calls in the same order (the live map is
// the map it was); a layer that has something draws it first, under the Strip's own shapes, with its labels after the Strip's and its dots
// before the game's; and only a layer that has something lets the map pan and zoom out past the Strip.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { transformSync } from 'esbuild';

// phoneMap.ts has a constructor with parameter properties, which node cannot strip: compile it with esbuild, which is what the build does (vite).
const src = fs.readFileSync(new URL('../../src/phoneMap.ts', import.meta.url), 'utf8');
const js = transformSync(src, { loader: 'ts', format: 'esm', target: 'es2022' }).code;
const { StripMap } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));

globalThis.window = { devicePixelRatio: 1 };

function recorder() {
  const log = [];
  const g = new Proxy(
    {},
    {
      get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 6 }) : (...a) => log.push(`${String(k)}(${a.map((v) => (typeof v === 'number' ? +v.toFixed(2) : v)).join(',')})`)),
      set: (t, k, v) => {
        t[k] = v;
        log.push(`${String(k)}=${v}`);
        return true;
      },
    },
  );
  return { g, log };
}
function makeCanvas(rec) {
  return { width: 0, height: 0, getContext: () => rec.g, getBoundingClientRect: () => ({ width: 400, height: 300 }) };
}
const feat = (kind, x, z, w, d, color, label) => ({ kind, x, z, w, d, color, ...(label ? { label } : {}) });
const strip = [feat('road', 0, 0, 30, 800, '#444'), feat('building', 60, 0, 40, 40, '#a85', 'Casino'), feat('plaza', -50, 100, 60, 60, '#998')];
const cat = { x: 0, z: 0, yaw: 0 };

function drawLog(layer, opts = {}) {
  const rec = recorder();
  const m = new StripMap(makeCanvas(rec), strip, layer);
  assert.ok(m.fit());
  m.mpp = opts.mpp ?? 0.8;
  if (opts.centre) m.centerOn(opts.centre[0], opts.centre[1]);
  rec.log.length = 0;
  m.draw(cat, opts.markers ?? [], 1.5);
  return { log: rec.log.slice(), map: m };
}
const idleLayer = { idle: () => true, features: () => assert.fail('an idle layer is never asked'), markers: () => assert.fail('an idle layer is never asked'), bounds: () => assert.fail('an idle layer is never asked') };
const farLayer = (extra = {}) => ({
  idle: () => false,
  features: () => [feat('plaza', 0, 0, 120, 80, '#123456', 'Far Plaza'), feat('building', 20, 20, 30, 30, '#654321')],
  markers: () => [{ x: 5, z: 5, color: '#00ff88', size: 3 }],
  bounds: () => ({ minX: -30000, maxX: 30000, minZ: -30000, maxZ: 30000 }),
  ...extra,
});

test('no layer, a null layer and an idle layer draw the very same calls in the very same order', () => {
  const markers = [{ x: 10, z: 10, color: '#f00', size: 3 }];
  const a = drawLog(undefined, { markers }).log;
  const b = drawLog(null, { markers }).log;
  const c = drawLog(idleLayer, { markers }).log;
  assert.ok(a.length > 30, `${a.length} calls`);
  assert.deepEqual(b, a);
  assert.deepEqual(c, a);
  assert.ok(a.some((l) => l.startsWith('fillText(Casino')), 'the Strip still labels its casino');
});

test('a layer with something in it draws under the Strip: its shapes first, its labels after the Strip\'s, its dots before the game\'s', () => {
  const markers = [{ x: 10, z: 10, color: '#f00', size: 3 }];
  const base = drawLog(undefined, { markers }).log;
  const { log } = drawLog(farLayer(), { markers });
  assert.ok(log.length > base.length);
  const at = (needle, from = 0) => log.findIndex((l, i) => i >= from && l.startsWith(needle));
  assert.ok(log.indexOf('fillStyle=#123456') >= 0 && log.indexOf('fillStyle=#654321') >= 0, 'both of the layer\'s shapes are painted');
  assert.ok(log.indexOf('fillStyle=#123456') < log.indexOf('fillStyle=#444'), 'the layer\'s plaza is under the Strip\'s road');
  assert.ok(log.indexOf('fillStyle=#654321') < log.indexOf('fillStyle=#a85'), 'and its building under the Strip\'s');
  // kind order inside the layer: the plaza (flat ground) is painted before its building
  assert.ok(log.indexOf('fillStyle=#123456') < log.indexOf('fillStyle=#654321'));
  assert.ok(at('fillText(Casino') >= 0 && at('fillText(Far Plaza') > at('fillText(Casino'), 'the Strip\'s name is placed first');
  // markers: the layer's dot (#00ff88) is drawn before the game's (#f00)
  assert.ok(log.indexOf('fillStyle=#00ff88') >= 0 && log.indexOf('fillStyle=#00ff88') < log.lastIndexOf('fillStyle=#f00'));
  // nothing the base draw did is missing: the base calls are a subsequence of the layered calls
  let j = 0;
  for (const l of log) if (j < base.length && l === base[j]) j++;
  assert.equal(j, base.length, 'every call of the unlayered map is still there, in order');
});

test('only a layer with something in it lets the map zoom out and pan beyond the Strip', () => {
  const zoomed = (layer) => {
    const m = drawLog(layer).map;
    m.zoomAt(1000);
    return m.mpp;
  };
  assert.equal(zoomed(undefined), 6);
  assert.equal(zoomed(idleLayer), 6);
  assert.equal(zoomed(farLayer()), 120);
  assert.equal(zoomed(farLayer({ bounds: () => null })), 6, 'a layer with no extent has nothing to zoom out to');
  const panned = (layer) => {
    const m = drawLog(layer).map;
    m.centerOn(20000, -15000);
    return [m.cx, m.cz];
  };
  const own = panned(undefined);
  assert.ok(own[0] < 200 && own[1] < 1000, `the Strip's own bounds keep the map on the Strip (${own})`);
  assert.deepEqual(panned(idleLayer), own);
  assert.deepEqual(panned(farLayer()), [20000, -15000]);
  // a layer that goes idle again (the district was unregistered) gives the Strip back
  let idle = false;
  const flip = farLayer({ idle: () => idle });
  const m = drawLog(flip).map;
  m.centerOn(20000, 0);
  assert.equal(m.cx, 20000);
  idle = true;
  m.centerOn(20000, 0);
  assert.ok(m.cx < 200, 'idle again: back on the Strip');
});

test('a name Lou stands on goes beside his arrow, never under it', () => {
  const names = (at) => {
    const rec = recorder();
    const m = new StripMap(makeCanvas(rec), [feat('building', at[0], at[1], 40, 40, '#a85', 'Bellagio'), feat('building', 200, 0, 20, 20, '#a85', 'Far')]);
    assert.ok(m.fit());
    m.mpp = 0.8;
    m.centerOn(0, 0);
    rec.log.length = 0;
    m.draw(cat, [], 1.5);
    return rec.log.filter((l) => l.startsWith('fillText(')).map((l) => l.slice(9, -1).split(/, ?/));
  };
  // the sheet is 400 by 300: Lou is in the middle, at 200, 150
  const [on] = names([0, 4]);
  assert.equal(on[0], 'Bellagio');
  assert.ok(Math.abs(Number(on[2]) - 150) > 20, `the name is at ${on[2]}`);
  const [off] = names([0, 60]);
  assert.equal(Number(off[2]), 225, 'one that is clear of him stays at its own place');
});
