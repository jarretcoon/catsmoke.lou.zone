// The Strat at street level: the canopy and the lit panels along the whole front, the porte-cochere with its piers, its screen and its ceiling, the round
// foot of the tower with the street door, the screen and the name between its legs, and the plaza with its planters, its beds and the LOOK! figures.
// Numbers: heroStratPlan.ts. Pictures: heroStratArt.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { footprintBoxes } from '../world/buildingGen.ts';
import { palmCrown } from '../world/clippedGreen.ts';
import { DECK_TILE_M, rooftopPlant } from '../world/stripGround.ts';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Faces } from './heroFaces.ts';
import type { P3 } from './heroFaces.ts';
import { paint, washed } from './heroLinqKit.ts';
import { lit, mesh, picture, std } from './heroParisKit.ts';
import { PAGES, WALLS, band, fence, floorView, name, panels, poster, walls } from './heroStratArt.ts';
import { LEG, LEG_ANGLES, PODIUM_M, TOWER } from './heroStratFacts.ts';
import * as S from './heroStratPlan.ts';
import type { P } from './heroStratPlan.ts';
import { led } from './ledBoards.ts';
import { leafBlob } from './leafBlob.ts';
import { deck, edges, type Pt } from './mandalayHeroKit.ts';
import { HEAVY, SANS, Sheet, fill, type } from './placeKit.ts';
import type { Cell } from './placeKit.ts';
import { DATE, FAN, SHRUB, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { hang, letterFace, placed, solidShape } from './signLetters.ts';
import { standers } from './standers.ts';

const X = (x: number): number => x - S.ORIGIN.x;
const Z = (z: number): number => z - S.ORIGIN.z;
const at = (line: readonly P[]): P[] => line.map(([x, z]) => [X(x), Z(z)]);
const up = (p: P, y: number): P3 => [X(p[0]), y, Z(p[1])];

// the paints of the place, by eye from the photographs
const CREAM = 0xe2dac7;
const TAN = 0xb79d74;
const EDGE = 0x8f8068;
const DARK = 0x23262b;
const STEEL = 0xc4c8cb;
const STONE = 0xd6cebd;
const WARM = 0xfff0c4;
const ICE = 0xd9f1ff;
const BLUE = 0x3fa9ff;

interface Mats {
  /** Everything without a picture. */
  plain: THREE.Material;
  metal: THREE.Material;
  /** Lights that are on day and night, and those that come on at dusk. */
  glow: THREE.Material;
  lamp: THREE.Material;
  walls: THREE.Material;
  /** The same pictures behind glass: the drum, the street windows. */
  glass: THREE.Material;
  panels: THREE.MeshStandardMaterial;
  leaves: THREE.Material;
  name: THREE.Material;
  nameEdge: THREE.Material;
}
const made = new WeakMap<DistrictBuilder, Mats>();
function mats(b: DistrictBuilder): Mats {
  let m = made.get(b);
  if (m) return m;
  const [day, night] = [false, true].map((dark) => {
    const t = picture(b, WALLS, WALLS, (g) => walls(g, dark), false);
    t.wrapS = THREE.RepeatWrapping;
    return t;
  });
  const ribbon = lit(b, { map: picture(b, 256, 256, (g) => panels(g, false)), emissiveMap: picture(b, 256, 256, (g) => panels(g, true)), roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide }, 0, 0.95);
  // the lamps behind the panels go through white, blue and violet, slowly
  const tones = [0x2f8dff, 0x2fc0ff, 0xd67bff, 0x5a7bff, 0xdff0ff].map((c) => new THREE.Color(c));
  b.every((_dt, t) => {
    const k = (t / 24) % tones.length;
    const i = Math.floor(k);
    ribbon.emissive.copy(tones[i]).lerp(tones[(i + 1) % tones.length], Math.max(0, (k - i) * 3 - 2));
  });
  m = {
    plain: washed(b, { roughness: 0.86 }, 0.2),
    metal: washed(b, { roughness: 0.34, metalness: 0.65 }, 0.16),
    glow: b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true })),
    lamp: paint(b, { roughness: 0.6 }, 0.1, 1.05, 1),
    walls: lit(b, { map: day, emissiveMap: night, roughness: 0.84, vertexColors: true }, 0, 0.92),
    glass: lit(b, { map: day, emissiveMap: night, roughness: 0.16, metalness: 0.35, vertexColors: true }, 0, 1),
    panels: ribbon,
    leaves: std(b, { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }),
    name: letterFace(b, { color: 0x1d6cb6, glow: 0x4ab6ff, night: 0.92, day: 0.08 }),
    nameEdge: std(b, { color: 0x4f8fc0, roughness: 0.5 }),
  };
  made.set(b, m);
  return m;
}

/** Everything the front is made of, gathered while it is built: one mesh to each paint, made at the end (finish). */
class Kit {
  readonly plain = new Faces();
  readonly metal = new Faces();
  readonly glow = new Faces();
  readonly lamp = new Faces();
  readonly walls = new Faces();
  readonly glass = new Faces();
  readonly panels = new Faces();
}
const kits = new WeakMap<DistrictBuilder, Kit>();
function kitOf(b: DistrictBuilder): Kit {
  let k = kits.get(b);
  if (!k) kits.set(b, (k = new Kit()));
  return k;
}
/** The last piece: what the others gathered becomes meshes. */
export function* finish(b: DistrictBuilder): Generator<string> {
  const [k, m] = [kitOf(b), mats(b)];
  k.plain.mesh(b, m.plain);
  yield 'strat plaster';
  k.metal.mesh(b, m.metal);
  k.panels.mesh(b, m.panels);
  k.walls.mesh(b, m.walls);
  yield 'strat walls';
  k.glass.mesh(b, m.glass, false);
  k.glow.mesh(b, m.glow, false);
  k.lamp.mesh(b, m.lamp, false);
  yield 'strat lights';
}

/** Solid boxes under an outline given in world metres. */
function solid(b: DistrictBuilder, ring: readonly P[], y0: number, y1: number, wall = true): void {
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: at(ring) as Pt[], h: [] })) b.collider(x0, x1, z0, z1, y0, y1, wall);
}

/** Points every `step` metres or so along a line, both ends kept. */
function paced(line: readonly P[], step: number): P[] {
  const lens = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
  const whole = lens.reduce((s, l) => s + l, 0);
  const n = Math.max(1, Math.round(whole / step));
  return Array.from({ length: n + 1 }, (_, k) => {
    let s = (whole * k) / n;
    let i = 0;
    while (i < lens.length - 1 && s > lens[i]) s -= lens[i++];
    const f = Math.min(1, s / lens[i]);
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f] as P;
  });
}

/** The canopy along a line: its thin edge, the lit slope over it, and the lamps in its underside. */
function canopy(k: Kit, line: readonly P[], lamps = 3): void {
  const { under, edge, wall, out } = S.CANOPY;
  const [back, front] = [at(S.out(line, 0.1)), at(S.out(line, out))];
  k.plain.shelf(back, front, under, false, 0xa89a80);
  k.plain.wall(front, under, edge, { c: EDGE });
  k.walls.wall(front, edge, wall, { ...band('trough') }, back);
  for (const p of paced(S.out(line, out * 0.55), lamps).slice(1, -1)) k.glow.box(X(p[0]), under - 0.03, Z(p[1]), 0.34, 0.06, 0.34, 0.5, WARM);
}

// ---- the building

export function* podium(b: DistrictBuilder, ring: readonly P[]): Generator<string> {
  const k = kitOf(b);
  const g = band('ground');
  const same = (p: readonly number[], q: readonly number[]): boolean => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 0.01;
  const fronts = [S.NORTH, S.BEND, S.STRAIGHT, S.CURVE, S.EAST_WING, S.WEST_WING, S.WEST_END, S.GATE, ...S.PIERS.map((r) => [...r, r[0]])];
  // the sides nobody walks past: plain panels, two courses of them
  for (const e of edges(ring as Pt[])) {
    if (fronts.some((l) => S.off(l, e.p) < 0.5 && S.off(l, e.q) < 0.5)) continue; // (drawn below, each its own way)
    const l = at([e.p, e.q]);
    const line = (l[1][1] - l[0][1]) * e.n[0] - (l[1][0] - l[0][0]) * e.n[1] > 0 ? l : [l[1], l[0]];
    k.walls.wall(line, 0, 7, band('panel'));
    k.walls.wall(line, 7, PODIUM_M, band('panel'));
  }
  // the north wing: a cream wall with the blue-lined windows in it, the canopy, and over it panels, the open truss and the rounded end
  const wing = [...S.NORTH, ...S.BEND.slice(1), ...S.STRAIGHT.slice(1), ...S.CURVE.slice(1)];
  k.walls.wall(at(wing), 0, S.CANOPY.under, g);
  canopy(k, wing, 2.4);
  for (const l of [paced(S.BEND.slice(0, 2), 4).slice(1, -1), paced(S.STRAIGHT, 4).slice(1, 6), paced(S.NORTH, 4).slice(3, -1)]) {
    const line = at(S.out(l, 0.08));
    k.glass.wall(line, 0.9, 3.7, band('windows'));
    k.plain.wall(at(S.out(l, 0.16)), 0.72, 0.9, { c: TAN });
    k.plain.wall(at(S.out(l, 0.16)), 3.7, 3.86, { c: TAN });
  }
  k.walls.wall(at([...S.NORTH, S.BEND[1]]), S.CANOPY.wall, PODIUM_M, band('panel'));
  const end = S.BEND.slice(1);
  k.walls.wall(at(S.out(end, 0.5)), S.CANOPY.wall, 15.6, band('truss'));
  k.plain.shelf(at(S.out(end, -0.8)), at(S.out(end, 0.7)), 15.6, true, STONE);
  for (const y of [10.8, 13.2, 15.4]) k.plain.wall(at(S.out(end, 0.62)), y, y + 0.22, { c: EDGE });
  k.walls.wall(at(S.STRAIGHT), S.CANOPY.wall, PODIUM_M, band('truss'));
  {
    const n = Math.round(paced(S.STRAIGHT, 2.35).length / 2) * 2;
    const line = S.out(paced(S.STRAIGHT, 47 / n), 0.95);
    for (let i = 1; i < line.length; i++) {
      const [lo, hi] = [8.5, 13.7];
      const [p, q] = [line[i - 1], line[i]];
      k.plain.bar(up(p, i % 2 ? lo : hi), up(q, i % 2 ? hi : lo), 0.3, CREAM);
      for (const y of [lo, hi]) k.plain.bar(up(p, y), up(q, y), 0.32, CREAM);
    }
    k.plain.shelf(at(S.out(S.STRAIGHT, -0.5)), at(S.out(S.STRAIGHT, 1.15)), 14.1, true, STONE);
    k.plain.wall(at(S.out(S.STRAIGHT, 1.15)), 13.85, 14.1, { c: EDGE });
  }
  k.walls.wall(at(S.out(S.CURVE, 0.3)), S.CANOPY.wall, 14.6, band('panel'));
  k.plain.shelf(at(S.out(S.CURVE, -0.5)), at(S.out(S.CURVE, 0.3)), 14.6, true, STONE);
  yield 'strat north wing';

  // either side of the porte-cochere: the panels with the lamps behind them, over the open way in
  const tile = { m: 6, v0: 0, v1: 2 };
  for (const l of [S.EAST_WING, S.WEST_WING]) {
    canopy(k, l);
    const line = at(S.out(l, 0.5));
    k.panels.wall(line, S.PANELS.y0, S.PANELS.y1, tile);
    k.plain.shelf(at(S.out(l, 0.1)), at(S.out(l, 0.62)), S.PANELS.y1, true, STONE);
    k.plain.wall(at(S.out(l, 0.62)), S.PANELS.y1 - 0.35, S.PANELS.y1, { c: EDGE });
  }
  k.walls.wall(at(S.EAST_WING.slice(0, 5)), 0, S.CANOPY.under, g);
  k.walls.wall(at(S.WEST_WING.slice(2)), 0, S.CANOPY.under, g);
  // the west end
  const west = at(S.WEST_END);
  k.walls.wall(west, 0, 7, band('panel'));
  k.walls.wall(west, 7, 14, band('panel'));
  k.walls.wall(at(S.out(S.WEST_END, 0.2)), 14, 18.4, band('panel'));
  k.plain.shelf(at(S.out(S.WEST_END, -0.6)), at(S.out(S.WEST_END, 0.2)), 18.4, true, STONE);
  // the block that steps up behind the rounded end
  const block: P[] = [[1589.6, -3750.2], [1637, -3746.6], [1635.6, -3717.6], [1604, -3719.4]];
  k.walls.wall(at([...block, block[0]]), PODIUM_M, 23, band('panel'));
  k.glass.wall(at(S.out([block[1], block[2]], 0.06)), 18.6, 20.6, band('windows'));
  k.plain.flat(at(block), 23, true, 0xb9b2a2);
  solid(b, block, PODIUM_M, 23);
  yield 'strat wings';

  const roof = new Faces();
  roof.flat(at(ring), PODIUM_M, true, 0xffffff, DECK_TILE_M);
  roof.mesh(b, deck(b, 0x8e8470));
  for (const q of rooftopPlant(at(ring).map((p): [number, number] => [p[0], p[1]]), [], 'strat')) k.plain.box(q.x, PODIUM_M + q.h / 2, q.z, q.w, q.h, q.d, 0, q.color, false);
  // what is solid: all of it but the way under it for the cars
  const [i0, i1] = [S.HALL_BACK[0], S.HALL_BACK[S.HALL_BACK.length - 1]].map((q) => ring.findIndex((p) => same(p, q)));
  solid(b, [...ring.slice(0, i0 + 1), ...S.HALL_BACK.slice(1, -1), ...ring.slice(i1)], 0, PODIUM_M);
  solid(b, hall(), S.PORTE.clear, PODIUM_M);
  yield 'strat podium';
}
const hall = (): P[] => [...S.HALL_FRONT, ...[...S.HALL_BACK].slice(1, -1).reverse()];

// ---- the tower's foot

function* foot(b: DistrictBuilder): Generator<string> {
  const k = kitOf(b);
  const G = S.GLASS_DRUM;
  const [cx, cz] = [X(TOWER.x), Z(TOWER.z)];
  const [g0, g1] = S.RING_GAP;
  for (const [from, to] of [[S.RING_FROM, g0], [g1, S.RING_TO]] as const) k.walls.wall(at(S.arc(from, to)), 0, S.CANOPY.under, band('ground'));
  canopy(k, S.arc(S.RING_FROM - 3, 14, S.RING_R, 6));
  canopy(k, S.arc(35.4, S.RING_TO + 4, S.RING_R, 6));
  k.plain.shelf(at(S.arc(0, 360, G.r - 0.2, 10)), at(S.arc(0, 360, S.RING_R + 0.15, 10)), S.CANOPY.wall, true, STONE);
  k.glass.wall(at(S.arc(0, 360, G.r, 9)), S.CANOPY.wall, G.y1, band('drum'));
  k.plain.shelf(at(S.arc(0, 360, G.r, 10)), at(S.arc(0, 360, G.crown0, 10)), G.y1, false, TAN);
  k.walls.wall(at(S.arc(0, 360, G.crown0, 9)), G.y1, G.crownTop, band('cornice'), at(S.arc(0, 360, G.crown1, 9)));
  k.plain.flat(at(S.arc(0, 351, G.crown1, 9)), G.crownTop, true, STONE);
  yield 'strat drum';

  // the portal of the street door: a cream block square to the sidewalk, its opening edged in blue light
  const O = S.PORTAL;
  const pier = (s0: number, s1: number): P[] => [S.portal(s0, 0), S.portal(s1, 0), S.portal(s1, -O.deep), S.portal(s0, -O.deep)];
  for (const s of [-1, 1]) {
    k.plain.prism(at(pier(s * O.open, s * O.half)), 0, O.top, CREAM);
    solid(b, pier(s * O.open, s * O.half), 0, O.top);
  }
  k.plain.prism(at(pier(-O.open, O.open)), O.clear, O.top, CREAM, true);
  solid(b, pier(-O.open, O.open), O.clear, O.top);
  for (const [y, h, o] of [[0.25, 0.5, 0.12], [O.clear + 0.95, 0.16, 0.14], [O.top - 0.2, 0.4, 0.22]] as const) {
    for (const [s0, s1] of y < 1 ? [[-O.half, -O.open], [O.open, O.half]] : [[-O.half, O.half]]) k.plain.wall(at([S.portal(s0, o), S.portal(s1, o)]), y - h / 2, y + h / 2, { c: TAN });
    if (y > O.clear) k.plain.shelf(at([S.portal(-O.half, 0), S.portal(O.half, 0)]), at([S.portal(-O.half, o), S.portal(O.half, o)]), y + h / 2, true, TAN);
  }
  for (const s of [-1, 1]) k.glow.bar(up(S.portal(s * (O.open + 0.14), 0.07), 0.5), up(S.portal(s * (O.open + 0.14), 0.07), O.clear + 0.14), 0.13, BLUE);
  k.glow.bar(up(S.portal(-O.open - 0.2, 0.07), O.clear + 0.14), up(S.portal(O.open + 0.2, 0.07), O.clear + 0.14), 0.13, BLUE);
  // inside it: the side walls, a dark lit ceiling, the wall round the door itself (insideStrat.district.ts draws the door)
  const [south, north]: [P, P] = [[S.DOOR.x + 0.02, S.DOOR.z + 3.1], [S.DOOR.x + 0.02, S.DOOR.z - 3.3]];
  k.plain.wall(at([south, S.portal(O.open, -0.4)]), 0, O.clear, { c: CREAM });
  k.plain.wall(at([S.portal(-O.open, -0.4), north]), 0, O.clear, { c: CREAM });
  k.plain.flat(at([S.portal(O.open, -0.3), S.portal(-O.open, -0.3), north, south]), O.clear - 0.02, false, DARK);
  k.plain.wall(at([north, south]), 4.52, O.clear, { c: DARK });
  k.plain.wall(at([north, [north[0], S.DOOR.z - S.DOOR.half - 0.38]]), 0, O.clear, { c: DARK });
  k.plain.wall(at([[south[0], S.DOOR.z + S.DOOR.half + 0.38], south]), 0, O.clear, { c: DARK });
  for (const s of [-2.2, 0, 2.2]) k.glow.bar(up(S.portal(s, -0.8), O.clear - 0.05), up([S.DOOR.x + 0.8, S.DOOR.z + 0.1 + s * 0.8], O.clear - 0.05), 0.09, ICE);
  yield 'strat portal';

  // the feet of the legs, with a grey plinth, and the floodlights in the planting
  for (const a of LEG_ANGLES) {
    for (let r = S.RING_R; r < LEG[0].out; r += 2.4) {
      const [x, z] = [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
      b.collider(x - 2.6, x + 2.6, z - 2.6, z + 2.6, 0, 30, true);
    }
    if (a < 0 || a > 3) continue;
    k.plain.box(cx + Math.cos(a) * (LEG[0].out - 2.6), 0.55, cz + Math.sin(a) * (LEG[0].out - 2.6), 5.7, 1.1, LEG[0].thick + 0.4, -a, 0xb9b2a4);
  }

  // the screen between the two legs that look down the Strip, and the name over it
  const B = S.BOARD;
  const [nx, nz] = [Math.cos(B.face), Math.sin(B.face)];
  const turn = Math.atan2(nx, nz);
  const [bx, bz] = [cx + nx * B.r, cz + nz * B.r];
  const mid = (B.y0 + B.y1) / 2;
  k.metal.box(bx - nx * 0.9, mid, bz - nz * 0.9, B.w + 0.9, B.y1 - B.y0 + 0.9, 1.5, turn, DARK);
  const screen = led(b, { w: B.w, h: B.y1 - B.y0, px: 17, hold: 7, ahead: 3, pages: [PAGES[1], PAGES[2], PAGES[3]] });
  screen.face(bx, mid, bz, turn);
  const [tx, tz] = [Math.cos(turn), -Math.sin(turn)];
  const beam = (s0: number, s1: number, y: number, w: number): void => k.metal.bar([bx - nx * 1.4 + tx * s0, y, bz - nz * 1.4 + tz * s0], [bx - nx * 1.4 + tx * s1, y, bz - nz * 1.4 + tz * s1], w, 0xcdc8ba);
  for (const y of [B.y0 + 0.8, B.y1 + 0.7, B.y1 + 7.4]) beam(-17, 17, y, 0.45);
  for (const s of [-8, -2.7, 2.7, 8]) k.metal.bar([bx - nx * 1.4 + tx * s, B.y1 + 0.7, bz - nz * 1.4 + tz * s], [bx - nx * 1.4 + tx * s, B.y1 + 7.4, bz - nz * 1.4 + tz * s], 0.28, 0xcdc8ba);
  const m = mats(b);
  hang(b, placed(solidShape('strat-name', 18.6, 6, 0.5, name, 512), bx - nx * 0.9, B.name - 0.4, bz - nz * 0.9, turn), m.name, m.nameEdge);
  const face = S.portal(0, 0.05);
  hang(b, placed(solidShape('strat-name', 7.4, 2.387, 0.28, name, 512), X(face[0]), 7.75, Z(face[1]), Math.PI / 2 - O.face), m.name, m.nameEdge);

  // what is solid: the round wall but for the portal's way in, the drum on it
  const gap: P[] = [[S.DOOR.x, S.DOOR.z - 3.35], [S.DOOR.x, S.DOOR.z + 3.15]];
  solid(b, [...S.arc(g1, 360 + g0, S.RING_R, 7), ...gap], 0, S.CANOPY.wall);
  solid(b, S.arc(0, 350, G.r, 10), S.CANOPY.wall, G.crownTop);
  yield 'strat foot';
}

// ---- the porte-cochere

/** The tower's foot, then the porte-cochere (one piece: the first gathers everything it draws and has no mesh of its own to bake). */
export function* porte(b: DistrictBuilder): Generator<string> {
  yield* foot(b);
  const k = kitOf(b);
  const T = S.PORTE;
  const sheet = new Sheet(b, 1024, true);
  const gate = paced(S.GATE, 2.2);
  // the brown beam over the way in, the dark frame of the screen, the white top
  const beam = S.out(gate, 1.4);
  k.plain.wall(at(beam), T.clear, T.beam, { c: TAN });
  k.plain.wall(at(S.out(gate, 1.62)), T.beam - 0.5, T.beam, { c: EDGE });
  k.plain.shelf(at(gate), at(S.out(gate, 1.62)), T.beam, true, EDGE);
  k.plain.shelf(at(gate), at(beam), T.clear, false, DARK);
  k.plain.wall(at(S.out(gate, 0.5)), T.beam, T.screen1 + 0.3, { c: DARK });
  k.walls.wall(at(S.out(gate, 0.55)), T.screen1 + 0.3, T.top, band('panel'));
  k.plain.shelf(at(S.out(gate, -0.9)), at(S.out(gate, 0.75)), T.top, true, STONE);
  k.plain.wall(at(S.out(gate, 0.75)), T.top - 0.3, T.top, { c: EDGE });
  {
    // the screen follows the curve of the wall
    const line = at(S.out(gate, 0.72));
    const lens = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
    const whole = lens.reduce((s, l) => s + l, 0);
    const pos: number[] = [];
    const uv: number[] = [];
    let s = 0;
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      const [u0, u1] = [1 - (s + lens[i - 1]) / whole, 1 - s / whole];
      s += lens[i - 1];
      pos.push(q[0], T.screen0, q[1], p[0], T.screen0, p[1], p[0], T.screen1, p[1], q[0], T.screen0, q[1], p[0], T.screen1, p[1], q[0], T.screen1, q[1]);
      uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    led(b, { w: whole, h: T.screen1 - T.screen0, px: 18, hold: 8, ahead: 0, pages: PAGES }).on(g);
  }
  const m = mats(b);
  const [nx, nz] = S.plaza(0, 2.75);
  hang(b, placed(solidShape('strat-name', 8.4, 2.71, 0.35, name, 512), X(nx), T.screen1 + 1.62, Z(nz), S.FRONT_TURN), m.name, m.nameEdge);

  // the two stepped piers, each tier set back from the one under it, the light lying along its ledge
  for (const [inBack, outBack, outFront, inFront] of S.PIERS) {
    const [ux, uz] = [(inFront[0] + outFront[0] - inBack[0] - outBack[0]) / 2, (inFront[1] + outFront[1] - inBack[1] - outBack[1]) / 2];
    const l = Math.hypot(ux, uz);
    const ahead = (p: P, d: number, side = 0): P => {
      const s = p === inBack ? side : -side;
      const [ax, az] = [(inBack[0] - outBack[0]) / 5.35, (inBack[1] - outBack[1]) / 5.35];
      return [p[0] + (ux / l) * d + ax * s, p[1] + (uz / l) * d + az * s];
    };
    const ring = (d: number, side = 0): P[] => [ahead(inBack, -1, side), ahead(outBack, -1, side), ahead(outBack, d, side), ahead(inBack, d, side)];
    const wound = (r: P[]): P[] => {
      let area = 0;
      for (let i = 0; i < r.length; i++) area += r[i][0] * r[(i + 1) % 4][1] - r[(i + 1) % 4][0] * r[i][1];
      return area > 0 ? r : r.reverse();
    };
    for (const t of S.PIER_TIERS) {
      const [lo, hi] = [wound(ring(t.d0)), wound(ring(t.d1))];
      k.walls.wall(at([...lo, lo[0]]), t.y0, t.y1, band('tier'), at([...hi, hi[0]]));
      k.plain.prism(at(wound(ring(t.d1 + 0.32, 0.3))), t.y1, t.y1 + 0.34, TAN, true);
      if (t.y0 > 0) k.lamp.bar(up(ahead(outBack, t.d0 + 0.1), t.y0 + 0.42), up(ahead(inBack, t.d0 + 0.1), t.y0 + 0.42), 0.12, 0xf4ffd8);
    }
    solid(b, ring(S.PIER_TIERS[0].d0), 0, 20);
  }
  yield 'strat piers';

  // under it: a black ceiling with lines and rings of light, columns, and the casino behind the glass
  k.plain.flat(at(hall()), T.clear, false, 0x121317);
  k.plain.wall(at(S.HALL_FRONT.slice(0, 5)), T.clear, S.CANOPY.under, { c: CREAM });
  k.plain.wall(at(S.HALL_FRONT.slice(10)), T.clear, S.CANOPY.under, { c: CREAM });
  const y = T.clear - 0.05;
  const along = S.HALL_BACK.slice(1, -1);
  for (const [d, zig] of [[2.2, 0.7], [5.2, -0.9], [8.6, 0.9], [11.8, -0.7]] as const) {
    const line = S.out(paced(along, 4.4), d);
    const end = d > 8 ? line.length - 1 : line.length;
    for (let i = 1; i < end; i++) {
      const w = i % 2 ? zig : 0;
      const e = i % 2 ? 0 : zig;
      k.glow.bar(up([line[i - 1][0], line[i - 1][1] + w], y), up([line[i][0], line[i][1] + e], y), 0.1, ICE);
    }
  }
  for (const [d, f] of [[4, 0.2], [4, 0.5], [4, 0.8], [10.2, 0.34], [10.2, 0.62]] as const) {
    const line = S.out(paced(along, 1), d);
    const p = line[Math.round((line.length - 1) * f)];
    for (let i = 0; i < 12; i++) {
      const [a, c] = [i, i + 1].map((j) => (j / 12) * Math.PI * 2);
      k.glow.bar(up([p[0] + Math.cos(a) * 1.15, p[1] + Math.sin(a) * 1.15], y - 0.1), up([p[0] + Math.cos(c) * 1.15, p[1] + Math.sin(c) * 1.15], y - 0.1), 0.16, 0xffffff);
    }
  }
  for (const [x, z] of S.COLUMNS) {
    k.plain.box(X(x), 1.5, Z(z), 0.95, 3, 0.95, S.FRONT_TURN, DARK);
    k.plain.box(X(x), 4.05, Z(z), 0.96, 2.1, 0.96, S.FRONT_TURN, 0xeceff0);
    b.collider(X(x) - 0.55, X(x) + 0.55, Z(z) - 0.55, Z(z) + 0.55, 0, T.clear, true);
  }
  const views = [31, 57].map((s) => sheet.cell(330, 176, floorView(s)));
  const back = S.HALL_BACK;
  for (let i = 1; i < back.length; i++) {
    const [p, q] = [back[i - 1], back[i]];
    const l = at([p, q]);
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 5) {
      k.plain.wall(l, 0, T.clear, { c: CREAM });
      continue;
    }
    const f = at(S.out([p, q], 0.05));
    sheet.quad(views[i % 2], [f[1][0], 4.3, f[1][1]], [f[0][0], 4.3, f[0][1]], [f[0][0], 0.15, f[0][1]], [f[1][0], 0.15, f[1][1]]);
    k.plain.wall(l, 4.3, T.clear, { c: 0x1b2a3c });
    k.plain.wall(l, 0, 0.15, { c: DARK });
    k.plain.box(l[0][0], T.clear / 2, l[0][1], 0.5, T.clear, 0.5, S.FRONT_TURN, 0xd9dddf);
  }
  // which way the street door is
  const words = sheet.cell(420, 44, (g, w, h, dark) => {
    fill(g, dark ? '#0b1a30' : '#1b2a3c', 0, 0, w, h);
    type(g, 'CASINO DOOR ON THE BOULEVARD  ▶', w / 2, h / 2, w * 0.94, h * 0.66, { font: SANS, color: '#8fd4ff' });
  });
  for (const i of [3, 5]) {
    const f = at(S.out([back[i - 1], back[i]], 0.1));
    sheet.quad(words, [f[1][0], 5.02, f[1][1]], [f[0][0], 5.02, f[0][1]], [f[0][0], 4.36, f[0][1]], [f[1][0], 4.36, f[1][1]]);
  }
  yield 'strat drive';

  // the valet's booth by the west pier, with its round awning
  const V = S.VALET.at;
  const t = S.FRONT_TURN;
  k.plain.box(X(V[0]), 1.45, Z(V[1]), 2.2, 2.9, 1.5, t, 0xf2f2ee);
  b.collider(X(V[0]) - 1.2, X(V[0]) + 1.2, Z(V[1]) - 1.2, Z(V[1]) + 1.2, 0, 2.9, true);
  const valet = sheet.cell(150, 52, (g, w, h) => {
    fill(g, '#f4f5f2', 0, 0, w, h);
    type(g, 'VALET', w / 2, h / 2, w * 0.8, h * 0.72, { font: HEAVY, color: '#2f7fc4' });
  });
  const board = (c: Cell, x: number, y1: number, z: number, w: number, h: number, ry: number, off = 0.04): void => {
    const [cos, sin] = [Math.cos(ry), Math.sin(ry)];
    const p = (s: number, yy: number): P3 => [x + cos * s + sin * off, yy, z - sin * s + cos * off];
    sheet.quad(c, p(-w / 2, y1 + h / 2), p(w / 2, y1 + h / 2), p(w / 2, y1 - h / 2), p(-w / 2, y1 - h / 2));
  };
  board(valet, X(V[0]) + Math.sin(t) * 0.75, 2.45, Z(V[1]) + Math.cos(t) * 0.75, 1.9, 0.66, t);
  {
    const [ax, az] = S.plaza(-4, 2.8);
    const [cos, sin] = [Math.cos(t), Math.sin(t)];
    const spot = (s: number, d: number, yy: number): P3 => [X(ax) + cos * s + sin * d, yy, Z(az) - sin * s + cos * d];
    for (let i = 0; i < 8; i++) {
      const [a, c] = [i, i + 1].map((j) => (j / 8) * Math.PI);
      const e = (q: number): [number, number] => [-Math.cos(q) * 1.15, 2.45 + Math.sin(q) * 0.75];
      const [[d0, y0], [d1, y1]] = [e(a), e(c)];
      k.plain.quad(spot(2.3, d0, y0), spot(-2.3, d0, y0), spot(-2.3, d1, y1), spot(2.3, d1, y1), 0xcdb48f);
      k.plain.quad(spot(-2.3, d0, y0), spot(2.3, d0, y0), spot(2.3, d1, y1), spot(-2.3, d1, y1), 0x9d8767);
    }
    for (const s of [-2.2, 2.2]) for (const d of [-1.05, 1.05]) {
      const [x, , z] = spot(s, d, 0);
      k.metal.post(x, z, 0.05, 0, 2.5, 0x3a3d42, 6);
    }
  }
  // posters on the cream walls, and the two tall ones on the west end
  const cells = {
    tower: sheet.cell(170, 236, poster(['#0a2a6a', '#1d7ac0', '#f0a45a'], 'tower', ['108 LEVELS UP'], 'OBSERVATION DECK')),
    wings: sheet.cell(170, 236, poster(['#5a1216', '#a8242a'], 'wing', ["PT'S", 'WINGS & SPORTS'], 'INSIDE BY THE CASINO DOOR')),
    coffee: sheet.cell(170, 236, poster(['#0b5a3c', '#0f7a52'], 'cup', ['STARBUCKS'], 'INSIDE BY THE CASINO DOOR')),
    cards: sheet.cell(170, 236, poster(['#14204a', '#5a2a86'], 'cards', ['CASINO'], 'OPEN 24 HOURS')),
    casino: sheet.cell(300, 58, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      fill(g, '#10233c', 0, 0, w, h);
      type(g, 'CASINO', w / 2, h / 2, w * 0.86, h * 0.8, { font: HEAVY, color: '#dff2ff' });
    }),
    way: sheet.cell(300, 58, (g, w, h) => {
      fill(g, '#10233c', 0, 0, w, h);
      type(g, '◀  CASINO', w / 2, h / 2, w * 0.9, h * 0.76, { font: HEAVY, color: '#dff2ff' });
    }),
    strat: sheet.cell(300, 58, (g, w, h) => {
      fill(g, '#10233c', 0, 0, w, h);
      g.strokeStyle = '#7fd0ff';
      g.fillStyle = '#7fd0ff';
      g.save();
      g.translate(w * 0.2, h * 0.12);
      type(g, 'STRAT', w * 0.3, h * 0.38, w * 0.6, h * 0.8, { font: HEAVY, color: '#7fd0ff' });
      g.restore();
    }),
  };
  /** On a wall that runs from p to q (the building on the right hand), `f` of the way along it. */
  const on = (c: Cell, line: readonly P[], f: number, mid: number, w: number, h: number, off = 0.1): void => {
    const l = S.out(line, off);
    const [p, q] = [l[0], l[l.length - 1]];
    const o = S.out([p, q], 1)[0];
    board(c, X(p[0] + (q[0] - p[0]) * f), mid, Z(p[1] + (q[1] - p[1]) * f), w, h, Math.atan2(o[0] - p[0], o[1] - p[1]), 0);
    // its frame
    if (h > 1.6) k.plain.box(X(p[0] + (q[0] - p[0]) * f) - Math.sin(Math.atan2(o[0] - p[0], o[1] - p[1])) * 0.05, mid, Z(p[1] + (q[1] - p[1]) * f) - Math.cos(Math.atan2(o[0] - p[0], o[1] - p[1])) * 0.05, w + 0.24, h + 0.24, 0.08, Math.atan2(o[0] - p[0], o[1] - p[1]), DARK);
  };
  const ringAt = (deg: number): P[] => [S.polar(deg - 3, S.RING_R), S.polar(deg + 3, S.RING_R)];
  on(cells.wings, ringAt(42), 0.5, 2.9, 2.3, 3.2, 0.16);
  on(cells.coffee, ringAt(6), 0.5, 2.9, 2.3, 3.2, 0.16);
  on(cells.tower, ringAt(-8), 0.5, 2.9, 2.3, 3.2, 0.16);
  on(cells.cards, ringAt(86), 0.5, 2.9, 2.3, 3.2, 0.16);
  on(cells.tower, ringAt(103), 0.5, 2.9, 2.3, 3.2, 0.16);
  on(cells.wings, [S.EAST_WING[2], S.EAST_WING[3]], 0.5, 2.9, 2.3, 3.2, 0.12);
  on(cells.tower, S.WEST_END, 0.27, 9.6, 11, 15.2, 0.3);
  on(cells.cards, S.WEST_END, 0.73, 9.6, 11, 15.2, 0.3);
  on(cells.way, [S.STRAIGHT[0], S.STRAIGHT[1]], 0.62, 4.85, 5.6, 1.08, 0.2);
  on(cells.strat, [S.BEND[0], S.BEND[1]], 0.5, 4.85, 5.6, 1.08, 0.2);
  on(cells.casino, [S.portal(-S.PORTAL.half, 0), S.portal(S.PORTAL.half, 0)], 0.5, 5.66, 3.6, 0.7, 0.09);
  // in the portal, either side of the door
  const p0 = S.portal(S.PORTAL.open, -0.4);
  const p1 = S.portal(-S.PORTAL.open, -0.4);
  on(cells.wings, [[S.DOOR.x, S.DOOR.z + 3.1], p0], 0.62, 2.5, 1.5, 2.1, 0.08);
  on(cells.coffee, [p1, [S.DOOR.x, S.DOOR.z - 3.3]], 0.42, 2.5, 1.9, 2.64, 0.08);
  yield* sheet.build(0.12, 0.95, { roughness: 0.3 });
  yield 'strat porte-cochere';
}

// ---- the plaza

/** A flat plate of steel cut to a shape, `t` thick, standing in the (x, y) plane. */
function plate(outline: THREE.Shape, t: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(outline, { depth: t, bevelEnabled: false, curveSegments: 12 });
  g.translate(0, 0, -t / 2);
  return g;
}
/** One of the LOOK! figures, `s` times as tall as the smallest: a body that widens to the foot, an arm that curls, a ring for a head. `raised`: the other arm in the air. */
function figure(s: number, raised: boolean): THREE.BufferGeometry[] {
  const p = (x: number, y: number): [number, number] => [x * s, y * s];
  const body = new THREE.Shape();
  body.moveTo(...p(-0.42, 0));
  body.bezierCurveTo(...p(-0.36, 0.5), ...p(-0.3, 0.75), ...p(-0.24, 0.98));
  body.bezierCurveTo(...p(-0.6, 0.86), ...p(-0.78, 1.06), ...p(-0.62, 1.3));
  body.bezierCurveTo(...p(-0.5, 1.5), ...p(-0.3, 1.58), ...p(-0.08, 1.6));
  if (raised) {
    body.lineTo(...p(0.2, 1.52));
    body.bezierCurveTo(...p(0.36, 1.6), ...p(0.52, 1.9), ...p(0.62, 2.35));
    body.lineTo(...p(0.8, 2.3));
    body.bezierCurveTo(...p(0.7, 1.7), ...p(0.62, 1.4), ...p(0.4, 1.2));
  } else {
    body.lineTo(...p(0.16, 1.56));
    body.bezierCurveTo(...p(0.46, 1.5), ...p(0.56, 1.2), ...p(0.4, 1.02));
    body.lineTo(...p(0.27, 1.1));
  }
  body.bezierCurveTo(...p(0.3, 0.7), ...p(0.36, 0.4), ...p(0.44, 0));
  const elbow = new THREE.Path();
  elbow.moveTo(...p(-0.3, 1.16));
  elbow.quadraticCurveTo(...p(-0.52, 1.02), ...p(-0.46, 1.22));
  elbow.quadraticCurveTo(...p(-0.38, 1.36), ...p(-0.27, 1.34));
  body.holes.push(elbow);
  const head = new THREE.Shape();
  head.absarc(0, 0, 0.34 * s, 0, Math.PI * 2, false);
  const eye = new THREE.Path();
  eye.absarc(0, 0, 0.16 * s, 0, Math.PI * 2, true);
  head.holes.push(eye);
  const ring = plate(head, 0.16 * s);
  ring.rotateX(-0.34);
  ring.translate(0.02 * s, 1.88 * s, 0.05 * s);
  return [plate(body, 0.2 * s), ring];
}

export function* plaza(b: DistrictBuilder, blocked: (x: number, z: number, r: number) => boolean): Generator<string> {
  const k = kitOf(b);
  // the ground: dark stamped stone in front, the pale sidewalk along the Boulevard (the roads are drawn over both)
  plazaFloor(b, [[1440, -3537], [1447, -3499.6], [1466, -3499], [1500, -3496.8], [1520, -3495.4], [1524.4, -3500], [1564.4, -3580], [1569.9, -3590], [1558, -3597], [1546, -3607], [1517, -3604], [1470, -3560]], { base: '#6d6964', joint: '#4d4a46', along: [0.837, -0.547], slabs: 6, metres: 4.8, pattern: 'running' });
  plazaFloor(b, [[1569.9, -3590], ...S.CURB.slice(2).map(([z, x]): P => [x + 0.3, z]), [1637, -3751.5], [1631, -3714], [1600, -3672], [1586, -3650], [1562, -3622], [1546, -3607], [1558, -3597]], { base: '#b9b2a6', joint: '#98917f', along: [0.47, -0.88], slabs: 4, metres: 6, pattern: 'grid' });
  yield 'strat paving';

  const soil = std(b, { vertexColors: true, roughness: 1, map: picture(b, 128, 128, (g) => {
    fill(g, '#c9c9c9', 0, 0, 128, 128);
    for (let i = 0; i < 1500; i++) fill(g, ['#ffffff', '#a4a4a4', '#dcdcdc', '#858585'][i % 4], b.rand() * 128, b.rand() * 128, 1.6, 3);
  }) });
  const ground = new Faces();
  const flowers: THREE.BufferGeometry[] = [];
  const greens = [0x4d7a3a, 0x5f8f45, 0x3f6a34];
  const tinted = (g: THREE.BufferGeometry, c: number): THREE.BufferGeometry => {
    g.deleteAttribute('uv');
    const flat = mergeVertices(g); // (its normals are round, so a corner is one corner however many sides meet there)
    const n = flat.getAttribute('position').count;
    const [t, col] = [new THREE.Color(c), new Float32Array(n * 3)];
    const nor = flat.getAttribute('normal');
    for (let i = 0; i < n; i++) {
      const s = 0.62 + 0.38 * Math.max(0, nor.getY(i));
      col.set([t.r * s, t.g * s, t.b * s], i * 3);
    }
    flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
    flat.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    return flat;
  };
  const mounds: THREE.BufferGeometry[] = [];
  /** A heap of leaves with flowers on it, two colours to a heap. */
  const heap = (x: number, y: number, z: number, r: number, seed: number, many: number): void => {
    const kind = seed % 6;
    mounds[kind] ??= tinted(leafBlob(kind + 1), greens[kind % 3]);
    flowers.push(mounds[kind].clone().scale(r, r * 0.5, r).translate(x, y, z));
    flowers.push(posies(r, many, seed).translate(x, y, z));
  };

  // the beds: a kerb, soil, shrubs and flowers, and the iron fence
  const rail = new Faces();
  const plan: number[] = [];
  S.BEDS.forEach((bed, n) => {
    k.plain.prism(at(bed), 0, 0.2, 0x8b857a);
    ground.flat(at(inner(bed, 0.22)), 0.215, true, 0x6b5340, 2);
    const line = paced([...inner(bed, 0.3), inner(bed, 0.3)[0]], 1.2);
    const loop = turning(bed) > 0 ? line : [...line].reverse();
    rail.wall(at(loop), 0.2, 1.05, { m: 2.4 });
    solid(b, bed, 0, 1, false);
    paced([...inner(bed, 1.05), inner(bed, 1.05)[0]], 1.9).slice(1).forEach(([x, z], i) => {
      if (n < 2 || i % 2) heap(X(x), 0.2, Z(z), 0.68, 11 + i + n * 7, n < 2 ? 13 : 9);
    });
    paced([...inner(bed, 2.1), inner(bed, 2.1)[0]], 3.4).slice(1).forEach(([x, z], i) => plan.push(SHRUB, x, z, 0.5 + ((i * 5) % 3) * 0.1));
  });
  for (const lawn of S.LAWNS) {
    k.plain.prism(at(lawn), 0, 0.12, STONE);
    ground.flat(at(inner(lawn, 0.18)), 0.14, true, 0x5c8a3e, 1.4);
  }
  ground.mesh(b, soil, false);
  const iron = picture(b, 256, 96, (g) => fence(g, 256, 96), true);
  yield 'strat beds';

  yield 'strat hedges';

  // the round planters: a bowl of pale stone, blue light under its rim
  S.PLANTERS.forEach(({ at: [px, pz], r }, n) => {
    const [x, z] = [X(px), Z(pz)];
    k.plain.post(x, z, r * 0.74, 0, 0.7, 0xb7ae9c, 20, r * 0.9);
    k.lamp.post(x, z, r * 0.93, 0.64, 0.72, 0x3f8dff, 20);
    k.plain.post(x, z, r, 0.72, 0.98, 0xe4ddcd, 24);
    solid(b, Array.from({ length: 12 }, (_, i): P => [px + Math.cos((i / 12) * Math.PI * 2) * r * 0.96, pz + Math.sin((i / 12) * Math.PI * 2) * r * 0.96]), 0, 1);
    heap(x, 1.08, z, r * 0.5, 3 + n, 45);
    for (let i = 0; i < 6; i++) heap(x + Math.cos(i * 1.047 + n) * r * 0.62, 0.98, z + Math.sin(i * 1.047 + n) * r * 0.62, r * 0.33, 20 + n * 6 + i, 18);
  });
  yield 'strat bowls';
  // LOOK!: the three figures in their fenced bed
  {
    const [x, z] = [X(S.LOOK.at[0]), Z(S.LOOK.at[1])];
    const R = S.LOOK.r;
    const round = (r: number): P[] => Array.from({ length: 17 }, (_, i): P => [x + Math.cos((i / 16) * Math.PI * 2) * r, z + Math.sin((i / 16) * Math.PI * 2) * r]);
    k.plain.post(x, z, R, 0, 0.22, 0x8b857a, 20);
    rail.wall(round(R - 0.12), 0.22, 1.05, { m: 2.4 });
    b.collider(x - R * 0.9, x + R * 0.9, z - R * 0.9, z + R * 0.9, 0, 1.05, true);
    for (let i = 0; i < 9; i++) heap(x + Math.cos(i * 0.698) * R * 0.68, 0.22, z + Math.sin(i * 0.698) * R * 0.68, 0.5, 50 + i, 16);
    const steel: THREE.BufferGeometry[] = [];
    const [cos, sin] = [Math.cos(S.FRONT_TURN), Math.sin(S.FRONT_TURN)];
    for (const [s, side, ahead, raised] of [[1.12, -0.72, 0.5, false], [1.62, -0.3, 0, false], [2.25, 0.22, -0.55, true]] as const) {
      for (const g of figure(s, raised)) {
        const flat = g.index ? g.toNonIndexed() : g;
        flat.rotateY(S.FRONT_TURN).translate(x + cos * side + sin * ahead, 0.2, z - sin * side + cos * ahead);
        flat.setAttribute('color', new THREE.BufferAttribute(new Float32Array(flat.getAttribute('position').count * 3).fill(0.8), 3));
        steel.push(flat);
      }
    }
    mesh(b, mergeGeometries(steel)!, mats(b).metal);
    for (const g of steel) g.dispose();
    for (const a of [0.4, 2.4, 4.4]) k.lamp.box(x + Math.cos(a) * (R - 0.5), 0.36, z + Math.sin(a) * (R - 0.5), 0.26, 0.26, 0.26, a, WARM);
  }
  rail.mesh(b, std(b, { map: iron, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 }));
  // sago palms in low round tubs, in pairs
  S.SAGOS.forEach(([px, pz], i) => {
    const [x, z] = [X(px), Z(pz)];
    k.plain.post(x, z, 0.72, 0, 0.42, 0x8b857a, 12, 0.8);
    k.plain.post(x, z, 0.24, 0.42, 1, 0x5b4632, 7, 0.17);
    const crown = palmCrown(1.25, 8, i + 3).translate(x, 0.98, z);
    flowers.push(crown.setIndex(Array.from({ length: crown.getAttribute('position').count }, (_, n) => n)));
    for (let j = 0; j < 3; j++) heap(x + Math.cos(j * 2.1 + i) * 0.42, 0.42, z + Math.sin(j * 2.1 + i) * 0.42, 0.3, 80 + i * 3 + j, 6);
    b.collider(x - 0.7, x + 0.7, z - 0.7, z + 0.7, 0, 1, false);
  });
  yield 'strat sagos';
  // the slatted litter bins by the posts
  for (const [t, n] of [[-7.6, 24.6], [8.4, 23.2], [-9.4, 33.5]] as const) {
    const q = S.plaza(t, n);
    if (blocked(q[0], q[1], 0.5)) continue;
    k.metal.box(X(q[0]), 0.5, Z(q[1]), 0.52, 0.94, 0.46, S.FRONT_TURN, 0x1c1e21);
    for (let i = 0; i < 7; i++) k.metal.box(X(q[0]), 0.13 + i * 0.105, Z(q[1]), 0.56, 0.06, 0.5, S.FRONT_TURN, 0x555b61);
    k.metal.box(X(q[0]), 1.06, Z(q[1]), 0.6, 0.18, 0.54, S.FRONT_TURN, 0x4a5056);
    b.collider(X(q[0]) - 0.3, X(q[0]) + 0.3, Z(q[1]) - 0.3, Z(q[1]) + 0.3, 0, 1.06, true);
  }
  // posts: black ones along the street corner, steel ones across the walk
  for (const [list, r, h, c] of [[S.POSTS, 0.11, 1, 0x1a1c1f], [S.STEEL_POSTS, 0.09, 0.95, STEEL]] as const) {
    for (const [px, pz] of list) {
      if (blocked(px, pz, r + 0.1)) continue;
      k.metal.post(X(px), Z(pz), r, 0, h, c, 8);
      b.collider(X(px) - r, X(px) + r, Z(pz) - r, Z(pz) + r, 0, h, true);
    }
  }
  yield 'strat posts';
  const all = mergeGeometries(flowers)!;
  for (const g of [...flowers, ...mounds]) g?.dispose();
  const green = mesh(b, all, mats(b).leaves);
  green.castShadow = false;
  yield 'strat planters';

  for (const p of S.STREET_PALMS) plan.push(FAN, p.at[0], p.at[1], p.h);
  for (const p of S.BED_PALMS) plan.push(DATE, p.at[0], p.at[1], p.h);
  yield* plant(b, plan, S.ORIGIN, (x, z, r) => blocked(x, z, r));

  // people: at the figures, by the door, waiting for a car, and strolling
  const spot = (p: P, yaw: number, pose: 'photo' | 'talk' | 'phone' | 'gawk' | 'film' | 'sip' | 'pockets'): { x: number; y: number; z: number; yaw: number; pose: typeof pose } => ({ x: X(p[0]), y: 0, z: Z(p[1]), yaw, pose });
  const F = S.FRONT_TURN;
  standers(b, 'plaza', [
    spot(S.plaza(1.2, 19.4), F + Math.PI, 'photo'), spot(S.plaza(3.4, 18), F, 'gawk'), spot(S.plaza(-2.4, 12), F + 1.2, 'talk'), spot(S.plaza(-3.2, 12.6), F - 1.9, 'talk'),
    spot(S.plaza(5.4, 4.2), F + 2.6, 'phone'), spot(S.plaza(-5.4, 4.6), F + 0.4, 'pockets'), spot(S.plaza(2.6, 38.6), F + Math.PI, 'film'), spot(S.portal(4.7, 1.5), 1.2, 'sip'), spot(S.portal(-5, 1.7), 2.2, 'phone'),
  ]);
  for (const pts of [[S.plaza(-3.4, 8), S.plaza(-3.8, 23), S.plaza(3.8, 23), S.plaza(6, 8)], [[1589, -3636], [1605.5, -3656.5]], [[1607.8, -3669.5], [1627, -3699]]] as [number, number][][]) {
    b.crowd.tourists.push({ pts, prop: 'none', y: 0 }, { pts: [...pts].reverse(), prop: 'bag', y: 0 });
  }
  b.light(0xfff0d0, 12, 30, X(1574), 3.2, Z(-3592), 0.1);
  b.light(0xe6f2ff, 22, 45, X(1492), 4, Z(-3552), 0.1);
  yield 'strat plaza';
}

/** Pansies in white, violet and yellow, as they bed them there. */
const PETALS = [0xffffff, 0x6a3fd0, 0xffd21f, 0xffffff, 0x9a5cf0];
/** `many` flat flowers of five sides over a mound `r` across, each leaning out the way the mound does. */
function posies(r: number, many: number, seed: number): THREE.BufferGeometry {
  const [pos, nor, col, index]: number[][] = [[], [], [], []];
  const [c, heart, n, u, v] = [new THREE.Color(), new THREE.Color(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < many; i++) {
    const d = Math.sqrt((i + 0.4) / many) * 0.88;
    const a = i * 2.399963 + seed;
    n.set(Math.cos(a) * d, 1.15, Math.sin(a) * d).normalize();
    u.set(0, 0, 1).cross(n).normalize();
    v.crossVectors(n, u);
    const mid = [Math.cos(a) * d * r, r * 0.5 * Math.sqrt(1 - d * d) + 0.05, Math.sin(a) * d * r];
    const s = 0.06 + ((i * 7 + seed) % 5) * 0.007;
    c.setHex(PETALS[(seed + (i % 4 === 3 ? 2 : 0)) % PETALS.length]);
    // (a pansy: its middle is a darker spot of the same colour)
    heart.copy(c).multiplyScalar(0.55);
    const first = pos.length / 3;
    pos.push(...mid);
    col.push(heart.r, heart.g, heart.b);
    nor.push(n.x, n.y, n.z);
    for (let k = 0; k < 5; k++) {
      const q = (k / 5) * Math.PI * 2 + i;
      for (let j = 0; j < 3; j++) pos.push(mid[j] + (u.getComponent(j) * Math.cos(q) + v.getComponent(j) * Math.sin(q)) * s + n.getComponent(j) * 0.02);
      col.push(c.r, c.g, c.b);
      nor.push(n.x, n.y, n.z);
      index.push(first, first + 1 + k, first + 1 + ((k + 1) % 5));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
}

function turning(r: readonly P[]): number {
  let area = 0;
  for (let i = 0; i < r.length; i++) area += r[i][0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * r[i][1];
  return area;
}
/** An outline `d` metres smaller all round. */
function inner(r: readonly P[], d: number): P[] {
  const s = turning(r) > 0 ? 1 : -1;
  return r.map((p, i) => {
    const [a, c] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]];
    const n = (u: P, v: P): P => {
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
      return [(-s * (v[1] - u[1])) / l, (s * (v[0] - u[0])) / l];
    };
    const [n0, n1] = [n(a, p), n(p, c)];
    const k = d / Math.max(0.55, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k];
  });
}
