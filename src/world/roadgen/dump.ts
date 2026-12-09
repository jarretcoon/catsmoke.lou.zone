// The canonical dump of a district: the bytes the determinism tests hash (sha256 is the test's job; this file is pure).
// Little-endian float32 / uint32, fixed key order, no locale, no -0, so Windows and Linux produce the same bytes.
import type { District } from './types.ts';

const enc = new TextEncoder();

function canon(v: unknown): string {
  if (v === null || typeof v === 'boolean') return String(v);
  if (typeof v === 'number') return Object.is(v, -0) ? '0' : Number.isFinite(v) ? String(v) : 'null';
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(',')}}`;
}

function bytesOf(buf: ArrayBufferView, little = true): Uint8Array {
  const out = new Uint8Array(buf.byteLength);
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf instanceof Float32Array) for (let i = 0; i < buf.length; i++) new DataView(out.buffer).setFloat32(i * 4, dv.getFloat32(i * 4, true) === 0 ? 0 : buf[i], little);
  else if (buf instanceof Uint32Array) for (let i = 0; i < buf.length; i++) new DataView(out.buffer).setUint32(i * 4, buf[i], little);
  return out;
}

export interface DumpOptions {
  /** Include the seeded dressing arrays (false = the geometry hash that must not move with the seed). */
  dressing: boolean;
}

/** One byte array for the whole district. Parts, entities and colliders are already in code-unit id order. */
export function dumpDistrict(d: District, opts: DumpOptions = { dressing: true }): Uint8Array {
  const chunks: Uint8Array[] = [];
  const text = (s: string): void => {
    const b = enc.encode(s);
    const len = new Uint8Array(4);
    new DataView(len.buffer).setUint32(0, b.length, true);
    chunks.push(len, b);
  };
  text(`district:${d.id}`);
  for (const p of d.parts) {
    text(`part:${p.id}|${p.entity}|${p.material}`);
    chunks.push(bytesOf(p.positions), bytesOf(p.uvs), bytesOf(p.indices));
  }
  for (const e of d.entities) text(`entity:${canon(e)}`);
  for (const c of d.colliders) text(`collider:${canon(c)}`);
  if (opts.dressing) for (const k of Object.keys(d.dressing).sort()) text(`dressing:${k}:${canon(d.dressing[k])}`);
  let n = 0;
  for (const c of chunks) n += c.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}
