// The Luxor sphinx: facing east at the Boulevard, lying on the flat-roofed entrance building, the drive running through underneath. The head is
// built from the photos: a sculpted face (brow, nose, lips, chin), blue eyes with the long dark liner and brows, ears showing, the gold-and-blue
// striped headdress with its two front lappets, the gold cobra and the ribbed blue beard. Total height 33.5 m (110 ft).
import { PAVING_Y } from '../world/buildingKit.ts';
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { ORIGIN, PYRAMID, SPHINX } from './heroLuxorPlan.ts';
import { lit, mesh, metreUv, picture, slab, std } from './heroLuxorKit.ts';

/** Roof of the entrance building: what the sphinx lies on. */
const ROOF = 9;
/** Chin and hairline heights, metres above the ground. */
const CHIN = 18;
const FACE_H = 10.2;
const TOP = SPHINX.height;

/** Face half-width by v (0 chin, 1 hairline). */
const OUTLINE: ReadonlyArray<readonly [number, number]> = [[0, 1.5], [0.08, 2.6], [0.2, 3.5], [0.4, 4.35], [0.6, 4.8], [0.8, 4.75], [1, 4.3]];

function lerpTable(t: ReadonlyArray<readonly [number, number]>, v: number): number {
  for (let i = 1; i < t.length; i++) {
    if (v <= t[i][0]) {
      const k = (v - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
      return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * k;
    }
  }
  return t[t.length - 1][1];
}

const bump = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): number => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));

/** How far forward the face stands at (x, y): y metres above the chin, x metres off its middle. */
function faceDepth(x: number, y: number): number {
  const w = lerpTable(OUTLINE, y / FACE_H);
  const u = Math.min(1, Math.abs(x) / w);
  let z = (2.7 + 0.9 * Math.sin((Math.PI * y) / FACE_H)) * Math.sqrt(1 - 0.82 * u * u);
  // the nose: a ridge widening and standing out to its tip, then cut away to the lip
  if (y > 3.7 && y < 7.2) {
    const k = (7.2 - y) / 3.5;
    z += (0.25 + 1.15 * k) * Math.exp(-((x / (0.38 + 0.5 * k)) ** 2)) * Math.min(1, (y - 3.7) / 0.35);
  }
  for (const s of [-1, 1]) {
    z += 0.5 * bump(x, y, s * 0.62, 4.15, 0.34, 0.3); // nostrils
    z -= 0.55 * bump(x, y, s * 1.9, 6.35, 1.05, 0.62); // eye sockets
    z += 0.3 * bump(x, y, s * 2.7, 4.6, 1.2, 1.0); // cheeks
  }
  z += 0.42 * Math.exp(-(((y - 7.35) / 0.42) ** 2)) * Math.min(1, Math.max(0, (3.6 - Math.abs(x)) / 1.0)); // brow
  z += 0.55 * bump(x, y, 0, 2.95, 1.35, 0.3); // upper lip
  z += 0.45 * bump(x, y, 0, 2.3, 1.1, 0.3); // lower lip
  z -= 0.3 * bump(x, y, 0, 2.62, 1.5, 0.11); // the mouth's line
  z += 0.55 * bump(x, y, 0, 0.8, 1.2, 0.7); // chin
  return z;
}

/** The face as one sculpted sheet with its colours in the vertices, its sides running back into the headdress. */
function faceGeometry(): THREE.BufferGeometry {
  const NU = 56;
  const NV = 72;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const skin = new THREE.Color(0xe6d3ae);
  const lip = new THREE.Color(0xc99a78);
  const dark = new THREE.Color(0x7a5a44);
  const c = new THREE.Color();
  for (let j = 0; j <= NV; j++) {
    const y = (j / NV) * FACE_H;
    const w = lerpTable(OUTLINE, j / NV);
    for (let i = 0; i <= NU; i++) {
      const u = (i / NU) * 2 - 1;
      const x = Math.sin((u * Math.PI) / 2) * w;
      pos.push(x, y, faceDepth(x, y));
      c.copy(skin);
      c.lerp(lip, Math.min(1, 1.2 * (bump(x, y, 0, 2.95, 1.45, 0.24) + bump(x, y, 0, 2.3, 1.2, 0.24))));
      c.lerp(dark, Math.min(1, bump(x, y, 0, 2.63, 1.55, 0.09) + bump(x, y, 0.6, 3.92, 0.22, 0.11) + bump(x, y, -0.6, 3.92, 0.22, 0.11)));
      col.push(c.r, c.g, c.b);
    }
  }
  const row = NU + 1;
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * row + i;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  // the jaw and temples: the sheet's edges carried straight back
  const back = (from: number[], flip: boolean) => {
    const base = pos.length / 3;
    for (const v of from) {
      pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], pos[v * 3] * 0.82, pos[v * 3 + 1] + 0.3, -1.2);
      col.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2], col[v * 3], col[v * 3 + 1], col[v * 3 + 2]);
    }
    for (let i = 0; i < from.length - 1; i++) {
      const a = base + i * 2;
      if (flip) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };
  const range = (n: number, f: (i: number) => number) => Array.from({ length: n + 1 }, (_, i) => f(i));
  back(range(NV, (j) => j * row), false); // left edge
  back(range(NV, (j) => j * row + NU), true); // right edge
  back(range(NU, (i) => i), true); // under the chin
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A line lying on the face, through (x, y) points. */
function onFace(points: ReadonlyArray<readonly [number, number]>, lift: number, r: number): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, faceDepth(x, y) + lift)));
  return new THREE.TubeGeometry(curve, 40, r, 6, false);
}

/** A front-view outline given depth: (x, y) points, extruded from z - d/2 to z + d/2; UVs in metres for the stripes. */
function plate(points: ReadonlyArray<readonly [number, number]>, d: number, z: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2 });
  g.translate(0, 0, z - d / 2);
  const p = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 8, p.getY(i) / 2.1);
  return g;
}

/** The sphinx and the entrance it lies on, in three steps so no one step holds a frame up. */
export function* buildSphinx(b: DistrictBuilder): Generator<string> {
  const cz = (SPHINX.z0 + SPHINX.z1) / 2 - ORIGIN.z;
  const X = (wx: number) => wx - ORIGIN.x;

  const stone = picture(b, 256, 256, (g) => {
    g.fillStyle = '#e2cda4';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = b.rand() < 0.5 ? 'rgba(150,120,80,0.10)' : 'rgba(255,245,220,0.12)';
      g.fillRect(b.rand() * 256, b.rand() * 256, 2 + b.rand() * 5, 1 + b.rand() * 3);
    }
    g.fillStyle = 'rgba(120,95,60,0.14)';
    for (let j = 0; j < 8; j++) g.fillRect(0, j * 32, 256, 2);
  });
  const sand = std(b, { map: stone, roughness: 0.92 });
  // floodlit at night, as the real one is: the head is the brightest thing on the property
  const skin = lit(b, { vertexColors: true, roughness: 0.82, emissive: 0x9c8662 }, 0, 0.42);
  const flesh = lit(b, { color: 0xe6d3ae, roughness: 0.82, emissive: 0x9c8662 }, 0, 0.42);
  const stripes = picture(b, 64, 64, (g) => {
    g.fillStyle = '#d59a32';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#5f95bb';
    g.fillRect(0, 0, 64, 30);
    g.fillStyle = '#8a5f1c';
    g.fillRect(0, 30, 64, 3);
  });
  const nemes = lit(b, { map: stripes, emissiveMap: stripes, roughness: 0.55, metalness: 0.2 }, 0, 0.3);
  const gold = lit(b, { color: 0xd8a63a, roughness: 0.35, metalness: 0.75, emissive: 0x7a5a18 }, 0, 0.5);
  const liner = std(b, { color: 0x1d3f70, roughness: 0.5 });
  const white = lit(b, { color: 0xf3f0e4, roughness: 0.35, emissive: 0x9a988e }, 0, 0.5);
  const iris = std(b, { color: 0x4f97c8, roughness: 0.25 });
  const pupil = std(b, { color: 0x0b0f18, roughness: 0.2 });

  // ---- the head, built facing +z and turned to face east
  const head = new THREE.Group();
  head.position.set(X(SPHINX.headX), CHIN, cz);
  head.rotation.y = Math.PI / 2;
  b.root.add(head);
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
    const o = new THREE.Mesh(b.res.geometry(g), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    head.add(o);
    return o;
  };
  put(faceGeometry(), skin);
  for (const s of [-1, 1]) {
    // eyes: white almond, blue iris, pupil, the liner round them running out to the temple, the long brow
    const ex = s * 1.9;
    const ey = 6.35;
    const ez = faceDepth(ex, ey) - 0.12;
    put(new THREE.SphereGeometry(1, 24, 14), white, ex, ey, ez).scale.set(0.95, 0.42, 0.36);
    put(new THREE.SphereGeometry(0.33, 18, 12), iris, ex, ey, ez + 0.3).scale.set(1, 1, 0.4);
    put(new THREE.SphereGeometry(0.15, 12, 8), pupil, ex, ey, ez + 0.43).scale.set(1, 1, 0.4);
    const upper: Array<[number, number]> = [[s * 0.85, 6.22], [s * 1.35, 6.7], [s * 1.95, 6.84], [s * 2.55, 6.68], [s * 2.98, 6.34], [s * 3.75, 6.2]];
    const lower: Array<[number, number]> = [[s * 0.85, 6.22], [s * 1.4, 5.96], [s * 1.95, 5.89], [s * 2.55, 6.0], [s * 2.98, 6.34]];
    put(onFace(upper, 0.14, 0.11), liner);
    put(onFace(lower, 0.12, 0.075), liner);
    put(onFace([[s * 0.55, 7.28], [s * 1.4, 7.62], [s * 2.3, 7.62], [s * 3.1, 7.3], [s * 3.85, 6.85]], 0.14, 0.13), liner);
    // ears
    const ear = put(new THREE.TorusGeometry(0.95, 0.34, 10, 24), flesh, s * 5.05, 5.6, 0.7);
    ear.scale.set(0.72, 1.2, 1);
    ear.rotation.y = s * 0.5;
    put(new THREE.SphereGeometry(0.8, 16, 10), flesh, s * 5.0, 5.6, 0.5).scale.set(0.7, 1.15, 0.35);
    // the headdress: a wing flaring out behind the ear down to the shoulder, and a lappet down the chest
    put(plate([[s * 4.2, 11.0], [s * 6.9, 9.8], [s * 9.8, 0.2], [s * 8.9, -0.8], [s * 4.6, -0.6], [s * 4.3, 6]], 1.5, -0.6), nemes);
    put(plate([[s * 1.9, 0.9], [s * 5.4, 0.9], [s * 5.0, -6.8], [s * 2.3, -6.8]], 0.7, 3.2), nemes);
  }
  // the crown of the headdress over the skull, and the gold band along the hairline
  const crownR = TOP - CHIN - 9.2;
  put(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), nemes, 0, 9.4, -1.1).scale.set(6.3, crownR, 4.6);
  const uvCrown = (head.children[head.children.length - 1] as THREE.Mesh).geometry;
  {
    const p = uvCrown.getAttribute('position');
    const uv = uvCrown.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), (p.getY(i) * crownR) / 2.1);
  }
  put(onFace([[-4.25, 9.75], [-2.4, 10.05], [0, 10.15], [2.4, 10.05], [4.25, 9.75]], 0.2, 0.32), gold);
  // the cobra: rising from the band, hood spread, head forward
  const cobra = new THREE.CatmullRomCurve3([[0, 10.1, 3.1], [0, 11.2, 3.5], [0, 12.4, 3.4], [0, 12.9, 3.9], [0, 12.7, 4.5]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  put(new THREE.TubeGeometry(cobra, 24, 0.32, 8, false), gold);
  put(new THREE.SphereGeometry(1, 16, 12), gold, 0, 11.6, 3.45).scale.set(1.15, 1.25, 0.35);
  put(new THREE.SphereGeometry(0.42, 10, 8), gold, 0, 12.7, 4.55).scale.set(1, 0.8, 1.3);
  // the beard: ribbed blue, wider at its foot
  const ribs = picture(b, 32, 32, (g) => {
    g.fillStyle = '#5b8fb4';
    g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#2f5f88';
    g.fillRect(0, 0, 32, 9);
  });
  const beard = new THREE.CylinderGeometry(1.05, 1.55, 7.4, 12, 1);
  {
    const uv = beard.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 11);
  }
  put(beard, std(b, { map: ribs, roughness: 0.6 }), 0, -3.4, 3.35).scale.z = 0.62;
  // the neck behind the face, down into the chest
  put(new THREE.CylinderGeometry(2.9, 3.6, 11, 24), flesh, 0, -2.6, -1.4);

  yield 'sphinx head';

  // ---- the body (world axes: east is +x, south +z)
  const rock = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): THREE.Mesh => {
    g.scale(sx, sy, sz);
    g.computeVertexNormals();
    const uv = g.getAttribute('uv');
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 11, (p.getY(i) + y) / 11);
    return mesh(b, g, sand, x, y, z);
  };
  const ball = () => new THREE.SphereGeometry(1, 32, 20);
  /** A block running along x with rounded corners: `len` long, `wide` across (z), `high`. */
  const block = (len: number, wide: number, high: number, round: number): THREE.BufferGeometry => {
    const w = wide / 2 - round * 0.5;
    const h = high / 2 - round * 0.5;
    const r = Math.min(round * 0.5, w, h);
    const sh = new THREE.Shape();
    sh.moveTo(-w, -h + r);
    sh.lineTo(-w, h - r);
    sh.quadraticCurveTo(-w, h, -w + r, h);
    sh.lineTo(w - r, h);
    sh.quadraticCurveTo(w, h, w, h - r);
    sh.lineTo(w, -h + r);
    sh.quadraticCurveTo(w, -h, w - r, -h);
    sh.lineTo(-w + r, -h);
    sh.quadraticCurveTo(-w, -h, -w, -h + r);
    const g = new THREE.ExtrudeGeometry(sh, { depth: len - round, bevelEnabled: true, bevelThickness: round * 0.5, bevelSize: round * 0.5, bevelSegments: 4 });
    g.translate(0, 0, -(len - round) / 2);
    g.rotateY(Math.PI / 2);
    return g;
  };
  rock(ball(), X(-148.5), 11.8, cz, 8.4, 7.2, 10.4); // chest
  rock(ball(), X(-142), 10.2, cz, 4.8, 6.6, 6.6); // the breast the headdress's lappets lie on
  const torso = new THREE.CapsuleGeometry(8.2, 24, 8, 24);
  torso.rotateZ(Math.PI / 2);
  rock(torso, X(-158), 12.6, cz, 1, 0.82, 1.18); // barrel
  for (const s of [-1, 1]) {
    rock(ball(), X(-170), 11.2, cz + s * 7.4, 10.5, 5.8, 5.8); // haunch
    rock(ball(), X(-160), 10.2, cz + s * 11.2, 9, 1.9, 2.6); // hind paw along the side
    // foreleg and paw, stretched out ahead of the chest
    const pz = cz + s * 8.6;
    rock(block(41, 5.4, 3.2, 1.3), X(-127.5), ROOF + 2.3, pz); // the foreleg: a squared, rounded block of stone
    rock(block(6.5, 7, 3.6, 1.2), X(-107.5), ROOF + 2.5, pz); // the paw
    for (const t of [-1.5, -0.5, 0.5, 1.5]) rock(block(2.6, 1.25, 2.2, 0.55), X(-103.8), ROOF + 1.7, pz + t * 1.72); // four toes
  }
  const tail = new THREE.CatmullRomCurve3([[-180, 13, 0], [-182, 10.5, 7], [-174, 10.2, 13], [-162, 10, 13.6]].map(([x, y, z]) => new THREE.Vector3(X(x), y, cz + z)));
  mesh(b, new THREE.TubeGeometry(tail, 40, 0.9, 10, false), flesh);

  yield 'sphinx body';

  buildFigures(b, cz, X, flesh, gold);
  buildEntrance(b, cz, X);
}

/** The little pharaoh standing against the breast under the beard, and the two rows of small sphinxes along the walk from the obelisk. */
function buildFigures(b: DistrictBuilder, cz: number, X: (wx: number) => number, stone: THREE.Material, gold: THREE.Material): void {
  const fx = X(-135.6);
  slab(b, fx - 0.9, fx + 0.9, ROOF, ROOF + 0.7, cz - 1.3, cz + 1.3, stone);
  mesh(b, new THREE.CylinderGeometry(0.55, 0.95, 3.4, 10), stone, fx, ROOF + 2.4, cz);
  mesh(b, new THREE.SphereGeometry(0.62, 14, 10), stone, fx, ROOF + 4.6, cz);
  mesh(b, new THREE.CylinderGeometry(0.55, 1.05, 1.1, 4), gold, fx - 0.25, ROOF + 4.6, cz);

  for (const s of [-1, 1]) {
    for (let wx = -97; wx <= -71; wx += 6.5) {
      const x = X(wx);
      const z = cz + s * 16.5;
      slab(b, x - 1.9, x + 1.9, 0, 1.1, z - 1, z + 1, stone);
      slab(b, x - 1.5, x + 1.0, 1.1, 2.1, z - 0.6, z + 0.6, stone); // the body, lying
      slab(b, x + 0.6, x + 1.8, 1.1, 1.45, z - 0.55, z + 0.55, stone); // the paws
      mesh(b, new THREE.SphereGeometry(0.5, 12, 10), stone, x + 0.85, 2.7, z); // the head
      mesh(b, new THREE.CylinderGeometry(0.34, 0.72, 0.95, 4), stone, x + 0.65, 2.55, z); // its headcloth
      mesh(b, new THREE.SphereGeometry(0.7, 10, 8), stone, x - 0.9, 1.9, z); // the haunches
      b.collider(x - 1.9, x + 1.9, z - 1, z + 1, 0, 2.4, true);
    }
  }
}

/** The entrance building under the sphinx: cream walls and dark windows, the drive running north to south through it, the closed doors to the pyramid. */
function buildEntrance(b: DistrictBuilder, cz: number, X: (wx: number) => number): void {
  const cream = std(b, { color: 0xd9c6a0, roughness: 0.9 });
  const trim = std(b, { color: 0xbfa77c, roughness: 0.85 });
  const road = std(b, { color: 0x44464a, roughness: 0.95 });
  const panes = picture(b, 128, 128, (g) => {
    g.fillStyle = '#d9c6a0';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#2b3138';
    g.fillRect(14, 22, 100, 46);
    g.fillStyle = '#8d7a58';
    for (const x of [38, 63, 88]) g.fillRect(x, 22, 3, 46);
    g.fillRect(14, 22, 100, 4);
    g.fillRect(0, 100, 128, 4);
  });
  const glow = picture(b, 128, 128, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#c9974f';
    for (const x of [16, 41, 66, 91]) g.fillRect(x, 27, 20, 40);
  });
  panes.offset.y = glow.offset.y = 0.5; // the boxes' own coordinates run from their middle
  const wall = lit(b, { map: panes, emissiveMap: glow, roughness: 0.85 }, 0, 0.9);
  const z0 = cz - 14;
  const z1 = cz + 14;
  /** The drive's two edges. */
  const d0 = X(-171);
  const d1 = X(-155);
  const block = (x0: number, x1: number) => {
    const o = slab(b, x0, x1, 0, ROOF - 1.2, z0, z1, wall);
    metreUv(o.geometry, 7, ROOF - 1.2);
    b.collider(x0, x1, z0, z1, 0, ROOF, true);
  };
  block(X(-181), d0);
  block(d1, X(SPHINX.x1 - 0.5));
  // the roof slab and its cornice over everything, the drive included
  slab(b, X(-182), X(SPHINX.x1), ROOF - 1.2, ROOF - 0.3, z0 - 0.3, z1 + 0.3, cream);
  slab(b, X(-182.6), X(SPHINX.x1 + 0.6), ROOF - 0.3, ROOF, z0 - 0.9, z1 + 0.9, trim);
  b.collider(d0, d1, z0, z1, ROOF - 1.2, ROOF, false);

  // the drive: asphalt, kerbs, lotus columns, lamps in its ceiling
  // between the paving and road level, so the road the map has here is drawn over it
  slab(b, d0 + 1.6, d1 - 1.6, -0.05, PAVING_Y / 2, z0 - 16, z1 + 16, road).castShadow = false;
  for (const x of [d0 + 1.6, d1 - 1.9]) slab(b, x, x + 0.3, 0, 0.2, z0 - 16, z1 + 16, cream);
  const paint = std(b, { color: 0x8b5f3c, roughness: 0.7 });
  const bell = std(b, { color: 0x3f7f86, roughness: 0.6 });
  for (const x of [d0 + 0.8, d1 - 0.8]) {
    for (const z of [z0 + 1, cz - 6, cz + 6, z1 - 1]) {
      mesh(b, new THREE.CylinderGeometry(0.55, 0.65, 6.4, 14), cream, x, 3.2, z);
      mesh(b, new THREE.CylinderGeometry(0.72, 0.72, 0.5, 14), paint, x, 6.5, z);
      mesh(b, new THREE.CylinderGeometry(1.05, 0.55, 1.1, 14), bell, x, 7.25, z);
      b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 7.8, true);
    }
  }
  const lamp = lit(b, { color: 0xfff2d8, roughness: 0.5 }, 0.15, 1.6);
  for (let z = z0 + 4; z < z1; z += 5) slab(b, (d0 + d1) / 2 - 1.2, (d0 + d1) / 2 + 1.2, ROOF - 1.3, ROOF - 1.2, z - 0.5, z + 0.5, lamp).castShadow = false;
  b.light(0xffd9a0, 40, 30, (d0 + d1) / 2, 6, cz, 0);

  // the link back to the pyramid, with its closed doors facing the drive
  const face = PYRAMID.x1 - ORIGIN.x;
  slab(b, face - 2, X(-181), 0, ROOF - 1.2, z0 + 1, z1 - 1, cream);
  b.collider(face - 2, X(-181), z0 + 1, z1 - 1, 0, ROOF - 1.2, true);
  const leaf = std(b, { color: 0x3a2a18, roughness: 0.45, metalness: 0.7 });
  const brass = std(b, { color: 0xc79a45, roughness: 0.3, metalness: 0.85 });
  for (const z of [cz - 7, cz, cz + 7]) {
    slab(b, d0, d0 + 0.12, 0, 3.6, z - 2.2, z + 2.2, leaf);
    slab(b, d0 + 0.1, d0 + 0.2, 0, 3.6, z - 0.05, z + 0.05, brass);
    for (const s of [-1, 1]) slab(b, d0 + 0.1, d0 + 0.24, 1.0, 1.9, z + s * 0.35 - 0.04, z + s * 0.35 + 0.04, brass);
  }
  // two small gilt sphinx heads on the front parapet, as over the real door
  for (const s of [-1, 1]) {
    mesh(b, new THREE.SphereGeometry(0.7, 14, 10), std(b, { color: 0xd8c39a, roughness: 0.8 }), X(SPHINX.x1), ROOF + 0.9, cz + s * 3.2);
    slab(b, X(SPHINX.x1) - 0.8, X(SPHINX.x1) + 0.5, ROOF, ROOF + 0.5, cz + s * 3.2 - 0.9, cz + s * 3.2 + 0.9, trim);
  }
}
