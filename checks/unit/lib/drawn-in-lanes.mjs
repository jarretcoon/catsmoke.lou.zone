// What districts DREW inside the traffic lanes: every triangle that reaches into a car's room (0.4 to 1.5 m over the road, within `half` of a
// lane's middle). The districts' own road surfaces (userData.road) are the road, and not counted.
const CELL = 16;

/** The part of a polygon where f is not negative. */
function keep(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const fa = f(a);
    const fb = f(b);
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) out.push(a.map((v, k) => v + ((b[k] - v) * fa) / (fa - fb)));
  }
  return out;
}

function grid(lanes, widest) {
  const cells = new Map();
  for (const l of lanes) {
    const half = l.half ?? widest;
    for (let i = 0; i + 3 < l.points.length; i += 2) {
      const [ax, az, bx, bz] = l.points.slice(i, i + 4);
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-3) continue;
      const s = { ax, az, ux: (bx - ax) / len, uz: (bz - az) / len, len, y: l.y, id: l.id, half };
      for (let x = Math.floor((Math.min(ax, bx) - half) / CELL); x <= Math.floor((Math.max(ax, bx) + half) / CELL); x++) {
        for (let z = Math.floor((Math.min(az, bz) - half) / CELL); z <= Math.floor((Math.max(az, bz) + half) / CELL); z++) {
          const key = `${x},${z}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(s);
        }
      }
    }
  }
  return cells;
}

/** The part of `tri` that is in `s`'s room, or null. */
function within(tri, s, low) {
  const half = s.half;
  const along = (v) => (v[0] - s.ax) * s.ux + (v[2] - s.az) * s.uz;
  const across = (v) => (v[2] - s.az) * s.ux - (v[0] - s.ax) * s.uz;
  let p = tri;
  for (const f of [(v) => v[1] - (s.y + low), (v) => s.y + 1.5 - v[1], along, (v) => s.len - along(v), (v) => half - across(v), (v) => half + across(v)]) {
    p = keep(p, f);
    if (p.length < 3) return null;
  }
  return p;
}

/** Whether a triangle stands up: a wall's or a post's, not paving's. */
function upright([a, b, c]) {
  const u = b.map((v, k) => v - a[k]);
  const w = c.map((v, k) => v - a[k]);
  const y = u[2] * w[0] - u[0] * w[2];
  return Math.abs(y) < 0.5 * Math.hypot(u[1] * w[2] - u[2] * w[1], y, u[0] * w[1] - u[1] * w[0]);
}

/**
 * By district id: the places (`x,z (lane)`) where something is drawn in a lane, from `low` metres over the road up. `standing` counts only what
 * stands up, on roads on the ground: asked for with a `low` under a kerb's height, where paving is no fault. A lane may have a `half` of its own; `each` gets
 * every part itself, a polygon in world metres.
 */
export function drawnInLanes(districts, lanes, half, { low = 0.4, standing = false, each = null } = {}) {
  const { THREE, builders } = districts;
  const cells = grid(lanes, half);
  const found = new Map();
  const v = new THREE.Vector3();
  for (const [id, b] of builders) {
    b.mount.updateMatrixWorld(true);
    b.mount.traverse((o) => {
      if (!o.isMesh || o.userData.road || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position;
      const idx = o.geometry.index;
      const n = idx ? idx.count : pos.count;
      const places = o.isInstancedMesh ? Array.from({ length: o.count }, (_, i) => { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); return m.premultiply(o.matrixWorld); }) : [o.matrixWorld];
      for (const m of places) {
        if (m.determinant() === 0) continue; // an instance taken out
        for (let t = 0; t + 2 < n; t += 3) {
          const tri = [0, 1, 2].map((k) => v.fromBufferAttribute(pos, idx ? idx.getX(t + k) : t + k).applyMatrix4(m).toArray());
          const ys = tri.map((p) => p[1]);
          if (Math.max(...ys) < low || Math.min(...ys) > 3 || (standing && !upright(tri))) continue;
          const xs = tri.map((p) => p[0]);
          const zs = tri.map((p) => p[2]);
          const tried = new Set();
          for (let x = Math.floor(Math.min(...xs) / CELL); x <= Math.floor(Math.max(...xs) / CELL); x++) {
            for (let z = Math.floor(Math.min(...zs) / CELL); z <= Math.floor(Math.max(...zs) / CELL); z++) {
              for (const s of cells.get(`${x},${z}`) ?? []) {
                if (tried.has(s)) continue;
                tried.add(s);
                if (standing && Math.abs(s.y) >= 1) continue;
                const part = within(tri, s, low);
                if (!part) continue;
                each?.(part, id);
                const at = [part.reduce((a, q) => a + q[0], 0) / part.length, part.reduce((a, q) => a + q[2], 0) / part.length];
                if (!found.has(id)) found.set(id, new Set());
                found.get(id).add(`${at[0].toFixed(0)},${at[1].toFixed(0)} (${s.id})`);
              }
            }
          }
        }
      }
    });
  }
  return found;
}
