// scripts/metro-extract.mjs reads OpenStreetMap's packed files by itself: a small one, packed here by hand, comes out as the map server would have answered.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { test } from 'node:test';
import { extract, kindOf } from '../../scripts/metro-extract.mjs';

const varint = (v) => { const out = []; do { let b = v % 128; v = Math.floor(v / 128); if (v) b += 128; out.push(b); } while (v); return out; };
const zig = (v) => varint(v < 0 ? -v * 2 - 1 : v * 2);
const field = (n, bytes) => [...varint(n * 8 + 2), ...varint(bytes.length), ...bytes];
const num = (n, v) => [...varint(n * 8), ...varint(v)];
const steps = (l) => l.map((v, i) => v - (i ? l[i - 1] : 0)).flatMap(zig);
const text = (s) => [...Buffer.from(s, 'utf8')];

function pack(file, { nodes, ways, relations }) {
  const strings = [''];
  const s = (t) => { if (!strings.includes(t)) strings.push(t); return strings.indexOf(t); };
  const deg = (v) => Math.round(v * 1e7);
  const dense = [...field(1, steps(nodes.map((n) => n.id))), ...field(8, steps(nodes.map((n) => deg(n.lat)))), ...field(9, steps(nodes.map((n) => deg(n.lon)))),
    ...field(10, nodes.flatMap((n) => [...Object.entries(n.tags ?? {}).flatMap(([k, v]) => [...varint(s(k)), ...varint(s(v))]), 0]))];
  const tags = (t) => [...field(2, Object.keys(t).flatMap((k) => varint(s(k)))), ...field(3, Object.values(t).flatMap((v) => varint(s(v))))];
  const way = (w) => [...num(1, w.id), ...tags(w.tags ?? {}), ...field(8, steps(w.nodes))];
  const rel = (r) => [...num(1, r.id), ...tags(r.tags), ...field(8, r.members.flatMap((m) => varint(s(m.role)))), ...field(9, steps(r.members.map((m) => m.ref))), ...field(10, r.members.flatMap(() => varint(1)))];
  const groups = [field(2, field(2, dense)), field(2, ways.flatMap((w) => field(3, way(w)))), field(2, relations.flatMap((r) => field(4, rel(r))))].flat();
  const block = Buffer.from([...field(1, strings.flatMap((t) => field(1, text(t)))), ...groups]);
  const out = [];
  for (const [kind, data] of [['OSMHeader', Buffer.from([])], ['OSMData', block]]) {
    const blob = Buffer.from([...num(2, data.length), ...field(3, [...zlib.deflateSync(data)])]);
    const head = Buffer.from([...field(1, text(kind)), ...num(3, blob.length)]);
    const long = Buffer.alloc(4);
    long.writeUInt32BE(head.length);
    out.push(long, head, blob);
  }
  fs.writeFileSync(file, Buffer.concat(out));
}

test('a packed map comes out as streets, signals, land and buildings', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'osm-')), 'small.osm.pbf');
  const big = 11_000_000_000; // (real numbers are past 32 bits)
  const nodes = [
    { id: big + 1, lat: 36.1, lon: -115.2 }, { id: big + 2, lat: 36.1005, lon: -115.2, tags: { highway: 'traffic_signals' } }, { id: big + 3, lat: 36.1005, lon: -115.1995 }, { id: big + 4, lat: 36.1, lon: -115.1995 },
    { id: big + 9, lat: 36.1002, lon: -115.1998 }, { id: big + 10, lat: 36.1003, lon: -115.1998 }, { id: big + 11, lat: 36.1003, lon: -115.1996 }, { id: big + 20, lat: 39.5, lon: -119.8, tags: { highway: 'traffic_signals' } },
  ];
  const ways = [
    { id: 1_300_000_001, nodes: [big + 1, big + 2, big + 3], tags: { highway: 'residential', name: 'Straße Été' } }, { id: 1_300_000_002, nodes: [big + 1, big + 2, big + 3, big + 4, big + 1] },
    { id: 1_300_000_003, nodes: [big + 9, big + 10, big + 11, big + 9], tags: { building: 'house' } }, { id: 1_300_000_004, nodes: [big + 1, big + 20], tags: { highway: 'footway' } }, { id: 1_300_000_005, nodes: [big + 20, big + 20], tags: { building: 'yes' } },
  ];
  const relations = [{ id: 77, tags: { type: 'multipolygon', leisure: 'park' }, members: [{ ref: 1_300_000_002, role: 'outer' }, { ref: 1_300_000_003, role: 'inner' }] }];
  pack(file, { nodes, ways, relations });
  const all = extract(file, [36, -115.4, 36.3, -115]);
  assert.deepEqual(all.roads.map((w) => [w.id, w.tags.name, w.nodes]), [[1_300_000_001, 'Straße Été', [big + 1, big + 2, big + 3]]]);
  assert.ok(Math.abs(all.roads[0].geometry[1].lat - 36.1005) < 1e-7 && Math.abs(all.roads[0].geometry[2].lon + 115.1995) < 1e-7);
  assert.deepEqual(all.nodes.map((n) => [n.id, n.tags.highway]), [[big + 2, 'traffic_signals']], 'and none from Reno');
  assert.deepEqual(all.buildings.map((w) => w.id), [1_300_000_003]);
  assert.deepEqual(all.land.map((r) => [r.type, r.id, r.members.map((m) => [m.role, m.geometry.length])]), [['relation', 77, [['outer', 5], ['inner', 4]]]]);
  fs.rmSync(path.dirname(file), { recursive: true });
});

test('what goes where', () => {
  assert.deepEqual([{ highway: 'motorway_link' }, { highway: 'service' }, { building: 'yes', amenity: 'school' }, { amenity: 'school' }, { natural: 'peak' }, { railway: 'rail' }].map(kindOf), ['roads', null, 'buildings', 'land', null, 'land']);
});
