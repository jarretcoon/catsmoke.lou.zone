// The North and Central Halls of the Las Vegas Convention Center (`?district=heroConvention`), as they are since the new front opened at the end of
// 2025: the white ribbon comes over Paradise Road from the West Hall (heroWestHall), runs along the North Hall over a storey of glass on white columns,
// rises in one wave over the grand lobby where the two halls meet, and goes on low along the Central Hall. The docks are at the back.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, PAVED_Y, badgeDoors, bollards, curtain, desertBeds, dockWall, dress, every, forecourt, hallLook, hallPanels, lobbyGlass, masts, once, portal, pylon, raiseRibbon, words, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { BEDS, CENTRAL, CENTRAL_Y, EAST, EAST_Y, KERB, LOBBY_0, LOBBY_1, LOOP, MASTS, NORTH, NORTH_1, NORTH_Y, ORIGIN, PAVED, PLAZA_LINE, PORTAL, RIBBON, SIDE_DOORS, STOREY_Y, TREES, backAt, columnsAt, lipAt } from './heroConventionPlan.ts';
import { lid, lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { glowing, Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { HEAVY, SANS, Sheet, fill, type } from './placeKit.ts';
import { clearSolid, local, raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const X = (x: number) => x - ORIGIN.x;
const Z = (z: number) => z - ORIGIN.z;
const O = ORIGIN;

const hallWall = (b: DistrictBuilder) => once(b, 'hall wall', () => hallPanels(b, { base: '#dcdbd6', joint: '#b6b5af', foot: '#a9a69f', night: '#4c4a46', door: true, tall: NORTH_Y }));
const darkBand = (b: DistrictBuilder) => once(b, 'dark band', () => hallPanels(b, { base: '#6d7377', joint: '#5b6165', foot: '#6d7377', night: '#33383b', rib: true, tall: NORTH_Y, lamp: 0.5 }));
const storey = (b: DistrictBuilder) => once(b, 'storey', () => lobbyGlass(b, { fins: true, tall: 6.4 }));
const doorsLook = (b: DistrictBuilder) => once(b, 'doors', () => badgeDoors(b, 4.5));
const white = (b: DistrictBuilder) => once(b, 'columns', () => glowing(b, 0xf0f0ed, 0xe8dfcb, 0.32));

const glassLine = (s0: number, s1: number, step: number): V[] => {
  const n = Math.max(1, Math.round((s1 - s0) / step));
  return Array.from({ length: n + 1 }, (_, i) => RIBBON.at(s0 + ((s1 - s0) * i) / n).g);
};

/** The ribbon of roof, from the bridge to the end of the Central Hall. */
function* roof(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [ceiling, skin, lamps] = [new Faces(O), new Faces(O), new Faces(O)];
  const common = { ribbon: RIBBON, ceiling, skin, lamps, lip: lipAt, back: backAt };
  raiseRibbon({ ...common, s0: 0, s1: NORTH_1, rows: 1, side: 6, lean: 0.7, thick: 1.4, every: 3 });
  yield 'ribbon north';
  // the wave: few, large triangles of sky, in twos and threes near the glass
  raiseRibbon({
    ...common, s0: NORTH_1, s1: LOBBY_1, rows: 5, side: 8.4, sag: 0.5, lean: 0.7, every: 2, hole: 0.62,
    open: (t) => {
      const mid = (t.at[0][0] + t.at[1][0] + t.at[2][0]) / 3;
      return mid > LOBBY_0 + 10 && mid < LOBBY_1 - 16 && ((t.row === 3 && t.n % 3 !== 1) || (t.row === 2 && t.n % 6 === 2));
    },
  });
  yield 'wave';
  raiseRibbon({ ...common, s0: LOBBY_1, s1: RIBBON.length, rows: 2, side: 6, lean: 0.7, thick: 1.1, every: 4 });
  // its end, over the last doors
  const [f, g, h] = [RIBBON.at(RIBBON.length).f, RIBBON.at(RIBBON.length).g, backAt(RIBBON.length)];
  skin.quad(f, [h[0], g[1], h[2]], [h[0], h[1], h[2]], [f[0], f[1] + lipAt(RIBBON.length), f[2]], 0, 6, 0, 1);
  ceiling.deck([[g[0], g[2]], [h[0], h[2]], [h[0], h[2] - 0.6], [g[0], g[2] - 0.6]], g[1], 3, true);
  ceiling.mesh(b, hallLook(b, 'ceiling'), true);
  skin.mesh(b, hallLook(b, 'skin'));
  tint(b, lamps, 'lamp');
  const lip = Array.from({ length: 70 }, (_, i) => RIBBON.at((RIBBON.length * i) / 69).f);
  for (let i = 1; i < lip.length; i++) glow.line(new THREE.Vector3(X(lip[i - 1][0]), lip[i - 1][1], Z(lip[i - 1][2])), new THREE.Vector3(X(lip[i][0]), lip[i][1], Z(lip[i][2])), new THREE.Color(0x8f8a7c));
  yield 'ribbon south';
}

/** The halls: panels on the street sides, docks at the back, roofs. */
function* halls(b: DistrictBuilder): Generator<string> {
  const [panel, dock, glass, doors] = Array.from({ length: 4 }, () => new Faces(O));
  dress(NORTH, 0, NORTH_Y, NORTH_Y, (x, z, nx, nz) => {
    if (nz > 0.3 && x < 1835) return null; // the front along the drive
    return nx > 0.9 && x > 1940 ? dock : panel;
  });
  dress(CENTRAL, 0, CENTRAL_Y, NORTH_Y, (x, z, nx, nz) => {
    if (z < -1920 && x < 1948) return null; // it touches the North Hall
    if (x > 2030 && x < 2040 && z < -1887) return null; // and the lower halls
    if (nz > 0.9 && z < -1672 && z > -1725 && x > 1928) return dock; // the truck yard north of Desert Inn Road
    if (nx > 0.9 && x > 2220) return dock;
    if (nz > 0.9 && Math.abs(z + 1649.9) < 1) return x > 1906 ? panel : null; // the bridge to the South Hall (heroConventionSouth)
    return panel;
  });
  dress(EAST, 0, EAST_Y, NORTH_Y, (x, z, nx) => (nx < -0.9 ? null : nx > 0.9 ? dock : panel));
  yield 'walls';
  // over the front's glass the North Hall's wall shows where the ribbon is low
  const front: P[] = [NORTH[0], NORTH[1], NORTH[2]];
  panel.band(front.slice(0, 2), STOREY_Y, NORTH_Y, 12, NORTH_Y, { from: STOREY_Y / NORTH_Y });
  const roofs = std(b, { color: 0xe9e8e3, roughness: 0.9 });
  lid(b, local(NORTH, O), NORTH_Y, roofs);
  yield 'north roof';
  lid(b, local(CENTRAL, O), CENTRAL_Y, roofs);
  lid(b, local(EAST, O), EAST_Y, roofs);
  yield 'roofs';

  // the ground floor along the drive: glass and rows of doors under the storey above
  const [a, c, e] = front;
  const cut = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (const [p, q, t0, t1, kind] of [[a, c, 0, 0.4, 'glass'], [a, c, 0.4, 0.78, 'doors'], [a, c, 0.78, 1, 'glass'], [c, e, 0, 0.18, 'glass'], [c, e, 0.18, 0.46, 'doors'], [c, e, 0.46, 0.66, 'glass'], [c, e, 0.66, 0.94, 'doors'], [c, e, 0.94, 1, 'glass']] as const) {
    const line = [cut(p, q, t0), cut(p, q, t1)];
    if (kind === 'doors') {
      doors.band(line, 0, 4.5, 12, 4.5, { whole: true });
      glass.band(line, 4.5, STOREY_Y, 12, 6.4, {});
    } else glass.band(line, 0, STOREY_Y, 12, 6.4, { whole: true });
  }
  // the storey over the walk: glass below, a dark band above it that goes up to the ribbon
  const line = glassLine(0, LOBBY_0, 6);
  const at: P[] = line.map((p) => [p[0], p[2]]);
  const mid = (i: number): number => Math.max(STOREY_Y + 0.5, Math.min(12, line[i][1] - 0.2));
  const [skin, dark] = [new Faces(O), new Faces(O)];
  skin.band(at, STOREY_Y, STOREY_Y + 0.5, 1.6, 0.5, {});
  glass.band(at, STOREY_Y + 0.5, mid, 12, 6.4, {});
  dark.band(at, mid, (i) => line[i][1] + 0.1, 12, NORTH_Y, {});
  const soffit = new Faces(O);
  soffit.deck([...at, [1776, -1922], [1692.6, -1922], [1640, -1961.8]], STOREY_Y, 3, true);
  tint(b, soffit, 'soffit');
  glass.mesh(b, storey(b));
  dark.mesh(b, darkBand(b));
  yield 'storey';

  // round white columns, and pairs of leaning ones between them
  const [round, lean] = [new Pile(), new Pile()];
  const posts = columnsAt();
  for (const [i, [x, z]] of posts.entries()) {
    round.add(new THREE.CylinderGeometry(0.42, 0.42, STOREY_Y, 16, 1, true), X(x), STOREY_Y / 2, Z(z));
    b.collider(X(x) - 0.4, X(x) + 0.4, Z(z) - 0.4, Z(z) + 0.4, 0, STOREY_Y, true);
    const next = posts[i + 1];
    if (!next || i % 3 !== 1) continue;
    const p = (t: number): THREE.Vector3 => new THREE.Vector3(X(x + (next[0] - x) * t), 0, Z(z + (next[1] - z) * t));
    for (const [t0, t1] of [[0.06, 0.48], [0.94, 0.52]]) lean.bar(p(t0).setY(0.2), p(t1).setY(STOREY_Y), 0.26, 8);
  }
  tint(b, round, 'white');
  tint(b, lean, 'white');
  skin.mesh(b, hallLook(b, 'skin'));
  panel.mesh(b, hallWall(b));
  dock.mesh(b, once(b, 'docks', () => dockWall(b, { base: '#dcdbd6', joint: '#b6b5af', tall: NORTH_Y })));
  doors.mesh(b, doorsLook(b), false);
  yield 'columns';
  clearSolid(b, NORTH, O, 0, NORTH_Y, [], 8);
  yield 'solid north';
  clearSolid(b, CENTRAL, O, 0, CENTRAL_Y, [], 8);
  clearSolid(b, EAST, O, 0, EAST_Y, [], 8);
  clearSolid(b, [...at, [1776, -1922], [1692.6, -1922], [1640, -1961.8]], O, STOREY_Y, NORTH_Y, [], 4);
  b.building(X(1793), Z(-2000), 307, 150, '#e6e6e2', 'Convention Center North Hall');
  b.building(X(1945), Z(-1780), 230, 215, '#e6e6e2', 'Convention Center Central Hall');
  yield 'solid';
}

/** The grand lobby behind its glass, the low lobby of the Central Hall, and the doors of both. */
function* lobby(b: DistrictBuilder): Generator<string> {
  const pane = new Faces(O);
  const frame = new Pile();
  const line = glassLine(LOBBY_0, RIBBON.length, 3);
  const topAt = (x: number, z: number): number => {
    let [d, y] = [Infinity, 9];
    for (const p of line) {
      const q = (p[0] - x) ** 2 + (p[2] - z) ** 2;
      if (q < d) [d, y] = [q, p[1]];
    }
    return y;
  };
  curtain(O, pane, frame, line.map((p): P => [p[0], p[2]]), 0, topAt, { gap: 2.2, rise: 4.1, deep: 0.22 });
  tint(b, frame, 'steel');
  const g = pane.mesh(b, hallLook(b, 'pane'), false);
  if (g) g.renderOrder = 2;
  yield 'glass';

  // inside: the halls' white walls with a gallery and wide openings, a pale floor, the ceiling going on in
  const paint = (dark: boolean) => (c: Ctx): void => {
    const [w, h] = [1024, 256];
    const wash = c.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, dark ? '#f2efe6' : '#cdd5d5');
    wash.addColorStop(1, dark ? '#c9c4b6' : '#8d9896');
    c.fillStyle = wash;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const x = 40 + i * 170;
      fill(c, dark ? '#59605f' : '#38484b', x, h - 92, 110, 92);
      fill(c, dark ? '#fff8e4' : '#b8c6c6', x + 6, h - 86, 98, 5);
      type(c, ['NORTH HALL', 'N1', 'GRAND LOBBY', 'CENTRAL HALL', 'C1', 'C2'][i], x + 55, h - 102, 104, 12, { color: '#2b3a40' });
    }
    fill(c, dark ? '#6f716c' : '#4f5c5e', 0, h - 168, w, 42);
    fill(c, dark ? '#ffffff' : '#e3e8e7', 0, h - 126, w, 6);
    for (let i = 0; i < 30; i++) {
      c.fillStyle = ['#2c343a', '#41363a', '#223038'][i % 3];
      const x = ((i * 263) % 1000) + 8;
      for (const y of [h - 146, h - 20]) {
        c.fillRect(x + (y > 200 ? 13 : 0), y, 5, 20);
        c.beginPath();
        c.arc(x + 2.5 + (y > 200 ? 13 : 0), y - 3, 3, 0, Math.PI * 2);
        c.fill();
      }
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, 1024, 256, paint(d)));
  const inner = lit(b, { map: day, emissiveMap: night, roughness: 0.8 }, 0.24, 0.85);
  const [wall, floor, ceiling] = [new Faces(O), new Faces(O), new Faces(O)];
  // (the walls behind the glass are the halls' own; these pictures hang just in front of them)
  const deep = every([[1776, -1921.4], [1833.9, -1921.4], [1833.9, -1870.4], [1827.2, -1870.4], [1827.2, -1828]], 6.4).map((e): P => [e.x, e.z]);
  const rim = (i: number): number => 10.2 + 3.4 * Math.min(1, (deep.length - 1 - i) / 6) + 2.4 * Math.sin((Math.PI * i) / (deep.length - 1));
  wall.band(deep, 0, rim, 80, 17, { flip: false });
  const low: P[] = [[1827.2, -1828], [1827.2, -1750.9], [1813.6, -1750.9], [1813.4, -1700.5]];
  wall.band(low, 0, 9.1, 80, 17, { flip: false });
  wall.mesh(b, inner, false);
  const inside: P[] = [...line.map((p): P => [p[0], p[2]]), [1814, -1660], [1814, -1750], [1827.7, -1750], [1827.7, -1870], [1834, -1870], [1834, -1921.6]];
  floor.deck(inside.filter(([, z], i) => i < line.length || z !== 0), 0.03, 6);
  tint(b, floor, 'floor');
  const hump = deep.map((_, i): V => RIBBON.at(LOBBY_0 + ((LOBBY_1 - LOBBY_0) * i) / (deep.length - 1)).g);
  ceiling.sheet([hump, deep.map((p, i): V => [p[0], rim(i), p[1]])], 6, 6);
  ceiling.mesh(b, hallLook(b, 'ceiling'), true);
  yield 'inside';

  led(b, {
    w: 21, h: 9, px: 16, hold: 7,
    pages: [
      { move: 'drift', change: 'wipe', paint: (c, w, h) => welcome(c, w, h) },
      { move: 'rays', change: 'push', paint: (c, w, h) => {
        fill(c, '#0b7f8c', 0, 0, w, h);
        type(c, 'BADGE PICKUP', w * 0.5, h * 0.36, w * 0.8, h * 0.28, { font: HEAVY });
        type(c, 'GRAND LOBBY • NORTH HALL • CENTRAL HALL', w * 0.5, h * 0.68, w * 0.86, h * 0.12, { font: SANS, color: '#d6f4f2' });
      } },
    ],
  }).face(X(1801), 9.2, Z(-1911), -0.62);
  // the wide board in the dark band over the drive
  led(b, {
    w: 30, h: 3.5, px: 20, hold: 6,
    pages: [
      { move: 'rays', change: 'push', paint: (c, w, h) => {
        fill(c, '#101b3c', 0, 0, w, h);
        type(c, 'WELCOME TO THE LAS VEGAS CONVENTION CENTER', w / 2, h / 2, w * 0.94, h * 0.5, { font: HEAVY, color: '#ffffff' });
      } },
      { move: 'flow', change: 'wipe', paint: (c, w, h) => {
        fill(c, '#8a1f6a', 0, 0, w, h);
        type(c, '← WEST HALL     GRAND LOBBY →', w / 2, h / 2, w * 0.9, h * 0.56, { font: HEAVY, color: '#ffe9a8' });
      } },
    ],
  }).face(X(1734), 14.3, Z(-1917.45), 0);

  const [skin, doors, under] = [new Faces(O), new Faces(O), new Faces(O)];
  portal(skin, doors, under, PORTAL);
  const boxes: { at: P; ux: number; uz: number; half: number; deep: number; y: number }[] = [PORTAL];
  for (const d of SIDE_DOORS) {
    const [p, q] = [RIBBON.at(d.s - 1).g, RIBBON.at(d.s + 1).g];
    const l = Math.hypot(q[0] - p[0], q[2] - p[2]);
    const box = { at: [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2] as P, ux: (q[0] - p[0]) / l, uz: (q[2] - p[2]) / l, half: d.half, deep: 3, y: 4.6 };
    portal(skin, doors, under, box);
    boxes.push(box);
  }
  skin.mesh(b, hallLook(b, 'skin'));
  doors.mesh(b, doorsLook(b), false);
  tint(b, under, 'under');
  for (const p of boxes) {
    for (const s of [-1, 1]) {
      const [cx, cz] = [X(p.at[0] + p.ux * s * (p.half - 0.5) - (p.uz * p.deep) / 2), Z(p.at[1] + p.uz * s * (p.half - 0.5) + (p.ux * p.deep) / 2)];
      const [rx, rz] = [Math.abs(p.uz) * p.deep * 0.5 + Math.abs(p.ux) * 0.5, Math.abs(p.ux) * p.deep * 0.5 + Math.abs(p.uz) * 0.5];
      b.collider(cx - rx, cx + rx, cz - rz, cz + rz, 0, p.y - 1.1, true);
    }
  }
  // the glass itself is solid: a row of thin boxes along it
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    b.collider(X(Math.min(p[0], q[0])) - 0.1, X(Math.max(p[0], q[0])) + 0.1, Z(Math.min(p[2], q[2])) - 0.1, Z(Math.max(p[2], q[2])) + 0.1, 0, Math.min(p[1], q[1]), true);
  }
  yield 'doors';
}

function welcome(c: Ctx, w: number, h: number): void {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0f7f86');
  sky.addColorStop(0.62, '#44b7ad');
  sky.addColorStop(1, '#e9b469');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  let x = 0;
  for (let i = 0; x < w; i++) {
    const [bw, bh] = [w * (0.035 + ((i * 7) % 5) * 0.012), h * (0.14 + ((i * 13) % 7) * 0.04)];
    fill(c, ['#2a3a44', '#46343e', '#33443f'][i % 3], x, h - bh, bw, bh);
    for (let y = h - bh + 3; y < h - 3; y += 5) for (let u = x + 2; u < x + bw - 2; u += 4) if ((u * 7 + y * 3) % 4 < 2) fill(c, '#ffd98a', u, y, 2, 2);
    x += bw + w * 0.006;
  }
  type(c, 'WELCOME', w / 2, h * 0.3, w * 0.86, h * 0.42, { font: HEAVY, color: '#ffffff' });
}

/** What stands in front: the names, the Loop's station, bollards, masts, trees, benches, people. */
function* front(b: DistrictBuilder, glow: Glow): Generator<string> {
  const paved = new Faces(O);
  paved.deck(PAVED, PAVED_Y, 4);
  paved.mesh(b, forecourt(b), false);
  const signs = new Sheet(b, 1024, false);
  const [nx, nz] = [-PORTAL.uz, PORTAL.ux];
  const out = PORTAL.deep - 0.4;
  words(signs, O, 'LAS VEGAS CONVENTION CENTER', [PORTAL.at[0] + nx * out, PORTAL.y + 0.12, PORTAL.at[1] + nz * out], PORTAL.ux, PORTAL.uz, 1.46, { px: 74 });
  // the shows of the season on the glass of the storey, and on the wall that looks to Paradise Road
  const shows = ['#0b3f8f|CES|JANUARY', '#c8551b|WORLD OF CONCRETE|JANUARY', '#14202b|NAB SHOW|APRIL', '#6b1e7a|SEMA|NOVEMBER'].map((t) => {
    const [color, name, when] = t.split('|');
    return signs.cell(250, 380, (g, w, h) => {
      fill(g, color, 0, 0, w, h);
      fill(g, 'rgba(255,255,255,0.12)', 0, h * 0.62, w, h * 0.38);
      const parts = name.split(' OF ');
      for (const [i, p] of parts.entries()) type(g, i ? `OF ${p}` : p, w / 2, h * (parts.length > 1 ? 0.3 + i * 0.16 : 0.36), w * 0.84, h * 0.2, { font: HEAVY });
      type(g, when, w / 2, h * 0.74, w * 0.7, h * 0.07, { font: SANS, color: '#ffe7b0' });
      type(g, 'LAS VEGAS CONVENTION CENTER', w / 2, h * 0.86, w * 0.86, h * 0.05, { font: SANS });
    });
  });
  yield 'paving';
  const side = (z: number): V => [X(1640.3) - 0.9, 0, Z(z)];
  for (const [i, z] of [-1990, -2010, -2030, -2050].entries()) {
    const [p, q] = [side(z - 3.6), side(z + 3.6)];
    signs.quad(shows[i], [p[0], 13.6, p[2]], [q[0], 13.6, q[2]], [q[0], 2.8, q[2]], [p[0], 2.8, p[2]]);
  }
  pylon(b, signs, O, [1786.6, -1794], -Math.PI / 2, ['↑  Grand Lobby', '↑  North Hall', '→  South Hall', '←  Vegas Loop']);

  // the Loop's station: a dark roof on posts over the stairs, a white wall with its name, shutters down between shows
  const [white1, dark, glassy] = [new Faces(O), new Faces(O), new Faces(O)];
  dark.deck(LOOP, 5.1, 3);
  dark.deck(LOOP, 4.6, 3, true);
  dark.band([...LOOP, LOOP[0]], 4.6, 5.1, 2, 0.5, { flip: false });
  dark.band([...LOOP, LOOP[0]], 4.6, 5.1, 2, 0.5, { flip: true });
  const c = LOOP.reduce<P>((a, p) => [a[0] + p[0] / LOOP.length, a[1] + p[1] / LOOP.length], [0, 0]);
  const inn = LOOP.map(([x, z]): P => [x + (c[0] - x) * 0.24, z + (c[1] - z) * 0.24]);
  for (let i = 0; i < inn.length; i++) {
    const [p, q] = [inn[i], inn[(i + 1) % inn.length]];
    const f = i === 0 || i === 3 ? white1 : glassy;
    f.band([p, q], 0, 4.6, i === 0 || i === 3 ? 1.6 : 6, 4.6, { flip: false });
    f.band([p, q], 0, 4.6, i === 0 || i === 3 ? 1.6 : 6, 4.6, { flip: true });
  }
  const shutter = picture(b, 256, 192, (g) => {
    fill(g, '#5b6468', 0, 0, 256, 192);
    for (let y = 0; y < 192; y += 8) fill(g, y % 16 ? '#69737a' : '#4a5256', 0, y, 256, 6);
    fill(g, '#eef2f3', 38, 74, 180, 44);
    type(g, 'CLOSED BETWEEN SHOWS', 128, 88, 168, 14, { color: '#1d262b' });
    type(g, 'RIDES START ON SHOW DAYS', 128, 106, 168, 11, { color: '#1d262b' });
  });
  glassy.mesh(b, std(b, { map: shutter, roughness: 0.6, metalness: 0.3 }), true);
  tint(b, dark, 0x3a3f42);
  white1.mesh(b, hallLook(b, 'skin'), true);
  for (const [x, z] of LOOP) {
    const [px, pz] = [x + (c[0] - x) * 0.08, z + (c[1] - z) * 0.08];
    b.collider(X(px) - 0.14, X(px) + 0.14, Z(pz) - 0.14, Z(pz) + 0.14, 0, 4.6, true);
  }
  const posts = new Pile();
  for (const [x, z] of LOOP) posts.add(new THREE.CylinderGeometry(0.12, 0.12, 4.6, 8), X(x + (c[0] - x) * 0.08), 2.3, Z(z + (c[1] - z) * 0.08));
  tint(b, posts, 'steel');
  // its name on the wall that looks to the drive
  const loop = signs.cell(420, 150, (g, w, h) => {
    fill(g, '#f3f3f1', 0, 0, w, h);
    type(g, 'VEGAS LOOP', w / 2, h * 0.36, w * 0.8, h * 0.4, { font: SANS, color: '#2b3438' });
    type(g, 'LVCC CENTRAL UNDERGROUND STATION', w / 2, h * 0.72, w * 0.84, h * 0.15, { font: SANS, color: '#2b3438' });
  });
  const [p, q] = [inn[1], inn[2]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  const [mx, mz] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  // seen from the west: the reader's right is south
  const s = uz > 0 ? 1 : -1;
  const at = (k: number, y: number): V => [X(mx + ux * s * k - uz * s * 0.1), y, Z(mz + uz * s * k + ux * s * 0.1)];
  signs.quad(loop, at(-2.8, 4.5), at(2.8, 4.5), at(2.8, 2.6), at(-2.8, 2.6));
  yield* signs.build(0.3, 1.15, { alphaTest: 0.5, roughness: 0.5 });
  yield 'names';

  bollards(b, O, [...every(KERB, 2.2), ...every(PLAZA_LINE, 2.6)].map((e): P => [e.x, e.z]));
  masts(b, O, MASTS, 7.6);
  for (const [x, z] of MASTS) glow.point(X(x), 6.8, Z(z), new THREE.Color(0xfff0d8));
  yield 'posts';
  desertBeds(b, O, BEDS.filter((e) => e[2] > 0), 0xc99a86);
  const leaves = new Foliage();
  for (const [i, [x, z]] of TREES.entries()) {
    leaves.broadleaf(X(x), 0, Z(z), 4.6 + (i % 3) * 0.6, i * 7 + 5);
    b.collider(X(x) - 0.16, X(x) + 0.16, Z(z) - 0.16, Z(z) + 0.16, 0, 3, true);
  }
  const trees = leaves.mesh(foliageMaterial(b));
  if (trees) b.root.add(trees);
  const benches = new Pile();
  for (const [x, z] of [[1806, -1800], [1789.6, -1770], [1790.4, -1728], [1790.6, -1706]]) {
    benches.add(new THREE.BoxGeometry(0.55, 0.12, 2), X(x), 0.45, Z(z));
    for (const k of [-0.75, 0.75]) benches.add(new THREE.BoxGeometry(0.5, 0.42, 0.16), X(x), 0.21, Z(z + k));
    for (const k of [-0.5, 0.5]) b.seat({ kind: 'bench', x: X(x), y: 0, z: Z(z + k), h: 0.5, yaw: -Math.PI / 2, furniture: true });
    b.collider(X(x) - 0.27, X(x) + 0.27, Z(z) - 1, Z(z) + 1, 0, 0.5, true);
  }
  tint(b, benches, 0xe7e5df);
  const poses = ['free', 'phone', 'pockets', 'talk', 'sip'] as const;
  standers(b, 'lobby-front', ([[1788.4, -1890.6, -2.2], [1789.6, -1889.6, 0.8], [1786.4, -1889, -2], [1799.6, -1864.4, -2], [1800.8, -1862.6, -2.3], [1799, -1861.4, 0.4], [1806.8, -1846, -1.6], [1804, -1812, -1.4], [1791, -1801, 0.4], [1792, -1800, -2.4], [1728, -1919.6, 0.2], [1729.4, -1919.8, -1.2], [1752, -1919.6, 0.3], [1700, -1919.4, -0.4], [1791, -1717, -1.5]] as const).map(([x, z, yaw], i) => ({ x: X(x), y: 0, z: Z(z), yaw, pose: poses[i % 5] })));
  yield 'front';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-convention',
    zone: 'Las Vegas Convention Center',
    origin: ORIGIN,
    site: { x0: 1638, x1: 2226, z0: -2092, z1: -1648 },
    seenFrom: 480,
    paving: null,
    estimate: { vertices: 77000, geometryMB: 2.8, canvasMB: 24 },
    pieces: [roof, halls, lobby, front],
  });
}
