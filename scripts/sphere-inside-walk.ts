// Walks the whole inside of the true-size Sphere (src/world/sphere/inside/plan.ts) with the cat's own `moveCat`, and fails when there is any spot Lou can
// get to and not get back to the street from. No browser: `bun scripts/sphere-inside-walk.ts`.
//
// It floods from the plaza in front of the Main Entry: from every spot he can stand on he walks, and jumps, in sixteen directions, with the same colliders the
// game keeps under him (field.ts). Then it floods backwards from the plaza over the moves it found. What was reached and does not lead back is a pocket.
import { moveCat } from '../src/catPhysics.ts';
import { CELL } from '../src/world/sphere/inside/field.ts';
import type { Box } from '../src/world/sphere/inside/field.ts';
import { LENGTHS, STAIRS, along, bridgeSpans } from '../src/world/sphere/bridgePlan.ts';
import { DOORS, FRONT, STANDS, WALL_OUT, Y, spansAt, toTS } from '../src/world/sphere/inside/plan.ts';

const GRID = Number(process.argv.find((a) => a.startsWith('--grid='))?.slice(7) ?? 0.5);
const RIM = WALL_OUT + 1.2;
const DT = 1 / 40;

type Spot = { x: number; y: number; z: number };
const spots: Spot[] = [];
const back: number[][] = [];
const seen = new Map<string, number>();
const key = (p: Spot): string => `${Math.round(p.x / GRID)},${Math.round(p.z / GRID)},${Math.round(p.y / 0.3)}`;
const add = (p: Spot, queue: number[]): number => {
  const k = key(p);
  const had = seen.get(k);
  if (had !== undefined) return had;
  const i = spots.length;
  spots.push(p);
  back.push([]);
  seen.set(k, i);
  queue.push(i);
  return i;
};

/** The same cells as the game's (field.ts), each kept once it has been asked for. */
const N = Math.ceil((LENGTHS[LENGTHS.length - 1] + RIM + 9) / CELL);
const cells = new Array<Box[] | undefined>((2 * N) ** 2);
const cell = (i: number, j: number): Box[] =>
  (cells[(i + N) * 2 * N + j + N] ??= [...spansAt(...toTS((i + 0.5) * CELL, (j + 0.5) * CELL)), ...bridgeSpans((i + 0.5) * CELL, (j + 0.5) * CELL)].map(([minY, topY, isWall]) => ({ minX: i * CELL, maxX: (i + 1) * CELL, minZ: j * CELL, maxZ: (j + 1) * CELL, minY, topY, isWall })));
const cols: Box[] = [];
const near = (p: Spot): void => {
  cols.length = 0;
  for (let i = Math.floor((p.x - 0.5) / CELL); i <= Math.floor((p.x + 0.5) / CELL); i++)
    for (let j = Math.floor((p.z - 0.5) / CELL); j <= Math.floor((p.z + 0.5) / CELL); j++) for (const b of cell(i, j)) if (b.topY > p.y - 1.5 && b.minY < p.y + 3) cols.push(b);
};
/** Moves until he has gone about a cell (or a jump is over), and stands. Null when he left the building or never landed. */
function go(from: Spot, dx: number, dz: number, jump: boolean): Spot | null {
  const p = { ...from };
  const v = { x: 0, y: jump ? 7.4 : 0, z: 0 };
  let gone = 0;
  for (let i = 0; i < 400; i++) {
    const run = jump ? 7 : gone < GRID * 1.05 ? 5.2 : 0;
    v.x = dx * run;
    v.z = dz * run;
    near(p);
    const x = p.x;
    const z = p.z;
    const floor = moveCat(p, v, DT, cols);
    gone += Math.hypot(p.x - x, p.z - z);
    if (p.y <= floor && v.y <= 0) {
      p.y = floor;
      v.y = 0;
      if (jump || run === 0 || i > 12) return p;
    } else v.y -= 18.5 * DT;
  }
  return null;
}

const queue: number[] = [];
const d = DOORS[1];
const start = add({ x: Math.cos(FRONT + d.phi) * RIM, y: 0, z: Math.sin(FRONT + d.phi) * RIM }, queue);
const street = new Set<number>([start]);
const t0 = Date.now();
let lost = 0;
for (let q = 0; q < queue.length; q++) {
  const i = queue[q];
  const from = spots[i];
  if (Math.hypot(from.x, from.z) >= RIM && from.y < 0.3) {
    street.add(i);
    if (i !== start) continue;
  }
  for (let a = 0; a < 16; a++) {
    const dx = Math.cos((a / 8) * Math.PI);
    const dz = Math.sin((a / 8) * Math.PI);
    for (const jump of a % 2 ? [false] : [false, true]) {
      const to = go(from, dx, dz, jump);
      if (!to) {
        lost++;
        continue;
      }
      if (Math.hypot(to.x - from.x, to.z - from.z) + Math.abs(to.y - from.y) < 0.05) continue;
      const j = add(to, queue);
      if (j !== i) back[j].push(i);
    }
  }
}
// back from the street
const home = new Uint8Array(spots.length);
const stack = [...street];
for (const i of stack) home[i] = 1;
while (stack.length) {
  const i = stack.pop()!;
  for (const j of back[i]) if (!home[j]) {
    home[j] = 1;
    stack.push(j);
  }
}
const pockets = spots.filter((_, i) => !home[i]);
const level = (y: number): string => (y < 3 ? 'plaza' : y < 9 ? 'atrium' : y < 16 ? 'suites' : y < 23 ? 'fourth' : y < 30 ? 'upper suites' : y < 37 ? 'sixth' : 'seventh');
const tally: Record<string, number> = {};
for (const p of spots) {
  const [t, s] = toTS(p.x, p.z);
  const r = Math.hypot(t, s);
  const bowl = r < 46;
  tally[`${bowl ? 'bowl' : 'front'} ${level(p.y)}`] = (tally[`${bowl ? 'bowl' : 'front'} ${level(p.y)}`] ?? 0) + 1;
}
console.log(`${spots.length.toLocaleString('en-US')} spots in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${street.size} on the street, ${lost} moves that never landed`);
console.log(Object.entries(tally).map(([k, n]) => `${k}: ${n}`).join(', '));
const problems: string[] = [];
if (lost) problems.push(`${lost} moves never landed`);
for (const p of pockets.slice(0, 20)) {
  const [t, s] = toTS(p.x, p.z);
  problems.push(`no way back from t ${t.toFixed(1)} s ${s.toFixed(1)} y ${p.y.toFixed(2)} (r ${Math.hypot(t, s).toFixed(1)}, phi ${((Math.atan2(t, s) * 180) / Math.PI).toFixed(1)})`);
}
if (pockets.length > 20) problems.push(`and ${pockets.length - 20} more`);
// every floor and every stand has to be there
const reach = (y: number, test: (t: number, s: number) => boolean): boolean => spots.some((p) => Math.abs(p.y - y) < 0.3 && test(...toTS(p.x, p.z)));
for (const [name, y] of Object.entries({ lobby: Y.l1, atrium: Y.l2, 'fourth floor': Y.l4, 'sixth floor': Y.l6, 'seventh floor': Y.l7 }))
  for (const side of [-1, 1]) if (!reach(y, (t, s) => Math.hypot(t, s) > 58 && Math.sign(t) === side)) problems.push(`the ${name} is not reached on the ${side < 0 ? 'west' : 'east'} side`);
for (const st of STANDS)
  for (const k of [0, st.portal, st.rows - 1]) if (!reach(st.y0 + k * st.rise, (t, s) => Math.abs(Math.hypot(t, s) - st.r0 - (k + 0.5) * st.depth) < st.depth)) problems.push(`stand ${st.tier}, row ${k + 1} is not reached`);
const onBridge = (test: (u: number, v: number, y: number) => boolean): boolean => spots.some((p) => test(...along(p.x, p.z), p.y));
if (!onBridge((u, v, y) => u < 3 && Math.abs(v) < 3 && y > 8.5)) problems.push('the west end of the footbridge is not reached');
STAIRS.forEach((s, i) => onBridge((u, v, y) => Math.abs(u - s.u - s.dir * 12) < 1.5 && v * s.side > 3.7 && Math.abs(v) < 6 && y > 0.5 && y < 3.2) || problems.push(`the foot of the footbridge's stair ${i + 1} is not reached`));
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Every spot he can get to leads back to the street.');
