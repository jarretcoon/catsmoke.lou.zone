import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { cobraLight, lightPool } from './backOfHouse';
import { FrontCluster } from './frontKit';
import { glowMat, vcMat } from './interiorKit';
import { canvasTex } from './themedKit';

/*
 * The back of the south end after dark:
 *  - Tropicana Ave had no street lights at all east of the Strip (the road was pitch black past the MGM Grand
 *    and the ballpark hoardings). It gets cobra-head lights down both kerbs with a warm pool under each.
 *  - Frank Sinatra Dr behind the resorts only had the lights; the places along it had no names. Lit wayfinding
 *    signs now say who is behind the wall (Bellagio, the Cosmopolitan, New York-New York) and the Park MGM / NYNY
 *    garage wears its name on the street side.
 */

const TROP_Z = 442.7;
const ROAD_HALF = 10;

// ------------------------------------------------------------------ street lights on Tropicana Ave and Flamingo Rd
/** Cobra-head lights down both kerbs of an east-west cross street, staggered, with a warm pool under each. */
function crossStreetLights(b: WorldBuilder, roadZ: number, north: number[], south: number[]): void {
  const put = (x: number, side: 1 | -1): void => {
    const z = roadZ + side * (ROAD_HALF + 1.2);
    const l = cobraLight(b);
    l.position.set(x, 0, z);
    l.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2; // the arm reaches over the road
    b.add(l);
    b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 9, true);
    lightPool(b, x, z - side * 3, 13);
  };
  for (const x of north) put(x, -1);
  for (const x of south) put(x, 1);
}

function tropicanaLights(b: WorldBuilder): void {
  // north kerb (MGM Grand side) and south kerb (ballpark site / Excalibur side)
  crossStreetLights(b, TROP_Z, [-104, -78, -46, 38, 70, 102, 134, 166, 192], [-92, -62, 54, 86, 118, 150, 180]);
}

function flamingoLights(b: WorldBuilder): void {
  // east of the Strip, then west of it between Caesars and the Bellagio's north edge (x -40..-136, kept clear of the
  // Strip crossing and of the I-15 deck beyond x -150, which belongs to the flat-bridge work)
  crossStreetLights(b, 0, [40, 72, 104, 136, 168, 198, -44, -76, -108, -140], [56, 88, 120, 152, 184, -60, -92, -124]);
}

// ------------------------------------------------------------------ Frank Sinatra Dr wayfinding
interface Board {
  /** Centre of the panel (world) and which way it faces along x (-1 = faces the road to the west). */
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  cw: number;
  ch: number;
  title: string;
  sub: string;
  accent: string;
  top: string;
  bottom: string;
  /** Freestanding on two posts (true) or hung on a wall (false). */
  posts: boolean;
}

const BOARDS: Board[] = [
  { x: -159.3, y: 2.35, z: 40, w: 3.6, h: 1.5, cw: 768, ch: 320, title: 'BELLAGIO', sub: 'EMPLOYEE PARKING • DELIVERIES', accent: '#e8c070', top: '#2a1c12', bottom: '#120a06', posts: true },
  { x: -159.3, y: 2.35, z: 116, w: 3.6, h: 1.5, cw: 768, ch: 320, title: 'THE COSMOPOLITAN', sub: 'SELF-PARK • EMPLOYEE LOT', accent: '#ff5aa0', top: '#1a1020', bottom: '#09050f', posts: true },
  { x: -158.3, y: 4.9, z: 329, w: 20, h: 2.1, cw: 1536, ch: 160, title: 'PARK MGM  •  NEW YORK-NEW YORK  SELF-PARK', sub: 'LEVELS 1-4  •  ARENA AND THE PARK', accent: '#e8c070', top: '#14171c', bottom: '#0a0c10', posts: false },
];

function paint(d: Board): (ctx: CanvasRenderingContext2D, w: number, h: number) => void {
  return (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, d.top);
    g.addColorStop(1, d.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = Math.max(4, h * 0.03);
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const wide = w / h > 4;
    const sans = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
    const serif = 'Georgia, "Times New Roman", serif';
    let ts = wide ? h * 0.46 : h * 0.34;
    const face = wide ? sans : serif;
    ctx.font = `700 ${ts}px ${face}`;
    while (ctx.measureText(d.title).width > w - 70 && ts > 20) {
      ts -= 2;
      ctx.font = `700 ${ts}px ${face}`;
    }
    ctx.fillStyle = '#f6f1e6';
    ctx.fillText(d.title, w / 2, wide ? h * 0.36 : h * 0.4, w - 56);
    ctx.fillStyle = d.accent;
    ctx.fillRect(w * 0.12, h * (wide ? 0.62 : 0.62), w * 0.76, Math.max(3, h * 0.012));
    let ss = wide ? h * 0.2 : h * 0.12;
    ctx.font = `600 ${ss}px ${sans}`;
    while (ctx.measureText(d.sub).width > w - 80 && ss > 12) {
      ss -= 1;
      ctx.font = `600 ${ss}px ${sans}`;
    }
    ctx.fillStyle = '#b9c2cf';
    ctx.fillText(d.sub, w / 2, h * (wide ? 0.8 : 0.79), w - 70);
  };
}

function wayfinding(b: WorldBuilder): void {
  const black = vcMat(0.7);
  const steel = vcMat(0.45, 0.5);
  for (const d of BOARDS) {
    const c = new FrontCluster(d.x, d.z, 110);
    const k = c.k;
    if (d.posts) {
      for (const dz of [-d.w / 2 + 0.3, d.w / 2 - 0.3]) k.box(steel, 0x30343c, d.x - 0.1, d.y / 2 - 0.2, d.z + dz, 0.14, d.y + 0.2, 0.14);
      k.box(black, 0x101216, d.x, d.y, d.z, 0.2, d.h + 0.16, d.w + 0.16);
      k.box(glowMat(), 0xffe6b0, d.x - 0.08, d.y + d.h / 2 + 0.11, d.z, 0.05, 0.04, d.w + 0.16);
      b.collider(d.x - 0.2, d.x + 0.2, d.z - d.w / 2, d.z + d.w / 2, 0, d.y + d.h / 2, true);
    } else {
      k.box(black, 0x101216, d.x + 0.06, d.y, d.z, 0.16, d.h + 0.14, d.w + 0.14);
      k.box(glowMat(), 0xffe6b0, d.x - 0.04, d.y + d.h / 2 + 0.09, d.z, 0.05, 0.04, d.w + 0.14);
    }
    c.flush(b);
    const map = canvasTex(d.cw, d.ch, paint(d));
    const m = b.nightGlow(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.5 }), 0.22, 1.0);
    const g = new THREE.PlaneGeometry(d.w, d.h);
    g.rotateY(-Math.PI / 2); // faces -x, toward the road
    g.translate(d.x - (d.posts ? 0.105 : 0.04), d.y, d.z);
    b.add(new THREE.Mesh(g, m));
  }
}

export function buildMidStripBack(b: WorldBuilder): void {
  tropicanaLights(b);
  flamingoLights(b);
  wayfinding(b);
}
