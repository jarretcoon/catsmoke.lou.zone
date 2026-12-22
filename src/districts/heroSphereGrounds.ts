// The open ground round the Sphere as the photos show it: asphalt inside the ring roads, kerbed islands of pale gravel with bare winter
// trees, dry grass and rocks, and rows of pale concrete barriers. Nothing here stands in a lane (`blocked`).
import { PAVING_Y } from '../world/buildingKit.ts';
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, board, canvasTexture, solid, words } from './heroNynyKit.ts';

const TAU = Math.PI * 2;

/** The ground inside the ring roads and the lots, which is laid as asphalt (the map has it as bare earth). */
const ASPHALT: ReadonlyArray<readonly [number, number]> = [
  [880, -502], [1010, -502], [1040, -492], [1084, -534], [1106, -590], [1110, -650], [1080, -684], [1076, -722], [1094, -770], [1096, -803], [838, -804], [839, -700],
  [852, -682], [870, -676], [880, -640],
];

/** The islands: middle, turn, half length. */
const ISLANDS: ReadonlyArray<readonly [number, number, number, number]> = [
  [905, -604, 0, 7], [952, -596, -0.1, 9], [1020, -628, 0.7, 7], [1072, -624, 1.35, 9], [1076, -668, 1.5, 8], [1066, -748, -1, 7], [1026, -786, 0, 8],
  [868, -780, 0.6, 6], [876, -796, 0, 6], [986, -537, 0, 8], [1042, -537, 0, 8], [1024, -508, 0, 8], [906, -530, 0, 7], [1078, -594, 0, 7],
];

/** Barriers in a line along the edge of a lot: from, to. */
const BARRIERS: ReadonlyArray<readonly [number, number, number, number]> = [
  [1066, -704, 1066, -684], [958, -608, 1002, -604], [1050, -772, 1066, -760], [884, -574, 884, -546],
];

const BARRIER_SIDE = [[-0.3, 0], [0.3, 0], [0.3, 0.18], [0.13, 0.42], [0.1, 0.82], [-0.1, 0.82], [-0.13, 0.42], [-0.3, 0.18]] as const;

export function* sphereGrounds(b: DistrictBuilder, y0: number, blocked: (x: number, z: number, r: number) => boolean): Generator<string, void, void> {
  const tar = canvasTexture(b, 256, 256, (c) => {
    c.fillStyle = '#3d3e41';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      const v = 44 + Math.floor(b.rand() * 40);
      c.fillStyle = `rgba(${v},${v},${v + 2},0.5)`;
      c.fillRect(b.rand() * 256, b.rand() * 256, 1.6, 1.6);
    }
    c.strokeStyle = 'rgba(22,22,24,0.55)';
    c.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      let x = b.rand() * 256;
      let y = b.rand() * 256;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 7; k++) c.lineTo((x += (b.rand() - 0.4) * 34), (y += (b.rand() - 0.5) * 34));
      c.stroke();
    }
  });
  tar.wrapS = tar.wrapT = THREE.RepeatWrapping;
  tar.repeat.set(1 / 9, 1 / 9); // the shape's uv is in metres
  tar.anisotropy = 8;
  const mat = b.res.material(new THREE.MeshStandardMaterial({ map: tar, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  const asphalt = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(ASPHALT.map(([x, z]) => new THREE.Vector2(x, -z)))), mat);
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.y = y0 + PAVING_Y;
  asphalt.receiveShadow = true;
  b.add(asphalt);
  yield 'asphalt';

  const kerb = new Pile();
  const gravel = new Pile();
  const straw = new Pile();
  const bark = new Pile();
  const rock = new Pile();
  const block = new Pile();
  const limb = (x: number, y: number, z: number, dx: number, dy: number, dz: number, r: number, deep: number): void => {
    const len = Math.hypot(dx, dy, dz);
    const g = new THREE.CylinderGeometry(r * 0.62, r, len, 5, 1, true);
    g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len)));
    bark.add(g, x, y, z);
    if (deep <= 0) return;
    for (let i = 0; i < 3; i++) {
      const t = 0.55 + 0.45 * ((i + 1) / 3);
      const a = b.rand() * TAU;
      const l = len * (0.5 + b.rand() * 0.22);
      limb(x + dx * t, y + dy * t, z + dz * t, Math.cos(a) * l * 0.62, l * 0.78, Math.sin(a) * l * 0.62, r * 0.52, deep - 1);
    }
  };
  for (const [ix, iz, yaw, half] of ISLANDS) {
    const on = (u: number, v: number): [number, number] => [ix + Math.cos(yaw) * u + Math.sin(yaw) * v, iz - Math.sin(yaw) * u + Math.cos(yaw) * v];
    if ([-1, -0.5, 0, 0.5, 1].some((s) => blocked(...on(s * half, 0), 2))) continue;
    const s = new THREE.Shape();
    s.absarc(half - 1.5, 0, 1.5, -Math.PI / 2, Math.PI / 2, false);
    s.absarc(-half + 1.5, 0, 1.5, Math.PI / 2, Math.PI * 1.5, false);
    for (const [pile, top, k] of [[kerb, 0.15, 1], [gravel, 0.18, 0.965]] as const) {
      const g = new THREE.ExtrudeGeometry(s, { depth: top, bevelEnabled: false, curveSegments: 8 });
      g.scale(k, k, 1);
      g.rotateX(-Math.PI / 2);
      pile.add(g, ix, y0, iz, 0, yaw);
    }
    for (const u of [-half * 0.55, half * 0.5]) {
      const [x, z] = on(u, 0);
      limb(x, y0 + 0.15, z, (b.rand() - 0.5) * 0.3, 1.9, (b.rand() - 0.5) * 0.3, 0.085, 3);
      b.collider(x - 0.12, x + 0.12, z - 0.12, z + 0.12, y0, y0 + 3, true);
    }
    for (let k = 0; k < 9; k++) {
      const [x, z] = on((b.rand() * 2 - 1) * (half - 1.2), (b.rand() * 2 - 1) * 0.9);
      if (k % 3 === 2) {
        const r = 0.16 + b.rand() * 0.2;
        rock.add(new THREE.DodecahedronGeometry(r, 0), x, y0 + 0.18 + r * 0.4, z, b.rand(), b.rand() * 3);
        continue;
      }
      for (let q = 0; q < 11; q++) {
        const h = 0.4 + b.rand() * 0.5;
        const g = new THREE.ConeGeometry(0.022, h, 3, 1, true);
        g.translate(0, h / 2, 0);
        const a = b.rand() * TAU;
        const lean = 0.12 + b.rand() * 0.42;
        straw.add(g, x, y0 + 0.17, z, Math.cos(a) * lean, 0, Math.sin(a) * lean);
      }
    }
  }
  for (const [ax, az, bx, bz] of BARRIERS) {
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(-(bz - az), bx - ax);
    const n = Math.floor(len / 3.4);
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n;
      const z = az + ((bz - az) * k) / n;
      if (blocked(x, z, 1.8)) continue;
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(BARRIER_SIDE.map(([u, v]) => new THREE.Vector2(u, v))), { depth: 3, bevelEnabled: false });
      g.translate(0, 0, -1.5);
      g.rotateY(Math.PI / 2);
      block.add(g, x, y0, z, 0, yaw);
      for (const u of [-1, 0, 1]) {
        const px = x + Math.cos(yaw) * u;
        const pz = z - Math.sin(yaw) * u;
        b.collider(px - 0.5, px + 0.5, pz - 0.5, pz + 0.5, y0, y0 + 0.82);
      }
    }
  }
  kerb.mesh(b, solid(b, 0xb9b6ae, 0.95));
  gravel.mesh(b, solid(b, 0xa89882, 1));
  straw.mesh(b, solid(b, 0xc9a861, 0.95));
  bark.mesh(b, solid(b, 0x75675a, 0.95), true);
  rock.mesh(b, solid(b, 0x9b8b78, 0.95), true);
  block.mesh(b, solid(b, 0xd2d0ca, 0.92), true);
  yield 'islands';

  // the two big cream panels in white frames on the staff garage's Koval Lane side
  const trim = new Pile();
  const paint = (c: CanvasRenderingContext2D, W: number, H: number): void => {
    c.fillStyle = '#c9b277';
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(90,70,30,0.35)';
    for (let i = 1; i < 6; i++) c.fillRect(0, (H * i) / 6, W, 2);
    words(c, 'STAFF', W / 2, H * 0.4, W * 0.7, H * 0.13, '600 #px Arial, sans-serif', '#1c1a16');
    words(c, 'PARKING', W / 2, H * 0.55, W * 0.7, H * 0.13, '600 #px Arial, sans-serif', '#1c1a16');
  };
  const [north, south] = [[796.55, -683], [796.85, -610]];
  const sign = board(b, 14.4, 15.4, north[0] - 0.62, y0 + 9.4, north[1], -Math.PI / 2, 26, paint, 0.45);
  const twin = new THREE.Mesh(sign.geometry, sign.material);
  twin.position.set(south[0] - 0.62, y0 + 9.4, south[1]);
  twin.rotation.y = -Math.PI / 2;
  b.add(twin);
  for (const [x, z] of [north, south]) {
    trim.add(new THREE.BoxGeometry(0.6, 1, 16.4), x - 0.3, y0 + 17.6, z);
    trim.add(new THREE.BoxGeometry(0.58, 15.4, 14.4), x - 0.3, y0 + 9.4, z);
    for (const s of [-7.7, 7.7]) trim.add(new THREE.BoxGeometry(0.9, 17.2, 1), x - 0.45, y0 + 9.5, z + s);
  }
  trim.mesh(b, solid(b, 0xe4e0d6, 0.9), true);
  yield 'garage signs';
}
