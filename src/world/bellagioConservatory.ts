import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, usableGate, vcMat, type PeopleLists } from './interiorKit';
import { canvasTex, lazyInterior, mapLit, prng } from './themedKit';
import { SignSheet, flowerBed, flowerTex, floorRect, gateOf, paintMarble } from './walkinKit';

/*
 * BELLAGIO CONSERVATORY & BOTANICAL GARDENS, the dressing (build 6). The shell, the 45 ft tree, the train, the
 * drummer bear and the puppy by the fire are in westSide.ts (buildConservatory); this adds what makes the room
 * read as the real one in the 2026 holiday show: a limestone garden floor, a white gazebo in the middle,
 * poinsettia beds, giant glass ornaments hung from the glass roof, light strings, garlands and wreaths, candy
 * canes, snowmen and presents, benches, lamp posts, "Postcards From Christmas" painted on big gilt-framed cards,
 * and visitors with their phones out. All of it is lazy and door-gated: nothing is drawn from the street.
 * Room: x -112..-80, z 66..98; doors: lobby (west, z 88..94), Bellagio Dr (south, x -85..-81), lake (east, z 79..85).
 */

const X0 = -112;
const X1 = -80;
const Z0 = 66;
const Z1 = 98;
const WALL_H = 9;
const ROOF = 9.0; // the underside of the glass roof
const GX = -96.5; // the gazebo
const GZ = 82;

// ---------------------------------------------------------------- textures
function limestone(): THREE.CanvasTexture {
  return canvasTex(256, 256, (ctx, w, h) => {
    paintMarble(ctx, w, h, '#e6dac2', '#c4b08a', 31, 10);
    ctx.fillStyle = 'rgba(120,96,60,0.35)';
    for (let i = 0; i <= 4; i++) {
      ctx.fillRect(0, (i * h) / 4 - 1, w, 2);
      ctx.fillRect((i * w) / 4 - 1, 0, 2, h);
    }
  }, true);
}

/** A big painted postcard: sky, hills, cabins, pines and the greeting in script, with a stamp and a postmark. */
function paintPostcard(ctx: CanvasRenderingContext2D, w: number, h: number, kind: number): void {
  const rnd = prng(500 + kind);
  const skyA = ['#0a1a3a', '#f6b6c8', '#16304e', '#1a2858'][kind];
  const skyB = ['#3a6aa8', '#ffe2d8', '#6a8cb4', '#5a72b8'][kind];
  const gr = ctx.createLinearGradient(0, 0, 0, h * 0.7);
  gr.addColorStop(0, skyA);
  gr.addColorStop(1, skyB);
  ctx.fillStyle = '#f4ead4';
  ctx.fillRect(0, 0, w, h);
  const bx = 18;
  const by = 18;
  const bw = w - 36;
  const bh = h - 36;
  ctx.fillStyle = gr;
  ctx.fillRect(bx, by, bw, bh);
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, bw, bh);
  ctx.clip();
  // stars or snow
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 70; i++) ctx.fillRect(bx + rnd() * bw, by + rnd() * bh * 0.6, 2 + rnd() * 2, 2 + rnd() * 2);
  // a moon (or a sun low in the pink one)
  ctx.fillStyle = kind === 1 ? '#fff6c8' : '#f6f2d8';
  ctx.beginPath();
  ctx.arc(bx + bw * (kind === 2 ? 0.2 : 0.78), by + bh * 0.2, 26, 0, Math.PI * 2);
  ctx.fill();
  // rolling snow hills
  const hill = (y0: number, col: string, amp: number, ph: number) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(bx, by + bh);
    for (let x = 0; x <= bw; x += 8) ctx.lineTo(bx + x, y0 + Math.sin(x / 60 + ph) * amp);
    ctx.lineTo(bx + bw, by + bh);
    ctx.fill();
  };
  if (kind === 3) {
    // alpine peaks
    ctx.fillStyle = '#d8e4f4';
    for (const [px, ph2] of [[0.25, 0.5], [0.55, 0.62], [0.82, 0.46]]) {
      ctx.beginPath();
      ctx.moveTo(bx + bw * (px - 0.3), by + bh * 0.78);
      ctx.lineTo(bx + bw * px, by + bh * (1 - ph2));
      ctx.lineTo(bx + bw * (px + 0.3), by + bh * 0.78);
      ctx.fill();
    }
  }
  hill(by + bh * 0.68, '#eef2fa', 12, 0.4);
  hill(by + bh * 0.8, '#ffffff', 9, 2.2);
  // cabins with lit windows
  const cabin = (cx: number, cy: number, s: number, roof: string) => {
    ctx.fillStyle = '#6a3a22';
    ctx.fillRect(cx - s, cy - s * 0.7, s * 2, s * 1.4);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(cx - s * 1.25, cy - s * 0.7);
    ctx.lineTo(cx, cy - s * 1.7);
    ctx.lineTo(cx + s * 1.25, cy - s * 0.7);
    ctx.fill();
    ctx.fillStyle = '#ffd25a';
    ctx.fillRect(cx - s * 0.6, cy - s * 0.35, s * 0.5, s * 0.5);
    ctx.fillRect(cx + s * 0.15, cy - s * 0.35, s * 0.5, s * 0.5);
  };
  const village: Array<[number, number, number]> = kind === 2 ? [[0.5, 0.6, 30]] : [[0.3, 0.78, 22], [0.58, 0.72, 26], [0.8, 0.8, 18]];
  for (const [fx, fy, s] of village) cabin(bx + bw * fx, by + bh * fy, s, kind === 1 ? '#c8284a' : '#b02a1e');
  if (kind === 2) {
    // Bellagio's fountains: arcs of white water under the hotel
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.5 + i * 22, by + bh * 0.9);
      ctx.quadraticCurveTo(bx + bw * 0.5 + i * 30, by + bh * 0.62, bx + bw * 0.5 + i * 40, by + bh * 0.9);
      ctx.stroke();
    }
  }
  // pines
  for (let i = 0; i < 12; i++) {
    const px = bx + rnd() * bw;
    const py = by + bh * (0.74 + rnd() * 0.2);
    const s = 14 + rnd() * 14;
    ctx.fillStyle = i % 3 ? '#14442a' : '#1d5e36';
    for (let t = 0; t < 3; t++) {
      ctx.beginPath();
      ctx.moveTo(px - s * (1 - t * 0.2), py - t * s * 0.7);
      ctx.lineTo(px, py - s * 1.4 - t * s * 0.7);
      ctx.lineTo(px + s * (1 - t * 0.2), py - t * s * 0.7);
      ctx.fill();
    }
  }
  if (kind === 1) {
    // candy canes
    for (const fx of [0.12, 0.9]) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(bx + bw * fx, by + bh * 0.9);
      ctx.lineTo(bx + bw * fx, by + bh * 0.45);
      ctx.arc(bx + bw * fx + (fx < 0.5 ? 14 : -14), by + bh * 0.45, 14, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#d4202e';
      ctx.setLineDash([10, 14]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
  // the greeting, a stamp and a postmark
  const place = ['the North Pole', 'Candy Cane Lane', 'Las Vegas, Nevada', 'the Snowy Alps'][kind];
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.font = 'italic bold 22px "Brush Script MT", "Segoe Script", cursive';
  ctx.fillText('Greetings from', bx + 24, by + 44);
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'italic bold 50px "Brush Script MT", "Segoe Script", cursive';
  ctx.fillText('Greetings from', bx + 22, by + 42);
  ctx.font = 'italic bold 60px "Brush Script MT", "Segoe Script", cursive';
  ctx.fillStyle = '#ffd25a';
  ctx.fillText(place, bx + 22, by + 100);
  ctx.fillStyle = '#c8284a';
  ctx.fillRect(w - 96, 6, 78, 92);
  ctx.strokeStyle = '#fff8e0';
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(w - 92, 10, 70, 84);
  ctx.setLineDash([]);
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('26¢', w - 57, 66);
  ctx.strokeStyle = 'rgba(40,30,20,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(w - 200, 24 + i * 10);
    for (let x = w - 200; x < w - 108; x += 10) ctx.lineTo(x, 24 + i * 10 + (((x - w) / 10) % 2 ? 3 : -3));
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- pieces
const GOLD = 0xd8b050;
const GREEN = 0x1f5a30;
const RED = 0xc4182a;
const WHITE = 0xf6f2ea;

function bauble(k: Kit, x: number, y: number, z: number, r: number, color: number, shiny: boolean): void {
  k.add(new THREE.SphereGeometry(r, 14, 10), shiny ? glowMat() : vcMat(0.25, 0.5), color, x, y, z);
  k.cyl(vcMat(0.3, 0.8), GOLD, x, y + r + 0.06, z, 0.1, 0.1, 0.12, 8);
  k.box(vcMat(0.4), 0x2a2a2e, x, (y + r + ROOF) / 2 + 0.06, z, 0.015, ROOF - y - r - 0.12, 0.015);
}

function bow(k: Kit, x: number, y: number, z: number, s: number, ry: number): void {
  k.at(x, y, z, ry, () => {
    for (const sx of [-1, 1]) k.box(vcMat(0.5), RED, sx * s * 0.45, 0, 0, s * 0.7, s * 0.45, s * 0.12, 0, 0, sx * 0.35);
    k.box(vcMat(0.5), 0xa01020, 0, 0, s * 0.05, s * 0.28, s * 0.28, s * 0.2);
    for (const sx of [-1, 1]) k.box(vcMat(0.5), RED, sx * s * 0.2, -s * 0.5, 0, s * 0.2, s * 0.8, s * 0.08, 0, 0, sx * 0.18);
  });
}

function wreath(k: Kit, x: number, y: number, z: number, r: number, ry: number): void {
  k.add(new THREE.TorusGeometry(r, r * 0.26, 8, 20), vcMat(0.85), GREEN, x, y, z, ry);
  const nx = Math.sin(ry);
  const nz = Math.cos(ry);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const lx = Math.cos(a) * r;
    const ly = Math.sin(a) * r;
    // berries and a few gold balls round the ring (the ring lies in the wall plane: tangent = (cos ry, 0, -sin ry))
    k.add(new THREE.SphereGeometry(r * 0.09, 6, 5), vcMat(0.4), i % 3 ? RED : GOLD, x + Math.cos(ry) * lx + nx * r * 0.22, y + ly, z - Math.sin(ry) * lx + nz * r * 0.22);
  }
  bow(k, x + nx * r * 0.25, y - r * 0.95, z + nz * r * 0.25, r * 0.9, ry);
}

function gazebo(k: Kit, x: number, z: number): void {
  const stone = vcMat(0.6);
  k.cyl(stone, 0xf0e8d8, x, 0.15, z, 3.7, 3.8, 0.3, 8);
  k.cyl(vcMat(0.9), 0x8a1a22, x, 0.31, z, 3.3, 3.3, 0.03, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = x + Math.cos(a) * 3.2;
    const pz = z + Math.sin(a) * 3.2;
    k.cyl(stone, WHITE, px, 2.15, pz, 0.12, 0.14, 3.7, 8);
    k.cyl(vcMat(0.3, 0.7), GOLD, px, 0.4, pz, 0.2, 0.2, 0.2, 8);
    k.cyl(vcMat(0.3, 0.7), GOLD, px, 4.05, pz, 0.2, 0.2, 0.2, 8);
    // a green garland and a red bow on each post
    k.add(new THREE.TorusGeometry(0.17, 0.05, 5, 10), vcMat(0.85), GREEN, px, 3.2, pz, a, Math.PI / 2);
    bow(k, px - Math.cos(a) * 0.2, 3.3, pz - Math.sin(a) * 0.2, 0.34, -a - Math.PI / 2);
  }
  // an eight-sided roof: a white cone with a red band, a gold finial and a star
  k.cyl(vcMat(0.6), RED, x, 4.12, z, 3.95, 3.95, 0.26, 8);
  k.add(new THREE.ConeGeometry(3.95, 1.9, 8), vcMat(0.55), WHITE, x, 5.2, z, Math.PI / 8);
  k.add(new THREE.SphereGeometry(0.2, 10, 8), vcMat(0.3, 0.7), GOLD, x, 6.2, z);
  k.add(new THREE.OctahedronGeometry(0.3, 0), glowMat(), 0xffe27a, x, 6.55, z);
  // fairy lights from the apex down to the posts, and a ring of baubles under the roof
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    for (let s = 1; s <= 7; s++) {
      const t = s / 8;
      const px = x + Math.cos(a) * (0.2 + 3.1 * t);
      const pz = z + Math.sin(a) * (0.2 + 3.1 * t);
      k.box(glowMat(), s % 3 === 0 ? 0xff5a4a : s % 3 === 1 ? 0xfff0b8 : 0xffd25a, px, 5.85 - 1.7 * t + Math.sin(t * Math.PI) * -0.12, pz, 0.09, 0.09, 0.09);
    }
    bauble(k, x + Math.cos(a + Math.PI / 8) * 2.0, 3.0 + (i % 2) * 0.35, z + Math.sin(a + Math.PI / 8) * 2.0, 0.2, [RED, GOLD, 0x2a6ad8, 0xe8e8f0][i % 4], i % 2 === 0);
  }
  // a ring of poinsettias round the base
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const px = x + Math.cos(a) * 4.15;
    const pz = z + Math.sin(a) * 4.15;
    k.add(new THREE.SphereGeometry(0.28, 8, 6), vcMat(0.8), GREEN, px, 0.25, pz);
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      k.add(new THREE.SphereGeometry(0.15, 6, 5), vcMat(0.7), i % 4 === 3 ? WHITE : RED, px + Math.cos(pa) * 0.2, 0.5, pz + Math.sin(pa) * 0.2);
    }
  }
}

function candyCane(k: Kit, x: number, z: number, h: number, ry: number): void {
  const n = 8;
  for (let i = 0; i < n; i++) k.cyl(vcMat(0.4), i % 2 ? WHITE : RED, x, ((i + 0.5) * h) / n, z, 0.1, 0.1, h / n + 0.005, 8);
  // the hook: a half ring curling over the top, in the direction ry
  const dx = Math.cos(ry);
  const dz = -Math.sin(ry);
  for (let i = 0; i < 8; i++) {
    const a = (i / 7) * Math.PI;
    const o = (1 - Math.cos(a)) * 0.3;
    k.add(new THREE.SphereGeometry(0.105, 7, 5), vcMat(0.4), i % 2 ? WHITE : RED, x + dx * o, h + Math.sin(a) * 0.3, z + dz * o);
  }
}

function snowman(k: Kit, x: number, z: number, ry: number): void {
  const snow = vcMat(0.9);
  k.add(new THREE.SphereGeometry(0.62, 14, 10), snow, WHITE, x, 0.6, z);
  k.add(new THREE.SphereGeometry(0.45, 14, 10), snow, WHITE, x, 1.5, z);
  k.add(new THREE.SphereGeometry(0.32, 12, 10), snow, WHITE, x, 2.1, z);
  const fx = Math.sin(ry);
  const fz = Math.cos(ry);
  k.add(new THREE.ConeGeometry(0.06, 0.4, 6).rotateX(Math.PI / 2), vcMat(0.6), 0xe8782a, x + fx * 0.4, 2.08, z + fz * 0.4, ry);
  for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.04, 6, 5), vcMat(0.5), 0x101010, x + fx * 0.29 - fz * s * 0.1, 2.17, z + fz * 0.29 + fx * s * 0.1);
  k.cyl(vcMat(0.5), 0x141414, x, 2.5, z, 0.2, 0.2, 0.36, 12);
  k.cyl(vcMat(0.5), 0x141414, x, 2.33, z, 0.36, 0.36, 0.04, 12);
  k.add(new THREE.TorusGeometry(0.3, 0.07, 6, 14), vcMat(0.8), RED, x, 1.8, z, 0, Math.PI / 2);
  for (const s of [-1, 1]) k.cyl(vcMat(0.9), 0x5a3a1a, x + s * 0.6, 1.55, z, 0.025, 0.025, 0.8, 5, 0, 0, s * 1.0);
}

function present(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, color: number, ry = 0): void {
  k.box(vcMat(0.5), color, x, y + h / 2, z, w, h, d, ry);
  k.box(vcMat(0.3, 0.7), GOLD, x, y + h / 2, z, w + 0.02, h + 0.02, d * 0.16, ry);
  k.box(vcMat(0.3, 0.7), GOLD, x, y + h / 2, z, w * 0.16, h + 0.02, d + 0.02, ry);
  k.add(new THREE.TorusGeometry(Math.min(w, d) * 0.14, 0.03, 4, 8), vcMat(0.3, 0.7), GOLD, x, y + h + 0.06, z, ry, Math.PI / 2);
}

function lampPost(k: Kit, x: number, z: number): void {
  k.cyl(vcMat(0.4, 0.5), 0x1a1c1a, x, 0.25, z, 0.22, 0.28, 0.5, 8);
  k.cyl(vcMat(0.4, 0.5), 0x1a1c1a, x, 1.9, z, 0.05, 0.07, 3.0, 8);
  k.add(new THREE.SphereGeometry(0.26, 10, 8), glowMat(), 0xffe6b0, x, 3.55, z);
  k.cyl(vcMat(0.4, 0.5), 0x1a1c1a, x, 3.85, z, 0.04, 0.3, 0.2, 8);
  k.add(new THREE.TorusGeometry(0.38, 0.09, 6, 14), vcMat(0.85), GREEN, x, 2.5, z, 0, Math.PI / 2);
  bow(k, x, 2.5, z + 0.05, 0.4, 0);
}

function bench(k: Kit, x: number, z: number, rot: number): void {
  k.at(x, 0, z, rot, () => {
    k.box(vcMat(0.7), 0x1f4a2a, 0, 0.45, 0, 1.9, 0.07, 0.5);
    k.box(vcMat(0.7), 0x1f4a2a, 0, 0.9, -0.22, 1.9, 0.5, 0.06);
    for (const sx of [-0.85, 0.85]) k.box(vcMat(0.4, 0.6), 0x1a1c1a, sx, 0.22, 0, 0.08, 0.45, 0.5);
  });
}

// ---------------------------------------------------------------- the build
export function buildConservatoryWalkIn(b: WorldBuilder): void {
  const gate = gateOf(X0, X1, Z0, Z1, WALL_H, [
    { side: 'west', at: 91, width: 6 },
    { side: 'south', at: -83, width: 4 },
    { side: 'east', at: 82, width: 6 },
  ]);
  usableGate(gate);
  const serif = 'Georgia, "Times New Roman", serif';
  const sheet = new SignSheet([1536, 1536]);
  const sTitle = sheet.text(900, 200, 'POSTCARDS FROM CHRISTMAS', '#fff2d0', '#0f3a22', serif, 'Bellagio Conservatory & Botanical Gardens • Nov 13 – Jan 2', '#d8b050');
  const sCards = [0, 1, 2, 3].map((i) => sheet.add(640, 420, (ctx, w, h) => paintPostcard(ctx, w, h, i)));
  const sWay = sheet.text(512, 130, 'LOBBY  •  CASINO', '#f2e6c8', '#0f3a22', serif, 'Fiori di Como', '#d8b050');
  const sDr = sheet.text(512, 130, 'BELLAGIO DR  •  VIA BELLAGIO', '#f2e6c8', '#0f3a22', serif, 'Shopping • Gallery of Fine Art', '#d8b050');

  b.zone('Gazebo • Conservatory', GX - 4.2, GX + 4.2, GZ - 4.2, GZ + 4.2);

  // colliders: gazebo posts, beds, presents, lamp posts, benches
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = GX + Math.cos(a) * 3.2;
    const pz = GZ + Math.sin(a) * 3.2;
    b.collider(px - 0.18, px + 0.18, pz - 0.18, pz + 0.18, 0, 4, true);
  }
  const BEDS: Array<[number, number, number, number]> = [
    [-111.4, -100.6, 70.4, 73.4],
    [-91.2, -81.4, 70.4, 73.4],
    [-111.4, -108.4, 75, 87],
    [-82.8, -80.6, 67, 76],
    [-111.4, -106.5, 95.2, 97.4],
  ];
  for (const [x0, x1, z0, z1] of BEDS) b.collider(x0, x1, z0, z1, 0, 0.7, true);
  for (const [x, z] of [[-92.6, 80.4], [-92.6, 84], [-94, 90]]) b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, 1.2, true);
  for (const [x, z] of [[-83.4, 94], [-101.2, 92.4], [-103, 76.4], [-91.5, 76.4], [-86.5, 72]]) b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 3.8, true);
  for (const [x, z] of [[-98.2, 88.8], [-94.2, 88.8], [-98.6, 76.2], [-94.6, 76.2]]) b.collider(x - 0.95, x + 0.95, z - 0.3, z + 0.3, 0, 0.5, true);
  b.crowd.tourists.push(
    { pts: [[-110, 91], [-100, 91], [-96, 87], [-90, 87], [-83, 94], [-83, 97]], prop: 'camera' },
    { pts: [[-84, 80], [-84, 70], [-95, 75], [-108, 79], [-108, 90]], prop: 'camera' },
  );

  lazyInterior(b, 'interior:conservatory-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    const rnd = prng(2612);
    const cx = (X0 + X1) / 2;
    const cz = (Z0 + Z1) / 2;

    // ---- the floor: limestone, with a darker path round the gazebo
    floorRect(k, mapLit(limestone(), 0.55), X0 + 0.5, X1 - 0.5, Z0 + 0.5, Z1 - 0.5, 0.037, 4);
    k.cyl(vcMat(0.9), 0xb8a47c, GX, 0.04, GZ, 5.6, 5.6, 0.02, 40);
    k.cyl(vcMat(0.9), 0xc8b88c, GX, 0.05, GZ, 4.6, 4.6, 0.02, 40);

    // ---- the greenhouse ribs under the glass roof, a white steel grid every 4 m with a gold cap
    for (let x = X0 + 4; x < X1; x += 4) k.box(vcMat(0.5, 0.4), 0xf2f0ea, x, ROOF - 0.12, cz, 0.16, 0.22, Z1 - Z0 - 1);
    for (let z = Z0 + 4; z < Z1; z += 4) k.box(vcMat(0.5, 0.4), 0xf2f0ea, cx, ROOF - 0.12, z, X1 - X0 - 1, 0.18, 0.14);
    // ---- walls: a green wainscot with a gold rail, in segments round the doorways
    const wains = (x: number, z: number, w: number, d: number) => {
      k.box(vcMat(0.7), 0x14442a, x, 0.7, z, w, 1.4, d);
      k.box(vcMat(0.3, 0.7), GOLD, x, 1.43, z, w + (w > d ? 0 : 0.06), 0.06, d + (w > d ? 0.06 : 0));
    };
    wains(cx, Z0 + 0.56, X1 - X0 - 1.2, 0.08);
    wains(-98.5, Z1 - 0.56, 26, 0.08);
    wains(-80.6, Z1 - 0.56, 1.1, 0.08);
    wains(X0 + 0.56, 77, 0.08, 22);
    wains(X0 + 0.56, 96, 0.08, 4);
    wains(X1 - 0.56, 72.5, 0.08, 12);
    wains(X1 - 0.56, 91.5, 0.08, 12);

    // ---- the gazebo
    gazebo(k, GX, GZ);
    // a round table of presents and a snowy pair of chairs inside
    k.cyl(vcMat(0.6), 0x6a1a22, GX, 0.5, GZ, 0.8, 0.8, 0.12, 14);
    k.cyl(vcMat(0.5), 0x3a2a1c, GX, 0.25, GZ, 0.1, 0.1, 0.5, 6);
    present(k, GX - 0.2, 0.56, GZ + 0.1, 0.5, 0.4, 0.5, RED);
    present(k, GX + 0.3, 0.56, GZ - 0.2, 0.36, 0.3, 0.36, 0x2a6ad8);

    // ---- poinsettia beds
    const tex = flowerTex(['#d8182a', '#e83a4a', '#ffffff', '#f4a0b0'], '#1f5a30', 8);
    for (const [x0, x1, z0, z1] of BEDS) flowerBed(k, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, tex, 0xece2cc, 0.5);
    // a drift of snow along each bed and a few pines in them
    for (const [x0, x1, z0, z1] of BEDS) {
      const n = Math.max(2, Math.round(((x1 - x0) * (z1 - z0)) / 7));
      for (let i = 0; i < n; i++) {
        const sx = x0 + 0.4 + rnd() * (x1 - x0 - 0.8);
        const sz = z0 + 0.4 + rnd() * (z1 - z0 - 0.8);
        const s = new THREE.SphereGeometry(0.28 + rnd() * 0.2, 8, 6);
        s.scale(1.4, 0.45, 1.2);
        k.add(s, vcMat(0.9), WHITE, sx, 0.72, sz);
      }
    }

    // ---- giant glass ornaments hung from the roof
    const cols = [RED, GOLD, 0x2a6ad8, 0xe8e8f0, 0x2aa86a, 0xc82ab8];
    for (let i = 0; i < 26; i++) {
      const x = X0 + 3 + rnd() * (X1 - X0 - 6);
      const z = Z0 + 3 + rnd() * (Z1 - Z0 - 6);
      if (Math.hypot(x - GX, z - GZ) < 4.4) continue;
      bauble(k, x, 5.6 + rnd() * 2.2, z, 0.34 + rnd() * 0.42, cols[i % cols.length], i % 3 === 0);
    }
    // ---- light strings across the roof (warm white, with the odd red and green) and garland swags on the walls
    for (const z of [70, 78, 86, 94]) {
      for (let x = X0 + 1; x < X1; x += 0.9) {
        const sag = Math.sin(((x - X0) / (X1 - X0)) * Math.PI * 6) * 0.35 + 0.35;
        const c = Math.floor(x * 2 + z) % 9;
        k.box(glowMat(), c === 0 ? 0xff5a4a : c === 4 ? 0x7aff9a : 0xffe2a0, x, ROOF - 0.35 - sag, z, 0.1, 0.1, 0.1);
      }
    }
    const swag = (x0: number, z0: number, x1: number, z1: number, y: number, n: number) => {
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const sag = Math.sin(t * Math.PI) * 0.7;
        const px = x0 + (x1 - x0) * t;
        const pz = z0 + (z1 - z0) * t;
        k.add(new THREE.IcosahedronGeometry(0.24, 0), vcMat(0.85), i % 2 ? GREEN : 0x2a7040, px, y - sag, pz);
        if (i % 3 === 1) k.add(new THREE.SphereGeometry(0.06, 5, 4), glowMat(), 0xffe2a0, px, y - sag + 0.16, pz);
      }
    };
    for (let x = X0 + 2; x < X1 - 8; x += 4.4) {
      swag(x, Z0 + 0.7, x + 4.4, Z0 + 0.7, 6.9, 8);
      bow(k, x, 6.9, Z0 + 0.72, 0.5, 0);
    }
    for (let x = X0 + 2; x < X1 - 8; x += 4.4) {
      swag(x, Z1 - 0.7, x + 4.4, Z1 - 0.7, 6.9, 8);
      bow(k, x, 6.9, Z1 - 0.72, 0.5, Math.PI);
    }
    for (const wx of [-111.3, -80.7]) {
      const ry = wx < -100 ? Math.PI / 2 : -Math.PI / 2;
      for (let z = Z0 + 2; z < Z1 - 6; z += 4.4) {
        if (wx < -100 && z + 4.4 > 87.5 && z < 94.5) continue; // the lobby door's sign
        swag(wx, z, wx, z + 4.4, 6.9, 8);
        bow(k, wx, 6.9, z, 0.5, ry);
      }
    }
    // wreaths on the north and south walls
    for (const x of [-107, -87]) wreath(k, x, 4.9, Z0 + 0.6, 1.1, 0);
    for (const x of [-105, -91]) wreath(k, x, 4.9, Z1 - 0.6, 1.1, Math.PI);

    // ---- the title over the bear's bed, the postcards in gilt frames, wayfinding over the doors
    k.box(vcMat(0.5), 0x0b2a18, cx, 7.9, Z0 + 0.55, 10.2, 2.3, 0.1);
    k.box(vcMat(0.3, 0.7), GOLD, cx, 7.9, Z0 + 0.62, 10.3, 2.4, 0.04);
    sheet.quad(k, sTitle, cx, 7.9, Z0 + 0.66, 10.0, 2.2, 0);
    const card = (i: number, x: number, z: number, ry: number) => {
      k.at(x, 4.3, z, ry, () => {
        k.box(vcMat(0.3, 0.7), GOLD, 0, 0, 0.03, 3.5, 2.4, 0.08);
        k.box(vcMat(0.6), 0x1a1a1a, 0, 0, 0.07, 3.3, 2.2, 0.04);
        sheet.quad(k, sCards[i], 0, 0, 0.1, 3.2, 2.1, 0);
      });
    };
    card(0, -97, Z0 + 0.56, 0);
    card(1, -84, Z0 + 0.56, 0);
    card(2, -109, Z1 - 0.56, Math.PI);
    card(3, -88, Z1 - 0.56, Math.PI);
    k.box(vcMat(0.5), 0x0b2a18, X0 + 0.6, 6.3, 91, 0.1, 0.9, 4.6);
    sheet.quad(k, sWay, X0 + 0.68, 6.3, 91, 4.4, 0.85, Math.PI / 2);
    k.box(vcMat(0.5), 0x0b2a18, -83, 6.5, Z1 - 0.6, 4.6, 0.9, 0.1);
    sheet.quad(k, sDr, -83, 6.5, Z1 - 0.68, 4.4, 0.85, Math.PI);

    // ---- candy canes by the paths, two snowmen, presents round the tree, benches and lamp posts
    for (const [x, z, ry] of [[-84.6, 91, 0], [-81.6, 91, Math.PI], [-84.6, 74.6, 0.4], [-81.4, 79, 2.6], [-110.6, 80, 0.3], [-110.6, 83, 0.3], [-103, 69, 0], [-92, 69, 0]] as Array<[number, number, number]>) candyCane(k, x, z, 2.2, ry);
    snowman(k, -86.5, 72, Math.PI / 2);
    snowman(k, -101.2, 92.4, Math.PI * 0.8);
    present(k, -92.6, 0, 80.4, 1.0, 0.7, 0.9, RED, 0.2);
    present(k, -92.6, 0.7, 80.4, 0.6, 0.45, 0.55, 0x2a6ad8, -0.2);
    present(k, -92.6, 0, 84, 0.9, 0.9, 0.9, 0x1f6a3a, -0.1);
    present(k, -92.6, 0.9, 84, 0.55, 0.4, 0.5, GOLD, 0.3);
    present(k, -94, 0, 90, 1.0, 0.6, 0.8, 0xc82ab8);
    for (const [x, z] of [[-83.4, 94], [-103, 76.4], [-91.5, 76.4]]) lampPost(k, x, z);
    ([[-98.2, 88.8, Math.PI], [-94.2, 88.8, Math.PI], [-98.6, 76.2, 0], [-94.6, 76.2, 0]] as Array<[number, number, number]>).forEach(([x, z, r], i) => {
      bench(k, x, z, r);
      if (i !== 1) ppl.seated.push({ x, y: 0.3, z, rot: r, shirt: GUEST_SHIRTS[(i * 4 + 2) % GUEST_SHIRTS.length] });
      else b.seat({ kind: 'bench', x, y: 0, z, h: 0.49, yaw: r }); // the empty one
    });

    // ---- visitors: phones up by the tree and the gazebo, a couple by the train and the beds
    const spots: Array<[number, number, number]> = [
      [-90.5, 86.5, 0.6], [-88.6, 77.4, 2.5], [-94, 85.2, -2.2], [-101.6, 78.6, 1.8], [-100.4, 85, 1.4], [-104.2, 90.4, 0.2], [-107.6, 82, 1.57],
      [-86, 88, 3.3], [-97, 91.5, 3.1], [-91.5, 72.4, 2.8], [-101.2, 75, 0.4], [-83.6, 85, -1.6], [-96.5, 79.6, 0], [-95.6, 85, 3.1],
    ];
    spots.forEach(([x, z, r], i) => ppl.standing.push({ x, z, rot: r, shirt: i % 4 === 0 ? RED : GUEST_SHIRTS[(i * 3 + 1) % GUEST_SHIRTS.length] }));
    ppl.standing.push({ x: -86.6, z: 96.4, rot: Math.PI * 0.75, shirt: 0x14442a, vest: 0xd8b050 });

    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });
}
