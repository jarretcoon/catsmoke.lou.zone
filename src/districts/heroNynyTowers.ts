// The New York-New York hotel: one building that reads as a cluster of skyscrapers. Footprints are the map's building parts
// (heroNynyMap.ts); heights follow the parts' floor counts and the published 529 ft (161 m) of the Empire State tower; the colours and
// crowns follow photographs of the real resort.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { NYNY_OSM } from './heroNynyMap.ts';
import { rideLine, tunnelHole } from './heroNynyRide.ts';
import { Pile, Skin, box, footprintColliders, frame, glowing, rect, roof, solid } from './heroNynyKit.ts';
import type { FacadeStyle, Flood, Pt, RGB } from './heroNynyKit.ts';

const STYLE = {
  esb: { wall: '#bdb4a4', glass: '#23262e', trim: '#d2cabb', pattern: 'piers', bayW: 3.2, floorH: 3.1, lit: 0.22 },
  chrysler: { wall: '#d9d6cc', glass: '#262a31', trim: '#8f8c84', pattern: 'punched', bayW: 2.9, floorH: 3.05, lit: 0.2 },
  peach: { wall: '#b57f5c', glass: '#2c2523', trim: '#d3a883', pattern: 'punched', bayW: 3, floorH: 3.05, lit: 0.16 },
  brown: { wall: '#7c4f3d', glass: '#261d20', trim: '#a5755a', pattern: 'ribbon', bayW: 3.4, floorH: 3.05, lit: 0.16 },
  plum: { wall: '#b8784a', glass: '#621a2c', trim: '#b8743f', pattern: 'curtain', bayW: 3, floorH: 3.1, lit: 0.07, rough: 0.35, metal: 0.15 },
  lever: { wall: '#e6e4dc', glass: '#35659c', trim: '#c9c7c0', pattern: 'ribbon', bayW: 3.2, floorH: 3.1, lit: 0.2, rough: 0.45, metal: 0.15 },
  seagram: { wall: '#9c6c34', glass: '#120f0d', trim: '#6e4d27', pattern: 'ribbon', bayW: 2.4, floorH: 3, lit: 0.14, rough: 0.4, metal: 0.35 },
  fins: { wall: '#e0d8c4', glass: '#2b2a2e', trim: '#b9b09b', pattern: 'fins', bayW: 2.3, floorH: 3, lit: 0.18 },
  navy: { wall: '#1b2244', glass: '#1c2650', trim: '#6b7296', pattern: 'curtain', bayW: 2.8, floorH: 3, lit: 0.06, rough: 0.2, metal: 0.5 },
  teal: { wall: '#2b6b70', glass: '#2d737a', trim: '#9cc2c0', pattern: 'curtain', bayW: 3, floorH: 3, lit: 0.07, rough: 0.2, metal: 0.45 },
  ornate: { wall: '#cbbfa2', glass: '#262830', trim: '#e3dac2', pattern: 'deco', bayW: 3.1, floorH: 3.4, lit: 0.2 },
  deco: { wall: '#d8c294', glass: '#2d5f78', trim: '#5f93a8', pattern: 'deco', bayW: 3, floorH: 3.3, lit: 0.18 },
  podium: { wall: '#9c7b62', glass: '#2a2320', trim: '#b99d80', pattern: 'stone', bayW: 3.6, floorH: 3.6, lit: 0.3 },
  garage: { wall: '#b9ae97', glass: '#2a2826', trim: '#8e856f', pattern: 'deck', bayW: 4.5, floorH: 3.1, lit: 0.55, light: '#cfe2b8' },
} satisfies Record<string, FacadeStyle>;

type Name = keyof typeof STYLE;

/** The light thrown up a tower at night: strong at the foot, fading up, plus a band of white at the crown from `crown` metres. */
function uplight(color: RGB, strength: number, reach = 45, crown = Infinity, crownStrength = 0): Flood {
  return (y) => {
    if (y >= crown) return [crownStrength, crownStrength, crownStrength * 1.02];
    const k = strength * (0.28 + 0.72 * Math.exp(-y / reach));
    return [color[0] * k, color[1] * k, color[2] * k];
  };
}

const AMBER: RGB = [1, 0.58, 0.22];
const WHITE: RGB = [0.9, 0.93, 1];

export function* buildTowers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const skins = new Map<Name, Skin>();
  const skin = (n: Name): Skin => {
    let s = skins.get(n);
    if (!s) skins.set(n, (s = new Skin(STYLE[n])));
    return s;
  };
  const roofs = solid(b, 0x55504a, 0.95);
  const stone = solid(b, 0xd9d2c0, 0.8);
  const sandstone = solid(b, 0xb49272, 0.85);
  const steel = solid(b, 0xd3d9e0, 0.28, 0.75);
  const litStone = glowing(b, 0xece8dc, 0xfff6e4, 0.85);
  const neon = glowing(b, 0xd9cdea, 0xc9a8ff, 1.5);
  const red = glowing(b, 0x7a1a14, 0xff2a1a, 2.2, 0.3);
  const crownGlass = glowing(b, 0x3a4048, 0xf4f6ff, 1.6);
  const lamp = new Pile();

  const ring = (id: string): ReadonlyArray<Pt> => NYNY_OSM[`way/${id}`];
  /** A whole flat-topped tower: walls, roof, a parapet band. */
  const tower = (style: Name, p: ReadonlyArray<Pt>, top: number, flood: Flood, only?: (nx: number, nz: number) => boolean): void => {
    skin(style).prism(p, y0, y0 + top, flood, y0, only);
    skin(style).prism(p, y0 + top, y0 + top + 1.2, flood, y0, only ?? undefined);
    roof(b, p, y0 + top + 0.02, roofs);
  };
  const block = (m: THREE.Material, cx: number, y: number, cz: number, w: number, h: number, d: number, yaw = 0): void => {
    b.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), cx, y0 + y + h / 2, cz, yaw);
  };
  const beacon = (x: number, y: number, z: number) => lamp.add(new THREE.SphereGeometry(0.55, 8, 6), x, y0 + y, z);
  const edgeLights = (ring: ReadonlyArray<Pt>, y: number, m: Pile, r = 0.22) => {
    const c = ring.map(([x, z]) => new THREE.Vector3(x, y0 + y, z));
    for (let i = 0; i < c.length; i++) m.bar(c[i], c[(i + 1) % c.length], r);
  };

  // ---- Empire State (the tallest, 161 m) ---------------------------------------------------------------------------------------
  {
    const p = ring('115661796');
    const f = frame(p);
    const flood = uplight(WHITE, 0.4, 100, y0 + 108, 0.85);
    const s = skin('esb');
    s.prism(p, y0, y0 + 106, flood, y0);
    roof(b, p, y0 + 106, roofs);
    s.piers(p, y0, y0 + 108, 6.4, 0.9, 0.9, flood);
    for (const [k, from, to] of [
      [0.82, 106, 123],
      [0.65, 123, 134],
      [0.48, 134, 140],
    ] as const) {
      const r = f.ring(f.w * k, f.d * k);
      s.prism(r, y0 + from, y0 + to, flood, y0);
      s.piers(r, y0 + from, y0 + to + 1.4, 3.2, 0.6, 0.6, flood);
      roof(b, r, y0 + to, roofs);
      for (const [x, z] of r) beacon(x, to + 1.7, z);
    }
    // the mast: three lit stages and the lantern
    for (const [r0, r1, from, to] of [
      [4.6, 4.2, 140, 148],
      [3.3, 2.9, 148, 154],
      [2.2, 2, 154, 157.6],
    ] as const) {
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, to - from, 12), litStone), f.cx, y0 + (from + to) / 2, f.cz);
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(r0 + 0.35, r0 + 0.35, 0.5, 12), stone), f.cx, y0 + from + 0.25, f.cz);
    }
    b.add(new THREE.Mesh(new THREE.ConeGeometry(2, 2.2, 12), litStone), f.cx, y0 + 158.7, f.cz);
    b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.2, 6), steel), f.cx, y0 + 159.9, f.cz);
    beacon(f.cx, 161, f.cz);
  }
  yield 'empire state';

  // ---- Chrysler (the north spire with the sunburst crown) ----------------------------------------------------------------------
  {
    const p = ring('115661792');
    const q = ring('115661807');
    const c = box(q);
    const flood = uplight(WHITE, 0.45, 110, y0 + 112, 0.85);
    const s = skin('chrysler');
    s.prism(p, y0, y0 + 96, flood, y0);
    roof(b, p, y0 + 96, roofs);
    s.prism(q, y0 + 96, y0 + 112, flood, y0);
    roof(b, q, y0 + 112, roofs);
    s.piers(q, y0 + 60, y0 + 113, 5.6, 0.7, 1.1, flood);
    const top = rect(c.cx, c.cz, 13.6, 12.4);
    s.prism(top, y0 + 112, y0 + 122, flood, y0);
    s.piers(top, y0 + 112, y0 + 123.5, 4.4, 0.55, 0.8, flood);
    roof(b, top, y0 + 122, roofs);
    // the steel eagles at the shoulders
    for (const [x, z] of [
      [-174.7, 1325.2],
      [-157.4, 1325.3],
      [-174.7, 1331.7],
      [-157.5, 1331.9],
    ] as const) {
      const yaw = Math.atan2(x - c.cx, z - c.cz);
      const eagle = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3.6, 4), steel);
      eagle.position.set(x + Math.sin(yaw) * 1.4, y0 + 111, z + Math.cos(yaw) * 1.4);
      eagle.rotation.set(Math.PI / 2, yaw, 0, 'YXZ');
      b.add(eagle);
    }
    // the crown: seven tiers of arches, each with its triangle windows
    const glass = new Pile();
    let y = 122;
    for (let i = 0; i < 7; i++) {
      const hw = 6.6 * (1 - i * 0.115);
      const shape = new THREE.Shape();
      shape.moveTo(-hw, 0);
      shape.absarc(0, 0, hw, Math.PI, 0, true);
      shape.lineTo(-hw, 0);
      for (let f = 0; f < 4; f++) {
        const yaw = (f * Math.PI) / 2;
        const out = hw * 0.86;
        const arch = new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false, curveSegments: 14 });
        arch.scale(1, 1.12, 1);
        const mesh = new THREE.Mesh(arch, steel);
        mesh.position.set(c.cx + Math.sin(yaw) * out, y0 + y, c.cz + Math.cos(yaw) * out);
        mesh.rotation.y = yaw;
        b.add(mesh);
        const teeth = i < 5 ? 7 - i : 3;
        for (let k = 0; k < teeth; k++) {
          const a = Math.PI * (0.12 + (0.76 * k) / Math.max(1, teeth - 1));
          const tri = new THREE.Shape();
          tri.moveTo(-hw * 0.09, 0);
          tri.lineTo(hw * 0.09, 0);
          tri.lineTo(0, hw * 0.3);
          tri.closePath();
          const g = new THREE.ShapeGeometry(tri);
          g.rotateZ(a - Math.PI / 2);
          g.translate(Math.cos(a) * hw * 0.6, Math.sin(a) * hw * 0.67, out + 0.6);
          glass.add(g, c.cx, y0 + y, c.cz, 0, yaw, 0);
        }
      }
      block(steel, c.cx, y, c.cz, hw * 1.5, 3.2, hw * 1.5);
      y += 3.15 - i * 0.14;
    }
    glass.mesh(b, crownGlass);
    b.add(new THREE.Mesh(new THREE.ConeGeometry(1.3, 9, 8), steel), c.cx, y0 + y + 4.5, c.cz);
    b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 4, 6), steel), c.cx, y0 + y + 10, c.cz);
    beacon(c.cx, y + 12.2, c.cz);
  }
  yield 'chrysler';

  // ---- the tall sandstone tower with the neon rooflines ------------------------------------------------------------------------
  {
    const p = ring('115661799');
    const f = frame(p);
    const flood = uplight(AMBER, 1.15, 140);
    tower('peach', p, 114, flood);
    skin('peach').piers(p, y0, y0 + 115, 9, 0.6, 1.4, flood);
    const lines = new Pile();
    let from = 114;
    for (const [k, h] of [
      [0.72, 8],
      [0.46, 5],
    ] as const) {
      const r = f.ring(f.w * k, f.d * k);
      skin('peach').prism(r, y0 + from, y0 + from + h, flood, y0);
      roof(b, r, y0 + from + h, roofs);
      block(sandstone, f.cx, from + h, f.cz, f.w * k + 1, 0.8, f.d * k + 1, f.yaw);
      from += h;
      edgeLights(f.ring(f.w * k + 1.2, f.d * k + 1.2), from + 0.4, lines);
    }
    block(sandstone, f.cx, 114, f.cz, f.w + 0.8, 1.2, f.d + 0.8, f.yaw);
    edgeLights(f.ring(f.w + 1, f.d + 1), 113.4, lines);
    edgeLights(f.ring(f.w + 1, f.d + 1), 111.6, lines, 0.16);
    lines.mesh(b, neon);
    for (const [x, z] of f.ring(f.w, f.d)) beacon(x, 116, z);
  }

  // ---- the brown art-deco tower with the rounded shoulders ---------------------------------------------------------------------
  {
    const p = ring('115661798');
    const f = frame(p);
    const flood = uplight(AMBER, 0.85, 130);
    tower('brown', p, 108, flood);
    const lines = new Pile();
    const bw = f.w * 0.74;
    const bd = f.d * 0.6;
    const v = (u: number, y: number, w: number) => {
      const [x, z] = f.at(u, w);
      return new THREE.Vector3(x, y0 + y, z);
    };
    // the shoulders: a block whose two outer top corners are rounded right over
    const half = bw / 2;
    const [foot, top, turn] = [108, 118, 5.5];
    const outline = new THREE.Shape();
    outline.moveTo(-half, 0);
    outline.lineTo(half, 0);
    outline.lineTo(half, top - foot - turn);
    outline.absarc(half - turn, top - foot - turn, turn, 0, Math.PI / 2, false);
    outline.lineTo(-half + turn, top - foot);
    outline.absarc(-half + turn, top - foot - turn, turn, Math.PI / 2, Math.PI, false);
    outline.closePath();
    const geo = new THREE.ExtrudeGeometry(outline, { depth: bd, bevelEnabled: false, curveSegments: 10 });
    geo.translate(0, 0, -bd / 2);
    b.add(new THREE.Mesh(geo, sandstone), f.cx, y0 + foot, f.cz, f.yaw);
    // the taller middle, with the upright neon strips
    const mw = bw * 0.44;
    skin('brown').prism(f.ring(mw, bd + 0.8), y0 + foot, y0 + 126, flood, y0);
    roof(b, f.ring(mw, bd + 0.8), y0 + 126, roofs);
    block(sandstone, f.cx, 126, f.cz, mw + 0.8, 0.8, bd + 1.6, f.yaw);
    for (const side of [-1, 1]) {
      const w = side * (bd / 2 + 0.55);
      for (let k = -1; k <= 1; k++) lines.bar(v(k * 1.5, 112, w), v(k * 1.5, 126.4 - Math.abs(k) * 1.6, w), 0.17);
      // neon round each shoulder
      for (const end of [-1, 1]) {
        const e = side * (bd / 2 + 0.1);
        lines.bar(v(end * (half + 0.1), foot, e), v(end * (half + 0.1), top - turn, e), 0.18);
        for (let k = 0; k < 6; k++) {
          const [a0, a1] = [(k / 6) * (Math.PI / 2), ((k + 1) / 6) * (Math.PI / 2)];
          const on = (a: number) => v(end * (half - turn + Math.cos(a) * (turn + 0.1)), top - turn + Math.sin(a) * (turn + 0.1), e);
          lines.bar(on(a0), on(a1), 0.18);
        }
      }
    }
    block(sandstone, f.cx, 108, f.cz, f.w + 0.6, 1, f.d + 0.6, f.yaw);
    lines.mesh(b, neon);
    beacon(f.cx, 129, f.cz);
  }
  yield 'art deco towers';

  // ---- the flat-topped slabs --------------------------------------------------------------------------------------------------
  tower('plum', ring('115661805'), 106, uplight(AMBER, 0.7, 80));
  {
    const f = frame(ring('115661805'));
    block(sandstone, f.cx, 106, f.cz, f.w + 0.5, 2.4, f.d + 0.5, f.yaw);
  }
  tower('lever', ring('115661801'), 103, uplight(WHITE, 0.3, 40));
  {
    // the gabled front with the clock, beside the striped slab
    const p = ring('115661795');
    const bb = box(p);
    const flood = uplight(AMBER, 1.2, 110);
    tower('peach', p, 96, flood);
    for (const [fx, ry] of [
      [bb.x0 - 0.1, -Math.PI / 2],
      [bb.x1 + 0.1, Math.PI / 2],
    ] as const) {
      const gable = new THREE.Shape();
      gable.moveTo(-bb.d / 2, 0);
      gable.lineTo(bb.d / 2, 0);
      gable.lineTo(0, 7);
      gable.closePath();
      const g = new THREE.Mesh(new THREE.ShapeGeometry(gable), sandstone);
      g.position.set(fx, y0 + 96.6, bb.cz);
      g.rotation.y = ry;
      b.add(g);
      const clock = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), litStone);
      clock.position.set(fx + Math.sign(ry) * 0.12, y0 + 99.2, bb.cz);
      clock.rotation.y = ry;
      b.add(clock);
    }
  }
  tower('seagram', ring('115661791'), 100, uplight(AMBER, 0.95, 100));
  {
    // cream fins toward the Strip, dark blue glass away from it
    const p = ring('115661800');
    const flood = uplight(WHITE, 0.32, 60);
    skin('fins').prism(p, y0, y0 + 97, flood, y0, (nx, nz) => nx > 0.5 || nz > 0.5);
    skin('navy').prism(p, y0, y0 + 97, uplight(WHITE, 0.08), y0, (nx, nz) => !(nx > 0.5 || nz > 0.5));
    roof(b, p, y0 + 97, roofs);
  }
  tower('teal', ring('115661802'), 82, uplight(WHITE, 0.1));
  yield 'slabs';

  // ---- the old tower with the lantern cupola -----------------------------------------------------------------------------------
  {
    const p = ring('115661797');
    const f = frame(p);
    const flood = uplight(AMBER, 0.85, 60, y0 + 66, 0.7);
    tower('ornate', p, 64, flood);
    roof(b, p, y0 + 65.3, stone);
    const r = f.ring(10, 10);
    skin('ornate').prism(r, y0 + 65, y0 + 74, flood, y0);
    roof(b, r, y0 + 74, roofs);
    for (const [x, z] of r) {
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 8, 10), litStone), x, y0 + 72, z);
      b.add(new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.2, 10), stone), x, y0 + 77.6, z);
    }
    b.add(new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4, 5, 8), litStone), f.cx, y0 + 76.5, f.cz);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4.6, 6), stone), f.cx + Math.sin(a) * 4.1, y0 + 76.5, f.cz + Math.cos(a) * 4.1);
    }
    b.add(new THREE.Mesh(new THREE.SphereGeometry(3.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), stone), f.cx, y0 + 79, f.cz);
    b.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1.1, 2.6, 8), litStone), f.cx, y0 + 84, f.cz);
    b.add(new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 8), stone), f.cx, y0 + 86.6, f.cz);
  }

  // ---- the art-deco block on the north-east corner (the map's Shake Shack part) -------------------------------------------------
  {
    const p = ring('115661794');
    const bb = box(p);
    const flood = uplight(AMBER, 0.4, 30);
    tower('deco', p, 36, flood);
    const r = rect(bb.cx, bb.cz, bb.w * 0.7, bb.d * 0.7);
    skin('deco').prism(r, y0 + 36, y0 + 44, flood, y0);
    roof(b, r, y0 + 44, roofs);
    skin('deco').piers(p, y0, y0 + 39, 4.4, 0.5, 0.7, flood);
  }

  // ---- the casino block everything stands on, and the parking garage behind ----------------------------------------------------
  {
    // (its corner by the footbridge is the tomb's terrace: heroNynyCorner.ts)
    const p = NYNY_OSM['way/115661793'].filter(([x, z]) => !(z > 1520 && x > -130));
    skin('podium').prism(p, y0, y0 + 15, uplight(AMBER, 0.32, 12), y0);
    skin('podium').prism(p, y0 + 15, y0 + 16.1, uplight(AMBER, 0.32, 12), y0);
    roof(b, p, y0 + 15.05, roofs, tunnelHole(rideLine(y0), y0 + 15.05)); // the coaster goes down through it (heroNynyCoaster.ts)
    footprintColliders(b, p, y0, y0 + 15);
    const g = NYNY_OSM['way/29709970'];
    skin('garage').prism(g, y0, y0 + 24, uplight(WHITE, 0.05), y0);
    roof(b, g, y0 + 24, roofs);
    footprintColliders(b, g, y0, y0 + 24);
  }
  lamp.mesh(b, red);
  yield 'podium';
  for (const s of skins.values()) {
    s.mesh(b);
    yield `skin ${s.style.wall}`;
  }
}
