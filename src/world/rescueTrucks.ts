import * as THREE from 'three';
import { Kit, vcMat } from './interiorKit';
import { canvasTex } from './themedKit';
import { tyreGeo } from './truckKit';
import type { WheelRig } from './vehicles';

/**
 * The engine and the ambulance that come when something burns or somebody is down (src/realMap/rescue.ts), after photographs: Clark County's yellow pumper with its blue
 * stripe, the City of Las Vegas' red one with the gold, and the white ambulance with the blue star. Nose to +z, the ground at 0. The profiles are cut with their wheel
 * arches; the doors, the stripe and the lettering are painted on a sheet over each side.
 */
export interface RescueBody {
  group: THREE.Group;
  /** Half its length, metres, and where its middle is along it. */
  half: number;
  /** The two colours of its lights, to flash. */
  red: THREE.MeshBasicMaterial;
  blue: THREE.MeshBasicMaterial;
  wheels: THREE.Object3D[];
  seat: THREE.Vector3;
  /** Where a hose is coupled on. */
  pump: THREE.Vector3;
}
type Ctx = CanvasRenderingContext2D;
type Pt = readonly [z: number, y: number];

/** A profile (along z, up y) `w` wide, with round arches cut out of its lower edge at `arches` (z of the axle). */
function profile(pts: readonly Pt[], w: number, base: number, arches: ReadonlyArray<readonly [z: number, axleY: number, r: number]>): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (const [z, y] of pts.slice(1)) s.lineTo(z, y);
  // back along the lower edge, over each wheel
  for (const [z, ay, r] of [...arches].sort((a, b) => (pts[0][0] < pts[pts.length - 1][0] ? b[0] - a[0] : a[0] - b[0]))) {
    const half = Math.sqrt(Math.max(0, r * r - (base - ay) ** 2)), from = Math.atan2(base - ay, half), n = 14;
    for (let i = 0; i <= n; i++) {
      const a = from + ((Math.PI - 2 * from) * i) / n;
      s.lineTo(z + Math.cos(a) * r, ay + Math.sin(a) * r);
    }
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(w / 2, 0, 0);
  return g;
}

/** What is painted on a side: drawn in metres (z along the truck, y up), the same on both sides but for the lettering, which reads from the left on each. */
interface Sheet {
  box: (z0: number, z1: number, y0: number, y1: number, fill: string) => void;
  line: (z0: number, y0: number, z1: number, y1: number, w: number, color: string) => void;
  text: (z: number, y: number, h: number, says: string, color: string, wide?: number, font?: string) => void;
  /** Free drawing with the pen at (z, y), a metre being `s` pixels. */
  free: (z: number, y: number, draw: (c: Ctx, s: number) => void) => void;
}
function side(k: Kit, x: number, z0: number, z1: number, y0: number, y1: number, paint: (s: Sheet) => void): void {
  const s = 128;
  for (const sgn of [1, -1]) {
    const X = (z: number): number => (sgn > 0 ? z1 - z : z - z0) * s, Y = (y: number): number => (y1 - y) * s;
    const map = canvasTex(Math.round((z1 - z0) * s), Math.round((y1 - y0) * s), (c) =>
      paint({
        box: (a, b, lo, hi, fill) => {
          c.fillStyle = fill;
          c.fillRect(Math.min(X(a), X(b)), Y(hi), Math.abs(X(a) - X(b)), Y(lo) - Y(hi));
        },
        line: (a, ya, b, yb, w, color) => {
          c.strokeStyle = color;
          c.lineWidth = w * s;
          c.beginPath();
          c.moveTo(X(a), Y(ya));
          c.lineTo(X(b), Y(yb));
          c.stroke();
        },
        text: (z, y, h, says, color, wide = 9, font = '700') => {
          c.fillStyle = color;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = `${font} ${h * s}px Arial, sans-serif`;
          c.fillText(says, X(z), Y(y), wide * s);
        },
        free: (z, y, draw) => {
          c.save();
          c.translate(X(z), Y(y));
          draw(c, s);
          c.restore();
        },
      }));
    map.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.32, metalness: 0.1, alphaTest: 0.5 });
    m.vertexColors = true;
    k.quad(m, 0xffffff, sgn * x, (y0 + y1) / 2, (z0 + z1) / 2, z1 - z0, y1 - y0, (sgn * Math.PI) / 2);
  }
}

/** A window in a door: dark glass with the sky in its upper half, in a black rubber. */
const pane = (s: Sheet, a: number, b: number, lo: number, hi: number): void => {
  s.box(a, b, lo, hi, '#0b0d10');
  s.box(a + 0.03, b - 0.03, lo + 0.03, hi - 0.03, '#1c2834');
  s.box(a + 0.03, b - 0.03, lo + (hi - lo) * 0.55, hi - 0.03, '#33465a');
};
/** A door's outline, its handle and a step's worth of shadow under it. */
const door = (s: Sheet, a: number, b: number, lo: number, hi: number, edge: string, handle = true): void => {
  for (const [p, q, r, t] of [[a, lo, a, hi], [b, lo, b, hi], [a, lo, b, lo], [a, hi, b, hi]]) s.line(p, q, r, t, 0.016, edge);
  if (handle) s.box((a + b) / 2 - 0.05, (a + b) / 2 + 0.05, (lo + hi) / 2 - 0.045, (lo + hi) / 2 + 0.045, '#c9cdd2');
};
/** The six-armed star of the ambulances, a rod with a snake on it in the middle. */
const star = (s: Sheet, z: number, y: number, r: number, color: string): void =>
  s.free(z, y, (c, m) => {
    c.fillStyle = color;
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate((i * Math.PI) / 3);
      c.fillRect(-r * 0.29 * m, -r * m, r * 0.58 * m, r * 2 * m);
      c.restore();
    }
    c.strokeStyle = '#ffffff';
    c.lineWidth = r * 0.09 * m;
    c.beginPath();
    c.moveTo(0, -r * 0.78 * m);
    c.lineTo(0, r * 0.78 * m);
    c.stroke();
    c.lineWidth = r * 0.075 * m;
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, a = u * Math.PI * 5;
      c.lineTo(Math.sin(a) * r * 0.2 * (1 - u * 0.45) * m, (-0.6 + u * 1.2) * r * m);
    }
    c.stroke();
  });

let shine: THREE.MeshStandardMaterial | null = null;
const glass = (): THREE.MeshStandardMaterial => (shine ??= new THREE.MeshStandardMaterial({ color: 0x1a2330, roughness: 0.08, metalness: 0.8, vertexColors: true }));

function wheels(g: THREE.Group, r: number, track: number, front: number, rears: readonly number[], hub: number, dual: boolean): { rig: WheelRig; spun: THREE.Object3D[] } {
  const rig: WheelRig = { radius: r, front: [], rear: [] }, spun: THREE.Object3D[] = [];
  for (const z of [front, ...rears]) for (const sgn of [1, -1]) {
    const k = new Kit(), wide = dual && z !== front ? 0.52 : 0.29, steel = vcMat(0.25, 0.8), black = vcMat(0.9);
    k.add(tyreGeo(r, wide, 26), black, 0x17181a);
    const face = (wide / 2) * sgn;
    k.cyl(steel, hub, face * 0.8, 0, 0, r * 0.6, r * 0.6, 0.06, 22, 0, 0, Math.PI / 2);
    k.cyl(steel, 0xd4d8dc, face * 0.98, 0, 0, r * 0.2, r * 0.26, 0.09, 14, 0, 0, Math.PI / 2);
    for (let i = 0; i < 10; i++) k.cyl(steel, 0xb4b8bc, face * 0.95, Math.cos((i / 10) * Math.PI * 2) * r * 0.38, Math.sin((i / 10) * Math.PI * 2) * r * 0.38, 0.018, 0.018, 0.05, 6, 0, 0, Math.PI / 2);
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.position.set(sgn * (track - wide / 2), r, z);
    k.flush(spin);
    pivot.add(spin);
    g.add(pivot);
    spun.push(spin);
    (z === front ? rig.front : rig.rear).push(pivot);
  }
  return { rig, spun };
}

const lights = (): { red: THREE.MeshBasicMaterial; blue: THREE.MeshBasicMaterial } => ({ red: new THREE.MeshBasicMaterial({ color: 0x5a0a0a, vertexColors: true }), blue: new THREE.MeshBasicMaterial({ color: 0x0a1450, vertexColors: true }) });

/** The pumper, 32 feet of it. */
export function buildEngine(city: boolean): RescueBody {
  const g = new THREE.Group(), k = new Kit(), { red, blue } = lights();
  const P = city ? 0x9c1016 : 0xf4bd08, S = city ? '#e8b62c' : '#1c3f9c', INK = city ? '#f0c848' : '#1a2450', EDGE = city ? '#4a0a0c' : '#8a6a08';
  const paint = vcMat(0.28, 0.12), steel = vcMat(0.3, 0.85), dark = vcMat(0.75), rubber = vcMat(0.95), cloth = vcMat(0.92), white = new THREE.MeshBasicMaterial({ vertexColors: true });
  const W = 2.46, x = W / 2, F = 2.8, R = -1.6, wr = 0.53;
  k.box(dark, 0x1b1c1f, 0, 0.62, -0.1, 1.5, 0.42, 8.6);
  // the cab, higher at the back where the crew stands up; the body with its lockers
  k.add(profile([[1.5, 0.5], [1.5, 3.12], [2.75, 3.12], [3.35, 2.72], [3.94, 2.66], [4.15, 1.62], [4.15, 0.5]], W, 0.5, [[F, wr, 0.68]]), paint, P);
  k.add(profile([[-4.6, 0.52], [-4.6, 2.46], [0.3, 2.46], [0.3, 0.52]], W, 0.52, [[R, wr, 0.7]]), paint, P);
  // the pump between them, both sides: gauges, valves, the big intakes, the running board
  k.box(steel, 0xb9bec4, 0, 1.45, 0.9, W - 0.06, 1.9, 1.2);
  k.box(dark, 0x101114, 0, 1.86, 0.9, W - 0.045, 0.78, 1.02);
  k.box(steel, 0x9da2a8, 0, 0.47, 0.9, W + 0.06, 0.05, 1.3);
  for (const s of [1, -1]) {
    const f = s * (x - 0.01);
    for (let i = 0; i < 10; i++) {
      const y = 2.12 - Math.floor(i / 5) * 0.2, z = 0.5 + (i % 5) * 0.2;
      k.cyl(steel, 0xd8dce0, f, y, z, 0.07, 0.07, 0.03, 16, 0, 0, Math.PI / 2);
      k.cyl(white, 0xf0f0ea, f + s * 0.012, y, z, 0.056, 0.056, 0.012, 16, 0, 0, Math.PI / 2);
      k.box(white, 0x1a1a1a, f + s * 0.022, y + 0.014, z, 0.004, 0.044, 0.008, 0, 0.5 + i * 0.35);
    }
    for (let i = 0; i < 6; i++) {
      k.box(steel, 0xd0d4d8, f, 1.6, 0.46 + i * 0.176, 0.05, 0.1, 0.05);
      k.box(paint, [0xc8202a, 0x2a5ac0, 0xe8c020, 0x2a9a4a, 0xe87a20, 0xf0f0f0][i], f + s * 0.03, 1.5, 0.46 + i * 0.176, 0.03, 0.07, 0.09);
    }
    for (const [y, z, r] of [[1.1, 0.7, 0.13], [1.02, 1.2, 0.17], [0.72, 0.62, 0.09]] as const) {
      k.cyl(steel, 0xc4c8cc, f + s * 0.07, y, z, r, r, 0.17, 18, 0, 0, Math.PI / 2);
      k.cyl(steel, 0x8f9499, f + s * 0.16, y, z, r * 0.86, r * 0.86, 0.04, 18, 0, 0, Math.PI / 2);
      for (const q of [0.8, 2.4, 4]) k.box(steel, 0xd8dcdf, f + s * 0.13, y + Math.sin(q) * r, z + Math.cos(q) * r, 0.07, 0.045, 0.045);
    }
    // the mirrors, a handrail by each door, the lights along the top edge
    k.box(dark, 0x141518, s * (x + 0.24), 2.05, 3.98, 0.09, 0.44, 0.22);
    k.cyl(steel, 0xb8bcc0, s * (x + 0.12), 2.24, 4.0, 0.014, 0.014, 0.26, 6, 0, 0, Math.PI / 2);
    for (const z of [3.42, 2.02, 1.56]) k.cyl(steel, 0xd4d8dc, s * (x + 0.045), 1.62, z, 0.016, 0.016, 0.72, 8);
    for (const z of [-4.42, -2.8, -0.4]) k.box(z < -4 ? red : z < -2 ? white : blue, 0xffffff, s * (x + 0.012), 2.36, z, 0.03, 0.12, 0.24);
    k.box(steel, 0xc8ccd0, s * x, 2.48, -2.15, 0.06, 0.05, 4.9);
    k.box(steel, 0xa8adb2, s * (x + 0.01), 0.5, -3.35, 0.05, 0.08, 2.3);
    // chrome round the arches
    for (const [z, r] of [[F, 0.69], [R, 0.71]] as const) {
      const t = new THREE.TorusGeometry(r, 0.026, 6, 22, Math.PI);
      t.rotateY(Math.PI / 2);
      k.add(t, steel, 0xd8dce0, s * (x + 0.006), wr, z);
    }
  }
  side(k, x + 0.007, -4.6, 4.15, 0.5, 3.12, (s) => {
    // lockers, the stripe that kinks down at the front, the doors and their windows
    for (const [a, b] of [[-4.55, -3.62], [-3.55, -2.42], [-0.86, 0.22]]) door(s, a, b, 0.62, 2.3, EDGE);
    door(s, -2.34, -0.92, 1.36, 2.3, EDGE);
    s.box(-4.6, 0.3, 1.66, 1.88, S);
    s.box(1.5, 3.62, 1.5, 1.7, S);
    s.free(3.62, 1.6, (c, m) => {
      c.strokeStyle = S;
      c.lineWidth = 0.2 * m;
      c.beginPath();
      c.arc(0, 0.14 * m, 0.14 * m, -Math.PI / 2, Math.PI / 2);
      c.stroke();
    });
    s.box(3.3, 4.12, 1.22, 1.42, S);
    door(s, 3.32, 3.98, 0.7, 2.6, EDGE, false);
    door(s, 1.6, 2.34, 0.7, 2.96, EDGE, false);
    pane(s, 3.4, 3.92, 1.78, 2.48);
    pane(s, 2.5, 2.98, 1.82, 2.62);
    pane(s, 1.68, 2.26, 1.86, 2.6);
    pane(s, 1.68, 2.26, 2.68, 2.92);
    s.text(1.97, 3.03, 0.1, city ? 'ENGINE 1' : 'PARAMEDIC', INK, 0.8);
    s.free(1.97, 1.12, (c, m) => {
      c.fillStyle = city ? '#e8b62c' : '#1c3f9c';
      c.beginPath();
      c.moveTo(-0.13 * m, -0.15 * m);
      c.quadraticCurveTo(0, -0.21 * m, 0.13 * m, -0.15 * m);
      c.quadraticCurveTo(0.15 * m, 0.08 * m, 0, 0.18 * m);
      c.quadraticCurveTo(-0.15 * m, 0.08 * m, -0.13 * m, -0.15 * m);
      c.fill();
      c.fillStyle = '#d8362c';
      c.fillRect(-0.05 * m, -0.1 * m, 0.1 * m, 0.16 * m);
    });
    s.text(1.97, 1.36, 0.12, city ? 'LAS VEGAS' : 'CLARK COUNTY', INK, 0.72);
    s.text(1.97, 0.86, 0.12, city ? 'FIRE & RESCUE' : 'FIRE DEPT.', INK, 0.72);
    s.text(-1.62, 2.12, 0.24, city ? 'FIRE & RESCUE' : 'CLARK COUNTY FIRE', INK, 1.36);
    for (const z of [-3.1, -0.3]) s.box(z - 0.12, z + 0.12, 1.3, 1.42, '#b01820');
  });
  // the front: glass, the grille, four lamps, the long bumper with its siren
  k.box(glass(), 0xffffff, 0, 2.14, 4.055, 2.2, 0.98, 0.03, 0, -0.2);
  k.box(rubber, 0x101114, 0, 2.14, 4.075, 0.05, 0.98, 0.03, 0, -0.2);
  for (const s of [1, -1]) k.box(rubber, 0x0c0c0e, s * 0.52, 1.78, 4.16, 0.62, 0.014, 0.02, 0, 0, s * 0.24);
  k.box(steel, 0xc8ccd0, 0, 1.24, 4.17, 1.24, 0.56, 0.05);
  for (let i = 0; i < 6; i++) k.box(dark, 0x15161a, 0, 1.03 + i * 0.085, 4.2, 1.12, 0.045, 0.02);
  for (const s of [1, -1]) {
    k.box(steel, 0xd4d8dc, s * 0.93, 1.24, 4.17, 0.5, 0.36, 0.05);
    for (const q of [-0.115, 0.115]) k.cyl(white, 0xfff6e0, s * 0.93 + q, 1.24, 4.205, 0.092, 0.092, 0.03, 18, 0, Math.PI / 2);
    k.box(white, 0xff9a20, s * 1.1, 0.98, 4.17, 0.2, 0.09, 0.04);
    k.box(s > 0 ? red : blue, 0xffffff, s * 0.46, 1.62, 4.18, 0.3, 0.1, 0.05);
    k.cyl(steel, 0xd8dce0, s * 0.8, 0.98, 4.52, 0.1, 0.03, 0.4, 16, 0, Math.PI / 2);
  }
  k.box(steel, 0xb8bdc2, 0, 0.7, 4.44, 2.42, 0.32, 0.58);
  k.box(cloth, 0xd8c69a, -0.2, 0.9, 4.42, 0.9, 0.1, 0.36);
  k.cyl(steel, 0xe0e4e8, -0.85, 0.72, 4.74, 0.13, 0.13, 0.06, 20, 0, Math.PI / 2);
  k.box(white, 0xf4f4f0, 0.55, 0.7, 4.735, 0.5, 0.16, 0.01);
  // on the roof: the light bar, the horns, the crew's own lights
  k.box(steel, 0xc0c4c8, 0, 2.74, 3.5, 2.0, 0.05, 0.34);
  for (let i = 0; i < 6; i++) k.box([red, red, white, white, blue, blue][i], 0xffffff, 0.8 - i * 0.32, 2.83, 3.5, 0.29, 0.13, 0.28);
  for (const s of [1, -1]) {
    k.cyl(steel, 0xd8dce0, s * 0.62, 3.2, 2.3, 0.06, 0.025, 0.62, 12, 0, Math.PI / 2);
    k.box(s > 0 ? red : blue, 0xffffff, s * 0.98, 3.2, 1.72, 0.3, 0.14, 0.24);
  }
  // on top: crosslaid hose over the pump, the hose bed, a ladder and the suction hose along the edges
  for (let i = 0; i < 6; i++) k.box(cloth, [0xd87a2a, 0xcdb98a, 0xc04a2a, 0xcdb98a, 0xd87a2a, 0xcdb98a][i], 0, 2.52, 0.42 + i * 0.19, W - 0.1, 0.24, 0.15);
  k.box(dark, 0x2a2b2e, 0, 2.5, -2.2, 1.5, 0.08, 4.5);
  for (let i = 0; i < 7; i++) k.box(cloth, i % 2 ? 0xd6c79e : 0xe4d8b4, -0.55 + i * 0.18, 2.6, -2.35, 0.16, 0.16 + (i % 3) * 0.02, 4.1);
  for (const q of [0.86, 1.12]) k.box(steel, 0xc8ccd0, q, 2.68, -2.0, 0.035, 0.09, 4.6);
  for (let i = 0; i < 13; i++) k.cyl(steel, 0xb8bcc0, 0.99, 2.68, -4.1 + i * 0.35, 0.014, 0.014, 0.26, 6, 0, 0, Math.PI / 2);
  k.cyl(rubber, 0x222326, -1.02, 2.66, -2.1, 0.085, 0.085, 4.0, 12, 0, Math.PI / 2);
  // the water cannon behind the cab, its nose up over the roof
  k.cyl(steel, 0xc01c24, 0, 2.72, -0.16, 0.13, 0.15, 0.22, 16);
  k.cyl(steel, 0xc8ccd0, 0, 2.98, -0.16, 0.075, 0.075, 0.34, 14);
  k.cyl(steel, 0xc01c24, 0, 3.12, -0.16, 0.11, 0.11, 0.24, 16, 0, 0, Math.PI / 2);
  k.cyl(steel, 0xd4d8dc, 0, 3.36, 0.2, 0.06, 0.085, 0.86, 14, 0, Math.PI / 2 - 0.6);
  k.cyl(rubber, 0x17181a, 0, 3.6, 0.56, 0.085, 0.07, 0.16, 14, 0, Math.PI / 2 - 0.6);
  // the back: chevrons, lamps, a step
  const chev = canvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#e8c41c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c01c24';
    for (const s of [1, -1]) for (let i = -2; i < 7; i++) {
      c.beginPath();
      const cx = w / 2, q = i * 58;
      c.moveTo(cx, q);
      c.lineTo(cx, q + 29);
      c.lineTo(cx + s * cx, q + 29 + cx);
      c.lineTo(cx + s * cx, q + cx);
      c.fill();
    }
  });
  k.quad(new THREE.MeshStandardMaterial({ map: chev, roughness: 0.4, vertexColors: true }), 0xffffff, 0, 1.45, -4.606, W - 0.06, 1.75, Math.PI);
  k.box(steel, 0xa4a9ae, 0, 1.5, -4.63, 0.8, 1.6, 0.04);
  k.box(steel, 0xa0a5aa, 0, 0.5, -4.82, W, 0.06, 0.44);
  for (const s of [1, -1]) {
    k.box(white, 0xd02020, s * 1.05, 1.0, -4.63, 0.2, 0.2, 0.05);
    k.box(white, 0xe8e8e0, s * 1.05, 1.24, -4.63, 0.2, 0.14, 0.05);
    k.box(s > 0 ? red : blue, 0xffffff, s * 1.0, 2.38, -4.62, 0.3, 0.16, 0.06);
    k.cyl(steel, 0xd4d8dc, s * 0.52, 1.6, -4.7, 0.016, 0.016, 1.3, 8);
  }
  k.flush(g);
  const { rig, spun } = wheels(g, wr, x - 0.01, F, [R], city ? 0xd0d4d8 : 0xe4b820, true);
  g.userData.wheelRig = rig;
  g.traverse((o) => ((o as THREE.Mesh).castShadow = (o as THREE.Mesh).isMesh === true));
  return { group: g, half: 4.9, red, blue, wheels: spun, seat: new THREE.Vector3(0.62, 1.35, 3.5), pump: new THREE.Vector3(x + 0.1, 1.05, 1.2) };
}

/** The ambulance: a van's nose under a tall white box. */
export function buildAmbulance(): RescueBody {
  const g = new THREE.Group(), k = new Kit(), { red, blue } = lights();
  const WHITE = 0xf5f6f6, BLUE = '#1d4fa8';
  const paint = vcMat(0.3, 0.08), steel = vcMat(0.3, 0.85), dark = vcMat(0.8), lamp = new THREE.MeshBasicMaterial({ vertexColors: true });
  const W = 2.32, x = W / 2, cw = 2.02, cx = cw / 2, F = 2.35, R = -1.75, wr = 0.4;
  k.box(dark, 0x1b1c1f, 0, 0.5, -0.2, 1.3, 0.26, 6);
  k.add(profile([[-3.3, 0.46], [-3.3, 2.82], [1.05, 2.82], [1.05, 0.46]], W, 0.46, [[R, wr, 0.54]]), paint, WHITE);
  k.add(profile([[0.95, 0.42], [0.95, 2.1], [1.72, 2.08], [2.5, 1.34], [3.12, 1.08], [3.2, 0.42]], cw, 0.42, [[F, wr, 0.52]]), paint, WHITE);
  side(k, x + 0.006, -3.3, 1.05, 0.46, 2.82, (s) => {
    door(s, 0.42, 0.98, 0.56, 2.5, '#9aa0a6');
    door(s, -0.42, 0.34, 0.56, 2.5, '#9aa0a6');
    door(s, -3.22, -2.36, 0.56, 1.36, '#9aa0a6');
    door(s, -1.12, -0.5, 0.56, 1.36, '#9aa0a6');
    s.box(-3.3, -2.95, 0.46, 2.82, BLUE);
    s.box(-3.3, 1.05, 1.42, 1.66, BLUE);
    star(s, -2.55, 1.92, 0.6, BLUE);
    pane(s, -0.34, 0.26, 1.78, 2.4);
    s.text(-1.15, 1.54, 0.19, 'AMBULANCE', '#ffffff', 1.3);
    s.text(-1.12, 2.26, 0.26, 'PARAMEDIC', '#c2202c', 1.3);
    s.text(-1.12, 1.94, 0.15, 'LAS VEGAS VALLEY', BLUE, 1.2);
    s.text(0.7, 1.12, 0.15, 'DIAL', BLUE, 0.5);
    s.text(0.7, 0.92, 0.22, '911', '#c2202c', 0.5);
  });
  side(k, cx + 0.006, 0.95, 3.2, 0.42, 2.1, (s) => {
    door(s, 1.08, 2.06, 0.56, 1.98, '#9aa0a6', false);
    s.free(1.6, 1.62, (c, m) => {
      c.fillStyle = '#16202a';
      c.beginPath();
      const f = c.getTransform().e > 128 * 1.2 ? 1 : -1; // (the slope of the windshield is at the nose, whichever side of the sheet that is)
      c.moveTo(0.44 * f * m, 0.3 * m);
      c.lineTo(0.44 * f * m, -0.34 * m);
      c.lineTo(-0.04 * f * m, -0.34 * m);
      c.lineTo(-0.5 * f * m, 0.3 * m);
      c.fill();
    });
    s.box(0.95, 3.2, 1.0, 1.2, BLUE);
    s.box(1.94, 2.02, 1.24, 1.3, '#2a2c30');
  });
  for (const s of [1, -1]) {
    k.box(dark, 0x1a1b1e, s * (cx + 0.2), 1.52, 2.28, 0.16, 0.34, 0.1);
    for (const z of [-3.05, 0.86]) {
      k.box(s > 0 === z > 0 ? red : blue, 0xffffff, s * (x + 0.012), 2.62, z, 0.03, 0.2, 0.3);
      k.box(lamp, 0xfff8e8, s * (x + 0.012), 2.62, z + (z > 0 ? -0.36 : 0.36), 0.03, 0.18, 0.26);
    }
    for (const [z, r] of [[F, 0.53], [R, 0.55]] as const) {
      const t = new THREE.TorusGeometry(r, 0.02, 6, 20, Math.PI);
      t.rotateY(Math.PI / 2);
      k.add(t, z === F ? dark : steel, z === F ? 0x202226 : 0xd8dce0, s * ((z === F ? cx : x) + 0.004), wr, z);
    }
  }
  // the nose
  k.box(glass(), 0xffffff, 0, 1.71, 2.12, cw - 0.16, 1.03, 0.03, 0, -0.81);
  k.box(dark, 0x15161a, 0, 0.86, 3.185, 1.0, 0.26, 0.04);
  for (let i = 0; i < 3; i++) k.box(steel, 0xc0c4c8, 0, 0.78 + i * 0.08, 3.21, 0.96, 0.02, 0.02);
  for (const s of [1, -1]) {
    k.box(lamp, 0xfff4d8, s * 0.76, 0.87, 3.18, 0.36, 0.22, 0.06);
    k.box(lamp, 0xff9a20, s * 0.97, 0.87, 3.15, 0.08, 0.2, 0.08);
    k.box(s > 0 ? red : blue, 0xffffff, s * 0.24, 1.0, 3.2, 0.2, 0.07, 0.04);
  }
  k.box(steel, 0xb4b9be, 0, 0.52, 3.26, 2.0, 0.2, 0.18);
  k.box(dark, 0x222428, 0, 0.36, 3.2, 1.9, 0.14, 0.14);
  // over the cab: the word in the mirror's own hand, and the lights
  for (let i = 0; i < 7; i++) k.box([red, blue, red, lamp, blue, red, blue][i], i === 3 ? 0xffffff : 0xffffff, 0.93 - i * 0.31, 2.62, 1.07, 0.27, 0.2, 0.06);
  k.quad(new THREE.MeshStandardMaterial({ map: canvasTex(512, 64, (c, w, h) => {
    c.fillStyle = '#f5f6f6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c2202c';
    c.font = '800 54px Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.scale(-1, 1);
    c.fillText('AMBULANCE', -w / 2, h / 2 + 3, w - 24);
  }), roughness: 0.4, vertexColors: true }), 0xffffff, 0, 2.33, 1.062, 1.7, 0.21, 0);
  k.box(steel, 0xd4d8dc, 0.2, 2.9, 0.1, 0.9, 0.16, 0.7);
  // the back: two doors, lamps, a step
  k.quad(new THREE.MeshStandardMaterial({ map: canvasTex(320, 352, (c, w, h) => {
    c.fillStyle = '#eceeee';
    c.fillRect(0, 0, w, h);
    c.save();
    c.beginPath();
    c.rect(0, h * 0.56, w, h * 0.44);
    c.clip();
    for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? '#c2202c' : '#1d4fa8';
      c.beginPath();
      const q = h * 0.3 + i * 44;
      c.moveTo(w / 2, q);
      c.lineTo(w / 2, q + 22);
      c.lineTo(w / 2 + (s * w) / 2, q + 22 + w / 2);
      c.lineTo(w / 2 + (s * w) / 2, q + w / 2);
      c.fill();
    }
    c.restore();
    c.fillStyle = '#16202a';
    for (const q of [0.2, 0.55]) c.fillRect(w * q, h * 0.16, w * 0.25, h * 0.26);
    c.strokeStyle = '#8a9096';
    c.lineWidth = 3;
    c.strokeRect(w * 0.12, h * 0.08, w * 0.38, h * 0.88);
    c.strokeRect(w * 0.5, h * 0.08, w * 0.38, h * 0.88);
  }), roughness: 0.4, vertexColors: true }), 0xffffff, 0, 1.64, -3.306, W - 0.02, 2.34, Math.PI);
  for (const s of [1, -1]) {
    k.box(s > 0 ? red : blue, 0xffffff, s * 1.0, 2.62, -3.32, 0.24, 0.2, 0.05);
    k.box(lamp, 0xd02020, s * 1.05, 1.25, -3.32, 0.14, 0.2, 0.04);
    k.box(lamp, 0xd02020, s * 1.05, 0.98, -3.32, 0.14, 0.2, 0.04);
  }
  k.box(steel, 0xa8adb2, 0, 0.42, -3.5, W - 0.1, 0.06, 0.4);
  k.flush(g);
  const { rig, spun } = wheels(g, wr, cx - 0.02, F, [R], 0xd4d8dc, false);
  g.userData.wheelRig = rig;
  g.traverse((o) => ((o as THREE.Mesh).castShadow = (o as THREE.Mesh).isMesh === true));
  return { group: g, half: 3.55, red, blue, wheels: spun, seat: new THREE.Vector3(0.45, 0.95, 1.75), pump: new THREE.Vector3(0, 1, -3.5) };
}
