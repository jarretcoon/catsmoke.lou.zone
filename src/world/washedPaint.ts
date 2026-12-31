// The one shader of its own that the far batches (src/streaming/farBatch.ts) can stand in for: the paint of src/districts/heroLinqKit.ts, whose glow after dark
// has either a colour of its own (0) or that of the wall it falls on (1). Whoever makes such a material says so here.
import type * as THREE from 'three';

const known = new WeakMap<THREE.Material, { wash: 0 | 1; by: unknown; key: unknown }>();

/** Once `m` has its shader. */
export function knowWash(m: THREE.Material, wash: 0 | 1): void {
  known.set(m, { wash, by: m.onBeforeCompile, key: m.customProgramCacheKey });
}

/** Null when that is not its shader, or not only that one: something was added to it later. */
export function washOf(m: THREE.Material): 0 | 1 | null {
  const k = known.get(m);
  return k && k.by === m.onBeforeCompile && k.key === m.customProgramCacheKey ? k.wash : null;
}
