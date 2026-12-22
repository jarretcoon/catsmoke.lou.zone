// The way in to the Luxor on foot: the paved forecourt round the obelisk and the small sphinxes, a walk with low lamps along the south side of the
// entrance building, and over the drive to the casino's doors (src/districts/insideLuxor.district.ts opens them). World metres in, district-local out.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { ORIGIN } from './heroLuxorPlan.ts';
import { lit, picture, slab, std } from './heroLuxorKit.ts';

/** The walk's two edges, between the planters and the palms. */
const WALK_Z = [2174.2, 2179] as const;
/** The drive's asphalt under the sphinx, and its height. */
const DRIVE_X = [-169.1, -156.9] as const;
const DRIVE_Y = 0.06;
/** The driving lanes the walk crosses (their middles; way/1419276045, 1213534964, 29713368), and what they need each way: no paving lies on them, only stripes. */
const LANES_X = [-99.4, -138.8, -151.1] as const;
const LANE_HALF = 3.1;
/** The middle doors. */
const DOOR_Z = 2156;

export function buildWalk(b: DistrictBuilder): void {
  const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, m: THREE.Material): THREE.Mesh =>
    slab(b, x0 - ORIGIN.x, x1 - ORIGIN.x, y0, y1, z0 - ORIGIN.z, z1 - ORIGIN.z, m);
  /** Flat paving: its picture is TILE metres wide, whatever the size of the piece. */
  const TILE = 4;
  const pave = (x0: number, x1: number, z0: number, z1: number, y: number, m: THREE.Material): void => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2);
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / TILE, (uv.getY(i) * (z1 - z0)) / TILE);
    const o = new THREE.Mesh(b.res.geometry(g), m);
    o.position.set((x0 + x1) / 2 - ORIGIN.x, y, (z0 + z1) / 2 - ORIGIN.z);
    o.receiveShadow = true;
    b.root.add(o);
  };
  const flags = picture(b, 256, 256, (g) => {
    g.fillStyle = '#a08c68';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        g.fillStyle = `hsl(38, ${26 + ((i * 3 + j * 5) % 4) * 3}%, ${66 + ((i * 5 + j * 3) % 5) * 2}%)`;
        g.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61);
      }
  });
  const stone = std(b, { map: flags, roughness: 0.85 });
  const edge = std(b, { color: 0x8a4a34, roughness: 0.85 });
  const white = std(b, { color: 0xe9e2cf, roughness: 0.8 });

  // the forecourt up to the drive in front of the sphinx, and the walk between two red edges, open where a lane runs through
  pave(-94.6, -47, 2133, WALK_Z[1], 0.03, stone);
  const stripes: [x: number, z: number, y: number][] = [];
  const cross = (from: number, to: number, z: number, y: number): void => {
    for (let x = from - 0.6; x > to + 0.3; x -= 1.2) stripes.push([x, z, y]);
  };
  const middle = (WALK_Z[0] + WALK_Z[1]) / 2;
  cross(-94.6, LANES_X[0] - LANE_HALF, middle, 0.045);
  for (const [i, lane] of LANES_X.entries()) {
    const x1 = lane - LANE_HALF;
    const x0 = i + 1 < LANES_X.length ? LANES_X[i + 1] + LANE_HALF : DRIVE_X[1];
    pave(x0, x1, WALK_Z[0], WALK_Z[1], 0.03, stone);
    for (const z of WALK_Z) pave(x0, x1, z - 0.15, z + 0.15, 0.036, edge);
    if (i) cross(lane + LANE_HALF, x1, middle, 0.045);
  }
  // under the sphinx: a stone strip on the near side of the drive, clear of its lane, then stripes across to the doors
  pave(DRIVE_X[1] - 2.6, DRIVE_X[1], 2153.7, WALK_Z[1], DRIVE_Y + 0.01, stone);
  cross(DRIVE_X[1] - 2.6, DRIVE_X[0], DOOR_Z, DRIVE_Y + 0.015);
  const bars = new THREE.InstancedMesh(b.res.geometry(new THREE.PlaneGeometry(0.6, 4.2).rotateX(-Math.PI / 2)), white, stripes.length);
  const m4 = new THREE.Matrix4();
  stripes.forEach(([x, z, y], i) => bars.setMatrixAt(i, m4.makeTranslation(x - ORIGIN.x, y, z - ORIGIN.z)));
  bars.name = 'luxor-crossing';
  bars.receiveShadow = true;
  bars.computeBoundingSphere();
  b.root.add(bars);

  // low lamps along the walk, and a sign where it leaves the forecourt
  const post = std(b, { color: 0x6b4f2a, roughness: 0.5, metalness: 0.6 });
  const glow = lit(b, { color: 0xffe2a8, emissive: 0xffc870, roughness: 0.5 }, 0.3, 2.2);
  for (const x of [-145, -132, -123, -114, -105])
    for (const z of [WALK_Z[0] + 0.35, WALK_Z[1] - 0.35]) {
      box(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, 0.75, post);
      box(x - 0.16, x + 0.16, z - 0.16, z + 0.16, 0.75, 0.95, glow);
      b.collider(x - 0.16 - ORIGIN.x, x + 0.16 - ORIGIN.x, z - 0.16 - ORIGIN.z, z + 0.16 - ORIGIN.z, 0, 0.95, true);
    }
  const words = picture(b, 512, 160, (g) => {
    g.fillStyle = '#1d1a16';
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = '#d9b25a';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 496, 144);
    g.fillStyle = '#ffdf95';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 74px Georgia, serif';
    g.fillText('LUXOR', 256, 58);
    g.font = '34px Georgia, serif';
    g.fillText('Casino entrance', 256, 118);
  }, false);
  const face = lit(b, { map: words, emissiveMap: words, roughness: 0.6 }, 0.55, 1.3);
  // it stands on the south edge of the walk, square to it, so it is read from the Boulevard
  box(-105.1, -104.7, 2179.4, 2183.6, 0, 0.7, white);
  box(-105, -104.8, 2179.5, 2183.5, 0.7, 2.2, post);
  const g = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(4, 1.25)), face);
  g.position.set(-104.78 - ORIGIN.x, 1.45, 2181.5 - ORIGIN.z);
  g.rotation.y = Math.PI / 2;
  b.root.add(g);
  b.collider(-105.1 - ORIGIN.x, -104.7 - ORIGIN.x, 2179.4 - ORIGIN.z, 2183.6 - ORIGIN.z, 0, 2.2, true);
}
