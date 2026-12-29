// Maverick Helicopters' base beside the private terminal, on the map's own outline of it. Its looks are from the company's photographs: to the street, pale panels
// and two blocks of ledge stone under slanting metal roofs, a WELCOME over the doors and a date palm in a round stone bed; to the field, one long front of glass
// with the lounge lit behind it, and over it the lit metal band with the name.
import * as THREE from 'three';
import { makeRng } from '../streaming/rng.ts';
import { palms } from '../world/gardenKit.ts';
import { door, lid, panel, solid } from './airportSignature.ts';
import type { Kit } from './airportSignature.ts';
import type { Pt } from './airportPlan.ts';

const WALL = 5;
const BAND: readonly [number, number] = [4.15, 6.05];

type G = CanvasRenderingContext2D;
/** The company's sign: a helicopter from the side, its nose to the left. `w` wide, from (x, y). */
function emblem(g: G, x: number, y: number, w: number, ink: string): void {
  const u = w / 100;
  g.save();
  g.translate(x, y);
  g.scale(u, u);
  g.fillStyle = g.strokeStyle = ink;
  g.beginPath();
  g.ellipse(24, 26, 19, 11, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(34, 17);
  g.lineTo(84, 20);
  g.lineTo(86, 24);
  g.lineTo(38, 34);
  g.fill();
  g.fillRect(20, 10, 22, 7);
  g.lineWidth = 3;
  g.beginPath();
  g.arc(90, 20, 8, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(84, 14);
  g.lineTo(94, 2);
  g.lineTo(98, 2);
  g.lineTo(96, 16);
  g.fill();
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(-16, 5);
  g.lineTo(74, 5);
  g.moveTo(29, 5);
  g.lineTo(29, 12);
  g.moveTo(4, 44);
  g.lineTo(46, 44);
  g.moveTo(16, 36);
  g.lineTo(14, 44);
  g.moveTo(34, 36);
  g.lineTo(36, 44);
  g.stroke();
  g.restore();
}

/** A picture on a canvas, as a texture. */
function drawn(k: Kit, w: number, h: number, draw: (g: G) => void, repeat = false): THREE.Texture {
  const canvas = k.b.res.canvas(w, h);
  draw(canvas.getContext('2d') as G);
  const t = k.b.res.texture(new THREE.CanvasTexture(canvas));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Ledge stone: thin courses of split tan and brown stones, no joint wider than a shadow. */
function ledgeStone(g: G): void {
  const rnd = makeRng(6075);
  g.fillStyle = '#4a3a2c';
  g.fillRect(0, 0, 512, 512);
  const tones = [[176, 141, 104], [150, 113, 79], [194, 163, 124], [131, 100, 74], [165, 137, 112], [120, 104, 92], [186, 148, 100]];
  for (let y = 0; y < 512; ) {
    const h = Math.min(512 - y, 12 + Math.floor(rnd() * 13));
    for (let x = -Math.floor(rnd() * 60); x < 512; ) {
      const w = 34 + Math.floor(rnd() * 84);
      const [r, gg, b] = tones[Math.floor(rnd() * tones.length)];
      const l = 0.82 + rnd() * 0.32;
      g.fillStyle = `rgb(${(r * l) | 0},${(gg * l) | 0},${(b * l) | 0})`;
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle = 'rgba(255,240,214,0.2)';
      g.fillRect(x + 1, y + 1, w - 2, 2);
      g.fillStyle = 'rgba(30,18,8,0.32)';
      g.fillRect(x + 1, y + h - 4, w - 2, 3);
      x += w;
    }
    y += h;
  }
}

/** What is seen through the glass: a warm lounge with its lamps, racks of shirts, a long counter, people on sofas. */
function lounge(g: G): void {
  const rnd = makeRng(130);
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#caa877');
  sky.addColorStop(0.3, '#b48a58');
  sky.addColorStop(0.72, '#6d4b2e');
  sky.addColorStop(1, '#3a2719');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 26; i++) {
    const [x, y] = [20 + i * 39, 16 + (i % 3) * 9];
    const r = g.createRadialGradient(x, y, 1, x, y, 26);
    r.addColorStop(0, 'rgba(255,246,220,0.95)');
    r.addColorStop(1, 'rgba(255,226,170,0)');
    g.fillStyle = r;
    g.fillRect(x - 26, y - 26, 52, 52);
  }
  for (const [x, w, c] of [[60, 130, '#2f4b5e'], [420, 90, '#7a2424'], [770, 150, '#39526b']] as const) {
    g.fillStyle = c;
    g.fillRect(x, 58, w, 62);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    for (let q = 0; q < 4; q++) g.fillRect(x + 10, 68 + q * 12, w * (0.35 + rnd() * 0.45), 4);
  }
  g.fillStyle = '#4d3522';
  g.fillRect(230, 150, 170, 62);
  g.fillStyle = '#d9c39a';
  g.fillRect(226, 144, 178, 8);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = ['#b5312f', '#e8e2d4', '#28415a', '#c98b2c', '#55606a'][Math.floor(rnd() * 5)];
    g.fillRect(560 + (i % 20) * 9, 128 + Math.floor(i / 20) * 38, 7, 30);
  }
  for (let i = 0; i < 12; i++) {
    const x = 20 + rnd() * 980;
    g.fillStyle = ['#23262c', '#5d2b2b', '#2c3b4d', '#6b6152'][i % 4];
    g.beginPath();
    g.ellipse(x, 196, 9, 24, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = ['#d8a988', '#9c6b4b', '#6f4a35'][i % 3];
    g.beginPath();
    g.arc(x, 166, 7, 0, Math.PI * 2);
    g.fill();
  }
}

export function buildMaverick(k: Kit, ring: readonly Pt[]): void {
  const { b, o, mg } = k;
  // the long sides: the street's from its north corner, the field's from its own
  const west = { a: ring[0], c: ring[3], n: [-1, 0.016] as Pt };
  const east = { a: ring[1], c: ring[2], n: [1, -0.016] as Pt };
  const on = (f: typeof west, s: number, out = 0): Pt => {
    const len = Math.hypot(f.c[0] - f.a[0], f.c[1] - f.a[1]);
    return [f.a[0] + ((f.c[0] - f.a[0]) * s) / len + f.n[0] * out, f.a[1] + ((f.c[1] - f.a[1]) * s) / len + f.n[1] * out];
  };
  const LEN = Math.hypot(west.c[0] - west.a[0], west.c[1] - west.a[1]);
  const pale = drawn(k, 256, 256, (g) => {
    g.fillStyle = '#d9c3b0';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(120,92,74,0.55)';
    for (const y of [0, 128]) g.fillRect(0, y, 256, 3);
    g.fillRect(0, 0, 3, 256);
    g.fillStyle = 'rgba(255,244,232,0.5)';
    for (const y of [3, 131]) g.fillRect(3, y, 253, 2);
  }, true);
  const wall = b.res.material(new THREE.MeshStandardMaterial({ map: pale, roughness: 0.9, side: THREE.DoubleSide }));
  const stone = b.res.material(new THREE.MeshStandardMaterial({ map: drawn(k, 512, 512, ledgeStone, true), roughness: 0.95, side: THREE.DoubleSide }));
  const metal = k.mat(0xb9bdc1, 0.4, 0.55);
  const dark = k.mat(0x3b3f44, 0.5, 0.4);
  const white = k.mat(0xe6e8ea, 0.45, 0.4);
  const tinted = b.res.material(new THREE.MeshStandardMaterial({ color: 0x1b2a34, roughness: 0.08, metalness: 0.7, emissive: 0xffd9a4, emissiveIntensity: 0, side: THREE.DoubleSide }));
  b.nightGlow(tinted, 0.02, 0.32);

  const at = (m: THREE.Material, p: Pt, y: number, w: number, h: number, d: number, n: Pt, cast = false): void => mg.box(m, p[0] - o[0], y, p[1] - o[1], w, h, d, Math.atan2(n[0], n[1]), cast);

  // ---- the shell and its flat roof
  for (const [a, c, n] of [[ring[0], ring[4], west.n], [ring[4], ring[3], west.n], [ring[0], ring[1], [0, -1]], [ring[3], ring[2], [0, 1]]] as Array<[Pt, Pt, Pt]>) {
    panel(k, wall, a, c, 0, WALL, n, 2.6);
    panel(k, metal, a, c, WALL, WALL + 0.35, n, 3.2, 0.1);
  }
  lid(k, k.mat(0xb4b1a8, 0.95), ring, WALL + 0.1);
  solid(b, ring, o, BAND[1]);

  // ---- to the field: glass from end to end, the lit band over it
  const inside = drawn(k, 1024, 256, lounge, true);
  const front = b.res.material(new THREE.MeshStandardMaterial({ map: inside, emissiveMap: inside, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide }));
  b.nightGlow(front, 0.25, 0.85);
  const glass = new THREE.PlaneGeometry(LEN - 0.8, BAND[0] - 0.25);
  {
    const uv = glass.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4);
    const p = on(east, LEN / 2, 0.02);
    glass.rotateY(Math.atan2(...east.n));
    glass.translate(p[0] - o[0], (BAND[0] + 0.25) / 2, p[1] - o[1]);
    mg.add(glass, front);
  }
  panel(k, dark, on(east, 0), on(east, LEN), 0, 0.27, east.n, 3.2, 0.05);
  for (let s = 0.4; s < LEN; s += 1.98) at(white, on(east, s, 0.07), BAND[0] / 2, 0.07, BAND[0], 0.12, east.n);
  for (const y of [1.15, 2.7]) at(white, on(east, LEN / 2, 0.07), y, LEN - 0.8, 0.06, 0.1, east.n);
  panel(k, metal, on(east, 0), on(east, LEN), ...BAND, east.n, 3.2, 0.3);
  at(metal, on(east, LEN / 2, 0.15), BAND[0], LEN, 0.06, 0.32, east.n);
  at(metal, on(east, LEN / 2, 0.15), BAND[1], LEN, 0.06, 0.34, east.n);
  const name = drawn(k, 2048, 112, (g) => {
    g.fillStyle = '#8f9599';
    g.fillRect(0, 0, 2048, 112);
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.font = 'bold 82px "Trebuchet MS", "Futura", sans-serif';
    (g as G & { letterSpacing?: string }).letterSpacing = '30px';
    for (const [ink, blur] of [['#ffffff', 26], ['#ffffff', 12], ['#14171a', 0]] as const) {
      g.shadowColor = '#ffffff';
      g.shadowBlur = blur;
      emblem(g, 60, 30, 150, ink);
      g.fillStyle = ink;
      g.fillText('MAVERICK HELICOPTERS', 262, 60, 1740);
    }
    g.shadowBlur = 0;
  });
  const band = b.res.material(new THREE.MeshStandardMaterial({ map: name, emissiveMap: name, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.5, metalness: 0.2 }));
  b.nightGlow(band, 0, 1);
  const plate = new THREE.PlaneGeometry(33.5, 1.83);
  {
    const p = on(east, 31, 0.33);
    plate.rotateY(Math.atan2(...east.n));
    plate.translate(p[0] - o[0], (BAND[0] + BAND[1]) / 2, p[1] - o[1]);
    mg.add(plate, band);
  }
  // the way out to the pads, under a flat canopy with its lamps
  const lamp = b.res.material(new THREE.MeshStandardMaterial({ color: 0xfff1d2, emissive: 0xffe2ae, emissiveIntensity: 0.1 }));
  b.nightGlow(lamp, 0.1, 2.4);
  at(metal, on(east, 25, 1.35), 3.32, 9, 0.34, 2.6, east.n, true);
  for (const s of [21.8, 23.9, 26.1, 28.2]) at(lamp, on(east, s, 1.6), 3.14, 0.24, 0.03, 0.24, east.n);
  door(k, on(east, 25, 0.1), east.n, 'ap-maverick-desk', 'Maverick Helicopters front desk', 'caps and little helicopters');
  for (const s of [20.6, 29.4]) at(white, on(east, s, 2.5), 1.66, 0.12, 3.32, 0.12, east.n);
  for (let s = 32; s < LEN - 6; s += 6.4) {
    // the rail that keeps the guests off the pads
    at(metal, on(east, s, 3.4), 1.02, 5.2, 0.06, 0.06, east.n);
    at(metal, on(east, s, 3.4), 0.55, 5.2, 0.04, 0.04, east.n);
    for (const q of [-2.55, 0, 2.55]) at(metal, on(east, s + q, 3.4), 0.52, 0.06, 1.04, 0.06, east.n);
    const [x, z] = on(east, s, 3.4);
    b.collider(x - o[0] - 0.08, x - o[0] + 0.08, z - o[1] - 2.6, z - o[1] + 2.6, 0, 1.05, true);
  }

  // ---- to the street: two blocks of stone, each under a roof that slants up to the south
  const block = (s0: number, w: number, main: boolean): void => {
    const out = main ? 2.4 : 1.6;
    const low = main ? 6.3 : 5.7;
    const high = main ? 8.7 : 7.2;
    const [L, R] = [on(west, s0, out), on(west, s0 + w, out)];
    const [Lb, Rb] = [on(west, s0), on(west, s0 + w)];
    const pier = main ? 2.1 : 1.3;
    const open = main ? 5.6 : 4.4;
    // front: a pier at each side, and stone over the opening up to the slant
    const top = (s: number): number => low + ((high - low) * s) / w;
    const face = (sa: number, sb: number, y0: number): void => {
      const [p, q] = [on(west, s0 + sa, out), on(west, s0 + sb, out)];
      const g = new THREE.BufferGeometry();
      const v = [[p, y0, sa], [q, y0, sb], [q, top(sb), sb], [p, top(sa), sa]] as Array<[Pt, number, number]>;
      g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap(([c, y]) => [c[0] - o[0], y, c[1] - o[1]]), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap(([, y, s]) => [s / 2.2, y / 2.2]), 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      mg.add(g, stone, true);
    };
    face(0, pier, 0);
    face(w - pier, w, 0);
    face(pier, w - pier, open);
    panel(k, stone, Lb, L, 0, low, [0, -1], 2.2);
    panel(k, stone, R, Rb, 0, high, [0, 1], 2.2);
    // set back in it: dark windows with their white bars, the metal band, the doors
    const back = out - 0.45;
    panel(k, tinted, on(west, s0 + pier, back), on(west, s0 + w - pier, back), 0.05, open, west.n);
    for (const sa of [pier, w - pier]) panel(k, stone, on(west, s0 + sa, back), on(west, s0 + sa, out), 0, open, [0, sa === pier ? 1 : -1], 2.2);
    const mid = s0 + w / 2;
    const wide = w - pier * 2;
    for (let q = 0; q <= 4; q++) at(white, on(west, s0 + pier + (wide * q) / 4, back + 0.05), (3.75 + open) / 2, 0.06, open - 3.75, 0.08, west.n);
    for (const y of [4.3, 4.85]) at(white, on(west, mid, back + 0.05), y, wide, 0.05, 0.08, west.n);
    at(metal, on(west, mid, out - 0.05), 3.3, wide + 0.2, 0.9, 0.7, west.n, true);
    if (main) {
      const hello = drawn(k, 512, 128, (g) => {
        g.fillStyle = '#b9bdc1';
        g.fillRect(0, 0, 512, 128);
        emblem(g, 178, 12, 150, '#22262a');
        g.fillStyle = '#22262a';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = 'bold 42px "Trebuchet MS", sans-serif';
        (g as G & { letterSpacing?: string }).letterSpacing = '6px';
        g.fillText('WELCOME', 256, 104);
      });
      const m = b.res.material(new THREE.MeshStandardMaterial({ map: hello, emissiveMap: hello, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.5 }));
      b.nightGlow(m, 0, 0.55);
      const p = on(west, mid, out + 0.32);
      const g = new THREE.PlaneGeometry(3.5, 0.875);
      g.rotateY(Math.atan2(...west.n));
      g.translate(p[0] - o[0], 3.3, p[1] - o[1]);
      mg.add(g, m);
      door(k, on(west, mid, back + 0.02), west.n, 'ap-maverick-desk', 'Maverick Helicopters front desk', 'caps and little helicopters');
    }
    for (const sa of [pier / 2, w - pier / 2]) {
      at(dark, on(west, s0 + sa, out + 0.1), 2.35, 0.24, 0.5, 0.2, west.n);
      at(lamp, on(west, s0 + sa, out + 0.2), 2.35, 0.14, 0.36, 0.06, west.n);
    }
    // the roof: a thin metal slab, out over the front and the high side
    const slab = new THREE.BoxGeometry(Math.hypot(w + 2.6, (high - low) * ((w + 2.6) / w)), 0.32, out + 5.4);
    slab.rotateZ(Math.atan2(high - low, w));
    slab.rotateY(Math.atan2(...west.n));
    const c = on(west, mid + 0.5, out / 2 - 1.2);
    slab.translate(c[0] - o[0], (low + high) / 2 + 0.3, c[1] - o[1]);
    mg.add(slab, metal, true);
    const xs = [L[0], R[0], Lb[0], Rb[0]].map((x) => x - o[0]);
    b.collider(Math.min(...xs), Math.max(...xs), L[1] - o[1], R[1] - o[1], 0, low, true);
  };
  block(20, 12, true);
  block(54, 8, false);

  // ---- before it: brick paving, clipped hedges, and the date palm in its round stone bed
  const brick = drawn(k, 256, 256, (g) => {
    const rnd = makeRng(12);
    g.fillStyle = '#7d7065';
    g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 16; j++) {
      for (let i = -1; i < 8; i++) {
        const l = 0.86 + rnd() * 0.26;
        g.fillStyle = `rgb(${(172 * l) | 0},${(148 * l) | 0},${(130 * l) | 0})`;
        g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14);
      }
    }
  }, true);
  const paved = b.res.material(new THREE.MeshStandardMaterial({ map: brick, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  const floor = (x0: number, x1: number, z0: number, z1: number): void => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / 1.6, (uv.getY(i) * (z1 - z0)) / 1.6);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2 - o[0], 0.02, (z0 + z1) / 2 - o[1]);
    mg.add(g, paved);
  };
  floor(79.6, 84.4, 3964, 4004.5);
  floor(69.5, 84.6, 4004.5, 4034);
  // and concrete from the glass to the field's own
  lid(k, k.mat(0xb7b5ae, 0.95), [[100.5, 3962.5], [106.5, 3962.5], [106.5, 4048.5], [101.5, 4048.5]], 0.01);
  const hedge = b.res.material(new THREE.MeshStandardMaterial({ color: 0x3f5a2b, roughness: 1 }));
  hedge.userData.soft = true;
  const bush = (p: Pt, w: number, d: number): void => at(hedge, p, 0.45, w, 0.9, d, west.n, true);
  bush(on(west, 10, 0.75), 17, 1);
  bush(on(west, 42.5, 0.75), 18, 1);
  for (const s of [18.6, 33.4]) bush(on(west, s, 1.7), 1.5, 1.3);
  bush(on(west, 66, 0.75), 6, 1);
  const bed: Pt = [75.6, 4021];
  const wallRing = new THREE.CylinderGeometry(2.35, 2.35, 0.62, 28, 1, true);
  const uv = wallRing.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.7, uv.getY(i) * 0.28);
  mg.at(stone, wallRing, bed[0] - o[0], 0.31, bed[1] - o[1]);
  mg.at(k.mat(0xc9b699, 0.9), new THREE.TorusGeometry(2.28, 0.14, 6, 28).rotateX(Math.PI / 2), bed[0] - o[0], 0.64, bed[1] - o[1]);
  mg.at(k.mat(0x4b3a2c, 1), new THREE.CircleGeometry(2.3, 24).rotateX(-Math.PI / 2), bed[0] - o[0], 0.55, bed[1] - o[1]);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    mg.at(hedge, new THREE.IcosahedronGeometry(0.42, 1).scale(1, 0.7, 1), bed[0] + Math.cos(a) * 1.7 - o[0], 0.72, bed[1] + Math.sin(a) * 1.7 - o[1]);
  }
  b.collider(bed[0] - o[0] - 2.1, bed[0] - o[0] + 2.1, bed[1] - o[1] - 2.1, bed[1] - o[1] + 2.1, 0, 0.66);
  palms(b, [[bed[0] - o[0], bed[1] - o[1], 7.5, 'date']], 6075);
  b.building(93 - o[0], 4006 - o[1], 20, 80, '#d9c3b0', 'Helicopters');
}
