import * as THREE from 'three';
import { looksUsable } from './usable';
import type { WorldBuilder } from './builder';
import { ShopAtlas } from './frontAtlas';
import { aq, FrontCluster, hostStand, storefront, type FrontShop } from './frontKit';
import { glowMat, kitSeat, vcMat, type Kit } from './interiorKit';
import './frontageCatalogs';
import './northBCatalogs';

/*
 * The LINQ's Strip front and a few promenade pieces (north-b, slice 3).
 *
 * On the Strip, south of Guy Fieri's (frontageFlamingoSpring.ts): The LINQ Wine & Spirits and a Dunkin' on the
 * hotel's ground floor, then Hash House A Go Go in the low glass pavilion at the promenade mouth, under the
 * LINQ's silver wave canopy (reference/linq/03). A band of screens sits above the pavilion.
 * On the promenade: a second Dunkin' kiosk in front of Nectar, and the Candy Martini Bar's sign over I Love Sugar,
 * with its host stand on the pavement below (the bar is upstairs, I Love Sugar's own door is next to it).
 */

const A = new ShopAtlas('frontLinq', 2048, 2048);
const M = () => vcMat(0.8);
const MET = () => vcMat(0.45, 0.5);

const sg = (name: string, o: Parameters<ShopAtlas['sign']>[1]) => A.sign(name, o);
sg('lq:wine', { text: 'WINE & SPIRITS', sub: 'THE LINQ', style: 'sans', fg: '#ffffff', bg: '#1c1430', look: 'neon', border: '#8a4dff', w: 512, h: 192 });
sg('lq:dunkin', { text: 'DUNKIN’', sub: 'DONUTS • COFFEE', style: 'block', fg: '#ff671f', bg: '#ffffff', look: 'panel', border: '#da1884', w: 512, h: 128 });
sg('lq:dunkin2', { text: 'DUNKIN’', sub: 'COFFEE', style: 'block', fg: '#ff671f', bg: '#ffffff', look: 'panel', border: '#da1884', w: 384, h: 192 });
sg('lq:hash', { text: 'HASH HOUSE A GO GO', sub: 'GO BIG OR GO HOME', style: 'slab', fg: '#ffd23a', bg: '#141414', look: 'panel', border: '#d62a2a', w: 768, h: 128 });
sg('lq:candy', { text: 'Candy Martini Bar', sub: 'UPSTAIRS • I LOVE SUGAR', style: 'script', fg: '#ff8ad8', bg: '#1a0a1a', look: 'neon', border: '#ffe0f4', w: 768, h: 128 });

const LIP = 5.4; // the canopy lip's height at its front edge
const PX = 20.6; // the canopy's front lip
const PV0 = 22.0; // the pavilion's glass front
const PZ0 = -117.8;
const PZ1 = -112.4;

const FRONTS: FrontShop[] = [
  // two skins on the hotel's ground floor, between Guy Fieri's terrace and the pavilion
  { id: 'linq-wine', side: 'E', xf: 21.7, z0: -123.2, z1: -120.4, d: 0.6, h: 5.9, groundH: 4.2, wall: 0x1c1430, trim: 0x8a4dff, sign: 'lq:wine', signH: 0.62, win: 'bar', style: 'glass', noCollider: true, shop: { kind: 'store', catalog: 'linq-wine-spirits', label: 'The LINQ Wine & Spirits', hint: 'seltzer, frozen margs, a pocket bourbon' }, pool: 0xb08aff },
  { id: 'linq-dunkin', side: 'E', xf: 21.7, z0: -120.2, z1: -118.05, d: 0.6, h: 5.9, groundH: 4.2, wall: 0x4b2e1e, trim: 0xff671f, sign: 'lq:dunkin2', signH: 0.55, win: 'cafe', style: 'glass', noCollider: true, shop: { kind: 'store', catalog: 'dunkin', label: 'Dunkin’ (The LINQ)', hint: 'iced coffee and a glazed' }, pool: 0xffa060 },
  // Hash House A Go Go: the low glass pavilion in front of the promenade-mouth building
  { id: 'hash-house', side: 'E', xf: PV0, z0: PZ0, z1: PZ1, d: 4.6, h: 4.9, groundH: 3.2, wall: 0x26262c, trim: 0xd62a2a, sign: 'lq:hash', signH: 0.6, win: 'diner', style: 'glass', shop: { kind: 'store', catalog: 'hash-house', label: 'Hash House A Go Go', hint: 'chicken and waffles on a stick' }, pool: 0xffc060 },
];

let canopyMat: THREE.MeshStandardMaterial | null = null;
const canopy = (): THREE.MeshStandardMaterial => (canopyMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.65, side: THREE.DoubleSide }));

/** The LINQ's silver wave canopy: a sheet that rises from a low rippling lip over the sidewalk to the building. */
function waveCanopy(b: WorldBuilder, k: Kit): void {
  const z0 = PZ0 - 0.2;
  const z1 = PZ1 + 0.8;
  const x1 = 26.6;
  const NU = 28;
  const NV = 10;
  const pos: number[] = [];
  const idx: number[] = [];
  const lipY = (z: number) => LIP + 0.32 * Math.sin(((z - z0) / 3.4) * Math.PI * 2);
  const yAt = (u: number, v: number) => {
    const z = z0 + (z1 - z0) * u;
    const rise = 3.0 * Math.pow(v, 1.35);
    return lipY(z) * (1 - v) + LIP * v + rise + 0.22 * (1 - v) * Math.sin(((z - z0) / 3.4) * Math.PI * 2 + v * 2.2);
  };
  for (let j = 0; j <= NV; j++) {
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      const v = j / NV;
      pos.push(PX + (x1 - PX) * v, yAt(u, v), z0 + (z1 - z0) * u);
    }
  }
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i;
      idx.push(a, a + NU + 1, a + 1, a + 1, a + NU + 1, a + NU + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const uv: number[] = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) uv.push(i / NU, j / NV);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  k.add(g, canopy(), 0xcdd3da, 0, 0, 0);
  // a thin dark fascia along the lip, and the LED strip under it that glows at night
  for (let i = 0; i < NU; i++) {
    const za = z0 + ((z1 - z0) * i) / NU;
    const zb = z0 + ((z1 - z0) * (i + 1)) / NU;
    const ya = yAt(i / NU, 0);
    const yb = yAt((i + 1) / NU, 0);
    const len = Math.hypot(zb - za, yb - ya) + 0.02;
    k.box(MET(), 0x2a2e36, PX, (ya + yb) / 2 - 0.12, (za + zb) / 2, 0.14, 0.26, len, 0, -Math.atan2(yb - ya, zb - za), 0);
    k.add(new THREE.BoxGeometry(0.1, 0.08, len), glowMat(), 0x9fd8ff, PX - 0.02, (ya + yb) / 2 - 0.3, (za + zb) / 2, 0, -Math.atan2(yb - ya, zb - za), 0);
  }
  // slim steel posts at the lip's ends
  for (const z of [PZ0 - 0.15, PZ1 + 0.6]) {
    k.box(MET(), 0x555a62, PX + 0.3, 2.5, z, 0.16, 5.0, 0.16);
    b.collider(PX + 0.2, PX + 0.4, z - 0.1, z + 0.1, 0, 5.0, true);
  }
}

/** The rows of screens on the building above the pavilion (TAG Sports Bar's sign came down: it is not on the LINQ's 2026 list). */
function pavilionScreens(b: WorldBuilder, k: Kit): void {
  const WM = A.winMat(b);
  const x = 26.52;
  const zc = (PZ0 + PZ1) / 2;
  k.box(MET(), 0x0a0c12, x + 0.02, 10.2, zc, 0.12, 3.4, PZ1 - PZ0 - 0.2);
  aq(k, A, WM, 'win:bar', x - 0.03, 10.9, zc, PZ1 - PZ0 - 0.7, 1.7, -Math.PI / 2, 0, 0xd0d0d0);
  for (const s of [-1, 1]) k.box(MET(), 0x35e0ff, x - 0.02, 10.2, zc + s * ((PZ1 - PZ0) / 2 - 0.05), 0.06, 3.4, 0.06);
}

/** A second Dunkin' on the promenade: a pink-and-orange kiosk in front of Nectar. */
function dunkinKiosk(b: WorldBuilder, k: Kit, c: FrontCluster): void {
  const x = 69;
  const z = -99.4;
  const w = 3.4;
  const d = 2.4;
  const SM = A.signMat(b);
  const WM = A.winMat(b);
  k.box(M(), 0xf6f0e8, x, 1.5, z, w, 3.0, d);
  k.box(M(), 0xff671f, x, 3.12, z, w + 0.2, 0.24, d + 0.2);
  k.box(M(), 0xda1884, x, 3.3, z, w + 0.3, 0.12, d + 0.3);
  k.box(M(), 0x4b2e1e, x, 3.55, z, w + 0.5, 0.3, d + 0.5);
  for (const s of [-1, 1]) {
    const zf = z + s * (d / 2 + 0.03);
    const ry = s > 0 ? 0 : Math.PI;
    aq(k, A, WM, 'win:cafe', x, 1.55, zf, w - 0.8, 1.35, ry, 0, 0xd0d0d0);
    k.box(MET(), 0xd8dde2, x, 0.92, z + s * (d / 2 + 0.28), w - 0.6, 0.08, 0.5);
    aq(k, A, SM, 'lq:dunkin', x, 2.55, zf + s * 0.03, 2.7, 0.7, ry);
  }
  // the counter stools and a menu board
  for (const dx of [-1, 0, 1]) {
    k.cyl(MET(), 0x2a2a30, x + dx * 0.9, 0.55, z - d / 2 - 0.9, 0.2, 0.2, 0.06, 8);
    kitSeat(k, 'stool', x + dx * 0.9, z - d / 2 - 0.9, 0.58, 0); // Lou sits on it ([G]), looking at the counter
    k.cyl(MET(), 0x8a8a8a, x + dx * 0.9, 0.27, z - d / 2 - 0.9, 0.03, 0.03, 0.54, 5);
  }
  b.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, 3.3, true);
  looksUsable('kiosk', x, z - d / 2 - 1.5); // the Dunkin' window, stools side
  c.pools.add(x, z - d / 2 - 1.3, 3.4, 4.2, 0xffa060);
  b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(x, 0, z - d / 2 - 1.3), radius: 2.3, label: 'Dunkin’ (LINQ Promenade)', catalog: 'dunkin', hint: 'iced coffee and a glazed' });
  b.zone('Dunkin’ (LINQ Promenade)', x - 3, x + 3, z - d / 2 - 2.2, z + d / 2);
}

/** The Candy Martini Bar's host stand on the promenade, east of I Love Sugar's door: the bar is upstairs. */
function candyMartiniStand(b: WorldBuilder, c: FrontCluster): void {
  const spot = hostStand(b, c.k, A, A.signMat(b), 'lq:candy', 60.9, -98.7, Math.PI, 2.4, 0.4);
  looksUsable('desk', spot.x, spot.z);
  c.pools.add(spot.x, spot.z, 3.2, 3.2, 0xff9ad8);
  b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(spot.x, 0, spot.z), radius: 2.0, label: 'Candy Martini Bar (upstairs, I Love Sugar)', catalog: 'candy-martini-bar', hint: 'giant candy martinis for two or three' });
}

export function buildFrontageLinq(b: WorldBuilder): void {
  const c = new FrontCluster(40, -108, 300);
  for (const s of FRONTS) storefront(b, c.k, A, s, c.pools);
  waveCanopy(b, c.k);
  pavilionScreens(b, c.k);
  dunkinKiosk(b, c.k, c);
  // the Candy Martini Bar's sign, up on I Love Sugar's front facing the promenade
  aq(c.k, A, A.signMat(b), 'lq:candy', 57.5, 7.6, -97.14, 6.0, 1.0, Math.PI);
  candyMartiniStand(b, c);
  c.flush(b);
}
