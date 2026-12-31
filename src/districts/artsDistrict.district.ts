// The city's own landmarks between the Strat and Charleston Boulevard (`?district=artsDistrict`), after photographs: the two 50-foot showgirls with their dice, chips
// and roulette wheel where Main Street leaves the Boulevard; and the Arts District's two paintbrushes that change colour at night, the Arts Factory's LOVE LAS VEGAS
// front, the postcard wall at Main and Colorado, and the 18b sign with the city's first showgirls.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as A from './artsDistrictArt.ts';
import { BRUSH, BRUSHES, DECK, DECK_Y, FACTORY, FELT, GIRL_H, POSTCARD, SIGN, SIGN_18B, SMALL_GIRL_H, WHEEL } from './artsDistrictPlan.ts';
import '../world/artsCatalogs.ts';
import { Frame, Kit, box, hangCell, local, plate, solid, solidRing } from './heroChapelKit.ts';
import type { P2, P3 } from './heroFaces.ts';
import { lit, picture } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { shop } from './placeKit.ts';
import type { Cell } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';

const BLACK = 0x101016;
const STEEL = 0x9aa0a8;
const GREY = 0x6c7078;

/** One showgirl, `h` metres high, standing at (u, y) of a frame: a black board cut to her outline, painted on both sides. */
function showgirl(k: Kit, F: Frame, u: number, y: number, h: number, who: A.Girl, px: number): void {
  const s = h / GIRL_H;
  const deep = 0.6 * Math.max(0.6, s);
  plate(k.plain, F, A.outline(!!who.wave).map(([x, v]): P2 => [u + x * s, y + v * s]), deep / 2, BLACK, deep);
  const cell = k.art.cell(px, Math.round((px * GIRL_H) / A.GIRL_W), A.girl(who));
  hangCell(k.art, cell, F, u, y, A.GIRL_W * s, h, deep / 2 + 0.02);
  hangCell(k.art, { ...cell, u0: cell.u1, u1: cell.u0 }, F.turn(0, 0, 2), -u, y, A.GIRL_W * s, h, deep / 2 + 0.02);
}

/** A round stack of chips. */
function chips(b: DistrictBuilder, k: Kit, x: number, z: number, y: number, r: number, h: number, edge: Cell, top: Cell): void {
  const n = 18;
  for (let i = 0; i < n; i++) {
    const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const at = (a: number, v: number): P3 => [x + Math.sin(a) * r, v, z + Math.cos(a) * r];
    k.art.quad({ ...edge, u0: i / n, u1: (i + 1) / n }, at(a0, y + h), at(a1, y + h), at(a1, y), at(a0, y));
  }
  k.art.quad(top, [x - r, y + h + 0.005, z - r], [x + r, y + h + 0.005, z - r], [x + r, y + h + 0.005, z + r], [x - r, y + h + 0.005, z + r]);
  const q = r * 0.86;
  b.collider(x - q, x + q, z - q, z + q, 0, y + h);
}

/** A die on its corner: its middle, its edge, and how it is turned. */
function dice(b: DistrictBuilder, k: Kit, faces: readonly Cell[], at: P3, edge: number, turn: THREE.Euler): void {
  const e = edge / 2;
  const v = (x: number, y: number, z: number): P3 => {
    const p = new THREE.Vector3(x * e, y * e, z * e).applyEuler(turn);
    return [at[0] + p.x, at[1] + p.y, at[2] + p.z];
  };
  const quad = (c: Cell, a: P3, b2: P3, c2: P3, d: P3): void => k.art.quad(c, a, b2, c2, d);
  quad(faces[0], v(-1, 1, 1), v(1, 1, 1), v(1, -1, 1), v(-1, -1, 1));
  quad(faces[5], v(1, 1, -1), v(-1, 1, -1), v(-1, -1, -1), v(1, -1, -1));
  quad(faces[1], v(1, 1, 1), v(1, 1, -1), v(1, -1, -1), v(1, -1, 1));
  quad(faces[4], v(-1, 1, -1), v(-1, 1, 1), v(-1, -1, 1), v(-1, -1, -1));
  quad(faces[2], v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1));
  quad(faces[3], v(-1, -1, 1), v(1, -1, 1), v(1, -1, -1), v(-1, -1, -1));
  b.collider(at[0] - e, at[0] + e, at[2] - e, at[2] + e, 0, at[1] + e * 0.9);
}

function* corner(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const F = new Frame(0, 0, SIGN.yaw);
  const deck = local(DECK, SIGN);
  k.stone.prism(deck, 0, DECK_Y, 0xcfc9bd);
  solidRing(b, deck, 0, DECK_Y, false);
  yield 'deck';
  // the showgirls on their feet of steel
  for (const [u, who] of [[-4.15, A.GIRLS.violet], [4.15, A.GIRLS.teal]] as const) {
    box(k.metal, F, u - 1.5, u + 1.5, DECK_Y, 2.5, -0.75, 0.75, GREY);
    box(k.metal, F, u - 1.7, u + 1.7, 2.35, 2.62, -0.9, 0.9, STEEL);
    showgirl(k, F, u, 2.6, GIRL_H, who, 336);
    solid(b, F, u - 1.5, u + 1.5, -0.75, 0.75, 0, 9);
    yield 'showgirl';
  }
  // the city's name before them: letters cut from thick sheet, on three feet
  const name = k.art.cell(900, 350, A.lasVegas);
  for (let i = 0; i < 6; i++) hangCell(k.art, name, F, 0.1, 0.55, 9.6, 3.73, 2.2 + i * 0.06);
  hangCell(k.art, k.art.cell(300, 64, A.cityOf), F, -1.3, 4.0, 2.5, 0.53, 2.2);
  hangCell(k.art, k.art.cell(128, 190, A.stars), F, 4.9, 2, 1.7, 2.5, 2.35);
  for (const u of [-2.3, -0.3]) k.metal.bar(F.p(u, 2.4, 2.16), F.p(u, 4.1, 2.16), 0.07, STEEL);
  k.metal.bar(F.p(4.9, 0.2, 2.2), F.p(4.9, 3.4, 2.2), 0.1, STEEL);
  for (const u of [-3.4, 0.1, 3.6]) {
    box(k.metal, F, u - 0.55, u + 0.55, DECK_Y, 1.1, 1.9, 2.18, STEEL);
    box(k.plain, F, u - 0.8, u + 0.8, DECK_Y, 0.42, 1.7, 2.75, 0xb8b4ac);
  }
  solid(b, F, -4.6, 4.8, 1.95, 2.5, 0, 3.6);
  // an iron rail between the feet
  for (const y of [0.5, 1.5]) k.metal.bar(F.p(-2.6, y, 0), F.p(2.6, y, 0), 0.07, BLACK);
  for (let u = -2.4; u <= 2.41; u += 0.3) k.metal.bar(F.p(u, DECK_Y, 0), F.p(u, 1.5, 0), 0.035, BLACK);
  solid(b, F, -2.65, 2.65, -0.12, 0.12, 0, 1.5);
  yield 'name';
  // the wheel and the felt, painted on the concrete
  const flat = (c: Cell, u0: number, u1: number, v0: number, v1: number, y: number): void => k.art.quad(c, F.p(u0, y, v0), F.p(u1, y, v0), F.p(u1, y, v1), F.p(u0, y, v1));
  flat(k.art.cell(640, 640, A.wheel), -WHEEL.r, WHEEL.r, WHEEL.v - WHEEL.r, WHEEL.v + WHEEL.r, DECK_Y + 0.015);
  flat(k.art.cell(220, 554, A.felt), -FELT.half, FELT.half, FELT.v0, FELT.v1, DECK_Y + 0.015);
  const faces = [1, 2, 3, 4, 5, 6].map((n) => k.art.cell(128, 128, A.die(n)));
  const [d1, d2] = [F.g(-0.2, 17.2), F.g(0.55, 15.5)];
  dice(b, k, faces, [d1[0], 1.16, d1[1]], 1.55, new THREE.Euler(0.42, 0.62, 0.3, 'YXZ'));
  dice(b, k, faces, [d2[0], 0.98, d2[1]], 1.3, new THREE.Euler(-0.36, 2.2, 0.34, 'YXZ'));
  for (const [u, v, r, h, color] of [[0.1, 20.1, 0.62, 1, '#c81c28'], [-0.9, 15.7, 0.5, 0.75, '#2048b0'], [-5.7, 4.4, 0.45, 0.8, '#148a4a'], [3.3, 5, 0.42, 0.55, '#c81c28'], [4.9, 4.7, 0.46, 0.85, '#2048b0']] as const) {
    const [x, z] = F.g(u, v);
    chips(b, k, x, z, DECK_Y, r, h, k.art.cell(512, 90, A.chipEdge(color, Math.round(h * 7))), k.art.cell(150, 150, A.chipTop(color)));
  }
  yield 'games';
  // two of the real ones pose here, and people wait with their phones out
  for (const [u, v] of [[-2.1, 5.4], [-0.9, 5.6]] as const) {
    const [x, z] = F.g(u, v);
    b.crowd.performers.push({ kind: 'showgirl', x: x + SIGN.x, z: z + SIGN.z, y: DECK_Y, facing: SIGN.yaw });
  }
  yield* k.finish();
}

/** A paintbrush: a leaning column of lit tubes in four lengths, a steel ferrule, and bristles of light. */
function* brushes(b: DistrictBuilder, glow: Glow): Generator<string> {
  const k = Kit.of(b, 'block');
  const pictures = [false, true].map((night) => picture(b, 128, 512, (g) => A.tubes(g, 128, 512, night), true));
  const skin = lit(b, { map: pictures[0], emissiveMap: pictures[1], roughness: 0.35, metalness: 0.2 }, 0.12, 1.05);
  b.every((_dt, t) => {
    pictures[1].offset.y = -(t * 0.035) % 1;
  });
  const O = ARTS;
  for (const [n, s] of BRUSHES.entries()) {
    const foot = new THREE.Vector3(s.x - O.x, 0, s.z - O.z);
    const way = new THREE.Vector3(s.to[0], 0, s.to[1]).normalize().multiplyScalar(Math.sin(BRUSH.lean)).setY(Math.cos(BRUSH.lean));
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way);
    const at = (d: number): THREE.Vector3 => foot.clone().addScaledVector(way, d);
    const wide = (d: number): number => BRUSH.foot + (BRUSH.top - BRUSH.foot) * (d / 11.2);
    const tube = (d0: number, d1: number, r0: number, r1: number): THREE.BufferGeometry => {
      const g = new THREE.CylinderGeometry(r1, r0, d1 - d0, 16, 1, true).applyQuaternion(turn);
      const m = at((d0 + d1) / 2);
      return g.translate(m.x, m.y, m.z);
    };
    const body = tube(0.5, 11.2, wide(0.5), wide(11.2));
    const uv = body.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.62);
    const m = new THREE.Mesh(body, skin);
    m.castShadow = true;
    b.add(m);
    // the foot, the rings between the lengths, the ferrule
    const ring = (d: number, r: number, h: number, c: number): void => {
      const [p, q] = [at(d - h / 2), at(d + h / 2)];
      const e = Array.from({ length: 12 }, (_, i) => new THREE.Vector3(Math.cos((i / 6) * Math.PI) * r, 0, -Math.sin((i / 6) * Math.PI) * r).applyQuaternion(turn));
      for (let i = 0; i < 12; i++) {
        const [a, c2] = [e[i], e[(i + 1) % 12]];
        const v = (o: THREE.Vector3, w: THREE.Vector3): P3 => [o.x + w.x, o.y + w.y, o.z + w.z];
        k.metal.quad(v(p, a), v(p, c2), v(q, c2), v(q, a), c);
        k.metal.tri(v(q, a), v(q, c2), [q.x, q.y, q.z], c);
      }
    };
    ring(0.3, BRUSH.foot + 0.1, 0.9, 0x868c94);
    for (const d of [2.9, 5.6, 8.4]) ring(d, wide(d) + 0.05, 0.16, 0x4c5058);
    ring(11.75, BRUSH.top + 0.04, 1.2, 0xa8adb4);
    // the bristles: thin bent wires that shine white
    for (let i = 0; i < 46; i++) {
      const a = i * 2.399;
      const spread = 0.16 + 0.62 * Math.sqrt((i + 0.5) / 46);
      const dir = new THREE.Vector3(Math.cos(a) * spread, 1, Math.sin(a) * spread).normalize();
      const low = at(12.3).add(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.24 * spread));
      const mid = low.clone().addScaledVector(dir.clone().applyQuaternion(turn), 0.75 + 0.3 * b.rand());
      const end = mid.clone().addScaledVector(dir.clone().add(new THREE.Vector3(b.rand() - 0.5, b.rand() * 0.5 - 0.3, b.rand() - 0.5)).normalize(), 0.45 + 0.35 * b.rand());
      k.lamp.bar([low.x, low.y, low.z], [mid.x, mid.y, mid.z], 0.022, 0xeaf6ff);
      k.lamp.bar([mid.x, mid.y, mid.z], [end.x, end.y, end.z], 0.018, 0xeaf6ff);
      glow.point(end.x, end.y, end.z, WHITE);
      if (i % 2) glow.point(mid.x, mid.y, mid.z, WHITE);
    }
    b.collider(foot.x - 0.62, foot.x + 0.62, foot.z - 0.62, foot.z + 0.62, 0, 6);
    yield `brush ${n}`;
  }
}

const WHITE = new THREE.Color(0xdff2ff);
const ARTS = { x: 1880, z: -4720 } as const;

/** A flat-roofed house of block on its outline, a parapet round the roof. */
function hall(b: DistrictBuilder, k: Kit, ring: readonly P2[], h: number, wall: number): P2[] {
  const o = local(ring, ARTS);
  k.stone.prism(o, 0, h, wall, false, 0xbdb8ae);
  solidRing(b, o, 0, h);
  return o;
}
/** The front that runs from `a` to `c`, read with the house behind it: its middle, facing out. */
function front(a: P2, c: P2): { F: Frame; wide: number } {
  const [x0, z0, x1, z1] = [a[0] - ARTS.x, a[1] - ARTS.z, c[0] - ARTS.x, c[1] - ARTS.z];
  return { F: new Frame((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)), wide: Math.hypot(x1 - x0, z1 - z0) };
}

function* walls(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const f = FACTORY.ring;
  hall(b, k, f, FACTORY.h, 0xb0543c);
  const love = front(f[5], f[4]);
  for (const i of [0, 1]) hangCell(k.art, k.art.cell(1020, 311, A.loveFront(i / 2, (i + 1) / 2)), love.F, (i - 0.5) * (love.wide / 2), 0, love.wide / 2, FACTORY.h, 0.06);
  box(k.plain, love.F, -love.wide / 2, love.wide / 2, FACTORY.h, FACTORY.h + 0.3, -0.3, 0.12, 0xe8e0d2);
  const sign = k.art.cell(150, 300, A.blade);
  const post = love.F.turn(-love.wide / 2 + 1, 0, 1);
  for (const [s, F] of [[1, post], [-1, love.F.turn(-love.wide / 2 + 1, 0, 3)]] as const) hangCell(k.art, sign, F, -s * 1.1, 4.4, 1.5, 3, 0.09);
  box(k.plain, love.F, -love.wide / 2 + 0.93, -love.wide / 2 + 1.07, 4.4, 7.4, 0.35, 1.85, 0x6a4028);
  yield 'arts factory';
  for (const [i, seed, base] of [[0, 5, '#2a8c94'], [3, 11, '#e0a03c']] as const) {
    const w = front(f[i], f[i + 1]);
    const side = Math.min(w.wide - 0.4, 24);
    const back = front(f[i + 1], f[i]);
    const F = i === 3 ? front(f[4], f[3]).F : back.F;
    hangCell(k.art, k.art.cell(560, Math.round((560 * 6.6) / side), A.shapes(base, seed)), F, 0, 0.4, side, 6.6, 0.06);
  }
  // the middle pair of doors is open: pictures by people from round here
  const [dx, dz] = love.F.g(-love.wide / 2 + 23, 1);
  shop(b, ARTS, dx + ARTS.x, dz + ARTS.z, 'The Arts Factory', 'prints, postcards, and a painting of somebody', 'arts-factory');
  yield 'murals';
  const p = POSTCARD.ring;
  hall(b, k, p, POSTCARD.h, 0xcdbfa8);
  const card = front(p[5], p[4]);
  hangCell(k.art, k.art.cell(1000, 500, A.postcard), card.F, card.wide / 2 - 8.6, 0.15, 14.4, 7.2, 0.06);
  hangCell(k.art, k.art.cell(560, 176, A.shapes('#d8604c', 29)), card.F, -card.wide / 2 + 10.4, 0.4, 20, 6.3, 0.06);
  for (const o of [p, f]) {
    const l = local(o, ARTS);
    const y = o === p ? POSTCARD.h : FACTORY.h;
    for (let i = 0; i < l.length; i++) {
      const [a, c] = [l[i], l[(i + 1) % l.length]];
      k.plain.bar([a[0], y + 0.12, a[1]], [c[0], y + 0.12, c[1]], 0.3, 0xd8d2c6);
    }
  }
  yield 'postcard';
}

function* sign18b(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const F = new Frame(SIGN_18B.x - ARTS.x, SIGN_18B.z - ARTS.z, SIGN_18B.yaw);
  box(k.plain, F, -1.5, 1.5, 0, 0.9, -0.7, 0.7, 0x84888f);
  box(k.metal, F, -2.75, 2.75, 3.5, 3.85, -0.6, 0.3, 0x8c9098);
  const n = 28;
  const disc = Array.from({ length: n }, (_, i): P2 => [Math.cos((i / n) * Math.PI * 2) * 1.72, 2.05 + Math.sin((i / n) * Math.PI * 2) * 1.72]);
  plate(k.metal, F, disc, 0.35, GREY, 0.7);
  const cell = k.art.cell(300, 300, A.board18b);
  hangCell(k.art, cell, F, 0, 0.33, 3.44, 3.44, 0.37);
  hangCell(k.art, cell, F.turn(0, 0, 2), 0, 0.33, 3.44, 3.44, 0.37);
  showgirl(k, F, -1.66, 3.84, SMALL_GIRL_H, A.GIRLS.gold, 190);
  showgirl(k, F, 1.66, 3.84, SMALL_GIRL_H, A.GIRLS.purple, 190);
  solid(b, F, -1.7, 1.7, -0.7, 0.7, 0, 4);
  yield '18b';
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const clear = await clearing(registry);
  return [
    ...(await raiseDistrict(clear, {
      id: 'arts-showgirls',
      zone: 'The Showgirls',
      origin: SIGN,
      site: { x0: 1664, x1: 1686, z0: -3809, z1: -3778 },
      seenFrom: 520,
      paving: null,
      estimate: { vertices: 9000, geometryMB: 1, canvasMB: 14 },
      pieces: [corner],
    })),
    ...(await raiseDistrict(clear, {
      id: 'arts-district',
      zone: null,
      origin: ARTS,
      site: { x0: 1700, x1: 2140, z0: -4930, z1: -4330 },
      seenFrom: 420,
      paving: null,
      estimate: { vertices: 14000, geometryMB: 1.4, canvasMB: 22 },
      pieces: [brushes, walls, sign18b],
    })),
  ];
}
