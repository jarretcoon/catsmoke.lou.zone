// The airport's Rent-A-Car Center shuttle, as it looks: a low-floor city bus, white with two blue stripes that swoop over the front wheel, a black band of
// windows and the rental companies' names along the edge of the roof. Built once and shared; its own frame: +z ahead, -x the curb side with the doors.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex } from './southKit';

export const BUS_LEN = 9.6;
const WID = 2.55;
const HW = WID / 2;
const HL = BUS_LEN / 2;
const CORNER = 0.24;
/** Heights: the sill of the body, where the side windows begin, where the roof's edge begins and ends. */
const SILL = 0.32;
const BELT = 1.34;
const CAP = 2.38;
const TOP = 2.98;
/** The windscreen reaches lower than the side windows. */
const DASH = 1.16;
const AXLES = [2.62, -2.75] as const;
const ARCH = 0.6;
const WHEEL_R = 0.48;
/** The two doors on the curb side, from and to (z). */
const DOORS = [[3.5, 4.42], [-0.5, 0.75]] as const;

interface At {
  x: number;
  z: number;
  /** Outwards. */
  nx: number;
  nz: number;
  /** Metres along the outline: up the curb side, across the front, down the street side, across the back. */
  s: number;
}

/** The body's outline seen from above, with a point wherever something begins or ends. */
function outline(): At[] {
  const out: At[] = [];
  let s = 0;
  const put = (x: number, z: number, nx: number, nz: number): void => {
    const last = out[out.length - 1];
    if (last) s += Math.hypot(x - last.x, z - last.z);
    out.push({ x, z, nx, nz, s });
  };
  const e = HL - CORNER;
  const stops = new Set<number>([-e, e, ...DOORS.flat()]);
  for (const c of AXLES) for (let i = 0; i <= 14; i++) stops.add(c - ARCH * Math.cos((Math.PI * i) / 14));
  const side = [...stops].sort((a, b) => a - b);
  for (const z of side) put(-HW, z, -1, 0);
  // (the angles run clockwise seen from above: from -x round by +z)
  const clockwise = (cx: number, cz: number, a0: number): void => {
    for (let i = 1; i < 6; i++) {
      const a = a0 - (i / 6) * (Math.PI / 2);
      put(cx + Math.cos(a) * CORNER, cz + Math.sin(a) * CORNER, Math.cos(a), Math.sin(a));
    }
  };
  clockwise(-HW + CORNER, e, Math.PI);
  for (const k of [-1, -0.5, 0, 0.5, 1]) put(k * (HW - CORNER), HL, 0, 1);
  clockwise(HW - CORNER, e, Math.PI / 2);
  for (const z of side.slice().reverse()) put(HW, z, 1, 0);
  clockwise(HW - CORNER, -e, 0);
  for (const k of [1, 0, -1]) put(k * (HW - CORNER), -HL, 0, -1);
  clockwise(-HW + CORNER, -e, -Math.PI / 2);
  put(-HW, -e, -1, 0);
  return out;
}

const PATH = outline();
const AROUND = PATH[PATH.length - 1].s;
/** Where along the outline the middle of the front is, and each side's z = 0. */
const S = {
  curb: (z: number): number => z + HL - CORNER,
  front: PATH.find((p) => p.z === HL && Math.abs(p.x) < 0.001)!.s,
  street: (z: number): number => PATH.find((p) => p.x === HW && p.nx === 1)!.s + (HL - CORNER - z),
  back: PATH.find((p) => p.z === -HL && Math.abs(p.x) < 0.001)!.s,
};

// ---- the paint: one strip that goes all the way round, the roof's edge over the skirt
const PX = 4096 / AROUND;
const CAP_H = TOP - CAP;
const SKIRT_H = BELT - SILL;
const PAINT_H = Math.ceil((CAP_H + SKIRT_H + 0.04) * PX);
const vCap = (y: number): number => 1 - ((TOP - y) * PX) / PAINT_H;
const vSkirt = (y: number): number => 1 - ((CAP_H + 0.04 + BELT - y) * PX) / PAINT_H;

const BLUE = '#1d56b5';
const BRANDS: Array<[string, string, string]> = [['Alamo', '#0b3f8f', '#ffd400'], ['AVIS', '#d4002a', '#ffffff'], ['Budget', '#0d3b85', '#ff7a00'], ['enterprise', '#0a8a45', '#ffffff'], ['Hertz', '#ffd100', '#111111'], ['National', '#0a6b3a', '#ffffff'], ['SIXT', '#ff5f00', '#ffffff'], ['Thrifty', '#0a5fb4', '#ffffff']];

let paint: THREE.CanvasTexture | null = null;
function paintwork(): THREE.CanvasTexture {
  if (paint) return paint;
  paint = canvasTex(4096, PAINT_H, (g) => {
    g.setTransform(PX, 0, 0, PX, 0, 0);
    g.fillStyle = '#f3f4f3';
    g.fillRect(0, 0, AROUND, 3);
    const words = (text: string, x: number, y: number, h: number, colour: string, wide: number, align: CanvasTextAlign = 'left', font = '800'): void => {
      g.save();
      g.translate(x, y);
      g.scale(h / 100, h / 100);
      g.font = `${font} 100px "Arial Narrow", Arial, sans-serif`;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillStyle = colour;
      g.fillText(text, 0, 6, wide / (h / 100));
      g.restore();
    };
    // ---- the roof's edge, on both long sides
    const cap = CAP_H / 2 + 0.03;
    for (const curb of [true, false]) {
      const s = (z: number): number => (curb ? S.curb(z) : S.street(z));
      const from = curb ? s(-4.25) : s(1.2);
      let x = from;
      for (const [name, back, fore] of BRANDS) {
        const w = 0.11 + name.length * 0.05;
        g.fillStyle = back;
        g.fillRect(x, cap - 0.085, w, 0.17);
        words(name, x + w / 2, cap, 0.115, fore, w - 0.05, 'center');
        x += w + 0.05;
      }
      if (curb) words('AIRPORT  RENT-A-CAR CENTER', s(-0.3), cap, 0.34, BLUE, 3.6);
      else words('AIRPORT  RENT-A-CAR CENTER', s(4.35), cap, 0.34, BLUE, 3.0);
      words('45', curb ? s(3.85) : s(-4.0), cap, 0.3, '#20242a', 0.5);
      // rain gutter and a seam every two windows
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(Math.min(s(-4.5), s(4.5)), 0.05, 9, 0.012);
    }
    // the lamp row over the front sign
    g.fillStyle = '#e8661c';
    for (const k of [-0.75, -0.2, 0, 0.2, 0.75]) g.fillRect(S.front + k - 0.05, 0.03, 0.1, 0.035);
    g.fillStyle = '#c21f1a';
    for (const k of [-0.75, -0.2, 0, 0.2, 0.75]) g.fillRect(S.back + k - 0.05, 0.05, 0.1, 0.04);
    words('45', S.back - 0.72, cap, 0.24, '#20242a', 0.4, 'center');
    words('RENT-A-CAR CENTER', S.back + 0.12, cap, 0.2, BLUE, 1.3, 'center');

    // ---- the skirt
    const y0 = CAP_H + 0.04;
    const y = (h: number): number => y0 + BELT - h;
    g.save();
    g.beginPath();
    g.rect(0, y0, AROUND, 3);
    g.clip();
    for (const curb of [true, false]) {
      const s = (z: number): number => (curb ? S.curb(z) : S.street(z));
      // two stripes: level under the windows, dipping over the front wheel to run on low across the front
      const stripe = (top: number, w: number, low: number): void => {
        g.beginPath();
        g.moveTo(s(-HL + 0.1), y(top));
        g.lineTo(s(1.2), y(top));
        g.bezierCurveTo(s(2.2), y(top), s(2.7), y(low), s(4.2), y(low));
        g.lineTo(s(HL + 0.4), y(low));
        g.lineTo(s(HL + 0.4), y(low - w));
        g.lineTo(s(4.2), y(low - w));
        g.bezierCurveTo(s(2.7), y(low - w), s(2.2), y(top - w), s(1.2), y(top - w));
        g.lineTo(s(-HL + 0.1), y(top - w));
        g.closePath();
        g.fill();
      };
      g.fillStyle = BLUE;
      stripe(1.29, 0.13, 1.04);
      g.fillStyle = '#4c86d8';
      stripe(1.12, 0.045, 0.87);
      // the airport's round badge
      const bx = s(1.55);
      g.fillStyle = BLUE;
      g.beginPath();
      g.arc(bx, y(0.74), 0.17, 0, 7);
      g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 0.012;
      g.beginPath();
      g.arc(bx, y(0.74), 0.145, 0, 7);
      g.stroke();
      g.fillStyle = '#ffffff';
      g.save();
      g.translate(bx, y(0.74));
      g.rotate(-0.6);
      g.fillRect(-0.09, -0.014, 0.18, 0.028);
      g.beginPath();
      for (const [px, py] of [[0.03, 0], [-0.035, 0.09], [-0.06, 0.09], [-0.02, 0], [-0.06, -0.09], [-0.035, -0.09]] as const) g.lineTo(px, py);
      g.fill();
      g.restore();
      // panel seams, flaps, side lamps, road dirt
      g.fillStyle = 'rgba(0,0,0,0.16)';
      for (const z of [-3.85, -1.7, -0.7, 1.05, 1.85]) g.fillRect(s(z) - 0.004, y(BELT), 0.008, 1);
      g.fillRect(Math.min(s(-HL), s(HL)), y(0.55), BUS_LEN, 0.008);
      g.strokeStyle = 'rgba(0,0,0,0.22)';
      g.lineWidth = 0.008;
      for (const z of [-1.3, 0.95]) g.strokeRect(s(z) - 0.17, y(0.98), 0.34, 0.3);
      g.fillStyle = '#e07a18';
      for (const z of [-1.9, 1.75, 3.35]) g.fillRect(s(z) - 0.04, y(0.93), 0.08, 0.035);
      // the engine's grille behind the rear wheel
      g.fillStyle = '#c9ccce';
      const gx = Math.min(s(-4.45), s(-3.6));
      g.fillRect(gx, y(1.0), 0.85, 0.42);
      g.fillStyle = '#5a5e63';
      for (let i = 0; i < 9; i++) g.fillRect(gx + 0.03, y(0.97) + i * 0.042, 0.79, 0.018);
    }
    // the front: the stripe goes across, broken by the badge plate; the number
    g.fillStyle = BLUE;
    g.fillRect(S.front - 1.35, y(1.04), 2.7, 0.13);
    g.fillStyle = '#4c86d8';
    g.fillRect(S.front - 1.35, y(0.87), 2.7, 0.045);
    words('45', S.front - 0.82, y(0.975), 0.12, '#ffffff', 0.3, 'center');
    // the back: engine door and its louvres, stripe
    g.fillStyle = BLUE;
    g.fillRect(S.back - 1.35, y(1.29), 2.7, 0.13);
    g.fillStyle = '#d9dbdc';
    g.fillRect(S.back - 0.85, y(1.08), 1.7, 0.62);
    g.fillStyle = '#4b4f55';
    for (let i = 0; i < 8; i++) g.fillRect(S.back - 0.78, y(1.03) + i * 0.068, 1.56, 0.034);
    const dirt = g.createLinearGradient(0, y(0.72), 0, y(SILL));
    dirt.addColorStop(0, 'rgba(96,84,66,0)');
    dirt.addColorStop(1, 'rgba(96,84,66,0.34)');
    g.fillStyle = dirt;
    g.fillRect(0, y(0.72), AROUND, 0.5);
    g.restore();
    g.setTransform(1, 0, 0, 1, 0, 0);
  });
  paint.anisotropy = 8;
  return paint;
}

/** A wall along the outline between two heights, each given for every point; null leaves a gap from there to the next point. */
function wall(y0: (p: At, i: number) => number | null, y1: (p: At, i: number) => number, v: ((y: number) => number) | null, inset = 0): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i + 1 < PATH.length; i++) {
    const [a, b] = [PATH[i], PATH[i + 1]];
    const [a0, b0] = [y0(a, i), y0(b, i)];
    if (a0 === null || b0 === null) continue;
    const [a1, b1] = [y1(a, i), y1(b, i)];
    const put = (p: At, y: number): void => {
      pos.push(p.x - p.nx * inset, y, p.z - p.nz * inset);
      nor.push(p.nx, 0, p.nz);
      uv.push(p.s / AROUND, v ? v(y) : 0);
    };
    for (const [p, y] of [[a, a0], [b, b0], [b, b1], [a, a0], [b, b1], [a, a1]] as const) put(p, y);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

const inDoor = (a: At): boolean => a.nx === -1 && DOORS.some(([z0, z1]) => a.z >= z0 - 1e-6 && a.z < z1 - 1e-6);
/** 0 on the sides, 1 across the front. */
const ahead = (p: At): number => THREE.MathUtils.clamp((p.z - (HL - CORNER)) / CORNER, 0, 1);

const plain = (g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(o.attributes)) if (name !== 'position' && name !== 'normal') o.deleteAttribute(name);
  const c = new THREE.Color(hex);
  const n = o.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  o.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return o;
};

interface Pieces {
  body: THREE.BufferGeometry;
  dull: THREE.BufferGeometry;
  shiny: THREE.BufferGeometry;
  glass: THREE.BufferGeometry;
  axle: THREE.BufferGeometry;
  lights: THREE.BufferGeometry;
}
let made: Pieces | null = null;

function pieces(): Pieces {
  if (made) return made;
  // ---- painted walls: the skirt with its wheel arches and door openings, the roof's edge
  const bottom = (p: At, i: number): number | null => {
    if (inDoor(PATH[i])) return null;
    if (p.nx !== 1 && p.nx !== -1) return SILL;
    for (const c of AXLES) {
      const d = Math.abs(p.z - c);
      if (d <= ARCH) return Math.max(SILL, WHEEL_R + Math.sqrt(Math.max(0, ARCH * ARCH - d * d)));
    }
    return SILL;
  };
  const body = mergeGeometries([
    wall(bottom, (p) => BELT + (DASH - BELT) * ahead(p), vSkirt),
    wall(() => CAP, () => TOP, vCap),
  ])!;
  const dull: THREE.BufferGeometry[] = [];
  const shiny: THREE.BufferGeometry[] = [];
  const lights: THREE.BufferGeometry[] = [];
  const box = (to: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, hex: number, round = 0, tilt = 0): void => {
    const g: THREE.BufferGeometry = round ? new RoundedBoxGeometry(w, h, d, 2, round) : new THREE.BoxGeometry(w, h, d);
    if (tilt) g.rotateX(tilt);
    g.translate(x, y, z);
    to.push(plain(g, hex));
  };
  const BLACK = 0x15171a;
  // ---- the roof: two steps in from its edge, then flat; the cooler on it
  const ring = (inset: number, y: number): THREE.Vector3[] => PATH.map((p) => new THREE.Vector3(p.x - p.nx * inset, y, p.z - p.nz * inset));
  const rings = [ring(0, TOP), ring(0.05, TOP + 0.07), ring(0.16, TOP + 0.12)];
  const roof: number[] = [];
  const tri = (...v: THREE.Vector3[]): void => {
    for (const q of v) roof.push(q.x, q.y, q.z);
  };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i + 1 < PATH.length; i++) tri(rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k][i], rings[k + 1][i + 1], rings[k + 1][i]);
  const middle = new THREE.Vector3(0, TOP + 0.13, 0);
  for (let i = 0; i + 1 < PATH.length; i++) tri(rings[2][i], rings[2][i + 1], middle);
  const lid = new THREE.BufferGeometry();
  lid.setAttribute('position', new THREE.Float32BufferAttribute(roof, 3));
  lid.computeVertexNormals();
  shiny.push(plain(lid, 0xeef0ef));
  box(shiny, 1.7, 0.26, 2.4, 0, TOP + 0.22, -2.6, 0xe6e8e8, 0.08);
  for (const z of [-3.3, -2.6, -1.9]) box(dull, 1.3, 0.02, 0.42, 0, TOP + 0.355, z, 0x3a3e44);
  box(shiny, 0.7, 0.07, 0.7, 0, TOP + 0.14, 1.4, 0xdfe2e2, 0.03);
  // ---- the black band: rails above and below the glass, posts between the panes
  const rail = (lo: (p: At) => number, h: number): void => {
    dull.push(plain(wall((p, i) => (inDoor(PATH[i]) ? null : lo(p)), (p) => lo(p) + h, null, -0.004), BLACK));
  };
  rail((p) => BELT + (DASH - BELT) * ahead(p) - 0.02, 0.07);
  rail(() => CAP - 0.06, 0.07);
  for (const s of [-1, 1]) {
    for (const z of [-4.5, -3.4, -2.35, -1.3, -0.58, 0.82, 1.7, 2.6, 3.44, 4.46]) {
      if (s < 0 && DOORS.some(([a, b]) => z > a && z < b)) continue;
      box(dull, 0.05, CAP - BELT, 0.11, s * (HW - 0.018), (CAP + BELT) / 2, z, BLACK);
      // the line where the upper pane slides
      if (z < 3 && z > -4.4) box(dull, 0.03, 0.025, 0.95, s * (HW - 0.004), 2.12, z + 0.52, BLACK);
    }
    box(dull, 0.1, CAP - DASH, 0.1, s * (HW - 0.09), (CAP + DASH) / 2, HL - 0.09, BLACK, 0.03);
    // the arches' lips and tunnels
    for (const c of AXLES) {
      const lip = new THREE.TorusGeometry(ARCH + 0.015, 0.03, 5, 18, Math.PI);
      lip.rotateY(Math.PI / 2);
      lip.translate(s * HW, WHEEL_R, c);
      dull.push(plain(lip, 0x1b1d21));
      const tunnel = new THREE.CylinderGeometry(ARCH, ARCH, 0.55, 16, 1, true, 0, Math.PI);
      tunnel.rotateZ(Math.PI / 2);
      const idx = tunnel.index!.array as Uint16Array;
      for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; // seen from inside
      tunnel.translate(s * (HW - 0.28), WHEEL_R, c);
      dull.push(plain(tunnel, 0x0c0d0f));
    }
  }
  // ---- the front: bumper, lamps, wipers, mirrors on their arms, the sign's black window
  box(dull, WID + 0.06, 0.3, 0.3, 0, 0.42, HL - 0.03, 0x1c1e22, 0.1);
  box(dull, WID + 0.04, 0.26, 0.24, 0, 0.42, -HL + 0.02, 0x1c1e22, 0.09);
  box(dull, 1.9, 0.36, 0.03, 0, CAP + 0.24, HL + 0.005, 0x07080a, 0.012);
  box(dull, 1.2, 0.3, 0.03, 0, CAP - 0.3, -HL - 0.004, 0x101216, 0.012);
  for (const s of [-1, 1]) {
    box(shiny, 0.42, 0.17, 0.05, s * 0.88, 0.72, HL - 0.002, 0x9fa4a8, 0.02);
    box(lights, 0.17, 0.12, 0.03, s * 0.84, 0.72, HL + 0.022, 0xfff3d2, 0.012);
    box(lights, 0.1, 0.12, 0.03, s * 1.02, 0.72, HL + 0.018, 0xff9a2e, 0.012);
    box(lights, 0.13, 0.3, 0.03, s * 1.08, 0.92, -HL - 0.004, 0xff2a20, 0.012);
    box(lights, 0.13, 0.1, 0.03, s * 1.08, 0.7, -HL - 0.004, 0xffa53a, 0.012);
    // wipers
    const w = new THREE.BoxGeometry(0.025, 0.72, 0.02);
    w.rotateZ(s * 0.5);
    w.translate(s * 0.42, 1.52, HL + 0.03);
    dull.push(plain(w, 0x0f1012));
    // mirrors
    const arm = new THREE.CylinderGeometry(0.022, 0.022, 0.5, 6);
    arm.rotateX(1.15);
    arm.translate(s * (HW - 0.02), 2.5, HL + 0.16);
    dull.push(plain(arm, 0x17191c));
    box(dull, 0.15, 0.42, 0.2, s * (HW + 0.06), 2.2, HL + 0.33, 0x17191c, 0.05);
    box(shiny, 0.12, 0.34, 0.01, s * (HW + 0.06), 2.2, HL + 0.225, 0xbfc8d0);
  }
  box(shiny, 0.34, 0.17, 0.02, 0, 0.72, HL + 0.012, 0xe8e6da);
  box(shiny, 0.34, 0.17, 0.02, 0, 0.62, -HL - 0.12, 0xe8e6da);
  // ---- the doors: two leaves each, black frames; the yellow edge of the step
  for (const [z0, z1] of DOORS) {
    const x = -HW + 0.03;
    const mid = (z0 + z1) / 2;
    for (const z of [z0 + 0.03, mid, z1 - 0.03]) box(dull, 0.05, CAP - 0.38, z === mid ? 0.09 : 0.06, x, (CAP + 0.38) / 2, z, BLACK);
    for (const y of [0.42, 1.2, CAP - 0.05]) box(dull, 0.05, y > 2 ? 0.12 : y < 1 ? 0.16 : 0.05, z1 - z0, x, y, mid, BLACK);
    box(dull, 0.1, 0.03, z1 - z0, -HW + 0.02, 0.345, mid, 0xe2b21c);
  }
  // ---- inside: floor, ceiling with two strips of light, seats, poles, luggage racks, the driver's place
  box(dull, WID - 0.12, 0.05, BUS_LEN - 0.16, 0, 0.74, 0, 0x33373d);
  box(dull, WID - 0.3, 0.42, BUS_LEN - 1.0, 0, 0.52, 0, 0x141518);
  box(dull, WID - 0.1, 0.03, BUS_LEN - 0.16, 0, CAP + 0.03, 0, 0xe9ebea);
  for (const s of [-1, 1]) box(lights, 0.16, 0.02, BUS_LEN - 1.8, s * 0.62, CAP + 0.005, -0.2, 0xfff6e0);
  const SEAT = 0x26437e;
  for (let k = -4; k <= 2; k++) {
    const z = -0.5 + k * 0.85;
    for (const s of [-1, 1]) {
      if (s < 0 && (z > -0.75 && z < 1.05)) continue; // the middle door's well
      if (s < 0 && z > 1.0) continue; // the racks
      box(dull, 0.86, 0.12, 0.44, s * 0.78, 1.06, z, SEAT, 0.04);
      box(dull, 0.86, 0.62, 0.1, s * 0.78, 1.4, z - 0.24, SEAT, 0.04);
      box(dull, 0.1, 0.24, 0.3, s * 0.78, 0.88, z, 0x6d7278);
    }
  }
  for (const y of [0.98, 1.5]) box(shiny, 0.7, 0.04, 1.5, -0.86, y, 2.2, 0x8d9298);
  for (const [w, h, d, x, y, z, hex] of [[0.4, 0.42, 0.62, -0.9, 1.21, 1.8, 0x25272b], [0.36, 0.36, 0.55, -0.9, 1.18, 2.55, 0x7b2230], [0.42, 0.36, 0.66, -0.88, 1.7, 2.1, 0x2c4a70]] as const) box(dull, w, h, d, x, y, z, hex, 0.05);
  for (const [x, z] of [[-0.42, -0.5], [-0.42, 0.8], [0.32, 1.6], [-0.42, 3.3], [0.32, -2.2], [-0.32, -3.0]] as const) {
    const pole = new THREE.CylinderGeometry(0.018, 0.018, CAP - 0.76, 6);
    pole.translate(x, (CAP + 0.76) / 2, z);
    shiny.push(plain(pole, 0xf0c02a));
  }
  box(dull, 0.9, 1.0, 0.05, 0.78, 1.26, 3.3, 0x3c4046);
  box(dull, 0.5, 0.14, 0.48, 0.6, 1.05, 3.95, 0x202329, 0.04);
  box(dull, 0.5, 0.66, 0.1, 0.6, 1.4, 3.68, 0x202329, 0.04);
  box(dull, WID - 0.3, 0.34, 0.34, 0, 1.04, HL - 0.28, 0x24272c, 0.06);
  const wheel = new THREE.TorusGeometry(0.21, 0.022, 6, 18);
  wheel.rotateX(0.95);
  wheel.translate(0.6, 1.5, 4.36);
  dull.push(plain(wheel, 0x111214));
  // ---- glass: the sides behind the rails, the windscreen, the doors
  const pane = (z0: number, z1: number, y0: number, y1: number): THREE.BufferGeometry => {
    const p = new THREE.PlaneGeometry(z1 - z0, y1 - y0);
    p.rotateY(-Math.PI / 2);
    p.translate(-HW + 0.03, (y0 + y1) / 2, (z0 + z1) / 2);
    const o = p.toNonIndexed();
    return o;
  };
  const glass = mergeGeometries([
    wall((p, i) => (inDoor(PATH[i]) ? null : BELT + (DASH - BELT) * ahead(p)), () => CAP, null, 0.02),
    ...DOORS.map(([a, b]) => pane(a, b, 0.5, CAP - 0.1)),
  ])!;
  // ---- an axle: tyres with a tread's edge, white steel rims with their holes and nuts
  const axle: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const x = s * (HW - 0.17);
    const tyre = new THREE.LatheGeometry([[0.29, -0.14], [0.44, -0.14], [0.475, -0.1], [WHEEL_R, -0.05], [WHEEL_R, 0.05], [0.475, 0.1], [0.44, 0.14], [0.29, 0.14]].map(([r, y]) => new THREE.Vector2(r, y)), 22);
    tyre.rotateZ(Math.PI / 2);
    tyre.translate(x, 0, 0);
    axle.push(plain(tyre, 0x17181b));
    const disc = (r: number, d: number, out: number, hex: number, n = 18): void => {
      const c = new THREE.CylinderGeometry(r, r, d, n);
      c.rotateZ(Math.PI / 2);
      c.translate(x + s * out, 0, 0);
      axle.push(plain(c, hex));
    };
    disc(0.3, 0.2, 0.0, 0xd8dadb);
    disc(0.2, 0.03, 0.105, 0xb9bdc0);
    disc(0.09, 0.09, 0.12, 0x6d7278, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const nut = new THREE.BoxGeometry(0.03, 0.03, 0.03);
      nut.translate(x + s * 0.125, Math.cos(a) * 0.15, Math.sin(a) * 0.15);
      axle.push(plain(nut, 0x55595f));
      if (i % 2) continue;
      const hole = new THREE.CylinderGeometry(0.035, 0.035, 0.01, 8);
      hole.rotateZ(Math.PI / 2);
      hole.translate(x + s * 0.102, Math.cos(a + 0.3) * 0.25, Math.sin(a + 0.3) * 0.25);
      axle.push(plain(hole, 0x222428));
    }
  }
  made = { body, dull: mergeGeometries(dull)!, shiny: mergeGeometries(shiny)!, glass, axle: mergeGeometries(axle)!, lights: mergeGeometries(lights)! };
  return made;
}

let mats: { body: THREE.MeshStandardMaterial; dull: THREE.MeshStandardMaterial; shiny: THREE.MeshStandardMaterial; glass: THREE.MeshStandardMaterial; lights: THREE.MeshBasicMaterial } | null = null;

const boards = new Map<string, THREE.MeshBasicMaterial>();
/** The orange lamps of its destination sign. */
function board(text: string): THREE.MeshBasicMaterial {
  let m = boards.get(text);
  if (!m) {
    const map = canvasTex(512, 96, (g, w, h) => {
      g.fillStyle = '#050506';
      g.fillRect(0, 0, w, h);
      g.font = '700 74px "Arial Narrow", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#ffb347';
      g.fillText(text, w / 2, h / 2 + 5, w - 24);
      // in dots
      g.fillStyle = 'rgba(5,5,6,0.62)';
      for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1.6, h);
      for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1.6);
    });
    m = new THREE.MeshBasicMaterial({ map });
    boards.set(text, m);
  }
  return m;
}

/** The bus. `userData.wheels`: its two axles, which turn about x; `userData.says(text)` changes the sign over its windscreen. */
export function buildShuttleBus(says: string): THREE.Group {
  const p = pieces();
  mats ??= {
    body: new THREE.MeshStandardMaterial({ map: paintwork(), roughness: 0.32, metalness: 0.05 }),
    dull: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }),
    shiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.15 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x1c2730, roughness: 0.07, metalness: 0.45, transparent: true, opacity: 0.77, depthWrite: false }),
    lights: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, shadow = false): THREE.Mesh => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = shadow;
    o.receiveShadow = shadow;
    g.add(o);
    return o;
  };
  add(p.body, mats.body, true);
  add(p.dull, mats.dull, true);
  add(p.shiny, mats.shiny, true);
  add(p.lights, mats.lights);
  g.userData.wheels = AXLES.map((z) => {
    const w = add(p.axle, mats!.dull);
    w.position.set(0, WHEEL_R, z);
    w.userData.keep = true;
    return w;
  });
  const front = add(new THREE.PlaneGeometry(1.8, 0.3), board(says));
  front.position.set(0, CAP + 0.24, HL + 0.025);
  g.userData.says = (text: string) => {
    front.material = board(text);
  };
  add(p.glass, mats.glass);
  return g;
}
