// `?map=real`: where the water is, so that Lou and the cars stay out of it. Every mapped pool, pond, fountain and canal (data/osm) and the two hand-made
// ones, in public/realwater.json (scripts/real-map-draw.mjs). The map data is the one owner: a district draws water, it registers nothing, so water
// cannot be left out by a district that forgets, and it holds before that district has loaded. Erasable TypeScript (checks/unit/realwater.test.mjs).

export interface WaterBody {
  /** What the SPLASH message calls it. */
  n: string;
  /** The shore: [x0, z0, x1, z1, ...], closed. */
  r: number[];
  /** Islands, in the same form. */
  h?: number[][];
}

export interface RealWaterData {
  bodies: WaterBody[];
  /** A way over (or under) water, where there is no water to walk into: [x0, z0, x1, z1, half width, lowest y it holds for]. */
  cross: number[][];
}

/** Below this height over water he is in it (the rim of a raised fountain is about 0.8). Higher up he is on a roof or a bridge, or in the air. */
export const WATER_TOP = 1.2;
/** How far outside the shore he, or a car's side, is put. */
const CLEAR = 0.05;
const CELL = 32;

export interface WaterGuard {
  /** The water (x, y, z) is in, or null. */
  at(x: number, y: number, z: number): WaterBody | null;
  /** The nearest dry point at least `clear` metres from the shore. */
  shore(x: number, z: number, clear?: number): [number, number];
  /** How to move a round body of radius `r` at (x, y, z) out of the water, or null when it is not in it. */
  push(x: number, y: number, z: number, r: number): [number, number] | null;
}

function inRing(x: number, z: number, ring: number[]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if (ring[i + 1] > z !== ring[j + 1] > z && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) hit = !hit;
  }
  return hit;
}

/** The closest point of the segment to (x, z). */
function closest(x: number, z: number, ax: number, az: number, bx: number, bz: number): [number, number] {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return [ax + dx * t, az + dz * t];
}

export function createWater(data: RealWaterData): WaterGuard {
  const grid = new Map<string, WaterBody[]>();
  for (const body of data.bodies) {
    let x0 = Infinity;
    let x1 = -Infinity;
    let z0 = Infinity;
    let z1 = -Infinity;
    for (let i = 0; i < body.r.length; i += 2) {
      x0 = Math.min(x0, body.r[i]);
      x1 = Math.max(x1, body.r[i]);
      z0 = Math.min(z0, body.r[i + 1]);
      z1 = Math.max(z1, body.r[i + 1]);
    }
    for (let cx = Math.floor((x0 - 4) / CELL); cx <= Math.floor((x1 + 4) / CELL); cx++) {
      for (let cz = Math.floor((z0 - 4) / CELL); cz <= Math.floor((z1 + 4) / CELL); cz++) {
        const key = `${cx},${cz}`;
        const list = grid.get(key);
        if (list) list.push(body);
        else grid.set(key, [body]);
      }
    }
  }
  const near = (x: number, z: number): WaterBody[] => grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
  const wet = (body: WaterBody, x: number, z: number): boolean => inRing(x, z, body.r) && !body.h?.some((h) => inRing(x, z, h));
  const bodyAt = (x: number, z: number): WaterBody | null => near(x, z).find((b) => wet(b, x, z)) ?? null;
  const crossed = (x: number, y: number, z: number): boolean =>
    data.cross.some(([ax, az, bx, bz, half, minY]) => {
      if (y < minY) return false;
      const [px, pz] = closest(x, z, ax, az, bx, bz);
      return (x - px) ** 2 + (z - pz) ** 2 <= half * half;
    });

  /** The nearest shore point of the bodies round (x, z): [x, z, distance], or null when none is near. */
  function edge(x: number, z: number): [number, number, number] | null {
    let best: [number, number, number] | null = null;
    for (const body of near(x, z)) {
      for (const ring of [body.r, ...(body.h ?? [])]) {
        for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
          const [px, pz] = closest(x, z, ring[j], ring[j + 1], ring[i], ring[i + 1]);
          const d = Math.hypot(px - x, pz - z);
          if (!best || d < best[2]) best = [px, pz, d];
        }
      }
    }
    return best;
  }

  const dryBy = (x: number, z: number, clear: number): boolean => !bodyAt(x, z) && (edge(x, z)?.[2] ?? Infinity) >= clear - 0.01;

  function shore(x: number, z: number, clear = CLEAR): [number, number] {
    let best: [number, number] | null = null;
    let bestD = Infinity;
    const offer = (px: number, pz: number): void => {
      const d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < bestD && dryBy(px, pz, clear)) {
        best = [px, pz];
        bestD = d;
      }
    };
    for (const body of near(x, z)) {
      for (const ring of [body.r, ...(body.h ?? [])]) {
        for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
          const [px, pz] = closest(x, z, ring[j], ring[j + 1], ring[i], ring[i + 1]);
          if ((px - x) ** 2 + (pz - z) ** 2 >= bestD) continue;
          const len = Math.hypot(ring[i] - ring[j], ring[i + 1] - ring[j + 1]) || 1;
          const nx = (ring[i + 1] - ring[j + 1]) / len;
          const nz = -(ring[i] - ring[j]) / len;
          offer(px + nx * clear, pz + nz * clear);
          offer(px - nx * clear, pz - nz * clear);
          // a corner of the shore: the side of the two edges may both be wet, so try all round it
          for (let a = 0; a < 8; a++) offer(ring[i] + Math.cos((a * Math.PI) / 4) * clear * 1.1, ring[i + 1] + Math.sin((a * Math.PI) / 4) * clear * 1.1);
        }
      }
    }
    // water lapping water (a hot tub in a pool): walk outward until there is ground
    for (let r = 0.5; !best && r < 120; r += 0.5) {
      for (let a = 0; a < 32 && !best; a++) offer(x + Math.cos((a * Math.PI) / 16) * r, z + Math.sin((a * Math.PI) / 16) * r);
    }
    return best ?? [x, z];
  }

  const at = (x: number, y: number, z: number): WaterBody | null => {
    if (y >= WATER_TOP || y < -2) return null;
    const body = bodyAt(x, z);
    return body && !crossed(x, y, z) ? body : null;
  };

  return {
    at,
    shore,
    push(x, y, z, r) {
      if (y >= WATER_TOP || y < -2 || crossed(x, y, z)) return null;
      if (bodyAt(x, z)) {
        const [sx, sz] = shore(x, z, r);
        return [sx - x, sz - z];
      }
      const e = edge(x, z);
      if (!e || e[2] >= r || e[2] < 1e-6) return null;
      const k = (r - e[2]) / e[2];
      return [(x - e[0]) * k, (z - e[1]) * k];
    },
  };
}

export async function loadWaterData(url = '/realwater.json'): Promise<RealWaterData> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return (await res.json()) as RealWaterData;
}

export async function loadWater(url?: string): Promise<WaterGuard> {
  return createWater(await loadWaterData(url));
}
