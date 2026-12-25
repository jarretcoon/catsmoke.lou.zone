// The gondolas on the canal before the Venetian: two boats on one loop between the kerbs, a landing on the Boulevard side with steps, rails and a sign,
// and the ride itself ([G] at the landing while a boat lies there; once round and back to it). The two are always half a loop apart, so when one lies at
// the landing the other rests on the far side, and somebody waiting never waits long.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder.ts';
import { gondolaBoat } from '../world/gondola.ts';
import { Kit, vcMat, glowMat } from '../world/interiorKit.ts';
import { DOCK_Z, LOOP, LOOP_M, boatAt, onLoop } from './heroVenetianLoop.ts';
import { words } from './heroNynyKit.ts';
import { adopt } from './s1Welcome.ts';

function landing(b: DistrictBuilder, y0: number): void {
  const k = new Kit();
  const plank = vcMat(0.8);
  const [x0, x1, z0, z1, top] = [153.9, 159.45, DOCK_Z - 2.6, DOCK_Z + 2.6, y0 + 1];
  for (let x = x0 + 0.12; x < x1; x += 0.245) k.box(plank, Math.round(x * 7) % 3 ? 0x8a6a48 : 0x7d5f40, x, top - 0.04, DOCK_Z, 0.23, 0.08, z1 - z0);
  k.box(plank, 0x5a4630, (x0 + x1) / 2, top - 0.2, z0 + 0.1, x1 - x0, 0.24, 0.14);
  k.box(plank, 0x5a4630, (x0 + x1) / 2, top - 0.2, z1 - 0.1, x1 - x0, 0.24, 0.14);
  k.box(plank, 0x5a4630, x1 - 0.07, top - 0.2, DOCK_Z, 0.14, 0.24, z1 - z0);
  b.collider(x0, x1, z0, z1, y0, top, false);
  for (let i = 0; i < 5; i++) {
    const h = ((i + 1) / 5) * 0.8;
    k.box(vcMat(0.85), 0xd6cfbd, x0 - 1.5 + (i + 0.5) * 0.3, y0 + h / 2, DOCK_Z, 0.3, h, 3.4);
    b.collider(x0 - 1.5 + i * 0.3, x0 - 1.5 + (i + 1) * 0.3, DOCK_Z - 1.7, DOCK_Z + 1.7, y0, y0 + h, false);
  }
  // white rails with a red rope along both sides, and to either side of the gap the boat lies at
  const rail = (ax: number, az: number, bx: number, bz: number): void => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.6));
    for (let i = 0; i <= n; i++) {
      const [x, z] = [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n];
      k.box(vcMat(0.6), 0xf4efe2, x, top + 0.5, z, 0.09, 1, 0.09);
      k.add(new THREE.SphereGeometry(0.075, 10, 8), vcMat(0.3, 0.8), 0xc9a044, x, top + 1.05, z);
      if (i < n) for (let q = 0; q < 6; q++) {
        const [p, r] = [q / 6, (q + 1) / 6];
        const dip = (v: number): number => top + 0.88 - Math.sin(v * Math.PI) * 0.16;
        const seg = Math.hypot(bx - ax, bz - az) / n / 6;
        k.cyl(vcMat(0.8), 0xa31621, x + ((bx - ax) / n) * ((p + r) / 2), (dip(p) + dip(r)) / 2, z + ((bz - az) / n) * ((p + r) / 2), 0.025, 0.025, Math.hypot(seg, dip(r) - dip(p)) + 0.01, 6, Math.atan2(bx - ax, bz - az), Math.PI / 2 + Math.atan2(dip(p) - dip(r), seg));
      }
    }
    b.collider(Math.min(ax, bx) - 0.06, Math.max(ax, bx) + 0.06, Math.min(az, bz) - 0.06, Math.max(az, bz) + 0.06, y0, top + 1, true);
  };
  rail(x0 + 0.1, z0 + 0.08, x1 - 0.1, z0 + 0.08);
  rail(x0 + 0.1, z1 - 0.08, x1 - 0.1, z1 - 0.08);
  rail(x0 + 0.1, z0 + 0.08, x0 + 0.1, DOCK_Z - 1.7);
  rail(x0 + 0.1, z1 - 0.08, x0 + 0.1, DOCK_Z + 1.7);
  // two striped poles with gilded caps, and the board between them over the steps
  const c = b.res.canvas(760, 150);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#5c1016';
  g.fillRect(0, 0, 760, 150);
  words(g, 'GONDOLA RIDES', 380, 56, 690, 84, "700 #px 'Times New Roman', serif", '#ffe9b8');
  words(g, 'ONCE ROUND THE CANAL  •  CATS SING ALONG FREE', 380, 120, 690, 28, "600 #px 'Times New Roman', serif", '#ffe9b8');
  const art = b.res.texture(new THREE.CanvasTexture(c));
  art.colorSpace = THREE.SRGBColorSpace;
  art.anisotropy = 4;
  const face = b.res.material(new THREE.MeshStandardMaterial({ map: art, emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.15, roughness: 0.6 }));
  b.nightGlow(face, 0.15, 0.85);
  for (const s of [-1, 1]) {
    const z = DOCK_Z + s * 1.95;
    k.cyl(vcMat(0.6), 0xf4efe2, x0 - 0.25, y0 + 2.1, z, 0.09, 0.1, 4.2, 12);
    for (let i = 0; i < 9; i++) k.cyl(vcMat(0.6), 0xa31621, x0 - 0.25, y0 + 0.35 + i * 0.44, z, 0.104, 0.104, 0.2, 12);
    k.add(new THREE.SphereGeometry(0.15, 12, 9), vcMat(0.28, 0.85), 0xc9a044, x0 - 0.25, y0 + 4.3, z);
    b.collider(x0 - 0.37, x0 - 0.13, z - 0.12, z + 0.12, y0, y0 + 4.2, true);
  }
  k.box(vcMat(0.5), 0x5c1016, x0 - 0.25, y0 + 3.5, DOCK_Z, 0.1, 0.84, 3.76);
  for (const y of [3.06, 3.94]) k.box(vcMat(0.28, 0.85), 0xc9a044, x0 - 0.25, y0 + y, DOCK_Z, 0.13, 0.05, 3.8);
  for (const s of [-1, 1]) k.quad(face, 0xffffff, x0 - 0.25 + s * 0.055, y0 + 3.5, DOCK_Z, 3.66, 0.72, (s * Math.PI) / 2);
  for (const z of [DOCK_Z - 1.2, DOCK_Z, DOCK_Z + 1.2]) k.add(new THREE.SphereGeometry(0.06, 8, 6), glowMat(), 0xffe0a0, x0 - 0.5, y0 + 4.02, z);
  const group = new THREE.Group();
  const parts = k.flush(group);
  for (const m of parts) m.castShadow = m.receiveShadow = true;
  adopt(b, parts);
  b.root.add(group);
  b.light(0xffd9a0, 6, 14, x0 + 2, y0 + 4, DOCK_Z, 0);
}

export function gondolas(b: DistrictBuilder, y0: number): void {
  landing(b, y0);
  const water = y0 + 0.5;
  const boats = [gondolaBoat('uno', 0x9c1626), gondolaBoat('due', 0x1d3f86)];
  for (const g of boats) {
    adopt(b, g.meshes);
    b.root.add(g.group);
  }
  let clock = 0;
  let riding: 0 | 1 | null = null;
  let done = false;
  let away = false;
  const spot = (i: 0 | 1): { x: number; z: number; yaw: number } => onLoop(boatAt(clock).s + (i * LOOP_M) / 2);
  /** Which boat lies at the landing now. */
  const here = (): 0 | 1 | null => boatAt(clock).docked;
  const place = (): void => {
    const { going } = boatAt(clock);
    boats.forEach((g, i) => {
      const p = spot(i as 0 | 1);
      g.group.position.set(p.x, water, p.z);
      g.group.rotation.y = p.yaw;
      g.row(clock + i * 2.1, going);
    });
  };
  place();
  const mid = b.toWorld((LOOP.west + LOOP.east) / 2, water, (LOOP.north + LOOP.south) / 2);
  b.every((dt) => {
    clock += dt;
    if (riding !== null) {
      const at = here();
      if (at !== riding) away = true;
      else if (away) done = true;
    }
    const near = riding !== null || viewer.cam.distanceTo(mid) < 260;
    for (const g of boats) g.group.visible = near;
    if (near) place();
  });
  b.rideables.push({
    id: 'gondola-canal',
    kind: 'gondola',
    label: 'Gondola',
    boardRadius: 3.2,
    boardPoint: (out) => b.toWorld(158.2, y0 + 1, DOCK_Z, out),
    seat: (out) => {
      const p = spot(riding ?? here() ?? 0);
      // on the velvet, beside the arm rest
      return b.toWorld(p.x - Math.sin(p.yaw) * 0.55 + Math.cos(p.yaw) * 0.2, water + 0.37, p.z - Math.cos(p.yaw) * 0.55 - Math.sin(p.yaw) * 0.2, out);
    },
    yaw: () => spot(riding ?? here() ?? 0).yaw,
    exitPoint: (out) => b.toWorld(157.6, y0 + 1.15, DOCK_Z, out),
    canBoard: () => (here() === null ? { ok: false, reason: 'The next gondola is on its way round. A few seconds.' } : { ok: true }),
    onBoard: () => {
      riding = here();
      done = away = false;
    },
    onExit: () => {
      riding = null;
      done = away = false;
    },
    wantsExit: () => done,
    view: () => ({ yaw: spot(riding ?? 0).yaw + Math.PI + 0.35, pitch: 0.2, dist: 7.5 }),
    boardPrompt: 'Press [G] to ride a gondola round the canal (the gondolier sings for free)',
    ridingPrompt: '🎶 O sole mio… once round the Venetian’s canal — [G] hop out',
  });
}
