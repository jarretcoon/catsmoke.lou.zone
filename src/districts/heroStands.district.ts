// Valet podiums, ticket booths, pool bars and a bus stop: the small things that stand on their own (heroStandsPlan.ts says where). A district each, since
// they are far apart: a few boxes, one painted sheet, somebody working there, and F at the front.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR_SHOPS } from '../world/doorOddsCatalogs';
import '../world/frontageCatalogs';
import '../world/mandalayBeachCatalogs';
import '../world/northBlockCatalogs';
import '../world/northStreetCatalogs';
import '../world/walkinCatalogsArena';
import '../world/walkinCatalogsResidual';
import { boxOfficeCatalog, eventParkingCatalog, valetCatalog } from '../world/walkinFixtures';
import * as R from '../world/realScale.ts';
import { mesh, std } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { HALF, STANDS } from './heroStandsPlan.ts';
import type { Stand } from './heroStandsPlan.ts';
import { clearing } from './laneClear.ts';
import { SLAB, Sheet, fill, glass, type } from './placeKit.ts';
import type { Paint, V3 } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';

const OUT = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] } as const;

/** The menus that are made to order are made here, so the plan stays plain data. */
function menu(s: Stand): string | undefined {
  if (s.catalog?.startsWith('valet:')) return valetCatalog(s.catalog.slice(6));
  if (s.catalog === 'shark') return boxOfficeCatalog('sharkreef-box', 'Shark Reef Tickets', 'Mandalay Bay • the sunken temple, 2,000 sharks and a ray pool', ['Shark Reef Ticket', 'Adult admission, cat free if it does not chase the fish. Collectible.', 30]);
  if (s.catalog === 'parking') return eventParkingCatalog();
  if (s.catalog === 'do-mgm-box') return DOOR_SHOPS['do-mgm-box'].id;
  return s.catalog;
}

const signArt = (s: Stand): Paint => (g, w, h, dark) => {
  fill(g, s.board, 0, 0, w, h);
  g.strokeStyle = s.ink;
  g.globalAlpha = dark ? 0.9 : 0.5;
  g.lineWidth = 2;
  g.strokeRect(4, 4, w - 8, h - 8);
  g.globalAlpha = 1;
  type(g, s.sign, w / 2, h * 0.4, w * 0.88, h * 0.5, { font: SLAB, color: s.ink });
  type(g, s.sub, w / 2, h * 0.79, w * 0.84, h * 0.18, { color: s.ink });
};

const stripes = ([a, c]: readonly [string, string], n: number): Paint => (g, w, h, dark) => {
  for (let i = 0; i < n; i++) fill(g, i % 2 ? c : a, (i * w) / n, 0, w / n + 1, h);
  if (dark) fill(g, 'rgba(0,0,0,0.6)', 0, 0, w, h);
};

/** A booth's window: the lit room, a rack of leaflets, a screen, and the clerk behind the glass. */
const windowArt = (s: Stand): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#f2d9a8' : '#8f8674', 0, 0, w, h);
  fill(g, dark ? '#d9b87e' : '#6f6858', 0, h * 0.62, w, h * 0.38);
  for (let i = 0; i < 8; i++) fill(g, ['#c8382a', '#2c6bd1', '#e8c23a', '#1a7a50'][i % 4], w * (0.06 + (i % 4) * 0.055), h * (0.16 + Math.floor(i / 4) * 0.24), w * 0.042, h * 0.19);
  fill(g, '#14181c', w * 0.72, h * 0.14, w * 0.22, h * 0.26);
  fill(g, s.board, w * 0.735, h * 0.17, w * 0.19, h * 0.2);
  const cx = w * 0.5;
  g.fillStyle = s.board; // shoulders, neck, face, hair
  g.beginPath();
  g.ellipse(cx, h * 0.95, w * 0.105, h * 0.4, 0, Math.PI, 0);
  g.fill();
  fill(g, '#ffffff', cx - w * 0.014, h * 0.56, w * 0.028, h * 0.16);
  g.fillStyle = '#b98662';
  g.beginPath();
  g.ellipse(cx, h * 0.4, w * 0.04, h * 0.125, 0, 0, 7);
  g.fill();
  g.fillStyle = '#2a1c14';
  g.beginPath();
  g.ellipse(cx, h * 0.345, w * 0.045, h * 0.095, 0, Math.PI, 0);
  g.fill();
  fill(g, '#3a3428', 0, h * 0.86, w, h * 0.14);
  g.fillStyle = 'rgba(255,255,255,0.12)'; // the glass catches the light
  g.beginPath();
  g.moveTo(w * 0.62, 0);
  g.lineTo(w * 0.74, 0);
  g.lineTo(w * 0.52, h);
  g.lineTo(w * 0.4, h);
  g.fill();
  for (const u of [0, 0.325, 0.665, 0.988]) fill(g, '#1c1c20', w * u, 0, w * 0.012, h);
};

/** The bus company's board: the loop it drives and its stops. */
const routeArt = (s: Stand): Paint => (g, w, h) => {
  fill(g, '#f6f4ee', 0, 0, w, h);
  fill(g, s.board, 0, 0, w, h * 0.16);
  type(g, 'ROUTE MAP', w / 2, h * 0.08, w * 0.8, h * 0.09, { color: s.ink });
  g.strokeStyle = s.board;
  g.lineWidth = 4;
  g.strokeRect(w * 0.26, h * 0.26, w * 0.42, h * 0.6);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = '#141414';
    g.beginPath();
    g.arc(i % 2 ? w * 0.68 : w * 0.26, h * (0.3 + 0.1 * i), 4, 0, 7);
    g.fill();
    fill(g, '#8a8a8a', i % 2 ? w * 0.74 : w * 0.06, h * (0.29 + 0.1 * i), w * 0.14, 3);
  }
};

function stand(s: Stand) {
  return function* build(b: DistrictBuilder, glow: Glow): Generator<string> {
    const out = OUT[s.face];
    const along = [out[1], -out[0]] as const;
    const y0 = R.y(s.x, s.z) - b.frame.y;
    /** `u` metres to the right as the customer sees it, `d` metres toward the customer. */
    const P = (u: number, y: number, d: number): V3 => [along[0] * u + out[0] * d, y0 + y, along[1] * u + out[1] * d];
    const turn = Math.atan2(-along[1], along[0]);
    const box = (u0: number, u1: number, ya: number, yb: number, d0: number, d1: number, m: THREE.Material): void => {
      const [x, y, z] = P((u0 + u1) / 2, (ya + yb) / 2, (d0 + d1) / 2);
      mesh(b, new THREE.BoxGeometry(u1 - u0, yb - ya, d1 - d0), m, x, y, z).rotation.y = turn;
    };
    const solid = (u0: number, u1: number, top: number, d0: number, d1: number): void => {
      const [a, c] = [P(u0, 0, d0), P(u1, 0, d1)];
      b.collider(Math.min(a[0], c[0]), Math.max(a[0], c[0]), Math.min(a[2], c[2]), Math.max(a[2], c[2]), y0, y0 + top, true);
    };
    const sheet = new Sheet(b, 512, true);
    const face = (c: ReturnType<Sheet['cell']>, u0: number, u1: number, ya: number, yb: number, d: number): void => sheet.quad(c, P(u0, yb, d), P(u1, yb, d), P(u1, ya, d), P(u0, ya, d));
    /** The same, seen from behind and from the two sides. */
    const back = (c: ReturnType<Sheet['cell']>, u0: number, u1: number, ya: number, yb: number, d: number): void => sheet.quad(c, P(u1, yb, d), P(u0, yb, d), P(u0, ya, d), P(u1, ya, d));
    const right = (c: ReturnType<Sheet['cell']>, d0: number, d1: number, ya: number, yb: number, u: number): void => sheet.quad(c, P(u, yb, d1), P(u, yb, d0), P(u, ya, d0), P(u, ya, d1));
    const left = (c: ReturnType<Sheet['cell']>, d0: number, d1: number, ya: number, yb: number, u: number): void => sheet.quad(c, P(u, yb, d0), P(u, yb, d1), P(u, ya, d1), P(u, ya, d0));
    const board = std(b, { color: new THREE.Color(s.board), roughness: 0.7 });
    const wood = std(b, { color: 0x3a2618, roughness: 0.65 });
    const brass = std(b, { color: 0xc8a24a, roughness: 0.35, metalness: 0.8 });
    const steel = std(b, { color: 0x9aa0a6, roughness: 0.4, metalness: 0.7 });
    const ink = new THREE.Color(s.ink);
    const line = (a: V3, c: V3): void => glow.line(new THREE.Vector3(...a), new THREE.Vector3(...c), ink);
    /** Somebody who works there: they stand, looking out over the counter. */
    const staff = (u: number, d: number): void => {
      const [ax, , az] = P(u, 0, d);
      const [cx, , cz] = P(u, 0, d + 0.25);
      b.crowd.tourists.push({ pts: [[s.x + ax, s.z + az], [s.x + cx, s.z + cz]], prop: 'none', y: R.y(s.x, s.z) });
    };
    const [hu, hd] = HALF[s.kind];
    let front = hd;

    if (s.kind === 'podium') {
      box(-0.5, 0.5, 0, 1.12, -0.3, 0.3, wood);
      box(-0.56, 0.56, 1.12, 1.18, -0.36, 0.36, brass);
      face(sheet.cell(190, 110, signArt(s)), -0.44, 0.44, 0.45, 1.0, 0.315);
      box(0.65, 1.25, 0, 1.45, -0.3, -0.12, wood); // the key box, its keys on hooks
      for (let i = 0; i < 12; i++) box(0.74 + (i % 4) * 0.13, 0.78 + (i % 4) * 0.13, 0.7 + Math.floor(i / 4) * 0.22, 0.8 + Math.floor(i / 4) * 0.22, -0.12, -0.09, brass);
      const [px, py, pz] = P(-0.95, 1.2, 0);
      mesh(b, new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), steel, px, py, pz);
      mesh(b, new THREE.ConeGeometry(1.15, 0.42, 8), std(b, { color: new THREE.Color(s.cloth[0]), roughness: 0.85 }), px, py + 1.3, pz);
      solid(-0.56, 1.25, 1.2, -0.36, 0.36);
      line(P(-0.5, 0.4, 0.33), P(0.5, 0.4, 0.33));
      staff(0, -0.95);
    } else if (s.kind === 'booth') {
      box(-hu, hu, 0, 1.0, -hd, hd, board);
      box(-hu, hu, 1.0, 2.6, -hd, -hd + 0.1, board);
      for (const u of [-hu, hu - 0.12]) for (const d of [-hd, hd - 0.12]) box(u, u + 0.12, 1.0, 2.6, d, d + 0.12, steel);
      box(-hu - 0.1, hu + 0.1, 0.98, 1.05, hd - 0.1, hd + 0.28, steel); // the counter
      box(-hu - 0.15, hu + 0.15, 2.6, 3.3, -hd - 0.15, hd + 0.15, board);
      const window = sheet.cell(320, 160, windowArt(s));
      face(window, -hu + 0.1, hu - 0.1, 1.05, 2.6, hd - 0.02);
      right(window, -hd, hd, 1.05, 2.6, hu - 0.02);
      left(window, -hd, hd, 1.05, 2.6, -hu + 0.02);
      const art = sheet.cell(400, 84, signArt(s));
      face(art, -hu - 0.05, hu + 0.05, 2.65, 3.25, hd + 0.17);
      back(art, -hu - 0.05, hu + 0.05, 2.65, 3.25, -hd - 0.17);
      const cloth = sheet.cell(260, 40, stripes(s.cloth, 11));
      sheet.quad(cloth, P(-hu, 2.6, hd + 0.02), P(hu, 2.6, hd + 0.02), P(hu, 2.25, hd + 0.95), P(-hu, 2.25, hd + 0.95));
      sheet.quad(cloth, P(hu, 2.58, hd + 0.02), P(-hu, 2.58, hd + 0.02), P(-hu, 2.23, hd + 0.95), P(hu, 2.23, hd + 0.95));
      line(P(-hu, 2.62, hd + 0.18), P(hu, 2.62, hd + 0.18));
      line(P(-hu, 3.28, hd + 0.18), P(hu, 3.28, hd + 0.18));
      solid(-hu, hu, 3.3, -hd, hd);
      front = hd + 0.28;
    } else if (s.kind === 'bar') {
      // an open bar: a counter on three sides, the bottles on the back wall, a striped roof on four posts
      box(-hu, hu, 0, 1.06, hd - 0.5, hd, board);
      for (const u of [-hu, hu - 0.45]) box(u, u + 0.45, 0, 1.06, -hd, hd - 0.5, board);
      box(-hu - 0.06, hu + 0.06, 1.06, 1.12, hd - 0.56, hd + 0.12, wood);
      for (const u of [-hu - 0.06, hu - 0.5]) box(u, u + 0.56, 1.06, 1.12, -hd, hd - 0.56, wood);
      box(-hu + 0.45, hu - 0.45, 0, 2.7, -hd, -hd + 0.12, wood);
      face(sheet.cell(400, 130, glass({ goods: 'shelves', metres: hu * 2 - 1, tall: 1.5, frame: '#3a2618', paint: ['#2f6a3a', '#8a4a1a', '#c8a23a', '#d8e4e8', '#7a1f2a'] })), -hu + 0.5, hu - 0.5, 1.15, 2.6, -hd + 0.14);
      for (const u of [-hu, hu - 0.12]) for (const d of [-hd, hd - 0.12]) box(u, u + 0.12, 1.1, 2.9, d, d + 0.12, wood);
      const [e, r] = [0.55, 3.75];
      const cloth = sheet.cell(420, 60, stripes(s.cloth, 17));
      const side = sheet.cell(200, 60, stripes(s.cloth, 9));
      const [fl, fr, bl, br] = [P(-hu - e, 2.85, hd + e), P(hu + e, 2.85, hd + e), P(-hu - e, 2.85, -hd - e), P(hu + e, 2.85, -hd - e)];
      const [tl, tr] = [P(-hu + 1.2, r, 0), P(hu - 1.2, r, 0)];
      // each slope, and the same slope from below
      for (const [c, q] of [[cloth, [tl, tr, fr, fl]], [cloth, [tr, tl, bl, br]], [side, [tr, tr, br, fr]], [side, [tl, tl, fl, bl]]] as const) {
        sheet.quad(c, q[0], q[1], q[2], q[3]);
        sheet.quad(c, q[1], q[0], q[3], q[2]);
      }
      const art = sheet.cell(400, 100, signArt(s));
      box(-1.5, 1.5, 2.9, 3.65, hd + e - 0.08, hd + e, board);
      face(art, -1.46, 1.46, 2.93, 3.62, hd + e + 0.015);
      line(P(-hu - e, 2.84, hd + e), P(hu + e, 2.84, hd + e));
      line(P(-1.5, 2.88, hd + e + 0.02), P(1.5, 2.88, hd + e + 0.02));
      solid(-hu, hu, 1.12, hd - 0.5, hd);
      solid(-hu, -hu + 0.45, 1.12, -hd, hd - 0.5);
      solid(hu - 0.45, hu, 1.12, -hd, hd - 0.5);
      solid(-hu, hu, 2.7, -hd, -hd + 0.12);
      staff(0.4, 0);
    } else {
      const [px, py, pz] = P(0, 1.5, -0.08);
      mesh(b, new THREE.CylinderGeometry(0.045, 0.045, 3, 10), steel, px, py, pz);
      box(-0.45, 0.45, 2.35, 3.0, -0.03, 0.03, board);
      const art = sheet.cell(180, 130, signArt(s));
      face(art, -0.44, 0.44, 2.36, 2.99, 0.045);
      back(art, -0.44, 0.44, 2.36, 2.99, -0.045);
      box(-0.36, 0.36, 0.9, 1.95, -0.03, 0.03, steel);
      face(sheet.cell(150, 220, routeArt(s)), -0.33, 0.33, 0.93, 1.92, 0.045);
      solid(-0.36, 0.36, 3, -0.12, 0.06);
    }
    yield* sheet.build(0.08, 0.75, { roughness: 0.55 });

    const catalog = menu(s);
    const [sx, , sz] = P(0, 0, front + 0.9);
    b.shopSpots.push({ kind: s.kind === 'bar' ? 'bar' : 'store', position: b.toWorld(sx, y0, sz), radius: 2.4, label: s.label, ...(s.hint ? { hint: s.hint } : {}), ...(catalog ? { catalog } : {}) });
    yield s.id;
  };
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  const ids: string[] = [];
  for (const s of STANDS) {
    const site = { x0: s.x - 4, x1: s.x + 4, z0: s.z - 4, z1: s.z + 4 };
    ids.push(...(await raiseDistrict(registry, { id: s.id, zone: s.zone, origin: { x: s.x, z: s.z }, site, seenFrom: 130, near: LOW_NEAR, paving: null, estimate: { vertices: 1500, geometryMB: 0.1, canvasMB: 3 }, pieces: [stand(s)] })));
  }
  return ids;
}
