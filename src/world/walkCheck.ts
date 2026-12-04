import type { moveCat as MoveCat } from '../catPhysics';
import type { PlatformBox } from './builder';

/**
 * Walkability check: finds the places in a district where Lou can stand but can never get out of
 * (and the places he could get into by jumping or falling, that have no way back to the street).
 *
 * It flood-fills over the game's real colliders using the cat's own movement function (src/catPhysics.ts `moveCat`,
 * passed in): a node is a spot he can stand on (a grid cell centre at one floor height); the moves from a node are
 * walking in 16 directions and jumping in 8 directions at 4 speeds, each simulated at 60 Hz exactly as the game does.
 * A spot "escapes" when some chain of moves reaches open street (ground height, farther than `rexit` from the
 * district's centre) or leaves the modelled disc. Everything that cannot is a pocket.
 *
 * The Game check runs it on the Sphere after the world has loaded (`window.__game.walkCheck()`, scripts/check.mjs),
 * so a collider change that boxes Lou in fails the pull request. Pure TypeScript, no three.js, no DOM: it also runs in
 * Node (`node --experimental-strip-types`, see notes in scripts/walk-check.mjs).
 */

export interface WalkOptions {
  /** District centre and radius of the modelled disc (m). */
  cx: number;
  cz: number;
  rmax?: number;
  /** Open street starts this far from the centre (m). */
  rexit?: number;
  /** Cell size (m). 0.5 is quick (a few seconds); 0.25 finds narrower gaps. */
  grid?: number;
  /** How many entry moves to list per pocket (default 24). */
  maxWays?: number;
}

export interface WalkPocket {
  cells: number;
  areaM2: number;
  /** Bounds relative to the centre. */
  x: [number, number];
  z: [number, number];
  y: [number, number];
  /** Cells of it that can be reached from open street (jump or fall in): a trap rather than a sealed void. */
  enterable: number;
  /** One cell to go and look at, in world coordinates. */
  sample: [number, number, number];
  /** A few of the moves from open street into it (fall or jump): where to put a rail or a stair. [fromX, fromY, fromZ, toX, toY, toZ], world coordinates. */
  ways: Array<[number, number, number, number, number, number]>;
}

export interface WalkReport {
  grid: number;
  nodes: number;
  reachableFromStreet: number;
  pockets: WalkPocket[];
  /** Moves that the cat physics answered with a sudden shove of more than 0.2 m (a head in a box he overlaps): not moves a player can make, left out. 0 is what we want. */
  glitches: number;
  seconds: number;
}

const GRAV = 18.5;
const JUMP = 7.4;
const DT = 1 / 60;

interface Node {
  x: number;
  y: number;
  z: number;
  ix: number;
  iz: number;
  lv: number;
}

export function walkCheck(boxes: readonly PlatformBox[], moveCat: typeof MoveCat, opt: WalkOptions): WalkReport {
  const t0 = Date.now();
  const G = opt.grid ?? 0.5;
  const RMAX = opt.rmax ?? 40;
  const REXIT = opt.rexit ?? 32;
  const CX = opt.cx;
  const CZ = opt.cz;
  const R = 0.28;

  // Only the boxes near the disc matter; bucket them (4 m cells, each box listed in every bucket within 0.7 m of it).
  const BS = 4;
  const bk = (i: number, j: number) => (i + 5000) * 10000 + (j + 5000);
  const buckets = new Map<number, PlatformBox[]>();
  for (const b of boxes) {
    if (b.maxX < CX - RMAX - 2 || b.minX > CX + RMAX + 2 || b.maxZ < CZ - RMAX - 2 || b.minZ > CZ + RMAX + 2) continue;
    const i0 = Math.floor((b.minX - 0.7) / BS);
    const i1 = Math.floor((b.maxX + 0.7) / BS);
    const j0 = Math.floor((b.minZ - 0.7) / BS);
    const j1 = Math.floor((b.maxZ + 0.7) / BS);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const k = bk(i, j);
        let l = buckets.get(k);
        if (!l) buckets.set(k, (l = []));
        l.push(b);
      }
    }
  }
  const EMPTY: PlatformBox[] = [];
  const at = (x: number, z: number) => buckets.get(bk(Math.floor(x / BS), Math.floor(z / BS))) ?? EMPTY;
  const ov = (x: number, z: number, r: number, b: PlatformBox) => x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ;

  // Floor heights that exist: street level and the top of every box he can stand on.
  const lvMap = new Map<number, number>();
  const levels: number[] = [];
  const lvOf = (y: number) => {
    const k = Math.round(y * 100000);
    let i = lvMap.get(k);
    if (i === undefined) {
      i = levels.length;
      levels.push(k / 100000);
      lvMap.set(k, i);
    }
    return i;
  };
  lvOf(0);
  for (const l of buckets.values()) for (const b of l) if (!b.isWall) lvOf(b.topY);
  const NL = levels.length;

  const blockedAt = (x: number, y: number, z: number, list: readonly PlatformBox[]) => {
    for (const b of list) {
      if (y + 0.65 <= b.minY || b.minY > y + 3) continue;
      if (!ov(x, z, R, b)) continue;
      const canStep = b.topY <= y + 0.56 && !b.isWall;
      if (!canStep && y < b.topY - 0.05) return true;
    }
    return false;
  };
  const floorAt = (x: number, y: number, z: number, list: readonly PlatformBox[]) => {
    let f = 0;
    for (const b of list) if (!b.isWall && ov(x, z, R * 0.85, b) && y >= b.topY - 0.58 && b.topY > f) f = b.topY;
    return f;
  };

  // ---- nodes: every cell centre inside the disc, at every floor height he can stand still at
  const nodeId = new Map<number, number>();
  const nodes: Node[] = [];
  const ci = (v: number) => Math.round(v / G);
  const key = (ix: number, iz: number, lv: number) => ((ix + 3000) * 6000 + (iz + 3000)) * NL + lv;
  for (let ix = ci(CX - RMAX); ix <= ci(CX + RMAX); ix++) {
    for (let iz = ci(CZ - RMAX); iz <= ci(CZ + RMAX); iz++) {
      const x = ix * G;
      const z = iz * G;
      if (Math.hypot(x - CX, z - CZ) > RMAX) continue;
      const list = at(x, z);
      const cand = new Set<number>([0]);
      for (const b of list) if (!b.isWall && ov(x, z, R * 0.85, b)) cand.add(lvOf(b.topY));
      for (const lv of cand) {
        const y = levels[lv];
        if (blockedAt(x, y, z, list)) continue;
        if (Math.abs(floorAt(x, y, z, list) - y) > 1e-4) continue;
        nodeId.set(key(ix, iz, lv), nodes.length);
        nodes.push({ x, y, z, ix, iz, lv });
      }
    }
  }
  const N = nodes.length;
  const findNode = (x: number, z: number, lv: number) => {
    const ix = ci(x);
    const iz = ci(z);
    for (let dx = 0; dx <= 2; dx++) {
      for (let dz = 0; dz <= 2; dz++) {
        const sx = dx === 2 ? -1 : dx;
        const sz = dz === 2 ? -1 : dz;
        const id = nodeId.get(key(ix + sx, iz + sz, lv));
        if (id !== undefined) return id;
      }
    }
    return -1;
  };

  // ---- one simulated action: walk/jump from a node until he lands somewhere new
  let glitches = 0;
  const pos = { x: 0, y: 0, z: 0 };
  const vel = { x: 0, y: 0, z: 0 };
  // result: -1 nothing, -2 left the disc, >=0 landing node, -3 glitch (shoved a long way: not a move a player can make)
  const run = (nd: Node, dx: number, dz: number, speed: number, jump: boolean, walk: boolean): number => {
    pos.x = nd.x;
    pos.y = nd.y;
    pos.z = nd.z;
    vel.x = 0;
    vel.y = jump ? JUMP : 0;
    vel.z = 0;
    for (let t = 0; t < (walk ? 150 : 220); t++) {
      vel.x = dx * speed;
      vel.z = dz * speed;
      vel.y -= GRAV * DT;
      const px = pos.x;
      const pz = pos.z;
      const floorY = moveCat(pos, vel, DT, at(pos.x, pos.z));
      if (Math.hypot(pos.x - px, pos.z - pz) > speed * DT + 0.2) {
        glitches++;
        return -3;
      }
      let grounded = false;
      if (pos.y <= floorY) {
        pos.y = floorY;
        vel.y = 0;
        grounded = true;
      }
      if (Math.hypot(pos.x - CX, pos.z - CZ) > RMAX) return -2;
      if (grounded) {
        const lv = lvOf(pos.y);
        if (!walk || ci(pos.x) !== nd.ix || ci(pos.z) !== nd.iz || lv !== nd.lv) return findNode(pos.x, pos.z, lv);
      }
    }
    return -1;
  };

  const DIR16: Array<[number, number]> = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)]);
  const DIR8: Array<[number, number]> = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
  const out: Int32Array[] = new Array(N);
  const leaves = new Uint8Array(N);
  for (let n = 0; n < N; n++) {
    const nd = nodes[n];
    const set = new Set<number>();
    const take = (r: number) => {
      if (r === -2) leaves[n] = 1;
      else if (r >= 0 && r !== n) set.add(r);
    };
    for (const [dx, dz] of DIR16) take(run(nd, dx, dz, 5.2, false, true));
    take(run(nd, 0, 0, 0, true, false)); // straight up and down
    for (const sp of [3, 5.2, 9]) for (const [dx, dz] of DIR8) take(run(nd, dx, dz, sp, true, false));
    out[n] = Int32Array.from(set);
  }

  // ---- who can get to the street, and who can be got to from it
  const rev: number[][] = Array.from({ length: N }, () => []);
  for (let n = 0; n < N; n++) for (const m of out[n]) rev[m].push(n);
  const isStreet = (nd: Node) => nd.y === 0 && Math.hypot(nd.x - CX, nd.z - CZ) > REXIT;
  const escapes = new Uint8Array(N);
  const q: number[] = [];
  for (let n = 0; n < N; n++) if (leaves[n] || isStreet(nodes[n])) { escapes[n] = 1; q.push(n); }
  for (let h = 0; h < q.length; h++) for (const m of rev[q[h]]) if (!escapes[m]) { escapes[m] = 1; q.push(m); }
  const fromStreet = new Uint8Array(N);
  const q2: number[] = [];
  for (let n = 0; n < N; n++) if (isStreet(nodes[n])) { fromStreet[n] = 1; q2.push(n); }
  for (let h = 0; h < q2.length; h++) for (const m of out[q2[h]]) if (!fromStreet[m]) { fromStreet[m] = 1; q2.push(m); }

  // ---- group the pocket cells that touch each other
  const pocketNodes: number[] = [];
  for (let n = 0; n < N; n++) if (!escapes[n]) pocketNodes.push(n);
  const parent = new Map<number, number>(pocketNodes.map((n) => [n, n]));
  const find = (a: number): number => {
    while (parent.get(a) !== a) {
      parent.set(a, parent.get(parent.get(a)!)!);
      a = parent.get(a)!;
    }
    return a;
  };
  for (const n of pocketNodes) for (const m of out[n]) if (parent.has(m)) parent.set(find(n), find(m));
  const groups = new Map<number, number[]>();
  for (const n of pocketNodes) {
    const r = find(n);
    let g = groups.get(r);
    if (!g) groups.set(r, (g = []));
    g.push(n);
  }
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const pockets: WalkPocket[] = [...groups.values()]
    .map((ns) => {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9, enter = 0;
      for (const n of ns) {
        const d = nodes[n];
        x0 = Math.min(x0, d.x); x1 = Math.max(x1, d.x);
        z0 = Math.min(z0, d.z); z1 = Math.max(z1, d.z);
        y0 = Math.min(y0, d.y); y1 = Math.max(y1, d.y);
        if (fromStreet[n]) enter++;
      }
      const s = nodes[ns[0]];
      const inside = new Set(ns);
      const ways: WalkPocket['ways'] = [];
      for (const n of ns) {
        for (const m of rev[n]) {
          if (inside.has(m) || !fromStreet[m] || ways.length >= (opt.maxWays ?? 24)) continue;
          const a = nodes[m];
          ways.push([a.x, a.y, a.z, nodes[n].x, nodes[n].y, nodes[n].z]);
        }
      }
      return { cells: ns.length, areaM2: r2(ns.length * G * G), x: [r2(x0 - CX), r2(x1 - CX)] as [number, number], z: [r2(z0 - CZ), r2(z1 - CZ)] as [number, number], y: [r2(y0), r2(y1)] as [number, number], enterable: enter, sample: [s.x, s.y, s.z] as [number, number, number], ways };
    })
    .sort((a, b) => b.cells - a.cells);
  return { grid: G, nodes: N, reachableFromStreet: q2.length, pockets, glitches, seconds: (Date.now() - t0) / 1000 };
}
