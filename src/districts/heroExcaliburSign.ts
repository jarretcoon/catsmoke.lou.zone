// The Excalibur marquee on the Boulevard: the name in white letters beside a sword, the show screen under it, and two little white turrets on top.
// It stands across the walk, so it reads from both directions of the road.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { lit, mesh, picture, slab, std } from './heroLuxorKit.ts';
import type { Ctx } from './heroLuxorKit.ts';
import { cone } from './heroExcaliburKit.ts';
import { ORIGIN } from './heroExcaliburPlan.ts';
import { led } from './ledBoards.ts';
import { SERIF, show } from './ledArt.ts';

const SIGN = { x: -55, z: 1792 } as const;
const FACE_W = 13;
const FACE_H = 18;

/** The largest of `px` that fits `text` into `width`. */
function fit(g: Ctx, text: string, px: number, width: number, font: string): void {
  let size = px;
  do {
    g.font = `bold ${size}px ${font}`;
    size -= 2;
  } while (g.measureText(text).width > width && size > 8);
}

function paintFace(g: Ctx): void {
  g.fillStyle = '#6e4638';
  g.fillRect(0, 0, 416, 576);
  // the sword behind the name: blade to the right, hilt and crossguard to the left
  g.fillStyle = '#c9a84a';
  g.fillRect(6, 56, 40, 14);
  g.fillRect(40, 30, 14, 66);
  g.fillStyle = '#b9c0c8';
  g.fillRect(54, 96, 350, 10);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fit(g, 'EXCALIBUR', 104, 392, '\'Arial Narrow\', Impact, sans-serif');
  g.lineWidth = 8;
  g.strokeStyle = '#2a1812';
  g.strokeText('EXCALIBUR', 210, 64);
  g.fillStyle = '#f7f4ea';
  g.fillText('EXCALIBUR', 210, 64);
  // the screen
  g.fillStyle = '#14100f';
  g.fillRect(24, 124, 368, 312);
  g.fillStyle = '#d9d2bd';
  g.fillRect(24, 456, 368, 92);
  g.fillStyle = '#3a2a20';
  fit(g, 'BREAKFAST \u00b7 LUNCH \u00b7 DINNER', 28, 340, 'Arial, sans-serif');
  g.fillText('BREAKFAST \u00b7 LUNCH \u00b7 DINNER', 208, 502);
}

/** What Excalibur's screens play. */
export const KINGS = [
  show({ bg: ['#8e1420', '#2a0509'], art: 'knight', ink: '#f2c75a', head: ['TOURNAMENT', 'OF KINGS'], sub: 'DINNER SHOW', color: '#ffd76a', font: SERIF, move: 'rays', change: 'doors' }),
  show({ bg: ['#1a4d8f', '#081730'], art: 'crown', ink: '#ffd23c', head: ['EXCALIBUR'], sub: 'HOTEL AND CASINO', font: SERIF, move: 'sparkle', change: 'wipe' }),
  show({ bg: ['#5a1a6b', '#12041c'], art: 'dancers', ink: '#ffb0d8', head: ['THUNDER FROM', 'DOWN UNDER'], move: 'flow', change: 'blinds' }),
];

export function* buildSign(b: DistrictBuilder): Generator<string> {
  const x = SIGN.x - ORIGIN.x;
  const z = SIGN.z - ORIGIN.z;
  const art = picture(b, 416, 576, paintFace, false);
  yield 'sign face';
  const face = lit(b, { map: art, emissiveMap: art, roughness: 0.5 }, 0.15, 0.95);
  const brick = std(b, { color: 0x8a5a48, roughness: 0.85 });
  const white = std(b, { color: 0xece8de, roughness: 0.8 });
  const gilt = std(b, { color: 0xd8a63a, roughness: 0.35, metalness: 0.8 });
  const flag = std(b, { color: 0xf4f1e6, roughness: 0.7, side: THREE.DoubleSide });
  const low = 7;
  // the screen moves: it hangs a hand's width proud of the painted face, in its dark frame
  const show4 = led(b, { w: 10.8, h: 9.2, px: 32, hold: 7, pages: KINGS });
  slab(b, x - FACE_W / 2, x + FACE_W / 2, low, low + FACE_H, z - 0.9, z + 0.9, brick);
  for (const s of [-1, 1]) {
    const f = mesh(b, new THREE.PlaneGeometry(FACE_W - 0.4, FACE_H - 0.4), face, x, low + FACE_H / 2, z + s * 0.93);
    if (s < 0) f.rotation.y = Math.PI;
    show4.face(x, low + FACE_H / 2 + 0.25, z + s * 1.02, s < 0 ? Math.PI : 0);
    // the piers under it, brick below and white above, each topped by a little turret with a flag
    const px = x + s * (FACE_W / 2 + 0.7);
    mesh(b, new THREE.CylinderGeometry(1.3, 1.45, 14, 14), brick, px, 7, z);
    mesh(b, new THREE.CylinderGeometry(1.15, 1.15, 13, 14), white, px, 20.5, z);
    mesh(b, new THREE.CylinderGeometry(1.7, 1.15, 1.2, 14), white, px, 27.4, z);
    cone(b, px, 28, z, 1.3, 3.2, white, gilt, 14);
    mesh(b, new THREE.PlaneGeometry(1.8, 0.9), flag, px + 0.9, 32.6, z);
    b.collider(px - 1.45, px + 1.45, z - 1.45, z + 1.45, 0, low, true);
  }
}
