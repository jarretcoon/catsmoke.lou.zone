// The Miracle Mile Shops on the true-size map: the mall behind its Strip door, with the old map's shops along both sides and the court where the fountain
// and the rain storm play (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { MIRACLE_SHOPS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { FrontCluster } from '../world/frontKit';
import { A, FRONTS } from '../world/midStripPH';
import { shopFront } from '../world/midStripFront';
import { Kit } from '../world/interiorKit';
import { basic, mat, mesh, neonSign } from '../world/props';
import { makePaverTexture } from '../world/textures';
import { pottedPalm } from '../world/walkinKit';
import { wayIn } from './insideKit.ts';

/** The mall walk: its two rows of fronts, how high, where it opens into the court. */
const NORTH = 509.6;
const SOUTH = 518.4;
const WEST = 16;
const COURT = { x0: 66, x1: 87, z0: 504, z1: 524, h: 9.8 } as const;
const TOP = 6.6;
const POOL = { x: 77, z: 514, r: 3.6 } as const;

/** Which shop stands where along the walk: [id, from x, to x]. */
const NORTH_ROW: ReadonlyArray<readonly [string, number, number]> = [['earl', 17, 24.6], ['brighton', 24.6, 33.1], ['chipotle', 33.1, 42.1], ['lululemon', 42.1, 50.1], ['diva', 50.1, 57.1], ['vbox', 57.1, 65.4]];
const SOUTH_ROW: ReadonlyArray<readonly [string, number, number]> = [['pinks', 17, 26], ['lasalsa', 26, 34.6], ['oceanone', 34.6, 44.6], ['chickfila', 44.6, 55], ['rockit', 55, 65.4]];

function painted(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A tile picture: stars of blue, green and ochre. */
function mosaic(): THREE.CanvasTexture {
  return painted(256, 384, (g) => {
    g.fillStyle = '#efe3c8';
    g.fillRect(0, 0, 256, 384);
    const tint = ['#1f5f8b', '#2f8f7f', '#c98a2e', '#a8322c'];
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < 8; x++) {
        g.save();
        g.translate(x * 32 + 16, y * 32 + 16);
        g.fillStyle = tint[(x + y * 3) % 4];
        for (let k = 0; k < 2; k++) {
          g.rotate(Math.PI / 4);
          g.fillRect(-10, -10, 20, 20);
        }
        g.fillStyle = '#efe3c8';
        g.beginPath();
        g.arc(0, 0, 4.5, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
  });
}

/** The painted ceiling: an evening sky with thin clouds. */
function eveningSky(): THREE.CanvasTexture {
  return painted(512, 512, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, '#2c4f8a');
    s.addColorStop(0.6, '#5f86b8');
    s.addColorStop(1, '#d9a982');
    g.fillStyle = s;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 46; i++) {
      const x = (i * 197) % 512;
      const y = (i * 113) % 512;
      const c = g.createRadialGradient(0, 0, 0, 0, 0, 60);
      c.addColorStop(0, 'rgba(255,240,225,0.34)');
      c.addColorStop(1, 'rgba(255,240,225,0)');
      g.save();
      g.translate(x, y);
      g.scale(1.6, 0.4);
      g.fillStyle = c;
      g.fillRect(-60, -60, 120, 120);
      g.restore();
    }
  });
}

function hall(b: WorldBuilder): void {
  const cream = mat(0xe9e2d4, 0.85);
  const white = mat(0xf4f1ea, 0.8, 0, { emissive: 0xf4ead8, emissiveIntensity: 0.22 });
  const wall = (x0: number, x1: number, z0: number, z1: number, h: number, y0 = 0): void => {
    b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, h - y0, z1 - z0, cream, true);
  };
  const tiles = new THREE.MeshStandardMaterial({ map: makePaverTexture('#d8cfbf', '#b9ae9b'), roughness: 0.45 });
  tiles.map!.repeat.set(14, 3);
  b.floor((WEST + COURT.x0) / 2, (NORTH + SOUTH) / 2, COURT.x0 - WEST, SOUTH - NORTH, tiles, 0.03);
  const court = new THREE.MeshStandardMaterial({ map: makePaverTexture('#cdbfa6', '#8d7c62'), roughness: 0.5 });
  court.map!.repeat.set(6, 6);
  b.floor((COURT.x0 + COURT.x1) / 2, (COURT.z0 + COURT.z1) / 2, COURT.x1 - COURT.x0, COURT.z1 - COURT.z0, court, 0.03);
  // the walk: walls behind the fronts, a white ceiling with a long lit cove
  wall(WEST, COURT.x0 + 0.1, 508.5, 508.9, 7.1);
  wall(WEST, COURT.x0 + 0.1, 519.1, 519.5, 7.1);
  wall(WEST, 17.1, 508.9, 509.7, TOP);
  wall(WEST, 17.1, 518.3, 519.1, TOP);
  wall(65.3, COURT.x0 + 0.1, 508.9, 509.7, TOP);
  wall(65.3, COURT.x0 + 0.1, 518.3, 519.1, TOP);
  wall(WEST - 0.05, WEST + 0.35, 508.9, 510, TOP);
  wall(WEST - 0.05, WEST + 0.35, 518, 519.1, TOP);
  wall(WEST - 0.05, WEST + 0.35, 510, 518, TOP, 4.7);
  b.box((WEST + COURT.x0) / 2, TOP, 514, COURT.x0 - WEST + 0.2, 0.4, 11, white, false);
  for (const z of [NORTH + 0.35, SOUTH - 0.35]) b.box((WEST + COURT.x0) / 2, 5.75, z, COURT.x0 - WEST, 0.85, 0.7, cream, false, false);
  const cove = basic(0xffe9c4);
  for (const z of [NORTH + 0.72, SOUTH - 0.72]) b.add(mesh(new THREE.BoxGeometry(COURT.x0 - WEST - 1, 0.08, 0.05), cove, (WEST + COURT.x0) / 2, 5.9, z, false));
  for (let x = 20; x < 65; x += 5) b.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 20), cove, x, TOP - 0.04, 514, false));
  for (const x of [23, 36, 49, 61]) b.light(0xffeac8, 16, 18, x, 5.2, 514, 0.9);

  // the court: stone walls, arches with shutters above, a painted evening sky
  const stone = mat(0xcfae7e, 0.9);
  const dark = mat(0x5b4630, 0.85);
  const block = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): void => {
    b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, stone, true);
  };
  const { x0, x1, z0, z1, h } = COURT;
  block(x0, x1, z0 - 0.35, z0, 0, h);
  block(x0, x1, z1, z1 + 0.35, 0, h);
  block(x1, x1 + 0.35, z0 - 0.35, z1 + 0.35, 0, h);
  block(x0, x0 + 0.35, z0, 509, 0, h);
  block(x0, x0 + 0.35, 519, z1, 0, h);
  block(x0, x0 + 0.35, 509, 519, TOP, h);
  for (let i = 0; i < 5; i++) {
    const at = 2.6 + i * 3.95;
    for (const [z, s] of [[z0, 1], [z1, -1]] as const) {
      b.add(mesh(new THREE.BoxGeometry(1.5, 2, 0.08), dark, x0 + at, 6.6, z + s * 0.05, false));
      b.add(mesh(new THREE.BoxGeometry(0.3, h, 0.3), dark, x0 + at + 1.95, h / 2, z + s * 0.15, false));
      b.add(mesh(new THREE.BoxGeometry(1.9, 0.12, 0.5), stone, x0 + at, 5.45, z + s * 0.25, false));
    }
  }
  // blind arches with tile pictures in them, a sill high so that nobody takes them for doors, and awnings over the shutters
  const tile = new THREE.MeshStandardMaterial({ map: mosaic(), roughness: 0.4 });
  const pale = mat(0xe8d6b4, 0.85);
  const canvas = [mat(0xa8322c, 0.9), mat(0x2f6a5a, 0.9)];
  const pane = new THREE.Shape().moveTo(-1.05, 0).lineTo(1.05, 0).lineTo(1.05, 2.1).absarc(0, 2.1, 1.05, 0, Math.PI, false).lineTo(-1.05, 0);
  const inner = new THREE.ShapeGeometry(pane, 10);
  const uv = inner.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.1 + 0.5, uv.getY(i) / 3.15);
  const ring = new THREE.TorusGeometry(1.15, 0.14, 6, 18, Math.PI);
  const arch = (x: number, z: number, turn: number): void => {
    const g = new THREE.Group();
    g.add(mesh(inner, tile, 0, 0, 0.03, false));
    g.add(mesh(ring, pale, 0, 2.1, 0.06));
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.26, 2.1, 0.22), pale, s * 1.16, 1.05, 0.08));
    g.add(mesh(new THREE.BoxGeometry(2.8, 0.2, 0.45), pale, 0, -0.1, 0.18));
    g.position.set(x, 1.15, z);
    g.rotation.y = turn;
    b.add(g);
  };
  const awning = new THREE.BoxGeometry(1.9, 0.06, 0.95);
  for (let i = 0; i < 5; i++) {
    const x = x0 + 2.6 + i * 3.95;
    arch(x, z0, 0);
    arch(x, z1, Math.PI);
    for (const [z, s] of [[z0, 1], [z1, -1]] as const) {
      const a = mesh(awning, canvas[i % 2], x, 7.75, z + s * 0.42);
      a.rotation.x = s * 0.5;
      b.add(a);
    }
  }
  for (const z of [507.5, 514, 520.5]) arch(x1, z, -Math.PI / 2);
  const lantern = basic(0xffc46a);
  for (let i = 0; i < 4; i++) for (const [z, s] of [[z0, 1], [z1, -1]] as const) b.add(mesh(new THREE.BoxGeometry(0.22, 0.42, 0.22), lantern, x0 + 4.55 + i * 3.95, 3.3, z + s * 0.42, false));
  const sky = basic(0xffffff);
  sky.map = eveningSky();
  b.add(mesh(new THREE.BoxGeometry(x1 - x0 + 0.7, 0.3, z1 - z0 + 0.7), sky, (x0 + x1) / 2, h + 0.15, (z0 + z1) / 2));
  b.add(neonSign('MIRACLE MILE SHOPS', '#f7f5ef', '#c8102e', 8, 1.3, undefined, 0.1), x1 - 0.06, 7.6, 514, -Math.PI / 2);

  // the pool with its jets, and every minute and a half a rain storm of twenty seconds over it
  const rim = mesh(new THREE.TorusGeometry(POOL.r, 0.28, 8, 40), stone, POOL.x, 0.42, POOL.z);
  rim.rotation.x = Math.PI / 2;
  b.add(rim);
  b.add(mesh(new THREE.CylinderGeometry(POOL.r + 0.1, POOL.r + 0.25, 0.42, 40, 1, true), stone, POOL.x, 0.21, POOL.z));
  b.add(mesh(new THREE.CircleGeometry(POOL.r, 40).rotateX(-Math.PI / 2), mat(0x1f6f8f, 0.1, 0.2, { emissive: 0x1a7fa8, emissiveIntensity: 0.45 }), POOL.x, 0.36, POOL.z, false));
  for (let k = -3; k <= 3; k++) {
    const w = Math.sqrt(Math.max(0, (POOL.r + 0.25) ** 2 - k * k));
    b.collider(POOL.x - w, POOL.x + w, POOL.z + k - 0.5, POOL.z + k + 0.5, 0, 0.7, true);
  }
  const spray = new THREE.MeshBasicMaterial({ color: 0xd6f1ff, transparent: true, opacity: 0.55, depthWrite: false });
  const jets: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i === 8 ? 0 : 2.3;
    const jet = new THREE.Mesh(new THREE.ConeGeometry(i === 8 ? 0.22 : 0.12, 1, 7, 1, true).translate(0, 0.5, 0), spray);
    jet.position.set(POOL.x + Math.cos(a) * r, 0.36, POOL.z + Math.sin(a) * r);
    jet.userData.dynamic = true;
    b.add(jet);
    jets.push(jet);
  }
  const drops: number[] = [];
  for (let i = 0; i < 260; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt((i + 0.5) / 260) * 3.4;
    const y = (i * 0.618034) % 1;
    drops.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * r, y + 0.05, Math.sin(a) * r);
  }
  const streaks = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(drops, 3));
  const wet = new THREE.LineBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.6, depthWrite: false });
  // two copies one above the other slide down and start over: rain without a seam
  const rain = [0, 1].map(() => {
    const l = new THREE.LineSegments(streaks, wet);
    l.scale.y = 9;
    l.position.set(POOL.x, 0, POOL.z);
    l.userData.dynamic = true;
    l.visible = false;
    b.add(l);
    return l;
  });
  const clouds = basic(0x3a4560);
  const cloud = mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.5, 28), clouds, POOL.x, 9.4, POOL.z, false);
  cloud.userData.dynamic = true;
  b.add(cloud);
  b.every((_dt, t) => {
    const at = t % 90;
    const storm = at < 20;
    jets.forEach((j, i) => (j.scale.y = i === 8 ? 2.2 + Math.sin(t * 1.3) * 0.9 : 1.1 + Math.sin(t * 2 + (i * Math.PI) / 2) * 0.55));
    for (const [i, l] of rain.entries()) {
      l.visible = storm;
      // over the pool only: what is above the clouds or under the water is hidden by them
      l.position.y = 0.36 + (((i * 9 - t * 9) % 18) + 18) % 18 - 9;
    }
    clouds.color.setHex(storm && at % 5 < 0.12 ? 0xf2f6ff : 0x3a4560);
  });
  b.light(0xffd9a0, 18, 20, 71, 6, 508, 0.9);
  b.light(0x9fd4ff, 16, 18, 77, 5, 518, 0.9);

  // benches down the middle and round the pool, planters between them
  const wood = mat(0x7a5230, 0.75);
  const green = mat(0x3f7a3a, 0.9);
  const bench = (x: number, z: number, yaw: number): void => {
    const along = Math.abs(Math.sin(yaw)) > 0.5;
    b.box(x, 0, z, along ? 0.6 : 1.9, 0.46, along ? 1.9 : 0.6, wood, false);
    b.seat({ kind: 'bench', x, y: 0, z, h: 0.46, yaw });
  };
  const plants = new Kit();
  for (const x of [22, 34, 46, 58]) {
    b.box(x, 0, 514, 1.3, 0.6, 1.3, dark, true);
    b.add(mesh(new THREE.BoxGeometry(1.15, 0.5, 1.15), green, x, 0.8, 514));
    b.add(mesh(new THREE.ConeGeometry(0.42, 0.9, 8), green, x, 1.45, 514));
    bench(x + 2.2, 514, 0);
  }
  for (const [x, z] of [[68.2, 506.4], [68.2, 521.6], [85, 506.4], [85, 521.6]] as const) {
    pottedPalm(plants, x, z, 4.6, 0x7a5a3a);
    b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 5, true);
  }
  plants.flush(b.root);
  bench(77, 507, 0);
  bench(77, 521, Math.PI);
  bench(84, 514, -Math.PI / 2);
  b.zone('Miracle Mile Shops', WEST - 5, x1, 508.5, 519.5);
  b.zone('Miracle Mile Shops Fountain Court', x0, x1, z0, z1);
  b.crowd.tourists.push(
    { pts: [[19, 512], [64, 512], [70, 508], [83, 508], [83, 520], [70, 520], [64, 516.2], [19, 516.2]], prop: 'camera' },
    { pts: [[60, 511.6], [28, 511.6], [28, 516.4], [60, 516.4]], prop: 'cig' },
    { pts: [[72, 507], [82, 507], [82, 521], [72, 521]], prop: 'camera' }
  );
}

function shops(b: WorldBuilder): void {
  const c = new FrontCluster(42, 514, 90);
  for (const [row, facing, plane] of [[NORTH_ROW, 'south', NORTH], [SOUTH_ROW, 'north', SOUTH]] as const) {
    for (const [id, a0, a1] of row) {
      const s = FRONTS.find((f) => f.id === id);
      if (!s) throw new Error(`Miracle Mile: no shop ${id}`);
      shopFront(b, c.k, A, { ...s, facing, plane, a0, a1, d: 0.7, h: 5.4, groundH: 3.8, signH: 0.95, patio: undefined, awning: undefined, blade: undefined, topSign: undefined, doorAt: undefined, noMap: true }, c.pools);
    }
  }
  c.flush(b);
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'west', outer: 11.15, inner: 16, at: 514, width: 7, mouth: 8, height: 4.7, wall: 0xf4f1ea, ceiling: 0xf7f3ea, trim: 0xc8102e, carpet: ['#cfc6b6', '#c8102e', '#e9e2d4'], tiles: ['#d8cfbf', '#b9ae9b'], name: { text: 'MIRACLE MILE SHOPS', bg: '#f7f5ef', fg: '#c8102e' }, windows: true });
  b.light(0xfff0d8, 12, 14, 13.5, 4, 514, 0.9);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, MIRACLE_SHOPS, [hall, shops, door], { vertices: 26000, geometryMB: 2, canvasMB: 30 });
}
