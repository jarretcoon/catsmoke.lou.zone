// The Sahara's front on the Boulevard: the pointed-oval porte-cochere with its crossing gold ribs, screen band, chandelier and
// fountain, the curved lattice wall behind it, and the stone sign tower you can walk under. Plan from aerial photos (2022-23)
// and street photos (2025-26); heights are estimated from the photos.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, board, canvasTexture, footprintColliders, glowing, rect, solid, throughHaze, words, type Pt } from './heroNynyKit.ts';

const SERIF = "700 #px Georgia, 'Times New Roman', serif";
/** The house spells its A without the bar. */
export const HOUSE = ['S', '\u039b', 'H', '\u039b', 'R', '\u039b'];

/** The canopy's edge, clockwise from its north tip. The side facing the Boulevard runs from the south tip back to the north one. */
const CORNERS: ReadonlyArray<Pt> = [
  [1330, -3043], [1333, -3045.8], [1342, -3046.5], [1353, -3044], [1363, -3037], [1370.5, -3028], [1374, -3019], [1373.3, -3010],
  [1369, -3002.5], [1362.5, -2997.5], [1356, -2995.8], [1350, -3000.3], [1343.3, -3006.3], [1337, -3014], [1333, -3021.7], [1330.3, -3032.5],
];
/** The same edge as a smooth line, still pointed at both tips. */
const OVAL: ReadonlyArray<Pt> = [CORNERS.slice(0, 11), [...CORNERS.slice(10), CORNERS[0]]].flatMap((side) =>
  new THREE.CatmullRomCurve3(side.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal')
    .getPoints((side.length - 1) * 3)
    .slice(0, -1)
    .map((v): Pt => [v.x, v.z]),
);
/** The casino's curved entrance wall under it, south to north. */
export const ENTRANCE_WALL: ReadonlyArray<Pt> = [
  [1358.5, -2991.7], [1364, -3000], [1367.5, -3010], [1368, -3020], [1365, -3029], [1360, -3036], [1352, -3041], [1345, -3043],
];
/** Under the soffit, the top of the bronze lip, the top of the screen band, the roof. */
const UNDER = 8.2;
const LIP = 9.2;
const SCREEN = 11.2;
const ROOF = 12.6;
/** The oculus, with its four columns, chandelier and fountain. */
const EYE: Pt = [1343.5, -3018];

const C: Pt = [OVAL.reduce((s, p) => s + p[0], 0) / OVAL.length, OVAL.reduce((s, p) => s + p[1], 0) / OVAL.length];

/** How far the edge is from the middle, looking `a` radians round from east. */
function reach(a: number): number {
  const [dx, dz] = [Math.cos(a), Math.sin(a)];
  let best = 0;
  for (let i = 0; i < OVAL.length; i++) {
    const [px, pz] = OVAL[i];
    const [qx, qz] = OVAL[(i + 1) % OVAL.length];
    const ex = qx - px;
    const ez = qz - pz;
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((px - C[0]) * ez - (pz - C[1]) * ex) / den;
    const u = ((px - C[0]) * dz - (pz - C[1]) * dx) / den;
    if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, t);
  }
  return best;
}
const inside = (a: number, frac: number): Pt => [C[0] + Math.cos(a) * reach(a) * frac, C[1] + Math.sin(a) * reach(a) * frac];

/** The ribs: two families of curves that cross each other all the way round, and the two rings they spring from. */
function ribs(): Pt[][] {
  const out: Pt[][] = [];
  const N = 14;
  for (let i = 0; i < N; i++)
    for (const s of [1, -1]) {
      const a = (i / N) * Math.PI * 2;
      out.push(Array.from({ length: 7 }, (_, k) => inside(a + s * 0.95 * (k / 6), 0.22 + 0.76 * (k / 6))));
    }
  for (const frac of [0.22, 0.975]) out.push(Array.from({ length: 29 }, (_, k) => inside((k / 28) * Math.PI * 2, frac)));
  return out;
}

/** An upright strip along a run of points, facing left of the way it runs as seen from above (outward, for the clockwise oval). */
function band(run: ReadonlyArray<Pt>, y0: number, y1: number, per: number, closed: boolean): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  let s = 0;
  for (let i = 0; i < (closed ? run.length : run.length - 1); i++) {
    const a = run[i];
    const c = run[(i + 1) % run.length];
    const u0 = s / per;
    s += Math.hypot(c[0] - a[0], c[1] - a[1]);
    const u1 = s / per;
    pos.push(a[0], y0, a[1], c[0], y1, c[1], c[0], y0, c[1], a[0], y0, a[1], a[0], y1, a[1], c[0], y1, c[1]);
    uv.push(u0, 0, u1, 1, u1, 0, u0, 0, u0, 1, u1, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

const grown = (k: number): Pt[] => OVAL.map(([x, z]) => [C[0] + (x - C[0]) * k, C[1] + (z - C[1]) * k]);

/** A lit surface painted on a canvas: seen as painted by day, shining as painted after dark. */
function painted(b: DistrictBuilder, t: THREE.Texture, day: number, night: number, rough = 0.6): THREE.MeshStandardMaterial {
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: day, roughness: rough })));
  b.nightGlow(m, day, night);
  return m;
}

/** The underside: cream panels, with the warm cove light running along both sides of every rib. */
function soffit(b: DistrictBuilder, y0: number, runs: Pt[][]): void {
  const xs = OVAL.map((p) => p[0]);
  const zs = OVAL.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const size = 1024;
  const t = canvasTexture(b, size, size, (c) => {
    c.fillStyle = '#d9d0bd';
    c.fillRect(0, 0, size, size);
    const at = ([x, z]: Pt): [number, number] => [((x - x0) / (x1 - x0)) * size, ((z - z0) / (z1 - z0)) * size];
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const [width, colour] of [[64, 'rgba(255,214,130,0.45)'], [42, 'rgba(255,226,150,0.85)'], [20, '#8a6026']] as const) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      for (const run of runs) {
        c.beginPath();
        run.forEach((p, i) => (i ? c.lineTo(...at(p)) : c.moveTo(...at(p))));
        c.stroke();
      }
    }
  });
  const shape = new THREE.Shape(OVAL.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ShapeGeometry(shape);
  const p = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / (x1 - x0), 1 - (p.getY(i) - z0) / (z1 - z0));
  g.rotateX(Math.PI / 2); // laid flat, facing down
  g.translate(0, y0 + UNDER, 0);
  b.add(new THREE.Mesh(g, painted(b, t, 0.08, 0.5)));
}

/** The screen band round the edge: green fronds and gold diamonds sliding past. */
function fascia(b: DistrictBuilder, y0: number): void {
  const t = canvasTexture(b, 1024, 64, (c) => {
    c.fillStyle = '#10261f';
    c.fillRect(0, 0, 1024, 64);
    for (let i = 0; i < 90; i++) {
      const x = b.rand() * 1024;
      const y = 8 + b.rand() * 56;
      c.strokeStyle = ['#2f7d46', '#57a84f', '#8fc65a', '#1f5d55'][(b.rand() * 4) | 0];
      c.lineWidth = 3;
      for (let k = -3; k <= 3; k++) {
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + k * 9, y - 22, x + k * 16, y - 12 + Math.abs(k) * 4);
        c.stroke();
      }
    }
    c.fillStyle = '#e9c56a';
    for (let x = 64; x < 1024; x += 256) {
      c.beginPath();
      c.moveTo(x, 8);
      c.lineTo(x + 26, 32);
      c.lineTo(x, 56);
      c.lineTo(x - 26, 32);
      c.fill();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  b.add(new THREE.Mesh(band(OVAL, y0 + LIP, y0 + SCREEN, 32, true), painted(b, t, 0.5, 0.85, 0.3)));
  b.every((_dt, time) => {
    t.offset.x = (time * 0.02) % 1;
  });
}

/** The oculus ring, its columns, the chandelier that changes colour and the dancing fountain under it. */
function eye(b: DistrictBuilder, y0: number): void {
  const [ex, ez] = EYE;
  const ring = new Pile();
  ring.add(new THREE.CylinderGeometry(5.2, 5.2, 1, 40, 1, true), ex, y0 + UNDER - 0.5, ez);
  ring.add(new THREE.RingGeometry(4, 5.2, 40), ex, y0 + UNDER - 1, ez, Math.PI / 2);
  ring.mesh(b, glowing(b, 0xe8e1d2, 0xffe3ae, 0.3));
  const inner = new Pile();
  inner.add(new THREE.CylinderGeometry(4, 4, 1, 40, 1, true), ex, y0 + UNDER - 0.5, ez);
  const seen = glowing(b, 0xc9b98f, 0xffd488, 0.5);
  seen.side = THREE.BackSide;
  inner.mesh(b, seen);
  const posts = new Pile();
  const front = Math.atan2(0.556, -0.831); // the way the front faces
  for (const turn of [0.79, -0.79, 2.36, -2.36]) {
    const x = ex + Math.cos(front + turn) * 4.6;
    const z = ez + Math.sin(front + turn) * 4.6;
    posts.add(new THREE.CylinderGeometry(0.45, 0.5, UNDER - 1, 16), x, y0 + (UNDER - 1) / 2, z);
    footprintColliders(b, rect(x, z, 1, 1), y0, y0 + UNDER - 1, 1);
  }
  posts.mesh(b, glowing(b, 0xece8df, 0xffe0b0, 0.35), true);

  const drops = new Pile();
  const rods = new Pile();
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      const x = i * 0.6 + (j & 1) * 0.3;
      const z = j * 0.52;
      const r = Math.hypot(x, z);
      if (r > 3.6) continue;
      const len = 1 + b.rand() * 1.1 + (1 - r / 3.6) * 0.9;
      const top = UNDER - 0.5 - b.rand() * 0.5;
      drops.add(new THREE.CylinderGeometry(0.11, 0.11, len, 6), ex + x, y0 + top - len / 2, ez + z);
      rods.add(new THREE.CylinderGeometry(0.03, 0.03, UNDER - top, 3, 1, true), ex + x, y0 + (UNDER + top) / 2, ez + z);
    }
  const glass = glowing(b, 0xf2f8ff, 0xdff4ff, 0.55, 0.2);
  drops.mesh(b, glass);
  rods.mesh(b, solid(b, 0xb9bcc0, 0.35, 0.7));

  const basin = new Pile();
  basin.add(new THREE.CylinderGeometry(5.8, 5.6, 0.7, 40, 1, true), ex, y0 + 0.35, ez);
  basin.add(new THREE.RingGeometry(5.3, 5.8, 40), ex, y0 + 0.7, ez, -Math.PI / 2);
  basin.mesh(b, solid(b, 0x2a2b30, 0.2, 0.4), true);
  const pool = new Pile();
  pool.add(new THREE.CircleGeometry(5.3, 40), ex, y0 + 0.6, ez, -Math.PI / 2);
  pool.mesh(b, glowing(b, 0x2f4c5c, 0x3fa8e8, 0.45));
  footprintColliders(b, Array.from({ length: 16 }, (_, k): Pt => [ex + Math.cos((k / 16) * Math.PI * 2) * 5.8, ez + Math.sin((k / 16) * Math.PI * 2) * 5.8]), y0, y0 + 0.7, 1);

  const water = glowing(b, 0xd9f1ff, 0x9fdcff, 0.8, 0.2);
  water.transparent = true;
  water.opacity = 0.55;
  water.depthWrite = false;
  const spray = new THREE.ConeGeometry(0.22, 1, 6, 1, true);
  spray.translate(0, 0.5, 0);
  const JETS = 13;
  const jets = new THREE.InstancedMesh(spray, water, JETS);
  const m = new THREE.Matrix4();
  const run = (time: number) => {
    for (let i = 0; i < JETS; i++) {
      const a = (i / (JETS - 1)) * Math.PI * 2;
      const r = i === JETS - 1 ? 0 : 3.4;
      const h = (i === JETS - 1 ? 2.8 : 1.4) + Math.sin(time * 2.2 + i * 1.6) * (i === JETS - 1 ? 0.8 : 0.9);
      m.makeScale(1, h, 1).setPosition(ex + Math.cos(a) * r, y0 + 0.6, ez + Math.sin(a) * r);
      jets.setMatrixAt(i, m);
    }
    jets.instanceMatrix.needsUpdate = true;
  };
  run(0);
  jets.frustumCulled = false;
  b.add(jets);
  const hue = new THREE.Color();
  b.every((_dt, time) => {
    run(time);
    // warm white, then a slow turn through blue and back
    glass.emissive.set(0xdff4ff).lerp(hue.setHSL(0.55 + Math.sin(time * 0.11) * 0.08, 1, 0.6), 0.5 + 0.5 * Math.sin(time * 0.23));
  });
}

/** Black columns wrapped in a lit diamond lattice, and the pale curved wall with its dark one. */
function wall(b: DistrictBuilder, y0: number): void {
  const segs = ENTRANCE_WALL.slice(1).map((c, i) => ({ a: ENTRANCE_WALL[i], c, len: Math.hypot(c[0] - ENTRANCE_WALL[i][0], c[1] - ENTRANCE_WALL[i][1]) }));
  const total = segs.reduce((s, q) => s + q.len, 0);
  /** A point `s` metres along the wall, `out` metres in front of it. */
  const at = (s: number, out: number): Pt => {
    let left = Math.max(0, Math.min(total - 0.01, s));
    for (const q of segs) {
      if (left <= q.len) {
        const [dx, dz] = [(q.c[0] - q.a[0]) / q.len, (q.c[1] - q.a[1]) / q.len];
        return [q.a[0] + dx * left + dz * out, q.a[1] + dz * left - dx * out];
      }
      left -= q.len;
    }
    return segs[segs.length - 1].c;
  };
  const line = (out: number) => Array.from({ length: 41 }, (_, k) => at((k / 40) * total, out));
  const wash = canvasTexture(b, 16, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#10142a');
    g.addColorStop(0.55, '#24356e');
    g.addColorStop(1, '#5f8dff');
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 128);
  });
  wash.wrapS = THREE.RepeatWrapping;
  const pale = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color: 0xd9d6d0, roughness: 0.7, emissive: 0xffffff, emissiveMap: wash, emissiveIntensity: 0 })));
  b.nightGlow(pale, 0, 0.7);
  b.add(new THREE.Mesh(band(line(0.3), y0, y0 + UNDER, 8, false), pale));
  const lattice = new Pile();
  for (let s = 0; s < total; s += 3.6)
    for (const [from, to] of [[0, 1], [1, 0]]) {
      for (let k = 0; k < 4; k++) {
        const p = at(s + (from + (to - from) * (k / 4)) * 5.4, 0.42);
        const q = at(s + (from + (to - from) * ((k + 1) / 4)) * 5.4, 0.42);
        lattice.bar(new THREE.Vector3(p[0], y0 + 0.3 + (UNDER - 0.6) * (k / 4), p[1]), new THREE.Vector3(q[0], y0 + 0.3 + (UNDER - 0.6) * ((k + 1) / 4), q[1]), 0.07, 3);
      }
    }
  lattice.mesh(b, solid(b, 0x4a403a, 0.5, 0.3));

  const t = canvasTexture(b, 256, 384, (c) => {
    c.fillStyle = '#17141a';
    c.fillRect(0, 0, 256, 384);
    c.strokeStyle = '#ffe3a6';
    c.lineWidth = 7;
    for (let x = -2; x <= 6; x++) {
      for (const lean of [1, -1]) {
        c.beginPath();
        c.moveTo(x * 64, 0);
        c.lineTo(x * 64 + lean * 192, 384);
        c.stroke();
      }
    }
  });
  const columns = new Pile();
  const caps = new Pile();
  for (let s = 3; s < total; s += 7.6) {
    const [x, z] = at(s, 1.7);
    columns.add(new THREE.CylinderGeometry(0.75, 0.75, UNDER - 0.8, 18, 1, true), x, y0 + 0.4 + (UNDER - 0.8) / 2, z);
    for (const y of [0.2, UNDER - 0.2]) caps.add(new THREE.CylinderGeometry(0.82, 0.82, 0.4, 18), x, y0 + y, z);
    footprintColliders(b, rect(x, z, 1.5, 1.5), y0, y0 + UNDER, 1);
  }
  columns.mesh(b, painted(b, t, 0.1, 0.85, 0.35), true);
  caps.mesh(b, glowing(b, 0xcfc6b4, 0xffd88f, 0.7));
}

export function canopy(b: DistrictBuilder, y0: number): void {
  const runs = ribs();
  soffit(b, y0, runs);
  const beams = new Pile();
  for (const run of runs)
    for (let i = 1; i < run.length; i++) {
      // in three pieces, so a rib stops at the oculus and not inside the chandelier
      const part = (k: number) => new THREE.Vector3(run[i - 1][0] + ((run[i][0] - run[i - 1][0]) * k) / 3, y0 + UNDER - 0.3, run[i - 1][1] + ((run[i][1] - run[i - 1][1]) * k) / 3);
      for (let k = 0; k < 3; k++) {
        const [p, q] = [part(k), part(k + 1)];
        if (Math.hypot((p.x + q.x) / 2 - EYE[0], (p.z + q.z) / 2 - EYE[1]) > 5.2) beams.bar(p, q, 0.3, 4);
      }
    }
  beams.mesh(b, glowing(b, 0x8a5e28, 0xb4721f, 0.28), true);
  b.add(new THREE.Mesh(band(grown(1.004), y0 + UNDER - 0.45, y0 + LIP, 1, true), glowing(b, 0x6f5432, 0x8a5a20, 0.35)));
  b.add(new THREE.Mesh(band(grown(1.008), y0 + UNDER - 0.45, y0 + UNDER - 0.15, 1, true), glowing(b, 0xf0d08a, 0xffc766, 0.95, 0.1)));
  fascia(b, y0);
  // the cream rim that stands up from the roof, set back a little from the screen
  b.add(new THREE.Mesh(band(grown(0.97), y0 + SCREEN, y0 + ROOF, 1, true), glowing(b, 0xe3d9c0, 0xffdca0, 0.25)));
  const top = solid(b, 0xd9d4c8, 0.85);
  for (const [ring, y] of [[OVAL, SCREEN], [grown(0.97), ROOF]] as const) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))));
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0 + y, 0);
    b.add(new THREE.Mesh(g, top));
  }
  // the name, standing on the rim over the front
  const ry = Math.atan2(-0.831, 0.556);
  board(b, 14, 2.6, 1336.9, y0 + ROOF + 1.1, -3016, ry, 36, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < HOUSE.length; i++) words(c, HOUSE[i], (w * (i + 0.5)) / HOUSE.length, h * 0.52, (w / HOUSE.length) * 0.86, h * 0.92, SERIF, '#d9ab45');
  }, 1.5, true);
  eye(b, y0);
  wall(b, y0);
}

// ---- the sign tower ---------------------------------------------------------------------------------------------------------------

/** Where the tower stands and which way its south face looks (a sign read from the road, both ways). */
const TOWER = { x: 1336, z: -3054, ry: -0.36, wide: 14, deep: 3.6, leg: 3.4, doorway: 9, top: 45 };

/** A box whose faces repeat a 2 m stone panel. */
function stone(w: number, h: number, d: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv');
  const spans = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = spans[(i / 4) | 0];
    uv.setXY(i, (uv.getX(i) * u) / 2, (uv.getY(i) * v) / 2);
  }
  return g;
}

/** The house S as the sign has it: three strands of bulbs running side by side, curled at the top and, turned about, at the foot. */
function crest(c: CanvasRenderingContext2D, x: number, y: number, k: number, gold: string, bulb: string): void {
  const turn = Math.PI / 180;
  c.lineCap = 'round';
  for (const side of [-1, 0, 1]) {
    const path = () => {
      c.beginPath();
      c.arc(x + 0.07 * k, y - 0.27 * k, (0.17 + side * 0.066) * k, 50 * turn, 157 * turn, true);
      c.arc(x - 0.07 * k, y + 0.27 * k, (0.17 - side * 0.066) * k, -23 * turn, 230 * turn, false);
    };
    c.strokeStyle = gold;
    c.lineWidth = k * 0.026;
    path();
    c.stroke();
    c.strokeStyle = bulb;
    c.lineWidth = k * 0.032;
    c.setLineDash([0.1, k * 0.042]);
    path();
    c.stroke();
    c.setLineDash([]);
  }
}

const FRAMES = 3;

/** The three pictures the screen turns through, side by side. */
function reel(c: CanvasRenderingContext2D, W: number, H: number): void {
  const w = W / FRAMES;
  const border = () => {
    c.fillStyle = '#ffe9b0';
    const step = w / 18;
    for (let x = step / 2; x < w; x += step) for (const y of [step / 2, H - step / 2]) c.fillRect(x - 4, y - 4, 8, 8);
    for (let y = step * 1.5; y < H - step; y += step) for (const x of [step / 2, w - step / 2]) c.fillRect(x - 4, y - 4, 8, 8);
  };
  // the big crest on black
  c.save();
  c.fillStyle = '#0b0a09';
  c.fillRect(0, 0, w, H);
  crest(c, w / 2, H / 2, H * 0.72, '#8a6420', '#fff0c0');
  border();
  // the slogan over neon lines
  c.translate(w, 0);
  c.fillStyle = '#1b1452';
  c.fillRect(0, 0, w, H);
  words(c, 'THE STRIP', w / 2, H * 0.16, w * 0.84, H * 0.09, SERIF, '#ffffff');
  words(c, 'STARTS HERE', w / 2, H * 0.26, w * 0.84, H * 0.09, SERIF, '#ffffff');
  c.lineWidth = 7;
  c.lineCap = 'round';
  ['#ff4fa3', '#47e0ff', '#ffd34d', '#8dff7a'].forEach((colour, i) => {
    c.strokeStyle = colour;
    c.beginPath();
    const y = H * (0.5 + i * 0.1);
    c.moveTo(w * 0.1, y);
    c.bezierCurveTo(w * 0.35, y - H * 0.12, w * 0.6, y + H * 0.06, w * 0.9, y - H * 0.08);
    c.stroke();
  });
  border();
  // chips on red
  c.translate(w, 0);
  c.fillStyle = '#c4141c';
  c.fillRect(0, 0, w, H);
  for (let i = 0; i < 26; i++) {
    const x = ((i * 0.618) % 1) * w;
    const y = ((i * 0.387 + 0.05) % 1) * H;
    const r = w * (0.09 + (i % 4) * 0.018);
    c.fillStyle = ['#ffffff', '#15151a', '#e4262f', '#1c7a46'][i % 4];
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = i % 4 === 0 ? '#c4141c' : '#ffffff';
    c.lineWidth = r * 0.24;
    c.setLineDash([r * 0.45, r * 0.6]);
    c.beginPath();
    c.arc(x, y, r * 0.84, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
  }
  border();
  c.restore();
}

export function signTower(b: DistrictBuilder, y0: number): void {
  const { x, z, ry, wide, deep, leg, doorway, top } = TOWER;
  const along: Pt = [Math.cos(ry), -Math.sin(ry)];
  const face: Pt = [Math.sin(ry), Math.cos(ry)];
  const spot = (a: number, d: number): [number, number] => [x + along[0] * a + face[0] * d, z + along[1] * a + face[1] * d];

  const panel = canvasTexture(b, 128, 128, (c) => {
    c.fillStyle = '#d6cfbf';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#aaa18e';
    c.lineWidth = 3;
    c.strokeRect(0, 0, 128, 128);
  });
  panel.wrapS = panel.wrapT = THREE.RepeatWrapping;
  const rock = painted(b, panel, 0.02, 0.2, 0.7);
  const body = new Pile();
  for (const side of [-1, 1]) {
    const [lx, lz] = spot(side * (wide / 2 - leg / 2), 0);
    body.add(stone(leg, doorway, deep), lx, y0 + doorway / 2, lz, 0, ry);
    const half: Pt[] = [[-leg / 2, -deep / 2], [leg / 2, -deep / 2], [leg / 2, deep / 2], [-leg / 2, deep / 2]];
    footprintColliders(b, half.map(([a, d]): Pt => spot(side * (wide / 2 - leg / 2) + a, d)), y0, y0 + doorway, 0.5);
  }
  body.add(stone(wide, top - 3 - doorway, deep), x, y0 + (doorway + top - 3) / 2, z, 0, ry);
  body.add(stone(wide + 0.5, 3, deep + 0.5), x, y0 + top - 1.5, z, 0, ry);
  body.mesh(b, rock, true);

  const screen = canvasTexture(b, FRAMES * 480, 800, (c) => reel(c, FRAMES * 480, 800));
  screen.repeat.x = 1 / FRAMES;
  const lit = painted(b, screen, 0.6, 0.92, 0.3);
  const glass = new Pile();
  for (const side of [1, -1]) {
    const yaw = side > 0 ? ry : ry + Math.PI;
    const [sx, sz] = spot(0, side * (deep / 2 + 0.08));
    glass.add(new THREE.PlaneGeometry(13, 21.6), sx, y0 + 30.6, sz, 0, yaw);
    // the crest and the name on the stone under the screen
    const [cx, cz] = spot(0, side * (deep / 2 + 0.06));
    board(b, 11.6, 9.8, cx, y0 + 14.3, cz, yaw, 36, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      crest(c, w / 2, h * 0.29, h * 0.54, '#8a6420', '#c9992f');
      for (let i = 0; i < HOUSE.length; i++) words(c, HOUSE[i], w * 0.05 + (w * 0.9 * (i + 0.5)) / HOUSE.length, h * 0.7, (w / HOUSE.length) * 0.82, h * 0.2, SERIF, '#8a6420');
      words(c, 'LAS VEGAS', w / 2, h * 0.9, w * 0.55, h * 0.09, SERIF, '#6f5220');
    }, 1.4, true);
    const [nx, nz] = spot(0, side * (deep / 2 + 0.34));
    board(b, 11, 2.5, nx, y0 + top - 1.5, nz, yaw, 36, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < HOUSE.length; i++) words(c, HOUSE[i], (w * (i + 0.5)) / HOUSE.length, h * 0.54, (w / HOUSE.length) * 0.86, h * 0.9, SERIF, '#a9802f');
    }, 1.8, true);
  }
  glass.mesh(b, lit);
  b.every((_dt, time) => {
    screen.offset.x = (Math.floor(time / 7) % FRAMES) / FRAMES;
  });
}
