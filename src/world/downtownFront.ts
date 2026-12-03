import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { aq } from './frontKit';
import { glowMat, Kit, vcMat } from './interiorKit';
import { ShopAtlas } from './frontAtlas';
import { interiorPainter } from './linqAtlas';
import { paving } from './southKit';
import { rng } from './textures';

/*
 * Downtown Las Vegas, at the north end of the Boulevard (north-a, 12-02). The playable map stops at Bob Stupak Ave,
 * and the Boulevard keeps going past the STRAT and the Gateway Arches (saharaDistrict.ts); this is what it runs into:
 * Charleston Blvd, a roadside strip of motels, pawn shops and chapels, then Fremont Street with the Fremont Street
 * Experience canopy and its casinos (Circa, Plaza, Golden Nugget, Binion's, Four Queens, The D, Fremont, Golden Gate,
 * Neonopolis), Vegas Vic, Container Park, the Mob Museum and the Neon Museum's La Concha lobby. It is all beyond the
 * walkable edge (z < -996): no colliders, no minimap features, merged into a few draw calls and a skyline for the
 * fog to soften. Every sign is painted into one atlas (DT), so they cost one material.
 *
 * Geometry: the Boulevard (x -11.6..11.6, sidewalks to ±19) ends in a T at Fremont St (z -1395); the pedestrian canopy
 * runs west from the Boulevard's end to Main St (x -216..-48). Hotels on the north side of Fremont (z < -1411) look
 * south; the ones on the south side (z > -1379) show the Boulevard roof signs.
 */

const HALF_PI = Math.PI / 2;
export const FREMONT_Z = -1395;
const CHARLESTON_Z = -1250;

/** The Downtown sign atlas: the shared shop-window painters are dropped (only one window kind is used), so the signs fit a small texture. */
class DowntownAtlas extends ShopAtlas {
  constructor() {
    super('downtownA', 2048, 1536);
    (this as unknown as { painters: Map<string, unknown> }).painters.clear();
    this.reg('win:upper', 256, 256, interiorPainter('upper', 190));
  }
}
const DT = new DowntownAtlas();

// ---------------------------------------------------------------- signs (painted once into DT)
const SIGNS: Array<[string, string, { sub?: string; style?: 'roman' | 'serif' | 'script' | 'block' | 'sans' | 'deco' | 'slab' | 'thin'; fg: string; bg: string; look?: 'panel' | 'neon' | 'channel'; border?: string; w?: number; h?: number }]> = [
  ['dt:circa', 'CIRCA', { sub: 'RESORT & CASINO', style: 'thin', fg: '#ffffff', bg: '#14161c', look: 'neon', w: 512, h: 128 }],
  ['dt:plaza', 'PLAZA', { sub: 'HOTEL & CASINO', style: 'block', fg: '#e8242a', bg: '#ffffff', look: 'panel', w: 512, h: 128 }],
  ['dt:gn', 'GOLDEN NUGGET', { sub: 'HOTEL & CASINO', style: 'deco', fg: '#ffd36b', bg: '#4a0d12', look: 'neon', w: 768, h: 128 }],
  ['dt:binions', "BINION'S", { sub: 'GAMBLING HALL', style: 'serif', fg: '#ffffff', bg: '#a8101a', look: 'panel', w: 512, h: 128 }],
  ['dt:fq', 'FOUR QUEENS', { sub: 'HOTEL & CASINO', style: 'slab', fg: '#ffcf40', bg: '#1b1030', look: 'neon', w: 512, h: 128 }],
  ['dt:thed', 'THE D', { sub: 'LAS VEGAS', style: 'block', fg: '#ffffff', bg: '#c81818', look: 'panel', w: 384, h: 128 }],
  ['dt:fremont', 'FREMONT', { sub: 'HOTEL & CASINO', style: 'block', fg: '#ffe14a', bg: '#c8102e', look: 'panel', w: 512, h: 128 }],
  ['dt:ggate', 'GOLDEN GATE', { sub: 'HOTEL & CASINO', style: 'serif', fg: '#ffd36b', bg: '#0f3d2a', look: 'neon', w: 512, h: 128 }],
  ['dt:neonopolis', 'NEONOPOLIS', { style: 'block', fg: '#6af0ff', bg: '#1a0f2e', look: 'neon', w: 512, h: 128 }],
  ['dt:fse', 'FREMONT STREET EXPERIENCE', { style: 'sans', fg: '#ffffff', bg: '#12326a', look: 'panel', w: 1024, h: 128 }],
  ['dt:fremont-east', 'FREMONT EAST', { sub: 'ENTERTAINMENT DISTRICT', style: 'sans', fg: '#ff7ad9', bg: '#101426', look: 'neon', w: 512, h: 128 }],
  ['dt:container', 'CONTAINER PARK', { sub: 'DOWNTOWN LAS VEGAS', style: 'block', fg: '#ffffff', bg: '#e0562a', look: 'panel', w: 512, h: 128 }],
  ['dt:neon-museum', 'THE NEON MUSEUM', { style: 'script', fg: '#ff4fa0', bg: '#12121a', look: 'neon', w: 512, h: 128 }],
  ['dt:mob', 'THE MOB MUSEUM', { sub: 'NATIONAL MUSEUM OF ORGANIZED CRIME & LAW ENFORCEMENT', style: 'serif', fg: '#f2e6c8', bg: '#5a1a14', look: 'panel', w: 768, h: 128 }],
  ['dt:pawn', 'GOLD & SILVER PAWN SHOP', { sub: 'WE BUY • WE SELL • WE LOAN', style: 'block', fg: '#ffd23a', bg: '#1b2a52', look: 'panel', w: 768, h: 128 }],
  ['dt:siegel', 'SIEGEL SUITES', { sub: 'WEEKLY • MONTHLY', style: 'sans', fg: '#ffffff', bg: '#1a4a8a', look: 'panel', w: 512, h: 128 }],
  ['dt:motel', 'MOTEL', { sub: 'VACANCY • WEEKLY RATES', style: 'slab', fg: '#ff4a4a', bg: '#101214', look: 'neon', w: 512, h: 128 }],
  ['dt:liquor', 'LIQUOR', { sub: 'BEER • WINE • LOTTO', style: 'block', fg: '#ffe14a', bg: '#7a1010', look: 'panel', w: 384, h: 128 }],
  ['dt:pawn2', 'PAWN', { sub: 'CASH FOR GOLD', style: 'block', fg: '#ffffff', bg: '#12603a', look: 'panel', w: 384, h: 128 }],
  ['dt:loans', 'PAYDAY LOANS', { sub: 'CHECK CASHING', style: 'sans', fg: '#ffffff', bg: '#0e5a9a', look: 'panel', w: 512, h: 128 }],
  ['dt:chapel', 'WEDDING CHAPEL', { sub: 'DRIVE-THRU • OPEN 24 HOURS', style: 'script', fg: '#d81e5b', bg: '#fff6fa', look: 'panel', w: 512, h: 128 }],
  ['dt:tacos', 'TACOS • BURRITOS', { sub: 'OPEN LATE', style: 'block', fg: '#ffffff', bg: '#c8421a', look: 'panel', w: 512, h: 128 }],
  ['dt:bail', 'BAIL BONDS', { sub: '24 HOURS', style: 'slab', fg: '#ffe14a', bg: '#101a3a', look: 'panel', w: 384, h: 128 }],
  ['dt:diner', 'DINER', { sub: 'BREAKFAST ALL DAY', style: 'script', fg: '#ffffff', bg: '#2a6a5a', look: 'panel', w: 384, h: 128 }],
];
for (const [name, text, o] of SIGNS) DT.sign(name, { text, sub: o.sub, style: o.style ?? 'sans', fg: o.fg, bg: o.bg, look: o.look ?? 'panel', border: o.border, w: o.w ?? 512, h: o.h ?? 128 });

/** Vegas Vic: the 40 ft neon cowboy of the old Pioneer Club, hand-painted onto a lit cabinet. */
DT.reg('dt:vic', 256, 512, (ctx, w, h) => {
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, w, h);
  const glow = (c: string) => {
    ctx.shadowColor = c;
    ctx.shadowBlur = 14;
  };
  glow('#ffd23a');
  ctx.fillStyle = '#8a5a2a'; // hat
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.17, w * 0.42, h * 0.035, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w * 0.3, h * 0.07, w * 0.4, h * 0.1);
  ctx.fillStyle = '#f0b890'; // face
  ctx.shadowColor = '#ff9a6a';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.235, w * 0.17, h * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a'; // grin
  ctx.fillRect(w * 0.42, h * 0.255, w * 0.16, 5);
  ctx.fillStyle = '#e8242a'; // shirt
  ctx.shadowColor = '#ff2a2a';
  ctx.beginPath();
  ctx.moveTo(w * 0.3, h * 0.31);
  ctx.lineTo(w * 0.7, h * 0.31);
  ctx.lineTo(w * 0.76, h * 0.62);
  ctx.lineTo(w * 0.24, h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#e8242a'; // the waving arm
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(w * 0.72, h * 0.34);
  ctx.lineTo(w * 0.92, h * 0.2);
  ctx.stroke();
  ctx.fillStyle = '#f0b890';
  ctx.beginPath();
  ctx.arc(w * 0.94, h * 0.185, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8242a';
  ctx.beginPath();
  ctx.moveTo(w * 0.28, h * 0.34);
  ctx.lineTo(w * 0.12, h * 0.55);
  ctx.stroke();
  ctx.fillStyle = '#2a5acc'; // jeans
  ctx.shadowColor = '#4a8aff';
  ctx.fillRect(w * 0.27, h * 0.62, w * 0.46, h * 0.3);
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(w * 0.47, h * 0.7, w * 0.06, h * 0.22);
  ctx.fillStyle = '#4a2a14'; // boots
  ctx.fillRect(w * 0.26, h * 0.9, w * 0.2, h * 0.06);
  ctx.fillRect(w * 0.54, h * 0.9, w * 0.2, h * 0.06);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 26px Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOWDY PARDNER', w * 0.5, h * 0.985);
});

// ---------------------------------------------------------------- helpers
type Spec = { wall: string; mullion: string; glass: string; lit: string; cols: number; rows: number; style?: 0 | 1 | 2; seed: number };

let skySkin: THREE.MeshStandardMaterial | null = null;
/** One shared skin for every Downtown tower: a 12 m tile of four-by-four windows (lit ones glow after dark), tinted per building by vertex colour. */
function skyMat(b: WorldBuilder): THREE.MeshStandardMaterial {
  if (skySkin) return skySkin;
  const day = document.createElement('canvas');
  const lit = document.createElement('canvas');
  day.width = day.height = lit.width = lit.height = 128;
  const gd = day.getContext('2d')!;
  const gl = lit.getContext('2d')!;
  gd.fillStyle = '#d4cfc4';
  gd.fillRect(0, 0, 128, 128);
  gl.fillStyle = '#000';
  gl.fillRect(0, 0, 128, 128);
  const R = rng(311);
  for (let cy = 0; cy < 4; cy++) {
    for (let cx = 0; cx < 4; cx++) {
      const x = cx * 32 + 6;
      const y = cy * 32 + 8;
      gd.fillStyle = '#34445a';
      gd.fillRect(x, y, 20, 17);
      gd.fillStyle = 'rgba(255,255,255,0.18)';
      gd.fillRect(x, y, 20, 4);
      if (R() < 0.58) {
        gl.fillStyle = R() < 0.72 ? '#ffd9a0' : '#c4e2ff';
        gl.fillRect(x, y, 20, 17);
      }
    }
  }
  const mk = (c: HTMLCanvasElement): THREE.CanvasTexture => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  skySkin = b.nightGlow(new THREE.MeshStandardMaterial({ map: mk(day), emissiveMap: mk(lit), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.7 }), 0, 1.0);
  return skySkin;
}

let crownMat: THREE.MeshStandardMaterial | null = null;
/** The lit roofline: a plain tinted band by day, a warm LED line after dark. */
function crown(b: WorldBuilder): THREE.MeshStandardMaterial {
  return (crownMat ??= b.nightGlow(new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffe2b0, emissiveIntensity: 0, roughness: 0.5 }), 0, 1.5));
}

/** A box whose walls tile the window skin at 12 m per tile (roof and floor sample plain wall). */
function skyBox(b: WorldBuilder, k: Kit, x: number, y0: number, zc: number, w: number, d: number, h: number, tint: number): void {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const span = [d, d, 0, 0, w, w];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      if (f === 2 || f === 3) uv.setXY(idx, 0.02, 0.02);
      else uv.setXY(idx, (uv.getX(idx) * span[f]) / 12, (uv.getY(idx) * h) / 12);
    }
  }
  k.add(g, skyMat(b), tint, x, y0 + h / 2, zc);
}

/** One tower of the skyline: the shared window skin, a setback top, a lit crown band and a red aviation light. */
function skyTower(b: WorldBuilder, k: Kit, x: number, zc: number, w: number, d: number, h: number, facade: Spec, extra: { accent?: number } = {}): void {
  const tint = new THREE.Color(facade.wall).lerp(new THREE.Color(0xffffff), 0.35).getHex();
  const tall = h > 30;
  const h1 = tall ? h * 0.82 : h;
  skyBox(b, k, x, 0, zc, w, d, h1, tint);
  if (tall) skyBox(b, k, x, h1, zc, w * 0.78, d * 0.78, h - h1, tint);
  const crownColor = extra.accent ?? new THREE.Color(facade.lit).getHex();
  k.box(crown(b), crownColor, x, h1 + (tall ? 0.15 : 0.1), zc, w + 0.5, 0.5, d + 0.5);
  k.box(vcMat(0.7), 0x3a3a40, x, h + 0.2, zc, (tall ? w * 0.78 : w) + 0.3, 0.4, (tall ? d * 0.78 : d) + 0.3);
  if (h > 24) {
    k.box(vcMat(0.5, 0.5), 0x707880, x + w * 0.2, h + 2.2, zc - d * 0.15, 0.3, 4, 0.3);
    k.box(glowMat(), 0xff2a2a, x + w * 0.2, h + 4.4, zc - d * 0.15, 0.5, 0.5, 0.5);
  }
}

/** A sign standing on a roof post (double-faced), facing south. */
function roofSign(b: WorldBuilder, k: Kit, name: string, x: number, y: number, z: number, w: number): void {
  const r = DT.rect(name);
  const h = (w * r[3]) / r[2];
  const SM = DT.signMat(b);
  for (const f of [-1, 1]) aq(k, DT, SM, name, x, y, z + f * 0.2, w, h, f > 0 ? 0 : Math.PI);
  k.box(vcMat(0.5, 0.5), 0x2a2c32, x, y - h / 2 - 1.1, z, 0.5, 2.4, 0.5);
  k.box(vcMat(0.5, 0.5), 0x2a2c32, x, y, z, w + 0.4, h + 0.4, 0.3);
}

/** A flat sign on a facade, facing south, `z` = the face plane. */
function faceSign(b: WorldBuilder, k: Kit, name: string, x: number, y: number, z: number, w: number): void {
  const r = DT.rect(name);
  aq(k, DT, DT.signMat(b), name, x, y, z + 0.16, w, (w * r[3]) / r[2]);
}

function asphalt(k: Kit, x0: number, x1: number, z0: number, z1: number): void {
  k.box(vcMat(0.9), 0x2c2d32, (x0 + x1) / 2, 0.035, (z0 + z1) / 2, x1 - x0, 0.07, z1 - z0);
}

/** A low roadside building with rows of window quads on the Boulevard-facing wall. */
function lowrise(b: WorldBuilder, k: Kit, side: -1 | 1, xNear: number, zc: number, w: number, d: number, h: number, wall: number, sign?: string): void {
  // side +1: east of the Boulevard, faces west; side -1: west of the Boulevard, faces east
  const xc = xNear + side * (d / 2);
  k.box(vcMat(0.85), wall, xc, h / 2, zc, d, h, w);
  k.box(vcMat(0.8), 0x55524e, xc, h + 0.18, zc, d + 0.4, 0.36, w + 0.4);
  const faceX = xNear;
  k.at(faceX, 0, zc, side > 0 ? -HALF_PI : HALF_PI, () => {
    const WM = DT.winMat(b);
    const floors = h > 6 ? 2 : 1;
    for (let f = 0; f < floors; f++) {
      for (let x = -w / 2 + 2.2; x < w / 2 - 1.4; x += 2.6) aq(k, DT, WM, 'win:upper', x, 2.1 + f * 3.2, 0.04, 1.3, 1.7);
    }
    k.box(vcMat(0.7), 0x3a3a40, 0, 0.9, 0.05, w, 0.4, 0.1);
    if (sign) {
      const r = DT.rect(sign);
      const sw = Math.min(w - 1.2, 7.5);
      aq(k, DT, DT.signMat(b), sign, 0, h + 1.5, 0.3, sw, (sw * r[3]) / r[2]);
      k.box(vcMat(0.5, 0.5), 0x2a2c32, -sw / 2 + 0.4, h + 0.8, 0.28, 0.2, 1.8, 0.2);
      k.box(vcMat(0.5, 0.5), 0x2a2c32, sw / 2 - 0.4, h + 0.8, 0.28, 0.2, 1.8, 0.2);
    }
  });
}

/** A few parked cars in two columns (one box body, one box cabin each). */
function parkedCars(k: Kit, R: () => number, cx: number, cz: number, width: number, length: number): void {
  const colors = [0xd8d8dc, 0x2a2e38, 0xa81c1c, 0x1c4a8a, 0x8a8e94, 0xe0d8c0, 0x3a5a3a];
  for (const col of [-1, 1]) {
    for (let z = cz - length / 2 + 2.5; z < cz + length / 2 - 2; z += 3.1) {
      if (R() < 0.35) continue;
      const c = colors[Math.floor(R() * colors.length)];
      const x = cx + col * (width / 4);
      k.box(vcMat(0.4, 0.4), c, x, 0.6, z, 1.8, 0.8, 4.2);
      k.box(vcMat(0.3, 0.3), 0x20262e, x, 1.25, z - 0.1, 1.6, 0.6, 2.2);
    }
  }
}

// ---------------------------------------------------------------- the build
export function buildDowntown(b: WorldBuilder): void {
  const k = new Kit();
  const R = rng(1202);

  // --- the roads: Charleston Blvd across the Boulevard, Fremont St at its end
  asphalt(k, -360, 360, CHARLESTON_Z - 10, CHARLESTON_Z + 10);
  k.box(vcMat(0.6), 0xd8a632, 0, 0.075, CHARLESTON_Z, 720, 0.02, 0.22);
  asphalt(k, -50, 260, FREMONT_Z - 12, FREMONT_Z + 12);
  k.box(vcMat(0.6), 0xd8a632, 105, 0.075, FREMONT_Z, 310, 0.02, 0.22);
  asphalt(k, -26, 26, FREMONT_Z - 12, FREMONT_Z + 12);
  // sidewalks along the cross streets (not under the canopy: that is the pedestrian mall)
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) k.box(vcMat(0.85), 0xaaa498, sx * 190, 0.05, CHARLESTON_Z + sz * 13.5, 340, 0.1, 5);
    k.box(vcMat(0.85), 0xaaa498, 143, 0.05, FREMONT_Z + sz * 13.5, 234, 0.1, 5);
  }
  // pavers under the canopy: the Fremont Street Experience is a pedestrian mall
  paving(b, -216, -48, FREMONT_Z - 15, FREMONT_Z + 15, '#bfae94', '#8e806c', 4, 0.04);

  // --- the Fremont Street Experience: the barrel-vault canopy (a 12.5 m LED screen), with its entry sign
  // u runs round the arc, v along the 168 m length: a pale ribbed shell by day, a soft moving light show at night
  const canvasTex = (draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 512;
    draw(c.getContext('2d')!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const shell = canvasTex((g) => {
    g.fillStyle = '#d4d8de';
    g.fillRect(0, 0, 64, 512);
    g.fillStyle = 'rgba(70,80,96,0.55)';
    for (let y = 0; y < 512; y += 16) g.fillRect(0, y, 64, 2);
    for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 1, 512);
  });
  const led = canvasTex((g) => {
    g.fillStyle = '#0c0e16';
    g.fillRect(0, 0, 64, 512);
    const pal = [320, 190, 42, 262, 8, 150];
    for (let y = 0; y < 512; y++) {
      const t = (y / 512) * pal.length;
      const i = Math.floor(t) % pal.length;
      const f = t - Math.floor(t);
      const h0 = pal[i];
      const h1 = pal[(i + 1) % pal.length];
      g.fillStyle = `hsl(${h0 + (h1 - h0) * f}, 85%, 52%)`;
      g.fillRect(0, y, 64, 1);
    }
    g.fillStyle = 'rgba(0,0,0,0.5)';
    for (let y = 0; y < 512; y += 4) g.fillRect(0, y, 64, 1);
    for (let x = 0; x < 64; x += 4) g.fillRect(x, 0, 1, 512);
  });
  led.repeat.set(1, 3);
  shell.repeat.set(1, 3);
  const canopyMat = b.nightGlow(new THREE.MeshStandardMaterial({ map: shell, emissiveMap: led, emissive: 0xffffff, emissiveIntensity: 0.0, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide }), 0.0, 1.4);
  const cg = new THREE.CylinderGeometry(13, 13, 168, 28, 1, true, -HALF_PI, Math.PI);
  cg.rotateX(-HALF_PI).rotateY(HALF_PI).scale(1, 0.85, 1);
  const canopy = new THREE.Mesh(cg, canopyMat);
  canopy.position.set(-132, 0.05, FREMONT_Z);
  b.add(canopy);
  b.every((_dt, t) => {
    led.offset.y = (t * 0.03) % 1;
  });
  for (const sx of [-1, 1]) for (let x = -214; x < -46; x += 24) k.box(vcMat(0.5, 0.5), 0x8a8e96, x, 0.4, FREMONT_Z + sx * 13, 0.6, 0.8, 0.6);
  const fseR = DT.rect('dt:fse');
  const fseW = 26;
  k.at(-44, 0, FREMONT_Z, HALF_PI, () => {
    aq(k, DT, DT.signMat(b), 'dt:fse', 0, 11.5, 0, fseW, (fseW * fseR[3]) / fseR[2]);
    for (const s of [-1, 1]) k.box(vcMat(0.5, 0.5), 0x2a2c32, s * 12.4, 6, 0, 0.6, 12, 0.6);
  });

  // --- south side of Fremont: low, so the skyline above them shows (roof signs face the Boulevard)
  const sFace = FREMONT_Z + 12; // south side's north face... buildings start here and run south
  const south = (x: number, w: number, d: number, h: number, facade: Spec, sign: string, sw: number, extra = {}): void => {
    skyTower(b, k, x, sFace + d / 2, w, d, h, facade, extra);
    roofSign(b, k, sign, x, h + 3.2 + (sw * DT.rect(sign)[3]) / DT.rect(sign)[2] / 2, sFace + d / 2, sw);
  };
  south(-204, 36, 26, 52, { wall: '#d9d4c8', mullion: '#2a2c34', glass: '#2c3a4e', lit: '#ffe2b0', cols: 12, rows: 28, style: 2, seed: 701 }, 'dt:circa', 24, { accent: 0xb8e0ff });
  south(-182, 16, 20, 14, { wall: '#c8bfa8', mullion: '#e8e0d0', glass: '#3a4a52', lit: '#ffe6b8', cols: 6, rows: 5, seed: 702 }, 'dt:ggate', 11);
  south(-156, 22, 22, 24, { wall: '#9a3a2a', mullion: '#e0c8a0', glass: '#2a323c', lit: '#ffd8a0', cols: 8, rows: 12, style: 1, seed: 703 }, 'dt:binions', 14);
  south(-130, 20, 20, 18, { wall: '#4a3a58', mullion: '#d8c8e8', glass: '#2a2a3a', lit: '#ffd8a0', cols: 8, rows: 9, seed: 704 }, 'dt:fq', 14);
  south(-96, 24, 22, 40, { wall: '#7a2a2a', mullion: '#e8c8c0', glass: '#3a2a2e', lit: '#ffd0a0', cols: 9, rows: 20, style: 1, seed: 705 }, 'dt:thed', 14);

  // --- north side of Fremont: the big hotels face the street (signs on their south faces)
  const nFace = FREMONT_Z - 12;
  const north = (x: number, w: number, d: number, h: number, facade: Spec, sign: string | null, sw: number, signY: number, extra = {}): void => {
    skyTower(b, k, x, nFace - d / 2, w, d, h, facade, extra);
    if (sign) faceSign(b, k, sign, x, signY, nFace, sw);
  };
  north(-224, 44, 24, 38, { wall: '#c9bba6', mullion: '#e8e0d0', glass: '#3a4658', lit: '#ffd8a0', cols: 14, rows: 18, seed: 711 }, 'dt:plaza', 20, 29);
  north(-172, 24, 20, 42, { wall: '#d4b36a', mullion: '#f0d890', glass: '#3a3020', lit: '#ffe0a0', cols: 9, rows: 21, style: 1, seed: 712 }, 'dt:gn', 26, 7, { accent: 0xffd27a });
  north(-146, 20, 18, 32, { wall: '#d8bc78', mullion: '#f4dca0', glass: '#40342a', lit: '#ffe6b0', cols: 8, rows: 16, style: 1, seed: 713 }, null, 0, 0);
  north(-112, 26, 20, 30, { wall: '#b89a64', mullion: '#e8d4a0', glass: '#2e2c28', lit: '#ffe0a0', cols: 10, rows: 15, seed: 714 }, 'dt:fremont', 16, 24);
  north(-66, 40, 22, 10, { wall: '#4a3a6a', mullion: '#ff7ad9', glass: '#1a1230', lit: '#9af0ff', cols: 14, rows: 4, seed: 715, style: 2 }, 'dt:neonopolis', 16, 8);

  // --- the second row, behind Fremont: condos, the justice center and the museums
  skyTower(b, k, -92, -1452, 22, 22, 46, { wall: '#bdb8ae', mullion: '#e8e4da', glass: '#4a5868', lit: '#ffe6b8', cols: 9, rows: 23, style: 2, seed: 721 });
  skyTower(b, k, -128, -1448, 22, 18, 34, { wall: '#a8a49a', mullion: '#d8d4ca', glass: '#3a4a5a', lit: '#ffe0a8', cols: 9, rows: 17, seed: 722 });
  skyTower(b, k, -48, -1472, 20, 20, 34, { wall: '#c8b8a0', mullion: '#e8dcc8', glass: '#4a5a6a', lit: '#ffe6b8', cols: 8, rows: 17, seed: 723 });
  skyTower(b, k, -176, -1456, 24, 20, 26, { wall: '#b8aa92', mullion: '#e0d4be', glass: '#44505e', lit: '#ffdca0', cols: 9, rows: 13, seed: 724 });
  skyTower(b, k, -34, -1440, 26, 20, 14, { wall: '#8a4a38', mullion: '#c89a70', glass: '#2a2a30', lit: '#ffd8a0', cols: 9, rows: 6, seed: 725 });
  faceSign(b, k, 'dt:mob', -34, 11.5, -1430, 20);
  // haze row for depth: tall plain blocks the fog swallows
  for (let i = 0; i < 9; i++) {
    const x = -250 + i * 34 + (R() - 0.5) * 12;
    skyTower(b, k, x, -1520 - R() * 60, 20 + R() * 12, 18, 22 + R() * 26, { wall: '#aaa69c', mullion: '#d4d0c6', glass: '#46525e', lit: '#ffe0a8', cols: 8, rows: 14, seed: 730 + i });
  }

  // --- Vegas Vic, on the north side by Main St
  {
    const vh = 15;
    const vw = vh * 0.5;
    k.box(vcMat(0.5, 0.5), 0x2a2c32, -198, vh / 2 + 1, nFace - 3, 0.6, vh + 2, 0.6);
    k.at(-198, 0, nFace - 2.6, 0, () => {
      aq(k, DT, DT.signMat(b), 'dt:vic', 0, vh + 3, 0, vw, vh);
      aq(k, DT, DT.signMat(b), 'dt:vic', 0, vh + 3, -0.1, vw, vh, Math.PI);
    });
  }

  // --- east of the Boulevard at Fremont East: Container Park (with its fire-breathing mantis) and the district sign
  {
    const cols = [0xe0562a, 0x2a8ac8, 0xf2b630, 0x3aa86a, 0xc83a6a, 0x8a5acc];
    for (let i = 0; i < 12; i++) {
      const gx = 32 + (i % 4) * 7.4;
      const lv = Math.floor(i / 4);
      k.box(vcMat(0.55, 0.3), cols[(i * 5 + lv) % cols.length], gx, 1.3 + lv * 2.6, FREMONT_Z - 30 - lv * 0.5, 7, 2.5, 2.6);
    }
    for (let i = 0; i < 5; i++) k.box(vcMat(0.55, 0.3), cols[(i * 3) % cols.length], 34 + i * 7.4, 1.3, FREMONT_Z - 34, 7, 2.5, 2.6);
    // the mantis: a steel thorax and abdomen, folded forelegs, a head
    const steel = vcMat(0.4, 0.7);
    k.cyl(steel, 0x30343a, 62, 5, FREMONT_Z - 44, 1.4, 1.6, 10, 8, 0, 0, 0.5);
    k.cyl(steel, 0x30343a, 62, 3.4, FREMONT_Z - 40, 0.7, 1.4, 6, 8, 0, 0, -0.2);
    k.box(steel, 0x30343a, 62, 7.6, FREMONT_Z - 38, 1.4, 1.0, 2.2);
    k.box(glowMat(), 0xff8a2a, 62, 7.8, FREMONT_Z - 36.8, 0.5, 0.4, 0.2);
    for (const s of [-1, 1]) {
      k.box(steel, 0x30343a, 62 + s * 0.9, 6, FREMONT_Z - 37, 0.25, 3.4, 0.25, 0, -0.5);
      k.box(steel, 0x30343a, 62 + s * 0.9, 4.6, FREMONT_Z - 36, 0.25, 2.4, 0.25, 0, 0.8);
    }
    faceSign(b, k, 'dt:container', 48, 8, FREMONT_Z - 29, 11);
    k.at(24, 0, FREMONT_Z + 18, HALF_PI, () => {
      const r = DT.rect('dt:fremont-east');
      aq(k, DT, DT.signMat(b), 'dt:fremont-east', 0, 10.5, 0, 8, (8 * r[3]) / r[2]);
      aq(k, DT, DT.signMat(b), 'dt:fremont-east', 0, 10.5, -0.2, 8, (8 * r[3]) / r[2], Math.PI);
      k.box(vcMat(0.5, 0.5), 0x2a2c32, 0, 5, -0.1, 0.5, 10, 0.4);
    });
  }

  // --- the Neon Museum's La Concha lobby: the white shell, on the Boulevard's east side north of Fremont
  {
    const sx = 34;
    const sz = FREMONT_Z - 78;
    const shell = new THREE.SphereGeometry(7.5, 20, 10, 0, Math.PI, 0, HALF_PI);
    shell.scale(1, 0.62, 1.15).rotateY(-HALF_PI).translate(sx, 0, sz);
    b.add(new THREE.Mesh(shell, new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.6, side: THREE.DoubleSide })));
    k.box(vcMat(0.8), 0xe8e2d4, sx + 4, 2, sz, 5, 4, 10);
    faceSign(b, k, 'dt:neon-museum', sx - 1, 5.2, sz + 8, 7);
  }

  // --- the Boulevard strip between Bob Stupak and Fremont: motels, pawn shops, loans, chapels, tacos
  const motelWalls = [0xe8dcc0, 0xd8c4a0, 0xc8c8c0, 0xe0b8a0, 0xb8c8d0, 0xd8d0b8, 0xe6e0d0];
  const generic = ['dt:motel', 'dt:liquor', 'dt:pawn2', 'dt:loans', 'dt:chapel', 'dt:tacos', 'dt:bail', 'dt:diner', 'dt:siegel'];
  for (const side of [-1, 1] as const) {
    let z = -1152;
    let n = 0;
    while (z > FREMONT_Z + 18 - 24) {
      const w = 14 + Math.floor(R() * 12);
      const gap = 3 + R() * 7;
      if (z > CHARLESTON_Z - 14 && z - w < CHARLESTON_Z + 14) {
        z = CHARLESTON_Z - 14.5; // Charleston Blvd: leave the crossing clear
        continue;
      }
      if (z - w < FREMONT_Z + 20) break;
      const isPawn = side < 0 && n === 5;
      if (!isPawn && R() < 0.18) {
        // a parking lot with a few cars
        k.box(vcMat(0.9), 0x4a4b50, side * 32, 0.05, z - w / 2, 22, 0.1, w);
        parkedCars(k, R, side * 32, z - w / 2, 18, w - 2);
      } else {
        const h = 4 + Math.floor(R() * 3) * 1.8;
        lowrise(b, k, side, side * 22, z - w / 2, w, 11 + R() * 7, h, motelWalls[Math.floor(R() * motelWalls.length)], isPawn ? 'dt:pawn' : R() < 0.62 ? generic[Math.floor(R() * generic.length)] : undefined);
      }
      z -= w + gap;
      n++;
    }
  }
  // two more rows of low blocks behind the frontage, so the side streets read as a built-up city and not a lone strip
  for (const side of [-1, 1] as const) {
    for (const [xNear, depth] of [[52, 16], [86, 20]] as Array<[number, number]>) {
      let z = -1146 - R() * 10;
      while (z - 14 > FREMONT_Z + 22) {
        const w = 16 + Math.floor(R() * 16);
        if (z > CHARLESTON_Z - 14 && z - w < CHARLESTON_Z + 14) {
          z = CHARLESTON_Z - 14.5;
          continue;
        }
        if (z - w < FREMONT_Z + 22) break;
        if (R() < 0.22) k.box(vcMat(0.9), 0x4a4b50, side * (xNear + depth / 2), 0.05, z - w / 2, depth, 0.1, w);
        else lowrise(b, k, side, side * xNear, z - w / 2, w, depth, 4 + Math.floor(R() * 5) * 1.6, motelWalls[Math.floor(R() * motelWalls.length)]);
        z -= w + 4 + R() * 6;
      }
    }
  }
  // two parking garages behind the south-side casinos (ribbed decks)
  for (const [gx, gw] of [[-168, 64], [-96, 40]] as Array<[number, number]>) {
    const gz = FREMONT_Z + 12 + 44;
    k.box(vcMat(0.85), 0xbab4a8, gx, 7, gz, gw, 14, 22);
    for (const y of [3.4, 6.8, 10.2, 13.6]) k.box(vcMat(0.8), 0x8a857b, gx, y, gz + 11.05, gw + 0.4, 0.5, 0.2);
    for (let x = -gw / 2 + 2; x < gw / 2; x += 6) k.box(vcMat(0.8), 0x9a958a, gx + x, 7, gz + 11.1, 0.8, 14, 0.3);
  }
  // utility poles along the Boulevard strip
  for (const side of [-1, 1]) for (let z = -1160; z > FREMONT_Z + 20; z -= 38) {
    k.box(vcMat(0.8), 0x4a3a2a, side * 20.5, 5.2, z, 0.3, 10.4, 0.3);
    k.box(vcMat(0.8), 0x4a3a2a, side * 20.5, 9.7, z, 0.2, 0.2, 2.6);
  }
  k.flush(b.root);
}
