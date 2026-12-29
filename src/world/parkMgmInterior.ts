import * as THREE from 'three';
import { looksUsable } from './usable';
import { deskCatalog, fixtureSpot } from './walkinFixtures';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import type { CasinoSpec } from './casinos';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, kitSeat, usableDoor, vcMat, type PeopleLists } from './interiorKit';
import { canvasTex, lazyInterior, mapLit, prng } from './themedKit';
import { SignSheet, cable, floorRect, gateOf, pottedPalm } from './walkinKit';
import { DOOR_SHOPS } from './doorOddsCatalogs';
import './walkinCatalogs3';
import { buildParkMgmShops } from './parkMgmShops';

/*
 * PARK MGM, walk-in (build 6). The open ground between the Strip fronts and the tower (x -62..-30, z 319..336)
 * is the casino; the old "street doors" box on the Strip (frontageTropHarmon.ts, z 326.6..332.6) is a thin glass
 * front now and a short covered walk (x -29..-20) leads from it to the casino's door.
 * Park MGM is the casual one: warm wood, brass, steel "tree" canopies for lights, green and amber.
 * - NE: the front desk under the PARK MGM name; NW: the NoMad-style Library (floor-to-ceiling books, a fire);
 * - the north wall also holds the ON THE RECORD speakeasy door; the south wall: the sports book dressed as a
 *   sports bar, the Dolby Live portal (5,200 seats) and Bavette's Steakhouse & Bar.
 */

export const PMGM = { CX0: -62, CX1: -29.8, CZ0: 319, CZ1: 335.6, H: 9 };
const { CX0, CX1, CZ0, CZ1, H: CH } = PMGM;
const CY = 6.3;
const ix0 = CX0 + 0.6;
const ix1 = CX1 - 0.6;
const iz0 = CZ0 + 0.6;
const iz1 = CZ1 - 0.6;
const DOOR_Z = 329.6;
const DOOR_W = 5.6;
/** The covered walk from the Strip glass (x -20.3) to the casino door (x -29.2). */
const WALK = { x0: CX1 + 0.6, x1: -20.2, z0: 326.6, z1: 332.6 };

type Rect = [number, number, number, number];
const SPINE: Rect = [-51, ix1, 327.2, 332.2];
const LIBRARY: Rect = [ix0, -52.4, iz0, 327];
const SPORTS: Rect = [ix0, -51.2, 328.2, iz1];
const DESK: Rect = [-41, ix1, iz0, 324.2];
const OTR: Rect = [-47.4, -43, iz0, 322.6];
const DOLBY: Rect = [-49.8, -44.6, 332.4, iz1];
const BAVETTE: Rect = [-43.4, -33.4, 331.8, iz1];

type Table = { game: 'blackjack' | 'roulette' | 'craps'; x: number; z: number; rot?: number; label: string; vipOnly?: boolean };
const TABLES: Table[] = [
  { game: 'blackjack', x: -50.6, z: 324.6, label: 'Park MGM Blackjack' },
  { game: 'roulette', x: -42.2, z: 325.4, label: 'Park MGM Roulette' },
];

// ---------------------------------------------------------------- textures
function woodFloor(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6a4a2a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = ['#7a5632', '#6a4a2a', '#84603a', '#5e4224'][i % 4];
      ctx.fillRect(0, i * 32, w, 30);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(0, i * 32 + 30, w, 2);
      for (let j = 0; j < 3; j++) ctx.fillRect(((i * 61 + j * 97) % 240) + 4, i * 32, 2, 30);
    }
  }, true);
}
let _park: THREE.CanvasTexture | null = null;
/** Park MGM's carpet: deep pine green with a quiet lattice, scattered leaves in teal and a few brass seeds (tile = 3.2 m). */
export function parkCarpet(): THREE.CanvasTexture {
  return (_park ??= canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#16251f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(70,120,96,0.28)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 64, 0);
      ctx.lineTo(i * 64 + h, h);
      ctx.moveTo(i * 64 + h, 0);
      ctx.lineTo(i * 64, h);
      ctx.stroke();
    }
    let seed = 91;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) {
      const x = r() * w;
      const y = r() * h;
      const a = r() * Math.PI;
      const sz = 7 + r() * 7;
      const seed2 = r() >= 0.72;
      for (const ox of [-w, 0, w])
        for (const oy of [-h, 0, h]) {
          ctx.save();
          ctx.translate(x + ox, y + oy);
          ctx.rotate(a);
          ctx.beginPath();
          if (seed2) {
            ctx.fillStyle = 'rgba(190,150,96,0.9)';
            ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(46,110,88,0.8)';
            ctx.ellipse(0, 0, sz, sz * 0.38, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(10,20,16,0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-sz, 0);
            ctx.lineTo(sz, 0);
            ctx.stroke();
          }
          ctx.restore();
        }
    }
  }, true));
}
function deskStone(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8bca4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(90,70,40,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 2; i++) {
      ctx.strokeRect(0, 0, w, h);
      ctx.beginPath();
      ctx.moveTo(i * 128, 0);
      ctx.lineTo(i * 128, h);
      ctx.stroke();
    }
  }, true);
}
function bookshelves(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#2a1a10';
  ctx.fillRect(0, 0, w, h);
  const rows = 6;
  const rh = h / rows;
  const cols = ['#7a1a1a', '#1a3a5a', '#2a5a3a', '#8a6a2a', '#4a2a5a', '#6a4a2a', '#d8c8a0', '#2a2a2a', '#8a3a2a', '#3a5a6a'];
  let seed = 41;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < rows; i++) {
    let x = 4;
    while (x < w - 6) {
      const bw = 5 + r() * 9;
      const bh = rh * (0.62 + r() * 0.3);
      ctx.fillStyle = cols[Math.floor(r() * cols.length)];
      ctx.fillRect(x, (i + 1) * rh - 4 - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,230,160,0.35)';
      ctx.fillRect(x + 1, (i + 1) * rh - 4 - bh + 5, bw - 2, 2);
      x += bw + 0.5;
    }
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(0, (i + 1) * rh - 4, w, 4);
  }
}

/** A bar stool; Lou can sit on it ([G]), looking toward `face` (the bar it is drawn at). */
function stool(k: Kit, x: number, z: number, seat: number, face: [number, number]): void {
  k.cyl(vcMat(0.3, 0.7), 0xb08a5a, x, 0.3, z, 0.03, 0.03, 0.6, 5);
  k.cyl(vcMat(0.5), seat, x, 0.62, z, 0.2, 0.2, 0.08, 10);
  kitSeat(k, 'stool', x, z, 0.66, face);
}
/** A weathered-steel "tree" canopy pendant (like the shade trees in The Park): a hex plate with an amber underside. */
function canopyLamp(k: Kit, x: number, y: number, z: number, r: number, cy: number): void {
  cable(k, x, y + 0.15, z, cy, 0x7a5a40);
  k.cyl(vcMat(0.8, 0.4), 0x7a5a40, x, y, z, r, r, 0.1, 6, 0.2);
  k.cyl(glowMat(), 0xffc878, x, y - 0.07, z, r * 0.82, r * 0.82, 0.03, 6, 0.2);
  for (let i = 0; i < 3; i++) k.cyl(vcMat(0.8, 0.4), 0x7a5a40, x + Math.cos(i * 2.1) * r * 0.5, y + 0.25, z + Math.sin(i * 2.1) * r * 0.5, r * 0.3, r * 0.3, 0.06, 6, i);
}
function chesterfield(k: Kit, x: number, z: number, ry: number, len: number, leather: number): void {
  k.at(x, 0, z, ry, () => {
    k.box(vcMat(0.5), leather, 0, 0.32, 0, len, 0.5, 0.95);
    k.box(vcMat(0.5), leather, 0, 0.7, -0.42, len, 0.6, 0.18);
    for (const sx of [-1, 1]) k.box(vcMat(0.5), leather, (sx * (len - 0.28)) / 2, 0.5, 0, 0.28, 0.55, 0.95);
  });
}

// ---------------------------------------------------------------- build
/** `southOpen`: the covered walk has a way out in its south wall, so no sconces hang there (src/districts/insideParkMgm.district.ts). */
/** `way`: the floor goes on through the north wall (src/districts/moreFloor.ts), and the blackjack table that stood before it is in there. */
export function buildParkMgmWalkIn(b: WorldBuilder, southOpen = false, o: Partial<CasinoSpec> = {}, way?: { side: 'north' | 'south' | 'east' | 'west'; at: number; width: number }): void {
  buildCasinoFloor(b, {
    id: 'park-mgm',
    casinoName: 'Park MGM',
    minX: CX0,
    maxX: CX1,
    minZ: CZ0,
    maxZ: CZ1,
    height: CH,
    entrance: { side: 'east', at: DOOR_Z, width: DOOR_W },
    ...(way && { extraEntrances: [{ ...way, inner: true }] }),
    interior: {
      ceiling: 'drop',
      ceilingY: CY,
      chandeliers: false,
      bar: false,
      columns: false,
      cashier: true,
      sportsbook: false,
      highLimit: false,
      fill: 0.85,
      trim: 0xb08a5a,
      cove: 0x40e0c0,
      wainscot: 0x3a2a1c,
      upperWall: 0x2a3a34,
      seat: 0x2a6a5a,
      slotThemes: [2, 0, 5, 3, 7],
      paths: [SPINE, ...(way ? [[way.at - way.width / 2, way.at + way.width / 2, iz0, 327.2] as Rect] : [])],
      keepOut: [LIBRARY, SPORTS, DESK, OTR, DOLBY, BAVETTE],
    },
    carpet: ['#16241f', '#2f6a5a', '#d8b878'],
    wall: 0x2a3a34,
    ceiling: 0x141c18,
    ceilingGlow: 0x2a6a5a,
    light: 0xffe0b0,
    // one island between the tables, and a row that keeps the front desk's queue off the way in
    slots: { accent: '#40e0c0', topper: 0x40e0c0, rows: [
        { x: -46.76, z: 325.2, count: 4, along: 'z', facing: -Math.PI / 2 },
        { x: -46.04, z: 325.2, count: 4, along: 'z', facing: Math.PI / 2 },
        { x: -35.6, z: 326.6, count: 6, along: 'x', facing: 0 },
      ] },
    slotLabel: 'Park MGM Slots',
    tables: way ? TABLES.slice(1) : TABLES,
    felt: 0x1a4a3a,
    guard: { kick: [-16, DOOR_Z] },
    pickups: [
      { x: -60.4, y: 1.2, z: 321.0, amount: 5, label: 'Library Bookmark Stash!' },
      { x: -56.4, y: 1.3, z: 333.8, amount: 4, label: 'Sports Bar Tip Jar' },
    ],
    tourists: [
      { pts: [[-16, DOOR_Z], [-30, DOOR_Z], [-44, 330], [-56, 330]], prop: 'camera' },
      { pts: [[-16, 328], [-31, 328], [-31.2, 325.2], [-38, 325.2]], prop: 'bag' },
    ],
    ...o,
  });
  b.zone('Park MGM Casino', ix0, ix1, iz0, iz1);
  b.zone('The Library (Park MGM)', LIBRARY[0], LIBRARY[1], LIBRARY[2], LIBRARY[3]);
  b.zone('Park MGM Front Desk', DESK[0], DESK[1], DESK[2], DESK[3]);
  b.zone('BetMGM Sportsbook & Bar (Park MGM)', SPORTS[0], SPORTS[1], SPORTS[2], SPORTS[3]);
  b.zone('Bavette’s Steakhouse (Park MGM)', BAVETTE[0], BAVETTE[1], BAVETTE[2], BAVETTE[3]);
  b.zone('Park MGM Street Entrance', WALK.x0 - 0.6, -20, WALK.z0, WALK.z1);

  // the covered walk from the Strip glass to the casino door: a floor, a roof with a light strip, a directory
  {
    const k = new Kit();
    const ds = new SignSheet([512, 256]);
    const sDir = ds.text(512, 120, 'PARK MGM', '#f0e4cc', '#10181a', 'Georgia, "Times New Roman", serif', 'CASINO • THE PARK • EATALY • DOLBY LIVE', '#b08a5a');
    const sCan = ds.text(512, 100, 'CASINO', '#f6e8c8', '#10181a', 'Georgia, "Times New Roman", serif', 'PARK MGM • THE PARK • EATALY', '#b08a5a');
    const cx = (WALK.x0 + WALK.x1) / 2;
    const cz = (WALK.z0 + WALK.z1) / 2;
    k.box(vcMat(0.8), 0x16241f, cx, 0.03, cz, WALK.x1 - WALK.x0, 0.06, WALK.z1 - WALK.z0);
    k.box(glowMat(), 0xb08a5a, cx, 0.07, cz - 2.6, WALK.x1 - WALK.x0, 0.02, 0.06);
    k.box(glowMat(), 0xb08a5a, cx, 0.07, cz + 2.6, WALK.x1 - WALK.x0, 0.02, 0.06);
    k.box(vcMat(0.6, 0.3), 0x2a2622, cx, 6.5, cz, WALK.x1 - WALK.x0 + 0.2, 0.3, WALK.z1 - WALK.z0 + 0.4);
    k.box(glowMat(), 0xffe0b0, cx, 6.32, cz, WALK.x1 - WALK.x0 - 1, 0.04, 0.5);
    // the directory hangs on the south wall of the walk, facing north
    k.box(vcMat(0.4, 0.5), 0x10181a, cx + 2.2, 4.2, WALK.z1 - 0.12, 3.6, 1.0, 0.06);
    ds.quad(k, sDir, cx + 2.2, 4.2, WALK.z1 - 0.16, 3.4, 0.8, Math.PI);
    // a lit canopy over the street door, with the casino name on its face
    k.box(vcMat(0.4, 0.5), 0x10181a, -18.7, 3.6, 329.6, 2.0, 0.2, 4.2);
    k.box(glowMat(), 0xffd8a0, -18.7, 3.48, 329.6, 1.8, 0.03, 4.0);
    for (const dz of [-2.0, 2.0]) k.cyl(vcMat(0.3, 0.8), 0xb08a5a, -17.8, 1.75, 329.6 + dz, 0.06, 0.06, 3.5, 6);
    ds.quad(k, sCan, -17.68, 3.6, 329.6, 4.0, 0.5, Math.PI / 2);
    // sconces down both walls of the walk, so it reads at night
    for (let i = 0; i < 4; i++) for (const wz of southOpen ? [WALK.z0 + 0.02] : [WALK.z0 + 0.02, WALK.z1 - 0.02]) {
      const sx = -26.4 + i * 1.8;
      k.box(vcMat(0.4, 0.8), 0xb08a5a, sx, 2.6, wz, 0.3, 0.6, 0.12);
      k.box(glowMat(), 0xffd8a0, sx, 2.6, wz + (wz < 329.6 ? 0.07 : -0.07), 0.2, 0.5, 0.03);
    }
    // the stub between the neighbors' shells and the casino wall: two short side walls (and the Strip pier colliders)
    for (const wz of [WALK.z0 + 0.1, WALK.z1 - 0.1]) k.box(vcMat(0.8), 0x2a2622, (WALK.x0 + -27.7) / 2, 3.5, wz, -27.7 - WALK.x0 + 0.1, 7, 0.2);
    const g = new THREE.Group();
    k.flush(g);
    b.add(g);
    b.collider(WALK.x0, -27.7, WALK.z0 - 0.1, WALK.z0 + 0.3, 0, 7, true);
    b.collider(WALK.x0, -27.7, WALK.z1 - 0.3, WALK.z1 + 0.1, 0, 7, true);
    // the thin Strip front: piers either side of a 2.6 m door
    b.collider(-20.7, -19.7, WALK.z0, 328.3, 0, 7, true);
    b.collider(-20.7, -19.7, 330.9, WALK.z1, 0, 7, true);
  }

  // colliders and shop spots
  b.collider(-40.6, ix1 - 0.2, 320.6, 322.0, 0, 1.15, true); // the front desk
  fixtureSpot(b, { catalog: deskCatalog('Park MGM'), label: 'Park MGM Front Desk', hint: 'a map, mints, a Do Not Disturb sign', x: -39.6, z: 321.3, ex: ix1 - 1.2, ez: 321.3, radius: 2.4 });
  b.collider(ix0 + 0.1, ix0 + 0.7, iz0, 327.4, 0, 4.8, true); // the library's west bookcases
  b.shopSpots.push({ kind: 'store', catalog: 'pmgm-library', position: new THREE.Vector3(-55.6, 0, 325.4), radius: 2.5, label: 'The Library', hint: 'books to the ceiling, a fire, a quiet bar' });
  b.shopSpots.push({ kind: 'store', catalog: 'pmgm-bavette', position: new THREE.Vector3(-38.4, 0, 330.9), radius: 2.3, label: 'Bavette’s', hint: 'a Chicago steakhouse in red leather' });
  b.shopSpots.push({ kind: 'store', catalog: 'pmgm-sports', position: new THREE.Vector3(-56.4, 0, 330.2), radius: 2.5, label: 'BetMGM Sportsbook & Bar', hint: 'the sports book dressed as a bar' });
  b.shopSpots.push({ kind: 'store', catalog: 'pmgm-dolby', position: new THREE.Vector3(-47.2, 0, 331.0), radius: 2.2, label: 'Dolby Live Box Office', hint: '5,200 seats, tickets, a poster' });
  buildParkMgmShops(b); // Best Friend, La La Noodle, Toscana and La Pizza e La Pasta: the four restaurants outside the casino (parkMgmShops.ts)

  // ---- dressing (lazy, door-gated)
  const sheet = new SignSheet([1024, 2048]);
  const serif = 'Georgia, "Times New Roman", serif';
  const sName = sheet.text(640, 120, 'PARK MGM', '#f4ecd8', '#10181a', serif, 'LAS VEGAS', '#b08a5a');
  const sLib = sheet.text(384, 80, 'THE LIBRARY', '#e8cf8a', '#1a100a', serif, undefined, '#b08a5a');
  const sOtr = sheet.add(512, 170, (ctx, w, h) => {
    ctx.fillStyle = '#0c0810';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#ff3a9a';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffd0ec';
    ctx.font = 'italic bold 66px "Brush Script MT", "Segoe Script", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('On the Record', w / 2, 62);
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ff7ac0';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('SPEAKEASY • NIGHTCLUB', w / 2, 128);
    ctx.strokeStyle = '#ff3a9a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(46, 85, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(46, 85, 6, 0, Math.PI * 2);
    ctx.stroke();
  });
  const sBav = sheet.add(512, 140, (ctx, w, h) => {
    ctx.fillStyle = '#1a0a0a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c8a050';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#f0dca0';
    ctx.font = 'bold 66px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BAVETTE’S', w / 2, 56);
    ctx.font = '26px Georgia, serif';
    ctx.fillText('STEAKHOUSE & BAR • CHICAGO', w / 2, 108);
  });
  const sDolby = sheet.add(512, 150, (ctx, w, h) => {
    ctx.fillStyle = '#06080e';
    ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = '#4aa8ff';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 70px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DOLBY LIVE', w / 2, 56);
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#8ac8ff';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('AT PARK MGM • 5,200 SEATS', w / 2, 112);
  });
  const sPoster = sheet.add(380, 320, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0a1a3a');
    gr.addColorStop(1, '#1a4a8a');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h * 0.55);
    for (let i = 0; i < 24; i++) {
      ctx.rotate(Math.PI / 12);
      ctx.fillStyle = i % 2 ? 'rgba(120,190,255,0.22)' : 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-18, -h);
      ctx.lineTo(18, -h);
      ctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05080e';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.5, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(w / 2 - 50, h * 0.58, 100, h * 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TONIGHT', w / 2, 52);
    ctx.fillStyle = '#ffd34a';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('ON SALE NOW', w / 2, h - 18);
  });
  const sSports = sheet.text(512, 100, 'SPORTS BOOK & BAR', '#ffd34a', '#101814', 'Arial, sans-serif', 'WAGER • WATCH • EAT', '#40e0c0');
  const sShelves = sheet.add(640, 300, bookshelves);
  const sWay = sheet.text(512, 90, 'LIBRARY  •  SPORTS BAR', '#f0e4cc', '#10181a', serif, 'ON THE RECORD', '#b08a5a');
  const sWay2 = sheet.text(512, 90, 'BAVETTE’S  •  DOLBY LIVE', '#f0e4cc', '#10181a', serif, 'THE PARK ▸ EATALY', '#b08a5a');
  const screenArt = [0, 1, 2].map((i) =>
    sheet.add(256, 144, (ctx, w, h) => {
      ctx.fillStyle = '#080c10';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ['#1f5a2c', '#12306a', '#5a1a2a'][i];
      ctx.fillRect(8, 12, w - 16, h - 38);
      ctx.fillStyle = '#e8f0e0';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(['NFL SUNDAY', 'NBA LIVE', 'UFC • MAIN CARD'][i], w / 2, h / 2 - 6);
      ctx.fillStyle = '#ffc600';
      ctx.fillRect(0, h - 22, w, 22);
      ctx.fillStyle = '#10141c';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.fillText(['MIA 17  •  BUF 20  Q3', 'LAL 96  •  DEN 92  Q4', 'MAIN EVENT  •  R2'][i], w / 2, h - 7);
    }),
  );
  const gate = gateOf(CX0, CX1, CZ0, CZ1, CH, [{ side: 'east', at: DOOR_Z, width: DOOR_W }, ...(way ? [way] : [])]);
  lazyInterior(b, 'interior:park-mgm-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(711);
    const TOP = CY + 0.55;
    const wood = vcMat(0.6, 0.1);
    const brass = vcMat(0.25, 0.85);

    // ---- floors: the pine-green carpet everywhere, wood in the Library, pale stone at the desk
    floorRect(k, mapLit(parkCarpet(), 0.5), ix0, ix1, iz0, iz1, 0.036, 3.2);
    floorRect(k, mapLit(woodFloor(), 0.45), LIBRARY[0], LIBRARY[1], LIBRARY[2], LIBRARY[3], 0.04, 3);
    floorRect(k, mapLit(deskStone(), 0.35), DESK[0], DESK[1], DESK[2], DESK[3], 0.04, 4);

    // ---- steel canopy pendants over the spine and the pit
    for (const [x, z] of [[-58, 331], [-50, 329.6], [-42, 329.6], [-34, 329.6]]) canopyLamp(k, x, CY - 1.1, z, 1.5, TOP);
    for (const [x, z] of [[-48, 323.6], [-36, 324]]) canopyLamp(k, x, CY - 1.0, z, 1.3, TOP);

    // ---- the front desk under the PARK MGM name
    const dxm = (DESK[0] + ix1) / 2;
    const dw = ix1 - DESK[0] - 0.6;
    k.box(wood, 0x4a3220, dxm, 0.55, 321.5, dw, 1.1, 1.2);
    looksUsable('desk', dxm, 323.2); // the front desk, guest side
    k.box(brass, 0xb08a5a, dxm, 1.13, 321.5, dw + 0.1, 0.06, 1.3);
    k.box(glowMat(), 0x40e0c0, dxm, 0.12, 322.15, dw - 0.4, 0.05, 0.03);
    k.box(vcMat(0.7), 0x16241f, dxm, 3.0, iz0 + 0.45, dw + 1, 5.6, 0.1);
    sheet.quad(k, sName, dxm, 3.6, iz0 + 0.52, 5.2, 0.98, 0);
    for (let x = DESK[0] + 1.4; x < ix1 - 1; x += 3) {
      k.box(vcMat(0.4), 0x12141a, x, 1.5, 321.4, 0.6, 0.4, 0.04);
      ppl.standing.push({ x, z: iz0 + 0.95, rot: 0, shirt: 0x16241f, vest: 0xb08a5a });
    }
    for (const gx of [-38, -34]) ppl.standing.push({ x: gx, z: 323.2, rot: Math.PI, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });

    // ---- the Library: books to the ceiling, a fire, leather, a ladder
    sheet.quad(k, sShelves, (ix0 + LIBRARY[1]) / 2 + 0.2, 2.8, iz0 + 0.5, LIBRARY[1] - ix0 - 0.6, 4.8, 0);
    k.at(ix0 + 0.5, 0, 323.3, Math.PI / 2, () => {
      sheet.quad(k, sShelves, 0, 2.8, 0, LIBRARY[3] - LIBRARY[2] - 0.8, 4.8, 0);
    });
    k.box(vcMat(0.6), 0x2a1a10, (ix0 + LIBRARY[1]) / 2 + 0.2, 2.8, iz0 + 0.45, LIBRARY[1] - ix0 - 0.4, 4.9, 0.08);
    k.box(vcMat(0.6), 0x2a1a10, ix0 + 0.45, 2.8, 323.3, 0.08, 4.9, LIBRARY[3] - LIBRARY[2] - 0.4);
    // the fire: a stone surround on the west bookcase wall
    k.box(vcMat(0.8), 0x9a9286, ix0 + 0.7, 1.1, 323.3, 0.5, 2.2, 3.0);
    k.box(vcMat(0.9), 0x14100c, ix0 + 0.97, 0.7, 323.3, 0.06, 1.1, 1.9);
    k.box(glowMat(), 0xff7a30, ix0 + 1.01, 0.5, 323.3, 0.03, 0.55, 1.3);
    k.box(glowMat(), 0xffc060, ix0 + 1.02, 0.4, 323.3, 0.03, 0.3, 0.7);
    k.box(vcMat(0.7), 0x3a2a1c, ix0 + 0.8, 2.35, 323.3, 0.7, 0.2, 3.4);
    // a rolling ladder
    k.box(vcMat(0.5), 0x7a5632, -57.4, 2.3, iz0 + 0.95, 0.06, 4.4, 0.04, 0, 0, 0.12);
    k.box(vcMat(0.5), 0x7a5632, -56.8, 2.3, iz0 + 0.95, 0.06, 4.4, 0.04, 0, 0, 0.12);
    for (let i = 0; i < 6; i++) k.box(vcMat(0.5), 0x7a5632, -57.1 + i * 0.012, 0.8 + i * 0.7, iz0 + 0.95, 0.62, 0.04, 0.04);
    chesterfield(k, -57.6, 325.0, Math.PI, 2.6, 0x5a2a1a);
    chesterfield(k, -54.6, 322.7, 0, 2.4, 0x5a2a1a);
    for (const [x, z] of [[-55.6, 323.9]]) {
      k.cyl(vcMat(0.4), 0x2a1a10, x, 0.4, z, 0.55, 0.55, 0.05, 14);
      k.cyl(vcMat(0.4), 0x2a1a10, x, 0.2, z, 0.05, 0.05, 0.4, 5);
    }
    ppl.seated.push({ x: -57.6, y: 0.3, z: 325.4, rot: Math.PI, shirt: GUEST_SHIRTS[5] }, { x: -54.5, y: 0.3, z: 322.5, rot: 0, shirt: GUEST_SHIRTS[10 % GUEST_SHIRTS.length] });
    ppl.standing.push({ x: -52.8, z: 321.2, rot: Math.PI, shirt: 0xf4f4f0, vest: 0x2a1a10 });
    for (const sx of [-0.9, 0.9]) cable(k, -57 + sx, 5.0, iz0 + 0.6, TOP);
    k.box(vcMat(0.4, 0.5), 0x1a100a, -57, 5.55, iz0 + 0.5, 4.0, 0.7, 0.08);
    sheet.quad(k, sLib, -57, 5.55, iz0 + 0.56, 3.6, 0.7, 0);

    // ---- ON THE RECORD: a black door, a neon sign, a rope and a bouncer
    usableDoor(-45.2, iz0 + 0.5, 0, 1); // the black door
    const otr = DOOR_SHOPS['do-otr']; // F at the rope: the door, a metre out on its centre line
    fixtureSpot(b, { catalog: otr.id, label: otr.label, hint: otr.hint, x: -45.2, z: iz0 + 1.5, radius: 2.1 });
    k.box(vcMat(0.4), 0x0c0810, -45.2, 1.4, iz0 + 0.5, 2.6, 2.8, 0.12);
    k.box(glowMat(), 0xff3a9a, -45.2, 2.9, iz0 + 0.44, 2.7, 0.06, 0.04);
    k.box(vcMat(0.4, 0.5), 0x0c0810, -45.2, 4.2, iz0 + 0.5, 3.6, 1.2, 0.1);
    sheet.quad(k, sOtr, -45.2, 4.2, iz0 + 0.58, 3.5, 1.16, 0);
    for (const sx of [-1.4, 1.4]) k.cyl(brass, 0xd4af37, -45.2 + sx, 0.5, iz0 + 2.3, 0.03, 0.05, 1.0, 5);
    k.box(vcMat(0.7), 0x8a0a1a, -45.2, 0.85, iz0 + 2.3, 2.8, 0.04, 0.03);
    ppl.standing.push({ x: -45.2, z: iz0 + 1.5, rot: Math.PI, shirt: 0x0a0a0a, vest: 0x0a0a0a }, { x: -46.4, z: iz0 + 3.5, rot: 0, shirt: GUEST_SHIRTS[8] }, { x: -44.4, z: iz0 + 3.8, rot: 0, shirt: GUEST_SHIRTS[2] });

    // ---- the south wall: the sports bar, the Dolby Live portal, Bavette's
    {
      // sports bar: a screen wall, a bar with stools, tables
      k.box(vcMat(0.7), 0x12181a, (SPORTS[0] + SPORTS[1]) / 2 + 0.2, 3.3, iz1 - 0.5, SPORTS[1] - SPORTS[0] - 0.6, 3.6, 0.1);
      screenArt.forEach((sr, i) => {
        const sx = -59.6 + i * 3.5;
        k.box(vcMat(0.4), 0x0a0a0c, sx, 3.3, iz1 - 0.58, 3.2, 1.9, 0.06);
        sheet.quad(k, sr, sx, 3.3, iz1 - 0.63, 3.0, 1.7, Math.PI);
      });
      cable(k, -56, 5.2, iz1 - 0.55, TOP);
      k.box(vcMat(0.4, 0.5), 0x101814, -56.2, 5.5, iz1 - 0.58, 4.0, 0.74, 0.08);
      sheet.quad(k, sSports, -56.2, 5.5, iz1 - 0.64, 3.8, 0.72, Math.PI);
      k.box(wood, 0x4a3220, -57.2, 0.55, 331.9, 7.4, 1.1, 0.8);
      k.box(brass, 0xb08a5a, -57.2, 1.13, 331.9, 7.5, 0.05, 0.9);
      k.box(glowMat(), 0x40e0c0, -57.2, 0.1, 332.35, 7.0, 0.05, 0.03);
      for (let i = 0; i < 6; i++) {
        stool(k, -60.2 + i * 1.2, 330.9, 0x2a6a5a, [-60.2 + i * 1.2, 331.9]);
        if (i % 2 === 0) ppl.seated.push({ x: -60.2 + i * 1.2, y: 0.15, z: 330.9, rot: 0, shirt: GUEST_SHIRTS[(i * 3 + 2) % GUEST_SHIRTS.length] });
      }
      ppl.standing.push({ x: -57.4, z: 333.2, rot: Math.PI, shirt: 0xf4f4f0, vest: 0x16241f });
      for (const [tx, tz] of [[-59.4, 329.2], [-54.4, 329.2]]) {
        k.cyl(vcMat(0.4), 0x2a1a10, tx, 1.05, tz, 0.45, 0.45, 0.05, 14);
        k.cyl(vcMat(0.3, 0.6), 0x2a2a2a, tx, 0.52, tz, 0.05, 0.05, 1.04, 6);
        ppl.standing.push({ x: tx - 0.7, z: tz, rot: Math.PI / 2, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] }, { x: tx + 0.7, z: tz, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
      }

      // Dolby Live: a black portal with a blue-white LED edge
      usableDoor(-47.2, iz1 - 0.35, 0, -1); // the Dolby Live portal
      k.box(vcMat(0.4), 0x06080e, -47.2, 2.0, iz1 - 0.35, 4.6, 4.0, 0.12);
      k.box(glowMat(), 0x4aa8ff, -47.2, 4.04, iz1 - 0.4, 4.7, 0.07, 0.04);
      for (const sx of [-2.3, 2.3]) k.box(glowMat(), 0x4aa8ff, -47.2 + sx, 2.0, iz1 - 0.4, 0.06, 4.0, 0.04);
      sheet.quad(k, sPoster, -47.2, 1.8, iz1 - 0.44, 3.8, 3.2, Math.PI);
      k.box(vcMat(0.4, 0.5), 0x06080e, -47.2, 4.9, iz1 - 0.5, 4.8, 1.36, 0.1);
      sheet.quad(k, sDolby, -47.2, 4.9, iz1 - 0.57, 4.7, 1.3, Math.PI);
      for (let i = 0; i < 4; i++) ppl.standing.push({ x: -48.4 + (i % 2) * 2.4, z: iz1 - 2 - Math.floor(i / 2) * 0.9, rot: 0, shirt: GUEST_SHIRTS[(i * 5 + 1) % GUEST_SHIRTS.length] });

      // Bavette's: a brass frame, warm windows, red leather banquettes, a host stand
      const bx = (BAVETTE[0] + BAVETTE[1]) / 2;
      usableDoor(bx, iz1 - 0.35, 0, -1); // Bavette's door
      k.box(vcMat(0.6), 0x2a1210, bx, 2.0, iz1 - 0.35, 9.4, 4.0, 0.12);
      for (const wx of [bx - 3, bx, bx + 3]) {
        k.box(glowMat(), 0xc88a48, wx, 1.9, iz1 - 0.42, 2.2, 2.6, 0.02);
        k.box(brass, 0xc8a050, wx, 3.25, iz1 - 0.43, 2.4, 0.08, 0.06);
        k.box(brass, 0xc8a050, wx, 1.9, iz1 - 0.44, 0.06, 2.6, 0.04);
        k.box(brass, 0xc8a050, wx, 1.3, iz1 - 0.44, 2.2, 0.06, 0.04);
        k.box(brass, 0xc8a050, wx, 2.5, iz1 - 0.44, 2.2, 0.06, 0.04);
      }
      k.box(vcMat(0.4, 0.5), 0x1a0a0a, bx, 4.9, iz1 - 0.5, 5.4, 1.5, 0.1);
      sheet.quad(k, sBav, bx, 4.9, iz1 - 0.57, 5.3, 1.44, Math.PI);
      for (let i = 0; i < 4; i++) {
        const tx = BAVETTE[0] + 1.4 + i * 2.5;
        k.box(vcMat(0.6), 0x8a1a1a, tx, 0.4, iz1 - 1.3, 2.0, 0.6, 0.8);
        k.cyl(vcMat(0.4), 0x2a1a10, tx, 0.78, iz1 - 2.3, 0.45, 0.45, 0.05, 12);
        k.cyl(vcMat(0.3, 0.6), 0x2a2a2a, tx, 0.38, iz1 - 2.3, 0.05, 0.05, 0.76, 5);
        if (i !== 1) ppl.seated.push({ x: tx, y: 0.3, z: iz1 - 1.3, rot: Math.PI, shirt: GUEST_SHIRTS[(i * 4 + 3) % GUEST_SHIRTS.length] });
      }
      k.box(wood, 0x4a3220, -38.4, 0.55, 331.2, 1.4, 1.1, 0.6);
      ppl.standing.push({ x: -38.4, z: 330.4, rot: 0, shirt: 0xf4f4f0, vest: 0x1a0a0a });
    }

    // ---- wayfinding over the spine, a few palms
    k.box(vcMat(0.4, 0.5), 0x10181a, ix0 + 6, 5.6, 327.5, 4.4, 0.8, 0.08);
    sheet.quad(k, sWay, ix0 + 6, 5.6, 327.56, 4.2, 0.76, 0);
    sheet.quad(k, sWay, ix0 + 6, 5.6, 327.44, 4.2, 0.76, Math.PI);
    for (const sx of [-1.8, 1.8]) cable(k, ix0 + 6 + sx, 6.0, 327.5, TOP);
    k.box(vcMat(0.4, 0.5), 0x10181a, -40, 5.4, 332.0, 4.4, 0.8, 0.08);
    sheet.quad(k, sWay2, -40, 5.4, 332.06, 4.2, 0.76, 0);
    sheet.quad(k, sWay2, -40, 5.4, 331.94, 4.2, 0.76, Math.PI);
    for (const sx of [-1.8, 1.8]) cable(k, -40 + sx, 5.8, 332.0, TOP);
    for (const [x, z] of [[-31.8, 321.2], [-31.8, 334.0], [-52.6, 327.6]]) pottedPalm(k, x, z, 2.6, 0x6a4a2a);

    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });
}
