// The Park (`?district=heroThePark`): the plaza that runs from the Boulevard to the arena between New York-New York and Park MGM. Broken-stone paving, sixteen
// red steel shade trees with leaves cut like lace, two walls of water, raised beds whose rims are seats, the dancing woman, the pink Hello Kitty stand, and
// the brick Beerhaus with its doors rolled up. Shake Shack is in the corner of the casino. Numbers: theParkPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import '../world/frontageCatalogs';
import '../world/midStripCatalogs';
import '../world/walkinCatalogs3';
import { buildHuman } from '../npcs';
import { viewer } from '../world/builder';
import { plantLife } from '../world/districtLife.ts';
import { boxOfficeCatalog } from '../world/walkinFixtures';
import { Beams, lit, mesh, picture, slab, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { Sheet, disc, fill, glass, shop, type } from './placeKit.ts';
import type { Ctx } from './heroParisKit.ts';
import type { Paint, V3 } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { sitters } from './sitters.ts';
import { BEDS, CAFE, DANCER, FRONTS, GARDEN, HALL, KITTY, LAMPS, LETTERS, NORTH, ORIGIN, PATIO, SHADES, SITE, SOUTH, WALKS, WATER, WATER_H, edge } from './theParkPlan.ts';

const X = (wx: number) => wx - ORIGIN.x;
const Z = (wz: number) => wz - ORIGIN.z;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const MAGENTA = new THREE.Color(0xff3f8a);
const WARM = new THREE.Color(0xffd7a0);

/** A solid by its middle and half sizes, world metres. */
const block = (b: DistrictBuilder, x: number, z: number, rx: number, rz: number, y1: number, wall = true, y0 = 0) => b.collider(X(x) - rx, X(x) + rx, Z(z) - rz, Z(z) + rz, y0, y1, wall);

// ---------------------------------------------------------------------------------------------------------------- the ground

/** Small pieces of split stone, warm greys and browns, with sweeps of a darker one through them. */
function stone(b: DistrictBuilder): THREE.CanvasTexture {
  return picture(b, 512, 512, (g) => {
    fill(g, '#4f4840', 0, 0, 512, 512);
    const N = 26;
    const s = 512 / N;
    const at = Array.from({ length: N * N }, () => [(b.rand() - 0.5) * 0.5, (b.rand() - 0.5) * 0.5]);
    const corner = (i: number, j: number): [number, number] => {
      const [dx, dz] = at[((j + N) % N) * N + ((i + N) % N)];
      return [(i + dx) * s, (j + dz) * s];
    };
    for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) {
      const [p, q, r, t] = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
      const [mx, mz] = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2];
      const k = ((j + N) % N) * 7 + ((i + N) % N) * 13;
      const v = 122 + ((k * 37) % 44) - 22;
      g.fillStyle = `rgb(${v + 10},${v - 3},${v - 17})`;
      g.beginPath();
      for (const [n, c] of [p, q, r, t].entries()) g[n ? 'lineTo' : 'moveTo'](mx + (c[0] - mx) * 0.9, mz + (c[1] - mz) * 0.9);
      g.fill();
    }
  });
}

/** The paving, in strips between its two edges, a hand over the lawn the map has here. */
function* ground(b: DistrictBuilder): Generator<string> {
  const pos: number[] = [];
  const uv: number[] = [];
  const base = b.frame.y;
  const xs: number[] = [];
  for (let x = NORTH[0][0]; x < SITE.x1 - 0.3; x += 2) xs.push(x);
  xs.push(SITE.x1 - 0.2, ...[...NORTH, ...SOUTH].map(([x]) => x).filter((x) => x > NORTH[0][0] && x < SITE.x1 - 0.3));
  xs.sort((p, q) => p - q);
  const point = (x: number, t: number) => {
    const z = edge(NORTH, x) + (edge(SOUTH, x) - edge(NORTH, x)) * t;
    pos.push(X(x), R.y(x, z) - base + 0.035, Z(z));
    uv.push(x / 5.2, -z / 5.2);
  };
  const ROWS = 12;
  for (let i = 1; i < xs.length; i++) for (let k = 0; k < ROWS; k++) {
    const [a, c, t0, t1] = [xs[i - 1], xs[i], k / ROWS, (k + 1) / ROWS];
    for (const [x, t] of [[a, t0], [a, t1], [c, t1], [a, t0], [c, t1], [c, t0]] as const) point(x, t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const o = mesh(b, g, std(b, { map: stone(b), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  o.castShadow = false;
  yield 'park paving';

  // the raised beds: a pale rim to sit on, dark earth, blue agaves, red yucca and gold grass
  const rim = std(b, { color: 0xb9ab98, roughness: 0.85 });
  const earth = std(b, { color: 0x5b4636, roughness: 1 });
  const agave = std(b, { color: 0x6f94a0, roughness: 0.7, flatShading: true });
  const grass = std(b, { color: 0xb49a55, roughness: 1, flatShading: true });
  const green = std(b, { color: 0x5f7a3c, roughness: 1, flatShading: true });
  const bloom = std(b, { color: 0xc8404a, roughness: 0.8, flatShading: true });
  for (const q of BEDS) {
    const outline = (k: number, d: number): THREE.Vector2 => {
      const a = (k / 28) * Math.PI * 2;
      const c = Math.cos(a) * (q.rx - d);
      const s = Math.sin(a) * (q.rz - d);
      return new THREE.Vector2(c * Math.cos(q.yaw) - s * Math.sin(q.yaw), c * Math.sin(q.yaw) + s * Math.cos(q.yaw));
    };
    const ring = (d: number) => Array.from({ length: 28 }, (_, k) => outline(k, d));
    const curb = new THREE.Shape(ring(0));
    curb.holes.push(new THREE.Path(ring(0.55)));
    // (a shape stands up in x and y: laid down, its y runs to -z, so it is turned the other way over)
    mesh(b, new THREE.ExtrudeGeometry(curb, { depth: 0.46, bevelEnabled: false }).rotateX(Math.PI / 2), rim, X(q.x), 0.5, Z(q.z));
    mesh(b, new THREE.ShapeGeometry(new THREE.Shape(ring(0.5))).rotateX(-Math.PI / 2).scale(1, 1, -1), earth, X(q.x), 0.34, Z(q.z)).castShadow = false;
    (earth as THREE.Material).side = THREE.DoubleSide;
    // solid all round: boxes along the length, each as deep as the bed is there
    const cells = Math.ceil((q.rx * 2) / 1.1);
    for (let i = 0; i < cells; i++) {
      const u = -q.rx + ((i + 0.5) * 2 * q.rx) / cells;
      const w = q.rz * Math.sqrt(Math.max(0, 1 - (u / q.rx) ** 2));
      if (w < 0.4) continue;
      b.collider(X(q.x + u * Math.cos(q.yaw)) - q.rx / cells - 0.05, X(q.x + u * Math.cos(q.yaw)) + q.rx / cells + 0.05, Z(q.z + u * Math.sin(q.yaw)) - w, Z(q.z + u * Math.sin(q.yaw)) + w, 0, 0.5);
    }
    // the plants
    const n = Math.round(q.rx * q.rz * 0.8);
    for (let i = 0; i < n; i++) {
      const a = b.rand() * Math.PI * 2;
      const r = Math.sqrt(b.rand()) * 0.84;
      const p = outline((a / (Math.PI * 2)) * 28, 0.5).multiplyScalar(r);
      if (SHADES.some(([sx, sz]) => Math.hypot(q.x + p.x - sx, q.z + p.y - sz) < 1.1)) continue;
      const kind = i % 4;
      const [x, z] = [X(q.x) + p.x, Z(q.z) + p.y];
      const leaves = kind === 0 ? 9 : kind === 1 ? 8 : 7;
      const tall = kind === 0 ? 0.75 : kind === 1 ? 0.95 : 0.6;
      for (let k = 0; k < leaves; k++) {
        const cone = new THREE.ConeGeometry(kind === 0 ? 0.1 : 0.05, tall, 3);
        cone.translate(0, tall / 2, 0).rotateZ(0.35 + (k % 3) * 0.28).rotateY((k / leaves) * Math.PI * 2 + i);
        mesh(b, cone, kind === 0 ? agave : kind === 1 ? grass : green, x, 0.34, z);
      }
      if (kind === 2) for (const t of [0.1, -0.14]) mesh(b, new THREE.CylinderGeometry(0.05, 0.02, 1.35, 4).translate(0, 0.68, 0).rotateZ(t), bloom, x, 0.34, z);
    }
    // seats on the rim, looking out
    const seats = Math.max(4, Math.round((q.rx + q.rz) * 0.9));
    for (let i = 0; i < seats; i++) {
      const k = ((i + 0.5) / seats) * 28;
      const p = outline(k, 0.3);
      const out = outline(k, -1).sub(p);
      b.seat({ kind: 'bench', x: X(q.x) + p.x, y: 0, z: Z(q.z) + p.y, h: 0.5, yaw: Math.atan2(out.x, out.y), furniture: true });
    }
    yield 'park bed';
  }
}

// ---------------------------------------------------------------------------------------------------------------- the shade trees

/** A steel leaf from its stalk (below) to its tip: a rib down the middle, bars that arch across, and slots cut out between them. */
function lace(b: DistrictBuilder): THREE.CanvasTexture {
  const t = picture(b, 512, 1024, (g) => {
    fill(g, '#c23440', 0, 0, 512, 1024);
    g.globalCompositeOperation = 'destination-out';
    let seed = 11;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const slot = (x: number, y: number, w: number, h: number, turn: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.46);
      g.fill();
      g.restore();
    };
    for (let y = 26; y < 900; y += 24) {
      const bar = y % 144 < 26; // every sixth row stays whole: the arched bars
      if (bar) continue;
      for (const s of [-1, 1]) for (let x = 26; x < 236; x += 25) {
        if (x < 30 || r() < 0.06) continue;
        slot(256 + s * (x + (r() - 0.5) * 5), y + x * 0.34 + (r() - 0.5) * 5, 17, 13 + r() * 9, s * 0.5);
      }
    }
    g.globalCompositeOperation = 'source-over';
    fill(g, '#7a1822', 249, 0, 14, 1024);
  }, false);
  t.generateMipmaps = true;
  return t;
}

/** One leaf of a flower `h` tall, one of six that close to a funnel: as wide as its sixth of the way round, flaring as it climbs, cut to a blunt point. */
function leaf(h: number, reach: number, wide: number, tip: number): THREE.BufferGeometry {
  const [U, W] = [9, 4];
  const pos: number[] = [];
  const uv: number[] = [];
  const at = (i: number, k: number): [number, number, number, number, number] => {
    const u = i / U;
    const s = (k / W) * 2 - 1;
    const r = 0.34 + reach * (0.2 * u + 0.8 * Math.pow(u, 1.7));
    const half = r * Math.tan(Math.PI / 6) * wide * (u < 0.72 ? 1 : 1 - 0.72 * ((u - 0.72) / 0.28));
    const y = h * (0.42 + 0.58 * Math.pow(u, 0.86)) + tip * u * (1 - Math.abs(s));
    return [r + (1 - Math.abs(s)) * 0.12, y, s * half, 0.5 + s * 0.5, u];
  };
  for (let i = 0; i < U; i++) for (let k = 0; k < W; k++) {
    for (const [di, dk] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) {
      const [x, y, z, a, c] = at(i + di, k + dk);
      pos.push(x, y, z);
      uv.push(a, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function* shades(b: DistrictBuilder): Generator<string> {
  const steel = lit(b, { color: 0x8e1f2a, emissive: 0x7a1020, roughness: 0.5, metalness: 0.35 }, 0, 0.5);
  const map = lace(b);
  const petal = lit(b, { map, emissive: 0xff4fae, emissiveMap: map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 }, 0.02, 0.85);
  for (const [n, [x, z, h, lean, to]] of SHADES.entries()) {
    const turn = new THREE.Matrix4().makeRotationAxis(v3(Math.cos(to), 0, -Math.sin(to)), lean).setPosition(X(x), 0, Z(z));
    const stalk = h * 0.42;
    const ring = [[0.62, 0], [0.5, 0.5], [0.4, stalk * 0.55], [0.36, stalk * 0.86], [0.5, stalk + 0.5], [0.75, stalk + 1.6]] as const;
    mesh(b, new THREE.LatheGeometry(ring.map(([r, y]) => new THREE.Vector2(r, y)), 9).applyMatrix4(turn), steel);
    const petals = 6;
    for (let i = 0; i < petals; i++) {
      const g = leaf(h - ((i + n) % 3) * 1.1, h * 0.3 + ((i + n) % 3) * 0.25, 1.02, 0.35);
      g.rotateY((i / petals) * Math.PI * 2 + n * 0.7).applyMatrix4(turn);
      mesh(b, g, petal);
    }
    block(b, x, z, 0.55, 0.55, 6);
    if (n % 3 === 1) b.light(0xff4fa8, 34, 28, X(x), h * 0.55, Z(z), 0);
    if (n % 4 === 3) yield 'shade trees';
  }
}

// ---------------------------------------------------------------------------------------------------------------- the water

function* water(b: DistrictBuilder): Generator<string> {
  const weathered = std(b, { color: 0x5a4a42, roughness: 0.65, metalness: 0.35 });
  const curb = std(b, { color: 0x8f867b, roughness: 0.8 });
  const falls = picture(b, 256, 256, (g) => {
    fill(g, '#9fb6bd', 0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      g.globalAlpha = 0.12 + b.rand() * 0.4;
      const x = b.rand() * 256;
      const y = b.rand() * 256;
      const h = 14 + b.rand() * 70;
      for (const dy of [0, -256]) fill(g, b.rand() < 0.62 ? '#eef7f9' : '#5f7a82', x, y + dy, 1 + b.rand() * 2.4, h);
    }
    g.globalAlpha = 1;
  });
  const sheet = lit(b, { map: falls, emissive: 0xffffff, emissiveMap: falls, transparent: true, opacity: 0.88, roughness: 0.35 }, 0.02, 0.42);
  const pool = lit(b, { color: 0x6c98a4, emissive: 0x9fd8e8, roughness: 0.08, metalness: 0.25 }, 0.02, 0.4);
  // moving things stay out of the bake: on the district's own scene
  const moving = new THREE.Group();
  b.scene.add(moving);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(b.res.geometry(g), m);
    o.position.set(x, y, z);
    moving.add(o);
    return o;
  };
  const jets: [number, number, number][] = [];
  for (const w of WATER) {
    const [mx, len] = [(w.x0 + w.x1) / 2, w.x0 - w.x1];
    slab(b, X(w.x1), X(w.x0), 0, WATER_H, Z(w.z) - 0.16, Z(w.z) + 0.16, weathered);
    slab(b, X(w.x1) - 0.1, X(w.x0) + 0.1, WATER_H, WATER_H + 0.1, Z(w.z) - 0.24, Z(w.z) + 0.24, weathered);
    block(b, mx, w.z, len / 2, 0.2, WATER_H);
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(len - 0.2, WATER_H - 0.15);
      const uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (len / 3.2), uv.getY(i));
      if (s < 0) g.rotateY(Math.PI);
      add(g, sheet, X(mx), WATER_H / 2, Z(w.z) + s * 0.19);
      // the trough it falls into
      slab(b, X(w.x1), X(w.x0), 0, 0.34, Z(w.z) + s * 1.15 - 0.12, Z(w.z) + s * 1.15 + 0.12, curb);
      for (const e of [w.x0, w.x1]) slab(b, X(e) - 0.12, X(e) + 0.12, 0, 0.34, Z(w.z) - 1.2, Z(w.z) + 1.2, curb);
      block(b, mx, w.z + s * 0.7, len / 2, 0.55, 0.34);
      const p = mesh(b, new THREE.PlaneGeometry(len - 0.2, 0.9).rotateX(-Math.PI / 2), pool, X(mx), 0.27, Z(w.z) + s * 0.62);
      p.castShadow = false;
    }
    b.light(0x9fdcff, 14, 24, X(mx), 3.2, Z(w.z) + (w.z < 1260 ? 5 : -5), 0);
  }
  yield 'water walls';

  // the letters on the Boulevard, standing in a pool with low jets before them
  const { x, z, w, h } = LETTERS;
  slab(b, X(x) - 1.9, X(x) + 2.6, 0, 0.36, Z(z) - w / 2 - 0.9, Z(z) + w / 2 + 0.9, curb);
  mesh(b, new THREE.PlaneGeometry(4, w + 1.3).rotateX(-Math.PI / 2), pool, X(x) + 0.35, 0.375, Z(z)).castShadow = false;
  b.collider(X(x) - 1.9, X(x) + 2.6, Z(z) - w / 2 - 0.9, Z(z) + w / 2 + 0.9, 0, 0.36);
  const white = lit(b, { color: 0xf1ede6, emissive: 0xfff1dc, roughness: 0.5 }, 0.02, 0.4);
  const letter = (outline: readonly (readonly [number, number])[], hole?: readonly (readonly [number, number])[]) => {
    const s = new THREE.Shape(outline.map(([a, c]) => new THREE.Vector2(a, c)));
    if (hole) s.holes.push(new THREE.Path(hole.map(([a, c]) => new THREE.Vector2(a, c))));
    return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
  };
  const shapes = [
    letter([[0, 0], [0.42, 0], [0.42, 0.85], [1.1, 0.85], [1.5, 1.2], [1.5, 1.95], [1.1, 2.3], [0, 2.3]], [[0.42, 1.25], [0.42, 1.9], [0.98, 1.9], [1.1, 1.75], [1.1, 1.4], [0.98, 1.25]]),
    letter([[0, 0], [0.44, 0], [0.58, 0.5], [1.16, 0.5], [1.3, 0], [1.74, 0], [1.1, 2.3], [0.64, 2.3]], [[0.69, 0.9], [0.87, 1.6], [1.05, 0.9]]),
    letter([[0, 0], [0.42, 0], [0.42, 0.82], [0.72, 0.82], [1.12, 0], [1.6, 0], [1.14, 0.92], [1.5, 1.25], [1.5, 1.95], [1.1, 2.3], [0, 2.3]], [[0.42, 1.22], [0.42, 1.9], [0.98, 1.9], [1.1, 1.75], [1.1, 1.37], [0.98, 1.22]]),
    letter([[0, 0], [0.42, 0], [0.42, 0.75], [0.62, 0.98], [1.16, 0], [1.66, 0], [0.92, 1.33], [1.6, 2.3], [1.1, 2.3], [0.42, 1.36], [0.42, 2.3], [0, 2.3]]),
  ];
  // read from the street: left to right runs north from the south end
  for (const [i, g] of shapes.entries()) mesh(b, g.rotateY(Math.PI / 2), white, X(x) - 0.25, 0.36, Z(z) + w / 2 - 0.55 - i * 2.1);
  b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - w / 2 + 0.2, Z(z) + w / 2 - 0.4, 0.36, 0.36 + h, true);
  for (let i = 0; i < 11; i++) jets.push([x + 1.6, z - w / 2 + 0.1 + (i * (w - 0.2)) / 10, 0.38]);
  for (const q of WATER) for (let i = 0; i < 9; i++) jets.push([q.x0 - 2 - (i * (q.x0 - q.x1 - 4)) / 8, q.z + (q.z < 1260 ? 0.7 : -0.7), 0.27]);
  const froth = lit(b, { color: 0xf4fbff, emissive: 0xe6f6ff, transparent: true, opacity: 0.72, roughness: 0.4 }, 0.1, 1);
  const spout = b.res.geometry(new THREE.CylinderGeometry(0.05, 0.13, 1, 6).translate(0, 0.5, 0));
  const plume = new THREE.InstancedMesh(spout, froth, jets.length);
  plume.frustumCulled = false;
  moving.add(plume);
  const m = new THREE.Matrix4();
  const middle = v3(X(-75) + b.frame.x, b.frame.y, Z(1262) + b.frame.z);
  const flow = (t: number) => {
    falls.offset.y = (t * 0.62) % 1;
    for (const [i, [jx, jz, y]] of jets.entries()) {
      const tall = 0.42 + 0.3 * Math.max(0, Math.sin(t * 1.3 - i * 0.55)) + 0.05 * Math.sin(t * 9 + i * 2.3);
      plume.setMatrixAt(i, m.makeScale(1, tall, 1).setPosition(X(jx), y, Z(jz)));
    }
    plume.instanceMatrix.needsUpdate = true;
  };
  flow(0);
  b.every((_dt, t) => {
    if (viewer.cat.distanceTo(middle) < 260) flow(t);
  });
  yield 'park water';
}

// ---------------------------------------------------------------------------------------------------------------- the dancer

/** Forty feet of steel mesh: she stands on one foot, the other leg drawn up behind her, one arm out and one lifted. */
function* dancer(b: DistrictBuilder): Generator<string> {
  const net = picture(b, 256, 256, (g) => {
    fill(g, '#a9a49b', 0, 0, 256, 256);
    g.strokeStyle = '#6a655e';
    g.lineWidth = 3;
    const N = 8;
    const s = 256 / N;
    const jig = Array.from({ length: N * N }, () => [(b.rand() - 0.5) * 12, (b.rand() - 0.5) * 12]);
    const p = (i: number, j: number) => [i * s + jig[((j + N) % N) * N + ((i + N) % N)][0], j * s + jig[((j + N) % N) * N + ((i + N) % N)][1]];
    g.beginPath();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) for (const [di, dj] of [[1, 0], [0, 1], [1, 1]]) {
      g.moveTo(p(i, j)[0], p(i, j)[1]);
      g.lineTo(p(i + di, j + dj)[0], p(i + di, j + dj)[1]);
    }
    g.stroke();
  });
  const skin = lit(b, { map: net, emissive: 0xffffff, emissiveMap: net, roughness: 0.55, metalness: 0.4 }, 0, 0.9);
  const figure = new THREE.Group();
  /** A limb through these points, as thick as each says. */
  const limb = (pts: readonly (readonly [number, number, number, number])[], sides = 12) => {
    const line = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => v3(x, y, z)), false, 'centripetal');
    const N = (pts.length - 1) * 5;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const thick = (t: number) => {
      const f = t * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(f));
      const k = (f - i) * (f - i) * (3 - 2 * (f - i));
      return pts[i][3] * (1 - k) + pts[i + 1][3] * k;
    };
    for (let i = 0; i <= N; i++) {
      const c = line.getPoint(i / N);
      const d = line.getTangent(i / N);
      const side = v3(0, 0, 1).cross(d).normalize();
      const up = d.clone().cross(side);
      const r = thick(i / N);
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        const q = c.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r * 0.86);
        pos.push(q.x, q.y, q.z);
        uv.push((k / sides) * Math.max(1, Math.round(r * 3)), (i / N) * line.getLength() * 0.5);
        if (i < N && k < sides) {
          const o = i * (sides + 1) + k;
          idx.push(o, o + 1, o + sides + 1, o + 1, o + sides + 2, o + sides + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    figure.add(new THREE.Mesh(b.res.geometry(g), skin));
  };
  const ball = (x: number, y: number, z: number, r: number, sy = 1) => {
    const o = new THREE.Mesh(b.res.geometry(new THREE.SphereGeometry(r, 16, 12)), skin);
    o.position.set(x, y, z);
    o.scale.y = sy;
    figure.add(o);
  };
  // she faces +z; the standing leg, the hip pushed out, the body bending back over it
  limb([[0.55, 0.12, 0.7, 0.16], [0.42, 0.2, 0.2, 0.27], [0.3, 0.55, 0, 0.26], [0.22, 1.9, 0.08, 0.44], [0.1, 3.1, 0.22, 0.4], [-0.1, 4.5, 0.12, 0.66], [-0.2, 5.7, 0, 0.78]]);
  limb([[0.55, 5.8, 0, 0.72], [1.35, 5.1, 0.75, 0.66], [2.05, 4.3, 1.25, 0.42], [1.6, 3.95, 0.3, 0.42], [0.9, 3.6, -0.9, 0.24], [0.6, 3.35, -1.4, 0.2], [0.3, 3.0, -1.7, 0.1]]);
  limb([[0.18, 5.4, 0, 0.85], [0.2, 6.1, 0, 1.02], [0.02, 7.1, 0.04, 0.72], [-0.15, 8, 0.06, 0.9], [-0.18, 8.8, 0, 0.98], [-0.12, 9.35, -0.02, 0.6], [-0.05, 9.8, 0, 0.29], [0, 10.25, 0.05, 0.3]], 16);
  limb([[0.65, 9.05, 0, 0.34], [1.7, 9.2, 0.1, 0.27], [2.75, 9.35, 0.3, 0.22], [2.95, 10.4, 0.3, 0.19], [2.8, 11.5, 0.2, 0.12], [2.65, 12.2, 0.3, 0.06]]);
  limb([[-0.95, 9.05, 0, 0.34], [-2.0, 8.5, -0.1, 0.27], [-3.0, 7.9, 0, 0.21], [-4.1, 7.9, 0.2, 0.15], [-4.7, 8.1, 0.3, 0.12], [-5.2, 8.0, 0.5, 0.05]]);
  // the head a little back, a jaw, and short hair swept behind
  limb([[0.02, 10.2, 0.1, 0.24], [0.06, 10.5, 0.24, 0.4], [0.08, 10.9, 0.16, 0.56], [0.08, 11.3, 0.02, 0.52], [0.06, 11.6, -0.1, 0.2]], 14);
  limb([[0.06, 11.62, 0.12, 0.16], [0.05, 11.55, -0.3, 0.46], [0.02, 11.1, -0.52, 0.44], [-0.02, 10.6, -0.62, 0.26], [-0.04, 10.3, -0.72, 0.06]], 12);
  ball(0.08, 10.88, 0.72, 0.09, 1.5);
  figure.position.set(X(DANCER.x), 0.42, Z(DANCER.z));
  figure.rotation.y = Math.PI / 2 - 0.35; // she looks down the park to the Boulevard
  figure.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  b.root.add(figure);
  const plinth = std(b, { color: 0x4a443d, roughness: 0.8 });
  mesh(b, new THREE.CylinderGeometry(3.1, 3.2, 0.42, 28), plinth, X(DANCER.x), 0.21, Z(DANCER.z));
  block(b, DANCER.x, DANCER.z, 2.3, 2.3, 0.42, false);
  block(b, DANCER.x, DANCER.z, 0.7, 0.7, 11);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    b.seat({ kind: 'bench', x: X(DANCER.x) + Math.cos(a) * 2.9, y: 0, z: Z(DANCER.z) + Math.sin(a) * 2.9, h: 0.42, yaw: Math.atan2(Math.cos(a), Math.sin(a)), furniture: true });
  }
  // the lamps inside her go slowly through the colours
  const tone = new THREE.Color();
  b.every((_dt, t) => {
    skin.emissive.copy(tone.setHSL((0.82 + t * 0.02) % 1, 0.8, 0.55));
  });
  b.light(0xd05cff, 60, 32, X(DANCER.x) + 3, 6, Z(DANCER.z) + 3, 0);
  yield 'the dancer';
}

// ---------------------------------------------------------------------------------------------------------------- the restaurants

const BRICK = (g: Ctx, w: number, h: number, base: string, tones: readonly string[], joint: string, roll: () => number) => {
  fill(g, joint, 0, 0, w, h);
  const [bw, bh] = [32, 12];
  for (let j = 0; j * bh < h; j++) for (let i = -1; i * bw < w; i++) fill(g, roll() < 0.7 ? base : tones[Math.floor(roll() * tones.length)], i * bw + (j % 2) * 16 + 1, j * bh + 1, bw - 2, bh - 2);
};

function table(b: DistrictBuilder, wood: THREE.Material, iron: THREE.Material, x: number, z: number, y = 0, len = 2.6): void {
  slab(b, X(x) - len / 2, X(x) + len / 2, y + 0.72, y + 0.79, Z(z) - 0.42, Z(z) + 0.42, wood);
  for (const s of [-1, 1]) {
    slab(b, X(x) - len / 2, X(x) + len / 2, y + 0.42, y + 0.48, Z(z) + s * 0.85 - 0.17, Z(z) + s * 0.85 + 0.17, wood);
    slab(b, X(x) + s * (len / 2 - 0.3) - 0.05, X(x) + s * (len / 2 - 0.3) + 0.05, y, y + 0.72, Z(z) - 0.36, Z(z) + 0.36, iron);
    slab(b, X(x) + s * (len / 2 - 0.3) - 0.04, X(x) + s * (len / 2 - 0.3) + 0.04, y, y + 0.42, Z(z) - 0.95, Z(z) + 0.95, iron);
    b.collider(X(x) - len / 2, X(x) + len / 2, Z(z) + s * 0.85 - 0.17, Z(z) + s * 0.85 + 0.17, y, y + 0.48);
    for (const u of [-0.75, 0, 0.75]) b.seat({ kind: 'bench', x: X(x) + u, y, z: Z(z) + s * 0.85, h: 0.48, yaw: s > 0 ? Math.PI : 0, furniture: true, exitBack: true });
  }
  b.collider(X(x) - len / 2, X(x) + len / 2, Z(z) - 0.42, Z(z) + 0.42, y, y + 0.79);
}

/** Beerhaus: a long low brick hall, three doors rolled up on the plaza, an arched tin canopy over the middle one, long tables and the taps along the back. */
function* beerhaus(b: DistrictBuilder, glow: Glow, sheet: Sheet, roll: () => number): Generator<string> {
  const { x0, x1, z0, z1, h } = HALL;
  const brickMap = picture(b, 256, 256, (g) => BRICK(g, 256, 256, '#6d4a40', ['#7d574a', '#5a3b34', '#85655a', '#4f3a38'], '#988b80', roll));
  const brick = std(b, { map: brickMap, roughness: 0.95 });
  const inner = lit(b, { map: brickMap, emissive: 0xffffff, emissiveMap: brickMap, roughness: 0.95 }, 0.2, 0.34);
  const iron = std(b, { color: 0x24252a, roughness: 0.5, metalness: 0.55 });
  const wood = std(b, { color: 0x7a5535, roughness: 0.7 });
  const roofing = std(b, { color: 0x74777a, roughness: 0.6, metalness: 0.4 });
  const floor = lit(b, { color: 0x837a70, emissive: 0x837a70, roughness: 0.6 }, 0.12, 0.2);
  const bulb = lit(b, { color: 0xfff0d0, emissive: 0xffd89a, roughness: 0.4 }, 0.5, 1.6);
  /** A brick box whose picture keeps its scale. */
  const wall = (ax: number, bx: number, y0: number, y1: number, az: number, bz: number, m: THREE.Material = brick) => {
    const g = new THREE.BoxGeometry(bx - ax, y1 - y0, bz - az);
    const [p, n, uv] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv')];
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 2.6, (Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i)) / 1.8);
    mesh(b, g, m, X((ax + bx) / 2), (y0 + y1) / 2, Z((az + bz) / 2));
  };
  const DOORS = [[-197.5, -190.5], [-188, -180], [-177.5, -170.5]] as const;
  const LINTEL = 3.7;
  // the front, open at the three doors
  let from: number = x0;
  for (const [a, c] of DOORS) {
    wall(from, a, 0, h, z0, z0 + 0.5);
    b.collider(X(from), X(a), Z(z0), Z(z0 + 0.5), 0, h, true);
    wall(a, c, LINTEL, h, z0, z0 + 0.5);
    b.collider(X(a), X(c), Z(z0), Z(z0 + 0.5), LINTEL, h, true);
    slab(b, X(a), X(c), LINTEL - 0.32, LINTEL, Z(z0) - 0.1, Z(z0) + 0.55, iron); // the rolled-up door in its box
    for (const e of [a, c]) slab(b, X(e) - 0.08, X(e) + 0.08, 0, LINTEL, Z(z0) - 0.06, Z(z0) + 0.56, iron);
    from = c;
  }
  wall(from, x1, 0, h, z0, z0 + 0.5);
  b.collider(X(from), X(x1), Z(z0), Z(z0 + 0.5), 0, h, true);
  for (const [a, c] of [[x0, x0 + 0.5], [x1 - 0.5, x1]] as const) {
    wall(a, c, 0, h, z0 + 0.5, z1);
    b.collider(X(a), X(c), Z(z0 + 0.5), Z(z1), 0, h, true);
  }
  wall(x0 + 0.5, x1 - 0.5, 0, h, z1 - 0.4, z1, inner);
  b.collider(X(x0), X(x1), Z(z1 - 0.4), Z(z1), 0, h, true);
  for (const e of [x0 + 0.52, x1 - 0.56]) wall(e, e + 0.04, 0, h - 0.4, z0 + 0.5, z1 - 0.4, inner);
  slab(b, X(x0) - 0.4, X(x1) + 0.4, h, h + 0.35, Z(z0) - 0.6, Z(z1) + 0.2, roofing);
  b.collider(X(x0) - 0.4, X(x1) + 0.4, Z(z0) - 0.6, Z(z1) + 0.2, h, h + 0.35);
  slab(b, X(x0) + 0.5, X(x1) - 0.5, 0.02, 0.055, Z(z0), Z(z1) - 0.4, floor);
  const dark = std(b, { color: 0x3a3430, roughness: 0.9 });
  slab(b, X(x0) + 0.5, X(x1) - 0.5, h - 0.12, h, Z(z0) + 0.5, Z(z1) - 0.4, dark);
  for (let x = x0 + 3; x < x1; x += 4.3) slab(b, X(x) - 0.12, X(x) + 0.12, h - 0.55, h - 0.12, Z(z0) + 0.5, Z(z1) - 0.4, wood);
  yield 'beerhaus walls';

  // the taps: a long bar before a lit wall of glasses, three screens over it
  const bar = { x0: -196, x1: -172, z: 1300.4 };
  slab(b, X(bar.x0), X(bar.x1), 0.05, 1.08, Z(bar.z), Z(bar.z) + 0.7, wood);
  slab(b, X(bar.x0) - 0.15, X(bar.x1) + 0.15, 1.08, 1.15, Z(bar.z) - 0.2, Z(bar.z) + 0.75, iron);
  b.collider(X(bar.x0) - 0.15, X(bar.x1) + 0.15, Z(bar.z) - 0.2, Z(bar.z) + 0.75, 0, 1.15);
  const steel = std(b, { color: 0xc8ccd0, roughness: 0.25, metalness: 0.8 });
  for (let x = bar.x0 + 3; x < bar.x1 - 2; x += 6) {
    slab(b, X(x), X(x) + 2, 1.5, 1.66, Z(bar.z) + 0.36, Z(bar.z) + 0.5, steel);
    for (const e of [0.15, 1.85]) slab(b, X(x + e) - 0.04, X(x + e) + 0.04, 1.15, 1.5, Z(bar.z) + 0.38, Z(bar.z) + 0.48, steel);
    for (let k = 0; k < 8; k++) slab(b, X(x) + 0.14 + k * 0.24, X(x) + 0.2 + k * 0.24, 1.66, 1.98, Z(bar.z) + 0.4, Z(bar.z) + 0.46, k % 2 ? wood : iron);
  }
  const back = sheet.cell(900, 150, (g, w, hh) => {
    fill(g, '#2a1d16', 0, 0, w, hh);
    for (const y of [48, 96, 144]) {
      fill(g, '#ffcf87', 0, y - 44, w, 4);
      for (let x = 4; x < w; x += 9) {
        const t = ['#e8b23a', '#f3e2b0', '#8a4a1c', '#2f6a3a', '#d8d8d0', '#b8341f'][Math.floor(roll() * 6)];
        fill(g, t, x, y - 12 - roll() * 18, 6, 32);
      }
      fill(g, '#6b4527', 0, y, w, 6);
    }
  });
  const face = (c: ReturnType<Sheet['cell']>, ax: number, bx: number, y0: number, y1: number, z: number) => sheet.quad(c, [X(bx), y1, Z(z)], [X(ax), y1, Z(z)], [X(ax), y0, Z(z)], [X(bx), y0, Z(z)]);
  face(back, bar.x0, bar.x1, 1.15, 3, z1 - 0.44);
  for (const [i, x] of [-193, -184, -175].entries()) {
    const game = sheet.cell(300, 160, (g, w, hh) => {
      fill(g, ['#1f7a35', '#dfe8ee', '#2a6fb8'][i], 0, 0, w, hh);
      g.strokeStyle = i === 1 ? '#c8303a' : '#ffffff';
      g.lineWidth = 4;
      g.strokeRect(14, 14, w - 28, hh - 48);
      g.beginPath();
      g.moveTo(w / 2, 14);
      g.lineTo(w / 2, hh - 34);
      g.stroke();
      for (let k = 0; k < 14; k++) disc(g, k % 2 ? '#1a1a1a' : '#d8a21c', 24 + roll() * (w - 48), 24 + roll() * (hh - 80), 5);
      fill(g, '#101418', 0, hh - 28, w, 28);
      type(g, ['VGK 3  LAK 2  3RD 04:12', 'POWER PLAY  1:22', 'LV 21  DEN 17  4TH'][i], w / 2, hh - 13, w * 0.92, 20, { color: '#ffffff' });
    });
    slab(b, X(x) - 1.75, X(x) + 1.75, 3.45, 5.35, Z(z1) - 0.62, Z(z1) - 0.5, iron);
    face(game, x - 1.65, x + 1.65, 3.52, 5.28, z1 - 0.64);
  }
  for (let i = 0; i < 9; i++) {
    const x = bar.x0 + 1.4 + i * 2.65;
    mesh(b, new THREE.CylinderGeometry(0.2, 0.2, 0.07, 10), wood, X(x), 0.76, Z(bar.z) - 0.75);
    mesh(b, new THREE.CylinderGeometry(0.035, 0.16, 0.72, 6), iron, X(x), 0.38, Z(bar.z) - 0.75);
    b.seat({ kind: 'stool', x: X(x), y: 0.05, z: Z(bar.z) - 0.75, h: 0.74, yaw: 0, exitBack: true });
  }
  for (const [x, z] of [[-194, 1292.4], [-189, 1292.4], [-179, 1292.4], [-174, 1292.4], [-194, 1296.4], [-174, 1296.4]]) table(b, wood, iron, x, z, 0.05);
  // strings of bulbs over the tables
  for (const z of [1291.2, 1294.4, 1297.6]) for (let x = x0 + 1.6; x < x1 - 1; x += 1.5) mesh(b, new THREE.SphereGeometry(0.075, 6, 5), bulb, X(x), 4.6 - 0.35 * Math.sin((((x - x0) % 8) / 8) * Math.PI), Z(z)).castShadow = false;
  for (const [i, x] of [-190, -178.5].entries()) {
    const p = buildHuman(311 + i * 17, 'tourist', 'none', { shirt: 0x1b1b1e });
    p.group.position.set(X(x), 0.055, Z(bar.z) + 1.35);
    p.group.rotation.y = Math.PI;
    b.scene.add(p.group);
  }
  shop(b, ORIGIN, -184, bar.z - 1.2, 'Beerhaus', 'beer, brats and a pretzel', 'beerhaus-park');
  b.shopSpots[b.shopSpots.length - 1].end = b.toWorld(X(-174), 0, Z(bar.z - 1.2));
  b.light(0xffc98a, 34, 20, X(-191), 4.4, Z(1295), 0.8);
  b.light(0xffc98a, 34, 20, X(-177), 4.4, Z(1295), 0.8);
  yield 'beerhaus bar';

  // outside: the arched canopy on its posts, the name on the roof, on the canopy, and down the wall
  const arch = new THREE.CylinderGeometry(7.2, 7.2, 4.4, 20, 1, true, -0.62, 1.24).rotateX(-Math.PI / 2);
  const tin = std(b, { color: 0x9a9ea2, roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide });
  mesh(b, arch, tin, X(-184), 5.35 - 7.2, Z(z0) - 2.2);
  for (const s of [-1, 1]) {
    slab(b, X(-184) + s * 4.1 - 0.1, X(-184) + s * 4.1 + 0.1, 0, 4.05, Z(z0) - 4.2, Z(z0) - 4, iron);
    block(b, -184 + s * 4.1, z0 - 4.1, 0.12, 0.12, 4);
  }
  const letters = (text: string, w: number, hh: number, color: string, turn = 0): ReturnType<Sheet['cell']> =>
    sheet.cell(w, hh, (g, cw, ch) => {
      g.clearRect(0, 0, cw, ch);
      type(g, text, cw / 2, ch / 2, (turn ? ch : cw) * 0.96, (turn ? cw : ch) * 0.92, { color, turn });
    });
  const roofName = letters('BEERHAUS', 760, 120, '#f2ede2');
  face(roofName, -179, -169.4, h + 0.4, h + 1.95, z0 - 0.4);
  face(letters('BEERHAUS', 380, 64, '#f6f1e6'), -187, -181, 5.5, 6.45, z0 - 4.35);
  face(letters('BEERHAUS', 96, 520, '#f2ede2', -Math.PI / 2), -180, -178.9, 1.2, 6.6, z0 - 0.14);
  slab(b, X(-179), X(-169.4), h + 0.35, h + 0.42, Z(z0) - 0.42, Z(z0) - 0.34, iron);
  for (const y of [h - 0.12]) glow.line(v3(X(x0), y, Z(z0) - 0.65), v3(X(x1), y, Z(z0) - 0.65), WARM);
  for (const [x, z] of GARDEN) table(b, wood, iron, x, z);
  yield 'beerhaus';
}

/** The rest of the row, the pink stand, Shake Shack in the casino's corner, and what stands at the arena end. */
function* row(b: DistrictBuilder, glow: Glow, sheet: Sheet, roll: () => number): Generator<string> {
  const iron = std(b, { color: 0x24252a, roughness: 0.5, metalness: 0.55 });
  const stucco = std(b, { color: 0xb9ac9a, roughness: 0.95 });
  const char = std(b, { color: 0x2e2b29, roughness: 0.85 });
  const roofing = std(b, { color: 0x8b8a86, roughness: 0.7, metalness: 0.2 });
  const face = (c: ReturnType<Sheet['cell']>, ax: number, bx: number, y0: number, y1: number, z: number) => sheet.quad(c, [X(bx), y1, Z(z)], [X(ax), y1, Z(z)], [X(ax), y0, Z(z)], [X(bx), y0, Z(z)]);
  const name = (text: string, w: number, h: number, color: string, font?: string, back?: string) =>
    sheet.cell(w, h, (g, cw, ch) => {
      if (back) fill(g, back, 0, 0, cw, ch);
      else g.clearRect(0, 0, cw, ch);
      type(g, text, cw / 2, ch / 2, cw * 0.92, ch * 0.86, { color, ...(font ? { font } : {}) });
    });
  const window_ = (ax: number, bx: number, z: number, tall: number, paint: Paint) => face(sheet.cell(Math.min(1600, (bx - ax) * 42), tall * 42, paint), ax, bx, 0.05, tall + 0.05, z - 0.06);
  const house = (x0: number, x1: number, z0: number, z1: number, h: number, m: THREE.Material) => {
    slab(b, X(x0), X(x1), 0, h, Z(z0), Z(z1), m);
    b.collider(X(x0), X(x1), Z(z0), Z(z1), 0, h);
  };

  // ---- under the roof's east half: Beerhaus's kitchen, Top Round, Luke's Lobster
  const { lukes, round, wing } = FRONTS;
  house(wing.x0, wing.x1, wing.z, 1303.6, 5.6, char);
  house(round.x0, round.x1, round.z, 1303.6, 5.6, stucco);
  house(lukes.x0, lukes.x1, lukes.z, 1303.6, 5.6, std(b, { color: 0x34505e, roughness: 0.8 }));
  window_(wing.x0 + 1, wing.x1 - 1, wing.z, 3.2, glass({ goods: 'tables', metres: wing.x1 - wing.x0 - 2, tall: 3.2, room: '#ffcf8f', frame: '#1f1f22' }));
  window_(round.x0 + 0.8, round.x1 - 0.8, round.z, 3.2, glass({ goods: 'counter', metres: round.x1 - round.x0 - 1.6, tall: 3.2, door: 0.5, room: '#ffe2b0', frame: '#8a1f22', paint: ['#d8352a', '#f3e6cf', '#8a5a30'] }));
  window_(lukes.x0 + 0.8, lukes.x1 - 0.8, lukes.z, 3.2, glass({ goods: 'counter', metres: lukes.x1 - lukes.x0 - 1.6, tall: 3.2, door: 0.5, room: '#f2f6ff', frame: '#e8ecee', paint: ['#d83a2a', '#ffffff', '#2f6a8a'] }));
  const slab_ = "900 100px 'Rockwell Extra Bold', 'Rockwell', Georgia, serif";
  face(name('TOP ROUND', 520, 110, '#fff3df', slab_, '#a3211f'), -146, -135.4, 3.7, 5.2, round.z - 0.12);
  face(name('Luke’s Lobster', 460, 100, '#ffffff', slab_, '#17384a'), -129.4, -119.6, 3.7, 5.2, lukes.z - 0.12);
  shop(b, ORIGIN, (round.x0 + round.x1) / 2, round.z - 1.1, 'Top Round', 'roast beef and custard', 'top-round');
  shop(b, ORIGIN, (lukes.x0 + lukes.x1) / 2, lukes.z - 1.1, "Luke's Lobster", 'lobster rolls', 'lukes-lobster');
  // the long roof over all of it, on steel posts
  for (const [x0, x1, z0, z1] of [[-167.4, -117.2, 1287.8, 1300], [-240.6, -201, 1294, 1303], [-240.6, -225.4, 1303, 1321], [-225.4, -209, 1303, 1307]] as const) {
    slab(b, X(x0), X(x1), 5.9, 6.2, Z(z0), Z(z1), roofing);
    glow.line(v3(X(x0), 5.86, Z(z0)), v3(X(x1), 5.86, Z(z0)), WARM);
  }
  for (let x = -160.4; x < -117; x += 7.6) {
    slab(b, X(x) - 0.12, X(x) + 0.12, 0, 5.9, Z(1288.1), Z(1288.34), iron);
    block(b, x, 1288.22, 0.14, 0.14, 5.9);
  }
  for (let x = -239; x < -202; x += 7.2) {
    slab(b, X(x) - 0.12, X(x) + 0.12, 0, 5.9, Z(1294.2), Z(1294.44), iron);
    block(b, x, 1294.32, 0.14, 0.14, 5.9);
  }
  // bulbs over the beer garden
  for (const z of [1289, 1292.4]) for (let x = -238; x < -203; x += 1.1) glow.point(X(x), 4.6 - 0.5 * Math.sin((((x + 238) % 7) / 7) * Math.PI), Z(z), WARM);
  house(-231, -201.4, 1300, 1318, 5.7, char);
  const mural = sheet.cell(900, 200, (g, w, h) => {
    fill(g, '#22303a', 0, 0, w, h);
    for (let i = 0; i < 22; i++) {
      g.globalAlpha = 0.85;
      disc(g, ['#d8352a', '#e8a83a', '#2f8a7a', '#f2e6cf', '#7a3a8a'][i % 5], roll() * w, roll() * h, 16 + roll() * 46);
    }
    g.globalAlpha = 1;
    type(g, 'THE PARK', w / 2, h / 2, w * 0.7, h * 0.7, { color: '#fff8ea', edge: '#1a232b', font: slab_ });
  });
  face(mural, -229, -204, 0.4, 5.3, 1299.9);
  yield 'park shops';

  // ---- the steak house at the west end: black steel and glass
  const { nusret } = FRONTS;
  house(nusret.x0, nusret.x1, nusret.z, 1321, 7.4, char);
  slab(b, X(nusret.x0) - 0.5, X(nusret.x1) + 0.5, 7.4, 7.8, Z(nusret.z) - 2.6, Z(1321.2), iron);
  window_(nusret.x0 + 2, nusret.x1 - 2, nusret.z, 4.2, glass({ goods: 'tables', metres: nusret.x1 - nusret.x0 - 4, tall: 4.2, door: 0.5, room: '#ffb765', frame: '#111113', paint: ['#d8b06a', '#6a2a1a', '#f0e0c0'] }));
  face(name('NUSR-ET', 640, 110, '#f0c877', "700 100px Georgia, 'Times New Roman', serif", '#0f0f10'), -265, -253, 4.9, 6.9, nusret.z - 0.14);
  shop(b, ORIGIN, -259, nusret.z - 1.1, 'Nusr-Et Steakhouse', 'steak, salted from a height', 'nusret-park');
  glow.line(v3(X(nusret.x0), 7.36, Z(nusret.z) - 2.6), v3(X(nusret.x1), 7.36, Z(nusret.z) - 2.6), WARM);

  // ---- Shake Shack, in the foot of the casino's corner tower
  const shack = 1304.12;
  window_(-100, -80, shack, 3.6, glass({ goods: 'counter', metres: 20, tall: 3.6, door: 0.5, room: '#fff0cf', frame: '#2b2d2c', paint: ['#5fae3a', '#e8e4d8', '#c98a3a'] }));
  const shackName = name('SHAKE SHACK', 760, 100, '#8ee05a', undefined, '#1d1f1e');
  face(shackName, -96.5, -83.5, 4, 5.7, shack - 2.86);
  const burger = sheet.cell(140, 700, (g, w, h) => {
    fill(g, '#1d1f1e', 0, 0, w, h);
    g.fillStyle = '#7ed04a';
    g.beginPath();
    g.roundRect(26, 40, w - 52, 38, [30, 30, 4, 4]);
    g.fill();
    fill(g, '#7ed04a', 22, 86, w - 44, 9);
    fill(g, '#7ed04a', 26, 102, w - 52, 12);
    g.beginPath();
    g.roundRect(26, 122, w - 52, 22, [2, 2, 14, 14]);
    g.fill();
    type(g, 'SHAKE SHACK', w / 2, h * 0.6, h * 0.72, w * 0.62, { color: '#f4f6f0', turn: -Math.PI / 2 });
  });
  face(burger, -101, -97.6, 8, 24, shack - 0.3);
  slab(b, X(-101.2), X(-97.4), 7.8, 24.2, Z(shack) - 0.26, Z(shack) - 0.02, iron);
  slab(b, X(-101), X(-79.4), 3.75, 3.95, Z(shack) - 2.8, Z(shack), iron);
  shop(b, ORIGIN, -90, shack - 1.1, 'Shake Shack', 'burgers and shakes', 'shake-shack-park');
  glow.line(v3(X(-101), 3.72, Z(shack) - 2.8), v3(X(-79.4), 3.72, Z(shack) - 2.8), new THREE.Color(0x9cff6a));
  b.light(0xe8ffd0, 10, 20, X(-90), 3.4, Z(1298.5), 0);
  yield 'park corner';

  // ---- the pink stand
  {
    const { x0, x1, z0, z1 } = KITTY;
    const pink = std(b, { color: 0xf070b0, roughness: 0.55, metalness: 0.1 });
    const pale = std(b, { color: 0xffd6ea, roughness: 0.6 });
    const hatch = { x0: -149.6, x1: -145.6, y0: 1.05, y1: 2.35 };
    slab(b, X(x0), X(x1), 0.12, 0.2, Z(z0), Z(z1), iron);
    slab(b, X(x0), X(x1), 2.72, 2.9, Z(z0), Z(z1), pink);
    slab(b, X(x0), X(x1), 0.2, 2.72, Z(z1) - 0.1, Z(z1), pink);
    for (const e of [x0, x1 - 0.1]) slab(b, X(e), X(e) + 0.1, 0.2, 2.72, Z(z0), Z(z1), pink);
    slab(b, X(x0), X(hatch.x0), 0.2, 2.72, Z(z0), Z(z0) + 0.1, pink);
    slab(b, X(hatch.x1), X(x1), 0.2, 2.72, Z(z0), Z(z0) + 0.1, pink);
    slab(b, X(hatch.x0), X(hatch.x1), 0.2, hatch.y0, Z(z0), Z(z0) + 0.1, pink);
    slab(b, X(hatch.x0), X(hatch.x1), hatch.y1, 2.72, Z(z0), Z(z0) + 0.1, pink);
    slab(b, X(hatch.x0) - 0.1, X(hatch.x1) + 0.1, hatch.y0, hatch.y0 + 0.06, Z(z0) - 0.4, Z(z0) + 0.7, pale);
    const flap = mesh(b, new THREE.BoxGeometry(4.1, 0.05, 1.5), pink, X(-147.6), 2.72, Z(z0) - 0.68);
    flap.rotation.x = 0.18;
    b.collider(X(x0), X(x1), Z(z0), Z(z1), 0, 2.9);
    const inside = lit(b, { color: 0xffd0e4, emissive: 0xffd0e4, roughness: 0.8 }, 0.2, 0.16);
    slab(b, X(x0) + 0.1, X(x1) - 0.1, 0.2, 2.7, Z(z1) - 0.16, Z(z1) - 0.1, inside);
    const cakes = [0xff8cc0, 0x7fd0d8, 0xfff0a8, 0xa8644a, 0xffffff];
    for (let i = 0; i < 14; i++) {
      const m = std(b, { color: cakes[i % 5], roughness: 0.6 });
      const cx = X(hatch.x0) + 0.3 + i * 0.26;
      if (i % 3 === 0) mesh(b, new THREE.TorusGeometry(0.075, 0.035, 6, 10).rotateX(Math.PI / 2), m, cx, hatch.y0 + 0.1, Z(z0) + 0.42);
      else mesh(b, new THREE.CylinderGeometry(0.08, 0.055, 0.12, 8), m, cx, hatch.y0 + 0.12, Z(z0) + 0.42);
    }
    const girl = buildHuman(77, 'tourist', 'none', { shirt: 0xff9ac8 });
    girl.group.position.set(X(-146.9), 0.2, Z(z0) + 1.35);
    girl.group.rotation.y = Math.PI;
    b.scene.add(girl.group);
    const bow = (g: Ctx, x: number, y: number, s: number) => {
      g.fillStyle = '#d81f7a';
      g.strokeStyle = '#4a1030';
      g.lineWidth = s * 0.08;
      for (const k of [-1, 1]) {
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + k * s * 0.5, y - s * 0.75, x + k * s * 1.2, y - s * 0.55, x + k * s * 1.05, y);
        g.bezierCurveTo(x + k * s * 1.2, y + s * 0.55, x + k * s * 0.5, y + s * 0.75, x, y);
        g.fill();
        g.stroke();
      }
      disc(g, '#ff7ab8', x, y, s * 0.26);
    };
    const stars = (g: Ctx, w: number, h: number) => {
      for (let i = 0; i < 26; i++) {
        const [x, y, r] = [roll() * w, roll() * h, 2 + roll() * 5];
        g.fillStyle = '#ffe8f4';
        g.beginPath();
        for (let k = 0; k < 8; k++) g[k ? 'lineTo' : 'moveTo'](x + Math.cos((k * Math.PI) / 4) * (k % 2 ? r * 0.3 : r), y + Math.sin((k * Math.PI) / 4) * (k % 2 ? r * 0.3 : r));
        g.fill();
      }
    };
    const welcome: Paint = (g, w, h, dark) => {
      fill(g, dark ? '#8a2c5c' : '#f070b0', 0, 0, w, h);
      stars(g, w, h);
      g.fillStyle = '#f2cf3a';
      g.beginPath();
      g.ellipse(w / 2, h * 0.58, w * 0.46, h * 0.34, 0, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 30; i++) disc(g, '#fffbe0', w / 2 + Math.cos((i / 30) * Math.PI * 2) * w * 0.43, h * 0.58 + Math.sin((i / 30) * Math.PI * 2) * h * 0.31, h * 0.014);
      g.fillStyle = dark ? '#b8b0a8' : '#fdfdfb';
      g.beginPath();
      g.ellipse(w / 2, h * 0.58, w * 0.39, h * 0.27, 0, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 7; i++) {
        const cx = w * (0.2 + i * 0.1);
        disc(g, '#ffffff', cx, h * 0.27, h * 0.06);
        type(g, 'WELCOME'[i], cx, h * 0.275, h * 0.08, h * 0.085, { color: '#e0207a' });
      }
      type(g, 'to Fabulous', w / 2, h * 0.45, w * 0.36, h * 0.1, { color: '#2fa8b8', font: "italic 700 100px 'Segoe Script', 'Brush Script MT', cursive" });
      type(g, 'HELLO KITTY', w / 2, h * 0.58, w * 0.62, h * 0.13, { color: '#26222a' });
      type(g, 'CAFE', w / 2, h * 0.72, w * 0.3, h * 0.12, { color: '#e0207a' });
      bow(g, w * 0.84, h * 0.17, h * 0.11);
    };
    const plain: Paint = (g, w, h, dark) => {
      fill(g, dark ? '#8a2c5c' : '#f070b0', 0, 0, w, h);
      stars(g, w, h);
      bow(g, w * 0.5, h * 0.36, h * 0.2);
      type(g, 'HELLO KITTY CAFE', w / 2, h * 0.76, w * 0.86, h * 0.17, { color: '#ffffff', edge: '#a01858' });
    };
    face(sheet.cell(380, 400, plain), x0 + 0.06, hatch.x0 - 0.1, 0.22, 2.7, z0 - 0.02);
    face(sheet.cell(440, 400, welcome), hatch.x1 + 0.1, x1 - 0.06, 0.22, 2.7, z0 - 0.02);
    const end = sheet.cell(400, 360, welcome);
    sheet.quad(end, [X(x1) + 0.02, 2.7, Z(z1)], [X(x1) + 0.02, 2.7, Z(z0)], [X(x1) + 0.02, 0.22, Z(z0)], [X(x1) + 0.02, 0.22, Z(z1)]);
    const rear = sheet.cell(900, 260, plain);
    sheet.quad(rear, [X(x0), 2.7, Z(z1) + 0.02], [X(x1), 2.7, Z(z1) + 0.02], [X(x1), 0.22, Z(z1) + 0.02], [X(x0), 0.22, Z(z1) + 0.02]);
    face(name('HELLO KITTY CAFE', 700, 90, '#ffffff'), -151.4, -143.2, 2.95, 3.7, z0 + 0.2);
    for (const [x, z] of [[-153, 1277], [-141.8, 1277.6], [-141.7, 1279]]) {
      mesh(b, new THREE.CylinderGeometry(0.3, 0.3, 0.9, 14), pink, X(x), 0.45, Z(z));
      for (const y of [0.3, 0.6]) mesh(b, new THREE.TorusGeometry(0.305, 0.02, 5, 14).rotateX(Math.PI / 2), pale, X(x), y, Z(z));
      block(b, x, z, 0.3, 0.3, 0.9, false);
    }
    shop(b, ORIGIN, -147.6, z0 - 1, 'Hello Kitty Cafe', 'treats and coffee', 'hello-kitty-cafe');
    b.light(0xff9ccc, 2, 12, X(-147), 3.6, Z(z0) - 4, 0);
  }
  yield 'the pink stand';

  // ---- tables with umbrellas, red chairs
  const red = std(b, { color: 0xc22a2e, roughness: 0.5, metalness: 0.2 });
  const cloth = std(b, { color: 0x6b2327, roughness: 0.9, side: THREE.DoubleSide });
  const cafe = (x: number, z: number, umbrella: boolean) => {
    mesh(b, new THREE.CylinderGeometry(0.46, 0.46, 0.04, 16), red, X(x), 0.74, Z(z));
    mesh(b, new THREE.CylinderGeometry(0.04, 0.28, 0.72, 8), iron, X(x), 0.36, Z(z));
    block(b, x, z, 0.42, 0.42, 0.76, false);
    if (umbrella) {
      mesh(b, new THREE.CylinderGeometry(0.03, 0.03, 2, 6), iron, X(x), 1.7, Z(z));
      mesh(b, new THREE.ConeGeometry(1.6, 0.55, 8, 1, true), cloth, X(x), 2.7, Z(z));
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const [cx, cz] = [X(x) + Math.sin(a) * 0.86, Z(z) + Math.cos(a) * 0.86];
      const at = (g: THREE.BufferGeometry, y: number, back: number) => mesh(b, g.rotateY(a), red, cx + Math.sin(a) * back, y, cz + Math.cos(a) * back);
      at(new THREE.BoxGeometry(0.42, 0.04, 0.42), 0.45, 0);
      at(new THREE.BoxGeometry(0.42, 0.42, 0.04), 0.72, 0.2);
      for (const [u, w] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) mesh(b, new THREE.BoxGeometry(0.03, 0.45, 0.03).translate(u, 0, w).rotateY(a), iron, cx, 0.225, cz);
      b.seat({ kind: 'chair', x: cx, y: 0, z: cz, h: 0.47, yaw: a + Math.PI, furniture: true, exitBack: true });
    }
  };
  for (const [x, z] of CAFE) cafe(x, z, true);
  for (const [i, [x, z]] of PATIO.entries()) cafe(x, z, i > 3);
  yield 'park tables';

  // ---- the lamps: a black mast, two heads on arms
  const beam = new Beams();
  const lampHead = lit(b, { color: 0xfff3dc, emissive: 0xffe2b0, roughness: 0.4 }, 0.05, 1.8);
  for (const [i, [x, z]] of LAMPS.entries()) {
    beam.add(v3(X(x), 0, Z(z)), v3(X(x), 6.4, Z(z)), 0.14);
    const a = i * 1.1;
    for (const s of [-1, 1]) {
      const [dx, dz] = [Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85];
      beam.add(v3(X(x), 6.1, Z(z)), v3(X(x) + dx, 6.35, Z(z) + dz), 0.07);
      mesh(b, new THREE.CylinderGeometry(0.2, 0.26, 0.12, 10), lampHead, X(x) + dx, 6.3, Z(z) + dz).castShadow = false;
    }
    block(b, x, z, 0.14, 0.14, 6.4);
    b.light(0xffd9a4, 40, 26, X(x), 5.8, Z(z), 0);
  }
  beam.build(b, iron);
  glow.point(X(-58), 3, Z(1254), MAGENTA);
  yield 'park lamps';
}

/** The doors round the plaza that belong to its neighbours' walls: Eataly, CVS and The Crack Shack on Park MGM's Boulevard side, Dolby Live's box office round
 *  the corner, Tom's Watch Bar in New York-New York's first house, and the arena's gate and box office. */
function* doors(b: DistrictBuilder, sheet: Sheet, roll: () => number): Generator<string> {
  const iron = std(b, { color: 0x202126, roughness: 0.5, metalness: 0.5 });
  const slabFont = "900 100px 'Rockwell Extra Bold', 'Rockwell', Georgia, serif";
  const low = (x: number, z: number) => R.y(x, z) - b.frame.y;
  /** A lit front that looks east (toward the Boulevard) between two z, with a board for its name over it. */
  const east = (x: number, z0: number, z1: number, tall: number, paint: Paint, board: Paint | null, high = 1.1) => {
    const y = low(x + 1, (z0 + z1) / 2);
    const put = (c: ReturnType<Sheet['cell']>, y0: number, y1: number, px: number, a = z0, d = z1) => sheet.quad(c, [X(px), y1, Z(d)], [X(px), y1, Z(a)], [X(px), y0, Z(a)], [X(px), y0, Z(d)]);
    slab(b, X(x) - 0.3, X(x) - 0.02, y, y + tall + 0.12, Z(z0) - 0.15, Z(z1) + 0.15, iron);
    put(sheet.cell(Math.min(1400, (z1 - z0) * 42), tall * 42, paint), y + 0.04, y + tall, x);
    if (board) {
      slab(b, X(x) - 0.3, X(x) + 0.5, y + tall + 0.1, y + tall + 0.2 + high, Z(z0) - 0.15, Z(z1) + 0.15, iron);
      put(sheet.cell((z1 - z0) * 46, high * 60, board), y + tall + 0.14, y + tall + 0.16 + high, x + 0.52);
    }
    b.collider(X(x) - 0.3, X(x), Z(z0) - 0.15, Z(z1) + 0.15, y, y + tall + 0.3, true);
    return y;
  };
  const board = (text: string, color: string, back: string, font?: string): Paint => (g, w, h) => {
    fill(g, back, 0, 0, w, h);
    type(g, text, w / 2, h / 2, w * 0.9, h * 0.8, { color, ...(font ? { font } : {}) });
  };
  const spot = (x: number, z: number, label: string, hint: string, catalog: string, end?: readonly [number, number]) => {
    b.shopSpots.push({ kind: 'store', position: b.toWorld(X(x), low(x, z), Z(z)), radius: 2.4, label, hint, catalog, ...(end ? { end: b.toWorld(X(end[0]), low(end[0], end[1]), Z(end[1])) } : {}) });
  };
  east(-62.85, 1157, 1171, 3.6, glass({ goods: 'shelves', metres: 14, tall: 3.6, door: 0.5, room: '#ffe9c4', frame: '#2a2a2c', paint: ['#2f6a3a', '#c8352a', '#f2e2b8', '#8a5a2a', '#d8a83a'] }), null);
  spot(-61.4, 1164, 'Eataly', 'pizza, pasta and gelato', 'eataly-park');
  east(-63.5, 1086.5, 1099.5, 3.3, glass({ goods: 'shelves', metres: 13, tall: 3.3, door: 0.5, room: '#f6f8ff', frame: '#d8dadd', paint: ['#cc0000', '#ffffff', '#2f6ab8', '#e8c23a', '#3a9a5a'] }), board('CVS pharmacy', '#cc0000', '#f6f4f0', "800 100px 'Arial Rounded MT Bold', Arial, sans-serif"));
  spot(-62, 1093, 'CVS', 'snacks, water and sunscreen', 'cvs-parkmgm');
  east(-63.2, 1109, 1122, 3.3, glass({ goods: 'counter', metres: 13, tall: 3.3, door: 0.5, room: '#ffd98f', frame: '#1a1a1c', paint: ['#f2c22a', '#f4efe2', '#c8482a'] }), board('THE CRACK SHACK', '#f6c92f', '#17171a', slabFont));
  spot(-61.7, 1115.5, 'The Crack Shack', 'fried chicken and eggs', 'crack-shack');
  // Tom's: a wall of games behind the glass
  east(-78.35, 1308, 1330, 3, (g, w, h, dark) => {
    glass({ goods: 'tables', metres: 22, tall: 3, door: 0.5, room: '#25304a', frame: '#101116', tint: '#1c2432', paint: ['#a8321f', '#d8a83a', '#3a2a20'] })(g, w, h, dark);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) {
      const [x, y, tw, th] = [w * (0.03 + i * 0.107), h * (0.1 + k * 0.24), w * 0.094, h * 0.2];
      fill(g, '#0c0d10', x, y, tw, th);
      fill(g, ['#1f7a35', '#dfe8ee', '#2a6fb8', '#b8792a', '#2f8a4a'][(i * 3 + k) % 5], x + 3, y + 3, tw - 6, th - 6);
      for (let d = 0; d < 6; d++) disc(g, d % 2 ? '#ffffff' : '#c8202a', x + 6 + roll() * (tw - 12), y + 6 + roll() * (th - 14), 2);
      fill(g, '#14181f', x + 3, y + th - 8, tw - 6, 5);
    }
  }, null);
  spot(-76.9, 1319, "Tom's Watch Bar", 'wings and beer', 'toms-watch-bar');
  yield 'park doors';

  // Dolby Live's box office, round the corner from the Boulevard: it looks south
  {
    const [x0, x1, z] = [-137, -126, 1210.75];
    const y = low(-131, 1212.5);
    slab(b, X(x0) - 0.2, X(x1) + 0.2, y, y + 4.4, Z(z) - 0.4, Z(z) - 0.03, iron);
    b.collider(X(x0) - 0.2, X(x1) + 0.2, Z(z) - 0.4, Z(z), y, y + 4.4, true);
    const put = (c: ReturnType<Sheet['cell']>, y0: number, y1: number) => sheet.quad(c, [X(x0), y1, Z(z)], [X(x1), y1, Z(z)], [X(x1), y0, Z(z)], [X(x0), y0, Z(z)]);
    put(sheet.cell(460, 130, (g, w, h, dark) => {
      fill(g, dark ? '#e8dcff' : '#8f97a8', 0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        fill(g, '#15161c', 8 + i * 113, 22, 104, 78);
        fill(g, dark ? '#fff2d8' : '#c8d0dc', 14 + i * 113, 28, 92, 60);
        disc(g, '#3a2c28', 60 + i * 113, 58, 9);
        fill(g, ['#2a3a6a', '#6a2a4a', '#2a5a4a', '#4a3a2a'][i], 44 + i * 113, 67, 32, 22);
        type(g, ['WILL CALL', 'TICKETS', 'TICKETS', 'GUEST LIST'][i], 60 + i * 113, 11, 92, 13, { color: '#15161c' });
      }
    }), y + 0.05, y + 3.1);
    put(sheet.cell(520, 60, board('DOLBY LIVE  BOX OFFICE', '#ffffff', '#101014')), y + 3.2, y + 4.35);
    spot(-135, z + 1.2, 'Dolby Live Box Office (Will Call)', 'tickets and will call', 'pmgm-dolby', [-128, z + 1.2]);
  }

  // the arena: four doors and their scanners, and the box office beside them
  const y = east(-399.9, 1314, 1330, 3.4, (g, w, h, dark) => {
    fill(g, dark ? '#dcd6ff' : '#5d6e84', 0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const x = 6 + (i * (w - 12)) / 8;
      fill(g, '#14161a', x, 4, (w - 12) / 8 - 4, h - 4);
      fill(g, dark ? '#fff0d4' : '#8ba0b4', x + 5, 10, (w - 12) / 8 - 14, h - 16);
      fill(g, '#c8ccd2', x + ((i % 2) ? 9 : (w - 12) / 8 - 18), h * 0.42, 5, h * 0.24);
    }
  }, board('MAIN GATE', '#ffffff', '#c4007a'), 1);
  const steel = std(b, { color: 0xb9bec4, roughness: 0.3, metalness: 0.7 });
  const eye = lit(b, { color: 0x40ff90, emissive: 0x40ff90, roughness: 0.4 }, 0.6, 1.2);
  for (let i = 0; i < 5; i++) {
    const z = 1315.5 + i * 3.3;
    slab(b, X(-398.4), X(-397.2), y, y + 1.05, Z(z) - 0.14, Z(z) + 0.14, steel);
    slab(b, X(-397.5), X(-397.3), y + 1.05, y + 1.22, Z(z) - 0.09, Z(z) + 0.09, eye);
    b.collider(X(-398.4), X(-397.2), Z(z) - 0.14, Z(z) + 0.14, y, y + 1.05);
  }
  const gate = boxOfficeCatalog('tmobile-gate', 'T-Mobile Arena Main Gate', 'T-Mobile Arena • scanners at the glass, doors open on show nights', ['Gate Entry Ticket (Section 100)', 'The scanner beeps at the cat too. Collectible.', 85], [
    { id: 'tmobile-gate-finger', cat: 'Merch', name: 'Foam Finger', desc: 'Number one. Lou only has the one claw up. Collectible.', price: 15, fx: { collect: true } },
    { id: 'tmobile-gate-scarf', cat: 'Merch', name: 'Home-Team Scarf', desc: 'Knitted in the colours of whoever plays tonight. Collectible.', price: 32, fx: { collect: true, degen: [4, 'Season Ticket Cat'] } },
  ]);
  spot(-396.4, 1316, 'T-Mobile Arena Main Gate', 'a scanner, a poster, a foam finger', gate, [-396.4, 1328.5]);
  east(-400.4, 1333, 1341, 2.9, (g, w, h, dark) => {
    fill(g, dark ? '#ffd2ea' : '#7a8494', 0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      fill(g, '#15161c', 6 + (i * w) / 3, h * 0.18, w / 3 - 12, h * 0.52);
      fill(g, dark ? '#fff2d8' : '#c4ccd8', 12 + (i * w) / 3, h * 0.23, w / 3 - 24, h * 0.4);
      disc(g, '#4a342a', (w * (i + 0.5)) / 3, h * 0.42, 8);
      fill(g, '#c4007a', (w * (i + 0.5)) / 3 - 14, h * 0.5, 28, h * 0.13);
    }
  }, board('BOX OFFICE', '#ffffff', '#c4007a'), 0.8);
  spot(-398.9, 1334.6, 'T-Mobile Arena Box Office', 'tickets for tonight', boxOfficeCatalog('tmobile-box-office', 'T-Mobile Arena Box Office', 'T-Mobile Arena • hockey, boxing, the big tours', ['Arena Ticket (Upper Bowl)', 'Top row, a long way from the ice, a very good view of the roof. Collectible.', 65]), [-398.9, 1339.4]);
  yield 'arena doors';
}

function* build(b: DistrictBuilder): Generator<string> {
  yield* ground(b);
}
function* food(b: DistrictBuilder, glow: Glow): Generator<string> {
  let seed = 41;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sheet = new Sheet(b, 2048, true);
  yield* beerhaus(b, glow, sheet, roll);
  yield* row(b, glow, sheet, roll);
  yield* doors(b, sheet, roll);
  yield* sheet.build(0.12, 0.62, { alphaTest: 0.4, roughness: 0.5, side: THREE.DoubleSide });
}
function* folk(b: DistrictBuilder): Generator<string> {
  // one seat in five is taken; walkers go through the middle and along the shops
  sitters(b, (s) => s.kind !== 'stool', (i) => i % 5 === 2);
  plantLife(b, { walkways: WALKS.map((w) => ({ ...w, y: b.frame.y + 0.035 })) });
  b.building(X(-184), Z(1296), 32, 16, '#6d4a40', 'Beerhaus');
  yield 'park people';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  return raiseDistrict(registry, {
    id: 'hero-the-park',
    zone: 'The Park',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 420, near: LOW_NEAR,
    paving: null, // Park Avenue bends through the box
    estimate: { vertices: 90000, geometryMB: 4, canvasMB: 40 },
    pieces: [build, shades, water, dancer, food, folk],
  });
}
