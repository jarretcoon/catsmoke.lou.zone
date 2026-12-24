// The mall itself (fremont.district.ts): its patterned paving, the barrel canopy with its moving picture, the white space frame on its columns,
// Slotzilla's tower and riders at the east end, and the carts. Everything is made in the mall's own frame (s along, t across: fremontPlan.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paintNow } from '../streaming/plainCanvas.ts';
import { Merger } from '../world/southKit.ts';
import type { WorldBuilder } from '../world/builder.ts';
import { CROSSING, MALL, mallAt } from './fremontPlan.ts';
import { adopt } from './s1Welcome.ts';

type Ctx = CanvasRenderingContext2D;

/** The mall frame inside a district: a point, and the turn that lays a box along the street. */
export interface MallFrame {
  readonly yaw: number;
  local(s: number, t: number, y?: number): [number, number, number];
  matrix: THREE.Matrix4;
}

export function mallFrame(ox: number, oz: number): MallFrame {
  const yaw = -Math.atan2(MALL.u[1], MALL.u[0]);
  return {
    yaw,
    local: (s, t, y = 0) => {
      const [x, z] = mallAt(s, t);
      return [x - ox, y, z - oz];
    },
    matrix: new THREE.Matrix4().makeTranslation(MALL.o[0] - ox, 0, MALL.o[1] - oz).multiply(new THREE.Matrix4().makeRotationY(yaw)),
  };
}

// ---------------------------------------------------------------- the canopy's arc
const APEX = 27;
const SPRING = 18;
const RADIUS = (MALL.half ** 2 + (APEX - SPRING) ** 2) / (2 * (APEX - SPRING));
const CENTRE_Y = APEX - RADIUS;
const SWEEP = Math.asin(MALL.half / RADIUS);
/** A point of the arc: `a` runs -1 (north edge) to 1 (south edge); `lift` moves it out from the screen. */
const arc = (s: number, a: number, lift = 0): THREE.Vector3 => new THREE.Vector3(s, CENTRE_Y + (RADIUS + lift) * Math.cos(a * SWEEP), (RADIUS + lift) * Math.sin(a * SWEEP));

function canvasTexture(b: DistrictBuilder, w: number, h: number, paint: (g: Ctx) => void): THREE.CanvasTexture {
  const c = b.res.canvas(w, h);
  const g = c.getContext('2d') as Ctx;
  paint(g);
  paintNow(g);
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** A small generator of the same numbers each time (builds are pure). */
function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The picture on the underside at night: four shows one after another down 210 m of canvas, which scrolls along the street. */
function paintShow(g: Ctx): void {
  const R = dice(4107);
  const W = 512;
  const part = 512;
  // 1: the name, in its red script over a night sky of stars
  let y = 0;
  const sky = g.createLinearGradient(0, 0, W, 0);
  sky.addColorStop(0, '#0a1140');
  sky.addColorStop(0.5, '#1c3a9a');
  sky.addColorStop(1, '#0a1140');
  g.fillStyle = sky;
  g.fillRect(0, y, W, part);
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 220; i++) g.fillRect(R() * W, y + R() * part, 1 + R() * 2, 1 + R() * 2);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ff3b3b';
  g.font = "italic bold 92px 'Brush Script MT', 'Segoe Script', cursive";
  g.fillText('Fremont Street', W / 2, y + 200);
  g.fillStyle = '#ffd23a';
  g.fillRect(96, y + 270, 320, 56);
  g.fillStyle = '#7a0c14';
  g.font = 'bold 40px Arial, sans-serif';
  g.fillText('EXPERIENCE', W / 2, y + 300);
  // 2: chips and cards
  y += part;
  g.fillStyle = '#10207a';
  g.fillRect(0, y, W, part);
  for (let i = 0; i < 26; i++) {
    const x = 40 + R() * (W - 80);
    const cy = y + 40 + R() * (part - 80);
    const r = 18 + R() * 30;
    if (i % 3) {
      g.fillStyle = ['#e03040', '#20a060', '#e8e8f0', '#1a1a22'][i % 4];
      g.beginPath();
      g.arc(x, cy, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#ffffff';
      g.setLineDash([r * 0.35, r * 0.35]);
      g.lineWidth = r * 0.22;
      g.beginPath();
      g.arc(x, cy, r * 0.82, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
    } else {
      g.save();
      g.translate(x, cy);
      g.rotate(R() * 6.3);
      g.fillStyle = '#f6f4ee';
      g.fillRect(-r * 0.7, -r, r * 1.4, r * 2);
      g.fillStyle = i % 2 ? '#c81828' : '#14141a';
      g.font = `bold ${Math.round(r)}px Georgia, serif`;
      g.fillText(i % 2 ? 'A♥' : 'K♠', 0, 0);
      g.restore();
    }
  }
  // 3: bubbles of light
  y += part;
  g.fillStyle = '#12082c';
  g.fillRect(0, y, W, part);
  for (let i = 0; i < 90; i++) {
    const x = R() * W;
    const cy = y + 50 + R() * (part - 100);
    const r = 8 + R() * 44;
    const hue = 180 + R() * 140;
    const glow = g.createRadialGradient(x - r * 0.3, cy - r * 0.3, 1, x, cy, r);
    glow.addColorStop(0, `hsla(${hue}, 95%, 88%, 0.95)`);
    glow.addColorStop(1, `hsla(${hue}, 90%, 52%, 0.75)`);
    g.fillStyle = glow;
    g.beginPath();
    g.arc(x, cy, r, 0, Math.PI * 2);
    g.fill();
  }
  // 4: ribbons of colour
  y += part;
  g.fillStyle = '#070a18';
  g.fillRect(0, y, W, part);
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = `hsl(${(i * 47) % 360}, 90%, 55%)`;
    g.lineWidth = 30;
    g.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const wave = y + 40 + i * 54 + Math.sin(x / 70 + i * 0.9) * 26;
      if (x) g.lineTo(x, wave);
      else g.moveTo(x, wave);
    }
    g.stroke();
  }
  // the screen is a mesh of lamps: a fine dark grid over it all
  g.fillStyle = 'rgba(0,0,0,0.28)';
  for (let k = 0; k < 2048; k += 4) g.fillRect(0, k, W, 1);
  for (let k = 0; k < W; k += 4) g.fillRect(k, 0, 1, 2048);
}

export function* buildCanopy(b: DistrictBuilder, f: MallFrame): Generator<string, void, void> {
  // --- the paving: warm stone in a diamond pattern with darker bands, wall to wall
  const paving = canvasTexture(b, 512, 512, (g) => {
    const R = dice(77);
    g.fillStyle = '#b7a48d';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = R() < 0.5 ? 'rgba(90,70,56,0.16)' : 'rgba(235,222,200,0.18)';
      g.fillRect(R() * 512, R() * 512, 3 + R() * 5, 3 + R() * 5);
    }
    g.strokeStyle = 'rgba(92,72,60,0.5)';
    g.lineWidth = 2;
    for (let k = 0; k <= 512; k += 64) {
      g.strokeRect(k, -2, 0, 516);
      g.strokeRect(-2, k, 516, 0);
    }
    g.fillStyle = '#8c6a5a';
    g.beginPath();
    g.moveTo(256, 96);
    g.lineTo(416, 256);
    g.lineTo(256, 416);
    g.lineTo(96, 256);
    g.closePath();
    g.fill();
    g.fillStyle = '#c9b79a';
    g.beginPath();
    g.moveTo(256, 160);
    g.lineTo(352, 256);
    g.lineTo(256, 352);
    g.lineTo(160, 256);
    g.closePath();
    g.fill();
    g.fillStyle = '#6f544a';
    g.fillRect(0, 0, 512, 22);
    g.fillRect(0, 0, 22, 512);
  });
  const floor = b.res.material(new THREE.MeshStandardMaterial({ map: paving, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const tile = 6.4;
  const [t0, t1] = [MALL.north - 0.2, MALL.south + 0.4];
  for (const [s0, s1] of [[-1, CROSSING.s0], [CROSSING.s1, MALL.length + 1]]) {
    const ground = new THREE.PlaneGeometry(s1 - s0, t1 - t0).rotateX(-Math.PI / 2).translate((s0 + s1) / 2, 0.035, (t0 + t1) / 2);
    const at = ground.getAttribute('position');
    const uv = ground.getAttribute('uv');
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / tile, at.getZ(i) / tile);
    ground.applyMatrix4(f.matrix);
    const paved = new THREE.Mesh(b.res.geometry(ground), floor);
    paved.receiveShadow = true;
    b.add(paved);
  }
  yield 'paving';

  // --- the screen: a barrel over the whole street, silver by day, the show at night
  const lattice = canvasTexture(b, 64, 64, (g) => {
    g.fillStyle = '#d9dee6';
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#939bab';
    g.lineWidth = 3;
    g.strokeRect(0, 0, 64, 64);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(64, 64);
    g.moveTo(64, 0);
    g.lineTo(0, 64);
    g.stroke();
  });
  lattice.repeat.set(14, 180);
  const show = canvasTexture(b, 512, 2048, paintShow);
  show.wrapS = THREE.ClampToEdgeWrapping;
  show.repeat.set(1, 2);
  const screen = b.res.material(new THREE.MeshStandardMaterial({ map: lattice, emissiveMap: show, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide }));
  b.nightGlow(screen, 0, 0.85);
  const along = 85;
  const across = 16;
  const pos: number[] = [];
  const tex: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= along; i++) {
    const s = (MALL.length * i) / along;
    for (let j = 0; j <= across; j++) {
      const p = arc(s, (2 * j) / across - 1);
      pos.push(p.x, p.y, p.z);
      tex.push(j / across, 1 - s / MALL.length);
    }
  }
  for (let i = 0; i < along; i++) {
    for (let j = 0; j < across; j++) {
      const k = i * (across + 1) + j;
      index.push(k, k + across + 1, k + 1, k + 1, k + across + 1, k + across + 2);
    }
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shell.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  shell.setIndex(index);
  shell.applyMatrix4(f.matrix);
  shell.computeVertexNormals();
  const canopy = new THREE.Mesh(b.res.geometry(shell), screen);
  canopy.name = 'fremont-canopy';
  b.add(canopy);
  b.every((dt) => {
    show.offset.y = (show.offset.y + dt * 0.012) % 1;
  });
  yield 'screen';

  // --- the white space frame: arches and purlins just under the screen, a second layer above it, and the columns that carry it
  const white = b.res.material(new THREE.MeshStandardMaterial({ color: 0xeef0f4, roughness: 0.45, metalness: 0.3, emissive: 0xdfe6f4, emissiveIntensity: 0.16 }));
  b.nightGlow(white, 0.16, 0.05);
  const frame = new Merger();
  const beam = (a: THREE.Vector3, c: THREE.Vector3, r: number, seg = 4): void => {
    const g = new THREE.CylinderGeometry(r, r, a.distanceTo(c), seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()));
    g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
    g.applyMatrix4(f.matrix);
    frame.add(g, white);
  };
  const ribs = 60;
  for (let i = 0; i <= ribs; i++) {
    const s = (MALL.length * i) / ribs;
    const end = i === 0 || i === ribs;
    for (let j = 0; j < 8; j++) {
      const [a, c] = [j / 4 - 1, (j + 1) / 4 - 1];
      beam(arc(s, a, -0.25), arc(s, c, -0.25), end ? 0.4 : 0.09);
      if (i % 2 === 0) {
        beam(arc(s, a, 1.3), arc(s, c, 1.3), end ? 0.3 : 0.08);
        beam(arc(s, a, -0.25), arc(s, a, 1.3), 0.06);
        if (i < ribs) beam(arc(s, a, 1.3), arc(s + (MALL.length / ribs) * 2, c, 1.3), 0.05);
      }
    }
  }
  for (const a of [-1, -0.66, -0.33, 0, 0.33, 0.66, 1]) {
    beam(arc(0, a, -0.25), arc(MALL.length, a, -0.25), Math.abs(a) === 1 ? 0.28 : 0.08, 6);
    beam(arc(0, a, 1.3), arc(MALL.length, a, 1.3), 0.09);
  }
  yield 'frame';

  const T = 8.6;
  const under = (s: number, t: number): THREE.Vector3 => new THREE.Vector3(s, CENTRE_Y + Math.sqrt((RADIUS - 0.25) ** 2 - t * t), t);
  for (let s = 14; s <= 406; s += 28) {
    if (s > 196 && s < 224) continue; // the corners of Casino Center stay open
    for (const side of [-1, 1]) {
      const t = side * T;
      beam(new THREE.Vector3(s, 0, t), new THREE.Vector3(s, 1.1, t), 0.55, 10);
      beam(new THREE.Vector3(s, 0, t), under(s, t), 0.3, 8);
      for (const ds of [-7, 7]) {
        for (const dt of [-3.2, 3.2]) beam(new THREE.Vector3(s, 13.5, t), under(s + ds, t + dt), 0.11);
      }
      const [x, , z] = f.local(s, t);
      b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 17, true);
    }
  }
  adopt(b, frame.flush(b as WorldBuilder));
  yield 'columns';

  // --- the lamps under it at night: a warm pool every 60 m
  for (let s = 30; s < MALL.length; s += 60) {
    const [x, , z] = f.local(s, 0);
    b.light(0xffd9b0, 5, 28, x, 7, z, 0);
  }
}

/** A zip-line rider: flat out under the cable, arms ahead. */
function rider(b: DistrictBuilder, shirt: THREE.Material, skin: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const part = (m: THREE.Material, w: number, h: number, d: number, x: number, y: number): void => {
    const mesh = new THREE.Mesh(b.res.geometry(new THREE.BoxGeometry(w, h, d)), m);
    mesh.position.set(x, y, 0);
    g.add(mesh);
  };
  part(shirt, 1.0, 0.36, 0.44, 0, -0.75);
  part(skin, 0.3, 0.3, 0.3, -0.68, -0.7);
  part(shirt, 0.6, 0.16, 0.3, 0.75, -0.8);
  part(skin, 0.06, 0.7, 0.06, 0, -0.3);
  return g;
}

/** Slotzilla: the zip lines out of the slot-machine tower at the east end, with people riding down them. The tower's face is painted (fremontFronts.ts). */
export function* buildSlotzilla(b: DistrictBuilder, f: MallFrame): Generator<string, void, void> {
  const [s0, s1, half, top] = [487, 505, 5.5, 34];
  const merger = new Merger();
  const body = b.res.material(new THREE.MeshStandardMaterial({ color: 0x4a2018, roughness: 0.6, metalness: 0.2 }));
  const gold = b.res.material(new THREE.MeshStandardMaterial({ color: 0xc89a34, roughness: 0.35, metalness: 0.75, emissive: 0x6a4a10, emissiveIntensity: 0 }));
  b.nightGlow(gold, 0, 0.5);
  const cable = b.res.material(new THREE.MeshStandardMaterial({ color: 0x3a3c42, roughness: 0.4, metalness: 0.8 }));
  const box = (m: THREE.Material, s: number, y: number, t: number, ds: number, h: number, dt: number): void => {
    const g = new THREE.BoxGeometry(ds, h, dt).translate(s, y, t);
    g.applyMatrix4(f.matrix);
    merger.add(g, m, true);
  };
  box(body, (s0 + s1) / 2, top / 2, 0, s1 - s0, top, half * 2);
  for (const y of [5, 12, 20, 27, top]) box(gold, (s0 + s1) / 2, y, 0, s1 - s0 + 0.5, 0.5, half * 2 + 0.5);
  for (const ds of [0, s1 - s0]) for (const t of [-half, half]) box(gold, s0 + ds, top / 2, t, 0.6, top, 0.6);
  for (let t = -half; t <= half; t += 1.1) box(gold, s0 - 0.1, top + 1.1, t, 0.12, 1.8, 0.12);
  box(gold, s0 - 0.1, top + 2.05, 0, 0.16, 0.16, half * 2);
  // the two lines: the low one from the middle deck, the high one from the top, both down Fremont under the canopy
  const lines = [
    { from: [486.5, 23, -2.6], to: [150, 12, -2.6] },
    { from: [486.5, 23, 2.6], to: [150, 12, 2.6] },
  ] as const;
  for (const l of lines) {
    const a = new THREE.Vector3(...l.from);
    const c = new THREE.Vector3(...l.to);
    const g = new THREE.CylinderGeometry(0.035, 0.035, a.distanceTo(c), 4, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()));
    g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
    g.applyMatrix4(f.matrix);
    merger.add(g, cable);
    const roof = CENTRE_Y + Math.sqrt(RADIUS ** 2 - l.to[2] ** 2); // hung from the canopy, not from air
    box(cable, l.to[0], (l.to[1] + roof) / 2, l.to[2], 0.14, roof - l.to[1], 0.14);
  }
  adopt(b, merger.flush(b as WorldBuilder));
  for (const ds of [3, 9, 15]) {
    const [x, , z] = f.local(s0 + ds, 0);
    b.collider(x - 4.6, x + 4.6, z - 4.6, z + 4.6, 0, top, true);
  }
  yield 'tower';
  const skin = b.res.material(new THREE.MeshStandardMaterial({ color: 0xd8a080, roughness: 0.8 }));
  const shirts = [0xe03a30, 0x2a7ad0, 0x30a060, 0xe8a020].map((color) => b.res.material(new THREE.MeshStandardMaterial({ color, roughness: 0.7 })));
  const riders = shirts.map((m, i) => {
    const g = rider(b, m, skin);
    g.rotation.y = f.yaw;
    b.add(g);
    return { g, line: lines[i % 2], phase: i / shirts.length };
  });
  const move = (t: number): void => {
    for (const r of riders) {
      const u = (t / 26 + r.phase) % 1;
      const [from, to] = [r.line.from, r.line.to];
      r.g.position.set(...f.local(from[0] + (to[0] - from[0]) * u, from[2], from[1] + (to[1] - from[1]) * u));
    }
  };
  move(0);
  b.every((_dt, t) => move(t));
}
