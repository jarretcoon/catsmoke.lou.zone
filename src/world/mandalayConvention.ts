import * as THREE from 'three';
import { looksUsable } from './usable';
import { boxOfficeCatalog, fixtureSpot } from './walkinFixtures';
import type { WorldBuilder } from './builder';
import { facadeMaterial } from './buildings';
import { mat, mesh } from './props';
import { L1, L2, Merger, canvasTex, palmInto, paving, v3 } from './southKit';
import { cobraPoleInto, lightPoolMat, signBoard } from './westKit';

/**
 * The south end of Mandalay Bay, west of the Strip between Four Seasons Dr and Russell Rd (x −148…−20, z 722…794):
 * Shark Reef Aquarium, the Michelob Ultra Arena, the Mandalay Bay Convention Center and the plaza between them.
 * This replaces the old sand "South Lawn". Coordinates: x east, z south, the Strip at x = 0.
 */
export function buildMandalayConvention(b: WorldBuilder): void {
  const mg = new Merger();
  buildPlaza(b, mg);
  buildSharkReef(b, mg);
  buildArena(b, mg);
  buildConventionCenter(b, mg);
  buildWayfinding(b, mg);
  mg.flush(b);
}

// ---------------------------------------------------------------- textures

/** A big aquarium tank seen through glass: blue water, light shafts, coral, schools of fish and two sharks. */
export function aquariumTexture(): THREE.CanvasTexture {
  return canvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2aa6d8');
    g.addColorStop(0.55, '#0c6a98');
    g.addColorStop(1, '#04243f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(210,245,255,0.16)';
    for (const x of [60, 190, 330, 450]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 46, 0);
      ctx.lineTo(x + 150, h);
      ctx.lineTo(x + 70, h);
      ctx.fill();
    }
    ctx.fillStyle = '#c9b27a';
    ctx.fillRect(0, h - 22, w, 22);
    const rnd = (i: number) => ((i * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 26; i++) {
      const x = rnd(i) * w;
      const hh = 14 + rnd(i + 40) * 30;
      ctx.fillStyle = ['#d9467a', '#f08a2e', '#8a4fd0', '#e8d24a'][i % 4];
      ctx.beginPath();
      ctx.ellipse(x, h - 22, 7 + rnd(i + 9) * 8, hh, 0, Math.PI, 0);
      ctx.fill();
    }
    for (let i = 0; i < 70; i++) {
      const x = rnd(i + 100) * w;
      const y = 20 + rnd(i + 200) * (h - 80);
      ctx.fillStyle = ['#ffd34a', '#ff8a2e', '#f4f4f0', '#7ae0ff'][i % 4];
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 5, y);
      ctx.lineTo(x + 11, y - 3);
      ctx.lineTo(x + 11, y + 3);
      ctx.fill();
    }
    for (const [sx, sy, k] of [[120, 92, 1], [370, 150, -1]] as Array<[number, number, number]>) {
      ctx.fillStyle = '#3a4a5c';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 46, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - 6 * k, sy - 10);
      ctx.lineTo(sx + 4 * k, sy - 30);
      ctx.lineTo(sx + 14 * k, sy - 10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - 42 * k, sy);
      ctx.lineTo(sx - 64 * k, sy - 20);
      ctx.lineTo(sx - 60 * k, sy + 14);
      ctx.fill();
      ctx.fillStyle = '#dfe8ee';
      ctx.beginPath();
      ctx.ellipse(sx + 4 * k, sy + 6, 34, 5, 0, 0, Math.PI);
      ctx.fill();
    }
  });
}

/** A lit concourse seen through a wall of glass: ceiling lights, columns, banners and a crowd of small silhouettes. */
function hallTexture(seed: number, banner: string, w: number, h: number): THREE.CanvasTexture {
  return canvasTex(w, h, (ctx) => {
    const rnd = (i: number) => (Math.sin(i * 127.1 + seed * 311.7) * 43758.5453) % 1;
    const u = (i: number) => Math.abs(rnd(i));
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c99a58');
    g.addColorStop(1, '#8a5c30');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // ceiling lights
    ctx.fillStyle = '#fff1c8';
    for (let x = w * 0.04; x < w; x += w * 0.09) ctx.fillRect(x, h * 0.03, w * 0.05, h * 0.03);
    // a far wall with doors, columns
    ctx.fillStyle = 'rgba(40,24,10,0.45)';
    for (let x = w * 0.06; x < w; x += w * 0.17) ctx.fillRect(x, h * 0.34, w * 0.1, h * 0.5);
    ctx.fillStyle = '#4a3118';
    for (let x = 0; x <= w; x += w / 6) ctx.fillRect(x - w * 0.006, 0, w * 0.012, h);
    // banners
    for (let i = 0; i < 5; i++) {
      const x = w * (0.08 + i * 0.19 + u(i) * 0.03);
      ctx.fillStyle = banner;
      ctx.fillRect(x, h * 0.1, w * 0.045, h * 0.34);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(x + w * 0.008, h * 0.16, w * 0.029, h * 0.03);
      ctx.fillRect(x + w * 0.008, h * 0.22, w * 0.02, h * 0.02);
    }
    // the crowd, back to front
    for (let row = 0; row < 3; row++) {
      const base = h * (0.74 + row * 0.1);
      const sc = 0.7 + row * 0.25;
      for (let i = 0; i < 26 - row * 6; i++) {
        const x = u(i * 3 + row * 50) * w;
        const bh = h * 0.2 * sc * (0.8 + u(i + row * 9) * 0.4);
        ctx.fillStyle = ['#2a1a10', '#1c2430', '#5a3a22', '#3a2a40', '#6a2a22'][(i + row) % 5];
        ctx.beginPath();
        ctx.arc(x, base - bh - h * 0.02 * sc, h * 0.032 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x - h * 0.03 * sc, base - bh, h * 0.06 * sc, bh);
      }
    }
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(0, h * 0.96, w, h * 0.04);
  });
}

/** The arena's LED crown: a navy band with the arena's name in white, scrolled slowly round the drum. */
function ledRingTexture(): THREE.CanvasTexture {
  return canvasTex(1024, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#0a2a6a');
    g.addColorStop(0.5, '#1a62c8');
    g.addColorStop(1, '#0a2a6a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let x = 0; x < w; x += 8) ctx.fillRect(x, 0, 2, h);
    ctx.font = 'bold 40px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('MICHELOB ULTRA ARENA', w * 0.25, h / 2 + 2);
    ctx.fillStyle = '#9fe4ff';
    ctx.fillText('LIVE  •  TONIGHT', w * 0.75, h / 2 + 2);
  });
}

/** A glowing flat panel (a lit window, the tank, the LED ring) that glows by day a little and a lot at night. */
function glowMat(b: WorldBuilder, map: THREE.Texture, day: number, night: number, tint = 0xffffff): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: day, color: tint, roughness: 0.3 });
  b.nightGlow(m, day, night);
  return m;
}

// ---------------------------------------------------------------- plaza

function buildPlaza(b: WorldBuilder, mg: Merger): void {
  // pale paving over the old sand, leaving the Strip's own sidewalk (x > −19.6) alone
  paving(b, -118, -19.6, 722.4, 794, '#d6c8a8', '#b3a07c', 4, L1);
  paving(b, -150, -118, 758, 794, '#cdbf9e', '#a99a76', 4, L1);
  // low planters and palms along the Strip edge of the plaza, and round the buildings
  const stone = mat(0xe3d6b8, 0.75);
  let seed = 160;
  for (const [x, z] of [[-31, 730], [-31, 748], [-31, 757.4], [-31, 788], [-90, 756.5], [-104, 759], [-122, 759]] as Array<[number, number]>) {
    mg.box(stone, x, 0.3, z, 2.6, 0.6, 2.6, 0, true);
    b.collider(x - 1.3, x + 1.3, z - 1.3, z + 1.3, 0, 0.6, true);
    palmInto(mg, x, z, 6.6 + (seed % 3) * 0.6, seed++, 0.6);
  }
  // benches facing the Strip
  const wood = mat(0x7a5a38, 0.8);
  const steel = mat(0x30343a, 0.5, 0.6);
  for (const z of [759.2, 768.8]) {
    mg.box(wood, -27.4, 0.5, z, 0.6, 0.12, 2.2, 0);
    mg.box(wood, -27.7, 0.85, z, 0.12, 0.5, 2.2, 0);
    b.seat({ kind: 'bench', x: -27.4, y: 0, z, h: 0.56, yaw: Math.PI / 2 }); // facing the Strip
    mg.box(steel, -27.4, 0.22, z - 0.9, 0.5, 0.4, 0.08);
    mg.box(steel, -27.4, 0.22, z + 0.9, 0.5, 0.4, 0.08);
  }
  // lamp standards with their night pools
  const pool = lightPoolMat(true);
  for (const [x, z, yaw] of [
    [-36, 726, 1.57], [-36, 745, 1.57], [-36, 757.4, 1.57], [-36, 790, 1.57],
    [-80, 726, 0], [-100, 758, 3.14], [-120, 760, 3.14], [-90, 792, 3.14], [-120, 792, 3.14],
  ] as Array<[number, number, number]>) {
    cobraPoleInto(mg, b, x, z, yaw, 8.5, 2.6);
    const pl = new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2);
    pl.translate(x + Math.sin(yaw) * 2.6, 0.08, z + Math.cos(yaw) * 2.6);
    mg.add(pl, pool);
  }
  b.crowd.tourists.push(
    { pts: [[-62, 724], [-30, 724], [-30, 728], [-62, 728]], prop: 'camera' },
    { pts: [[-44, 770], [-30, 770], [-30, 790], [-44, 790]], prop: 'bag' },
    { pts: [[-100, 752], [-98, 740], [-100, 730], [-96, 740]], prop: 'yard-drink' },
  );
  b.zone('Mandalay Bay Plaza', -118, -19.6, 722.4, 794);
}

// ---------------------------------------------------------------- Shark Reef Aquarium

/** The hall's wall thickness, the door (6 m wide, 5.4 m tall, centred on the alcove) and the dropped ceiling. */
const SR_WALL = 0.8;
const SR_DOOR_HALF = 3;
const SR_DOOR_H = 5.4;
const SR_CEIL = 7;

function buildSharkReef(b: WorldBuilder, mg: Merger): void {
  const x0 = -82;
  const x1 = -46;
  const z0 = 730;
  const z1 = 752;
  const H = 13;
  const ax0 = -68;
  const ax1 = -60;
  const dep = 4.2;
  const sand = mat(0xcaa874, 0.88);
  const dark = mat(0x8a6a44, 0.9);
  const trim = mat(0x5e4528, 0.8);
  const teal = new THREE.MeshStandardMaterial({ color: 0x0f7f94, emissive: 0x2ad0e8, emissiveIntensity: 0.25, roughness: 0.3 });
  b.nightGlow(teal, 0.25, 1.4);

  // the building: a hollow shell. The entrance alcove is a porch; its back wall (the Sunken Temple door) leads into the hall,
  // and the strip north of the hall stays solid. Walk-in dressing: sharkReefInterior.ts (hall x −81.2…−46.8, z 735…751.2).
  const cx0 = (ax0 + ax1) / 2;
  const dz = z0 + dep;
  const zs = dz + SR_WALL;
  mg.box(sand, (x0 + ax0) / 2, H / 2, (z0 + zs) / 2, ax0 - x0, H, zs - z0, 0, true);
  mg.box(sand, (ax1 + x1) / 2, H / 2, (z0 + zs) / 2, x1 - ax1, H, zs - z0, 0, true);
  mg.box(sand, (ax0 + cx0 - SR_DOOR_HALF) / 2, H / 2, (dz + zs) / 2, cx0 - SR_DOOR_HALF - ax0, H, SR_WALL, 0, true);
  mg.box(sand, (ax1 + cx0 + SR_DOOR_HALF) / 2, H / 2, (dz + zs) / 2, ax1 - cx0 - SR_DOOR_HALF, H, SR_WALL, 0, true);
  mg.box(sand, cx0, (SR_DOOR_H + H) / 2, (dz + zs) / 2, SR_DOOR_HALF * 2, H - SR_DOOR_H, SR_WALL, 0, true);
  mg.box(sand, (ax0 + ax1) / 2, (6.5 + H) / 2, z0 + dep / 2, ax1 - ax0, H - 6.5, dep, 0, true);
  mg.box(sand, x0 + SR_WALL / 2, H / 2, (zs + z1) / 2, SR_WALL, H, z1 - zs, 0, true);
  mg.box(sand, x1 - SR_WALL / 2, H / 2, (zs + z1) / 2, SR_WALL, H, z1 - zs, 0, true);
  mg.box(sand, (x0 + x1) / 2, H / 2, z1 - SR_WALL / 2, x1 - x0, H, SR_WALL, 0, true);
  mg.box(sand, (x0 + x1) / 2, H - 0.25, (zs + z1) / 2, x1 - x0, 0.5, z1 - zs, 0, true);
  mg.box(dark, (x0 + x1) / 2, SR_CEIL + 0.2, (zs + z1) / 2, x1 - x0 - 2 * SR_WALL, 0.4, z1 - zs - SR_WALL, 0, false);
  b.collider(x0, ax0, z0, zs, 0, H, true);
  b.collider(ax1, x1, z0, zs, 0, H, true);
  b.collider(ax0, cx0 - SR_DOOR_HALF, dz, zs, 0, H, true);
  b.collider(cx0 + SR_DOOR_HALF, ax1, dz, zs, 0, H, true);
  b.collider(cx0 - SR_DOOR_HALF, cx0 + SR_DOOR_HALF, dz, zs, SR_DOOR_H, H, true);
  b.collider(ax0, ax1, z0, z0 + dep, 6.5, H, true);
  b.collider(x0, x0 + SR_WALL, zs, z1, 0, H, true);
  b.collider(x1 - SR_WALL, x1, zs, z1, 0, H, true);
  b.collider(x0, x1, z1 - SR_WALL, z1, 0, H, true);
  mg.box(trim, (x0 + x1) / 2, H + 0.3, (z0 + z1) / 2, x1 - x0 + 0.8, 0.6, z1 - z0 + 0.8);
  mg.box(dark, (x0 + x1) / 2, 0.25, z0 - 0.3, x1 - x0 + 0.6, 0.5, 0.6);
  // carved pilasters across the front and the Strip side, and a teal wave frieze
  for (let x = x0 + 1.2; x < ax0 - 0.5; x += 2.4) mg.box(dark, x, H / 2, z0 - 0.25, 0.8, H, 0.5);
  for (let x = ax1 + 1.6; x < x1 - 0.5; x += 2.4) mg.box(dark, x, H / 2, z0 - 0.25, 0.8, H, 0.5);
  for (let z = z0 + 1.6; z < z1 - 0.5; z += 2.4) mg.box(dark, x1 + 0.25, H / 2, z, 0.5, H, 0.8);
  mg.box(teal, (x0 + ax0) / 2, 11.3, z0 - 0.08, ax0 - x0 - 1, 1.2, 0.1);
  mg.box(teal, (ax1 + x1) / 2, 11.3, z0 - 0.08, x1 - ax1 - 1, 1.2, 0.1);
  mg.box(teal, x1 + 0.08, 11.3, (z0 + z1) / 2, 0.1, 1.2, z1 - z0 - 1);

  // the porch: a dark teal floor, a glowing ceiling strip, and the carved door frame into the Sunken Temple
  b.floor((ax0 + ax1) / 2, z0 + dep / 2, ax1 - ax0, dep, mat(0x14303c, 0.35, 0.3), L2);
  b.floor((x0 + x1) / 2, (zs + z1) / 2, x1 - x0 - 2 * SR_WALL, z1 - zs - SR_WALL, mat(0x14303c, 0.35, 0.3), L2);
  mg.box(teal, (ax0 + ax1) / 2, 6.35, z0 + dep / 2, ax1 - ax0 - 0.4, 0.1, dep - 0.4);
  const fx0 = cx0 - SR_DOOR_HALF;
  const fx1 = cx0 + SR_DOOR_HALF;
  mg.box(dark, fx0 - 0.3, SR_DOOR_H / 2, dz - 0.15, 0.6, SR_DOOR_H, 0.3);
  mg.box(dark, fx1 + 0.3, SR_DOOR_H / 2, dz - 0.15, 0.6, SR_DOOR_H, 0.3);
  mg.box(dark, cx0, SR_DOOR_H + 0.3, dz - 0.15, SR_DOOR_HALF * 2 + 1.2, 0.6, 0.3);
  mg.box(teal, cx0, SR_DOOR_H + 0.75, dz - 0.1, SR_DOOR_HALF * 2 + 0.4, 0.22, 0.1);
  // the shark leaping over the entrance
  const grey = mat(0x7f92a6, 0.5, 0.2);
  const belly = mat(0xe8eef2, 0.6);
  const cx = (ax0 + ax1) / 2;
  const sy = H + 2.6;
  const sz = z0 + 1.2;
  mg.add(new THREE.SphereGeometry(1, 14, 10).scale(3.2, 0.95, 0.95).rotateZ(0.14).translate(cx, sy, sz), grey);
  mg.add(new THREE.SphereGeometry(1, 12, 8).scale(2.7, 0.4, 0.8).rotateZ(0.14).translate(cx + 0.1, sy - 0.55, sz), belly);
  mg.add(new THREE.ConeGeometry(0.9, 1.9, 10).rotateZ(Math.PI / 2 + 0.14).translate(cx - 3.9, sy - 0.5, sz), grey);
  mg.add(new THREE.ConeGeometry(0.55, 1.9, 8).rotateZ(-0.35).translate(cx - 0.3, sy + 1.4, sz), grey);
  mg.add(new THREE.ConeGeometry(0.4, 1.7, 6).rotateZ(2.1).translate(cx + 0.5, sy - 1.3, sz + 0.9), grey);
  mg.add(new THREE.ConeGeometry(0.4, 1.7, 6).rotateZ(2.1).translate(cx + 0.5, sy - 1.3, sz - 0.9), grey);
  mg.add(new THREE.ConeGeometry(0.7, 2.2, 6).rotateZ(-0.6).translate(cx + 3.7, sy + 0.9, sz), grey);
  mg.add(new THREE.ConeGeometry(0.6, 1.8, 6).rotateZ(-2.4).translate(cx + 3.7, sy - 0.6, sz), grey);
  mg.beam(mat(0x30343a, 0.5, 0.6), v3(cx - 1.6, H, sz), v3(cx - 1.2, sy - 0.6, sz), 0.07, 5);
  mg.beam(mat(0x30343a, 0.5, 0.6), v3(cx + 1.6, H, sz), v3(cx + 1.2, sy - 0.6, sz), 0.07, 5);

  signBoard(b, 'SHARK REEF', '#06304a', '#eaf6ff', 7.4, 1.5, cx, 8.3, z0 - 0.12, Math.PI, 'AQUARIUM', 0.2);
  signBoard(b, 'SHARK REEF AQUARIUM', '#06304a', '#eaf6ff', 9, 1.5, x1 + 0.12, 8.2, (z0 + z1) / 2, Math.PI / 2, 'MANDALAY BAY • OPEN DAILY', 0.2);
  // the ticket booth out front
  mg.box(sand, -72, 1.3, 725.6, 2.4, 2.6, 1.6, 0, true);
  mg.box(teal, -72, 2.7, 725.6, 2.8, 0.18, 2.0);
  b.collider(-73.2, -70.8, 724.8, 726.4, 0, 2.6, true);
  looksUsable('boxoffice', -72, 723.5); // the TICKETS window faces -z
  fixtureSpot(b, {
    catalog: boxOfficeCatalog('sharkreef-box', 'Shark Reef Tickets', 'Mandalay Bay • the sunken temple, 2,000 sharks and a ray pool', ['Shark Reef Ticket', 'Adult admission, cat free if it does not chase the fish. Collectible.', 30]),
    label: 'Shark Reef Tickets',
    hint: 'a ticket, a poster',
    x: -72,
    z: 725.6,
    radius: 3.2,
  });
  signBoard(b, 'TICKETS', '#06304a', '#eaf6ff', 2.2, 0.5, -72, 2.15, 724.7, Math.PI, undefined, 0.1);
  b.zone('Shark Reef Aquarium', x0, x1, 722.4, z0 + dep);
  b.building((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, '#caa874', 'Shark Reef');
}

// ---------------------------------------------------------------- Michelob Ultra Arena

function buildArena(b: WorldBuilder, mg: Merger): void {
  const cx = -127;
  const cz = 742;
  const rx = 19;
  const rz = 15;
  const H = 20;
  const shell = mat(0x45505e, 0.4, 0.55);
  mg.add(new THREE.CylinderGeometry(1, 1, H, 56).scale(rx, 1, rz).translate(cx, H / 2, cz), shell, true);
  // ribs round the drum
  const rib = new THREE.MeshStandardMaterial({ color: 0x7a8696, emissive: 0x3a8aff, emissiveIntensity: 0.05, roughness: 0.35, metalness: 0.6 });
  b.nightGlow(rib, 0.05, 1.3);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    const px = cx + Math.cos(a) * (rx + 0.2);
    const pz = cz + Math.sin(a) * (rz + 0.2);
    mg.beam(rib, v3(px, 0.1, pz), v3(px, H - 0.2, pz), 0.2, 5);
  }
  // the roof: a shallow dome with a glowing blue rim
  mg.add(new THREE.SphereGeometry(1, 48, 8, 0, Math.PI * 2, 0, 0.95).scale(rx * 0.98, 4.2, rz * 0.98).translate(cx, H - 0.4, cz), mat(0x3a4048, 0.5, 0.5));
  const rim = new THREE.MeshStandardMaterial({ color: 0x1a3a6a, emissive: 0x4aa8ff, emissiveIntensity: 0.3, roughness: 0.3 });
  b.nightGlow(rim, 0.3, 1.8);
  mg.add(new THREE.TorusGeometry(1, 0.012, 6, 64).rotateX(Math.PI / 2).scale(rx + 0.3, 14, rz + 0.3).translate(cx, H + 0.1, cz), rim);
  // the LED crown ring, scrolling slowly
  const ledMap = ledRingTexture();
  ledMap.wrapS = THREE.RepeatWrapping;
  ledMap.repeat.set(3, 1);
  const led = glowMat(b, ledMap, 0.5, 1.5);
  const ringGeo = new THREE.CylinderGeometry(1, 1, 2.6, 64, 1, true).scale(rx + 0.45, 1, rz + 0.45);
  b.add(mesh(ringGeo, led, cx, H - 3.4, cz));
  b.every((dt) => {
    ledMap.offset.x += dt * 0.012;
  });
  // the colliders: a stack of slabs that follows the ellipse
  const dz = 3;
  for (let z = cz - rz; z < cz + rz; z += dz) {
    const zm = Math.max(Math.abs(z - cz), Math.abs(z + dz - cz));
    const k = Math.sqrt(Math.max(0, 1 - (zm / rz) ** 2));
    if (k <= 0.02) continue;
    b.collider(cx - rx * k, cx + rx * k, z, z + dz, 0, H, true);
  }

  // the entrance pavilion on the plaza side, glass front lit from inside
  const px0 = -109;
  const px1 = -102;
  const pz0 = 733;
  const pz1 = 751;
  const PH = 11;
  mg.box(mat(0x20252c, 0.45, 0.6), (px0 + px1) / 2, PH / 2, (pz0 + pz1) / 2, px1 - px0, PH, pz1 - pz0, 0, true);
  b.collider(px0, px1, pz0, pz1, 0, PH, true);
  const hall = glowMat(b, hallTexture(3, '#1a62c8', 640, 256), 0.3, 0.75);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(pz1 - pz0 - 1.6, 6.6), hall);
  glass.rotation.y = Math.PI / 2;
  glass.position.set(px1 + 0.05, 3.7, (pz0 + pz1) / 2);
  b.add(glass);
  for (let z = pz0 + 0.8; z <= pz1 - 0.7; z += 2.2) mg.box(mat(0x23262c, 0.45, 0.6), px1 + 0.1, 3.7, z, 0.12, 6.8, 0.12);
  mg.box(mat(0x23262c, 0.45, 0.6), px1 + 0.1, 0.3, (pz0 + pz1) / 2, 0.12, 0.3, pz1 - pz0 - 1.4);
  // the canopy on four columns
  mg.box(mat(0x1a1d22, 0.4, 0.6), px1 + 1.9, 7.4, (pz0 + pz1) / 2, 3.8, 0.4, pz1 - pz0);
  mg.box(rim, px1 + 3.82, 7.4, (pz0 + pz1) / 2, 0.1, 0.45, pz1 - pz0);
  for (const z of [pz0 + 1, 738.5, 745.5, pz1 - 1]) {
    mg.beam(mat(0x23262c, 0.45, 0.6), v3(px1 + 3.3, 0, z), v3(px1 + 3.3, 7.2, z), 0.2, 8);
    b.collider(px1 + 3.1, px1 + 3.5, z - 0.2, z + 0.2, 0, 7.2, true);
  }
  signBoard(b, 'MICHELOB ULTRA ARENA', '#050a14', '#ffffff', 13, 1.9, px1 + 0.14, 9.4, (pz0 + pz1) / 2, Math.PI / 2, 'LIVE SPORTS • CONCERTS • 12,000 SEATS', 0.2);
  // poster boards on the plaza
  for (const [z, t, s] of [[734.4, 'LIVE TONIGHT', 'DOORS 7 PM'], [749.6, 'ON SALE NOW', 'TICKETS AT THE BOX OFFICE']] as Array<[number, string, string]>) {
    mg.beam(mat(0x30343a, 0.5, 0.6), v3(px1 + 6.4, 0, z), v3(px1 + 6.4, 2.6, z), 0.06, 6);
    signBoard(b, t, '#0a2a6a', '#ffffff', 2.4, 2.4, px1 + 6.34, 3.5, z, Math.PI / 2, s, 0.1);
  }
  b.zone('Michelob Ultra Arena', cx - rx, px1 + 6, cz - rz, cz + rz);
  b.building(cx, cz, rx * 2, rz * 2, '#2b3037', 'Michelob Ultra Arena');
}

// ---------------------------------------------------------------- Mandalay Bay Convention Center

function buildConventionCenter(b: WorldBuilder, mg: Merger): void {
  const x0 = -140;
  const x1 = -52;
  const z0 = 762;
  const z1 = 790;
  const H = 19;
  const spec = { wall: '#7a5a34', mullion: '#c9a050', glass: '#3a2c1a', lit: '#ffd9a0', cols: 20, rows: 4, style: 1 as const, seed: 515 };
  const long = facadeMaterial(b, spec, x1 - x0, H, { metal: 0.5, rough: 0.3 });
  const short = facadeMaterial(b, { ...spec, cols: 6 }, z1 - z0, H, { metal: 0.5, rough: 0.3 });
  const roof = mat(0x4a4036, 0.8);
  const body = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, H, z1 - z0), [short, short, roof, roof, long, long]);
  body.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2);
  body.castShadow = true;
  body.receiveShadow = true;
  b.add(body);
  b.collider(x0, x1, z0, z1, 0, H, true);
  const gold = mat(0xc9a050, 0.4, 0.6);
  mg.box(gold, (x0 + x1) / 2, H + 0.3, (z0 + z1) / 2, x1 - x0 + 0.8, 0.6, z1 - z0 + 0.8);
  mg.box(mat(0x3a3028, 0.7), (x0 + x1) / 2, 0.4, z0 - 0.3, x1 - x0 + 0.6, 0.8, 0.6);
  for (let x = x0 + 10; x < x1 - 8; x += 22) mg.box(mat(0x7c828a, 0.55, 0.4), x, H + 1.3, (z0 + z1) / 2, 5, 1.6, 4);

  // the entrance pavilion on the Strip side: glass front, canopy, gold sign
  const px0 = -52;
  const px1 = -44;
  const pz0 = 768;
  const pz1 = 784;
  const PH = 13;
  mg.box(mat(0x9a7440, 0.55, 0.2), (px0 + px1) / 2, PH / 2, (pz0 + pz1) / 2, px1 - px0, PH, pz1 - pz0, 0, true);
  b.collider(px0, px1, pz0, pz1, 0, PH, true);
  mg.box(gold, (px0 + px1) / 2, PH + 0.25, (pz0 + pz1) / 2, px1 - px0 + 0.6, 0.5, pz1 - pz0 + 0.6);
  const hall = glowMat(b, hallTexture(5, '#d8a040', 512, 256), 0.3, 0.75);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(pz1 - pz0 - 1.4, 7.2), hall);
  glass.rotation.y = Math.PI / 2;
  glass.position.set(px1 + 0.05, 4.1, (pz0 + pz1) / 2);
  b.add(glass);
  for (let z = pz0 + 0.7; z <= pz1 - 0.6; z += 2.3) mg.box(gold, px1 + 0.1, 4.1, z, 0.12, 7.4, 0.12);
  mg.box(gold, px1 + 0.1, 0.35, (pz0 + pz1) / 2, 0.12, 0.3, pz1 - pz0 - 1.2);
  mg.box(gold, px1 + 3.1, 8.4, (pz0 + pz1) / 2, 6.4, 0.45, pz1 - pz0 + 1);
  const rimGlow = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc060, emissiveIntensity: 0.25, roughness: 0.4 });
  b.nightGlow(rimGlow, 0.25, 1.6);
  mg.box(rimGlow, px1 + 3.1, 8.1, (pz0 + pz1) / 2, 6.0, 0.12, pz1 - pz0 + 0.6);
  for (const z of [pz0 + 0.8, 772.5, 779.5, pz1 - 0.8]) {
    mg.beam(gold, v3(px1 + 5.8, 0, z), v3(px1 + 5.8, 8.2, z), 0.22, 8);
    b.collider(px1 + 5.58, px1 + 6.02, z - 0.22, z + 0.22, 0, 8.2, true);
  }
  signBoard(b, 'MANDALAY BAY CONVENTION CENTER', '#2a1c0c', '#f1d27a', 15, 1.9, px1 + 0.14, 11.1, (pz0 + pz1) / 2, Math.PI / 2, 'MEETINGS • EXPOS • BALLROOMS', 0.2);
  // the north face (toward the arena and the aquarium)
  signBoard(b, 'MANDALAY BAY CONVENTION CENTER', '#2a1c0c', '#f1d27a', 20, 2.4, -96, 15.4, z0 - 0.12, Math.PI, 'EXHIBIT HALLS • BALLROOMS • MEETING ROOMS', 0.2);
  b.zone('Mandalay Bay Convention Center', x0, x1, z0, z1);
  b.building((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, '#7a5a34', 'Mandalay Bay Convention Center');
}

// ---------------------------------------------------------------- wayfinding pylon on the Strip side

function buildWayfinding(b: WorldBuilder, mg: Merger): void {
  const x = -24.6;
  const z = 788;
  const steel = mat(0x30343a, 0.5, 0.6);
  mg.beam(steel, v3(x, 0, z - 2.3), v3(x, 5.4, z - 2.3), 0.09, 6);
  mg.beam(steel, v3(x, 0, z + 2.3), v3(x, 5.4, z + 2.3), 0.09, 6);
  b.collider(x - 0.15, x + 0.15, z - 2.45, z - 2.15, 0, 5.4, true);
  b.collider(x - 0.15, x + 0.15, z + 2.15, z + 2.45, 0, 5.4, true);
  signBoard(b, 'MANDALAY BAY', '#2a1c0c', '#f1d27a', 4.6, 0.8, x, 5.0, z, Math.PI / 2, undefined, 0.12);
  signBoard(b, '← CONVENTION CENTER', '#1a1208', '#f4ecd8', 4.6, 0.7, x, 4.0, z, Math.PI / 2, undefined, 0.12);
  signBoard(b, '↑ MICHELOB ULTRA ARENA', '#0a2a6a', '#ffffff', 4.6, 0.7, x, 3.2, z, Math.PI / 2, undefined, 0.12);
  signBoard(b, '→ SHARK REEF AQUARIUM', '#06304a', '#eaf6ff', 4.6, 0.7, x, 2.4, z, Math.PI / 2, undefined, 0.12);
}
