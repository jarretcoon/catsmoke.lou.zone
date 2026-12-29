// Ellis Island Casino, Hotel & Brewery on Koval Lane (`?district=heroEllisIsland`), a block behind the Strip, as it has been since the front was made new:
// two dark frames of moving light, the doors in the small one, a tall window in the big one; the Front Yard beer hall under its curved glass roof with the
// red letters on it; the stairs with a line of light up to the bar on the roof; behind, the white garage, and over the drive the cream motel with its low
// brown roofs. The doors open on the casino, the pub and the beer hall (insideEllisIsland.district.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/ellisFacts.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, PAVED_Y, dress, forecourt, outward, tint, words } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { badge, bill, cards, leaves, names, parked, slats, windowRoom, yardRoom } from './heroEllisIslandArt.ts';
import { BLOCK, CASINO, DECK, FRAME, GARAGE, GARAGE_LEVELS, GATE, HOTEL, HOTEL_FLOORS, LOBBY_ROOF, ORIGIN, PALMS, PARAPET_Y, PORTE, PYLON, ROOF_Y, SHRUBS, STAIR, YARD } from './heroEllisIslandPlan.ts';
import { beds, block, boards, finishBoards, flatRoof, gable, hip, ledPart, machines, roomWall, shingle, strip, stucco, wall } from './casinoKit.ts';
import { lid } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clear } from './civicKit.ts';
import { clearing } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { HEAVY, SANS, SERIF, fill, type } from './placeKit.ts';
import { clearSolid, local, raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';
import '../world/ellisCatalogs.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const at = (x: number, y: number, z: number) => new THREE.Vector3(X(x), y, Z(z));
const RED = '#ff2a24';
const WARM = 0xffd9a0;

const grey = (b: DistrictBuilder) => stucco(b, 'ellis grey', { day: '#8b8885', night: '#2e2c2e', cap: '#6c6967', foot: '#5f5c5a', wash: '255,196,130', power: 0.7 });
const cream = (b: DistrictBuilder) => stucco(b, 'ellis cream', { day: '#e6dcc6', night: '#4c4334', cap: '#cbbfa4', foot: '#a8987c', wash: '255,206,140', power: 0.8 });

// ---------------------------------------------------------------- the casino's house, the tall block, the stairs

function* house(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [skin, roof] = [new Faces(O), new Faces(O)];
  dress(CASINO, 0, PARAPET_Y, PARAPET_Y, (x) => (x > 850.7 || x < 809 ? null : skin));
  skin.band([[808.9, GATE.z1 - 0.1], [808.9, FRAME.z0 + 0.1]], 0, PARAPET_Y, 12, PARAPET_Y);
  roof.deck(CASINO, ROOF_Y, 8);
  roof.deck([[GATE.x + 0.9, GATE.z0], [818.9, GATE.z0], [818.9, GATE.z1], [GATE.x + 0.9, GATE.z1]], ROOF_Y, 8);
  skin.band([[GATE.x + 0.9, GATE.z1], [818.9, GATE.z1]], 0, PARAPET_Y, 12, PARAPET_Y);
  const { x0, x1, z0, z1, y } = BLOCK;
  const ring: P[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  skin.band(outward(ring), ROOF_Y - 0.1, y, 12, 6, { closed: true });
  roof.deck(ring, y - 0.4, 8);
  skin.mesh(b, grey(b));
  roof.mesh(b, flatRoof(b, 'ellis', '#aeaaa0'));
  yield 'walls';
  // the parapets: solid, with a way through at the head of the stairs
  const cap = new Pile();
  const head = STAIR.x0 + STAIR.n * STAIR.run;
  for (const [a, c, d, e] of [[819, 850.7, 176.5, 176.8], [850.4, 850.7, 176.8, 229.3], [head + STAIR.landing, 850.7, 229, 229.3], [818, 818.3, 197.9, GATE.z1], [809, 809.3, GATE.z1, z0], [819, 819.3, 176.8, 189.5], [817.9, 818.2, 189.5, 197.9]] as const) wall(b, cap, O, a, c, ROOF_Y, PARAPET_Y + 0.05, d, e);
  for (const [a, c, d, e] of [[x0, x1, z0, z0 + 0.3], [x0, x1, z1 - 0.3, z1], [x0, x0 + 0.3, z0, z1], [x1 - 0.3, x1, z0, z1]] as const) block(cap, O, a, c, y - 0.4, y + 0.05, d, e);
  tint(b, cap, 0x7b7875);
  b.collider(X(x0), X(x1), Z(z0), Z(z1), ROOF_Y, y, true);
  machines(b, O, [[838, 849, 178.5, 187, ROOF_Y], [838, 849.5, 190, 206, ROOF_Y], [821, 836, 179, 200, ROOF_Y], [838.5, 849.5, 210, 227, ROOF_Y]]);
  yield 'roof';
  clearSolid(b, CASINO, O, 0, ROOF_Y - 0.6, [], 1.5);
  yield 'solid house';
  clearSolid(b, [[GATE.x + 1.05, GATE.z0], [819.5, GATE.z0], [819.5, GATE.z1], [GATE.x + 1.05, GATE.z1]], O, 0, ROOF_Y - 0.6, [], 1);
  // (in small squares: roofFloor's stand out over the stairs, and he hits his head there)
  clearSolid(b, CASINO, O, ROOF_Y - 0.6, ROOF_Y, [], 1, false);
  clearSolid(b, [[GATE.x + 1.05, GATE.z0], [819.5, GATE.z0], [819.5, GATE.z1], [GATE.x + 1.05, GATE.z1]], O, ROOF_Y - 0.6, ROOF_Y, [], 1, false);
  yield 'solid roof';

  // the stairs: treads, the solid flank under them, a balustrade with its two lines of light
  const S = STAIR;
  const rise = ROOF_Y / S.n;
  const [tread, flank, line] = [new Pile(), new Faces(O), new Pile()];
  for (let i = 0; i < S.n; i++) {
    const x = S.x0 + i * S.run;
    block(tread, O, x, x + S.run + 0.02, (i + 1) * rise - 0.2, (i + 1) * rise, S.z0 - 0.15, S.z1);
    b.collider(X(x), X(x + S.run), Z(S.z0 - 0.2), Z(S.z1), 0, (i + 1) * rise, false);
  }
  for (let i = 0; i < S.n; i += 3) {
    const x = S.x0 + i * S.run;
    b.collider(X(x), X(x + S.run * 3), Z(S.z1), Z(S.z1 + 0.16), 0, (i + 3) * rise + 1, true);
  }
  const [xa, xb] = [S.x0 - 0.2, head];
  for (const [z, turn] of [[S.z1 + 0.16, false], [S.z1, true]] as const) {
    const pts: V[] = [[xa, 0, z], [xb, turn ? 0 : ROOF_Y - 1.3, z], [xb, ROOF_Y + 1, z], [xa, 1, z]];
    if (turn) flank.quad(pts[1], pts[0], pts[3], pts[2], 1, 0, 0, 1);
    else {
      flank.tri([xa, 0, z], [S.x0 + 2.2, 0, z], [xb, ROOF_Y + 1, z], [0, 0], [0.2, 0], [1, 1]);
      flank.tri([S.x0 + 2.2, 0, z], [xb, ROOF_Y - 1.3, z], [xb, ROOF_Y + 1, z], [0.2, 0], [1, 0.7], [1, 1]);
      flank.tri([xa, 0, z], [xb, ROOF_Y + 1, z], [xa, 1, z], [0, 0], [1, 1], [0, 0.15]);
    }
  }
  // (and what is under it, set back and dark)
  flank.tri([S.x0 + 1.9, 0, S.z1 - 0.3], [xb, 0, S.z1 - 0.3], [xb, ROOF_Y - 1.2, S.z1 - 0.3], [0, 0], [1, 0], [1, 1]);
  flank.quad([xb, 0, S.z1 - 0.3], [xb, 0, S.z0], [xb, ROOF_Y - 0.4, S.z0], [xb, ROOF_Y - 0.4, S.z1 - 0.3]);
  flank.quad([xa, 1, S.z1 + 0.16], [xb, ROOF_Y + 1, S.z1 + 0.16], [xb, ROOF_Y + 1, S.z1], [xa, 1, S.z1]);
  flank.mesh(b, grey(b));
  // the landing, on two posts, and its rails
  const L = { x0: xb, x1: xb + S.landing, z0: S.z0 - 0.75, z1: S.z1 + 0.16 };
  block(tread, O, L.x0, L.x1, ROOF_Y - 0.4, ROOF_Y, L.z0, L.z1);
  b.collider(X(L.x0), X(L.x1), Z(L.z0), Z(L.z1), ROOF_Y - 0.4, ROOF_Y, false);
  const rails = new Pile();
  wall(b, rails, O, L.x1 - 0.12, L.x1, ROOF_Y, ROOF_Y + 1.05, S.z0 - 0.1, L.z1);
  wall(b, rails, O, L.x0, L.x1, ROOF_Y, ROOF_Y + 1.05, L.z1 - 0.12, L.z1);
  wall(b, rails, O, L.x1 - 0.22, L.x1, 0, ROOF_Y - 0.4, L.z1 - 0.3, L.z1 - 0.06);
  tint(b, rails, 0x6f6c6a);
  tint(b, tread, 0x9c9894);
  const z = S.z1 + 0.2;
  strip(line, glow, O, [[xa, 0.94, z], [xb, ROOF_Y + 0.94, z], [L.x1, ROOF_Y + 0.94, z]]);
  strip(line, glow, O, [[S.x0 + 2.2, 0.06, z], [xb, ROOF_Y - 1.24, z], [L.x1, ROOF_Y - 1.24, z]]);
  tint(b, line, 'urn');
  words(boards(b), O, 'ellis', [813.2, 8.7, BLOCK.z1 + 0.08], 1, 0, 1.15, { color: RED, font: SERIF });
  words(boards(b), O, 'island', [813.55, 7.35, BLOCK.z1 + 0.08], 1, 0, 1.15, { color: RED, font: SERIF });
  yield 'stairs';
}

// ---------------------------------------------------------------- the front

function* front(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [frame, line, bars] = [new Pile(), new Pile(), new Pile()];
  const [skin, pane, room, glassy, door] = Array.from({ length: 5 }, () => new Faces(O));
  // the big frame: uprights, head, the wall behind the column of light
  const F = FRAME;
  const back = 809;
  for (const [z0, z1, y0, y1] of [[F.z0, F.z0 + 0.4, 0, F.y], [F.z1 - 0.3, F.z1, 0, F.y], [F.z0, F.z1, F.y - 0.3, F.y], [F.z0, F.z1, 0, 0.35], [F.column, F.z1, 0.3, F.band], [F.z0, F.z1, F.band - 0.12, F.band + 0.05]] as const) block(frame, O, F.x + 0.12, back, y0, y1, z0, z1);
  for (const [z0, z1, y0, y1] of [[F.z0, F.z0 + 0.4, 0, F.y], [F.z1 - 0.3, F.z1, 0, F.y], [F.z0, F.z1, F.y - 0.3, F.y]] as const) block(frame, O, F.x - 0.18, F.x + 0.13, y0, y1, z0, z1);
  block(frame, O, F.x + 0.12, back, F.band, F.y, F.z0, F.z1);
  // (all of it solid down to the ground: no way in through the window)
  b.collider(X(F.x), X(back), Z(F.z0), Z(F.z1), 0, F.y, true);
  // the window: clear panes between dark uprights, and the room's picture behind it until the room itself is there
  glassy.quad([F.x + 0.3, 0.35, F.z0 + 0.4], [F.x + 0.3, 0.35, F.column], [F.x + 0.3, F.band, F.column], [F.x + 0.3, F.band, F.z0 + 0.4], 0, 2, 0, 1);
  for (let i = 1; i < 8; i++) block(bars, O, F.x + 0.18, F.x + 0.42, 0.35, F.band, F.z0 + 0.4 + i * 2.15 - 0.05, F.z0 + 0.4 + i * 2.15 + 0.05);
  block(bars, O, F.x + 0.2, F.x + 0.4, 3.0, 3.09, F.z0 + 0.4, F.column);
  room.quad([back + 0.14, 0.3, F.z0 + 0.5], [back + 0.14, 0.3, F.column], [back + 0.14, F.band - 0.2, F.column], [back + 0.14, F.band - 0.2, F.z0 + 0.5], 0, 1.45, 0, 1);
  room.mesh(b, windowRoom(b), false);
  yield 'big frame';

  // the small frame: the red panel with the badge, the doors in their recess, the column of light
  const G = GATE;
  const deep = DOOR.x;
  for (const [z0, z1, y0, y1] of [[G.z0, G.z0 + 0.4, 0, G.y], [G.z1 - 0.4, G.z1, 0, G.y], [G.z0, G.z1, G.y - 0.3, G.y]] as const) block(frame, O, G.x - 0.1, deep, y0, y1, z0, z1);
  block(frame, O, G.x + 0.13, deep, G.band - 0.1, G.y - 0.2, G.z0 + 0.3, G.z1 - 0.3);
  block(frame, O, G.x + 0.13, deep, 0, G.band, G.column, G.z1 - 0.3);
  block(frame, O, G.x + 0.13, deep, DOOR.h + 0.5, G.band, G.panel, G.column);
  const panel = new Pile();
  block(panel, O, G.x + 0.1, deep, 0, 3.7, G.z0 + 0.4, G.panel);
  tint(b, panel, 0x7a1a20);
  block(bars, O, G.x + 0.3, deep, 3.7, G.band - 0.1, G.z0 + 0.4, G.panel);
  // jambs, the head over the leaves, a lamp in the ceiling of the recess
  for (const s of [-1, 1]) block(bars, O, deep - 0.05, deep + 0.18, 0, DOOR.h + 0.2, DOOR.z + s * (DOOR.half + 0.1) - 0.1, DOOR.z + s * (DOOR.half + 0.1) + 0.1);
  block(bars, O, deep - 0.05, deep + 0.18, DOOR.h, DOOR.h + 0.5, G.panel, G.column);
  skin.quad([deep, 0, G.panel], [deep, 0, DOOR.z - DOOR.half - 0.2], [deep, DOOR.h + 0.5, DOOR.z - DOOR.half - 0.2], [deep, DOOR.h + 0.5, G.panel], 0, 0.02, 0, 0.4);
  skin.quad([deep, 0, DOOR.z + DOOR.half + 0.2], [deep, 0, G.column], [deep, DOOR.h + 0.5, G.column], [deep, DOOR.h + 0.5, DOOR.z + DOOR.half + 0.2], 0, 0.02, 0, 0.4);
  skin.mesh(b, grey(b));
  // (inside the hall's box: gone when the hall is there, src/gameplay/openings.ts)
  door.quad([deep + 0.14, 0, DOOR.z - DOOR.half], [deep + 0.14, 0, DOOR.z + DOOR.half], [deep + 0.14, DOOR.h, DOOR.z + DOOR.half], [deep + 0.14, DOOR.h, DOOR.z - DOOR.half]);
  door.mesh(b, leaves(b), false);
  const lamp = new Pile();
  block(lamp, O, G.x + 0.35, G.x + 0.75, DOOR.h + 0.44, DOOR.h + 0.49, G.panel + 0.5, G.column - 0.5);
  tint(b, lamp, 'lamp');
  glow.point(X(G.x + 0.4), DOOR.h + 0.3, Z(DOOR.z), new THREE.Color(WARM));
  for (const [z0, z1] of [[G.z0, G.panel + 0.05], [G.column - 0.05, G.z1]] as const) b.collider(X(G.x - 0.1), X(deep + 0.06), Z(z0), Z(z1), 0, G.y, true);
  b.collider(X(G.x - 0.1), X(deep), Z(G.panel), Z(G.column), DOOR.h + 0.45, G.y, true);
  tint(b, frame, 0x232227);
  tint(b, bars, 0x17181c);
  // light along the edges of both
  strip(line, glow, O, [[G.x - 0.13, 0.1, G.z0 + 0.12], [G.x - 0.13, G.y - 0.12, G.z0 + 0.12], [G.x - 0.13, G.y - 0.12, G.z1 - 0.12], [G.x - 0.13, 0.1, G.z1 - 0.12]]);
  strip(line, glow, O, [[F.x - 0.21, 0.1, F.z0 + 0.12], [F.x - 0.21, F.y - 0.12, F.z0 + 0.12], [F.x - 0.21, F.y - 0.12, F.z1 - 0.12], [F.x - 0.21, 0.1, F.z1 - 0.12]]);
  strip(line, null, O, [[F.x - 0.1, 0.1, F.z1 + 0.03], [F.x - 0.1, F.y - 0.12, F.z1 + 0.03]]);
  tint(b, line, 'urn');
  glassy.mesh(b, clear(b, 0x6f8a98, 0.2), false);
  yield 'small frame';

  // the two signs: a band over the window and a column down its south side, each one picture
  const L = { z0: F.z0 + 0.4, z1: F.z1 - 0.3, y0: 0.4, y1: F.y - 0.3 };
  const [lw, lh] = [L.z1 - L.z0, L.y1 - L.y0];
  const pages = (seed: number, block: number) => [
    { move: 'drift', change: 'blocks', paint: cards(seed, block) },
    { move: 'flow', change: 'wipe', paint: names(seed + 5, block * 1.15) },
    { move: 'drift', change: 'push', paint: cards(seed + 9, block * 1.3) },
    { move: 'rays', change: 'iris', paint: names(seed + 14, block * 0.9) },
  ] as const;
  const big = led(b, { w: lw, h: lh, px: 40, hold: 7, ahead: 3, pages: pages(4178, 86) });
  const v = (y: number): number => (y - L.y0) / lh;
  const u = (z: number): number => (z - L.z0) / lw;
  const part = (z0: number, z1: number, y0: number, y1: number): THREE.BufferGeometry => ledPart(O, [F.x, y0, z0], [F.x, y0, z1], [F.x, y1, z1], [F.x, y1, z0], u(z0), u(z1), v(y0), v(y1));
  big.on(part(L.z0, L.z1, F.band + 0.05, L.y1)).on(part(F.column + 0.05, L.z1, L.y0, F.band + 0.05));
  const M = { z0: G.z0 + 0.4, z1: G.z1 - 0.4, y0: 0.4, y1: G.y - 0.3 };
  const [mw, mh] = [M.z1 - M.z0, M.y1 - M.y0];
  const small = led(b, { w: mw, h: mh, px: 44, hold: 7, ahead: 3, pages: pages(1968, 82) });
  const bit = (z0: number, z1: number, y0: number, y1: number): THREE.BufferGeometry => ledPart(O, [G.x, y0, z0], [G.x, y0, z1], [G.x, y1, z1], [G.x, y1, z0], (z0 - M.z0) / mw, (z1 - M.z0) / mw, (y0 - M.y0) / mh, (y1 - M.y0) / mh);
  small.on(bit(M.z0, M.z1, G.band, M.y1)).on(bit(G.column, M.z1, M.y0, G.band));
  // the name on the red panel, and over the doors
  const sheet = boards(b);
  const round = sheet.cell(240, 240, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.45, 0.3, Math.PI - 0.3);
    g.stroke();
    type(g, 'ellis', w / 2, h * 0.32, w * 0.7, h * 0.3, { font: SERIF });
    type(g, 'island', w / 2, h * 0.57, w * 0.9, h * 0.3, { font: SERIF });
  });
  const c = (G.z0 + 0.4 + G.panel) / 2;
  const px = X(G.x + 0.05);
  sheet.quad(round, [px, 3.3, Z(c - 1.35)], [px, 3.3, Z(c + 1.35)], [px, 0.6, Z(c + 1.35)], [px, 0.6, Z(c - 1.35)]);
  words(sheet, O, 'CASINO', [G.x + 0.08, DOOR.h + 0.72, (G.panel + G.column) / 2], 0, 1, 0.5, { color: '#ffe6bc' });
  yield 'light';
}

// ---------------------------------------------------------------- the beer hall

function* yard(b: DistrictBuilder, glow: Glow): Generator<string> {
  const Y = YARD;
  const [steel, base, line, deckBoards] = [new Pile(), new Pile(), new Pile(), new Pile()];
  const [glassy, room, sheet, gableWall] = Array.from({ length: 4 }, () => new Faces(O));
  const [cx, half] = [(Y.x0 + Y.x1) / 2, (Y.x1 - Y.x0) / 2 + 0.25];
  const R = (half * half + Y.rise * Y.rise) / (2 * Y.rise);
  const arc = (x: number): number => Y.eaves + Y.rise - (R - Math.sqrt(Math.max(0, R * R - (x - cx) * (x - cx))));
  // the planter wall at the foot with its upright lamps; the glass over it, two rows of it, in light steel
  block(base, O, Y.x0 - 0.12, Y.x0 + 0.18, 0, Y.sill, Y.z0, Y.z1);
  block(base, O, Y.x0 - 0.12, Y.x1, 0, Y.sill, Y.z0 - 0.12, Y.z0 + 0.18);
  tint(b, base, 0x3a3836);
  for (let z = Y.z0 + 0.6; z < Y.z1 - 0.3; z += 1.3) block(line, O, Y.x0 - 0.16, Y.x0 - 0.12, 0.12, Y.sill - 0.08, z, z + 0.06);
  for (let x = Y.x0 + 0.7; x < Y.x1 - 0.3; x += 2.6) block(line, O, x, x + 0.06, 0.12, Y.sill - 0.08, Y.z0 - 0.16, Y.z0 - 0.12);
  tint(b, line, 'lamp');
  glassy.quad([Y.x0, Y.sill, Y.z0], [Y.x0, Y.sill, Y.z1], [Y.x0, Y.eaves, Y.z1], [Y.x0, Y.eaves, Y.z0]);
  glassy.quad([Y.x1, Y.sill, Y.z0], [Y.x0, Y.sill, Y.z0], [Y.x0, Y.eaves, Y.z0], [Y.x1, Y.eaves, Y.z0]);
  const nz = 12;
  for (let i = 0; i <= nz; i++) {
    const z = Y.z0 + (i * (Y.z1 - Y.z0)) / nz;
    const w = i % 3 ? 0.05 : 0.1;
    block(steel, O, Y.x0 - 0.1, Y.x0 + 0.16, Y.sill, Y.eaves, z - w, z + w);
  }
  const nx = 13;
  for (let i = 0; i <= nx; i++) {
    const x = Y.x0 + (i * (Y.x1 - Y.x0)) / nx;
    const w = i % 3 ? 0.05 : 0.1;
    block(steel, O, x - w, x + w, Y.sill, Y.eaves, Y.z0 - 0.1, Y.z0 + 0.16);
  }
  for (const y of [Y.sill + 0.06, 2.2, 3.45, 4.7, Y.glass, Y.eaves]) {
    const w = y > 5.9 || (y > 3 && y < 4) ? 0.12 : 0.05;
    block(steel, O, Y.x0 - 0.1, Y.x0 + 0.16, y - w, y + w, Y.z0, Y.z1);
    block(steel, O, Y.x0, Y.x1, y - w, y + w, Y.z0 - 0.1, Y.z0 + 0.16);
  }
  // the band of crosses under the eaves
  for (let i = 0; i < nz; i += 1.5) for (const s of [0, 1]) {
    const z = (k: number): number => Y.z0 + ((i + k * 1.5) * (Y.z1 - Y.z0)) / nz;
    steel.bar(at(Y.x0 + 0.03, s ? Y.eaves : Y.glass, z(0)), at(Y.x0 + 0.03, s ? Y.glass : Y.eaves, z(1)), 0.07, 4);
  }
  yield 'yard glass';
  // the room's picture, inside the room's box
  room.quad([Y.x0 + 0.3, Y.sill, Y.z0 + 0.5], [Y.x0 + 0.3, Y.sill, Y.z1], [Y.x0 + 0.3, Y.glass, Y.z1], [Y.x0 + 0.3, Y.glass, Y.z0 + 0.5], 0, 2, 0, 1);
  room.quad([Y.x1 - 0.4, Y.sill, Y.z0 + 0.5], [Y.x0 + 0.3, Y.sill, Y.z0 + 0.5], [Y.x0 + 0.3, Y.glass, Y.z0 + 0.5], [Y.x1 - 0.4, Y.glass, Y.z0 + 0.5], 0, 2, 0, 1);
  room.mesh(b, yardRoom(b), false);
  // the roof: slats on ribs, seen from both sides
  const n = 14;
  const xs = Array.from({ length: n + 1 }, (_, i) => cx - half + (i * 2 * half) / n);
  sheet.sheet([Y.z0 - 0.5, Y.z1 + 0.2].map((z) => xs.map((x): V => [x, arc(x), z])), 1.6, 3.2, true);
  sheet.mesh(b, slats(b));
  for (let k = 0; k <= 6; k++) {
    const z = Y.z0 + 0.05 + (k * (Y.z1 - Y.z0 - 0.2)) / 6;
    for (let i = 0; i < n; i++) {
      const [a, c] = [at(xs[i], arc(xs[i]) - 0.13, z), at(xs[i + 1], arc(xs[i + 1]) - 0.13, z)];
      const g = new THREE.BoxGeometry(a.distanceTo(c) + 0.04, 0.2, 0.12);
      steel.add(g, (a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2, 0, 0, Math.atan2(c.y - a.y, c.x - a.x));
    }
  }
  for (let i = 1; i < n; i += 2) block(steel, O, xs[i] - 0.04, xs[i] + 0.04, arc(xs[i]) - 0.12, arc(xs[i]) - 0.02, Y.z0, Y.z1);
  // the arch at each end: glass to the north with its bars, a wall to the south
  for (let i = 0; i < n; i++) {
    const [a, c] = [xs[i], xs[i + 1]];
    glassy.quad([c, Y.eaves, Y.z0], [a, Y.eaves, Y.z0], [a, arc(a), Y.z0], [c, arc(c), Y.z0]);
    for (const s of [1, -1]) gableWall.quad([s > 0 ? a : c, Y.eaves - 0.1, Y.z1 - 0.02 * s], [s > 0 ? c : a, Y.eaves - 0.1, Y.z1 - 0.02 * s], [s > 0 ? c : a, arc(s > 0 ? c : a), Y.z1 - 0.02 * s], [s > 0 ? a : c, arc(s > 0 ? a : c), Y.z1 - 0.02 * s], 0.1, 0.12, 0.4, 0.5);
    if (i % 2) block(steel, O, a - 0.05, a + 0.05, Y.eaves, arc(a), Y.z0 - 0.06, Y.z0 + 0.06);
  }
  gableWall.mesh(b, cream(b));
  yield 'yard roof';
  // solid: the glass, and the roof in steps a cat can walk
  b.collider(X(Y.x0 - 0.12), X(Y.x1), Z(Y.z0 - 0.12), Z(Y.z1 + 0.1), 0, Y.eaves, true);
  for (let i = 0; i < n; i++) b.collider(X(xs[i]), X(xs[i + 1]), Z(Y.z0 - 0.4), Z(Y.z1), Y.eaves - 0.02, Math.min(arc(xs[i]), arc(xs[i + 1])) + 0.05, false);
  // the letters on their scaffold, over the slope that looks at the road
  const sx = 800.9;
  const y0 = arc(sx);
  const s = boards(b);
  words(s, O, 'ELLIS ISLAND', [sx - 0.1, y0 + 1.25, 187.8], 0, 1, 1.55, { color: RED, font: HEAVY });
  words(s, O, 'CASINO • HOTEL • BREWERY', [sx - 0.1, y0 + 0.3, 187.8], 0, 1, 0.62, { color: '#ffffff' });
  for (let z = 180.4; z < 195.6; z += 1.45) {
    steel.bar(at(sx, y0 - 0.2, z), at(sx, y0 + 2.9, z), 0.045, 4);
    steel.bar(at(sx + 1.9, arc(sx + 1.9) - 0.1, z), at(sx, y0 + 2.6, z), 0.04, 4);
  }
  for (const h of [0.2, 1.1, 2]) steel.bar(at(sx, y0 + h, 180.4), at(sx, y0 + h, 195.2), 0.045, 4);
  glow.line(at(sx - 0.2, y0 + 1.2, 181), at(sx - 0.2, y0 + 1.2, 194.6), new THREE.Color(0xff3020));
  tint(b, steel, 0xb4b1a8);
  tint(b, deckBoards, 'wood');
  glassy.mesh(b, clear(b, 0x9cc0c4, 0.2), false);
  yield 'letters';
}

// ---------------------------------------------------------------- the bar on the roof

function* rooftop(b: DistrictBuilder, glow: Glow): Generator<string> {
  const { x0, x1, z0, z1 } = DECK;
  const y = ROOF_Y;
  const [wood, dark, steel, red, tan, lamp] = Array.from({ length: 6 }, () => new Pile());
  for (let z = z0; z < z1 - 0.05; z += 0.3) block(wood, O, x0, x1, y, y + 0.035, z, z + 0.27);
  // the pavilion: four posts, a flat tan roof; the counter under it with its bottles
  const P = { x0: 824.6, x1: 834.6, z0: 207.4, z1: 211.8 };
  for (const x of [P.x0, P.x1]) for (const z of [P.z0, P.z1]) wall(b, tan, O, x - 0.2, x + 0.2, y, y + 2.9, z - 0.2, z + 0.2);
  block(tan, O, P.x0 - 0.8, P.x1 + 0.8, y + 2.9, y + 3.35, P.z0 - 0.6, P.z1 + 0.8);
  wall(b, tan, O, P.x0, P.x1, y, y + 2.9, P.z0 - 0.15, P.z0 + 0.15);
  wall(b, dark, O, P.x0 + 0.8, P.x1 - 0.8, y, y + 1.06, 210.2, 210.8);
  block(wood, O, P.x0 + 0.65, P.x1 - 0.65, y + 1.06, y + 1.13, 210.05, 210.95);
  block(lamp, O, P.x0 + 0.9, P.x1 - 0.9, y + 0.98, y + 1.01, 210.82, 210.86);
  for (const h of [1.2, 1.6, 2]) block(wood, O, P.x0 + 1.2, P.x1 - 1.2, y + h, y + h + 0.05, P.z0 + 0.15, P.z0 + 0.42);
  const bottles = [new Pile(), new Pile(), new Pile()];
  for (let i = 0; i < 66; i++) bottles[i % 3].add(new THREE.CylinderGeometry(0.035, 0.045, 0.27, 6), X(P.x0 + 1.35 + (i % 22) * 0.35), y + 1.25 + Math.floor(i / 22) * 0.4 + 0.13, Z(P.z0 + 0.28));
  tint(b, bottles[0], 0xb8742a);
  tint(b, bottles[1], 0x2f6a44);
  tint(b, bottles[2], 0xdfe6ea);
  for (let x = P.x0 + 1.4; x < P.x1 - 1; x += 1.15) {
    dark.add(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 12), X(x), y + 0.76, Z(211.5));
    steel.add(new THREE.CylinderGeometry(0.03, 0.16, 0.74, 8), X(x), y + 0.37, Z(211.5));
    b.collider(X(x) - 0.17, X(x) + 0.17, Z(211.5) - 0.17, Z(211.5) + 0.17, y, y + 0.72, true);
  }
  for (const x of [827, 829.6, 832.2]) {
    block(lamp, O, x - 0.5, x + 0.5, y + 2.86, y + 2.9, 209.4, 209.6);
    glow.point(X(x), y + 2.6, Z(210), new THREE.Color(WARM));
  }
  yield 'pavilion';
  b.shopSpots.push({ kind: 'bar', catalog: 'ei-deck', position: b.toWorld(X(P.x0 + 1.4), y, Z(211.6)), end: b.toWorld(X(P.x1 - 1.4), y, Z(211.6)), radius: 1.8, label: 'The Deck (Ellis Island)', hint: 'a sunset spritz, smoked wings, the view' });
  // low tables and sofas, umbrellas, the rail with its red line
  for (const [i, [x, z]] of ([[825, 215], [829.6, 215.2], [834.2, 215], [829.6, 219.2], [834, 219]] as const).entries()) {
    wall(b, dark, O, x - 0.45, x + 0.45, y, y + 0.46, z - 0.35, z + 0.35);
    for (const s of [-1, 1]) {
      const [a, c] = [x + s * 1.25 - 0.42, x + s * 1.25 + 0.42];
      block(tan, O, a, c, y, y + 0.42, z - 0.85, z + 0.85);
      block(tan, O, s > 0 ? c - 0.16 : a, s > 0 ? c : a + 0.16, y + 0.42, y + 0.86, z - 0.85, z + 0.85);
      b.collider(X(a), X(c), Z(z - 0.85), Z(z + 0.85), y, y + 0.42, true);
      b.seat({ kind: 'bench', x: X(x + s * 1.15), y, z: Z(z + (i % 2 ? 0.4 : -0.4)), h: 0.44, yaw: (-s * Math.PI) / 2, furniture: true, reach: 1.4 });
    }
    if (i % 2) continue;
    steel.add(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), X(x), y + 1.7, Z(z));
    red.add(new THREE.ConeGeometry(1.7, 0.6, 8), X(x), y + 3.05, Z(z), 0, 0.39);
  }
  tint(b, red, 0xa81f26);
  const rail = (a: P, c: P): void => {
    const [w, d] = [Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1])];
    const n = Math.max(1, Math.round(Math.hypot(w, d) / 1.5));
    for (let i = 0; i <= n; i++) block(steel, O, a[0] + ((c[0] - a[0]) * i) / n - 0.03, a[0] + ((c[0] - a[0]) * i) / n + 0.03, y, y + 1.06, a[1] + ((c[1] - a[1]) * i) / n - 0.03, a[1] + ((c[1] - a[1]) * i) / n + 0.03);
    for (const h of [0.3, 0.55, 0.8, 1.06]) steel.bar(at(a[0], y + h, a[1]), at(c[0], y + h, c[1]), 0.016, 4);
    b.collider(X(Math.min(a[0], c[0]) - 0.05), X(Math.max(a[0], c[0]) + 0.05), Z(Math.min(a[1], c[1]) - 0.05), Z(Math.max(a[1], c[1]) + 0.05), y, y + 1.06, true);
  };
  rail([x0, z0], [x0, z1]);
  rail([x1, z0], [x1, z1]);
  rail([825.8, z1], [x1, z1]);
  const edge = new Pile();
  strip(edge, glow, O, [[x0, y + 1.12, z0], [x0, y + 1.12, z1]], 0.05, 0xff3020);
  strip(edge, glow, O, [[x1, y + 1.12, z0], [x1, y + 1.12, z1], [825.8, y + 1.12, z1]], 0.05, 0xff3020);
  tint(b, edge, 'ribbon');
  // bulbs from the pavilion to the rail
  for (const x of [825.6, 829.6, 833.6]) for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    lamp.add(new THREE.SphereGeometry(0.05, 6, 4), X(x), y + 2.9 - Math.sin(t * Math.PI) * 0.35, Z(P.z1 + t * (z1 - P.z1)));
    if (i % 3 === 1) glow.point(X(x), y + 2.7, Z(P.z1 + t * (z1 - P.z1)), new THREE.Color(0xffcf90));
  }
  for (const x of [825.6, 829.6, 833.6]) steel.add(new THREE.CylinderGeometry(0.035, 0.035, 2.9, 6), X(x), y + 1.45, Z(z1));
  words(boards(b), O, 'THE DECK', [829.6, y + 2.98, P.z1 + 0.82], 1, 0, 0.3, { color: '#ffe0a8' });
  tint(b, wood, 0x8a5f3c);
  tint(b, dark, 0x2a2826);
  tint(b, steel, 0x8f9294);
  tint(b, tan, 0xb7a68c);
  tint(b, lamp, 'lamp');
  standers(b, 'ellis-deck', [{ x: X(827.2), y: y + 0.02, z: Z(212.4), yaw: Math.PI, pose: 'talk' }, { x: X(831.4), y: y + 0.02, z: Z(212.6), yaw: Math.PI - 0.5, pose: 'pockets' }, { x: X(829.6), y: y + 0.02, z: Z(208.8), yaw: 0, pose: 'free' }, { x: X(827.2), y: y + 0.02, z: Z(217.2), yaw: 2.4, pose: 'phone' }]);
  yield 'deck';
}

// ---------------------------------------------------------------- the garage

function* garage(b: DistrictBuilder, glow: Glow): Generator<string> {
  const { n, rise, rail } = GARAGE_LEVELS;
  const pts = outward(GARAGE);
  const [dark, white, top] = [new Faces(O), new Faces(O), new Faces(O)];
  for (let k = 0; k < n; k++) dark.band(pts, k * rise + (k ? rail : 0), (k + 1) * rise - 0.4, 12, rise - 0.4, { closed: true, whole: 4 });
  dark.mesh(b, parked(b));
  yield 'decks';
  for (let i = 0; i < pts.length; i++) {
    const [a, c] = [pts[i], pts[(i + 1) % pts.length]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [ux, uz] = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
    const hidden = Math.abs((a[0] + c[0]) / 2 - 851) < 0.3; // (the casino stands before its lower decks)
    for (let k = 1; k <= n; k++) if (!hidden || k > 2) white.bar((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, ux, uz, l / 2 + 0.16, 0.16, k * rise - 0.45, k * rise + rail, 6);
    if (!hidden) for (let s = 0.4; s < l; s += Math.max(4, l / Math.round(l / 8.6))) white.bar(a[0] + ux * s, a[1] + uz * s, ux, uz, 0.3, 0.12, 0, n * rise, 6);
    yield 'rails';
  }
  white.mesh(b, stucco(b, 'ellis white', { day: '#e9e6de', night: '#55503f', cap: '#cfcac0', foot: '#bdb7aa', wash: '255,220,160', power: 0.62 }));
  top.deck(GARAGE, n * rise, 8);
  top.mesh(b, flatRoof(b, 'ellis parking', '#b9b5ac'));
  // cars nobody took down again, lamp posts
  const [post, head] = [new Pile(), new Pile()];
  for (const [x, z] of [[862, 192], [888, 192], [862, 214], [888, 214]] as const) {
    wall(b, post, O, x - 0.09, x + 0.09, n * rise, n * rise + 5, z - 0.09, z + 0.09);
    block(head, O, x - 0.8, x + 0.8, n * rise + 5, n * rise + 5.12, z - 0.16, z + 0.16);
    glow.point(X(x), n * rise + 4.9, Z(z), new THREE.Color(0xfff0d0));
  }
  tint(b, post, 'steel');
  tint(b, head, 'lamp');
  const s = boards(b);
  words(s, O, 'ELLIS ISLAND', [850.75, n * rise - 0.35, 201], 0, 1, 1.05, { color: RED, font: HEAVY });
  words(s, O, 'ELLIS ISLAND CASINO', [890, n * rise - 0.38, 226.75], 1, 0, 1, { color: RED, font: HEAVY });
  // the way in for cars, its gate down: full tonight
  const gate = s.cell(420, 176, (g, w, h) => {
    fill(g, '#8f9498', 0, 0, w, h);
    for (let y = 0; y < h; y += 9) fill(g, y % 18 ? '#7d8286' : '#a4a9ac', 0, y, w, 8);
    fill(g, '#b81e24', w * 0.12, h * 0.26, w * 0.76, h * 0.46);
    type(g, 'GARAGE FULL', w / 2, h * 0.42, w * 0.68, h * 0.2, { font: HEAVY });
    type(g, 'THE DOORS ARE ON KOVAL LANE', w / 2, h * 0.61, w * 0.68, h * 0.1, { font: SANS, color: '#ffe0a0' });
  });
  const gz = Z(226.9);
  s.quad(gate, [X(878), 2.5, gz], [X(884.4), 2.5, gz], [X(884.4), 0, gz], [X(878), 0, gz]);
  yield 'garage top';
  clearSolid(b, GARAGE, O, 0, n * rise + rail, [], 3);
  yield 'solid garage';
}

// ---------------------------------------------------------------- the hotel

function* hotel(b: DistrictBuilder, glow: Glow): Generator<string> {
  const H = HOTEL_FLOORS;
  const top = H.n * H.rise;
  const [walls, roof, trim, plain] = Array.from({ length: 4 }, () => new Faces(O));
  dress(HOTEL, 0, top, top, () => walls, 4 * 3.9);
  walls.mesh(b, roomWall(b, 'ellis', { wall: '#ece2cb', night: '#4a4030', trim: '#4a342a', band: '#b9a98a', glass: '#2b3138', stone: ['#6e3f34', '#7d4a3c', '#5e342c', '#8a5648'], ac: '#4a4540', floors: 3, cols: 4, power: 0.8 }));
  yield 'rooms';
  hip(roof, trim, { x0: 810.3, x1: 888.6, z0: 250.9, z1: 267.5, y: top, rise: H.roof });
  hip(roof, trim, { x0: 810.9, x1: 889.1, z0: 328.2, z1: 345.2, y: top, rise: H.roof });
  gable(roof, null, trim, { x0: 820.9, x1: 837.5, z0: 260, z1: 336, y: top, rise: H.roof }, 'z');
  roof.mesh(b, shingle(b, 'ellis', ['#8a6f52', '#7d6449', '#967a5c', '#84694d']));
  yield 'hotel roof';
  // the roof over the drive between the houses, on lit posts, and the flat one before the hotel's own door
  const D = PORTE;
  const posts = new Pile();
  const line = new Pile();
  plain.band(outward([[D.x0, D.z0], [D.x1, D.z0], [D.x1, D.z1], [D.x0, D.z1]]), D.y0, D.y1, 12, 6, { closed: true, from: 0.3 });
  plain.deck([[D.x0, D.z0], [D.x1, D.z0], [D.x1, D.z1], [D.x0, D.z1]], D.y1, 8);
  for (const x of [824.3, 829.6, 834.9]) for (const z of [232.6, 243.6, 249.4]) {
    if (x > 829 && z < 233 && x < 830) continue;
    wall(b, posts, O, x - 0.42, x + 0.42, 0, D.y0, z - 0.42, z + 0.42);
    for (const s of [-1, 1]) block(line, O, x + s * 0.43 - 0.02, x + s * 0.43 + 0.02, 0.5, D.y0 - 0.3, z - 0.04, z + 0.04);
    glow.point(X(x), D.y0 - 0.6, Z(z), new THREE.Color(WARM));
  }
  plain.mesh(b, cream(b));
  const under = new Faces(O);
  under.deck([[D.x0, D.z0], [D.x1, D.z0], [D.x1, D.z1], [D.x0, D.z1]], D.y0, 4, true);
  tint(b, under, 'soffit');
  b.collider(X(D.x0), X(D.x1), Z(D.z0), Z(D.z1), D.y0, D.y1, true);
  const L = LOBBY_ROOF;
  block(posts, O, L.x0, L.x1, L.y0 + 0.1, L.y1, L.z0, L.z1);
  const slat = new Pile();
  for (let i = 0; i < 5; i++) {
    const [y, o] = [L.y0 + 0.08 + i * 0.16, 0.06];
    block(slat, O, L.x0 - o, L.x1, y, y + 0.12, L.z0 - o, L.z0);
    block(slat, O, L.x0 - o, L.x1, y, y + 0.12, L.z1, L.z1 + o);
    block(slat, O, L.x0 - o, L.x0, y, y + 0.12, L.z0, L.z1);
  }
  tint(b, slat, 'white');
  const [dark, lamps] = [new Pile(), new Pile()];
  for (const z of [293, 303]) {
    wall(b, dark, O, 810.2, 810.4, 0, L.y0 + 0.1, z - 0.1, z + 0.1);
    wall(b, dark, O, 809.9, 810.7, 0, 0.7, z - 0.4, z + 0.4);
  }
  for (const x of [811.5, 815, 818.5]) for (const z of [293.4, 297.9, 302.4]) block(lamps, O, x - 0.5, x + 0.5, L.y0 + 0.05, L.y0 + 0.1, z - 0.12, z + 0.12);
  tint(b, dark, 0x3a2c24);
  tint(b, lamps, 'lamp');
  tint(b, line, 'lamp');
  tint(b, posts, 0xddd0b4);
  tint(b, trim, 0x4a352a);
  b.collider(X(L.x0), X(L.x1), Z(L.z0), Z(L.z1), L.y0, L.y1, true);
  const s = boards(b);
  // the hotel's door by the flat roof: shut, and it says where to go
  const shut = s.cell(300, 210, (g, w, h, night) => {
    fill(g, night ? '#5a4630' : '#5b5148', 0, 0, w, h);
    for (const x of [0, w / 3, (w * 2) / 3, w - 8]) fill(g, '#2c1f18', x, 0, 8, h);
    fill(g, '#2c1f18', 0, 0, w, 10);
    fill(g, '#2c1f18', 0, h - 16, w, 16);
    fill(g, '#f4eede', w * 0.36, h * 0.24, w * 0.29, h * 0.4);
    type(g, 'CHECK IN', w * 0.505, h * 0.32, w * 0.25, h * 0.1, { font: HEAVY, color: '#a81f26' });
    type(g, 'INSIDE THE CASINO', w * 0.505, h * 0.45, w * 0.26, h * 0.08, { color: '#2a2420' });
    type(g, 'KOVAL LANE DOORS', w * 0.505, h * 0.56, w * 0.26, h * 0.08, { color: '#2a2420' });
  });
  const dx = X(820.72);
  s.quad(shut, [dx, 2.5, Z(295.4)], [dx, 2.5, Z(299.2)], [dx, 0, Z(299.2)], [dx, 0, Z(295.4)]);
  words(s, O, 'HOTEL ELLIS ISLAND', [L.x0 - 0.08, L.y0 + 0.28, 297.9], 0, 1, 0.36, { color: '#5a2a1e' });
  yield 'canopies';
  clearSolid(b, HOTEL, O, 0, top + 1, [], 1.5);
  b.building(X(850), Z(290), 78, 94, '#ece2cb', 'Ellis Island Hotel');
  yield 'solid hotel';
}

// ---------------------------------------------------------------- the grounds

function* grounds(b: DistrictBuilder, glow: Glow): Generator<string> {
  const paved = new Faces(O);
  paved.deck([[791.7, 176.2], [797.2, 176.2], [797.2, 208], [791.7, 208]], PAVED_Y, 3);
  paved.deck([[797.2, 206.3], [808.6, 206.3], [808.6, 208.1], [797.2, 208.1]], PAVED_Y, 3);
  paved.deck([[808, 229.6], [823.4, 229.6], [823.4, 234.2], [808, 234.2]], PAVED_Y, 3);
  paved.mesh(b, forecourt(b, '#c4bfb4', '#a8a296'), false);
  yield* beds(b, O, SHRUBS, '#a08a6c');
  yield 'paving';
  // handrails on both sides of the way to the doors
  const rail = new Pile();
  for (const z of [GATE.panel - 0.35, GATE.column + 0.55]) {
    for (const x of [792.9, 794.7, 796.5]) block(rail, O, x - 0.03, x + 0.03, 0, 1, z - 0.03, z + 0.03);
    for (const y of [0.5, 1]) rail.bar(at(792.9, y, z), at(796.5, y, z), 0.028, 6);
    b.collider(X(792.85), X(796.55), Z(z - 0.05), Z(z + 0.05), 0, 1, true);
  }
  tint(b, rail, 0xb9bcbe);

  // the sign by the road: a tan post that opens like a Y, the round badge, three bars of orange light at each side, the screen on top
  const { x, z } = PYLON;
  const tan = new Faces(O);
  const w = 0.55;
  const shape: P[] = [[-0.75, 0], [0.75, 0], [0.75, 4.6], [2.35, 6.4], [2.35, 7.9], [-2.35, 7.9], [-2.35, 6.4], [-0.75, 4.6]];
  for (const s of [1, -1]) {
    const v = ([a, y]: P): V => [x + a * s, y, z + w * s];
    tan.quad(v(shape[0]), v(shape[1]), v(shape[2]), v(shape[7]), 0, 0.1, 0, 0.6);
    tan.quad(v(shape[7]), v(shape[2]), v(shape[3]), v(shape[6]), 0, 0.1, 0.6, 0.8);
    tan.quad(v(shape[6]), v(shape[3]), v(shape[4]), v(shape[5]), 0, 0.1, 0.8, 0.95);
  }
  for (let i = 1; i < shape.length - 1; i++) {
    const [p, q] = [shape[i], shape[i + 1]];
    if (i !== 4) tan.quad([x + p[0], p[1], z + w], [x + p[0], p[1], z - w], [x + q[0], q[1], z - w], [x + q[0], q[1], z + w], 0, 0.05, 0.2, 0.6);
  }
  tan.quad([x - 0.75, 0, z - w], [x - 0.75, 0, z + w], [x - 0.75, 4.6, z + w], [x - 0.75, 4.6, z - w], 0, 0.05, 0, 0.6);
  tan.mesh(b, stucco(b, 'ellis tan', { day: '#b39a78', night: '#4a3c2a', cap: '#a08866', foot: '#8c765a', wash: '255,200,130' }));
  b.collider(X(x - 0.75), X(x + 0.75), Z(z - w), Z(z + w), 0, 7.9, true);
  const [box, bars] = [new Pile(), new Pile()];
  block(box, O, x - 2.6, x + 2.6, 7.9, 8.2, z - 0.72, z + 0.72);
  block(box, O, x - 2.4, x + 2.4, 8.2, 13.4, z - 0.6, z + 0.6);
  for (const s of [-1, 1]) for (const [i, len] of [1.15, 0.95, 0.7].entries()) for (const f of [-1, 1]) block(bars, O, s > 0 ? x + 1.3 : x - 1.3 - len, s > 0 ? x + 1.3 + len : x - 1.3, 7.36 - i * 0.42, 7.62 - i * 0.42, z + f * (w + 0.13) - 0.12, z + f * (w + 0.13) + 0.12);
  tint(b, box, 0x33251c);
  const orange = new Pile();
  tint(b, bars, 'urn');
  tint(b, orange, 'urn');
  const s = boards(b);
  const round = s.cell(260, 260, badge);
  for (const f of [1, -1]) {
    const q = (a: number, y: number): [number, number, number] => [X(x + a * f), y, Z(z + (w + 0.2) * f)];
    s.quad(round, q(-1.2, 7.9), q(1.2, 7.9), q(1.2, 5.5), q(-1.2, 5.5));
  }
  const screen = led(b, { w: 4.5, h: 4.9, px: 62, hold: 7, pages: [
    { move: 'rays', change: 'fade', paint: bill('$5 BLACKJACK', 'WE PAY 3 TO 2', '#7a1016') },
    { move: 'drift', change: 'wipe', paint: bill('BEER GARDEN', 'THE FRONT YARD  •  OPEN LATE', '#2a120c') },
    { move: 'sparkle', change: 'push', paint: bill('KARAOKE', 'EVERY NIGHT  •  EVERY KEY', '#3a0f4a') },
    { move: 'still', change: 'blinds', paint: bill('RIBS & BREWS', 'SMOKED OUT BACK SINCE BREAKFAST', '#5a1a0c') },
  ] });
  screen.face(X(x), 10.8, Z(z + 0.62), 0).face(X(x), 10.8, Z(z - 0.62), Math.PI);
  glow.point(X(x), 7, Z(z + 1), new THREE.Color(0xff8a3a));
  yield 'pylon';

  const palms = new Foliage();
  for (const [i, [px, pz, h]] of PALMS.entries()) {
    palms.palm(X(px), 0, Z(pz), h, i * 7 + 3);
    b.collider(X(px) - 0.3, X(px) + 0.3, Z(pz) - 0.3, Z(pz) + 0.3, 0, h, true);
  }
  const green = palms.mesh(foliageMaterial(b));
  if (green) b.root.add(green);
  standers(b, 'ellis-doors', [{ x: X(794.6), y: 0, z: Z(200.6), yaw: 1.2, pose: 'phone' }, { x: X(794), y: 0, z: Z(207.2), yaw: 2.2, pose: 'talk' }, { x: X(794.9), y: 0, z: Z(207.6), yaw: -1, pose: 'free' }]);
  yield* finishBoards(b);
  yield 'grounds';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-ellis-island',
    zone: 'Ellis Island',
    origin: ORIGIN,
    site: { x0: 791, x1: 904, z0: 174, z1: 347 },
    seenFrom: 330,
    near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 45000, geometryMB: 2.4, canvasMB: 26 },
    pieces: [house, front, yard, rooftop, garage, hotel, grounds],
  });
}
