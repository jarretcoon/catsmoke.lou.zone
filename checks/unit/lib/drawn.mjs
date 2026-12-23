// Walks over everything districts draw, not only what they make solid: palms, lamps and signs often have a low solid foot and a wide top.
// `out` comes from solidsOf() in districts-headless.mjs. The buildings are as built: openings (src/gameplay/openings.ts) are not cut yet.

/** Calls `visit` with a point every `every` metres or less on each triangle that touches `box` (world metres), copies of instanced meshes included. `skip(x0, x1, z0, z1)`: whether nothing in there matters. */
export function eachDrawnPoint(out, box, visit, every = 0.3, skip = () => false) {
  const { THREE } = out;
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  const m = new THREE.Matrix4();
  const copy = new THREE.Matrix4();
  const sphere = new THREE.Sphere();
  const misses = (lo, hi, a, b) => hi < a || lo > b;
  for (const [id, b] of out.builders) {
    b.mount.updateMatrixWorld(true); // the mount carries the place of the district: from b.root down, it would be read as if it stood at 0, 0
    b.mount.traverse((o) => {
      const pos = o.isMesh && o.geometry.getAttribute('position');
      if (!pos) return;
      const { index } = o.geometry;
      const what = o.name || o.material?.name || o.material?.color?.getHexString() || 'a mesh';
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
        m.copy(o.matrixWorld);
        if (o.isInstancedMesh) {
          o.getMatrixAt(i, copy);
          m.multiply(copy);
        }
        const { center: c, radius: r } = sphere.copy(o.geometry.boundingSphere).applyMatrix4(m);
        if (misses(c.x - r, c.x + r, box.x0, box.x1) || misses(c.z - r, c.z + r, box.z0, box.z1) || misses(c.y - r, c.y + r, box.y0, box.y1) || skip(c.x - r, c.x + r, c.z - r, c.z + r)) continue;
        for (let t = 0; t < (index ? index.count : pos.count); t += 3) {
          // its height first: most of what is drawn is over or under the box
          const e = m.elements;
          let [low, high] = [Infinity, -Infinity];
          for (let k = 0; k < 3; k++) {
            const at = index ? index.getX(t + k) : t + k;
            const y = e[1] * pos.getX(at) + e[5] * pos.getY(at) + e[9] * pos.getZ(at) + e[13];
            low = Math.min(low, y);
            high = Math.max(high, y);
          }
          if (high < box.y0 || low > box.y1) continue;
          for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, index ? index.getX(t + k) : t + k).applyMatrix4(m);
          const [p, q, s] = v;
          if (['x', 'y', 'z'].some((k) => misses(Math.min(p[k], q[k], s[k]), Math.max(p[k], q[k], s[k]), box[`${k}0`], box[`${k}1`]))) continue;
          if (skip(Math.min(p.x, q.x, s.x), Math.max(p.x, q.x, s.x), Math.min(p.z, q.z, s.z), Math.max(p.z, q.z, s.z))) continue;
          const n = Math.max(1, Math.min(300, Math.ceil(Math.max(p.distanceTo(q), q.distanceTo(s), s.distanceTo(p)) / every)));
          for (let g = 0; g <= n; g++) for (let h = 0; h <= n - g; h++) {
            const [w1, w2] = [g / n, h / n];
            const w0 = 1 - w1 - w2;
            const at = { id, what, x: p.x * w0 + q.x * w1 + s.x * w2, y: p.y * w0 + q.y * w1 + s.y * w2, z: p.z * w0 + q.z * w1 + s.z * w2 };
            if (at.x >= box.x0 && at.x <= box.x1 && at.y >= box.y0 && at.y <= box.y1 && at.z >= box.z0 && at.z <= box.z1) visit(at);
          }
        }
      }
    });
  }
}
