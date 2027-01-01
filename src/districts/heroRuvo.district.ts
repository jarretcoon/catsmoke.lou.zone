// The Cleveland Clinic Lou Ruvo Center for Brain Health on Bonneville and Grand Central Parkway: the hall of crumpled steel with its windows bending along
// with it, the trellis over the court, the stacked white clinic, the café and the garden. Where everything stands: heroRuvoPlan.ts; the metal: bentSkin.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import '../world/downtownCatalogs';
import { Bend, Clad, cladding, lamps } from './bentSkin.ts';
import type { Hole } from './bentSkin.ts';
import { boards, gravel, hang, inside, patch, scrub, tuft, walkway, way, wob } from './downtownKit.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, masts, outward, PAVED_Y, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { Pile } from './heroNynyKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { BASE, CAFE, CAGE, CANOPY, CAP, CENTRE, clinic, CLINIC, CLINIC_SOUTH, COURT, COURT_GLASS, ENTRY, ENTRY_TOP, FLOORS, GROUND, HALL, HORN, KITCHEN, KITCHEN_TOP, LOBE, loop, LOOP, NORTH, PALMS, PIPES, PLATE, PLATE_SOUTH, ROOF_MIDDLE, SHELL, SLIDE, STREET_DOOR, TREES, TRELLIS } from './heroRuvoPlan.ts';
import { clearing } from './laneClear.ts';
import { fill, SANS, shop, type } from './placeKit.ts';
import { clearSolid, raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { lampGround } from '../world/groundGlow.ts';

const O = CENTRE;
const X = (x: number): number => x - O.x;
const Z = (z: number): number => z - O.z;
const at = (p: P, y: number): V => [p[0], y, p[1]];

/** A window's place in its cell, a little off true. */
const opening = (i: number, j: number, wide = 0.56, high = 0.54): Hole => {
  const [dx, dy] = [(wob(i, j) - 0.5) * 0.08, (wob(j + 9, i) - 0.5) * 0.08];
  return [0.5 - wide / 2 + dx, 0.5 + wide / 2 + dx, 0.5 - high / 2 + dy, 0.5 + high / 2 + dy];
};

// ---------------------------------------------------------------- the steel

/** Plates a metre and a third long in courses of forty centimetres, each a little dished: four courses by three plates. */
function plates(b: DistrictBuilder): THREE.Texture {
  return picture(b, 512, 256, (g) => {
    fill(g, '#dcdcda', 0, 0, 512, 256);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) {
      const [x, y, w, h] = [((i + (j % 2) * 0.46 + (j >> 1) * 0.2) * 512) / 3, j * 64, 512 / 3, 64];
      const k = wob(i + 5 + (i === -1 ? 3 : 0), j + 2);
      const wash = g.createLinearGradient(x, y, x + w, y + h * 1.4);
      const tone = (v: number): string => `rgb(${v + 2},${v + 1},${v})`;
      wash.addColorStop(0, tone(212 + Math.round(k * 9)));
      wash.addColorStop(0.5, tone(221 + Math.round(k * 9)));
      wash.addColorStop(1, tone(208 + Math.round(k * 9)));
      g.fillStyle = wash;
      g.fillRect(x, y, w, h);
      fill(g, 'rgba(30,32,36,0.36)', x, y, 1.6, h);
      fill(g, 'rgba(30,32,36,0.4)', x, y + h - 1.8, w, 1.8);
      fill(g, 'rgba(255,255,255,0.22)', x, y, w, 1.2);
    }
  });
}
/** Metres of steel the picture covers. */
const [PLATE_U, PLATE_V] = [4, 1.64];

function* steel(b: DistrictBuilder): Generator<string> {
  // by night: amber from the foot of the hood, blue-white on its west side, violet over the rest
  const light = lamps([
    { at: [1606, 0.6, -5771], color: 0xffb03a, power: 1.5, reach: 7 },
    { at: [1597, 0.6, -5772], color: 0xffc56a, power: 0.9, reach: 6 },
    { at: [1587, 0.6, -5778], color: 0x9ab4ff, power: 1.5, reach: 8 },
    { at: [1586, 0.6, -5792], color: 0x86a0ff, power: 1.2, reach: 8 },
    { at: [1616, 0.6, -5772], color: 0xffb860, power: 0.9, reach: 8 },
    { at: [1631, 0.6, -5778], color: 0xff9a4a, power: 0.9, reach: 7 },
    { at: [1600, 9, -5776], color: 0xffb45a, power: 0.8, reach: 5 },
    { at: [1615, 3, -5811], color: 0xffe0b0, power: 1.3, reach: 10 },
    { at: [1634, 3, -5809], color: 0xffe6c4, power: 1.2, reach: 10 },
    { at: [1598, 3, -5828], color: 0xb0b8ff, power: 1.1, reach: 11 },
    { at: [1650, 1, -5796], color: 0xc8b4ff, power: 1, reach: 10 },
  ], [0.045, 0.045, 0.1]);
  // brushed steel shows whatever lies the way it looks: the bright sky over it, the dark ground under it, a glare toward the south-west
  const tone = (_p: V, n: V): number => 0.7 + 0.16 * n[1] + 0.16 * Math.max(0, n[0] * -0.45 + n[2] * 0.72) + (n[1] < -0.35 ? -0.2 : 0);
  const clad = new Clad(O, light, tone);
  const panes = new Faces(O);

  const base = new Bend(BASE);
  clad.skin(base, base.cuts(7, false, 0, 1, 0.25), [0, 0.1, 0.36, 0.6, 0.84, 1], (i, j) => (j === 0 || j === 4 || (j === 1 && (i === 0 || i === 3 || i === 5)) ? null : opening(i, j, 0.64, 0.56)), panes);
  const cap = new Bend(CAP);
  clad.skin(cap, cap.cuts(3, false, 0, 1, 0.3), [0, 0.06, 0.34, 0.63, 0.92, 1], (i, j) => (j === 0 || j === 4 ? null : opening(i, j + 20, 0.56, 0.54)), panes);
  const slide = new Bend(SLIDE);
  const slideU = slide.cuts(7, false, 0, 1, 0.4);
  clad.skin(slide, slideU, [0, 0.07, 0.37, 0.66, 0.94, 1], (i, j) => (j === 0 || j === 4 || (i > 4 && j > 2) || (i === 6 && j === 1) ? null : opening(i, j + 26, 0.5, 0.58)), panes, 0.3);
  yield 'hood';
  // its lip hangs over: the underside runs back to the foot
  for (const [n, u0, u1] of [[CAP, 0, 0.36], [SLIDE, 0.36, 1]] as const) {
    const under = new Bend([0, 0.5, 1].map((t) => n[0].map((p, i): V => {
      const q = base.at(u0 + ((u1 - u0) * i) / (n[0].length - 1), Math.min(0.97, (p[1] + 0.7) / 10.4));
      return [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t * t, q[2] + (p[2] - q[2]) * t];
    })));
    clad.hue = [0.86, 0.72, 0.58];
    clad.skin(under, under.cuts(6, false), [0, 0.5, 1], () => null, null, 0, 0.7);
    clad.hue = [1, 1, 1];
  }
  const lobe = new Bend(LOBE);
  clad.skin(lobe, lobe.cuts(7, false, 0, 1, 0.3), [0, 0.05, ...lobe.cuts(7, true, 0.05, 0.96).slice(1), 1], (i, j) => (j === 0 || j === 8 || i === 0 ? null : opening(i, j + 40, 0.52, 0.6)), panes);
  yield 'lobe';
  clad.hue = [0.8, 0.7, 0.6];
  const horn = new Bend(HORN);
  clad.skin(horn, horn.cuts(4, false, 0, 1, 0.5), [0, 0.1, 0.4, 0.68, 0.95, 1], (i, j) => (j === 0 || j === 4 ? null : opening(i, j + 60, 0.5, 0.56)), panes, 0.3, 0.9);
  clad.hue = [0.95, 0.9, 0.84];
  const shell = new Bend(SHELL);
  clad.skin(shell, shell.cuts(5, false, 0, 1, 0.6), [0, 0.2, 0.46, 0.7, 0.95, 1], (i, j) => (j === 0 || j === 4 ? null : opening(i, j + 70, 0.52, 0.54)), panes, 0.3, 0.94);
  const north = new Bend(NORTH);
  clad.skin(north, north.cuts(10, false, 0, 1, 0.5), [0, 0.06, 0.48, 0.92, 1], (i, j) => (j === 0 || j === 3 || wob(i, j) > 0.86 ? null : opening(i, j + 80, 0.54, 0.56)), panes);
  clad.hue = [0.9, 0.9, 0.9];
  // the roofs behind their clean edges fall to the middle
  for (const n of [CAP, SLIDE, LOBE, HORN, SHELL, NORTH]) {
    const edge = n[n.length - 1];
    const back = new Bend([0, 0.12, 0.5, 1].map((t, k) => edge.map((p): V => [p[0] + (ROOF_MIDDLE[0] - p[0]) * t * 0.97, k === 0 ? p[1] - 0.02 : Math.min(p[1] - 0.5, p[1] + (ROOF_MIDDLE[1] - p[1]) * (0.2 + 0.8 * t)), p[2] + (ROOF_MIDDLE[2] - p[2]) * t * 0.97])));
    clad.skin(back, back.cuts(5, false), [0, 0.33, 0.66, 1], () => null, null, 0, 0.8);
  }
  clad.hue = [1, 0.98, 0.95];
  for (const n of [PLATE, PLATE_SOUTH]) clad.skin(new Bend(n), [0, 0.5, 1], [0, 0.5, 1], () => [0.24, 0.76, 0.24, 0.76], panes, 0.3);
  yield 'plates';

  clad.hue = [1, 1, 1];
  const trellis = new Bend(TRELLIS);
  clad.lattice(trellis, trellis.cuts(20, false, 0, 1, 0.7), trellis.cuts(6, true, 0, 1, 0.1), (i, j) => {
    const [dx, dy] = [(wob(i, j) - 0.5) * 0.06, (wob(j, i) - 0.5) * 0.06];
    return [0.23 + dx, 0.77 + dx, 0.2 + dy, 0.8 + dy];
  });
  yield 'trellis';
  clad.hue = [0.9, 0.8, 0.7];
  const cage = new Bend(CAGE);
  clad.lattice(cage, cage.cuts(8, false, 0, 1, 0.4), cage.cuts(4, true, 0, 1, 0.7), (i, j) => [0.22, 0.78, 0.2 + wob(i, j) * 0.05, 0.8], 0.4);
  const canopy = new Bend(CANOPY);
  clad.lattice(canopy, canopy.cuts(6, false), canopy.cuts(6, true, 0, 1, 0.4), (i, j) => [0.22, 0.78, 0.2 + wob(i, j) * 0.05, 0.8], 0.4);
  const map = plates(b);
  map.repeat.set(1 / PLATE_U, 1 / PLATE_V);
  clad.mesh(b, cladding(b, { map, color: 0xfdf0de, metalness: 0.55, roughness: 0.38 }, 0.5));
  yield 'steel';

  // the panes: grey and shining by day, one warm light behind all of them at night
  const pane = (dark: boolean) => (g: Ctx): void => {
    for (let i = 0; i < 4; i++) {
      const wash = g.createLinearGradient(0, 0, 0, 64);
      const [a, c] = dark ? [['#fff3a0', '#f6e487', '#ffe9a6', '#f2dc7a'][i], ['#d8bf58', '#c9ae4a', '#e0c266', '#bfa544'][i]] : [['#8a99a4', '#7b8a95', '#93a2ab', '#71808b'][i], ['#3b454d', '#323b42', '#444e56', '#2c353b'][i]];
      wash.addColorStop(0, a);
      wash.addColorStop(1, c);
      g.fillStyle = wash;
      g.fillRect(i * 32, 0, 32, 64);
      fill(g, dark ? '#8d7a38' : '#262d32', i * 32, 0, 32, 2);
      if (dark) fill(g, 'rgba(255,255,240,0.8)', i * 32 + 6 + i * 3, 6, 9, 3);
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, 128, 64, pane(d), false));
  panes.mesh(b, lit(b, { map: day, emissiveMap: night, roughness: 0.12, metalness: 0.35 }, 0.02, 0.95), false);
  clearSolid(b, HALL, O, 0, 11, [], 2);
  b.building(X(1608), Z(-5790), 34, 32, '#b9bec4', 'Lou Ruvo Center');
  yield 'windows';
}

// ---------------------------------------------------------------- the white parts

/** White plaster in big plates, violet in the light of its lamps at night; three by four metres of it. */
function white(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const paint = (dark: boolean) => (g: Ctx): void => {
    fill(g, dark ? '#8a83a0' : '#eeeeec', 0, 0, 128, 128);
    fill(g, dark ? '#6d6588' : '#c9cacb', 0, 0, 1.4, 128);
    fill(g, dark ? '#6d6588' : '#c4c5c6', 0, 0, 128, 1.4);
  };
  const [day, night] = [false, true].map((d) => picture(b, 128, 128, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.8 }, 0, 0.3);
}

/** The clinic's tall windows, floor to ceiling, in four kinds: lit rooms and dark ones. Twelve metres by one floor. */
function offices(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const paint = (dark: boolean) => (g: Ctx): void => {
    for (let i = 0; i < 4; i++) {
      const on = dark && i !== 2;
      const x = i * 128;
      const wash = g.createLinearGradient(0, 0, 0, 160);
      wash.addColorStop(0, on ? '#fff6dc' : dark ? '#2b2a35' : ['#7f9aa6', '#6c8792', '#8aa3ad', '#5f7a86'][i]);
      wash.addColorStop(1, on ? '#c9b486' : dark ? '#1b1a22' : '#26333a');
      g.fillStyle = wash;
      g.fillRect(x, 0, 128, 160);
      if (on) {
        for (const k of [18, 74]) fill(g, '#ffffff', x + k, 14, 36, 5);
        fill(g, '#a8936a', x + 12, 96, 44, 64);
        fill(g, '#8a99a8', x + 78, 104, 30, 56);
        fill(g, '#5a4c3a', x + 60, 70, 12, 90);
      } else if (!dark) {
        g.fillStyle = 'rgba(220,236,244,0.28)';
        g.beginPath();
        g.moveTo(x + 10, 160);
        g.lineTo(x + 80, 0);
        g.lineTo(x + 116, 0);
        g.lineTo(x + 46, 160);
        g.fill();
      }
      const bar = dark ? '#15151a' : '#20282d';
      for (const k of [0, 42, 84, 124]) fill(g, bar, x + k, 0, 4, 160);
      for (const y of [0, 28, 118, 154]) fill(g, bar, x, y, 128, 4);
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, 512, 160, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.18, metalness: 0.2 }, 0.02, 0.85);
}

/** The clinic's name as it stands on the two white walls, dark letters and the mark of four squares. */
function name(b: DistrictBuilder, wide: number, tall: number, from: number, top: number, size: number) {
  return boards(b).cell(wide * 24, tall * 24, (g, w, h, dark) => {
    fill(g, dark ? '#46435a' : '#eeeeec', 0, 0, w, h);
    for (let x = 0; x < wide; x += 3) fill(g, dark ? '#35324a' : '#c9cacb', x * 24, 0, 1.2, h);
    for (let y = 4; y < tall; y += 4) fill(g, dark ? '#35324a' : '#c4c5c6', 0, h - y * 24, w, 1.2);
    g.translate(from * 24, h - top * 24);
    g.scale(size, size);
    const ink = dark ? '#efeaff' : '#4a4f55';
    for (const [i, c] of ['#1f6fb5', '#3f9c48', '#3f9c48', '#1f6fb5'].entries()) fill(g, c, (i % 2) * 11, (i >> 1) * 11, 10, 10);
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = ink;
    for (const [t, px, dy] of [['Cleveland Clinic', 22, 18], ['Lou Ruvo Center for Brain Health', 12.5, 36], ['888', 15, 55]] as const) {
      g.font = `bold ${px}px Arial, sans-serif`;
      g.fillText(t, 28, dy);
    }
  });
}

function* whites(b: DistrictBuilder): Generator<string> {
  const [wall, glass, roof] = [new Faces(O), new Faces(O), new Faces(O)];
  const gear = new Pile();
  /** A block along the clinic: from l0 to l1, from w0 (north) to w1. */
  const block = (l0: number, l1: number, w0: number, w1: number, y0: number, y1: number): void => {
    const r = outward([clinic(l0, w0), clinic(l1, w0), clinic(l1, w1), clinic(l0, w1)]);
    wall.band(r, y0, y1, 3, 4, { closed: true });
    wall.deck(r, y1, 4);
    if (y0 > 0.2) wall.deck(r, y0, 4, true);
  };
  for (const [k, f] of FLOORS.entries()) {
    const [y0, y1] = [f.y, f.y + f.tall];
    // behind the blocks a skin of tall windows all round, and the floor's own roof
    const core = outward([clinic(f.from + 0.9, f.north + 1), clinic(f.to - 0.9, f.north + 1), clinic(f.to - 0.9, CLINIC_SOUTH - 0.5), clinic(f.from + 0.9, CLINIC_SOUTH - 0.5)]);
    glass.band(core, y0, y1, 12, f.tall, { closed: true, whole: 4 });
    roof.deck(core, y1 + 0.02, 6);
    // north: white blocks laid like bricks, a slot of glass between two of them
    let l = f.from;
    for (let i = 0; l < f.to - 1; i++) {
      const long = k === 0 ? 13 + wob(i, k) * 4 : 5.4 + wob(i, k) * 4.6;
      const end = f.to - l - long < 4 ? f.to : l + long;
      block(l, end, f.north - wob(k, i) * 0.9, f.north + 3.2, y0, y1);
      l = end + (k === 0 ? 1.6 : 2.6 + wob(i + 3, k) * 1.2);
    }
    // the two ends: a block at each corner and one slot between
    for (const [s, near] of [[1, f.to], [-1, f.from]] as const) {
      const slot = f.north + 5.6 + wob(k, s + 4) * 4;
      const [a, c] = s > 0 ? [near - 3, near + wob(k, 7) * 0.5] : [near - wob(k, 8) * 0.5, near + 3];
      block(a, c, f.north, slot, y0, y1);
      block(a, c, slot + 2.4, CLINIC_SOUTH, y0, y1);
    }
    // south, behind the trellis: a white edge at each floor
    block(f.from + 2, f.to - 2, CLINIC_SOUTH - 1.2, CLINIC_SOUTH - 0.1, y1 - 0.9, y1);
    clearSolid(b, [clinic(f.from, f.north), clinic(f.to, f.north), clinic(f.to, CLINIC_SOUTH), clinic(f.from, CLINIC_SOUTH)], O, y0, y1, [], k ? 4 : 2);
    if (k === 2) yield 'clinic';
  }
  // on its roof: the white frames and the machines
  const top = FLOORS[4].y + FLOORS[4].tall;
  for (let i = 0; i < 9; i++) {
    const [x, z] = clinic(9 + i * 5.2, 9.4 + (i % 2) * 3.4);
    gear.add(new THREE.BoxGeometry(3.6, 1.5, 2.4), X(x), top + 0.75, Z(z), 0, -0.5);
  }
  tint(b, gear, 0xc6cbce);
  const frame = new Pile();
  for (const w of [7.4, 16.4]) for (let i = 0; i < 9; i++) {
    const [p, q] = [clinic(6.5 + i * 5.4, w), clinic(6.5 + (i + 1) * 5.4, w)];
    frame.bar(new THREE.Vector3(X(p[0]), top + 2.4, Z(p[1])), new THREE.Vector3(X(q[0]), top + 2.4, Z(q[1])), 0.1, 4);
    frame.bar(new THREE.Vector3(X(p[0]), top, Z(p[1])), new THREE.Vector3(X(p[0]), top + 2.4, Z(p[1])), 0.1, 4);
    if (w < 8) {
      const r = clinic(6.5 + i * 5.4, 16.4);
      frame.bar(new THREE.Vector3(X(p[0]), top + 2.4, Z(p[1])), new THREE.Vector3(X(r[0]), top + 2.4, Z(r[1])), 0.08, 4);
    }
  }
  // the trellis is held to the clinic and to the ground
  const long = new Bend(TRELLIS);
  for (let i = 1; i < 12; i++) {
    const p = long.at(i / 12, 0.62);
    const l = (p[0] - CLINIC.at[0]) * CLINIC.along[0] + (p[2] - CLINIC.at[1]) * CLINIC.along[1];
    const [q, foot] = [clinic(l, CLINIC_SOUTH), long.at(i / 12, 0.1)];
    frame.bar(new THREE.Vector3(X(p[0]), p[1], Z(p[2])), new THREE.Vector3(X(q[0]), Math.min(15, p[1] - 1), Z(q[1])), 0.12, 6);
    if (i % 2 === 0) {
      const g = new THREE.Vector3(X(foot[0]), 0, Z(foot[2]));
      frame.bar(g, new THREE.Vector3(X(foot[0]), foot[1] + 0.6, Z(foot[2])), 0.16, 8);
      b.collider(g.x - 0.2, g.x + 0.2, g.z - 0.2, g.z + 0.2, 0, 4, true);
    }
  }
  tint(b, frame, 'white');
  yield 'roof frames';

  // the kitchen's box and the low building at the way in, each with the clinic's name on the wall it turns to the street
  const sheet = boards(b);
  for (const [r, y, from, size] of [[KITCHEN, KITCHEN_TOP, 1.4, 1.25], [ENTRY, ENTRY_TOP, 0.7, 0.8]] as const) {
    const pts = outward(r);
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if ([p, q].includes(r[2]) && [p, q].includes(r[3])) {
        // (seen from outside, a ring's stretch runs from the left to the right)
        sheet.quad(name(b, len, y, from, y - 0.9, size), local(p, y), local(q, y), local(q, 0), local(p, 0));
      } else wall.band([p, q], 0, y, 3, 4);
    });
    wall.band(pts.map((p, i): P => pullIn(pts, i, 0.3) ?? p), y - 1, y, 3, 4, { closed: true, flip: true });
    roof.deck(r, y - 0.4, 6);
    clearSolid(b, r, O, 0, y, [], 1.5);
  }
  wall.band(outward(PIPES), 0, 2.4, 3, 4, { closed: true });
  wall.deck(PIPES, 2.4, 4);
  clearSolid(b, PIPES, O, 0, 2.4, [], 1.5);
  wall.mesh(b, white(b));
  glass.mesh(b, offices(b), false);
  tint(b, roof, 0xcfd0cd);
  yield 'white walls';
}

const local = (p: P, y: number): [number, number, number] => [X(p[0]), y, Z(p[1])];
/** A ring's corner drawn in by `d`, for the inside of a parapet. */
function pullIn(r: readonly P[], i: number, d: number): P | null {
  const [p, c, q] = [r[(i + r.length - 1) % r.length], r[i], r[(i + 1) % r.length]];
  const [a, e] = [Math.hypot(c[0] - p[0], c[1] - p[1]), Math.hypot(q[0] - c[0], q[1] - c[1])];
  // inward is to the left of whoever walks along an outward ring
  const n: P = [(c[1] - p[1]) / a + (q[1] - c[1]) / e, -(c[0] - p[0]) / a - (q[0] - c[0]) / e];
  const l = Math.hypot(n[0], n[1]);
  return l < 1e-6 ? null : [c[0] + (n[0] / l) * d, c[1] + (n[1] / l) * d];
}

// ---------------------------------------------------------------- the court

function* court(b: DistrictBuilder, glow: Glow): Generator<string> {
  const paved = new Faces(O);
  paved.deck(COURT, PAVED_Y + 0.004, 3);
  const slabs = picture(b, 128, 128, (g) => {
    fill(g, '#d9d6cf', 0, 0, 128, 128);
    for (let i = 0; i < 200; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(80,74,60,0.06)', (i * 37) % 128, (i * 73) % 128, 3, 2);
    for (const k of [0, 64]) {
      fill(g, '#b3aea3', k, 0, 1.4, 128);
      fill(g, '#b3aea3', 0, k, 128, 1.4);
    }
  });
  paved.mesh(b, lampGround(b, std(b, { map: slabs, roughness: 0.92, ...SITE_PAVING })), true);

  // the hall's wall of glass on the court, two sets of doors in it for the guests of its parties
  const glass = new Faces(O);
  const line = [...COURT_GLASS].reverse(); // from the west, its outside on the left
  glass.band(line, 0, 9.4, 12, 4.2, { flip: true, whole: 4 });
  const sheet = boards(b);
  const guests = way(sheet, 'EVENT GUESTS ONLY', 'BY INVITATION');
  for (const s of [2, 6]) hang(sheet, O, guests, line[3], line[2], s, 3.2, 0, 3.3);
  // the small door on Bonneville in the fold between the foot and the lobe, glass to the top
  const [dx, dz] = STREET_DOOR;
  glass.band([[dx - 1.6, dz - 1.2], [dx + 1.4, dz - 1.2]], 0, 6, 12, 4.2, { flip: false, whole: 4 });
  // the clinic's own way in, on the court side of the low building
  hang(sheet, O, way(sheet, 'CLINIC PATIENTS ONLY', 'BY APPOINTMENT'), ENTRY[7], ENTRY[6], 6, 3.2, 0, 3.3);
  hang(sheet, O, way(sheet, 'STAFF ONLY', 'USE THE COURT ENTRANCE'), [dx - 1.6, dz - 1.2], [dx + 1.4, dz - 1.2], 1.5, 2.6, 0, 3);
  glass.mesh(b, offices(b), false);
  yield 'court glass';

  // posts in blue and yellow
  const [blue, yellow, amber] = [new Pile(), new Pile(), new Pile()];
  for (const [i, [x, z]] of ([[1606.4, -5811], [1613.6, -5811.6], [1621.4, -5808.4], [1609, -5817.4], [1628, -5812], [1635.6, -5810]] as const).entries()) {
    const cuts = i % 2 ? [0, 4.4, 6.6, 8] : [0, 3.6, 5.4, 7.2];
    for (let k = 0; k < 3; k++) (i % 2 ? [yellow, blue, yellow] : [blue, amber, blue])[k].add(new THREE.CylinderGeometry(0.24, 0.24, cuts[k + 1] - cuts[k], 12), X(x), (cuts[k] + cuts[k + 1]) / 2, Z(z));
    b.collider(X(x) - 0.24, X(x) + 0.24, Z(z) - 0.24, Z(z) + 0.24, 0, 7, true);
    glow.point(X(x), 8.4, Z(z), new THREE.Color(0xfff0d0));
  }
  const posts = new Pile();
  for (const [x, z, y] of [[1606.4, -5811, 13.4], [1613.6, -5811.6, 13.6], [1609, -5817.4, 13.4], [1621.4, -5808.4, 8.4], [1628, -5812, 8.6], [1635.6, -5810, 8]] as const) posts.bar(new THREE.Vector3(X(x), 7, Z(z)), new THREE.Vector3(X(x), y, Z(z)), 0.15, 8);
  tint(b, posts, 'white');
  tint(b, blue, 0x3f9fc4);
  tint(b, yellow, 0xf2c81e);
  tint(b, amber, 0xf0a628);

  // the café: a little glass house against the kitchen's wall, its hatch under a lime sign
  const { at: [mx, mz], half, deep } = CAFE;
  const [ux, uz] = [0.942, 0.335];
  const [nx, nz] = [uz, -ux]; // into the court
  const c = (k: number, y: number, out: number): V => [mx + ux * k + nx * out, y, mz + uz * k + nz * out];
  const l3 = (v: V): [number, number, number] => [X(v[0]), v[1], Z(v[2])];
  const hatch = sheet.cell(half * 2 * 40, 2.7 * 40, (g, w, h, dark) => {
    // seen from the court the hatch is on the right
    fill(g, dark ? '#b8c4b0' : '#8fa9a8', 0, 0, w, h);
    fill(g, dark ? '#d9e2cf' : '#a9c4c0', 0, h * 0.62, w, h * 0.38);
    const x0 = w * 0.44;
    fill(g, dark ? '#fff0c8' : '#7d8f6a', x0, h * 0.24, w - x0, h * 0.4);
    for (let i = 0; i < 9; i++) fill(g, ['#c8402e', '#f2c14e', '#5f8f3f', '#ffffff', '#7a4a2a'][i % 5], x0 + 12 + i * 21, h * 0.5, 12, h * 0.13);
    fill(g, dark ? '#5a4a30' : '#46523a', x0 + 6, h * 0.3, w - x0 - 12, h * 0.1);
    type(g, 'COFFEE  •  SANDWICHES  •  LEMONADE', (x0 + w) / 2, h * 0.35, (w - x0) * 0.86, h * 0.07, { font: SANS, color: '#fff4d0' });
    fill(g, '#e9ecec', x0 - 4, h * 0.64, w - x0 + 4, h * 0.05);
    const bar = dark ? '#3a4040' : '#dfe4e4';
    for (const k of [0, 0.22, 0.435, 0.63, 0.81, 0.985]) fill(g, bar, w * k, 0, 5, h);
    for (const y of [0, 0.62, 0.96]) fill(g, bar, 0, h * y, w, 5);
    fill(g, '#c6d72f', x0, 4, w - x0, h * 0.18);
    type(g, 'Mem’ry Park Café', x0 + (w - x0) * 0.42, h * 0.105, (w - x0) * 0.6, h * 0.15, { font: 'italic 100px Georgia, serif', color: '#5c6a12' });
  });
  sheet.quad(hatch, l3(c(half, 2.7, deep)), l3(c(-half, 2.7, deep)), l3(c(-half, 0, deep)), l3(c(half, 0, deep)));
  const pane = sheet.cell(120, 80, (g, w, h, dark) => {
    fill(g, dark ? '#cfd8c6' : '#b4cdd2', 0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath();
    g.moveTo(10, h);
    g.lineTo(70, 0);
    g.lineTo(104, 0);
    g.lineTo(44, h);
    g.fill();
    for (const k of [0, w / 2 - 2, w - 4]) fill(g, dark ? '#4a5050' : '#eef1f1', k, 0, 4, h);
    for (const y of [0, h - 4]) fill(g, dark ? '#4a5050' : '#eef1f1', 0, y, w, 4);
  });
  for (let k = -half; k < half - 0.1; k += half / 2) sheet.quad(pane, l3(c(k + half / 2, 4.1, 0.05)), l3(c(k, 4.1, 0.05)), l3(c(k, 2.7, deep)), l3(c(k + half / 2, 2.7, deep)));
  for (const s of [-1, 1]) {
    const [a, d] = [c(s * half, 0, 0), c(s * half, 0, deep)];
    const [p, q] = s < 0 ? [d, a] : [a, d]; // left and right for who looks at it
    const up = (v: V, y: number): V => [v[0], y, v[2]];
    sheet.quad(pane, l3(up(q, 2.7)), l3(up(p, 2.7)), l3(up(p, 0)), l3(up(q, 0)));
    sheet.quad(pane, l3(up(p, 2.7)), l3(up(q, 2.7)), l3(up(q, 0)), l3(up(p, 0)));
  }
  clearSolid(b, [c(-half, 0, 0), c(half, 0, 0), c(half, 0, deep), c(-half, 0, deep)].map((v): P => [v[0], v[2]]), O, 0, 4, [], 1);
  // (its hatch is the west half of it for who stands in the court with the wall before him: that is his right)
  const stand = c(-half * 0.5, 0, deep + 1.1);
  shop(b, O, stand[0], stand[2], 'Mem’ry Park Café', 'coffee, sandwiches, a saucer of cream', 'ruvo-cafe');
  yield 'café';

  // tables and bright chairs in front of it
  const [tops, legs] = [new Pile(), new Pile()];
  const seats = [new Pile(), new Pile(), new Pile()];
  for (const [i, [x, z]] of ([[1630.6, -5814.4], [1636.4, -5813.6], [1642, -5810.8], [1616.8, -5815.6], [1612.6, -5820]] as const).entries()) {
    tops.add(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 14), X(x), 0.74, Z(z));
    legs.add(new THREE.CylinderGeometry(0.04, 0.04, 0.74, 6), X(x), 0.37, Z(z));
    legs.add(new THREE.CylinderGeometry(0.26, 0.28, 0.03, 10), X(x), 0.015, Z(z));
    b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - 0.3, Z(z) + 0.3, 0, 0.76, true);
    for (let k = 0; k < 3; k++) {
      const a = i * 0.9 + k * 2.094;
      const [px, pz] = [x + Math.sin(a) * 0.86, z + Math.cos(a) * 0.86];
      const s = seats[(i + k) % 3];
      s.add(new THREE.BoxGeometry(0.44, 0.05, 0.44), X(px), 0.45, Z(pz), 0, a);
      s.add(new THREE.BoxGeometry(0.44, 0.42, 0.05), X(px + Math.sin(a) * 0.22), 0.68, Z(pz + Math.cos(a) * 0.22), 0, a);
      for (const [q, r] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) legs.add(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 4), X(px + Math.cos(a) * q * 0.18 + Math.sin(a) * r * 0.18), 0.22, Z(pz - Math.sin(a) * q * 0.18 + Math.cos(a) * r * 0.18));
      b.seat({ kind: 'chair', x: X(px), y: 0, z: Z(pz), h: 0.47, yaw: a + Math.PI });
    }
  }
  tint(b, tops, 'white');
  tint(b, legs, 0x9aa0a4);
  for (const [i, col] of [0xd1482f, 0x6a4fa0, 0xe7a321].entries()) tint(b, seats[i], col);
  const say2 = [
    'Frank Gehry said he would only draw it if they promised to cure something in it. So they do memory: Alzheimer’s, Parkinson’s, MS.',
    'It is named for Lou Ruvo. Yes, Lou. His son built it for him. You have the right name for the place, little man.',
    'Every window in the steel is a different one. Nobody has ever hung a curtain in there.',
    'The patients come for the garden as much as for the doctors. Walk the loop, it brings you back to where you started.',
  ];
  let said = 0;
  const who = [1624.6, -5814.4] as const;
  standers(b, 'ruvo-court', [
    { x: X(who[0]), y: 0, z: Z(who[1]), yaw: 2.6, pose: 'hold' },
    { x: X(1640.4), y: 0, z: Z(-5808.6), yaw: 0.2, pose: 'phone' },
    { x: X(1602.8), y: 0, z: Z(-5809.6), yaw: 1.5, pose: 'talk' },
    { x: X(1604), y: 0, z: Z(-5809.4), yaw: -1.5, pose: 'free' },
    { x: X(1581.5), y: 0, z: Z(-5776), yaw: 2.4, pose: 'photo' },
  ]);
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(X(who[0]), 0, Z(who[1])), radius: 1.6, label: 'Volunteer in the court', hint: 'who this building is for', say: () => say2[said++ % say2.length] });
  yield 'court';
}

// ---------------------------------------------------------------- the garden

function* garden(b: DistrictBuilder, glow: Glow): Generator<string> {
  const ground = new Faces(O);
  ground.deck(GROUND, PAVED_Y, 5);
  ground.mesh(b, lampGround(b, std(b, { map: gravel(b, '#b3937a', ['#a07e64', '#c6a88f', '#8f7260', '#d0b8a2', '#ab8468']), roughness: 1, ...SITE_PAVING })), true);
  const Y = PAVED_Y + 0.004;
  const [grass, red, walk] = [new Faces(O), new Faces(O), new Faces(O)];
  // the green mound at the corner, rows of young grass on it, and two lawns by the loop
  grass.deck([[1581.4, -5786], [1590, -5786], [1592.6, -5778.8], [1598, -5774.6], [1602.4, -5773.6], [1601, -5771.4], [1590, -5770.4], [1581.6, -5775]], Y, 4);
  grass.deck(patch(1650.6, -5790.4, 4.4, 2.8, 0.4), Y, 4);
  grass.deck(patch(1657.4, -5803.6, 4, 2.2, 0.9), Y, 4);
  red.deck(patch(LOOP.x + 4, LOOP.z + 1.6, 4.6, 2.6, 0.3), Y, 4);
  red.deck(patch(LOOP.x - 4.6, LOOP.z - 2.4, 3.4, 2.4, 1.1), Y, 4);
  red.deck(patch(1674, -5812.6, 5, 2.4, 1), Y, 4);
  // walks: the loop, and the curving ones at the corner
  const path = (line: readonly P[], wide: number, closed = false): void => walkway(walk, line, wide, Y + 0.003, closed);
  path(Array.from({ length: 40 }, (_, i) => loop((i / 40) * Math.PI * 2)), 1.9, true);
  path([[1651, -5807.4], [1654.4, -5805.6], [1656, -5803]], 2.2);
  path([loop(0.4), [1682, -5792.4], [1682.6, -5784]], 1.8);
  path([[1581.2, -5803], [1580, -5796], [1579.8, -5788], [1581.4, -5780.4], [1586, -5773.4], [1592, -5769.6]], 2);
  path([[1579.4, -5803.6], [1583, -5802.8], [1588, -5802.4]], 3);
  path([[1604, -5770], [1608.4, -5773.4], [1609.6, -5777.4]], 2.6);
  path([[1609.6, -5775.2], [1616, -5773.6], [1626, -5774.8], [1640, -5774.4], [1652, -5776]], 1.8);
  tint(b, grass, 0x6f8f3e);
  tint(b, red, 0x8e4436);
  tint(b, walk, 0xbfbab0);
  yield 'garden ground';

  // the wrapped boulder in the middle of the loop, stones, and the chunky seats of cast stone
  const [rock, stones, cast] = [new Pile(), new Pile(), new Pile()];
  const heap = new THREE.ConeGeometry(2.5, 3, 9, 3);
  const hp = heap.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const k = 1 + (wob(Math.round(hp.getX(i) * 3), Math.round(hp.getY(i) * 3 + hp.getZ(i) * 5)) - 0.5) * 0.26;
    if (hp.getY(i) < 1.4) hp.setXYZ(i, hp.getX(i) * k, hp.getY(i), hp.getZ(i) * k);
  }
  heap.computeVertexNormals();
  rock.add(heap, X(LOOP.x), 1.45, Z(LOOP.z), 0, 0.4);
  b.collider(X(LOOP.x) - 1.5, X(LOOP.x) + 1.5, Z(LOOP.z) - 1.5, Z(LOOP.z) + 1.5, 0, 2, true);
  for (const [i, [x, z]] of ([[1586, -5830], [1590.6, -5838], [1580.8, -5790.4], [1585.4, -5798.6], [1650, -5783.6], [1661, -5785.4], [1669.6, -5788], [1676, -5801], [1672, -5806.4], [1655, -5815], [1640, -5776.8]] as const).entries()) {
    const r = 0.34 + wob(i, 3) * 0.4;
    stones.add(new THREE.DodecahedronGeometry(r, 0), X(x), r * 0.5, Z(z), i, i * 2);
  }
  for (const [t, off] of [[1.1, 2.1], [1.45, 2.1], [2.75, 2.1], [3.1, 2.1], [5.4, 2.1], [4.2, 2.1]] as const) {
    const [x, z] = loop(t, off);
    const yaw = Math.atan2(LOOP.x - x, LOOP.z - z); // they look in, over the walk
    const f = (k: number, d: number): [number, number] => [X(x) + Math.cos(yaw) * k + Math.sin(yaw) * d, Z(z) - Math.sin(yaw) * k + Math.cos(yaw) * d];
    const [sx, sz] = f(0, 0);
    cast.add(new THREE.BoxGeometry(1.3, 0.46, 0.8), sx, 0.23, sz, 0, yaw);
    const [bx, bz] = f(0, -0.42);
    cast.add(new THREE.BoxGeometry(1.3, 1.05, 0.26), bx, 0.52, bz, 0, yaw);
    b.collider(bx - 0.3, bx + 0.3, bz - 0.3, bz + 0.3, 0, 1, true);
    b.seat({ kind: 'bench', x: sx, y: 0, z: sz, h: 0.47, yaw, furniture: true });
  }
  tint(b, rock, 0xe9e4d8);
  tint(b, stones, 0xd9d0c0);
  tint(b, cast, 0xc9c4b8);
  yield 'garden stones';

  const leaves = new Foliage();
  for (const [i, [x, z]] of PALMS.entries()) {
    leaves.palm(X(x), 0, Z(z), 7.6 + (i % 3) * 0.7, i * 5 + 2);
    b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - 0.3, Z(z) + 0.3, 0, 6, true);
  }
  for (const [i, [x, z]] of TREES.entries()) {
    leaves.broadleaf(X(x), 0, Z(z), 4.4 + (i % 4) * 0.6, i * 7 + 1);
    b.collider(X(x) - 0.18, X(x) + 0.18, Z(z) - 0.18, Z(z) + 0.18, 0, 3, true);
  }
  for (const [i, [x, z]] of ([[1604.6, -5806.8], [1617.6, -5807.2], [1626, -5808.2]] as const).entries()) leaves.broadleaf(X(x), 0, Z(z), 3.4, i * 11 + 60);
  const green = leaves.mesh(foliageMaterial(b));
  if (green) b.root.add(green);
  // tufts of grass in rows on the mound, shrubs elsewhere
  const tufts = new Faces(O);
  for (let i = 0; i < 46; i++) {
    const [x, z] = [1582.4 + (i % 9) * 1.5 + (Math.floor(i / 9) % 2) * 0.7, -5784.6 + Math.floor(i / 9) * 2.4];
    if (Math.hypot(x - 1604, z + 5790) < 15.4) continue;
    tuft(tufts, x, z, i);
  }
  const plants: [number, number, number][] = [];
  for (let i = 0; i < 90; i++) {
    const [x, z] = i % 2 ? [1640 + wob(i, 1) * 42, -5822 + wob(i, 2) * 46] : [1580 + wob(i, 3) * 26, -5852 + wob(i, 4) * 40];
    if (blocked(x, z)) continue;
    plants.push([x, z, 0.36 + wob(i, 5) * 0.34]);
  }
  scrub(b, O, plants);
  tint(b, tufts, 0x7f9a4a);
  masts(b, O, [[1652.6, -5798], [1668, -5781.6], [1681, -5806], [1586.6, -5841]], 4.6);
  for (const [x, z] of [[1587, -5778], [1597, -5771.8], [1606, -5770.8], [1617, -5771.6], [1586, -5792]] as const) glow.point(X(x), 0.3, Z(z), new THREE.Color(0xffe2a8));
  yield 'garden plants';
  yield* boards(b).build(0.04, 0.62, { roughness: 0.7 });
}

/** Where no shrub grows: in a building, on the court, on the loop's walk, or outside the grounds. */
function blocked(x: number, z: number): boolean {
  if (!inside(GROUND, x, z) || [HALL, KITCHEN, ENTRY, COURT, PIPES].some((r) => inside(r, x, z))) return true;
  const [l, w] = [(x - CLINIC.at[0]) * CLINIC.along[0] + (z - CLINIC.at[1]) * CLINIC.along[1], (x - CLINIC.at[0]) * CLINIC.across[0] + (z - CLINIC.at[1]) * CLINIC.across[1]];
  if (l > -1.5 && l < 64 && w > -5 && w < 20) return true;
  const [dx, dz] = [x - LOOP.x, z - LOOP.z];
  const [p, q] = [dx * Math.cos(LOOP.turn) + dz * Math.sin(LOOP.turn), -dx * Math.sin(LOOP.turn) + dz * Math.cos(LOOP.turn)];
  return Math.abs(Math.hypot(p / LOOP.a, q / LOOP.b) - 1) < 0.2;
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-ruvo',
    zone: 'Lou Ruvo Center',
    origin: CENTRE,
    site: { x0: 1579, x1: 1686, z0: -5860, z1: -5767 },
    seenFrom: 420,
    paving: null,
    estimate: { vertices: 60000, geometryMB: 3, canvasMB: 8 },
    pieces: [steel, whites, court, garden],
  });
}
