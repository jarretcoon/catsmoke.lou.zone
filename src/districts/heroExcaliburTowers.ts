// Excalibur's two L-shaped hotel towers: white floors with small arched windows, a beige foot with little red roofs along it, battlements, and at each
// end of each L the castle bay with its blue cap and two red-coned turrets.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { lit, mesh, picture, std } from './heroLuxorKit.ts';
import type { Ctx } from './heroLuxorKit.ts';
import { finishWindow, weather } from './facadePaint.ts';
import { cone, lid, local, merlons, spark, walls } from './heroExcaliburKit.ts';
import type { Lights } from './heroExcaliburKit.ts';
import { ORIGIN, PODIUM_HEIGHT, TOWERS, TOWER_HEIGHT } from './heroExcaliburPlan.ts';

/** Where the tower's beige foot stops and the white floors begin. */
const FOOT = 18;
/** The four ends of the two L's, from the map: where the face is [x, z], and which way it looks. */
const ENDS = [
  { x: -240, z: 1687, dx: 1, dz: 0 },
  { x: -335, z: 1797, dx: 0, dz: 1 },
  { x: -262, z: 1859, dx: -1, dz: 0 },
  { x: -160, z: 1761.5, dx: 0, dz: -1 },
] as const;

/** An arched window, its foot at (x, y). */
function arched(g: Ctx, x: number, y: number, w: number, h: number): void {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y - h + w / 2);
  g.arc(x + w / 2, y - h + w / 2, w / 2, Math.PI, 0);
  g.lineTo(x + w, y);
  g.fill();
}

/** A facade of 8 bays by 8 floors: the wall by day, and the same floodlit with some rooms lit at night. */
export function facade(b: DistrictBuilder, wall: string, night: string, lamp: number): THREE.MeshStandardMaterial {
  const cell = 64;
  const rooms: boolean[] = Array.from({ length: 64 }, () => b.rand() < 0.22);
  const paint = (g: Ctx, dark: boolean) => {
    g.fillStyle = dark ? night : wall;
    g.fillRect(0, 0, 512, 512);
    if (!dark) weather(g, 512, 512, 0.47);
    g.fillStyle = dark ? 'rgba(0,0,0,0.25)' : 'rgba(120,105,80,0.18)';
    for (let j = 0; j < 8; j++) g.fillRect(0, j * cell + cell - 4, 512, 4);
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = dark ? (rooms[j * 8 + i] ? '#ffcf82' : '#1a1a20') : '#3e4654';
        arched(g, i * cell + 21, j * cell + 50, 22, 36);
        finishWindow(g, dark, i * cell + 21, j * cell + 25, 22, 25, { frame: '#d9d2c0', rail: 0.5, round: true, sill: '#f1ead8' });
      }
    }
  };
  const map = picture(b, 512, 512, (g) => paint(g, false), true, 2);
  const glow = picture(b, 512, 512, (g) => paint(g, true));
  map.repeat.set(1 / 8, 1 / 8);
  glow.repeat.set(1 / 8, 1 / 8);
  return lit(b, { map, emissiveMap: glow, roughness: 0.85 }, 0, lamp);
}

export function* buildHotelTowers(b: DistrictBuilder, lights: Lights): Generator<string> {
  const lamp = new THREE.Color(0xffd9a0);
  const white = facade(b, '#ece8de', '#b9bcc8', 1.15);
  const beige = facade(b, '#d8c9a8', '#8a764e', 0.85);
  const stone = lit(b, { color: 0xe6e0d2, emissive: 0xb4b6c4, roughness: 0.85 }, 0, 0.85);
  const roofing = std(b, { color: 0x8d8778, roughness: 0.9 });
  const red = lit(b, { color: 0xb8212b, emissive: 0x8a1018, roughness: 0.5 }, 0, 1.2);
  const blue = lit(b, { color: 0x1f6fbe, emissive: 0x0d3f9a, roughness: 0.4, metalness: 0.2 }, 0, 1.3);
  const gilt = std(b, { color: 0xd8a63a, roughness: 0.35, metalness: 0.8 });
  const dormer = new THREE.ConeGeometry(1.5, 3, 4);
  dormer.rotateY(Math.PI / 4);

  for (const ring of TOWERS) {
    const pts = local(ring);
    walls(b, pts, PODIUM_HEIGHT, FOOT, beige, 3.6, 3.4);
    walls(b, pts, FOOT, TOWER_HEIGHT, white, 3.6, 2.84);
    lid(b, pts, TOWER_HEIGHT, roofing);
    merlons(b, pts, TOWER_HEIGHT, stone, 3.2, 1.5);
    // a scattering of lit rooms that reads from far off
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const c = pts[(i + 1) % pts.length];
      const len = a.distanceTo(c);
      if (len < 10) continue;
      const out = new THREE.Vector2(a.y - c.y, c.x - a.x).normalize().multiplyScalar(0.2);
      const n = Math.round(len / 3.6);
      for (let k = 0; k < n; k++) {
        for (let y = FOOT + 1.6; y < TOWER_HEIGHT - 2; y += 2.84) {
          const t = (k + 0.5) / n;
          if (b.rand() < 0.07) spark(lights, a.x + (c.x - a.x) * t + out.x, y, a.y + (c.y - a.y) * t + out.y, lamp);
        }
      }
    }
    // the row of little red roofs where the white floors start, along the long faces
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const c = pts[(i + 1) % pts.length];
      const len = a.distanceTo(c);
      if (len < 30) continue;
      const out = new THREE.Vector2(a.y - c.y, c.x - a.x).normalize().multiplyScalar(0.7);
      const n = Math.floor(len / 6);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        mesh(b, dormer, red, a.x + (c.x - a.x) * t + out.x, FOOT + 1.2, a.y + (c.y - a.y) * t + out.y);
      }
    }
    yield 'hotel tower';
  }

  for (const end of ENDS) {
    const x = end.x - ORIGIN.x;
    const z = end.z - ORIGIN.z;
    const ax = Math.abs(end.dz); // across the face
    const az = Math.abs(end.dx);
    const box = (w: number, h: number, d: number, out: number, y: number, m: THREE.Material) =>
      mesh(b, new THREE.BoxGeometry(ax ? w : d, h, az ? w : d), m, x + end.dx * out, y, z + end.dz * out);
    box(13, TOWER_HEIGHT + 4 - PODIUM_HEIGHT, 3.4, 0.3, (TOWER_HEIGHT + 4 + PODIUM_HEIGHT) / 2, stone);
    // the windowed panel up the middle, its picture laid bay by bay
    const panel = new THREE.BoxGeometry(ax ? 9 : 0.4, 52, az ? 9 : 0.4);
    const uv = panel.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 18);
    mesh(b, panel, white, x + end.dx * 2.1, 46, z + end.dz * 2.1);
    box(14.6, 2.4, 5, 0.3, TOWER_HEIGHT + 1.4, stone); // the corbelled head
    for (let k = -2; k <= 2; k++) mesh(b, new THREE.BoxGeometry(1.5, 3, 1.5), stone, x + ax * k * 2.7 + end.dx * 2.2, TOWER_HEIGHT - 1.3, z + az * k * 2.7 + end.dz * 2.2);
    // the blue mansard cap
    const cap = new THREE.CylinderGeometry(0.62, 0.9, 7, 4, 1);
    cap.rotateY(Math.PI / 4);
    cap.scale(ax ? 9.5 : 5.5, 1, az ? 9.5 : 5.5);
    mesh(b, cap, blue, x + end.dx * 0.1, TOWER_HEIGHT + 7.4, z + end.dz * 0.1);
    for (const s of [-1, 1]) {
      const tx = x + ax * s * 8.6 + end.dx * 0.8;
      const tz = z + az * s * 8.6 + end.dz * 0.8;
      mesh(b, new THREE.CylinderGeometry(2.3, 2.3, TOWER_HEIGHT + 2 - PODIUM_HEIGHT, 14), stone, tx, (TOWER_HEIGHT + 2 + PODIUM_HEIGHT) / 2, tz);
      mesh(b, new THREE.CylinderGeometry(2.8, 2.3, 1.8, 14), stone, tx, TOWER_HEIGHT + 1.6, tz);
      cone(b, tx, TOWER_HEIGHT + 2.5, tz, 2.3, 7.5, red, gilt, 14, lights);
    }
  }
  yield 'tower ends';
}
