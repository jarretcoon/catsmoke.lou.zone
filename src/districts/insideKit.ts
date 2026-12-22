// Pieces the insides of the southern casinos share: the way in between the real building's wall and the old front wall that stands some way behind it.
// All numbers are the old map's, like the rooms (src/gameplay/insides.ts moves them).
import * as THREE from 'three';
import { makeCarpetTexture, makePaverTexture } from '../world/textures';
import { basic, mat, mesh, neonSign } from '../world/props';
import type { WorldBuilder } from '../world/builder';
import { usableDoor } from '../world/interiorKit';

export interface WayIn {
  /** The wall the door is in faces this way (old map). */
  side: 'east' | 'west' | 'north' | 'south';
  /** Where the outer face of the real wall is, and where the old wall begins, on the axis the side faces along. */
  outer: number;
  inner: number;
  /** Middle of the way on the other axis, its width, and how high it is. */
  at: number;
  width: number;
  height: number;
  wall: number;
  ceiling?: number;
  trim?: number;
  carpet: readonly [string, string, string?];
  /** Tiles instead of the carpet: their two colours. */
  tiles?: readonly [string, string];
  /** A name over the door, inside the way so that the real building's own front stays as it is. */
  name?: { text: string; sub?: string; bg: string; fg: string };
  /** For a door under a low roof: the name once more on a bar across the doorway, over the heads, where it is seen from under the roof too. */
  low?: boolean;
  /** Shop windows painted on both side walls, so that a door seen from the side does not look into a blank wall. */
  windows?: boolean;
  /** The old doorway behind it is wider than the way: panels close the difference. */
  mouth?: number;
  /** The floor goes on inside to here (an old tunnel that had the pavement for a floor). */
  floorTo?: number;
}

/** Walls, ceiling, carpet, lamps and a brass door frame with its glass leaves standing open. Lou walks straight through it. */
export function wayIn(b: WorldBuilder, w: WayIn): void {
  const alongX = w.side === 'east' || w.side === 'west';
  const out = w.side === 'east' || w.side === 'south' ? 1 : -1;
  const len = Math.abs(w.outer - w.inner);
  const mid = (w.outer + w.inner) / 2;
  /** The walls and the ceiling stop a hand behind the real wall, so that only the door frame shows in the opening. */
  const back = mid - out * 0.125;
  const wall = mat(w.wall, 0.8);
  const trim = mat(w.trim ?? 0xd4a640, 0.3, 0.85);
  const ceiling = mat(w.ceiling ?? 0xf0e6d2, 0.85, 0, { emissive: w.ceiling ?? 0xf0e6d2, emissiveIntensity: 0.18 });
  /** A box by its middle: `n` along the way (absolute), `u` across from the middle of it. */
  const box = (m: THREE.Material, n: number, u: number, y: number, ln: number, lu: number, h: number, solid = false): void => {
    const [x, z, wx, wz] = alongX ? [n, w.at + u, ln, lu] : [w.at + u, n, lu, ln];
    if (solid) b.box(x, y, z, wx, h, wz, m, true);
    else b.add(mesh(new THREE.BoxGeometry(wx, h, wz), m, x, y + h / 2, z));
  };
  const lamp = basic(0xfff1d6);
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfdcea, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });

  const from = w.floorTo ?? w.inner;
  const long = Math.abs(w.outer - from);
  const cm = (w.outer + from) / 2;
  const carpet = new THREE.MeshStandardMaterial({ map: w.tiles ? makePaverTexture(w.tiles[0], w.tiles[1]) : makeCarpetTexture(w.carpet[0], w.carpet[1], w.carpet[2]), roughness: w.tiles ? 0.45 : 0.9 });
  if (alongX) b.floor(cm, w.at, long, w.width, carpet, 0.028);
  else b.floor(w.at, cm, w.width, long, carpet, 0.028);
  carpet.map!.repeat.set((alongX ? long : w.width) / 3.2, (alongX ? w.width : long) / 3.2);

  for (const s of [-1, 1]) {
    box(wall, back, s * (w.width / 2 + 0.15), 0, len - 0.25, 0.3, w.height, true);
    box(trim, mid, s * (w.width / 2 - 0.03), 1.0, len - 0.1, 0.06, 0.1);
    box(trim, mid, s * (w.width / 2 - 0.02), 0, len - 0.1, 0.04, 0.18);
    // the frame and the leaf that stands open against the wall, just inside
    box(trim, w.outer - out * 0.12, s * (w.width / 2 - 0.08), 0, 0.24, 0.16, w.height);
    const leaf = Math.min(1.5, w.width / 4, len - 0.4);
    if (leaf > 0.5) {
      box(glass, w.outer - out * (0.3 + leaf / 2), s * (w.width / 2 - 0.2), 0.05, leaf, 0.04, w.height - 0.5);
      box(trim, w.outer - out * (0.3 + leaf / 2), s * (w.width / 2 - 0.2), 1.0, leaf, 0.07, 0.07);
    }
  }
  if (w.mouth) for (const s of [-1, 1]) box(wall, w.inner + out * 0.15, (s * (w.width + w.mouth)) / 4, 0, 0.3, (w.mouth - w.width) / 2 + 0.4, w.height + 0.4, true);
  box(ceiling, back, 0, w.height, len - 0.25, w.width + 0.6, 0.25, true);
  box(trim, w.outer - out * 0.12, 0, w.height - 0.22, 0.24, w.width, 0.22);
  for (let d = 1.6; d < len - 0.6; d += 3) box(lamp, w.outer - out * d, 0, w.height - 0.04, 0.4, Math.min(2.4, w.width * 0.4), 0.04);
  if (w.name && len > 2) {
    const sw = Math.min(w.width - 1, 6.5);
    const sign = neonSign(w.name.text, w.name.bg, w.name.fg, sw, Math.min(0.75, w.height - 2.4), w.name.sub, 0.1);
    const n = w.outer - out * 0.5;
    b.add(sign, alongX ? n : w.at, w.height - 0.6, alongX ? w.at : n, alongX ? (out * Math.PI) / 2 : out > 0 ? 0 : Math.PI);
  }
  if (w.name && w.low) {
    const n = w.outer + out * 0.12;
    const wide = Math.min(w.width - 0.5, 6);
    b.add(neonSign(w.name.text, w.name.bg, w.name.fg, wide, 0.62, undefined, 0.1), alongX ? n : w.at, 2.72, alongX ? w.at : n, alongX ? (out * Math.PI) / 2 : out > 0 ? 0 : Math.PI);
    for (const y of [2.33, 3.03]) box(trim, n - out * 0.08, 0, y, 0.1, w.width, 0.08);
  }
  if (w.windows) {
    const m = new THREE.MeshBasicMaterial({ map: shopWindows() });
    for (const s of [-1, 1]) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.7, 3.2), m);
      const u = w.at + s * (w.width / 2 - 0.04);
      g.position.set(alongX ? back : u, 1.95, alongX ? u : back);
      g.rotation.y = alongX ? (s > 0 ? Math.PI : 0) : (-s * Math.PI) / 2;
      b.add(g);
    }
  }
  // Lou stands in front of it and has to be able to walk in (usable.ts)
  if (alongX) usableDoor(w.outer, w.at, out, 0, 0, 1.2, Math.min(len, 3));
  else usableDoor(w.at, w.outer, 0, out, 0, 1.2, Math.min(len, 3));
}

/** Two lit shop windows with clothes and boxes in them. */
function shopWindows(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const g = c.getContext('2d')!;
  g.fillStyle = '#4a1218';
  g.fillRect(0, 0, 512, 384);
  for (const [x, hue] of [[18, 30], [264, 200]] as const) {
    const light = g.createLinearGradient(0, 40, 0, 370);
    light.addColorStop(0, `hsl(${hue}, 70%, 82%)`);
    light.addColorStop(1, `hsl(${hue}, 45%, 48%)`);
    g.fillStyle = light;
    g.fillRect(x, 40, 230, 326);
    // three figures and a shelf of boxes
    for (let i = 0; i < 3; i++) {
      const cx = x + 44 + i * 70;
      g.fillStyle = `hsl(${(hue + 80 + i * 95) % 360}, 65%, 42%)`;
      g.beginPath();
      g.moveTo(cx - 16, 150);
      g.lineTo(cx + 16, 150);
      g.lineTo(cx + 27, 285);
      g.lineTo(cx - 27, 285);
      g.fill();
      g.fillStyle = '#f3e3cf';
      g.beginPath();
      g.arc(cx, 128, 13, 0, Math.PI * 2);
      g.fill();
      g.fillRect(cx - 9, 285, 6, 55);
      g.fillRect(cx + 3, 285, 6, 55);
    }
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `hsl(${(hue + i * 60) % 360}, 60%, 55%)`;
      g.fillRect(x + 14 + i * 34, 66 + (i % 2) * 6, 26, 26 - (i % 2) * 6);
    }
    g.fillStyle = 'rgba(80, 50, 30, 0.8)';
    g.fillRect(x + 6, 92, 218, 5);
    g.strokeStyle = '#d9b25a';
    g.lineWidth = 6;
    g.strokeRect(x, 40, 230, 326);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface Canopy {
  /** The way the door looks (old map), the outer face of its wall on that axis, and the door's middle on the other. */
  side: 'east' | 'west' | 'north' | 'south';
  outer: number;
  at: number;
  /** How far it reaches out, how wide it is, and its underside. */
  reach: number;
  width: number;
  bottom: number;
  name: string;
  sub: string;
  bg: string;
  fg: string;
  body: number;
  trim?: number;
}

/** For a door that stands in a recess: a lit canopy that reaches out past the corners, with the name on its three sides, so that it is seen from the street. */
export function canopy(b: WorldBuilder, c: Canopy): void {
  const yaw = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[c.side];
  const alongX = c.side === 'east' || c.side === 'west';
  const [ox, oz] = alongX ? [c.outer, c.at] : [c.at, c.outer];
  // built with the door looking along +z, then turned
  const g = new THREE.Group();
  const body = mat(c.body, 0.6);
  const trim = mat(c.trim ?? 0xd9ae4a, 0.3, 0.85);
  const lamp = basic(0xfff1d0);
  const top = c.bottom + 1.3;
  g.add(mesh(new THREE.BoxGeometry(c.width, 1.3, c.reach), body, 0, (c.bottom + top) / 2, c.reach / 2));
  for (const y of [c.bottom, top - 0.04]) g.add(mesh(new THREE.BoxGeometry(c.width + 0.2, 0.14, c.reach + 0.1), trim, 0, y, c.reach / 2 + 0.05));
  for (let z = 0.9; z < c.reach - 0.4; z += 1.8) for (const x of [-0.28, 0.28]) g.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.5), lamp, x * c.width, c.bottom - 0.09, z));
  g.add(neonSign(c.name, c.bg, c.fg, c.width - 0.4, 1.05, undefined, 0.08).translateY(c.bottom + 0.65).translateZ(c.reach + 0.06));
  const long = Math.min(8, c.reach - 0.6);
  for (const s of [-1, 1]) g.add(neonSign(c.name, c.bg, c.fg, long, 1.05, c.sub, 0.08).translateX(s * (c.width / 2 + 0.06)).translateY(c.bottom + 0.65).translateZ(c.reach - long / 2 - 0.3).rotateY((s * Math.PI) / 2));
  const px = c.width / 2 - 0.35;
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.14, 0.18, c.bottom, 10), trim, s * px, c.bottom / 2, c.reach - 0.5));
    const [x, z] = [ox + Math.cos(yaw) * s * px + Math.sin(yaw) * (c.reach - 0.5), oz - Math.sin(yaw) * s * px + Math.cos(yaw) * (c.reach - 0.5)];
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, c.bottom, true);
  }
  g.rotation.y = yaw;
  b.add(g, ox, 0, oz);
}
