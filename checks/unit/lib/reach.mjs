// Where Lou can get to on foot: a flood over a quarter-metre grid between what is solid, as wide as he is. For the tests that say "he can reach this counter"
// and "nobody walks out through a wall".
const R = 0.3;

/** `solids` as the districts give them; walks from (x, z) inside `box` [x0, x1, z0, z1]. Low things (a rug, a curb under 0.35 m) do not stop him. */
export function reach(solids, x, z, box, step = 0.25) {
  const [x0, x1, z0, z1] = box;
  const nx = Math.ceil((x1 - x0) / step);
  const nz = Math.ceil((z1 - z0) / step);
  const shut = new Uint8Array(nx * nz);
  for (const c of solids) {
    if (c.topY <= 0.35 || c.minY >= 0.8) continue;
    const [i0, i1] = [Math.max(0, Math.ceil((c.minX - R - x0) / step)), Math.min(nx - 1, Math.floor((c.maxX + R - x0) / step))];
    const [j0, j1] = [Math.max(0, Math.ceil((c.minZ - R - z0) / step)), Math.min(nz - 1, Math.floor((c.maxZ + R - z0) / step))];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) shut[j * nx + i] = 1;
  }
  const been = new Uint8Array(nx * nz);
  const todo = [Math.round((z - z0) / step) * nx + Math.round((x - x0) / step)];
  if (shut[todo[0]]) throw new Error(`the walk starts in something solid at ${x}, ${z}`);
  been[todo[0]] = 1;
  while (todo.length) {
    const k = todo.pop();
    const i = k % nx;
    for (const n of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (n >= 0 && n < been.length && !been[n] && !shut[n]) {
      been[n] = 1;
      todo.push(n);
    }
  }
  const cells = [];
  for (let k = 0; k < been.length; k++) if (been[k]) cells.push([x0 + (k % nx) * step, z0 + Math.floor(k / nx) * step]);
  return {
    cells,
    /** How far the nearest place he can stand is from there. */
    from: (px, pz) => cells.reduce((m, [a, c]) => Math.min(m, Math.hypot(a - px, c - pz)), Infinity),
  };
}
