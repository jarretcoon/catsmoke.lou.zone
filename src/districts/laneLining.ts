// The inside of a way through a building (laneOpenings.ts): painted concrete with a guard rail's scuffs, conduit and a light every 26 ft, under a
// beamed ceiling with its lamps. One picture and what glows in it, 26 ft (8 m) of the way long: the wall in the upper half, the ceiling in the lower.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { keptCanvas, sharedPicture } from '../world/sharedPicture.ts';

/** Metres of the way one picture covers. */
export const LINING_M = 8;
const W = 512;
const H = 256;
const HALF = H / 2;
/** A hair inside each half, so the wall never shows a line of the ceiling. */
const EDGE = 1.5 / H;
/** Up the picture for a height on the wall (0..1 of the headroom), and across the ceiling (0..1). */
export const wallV = (t: number): number => 0.5 + EDGE + t * (0.5 - 2 * EDGE);
export const ceilingV = (t: number): number => EDGE + t * (0.5 - 2 * EDGE);

type G = CanvasRenderingContext2D;

const chance = (i: number): number => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

function paint(g: G): void {
  const box = (color: string, x: number, y: number, w: number, h: number): void => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  // the wall: pale paint over a darker foot, panel joints, the marks bumpers leave, the pipe along the top
  box('#b9b6ae', 0, 0, W, HALF);
  for (let i = 0; i < 90; i++) box(chance(i) < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(60,54,46,0.05)', chance(i + 200) * W, chance(i + 400) * HALF, 10 + chance(i + 600) * 70, 2 + chance(i + 800) * 12);
  box('#5d6066', 0, 94, W, 34);
  box('#d8a722', 0, 89, W, 5);
  for (let x = 0; x < W; x += 128) box('rgba(40,38,34,0.4)', x, 0, 2, HALF);
  for (let i = 0; i < 26; i++) box(`rgba(${chance(i) < 0.6 ? '25,25,28' : '225,222,214'},${0.12 + chance(i + 31) * 0.2})`, chance(i + 61) * W, 96 + chance(i + 91) * 20, 14 + chance(i + 121) * 60, 1 + chance(i + 151) * 2);
  box('rgba(30,28,26,0.35)', 0, 122, W, 6);
  box('#8d9094', 0, 12, W, 4);
  box('rgba(0,0,0,0.25)', 0, 16, W, 2);
  for (let x = 40; x < W; x += 96) box('#6f7276', x, 9, 6, 10);
  // the wall's lamp, in its cage
  box('#3c3e42', 246, 24, 20, 12);
  box('#fff6de', 249, 26, 14, 8);
  // the ceiling: concrete between beams, a sprinkler pipe, a long lamp in the middle
  box('#8f8b83', 0, HALF, W, HALF);
  for (let i = 0; i < 60; i++) box(chance(i + 7) < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(40,36,30,0.07)', chance(i + 207) * W, HALF + chance(i + 407) * HALF, 8 + chance(i + 607) * 60, 3 + chance(i + 807) * 14);
  for (const x of [0, 256]) {
    box('#76726b', x, HALF, 30, HALF);
    box('rgba(0,0,0,0.3)', x + 30, HALF, 4, HALF);
  }
  box('#a8322a', 0, HALF + 28, W, 3);
  box('rgba(0,0,0,0.25)', 0, HALF + 31, W, 2);
  box('#4a4c50', 338, HALF + 56, 100, 16);
  box('#fffaf0', 342, HALF + 59, 92, 10);
}

function glow(g: G): void {
  g.fillStyle = '#000000';
  g.fillRect(0, 0, W, H);
  const pool = (x: number, y: number, r: number, squash: number, top: number, color: string): void => {
    g.save();
    g.beginPath();
    g.rect(0, top, W, HALF);
    g.clip();
    for (const dx of [-W, 0, W]) {
      g.save();
      g.translate(x + dx, y);
      g.scale(1, squash);
      const f = g.createRadialGradient(0, 0, 4, 0, 0, r);
      f.addColorStop(0, color);
      f.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = f;
      g.fillRect(-r, -r, 2 * r, 2 * r);
      g.restore();
    }
    g.restore();
  };
  // what the lamps throw on the wall and the ceiling
  pool(256, 34, 190, 0.62, 0, 'rgba(150,128,92,1)');
  pool(388, HALF + 64, 230, 0.55, HALF, 'rgba(120,112,98,1)');
  g.fillStyle = '#fff2d0';
  g.fillRect(249, 26, 14, 8);
  g.fillStyle = '#fff8ea';
  g.fillRect(342, HALF + 59, 92, 10);
}

export function liningMaterial(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const sheet = (name: string, draw: (g: G) => void): THREE.CanvasTexture => sharedPicture(b.res, name, () => {
    const c = keptCanvas(W, H);
    draw(c.getContext('2d') as G);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  });
  return b.res.material(new THREE.MeshStandardMaterial({ map: sheet('lane lining', paint), emissiveMap: sheet('lane lining lit', glow), emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.9, side: THREE.DoubleSide }));
}
