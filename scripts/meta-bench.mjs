// What the always-on part of the meta layer costs for the whole valley (streaming PR 4; plan section 5 "What must stay always on", section 8).
//
//   node --expose-gc scripts/meta-bench.mjs [--tiles=100] [--json]
//
// Packs a 100 x 100 grid (10,000 quarter-mile tiles, 39 x 39 miles of them: bigger than the valley) into the tile rows, rolls them up into the
// coarse index, and measures: the bytes the rows take, the heap they add, how long a "which tiles are near here" question takes (median and
// worst of 2,000 questions at three radii), how long the coarse index takes to build, and what the meta store costs per frame (a frame
// inside one tile) and per tile crossing (a new ring). No browser: these modules are plain data and pure functions.
//
// The plan's measurement of the same thing with fine meta in JSON: 17.1 KB a tile, 163 MB of JSON and 440 MB of heap for 10,000 tiles.

import { buildCoarse } from '../src/streaming/coarse.ts';
import { createMetaStore } from '../src/streaming/metaStore.ts';
import { packRows, ROW_GENERATED, ROW_HERO } from '../src/streaming/rows.ts';
import { makeGrid } from '../src/streaming/tiles.ts';

const args = new Map(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const SIDE = Number(args.get('tiles') ?? 100);
const json = args.has('json');
const TILE = 402.336;
const grid = makeGrid(TILE);

const mix = (x, z, k) => {
  let h = (Math.imul(x + 4001, 374761393) + Math.imul(z + 7001, 668265263) + Math.imul(k, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};
const heap = () => {
  if (typeof globalThis.gc === 'function') {
    globalThis.gc();
    globalThis.gc();
  }
  const m = process.memoryUsage();
  return { heap: m.heapUsed, buffers: m.arrayBuffers };
};
const pct = (a, q) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))];
const us = (ms) => +(ms * 1000).toFixed(2);

const rows = [];
for (let z = -SIDE / 2; z < SIDE / 2; z++) {
  for (let x = -SIDE / 2; x < SIDE / 2; x++) {
    const h = mix(x, z, 1) % 100;
    rows.push({
      level: 0,
      x,
      z,
      version: 1 + (mix(x, z, 2) % 5),
      kind: h < 3 ? ROW_HERO : h < 85 ? ROW_GENERATED : 0,
      buildings: mix(x, z, 3) % 120,
      roads: mix(x, z, 4) % 60,
      heightM: mix(x, z, 5) % 300,
      packOffset: ((z + SIDE / 2) * SIDE + (x + SIDE / 2)) * 4000,
      packLength: 1000 + (mix(x, z, 6) % 3000),
    });
  }
}

const before = heap();
const t0 = performance.now();
const packed = packRows(grid, rows);
const packMs = performance.now() - t0;
const after = heap();

const measureWithin = (radiusM, n = 2000) => {
  const times = [];
  let found = 0;
  for (let i = 0; i < n; i++) {
    const x = ((mix(i, 1, 7) % 1000) / 1000 - 0.5) * SIDE * TILE;
    const z = ((mix(i, 2, 8) % 1000) / 1000 - 0.5) * SIDE * TILE;
    const a = performance.now();
    found += packed.within(x, z, radiusM, 0).length;
    times.push(performance.now() - a);
  }
  return { radiusM, avgTiles: +(found / n).toFixed(1), medianMicros: us(pct(times, 0.5)), p99Micros: us(pct(times, 0.99)), worstMicros: us(Math.max(...times)) };
};
const within = [measureWithin(TILE), measureWithin(2414), measureWithin(16000)];

const c0 = performance.now();
const coarse = buildCoarse(packed);
const coarseMs = performance.now() - c0;

// the store: a frame inside one tile, and a tile crossing (a new ring over 2,414 m of tiles)
const store = createMetaStore({ fetchFine: (id) => Promise.reject(new Error('bench: no network')), maxInFlight: 1 });
store.setRows(packed);
const inTile = [];
store.setFocus([{ x: 5, z: 5 }]);
for (let i = 0; i < 20000; i++) {
  const a = performance.now();
  store.setFocus([{ x: 5 + (i % 300) * 0.5, z: 5 + (i % 200) * 0.5 }]);
  inTile.push(performance.now() - a);
}
const crossing = [];
const west = -(SIDE / 2) * TILE + 5;
for (let row = 0; row < 5; row++) {
  for (let i = 1; i < SIDE - 1; i++) {
    const a = performance.now();
    store.setFocus([{ x: west + i * TILE, z: west + (10 + row * 15) * TILE }]);
    crossing.push(performance.now() - a);
  }
}
const st = store.stats();

const out = {
  tiles: rows.length,
  rowBytes: packed.byteLength,
  bytesPerRow: packed.byteLength / packed.count,
  rowsHeapDeltaBytes: after.heap - before.heap,
  rowsBufferDeltaBytes: after.buffers - before.buffers,
  packMs: +packMs.toFixed(1),
  within,
  coarse: { cells: coarse.count, bytes: coarse.byteLength, buildMs: +coarseMs.toFixed(1), perLevel: [1, 2, 3].map((l) => coarse.cells(l).length) },
  store: { insideOneTileMicros: { median: us(pct(inTile, 0.5)), p99: us(pct(inTile, 0.99)), worst: us(Math.max(...inTile)) }, crossingMicros: { median: us(pct(crossing, 0.5)), p99: us(pct(crossing, 0.99)), worst: us(Math.max(...crossing)) }, recomputes: st.recomputes, wantedLastRing: st.wanted, crossings: crossing.length },
};
if (json) {
  console.log(JSON.stringify(out, null, 2));
} else {
  const kb = (n) => (n / 1024).toFixed(1) + ' KB';
  console.log(`rows      ${out.tiles} tiles, ${kb(out.rowBytes)} (${out.bytesPerRow} bytes a tile), packed in ${out.packMs} ms; heap +${kb(out.rowsHeapDeltaBytes)}, buffers +${kb(out.rowsBufferDeltaBytes)}${typeof globalThis.gc === 'function' ? '' : ' (run with --expose-gc for heap numbers)'}`);
  for (const w of within) console.log(`within    radius ${String(w.radiusM).padStart(6)} m: ${w.avgTiles} tiles on average, median ${w.medianMicros} us, p99 ${w.p99Micros} us, worst ${w.worstMicros} us`);
  console.log(`coarse    ${out.coarse.cells} cells (levels 1-3: ${out.coarse.perLevel.join(', ')}), ${kb(out.coarse.bytes)}, built in ${out.coarse.buildMs} ms`);
  console.log(`store     a frame inside one tile: median ${out.store.insideOneTileMicros.median} us, p99 ${out.store.insideOneTileMicros.p99} us`);
  console.log(`store     a tile crossing (a new ring of about ${out.store.wantedLastRing} tiles, ${out.store.crossings} crossings): median ${out.store.crossingMicros.median} us, p99 ${out.store.crossingMicros.p99} us, worst ${out.store.crossingMicros.worst} us`);
  console.log(`plan      the same 10,000 tiles with fine meta in JSON: 17.1 KB a tile, 163 MB of JSON, 440 MB of heap`);
}
