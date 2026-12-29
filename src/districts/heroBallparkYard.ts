// The ground round the half-built ballpark, out to the street: thirty-five acres that were one flat of sand. The fence, the ruts, the soil and the stores are
// those of every building site in town (bareLots.district.ts); the ballpark's own are the banners along the street, the site offices, the crews' cars and
// pickups (all of them to be had), the roof's steel and the stands' concrete waiting on their blocks, the light towers and the people in lime vests.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { rng } from '../world/buildingGen.ts';
import { Kit, vcMat } from '../world/interiorKit';
import { Soup, dressLot, pile } from './bareLots.district.ts';
import type { LotPlan, Pt } from './bareLotsPlan.ts';
import { CORNER, CREW, FENCE, OFFICES, PRECAST, STEEL, YARD, round } from './heroBallparkPlan.ts';
import type { Plot } from './heroBallparkPlan.ts';
import { picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import type { Lanes } from './laneClear.ts';
import { HEAVY, SANS, fill, type } from './placeKit.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

const GREEN = '#0b4a34';
const GOLD = '#f3c33a';
const BANNER_M = 12;
const BANNER_H = 1.9;
const ringOf = (p: Plot): Pt[] => [[p.x0, p.z0], [p.x1, p.z0], [p.x1, p.z1], [p.x0, p.z1]];
/** The fence round the bowl itself, and a step outside it. */
const BOWL: Pt[] = Array.from({ length: 72 }, (_, i) => round((i / 36) * Math.PI - Math.PI, FENCE + 0.02));

/** Where the haul roads run (`ground`). */
const HAUL: readonly Plot[] = [{ x0: 16, x1: 108, z0: 1846, z1: 1860 }, { x0: 95, x1: 109, z0: 1696, z1: 1880 }, { x0: 104, x1: 370, z0: 1873, z1: 1885 }, { x0: 370, x1: 383, z0: 1640, z1: 1830 }];
/** The site as a lot: what the map gives, and what the yard keeps clear for its own. */
const LOT = { id: 'way/698245953', kind: 'works', acres: 35, name: 'ballpark', out: YARD as Pt[], no: [BOWL, ringOf(OFFICES), ringOf(CREW), ringOf(STEEL), ringOf(PRECAST), ...HAUL.map(ringOf)] };

/** The finished roof as the club's own pictures show it: five white shells, one behind the other, under a big sky. */
function dome(g: Ctx, x: number, y: number, w: number, h: number): void {
  for (let i = 4; i >= 0; i--) {
    const s = 1 - i * 0.13;
    g.beginPath();
    g.ellipse(x + (i - 2) * w * 0.12, y, w * 0.5 * s, h * (0.72 + 0.28 * s), 0, Math.PI, 0);
    g.closePath();
    g.fillStyle = ['#ffffff', '#eef2f4', '#dde4e8', '#ccd6dc', '#bccad2'][i];
    g.fill();
    g.strokeStyle = 'rgba(60,80,90,0.45)';
    g.lineWidth = 1.5;
    g.stroke();
  }
  fill(g, '#29424a', x - w * 0.62, y - h * 0.1, w * 1.24, h * 0.1);
}

function banner(g: Ctx, i: number, y: number, w: number, h: number): void {
  if (i === 0 || i === 3) {
    const sky = g.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, i ? '#2a1c4a' : '#2f7fc0');
    sky.addColorStop(1, i ? '#f0884a' : '#cfe6f2');
    g.fillStyle = sky;
    g.fillRect(0, y, w, h);
    fill(g, i ? '#1d1426' : '#8a7a60', 0, y + h * 0.86, w, h * 0.14);
    for (let k = 0; k < 26; k++) fill(g, i ? 'rgba(30,18,40,0.9)' : 'rgba(120,140,150,0.75)', k * w * 0.04, y + h * (0.86 - 0.12 - ((k * 37) % 11) * 0.03), w * 0.028, h * 0.46);
    dome(g, w * (i ? 0.72 : 0.27), y + h * 0.88, w * 0.3, h * 0.66);
    type(g, i ? 'LAS VEGAS, NEVADA' : 'THE FUTURE HOME OF', w * (i ? 0.27 : 0.72), y + h * 0.3, w * 0.44, h * 0.2, { font: SANS, color: '#ffffff' });
    type(g, i ? 'SEE YOU IN 2028' : 'ATHLETICS BASEBALL', w * (i ? 0.27 : 0.72), y + h * 0.62, w * 0.5, h * 0.34, { font: HEAVY, color: i ? GOLD : '#ffffff' });
    return;
  }
  fill(g, i === 4 ? '#ffffff' : GREEN, 0, y, w, h);
  fill(g, GOLD, 0, y, w, h * 0.05);
  fill(g, GOLD, 0, y + h * 0.95, w, h * 0.05);
  if (i === 1) {
    type(g, 'LAS VEGAS', w * 0.28, y + h * 0.52, w * 0.46, h * 0.56, { font: HEAVY, color: GOLD });
    type(g, 'OPENING 2028', w * 0.76, y + h * 0.38, w * 0.4, h * 0.34, { font: HEAVY, color: '#ffffff' });
    type(g, '33,000 SEATS ON THE STRIP', w * 0.76, y + h * 0.72, w * 0.4, h * 0.18, { font: SANS, color: '#ffffff' });
  } else if (i === 2) {
    for (let k = 0; k < 7; k++) {
      g.beginPath();
      g.arc(w * (0.06 + k * 0.147), y + h * 0.5, h * 0.3, 0, Math.PI * 2);
      g.fillStyle = '#f7f4ec';
      g.fill();
      g.strokeStyle = '#b3261e';
      g.lineWidth = 2;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(w * (0.06 + k * 0.147) + s * h * 0.36, y + h * 0.5, h * 0.26, s > 0 ? Math.PI * 0.7 : -Math.PI * 0.3, s > 0 ? Math.PI * 1.3 : Math.PI * 0.3);
        g.stroke();
      }
    }
    fill(g, GREEN, w * 0.26, y + h * 0.2, w * 0.48, h * 0.6);
    type(g, "LET'S PLAY BALL", w * 0.5, y + h * 0.52, w * 0.46, h * 0.46, { font: HEAVY, color: GOLD });
  } else {
    type(g, 'CONSTRUCTION SITE', w * 0.27, y + h * 0.5, w * 0.46, h * 0.4, { font: HEAVY, color: GREEN });
    type(g, 'HARD HATS AND VESTS BEYOND THIS FENCE', w * 0.75, y + h * 0.36, w * 0.44, h * 0.18, { font: SANS, color: '#22262c' });
    type(g, 'PARDON OUR DUST', w * 0.75, y + h * 0.66, w * 0.44, h * 0.24, { font: HEAVY, color: '#c0392b' });
  }
}

/** Banners on the street side of the fence, five designs in turn, wherever four posts stand in a line. */
function banners(b: DistrictBuilder, plan: LotPlan): void {
  const ROWS = 5;
  const map = picture(b, 1024, 820, (g) => {
    for (let i = 0; i < ROWS; i++) {
      g.save();
      g.beginPath();
      g.rect(0, i * 164, 1024, 164);
      g.clip();
      banner(g, i, i * 164, 1024, 164);
      g.restore();
    }
  });
  const { x: ox, z: oz } = b.frame;
  const mid = YARD.reduce((m, p) => [m[0] + p[0] / YARD.length, m[1] + p[1] / YARD.length], [0, 0]);
  const soup = new Soup();
  let n = 0;
  for (const run of plan.fence) for (let i = 1; i + 5 < run.length; i += 6) {
    const [p, q] = [run[i], run[i + 4]];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 10 || [1, 2, 3].some((k) => Math.abs((run[i + k][0] - p[0]) * (q[1] - p[1]) - (run[i + k][1] - p[1]) * (q[0] - p[0])) / len > 0.12)) continue;
    let [nx, nz] = [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
    const c: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const out = (c[0] - mid[0]) * nx + (c[1] - mid[1]) * nz > 0;
    if (!out) [nx, nz] = [-nx, -nz];
    // left to right as somebody in the street reads it
    const [tx, tz] = [nz, -nx];
    const half = Math.min(len, BANNER_M) / 2;
    const [ax, az, dx, dz] = [c[0] - tx * half + nx * 0.07 - ox, c[1] - tz * half + nz * 0.07 - oz, c[0] + tx * half + nx * 0.07 - ox, c[1] + tz * half + nz * 0.07 - oz];
    const row = n++ % ROWS;
    const [v0, v1] = [1 - (row + 1) / ROWS + 0.002, 1 - row / ROWS - 0.002];
    soup.quad([[ax, 0.28, az], [dx, 0.28, dz], [dx, 0.28 + BANNER_H, dz], [ax, 0.28 + BANNER_H, az]], [[0, v0], [1, v0], [1, v1], [0, v1]]);
  }
  soup.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 0.75, side: THREE.DoubleSide })), 'yard/banners');
}

/** Flat things on the ground: the paved corner under the footbridges, and the haul roads of packed gravel. */
function ground(b: DistrictBuilder, plan: LotPlan): void {
  const { x: ox, z: oz } = b.frame;
  const slabs = picture(b, 256, 256, (g) => {
    fill(g, '#9d978c', 0, 0, 256, 256);
    for (let i = 0; i < 900; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(70,62,50,0.10)', (i * 71) % 256, (i * 113) % 256, 2, 2);
    for (const k of [0, 128]) {
      fill(g, 'rgba(72,66,58,0.55)', k, 0, 2, 256);
      fill(g, 'rgba(72,66,58,0.55)', 0, k, 256, 2);
    }
  });
  const shape = new THREE.ShapeGeometry(new THREE.Shape(CORNER.map(([x, z]) => new THREE.Vector2(x - ox, -(z - oz)))));
  shape.rotateX(-Math.PI / 2);
  const uv = shape.getAttribute('uv');
  const pos = shape.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 3.6, pos.getZ(i) / 3.6);
  const flat = new THREE.Mesh(b.res.geometry(shape), b.res.material(new THREE.MeshStandardMaterial({ map: slabs, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
  flat.position.y = -0.014;
  flat.receiveShadow = true;
  flat.name = 'yard/corner';
  b.add(flat);

  const packed = picture(b, 128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    const edge = g.createLinearGradient(0, 0, 128, 0);
    for (const [at, a] of [[0, 0], [0.12, 0.8], [0.5, 0.92], [0.88, 0.8], [1, 0]] as const) edge.addColorStop(at, `rgba(150,136,116,${a})`);
    g.fillStyle = edge;
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 700; i++) fill(g, i % 3 ? 'rgba(92,80,64,0.35)' : 'rgba(206,196,178,0.4)', 12 + ((i * 67) % 104), (i * 41) % 128, 2, 2);
    for (const u of [34, 50, 78, 94]) fill(g, 'rgba(84,72,56,0.32)', u, 0, 9, 128);
  });
  const soup = new Soup();
  const road = (line: Pt[], wide: number): void => {
    const curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x - ox, 0, z - oz)), false, 'centripetal');
    const n = Math.max(4, Math.round(curve.getLength() / 5));
    let last: [THREE.Vector3, THREE.Vector3] | null = null;
    for (let i = 0; i <= n; i++) {
      const [p, t] = [curve.getPointAt(i / n), curve.getTangentAt(i / n)];
      const side = new THREE.Vector3(-t.z, 0, t.x).multiplyScalar(wide / 2);
      const now: [THREE.Vector3, THREE.Vector3] = [p.clone().sub(side), p.clone().add(side)];
      if (last) soup.quad([[last[0].x, -0.02, last[0].z], [now[0].x, -0.02, now[0].z], [now[1].x, -0.02, now[1].z], [last[1].x, -0.02, last[1].z]], [[0, i], [0, i + 1], [1, i + 1], [1, i]]);
      last = now;
    }
  };
  const [first, second] = plan.gates;
  const door = round(Math.PI, FENCE + 0.06);
  if (first) road([first, [first[0] + 12, first[1] + (1853 - first[1]) * 0.5], [40, 1853], [88, 1853], [103, 1836]], 9);
  road([[104, 1700], [130, 1664], door as Pt], 9);
  // round the bowl to the offices and the crews' cars, and out by the other gate
  const south: Pt[] = [[104, 1700], [100, 1760], [104, 1840], [130, 1878], [188, 1880], [280, 1878], [362, 1850]];
  if (second) south.push([377, 1800], [376, 1680], [second[0] + (second[0] > 378 ? -10 : 0), second[1] + 12], second);
  road(south, 8);
  soup.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ map: packed, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), 'yard/roads');
}

/** Two storeys of white cabins with a stair and a gallery, as they stand at every big site. */
function offices(b: DistrictBuilder, k: Kit): void {
  const [flat, metal] = [vcMat(0.8), vcMat(0.5, 0.4)];
  const { x: ox, z: oz } = b.frame;
  const [W, D, H] = [12, 3.3, 2.9];
  const pane = b.res.material(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, emissive: 0xffdf9e, emissiveIntensity: 0, roughness: 0.15, metalness: 0.3 }));
  b.nightGlow(pane, 0, 0.75);
  const wall = (x: number, z: number, floors: number, name: boolean): void => {
    const n = 2; // cabins side by side
    k.at(x - ox, 0, z - oz, 0, () => {
      for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
        const [cx, y] = [(i - (n - 1) / 2) * (W + 0.1), 0.45 + f * (H + 0.08)];
        k.box(flat, 0xe9eae6, cx, y + H / 2, 0, W, H, D * 2);
        k.box(flat, 0x31536b, cx, y + H - 0.2, 0, W + 0.04, 0.26, D * 2 + 0.04);
        k.box(flat, 0x5a5d60, cx, y + 0.08, 0, W + 0.04, 0.16, D * 2 + 0.04);
        for (let r = 1; r < 10; r++) for (const s of [-1, 1]) k.box(flat, 0xd6d8d4, cx - W / 2 + (r * W) / 10, y + 1.3, s * D, 0.05, 2.2, 0.04);
        for (const u of [-4.1, -0.6, 4.1]) for (const s of [-1, 1]) {
          k.box(metal, 0xc6c9cb, cx + u, y + 1.62, s * (D + 0.02), 1.72, 1.12, 0.07);
          k.box((f + i + Math.round(u)) % 3 ? pane : vcMat(0.15, 0.3), 0x26323a, cx + u, y + 1.62, s * (D + 0.04), 1.56, 0.96, 0.07);
          k.box(metal, 0xc6c9cb, cx + u, y + 1.62, s * (D + 0.08), 0.05, 0.96, 0.03);
        }
        k.box(flat, 0x56636c, cx + 1.8, y + 1.08, D + 0.03, 0.96, 2.08, 0.08);
        k.box(metal, 0xe2e4e4, cx + 1.45, y + 1.06, D + 0.1, 0.05, 0.16, 0.05);
        k.box(metal, 0xbfc3c4, cx - 5.2, y + 1.7, -D - 0.28, 0.9, 1.5, 0.5);
      }
      if (floors > 1) {
        const y = 0.45 + H + 0.08;
        k.box(metal, 0x8d9397, 0, y, D + 0.75, n * W + 0.3, 0.08, 1.4);
        for (let i = 0; i <= n * 4; i++) k.box(metal, 0xf0c21c, -n * W / 2 + (i * n * W) / (n * 4), y + 0.55, D + 1.42, 0.05, 1.1, 0.05);
        for (const r of [0.55, 1.08]) k.box(metal, 0xf0c21c, 0, y + r, D + 1.42, n * W, 0.05, 0.05);
        for (let i = 0; i <= n * 2; i++) k.box(metal, 0x8d9397, -n * W / 2 + (i * W) / 2, y / 2, D + 1.36, 0.09, y, 0.09);
        for (let s = 0; s < 14; s++) k.box(metal, 0x8d9397, n * W / 2 + 3.9 - s * 0.28, 0.24 + s * 0.225, D + 0.75, 0.32, 0.05, 1.2);
        for (const e of [0.13, 1.37]) k.box(metal, 0xf0c21c, n * W / 2 + 2.05, 1.72 + 0.95, D + e, 4.9, 0.05, 0.05, 0, 0, -0.68);
      }
      if (name) k.box(flat, 0x0b4a34, 0, 1.35, D + 1.6, 6.4, 1.5, 0.08);
    });
    b.collider(x - ox - W, x - ox + W + (floors > 1 ? 4 : 0), z - oz - D, z - oz + D + (floors > 1 ? 1.5 : 0), 0, 0.45 + floors * (H + 0.08), true);
  };
  const zs = OFFICES.z0 + 10;
  wall(OFFICES.x0 + 18, zs, 2, true);
  wall(OFFICES.x0 + 50, zs, 2, false);
  wall(OFFICES.x0 + 32, zs + 19, 1, false);
  const plate = picture(b, 512, 116, (g) => {
    fill(g, GREEN, 0, 0, 512, 116);
    type(g, 'SITE OFFICE', 256, 44, 420, 52, { font: HEAVY, color: GOLD });
    type(g, 'ALL VISITORS CHECK IN HERE', 256, 90, 440, 24, { font: SANS, color: '#ffffff' });
  });
  const face = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(6.2, 1.4)), b.res.material(new THREE.MeshStandardMaterial({ map: plate, roughness: 0.7 })));
  face.position.set(OFFICES.x0 + 18 - ox, 1.35, zs - oz + D + 1.65);
  face.name = 'yard/office-sign';
  b.add(face);
  // a row of toilets, and the water tank on its legs
  for (let i = 0; i < 7; i++) {
    const [x, z] = [OFFICES.x0 + 3 + i * 1.36 - ox, OFFICES.z1 - 2 - oz];
    k.box(flat, i % 3 === 2 ? 0x3f8a5a : 0x2f6ea8, x, 1.12, z, 1.12, 2.2, 1.12);
    k.box(flat, 0xe8ecee, x, 2.28, z, 1.2, 0.14, 1.2);
    k.box(flat, 0xdfe6ea, x, 1.1, z + 0.575, 0.86, 1.92, 0.03);
    k.cyl(flat, 0xe8ecee, x + 0.4, 2.5, z - 0.4, 0.05, 0.05, 0.44, 6);
  }
  b.collider(OFFICES.x0 + 2.4 - ox, OFFICES.x0 + 11.8 - ox, OFFICES.z1 - 2.6 - oz, OFFICES.z1 - 1.4 - oz, 0, 2.35, true);
  const [tx, tz] = [OFFICES.x1 - 5 - ox, OFFICES.z1 - 4 - oz];
  for (const sx of [-1.5, 1.5]) for (const sz of [-1, 1]) k.box(metal, 0x3f6e9a, tx + sx, 1.9, tz + sz, 0.16, 3.8, 0.16);
  for (const sz of [-1, 1]) k.box(metal, 0x3f6e9a, tx, 1.9, tz + sz, 4.6, 0.08, 0.08, 0, 0, 0.72);
  k.cyl(metal, 0xe8ecee, tx, 4.9, tz, 1.25, 1.25, 4.4, 20, 0, 0, Math.PI / 2);
  k.cyl(metal, 0x3f6e9a, tx + 1.8, 2.6, tz, 0.12, 0.12, 2.4, 8);
  b.collider(tx - 1.7, tx + 1.7, tz - 1.2, tz + 1.2, 0, 6, true);
}

/** Three or four chords with a zigzag between, `w` high: a piece of the roof. */
function girder(k: Kit, m: THREE.Material, c: number, x: number, z: number, len: number, w: number): void {
  const bay = w * 1.1;
  const n = Math.round(len / bay);
  for (const y of [0, w]) for (const s of [-w / 2, w / 2]) k.cyl(m, c, x, 0.55 + y, z + s, 0.2, 0.2, len, 8, 0, 0, Math.PI / 2);
  for (let i = 0; i < n; i++) {
    const cx = x - len / 2 + (i + 0.5) * (len / n);
    const lean = Math.atan2(w, len / n) * (i % 2 ? 1 : -1);
    const long = Math.hypot(w, len / n);
    for (const s of [-w / 2, w / 2]) k.box(m, c, cx, 0.55 + w / 2, z + s, long, 0.16, 0.16, 0, 0, lean);
    for (const y of [0, w]) k.box(m, c, cx, 0.55 + y, z, Math.hypot(w, len / n), 0.14, 0.14, Math.atan2(w, len / n) * (i % 2 ? 1 : -1));
  }
}

function materials(b: DistrictBuilder, k: Kit): void {
  const { x: ox, z: oz } = b.frame;
  const [flat, metal] = [vcMat(0.88), vcMat(0.45, 0.3)];
  const block = (x: number, z: number, w: number, d: number, h: number): void => void b.collider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, h, false);
  // the roof's steel: girders in rows, straight tube in stacks
  for (const [i, [u, v, len, w]] of ([[16, 6, 26, 2.6], [46, 6, 26, 2.6], [16, 14, 26, 2.6], [46, 15, 22, 3.2], [18, 24, 30, 3.2]] as const).entries()) {
    const [x, z] = [STEEL.x0 + u - ox, STEEL.z0 + v - oz];
    girder(k, metal, 0xdfe3e6, x, z, len, w);
    for (let s = -len / 2 + 2; s < len / 2; s += 6) k.box(flat, 0x7a5a3a, x + s, 0.17, z, 0.4, 0.34, w + 1);
    block(x, z, len, w + 0.5, w + 0.75);
    if (i === 4) for (let r = 0; r < 3; r++) for (let c = 0; c < 6 - r; c++) k.cyl(metal, [0xdfe3e6, 0xb7bdc2, 0x1f5a5c][(r + c) % 3], x + 30, 0.6 + r * 0.72, z - 2.1 + c * 0.84 + r * 0.42, 0.4, 0.4, 13, 12, 0, 0, Math.PI / 2);
  }
  block(STEEL.x0 + 48 - ox, STEEL.z0 + 24 - oz, 13, 5.4, 1.5);
  // bars for the concrete, rust brown, tied in bundles
  for (let i = 0; i < 8; i++) {
    const [x, z] = [STEEL.x0 + 12 + (i % 4) * 13.4 - ox, STEEL.z0 + 38 + Math.floor(i / 4) * 6 - oz];
    for (let r = 0; r < 3; r++) k.box(flat, [0x7e4a2c, 0x8f5733, 0x6e3f26][(r + i) % 3], x, 0.36 + r * 0.26, z + ((r * 5) % 3) * 0.1, 11.6, 0.22, 1.5 - r * 0.2);
    for (const s of [-4, 0, 4]) k.box(flat, 0x7a5a3a, x + s, 0.12, z, 0.2, 0.24, 1.9);
    block(x, z, 11.6, 1.6, 1);
  }
  // the stands' steps, cast somewhere else and stacked five high with timber between
  for (let i = 0; i < 12; i++) {
    const [x, z] = [PRECAST.x0 + 8 + (i % 4) * 16 - ox, PRECAST.z0 + 6 + Math.floor(i / 4) * 13 - oz];
    const high = 3 + ((i * 7) % 3);
    for (let r = 0; r < high; r++) {
      const y = 0.3 + r * 0.72;
      k.box(flat, r % 2 ? 0xc2bcb0 : 0xb7b1a5, x, y + 0.1, z, 12.4, 0.2, 1.7);
      k.box(flat, 0xaaa498, x, y + 0.36, z - 0.72, 12.4, 0.36, 0.26);
      for (const s of [-4.4, 4.4]) k.box(flat, 0x7a5a3a, x + s, y + 0.62 - 0.72, z, 0.18, 0.16, 1.8);
    }
    block(x, z, 12.4, 1.8, 0.3 + high * 0.72);
  }
  // open bins for rubble
  for (const [i, [wx, wz]] of ([[182, 1870], [100, 1868], [330, 1884], [96, 1748]] as const).entries()) {
    const [x, z] = [wx - ox, wz - oz];
    const c = [0x2f6b4a, 0x9a3a28, 0x2f5d8a, 0x6d6f72][i];
    for (const s of [-1.15, 1.15]) k.box(flat, c, x, 0.95, z + s, 6, 1.5, 0.08);
    for (const s of [-3, 3]) k.box(flat, c, x + s, 0.95, z, 0.08, 1.5, 2.3);
    k.box(flat, c, x, 0.24, z, 6, 0.1, 2.3);
    for (let r = 0; r < 7; r++) k.box(flat, c, x - 2.7 + r * 0.9, 0.95, z + 1.21, 0.1, 1.5, 0.06);
    for (let r = 0; r < 9; r++) k.box(flat, [0xb9b4a8, 0x8a6a44, 0x9a948a][r % 3], x - 2.4 + r * 0.6, 1.45 + (r % 3) * 0.12, z + ((r * 7) % 5) * 0.3 - 0.6, 0.9, 0.3, 0.5, r * 0.8, 0.3, 0.2);
    block(x, z, 6.1, 2.4, 1.7);
  }
}

const LAMPS: readonly Pt[] = [[92, 1776], [112, 1700], [106, 1880], [286, 1884], [60, 1748], [366, 1700], [46, 1860], [150, 1626], [330, 1610]];
/** Trailers with a mast of four lamps for the night shift. */
function lampTowers(b: DistrictBuilder, k: Kit): void {
  const { x: ox, z: oz } = b.frame;
  const metal = vcMat(0.5, 0.3);
  const lamp = b.res.material(new THREE.MeshStandardMaterial({ color: 0xf2f4ee, emissive: 0xfff2d6, emissiveIntensity: 0, roughness: 0.4 }));
  b.nightGlow(lamp, 0, 2.6);
  const heads: THREE.BufferGeometry[] = [];
  // the light it throws on the dirt: a soft round of the dirt's own colour, after dark only
  const soft = picture(b, 128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    for (const [at, v] of [[0, 150], [0.35, 96], [0.7, 30], [1, 0]] as const) r.addColorStop(at, `rgb(${v},${Math.round(v * 0.86)},${Math.round(v * 0.64)})`);
    g.fillStyle = '#000000';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  }, false);
  const thrown = b.res.material(new THREE.MeshBasicMaterial({ map: soft, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const discs = new THREE.InstancedMesh(b.res.geometry(new THREE.PlaneGeometry(64, 64).rotateX(-Math.PI / 2)), thrown, LAMPS.length + 2);
  [...LAMPS, [OFFICES.x0 + 36, OFFICES.z0 + 12], [CREW.x0 + 40, CREW.z0 + 20]].forEach(([wx, wz], i) => discs.setMatrixAt(i, new THREE.Matrix4().setPosition(wx - ox, 0.03, wz - oz)));
  discs.name = 'yard/lamplight';
  discs.renderOrder = 3;
  discs.computeBoundingSphere();
  b.add(discs);
  b.every((_dt, _t, night) => {
    thrown.opacity = night;
    discs.visible = night > 0.02;
  });
  for (const [i, [wx, wz]] of LAMPS.entries()) {
    const [x, z] = [wx - ox, wz - oz];
    k.box(metal, 0xf0c21c, x, 0.85, z, 2.2, 1, 1.2);
    k.box(metal, 0x2a2c2e, x, 0.32, z, 2.8, 0.12, 0.9);
    for (const s of [-0.7, 0.7]) k.cyl(metal, 0x1c1d1f, x, 0.32, z + s, 0.32, 0.32, 0.2, 14, 0, Math.PI / 2);
    k.cyl(metal, 0xc9cdd0, x + 0.6, 4.2, z, 0.06, 0.09, 6, 8);
    k.box(metal, 0xc9cdd0, x + 0.6, 7.2, z, 0.1, 0.1, 1.7);
    for (const s of [-0.65, -0.22, 0.22, 0.65]) {
      k.box(metal, 0x2a2c2e, x + 0.62, 7.42, z + s, 0.18, 0.34, 0.38, 0, 0, i % 2 ? 0.4 : -0.4);
      const g = new THREE.PlaneGeometry(0.34, 0.3);
      g.rotateY(i % 2 ? -Math.PI / 2 : Math.PI / 2);
      g.translate(x + 0.62 + (i % 2 ? -0.13 : 0.13), 7.4, z + s);
      heads.push(g);
    }
    b.collider(x - 1.4, x + 1.4, z - 0.8, z + 0.8, 0, 1.4, true);
  }
  for (const g of heads) {
    const m = new THREE.Mesh(b.res.geometry(g), lamp);
    m.name = 'yard/lamp';
    b.add(m);
  }
}

const PAINTS = [0xf4f4f2, 0xe9e9e6, 0x2b2d30, 0x8d9296, 0x7a1f1c, 0x26415f, 0xc9ccce, 0x3d4a3a];
/** Two double rows of the crews' own cars, most of them pickups, and a few pickups out on the site. */
function crewCars(b: DistrictBuilder): LotCar[] {
  const R = rng(698245953);
  const { x: ox, z: oz } = b.frame;
  const cars: LotCar[] = [];
  const add = (x: number, z: number, yaw: number, kind = R() < 0.56 ? 3 : R() < 0.5 ? 1 : R() < 0.6 ? 0 : 2): void => {
    cars.push({ x: x - ox, z: z - oz, yaw, kind, color: kind === 2 ? 0xf0f0ee : PAINTS[Math.floor(R() * PAINTS.length)] });
  };
  for (const [row, yaw] of [[4, 0], [16.5, Math.PI], [22.5, 0], [35, Math.PI]] as const)
    for (let x = CREW.x0 + 3; x < CREW.x1 - 2; x += 3) if (R() < 0.8) add(x + (R() - 0.5) * 0.2, CREW.z0 + row + (R() - 0.5) * 0.4, yaw + (R() - 0.5) * 0.05);
  for (const [x, z, yaw] of [[94, 1722, 0.3], [92, 1812, 2.9], [152, 1872, 1.5], [18, 1756, 1.2], [340, 1872, 1.8]]) add(x, z, yaw, 3);
  return cars;
}

/** People at work: lime vests, white and yellow hats. */
function crew(b: DistrictBuilder, plan: LotPlan): void {
  const { x: ox, z: oz } = b.frame;
  const hat = vcMat(0.5);
  const group = (name: string, list: readonly (readonly [number, number, number, Stander['pose']])[]): void => {
    const mesh = standers(b, name, list.map(([x, z, yaw, pose], i) => ({ x: x - ox, y: 0, z: z - oz, yaw, pose, look: { top: [0x2f4560, 0x3a3f44, 0x6a5a48][i % 3], vest: i % 4 === 3 ? 0xf0721c : 0xc6e52a } })));
    if (!mesh) return;
    const k = new Kit();
    list.forEach(([x, z], i) => {
      const c = [0xf6f6f2, 0xf3c41c, 0xf6f6f2, 0x1f5fa0][i % 4];
      k.add(new THREE.SphereGeometry(0.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), hat, c, x - ox, 1.68, z - oz);
      k.cyl(hat, c, x - ox, 1.685, z - oz, 0.185, 0.185, 0.02, 12);
    });
    const on = new THREE.Group();
    k.flush(on);
    mesh.add(on);
  };
  const g = plan.gates[0];
  if (g) group('gate', [[g[0] + 4, g[1] - 7, -1.4, 'phone'], [g[0] + 5, g[1] + 7.4, -1.8, 'hold'], [g[0] + 5.8, g[1] + 8.5, 2.6, 'talk']]);
  group('offices', [[OFFICES.x0 + 28, OFFICES.z0 + 18, 0.6, 'talk'], [OFFICES.x0 + 29, OFFICES.z0 + 19.2, -2.4, 'free'], [OFFICES.x0 + 8, OFFICES.z0 + 17.4, 0.2, 'sip'], [CREW.x0 - 2, CREW.z0 + 10, 1.6, 'phone']]);
  group('steel', [[STEEL.x0 + 33, STEEL.z0 + 10, 1.5, 'gawk'], [STEEL.x0 + 34.4, STEEL.z0 + 9.2, -1.6, 'talk'], [PRECAST.x0 + 40, PRECAST.z0 + 12.5, 0, 'hold'], [98, 1786, 0.9, 'gawk']]);
}

export function* yard(b: DistrictBuilder, road: Lanes): Generator<string> {
  const plan = yield* dressLot(b, LOT, road);
  const { x: ox, z: oz } = b.frame;
  banners(b, plan);
  ground(b, plan);
  yield 'yard ground';
  const k = new Kit();
  offices(b, k);
  yield 'yard offices';
  materials(b, k);
  lampTowers(b, k);
  const group = new THREE.Group();
  k.flush(group);
  b.add(group);
  yield 'yard steel';
  // the dirt that came out of the bowl
  const soil = new Soup();
  for (const [x, z, r, h, seed] of [[318, 1908, 13, 5.4, 5], [336, 1920, 10, 4.2, 9], [352, 1622, 11, 4.6, 3], [46, 1886, 9, 3.8, 14], [62, 1898, 7, 3, 6]]) {
    pile(soil, x - ox, z - oz, r, h, seed);
    for (const [w, t] of [[0.66, 0.3], [0.42, 0.56], [0.2, 0.8]]) b.collider(x - ox - r * w, x - ox + r * w, z - oz - r * w, z - oz + r * w, 0, h * t, false);
  }
  soil.mesh(b, vcMat(0.95), 'yard/soil');
  yield 'yard soil';
  plantLotCars(b, crewCars(b));
  crew(b, plan);
  yield 'yard crew';
}
