// Atomic Golf beside the Strat, after photographs: four floors of bays on a curve, piers the colour of night with screens on them, black nets on white arms, the
// field lit blue and violet; on the street side pale panels, a band of screen that turns the corner, white stems that glow, planets along the kerb. Lou walks in,
// past the desk and the bar, and hits balls from the ground floor ([F], golfRange.ts). Numbers: atomicGolfPlan.ts. Lab entry: `?district=heroAtomicGolf`.
import * as THREE from 'three';
import { CLUBS, FEE, hit } from '../golfTargets.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/atomicGolfCatalogs';
import { viewer } from '../world/builder.ts';
import { addStool } from '../world/seats';
import { BAYS, DEEP, DISCS, DITCH, DOOR, EDGE, FIELD, FLOORS, FLOOR_M, FRONT, FRONT_TOP, HIGH, HIGH_TOP, LOBBY, LOW_END, ORIGIN as O, POLE_M, PORCH, PORCH_Y, SITE, STEP, TOP, WAY, onField } from './atomicGolfPlan.ts';
import type { P } from './atomicGolfPlan.ts';
import { SANS_FONT, words } from './boneyardKit.ts';
import { raised, snug } from './civicKit.ts';
import { Frame, Kit, box, hangCell, local, sheetOf, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { lit, picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { along, beside } from './heroTopgolfPlan.ts';
import { clearing, lanes } from './laneClear.ts';
import { HEAVY, Sheet, disc, fill, shop, type } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const here = (line: readonly P[]): P2[] => local(line, O) as P2[];
const [PALE, JOINT, NIGHT, STEEL, WHITE, VIOLET, MAGENTA] = [0xc9c6c4, 0xa9a6a4, 0x2a2350, 0xb9bcc4, 0xf2f0f6, 0x9a4cff, 0xff3aa8];
const NAME = 'Atomic Golf';

/** Each bay's frame at its edge, looking out over the field. */
const bays = (): { F: Frame; w: number }[] => {
  const line = along(EDGE);
  return Array.from({ length: BAYS }, (_, i) => {
    const p = line.at(((i + 0.5) * line.length) / BAYS);
    return { F: new Frame(p.x - O.x, p.z - O.z, Math.atan2(p.dz, -p.dx)), w: line.length / BAYS };
  });
};
/** A ball of rings of flat pieces. */
function ball(f: Faces, x: number, y: number, z: number, r: number, c: (i: number) => number, rows = 7, n = 14): void {
  for (let i = 0; i < rows; i++) {
    const [a, e] = [(i / rows - 0.5) * Math.PI, ((i + 1) / rows - 0.5) * Math.PI];
    f.post(x, z, Math.max(0.01, Math.cos(a) * r), y + Math.sin(a) * r, y + Math.sin(e) * r, c(i), n, Math.max(0.01, Math.cos(e) * r));
  }
}
/** A white stem that opens at its top like a tulip. */
function stem(k: Kit, b: DistrictBuilder, x: number, z: number, y1: number, r: number): void {
  k.lamp.post(x, z, r * 0.9, 0, y1 * 0.72, WHITE, 14, r * 0.62);
  k.lamp.post(x, z, r * 0.62, y1 * 0.72, y1 * 0.9, 0xeadcff, 14, r * 1.05);
  k.lamp.post(x, z, r * 1.05, y1 * 0.9, y1, 0xd8b8ff, 14, r * 2.1);
  b.collider(x - r, x + r, z - r, z + r, 0, y1, true);
}

/** The field and its targets are one picture that glows after dark; the nets hang on their poles round it. */
function* field(b: DistrictBuilder): Generator<string> {
  const [x0, x1, z0, z1] = [1390, 1594, -3878, -3774];
  const [w, h] = [1024, 522];
  const paint = (dark: boolean) => (g: Ctx): void => {
    const [sx, sz] = [w / (x1 - x0), h / (z1 - z0)];
    const at = ([x, z]: P): [number, number] => [(x - x0) * sx, (z - z0) * sz];
    fill(g, '#2f5a2b', 0, 0, w, h);
    if (dark) {
      const deep = g.createLinearGradient(w, 0, 0, 0);
      for (const [q, c] of [[0, '#5a12e0'], [0.16, '#3a1cc8'], [0.34, '#0a4ec0'], [0.7, '#0c64b4'], [1, '#10408c']] as const) deep.addColorStop(q, c);
      g.fillStyle = deep;
      g.fillRect(0, 0, w, h);
      for (const [o, a, r] of [[40, 4, 26], [74, -14, 30], [104, 12, 34], [138, -6, 36], [170, 8, 34]] as const) {
        const [x, y] = at(onField(o, a));
        const pool = g.createRadialGradient(x, y, 2, x, y, r * sx);
        pool.addColorStop(0, 'rgba(40,190,255,0.62)');
        pool.addColorStop(1, 'rgba(40,190,255,0)');
        g.fillStyle = pool;
        g.fillRect(x - r * sx, y - r * sx, r * sx * 2, r * sx * 2);
      }
    }
    let s = 9;
    const r = (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 14000; i++) fill(g, dark ? ['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.12)'][i % 2] : ['#366632', '#284f25', '#3d6e37', '#2c5528'][i % 4], r() * w, r() * h, 2, 1.4);
    // two lines across it in front of the bays, then the targets: a ring, darker inside, a bright middle
    g.lineWidth = 3;
    g.strokeStyle = dark ? '#b04cff' : '#e8e4f4';
    for (const o of [9, 13]) { g.beginPath(); g.moveTo(...at(onField(o, -44))); g.lineTo(...at(onField(o, 44))); g.stroke(); }
    g.fillStyle = dark ? '#ffb02a' : '#c9b48a';
    g.beginPath();
    for (const [i, p] of DITCH.entries()) { if (i) g.lineTo(...at(p)); else g.moveTo(...at(p)); }
    g.fill();
    for (const d of DISCS) {
      const [x, y] = at(d.at);
      const [q, ink] = [d.metres * sx, `#${d.color.toString(16).padStart(6, '0')}`];
      disc(g, ink, x, y, q);
      disc(g, dark ? '#0a1c40' : '#24481f', x, y, q * 0.86);
      g.globalAlpha = 0.6;
      disc(g, ink, x, y, q * 0.62);
      g.globalAlpha = 1;
      disc(g, dark ? '#0a1c40' : '#24481f', x, y, q * 0.5);
      disc(g, ink, x, y, q * 0.34);
      disc(g, '#ffffff', x, y, q * 0.1);
    }
    g.save();
    g.translate(...at(onField(70, 2)));
    g.rotate(-Math.PI / 2 + 0.1);
    type(g, 'ATOMIC GOLF', 0, 0, 150, 26, { font: HEAVY, color: dark ? '#7ce8ff' : '#dfe8d8' });
    g.restore();
  };
  const [day, dark] = [false, true].map((n) => {
    const t = picture(b, w, h, paint(n), false);
    t.repeat.set(1 / (x1 - x0), 1 / (z1 - z0));
    t.offset.set(-(x0 - O.x) / (x1 - x0), (z1 - O.z) / (z1 - z0));
    return t;
  });
  const turf = new Faces();
  turf.flat(here([...FIELD, ...EDGE.slice(1, -1)]), 0.03);
  turf.mesh(b, lit(b, { map: day, emissiveMap: dark, roughness: 1 }, 0, 0.8), false);
  yield 'atomic turf';

  const net = picture(b, 128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(30,30,44,0.42)';
    g.lineWidth = 1.1;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, 128); g.moveTo(0, i * 16); g.lineTo(128, i * 16); g.stroke(); }
  });
  net.repeat.set(1, POLE_M / 7);
  const [mesh, cloth, steel] = [new Faces(), new Faces(), new Faces()];
  const line = here(FIELD);
  mesh.wall(line, 1.6, POLE_M - 1, { m: 7 });
  cloth.wall(line, 0, 1.6, { c: 0x1c1d26 });
  cloth.wall([...line].reverse(), 0, 1.6, { c: 0x1c1d26 });
  mesh.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ map: net, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 })), false);
  const run = along(FIELD);
  const n = Math.round(run.length / 15.5);
  const tops: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const p = run.at((i * run.length) / n);
    const [x, z] = [p.x - O.x, p.z - O.z];
    // lit from their feet: blue and violet low down, white above
    for (const [y0, y1, r0, r1, c] of [[0, 9, 0.44, 0.38, 0x7a8cff], [9, 24, 0.38, 0.3, 0xb8b4ff], [24, POLE_M, 0.3, 0.16, 0xe2e0ee]] as const) steel.post(x, z, r0, y0, y1, c, 10, r1);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, POLE_M, true);
    tops.push([x, POLE_M - 1, z]);
  }
  for (let i = 1; i < tops.length; i++) for (const y of [POLE_M - 1, POLE_M * 0.52]) steel.bar([tops[i - 1][0], y, tops[i - 1][2]], [tops[i][0], y, tops[i][2]], 0.07, 0x8a8c94);
  for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 4) snug(b, new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), -l / 2, l / 2, -0.12, 0.12, 0, 6, 0.5); }
  cloth.mesh(b, washed(b, { roughness: 1, vertexColors: true }, 0.2));
  steel.mesh(b, washed(b, { roughness: 0.5, metalness: 0.2, vertexColors: true }, 0.5));
  yield 'atomic nets';
}

/** The four floors of bays. */
function* floors(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const [edge, inner, lip] = [here(EDGE), here(beside(EDGE, DEEP)), here(beside(EDGE, 0.05))];
  for (let q = 0; q < FLOORS; q++) {
    const y = q * FLOOR_M + (q ? 0 : 0.05);
    f.shelf(inner, edge, y, true, q % 2 ? 0x8f8d98 : 0x9a98a2);
    if (!q) continue;
    f.shelf(inner, edge, y - 0.4, false, 0x2c3f78);
    f.wall([...edge].reverse(), y - 0.4, y, { c: 0x2f2d38 });
  }
  f.shelf(inner, edge, TOP - 0.15, false, 0x2c3f78);
  // the brow of the roof, and the grey walls that close both ends and stand out past them
  f.wall([...lip].reverse(), TOP - 0.15, HIGH_TOP, { c: 0x5b5866 });
  const all = bays();
  const [first, last] = [all[0], all[BAYS - 1]];
  for (const [e, s] of [[first, 1], [last, -1]] as const) {
    const u = (s * e.w) / 2;
    box(f, e.F, u + (s > 0 ? 0 : -0.4), u + (s > 0 ? 0.4 : 0), 0, HIGH_TOP, -DEEP, 1.8, 0x8f8c94);
    solid(b, e.F, u + (s > 0 ? 0 : -0.4), u + (s > 0 ? 0.4 : 0), -DEEP, 1.8, 0, HIGH_TOP);
  }
  yield 'atomic floors';

  const lounge = [0, 1, 2].map((n) => k.art.cell(300, 160, (g, w, h, dark) => {
    fill(g, dark ? '#4a3440' : '#5f5560', 0, 0, w, h);
    fill(g, dark ? '#2b1f2c' : '#403845', 0, h * 0.78, w, h * 0.22);
    // warm light down the boards, a big screen, bottles, a sofa
    for (const x of [0.12, 0.88]) { const cone = g.createLinearGradient(0, 0, 0, h * 0.7); cone.addColorStop(0, dark ? 'rgba(255,196,110,0.9)' : 'rgba(255,214,150,0.45)'); cone.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = cone; g.beginPath(); g.moveTo(w * x - 8, 0); g.lineTo(w * x + 8, 0); g.lineTo(w * x + 34, h * 0.7); g.lineTo(w * x - 34, h * 0.7); g.fill(); }
    fill(g, '#08090d', w * 0.3, h * 0.12, w * 0.4, h * 0.4);
    fill(g, ['#1e6a3c', '#a01c50', '#1c3cb0'][n], w * 0.31, h * 0.14, w * 0.38, h * 0.36);
    if (n === 0) for (let i = 1; i < 8; i++) fill(g, 'rgba(255,255,255,0.4)', w * (0.31 + i * 0.047), h * 0.16, 1.5, h * 0.32);
    else type(g, ['', 'NEXT UP', '147 YDS'][n], w * 0.5, h * 0.32, w * 0.3, h * 0.14, { font: HEAVY, color: '#ffffff' });
    fill(g, '#d8d2e4', w * 0.33, h * 0.46, w * 0.12, 3);
    fill(g, ['#7a3a8c', '#3a4a9c', '#8c3a5a'][n], w * 0.24, h * 0.66, w * 0.52, h * 0.2);
    fill(g, '#1c1420', w * 0.24, h * 0.84, w * 0.52, h * 0.05);
    for (let i = 0; i < 5; i++) fill(g, ['#d8a040', '#4ab0c8', '#c84a3a'][i % 3], w * (0.04 + i * 0.03), h * 0.6, 5, h * 0.12);
  }));
  const people: Stander[] = [];
  const pic = [0, 1, 2, 3].map((n) => k.art.cell(90, 120, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, w, h);
    const [a, c] = [['#1b2cff', '#0a0a40'], ['#ff2a8a', '#4a0a60'], ['#18c0ff', '#0a2a70'], ['#7a2cff', '#ff6a2a']][n];
    sky.addColorStop(0, a);
    sky.addColorStop(1, c);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    disc(g, '#ffffff', w * 0.5, h * 0.4, w * 0.2);
    disc(g, a, w * 0.56, h * 0.36, w * 0.17);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath(); g.ellipse(w * 0.5, h * 0.4, w * 0.4, w * 0.12, 0.5, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 3; i++) fill(g, 'rgba(255,255,255,0.8)', w * 0.18, h * (0.72 + i * 0.08), w * (0.64 - ((i * n) % 3) * 0.12), 4);
  }));
  for (const [i, { F, w }] of all.entries()) {
    const open = F.z + O.z > WAY.z0 - 1 && F.z + O.z < WAY.z1 + 1;
    for (let q = 0; q < FLOORS; q++) {
      const y = q * FLOOR_M + (q ? 0 : 0.05);
      if (i % 2 === 0 && !(q === 0 && open)) hangCell(k.art, lounge[(i / 2 + q) % 3], F.at(w / 2, 0), 0, y, w * 2.06, FLOOR_M - 0.4, -DEEP + 0.12);
      // the mat, the black post with the screen where the ball comes up
      box(f, F, -0.2, 1.5, y, y + 0.05, -2.2, -0.5, 0x2f6a35, false);
      box(f, F, -1.2, -0.62, y, y + 1.16, -1.7, -1.1, 0x15161a, false);
      hangCell(k.art, pic[(i + q) % 4], F.turn(-0.62, -1.4, 1), 0, y + 0.58, 0.54, 0.5, 0.02);
      hangCell(k.art, pic[(i * 3 + q) % 4], F.turn(-0.91, -1.7, 2), 0, y + 0.58, 0.5, 0.5, 0.02);
      // a pier the colour of night after every second bay, a tilted screen on it
      if (i % 2) {
        box(f, F, w / 2 - 0.36, w / 2 + 0.36, y, y + FLOOR_M - 0.4, -4.4, -3, NIGHT, false);
        hangCell(k.art, pic[(i + q * 2) % 4], F, w / 2, y + 2, 0.72, 1.25, -2.92);
        if (!q) solid(b, F, w / 2 - 0.4, w / 2 + 0.4, -4.45, -2.95, 0, FLOOR_M - 0.4);
      }
      // a sofa across, a low table before it
      const cloth = [0x4b3a78, 0x37508c, 0x6a3a5c][(i + q) % 3];
      box(f, F, -1.25, 1.25, y, y + 0.42, -6.3, -5.45, cloth, false);
      box(f, F, -1.25, 1.25, y + 0.42, y + 0.86, -6.3, -6.05, cloth, false);
      box(f, F, -0.5, 0.5, y + 0.42, y + 0.47, -4.95, -4.35, 0xcfc8d8, false);
      box(f, F, -0.06, 0.06, y, y + 0.42, -4.7, -4.6, 0x222228, false);
      // lamps along the ceiling, the net that catches whoever steps too far, on its white arm
      box(k.lamp, F, -0.1, 0.1, y + FLOOR_M - 0.86, y + FLOOR_M - 0.46, -2.9, -2.7, [0x8fb0ff, 0xc89aff][i % 2]);
      if (q) {
        const c = 0x15151c;
        for (const [v0, y0, v1, y1] of [[0, y - 0.12, 0.95, y - 0.5], [0.95, y - 0.5, 1.9, y - 0.06]] as const) {
          sheetOf(f, F, [-w / 2, y1, v1], [w / 2, y1, v1], [w / 2, y0, v0], [-w / 2, y0, v0], c);
          sheetOf(f, F, [w / 2, y1, v1], [-w / 2, y1, v1], [-w / 2, y0, v0], [w / 2, y0, v0], c);
        }
        box(f, F, w / 2 - 0.07, w / 2 + 0.07, y - 0.32, y - 0.04, 0, 2, STEEL);
      }
      // two bays in three are taken: one up at the mat, the others on the sofa or by the table
      const n = i * 7 + q * 5;
      if (n % 3 && !(q === 0 && i % 3 === 1)) {
        const who = (u: number, v: number, turn: number, pose: Stander['pose'], up = 0): void => { const [x, z] = F.g(u, v); people.push({ x, y: y + up, z, yaw: F.yaw + turn, pose }); };
        who(0.62, -1.5, Math.PI / 2, 'hold');
        if (n % 2) who(-0.7, -5.75, 0, 'sit', 0.42);
        if (n % 4) who(0.55, -5.75, 0, 'sit', 0.42);
        if (n % 5 < 2) who(-1.1, -3.6, 0.7, n % 4 ? 'sip' : 'cheer');
      }
      if (q) continue;
      solid(b, F, -1.25, 1.25, -6.3, -5.45, 0, 0.45);
      solid(b, F, -1.25, -0.6, -1.75, -1.05, 0, 1.2);
      const [sx, sz] = F.g(0.5, -5.8);
      b.seat({ kind: 'bench', x: sx, y: 0.05, z: sz, h: 0.42, yaw: F.yaw, furniture: true });
      if (i % 3 === 1) { const [px, pz] = F.g(0.6, -1.4); b.shopSpots.push({ kind: 'golf', position: b.toWorld(px, 0.05, pz), radius: 5.8, label: NAME, hint: `hit ten balls at the targets ($${FEE}, a good card pays)` }); }
    }
    if (i % 4 === 3) yield 'atomic bays';
  }
  // the wall behind the ground floor's bays, but for the way to the lobby
  const back = along(beside(EDGE, DEEP));
  for (let s = 0; s < back.length; s += 2) {
    const p = back.at(Math.min(back.length - 1, s + 1));
    if (p.z > WAY.z0 && p.z < WAY.z1) continue;
    solid(b, new Frame(p.x - O.x, p.z - O.z, Math.atan2(p.dz, -p.dx)), -1.05, 1.05, -0.15, 0.1, 0, FLOOR_M);
  }
  standers(b, 'atomic-golf-players', people);
  yield 'atomic golfers';
  f.mesh(b, washed(b, { roughness: 0.75, vertexColors: true, emissive: 0xb9a4ff }, 0.34));
  yield 'atomic bay furniture';
}

/** The street side. */
function* shell(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  // pale panels with their joints; the high back of the bays, violet from the lamps at its foot
  f.wall(here(HIGH), 0, HIGH_TOP, { c: PALE });
  f.wall(here(STEP), FRONT_TOP, HIGH_TOP, { c: PALE });
  f.wall(here(LOW_END), 0, HIGH_TOP, { c: PALE });
  const front = here(FRONT);
  const whole = [...here(EDGE), ...here(HIGH).slice(1), ...here(STEP).slice(1), ...here(LOW_END).slice(1, -1)];
  f.flat(whole, HIGH_TOP, true, 0xb4b1ae);
  f.flat([...front, ...here(STEP).slice(0, 1)], FRONT_TOP, true, 0xb4b1ae);
  for (const line of [HIGH, LOW_END]) for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const F = new Frame((p[0] + q[0]) / 2 - O.x, (p[1] + q[1]) / 2 - O.z, Math.atan2(q[1] - p[1], -(q[0] - p[0])));
    for (let y = 2.8; y < HIGH_TOP - 1; y += 2.8) box(f, F, -l / 2, l / 2, y, y + 0.05, 0, 0.015, JOINT, false);
    for (let u = -l / 2 + 3; u < l / 2 - 1; u += 3.4) box(f, F, u, u + 0.05, 0, HIGH_TOP, 0, 0.015, JOINT, false);
    box(f, F, -l / 2 - 0.1, l / 2 + 0.1, HIGH_TOP - 0.3, HIGH_TOP + 0.5, -0.3, 0.1, 0x9b9896);
    solid(b, F, -l / 2, l / 2, -0.35, 0, 0, HIGH_TOP);
    if (l > 5) for (let u = -l / 2 + 1.6; u < l / 2 - 1; u += 3.4) box(k.lamp, F, u - 0.3, u + 0.3, 0.02, 0.12, 0.5, 0.7, VIOLET);
  }
  // the lower front: its two short sides and the long wall with the doors
  const D = new Frame(DOOR.x - O.x, DOOR.z - O.z, Math.atan2(DOOR.out[0], DOOR.out[1]));
  for (let i = 1; i < front.length; i++) {
    const [p, q] = [front[i - 1], front[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const F = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0])));
    const door = i === 2 ? (D.x - F.x) * Math.cos(F.yaw) - (D.z - F.z) * Math.sin(F.yaw) : null;
    if (door === null) { box(f, F, -l / 2, l / 2, 0, FRONT_TOP, -0.3, 0, PALE, false); solid(b, F, -l / 2, l / 2, -0.35, 0, 0, FRONT_TOP); }
    else {
      for (const [u0, u1] of [[-l / 2, door - DOOR.half], [door + DOOR.half, l / 2]] as const) { box(f, F, u0, u1, 0, DOOR.h, -0.3, 0, PALE, false); solid(b, F, u0, u1, -0.35, 0, 0, FRONT_TOP); }
      box(f, F, -l / 2, l / 2, DOOR.h, FRONT_TOP, -0.3, 0, PALE);
      solid(b, F, door - DOOR.half, door + DOOR.half, -0.35, 0, DOOR.h, FRONT_TOP);
    }
    for (const y of [5.6, 11, 12.6]) box(f, F, -l / 2, l / 2, y, y + 0.05, 0, 0.015, JOINT, false);
    for (let u = -l / 2 + 2.6; u < l / 2 - 1; u += 2.9) box(f, F, u, u + 0.05, 3.6, FRONT_TOP, 0, 0.015, JOINT, false);
    box(f, F, -l / 2 - 0.1, l / 2 + 0.1, FRONT_TOP - 0.25, FRONT_TOP + 0.4, -0.3, 0.1, 0x9b9896);
  }
  yield 'atomic walls';

  // the band of screen along the front and round its north corner
  const led = new Sheet(b, 1024, false);
  const burst = (n: number) => led.cell(n ? 260 : 1000, 126, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, w, 0);
    for (const [q, c] of [[0, '#2a0a50'], [0.3, '#a0108a'], [0.55, '#ff2a9a'], [0.8, '#5a1ac0'], [1, '#160a40']] as const) wash.addColorStop(q, c);
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    for (const [cx, cy, s] of n ? [[0.5, 0.45, 1.1]] as const : [[0.1, 0.55, 0.7], [0.36, 0.45, 0.9], [0.68, 0.42, 1.2]] as const) {
      const [x, y] = [cx * w, cy * h];
      for (let i = 0; i < 34; i++) {
        const a = i * 2.399;
        const l = h * s * (0.7 + ((i * 7) % 9) * 0.16);
        g.strokeStyle = ['rgba(255,255,255,0.35)', 'rgba(120,150,255,0.5)', 'rgba(255,90,200,0.5)', 'rgba(255,160,230,0.35)'][i % 4];
        g.lineWidth = 1.5 + (i % 3) * 1.6;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + Math.cos(a + 0.5) * l * 0.6, y + Math.sin(a + 0.5) * l * 0.5, x + Math.cos(a) * l * 1.6, y + Math.sin(a) * l);
        g.stroke();
      }
      const core = g.createRadialGradient(x, y, 1, x, y, h * 0.42 * s);
      for (const [q, c] of [[0, '#ffffff'], [0.25, 'rgba(255,220,255,0.95)'], [0.6, 'rgba(255,90,200,0.4)'], [1, 'rgba(120,60,255,0)']] as const) core.addColorStop(q, c);
      g.fillStyle = core;
      g.fillRect(x - h * s, 0, h * s * 2, h);
    }
  });
  const [EAST, NORTH] = [1, 0].map((i) => { const [p, q] = [front[i], front[i + 1]]; return { F: new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), l: Math.hypot(q[0] - p[0], q[1] - p[1]) }; });
  const [y0, y1] = [6.7, 10.1];
  box(f, EAST.F, -EAST.l / 2 + 0.2, EAST.l / 2 + 0.45, y0 - 0.15, y1 + 0.15, 0, 0.42, 0x111116);
  box(f, NORTH.F, -NORTH.l / 2 - 0.45, NORTH.l / 2 - 0.3, y0 - 0.15, y1 + 0.15, 0, 0.42, 0x111116);
  hangCell(led, burst(0), EAST.F, 0.15, y0, EAST.l + 0.2, y1 - y0, 0.45);
  hangCell(led, burst(1), NORTH.F, -0.35, y0, NORTH.l - 0.2, y1 - y0, 0.45);
  yield* led.build(0.62, 1, { roughness: 0.4 });
  // the name beside a red ball of cells, the number
  const [lu, ly] = [-EAST.l * 0.27, 11.9];
  for (const [r, c, v] of [[1.42, 0xffffff, 0.1], [1.3, 0xe23a4a, 0.14]] as const) {
    const ring = Array.from({ length: 28 }, (_, i): P2 => [lu - 5.1 + Math.cos((i / 28) * Math.PI * 2) * r, ly + Math.sin((i / 28) * Math.PI * 2) * r]);
    for (let i = 1; i < 27; i++) k.lamp.tri(EAST.F.p(ring[0][0], ring[0][1], v), EAST.F.p(ring[i][0], ring[i][1], v), EAST.F.p(ring[i + 1][0], ring[i + 1][1], v), c);
  }
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) { const [u, y] = [c * 0.46 + (r % 2 ? 0.23 : 0), r * 0.42]; if (Math.hypot(u, y) < 1.12) box(k.lamp, EAST.F, lu - 5.1 + u - 0.13, lu - 5.1 + u + 0.13, ly + y - 0.13, ly + y + 0.13, 0.14, 0.17, r === c ? 0x4a5cff : 0xffd0d4, false); }
  raised(k, EAST.F, words('ATOMIC', SANS_FONT, 6.6, 1.35), lu, ly + 0.72, 0.02, 0.18, 0xffffff, 0x77757a);
  raised(k, EAST.F, words('GOLF', SANS_FONT, 4.4, 1.35), lu - 1.05, ly - 0.78, 0.02, 0.18, 0xffffff, 0x77757a);
  raised(k, EAST.F, words('1850', SANS_FONT, 2.3, 0.7), EAST.l / 2 - 2.4, 12.5, 0.02, 0.08, 0x33323a, 0x33323a, k.plain);
  yield 'atomic screen';

  // two thin roofs over the walk, white stems under them, glass doors, a tall window
  for (const [u0, u1, y, out] of [[-EAST.l / 2 - 1.2, 3.2, 5.05, 3.6], [2.2, EAST.l / 2 + 0.6, 4.35, 3]] as const) {
    box(f, EAST.F, u0, u1, y, y + 0.32, 0, out, 0x6d6a72);
    box(k.lamp, EAST.F, u0 + 0.2, u1 - 0.2, y - 0.03, y, 0.3, out - 0.2, 0xb98cff);
  }
  for (const [u, y, r] of [[-11.4, 5.05, 0.34], [-5.4, 5.05, 0.34], [1.6, 5.05, 0.34], [6.8, 4.35, 0.3], [11.6, 4.35, 0.3]] as const) stem(k, b, ...EAST.F.g(u, 2.7), y, r);
  const doors = k.art.cell(300, 200, (g, w, h, dark) => {
    // an open doorway: only the frame and the leaves folded back at its sides
    g.clearRect(0, 0, w, h);
    for (const [x, ww] of [[0, 10], [w - 10, 10]] as const) fill(g, '#1c1b22', x, 0, ww, h);
    fill(g, '#1c1b22', 0, 0, w, h * 0.13);
    type(g, 'TEE UP', w / 2, h * 0.07, w * 0.4, h * 0.08, { font: HEAVY, color: dark ? '#f0a8ff' : '#d8a0f0' });
  });
  hangCell(k.art, doors, D, 0, 0, DOOR.half * 2 + 0.3, DOOR.h + 0.1, 0.06);
  const pane = k.art.cell(120, 240, (g, w, h, dark) => {
    fill(g, dark ? '#a86ad8' : '#3a4150', 0, 0, w, h);
    fill(g, dark ? '#ffd8a0' : '#59606e', w * 0.1, h * 0.5, w * 0.8, h * 0.14);
    for (const q of [0, 0.5, 1]) fill(g, '#17161c', w * q - 4, 0, 8, h);
    for (const q of [0, 0.32, 0.66, 0.98]) fill(g, '#17161c', 0, h * q, w, 6);
  });
  for (const u of [-9.4, 5, 9.2]) hangCell(k.art, pane, EAST.F, u, 0.15, 1.9, 3.7, 0.05);
  // planets along the kerb, and one on a stem with rings of light about it
  const suns = [0xe8b53a, 0xe6e2da, 0x5a4a9c, 0xd0503a, 0xf0ece2, 0x7a8cc8, 0xc8c4bc, 0x8a5a9c];
  for (let i = 0; i < 13; i++) {
    const [x, z] = EAST.F.g(-13.4 + i * 2.35, 6.6 - Math.cos((i - 6) * 0.24) * 0.9);
    ball(k.plain, x, 0.42, z, 0.44, (r) => (i % 3 === 2 && (r >> 1) % 2 ? 0x4c4370 : suns[(i * 3) % 8]), 14, 26);
    b.collider(x - 0.34, x + 0.34, z - 0.34, z + 0.34, 0, 0.8, true);
  }
  const [ax, az] = EAST.F.g(-9.6, 5.1);
  stem(k, b, ax, az, 1.7, 0.28);
  ball(k.lamp, ax, 2.75, az, 0.92, (r) => [0xd8c0ff, 0x9ab4ff][(r >> 1) % 2], 18, 32);
  for (const [t, c] of [[0.5, VIOLET], [-0.55, MAGENTA], [1.35, 0x6a8cff]] as const) {
    const ring = Array.from({ length: 33 }, (_, i): P3 => { const a = (i / 32) * Math.PI * 2; const [p, q] = [Math.cos(a) * 1.75, Math.sin(a) * 1.75]; return [ax + p * Math.cos(t), 2.75 + p * Math.sin(t) * 0.8, az + q]; });
    for (let i = 1; i < ring.length; i++) k.glow.bar(ring[i - 1], ring[i], 0.07, c);
  }
  b.light(0xa050ff, 16, 30, ...EAST.F.p(-4, 4, 6), 0);
  // the tall roof at the south end
  const porch = here(PORCH);
  f.prism(porch, PORCH_Y, PORCH_Y + 0.9, 0x6d6a72, true, 0xa5a2a0);
  footprintColliders(b, porch, PORCH_Y, PORCH_Y + 0.9);
  k.lamp.flat(porch.map(([x, z]): P2 => [x * 0.985 + 0.2, z * 0.985 + 0.6]), PORCH_Y - 0.03, false, 0x8a6ac0);
  f.mesh(b, washed(b, { roughness: 0.85, vertexColors: true, emissive: 0xc890ff }, 0.11));
  yield 'atomic front';
}

/** Behind the doors: the desk, the bar, tables to wait at, and the way through to the bays. */
function* lobby(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const R = LOBBY;
  const back = here(beside(EDGE, DEEP));
  const inX = (z: number): number => { for (let i = 1; i < back.length; i++) { const [p, q] = [back[i - 1], back[i]]; if ((p[1] - z) * (q[1] - z) <= 0) return p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]); } return back[3][0]; };
  const [z0, z1] = [R.z0 - O.z, R.z1 - O.z];
  const east = (z: number): number => 1619.6 - O.x + ((z + O.z + 3838) * -0.0456) - 0.3;
  const zs = Array.from({ length: 9 }, (_, i) => z0 + ((z1 - z0) * i) / 8);
  const ring: P2[] = [...zs.map((z): P2 => [inX(z), z]), [east(z1), z1], [east(z0), z0]];
  f.flat(ring, 0.05, true, 0x5a5464);
  f.flat(ring, R.h, false, 0x3a3560);
  const say = (F: Frame, w: number, u: number, paint: (g: Ctx, w: number, h: number, dark: boolean) => void): void => hangCell(k.art, k.art.cell(Math.min(980, Math.round(w * 52)), 190, paint), F, u, 0.05, w, R.h - 0.05, 0.03);
  // the north and the south wall, the inside of the front
  const [NW, SW] = [new Frame((inX(z0) + east(z0)) / 2, z0, 0), new Frame((inX(z1) + east(z1)) / 2, z1, Math.PI)];
  const [nw, sw] = [east(z0) - inX(z0), east(z1) - inX(z1)];
  say(NW, nw, 0, (g, w, h, dark) => {
    fill(g, dark ? '#4a2f78' : '#57457a', 0, 0, w, h);
    for (let i = 0; i < 46; i++) fill(g, 'rgba(0,0,0,0.14)', (i * w) / 46, 0, 2, h);
    for (let j = 0; j < 3; j++) { fill(g, dark ? '#ffcf8a' : '#d8b07a', w * 0.08, h * (0.3 + j * 0.16), w * 0.5, 4); for (let i = 0; i < 34; i++) fill(g, ['#c8553a', '#3f8d6c', '#e3c45a', '#7a96c0', '#9a3f6a'][(i * 3 + j) % 5], w * (0.09 + i * 0.0142), h * (0.19 + j * 0.16), 7, h * 0.11); }
    type(g, 'FUSION BAR', w * 0.78, h * 0.3, w * 0.3, h * 0.16, { font: HEAVY, color: dark ? '#ff8ae0' : '#ffb8ec' });
  });
  say(SW, sw, 0, (g, w, h, dark) => {
    fill(g, dark ? '#2a2f7a' : '#3a4080', 0, 0, w, h);
    for (let i = 0; i < 60; i++) disc(g, 'rgba(255,255,255,0.75)', ((i * 73) % 100) * 0.01 * w, ((i * 41) % 70) * 0.01 * h, 1 + (i % 3) * 0.6);
    g.strokeStyle = dark ? '#ff6ad0' : '#e88ad0';
    g.lineWidth = 5;
    for (const t of [0.4, -0.4, 1.57]) { g.beginPath(); g.ellipse(w * 0.25, h * 0.4, h * 0.34, h * 0.13, t, 0, Math.PI * 2); g.stroke(); }
    disc(g, '#ffffff', w * 0.25, h * 0.4, h * 0.13);
    type(g, 'CHECK IN', w * 0.62, h * 0.3, w * 0.36, h * 0.2, { font: HEAVY, color: '#ffffff' });
    for (let i = 0; i < 20; i++) { fill(g, '#cfd6dc', w * (0.44 + i * 0.019), h * 0.5, 2, h * 0.36); fill(g, '#22262c', w * (0.44 + i * 0.019) - 3, h * 0.85, 9, 6); }
  });
  for (const [F, w] of [[NW, nw], [SW, sw]] as const) solid(b, F, -w / 2, w / 2, -0.3, 0, 0, R.h);
  const I = new Frame(DOOR.x - O.x, DOOR.z - O.z, Math.atan2(-DOOR.out[0], -DOOR.out[1]));
  for (const [u0, u1] of [[-13.6, -DOOR.half], [DOOR.half, 5.8]] as const) box(f, I, u0, u1, 0.05, R.h, 0.3, 0.34, 0x4d466c, false);
  box(f, I, -DOOR.half, DOOR.half, DOOR.h, R.h, 0.3, 0.34, 0x4d466c);
  // over the way to the bays
  box(f, new Frame(inX(WAY.z0 - O.z) + 0.1, (WAY.z0 + WAY.z1) / 2 - O.z, Math.PI / 2), -5.2, 5.2, 3.3, R.h, -0.15, 0.05, NIGHT);
  raised(k, new Frame(inX((WAY.z0 + WAY.z1) / 2 - O.z) + 0.18, (WAY.z0 + WAY.z1) / 2 - O.z, Math.PI / 2), words('BAYS', SANS_FONT, 2.4, 0.56), 0, 3.7, 0.02, 0.06, 0x8ae0ff, 0x2a5a8a, k.glow);
  // the bar along the north wall, the desk by the south one
  const bar = NW.at(0, 0);
  box(f, bar, -6.4, 3.4, 0.05, 1.08, 1.7, 2.35, 0x3c2f5c);
  box(f, bar, -6.6, 3.6, 1.08, 1.15, 1.6, 2.6, 0x15131c);
  box(k.lamp, bar, -6.4, 3.4, 0.9, 0.95, 2.35, 2.38, MAGENTA, false);
  solid(b, bar, -6.6, 3.6, 1.6, 2.6, 0, 1.16);
  for (let i = 0; i < 6; i++) { const [x, z] = bar.g(-5.6 + i * 1.65, 3.15); k.plain.post(x, z, 0.2, 0.05, 0.08, 0x8a8a92, 12); k.plain.post(x, z, 0.03, 0.08, 0.72, 0x8a8a92, 6); k.plain.post(x, z, 0.19, 0.72, 0.8, 0x7a4ac8, 12); addStool({ x: x + O.x, y: 0.05, z: z + O.z, h: 0.76, yaw: bar.yaw + Math.PI }); }
  const [bx, bz] = bar.g(-1, 3.3);
  shop(b, O, bx + O.x, bz + O.z, 'Fusion Bar', 'wings, a bucket of five, something that glows', 'atomic-golf-bar', 'bar');
  const desk = SW.at(0, 0);
  box(f, desk, -3.2, 2.6, 0.05, 1.05, 1.9, 2.6, 0xd8d2e4);
  box(f, desk, -3.4, 2.8, 1.05, 1.12, 1.8, 2.75, 0x15131c);
  box(k.lamp, desk, -3.2, 2.6, 0.12, 0.18, 2.6, 2.63, VIOLET, false);
  solid(b, desk, -3.4, 2.8, 1.8, 2.75, 0, 1.13);
  const [dx, dz] = desk.g(-0.4, 3.3);
  shop(b, O, dx + O.x, dz + O.z, 'Atomic Golf Shop', 'a glove, a cap, a ball that hums', 'atomic-golf-shop');
  standers(b, 'atomic-golf-staff', [{ x: bar.g(-2.4, 1.1)[0], y: 0.05, z: bar.g(-2.4, 1.1)[1], yaw: bar.yaw, pose: 'talk' }, { x: desk.g(-1, 1.2)[0], y: 0.05, z: desk.g(-1, 1.2)[1], yaw: desk.yaw, pose: 'talk' }, { x: desk.g(-1.5, 4.1)[0], y: 0.05, z: desk.g(-1.5, 4.1)[1], yaw: desk.yaw + Math.PI, pose: 'talk' }, { x: desk.g(-0.7, 4.5)[0], y: 0.05, z: desk.g(-0.7, 4.5)[1], yaw: desk.yaw + 2.6, pose: 'phone' }, { x: bar.g(1.9, 4.6)[0], y: 0.05, z: bar.g(1.9, 4.6)[1], yaw: bar.yaw + 2.4, pose: 'sip' }, { x: bar.g(4.6, 7.2)[0], y: 0.05, z: bar.g(4.6, 7.2)[1], yaw: bar.yaw - 0.9, pose: 'talk' }]);
  for (const [u, v] of [[6.4, 6.2], [2, 8.6]] as const) {
    const [x, z] = bar.g(u - 3, v);
    k.plain.post(x, z, 0.3, 0.05, 0.09, 0x2a2830, 14);
    k.plain.post(x, z, 0.04, 0.09, 1.04, 0x2a2830, 8);
    k.plain.post(x, z, 0.42, 1.04, 1.09, 0xcfc8d8, 18);
    b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, 1.1, true);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + u; const [sx, sz] = [x + Math.cos(a) * 0.95, z + Math.sin(a) * 0.95]; k.plain.post(sx, sz, 0.18, 0.05, 0.08, 0x8a8a92, 10); k.plain.post(sx, sz, 0.03, 0.08, 0.72, 0x8a8a92, 6); k.plain.post(sx, sz, 0.19, 0.72, 0.8, 0x3a62c8, 12); addStool({ x: sx + O.x, y: 0.05, z: sz + O.z, h: 0.76, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }); }
  }
  for (let i = 0; i < 9; i++) { const [x, z] = [inX(z0) + 3 + (i % 3) * 5.4, z0 + 4 + Math.floor(i / 3) * 5.6]; k.glow.post(x, z, 0.3, R.h - 0.6, R.h - 0.42, 0xfff0ff, 14, 0.3); k.plain.post(x, z, 0.02, R.h - 0.42, R.h, 0x222222, 5); }
  b.light(0xd8b0ff, 14, 22, (inX(z0) + east(z0)) / 2, 3.4, (z0 + z1) / 2, 0.8);
  f.mesh(b, washed(b, { roughness: 0.7, vertexColors: true, emissive: 0xd8c0ff }, 0.5));
  yield 'atomic lobby';
}

/** Somebody is always playing: balls that leave the bays, fly and drop, all of them one draw. */
function* balls(b: DistrictBuilder): Generator<string> {
  const N = 12;
  const g = b.res.geometry(new THREE.BufferGeometry());
  const pos = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
  pos.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', pos);
  const dots = new THREE.Points(g, b.res.material(new THREE.PointsMaterial({ color: 0xffffff, size: 0.24, sizeAttenuation: true })));
  dots.frustumCulled = false;
  dots.userData.dynamic = true;
  const from = bays();
  const mix = (n: number): number => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };
  const flight = Array.from({ length: N }, () => ({ turn: -1, x: 0, y: 0, z: 0, tx: 0, tz: 0, top: 0, time: 1 }));
  b.every((_dt, t) => {
    dots.visible = Math.hypot(viewer.cam.x - 1520, viewer.cam.z - O.z) < 260;
    if (!dots.visible) return;
    for (let i = 0; i < N; i++) {
      const [f, every] = [flight[i], 5.5 + mix(i) * 5];
      const clock = t / every + mix(i + 40);
      const turn = Math.floor(clock);
      if (turn !== f.turn) {
        const r = (k: number): number => mix(turn * 31 + i * 7 + k * 101);
        const [x, z] = from[Math.floor(r(1) * from.length)].F.g(0.6, 0);
        const shot = hit(CLUBS[Math.floor(r(2) * 3)], (r(3) - 0.5) * 0.9, 0.35 + r(4) * 0.6);
        const [tx, tz] = onField(shot.out, shot.across);
        Object.assign(f, { turn, x, z, y: Math.floor(r(5) * FLOORS) * FLOOR_M + 0.1, tx: tx - O.x, tz: tz - O.z, top: shot.top * 0.9144, time: shot.time });
      }
      const k = ((clock - turn) * every) / f.time;
      if (k > 1) pos.setXYZ(i, f.tx, 0.09, f.tz);
      else pos.setXYZ(i, f.x + (f.tx - f.x) * k, f.y * (1 - k) + 4 * f.top * k * (1 - k) + 0.09, f.z + (f.tz - f.z) * k);
    }
    pos.needsUpdate = true;
  });
  b.root.add(dots);
  yield 'atomic balls';
}

function* golf(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  yield* field(b);
  yield* floors(b, k);
  yield* shell(b, k);
  // the stems of the tall roof stand where no car goes
  let up = 0;
  for (const [x, z] of [[1611.4, -3767.6], [1613.6, -3775.4], [1614.6, -3783.4], [1614.8, -3791.6], [1599.4, -3767.4], [1600.2, -3776], [1601.8, -3786]] as const) if (!blocked(x, z, 0.8)) { stem(k, b, x - O.x, z - O.z, PORCH_Y, 0.42); up++; }
  if (up < 4) throw new Error(`atomic golf: only ${up} stems under the tall roof`);
  yield* lobby(b, k);
  yield* balls(b);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r);
  return raiseDistrict(tidy, { id: 'hero-atomic-golf', zone: NAME, origin: O, site: SITE, seenFrom: 700, paving: null, estimate: { vertices: 90000, geometryMB: 6, canvasMB: 18 }, pieces: [(b: DistrictBuilder) => golf(b, blocked)] });
}
