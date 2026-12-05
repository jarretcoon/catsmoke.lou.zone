import * as THREE from 'three';
import { looksUsable } from './usable';
import type { WorldBuilder } from './builder';
import './walkinCatalogsArena';
import { fixtureSpot } from './walkinFixtures';
import { DOOR_SHOPS } from './doorOddsCatalogs';
import { GUEST_SHIRTS, Kit, additiveMat, buildPeople, glassMat, glowMat, ropeLine, usableGate, vcMat, type Person } from './interiorKit';
import { mat, mesh } from './props';
import { L1, Merger, palmInto, paving, v3 } from './southKit';
import { canvasTex, lazyInterior, mapGlow, mapLit, prng, uvTo } from './themedKit';
import { SignSheet, gateOf, vcDouble } from './walkinKit';
import { signBoard } from './westKit';

/*
 * THE MGM GRAND GARDEN ARENA, on the open ground north of the MGM Grand. Until now it only existed as the arrows on the
 * casino's signs; this is the building itself: a round drum 50 m across and 20 m tall under a shallow dome, gold pilasters,
 * a lit glass band and an LED crown, with an entrance canopy and a forecourt on the south side (the MGM Grand side).
 * Inside, a lobby (box office, the Arena Store, trophy cases) opens onto the event floor, set for boxing: the ring on its
 * platform with steps Lou can climb, ringside chairs, a video cube and a truss of lights overhead, and the bowl all round,
 * lower tier in green, club level and an LED ribbon, upper tier in gold, full of spectators.
 * Coordinates: x east, z south; angles run from south (θ = 0, the door) toward east.
 */

const CX = 98;
const CZ = 328;
const RO = 25; // the outside of the drum
const RI = 24.1; // the inside of the wall
const HW = 20; // wall height
const DH = 5.6; // door height
const DOOR = 4; // half the door width
const TAU = Math.PI * 2;
const TH_L = 0.62; // the lobby is the wedge |θ| < TH_L: the bowl starts there
const TH_DO = Math.asin(DOOR / RO);
const TH_DI = Math.asin(DOOR / RI);
const CAP = 4; // the dome rises this far above the wall
const RS = (25.5 * 25.5 + CAP * CAP) / (2 * CAP); // the dome's sphere
const PHI = Math.asin(25.5 / RS);
const domeY = (r: number) => HW + CAP - RS - 0.6 + Math.sqrt(RS * RS - r * r); // the dome's underside
const NAME = 'MGM Grand Garden Arena';

const pol = (r: number, th: number): [number, number] => [CX + r * Math.sin(th), CZ + r * Math.cos(th)];
const faceTo = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);

// ---------------------------------------------------------------- geometry helpers
type Face = 'in' | 'out' | 'up' | 'down';
/**
 * A band round the arena's centre: from edge A (radius rA, height yA) to edge B (rB, yB), over the angles th0 → th1.
 * A wall (rA = rB), a floor or tread (yA = yB) or a cone. `face` is the way it is seen from; u runs along the arc in
 * tiles of `uUnit` radians, v from v0 (edge A) to v1 (edge B). Built round (CX, CZ).
 */
function band(rA: number, yA: number, rB: number, yB: number, th0: number, th1: number, face: Face, uUnit: number, v0 = 0, v1 = 1): THREE.BufferGeometry {
  const n = Math.max(2, Math.ceil(Math.abs(th1 - th0) / (Math.PI / 36)));
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  for (let j = 0; j <= n; j++) {
    const th = th0 + ((th1 - th0) * j) / n;
    const s = Math.sin(th);
    const c = Math.cos(th);
    const nv = face === 'in' ? [-s, 0, -c] : face === 'out' ? [s, 0, c] : face === 'up' ? [0, 1, 0] : [0, -1, 0];
    pos.push(rA * s, yA, rA * c, rB * s, yB, rB * c);
    nor.push(nv[0], nv[1], nv[2], nv[0], nv[1], nv[2]);
    const uTot = Math.abs(th1 - th0) / uUnit;
    const u = face === 'in' ? uTot * (1 - j / n) : (uTot * j) / n; // seen from inside, θ runs right to left
    uv.push(u, v0, u, v1);
  }
  // which way round the triangles must go so that they face the way `face` says
  const e1 = [pos[6] - pos[0], pos[7] - pos[1], pos[8] - pos[2]]; // A1 - A0
  const e2 = [pos[3] - pos[0], pos[4] - pos[1], pos[5] - pos[2]]; // B0 - A0
  const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  // (A0, A1, B1) has the normal e1 x e2
  const flip = cr[0] * nor[0] + cr[1] * nor[1] + cr[2] * nor[2] < 0;
  const idx: number[] = [];
  for (let j = 0; j < n; j++) {
    const i0 = 2 * j;
    const i1 = 2 * j + 1;
    const i2 = 2 * j + 2;
    const i3 = 2 * j + 3;
    if (!flip) idx.push(i0, i2, i3, i0, i3, i1);
    else idx.push(i0, i3, i2, i0, i1, i3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.translate(CX, 0, CZ);
  return g;
}

/** Turn an outward-facing indexed geometry inside out (the underside of the dome). */
function inward<T extends THREE.BufferGeometry>(g: T): T {
  const idx = g.index!;
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i + 1);
    idx.setX(i + 1, idx.getX(i + 2));
    idx.setX(i + 2, a);
  }
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, -nrm.getX(i), -nrm.getY(i), -nrm.getZ(i));
  return g;
}

/** A soft cone of light from a lamp at `a` to a spot at `bb`. */
function beamCone(k: Kit, a: THREE.Vector3, bb: THREE.Vector3, r: number, color: number): void {
  const d = new THREE.Vector3().subVectors(bb, a);
  const len = d.length();
  d.normalize();
  const g = new THREE.CylinderGeometry(0.1, r, len, 14, 1, true);
  g.translate(0, -len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d));
  g.translate(a.x, a.y, a.z);
  k.add(g, additiveMat(), color);
}

/** The ground-plan box of a rotated rectangle as an AABB collider. */
function rotBox(b: WorldBuilder, x: number, z: number, w: number, d: number, ry: number, top: number, wall = true): void {
  const c = Math.abs(Math.cos(ry));
  const s = Math.abs(Math.sin(ry));
  const hx = (c * w + s * d) / 2;
  const hz = (s * w + c * d) / 2;
  b.collider(x - hx, x + hx, z - hz, z + hz, 0, top, wall);
}

/** A ring of thin colliders along an arc (the drum's wall): each slice becomes the box that covers it. */
function arcColliders(b: WorldBuilder, rIn: number, rOut: number, t0: number, t1: number, step: number, top: number): void {
  for (let t = t0; t < t1 - 1e-6; t += step) {
    const te = Math.min(t + step, t1);
    const pts = [pol(rIn, t), pol(rIn, te), pol(rOut, t), pol(rOut, te)];
    const xs = pts.map((p) => p[0]);
    const zs = pts.map((p) => p[1]);
    b.collider(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), 0, top, true);
  }
}

// ---------------------------------------------------------------- textures
/** The drum's skin: 12 m × 20 m. Sand-gold panels, a dark glass band at the concourse and a gold stripe; the lit part is the glass. */
function facadeTex(lit: boolean): THREE.CanvasTexture {
  return canvasTex(384, 640, (ctx, w, h) => {
    const my = (m: number) => h - m * 32;
    ctx.fillStyle = lit ? '#000' : '#cdb98e';
    ctx.fillRect(0, 0, w, h);
    if (!lit) {
      ctx.strokeStyle = 'rgba(110,92,58,0.55)';
      ctx.lineWidth = 2;
      for (let x = 0; x <= w; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let m = 2.5; m < 20; m += 2.5) {
        ctx.beginPath();
        ctx.moveTo(0, my(m));
        ctx.lineTo(w, my(m));
        ctx.stroke();
      }
      ctx.fillStyle = '#7d6c48';
      ctx.fillRect(0, my(1.4), w, 1.4 * 32);
    }
    ctx.fillStyle = lit ? '#b88a30' : '#d9b457';
    ctx.fillRect(0, my(16.4), w, 0.8 * 32);
    ctx.fillStyle = lit ? '#ffd68a' : '#1f2c35';
    ctx.fillRect(0, my(9.6), w, 3.2 * 32);
    ctx.fillStyle = lit ? '#000' : '#6a5a3a';
    for (let x = 0; x < w; x += 48) ctx.fillRect(x, my(9.6), 4, 3.2 * 32);
    ctx.fillRect(0, my(8.0), w, 3);
  }, true);
}

/** The LED ribbon: gold text on dark green, three times round the bowl (the crown outside uses it too). */
function ledTex(): THREE.CanvasTexture {
  return canvasTex(1024, 64, (ctx, w, h) => {
    ctx.fillStyle = '#06210f';
    ctx.fillRect(0, 0, w, h);
    ctx.font = 'bold 40px "Arial Black", Impact, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f0cf6a';
    ctx.fillText('MGM GRAND GARDEN ARENA', 18, h / 2 + 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('•  LIVE TONIGHT  •', 520, h / 2 + 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let x = 0; x < w; x += 6) ctx.fillRect(x, 0, 1.5, h);
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1.5);
  }, true);
}

/** Dark acoustic panelling, 6 m tiles. */
function wallTex(): THREE.CanvasTexture {
  return canvasTex(192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#3a3330';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 12) {
      ctx.fillStyle = x % 24 === 0 ? '#4a413a' : '#2f2926';
      ctx.fillRect(x, 0, 10, h);
    }
    ctx.fillStyle = 'rgba(201,160,80,0.45)';
    ctx.fillRect(0, h * 0.5 - 1, w, 3);
  }, true);
}

/** The lobby's walls: warm cream panels with a gold line, 6 m tiles. */
function lobbyWallTex(): THREE.CanvasTexture {
  return canvasTex(192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#d8c9a6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,96,56,0.5)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(201,160,80,0.7)';
    ctx.fillRect(0, h * 0.5 - 1, w, 4);
    ctx.fillStyle = 'rgba(90,70,40,0.25)';
    ctx.fillRect(0, 0, w, 20);
  }, true);
}

/** Seat backs seen from the floor: 15° of the bowl (seven seats and a lit aisle step), 0.45 m tall. */
function seatTex(back: string, hi: string): THREE.CanvasTexture {
  return canvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#14141a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      const x = 6 + i * 34;
      ctx.fillStyle = back;
      ctx.fillRect(x + 2, 14, 28, h - 16);
      ctx.beginPath();
      ctx.arc(x + 16, 15, 14, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = hi;
      ctx.fillRect(x + 4, 6, 24, 4);
    }
    ctx.fillStyle = '#8d8d96';
    ctx.fillRect(w - 16, 0, 16, h);
    ctx.fillStyle = '#5a5a62';
    for (let y = 0; y < h; y += 16) ctx.fillRect(w - 16, y, 16, 2);
  }, true);
}

/** Lobby floor: warm stone with a dark border line, 6 m tiles. */
function lobbyFloorTex(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    const rnd = prng(901);
    ctx.fillStyle = '#c9b690';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = `rgba(${90 + rnd() * 70},${70 + rnd() * 60},${40 + rnd() * 40},${0.08 + rnd() * 0.12})`;
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 2 + rnd() * 4);
    }
    ctx.strokeStyle = 'rgba(80,60,30,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, w, h);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, true);
}

/** The event floor: dark rubberised carpet with a fine gold grid, 4 m tiles. */
function eventFloorTex(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#10141c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(201,160,80,0.2)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo((i * w) / 4, 0);
      ctx.lineTo((i * w) / 4, h);
      ctx.moveTo(0, (i * h) / 4);
      ctx.lineTo(w, (i * h) / 4);
      ctx.stroke();
    }
  }, true);
}

/** Shelves of fight-night merchandise: tees, caps, gloves, robes. */
function merchTex(seed: number): THREE.CanvasTexture {
  return canvasTex(1024, 192, (ctx, w, h) => {
    const rnd = prng(seed);
    ctx.fillStyle = '#1a1c22';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#d8202e', '#1f8a4c', '#e8e8f0', '#c9a24a', '#2a4ab8', '#1a1a1a'];
    const rows = 3;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y1 = (r + 1) * rh - 5;
      let x = 6;
      while (x < w - 40) {
        const c = cols[Math.floor(rnd() * cols.length)];
        const kind = Math.floor(rnd() * 4);
        ctx.fillStyle = c;
        if (kind === 0) {
          // a folded tee
          ctx.fillRect(x, y1 - 14, 44, 14);
          ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
          ctx.fillRect(x + 3, y1 - 28, 38, 14);
          x += 52;
        } else if (kind === 1) {
          // a pair of boxing gloves
          ctx.beginPath();
          ctx.arc(x + 12, y1 - 14, 12, 0, 6.3);
          ctx.arc(x + 34, y1 - 14, 12, 0, 6.3);
          ctx.fill();
          ctx.fillStyle = '#e8e8f0';
          ctx.fillRect(x + 4, y1 - 5, 36, 5);
          x += 52;
        } else if (kind === 2) {
          // a cap
          ctx.beginPath();
          ctx.arc(x + 14, y1 - 6, 14, Math.PI, 0);
          ctx.fill();
          ctx.fillRect(x + 12, y1 - 7, 24, 4);
          x += 42;
        } else {
          // a hanging robe
          ctx.fillRect(x, y1 - rh * 0.8, 26, rh * 0.8);
          ctx.fillStyle = '#c9a24a';
          ctx.fillRect(x, y1 - rh * 0.8, 26, 4);
          x += 34;
        }
      }
      ctx.fillStyle = '#8a7a58';
      ctx.fillRect(0, y1, w, 5);
    }
  });
}

// ---------------------------------------------------------------- the outside
/** A glowing flat panel (the lit glass, the LED crown) that glows a little by day and a lot at night. */
function ledMat(b: WorldBuilder, map: THREE.Texture, day: number, night: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: day, roughness: 0.3 });
  b.nightGlow(m, day, night);
  return m;
}

function buildShell(b: WorldBuilder): void {
  const mg = new Merger();
  const gold = mat(0xc9a050, 0.4, 0.6);
  const dark = mat(0x23262c, 0.45, 0.6);
  const stone = mat(0xe3d6b8, 0.75);
  const glowGold = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc060, emissiveIntensity: 0.25, roughness: 0.4 });
  b.nightGlow(glowGold, 0.25, 0.9);

  // the drum: the skin round the outside (with the door cut out, and the lintel over it)
  const skin = new THREE.MeshStandardMaterial({ map: facadeTex(false), emissiveMap: facadeTex(true), emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 0.5, metalness: 0.2 });
  b.nightGlow(skin, 0.12, 1.1);
  const tile = 12 / RO;
  b.add(mesh(band(RO, 0, RO, HW, TH_DO, TAU - TH_DO, 'out', tile), skin, 0, 0, 0, true));
  b.add(mesh(band(RO, DH, RO, HW, -TH_DO, TH_DO, 'out', tile, DH / HW, 1), skin, 0, 0, 0, true));
  // gold pilasters round the drum, the pylons either side of the door
  for (let i = 0; i < 54; i++) {
    const th = TH_DO + 0.16 + (i / 53) * (TAU - 2 * TH_DO - 0.32);
    const [x, z] = pol(RO + 0.15, th);
    mg.beam(gold, v3(x, 0.1, z), v3(x, HW - 3.4, z), 0.16, 5);
  }
  for (const s of [-1, 1]) {
    mg.box(gold, CX + s * 4.8, HW / 2, CZ + 24.6, 1.6, HW, 2.6, 0, true);
    mg.box(glowGold, CX + s * 4.8, HW * 0.62, CZ + 26.0, 0.5, 11, 0.06);
    mg.box(gold, CX + s * 4.8, HW + 0.3, CZ + 24.6, 2.0, 0.6, 3.0);
    b.collider(CX + s * 4.8 - 0.8, CX + s * 4.8 + 0.8, CZ + 23.3, CZ + 25.9, 0, HW, true);
  }
  mg.box(dark, CX, DH + 0.05, CZ + 24.55, 2 * DOOR, 0.2, 0.95); // the soffit of the lintel
  // the roof: a shallow dome, with a glowing rim and the LED crown
  b.add(mesh(new THREE.SphereGeometry(RS, 64, 8, 0, TAU, 0, PHI), mat(0x8a9099, 0.45, 0.6), CX, HW + CAP - RS, CZ, true));
  // ribs up the dome and a skylight at the top
  const ribM = mat(0x6a7078, 0.4, 0.6);
  const yOut = (r: number) => HW + CAP - RS + Math.sqrt(RS * RS - r * r) + 0.08;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const rs = [5.5, 15, 25.2];
    for (let j = 0; j < 2; j++) mg.beam(ribM, v3(CX + rs[j] * Math.sin(a), yOut(rs[j]), CZ + rs[j] * Math.cos(a)), v3(CX + rs[j + 1] * Math.sin(a), yOut(rs[j + 1]), CZ + rs[j + 1] * Math.cos(a)), 0.12, 4);
  }
  const sky = new THREE.MeshStandardMaterial({ color: 0xe8f0f8, emissive: 0xfff2d0, emissiveIntensity: 0.3, roughness: 0.3 });
  b.nightGlow(sky, 0.3, 1.4);
  b.add(mesh(new THREE.CircleGeometry(5.5, 32).rotateX(-Math.PI / 2), sky, CX, HW + CAP + 0.02, CZ));
  const rim = new THREE.MeshStandardMaterial({ color: 0x1a3a2a, emissive: 0xffd88a, emissiveIntensity: 0.3, roughness: 0.3 });
  b.nightGlow(rim, 0.3, 1.8);
  b.add(mesh(new THREE.TorusGeometry(RO + 0.3, 0.16, 6, 80).rotateX(Math.PI / 2), rim, CX, HW + 0.12, CZ));
  const crown = ledTex();
  crown.repeat.set(1, 1);
  const crownMat = ledMat(b, crown, 0.45, 1.5);
  b.add(mesh(band(RO + 0.12, HW - 3.3, RO + 0.12, HW - 0.9, 0, TAU, 'out', TAU / 3), crownMat));
  b.every((dt) => {
    crown.offset.x += dt * 0.01;
  });

  // the entrance canopy, on four columns, over the door
  mg.box(dark, CX, 6.3, CZ + 29, 18, 0.45, 9, 0, true);
  mg.box(glowGold, CX, 6.03, CZ + 29, 17.4, 0.08, 8.4);
  mg.box(gold, CX, 6.7, CZ + 33.45, 18.2, 0.5, 0.2);
  for (const x of [CX - 8, CX - 3, CX + 3, CX + 8]) {
    mg.beam(gold, v3(x, 0, CZ + 32.4), v3(x, 6.1, CZ + 32.4), 0.28, 8);
    b.collider(x - 0.28, x + 0.28, CZ + 32.12, CZ + 32.68, 0, 6.1, true);
  }
  signBoard(b, 'MGM GRAND GARDEN ARENA', '#08240f', '#e8c262', 15, 1.9, CX, 8.1, CZ + 33.3, 0, 'WORLD CHAMPIONSHIP BOXING • CONCERTS • 16,800 SEATS', 0.2);
  signBoard(b, 'FIGHT NIGHT', '#0a2a1a', '#ffffff', 7.4, 2.5, CX, 11.7, CZ + 25.3, 0, 'TONIGHT • DOORS 6 PM', 0.2);

  // the forecourt on the MGM Grand side: paving, planters and palms, poster boards, flags
  paving(b, CX - 24, CX + 24, CZ + 25.2, CZ + 40, '#d9cba8', '#b6a27a', 4, L1);
  const apron = new THREE.RingGeometry(RO, RO + 2.4, 72, 1).rotateX(-Math.PI / 2);
  b.add(mesh(apron, mat(0xcdbd92, 0.9), CX, L1 + 0.012, CZ));
  let seed = 311;
  for (const [x, z] of [[-21, 30], [21, 30], [-13, 37.5], [13, 37.5], [-21, 37.5], [21, 37.5]] as Array<[number, number]>) {
    mg.box(stone, CX + x, 0.3, CZ + z, 2.6, 0.6, 2.6, 0, true);
    b.collider(CX + x - 1.3, CX + x + 1.3, CZ + z - 1.3, CZ + z + 1.3, 0, 0.6, true);
    palmInto(mg, CX + x, CZ + z, 6.6 + (seed % 3) * 0.6, seed++, 0.6);
  }
  const poleM = mat(0x30343a, 0.5, 0.6);
  for (const [x, t, s] of [[-14, 'CHAMPIONSHIP BOXING', 'FIGHT NIGHT AT THE GARDEN'], [14, 'LIVE IN CONCERT', 'ON SALE AT THE BOX OFFICE']] as Array<[number, string, string]>) {
    mg.beam(poleM, v3(CX + x, 0, CZ + 31), v3(CX + x, 2.7, CZ + 31), 0.07, 6);
    signBoard(b, t, '#0a2a1a', '#f1d27a', 2.8, 2.6, CX + x, 3.7, CZ + 31, 0, s, 0.1);
  }
  const flagCols = [0x0e6a3a, 0xc9a050];
  for (let i = 0; i < 6; i++) {
    const x = CX - 22.5 + i * 9;
    const z = CZ + 40;
    mg.beam(poleM, v3(x, 0, z), v3(x, 9, z), 0.07, 6);
    mg.box(mat(flagCols[i % 2], 0.7), x + 1.1, 8.1, z, 2.2, 1.3, 0.04);
  }
  mg.flush(b);

  b.zone(`${NAME} Forecourt`, CX - 24, CX + 24, CZ + 25.3, CZ + 40);
  b.building(CX, CZ, RO * 2, RO * 2, '#8a7448', NAME);
}

// ---------------------------------------------------------------- the room
export function buildGardenArena(b: WorldBuilder): void {
  buildShell(b);

  const gate = gateOf(CX - RI, CX + RI, CZ - RI, CZ + RI, HW + CAP, [{ side: 'south', at: CX, width: 2 * DOOR }]);
  usableGate(gate);
  const sans = '"Arial Black", Impact, sans-serif';
  const sheet = new SignSheet([2048, 2048]);
  const sTitle = sheet.text(1400, 190, 'MGM GRAND GARDEN ARENA', '#f0cf6a', '#06210f', sans, 'HOME OF WORLD CHAMPIONSHIP BOXING', '#c9a050');
  const sWelcome = sheet.text(1100, 170, 'WELCOME TO THE GARDEN', '#ffffff', '#0a2a1a', sans, 'EVENT FLOOR • SECTIONS 101–128 • 201–230', '#f0cf6a');
  const sTickets = sheet.text(560, 120, 'BOX OFFICE', '#ffffff', '#0a2a1a', sans, 'tickets • will call', '#f0cf6a');
  const sStore = sheet.text(560, 120, 'ARENA STORE', '#ffffff', '#6a0a1a', sans, 'gloves • tees • caps • snacks', '#f0cf6a');
  const sFloorText = sheet.text(1200, 190, 'MGM GRAND GARDEN ARENA', '#d8b44a', '#10141c', sans);
  const sRing = sheet.add(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ece8dc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#0e6a3a';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, w - 22, h - 22);
    ctx.strokeStyle = '#c9a050';
    ctx.lineWidth = 6;
    ctx.strokeRect(34, 34, w - 68, h - 68);
    ctx.fillStyle = '#0e6a3a';
    ctx.font = 'bold 86px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MGM', w / 2, h / 2 - 52);
    ctx.fillText('GRAND', w / 2, h / 2 + 44);
    ctx.fillStyle = '#c9a050';
    ctx.fillRect(w / 2 - 150, h / 2 - 4, 300, 7);
  });
  const sCube = ['MGM GRAND GARDEN ARENA', 'WORLD CHAMPIONSHIP BOXING', 'LIVE • TONIGHT', 'FIGHT NIGHT'].map((t, i) =>
    sheet.text(700, 230, t, i % 2 ? '#ffffff' : '#f0cf6a', i % 2 ? '#a01028' : '#06210f', sans, i === 2 ? 'DOORS 6 PM • MAIN EVENT 9 PM' : undefined, '#f0cf6a')
  );
  const sBanner = ['WORLD TITLE FIGHTS', 'LIVE IN CONCERT'].map((t, i) => sheet.text(240, 560, t, '#f0cf6a', ['#0a2a1a', '#6a0a1a'][i], sans, 'MGM GRAND', '#c9a050'));

  // zones: the smallest at a spot wins (the INDOOR_ZONE test takes "Garden Arena •")
  b.zone(`${NAME} • Lobby`, CX - 9.5, CX + 9.5, CZ + 10.5, CZ + 24.6);
  b.zone(`${NAME} • Concourse`, CX - 17, CX + 17, CZ + 9, CZ + 16.5);
  b.zone(`${NAME} • Floor`, CX - 10.5, CX + 10.5, CZ - 10.5, CZ + 10.5);
  b.zone(`${NAME} • Bowl`, CX - 17, CX + 17, CZ - 17, CZ + 17);
  b.zone(`${NAME} • Bowl`, CX - 20.9, CX + 20.9, CZ - 11.9, CZ + 11.9);
  b.zone(`${NAME} • Bowl`, CX - 11.9, CX + 11.9, CZ - 20.9, CZ + 20.9);

  // ---- solid things
  // the drum's wall (all round but the door), the bowl as a stack of slabs, the ring and the chairs
  arcColliders(b, RI - 0.2, RO, TH_DO, TAU - TH_DO, 0.1, HW);
  const dz = 1.5;
  for (let z0 = -RI; z0 < RI; z0 += dz) {
    const zc = z0 + dz / 2;
    const wO = Math.sqrt(Math.max(0, (RI - 0.2) ** 2 - zc * zc));
    const hI = Math.abs(zc) < 10.9 ? Math.sqrt(10.9 * 10.9 - zc * zc) : 0;
    const xin = zc > 0 ? Math.max(hI, zc * Math.tan(TH_L)) : hI;
    if (xin >= wO - 0.1) continue;
    if (xin <= 0.01) b.collider(CX - wO, CX + wO, CZ + z0, CZ + z0 + dz, 0, 14, true);
    else {
      b.collider(CX + xin, CX + wO, CZ + z0, CZ + z0 + dz, 0, 14, true);
      b.collider(CX - wO, CX - xin, CZ + z0, CZ + z0 + dz, 0, 14, true);
    }
  }
  // the ring (a platform Lou can climb: the steps are on the south side) and its chairs
  b.collider(CX - 3.7, CX + 3.7, CZ - 3.7, CZ + 3.7, 0, 0.95, false);
  b.collider(CX - 0.8, CX + 0.8, CZ + 3.7, CZ + 4.3, 0, 0.47, false);

  // ---- things in the lobby
  const TW = [-0.33, -0.5]; // box office windows (west)
  const SW = [0.36, 0.52]; // Arena Store counters (east)
  for (const th of [...TW, ...SW]) {
    const [x, z] = pol(22, th);
    rotBox(b, x, z, 2.6, 0.9, th, 1.2);
  }
  for (const th of [-0.21, 0.21]) {
    const [x, z] = pol(23, th);
    rotBox(b, x, z, 1.5, 0.7, th, 2.4);
  }
  b.pickup(CX + 1.6, 1.25, CZ - 1.4, 3, 'Ringside Souvenir Pack', true);
  b.staticMarkers.push({ x: CX, z: CZ, color: '#e8c262', glyph: '🥊', size: 2.2 });
  const [shx, shz] = pol(19.8, 0.44);
  b.shopSpots.push({ kind: 'store', catalog: 'mgm-garden-arena', position: new THREE.Vector3(shx, 0, shz), radius: 3.2, label: 'Arena Store & Concessions', hint: 'snacks, a gold chain, gloves, the fight poster' });
  // the two box office windows on the lobby ring (TW below): one spot from window to window, authored in the ring's own polar frame
  const [bo0x, bo0z] = pol(20.6, -0.33);
  const [bo1x, bo1z] = pol(20.6, -0.5);
  const box = DOOR_SHOPS['do-mgm-box'];
  fixtureSpot(b, { catalog: box.id, label: box.label, hint: box.hint, x: bo0x, z: bo0z, ex: bo1x, ez: bo1z, radius: 2.4 });
  b.crowd.tourists.push({ pts: [pol(14.5, -0.3), pol(14.5, 0.3), pol(19, 0.18), pol(19, -0.18)], prop: 'camera' });

  lazyInterior(b, 'interior:garden-arena', gate, (group) => {
    const k = new Kit();
    const rnd = prng(7741);
    const anim: Array<(t: number, dt: number) => void> = [];
    const body = vcMat(0.7, 0.05);
    const metal = vcMat(0.35, 0.6);
    const glow = glowMat();
    const glass = glassMat();
    const ppl = { seated: [] as Person[], standing: [] as Person[] };
    const GOLD = 0xc9a050;

    // ---- floors
    const lobbyFloor = new THREE.CircleGeometry(RI, 72).rotateX(-Math.PI / 2);
    const lu = lobbyFloor.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < lu.count; i++) lu.setXY(i, lu.getX(i) * ((RI * 2) / 6), lu.getY(i) * ((RI * 2) / 6));
    k.add(lobbyFloor, mapLit(lobbyFloorTex(), 0.45, 0.1), 0xffffff, CX, 0.05, CZ);
    const evFloor = new THREE.CircleGeometry(10.6, 48).rotateX(-Math.PI / 2);
    const eu = evFloor.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < eu.count; i++) eu.setXY(i, eu.getX(i) * (21.2 / 4), eu.getY(i) * (21.2 / 4));
    k.add(evFloor, mapLit(eventFloorTex(), 0.4, 0.1), 0xffffff, CX, 0.06, CZ);
    // the arena's name on the floor, reading from the lobby, and gold rings in the lobby stone
    const nameG = new THREE.PlaneGeometry(9, 1.4).rotateX(-Math.PI / 2);
    uvTo(nameG, sFloorText, sheet.size);
    k.add(nameG, sheet.glow(), 0xb8b8b8, CX, 0.07, CZ + 7.4);
    const [mx, mz] = pol(15.5, 0);
    for (const [r0, r1] of [[2.4, 2.6], [3.3, 3.4]] as Array<[number, number]>) k.add(new THREE.RingGeometry(r0, r1, 48).rotateX(-Math.PI / 2), vcMat(0.3, 0.6), GOLD, mx, 0.075, mz);

    // ---- walls: dark panelling in the bowl, warmer in the lobby
    const wallT = mapLit(wallTex(), 0.9);
    const lobbyT = mapLit(lobbyWallTex(), 0.85);
    const uW = 6 / RI;
    const wTop = HW - 0.2;
    const v1 = wTop / 6;
    k.add(band(RI, 0, RI, wTop, TH_L, TAU - TH_L, 'in', uW, 0, v1), wallT, 0xb4aa9c);
    k.add(band(RI, 0, RI, wTop, TH_DI, TH_L, 'in', uW, 0, v1), lobbyT);
    k.add(band(RI, 0, RI, wTop, TAU - TH_L, TAU - TH_DI, 'in', uW, 0, v1), lobbyT);
    k.add(band(RI, DH, RI, wTop, -TH_DI, TH_DI, 'in', uW, DH / 6, v1), lobbyT);
    // the dome overhead, with rings of light
    k.add(inward(new THREE.SphereGeometry(RS, 64, 10, 0, TAU, 0, PHI)), vcMat(0.9), 0x2c3550, CX, HW + CAP - RS - 0.6, CZ);
    for (const r of [5, 10, 15, 20]) k.add(new THREE.TorusGeometry(r, 0.14, 5, 72).rotateX(Math.PI / 2), glow, 0xfff0d0, CX, domeY(r) - 0.2, CZ);

    // ---- the bowl: lower tier (green), club level with the LED ribbon, upper tier (gold)
    const lower = Array.from({ length: 8 }, (_, i) => ({ r0: 11 + 0.825 * i, r1: 11 + 0.825 * (i + 1), y: 0.5 + 0.45 * i }));
    const upper = Array.from({ length: 7 }, (_, j) => ({ r0: 19.2 + 0.7 * j, r1: 19.2 + 0.7 * (j + 1), y: 5.3 + 0.6 * j }));
    const T0 = TH_L;
    const T1 = TAU - TH_L;
    const UN = Math.PI / 12;
    const treadM = vcMat(0.9);
    const lowSeat = mapLit(seatTex('#1f8a4c', '#4ad07e'), 0.8);
    const upSeat = mapLit(seatTex('#c9a24a', '#f4dc8a'), 0.8);
    lower.forEach((row, i) => {
      k.add(band(row.r0, row.y, row.r1, row.y, T0, T1, 'up', UN), treadM, 0x30303a);
      const yPrev = i === 0 ? 0 : lower[i - 1].y;
      if (i === 0) k.add(band(row.r0, yPrev, row.r0, row.y, T0, T1, 'in', UN), treadM, 0x123a26);
      else k.add(band(row.r0, yPrev, row.r0, row.y, T0, T1, 'in', UN), lowSeat);
    });
    k.add(band(17.6, lower[7].y, 17.6, 4.1, T0, T1, 'in', UN), treadM, 0x123a26);
    k.add(band(17.6, 4.1, 19.2, 4.1, T0, T1, 'up', UN), treadM, 0x4a4a54);
    const ribbonTex = ledTex();
    k.add(band(19.2, 4.1, 19.2, 5.3, T0, T1, 'in', (T1 - T0) / 3), mapGlow(ribbonTex));
    anim.push((t) => {
      ribbonTex.offset.x = t * 0.012;
    });
    upper.forEach((row, j) => {
      k.add(band(row.r0, row.y, row.r1, row.y, T0, T1, 'up', UN), treadM, 0x30303a);
      if (j > 0) k.add(band(row.r0, upper[j - 1].y, row.r0, row.y, T0, T1, 'in', UN), upSeat);
    });
    // the barrier round the event floor
    k.add(band(10.6, 0, 10.6, 1.0, T0, T1, 'in', UN), treadM, 0x0e4a2c);
    k.add(band(11.0, 0.5, 11.0, 1.0, T0, T1, 'out', UN), treadM, 0x0e4a2c);
    k.add(band(10.6, 1.0, 11.0, 1.0, T0, T1, 'up', UN), vcMat(0.3, 0.6), GOLD);
    // the cut faces of the bowl where the lobby opens (the profile of the stairs of seats)
    const prof = new THREE.Shape();
    prof.moveTo(10.6, 0);
    prof.lineTo(RI, 0);
    prof.lineTo(RI, upper[6].y);
    for (let j = 6; j >= 0; j--) {
      prof.lineTo(upper[j].r0, upper[j].y);
      prof.lineTo(upper[j].r0, j > 0 ? upper[j - 1].y : 4.1);
    }
    prof.lineTo(17.6, 4.1);
    prof.lineTo(17.6, lower[7].y);
    for (let i = 7; i >= 0; i--) {
      prof.lineTo(lower[i].r0, lower[i].y);
      prof.lineTo(lower[i].r0, i > 0 ? lower[i - 1].y : 0);
    }
    prof.lineTo(10.6, 0);
    for (const th of [T0, T1]) k.add(new THREE.ShapeGeometry(prof), vcDouble(0.9), 0x6e6e7c, CX, 0, CZ, th - Math.PI / 2);

    // ---- the spectators: a few in most rows of both tiers
    const sit = (r: number, th: number, y: number): void => {
      const [x, z] = pol(r, th);
      ppl.seated.push({ x, y, z, rot: th + Math.PI, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
    };
    for (const [rows, occ] of [[lower, 0.2], [upper, 0.14]] as Array<[Array<{ r0: number; r1: number; y: number }>, number]>) {
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const r = row.r0 + (row.r1 - row.r0) * 0.5;
        const dth = 0.5 / r;
        for (let th = T0 + 0.05; th < T1 - 0.05; th += dth) if (rnd() < occ) sit(r, th, row.y);
      }
    }

    // ---- the event floor: ring, steps, chairs, press tables, camera stands
    const RX = CX;
    const RZ = CZ;
    k.box(body, 0x0e4a2c, RX, 0.45, RZ, 7.4, 0.9, 7.4);
    k.box(glow, GOLD, RX, 0.2, RZ + 3.71, 7.2, 0.1, 0.02);
    k.box(glow, GOLD, RX, 0.2, RZ - 3.71, 7.2, 0.1, 0.02);
    k.box(glow, GOLD, RX + 3.71, 0.2, RZ, 0.02, 0.1, 7.2);
    k.box(glow, GOLD, RX - 3.71, 0.2, RZ, 0.02, 0.1, 7.2);
    k.box(body, 0xf0ece2, RX, 0.93, RZ, 7.2, 0.06, 7.2);
    const ringTop = new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2);
    uvTo(ringTop, sRing, sheet.size);
    k.add(ringTop, sheet.lit(), 0xffffff, RX, 0.965, RZ);
    k.box(body, 0x1a1a22, RX, 0.24, RZ + 4.0, 1.6, 0.48, 0.6); // the steps
    const ropeCols = [0xd8202e, 0xf2f2f2, 0x2a4ab8];
    for (const [px, pz, c] of [[-3.3, -3.3, 0xd8202e], [3.3, -3.3, 0x2a4ab8], [3.3, 3.3, 0xf2f2f2], [-3.3, 3.3, 0x2a4ab8]] as Array<[number, number, number]>) {
      k.cyl(metal, 0x5a5a64, RX + px, 1.6, RZ + pz, 0.09, 0.09, 1.3, 8);
      for (let i = 0; i < 3; i++) k.box(body, c, RX + px, 1.28 + i * 0.4, RZ + pz, 0.34, 0.32, 0.34);
    }
    for (let i = 0; i < 3; i++) {
      const y = 1.3 + i * 0.4;
      k.box(body, ropeCols[i], RX, y, RZ - 3.3, 6.6, 0.05, 0.05);
      k.box(body, ropeCols[i], RX, y, RZ + 3.3, 6.6, 0.05, 0.05);
      k.box(body, ropeCols[i], RX - 3.3, y, RZ, 0.05, 0.05, 6.6);
      k.box(body, ropeCols[i], RX + 3.3, y, RZ, 0.05, 0.05, 6.6);
    }
    const chair = (x: number, z: number) => {
      const rot = faceTo(x, z, CX, CZ);
      k.at(x, 0, z, rot, () => {
        k.box(body, 0x22222a, 0, 0.42, 0, 0.46, 0.06, 0.44);
        k.box(body, 0x1f7a45, 0, 0.72, -0.2, 0.46, 0.5, 0.06);
        k.cyl(metal, 0x888890, 0, 0.2, 0, 0.03, 0.03, 0.4, 5);
      });
      if (rnd() < 0.3) ppl.seated.push({ x, y: 0, z, rot, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
    };
    for (const d of [5.5, 6.5]) {
      for (let x = -6.6; x <= 6.6; x += 0.56) {
        chair(CX + x, CZ - d);
        if (Math.abs(x) > 1.7) chair(CX + x, CZ + d);
      }
      for (let z = -4.2; z <= 4.2; z += 0.56) {
        chair(CX + d, CZ + z);
        chair(CX - d, CZ + z);
      }
      b.collider(CX - 6.9, CX + 6.9, CZ - d - 0.3, CZ - d + 0.3, 0, 1.1, true);
      b.collider(CX - 6.9, CX - 1.7, CZ + d - 0.3, CZ + d + 0.3, 0, 1.1, true);
      b.collider(CX + 1.7, CX + 6.9, CZ + d - 0.3, CZ + d + 0.3, 0, 1.1, true);
      b.collider(CX + d - 0.3, CX + d + 0.3, CZ - 4.5, CZ + 4.5, 0, 1.1, true);
      b.collider(CX - d - 0.3, CX - d + 0.3, CZ - 4.5, CZ + 4.5, 0, 1.1, true);
    }
    // press tables behind the north row, camera stands at the corners
    for (const dx of [-3.2, 3.2]) {
      k.box(body, 0xf0f0f4, CX + dx, 0.75, CZ - 8.2, 3.0, 0.06, 0.9);
      k.box(body, 0x22222a, CX + dx, 0.37, CZ - 8.2, 2.8, 0.74, 0.8);
      k.box(glow, 0x9ad8ff, CX + dx - 0.7, 0.98, CZ - 8.2, 0.5, 0.3, 0.03, 0, -0.5);
      k.box(glow, 0x9ad8ff, CX + dx + 0.7, 0.98, CZ - 8.2, 0.5, 0.3, 0.03, 0, -0.5);
      b.collider(CX + dx - 1.5, CX + dx + 1.5, CZ - 8.65, CZ - 7.75, 0, 0.8, true);
      ppl.seated.push({ x: CX + dx - 0.7, y: 0, z: CZ - 7.5, rot: Math.PI, shirt: GUEST_SHIRTS[(Math.abs(dx) * 3) | 0] });
    }
    for (const [x, z] of [[-8.4, -5.0], [8.4, -5.0], [8.4, 6.0], [-8.4, 6.0]] as Array<[number, number]>) {
      for (const [lx, lz] of [[-0.35, -0.2], [0.35, -0.2], [0, 0.35]]) k.cyl(metal, 0x30343c, CX + x + lx, 0.7, CZ + z + lz, 0.02, 0.02, 1.4, 4, 0, lx * 0.3, lz * 0.3);
      k.box(body, 0x1a1a1e, CX + x, 1.55, CZ + z, 0.4, 0.34, 0.7, faceTo(CX + x, CZ + z, CX, CZ));
      b.collider(CX + x - 0.4, CX + x + 0.4, CZ + z - 0.4, CZ + z + 0.4, 0, 1.6, true);
    }

    // ---- overhead: the video cube on its cables, the truss of lights with its beams and pools
    const CUBE_Y = 12.7;
    k.box(body, 0x14141a, CX, CUBE_Y, CZ, 5.6, 3.2, 5.6);
    k.box(glow, 0xfff0d0, CX, CUBE_Y - 1.62, CZ, 5.0, 0.04, 5.0);
    [[0, 0], [Math.PI / 2, 1], [Math.PI, 2], [-Math.PI / 2, 3]].forEach(([ry, i]) => {
      const nx = Math.sin(ry);
      const nz = Math.cos(ry);
      sheet.quad(k, sCube[i], CX + nx * 2.82, CUBE_Y, CZ + nz * 2.82, 5.4, 2.8, ry);
    });
    for (const [dx, dz2] of [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]]) {
      const top = domeY(Math.hypot(dx, dz2)) - 0.1;
      k.cyl(metal, 0x30343c, CX + dx, (CUBE_Y + 1.6 + top) / 2, CZ + dz2, 0.04, 0.04, top - CUBE_Y - 1.6, 5);
    }
    const TR = 9;
    const TY = 15.3;
    k.add(new THREE.TorusGeometry(TR, 0.2, 6, 64).rotateX(Math.PI / 2), metal, 0x3a3e46, CX, TY, CZ);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const x = CX + TR * Math.sin(a);
      const z = CZ + TR * Math.cos(a);
      const top = domeY(TR) - 0.1;
      k.cyl(metal, 0x30343c, x, (TY + top) / 2, z, 0.05, 0.05, top - TY, 5);
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      const ax = CX + TR * Math.sin(a);
      const az = CZ + TR * Math.cos(a);
      const ta = rnd() * TAU;
      const tr = Math.sqrt(rnd()) * 3.6;
      const tx = CX + tr * Math.sin(ta);
      const tz = CZ + tr * Math.cos(ta);
      const warm = i % 3 !== 2;
      k.cyl(glow, 0xfff0c0, ax, TY - 0.3, az, 0.16, 0.22, 0.35, 8);
      beamCone(k, v3(ax, TY - 0.3, az), v3(tx, 0.97, tz), 1.5, warm ? 0x2e2a1c : 0x1a2c4c);
      k.add(new THREE.CircleGeometry(1.5, 20).rotateX(-Math.PI / 2), additiveMat(), warm ? 0x2e2a1c : 0x1a2c4c, tx, 0.975, tz);
    }
    // the big name hanging in front of the far wall, and the welcome over the door
    k.box(body, 0x06210f, CX, 15.0, CZ - 22.5, 14.4, 2.7, 0.2);
    sheet.quad(k, sTitle, CX, 15.0, CZ - 22.38, 14, 2.0, 0);
    sheet.quad(k, sWelcome, CX, 10.3, CZ + RI - 0.08, 9, 1.4, Math.PI);
    // banners round the upper wall
    for (let i = 0; i < 7; i++) {
      const th = T0 + 0.3 + (i * (T1 - T0 - 0.6)) / 6;
      const [x, z] = pol(RI - 0.1, th);
      sheet.quad(k, sBanner[i % 2], x, 13.8, z, 2.2, 5.1, th + Math.PI);
    }

    // ---- the lobby: box office windows (west), the Arena Store (east), trophy cases either side of the door
    const staff = (th: number, r: number, shirt: number): void => {
      const [x, z] = pol(r, th);
      ppl.standing.push({ x, z, rot: th + Math.PI, shirt, vest: GOLD });
    };
    for (const th of TW) {
      const [x, z] = pol(22, th);
      k.at(x, 0, z, th + Math.PI, () => {
        k.box(body, 0x1a2a22, 0, 0.55, 0, 2.6, 1.1, 0.9);
        k.box(metal, 0xf4f4f8, 0, 1.12, 0, 2.7, 0.06, 1.0);
        k.box(glass, 0xffffff, 0, 1.75, 0.35, 2.5, 1.0, 0.03);
        k.box(glow, 0x9ad8ff, 0.6, 1.2, -0.1, 0.4, 0.25, 0.03);
      });
      staff(th, 23.0, 0x0e6a3a);
      const [bx, bz] = pol(20.6, th); // the box office windows: Lou stands inside the lobby ring
      looksUsable('boxoffice', bx, bz);
      const [sx, sz] = pol(RI - 0.08, th);
      sheet.quad(k, sTickets, sx, 3.6, sz, 2.8, 0.58, th + Math.PI);
    }
    for (const th of SW) {
      const [x, z] = pol(22, th);
      k.at(x, 0, z, th + Math.PI, () => {
        k.box(body, 0x5a0a1a, 0, 0.55, 0, 2.6, 1.1, 0.9);
        k.box(metal, 0xf4f4f8, 0, 1.12, 0, 2.7, 0.06, 1.0);
        k.box(glow, 0xffe9a0, 0, 1.4, 0.2, 2.2, 0.04, 0.04);
        k.box(glow, 0x9ad8ff, -0.7, 1.2, -0.1, 0.4, 0.25, 0.03);
      });
      staff(th, 23.0, 0x6a0a1a);
      const [cx, cz] = pol(20.6, th); // the Arena Store counters
      looksUsable('kiosk', cx, cz);
    }
    for (const th of [0.3, 0.405, 0.51]) {
      const [x, z] = pol(RI - 0.1, th);
      k.add(new THREE.PlaneGeometry(2.7, 2.4), mapGlow(merchTex(2100 + Math.round(th * 100))), 0xd8d8d8, x, 1.5, z, th + Math.PI);
    }
    {
      const [sx, sz] = pol(RI - 0.08, 0.405);
      sheet.quad(k, sStore, sx, 3.6, sz, 3.2, 0.66, 0.405 + Math.PI);
    }
    for (const th of [-0.21, 0.21]) {
      const [x, z] = pol(23, th);
      k.at(x, 0, z, th + Math.PI, () => {
        k.box(body, 0x1a1a1e, 0, 0.45, 0, 1.5, 0.9, 0.7);
        k.box(glass, 0xffffff, 0, 1.6, 0, 1.5, 1.4, 0.7);
        k.box(metal, 0xe0c060, 0, 1.45, -0.05, 1.0, 0.16, 0.06); // the belt's plate
        k.box(body, 0x0e4a2c, 0, 1.45, -0.04, 1.3, 0.18, 0.04);
        k.cyl(metal, 0xe8d070, -0.35, 1.45, -0.03, 0.1, 0.1, 0.04, 10, 0, Math.PI / 2);
        k.cyl(metal, 0xe8d070, 0.35, 1.45, -0.03, 0.1, 0.1, 0.04, 10, 0, Math.PI / 2);
        k.box(glow, 0xfff4d6, 0, 2.33, 0.05, 1.4, 0.05, 0.1);
      });
    }
    // queue ropes at the box office
    {
      const [a0, a1] = [pol(19.0, -0.6), pol(19.0, -0.28)];
      ropeLine(k, a0[0], a0[1], a1[0], a1[1], GOLD, 0x7a0a1a);
    }
    // people in the lobby (kept clear of the counters and the cases)
    let placed = 0;
    for (let tries = 0; tries < 80 && placed < 18; tries++) {
      const r = 12.6 + rnd() * 7.6;
      const th = (rnd() * 2 - 1) * 0.5;
      if (r > 19.2 && Math.abs(th) > 0.28 && Math.abs(th) < 0.58) continue;
      const [x, z] = pol(r, th);
      ppl.standing.push({ x, z, rot: rnd() * TAU, shirt: GUEST_SHIRTS[Math.floor(rnd() * GUEST_SHIRTS.length)] });
      placed++;
    }
    // a pair at the foot of the ring steps and two in the aisle
    ppl.standing.push({ x: CX - 2.4, z: CZ + 7.8, rot: Math.PI, shirt: 0xd83a3a }, { x: CX + 3.2, z: CZ + 8.6, rot: -2.2, shirt: 0x2a5ad8 });

    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return anim;
  });
}
