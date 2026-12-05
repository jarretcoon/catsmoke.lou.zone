import * as THREE from 'three';
import { looksUsable } from './usable';
import type { WorldBuilder } from './builder';
import { lifeSpots } from './lifeSpots';
import { Kit, vcMat } from './interiorKit';
import { FrontCluster2, glowText, sg, sgPaint, text, type NFront } from './northFront';
import { mesh, neonSign } from './props';
import { canvasTex } from './themedKit';
import './tiVillageCatalogs';

/*
 * Treasure Island's village front (north-a). The Caribbean houses on the casino wall (tiFront.ts, x −73) are a
 * painted backdrop; their ground floor now carries the shops a person standing on the terrace meets, north →
 * south: Señor Frog's, the Mystère box office, the casino door (left clear), Gilley's Saloon, the plank bridge's
 * landing (left clear), the Sirens' Cove Margarita Bar, Starbucks, the Jolly Roger Margarita Bar and a CVS.
 * Also here: the second Starbucks (a kiosk on the Strip boardwalk), Jolly Roger flags and cannons on the two
 * ships, and the Sirens' Cove plaque — the pirate show ended in 2013 and the ships stayed.
 */

const HALF_PI = Math.PI / 2;

const SIGN = {
  frog: sgPaint('tv:frogs', 640, 160, (ctx, w, h) => {
    ctx.fillStyle = '#e8801a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1e8a3a';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    // the mascot: a green frog in a sombrero, eyes on top
    const cx = 92;
    const cy = h * 0.62;
    ctx.fillStyle = '#e8c06a';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 46, 70, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy - 58, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d0262a';
    ctx.fillRect(cx - 30, cy - 50, 60, 6);
    ctx.fillStyle = '#4ac04a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const dx of [-26, 26]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 30, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 28, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#14501e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 26, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
    glowText(ctx, 'SEÑOR FROG’S', w * 0.62, h * 0.4, 'block', h * 0.4, w * 0.62, '#fff2a0', '#6a2a00');
    text(ctx, 'TREASURE ISLAND • LAS VEGAS', w * 0.62, h * 0.8, 'block', h * 0.14, w * 0.6, '#1c5a2a');
  }),
  mystere: sg('tv:mystere', 'MYSTÈRE', { sub: 'CIRQUE DU SOLEIL • BOX OFFICE', style: 'deco', fg: '#ffe08a', bg: '#0a1f4a', look: 'panel', border: '#ffe08a', w: 512, h: 128 }),
  gilleys: sg('tv:gilleys', 'GILLEY’S', { sub: 'SALOON • DANCE HALL • BBQ', style: 'slab', fg: '#f8e6b0', bg: '#4a1a10', look: 'panel', border: '#e8a030', w: 512, h: 128 }),
  marg1: sg('tv:marg-sirens', 'SIRENS’ COVE', { sub: 'MARGARITA BAR', style: 'script', fg: '#e8fff0', bg: '#0b6a6a', look: 'neon', border: '#58e8d8', w: 512, h: 128 }),
  marg2: sg('tv:marg-jolly', 'JOLLY ROGER', { sub: 'MARGARITA BAR', style: 'slab', fg: '#ffe8c0', bg: '#2a0e22', look: 'neon', border: '#ff5a8a', w: 512, h: 128 }),
  sbux: sg('tv:sbux', 'STARBUCKS', { sub: 'COFFEE', style: 'sans', fg: '#ffffff', bg: '#00704a', look: 'panel', border: '#ffffff', w: 512, h: 128 }),
  cvs: sgPaint('tv:cvs', 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#cc0000';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    // a simple heart, then the name
    const hx = 96;
    const hy = h * 0.52;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 30);
    ctx.bezierCurveTo(hx - 52, hy - 6, hx - 30, hy - 40, hx, hy - 16);
    ctx.bezierCurveTo(hx + 30, hy - 40, hx + 52, hy - 6, hx, hy + 30);
    ctx.fill();
    glowText(ctx, 'CVS', w * 0.52, h * 0.48, 'block', h * 0.52, w * 0.3, '#cc0000', '#ffb0b0');
    text(ctx, 'pharmacy', w * 0.8, h * 0.62, 'sans', h * 0.28, w * 0.28, '#cc0000');
  }),
};

// the shops hug the village front (x −73) and look east onto the terrace
const ROW = { face: 'E' as const, at: -72.85, d: 0.5, h: 5.2, groundH: 3.6, style: 'stucco' as const, noCollider: true };

const FRONTS: NFront[] = [
  { ...ROW, id: 'frogs', a0: -389, a1: -381.6, wall: 0xc8661a, trim: 0x1e8a3a, sign: SIGN.frog, signH: 1.25, win: 'bar', patio: 1.8, awning: 'awn:orange', shop: { kind: 'bar', catalog: 'tv-senor-frogs', label: 'Señor Frog’s', hint: 'yard-long margaritas on the terrace' }, pool: 0xffa860 },
  { ...ROW, id: 'mystere', a0: -381.3, a1: -377.0, wall: 0x0a1a3a, trim: 0xffe08a, sign: SIGN.mystere, signH: 0.95, win: 'lux', awning: 'awn:navy', shop: { kind: 'store', catalog: 'tv-mystere-office', label: 'Mystère Box Office', hint: 'tonight’s seats, Cirque du Soleil' }, pool: 0xc8d8ff },
  { ...ROW, id: 'gilleys', a0: -371.0, a1: -364.6, wall: 0x4a1a10, trim: 0xe8a030, sign: SIGN.gilleys, signH: 1.0, win: 'pub', awning: 'awn:brown', shop: { kind: 'bar', catalog: 'tv-gilleys', label: 'Gilley’s Saloon', hint: 'brisket, boots, a mechanical bull' }, pool: 0xffa060 },
  { ...ROW, id: 'marg-sirens', a0: -361.4, a1: -355.4, wall: 0x0b5a5a, trim: 0x58e8d8, sign: SIGN.marg1, signH: 1.0, win: 'bar', patio: 1.6, awning: 'awn:green', shop: { kind: 'bar', catalog: 'tv-margarita-sirens', label: 'Sirens’ Cove Margarita Bar', hint: 'frozen margaritas by the water' }, pool: 0x80f0e0 },
  { ...ROW, id: 'starbucks', a0: -355.4, a1: -350.4, wall: 0x0a4a34, trim: 0xffffff, sign: SIGN.sbux, signH: 0.95, win: 'cafe', awning: 'awn:green', shop: { kind: 'store', catalog: 'tv-starbucks', label: 'Starbucks (the village)', hint: 'a latte before the next ship' }, pool: 0xc8ffd8 },
  { ...ROW, id: 'marg-jolly', a0: -350.4, a1: -344.4, wall: 0x2a0e22, trim: 0xff5a8a, sign: SIGN.marg2, signH: 1.0, win: 'bar', patio: 1.6, awning: 'awn:pink', shop: { kind: 'bar', catalog: 'tv-margarita-jolly', label: 'Jolly Roger Margarita Bar', hint: 'pirate margaritas and rum runners' }, pool: 0xff80b0 },
  { ...ROW, id: 'cvs', a0: -344.1, a1: -339.2, wall: 0xf4f0ea, trim: 0xcc0000, sign: SIGN.cvs, signH: 0.95, win: 'pharmacy', awning: 'awn:red', shop: { kind: 'store', catalog: 'tv-cvs', label: 'CVS pharmacy', hint: 'water, sunscreen, chargers' }, pool: 0xffffff },
];

/** A black-and-white skull-and-crossbones, transparent around it. */
function skullTexture(): THREE.CanvasTexture {
  return canvasTex(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath();
    ctx.arc(64, 50, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(46, 62, 36, 28);
    ctx.fillStyle = '#0a0a0a';
    for (const dx of [-12, 12]) {
      ctx.beginPath();
      ctx.arc(64 + dx, 50, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(64, 58);
    ctx.lineTo(58, 70);
    ctx.lineTo(70, 70);
    ctx.fill();
    for (let x = 52; x <= 76; x += 8) ctx.fillRect(x, 78, 3, 10);
    ctx.strokeStyle = '#f4f0e6';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(22, 96);
    ctx.lineTo(106, 126);
    ctx.moveTo(106, 96);
    ctx.lineTo(22, 126);
    ctx.stroke();
  });
}

/** Jolly Roger flags at the ships' tallest masts and a row of cannons along their decks. */
function pirateDetails(b: WorldBuilder): void {
  const k = new Kit();
  const iron = vcMat(0.45, 0.6);
  const wood = vcMat(0.85);
  const skull = new THREE.MeshBasicMaterial({ map: skullTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false });
  for (const [sx, sz, facing] of [
    [-42, -348, 0],
    [-46, -380, Math.PI],
  ] as const) {
    const sgn = facing === 0 ? 1 : -1;
    // local → world (the ships turn by 0 or π about y)
    const wx = (lx: number) => sx + sgn * lx;
    const wz = (lz: number) => sz + sgn * lz;
    for (const lz of [-2.6, 0.2, 3.0]) {
      for (const side of [-1, 1]) {
        k.box(wood, 0x5a3a22, wx(side * 2.05), 3.22, wz(lz), 0.7, 0.34, 0.9);
        k.cyl(iron, 0x1c1c20, wx(side * 2.5), 3.45, wz(lz), 0.16, 0.24, 1.3, 10, 0, 0, HALF_PI);
        k.cyl(iron, 0x2a2a30, wx(side * 3.15), 3.45, wz(lz), 0.19, 0.19, 0.08, 10, 0, 0, HALF_PI);
      }
    }
    // barrels by the quarterdeck
    for (const lz of [-7.0, -5.4]) k.cyl(wood, 0x6a4424, wx(1.6), 3.5, wz(lz), 0.38, 0.38, 0.9, 10);
    for (const off of [-0.05, 0.05]) b.add(mesh(new THREE.PlaneGeometry(1.5, 1.5), skull, 0, 0, 0), wx(0), 3 + 18 + 0.6, wz(3 + off), 0);
  }
  for (const m of k.flush(b.root)) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
}

/** The second Starbucks: a green-roofed kiosk on the Strip boardwalk with a menu board (no bench: nothing here to sit on). */
function starbucksKiosk(b: WorldBuilder): void {
  const x = -23.2;
  const z = -389.4;
  const y = 0.5; // the boardwalk planks are a half-metre step up
  const k = new Kit();
  const white = vcMat(0.7);
  const green = vcMat(0.6);
  const dark = vcMat(0.5, 0.4);
  k.box(white, 0xf0efe8, x, y + 0.55, z, 1.5, 1.1, 3.0);
  k.box(dark, 0x2a2420, x, y + 1.14, z, 1.62, 0.08, 3.12);
  for (const dz of [-1.35, 1.35]) k.box(dark, 0x2a2a2e, x - 0.7, y + 1.6, z + dz, 0.07, 1.8, 0.07);
  k.box(green, 0x00704a, x - 0.05, y + 2.62, z, 2.0, 0.14, 3.4);
  k.box(green, 0x00583a, x - 0.05, y + 2.78, z, 2.0, 0.08, 3.4);
  for (const dz of [-1.5, 1.5]) k.box(dark, 0x2a2a2e, x + 0.7, y + 1.45, z + dz, 0.07, 2.9, 0.07);
  // a back counter with an espresso machine and a menu board facing the Strip
  k.box(dark, 0x34322e, x + 0.65, y + 1.1, z, 0.1, 1.6, 2.6);
  k.box(dark, 0xc8c8cc, x + 0.3, y + 1.35, z - 0.7, 0.5, 0.5, 0.6);
  for (const m of k.flush(b.root)) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  b.collider(x - 0.85, x + 0.85, z - 1.6, z + 1.6, y, y + 2.8, true);
  looksUsable('kiosk', x - 1.9, z); // the Starbucks kiosk, boardwalk side
  // the name on the awning's lip and on the Strip-facing board
  b.add(neonSign('STARBUCKS', '#00704a', '#ffffff', 2.8, 0.55, 'COFFEE • STRIP LEVEL', 0.08), x - 0.9, y + 2.2, z, -HALF_PI);
  b.add(neonSign('STARBUCKS', '#00704a', '#ffffff', 2.8, 0.55, undefined, 0.08), x + 0.9, y + 2.2, z, HALF_PI);
  b.shopSpots.push({ kind: 'store', catalog: 'tv-starbucks', position: new THREE.Vector3(x - 1.6, y, z), radius: 2.6, label: 'Starbucks (Strip level)' });
}

export function buildTiVillageFront(b: WorldBuilder): void {
  // the Mystère box office's line (crowdLife.ts): three people along the terrace in front of it, facing the window
  lifeSpots.showLines.push({ x: -71.2, y: 0, z: -379.15, yaw: -HALF_PI, dx: 0, dz: -1, n: 3 });
  const c = new FrontCluster2(-72, -364, 200);
  for (const s of FRONTS) c.add(b, s);
  c.flush(b);
  pirateDetails(b);
  starbucksKiosk(b);
  // roofline signs, big enough to read from the Strip across the cove
  const roof = (name: string, bg: string, fg: string, w: number, sub: string | undefined, z: number): void => {
    b.add(neonSign(name, bg, fg, w, 1.5, sub, 0.12), -72.5, 10.7, z, HALF_PI);
  };
  roof('SEÑOR FROG’S', '#1e8a3a', '#fff2a0', 7, 'TREASURE ISLAND', -385.3);
  roof('GILLEY’S', '#4a1a10', '#f8e6b0', 6.2, 'SALOON • BBQ', -367.8);
  roof('MARGARITA BAR', '#0b6a6a', '#e8fff0', 6.6, 'SIRENS’ COVE', -358.4);
  roof('MARGARITA BAR', '#2a0e22', '#ffe8c0', 6.6, 'JOLLY ROGER', -347.4);
  roof('CVS pharmacy', '#cc0000', '#ffffff', 5.0, undefined, -341.7);
  // Sirens' Cove plaque, low on the boardwalk's lagoon edge (the show ended in 2013; the ships stayed)
  b.add(neonSign('SIRENS’ COVE', '#2a1a10', '#e8c880', 3.0, 0.7, 'THE SHIPS STAY • 1993–2013', 0.08), -24.5, 1.6, -341, HALF_PI);
}
