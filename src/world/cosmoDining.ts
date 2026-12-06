import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { Kit, buildPeople, glowMat, vcMat } from './interiorKit';
import { looksUsable } from './usable';
import { fixtureSpot } from './walkinFixtures';
import './cosmoDiningCatalogs';

/*
 * The Cosmopolitan's restaurant host stand: inside the Strip doors, on the south side of the east foyer, against the pink-fin
 * wall. The restaurants named on the lit plates over the podium (midStripCosmo.ts) are on Levels 1 to 3, which the game does not
 * model; the stand lists them by level on a lit board and F opens their menus, one tab each (cosmoDiningCatalogs.ts).
 * Part of the casino's gated interior group (cosmoExtras.ts).
 */

const X = -25.7; // the stand's centre line (the wall panels are at x -24.92)
const Z = 187.2; // just south of the door frame (z 178..186)

const BOARD_W = 1.3;
const BOARD_H = 2.08;

/** (title, names) by level, as the real floors have them. */
const LEVELS: Array<[string, string[]]> = [
  ['LEVEL 1', ['THE HENRY', 'THE BARBERSHOP']],
  ['LEVEL 2', ['CHINA POBLANO', 'AMAYA', 'BLOCK 16']],
  ['LEVEL 3', ['SCARPETTA', 'JALEO', 'ZUMA', 'STK', 'BEAUTY & ESSEX']],
];

function boardTexture(): THREE.CanvasTexture {
  const w = 650;
  const h = 1040;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2a0e3a');
  g.addColorStop(1, '#0e0616');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c89a5a';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#c89a5a';
  ctx.font = '500 34px Georgia, serif';
  ctx.fillText('THE COSMOPOLITAN', w / 2, 74, w - 80);
  ctx.fillStyle = '#f6ecff';
  ctx.font = '600 62px Georgia, serif';
  ctx.fillText('RESTAURANT', w / 2, 142, w - 70);
  ctx.fillText('COLLECTION', w / 2, 208, w - 70);
  ctx.fillStyle = '#c89a5a';
  ctx.fillRect(w * 0.2, 252, w * 0.6, 3);
  let y = 300;
  for (const [title, names] of LEVELS) {
    ctx.fillStyle = '#ff7ad9';
    ctx.font = '700 28px "Segoe UI", Arial, sans-serif';
    ctx.fillText(title, w / 2, y, w - 80);
    y += 46;
    ctx.fillStyle = '#f2ece0';
    ctx.font = '500 38px Georgia, serif';
    for (const n of names) {
      ctx.fillText(n, w / 2, y, w - 80);
      y += 46;
    }
    y += 24;
  }
  ctx.fillStyle = '#9a86b0';
  ctx.font = '500 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('ASK THE HOST • 3708 S LAS VEGAS BLVD', w / 2, h - 46, w - 60);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildCosmoDining(b: WorldBuilder, group: THREE.Group): void {
  const k = new Kit();
  const wood = vcMat(0.55);
  const black = vcMat(0.8);
  const glow = glowMat();
  // the stand: a dark lectern with a brass top, the lit list standing behind it
  k.box(wood, 0x1c1424, X, 0.52, Z, 0.5, 1.04, 1.5);
  k.box(wood, 0xc89a5a, X, 1.06, Z, 0.56, 0.04, 1.56);
  k.box(glow, 0xffd9a8, X + 0.02, 1.14, Z - 0.5, 0.1, 0.1, 0.1); // a lamp on the lectern
  k.box(black, 0x0b0a10, -25.14, BOARD_H / 2 + 0.85, Z, 0.07, BOARD_H + 0.1, BOARD_W + 0.12);
  k.box(glow, 0xff7ad9, -25.2, BOARD_H + 0.9, Z, 0.05, 0.04, BOARD_W + 0.12); // lit cap
  k.add(new THREE.PlaneGeometry(BOARD_W, BOARD_H), new THREE.MeshBasicMaterial({ map: boardTexture() }), 0xffffff, -25.2, BOARD_H / 2 + 0.85, Z, -Math.PI / 2);
  k.flush(group);
  // the host beside the lectern (so the list stays readable), facing west into the foyer
  buildPeople(group, 'stand', [{ x: X + 0.2, z: Z + 1.15, rot: -Math.PI / 2, shirt: 0x141414, vest: 0x5a1a6a }]);
  b.collider(X - 0.3, X + 0.3, Z - 0.8, Z + 0.8, 0, 1.1, true);
  b.collider(-25.3, -25.0, Z - 0.7, Z + 0.7, 0, BOARD_H + 0.95, true);
  looksUsable('kiosk', X - 0.9, Z); // the host stand, foyer side
  fixtureSpot(b, { catalog: 'cosmo-dining', label: 'Cosmopolitan restaurant host', hint: 'The Henry, Scarpetta, Jaleo, Zuma, STK and the rest', x: X - 0.9, z: Z, radius: 2.8 });
}
