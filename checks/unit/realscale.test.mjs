// Streaming PR 7a: src/world/realScale.ts, the one place the world frame lives. It only gathers what existed before, so every number is PINNED against the
// code it replaced: strip.ts's zFromS/xFromO and the throwaway stub's project (the pins below were computed from origin/main before the move).
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as R from '../../src/world/realScale.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

test('the frame: the numbers of FRAMES.md and nothing else exported but what the tool and the game use', () => {
  assert.equal(R.WELCOME_X, -8);
  assert.equal(R.WELCOME_Z, 3644);
  assert.equal(R.MILE_M, 1609.34);
  assert.equal(R.ORIGIN_LAT, 36.0820593);
  assert.equal(R.ORIGIN_LON, -115.1727735);
  assert.equal(R.mode, 'compressed');
  assert.deepEqual(Object.keys(R).sort(), ['MILE_M', 'ORIGIN_LAT', 'ORIGIN_LON', 'WELCOME_X', 'WELCOME_Z', 'mode', 'project', 'setGround', 'xFromO', 'y', 'zFromS']);
});

test('the compressed squeezes are the ones strip.ts had: the same number for every s and o on a grid, breakpoints and their neighbours included', () => {
  const S = [];
  for (let s = -3000; s <= 3500; s += 12.5) S.push(s);
  S.push(-1100, -1100.001, -1099.999, 1265, 1265.001, 1264.999, 0, 1e-9, -1e-9);
  const O = [];
  for (let o = -300; o <= 300; o += 0.5) O.push(o);
  O.push(19, 19.001, 18.999, -19, -19.001, -18.999, 0, 1e-9, -1e-9);
  assert.equal(S.length, 530);
  assert.equal(O.length, 1210);
  assert.equal(sha(S.map((s) => `${s}:${R.zFromS(s)}`).join('\n')), '3d09f700cbb28fa2ba89a18548f21f415791e8f8ab806cb567ea74cc34de2037');
  assert.equal(sha(O.map((o) => `${o}:${R.xFromO(o)}`).join('\n')), '6c61a10cd7695bb7391343b572163dac7a22cd084ed5029b76bf932b0c106a82');
  // a few by hand, so a changed pin is easy to read
  assert.equal(R.zFromS(100), -31.25);
  assert.equal(R.zFromS(1265), -412);
  assert.equal(R.zFromS(-1100), 344);
  assert.equal(R.xFromO(10), 10);
  assert.equal(R.xFromO(19), 19);
  assert.equal(R.xFromO(-50), -25.88888888888889);
});

test('project: the Welcome sign is the origin and the ten landmarks are where the stub put them, to the last bit', () => {
  const [e0, n0] = R.project(R.ORIGIN_LON, R.ORIGIN_LAT);
  assert.ok(Math.abs(e0) < 1e-12 && Math.abs(n0) < 1e-12);
  const landmarks = JSON.parse(read('checks/unit/fixtures/osm-mini/landmarks.json')).landmarks;
  assert.equal(landmarks.length, 10);
  const text = landmarks.map((l) => `${l.id}:${R.project(l.lon, l.lat).join(',')}`).join('\n');
  assert.equal(sha(text), 'a18d7c55f595a44e4ac59550e2570d23f66392d88b144e19ee55970fee96deb6');
  assert.ok(text.includes('mandalay-bay:-0.14822752121015825,0.6716028215764748'));
});

test('the ground is flat until a ground is plugged in; setGround plugs one in and null takes it out; a number that is not finite counts as flat', () => {
  const pts = [[0, 0], [1.5, 919.6], [-8, 3644], [5000, -9000]];
  for (const [x, z] of pts) assert.equal(R.y(x, z), 0);
  try {
    R.setGround((x, z) => 0.01 * x - 0.002 * z);
    for (const [x, z] of pts) assert.equal(R.y(x, z), 0.01 * x - 0.002 * z);
    R.setGround((x) => (x > 0 ? NaN : Infinity));
    for (const [x, z] of pts) assert.equal(R.y(x, z), 0);
  } finally {
    R.setGround(null);
  }
  for (const [x, z] of pts) assert.equal(R.y(x, z), 0);
});

test('the file is portable: no import, no Math.random, no clock, no browser global, erasable TypeScript only', () => {
  const text = code('src/world/realScale.ts');
  assert.ok(!/^\s*import\b|\bimport\s*\(|\brequire\s*\(/m.test(text), 'no import');
  assert.ok(!/Math\.random|Date\.now|new Date|performance\.|setTimeout|\bwindow\b|\bdocument\b|\blocation\b|\bnavigator\b|\bprocess\b/.test(text), 'no random, clock or global');
  assert.ok(!/\benum\b|\bnamespace\b|\bconstructor\s*\(\s*(public|private|protected|readonly)\b/.test(text), 'erasable TypeScript only');
});

test('strip.ts no longer holds the numbers: it imports zFromS and xFromO from realScale and exports them, so no call site changes', () => {
  const strip = read('src/world/strip.ts');
  assert.match(strip, /import \{ zFromS, xFromO \} from '\.\/realScale';/);
  assert.match(strip, /^export \{ zFromS, xFromO \};$/m);
  assert.ok(!/export function (zFromS|xFromO)/.test(strip), 'strip.ts defines neither');
  assert.ok(!/\b1265\b/.test(code('src/world/strip.ts')), 'the squeeze numbers are not in strip.ts any more');
  // every other file that uses them still takes them from strip: not one call site moved in this PR
  for (const f of ['airport', 'harmonAve', 'northStrip', 'saharaDistrict', 'southStrip', 'welcomeSign', 'wynnGolf']) {
    const t = read(`src/world/${f}.ts`);
    assert.ok(/from '\.\/strip'/.test(t) && !/realScale/.test(t), `${f}.ts still imports from strip`);
  }
});

test('the OSM tool reads this file: the stub is gone and loadFrame gives the same numbers', async () => {
  assert.ok(!fs.existsSync(path.join(ROOT, 'scripts', 'osm', 'realScale.stub.mjs')));
  const { loadFrame } = await import('../../scripts/osm-frame.mjs');
  const frame = await loadFrame();
  assert.equal(frame.WELCOME_X, R.WELCOME_X);
  assert.equal(frame.WELCOME_Z, R.WELCOME_Z);
  assert.equal(frame.MILE_M, R.MILE_M);
  assert.deepEqual(frame.project(-115.1727735, 36.0820593), R.project(-115.1727735, 36.0820593));
});
