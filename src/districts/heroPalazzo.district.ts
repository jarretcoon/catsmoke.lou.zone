// The Palazzo's forecourt, after photographs of the place (`?district=heroPalazzo`): the stone canopy over its drive with a carved band over each wide arch and a
// round glass dome in the ceiling, the tiered marble fountain before a screen of cypresses, the raised beds and the cobbled court. Where it all stands: palazzoPlan.ts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Kit } from '../world/interiorKit.ts';
import * as R from '../world/realScale.ts';
import { addWater } from '../world/waterSurface.ts';
import { areaOf, eased, even, gardenLooks, inward, strip } from './gardenKit.ts';
import { cypressShape, floodlit } from './heroCaesarsKit.ts';
import { Pile, canvasTexture, footprintColliders, glowing, solid, throughHaze, type Pt } from './heroNynyKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fall, fallsLook, glowPatch } from './mallStone.ts';
import { BANDS, BEDS, CANOPY, COLUMNS, COURT, FOUNTAIN, LAMPS, TREES, fromCanopy } from './palazzoPlan.ts';
import { plant } from './plantingKit.ts';
import { SERIF } from './ledArt.ts';
import { standers, type Stander } from './standers.ts';
import { solidWords } from './signLetters.ts';

const ID = 'hero-palazzo';
const BOUNDS = { minX: 205, maxX: 330, minZ: -1030, maxZ: -940 };
const PI = Math.PI;
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

// ---- the colours --------------------------------------------------------------------------------------------------------------------
const STONE = 0xf0dcb2;
const PALE = 0xf8eacb;
const DEEP = 0xcfae76;
const MARBLE = 0xecdab4;
const OCHRE = 0xd9ae62;
const IRON = 0x1c1814;

interface Looks {
  stone: THREE.MeshStandardMaterial;
  marble: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
}

const painted = (b: DistrictBuilder, roughness: number, metalness = 0): THREE.MeshStandardMaterial =>
  b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness }));

// ---- the canopy ---------------------------------------------------------------------------------------------------------------------

const TOP = 10.9; // the parapet
const PIER = 3; // a corner pier's side
const SPRING = 3.9; // where the arches begin
const RISE = 2.7; // and how much higher their middle is
const CEILING = 7.35;
const ROOF = 9.1;
const DOME = 10.6; // the dome's radius
const THICK = 1.25; // of the arched walls

/** The underside of an arch `half` wide, `up` above it: nearly flat over most of the drive, steep at the piers. */
const archY = (s: number, half: number, up = 0): number => SPRING + up + RISE * (1 - Math.pow(Math.min(1, Math.abs(s) / half), 2.6));

/** A strip that follows an arch from pier to pier: its front at `out`, its edges back to `back`. The picture runs in metres over `tile`. */
function band(half: number, up0: number, up1: number, out: number, back: number, tile = 1): THREE.BufferGeometry {
  const N = 40;
  const pos: number[] = [];
  const uv: number[] = [];
  let along = 0;
  const face = (a: number[][], c: number[][], u0: number, u1: number, v0: number, v1: number) => {
    pos.push(...a[0], ...c[0], ...c[1], ...a[0], ...c[1], ...a[1]);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  };
  for (let i = 0; i < N; i++) {
    // (closer together toward the piers, where the curve is)
    const [s, t] = [i, i + 1].map((k) => half * Math.sin((k / N - 0.5) * PI));
    const long = Math.hypot(t - s, archY(t, half) - archY(s, half));
    const [u0, u1] = [along / tile, (along + long) / tile];
    along += long;
    const p = (q: number, up: number, z: number): number[] => [q, archY(q, half, up), z];
    face([p(s, up0, out), p(s, up1, out)], [p(t, up0, out), p(t, up1, out)], u0, u1, 0, (up1 - up0) / tile);
    face([p(s, up0, back), p(s, up0, out)], [p(t, up0, back), p(t, up0, out)], u0, u1, 0, 0.1);
    face([p(s, up1, out), p(s, up1, back)], [p(t, up1, out), p(t, up1, back)], u0, u1, 0, 0.1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** The carved band: straps woven into eight-pointed stars, the ground behind them in shade. */
function lattice(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const S = 256;
  const map = canvasTexture(b, S, S, (c) => {
    c.fillStyle = '#8f7348';
    c.fillRect(0, 0, S, S);
    const line = (w: number, color: string, dx: number, dy: number) => {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.lineJoin = 'miter';
      const H = S / 2;
      for (const ox of [-H, 0, H, S]) for (const oy of [-H, 0, H, S]) {
        const [x, y] = [ox + dx + H / 2, oy + dy + H / 2];
        c.strokeRect(x - H * 0.31, y - H * 0.31, H * 0.62, H * 0.62);
        c.beginPath();
        for (let i = 0; i < 4; i++) c[i ? 'lineTo' : 'moveTo'](x + Math.cos((i * PI) / 2) * H * 0.5, y + Math.sin((i * PI) / 2) * H * 0.5);
        c.closePath();
        c.stroke();
      }
    };
    line(17, '#5e4826', 3, 5); // the shade each strap throws
    line(17, '#cdb07c', 1, 1);
    line(14, '#ecdcb9', 0, 0);
    line(4, '#fbf2dc', -2, -3);
    for (const x of [0, S / 2]) for (const y of [0, S / 2]) {
      c.fillStyle = '#e9d6ae';
      c.beginPath();
      c.arc(x + S / 4, y + S / 4, 10, 0, PI * 2);
      c.fill();
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return b.nightGlow(b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffc98a, emissiveIntensity: 0, roughness: 0.8, vertexColors: true }))), 0, 0.34);
}

/** One arched side, in its own frame: x along it, the outside toward +z. `long` is half of it, pier to pier. */
function side(k: Kit, m: Looks, carved: THREE.Material, long: number, name: THREE.Material | null, letters: THREE.Material): void {
  const half = long - PIER;
  const shape = new THREE.Shape();
  shape.moveTo(-long + 0.02, SPRING);
  for (let i = 0; i <= 40; i++) {
    const s = half * Math.sin((i / 40 - 0.5) * PI);
    shape.lineTo(s, archY(s, half));
  }
  shape.lineTo(long - 0.02, SPRING).lineTo(long - 0.02, TOP).lineTo(-long + 0.02, TOP).closePath();
  k.add(new THREE.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -THICK), m.stone, STONE);
  // the mouldings of the arch, the carved band between them, and the same mouldings again inside
  k.add(band(half, 0, 0.34, 0.2, -0.02), m.stone, PALE);
  k.add(band(half, 0.34, 0.56, 0.1, -0.02), m.stone, DEEP);
  k.add(band(half, 0.56, 2.12, 0.05, -0.02, 1.56), carved);
  k.add(band(half, 2.12, 2.26, 0.12, -0.02), m.stone, DEEP);
  k.add(band(half, 2.26, 2.5, 0.22, -0.02), m.stone, PALE);
  k.at(0, 0, -THICK, PI, () => k.add(band(half, 0, 0.5, 0.14, -0.02), m.stone, PALE));
  for (const e of [-1, 1]) {
    k.box(m.stone, PALE, e * (half + 0.13), SPRING + 1.25, 0.06, 0.26, 2.5, 0.28);
    // the bracket the arch comes down on
    k.box(m.stone, PALE, e * (half - 0.16), SPRING - 0.18, -THICK / 2, 0.4, 0.34, THICK + 0.3);
    k.box(m.stone, DEEP, e * (half - 0.08), SPRING - 0.48, -THICK / 2, 0.22, 0.3, THICK + 0.12);
  }
  // the cornice, a course under it, and the coping
  k.box(m.stone, DEEP, 0, 9.18, 0.04, long * 2 + 0.1, 0.14, 0.16);
  k.box(m.stone, PALE, 0, TOP - 0.3, 0.1, long * 2 + 0.36, 0.28, 0.44);
  k.box(m.stone, PALE, 0, TOP + 0.02, 0.06, long * 2 + 0.72, 0.36, 0.96);
  for (let i = 0; i < Math.floor(long * 2 / 0.52); i++) k.box(m.stone, STONE, -long + 0.3 + i * 0.52, TOP - 0.52, 0.14, 0.24, 0.16, 0.26);
  if (!name) return;
  const l = solidWords('PALAZZO', SERIF, 8.6, 1.02, 0.12, 0.2);
  for (const [g, mat] of [[l.face, name], [l.side, letters]] as const) k.add(g, mat, 0xffffff, 0, 9.9, 0.03);
}

/** A six-sided iron lantern with frosted glass, hung by its top; `s` is its size. */
function lantern(k: Kit, m: Looks, x: number, y: number, z: number, s: number): void {
  k.cyl(m.lamp, 0xffffff, x, y - 0.62 * s, z, 0.36 * s, 0.25 * s, 0.82 * s, 6);
  k.cyl(m.iron, IRON, x, y - 0.1 * s, z, 0.07 * s, 0.46 * s, 0.24 * s, 6);
  k.cyl(m.iron, IRON, x, y - 0.24 * s, z, 0.42 * s, 0.42 * s, 0.07 * s, 6);
  k.cyl(m.iron, IRON, x, y - 1.07 * s, z, 0.3 * s, 0.12 * s, 0.12 * s, 6);
  k.cyl(m.iron, IRON, x, y - 1.2 * s, z, 0.05 * s, 0.03 * s, 0.16 * s, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2; // the bars, on the six edges
    k.at(x, y - 0.62 * s, z, a, () => k.box(m.iron, IRON, 0, 0, 0.31 * s, 0.035 * s, 0.86 * s, 0.035 * s, 0, 0.134));
  }
}

function* canopy(b: DistrictBuilder, m: Looks, y0: number): Generator<string, void, void> {
  const k = new Kit();
  const { half: HU, deep: HV } = CANOPY;
  const carved = lattice(b);
  const bronze = b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ color: 0x8a6a34, emissive: 0xffd48a, emissiveIntensity: 0, roughness: 0.45, metalness: 0.4 })), 0, 0.85);
  const edge = solid(b, 0x5a431f, 0.5, 0.4);
  const cx = HU - PIER / 2;
  const cz = HV - PIER / 2;
  k.at(CANOPY.x, y0, CANOPY.z, CANOPY.turn, () => {
    // the piers: a plinth, courses of stone, a cap
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.box(m.stone, DEEP, sx * cx, 0.36, sz * cz, PIER + 0.3, 0.72, PIER + 0.3);
      k.box(m.stone, PALE, sx * cx, 0.8, sz * cz, PIER + 0.18, 0.16, PIER + 0.18);
      k.box(m.stone, DEEP, sx * cx, 2.4, sz * cz, PIER - 0.07, 3.1, PIER - 0.07); // (the joints)
      for (let i = 0; i < 4; i++) k.box(m.stone, i % 2 ? STONE : 0xe4d2ad, sx * cx, 1.24 + i * 0.74, sz * cz, PIER, 0.7, PIER);
      k.box(m.stone, PALE, sx * cx, SPRING - 0.08, sz * cz, PIER + 0.2, 0.2, PIER + 0.2);
      k.box(m.stone, STONE, sx * cx, (SPRING + ROOF) / 2, sz * cz, PIER - 0.1, ROOF - SPRING, PIER - 0.1);
    }
    k.at(0, 0, HV, 0, () => side(k, m, carved, HU, bronze, edge));
    k.at(-HU, 0, 0, -PI / 2, () => side(k, m, carved, HV, bronze, edge));
    k.at(HU, 0, 0, PI / 2, () => side(k, m, carved, HV, null, edge));
    k.box(m.stone, STONE, 0, (6.4 + TOP) / 2, -HV + 0.4, HU * 2 - 0.1, TOP - 6.4, 0.8); // the beam along the hotel's wall
    k.box(m.stone, PALE, 0, 6.5, -HV + 0.55, HU * 2 - 5.6, 0.3, 1.2);
  });
  yield 'arches';
  // the ceiling with its round well, stepped mouldings, a painted panel in each corner; the roof over it
  const lid = (y: number, r: number, down: boolean, inset: number): THREE.BufferGeometry => {
    const s = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector2(x * (HU - inset), z * (HV - inset))));
    s.holes.push(new THREE.Path().absarc(0, 0, r, 0, PI * 2, true) as THREE.Path);
    return new THREE.ShapeGeometry(s, 40).rotateX(down ? PI / 2 : -PI / 2).translate(0, y, 0);
  };
  k.at(CANOPY.x, y0, CANOPY.z, CANOPY.turn, () => {
    k.add(lid(CEILING, DOME + 0.1, true, 1.1), m.stone, PALE);
    k.add(lid(ROOF, DOME + 0.5, false, 0.6), m.stone, 0xe8e2d4);
    const lathe = (p: readonly Pt[], c: number) => k.add(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 64), m.stone, c);
    lathe([[DOME - 0.35, ROOF + 0.5], [DOME - 0.35, 8.6], [DOME - 0.1, 8.5], [DOME - 0.1, 7.9], [DOME - 0.32, 7.78], [DOME - 0.32, 7.05], [DOME - 0.12, 6.96], [DOME + 0.5, 6.96], [DOME + 0.62, 7.05], [DOME + 0.62, CEILING]], STONE);
    lathe([[DOME + 1.5, CEILING], [DOME + 1.5, 7.2], [DOME + 1.58, 7.14], [DOME + 1.86, 7.14], [DOME + 1.94, 7.2], [DOME + 1.94, CEILING]], DEEP);
    lathe([[DOME - 0.5, ROOF + 0.62], [DOME + 0.72, ROOF + 0.62], [DOME + 0.72, ROOF]], 0xe8e2d4);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const at: Pt[] = [];
      for (let i = 0; i <= 10; i++) {
        const a = 0.42 + (i / 10) * 0.68;
        at.push([Math.cos(a) * (DOME + 2.5), Math.sin(a) * (DOME + 2.5)]);
      }
      const [far, wide] = [HV - 1.9, HU - 1.9];
      const corner: Pt[] = [...at.filter(([x, z]) => x < wide - 0.2 && z < far - 0.2), [at[10][0] - 0.4, far], [wide, far], [wide, at[0][1] - 0.4]];
      const s = new THREE.Shape(corner.map(([x, z]) => new THREE.Vector2(x * sx, z * sz)));
      k.add(new THREE.ShapeGeometry(s).rotateX(PI / 2).translate(0, CEILING - 0.02, 0), m.stone, OCHRE);
      corner.forEach(([x, z], i) => {
        const [x1, z1] = corner[(i + 1) % corner.length];
        const long = Math.hypot(x1 - x, z1 - z);
        k.box(m.stone, STONE, ((x + x1) / 2) * sx, CEILING - 0.06, ((z + z1) / 2) * sz, long + 0.1, 0.14, 0.16, Math.atan2(-(z1 - z) * sz, (x1 - x) * sx));
      });
      // the lantern of each corner, on its chain
      const [lx, lz] = [sx * (HU - 4), sz * (HV - 4)];
      k.cyl(m.iron, IRON, lx, CEILING - 0.35, lz, 0.025, 0.025, 0.7, 5);
      k.cyl(m.stone, DEEP, lx, CEILING - 0.06, lz, 0.34, 0.26, 0.1, 12);
      lantern(k, m, lx, CEILING - 0.65, lz, 1.05);
    }
    // on the outer piers, a pair to each face that is seen: a scrolled arm and its lantern
    for (const [x, z, a] of [[-cx, HV, 0], [cx, HV, 0], [-HU, cz, -PI / 2], [-HU, -cz, -PI / 2], [HU, cz, PI / 2]] as const)
      for (const s of [-0.75, 0.75])
        k.at(x, 0, z, a, () => {
          k.box(m.iron, IRON, s, 2.72, 0.05, 0.12, 0.7, 0.1);
          k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s, 2.5, 0.05), V(s, 2.72, 0.42), V(s, 3.2, 0.5), V(s, 3.42, 0.34), V(s, 3.3, 0.16)]), 14, 0.028, 5), m.iron, IRON);
          lantern(k, m, s, 3.12, 0.5, 0.72);
        });
  });
  yield 'ceiling';
  // the dome: eight broad iron ribs to a hub, lighter ones between, three hoops, and a circle in every bay
  const high = (r: number): number => 2.5 * (1 - (r / DOME) * (r / DOME));
  k.at(CANOPY.x, y0 + ROOF + 0.45, CANOPY.z, CANOPY.turn, () => {
    const rib = (a: number, from: number, w: number, d: number) =>
      k.at(0, 0, 0, a, () => {
        const n = from < 1 ? 9 : 6;
        for (let i = 0; i < n; i++) {
          const [r0, r1] = [i, i + 1].map((j) => from + ((DOME - 0.25 - from) * j) / n);
          const [y1, y2] = [high(r0), high(r1)];
          k.box(m.iron, 0x2e2822, (r0 + r1) / 2, (y1 + y2) / 2 - d / 2, 0, Math.hypot(r1 - r0, y2 - y1) + 0.03, d, w, 0, 0, Math.atan2(y2 - y1, r1 - r0));
        }
      });
    for (let i = 0; i < 8; i++) rib((i / 8) * PI * 2, 0.5, 0.2, 0.34);
    for (let i = 0; i < 16; i++) rib(((i + 0.5) / 16) * PI * 2 + (i % 2 ? 0.065 : -0.065), 2.7, 0.06, 0.12);
    for (const [r, t] of [[2.6, 0.09], [5.3, 0.075], [8, 0.075], [DOME - 0.3, 0.13]]) k.add(new THREE.TorusGeometry(r, t, 6, 64).rotateX(PI / 2), m.iron, 0x2e2822, 0, high(r) - 0.12, 0);
    for (let i = 0; i < 8; i++)
      k.at(0, 0, 0, ((i + 0.5) / 8) * PI * 2, () => {
        const slope = Math.atan2(high(8) - high(5.3), 2.7);
        k.add(new THREE.TorusGeometry(1.18, 0.04, 5, 28).rotateX(PI / 2).rotateZ(slope), m.iron, 0x2e2822, 6.65, high(6.65) - 0.1, 0);
      });
    k.cyl(m.iron, 0x2e2822, 0, high(0) - 0.2, 0, 0.62, 0.5, 0.42, 16);
    k.cyl(m.iron, 0x2e2822, 0, high(0) + 0.3, 0, 0.05, 0.4, 0.7, 12);
  });
  k.flush(b.root);
  // the panes, fritted with white dots
  const [N, M] = [64, 8];
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const r = (DOME * j) / M;
    const a = (i / N) * PI * 2;
    pos.push(Math.cos(a) * r, high(r), Math.sin(a) * r);
    uv.push(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    if (i < N && j < M) idx.push(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i, (j + 1) * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1);
  }
  const g = b.res.geometry(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const dots = canvasTexture(b, 64, 64, (c) => {
    c.fillStyle = 'rgba(176,200,214,0.34)';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(240,246,250,0.72)';
    for (const [x, y] of [[8, 8], [24, 8], [40, 8], [56, 8], [16, 24], [32, 24], [48, 24], [0, 24], [64, 24], [8, 40], [24, 40], [40, 40], [56, 40], [16, 56], [32, 56], [48, 56], [0, 56], [64, 56]]) {
      c.beginPath();
      c.arc(x, y, 4.6, 0, PI * 2);
      c.fill();
    }
  });
  dots.wrapS = dots.wrapT = THREE.RepeatWrapping;
  const glass = new THREE.Mesh(g, b.nightGlow(b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: dots, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.15, metalness: 0.1, emissive: 0xffc98a, emissiveIntensity: 0 }))), 0, 0.07));
  glass.position.set(CANOPY.x, y0 + ROOF + 0.5, CANOPY.z);
  glass.rotation.y = CANOPY.turn;
  glass.renderOrder = 2;
  b.add(glass);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [u, v, h] = [sx * cx, sz * cz, PIER / 2 + 0.05];
    footprintColliders(b, [fromCanopy(u - h, v - h), fromCanopy(u + h, v - h), fromCanopy(u + h, v + h), fromCanopy(u - h, v + h)], y0, y0 + ROOF);
  }
  footprintColliders(b, [fromCanopy(-HU, -HV), fromCanopy(HU, -HV), fromCanopy(HU, HV), fromCanopy(-HU, HV)], y0 + CEILING, y0 + ROOF);
  for (const [u, v] of [[-7.5, 0], [7.5, 0]]) {
    const [x, z] = fromCanopy(u, v);
    b.light(0xffcf94, 13, 26, x, y0 + 4.4, z, 0.12);
  }
  yield 'dome';
}

// ---- the fountain -------------------------------------------------------------------------------------------------------------------

/** A bowl on nothing: its lip at height 0, `r` across to the lip, fluted underneath. */
function bowl(r: number): THREE.BufferGeometry {
  const p: Pt[] = [[0.16, -0.62], [0.34, -0.6], [0.62, -0.46], [0.84, -0.26], [0.95, -0.1], [1.0, -0.07], [1.03, -0.02], [1.0, 0.02], [0.93, 0], [0.86, -0.1], [0.5, -0.2], [0, -0.22]];
  const g = new THREE.LatheGeometry(p.map(([a, y]) => new THREE.Vector2(a * r, y * r * 0.62)), 48);
  const q = g.getAttribute('position');
  for (let i = 0; i < q.count; i++) {
    const row = i % p.length;
    if (row < 1 || row > 4) continue;
    const k = 1 + 0.035 * Math.cos(Math.atan2(q.getZ(i), q.getX(i)) * 24);
    q.setXYZ(i, q.getX(i) * k, q.getY(i), q.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

/** A big scroll standing on its end, rolled to the +x side; `s` is its height. */
function scroll(s: number): THREE.BufferGeometry {
  const at: THREE.Vector3[] = [V(-0.42, 0, 0), V(-0.5, 0.22, 0), V(-0.38, 0.52, 0)];
  for (let i = 0; i <= 18; i++) {
    const a = PI * 0.95 - (i / 18) * PI * 3.1;
    const r = 0.4 * (1 - 0.72 * (i / 18));
    at.push(V(0.02 + Math.cos(a) * r, 0.62 + Math.sin(a) * r, 0));
  }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at), 60, 0.1, 7);
  return g.scale(s, s, s * 3.2);
}

function* fountain(b: DistrictBuilder, m: Looks, y0: number): Generator<string, void, void> {
  const k = new Kit();
  const wet = new Kit();
  const [fx, fz] = fromCanopy(0, FOUNTAIN.v);
  const water = b.res.material(fallsLook().clone());
  const run = b.res.texture(fallsLook().map!.clone());
  water.map = run;
  const glow = b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const { half: W, deep: D } = FOUNTAIN;
  const POOL = 0.42; // the water of the basin, and that of the pool above the steps
  const UPPER = 1.72;
  const STEPS = 5;
  const wide = 6.1;
  const across = V(1, 0, 0);
  // its own frame looks back at the canopy: +z is toward it, x to the right of whoever stands there
  const put = (fn: () => void) => k.at(fx, y0, fz, CANOPY.turn + PI, () => wet.at(fx, y0, fz, CANOPY.turn + PI, fn));
  put(() => {
    // the basin's wall, moulded, with rounded corners
    const plan: Pt[] = [];
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, PI * 1.5]] as const)
      for (let i = 0; i <= 6; i++) plan.push([sx * (W - 1.1) + Math.cos(a0 + (i / 6) * (PI / 2)) * 1.1, sz * (D - 1.1) + Math.sin(a0 + (i / 6) * (PI / 2)) * 1.1]);
    const loop = [...plan, plan[0]];
    const ways = inward(plan);
    k.add(strip(loop, [...ways, ways[0]], [[-0.16, 0], [-0.16, 0.12], [-0.02, 0.2], [0.04, 0.44], [-0.06, 0.52], [-0.12, 0.58], [-0.12, 0.66], [-0.04, 0.7], [0.36, 0.7], [0.42, 0.64], [0.42, 0.2]], 0, 1, () => 0), m.marble, MARBLE);
    const floor = new THREE.ShapeGeometry(new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x * 0.97, -z * 0.95)))).rotateX(-PI / 2);
    k.add(floor, m.marble, 0x7fb0b0, 0, 0.16, 0);
    // the steps the water comes down, and the pool above them
    for (let i = 0; i < STEPS; i++) {
      const top = POOL + ((UPPER - POOL) * (i + 1)) / STEPS;
      const z = 2.7 - i * 0.62;
      k.box(m.marble, i % 2 ? MARBLE : 0xe4cfa4, 0, top / 2, z - 0.31, wide * 2, top, 0.62);
      k.box(m.marble, 0xf4e6c6, 0, top - 0.03, z + 0.02, wide * 2 + 0.06, 0.07, 0.1);
      wet.painted(fall([V(0, top + 0.02, z - 0.55), V(0, top + 0.03, z), V(0, top - 0.04, z + 0.1), V(0, top - 0.27, z + 0.13)], wide * 2 - 0.2, wide * 2 - 0.2, across, 0.9, 6), water, 0, 0, 0);
    }
    const back = -D + 0.5;
    const front = 2.7 - STEPS * 0.62;
    k.box(m.marble, MARBLE, 0, UPPER / 2 - 0.06, (back + front) / 2, wide * 2, UPPER - 0.12, front - back);
    for (const [x, z, w, d] of [[-wide + 0.16, (back + front) / 2, 0.32, front - back], [wide - 0.16, (back + front) / 2, 0.32, front - back], [0, back + 0.16, wide * 2, 0.32]]) k.box(m.marble, 0xf4e6c6, x, UPPER + 0.02, z, w, 0.4, d);
    // the wings each side of the steps, lower, with a balustrade's weight of stone
    for (const e of [-1, 1]) {
      k.box(m.marble, 0xe4cfa4, e * (wide + 0.35), 0.72, -0.9, 0.7, 1.44, 6.6);
      k.box(m.marble, 0xf4e6c6, e * (wide + 0.35), 1.48, -0.9, 0.86, 0.14, 6.76);
      // the big scrolls, two and two, rolled toward the middle
      k.add(scroll(1.5), m.marble, MARBLE, e * 5.1, UPPER + 0.1, front + 0.35, e > 0 ? PI : 0);
      k.add(scroll(1.25), m.marble, 0xf4e6c6, e * 3.35, UPPER + 0.1, front + 0.25, e > 0 ? 0 : PI);
    }
    // the middle: a turned pedestal, the great bowl, the carved post over it with its own small bowl, and the finial
    const mid = -1.95;
    const turned = (p: readonly Pt[], x: number, y: number, z: number, c: number, seg = 32) => k.add(new THREE.LatheGeometry(p.map(([r, h]) => new THREE.Vector2(r, h)), seg), m.marble, c, x, y, z);
    turned([[1.25, 0], [1.25, 0.22], [1.05, 0.3], [0.98, 0.42], [0.62, 0.62], [0.56, 0.86], [0.7, 1.12], [0.92, 1.26], [0.92, 1.36], [0.6, 1.5]], 0, UPPER - 0.1, mid, MARBLE);
    k.add(bowl(2.55), m.marble, MARBLE, 0, 3.95, mid);
    k.box(m.marble, OCHRE, 0, 4.12, mid, 1.3, 0.5, 1.3);
    k.box(m.marble, MARBLE, 0, 4.42, mid, 1.5, 0.12, 1.5);
    k.box(m.marble, OCHRE, 0, 5.02, mid, 0.92, 1.1, 0.92);
    for (let i = 0; i < 4; i++)
      k.at(0, 0, mid, (i * PI) / 2, () => {
        k.box(m.marble, MARBLE, 0, 5.0, 0.48, 0.5, 0.8, 0.07);
        k.add(new THREE.SphereGeometry(0.17, 12, 8).scale(1, 1, 0.6), m.marble, 0xf4e6c6, 0, 5.02, 0.5); // a mask that spouts
        k.box(m.marble, MARBLE, 0.46, 5.02, 0.46, 0.16, 1.12, 0.16);
      });
    k.box(m.marble, 0xf4e6c6, 0, 5.62, mid, 1.24, 0.14, 1.24);
    turned([[0.42, 0], [0.42, 0.1], [0.24, 0.2], [0.2, 0.36], [0.44, 0.52], [0.52, 0.66], [0.5, 0.72], [0.3, 0.78], [0.2, 0.92], [0.3, 1.08], [0.28, 1.26], [0.12, 1.46], [0.05, 1.62], [0, 1.66]], 0, 5.68, mid, MARBLE, 20);
    // the two at the sides, in the basin
    for (const e of [-1, 1]) {
      const x = e * 7.95;
      turned([[0.8, 0], [0.8, 0.5], [0.66, 0.6], [0.4, 0.86], [0.36, 1.12], [0.5, 1.4], [0.6, 1.5]], x, 0.15, 1.3, MARBLE, 24);
      k.add(bowl(1.42), m.marble, MARBLE, x, 2.12, 1.3);
      k.box(m.marble, OCHRE, x, 2.5, 1.3, 0.62, 1.0, 0.62);
      k.box(m.marble, MARBLE, x, 3.03, 1.3, 0.8, 0.1, 0.8);
      turned([[0.3, 0], [0.18, 0.12], [0.26, 0.34], [0.24, 0.5], [0.06, 0.7], [0, 0.76]], x, 3.06, 1.3, MARBLE, 16);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2 + 0.2;
        const at = (r: number, y: number) => V(x + Math.cos(a) * r, y, 1.3 + Math.sin(a) * r);
        wet.painted(fall([at(0.3, 2.5), at(0.62, 2.78), at(0.98, 2.62), at(1.18, 2.1)], 0.03, 0.08, V(-Math.sin(a), 0, Math.cos(a)), 0.9, 8), water, 0, 0, 0);
        wet.painted(fall([at(1.38, 2.1), at(1.47, 2.02), at(1.5, 1.3), at(1.5, POOL)], 0.24, 0.34, V(-Math.sin(a), 0, Math.cos(a)), 1.4, 6), water, 0, 0, 0);
      }
      wet.painted(glowPatch(1.7, 1.7, 0x39484a), glow, x, POOL + 0.03, 1.3);
    }
    // the great bowl brims over; four masks spout into it; low jets play along the front
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * PI * 2;
      const at = (r: number, y: number) => V(Math.cos(a) * r, y, mid + Math.sin(a) * r);
      wet.painted(fall([at(2.5, 3.93), at(2.63, 3.85), at(2.68, 2.9), at(2.68, UPPER)], 0.34, 0.5, V(-Math.sin(a), 0, Math.cos(a)), 1.6, 8), water, 0, 0, 0);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      const at = (r: number, y: number) => V(Math.sin(a) * r, y, mid + Math.cos(a) * r);
      wet.painted(fall([at(0.6, 5.0), at(0.95, 4.98), at(1.3, 4.6), at(1.5, 3.9)], 0.07, 0.16, V(Math.cos(a), 0, -Math.sin(a)), 1, 8), water, 0, 0, 0);
    }
    for (let i = 0; i < 9; i++) {
      const x = -5.4 + i * 1.35;
      wet.painted(fall([V(x, POOL, 4.3), V(x, 1.25, 4.0), V(x, 1.3, 3.65), V(x, POOL, 3.2)], 0.04, 0.12, across, 0.8, 8), water, 0, 0, 0);
      wet.painted(glowPatch(0.4, 0.3, 0x56686a), glow, x, POOL + 0.03, 3.2);
    }
    for (const x of [-4.6, 0, 4.6]) wet.painted(glowPatch(2.6, 0.8, 0x4a3c22), glow, x, POOL + 0.025, 3.5);
    wet.painted(glowPatch(3.2, 1.6, 0x4a4a3c), glow, 0, UPPER + 0.03, mid);
    // the low iron fence round the front, open to nobody: the basin is behind it
    for (let i = 0; i <= 14; i++) k.box(m.iron, IRON, -W + 0.2 + (i * (W * 2 - 0.4)) / 14, 0.48, D + 0.75, 0.05, 0.96, 0.05);
    for (const y of [0.16, 0.86]) k.box(m.iron, IRON, 0, y, D + 0.75, W * 2 - 0.4, 0.045, 0.045);
    for (let i = 0; i < 14; i++) {
      const x = -W + 0.2 + ((i + 0.5) * (W * 2 - 0.4)) / 14;
      k.add(new THREE.TorusGeometry(0.24, 0.02, 4, 16), m.iron, 0x6a5426, x, 0.5, D + 0.75);
      for (const s of [-0.4, 0.4]) k.box(m.iron, IRON, x + s, 0.5, D + 0.75, 0.024, 0.68, 0.024);
    }
  });
  k.flush(b.root);
  yield 'fountain';
  // the still water: the basin and the pool above, one plane each
  const still = b.res.material(new THREE.MeshStandardMaterial({ color: 0x3f8f95, roughness: 0.1, metalness: 0.08, transparent: true, opacity: 0.82, emissive: 0x2a7f86, emissiveIntensity: 0.05 }));
  b.nightGlow(still, 0.05, 0.42);
  const low = new THREE.PlaneGeometry(W * 2 - 0.8, D * 2 - 0.8).rotateX(-PI / 2).translate(0, POOL, 0);
  const upper = new THREE.PlaneGeometry(wide * 2 - 0.6, 3.6).rotateX(-PI / 2).translate(0, UPPER + 0.06, -2.4);
  const pools = new THREE.Mesh(b.res.geometry(mergeGeometries([low, upper])), still);
  pools.position.set(fx, y0, fz);
  pools.rotation.y = CANOPY.turn + PI;
  pools.receiveShadow = true;
  pools.userData.dynamic = true;
  b.add(pools);
  const corners = [[-W, -D], [W, -D], [W, D], [-W, D]].map(([u, v]) => fromCanopy(u, FOUNTAIN.v + v));
  const rect = { minX: Math.min(...corners.map((p) => p[0])), maxX: Math.max(...corners.map((p) => p[0])), minZ: Math.min(...corners.map((p) => p[1])), maxZ: Math.max(...corners.map((p) => p[1])) };
  addWater(b, still, { rect: [rect.minX, rect.maxX, rect.minZ, rect.maxZ], calm: 0.45 });
  wet.flush(b.root);
  b.every((dt) => {
    run.offset.y = (run.offset.y + dt * 0.75) % 1;
  });
  // solid: the basin up to its rim, the steps and the pool, the three bowls, the fence
  const block = (u0: number, u1: number, v0: number, v1: number, top: number) =>
    footprintColliders(b, [fromCanopy(-u0, FOUNTAIN.v - v0), fromCanopy(-u1, FOUNTAIN.v - v0), fromCanopy(-u1, FOUNTAIN.v - v1), fromCanopy(-u0, FOUNTAIN.v - v1)], y0, y0 + top);
  block(-W, W, -D, D, 0.68);
  block(-wide - 0.7, wide + 0.7, -D + 0.4, 1.4, 1.9);
  block(-1.3, 1.3, -3.2, -0.7, 5.6);
  for (const e of [-1, 1]) block(e * 7.95 - 0.8, e * 7.95 + 0.8, 0.5, 2.1, 3);
  block(-W + 0.2, W - 0.2, D + 0.68, D + 0.82, 0.95);
  for (let i = 0; i < 6; i++) {
    const [x, z] = fromCanopy(-W + 1.8 + i * 3.1, FOUNTAIN.v - 3);
    b.waterZones.push({ name: 'Palazzo Fountain', minX: x - 1.2, maxX: x + 1.2, minZ: z - 1.2, maxZ: z + 1.2, y: y0 + 0.7 });
  }
  const [lx, lz] = fromCanopy(0, FOUNTAIN.v - 8.4);
  b.light(0xffe0b0, 9, 20, lx, y0 + 4.2, lz, 0);
  b.staticMarkers.push({ x: fx, z: fz, color: '#9fe8ff', glyph: '⛲', size: 2.6 });
  const [px, pz] = fromCanopy(8.4, FOUNTAIN.v - D + 0.2);
  b.pickup(px, y0 + 1, pz, 3, 'Palazzo Fountain Pack', true);
  yield 'water';
}

// ---- the beds and the court ---------------------------------------------------------------------------------------------------------

const EARTH = 0.52;
const WALL: readonly Pt[] = [[0, -0.02], [0, 0.1], [0.05, 0.14], [0.05, 0.5], [-0.04, 0.55], [-0.04, 0.68], [0.36, 0.68], [0.36, EARTH - 0.04]];
const FLOWERS: readonly Pt[] = [[0.38, EARTH], [0.5, EARTH + 0.2], [0.85, EARTH + 0.3], [1.15, EARTH + 0.26], [1.35, EARTH]];
const HEDGE: readonly Pt[] = [[1.3, EARTH], [1.27, EARTH + 0.4], [1.34, EARTH + 0.6], [1.6, EARTH + 0.68], [1.9, EARTH + 0.66], [2.1, EARTH + 0.52], [2.12, EARTH]];

function* beds(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  // (and the columns, of the hedges' own leaves)
  const rand = b.rand;
  const { grass, box, bloom } = yield* gardenLooks(b);
  const walls: THREE.BufferGeometry[] = [];
  const hedges: THREE.BufferGeometry[] = [];
  const blooms: THREE.BufferGeometry[] = [];
  const lawns: THREE.BufferGeometry[] = [];
  for (const raw of BEDS) {
    const line = even(raw, 1);
    const ways = inward(line);
    const loop = [...line, line[0]];
    const all = [...ways, ways[0]];
    const soft = eased(line, ways, 2.12);
    const green = [...soft, soft[0]];
    walls.push(strip(loop, all, WALL, y0, 1, () => 0));
    const flat = new THREE.ShapeGeometry(new THREE.Shape(line.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-PI / 2).translate(0, y0 + EARTH, 0);
    const p = flat.getAttribute('position');
    const uv = flat.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2);
    lawns.push(flat);
    footprintColliders(b, line, y0, y0 + EARTH + 0.1);
    blooms.push(strip(loop, green, FLOWERS, y0, 1.5, () => (rand() - 0.5) * 0.12));
    if (Math.abs(areaOf(raw)) > 60) {
      hedges.push(strip(loop, green, HEDGE, y0, 1.6, () => (rand() - 0.5) * 0.08));
      // (what stops you is the hedge's middle)
      for (let i = 0; i < line.length; i += 2) {
        const [p0, p1] = [i, (i + 2) % line.length].map((j) => [line[j][0] + soft[j][0] * 1.7, line[j][1] + soft[j][1] * 1.7]);
        b.collider(Math.min(p0[0], p1[0]) - 0.24, Math.max(p0[0], p1[0]) + 0.24, Math.min(p0[1], p1[1]) - 0.24, Math.max(p0[1], p1[1]) + 0.24, y0 + EARTH, y0 + EARTH + 0.62);
      }
    }
    yield 'beds';
  }
  const wall = floodlit(b, solid(b, STONE, 0.8), 0.22);
  wall.side = THREE.DoubleSide;
  columns(b, y0, box);
  for (const [list, mat, cast] of [[walls, wall, true], [lawns, grass, false], [hedges, box, true], [blooms, bloom, false]] as const) {
    const mesh = new THREE.Mesh(b.res.geometry(mergeGeometries([...list], false)), mat);
    for (const g of list) g.dispose();
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    b.add(mesh);
  }
}

/** Small dark setts laid in fans, and the cream bands across them. */
function court(b: DistrictBuilder, y0: number): void {
  const S = 512;
  const map = canvasTexture(b, S, S, (c) => {
    c.fillStyle = '#4c4742';
    c.fillRect(0, 0, S, S);
    const n = 32;
    const s = S / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const l = 34 + b.rand() * 11;
      c.fillStyle = `hsl(${22 + b.rand() * 14} ${6 + b.rand() * 6}% ${l}%)`;
      const x = i * s + (j % 2 ? s / 2 : 0);
      for (const off of [0, -S]) c.fillRect(x + off + 1.2, j * s + 1.2, s - 2.4, s - 2.4);
      c.fillStyle = 'rgba(255,240,220,0.07)';
      for (const off of [0, -S]) c.fillRect(x + off + 1.6, j * s + 1.6, s - 4, 2.4);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const over = { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 } as const;
  const setts = b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 0.82, ...over }));
  const shape = new THREE.Shape(COURT.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = b.res.geometry(new THREE.ShapeGeometry(shape).rotateX(-PI / 2));
  const p = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4.4, p.getZ(i) / 4.4);
  const floor = new THREE.Mesh(g, setts);
  floor.position.y = y0 + 0.03;
  floor.receiveShadow = true;
  b.add(floor);
  const cream = b.res.material(new THREE.MeshStandardMaterial({ color: 0xb9ab90, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  const bands = new Pile();
  for (const [[ax, az], [cx, cz], wide] of BANDS) bands.add(new THREE.PlaneGeometry(Math.hypot(cx - ax, cz - az), wide).rotateX(-PI / 2), (ax + cx) / 2, y0 + 0.036, (az + cz) / 2, 0, Math.atan2(-(cz - az), cx - ax));
  bands.mesh(b, cream);
}

/** The screen of cypresses, clipped into columns. */
function columns(b: DistrictBuilder, y0: number, leaves: THREE.Material): void {
  const green = new Pile();
  for (const [x, z, h] of COLUMNS) {
    const g = cypressShape(b, h, 0.6);
    // (a column, not a flame: as wide near the top as low down)
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / h + 0.5;
      const r = Math.hypot(p.getX(i), p.getZ(i));
      const want = 0.46 * Math.min(1, 0.7 + t * 2) * Math.sqrt(Math.max(0, Math.min(1, (1.02 - t) * 7)));
      const s = r > 0.02 ? (want * (0.9 + 0.22 * b.rand())) / r : 1;
      p.setX(i, p.getX(i) * s);
      p.setZ(i, p.getZ(i) * s);
    }
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * Math.round(h / 1.5));
    green.add(g, x, y0 + h / 2 + EARTH, z);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, y0, y0 + h, true);
  }
  green.mesh(b, leaves, true);
}

/** The bell crew by the hotel's wall and guests with them, and two brass luggage carts. */
function bellCrew(b: DistrictBuilder, m: Looks, y0: number): void {
  const k = new Kit();
  const brass = b.res.material(new THREE.MeshStandardMaterial({ color: 0xc9983c, roughness: 0.28, metalness: 0.75 }));
  for (const [u, v, turn] of [[4.2, -12.6, 0.2], [6.4, -12.3, -0.3]] as const) {
    const [x, z] = fromCanopy(u, v);
    k.at(x, y0 + 0.03, z, CANOPY.turn + turn, () => {
      k.box(m.stone, 0x6b1f24, 0, 0.27, 0, 1.15, 0.07, 0.62);
      k.box(brass, 0xffffff, 0, 0.21, 0, 1.2, 0.05, 0.66);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(m.iron, IRON, sx * 0.46, 0.1, sz * 0.24, 0.09, 0.09, 0.05, 10, 0, PI / 2);
      for (const sz of [-1, 1]) {
        // a hoop from end to end each side, a rail to hang coats on over them
        k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.54, 0.25, sz * 0.27), V(-0.54, 1.3, sz * 0.27), V(-0.3, 1.72, sz * 0.12), V(0, 1.82, 0), V(0.3, 1.72, sz * -0.12), V(0.54, 1.3, sz * -0.27), V(0.54, 0.25, sz * -0.27)]), 30, 0.02, 6), brass, 0xffffff);
      }
      for (const [bx, w, h, d, c] of [[-0.28, 0.42, 0.6, 0.3, 0x23303f], [0.22, 0.46, 0.44, 0.34, 0x5a2a22]] as const) {
        k.box(m.stone, c, bx, 0.31 + h / 2, 0, w, h, d);
        k.box(brass, 0xffffff, bx, 0.31 + h * 0.75, d / 2 + 0.005, 0.1, 0.03, 0.01);
      }
      k.box(m.stone, 0x8a6a42, 0.2, 0.88, 0, 0.4, 0.26, 0.28);
    });
    b.collider(x - 0.55, x + 0.55, z - 0.5, z + 0.5, y0, y0 + 1.1);
  }
  k.flush(b.root);
  const crew: Stander[] = ([[-6.4, -12.4, 0.3, 'talk'], [-5.4, -11.8, 3.6, 'phone'], [5.3, -11.2, 0.1, 'hold'], [8.6, -12.4, -0.5, 'pockets'], [9.5, -11.8, 2.2, 'talk'], [-11.6, 12.8, 2.9, 'photo']] as const).map(([u, v, turn, pose]) => {
    const [x, z] = fromCanopy(u, v);
    return { x, y: y0 + 0.03, z, yaw: CANOPY.turn + turn, pose };
  });
  standers(b, 'bell', crew);
}

/** A post with four lanterns round a fifth. */
function lamps(b: DistrictBuilder, m: Looks, y0: number): void {
  const k = new Kit();
  for (const [i, [x, z]] of LAMPS.entries()) {
    k.at(x, y0 + EARTH - 0.1, z, 0.5 + i, () => {
      k.cyl(m.iron, IRON, 0, 0.9, 0, 0.2, 0.3, 0.8, 8);
      k.cyl(m.iron, IRON, 0, 2.7, 0, 0.06, 0.1, 3.2, 8);
      k.cyl(m.iron, IRON, 0, 1.4, 0, 0.14, 0.2, 0.2, 8);
      for (let a = 0; a < 4; a++)
        k.at(0, 0, 0, (a * PI) / 2, () => {
          k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 3.5, 0), V(0.3, 3.4, 0), V(0.56, 3.62, 0), V(0.58, 3.86, 0)]), 10, 0.028, 5), m.iron, IRON);
          lantern(k, m, 0.58, 4.42, 0, 0.5);
        });
      lantern(k, m, 0, 5.1, 0, 0.62);
    });
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, y0, y0 + 4.6, true);
  }
  k.flush(b.root);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const road = await lanes();
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID];
  await ensureTerrain(BOUNDS);
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: 0, z: 0 },
    version: 1,
    estimate: { vertices: 120000, geometryMB: 6, canvasMB: 5 },
    build: function* (b: DistrictBuilder): Generator<string, void, void> {
      const y0 = R.y(CANOPY.x, CANOPY.z);
      const m: Looks = {
        stone: floodlit(b, painted(b, 0.78), 0.46),
        marble: floodlit(b, painted(b, 0.42), 0.4),
        iron: painted(b, 0.5, 0.55),
        lamp: glowing(b, 0xf4ead4, 0xffd9a0, 0.95, 0.06),
      };
      yield* canopy(b, m, y0);
      yield* fountain(b, m, y0);
      yield* beds(b, y0);
      court(b, y0);
      lamps(b, m, y0);
      bellCrew(b, m, y0);
      yield 'court';
      yield* plant(b, TREES, { x: 0, z: 0 }, (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, r + 0.35));
    },
  });
  return [ID];
}
