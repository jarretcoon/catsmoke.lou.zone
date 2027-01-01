// Runs real district files in node, to read the solids they build. The files are bundled the way the game is (so import.meta.glob matches
// what it matches in the game), and a page and a canvas that accept every call stand in for the browser's. Nothing is drawn.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

function fakeCanvas() {
  const canvas = { width: 1, height: 1, style: {} };
  const gradient = { addColorStop() {} };
  const blank = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) });
  const own = {
    canvas,
    measureText: (s) => ({ width: String(s).length * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => ({ setTransform() {} }),
    getImageData: (_x, _y, w, h) => blank(w, h),
    createImageData: blank,
  };
  const context = new Proxy(own, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
  canvas.getContext = () => context;
  return canvas;
}

/** The game's own modules touch the page as they load. */
function fakePage(search) {
  const element = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, appendChild() {}, addEventListener() {} });
  globalThis.location = { search };
  globalThis.document = { documentElement: element(), body: element(), head: element(), createElement: (tag) => (tag === 'canvas' ? fakeCanvas() : element()), createElementNS: () => fakeCanvas(), getElementById: () => null, querySelector: () => null, addEventListener() {} };
  globalThis.window = globalThis;
  globalThis.Path2D ??= class {
    constructor() {
      return new Proxy(this, { get: () => () => {} });
    }
  };
  globalThis.addEventListener ??= () => {};
  globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
}

/** Every collider (world metres) each district of `names` (files in src/districts) builds with `?map=real`, by district id. The same map
 * carries `builders` (each district's builder, with what it drew) and `THREE` (the bundle's own copy, to read them with). */
export async function solidsOf(names, search = '?district=strip&map=real', extra = []) {
  fakePage(/[?&]party=/.test(search) ? search : `${search}&party=off`); // (the lanes of an ordinary day, on New Year's Eve too)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'district-solids-'));
  const src = (f) => JSON.stringify(path.join(ROOT, 'src', f).replaceAll('\\', '/'));
  const entry = path.join(dir, 'entry.js');
  fs.writeFileSync(entry, [`export { DistrictBuilder } from ${src('streaming/districtBuilder.ts')};`, `export * as THREE from 'three';`, ...names.map((n, i) => `export { register as r${i} } from ${src(`districts/${n}.district.ts`)};`), ...extra.map((f) => `export * from ${src(f)};`)].join('\n'));
  try {
    await build({ root: ROOT, configFile: false, logLevel: 'error', resolve: { alias: { three: path.join(ROOT, 'node_modules', 'three') } }, ssr: { noExternal: true }, build: { ssr: entry, outDir: path.join(dir, 'out'), minify: false } });
    fs.writeFileSync(path.join(dir, 'out', 'package.json'), '{"type":"module"}');
    const made = fs.readdirSync(path.join(dir, 'out')).find((f) => /^entry\./.test(f));
    const game = await import(pathToFileURL(path.join(dir, 'out', made)).href);
    const defs = new Map();
    const registry = { has: (id) => defs.has(id), add: (d) => defs.set(d.id, d) };
    for (let i = 0; i < names.length; i++) await game[`r${i}`](registry);
    const out = new Map();
    out.builders = new Map();
    out.paints = new Map(); // how many pictures each left for later
    out.THREE = game.THREE;
    out.game = game; // and whatever `extra` asked for
    for (const d of defs.values()) {
      const def = { ...d, frame: { x: d.origin.x, y: 0, z: d.origin.z }, seed: d.seed ?? 0 };
      const b = new game.DistrictBuilder(new game.THREE.Scene(), def, true);
      for (const _ of d.build(b) ?? []);
      out.paints.set(d.id, b.paints.length);
      for (const paint of b.paints.splice(0)) paint(); // as the host does when the build is over
      out.set(d.id, b.colliders.concat(b.vipColliders));
      out.builders.set(d.id, b);
    }
    return out;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
