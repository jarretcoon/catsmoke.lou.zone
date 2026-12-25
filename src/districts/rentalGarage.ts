// The garage round the airport's Rent-A-Car Center (rentalLobby.ts): three storeys of brown panels on OpenStreetMap's outline (way/133773231), its ground
// floor open to walk and drive through. The rental cars stand there under the names of their companies, and every one is a real car that [G] takes.
// Metres from (738, 6087), the middle of the lobby it goes round.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { footprintBoxes, hash32, inRing, rng } from '../world/buildingGen.ts';
import { Kit, glowMat, vcMat } from '../world/interiorKit';
import { canvasTex, mapLit } from '../world/themedKit';
import { SignSheet } from '../world/walkinKit';
import type { Lanes } from './laneClear.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';

type P = readonly [x: number, z: number];
export const RENTAL_AT = { x: 738, z: 6087 } as const;
const RING: readonly P[] = [
  [57.9, -168.4], [58.3, -105.5], [54, -100.5], [46.2, -88.8], [40.4, -76.1], [36.3, -64.2], [-18.4, -64.2], [-44.9, -37], [-45.4, 36.8], [-17.8, 64.2], [37.1, 64.2],
  [41, 75.3], [47.5, 88.1], [55.7, 100], [59.7, 104.1], [59.9, 173.8], [-91.5, 174.7], [-91.6, 156.1], [-131.5, 117], [-147.3, 117], [-148.4, -116.1], [-133.7, -116],
  [-93.5, -156], [-93.6, -173.9], [57.8, -174.9],
];
/** The underside of the first deck (a truck goes under it), and the top of the walls. */
const DECK = 4.7;
const TOP = 11.6;
const BROWN = 0x8f6d5d;
/** Rows of bays run north and south: an aisle every PITCH metres from the first, with two rows nose to nose between. */
const PITCH = 17.4;
const FIRST = -141;
const BAY = { w: 2.8, l: 5.2 } as const;
/** Where the ways from the lobby come out: no bay, no wall. */
const WAYS = [{ x0: 0, x1: 19.6, z0: -78, z1: -60 }, { x0: -59, x1: -42, z0: -9.5, z1: 9.7 }, { x0: 0, x1: 19.4, z0: 60, z1: 78 }] as const;
const inWay = (x: number, z: number, m = 0): boolean => WAYS.some((w) => x > w.x0 - m && x < w.x1 + m && z > w.z0 - m && z < w.z1 + m);

const edges = RING.map((a, i) => {
  const c = RING[(i + 1) % RING.length];
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  return { a, c, len, dx: (c[0] - a[0]) / len, dz: (c[1] - a[1]) / len };
});
const toEdge = (x: number, z: number): number =>
  Math.min(...edges.map((e) => {
    const t = Math.max(0, Math.min(e.len, (x - e.a[0]) * e.dx + (z - e.a[1]) * e.dz));
    return Math.hypot(x - e.a[0] - e.dx * t, z - e.a[1] - e.dz * t);
  }));
const inside = (x: number, z: number, m: number): boolean => inRing([x, z], RING as [number, number][]) && toEdge(x, z) > m;

const NAMES: ReadonlyArray<readonly [name: string, bg: string, fg: string]> = [
  ['enterprise', '#1f7a4c', '#ffffff'], ['National', '#0f7a46', '#ffffff'], ['Alamo', '#0b4aa0', '#ffd23c'], ['dollar', '#c82038', '#ffffff'], ['SIXT', '#ff5f00', '#16171a'],
  ['Thrifty', '#2468c8', '#ffffff'], ['Payless', '#2a5ac0', '#ffffff'], ['Budget', '#1c3f94', '#ffffff'], ['AVIS', '#c61d34', '#ffffff'], ['Hertz', '#f2c300', '#17181a'],
];
const PAINT = [0xe9eaeb, 0xf3f3f1, 0x1b1d21, 0x8d9298, 0x9aa0a6, 0x5a6068, 0x23406e, 0x8a1c22, 0xc9ccd0, 0x3a4a3e, 0xb3b7bb, 0x2c2e33];

let _concrete: THREE.MeshStandardMaterial | null = null;
const concrete = (): THREE.MeshStandardMaterial =>
  (_concrete ??= mapLit(
    canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#c4c2bd';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = i % 3 ? 'rgba(120,118,112,0.16)' : 'rgba(235,233,226,0.2)';
        g.fillRect((i * 97) % w, (i * 61 + (i >> 4)) % h, 2 + (i % 3), 2);
      }
      for (let i = 0; i < 9; i++) {
        g.fillStyle = 'rgba(50,46,42,0.1)';
        g.beginPath();
        g.ellipse((i * 83) % w, (i * 151) % h, 9 + (i % 4) * 5, 6 + (i % 3) * 4, i, 0, 7);
        g.fill();
      }
      g.fillStyle = 'rgba(70,68,64,0.5)';
      g.fillRect(0, 0, w, 1.5);
      g.fillRect(0, 0, 1.5, h);
    }, true),
    0.9,
  ));

let _soft: THREE.CanvasTexture | null = null;
/** A round light that fades to nothing at its rim. */
const soft = (): THREE.CanvasTexture =>
  (_soft ??= canvasTex(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (const [t, v] of [[0, 255], [0.25, 205], [0.5, 110], [0.75, 36], [1, 0]]) r.addColorStop(t, `rgb(${v},${v},${v})`);
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  }));

export function* buildRentalGarage(b: DistrictBuilder, road: Lanes): Generator<string, void, void> {
  const [ox, oz] = [RENTAL_AT.x, RENTAL_AT.z];
  const lane = (x: number, z: number, r: number): boolean => road.blocks(x + ox, z + oz, r) || road.paved(x + ox, z + oz, r);
  const k = new Kit();
  const matt = vcMat(0.88);
  const steel = vcMat(0.4, 0.5);

  // ---- the floor, the deck over it from below, the roof
  const shape = new THREE.Shape(RING.map(([x, z]) => new THREE.Vector2(x, -z)));
  const plate = (y: number, up: boolean, tint: number): void => {
    const g = new THREE.ShapeGeometry(up ? shape : new THREE.Shape(RING.map(([x, z]) => new THREE.Vector2(x, z))));
    g.rotateX(up ? -Math.PI / 2 : Math.PI / 2);
    const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6, p.getZ(i) / 6);
    k.add(g, concrete(), tint, 0, y, 0);
  };
  plate(0.012, true, 0xa5a39e);
  plate(DECK, false, 0xb9b7b1);
  plate(TOP - 1.1, true, 0xb4b0a7);
  // the yard between it and the lobby
  const yard = new THREE.ShapeGeometry(new THREE.Shape(([[36.3, -64.2], [-18.4, -64.2], [-44.9, -37], [-45.4, 36.8], [-17.8, 64.2], [37.1, 64.2], [41, 75.3], [56.6, 100], [56, 20], [55.5, -58], [54, -100.5], [40.4, -76.1]] as const).map(([x, z]) => new THREE.Vector2(x, -z))));
  yard.rotateX(-Math.PI / 2);
  k.add(yard, matt, 0xa9a297, 0, 0.008, 0);
  yield 'floor and decks';

  // ---- the walls: brown panels in three bands with long dark openings, posts, and at the ground a low wall wherever nothing drives or walks through
  for (const e of edges) {
    const yaw = Math.atan2(-e.dz, e.dx);
    const at = (t: number): P => [e.a[0] + e.dx * t, e.a[1] + e.dz * t];
    const [mx, mz] = at(e.len / 2);
    for (const [y0, y1, color, deep] of [[DECK - 0.25, 6.4, BROWN, 0.5], [6.4, 7.4, 0x1d1b1b, 0.2], [7.4, 9, BROWN, 0.5], [9, 9.9, 0x1d1b1b, 0.2], [9.9, TOP, BROWN, 0.5]] as const) k.box(matt, color, mx, (y0 + y1) / 2, mz, e.len + (deep > 0.3 ? 0.4 : 0), y1 - y0, deep, yaw);
    for (const y of [5.4, 8.2, 10.7]) k.box(matt, 0x7a5b4d, mx, y, mz, e.len + 0.42, 0.05, 0.53, yaw);
    const posts = Math.max(1, Math.round(e.len / 8.6));
    for (let i = 0; i <= posts; i++) {
      const [x, z] = at((i * e.len) / posts);
      if (lane(x, z, 0.9) || inWay(x, z)) continue;
      k.box(matt, 0xcfc8bb, x, TOP / 2 - 0.1, z, 0.75, TOP - 0.2, 0.75, yaw);
      b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, DECK, true);
    }
    const n = Math.max(1, Math.round(e.len / 1.6));
    let from = -1;
    for (let i = 0; i <= n; i++) {
      const [x, z] = at(((Math.min(i, n - 1) + 0.5) * e.len) / n);
      const wall = i < n && !lane(x, z, 1.4) && !inWay(x, z) && !(i % 27 === 13);
      if (wall && from < 0) from = i;
      if (wall || from < 0) continue;
      const [p, q] = [at((from * e.len) / n), at((i * e.len) / n)];
      k.box(matt, BROWN, (p[0] + q[0]) / 2, 0.5, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]), 1, 0.3, yaw);
      const parts = Math.max(1, Math.ceil(Math.min(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) / 0.5));
      for (let s = 0; s < parts; s++) {
        const [u0, u1, v0, v1] = [p[0] + ((q[0] - p[0]) * s) / parts, p[0] + ((q[0] - p[0]) * (s + 1)) / parts, p[1] + ((q[1] - p[1]) * s) / parts, p[1] + ((q[1] - p[1]) * (s + 1)) / parts];
        b.collider(Math.min(u0, u1) - 0.15, Math.max(u0, u1) + 0.15, Math.min(v0, v1) - 0.15, Math.max(v0, v1) + 0.15, 0, 1, true);
      }
      from = -1;
    }
  }
  for (const [x0, x1, z0, z1] of footprintBoxes({ o: RING as [number, number][], h: [] }, 2, 0.6)) b.collider(x0, x1, z0, z1, DECK, TOP - 1.1, true);
  yield 'walls';

  // ---- the bays, the columns between the noses, the beams, the lamps, the cars
  // what the lamps throw on the floor and on the deck: soft, a little by day and most of what there is to see by at night
  const glow = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffe9c8, emissiveMap: soft(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, roughness: 1 });
  b.nightGlow(glow, 0.1, 0.42);
  for (let x = FIRST; x < 60; x += PITCH * 2) for (const z of [-140, -98, -70, -30, 30, 70, 98, 140]) if (inside(x, z, 3)) b.light(0xffeccf, 30, 26, x, DECK - 0.6, z, 0);
  const cars: LotCar[] = [];
  const line = vcMat(0.8);
  const sheet = new SignSheet([1024, 512]);
  const names = NAMES.map(([name, bg, fg]) => sheet.text(250, 60, name, fg, bg, '"Segoe UI", system-ui, Arial, sans-serif'));
  const exit = sheet.text(250, 60, '←  Exit', '#ffffff', '#b81c22', '"Segoe UI", system-ui, Arial, sans-serif');
  for (let c = 0; FIRST + c * PITCH < 62; c++) {
    const aisle = FIRST + c * PITCH;
    const nose = aisle + PITCH / 2;
    for (let i = -60; i <= 60; i++) {
      const z = i * BAY.w;
      for (const s of [-1, 1]) {
        const x = nose + s * (BAY.l / 2 + 0.05);
        const fits = ([[-1, -1], [-1, 1], [1, -1], [1, 1]] as const).every(([p, q]) => inside(x + (p * BAY.l) / 2, z + (q * BAY.w) / 2, 0.7) && !lane(x + (p * BAY.l) / 2, z + (q * BAY.w) / 2, 0.8)) && !lane(x, z, 1.4) && !inWay(x, z, 2.5);
        if (!fits) continue;
        for (const q of [-1, 1]) k.box(line, 0xe8e6df, x, 0.022, z + (q * BAY.w) / 2, BAY.l, 0.008, 0.1);
        const r = rng(hash32(`rental ${c} ${i} ${s}`));
        if (r() > 0.7) continue;
        const kind = r() < 0.5 ? 0 : r() < 0.92 ? 1 : 2;
        cars.push({ x: x + s * 0.1, z, yaw: (s > 0 ? -Math.PI / 2 : Math.PI / 2) + (r() - 0.5) * 0.05, kind, color: PAINT[Math.floor(r() * PAINT.length)] });
      }
      if (i % 3 === 0) {
        const z1 = z + BAY.w / 2;
        if (inside(nose, z1, 0.6) && !lane(nose, z1, 0.9) && !inWay(nose, z1, 0.5)) {
          k.box(matt, 0xc9c6be, nose, DECK / 2, z1, 0.6, DECK, 0.6);
          k.box(matt, 0xd8a92c, nose, 0.45, z1, 0.63, 0.9, 0.63);
          b.collider(nose - 0.32, nose + 0.32, z1 - 0.32, z1 + 0.32, 0, DECK, true);
        }
        if (inside(nose, z1, 0.4) && inside(nose, z1 + 3 * BAY.w, 0.4)) k.box(matt, 0xaeaba4, nose, DECK - 0.25, z1 + 1.5 * BAY.w, 0.45, 0.5, 3 * BAY.w);
        if (inside(aisle, z1, 0.6)) {
          k.box(glowMat(), 0xfff3da, aisle, DECK - 0.1, z1, 0.22, 0.08, 1.5);
          k.box(steel, 0x7d8186, aisle, DECK - 0.04, z1, 0.34, 0.06, 1.7);
          if (i % 6 === 0) {
            const pool = new THREE.PlaneGeometry(21, 19);
            pool.rotateX(-Math.PI / 2);
            k.add(pool, glow, 0xffffff, aisle, 0.03, z1);
            const above = new THREE.PlaneGeometry(15, 15);
            above.rotateX(Math.PI / 2);
            k.add(above, glow, 0x8c8880, aisle, DECK - 0.03, z1);
          }
          if (inside(aisle + PITCH, z1, 0.6)) k.cyl(steel, 0x8f9499, aisle + PITCH / 2, DECK - 0.42, z1 + 1, 0.07, 0.07, PITCH, 6, 0, 0, Math.PI / 2);
        }
      }
    }
    // whose cars these are, over the aisle
    for (const [j, z] of [-128, -44, 44, 128].entries()) {
      if (!inside(aisle, z, 1.5) || lane(aisle, z, 0.5)) continue;
      const px = j === 1 || j === 2 ? names[(c * 2 + j) % names.length] : c % 3 === 1 ? exit : names[(c + j * 2) % names.length];
      for (const s of [-1, 1]) {
        k.box(steel, 0x3b3f45, aisle + s * 1.3, DECK - 0.35, z, 0.05, 0.7, 0.05);
        sheet.quad(k, px, aisle, DECK - 0.95, z + s * 0.07, 3.1, 0.75, s > 0 ? 0 : Math.PI);
      }
      k.box(steel, 0x24272c, aisle, DECK - 0.95, z, 3.2, 0.85, 0.1);
    }
    yield 'bays';
  }
  // ---- the way in for those who bring one back, at the north-east corner: the letters over it
  const back = new SignSheet([1024, 256]);
  const words = back.add(1000, 150, (g, w, h) => {
    g.fillStyle = '#8f6d5d';
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [d, c] of [[4, '#3a2a22'], [0, '#efe9dc']] as const) {
      g.fillStyle = c;
      g.font = '800 50px "Segoe UI", Arial, sans-serif';
      g.fillText('R E N T A L   C A R', w / 2 + d, 34 + d);
      g.font = '900 92px "Segoe UI", Arial, sans-serif';
      g.fillText('R E T U R N', w / 2 + d, 102 + d);
    }
  });
  const warn = back.text(1000, 50, 'BRING IT BACK FULL   •   CATS MAY NOT DRIVE', '#ffffff', '#7c1d22', '"Segoe UI", Arial, sans-serif');
  back.quad(k, words, 58.45, 8.2, -167, 9.6, 1.44, Math.PI / 2, 0xffffff, true);
  back.quad(k, warn, 58.5, DECK + 0.35, -167, 9.6, 0.48, Math.PI / 2);
  // lamps on arms over the letters
  for (const z of [-170.5, -167, -163.5]) {
    k.box(steel, 0x2b2e33, 59, 9.35, z, 1.3, 0.06, 0.06);
    k.box(glowMat(), 0xfff0d2, 59.5, 9.28, z, 0.24, 0.06, 0.7);
  }
  const wash = new THREE.PlaneGeometry(12.5, 4);
  wash.rotateY(Math.PI / 2);
  k.add(wash, glow, 0xffffff, 58.52, 8.4, -167);
  b.light(0xffeccf, 26, 18, 63, 9, -167, 0);

  const group = new THREE.Group();
  k.flush(group);
  b.add(group);
  yield 'garage meshes';
  plantLotCars(b, cars);
  b.zone('Rent-A-Car Center garage', -148, 60, -175, -65);
  b.zone('Rent-A-Car Center garage', -148, -46, -65, 65);
  b.zone('Rent-A-Car Center garage', -148, 60, 65, 175);
}
