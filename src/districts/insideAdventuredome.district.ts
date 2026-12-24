// The Adventuredome on the true-size map: the old map's canyon with the Canyon Blaster under the real dome, and the Promenade with its shops and arcade
// that leads there from the court north of the big top (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { ADVENTUREDOME } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildPromenade } from '../world/circusInterior';
import { buildAdventuredome } from '../world/northStrip';
import { basic, mat, mesh } from '../world/props';
import { canvasTex } from '../world/themedKit';
import { alcove, doorway, hall } from './insideNorthKit.ts';

const CX = -105.7;
const CZ = -711.4;

/** The real dome from inside: pink glass in triangles between blue-grey tubes, daylight behind it by day and the dark by night; upright at the foot, then vaulted. */
function panes(b: WorldBuilder): void {
  const glass = (u: number, v: number, side: THREE.Side): THREE.MeshStandardMaterial => {
    const t = canvasTex(512, 512, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, w, h);
      sky.addColorStop(0, '#f3b3d2');
      sky.addColorStop(0.5, '#d99ad0');
      sky.addColorStop(1, '#ea9cbc');
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      const n = 4;
      const s = w / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        g.fillStyle = `rgba(${(i + j * 3) % 2 ? '255,214,236' : '168,86,150'},${0.1 + ((i * 7 + j * 5) % 4) * 0.05})`;
        g.beginPath();
        g.moveTo(i * s, j * s);
        g.lineTo((i + 1) * s, j * s);
        g.lineTo((i + (j % 2 ? 0 : 1)) * s, (j + 1) * s);
        g.fill();
      }
      const lines = (width: number, color: string): void => {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        for (let i = 0; i <= n; i++) {
          g.moveTo(i * s, 0);
          g.lineTo(i * s, h);
          g.moveTo(0, i * s);
          g.lineTo(w, i * s);
        }
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          g.moveTo((i + (j % 2)) * s, j * s);
          g.lineTo((i + 1 - (j % 2)) * s, (j + 1) * s);
        }
        g.stroke();
      };
      lines(9, '#43607e');
      lines(3, '#86a3bd');
    }, true);
    t.repeat.set(u, v);
    return b.nightGlow(new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 1, emissive: 0xffffff, emissiveMap: t, side }), 0.85, 0.3);
  };
  const FOOT = 11.4;
  const [rx, rz] = [21, 14.5];
  // round, like the old dome, so that it keeps clear of the drives on both sides of it; open at the bottom where the link and the picnic room are
  const round = glass(9, 1, THREE.BackSide);
  const ring = (y0: number, y1: number, from: number, len: number): void => {
    const m = mesh(new THREE.CylinderGeometry(1, 1, y1 - y0, Math.max(6, Math.round(len * 9)), 1, true, from, len), round, CX, (y0 + y1) / 2, CZ);
    m.scale.set(rx, 1, rz);
    b.add(m);
  };
  ring(5.5, FOOT, 0, Math.PI * 2);
  // (the angle runs from south to east) the picnic room is at 0.32 to 0.62 of a turn's radian, the link at 1.9 to 2.25
  for (const [a0, a1] of [[0.78, 1.86], [2.28, Math.PI * 2 + 0.2]]) ring(0, 5.5, a0, a1 - a0);
  const vault = mesh(new THREE.SphereGeometry(1, 56, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass(9, 2, THREE.BackSide), CX, FOOT, CZ);
  vault.scale.set(rx, 17.1 - FOOT, rz);
  b.add(vault);
  // the white ring the ribs run into, and the hub under the top
  const white = mat(0xf0e6ea, 0.4, 0.2);
  const belt = mesh(new THREE.TorusGeometry(1, 0.016, 8, 72), white, CX, FOOT, CZ);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(rx - 0.4, rz - 0.4, 22);
  const hub = mesh(new THREE.TorusGeometry(2.2, 0.16, 8, 32), white, CX, 16.4, CZ);
  hub.rotation.x = Math.PI / 2;
  b.add(belt);
  b.add(hub);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pts = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const lat = t * 1.44;
      return new THREE.Vector3(CX + Math.cos(a) * (rx - 0.3) * Math.cos(lat), FOOT + (16.8 - FOOT) * Math.sin(lat), CZ + Math.sin(a) * (rz - 0.3) * Math.cos(lat));
    });
    b.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.13, 6), white));
  }
  b.light(0xffc8d8, 22, 46, CX, 13, CZ, 0.9);
}

/** The link from the Promenade to the canyon: a pink passage over a zebra crossing at each of the two drives, with strips of clear plastic where the cars come through. */
function link(b: WorldBuilder): void {
  const [x0, x1, z0, z1, h] = [-87.6, -52.5, -719.8, -715.6, 4.6];
  const lanes: ReadonlyArray<readonly [number, number]> = [[-78.7, -71.6], [-63.5, -56.4]];
  const wall = mat(0xe85a9a, 0.6);
  b.floor((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, mat(0x3a1f5a, 0.8), 0.028);
  b.box((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0, 0.2, z1 - z0, mat(0xfbf4f6, 0.85, 0, { emissive: 0xffe0f0, emissiveIntensity: 0.18 }));
  const strip = mat(0xe8d0dc, 0.3, 0, { transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  const white = mat(0xf2f0ea, 0.8);
  let x = x0;
  for (const [a, c] of [...lanes, [x1, x1] as const]) {
    for (const z of [z0 + 0.15, z1 - 0.15]) b.box((x + a) / 2, 0, z, a - x, h, 0.3, wall, true);
    x = c;
    if (a === c) break;
    for (const z of [z0 + 0.15, z1 - 0.15]) for (let u = a + 0.35; u < c - 0.1; u += 0.72) b.add(mesh(new THREE.PlaneGeometry(0.66, h - 0.25), strip, u, 0.25 + (h - 0.25) / 2, z));
    for (let u = a + 0.6; u < c - 0.3; u += 1.1) b.box(u, 0.03, (z0 + z1) / 2, 0.55, 0.012, z1 - z0 - 0.8, white);
  }
  const lamp = basic(0xffe6f2);
  for (let u = x0 + 2; u < x1; u += 4) b.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 1.8), lamp, u, h - 0.03, (z0 + z1) / 2));
  b.light(0xffd0e4, 14, 34, (x0 + x1) / 2, h - 0.8, (z0 + z1) / 2, 0.9);
  b.zone('Circus Circus Promenade Shoppes • Mind the cars', x0, x1, z0, z1);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, ADVENTUREDOME, [
    (b) => buildAdventuredome(b, false),
    (b) => buildPromenade(b, { x0: -52.5, x1: 9, z0: -726.1, z1: -713, h: 9, eastDoorZ: -719.55, westDoorZ: -717.7, domeX: -52.9 }),
    link,
    panes,
    (b) => alcove(b, { name: 'Adventuredome Arcade • The picnic room', side: 'south', at: -699.7, mid: -95.9, width: 8, depth: 5, floor: mat(0xb98a5a, 0.7), wall: 0xe8a0b8, ceiling: 0xfbe4ec, flowers: 0xffd23a }),
    (b) => hall(b, { name: 'Circus Circus Promenade Shoppes • The way in', x0: 9, x1: 26.5, z0: -723, z1: -716.1, h: 5, open: ['west', 'east'], floor: mat(0xe8d6c0, 0.3), wall: 0xe85a9a, ceiling: 0xfbf4f6, lamp: 0xffe0c0 }),
    (b) => doorway(b, { side: 'east', at: 26.5, mid: -719.55, width: 6.2, h: 4.4, trim: 0xe8237a, sign: { text: 'ADVENTUREDOME', sub: 'THROUGH THE PROMENADE', w: 8.4, bg: '#7d1738', fg: '#f9e6ae' } }),
  ], { vertices: 100000, geometryMB: 4.4, canvasMB: 9 });
}
