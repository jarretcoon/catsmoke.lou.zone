// Shop windows somebody can look into: a shallow lit room behind the glass with a floor, a back wall, shelves of shoes and boxes, rails of shirts and
// dressed mannequins. Everything that repeats is instanced (one draw a kind for a whole street front) and the lot is only there while somebody is near;
// from further off the flat pictures stand in the same openings.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Front } from './heroBlvdKit.ts';
import { std } from './heroParisKit.ts';

export type Goods = 'shoes' | 'clothes' | 'gifts' | 'jewels';
export interface Bay {
  f: Front;
  u0: number;
  u1: number;
  y0: number;
  y1: number;
  goods: Goods;
  /** Where the doors are along the front: nothing stands behind them. */
  doors?: readonly number[];
  /** Where the window goes on round a corner at its left or right end: the tangent of half the turn, and no end wall there. */
  mitre?: readonly [number | null, number | null];
}

/** How deep the window is, and how near he has to be for it to be there. */
const DEEP = 1.5;
const NEAR = 48;

const PALETTE: Record<Goods, readonly number[]> = {
  shoes: [0xf2f2ee, 0x1d1f24, 0xc9ccd0, 0xd9d2c2, 0x2b4a86, 0xb3302a, 0x3b3f45, 0xe9e6df, 0x5a7a52, 0xd9a441],
  clothes: [0x1f2328, 0xece7dd, 0x9a8f80, 0x3d4b5c, 0xb8a58a, 0x6d2a34, 0x55604e, 0xd8d3c8, 0x2d3140],
  gifts: [0xd23a34, 0x2f7fc0, 0xf0b93a, 0x3a9a6a, 0xe57aa8, 0xf4efe4, 0x7a4fb0, 0xf08a3a, 0x24262c],
  jewels: [0xf6eeec, 0xf0d5d2, 0xe9c7c4, 0xffffff],
};
/** The one on the stand in front is never white on white. */
const SHOWN = [0xe0482e, 0x2f6fd0, 0xf0b030, 0x3f9a5a, 0xe57aa8];
const WALLS: Record<Goods, [wall: number, floor: number, shelf: number]> = {
  shoes: [0x6b7079, 0x3f4247, 0xf0f1f2],
  clothes: [0xa98d69, 0x6e5138, 0x2b2622],
  gifts: [0xbfb49c, 0x8d7a5e, 0xf7f5ef],
  jewels: [0xe3b9b8, 0xb99591, 0xffffff],
};

export const paint = (g: THREE.BufferGeometry, c: number): THREE.BufferGeometry => {
  const col = new THREE.Color(c);
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [col.r, col.g, col.b][i % 3]), 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
};
export const merged = (parts: THREE.BufferGeometry[]) => {
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
};
/** A flat outline (x forward, y up) made `w` thick, its middle at z 0. */
export const slab = (pts: readonly (readonly [number, number])[], w: number) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2);
  return g;
};

/** The things on show, each at its own origin (feet, sole or shelf height at y 0), facing +z. White takes the instance's colour. */
export const things = {
  // a sneaker seen from the side: the upper, and apart from it the pale sole with its tongue and laces
  upper: () => merged([paint(slab([[-0.14, 0.03], [0.07, 0.03], [0.145, 0.035], [0.14, 0.06], [0.085, 0.078], [0.03, 0.105], [-0.02, 0.15], [-0.075, 0.145], [-0.1, 0.125], [-0.142, 0.14]], 0.088), 0xffffff)]),
  sole: () =>
    merged([
      paint(slab([[-0.148, 0], [0.1, 0], [0.152, 0.016], [0.15, 0.036], [-0.15, 0.036]], 0.1), 0xf4f3ef),
      paint(slab([[-0.012, 0.14], [0.052, 0.094], [0.064, 0.102], [0.004, 0.162]], 0.05), 0xe9e7e1),
      paint(slab([[-0.075, 0.149], [-0.018, 0.153], [-0.018, 0.147], [-0.075, 0.143]], 0.06), 0x2a2b2e),
    ]),
  carton: () => merged([paint(new THREE.BoxGeometry(0.33, 0.1, 0.21).translate(0, 0.05, 0), 0xffffff), paint(new THREE.BoxGeometry(0.342, 0.03, 0.222).translate(0, 0.108, 0), 0xe2e2e2)]),
  mug: () => merged([paint(new THREE.CylinderGeometry(0.045, 0.036, 0.15, 10).translate(0, 0.075, 0), 0xffffff), paint(new THREE.CylinderGeometry(0.047, 0.047, 0.014, 10).translate(0, 0.157, 0), 0x24262c), paint(new THREE.CylinderGeometry(0.005, 0.005, 0.1, 5).translate(0.012, 0.21, 0), 0xf6f6f2)]),
  // a shirt on a hanger: the rail is at y 0, it hangs below
  shirt: () => {
    const body = slab([[-0.22, -0.72], [0.22, -0.72], [0.21, -0.2], [0.33, -0.36], [0.4, -0.29], [0.24, -0.09], [0.08, -0.05], [0, -0.09], [-0.08, -0.05], [-0.24, -0.09], [-0.4, -0.29], [-0.33, -0.36], [-0.21, -0.2]], 0.06);
    return merged([paint(body, 0xffffff), paint(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 4).translate(0, -0.02, 0), 0x9a9da2)]);
  },
  // a mannequin in three parts: the white figure, its top, its trousers
  figure: () => {
    const limb = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r0: number, r1: number) => {
      const [a, b] = [new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)];
      const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), 8);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
      g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      return paint(g, 0xffffff);
    };
    return merged([
      paint(new THREE.SphereGeometry(0.1, 12, 9).scale(0.82, 1.22, 0.96).translate(0, 1.68, 0.01), 0xffffff),
      limb(0, 1.46, 0, 0, 1.6, 0.005, 0.055, 0.045),
      limb(0.235, 1.2, -0.02, 0.27, 0.9, 0.05, 0.038, 0.03),
      limb(-0.235, 1.2, -0.02, -0.19, 0.96, 0.12, 0.038, 0.03),
      paint(new THREE.SphereGeometry(0.042, 7, 5).scale(0.8, 1.5, 0.6).translate(0.275, 0.84, 0.06), 0xffffff),
      paint(new THREE.SphereGeometry(0.042, 7, 5).scale(0.8, 1.5, 0.6).translate(-0.18, 0.9, 0.15), 0xffffff),
      paint(new THREE.BoxGeometry(0.09, 0.06, 0.25).translate(0.1, 0.07, 0.05), 0xf4f3ef),
      paint(new THREE.BoxGeometry(0.09, 0.06, 0.25).translate(-0.1, 0.07, 0.03), 0xf4f3ef),
      paint(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 18).translate(0, 0.02, 0.02), 0xb9bcc0),
    ]);
  },
  top: () => {
    const body = new THREE.CylinderGeometry(0.2, 0.165, 0.56, 14).scale(1, 1, 0.6).translate(0, 1.2, 0);
    const yoke = new THREE.SphereGeometry(0.2, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 0.6).translate(0, 1.48, 0);
    const arm = (s: number) => new THREE.CylinderGeometry(0.066, 0.058, 0.32, 9).rotateZ(s * 0.14).translate(s * 0.225, 1.34, -0.01);
    return merged([body, yoke, arm(1), arm(-1)].map((g) => paint(g, 0xffffff)));
  },
  trousers: () => {
    const leg = (s: number) => new THREE.CylinderGeometry(0.092, 0.062, 0.82, 10).rotateZ(s * 0.03).translate(s * 0.092, 0.52, 0.01);
    return merged([new THREE.CylinderGeometry(0.168, 0.17, 0.16, 14).scale(1, 1, 0.64).translate(0, 0.94, 0), leg(1), leg(-1)].map((g) => paint(g, 0xffffff)));
  },
  // a ring stand under its glass bell, small and bright
  jewel: () => merged([paint(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 10).translate(0, 0.025, 0), 0xffffff), paint(new THREE.ConeGeometry(0.022, 0.1, 8).translate(0, 0.1, 0), 0xfaf3f1), paint(new THREE.TorusGeometry(0.02, 0.006, 5, 10).rotateX(Math.PI / 2).translate(0, 0.12, 0), 0xe0b45a), paint(new THREE.OctahedronGeometry(0.012).translate(0.022, 0.128, 0), 0xffffff)]),
} satisfies Record<string, () => THREE.BufferGeometry>;
export type Thing = keyof typeof things;

/** A dressed mannequin in its three pieces (feet at y 0, facing +z), for a shop window that is not one of these. */
export const mannequin = { figure: things.figure, top: things.top, trousers: things.trousers };

/** Lit by its own shop: what it shows after dark (and in the shade of the awning by day) is its own colour. */
function lamplit(b: DistrictBuilder, day: number, night: number): THREE.MeshStandardMaterial {
  const m = std(b, { color: 0xffffff, vertexColors: true, roughness: 0.75, emissive: 0xfff0dc, emissiveIntensity: day });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;');
  };
  m.customProgramCacheKey = () => 'shop-window';
  b.nightGlow(m, day, night);
  return m;
}

export function shopWindows(b: DistrictBuilder, bays: readonly Bay[], flat: THREE.Object3D, glass: THREE.Material): THREE.Group {
  const places = Object.fromEntries(Object.keys(things).map((k) => [k, [] as { m: THREE.Matrix4; c: number }[]])) as Record<Thing, { m: THREE.Matrix4; c: number }[]>;
  const rooms: THREE.BufferGeometry[] = [];
  const panes: THREE.BufferGeometry[] = [];
  let seed = 7;
  const next = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  for (const { f, u0: left, u1: right, y0, y1, goods, doors = [], mitre = [null, null] } of bays) {
    const [u0, u1] = [left + (mitre[0] ?? 0) * DEEP, right - (mitre[1] ?? 0) * DEEP];
    const yaw = f.yaw;
    const colours = PALETTE[goods];
    const [wall, floor, shelf] = WALLS[goods];
    const any = () => colours[Math.floor(next() * colours.length)];
    const put = (t: Thing, u: number, y: number, d: number, turn = 0, c = any(), size = 1) => {
      const [x, z] = f.at(u, d);
      places[t].push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw + turn), new THREE.Vector3(size, size, size)), c });
    };
    const box = (c: number, a: number, e: number, l: number, h: number, d0: number, d1: number, to = rooms) => {
      const [x, z] = f.at((a + e) / 2, (d0 + d1) / 2);
      to.push(paint(new THREE.BoxGeometry(e - a, h - l, d1 - d0).rotateY(yaw).translate(x, (l + h) / 2, z), c));
    };
    const clear = (u: number, r: number) => doors.every((q) => Math.abs(q - u) > r);
    // the room: floor, back, both ends, ceiling with a strip of light
    box(floor, left, right, y0 - 0.02, y0 + 0.02, -DEEP, 0);
    box(wall, u0, u1, y0, y1, -DEEP - 0.04, -DEEP);
    if (mitre[0] === null) box(wall, u0 - 0.03, u0 + 0.03, y0, y1, -DEEP, 0);
    if (mitre[1] === null) box(wall, u1 - 0.03, u1 + 0.03, y0, y1, -DEEP, 0);
    box(0xd8d8d6, left, right, y1 - 0.03, y1 + 0.01, -DEEP, 0);
    box(0xffffff, u0 + 0.3, u1 - 0.3, y1 - 0.08, y1 - 0.03, -0.75, -0.6);
    const pane = f.at((left + right) / 2, 0.1);
    panes.push(new THREE.PlaneGeometry(right - left, y1 - y0).rotateY(yaw).translate(pane[0], (y0 + y1) / 2, pane[1]));

    const tops = Math.min(y1 - 0.45, y0 + 5);
    if (goods === 'shoes') {
      // shelves up the back wall, a shoe a foot; cartons stacked under them; now and then one on a stand at the glass
      const step = 0.42;
      let row = 0;
      for (let y = y0 + 0.85; y < tops; y += step, row++) {
        box(shelf, u0 + 0.12, u1 - 0.12, y - 0.03, y, -DEEP, -DEEP + 0.3);
        box(0xffffff, u0 + 0.12, u1 - 0.12, y - 0.045, y - 0.03, -DEEP + 0.24, -DEEP + 0.29);
        for (let u = u0 + 0.36; u < u1 - 0.3; u += 0.43) {
          const c = any();
          const turn = -0.25 + (row % 2) * 0.12;
          put('upper', u, y, -DEEP + 0.16, turn, c);
          put('sole', u, y, -DEEP + 0.16, turn, 0xffffff);
        }
      }
      for (let u = u0 + 0.4; u < u1 - 0.3; u += 0.4) for (let n = 0, high = 1 + Math.floor(next() * 4); n < high; n++) put('carton', u, y0 + 0.02 + n * 0.125, -DEEP + 0.2, (next() - 0.5) * 0.12);
      for (let u = u0 + 0.9; u < u1 - 0.6; u += 1.5) {
        if (!clear(u, 1.5)) continue;
        const high = 0.35 + 0.25 * Math.floor(next() * 3);
        box(0x2a2c31, u - 0.3, u + 0.3, y0, y0 + high, -0.62, -0.18);
        put('upper', u, y0 + high, -0.4, -0.5, SHOWN[Math.floor(next() * SHOWN.length)], 1.7);
        put('sole', u, y0 + high, -0.4, -0.5, 0xffffff, 1.7);
      }
    } else if (goods === 'clothes') {
      // a rail along the back with shirts edge on to the glass, folded ones on the shelf over it, mannequins in front
      box(shelf, u0 + 0.15, u1 - 0.15, y0 + 1.72, y0 + 1.75, -DEEP + 0.3, -DEEP + 0.33);
      for (let u = u0 + 0.35; u < u1 - 0.3; u += 0.15) put('shirt', u, y0 + 1.7, -DEEP + 0.32, 1.25 + next() * 0.25);
      box(0xe9dcc4, u0 + 0.15, u1 - 0.15, y0 + 2.05, y0 + 2.09, -DEEP, -DEEP + 0.36);
      for (let u = u0 + 0.4; u < u1 - 0.3; u += 0.46) for (let n = 0, c = any(); n < 3; n++) put('carton', u, y0 + 2.09 + n * 0.07, -DEEP + 0.18, 0, c, 0.62);
      if (y1 - y0 > 4) {
        // the wall goes on up: a second rail
        box(shelf, u0 + 0.15, u1 - 0.15, y0 + 3.42, y0 + 3.45, -DEEP + 0.3, -DEEP + 0.33);
        for (let u = u0 + 0.35; u < u1 - 0.3; u += 0.17) put('shirt', u, y0 + 3.4, -DEEP + 0.32, 1.25 + next() * 0.25);
      }
      let n = 0;
      for (let u = u0 + 0.8; u < u1 - 0.5; u += 1.35, n++) {
        if (!clear(u, 1.45)) continue;
        const turn = (n % 3) * 0.35 - 0.35;
        const d = n % 2 ? -0.5 : -0.75;
        put('figure', u, y0 + 0.1, d, turn, 0xf1efeb);
        put('top', u, y0 + 0.1, d, turn);
        put('trousers', u, y0 + 0.1, d, turn, [0x23262d, 0x4b5b74, 0xc8bca4, 0x3a3631][n % 4]);
      }
      box(0xf3eee6, u0, u1, y0, y0 + 0.1, -1.1, -0.1);
    } else if (goods === 'gifts') {
      let row = 0;
      for (let y = y0 + 0.35; y < tops; y += 0.44, row++) {
        box(shelf, u0 + 0.1, u1 - 0.1, y - 0.03, y, -DEEP, -DEEP + 0.32);
        for (let u = u0 + 0.3; u < u1 - 0.25; u += row % 2 ? 0.17 : 0.4) row % 2 ? put('mug', u, y, -DEEP + 0.17, next() * 6, any(), 1.25) : put('carton', u, y, -DEEP + 0.17, (next() - 0.5) * 0.3, any(), 0.9);
      }
      for (let u = u0 + 0.7; u < u1 - 0.5; u += 0.95) if (clear(u, 1.4)) put('shirt', u, y0 + 2.6, -0.55, 0);
    } else {
      // steps of pale cloth with little stands on them
      for (const [n, h] of [0.75, 0.95, 1.15].entries()) {
        box(0xf8ebe9, u0 + 0.1, u1 - 0.1, y0, y0 + h, -0.58 - n * 0.38, -0.2 - n * 0.38);
        for (let u = u0 + 0.35; u < u1 - 0.3; u += 0.26) if (clear(u, 1.25) || n === 2) put('jewel', u, y0 + h, -0.39 - n * 0.38, 0, 0xffffff, 1.9);
      }
      // gift boxes on the wall over them
      for (const h of [1.65, 2.1, 2.55]) {
        box(shelf, u0 + 0.1, u1 - 0.1, y0 + h - 0.03, y0 + h, -DEEP, -DEEP + 0.3);
        for (let u = u0 + 0.35; u < u1 - 0.3; u += 0.42) put('carton', u, y0 + h, -DEEP + 0.17, 0, [0xffffff, 0xf2a9b4, 0xd9657a][Math.floor(next() * 3)], 0.8);
      }
    }
  }

  const group = new THREE.Group();
  group.name = 'shop windows';
  group.userData = { bays, flat };
  // (kept out of the district's one-mesh-a-material bake: these come and go)
  flat.userData.dynamic = true;
  const own = lamplit(b, 0.3, 0.5);
  const fixed = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(b.res.geometry(g), m);
    o.castShadow = false;
    o.userData.dynamic = true;
    group.add(o);
    return o;
  };
  fixed(merged(rooms), own);
  fixed(merged(panes), glass).renderOrder = 2;
  const tint = new THREE.Color();
  for (const [name, list] of Object.entries(places) as [Thing, { m: THREE.Matrix4; c: number }[]][]) {
    if (!list.length) continue;
    const o = new THREE.InstancedMesh(b.res.geometry(things[name]()), own, list.length);
    list.forEach((p, i) => (o.setMatrixAt(i, p.m), o.setColorAt(i, tint.setHex(p.c))));
    o.computeBoundingSphere();
    o.castShadow = false;
    o.userData.dynamic = true;
    o.name = name;
    group.add(o);
  }
  b.root.add(group);
  // nearest point of any bay, so the change comes at the same distance all along the street
  const ends = bays.map(({ f, u0, u1 }) => [...f.at(u0, 0), ...f.at(u1, 0)]);
  b.every(() => {
    const [x, z] = [viewer.cam.x - b.frame.x, viewer.cam.z - b.frame.z];
    const near = ends.some(([ax, az, bx, bz]) => {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < NEAR;
    });
    group.visible = near;
    flat.visible = !near;
  });
  return group;
}
