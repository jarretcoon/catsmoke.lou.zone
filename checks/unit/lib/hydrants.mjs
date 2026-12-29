// The fire hydrants of districts built headless (districts-headless.mjs), and what solid thing one of them stands in.
const R = 0.25;

/** Every hydrant (world metres) of the street districts among `built`. */
export function hydrantsOf(built) {
  const { THREE } = built;
  const [m, p] = [new THREE.Matrix4(), new THREE.Vector3()];
  const out = [];
  for (const b of built.builders.values()) {
    b.mount.updateMatrixWorld(true);
    b.mount.traverse((o) => {
      if (o.name !== 'hydrants') return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
        out.push([p.x, p.y, p.z]);
      }
    });
  }
  return out;
}

/** [hydrant, the box it stands in, whose that is], of the solids in `built` (a Map of a district's id to its colliders). With `near`: every box that comes so close (metres). */
export function inSomething(hydrants, built, near = 0) {
  const cells = new Map();
  for (const h of hydrants) {
    const k = `${Math.floor(h[0] / 20)},${Math.floor(h[2] / 20)}`;
    if (cells.has(k)) cells.get(k).push(h);
    else cells.set(k, [h]);
  }
  const found = new Map();
  const every = [];
  const reach = R + near;
  for (const [id, list] of built) for (const c of list) for (let i = Math.floor((c.minX - 1 - near) / 20); i <= Math.floor((c.maxX + 1 + near) / 20); i++) for (let j = Math.floor((c.minZ - 1 - near) / 20); j <= Math.floor((c.maxZ + 1 + near) / 20); j++) for (const h of cells.get(`${i},${j}`) ?? []) {
    if ((!near && found.has(h)) || h[0] + reach <= c.minX || h[0] - reach >= c.maxX || h[2] + reach <= c.minZ || h[2] - reach >= c.maxZ || c.topY < h[1] + 0.2 || c.minY > h[1] + 0.8) continue;
    // (its own box)
    if (Math.abs((c.minX + c.maxX) / 2 - h[0]) < 0.02 && Math.abs((c.minZ + c.maxZ) / 2 - h[2]) < 0.02) continue;
    if (near) every.push([h, c, id]);
    else found.set(h, [h, c, id]);
  }
  return near ? every : [...found.values()];
}
