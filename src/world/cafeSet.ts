import * as THREE from 'three';
import { Kit, vcMat } from './interiorKit';

/*
 * The sidewalk café set on the Strip and the LINQ Promenade: a round bistro table, two chairs and an
 * optional market umbrella, in the kit's local frame (+z out to the street).
 *
 * Checked against real Las Vegas patios: the umbrella is a big eight-panel canopy that droops to a
 * scalloped valance, with honey-wood ribs and stretchers you see from underneath, a wooden pole with a
 * collar and a small finial; the chairs are slim café chairs with an arched back; the table has a rimmed
 * top on a cast pedestal with three feet.
 *
 * All of it is plain vertex-coloured paint in the two materials the kits already use, so a patio is
 * the same number of draw calls as before.
 */

const M = () => vcMat(0.8);
const MET = () => vcMat(0.45, 0.5);

const IRON = 0x1a1a1c;
const WOOD = 0xc9a46a;
const Y = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/** A thin triangular stick between two points (local to the umbrella's axis). */
function stick(k: Kit, m: THREE.Material, color: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, x: number, z: number): void {
  _a.set(ax, ay, az);
  _b.set(bx, by, bz);
  const d = _b.clone().sub(_a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), 3, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()));
  g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  k.add(g, m, color, x, 0, z);
}

/** Flat-shaded triangles from a flat array of corners (nine numbers a triangle). */
function tris(v: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

const SIDES = 8;
const R_EDGE = 1.3;
const Y_HUB = 2.7;
const Y_MID = 2.58;
const R_MID = 0.62;
const Y_EDGE = 2.3;
const Y_HEM = 2.18;

const ring = (r: number, y: number, i: number, off = 0): [number, number, number] => {
  const a = ((i + off) / SIDES) * Math.PI * 2;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
};

/** The canopy: a drooping top, the same shape again as an underside you can see from below, and a scalloped valance both ways. */
function canopy(k: Kit, x: number, z: number, color: number, under: number): void {
  const top: number[] = [];
  const bot: number[] = [];
  const outer: number[] = [];
  const inner: number[] = [];
  const hub: [number, number, number] = [0, Y_HUB, 0];
  const push = (arr: number[], ...p: Array<[number, number, number]>) => {
    for (const q of p) arr.push(q[0], q[1], q[2]);
  };
  for (let i = 0; i < SIDES; i++) {
    const m0 = ring(R_MID, Y_MID, i);
    const m1 = ring(R_MID, Y_MID, i + 1);
    const e0 = ring(R_EDGE, Y_EDGE, i);
    const e1 = ring(R_EDGE, Y_EDGE, i + 1);
    // the top faces out and up (counter-clockwise seen from above), the underside is the reverse
    push(top, hub, m1, m0, m0, m1, e1, m0, e1, e0);
    push(bot, hub, m0, m1, m0, e0, m1, m1, e0, e1);
    // the valance hangs from the edge, scalloped: the hem is lowest at each rib and lifts mid-panel
    const h0 = ring(R_EDGE, Y_HEM, i);
    const h1 = ring(R_EDGE, Y_HEM, i + 1);
    const hm = ring(R_EDGE * 0.93, Y_HEM + 0.07, i, 0.5);
    push(outer, e0, hm, h0, e0, e1, hm, e1, h1, hm);
    push(inner, e0, h0, hm, e0, hm, e1, e1, hm, h1);
  }
  // the underside sits a hair under the top, and the inner valance a hair inside the outer one
  const shift = (g: THREE.BufferGeometry, dy: number, s: number) => {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * s, p.getY(i) + dy, p.getZ(i) * s);
    g.computeVertexNormals();
    return g;
  };
  k.add(tris(top), M(), color, x, 0, z);
  k.add(shift(tris(bot), -0.014, 1), M(), under, x, 0, z);
  k.add(tris(outer), M(), color, x, 0, z);
  k.add(shift(tris(inner), 0, 0.992), M(), under, x, 0, z);
}

function umbrella(k: Kit, x: number, z: number, color: number): void {
  // pole: black iron through the table, honey wood above it
  k.cyl(MET(), IRON, x, 0.4, z, 0.026, 0.026, 0.68, 6);
  k.cyl(M(), WOOD, x, 1.725, z, 0.026, 0.03, 1.97, 8);
  // collar and the crank under it, and a finial on the hub
  k.cyl(MET(), IRON, x, 2.26, z, 0.05, 0.05, 0.1, 6);
  k.cyl(M(), WOOD, x, Y_HUB + 0.03, z, 0.01, 0.045, 0.06, 6);
  // under the canopy: eight ribs hub to edge, eight stretchers from the collar up to the middle of each rib
  for (let i = 0; i < SIDES; i++) {
    const e = ring(R_EDGE - 0.03, Y_EDGE - 0.03, i);
    const m = ring(R_MID, Y_MID - 0.03, i);
    stick(k, M(), WOOD, 0, Y_HUB - 0.03, 0, m[0], m[1], m[2], 0.014, x, z);
    stick(k, M(), WOOD, m[0], m[1], m[2], e[0], e[1], e[2], 0.014, x, z);
    stick(k, M(), WOOD, 0, 2.3, 0, m[0], m[1], m[2], 0.01, x, z);
  }
  canopy(k, x, z, color, color);
}

/** One café chair facing local +z: a seat, four slim legs and an arched back with a slat. */
function chair(k: Kit): void {
  const m = MET();
  k.box(m, IRON, 0, 0.45, 0, 0.42, 0.035, 0.4);
  for (const sx of [-1, 1]) {
    k.cyl(m, IRON, sx * 0.18, 0.225, 0.17, 0.012, 0.015, 0.45, 4, 0, -0.07, 0);
    k.cyl(m, IRON, sx * 0.18, 0.445, -0.17, 0.012, 0.016, 0.89, 4, 0, -0.06, 0);
  }
  k.box(m, IRON, 0, 0.82, -0.2, 0.42, 0.07, 0.025, 0, -0.08);
  k.box(m, IRON, 0, 0.62, -0.195, 0.36, 0.045, 0.02, 0, -0.06);
}

/** Bistro table with two chairs and an optional umbrella of that colour (local frame). */
export function patioTable(k: Kit, x: number, z: number, umb: number | null): void {
  const m = MET();
  // cast pedestal: a hub with three feet, a tapering column, a rimmed round top
  k.cyl(m, IRON, x, 0.03, z, 0.06, 0.09, 0.06, 8);
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + (i * Math.PI * 2) / 3;
    k.box(m, IRON, x + Math.cos(a) * 0.15, 0.015, z + Math.sin(a) * 0.15, 0.32, 0.03, 0.04, -a);
  }
  if (umb === null) k.cyl(m, IRON, x, 0.38, z, 0.025, 0.038, 0.7, 6);
  k.cyl(m, 0x2a2a2e, x, 0.735, z, 0.42, 0.42, 0.03, 16);
  k.cyl(m, IRON, x, 0.7, z, 0.38, 0.38, 0.04, 16);
  for (const s of [-1, 1]) k.at(x + s * 0.64, 0, z, -s * (Math.PI / 2), () => chair(k));
  if (umb !== null) umbrella(k, x, z, umb);
}
