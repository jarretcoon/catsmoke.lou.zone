// node --max-old-space-size=8000 scripts/metro-extract.mjs <nevada.osm.pbf> <raw dir> : what scripts/metro-fetch.mjs asks a map server for in a hundred questions, taken from one
// file instead: OpenStreetMap's own extract of Nevada (download.geofabrik.de), in the same shape. Reads the file's format itself (protocol buffers, zlib), so it needs no package.
// The data are © OpenStreetMap contributors, ODbL 1.0 (data/osm/NOTICE.md).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { VALLEY } from './metro-box.mjs';

/** How far past the box a street or a lake that runs out of it is still followed, degrees. */
const PAST = 0.04;

/** A message's fields, one at a time: [number, value], a number for varints and a slice for everything with a length. */
class Reader {
  constructor(buf, at = 0, end = buf.length) { this.buf = buf; this.at = at; this.end = end; }
  /** An unsigned varint; exact up to 2^53, which every id and coordinate here is. */
  varint() {
    let [v, k, b] = [0, 1, 0];
    do { b = this.buf[this.at++]; v += (b & 127) * k; k *= 128; } while (b > 127);
    return v;
  }
  /** A signed one, zigzag. */
  signed() { const v = this.varint(); return v % 2 ? -(v + 1) / 2 : v / 2; }
  *fields() {
    while (this.at < this.end) {
      const key = this.varint();
      const type = key & 7;
      if (type === 0) yield [key >>> 3, this.varint(), type];
      else if (type === 2) { const n = this.varint(); const from = this.at; this.at += n; yield [key >>> 3, this.buf.subarray(from, from + n), type]; }
      else if (type === 5) { this.at += 4; } else if (type === 1) this.at += 8; else throw new Error(`wire type ${type}`);
    }
  }
}
const list = (slice, signed = false) => { const r = new Reader(slice); const out = []; while (r.at < r.end) out.push(signed ? r.signed() : r.varint()); return out; };
const sums = (l) => { let v = 0; return l.map((d) => (v += d)); };

/** The file's blocks of data, unpacked. */
export function* blocks(file) {
  const fd = fs.openSync(file, 'r');
  const size = fs.fstatSync(fd).size;
  const read = (n, at) => { const b = Buffer.allocUnsafe(n); fs.readSync(fd, b, 0, n, at); return b; };
  for (let at = 0; at < size; ) {
    const head = read(4, at).readUInt32BE(0);
    let [kind, long] = ['', 0];
    for (const [k, v] of new Reader(read(head, at + 4)).fields()) { if (k === 1) kind = v.toString('latin1'); else if (k === 3) long = v; }
    const blob = read(long, at + 4 + head);
    at += 4 + head + long;
    if (kind !== 'OSMData') continue;
    let data = null;
    for (const [k, v] of new Reader(blob).fields()) { if (k === 1) data = v; else if (k === 3) data = zlib.inflateSync(v); else if (k > 3) throw new Error(`a block packed another way (${k})`); }
    const b = { strings: [], groups: [], grain: 100, lat0: 0, lon0: 0 };
    for (const [k, v] of new Reader(data).fields()) {
      if (k === 1) { for (const [q, s] of new Reader(v).fields()) if (q === 1) b.strings.push(s); }
      else if (k === 2) b.groups.push(v); else if (k === 17) b.grain = v; else if (k === 19) b.lat0 = v; else if (k === 20) b.lon0 = v;
    }
    yield b;
  }
  fs.closeSync(fd);
}
const tagsOf = (b, keys, vals) => Object.fromEntries(keys.map((k, i) => [b.strings[k].toString('utf8'), b.strings[vals[i]].toString('utf8')]));

export const ROAD = /^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street)(_link)?$/;
const NODE = /^(traffic_signals|stop|crossing|give_way|turning_circle|turning_loop|motorway_junction)$/;
/** Which of the files a way belongs to, by its tags (metro-fetch.mjs asks for the same). */
export function kindOf(t) {
  if (ROAD.test(t.highway ?? '')) return 'roads';
  if (t.building) return 'buildings';
  if (t.landuse || t.leisure || /^(water|wetland|scrub|sand|wood)$/.test(t.natural ?? '') || /^(school|college|university|hospital|parking)$/.test(t.amenity ?? '') || /^(aerodrome|runway|taxiway|apron)$/.test(t.aeroway ?? '') || t.railway === 'rail') return 'land';
  return null;
}

/** Everything of the box, as the map server would answer it: { roads, nodes, land, buildings }, lists of elements. */
export function extract(file, [s, w, n, e], say = () => {}) {
  const inBox = (lat, lon, m) => lat >= s - m && lat <= n + m && lon >= w - m && lon <= e + m;
  const out = { roads: [], nodes: [], land: [], buildings: [] };
  // first the relations, which come last: which ways they are made of
  const relations = [];
  const wanted = new Set();
  for (const b of blocks(file)) for (const g of b.groups) for (const [k, v] of new Reader(g).fields()) {
    if (k !== 4) continue;
    let [id, keys, vals, roles, refs, types] = [0, [], [], [], [], []];
    for (const [q, x] of new Reader(v).fields()) { if (q === 1) id = x; else if (q === 2) keys = list(x); else if (q === 3) vals = list(x); else if (q === 8) roles = list(x); else if (q === 9) refs = sums(list(x, true)); else if (q === 10) types = list(x); }
    const tags = tagsOf(b, keys, vals);
    const kind = tags.type === 'multipolygon' ? kindOf(tags) : null;
    if (!kind || kind === 'roads') continue;
    const members = refs.flatMap((ref, i) => (types[i] === 1 ? [{ type: 'way', ref, role: b.strings[roles[i]].toString('utf8') }] : []));
    for (const m of members) wanted.add(m.ref);
    relations.push({ kind, e: { type: 'relation', id, tags, members } });
  }
  say(relations.length, 'areas of several pieces');
  // then the points of the box, in the order of their numbers, and the ways, which come after them
  let [ids, lats, lons, count] = [new Float64Array(1 << 22), new Float64Array(1 << 22), new Float64Array(1 << 22), 0];
  const keep = (id, lat, lon) => {
    if (count === ids.length) [ids, lats, lons] = [ids, lats, lons].map((a) => { const c = new Float64Array(a.length * 2); c.set(a); return c; });
    ids[count] = id; lats[count] = lat; lons[count++] = lon;
  };
  const place = (id) => { let [a, z] = [0, count - 1]; while (a <= z) { const m = (a + z) >> 1; if (ids[m] === id) return m; if (ids[m] < id) a = m + 1; else z = m - 1; } return -1; };
  const parts = new Map();
  let sorted = true;
  for (const b of blocks(file)) for (const g of b.groups) for (const [k, v] of new Reader(g).fields()) {
    if (k === 2) {
      let [id, lat, lon, kv] = [[], [], [], []];
      for (const [q, x] of new Reader(v).fields()) { if (q === 1) id = sums(list(x, true)); else if (q === 8) lat = sums(list(x, true)); else if (q === 9) lon = sums(list(x, true)); else if (q === 10) kv = list(x); }
      let t = 0;
      for (let i = 0; i < id.length; i++) {
        const [la, lo] = [(b.lat0 + b.grain * lat[i]) * 1e-9, (b.lon0 + b.grain * lon[i]) * 1e-9];
        const from = t;
        while (t < kv.length && kv[t] !== 0) t += 2;
        const to = t++;
        if (!inBox(la, lo, PAST)) continue;
        if (count && id[i] < ids[count - 1]) sorted = false;
        keep(id[i], la, lo);
        if (to === from || !inBox(la, lo, 0)) continue;
        const [keys, vals] = [[], []];
        for (let q = from; q < to; q += 2) { keys.push(kv[q]); vals.push(kv[q + 1]); }
        const tags = tagsOf(b, keys, vals);
        if (NODE.test(tags.highway ?? '')) out.nodes.push({ type: 'node', id: id[i], lat: la, lon: lo, tags });
      }
    } else if (k === 3) {
      let [id, keys, vals, refs] = [0, [], [], []];
      for (const [q, x] of new Reader(v).fields()) { if (q === 1) id = x; else if (q === 2) keys = list(x); else if (q === 3) vals = list(x); else if (q === 8) refs = x; }
      const part = wanted.has(id);
      if (!keys.length && !part) continue;
      const tags = tagsOf(b, keys, vals);
      const kind = kindOf(tags);
      if (!kind && !part) continue;
      const nodes = sums(list(refs, true));
      const at = nodes.map(place);
      if (!at.some((i) => i >= 0 && inBox(lats[i], lons[i], 0))) { if (!part) continue; }
      const has = at.flatMap((i, q) => (i < 0 ? [] : [q]));
      if (has.length < 2) continue;
      const geometry = has.map((q) => ({ lat: lats[at[q]], lon: lons[at[q]] }));
      if (part) parts.set(id, geometry);
      if (kind) out[kind].push({ type: 'way', id, tags, nodes: has.map((q) => nodes[q]), geometry });
    }
  }
  if (!sorted) throw new Error('the points are not in the order of their numbers');
  say(count, 'points,', Object.entries(out).map(([k, l]) => `${l.length} ${k}`).join(', '));
  for (const { kind, e: rel } of relations) {
    const members = rel.members.flatMap((m) => (parts.has(m.ref) ? [{ ...m, geometry: parts.get(m.ref) }] : []));
    if (members.some((m) => m.geometry.some((p) => inBox(p.lat, p.lon, 0)))) out[kind].push({ ...rel, members });
  }
  return out;
}

if (process.argv[1]?.endsWith('metro-extract.mjs')) {
  const [file, dir] = process.argv.slice(2);
  if (!file || !dir) throw new Error('usage: node scripts/metro-extract.mjs <nevada.osm.pbf> <raw dir>');
  fs.mkdirSync(dir, { recursive: true });
  const all = extract(file, VALLEY, (...a) => console.log((performance.now() / 1000).toFixed(0).padStart(4), 's', ...a));
  // (in pieces: one string may not be longer than half a gigabyte)
  const EACH = 60000;
  for (const [kind, l] of Object.entries(all)) for (let i = 0; i * EACH < l.length; i++) fs.writeFileSync(path.join(dir, `${kind}_${String(i).padStart(2, '0')}.json`), JSON.stringify({ elements: l.slice(i * EACH, (i + 1) * EACH) }));
  console.log('done:', Object.entries(all).map(([k, l]) => `${l.length} ${k}`).join(', '));
}
