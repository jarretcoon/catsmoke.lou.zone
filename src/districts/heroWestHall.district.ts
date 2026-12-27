// The West Hall of the Las Vegas Convention Center (`?district=heroWestHall`), on Convention Center Drive between the Boulevard and Paradise Road: two
// floors of sea-green glass on white columns under a roof that starts as a point at the corner, sinks over the terrace, rises 150 feet over the drive in
// one wave with triangles of sky in it, and runs on over Paradise Road as a covered walk to the North Hall. The west side has the four fins and the long
// name, the north lobby its own box; the docks are on the east. The halls are for badge holders; the coffee bar at the corner is for everybody.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/conventionCatalogs';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, PAVED_Y, badgeDoors, bollards, curtain, desertBeds, dockWall, endLip, every, forecourt, hallLook, hallPanels, lobbyGlass, masts, once, outward, portal, pylon, raiseRibbon, words, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { ARCADE_Z, ATRIUM_BACK, BEDS, BOLLARD_GAP, BOLLARD_LINES, COFFEE, EDGE, EDGE_WALL, FINS, FIN_LEAN, HALL_Y, LOOP_POSTS, LOOP_ROOFS, LOOP_UNDER, LOOP_Y, LOW, MASTS, NAME_WALL, NORTH_PORTAL, ORIGIN, OUTLINE, PAVED, PORTAL, PYLONS, RIBBON, ROAD_1, TERRACE_Y, TREES, UPPER_Y, WAVE_0, WAVE_1, WEST_DOORS, WING_Y, columnsAt, finLength, finPlace, lipAt } from './heroWestHallPlan.ts';
import { lid, lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { HEAVY, SANS, Sheet, disc, fill, shop, type } from './placeKit.ts';
import { clearSolid, local, raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const X = (x: number) => x - ORIGIN.x;
const Z = (z: number) => z - ORIGIN.z;
const O = ORIGIN;

/** The points of the ribbon's glass line between two places along it. */
const glassLine = (r: typeof RIBBON, s0: number, s1: number, step: number): V[] => {
  const n = Math.max(1, Math.round((s1 - s0) / step));
  return Array.from({ length: n + 1 }, (_, i) => r.at(s0 + ((s1 - s0) * i) / n).g);
};

/** The white roof: the wave and its ribbon along the drive, the edge along the west side, the four fins. */
function* roof(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [ceiling, skin, lamps] = [new Faces(O), new Faces(O), new Faces(O)];
  // (west of the exhibit hall the roof behind it is the wing's, which lies lower)
  const common = { ceiling, skin, lamps, drop: (p: V): number => (p[0] < 1345 ? WING_Y : p[1]) };
  // over the terrace, from the point at the corner
  const inner = (x: number, y: number, z: number): V => [x, y, z];
  const mix = (a: V, c: V, t: number): V => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
  raiseRibbon({ ...common, ribbon: RIBBON, s0: 0, s1: WAVE_0, rows: 4, side: 7, lip: 2.7, lean: 0.9, every: 4, back: (s) => mix(inner(1226, 24, -2002), inner(1290, 22, -2030), s / WAVE_0) });
  yield 'terrace roof';
  // the wave: open triangles in a field that narrows toward the back, as wide as the crest
  const back = (s: number): V => {
    const t = (s - WAVE_0) / (WAVE_1 - WAVE_0);
    const line: readonly (readonly [number, V])[] = [[0, [1290, 22, -2030]], [0.18, [1308, 21, -2064]], [0.36, [1325, 20.3, -2093]], [0.58, [1331, 20.3, -2091]], [0.78, [1350, 20.3, -2048]], [0.92, [1364, 20.3, -2016]], [1, [1388, 15.6, -1972]]];
    const i = Math.max(1, line.findIndex(([u]) => u >= t));
    const [[u0, p], [u1, q]] = [line[i - 1], line[i]];
    return mix(p, q, (t - u0) / (u1 - u0));
  };
  const [from, to] = [RIBBON.mark(3) + 4, RIBBON.mark(6) - 2];
  raiseRibbon({
    ...common, ribbon: RIBBON, s0: WAVE_0, s1: WAVE_1, rows: 7, side: 6.6, sag: 0.5, lip: 2.7, lean: 0.9, back, every: 5,
    open: (t) => {
      const mid = (t.at[0][0] + t.at[1][0] + t.at[2][0]) / 3;
      const squeeze = Math.abs(t.row - 3) * 4;
      return t.row > 0 && t.row < 6 && mid > from + squeeze && mid < to - squeeze;
    },
  });
  yield 'wave';
  raiseRibbon({ ...common, ribbon: RIBBON, s0: WAVE_1, s1: ROAD_1, rows: 1, side: 5, lip: lipAt, lean: 0.9, thick: 1.4, every: 4, back: (s) => {
    const g = RIBBON.at(s).g;
    return [g[0], g[1] + 1.1, -1971.4];
  } });
  raiseRibbon({ ...common, ribbon: EDGE, s0: 0, s1: EDGE_WALL, rows: 1, side: 5, lip: 1.9, lean: 0.4, thick: 1.6, every: 6, back: (s) => {
    const [p, a, c] = [EDGE.at(s).g, EDGE.at(s - 1).g, EDGE.at(s + 1).g];
    const l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1;
    return [p[0] + ((c[2] - a[2]) / l) * 9, Math.max(WING_Y + 0.1, p[1] + 0.6), p[2] - ((c[0] - a[0]) / l) * 9];
  } });
  raiseRibbon({ ...common, ribbon: EDGE, s0: EDGE_WALL, s1: EDGE.length, rows: 3, side: 7, lip: (s) => 1.9 + (0.8 * (s - EDGE_WALL)) / (EDGE.length - EDGE_WALL), lean: 0.6, every: 4, back: (s) => mix(inner(1252, 22, -2044), inner(1226, 24, -2002), (s - EDGE_WALL) / (EDGE.length - EDGE_WALL)) });
  endLip(skin, { ribbon: EDGE, s: 0, lip: 1.9 }, true);
  yield 'ribbon';

  // the shells: the roof folds over the edge and comes down the long faces of the steps, leaning in toward its foot; the end that looks to the corner
  // is glass inside a white rim
  const ends = new Faces(O);
  for (const [k, { top }] of FINS.entries()) {
    const long = finLength(k);
    const foot = UPPER_Y - 0.25;
    // from the roof out over the edge and down: metres out of the wall's line, height
    const bend: [number, number][] = [[-9.5, top], [-2.7, top], [-1.3, top - 0.35], [-0.38, top - 1.25], [0, top - 2.5], [-0.35, top - 4], [-FIN_LEAN, foot]];
    const rim: [number, number][] = [[-9.5, top - 1.25], [-2.8, top - 1.25], [-2, top - 1.5], [-1.45, top - 2], [-1.25, top - 2.7], [-1.65, top - 4.3], [-FIN_LEAN - 1.35, foot]];
    const p = (s: number, [off, y]: readonly [number, number]): V => {
      const [x, z] = finPlace(k, s, off);
      return [x, y, z];
    };
    skin.sheet(bend.map((q) => [p(-0.6, q), p(long * 0.33, q), p(long * 0.67, q), p(long + 0.3, q)]), 3, 3, true);
    for (let i = 1; i < bend.length; i++) {
      skin.quad(p(-0.6, bend[i]), p(-0.6, rim[i]), p(-0.6, rim[i - 1]), p(-0.6, bend[i - 1]), 0.1, 0.9, 0.1, 0.9);
      // the rim's inner side, back to the glass
      skin.quad(p(-0.6, rim[i]), p(0.2, rim[i]), p(0.2, rim[i - 1]), p(-0.6, rim[i - 1]), 0.1, 0.9, 0.1, 0.9);
    }
    const heel: [number, number] = [-9.5, foot];
    const uv = ([off, y]: readonly [number, number]): P => [off / 6, (y - UPPER_Y) / 6.3];
    for (let i = 1; i < rim.length; i++) ends.tri(p(0.2, heel), p(0.2, rim[i - 1]), p(0.2, rim[i]), uv(heel), uv(rim[i - 1]), uv(rim[i]));
    skin.quad(p(-0.6, bend[6]), p(long + 0.3, bend[6]), p(long + 0.3, heel), p(-0.6, heel), 0, 6, 0, 2);
    glow.point(X(FINS[k].at[0]), 6, Z(FINS[k].at[1]), new THREE.Color(0xfff0d8));
  }
  ends.mesh(b, glassFloors(b));
  ceiling.mesh(b, hallLook(b, 'ceiling'), true);
  skin.mesh(b, hallLook(b, 'skin'));
  tint(b, lamps, 'lamp');
  // a line of light along the lip, so the wave still reads from half a mile
  const lip = Array.from({ length: 80 }, (_, i) => RIBBON.at((RIBBON.length * i) / 79).f);
  for (let i = 1; i < lip.length; i++) glow.line(new THREE.Vector3(X(lip[i - 1][0]), lip[i - 1][1], Z(lip[i - 1][2])), new THREE.Vector3(X(lip[i][0]), lip[i][1], Z(lip[i][2])), new THREE.Color(0x8f8a7c));
  yield 'fins';
}

const hallWall = (b: DistrictBuilder) => once(b, 'hall wall', () => hallPanels(b, { base: '#d4d5d2', joint: '#aeb1b0', foot: '#a3a5a4', night: '#4a4a48', door: true, tall: HALL_Y }));
const greyWall = (b: DistrictBuilder) => once(b, 'grey wall', () => hallPanels(b, { base: '#8f979a', joint: '#7d8588', foot: '#767d80', night: '#5d6365', rib: true, tall: WING_Y, lamp: 0.85 }));
const glassFloors = (b: DistrictBuilder) => once(b, 'glass floors', () => lobbyGlass(b, { fins: true, tall: 6.3 }));
const doorsLook = (b: DistrictBuilder) => once(b, 'doors', () => badgeDoors(b, 4.5));

/** One sheet for every painted board and letter of the place; the last piece paints it. */
const sheets = new WeakMap<DistrictBuilder, Sheet>();
function boards(b: DistrictBuilder): Sheet {
  let s = sheets.get(b);
  if (!s) sheets.set(b, (s = new Sheet(b, 1024, false)));
  return s;
}

/** The building under the roof: the exhibit hall, the wing along the west side, the two glass floors of the lobby on their columns. */
function* body(b: DistrictBuilder): Generator<string> {
  const out = OUTLINE;
  const [panel, grey, glass, doors, skin, dock] = Array.from({ length: 6 }, () => new Faces(O));
  // the exhibit hall
  const valley: P[] = [[1382.09, -1971.6], [1375.93, -1988.91], [1346, -2075], [1270.02, -2310.8]];
  const hall: P[] = [out[38], out[39], out[40], out[41], out[42], out[43], out[44], ...valley];
  panel.band([out[37], out[38], out[39], out[40], out[41]], 0, HALL_Y, 12, HALL_Y, { flip: true, whole: true });
  dock.band([out[41], out[42]], 0, HALL_Y, 12, HALL_Y, { flip: true, whole: true });
  panel.band([out[42], out[43], out[44]], 0, HALL_Y, 12, HALL_Y, { flip: true, whole: true });
  panel.band([out[44], out[45]], 6, HALL_Y, 12, HALL_Y, { flip: true, from: 6 / HALL_Y });
  panel.band(valley, WING_Y - 0.5, HALL_Y, 12, HALL_Y, { flip: true });
  lid(b, local(hall, O), HALL_Y - 0.3, std(b, { color: 0xe9e8e3, roughness: 0.9 }));
  yield 'hall';

  // the wing: the grey ribbed wall with the name, the rounded north lobby in glass
  const cut: P = [1312.2, -2180]; // (in two, each short enough to be joined with what stands near it: joinPieces.ts)
  const wings: P[][] = [[...out.slice(25, 38), valley[3], cut], [[1214, -1990], ...out.slice(20, 26), cut, valley[2], [1327, -2093], [1290, -2030], [1268.92, -1990.27]]];
  const roofY = (x: number, z: number): number => {
    let best = Infinity;
    let y: number = WING_Y;
    for (let s = 0; s <= EDGE.length; s += 4) {
      const { g } = EDGE.at(s);
      const d = (g[0] - x) ** 2 + (g[2] - z) ** 2;
      if (d < best) [best, y] = [d, g[1]];
    }
    return y;
  };
  const run = (from: number, to: number, f: Faces, foot: number, u: number, v: number, o: { most?: number; from?: number } = {}): void => {
    const line = every(out.slice(from, to + 1), 6).map((p): P => [p.x, p.z]);
    line.push(out[to]);
    f.band(line, foot, (i) => Math.max(foot, Math.min(o.most ?? Infinity, roofY(...line[i]))), u, v, { flip: true, from: o.from });
  };
  run(19, 21, panel, 0, 12, HALL_Y, { most: HALL_Y });
  run(19, 21, panel, HALL_Y, 12, HALL_Y, { from: 0.25 }); // (the panels go on up; the picture's doors stay on the ground)
  // the grey ribbed panel that carries the name hangs in front of it, over the grilles of the air plant
  {
    const [a, c] = [out[20], out[21]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const at = (s: number, off: number): P => [a[0] + ((c[0] - a[0]) * s + (c[1] - a[1]) * off) / l, a[1] + ((c[1] - a[1]) * s - (c[0] - a[0]) * off) / l];
    const ring: P[] = [at(NAME_WALL.from, 0), at(NAME_WALL.from, 1.4), at(NAME_WALL.to, 1.4), at(NAME_WALL.to, 0)];
    grey.band(ring, NAME_WALL.y0, NAME_WALL.y1, 12, WING_Y, { flip: true });
    grey.deck(ring, NAME_WALL.y1, 4);
    grey.deck(ring, NAME_WALL.y0, 4, true);
    const louvres = boards(b).cell(256, 128, (g, w, h) => {
      fill(g, '#1a1e20', 0, 0, w, h);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = '#4b5356';
        g.beginPath();
        g.moveTo(i * 85 + 8, h);
        g.lineTo(i * 85 + 60, 6);
        g.lineTo(i * 85 + 78, 6);
        g.lineTo(i * 85 + 26, h);
        g.fill();
        fill(g, '#ffe2ac', i * 85 + 30, 10, 14, 8);
      }
    });
    const [s0, s1] = [NAME_WALL.from + 6, NAME_WALL.to - 3];
    const n = Math.round((s1 - s0) / 6);
    for (let i = 0; i < n; i++) {
      // (its outside is on the left of who walks along it)
      const [p, q] = [at(s0 + ((s1 - s0) * (i + 1)) / n, 0.12), at(s0 + ((s1 - s0) * i) / n, 0.12)];
      const v = ([x, z]: P, y: number): V => [X(x), y, Z(z)];
      boards(b).quad(louvres, v(p, NAME_WALL.y0), v(q, NAME_WALL.y0), v(q, 0), v(p, 0));
    }
  }
  run(21, 26, glass, 0, 12, 6.3);
  run(26, 36, glass, 0, 12, 6.3);
  panel.band([out[36], out[37]], 0, WING_Y, 12, HALL_Y, { flip: true, whole: true });
  for (const ring of wings) {
    const top = new Faces(O);
    top.deck(ring, WING_Y, 8);
    tint(b, top, 0xdcdbd6);
  }
  yield 'wing';

  // the lobby: two floors of glass over an open walk, the terrace on top of them
  const box: P[] = [out[3], out[4], out[5], out[6], out[7], out[8], out[9], out[10], ...FINS.flatMap((_, k) => [finPlace(k, 0, -FIN_LEAN), finPlace(k, finLength(k), -FIN_LEAN)]), out[20], [1262, -2024]];
  glass.band([out[3], out[4], out[7], out[8], out[9], out[10]], UPPER_Y, TERRACE_Y, 12, 6.3, { flip: true, whole: true });
  // its pale fins, one for every second pane
  const fins = new Pile();
  for (const p of every([out[8], out[9]], 1.5, 0.2)) fins.add(new THREE.BoxGeometry(0.09, TERRACE_Y - UPPER_Y, 0.42), X(p.x), (TERRACE_Y + UPPER_Y) / 2, Z(p.z + 0.2));
  for (const p of every([out[9], out[10]], 1.5, 0.75)) fins.add(new THREE.BoxGeometry(0.09, TERRACE_Y - UPPER_Y, 0.42), X(p.x - 0.18), (TERRACE_Y + UPPER_Y) / 2, Z(p.z + 0.1), 0, 1.08);
  tint(b, fins, 'white');
  const soffit = new Faces(O);
  soffit.deck(box, UPPER_Y, 3, true);
  tint(b, soffit, 'soffit');
  skin.deck(box, TERRACE_Y, 3);
  skin.band([out[8], out[9]], UPPER_Y - 0.9, UPPER_Y, 1.6, 0.9, { flip: true });
  // what stands back behind the terrace, up to the roof
  const set = [...glassLine(EDGE, EDGE_WALL, EDGE.length - 0.5, 7), ...glassLine(RIBBON, 0.5, WAVE_0, 7)];
  const line = set.map((p): P => [p[0], p[2]]);
  glass.band(line, TERRACE_Y, (i) => set[i][1], 12, 6.3, {});
  // the ground floor, set back under it
  const low = LOW;
  glass.band(low, 0, UPPER_Y, 12, UPPER_Y, { flip: true, whole: true });
  yield 'lobby floors';

  // the terrace's rail and the leaning struts that carry the roof over it
  const [rail, strut] = [new Pile(), new Pile()];
  for (const p of every([out[8], out[9]], 2.4, 0.4)) rail.add(new THREE.BoxGeometry(0.05, 1.1, 0.05), X(p.x), TERRACE_Y + 0.55, Z(p.z - 0.5));
  rail.add(new THREE.BoxGeometry(59, 0.07, 0.08), X(1215.5), TERRACE_Y + 1.1, Z(-1954.4));
  for (const [i, x] of [1199, 1213, 1227, 1241, 1253].entries()) {
    const z = i < 4 ? -1963 : -1974;
    for (const lean of [-1.7, 1.7]) {
      const [tx, tz] = [x + lean, z + 3.4];
      const s = RIBBON.length * 0 + Math.max(0, tx - 1186.5) * 1.004;
      const at = RIBBON.at(s);
      const v = Math.min(1, Math.max(0, (tz - at.f[2]) / (at.g[2] - at.f[2] || -1)));
      strut.bar(new THREE.Vector3(X(x), TERRACE_Y, Z(z)), new THREE.Vector3(X(tx), RIBBON.under(s, v)[1] + 0.2, Z(tz)), 0.42, 8);
    }
  }
  tint(b, rail, 'steel');
  tint(b, strut, 0x99a09f);
  panel.mesh(b, hallWall(b));
  grey.mesh(b, greyWall(b));
  glass.mesh(b, glassFloors(b));
  doors.mesh(b, doorsLook(b));
  skin.mesh(b, hallLook(b, 'skin'));
  dock.mesh(b, once(b, 'docks', () => dockWall(b, { base: '#d4d5d2', joint: '#aeb1b0', tall: HALL_Y })));
  yield 'walls';

  // solid: the halls from the ground, the glass floors from the walk under them up
  const ground: P[] = [...out.slice(0, 4), ...low, ...out.slice(21)];
  clearSolid(b, ground, O, 0, WING_Y, [], 4);
  yield 'solid ground';
  clearSolid(b, box, O, UPPER_Y, TERRACE_Y, [], 4);
  clearSolid(b, hall, O, WING_Y, HALL_Y, [], 8);
  b.building(X(1390), Z(-2150), 200, 330, '#e6e6e2', 'Convention Center West Hall');
  yield 'solid';
}

/** The atrium behind its glass: the back wall with its galleries, the stairs, the big screen, and the doors in their white box. */
function* atrium(b: DistrictBuilder): Generator<string> {
  const line: P[] = [];
  const tops: V[] = [];
  for (const g of glassLine(RIBBON, WAVE_0, WAVE_1 - 2, 3)) {
    if (g[0] < 1262 || g[2] > -1971.6) continue;
    line.push([g[0], g[2]]);
    tops.push(g);
  }
  line.unshift([1259.9, -1974.6]);
  tops.unshift([1259.9, 24.6, -1974.6]);
  line.push([1382.1, -1971.6]);
  tops.push([1382.1, 14.6, -1971.6]);
  const topAt = (x: number, _z: number): number => {
    let i = 1;
    while (i < tops.length - 1 && tops[i][0] < x) i++;
    const [a, c] = [tops[i - 1], tops[i]];
    return a[1] + (c[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (c[0] - a[0] || 1)));
  };
  const pane = new Faces(O);
  const frame = new Pile();
  curtain(O, pane, frame, line, 0, topAt, { gap: 3, rise: 3.9 });
  tint(b, frame, 'steel');
  const g = pane.mesh(b, hallLook(b, 'pane'), false);
  if (g) g.renderOrder = 2;
  yield 'atrium glass';

  // inside: a pale floor, the galleries of the upper floors along the back, a ceiling that goes on in from the wave
  const [w, h] = [1024, 256];
  const paint = (dark: boolean) => (c: Ctx): void => {
    const wash = c.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, dark ? '#f2efe6' : '#cfd6d5');
    wash.addColorStop(1, dark ? '#c9c4b6' : '#8d9896');
    c.fillStyle = wash;
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 3; j++) {
      const y = h - (j + 1) * 82;
      fill(c, dark ? '#6f716c' : '#4f5c5e', 0, y + 34, w, 48);
      for (let i = 0; i < 26; i++) fill(c, dark ? '#fff8e4' : '#aebcbc', 12 + i * 39.4, y + 38, 22, 4);
      for (let i = 0; i < 40; i++) {
        c.fillStyle = ['#2c343a', '#41363a', '#223038'][(i + j) % 3];
        const x = ((i * 263 + j * 97) % 1000) + 8;
        c.fillRect(x, y + 60, 5, 20);
        c.beginPath();
        c.arc(x + 2.5, y + 57, 3, 0, Math.PI * 2);
        c.fill();
      }
      fill(c, dark ? '#ffffff' : '#e3e8e7', 0, y + 28, w, 7);
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, w, h, paint(d), false));
  const wall = new Faces(O);
  const [ceiling, floor] = [new Faces(O), new Faces(O)];
  // (its top stays under the roof, which comes down on both sides)
  const behind: readonly (readonly [number, number, number])[] = [[1262, -1980, 21], [1268, ATRIUM_BACK, 21], [1286, ATRIUM_BACK, 25], [1304, ATRIUM_BACK, 26], [1344, ATRIUM_BACK, 26], [1360, ATRIUM_BACK, 18.5], [1376, ATRIUM_BACK, 18.5], [1382, -1971.9, 14.4]];
  const headAt = (x: number): number => {
    const i = Math.max(2, Math.min(behind.length - 2, behind.findIndex((q) => q[0] >= x)));
    const [p, q] = [behind[i - 1], behind[i]];
    return p[2] + ((q[2] - p[2]) * (x - p[0])) / (q[0] - p[0] || 1);
  };
  for (let i = 1; i < behind.length; i++) {
    const [[ax, az, ay], [cx, cz, cy]] = [behind[i - 1], behind[i]];
    const [u0, u1] = [(ax - 1262) / 118, (cx - 1262) / 118];
    wall.tri([ax, 0, az], [cx, 0, cz], [cx, cy, cz], [u0, 0], [u1, 0], [u1, cy / 26]);
    wall.tri([ax, 0, az], [cx, cy, cz], [ax, ay, az], [u0, 0], [u1, cy / 26], [u0, ay / 26]);
  }
  wall.mesh(b, lit(b, { map: day, emissiveMap: night, roughness: 0.8 }, 0.22, 0.85), false);
  const over = [tops.slice(1, -1), tops.slice(1, -1).map((p): V => {
    const x = Math.max(1268, Math.min(1376, p[0]));
    return [x, Math.min(headAt(x), p[1] + 1), ATRIUM_BACK];
  })];
  ceiling.sheet(over, 6, 6);
  // and what is open between its west edge and the top of the wall
  const gap: [V, V, V] = [over[0][0], [behind[0][0], behind[0][2], behind[0][1]], [behind[1][0], behind[1][2], behind[1][1]]];
  ceiling.tri(...gap);
  ceiling.tri(gap[0], gap[2], gap[1]);
  tint(b, ceiling, 'soffit');
  floor.deck([...line, [1376, ATRIUM_BACK], [1268, ATRIUM_BACK]], 0.03, 6);
  tint(b, floor, 'floor');
  // the moving stairs on both sides
  const [stair, side] = [new Pile(), new Pile()];
  for (const [x, dir] of [[1290, -1], [1296, -1], [1354, 1], [1360, 1]] as const) {
    for (const [y0, y1, z] of [[0, 8.2, -1997], [8.2, 16.4, -2004]] as const) {
      const [a, c] = [new THREE.Vector3(X(x), y0 + 0.2, Z(z)), new THREE.Vector3(X(x + dir * 15), y1, Z(z))];
      const mid = a.clone().add(c).multiplyScalar(0.5);
      stair.add(new THREE.BoxGeometry(a.distanceTo(c), 0.7, 1.5), mid.x, mid.y, mid.z, 0, 0, Math.atan2(c.y - a.y, c.x - a.x));
      for (const s of [-0.8, 0.8]) side.add(new THREE.BoxGeometry(a.distanceTo(c), 1, 0.08), mid.x, mid.y + 0.7, mid.z + s, 0, 0, Math.atan2(c.y - a.y, c.x - a.x));
    }
  }
  tint(b, stair, 'stair');
  tint(b, side, 'steel');
  yield 'atrium inside';

  // the screen: over 10,000 square feet of it in the real one
  led(b, {
    w: 37, h: 15.4, px: 13, hold: 8,
    pages: [
      { move: 'drift', change: 'wipe', paint: (c, sw, sh) => skyline(c, sw, sh, 'WELCOME', 'TO THE LAS VEGAS CONVENTION CENTER') },
      { move: 'rays', change: 'push', paint: (c, sw, sh) => {
        fill(c, '#0a1f5c', 0, 0, sw, sh);
        for (let i = 0; i < 14; i++) disc(c, ['#1a49c8', '#7a2bd0', '#12a6c8'][i % 3], ((i * 89) % 100) * 0.01 * sw, ((i * 53) % 100) * 0.01 * sh, sh * (0.1 + (i % 4) * 0.05));
        type(c, 'THIS WAY TO', sw * 0.5, sh * 0.32, sw * 0.5, sh * 0.16, { font: SANS, color: '#cfe6ff' });
        type(c, 'WEST HALL', sw * 0.5, sh * 0.6, sw * 0.86, sh * 0.34, { font: HEAVY, color: '#ffffff' });
      } },
    ],
  }).face(X(1328), 13.6, Z(-2009), 0);

  // the box over the doors
  const [skin, doors, under] = [new Faces(O), new Faces(O), new Faces(O)];
  portal(skin, doors, under, { at: [PORTAL.x, PORTAL.z], ux: 1, uz: 0, half: PORTAL.half, deep: PORTAL.deep, y: PORTAL.y });
  portal(skin, doors, under, { at: [1232, -1959.8], ux: 1, uz: 0, half: 6, deep: 2.6, y: 4.6 });
  portal(skin, doors, under, { at: WEST_DOORS.at, ux: WEST_DOORS.ux, uz: WEST_DOORS.uz, half: 5, deep: 3.4, y: 4.6 });
  const [dx, dz] = [1297.19 - 1271.35, -2193.46 + 2258.83];
  const dl = Math.hypot(dx, dz);
  portal(skin, doors, under, { at: NORTH_PORTAL.at, ux: dx / dl, uz: dz / dl, half: NORTH_PORTAL.half, deep: NORTH_PORTAL.deep, y: NORTH_PORTAL.y });
  skin.mesh(b, hallLook(b, 'skin'));
  doors.mesh(b, doorsLook(b), false);
  tint(b, under, 'under');
  for (const [px, pz, ux, uz, half, deep, y] of [[PORTAL.x, PORTAL.z, 1, 0, PORTAL.half, PORTAL.deep, PORTAL.y], [1232, -1959.8, 1, 0, 6, 2.6, 4.6], [...WEST_DOORS.at, WEST_DOORS.ux, WEST_DOORS.uz, 5, 3.4, 4.6], [...NORTH_PORTAL.at, dx / dl, dz / dl, NORTH_PORTAL.half, NORTH_PORTAL.deep, NORTH_PORTAL.y]] as const) {
    for (const s of [-1, 1]) {
      const [cx, cz] = [X(px + ux * s * (half - 0.5) - (uz * deep) / 2), Z(pz + uz * s * (half - 0.5) + (ux * deep) / 2)];
      const r = Math.abs(ux) > 0.9 ? [0.5, deep / 2] : [1.6, 1.6];
      b.collider(cx - r[0], cx + r[0], cz - r[1], cz + r[1], 0, y - 1.1, true);
    }
  }
  yield 'doors';
}

/** Las Vegas at night as the big screens show it: two lines of words over the hotels. */
function skyline(c: Ctx, w: number, h: number, title: string, sub: string): void {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0e5f6c');
  sky.addColorStop(0.6, '#2aa7a4');
  sky.addColorStop(1, '#f2b56a');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  let x = 0;
  for (let i = 0; x < w; i++) {
    const [bw, bh] = [w * (0.03 + ((i * 7) % 5) * 0.012), h * (0.16 + ((i * 13) % 7) * 0.045)];
    fill(c, ['#24333f', '#3a2f3f', '#2c3a34'][i % 3], x, h - bh, bw, bh);
    for (let y = h - bh + 4; y < h - 4; y += 6) for (let u = x + 3; u < x + bw - 3; u += 5) if ((u * 7 + y * 3) % 4 < 2) fill(c, '#ffd98a', u, y, 2, 2);
    x += bw + w * 0.006;
  }
  // the wheel
  c.strokeStyle = '#ff5fa2';
  c.lineWidth = Math.max(1.5, h * 0.018);
  c.beginPath();
  c.arc(w * 0.74, h * 0.62, h * 0.2, 0, Math.PI * 2);
  c.stroke();
  type(c, title, w / 2, h * 0.24, w * 0.8, h * 0.3, { font: HEAVY, color: '#ffffff' });
  type(c, sub, w / 2, h * 0.45, w * 0.7, h * 0.1, { font: SANS, color: '#ffffff' });
}

/** The covered walk: glass and white over white columns along the drive, then over Paradise Road under the monorail. */
function* walk(b: DistrictBuilder): Generator<string> {
  const [glass, skin, doors, white] = [new Faces(O), new Faces(O), new Faces(O), new Pile()];
  const top = glassLine(RIBBON, WAVE_1, ROAD_1, 5);
  const s: P[] = top.map((p) => [p[0], p[2]]);
  const y0 = 5.6;
  glass.band(s, y0 + 0.4, (i) => top[i][1], 12, 6.3, {});
  const n: P[] = s.filter(([x]) => x > 1566).map(([x]) => [x, -1970.3]);
  glass.band(n, y0 + 0.4, (i) => RIBBON.at(RIBBON.length * 0 + WAVE_1 + (n[i][0] - top[0][0])).g[1] + 0.9, 12, 6.3, { flip: true });
  // the floor of it, seen from the walk and from the road
  const strip: P[] = [[top[0][0] - 6, -1971.4], [1640, -1971.4], [1640, -1956.8], [top[0][0], -1956.8]];
  const soffit = new Faces(O);
  soffit.deck(strip, y0, 3, true);
  tint(b, soffit, 'soffit');
  skin.band([[top[0][0] - 6, -1971.4], [top[0][0], -1956.8], [1640, -1956.8]], y0, y0 + 0.5, 1.6, 0.5, {});
  skin.band([[1566, -1971.4], [1640, -1971.4]], y0, y0 + 0.5, 1.6, 0.5, { flip: true });
  // the hall's ground floor behind the columns: glass and rows of doors
  const [w, e] = [OUTLINE[45], OUTLINE[44]];
  const cut = (x: number): P => [x, w[1] + ((e[1] - w[1]) * (x - w[0])) / (e[0] - w[0])];
  for (const [a, c, kind] of [[1382.1, 1406, 'doors'], [1406, 1442, 'glass'], [1442, 1466, 'doors'], [1466, 1502, 'glass'], [1502, 1526, 'doors'], [1526, 1566, 'glass']] as const) {
    if (kind === 'doors') {
      doors.band([cut(a), cut(c)], 0, 4.5, 12, 4.5, { whole: true });
      glass.band([cut(a), cut(c)], 4.5, y0, 12, 6.3, {});
    } else glass.band([cut(a), cut(c)], 0, y0, 12, 6.3, { whole: true });
  }
  for (const [x, z] of columnsAt()) {
    const tall = x > 1300 ? y0 : UPPER_Y;
    white.add(new THREE.CylinderGeometry(0.46, 0.46, tall, 16, 1, true), X(x), tall / 2, Z(z));
    b.collider(X(x) - 0.42, X(x) + 0.42, Z(z) - 0.42, Z(z) + 0.42, 0, tall, true);
  }
  b.collider(X(top[0][0]), X(1640), Z(-1971.4), Z(ARCADE_Z), y0, 8.4, true);
  b.collider(X(top[0][0]), X(1590), Z(-1971.4), Z(ARCADE_Z), 8.4, 11.6, true);
  glass.mesh(b, glassFloors(b));
  skin.mesh(b, hallLook(b, 'skin'));
  doors.mesh(b, doorsLook(b), false);
  tint(b, white, 'white');
  yield 'covered walk';
}

/** The names, the posts that say which way, the coffee bar, and everything that stands along the street. */
function* front(b: DistrictBuilder, glow: Glow): Generator<string> {
  const paved = new Faces(O);
  paved.deck(PAVED, PAVED_Y, 4);
  paved.mesh(b, forecourt(b), false);
  const signs = boards(b);
  words(signs, O, 'LAS VEGAS CONVENTION CENTER WEST HALL', [PORTAL.x, PORTAL.y + 0.12, PORTAL.z + PORTAL.deep - 0.4], 1, 0, 1.45, { px: 64 });
  const [a, c] = [OUTLINE[20], OUTLINE[21]];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const [ux, uz] = [-(c[0] - a[0]) / l, -(c[1] - a[1]) / l]; // the reader stands in the Diamond Lot, looking east
  const k = (NAME_WALL.from + NAME_WALL.to) / 2 / l;
  const mid = [a[0] + (c[0] - a[0]) * k - uz * 1.7, a[1] + (c[1] - a[1]) * k + ux * 1.7];
  words(signs, O, 'LAS VEGAS CONVENTION CENTER', [mid[0], 5.6, mid[1]], ux, uz, 4, { px: 110 });
  const [dx, dz] = [1297.19 - 1271.35, -2193.46 + 2258.83];
  const dl = Math.hypot(dx, dz);
  const [nx, nz] = [-dz / dl, dx / dl];
  words(signs, O, 'WEST HALL NORTH LOBBY', [NORTH_PORTAL.at[0] + nx * (NORTH_PORTAL.deep - 0.4), NORTH_PORTAL.y + 0.1, NORTH_PORTAL.at[1] + nz * (NORTH_PORTAL.deep - 0.4)], dx / dl, dz / dl, 1.3, { px: 70 });
  for (const [i, p] of PYLONS.entries()) pylon(b, signs, O, p.at, p.face, i === 2 ? ['↑  North Lobby', '→  South Lobby', '↓  Diamond Lot'] : ['↑  West Hall', '→  North Hall', '→  Central Hall', '←  Diamond Lot']);

  // the coffee bar: a long counter with its glass case and its board, open to the walk
  const { x, z, half } = COFFEE;
  const [front1, top] = [new Pile(), new Pile()];
  front1.add(new THREE.BoxGeometry(half * 2, 1.02, 0.7), X(x), 0.51, Z(z));
  front1.add(new THREE.BoxGeometry(half * 2 + 0.6, 0.3, 0.2), X(x), 3.35, Z(z - 1.9));
  top.add(new THREE.BoxGeometry(half * 2 + 0.2, 0.06, 0.86), X(x), 1.05, Z(z));
  // the machine, cups, a jar of biscuits
  const steel = new Pile();
  steel.add(new THREE.BoxGeometry(1.1, 0.62, 0.55), X(x + 2), 1.39, Z(z - 0.05));
  steel.add(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 12), X(x + 2.9), 1.33, Z(z));
  for (let i = 0; i < 4; i++) top.add(new THREE.CylinderGeometry(0.045, 0.035, 0.42, 8), X(x - 0.6 + i * 0.13), 1.29, Z(z + 0.1));
  for (const s of [-1, 1]) steel.add(new THREE.BoxGeometry(0.1, 3.4, 0.1), X(x + s * (half + 0.2)), 1.7, Z(z - 1.9));
  const cakes = new Pile();
  for (let i = 0; i < 8; i++) cakes.add(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 10), X(x - 2.9 + (i % 4) * 0.42), 1.16 + Math.floor(i / 4) * 0.22, Z(z));
  tint(b, front1, 'wood');
  tint(b, top, 0xe7e5df);
  tint(b, steel, 0xaeb4b7);
  tint(b, cakes, 0xc98a4a);
  const board = signs.cell(900, 300, (g, w, h) => {
    fill(g, '#1d2a2e', 0, 0, w, h);
    type(g, 'WEST HALL COFFEE BAR', w / 2, 52, w * 0.86, 56, { font: HEAVY, color: '#ffffff' });
    fill(g, '#f0b25a', 40, 96, w - 80, 4);
    for (const [i, t] of ['Latte   6', 'Cold brew   7', 'Tuna melt   12', 'Cinnamon roll   6', 'Side of cream   2', 'Bottled water   5'].entries()) type(g, t, w * (i % 2 ? 0.74 : 0.27), 140 + Math.floor(i / 2) * 54, w * 0.4, 36, { font: SANS, color: '#f6ead2' });
  });
  const q = (px: number, y: number): V => [X(px), y, Z(z - 1.78)];
  signs.quad(board, q(x - half, 3.2), q(x + half, 3.2), q(x + half, 1.85), q(x - half, 1.85));
  b.collider(X(x - half), X(x + half), Z(z - 0.4), Z(z + 0.4), 0, 1.1, true);
  shop(b, O, x, z + 1.7, 'West Hall Coffee Bar', 'a latte, a cinnamon roll, a side of cream', 'lvcc-coffee');
  yield 'names';

  bollards(b, O, BOLLARD_LINES.flatMap((q2) => every(q2, BOLLARD_GAP).map((p): P => [p.x, p.z])));
  yield 'bollards';
  masts(b, O, MASTS);
  for (const [mx, mz] of MASTS) glow.point(X(mx), 8, Z(mz), new THREE.Color(0xfff0d8));
  yield 'posts';
  // gravel beds with desert plants between the bollards and the walls
  desertBeds(b, O, BEDS);
  // the small desert trees of the street front, each in its square of gravel
  const leaves = new Foliage();
  const beds = new Faces(O);
  for (const [i, [tx, tz]] of TREES.entries()) {
    leaves.broadleaf(X(tx), 0, Z(tz), 4.4 + (i % 4) * 0.5, i * 5 + 3);
    beds.deck([[tx - 1, tz - 1], [tx + 1, tz - 1], [tx + 1, tz + 1], [tx - 1, tz + 1]], 0.02, 1);
    b.collider(X(tx) - 0.16, X(tx) + 0.16, Z(tz) - 0.16, Z(tz) + 0.16, 0, 3, true);
  }
  tint(b, beds, 0x9b7c62);
  const trees = leaves.mesh(foliageMaterial(b));
  if (trees) b.root.add(trees);
  // benches between them
  const benches = new Pile();
  for (const bx of [1200, 1214, 1420, 1452, 1484]) {
    const bz = bx < 1300 ? -1945.4 : -1948.8;
    benches.add(new THREE.BoxGeometry(2, 0.12, 0.55), X(bx), 0.45, Z(bz));
    for (const k of [-0.75, 0.75]) benches.add(new THREE.BoxGeometry(0.16, 0.42, 0.5), X(bx + k), 0.21, Z(bz));
    for (const k of [-0.5, 0.5]) b.seat({ kind: 'bench', x: X(bx + k), y: 0, z: Z(bz), h: 0.5, yaw: 0, furniture: true });
  }
  tint(b, benches, 0xe7e5df);
  // people with badges on, waiting for a car or for coffee
  const poses = ['free', 'phone', 'pockets', 'talk', 'sip'] as const;
  standers(b, 'west-drive', ([[1300, -1984.8, 0.2], [1301.4, -1985.4, -2], [1312, -1984.6, 0.4], [1331, -1985, 0], [1332.2, -1984.2, 2.6], [1345, -1985.2, -0.3], [1212.4, -1955.2, Math.PI], [1214, -1954.6, 2.8], [1209, -1959, 0.1], [1238, -1950, 0.6], [1239.3, -1950.6, -1.4], [1404, -1952, 0.3], [1448, -1952.6, -0.4], [1449.2, -1952, 1.9]] as const).map(([sx, sz, yaw], i) => ({ x: X(sx), y: 0, z: Z(sz), yaw, pose: poses[i % 5] })));
  yield 'street front';
}

/** The Vegas Loop's West Station in the Diamond Lot: two dark roofs over the cars' lanes, light strips under them, its name along their edges. It runs on show days. */
function* loop(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [dark, under, blue, pink] = Array.from({ length: 4 }, () => new Faces(O));
  for (const ring of LOOP_ROOFS) {
    dark.deck(ring, LOOP_Y, 3);
    under.deck(ring, LOOP_UNDER, 3, true);
    // light strips across it, a blue and a pink one by turns
    const [p, q, r, s] = ring;
    const l = Math.hypot(r[0] - q[0], r[1] - q[1]);
    for (let i = 1; i * 1.5 < l; i++) {
      const across = (a: P, c: P, d: number): P => [a[0] + ((c[0] - a[0]) * (i * 1.5 + d)) / l, a[1] + ((c[1] - a[1]) * (i * 1.5 + d)) / l];
      (i % 2 ? blue : pink).deck([across(p, s, -0.1), across(q, r, -0.1), across(q, r, 0.1), across(p, s, 0.1)], LOOP_UNDER - 0.02, 3, true);
    }
    dark.band(outward(ring), LOOP_UNDER, LOOP_Y, 2, 0.5, { closed: true });
  }
  tint(b, dark, 0x30363a);
  tint(b, under, 0x2b3135);
  tint(b, blue, 'blueStrip');
  tint(b, pink, 'pinkStrip');
  const [posts, white] = [new Pile(), new Pile()];
  const [ux, uz] = [0.884, 0.467];
  const yaw = Math.atan2(-uz, ux);
  for (const [i, [px, pz]] of LOOP_POSTS.entries()) {
    posts.add(new THREE.CylinderGeometry(0.17, 0.17, LOOP_UNDER, 10), X(px), LOOP_UNDER / 2, Z(pz));
    b.collider(X(px) - 0.18, X(px) + 0.18, Z(pz) - 0.18, Z(pz) + 0.18, 0, LOOP_UNDER, true);
    glow.point(X(px), LOOP_UNDER - 0.3, Z(pz), new THREE.Color(i % 2 ? 0xd88cff : 0x8cdcff));
    if (i === 4) continue;
    const [bx, bz] = [px + ux * 4.7, pz + uz * 4.7];
    white.add(new THREE.BoxGeometry(2.4, 0.42, 0.6), X(bx), 0.21, Z(bz), 0, yaw);
    for (const k of [-0.6, 0.6]) b.seat({ kind: 'bench', x: X(bx + ux * k), y: 0, z: Z(bz + uz * k), h: 0.44, yaw, furniture: true });
  }
  tint(b, posts, 'steel');
  const sheet = boards(b);
  // a white post with the station's name at the island's west end
  const [tx, tz] = [1120.6, -2041.2];
  white.add(new THREE.BoxGeometry(0.4, 3.2, 1.3), X(tx), 1.6, Z(tz), 0, yaw);
  tint(b, white, 0xf0f1ef);
  const cell = sheet.cell(210, 500, (g, w, h) => {
    fill(g, '#c9cdce', 0, 0, w, h); // (the sheet glows as bright as letters do)
    type(g, 'VEGAS', w / 2, 50, w * 0.8, 50, { font: HEAVY, color: '#20282c' });
    type(g, 'LOOP', w / 2, 100, w * 0.8, 50, { font: HEAVY, color: '#20282c' });
    fill(g, '#2f9fd6', 24, 138, w - 48, 6);
    type(g, 'WEST STATION', w / 2, 174, w * 0.84, 26, { font: SANS, color: '#20282c' });
    type(g, 'RIDES START', w / 2, 260, w * 0.7, 20, { font: SANS, color: '#5c676c' });
    type(g, 'ON SHOW DAYS', w / 2, 288, w * 0.76, 20, { font: SANS, color: '#5c676c' });
  });
  for (const s of [-1, 1]) {
    const q = (k: number, y: number): V => [X(tx + ux * 0.21 * s - uz * k * s), y, Z(tz + uz * 0.21 * s + ux * k * s)];
    sheet.quad(cell, q(0.62, 3.1), q(-0.62, 3.1), q(-0.62, 0.15), q(0.62, 0.15));
  }
  const name = sheet.cell(510, 44, (g, w, h) => {
    fill(g, '#30363a', 0, 0, w, h);
    type(g, 'VEGAS LOOP  •  WEST STATION', w / 2, h / 2, w * 0.96, h * 0.86, { font: SANS });
  });
  for (const [p, c] of [[LOOP_ROOFS[0][1], LOOP_ROOFS[0][2]], [LOOP_ROOFS[1][3], LOOP_ROOFS[1][0]]] as const) {
    // along the outer edge of each roof, read from outside
    const l = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const [vx, vz] = [(c[0] - p[0]) / l, (c[1] - p[1]) / l];
    const q = (k: number, y: number): V => [X(p[0] + vx * (l / 2 + k) + vz * 0.06), y, Z(p[1] + vz * (l / 2 + k) - vx * 0.06)];
    sheet.quad(name, q(2.6, LOOP_Y - 0.02), q(-2.6, LOOP_Y - 0.02), q(-2.6, LOOP_UNDER + 0.04), q(2.6, LOOP_UNDER + 0.04));
  }
  yield* sheet.build(0.3, 1.15, { alphaTest: 0.5, roughness: 0.5 });
  yield 'loop station';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-west-hall',
    zone: 'Las Vegas Convention Center West Hall',
    origin: ORIGIN,
    site: { x0: 1108, x1: 1642, z0: -2342, z1: -1941 },
    seenFrom: 500,
    paving: null,
    estimate: { vertices: 77000, geometryMB: 2.8, canvasMB: 25 },
    pieces: [roof, body, atrium, walk, front, loop],
  });
}
