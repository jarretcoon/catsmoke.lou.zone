// Has a house a wall wherever its outline says so? From in front of every few metres of the line a look goes in at the height of a person and one floor up: something drawn has
// to stop it, a wall, a porch or a door, before it is `deep` metres past the line (a mapped line often runs round the porches). (Colliders cannot tell: a wall can be solid and not drawn.)
export function gaps(built, hero, ring, { every = 7, heights = [1.6, 5], from = 3, deep = 2.5 } = {}) {
  const { THREE } = built;
  hero.root.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const things = [];
  hero.root.traverse((m) => { if (m.isMesh && !(m.material.transparent && m.material.opacity < 0.5)) things.push(m); });
  const turn = ring.reduce((s, [x, z], i) => { const [p, q] = ring[(i + 1) % ring.length]; return s + x * q - p * z; }, 0) > 0 ? 1 : -1;
  const bare = [];
  ring.forEach(([x0, z0], i) => {
    const [x1, z1] = ring[(i + 1) % ring.length];
    const long = Math.hypot(x1 - x0, z1 - z0);
    if (long < 3) return;
    const out = [((z1 - z0) / long) * turn, (-(x1 - x0) / long) * turn];
    const n = Math.max(1, Math.round(long / every));
    for (let k = 0; k < n; k++) for (const y of heights) {
      const t = (k + 0.5) / n;
      const [x, z] = [x0 + (x1 - x0) * t + out[0] * from, z0 + (z1 - z0) * t + out[1] * from];
      // another part of the same house is built against this side
      if (hero.colliders.some((c) => c.minX < x && c.maxX > x && c.minZ < z && c.maxZ > z && c.minY < y && c.topY > y)) continue;
      ray.set(new THREE.Vector3(x, y, z), new THREE.Vector3(-out[0], 0, -out[1]));
      ray.far = from + deep;
      if (!ray.intersectObjects(things, false).length) bare.push(`${x.toFixed(1)}, ${z.toFixed(1)} at ${y} m`);
    }
  });
  return bare;
}
