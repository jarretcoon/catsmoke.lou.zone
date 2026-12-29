// The LINQ's own masses on the map's outlines: the hotel tower with its window grid, the casino block, and what stands behind the two rows of shops.
// Their street sides are heroLinqFront.ts and heroLinqShops.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { footprintBoxes, hash32, rng } from '../world/buildingGen.ts';
import { CASINO_ID, CHAYO_ID, HALL_ID, NORTH_ROW_ID, SOUTH_ROW_ID, TOWER_ID } from './heroLinqFacts.ts';
import { IN_N_OUT, SHOPS } from './heroLinqPlan.ts';
import { shape } from './heroLinqArt.ts';
import { X, Z } from './heroLinqKit.ts';
import type { LinqKit } from './heroLinqKit.ts';
import { HALL_M, isRollerWall } from './heroLinqStation.ts';
import { PORTE, ROW_M } from './heroLinqPorte.ts';
import { collector, deck, edges, flatRoof, mat, onOutline, picture, wall } from './mandalayHeroKit.ts';
import type { Ctx, Edge, Pt } from './mandalayHeroKit.ts';
import { finishWindow, weather } from './facadePaint.ts';

const TOWER_M = 66;
const CASINO_M = 24;
const SHOPS_M = 9;
/** Under the round tower at the fountain's corner only the ground floor follows the outline. */
const CORNER_M = 5.2;

function gridPictures(b: DistrictBuilder): { map: THREE.CanvasTexture; glow: THREE.CanvasTexture } {
  // 6 rooms by 6 floors: 24 m x 19.8 m; blue glass, white fins between the rooms, bright green and aqua panels here and there
  const paint = (night: boolean) => (g: Ctx) => {
    const r = rng(hash32('linq-grid'));
    g.fillStyle = night ? '#000' : '#e9edf2';
    g.fillRect(0, 0, 384, 384);
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 6; col++) {
        const [x, y] = [col * 64, row * 64];
        const u = r();
        const on = r() < 0.38;
        g.fillStyle = night ? (on ? '#ffd690' : '#0a0f22') : ['#1f4f9e', '#2d6bc0', '#193f80'][Math.floor(u * 3)];
        g.fillRect(x + 7, y + 6, 36, 46);
        g.fillStyle = night ? (on ? '#d8a860' : '#060912') : u < 0.3 ? '#8cc63f' : u < 0.62 ? '#35b6c8' : '#5a93d6';
        g.fillRect(x + 45, y + 6, 13, 46);
        finishWindow(g, night, x + 7, y + 6, 36, 46, { frame: '#dfe4ea', rail: 0.78 });
        if (night) continue;
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.fillRect(x + 45, y + 6, 13, 1.4);
        g.fillRect(x + 45, y + 6, 1, 46);
        g.fillStyle = 'rgba(60,70,90,0.22)';
        g.fillRect(x, y + 59, 64, 1.4);
        g.fillRect(x, y, 0.8, 64);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(x + 7, y + 6, 36, 5);
        g.fillStyle = '#b9c0ca';
        g.fillRect(x, y + 56, 64, 3);
      }
    }
  };
  return { map: picture(b, 384, 384, paint(false), 2), glow: picture(b, 384, 384, paint(true)) };
}

export function buildBlocks(q: LinqKit, rings: ReadonlyMap<string, Pt[]>): void {
  const { b, art } = q;
  const local = (id: string): Pt[] => rings.get(id)!.map(([x, z]) => [X(x), Z(z)]);
  const c = collector();
  const solid = (ring: Pt[], top: number) => {
    for (const [x0, x1, z0, z1] of footprintBoxes({ o: ring, h: [] })) {
      // (the boxes stand on a grid and reach past the wall here and there; at the In-N-Out's front that would shut its door)
      const bay = x1 > X(IN_N_OUT.x0) + 0.2 && x0 < X(IN_N_OUT.x1) - 0.2 && z0 < Z(IN_N_OUT.z) && z1 > Z(IN_N_OUT.z);
      b.collider(x0, x1, bay ? Z(IN_N_OUT.z) : z0, z1, 0, top, true);
    }
  };
  const flat = deck(b, 0xa89a80, true);
  // the outline's north-west corner is a roof over the drop-off (heroLinqPorte.ts), not a wall: the casino stands behind it
  const whole = local(CASINO_ID);
  const casino = whole.filter(([x, z]) => !(x < X(52) && z < Z(-405)));
  const ROW_AT = whole.findIndex(([x, z]) => Math.abs(x - X(12.6)) < 0.3 && Math.abs(z - Z(-393.8)) < 0.3); // the corner the shops' wall starts from; the next one is its other end
  if (ROW_AT < 0 || casino.length !== whole.length - 2) throw new Error('heroLinq: the covered entrance is not where it was');
  const onCasino = (e: Edge) => onOutline((e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2, casino);

  const grid = gridPictures(b);
  const rooms = mat(b, { map: grid.map, emissiveMap: grid.glow, emissive: 0xffffff, roughness: 0.3, metalness: 0.2 }, 1.1, true);
  // the ends of the tower: painted concrete with a joint at every floor, washed with violet from below after dark
  const endPic = (night: boolean) => (g: Ctx) => {
    const wash = g.createLinearGradient(0, 0, 0, 512);
    wash.addColorStop(0, night ? '#241030' : '#eceaee');
    wash.addColorStop(1, night ? '#ffffff' : '#f6f4f6');
    g.fillStyle = wash;
    g.fillRect(0, 0, 64, 512);
    if (!night) weather(g, 64, 512, 0.55, 0.5);
    g.fillStyle = night ? 'rgba(0,0,0,0.35)' : 'rgba(70,70,90,0.28)';
    for (let y = 0; y < 512; y += 25.6) g.fillRect(0, y, 64, 0.8);
    for (const x of [0, 32]) g.fillRect(x, 0, 0.6, 512);
  };
  const end = mat(b, { map: picture(b, 64, 512, endPic(false), 4), emissiveMap: picture(b, 64, 512, endPic(true), 2), roughness: 0.8, emissive: 0xb45ad8 }, 0.42, true);
  const tower = local(TOWER_ID);
  for (const e of edges(tower)) {
    const isEnd = Math.abs(e.n[0]) > 0.7;
    // where the casino's own wall is in the same place, the tower starts above it
    const y0 = onCasino(e) ? CASINO_M : 0;
    if (isEnd) c.put(wall(e.p, e.q, y0, TOWER_M, e.n, e.at / 8, (e.at + e.len) / 8, y0 / TOWER_M, 1), end);
    else c.put(wall(e.p, e.q, y0, TOWER_M, e.n, e.at / 24, (e.at + e.len) / 24, y0 / 19.8, TOWER_M / 19.8), rooms);
    c.put(wall(e.p, e.q, TOWER_M, TOWER_M + 1.6, e.n, 0, 1, 0.97, 1), end);
  }
  flatRoof(b, c, tower, TOWER_M, flat);
  solid(tower, TOWER_M);
  // its name, high on the end wall the Strip sees and on the one at the back
  const name = mat(b, { map: art.signs, emissiveMap: art.signs, emissive: 0xffffff, color: 0x39509a, alphaTest: 0.4, roughness: 0.5 }, 1.2, true);
  const [u0, v0, u1, v1] = art.spot.letters;
  const ends = edges(tower).filter((e) => Math.abs(e.n[0]) > 0.9 && e.len >= 12);
  for (const side of [-1, 1]) {
    const e = ends.filter((s) => Math.sign(s.n[0]) === side).sort((a, z) => side * (z.p[0] - a.p[0]))[0];
    if (!e) continue;
    const w = Math.min(15, e.len - 1);
    const g = new THREE.PlaneGeometry(w, w / shape(art.spot.letters));
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
    g.rotateY(Math.atan2(e.n[0], e.n[1]));
    g.translate((e.p[0] + e.q[0]) / 2 + e.n[0] * 0.35, TOWER_M - 4.5, (e.p[1] + e.q[1]) / 2 + e.n[1] * 0.35);
    c.put(g, name, false);
  }

  const tiles = picture(b, 256, 256, (g) => {
    // big metal tiles, 2 m by 1 m, laid half over each other
    const r = rng(hash32('linq-tiles'));
    g.fillStyle = '#b4b7bd';
    g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      const v = Math.floor(212 + r() * 34);
      g.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
      g.fillRect(i * 64 + (j % 2) * 32 + 1, j * 32 + 1, 62, 30);
    }
  });
  const panel = mat(b, { map: tiles, roughness: 0.55, metalness: 0.15, emissive: 0x8a86a0 }, 0.12);
  for (const e of edges(casino)) c.put(wall(e.p, e.q, 0, CASINO_M, e.n, e.at / 8, (e.at + e.len) / 8, 0, CASINO_M / 8), panel);
  flatRoof(b, c, casino, CASINO_M, flat);
  solid(casino, CASINO_M);
  // the row of three shops under the roof's west end
  const row: Pt[] = [whole[ROW_AT], whole[ROW_AT + 1], [whole[ROW_AT + 1][0] + ROW_M, whole[ROW_AT + 1][1] + 0.1], [whole[ROW_AT][0] + ROW_M, whole[ROW_AT][1] + 0.1]];
  for (const e of edges(row)) if (e.n[1] < 0.7) c.put(wall(e.p, e.q, 0, PORTE.low + 0.3, e.n, e.at / 8, (e.at + e.len) / 8, 0, 0.7), panel);
  solid(row, PORTE.low);

  // behind the shops: plain stucco. The south row comes in three, so that the round tower's corner is only its ground floor.
  const back = mat(b, { color: 0xc9bfae, roughness: 0.9 });
  const south = local(SOUTH_ROW_ID);
  const cut = X(277.2);
  const at = (x: number, z: number): Pt => [X(x), Z(z)];
  const i0 = south.findIndex(([x, z]) => Math.abs(x - X(252.9)) < 0.3 && Math.abs(z - Z(-281.8)) < 0.3);
  const i1 = south.findIndex(([x, z]) => Math.abs(x - X(255.4)) < 0.3 && Math.abs(z - Z(-295.4)) < 0.3);
  const i2 = south.findIndex(([x, z]) => Math.abs(x - cut) < 0.3 && Math.abs(z - Z(-282.9)) < 0.3);
  if (i0 < 0 || i1 < i0 || i2 < i1) throw new Error('heroLinq: the south row is not the outline it was');
  const blocks: [Pt[], number][] = [
    [local(NORTH_ROW_ID), SHOPS_M],
    [[...south.slice(0, i0 + 1), at(277.2, -281.8), ...south.slice(i2 + 1)], SHOPS_M],
    [[...south.slice(i0, i1 + 1), at(277.2, -295.3), at(277.2, -281.8)], CORNER_M],
    [[at(277.2, -295.3), ...south.slice(i1 + 1, i2 + 1)], SHOPS_M],
    [local(CHAYO_ID), SHOPS_M],
  ];
  const drawn: Pt[][] = [casino];
  // The outline runs a little askew of the shop fronts and stands up to a metre and a half before some: there the plain wall goes behind them.
  const behind = (e: Edge): Edge | null => {
    const [mx, mz] = [(e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2];
    const [x0, x1] = [Math.min(e.p[0], e.q[0]), Math.max(e.p[0], e.q[0])];
    const front = SHOPS.find((t) => Math.abs(mz - Z(t.z)) < 2 && x1 > X(t.x0) - 0.3 && x0 < X(t.x1) + 0.3);
    if (!front) return e;
    if (Math.abs(e.n[0]) > 0.7) return e.len < 2 ? null : e;
    const back = (front.side === 'N' ? -1 : 1) * 1.9;
    return Math.sign(e.n[1]) === -Math.sign(back) ? { ...e, p: [e.p[0], e.p[1] + back], q: [e.q[0], e.q[1] + back] } : { ...e };
  };
  for (const [i, [ring, top]] of blocks.entries()) {
    for (const e of edges(ring)) {
      const m: Pt = [(e.p[0] + e.q[0]) / 2, (e.p[1] + e.q[1]) / 2];
      if (isRollerWall(e)) continue;
      if (top === SHOPS_M && drawn.some((r) => onOutline(m[0], m[1], r))) continue;
      const f = behind(e);
      if (f) c.put(wall(f.p, f.q, 0, top, f.n, 0, 1, 0, 1), back);
    }
    flatRoof(b, c, ring, top - 0.04 - i * 0.02, flat); // under the tops of the shop fronts, and no two decks at one height
    solid(ring, top);
    if (top === SHOPS_M) drawn.push(ring);
  }
  flatRoof(b, c, local(HALL_ID), HALL_M, flat);
  solid(local(HALL_ID), HALL_M);
  c.done(b);
  b.building(X(40), Z(-360), 70, 48, '#d9dde3', 'The LINQ');
}
