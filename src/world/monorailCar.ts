import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakeGroup } from '../meshBake';
import { basic, mat, mesh } from './props';

/*
 * One car of the Las Vegas Monorail, local frame: x across, y up from the top of the guideway beam, z along the car.
 *
 * Checked against real photos of the train (a Wikimedia view from above and a Tripadvisor view from the side): a pearl-white
 * body with rounded roof edges and a smoothly rounded, bullet-shaped nose; one long band of dark windows divided by thin
 * white pillars; a big dark wrap-round windscreen; black rubber joints between the cars; a light-blue sill line, the wordmark
 * low on the skirt; the carriage dark underneath where it straddles the beam.
 *
 * The body is a loft of rounded-rectangle rings (one ring pair for a middle car, the same plus a tapering nose for an end
 * car). From inside the body is see-through, so the rider in the front seat looks straight out through the windscreen.
 */

export const MONO_CAR = 9;
const W = 2.9; // body width
const Y0 = 0.15; // underside of the body
const Y1 = 3.0; // roof
const RT = 0.6; // roof corner radius
const RB = 0.4; // lower corner radius
const NOSE = 2.0; // how far the nose reaches past the end of the car
const YC = (Y0 + Y1) / 2;
const WIN_Y0 = 1.62; // the foot of the window band
const WIN_LEN = MONO_CAR - 1.0;

type Pt = [number, number];

/** A rounded rectangle, counter-clockwise seen from +z, starting at the middle of the right side. */
function outline(w: number, y0: number, y1: number, rt: number, rb: number, n: number): Pt[] {
  const out: Pt[] = [];
  const arc = (cx: number, cy: number, r: number, a0: number): void => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * (Math.PI / 2);
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  arc(w / 2 - rt, y1 - rt, rt, 0);
  arc(-w / 2 + rt, y1 - rt, rt, Math.PI / 2);
  out.push([-w / 2, WIN_Y0]); // the foot of the window band, left
  arc(-w / 2 + rb, y0 + rb, rb, Math.PI);
  arc(w / 2 - rb, y0 + rb, rb, Math.PI * 1.5);
  out.push([w / 2, WIN_Y0]); // and right
  return out;
}
const BASE = outline(W, Y0, Y1, RT, RB, 5);
/** The outline segments that are window: from the top of each straight side down to the foot of the band. */
const WIN_SEGS = [BASE.length - 1, 11 + 0];
const WIN_Y1 = Y1 - RT; // the band starts where the roof curve ends

/** Triangles for a strip of rings (each an array of points with its own z); `from..to` limits the outline points used. */
function loft(rings: Array<{ z: number; pts: Pt[] }>, from = 0, to = -1, skip: number[] = []): THREE.BufferGeometry {
  const v: number[] = [];
  const n = rings[0].pts.length;
  const last = to < 0 ? n : to;
  for (let k = 0; k + 1 < rings.length; k++) {
    const A = rings[k];
    const B = rings[k + 1];
    for (let i = from; i < last; i++) {
      if (skip.includes(i)) continue;
      const j = (i + 1) % n;
      const a0: Pt = A.pts[i];
      const a1: Pt = A.pts[j];
      const b0: Pt = B.pts[i];
      const b1: Pt = B.pts[j];
      v.push(a0[0], a0[1], A.z, a1[0], a1[1], A.z, b0[0], b0[1], B.z);
      v.push(a1[0], a1[1], A.z, b1[0], b1[1], B.z, b0[0], b0[1], B.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
  return g;
}

const T_STEPS = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.82, 0.92, 0.98, 1];
const WS_FROM = 2; // the windscreen spans the nose rings T_STEPS[2]..T_STEPS[7]
const WS_TO = 7;

/** The outline segments of the windscreen: the upper front of the nose. */
function windscreenSegs(): number[] {
  const top = BASE.map(([x, y], i) => ({ x, y, i })).filter((p) => p.y > 1.75 && Math.abs(p.x) < 1.2);
  const i0 = Math.min(...top.map((p) => p.i));
  const i1 = Math.max(...top.map((p) => p.i));
  const out: number[] = [];
  for (let i = i0; i < i1; i++) out.push(i);
  return out;
}

function shrink(t: number, grow = 1): Pt[] {
  const s = Math.pow(1 - Math.pow(t, 2.3), 1 / 2.3) * grow;
  const cy = YC - 0.3 * t * t;
  return BASE.map(([x, y]): Pt => [x * s, cy + (y - YC) * s]);
}

export function monorailCar(endDir: number, winGlow: THREE.Material, livery: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const L = MONO_CAR;
  const flip = endDir < 0;
  const white = mat(0xf2f4f6, 0.35, 0.3);
  const dark = mat(0x23262c, 0.6, 0.3);
  const blue = mat(0x2f8fd0, 0.35, 0.3);
  const rubber = mat(0x101114, 0.9, 0);
  // everything is built with the nose at +z, then mirrored for the car whose nose points the other way
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): void => {
    if (flip) {
      geo.rotateY(Math.PI);
      x = -x;
      z = -z;
    }
    g.add(mesh(geo, m, x, y, z));
  };
  const box = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number): void => put(new THREE.BoxGeometry(w, h, d), m, x, y, z);

  // the carriage that straddles the beam, as before
  box(dark, 0, 0.32, 0, 2.5, 0.4, L - 0.4);
  for (const s of [-1, 1]) box(dark, s * 0.66, -0.5, 0, 0.16, 1.25, L - 0.8);

  // the body: a rounded prism the length of the car, and for an end car a nose that tapers to a rounded tip
  const bodyRings = [{ z: -L / 2, pts: BASE }, { z: L / 2, pts: BASE }];
  const shells: THREE.BufferGeometry[] = [loft(bodyRings, 0, -1, WIN_SEGS)];
  const wsSegs = endDir !== 0 ? windscreenSegs() : [];
  const noseRing = (t: number) => ({ z: L / 2 + NOSE * t, pts: shrink(t) });
  if (endDir !== 0) {
    shells.push(loft([bodyRings[1], ...T_STEPS.slice(1, WS_FROM + 1).map(noseRing)]));
    shells.push(loft(T_STEPS.slice(WS_FROM, WS_TO + 1).map(noseRing), 0, -1, wsSegs));
    shells.push(loft(T_STEPS.slice(WS_TO).map(noseRing)));
  }
  put(mergeGeometries(shells.map((q) => (q.index ? q.toNonIndexed() : q)))!, white);

  // a floor to stand and sit on (the body shell is see-through from inside), and in an end car the front window seat
  // the rider sits on (the monorail ride puts the cat at (0, 1.12, L/2 - 1.7) of the lead car)
  box(dark, 0, 0.98, 0, 2.6, 0.06, L - 0.5);
  if (endDir !== 0) box(mat(0x1c458c, 0.7), 0, 0.95, L / 2 - 1.7, 1.4, 0.3, 0.9);

  // one long band of tinted glass (a hole in the shell, glazed) with thin white pillars, and the blue sill line under it
  const glass: THREE.BufferGeometry[] = [];
  const pillars: THREE.BufferGeometry[] = [];
  const sills: THREE.BufferGeometry[] = [];
  const winH = WIN_Y1 - WIN_Y0;
  for (const s of [-1, 1]) {
    const pane = new THREE.PlaneGeometry(L, winH);
    pane.rotateY(s * (Math.PI / 2));
    pane.translate(s * (W / 2 + 0.005), (WIN_Y0 + WIN_Y1) / 2, 0);
    glass.push(pane.toNonIndexed());
    sills.push(new THREE.BoxGeometry(0.03, 0.08, L - 0.5).translate(s * 1.455, WIN_Y0 - 0.1, 0));
    const n = Math.floor(WIN_LEN / 1.25);
    for (let i = 0; i <= n; i++) pillars.push(new THREE.BoxGeometry(0.07, winH + 0.02, 0.1).translate(s * 1.478, (WIN_Y0 + WIN_Y1) / 2, -WIN_LEN / 2 + (i / n) * WIN_LEN));
    for (const e of [-1, 1]) pillars.push(new THREE.BoxGeometry(0.07, winH + 0.02, 0.22).translate(s * 1.478, (WIN_Y0 + WIN_Y1) / 2, e * (L / 2 - 0.11)));
  }
  put(mergeGeometries(pillars)!, white);
  put(mergeGeometries(sills)!, blue);

  // black rubber joints in the gaps between the cars
  const joints = endDir === 0 ? [-1, 1] : [-1];
  for (const s of joints) box(rubber, 0, 1.75, s * (L / 2 + 0.14), 2.55, 2.1, 0.27);

  if (endDir !== 0) {
    // the wrap-round windscreen: the glazed hole in the upper front of the nose
    glass.push(loft(T_STEPS.slice(WS_FROM, WS_TO + 1).map(noseRing), wsSegs[0], wsSegs[wsSegs.length - 1] + 1));
    // headlights low on either side of the nose: flat discs facing forward, so from the cab behind them they are not there
    const lampT = 0.6;
    const ring = shrink(lampT);
    const low = ring.filter(([x, y]) => x > 0 && y < Y0 + 0.75).sort((a, b) => b[0] - a[0])[0] ?? [0.7, Y0 + 0.4];
    for (const s of [-1, 1]) put(new THREE.CircleGeometry(0.13, 10), basic(0xfff6d8), s * (low[0] - 0.02), low[1], L / 2 + NOSE * lampT + 0.02);
  } else {
    // roof equipment on a middle car
    box(mat(0xb8bcc6, 0.5, 0.5), 0, 3.15, 0, 1.4, 0.4, 2.2);
  }

  put(mergeGeometries(glass)!, winGlow);

  // the wordmark low on the skirt, readable from outside on both sides
  for (const s of [-1, 1]) {
    const pl = new THREE.PlaneGeometry(6, 0.42);
    pl.rotateY(s * (Math.PI / 2));
    put(pl, livery, s * 1.48, 1.08, 0);
  }

  bakeGroup(g, (m) => m.material === winGlow);
  return g;
}
