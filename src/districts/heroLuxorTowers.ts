// The two stepped towers north of the pyramid (black glass, flat white roofs) on their 20 m white base, and the obelisk with LUXOR down its faces at
// the Boulevard. Footprints and heights are the map's (heroLuxorPlan.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { fitFont, font } from '../world/signKit.ts';
import { OBELISK, ORIGIN, PODIUM, PODIUM_BOXES, PODIUM_HEIGHT, towerParts } from './heroLuxorPlan.ts';
import { lit, mesh, metreUv, picture, slab, std } from './heroLuxorKit.ts';
import { facadeSheets, sheetFor } from './facadePaint.ts';

export function buildTowers(b: DistrictBuilder): void {
  // ---- tower glass: sixteen floors by sixteen bays a picture, some rooms lit at night
  const FLOOR = 3.3;
  const BAY = 3;
  const rooms: boolean[] = [];
  for (let i = 0; i < 256; i++) rooms.push(b.rand() < 0.3);
  const day = picture(b, 256, 256, (g) => {
    g.fillStyle = '#14161d';
    g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 16; i++) {
        const v = b.rand();
        g.fillStyle = `rgb(${Math.round(24 + v * 10)},${Math.round(27 + v * 10)},${Math.round(36 + v * 12)})`;
        g.fillRect(i * 16 + 1, j * 16 + 3, 14, 12);
        g.fillStyle = 'rgba(150,170,205,0.12)'; // sky in the head of each pane, a dark bar down its middle
        g.fillRect(i * 16 + 1, j * 16 + 3, 14, 4.5);
        g.fillStyle = 'rgba(0,0,0,0.5)';
        g.fillRect(i * 16 + 7.7, j * 16 + 3, 0.6, 12);
        g.fillStyle = 'rgba(190,196,210,0.14)';
        g.fillRect(i * 16, j * 16 + 2, 16, 0.6);
      }
    }
  }, true, 3);
  const night = picture(b, 256, 256, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 256, 256);
    rooms.forEach((on, i) => {
      if (!on) return;
      g.fillStyle = b.rand() < 0.7 ? '#e9b86a' : '#c8d8ff';
      g.fillRect((i % 16) * 16 + 2, Math.floor(i / 16) * 16 + 5, 12, 8);
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect((i % 16) * 16 + 7.7, Math.floor(i / 16) * 16 + 5, 0.6, 8);
    });
  }, true, 2);
  const glass = lit(b, { map: day, emissiveMap: night, roughness: 0.18, metalness: 0.65, envMapIntensity: 1.05 }, 0, 1.1);
  const roof = std(b, { color: 0xe9e6de, roughness: 0.85 });
  for (const p of towerParts()) {
    const x0 = p.x0 - ORIGIN.x;
    const x1 = p.x1 - ORIGIN.x;
    const z0 = p.z0 - ORIGIN.z;
    const z1 = p.z1 - ORIGIN.z;
    const o = slab(b, x0, x1, PODIUM_HEIGHT, p.h - 0.9, z0, z1, glass);
    metreUv(o.geometry, BAY * 16, FLOOR * 16);
    slab(b, x0, x1, p.h - 0.9, p.h, z0, z1, roof);
    b.collider(x0, x1, z0, z1, PODIUM_HEIGHT, p.h, true);
  }

  // ---- the base: the mapped outline, white concrete with rows of windows
  const [cells, glow] = facadeSheets(b, { wall: '#d8d3c6', glass: '#2a313c', trim: '#b9b3a4', pattern: 'punched', bayW: 4, floorH: 4, lit: 0.35, light: '#d9a75a' }, sheetFor(true));
  const concrete = lit(b, { map: cells, emissiveMap: glow, roughness: 0.9 }, 0, 0.9);
  const shape = new THREE.Shape(PODIUM.map(([x, z]) => new THREE.Vector2(x - ORIGIN.x, -(z - ORIGIN.z))));
  const podium = new THREE.ExtrudeGeometry(shape, { depth: PODIUM_HEIGHT, bevelEnabled: false });
  podium.rotateX(-Math.PI / 2); // shape (x, -z) and depth become (x, z) on the ground and height
  const flat = podium.toNonIndexed();
  flat.computeVertexNormals();
  metreUv(flat, 16, 16);
  flat.clearGroups();
  mesh(b, flat, concrete);
  for (const [x0, x1, z0, z1] of PODIUM_BOXES) b.collider(x0 - ORIGIN.x, x1 - ORIGIN.x, z0 - ORIGIN.z, z1 - ORIGIN.z, 0, PODIUM_HEIGHT, true);

  // closed doors at the foot of the base, on its two open ends
  const leaf = std(b, { color: 0x23262c, roughness: 0.3, metalness: 0.7 });
  const frame = std(b, { color: 0xb08d4a, roughness: 0.35, metalness: 0.8 });
  const doors = (x: number, z: number, alongX: boolean, out: number) => {
    const at = (u0: number, u1: number, y0: number, y1: number, d: number, m: THREE.Material) => {
      if (alongX) slab(b, x + u0, x + u1, y0, y1, Math.min(z, z + out * d), Math.max(z, z + out * d), m);
      else slab(b, Math.min(x, x + out * d), Math.max(x, x + out * d), y0, y1, z + u0, z + u1, m);
    };
    at(-3.6, 3.6, 0, 3.2, 0.12, leaf);
    for (let u = -3.6; u <= 3.61; u += 1.8) at(u - 0.06, u + 0.06, 0, 3.2, 0.2, frame);
    at(-3.9, 3.9, 3.2, 3.6, 0.5, frame);
    for (const u of [-2.9, -2.5, -1.1, -0.7, 0.7, 1.1, 2.5, 2.9]) at(u - 0.03, u + 0.03, 1.0, 1.8, 0.3, frame);
  };
  doors(-148 - ORIGIN.x, 2008 - ORIGIN.z, false, 1);
  doors(-283 - ORIGIN.x, 1965 - ORIGIN.z, true, -1);

  // ---- the esports arena's sign on the east tower, facing south as in the Boulevard photos
  const art = picture(b, 512, 320, (g) => {
    g.fillStyle = '#101216';
    g.fillRect(0, 0, 512, 320);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    fitFont(g, 'HYPERX', 'sans', 470, 130);
    g.fillText('HYPERX', 256, 92);
    g.fillStyle = '#e8313f';
    fitFont(g, 'ARENA', 'sans', 300, 70, 0.3);
    g.fillText('ARENA', 256, 190);
    g.fillStyle = '#c9ced6';
    fitFont(g, 'THE CENTER OF ESPORTS', 'sans', 440, 30);
    g.fillText('THE CENTER OF ESPORTS', 256, 268);
  }, false);
  const sign = lit(b, { map: art, emissiveMap: art, roughness: 0.6 }, 0.18, 1.3);
  const sx = -213 - ORIGIN.x;
  const sz = 2057 - ORIGIN.z;
  mesh(b, new THREE.PlaneGeometry(20, 12.5), sign, sx, 68, sz + 0.12).castShadow = false;
}

export function buildObelisk(b: DistrictBuilder): void {
  const x = OBELISK.x - ORIGIN.x;
  const z = OBELISK.z - ORIGIN.z;
  const H = OBELISK.height;
  const foot = 3.0;
  const shoulder = H - 4.2;
  const r0 = 3.5;
  const r1 = 2.3;

  const carved = picture(b, 256, 1024, (g) => {
    g.fillStyle = '#ddc699';
    g.fillRect(0, 0, 256, 1024);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = b.rand() < 0.5 ? 'rgba(130,100,60,0.12)' : 'rgba(255,235,195,0.12)';
      g.fillRect(b.rand() * 256, b.rand() * 1024, 2 + b.rand() * 9, 1 + b.rand() * 4);
    }
    // columns of incised signs between ruled lines
    g.strokeStyle = 'rgba(105,75,40,0.75)';
    g.fillStyle = 'rgba(105,75,40,0.75)';
    g.lineWidth = 3;
    for (const cx of [20, 70, 186, 236]) {
      for (let y = 14; y < 1010; y += 24) {
        const k = Math.floor(b.rand() * 5);
        g.beginPath();
        if (k === 0) g.arc(cx, y, 7, 0, Math.PI * 2);
        else if (k === 1) { g.moveTo(cx - 8, y + 7); g.lineTo(cx, y - 8); g.lineTo(cx + 8, y + 7); g.closePath(); }
        else if (k === 2) { g.ellipse(cx, y - 4, 4, 6, 0, 0, Math.PI * 2); g.moveTo(cx - 8, y + 4); g.lineTo(cx + 8, y + 4); g.moveTo(cx, y + 2); g.lineTo(cx, y + 9); }
        else if (k === 3) for (let w = -6; w <= 6; w += 6) { g.moveTo(cx - 8, y + w); g.lineTo(cx - 3, y + w - 3); g.lineTo(cx + 3, y + w + 3); g.lineTo(cx + 8, y + w); }
        else g.rect(cx - 7, y - 5, 14, 10);
        g.stroke();
      }
    }
    g.fillRect(44, 0, 2, 1024);
    g.fillRect(210, 0, 2, 1024);
  });
  const sand = std(b, { map: carved, roughness: 0.88 });
  const plain = std(b, { color: 0xd6bf91, roughness: 0.9 });

  // the base: two steps and a die, with a seated figure at each corner
  for (const [half, y0, y1] of [[OBELISK.base / 2, 0, 0.9], [OBELISK.base / 2 - 1, 0.9, 1.8], [r0 + 0.35, 1.8, foot]] as const) {
    slab(b, x - half, x + half, y0, y1, z - half, z + half, plain);
    b.collider(x - half, x + half, z - half, z + half, 0, y1, y1 > 1);
  }
  // a band of the same signs round the die and the step under it, so the foot is carved too where it is read from the walk
  const frieze = picture(b, 1024, 128, (g) => {
    g.fillStyle = '#d2ba89';
    g.fillRect(0, 0, 1024, 128);
    g.strokeStyle = g.fillStyle = 'rgba(105,75,40,0.8)';
    g.lineWidth = 5;
    g.fillRect(0, 10, 1024, 6);
    g.fillRect(0, 112, 1024, 6);
    for (let i = 0, cx = 30; cx < 1010; i++, cx += 44) {
      const k = (i * 7 + 3) % 5;
      g.beginPath();
      if (k === 0) { g.arc(cx, 46, 13, 0, Math.PI * 2); g.moveTo(cx, 60); g.lineTo(cx, 98); }
      else if (k === 1) { g.moveTo(cx - 15, 96); g.lineTo(cx, 32); g.lineTo(cx + 15, 96); g.closePath(); }
      else if (k === 2) { g.ellipse(cx, 46, 8, 14, 0, 0, Math.PI * 2); g.moveTo(cx - 15, 68); g.lineTo(cx + 15, 68); g.moveTo(cx, 60); g.lineTo(cx, 98); }
      else if (k === 3) for (const y of [44, 64, 84]) { g.moveTo(cx - 16, y + 6); g.lineTo(cx - 6, y - 6); g.lineTo(cx + 6, y + 6); g.lineTo(cx + 16, y - 6); }
      else { g.rect(cx - 14, 34, 28, 22); g.rect(cx - 9, 68, 18, 30); }
      g.stroke();
    }
  });
  const signs = std(b, { map: frieze, roughness: 0.88 });
  for (const [half, y0, y1] of [[OBELISK.base / 2 - 1, 0.9, 1.8], [r0 + 0.35, 1.8, foot]] as const) {
    for (let k = 0; k < 4; k++) {
      const turn = (k * Math.PI) / 2;
      const band = mesh(b, new THREE.PlaneGeometry(half * 2 - 0.2, (y1 - y0) * 0.86), signs, x + Math.sin(turn) * (half + 0.02), (y0 + y1) / 2, z + Math.cos(turn) * (half + 0.02));
      band.rotation.y = turn;
      band.castShadow = false;
    }
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fx = x + sx * (OBELISK.base / 2 - 1.4);
      const fz = z + sz * (OBELISK.base / 2 - 1.4);
      slab(b, fx - 0.55, fx + 0.55, 1.8, 2.5, fz - 0.55, fz + 0.55, plain);
      mesh(b, new THREE.CylinderGeometry(0.34, 0.55, 1.7, 10), plain, fx, 3.3, fz);
      mesh(b, new THREE.SphereGeometry(0.36, 12, 10), plain, fx, 4.45, fz);
      mesh(b, new THREE.BoxGeometry(1.0, 0.5, 0.5), plain, fx, 4.4, fz);
    }
  }

  // the tapering shaft and its point: four faces, each its own quad so the carving runs straight
  const pos: number[] = [];
  const uv: number[] = [];
  const corner = (r: number, y: number, k: number) => {
    const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]][k % 4];
    return new THREE.Vector3(x + c[0] * r, y, z + c[1] * r);
  };
  const tri = (p: THREE.Vector3[], t: number[][]) => p.forEach((v, i) => { pos.push(v.x, v.y, v.z); uv.push(t[i][0], t[i][1]); });
  for (let k = 0; k < 4; k++) {
    const a = corner(r0, foot, k);
    const c = corner(r0, foot, k + 1);
    const d = corner(r1, shoulder, k + 1);
    const e = corner(r1, shoulder, k);
    tri([a, c, d], [[0, 0], [1, 0], [1, 1]]);
    tri([a, d, e], [[0, 0], [1, 1], [0, 1]]);
    tri([e, d, new THREE.Vector3(x, H, z)], [[0, 0.94], [1, 0.94], [0.5, 1]]);
  }
  const shaft = new THREE.BufferGeometry();
  shaft.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shaft.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shaft.computeVertexNormals();
  mesh(b, shaft, sand);
  b.collider(x - r0, x + r0, z - r0, z + r0, foot, H, true);

  // LUXOR, one blue letter under another, on all four faces, leaning with the stone
  const word = picture(b, 128, 640, (g) => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = font('serif', 118);
    g.lineJoin = 'round';
    'LUXOR'.split('').forEach((ch, i) => {
      g.lineWidth = 10;
      g.strokeStyle = '#e8c46a';
      g.strokeText(ch, 64, 66 + i * 127);
      g.fillStyle = '#1d4f9e';
      g.fillText(ch, 64, 66 + i * 127);
    });
  }, false);
  const blue = lit(b, { map: word, emissiveMap: word, transparent: true, alphaTest: 0.35, roughness: 0.5 }, 0.1, 1.7);
  const y0 = 17;
  const y1 = 37;
  const at = (y: number) => r0 + ((r1 - r0) * (y - foot)) / (shoulder - foot) + 0.08;
  for (let k = 0; k < 4; k++) {
    const g = new THREE.PlaneGeometry(3.6, y1 - y0);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, at(p.getY(i) + (y0 + y1) / 2));
    g.computeVertexNormals();
    g.rotateY((k * Math.PI) / 2);
    mesh(b, g, blue, x, (y0 + y1) / 2, z).castShadow = false;
  }
}
