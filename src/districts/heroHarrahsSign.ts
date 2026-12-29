// The globe Harrah's is known by: on a post, with the name bent round it under seven stars. Three of them stand on the hotel's front (heroHarrahsFront.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, canvasTexture, solid, throughHaze } from './heroNynyKit.ts';
import type { Ctx } from './ledBoards.ts';
import { bent, hang, letterFace, placed, solidShape, solidWords } from './signLetters.ts';

export const HARRAHS_FONT = "900 #px 'Trebuchet MS', 'Segoe UI', sans-serif";

/** A five-pointed star of radius r round the origin. */
export function starPath(g: Ctx, r: number): void {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    g.lineTo(Math.cos(a) * r * (i % 2 ? 0.44 : 1), Math.sin(a) * r * (i % 2 ? 0.44 : 1));
  }
  g.closePath();
}

function star(g: Ctx, w: number, h: number): void {
  g.translate(w / 2, h / 2);
  starPath(g, Math.min(w, h) * 0.48);
  g.fill();
}

export interface GlobeSkins {
  world: THREE.Material;
  silver: THREE.Material;
  steel: THREE.Material;
  stars: THREE.Material[];
}

export function globeSkins(b: DistrictBuilder): GlobeSkins {
  const sea = canvasTexture(b, 512, 256, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 256);
    f.addColorStop(0, '#a3a8cf');
    f.addColorStop(0.5, '#6f72a8');
    f.addColorStop(0.62, '#4c4f8c');
    f.addColorStop(0.7, '#1f8a7c');
    f.addColorStop(1, '#0d5a50');
    g.fillStyle = f;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(20,28,48,0.75)';
    g.lineWidth = 2;
    for (let i = 0; i <= 16; i++) g.strokeRect(i * 32, -4, 0.1, 264);
    for (let i = 1; i < 8; i++) g.strokeRect(-4, i * 32, 520, 0.1);
  });
  const seams = canvasTexture(b, 512, 256, (g) => {
    g.fillStyle = '#0a1a3c';
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#dcecff';
    for (let i = 0; i < 16; i++) for (let k = 0; k < 256; k += 11) g.fillRect(i * 32 - 2, k, 4, 5);
    for (let i = 1; i < 8; i++) for (let k = 0; k < 512; k += 11) g.fillRect(k, i * 32 - 2, 5, 4);
  });
  const world = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: sea, emissive: 0xffffff, emissiveMap: seams, emissiveIntensity: 0, roughness: 0.4, metalness: 0.15 })));
  b.nightGlow(world, 0, 0.75);
  const silver = letterFace(b, { color: 0xd4d8de, glow: 0xfff0fa, night: 0.88, day: 0.05 });
  const steel = solid(b, 0x4a4e58, 0.45, 0.5);
  const paints: [number, number][] = [[0x37a5a0, 0x3ad8cc], [0xc87ab0, 0xff6ac4], [0xe0b820, 0xffc83a], [0xccd2da, 0xf2f4ff]];
  const faces = paints.map(([color, glow]) => letterFace(b, { color, glow, night: 0.86, day: 0.1, bulbs: 0.34 }));
  return { world, silver, steel, stars: faces };
}

/** A globe `R` metres in radius with its middle at `c`, facing `yaw`; its foot goes on `cream`, its struts on `gold`. */
export function harrahsGlobe(b: DistrictBuilder, k: GlobeSkins, cream: Pile, gold: Pile, c: readonly [number, number, number], yaw: number, R: number): void {
  const mid = new THREE.Vector3(...c);
  const S = R / 5.3; // the numbers below are for a globe of 5.3 m
  cream.add(new THREE.CylinderGeometry(0.75 * S, 0.75 * S, 2.4 * S, 12), mid.x, mid.y - R - 0.9 * S, mid.z);
  cream.add(new THREE.CylinderGeometry(1.3 * S, 2.2 * S, 1 * S, 16), mid.x, mid.y - R - 1.9 * S, mid.z);
  const ball = new THREE.Mesh(b.res.geometry(new THREE.SphereGeometry(R, 32, 20)), k.world);
  ball.position.copy(mid);
  ball.rotation.y = yaw + Math.PI / 2;
  ball.castShadow = true;
  b.add(ball);
  const [nx, nz] = [Math.sin(yaw), Math.cos(yaw)];
  // the name goes round the front of the globe on a ring of its own, climbing to the right, and the stars follow it over the top
  // (a wider bend than the globe's own: the whole name is read from either end of the front)
  const ring = R + 1.1 * S;
  const BEND = 13 * S;
  const axis = { x: mid.x - nx * (BEND - ring), z: mid.z - nz * (BEND - ring) };
  hang(b, placed(bent(solidWords('Harrahs', HARRAHS_FONT, 15.4 * S, 5.2 * S, 0.9 * S), BEND, 0.12), axis.x, mid.y - 0.3 * S, axis.z, yaw), k.silver, k.steel);
  /** A point `a` round from the front (right is +), `y` up from the globe's middle, `r` out from its post. */
  const about = (a: number, y: number, r: number, from: { x: number; z: number } = mid): THREE.Vector3 =>
    new THREE.Vector3(from.x + (nx * Math.cos(a) + nz * Math.sin(a)) * r, mid.y + y, from.z + (nz * Math.cos(a) - nx * Math.sin(a)) * r);
  for (const u of [-5.6, -2.8, 0.4, 3.2, 5.8]) gold.bar(about((u * S) / BEND, (u * 0.12 - 0.3) * S, BEND, axis), about((u * S) / ring, (u * 0.12 - 0.3) * S, R - 0.6 * S), 0.1 * S);
  // [round, up, out, paint]; the last one stands where the name's apostrophe would
  const stars: [number, number, number, number][] = [[-1.05, 3.4, 5.9, 0], [-0.95, 5, 4.9, 0], [-0.7, 6.7, 3.6, 1], [-0.2, 7.5, 2.8, 1], [0.6, 7.3, 2.8, 2], [1.05, 6.1, 4.2, 2], [0.72, 3.5, 6.5, 3]];
  for (const [a, y, r, paint] of stars) {
    const p = about(a, y * S, r * S);
    const size = (paint === 3 ? 2 : 2.7) * S;
    hang(b, placed(solidShape(`star ${size.toFixed(2)}`, size, size, 0.55 * S, star, 96), p.x, p.y, p.z, yaw + a * 0.55), k.stars[paint], k.steel);
    gold.bar(p, mid.clone().lerp(p, 0.55), 0.1 * S);
  }
}
