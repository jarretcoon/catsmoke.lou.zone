// Where the green signs of a stretch of freeway stand (scripts/freeway-signs.mjs has what they say, from the exits as the map has them): the big boards hang over the right lanes from a post
// on the shoulder's far side, the small ones stand beside the road, and an exit's own number in the fork. Pure: it runs with the rest of a block's plan (roadPlan.ts), exitSigns.ts draws it.
import DATA from '../../data/street/freeway-signs.json' with { type: 'json' };
import type { ChunkWay } from '../world/roadGen.ts';
import { SHOULDER_IN_M, SHOULDER_OUT_M } from '../world/roadgen/consts.ts';
import { heightsOf, primOf } from '../world/roadgen/network.ts';
import type { Net } from '../world/roadgen/network.ts';
import { specsOf } from '../world/roadgen/section.ts';
import * as R from '../world/realScale.ts';
import type { StripTile } from './stripTiles.ts';

export type GuideKind = 'board' | 'at' | 'gore' | 'shield' | 'speed';
const KINDS: readonly GuideKind[] = ['board', 'at', 'gore', 'shield', 'speed'];
type Row = [x: number, z: number, way: number, kind: number, no: string, lines: string[], refs: string[], tail?: string];
export const ROWS = DATA.signs as unknown as readonly Row[];

export interface GuideSign {
  kind: GuideKind;
  /** The post's foot, from the block's middle, and the height of the ground there. */
  x: number;
  y: number;
  z: number;
  /** The way the traffic comes: the sign faces against it. */
  d: [number, number];
  /** The picture's middle: how far from the post, to the drivers' left, and its height. */
  out: number;
  at: number;
  /** The exit's number, the places, the roads, and how far it is. */
  no: string;
  lines: string[];
  refs: string[];
  tail: string;
}
/** A big board with its number on top, and the clear height under it (17 ft 6 in is the state's least). */
export const BOARD = { w: 6.4, h: 4, clear: 5.6 } as const;
export const SMALL = { w: 1.5, h: 1.9, clear: 2.1 } as const;

/** How wide a road's lanes are together, as it is drawn. */
const widthOfRoad = (w: ChunkWay, net: Net): number => specsOf(w, primOf(w, net), net)[0]?.width ?? 0;

const near = (w: ChunkWay, x: number, z: number): { p: [number, number]; d: [number, number]; seg: number; f: number; far: number } | null => {
  let best: ReturnType<typeof near> = null;
  for (let i = 1; i < w.pts.length; i++) {
    const [[ax, az], [bx, bz]] = [w.pts[i - 1], w.pts[i]];
    const len = Math.hypot(bx - ax, bz - az);
    if (!len) continue;
    const f = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (len * len)));
    const p: [number, number] = [ax + (bx - ax) * f, az + (bz - az) * f];
    const far = Math.hypot(p[0] - x, p[1] - z);
    if (!best || far < best.far) best = { p, d: [(bx - ax) / len, (bz - az) / len], seg: i - 1, f, far };
  }
  return best;
};

/** `clear(x, z, room)`: whether a post may stand there, world metres. */
export function guideSigns(net: Net, tile: StripTile, clear: (x: number, z: number, room: number) => boolean): GuideSign[] {
  const cx = (tile.x0 + tile.x1) / 2, cz = (tile.z0 + tile.z1) / 2;
  const out: GuideSign[] = [];
  for (const [sx, sz, id, k, no, lines, refs, tail = ''] of ROWS) {
    if (sx < tile.x0 || sx >= tile.x1 || sz < tile.z0 || sz >= tile.z1) continue;
    const way = net.byId.get(id);
    const at = way && near(way, sx, sz);
    if (!way || !at) continue;
    const kind = KINDS[k];
    const half = widthOfRoad(way, net) / 2;
    const hs = heightsOf(net, way);
    const road = R.y(at.p[0], at.p[1]) + hs[at.seg] + (hs[at.seg + 1] - hs[at.seg]) * at.f;
    const right: [number, number] = [-at.d[1], at.d[0]];
    const put = (x: number, z: number, d: [number, number], over: number, high: number): void => {
      // beside a road on the ground a sign stands on the same ground; beside a bridge, on what is under it
      out.push({ kind, x: x - cx, z: z - cz, y: R.y(x, z), d, out: over, at: high, no, lines, refs, tail });
    };
    if (kind === 'gore') {
      // in the fork, as soon as there is room between the freeway and its ramp
      const main = [...(net.nodeWays.get(way.nodes[0]) ?? [])].map((i) => net.byId.get(i)).find((w) => w && w.id !== id && /^(motorway|trunk)$/.test(w.cls) && w.nodes[0] === way.nodes[0]);
      if (!main) continue;
      const wide = widthOfRoad(main, net) / 2;
      let gone = 0;
      for (let i = 1; i < way.pts.length && gone < 220; i++) {
        const [[ax, az], [bx, bz]] = [way.pts[i - 1], way.pts[i]];
        const len = Math.hypot(bx - ax, bz - az);
        let stood = false;
        for (let q = 0; q < len && !stood; q += 4) {
          const [x, z] = [ax + ((bx - ax) * q) / len, az + ((bz - az) * q) / len];
          const m = near(main, x, z);
          if (!m || m.far - half - wide < 2.4) continue;
          const [ux, uz] = [(m.p[0] - x) / m.far, (m.p[1] - z) / m.far];
          const mid = half + (m.far - half - wide) / 2;
          const [px, pz] = [x + ux * mid, z + uz * mid];
          if (px < tile.x0 || px >= tile.x1 || pz < tile.z0 || pz >= tile.z1 || !clear(px, pz, 0.5)) continue;
          if (Math.abs(hs[i] ?? 0) > 0.8) return out; // (on a bridge there is no ground in the fork)
          put(px, pz, m.d, 0, R.y(px, pz) + SMALL.clear + SMALL.h / 2);
          stood = true;
        }
        if (stood) break;
        gone += len;
      }
      continue;
    }
    if (kind === 'shield' || kind === 'speed') {
      if (road - R.y(at.p[0], at.p[1]) > 1) continue;
      for (let o = half + SHOULDER_OUT_M + 1.2; o < half + SHOULDER_OUT_M + 9; o += 0.8) {
        const [x, z] = [at.p[0] + right[0] * o, at.p[1] + right[1] * o];
        if (!clear(x, z, 0.6)) continue;
        put(x, z, at.d, 0, R.y(x, z) + SMALL.clear + SMALL.h / 2);
        break;
      }
      continue;
    }
    // over the right lanes, its right edge over the shoulder's line; on a one-lane way over the middle
    const over = half * 2 > BOARD.w + 0.6 ? half - BOARD.w / 2 + 0.4 : 0; // the picture's middle, right of the road's
    const high = road + BOARD.clear + BOARD.h / 2;
    const feet = [...Array(12).keys()].map((i) => half + SHOULDER_OUT_M + 0.9 + i * 0.7).concat([...Array(8).keys()].map((i) => -(half + SHOULDER_IN_M + 0.9 + i * 0.6)));
    for (const o of feet) {
      if (Math.abs(o - over) > 19) continue;
      const [x, z] = [at.p[0] + right[0] * o, at.p[1] + right[1] * o];
      if (!clear(x, z, 0.7)) continue;
      put(x, z, at.d, o - over, high);
      break;
    }
  }
  return out;
}
