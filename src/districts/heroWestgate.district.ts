// The Westgate Las Vegas (`?district=heroWestgate`), the International of 1969: thirty floors in three wings with hollow faces, white piers between dark
// strips of windows, floodlit at night, the name in yellow over the west side; the podium with its pool deck and tennis courts on the roof; the roof
// over the drive with its boards; and the great sign on Paradise Road, 279 feet of it since a storm took the top. The gold doors in
// the middle of the front open on the lobby (insideWestgate.district.ts); the others are for people with a key card and stay shut. The gift shop beside
// them and the sportsbook's window sell to whoever comes by.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR, FRAME } from '../realMap/westgateFacts.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import '../world/conventionCatalogs';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, PAVED_Y, badgeDoors, desertBeds, dress, every, forecourt, hallPanels, once, outward, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { BAY, BLOCKS, BOOK, COURTS, DECK, GIFTS, HALL, HALL_Y, LEAVES, LINK, NAME, NORTH_FACE, ORIGIN, PIERS, PODIUM, PODIUM_Y, POOL, PORTE, PORTE_UNDER, PORTE_Y, PYLON, REST, ROOMS, ROOMS_Y, SIGN, SOUTH_FACE, SPOTS, STEP_E, STEP_W, STEP_X, STONE, TOWER, UMBRELLAS, WEST_FACE } from './heroWestgatePlan.ts';
import { lid, lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { HEAVY, SANS, Sheet, fill, shop, type } from './placeKit.ts';
import type { Cell } from './placeKit.ts';
import { clearSolid, local, raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { lampGround } from '../world/groundGlow.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const lengthOf = (line: readonly P[]): number => line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
/** The stretch of a line between two lengths along it. */
function between(line: readonly P[], from: number, to: number): P[] {
  const out: P[] = [];
  let run = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, c] = [line[i - 1], line[i]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const at = (s: number): P => [a[0] + ((c[0] - a[0]) * (s - run)) / l, a[1] + ((c[1] - a[1]) * (s - run)) / l];
    if (!out.length && from < run + l) out.push(at(from));
    if (out.length && to <= run + l) {
      out.push(at(to));
      break;
    }
    if (out.length) out.push(c);
    run += l;
  }
  return out;
}
const along = (line: readonly P[], p: P): number => {
  let [best, at, run] = [Infinity, 0, 0];
  for (let i = 1; i < line.length; i++) {
    const [a, c] = [line[i - 1], line[i]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1])) / (l * l)));
    const d = Math.hypot(a[0] + (c[0] - a[0]) * t - p[0], a[1] + (c[1] - a[1]) * t - p[1]);
    if (d < best) [best, at] = [d, run + t * l];
    run += l;
  }
  return at;
};

// ---------------------------------------------------------------- pictures

/** One sheet for every painted board of the place, from the tower's name to the awnings; the last piece paints it. */
const sheets = new WeakMap<DistrictBuilder, { sheet: Sheet; name?: Cell }>();
function boards(b: DistrictBuilder): { sheet: Sheet; name?: Cell } {
  let s = sheets.get(b);
  if (!s) sheets.set(b, (s = { sheet: new Sheet(b, 1024, true) }));
  return s;
}

const FLOOR = (TOWER.rooms - TOWER.foot) / 26;
/** Eight bays by ten floors of rooms: three dark panes to a bay; at night one room in nine has its lamp on behind the curtain. */
function rooms(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const [w, h] = [1024, 512];
  const lamps = Array.from({ length: 80 }, () => [b.rand(), b.rand()]);
  const paint = (dark: boolean) => (g: Ctx): void => {
    fill(g, dark ? '#26282c' : '#dfe1e0', 0, 0, w, h);
    const [bw, fh] = [w / 8, h / 10];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) {
      const [x, y] = [i * bw + bw * 0.13, j * fh];
      const [r, s] = lamps[j * 8 + i];
      for (let k = 0; k < 3; k++) {
        const px = x + k * bw * 0.25;
        fill(g, dark ? (r < 0.11 ? ['#ffd48a', '#ffe7b8', '#f3b765'][k] : '#0b1016') : ['#33424e', '#3d4e5b', '#2b3843', '#445763'][(i * 5 + j * 3 + k) % 4], px, y + 3, bw * 0.225, fh - 8);
        if (!dark && s < 0.5) fill(g, 'rgba(206,214,214,0.5)', px, y + 3, bw * 0.225, (fh - 8) * (0.2 + s));
      }
      fill(g, dark ? '#3a3b3d' : '#aeb3b4', x, y - 2, bw * 0.74, 4);
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, w, h, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.35, metalness: 0.2 }, 0, 0.95);
}

/** A tower's end wall: white panels with a strip of windows near each edge. */
function endWall(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const [w, h] = [256, 1024];
  const paint = (dark: boolean) => (g: Ctx): void => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, dark ? '#8f8f94' : '#f0f0ee');
    wash.addColorStop(1, dark ? '#d8d6d2' : '#e9e9e6');
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += h / 26) fill(g, dark ? 'rgba(0,0,0,0.12)' : 'rgba(120,124,126,0.28)', 0, y, w, 1);
    for (let x = 0; x < w; x += w / 6) fill(g, dark ? 'rgba(0,0,0,0.12)' : 'rgba(120,124,126,0.28)', x, 0, 1, h);
    for (const x of [w * 0.12, w * 0.78]) for (let j = 0; j < 26; j++) {
      fill(g, dark ? ((j * 7 + (x > 99 ? 3 : 0)) % 9 === 0 ? '#ffdca0' : '#10151b') : '#33434f', x, j * (h / 26) + 5, w * 0.1, h / 26 - 11);
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, w, h, paint(d), false));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.7 }, 0, 0.72);
}

/** The white of the piers, washed with light from below at night; its picture runs once from foot to top. */
const wash = (b: DistrictBuilder): THREE.MeshStandardMaterial => {
  const night = picture(b, 4, 128, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 128);
    s.addColorStop(0, '#9a9aa2');
    s.addColorStop(0.5, '#c9c9cc');
    s.addColorStop(1, '#fff8ec');
    g.fillStyle = s;
    g.fillRect(0, 0, 4, 128);
  }, false);
  return lit(b, { color: 0xf3f3f1, emissiveMap: night, roughness: 0.7 }, 0, 0.78);
};

/**
 * What runs round the roofs, eight bays in one picture: the crown's two floors in its upper two thirds, a row of tall dark windows between white frames,
 * lit from inside at night; and the parapet of the lower parts below, small arches under a cornice.
 */
function crowns(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const paint = (dark: boolean) => (g: Ctx): void => {
    fill(g, dark ? '#9d9ca0' : '#f0f0ee', 0, 0, 1024, 192);
    for (let i = 0; i < 16; i++) {
      fill(g, dark ? (i % 5 === 2 ? '#ffd890' : '#4a3a28') : '#3a4854', i * 64 + 7, 30, 50, 58);
      fill(g, dark ? '#c5c3c0' : '#dfe1e0', i * 64 + 31, 30, 3, 58);
    }
    fill(g, dark ? '#d9d3c4' : '#c9cccb', 0, 102, 1024, 4);
    fill(g, dark ? '#77767a' : '#d3d5d4', 0, 12, 1024, 4);
    for (let i = 0; i < 32; i++) {
      const x = i * 32;
      g.fillStyle = dark ? '#5a4226' : '#7d858a';
      g.beginPath();
      g.moveTo(x + 6, 180);
      g.lineTo(x + 6, 164);
      g.arc(x + 16, 164, 10, Math.PI, 0);
      g.lineTo(x + 26, 180);
      g.fill();
    }
    fill(g, dark ? '#d9cdb0' : '#d5d7d6', 0, 142, 1024, 4);
  };
  const [day, night] = [false, true].map((d) => picture(b, 1024, 192, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.6 }, 0, 0.76);
}
const CROWN_TALL = (TOWER.crown - TOWER.rooms) * 1.5;
const PARAPET_TALL = (TOWER.parapet - TOWER.rooms) * 3;

/** The podium's wall: cream plaster, tall bronze windows between flat piers, a band at the top. Twelve metres. */
const podiumWall = (b: DistrictBuilder) => once(b, 'podium', () => {
  const paint = (dark: boolean) => (g: Ctx): void => {
    fill(g, dark ? '#5a5146' : '#ece7dc', 0, 0, 512, 384);
    fill(g, dark ? '#8a7a60' : '#d9d2c3', 0, 0, 512, 44);
    fill(g, dark ? '#e6c58a' : '#bdb19c', 0, 44, 512, 5);
    for (let i = 0; i < 4; i++) {
      const x = i * 128 + 18;
      fill(g, dark ? '#2b241b' : '#5b4c3c', x, 84, 92, 236);
      for (let k = 0; k < 3; k++) fill(g, dark ? (((i + k) % 3 === 0) ? '#f0b768' : '#3a2e20') : '#38454c', x + 5 + k * 29, 90, 25, 224);
      fill(g, dark ? '#3d3529' : '#cfc7b6', i * 128 - 4, 49, 8, 335);
    }
    fill(g, dark ? '#3a3227' : '#b6aa97', 0, 352, 512, 32);
  };
  const [day, night] = [false, true].map((d) => picture(b, 512, 384, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.8 }, 0, 0.7);
});

/** The walk at the doors and the floor of the pool deck: sand-coloured slabs. */
const paving = (b: DistrictBuilder) => once(b, 'paving', () => forecourt(b, '#c8b196', '#a7927a'));
/** Every flat roof here is the same tan felt. */
const roofLook = (b: DistrictBuilder) => once(b, 'roof', () => std(b, { color: 0xa88f79, roughness: 0.95 }));

// ---------------------------------------------------------------- the tower

function* tower(b: DistrictBuilder, glow: Glow): Generator<string> {
  const { foot, rooms: top, parapet, crown, head } = TOWER;
  const [glass, end, white, row] = Array.from({ length: 4 }, () => new Faces(O));
  const roofs: { ring: P[]; y: number }[] = [];
  const wSplit = along(WEST_FACE, STEP_W);
  const nSplit = along(NORTH_FACE, STEP_E);
  const sSplit = along(SOUTH_FACE, [STEP_X, -2338.7]);
  const eSplit = along(NORTH_FACE, [STEP_X, -2363.7]);
  const [wLen, sLen, nLen] = [lengthOf(WEST_FACE), lengthOf(SOUTH_FACE), lengthOf(NORTH_FACE)];
  // each long face: rooms in whole bays, a white pier between two bays, and over them the crown or the parapet
  for (const [face, len, parts] of [
    [WEST_FACE, wLen, [[0, wSplit, 'low'], [wSplit, wLen, 'crown']]],
    [SOUTH_FACE, sLen, [[0, sSplit, 'crown'], [sSplit, sLen, 'low']]],
    [NORTH_FACE, nLen, [[0, eSplit, 'low'], [eSplit, nSplit, 'crown'], [nSplit, nLen, 'low']]],
  ] as const) {
    const n = Math.round(len / BAY);
    const bay = len / n;
    glass.band(face, foot, top, bay * 8, FLOOR * 10, {});
    for (const [i, p] of every(face, bay * 0.99999).entries()) {
      const wide = i === 0 || i === n ? 2.1 : 1.6;
      const shift = i === 0 ? 0.5 : i === n ? -0.5 : 0;
      const [cx, cz] = [p.x + p.ux * shift, p.z + p.uz * shift];
      const [nx, nz] = [-p.uz, p.ux];
      const at = (k: number, out: number): P => [cx + p.ux * k + nx * out, cz + p.uz * k + nz * out];
      for (const [q, r] of [[at(-wide / 2, -0.1), at(-wide / 2, 0.75)], [at(-wide / 2, 0.75), at(wide / 2, 0.75)], [at(wide / 2, 0.75), at(wide / 2, -0.1)]] as const) {
        white.quad([q[0], foot, q[1]], [r[0], foot, r[1]], [r[0], top, r[1]], [q[0], top, q[1]], 0.1, 0.9, 0.02, 0.98);
      }
    }
    for (const [s0, s1, kind] of parts) {
      const line = between(face, s0, s1);
      if (kind === 'crown') row.band(line, top, crown, bay * 8, CROWN_TALL, { from: 1 / 3 });
      else row.band(line, top, parapet, bay * 8, PARAPET_TALL, {});
    }
    yield 'face';
  }
  // the ends
  const [sw, se, ne, e, nw, nn] = [WEST_FACE[7], SOUTH_FACE[0], NORTH_FACE[0], SOUTH_FACE[7], NORTH_FACE[8], WEST_FACE[0]];
  end.band([sw, se], foot, top, Math.hypot(se[0] - sw[0], se[1] - sw[1]), top - foot, {});
  end.band([e, ne], foot, top, Math.hypot(ne[0] - e[0], ne[1] - e[1]), top - foot, {});
  end.band([nw, nn], foot, top, Math.hypot(nn[0] - nw[0], nn[1] - nw[1]), top - foot, {});
  row.band([e, ne], top, parapet, BAY * 8, PARAPET_TALL, {});
  row.band([nw, nn], top, parapet, BAY * 8, PARAPET_TALL, {});
  row.band([sw, se], top, crown, BAY * 8, CROWN_TALL, { from: 1 / 3 });
  yield 'ends';

  // roofs, and the ledges that go round them
  const wCrown = between(WEST_FACE, wSplit, wLen);
  const main: P[] = [...wCrown, ...between(SOUTH_FACE, 0, sSplit), ...between(NORTH_FACE, eSplit, nSplit)];
  roofs.push({ ring: [...between(WEST_FACE, 0, wSplit), ...between(NORTH_FACE, nSplit, nLen)], y: parapet }, { ring: main, y: crown }, { ring: [...between(SOUTH_FACE, sSplit, sLen), ...between(NORTH_FACE, 0, eSplit)], y: parapet });
  lid(b, local(roofs[1].ring, O), crown - 0.4, roofLook(b));
  const flat = new Faces(O);
  for (const i of [0, 2]) flat.deck(roofs[i].ring, roofs[i].y - 0.4, 8);
  tint(b, flat, 0xc9c5bc);
  const ledge = (line: readonly P[], y: number, out: number, thick: number): void => {
    // a slab along a face, standing out from it
    const pts = every(line, 5).map((p): [P, P] => [[p.x - p.uz * out, p.z + p.ux * out], [p.x, p.z]]);
    const z = line[line.length - 1];
    const l = line[line.length - 2];
    const d = Math.hypot(z[0] - l[0], z[1] - l[1]);
    pts.push([[z[0] - ((z[1] - l[1]) / d) * out, z[1] + ((z[0] - l[0]) / d) * out], z]);
    white.band(pts.map((p) => p[0]), y, y + thick, 200, 200, {});
    for (let i = 1; i < pts.length; i++) {
      const [[a, a0], [c, c0]] = [pts[i - 1], pts[i]];
      white.quad([a[0], y + thick, a[1]], [c[0], y + thick, c[1]], [c0[0], y + thick, c0[1]], [a0[0], y + thick, a0[1]], 0, 0.1, 0.5, 0.6);
      white.quad([a0[0], y, a0[1]], [c0[0], y, c0[1]], [c[0], y, c[1]], [a[0], y, a[1]], 0, 0.1, 0.9, 1);
    }
  };
  for (const face of [WEST_FACE, SOUTH_FACE, NORTH_FACE]) ledge(face, top - 0.6, 1.3, 1.1);
  for (const pair of [[sw, se], [e, ne], [nw, nn]]) ledge(pair, top - 0.6, 0.9, 1.1);
  ledge(wCrown, crown - 0.5, 1.2, 0.9);
  ledge([sw, se], crown - 0.5, 0.9, 0.9);
  ledge(between(SOUTH_FACE, 0, sSplit), crown - 0.5, 1.2, 0.9);
  yield 'ledges';

  // the crown's end faces where it steps down, the pier and box at the step, the head over the south end, the boxes on the other ends
  row.band([between(NORTH_FACE, nSplit, nSplit + 0.1)[0], between(WEST_FACE, wSplit, wSplit + 0.1)[0]], parapet - 0.6, crown, BAY * 8, CROWN_TALL, { from: 1 / 3 });
  row.band([between(SOUTH_FACE, sSplit, sSplit + 0.1)[0], between(NORTH_FACE, eSplit, eSplit + 0.1)[0]], parapet - 0.6, crown, BAY * 8, CROWN_TALL, { from: 1 / 3 });
  const block = (p: P, q: P, deep: number, y0: number, y1: number, f: Faces): void => {
    // a box along the line from p to q, going in from it (the outside is on the right)
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ix, iz] = [((q[1] - p[1]) / l) * deep, (-(q[0] - p[0]) / l) * deep];
    const ring: P[] = [p, q, [q[0] + ix, q[1] + iz], [p[0] + ix, p[1] + iz]];
    f.band(outward(ring), y0, y1, BAY * 8, f === row ? CROWN_TALL * 0.6 : 8, { closed: true, from: f === row ? 1 / 3 : 0 });
    white.deck(ring, y1, 400);
  };
  block(between(WEST_FACE, wLen - 13, wLen)[0], WEST_FACE[7], 24, crown, head, row);
  block(between(WEST_FACE, wSplit - 1.6, wSplit + 1.6)[0], between(WEST_FACE, wSplit + 1.6, wLen)[0], 7, parapet - 1, crown + 2.4, white);
  block(between(WEST_FACE, 0.2, 1)[0], between(WEST_FACE, 9, 10)[0], 20, parapet - 1, parapet + 5.4, white);
  block(between(SOUTH_FACE, sLen - 11, sLen)[0], SOUTH_FACE[7], 18, parapet - 1, parapet + 4.6, white);
  // the lifts' heads in the middle, where the three wings meet
  block([1899, -2364], [1909, -2345], 15, crown - 1, crown + 5.6, white);
  yield 'heads';

  glass.mesh(b, rooms(b));
  end.mesh(b, endWall(b));
  row.mesh(b, crowns(b));
  yield 'pictures';

  // the name on its black board, a frame behind it, its light on the white below
  const { sheet } = boards(b);
  const { at, long, y0, y1 } = NAME;
  const [a, c] = [WEST_FACE[2], WEST_FACE[6]];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  const name = (k: number, y: number, out: number): V => [X(at[0] + ux * k - uz * out), y, Z(at[1] + uz * k + ux * out)];
  sheet.quad(westgate(b), name(-long / 2, y1, 0.6), name(long / 2, y1, 0.6), name(long / 2, y0, 0.6), name(-long / 2, y0, 0.6));
  white.bar(at[0], at[1], ux, uz, long / 2 + 0.15, 0.55, y0 - 0.15, y1 + 0.15, 300);
  white.mesh(b, wash(b), true);
  // the show of the season on the south end
  const el = Math.hypot(se[0] - sw[0], se[1] - sw[1]);
  const on = (t: number, y: number): V => [X(sw[0] + ((se[0] - sw[0]) * t) - ((se[1] - sw[1]) / el) * 0.3), y, Z(sw[1] + (se[1] - sw[1]) * t + ((se[0] - sw[0]) / el) * 0.3)];
  const poster = sheet.cell(256, 512, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, '#0f7c5a');
    s.addColorStop(1, '#0a2f3c');
    g.fillStyle = s;
    g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(255,230,150,${0.05 + (i % 4) * 0.02})`;
      g.beginPath();
      g.moveTo(128, 210);
      g.lineTo(128 + Math.cos(i * 0.35) * 500, 210 + Math.sin(i * 0.35) * 500);
      g.lineTo(128 + Math.cos(i * 0.35 + 0.16) * 500, 210 + Math.sin(i * 0.35 + 0.16) * 500);
      g.fill();
    }
    // a singer in a white suit, arm up
    g.fillStyle = '#f7f3ea';
    g.beginPath();
    g.moveTo(92, 420);
    g.lineTo(104, 236);
    g.quadraticCurveTo(128, 214, 152, 236);
    g.lineTo(196, 150);
    g.lineTo(212, 160);
    g.lineTo(164, 282);
    g.lineTo(166, 420);
    g.fill();
    g.fillStyle = '#c98f6a';
    g.beginPath();
    g.arc(128, 196, 22, 0, Math.PI * 2);
    g.arc(206, 146, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#17110d';
    g.beginPath();
    g.arc(128, 188, 24, Math.PI, 0);
    g.fill();
    type(g, 'THE KING', 128, 64, 220, 54, { font: HEAVY, color: '#ffe08a' });
    type(g, 'A TRIBUTE', 128, 108, 180, 24, { font: SANS });
    type(g, 'NIGHTLY • INTERNATIONAL THEATER', 128, 470, 232, 18, { font: SANS, color: '#ffe08a' });
  });
  sheet.quad(poster, on(0.27, 88), on(0.72, 88), on(0.72, 52), on(0.27, 52));
  for (const s of [-10, 0, 10]) glow.point(X(at[0]) + ux * s - 2, y0 - 1, Z(at[1]) + uz * s, new THREE.Color(0xffc24d));
  yield 'name';
  for (const [i, p] of every(WEST_FACE, 30).entries()) if (i) glow.point(X(p.x - p.uz * 3), 12, Z(p.z + p.ux * 3), new THREE.Color(0xfff4e0));
  const all: P[] = [...WEST_FACE, ...SOUTH_FACE, ...NORTH_FACE];
  clearSolid(b, all, O, 0, top, [], 6);
  yield 'solid tower';
  for (const { ring, y } of roofs) clearSolid(b, ring, O, top, y, [], 8);
  yield 'solid roofs';
}

/** WESTGATE in yellow on black, orange round its edges after dark: the tower's board and the sign's two. */
const westgate = (b: DistrictBuilder): Cell => {
  const s = boards(b);
  s.name ??= s.sheet.cell(760, 208, (g, w, h, dark) => {
    fill(g, dark ? '#3a1504' : '#14140f', 0, 0, w, h);
    g.lineJoin = 'round';
    const font = "bold 100px 'Arial Narrow', Arial, sans-serif";
    if (dark) type(g, 'WESTGATE', w / 2, h * 0.52, w * 0.92, h * 0.84, { font, color: '#ff6a10', edge: '#b8400a', edgeW: 0.16 });
    type(g, 'WESTGATE', w / 2, h * 0.52, w * 0.92, h * 0.84, { font, color: dark ? '#ffd48a' : '#ffe32e', edge: dark ? '#ff8420' : '#5b5312', edgeW: 0.035 });
  });
  return s.name;
};

// ---------------------------------------------------------------- the podium

/** The Paradise Event Center: grey panels in two shades above, a tan wall with a lamp in every bay below, its doors only for the way out. 24 by 14 metres. */
function eventHall(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const [w, h] = [768, 448];
  const paint = (dark: boolean) => (g: Ctx): void => {
    fill(g, dark ? '#5f5e64' : '#b9b7ba', 0, 0, w, h);
    for (const [x, y, l] of [[40, 34, 210], [330, 34, 120], [560, 34, 170], [120, 92, 150], [400, 92, 250], [0, 150, 180], [270, 150, 130], [520, 150, 130], [690, 150, 78]]) fill(g, dark ? '#47464c' : '#8f8c92', x, y, l, 50);
    for (let y = 30; y < 230; y += 58) fill(g, dark ? '#3f3e44' : '#a19fa3', 0, y, w, 2);
    for (let x = 0; x < w; x += 128) fill(g, dark ? '#3f3e44' : '#a19fa3', x, 0, 2, 232);
    fill(g, dark ? '#4a4034' : '#b7a68c', 0, 232, w, h - 232);
    fill(g, dark ? '#6b5d48' : '#d3c6ae', 0, 228, w, 8);
    fill(g, dark ? '#362f27' : '#94866f', 0, h - 30, w, 30);
    for (let i = 0; i < 4; i++) {
      const x = i * 192 + 96;
      if (dark) {
        const glow = g.createRadialGradient(x, 262, 4, x, 300, 120);
        glow.addColorStop(0, 'rgba(255,206,120,0.95)');
        glow.addColorStop(1, 'rgba(255,190,100,0)');
        g.fillStyle = glow;
        g.fillRect(x - 96, 236, 192, 190);
      }
      fill(g, dark ? '#fff0c8' : '#5a5148', x - 7, 252, 14, 12);
    }
    fill(g, dark ? '#2c2824' : '#6f6455', 166, 344, 56, 104);
    fill(g, dark ? '#1c1916' : '#5a5045', 193, 344, 2, 104);
    type(g, 'EXIT ONLY', 194, 360, 48, 11, { font: SANS });
  };
  const [day, night] = [false, true].map((d) => picture(b, w, h, paint(d)));
  return lit(b, { map: day, emissiveMap: night, roughness: 0.8 }, 0, 0.62);
}

function* podium(b: DistrictBuilder): Generator<string> {
  const [cream, tan, white, cloth, blue] = Array.from({ length: 5 }, () => new Faces(O));
  dress(PODIUM, 0, PODIUM_Y, PODIUM_Y, (x, z, _nx, nz) => {
    if (nz > 0.9 && z > -2140) return null; // the ballrooms come down to the ground there
    if (x < 1787 && z > -2240 && !(x > 1763.2 && x < 1775.6)) return null; // (but the link beside the event center has its two ends)
    if (x > 1826 && x < 1849 && z < -2280 && z > -2360) return null; // the doors (the porte-cochere's piece)
    return cream;
  });
  lid(b, local(REST, O), PODIUM_Y, roofLook(b));
  const flat = new Faces(O);
  yield 'podium';
  for (const [i, { ring, y }] of BLOCKS.entries()) {
    dress(ring, i ? PODIUM_Y : 0, y, HALL_Y, () => tan);
    if (i % 2) flat.deck(ring, y, 8);
    else lid(b, local(ring, O), y, roofLook(b));
    clearSolid(b, ring, O, i ? PODIUM_Y : 0, y, [], 8);
  }
  const hall = new Faces(O);
  dress(HALL, 0, HALL_Y, HALL_Y, () => hall, 24);
  hall.mesh(b, eventHall(b));
  lid(b, local(HALL, O), HALL_Y, roofLook(b));
  yield 'blocks';
  // the rooms on the hall's north side: a curved wall with a lamp in each bay (it is what the monorail looks down on)
  dress(ROOMS, 0, ROOMS_Y, PODIUM_Y, (_x, _z, _nx, nz) => (nz > 0.9 ? null : cream));
  flat.deck(ROOMS, ROOMS_Y, 8);
  flat.deck(LINK, PODIUM_Y, 8);
  tint(b, flat, 0x9a8468);
  tan.mesh(b, once(b, 'tan', () => hallPanels(b, { base: '#a9a4a1', joint: '#8d8884', foot: '#7e7a77', night: '#4b4644', door: true, tall: HALL_Y })));
  cream.mesh(b, podiumWall(b));
  yield 'walls';

  // the pool deck over the casino
  const y = PODIUM_Y + 0.05;
  const floor = new Faces(O);
  floor.deck(DECK, PODIUM_Y, 6);
  floor.mesh(b, paving(b), true);
  const water = new Faces(O);
  water.deck(POOL, y + 0.05, 6);
  tint(b, water, 'water');
  const rim = POOL.map(([x, z]): P => [1870 + (x - 1870) * 1.12, -2230 + (z + 2230) * 1.14]);
  white.deck(rim, y, 3);
  const poles = new Pile();
  for (const [x, z, r] of UMBRELLAS) {
    const ring = Array.from({ length: 8 }, (_, i): P => [x + Math.cos((i * Math.PI) / 4 + 0.4) * r, z + Math.sin((i * Math.PI) / 4 + 0.4) * r]);
    for (let i = 0; i < 8; i++) {
      const [p, q] = [ring[i], ring[(i + 1) % 8]];
      const [e0, e1, top]: V[] = [[p[0], y + 3.4, p[1]], [q[0], y + 3.4, q[1]], [x, y + 3.4 + r * 0.42, z]];
      blue.tri(e0, top, e1);
      blue.tri(e0, e1, top);
      poles.bar(new THREE.Vector3(X(p[0]), y, Z(p[1])), new THREE.Vector3(X(p[0]), y + 3.4, Z(p[1])), 0.07, 5);
    }
  }
  // white cabanas in two bows, loungers between them and the water
  const bow = (cx: number, cz: number, r: number, a0: number, a1: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / (n - 1);
      const [x, z] = [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
      const [ux, uz] = [-Math.sin(a), Math.cos(a)];
      cloth.bar(x, z, ux, uz, 1.7, 1.5, y + 2.2, y + 2.5, 4);
      cloth.bar(x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.5, ux, uz, 1.7, 0.06, y, y + 2.2, 4);
    }
  };
  bow(1868, -2226, 40, -2.75, -1.5, 13);
  bow(1866, -2214, 34, 1.15, 2.5, 9);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const [x, z] = [1870 + Math.cos(a) * 20, -2230 + Math.sin(a) * 15.5];
    cloth.bar(x, z, Math.cos(a), Math.sin(a), 0.95, 0.32, y + 0.25, y + 0.36, 4);
    cloth.bar(x + Math.cos(a) * 1.05, z + Math.sin(a) * 1.05, Math.cos(a), Math.sin(a), 0.1, 0.32, y + 0.25, y + 0.95, 4);
  }
  tint(b, blue, 0x2f62ad);
  tint(b, cloth, 'cloth');
  tint(b, white, 0xe8dcc6);
  tint(b, poles, 'steel');
  yield 'pool deck';
  // four tennis courts in one red field, a fence round them
  const { sheet } = boards(b);
  const court = sheet.cell(128, 256, (g, _w, _h, dark) => {
    fill(g, '#8d4a44', 0, 0, 128, 256);
    fill(g, '#4f7f5a', 16, 32, 96, 192);
    g.strokeStyle = '#f2f2ee';
    g.lineWidth = 2;
    g.strokeRect(20, 38, 88, 180);
    g.strokeRect(31, 38, 66, 180);
    g.strokeRect(31, 80, 66, 96);
    g.beginPath();
    g.moveTo(64, 80);
    g.lineTo(64, 176);
    g.moveTo(14, 128);
    g.lineTo(114, 128);
    g.stroke();
    if (dark) fill(g, 'rgba(0,0,0,0.6)', 0, 0, 128, 256);
  });
  const mast = new Pile();
  for (const [x, z] of COURTS) {
    sheet.quad(court, [X(x) - 9.2, y + 0.02, Z(z) - 18], [X(x) + 9.2, y + 0.02, Z(z) - 18], [X(x) + 9.2, y + 0.02, Z(z) + 18], [X(x) - 9.2, y + 0.02, Z(z) + 18]);
    mast.add(new THREE.BoxGeometry(12.8, 1, 0.05), X(x), y + 0.5, Z(z));
    for (const s of [-1, 1]) mast.add(new THREE.CylinderGeometry(0.08, 0.1, 8, 6), X(x + 9.2), y + 4, Z(z + s * 14));
  }
  tint(b, mast, 'steel');
  yield 'courts';

  clearSolid(b, PODIUM, O, 0, PODIUM_Y, [], 8);
  yield 'solid podium';
  clearSolid(b, HALL, O, 0, HALL_Y, [], 8);
  clearSolid(b, ROOMS, O, 0, ROOMS_Y, [], 4);
  b.building(X(1899), Z(-2301), 240, 250, '#efeeea', 'Westgate Las Vegas');
  b.building(X(1724), Z(-2165), 78, 106, '#cfc8c0', 'Paradise Event Center');
  yield 'solid';
}

// ---------------------------------------------------------------- the front doors

function* entrance(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [gold, under, stone, doors, cream, awning, dark] = Array.from({ length: 7 }, () => new Faces(O));
  // the roof over the drive: a deep tan band with boards in it, lamps all over its underside
  const ring = outward(PORTE);
  gold.band(ring, PORTE_UNDER, PORTE_Y, 6, PORTE_Y - PORTE_UNDER, { closed: true });
  gold.deck(ring, PORTE_Y, 6);
  under.deck(ring, PORTE_UNDER, 4, true);
  tint(b, gold, 'gold');
  const lamps = picture(b, 128, 128, (g) => {
    fill(g, '#cfc0a4', 0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.fillStyle = '#fff6d8';
      g.beginPath();
      g.arc(16 + i * 32, 16 + j * 32, 6, 0, Math.PI * 2);
      g.fill();
    }
  });
  under.mesh(b, lit(b, { map: lamps, emissiveMap: lamps, roughness: 0.7 }, 0.35, 0.95), false);
  const [piers, urns] = [new Pile(), new Pile()];
  for (const [x, z] of PIERS) {
    piers.add(new THREE.BoxGeometry(1.2, PORTE_UNDER, 1.2), X(x), PORTE_UNDER / 2, Z(z));
    piers.add(new THREE.BoxGeometry(1.7, 0.7, 1.7), X(x), 0.35, Z(z));
    piers.add(new THREE.BoxGeometry(1.7, 0.5, 1.7), X(x), PORTE_UNDER - 0.25, Z(z));
    b.collider(X(x) - 0.8, X(x) + 0.8, Z(z) - 0.8, Z(z) + 0.8, 0, PORTE_UNDER, true);
    if (x > 1830) continue;
    // a bowl of light on the roof over each outer pier
    urns.add(new THREE.CylinderGeometry(0.9, 0.35, 1, 12), X(x), PORTE_Y + 1.5, Z(z));
    piers.add(new THREE.CylinderGeometry(0.3, 0.45, 1, 10), X(x), PORTE_Y + 0.5, Z(z));
    glow.point(X(x), PORTE_Y + 2.4, Z(z), new THREE.Color(0xffe2a6));
  }
  tint(b, piers, 'cloth');
  tint(b, urns, 'urn');
  yield 'porte-cochere';

  // the wall behind: the gold doors, rows of doors for guests with a key card on both sides of them, a shop window at either end
  const front = [...PODIUM.slice(41, 49)].reverse(); // from the north, its outside on the right
  const len = lengthOf(front);
  const say = badgeDoors(b, 4.4, ['HOTEL GUESTS ONLY', 'CASINO: GOLD DOORS']);
  const [d0, d1] = [lengthOf(front.slice(0, 3)), len - 15.4];
  const mid = along(front, [DOOR.x, DOOR.z]);
  for (const [a, e] of [[d0, mid - FRAME], [mid + FRAME, d1]]) doors.band(between(front, a, e), 0, 4.4, 12, 4.4, { whole: 4 });
  cream.band(between(front, d0, d1), 4.4, PODIUM_Y, 6, 5.6, {});
  cream.band(between(front, 0, d0), 0, PODIUM_Y, 6, PODIUM_Y, {});
  cream.band(between(front, d1, len), 0, PODIUM_Y, 6, PODIUM_Y, {});
  doors.mesh(b, say, false);
  tint(b, cream, 'plaster');

  const { sheet } = boards(b);
  const place = (s: number): { p: P; ux: number; uz: number } => {
    const [a] = between(front, s, s + 0.5);
    const c = between(front, s + 0.4, s + 1)[0];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return { p: a, ux: (c[0] - a[0]) / l, uz: (c[1] - a[1]) / l };
  };
  const flat = (at: P, ux: number, uz: number) => (k: number, y: number, out: number): V => [X(at[0] + ux * k - uz * out), y, Z(at[1] + uz * k + ux * out)];
  // the gold doors: two leaves (the room behind takes them away while it is there), panes beside and over them, their name above
  {
    const { half, h: tall } = DOOR;
    const q = flat([DOOR.x, DOOR.z], DOOR.out[1], -DOOR.out[0]);
    const glass = (g: Ctx, w: number, h: number, dark: boolean): void => {
      const s = g.createLinearGradient(0, 0, w * 0.3, h);
      s.addColorStop(0, dark ? '#ffe7b0' : '#7d7466');
      s.addColorStop(1, dark ? '#c98f45' : '#3a3632');
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
    };
    const bar = (dark: boolean): string => (dark ? '#c69a4a' : '#d8b05a');
    const leaves = sheet.cell(320, 262, (g, w, h, dark) => {
      glass(g, w, h, dark);
      for (const x of [0, w / 2]) {
        g.strokeStyle = bar(dark);
        g.lineWidth = 12;
        g.strokeRect(x + 5, 5, w / 2 - 10, h - 10);
        fill(g, bar(dark), x + 5, h * 0.8, w / 2 - 10, h * 0.2);
      }
      for (const x of [w / 2 - 26, w / 2 + 19]) fill(g, dark ? '#ffe9b0' : '#f6dc9a', x, h * 0.4, 7, h * 0.28);
    });
    const pane = sheet.cell(92, 262, (g, w, h, dark) => {
      glass(g, w, h, dark);
      g.strokeStyle = bar(dark);
      g.lineWidth = 7;
      g.strokeRect(3, 3, w - 6, h - 6);
    });
    const name = sheet.cell(640, 92, (g, w, h) => {
      fill(g, '#14110e', 0, 0, w, h);
      type(g, 'CASINO  •  SUPERBOOK', w / 2, h / 2, w * 0.9, h * 0.56, { font: HEAVY, color: '#f2cf7a' });
    });
    const put = (cell: Cell, a: number, e: number, y0: number, y1: number, out: number): void => sheet.quad(cell, q(a, y1, out), q(e, y1, out), q(e, y0, out), q(a, y0, out));
    put(leaves, -half, half, 0.02, tall, 0.06);
    for (const [a, e] of [[-FRAME + 0.12, -half - 0.12], [half + 0.12, FRAME - 0.12]]) put(pane, a, e, 0.02, tall, 0.06);
    put(name, -3.4, 3.4, 4.62, 5.6, 0.16);
    const gilt = new Faces(O);
    const beam = (a: number, e: number, y0: number, y1: number, out: number): void => {
      const c = q((a + e) / 2, 0, out / 2 - 0.1);
      gilt.bar(c[0] + O.x, c[2] + O.z, DOOR.out[1], -DOOR.out[0], (e - a) / 2, out / 2 + 0.1, y0, y1, 2);
    };
    for (const s of [-1, 1]) {
      beam(s > 0 ? half : -half - 0.12, s > 0 ? half + 0.12 : -half, 0, tall + 0.3, 0.26);
      beam(s > 0 ? FRAME - 0.14 : -FRAME, s > 0 ? FRAME : -FRAME + 0.14, 0, tall + 0.3, 0.26);
    }
    beam(-FRAME, FRAME, tall, tall + 0.3, 0.3);
    beam(-3.55, 3.55, 4.5, 4.6, 0.24);
    beam(-3.55, 3.55, 5.62, 5.72, 0.24);
    tint(b, gilt, 'gold');
  }
  // the gift shop's window and counter
  const gifts = place(along(front, GIFTS));
  const g1 = flat(gifts.p, gifts.ux, gifts.uz);
  const window1 = sheet.cell(600, 280, (g, w, h, dark) => {
    fill(g, dark ? '#fff0cf' : '#d8cdb8', 0, 0, w, h);
    fill(g, '#6b1f2a', 0, 0, w, 52);
    type(g, 'WESTGATE GIFT SHOP', w / 2, 27, w * 0.82, 31, { font: HEAVY, color: '#ffe3a0' });
    for (let j = 0; j < 3; j++) {
      fill(g, dark ? '#c9a878' : '#8a6b45', 13, 112 + j * 56, w - 26, 5);
      for (let i = 0; i < 20; i++) {
        const [x, tall] = [23 + i * 28, 18 + ((i * 7 + j * 5) % 5) * 5.4];
        fill(g, ['#c23b3b', '#f2c14e', '#2f7f94', '#f7f3ea', '#3a4a8c', '#d97b2c'][(i * 5 + j) % 6], x, 112 + j * 56 - tall, 19, tall);
      }
    }
    for (const x of [0, w / 3, (w * 2) / 3, w - 5]) fill(g, '#4b3a28', x, 52, 5, h - 52);
  });
  sheet.quad(window1, g1(-4, 3.9, 0.12), g1(4, 3.9, 0.12), g1(4, 0.35, 0.12), g1(-4, 0.35, 0.12));
  // the sportsbook's hatch
  const book = place(along(front, BOOK));
  const g2 = flat(book.p, book.ux, book.uz);
  const window2 = sheet.cell(560, 294, (g, w0, h0, dark) => {
    const [w, h] = [800, 420];
    g.scale(w0 / w, h0 / h);
    fill(g, '#14181c', 0, 0, w, h);
    type(g, 'SUPERBOOK', w / 2, 46, w * 0.7, 60, { font: HEAVY, color: '#ffffff' });
    type(g, 'WALK-UP WINDOW • HOT DOGS • BEER', w / 2, 96, w * 0.8, 24, { font: SANS, color: '#f2c14e' });
    fill(g, dark ? '#ffedc4' : '#cdbf9f', 60, 130, w - 120, 190);
    for (let i = 0; i < 3; i++) {
      fill(g, '#0b2a18', 84 + i * 216, 146, 200, 96);
      fill(g, '#2f7a3f', 90 + i * 216, 186, 188, 50);
      type(g, ['RAIDERS 21  CHIEFS 17', 'KNIGHTS 3  STARS 2', 'ACES 88  LIBERTY 80'][i], 184 + i * 216, 166, 180, 16, { font: SANS, color: '#ffe27a' });
    }
    fill(g, '#7a4a24', 60, 296, w - 120, 24);
    fill(g, '#2a2f34', 0, 320, w, 100);
  });
  sheet.quad(window2, g2(-3.5, 4, 0.12), g2(3.5, 4, 0.12), g2(3.5, 0.3, 0.12), g2(-3.5, 0.3, 0.12));
  let n = 0;
  for (const [q, at, half] of [[g1, gifts, 4], [g2, book, 3.5]] as const) {
    // a counter to sit on, and a cloth roof over it
    const mid = q(0, 0, 0.55);
    stone.bar(mid[0] + O.x, mid[2] + O.z, at.ux, at.uz, half - 0.3, 0.32, 0, 1.02, 2);
    for (let i = -half; i < half; i++) {
      const [p0, p1, p2, p3] = [q(i, 3.85, 1.6), q(i + 1, 3.85, 1.6), q(i + 1, 4.75, 0.1), q(i, 4.75, 0.1)].map((v): V => [v[0] + O.x, v[1], v[2] + O.z]);
      const f = n++ % 2 ? dark : awning;
      f.quad(p0, p1, p2, p3);
      f.quad(p3, p2, p1, p0);
    }
    for (let k = -half + 0.6; k < half; k += 0.6) {
      const c = q(k, 0, 0.55);
      b.collider(c[0] - 0.4, c[0] + 0.4, c[2] - 0.4, c[2] + 0.4, 0, 1.02, true);
    }
  }
  tint(b, awning, 0xf3ecdd);
  tint(b, dark, 0x7a2430);
  tint(b, stone, 0x7a5a3c);
  const [s1, s2] = [g1(0, 0, 2), g2(0, 0, 2)];
  shop(b, O, s1[0] + O.x, s1[2] + O.z, 'Westgate Gift Shop', 'gold sunglasses, a jumpsuit for a cat', 'westgate-gifts');
  shop(b, O, s2[0] + O.x, s2[2] + O.z, 'SuperBook Walk-Up Window', 'hot dogs, nachos, cold beer', 'westgate-book');
  yield 'windows';

  // the boards in the roof's band, seen by who drives up from Paradise Road
  const ads = ['#6b1f2a|EDGE STEAKHOUSE|PRIME CUTS', '#14181c|SUPERBOOK|EVERY GAME', '#1f5f4a|INTERNATIONAL THEATER|THE KING, NIGHTLY', '#274a7a|CABARET|MAGIC AT EIGHT', '#8a4a1c|FRESH BUFFET|ALL DAY'].map((t) => {
    const [color, title, sub] = t.split('|');
    return sheet.cell(320, 93, (g, w, h) => {
      fill(g, color, 0, 0, w, h);
      type(g, title, w / 2, h * 0.4, w * 0.86, h * 0.44, { font: HEAVY, color: '#ffe9b4' });
      type(g, sub, w / 2, h * 0.8, w * 0.6, h * 0.2, { font: SANS });
    });
  });
  const outer = [...PORTE.slice(7, 13)].reverse(); // the island side
  const oLen = lengthOf(outer);
  for (const [i, cell] of ads.entries()) {
    const s = (oLen * (i + 0.5)) / ads.length;
    const [p, q] = [between(outer, s - 3.8, s)[0], between(outer, s + 3.8, oLen + 1).at(0)!];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const side = Math.sign((1830 - p[0]) * -uz + (-2320 - p[1]) * ux) || 1; // away from the doors
    const at = (r: P, y: number): V => [X(r[0] + uz * 0.12 * side), y, Z(r[1] - ux * 0.12 * side)];
    const [lft, rgt] = side > 0 ? [q, p] : [p, q];
    sheet.quad(cell, at(lft, 8.7), at(rgt, 8.7), at(rgt, 6.5), at(lft, 6.5));
  }
  // the older small sign by the way in, and the black stone
  const [px, pz] = PYLON;
  const reader = sheet.cell(420, 240, (g, w, h, dark) => {
    fill(g, dark ? '#fff7e0' : '#f1efe6', 0, 0, w, h);
    for (let y = 1; y < 6; y++) fill(g, 'rgba(0,0,0,0.12)', 0, (h * y) / 6, w, 1);
    type(g, 'WELCOME TO THE', w / 2, h * 0.14, w * 0.7, h * 0.13, { font: SANS, color: '#8a1f24' });
    type(g, 'WESTGATE', w / 2, h * 0.36, w * 0.8, h * 0.24, { font: HEAVY, color: '#1c2a4a' });
    type(g, 'LAS VEGAS', w / 2, h * 0.6, w * 0.8, h * 0.22, { font: HEAVY, color: '#1c2a4a' });
    type(g, 'RESORT & CASINO', w / 2, h * 0.84, w * 0.8, h * 0.18, { font: HEAVY, color: '#1c2a4a' });
  });
  const small = sheet.cell(420, 84, (g, w, h, dark) => {
    fill(g, '#16120a', 0, 0, w, h);
    type(g, 'WESTGATE', w / 2, h / 2, w * 0.92, h * 0.76, { font: SANS, color: dark ? '#ffd35a' : '#e9b93a' });
  });
  const words = sheet.cell(260, 300, (g, w, h) => {
    fill(g, '#0f1210', 0, 0, w, h);
    g.strokeStyle = '#c9a24a';
    g.lineWidth = 4;
    g.strokeRect(10, 10, w - 20, h - 20);
    type(g, 'WR', w / 2, 70, 90, 70, { font: "italic bold 100px Georgia, serif", color: '#c9a24a' });
    type(g, 'WESTGATE', w / 2, 128, 180, 28, { color: '#c9a24a' });
    type(g, 'LAS VEGAS', w / 2, 154, 130, 18, { color: '#c9a24a' });
    for (const [i, t] of ['REGISTRATION  →', 'VALET  →', 'SELF PARKING  →'].entries()) type(g, t, w / 2, 196 + i * 30, 190, 20, { color: '#c9a24a' });
  });
  const post = new Pile();
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) post.bar(new THREE.Vector3(X(px + s * (0.7 + k * 0.35)), 0, Z(pz)), new THREE.Vector3(X(px + s * (1.2 + k * 0.7)), 11.4 - k * 0.7, Z(pz)), 0.2, 6);
    const q = (k: number, y: number): V => [X(px + k * s), y, Z(pz) + 0.62 * s];
    sheet.quad(reader, q(-3.9, 6.8), q(3.9, 6.8), q(3.9, 2.6), q(-3.9, 2.6));
    sheet.quad(small, q(-3.9, 9.7), q(3.9, 9.7), q(3.9, 8.1), q(-3.9, 8.1));
    const r = (k: number, y: number): V => [X(STONE[0] + k * s), y, Z(STONE[1]) + 0.24 * s];
    sheet.quad(words, r(-1.3, 3), r(1.3, 3), r(1.3, 0.3), r(-1.3, 0.3));
  }
  post.add(new THREE.BoxGeometry(8, 4.4, 1.2), X(px), 4.7, Z(pz));
  post.add(new THREE.BoxGeometry(8, 1.8, 1.2), X(px), 8.9, Z(pz));
  tint(b, post, 'gold');
  const block = new Pile();
  block.add(new THREE.BoxGeometry(2.8, 3.1, 0.42), X(STONE[0]), 1.55, Z(STONE[1]));
  tint(b, block, 0x10120f);
  b.collider(X(px - 1.8), X(px + 1.8), Z(pz - 0.4), Z(pz + 0.4), 0, 9, true);
  b.collider(X(STONE[0] - 1.4), X(STONE[0] + 1.4), Z(STONE[1] - 0.25), Z(STONE[1] + 0.25), 0, 3.1, true);
  yield 'boards';
}

// ---------------------------------------------------------------- the great sign

function* sign(b: DistrictBuilder, glow: Glow): Generator<string> {
  const { x, z, tall } = SIGN;
  const [metal, side] = [new Faces(O), new Faces(O)];
  for (const s of [-1, 1]) for (const { top, foot, y, thick } of LEAVES) {
    const t = thick / 2;
    const at = (k: number, h: number, out: number): V => [x + s * k * tall, h * tall, z + out];
    const [a, c, d, e] = [[foot[0], 0], [foot[1], 0], [top[1], y[1]], [top[0], y[0]]] as const;
    for (const f of [-1, 1]) {
      const four: V[] = [at(a[0], a[1], t * f), at(c[0], c[1], t * f), at(d[0], d[1], t * f), at(e[0], e[1], t * f)];
      if (s * f > 0) metal.quad(four[0], four[1], four[2], four[3], 0, 1, 0, 12);
      else metal.quad(four[1], four[0], four[3], four[2], 0, 1, 0, 12);
    }
    // its outer edge, its top, and its inner edge where it stands higher than its neighbour
    for (const [p, q] of [[c, d], [d, e], [e, a]] as const) {
      const four: V[] = [at(p[0], p[1], t), at(p[0], p[1], -t), at(q[0], q[1], -t), at(q[0], q[1], t)];
      if (s > 0) side.quad(four[0], four[1], four[2], four[3], 0, 2, 0, 12);
      else side.quad(four[1], four[0], four[3], four[2], 0, 2, 0, 12);
    }
  }
  const sheets = (dark: boolean) => (g: Ctx): void => {
    const wash = g.createLinearGradient(0, 0, 64, 0);
    wash.addColorStop(0, dark ? '#8a7448' : '#d8c69c');
    wash.addColorStop(0.9, dark ? '#a78c58' : '#e6d7b2');
    wash.addColorStop(1, dark ? '#4a3c22' : '#a8956a');
    g.fillStyle = wash;
    g.fillRect(0, 0, 64, 64);
    fill(g, dark ? '#6b5836' : '#c2b083', 0, 0, 64, 2);
  };
  const [day, night] = [false, true].map((d) => picture(b, 64, 64, sheets(d)));
  const gold = lit(b, { map: day, emissiveMap: night, roughness: 0.5, metalness: 0.25 }, 0, 0.42);
  metal.mesh(b, gold);
  side.mesh(b, gold);
  yield 'leaves';

  // the name across both faces, the black screen under it
  const { sheet } = boards(b);
  const dark = new Pile();
  const [half, y0, y1] = [0.225 * tall, 0.665 * tall, 0.775 * tall];
  dark.add(new THREE.BoxGeometry(half * 2 + 0.6, y1 - y0 + 0.6, 15.6), X(x), (y0 + y1) / 2, Z(z));
  dark.add(new THREE.BoxGeometry(24.8, 31.8, 15), X(x), 0.438 * tall, Z(z));
  for (const s of [-1, 1]) {
    const q = (k: number, y: number): V => [X(x) + k * s, y, Z(z) + 7.86 * s];
    sheet.quad(westgate(b), q(-half, y1), q(half, y1), q(half, y0), q(-half, y0));
  }
  tint(b, dark, 0x14140f);
  const screen = led(b, {
    w: 24, h: 31, px: 14, hold: 8,
    pages: [
      { move: 'sparkle', change: 'fade', paint: (g, w, h) => {
        fill(g, '#141312', 0, 0, w, h);
        g.strokeStyle = '#f2efe6';
        g.lineWidth = 3;
        g.strokeRect(w * 0.24, h * 0.05, w * 0.52, h * 0.17);
        type(g, 'EDGE', w / 2, h * 0.115, w * 0.44, h * 0.1, { font: HEAVY });
        type(g, 'STEAKHOUSE', w / 2, h * 0.19, w * 0.44, h * 0.04, { font: SANS });
        g.fillStyle = '#3a3330';
        g.beginPath();
        g.arc(w / 2, h * 0.46, w * 0.27, 0, Math.PI * 2);
        g.fill();
        for (let i = 0; i < 5; i++) {
          const a = i * 1.256;
          g.fillStyle = i % 2 ? '#7a2f28' : '#97463a';
          g.beginPath();
          g.ellipse(w / 2 + Math.cos(a) * w * 0.13, h * 0.46 + Math.sin(a) * w * 0.13, w * 0.095, w * 0.05, a, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#e8a08c';
          g.beginPath();
          g.ellipse(w / 2 + Math.cos(a) * w * 0.13, h * 0.46 + Math.sin(a) * w * 0.13, w * 0.06, w * 0.024, a, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = '#f7f3ea';
        g.beginPath();
        g.arc(w / 2, h * 0.46, w * 0.045, 0, Math.PI * 2);
        g.fill();
        type(g, 'PRIME CUTS AND SAVORY SIDES', w / 2, h * 0.73, w * 0.8, h * 0.035, { font: SANS });
        type(g, 'OPEN FOR DINNER', w / 2, h * 0.84, w * 0.8, h * 0.07, { font: HEAVY, color: '#f2c14e' });
        type(g, 'WESTGATE LAS VEGAS', w / 2, h * 0.93, w * 0.5, h * 0.03, { font: SANS });
      } },
      { move: 'rays', change: 'wipe', paint: (g, w, h) => {
        fill(g, '#0b1d4a', 0, 0, w, h);
        type(g, 'THE WORLD’S', w / 2, h * 0.13, w * 0.7, h * 0.06, { font: SANS, color: '#ffe08a' });
        type(g, 'LARGEST', w / 2, h * 0.24, w * 0.88, h * 0.13, { font: HEAVY });
        type(g, 'SUPERBOOK', w / 2, h * 0.38, w * 0.9, h * 0.13, { font: HEAVY, color: '#ffe08a' });
        fill(g, '#2f7a3f', w * 0.08, h * 0.5, w * 0.84, h * 0.32);
        for (let i = 1; i < 10; i++) fill(g, '#d9ead2', w * (0.08 + i * 0.084), h * 0.5, 2, h * 0.32);
        g.fillStyle = '#8a4a24';
        g.beginPath();
        g.ellipse(w / 2, h * 0.66, w * 0.15, h * 0.06, -0.4, 0, Math.PI * 2);
        g.fill();
        type(g, 'EVERY GAME, EVERY DAY', w / 2, h * 0.9, w * 0.84, h * 0.06, { font: SANS });
      } },
      { move: 'drift', change: 'push', paint: (g, w, h) => {
        fill(g, '#5a1626', 0, 0, w, h);
        type(g, 'WELCOME', w / 2, h * 0.2, w * 0.9, h * 0.14, { font: HEAVY });
        type(g, 'CONVENTION', w / 2, h * 0.4, w * 0.9, h * 0.11, { font: HEAVY, color: '#ffe08a' });
        type(g, 'GUESTS', w / 2, h * 0.53, w * 0.7, h * 0.12, { font: HEAVY, color: '#ffe08a' });
        type(g, 'THE HALLS ARE NEXT DOOR', w / 2, h * 0.72, w * 0.84, h * 0.05, { font: SANS });
        type(g, 'MONORAIL AT THE HOTEL', w / 2, h * 0.8, w * 0.8, h * 0.05, { font: SANS });
      } },
    ],
  });
  screen.face(X(x), 0.438 * tall, Z(z) + 7.62, 0);
  screen.face(X(x), 0.438 * tall, Z(z) - 7.62, Math.PI);
  // its foot, and the ground lights that shine up it
  const pad = new Faces(O);
  pad.deck(Array.from({ length: 20 }, (_, i): P => [x + Math.cos((i / 20) * Math.PI * 2) * 17, z + Math.sin((i / 20) * Math.PI * 2) * 11]), 0.04, 4);
  tint(b, pad, 0xc4bdae);
  for (const [dx, dz] of [[-13, 9], [13, 9], [-13, -9], [13, -9]]) glow.point(X(x + dx), 0.6, Z(z + dz), new THREE.Color(0xfff0c8));
  b.collider(X(x - 0.135 * tall), X(x + 0.135 * tall), Z(z - 6.4), Z(z + 6.4), 0, 0.26 * tall, true);
  b.collider(X(x - 0.2 * tall), X(x + 0.2 * tall), Z(z - 7.8), Z(z + 7.8), 0.26 * tall, 0.94 * tall, true);
  yield 'sign';
}

/** Palms, shrubs, gravel, lamps, and who is waiting at the doors. */
function* grounds(b: DistrictBuilder, glow: Glow): Generator<string> {
  const lawn = new Faces(O);
  // the desert garden round the sign and along the drive, under the roads (they lie over it)
  lawn.deck([[1622, -2346], [1622, -2200], [1642, -2200], [1660, -2212], [1700, -2242], [1780, -2240], [1786, -2238.4], [1843, -2272.4], [1826, -2283], [1812, -2276], [1780, -2262], [1740, -2254], [1700, -2262], [1668, -2312], [1655, -2346]], PAVED_Y, 5);
  lawn.mesh(b, lampGround(b, std(b, { color: 0xb08a68, roughness: 1, ...SITE_PAVING })), false);
  const walk = new Faces(O);
  walk.deck([[1826.85, -2282.93], [1835.54, -2295.67], [1842.05, -2308.17], [1845.43, -2317.79], [1847.12, -2325.95], [1848.08, -2335.1], [1847.66, -2345.76], [1844.21, -2367.3], [1832, -2372], [1828, -2352], [1800, -2352], [1800, -2300], [1816, -2286]], PAVED_Y + 0.002, 3);
  walk.mesh(b, paving(b), true);
  yield 'ground';
  const leaves = new Foliage();
  for (const [i, [x, z]] of SPOTS.palms.entries()) {
    leaves.palm(X(x), 0, Z(z), 8.2 + (i % 5) * 0.9, i * 3 + 1);
    b.collider(X(x) - 0.24, X(x) + 0.24, Z(z) - 0.24, Z(z) + 0.24, 0, 6, true);
  }
  // and on the pool deck
  for (const [i, [x, z]] of ([[1850, -2242], [1884, -2246], [1892, -2222], [1852, -2214], [1876, -2212], [1840, -2252], [1898, -2244]] as const).entries()) leaves.palm(X(x), PODIUM_Y, Z(z), 5 + (i % 3), i * 9 + 4);
  const green = leaves.mesh(foliageMaterial(b));
  if (green) b.root.add(green);
  yield 'palms';
  const shrubs = new Pile();
  for (const [i, [x, z]] of SPOTS.shrubs.entries()) for (let k = 0; k < 2; k++) {
    const r = 0.5 + ((i * 7 + k * 3) % 5) * 0.09;
    shrubs.add(new THREE.IcosahedronGeometry(r, 1), X(x + k * 1.1 - 0.5), r * 0.66, Z(z + (k ? 0.5 : -0.3)), 0, i + k);
  }
  tint(b, shrubs, 0x4a6b36);
  desertBeds(b, O, [[1661, -2243.4, 9, 1.4], [1632, -2324, 6, 1.2], [1808.4, -2343.6, 2, 1.6]], 0xa07a5c);
  const [post, head] = [new Pile(), new Pile()];
  for (const [x, z] of SPOTS.lamps) {
    post.add(new THREE.CylinderGeometry(0.07, 0.12, 5, 8), X(x), 2.5, Z(z));
    head.add(new THREE.SphereGeometry(0.3, 10, 8), X(x), 5.2, Z(z));
    b.collider(X(x) - 0.13, X(x) + 0.13, Z(z) - 0.13, Z(z) + 0.13, 0, 5, true);
    glow.point(X(x), 5.2, Z(z), new THREE.Color(0xffe8b8));
  }
  tint(b, post, 'steel');
  tint(b, head, 'lamp');
  const poses = ['tow', 'phone', 'talk', 'free', 'pockets'] as const;
  standers(b, 'westgate-doors', ([[1843.6, -2333, -1.6], [1841.6, -2329.6, -1.4], [1842.4, -2330.6, -2], [1840, -2310.6, -1.2], [1841.6, -2350, -1.6], [1831.6, -2296.6, 0.9], [1844.4, -2338, 1.6]] as const).map(([x, z, yaw], i) => ({ x: X(x), y: 0, z: Z(z), yaw, pose: poses[i % 5] })));
  yield* boards(b).sheet.build(0.1, 0.75, { roughness: 0.5 });
  yield 'grounds';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-westgate',
    zone: 'Westgate Las Vegas',
    origin: ORIGIN,
    site: { x0: 1622, x1: 2032, z0: -2499, z1: -2104 },
    seenFrom: 520,
    paving: null,
    estimate: { vertices: 41000, geometryMB: 1.6, canvasMB: 33 },
    pieces: [tower, podium, entrance, sign, grounds],
  });
}
