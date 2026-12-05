import * as THREE from 'three';
import { looksUsable } from './usable';
import { deskCatalog, fixtureSpot } from './walkinFixtures';
import type { WorldBuilder } from './builder';
import './walkinCatalogs';
import { fishParts, placed } from './forumAtlantis';
import { GUEST_SHIRTS, Kit, additiveMat, buildPeople, glassMat, glowMat, usableGate, vcMat, type PeopleLists } from './interiorKit';
import { aquariumTexture } from './mandalayConvention';
import { canvasTex, lazyInterior, mapGlow, mapLit, prng } from './themedKit';
import { SignSheet, ceilRect, floorRect, gateOf, vcDouble } from './walkinKit';

/*
 * SHARK REEF AQUARIUM, the walk-in (Mandalay Bay, west of the Strip). The shell (a hollow box with a porch and a
 * 6 m door) is in mandalayConvention.ts; this is the hall behind it, x -81.2…-46.8, z 735…751.2, dressed as a dark
 * "sunken temple" the way the real aquarium is: carved stone walls and a floor lit by blue water, a tall tank of moon
 * jellies right on the axis of the door, a Komodo dragon and golden crocodiles along the west wall, the Ray Touch Pool
 * and the gift shop (the way out) on the east side, and the Shipwreck: a sunken ship with sand tiger sharks, a nurse
 * shark, a sawfish, a sea turtle and schools of fish, seen from a glass tunnel that runs under the water.
 * The dressing is lazy and door-gated (nothing is drawn from the street); every fish is a merged mesh on a pivot.
 */

const HX0 = -81.2;
const HX1 = -46.8;
const HZ0 = 735;
const HZ1 = 751.2;
const CEIL = 7;
const DX = -64; // the door, in the north wall
const JX = DX; // the moon jelly tower, straight ahead of the door
const JZ = 740.2;
// the tunnel and the Shipwreck tank behind it
const TX0 = -73.4;
const TX1 = -55.4;
const TZ0 = 743;
const TZ1 = 746.8;
const TC = (TZ0 + TZ1) / 2;
// the Ray Touch Pool
const RX0 = -54.6;
const RX1 = -47.4;
const RZ0 = 736.4;
const RZ1 = 742.4;
// the gift shop
const SX0 = TX1;
const SZ0 = 743.4;

const face = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);

// ---------------------------------------------------------------- textures
function slate(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    const rnd = prng(41);
    ctx.fillStyle = '#26363d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const v = 0.85 + rnd() * 0.3;
        ctx.fillStyle = `rgb(${Math.round(36 * v)},${Math.round(54 * v)},${Math.round(62 * v)})`;
        ctx.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
      }
    }
    ctx.fillStyle = 'rgba(80,200,220,0.10)';
    for (let i = 0; i < 40; i++) ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1);
  }, true);
}

/** Carved temple stone: courses of blocks, a band of serene stone faces and a teal wave line. 4 m × 2 m per tile. */
function relief(): THREE.CanvasTexture {
  return canvasTex(512, 256, (ctx, w, h) => {
    const rnd = prng(77);
    ctx.fillStyle = '#2a3b41';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      const off = (y / 64) % 2 ? 64 : 0;
      for (let x = -off; x < w; x += 128) {
        const v = 0.8 + rnd() * 0.4;
        ctx.fillStyle = `rgb(${Math.round(44 * v)},${Math.round(62 * v)},${Math.round(68 * v)})`;
        ctx.fillRect(x + 3, y + 3, 122, 58);
      }
    }
    for (let x = 0; x < w; x += 128) {
      const cx = x + 64;
      ctx.fillStyle = '#40585e';
      ctx.strokeStyle = '#17232a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, 128, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath(); // closed eyes, a broad nose, a small smile
      ctx.arc(cx - 12, 120, 8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.arc(cx + 12, 120, 8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.moveTo(cx - 6, 126);
      ctx.lineTo(cx, 140);
      ctx.lineTo(cx + 6, 126);
      ctx.moveTo(cx - 12, 148);
      ctx.quadraticCurveTo(cx, 156, cx + 12, 148);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3ad0d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, 22 + Math.sin(x / 16) * 6);
    ctx.stroke();
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, 236 + Math.sin(x / 16 + 1) * 5);
    ctx.stroke();
  }, true);
}

function ceilingTex(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    const rnd = prng(5);
    ctx.fillStyle = '#0e1a20';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(111,208,224,0.55)';
    for (let i = 0; i < 26; i++) ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
  }, true);
}

function poolGlowTex(r: number, g: number, b: number): THREE.CanvasTexture {
  return canvasTex(128, 128, (ctx) => {
    const grd = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, `rgba(${r},${g},${b},0.8)`);
    grd.addColorStop(0.55, `rgba(${r},${g},${b},0.3)`);
    grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
  });
}

// ---------------------------------------------------------------- animals (all built along +x, nose forward)
function shark(L: number, top: number, belly: number, extra: 'sand-tiger' | 'nurse' | 'saw' = 'sand-tiger'): THREE.Group {
  const k = new Kit();
  const m = vcMat(0.5);
  const flat = extra !== 'sand-tiger';
  k.add(new THREE.SphereGeometry(1, 12, 8).scale(L * 0.46, L * (flat ? 0.07 : 0.1), L * (flat ? 0.12 : 0.11)), m, top);
  k.add(new THREE.SphereGeometry(1, 10, 6).scale(L * 0.4, L * 0.05, L * 0.1), m, belly, L * 0.02, -L * 0.04, 0);
  k.add(new THREE.ConeGeometry(L * 0.05, L * 0.18, 4).scale(1, 1, 0.25), m, top, -L * 0.04, L * (flat ? 0.11 : 0.14), 0);
  k.add(new THREE.ConeGeometry(L * 0.06, L * 0.3, 4).scale(1, 1, 0.3).rotateZ(Math.PI / 2 + 0.25), m, top, -L * 0.55, L * 0.07, 0);
  k.add(new THREE.ConeGeometry(L * 0.05, L * 0.2, 4).scale(1, 1, 0.3).rotateZ(Math.PI / 2 - 0.5), m, belly, -L * 0.52, -L * 0.04, 0);
  for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(L * 0.05, L * 0.22, 4).scale(1, 1, 0.2).rotateX(s * (Math.PI / 2 + 0.3)), m, top, L * 0.12, -L * 0.03, s * L * 0.09);
  if (extra === 'saw') {
    // a long flat snout with a row of teeth down each edge
    k.add(new THREE.BoxGeometry(L * 0.38, L * 0.02, L * 0.06), m, 0xcfc6b4, L * 0.62, 0, 0);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(L * 0.012, L * 0.04, 3).rotateX(s * Math.PI / 2), m, 0xf2ece0, L * (0.5 + i * 0.05), 0, s * L * 0.04);
  }
  if (extra === 'nurse') for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(L * 0.012, L * 0.07, 3).rotateX(s * Math.PI / 2), m, 0xcfc6b4, L * 0.44, -L * 0.04, s * L * 0.025);
  const g = new THREE.Group();
  k.flush(g);
  return g;
}

function ray(r: number, top: number, belly: number): THREE.Group {
  const k = new Kit();
  const m = vcMat(0.55);
  k.add(new THREE.SphereGeometry(1, 12, 6).scale(r * 0.75, r * 0.07, r * 1.15), m, top);
  k.add(new THREE.SphereGeometry(1, 10, 5).scale(r * 0.6, r * 0.05, r * 0.95), m, belly, 0, -r * 0.05, 0);
  k.add(new THREE.SphereGeometry(1, 8, 6).scale(r * 0.3, r * 0.14, r * 0.28), m, top, r * 0.55, r * 0.02, 0);
  k.add(new THREE.ConeGeometry(r * 0.03, r * 1.5, 4).rotateZ(Math.PI / 2), m, top, -r * 1.4, 0, 0);
  const g = new THREE.Group();
  k.flush(g);
  return g;
}

function turtle(S: number): THREE.Group {
  const k = new Kit();
  const m = vcMat(0.6);
  k.add(new THREE.SphereGeometry(1, 12, 8).scale(0.6 * S, 0.22 * S, 0.5 * S), m, 0x4a6a3a);
  k.add(new THREE.SphereGeometry(1, 10, 6).scale(0.5 * S, 0.1 * S, 0.42 * S), m, 0xe0d4a0, 0, -0.14 * S, 0);
  k.add(new THREE.SphereGeometry(1, 8, 6).scale(0.18 * S, 0.12 * S, 0.12 * S), m, 0x7a8a4a, 0.66 * S, 0.02 * S, 0);
  for (const s of [-1, 1]) {
    k.add(new THREE.SphereGeometry(1, 8, 5).scale(0.38 * S, 0.04 * S, 0.14 * S), m, 0x6a8a4a, 0.3 * S, -0.04 * S, s * 0.62 * S);
    k.add(new THREE.SphereGeometry(1, 8, 5).scale(0.2 * S, 0.04 * S, 0.1 * S), m, 0x6a8a4a, -0.42 * S, -0.04 * S, s * 0.32 * S);
  }
  const g = new THREE.Group();
  k.flush(g);
  return g;
}

/** A school: fish placed round a circle (radius r0…r1, heights y0…y1) in one merged mesh on a pivot at (cx, cz). */
function school(parent: THREE.Group, cx: number, cz: number, n: number, len: number, bodyC: number, finC: number, r0: number, r1: number, y0: number, y1: number, dir: 1 | -1, seed: number): THREE.Group {
  const sk = new Kit();
  const m = vcMat(0.5);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed + Math.sin(i * 2.1) * 0.25;
    const r = r0 + (r1 - r0) * ((i * 0.618 + seed) % 1);
    const y = y0 + (y1 - y0) * ((i * 0.37 + seed * 0.5) % 1);
    const ry = -a - (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    const [body, tail, fin] = fishParts(len * (0.85 + ((i * 7) % 5) * 0.06));
    sk.add(placed(body, Math.cos(a) * r, y, Math.sin(a) * r, ry), m, bodyC);
    sk.add(placed(tail, Math.cos(a) * r, y, Math.sin(a) * r, ry), m, finC);
    sk.add(placed(fin, Math.cos(a) * r, y, Math.sin(a) * r, ry), m, finC);
  }
  const pivot = new THREE.Group();
  pivot.position.set(cx, 0, cz);
  parent.add(pivot);
  sk.flush(pivot);
  return pivot;
}

// ---------------------------------------------------------------- the hall
export function buildSharkReefWalkIn(b: WorldBuilder): void {
  const gate = gateOf(HX0, HX1, HZ0, HZ1, CEIL + 0.5, [{ side: 'north', at: DX, width: 6 }]);
  usableGate(gate);
  const serif = 'Georgia, "Times New Roman", serif';
  const sheet = new SignSheet([2048, 1024]);
  const sTitle = sheet.text(1280, 230, 'THE SUNKEN TEMPLE', '#e8f6f8', '#0b2a34', serif, 'Shark Reef Aquarium • Mandalay Bay', '#3ad0d8');
  const sShip = sheet.text(900, 170, 'SHIPWRECK', '#e8f6f8', '#0b2a34', serif, 'sand tiger sharks • sawfish • sea turtles', '#3ad0d8');
  const sJelly = sheet.text(560, 130, 'MOON JELLIES', '#e8f6f8', '#0b2a34', serif, 'Aurelia aurita', '#3ad0d8');
  const sKomodo = sheet.text(560, 130, 'KOMODO DRAGON', '#e8f6f8', '#0b2a34', serif, 'Varanus komodoensis', '#3ad0d8');
  const sCroc = sheet.text(560, 130, 'GOLDEN CROCODILES', '#e8f6f8', '#0b2a34', serif, 'please do not tap the glass', '#3ad0d8');
  const sRay = sheet.text(560, 130, 'RAY TOUCH POOL', '#e8f6f8', '#0b2a34', serif, 'two fingers, gently, and wash up after', '#3ad0d8');
  const sShop = sheet.text(760, 150, 'SHARK REEF GIFT SHOP', '#fff2d0', '#0b2a34', serif, 'plush sharks • tooth necklaces • tuna snacks', '#d8b050');
  const sWayW = sheet.text(760, 140, '←  KOMODO  •  CROCODILES', '#e8f6f8', '#0b2a34', serif, 'the Sunken Temple', '#3ad0d8');
  const sWayE = sheet.text(760, 140, 'RAY POOL  •  GIFT SHOP  →', '#e8f6f8', '#0b2a34', serif, 'and the way out', '#3ad0d8');
  const sWayS = sheet.text(760, 140, '↓  SHIPWRECK TUNNEL', '#e8f6f8', '#0b2a34', serif, 'sharks overhead', '#3ad0d8');

  // zones: the whole hall is "Temple", the rooms inside it are smaller and win
  b.zone('Shark Reef • Sunken Temple', HX0, HX1, HZ0, HZ1);
  b.zone('Shark Reef • Moon Jellies', JX - 5, JX + 5, HZ0, 742.6);
  b.zone('Shark Reef • Komodo & Crocodiles', HX0, TX0, HZ0 + 0.5, HZ1);
  b.zone('Shark Reef • Shipwreck Tunnel', TX0, TX1, TZ0, TZ1);
  b.zone('Shark Reef • Ray Touch Pool', SX0, HX1, HZ0, SZ0);
  b.zone('Shark Reef • Gift Shop', SX0, HX1, SZ0, HZ1);

  // ---- solid things: the tower, the enclosures, the tank, the pool, the shop
  b.collider(JX - 1.8, JX + 1.8, JZ - 1.8, JZ + 1.8, 0, CEIL, true);
  b.collider(HX0, TX0 + 0.2, 736.4, 742.4, 0, 3.2, true); // Komodo
  b.collider(HX0, TX0 + 0.2, 745.4, HZ1, 0, 0.7, true); // crocodile pond
  b.collider(TX0, TX1, TZ1, HZ1, 0, CEIL, true); // the Shipwreck tank
  b.collider(RX0, RX1, RZ0, RZ1, 0, 0.9, true); // the ray pool
  b.collider(-68.7, -67.7, 736, 737, 0, CEIL, true); // temple pillars at the door
  b.collider(-60.3, -59.3, 736, 737, 0, CEIL, true);
  b.collider(-72.2, -69.8, 737.1, 738.1, 0, 1.1, true); // the ranger's desk
  fixtureSpot(b, { catalog: deskCatalog('Shark Reef Ranger', 'Ranger desk • maps and shark facts', 'Shark Reef Ranger Desk'), label: 'Shark Reef Ranger Desk', hint: 'a map, mints, a shark fact', x: -71, z: 737.6, radius: 2.6 });
  b.collider(-52.4, -49.2, 744.2, 745.2, 0, 1.1, true); // the shop counter
  b.collider(-53.2, -50.4, 746.8, 749.6, 0, 1.0, true); // the plush table
  b.collider(-48.3, HX1, 744, 750.8, 0, 2.2, true); // shelves along the east wall
  b.collider(-54.4, -48, 750.5, HZ1, 0, 2.2, true); // shelves along the south wall

  b.crowd.tourists.push({ pts: [[-66, 737], [-71, 742.6], [-72, 744.2], [-68, 744.9], [-60, 744.9], [-56.6, 744.4], [-58, 742.8], [-62, 737.2]], prop: 'camera' });
  b.pickup(-56.4, 0.45, 742.4, 3, 'Shark Reef Glass-Tapper Pack', true);
  b.staticMarkers.push({ x: -64, z: 743, color: '#7fe9ff', glyph: '🦈', size: 2.2 });
  b.shopSpots.push({ kind: 'store', catalog: 'mandalay-shark-reef', position: new THREE.Vector3(-50.8, 0, 746.2), radius: 2.5, label: 'Shark Reef Gift Shop', hint: 'plush sharks, tooth necklaces, tuna snacks' });

  lazyInterior(b, 'interior:shark-reef', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(8812);
    const anim: Array<(t: number, dt: number) => void> = [];
    const stone = vcMat(0.85);
    const dark = vcMat(0.8);
    const brass = vcMat(0.35, 0.7);
    const waterM = new THREE.MeshBasicMaterial({ color: 0x1a86c0, transparent: true, opacity: 0.3, depthWrite: false });
    const poolM = new THREE.MeshBasicMaterial({ color: 0x2fb6c8, transparent: true, opacity: 0.55, depthWrite: false });
    const glass = glassMat();
    const TEAL = 0x3ad0d8;

    // ---- floor, ceiling, walls
    floorRect(k, mapLit(slate(), 0.45, 0.15), HX0 + 0.2, HX1 - 0.2, HZ0 + 0.2, HZ1 - 0.2, 0.065, 4);
    ceilRect(k, mapGlow(ceilingTex()), HX0 + 0.2, HX1 - 0.2, HZ0 + 0.2, HZ1 - 0.2, CEIL - 0.02, 4, 0x9ab0b8);
    const wallM = mapLit(relief(), 0.9);
    const wall = (x: number, z: number, len: number, ry: number) => {
      const g = new THREE.PlaneGeometry(len, 7);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * len) / 4, (uv.getY(i) * 7) / 2);
      k.add(g, wallM, 0xe8f2f4, x, 3.5, z, ry);
    };
    wall((HX0 + -67.2) / 2, HZ0 + 0.03, -67.2 - HX0, 0);
    wall((-60.8 + HX1) / 2, HZ0 + 0.03, HX1 + 60.8, 0);
    wall(HX0 + 0.03, (HZ0 + HZ1) / 2, HZ1 - HZ0, Math.PI / 2);
    wall(HX1 - 0.03, (HZ0 + HZ1) / 2, HZ1 - HZ0, -Math.PI / 2);
    wall((HX0 + TX0) / 2, HZ1 - 0.03, TX0 - HX0, Math.PI);
    wall((SX0 + HX1) / 2, HZ1 - 0.03, HX1 - SX0, Math.PI);
    k.box(dark, 0x2a3a40, (HX0 + HX1) / 2, CEIL - 0.1, HZ0 + 0.25, HX1 - HX0, 0.35, 0.5); // a cornice, and the teal cove under it
    k.box(glowMat(), TEAL, (HX0 + HX1) / 2, CEIL - 0.34, HZ0 + 0.3, HX1 - HX0 - 1, 0.07, 0.07);
    k.box(glowMat(), TEAL, (HX0 + HX1) / 2, CEIL - 0.34, HZ1 - 0.3, HX1 - HX0 - 1, 0.07, 0.07);
    k.box(glowMat(), TEAL, HX0 + 0.3, CEIL - 0.34, (HZ0 + HZ1) / 2, 0.07, 0.07, HZ1 - HZ0 - 1);
    k.box(glowMat(), TEAL, HX1 - 0.3, CEIL - 0.34, (HZ0 + HZ1) / 2, 0.07, 0.07, HZ1 - HZ0 - 1);

    // ---- the door: two carved pillars, a lintel, the title and the way-finding
    for (const x of [-68.2, -59.8]) {
      k.cyl(stone, 0x3a4c52, x, CEIL / 2, 736.5, 0.5, 0.58, CEIL, 12);
      k.cyl(stone, 0x2a3a40, x, 0.2, 736.5, 0.78, 0.82, 0.4, 12);
      for (const y of [1.4, 3.6, 5.8]) k.cyl(brass, 0xc8a850, x, y, 736.5, 0.58, 0.58, 0.14, 12);
      k.cyl(glowMat(), TEAL, x, 0.46, 736.5, 0.6, 0.6, 0.05, 12);
    }
    k.box(stone, 0x3a4c52, DX, 6.2, 736.5, 9.6, 0.7, 0.9);
    k.box(glowMat(), TEAL, DX, 5.82, 736.5, 9.4, 0.06, 0.7);
    sheet.quad(k, sTitle, DX, 4.55, HZ0 + 0.06, 6.4, 1.15, 0);
    sheet.quad(k, sWayW, -73.5, 4.6, HZ0 + 0.06, 3.8, 0.7, 0);
    sheet.quad(k, sWayE, -54.5, 4.6, HZ0 + 0.06, 3.8, 0.7, 0);
    sheet.quad(k, sWayS, DX, 6.3, 744.4, 3.4, 0.64, Math.PI);
    // the ranger's desk
    k.box(stone, 0x2a3a40, -71, 0.55, 737.6, 2.4, 1.1, 1.0);
    looksUsable('desk', -73.0, 737.6); // the ranger's desk
    k.box(brass, 0xc8a850, -71, 1.12, 737.6, 2.5, 0.06, 1.1);
    ppl.standing.push({ x: -71, z: 738.5, rot: Math.PI, shirt: 0x0f7f94, vest: 0xe8d8a0 });

    // ---- moon jelly tower, on the axis of the door
    k.cyl(stone, 0x2a3a40, JX, 0.35, JZ, 1.8, 1.9, 0.7, 24);
    k.cyl(glowMat(), 0x9a8aff, JX, 0.72, JZ, 1.74, 1.74, 0.04, 24);
    k.cyl(waterM, 0xffffff, JX, 3.7, JZ, 1.44, 1.44, 5.9, 24);
    k.cyl(glassMat(), 0xffffff, JX, 3.7, JZ, 1.5, 1.5, 5.9, 24);
    k.cyl(stone, 0x2a3a40, JX, 6.78, JZ, 1.7, 1.7, 0.45, 24);
    k.cyl(glowMat(), 0xb8a8ff, JX, 6.5, JZ, 1.4, 1.4, 0.06, 24);
    sheet.quad(k, sJelly, JX, 0.38, JZ - 1.86, 1.6, 0.37, Math.PI);
    const jellyLayer = (n: number, y0: number, y1: number): THREE.Group => {
      const jk = new Kit();
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(rnd()) * 1.0;
        const s = 0.22 + rnd() * 0.18;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const y = y0 + (y1 - y0) * rnd();
        const tint = [0xc8bcff, 0xb8d4ff, 0xe0c8ff][i % 3];
        jk.add(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(s, s * 0.7, s), additiveMat(), tint, x, y, z);
        jk.add(new THREE.TorusGeometry(s * 0.34, s * 0.05, 4, 8).rotateX(Math.PI / 2), additiveMat(), 0xffffff, x, y + s * 0.28, z);
        for (let j = 0; j < 5; j++) {
          const len = s * (1.5 + rnd());
          jk.add(new THREE.ConeGeometry(s * 0.06, len, 4).rotateX(Math.PI), additiveMat(), 0x9a98d8, x + (rnd() - 0.5) * s * 0.9, y - len / 2, z + (rnd() - 0.5) * s * 0.9);
        }
      }
      const g = new THREE.Group();
      g.position.set(JX, 0, JZ);
      group.add(g);
      jk.flush(g);
      return g;
    };
    const layers = [jellyLayer(9, 1.4, 3.0), jellyLayer(9, 3.0, 4.8), jellyLayer(8, 4.8, 6.0)];
    anim.push((t) => {
      layers.forEach((g, i) => {
        g.position.y = Math.sin(t * 0.5 + i * 2.1) * 0.35;
        g.scale.y = 1 + Math.sin(t * 2.4 + i) * 0.07;
        g.rotation.y = t * 0.12 * (i % 2 ? -1 : 1);
      });
    });
    ppl.standing.push({ x: JX - 2.8, z: JZ + 0.4, rot: face(JX - 2.8, JZ + 0.4, JX, JZ), shirt: GUEST_SHIRTS[1] });
    ppl.standing.push({ x: JX + 2.6, z: JZ - 0.6, rot: face(JX + 2.6, JZ - 0.6, JX, JZ), shirt: GUEST_SHIRTS[4] });
    ppl.standing.push({ x: JX + 0.4, z: JZ - 2.8, rot: face(JX + 0.4, JZ - 2.8, JX, JZ), shirt: GUEST_SHIRTS[7] });

    // ---- Komodo dragon (north-west) and golden crocodiles (south-west), behind glass and a low wall
    const sandM = vcMat(0.95);
    const rockM = vcMat(0.9);
    k.box(sandM, 0x9a7e52, (HX0 + TX0) / 2 - 0.2, 0.2, 739.3, TX0 - HX0 - 0.4, 0.3, 5.8);
    k.box(glass, 0xffffff, TX0 + 0.1, 1.7, 739.3, 0.04, 2.6, 5.8);
    k.box(glass, 0xffffff, (HX0 + TX0) / 2, 1.7, 742.2, TX0 - HX0 - 0.2, 2.6, 0.04);
    for (const z of [736.4, 742.2]) k.box(dark, 0x1a262a, TX0 + 0.1, 1.6, z, 0.16, 3.2, 0.16);
    for (const [x, z, s] of [[-79.6, 737.6, 0.7], [-76.6, 741.0, 0.55], [-80.2, 740.8, 0.6], [-75.4, 737.4, 0.45]] as Array<[number, number, number]>) k.add(new THREE.IcosahedronGeometry(s, 0), rockM, 0x6a6354, x, 0.4 + s * 0.5, z);
    for (const [x, z, r] of [[-78.6, 738.2, 0.5], [-77.2, 741.6, -0.4]] as Array<[number, number, number]>) {
      k.cyl(dark, 0x5a4630, x, 1.3, z, 0.07, 0.1, 2.4, 5, 0, 0, r);
      k.cyl(dark, 0x5a4630, x + 0.4, 1.9, z, 0.04, 0.06, 1.2, 5, 0, 0, -r * 2);
    }
    for (const [x, z] of [[-80.4, 737.4], [-80.6, 741.6], [-74.2, 741.6]] as Array<[number, number]>) for (let i = 0; i < 7; i++) k.add(new THREE.ConeGeometry(0.1, 1.5, 4).scale(1, 1, 0.3), vcMat(0.8), [0x2f7a3a, 0x3f8f44][i % 2], x, 0.9, z, i * 0.9, 0.9, 0);
    k.cyl(glowMat(), 0xffe2a0, -76.5, 3.05, 739.6, 0.28, 0.28, 0.12, 10); // the heat lamp
    // the dragon: a long olive body, thick tail, four bent legs, a forked red tongue
    k.at(-75.4, 0.66, 739.4, 1.25, () => {
      const m = vcMat(0.7);
      k.add(new THREE.SphereGeometry(1, 12, 8).scale(0.95, 0.2, 0.28), m, 0x8a7a48);
      k.add(new THREE.SphereGeometry(1, 10, 6).scale(0.8, 0.12, 0.24), m, 0xc8b888, 0, -0.1, 0);
      k.add(new THREE.ConeGeometry(0.2, 1.9, 6).rotateZ(Math.PI / 2), m, 0x7a6a3c, -1.85, 0.0, 0);
      k.add(new THREE.CylinderGeometry(0.1, 0.14, 0.7, 6).rotateZ(-Math.PI / 2 + 0.3), m, 0x8a7a48, 1.2, 0.1, 0);
      k.add(new THREE.SphereGeometry(1, 8, 6).scale(0.3, 0.13, 0.15), m, 0x8a7a48, 1.62, 0.2, 0);
      k.box(m, 0xc02a2a, 1.98, 0.17, 0, 0.3, 0.015, 0.03);
      for (const sx of [-0.55, 0.55]) for (const sz of [-1, 1]) {
        k.add(new THREE.CylinderGeometry(0.05, 0.06, 0.4, 5).rotateX(sz * 0.9), m, 0x7a6a3c, sx, -0.12, sz * 0.32);
        k.add(new THREE.BoxGeometry(0.2, 0.03, 0.1), m, 0x7a6a3c, sx + 0.06, -0.28, sz * 0.45);
      }
    });
    sheet.quad(k, sKomodo, TX0 + 0.14, 0.62, 738.6, 1.6, 0.37, Math.PI / 2);
    // the crocodile pond
    k.box(stone, 0x2a3a40, TX0 - 0.25, 0.35, 748.3, 0.5, 0.7, HZ1 - 745.4);
    k.box(stone, 0x2a3a40, (HX0 + TX0) / 2, 0.35, 745.65, TX0 - HX0, 0.7, 0.5);
    k.box(poolM, 0xffffff, (HX0 + TX0) / 2 - 0.2, 0.5, 748.55, TX0 - HX0 - 1.1, 0.02, HZ1 - 745.4 - 0.6);
    k.box(sandM, 0xcdb48a, -79.6, 0.4, 749.6, 3.2, 0.8, 2.2);
    for (const [x, z] of [[-80.2, 746.3], [-75.2, 746.4], [-80.4, 750.6]] as Array<[number, number]>) for (let i = 0; i < 4; i++) k.add(new THREE.ConeGeometry(0.05, 0.9 + i * 0.12, 4), vcMat(0.8), 0x3a7a3a, x + i * 0.12, 1.2, z + i * 0.05, 0, 0, (i - 1.5) * 0.12);
    const croc = (x: number, z: number, ry: number, L: number, y = 0.62) => k.at(x, y, z, ry, () => {
      const m = vcMat(0.55);
      k.add(new THREE.SphereGeometry(1, 12, 8).scale(L * 0.3, L * 0.075, L * 0.1), m, 0xd8b448);
      k.add(new THREE.ConeGeometry(L * 0.07, L * 0.5, 6).rotateZ(Math.PI / 2), m, 0xc9a43c, -L * 0.52, 0, 0);
      k.add(new THREE.BoxGeometry(L * 0.28, L * 0.05, L * 0.07), m, 0xe0c060, L * 0.42, -0.01, 0);
      for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(L * 0.025, 6, 5), m, 0x2a2410, L * 0.3, L * 0.07, s * L * 0.035);
      for (let i = 0; i < 8; i++) k.box(m, 0x8a6a1c, -L * 0.22 + i * L * 0.07, L * 0.085, 0, L * 0.03, L * 0.03, L * 0.09);
      for (const sx of [-0.14, 0.2]) for (const sz of [-1, 1]) k.add(new THREE.CylinderGeometry(L * 0.015, L * 0.02, L * 0.12, 5).rotateX(sz * 1.1), m, 0xc9a43c, L * sx, -L * 0.04, sz * L * 0.1);
    });
    croc(-79.2, 749.6, 0.4, 3.6, 1.0);
    croc(-77.4, 747.5, -0.7, 2.4);
    sheet.quad(k, sCroc, TX0 + 0.27, 0.62, 748.3, 1.6, 0.37, Math.PI / 2);
    ppl.standing.push({ x: TX0 + 1.3, z: 737.6, rot: -Math.PI / 2, shirt: GUEST_SHIRTS[3] });
    ppl.standing.push({ x: -79.6, z: 743.9, rot: 0, shirt: GUEST_SHIRTS[8] });

    // ---- the Ray Touch Pool
    k.box(stone, 0x2a3a40, (RX0 + RX1) / 2, 0.45, RZ0 + 0.25, RX1 - RX0, 0.9, 0.5);
    k.box(stone, 0x2a3a40, (RX0 + RX1) / 2, 0.45, RZ1 - 0.25, RX1 - RX0, 0.9, 0.5);
    k.box(stone, 0x2a3a40, RX0 + 0.25, 0.45, (RZ0 + RZ1) / 2, 0.5, 0.9, RZ1 - RZ0 - 1);
    k.box(stone, 0x2a3a40, RX1 - 0.25, 0.45, (RZ0 + RZ1) / 2, 0.5, 0.9, RZ1 - RZ0 - 1);
    k.box(glowMat(), TEAL, (RX0 + RX1) / 2, 0.91, RZ1 - 0.25, RX1 - RX0, 0.03, 0.12);
    k.box(sandM, 0xd8c48c, (RX0 + RX1) / 2, 0.12, (RZ0 + RZ1) / 2, RX1 - RX0 - 0.9, 0.12, RZ1 - RZ0 - 0.9);
    k.box(poolM, 0xffffff, (RX0 + RX1) / 2, 0.64, (RZ0 + RZ1) / 2, RX1 - RX0 - 0.9, 0.02, RZ1 - RZ0 - 0.9);
    for (const [x, z, s] of [[-53.6, 737.4, 0.4], [-48.4, 741.2, 0.34], [-53.2, 741.2, 0.28]] as Array<[number, number, number]>) k.add(new THREE.IcosahedronGeometry(s, 0), rockM, 0x6a6354, x, 0.3 + s * 0.4, z);
    sheet.quad(k, sRay, RX0 - 0.02, 0.5, 739.4, 1.7, 0.4, -Math.PI / 2);
    const rayPivot = new THREE.Group();
    rayPivot.position.set((RX0 + RX1) / 2, 0.36, (RZ0 + RZ1) / 2);
    group.add(rayPivot);
    const rays: Array<{ g: THREE.Group; r: number; w: number; ph: number }> = [
      { g: ray(0.6, 0xa08a70, 0xf0e8d4), r: 1.5, w: 0.5, ph: 0 },
      { g: ray(0.5, 0xd0a870, 0xf4ecd8), r: 2.0, w: -0.4, ph: 2.1 },
      { g: ray(0.44, 0x8a8a98, 0xe8e4d8), r: 1.0, w: 0.65, ph: 4.2 },
    ];
    for (const r of rays) rayPivot.add(r.g);
    anim.push((t) => {
      for (const r of rays) {
        const a = r.w * t + r.ph;
        r.g.position.set(Math.cos(a) * r.r * 1.35, Math.sin(t * 1.3 + r.ph) * 0.05, Math.sin(a) * r.r * 0.9);
        r.g.rotation.y = -Math.atan2(Math.cos(a) * 0.9 * Math.sign(r.w), -Math.sin(a) * 1.35 * Math.sign(r.w));
      }
    });
    for (const [x, z] of [[-57.2, 739.2], [-56.4, 741.6], [-51.6, 743.6], [-49.2, 743.5]] as Array<[number, number]>) ppl.standing.push({ x, z, rot: face(x, z, (RX0 + RX1) / 2, (RZ0 + RZ1) / 2), shirt: GUEST_SHIRTS[(Math.round(x * 3) & 7) + 1] });

    // ---- the Shipwreck: a tall tank behind the tunnel, water over the tunnel, a sunken ship
    const tankZ0 = TZ1;
    const tankZ1 = HZ1 - 0.1;
    k.box(sandM, 0xd6c08a, (TX0 + TX1) / 2, 0.42, (tankZ0 + tankZ1) / 2, TX1 - TX0, 0.4, tankZ1 - tankZ0);
    k.box(waterM, 0xffffff, (TX0 + TX1) / 2, 3.5, (tankZ0 + tankZ1) / 2, TX1 - TX0 - 0.1, 6.2, tankZ1 - tankZ0 - 0.1); // the tank
    k.box(waterM, 0xffffff, (TX0 + TX1) / 2, 4.8, (TZ0 + TZ1) / 2, TX1 - TX0 - 0.1, 3.4, TZ1 - TZ0); // the water over the tunnel
    const back = new THREE.PlaneGeometry(TX1 - TX0, 6);
    k.add(back, mapGlow(aquariumTexture()), 0xc8e8f8, (TX0 + TX1) / 2, 3.45, HZ1 - 0.04, Math.PI);
    for (const x of [-69.6, -58.4]) sheet.quad(k, sShip, x, 3.78, TZ0 - 0.12, 4.4, 0.83, Math.PI);
    // the ship: a big wooden hull listing on the sand, courses of planks flaring outwards, the middle of each side broken open
    // so the ribs show, a leaning mast with a torn sail, a chest of gold, a cannon and the ship's wheel
    const wood = glowMat();
    const tones = [0x8a5a36, 0x7a4c2c, 0x956440, 0x6a4026];
    const SX = -64.6;
    const SZ = 749.4;
    k.at(SX, 0.65, SZ, 0.12, () => {
      k.add(new THREE.BoxGeometry(11, 0.4, 0.8), wood, 0x5a3c24, 0, 0.2, 0);
      for (const s of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          const y = 0.55 + j * 0.42;
          const z = s * (0.62 + j * 0.2);
          const cut = j >= 2 ? [[-5.3, -1.3], [1.5, 5.3]] : [[-5.3, 5.3]];
          if (j === 4) cut.splice(0, 1); // only the bow rises to five courses
          cut.forEach(([x0, x1], i) => k.add(new THREE.BoxGeometry(x1 - x0, 0.4, 0.1), wood, tones[(j + i + (s > 0 ? 1 : 0)) % 4], (x0 + x1) / 2, y, z, 0, -s * 0.38));
        }
        for (const x of [-1.1, -0.3, 0.5, 1.3]) k.add(new THREE.BoxGeometry(0.12, 2.0, 0.12), wood, 0x70492c, x, 1.15, s * 1.0, 0, -s * 0.38);
      }
      k.add(new THREE.BoxGeometry(2.4, 0.08, 2.0), wood, 0x95653f, -4.2, 1.5, 0); // the stern deck, and its cabin
      k.add(new THREE.BoxGeometry(1.6, 1.1, 1.5), wood, 0xa8744a, -4.4, 2.1, 0);
      k.add(new THREE.BoxGeometry(0.1, 1.9, 0.1), wood, 0x70492c, 5.5, 1.5, 0, 0, 0, 0.8); // the bowsprit
      k.cyl(wood, 0x70492c, -0.8, 3.4, 0.2, 0.12, 0.16, 5.4, 6, 0, 0, 0.22); // the mast
      k.box(wood, 0x70492c, -0.2, 4.9, 0.2, 0.1, 0.1, 3.2, 0, 0, 0.22);
      k.add(new THREE.PlaneGeometry(2.4, 1.8).rotateY(Math.PI / 2), vcDouble(0.9), 0xe8dfc4, -0.25, 3.9, 0.2, 0, 0, 0.22);
      k.box(brass, 0xc8a850, 2.6, 0.95, -0.2, 0.9, 0.55, 0.6); // a treasure chest
      k.box(glowMat(), 0xffd84a, 2.6, 1.27, -0.2, 0.8, 0.06, 0.5);
      k.cyl(wood, 0x3a3a42, 3.6, 0.95, 0.9, 0.18, 0.18, 1.5, 8, 0, 0, Math.PI / 2); // a cannon
      k.add(new THREE.TorusGeometry(0.5, 0.05, 6, 16).rotateY(Math.PI / 2), brass, 0xb8a060, -5.5, 2.6, 0.1); // the wheel
    });
    const corals = [0xe2653a, 0xe35d8f, 0xf0b33c, 0x8a4fc4, 0x3fb59a];
    for (let i = 0; i < 20; i++) {
      const x = TX0 + 0.8 + rnd() * (TX1 - TX0 - 1.6);
      const z = tankZ0 + 0.5 + rnd() * 0.9;
      const c = corals[i % corals.length];
      if (i % 3 === 0) k.add(new THREE.IcosahedronGeometry(0.3 + rnd() * 0.3, 0), rockM, 0x6a6354, x, 0.7, z);
      else if (i % 3 === 1) k.add(new THREE.SphereGeometry(0.34, 8, 6).scale(1, 0.7, 1), vcMat(0.6), c, x, 0.75, z);
      else for (let j = 0; j < 3; j++) k.add(new THREE.CylinderGeometry(0.03, 0.05, 0.9 + j * 0.2, 5), vcMat(0.6), c, x + j * 0.14, 1.0, z, 0, 0, (j - 1) * 0.5);
    }
    for (let i = 0; i < 9; i++) k.add(new THREE.ConeGeometry(0.08, 1.8 + rnd() * 1.4, 4), vcMat(0.8), 0x2f8a3c, TX0 + 1 + i * 2.0 + rnd(), 1.6 + rnd(), HZ1 - 0.5);
    // the tunnel: acrylic over the walkway, ribs, a glow along the crown, a pool of light on the floor
    const tube = new THREE.CylinderGeometry(1.9, 1.9, TX1 - TX0, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 1.5, 1);
    k.add(tube, glass, 0xffffff, (TX0 + TX1) / 2, 0.06, TC);
    for (let x = TX0 + 1.2; x < TX1; x += 2.6) {
      const rib = new THREE.TorusGeometry(1.9, 0.07, 6, 18, Math.PI).rotateY(Math.PI / 2).scale(1, 1.5, 1);
      k.add(rib, brass, 0x6a7a82, x, 0.06, TC);
    }
    k.box(glowMat(), TEAL, (TX0 + TX1) / 2, 2.9, TC, TX1 - TX0, 0.06, 0.1);
    for (const z of [TZ0, TZ1]) k.box(dark, 0x1a262a, (TX0 + TX1) / 2, 0.2, z, TX1 - TX0, 0.28, 0.2);
    // visitors at the glass (not in the middle of the walkway): faces to the sharks
    [-71.4, -69.2, -61.6, -59.4, -57.2].forEach((x, i) => ppl.standing.push({ x, z: TZ1 - 0.7 - (i % 2) * 0.3, rot: (rnd() - 0.5) * 0.7, shirt: GUEST_SHIRTS[(i * 3 + 2) % GUEST_SHIRTS.length] }));
    // the animals
    const swimmers: Array<{ g: THREE.Group; cx: number; cz: number; rx: number; rz: number; y: number; dy: number; w: number; ph: number }> = [];
    const swim = (g: THREE.Group, cx: number, cz: number, rx: number, rz: number, y: number, dy: number, w: number, ph: number) => {
      group.add(g);
      swimmers.push({ g, cx, cz, rx, rz, y, dy, w, ph });
    };
    swim(shark(2.7, 0x8a96a2, 0xe6eaee), -64.5, 749, 7.2, 1.5, 2.6, 0.5, 0.2, 0);
    swim(shark(2.4, 0x7e8a96, 0xe6eaee), -64.5, 749, 6.2, 1.2, 3.9, 0.4, -0.17, 2.2);
    swim(shark(2.0, 0x6a5a48, 0xc8b898, 'nurse'), -64.5, 749.4, 5.4, 1.2, 1.1, 0.12, 0.13, 4.1);
    swim(shark(1.8, 0x78828c, 0xe0e4e8), -64.5, 747.4, 7.4, 2.9, 5.1, 0.25, 0.27, 1.0); // sweeps overhead, across the tunnel
    swim(shark(2.8, 0x8a8068, 0xd8d0b8, 'saw'), -64.5, 749.6, 6.4, 1.1, 1.7, 0.2, 0.1, 3.3);
    swim(turtle(0.9), -64.5, 748.4, 7, 1.7, 3.0, 0.5, 0.09, 5.2);
    const pivots = [
      school(group, -69.5, 749, 14, 0.5, 0xf6d01d, 0xffe14a, 1.0, 1.9, 1.4, 5.0, 1, 0.3),
      school(group, -66.5, 748.6, 11, 0.55, 0x2a6fd8, 0xffe14a, 0.8, 1.7, 1.8, 5.2, -1, 1.4),
      school(group, -60.4, 749, 16, 0.5, 0xd6dde4, 0x8a96a2, 0.9, 1.9, 2.0, 5.5, 1, 2.2),
      school(group, -57.4, 748.4, 10, 0.5, 0xf59a1d, 0xffd24a, 0.7, 1.5, 1.6, 4.8, -1, 3.1),
    ];
    anim.push((t) => {
      pivots.forEach((p, i) => {
        p.rotation.y = (i % 2 ? 0.4 : -0.33) * t;
        p.position.y = Math.sin(t * 0.7 + i * 1.7) * 0.2;
      });
      for (const s of swimmers) {
        const a = s.w * t + s.ph;
        s.g.position.set(s.cx + Math.cos(a) * s.rx, s.y + Math.sin(a * 1.7) * s.dy * 0.5, s.cz + Math.sin(a) * s.rz);
        const dx = -Math.sin(a) * s.rx * Math.sign(s.w);
        const dz = Math.cos(a) * s.rz * Math.sign(s.w);
        s.g.rotation.y = -Math.atan2(dz, dx) + Math.sin(t * 2 + s.ph) * 0.06;
      }
    });

    // ---- the gift shop, the way out
    k.box(sandM, 0x1c4a52, (SX0 + HX1) / 2, 0.07, (SZ0 + HZ1) / 2, HX1 - SX0 - 0.4, 0.04, HZ1 - SZ0 - 0.4);
    k.box(stone, 0x2a3a40, -50.8, 0.55, 744.7, 3.2, 1.1, 1.0);
    k.box(brass, 0xc8a850, -50.8, 1.12, 744.7, 3.3, 0.06, 1.1);
    k.box(glowMat(), 0x7fe9ff, -50.8, 1.5, 744.5, 0.5, 0.36, 0.05);
    ppl.standing.push({ x: -50.8, z: 743.6, rot: 0, shirt: 0x0f7f94, vest: 0xe8d8a0 });
    const plushColors = [0x7a8a98, 0x3a8ad8, 0xe8a02a, 0xd86aa8, 0x3aa86a, 0xc8c0a8];
    const plush = (x: number, y: number, z: number, c: number) => k.at(x, y, z, rnd() * 6.28, () => {
      const m = vcMat(0.9);
      k.add(new THREE.SphereGeometry(0.2, 8, 6).scale(1.9, 0.75, 0.8), m, c);
      k.add(new THREE.SphereGeometry(0.2, 8, 6).scale(1.6, 0.4, 0.7), m, 0xf4f4f0, 0.03, -0.09, 0);
      k.add(new THREE.ConeGeometry(0.08, 0.3, 4).scale(1, 1, 0.3).rotateZ(Math.PI / 2), m, c, -0.46, 0.03, 0);
      k.add(new THREE.ConeGeometry(0.07, 0.2, 4).scale(1, 1, 0.3), m, c, -0.02, 0.2, 0);
    });
    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < 9; i++) plush(-47.9, 0.55 + s * 0.5, 744.6 + i * 0.68, plushColors[(i + s) % plushColors.length]);
      k.box(dark, 0x4a3a2a, -47.9, 0.3 + s * 0.5, 747.4, 0.7, 0.05, 6.4);
    }
    for (let s = 0; s < 3; s++) {
      for (let i = 0; i < 8; i++) k.box(vcMat(0.9), [0x2a5ad8, 0xf2f2f2, 0x1a1a1a, 0x2a9a5a][(i + s) % 4], -54 + i * 0.8, 0.5 + s * 0.55, 750.7, 0.7, 0.45, 0.2);
    }
    for (let s = 0; s < 4; s++) k.box(glowMat(), 0xffe2b0, -47.62, 0.56 + s * 0.5, 747.4, 0.03, 0.04, 6.4);
    k.box(glowMat(), 0xffe2b0, -51, 2.45, 750.62, 7, 0.05, 0.04);
    k.cyl(brass, 0xc8a850, -51.8, 0.5, 748.2, 1.4, 1.4, 0.06, 18);
    k.cyl(stone, 0x2a3a40, -51.8, 0.25, 748.2, 0.2, 0.2, 0.5, 8);
    for (let i = 0; i < 26; i++) plush(-51.8 + (rnd() - 0.5) * 2.2, 0.66 + (i % 3) * 0.12, 748.2 + (rnd() - 0.5) * 2.2, plushColors[i % plushColors.length]);
    k.at(-51, 5.5, 748.4, 0.5, () => { // a whale shark floating above the shop, on two wires
      const m = vcMat(0.7);
      k.add(new THREE.SphereGeometry(1, 14, 8).scale(2.1, 0.55, 0.7), m, 0x5a7a96);
      k.add(new THREE.ConeGeometry(0.4, 1.5, 6).rotateZ(Math.PI / 2), m, 0x5a7a96, -2.3, 0, 0);
      for (let i = 0; i < 14; i++) k.add(new THREE.CircleGeometry(0.07, 6), m, 0xf2f2f2, -1.5 + (i % 7) * 0.5, 0.35 + (i > 6 ? -0.05 : 0.08), (i % 2 ? 0.55 : -0.55) * (0.6 + (i % 3) * 0.1), i * 0.4);
      k.box(dark, 0x2a2a30, 0.8, 0.9, 0, 0.03, 1.4, 0.03);
      k.box(dark, 0x2a2a30, -0.9, 0.9, 0, 0.03, 1.4, 0.03);
    });
    sheet.quad(k, sShop, SX0 + 0.12, 5.4, 747.4, 4.2, 0.83, -Math.PI / 2);
    sheet.quad(k, sShop, SX0 + 0.12, 5.4, 747.4, 4.2, 0.83, Math.PI / 2);
    for (const [x, z] of [[-53.4, 746.4], [-48.8, 746.6], [-52.2, 750]] as Array<[number, number]>) ppl.standing.push({ x, z, rot: rnd() * 6.28, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });

    // ---- light on the floor: violet under the tower, cyan along the tunnel and the pool, warm in the shop
    const glowPlane = (tex: THREE.Texture, x: number, z: number, w: number, d: number, op: number) => {
      const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m);
      p.position.set(x, 0.09, z);
      group.add(p);
      return m;
    };
    const violet = glowPlane(poolGlowTex(150, 120, 255), JX, JZ, 9, 9, 0.55);
    const cyan = glowPlane(poolGlowTex(70, 200, 240), (TX0 + TX1) / 2, TC, TX1 - TX0 + 4, 8, 0.5);
    const warm = glowPlane(poolGlowTex(255, 190, 110), -51, 747.4, 10, 9, 0.4);
    const cyan2 = glowPlane(poolGlowTex(70, 200, 240), (RX0 + RX1) / 2, (RZ0 + RZ1) / 2 + 1, 11, 9, 0.4);
    anim.push((t) => {
      violet.opacity = 0.5 + Math.sin(t * 1.1) * 0.08;
      cyan.opacity = 0.45 + Math.sin(t * 0.9 + 1) * 0.08;
      cyan2.opacity = 0.36 + Math.sin(t * 1.3 + 2) * 0.06;
      warm.opacity = 0.38 + Math.sin(t * 0.8) * 0.04;
    });

    k.flush(group);
    buildPeople(group, 'stand', ppl.standing);
    return anim;
  });
}
