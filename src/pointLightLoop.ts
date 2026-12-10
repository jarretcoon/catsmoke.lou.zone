import { ShaderChunk } from 'three';

/**
 * three.js writes the point-light loop of every lit material out once per light (`#pragma unroll_loop`): with the pool's 21 lights each of
 * the Strip's ~25 big programs carries 21 copies of the whole direct-light BRDF, and the GPU compiler takes seconds on each of them (the
 * biggest programs are about 117,000 characters of GLSL; on an RX 7600 XT the post-build wait for them was 5 s of a 24 s load). The same loop
 * as a loop gives the same picture (91 postcards drawn both ways differ by no more than two runs of the unrolled one do) from a program that
 * compiles in about half the time. Only the point-light loop: the others have one or two lights. The shadow branch, which no point light of the
 * game uses, keeps working as a run-time `if` on the loop index, inside a block that exists only when some point light casts a shadow.
 * Call before the first render, and only where `rollPointLights` says so.
 */
export function rollPointLightLoop(): void {
  const chunk = ShaderChunk as unknown as Record<string, string>;
  const src = chunk.lights_fragment_begin;
  const open = '#pragma unroll_loop_start\n\tfor ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {';
  const close = '#pragma unroll_loop_end';
  const a = src.indexOf(open);
  const b = a < 0 ? -1 : src.indexOf(close, a);
  if (a < 0 && src.includes(ROLLED_MARK)) return; // already done
  const body = a < 0 || b < 0 ? '' : src.slice(a + open.length, b);
  const shadow = '#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )';
  const at = body.indexOf(shadow);
  const end = at < 0 ? -1 : body.indexOf('#endif', at);
  if (a < 0 || b < 0 || at < 0 || end < 0) {
    console.warn('rollPointLightLoop: three.js lighting chunk changed; the point lights stay unrolled');
    return;
  }
  const inner = body.slice(at + shadow.length, end);
  const rolled =
    body.slice(0, at) +
    `#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )\n\t\tif ( i < NUM_POINT_LIGHT_SHADOWS ) {${inner}}\n\t\t` +
    body.slice(end);
  chunk.lights_fragment_begin = src.slice(0, a) + `${ROLLED_MARK}\n\tfor ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {` + rolled + src.slice(b + close.length);
}

/**
 * Where the loop is used: on a desktop, not on a phone or a tablet. A loop is a different program for a mobile GPU (Mali, Adreno: loop overhead, driver
 * quirks, faster or slower per pixel) and the phones are not changed by this: they keep three.js's own text. `?unrolled=1` keeps it on a desktop too (to
 * compare the two), `?rolled=1` turns the loop on for a touch device (to try it there); both together keep the stock text.
 */
export function rollPointLights(device: 'desktop' | 'phone' | 'tablet', search: string): boolean {
  const q = new URLSearchParams(search);
  if (q.get('unrolled') === '1') return false;
  if (q.get('rolled') === '1') return true;
  return device === 'desktop';
}

/** A comment in the patched chunk (GLSL ignores it), so a second call knows the text is already rolled. */
const ROLLED_MARK = '// point lights: a loop, not one copy per light (src/pointLightLoop.ts)';
