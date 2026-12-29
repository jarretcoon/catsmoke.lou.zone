// A three-masted pirate ship, as the two in Treasure Island's cove: a dark hull with copper bands and scrolls, a carved stern with lit windows, crow's nests,
// rigging with its rope ladders, a bowsprit; red sails with the bull's skull, or bare yards. Built in its own frame: x along the ship (the bow at +x),
// y up from the water, z across. The caller gives the materials: `paint` takes vertex colours, `glass` and `lamp` glow after dark, `sail` has the picture.
import * as THREE from 'three';
import { Kit } from './interiorKit';
import { beamGeo } from './southKit';

export interface ShipLook {
  /** Hull length on deck and greatest breadth, metres. */
  length: number;
  beam: number;
  /** How far the bowsprit reaches past the bow. */
  sprit: number;
  sails: boolean;
}
export interface ShipPaint {
  paint: THREE.Material;
  glass: THREE.Material;
  lamp: THREE.Material;
  sail: THREE.Material;
}

const HULL = 0x24282f, DEEP = 0x1a1c20, COPPER = 0x9a5f36, GOLD = 0xb98a4a, OAK = 0x6d4a2e, DECK = 0x9a7748, SPAR = 0x3a2a1e, ROPE = 0x8c7a5a, BONE = 0xe9e4d6;
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function pirateShip(k: Kit, look: ShipLook, m: ShipPaint): void {
  const { length: L, beam: B } = look;
  /** Along the ship, 0 at the stern to 1 at the bow. */
  const sheer = (t: number): number => 2.7 + 2.5 * smooth((0.32 - t) / 0.2) + 1.2 * smooth((t - 0.72) / 0.14);
  const breadth = (t: number, up: number): number => (B / 2) * (0.74 + 0.26 * smooth(t / 0.35)) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.45) / 0.55), 2.3)), 0.72) * (0.82 + 0.18 * Math.sin(Math.min(1, up * 1.5) * Math.PI * 0.62));
  const along = (t: number, up: number): number => L * (t - 0.5) + 1.5 * Math.pow(up, 1.3) * smooth((t - 0.75) / 0.25) - 1.1 * up * smooth((0.14 - t) / 0.14);
  const at = (t: number, up: number, side: number): THREE.Vector3 => new THREE.Vector3(along(t, up), -0.25 + (sheer(t) + 0.25) * up, side * breadth(t, up));
  const face = (pts: THREE.Vector3[], color: number, mat = m.paint): void => {
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    g.computeVertexNormals();
    k.add(g, mat, color);
  };
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, color: number): void => face([a, b, c, a, c, d], color);
  const line = (a: THREE.Vector3, b: THREE.Vector3, r: number, color: number, seg = 3, rTop = r): void => k.add(beamGeo(a, b, r, seg, rTop), m.paint, color);

  // ---- the hull: bands of planking from the water to the rail
  const N = 20;
  const bands: [number, number, number][] = [[0, 0.2, DEEP], [0.2, 0.4, HULL], [0.4, 0.46, COPPER], [0.46, 0.7, HULL], [0.7, 0.76, COPPER], [0.76, 0.95, OAK], [0.95, 1, GOLD]];
  for (const side of [1, -1]) {
    for (const [u0, u1, color] of bands) {
      for (let i = 0; i < N; i++) {
        const [a, c] = [i / N, (i + 1) / N];
        const [p, q, r, s] = [at(a, u0, side), at(c, u0, side), at(c, u1, side), at(a, u1, side)];
        // the wales stand a hand proud
        if (color === COPPER || color === GOLD) for (const v of [p, q, r, s]) v.z += side * 0.07;
        if (side > 0) quad(p, q, r, s, color);
        else quad(q, p, s, r, color);
      }
    }
    // the bulwark's inside, and the rail on top of it
    for (let i = 0; i < N; i++) {
      const [a, c] = [i / N, (i + 1) / N];
      const [p, q] = [at(a, 1, side), at(c, 1, side)];
      const inner = (v: THREE.Vector3, down: number): THREE.Vector3 => new THREE.Vector3(v.x, v.y - down, v.z * 0.96);
      if (side > 0) quad(inner(q, 0.95), inner(p, 0.95), inner(p, 0), inner(q, 0), OAK);
      else quad(inner(p, 0.95), inner(q, 0.95), inner(q, 0), inner(p, 0), OAK);
      line(p, q, 0.09, GOLD, 4);
    }
    // gun ports with their muzzles, and the copper scrolls along the band over them
    for (let i = 0; i < 6; i++) {
      const t = 0.24 + i * 0.1;
      const p = at(t, 0.58, side);
      k.box(m.paint, COPPER, p.x, p.y, p.z + side * 0.02, 0.62, 0.56, 0.16);
      k.box(m.paint, DEEP, p.x, p.y, p.z + side * 0.05, 0.44, 0.4, 0.16);
      line(p, new THREE.Vector3(p.x, p.y - 0.03, p.z + side * 0.62), 0.11, DEEP, 7, 0.09);
    }
    for (let i = 0; i < 15; i++) {
      const p = at(0.06 + i * 0.056, 0.855, side);
      k.add(new THREE.TorusGeometry(0.17, 0.045, 4, 9, Math.PI * 1.6), m.paint, GOLD, p.x, p.y, p.z + side * 0.05, 0, 0, i % 2 ? 0 : Math.PI);
    }
  }

  // ---- decks: waist, quarterdeck, forecastle
  for (let i = 0; i < N; i++) {
    const [a, c] = [i / N, (i + 1) / N];
    const lay = (t: number, side: number): THREE.Vector3 => {
      const p = at(t, 1, side);
      return new THREE.Vector3(p.x, p.y - 0.92, p.z * 0.96);
    };
    quad(lay(a, 1), lay(c, 1), lay(c, -1), lay(a, -1), i % 2 ? DECK : 0x8e6c40);
  }
  k.box(m.paint, OAK, L * 0.02, 2.05, 0, 2.4, 0.45, 1.5);
  k.box(m.paint, 0x4a3423, L * 0.02, 2.3, 0, 2.2, 0.06, 1.3);

  // ---- the stern: a carved gallery with two rows of windows, a crest and three lanterns
  const sx = along(0, 0.5) - 0.28;
  const half = breadth(0, 0.7);
  const top = sheer(0);
  for (const [u0, u1, color] of bands) {
    const [p, q, r, s] = [at(0, u0, 1), at(0, u1, 1), at(0, u1, -1), at(0, u0, -1)];
    quad(p, q, r, s, color);
    quad(s, r, q, p, color);
  }
  const lean = 0.2;
  for (const [y, h, n] of [[2.05, 0.8, 5], [3.5, 0.95, 5]] as const) {
    const x = sx - (y - 2) * lean;
    k.box(m.paint, COPPER, x + 0.05, y, 0, 0.42, h + 0.5, half * 2 + 0.35);
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * ((half * 2) / n);
      k.box(m.glass, 0xffffff, x - 0.15, y, z, 0.06, h, (half * 2) / n - 0.3);
      for (const s of [-0.16, 0.16]) k.box(m.paint, GOLD, x - 0.19, y, z + s, 0.04, h, 0.035);
      for (const s of [-0.2, 0.05, 0.3]) k.box(m.paint, GOLD, x - 0.19, y + s, z, 0.04, 0.035, (half * 2) / n - 0.3);
      k.add(new THREE.SphereGeometry(0.13, 6, 5), m.paint, GOLD, x - 0.2, y - h / 2 - 0.16, z);
    }
    for (let i = 0; i <= n; i++) k.cyl(m.paint, GOLD, x - 0.2, y, (i - n / 2) * ((half * 2) / n), 0.07, 0.1, h + 0.5, 6);
  }
  const crest = sx - (top - 2) * lean;
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    const [z, y] = [Math.cos(a) * (half + 0.15), top - 0.35 + Math.sin(a) * 1.25];
    k.add(new THREE.TorusGeometry(0.3, 0.1, 5, 9, Math.PI * 1.7), m.paint, i % 2 ? COPPER : GOLD, crest, y, z, Math.PI / 2, 0, a);
    k.add(new THREE.SphereGeometry(0.16, 6, 5), m.paint, GOLD, crest - 0.08, y, z);
  }
  k.add(new THREE.CylinderGeometry(half + 0.1, half + 0.1, 0.24, 16, 1, false, 0, Math.PI), m.paint, COPPER, crest + 0.1, top - 0.4, 0, 0, 0, Math.PI / 2);
  k.add(new THREE.SphereGeometry(0.42, 9, 7), m.paint, GOLD, crest - 0.05, top + 0.35, 0);
  for (const z of [-half * 0.72, 0, half * 0.72]) {
    const y = top + (z ? 1 : 1.7);
    line(new THREE.Vector3(crest, top - 0.3, z), new THREE.Vector3(crest - 0.35, y, z), 0.05, DEEP, 5);
    k.cyl(m.lamp, 0xffffff, crest - 0.35, y + 0.28, z, 0.17, 0.12, 0.42, 6);
    k.cyl(m.paint, DEEP, crest - 0.35, y + 0.56, z, 0.02, 0.23, 0.18, 6);
  }

  // ---- masts, crow's nests, yards, sails and rigging
  const masts = [{ t: 0.17, h: 11.5, r: 0.17 }, { t: 0.46, h: 16.5, r: 0.24 }, { t: 0.76, h: 14.2, r: 0.21 }];
  const heads: THREE.Vector3[] = [];
  masts.forEach(({ t, h, r }, mi) => {
    const x = along(t, 1);
    const foot = sheer(t) - 0.9;
    line(new THREE.Vector3(x, foot, 0), new THREE.Vector3(x - 0.15, h, 0), r, SPAR, 8, r * 0.5);
    heads.push(new THREE.Vector3(x - 0.13, h * 0.93, 0));
    for (const [y, s] of mi === 0 ? [[h * 0.62, 0.8]] : [[h * 0.5, 1], [h * 0.79, 0.72]]) {
      k.add(new THREE.CylinderGeometry(0.98 * s, 0.68 * s, 1.05 * s, 12, 1, true), m.paint, HULL, x, y + 0.5 * s, 0);
      k.add(new THREE.CylinderGeometry(0.94 * s, 0.64 * s, 1.03 * s, 12, 1, true).scale(-1, 1, 1), m.paint, DEEP, x, y + 0.5 * s, 0);
      k.cyl(m.paint, OAK, x, y, 0, 0.72 * s, 0.5 * s, 0.14, 12);
      for (const [dy, rr] of [[1.02, 1], [0.35, 0.82]]) k.add(new THREE.TorusGeometry(rr * s, 0.05, 4, 14), m.paint, COPPER, x, y + dy * s, 0, 0, Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        line(new THREE.Vector3(x + Math.cos(a) * 0.71 * s, y, Math.sin(a) * 0.71 * s), new THREE.Vector3(x + Math.cos(a) * 1.01 * s, y + 1.05 * s, Math.sin(a) * 1.01 * s), 0.045, COPPER, 4);
      }
    }
    const yards = mi === 0 ? [[h * 0.52, 4.4]] : [[h * 0.45, 7.4], [h * 0.73, 5.4]];
    yards.forEach(([y, w], yi) => {
      for (const s of [1, -1]) line(new THREE.Vector3(x + 0.32, y, 0), new THREE.Vector3(x + 0.32, y, (s * w) / 2), 0.12, SPAR, 6, 0.06);
      for (const s of [1, -1]) line(new THREE.Vector3(x + 0.2, y + 1.7, 0), new THREE.Vector3(x + 0.32, y + 0.05, s * w * 0.46), 0.02, ROPE);
      if (look.sails && mi > 0) {
        const drop = yi === 0 ? h * 0.45 - foot - 1.7 : h * 0.24;
        const g = new THREE.PlaneGeometry(w * 0.92, drop, 8, 6);
        const p = g.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const [u, v] = [p.getX(i) / (w * 0.92) + 0.5, p.getY(i) / drop + 0.5];
          // full of wind, a little wider at its foot
          p.setXYZ(i, p.getX(i) * (1.12 - 0.12 * v), p.getY(i) + 0.3 * Math.sin(u * Math.PI) * (1 - v), Math.sin(u * Math.PI) * Math.sin(Math.min(1, 0.12 + (1 - v)) * Math.PI * 0.72) * 0.95);
        }
        g.computeVertexNormals();
        k.add(g, m.sail, 0xffffff, x + 0.45, y - drop / 2 - 0.05, 0, Math.PI / 2);
      } else {
        // the sail rolled up on its yard
        for (let i = 0; i < 6; i++) k.cyl(m.paint, 0xb9a98a, x + 0.3, y + 0.17, ((i - 2.5) * w * 0.86) / 6, 0.15, 0.15, (w * 0.86) / 6 - 0.1, 7, 0, Math.PI / 2);
      }
    });
    // the shrouds: four ropes a side from the rail to the nest, and the rungs across them
    const nest = mi === 0 ? h * 0.62 : h * 0.5;
    for (const s of [1, -1]) {
      const feet = [-0.045, -0.015, 0.015, 0.045].map((d) => at(t + d - 0.015, 0.98, s).add(new THREE.Vector3(0, 0, s * 0.12)));
      const tops = feet.map((_, i) => new THREE.Vector3(x + (i - 1.5) * 0.12, nest + 0.02, s * 0.6));
      feet.forEach((f, i) => line(f, tops[i], 0.028, ROPE));
      const rungs = Math.floor((nest - feet[0].y) / 0.55);
      for (let i = 1; i < rungs; i++) line(feet[0].clone().lerp(tops[0], i / rungs), feet[3].clone().lerp(tops[3], i / rungs), 0.018, ROPE);
      if (mi > 0) for (const d of [-0.25, 0.25]) line(new THREE.Vector3(x + d, nest + 1.05, s * 0.9), new THREE.Vector3(x, h * 0.79, s * 0.3), 0.024, ROPE);
    }
  });

  // ---- the bowsprit, its stays, and the white figurehead under it
  const bow = at(1, 0.96, 0);
  const tip = new THREE.Vector3(bow.x + look.sprit, bow.y + look.sprit * 0.42, 0);
  line(new THREE.Vector3(bow.x - 1.6, bow.y - 0.55, 0), tip, 0.2, SPAR, 8, 0.09);
  line(tip, heads[2], 0.03, ROPE);
  line(heads[2], heads[1], 0.026, ROPE);
  line(heads[1], heads[0], 0.026, ROPE);
  line(heads[0], new THREE.Vector3(along(0, 1), top + 0.1, 0), 0.026, ROPE);
  line(tip.clone().lerp(bow, 0.15), at(0.99, 0.3, 0), 0.03, ROPE);
  k.at(bow.x + 0.1, bow.y - 1.45, 0, 0, () => {
    const part = (g: THREE.BufferGeometry, x: number, y: number, z: number, rz = 0): void => k.add(g, m.paint, BONE, x, y, z, 0, 0, rz);
    part(new THREE.CylinderGeometry(0.24, 0.5, 1.3, 9), 0.05, -0.1, 0, -0.62); // the gown, swept back along the stem
    part(new THREE.SphereGeometry(0.3, 9, 7).scale(1, 1.25, 1.1), 0.52, 0.55, 0, -0.5);
    part(new THREE.SphereGeometry(0.2, 9, 7), 0.86, 1.02, 0);
    part(new THREE.SphereGeometry(0.27, 8, 6).scale(1.2, 0.9, 1), 0.68, 1.08, 0); // her hair
    for (let i = 0; i < 5; i++) part(new THREE.SphereGeometry(0.15, 6, 5).scale(1.9, 0.7, 0.7), 0.42 - i * 0.24, 1 - i * 0.13, (i % 2 ? 0.16 : -0.16), 0.35);
    for (const s of [1, -1]) k.add(beamGeo(new THREE.Vector3(0.6, 0.75, s * 0.26), new THREE.Vector3(1.25, 0.95 + s * 0.2, s * 0.2), 0.085, 6, 0.055), m.paint, BONE);
  });
}

/** The red sail's picture: cloth in strips, and the bull's skull over crossed bones. */
export function bullSail(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.fillStyle = '#8a1f1b';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? 'rgba(40,0,0,0.16)' : 'rgba(255,120,90,0.07)';
    g.fillRect((i * w) / 9, 0, w / 9, h);
    g.fillStyle = 'rgba(30,0,0,0.45)';
    g.fillRect((i * w) / 9, 0, 2, h);
  }
  for (let i = 1; i < 4; i++) {
    g.fillStyle = 'rgba(30,0,0,0.3)';
    g.fillRect(0, (i * h) / 4, w, 2);
  }
  const [cx, cy, s] = [w / 2, h * 0.46, h / 256];
  g.strokeStyle = g.fillStyle = '#e6dcc4';
  g.lineCap = 'round';
  g.lineWidth = 11 * s;
  for (const d of [1, -1]) {
    g.beginPath();
    g.moveTo(cx - d * 62 * s, cy + 40 * s);
    g.lineTo(cx + d * 62 * s, cy + 98 * s);
    g.stroke();
    for (const [x, y] of [[-62, 40], [62, 98]]) for (const o of [-7, 7]) {
      g.beginPath();
      g.arc(cx + d * x * s, cy + (y + o) * s, 9 * s, 0, Math.PI * 2);
      g.fill();
    }
    // a horn
    g.beginPath();
    g.moveTo(cx + d * 30 * s, cy - 30 * s);
    g.quadraticCurveTo(cx + d * 92 * s, cy - 32 * s, cx + d * 88 * s, cy - 92 * s);
    g.quadraticCurveTo(cx + d * 70 * s, cy - 54 * s, cx + d * 26 * s, cy - 50 * s);
    g.fill();
  }
  g.beginPath();
  g.moveTo(cx - 42 * s, cy - 50 * s);
  g.quadraticCurveTo(cx, cy - 70 * s, cx + 42 * s, cy - 50 * s);
  g.lineTo(cx + 24 * s, cy + 28 * s);
  g.quadraticCurveTo(cx, cy + 58 * s, cx - 24 * s, cy + 28 * s);
  g.closePath();
  g.fill();
  g.fillStyle = '#4a0d0b';
  for (const d of [1, -1]) {
    g.beginPath();
    g.ellipse(cx + d * 20 * s, cy - 22 * s, 9 * s, 12 * s, d * 0.5, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(cx + d * 7 * s, cy + 26 * s, 4 * s, 7 * s, d * 0.4, 0, Math.PI * 2);
    g.fill();
  }
}
