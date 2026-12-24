// Overhead direction signs on the roads round the airport (airport.district.ts): green panels on a gantry, facing the drivers who come to them.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { halfRoad } from './airportPlan.ts';
import type { Passage } from './airportTerminals.ts';
import type { Pt } from './airportPlan.ts';
import type { Chunk } from '../world/roadGen.ts';

export interface Gantry {
  /** On the road it names; [x, z] of its middle. */
  at: Pt;
  lines: readonly [string, string];
}

/** Read off the two ways out of Terminal 1 (north and west to the Strip, south by Paradise and Sunset) and the way in. */
export const GANTRIES: readonly Gantry[] = [
  { at: [2377, 3071], lines: ['THE STRIP', 'Paradise Rd and Tropicana Ave ahead'] },
  { at: [2315, 2801], lines: ['THE STRIP', 'Tropicana Ave, then west'] },
  { at: [2407, 1660], lines: ['\u2190 THE STRIP', 'Tropicana Ave west'] },
  { at: [1968, 1531], lines: ['LAS VEGAS BLVD', 'The Strip straight ahead'] },
  { at: [2190, 2626], lines: ['TERMINAL 1', 'Departures, arrivals and parking'] },
  { at: [1700, 1556], lines: ['AIRPORT \u2192', 'Terminals 1 and 3 by Paradise Rd'] },
];

/** The nearest road piece, the way it is driven. */
function roadAt(ways: Chunk['ways'], at: Pt): { p: Pt; d: Pt; half: number } | null {
  let best: { p: Pt; d: Pt; half: number } | null = null;
  let least = 25;
  for (const w of ways) {
    const half = halfRoad(w);
    if (half === null) continue;
    for (let i = 1; i < w.pts.length; i++) {
      const [ax, az] = w.pts[i - 1];
      const [bx, bz] = w.pts[i];
      const len = Math.hypot(bx - ax, bz - az);
      if (!len) continue;
      const t = Math.max(0, Math.min(1, ((at[0] - ax) * (bx - ax) + (at[1] - az) * (bz - az)) / (len * len)));
      const p: Pt = [ax + (bx - ax) * t, az + (bz - az) * t];
      const off = Math.hypot(at[0] - p[0], at[1] - p[1]);
      if (off >= least) continue;
      const turn = w.tags.oneway === '-1' ? -1 : 1;
      least = off;
      best = { p, d: [((bx - ax) / len) * turn, ((bz - az) / len) * turn], half };
    }
  }
  return best;
}

function panelTexture(b: DistrictBuilder, lines: readonly string[]): THREE.Texture {
  const canvas = b.res.canvas(512, 160);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#0d6a3a';
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.strokeRect(7, 7, 498, 146);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach((text, i) => {
    g.font = `bold ${i ? 40 : 52}px sans-serif`;
    g.fillText(text, 256, i ? 112 : 54, 476);
  });
  const t = b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function buildGantries(b: DistrictBuilder, list: readonly Gantry[], ways: Chunk['ways'], pass: Passage, origin: Pt): void {
  const steel = b.res.material(new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: 0.5, metalness: 0.5 }));
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, yaw: number): void => {
    const mesh = new THREE.Mesh(b.res.geometry(geometry), material);
    mesh.position.set(x - origin[0], y, z - origin[1]);
    mesh.rotation.y = yaw;
    b.add(mesh);
  };
  for (const s of list) {
    const road = roadAt(ways, s.at);
    if (!road) continue;
    const { p, d } = road;
    const n: Pt = [-d[1], d[0]];
    const yaw = Math.atan2(-d[0], -d[1]); // the panel faces the traffic
    // out from the middle on each side until no lane is under the post
    const foot = (side: number): number => {
      let out = road.half + 0.8;
      while (out < 30 && pass(p[0] + n[0] * side * out, p[1] + n[1] * side * out, 0.7)) out += 0.8;
      return out * side;
    };
    const [l, r] = [foot(-1), foot(1)];
    for (const out of [l, r]) {
      const [x, z] = [p[0] + n[0] * out, p[1] + n[1] * out];
      add(new THREE.BoxGeometry(0.35, 7.6, 0.35), steel, x, 3.8, z, yaw);
      b.collider(x - 0.3 - origin[0], x + 0.3 - origin[0], z - 0.3 - origin[1], z + 0.3 - origin[1], 0, 7.6, true);
    }
    add(new THREE.BoxGeometry(r - l, 0.3, 0.3), steel, p[0] + (n[0] * (l + r)) / 2, 7.4, p[1] + (n[1] * (l + r)) / 2, Math.atan2(-n[1], n[0]));
    const map = panelTexture(b, s.lines);
    const face = b.res.material(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.05, roughness: 0.6 }));
    b.nightGlow(face, 0.05, 0.7);
    add(new THREE.PlaneGeometry(8, 2.5), face, p[0] - d[0] * 0.2, 6.6, p[1] - d[1] * 0.2, yaw);
  }
}
